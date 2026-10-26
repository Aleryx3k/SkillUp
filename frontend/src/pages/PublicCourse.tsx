import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getToken } from "../api";
import { api } from "../api";
import ApplyForm from "../components/ApplyForm";
import { usePageMeta } from "../hooks/usePageMeta";
import PublicShell from "../components/PublicShell";
import { ReviewCard, type PublicReview } from "../components/ReviewsList";
import Stars from "../components/Stars";
import type { PublicCourseCard } from "./PublicCatalog";

type PublicCourseDetail = PublicCourseCard & {
  teacher: { id: string; fullName: string; bio: string | null } | null;
  modules: { id: string; title: string; lessons: { id: string; title: string }[] }[];
  reviews: PublicReview[];
};

/** Страница курса без входа: описание, программа (только названия), преподаватель, отзывы, форма заявки. */
export default function PublicCourse() {
  const { id } = useParams();
  const [course, setCourse] = useState<PublicCourseDetail | null>(null);
  const [error, setError] = useState("");
  usePageMeta(course?.title ?? "Курс", course?.description?.slice(0, 160) || "Страница курса SkillUp.");

  useEffect(() => {
    setCourse(null);
    api<PublicCourseDetail>(`/public/courses/${id}`).then(setCourse).catch((e: Error) => setError(e.message));
  }, [id]);

  return (
    <PublicShell>
      <Link to="/catalog" className="lnk text-sm">
        ← Все курсы
      </Link>
      {error && (
        <p role="alert" className="mt-6 text-red-600">
          {error}
        </p>
      )}
      {!course && !error && <p className="mt-6 text-slate-500">Загрузка…</p>}
      {course && (
        <div className="mt-4 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h1 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">{course.title}</h1>
            {course.rating.average !== null && (
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                <Stars value={course.rating.average} /> {course.rating.average} · отзывов: {course.rating.count}
              </p>
            )}
            {course.description && <p className="mt-4 whitespace-pre-line text-slate-700">{course.description}</p>}
            {course.teacher && (
              <div className="card mt-6 p-5">
                <div className="text-sm text-slate-500">Преподаватель</div>
                <Link to={`/teachers`} className="font-semibold text-slate-900">
                  {course.teacher.fullName}
                </Link>
                {course.teacher.bio && <p className="mt-1 whitespace-pre-line text-slate-600">{course.teacher.bio}</p>}
              </div>
            )}
            <h2 className="section-title mt-8">Программа</h2>
            {course.modules.length === 0 && <p className="mt-2 text-slate-500">Программа пока не заполнена.</p>}
            <ol className="mt-3 space-y-3">
              {course.modules.map((m, i) => (
                <li key={m.id} className="card p-4">
                  <div className="font-semibold">
                    {i + 1}. {m.title}
                  </div>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
                    {m.lessons.map((l) => (
                      <li key={l.id}>{l.title}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            {course.reviews.length > 0 && (
              <>
                <h2 className="section-title mt-8">Отзывы</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {course.reviews.map((r) => (
                    <ReviewCard key={r.id} r={r} />
                  ))}
                </div>
              </>
            )}
          </div>
          <aside>
            <h2 className="section-title mb-3">Записаться</h2>
            {getToken() ? (
              <Link to={`/courses/${course.id}`} className="btn btn-primary">
                Открыть в кабинете
              </Link>
            ) : (
              <>
                <Link to="/login?mode=register" className="btn btn-primary mb-4">
                  Создать аккаунт и учиться
                </Link>
                <p className="mb-3 text-sm text-slate-500">Или оставьте заявку — мы свяжемся с вами.</p>
                <ApplyForm courseId={course.id} />
              </>
            )}
          </aside>
        </div>
      )}
    </PublicShell>
  );
}
