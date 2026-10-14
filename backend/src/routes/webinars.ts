import { Router } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { uploadRecording } from "../middleware/upload";
import { storage } from "../services/storage";
import { Notifications } from "../services/notifications";
import { JitsiWebinarManager } from "../services/jitsiService";

export const webinarsRouter = Router();

type UploadedFile = { path: string; originalname: string; filename: string; mimetype: string };
const fileOf = (req: AuthRequest) => (req as AuthRequest & { file?: UploadedFile }).file;
const extOf = (name: string) => path.extname(name).toLowerCase() || ".mp4";

/** Лимит одновременных зрителей вебинара (по ТЗ — до 500). */
const MAX_ATTENDEES = 500;
// Варианты ответа опроса «понятно ли объяснение» — общие для всех вебинаров.
export const POLL_OPTIONS = ["Да, понятно", "Частично", "Нужен разбор"];
/** Максимальный шаг между heartbeat'ами, учитываемый в длительности (защита от «зависших» вкладок). */
const HEARTBEAT_CAP_SEC = 120;
const ACTIVE_WINDOW_MS = 3 * 60 * 1000;

type WebinarRow = {
  id: string;
  courseId: string;
  teacherId: string;
  title: string;
  roomName: string;
  startTime: Date;
  endTime: Date;
  isLive: boolean;
  recordingS3Key: string | null;
};

const isPrivileged = (w: WebinarRow, userId: string, role: string) => role === "ADMIN" || w.teacherId === userId;

async function loadWebinar(id: string): Promise<WebinarRow | null> {
  return prisma.webinar.findUnique({ where: { id } });
}

/** Доступ к вебинару: преподаватель/админ или записанный на курс студент. */
async function canAccess(w: WebinarRow, userId: string, role: string): Promise<boolean> {
  if (isPrivileged(w, userId, role)) return true;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: w.courseId } },
  });
  return !!enrollment;
}

// --- Базовые роуты ---

webinarsRouter.get("/webinars", authenticateToken, async (_req: AuthRequest, res) => {
  const webinars = await prisma.webinar.findMany({
    include: {
      course: { select: { title: true } },
      teacher: { select: { fullName: true } },
    },
    orderBy: { startTime: "asc" },
  });
  res.json(webinars);
});

webinarsRouter.post("/webinars", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { courseId, title, startTime, endTime } = req.body;
  const webinar = await prisma.webinar.create({
    data: {
      courseId,
      teacherId: req.user!.id,
      title,
      roomName: `skillup-${crypto.randomBytes(6).toString("hex")}`,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
    },
  });
  await Notifications.sendCourse(
    courseId,
    {
      type: "WEBINAR_NEW",
      title: `Новый вебинар: ${title}`,
      body: `Начало: ${new Date(startTime).toLocaleString("ru-RU")}`,
      link: `/webinars/${webinar.id}`,
    },
    req.user!.id
  );
  res.json(webinar);
});

webinarsRouter.post(
  "/webinars/:id/live",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const webinar = await prisma.webinar.update({
      where: { id: req.params.id },
      data: { isLive: req.body.isLive === true },
    });
    res.json(webinar);
  }
);

webinarsRouter.get("/webinars/:id/token", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  const privileged = isPrivileged(webinar, req.user!.id, req.user!.role);
  const token = JitsiWebinarManager.generateWebinarToken(
    { id: user!.id, name: user!.fullName, email: user!.email },
    webinar.roomName,
    privileged
  );
  res.json({
    token,
    roomName: webinar.roomName,
    domain: process.env.JITSI_DOMAIN || "meet.jit.si",
    isTeacher: privileged,
    recordingUrl: webinar.recordingS3Key ? storage.publicUrl(webinar.recordingS3Key) : null,
    isLive: webinar.isLive,
  });
});

// --- Детали вебинара ---

webinarsRouter.get("/webinars/:id", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await prisma.webinar.findUnique({
    where: { id: req.params.id },
    include: { course: { select: { title: true } }, teacher: { select: { fullName: true } } },
  });
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }
  const active = await prisma.webinarAttendance.count({
    where: { webinarId: webinar.id, leftAt: null, lastSeenAt: { gte: new Date(Date.now() - ACTIVE_WINDOW_MS) } },
  });
  res.json({
    ...webinar,
    recordingUrl: webinar.recordingS3Key ? storage.publicUrl(webinar.recordingS3Key) : null,
    activeAttendees: active,
    maxAttendees: MAX_ATTENDEES,
    canModerate: isPrivileged(webinar, req.user!.id, req.user!.role),
  });
});

