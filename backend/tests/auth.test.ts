import { afterAll, describe, expect, it } from "vitest";
import speakeasy from "speakeasy";
import { auth, cleanupUsers, register, req, signFor, type TestUser } from "./helpers";

const users: TestUser[] = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

afterAll(async () => {
  await cleanupUsers(users);
});

describe("health", () => {
  it("GET /health отвечает ok", async () => {
    const res = await req().get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok" });
  });
});

describe("регистрация", () => {
  it("создаёт студента и выдаёт токен", async () => {
    const u = await reg();
    expect(u.id).toBeTruthy();
    expect(u.token).toBeTruthy();
    const me = await req().get("/v1/auth/me").set(auth(u.token));
    expect(me.status).toBe(200);
    expect(me.body.role).toBe("STUDENT");
    expect(me.body.email).toBe(u.email);
  });

  it("роль ADMIN при регистрации игнорируется (привилегии нельзя получить самому)", async () => {
    const email = `admin-attempt-${Date.now()}@test.local`;
    const res = await req().post("/v1/auth/register").send({ email, password: "secret123", fullName: "Хакер", role: "ADMIN" });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("STUDENT");
    users.push({ id: res.body.user.id, email, token: res.body.token, fullName: "Хакер" });
  });

  it("дубликат email → 409", async () => {
    const u = await reg();
    const res = await req().post("/v1/auth/register").send({ email: u.email, password: "secret123", fullName: "Дубль", role: "STUDENT" });
    expect(res.status).toBe(409);
  });

  it("неполные поля → 400", async () => {
    const res = await req().post("/v1/auth/register").send({ email: "x@test.local" });
    expect(res.status).toBe(400);
  });
});

describe("логин", () => {
  it("успешный вход возвращает токен и пользователя", async () => {
    const u = await reg();
    const res = await req().post("/v1/auth/login").send({ email: u.email, password: "secret123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.id).toBe(u.id);
  });

  it("неверный пароль → 401", async () => {
    const u = await reg();
    const res = await req().post("/v1/auth/login").send({ email: u.email, password: "wrong-pass" });
    expect(res.status).toBe(401);
  });

  it("неизвестный email → 401", async () => {
    const res = await req().post("/v1/auth/login").send({ email: `nope-${Date.now()}@test.local`, password: "secret123" });
    expect(res.status).toBe(401);
  });
});

describe("защищённые маршруты", () => {
  it("GET /v1/auth/me без токена → 401", async () => {
    const res = await req().get("/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("битый токен → 403", async () => {
    const res = await req().get("/v1/auth/me").set(auth("not-a-jwt"));
    expect(res.status).toBe(403);
  });

  it("роль читается из БД, а не из токена: подпись ADMIN не даёт прав", async () => {
    const u = await reg();
    const forged = signFor(u.id, "ADMIN");

    const me = await req().get("/v1/auth/me").set(auth(forged));
    expect(me.status).toBe(200);
    expect(me.body.role).toBe("STUDENT");

    // POST /v1/courses доступен только TEACHER/ADMIN.
    const create = await req().post("/v1/courses").set(auth(forged)).send({ title: "Мошеннический курс", description: "" });
    expect(create.status).toBe(403);
  });

  it("PATCH /v1/auth/me меняет ФИО", async () => {
    const u = await reg();
    const res = await req().patch("/v1/auth/me").set(auth(u.token)).send({ fullName: "Новое Имя" });
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe("Новое Имя");
  });
});

describe("смена пароля", () => {
  it("слишком короткий новый пароль → 400", async () => {
    const u = await reg();
    const res = await req().post("/v1/auth/change-password").set(auth(u.token)).send({ currentPassword: "secret123", newPassword: "123" });
    expect(res.status).toBe(400);
  });

  it("неверный текущий пароль → 400", async () => {
    const u = await reg();
    const res = await req().post("/v1/auth/change-password").set(auth(u.token)).send({ currentPassword: "bad", newPassword: "newpass123" });
    expect(res.status).toBe(400);
  });

  it("после смены старый пароль не работает, новый — работает", async () => {
    const u = await reg();
    const change = await req().post("/v1/auth/change-password").set(auth(u.token)).send({ currentPassword: "secret123", newPassword: "newpass123" });
    expect(change.status).toBe(200);

    const old = await req().post("/v1/auth/login").send({ email: u.email, password: "secret123" });
    expect(old.status).toBe(401);

    const fresh = await req().post("/v1/auth/login").send({ email: u.email, password: "newpass123" });
    expect(fresh.status).toBe(200);
  });
});

describe("двухфакторная аутентификация", () => {
  it("полный цикл: setup → enable → вход с кодом", async () => {
    const u = await reg();

    const setup = await req().post("/v1/auth/2fa/setup").set(auth(u.token)).send({});
    expect(setup.status).toBe(200);
    expect(setup.body.secret).toBeTruthy();
    expect(setup.body.qr).toMatch(/^data:image\//);
    const secret: string = setup.body.secret;

    const bad = await req().post("/v1/auth/2fa/enable").set(auth(u.token)).send({ code: "000000" });
    expect(bad.status).toBe(400);

    const enable = await req().post("/v1/auth/2fa/enable").set(auth(u.token)).send({ code: speakeasy.totp({ secret, encoding: "base32" }) });
    expect(enable.status).toBe(200);

    // Обычный логин теперь требует второй шаг.
    const login = await req().post("/v1/auth/login").send({ email: u.email, password: "secret123" });
    expect(login.status).toBe(200);
    expect(login.body.requires2fa).toBe(true);
    expect(login.body.pendingToken).toBeTruthy();
    expect(login.body.token).toBeUndefined();

    const verify = await req()
      .post("/v1/auth/2fa/verify-login")
      .send({ pendingToken: login.body.pendingToken, code: speakeasy.totp({ secret, encoding: "base32" }) });
    expect(verify.status).toBe(200);
    expect(verify.body.token).toBeTruthy();
    expect(verify.body.user.id).toBe(u.id);
  });

  it("verify-login с неверным кодом → 400", async () => {
    const u = await reg();
    const setup = await req().post("/v1/auth/2fa/setup").set(auth(u.token)).send({});
    await req().post("/v1/auth/2fa/enable").set(auth(u.token)).send({ code: speakeasy.totp({ secret: setup.body.secret, encoding: "base32" }) });
    const login = await req().post("/v1/auth/login").send({ email: u.email, password: "secret123" });
    const verify = await req().post("/v1/auth/2fa/verify-login").send({ pendingToken: login.body.pendingToken, code: "111111" });
    expect(verify.status).toBe(400);
  });
});

