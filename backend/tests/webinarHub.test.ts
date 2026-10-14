import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import {
  auth,
  cleanupCourses,
  cleanupUsers,
  createWebinar,
  req,
  signFor,
  startWsServer,
  webinarFixture,
  type TestUser,
  type TestWebinar,
} from "./helpers";

type Msg = Record<string, any>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let wsUrl: string;
let stopServer: () => Promise<void>;

let teacher: TestUser;
let student: TestUser;
let outsider: TestUser;
let course: { id: string; title: string };
let mainWebinar: TestWebinar;

const extraWebinars: TestWebinar[] = [];
const sockets: WebSocket[] = [];

async function newWebinar(): Promise<TestWebinar> {
  const w = await createWebinar(teacher.token, course.id);
  extraWebinars.push(w);
  return w;
}

/** Открывает сокет и собирает все входящие сообщения в массив. */
function openSocket(): Promise<{ ws: WebSocket; messages: Msg[] }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const messages: Msg[] = [];
    ws.on("message", (data) => {
      try {
        messages.push(JSON.parse(String(data)));
      } catch {
        /* не-JSON игнорируем */
      }
    });
    ws.once("open", () => {
      sockets.push(ws);
      resolve({ ws, messages });
    });
    ws.once("error", reject);
  });
}

async function waitFor(messages: Msg[], pred: (m: Msg) => boolean, label: string, timeoutMs = 6_000): Promise<Msg> {
  const start = Date.now();
  for (;;) {
    const hit = messages.find(pred);
    if (hit) return hit;
    if (Date.now() - start > timeoutMs) {
      throw new Error(`timeout: ${label}; последние сообщения: ${JSON.stringify(messages.slice(-12))}`);
    }
    await sleep(20);
  }
}

function send(ws: WebSocket, payload: Record<string, unknown>): void {
  ws.send(JSON.stringify(payload));
}

async function joinRoom(ws: WebSocket, room: string, opts: { token?: string; name?: string } = {}): Promise<void> {
  send(ws, { type: "join", room, ...opts });
}

beforeAll(async () => {
  const fx = await webinarFixture();
  teacher = fx.teacher;
  student = fx.student;
  outsider = fx.outsider;
  course = fx.course;
  mainWebinar = fx.webinar;

  const server = await startWsServer();
  wsUrl = server.url;
  stopServer = server.close;
}, 30_000);

afterAll(async () => {
  for (const ws of sockets) {
    try {
      ws.close();
    } catch {
      /* уже закрыт */
    }
  }
  if (stopServer) await stopServer();
  await cleanupUsers([teacher, student, outsider]);
  await cleanupCourses([course]);
});

describe("подключение и присутствие", () => {
  it("join с токеном: имя и роль берутся из БД, presence показывает участников", async () => {
    const room = mainWebinar.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    const firstPresence = await waitFor(t.messages, (m) => m.type === "presence" && m.count === 1, "presence count=1");
    expect(firstPresence.users[0].id).toBe(teacher.id);
    expect(firstPresence.users[0].role).toBe("TEACHER");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    const roster = await waitFor(s.messages, (m) => m.type === "roster", "roster второго участника");
    expect(roster.online).toBe(2);
    expect(roster.muted).toEqual([]);
    expect(roster.banned).toEqual([]);

    const both = await waitFor(t.messages, (m) => m.type === "presence" && m.count === 2, "presence count=2");
    const ids = both.users.map((u: { id: string }) => u.id).sort();
    expect(ids).toEqual([teacher.id, student.id].sort());
  });

  it("подделать роль через токен нельзя: роль в БД переопределяет подпись", async () => {
    const w = await newWebinar();
    const forged = signFor(student.id, "ADMIN"); // в БД пользователь — STUDENT

    const s = await openSocket();
    await joinRoom(s.ws, w.roomName, { token: forged });
    await waitFor(s.messages, (m) => m.type === "roster", "roster с подделанным токеном");

    send(s.ws, { type: "mod", room: w.roomName, action: "mute", target: "x" });
    const err = await waitFor(s.messages, (m) => m.type === "error", "отказ в модерации");
    expect(err.text).toContain("Нет прав модератора.");
  });
});

