import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api, getUser, upload } from "../api";
import { QuizRunner } from "../components/QuizRunner";
import AssignmentCard from "../components/AssignmentCard";
import VideoPlayer from "../components/VideoPlayer";
import VideoManager from "../components/VideoManager";
import LessonNotes from "../components/LessonNotes";
import { XpChip } from "../components/XpChip";
import { flyXp } from "../components/xpFx";

type Material = { id: string; title: string; fileUrl: string; mimeType?: string | null; sizeBytes?: number | null };
type Assignment = { id: string; title: string; description?: string | null; maxScore: number; dueDate?: string | null };
type Lesson = {
  id: string;
  title: string;
  content: string;
  hlsPlaylistUrl?: string | null;
  videoUrl?: string | null;
  subtitlesVttUrl?: string | null;
  videoStatus?: string;
  quizzes: { id: string; title: string; passingScore: number; questions: any[] }[];
};

export default function LessonPage() {
  const { id } = useParams();
  const user = getUser<{ role: string }>();
  const isTeacher = user?.role === "TEACHER" || user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [quizError, setQuizError] = useState("");
  // Прохождение урока: +XP вылетает из кнопки к счётчику (XP начисляется один раз, повторная отметка его не даёт).
  const [xp, setXp] = useState<number | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completeNote, setCompleteNote] = useState<{ ok: boolean; text: string } | null>(null);
  const chipRef = useRef<HTMLSpanElement>(null);
  const completeRef = useRef<HTMLButtonElement>(null);

  const load = () => {
    api<Lesson>(`/lessons/${id}`)
      .then((l) => {
        setLesson(l);
        setError("");
      })
      .catch((e) => setError((e as Error).message));
    api<Material[]>(`/lessons/${id}/materials`).then(setMaterials).catch(() => setMaterials([]));
    api<Assignment[]>(`/lessons/${id}/assignments`).then(setAssignments).catch(() => setAssignments([]));
  };

  useEffect(() => {
    load();
    setCompleted(false);
    setCompleteNote(null);
  }, [id]);

  useEffect(() => {
    if (!isStudent) return;
    api<{ xp: { total: number } }>("/rating/me")
      .then((s) => setXp(s.xp.total))
      .catch(() => undefined);
  }, [isStudent]);

  const completeLesson = async () => {
    setCompleting(true);
    setCompleteNote(null);
    try {
      const res = await api<{ alreadyDone: boolean; rewardXp: number }>(`/lessons/${id}/complete`, { method: "POST" });
      setCompleted(true);
      if (res.rewardXp > 0) {
        setCompleteNote({ ok: true, text: `Урок пройден: +${res.rewardXp} XP` });
        await flyXp(completeRef.current, chipRef.current, `+${res.rewardXp} XP`);
        setXp((v) => (v === null ? v : v + res.rewardXp));
      } else {
        setCompleteNote({ ok: true, text: "Этот урок уже был пройден: XP за урок начисляется один раз." });
      }
    } catch (e) {
      setCompleteNote({ ok: false, text: (e as Error).message });
    } finally {
      setCompleting(false);
    }
  };

  if (error) return <div className="card p-6 text-slate-700">{error}</div>;
  if (!lesson) return <div>Загрузка...</div>;
  const quiz = lesson.quizzes[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{lesson.title}</h1>
        {isStudent && xp !== null && <XpChip ref={chipRef} value={xp} />}
      </div>
      <div className="card spring-in p-6 leading-7 text-slate-700">{lesson.content}</div>
      {(lesson.hlsPlaylistUrl || lesson.videoUrl) && (
        <div className="spring-in space-y-2" style={{ "--i": 1 } as React.CSSProperties}>
          <VideoPlayer src={(lesson.hlsPlaylistUrl || lesson.videoUrl)!} subtitlesUrl={lesson.subtitlesVttUrl} />
          <p className="text-xs text-slate-500">
            {lesson.hlsPlaylistUrl ? "Защищённый HLS (AES-128)" : "Исходный формат"}
            {lesson.subtitlesVttUrl ? " · с субтитрами" : ""}
          </p>
        </div>
      )}
      {isTeacher && <VideoManager lessonId={lesson.id} onUpdated={load} />}
      <LessonNotes lessonId={lesson.id} />
      <div className="flex flex-wrap items-center gap-3">
        <button ref={completeRef} className="btn btn-dark" disabled={completing || completed} onClick={() => void completeLesson()}>
          {completed ? "Урок пройден ✓" : "Отметить урок пройденным"}
        </button>
        {completeNote && (
          <p role={completeNote.ok ? "status" : "alert"} className={`text-sm font-semibold ${completeNote.ok ? "text-emerald-600" : "text-red-600"}`}>
            {completeNote.text}
          </p>
        )}
      </div>

      <section className="card spring-in space-y-3 p-6" style={{ "--i": 2 } as React.CSSProperties}>
        <h2 className="font-bold text-lg">Материалы</h2>
        {materials.length === 0 && <p className="text-sm text-slate-500">Материалов пока нет.</p>}
        <ul className="space-y-2">
          {materials.map((m) => (
            <li key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <a className="hit font-medium text-neon-600 hover:underline" href={m.fileUrl} target="_blank" rel="noreferrer">
                {m.title}
              </a>
              <span className="text-xs text-slate-500">
                {m.sizeBytes ? `${Math.max(1, Math.round(m.sizeBytes / 1024))} КБ` : ""}
              </span>
            </li>
          ))}
        </ul>
        {isTeacher && <MaterialUpload lessonId={lesson.id} onDone={load} />}
      </section>

      <section className="card spring-in space-y-4 p-6" style={{ "--i": 3 } as React.CSSProperties}>
        <h2 className="font-bold text-lg">Домашние задания</h2>
        {assignments.length === 0 && <p className="text-sm text-slate-500">Заданий пока нет.</p>}
        {!isTeacher && assignments.map((a) => <AssignmentCard key={a.id} assignment={a} />)}
        {isTeacher && (
          <>
            {assignments.map((a) => (
              <div key={a.id} className="border rounded-xl p-3 bg-slate-50 text-sm flex justify-between">
                <span className="font-medium">{a.title}</span>
                <span className="text-slate-500">макс. балл: {a.maxScore}</span>
              </div>
            ))}
            <AssignmentCreate lessonId={lesson.id} onDone={load} />
          </>
        )}
      </section>

      {quiz && !result && (
        <QuizRunner
          questions={quiz.questions}
          onSubmit={async (answers) => {
            setQuizError("");
            try {
              const data = await api(`/quizzes/${quiz.id}/submit`, {
                method: "POST",
                body: JSON.stringify({ answers }),
              });
              setResult(data);
            } catch (e) {
              // например, «Попытки закончились: на один тест даётся 3»
              setQuizError((e as Error).message);
            }
          }}
        />
      )}
      {quizError && (
        <p role="alert" className="card p-4 text-sm text-slate-700">
          {quizError}
        </p>
      )}
      {result && (
        <div className="card p-6">
          <h2 className="text-xl font-bold">Результат: {result.percentage}%</h2>
          <p className="text-slate-500 mt-1">
            {result.passed ? "Тест сдан" : `Нужно минимум ${result.passingScore}%`}
          </p>
          <ul className="mt-4 space-y-1 text-sm">
            {result.detailedResults.map((r: any, i: number) => (
              <li key={r.questionId}>
                Вопрос {i + 1}: {r.isCorrect ? "верно" : "ошибка"} (+{r.points})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MaterialUpload({ lessonId, onDone }: { lessonId: string; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  return (
    <form
      className="flex flex-wrap gap-2 items-center border-t pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!file) return;
        setBusy(true);
        setMsg("");
        try {
          const form = new FormData();
          form.append("title", title || file.name);
          form.append("file", file);
          await upload(`/lessons/${lessonId}/materials`, form);
          setTitle("");
          setFile(null);
          setMsg("Файл загружен");
          onDone();
        } catch (e) {
          setMsg((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        className="input flex-1"
        placeholder="Название материала"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input type="file" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button disabled={busy || !file} className="btn btn-primary">
        Загрузить
      </button>
      {msg && <span className="text-sm text-slate-600">{msg}</span>}
    </form>
  );
}

function AssignmentCreate({ lessonId, onDone }: { lessonId: string; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [dueDate, setDueDate] = useState("");

  return (
    <form
      className="grid md:grid-cols-4 gap-2 border-t pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        await api(`/lessons/${lessonId}/assignments`, {
          method: "POST",
          body: JSON.stringify({ title, description, maxScore: Number(maxScore), dueDate: dueDate ? new Date(dueDate).toISOString() : null }),
        });
        setTitle("");
        setDescription("");
        setMaxScore("100");
        setDueDate("");
        onDone();
      }}
    >
      <input className="input" placeholder="Название задания" required value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="input" placeholder="Описание" value={description} onChange={(e) => setDescription(e.target.value)} />
      <input className="input" type="number" min={1} placeholder="Макс. балл" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
      <div className="flex gap-2">
        <input className="input flex-1" type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <button className="btn btn-dark">Создать</button>
      </div>
    </form>
  );
}
