import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter } from "react-router-dom";
import Tests from "../pages/Tests";
import { api, getUser } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getUser: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));

// Полосы «вырастают» по таймеру — в тестах подставляем сразу итоговую ширину.
vi.mock("../hooks/useMotion", () => ({
  useGrowWidth: (target: number) => `${target}%`,
}));

const apiMock = vi.mocked(api);
const userMock = vi.mocked(getUser);

type Handler = unknown | Error | ((init?: RequestInit) => unknown);

/** Ответы по ключу «МЕТОД путь»; неожиданный запрос — ошибка, чтобы тест не прошёл молча. */
function serve(routes: Record<string, Handler>) {
  apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
    // Параметры запроса (например, ?limit=200) в ключ не входят.
    const key = `${init?.method ?? "GET"} ${path.split("?")[0]}`;
    if (!(key in routes)) throw new Error(`неожиданный запрос: ${key}`);
    const handler = routes[key];
    if (handler instanceof Error) throw handler;
    return (typeof handler === "function" ? (handler as (i?: RequestInit) => unknown)(init) : handler) as never;
  });
}

const item = (over: Record<string, unknown> = {}) => ({
  id: "q1",
  title: "Проверка: HTML",
  lessonId: "l1",
  lessonTitle: "Семантика",
  courseId: "c1",
  courseTitle: "Основы веб-разработки",
  questionCount: 4,
  passingScore: 70,
  attempts: 3,
  bestScore: 85,
  passed: true,
  lastAttemptAt: "2026-10-14T09:30:00.000Z",
  avgScore: 60,
  students: 1,
  ...over,
});

const catalog = [
  item(),
  item({ id: "q2", title: "Проверка: CSS", lessonId: "l2", lessonTitle: "Каскад", attempts: 1, bestScore: 40, passed: false }),
  item({
    id: "q3",
    title: "Проверка: Типографика",
    lessonId: "l3",
    lessonTitle: "Шрифты",
    courseId: "c2",
    courseTitle: "Дизайн интерфейсов",
    questionCount: 6,
    attempts: 0,
    bestScore: null,
    passed: false,
    lastAttemptAt: null,
    avgScore: null,
    students: 0,
  }),
];

const attempt = (over: Record<string, unknown> = {}) => ({
  id: "a1",
  quizId: "q1",
  quizTitle: "Проверка: HTML",
  lessonId: "l1",
  lessonTitle: "Семантика",
  courseId: "c1",
  courseTitle: "Основы веб-разработки",
  passingScore: 70,
  score: 85,
  passed: true,
  submittedAt: "2026-10-14T09:30:00.000Z",
  ...over,
});

const attempts = [
  attempt(),
  attempt({ id: "a2", quizId: "q2", quizTitle: "Проверка: CSS", score: 40, passed: false, submittedAt: "2026-10-13T08:00:00.000Z" }),
];

const detail = {
  id: "q1",
  title: "Проверка: HTML",
  passingScore: 70,
  lessonId: "l1",
  lessonTitle: "Семантика",
  courseId: "c1",
  courseTitle: "Основы веб-разработки",
  questions: [
    {
      id: "s1",
      type: "SINGLE_CHOICE",
      prompt: "Какой тег описывает основной контент?",
      payload: {
        options: [
          { id: "a", text: "<main>" },
          { id: "b", text: "<div>" },
        ],
      },
    },
    { id: "o1", type: "OPEN_ANSWER", prompt: "Аббревиатура стандарта доступности?", payload: {} },
  ],
};

const submitResult = {
  percentage: 86,
  passed: true,
  passingScore: 70,
  totalEarnedPoints: 6,
  maxPossiblePoints: 7,
  submissionId: "sub1",
  detailedResults: [
    { questionId: "s1", isCorrect: true, points: 4 },
    { questionId: "o1", isCorrect: false, points: 0 },
  ],
};

