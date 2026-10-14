import { Router } from "express";
import fs from "fs";
import path from "path";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { uploadSubmission, getUploadedFile } from "../middleware/upload";
import { storage } from "../services/storage";
import { Notifications } from "../services/notifications";

export const assignmentsRouter = Router();

// Список заданий урока (для всех авторизованных)
assignmentsRouter.get("/lessons/:id/assignments", authenticateToken, async (req: AuthRequest, res) => {
  const items = await prisma.assignment.findMany({
    where: { lessonId: req.params.id },
    include: { _count: { select: { submissions: true } } },
    orderBy: { createdAt: "asc" },
  });
  res.json(items);
});

// Создать задание (преподаватель/админ)
assignmentsRouter.post(
  "/lessons/:id/assignments",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const { title, description, maxScore, dueDate } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ error: "Укажите название задания" });
    const assignment = await prisma.assignment.create({
      data: {
        lessonId: req.params.id,
        title: String(title).trim(),
        description: description ? String(description) : null,
        maxScore: Number(maxScore) > 0 ? Number(maxScore) : 100,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    });
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id }, include: { module: true } });
    if (lesson) {
      await Notifications.sendCourse(lesson.module.courseId, {
        type: "ASSIGNMENT_NEW",
        title: `Новое задание: ${assignment.title}`,
        body: lesson.title,
        link: `/lessons/${lesson.id}`,
      });
    }
    res.json(assignment);
  }
);

// Задания курса со всеми сдачами — для страницы проверки преподавателем
assignmentsRouter.get(
  "/courses/:id/assignments",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const items = await prisma.assignment.findMany({
      where: { lesson: { module: { courseId: req.params.id } } },
      include: {
        lesson: { select: { id: true, title: true } },
        submissions: {
          include: { student: { select: { id: true, fullName: true, email: true } } },
          orderBy: { submittedAt: "desc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    res.json(items);
  }
);

// Моё решение по заданию (студент)
assignmentsRouter.get("/assignments/:id/my-submission", authenticateToken, async (req: AuthRequest, res) => {
  const submission = await prisma.assignmentSubmission.findUnique({
    where: { assignmentId_studentId: { assignmentId: req.params.id, studentId: req.user!.id } },
  });
  res.json(submission);
});

// Сдать задание: текст + опциональный файл (перезапись своей сдачи)
assignmentsRouter.post(
  "/assignments/:id/submit",
  authenticateToken,
  uploadSubmission.single("file"),
  async (req: AuthRequest, res) => {
    const assignment = await prisma.assignment.findUnique({ where: { id: req.params.id } });
    if (!assignment) return res.status(404).json({ error: "Задание не найдено" });

    const file = getUploadedFile(req);
    const content = (req.body.content as string) || "";
    if (!content.trim() && !file) return res.status(400).json({ error: "Добавьте текст ответа или файл" });

    let fileUrl: string | undefined;
    if (file) {
      const key = `submissions/${file.filename}`;
      await storage.saveFile(key, file.path, file.mimetype);
      fs.rmSync(file.path, { force: true });
      fileUrl = storage.publicUrl(key);
    }
    const submission = await prisma.assignmentSubmission.upsert({
      where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: req.user!.id } },
      update: {
        content,
        ...(fileUrl ? { fileUrl } : {}),
        status: "SUBMITTED",
        score: null,
        feedback: null,
        gradedAt: null,
        submittedAt: new Date(),
      },
      create: {
        assignmentId: assignment.id,
        studentId: req.user!.id,
        content,
        fileUrl: fileUrl || null,
      },
    });
    res.json(submission);
  }
);

// Проверка задания: оценка + отзыв (преподаватель/админ)
assignmentsRouter.post(
  "/submissions/:id/grade",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const { score, feedback } = req.body;
    const submission = await prisma.assignmentSubmission.findUnique({
      where: { id: req.params.id },
      include: { assignment: true },
    });
    if (!submission) return res.status(404).json({ error: "Сдача не найдена" });

    const clamped = Math.max(0, Math.min(Number(score) || 0, submission.assignment.maxScore));
    const updated = await prisma.assignmentSubmission.update({
      where: { id: req.params.id },
      data: { score: clamped, feedback: feedback ? String(feedback) : null, status: "GRADED", gradedAt: new Date() },
    });
    await Notifications.send(submission.studentId, {
      type: "ASSIGNMENT_GRADED",
      title: `Задание проверено: ${submission.assignment.title}`,
      body: `Оценка: ${clamped}/${submission.assignment.maxScore}${feedback ? `. Отзыв: ${feedback}` : ""}`,
      link: `/lessons/${submission.assignment.lessonId}`,
    });
    res.json(updated);
  }
);

// Мои задания со статусами (студент)
assignmentsRouter.get("/me/assignments", authenticateToken, async (req: AuthRequest, res) => {
  const items = await prisma.assignment.findMany({
    where: { lesson: { module: { course: { enrollments: { some: { userId: req.user!.id } } } } } },
    include: {
      lesson: { select: { id: true, title: true } },
      submissions: { where: { studentId: req.user!.id } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(items);
});

// Удалить задание (преподаватель/админ)
assignmentsRouter.delete(
  "/assignments/:id",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const submissions = await prisma.assignmentSubmission.findMany({ where: { assignmentId: req.params.id } });
    for (const s of submissions) {
      if (s.fileUrl) await storage.deleteKey(`submissions/${path.basename(s.fileUrl)}`);
    }
    await prisma.assignment.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }
);