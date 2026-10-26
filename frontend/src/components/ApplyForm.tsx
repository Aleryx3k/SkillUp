import { useEffect, useState } from "react";
import { api } from "../api";
import Captcha, { type CaptchaValue } from "./Captcha";

type CourseOption = { id: string; title: string };

/** Форма записи на курс для посетителя (ТЗ FR-29): заявка уходит администратору, учётная запись не нужна. */
export default function ApplyForm({ courseId = "" }: { courseId?: string }) {
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", courseId, message: "" });
  const [captcha, setCaptcha] = useState<CaptchaValue>({ captchaToken: "", captchaAnswer: "" });
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api<CourseOption[]>("/public/courses").then((list) => setCourses(list.map((c) => ({ id: c.id, title: c.title })))).catch(() => {});
  }, []);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/public/applications", {
        method: "POST",
        body: JSON.stringify({ ...form, courseId: form.courseId || null, phone: form.phone || null, message: form.message || null, ...captcha }),
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof TypeError ? "Нет связи с сервером. Повторите попытку." : (err as Error).message);
      setResetKey((k) => k + 1); // токен капчи одноразовый
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="card p-6" role="status">
        <h3 className="font-display text-lg font-bold">Заявка отправлена</h3>
        <p className="mt-1 text-slate-600">Мы свяжемся с вами по указанной почте.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-6" aria-label="Заявка на курс">
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" required placeholder="Имя" aria-label="Имя" value={form.name} onChange={set("name")} maxLength={255} />
        <input className="input" required type="email" placeholder="Email" aria-label="Email" value={form.email} onChange={set("email")} maxLength={255} />
        <input className="input" type="tel" placeholder="Телефон (необязательно)" aria-label="Телефон" value={form.phone} onChange={set("phone")} maxLength={40} />
        <select className="input" aria-label="Курс" value={form.courseId} onChange={set("courseId")}>
          <option value="">Пока не выбрал курс</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      <textarea className="input min-h-[84px]" placeholder="Комментарий (необязательно)" aria-label="Комментарий" value={form.message} onChange={set("message")} maxLength={1000} />
      <Captcha onChange={setCaptcha} resetKey={resetKey} />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={busy}>
        {busy ? "Отправляем…" : "Записаться на курс"}
      </button>
    </form>
  );
}
