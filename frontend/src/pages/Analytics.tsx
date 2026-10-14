import { useEffect, useState } from "react";
import { api } from "../api";
import { BookOpen, Users, CheckCircle2, BarChart3, ClipboardList } from "lucide-react";
import StatCard from "../components/StatCard";
import { useReveal } from "../hooks/useMotion";

type Overview = {
  courses: number;
  students: number;
  enrollments: number;
  completed: number;
  completionRate: number;
  avgQuizScore: number;
  quizAttempts: number;
  assignmentsPending: number;
  assignmentsGraded: number;
};

/** Заглушка на время загрузки — неоновое «мерцание». */
function Loading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card p-5">
          <div className="skeleton h-11 w-11 rounded-xl" />
          <div className="skeleton mt-3 h-7 w-20" />
          <div className="skeleton mt-2 h-4 w-28" />
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const summaryRef = useReveal<HTMLDivElement>();

  useEffect(() => {
    api<Overview>("/analytics/overview").then(setData).catch((e) => setError((e as Error).message));
  }, []);

  if (error) return <div className="text-red-400">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Аналитика успеваемости</h1>
        <p className="mt-1 text-slate-500">
          Сводка по вашим курсам: охват студентов, завершаемость, результаты тестов и проверка заданий.
        </p>
      </div>

      {!data ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard icon={BookOpen} label="Курсов" value={data.courses} index={0} />
            <StatCard icon={Users} label="Студентов" value={data.students} index={1} />
            <StatCard icon={CheckCircle2} label="Завершили курс" value={data.completed} index={2} />
            <StatCard
              icon={BarChart3}
              label="Средний балл тестов"
              value={data.avgQuizScore}
              decimals={1}
              index={3}
            />
            <StatCard
              icon={ClipboardList}
              label="Заданий на проверку"
              value={data.assignmentsPending}
              index={4}
            />
            <StatCard
              icon={ClipboardList}
              label="Проверено заданий"
              value={data.assignmentsGraded}
              index={5}
            />
          </div>

          <div ref={summaryRef} className="reveal grid gap-4 lg:grid-cols-2">
            <div className="card card-lit p-6">
              <h2 className="text-lg font-bold text-slate-800">Завершаемость</h2>
              <p className="mt-1 text-sm text-slate-500">
                {data.completed} из {data.enrollments} записей прошли курс полностью
              </p>
              <div className="progress mt-4 h-3">
                <div className="progress-bar" style={{ width: `${Math.min(100, data.completionRate)}%` }} />
              </div>
              <div className="neon-text mt-2 text-2xl font-extrabold tabular-nums">
                {data.completionRate}%
              </div>
            </div>

            <div className="card card-lit p-6">
              <h2 className="text-lg font-bold text-slate-800">Активность</h2>
              <p className="mt-1 text-sm text-slate-500">
                Всего попыток прохождения тестов: {data.quizAttempts} · Записей на курсы: {data.enrollments}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip">Попыток: {data.quizAttempts}</span>
                <span className="chip">Записей: {data.enrollments}</span>
                <span className="chip">Ждут проверки: {data.assignmentsPending}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}