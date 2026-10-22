import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Rating from "../pages/Rating";
import { api, getUser } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getUser: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));

const apiMock = vi.mocked(api);
const getUserMock = vi.mocked(getUser);

type Row = { userId: string; name: string; xp: number; levelName: string; isMe: boolean; rank: number };
type Board = { rows: Row[]; myRank: number };

const rows: Row[] = [
  { userId: "u1", name: "Анна", xp: 400, levelName: "Практик", isMe: false, rank: 1 },
  { userId: "u2", name: "Борис", xp: 200, levelName: "Ученик", isMe: false, rank: 2 },
  { userId: "u3", name: "Лиса", xp: 100, levelName: "Ученик", isMe: true, rank: 3 },
  { userId: "u4", name: "Дарья", xp: 40, levelName: "Ученик", isMe: false, rank: 4 },
  { userId: "u5", name: "Егор", xp: 0, levelName: "Новичок", isMe: false, rank: 5 },
];

const summary = {
  xp: { lessons: 50, quizzes: 40, lab: 0, events: 10, total: 100, level: 1, levelName: "Ученик", nextLevelXp: 160, toNextLevel: 60 },
  streak: 3,
  week: [false, false, true, false, true, true, true],
  achievements: [
    { code: "first_lesson", title: "Первый урок", description: "Пройден 1 урок", unlocked: true },
    { code: "lab_master", title: "Мастер практики", description: "Все задания практики", unlocked: false },
  ],
  myRank: 3,
  totalStudents: 5,
  top: rows.slice(0, 3),
  levelProgressPercent: 63,
};

type Summary = typeof summary;

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

type ServerOpts = {
  board?: Board;
  summary?: Summary;
  savedNick?: string;
  patchError?: string;
  /** Сколько первых запросов /rating/me завершатся ошибкой. */
  summaryFailTimes?: number;
  prefsError?: boolean;
};

/** Подменяет сервер: рейтинг, сводка, настройки; PATCH возвращает то, что прислали. */
function mockServer(opts: ServerOpts = {}) {
  const board = opts.board ?? { rows, myRank: 3 };
  let summaryCalls = 0;
  apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
    if (path === "/rating") return board as never;
    if (path === "/rating/me") {
      summaryCalls += 1;
      if (summaryCalls <= (opts.summaryFailTimes ?? 0)) throw new Error("нет сводки");
      return (opts.summary ?? summary) as never;
    }
    if (path === "/me/preferences") {
      if (init?.method === "PATCH") {
        if (opts.patchError) throw new Error(opts.patchError);
        return { nick: JSON.parse(String(init.body)).nick } as never;
      }
      if (opts.prefsError) throw new Error("настройки недоступны");
      return { nick: opts.savedNick ?? "Лиса" } as never;
    }
    throw new Error(`unexpected ${path}`);
  });
}

const patches = () => apiMock.mock.calls.filter(([, init]) => init?.method === "PATCH");

const NICK_FIELD = "Ник (до 20 символов)";

function manyRows(count: number, meIndex: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({
    userId: `s${i + 1}`,
    name: `Студент ${i + 1}`,
    xp: 1000 - i * 10,
    levelName: "Ученик",
    isMe: i === meIndex,
    rank: i + 1,
  }));
}

beforeEach(() => {
  apiMock.mockReset();
  getUserMock.mockReset();
  getUserMock.mockReturnValue({ role: "STUDENT", fullName: "Лиса Лисова" });
});

