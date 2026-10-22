import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, Plus, Search, Users, X } from "lucide-react";
import { api, getUser } from "../api";
import { useTilt } from "../hooks/useMotion";

type Course = {
  id: string;
  title: string;
  description: string;
  teacher: { fullName: string };
  _count: { enrollments: number };
};

// Карточка курса с 3D-наклоном и неоновой кромкой при наведении.
function CourseCard({ c, index }: { c: Course; index: number }) {
  const tiltRef = useTilt<HTMLDivElement>(6);

  return (
    <Link to={`/courses/${c.id}`} className="spring-in block" style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
      <div ref={tiltRef} className="card card-hover card-lit p-6">
        <span className="stat-icon">
          <BookOpen size={20} />
        </span>
        <h3 className="text-xl font-bold text-slate-800">{c.title}</h3>
        <p className="mt-2 line-clamp-2 text-slate-500">{c.description}</p>
        <div className="mt-4 flex items-center gap-1.5 text-sm text-slate-500">
          <Users size={14} className="text-neon-300" /> {c.teacher.fullName} · {c._count.enrollments} студентов
        </div>
      </div>
    </Link>
  );
}

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") || "").trim();
  const needle = q.toLowerCase();
  const user = getUser<{ role: string }>();
  const canCreate = user?.role === "TEACHER" || user?.role === "ADMIN";

  const load = () => api<Course[]>("/courses").then(setCourses);

  useEffect(() => {
    load();
  }, []);

  const setQ = (value: string) =>
    setParams(value ? { q: value } : {}, { replace: true });

  const filtered = courses.filter(
    (c) =>
      !needle ||
      c.title.toLowerCase().includes(needle) ||
      c.description?.toLowerCase().includes(needle) ||
      c.teacher.fullName?.toLowerCase().includes(needle)
  );

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/courses", { method: "POST", body: JSON.stringify({ title, description }) });
    setTitle("");
    setDescription("");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Курсы</h1>
          <p className="mt-1 text-sm text-slate-500">
            {q ? `Найдено по запросу «${q}»: ${filtered.length}` : `Всего курсов: ${courses.length}`}
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            className="input pl-10 pr-9"
            placeholder="Поиск по курсам…"
            aria-label="Поиск по курсам"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button
              type="button"
              aria-label="Сбросить поиск"
              onClick={() => setQ("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {canCreate && (
        <form onSubmit={create} className="card grid gap-3 p-5 md:grid-cols-3">
          <input className="input" placeholder="Название курса" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="input" placeholder="Описание" value={description} onChange={(e) => setDescription(e.target.value)} />
          <button className="btn btn-primary">
            <Plus size={16} /> Создать курс
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="card grid place-items-center gap-2 p-12 text-center">
          <Search size={24} className="text-slate-500" />
          <p className="text-sm font-semibold text-slate-600">Ничего не найдено</p>
          <p className="text-sm text-slate-500">Попробуйте изменить запрос или очистить поиск</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c, i) => (
            <CourseCard key={c.id} c={c} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
