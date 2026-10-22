import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Schedule from "../pages/Schedule";
import { api } from "../api";

vi.mock("../api", () => ({ api: vi.fn(), getToken: () => "token", API: "/v1" }));

const apiMock = vi.mocked(api);

const at = (hours: number) => {
  const d = new Date();
  d.setHours(hours, 0, 0, 0);
  return d.toISOString();
};

const webinar = (id: string, title: string, start: number, isLive: boolean) => ({
  id,
  title,
  startTime: at(start),
  endTime: at(start + 1),
  isLive,
  course: { title: "Figma" },
  teacher: { fullName: "Елена" },
});

beforeEach(() => {
  apiMock.mockReset();
  apiMock.mockResolvedValue([webinar("w1", "Эфир про Auto layout", 10, true), webinar("w2", "Разбор прототипов", 15, false)] as never);
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <Schedule />
    </MemoryRouter>
  );

describe("Расписание: анимации", () => {
  it("карточки занятий выпрыгивают по очереди; у идущего эфира есть пульсирующая отметка LIVE", async () => {
    const { container } = renderPage();
    await screen.findAllByText("Эфир про Auto layout"); // сегодняшнее занятие есть и в календаре, и в списке
    const [live, other] = Array.from(container.querySelectorAll<HTMLElement>("a.card-hover")); // карточки списка

    expect(live).toHaveClass("spring-in");
    expect(live.style.getPropertyValue("--i")).toBe("0");
    expect(other.style.getPropertyValue("--i")).toBe("1");
    expect(within(live).getByText("LIVE")).toBeInTheDocument();
    expect(live.querySelector(".animate-pulse")).not.toBeNull();
    expect(within(other).queryByText("LIVE")).not.toBeInTheDocument();
  });

  it("недельная сетка: дни выпрыгивают, а при смене недели сетка создаётся заново (анимация повторяется)", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("Эфир про Auto layout");

    const grid = () => screen.getByText(/^Пн, \d+$/).closest("div")!.parentElement!;
    const firstDay = grid().firstElementChild as HTMLElement;
    expect(firstDay).toHaveClass("spring-in");
    expect(firstDay.style.getPropertyValue("--i")).toBe("0");

    await user.click(screen.getByRole("button", { name: "Следующая неделя" }));
    expect(firstDay).not.toBeInTheDocument(); // старая сетка заменена новой
    expect(grid().firstElementChild).toHaveClass("spring-in");
  });

  it("сбой загрузки: сообщение и «Повторить», подсказка «Нет занятий» до ответа не мелькает", async () => {
    const user = userEvent.setup();
    let calls = 0;
    apiMock.mockImplementation(async () => {
      calls++;
      if (calls === 1) throw new TypeError("Failed to fetch");
      return [webinar("w1", "Эфир про Auto layout", 10, true)] as never;
    });
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Нет связи с сервером. Проверьте подключение и повторите попытку.");
    expect(screen.queryByText("Нет занятий. Запишитесь на курс.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Повторить" }));
    expect((await screen.findAllByText("Эфир про Auto layout")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("ошибка сервера показывается его текстом; пока идёт загрузка, видно «Загрузка…», а не «Нет занятий»", async () => {
    let fail!: (e: Error) => void;
    apiMock.mockImplementation(() => new Promise((_, reject) => (fail = reject)) as never);
    renderPage();

    expect(screen.getByText("Загрузка…")).toBeInTheDocument();
    expect(screen.queryByText("Нет занятий. Запишитесь на курс.")).not.toBeInTheDocument();

    fail(new Error("Слишком много запросов. Подождите немного."));
    expect(await screen.findByRole("alert")).toHaveTextContent("Слишком много запросов. Подождите немного.");
  });

  it("пустое расписание по-прежнему подсказывает записаться на курс", async () => {
    apiMock.mockResolvedValue([] as never);
    renderPage();
    expect(await screen.findByText("Нет занятий. Запишитесь на курс.")).toBeInTheDocument();
  });
});