describe("Rating: пьедестал и таблица", () => {
  it("рисует пьедестал из трёх лидеров по порядку мест", async () => {
    // «Уменьшение движения»: число XP сразу на месте, тест не зависит от скорости отсчёта (~1 с) и загрузки машины.
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      await podiumByPlaces();
    } finally {
      window.matchMedia = original;
    }
  });

  async function podiumByPlaces() {
    mockServer();
    render(<Rating />);

    const podium = await screen.findByRole("list", { name: /Пьедестал/ });
    const items = within(podium).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items.map((li) => li.getAttribute("data-place"))).toEqual(["1", "2", "3"]);
    expect(within(items[0]).getByText("Анна")).toBeInTheDocument();
    expect(await within(items[0]).findByText("400 XP")).toBeInTheDocument();
    expect(within(items[1]).getByText("Борис")).toBeInTheDocument();
    expect(within(items[2]).getByText("Лиса")).toBeInTheDocument();
    // третье место — это мы: у лидера пометки «(вы)» нет
    expect(within(items[2]).getByText("(вы)")).toBeInTheDocument();
    expect(within(items[0]).queryByText("(вы)")).not.toBeInTheDocument();
  }

  it("первое место — по центру и выше остальных, цвета: лимонный, кобальтовый, розовый", async () => {
    mockServer();
    render(<Rating />);

    const podium = await screen.findByRole("list", { name: /Пьедестал/ });
    const [first, second, third] = within(podium).getAllByRole("listitem");
    // визуальный порядок задаётся через order-*: 2-е слева, 1-е в середине, 3-е справа
    expect(second).toHaveClass("order-1");
    expect(first).toHaveClass("order-2");
    expect(third).toHaveClass("order-3");

    const block = (li: HTMLElement) => li.querySelector<HTMLElement>("div.rounded-t-xl")!;
    expect(block(first)).toHaveClass("bg-lm", "h-28");
    expect(block(second)).toHaveClass("bg-neon-600", "h-20");
    expect(block(third)).toHaveClass("bg-pk", "h-14");
    // место передано и числом, а не только цветом
    expect(within(block(first)).getByText("1")).toBeInTheDocument();
    expect(within(block(third)).getByText("3")).toBeInTheDocument();
  });

  it("при двух студентах пьедестал показывает двоих, не падая", async () => {
    mockServer({ board: { rows: rows.slice(0, 2), myRank: 0 } });
    getUserMock.mockReturnValue({ role: "TEACHER", fullName: "Пётр" });
    render(<Rating />);

    const podium = await screen.findByRole("list", { name: /Пьедестал/ });
    expect(within(podium).getAllByRole("listitem")).toHaveLength(2);
  });

  it("таблица «Все студенты» содержит всех студентов с местом, уровнем и XP", async () => {
    mockServer();
    render(<Rating />);

    const table = await screen.findByRole("table");
    expect(screen.getByRole("heading", { name: "Все студенты" })).toBeInTheDocument();
    expect(screen.getByText("5 студентов")).toBeInTheDocument();

    const body = table.querySelectorAll("tbody tr");
    expect(body).toHaveLength(5);

    const first = within(body[0] as HTMLElement);
    expect(first.getByText("1")).toBeInTheDocument();
    expect(first.getByText("Анна")).toBeInTheDocument();
    expect(first.getByText("Практик")).toBeInTheDocument();
    expect(first.getByText("400")).toBeInTheDocument();

    const last = within(body[4] as HTMLElement);
    expect(last.getByText("Егор")).toBeInTheDocument();
    expect(last.getByText("Новичок")).toBeInTheDocument();
  });

  it("подсвечивает свою строку и помечает её «(вы)»", async () => {
    mockServer();
    render(<Rating />);

    const table = await screen.findByRole("table");
    const mine = table.querySelectorAll<HTMLElement>("tr[aria-current='true']");
    expect(mine).toHaveLength(1);
    expect(mine[0]).toHaveClass("bg-neon-50");
    expect(within(mine[0]).getByText("Лиса")).toBeInTheDocument();
    expect(within(mine[0]).getByText("(вы)")).toBeInTheDocument();

    // у чужих строк подсветки нет
    const other = within(table).getByText("Анна").closest("tr")!;
    expect(other).not.toHaveAttribute("aria-current");
    expect(other).not.toHaveClass("bg-neon-50");
  });

  it("длинный список сворачивается, своя строка остаётся видна, счётчик «ещё» не считает её", async () => {
    mockServer({ board: { rows: manyRows(30, 24), myRank: 25 } });
    const user = userEvent.setup();
    render(<Rating />);

    const table = await screen.findByRole("table");
    // 20 первых + многоточие + своя 25-я строка
    expect(table.querySelectorAll("tbody tr[aria-current='true']")).toHaveLength(1);
    expect(table.querySelector("tbody tr[aria-hidden='true']")).not.toBeNull();
    expect(within(table).queryByText("Студент 22")).not.toBeInTheDocument();

    // скрыто 9 строк (21–24 и 26–30 — всего 9; 25-я уже на экране)
    const more = screen.getByRole("button", { name: /Показать ещё/ });
    expect(more).toHaveTextContent("Показать ещё (9)");

    await user.click(more);
    expect(within(table).getByText("Студент 22")).toBeInTheDocument();
    expect(within(table).getByText("Студент 30")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Показать ещё/ })).not.toBeInTheDocument();
    // своя строка не задвоилась
    expect(table.querySelectorAll("tbody tr[aria-current='true']")).toHaveLength(1);
    expect(table.querySelector("tbody tr[aria-hidden='true']")).toBeNull();
  });

  it("если своя строка сразу следует за видимой частью, многоточия и кнопки нет", async () => {
    mockServer({ board: { rows: manyRows(21, 20), myRank: 21 } });
    render(<Rating />);

    const table = await screen.findByRole("table");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(21);
    expect(table.querySelector("tbody tr[aria-hidden='true']")).toBeNull();
    expect(within(table).getByText("Студент 21").closest("tr")).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("button", { name: /Показать ещё/ })).not.toBeInTheDocument();
  });

  it("очень длинное имя попадает в таблицу и пьедестал целиком, без обрезки", async () => {
    const long = "Константинопольский-Александровский Вячеслав";
    mockServer({ board: { rows: [{ ...rows[0], name: long }, ...rows.slice(1)], myRank: 3 } });
    render(<Rating />);

    const table = await screen.findByRole("table");
    const inTable = within(table).getByText(long);
    const inPodium = within(screen.getByRole("list", { name: /Пьедестал/ })).getByText(long);
    // имя переносится (overflow-wrap), а не режется многоточием
    for (const el of [inTable, inPodium]) {
      expect(el.className).not.toMatch(/truncate/);
    }
    expect(inTable.className).toMatch(/overflow-wrap:anywhere/);
    expect(inPodium.parentElement?.className).toMatch(/overflow-wrap:anywhere/);
  });
});

