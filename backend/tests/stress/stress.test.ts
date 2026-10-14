import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  auth,
  cleanupCourses,
  cleanupUsers,
  createWebinar,
  req,
  startWsServer,
  webinarFixture,
  type TestUser,
  type TestWebinar,
} from "../helpers";
import {
  StressClient,
  connectWave,
  fmtStats,
  http,
  httpLoad,
  joinAll,
  printHttpReport,
  rssMb,
  sleep,
  stats,
  waitAll,
  type LoadTask,
} from "./loadTools";

/**
 * Стресс-тест: HTTP-нагрузка на API сайта и WebSocket-вебинары.
 * Запуск: npm run test:stress (не входит в обычный npm test).
 *
 * Параметры через env:
 *   STRESS_WS_CLIENTS=300      участников в основной WS-комнате
 *   STRESS_HTTP_REQUESTS=600   всего HTTP-запросов
 *   STRESS_HTTP_CONCURRENCY=50 конкурентных HTTP-запросов
 *   STRESS_ROOM_LIMIT=0        отключить проверку лимита 500 зрителей (тяжёлая фаза)
 *   STRESS_LIVE_URL=...        реальный dev-сервер (по умолчанию http://localhost:5000)
 */
const WS_CLIENTS = Number(process.env.STRESS_WS_CLIENTS || 300);
const HTTP_REQUESTS = Number(process.env.STRESS_HTTP_REQUESTS || 600);
const HTTP_CONCURRENCY = Number(process.env.STRESS_HTTP_CONCURRENCY || 50);
const CHECK_ROOM_LIMIT = process.env.STRESS_ROOM_LIMIT !== "0";
const LIVE_URL = process.env.STRESS_LIVE_URL || "http://localhost:5000";
const LIVE_FRONT = process.env.STRESS_LIVE_FRONT || "http://localhost:5173";

let wsUrl: string;
let base: string;
let stopServer: () => Promise<void>;

let teacher: TestUser;
let student: TestUser;
let outsider: TestUser;
let course: { id: string; title: string };
let webinar: TestWebinar;
let limitWebinar: TestWebinar;

beforeAll(async () => {
  const fx = await webinarFixture();
  teacher = fx.teacher;
  student = fx.student;
  outsider = fx.outsider;
  course = fx.course;
  webinar = fx.webinar;

  const server = await startWsServer();
  wsUrl = server.url;
  base = `http://127.0.0.1:${server.port}`;
  stopServer = server.close;
  limitWebinar = await createWebinar(teacher.token, course.id);

  console.log(`[stress] WS=${WS_CLIENTS} HTTP=${HTTP_REQUESTS}/${HTTP_CONCURRENCY} roomLimit=${CHECK_ROOM_LIMIT}`);
  console.log(`[stress] RSS старта: ${rssMb()} MB`);
}, 60_000);

afterAll(async () => {
  if (stopServer) await stopServer();
  await cleanupUsers([teacher, student, outsider]);
  await cleanupCourses([course]);
  console.log(`[stress] RSS завершения: ${rssMb()} MB`);
}, 60_000);

// ---------------------------------------------------------------------------
// 1. HTTP: сайт в целом
// ---------------------------------------------------------------------------

