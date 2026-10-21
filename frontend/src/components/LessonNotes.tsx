import { useEffect, useRef, useState } from "react";
import { api } from "../api";

const MAX = 5000; // предел сервера (UTF-16): дальше он обрежет текст
const DELAY = 800; // пауза после последней буквы перед сохранением

type Status = "idle" | "saving" | "saved" | "error";

/** Личные заметки к уроку с автосохранением: их видит только автор. */
export default function LessonNotes({ lessonId }: { lessonId: string }) {
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const timer = useRef<number | null>(null);
  const dirty = useRef(false);
  const latest = useRef("");
  const seq = useRef(0); // ответы приходят не по порядку: учитываем только последний запрос

  const save = async (content: string) => {
    const mine = ++seq.current;
    dirty.current = false;
    setStatus("saving");
    try {
      await api(`/lessons/${lessonId}/note`, { method: "PUT", body: JSON.stringify({ content }) });
      if (mine === seq.current) {
        setStatus("saved");
        setError("");
      }
    } catch (err) {
      if (mine === seq.current) {
        dirty.current = true;
        setStatus("error");
        setError(err instanceof TypeError ? "Нет связи с сервером." : err instanceof Error && err.message ? err.message : "Не удалось сохранить заметку.");
      }
    }
  };

  useEffect(() => {
    let alive = true;
    // Новый урок: состояние предыдущего (текст, флаг «не сохранено») к нему не относится.
    dirty.current = false;
    latest.current = "";
    setLoaded(false);
    api<{ content: string }>(`/lessons/${lessonId}/note`)
      .then((n) => {
        if (!alive) return;
        setText(n.content);
        latest.current = n.content;
        setLoaded(true);
      })
      .catch((err) => {
        if (!alive) return;
        setLoaded(true);
        setStatus("error");
        setError(err instanceof Error && err.message ? err.message : "Не удалось загрузить заметку.");
      });
    return () => {
      alive = false;
      // Ушли со страницы, не дождавшись паузы: несохранённое отправляем сразу, чтобы не потерять.
      if (timer.current) window.clearTimeout(timer.current);
      if (dirty.current) {
        dirty.current = false;
        void api(`/lessons/${lessonId}/note`, { method: "PUT", body: JSON.stringify({ content: latest.current }) }).catch(() => {});
      }
    };
  }, [lessonId]);

  const change = (value: string) => {
    setText(value);
    latest.current = value;
    dirty.current = true;
    setStatus("idle");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(value), DELAY);
  };

  return (
    <section className="card space-y-2 p-5" aria-label="Мои заметки">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">Мои заметки</h2>
        <span className="text-xs text-slate-500" role="status" aria-live="polite">
          {status === "saving" && "Сохраняем…"}
          {status === "saved" && "Сохранено"}
          {status === "idle" && dirty.current && "Изменения не сохранены"}
        </span>
      </div>
      <textarea
        className="input min-h-32"
        placeholder="Записывайте мысли по уроку: их видите только вы"
        aria-label="Заметки к уроку"
        maxLength={MAX}
        value={text}
        disabled={!loaded}
        onChange={(e) => change(e.target.value)}
      />
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          {text.length} / {MAX}
        </span>
        {status === "error" && (
          <span role="alert" className="text-red-600">
            {error}{" "}
            <button type="button" className="underline" onClick={() => void save(latest.current)}>
              Повторить
            </button>
          </span>
        )}
      </div>
    </section>
  );
}
