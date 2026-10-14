import { WebSocketServer, WebSocket } from "ws";
import type http from "http";
import jwt from "jsonwebtoken";
import Redis from "ioredis";
import { prisma } from "../prisma";

type Socket = WebSocket & {
  seq: string;
  room?: string;
  name?: string;
  role?: string;
  userId?: string;
  stamps: number[];
};

// Лимит одновременных подключений в одной комнате (по ТЗ — до 500 зрителей).
const MAX_ROOM = 500;
const MAX_TEXT = 2000;
/** Ограничение частоты сообщений: не более RATE_LIMIT за RATE_WINDOW_MS. */
const RATE_LIMIT = 6;
const RATE_WINDOW_MS = 10_000;
const MAX_NAME = 80;

const INSTANCE_ID = `${process.pid}-${Date.now().toString(36)}`;
const CHANNEL = "skillup:ws:fanout";

const rooms = new Map<string, Set<Socket>>();
/** Комнаты, в которых пользователь приглушён/заблокирован (состояние каждой инстанции). */
const muted = new Map<string, Set<string>>();
const banned = new Map<string, Set<string>>();
/** Поднятые руки по комнатам: ключ — участник (userId или имя). */
const hands = new Map<string, Set<string>>();
/** Кэш соответствия roomName -> webinarId (null — не вебинарный чат). */
const webinarByRoom = new Map<string, string | null>();

let seqCounter = 0;

// --- Горизонтальное масштабирование: fanout сообщений между инстанциями через Redis ---

let pub: Redis | null = null;
let sub: Redis | null = null;

if (process.env.REDIS_URL) {
  try {
    // Redis не обязателен: при недоступности работает локальный fanout.
    // retryStrategy: null — одна попытка подключения без бесконечных ECONNREFUSED в логе.
    const opts = { lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false, retryStrategy: () => null };
    pub = new Redis(process.env.REDIS_URL, opts);
    sub = new Redis(process.env.REDIS_URL, opts);
    // ioredis печатает необработанные error-события сам — глушим их.
    pub.on("error", () => undefined);
    sub.on("error", () => undefined);
    pub.connect().catch(() => undefined);
    sub.connect().catch(() => undefined);
    sub.subscribe(CHANNEL).catch(() => undefined);
    sub.on("message", (_channel: string, raw: string) => {
      try {
        const env = JSON.parse(raw) as { room: string; payload: unknown; exceptId?: string };
        broadcastLocal(env.room, env.payload, env.exceptId);
      } catch {
        /* игнорируем битый payload */
      }
    });
  } catch {
    pub = null;
    sub = null;
  }
}

function broadcastLocal(room: string, payload: unknown, exceptId?: string) {
  const set = rooms.get(room);
  if (!set) return;
  const data = JSON.stringify(payload);
  set.forEach((client) => {
    if (client.seq === exceptId) return;
    if (client.readyState === WebSocket.OPEN) client.send(data);
  });
}

/** Доставка: при наличии Redis — всем инстанциям, иначе — только локальным сокетам. */
function deliver(room: string, payload: unknown, exceptId?: string) {
  if (pub && pub.status === "ready") {
    pub.publish(CHANNEL, JSON.stringify({ room, payload, exceptId })).catch(() => broadcastLocal(room, payload, exceptId));
  } else {
    broadcastLocal(room, payload, exceptId);
  }
}

function presence(room: string) {
  const set = rooms.get(room);
  const users = set ? Array.from(set).map((c) => ({ id: c.userId, name: c.name, role: c.role })) : [];
  // Руки добавляем к presence: клиент рисует список желающих выйти на связь.
  const raised = Array.from(hands.get(room) || []);
  deliver(room, { type: "presence", room, count: users.length, users, hands: raised });
}

function roster(room: string): { online: number; muted: string[]; banned: string[]; hands: string[] } {
  return {
    online: rooms.get(room)?.size ?? 0,
    muted: Array.from(muted.get(room) || []),
    banned: Array.from(banned.get(room) || []),
    hands: Array.from(hands.get(room) || []),
  };
}

