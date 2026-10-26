import { useState } from "react";
import { api } from "../api";
import Captcha, { type CaptchaValue } from "./Captcha";

/** Отзыв о курсе от записанного студента (ТЗ FR-30). На сайте появится после проверки администратором. */
export default function ReviewForm({ courseId }: { courseId: string }) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [captcha, setCaptcha] = useState<CaptchaValue>({ captchaToken: "", captchaAnswer: "" });
  const [resetKey, setResetKey] = useState(0);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api(`/courses/${courseId}/reviews`, { method: "POST", body: JSON.stringify({ rating, text, ...captcha }) });
      setSent(true);
    } catch (err) {
      const message = (err as Error).message;
      // 409 — отзыв уже есть: форма больше не нужна.
      if (message.includes("уже оставили")) setSent(true);
      else setError(message);
      setResetKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="card p-5 text-sm text-slate-700" role="status">
        Спасибо! Отзыв появится на сайте после проверки администратором.
      </div>
    );
  }

  return (
    <details className="card p-5">
      <summary className="cursor-pointer font-semibold">Оставить отзыв о курсе</summary>
      <form onSubmit={submit} className="mt-4 space-y-3" aria-label="Отзыв о курсе">
        <label className="flex items-center gap-3 text-sm">
          Оценка
          <select className="input w-24" value={rating} onChange={(e) => setRating(Number(e.target.value))} aria-label="Оценка">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} из 5
              </option>
            ))}
          </select>
        </label>
        <textarea className="input min-h-[96px]" required minLength={10} maxLength={1000} placeholder="Что понравилось, что можно улучшить" aria-label="Текст отзыва" value={text} onChange={(e) => setText(e.target.value)} />
        <Captcha onChange={setCaptcha} resetKey={resetKey} />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-sm" disabled={busy}>
          Отправить отзыв
        </button>
      </form>
    </details>
  );
}
