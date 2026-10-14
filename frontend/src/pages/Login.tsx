import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, Mail, ShieldCheck, User } from "lucide-react";
import { api, setSession } from "../api";
import Logo from "../components/Logo";
import Aurora from "../components/Aurora";

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("student@skillup.ru");
  const [password, setPassword] = useState("password123");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [code, setCode] = useState("");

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
          body: JSON.stringify({ email, password, fullName, role }),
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
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <Aurora />
      <div className="hidden lg:flex flex-col justify-between p-12">
        <Logo size={40} />
        <div>
          <span className="chip mb-5">Платформа онлайн-обучения</span>
          <h1 className="text-4xl font-extrabold leading-tight text-slate-900">
            Учитесь <span className="neon-text">везде</span>, растите <span className="neon-text">быстрее</span>
          </h1>
          <p className="mt-4 max-w-md text-slate-500">
            Курсы, записи уроков, форум, WebRTC-вебинары до 500 зрителей и именные сертификаты.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-600">
            {[
              "Интерактивные тесты с автопроверкой",
              "Вебинары с чатом и записью",
              "Домашние задания с отзывом преподавателя",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="shrink-0 text-neon-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-slate-500">Демо: student@skillup.ru / password123</p>
      </div>
      <div className="flex items-center justify-center p-8">
        <form onSubmit={submit} className="card w-full max-w-md p-8 space-y-4">
          <div className="lg:hidden">
            <Logo size={40} />
          </div>
          <h2 className="text-2xl font-extrabold">{pending ? "Код 2FA" : mode === "login" ? "Вход" : "Регистрация"}</h2>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 p-3 rounded-xl">{error}</div>}
          {pending ? (
            <input
              className="input text-center text-lg tracking-[0.3em]"
              placeholder="000000"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          ) : (
            <>
              {mode === "register" && (
                <>
                  <div className="relative">
                    <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      className="input pl-10"
                      placeholder="ФИО"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="STUDENT">Студент</option>
                    <option value="TEACHER">Преподаватель</option>
                  </select>
                </>
              )}
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  className="input pl-10"
                  placeholder="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  className="input pl-10"
                  type="password"
                  placeholder="Пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </>
          )}
          <button className="btn btn-primary btn-lg btn-block">Продолжить</button>
          {!pending && (
            <button
              type="button"
              className="w-full text-sm text-slate-500"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Нет аккаунта? Регистрация" : "Уже есть аккаунт? Вход"}
            </button>
          )}
          <Link to="/verify" className="block text-center text-xs text-slate-500">
            Проверить сертификат
          </Link>
        </form>
      </div>
    </div>
  );
}