function leaveRoom(socket: Socket) {
  const room = socket.room;
  if (!room) return;
  const set = rooms.get(room);
  if (set) {
    set.delete(socket);
    if (set.size === 0) rooms.delete(room);
  }
  // Ушедший участник больше не «поднят рукой».
  hands.get(room)?.delete(identity(socket));
  socket.room = undefined;
  presence(room);
}

async function resolveWebinar(room: string): Promise<string | null> {
  if (webinarByRoom.has(room)) return webinarByRoom.get(room) ?? null;
  const webinar = await prisma.webinar.findUnique({ where: { roomName: room }, select: { id: true } });
  const id = webinar?.id ?? null;
  webinarByRoom.set(room, id);
  return id;
}

/** Проверка частоты сообщений: скользящее окно на сокет. */
function rateLimited(socket: Socket): boolean {
  const now = Date.now();
  socket.stamps = socket.stamps.filter((t) => now - t < RATE_WINDOW_MS);
  if (socket.stamps.length >= RATE_LIMIT) return true;
  socket.stamps.push(now);
  return false;
}

function send(socket: Socket, payload: unknown) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

/** Стабильный идентификатор участника для модерации (userId, иначе имя). */
const identity = (socket: Socket) => socket.userId || socket.name || "Гость";

const isModerator = (socket: Socket) => socket.role === "TEACHER" || socket.role === "ADMIN";

/** Аутентификация по JWT: при валидном токене имя и роль берутся из БД (роль нельзя подделать). */
async function identify(msg: { token?: string; name?: string }): Promise<{ userId?: string; name: string; role: string }> {
  if (msg.token) {
    try {
      const payload = jwt.verify(msg.token, process.env.JWT_SECRET || "") as { id: string };
      const user = await prisma.user.findUnique({
        where: { id: payload.id },
        select: { id: true, fullName: true, role: true },
      });
      if (user) return { userId: user.id, name: user.fullName, role: user.role };
    } catch {
      /* невалидный токен — остаёмся гостем */
    }
  }
  const fallback = String(msg.name || "Гость").trim().slice(0, MAX_NAME) || "Гость";
  return { name: fallback, role: "STUDENT" };
}

async function handleJoin(socket: Socket, msg: Record<string, unknown>, room: string) {
  const who = await identify(msg as { token?: string; name?: string });

  if (banned.get(room)?.has(who.userId || who.name)) {
    send(socket, { type: "error", room, text: "Вы отключены от чата этим вебинаром." });
    return;
  }

  leaveRoom(socket);
  socket.room = room;
  socket.name = who.name;
  socket.role = who.role;
  socket.userId = who.userId;

  const set = rooms.get(room) || new Set<Socket>();
  // Лимит мест действует только для участников — ведущий и админ всегда проходят.
  if (!isModerator(socket) && set.size >= MAX_ROOM) {
    socket.room = undefined;
    send(socket, { type: "error", room, text: `Комната заполнена (лимит ${MAX_ROOM} участников).` });
    return;
  }

  rooms.set(room, set);
  set.add(socket);
  presence(room);
  send(socket, { type: "roster", room, ...roster(room) });
}

async function handleChat(socket: Socket, msg: Record<string, unknown>, room: string) {
  if (!socket.room || socket.room !== room) return;
  const id = identity(socket);

  if (banned.get(room)?.has(id)) {
    send(socket, { type: "error", room, text: "Вы отключены от чата." });
    return;
  }
  if (muted.get(room)?.has(id)) {
    send(socket, { type: "error", room, text: "Вы приглушены ведущим." });
    return;
  }
  if (rateLimited(socket)) {
    send(socket, { type: "error", room, text: "Слишком часто. Подождите немного." });
    return;
  }

  const text = String(msg.text || "").trim().slice(0, MAX_TEXT);
  if (!text) return;

  // Сообщения вебинара сохраняем в БД — история чата и основа для модерации.
  const webinarId = await resolveWebinar(room);
  let savedId: string | undefined;
  if (webinarId) {
    try {
      const saved = await prisma.webinarMessage.create({
        data: { webinarId, userId: socket.userId ?? null, authorName: socket.name || "Гость", role: socket.role || "STUDENT", text },
      });
      savedId = saved.id;
    } catch {
      /* ошибка записи не должна ронять чат */
    }
  }

  deliver(room, {
    type: "chat",
    room,
    id: savedId,
    from: socket.name || "Гость",
    role: socket.role || "STUDENT",
    text,
    at: new Date().toISOString(),
  });
}

