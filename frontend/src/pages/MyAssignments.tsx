import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

// Поля ровно те, что отдаёт GET /me/assignments: задание с уроком и своей сдачей (если есть).
type Submission = { id: string; status: string; score: number | null; feedback: string | null; submittedAt: string; gradedAt: string | null };
type Assignment = {
  id: string;
  title: string;
  description: string | null;
  maxScore: number;
  dueDate: string | null;
  lesson: { id: string; title: string };
  submissions: Submission[];
};

type Group = "todo" | "review" | "graded";
const GROUP_TITLE: Record<Group, string> = { todo: "Ждут сдачи", review: "На проверке", graded: "Проверено" };
const DATE = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

function messageOf(err: unknown, fallback: string) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : fallback;
}

const groupOf = (a: Assignment): Group => {
  const s = a.submissions[0];
  if (!s) return "todo";
  return s.status === "GRADED" ? "graded" : "review";
};

/** Мои задания: всё из записанных курсов, разложенное по состоянию сдачи. Сдают решение на странице урока. */
export default function MyAssignments() {
  const [items, setItems] = useState<Assignment[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setItems(await api<Assignment[]>("/me/assignments"));
    } catch (err) {
      setError(messageOf(err, "Не удалось загрузить задания"));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => {
    const out: Record<Group, Assignment[]> = { todo: [], review: [], graded: [] };
    for (const a of items ?? []) out[groupOf(a)].push(a);
    // Несданные — по сроку: сначала самые срочные, без срока в конце.
    out.todo.sort((a, b) => (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity));
    return out;
  }, [items]);

  const now = Date.now();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Мои задания</h1>
        <p className="mt-1 text-slate-500">Задания курсов, на которые вы записаны. Решение сдаётся на странице урока.</p>
      </div>

      {error && (
        <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-red-600">
          {error}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
            Повторить
          </button>
        </div>
      )}
      {items === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}
      {items !== null && items.length === 0 && (
        <div className="card p-6 text-slate-700">
          Заданий пока нет. Они появятся, когда вы запишетесь на курс. <Link className="hit font-semibold underline" to="/courses">К курсам</Link>
        </div>
      )}

      {items !== null &&
        items.length > 0 &&
        (Object.keys(GROUP_TITLE) as Group[]).map((g) => (
          <section key={g} aria-label={GROUP_TITLE[g]} className="space-y-3">
            <h2 className="section-title">
              {GROUP_TITLE[g]} <span className="chip ml-1">{groups[g].length}</span>
            </h2>
            {groups[g].length === 0 && <p className="text-sm text-slate-500">Пусто.</p>}
            {groups[g].map((a) => {
              const s = a.submissions[0];
              const overdue = g === "todo" && a.dueDate !== null && new Date(a.dueDate).getTime() < now;
              return (
                <article key={a.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900">{a.title}</h3>
                      <p className="text-sm text-slate-500">
                        Урок: <Link className="hit underline" to={`/lessons/${a.lesson.id}`}>{a.lesson.title}</Link>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {g === "graded" && s && (
                        <span className="chip chip-ok">
                          {s.score ?? 0} из {a.maxScore}
                        </span>
                      )}
                      {g === "review" && <span className="chip">Сдано, ждёт проверки</span>}
                      {a.dueDate && (
                        <span className={`chip ${overdue ? "chip-pk" : ""}`}>
                          {overdue ? "Срок прошёл: " : "До "}
                          {DATE.format(new Date(a.dueDate))}
                        </span>
                      )}
                    </div>
                  </div>
                  {a.description && <p className="mt-2 text-sm text-slate-700">{a.description}</p>}
                  {g === "graded" && s?.feedback && <p className="mt-2 rounded-lg bg-neon-50 p-3 text-sm text-slate-800">Отзыв преподавателя: {s.feedback}</p>}
                  {g === "todo" && (
                    <Link className="btn btn-primary btn-sm mt-3 inline-flex" to={`/lessons/${a.lesson.id}`}>
                      Перейти к уроку
                    </Link>
                  )}
                </article>
              );
            })}
          </section>
        ))}
    </div>
  );
}
