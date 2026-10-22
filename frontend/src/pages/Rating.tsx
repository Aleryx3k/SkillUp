import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  ClipboardCheck,
  Flame,
  FlaskConical,
  GraduationCap,
  Lock,
  RefreshCw,
  Star,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { api, getUser } from "../api";
import { useCountUp, useGrowWidth, useReducedMotion } from "../hooks/useMotion";

/* ----------------------------------------------------------------- типы API */

// GET /v1/rating → { rows, myRank } (backend/src/services/xp.ts, leaderboard)
type LeaderRow = {
  userId: string;
  name: string;
  xp: number;
  levelName: string;
  isMe: boolean;
  rank: number;
};

type Board = { rows: LeaderRow[]; myRank: number };

// GET /v1/rating/me → Xp.summary
type XpBreakdown = {
  lessons: number;
  quizzes: number;
  lab: number;
  events: number;
  total: number;
  level: number;
  levelName: string;
  nextLevelXp: number;
  toNextLevel: number;
};

type Achievement = { code: string; title: string; description: string; unlocked: boolean };

type Summary = {
  xp: XpBreakdown;
  streak: number;
  week: boolean[];
  achievements: Achievement[];
  myRank: number;
  totalStudents: number;
};

/* ---------------------------------------------------------------- константы */

// Верхний уровень («Легенда») — как MAX_LEVEL в backend/src/services/xp.ts.
const MAX_LEVEL = 5;
// Порог уровня n на сервере: 40 * n^2 (там же комментарий к LEVELS).
const levelFloorXp = (level: number) => 40 * level * level;

const NICK_MAX = 20;
const PAGE_SIZE = 20;
const DAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

/** Цвета мест: лимонный, кобальтовый, розовый. */
const PLACE_TONE = ["bg-lm text-ink", "bg-neon-600 text-white", "bg-pk text-white"];

const SOURCES: { key: "lessons" | "quizzes" | "lab" | "events"; label: string; Icon: LucideIcon }[] = [
  { key: "lessons", label: "Уроки", Icon: BookOpen },
  { key: "quizzes", label: "Тесты", Icon: ClipboardCheck },
  { key: "lab", label: "Практика", Icon: FlaskConical },
  { key: "events", label: "События", Icon: CalendarCheck },
];

const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  first_lesson: BookOpen,
  perfect_test: Star,
  practitioner: FlaskConical,
  lab_master: Trophy,
  graduate: GraduationCap,
  on_streak: Flame,
  activist: CalendarCheck,
};

/* ------------------------------------------------------------------ утилиты */

const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("ru-RU");

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Склонение: plural(5, ["день", "дня", "дней"]) → «дней». */
function plural(n: number, forms: [string, string, string]) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

function readUser(): { role?: string } | null {
  try {
    return getUser<{ role?: string }>();
  } catch {
    return null;
  }
}

const initialOf = (name: string) => (name.trim().charAt(0) || "?").toUpperCase();

/* ------------------------------------------------------------- мелкие блоки */

