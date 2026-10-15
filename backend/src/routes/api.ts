import { Router } from "express";
import { QuestionType } from "@prisma/client";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { QuizEngine, QuestionPayload, UserAnswerPayload } from "../services/quizEngine";
import { publicMatchingPairs, resolveMatchingAnswers } from "../services/quizPublic";
import { safe } from "../middleware/safe";
import { CertificateGenerator } from "../services/certificateGenerator";
import { Audit } from "../services/audit";
import { Xp } from "../services/xp";
import path from "path";
import fs from "fs";

export const apiRouter = Router();

apiRouter.get("/courses", authenticateToken, async (req: AuthRequest, res) => {
  const courses = await prisma.course.findMany({
    include: {
      teacher: { select: { id: true, fullName: true } },
      modules: { include: { lessons: { orderBy: { orderNum: "asc" } } }, orderBy: { orderNum: "asc" } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(courses);
});

apiRouter.get("/courses/:id", authenticateToken, async (req: AuthRequest, res) => {
  const course = await prisma.course.findUnique({
    where: { id: req.params.id },
    include: {
      teacher: { select: { id: true, fullName: true, email: true } },
      modules: { include: { lessons: { include: { quizzes: true }, orderBy: { orderNum: "asc" } } }, orderBy: { orderNum: "asc" } },
      webinars: { orderBy: { startTime: "asc" } },
      enrollments: { where: { userId: req.user!.id } },
    },
  });
  if (!course) return res.status(404).json({ error: "Курс не найден" });
  res.json(course);
});

apiRouter.post("/courses", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { title, description, track } = req.body;
  const course = await prisma.course.create({
    data: { title, description, teacherId: req.user!.id, track: Number(track) === 1 ? 1 : 0 },
  });
  const author = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true } });
  await Audit.log(req.user!.id, author?.fullName || "Преподаватель", `Курс «${course.title}» опубликован`);
  res.json(course);
});

apiRouter.post("/courses/:id/modules", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { title, orderNum } = req.body;
  const mod = await prisma.module.create({
    data: { courseId: req.params.id, title, orderNum: orderNum || 1 },
  });
  res.json(mod);
});

apiRouter.post("/modules/:id/lessons", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { title, content, orderNum } = req.body;
  const lesson = await prisma.lesson.create({
    data: { moduleId: req.params.id, title, content, orderNum: orderNum || 1 },
  });
  res.json(lesson);
});

apiRouter.post("/courses/:id/enroll", authenticateToken, async (req: AuthRequest, res) => {
  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: req.user!.id, courseId: req.params.id } },
    update: {},
    create: { userId: req.user!.id, courseId: req.params.id },
  });
  res.json(enrollment);
});

apiRouter.get("/me/enrollments", authenticateToken, async (req: AuthRequest, res) => {
  const items = await prisma.enrollment.findMany({
    where: { userId: req.user!.id },
    include: {
      course: {
        include: {
          teacher: { select: { fullName: true } },
          modules: { include: { lessons: true } },
        },
      },
    },
  });
  res.json(items);
});

apiRouter.get("/lessons/:id", authenticateToken, async (req: AuthRequest, res) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: req.params.id },
    include: {
      quizzes: { include: { questions: true } },
      module: { include: { course: true } },
    },
  });
  if (!lesson) return res.status(404).json({ error: "Урок не найден" });
  const questions = lesson.quizzes.flatMap((q) =>
    q.questions.map((question) => {
      const payload = question.payload as QuestionPayload;
      const safePayload = {
        ...payload,
        options: payload.options?.map((o) => ({ id: o.id, text: o.text })),
        // Пары сопоставления отдаём с непрозрачными id и перемешанными правыми частями:
        // исходные id (l1/r1…) и порядок выдают верный ответ (см. services/quizPublic.ts).
        matchingPairs: payload.matchingPairs ? publicMatchingPairs(question.id, payload.matchingPairs) : undefined,
        correctAnswers: undefined,
        caseSensitive: undefined,
      };
      return { ...question, payload: safePayload };
    })
  );
  res.json({
    ...lesson,
    quizzes: lesson.quizzes.map((quiz) => ({
      ...quiz,
      questions: questions.filter((q) => q.quizId === quiz.id),
    })),
  });
});