// --- Посещаемость: heartbeat при входе в вебинар ---

webinarsRouter.post("/webinars/:id/attendance", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }

  const now = new Date();
  const existing = await prisma.webinarAttendance.findFirst({
    where: { webinarId: webinar.id, userId: req.user!.id },
  });

  // Лимит зрителей действует только на участников (не на преподавателя/админа).
  if (!existing && !isPrivileged(webinar, req.user!.id, req.user!.role)) {
    const active = await prisma.webinarAttendance.count({
      where: {
        webinarId: webinar.id,
        userId: { not: req.user!.id },
        leftAt: null,
        lastSeenAt: { gte: new Date(now.getTime() - ACTIVE_WINDOW_MS) },
      },
    });
    if (active >= MAX_ATTENDEES) {
      return res.status(409).json({ error: `Вебинар заполнен (лимит ${MAX_ATTENDEES} зрителей)` });
    }
  }

  if (existing) {
    const elapsed = Math.min(Math.max(0, Math.floor((now.getTime() - existing.lastSeenAt.getTime()) / 1000)), HEARTBEAT_CAP_SEC);
    const updated = await prisma.webinarAttendance.update({
      where: { id: existing.id },
      data: { durationSec: existing.durationSec + elapsed, lastSeenAt: now, leftAt: null },
    });
    return res.json({ attendanceId: updated.id, durationSec: updated.durationSec });
  }

  const created = await prisma.webinarAttendance.create({
    data: { webinarId: webinar.id, userId: req.user!.id, joinedAt: now, lastSeenAt: now },
  });
  res.status(201).json({ attendanceId: created.id, durationSec: 0 });
});

// --- Посещаемость: выход из вебинара ---

webinarsRouter.post("/webinars/:id/attendance/leave", authenticateToken, async (req: AuthRequest, res) => {
  const now = new Date();
  const existing = await prisma.webinarAttendance.findFirst({
    where: { webinarId: req.params.id, userId: req.user!.id },
  });
  if (!existing) return res.json({ ok: true });

  const elapsed = Math.min(Math.max(0, Math.floor((now.getTime() - existing.lastSeenAt.getTime()) / 1000)), HEARTBEAT_CAP_SEC);
  const updated = await prisma.webinarAttendance.update({
    where: { id: existing.id },
    data: { durationSec: existing.durationSec + elapsed, lastSeenAt: now, leftAt: now },
  });
  res.json({ ok: true, durationSec: updated.durationSec });
});

// --- Отчёт о посещаемости (преподаватель/админ) ---

webinarsRouter.get(
  "/webinars/:id/report",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const webinar = await loadWebinar(req.params.id);
    if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
    if (!isPrivileged(webinar, req.user!.id, req.user!.role)) {
      return res.status(403).json({ error: "Отчёт доступен только ведущему вебинара" });
    }

    const rows = await prisma.webinarAttendance.findMany({
      where: { webinarId: webinar.id },
      include: { user: { select: { fullName: true, email: true, role: true } } },
      orderBy: { durationSec: "desc" },
    });

    const participants = rows.map((r) => ({
      userId: r.userId,
      fullName: r.user.fullName,
      email: r.user.email,
      role: r.user.role,
      joinedAt: r.joinedAt,
      leftAt: r.leftAt,
      durationSec: r.durationSec,
      attended: r.durationSec > 0,
    }));

    const total = participants.length;
    const attended = participants.filter((p) => p.attended).length;
    const durations = participants.map((p) => p.durationSec);
    const sum = durations.reduce((a, b) => a + b, 0);

    res.json({
      webinar: { id: webinar.id, title: webinar.title, startTime: webinar.startTime, endTime: webinar.endTime, isLive: webinar.isLive },
      summary: {
        invited: await prisma.enrollment.count({ where: { courseId: webinar.courseId } }),
        totalParticipants: total,
        attendedCount: attended,
        avgDurationSec: total ? Math.round(sum / total) : 0,
        maxDurationSec: durations.length ? Math.max(...durations) : 0,
        totalHours: Math.round((sum / 3600) * 10) / 10,
      },
      participants,
    });
  }
);

// --- Опрос вебинара ---

// Текущие результаты опроса и голос текущего пользователя.
webinarsRouter.get("/webinars/:id/poll", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }

  const votes = await prisma.webinarPollVote.findMany({
    where: { webinarId: webinar.id },
    select: { optionIndex: true, userId: true },
  });
  const counts = POLL_OPTIONS.map((_, i) => votes.filter((v) => v.optionIndex === i).length);
  const total = counts.reduce((a, b) => a + b, 0);

  res.json({
    options: POLL_OPTIONS,
    counts,
    total,
    percentages: counts.map((c) => (total ? Math.round((c / total) * 100) : 0)),
    myVote: votes.find((v) => v.userId === req.user!.id)?.optionIndex ?? null,
  });
});