describe("чат", () => {
  it("сообщение участника доходит до ведущего и сохраняется в истории", async () => {
    const room = mainWebinar.roomName;
    const text = `Привет из теста ${Date.now()}`;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student");

    send(s.ws, { type: "message", room, text });
    const received = await waitFor(t.messages, (m) => m.type === "chat" && m.text === text, "chat до teacher");
    expect(received.from).toBe(student.fullName);
    expect(received.role).toBe("STUDENT");
    expect(received.id).toBeTruthy();

    const history = await req().get(`/v1/webinars/${mainWebinar.id}/messages`).set(auth(teacher.token));
    expect(history.status).toBe(200);
    const saved = history.body.find((m: { text: string }) => m.text === text);
    expect(saved).toBeTruthy();
    expect(saved.from).toBe(student.fullName);
    expect(saved.deleted).toBe(false);
  });

  it("гость с именем может писать, его имя уходит всем", async () => {
    const room = mainWebinar.roomName;
    const guestName = `Гость-${Date.now()}`;
    const text = "я гость";

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (гость)");

    const g = await openSocket();
    await joinRoom(g.ws, room, { name: guestName });
    const roster = await waitFor(g.messages, (m) => m.type === "roster", "roster гостя");
    expect(roster.online).toBeGreaterThanOrEqual(2); // в комнате остаются сокеты предыдущих тестов

    send(g.ws, { type: "message", room, text });
    const received = await waitFor(t.messages, (m) => m.type === "chat" && m.text === text, "chat от гостя");
    expect(received.from).toBe(guestName);
    expect(received.role).toBe("STUDENT");
  });

  it("сообщения вне своей комнаты игнорируются", async () => {
    const other = await newWebinar();
    const t = await openSocket();
    await joinRoom(t.ws, mainWebinar.roomName, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (чужая комната)");

    const s = await openSocket();
    await joinRoom(s.ws, other.roomName, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (чужая комната)");

    send(s.ws, { type: "message", room: mainWebinar.roomName, text: "не должно пройти" });
    await sleep(400);
    expect(t.messages.some((m) => m.type === "chat" && m.text === "не должно пройти")).toBe(false);
  });

  it("typing рассылается остальным, но не отправителю", async () => {
    const room = mainWebinar.roomName;
    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (typing)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (typing)");

    send(s.ws, { type: "typing", room });
    await waitFor(t.messages, (m) => m.type === "typing" && m.from === student.fullName, "typing у teacher");
    await sleep(200);
    expect(s.messages.some((m) => m.type === "typing")).toBe(false);
  });
});

describe("модерация", () => {
  it("ограничение частоты: не больше 6 сообщений за 10 секунд", async () => {
    const w = await newWebinar();
    const room = w.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (rate)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (rate)");

    for (let i = 0; i < 10; i++) send(s.ws, { type: "message", room, text: `rl-${i}` });
    await waitFor(s.messages, (m) => m.type === "error" && String(m.text).includes("Слишком часто"), "rate limit error");
    await sleep(300);

    const delivered = t.messages.filter((m) => m.type === "chat" && String(m.text).startsWith("rl-"));
    const errors = s.messages.filter((m) => m.type === "error" && String(m.text).includes("Слишком часто"));
    expect(delivered).toHaveLength(6);
    expect(errors).toHaveLength(4);
  });

  it("mute блокирует отправку, unmute возвращает", async () => {
    const w = await newWebinar();
    const room = w.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (mute)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (mute)");

    send(t.ws, { type: "mod", room, action: "mute", target: student.id });
    await waitFor(t.messages, (m) => m.type === "mod" && m.action === "mute", "mod mute у teacher");
    const notified = await waitFor(s.messages, (m) => m.type === "mod" && m.action === "mute", "mod mute у student");
    expect(notified.target).toBe(student.id);

    send(s.ws, { type: "message", room, text: "попробую написать" });
    const blocked = await waitFor(s.messages, (m) => m.type === "error" && String(m.text).includes("приглушены"), "mute error");
    expect(blocked.text).toContain("Вы приглушены ведущим.");
    expect(t.messages.some((m) => m.type === "chat" && m.text === "попробую написать")).toBe(false);

    send(t.ws, { type: "mod", room, action: "unmute", target: student.id });
    await waitFor(t.messages, (m) => m.type === "mod" && m.action === "unmute", "mod unmute");

    send(s.ws, { type: "message", room, text: "снова пишу" });
    await waitFor(t.messages, (m) => m.type === "chat" && m.text === "снова пишу", "чат после unmute");
  });

  it("ban не пускает в комнату, unban возвращает", async () => {
    const w = await newWebinar();
    const room = w.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (ban)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (ban)");

    send(t.ws, { type: "mod", room, action: "ban", target: student.id });
    await waitFor(t.messages, (m) => m.type === "mod" && m.action === "ban", "mod ban");
    s.ws.close();

    const retry = await openSocket();
    await joinRoom(retry.ws, room, { token: student.token });
    const blocked = await waitFor(retry.messages, (m) => m.type === "error", "join после ban");
    expect(blocked.text).toContain("Вы отключены от чата этим вебинаром.");

    send(t.ws, { type: "mod", room, action: "unban", target: student.id });
    await waitFor(t.messages, (m) => m.type === "mod" && m.action === "unban", "mod unban");

    const after = await openSocket();
    await joinRoom(after.ws, room, { token: student.token });
    const roster = await waitFor(after.messages, (m) => m.type === "roster", "join после unban");
    expect(roster.online).toBe(2);
  });

  it("удаление сообщения рассылает событие и прячет текст в истории", async () => {
    const w = await newWebinar();
    const room = w.roomName;
    const text = `to-delete-${Date.now()}`;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (delete)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (delete)");

    send(s.ws, { type: "message", room, text });
    const chat = await waitFor(t.messages, (m) => m.type === "chat" && m.text === text, "chat перед удалением");
    expect(chat.id).toBeTruthy();

    send(t.ws, { type: "mod", room, action: "delete", messageId: chat.id });
    const deleted = await waitFor(t.messages, (m) => m.type === "mod" && m.action === "delete", "mod delete");
    expect(deleted.messageId).toBe(chat.id);
    await waitFor(s.messages, (m) => m.type === "mod" && m.action === "delete", "mod delete у student");

    const history = await req().get(`/v1/webinars/${w.id}/messages`).set(auth(teacher.token));
    const row = history.body.find((m: { id: string }) => m.id === chat.id);
    expect(row).toBeTruthy();
    expect(row.deleted).toBe(true);
    expect(row.text).toBeNull();
  });
});

describe("поднятые руки", () => {
  it("поднятая рука появляется в presence, повторный сигнал её опускает", async () => {
    const w = await newWebinar();
    const room = w.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (hands)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (hands)");

    send(s.ws, { type: "hand", room });
    const raised = await waitFor(t.messages, (m) => m.type === "hand" && m.raised, "hand raised");
    expect(raised.from).toBeTruthy();

    // presence рассылается вместе с руки — собираем, где он пришёл с непустым списком.
    const withHands = await waitFor(
      t.messages,
      (m) => m.type === "presence" && Array.isArray(m.hands) && m.hands.length > 0,
      "presence with hands"
    );
    expect(withHands.hands.length).toBe(1);

    send(s.ws, { type: "hand", room });
    await waitFor(t.messages, (m) => m.type === "hand" && m.raised === false, "hand lowered");
  });

  it("передача слова доступна только ведущему и опускает руку участника", async () => {
    const w = await newWebinar();
    const room = w.roomName;

    const t = await openSocket();
    await joinRoom(t.ws, room, { token: teacher.token });
    await waitFor(t.messages, (m) => m.type === "roster", "roster teacher (floor)");

    const s = await openSocket();
    await joinRoom(s.ws, room, { token: student.token });
    await waitFor(s.messages, (m) => m.type === "roster", "roster student (floor)");

    send(s.ws, { type: "hand", room });
    await waitFor(t.messages, (m) => m.type === "hand" && m.raised, "hand raised (floor)");

    // Студент пытается передать слово — получает отказ.
    send(s.ws, { type: "floor", room, target: "Анна" });
    const denied = await waitFor(s.messages, (m) => m.type === "error", "floor denied");
    expect(denied.text).toContain("ведущий");

    // Ведущий передаёт слово — рука опускается и все получают событие.
    send(t.ws, { type: "floor", room, target: "Анна" });
    const granted = await waitFor(s.messages, (m) => m.type === "floor", "floor granted");
    expect(granted.to).toBe("Анна");

    const cleared = await waitFor(
      s.messages,
      (m) => m.type === "presence" && Array.isArray(m.hands) && m.hands.length === 0,
      "hands cleared"
    );
    expect(cleared.hands).toHaveLength(0);
  });
});