apiRouter.post("/lessons/:id/complete", authenticateToken, async (req: AuthRequest, res) => {
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: req.user!.id, lessonId: req.params.id } },
    update: { completed: true, updatedAt: new Date() },
    create: { userId: req.user!.id, lessonId: req.params.id, completed: true },
  });
  await Xp.markToday(req.user!.id).catch(() => undefined);

  const lesson = await prisma.lesson.findUnique({
    where: { id: req.params.id },
    include: { module: true },
  });
  if (lesson) {
    const allLessons = await prisma.lesson.findMany({
      where: { module: { courseId: lesson.module.courseId } },
    });
    const done = await prisma.lessonProgress.count({
      where: { userId: req.user!.id, completed: true, lessonId: { in: allLessons.map((l) => l.id) } },
    });
    const progress = allLessons.length ? Math.round((done / allLessons.length) * 100) : 0;
    const wasComplete = (
      await prisma.enrollment.findFirst({
        where: { userId: req.user!.id, courseId: lesson.module.courseId },
        select: { completed: true },
      })
    )?.completed;

    await prisma.enrollment.updateMany({
      where: { userId: req.user!.id, courseId: lesson.module.courseId },
      data: { progress, completed: progress >= 100 },
    });

    // Курс только что завершён — фиксируем в журнале безопасности.
    if (progress >= 100 && !wasComplete) {
      const [course, user] = await Promise.all([
        prisma.course.findUnique({ where: { id: lesson.module.courseId }, select: { title: true } }),
        prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true } }),
      ]);
      await Audit.log(req.user!.id, user?.fullName || "Студент", `Завершён курс «${course?.title ?? ""}»`);
    }
  }
  res.json({ ok: true });
});

/** Допустимые типы вопросов (совпадают с enum QuestionType в схеме Prisma). */
const QUESTION_TYPES: string[] = Object.values(QuestionType);

apiRouter.post("/lessons/:id/quizzes", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { title, passingScore, questions } = req.body;
  const list = Array.isArray(questions) ? questions : [];

  for (const q of list) {
    if (!q?.type || !QUESTION_TYPES.includes(q.type)) {
      return res.status(400).json({ error: `Неизвестный тип вопроса: ${q?.type}` });
    }
  }

  const quiz = await prisma.quiz.create({
    data: {
      lessonId: req.params.id,
      title,
      passingScore: passingScore || 70,
      questions: {
        create: list.map((q: { type: string; prompt: string; points?: number; payload?: Record<string, unknown> }) => ({
          type: q.type as QuestionType,
          prompt: q.prompt,
          points: q.points || 1,
          // payload обязателен в схеме: для открытых вопросов подходит пустой объект
          payload: (q.payload ?? {}) as object,
        })),
      },
    },
    include: { questions: true },
  });
  res.json(quiz);
});

apiRouter.post("/quizzes/:id/submit", authenticateToken, safe(async (req, res) => {
  const quiz = await prisma.quiz.findUnique({
    where: { id: req.params.id },
    include: { questions: true, lesson: { include: { module: true } } },
  });
  if (!quiz) return res.status(404).json({ error: "Тест не найден" });

  const rawAnswers = req.body?.answers;
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return res.status(400).json({ error: "Передайте ответы в поле answers" });
  }

  // Попытка засчитывается только записанному на курс: иначе она попадёт в статистику преподавателя.
  const enrolled = await prisma.enrollment.findFirst({
    where: { userId: req.user!.id, courseId: quiz.lesson.module.courseId },
    select: { id: true },
  });
  if (!enrolled) return res.status(403).json({ error: "Запишитесь на курс, чтобы пройти тест" });

  const questions = quiz.questions.map((q) => ({
    id: q.id,
    type: q.type,
    points: q.points,
    payload: q.payload as QuestionPayload,
  }));
  // Непрозрачные id пар сопоставления возвращаем к исходным до проверки.
  const answers = resolveMatchingAnswers(questions, rawAnswers as Record<string, UserAnswerPayload>);
  const result = QuizEngine.evaluateSubmission(questions, answers);
  const passed = result.percentage >= quiz.passingScore;
  const submission = await prisma.quizSubmission.create({
    data: {
      quizId: quiz.id,
      studentId: req.user!.id,
      score: result.percentage,
      passed,
      answersPayload: answers as object,
    },
  });
  res.json({ ...result, passed, submissionId: submission.id, passingScore: quiz.passingScore });
}));