/** Полоса XP: растёт от нуля после монтирования (анимация — через CSS-transition). */
function XpBar({ percent, pink = false }: { percent: number; pink?: boolean }) {
  const width = useGrowWidth(percent);
  return (
    <div className={`progress ${pink ? "progress-pk" : ""}`} aria-hidden="true">
      <div className="progress-bar" style={{ width }} />
    </div>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

/* ----------------------------------------------------------------- пьедестал */

const PODIUM_SLOTS = [
  // место → порядок на экране (2-е слева, 1-е по центру, 3-е справа) и высота постамента
  { order: "order-2", height: "h-28 sm:h-36" },
  { order: "order-1", height: "h-20 sm:h-24" },
  { order: "order-3", height: "h-14 sm:h-[4.5rem]" },
];

/** Число XP, которое отсчитывается от нуля при появлении (при «уменьшении движения» сразу на месте). */
function XpNumber({ value }: { value: number }) {
  return <>{fmt(Math.round(useCountUp(value, 900)))}</>;
}

function Podium({ rows }: { rows: LeaderRow[] }) {
  const top = rows.slice(0, 3);
  return (
    <section className="card p-[18px]" aria-labelledby="podium-title">
      <h2 id="podium-title" className="section-title mb-3">
        Лидеры рейтинга
      </h2>
      <ol
        role="list"
        aria-label="Пьедестал: тройка лидеров"
        className="m-0 flex list-none items-end justify-center gap-2 p-0 sm:gap-4"
      >
        {top.map((r, i) => {
          const slot = PODIUM_SLOTS[i];
          return (
            <li
              key={r.userId}
              data-place={i + 1}
              className={`spring-in flex min-w-0 max-w-[210px] flex-1 flex-col items-center ${slot.order}`}
              style={{ "--i": 2 - i } as React.CSSProperties}
            >
              {i === 0 && <Trophy size={22} className="dot-pop mb-1 text-pk" style={{ animationDelay: "700ms", animationFillMode: "backwards" }} aria-hidden="true" />}
              <span
                aria-hidden="true"
                className={`mb-1.5 grid h-12 w-12 place-items-center rounded-full border-2 border-surface bg-slate-100 font-display text-lg font-bold text-slate-800 shadow-pop sm:h-14 sm:w-14 ${
                  r.isMe ? "ring-[3px] ring-neon-600" : ""
                }`}
              >
                {initialOf(r.name)}
              </span>
              {/* Длинное имя переносится, а не обрезается: на телефоне колонка всего ~100 px. */}
              <div className="w-full min-w-0 text-center text-sm leading-tight [overflow-wrap:anywhere] sm:text-[15px]">
                <b>{r.name}</b>
                {r.isMe && <span className="ml-1 whitespace-nowrap text-xs font-bold text-neon-600">(вы)</span>}
              </div>
              <small className="mb-2 block text-[13px] tabular-nums text-slate-500">
                <XpNumber value={r.xp} /> XP
              </small>
              <div
                className={`rise-y grid w-full place-items-center rounded-t-xl ${PLACE_TONE[i]} ${slot.height}`}
                style={{ animationDelay: `${(2 - i) * 140}ms` }}
              >
                <span className="sr-only">Место</span>
                <span className="font-display text-3xl font-bold leading-none sm:text-4xl">{i + 1}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ таблица */

function LeaderTable({ rows, personal }: { rows: LeaderRow[]; personal: boolean }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const leaderXp = rows.reduce((m, r) => Math.max(m, r.xp), 0);

  const visible = rows.slice(0, limit);
  const meIndex = rows.findIndex((r) => r.isMe);
  // Своя строка видна всегда, даже если она ниже «обрезки» списка.
  const tail = meIndex >= visible.length ? rows[meIndex] : null;
  // Многоточие нужно, только если между видимой частью и своей строкой что-то скрыто.
  const gap = tail ? meIndex - visible.length : 0;
  // Своя строка уже на экране, поэтому в счётчик «ещё» она не входит.
  const hidden = rows.length - visible.length - (tail ? 1 : 0);

  const renderRow = (r: LeaderRow) => {
    const tone = PLACE_TONE[r.rank - 1];
    return (
      <tr
        key={r.userId}
        aria-current={r.isMe ? "true" : undefined}
        data-me={r.isMe ? "true" : undefined}
        className={`spring-in border-t border-slate-200 ${r.isMe ? "bg-neon-50" : ""}`}
        style={{ "--i": Math.min(r.rank - 1, 10) } as React.CSSProperties}
      >
        <td className={`px-2 py-2.5 sm:px-3 ${r.isMe ? "shadow-[inset_3px_0_0_theme(colors.neon.600)]" : ""}`}>
          <span
            className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-extrabold tabular-nums ${
              tone ?? "text-slate-600"
            }`}
          >
            {r.rank}
          </span>
        </td>
        {/* Имя переносится по строкам (даже одно длинное слово), «(вы)» не отрывается от скобок. */}
        <td className="min-w-[6.5rem] px-2 py-2.5 sm:px-3">
          <span className={`[overflow-wrap:anywhere] ${r.isMe ? "font-extrabold" : "font-semibold"}`}>{r.name}</span>
          {r.isMe && <span className="ml-1.5 whitespace-nowrap text-[13px] font-bold text-neon-600">(вы)</span>}
        </td>
        <td className="px-2 py-2.5 sm:px-3">
          <span className="chip whitespace-nowrap">{r.levelName}</span>
        </td>
        <td className="hidden w-[34%] px-3 py-2.5 md:table-cell">
          <XpBar percent={leaderXp > 0 ? (r.xp / leaderXp) * 100 : 0} pink={r.isMe} />
        </td>
        <td className="px-2 py-2.5 text-right font-extrabold tabular-nums sm:px-3">{fmt(r.xp)}</td>
      </tr>
    );
  };

  return (
    <section className="card p-[18px]" aria-labelledby="board-title">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 id="board-title" className="section-title">
          Все студенты
        </h2>
        <span className="chip">
          <Users size={13} aria-hidden="true" /> {fmt(rows.length)} {plural(rows.length, ["студент", "студента", "студентов"])}
        </span>
      </div>
      {!personal && (
        <p className="mb-2 text-sm text-slate-500">
          Вы смотрите общий рейтинг студентов — преподаватели и администраторы в нём не участвуют.
        </p>
      )}
      <div className="-mx-[18px] overflow-x-auto px-[18px]">
        <table className="w-full min-w-[300px] border-collapse text-left text-[15px]">
          <caption className="sr-only">Таблица рейтинга студентов по XP</caption>
          <thead>
            <tr className="text-xs font-semibold text-slate-500">
              <th scope="col" className="px-2 py-2 sm:px-3">
                Место
              </th>
              <th scope="col" className="px-2 py-2 sm:px-3">
                Студент
              </th>
              <th scope="col" className="px-2 py-2 sm:px-3">
                Уровень
              </th>
              <th scope="col" className="hidden px-3 py-2 md:table-cell">
                XP относительно лидера
              </th>
              <th scope="col" className="px-2 py-2 text-right sm:px-3">
                XP
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map(renderRow)}
            {tail && (
              <>
                {gap > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={5} className="py-1 text-center text-slate-400">
                      …
                    </td>
                  </tr>
                )}
                {renderRow(tail)}
              </>
            )}
          </tbody>
        </table>
      </div>
      {hidden > 0 && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            className="btn btn-outline min-h-10"
            aria-label={`Показать ещё (${hidden}) студентов`}
            onClick={() => setLimit((l) => l + PAGE_SIZE)}
          >
            Показать ещё ({hidden})
          </button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ карточка уровня */

const RING_SIZE = 128;
const RING_STROKE = 12;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const RING_C = 2 * Math.PI * RING_R;

/** Кольцо прогресса: stroke-dashoffset плавно уменьшается; при reduced-motion — сразу на месте. */
function LevelRing({ fraction, label, center }: { fraction: number; label: string; center: string }) {
  const reduced = useReducedMotion();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setArmed(true), 80);
    return () => clearTimeout(t);
  }, []);

  const shown = reduced || armed ? fraction : 0;

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        width={RING_SIZE}
        height={RING_SIZE}
        role="img"
        aria-label={label}
        className="block h-full w-full"
      >
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R} fill="none" strokeWidth={RING_STROKE} className="stroke-slate-200" />
        <circle
          data-testid="level-ring"
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_R}
          fill="none"
          strokeWidth={RING_STROKE}
          strokeLinecap={fraction > 0 ? "round" : "butt"}
          className="stroke-neon-600"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - shown)}
          transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          style={{ transition: reduced ? "none" : "stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center" aria-hidden="true">
        <b className="font-display text-xl font-bold tabular-nums text-slate-900">{center}</b>
      </div>
    </div>
  );
}

/** Подпись под точками недели: день недели для i-го значения (последнее — сегодня). */
function weekLabels(n: number): string[] {
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (n - 1 - i));
    return DAYS[d.getDay()];
  });
}

function WeekDots({ week }: { week: boolean[] }) {
  const labels = useMemo(() => weekLabels(week.length), [week.length]);
  return (
    <ul role="list" aria-label="Активность за последние 7 дней" className="m-0 flex list-none justify-between gap-1 p-0">
      {week.map((on, i) => {
        const today = i === week.length - 1;
        return (
          <li key={i} className="flex flex-col items-center gap-1" data-active={on ? "true" : "false"}>
            <span
              aria-hidden="true"
              className={`grid h-8 w-8 place-items-center rounded-full ${
                on ? "bg-neon-600 text-white" : "bg-slate-100 text-slate-400"
              } ${today ? "ring-2 ring-neon-600 ring-offset-2" : ""}`}
            >
              {on && <Check size={15} strokeWidth={3} />}
            </span>
            <small className={`text-xs ${today ? "font-bold text-slate-800" : "text-slate-500"}`}>{labels[i]}</small>
            <span className="sr-only">
              {today ? "сегодня, " : ""}
              {on ? "был активен" : "не было активности"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function LevelCard({ s }: { s: Summary }) {
  const { xp } = s;
  const isMax = xp.level >= MAX_LEVEL;
  const floor = levelFloorXp(xp.level);
  const span = xp.nextLevelXp - floor;
  const fraction = isMax ? 1 : span > 0 ? clamp((xp.total - floor) / span, 0, 1) : 0;
  // floor, а не round: «100%» не должно появляться, пока до следующего уровня ещё есть XP.
  const percent = Math.floor(fraction * 100);
  const week = s.week ?? [];

  return (
    <section className="card p-[18px]" aria-labelledby="level-title">
      <h2 id="level-title" className="section-title mb-3">
        Ваш уровень
      </h2>

      <div className="flex items-center gap-4">
        <LevelRing
          fraction={fraction}
          center={isMax ? "МАКС" : `${percent}%`}
          label={isMax ? "Достигнут максимальный уровень" : `Прогресс до следующего уровня: ${percent}%`}
        />
        <div className="min-w-0">
          <span className="chip chip-pk">{xp.levelName}</span>
          <b className="mt-1.5 block font-display text-[1.4rem] font-bold leading-tight tabular-nums">
            <XpNumber value={xp.total} /> <span className="text-sm text-slate-500">XP</span>
          </b>
          <small className="mt-0.5 block text-[13px] text-slate-500">
            {isMax ? "Максимальный уровень" : `До следующего уровня: ${fmt(xp.toNextLevel)} XP`}
          </small>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <small className="block text-[13px] text-slate-500">Место</small>
          <b className="font-display text-lg font-bold tabular-nums">
            {s.myRank > 0 ? `${s.myRank} из ${fmt(s.totalStudents)}` : "—"}
          </b>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <small className="flex items-center gap-1 text-[13px] text-slate-500">
            <Flame size={13} className="text-pk" aria-hidden="true" /> Серия
          </small>
          <b className="font-display text-lg font-bold tabular-nums">
            {s.streak} {plural(s.streak, ["день", "дня", "дней"])}
          </b>
        </div>
      </div>

      {week.length > 0 && (
        <div className="mt-4">
          <WeekDots week={week} />
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------ разбивка XP по источникам */

function SourceRow({ label, value, share, Icon }: { label: string; value: number; share: number; Icon: LucideIcon }) {
  return (
    <li className="py-2.5 first:pt-0 last:pb-0">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-neon-50 text-neon-600">
            <Icon size={15} aria-hidden="true" />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-sm tabular-nums">
          <b>{fmt(value)} XP</b> <span className="text-slate-500">· {share}%</span>
        </span>
      </div>
      <XpBar percent={share} />
    </li>
  );
}

function SourcesCard({ xp }: { xp: XpBreakdown }) {
  return (
    <section className="card p-[18px]" aria-labelledby="sources-title">
      <h2 id="sources-title" className="section-title mb-3">
        Откуда XP
      </h2>
      <ul role="list" className="m-0 list-none divide-y divide-slate-200 p-0">
        {SOURCES.map(({ key, label, Icon }) => (
          <SourceRow
            key={key}
            label={label}
            value={xp[key]}
            share={xp.total > 0 ? Math.round((xp[key] / xp.total) * 100) : 0}
            Icon={Icon}
          />
        ))}
      </ul>
      {xp.total === 0 && <p className="mt-3 text-sm text-slate-500">Пока XP нет — пройдите первый урок, чтобы начать.</p>}
    </section>
  );
}

/* ---------------------------------------------------------------- достижения */

function AchievementTile({ a, index }: { a: Achievement; index: number }) {
  const Icon = ACHIEVEMENT_ICONS[a.code] ?? Award;
  return (
    <li
      data-unlocked={a.unlocked ? "true" : "false"}
      style={{ "--i": Math.min(index, 11) } as React.CSSProperties}
      className={`spring-in flex items-start gap-3 rounded-xl p-3.5 ${
        a.unlocked
          ? "border border-neon-600 bg-surface"
          : "border-2 border-dashed border-slate-300 bg-slate-50"
      }`}
    >
      <span
        aria-hidden="true"
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
          a.unlocked ? "dot-pop bg-lm text-ink" : "bg-slate-200 text-slate-500"
        }`}
      >
        {a.unlocked ? <Icon size={20} /> : <Lock size={18} />}
      </span>
      <div className="min-w-0">
        <b className={`block leading-snug ${a.unlocked ? "text-slate-900" : "text-slate-600"}`}>{a.title}</b>
        <small className="block text-[13px] text-slate-500">{a.description}</small>
        <span className="sr-only">{a.unlocked ? "Получено" : "Пока закрыто"}</span>
      </div>
    </li>
  );
}

function Achievements({ items }: { items: Achievement[] }) {
  const done = items.filter((a) => a.unlocked).length;
  return (
    <section className="card p-[18px]" aria-labelledby="ach-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="ach-title" className="section-title">
          Достижения
        </h2>
        <span className="chip chip-ok">
          Получено {done} из {items.length}
        </span>
      </div>
      <ul
        role="list"
        className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {items.map((a, i) => (
          <AchievementTile key={a.code} a={a} index={i} />
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ ник */

const NICK_LABEL = `Ник (до ${NICK_MAX} символов)`;

function NickForm({ initial, loadFailed, onSaved }: { initial: string; loadFailed: boolean; onSaved: () => void }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial.trim());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const trimmed = value.trim();
  const dirty = trimmed !== saved;

  // Ref, а не state: два «Enter» подряд до перерисовки не должны отправить два PATCH.
  const inflight = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inflight.current || !dirty) return;
    inflight.current = true;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ nick?: string }>("/me/preferences", {
        method: "PATCH",
        body: JSON.stringify({ nick: trimmed }),
      });
      if (!mounted.current) return;
      const next = (res?.nick ?? trimmed).trim();
      setSaved(next);
      setValue(next);
      setMsg({ ok: true, text: next ? "Ник сохранён" : "Ник сброшен — в рейтинге показано ваше имя" });
      onSaved();
    } catch (err) {
      if (!mounted.current) return;
      setMsg({ ok: false, text: err instanceof Error && err.message ? err.message : "Не удалось сохранить ник" });
    } finally {
      inflight.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <section className="card p-[18px]" aria-labelledby="nick-title">
      <h2 id="nick-title" className="section-title mb-1">
        Ваш ник в рейтинге
      </h2>
      <p id="rating-nick-hint" className="mb-3 text-sm text-slate-500">
        Ник видят другие студенты. Оставьте поле пустым — тогда в рейтинге будет показано ваше имя.
        {loadFailed && " Текущий ник не загрузился, поэтому поле пустое: новое значение заменит сохранённый ник."}
      </p>
      <form onSubmit={submit} className="grid gap-2.5" noValidate>
        <div>
          <label htmlFor="rating-nick" className="field-label">
            {NICK_LABEL}
          </label>
          <input
            id="rating-nick"
            className="input focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-neon-600"
            type="text"
            value={value}
            maxLength={NICK_MAX}
            // Пока идёт сохранение, текст не меняется: ответ сервера не затрёт то, что успели набрать.
            readOnly={busy}
            autoComplete="nickname"
            placeholder="Например, Лиса"
            aria-label={NICK_LABEL}
            aria-describedby="rating-nick-hint"
            onChange={(e) => {
              setValue(e.target.value);
              setMsg(null);
            }}
          />
          <small className="mt-1 block text-right text-xs tabular-nums text-slate-500" aria-hidden="true">
            {value.length}/{NICK_MAX}
          </small>
        </div>
        <button
          type="submit"
          className="btn btn-primary min-h-10"
          disabled={busy || !dirty}
          aria-label={busy ? "Сохраняем ник" : "Сохранить ник"}
        >
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
        <div className="min-h-[1.25rem] text-sm">
          <p role="status" className="m-0 font-semibold text-[#0b5c41]">
            {msg?.ok ? msg.text : ""}
          </p>
          <p role="alert" className="m-0 font-semibold text-[#c2264b]">
            {msg && !msg.ok ? msg.text : ""}
          </p>
        </div>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ состояния */

function LoadingView({ personal }: { personal: boolean }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Загрузка рейтинга"
      className={`grid grid-cols-1 gap-3.5 ${personal ? "xl:grid-cols-[minmax(0,1fr)_340px]" : ""}`}
    >
      <div className="grid gap-3.5">
        <div className="card p-[18px]">
          <Skeleton className="mb-4 h-5 w-40" />
          <div className="flex items-end justify-center gap-2 sm:gap-4">
            <Skeleton className="h-36 w-20 sm:w-24" />
            <Skeleton className="h-44 w-20 sm:w-24" />
            <Skeleton className="h-28 w-20 sm:w-24" />
          </div>
        </div>
        <div className="card grid gap-2.5 p-[18px]">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </div>
      {personal && (
        <div className="card grid content-start gap-3 p-[18px]">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-32 w-32 rounded-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}
    </div>
  );
}

function ErrorView({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card grid place-items-center gap-2 p-10 text-center">
      <AlertTriangle size={26} className="text-[#c2264b]" aria-hidden="true" />
      <p className="font-semibold text-slate-800">Не удалось загрузить рейтинг</p>
      <p className="text-sm text-slate-500">{text}</p>
      <button type="button" className="btn btn-primary mt-1 min-h-10" onClick={onRetry} aria-label="Повторить загрузку рейтинга">
        <RefreshCw size={15} aria-hidden="true" /> Повторить
      </button>
    </div>
  );
}

function EmptyView() {
  return (
    <div className="card grid place-items-center gap-2 p-12 text-center">
      <Trophy size={26} className="text-slate-500" aria-hidden="true" />
      <p className="font-semibold text-slate-700">Рейтинг пока пуст</p>
      <p className="text-sm text-slate-500">Как только студенты начнут проходить уроки и тесты, здесь появятся лидеры.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ страница */

export default function Rating() {
  const user = useMemo(readUser, []);
  const isStaff = user?.role === "TEACHER" || user?.role === "ADMIN";
  const personal = !isStaff;

  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [board, setBoard] = useState<Board>({ rows: [], myRank: 0 });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [nick, setNick] = useState("");
  const [nickFailed, setNickFailed] = useState(false);

  const alive = useRef(true);
  // Номера запросов: ответ устаревшего запроса (двойной запуск эффекта в StrictMode,
  // «Повторить» во время тихого обновления таблицы) не должен перезаписать свежие данные.
  const loadSeq = useRef(0);
  const boardSeq = useRef(0);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    boardSeq.current += 1;
    setPhase("loading");
    setError("");
    const [b, s, p] = await Promise.allSettled([
      api<Board>("/rating"),
      personal ? api<Summary>("/rating/me") : Promise.resolve(null),
      personal ? api<{ nick?: string }>("/me/preferences") : Promise.resolve(null),
    ]);
    if (!alive.current || seq !== loadSeq.current) return;

    if (b.status === "rejected") {
      setError(b.reason instanceof Error && b.reason.message ? b.reason.message : "Проверьте соединение и попробуйте ещё раз");
      setPhase("error");
      return;
    }
    setBoard({ rows: b.value?.rows ?? [], myRank: b.value?.myRank ?? 0 });
    // Ответ без поля xp (например, прокси отдал не JSON) считаем ошибкой сводки, а не данными.
    const validSummary = s.status === "fulfilled" && s.value && s.value.xp ? s.value : null;
    setSummary(validSummary);
    setSummaryFailed(personal && validSummary === null);
    setNick(p.status === "fulfilled" ? p.value?.nick ?? "" : "");
    setNickFailed(p.status === "rejected");
    setPhase("ready");
  }, [personal]);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * После смены ника тихо обновляем таблицу и сводку: при равных XP сервер сортирует по имени,
   * поэтому смена ника может сдвинуть место, и «Место N из M» должно совпасть с таблицей.
   */
  const refreshBoard = useCallback(() => {
    const seq = ++boardSeq.current;
    api<Board>("/rating")
      .then((b) => {
        if (alive.current && seq === boardSeq.current && b) setBoard({ rows: b.rows ?? [], myRank: b.myRank ?? 0 });
      })
      .catch(() => {});
    if (personal) {
      api<Summary>("/rating/me")
        .then((s) => {
          if (alive.current && seq === boardSeq.current && s && s.xp) setSummary(s);
        })
        .catch(() => {});
    }
  }, [personal]);

  const rows = board.rows;
  const showPersonal = personal && phase === "ready";
  // Личная часть «есть», даже если сводка не загрузилась: тогда на её месте сообщение с «Повторить».
  const hasPersonalPart = showPersonal && (summary !== null || summaryFailed);
  const isEmpty = phase === "ready" && rows.length === 0 && !hasPersonalPart;
  // На md сетка двухколонная только при личных блоках; без них — одна колонка.
  const wide = showPersonal ? "md:col-span-2" : "";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="page-title">Рейтинг</h1>
        <p className="mt-1 text-sm text-slate-500">
          XP начисляются за уроки, тесты, практику и события. Растите уровень и держите серию дней.
        </p>
      </div>

      {phase === "loading" && <LoadingView personal={personal} />}

      {phase === "error" && <ErrorView text={error} onRetry={() => void load()} />}

      {isEmpty && <EmptyView />}

      {phase === "ready" && !isEmpty && (
        <div
          className={`grid grid-cols-1 gap-3.5 ${
            showPersonal ? "md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start" : ""
          }`}
        >
          {/*
            Раскладка. До xl блоки идут одной колонкой (на md — в две) в порядке order-*:
            пьедестал, уровень, источники XP, таблица, достижения, ник. Обёртки колонок на
            этих ширинах — display: contents, поэтому их дети попадают прямо в общую сетку.
            С xl: слева пьедестал и таблица, справа (340 px) уровень, источники и ник,
            достижения — во всю ширину под ними.
          */}
          <div className="contents min-w-0 xl:flex xl:flex-col xl:gap-3.5">
            {rows.length > 0 ? (
              <>
                <div className={`order-1 ${wide} xl:order-none`}>
                  <Podium rows={rows} />
                </div>
                <div className={`order-4 min-w-0 ${wide} xl:order-none`}>
                  <LeaderTable rows={rows} personal={showPersonal} />
                </div>
              </>
            ) : (
              <div className={`order-1 ${wide} xl:order-none`}>
                <EmptyView />
              </div>
            )}
          </div>

          {showPersonal && (
            <div className="contents min-w-0 xl:flex xl:flex-col xl:gap-3.5">
              {summary ? (
                <>
                  <div className="order-2 xl:order-none">
                    <LevelCard s={summary} />
                  </div>
                  <div className="order-3 xl:order-none">
                    <SourcesCard xp={summary.xp} />
                  </div>
                </>
              ) : (
                summaryFailed && (
                  <div role="alert" className="card order-2 grid gap-2 p-[18px] md:col-span-2 xl:order-none">
                    <p className="font-semibold">Не удалось загрузить вашу сводку</p>
                    <p className="text-sm text-slate-500">Таблица рейтинга доступна, личные показатели временно недоступны.</p>
                    <button
                      type="button"
                      className="btn btn-outline min-h-10 justify-self-start"
                      onClick={() => void load()}
                      aria-label="Повторить загрузку сводки"
                    >
                      <RefreshCw size={15} aria-hidden="true" /> Повторить
                    </button>
                  </div>
                )
              )}
              <div className="order-6 md:col-span-2 xl:order-none">
                <NickForm initial={nick} loadFailed={nickFailed} onSaved={refreshBoard} />
              </div>
            </div>
          )}

          {showPersonal && summary && summary.achievements?.length > 0 && (
            <div className="order-5 md:col-span-2 xl:order-none">
              <Achievements items={summary.achievements} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
