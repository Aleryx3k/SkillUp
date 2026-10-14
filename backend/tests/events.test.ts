import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/prisma";
import { auth, cleanupUsers, register, req, unique, type TestUser } from "./helpers";

const users: TestUser[] = [];
/** Идентификаторы событий, созданных в тестах: удаляем после прогона. */
const createdEvents: string[] = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

afterAll(async () => {
  await cleanupUsers(users);
  // События не привязаны к пользователю, поэтому убираем их явно.
  if (createdEvents.length) await prisma.event.deleteMany({ where: { id: { in: createdEvents } } });
});

describe("события", () => {
  it("список событий без токена → 401", async () => {
    const res = await req().get("/v1/events");
    expect(res.status).toBe(401);
  });

  it("сид создал события, у них есть вместимость и число записавшихся", async () => {
    const student = await reg();
    const res = await req().get("/v1/events").set(auth(student.token));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    const limited = res.body.find((e: { capacity: number }) => e.capacity > 0);
    expect(limited).toBeTruthy();
    expect(limited.capacity).toBeGreaterThan(0);
    expect(limited.booked).toBeGreaterThanOrEqual(0);
    expect(limited.rsvped).toBe(false);
  });

  it("создание события доступно преподавателю и запрещено студенту", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();

    const denied = await req()
      .post("/v1/events")
      .set(auth(student.token))
      .send({ title: unique("Событие"), startAt: new Date().toISOString() });
    expect(denied.status).toBe(403);

    const created = await req()
      .post("/v1/events")
      .set(auth(teacher.token))
      .send({ title: unique("Событие"), kind: "хакатон", startAt: new Date().toISOString(), capacity: 5 });
    expect(created.status).toBe(200);
    expect(created.body.capacity).toBe(5);
    createdEvents.push(created.body.id);
  });

  it("создание события без названия → 400", async () => {
    const teacher = await reg("TEACHER");
    const res = await req().post("/v1/events").set(auth(teacher.token)).send({ startAt: new Date().toISOString() });
    expect(res.status).toBe(400);
  });

  it("запись на событие идемпотентна: повторный вызов отменяет её", async () => {
    const student = await reg();
    const list = await req().get("/v1/events").set(auth(student.token));
    const target = list.body.find((e: { capacity: number }) => e.capacity > 0);

    const first = await req().post(`/v1/events/${target.id}/rsvp`).set(auth(student.token));
    expect(first.status).toBe(200);
    expect(first.body.rsvped).toBe(true);

    const mine = await req().get("/v1/events").set(auth(student.token));
    expect(mine.body.find((e: { id: string }) => e.id === target.id).rsvped).toBe(true);

    const second = await req().post(`/v1/events/${target.id}/rsvp`).set(auth(student.token));
    expect(second.status).toBe(200);
    expect(second.body.rsvped).toBe(false);
  });

  it("запись на несуществующее событие → 404", async () => {
    const student = await reg();
    const res = await req().post("/v1/events/00000000-0000-4000-8000-000000000000/rsvp").set(auth(student.token));
    expect(res.status).toBe(404);
  });

  it("заполненное событие не принимает новую запись → 409", async () => {
    const teacher = await reg("TEACHER");
    const created = await req()
      .post("/v1/events")
      .set(auth(teacher.token))
      .send({ title: unique("Тесный эфир"), startAt: new Date().toISOString(), capacity: 1 });
    expect(created.status).toBe(200);
    createdEvents.push(created.body.id);

    // Занимаем единственное место, затем пробуем записаться вторым студентом.
    const first = await reg();
    const second = await reg();
    const taken = await req().post(`/v1/events/${created.body.id}/rsvp`).set(auth(first.token));
    expect(taken.status).toBe(200);

    const res = await req().post(`/v1/events/${created.body.id}/rsvp`).set(auth(second.token));
    expect(res.status).toBe(409);
    expect(res.body.error).toContain("заполнено");
  });
});