describe("Rating: личные блоки", () => {
  it("показывает карточку уровня: XP, место из N, серию дней и точки недели", async () => {
    mockServer();
    render(<Rating />);

    const card = (await screen.findByRole("heading", { name: "Ваш уровень" })).closest("section")!;
    const c = within(card);
    expect(c.getByText("Ученик")).toBeInTheDocument();
    expect(c.getByText("До следующего уровня: 60 XP")).toBeInTheDocument();
    expect(c.getByText("3 из 5")).toBeInTheDocument();
    expect(c.getByText("3 дня")).toBeInTheDocument();

    const week = c.getByRole("list", { name: /последние 7 дней/ });
    const dots = within(week).getAllByRole("listitem");
    expect(dots).toHaveLength(7);
    expect(dots.filter((d) => d.getAttribute("data-active") === "true")).toHaveLength(4);
    // смысл точек передан и текстом, не только цветом; последняя — сегодня
    expect(within(dots[6]).getByText(/сегодня, был активен/)).toBeInTheDocument();
    expect(within(dots[0]).getByText("не было активности")).toBeInTheDocument();

    // уровень 1: порог 40, следующий 160 → (100 − 40) / 120 = 50 % (а не 63 % сервера: те считаются от нуля)
    expect(c.getByRole("img", { name: "Прогресс до следующего уровня: 50%" })).toBeInTheDocument();
  });

  it("кольцо анимирует stroke-dashoffset до нужной доли окружности", async () => {
    mockServer();
    render(<Rating />);

    const ring = await screen.findByTestId("level-ring");
    const circumference = Number(ring.getAttribute("stroke-dasharray"));
    expect(circumference).toBeGreaterThan(0);
    await waitFor(() => {
      expect(Number(ring.getAttribute("stroke-dashoffset"))).toBeCloseTo(circumference * 0.5, 1);
    });
  });

  it("на максимальном уровне кольцо полное, подпись «МАКС», до следующего уровня не считается", async () => {
    const legend: Summary = {
      ...summary,
      xp: { lessons: 800, quizzes: 600, lab: 100, events: 0, total: 1500, level: 5, levelName: "Легенда", nextLevelXp: 1440, toNextLevel: 0 },
    };
    mockServer({ summary: legend });
    render(<Rating />);

    const card = (await screen.findByRole("heading", { name: "Ваш уровень" })).closest("section")!;
    const c = within(card);
    expect(c.getByRole("img", { name: "Достигнут максимальный уровень" })).toBeInTheDocument();
    expect(c.getByText("МАКС")).toBeInTheDocument();
    expect(c.getByText("Максимальный уровень")).toBeInTheDocument();
    expect(c.getByText("Легенда")).toBeInTheDocument();
    expect(c.queryByText(/До следующего уровня/)).not.toBeInTheDocument();
    const ring = screen.getByTestId("level-ring");
    await waitFor(() => expect(Number(ring.getAttribute("stroke-dashoffset"))).toBeCloseTo(0, 5));
  });

  it("не показывает «100%», пока до следующего уровня остаётся XP", async () => {
    // уровень 1: порог 40, следующий 160; 159 XP → 99,2 % → «99%»
    const almost: Summary = {
      ...summary,
      xp: { ...summary.xp, total: 159, toNextLevel: 1 },
    };
    mockServer({ summary: almost });
    render(<Rating />);

    expect(await screen.findByRole("img", { name: "Прогресс до следующего уровня: 99%" })).toBeInTheDocument();
  });

  it.each([
    [1, "1 день"],
    [2, "2 дня"],
    [5, "5 дней"],
    [11, "11 дней"],
    [21, "21 день"],
  ])("склоняет серию дней: %i → «%s»", async (streak, text) => {
    mockServer({ summary: { ...summary, streak } });
    render(<Rating />);

    const card = (await screen.findByRole("heading", { name: "Ваш уровень" })).closest("section")!;
    expect(within(card).getByText(text)).toBeInTheDocument();
  });

  it("если у студента нет места (myRank = 0), вместо него прочерк", async () => {
    mockServer({ summary: { ...summary, myRank: 0 } });
    render(<Rating />);

    const card = (await screen.findByRole("heading", { name: "Ваш уровень" })).closest("section")!;
    expect(within(card).getByText("—")).toBeInTheDocument();
  });

  it("разбивает XP по источникам и показывает достижения (закрытые — пунктиром и текстом)", async () => {
    mockServer();
    render(<Rating />);

    const sources = (await screen.findByRole("heading", { name: "Откуда XP" })).closest("section")!;
    const s = within(sources);
    expect(s.getByText("Уроки")).toBeInTheDocument();
    expect(s.getByText("Тесты")).toBeInTheDocument();
    expect(s.getByText("Практика")).toBeInTheDocument();
    expect(s.getByText("События")).toBeInTheDocument();
    expect(s.getByText("50 XP")).toBeInTheDocument();
    expect(s.getByText("0 XP")).toBeInTheDocument();
    // доли от общей суммы 100 XP: 50 / 40 / 0 / 10 %
    expect(s.getByText("· 50%")).toBeInTheDocument();
    expect(s.getByText("· 40%")).toBeInTheDocument();
    expect(s.getByText("· 10%")).toBeInTheDocument();

    const ach = screen.getByRole("heading", { name: "Достижения" }).closest("section")!;
    expect(within(ach).getByText("Получено 1 из 2")).toBeInTheDocument();
    const opened = within(ach).getByText("Первый урок").closest("li")!;
    const closed = within(ach).getByText("Мастер практики").closest("li")!;
    expect(opened).toHaveAttribute("data-unlocked", "true");
    expect(opened).not.toHaveClass("border-dashed");
    expect(within(opened).getByText("Получено")).toBeInTheDocument();
    expect(closed).toHaveAttribute("data-unlocked", "false");
    expect(closed).toHaveClass("border-dashed");
    // «закрыто» передано текстом (для скринридера), а не только цветом и рамкой
    expect(within(closed).getByText("Пока закрыто")).toBeInTheDocument();
  });

  it("без XP объясняет, с чего начать, и не делит на ноль", async () => {
    const zero: Summary = {
      ...summary,
      xp: { lessons: 0, quizzes: 0, lab: 0, events: 0, total: 0, level: 0, levelName: "Новичок", nextLevelXp: 40, toNextLevel: 40 },
      streak: 0,
    };
    mockServer({ summary: zero });
    render(<Rating />);

    const sources = (await screen.findByRole("heading", { name: "Откуда XP" })).closest("section")!;
    expect(within(sources).getByText(/Пока XP нет/)).toBeInTheDocument();
    expect(within(sources).queryByText(/NaN/)).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Прогресс до следующего уровня: 0%" })).toBeInTheDocument();
  });
});

