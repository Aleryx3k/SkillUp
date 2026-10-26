import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import Stars from "./Stars";

type Application = { id: string; name: string; email: string; phone: string | null; message: string | null; status: "NEW" | "DONE"; course: { id: string; title: string } | null; createdAt: string };
type AdminReview = { id: string; rating: number; text: string; status: "PENDING" | "APPROVED" | "HIDDEN"; author: { fullName: string; email: string } | null; course: { id: string; title: string } | null; createdAt: string };
type TicketRow = { id: string; status: "OPEN" | "CLOSED"; name: string; email: string; messagesCount: number; preview: string; updatedAt: string };
type TicketFull = { id: string; status: "OPEN" | "CLOSED"; name: string; email: string; messages: { id: string; author: "USER" | "STAFF"; text: string; createdAt: string }[] };

const DATE_TIME = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const REVIEW_LABEL = { PENDING: "На проверке", APPROVED: "Опубликован", HIDDEN: "Скрыт" } as const;
type Tab = "applications" | "reviews" | "support";

function messageOf(err: unknown) {
  return err instanceof TypeError ? "Нет связи с сервером." : err instanceof Error ? err.message : "Ошибка";
}

/** Публичная часть для администратора (ТЗ FR-29, FR-30, FR-32): заявки на курс, модерация отзывов, ответы в поддержке. */
export default function AdminPublic() {
  const [tab, setTab] = useState<Tab>("applications");
  const tabs: [Tab, string][] = [["applications", "Заявки"], ["reviews", "Отзывы"], ["support", "Поддержка"]];
  return (
    <section className="card p-5" aria-label="Публичная часть сайта">
      <h2 className="section-title">Публичная часть</h2>
      <div className="mt-3 flex gap-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`btn btn-sm ${tab === id ? "btn-primary" : "btn-outline"}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tab === "applications" && <Applications />}
        {tab === "reviews" && <Reviews />}
        {tab === "support" && <Support />}
      </div>
    </section>
  );
}

function useList<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setItems(await api<T[]>(path));
      setError("");
    } catch (e) {
      setError(messageOf(e));
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { items, error, reload, setError };
}

