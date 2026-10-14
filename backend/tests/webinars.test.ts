import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth, cleanupCourses, cleanupUsers, register, req, webinarFixture, type TestUser } from "./helpers";
import { storage } from "../src/services/storage";

/**
 * Тесты спринта 3: доступ к вебинару, посещаемость, отчёт, история чата, запись.
 * Тесты в файле выполняются последовательно и образуют сценарий:
 * доступ → вход участника → накопление времени → отчёт → запись.
 */
let teacher: TestUser;
let student: TestUser;
let outsider: TestUser;
let otherTeacher: TestUser;
let course: { id: string; title: string };
let webinar: { id: string; roomName: string; title: string };

beforeAll(async () => {
  const fx = await webinarFixture();
  teacher = fx.teacher;
  student = fx.student;
  outsider = fx.outsider;
  course = fx.course;
  webinar = fx.webinar;
  otherTeacher = await register("TEACHER", "other-teacher");
}, 30_000);

afterAll(async () => {
  try {
    await storage.deletePrefix(`recordings/${webinar.id}`);
  } catch {
    /* файл мог не создаться */
  }
  await cleanupUsers([teacher, student, outsider, otherTeacher]);
  await cleanupCourses([course]);
});

describe("доступ к вебинару", () => {
  it("создание вебинара студентом → 403", async () => {
    const res = await req()
      .post("/v1/webinars")
      .set(auth(student.token))
      .send({ courseId: course.id, title: "x", startTime: new Date().toISOString(), endTime: new Date().toISOString() });
    expect(res.status).toBe(403);
  });

  it("создание вебинара без токена → 401", async () => {
    const res = await req().post("/v1/webinars").send({ courseId: course.id, title: "x" });
    expect(res.status).toBe(401);
  });

  it("детали: без токена → 401, несуществующий вебинар → 404", async () => {
    const noAuth = await req().get(`/v1/webinars/${webinar.id}`);
    expect(noAuth.status).toBe(401);

    const missing = await req().get(`/v1/webinars/00000000-0000-4000-8000-000000000000`).set(auth(teacher.token));
    expect(missing.status).toBe(404);
  });

  it("детали: чужой студент и чужой преподаватель → 403", async () => {
    const asOutsider = await req().get(`/v1/webinars/${webinar.id}`).set(auth(outsider.token));
    expect(asOutsider.status).toBe(403);

    const asOtherTeacher = await req().get(`/v1/webinars/${webinar.id}`).set(auth(otherTeacher.token));
    expect(asOtherTeacher.status).toBe(403);
  });

  it("детали: участник видит вебинар без права модерации, ведущий — с правом", async () => {
    const asStudent = await req().get(`/v1/webinars/${webinar.id}`).set(auth(student.token));
    expect(asStudent.status).toBe(200);
    expect(asStudent.body.id).toBe(webinar.id);
    expect(asStudent.body.roomName).toBe(webinar.roomName);
    expect(asStudent.body.canModerate).toBe(false);
    expect(asStudent.body.activeAttendees).toBe(0);
    expect(asStudent.body.maxAttendees).toBeGreaterThan(0);

    const asTeacher = await req().get(`/v1/webinars/${webinar.id}`).set(auth(teacher.token));
    expect(asTeacher.status).toBe(200);
    expect(asTeacher.body.canModerate).toBe(true);
  });

  it("Jitsi-токен: участник получает комнату, чужой → 403", async () => {
    const ok = await req().get(`/v1/webinars/${webinar.id}/token`).set(auth(student.token));
    expect(ok.status).toBe(200);
    expect(ok.body.roomName).toBe(webinar.roomName);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.isTeacher).toBe(false);

    const denied = await req().get(`/v1/webinars/${webinar.id}/token`).set(auth(outsider.token));
    expect(denied.status).toBe(403);
  });
});

