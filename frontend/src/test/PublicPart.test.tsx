import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ApplyForm from "../components/ApplyForm";
import AdminPublic from "../components/AdminPublic";
import ReviewsList from "../components/ReviewsList";
import SupportChat from "../components/SupportChat";
import { api } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getToken: () => null,
  getUser: () => null,
  API: "/v1",
}));

const apiMock = vi.mocked(api);
let calls: { path: string; method: string; body?: any }[];
let captchaNo: number;

/** Имитация сервера: каждый запрос капчи даёт новый токен, чтобы видеть, когда пример обновляется. */
function server(handlers: Record<string, (body: any) => unknown>) {
  apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
    const method = (options.method ?? "GET").toUpperCase();
    const body = options.body ? JSON.parse(String(options.body)) : undefined;
    calls.push({ path, method, body });
    if (path === "/public/captcha") return { token: `t${++captchaNo}`, question: "Сколько будет 3 + 4?" } as never;
    const h = handlers[`${method} ${path}`] ?? handlers[`${method} ${path.replace(/\/[a-z]\d+(?=\/|$)/, "/:id")}`];
    if (!h) throw new Error(`неожиданный запрос ${method} ${path}`);
    return h(body) as never;
  });
}

beforeEach(() => {
  calls = [];
  captchaNo = 0;
  localStorage.clear();
});
afterEach(() => vi.clearAllMocks());

