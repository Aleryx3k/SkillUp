import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LessonPage from "../pages/LessonPage";
import CoursePage from "../pages/CoursePage";
import { api, getUser } from "../api";

vi.mock("../api", () => ({ api: vi.fn(), getUser: vi.fn(), getToken: () => "token", upload: vi.fn(), API: "/v1" }));
// Тяжёлые вложенные блоки урока здесь не проверяются.
vi.mock("../components/QuizRunner", () => ({ QuizRunner: () => null }));
vi.mock("../components/AssignmentCard", () => ({ default: () => null }));
vi.mock("../components/VideoPlayer", () => ({ default: () => null }));
vi.mock("../components/VideoManager", () => ({ default: () => null }));
vi.mock("../components/LessonNotes", () => ({ default: () => null }));

const apiMock = vi.mocked(api);
const userMock = vi.mocked(getUser);

let completeReply: { alreadyDone: boolean; rewardXp: number } | Error;
let completes: number;

const lessonBody = { id: "l1", title: "Auto layout", content: "Текст урока", quizzes: [] };

beforeEach(() => {
  completes = 0;
  completeReply = { alreadyDone: false, rewardXp: 10 };
  apiMock.mockReset();
  apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
    if (path === "/lessons/l1/complete" && options.method === "POST") {
      completes++;
      if (completeReply instanceof Error) throw completeReply;
      return { ok: true, ...completeReply } as never;
    }
    if (path === "/lessons/l1") return lessonBody as never;
    if (path === "/lessons/l1/materials" || path === "/lessons/l1/assignments") return [] as never;
    if (path === "/rating/me") return { xp: { total: 120 } } as never;
    if (path === "/courses/c1") return course as never;
    if (path === "/forum/c1") return [] as never;
    if (path === "/me/courses") return [{ id: "c1", lessons: [{ id: "a", completed: true }, { id: "b", completed: false }] }] as never;
    throw new Error(`неожиданный запрос ${path}`);
  });
});

afterEach(() => userMock.mockReset());

const course = {
  id: "c1",
  title: "Figma",
  description: "Курс",
  teacher: { fullName: "Елена" },
  teacherId: "t1",
  modules: [{ id: "m1", title: "Модуль 1", lessons: [{ id: "a", title: "Auto layout", orderNum: 1, quizzes: [] }, { id: "b", title: "Компоненты", orderNum: 2, quizzes: [] }] }],
  webinars: [],
  enrollments: [{ progress: 50, completed: false }],
};

const renderLesson = () =>
  render(
    <MemoryRouter initialEntries={["/lessons/l1"]}>
      <Routes>
        <Route path="/lessons/:id" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>
  );

const renderCourse = () =>
  render(
    <MemoryRouter initialEntries={["/courses/c1"]}>
      <Routes>
        <Route path="/courses/:id" element={<CoursePage />} />
      </Routes>
    </MemoryRouter>
  );

describe("Урок: прохождение и XP", () => {
  it("первое прохождение: +10 XP в сообщении, счётчик 120 → 130, кнопка блокируется", async () => {
    userMock.mockReturnValue({ role: "STUDENT" });
    const u = userEvent.setup();
    renderLesson();
    expect(await screen.findByLabelText("Ваш XP: 120")).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: "Отметить урок пройденным" }));

    expect(await screen.findByText("Урок пройден: +10 XP")).toBeInTheDocument();
    expect(await screen.findByLabelText("Ваш XP: 130")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Урок пройден ✓" })).toBeDisabled();
    expect(completes).toBe(1);
  });

  it("повторное прохождение XP не даёт: счётчик не меняется, сообщение объясняет", async () => {
    userMock.mockReturnValue({ role: "STUDENT" });
    completeReply = { alreadyDone: true, rewardXp: 0 };
    const u = userEvent.setup();
    renderLesson();
    await screen.findByLabelText("Ваш XP: 120");

    await u.click(screen.getByRole("button", { name: "Отметить урок пройденным" }));

    expect(await screen.findByText(/уже был пройден/)).toBeInTheDocument();
    expect(screen.getByLabelText("Ваш XP: 120")).toBeInTheDocument();
  });

  it("ошибка сервера показывается, а не теряется; кнопку можно нажать снова", async () => {
    userMock.mockReturnValue({ role: "STUDENT" });
    completeReply = new Error("Запишитесь на курс, чтобы проходить уроки");
    const u = userEvent.setup();
    renderLesson();
    await screen.findByLabelText("Ваш XP: 120");

    await u.click(screen.getByRole("button", { name: "Отметить урок пройденным" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Запишитесь на курс");
    expect(screen.getByRole("button", { name: "Отметить урок пройденным" })).toBeEnabled();
    expect(screen.getByLabelText("Ваш XP: 120")).toBeInTheDocument();
  });

  it("у преподавателя счётчика XP нет и рейтинг не запрашивается", async () => {
    userMock.mockReturnValue({ role: "TEACHER" });
    renderLesson();
    await screen.findByText("Auto layout");
    expect(screen.queryByLabelText(/Ваш XP/)).not.toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalledWith("/rating/me");
  });
});

describe("Курс: прогресс и пройденные уроки", () => {
  it("записанному студенту показывает полосу прогресса и отметки пройденных уроков", async () => {
    userMock.mockReturnValue({ id: "s1", role: "STUDENT" });
    renderCourse();

    const bar = await screen.findByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "50");
    expect(await screen.findByText(/Уроков пройдено: 1 из 2/)).toBeInTheDocument();
    expect(await screen.findByLabelText("Урок пройден")).toBeInTheDocument();
    expect(screen.getByLabelText("Урок не пройден")).toBeInTheDocument();
  });

  it("не записанному студенту прогресс и отметки не показываются", async () => {
    userMock.mockReturnValue({ id: "s1", role: "STUDENT" });
    apiMock.mockImplementation(async (path: string) => {
      if (path === "/courses/c1") return { ...course, enrollments: [] } as never;
      if (path === "/forum/c1") throw new Error("Запишитесь на курс");
      throw new Error(`неожиданный запрос ${path}`);
    });
    renderCourse();
    expect(await screen.findByText("Программа")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Урок пройден")).not.toBeInTheDocument();
    await waitFor(() => expect(apiMock).not.toHaveBeenCalledWith("/me/courses"));
  });
});