describe("Rating: ник", () => {
  it("поле ограничено 20 символами и содержит сохранённый ник", async () => {
    mockServer({ savedNick: "Лиса" });
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    expect(input).toHaveAttribute("maxlength", "20");
    expect(input).toHaveValue("Лиса");
    // пока ник не менялся, кнопка недоступна
    expect(screen.getByRole("button", { name: "Сохранить ник" })).toBeDisabled();
  });

  it("сохраняет ник через PATCH /me/preferences и обновляет таблицу", async () => {
    mockServer();
    const user = userEvent.setup();
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    await user.clear(input);
    await user.type(input, "  Новый ник  ");
    await user.click(screen.getByRole("button", { name: "Сохранить ник" }));

    expect(await screen.findByText("Ник сохранён")).toBeInTheDocument();
    expect(patches()).toHaveLength(1);
    expect(patches()[0][0]).toBe("/me/preferences");
    expect(JSON.parse(String(patches()[0][1]?.body))).toEqual({ nick: "Новый ник" });
    expect(input).toHaveValue("Новый ник");
    // после сохранения кнопка снова неактивна: изменений нет
    expect(screen.getByRole("button", { name: "Сохранить ник" })).toBeDisabled();

    // после сохранения рейтинг запрашивается заново (имя в таблице поменяется)
    await waitFor(() => {
      expect(apiMock.mock.calls.filter(([p]) => p === "/rating").length).toBeGreaterThanOrEqual(2);
    });
  });

  it("пустое поле сбрасывает ник: уходит {nick: \"\"}, пользователь видит пояснение", async () => {
    mockServer({ savedNick: "Лиса" });
    const user = userEvent.setup();
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    await user.clear(input);
    await user.click(screen.getByRole("button", { name: "Сохранить ник" }));

    expect(await screen.findByText(/Ник сброшен/)).toBeInTheDocument();
    expect(JSON.parse(String(patches()[0][1]?.body))).toEqual({ nick: "" });
    expect(input).toHaveValue("");
  });

  it("показывает ошибку, если сервер не принял ник, и даёт попробовать снова", async () => {
    mockServer({ patchError: "Ник занят" });
    const user = userEvent.setup();
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    await user.clear(input);
    await user.type(input, "Занятый");
    await user.click(screen.getByRole("button", { name: "Сохранить ник" }));

    expect(await screen.findByText("Ник занят")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Ник занят");
    expect(screen.queryByText("Ник сохранён")).not.toBeInTheDocument();
    // ввод не потерян, кнопка снова доступна
    expect(input).toHaveValue("Занятый");
    expect(screen.getByRole("button", { name: "Сохранить ник" })).toBeEnabled();
  });

  it("повторная отправка во время сохранения не создаёт второй запрос, поле блокируется", async () => {
    const gate = deferred<{ nick: string }>();
    apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/rating") return { rows, myRank: 3 } as never;
      if (path === "/rating/me") return summary as never;
      if (path === "/me/preferences") return (init?.method === "PATCH" ? gate.promise : { nick: "Лиса" }) as never;
      throw new Error(`unexpected ${path}`);
    });
    const user = userEvent.setup();
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    await user.clear(input);
    await user.type(input, "Новый");
    const form = input.closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(patches()).toHaveLength(1);
    expect(input).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Сохраняем ник" })).toBeDisabled();

    await act(async () => {
      gate.resolve({ nick: "Новый" });
    });
    expect(await screen.findByText("Ник сохранён")).toBeInTheDocument();
    expect(input).not.toHaveAttribute("readonly");
    expect(patches()).toHaveLength(1);
  });

  it("если текущий ник не загрузился, предупреждает об этом, а таблица остаётся", async () => {
    mockServer({ prefsError: true });
    render(<Rating />);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: NICK_FIELD });
    expect(input).toHaveValue("");
    expect(screen.getByText(/Текущий ник не загрузился/)).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(/Текущий ник не загрузился/);
  });
});

