import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import PublicShell from "../components/PublicShell";
import { usePageMeta } from "../hooks/usePageMeta";

type Teacher = { id: string; fullName: string; bio: string | null; courses: { id: string; title: string }[] };

/** Портфолио преподавателей (ТЗ FR-31): имя, описание опыта и курсы. Почта и контакты не показываются. */
export default function Teachers() {
  usePageMeta("Преподаватели", "Преподаватели SkillUp: опыт и курсы.");
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Teacher[]>("/public/teachers").then(setTeachers).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <PublicShell>
      <h1 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">Преподаватели</h1>
      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}
      {teachers === null && !error && <p className="mt-6 text-slate-500">Загрузка…</p>}
      {teachers?.length === 0 && <p className="mt-6 text-slate-500">Список преподавателей пока пуст.</p>}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {teachers?.map((t) => (
          <article key={t.id} className="card p-6">
            <h2 className="font-display text-lg font-bold">{t.fullName}</h2>
            {t.bio ? <p className="mt-2 whitespace-pre-line text-slate-600">{t.bio}</p> : <p className="mt-2 text-slate-400">Описание опыта пока не заполнено.</p>}
            {t.courses.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {t.courses.map((c) => (
                  <li key={c.id}>
                    <Link to={`/catalog/${c.id}`} className="chip">
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </PublicShell>
  );
}
