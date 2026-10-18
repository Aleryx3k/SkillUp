import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap, Search, X } from "lucide-react";
import { api } from "../api";

type Course = {
  id: string;
  title: string;
  description: string;
  teacher: { fullName: string };
};

type SearchItem = { id: string; title: string; subtitle: string; to: string };

const QUICK_LINKS: SearchItem[] = [
  { id: "nav-courses", title: "Курсы", subtitle: "Все курсы платформы", to: "/courses" },
  { id: "nav-schedule", title: "Расписание", subtitle: "Занятия и вебинары", to: "/schedule" },
  { id: "nav-certificates", title: "Сертификаты", subtitle: "Мои сертификаты", to: "/certificates" },
];

/**
 * Глобальный поиск в шапке: фильтрует курсы (кэш загружается при первом вводе),
 * Enter уводит на страницу «Курсы» с query-параметром ?q=. Стрелки/Enter/Esc — навигация.
 */
export default function SearchBar({ className = "" }: { className?: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Первый фокус — подгружаем список курсов один раз, дальше фильтруем локально.
  useEffect(() => {
    if (open && courses === null) {
      api<Course[]>("/courses")
        .then(setCourses)
        .catch(() => setCourses([]));
    }
  }, [open, courses]);

  // Клик вне — закрываем выпадашку.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const needle = q.trim().toLowerCase();
  const matched: SearchItem[] = needle
    ? [
        ...(courses || [])
          .filter(
            (c) =>
              c.title.toLowerCase().includes(needle) ||
              c.description?.toLowerCase().includes(needle) ||
              c.teacher?.fullName?.toLowerCase().includes(needle)
          )
          .map((c) => ({
            id: c.id,
            title: c.title,
            subtitle: `${c.teacher?.fullName || ""} · курс`,
            to: `/courses/${c.id}`,
          })),
        ...QUICK_LINKS.filter((l) => l.title.toLowerCase().includes(needle)),
      ]
    : QUICK_LINKS;

  const go = (item: SearchItem) => {
    setOpen(false);
    setQ("");
    navigate(item.to);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && matched[active]) return go(matched[active]);
    if (needle) {
      setOpen(false);
      navigate(`/courses?q=${encodeURIComponent(q.trim())}`);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (matched.length ? (a + 1) % matched.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (matched.length ? (a - 1 + matched.length) % matched.length : -1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form onSubmit={submit} role="search">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          className="input rounded-full pl-10 pr-9"
          placeholder="Поиск курсов…"
          aria-label="Поиск курсов"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {q && (
          <button
            type="button"
            aria-label="Очистить поиск"
            onClick={() => {
              setQ("");
              setActive(-1);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={14} />
          </button>
        )}
      </form>
{open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 animate-pop-in overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <span>{needle ? "Результаты" : "Быстрый переход"}</span>
            <span className="normal-case tracking-normal">Enter — открыть</span>
          </div>

          <div className="max-h-80 overflow-y-auto py-1">
            {needle && courses === null && <p className="px-4 py-3 text-sm text-slate-500">Загрузка…</p>}

            {needle && matched.length === 0 && (
              <p className="px-4 py-3 text-sm text-slate-500">
                Ничего не найдено по запросу «{q.trim()}»
              </p>
            )}

            {matched.map((item, i) => {
              const isCourse = !QUICK_LINKS.some((l) => l.id === item.id);
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => {
                    setOpen(false);
                    setQ("");
                  }}
                  className={`flex items-center gap-3 px-4 py-2.5 transition ${
                    i === active ? "bg-neon-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${
                      isCourse
                        ? "bg-neon-100 text-neon-600 ring-1 ring-inset ring-neon-500/10"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <GraduationCap size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">{item.title}</span>
                    <span className="block truncate text-xs text-slate-500">{item.subtitle}</span>
                  </span>
                  <ArrowRight size={14} className="shrink-0 text-slate-500" />
                </Link>
              );
            })}
          </div>

          {needle && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(`/courses?q=${encodeURIComponent(q.trim())}`);
              }}
              className="block w-full border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-neon-600 transition hover:bg-neon-50"
            >
              Все результаты поиска
            </button>
          )}
        </div>
      )}
    </div>
  );
}
