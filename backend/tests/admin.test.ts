import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/prisma";
import { auth, cleanupUsers, register, req, signFor, type TestUser } from "./helpers";

const users: TestUser[] = [];

/** Создаёт администратора прямо в БД: регистрация через API выдаёт только STUDENT/TEACHER. */
async function regAdmin(): Promise<TestUser> {
  const base = await register("TEACHER", "admin-seed");
  await prisma.user.update({ where: { id: base.id }, data: { role: "ADMIN" } });
  users.push(base);
  return base;
}

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

afterAll(async () => {
  // Записи журнала убираются внутри cleanupUsers — до удаления пользователей.
  await cleanupUsers(users);
});

describe("администрирование", () => {
  it("раздел недоступен без токена и не-админам", async () => {
    const student = await reg();

    const noToken = await req().get("/v1/admin/users");
    expect(noToken.status).toBe(401);

    const forbidden = await req().get("/v1/admin/users").set(auth(student.token));
    expect(forbidden.status).toBe(403);

    // Роль читается из БД: токен с заявленным ADMIN, но роль STUDENT — отказ.
    const forged = await req().get("/v1/admin/users").set(auth(signFor(student.id, "ADMIN")));
    expect(forged.status).toBe(403);
  });

  it("администратор видит список пользователей", async () => {
    const admin = await regAdmin();
    const res = await req().get("/v1/admin/users").set(auth(admin.token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((u: { id: string }) => u.id === admin.id)).toBe(true);
  });

  it("администратор создаёт пользователя и меняет его роль", async () => {
    const admin = await regAdmin();
    const email = `created-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.local`;

    const created = await req()
      .post("/v1/admin/users")
      .set(auth(admin.token))
      .send({ email, password: "secret123", fullName: "Новый Студент", role: "STUDENT" });
    expect(created.status).toBe(200);
    expect(created.body.role).toBe("STUDENT");
    users.push({ id: created.body.id, email, token: "", fullName: "Новый Студент" });

    const promoted = await req().patch(`/v1/admin/users/${created.body.id}/role`).set(auth(admin.token)).send({ role: "TEACHER" });
    expect(promoted.status).toBe(200);
    expect(promoted.body.role).toBe("TEACHER");
  });

  it("нельзя понизить собственную роль администратора", async () => {
    const admin = await regAdmin();
    const res = await req().patch(`/v1/admin/users/${admin.id}/role`).set(auth(admin.token)).send({ role: "STUDENT" });
    expect(res.status).toBe(400);
  });

  it("создание пользователя с занятым email → 409, с коротким паролем → 400", async () => {
    const admin = await regAdmin();
    const existing = await reg();

    const duplicate = await req()
      .post("/v1/admin/users")
      .set(auth(admin.token))
      .send({ email: existing.email, password: "secret123", fullName: "Дубль" });
    expect(duplicate.status).toBe(409);

    const short = await req()
      .post("/v1/admin/users")
      .set(auth(admin.token))
      .send({ email: `short-${Date.now()}@test.local`, password: "123", fullName: "Короткий" });
    expect(short.status).toBe(400);
  });

  it("переключение 2FA пользователя отражается в его данных", async () => {
    const admin = await regAdmin();
    const target = await reg();

    const enabled = await req().patch(`/v1/admin/users/${target.id}/2fa`).set(auth(admin.token)).send({ enabled: true });
    expect(enabled.status).toBe(200);
    expect(enabled.body.is2faEnabled).toBe(true);

    const disabled = await req().patch(`/v1/admin/users/${target.id}/2fa`).set(auth(admin.token)).send({ enabled: false });
    expect(disabled.body.is2faEnabled).toBe(false);
  });

  it("журнал безопасности наполняется действиями администратора", async () => {
    const admin = await regAdmin();
    await req().patch(`/v1/admin/users/${(await reg()).id}/2fa`).set(auth(admin.token)).send({ enabled: true });

    const res = await req().get("/v1/admin/audit").set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty("action");
    expect(res.body[0]).toHaveProperty("at");
  });
});
