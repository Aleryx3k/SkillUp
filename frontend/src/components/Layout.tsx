import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, clearSession, getUser, setStoredUser } from "../api";
import { usePageMeta } from "../hooks/usePageMeta";
import Logo from "./Logo";
import NotificationBell from "./NotificationBell";
import SearchBar from "./SearchBar";
import ThemeToggle from "./ThemeToggle";

type UserInfo = { id?: string; fullName: string; role: string; email: string };

const roleLabel: Record<string, string> = {
  STUDENT: "Студент",
  TEACHER: "Преподаватель",
  ADMIN: "Администратор",
};

export default function Layout() {
  usePageMeta("Личный кабинет", undefined, false);
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInfo | null>(getUser<UserInfo>());
  // Уже lg меню раскрывается кнопкой: 14 пунктов в одной прокручиваемой строке уходили за край экрана.
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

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

  // Пункт меню: простая строка, активный — лимонная плашка.
  const link = ({ isActive }: { isActive: boolean }) =>
    `shrink-0 whitespace-nowrap rounded-lg px-3 py-[9px] text-left text-[15px] font-semibold transition lg:whitespace-normal ${
      isActive ? "bg-lm text-ink" : "text-slate-900 hover:bg-neon-50"
    }`;

  const items: [string, string][] = [
    ["/", "Мой кабинет"],
    ["/courses", "Курсы и записи"],
    ["/tests", "Тесты"],
    ["/assignments", "Мои задания"],
    ["/practice", "Практика"],
    ["/schedule", "Расписание"],
    ["/rating", "Рейтинг"],
    ["/events", "События"],
    ["/certificates", "Сертификаты"],
    ...(isTeacher
      ? ([
          ["/grading", "Проверка заданий"],
          ["/analytics", "Аналитика"],
        ] as [string, string][])
      : []),
    ...(user?.role === "ADMIN" ? ([["/admin", "Администрирование"]] as [string, string][]) : []),
    ["/contacts", "Поддержка"],
    ["/profile", "Профиль"],
    ["/security", "Безопасность"],
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
      <aside
        className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:gap-[18px]
          lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-3.5 lg:py-[22px]"
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <Logo size={32} />
          <div className="flex items-center gap-1 lg:hidden">
            <ThemeToggle />
            <NotificationBell />
            <button
              type="button"
              className="btn btn-outline btn-sm ml-1"
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />} Меню
            </button>
          </div>
        </div>

        <nav id="main-menu" aria-label="Основное меню" className={`${menuOpen ? "grid" : "hidden"} grid-cols-2 gap-1 sm:grid-cols-3 lg:flex lg:flex-1 lg:flex-col`}>
          {items.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"} className={link}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={`${menuOpen ? "grid" : "hidden"} grid-cols-[38px_1fr] items-center gap-x-2.5 px-1 lg:grid`}>
          <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-neon-600 font-extrabold text-white">
            {(user?.fullName || "С").trim()[0]?.toUpperCase()}
          </span>
          <div className="min-w-0">
            <b className="block truncate">{user?.fullName}</b>
            <small className="block truncate text-[13px] text-slate-500">
              {user ? roleLabel[user.role] || user.role : ""}
            </small>
          </div>
          <button onClick={logout} className="lnk col-start-2 justify-self-start py-1">
            Выйти
          </button>
        </div>
      </aside>

      <main className="w-full min-w-0 max-w-[1120px] px-4 pb-14 pt-5 lg:px-[34px] lg:pt-7">
        <div className="mb-5 flex items-center justify-end gap-2">
          <SearchBar className="w-full sm:max-w-sm" />
          <div className="hidden items-center gap-1 lg:flex">
            <ThemeToggle />
            <NotificationBell />
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
