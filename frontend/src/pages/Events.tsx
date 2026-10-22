import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, RefreshCw, Zap } from "lucide-react";
import { api } from "../api";
import { flyXp } from "../components/xpFx";
import { useGrowWidth } from "../hooks/useMotion";

// Поля ровно те, что отдаёт backend/src/routes/events.ts (функция present).
type EventItem = {
  id: string;
  title: string;
  kind: string;
  startAt: string;
  place: string;
  capacity: number;
  booked: number;
  isFull: boolean;
  fillPercent: number;
  rsvped: boolean;
};

// Ответ POST /events/:id/rsvp — то же событие плюс признак отмены записи.
type RsvpResponse = EventItem & { cancelled: boolean };

type Order = "asc" | "desc";

const XP_FOR_RSVP = 5;

const MONTH = new Intl.DateTimeFormat("ru-RU", { month: "short" });
const WEEKDAY = new Intl.DateTimeFormat("ru-RU", { weekday: "long" });
const TIME = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" });
const FULL_DATE = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" });

const capitalize = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
// Рубрику сравниваем без регистра и пробелов: «Хакатон» и «хакатон» — один чип фильтра.
const kindKey = (kind: string) => kind.trim().toLowerCase();
const kindLabel = (kind: string) => capitalize(kind.trim()) || "Другое";
const isDeadline = (kind: string) => kindKey(kind) === "дедлайн";
const hasCapacity = (e: EventItem) => e.capacity > 0;
const startOf = (e: EventItem) => new Date(e.startAt).getTime();
const fillOf = (e: EventItem) => (hasCapacity(e) ? Math.min(100, Math.round((e.booked / e.capacity) * 100)) : 0);
const fullOf = (e: EventItem) => hasCapacity(e) && e.booked >= e.capacity;

/** Текст ошибки для пользователя: сбой сети (fetch бросает TypeError по-английски) переводим. */
function messageOf(err: unknown, fallback: string) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Текущее время, обновляемое раз в минуту: событие само становится «прошедшим». */
function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Заполненность события: «Записалось N из M» и полоса (розовая, когда мест нет). */
function Capacity({ e, past }: { e: EventItem; past: boolean }) {
  const fill = fillOf(e);
  const width = useGrowWidth(fill);
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-slate-600">{`Записалось ${e.booked} из ${e.capacity}`}</p>
      <div className={fullOf(e) ? "progress-pk" : undefined}>
        <div
          className={`progress ${past ? "opacity-50" : ""}`}
          role="progressbar"
          aria-label={`Заполненность события «${e.title}»`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={fill}
        >
          <div className="progress-bar" style={{ width }} />
        </div>
      </div>
    </div>
  );
}

type CardProps = {
  e: EventItem;
  past: boolean;
  busy: boolean;
  error?: string;
  notice?: string;
  index: number;
  onToggle: (id: string, trigger: HTMLElement) => void;
};

