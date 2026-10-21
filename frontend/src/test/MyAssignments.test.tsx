import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import MyAssignments from "../pages/MyAssignments";
import { api } from "../api";

vi.mock("../api", () => ({ api: vi.fn(), getToken: () => "token", API: "/v1" }));

const apiMock = vi.mocked(api);

const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();

type Sub = { id: string; status: string; score: number | null; feedback: string | null; submittedAt: string; gradedAt: string | null };
const assignment = (id: string, title: string, due: string | null, submission?: Partial<Sub>) => ({
  id,
  title,
  description: `Описание ${title}`,
  maxScore: 100,
  dueDate: due,
  lesson: { id: `l-${id}`, title: `Урок ${id}` },
  submissions: submission ? [{ id: `s-${id}`, status: "SUBMITTED", score: null, feedback: null, submittedAt: iso(-1), gradedAt: null, ...submission }] : [],
});

let items: ReturnType<typeof assignment>[];
let fail: string | null;

beforeEach(() => {
  items = [
    assignment("later", "Сайт-визитка", iso(5)),
    assignment("late", "Просроченное", iso(-2)),
    assignment("nodue", "Без срока", null),
    assignment("wait", "Ждёт проверки", iso(3), { status: "SUBMITTED" }),
    assignment("done", "Проверенное", iso(-10), { status: "GRADED", score: 85, feedback: "Хорошая сетка" }),
  ];
  fail = null;
  apiMock.mockImplementation(async (path: string) => {
    if (path !== "/me/assignments") throw new Error(`неожиданный запрос ${path}`);
    if (fail) throw new Error(fail);
    return items as never;
  });
});

afterEach(() => apiMock.mockReset());

const renderPage = () =>
  render(
    <MemoryRouter>
      <MyAssignments />
    </MemoryRouter>,
  );
const group = (name: string) => screen.getByRole("region", { name });

describe("Мои задания", () => {
  it("раскладывает по состоянию с количеством", async () => {
    renderPage();
    await screen.findByRole("region", { name: "Ждут сдачи" });
    expect(within(group("Ждут сдачи")).getAllByRole("article")).toHaveLength(3);
    expect(within(group("На проверке")).getAllByRole("article")).toHaveLength(1);
    expect(within(group("Проверено")).getAllByRole("article")).toHaveLength(1);
    expect(within(group("Ждут сдачи")).getByText("3")).toBeInTheDocument();
  });

  it("несданные идут по сроку: просроченное первым, без срока в конце, у просроченного пометка", async () => {
    renderPage();
    await screen.findByRole("region", { name: "Ждут сдачи" });
    const titles = within(group("Ждут сдачи")).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(["Просроченное", "Сайт-визитка", "Без срока"]);
    expect(within(group("Ждут сдачи")).getByText(/Срок прошёл:/)).toBeInTheDocument();
    expect(within(group("Ждут сдачи")).getAllByText(/^До /)).toHaveLength(1);
  });

  it("проверенное показывает оценку и отзыв, а «на проверке» — статус; ссылки ведут на урок", async () => {
    renderPage();
    await screen.findByRole("region", { name: "Проверено" });
    expect(within(group("Проверено")).getByText("85 из 100")).toBeInTheDocument();
    expect(within(group("Проверено")).getByText("Отзыв преподавателя: Хорошая сетка")).toBeInTheDocument();
    expect(within(group("На проверке")).getByText("Сдано, ждёт проверки")).toBeInTheDocument();
    expect(within(group("Ждут сдачи")).getAllByRole("link", { name: "Перейти к уроку" })[0]).toHaveAttribute("href", "/lessons/l-late");
    expect(within(group("На проверке")).getByRole("link", { name: "Урок wait" })).toHaveAttribute("href", "/lessons/l-wait");
    // кнопки «Перейти к уроку» только у несданных
    expect(within(group("Проверено")).queryByRole("link", { name: "Перейти к уроку" })).not.toBeInTheDocument();
  });

  it("пустой список: приглашение записаться на курс", async () => {
    items = [];
    renderPage();
    expect(await screen.findByText(/Заданий пока нет/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "К курсам" })).toHaveAttribute("href", "/courses");
  });

  it("ошибка загрузки показана, «Повторить» перечитывает", async () => {
    fail = "Сервер недоступен";
    const u = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Сервер недоступен");
    fail = null;
    await u.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByRole("region", { name: "Ждут сдачи" })).toBeInTheDocument();
  });
});
