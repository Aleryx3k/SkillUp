import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import WeekCalendar from "../components/WeekCalendar";

type Webinar = {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  isLive: boolean;
  course: { title: string };
  teacher: { fullName: string };
};

/** Текст ошибки для пользователя: сбой сети (fetch бросает TypeError по-английски) переводим. */
function messageOf(err: unknown) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : "Не удалось загрузить расписание";
}

export default function Schedule() {
  // null — ещё загружается: пустую страницу с подсказкой «Нет занятий» до ответа сервера не показываем.
  const [items, setItems] = useState<Webinar[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const list = await api<Webinar[]>("/schedule");
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="page-title">Расписание</h1>
      {error && (
        <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-red-600">
          {error}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
            Повторить
          </button>
        </div>
      )}
      {items === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}
      <WeekCalendar items={items ?? []} />
      <div className="space-y-3">
        {(items ?? []).map((w, i) => (
          <Link
            key={w.id}
            to={`/webinars/${w.id}`}
            style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
            className="card card-hover spring-in block p-5"
          >
            <div className="flex justify-between">
              <div>
                <div className="font-bold">{w.title}</div>
                <div className="text-sm text-slate-500">
                  {w.course.title} · {w.teacher.fullName}
                </div>
              </div>
              {w.isLive && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-red-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" aria-hidden="true" />
                  LIVE
                </span>
              )}
            </div>
            <div className="text-sm text-slate-500 mt-2">
              {new Date(w.startTime).toLocaleString("ru-RU")} — {new Date(w.endTime).toLocaleString("ru-RU")}
            </div>
          </Link>
        ))}
        {items !== null && items.length === 0 && <p className="text-slate-500">Нет занятий. Запишитесь на курс.</p>}
      </div>
    </div>
  );
}
