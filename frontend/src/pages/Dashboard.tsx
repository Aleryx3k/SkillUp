import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getUser } from "../api";
import WeekCalendar, { type CalendarWebinar } from "../components/WeekCalendar";
import { useGrowWidth } from "../hooks/useMotion";

type Enrollment = {
  progress: number;
  completed: boolean;
  course: { id: string; title: string; teacher: { fullName: string } };
};

type Webinar = CalendarWebinar & { endTime: string; course: { title: string } };

const DAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

/** «Ср, 18:30. Начнётся через 1 ч 56 мин» — как в баннере макета. */
function countdown(start: Date) {
  const mins = Math.max(0, Math.round((start.getTime() - Date.now()) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const when = `${DAYS[start.getDay()]}, ${start.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  const left = [d && `${d} д`, h && `${h} ч`, !d && `${mins % 60} мин`].filter(Boolean).join(" ");
  return `${when}. Начнётся через ${left}`;
}

/** Строка курса: название и преподаватель, полоса прогресса, процент. */
function CourseRow({ e, first }: { e: Enrollment; first: boolean }) {
  const width = useGrowWidth(e.progress);
  return (
    <Link
      to={`/courses/${e.course.id}`}
      className={`grid grid-cols-[minmax(0,1fr)_64px_50px] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_90px_50px] ${
        first ? "" : "border-t border-slate-200"
      }`}
    >
      <div className="min-w-0">
        <b className="block truncate">{e.course.title}</b>
        <small className="block truncate text-[13px] text-slate-500">{e.course.teacher.fullName}</small>
      </div>
      <div className="progress">
        <div className="progress-bar" style={{ width }} />
      </div>
      <em className="text-right font-extrabold not-italic tabular-nums">{e.progress}%</em>
    </Link>
  );
}

function Kpi({ value, label, hint }: { value: string | number; label: string; hint?: string }) {
  return (
    <div className="stat">
      <small className="block text-[13px] text-slate-500">{label}</small>
      <b className="stat-value">{value}</b>
      {hint && <small className="block text-[13px] text-slate-500">{hint}</small>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const user = getUser<{ fullName: string; role: string }>();
  const [items, setItems] = useState<Enrollment[]>([]);
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [, tick] = useState(0);

  useEffect(() => {
    api<Enrollment[]>("/me/enrollments").then(setItems).catch(() => setItems([]));
    api<Webinar[]>("/schedule").then(setWebinars).catch(() => setWebinars([]));
    // Обратный отсчёт в баннере обновляется раз в минуту
    const t = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const isTeacher = user?.role === "TEACHER" || user?.role === "ADMIN";
  const firstName = (user?.fullName || "").trim().split(/\s+/)[0];
  const inWork = items.filter((i) => !i.completed).length;
  const done = items.length - inWork;
  const avg = items.length ? Math.round(items.reduce((a, i) => a + i.progress, 0) / items.length) : 0;
  const now = Date.now();
  const next =
    webinars.find((w) => w.isLive) ||
    webinars.find((w) => new Date(w.endTime || w.startTime).getTime() > now && new Date(w.startTime).getTime() > now);

  return (
    <div>
      <h1 className="page-title">{firstName ? `${isTeacher ? "Здравствуйте" : "Привет"}, ${firstName}` : "Мой кабинет"}</h1>
      <p className="text-slate-500">Расписание, записи и тесты в одной среде.</p>

      {next ? (
        <div className="hero my-[18px]">
          <div className="min-w-0">
            <small className="block text-[13px] opacity-90">{next.isLive ? "Идёт сейчас" : "Ближайший вебинар"}</small>
            <h3 className="my-0.5 font-display text-[1.2rem] font-bold leading-tight">{next.title}</h3>
            <small className="block text-[13px] opacity-90">
              {next.isLive ? next.course.title : countdown(new Date(next.startTime))}
            </small>
          </div>
          <button className="btn btn-lemon" onClick={() => navigate(`/webinars/${next.id}`)}>
            {isTeacher ? "Открыть студию" : "Открыть вебинар"}
          </button>
        </div>
      ) : (
        <div className="hero my-[18px]">
          <div>
            <small className="block text-[13px] opacity-90">Ближайший вебинар</small>
            <h3 className="my-0.5 font-display text-[1.2rem] font-bold leading-tight">Эфиров пока не запланировано</h3>
            <small className="block text-[13px] opacity-90">Запишитесь на курс, чтобы видеть его вебинары</small>
          </div>
          <button className="btn btn-lemon" onClick={() => navigate("/courses")}>
            Каталог курсов
          </button>
        </div>
      )}

      <div className="mb-3.5 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <Kpi value={inWork} label="Курсов в работе" />
        <Kpi value={`${avg}%`} label="Средний прогресс" />
        <Kpi value={done} label="Курсов завершено" />
      </div>

      <div className="mb-3.5">
        <WeekCalendar items={webinars} />
      </div>

      <div className="card p-[18px]">
        <div className="mb-1 flex items-center justify-between gap-3">
          <h3 className="section-title">Мои курсы</h3>
          <Link to="/courses" className="lnk">
            Каталог →
          </Link>
        </div>
        {items.length === 0 && (
          <p className="py-2 text-slate-500">
            Пока нет записей. Откройте{" "}
            <Link to="/courses" className="lnk">
              каталог курсов
            </Link>
            .
          </p>
        )}
        {items.map((e, i) => (
          <CourseRow key={e.course.id} e={e} first={i === 0} />
        ))}
      </div>
    </div>
  );
}