describe("HTTP: нагрузка на API сайта", () => {
  it(`смешанный сценарий: ${HTTP_REQUESTS} запросов, конкурентность ${HTTP_CONCURRENCY}`, async () => {
    const api = http(base);
    const tasks: LoadTask[] = [
      { name: "GET /health", run: () => api.get("/health") },
      { name: "GET /health", run: () => api.get("/health") },
      {
        name: "POST /v1/auth/login",
        run: () => api.postJson("/v1/auth/login", { email: student.email, password: "secret123" }),
      },
      {
        name: "POST /v1/auth/login",
        run: () => api.postJson("/v1/auth/login", { email: student.email, password: "secret123" }),
      },
      { name: "GET /v1/courses", run: () => api.get("/v1/courses", student.token) },
      { name: "GET /v1/courses", run: () => api.get("/v1/courses", student.token) },
      { name: "GET /v1/courses/:id", run: () => api.get(`/v1/courses/${course.id}`, student.token) },
      { name: "GET /v1/webinars", run: () => api.get("/v1/webinars", teacher.token) },
      { name: "GET /v1/webinars/:id", run: () => api.get(`/v1/webinars/${webinar.id}`, student.token) },
      { name: "GET /v1/webinars/:id/token", run: () => api.get(`/v1/webinars/${webinar.id}/token`, student.token) },
      { name: "GET /v1/webinars/:id/messages", run: () => api.get(`/v1/webinars/${webinar.id}/messages`, student.token) },
      // write-нагрузка: heartbeat посещаемости
      { name: "POST /v1/webinars/:id/attendance", run: () => api.post(`/v1/webinars/${webinar.id}/attendance`, {}, student.token) },
      { name: "POST /v1/webinars/:id/attendance", run: () => api.post(`/v1/webinars/${webinar.id}/attendance`, {}, student.token) },
      { name: "GET /v1/webinars/:id/report", run: () => api.get(`/v1/webinars/${webinar.id}/report`, teacher.token) },
      { name: "GET /v1/analytics/overview", run: () => api.get("/v1/analytics/overview", teacher.token) },
      { name: "GET /v1/me/enrollments", run: () => api.get("/v1/me/enrollments", student.token) },
    ];

    const rssBefore = rssMb();
    const result = await httpLoad(tasks, HTTP_REQUESTS, HTTP_CONCURRENCY);
    const rssAfter = rssMb();

    printHttpReport("HTTP: смешанный сценарий сайта", result);
    console.log(`[stress] RSS: ${rssBefore} → ${rssAfter} MB (Δ ${rssAfter - rssBefore})`);

    // Ни один запрос не должен падать: только 2xx и никаких сетевых ошибок.
    expect(result.failed).toBe(0);
    expect(result.total).toBe(HTTP_REQUESTS);
    // Все эндпоинты реально отработали.
    for (const [, box] of result.byName) expect(box.count).toBeGreaterThan(0);
    // Мягкий порог p95 — ловит грубые деградации, не «убивает» тест на медленной машине.
    expect(result.all.p95).toBeLessThan(3000);
  }, 120_000);

  it("живой dev-сервер (бэкенд :5000 и фронтенд :5173), если запущен", async () => {
    const probe = await fetch(`${LIVE_URL}/health`).then(
      (r) => r.ok as boolean,
      () => false
    );
    if (!probe) {
      console.log(`[stress] dev-сервер ${LIVE_URL} не отвечает — смоук пропущен`);
      return;
    }

    const api = http(LIVE_URL);
    const login = await fetch(`${LIVE_URL}/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@skillup.ru", password: "password123" }),
    });
    const loginBody = (await login.json()) as { token?: string };
    expect(login.status).toBe(200);
    expect(loginBody.token).toBeTruthy();
    const adminToken = loginBody.token!;

    const tasks: LoadTask[] = [
      { name: "live: GET /health", run: () => api.get("/health") },
      { name: "live: GET /v1/courses", run: () => api.get("/v1/courses", adminToken) },
      { name: "live: GET /v1/webinars", run: () => api.get("/v1/webinars", adminToken) },
      { name: "live: GET /v1/analytics/overview", run: () => api.get("/v1/analytics/overview", adminToken) },
    ];
    const result = await httpLoad(tasks, 120, 20);
    printHttpReport("HTTP: живой dev-сервер", result);
    expect(result.failed).toBe(0);

    // Фронтенд (Vite dev) должен отдавать index.
    const front = await fetch(LIVE_FRONT).then(
      (r) => r.status,
      () => -1
    );
    console.log(`[stress] фронтенд ${LIVE_FRONT} → ${front}`);
    expect(front).toBe(200);
  }, 60_000);
});

// ---------------------------------------------------------------------------
// 2. WebSocket: вебинарный хаб под нагрузкой
// ---------------------------------------------------------------------------

describe("WS: стресс вебинарной комнаты", () => {
  /** Основная волна участников (переживает первые три фазы). */
  let wave: StressClient[] = [];

  it(`набор ${WS_CLIENTS} участников: join-латентность и presence`, async () => {
    const rssBefore = rssMb();
    const t0 = Date.now();
    wave = await connectWave(wsUrl, WS_CLIENTS, 50);
    const connectMs = Date.now() - t0;

    await joinAll(
      wave,
      webinar.roomName,
      (i) => (i === 0 ? { token: teacher.token } : { name: `Гость-${i}` }),
      90_000
    );

    const joinLat = stats(wave.map((c) => c.rosterMs!).filter((v) => v !== null));

    // join'ы обрабатываются в произвольном порядке между сокетами: ждём, пока
    // presence со всеми участниками не придёт каждому (гарантирует полный набор).
    await waitAll(wave, (c) => (c.lastPresence?.count ?? 0) >= WS_CLIENTS, "presence со всеми", 15_000);
    const peakRoster = Math.max(...wave.map((c) => c.lastRoster?.online ?? 0));

    console.log(
      `[stress] join ${WS_CLIENTS}: подключение ${connectMs}ms · ${fmtStats(joinLat)} · RSS ${rssMb()} MB (было ${rssBefore})`
    );

    // Все подтвердили участие; комната полна; presence рассошёлся всем.
    expect(wave.every((c) => c.rosterMs !== null)).toBe(true);
    expect(wave.every((c) => (c.lastPresence?.count ?? 0) >= WS_CLIENTS)).toBe(true);
    expect(peakRoster).toBe(WS_CLIENTS);
    expect(joinLat.p95).toBeLessThan(5_000);
  }, 120_000);

  it("broadcast чата: доставка 100% участникам, замер фанаута", async () => {
    const M = 30; // каждое сообщение от своего клиента — без риска упереться в rate limit
    const speakers = wave.slice(1, 1 + M);
    const sendTimes = new Map<string, number>();

    speakers.forEach((c, i) => {
      const text = `fanout-${i}-${Date.now()}`;
      sendTimes.set(text, Date.now());
      c.chat(webinar.roomName, text);
    });

    const keys = [...sendTimes.keys()];
    const need = (c: StressClient) => keys.every((t) => c.chats.has(t));
    const started = Date.now();
    await waitAll(wave, need, "broadcast доставлен всем", 60_000);
    const fullMs = Date.now() - started;

    // Фанаут: от отправки до получения «последним» участником.
    const fanout: number[] = [];
    for (const [text, sentAt] of sendTimes) {
      const last = Math.max(...wave.map((c) => c.chats.get(text) ?? Date.now()));
      fanout.push(last - sentAt);
    }
    const f = stats(fanout);

    console.log(
      `[stress] broadcast ${M} сообщений × ${WS_CLIENTS} слушателей: полная доставка за ${fullMs}ms · фанаут ${fmtStats(f)}`
    );

    // Ни одна из M рассылок не потерялась ни у одного из участников.
    expect(keys.length).toBe(M);
    for (const c of wave) {
      for (const t of keys) expect(c.chats.has(t)).toBe(true);
    }
    expect(f.p95).toBeLessThan(5_000);
  }, 120_000);

  it("rate limit: 15 сообщений подряд → доставлено ровно 6, остальные отбиты", async () => {
    const flood = new StressClient(wsUrl, "flood");
    await flood.open();
    flood.join(webinar.roomName, { name: "Флудер" });
    await waitAll([flood], (c) => c.rosterMs !== null, "join флудера", 10_000);

    for (let i = 0; i < 15; i++) flood.chat(webinar.roomName, `spam-${i}`);
    // 15 сообщений уходят мгновенно — все в одном окне 10s.
    await waitAll(
      [flood],
      (c) => c.errorTexts.filter((t) => t.includes("Слишком часто")).length >= 9,
      "9 ошибок rate limit",
      10_000
    );

    // Наблюдатель (teacher): из комнаты доставлено ровно 6 сообщений флудера.
    const observer = wave[0];
    const delivered = [...observer.chats.keys()].filter((t) => t.startsWith("spam-")).length;

    console.log(`[stress] rate limit: доставлено ${delivered}/15, отбито ${flood.counts.error} (ожидалось 6/9)`);

    expect(delivered).toBe(6);
    expect(flood.counts.error).toBe(9);
    flood.close();
  }, 30_000);

  it("массовый выход: комната очищается, сервер остаётся жив", async () => {
    for (const c of wave) c.close();
    wave = [];
    await sleep(1_000);

    // Сервер отвечает и принимает нового участника в опустевшую комнату.
    const api = http(base);
    expect(await api.get("/health")).toBe(200);

    const probe = new StressClient(wsUrl, "probe");
    await probe.open();
    probe.join(webinar.roomName, { token: teacher.token });
    await waitAll([probe], (c) => c.rosterMs !== null, "join после очистки", 10_000);
    expect(probe.lastRoster?.online).toBe(1);

    console.log(`[stress] после массового выхода: RSS ${rssMb()} MB`);
    probe.close();
  }, 30_000);

  it.skipIf(!CHECK_ROOM_LIMIT)("лимит комнаты: 500 зрителей ок, 501-й получает ошибку", async () => {
    const rssBefore = rssMb();
    const t0 = Date.now();
    const crowd = await connectWave(wsUrl, 500, 50);
    await joinAll(
      crowd,
      limitWebinar.roomName,
      (i) => ({ name: `Зритель-${i}` }),
      150_000
    );
    const joinMs = Date.now() - t0;

    // Комната заполнена: у каждого финальное presence на 500, пик roster — 500.
    await waitAll(crowd, (c) => (c.lastPresence?.count ?? 0) >= 500, "presence со всеми500", 15_000);
    const peakRoster = Math.max(...crowd.map((c) => c.lastRoster?.online ?? 0));
    expect(peakRoster).toBe(500);

    const over = new StressClient(wsUrl, "over");
    await over.open();
    over.join(limitWebinar.roomName, { name: "Лишний" });
    await waitAll([over], (c) => c.counts.error > 0, "ошибка лимита комнаты", 10_000);
    const err = over.errorTexts.join(" | ");

    console.log(
      `[stress] лимит 500: набор ${joinMs}ms · ошибка 501-го: «${err}» · RSS ${rssMb()} MB (было ${rssBefore})`
    );

    expect(err).toContain("лимит 500");
    // 501-й не получил подтверждения участия.
    expect(over.rosterMs).toBeNull();

    for (const c of crowd) c.close();
    over.close();
    await sleep(500);
  }, 240_000);
});