apiRouter.get("/analytics/course/:id", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const enrollments = await prisma.enrollment.findMany({
    where: { courseId: req.params.id },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  });
  const quizzes = await prisma.quiz.findMany({
    where: { lesson: { module: { courseId: req.params.id } } },
    include: { submissions: true },
  });
  const avgScore =
    quizzes.flatMap((q) => q.submissions).reduce((a, s) => a + s.score, 0) /
      Math.max(quizzes.flatMap((q) => q.submissions).length, 1) || 0;
  const completed = enrollments.filter((e) => e.completed).length;
  res.json({
    students: enrollments.length,
    completed,
    completionRate: enrollments.length ? Math.round((completed / enrollments.length) * 100) : 0,
    avgScore: Math.round(avgScore),
    enrollments,
  });
});

apiRouter.get("/forum/:courseId", authenticateToken, async (req: AuthRequest, res) => {
  const threads = await prisma.forumThread.findMany({
    where: { courseId: req.params.courseId },
    include: {
      author: { select: { fullName: true, role: true } },
      posts: { include: { author: { select: { fullName: true, role: true } } }, orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  // Приводим к форме, которую ждёт клиент: тема, автор, признак «решено» и ответы.
  res.json(
    threads.map((t) => ({
      id: t.id,
      courseId: t.courseId,
      title: t.title,
      author: t.author.fullName,
      authorRole: t.author.role,
      isResolved: t.isResolved,
      createdAt: t.createdAt.toISOString(),
      replies: t.posts.map((p) => ({ id: p.id, author: p.author.fullName, content: p.content, createdAt: p.createdAt.toISOString() })),
    }))
  );
});

apiRouter.post("/forum/:courseId", authenticateToken, async (req: AuthRequest, res) => {
  const { title, content } = req.body;
  const thread = await prisma.forumThread.create({
    data: {
      courseId: req.params.courseId,
      authorId: req.user!.id,
      title,
      posts: { create: { authorId: req.user!.id, content } },
    },
    include: { posts: true },
  });
  res.json(thread);
});

apiRouter.post("/forum/thread/:threadId/posts", authenticateToken, async (req: AuthRequest, res) => {
  const post = await prisma.forumPost.create({
    data: { threadId: req.params.threadId, authorId: req.user!.id, content: req.body.content },
    include: { author: { select: { fullName: true, role: true } } },
  });
  res.json(post);
});

// Отметка «решено»: переключает преподаватель или администратор.
apiRouter.post(
  "/forum/thread/:threadId/resolve",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const thread = await prisma.forumThread.findUnique({ where: { id: req.params.threadId } });
    if (!thread) return res.status(404).json({ error: "Тема не найдена" });
    const updated = await prisma.forumThread.update({
      where: { id: thread.id },
      data: { isResolved: req.body?.isResolved !== undefined ? req.body.isResolved === true : !thread.isResolved },
    });
    res.json({ id: updated.id, isResolved: updated.isResolved });
  }
);

// Вебинарные роуты (включая посещаемость, отчёт, чат и запись) — в routes/webinars.ts

apiRouter.post("/courses/:id/certificate", authenticateToken, async (req: AuthRequest, res) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: req.user!.id, courseId: req.params.id } },
    include: { course: true, user: true },
  });
  if (!enrollment) return res.status(404).json({ error: "Вы не записаны на курс" });
  if (enrollment.progress < 100) {
    return res.status(400).json({ error: "Курс ещё не завершён" });
  }
  const existing = await prisma.certificate.findFirst({
    where: { userId: req.user!.id, courseId: req.params.id },
  });
  if (existing) return res.json(existing);
  const out = path.join(process.cwd(), "storage", "certs", `${req.user!.id}-${req.params.id}.pdf`);
  const generated = await CertificateGenerator.generatePDF(enrollment.user.fullName, enrollment.course.title, out);
  const cert = await prisma.certificate.create({
    data: {
      userId: req.user!.id,
      courseId: req.params.id,
      certificateCode: generated.certCode,
      pdfS3Url: `/storage/certs/${path.basename(out)}`,
    },
  });
  await Audit.log(req.user!.id, enrollment.user.fullName, `Выдан сертификат: «${enrollment.course.title}»`);
  res.json(cert);
});