function Applications() {
  const { items, error, reload, setError } = useList<Application>("/admin/applications");
  const toggle = async (a: Application) => {
    try {
      await api(`/admin/applications/${a.id}`, { method: "PATCH", body: JSON.stringify({ status: a.status === "NEW" ? "DONE" : "NEW" }) });
      await reload();
    } catch (e) {
      setError(messageOf(e));
    }
  };
  return (
    <>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {items === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}
      {items?.length === 0 && <p className="text-sm text-slate-500">Заявок пока нет.</p>}
      <ul className="divide-y divide-slate-200/60">
        {items?.map((a) => (
          <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-semibold text-slate-900">{a.name}</div>
              <div className="text-slate-600">{a.email}{a.phone ? ` · ${a.phone}` : ""}</div>
              <div className="text-slate-500">{a.course ? `Курс: ${a.course.title}` : "Курс не выбран"} · {DATE_TIME.format(new Date(a.createdAt))}</div>
              {a.message && <p className="mt-1 whitespace-pre-line text-slate-700">{a.message}</p>}
            </div>
            <button className={`btn btn-sm ${a.status === "NEW" ? "btn-primary" : "btn-outline"}`} onClick={() => void toggle(a)} aria-label={`${a.name}: ${a.status === "NEW" ? "отметить обработанной" : "вернуть в новые"}`}>
              {a.status === "NEW" ? "Обработано" : "Обработана ✓"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Reviews() {
  const { items, error, reload, setError } = useList<AdminReview>("/admin/reviews");
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(messageOf(e));
    }
  };
  const setStatus = (r: AdminReview, status: AdminReview["status"]) => act(() => api(`/admin/reviews/${r.id}`, { method: "PATCH", body: JSON.stringify({ status }) }));
  return (
    <>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {items === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}
      {items?.length === 0 && <p className="text-sm text-slate-500">Отзывов пока нет.</p>}
      <ul className="divide-y divide-slate-200/60">
        {items?.map((r) => (
          <li key={r.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars value={r.rating} size={14} />
              <span className="font-semibold text-slate-900">{r.author?.fullName ?? "Пользователь удалён"}</span>
              <span className="text-slate-500">{r.author?.email}</span>
              <span className="chip">{REVIEW_LABEL[r.status]}</span>
            </div>
            <div className="text-slate-500">{r.course?.title} · {DATE_TIME.format(new Date(r.createdAt))}</div>
            <p className="mt-1 whitespace-pre-line text-slate-700">{r.text}</p>
            <div className="mt-2 flex gap-2">
              {r.status !== "APPROVED" && <button className="btn btn-primary btn-sm" onClick={() => void setStatus(r, "APPROVED")}>Опубликовать</button>}
              {r.status !== "HIDDEN" && <button className="btn btn-outline btn-sm" onClick={() => void setStatus(r, "HIDDEN")}>Скрыть</button>}
              <button className="btn btn-outline btn-sm" onClick={() => window.confirm("Удалить отзыв насовсем?") && void act(() => api(`/admin/reviews/${r.id}`, { method: "DELETE" }))}>Удалить</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Support() {
  const { items, error, reload, setError } = useList<TicketRow>("/admin/support/tickets");
  const [open, setOpen] = useState<TicketFull | null>(null);
  const [reply, setReply] = useState("");

  const show = async (id: string) => {
    try {
      setOpen(await api<TicketFull>(`/admin/support/tickets/${id}`));
    } catch (e) {
      setError(messageOf(e));
    }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open || !reply.trim()) return;
    try {
      setOpen(await api<TicketFull>(`/admin/support/tickets/${open.id}/messages`, { method: "POST", body: JSON.stringify({ text: reply }) }));
      setReply("");
      await reload();
    } catch (err) {
      setError(messageOf(err));
    }
  };
  const setStatus = async (status: "OPEN" | "CLOSED") => {
    if (!open) return;
    try {
      await api(`/admin/support/tickets/${open.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      await show(open.id);
      await reload();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {items === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}
        {items?.length === 0 && <p className="text-sm text-slate-500">Обращений пока нет.</p>}
        <ul className="divide-y divide-slate-200/60">
          {items?.map((t) => (
            <li key={t.id}>
              <button className={`w-full py-3 text-left text-sm ${open?.id === t.id ? "font-semibold" : ""}`} onClick={() => void show(t.id)}>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{t.name}</span>
                  <span className={`chip ${t.status === "OPEN" ? "" : "chip-ok"}`}>{t.status === "OPEN" ? "Открыто" : "Закрыто"}</span>
                </div>
                <div className="text-slate-500">{t.email} · {DATE_TIME.format(new Date(t.updatedAt))}</div>
                <div className="truncate text-slate-600">{t.preview}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && (
        <div className="rounded-xl border border-slate-200 p-3" aria-label="Диалог">
          <div className="mb-2 flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold">{open.name} · {open.email}</span>
            <button className="btn btn-outline btn-sm" onClick={() => void setStatus(open.status === "OPEN" ? "CLOSED" : "OPEN")}>
              {open.status === "OPEN" ? "Закрыть" : "Открыть снова"}
            </button>
          </div>
          <div className="max-h-[320px] space-y-2 overflow-y-auto">
            {open.messages.map((m) => (
              <div key={m.id} className={`flex ${m.author === "STAFF" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.author === "STAFF" ? "bg-neon-600 text-white" : "bg-slate-100 text-slate-800"}`}>
                  <div className="whitespace-pre-line break-words">{m.text}</div>
                  <div className={`mt-1 text-[11px] ${m.author === "STAFF" ? "text-white/70" : "text-slate-500"}`}>{DATE_TIME.format(new Date(m.createdAt))}</div>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="mt-3 flex gap-2">
            <input className="input flex-1" placeholder="Ответ" aria-label="Ответ" value={reply} maxLength={2000} onChange={(e) => setReply(e.target.value)} />
            <button className="btn btn-primary" disabled={!reply.trim()}>Ответить</button>
          </form>
        </div>
      )}
    </div>
  );
}
