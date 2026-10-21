import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { api, getUser } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getUser: vi.fn(),
  setStoredUser: vi.fn(),
  clearSession: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));
// Колокольчик и поиск ходят в API сами: для проверки меню они не нужны.
vi.mock("../components/NotificationBell", () => ({ default: () => <span /> }));
vi.mock("../components/SearchBar", () => ({ default: () => <span /> }));
vi.mock("../components/ThemeToggle", () => ({ default: () => <span /> }));

const apiMock = vi.mocked(api);
const getUserMock = vi.mocked(getUser);

const asUser = (role: string) => {
  const me = { id: "u1", fullName: "Тест Тестов", role, email: "t@t.ru" };
  getUserMock.mockReturnValue(me as never);
  apiMock.mockResolvedValue(me as never);
};

function Go() {
  const navigate = useNavigate();
  return <button onClick={() => navigate("/rating")}>перейти</button>;
}

const renderLayout = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Go />} />
          <Route path="rating" element={<p>страница рейтинга</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => asUser("STUDENT"));
afterEach(() => vi.restoreAllMocks());

describe("Layout: меню", () => {
  it("кнопка «Меню» раскрывает и сворачивает список разделов", async () => {
    const u = userEvent.setup();
    renderLayout();
    const button = screen.getByRole("button", { name: /Меню/ });
    const nav = screen.getByRole("navigation", { name: "Основное меню" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(nav).toHaveClass("hidden"); // на планшете свёрнуто (на широком экране lg:flex показывает всегда)
    expect(nav).toHaveClass("lg:flex");

    await u.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(nav).toHaveClass("grid");
    expect(nav).not.toHaveClass("hidden");

    await u.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("Escape и переход по ссылке сворачивают меню", async () => {
    const u = userEvent.setup();
    renderLayout();
    const button = screen.getByRole("button", { name: /Меню/ });

    await u.click(button);
    await u.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");

    await u.click(button);
    await u.click(within(screen.getByRole("navigation", { name: "Основное меню" })).getByRole("link", { name: "Рейтинг" }));
    expect(await screen.findByText("страница рейтинга")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("студент видит свои разделы, но не проверку заданий и администрирование", () => {
    renderLayout();
    const nav = within(screen.getByRole("navigation", { name: "Основное меню" }));
    for (const name of ["Мой кабинет", "Мои задания", "Практика", "Рейтинг", "Профиль", "Безопасность"]) expect(nav.getByRole("link", { name })).toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "Проверка заданий" })).not.toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "Администрирование" })).not.toBeInTheDocument();
  });

  it("преподавателю добавляются проверка заданий и аналитика, администратору ещё и администрирование", () => {
    asUser("TEACHER");
    const { unmount } = renderLayout();
    let nav = within(screen.getByRole("navigation", { name: "Основное меню" }));
    expect(nav.getByRole("link", { name: "Проверка заданий" })).toBeInTheDocument();
    expect(nav.getByRole("link", { name: "Аналитика" })).toBeInTheDocument();
    expect(nav.queryByRole("link", { name: "Администрирование" })).not.toBeInTheDocument();
    unmount();

    asUser("ADMIN");
    renderLayout();
    nav = within(screen.getByRole("navigation", { name: "Основное меню" }));
    expect(nav.getByRole("link", { name: "Администрирование" })).toBeInTheDocument();
  });

  it("профиль и «Выйти» внутри раскрывающегося блока на узких экранах", () => {
    renderLayout();
    const logout = screen.getByRole("button", { name: "Выйти" });
    expect(logout.closest("div")?.className).toMatch(/hidden/);
    expect(logout.closest("div")?.className).toMatch(/lg:grid/);
  });
});
