import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { getToken } from "../api";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { to: "/catalog", label: "Курсы" },
  { to: "/teachers", label: "Преподаватели" },
  { to: "/contacts", label: "Контакты" },
];

/** Рамка открытых страниц (каталог, преподаватели, контакты): доступны без входа (ТЗ FR-29, FR-31, FR-34). */
export default function PublicShell({ children }: { children: ReactNode }) {
  const loggedIn = !!getToken();
  return (
    <div className="min-h-dvh overflow-x-hidden bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-3.5">
          <Link to="/" aria-label="SkillUp — на главную">
            <Logo size={32} />
          </Link>
          <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto md:order-none md:w-auto" aria-label="Разделы сайта">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `btn btn-ghost btn-sm whitespace-nowrap${isActive ? " is-active text-neon-600" : ""}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {loggedIn ? (
              <Link to="/" className="btn btn-outline btn-sm">Кабинет</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">Войти</Link>
                <Link to="/login?mode=register" className="btn btn-primary btn-sm hidden sm:inline-flex">Начать учиться</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1160px] px-5 py-10 md:py-14">{children}</main>
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500">
          <Logo size={28} />
          <Link to="/verify" className="lnk">Проверить подлинность сертификата</Link>
          <span>© {new Date().getFullYear()} SkillUp</span>
        </div>
      </footer>
    </div>
  );
}
