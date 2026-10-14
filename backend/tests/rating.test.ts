import { afterAll, describe, expect, it } from "vitest";
import { auth, cleanupUsers, register, req, type TestUser } from "./helpers";

const users: TestUser[] = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

afterAll(async () => {
  await cleanupUsers(users);
});

describe("рейтинг и XP", () => {
  it("сводка без токена → 401", async () => {
    const res = await req().get("/v1/rating/me");
    expect(res.status).toBe(401);
  });

  it("новый студент стартует с нулём XP на первом уровне", async () => {
    const student = await reg();
    const res = await req().get("/v1/rating/me").set(auth(student.token));

    expect(res.status).toBe(200);
    expect(res.body.xp.total).toBe(0);
    expect(res.body.xp.level).toBe(0);
    expect(res.body.xp.levelName).toBe("Новичок");
    expect(res.body.streak).toBe(0);
    expect(res.body.achievements.length).toBeGreaterThan(0);
    expect(res.body.achievements.every((a: { unlocked: boolean }) => a.unlocked === false)).toBe(true);
  });

  it("отметка активности создаёт серию в 1 день", async () => {
    const student = await reg();
    const res = await req().post("/v1/me/activity").set(auth(student.token));

    expect(res.status).toBe(200);
    expect(res.body.streak).toBe(1);

    const summary = await req().get("/v1/rating/me").set(auth(student.token));
    expect(summary.body.streak).toBe(1);
    // Последний элемент недели — сегодняшний день.
    expect(summary.body.week[summary.body.week.length - 1]).toBe(true);
  });

  it("выполнение задания практики даёт XP и отмечается выполненным", async () => {
    const student = await reg();

    const before = await req().get("/v1/rating/me").set(auth(student.token));
    expect(before.body.xp.lab).toBe(0);

    const done = await req().post("/v1/lab/tasks/pz/complete").set(auth(student.token));
    expect(done.status).toBe(200);
    expect(done.body.alreadyDone).toBe(false);
    expect(done.body.rewardXp).toBeGreaterThan(0);
    expect(done.body.xp.lab).toBeGreaterThan(0);

    // Повторная отправка не начисляет XP второй раз.
    const again = await req().post("/v1/lab/tasks/pz/complete").set(auth(student.token));
    expect(again.status).toBe(200);
    expect(again.body.alreadyDone).toBe(true);
    expect(again.body.rewardXp).toBe(0);
    expect(again.body.xp.lab).toBe(done.body.xp.lab);

    const tasks = await req().get("/v1/lab/tasks").set(auth(student.token));
    const puzzle = tasks.body.find((t: { code: string }) => t.code === "pz");
    expect(puzzle.completed).toBe(true);
    expect(tasks.body.find((t: { code: string }) => t.code === "bg").completed).toBe(false);
  });

  it("выполнение неизвестного задания → 404", async () => {
    const student = await reg();
    const res = await req().post("/v1/lab/tasks/nope/complete").set(auth(student.token));
    expect(res.status).toBe(404);
  });

  it("таблица лидеров содержит студента и его место", async () => {
    const student = await reg();
    const res = await req().get("/v1/rating").set(auth(student.token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.rows)).toBe(true);
    expect(res.body.myRank).toBeGreaterThan(0);
    expect(res.body.rows.some((r: { userId: string }) => r.userId === student.id)).toBe(true);
    // Ранги идут подряд, начиная с 1.
    expect(res.body.rows[0].rank).toBe(1);
  });

  it("достижения остаются закрытыми, пока нет прогресса", async () => {
    const student = await reg();
    const summary = await req().get("/v1/rating/me").set(auth(student.token));

    // «Первый урок» требует завершённого урока: задание практики его не открывает.
    const firstLesson = summary.body.achievements.find((a: { code: string }) => a.code === "first_lesson");
    expect(firstLesson.unlocked).toBe(false);

    // А вот два задания практики открывают достижение «Практик».
    await req().post("/v1/lab/tasks/pz/complete").set(auth(student.token));
    await req().post("/v1/lab/tasks/bg/complete").set(auth(student.token));

    const after = await req().get("/v1/rating/me").set(auth(student.token));
    expect(after.body.achievements.find((a: { code: string }) => a.code === "practitioner").unlocked).toBe(true);
    expect(after.body.xp.lab).toBe(50);
  });
});
