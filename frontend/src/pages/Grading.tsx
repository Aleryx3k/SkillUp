import { useEffect, useState } from "react";
import { api, getUser } from "../api";

type Submission = {
  id: string;
  content: string;
  fileUrl?: string | null;
  status: string;
  score?: number | null;
  feedback?: string | null;
  submittedAt: string;
  student: { id: string; fullName: string; email: string };
};
type Assignment = {
  id: string;
  title: string;
  maxScore: number;
  lesson: { id: string; title: string };
  submissions: Submission[];
};
type Course = { id: string; title: string; teacherId?: string };

export default function Grading() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [items, setItems] = useState<Assignment[]>([]);
  const [draft, setDraft] = useState<Record<string, { score: string; feedback: string }>>({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // Сдачи видит только владелец курса и администратор: преподавателю показываем его курсы, иначе первый же чужой курс
    // из каталога дал бы пустой список «заданий нет».
    const me = getUser<{ id: string; role: string }>();
    api<Course[]>("/courses").then((all) => {
      const c = me?.role === "ADMIN" ? all : all.filter((x) => x.teacherId === me?.id);
      setCourses(c);
      if (c[0]) setCourseId(c[0].id);
    });
  }, []);

  const load = () => {
    if (!courseId) return;
    api<Assignment[]>(`/courses/${courseId}/assignments`).then(setItems).catch(() => setItems([]));
  };
  useEffect(load, [courseId]);

  const grade = async (submission: Submission, maxScore: number) => {
    const d = draft[submission.id] || { score: String(submission.score ?? ""), feedback: submission.feedback || "" };
    setNotice("");
    try {
      await api(`/submissions/${submission.id}/grade`, {
        method: "POST",
        body: JSON.stringify({ score: Number(d.score), feedback: d.feedback }),
      });
      setNotice(`Оценка для ${submission.student.fullName} сохранена (макс. ${maxScore})`);
      load();
    } catch (e) {
      setNotice((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="page-title">Проверка заданий</h1>
      <div className="flex gap-3 items-center">
        <span className="text-sm text-slate-500">Курс:</span>
        <select className="input min-w-64 w-auto" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      {notice && <div className="text-sm text-slate-700 bg-slate-100 p-3 rounded-lg">{notice}</div>}

      {items.length === 0 && <p className="text-slate-500">В этом курсе пока нет заданий.</p>}

      {items.map((a) => (
        <section key={a.id} className="card p-6 space-y-4">
          <div className="flex justify-between">
            <div>
              <h2 className="font-bold text-lg">{a.title}</h2>
              <p className="text-xs text-slate-500">Урок: {a.lesson.title} · Макс. балл: {a.maxScore}</p>
            </div>
            <span className="text-sm text-slate-500">Сдач: {a.submissions.length}</span>
          </div>

          {a.submissions.length === 0 && <p className="text-sm text-slate-500">Решений пока нет.</p>}

          {a.submissions.map((s) => {
            const d = draft[s.id] || { score: s.score != null ? String(s.score) : "", feedback: s.feedback || "" };
            return (
              <div key={s.id} className="border rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-semibold">{s.student.fullName}</div>
                    <div className="text-xs text-slate-500">{s.student.email}</div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      s.status === "GRADED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {s.status === "GRADED" ? `Оценено: ${s.score}/${a.maxScore}` : "Ожидает проверки"}
                  </span>
                </div>
                {s.content && <p className="text-sm text-slate-700 whitespace-pre-wrap">{s.content}</p>}
                {s.fileUrl && (
                  <a className="text-sm font-semibold text-neon-300 hover:underline" href={s.fileUrl} target="_blank" rel="noreferrer">
                    Скачать файл решения
                  </a>
                )}
                <div className="text-xs text-slate-500">Отправлено: {new Date(s.submittedAt).toLocaleString("ru-RU")}</div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    className="input w-24"
                    type="number"
                    min={0}
                    max={a.maxScore}
                    placeholder="Балл"
                    value={d.score}
                    onChange={(e) => setDraft({ ...draft, [s.id]: { ...d, score: e.target.value } })}
                  />
                  <input
                    className="input flex-1"
                    placeholder="Отзыв"
                    value={d.feedback}
                    onChange={(e) => setDraft({ ...draft, [s.id]: { ...d, feedback: e.target.value } })}
                  />
                  <button
                    className="btn btn-dark"
                    onClick={() => grade({ ...s, score: d.score ? Number(d.score) : s.score, feedback: d.feedback }, a.maxScore)}
                  >
                    Сохранить оценку
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}