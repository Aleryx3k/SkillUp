import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { api } from "../api";

export type Notification = {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationBell() {
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const [list, u] = await Promise.all([
        api<Notification[]>("/me/notifications"),
        api<{ count: number }>("/me/notifications/unread-count"),
      ]);
      setItems(list);
      setUnread(u.count);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    load();
    const t = window.setInterval(load, 30000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const readAll = async () => {
    await api("/me/notifications/read-all", { method: "POST" });
    load();
  };

  const openItem = async (n: Notification) => {
    if (!n.isRead) await api(`/notifications/${n.id}/read`, { method: "POST" });
    setOpen(false);
    load();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="icon-btn relative"
        aria-label="Уведомления"
      >
        <Bell size={20} className="text-slate-600" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-[18px] h-[18px] place-items-center rounded-full bg-pink-500 px-1 text-[11px] font-bold text-white shadow-glow-pink animate-pulse-ring">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] animate-pop-in overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-pop z-50">
          <div className="flex justify-between items-center px-4 py-2 border-b border-slate-100 bg-slate-50">
            <span className="text-sm font-semibold text-slate-800">Уведомления</span>
            <button onClick={readAll} className="hit text-xs font-semibold text-neon-600 hover:underline">
              Прочитать все
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && <p className="p-4 text-sm text-slate-500">Пока нет уведомлений.</p>}
            {items.slice(0, 12).map((n) => (
              <Link
                key={n.id}
                to={n.link || "/"}
                onClick={() => openItem(n)}
                className={`block px-4 py-3 border-b border-slate-100 last:border-0 transition hover:bg-slate-50 ${
                  n.isRead ? "" : "bg-neon-50/60"
                }`}
              >
                <div className="text-sm font-medium text-slate-800">{n.title}</div>
                {n.body && <div className="text-xs text-slate-500 mt-0.5">{n.body}</div>}
                <div className="text-[11px] text-slate-500 mt-1">{new Date(n.createdAt).toLocaleString("ru-RU")}</div>
              </Link>
            ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 bg-slate-50 py-2 text-center text-xs font-semibold text-neon-600 transition hover:bg-neon-50">
            Все уведомления
          </Link>
        </div>
      )}
    </div>
  );
}