// Голосование: один голос на участника, повторное голосование перезаписывает выбор.
webinarsRouter.post("/webinars/:id/poll", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }

  const optionIndex = Number(req.body?.optionIndex);
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= POLL_OPTIONS.length) {
    return res.status(400).json({ error: "Некорректный вариант ответа" });
  }

  await prisma.webinarPollVote.upsert({
    where: { webinarId_userId: { webinarId: webinar.id, userId: req.user!.id } },
    update: { optionIndex },
    create: { webinarId: webinar.id, userId: req.user!.id, optionIndex },
  });

  const votes = await prisma.webinarPollVote.findMany({
    where: { webinarId: webinar.id },
    select: { optionIndex: true, userId: true },
  });
  const counts = POLL_OPTIONS.map((_, i) => votes.filter((v) => v.optionIndex === i).length);
  const total = counts.reduce((a, b) => a + b, 0);

  res.json({
    options: POLL_OPTIONS,
    counts,
    total,
    percentages: counts.map((c) => (total ? Math.round((c / total) * 100) : 0)),
    myVote: optionIndex,
  });
});

// --- История чата вебинара ---

webinarsRouter.get("/webinars/:id/messages", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }
  const rows = await prisma.webinarMessage.findMany({
    where: { webinarId: webinar.id },
    orderBy: { createdAt: "asc" },
    take: 300,
  });
  res.json(
    rows.map((m) => ({
      id: m.id,
      from: m.authorName,
      role: m.role,
      text: m.deletedAt ? null : m.text,
      at: m.createdAt.toISOString(),
      deleted: !!m.deletedAt,
    }))
  );
});

// --- Запись вебинара: загрузка (ведущий/админ) ---

webinarsRouter.post(
  "/webinars/:id/recording",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  uploadRecording.single("file"),
  async (req: AuthRequest, res) => {
    const file = fileOf(req);
    if (!file) return res.status(400).json({ error: "Файл записи не загружен" });

    const webinar = await loadWebinar(req.params.id);
    if (!webinar) {
      fs.rmSync(file.path, { force: true });
      return res.status(404).json({ error: "Вебинар не найден" });
    }
    if (!isPrivileged(webinar, req.user!.id, req.user!.role)) {
      fs.rmSync(file.path, { force: true });
      return res.status(403).json({ error: "Загружать запись может только ведущий вебинара" });
    }

    // При замене записи удаляем предыдущий файл из хранилища.
    if (webinar.recordingS3Key) {
      await storage.deleteKey(webinar.recordingS3Key).catch(() => undefined);
    }

    const key = `recordings/${webinar.id}${extOf(file.originalname)}`;
    await storage.saveFile(key, file.path, file.mimetype);
    fs.rmSync(file.path, { force: true });

    const updated = await prisma.webinar.update({ where: { id: webinar.id }, data: { recordingS3Key: key } });
    res.json({ ok: true, recordingUrl: storage.publicUrl(updated.recordingS3Key!), key });
  }
);

// --- Запись вебинара: удаление (ведущий/админ) ---

webinarsRouter.delete(
  "/webinars/:id/recording",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const webinar = await loadWebinar(req.params.id);
    if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
    if (!isPrivileged(webinar, req.user!.id, req.user!.role)) {
      return res.status(403).json({ error: "Удалять запись может только ведущий вебинара" });
    }
    if (webinar.recordingS3Key) {
      await storage.deleteKey(webinar.recordingS3Key).catch(() => undefined);
    }
    await prisma.webinar.update({ where: { id: webinar.id }, data: { recordingS3Key: null } });
    res.json({ ok: true });
  }
);

// --- Запись вебинара: получить ссылку (участник) ---

webinarsRouter.get("/webinars/:id/recording", authenticateToken, async (req: AuthRequest, res) => {
  const webinar = await loadWebinar(req.params.id);
  if (!webinar) return res.status(404).json({ error: "Вебинар не найден" });
  if (!(await canAccess(webinar, req.user!.id, req.user!.role))) {
    return res.status(403).json({ error: "Нет доступа к вебинару" });
  }
  res.json({ recordingUrl: webinar.recordingS3Key ? storage.publicUrl(webinar.recordingS3Key) : null });
});
