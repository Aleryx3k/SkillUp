import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { api, setSession } from "../api";
import Captcha, { type CaptchaValue } from "../components/Captcha";
import Logo from "../components/Logo";
import { usePageMeta } from "../hooks/usePageMeta";

/** Демо-аккаунты из backend/src/seed.ts — выбор роли заполняет email. */
const DEMO: [string, string, string][] = [
  ["student@skillup.ru", "Студент", "Расписание, записи уроков, тесты"],
  ["teacher@skillup.ru", "Преподаватель", "Курсы, вебинары, проверка заданий"],
  ["admin@skillup.ru", "Администратор", "Пользователи, роли, безопасность"],
];

export default function Login() {
  usePageMeta("Вход и регистрация", "Вход на платформу SkillUp и регистрация студента.", false);
  const navigate = useNavigate();
  // С лендинга «Начать учиться» ведёт на /login?mode=register — сразу открываем регистрацию.
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(params.get("mode") === "register" ? "register" : "login");
  const [email, setEmail] = useState("student@skillup.ru");
  const [password, setPassword] = useState("password123");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [code, setCode] = useState("");
  // Капча только при регистрации; токен одноразовый, поэтому после ошибки меняем вопрос.
  const [captcha, setCaptcha] = useState<CaptchaValue>({ captchaToken: "", captchaAnswer: "" });
  const [captchaKey, setCaptchaKey] = useState(0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (pending) {
        const data = await api<{ token: string; user: unknown }>("/auth/2fa/verify-login", {
          method: "POST",
          body: JSON.stringify({ pendingToken: pending, code }),
        });
        setSession(data.token, data.user);
        navigate("/");
        return;
      }
      if (mode === "register") {
        const data = await api<{ token: string; user: unknown }>("/auth/register", {
          method: "POST",
          // Регистрация создаёт студента; роль преподавателя выдаёт администратор (решение D7).
          body: JSON.stringify({ email, password, fullName, ...captcha }),
        });
        setSession(data.token, data.user);
        navigate("/");
        return;
      }
      const data = await api<{ token?: string; user?: unknown; requires2fa?: boolean; pendingToken?: string }>(
        "/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) }
      );
      if (data.requires2fa && data.pendingToken) {
        setPending(data.pendingToken);
        return;
      }
      setSession(data.token!, data.user);
      navigate("/");
    } catch (err) {
      setError((err as Error).message);
      setCaptchaKey((k) => k + 1);
    }
  };

  const title = pending ? "Код подтверждения" : mode === "login" ? "Вход на платформу" : "Регистрация";

  return (
    <div className="grid min-h-dvh place-items-center p-5">
      <form
        onSubmit={submit}
        className="w-full max-w-[430px] rounded-[18px] border border-slate-200 bg-surface p-7"
      >
        <Logo size={32} />
        <h1 className="mb-1.5 mt-[18px] font-display text-[1.3rem] font-bold leading-tight">{title}</h1>
        <p className="mb-4 text-slate-500">
          {pending
            ? "Введите 6 цифр из приложения-аутентификатора."
            : mode === "login"
              ? "Войдите по email или выберите демо-роль."
              : "Создайте аккаунт студента. Роль преподавателя выдаёт администратор."}
        </p>

        {error && (
          <div className="mb-3 rounded-lg border border-[#c2264b]/30 bg-[#c2264b]/5 p-3 text-sm text-[#c2264b]">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          {pending ? (
            <input
              className="input"
              placeholder="123456"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              aria-label="Код"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          ) : (
            <>
              {mode === "register" && (
                <>
                  <input
                    className="input"
                    placeholder="Имя и фамилия"
                    aria-label="Имя и фамилия"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </>
              )}
              <input
                className="input"
                placeholder="Email"
                aria-label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className="input"
                type="password"
                placeholder="Пароль"
                aria-label="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "register" && <Captcha onChange={setCaptcha} resetKey={captchaKey} />}
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button className="btn btn-primary">{pending ? "Войти" : mode === "login" ? "Войти" : "Создать аккаунт"}</button>
          {pending ? (
            <button type="button" className="lnk" onClick={() => setPending(null)}>
              Назад
            </button>
          ) : (
            <button type="button" className="lnk" onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Регистрация" : "Уже есть аккаунт"}
            </button>
          )}
        </div>

        {!pending && mode === "login" && (
          <div className="mt-5">
            <small className="block text-[13px] text-slate-500">Демо-вход, пароль password123</small>
            {DEMO.map(([mail, name, hint]) => (
              <button
                key={mail}
                type="button"
                onClick={() => {
                  setEmail(mail);
                  setPassword("password123");
                }}
                className={`mt-2.5 block w-full rounded-[10px] border px-3.5 py-3 text-left transition hover:border-neon-600 ${
                  email === mail ? "border-neon-600 bg-neon-50" : "border-slate-200 bg-slate-50"
                }`}
              >
                <b>{name}</b>
                <span className="block text-sm text-slate-500">{hint}</span>
              </button>
            ))}
          </div>
        )}

        <Link to="/verify" className="lnk mt-5 block">
          Проверить подлинность сертификата
        </Link>
      </form>
    </div>
  );
}
