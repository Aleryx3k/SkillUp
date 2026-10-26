import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReviewForm from "../components/ReviewForm";
import { api, getUser } from "../api";

type Lesson = { id: string; title: string; orderNum: number; quizzes: { id: string }[] };
type Module = { id: string; title: string; lessons: Lesson[] };
type Webinar = { id: string; title: string; startTime: string; isLive: boolean };
type MyCourse = { id: string; lessons: { id: string; completed: boolean }[] };
type Course = {
  id: string;
  title: string;
  description: string;
  teacher: { fullName: string };
  teacherId: string;
  modules: Module[];
  webinars: Webinar[];
  enrollments: { progress: number; completed: boolean }[];
};

export default function CoursePage() {
  const { id } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [threads, setThreads] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [msg, setMsg] = useState("");
  const [loadError, setLoadError] = useState("");
  const [forumNote, setForumNote] = useState("");
  const [doneLessons, setDoneLessons] = useState<Set<string> | null>(null); // пройденные уроки записанного студента
  const user = getUser<{ id: string; role: string }>();

  const load = async () => {
    try {
      const c = await api<Course>(`/courses/${id}`);
      setCourse(c);
      setLoadError("");
      if (c.enrollments?.length) {
        api<MyCourse[]>("/me/courses")
          .then((list) => setDoneLessons(new Set(list.find((x) => x.id === c.id)?.lessons.filter((l) => l.completed).map((l) => l.id) ?? [])))
          .catch(() => setDoneLessons(null));
      }
    } catch (e) {
      setLoadError((e as Error).message);
      return;
    }
    // Форум открыт записанным, владельцу курса и администратору: остальным сервер отвечает 403 с понятным текстом.
    try {
      setThreads(await api<any[]>(`/forum/${id}`));
      setForumNote("");
    } catch (e) {
      setThreads([]);
      setForumNote((e as Error).message);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loadError) return <div className="card p-6 text-slate-700">{loadError}</div>;
  if (!course) return <div>Загрузка...</div>;
  const enrolled = course.enrollments?.length > 0;
  const isTeacher = user?.role === "TEACHER" || user?.role === "ADMIN";
  const totalLessons = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  let queue = 0; // номер урока в общей очереди «выпрыгивания»

  return (
    <div className="space-y-8">
      <div className="flex justify-between gap-4 items-start">
        <div>
          <h1 className="page-title">{course.title}</h1>
          <p className="text-slate-500 mt-2">{course.description}</p>
          <p className="text-sm mt-2">Преподаватель: {course.teacher.fullName}</p>
        </div>
        <div className="flex gap-2">
          {!enrolled && (
            <button
              className="btn btn-primary"
              onClick={async () => {
                await api(`/courses/${id}/enroll`, { method: "POST" });
                load();
              }}
            >
              Записаться
            </button>
          )}
          {enrolled && course.enrollments[0].progress >= 100 && (
            <button
              className="btn btn-success"
              onClick={async () => {
                await api(`/courses/${id}/certificate`, { method: "POST" });
                setMsg("Сертификат выдан");
              }}
            >
              Получить сертификат
            </button>
          )}
        </div>
      </div>
      {msg && <div className="text-emerald-700 bg-emerald-50 p-3 rounded-lg">{msg}</div>}
      {isTeacher && (
        <TeacherTools courseId={course.id} onDone={load} />
      )}
      {enrolled && !isTeacher && <ReviewForm courseId={course.id} />}
      {enrolled && <CourseProgress percent={course.enrollments[0].progress} done={doneLessons?.size} total={totalLessons} />}
      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-lg">Программа</h2>
        {course.modules.map((m) => (
          <div key={m.id}>
            <h3 className="font-semibold text-slate-700">{m.title}</h3>
            <ul className="mt-2 space-y-2">
              {m.lessons.map((l) => {
                const done = doneLessons?.has(l.id);
                return (
                  <li key={l.id} className="spring-in" style={{ "--i": Math.min(queue++, 12) } as React.CSSProperties}>
                    <Link to={`/lessons/${l.id}`} className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 transition hover:scale-[1.02] hover:bg-neon-50">
                      {doneLessons && (
                        <span
                          aria-label={done ? "Урок пройден" : "Урок не пройден"}
                          className={`grid h-5 w-5 flex-none place-items-center rounded-full border-2 text-[11px] font-extrabold ${done ? "dot-pop border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}
                        >
                          {done ? "✓" : ""}
                        </span>
                      )}
                      <span>
                        {l.orderNum}. {l.title}
                        {l.quizzes?.length ? <span className="ml-2 text-xs text-neon-600">тест</span> : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {isTeacher && <AddLesson moduleId={m.id} onDone={load} />}
          </div>
        ))}
      </section>
      <section className="card p-6">
        <h2 className="font-bold text-lg mb-4">Вебинары</h2>
        <div className="space-y-2">
          {course.webinars.map((w) => (
            <Link key={w.id} to={`/webinars/${w.id}`} className="flex justify-between p-3 rounded-lg bg-slate-50">
              <span>{w.title}</span>
              <span className="text-sm text-slate-500">
                {new Date(w.startTime).toLocaleString("ru-RU")} {w.isLive ? "· LIVE" : ""}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-lg">Форум</h2>
        <form
          className="grid gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api(`/forum/${id}`, { method: "POST", body: JSON.stringify({ title, content }) });
              setTitle("");
              setContent("");
              setForumNote("");
              load();
            } catch (err) {
              setForumNote((err as Error).message);
            }
          }}
        >
          <input className="input" placeholder="Тема" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="input" placeholder="Сообщение" required value={content} onChange={(e) => setContent(e.target.value)} />
          <button className="btn btn-dark justify-self-start">Создать обсуждение</button>
          {forumNote && <p role="alert" className="text-sm text-slate-600">{forumNote}</p>}
        </form>
        {threads.map((t) => (
          <div key={t.id} className="border rounded-xl p-4">
            <div className="font-semibold">{t.title}</div>
            <div className="text-xs text-slate-500 mb-2">{t.author}</div>
            {(t.replies || []).map((p: any) => (
              <p key={p.id} className="text-sm text-slate-700 mt-1">
                <b>{p.author}:</b> {p.content}
              </p>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}

/** Прогресс курса: полоса заполняется с отскоком при открытии страницы. */
function CourseProgress({ percent, done, total }: { percent: number; done?: number; total: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);
  return (
    <section className="card spring-in p-5" aria-label="Прогресс курса">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">Прогресс курса</span>
        <span className="tabular-nums text-slate-500">
          {done !== undefined ? `Уроков пройдено: ${done} из ${total} · ` : ""}
          {percent}%
        </span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div className="h-full rounded-full bg-neon-600 transition-[width] duration-[900ms] ease-[cubic-bezier(.34,1.3,.64,1)]" style={{ width: `${shown}%` }} />
      </div>
    </section>
  );
}

function AddLesson({ moduleId, onDone }: { moduleId: string; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        await api(`/modules/${moduleId}/lessons`, { method: "POST", body: JSON.stringify({ title, content }) });
        setTitle("");
        setContent("");
        onDone();
      }}
    >
      <input className="input flex-1" placeholder="Урок" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="input flex-1" placeholder="Материал" value={content} onChange={(e) => setContent(e.target.value)} />
      <button className="btn btn-outline btn-sm">Урок</button>
    </form>
  );
}

function TeacherTools({ courseId, onDone }: { courseId: string; onDone: () => void }) {
  const [moduleTitle, setModuleTitle] = useState("");
  const [webinarTitle, setWebinarTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  return (
    <div className="glass space-y-3 rounded-2xl border-slate-200 p-5">
      <h3 className="font-bold">Инструменты преподавателя</h3>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await api(`/courses/${courseId}/modules`, { method: "POST", body: JSON.stringify({ title: moduleTitle }) });
          setModuleTitle("");
          onDone();
        }}
      >
        <input className="input flex-1" placeholder="Новый модуль" required value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} />
        <button className="btn btn-primary btn-sm">Добавить</button>
      </form>
      <form
        className="grid md:grid-cols-4 gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await api("/webinars", {
            method: "POST",
            // datetime-local даёт время без часового пояса: переводим в ISO с поясом браузера, иначе сервер сам выберет пояс.
            body: JSON.stringify({ courseId, title: webinarTitle, startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString() }),
          });
          setWebinarTitle("");
          onDone();
        }}
      >
        <input className="input" placeholder="Вебинар" required value={webinarTitle} onChange={(e) => setWebinarTitle(e.target.value)} />
        <input className="input" type="datetime-local" required value={start} onChange={(e) => setStart(e.target.value)} />
        <input className="input" type="datetime-local" required value={end} onChange={(e) => setEnd(e.target.value)} />
        <button className="btn btn-dark">Создать вебинар</button>
      </form>
      <Analytics courseId={courseId} />
    </div>
  );
}

function Analytics({ courseId }: { courseId: string }) {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    api(`/analytics/course/${courseId}`)
      .then(setData)
      .catch(() => setData(null));
  }, [courseId]);
  if (!data) return null;
  return (
    <div className="text-sm text-slate-600">
      Студентов: {data.students} · Завершили: {data.completed} ({data.completionRate}%) · Средний балл: {data.avgScore}
    </div>
  );
}