describe("ApplyForm: заявка на курс", () => {
  it("отправляет поля и ответ капчи; после отказа сервера вопрос обновляется (токен одноразовый)", async () => {
    let fail = true;
    server({
      "GET /public/courses": () => [{ id: "c1", title: "Python" }],
      "POST /public/applications": () => {
        if (fail) throw new Error("Неверный ответ на проверочный вопрос");
        return { ok: true };
      },
    });
    const u = userEvent.setup();
    render(<ApplyForm />);
    await u.type(screen.getByLabelText("Имя"), "Мария");
    await u.type(screen.getByLabelText("Email"), "m@test.local");
    await u.selectOptions(screen.getByLabelText("Курс"), "c1");
    await u.type(await screen.findByLabelText("Ответ на проверочный вопрос"), "7");
    await u.click(screen.getByRole("button", { name: "Записаться на курс" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Неверный ответ");
    const first = calls.find((c) => c.path === "/public/applications")!;
    expect(first.body).toMatchObject({ name: "Мария", email: "m@test.local", courseId: "c1", phone: null, captchaToken: "t1", captchaAnswer: "7" });
    await waitFor(() => expect(captchaNo).toBe(2)); // после ошибки запрошен новый пример
    expect(screen.getByLabelText("Ответ на проверочный вопрос")).toHaveValue("");

    fail = false;
    await u.type(screen.getByLabelText("Ответ на проверочный вопрос"), "7");
    await u.click(screen.getByRole("button", { name: "Записаться на курс" }));
    expect(await screen.findByText("Заявка отправлена")).toBeInTheDocument();
    expect((() => { const sent = calls.filter((c) => c.path === "/public/applications"); return sent[sent.length - 1].body.captchaToken; })()).toBe("t2");
  });
});

describe("ReviewsList: отзывы на главной", () => {
  it("показывает одобренные отзывы с автором; без отзывов блока нет", async () => {
    server({ "GET /public/reviews?limit=6": () => [{ id: "r1", rating: 5, text: "Отлично объясняют", author: "Иван П.", course: { id: "c1", title: "Python" }, createdAt: "2026-10-01T00:00:00.000Z" }] });
    const { unmount } = render(<ReviewsList />);
    expect(await screen.findByText("Отлично объясняют")).toBeInTheDocument();
    expect(screen.getByText("Иван П.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "5 из 5" })).toBeInTheDocument();
    unmount();

    server({ "GET /public/reviews?limit=6": () => [] });
    const { container } = render(<ReviewsList />);
    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

describe("SupportChat: онлайн-поддержка", () => {
  it("гость создаёт обращение, токен сохраняется, диалог можно продолжить", async () => {
    const token = "a".repeat(40);
    const messages = [{ id: "m1", author: "USER", text: "Не могу войти", createdAt: "2026-10-26T10:00:00.000Z" }];
    server({
      "POST /public/support/tickets": () => ({ id: "t", token }),
      [`GET /public/support/tickets/${token}`]: () => ({ id: "t", status: "OPEN", messages }),
      [`POST /public/support/tickets/${token}/messages`]: (b) => {
        messages.push({ id: "m3", author: "USER", text: b.text, createdAt: "2026-10-26T10:05:00.000Z" });
        return { id: "t", status: "OPEN", messages };
      },
    });
    const u = userEvent.setup();
    render(<SupportChat />);
    await u.type(screen.getByLabelText("Имя"), "Гость");
    await u.type(screen.getByLabelText("Email"), "g@test.local");
    await u.type(screen.getByLabelText("Вопрос"), "Не могу войти");
    await u.type(await screen.findByLabelText("Ответ на проверочный вопрос"), "7");
    await u.click(screen.getByRole("button", { name: "Написать в поддержку" }));

    expect(await screen.findByText("Не могу войти")).toBeInTheDocument();
    expect(localStorage.getItem("skillup_support_token")).toBe(token);
    await u.type(screen.getByLabelText("Сообщение"), "Пишет неверный пароль");
    await u.click(screen.getByRole("button", { name: "Отправить" }));
    expect(await screen.findByText("Пишет неверный пароль")).toBeInTheDocument();
  });

  it("закрытое обращение: поле ответа скрыто, можно начать новое", async () => {
    const token = "b".repeat(40);
    localStorage.setItem("skillup_support_token", token);
    server({ [`GET /public/support/tickets/${token}`]: () => ({ id: "t", status: "CLOSED", messages: [{ id: "m1", author: "STAFF", text: "Решено", createdAt: "2026-10-26T10:00:00.000Z" }] }) });
    const u = userEvent.setup();
    render(<SupportChat />);
    expect(await screen.findByText("Обращение закрыто.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Сообщение")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Новое обращение" }));
    expect(localStorage.getItem("skillup_support_token")).toBeNull();
    expect(screen.getByRole("button", { name: "Написать в поддержку" })).toBeInTheDocument();
  });
});

describe("AdminPublic: модерация", () => {
  it("заявка отмечается обработанной; отзыв публикуется; ответ в поддержке уходит", async () => {
    const app = { id: "a1", name: "Мария", email: "m@test.local", phone: null, message: "Вечерний поток", status: "NEW", course: null, createdAt: "2026-10-20T10:00:00.000Z" };
    const review = { id: "r1", rating: 4, text: "Хороший курс, понятно", status: "PENDING", author: { fullName: "Иван Петров", email: "i@test.local" }, course: { id: "c1", title: "Python" }, createdAt: "2026-10-21T10:00:00.000Z" };
    const ticket = { id: "t1", status: "OPEN", name: "Гость", email: "g@test.local", messagesCount: 1, preview: "Не могу войти", updatedAt: "2026-10-22T10:00:00.000Z" };
    const full = { id: "t1", status: "OPEN", name: "Гость", email: "g@test.local", messages: [{ id: "m1", author: "USER", text: "Не могу войти", createdAt: "2026-10-22T10:00:00.000Z" }] };
    server({
      "GET /admin/applications": () => [app],
      "PATCH /admin/applications/:id": (b) => ((app.status = b.status), { ok: true }),
      "GET /admin/reviews": () => [review],
      "PATCH /admin/reviews/:id": (b) => ((review.status = b.status), { ok: true }),
      "GET /admin/support/tickets": () => [ticket],
      "GET /admin/support/tickets/:id": () => full,
      "POST /admin/support/tickets/:id/messages": (b) => (full.messages.push({ id: "m2", author: "STAFF", text: b.text, createdAt: "2026-10-22T11:00:00.000Z" }), full),
    });
    const u = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminPublic />
      </MemoryRouter>
    );

    await u.click(await screen.findByRole("button", { name: /Мария: отметить обработанной/ }));
    expect(calls.find((c) => c.method === "PATCH" && c.path === "/admin/applications/a1")!.body).toEqual({ status: "DONE" });
    expect(await screen.findByRole("button", { name: /вернуть в новые/ })).toBeInTheDocument();

    await u.click(screen.getByRole("tab", { name: "Отзывы" }));
    expect(await screen.findByText("На проверке")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Опубликовать" }));
    expect(calls.find((c) => c.path === "/admin/reviews/r1")!.body).toEqual({ status: "APPROVED" });
    expect(await screen.findByText("Опубликован")).toBeInTheDocument();

    await u.click(screen.getByRole("tab", { name: "Поддержка" }));
    await u.click(await screen.findByRole("button", { name: /Гость/ }));
    const dialog = await screen.findByLabelText("Диалог");
    await u.type(within(dialog).getByLabelText("Ответ"), "Сбросили пароль");
    await u.click(within(dialog).getByRole("button", { name: "Ответить" }));
    expect(await within(dialog).findByText("Сбросили пароль")).toBeInTheDocument();
  });
});