describe("посещаемость", () => {
  it("первый вход участника → 201, повторный — 200; чужой → 403", async () => {
    const first = await req().post(`/v1/webinars/${webinar.id}/attendance`).set(auth(student.token)).send({});
    expect(first.status).toBe(201);
    expect(first.body.attendanceId).toBeTruthy();
    expect(first.body.durationSec).toBe(0);

    const again = await req().post(`/v1/webinars/${webinar.id}/attendance`).set(auth(student.token)).send({});
    expect(again.status).toBe(200);
    expect(again.body.attendanceId).toBe(first.body.attendanceId);

    const denied = await req().post(`/v1/webinars/${webinar.id}/attendance`).set(auth(outsider.token)).send({});
    expect(denied.status).toBe(403);

    const missing = await req()
      .post(`/v1/webinars/00000000-0000-4000-8000-000000000000/attendance`)
      .set(auth(student.token))
      .send({});
    expect(missing.status).toBe(404);
  });

  it("heartbeat накапливает длительность, выход фиксирует leftAt", async () => {
    // Ждём >1с, чтобы повторный heartbeat гарантированно добавил секунды.
    await new Promise((r) => setTimeout(r, 1_100));

    const beat = await req().post(`/v1/webinars/${webinar.id}/attendance`).set(auth(student.token)).send({});
    expect(beat.status).toBe(200);
    expect(beat.body.durationSec).toBeGreaterThanOrEqual(1);

    const leave = await req().post(`/v1/webinars/${webinar.id}/attendance/leave`).set(auth(student.token)).send({});
    expect(leave.status).toBe(200);
    expect(leave.body.ok).toBe(true);
    expect(leave.body.durationSec).toBeGreaterThanOrEqual(1);

    // Выход без записи — идемпотентен.
    const leaveAgain = await req().post(`/v1/webinars/${webinar.id}/attendance/leave`).set(auth(outsider.token)).send({});
    expect(leaveAgain.status).toBe(200);
    expect(leaveAgain.body.ok).toBe(true);
  });
});

describe("отчёт о посещаемости", () => {
  it("недоступен участникам и чужим преподавателям", async () => {
    const asStudent = await req().get(`/v1/webinars/${webinar.id}/report`).set(auth(student.token));
    expect(asStudent.status).toBe(403);

    const asOutsider = await req().get(`/v1/webinars/${webinar.id}/report`).set(auth(outsider.token));
    expect(asOutsider.status).toBe(403);

    const asOtherTeacher = await req().get(`/v1/webinars/${webinar.id}/report`).set(auth(otherTeacher.token));
    expect(asOtherTeacher.status).toBe(403);
  });

  it("ведущий получает участников и сводку", async () => {
    const res = await req().get(`/v1/webinars/${webinar.id}/report`).set(auth(teacher.token));
    expect(res.status).toBe(200);

    expect(res.body.webinar.id).toBe(webinar.id);
    expect(res.body.summary.invited).toBe(1); // записан только student
    expect(res.body.summary.totalParticipants).toBe(1);
    expect(res.body.summary.attendedCount).toBe(1); // durationSec > 0 после heartbeat
    expect(res.body.summary.avgDurationSec).toBeGreaterThanOrEqual(1);

    const row = res.body.participants.find((p: { email: string }) => p.email === student.email);
    expect(row).toBeTruthy();
    expect(row.attended).toBe(true);
    expect(row.durationSec).toBeGreaterThanOrEqual(1);
    expect(row.leftAt).toBeTruthy();
    expect(row.role).toBe("STUDENT");
  });
});

describe("история чата", () => {
  it("участникам доступна, чужим — нет", async () => {
    const ok = await req().get(`/v1/webinars/${webinar.id}/messages`).set(auth(student.token));
    expect(ok.status).toBe(200);
    expect(Array.isArray(ok.body)).toBe(true);

    const denied = await req().get(`/v1/webinars/${webinar.id}/messages`).set(auth(outsider.token));
    expect(denied.status).toBe(403);

    const missing = await req().get(`/v1/webinars/00000000-0000-4000-8000-000000000000/messages`).set(auth(teacher.token));
    expect(missing.status).toBe(404);
  });
});