describe("Rating: роли и состояния", () => {
  it("преподаватель видит таблицу без личных блоков и не запрашивает личную сводку", async () => {
    getUserMock.mockReturnValue({ role: "TEACHER", fullName: "Пётр Петров" });
    mockServer({ board: { rows: rows.map((r) => ({ ...r, isMe: false })), myRank: 0 } });
    render(<Rating />);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /Пьедестал/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ваш уровень" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Достижения" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Откуда XP" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: NICK_FIELD })).not.toBeInTheDocument();
    expect(screen.queryByText("(вы)")).not.toBeInTheDocument();
    expect(screen.getByText(/преподаватели и администраторы в нём не участвуют/)).toBeInTheDocument();

    const paths = apiMock.mock.calls.map(([p]) => p);
    expect(paths).toEqual(["/rating"]);
  });

  it("администратор тоже не запрашивает личные данные", async () => {
    getUserMock.mockReturnValue({ role: "ADMIN", fullName: "Админ" });
    mockServer({ board: { rows: rows.map((r) => ({ ...r, isMe: false })), myRank: 0 } });
    render(<Rating />);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(apiMock.mock.calls.map(([p]) => p)).toEqual(["/rating"]);
  });

  it("студент запрашивает ровно рейтинг, личную сводку и настройки (GET)", async () => {
    mockServer();
    render(<Rating />);

    await screen.findByRole("table");
    expect(apiMock.mock.calls.map(([p]) => p).sort()).toEqual(["/me/preferences", "/rating", "/rating/me"]);
    expect(patches()).toHaveLength(0);
  });

  it("пока данные грузятся, показывает скелетон", async () => {
    apiMock.mockImplementation(() => new Promise(() => {}));
    render(<Rating />);

    expect(screen.getByRole("status", { name: "Загрузка рейтинга" })).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("пустой рейтинг показывает заглушку", async () => {
    getUserMock.mockReturnValue({ role: "ADMIN", fullName: "Админ" });
    mockServer({ board: { rows: [], myRank: 0 } });
    render(<Rating />);

    expect(await screen.findByText("Рейтинг пока пуст")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("ошибка загрузки показывает сообщение и повторяет запрос по кнопке", async () => {
    apiMock.mockRejectedValue(new Error("Сервер недоступен"));
    const user = userEvent.setup();
    render(<Rating />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Не удалось загрузить рейтинг");
    expect(alert).toHaveTextContent("Сервер недоступен");

    mockServer();
    await user.click(screen.getByRole("button", { name: "Повторить загрузку рейтинга" }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.queryByText("Не удалось загрузить рейтинг")).not.toBeInTheDocument();
  });

  it("если не загрузилась только личная сводка, таблица показывается, а «Повторить» догружает сводку", async () => {
    mockServer({ summaryFailTimes: 1 });
    const user = userEvent.setup();
    render(<Rating />);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Не удалось загрузить вашу сводку")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Ваш уровень" })).not.toBeInTheDocument();
    // форма ника доступна и без сводки
    expect(screen.getByRole("textbox", { name: NICK_FIELD })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Повторить загрузку сводки" }));
    expect(await screen.findByRole("heading", { name: "Ваш уровень" })).toBeInTheDocument();
    expect(screen.queryByText("Не удалось загрузить вашу сводку")).not.toBeInTheDocument();
  });

  it("пустой рейтинг и упавшая сводка: заглушка не прячет сообщение с «Повторить»", async () => {
    mockServer({ board: { rows: [], myRank: 0 }, summaryFailTimes: 5 });
    render(<Rating />);

    expect(await screen.findByText("Рейтинг пока пуст")).toBeInTheDocument();
    expect(screen.getByText("Не удалось загрузить вашу сводку")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить загрузку сводки" })).toBeInTheDocument();
  });

  it("устаревший ответ тихого обновления таблицы не затирает результат «Повторить»", async () => {
    const stale = deferred<Board>();
    const fresh: Board = { rows: [{ ...rows[0], name: "Свежая" }, ...rows.slice(1)], myRank: 3 };
    const old: Board = { rows: [{ ...rows[0], name: "Старая" }, ...rows.slice(1)], myRank: 3 };
    let ratingCalls = 0;
    let summaryCalls = 0;
    apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/rating") {
        ratingCalls += 1;
        // 1 — первая загрузка, 2 — тихое обновление после сохранения ника (зависает), 3 — «Повторить»
        if (ratingCalls === 2) return stale.promise as never;
        return (ratingCalls === 1 ? old : fresh) as never;
      }
      if (path === "/rating/me") {
        summaryCalls += 1;
        // 1 — первая загрузка, 2 — тихое обновление сводки после смены ника: обе неудачны,
        // чтобы осталась кнопка «Повторить»; 3 — сам «Повторить»
        if (summaryCalls <= 2) throw new Error("нет сводки");
        return summary as never;
      }
      if (path === "/me/preferences") {
        return (init?.method === "PATCH" ? { nick: JSON.parse(String(init.body)).nick } : { nick: "" }) as never;
      }
      throw new Error(`unexpected ${path}`);
    });
    const user = userEvent.setup();
    render(<Rating />);

    const input = await screen.findByRole("textbox", { name: NICK_FIELD });
    await user.type(input, "Новый");
    await user.click(screen.getByRole("button", { name: "Сохранить ник" }));
    await screen.findByText("Ник сохранён");
    await waitFor(() => expect(ratingCalls).toBe(2));
    await waitFor(() => expect(summaryCalls).toBe(2));

    await user.click(screen.getByRole("button", { name: "Повторить загрузку сводки" }));
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Свежая")).toBeInTheDocument();

    // запоздавший ответ тихого обновления приходит уже после «Повторить»
    await act(async () => {
      stale.resolve(old);
    });
    expect(within(screen.getByRole("table")).getByText("Свежая")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).queryByText("Старая")).not.toBeInTheDocument();
  });

  it("ответ после размонтирования не вызывает ошибок", async () => {
    const gate = deferred<Board>();
    apiMock.mockImplementation(async (path: string) => {
      if (path === "/rating") return gate.promise as never;
      if (path === "/rating/me") return summary as never;
      return { nick: "" } as never;
    });
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<Rating />);
    unmount();
    await act(async () => {
      gate.resolve({ rows, myRank: 3 });
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