function EventCard({ e, past, busy, error, notice, index, onToggle }: CardProps) {
  const start = new Date(e.startAt);
  const deadline = isDeadline(e.kind);
  const full = fullOf(e);
  const titleId = `event-title-${e.id}`;

  // Прошедшие приглушаем цветом, а не прозрачностью: текст остаётся читаемым (контраст не ниже AA).
  const dateTone = past ? "bg-slate-100 text-slate-500" : deadline ? "bg-pk text-white" : "bg-neon-50 text-neon-600";
  const chipTone = past ? "bg-slate-100 text-slate-500" : deadline ? "chip-pk" : "";

  return (
    <li
      aria-labelledby={titleId}
      style={{ "--i": Math.min(index, 8) } as React.CSSProperties}
      className={`spring-in card grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_15rem] sm:items-center sm:p-5 ${
        past ? "bg-slate-50" : ""
      }`}
    >
      <time
        dateTime={e.startAt}
        title={FULL_DATE.format(start)}
        className={`grid h-16 w-16 place-items-center rounded-xl py-2 text-center ${dateTone}`}
      >
        <span className="block">
          <b className="block font-display text-[1.6rem] font-bold leading-none">{start.getDate()}</b>
          <span className="mt-1 block text-xs font-bold uppercase leading-none tracking-wide">
            {MONTH.format(start).replace(/\.$/, "")}
          </span>
        </span>
      </time>

      <div className="min-w-0">
        <span className={`chip max-w-full [overflow-wrap:anywhere] ${chipTone}`}>{kindLabel(e.kind)}</span>
        <h3 id={titleId} className={`section-title mt-1 break-words ${past ? "text-slate-700" : ""}`}>
          {e.title}
        </h3>
        <p className="break-words text-sm text-slate-500">{`${capitalize(WEEKDAY.format(start))}, ${TIME.format(start)} · ${e.place}`}</p>
      </div>

      <div className="col-span-2 space-y-2.5 sm:col-span-1">
        {hasCapacity(e) ? (
          <>
            <Capacity e={e} past={past} />
            {past ? (
              <p className="text-sm font-semibold text-slate-500">{e.rsvped ? "Завершено · вы были записаны" : "Завершено"}</p>
            ) : (
              <>
                {/* aria-disabled вместо disabled на время запроса: кнопка не теряет клавиатурный фокус. */}
                <button
                  type="button"
                  disabled={full && !e.rsvped}
                  aria-disabled={busy}
                  aria-busy={busy}
                  aria-label={
                    e.rsvped
                      ? `Вы записаны на событие «${e.title}». Отменить запись`
                      : full
                        ? `Мест нет на событие «${e.title}»`
                        : `Записаться на событие «${e.title}»`
                  }
                  onClick={(ev) => {
                    if (!busy) onToggle(e.id, ev.currentTarget);
                  }}
                  className={`btn min-h-10 w-full aria-disabled:cursor-wait aria-disabled:opacity-60 ${
                    e.rsvped ? "btn-outline" : "btn-primary"
                  }`}
                >
                  {e.rsvped ? "Вы записаны ✓" : full ? "Мест нет" : "Записаться"}
                </button>
                {/* Область объявления существует всегда, иначе скринридер не озвучит появившийся текст. */}
                <div role="status" aria-live="polite">
                  {notice && <p className="chip chip-ok rounded-xl px-3 py-1.5 text-sm">{notice}</p>}
                </div>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm font-semibold text-[#c2264b]">
                {error}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm font-semibold text-slate-500">{past ? "Завершено" : "Запись не требуется"}</p>
        )}
      </div>
    </li>
  );
}

function SkeletonList() {
  return (
    <div aria-busy="true" className="space-y-3">
      <p className="sr-only">Загружаем события…</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton h-[104px] w-full" />
      ))}
    </div>
  );
}

