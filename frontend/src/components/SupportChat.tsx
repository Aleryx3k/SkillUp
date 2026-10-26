import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { api, getUser } from "../api";
import Captcha, { type CaptchaValue } from "./Captcha";

type Message = { id: string; author: "USER" | "STAFF"; text: string; createdAt: string };
type Ticket = { id: string; status: "OPEN" | "CLOSED"; messages: Message[] };

const TOKEN_KEY = "skillup_support_token";
const TIME = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Окно онлайн-поддержки (ТЗ FR-32): гость (или студент) пишет обращение, администратор отвечает; ответы подтягиваются
 * раз в несколько секунд. Секретный токен обращения хранится в браузере — по нему читается диалог после перезагрузки.
 */
export default function SupportChat() {
  const me = getUser<{ fullName?: string; email?: string }>();
  const [token, setToken] = useState<string | null>(readToken);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [form, setForm] = useState({ name: me?.fullName || "", email: me?.email || "", text: "" });
  const [captcha, setCaptcha] = useState<CaptchaValue>({ captchaToken: "", captchaAnswer: "" });
  const [resetKey, setResetKey] = useState(0);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const forget = () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* без хранилища просто начнём заново */
    }
    setToken(null);
    setTicket(null);
  };

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setTicket(await api<Ticket>(`/public/support/tickets/${token}`));
    } catch (e) {
      if ((e as Error).message === "Обращение не найдено") forget();
    }
  }, [token]);

  useEffect(() => {
    void load();
    if (!token) return;
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), 8000);
    return () => clearInterval(timer);
  }, [token, load]);

  useEffect(() => endRef.current?.scrollIntoView?.({ block: "nearest" }), [ticket?.messages.length]);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const created = await api<{ token: string }>("/public/support/tickets", { method: "POST", body: JSON.stringify({ ...form, ...captcha }) });
      try {
        localStorage.setItem(TOKEN_KEY, created.token);
      } catch {
        /* диалог останется открытым, пока страница не перезагружена */
      }
      setToken(created.token);
    } catch (err) {
      setError((err as Error).message);
      setResetKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !reply.trim()) return;
    setError("");
    setBusy(true);
    try {
      setTicket(await api<Ticket>(`/public/support/tickets/${token}/messages`, { method: "POST", body: JSON.stringify({ text: reply }) }));
      setReply("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <form onSubmit={start} className="card space-y-3 p-6" aria-label="Обращение в поддержку">
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" required placeholder="Имя" aria-label="Имя" value={form.name} maxLength={255} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" required type="email" placeholder="Email для ответа" aria-label="Email" value={form.email} maxLength={255} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <textarea className="input min-h-[96px]" required placeholder="Опишите вопрос" aria-label="Вопрос" value={form.text} maxLength={2000} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        <Captcha onChange={setCaptcha} resetKey={resetKey} />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button className="btn btn-primary" disabled={busy}>
          Написать в поддержку
        </button>
      </form>
    );
  }

  return (
    <div className="card flex flex-col p-4" aria-label="Диалог с поддержкой">
      <div className="max-h-[360px] min-h-[160px] space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {!ticket && <p className="text-sm text-slate-500">Загрузка…</p>}
        {ticket?.messages.map((m) => (
          <div key={m.id} className={`flex ${m.author === "USER" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.author === "USER" ? "bg-neon-600 text-white" : "bg-slate-100 text-slate-800"}`}>
              <div className="whitespace-pre-line break-words">{m.text}</div>
              <div className={`mt-1 text-[11px] ${m.author === "USER" ? "text-white/70" : "text-slate-500"}`}>
                {m.author === "STAFF" ? "Поддержка · " : ""}
                {TIME.format(new Date(m.createdAt))}
              </div>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {ticket?.status === "CLOSED" ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          Обращение закрыто.
          <button type="button" className="btn btn-outline btn-sm" onClick={forget}>
            Новое обращение
          </button>
        </div>
      ) : (
        <form onSubmit={send} className="mt-3 flex gap-2">
          <input className="input flex-1" placeholder="Сообщение" aria-label="Сообщение" value={reply} maxLength={2000} onChange={(e) => setReply(e.target.value)} />
          <button className="btn btn-primary" disabled={busy || !reply.trim()} aria-label="Отправить">
            <Send size={18} aria-hidden="true" />
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {ticket?.status !== "CLOSED" && (
        <button type="button" className="lnk mt-2 self-start text-xs" onClick={forget}>
          Начать новое обращение
        </button>
      )}
    </div>
  );
}
