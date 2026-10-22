import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Practice, { contrastRatio } from "../pages/Practice";
import { api } from "../api";

vi.mock("../api", () => ({ api: vi.fn(), getToken: () => "token", API: "/v1" }));

const apiMock = vi.mocked(api);

type Task = { code: string; title: string; hint: string | null; rewardXp: number; completed: boolean; completedAt: string | null };
const task = (code: string, title: string, hint: string, completed = false): Task => ({ code, title, hint, rewardXp: 25, completed, completedAt: completed ? "2026-10-18T10:00:00.000Z" : null });

/** Заглушка проверки сервера (LabAnswers в бэкенде): верные ответы знает только она, страница их не хранит. */
function fakeVerdict(code: string, answer: unknown): { correct: boolean; message: string } {
  if (code === "pz") {
    const ok = JSON.stringify(answer) === "[0,1,2,3]";
    return { correct: ok, message: ok ? "Верно: определение, тело и вызов в нужном порядке." : "Порядок неверный. Функцию сначала определяют, потом вызывают." };
  }
  if (code === "bg") {
    return answer === 4
      ? { correct: true, message: "Верно: return внутри цикла завершает функцию после первого элемента." }
      : { correct: false, message: `Строка ${Number(answer) + 1} в порядке. Посмотрите, что происходит внутри цикла.` };
  }
  if (code === "ct") {
    const ok = Number(answer) <= 40;
    return { correct: ok, message: ok ? "Верно: контраст 9.0:1 проходит уровень AA." : "Контраст 1.5:1 ниже 4,5:1. Сделайте текст темнее или светлее." };
  }
  const [[id, brackets]] = Object.entries(answer as Record<string, string>);
  const ok = ({ list: "[]", dict: "{}", tuple: "()" } as Record<string, string>)[id] === brackets;
  return { correct: ok, message: ok ? `${id} — ${brackets}. Дальше.` : `${id} — не ${brackets}. Попробуйте ещё раз.` };
}

let tasks: Task[];
let posts: string[];
let answers: Record<string, unknown>; // ответы, с которыми задания отправлены на отметку
let checks: string[]; // коды заданий, по которым спрашивали сервер
let failPost: string | null;
let failGet: string | null;

beforeEach(() => {
  tasks = [
    task("pz", "Соберите функцию в правильном порядке", "def, тело, затем вызов"),
    task("bg", "Найдите строку с ошибкой", "return внутри цикла"),
    task("ct", "Подберите контраст не ниже 4,5", "Уровень AA по WCAG"),
    task("mm", "Найдите пары «структура — скобки»", "list, dict, tuple"),
  ];
  posts = [];
  answers = {};
  checks = [];
  failPost = null;
  failGet = null;
  apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
    if (path === "/lab/tasks") {
      if (failGet) throw new Error(failGet);
      return tasks as never;
    }
    const c = path.match(/^\/lab\/tasks\/([^/]+)\/check$/);
    if (c && options.method === "POST") {
      checks.push(c[1]);
      return fakeVerdict(c[1], JSON.parse(String(options.body)).answer) as never;
    }
    const m = path.match(/^\/lab\/tasks\/([^/]+)\/complete$/);
    if (m && options.method === "POST") {
      posts.push(m[1]);
      answers[m[1]] = JSON.parse(String(options.body)).answer;
      if (failPost) throw new Error(failPost);
      return { ok: true, alreadyDone: false, rewardXp: 25 } as never;
    }
    throw new Error(`неожиданный запрос ${path}`);
  });
});

afterEach(() => apiMock.mockReset());

const card = (title: string) => screen.getByRole("region", { name: title });

describe("контраст WCAG", () => {
  it("чёрный на белом — 21:1, одинаковые цвета — 1:1, порядок аргументов не важен", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrastRatio("#7b8cff", "#7b8cff")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThan(4.5); // классический минимальный серый уровня AA
  });
});