apiRouter.get("/certificates", authenticateToken, async (req: AuthRequest, res) => {
  const certs = await prisma.certificate.findMany({
    where: { userId: req.user!.id },
    include: { course: { select: { title: true } } },
  });
  res.json(certs);
});

apiRouter.get("/certificates/verify/:code", async (req, res) => {
  const cert = await prisma.certificate.findUnique({
    where: { certificateCode: req.params.code },
    include: { course: { select: { title: true } }, user: { select: { fullName: true } } },
  });
  if (!cert) return res.status(404).json({ error: "Сертификат не найден" });
  res.json({ valid: true, student: cert.user.fullName, course: cert.course.title, issuedAt: cert.issuedAt });
});

apiRouter.get("/videos/key/:lessonId", authenticateToken, async (req: AuthRequest, res) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: req.params.lessonId },
    include: {
      module: {
        include: { course: true },
      },
    },
  });
  if (!lesson) return res.status(404).json({ error: "Видео не найдено" });

  // Токен разрешает только авторизованному студенту, записанному на этот курс,
  // либо преподавателю/админу собственного курса (просмотр защищённого видео).
  const user = req.user!;
  const teacherOrAdmin = user.role === "TEACHER" || user.role === "ADMIN";
  const isOwner =
    teacherOrAdmin ||
    (await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: lesson.module.courseId } },
    })) !== null;

  if (!isOwner) {
    return res.status(403).json({ error: "Ключ для этого видео выдан не вам" });
  }

  const key = await prisma.videoKey.findFirst({
    where: { lessonId: lesson.id },
    orderBy: { createdAt: "desc" },
  });
  if (!key) return res.status(404).json({ error: "Ключ не найден" });
  res.setHeader("Content-Type", "application/octet-stream");
  res.send(Buffer.from(key.keyHex, "hex"));
});

apiRouter.get("/schedule", authenticateToken, async (req: AuthRequest, res) => {
  const enrollments = await prisma.enrollment.findMany({ where: { userId: req.user!.id } });
  const courseIds = enrollments.map((e) => e.courseId);
  const webinars = await prisma.webinar.findMany({
    where:
      req.user!.role === "TEACHER" || req.user!.role === "ADMIN"
        ? { OR: [{ teacherId: req.user!.id }, { courseId: { in: courseIds } }] }
        : { courseId: { in: courseIds } },
    include: { course: { select: { title: true } }, teacher: { select: { fullName: true } } },
    orderBy: { startTime: "asc" },
  });
  res.json(webinars);
});

// Сводная аналитика успеваемости (преподаватель/админ)
apiRouter.get("/analytics/overview", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const isAdmin = req.user!.role === "ADMIN";
  const courses = await prisma.course.findMany({ where: isAdmin ? {} : { teacherId: req.user!.id } });
  const courseIds = courses.map((c) => c.id);

  const enrollments = await prisma.enrollment.findMany({ where: { courseId: { in: courseIds } } });
  const quizzes = await prisma.quiz.findMany({
    where: { lesson: { module: { courseId: { in: courseIds } } } },
    include: { submissions: true },
  });
  const quizSubmissions = quizzes.flatMap((q) => q.submissions);
  const assignmentSubmissions = await prisma.assignmentSubmission.findMany({
    where: { assignment: { lesson: { module: { courseId: { in: courseIds } } } } },
  });

  const completed = enrollments.filter((e) => e.completed).length;
  const avgQuizScore = quizSubmissions.length
    ? Math.round(quizSubmissions.reduce((a, s) => a + s.score, 0) / quizSubmissions.length)
    : 0;

  res.json({
    courses: courses.length,
    students: new Set(enrollments.map((e) => e.userId)).size,
    enrollments: enrollments.length,
    completed,
    completionRate: enrollments.length ? Math.round((completed / enrollments.length) * 100) : 0,
    avgQuizScore,
    quizAttempts: quizSubmissions.length,
    assignmentsPending: assignmentSubmissions.filter((s) => s.status !== "GRADED").length,
    assignmentsGraded: assignmentSubmissions.filter((s) => s.status === "GRADED").length,
  });
});
