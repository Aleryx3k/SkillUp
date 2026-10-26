import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Admin from "../pages/Admin";
import { api, getUser } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getUser: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));

const apiMock = vi.mocked(api);
const getUserMock = vi.mocked(getUser);

const ME = "u-admin";
const user = (id: string, fullName: string, email: string, role: string, is2faEnabled = false, coursesCount = 0) => ({
  id,
  fullName,
  email,
  role,
  is2faEnabled,
  coursesCount,
  createdAt: "2026-10-01T09:00:00.000Z",
});

let users: ReturnType<typeof user>[];
let audit: { id: string; actor: string; userId: string | null; action: string; at: string; time: string }[];
let calls: { path: string; method: string; body?: any }[];
let failNext: Record<string, string>;

/** Имитация сервера: ответы по маршрутам /admin/*; ошибка по ключу «МЕТОД путь» из failNext. */
function installServer() {
  apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
    const method = (options.method ?? "GET").toUpperCase();
    const body = options.body ? JSON.parse(String(options.body)) : undefined;
    calls.push({ path, method, body });
    const key = `${method} ${path}`;
    if (failNext[key]) throw new Error(failNext[key]);
    if (path === "/admin/users" && method === "GET") return users as never;
    if (path === "/admin/audit") return audit as never;
    if (path === "/admin/applications") return [] as never; // вкладка «Публичная часть»: свои тесты в PublicPart.test.tsx
    if (path === "/admin/users" && method === "POST") {
      const created = user("u-new", body.fullName, body.email, body.role);
      return created as never;
    }
    const role = path.match(/^\/admin\/users\/([^/]+)\/role$/);
    if (role) {
      const u = users.find((x) => x.id === role[1])!;
      return { ...u, role: body.role, coursesCount: undefined } as never;
    }
    const tfa = path.match(/^\/admin\/users\/([^/]+)\/2fa$/);
    if (tfa) {
      const u = users.find((x) => x.id === tfa[1])!;
      return { ...u, is2faEnabled: body.enabled, coursesCount: undefined } as never;
    }
    throw new Error(`неожиданный запрос ${key}`);
  });
}

beforeEach(() => {
  users = [
    user(ME, "Анна Администратор", "admin@skillup.ru", "ADMIN", true),
    user("u-teacher", "Иван Преподаватель", "teacher@skillup.ru", "TEACHER", true, 3),
    user("u-student", "Мария Студентова", "student@skillup.ru", "STUDENT", false, 4),
  ];
  audit = [
    { id: "a1", actor: "Администратор", userId: ME, action: "Роль изменена: Иван → Преподаватель", at: "2026-10-18T10:00:00.000Z", time: "13:00" },
  ];
  calls = [];
  failNext = {};
  getUserMock.mockReturnValue({ id: ME, role: "ADMIN" } as never);
  installServer();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  apiMock.mockReset();
});

const rowOf = (id: string) => screen.getByTestId(`user-${id}`);

describe("Admin: доступ", () => {
  it("не администратору показывает сообщение и не обращается к серверу", async () => {
    getUserMock.mockReturnValue({ id: "u1", role: "STUDENT" } as never);
    render(<Admin />);
    expect(screen.getByText("Раздел доступен только администратору.")).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
  });
});