describe("запись вебинара", () => {
  it("участник не может загрузить запись → 403", async () => {
    const res = await req()
      .post(`/v1/webinars/${webinar.id}/recording`)
      .set(auth(student.token))
      .attach("file", Buffer.from("fake-video"), { filename: "rec.mp4", contentType: "video/mp4" });
    expect(res.status).toBe(403);
  });

  it("ведущий загружает, участник читает ссылку, чужой преподаватель не удаляет", async () => {
    const upload = await req()
      .post(`/v1/webinars/${webinar.id}/recording`)
      .set(auth(teacher.token))
      .attach("file", Buffer.from("fake-video-bytes"), { filename: "rec.mp4", contentType: "video/mp4" });
    expect(upload.status).toBe(200);
    expect(upload.body.ok).toBe(true);
    expect(upload.body.recordingUrl).toBeTruthy();

    const read = await req().get(`/v1/webinars/${webinar.id}/recording`).set(auth(student.token));
    expect(read.status).toBe(200);
    expect(read.body.recordingUrl).toBeTruthy();

    const deniedDelete = await req().delete(`/v1/webinars/${webinar.id}/recording`).set(auth(otherTeacher.token));
    expect(deniedDelete.status).toBe(403);
  });

  it("после удаления ссылка исчезает", async () => {
    const del = await req().delete(`/v1/webinars/${webinar.id}/recording`).set(auth(teacher.token));
    expect(del.status).toBe(200);
    expect(del.body.ok).toBe(true);

    const read = await req().get(`/v1/webinars/${webinar.id}/recording`).set(auth(student.token));
    expect(read.status).toBe(200);
    expect(read.body.recordingUrl).toBeNull();
  });
});

describe("опрос вебинара", () => {
  it("до голосования опрос пуст, голос участника меняет проценты", async () => {
    const before = await req().get(`/v1/webinars/${webinar.id}/poll`).set(auth(student.token));
    expect(before.status).toBe(200);
    expect(before.body.options).toHaveLength(3);
    expect(before.body.total).toBe(0);
    expect(before.body.myVote).toBeNull();

    const voted = await req()
      .post(`/v1/webinars/${webinar.id}/poll`)
      .set(auth(student.token))
      .send({ optionIndex: 1 });
    expect(voted.status).toBe(200);
    expect(voted.body.myVote).toBe(1);
    expect(voted.body.counts[1]).toBe(1);
    expect(voted.body.percentages[1]).toBe(100);

    // Повторное голосование перезаписывает выбор, а не добавляет второй голос.
    const changed = await req()
      .post(`/v1/webinars/${webinar.id}/poll`)
      .set(auth(student.token))
      .send({ optionIndex: 2 });
    expect(changed.body.myVote).toBe(2);
    expect(changed.body.total).toBe(1);
    expect(changed.body.counts[1]).toBe(0);
    expect(changed.body.counts[2]).toBe(1);
  });

  it("некорректный вариант → 400", async () => {
    const res = await req()
      .post(`/v1/webinars/${webinar.id}/poll`)
      .set(auth(student.token))
      .send({ optionIndex: 7 });
    expect(res.status).toBe(400);
  });

  it("посторонний без записи на курс не может ни читать, ни голосовать", async () => {
    const read = await req().get(`/v1/webinars/${webinar.id}/poll`).set(auth(outsider.token));
    expect(read.status).toBe(403);

    const vote = await req()
      .post(`/v1/webinars/${webinar.id}/poll`)
      .set(auth(outsider.token))
      .send({ optionIndex: 0 });
    expect(vote.status).toBe(403);
  });

  it("ведущий видит общий итог голосования", async () => {
    const res = await req().get(`/v1/webinars/${webinar.id}/poll`).set(auth(teacher.token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.counts).toHaveLength(3);
  });
});
