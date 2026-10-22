import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, RotateCcw, Zap } from "lucide-react";
import { api } from "../api";
import { flyXp, prefersReducedMotion } from "../components/xpFx";

// Поля ровно те, что отдаёт GET /lab/tasks.
type LabTask = { code: string; title: string; hint: string | null; rewardXp: number; completed: boolean; completedAt: string | null };
// Ответ POST /lab/tasks/:code/complete.
type CompleteResponse = { ok: boolean; alreadyDone: boolean; rewardXp: number };
// Вердикт сервера по ответу (POST /lab/tasks/:code/check): верные ответы в браузере не хранятся.
type Verdict = { correct: boolean; message: string };

/** Текст ошибки для пользователя: сбой сети (fetch бросает TypeError по-английски) переводим. */
function messageOf(err: unknown, fallback: string) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Неверный ответ: карточка коротко «встряхивается» (при «уменьшении движения» и без поддержки анимаций — ничего). */
function shake(el: HTMLElement | null | undefined) {
  if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-8px)" },
      { transform: "translateX(8px)" },
      { transform: "translateX(-5px)" },
      { transform: "translateX(5px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 360, easing: "ease-in-out" }
  );
}

/* ============================================================ вспомогательное */

/** Яркость цвета по WCAG 2.x (sRGB → линейная). */
function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Контраст двух цветов по WCAG: от 1 до 21. */
export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const grayHex = (lightness: number) => {
  const v = Math.round((lightness / 100) * 255).toString(16).padStart(2, "0");
  return `#${v}${v}${v}`;
};

/* ================================================================ мини-игры */
// Игра показывает задание, а правильность ответа узнаёт у сервера через verify; о решении сообщает через onSolved
// (с тем же ответом: сервер проверяет его ещё раз при отметке). Решённое (или уже выполненное) задание заблокировано.
type GameProps = {
  verify: (answer: unknown) => Promise<Verdict>;
  onSolved: (answer: unknown) => void;
  done: boolean;
};

const tile =
  "rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm transition hover:bg-neon-50 disabled:cursor-not-allowed disabled:opacity-50";

function Feedback({ text, ok }: { text: string; ok?: boolean }) {
  if (!text) return null;
  return (
    <p role={ok ? "status" : "alert"} className={`mt-3 text-sm font-semibold ${ok ? "text-emerald-600" : "text-red-600"}`}>
      {text}
    </p>
  );
}

/** pz: соберите функцию в правильном порядке. */
const ORDER_LINES = ['def greet(name):', '    message = "Привет, " + name', "    return message", 'print(greet("Аня"))'];
const ORDER_SHUFFLED = [3, 1, 0, 2]; // фиксированная перестановка: задание воспроизводимо

