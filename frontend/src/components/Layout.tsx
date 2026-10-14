import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  Award,
  LogOut,
  LayoutDashboard,
  Shield,
  User,
  ClipboardCheck,
  BarChart3,
  Menu,
  X,
} from "lucide-react";
import { api, clearSession, getUser, setStoredUser } from "../api";
import Logo from "./Logo";
import Aurora from "./Aurora";
import NotificationBell from "./NotificationBell";
import SearchBar from "./SearchBar";
import { useMagnetic } from "../hooks/useMotion";

type UserInfo = { id?: string; fullName: string; role: string; email: string };

export default function Layout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInfo | null>(getUser<UserInfo>());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Профиль и роль всегда подтягиваем с сервера, чтобы не было устаревших данных в localStorage.
    api<UserInfo>("/auth/me")
      .then((fresh) => {
        setUser((prev) => ({ ...(prev || ({} as UserInfo)), ...fresh }));
        setStoredUser(fresh);
      })
      .catch(() => {});
  }, []);

  const logout = () => {
    clearSession();
    navigate("/login");
  };

  const isTeacher = user?.role === "TEACHER" || user?.role === "ADMIN";

  // Кнопка «Выйти» слегка притягивается к курсору
  const logoutRef = useMagnetic<HTMLButtonElement>(0.18);

  const roleLabel: Record<string, string> = {
    STUDENT: "Студент",
    TEACHER: "Преподаватель",
    ADMIN: "Администратор",
  };

  const initials = (user?.fullName || "С")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  // Пункт меню: светлая плашка, активное состояние — индиго-градиент со свечением.
  const link = ({ isActive }: { isActive: boolean }) =>
    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition duration-200 ${
      isActive
        ? "text-white"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 hover:translate-x-0.5"
    }`;

  const iconCls = (isActive: boolean) =>
    `grid h-8 w-8 shrink-0 place-items-center rounded-lg transition duration-200 ${
      isActive
        ? "bg-white/20 text-white"
        : "bg-slate-100 text-slate-500 group-hover:bg-neon-50 group-hover:text-neon-600"
    }`;

  const item = (to: string, label: string, Icon: typeof BookOpen, end = false) => (
    <NavLink to={to} end={end} className={link} onClick={() => setOpen(false)}>
      {({ isActive }) => (
        <>
          {/* Индиго-фон активного пункта — отдельным слоем, чтобы текст был поверх */}
          {isActive && (
            <span className="absolute inset-0 -z-10 rounded-xl bg-neon-gradient bg-[length:200%_100%] shadow-glow" />
          )}
          <span className={iconCls(isActive)}>
            <Icon size={17} />
          </span>
          {label}
        </>
      )}
    </NavLink>
  );

  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto">
      <div className="space-y-1">
        {item("/", "Кабинет", LayoutDashboard, true)}
        {item("/courses", "Курсы", BookOpen)}
        {item("/schedule", "Расписание", Calendar)}
        {item("/certificates", "Сертификаты", Award)}
      </div>

      {isTeacher && (
        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Преподавателю
          </div>
          {item("/grading", "Проверка заданий", ClipboardCheck)}
          {item("/analytics", "Аналитика", BarChart3)}
        </div>
      )}

      <div className="space-y-1">
        <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Аккаунт
        </div>
        {item("/profile", "Профиль", User)}
        {item("/security", "Безопасность", Shield)}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <Aurora />
      {/* Сайдбар: белая панель с тонкой границей */}
      <aside
        className={`fixed lg:sticky top-0 lg:top-0 left-0 z-40 flex h-screen w-64 flex-col border-r border-slate-200
          bg-white/80 p-5 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0 shadow-pop" : "-translate-x-full"
        }`}
      >
        <div className="mb-7 flex items-center justify-between">
          <Logo size={38} />
          <button className="icon-btn lg:hidden" onClick={() => setOpen(false)} aria-label="Закрыть меню">
            <X size={20} />
          </button>
        </div>
        {nav}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-neon-gradient text-sm font-extrabold text-white shadow-glow animate-float">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-800">{user?.fullName}</div>
              <div className="truncate text-xs text-slate-500">
                {user ? roleLabel[user.role] || user.role : ""}
              </div>
            </div>
            <button
              ref={logoutRef}
              onClick={logout}
              className="icon-btn hover:text-red-500"
              aria-label="Выйти"
              title="Выйти"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur-2xl">
          <div className="h-px w-full bg-neon-rule opacity-60" />
          <div className="flex items-center gap-2 pt-3 sm:gap-3">
            <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Меню">
              <Menu size={20} />
            </button>
            <div className="hidden text-sm text-slate-500 lg:block">Панель управления обучением</div>
            <SearchBar className="ml-auto hidden w-full max-w-md sm:block" />
            <NotificationBell />
          </div>
          <SearchBar className="mt-3 sm:hidden" />
        </header>
        <main className="relative p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