const dateText = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function renderPage(entry = "/tests") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Tests />
    </MemoryRouter>
  );
}

const card = (title: string) => screen.getByRole("article", { name: `Тест «${title}»` });

beforeEach(() => {
  apiMock.mockReset();
  userMock.mockReset();
  userMock.mockReturnValue({ role: "STUDENT" } as never);
});

describe("Тесты: студент", () => {
  it("рисует карточки каталога с попытками, лучшим результатом и метками", async () => {
    serve({ "GET /me/quizzes": catalog, "GET /me/quiz-attempts": attempts });
    renderPage();

    expect(await screen.findByRole("heading", { level: 2, name: "Проверка: HTML" })).toBeInTheDocument();

    const passed = card("Проверка: HTML");
    expect(within(passed).getByText("Сдан")).toBeInTheDocument();
    expect(within(passed).getByRole("link", { name: "Основы веб-разработки" })).toHaveAttribute("href", "/courses/c1");
    expect(within(passed).getByRole("link", { name: "Семантика" })).toHaveAttribute("href", "/lessons/l1");
    expect(within(passed).getByText("4")).toBeInTheDocument(); // вопросов
    expect(within(passed).getByText("70%")).toBeInTheDocument(); // проходной балл
    expect(within(passed).getByText("3")).toBeInTheDocument(); // попыток
    expect(within(passed).getByText("85%")).toBeInTheDocument();
    const bar = within(passed).getByRole("progressbar", { name: "Лучший результат: Проверка: HTML" });
    expect(bar).toHaveAttribute("aria-valuenow", "85");
    expect(bar).toHaveAttribute("aria-valuetext", "85%, не ниже проходного балла 70%");
    expect(within(passed).getByText(`Последняя попытка: ${dateText("2026-10-14T09:30:00.000Z")}`)).toBeInTheDocument();
    expect(within(passed).getByRole("button", { name: "Пройти снова: Проверка: HTML" })).toBeEnabled();

    const failed = card("Проверка: CSS");
    expect(within(failed).getByText("Не сдан")).toBeInTheDocument();
    expect(within(failed).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    expect(within(failed).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "40%, ниже проходного балла 70%");
    expect(within(failed).getByRole("button", { name: "Пройти снова: Проверка: CSS" })).toBeInTheDocument();

    const fresh = card("Проверка: Типографика");
    expect(within(fresh).getByText("Не начат")).toBeInTheDocument();
    expect(within(fresh).getByText("—")).toBeInTheDocument();
    // попыток не было: пустая полоса не читается скринридером как «0%»
    expect(within(fresh).queryByRole("progressbar")).not.toBeInTheDocument();
    expect(within(fresh).getByRole("button", { name: "Начать: Проверка: Типографика" })).toBeEnabled();

    // сводка над каталогом
    expect(screen.getByText("1 из 3")).toBeInTheDocument();
    expect(screen.getByText("63%")).toBeInTheDocument();
  });

  it("блок «Попытки»: дата, тест и результат в процентах", async () => {
    serve({ "GET /me/quizzes": catalog, "GET /me/quiz-attempts": attempts });
    renderPage();

    const block = await screen.findByRole("region", { name: "Попытки" });
    const rows = within(block).getAllByRole("row");
    expect(rows).toHaveLength(3); // шапка + две попытки
    // широкая таблица прокручивается внутри карточки, и до неё можно дойти Tab-ом
    expect(within(block).getByRole("region", { name: /прокручивается/ })).toHaveAttribute("tabindex", "0");

    expect(within(rows[1]).getByText(dateText("2026-10-14T09:30:00.000Z"))).toBeInTheDocument();
    expect(within(rows[1]).getByText("Проверка: HTML")).toBeInTheDocument();
    expect(within(rows[1]).getByText("85%")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Сдан")).toBeInTheDocument();

    expect(within(rows[2]).getByText("Проверка: CSS")).toBeInTheDocument();
    expect(within(rows[2]).getByText("40%")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Не сдан")).toBeInTheDocument();
  });

  it("длинная история показывается по 10 строк и разворачивается кнопкой", async () => {
    const many = Array.from({ length: 12 }, (_, i) => attempt({ id: `m${i}`, score: i }));
    serve({ "GET /me/quizzes": catalog, "GET /me/quiz-attempts": many });
    renderPage();

    const block = await screen.findByRole("region", { name: "Попытки" });
    expect(within(block).getAllByRole("row")).toHaveLength(11);

    await userEvent.click(within(block).getByRole("button", { name: "Показать все попытки" }));
    expect(within(block).getAllByRole("row")).toHaveLength(13);
    expect(within(block).getByRole("button", { name: "Свернуть список попыток" })).toBeInTheDocument();
  });

  it("пустое состояние: нет тестов и нет попыток", async () => {
    serve({ "GET /me/quizzes": [], "GET /me/quiz-attempts": [] });
    renderPage();

    expect(await screen.findByText("Тестов пока нет")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Каталог курсов" })).toHaveAttribute("href", "/courses");
    expect(screen.getByText(/Попыток пока нет/)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("ошибка загрузки каталога показывает сообщение и повторяет запрос по кнопке", async () => {
    let failing = true;
    apiMock.mockImplementation(async (path: string) => {
      if (path === "/me/quizzes") {
        if (failing) throw new Error("Сервер недоступен");
        return catalog as never;
      }
      return attempts as never;
    });
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Не удалось загрузить тесты")).toBeInTheDocument();
    expect(within(alert).getByText("Сервер недоступен")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();

    failing = false;
    await userEvent.click(screen.getByRole("button", { name: "Повторить загрузку" }));

    expect(await screen.findByRole("heading", { name: "Проверка: HTML" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ошибка истории попыток не прячет каталог", async () => {
    serve({ "GET /me/quizzes": catalog, "GET /me/quiz-attempts": new Error("нет связи") });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Проверка: HTML" })).toBeInTheDocument();
    const block = screen.getByRole("region", { name: "Попытки" });
    expect(await within(block).findByRole("alert")).toHaveTextContent("Не удалось загрузить историю попыток: нет связи");
    expect(within(block).getByRole("button", { name: "Повторить загрузку попыток" })).toBeInTheDocument();
  });

  it("фильтр по курсу оставляет только его тесты и попытки", async () => {
    serve({ "GET /me/quizzes": catalog, "GET /me/quiz-attempts": attempts });
    renderPage();
    await screen.findByRole("heading", { name: "Проверка: HTML" });

    await userEvent.selectOptions(screen.getByLabelText("Фильтр по курсу"), "c2");

    expect(screen.getByRole("heading", { name: "Проверка: Типографика" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Проверка: HTML" })).not.toBeInTheDocument();
    expect(screen.getByText(/Попыток пока нет/)).toBeInTheDocument();

    // сводка над каталогом считается по выбранному курсу: один тест, ни одного сданного, результата ещё нет
    expect(screen.getByText("Всего тестов", { selector: "small" }).nextElementSibling).toHaveTextContent("1");
    expect(screen.getByText("Сдано", { selector: "small" }).nextElementSibling).toHaveTextContent("0 из 1");
    expect(screen.getByText("Средний лучший результат", { selector: "small" }).nextElementSibling).toHaveTextContent("—");

    await userEvent.selectOptions(screen.getByLabelText("Фильтр по курсу"), "c1");
    expect(screen.getByText("Всего тестов", { selector: "small" }).nextElementSibling).toHaveTextContent("2");
    expect(screen.getByText("Сдано", { selector: "small" }).nextElementSibling).toHaveTextContent("1 из 2");
    expect(screen.getByText("Средний лучший результат", { selector: "small" }).nextElementSibling).toHaveTextContent("63%");
  });

  it("тест без вопросов нельзя начать", async () => {
    serve({ "GET /me/quizzes": [item({ questionCount: 0, attempts: 0, bestScore: null, passed: false, lastAttemptAt: null })], "GET /me/quiz-attempts": [] });
    renderPage();

    const c = await screen.findByRole("article", { name: "Тест «Проверка: HTML»" });
    expect(within(c).getByRole("button", { name: "Начать: Проверка: HTML" })).toBeDisabled();
    expect(within(c).getByText("В тесте пока нет вопросов")).toBeInTheDocument();
  });
});

describe("Тесты: прохождение", () => {
  it("попытка, не побившая лучший результат: XP не добавлен, объяснение вместо «+N XP», счётчик не появляется", async () => {
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": { ...submitResult, rewardXp: 0 },
    });
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Пройти снова: Проверка: HTML" }));
    await userEvent.click(await screen.findByRole("radio", { name: "<main>" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Ответ на вопрос/ }), "WCAG");
    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));

    expect(await screen.findByText(/XP не добавлено: за тест засчитывается лучшая попытка/)).toBeInTheDocument();
    expect(screen.queryByText(/За попытку: \+/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Ваш XP/)).not.toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalledWith("/rating/me");
  });

  it("награда за попытку: строка «+N XP» и счётчик XP из рейтинга; без награды счётчика нет", async () => {
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": { ...submitResult, rewardXp: 24 },
      "GET /rating/me": { xp: { total: 347 } },
    });
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Пройти снова: Проверка: HTML" }));
    await userEvent.click(await screen.findByRole("radio", { name: "<main>" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Ответ на вопрос/ }), "WCAG");
    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));

    expect(await screen.findByText(/За попытку: \+24 XP\./)).toBeInTheDocument();
    // сервер уже учёл попытку: счётчик показывает итог из рейтинга
    expect(await screen.findByLabelText("Ваш XP: 347")).toBeInTheDocument();
  });

  it("«Пройти снова» открывает тест, ответы уходят на сервер, показывается результат", async () => {
    const submit = vi.fn(() => submitResult);
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": submit,
    });
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Пройти снова: Проверка: HTML" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Проверка: HTML" })).toBeInTheDocument();
    expect(screen.getByText(/Какой тег описывает основной контент\?/)).toBeInTheDocument();
    expect(screen.getByText(/2 вопроса/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "<main>" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Ответ на вопрос/ }), "WCAG");
    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));

    expect(await screen.findByText("Результат: 86%")).toBeInTheDocument();
    expect(screen.getByText("Сдан")).toBeInTheDocument();
    expect(screen.getByText("Баллов: 6 из 7. Проходной балл — 70%.")).toBeInTheDocument();
    const answers = screen.getAllByRole("listitem");
    expect(answers).toHaveLength(2);
    expect(within(answers[0]).getByText("Верно")).toBeInTheDocument();
    expect(within(answers[0]).getByText("+4")).toBeInTheDocument();
    expect(within(answers[1]).getByText("Ошибка")).toBeInTheDocument();
    expect(within(answers[1]).getByText("+0")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Результат попытки" })).toHaveAttribute(
      "aria-valuetext",
      "86%, не ниже проходного балла 70%"
    );

    expect(submit).toHaveBeenCalledTimes(1);
    const calls = apiMock.mock.calls.filter(([path]) => path === "/quizzes/q1/submit");
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      answers: {
        s1: { questionId: "s1", selectedOptionIds: ["a"] },
        o1: { questionId: "o1", textAnswer: "WCAG" },
      },
    });

    // после сдачи каталог и попытки перечитываются
    const catalogCalls = apiMock.mock.calls.filter(([path]) => path === "/me/quizzes");
    expect(catalogCalls.length).toBeGreaterThanOrEqual(2);

    await userEvent.click(screen.getByRole("button", { name: "К списку тестов" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Тесты" })).toBeInTheDocument();
  });

  it("двойной клик по отправке шлёт ответы один раз", async () => {
    let release: (v: unknown) => void = () => {};
    const pending = new Promise((resolve) => (release = resolve));
    const submit = vi.fn(() => pending);
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": submit,
    });
    renderPage("/tests?quiz=q1");

    const send = await screen.findByRole("button", { name: "Завершить тест и отправить результаты" });
    await userEvent.dblClick(send);
    expect(submit).toHaveBeenCalledTimes(1);
    // кнопка QuizRunner не блокируется, поэтому страница сама показывает, что ответы уходят
    expect(screen.getByRole("status")).toHaveTextContent("Отправляем ответы…");

    release(submitResult);
    expect(await screen.findByText("Результат: 86%")).toBeInTheDocument();
    expect(screen.queryByText("Отправляем ответы…")).not.toBeInTheDocument();
  });

  it("запоздавший ответ по одному тесту не появляется на экране другого", async () => {
    let release: (v: unknown) => void = () => {};
    const pending = new Promise((resolve) => (release = resolve));
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "GET /me/quizzes/q2": { ...detail, id: "q2", title: "Проверка: CSS", questions: [detail.questions[0]] },
      "POST /quizzes/q1/submit": () => pending,
    });
    render(
      <MemoryRouter initialEntries={["/tests?quiz=q1"]}>
        <Link to="/tests?quiz=q2">к другому тесту</Link>
        <Tests />
      </MemoryRouter>
    );

    await userEvent.click(await screen.findByRole("button", { name: "Завершить тест и отправить результаты" }));
    // не дожидаясь ответа, переходим к другому тесту (как при прыжке по истории браузера)
    await userEvent.click(screen.getByRole("link", { name: "к другому тесту" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Проверка: CSS" })).toBeInTheDocument();

    release(submitResult);
    // запоздавший ответ успевает дойти: каталог после сдачи перечитывается
    await waitFor(() => expect(apiMock.mock.calls.filter(([path]) => path === "/me/quizzes").length).toBeGreaterThanOrEqual(2));
    expect(screen.queryByText("Результат: 86%")).not.toBeInTheDocument();
    // и новый тест не заблокирован «чужим» запросом
    expect(screen.queryByText("Отправляем ответы…")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Завершить тест и отправить результаты" })).toBeEnabled();
  });

  it("ошибка отправки показывает сообщение, ответы остаются, повтор проходит", async () => {
    let calls = 0;
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": () => {
        calls++;
        if (calls === 1) throw new Error("Сервер недоступен");
        return submitResult;
      },
    });
    renderPage("/tests?quiz=q1");

    await userEvent.click(await screen.findByRole("radio", { name: "<main>" }));
    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Не удалось отправить ответы: Сервер недоступен");
    expect(alert).toHaveTextContent("Ваши ответы сохранены на странице — попробуйте ещё раз.");
    expect(screen.getByRole("radio", { name: "<main>" })).toBeChecked();
    expect(screen.queryByText("Отправляем ответы…")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));
    expect(await screen.findByText("Результат: 86%")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("«Пройти снова» после результата возвращает чистую форму", async () => {
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": detail,
      "POST /quizzes/q1/submit": submitResult,
    });
    renderPage("/tests?quiz=q1");

    await userEvent.click(await screen.findByRole("radio", { name: "<main>" }));
    await userEvent.click(screen.getByRole("button", { name: "Завершить тест и отправить результаты" }));
    await screen.findByText("Результат: 86%");

    await userEvent.click(screen.getByRole("button", { name: "Пройти снова: Проверка: HTML" }));
    expect(screen.queryByText("Результат: 86%")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "<main>" })).not.toBeChecked();
  });

  it("недоступный тест: сообщение сервера и возврат к каталогу", async () => {
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q9": new Error("Тест доступен только записанным на курс"),
    });
    renderPage("/tests?quiz=q9");

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Не удалось открыть тест")).toBeInTheDocument();
    expect(within(alert).getByText("Тест доступен только записанным на курс")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Все тесты/ }));
    expect(await screen.findByRole("heading", { name: "Проверка: HTML" })).toBeInTheDocument();
  });

  it("тест без вопросов не показывает форму", async () => {
    serve({
      "GET /me/quizzes": catalog,
      "GET /me/quiz-attempts": attempts,
      "GET /me/quizzes/q1": { ...detail, questions: [] },
    });
    renderPage("/tests?quiz=q1");

    expect(await screen.findByText("В этом тесте пока нет вопросов")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Завершить тест и отправить результаты" })).not.toBeInTheDocument();
  });
});

