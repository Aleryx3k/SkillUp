import { useEffect, useState } from "react";
import { api, upload } from "../api";

type Assignment = {
  id: string;
  title: string;
  description?: string | null;
  maxScore: number;
  dueDate?: string | null;
};
type Submission = {
  id: string;
  content: string;
  fileUrl?: string | null;
  status: string;
  score?: number | null;
  feedback?: string | null;
} | null;

export default function AssignmentCard({ assignment }: { assignment: Assignment }) {
  const [submission, setSubmission] = useState<Submission>(null);
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    api<Submission>(`/assignments/${assignment.id}/my-submission`)
      .then((s) => {
        setSubmission(s);
        setContent(s?.content || "");
      })
      .catch(() => {});
  };
  useEffect(load, [assignment.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const form = new FormData();
      form.append("content", content);
      if (file) form.append("file", file);
      await upload(`/assignments/${assignment.id}/submit`, form);
      setFile(null);
      setMsg("Решение отправлено");
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const badge = submission?.status === "GRADED"
    ? "bg-emerald-100 text-emerald-700"
    : submission
    ? "bg-amber-100 text-amber-700"
    : "bg-slate-200 text-slate-600";

  return (
    <div className="border rounded-xl p-4 space-y-3 bg-slate-50">
      <div className="flex justify-between items-start gap-3">
        <div>
          <h3 className="font-semibold">{assignment.title}</h3>
          {assignment.description && <p className="text-sm text-slate-600 mt-1">{assignment.description}</p>}
          {assignment.dueDate && (
            <p className="text-xs text-slate-500 mt-1">Срок сдачи: {new Date(assignment.dueDate).toLocaleString("ru-RU")}</p>
          )}
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap ${badge}`}>
          {submission?.status === "GRADED"
            ? `Оценка: ${submission.score}/${assignment.maxScore}`
            : submission
            ? "На проверке"
            : "Не сдано"}
        </span>
      </div>

      {submission?.status === "GRADED" && submission.feedback && (
        <div className="text-sm bg-emerald-50 text-emerald-800 p-2 rounded-lg">
          Отзыв преподавателя: {submission.feedback}
        </div>
      )}

      <form onSubmit={submit} className="space-y-2">
        <textarea
          className="input"
          rows={3}
          placeholder="Введите ответ..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="flex flex-wrap gap-3 items-center">
          <input type="file" className="min-h-10 text-sm" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <button disabled={busy} className="btn btn-primary">
            {submission ? "Отправить заново" : "Сдать задание"}
          </button>
          {submission?.fileUrl && (
            <a className="hit text-sm font-semibold text-neon-600 hover:text-neon-700 hover:underline" href={submission.fileUrl} target="_blank" rel="noreferrer">
              Мой файл
            </a>
          )}
          {msg && <span className="text-sm text-slate-600">{msg}</span>}
        </div>
      </form>
    </div>
  );
}