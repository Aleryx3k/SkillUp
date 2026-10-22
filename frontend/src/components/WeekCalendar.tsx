import { useState } from "react";
import { Link } from "react-router-dom";

export type CalendarWebinar = { id: string; title: string; startTime: string; isLive?: boolean };

const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

/** Понедельник недели со сдвигом `offset` недель от текущей. */
function monday(offset: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
}

const time = (d: Date) => d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

/** Сетка недели из макета: прошедшие дни приглушены, сегодня выделен синей кромкой. */
export default function WeekCalendar({ items }: { items: CalendarWebinar[] }) {
  const [week, setWeek] = useState(0);
  const start = monday(week);
  const today = new Date().toDateString();
  const now = new Date();

  return (
    <div className="card p-[18px]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="section-title">Расписание недели</h3>
        <div className="flex gap-1.5">
          <button className="btn btn-outline btn-sm" aria-label="Предыдущая неделя" onClick={() => setWeek(week - 1)}>
            ←
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setWeek(0)}>
            Сегодня
          </button>
          <button className="btn btn-outline btn-sm" aria-label="Следующая неделя" onClick={() => setWeek(week + 1)}>
            →
          </button>
        </div>
      </div>
      <div key={week} className="grid grid-cols-[repeat(7,minmax(120px,1fr))] gap-1.5 overflow-x-auto pb-1">
        {DAYS.map((name, i) => {
          const day = new Date(start);
          day.setDate(start.getDate() + i);
          const isToday = day.toDateString() === today;
          const isPast = !isToday && day < now;
          const events = items.filter((w) => new Date(w.startTime).toDateString() === day.toDateString());
          return (
            <div
              key={name}
              style={{ "--i": i } as React.CSSProperties}
              className={`spring-in min-h-[116px] rounded-lg border p-1.5 ${
                isToday
                  ? "border-neon-600 bg-surface shadow-[inset_0_3px_0_#2f4bff]"
                  : "border-slate-200 bg-slate-50"
              } ${isPast ? "opacity-55" : ""}`}
            >
              <b className="mb-1.5 block text-[13px]">
                {name}, {day.getDate()}
              </b>
              {events.map((w, n) => (
                <Link
                  key={w.id}
                  to={`/webinars/${w.id}`}
                  style={{ "--i": Math.min(i + n + 2, 10) } as React.CSSProperties}
                  className="spring-in mb-1 block rounded-[5px] border-l-[3px] border-pk bg-neon-50 px-[5px] py-1 text-[11.5px] leading-tight hover:bg-neon-100"
                >
                  <i className="font-extrabold not-italic">{time(new Date(w.startTime))}</i> {w.title}
                  {w.isLive && <span className="ml-1 animate-pulse font-bold text-pk">● эфир</span>}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