export default function Events() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  // null — «Все»; иначе ключ рубрики (kindKey).
  const [kind, setKind] = useState<string | null>(null);
  const [order, setOrder] = useState<Order>("asc");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Сообщение об успехе показываем у карточки, по которой кликнули: наверху страницы его не видно.
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const now = useNow();
  const badgeRef = useRef<HTMLSpanElement>(null); // плашка «Запись даёт 5 XP»: цель вылета XP
  const [bump, setBump] = useState(0);

  const mounted = useRef(true);
  // Синхронный замок: повторный клик по тому же событию не уходит на сервер, пока идёт запрос.
  const pending = useRef(new Set<string>());
  // Растёт, когда завершается любой запрос записи: тихая перезагрузка, начатая раньше, уже устарела.
  const epoch = useRef(0);

  const load = useCallback(async (silent = false) => {
    const startedAt = epoch.current;
    if (!silent) {
      setEvents(null);
      setLoadError("");
    }
    try {
      const list = await api<EventItem[]>("/events");
      if (!mounted.current) return;
      // Пока список ехал, запись успели изменить: этот ответ свежее данных не даст.
      if (silent && epoch.current !== startedAt) return;
      const fresh = Array.isArray(list) ? list : [];
      // Событие с запросом «в полёте» не затираем: его состояние обновит ответ на запись.
      setEvents((prev) => fresh.map((f) => (pending.current.has(f.id) ? prev?.find((p) => p.id === f.id) ?? f : f)));
    } catch (err) {
      if (!silent && mounted.current) setLoadError(messageOf(err, "Ошибка запроса"));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const patch = (next: EventItem) =>
    setEvents((list) => (list ? list.map((x) => (x.id === next.id ? next : x)) : list));

  const setBusy = (id: string, on: boolean) => {
    if (on) pending.current.add(id);
    else pending.current.delete(id);
    if (mounted.current) setBusyIds(Array.from(pending.current));
  };

  const toggle = async (id: string, trigger?: HTMLElement) => {
    if (pending.current.has(id)) return;
    const prev = events?.find((x) => x.id === id);
    if (!prev || (fullOf(prev) && !prev.rsvped)) return;

    setBusy(id, true);
    setNotice(null);
    setErrors(({ [id]: _dropped, ...rest }) => rest);

    // Оптимистично: сразу переключаем запись и счётчик, при ошибке вернём прежнее состояние.
    const optimistic: EventItem = {
      ...prev,
      rsvped: !prev.rsvped,
      booked: Math.max(0, prev.booked + (prev.rsvped ? -1 : 1)),
    };
    patch(optimistic);

    let failed = false;
    try {
      const { cancelled, ...fresh } = await api<RsvpResponse>(`/events/${id}/rsvp`, { method: "POST" });
      if (!mounted.current) return;
      patch({ ...optimistic, ...fresh });
      setNotice({
        id,
        text: cancelled ? `Запись отменена. −${XP_FOR_RSVP} XP` : `Вы записаны. +${XP_FOR_RSVP} XP`,
      });
      // +XP летит от кнопки к плашке, при отмене −XP возвращается от плашки к кнопке; запрос при этом не ждёт анимацию.
      const fly = cancelled
        ? flyXp(badgeRef.current, trigger ?? null, `−${XP_FOR_RSVP} XP`, "loss")
        : flyXp(trigger ?? null, badgeRef.current, `+${XP_FOR_RSVP} XP`);
      void fly.then(() => {
        if (mounted.current) setBump((n) => n + 1);
      });
    } catch (err) {
      failed = true;
      if (mounted.current) {
        patch(prev);
        setErrors((cur) => ({ ...cur, [id]: messageOf(err, "Не удалось изменить запись. Попробуйте ещё раз.") }));
      }
    } finally {
      epoch.current += 1;
      setBusy(id, false);
    }
    // Ошибка могла означать устаревшие данные (например, места уже разобрали) — тихо синхронизируемся.
    if (failed && mounted.current) void load(true);
  };

  // Рубрики в порядке дат; «Хакатон» и «хакатон» считаем одной.
  const kinds = useMemo(() => {
    const seen = new Map<string, string>();
    [...(events ?? [])]
      .sort((a, b) => startOf(a) - startOf(b))
      .forEach((x) => {
        const key = kindKey(x.kind);
        if (!seen.has(key)) seen.set(key, kindLabel(x.kind));
      });
    return Array.from(seen, ([key, label]) => ({ key, label }));
  }, [events]);

  const activeKind = kind !== null && kinds.some((k) => k.key === kind) ? kind : null;
  const visible = (events ?? []).filter((x) => activeKind === null || kindKey(x.kind) === activeKind);
  const upcoming = visible
    .filter((x) => startOf(x) >= now)
    .sort((a, b) => (order === "asc" ? startOf(a) - startOf(b) : startOf(b) - startOf(a)));
  // Прошедшие всегда ниже предстоящих, самые недавние — первыми.
  const past = visible.filter((x) => startOf(x) < now).sort((a, b) => startOf(b) - startOf(a));

  const renderCard = (x: EventItem, isPast: boolean, index: number) => (
    <EventCard
      key={x.id}
      e={x}
      past={isPast}
      busy={busyIds.includes(x.id)}
      error={errors[x.id]}
      notice={notice?.id === x.id ? notice.text : undefined}
      index={index}
      onToggle={toggle}
    />
  );

  const chips: { key: string | null; label: string }[] = [{ key: null, label: "Все" }, ...kinds];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">События</h1>
          <p className="mt-1 text-sm text-slate-500">Хакатоны, мастер-классы, лекции, карьерные дни и дедлайны.</p>
        </div>
        <div className="w-full sm:w-60">
          <label htmlFor="events-order" className="field-label">
            Сортировка по дате
          </label>
          <select
            id="events-order"
            className="input min-h-10"
            aria-label="Сортировка по дате"
            value={order}
            onChange={(ev) => setOrder(ev.target.value as Order)}
          >
            <option value="asc">Сначала ближайшие</option>
            <option value="desc">Сначала дальние</option>
          </select>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-neon-200 bg-neon-50 p-3.5 sm:items-center">
        <span ref={badgeRef} className="inline-flex shrink-0">
          <span key={bump} data-xp-badge className={`grid h-9 w-9 place-items-center rounded-lg bg-neon-600 text-white ${bump > 0 ? "xp-bump" : ""}`}>
            <Zap size={18} aria-hidden="true" />
          </span>
        </span>
        <div>
          <p className="font-bold text-slate-900">{`Запись на событие даёт ${XP_FOR_RSVP} XP`}</p>
          <p className="text-sm text-slate-500">
            {`Нажмите «Вы записаны ✓» ещё раз, чтобы отменить запись, — ${XP_FOR_RSVP} XP при этом снимутся.`}
          </p>
        </div>
      </div>

      {events === null && !loadError && <SkeletonList />}

      {loadError && (
        <div role="alert" className="card grid place-items-center gap-3 p-10 text-center">
          <p className="font-semibold text-slate-700">Не удалось загрузить события</p>
          <p className="text-sm text-slate-500">{loadError}</p>
          <button
            type="button"
            className="btn btn-outline min-h-10"
            aria-label="Повторить загрузку событий"
            onClick={() => void load()}
          >
            <RefreshCw size={16} aria-hidden="true" /> Повторить
          </button>
        </div>
      )}

      {events !== null && events.length === 0 && (
        <div className="card grid place-items-center gap-2 p-12 text-center">
          <CalendarDays size={24} className="text-slate-500" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-600">Событий пока нет</p>
          <p className="text-sm text-slate-500">Новые хакатоны, мастер-классы и лекции появятся здесь.</p>
        </div>
      )}

      {events !== null && events.length > 0 && (
        <>
          <div role="group" aria-label="Фильтр по рубрикам" className="flex flex-wrap gap-2">
            {chips.map((k) => {
              const active = activeKind === k.key;
              return (
                <button
                  key={k.key ?? "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setKind(k.key)}
                  className={`inline-flex min-h-10 max-w-full items-center rounded-full border px-4 text-sm font-semibold transition duration-200 ${
                    active
                      ? "border-neon-600 bg-neon-600 text-white"
                      : "border-slate-200 bg-surface text-slate-600 hover:bg-neon-50 hover:text-neon-600"
                  }`}
                >
                  {k.label}
                </button>
              );
            })}
          </div>

          <section aria-labelledby="events-upcoming" className="space-y-3">
            <h2 id="events-upcoming" className="section-title">
              Предстоящие
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500">Предстоящих событий нет.</p>
            ) : (
              <ul className="space-y-3">{upcoming.map((x, i) => renderCard(x, false, i))}</ul>
            )}
          </section>

          {past.length > 0 && (
            <section aria-labelledby="events-past" className="space-y-3">
              <h2 id="events-past" className="section-title text-slate-600">
                Прошедшие
              </h2>
              <ul className="space-y-3">{past.map((x, i) => renderCard(x, true, i))}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
