import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CheckCircle2, RotateCcw, Zap } from "lucide-react";
import { api } from "../api";

// Поля ровно те, что отдаёт GET /lab/tasks.
type LabTask = { code: string; title: string; hint: string | null; rewardXp: number; completed: boolean; completedAt: string | null };
// Ответ POST /lab/tasks/:code/complete.
type CompleteResponse = { ok: boolean; alreadyDone: boolean; rewardXp: number };

/** Текст ошибки для пользователя: сбой сети (fetch бросает TypeError по-английски) переводим. */
function messageOf(err: unknown, fallback: string) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : fallback;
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
// Каждая игра сообщает о решении через onSolved и не знает о сервере. Решённое (или уже выполненное) задание заблокировано.
type GameProps = { onSolved: () => void; done: boolean };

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

function OrderGame({ onSolved, done }: GameProps) {
  const [picked, setPicked] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const locked = done || solved;

  const check = () => {
    if (picked.every((line, i) => line === i)) {
      setSolved(true);
      setMsg("Верно: определение, тело и вызов в нужном порядке.");
      onSolved();
    } else {
      setMsg("Порядок неверный. Функцию сначала определяют, потом вызывают.");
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
        <button type="button" className="btn btn-primary btn-sm" disabled={locked || picked.length !== ORDER_LINES.length} onClick={check}>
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
const BUG_LINE = 4;

function BugGame({ onSolved, done }: GameProps) {
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const locked = done || solved;

  const pick = (i: number) => {
    if (i === BUG_LINE) {
      setSolved(true);
      setMsg("Верно: return внутри цикла завершает функцию после первого элемента.");
      onSolved();
    } else {
      setMsg(`Строка ${i + 1} в порядке. Посмотрите, что происходит внутри цикла.`);
    }
  };

  return (
    <div>
      <p className="field-label">Нажмите на строку с ошибкой</p>
      <div className="grid gap-1">
        {BUG_LINES.map((text, i) => (
          <button key={i} type="button" className={tile} disabled={locked} aria-label={`Строка ${i + 1}: ${text.trim()}`} onClick={() => pick(i)}>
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

function ContrastGame({ onSolved, done }: GameProps) {
  const [lightness, setLightness] = useState(75);
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(false);
  const locked = done || solved;
  const color = grayHex(lightness);
  const ratio = contrastRatio(color, CONTRAST_BG);

  const check = () => {
    if (ratio >= AA) {
      setSolved(true);
      setMsg(`Верно: контраст ${ratio.toFixed(1)}:1 проходит уровень AA.`);
      onSolved();
    } else {
      setMsg(`Контраст ${ratio.toFixed(1)}:1 ниже 4,5:1. Сделайте текст темнее или светлее.`);
    }
  };

  return (
    <div>
      <div className="grid place-items-center rounded-xl p-6 text-lg font-bold" style={{ background: CONTRAST_BG, color }} aria-label="Образец текста">
        Образец текста
      </div>
      <label className="mt-3 block">
        <span className="field-label">Яркость текста: {lightness}%</span>
        <input className="w-full" type="range" min={0} max={100} value={lightness} disabled={locked} onChange={(e) => setLightness(Number(e.target.value))} aria-label="Яркость текста" />
      </label>
      <p className="mt-1 text-sm text-slate-600">
        Контраст: <b className="tabular-nums">{ratio.toFixed(1)}:1</b> <span className={`chip ${ratio >= AA ? "chip-ok" : ""}`}>{ratio >= AA ? "AA пройден" : "ниже AA"}</span>
      </p>
      <button type="button" className="btn btn-primary btn-sm mt-3" disabled={locked} onClick={check}>
        Проверить
      </button>
      <Feedback text={msg} ok={solved} />
    </div>
  );
}

/** mm: найдите пары «структура — скобки». */
const PAIR_LEFT = [
  { id: "list", label: "list", brackets: "[]" },
  { id: "dict", label: "dict", brackets: "{}" },
  { id: "tuple", label: "tuple", brackets: "()" },
];
const PAIR_RIGHT = ["{}", "()", "[]"]; // фиксированный порядок: задание воспроизводимо

function PairsGame({ onSolved, done }: GameProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const solved = matched.length === PAIR_LEFT.length;
  const locked = done || solved;

  const chooseRight = (brackets: string) => {
    if (!selected) {
      setMsg("Сначала выберите структуру слева.");
      return;
    }
    const left = PAIR_LEFT.find((p) => p.id === selected)!;
    if (left.brackets === brackets) {
      const next = [...matched, left.id];
      setMatched(next);
      setSelected(null);
      if (next.length === PAIR_LEFT.length) {
        setMsg("Верно: все пары найдены.");
        onSolved();
      } else {
        setMsg(`${left.label} — ${brackets}. Дальше.`);
      }
    } else {
      setSelected(null);
      setMsg(`${left.label} — не ${brackets}. Попробуйте ещё раз.`);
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
              disabled={locked || matched.includes(p.id)}
              onClick={() => setSelected(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-2" role="group" aria-label="Скобки">
          {PAIR_RIGHT.map((b) => (
            <button key={b} type="button" className={tile} disabled={locked || matched.some((id) => PAIR_LEFT.find((p) => p.id === id)!.brackets === b)} onClick={() => chooseRight(b)}>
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

  /** Решение отправляется один раз: повторная отметка сервером не начисляет XP. */
  const solved = async (task: LabTask) => {
    setNotice(null);
    try {
      const res = await api<CompleteResponse>(`/lab/tasks/${encodeURIComponent(task.code)}/complete`, { method: "POST" });
      setTasks((list) => (list ? list.map((t) => (t.code === task.code ? { ...t, completed: true } : t)) : list));
      setNotice({ ok: true, text: res.alreadyDone ? `«${task.title}» уже была засчитана.` : `Задание засчитано: +${res.rewardXp} XP.` });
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
          <span className="chip chip-ok">
            <Zap size={14} aria-hidden="true" /> Получено: {earned} XP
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
        {tasks?.map((task) => {
          const game = GAMES[task.code];
          return (
            <section key={task.code} className="card p-5" aria-label={task.title}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="section-title">{task.title}</h2>
                  {task.hint && <p className="mt-1 text-sm text-slate-500">Подсказка: {task.hint}</p>}
                </div>
                {task.completed ? (
                  <span className="chip chip-ok shrink-0">
                    <CheckCircle2 size={14} aria-hidden="true" /> Выполнено
                  </span>
                ) : (
                  <span className="chip shrink-0">+{task.rewardXp} XP</span>
                )}
              </div>
              <div className="mt-4">
                {game ? game({ done: task.completed, onSolved: () => void solved(task) }) : <p className="text-sm text-slate-500">Это задание появится в ближайшем обновлении.</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
