import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AssignmentCard from "../components/AssignmentCard";
import { api } from "../api";

vi.mock("../api", () => ({
  api: vi.fn(),
  upload: vi.fn(),
  getToken: () => "token",
  API: "/v1",
}));

const apiMock = vi.mocked(api);

const assignment = {
  id: "a1",
  title: "Домашнее задание №1",
  description: "Опишите основные теги HTML",
  maxScore: 10,
  dueDate: "2026-10-10T18:00:00.000Z",
};

beforeEach(() => {
  apiMock.mockReset();
});

describe("AssignmentCard", () => {
  it("показывает название, описание и статус «Не сдано»", async () => {
    apiMock.mockResolvedValue(null);
    render(<AssignmentCard assignment={assignment} />);

    expect(screen.getByText("Домашнее задание №1")).toBeInTheDocument();
    expect(screen.getByText("Опишите основные теги HTML")).toBeInTheDocument();
    expect(await screen.findByText("Не сдано")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Сдать задание" })).toBeInTheDocument();
  });

  it("для отправленного решения показывает «На проверке» и кнопку пересдачи", async () => {
    apiMock.mockResolvedValue({ id: "s1", content: "мой ответ", status: "SUBMITTED" });
    render(<AssignmentCard assignment={assignment} />);

    expect(await screen.findByText("На проверке")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отправить заново" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("мой ответ")).toBeInTheDocument();
  });

  it("для оценённой работы показывает балл и отзыв преподавателя", async () => {
    apiMock.mockResolvedValue({ id: "s1", content: "ответ", status: "GRADED", score: 8, feedback: "Отлично" });
    render(<AssignmentCard assignment={assignment} />);

    expect(await screen.findByText("Оценка: 8/10")).toBeInTheDocument();
    expect(screen.getByText(/Отзыв преподавателя: Отлично/)).toBeInTheDocument();
  });

  it("ошибка загрузки сдачи не роняет рендер", async () => {
    apiMock.mockRejectedValue(new Error("network"));
    render(<AssignmentCard assignment={assignment} />);

    expect(screen.getByText("Домашнее задание №1")).toBeInTheDocument();
    expect(await screen.findByText("Не сдано")).toBeInTheDocument();
  });
});
