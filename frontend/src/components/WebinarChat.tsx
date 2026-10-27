import { useCallback, useEffect, useRef, useState } from "react";
import { api, getToken } from "../api";

type ChatMsg = { id?: string; from: string; role: string; text: string; at: string; deleted?: boolean };
type Peer = { id?: string; name: string; role: string };
type Incoming = {
  type: string;
  room?: string;
  id?: string;
  from?: string;
  role?: string;
  text?: string;
  at?: string;
  count?: number;
  users?: Peer[];
  truncated?: boolean;
  messageId?: string;
  target?: string;
  action?: string;
  by?: string;
  muted?: string[];
  banned?: string[];
};
type HistoryRow = { id: string; from: string; role: string; text: string | null; at: string; deleted: boolean };

// Без обратного прокси (Open Server) сборка получает VITE_WS_PORT: чат подключается напрямую к порту процесса skillup:ws.
const WS_PORT = import.meta.env.VITE_WS_PORT as string | undefined;

// Чат вебинара поверх WebSocket (/ws): присутствие, история, модерация и лимиты.
export default function WebinarChat({
  roomName,
  userName,
  role,
  webinarId,
}: {
  roomName: string;
  userName: string;
  role: string;
  webinarId?: string;
}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [users, setUsers] = useState<Peer[]>([]);
  // Число участников берём у сервера: в большой комнате список поимённо неполный (до 100), а счётчик точный.
  const [online, setOnline] = useState(0);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const canModerate = role === "TEACHER" || role === "ADMIN";
  const targetOf = (p: Peer) => p.id || p.name;

  // История чата из БД (последние сообщения вебинара); вызывается и после переподключения, чтобы подтянуть пропущенное.
  const loadHistory = useCallback(() => {
    if (!webinarId) return;
    api<HistoryRow[]>(`/webinars/${webinarId}/messages`)
      .then((rows) =>
        setMessages(rows.map((r) => ({ id: r.id, from: r.from, role: r.role, text: r.text || "", at: r.at, deleted: r.deleted })))
      )
      .catch(() => undefined);
  }, [webinarId]);

  useEffect(loadHistory, [loadHistory]);

  // WebSocket-подключение: вход с JWT, история, присутствие, модерация и лимиты.
  // Обрыв (рестарт сервера, сеть) — переподключение с нарастающей паузой 1→2→4…→20 с (+ разброс, чтобы зал не пришёл разом).
  useEffect(() => {
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    let ws: WebSocket | null = null;
    let stopped = false;
    let attempt = 0;
    let everOpened = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const scheduleRetry = () => {
      if (stopped || timer) return;
      const delay = Math.min(20000, 1000 * 2 ** attempt) * (0.75 + Math.random() * 0.5);
      attempt += 1;
      timer = setTimeout(() => {
        timer = undefined;
        connect();
      }, delay);
    };

    const connect = () => {
      const sock = new WebSocket(WS_PORT ? `${proto}://${window.location.hostname}:${WS_PORT}/ws` : `${proto}://${window.location.host}/ws`);
      ws = sock;
      wsRef.current = sock;
      sock.onopen = () => {
        attempt = 0;
        setConnected(true);
        sock.send(JSON.stringify({ type: "join", room: roomName, name: userName, token: getToken() || undefined }));
        if (everOpened) loadHistory();
        everOpened = true;
      };
      sock.onclose = () => {
        if (ws !== sock) return;
        setConnected(false);
        setUsers([]);
        setOnline(0);
        scheduleRetry();
      };
      sock.onerror = () => setConnected(false);
      sock.onmessage = handle;
    };

    const handle = (ev: MessageEvent) => {
      let m: Incoming;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      const target = m.target;

      if (m.type === "chat" && m.text) {
        setMessages((prev) => [
          ...prev,
          { id: m.id, from: m.from || "Гость", role: m.role || "STUDENT", text: m.text!, at: m.at || "" },
        ]);
      } else if (m.type === "presence") {
        setUsers(m.users || []);
        setOnline(typeof m.count === "number" ? m.count : (m.users || []).length);
      } else if (m.type === "roster" && m.muted) {
        setMuted(m.muted);
      } else if (m.type === "error" && m.text) {
        const text = m.text;
        setNotice(text);
        setTimeout(() => setNotice((cur) => (cur === text ? "" : cur)), 4000);
      } else if (m.type === "mod") {
        if (m.action === "delete" && m.messageId) {
          const messageId = m.messageId;
          setMessages((prev) => prev.map((msg) => (msg.id === messageId ? { ...msg, deleted: true, text: "" } : msg)));
        } else if (target && (m.action === "mute" || m.action === "ban")) {
          setMuted((prev) => (prev.includes(target) ? prev : [...prev, target]));
        } else if (target) {
          setMuted((prev) => prev.filter((t) => t !== target));
        }
      }
    };

    // Вкладка вернулась из сна/сеть появилась: не ждать конца паузы.
    const wake = () => {
      if (stopped || (ws && ws.readyState <= 1)) return;
      clearTimeout(timer);
      timer = undefined;
      connect();
    };
    const onVisible = () => document.visibilityState === "visible" && wake();
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", onVisible);

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", onVisible);
      ws?.close();
    };
  }, [roomName, userName, loadHistory]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || wsRef.current?.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ type: "message", room: roomName, text }));
    setText("");
  };

  const mod = (action: string, target: string) => {
    if (wsRef.current?.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ type: "mod", room: roomName, action, target }));
  };

  const removeMessage = (msgId?: string) => {
    if (!msgId || wsRef.current?.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ type: "mod", room: roomName, action: "delete", messageId: msgId }));
  };

  return (
    <div className="card flex flex-col h-[520px]">
      <div className="px-4 py-3 border-b flex justify-between items-center">
        <span className="font-bold text-sm">Чат вебинара</span>
        <span className={`text-xs font-semibold ${connected ? "text-emerald-600" : "text-slate-500"}`}>
          {connected ? `● онлайн: ${online}` : "○ переподключение..."}
        </span>
      </div>

      {notice && (
        <div className="px-4 py-2 bg-amber-50 border-b text-xs font-semibold text-amber-700">{notice}</div>
      )}

      {users.length > 0 && (
        <div className="max-h-24 overflow-y-auto px-4 py-2 border-b text-xs text-slate-500 flex flex-wrap gap-2 items-center">
          {users.map((u, i) => {
            const key = targetOf(u);
            const isMuted = muted.includes(key);
            const privileged = u.role === "TEACHER" || u.role === "ADMIN";
            return (
              <span
                key={i}
                className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${isMuted ? "bg-amber-400/15 text-amber-700" : "bg-slate-100 text-slate-500"}`}
              >
                {u.name}
                {privileged ? " · препод." : ""}
                {isMuted ? " · приглушён" : ""}
                {canModerate && !privileged && (
                  <span className="flex gap-1 ml-1">
                    <button type="button" className="text-neon-300 hover:underline" onClick={() => mod(isMuted ? "unmute" : "mute", key)}>
                      {isMuted ? "вернуть" : "mute"}
                    </button>
                    <button type="button" className="text-red-600 hover:underline" onClick={() => mod("ban", key)}>
                      ban
                    </button>
                  </span>
                )}
              </span>
            );
          })}
          {online > users.length && <span className="text-slate-400">и ещё {online - users.length}</span>}
        </div>
      )}

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && <p className="text-sm text-slate-500">Сообщений пока нет. Напишите первым.</p>}
        {messages.map((m, i) => {
          const mine = m.from === userName;
          return (
            <div key={m.id || i} className={`flex animate-pop-in flex-col ${mine ? "items-end" : "items-start"}`}>
              <div className="text-[11px] text-slate-500 mb-0.5 flex items-center gap-2">
                <span>
                  {m.from} {m.role === "TEACHER" || m.role === "ADMIN" ? "· преподаватель" : ""}
                </span>
                {canModerate && m.id && !m.deleted && (
                  <button type="button" className="text-red-500 hover:underline" onClick={() => removeMessage(m.id)}>
                    удалить
                  </button>
                )}
              </div>
              <div
                className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm transition ${
                  m.deleted
                    ? "bg-slate-50 text-slate-500 italic"
                    : mine
                      ? "bg-neon-600 font-semibold text-white shadow-glow"
                      : "border border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                {m.deleted ? "сообщение удалено модератором" : m.text}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={send} className="p-3 border-t flex gap-2">
        <input
          className="input flex-1"
          placeholder="Сообщение..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={!connected} className="btn btn-primary px-4">
          Отправить
        </button>
      </form>
    </div>
  );
}