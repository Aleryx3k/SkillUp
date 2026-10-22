import { useEffect, useState } from "react";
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

export default function Schedule() {
  const [items, setItems] = useState<Webinar[]>([]);
  useEffect(() => {
    api<Webinar[]>("/schedule").then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="page-title">Расписание</h1>
      <WeekCalendar items={items} />
      <div className="space-y-3">
        {items.map((w, i) => (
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
        {items.length === 0 && <p className="text-slate-500">Нет занятий. Запишитесь на курс.</p>}
      </div>
    </div>
  );
}
