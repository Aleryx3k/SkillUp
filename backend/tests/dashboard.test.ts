import { afterAll, describe, expect, it } from "vitest";
import { auth, cleanupUsers, createCourse, enroll, register, req, type TestUser } from "./helpers";

const users: TestUser[] = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

afterAll(async () => {
  await cleanupUsers(users);
});

describe("кабинет", () => {
  it("сводка кабинета без токена → 401", async () => {
    const res = await req().get("/v1/me/dashboard");
    expect(res.status).toBe(401);
  });

  it("сводка кабинета содержит курсы, рейтинг и статистику", async () => {
    const student = await reg();
    const res = await req().get("/v1/me/dashboard").set(auth(student.token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.courses)).toBe(true);
    expect(res.body.rating.xp.total).toBe(0);
    expect(res.body.stats).toHaveProperty("avgProgress");
    expect(res.body.upcomingWebinar === null || typeof res.body.upcomingWebinar === "object").toBe(true);
  });

  it("курсы кабинета содержат плоский список уроков и прогресс", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const course = await createCourse(teacher.token);
    await enroll(student.token, course.id);

    const res = await req().get("/v1/me/courses").set(auth(student.token));
    expect(res.status).toBe(200);

    const mine = res.body.find((c: { id: string }) => c.id === course.id);
    expect(mine).toBeTruthy();
    expect(Array.isArray(mine.lessons)).toBe(true);
    expect(mine.progress).toBe(0);
    expect(mine.enrolled).toBe(true);
  });

  it("заметка к уроку создаётся и обновляется", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const course = await createCourse(teacher.token);
    await enroll(student.token, course.id);

    // Урок создаётся внутри модуля, поэтому сначала добавляем модуль курсу.
    const module = await req()
      .post(`/v1/courses/${course.id}/modules`)
      .set(auth(teacher.token))
      .send({ title: "Модуль для заметки" });
    expect(module.status).toBe(200);

    const lesson = await req()
      .post(`/v1/modules/${module.body.id}/lessons`)
      .set(auth(teacher.token))
      .send({ title: "Урок для заметки", content: "Текст урока" });
    expect(lesson.status).toBe(200);
    const lessonId = lesson.body.id;

    const empty = await req().get(`/v1/lessons/${lessonId}/note`).set(auth(student.token));
    expect(empty.status).toBe(200);
    expect(empty.body.content).toBe("");

    const saved = await req().put(`/v1/lessons/${lessonId}/note`).set(auth(student.token)).send({ content: "Пересмотреть циклы" });
    expect(saved.status).toBe(200);
    expect(saved.body.content).toBe("Пересмотреть циклы");

    const updated = await req().put(`/v1/lessons/${lessonId}/note`).set(auth(student.token)).send({ content: "Разобрал while" });
    expect(updated.body.content).toBe("Разобрал while");

    const read = await req().get(`/v1/lessons/${lessonId}/note`).set(auth(student.token));
    expect(read.body.content).toBe("Разобрал while");
  });

  it("настройки кабинета сохраняют ник, тему и виджеты", async () => {
    const student = await reg();

    const patched = await req()
      .patch("/v1/me/preferences")
      .set(auth(student.token))
      .send({ nick: "Аня", theme: "dark", city: "Казань", widgets: { wx: 0, st: 1, top: 1, ev: 0 } });
    expect(patched.status).toBe(200);
    expect(patched.body.nick).toBe("Аня");
    expect(patched.body.theme).toBe("dark");
    expect(patched.body.city).toBe("Казань");
    expect(patched.body.widgets.wx).toBe(0);

    const read = await req().get("/v1/me/preferences").set(auth(student.token));
    expect(read.body.nick).toBe("Аня");
    expect(read.body.theme).toBe("dark");
  });

  it("недопустимая тема откатывается к «авто»", async () => {
    const student = await reg();
    const res = await req().patch("/v1/me/preferences").set(auth(student.token)).send({ theme: "neon" });
    expect(res.status).toBe(200);
    expect(res.body.theme).toBe("auto");
  });
});
