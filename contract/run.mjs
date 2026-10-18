#!/usr/bin/env node
/**
 * Контрактный набор SkillUp: одни и те же HTTP-сценарии против Node-бэкенда и PHP-бэкенда,
 * ответы нормализуются и сравниваются шаг за шагом (docs/PHP_DESIGN.md, раздел 10).
 *
 *   node contract/run.mjs                 — все сценарии
 *   node contract/run.mjs auth admin      — выбранные группы
 *
 * Настройки через переменные окружения (оба бэкенда — на ТЕСТОВЫХ базах, не на рабочих):
 *   CONTRACT_NODE_URL      адрес Node, по умолчанию http://localhost:5001
 *   CONTRACT_PHP_URL       адрес PHP,  по умолчанию http://localhost:8001
 *   CONTRACT_NODE_PROMOTE  команда, выдающая роль пользователю в базе Node; {id} — его id, {role} — роль
 *   CONTRACT_PHP_PROMOTE   то же для базы PHP
 *
 * Итог по каждому шагу: «совпадает», «осознанно» (отличие описано в сценарии со ссылкой на решение
 * из проекта) или «РАСХОЖДЕНИЕ». Код выхода 1, если есть хоть одно неописанное расхождение.
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { scenarios as authScenarios } from "./scenarios/auth.mjs";
import { scenarios as adminScenarios } from "./scenarios/admin.mjs";
import { scenarios as courseScenarios } from "./scenarios/courses.mjs";
import { scenarios as quizScenarios } from "./scenarios/quizzes.mjs";
import { scenarios as assignmentScenarios } from "./scenarios/assignments.mjs";
import { scenarios as certificateScenarios } from "./scenarios/certificates.mjs";
import { scenarios as cabinetScenarios } from "./scenarios/cabinet.mjs";
import { scenarios as webinarScenarios } from "./scenarios/webinars.mjs";

const GROUPS = { auth: authScenarios, admin: adminScenarios, courses: courseScenarios, quizzes: quizScenarios, assignments: assignmentScenarios, certificates: certificateScenarios, cabinet: cabinetScenarios, webinars: webinarScenarios };
const TIMEOUT_MS = 4000;

const backends = {
  node: { url: process.env.CONTRACT_NODE_URL || "http://localhost:5001", promote: process.env.CONTRACT_NODE_PROMOTE },
  php: { url: process.env.CONTRACT_PHP_URL || "http://localhost:8001", promote: process.env.CONTRACT_PHP_PROMOTE },
};

// ------------------------------------------------------------------ нормализация

const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const JWT_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

function normalize(value, run) {
  if (Array.isArray(value)) return value.map((v) => normalize(v, run));
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      if (key === "secret" && typeof value[key] === "string") out[key] = "<base32>";
      else out[key] = normalize(value[key], run);
    }
    return out;
  }
  if (typeof value === "string") {
    if (JWT_RE.test(value)) return "<jwt>";
    if (ISO.test(value)) return "<date>";
    if (value.startsWith("data:image/")) return "<data-url>";
    // Непрозрачные id пар сопоставления зависят от секрета бэкенда.
    if (/^[lr][0-9a-f]{16}$/.test(value)) return "<opaque>";
    // Код сертификата: 16 hex-символов верхнего регистра, случайный.
    if (/^[0-9A-F]{16}$/.test(value)) return "<code>";
    // Ссылки на файлы: Node отдаёт /storage/<папка>/<время>-<имя>, PHP — с короткой случайной частью и подписью.
    const file = value.match(/^\/storage\/(materials|submissions)\/\d+-(?:[a-z0-9]{8}-)?([^?]+)(\?.*)?$/);
    if (file) return `/storage/${file[1]}/<time>-${file[2]}`;
    // Записи вебинаров: PHP подписывает ссылку, Node отдаёт путь как есть.
    const rec = value.match(/^\/storage\/recordings\/([^?]+)(\?.*)?$/);
    if (rec) return `/storage/recordings/${rec[1].replace(UUID, "<uuid>")}`;
    // Название комнаты Jitsi: skillup-<12 hex>, случайное.
    if (/^skillup-[0-9a-f]{12}$/.test(value)) return "<room>";
    return value.replaceAll(run, "<run>").replace(UUID, "<uuid>");
  }
  return value;
}

// ------------------------------------------------------------------ клиент сценария

function totpNow(secretBase32) {
  // RFC 6238: HMAC-SHA1, шаг 30 с, 6 цифр — как speakeasy и OTPHP.
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secretBase32.replace(/=+$/, "")) bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30)));
  return import("node:crypto").then(({ createHmac }) => {
    const h = createHmac("sha1", key).update(counter).digest();
    const o = h[h.length - 1] & 0xf;
    const code = ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
    return code;
  });
}

function client(name, backend, run) {
  const transcript = [];
  return {
    transcript,
    run,
    totpNow,
    email: (label) => `${label}-${run}@contract.test`,
    /** Запрос; в протокол попадает нормализованный ответ (или его проекция, если задана). */
    /** form: {fields, file: {name, content, type}} — multipart вместо JSON (загрузки файлов). */
    async call(step, method, path, { body, token, project, form } = {}) {
      const headers = { Accept: "application/json" };
      if (form) {
        body = new FormData();
        for (const [k, v] of Object.entries(form.fields ?? {})) body.append(k, v);
        if (form.file) body.append("file", new Blob([form.file.content], { type: form.file.type ?? "text/plain" }), form.file.name);
      } else if (body !== undefined) headers["Content-Type"] = "application/json";
      if (token) headers.Authorization = `Bearer ${token}`;
      let status;
      let data = null;
      try {
        const res = await fetch(backend.url + path, {
          method,
          headers,
          body: body === undefined ? undefined : form ? body : JSON.stringify(body),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        status = res.status;
        const text = await res.text();
        try {
          data = text ? JSON.parse(text) : null;
        } catch {
          data = `<не JSON: ${text.slice(0, 40)}>`;
        }
      } catch (e) {
        status = e.name === "TimeoutError" ? "нет ответа" : `ошибка: ${e.message}`;
      }
      // Проекция только для успешных ответов: тексты ошибок сравниваются всегда.
      const shown = project && status >= 200 && status < 300 && data && typeof data === "object" ? project(data) : data;
      transcript.push({ step, status, body: normalize(shown, run) });
      return { status, body: data };
    },
    /** Выдать пользователю роль (по умолчанию ADMIN) прямо в базе этого бэкенда: через API это невозможно. */
    promote(userId, role = "ADMIN") {
      if (!backend.promote) throw new Error(`Не задана CONTRACT_${name.toUpperCase()}_PROMOTE`);
      execSync(backend.promote.replaceAll("{id}", userId).replaceAll("{role}", role), { stdio: "pipe" });
    },
  };
}