describe("Тесты: преподаватель и администратор", () => {
  const staffCatalog = [
    item({ attempts: 7, students: 4, avgScore: 62, bestScore: 100, passed: null }),
    item({ id: "q2", title: "Проверка: CSS", lessonTitle: "Каскад", attempts: 0, students: 0, avgScore: null, bestScore: null, passed: null, lastAttemptAt: null }),
  ];

  it("показывает статистику без кнопок прохождения и не грузит личные попытки", async () => {
    userMock.mockReturnValue({ role: "TEACHER" } as never);
    serve({ "GET /me/quizzes": staffCatalog });
    renderPage();

    expect(await screen.findByText(/Тесты ваших курсов/)).toBeInTheDocument();

    const table = screen.getByRole("table", { name: "Статистика тестов" });
    expect(screen.getByRole("region", { name: /прокручивается/ })).toHaveAttribute("tabindex", "0");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);

    expect(within(rows[1]).getByText("Проверка: HTML")).toBeInTheDocument();
    // колонки: тест, курс, вопросов, проходной балл, попыток, студентов, средний результат
    const cells = within(rows[1]).getAllByRole("cell");
    expect(cells.map((c) => c.textContent)).toEqual([
      "Проверка: HTMLСемантика",
      "Основы веб-разработки",
      "4",
      "70%",
      "7",
      "4",
      "62%",
    ]);
    expect(within(rows[1]).getByText("62%")).toBeInTheDocument();
    expect(within(rows[1]).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "62");
    expect(within(rows[2]).getByText("Нет попыток")).toBeInTheDocument();

    expect(screen.queryByRole("button", { name: /Начать|Пройти/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Попытки" })).not.toBeInTheDocument();
    expect(apiMock.mock.calls.some(([path]) => path.startsWith("/me/quiz-attempts"))).toBe(false);

    // сводка над таблицей: тестов, попыток, средний результат
    expect(screen.getByText("Тестов", { selector: "small" }).nextElementSibling).toHaveTextContent("2");
    expect(screen.getByText("Попыток", { selector: "small" }).nextElementSibling).toHaveTextContent("7");
    expect(screen.getByText("Средний результат", { selector: "small" }).nextElementSibling).toHaveTextContent("62%");
  });

  it("администратор видит подпись «Все тесты платформы»", async () => {
    userMock.mockReturnValue({ role: "ADMIN" } as never);
    serve({ "GET /me/quizzes": staffCatalog });
    renderPage();

    expect(await screen.findByText(/Все тесты платформы/)).toBeInTheDocument();
  });

  it("пустое состояние и ошибка", async () => {
    userMock.mockReturnValue({ role: "TEACHER" } as never);
    serve({ "GET /me/quizzes": [] });
    const first = renderPage();
    expect(await screen.findByText("Тестов пока нет")).toBeInTheDocument();
    first.unmount();

    serve({ "GET /me/quizzes": new Error("Недостаточно прав") });
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Не удалось загрузить тесты")).toBeInTheDocument();
    expect(within(alert).getByText("Недостаточно прав")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("table")).not.toBeInTheDocument());
  });
});
