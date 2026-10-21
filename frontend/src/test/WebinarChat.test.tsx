import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WebinarChat from "../components/WebinarChat";
import { api } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  getToken: () => "jwt-token",
  API: "/v1",
}));

const apiMock = vi.mocked(api);

/** Управляемая заглушка WebSocket: тесты сами открывают соединение и подсовывают сообщения. */
class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  readyState = 0; // 0 = CONNECTING, 1 = OPEN — компонент проверяет readyState перед отправкой
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  sent: Array<Record<string, unknown>> = [];

  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: string): void {
    this.sent.push(JSON.parse(data));
  }

  close(): void {
    this.readyState = 3;
    this.onclose?.();
  }

  open(): void {
    this.readyState = 1;
    this.onopen?.();
  }

  emit(payload: Record<string, unknown>): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
}

const lastSocket = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1];

/** Открывает последний сокет и ждёт, пока join уйдёт на сервер. */
async function connectAndJoin(): Promise<FakeWebSocket> {
  await waitFor(() => expect(FakeWebSocket.instances.length).toBeGreaterThan(0));
  const ws = lastSocket();
  act(() => ws.open());
  await waitFor(() => expect(ws.sent[0]).toMatchObject({ type: "join" }));
  return ws;
}

beforeEach(() => {
  FakeWebSocket.instances = [];
  apiMock.mockReset();
  apiMock.mockResolvedValue([]);
  vi.stubGlobal("WebSocket", FakeWebSocket);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WebinarChat", () => {
  it("при открытии отправляет join с комнатой, именем и токеном", async () => {
    render(<WebinarChat roomName="room-42" userName="Вася" role="STUDENT" />);
    const ws = await connectAndJoin();

    expect(ws.url).toContain("/ws");
    expect(ws.sent[0]).toMatchObject({ type: "join", room: "room-42", name: "Вася", token: "jwt-token" });
    expect(await screen.findByRole("button", { name: "Отправить" })).toBeEnabled();
  });

  it("показывает пустое состояние, пока сообщений нет", async () => {
    render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" />);
    await connectAndJoin();
    expect(await screen.findByText(/Сообщений пока нет/)).toBeInTheDocument();
  });

  it("загружает историю чата из API", async () => {
    apiMock.mockResolvedValue([{ id: "h1", from: "Преподаватель", role: "TEACHER", text: "старое сообщение", at: "2026-10-01T10:00:00Z", deleted: false }]);
    render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" webinarId="w1" />);
    expect(await screen.findByText("старое сообщение")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/webinars/w1/messages");
  });

  it("входящее WS-сообщение отображается в ленте", async () => {
    render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" />);
    const ws = await connectAndJoin();

    act(() => ws.emit({ type: "chat", id: "m1", from: "Петя", role: "STUDENT", text: "привет всем", at: "" }));
    expect(await screen.findByText("привет всем")).toBeInTheDocument();
    expect(screen.getByText(/Петя/)).toBeInTheDocument();
  });

  it("отправка формы уходит в WebSocket как message", async () => {
    render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" />);
    const ws = await connectAndJoin();

    await userEvent.type(screen.getByPlaceholderText("Сообщение..."), "моё сообщение");
    await userEvent.click(screen.getByRole("button", { name: "Отправить" }));

    expect(ws.sent).toContainEqual(expect.objectContaining({ type: "message", room: "room-1", text: "моё сообщение" }));
    expect(screen.getByPlaceholderText("Сообщение...")).toHaveValue("");
  });

  it("teacher видит кнопки модерации над участником, student — нет", async () => {
    const teacherView = render(<WebinarChat roomName="room-1" userName="Вася" role="TEACHER" />);
    const ws = await connectAndJoin();
    act(() => ws.emit({ type: "presence", count: 2, users: [{ id: "u2", name: "Студент", role: "STUDENT" }] }));

    expect(await teacherView.findByRole("button", { name: "mute" })).toBeInTheDocument();
    expect(teacherView.getByRole("button", { name: "ban" })).toBeInTheDocument();

    teacherView.unmount();
    ws.close();

    const studentView = render(<WebinarChat roomName="room-2" userName="Вася" role="STUDENT" />);
    const ws2 = await connectAndJoin();
    act(() => ws2.emit({ type: "presence", count: 2, users: [{ id: "u3", name: "Друг", role: "STUDENT" }] }));
    await waitFor(() => expect(studentView.getByText("Друг")).toBeInTheDocument());
    expect(studentView.queryByRole("button", { name: "mute" })).not.toBeInTheDocument();
  });

  it("команда удаления скрывает сообщение модератором", async () => {
    render(<WebinarChat roomName="room-1" userName="Вася" role="TEACHER" />);
    const ws = await connectAndJoin();

    act(() => ws.emit({ type: "chat", id: "m9", from: "Спамер", role: "STUDENT", text: "спам", at: "" }));
    expect(await screen.findByText("спам")).toBeInTheDocument();

    act(() => ws.emit({ type: "mod", action: "delete", messageId: "m9", by: "Вася" }));
    expect(await screen.findByText("сообщение удалено модератором")).toBeInTheDocument();
    expect(screen.queryByText("спам")).not.toBeInTheDocument();
  });

  it("ошибки сервера показываются уведомлением", async () => {
    render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" />);
    const ws = await connectAndJoin();

    act(() => ws.emit({ type: "error", text: "Слишком часто. Подождите немного." }));
    expect(await screen.findByText("Слишком часто. Подождите немного.")).toBeInTheDocument();
  });

  it("после обрыва переподключается, повторно входит в комнату и подтягивает историю; после размонтирования не пытается", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { unmount } = render(<WebinarChat roomName="room-1" userName="Вася" role="STUDENT" webinarId="w1" />);
      const first = await connectAndJoin();
      expect(apiMock).toHaveBeenCalledTimes(1);

      act(() => first.close()); // сервер перезапустился
      expect(await screen.findByText(/переподключение/)).toBeInTheDocument();
      expect(FakeWebSocket.instances).toHaveLength(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500); // первая пауза ≤ 1,25 с
      });
      expect(FakeWebSocket.instances).toHaveLength(2);
      const second = lastSocket();
      act(() => second.open());
      expect(second.sent[0]).toMatchObject({ type: "join", room: "room-1", token: "jwt-token" });
      expect(apiMock).toHaveBeenCalledTimes(2); // история перезагружена
      expect(await screen.findByText(/онлайн/)).toBeInTheDocument();

      unmount();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });
      expect(FakeWebSocket.instances).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