describe("Admin: список и журнал", () => {
  it("показывает пользователей со сводкой и записи журнала", async () => {
    render(<Admin />);
    expect(await screen.findByText("Мария Студентова")).toBeInTheDocument();
    expect(screen.getByText("Всего: 3")).toBeInTheDocument();
    expect(screen.getByText("Студентов: 1")).toBeInTheDocument();
    expect(screen.getByText("С 2FA: 2")).toBeInTheDocument();
    expect(within(rowOf(ME)).getByText("Это вы")).toBeInTheDocument();
    expect(await screen.findByText("Роль изменена: Иван → Преподаватель")).toBeInTheDocument();
    expect(screen.getByText("13:00")).toBeInTheDocument();
  });

  it("ошибка загрузки списка выводится, а не пустая страница", async () => {
    failNext["GET /admin/users"] = "Недостаточно прав";
    render(<Admin />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Недостаточно прав");
  });

  it("поиск по имени и email, фильтр по роли", async () => {
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");

    await u.type(screen.getByLabelText("Поиск пользователей"), "TEACHER@");
    expect(screen.getByText("Иван Преподаватель")).toBeInTheDocument();
    expect(screen.queryByText("Мария Студентова")).not.toBeInTheDocument();

    await u.clear(screen.getByLabelText("Поиск пользователей"));
    await u.selectOptions(screen.getByLabelText("Фильтр по роли"), "STUDENT");
    expect(screen.getByText("Мария Студентова")).toBeInTheDocument();
    expect(screen.queryByText("Иван Преподаватель")).not.toBeInTheDocument();

    await u.type(screen.getByLabelText("Поиск пользователей"), "нет такого");
    expect(screen.getByText("Никого не найдено.")).toBeInTheDocument();
  });
});

describe("Admin: роли", () => {
  it("своя роль заблокирована", async () => {
    render(<Admin />);
    await screen.findByText("Мария Студентова");
    expect(screen.getByLabelText("Роль: Анна Администратор")).toBeDisabled();
    expect(screen.getByLabelText("Роль: Мария Студентова")).toBeEnabled();
  });

  it("смена роли после подтверждения: PATCH, строка обновляется, число курсов сохраняется, журнал перечитывается", async () => {
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");
    const auditCalls = () => calls.filter((c) => c.path === "/admin/audit").length;
    const before = auditCalls();

    await u.selectOptions(screen.getByLabelText("Роль: Мария Студентова"), "TEACHER");

    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("Преподаватель"));
    await waitFor(() => expect(calls).toContainEqual({ path: "/admin/users/u-student/role", method: "PATCH", body: { role: "TEACHER" } }));
    expect(await screen.findByRole("status")).toHaveTextContent("Роль «Мария Студентова» изменена: Преподаватель.");
    expect(screen.getByLabelText("Роль: Мария Студентова")).toHaveValue("TEACHER");
    expect(within(rowOf("u-student")).getByText("4")).toBeInTheDocument();
    await waitFor(() => expect(auditCalls()).toBe(before + 1));
  });

  it("отказ в подтверждении ничего не отправляет и не меняет роль", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");

    await u.selectOptions(screen.getByLabelText("Роль: Мария Студентова"), "ADMIN");

    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
    expect(screen.getByLabelText("Роль: Мария Студентова")).toHaveValue("STUDENT");
  });

  it("ошибка сервера при смене роли показывается, роль остаётся прежней", async () => {
    failNext["PATCH /admin/users/u-student/role"] = "Неизвестная роль";
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");

    await u.selectOptions(screen.getByLabelText("Роль: Мария Студентова"), "TEACHER");

    expect(await screen.findByRole("alert")).toHaveTextContent("Неизвестная роль");
    expect(screen.getByLabelText("Роль: Мария Студентова")).toHaveValue("STUDENT");
  });
});

describe("Admin: 2FA", () => {
  it("кнопка сброса только там, где 2FA включена; после подтверждения 2FA сбрасывается", async () => {
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");
    expect(within(rowOf("u-student")).queryByRole("button", { name: "Сбросить" })).not.toBeInTheDocument();
    expect(within(rowOf("u-student")).getByText("Нет")).toBeInTheDocument();

    await u.click(within(rowOf("u-teacher")).getByRole("button", { name: "Сбросить" }));

    await waitFor(() => expect(calls).toContainEqual({ path: "/admin/users/u-teacher/2fa", method: "PATCH", body: { enabled: false } }));
    expect(await screen.findByRole("status")).toHaveTextContent("2FA у «Иван Преподаватель» сброшена.");
    await waitFor(() => expect(within(rowOf("u-teacher")).getByText("Нет")).toBeInTheDocument());
    expect(screen.getByText("С 2FA: 1")).toBeInTheDocument();
  });

  it("отказ в подтверждении сброса ничего не отправляет", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Иван Преподаватель");

    await u.click(within(rowOf("u-teacher")).getByRole("button", { name: "Сбросить" }));

    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });
});

describe("Admin: новый пользователь", () => {
  async function fill(u: ReturnType<typeof userEvent.setup>, role = "TEACHER") {
    const form = screen.getByRole("heading", { name: "Новый пользователь" }).closest("section")!;
    await u.type(within(form).getByLabelText("Имя и фамилия"), "Пётр Новиков");
    await u.type(within(form).getByLabelText("Email"), "petr@skillup.ru");
    await u.type(within(form).getByLabelText("Пароль"), "secret1234");
    await u.selectOptions(within(form).getByLabelText("Роль"), role);
    return form;
  }

  it("создаёт пользователя с выбранной ролью, добавляет в список и очищает форму", async () => {
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");
    const form = await fill(u);

    await u.click(within(form).getByRole("button", { name: /Создать/ }));

    await waitFor(() => expect(calls).toContainEqual({ path: "/admin/users", method: "POST", body: { fullName: "Пётр Новиков", email: "petr@skillup.ru", password: "secret1234", role: "TEACHER" } }));
    expect(await screen.findByText("Пётр Новиков")).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent("Пользователь «Пётр Новиков» создан.");
    expect(within(form).getByLabelText("Имя и фамилия")).toHaveValue("");
    expect(within(form).getByLabelText("Пароль")).toHaveValue("");
    expect(screen.getByText("Всего: 4")).toBeInTheDocument();
  });

  it("ошибка сервера (email занят) показывается, поля формы сохраняются", async () => {
    failNext["POST /admin/users"] = "Email уже зарегистрирован";
    const u = userEvent.setup();
    render(<Admin />);
    await screen.findByText("Мария Студентова");
    const form = await fill(u, "STUDENT");

    await u.click(within(form).getByRole("button", { name: /Создать/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email уже зарегистрирован");
    expect(within(form).getByLabelText("Email")).toHaveValue("petr@skillup.ru");
    expect(screen.getByText("Всего: 3")).toBeInTheDocument();
  });
});
