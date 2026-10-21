import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LessonNotes from "../components/LessonNotes";
import { api } from "../api";

vi.mock("../api", () => ({ api: vi.fn(), getToken: () => "token", API: "/v1" }));

const apiMock = vi.mocked(api);

let stored: string;
let puts: string[];
let failPut: string | null;
let failGet: string | null;

beforeEach(() => {
  // Поддельные таймеры: паузу автосохранения проверяем без ожидания. userEvent с ними не дружит, печатаем через fireEvent.
  vi.useFakeTimers();
  stored = "";
  puts = [];
  failPut = null;
  failGet = null;
  apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
    if (path !== "/lessons/L1/note") throw new Error(`неожиданный запрос ${path}`);
    if (options.method === "PUT") {
      if (failPut) throw new Error(failPut);
      stored = JSON.parse(String(options.body)).content;
      puts.push(stored);
      return { content: stored, updatedAt: "2026-10-21T10:00:00.000Z" } as never;
    }
    if (failGet) throw new Error(failGet);
    return { content: stored } as never;
  });
});

afterEach(() => {
  cleanup(); // до сброса мока: размонтирование само может отправить несохранённое
  vi.useRealTimers();
  apiMock.mockReset();
});

const flush = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const type = (value: string) => fireEvent.change(screen.getByLabelText("Заметки к уроку"), { target: { value } });

describe("LessonNotes", () => {
  it("подгружает сохранённую заметку, счётчик показывает длину", async () => {
    stored = "Повторить Flexbox";
    render(<LessonNotes lessonId="L1" />);
    await flush(0);
    const box = screen.getByLabelText("Заметки к уроку");
    expect(box).toHaveValue("Повторить Flexbox");
    expect(box).toBeEnabled();
    expect(screen.getByText("17 / 5000")).toBeInTheDocument();
  });

  it("сохраняет после паузы: один запрос с полным текстом, таймер перезапускается при каждой правке", async () => {
    render(<LessonNotes lessonId="L1" />);
    await flush(0);

    type("Gri");
    await flush(400);
    type("Grid");
    await flush(400);
    type("Grid!");
    await flush(799);
    expect(puts).toEqual([]); // с последней правки прошло меньше паузы

    await flush(2);
    expect(puts).toEqual(["Grid!"]);
    expect(screen.getByText("Сохранено")).toBeInTheDocument();
  });

  it("ошибка сохранения видна, «Повторить» отправляет последний текст", async () => {
    render(<LessonNotes lessonId="L1" />);
    await flush(0);
    failPut = "Сервер недоступен";

    type("ещё");
    await flush(900);
    expect(screen.getByRole("alert")).toHaveTextContent("Сервер недоступен");

    failPut = null;
    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
    await flush(0);
    expect(puts).toEqual(["ещё"]);
    expect(screen.getByText("Сохранено")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("уход со страницы до паузы не теряет текст: он отправляется сразу, а таймер не отправит его второй раз", async () => {
    const { unmount } = render(<LessonNotes lessonId="L1" />);
    await flush(0);

    type("не потерять");
    unmount();
    await flush(0);
    expect(puts).toEqual(["не потерять"]);

    await flush(2000);
    expect(puts).toEqual(["не потерять"]);
  });

  it("если сохранять нечего, при уходе запросов нет", async () => {
    const { unmount } = render(<LessonNotes lessonId="L1" />);
    await flush(0);
    unmount();
    await flush(2000);
    expect(puts).toEqual([]);
  });

  it("ошибка загрузки показана, поле при этом доступно", async () => {
    failGet = "Урок не найден";
    render(<LessonNotes lessonId="L1" />);
    await flush(0);
    expect(screen.getByRole("alert")).toHaveTextContent("Урок не найден");
    expect(screen.getByLabelText("Заметки к уроку")).toBeEnabled();
  });
});

describe("LessonNotes: смена урока", () => {
  it("текст прежнего урока не попадает в заметку нового, даже если её загрузка не удалась", async () => {
    apiMock.mockImplementation(async (path: string, options: RequestInit = {}) => {
      if (options.method === "PUT") {
        puts.push(`${path}:${JSON.parse(String(options.body)).content}`);
        return { content: "" } as never;
      }
      if (path === "/lessons/L2/note") throw new Error("Заметка недоступна");
      return { content: "" } as never;
    });
    const { rerender, unmount } = render(<LessonNotes lessonId="L1" />);
    await flush(0);
    type("про первый урок");

    rerender(<LessonNotes lessonId="L2" />);
    await flush(0);
    expect(puts).toEqual(["/lessons/L1/note:про первый урок"]); // несохранённое ушло в свой урок
    expect(screen.getByRole("alert")).toHaveTextContent("Заметка недоступна");

    unmount();
    await flush(2000);
    expect(puts).toEqual(["/lessons/L1/note:про первый урок"]); // в L2 ничего не записано
  });
});
