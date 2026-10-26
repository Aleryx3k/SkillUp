import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "../api";

export type CaptchaValue = { captchaToken: string; captchaAnswer: string };

/**
 * Проверочный вопрос (ТЗ FR-33): сервер выдаёт арифметический пример и подписанный токен. Токен годится один раз и
 * пять минут, поэтому после каждой отправки формы (особенно неудачной) родитель меняет resetKey — пример обновляется.
 */
export default function Captcha({ onChange, resetKey = 0 }: { onChange: (v: CaptchaValue) => void; resetKey?: number }) {
  const [question, setQuestion] = useState("");
  const [token, setToken] = useState("");
  const [answer, setAnswer] = useState("");
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    setAnswer("");
    api<{ token: string; question: string }>("/public/captcha")
      .then((c) => {
        setToken(c.token);
        setQuestion(c.question);
        onChange({ captchaToken: c.token, captchaAnswer: "" });
      })
      .catch(() => setFailed(true));
    // onChange намеренно не в зависимостях: родитель создаёт его заново на каждый рендер, и вопрос бы менялся сам.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(load, [load, resetKey]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <span className="whitespace-nowrap text-sm text-slate-600" data-testid="captcha-question">
          {failed ? "Не удалось загрузить вопрос" : question || "Загрузка…"}
        </span>
        <input
          className="input w-24"
          inputMode="numeric"
          autoComplete="off"
          aria-label="Ответ на проверочный вопрос"
          placeholder="Ответ"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            onChange({ captchaToken: token, captchaAnswer: e.target.value });
          }}
        />
      </label>
      <button type="button" className="btn btn-ghost btn-sm" onClick={load} aria-label="Другой вопрос" title="Другой вопрос">
        <RefreshCw size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