function OrderGame({ verify, onSolved, done }: GameProps) {
  const [picked, setPicked] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = done || solved || busy;

  const check = async () => {
    setBusy(true);
    const v = await verify(picked);
    setBusy(false);
    setMsg(v.message);
    if (v.correct) {
      setSolved(true);
      onSolved(picked);
    } else {
      setPicked([]);
    }
  };

  return (
    <div>
      <p className="field-label">Строки (нажимайте по порядку)</p>
      <div className="grid gap-2">
        {ORDER_SHUFFLED.map((line) => (
          <button key={line} type="button" className={tile} disabled={locked || picked.includes(line)} onClick={() => setPicked([...picked, line])}>
            <pre className="whitespace-pre-wrap">{ORDER_LINES[line]}</pre>
          </button>
        ))}
      </div>
      <p className="field-label mt-3">Ваш порядок</p>
      <ol className="list-decimal space-y-1 pl-5 font-mono text-sm" aria-label="Ваш порядок">
        {picked.map((line) => (
          <li key={line}>
            <pre className="inline whitespace-pre-wrap">{ORDER_LINES[line]}</pre>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-primary btn-sm" disabled={locked || picked.length !== ORDER_LINES.length} onClick={() => void check()}>
          Проверить
        </button>
        <button type="button" className="btn btn-outline btn-sm" disabled={locked || picked.length === 0} onClick={() => setPicked([])}>
          <RotateCcw size={14} aria-hidden="true" /> Сбросить
        </button>
      </div>
      <Feedback text={msg} ok={solved} />
    </div>
  );
}

/** bg: найдите строку с ошибкой. */
const BUG_LINES = ["def total(items):", "    s = 0", "    for x in items:", "        s += x", "        return s"];

function BugGame({ verify, onSolved, done }: GameProps) {
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = done || solved || busy;

  const pick = async (i: number) => {
    setBusy(true);
    const v = await verify(i);
    setBusy(false);
    setMsg(v.message);
    if (v.correct) {
      setSolved(true);
      onSolved(i);
    }
  };

  return (
    <div>
      <p className="field-label">Нажмите на строку с ошибкой</p>
      <div className="grid gap-1">
        {BUG_LINES.map((text, i) => (
          <button key={i} type="button" className={tile} disabled={locked} aria-label={`Строка ${i + 1}: ${text.trim()}`} onClick={() => void pick(i)}>
            <span className="mr-3 text-slate-400">{i + 1}</span>
            <pre className="inline whitespace-pre-wrap">{text}</pre>
          </button>
        ))}
      </div>
      <Feedback text={msg} ok={solved} />
    </div>
  );
}

/** ct: подберите контраст не ниже 4,5 (AA по WCAG). */
const CONTRAST_BG = "#7b8cff";
const AA = 4.5;

function ContrastGame({ verify, onSolved, done }: GameProps) {
  const [lightness, setLightness] = useState(75);
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = done || solved || busy;
  const color = grayHex(lightness);
  const ratio = contrastRatio(color, CONTRAST_BG);

  // Показываемое число считается здесь (формула WCAG открытая), но засчитывает решение сервер.
  const check = async () => {
    setBusy(true);
    const v = await verify(lightness);
    setBusy(false);
    setMsg(v.message);
    if (v.correct) {
      setSolved(true);
      onSolved(lightness);
    }
  };

  return (
    <div>
      <div className="grid place-items-center rounded-xl p-6 text-lg font-bold" style={{ background: CONTRAST_BG, color }} aria-label="Образец текста">
        Образец текста
      </div>
      <label className="mt-3 block">
        <span className="field-label">Яркость текста: {lightness}%</span>
        <input className="h-8 w-full" type="range" min={0} max={100} value={lightness} disabled={locked} onChange={(e) => setLightness(Number(e.target.value))} aria-label="Яркость текста" />
      </label>
      <p className="mt-1 text-sm text-slate-600">
        Контраст: <b className="tabular-nums">{ratio.toFixed(1)}:1</b> <span className={`chip ${ratio >= AA ? "chip-ok" : ""}`}>{ratio >= AA ? "AA пройден" : "ниже AA"}</span>
      </p>
      <button type="button" className="btn btn-primary btn-sm mt-3" disabled={locked} onClick={() => void check()}>
        Проверить
      </button>
      <Feedback text={msg} ok={solved} />
    </div>
  );
}

/** mm: найдите пары «структура — скобки». */
const PAIR_LEFT = [
  { id: "list", label: "list" },
  { id: "dict", label: "dict" },
  { id: "tuple", label: "tuple" },
];
const PAIR_RIGHT = ["{}", "()", "[]"]; // фиксированный порядок: задание воспроизводимо

function PairsGame({ verify, onSolved, done }: GameProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, string>>({}); // структура → найденные скобки
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const solved = Object.keys(matched).length === PAIR_LEFT.length;
  const locked = done || solved || busy;

  const chooseRight = async (brackets: string) => {
    if (!selected) {
      setMsg("Сначала выберите структуру слева.");
      return;
    }
    const id = selected;
    setBusy(true);
    const v = await verify({ [id]: brackets });
    setBusy(false);
    setSelected(null);
    setMsg(v.message);
    if (v.correct) {
      const next = { ...matched, [id]: brackets };
      setMatched(next);
      if (Object.keys(next).length === PAIR_LEFT.length) {
        setMsg("Верно: все пары найдены.");
        onSolved(next);
      }
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2" role="group" aria-label="Структуры">
          {PAIR_LEFT.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`${tile} ${selected === p.id ? "bg-lm text-ink" : ""}`}
              aria-pressed={selected === p.id}
              disabled={locked || p.id in matched}
              onClick={() => setSelected(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-2" role="group" aria-label="Скобки">
          {PAIR_RIGHT.map((b) => (
            <button key={b} type="button" className={tile} disabled={locked || Object.values(matched).includes(b)} onClick={() => void chooseRight(b)}>
              {b}
            </button>
          ))}
        </div>
      </div>
      <Feedback text={msg} ok={solved} />
    </div>
  );
}

const GAMES: Record<string, (props: GameProps) => ReactNode> = {
  pz: (p) => <OrderGame {...p} />,
  bg: (p) => <BugGame {...p} />,
  ct: (p) => <ContrastGame {...p} />,
  mm: (p) => <PairsGame {...p} />,
};

/* ================================================================== страница */

export default function Practice() {
  const [tasks, setTasks] = useState<LabTask[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const earnedRef = useRef<HTMLSpanElement>(null);
  const [bump, setBump] = useState(0);

  const load = useCallback(async () => {
    setError("");
    try {
      setTasks(await api<LabTask[]>("/lab/tasks"));
    } catch (err) {
      setError(messageOf(err, "Не удалось загрузить задания"));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** Вердикт сервера по ответу. Сбой сети или лимит запросов превращаются в сообщение об ошибке, а не в «неверно». */
  const verify = async (task: LabTask, answer: unknown): Promise<Verdict> => {
    setNotice(null);
    try {
      const v = await api<Verdict>(`/lab/tasks/${encodeURIComponent(task.code)}/check`, { method: "POST", body: JSON.stringify({ answer }) });
      if (!v.correct) shake(cardRefs.current[task.code]);
      return v;
    } catch (err) {
      return { correct: false, message: `Не удалось проверить ответ: ${messageOf(err, "ошибка сервера")}` };
    }
  };

  /** Решение отправляется один раз: повторная отметка сервером не начисляет XP, а ответ сервер проверяет заново. */
  const solved = async (task: LabTask, answer: unknown) => {
    setNotice(null);
    try {
      const res = await api<CompleteResponse>(`/lab/tasks/${encodeURIComponent(task.code)}/complete`, { method: "POST", body: JSON.stringify({ answer }) });
      setNotice({ ok: true, text: res.alreadyDone ? `«${task.title}» уже была засчитана.` : `Задание засчитано: +${res.rewardXp} XP.` });
      // «+XP» вылетает из карточки к счётчику, а счётчик и отметка «Выполнено» обновляются, когда надпись долетела.
      if (!res.alreadyDone && res.rewardXp > 0) {
        await flyXp(cardRefs.current[task.code] ?? null, earnedRef.current, `+${res.rewardXp} XP`);
        setBump((n) => n + 1);
      }
      setTasks((list) => (list ? list.map((t) => (t.code === task.code ? { ...t, completed: true } : t)) : list));
    } catch (err) {
      setNotice({ ok: false, text: `Решение верное, но отметить его не удалось: ${messageOf(err, "ошибка сервера")}. Откройте страницу заново и решите ещё раз.` });
    }
  };

  const doneCount = tasks?.filter((t) => t.completed).length ?? 0;
  const earned = tasks?.filter((t) => t.completed).reduce((sum, t) => sum + t.rewardXp, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Практика</h1>
        <p className="mt-1 text-slate-500">Короткие задания на внимательность и логику. За каждое решённое — XP в рейтинг, один раз.</p>
      </div>

      {tasks && (
        <div className="flex flex-wrap gap-2" aria-label="Прогресс практики">
          <span className="chip">
            Выполнено: {doneCount} из {tasks.length}
          </span>
          <span ref={earnedRef} className="inline-flex">
            <span key={bump} className={`chip chip-ok ${bump > 0 ? "xp-bump" : ""}`}>
              <Zap size={14} aria-hidden="true" /> Получено: {earned} XP
            </span>
          </span>
        </div>
      )}

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={`card p-4 text-sm ${notice.ok ? "text-slate-700" : "text-red-600"}`}>
          {notice.text}
        </p>
      )}
      {error && (
        <div role="alert" className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-red-600">
          {error}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
            Повторить
          </button>
        </div>
      )}
      {tasks === null && !error && <p className="text-sm text-slate-500">Загрузка…</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {tasks?.map((task, index) => {
          const game = GAMES[task.code];
          return (
            <section
              key={task.code}
              ref={(el) => {
                cardRefs.current[task.code] = el;
              }}
              className="card spring-in p-5"
              style={{ "--i": Math.min(index, 8) } as React.CSSProperties}
              aria-label={task.title}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="section-title">{task.title}</h2>
                  {task.hint && <p className="mt-1 text-sm text-slate-500">Подсказка: {task.hint}</p>}
                </div>
                {task.completed ? (
                  <span className="chip chip-ok dot-pop shrink-0">
                    <CheckCircle2 size={14} aria-hidden="true" /> Выполнено
                  </span>
                ) : (
                  <span className="chip shrink-0">+{task.rewardXp} XP</span>
                )}
              </div>
              <div className="mt-4">
                {game ? game({ done: task.completed, verify: (a) => verify(task, a), onSolved: (a) => void solved(task, a) }) : <p className="text-sm text-slate-500">Это задание появится в ближайшем обновлении.</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