describe("Практика: страница", () => {
  it("показывает четыре задания, прогресс и отметку выполненных", async () => {
    tasks[1].completed = true;
    render(<Practice />);
    expect(await screen.findByText("Выполнено: 1 из 4")).toBeInTheDocument();
    expect(screen.getByText(/Получено: 25 XP/)).toBeInTheDocument();
    expect(within(card("Найдите строку с ошибкой")).getByText("Выполнено")).toBeInTheDocument();
    expect(within(card("Соберите функцию в правильном порядке")).getByText("+25 XP")).toBeInTheDocument();
    // выполненное задание заблокировано
    for (const b of within(card("Найдите строку с ошибкой")).getAllByRole("button")) expect(b).toBeDisabled();
  });

  it("ошибка загрузки выводится с кнопкой «Повторить»", async () => {
    failGet = "Сервис недоступен";
    const u = userEvent.setup();
    render(<Practice />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Сервис недоступен");
    failGet = null;
    await u.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByText("Выполнено: 0 из 4")).toBeInTheDocument();
  });

  it("неизвестное задание из будущих обновлений не ломает страницу", async () => {
    tasks.push(task("zz", "Новое задание", "скоро"));
    render(<Practice />);
    expect(await screen.findByText("Это задание появится в ближайшем обновлении.")).toBeInTheDocument();
  });

  it("сбой отправки решения объясняется пользователю", async () => {
    failPost = "Сервер недоступен";
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    await u.click(within(card("Найдите строку с ошибкой")).getByRole("button", { name: /Строка 5/ }));
    await waitFor(() => expect(screen.getAllByRole("alert").some((a) => a.textContent?.includes("отметить его не удалось: Сервер недоступен"))).toBe(true));
    expect(screen.getByText("Выполнено: 0 из 4")).toBeInTheDocument();
  });
});

describe("Практика: счётчик XP", () => {
  it("после засчитанного решения счётчик получает отметку роста; неверный ответ его не трогает", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = card("Найдите строку с ошибкой");
    const chip = () => screen.getByText(/Получено: \d+ XP/);

    await u.click(within(c).getByRole("button", { name: /Строка 2/ }));
    expect(await within(c).findByRole("alert")).toHaveTextContent("Строка 2 в порядке");
    expect(chip()).not.toHaveClass("xp-bump");

    await u.click(within(c).getByRole("button", { name: /Строка 5/ }));
    await waitFor(() => expect(chip()).toHaveClass("xp-bump"));
    expect(chip()).toHaveTextContent("Получено: 25 XP");
  });
});

describe("Практика: порядок строк (pz)", () => {
  const pick = async (u: ReturnType<typeof userEvent.setup>, texts: string[]) => {
    const c = card("Соберите функцию в правильном порядке");
    for (const t of texts) await u.click(within(c).getByRole("button", { name: t }));
    return c;
  };

  it("верный порядок засчитывается: сообщение и отправка на сервер", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = await pick(u, ["def greet(name):", 'message = "Привет, " + name', "return message", 'print(greet("Аня"))']);

    await u.click(within(c).getByRole("button", { name: "Проверить" }));

    expect(await within(c).findByText(/Верно: определение, тело и вызов/)).toBeInTheDocument();
    await waitFor(() => expect(posts).toEqual(["pz"]));
    expect(answers.pz).toEqual([0, 1, 2, 3]); // на отметку уходит сам ответ, сервер проверит его ещё раз
    expect(await screen.findByText("Задание засчитано: +25 XP.")).toBeInTheDocument();
    expect(await screen.findByText("Выполнено: 1 из 4")).toBeInTheDocument();
  });

  it("неверный порядок сбрасывается и на сервер не уходит; «Проверить» ждёт все строки", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = card("Соберите функцию в правильном порядке");
    expect(within(c).getByRole("button", { name: "Проверить" })).toBeDisabled();

    await pick(u, ['print(greet("Аня"))', "return message", 'message = "Привет, " + name', "def greet(name):"]);
    await u.click(within(c).getByRole("button", { name: "Проверить" }));

    expect(await within(c).findByRole("alert")).toHaveTextContent("Порядок неверный");
    expect(within(c).getByRole("list", { name: "Ваш порядок" }).children).toHaveLength(0);
    expect(posts).toEqual([]);
  });

  it("«Сбросить» возвращает строки", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = await pick(u, ["def greet(name):"]);
    expect(within(c).getByRole("list", { name: "Ваш порядок" }).children).toHaveLength(1);
    await u.click(within(c).getByRole("button", { name: /Сбросить/ }));
    expect(within(c).getByRole("list", { name: "Ваш порядок" }).children).toHaveLength(0);
  });
});

