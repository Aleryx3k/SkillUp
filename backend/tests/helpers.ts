import "dotenv/config";
import http from "http";
import type { AddressInfo } from "net";
import request from "supertest";
import type { Express } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { createApp, createServer } from "../src/app";
import { prisma } from "../src/prisma";

/** Единственное приложение для HTTP-тестов (supertest поднимает его на ephemeral-порту). */
export const app: Express = createApp();

/** Обёртка supertest для коротких вызовов: `req().get("/v1/courses").set(auth(token))`. */
export const req = () => request(app);

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export function unique(prefix: string): string {
  return `${prefix}-${Date.now()}-${randomUUID().slice(0, 6)}`;
}

export interface TestUser {
  id: string;
  email: string;
  token: string;
  fullName: string;
}

/** Регистрирует пользователя через API и возвращает его токен. */
export async function register(role: "STUDENT" | "TEACHER", prefix = "user"): Promise<TestUser> {
  const email = `${unique(prefix)}@test.local`;
  const fullName = unique("Тест");
  const res = await req().post("/v1/auth/register").send({ email, password: "secret123", fullName, role });
  if (res.status !== 200) {
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { id: res.body.user.id, email, token: res.body.token, fullName };
}

/** Токен, подписанный напрямую: нужен, чтобы проверить, что роль читается из БД, а не из токена. */
export function signFor(userId: string, claimedRole = "ADMIN"): string {
  return jwt.sign({ id: userId, role: claimedRole }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
}

export async function createCourse(teacherToken: string, title = unique("Курс")): Promise<{ id: string; title: string }> {
  const res = await req().post("/v1/courses").set(auth(teacherToken)).send({ title, description: "тестовый курс" });
  if (res.status !== 200) throw new Error(`createCourse failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { id: res.body.id, title: res.body.title };
}

export async function enroll(studentToken: string, courseId: string): Promise<void> {
  const res = await req().post(`/v1/courses/${courseId}/enroll`).set(auth(studentToken)).send({});
  if (res.status !== 200) throw new Error(`enroll failed: ${res.status} ${JSON.stringify(res.body)}`);
}

export interface TestWebinar {
  id: string;
  roomName: string;
  title: string;
}

export async function createWebinar(teacherToken: string, courseId: string): Promise<TestWebinar> {
  const title = unique("Вебинар");
  const res = await req()
    .post("/v1/webinars")
    .set(auth(teacherToken))
    .send({ courseId, title, startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600_000).toISOString() });
  if (res.status !== 200) throw new Error(`createWebinar failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { id: res.body.id, roomName: res.body.roomName, title };
}

/** Полный набор сущностей для тестов вебинара: ведущий, участник (записан на курс), вебинар. */
export async function webinarFixture() {
  const teacher = await register("TEACHER", "teacher");
  const student = await register("STUDENT", "student");
  const outsider = await register("STUDENT", "outsider");
  const course = await createCourse(teacher.token);
  await enroll(student.token, course.id);
  const webinar = await createWebinar(teacher.token, course.id);
  return { teacher, student, outsider, course, webinar };
}

/** Удаляет тестовых пользователей — каскадом уходят записи на курсы, вебинары, посещаемость и сообщения чата. */
export async function cleanupUsers(users: Array<{ id: string } | undefined | null>): Promise<void> {
  const ids = users.filter(Boolean).map((u) => u!.id);
  if (!ids.length) return;
  // Журнал ссылается на пользователя с ON DELETE SET NULL — убираем записи
  // до удаления, иначе они останутся в разделе с пустым пользователем.
  await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

/** Удаляет тестовые курсы (каскадом убирает вебинары и записи). */
export async function cleanupCourses(courses: Array<{ id: string } | undefined | null>): Promise<void> {
  const ids = courses.filter(Boolean).map((c) => c!.id);
  if (ids.length) await prisma.course.deleteMany({ where: { id: { in: ids } } });
}

/** Отдельный HTTP-сервер с WebSocket-хабом для WS-тестов (свой порт, свой module-state в своём процессе). */
export async function startWsServer(): Promise<{ port: number; url: string; close: () => Promise<void> }> {
  const server: http.Server = createServer();
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  return {
    port,
    url: `ws://127.0.0.1:${port}/ws`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
