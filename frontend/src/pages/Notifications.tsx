import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

type Item = {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
};

export default function Notifications() {
  const [items, setItems] = useState<Item[]>([]);

  const load = () => api<Item[]>("/me/notifications").then(setItems).catch(() => setItems([]));
  useEffect(() => {
    load();
  }, []);

  const readAll = async () => {
    await api("/me/notifications/read-all", { method: "POST" });
    load();
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Уведомления</h1>
        <button onClick={readAll} className="hit text-sm font-semibold text-neon-300 hover:underline">
          Прочитать все
        </button>
      </div>
      <div className="card divide-y">
        {items.length === 0 && <p className="p-6 text-slate-500">Пока нет уведомлений.</p>}
        {items.map((n) => (
          <Link
            key={n.id}
            to={n.link || "/"}
            onClick={async () => {
              if (!n.isRead) await api(`/notifications/${n.id}/read`, { method: "POST" });
              load();
            }}
            className={`block p-4 transition hover:bg-slate-50 ${n.isRead ? "" : "bg-neon-50/60"}`}
          >
            <div className="font-medium text-slate-800">{n.title}</div>
            {n.body && <div className="text-sm text-slate-500 mt-1">{n.body}</div>}
            <div className="text-xs text-slate-500 mt-1">{new Date(n.createdAt).toLocaleString("ru-RU")}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}