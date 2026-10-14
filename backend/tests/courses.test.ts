import { afterAll, describe, expect, it } from "vitest";
import { auth, cleanupUsers, createCourse, enroll, register, req, unique, type TestUser } from "./helpers";

const users: TestUser[] = [];
const courses: Array<{ id: string; title: string }> = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

async function course(teacherToken: string) {
  const c = await createCourse(teacherToken);
  courses.push(c);
  return c;
}

afterAll(async () => {
  await cleanupUsers(users);
});

describe("курсы", () => {
  it("список курсов без токена → 401", async () => {
    const res = await req().get("/v1/courses");
    expect(res.status).toBe(401);
  });

  it("создание курса студентом → 403", async () => {
    const student = await reg();
    const res = await req().post("/v1/courses").set(auth(student.token)).send({ title: unique("Курс"), description: "" });
    expect(res.status).toBe(403);
  });

  it("создание курса преподавателем → 200, курс появляется в списке", async () => {
    const teacher = await reg("TEACHER");
    const title = unique("Алгебра");
    const created = await req().post("/v1/courses").set(auth(teacher.token)).send({ title, description: "описание" });
    expect(created.status).toBe(200);
    expect(created.body.id).toBeTruthy();
    expect(created.body.title).toBe(title);
    courses.push({ id: created.body.id, title });

    const list = await req().get("/v1/courses").set(auth(teacher.token));
    expect(list.status).toBe(200);
    expect(list.body.some((c: { id: string }) => c.id === created.body.id)).toBe(true);
  });

  it("детали курса: 200 для существующего, 404 для несуществующего", async () => {
    const teacher = await reg("TEACHER");
    const c = await course(teacher.token);

    const ok = await req().get(`/v1/courses/${c.id}`).set(auth(teacher.token));
    expect(ok.status).toBe(200);
    expect(ok.body.title).toBe(c.title);

    const missing = await req().get(`/v1/courses/${randomUuid()}`).set(auth(teacher.token));
    expect(missing.status).toBe(404);
  });

  it("запись на курс идемпотентна (upsert)", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const c = await course(teacher.token);

    const first = await req().post(`/v1/courses/${c.id}/enroll`).set(auth(student.token)).send({});
    expect(first.status).toBe(200);

    const second = await req().post(`/v1/courses/${c.id}/enroll`).set(auth(student.token)).send({});
    expect(second.status).toBe(200);
    expect(second.body.id).toBe(first.body.id);

    const mine = await req().get("/v1/me/enrollments").set(auth(student.token));
    expect(mine.status).toBe(200);
    expect(mine.body.filter((e: { course: { id: string } }) => e.course.id === c.id)).toHaveLength(1);
  });

  it("аналитика курса недоступна студенту → 403", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const c = await course(teacher.token);

    const res = await req().get(`/v1/analytics/course/${c.id}`).set(auth(student.token));
    expect(res.status).toBe(403);
  });
});

function randomUuid(): string {
  return "00000000-0000-4000-8000-000000000000";
}

describe("форум", () => {
  it("студент создаёт тему, преподаватель отмечает её решённой", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const c = await course(teacher.token);
    await enroll(student.token, c.id);

    const created = await req()
      .post(`/v1/forum/${c.id}`)
      .set(auth(student.token))
      .send({ title: unique("Вопрос"), content: "Как сделать сетку?" });
    expect(created.status).toBe(200);
    const threadId = created.body.id;

    const list = await req().get(`/v1/forum/${c.id}`).set(auth(student.token));
    expect(list.status).toBe(200);
    const thread = list.body.find((t: { id: string }) => t.id === threadId);
    expect(thread).toBeTruthy();
    expect(thread.isResolved).toBe(false);
    expect(thread.author).toBe(student.fullName);
    expect(thread.replies).toHaveLength(1);

    // Отметить решённым студент не может — только преподаватель или админ.
    const denied = await req().post(`/v1/forum/thread/${threadId}/resolve`).set(auth(student.token)).send({});
    expect(denied.status).toBe(403);

    const ok = await req().post(`/v1/forum/thread/${threadId}/resolve`).set(auth(teacher.token)).send({});
    expect(ok.status).toBe(200);
    expect(ok.body.isResolved).toBe(true);

    const after = await req().get(`/v1/forum/${c.id}`).set(auth(student.token));
    expect(after.body.find((t: { id: string }) => t.id === threadId).isResolved).toBe(true);

    // Повторный вызов снимает отметку (переключатель).
    const toggled = await req().post(`/v1/forum/thread/${threadId}/resolve`).set(auth(teacher.token)).send({});
    expect(toggled.body.isResolved).toBe(false);
  });
});