// ------------------------------------------------------------------ прогон

// Оба сервера должны отвечать и быть разными: иначе одинаковые «нет ответа» дали бы ложный зелёный итог.
if (backends.node.url === backends.php.url) {
  console.error("Адреса Node и PHP совпадают: сравнивать нечего.");
  process.exit(2);
}
for (const [name, backend] of Object.entries(backends)) {
  try {
    const res = await fetch(backend.url + "/health", { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error("HTTP " + res.status);
  } catch (e) {
    console.error(`Сервер ${name} (${backend.url}) не отвечает на /health: ${e.message}`);
    process.exit(2);
  }
}

const selected = process.argv.slice(2);
const groups = selected.length ? selected : Object.keys(GROUPS);
let mismatches = 0;
let same = 0;
let deliberate = 0;

for (const group of groups) {
  for (const scenario of GROUPS[group] ?? []) {
    const run = randomBytes(4).toString("hex");
    const results = {};
    for (const [name, backend] of Object.entries(backends)) {
      const api = client(name, backend, run);
      try {
        await scenario.run(api);
      } catch (e) {
        api.transcript.push({ step: "исключение в сценарии", status: "—", body: String(e.message || e) });
      }
      results[name] = api.transcript;
    }

    console.log(`\n■ ${group} / ${scenario.name}`);
    const steps = Math.max(results.node.length, results.php.length);
    for (let i = 0; i < steps; i++) {
      const n = results.node[i];
      const p = results.php[i];
      const step = (p ?? n).step;
      const equal = n && p && typeof n.status === "number" && n.status === p.status && JSON.stringify(n.body) === JSON.stringify(p.body);
      const expected = scenario.differences?.[step];
      if (equal) {
        same++;
        console.log(`  ✓ ${step}`);
      } else if (expected) {
        deliberate++;
        console.log(`  ≈ ${step} — осознанно: ${expected}`);
        console.log(`      Node: ${n?.status} ${JSON.stringify(n?.body)}`);
        console.log(`      PHP:  ${p?.status} ${JSON.stringify(p?.body)}`);
      } else {
        mismatches++;
        console.log(`  ✗ ${step} — РАСХОЖДЕНИЕ`);
        console.log(`      Node: ${n?.status} ${JSON.stringify(n?.body)}`);
        console.log(`      PHP:  ${p?.status} ${JSON.stringify(p?.body)}`);
      }
    }
  }
}

console.log(`\nИтог: совпадает ${same}, осознанно ${deliberate}, расхождений ${mismatches}.`);
process.exit(mismatches ? 1 : 0);