describe("Практика: строка с ошибкой (bg)", () => {
  it("неверная строка подсказывает, верная засчитывается", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = card("Найдите строку с ошибкой");

    await u.click(within(c).getByRole("button", { name: /Строка 2/ }));
    expect(await within(c).findByRole("alert")).toHaveTextContent("Строка 2 в порядке");
    expect(posts).toEqual([]);

    await u.click(within(c).getByRole("button", { name: /Строка 5/ }));
    expect(await within(c).findByText(/return внутри цикла завершает функцию/)).toBeInTheDocument();
    await waitFor(() => expect(posts).toEqual(["bg"]));
    // после решения кнопки заблокированы: повторный клик не шлёт второй запрос
    for (const b of within(c).getAllByRole("button")) expect(b).toBeDisabled();
  });
});

describe("Практика: контраст (ct)", () => {
  it("светлый текст на светлом фоне не проходит, тёмный проходит", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = card("Подберите контраст не ниже 4,5");
    expect(within(c).getByText("ниже AA")).toBeInTheDocument();

    await u.click(within(c).getByRole("button", { name: "Проверить" }));
    expect(await within(c).findByRole("alert")).toHaveTextContent("ниже 4,5:1");
    expect(posts).toEqual([]);

    fireEvent.change(within(c).getByLabelText("Яркость текста"), { target: { value: "10" } });
    expect(within(c).getByText("AA пройден")).toBeInTheDocument();
    await u.click(within(c).getByRole("button", { name: "Проверить" }));
    expect(await within(c).findByText(/проходит уровень AA/)).toBeInTheDocument();
    await waitFor(() => expect(posts).toEqual(["ct"]));
  });
});

describe("Практика: пары (mm)", () => {
  it("ошибочная пара сбрасывает выбор; три верные пары засчитываются", async () => {
    const u = userEvent.setup();
    render(<Practice />);
    await screen.findByText("Выполнено: 0 из 4");
    const c = card("Найдите пары «структура — скобки»");
    const left = within(within(c).getByRole("group", { name: "Структуры" }));
    const right = within(within(c).getByRole("group", { name: "Скобки" }));

    await u.click(right.getByRole("button", { name: "[]" }));
    expect(await within(c).findByRole("alert")).toHaveTextContent("Сначала выберите структуру слева");

    await u.click(left.getByRole("button", { name: "dict" }));
    await u.click(right.getByRole("button", { name: "[]" }));
    expect(await within(c).findByRole("alert")).toHaveTextContent("dict — не []");
    expect(left.getByRole("button", { name: "dict" })).toHaveAttribute("aria-pressed", "false");

    for (const [l, r] of [["list", "[]"], ["dict", "{}"], ["tuple", "()"]] as const) {
      await u.click(left.getByRole("button", { name: l }));
      await u.click(right.getByRole("button", { name: r }));
    }

    expect(await within(c).findByText("Верно: все пары найдены.")).toBeInTheDocument();
    await waitFor(() => expect(posts).toEqual(["mm"]));
    expect(answers.mm).toEqual({ list: "[]", dict: "{}", tuple: "()" });
    expect(checks.filter((x) => x === "mm")).toHaveLength(4); // три верные пары и одна ошибочная; «Сначала выберите структуру» до сервера не доходит
  });
});
