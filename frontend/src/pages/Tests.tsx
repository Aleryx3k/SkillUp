import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck, Play, RotateCcw } from "lucide-react";
import { api, getUser } from "../api";
import { QuizRunner } from "../components/QuizRunner";
import { XpChip } from "../components/XpChip";
import { flyXp } from "../components/xpFx";
import { useGrowWidth } from "../hooks/useMotion";

/** Строка каталога: GET /v1/me/quizzes. Для преподавателя и администратора passed = null, а цифры считаются по всем студентам. */
type CatalogItem = {
  id: string;
  title: string;
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  courseTitle: string;
  questionCount: number;
  passingScore: number;
  attempts: number;
  bestScore: number | null;
  passed: boolean | null;
  lastAttemptAt: string | null;
  avgScore: number | null;
  students: number;
};

/** Попытка: GET /v1/me/quiz-attempts. */
type Attempt = {
  id: string;
  quizId: string;
  quizTitle: string;
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  courseTitle: string;
  passingScore: number;
  score: number;
  passed: boolean;
  submittedAt: string;
};

type RunnerQuestion = ComponentProps<typeof QuizRunner>["questions"][number];

/** Тест для прохождения: GET /v1/me/quizzes/:id (без верных ответов). */
type QuizDetail = {
  id: string;
  title: string;
  passingScore: number;
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  courseTitle: string;
  questions: RunnerQuestion[];
};

/** Ответ POST /v1/quizzes/:id/submit. */
type SubmitResult = {
  percentage: number;
  passed: boolean;
  passingScore: number;
  totalEarnedPoints: number;
  maxPossiblePoints: number;
  detailedResults: { questionId: string; isCorrect: boolean; points: number }[];
  /** Прирост XP за эту попытку над лучшим прежним результатом (0 — не лучше); у старого сервера поля нет. */
  rewardXp?: number;
};

type Remote<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Не удалось выполнить запрос");

/** Роль из сохранённой сессии; повреждённое хранилище не должно ронять страницу. */
function storedRole(): string | undefined {
  try {
    return getUser<{ role?: string }>()?.role;
  } catch {
    return undefined;
  }
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

/** Загрузка с состояниями «грузится / ошибка / готово»; повторный вызов reload обновляет данные, не мигая уже показанным. */
function useRemote<T>(path: string) {
  const [state, setState] = useState<Remote<T>>({ status: "loading" });
  const seq = useRef(0);

  const reload = useCallback(() => {
    const id = ++seq.current;
    setState((prev) => (prev.status === "ready" ? prev : { status: "loading" }));
    api<T>(path)
      .then((data) => {
        if (id === seq.current) setState({ status: "ready", data });
      })
      .catch((e: unknown) => {
        if (id === seq.current) setState((prev) => (prev.status === "ready" ? prev : { status: "error", message: errorText(e) }));
      });
  }, [path]);

  useEffect(() => {
    reload();
    return () => {
      seq.current++;
    };
  }, [reload]);

  return [state, reload] as const;
}

/* ------------------------------------------------------------------ мелкие блоки */

function Kpi({ value, label, hint }: { value: string | number; label: string; hint?: string }) {
  return (
    <div className="stat">
      <small className="block text-[13px] text-slate-500">{label}</small>
      <b className="stat-value">{value}</b>
      {hint && <small className="block text-[13px] text-slate-500">{hint}</small>}
    </div>
  );
}

function Skeletons({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
      <span className="sr-only" role="status">
        Загрузка тестов…
      </span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton h-48" />
      ))}
    </div>
  );
}

function ErrorCard({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card grid place-items-center gap-2 p-8 text-center">
      <p className="font-bold text-slate-800">{title}</p>
      <p className="text-sm text-slate-500">{message}</p>
      <button type="button" className="btn btn-outline mt-2 min-h-[40px]" aria-label="Повторить загрузку" onClick={onRetry}>
        <RotateCcw size={16} /> Повторить
      </button>
    </div>
  );
}

function EmptyCard({ title, hint, action }: { title: string; hint: string; action?: { to: string; label: string } }) {
  return (
    <div className="card grid place-items-center gap-2 p-10 text-center">
      <span className="stat-icon mb-0">
        <ClipboardCheck size={20} />
      </span>
      <p className="font-bold text-slate-800">{title}</p>
      <p className="max-w-md text-sm text-slate-500">{hint}</p>
      {action && (
        <Link to={action.to} className="btn btn-primary mt-2 min-h-[40px]">
          {action.label}
        </Link>
      )}
    </div>
  );
}

