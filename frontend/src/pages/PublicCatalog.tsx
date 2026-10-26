import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Search } from "lucide-react";
import { api } from "../api";
import PublicShell from "../components/PublicShell";
import Stars from "../components/Stars";
import { usePageMeta } from "../hooks/usePageMeta";

export type PublicCourseCard = {
  id: string;
  title: string;
  description: string | null;
  teacher: { id: string; fullName: string } | null;
  modulesCount: number;
  lessonsCount: number;
  studentsCount: number;
  rating: { count: number; average: number | null };
};

/** Каталог курсов без входа с поиском по названию (ТЗ FR-29). Содержимое уроков здесь не показывается. */
export default function PublicCatalog() {
  usePageMeta("Курсы", "Каталог курсов SkillUp: программа, преподаватель, отзывы. Поиск по названию.");
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState<PublicCourseCard[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    // Пауза после ввода: запрос на каждую букву ни к чему.
    const timer = setTimeout(() => {
      api<PublicCourseCard[]>(`/public/courses?search=${encodeURIComponent(query.trim())}`)
        .then((list) => current && (setCourses(list), setError("")))
        .catch((e: Error) => current && setError(e.message));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <PublicShell>
      <h1 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">Курсы</h1>
      <p className="mt-2 max-w-[560px] text-slate-500">Посмотрите программу и преподавателя. Чтобы начать учиться, зарегистрируйтесь или оставьте заявку.</p>
      <label className="relative mt-6 block max-w-md">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input className="input pl-10" type="search" placeholder="Поиск по названию" aria-label="Поиск по названию" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={100} />
      </label>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
      {courses === null && !error && <p className="mt-6 text-slate-500">Загрузка…</p>}
      {courses !== null && courses.length === 0 && <p className="mt-6 text-slate-500">{query.trim() ? "Ничего не найдено." : "Курсов пока нет."}</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses?.map((c) => (
          <Link key={c.id} to={`/catalog/${c.id}`} className="card card-hover flex h-full flex-col p-6">
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-neon-50 text-neon-600">
              <BookOpen size={22} aria-hidden="true" />
            </span>
            <h2 className="font-display text-[1.05rem] font-bold leading-snug">{c.title}</h2>
            {c.description && <p className="mt-1.5 line-clamp-3 text-slate-500">{c.description}</p>}
            <div className="mt-auto pt-4 text-sm text-slate-500">
              {c.teacher && <div>{c.teacher.fullName}</div>}
              <div className="mt-1 flex flex-wrap items-center gap-x-3">
                <span>
                  {c.modulesCount} мод. · {c.lessonsCount} ур.
                </span>
                {c.rating.average !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Stars value={c.rating.average} size={14} /> {c.rating.average} ({c.rating.count})
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </PublicShell>
  );
}
