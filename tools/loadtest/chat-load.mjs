// Нагрузочный тест чата вебинара: N подключений в одной комнате (вошедшие и гости), задержка рассылки, расход трафика.
// Нужен Node 22+ (встроенный WebSocket). Ничего не ставится и не пишется в базу, кроме обычных сообщений чата комнаты.
//
//   node tools/loadtest/chat-load.mjs --api http://localhost:8000 --ws ws://127.0.0.1:5002/ws --webinar <id> [--users 400] [--guests 100]
//
// Что делает: входит демо-преподавателем и демо-студентом (пароль password123), открывает --users подключений с токеном
// студента и --guests гостевых, замеряет время входа и «шторм присутствия», затем преподаватель шлёт сообщения и
// измеряется, за сколько они доходят до всех. Затем выходит и закрывает всё.
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const API = arg("api", "http://localhost:8000");
const WS = arg("ws", "ws://127.0.0.1:5002/ws");
const WEBINAR = arg("webinar");
const USERS = Number(arg("users", 400));
const GUESTS = Number(arg("guests", 100));
const MESSAGES = Number(arg("messages", 5));
const RAMP_MS = Number(arg("ramp", 8000)); // за сколько секунд «заходят зрители»
if (!WEBINAR) { console.error("нужен --webinar <id вебинара>"); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : null; };
const mb = (b) => (b / 1048576).toFixed(1);

async function login(email) {
  const r = await fetch(`${API}/v1/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "password123" }) });
  const d = await r.json();
  if (!d.token) throw new Error(`вход ${email}: ${JSON.stringify(d)}`);
  return d.token;
}

const teacherToken = await login("teacher@skillup.ru");
const studentToken = await login("student@skillup.ru");
const meta = await (await fetch(`${API}/v1/webinars/${WEBINAR}`, { headers: { Authorization: `Bearer ${studentToken}` } })).json();
const room = meta.roomName;
if (!room) { console.error("комната не найдена:", JSON.stringify(meta).slice(0, 200)); process.exit(2); }
console.log(`комната ${room}; подключений: ${USERS} вошедших + ${GUESTS} гостей (+ ведущий)`);

const stats = { bytes: 0, frames: 0, presence: 0, chat: 0, errors: [], closed: 0 };
const clients = [];

function connect(label, token, name) {
  return new Promise((resolve) => {
    const c = { label, joinedAt: 0, rosterMs: null, recv: new Map(), ws: new WebSocket(WS) };
    c.ws.onopen = () => { c.joinedAt = performance.now(); c.ws.send(JSON.stringify({ type: "join", room, token, name })); };
    c.ws.onmessage = (e) => {
      const raw = typeof e.data === "string" ? e.data : "";
      stats.bytes += raw.length; stats.frames++;
      // presence — самый частый и тяжёлый кадр: не разбираем его, иначе клиент теста сам захлебнётся
      if (raw.startsWith('{"type":"presence"')) { stats.presence++; return; }
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (m.type === "roster" && c.rosterMs === null) { c.rosterMs = performance.now() - c.joinedAt; resolve(c); }
      else if (m.type === "chat") { stats.chat++; c.recv.set(m.text, performance.now()); }
      else if (m.type === "error") { stats.errors.push(m.text); if (c.rosterMs === null) { c.rosterMs = -1; resolve(c); } }
    };
    c.ws.onclose = () => { stats.closed++; if (c.rosterMs === null) { c.rosterMs = -2; resolve(c); } };
    c.ws.onerror = () => {};
    clients.push(c);
  });
}

console.log("— вход: шторм присутствия —");
const t0 = performance.now();
const pending = [];
const total = USERS + GUESTS;
for (let i = 0; i < total; i++) {
  const isGuest = i >= USERS;
  pending.push(connect(isGuest ? "guest" : "user", isGuest ? undefined : studentToken, isGuest ? `Гость ${i}` : undefined));
  await sleep(RAMP_MS / total);
}
const connected = await Promise.all(pending);
const joinAll = performance.now() - t0;
const ok = connected.filter((c) => c.rosterMs > 0);
const rosterTimes = ok.map((c) => c.rosterMs);
console.log(`вошли: ${ok.length} из ${total} за ${(joinAll / 1000).toFixed(1)} с (из них ${RAMP_MS / 1000} с — плавный вход)`);
console.log(`время ответа на вход (join → roster): p50 ${pct(rosterTimes, 50)?.toFixed(0)} мс, p95 ${pct(rosterTimes, 95)?.toFixed(0)} мс, max ${Math.max(...rosterTimes).toFixed(0)} мс`);
await sleep(3000); // дать дойти хвосту presence
console.log(`получено клиентами: ${stats.frames} кадров, ${mb(stats.bytes)} МБ; из них presence ${stats.presence}`);

console.log("— рассылка сообщений ведущего —");
const teacher = await connect("teacher", teacherToken);
const lat = []; let lost = 0;
for (let i = 0; i < MESSAGES; i++) {
  const text = `нагрузка-${Date.now()}-${i}`;
  const sentAt = performance.now();
  teacher.ws.send(JSON.stringify({ type: "message", room, text }));
  await sleep(2500);
  for (const c of ok) { const at = c.recv.get(text); if (at === undefined) lost++; else lat.push(at - sentAt); }
}
console.log(`доставка: ${lat.length} получений, потеряно ${lost}; задержка p50 ${pct(lat, 50)?.toFixed(0)} мс, p95 ${pct(lat, 95)?.toFixed(0)} мс, max ${Math.max(...lat).toFixed(0)} мс`);

console.log("— выход —");
const leaveStart = performance.now();
for (const c of [...clients]) try { c.ws.close(); } catch {}
await sleep(3000);
console.log(`закрыто сокетов: ${stats.closed} из ${clients.length}`);
const errs = [...new Set(stats.errors)];
if (errs.length) console.log("ошибки от сервера:", errs.slice(0, 5).join(" | "));
console.log("ИТОГ:", JSON.stringify({ connected: ok.length, joinSec: +(joinAll / 1000).toFixed(1), rosterP95ms: Math.round(pct(rosterTimes, 95)), deliverP95ms: Math.round(pct(lat, 95) ?? -1), lost, MB: +mb(stats.bytes) }));
process.exit(0);