/**
 * Полоса результата с засечкой проходного балла; розовая, если порог не достигнут.
 * Без значения (попыток ещё не было) полоса пустая и скрыта от скринридера: «0%» было бы неправдой.
 * Цвет не единственный носитель смысла: сравнение с порогом дублирует aria-valuetext, а рядом стоят число и метка.
 */
function ScoreBar({ value, passingScore, ok, label }: { value: number | null; passingScore?: number; ok: boolean; label: string }) {
  const width = useGrowWidth(value ?? 0);
  const valuetext =
    value === null
      ? undefined
      : passingScore === undefined
        ? `${value}%`
        : `${value}%, ${value >= passingScore ? "не ниже" : "ниже"} проходного балла ${passingScore}%`;
  return (
    <div className="relative">
      <div
        className={`progress ${ok ? "" : "progress-pk"}`}
        {...(value === null
          ? { "aria-hidden": true }
          : { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": value, "aria-valuetext": valuetext })}
      >
        <div className="progress-bar" style={{ width }} />
      </div>
      {passingScore !== undefined && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 h-4 w-0.5 rounded bg-slate-700"
          style={{ left: `${Math.max(0, Math.min(100, passingScore))}%` }}
        />
      )}
    </div>
  );
}

function CourseSelect({ courses, value, onChange }: { courses: { id: string; title: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="w-full sm:w-64">
      <label htmlFor="tests-course" className="field-label">
        Курс
      </label>
      <select id="tests-course" aria-label="Фильтр по курсу" className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">Все курсы</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    </div>
  );
}

function uniqueCourses(items: { courseId: string; courseTitle: string }[]) {
  const map = new Map<string, string>();
  for (const i of items) map.set(i.courseId, i.courseTitle);
  return [...map].map(([id, title]) => ({ id, title }));
}

/* ------------------------------------------------------------------ студент: каталог */

function TestCard({ t, index, onStart }: { t: CatalogItem; index: number; onStart: (id: string) => void }) {
  const tried = t.attempts > 0;
  const passed = t.passed === true;
  const canStart = t.questionCount > 0;
  const actionLabel = tried ? "Пройти снова" : "Начать";

  return (
    <article className="card spring-in flex flex-col gap-3 p-[18px]" style={{ "--i": Math.min(index, 8) } as React.CSSProperties} aria-label={`Тест «${t.title}»`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words font-extrabold text-slate-900">{t.title}</h2>
          <p className="mt-0.5 break-words text-[13px] text-slate-500">
            <Link to={`/courses/${t.courseId}`} className="hit font-semibold text-neon-600 hover:underline">
              {t.courseTitle}
            </Link>
            {" · "}
            <Link to={`/lessons/${t.lessonId}`} className="hit hover:text-neon-600 hover:underline">
              {t.lessonTitle}
            </Link>
          </p>
        </div>
        {!tried ? (
          <span className="chip shrink-0">Не начат</span>
        ) : passed ? (
          <span className="chip chip-ok shrink-0">Сдан</span>
        ) : (
          <span className="chip chip-pk shrink-0">Не сдан</span>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-2 text-[13px]">
        <div>
          <dt className="text-slate-500">Вопросов</dt>
          <dd className="font-bold tabular-nums">{t.questionCount}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Проходной балл</dt>
          <dd className="font-bold tabular-nums">{t.passingScore}%</dd>
        </div>
        <div>
          <dt className="text-slate-500">Попыток</dt>
          <dd className="font-bold tabular-nums">{t.attempts}</dd>
        </div>
      </dl>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[13px]">
          <span className="text-slate-500">Лучший результат</span>
          <b className="tabular-nums">{t.bestScore === null ? "—" : `${t.bestScore}%`}</b>
        </div>
        <ScoreBar value={t.bestScore} passingScore={t.passingScore} ok={passed} label={`Лучший результат: ${t.title}`} />
        {t.lastAttemptAt && <p className="mt-1.5 text-xs text-slate-500">Последняя попытка: {formatDate(t.lastAttemptAt)}</p>}
      </div>

      <div className="mt-auto pt-1">
        <button
          type="button"
          className={`btn min-h-[40px] w-full sm:w-auto ${tried ? "btn-outline" : "btn-primary"}`}
          disabled={!canStart}
          aria-label={`${actionLabel}: ${t.title}`}
          onClick={() => onStart(t.id)}
        >
          {tried ? <RotateCcw size={16} /> : <Play size={16} />} {actionLabel}
        </button>
        {!canStart && <p className="mt-1.5 text-xs text-slate-500">В тесте пока нет вопросов</p>}
      </div>
    </article>
  );
}

const ATTEMPTS_PREVIEW = 10;

function AttemptsBlock({ state, courseId, onRetry }: { state: Remote<Attempt[]>; courseId: string; onRetry: () => void }) {
  const [all, setAll] = useState(false);
  const rows = state.status === "ready" ? state.data.filter((a) => courseId === "all" || a.courseId === courseId) : [];
  const shown = all ? rows : rows.slice(0, ATTEMPTS_PREVIEW);

  return (
    <section className="card p-[18px]" aria-labelledby="tests-attempts-title">
      <h2 id="tests-attempts-title" className="section-title">
        Попытки
      </h2>

      {state.status === "loading" && (
        <div className="skeleton mt-3 h-24" aria-busy="true">
          <span className="sr-only" role="status">
            Загрузка попыток…
          </span>
        </div>
      )}
      {state.status === "error" && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-slate-500">Не удалось загрузить историю попыток: {state.message}</span>
          <button type="button" className="btn btn-outline min-h-[40px]" aria-label="Повторить загрузку попыток" onClick={onRetry}>
            Повторить
          </button>
        </div>
      )}
      {state.status === "ready" && rows.length === 0 && (
        <p className="py-2 text-slate-500">Попыток пока нет. Пройдите любой тест — результат появится здесь.</p>
      )}
      {state.status === "ready" && rows.length > 0 && (
        <>
          <div className="mt-2 overflow-x-auto" role="region" aria-label="Таблица попыток, прокручивается по горизонтали" tabIndex={0}>
            <table className="w-full min-w-[460px] text-left text-sm">
              <caption className="sr-only">История попыток прохождения тестов</caption>
              <thead>
                <tr className="text-[13px] text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Дата
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Тест
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Результат
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id} className="border-t border-slate-200">
                    <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums text-slate-600">{formatDate(a.submittedAt)}</td>
                    <td className="py-2.5 pr-3">
                      <b className="block">{a.quizTitle}</b>
                      <small className="block text-[13px] text-slate-500">{a.courseTitle}</small>
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-right">
                      <b className="mr-2 tabular-nums">{a.score}%</b>
                      <span className={`chip ${a.passed ? "chip-ok" : "chip-pk"}`}>{a.passed ? "Сдан" : "Не сдан"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > ATTEMPTS_PREVIEW && (
            <button
              type="button"
              className="btn btn-outline mt-3 min-h-[40px]"
              aria-label={all ? "Свернуть список попыток" : "Показать все попытки"}
              aria-expanded={all}
              onClick={() => setAll((v) => !v)}
            >
              {all ? "Свернуть" : `Показать все (${rows.length})`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ студент: прохождение */

function QuizTake({ quizId, onBack, onSubmitted }: { quizId: string; onBack: () => void; onSubmitted: () => void }) {
  const [quiz, setQuiz] = useState<Remote<QuizDetail>>({ status: "loading" });
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [runKey, setRunKey] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [sendingUi, setSendingUi] = useState(false);
  const sending = useRef(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const resultRef = useRef<HTMLHeadingElement | null>(null);
  // XP за попытку: счётчик стартует с «до попытки» (итог из рейтинга минус награда), «+N XP» летит к нему от значка «Сдан».
  const [xp, setXp] = useState<number | null>(null);
  const verdictRef = useRef<HTMLSpanElement | null>(null);
  const xpChipRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setQuiz({ status: "loading" });
    setResult(null);
    setXp(null);
    setSubmitError("");
    api<QuizDetail>(`/me/quizzes/${quizId}`)
      .then((data) => !cancelled && setQuiz({ status: "ready", data }))
      .catch((e: unknown) => !cancelled && setQuiz({ status: "error", message: errorText(e) }));
    return () => {
      cancelled = true;
    };
  }, [quizId, attempt]);

  // Фокус на заголовок: при открытии теста и при показе результата экран начинается сверху.
  useEffect(() => {
    if (quiz.status === "ready") headingRef.current?.focus();
  }, [quiz.status]);
  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  const celebrate = async (reward: number) => {
    try {
      // Сервер уже учёл попытку: итог из рейтинга включает награду, поэтому счётчик показывает «до» и догоняет «после».
      const { xp: mine } = await api<{ xp: { total: number } }>("/rating/me");
      setXp(Math.max(0, mine.total - reward));
      await new Promise((r) => requestAnimationFrame(() => r(null))); // дать счётчику появиться на экране
      await flyXp(verdictRef.current, xpChipRef.current, `+${reward} XP`);
      setXp(mine.total);
    } catch {
      // сводка рейтинга недоступна — результат попытки уже показан, счётчик просто не появится
    }
  };

  const submit = async (answers: Record<string, unknown>) => {
    if (sending.current) return; // защита от двойной отправки: QuizRunner не блокирует кнопку
    sending.current = true;
    setSendingUi(true);
    setSubmitError("");
    try {
      const data = await api<SubmitResult>(`/quizzes/${quizId}/submit`, { method: "POST", body: JSON.stringify({ answers }) });
      setResult(data);
      onSubmitted();
      if ((data.rewardXp ?? 0) > 0) void celebrate(data.rewardXp!);
    } catch (e) {
      setSubmitError(errorText(e));
    } finally {
      sending.current = false;
      setSendingUi(false);
    }
  };

  const backButton = (
    <button type="button" className="btn btn-outline min-h-[40px]" aria-label="Все тесты: вернуться к списку" onClick={onBack}>
      <ArrowLeft size={16} /> Все тесты
    </button>
  );

  if (quiz.status === "loading") {
    return (
      <div className="space-y-4">
        {backButton}
        <div className="skeleton h-40" aria-busy="true" />
        <span className="sr-only" role="status">
          Загрузка теста…
        </span>
      </div>
    );
  }

  if (quiz.status === "error") {
    return (
      <div className="space-y-4">
        {backButton}
        <ErrorCard title="Не удалось открыть тест" message={quiz.message} onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }

  const q = quiz.data;
  return (
    <div className="space-y-5">
      {backButton}

      <div>
        <h1 ref={headingRef} tabIndex={-1} className="page-title break-words outline-none">
          {q.title}
        </h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
          <Link to={`/courses/${q.courseId}`} className="hit font-semibold text-neon-600 hover:underline">
            {q.courseTitle}
          </Link>
          <span>·</span>
          <Link to={`/lessons/${q.lessonId}`} className="hit hover:text-neon-600 hover:underline">
            {q.lessonTitle}
          </Link>
          <span>·</span>
          <span>
            {q.questions.length} {plural(q.questions.length, ["вопрос", "вопроса", "вопросов"])}
          </span>
          <span>·</span>
          <span>проходной балл {q.passingScore}%</span>
        </p>
      </div>

      {result ? (
        <section className="card spring-in space-y-4 p-6" aria-labelledby="quiz-result-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="quiz-result-title" ref={resultRef} tabIndex={-1} className="font-display text-2xl font-bold outline-none">
                Результат: {result.percentage}%
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Баллов: {result.totalEarnedPoints} из {result.maxPossiblePoints}. Проходной балл — {result.passingScore}%.
                {(result.rewardXp ?? 0) > 0
                  ? ` За попытку: +${result.rewardXp} XP.`
                  : result.rewardXp === 0
                    ? " XP не добавлено: за тест засчитывается лучшая попытка, этот результат её не побил."
                    : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {xp !== null && <XpChip ref={xpChipRef} value={xp} />}
              <span ref={verdictRef} className={`chip dot-pop ${result.passed ? "chip-ok" : "chip-pk"}`}>
                {result.passed ? "Сдан" : "Не сдан"}
              </span>
            </div>
          </div>

          <ScoreBar value={result.percentage} passingScore={result.passingScore} ok={result.passed} label="Результат попытки" />

          <ol className="space-y-1.5 text-sm">
            {q.questions.map((question, i) => {
              const r = result.detailedResults.find((d) => d.questionId === question.id);
              return (
                <li
                  key={question.id}
                  className="spring-in flex items-start justify-between gap-3 border-t border-slate-200 pt-1.5"
                  style={{ "--i": Math.min(i, 10) } as React.CSSProperties}
                >
                  <span className="min-w-0 break-words">
                    {i + 1}. {question.prompt}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={`chip ${r?.isCorrect ? "chip-ok" : "chip-pk"}`}>{r?.isCorrect ? "Верно" : "Ошибка"}</span>
                    <b className="w-8 text-right tabular-nums">+{r?.points ?? 0}</b>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              className="btn btn-primary min-h-[40px]"
              aria-label={`Пройти снова: ${q.title}`}
              onClick={() => {
                setResult(null);
                setSubmitError("");
                setRunKey((n) => n + 1);
              }}
            >
              <RotateCcw size={16} /> Пройти снова
            </button>
            <button type="button" className="btn btn-outline min-h-[40px]" aria-label="К списку тестов" onClick={onBack}>
              К списку тестов
            </button>
          </div>
        </section>
      ) : q.questions.length === 0 ? (
        <EmptyCard title="В этом тесте пока нет вопросов" hint="Преподаватель ещё не добавил вопросы. Загляните позже." />
      ) : (
        <>
          <QuizRunner key={runKey} questions={q.questions} onSubmit={submit} disabled={sendingUi} />
          {sendingUi && (
            <p role="status" className="mx-auto max-w-3xl text-sm font-semibold text-slate-600">
              Отправляем ответы…
            </p>
          )}
          {submitError && (
            <p role="alert" className="mx-auto max-w-3xl break-words rounded-lg border border-pk bg-pk-soft px-4 py-3 text-sm font-semibold text-slate-900">
              Не удалось отправить ответы: {submitError}
              {!submitError.startsWith("Попытки закончились") && (
                <span className="mt-0.5 block font-normal text-slate-700">Ваши ответы сохранены на странице — попробуйте ещё раз.</span>
              )}
            </p>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ студент */

function StudentTests() {
  const [params, setParams] = useSearchParams();
  const quizId = params.get("quiz");
  const [catalog, reloadCatalog] = useRemote<CatalogItem[]>("/me/quizzes");
  const [attempts, reloadAttempts] = useRemote<Attempt[]>("/me/quiz-attempts?limit=200");
  const [courseId, setCourseId] = useState("all");

  const items = catalog.status === "ready" ? catalog.data : [];
  const courses = useMemo(() => uniqueCourses(items), [items]);
  // Выбранный курс мог пропасть из списка (отписка) — тогда показываем все.
  const activeCourse = courses.some((c) => c.id === courseId) ? courseId : "all";
  const visible = items.filter((t) => activeCourse === "all" || t.courseId === activeCourse);

  const reloadAll = () => {
    reloadCatalog();
    reloadAttempts();
  };

  if (quizId) {
    return <QuizTake key={quizId} quizId={quizId} onBack={() => setParams({})} onSubmitted={reloadAll} />;
  }

  // Сводка следует за фильтром по курсу, как и сами карточки.
  const passedCount = visible.filter((t) => t.passed === true).length;
  const scored = visible.filter((t) => t.bestScore !== null);
  const avgBest = scored.length ? Math.round(scored.reduce((a, t) => a + (t.bestScore ?? 0), 0) / scored.length) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Тесты</h1>
          <p className="mt-1 text-sm text-slate-500">Тесты курсов, на которые вы записаны, число попыток и лучшие результаты.</p>
        </div>
        {courses.length > 1 && <CourseSelect courses={courses} value={activeCourse} onChange={setCourseId} />}
      </div>

      {catalog.status === "loading" && <Skeletons />}
      {catalog.status === "error" && <ErrorCard title="Не удалось загрузить тесты" message={catalog.message} onRetry={reloadAll} />}

      {catalog.status === "ready" && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5">
            <Kpi value={visible.length} label="Всего тестов" />
            <Kpi value={`${passedCount} из ${visible.length}`} label="Сдано" />
            <Kpi value={avgBest === null ? "—" : `${avgBest}%`} label="Средний лучший результат" />
          </div>

          {items.length === 0 ? (
            <EmptyCard
              title="Тестов пока нет"
              hint="Тесты появляются в курсах, на которые вы записаны. Выберите курс в каталоге."
              action={{ to: "/courses", label: "Каталог курсов" }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((t, i) => (
                <TestCard key={t.id} t={t} index={i} onStart={(id) => setParams({ quiz: id })} />
              ))}
            </div>
          )}

          <AttemptsBlock state={attempts} courseId={activeCourse} onRetry={reloadAttempts} />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ преподаватель и администратор */

function StaffTests({ isAdmin }: { isAdmin: boolean }) {
  const [catalog, reload] = useRemote<CatalogItem[]>("/me/quizzes");
  const [courseId, setCourseId] = useState("all");

  const items = catalog.status === "ready" ? catalog.data : [];
  const courses = useMemo(() => uniqueCourses(items), [items]);
  const activeCourse = courses.some((c) => c.id === courseId) ? courseId : "all";
  const visible = items.filter((t) => activeCourse === "all" || t.courseId === activeCourse);

  // Сводка следует за фильтром по курсу, как и таблица.
  const attemptsTotal = visible.reduce((a, t) => a + t.attempts, 0);
  // Средний результат по всем попыткам: тесты с большим числом попыток весят больше.
  const avgAll = attemptsTotal ? Math.round(visible.reduce((a, t) => a + (t.avgScore ?? 0) * t.attempts, 0) / attemptsTotal) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Тесты</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin ? "Все тесты платформы" : "Тесты ваших курсов"}: число попыток и средний результат студентов.
          </p>
        </div>
        {courses.length > 1 && <CourseSelect courses={courses} value={activeCourse} onChange={setCourseId} />}
      </div>

      {catalog.status === "loading" && <Skeletons count={2} />}
      {catalog.status === "error" && <ErrorCard title="Не удалось загрузить тесты" message={catalog.message} onRetry={reload} />}

      {catalog.status === "ready" && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5">
            <Kpi value={visible.length} label="Тестов" />
            <Kpi value={attemptsTotal} label="Попыток" />
            <Kpi value={avgAll === null ? "—" : `${avgAll}%`} label="Средний результат" />
          </div>

          {items.length === 0 ? (
            <EmptyCard
              title="Тестов пока нет"
              hint={isAdmin ? "На платформе ещё нет ни одного теста." : "В ваших курсах пока нет тестов. Добавьте тест к уроку, и здесь появится статистика."}
              action={{ to: "/courses", label: "К курсам" }}
            />
          ) : (
            <div className="card overflow-x-auto" role="region" aria-label="Таблица статистики, прокручивается по горизонтали" tabIndex={0}>
              <table className="w-full min-w-[780px] text-left text-sm">
                <caption className="sr-only">Статистика тестов</caption>
                <thead className="bg-slate-50 text-[13px] text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Тест
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Курс
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                      Вопросов
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                      Проходной балл
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                      Попыток
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                      Студентов
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      Средний результат
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((t) => (
                    <tr key={t.id} className="border-t border-slate-200">
                      <td className="px-4 py-3">
                        <b className="block">{t.title}</b>
                        <Link to={`/lessons/${t.lessonId}`} className="hit text-[13px] text-slate-500 hover:text-neon-600 hover:underline">
                          {t.lessonTitle}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <Link to={`/courses/${t.courseId}`} className="hit font-semibold text-neon-600 hover:underline">
                          {t.courseTitle}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.questionCount}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.passingScore}%</td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums">{t.attempts}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.students}</td>
                      <td className="px-4 py-3">
                        {t.avgScore === null ? (
                          <span className="text-slate-500">Нет попыток</span>
                        ) : (
                          <div className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-3">
                            <ScoreBar value={t.avgScore} passingScore={t.passingScore} ok={t.avgScore >= t.passingScore} label={`Средний результат: ${t.title}`} />
                            <b className="text-right tabular-nums">{t.avgScore}%</b>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[13px] text-slate-500">Тесты проходят студенты; здесь показана только статистика.</p>
        </>
      )}
    </div>
  );
}

/** Страница «Тесты»: у студента — каталог, попытки и прохождение (?quiz=<id>), у преподавателя и администратора — статистика. */
export default function Tests() {
  const role = storedRole();
  if (role === "TEACHER" || role === "ADMIN") return <StaffTests isAdmin={role === "ADMIN"} />;
  return <StudentTests />;
}