/** Поднятая рука: студент просит слово, повторный сигнал её опускает. */
function handleHand(socket: Socket, room: string) {
  if (!socket.room || socket.room !== room) return;
  const who = identity(socket);
  const bucket = hands.get(room) || new Set<string>();
  hands.set(room, bucket);

  if (bucket.has(who)) {
    bucket.delete(who);
  } else {
    bucket.add(who);
  }
  deliver(room, { type: "hand", room, from: who, raised: bucket.has(who) });
  presence(room);
}

/** Ведущий передаёт слово: рука участника опускается, всем приходит уведомление. */
function handleFloor(socket: Socket, msg: Record<string, unknown>, room: string) {
  if (!isModerator(socket)) {
    send(socket, { type: "error", room, text: "Передавать слово может только ведущий." });
    return;
  }
  const target = String(msg.target || "").slice(0, MAX_NAME);
  if (!target) return;
  hands.get(room)?.delete(target);
  deliver(room, { type: "floor", room, to: target, by: socket.name });
  presence(room);
}

/** Модерация: mute/unmute/ban/unban участника, удаление сообщения. */
async function handleMod(socket: Socket, msg: Record<string, unknown>, room: string) {
  if (!isModerator(socket)) {
    send(socket, { type: "error", room, text: "Нет прав модератора." });
    return;
  }
  const action = String(msg.action || "");
  const target = String(msg.target || "").slice(0, MAX_NAME);

  if (action === "delete") {
    const messageId = String(msg.messageId || "");
    const webinarId = await resolveWebinar(room);
    if (!webinarId || !messageId) return;
    await prisma.webinarMessage.updateMany({
      where: { id: messageId, webinarId },
      data: { deletedAt: new Date() },
    });
    deliver(room, { type: "mod", room, action: "delete", messageId, by: socket.name });
    return;
  }

  if (!target) return;

  if (action === "mute" || action === "ban") {
    const bucket = action === "mute" ? muted : banned;
    if (!bucket.has(room)) bucket.set(room, new Set());
    bucket.get(room)!.add(target);
  } else if (action === "unmute" || action === "unban") {
    const bucket = action === "unmute" ? muted : banned;
    bucket.get(room)?.delete(target);
  } else {
    return;
  }

  // Состояние обновляем локально сразу и рассылаем всем инстанциям (операции идемпотентны).
  deliver(room, { type: "mod", room, action, target, by: socket.name });
}

async function handleMessage(socket: Socket, raw: unknown) {
  let msg: Record<string, unknown>;
  try {
    msg = JSON.parse(String(raw));
  } catch {
    return;
  }
  const room = typeof msg.room === "string" ? msg.room.slice(0, 255) : "";
  if (!room) return;

  if (msg.type === "join") return handleJoin(socket, msg, room);
  if (msg.type === "message") return handleChat(socket, msg, room);
  if (msg.type === "hand") return handleHand(socket, room);
  if (msg.type === "floor") return handleFloor(socket, msg, room);
  if (msg.type === "mod") return handleMod(socket, msg, room);
  if (msg.type === "typing") {
    if (socket.room === room) deliver(room, { type: "typing", room, from: socket.name }, socket.seq);
  }
}

/** Подключает WebSocket-хаб (/ws) к HTTP-серверу: комнаты вебинаров, чат и модерация. */
export function createWebinarHub(server: http.Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (raw) => {
    const socket = raw as Socket;
    socket.seq = `s${++seqCounter}`;
    socket.stamps = [];

    socket.on("message", (data) => {
      void handleMessage(socket, data);
    });

    const close = () => leaveRoom(socket);
    socket.on("close", close);
    socket.on("error", close);
  });

  return wss;
}
