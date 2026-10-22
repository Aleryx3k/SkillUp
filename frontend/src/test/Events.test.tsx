import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Events from "../pages/Events";
import { api } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));

const apiMock = vi.mocked(api);

type Ev = {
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

// «Сейчас» — чт, 15 октября 2026, 12:00 (локальное время). Даты событий строятся в локальном
// времени, поэтому проверки дня и часа не зависят от часового пояса машины.
const NOW = new Date(2026, 9, 15, 12, 0);

function ev(id: string, title: string, kind: string, when: Date, over: Partial<Ev> = {}): Ev {
  const capacity = over.capacity ?? 0;
  const booked = over.booked ?? 0;
  return {
    id,
    title,
    kind,
    startAt: when.toISOString(),
    place: "Вебинар",
    capacity,
    booked,
    isFull: capacity > 0 && booked >= capacity,
    fillPercent: capacity > 0 ? Math.min(100, Math.round((booked / capacity) * 100)) : 0,
    rsvped: false,
    ...over,
  };
}

function makeEvents(): Ev[] {
  return [
    ev("past", "Открытая лекция: ИИ в разработке", "лекция", new Date(2026, 9, 10, 19, 0), { capacity: 500, booked: 188, rsvped: true }),
    ev("live", "Лайвкодинг: лендинг за час", "лайвкодинг", new Date(2026, 9, 16, 15, 0), { capacity: 80, booked: 41 }),
    ev("hack", "Хакатон: интерфейс за 4 часа", "хакатон", new Date(2026, 9, 18, 11, 0), { capacity: 60, booked: 34, place: "Онлайн и офис" }),
    ev("master", "Мастер-класс: анимации в Figma", "мастер-класс", new Date(2026, 9, 20, 18, 30), { capacity: 120, booked: 71 }),
    ev("career", "Карьерный день: резюме", "карьера", new Date(2026, 9, 22, 12, 0), { capacity: 10, booked: 10 }),
    ev("deadline", "Дедлайн итоговых проектов", "дедлайн", new Date(2026, 10, 7, 23, 59), { place: "Платформа" }),
  ];
}

/** Мок API: GET /events отдаёт текущий список, остальное — через handler. */
function mockApi(list: Ev[], rsvp?: (id: string) => Promise<unknown>) {
  apiMock.mockImplementation((async (path: string, init?: RequestInit) => {
    if (path === "/events") return list;
    const m = /^\/events\/(.+)\/rsvp$/.exec(path);
    if (m && init?.method === "POST" && rsvp) return rsvp(m[1]);
    throw new Error("unexpected " + path);
  }) as typeof api);
}

const card = (title: string) => screen.getByRole("listitem", { name: title });
const titles = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const rsvpCalls = () => apiMock.mock.calls.filter(([path]) => String(path).endsWith("/rsvp"));
const listCalls = () => apiMock.mock.calls.filter(([path]) => path === "/events");

beforeEach(() => {
  // Подменяем только Date: таймеры остаются настоящими, waitFor/userEvent работают как обычно.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  apiMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Events: отображение", () => {
  it("рисует заголовок, подсказку про 5 XP и карточки событий", async () => {
    mockApi(makeEvents());
    render(<Events />);

    expect(screen.getByRole("heading", { level: 1, name: "События" })).toBeInTheDocument();
    expect(screen.getByText("Запись на событие даёт 5 XP")).toBeInTheDocument();
    expect(await screen.findByText("Лайвкодинг: лендинг за час")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/events");

    const live = within(card("Лайвкодинг: лендинг за час"));
    expect(live.getByText("16")).toBeInTheDocument();
    expect(live.getByText("окт")).toBeInTheDocument();
    expect(live.getByText("Пятница, 15:00 · Вебинар")).toBeInTheDocument();
    expect(live.getByText("Лайвкодинг")).toBeInTheDocument();
    expect(live.getByText("Записалось 41 из 80")).toBeInTheDocument();
    expect(live.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "51");
    expect(live.getByRole("button", { name: /Записаться/ })).toBeEnabled();

    expect(within(card("Хакатон: интерфейс за 4 часа")).getByText("Воскресенье, 11:00 · Онлайн и офис")).toBeInTheDocument();
  });

  it("дедлайн: розовая метка, ни полосы заполнения, ни кнопки записи", async () => {
    mockApi(makeEvents());
    render(<Events />);
    await screen.findByText("Дедлайн итоговых проектов");

    const deadline = within(card("Дедлайн итоговых проектов"));
    expect(deadline.getByText("Дедлайн")).toHaveClass("chip-pk");
    expect(deadline.queryByRole("button")).not.toBeInTheDocument();
    expect(deadline.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(deadline.queryByText(/Записалось/)).not.toBeInTheDocument();
    expect(within(card("Хакатон: интерфейс за 4 часа")).getByText("Хакатон")).not.toHaveClass("chip-pk");
  });

  it("прошедшее событие лежит в разделе «Прошедшие», приглушено и без кнопки записи", async () => {
    mockApi(makeEvents());
    render(<Events />);
    await screen.findByText("Открытая лекция: ИИ в разработке");

    expect(screen.getByRole("heading", { level: 2, name: "Прошедшие" })).toBeInTheDocument();
    const past = card("Открытая лекция: ИИ в разработке");
    // Приглушено цветом, а не прозрачностью: текст остаётся читаемым
    expect(past).toHaveClass("bg-slate-50");
    expect(past).not.toHaveClass("opacity-70");
    expect(past.querySelector("time")).toHaveClass("bg-slate-100");
    expect(within(past).queryByRole("button")).not.toBeInTheDocument();
    expect(within(past).getByText("Завершено · вы были записаны")).toBeInTheDocument();
    // Прошедшее — в самом конце списка
    const all = titles();
    expect(all[all.length - 1]).toBe("Открытая лекция: ИИ в разработке");
  });

  it("прошедшие идут отдельным разделом, самые недавние первыми, и сортировка их не меняет", async () => {
    const user = userEvent.setup();
    mockApi([
      ev("old", "Старая лекция", "лекция", new Date(2026, 8, 1, 10, 0), { capacity: 50, booked: 5 }),
      ev("recent", "Вчерашний мастер-класс", "мастер-класс", new Date(2026, 9, 14, 10, 0), { capacity: 50, booked: 5 }),
      ev("next", "Завтрашний хакатон", "хакатон", new Date(2026, 9, 16, 10, 0), { capacity: 50, booked: 5 }),
    ]);
    render(<Events />);
    await screen.findByText("Завтрашний хакатон");

    const expected = ["Завтрашний хакатон", "Вчерашний мастер-класс", "Старая лекция"];
    expect(titles()).toEqual(expected);
    await user.selectOptions(screen.getByRole("combobox", { name: "Сортировка по дате" }), "desc");
    expect(titles()).toEqual(expected);
  });

  it("событие без свободных мест: кнопка заблокирована и подписана «Мест нет», полоса розовая", async () => {
    mockApi(makeEvents());
    render(<Events />);
    await screen.findByText("Карьерный день: резюме");

    const career = within(card("Карьерный день: резюме"));
    expect(career.getByText("Записалось 10 из 10")).toBeInTheDocument();
    expect(career.getByRole("button", { name: /Мест нет/ })).toBeDisabled();
    // Полоса розовая только у заполненного события
    expect(career.getByRole("progressbar").parentElement).toHaveClass("progress-pk");
    expect(within(card("Лайвкодинг: лендинг за час")).getByRole("progressbar").parentElement).not.toHaveClass("progress-pk");
  });

  it("событие без вместимости, но не дедлайн: без кнопки и полосы, с пометкой «Запись не требуется»", async () => {
    mockApi([ev("talk", "Открытый разговор", "лекция", new Date(2026, 9, 20, 17, 0))]);
    render(<Events />);
    await screen.findByText("Открытый разговор");

    const talk = within(card("Открытый разговор"));
    expect(talk.getByText("Запись не требуется")).toBeInTheDocument();
    expect(talk.queryByRole("button")).not.toBeInTheDocument();
    expect(talk.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(talk.getByText("Лекция")).not.toHaveClass("chip-pk");
  });

  it("событие, у которого прошло время начала, само переезжает в «Прошедшие» (проверка раз в минуту)", async () => {
    // Здесь нужны управляемые часы и интервалы; setTimeout остаётся настоящим
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(NOW);
    mockApi([ev("soon", "Скоро начнётся", "лекция", new Date(NOW.getTime() + 30_000), { capacity: 10, booked: 1 })]);
    render(<Events />);
    await screen.findByText("Скоро начнётся");

    expect(screen.queryByRole("heading", { level: 2, name: "Прошедшие" })).not.toBeInTheDocument();
    expect(within(card("Скоро начнётся")).getByRole("button", { name: /Записаться/ })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByRole("heading", { level: 2, name: "Прошедшие" })).toBeInTheDocument();
    expect(within(card("Скоро начнётся")).queryByRole("button")).not.toBeInTheDocument();
    expect(within(card("Скоро начнётся")).getByText("Завершено")).toBeInTheDocument();
  });

  it("показывает скелетон загрузки, затем список", async () => {
    let resolve!: (v: Ev[]) => void;
    apiMock.mockImplementation((() => new Promise<Ev[]>((r) => (resolve = r))) as typeof api);
    const { container } = render(<Events />);

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();

    resolve(makeEvents());
    expect(await screen.findByText("Лайвкодинг: лендинг за час")).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeInTheDocument();
  });

  it("пустой список: сообщение вместо карточек", async () => {
    mockApi([]);
    render(<Events />);

    expect(await screen.findByText("Событий пока нет")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Фильтр по рубрикам" })).not.toBeInTheDocument();
  });

  it("ошибка загрузки: сообщение и кнопка «Повторить», повтор загружает список", async () => {
    const user = userEvent.setup();
    apiMock.mockRejectedValueOnce(new Error("Сервер недоступен"));
    render(<Events />);

    expect(await screen.findByText("Не удалось загрузить события")).toBeInTheDocument();
    expect(screen.getByText("Сервер недоступен")).toBeInTheDocument();

    mockApi(makeEvents());
    await user.click(screen.getByRole("button", { name: "Повторить загрузку событий" }));

    expect(await screen.findByText("Лайвкодинг: лендинг за час")).toBeInTheDocument();
    expect(screen.queryByText("Не удалось загрузить события")).not.toBeInTheDocument();
  });
});

describe("Events: тексты ошибок", () => {
  it("сбой сети при загрузке показан по-русски, а не английским «Failed to fetch»", async () => {
    apiMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<Events />);

    expect(await screen.findByText(/Нет связи с сервером/)).toBeInTheDocument();
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument();
  });

  it("сбой сети при записи: сообщение по-русски у карточки, состояние откатывается", async () => {
    const user = userEvent.setup();
    mockApi(makeEvents(), () => Promise.reject(new TypeError("Failed to fetch")));
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));

    expect(await live.findByRole("alert")).toHaveTextContent(/Нет связи с сервером/);
    expect(live.getByText("Записалось 41 из 80")).toBeInTheDocument();
  });
});

describe("Events: запись и отмена", () => {
  it("запись: оптимистично обновляет кнопку и счётчик, блокирует кнопку на время запроса", async () => {
    const user = userEvent.setup();
    let finish!: (v: unknown) => void;
    mockApi(makeEvents(), () => new Promise((r) => (finish = r)));
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));

    // Запрос ещё не завершён, а интерфейс уже показывает результат
    const btn = live.getByRole("button", { name: /Вы записаны/ });
    expect(btn).toHaveTextContent("Вы записаны ✓");
    // Блокировка через aria-disabled: кнопка не теряет клавиатурный фокус
    expect(btn).toHaveAttribute("aria-disabled", "true");
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(live.getByText("Записалось 42 из 80")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/events/live/rsvp", { method: "POST" });
    expect(live.queryByText(/XP/)).not.toBeInTheDocument();

    finish({ ...makeEvents()[1], booked: 42, isFull: false, fillPercent: 53, rsvped: true, cancelled: false });

    await waitFor(() => expect(btn).toHaveAttribute("aria-disabled", "false"));
    expect(live.getByText("Записалось 42 из 80")).toBeInTheDocument();
    // Статус виден у той карточки, по которой кликнули, и больше нигде
    expect(live.getByText("Вы записаны. +5 XP")).toBeInTheDocument();
    expect(within(card("Хакатон: интерфейс за 4 часа")).queryByText(/XP/)).not.toBeInTheDocument();
  });

  it("плашка «Запись даёт 5 XP» получает отметку роста после записи и после отмены; ошибка её не трогает", async () => {
    const user = userEvent.setup();
    const ok = (cancelled: boolean) => ({ ...makeEvents()[1], booked: cancelled ? 41 : 42, rsvped: !cancelled, cancelled });
    let reply: unknown = ok(false);
    mockApi(makeEvents(), () => (reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply)));
    const { container } = render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");
    const badge = () => container.querySelector("[data-xp-badge]") as HTMLElement;
    expect(badge()).not.toHaveClass("xp-bump");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));
    await waitFor(() => expect(badge()).toHaveClass("xp-bump"));

    reply = ok(true);
    await user.click(await live.findByRole("button", { name: /Вы записаны/ }));
    expect(await live.findByText("Запись отменена. −5 XP")).toBeInTheDocument();
  });

  it("повторные клики, пока идёт запрос, на сервер не уходят", async () => {
    const user = userEvent.setup();
    let finish!: (v: unknown) => void;
    mockApi(makeEvents(), () => new Promise((r) => (finish = r)));
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));
    const btn = live.getByRole("button", { name: /Вы записаны/ });
    await user.click(btn);
    await user.dblClick(btn);

    expect(rsvpCalls()).toHaveLength(1);
    // Лишние клики не отменили оптимистичную запись
    expect(live.getByText("Записалось 42 из 80")).toBeInTheDocument();

    finish({ ...makeEvents()[1], booked: 42, rsvped: true, cancelled: false });
    await waitFor(() => expect(btn).toHaveAttribute("aria-disabled", "false"));
  });

  it("отмена записи: возвращает «Записаться» и уменьшает счётчик", async () => {
    const user = userEvent.setup();
    const list = makeEvents();
    list[2] = { ...list[2], rsvped: true, booked: 35 };
    mockApi(list, async () => ({ ...makeEvents()[2], booked: 34, rsvped: false, cancelled: true }));
    render(<Events />);
    await screen.findByText("Хакатон: интерфейс за 4 часа");

    const hack = within(card("Хакатон: интерфейс за 4 часа"));
    expect(hack.getByText("Записалось 35 из 60")).toBeInTheDocument();
    await user.click(hack.getByRole("button", { name: /Вы записаны/ }));

    expect(await hack.findByText("Запись отменена. −5 XP")).toBeInTheDocument();
    expect(hack.getByRole("button", { name: /Записаться/ })).toBeEnabled();
    expect(hack.getByText("Записалось 34 из 60")).toBeInTheDocument();
  });

  it("ошибка записи: откат к прежнему состоянию и сообщение у карточки", async () => {
    const user = userEvent.setup();
    mockApi(makeEvents(), () => Promise.reject(new Error("Событие заполнено, свободных мест нет")));
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));

    expect(await live.findByRole("alert")).toHaveTextContent("Событие заполнено, свободных мест нет");
    const btn = live.getByRole("button", { name: /Записаться/ });
    expect(btn).toBeEnabled();
    expect(btn).toHaveTextContent("Записаться");
    expect(live.getByText("Записалось 41 из 80")).toBeInTheDocument();
    expect(live.queryByText(/\+5 XP/)).not.toBeInTheDocument();
  });

  it("повторная попытка после ошибки убирает старое сообщение", async () => {
    const user = userEvent.setup();
    let attempt = 0;
    mockApi(makeEvents(), async () => {
      attempt += 1;
      if (attempt === 1) throw new Error("Ошибка запроса");
      return { ...makeEvents()[1], booked: 42, rsvped: true, cancelled: false };
    });
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));
    expect(await live.findByRole("alert")).toBeInTheDocument();

    await user.click(live.getByRole("button", { name: /Записаться/ }));
    await waitFor(() => expect(live.queryByRole("alert")).not.toBeInTheDocument());
    expect(live.getByRole("button", { name: /Вы записаны/ })).toBeInTheDocument();
  });

  it("после ошибки список тихо перезагружается: заполнившееся событие становится «Мест нет», сообщение остаётся", async () => {
    const user = userEvent.setup();
    const stale = makeEvents();
    const fresh = makeEvents();
    fresh[1] = { ...fresh[1], booked: 80, isFull: true, fillPercent: 100 };
    let gets = 0;
    apiMock.mockImplementation((async (path: string) => {
      if (path === "/events") return ++gets === 1 ? stale : fresh;
      throw new Error("Событие заполнено, свободных мест нет");
    }) as typeof api);
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const live = within(card("Лайвкодинг: лендинг за час"));
    await user.click(live.getByRole("button", { name: /Записаться/ }));

    await waitFor(() => expect(live.getByRole("button", { name: /Мест нет/ })).toBeDisabled());
    expect(live.getByText("Записалось 80 из 80")).toBeInTheDocument();
    expect(live.getByRole("alert")).toHaveTextContent("Событие заполнено, свободных мест нет");
    expect(gets).toBe(2);
  });

  it("устаревшая тихая перезагрузка не затирает свежий ответ на запись другого события", async () => {
    const user = userEvent.setup();
    const list = makeEvents();
    let gets = 0;
    let releaseReload!: (v: Ev[]) => void;
    apiMock.mockImplementation((async (path: string) => {
      if (path === "/events") {
        gets += 1;
        return gets === 1 ? list : new Promise<Ev[]>((r) => (releaseReload = r));
      }
      if (path === "/events/live/rsvp") throw new Error("Ошибка сервера");
      if (path === "/events/hack/rsvp") return { ...list[2], booked: 35, rsvped: true, cancelled: false };
      throw new Error("unexpected " + path);
    }) as typeof api);
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    // Ошибка по первому событию запускает перезагрузку, которая «зависает» в пути
    await user.click(within(card("Лайвкодинг: лендинг за час")).getByRole("button", { name: /Записаться/ }));
    await within(card("Лайвкодинг: лендинг за час")).findByRole("alert");
    expect(gets).toBe(2);

    // Пока она едет, запись на второе событие успешно завершилась
    const hack = within(card("Хакатон: интерфейс за 4 часа"));
    await user.click(hack.getByRole("button", { name: /Записаться/ }));
    expect(await hack.findByText("Вы записаны. +5 XP")).toBeInTheDocument();

    // Запоздавший список содержит старые данные по хакатону — он не должен их вернуть
    await act(async () => {
      releaseReload(makeEvents());
    });
    expect(hack.getByText("Записалось 35 из 60")).toBeInTheDocument();
    expect(hack.getByRole("button", { name: /Вы записаны/ })).toBeInTheDocument();
  });

  it("после размонтирования ошибка записи не запускает перезагрузку и не пишет в консоль", async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    let fail!: (e: Error) => void;
    mockApi(makeEvents(), () => new Promise((_, reject) => (fail = reject)));
    const { unmount } = render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    await user.click(within(card("Лайвкодинг: лендинг за час")).getByRole("button", { name: /Записаться/ }));
    unmount();
    await act(async () => {
      fail(new Error("Ошибка сервера"));
    });

    expect(listCalls()).toHaveLength(1);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe("Events: фильтр и сортировка", () => {
  it("чипы: «Все» и рубрики из данных, порядок по дате", async () => {
    mockApi(makeEvents());
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    const group = within(screen.getByRole("group", { name: "Фильтр по рубрикам" }));
    expect(group.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Все",
      "Лекция",
      "Лайвкодинг",
      "Хакатон",
      "Мастер-класс",
      "Карьера",
      "Дедлайн",
    ]);
    expect(group.getByRole("button", { name: "Все" })).toHaveAttribute("aria-pressed", "true");
  });

  it("рубрики, различающиеся регистром и пробелами, сливаются в один чип; пустая рубрика называется «Другое»", async () => {
    const user = userEvent.setup();
    mockApi([
      ev("a", "Первый хакатон", "Хакатон", new Date(2026, 9, 16, 10, 0), { capacity: 10 }),
      ev("b", "Второй хакатон", "хакатон ", new Date(2026, 9, 17, 10, 0), { capacity: 10 }),
      ev("c", "Событие без рубрики", " ", new Date(2026, 9, 18, 10, 0), { capacity: 10 }),
    ]);
    render(<Events />);
    await screen.findByText("Первый хакатон");

    const group = within(screen.getByRole("group", { name: "Фильтр по рубрикам" }));
    expect(group.getAllByRole("button").map((b) => b.textContent)).toEqual(["Все", "Хакатон", "Другое"]);

    await user.click(group.getByRole("button", { name: "Хакатон" }));
    expect(titles()).toEqual(["Первый хакатон", "Второй хакатон"]);
    await user.click(group.getByRole("button", { name: "Другое" }));
    expect(titles()).toEqual(["Событие без рубрики"]);
  });

  it("фильтр по рубрике оставляет только её события, «Все» возвращает полный список", async () => {
    const user = userEvent.setup();
    mockApi(makeEvents());
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);

    const group = within(screen.getByRole("group", { name: "Фильтр по рубрикам" }));
    await user.click(group.getByRole("button", { name: "Хакатон" }));
    expect(titles()).toEqual(["Хакатон: интерфейс за 4 часа"]);
    expect(group.getByRole("button", { name: "Хакатон" })).toHaveAttribute("aria-pressed", "true");
    expect(group.getByRole("button", { name: "Все" })).toHaveAttribute("aria-pressed", "false");

    await user.click(group.getByRole("button", { name: "Дедлайн" }));
    expect(titles()).toEqual(["Дедлайн итоговых проектов"]);

    // В рубрике «Лекция» только прошедшее событие: предстоящих нет, но раздел объяснён
    await user.click(group.getByRole("button", { name: "Лекция" }));
    expect(titles()).toEqual(["Открытая лекция: ИИ в разработке"]);
    expect(screen.getByText("Предстоящих событий нет.")).toBeInTheDocument();

    await user.click(group.getByRole("button", { name: "Все" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
  });

  it("сортировка по дате: ближайшие первыми или дальние первыми, прошедшие всегда внизу", async () => {
    const user = userEvent.setup();
    // Сервер может отдать список в любом порядке — страница сортирует сама
    mockApi(makeEvents().reverse());
    render(<Events />);
    await screen.findByText("Лайвкодинг: лендинг за час");

    expect(titles()).toEqual([
      "Лайвкодинг: лендинг за час",
      "Хакатон: интерфейс за 4 часа",
      "Мастер-класс: анимации в Figma",
      "Карьерный день: резюме",
      "Дедлайн итоговых проектов",
      "Открытая лекция: ИИ в разработке",
    ]);

    await user.selectOptions(screen.getByRole("combobox", { name: "Сортировка по дате" }), "desc");
    expect(titles()).toEqual([
      "Дедлайн итоговых проектов",
      "Карьерный день: резюме",
      "Мастер-класс: анимации в Figma",
      "Хакатон: интерфейс за 4 часа",
      "Лайвкодинг: лендинг за час",
      "Открытая лекция: ИИ в разработке",
    ]);
  });
});
