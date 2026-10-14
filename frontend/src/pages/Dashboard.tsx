import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getUser } from "../api";
import { BookOpen, Calendar, Award, Users, ArrowRight } from "lucide-react";
import StatCard from "../components/StatCard";
import { useGrowWidth, useReveal, useTilt } from "../hooks/useMotion";

type Enrollment = {
  progress: number;
  completed: boolean;
  course: { id: string; title: string; teacher: { fullName: string } };
};

/** Строка курса: карточка с наклоном и неоновым прогресс-баром, который «растёт». */
function CourseRow({ e }: { e: Enrollment }) {
  const width = useGrowWidth(e.progress);
  const tiltRef = useTilt<HTMLDivElement>(5);

  return (
    <Link to={`/courses/${e.course.id}`} className="block">
      <div ref={tiltRef} className="card card-hover card-lit p-4">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-800">{e.course.title}</div>
            <div className="text-sm text-slate-500">{e.course.teacher.fullName}</div>
          </div>
          <div className="neon-text shrink-0 text-lg font-extrabold tabular-nums">{e.progress}%</div>
        </div>
        <div className="progress mt-3">
          <div className="progress-bar" style={{ width }} />
        </div>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const user = getUser<{ fullName: string; role: string }>();
  const [items, setItems] = useState<Enrollment[]>([]);
  const listRef = useReveal<HTMLDivElement>(0.05);

  useEffect(() => {
    api<Enrollment[]>("/me/enrollments").then(setItems).catch(() => setItems([]));
  }, []);

  const done = items.filter((i) => i.completed).length;
  const roleLabel: Record<string, string> = {
    STUDENT: "Студент",
    TEACHER: "Преподаватель",
    ADMIN: "Администратор",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-title">Привет, {user?.fullName}</h1>
        <p className="mt-1 text-slate-500">Личный кабинет: расписание, прогресс и записи занятий.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BookOpen} label="Курсы" value={items.length} index={0} />
        <StatCard icon={Award} label="Завершено" value={done} index={1} />

        <div className="reveal" style={{ transitionDelay: "140ms" }}>
          <Link to="/schedule" className="stat tilt block h-full">
            <span className="stat-icon">
              <Calendar size={20} />
            </span>
            <div className="flex items-center gap-1 text-xl font-extrabold text-slate-800">
              Расписание <ArrowRight size={16} className="text-neon-300" />
            </div>
            <div className="text-sm text-slate-500">Ближайшие занятия</div>
          </Link>
        </div>

        <div className="reveal" style={{ transitionDelay: "210ms" }}>
          <div className="stat tilt h-full">
            <span className="stat-icon">
              <Users size={20} />
            </span>
            <div className="text-xl font-extrabold text-slate-800">
              {user ? roleLabel[user.role] || user.role : "—"}
            </div>
            <div className="text-sm text-slate-500">Ваша роль</div>
          </div>
        </div>
      </div>

      <div ref={listRef} className="reveal card card-lit p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">Мои курсы</h2>
          <Link to="/courses" className="chip transition hover:border-neon-400/50 hover:text-neon-300">
            Каталог <ArrowRight size={12} />
          </Link>
        </div>
        <div className="space-y-4">
          {items.length === 0 && (
            <p className="text-slate-500">
              Пока нет записей. Откройте{" "}
              <Link to="/courses" className="text-neon-300 hover:underline">
                каталог курсов
              </Link>
              .
            </p>
          )}
          {items.map((e) => (
            <CourseRow key={e.course.id} e={e} />
          ))}
        </div>
      </div>
    </div>
  );
}
