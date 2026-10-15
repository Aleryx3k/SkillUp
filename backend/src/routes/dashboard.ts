import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { Xp } from "../services/xp";
import type { QuestionPayload } from "../services/quizEngine";
import { publicMatchingPairs, type MatchingPair } from "../services/quizPublic";
import { safe } from "../middleware/safe";

export const dashboardRouter = Router();

/** Допустимые значения настроек кабинета — чтобы клиент не записывал мусор в БД. */
const THEMES = ["auto", "light", "dark"];
const DEFAULT_WIDGETS = { wx: 1, st: 1, top: 1, ev: 1 };

/** Список курсов с прогрессом текущего пользователя — основа экранов «Мой кабинет» и «Курсы». */
async function coursesWithProgress(userId: string) {
  const courses = await prisma.course.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      teacher: { select: { fullName: true } },
      modules: { include: { lessons: { orderBy: { orderNum: "asc" } } }, orderBy: { orderNum: "asc" } },
      enrollments: { where: { userId } },
    },
  });

  const lessonIds = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id)));
  const progress = await prisma.lessonProgress.findMany({
    where: { userId, lessonId: { in: lessonIds }, completed: true },
    select: { lessonId: true },
  });
  const doneSet = new Set(progress.map((p) => p.lessonId));

  return courses.map((c) => {
    // Уроки плоским списком в порядке модулей — так их показывает экран «Курсы».
    const lessons = c.modules.flatMap((m) =>
      m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        durationLabel: l.durationLabel,
        orderNum: l.orderNum,
        completed: doneSet.has(l.id),
      }))
    );
    const percent = lessons.length ? Math.round((lessons.filter((l) => l.completed).length / lessons.length) * 100) : 0;

    return {
      id: c.id,
      title: c.title,
      teacher: c.teacher.fullName,
      track: c.track,
      lessonsCount: lessons.length,
      progress: percent,
      enrolled: c.enrollments.length > 0,
      lessons,
    };
  });
}

// Сводка кабинета студента: курсы, XP, серия, ближайший вебинар.
dashboardRouter.get("/me/dashboard", authenticateToken, async (req: AuthRequest, res) => {
  const courses = await coursesWithProgress(req.user!.id);
  const rating = await Xp.summary(req.user!.id);

  const upcoming = await prisma.webinar.findFirst({
    where: {
      startTime: { gte: new Date() },
      OR: [{ teacherId: req.user!.id }, { course: { enrollments: { some: { userId: req.user!.id } } } }],
    },
    orderBy: { startTime: "asc" },
    select: { id: true, title: true, startTime: true },
  });

  const avgProgress = courses.length ? Math.round(courses.reduce((a, c) => a + c.progress, 0) / courses.length) : 0;

  res.json({
    courses,
    rating,
    upcomingWebinar: upcoming ? { id: upcoming.id, title: upcoming.title, startAt: upcoming.startTime.toISOString() } : null,
    stats: {
      coursesInProgress: courses.filter((c) => c.progress < 100).length,
      avgProgress,
      xp: rating.xp.total,
    },
  });
});

// Список курсов с прогрессом.
dashboardRouter.get("/me/courses", authenticateToken, async (req: AuthRequest, res) => {
  res.json(await coursesWithProgress(req.user!.id));
});

// Заметка к уроку: одна на пару (урок, пользователь), обновляется через upsert.
dashboardRouter.get("/lessons/:id/note", authenticateToken, async (req: AuthRequest, res) => {
  const note = await prisma.lessonNote.findUnique({
    where: { lessonId_userId: { lessonId: req.params.id, userId: req.user!.id } },
  });
  res.json({ content: note?.content ?? "" });
});

dashboardRouter.put("/lessons/:id/note", authenticateToken, async (req: AuthRequest, res) => {
  const content = String(req.body?.content ?? "").slice(0, 5000);
  const note = await prisma.lessonNote.upsert({
    where: { lessonId_userId: { lessonId: req.params.id, userId: req.user!.id } },
    update: { content, updatedAt: new Date() },
    create: { lessonId: req.params.id, userId: req.user!.id, content },
  });
  res.json({ content: note.content, updatedAt: note.updatedAt.toISOString() });
});

// Настройки кабинета: ник, тема, город, набор виджетов.
dashboardRouter.get("/me/preferences", authenticateToken, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  res.json({
    nick: user?.nick ?? "",
    theme: user?.theme ?? "auto",
    city: user?.city ?? "Москва",
    widgets: (user?.widgets as Record<string, number> | null) ?? DEFAULT_WIDGETS,
  });
});

dashboardRouter.patch("/me/preferences", authenticateToken, async (req: AuthRequest, res) => {
  const { nick, theme, city, widgets } = req.body ?? {};
  const data: Record<string, unknown> = {};

  if (nick !== undefined) data.nick = String(nick).trim().slice(0, 20) || null;
  if (theme !== undefined) data.theme = THEMES.includes(theme) ? theme : "auto";
  if (city !== undefined) data.city = String(city).slice(0, 60) || "Москва";
  if (widgets !== undefined && typeof widgets === "object" && widgets !== null) {
    // Оставляем только известные виджеты и приводим значения к 0/1.
    const clean: Record<string, number> = {};
    for (const key of Object.keys(DEFAULT_WIDGETS)) {
      clean[key] = (widgets as Record<string, unknown>)[key] ? 1 : 0;
    }
    data.widgets = clean;
  }

  const user = await prisma.user.update({ where: { id: req.user!.id }, data });
  res.json({
    nick: user.nick ?? "",
    theme: user.theme,
    city: user.city,
    widgets: (user.widgets as Record<string, number> | null) ?? DEFAULT_WIDGETS,
  });
});

// ============================================================================
// Каталог тестов: «Тесты» студента, преподавателя и администратора.
// Само прохождение идёт через POST /v1/quizzes/:id/submit (routes/api.ts).
// ============================================================================

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Вопрос в том виде, в каком его можно показывать до сдачи теста: белый список полей.
 * Признаки верных вариантов (isCorrect), correctAnswers и регистр ответа наружу не уходят.
 */
function publicQuestion(q: { id: string; type: string; prompt: string; points: number; payload: Prisma.JsonValue }) {
  const raw = (q.payload && typeof q.payload === "object" && !Array.isArray(q.payload) ? q.payload : {}) as QuestionPayload;
  const payload: {
    options?: { id: string; text: string }[];
    matchingPairs?: MatchingPair[];
  } = {};
  if (Array.isArray(raw.options)) payload.options = raw.options.map((o) => ({ id: o.id, text: o.text }));
  if (Array.isArray(raw.matchingPairs)) payload.matchingPairs = publicMatchingPairs(q.id, raw.matchingPairs);
  return { id: q.id, type: q.type, prompt: q.prompt, points: q.points, payload };
}

// Каталог тестов. Студент — тесты курсов, на которые записан (с его собственными попытками);
// преподаватель — тесты своих курсов, администратор — всех; для них попытки и средний
// результат считаются по всем студентам, а passed = null (понятие «сдан» относится к студенту).
dashboardRouter.get(
  "/me/quizzes",
  authenticateToken,
  safe(async (req, res) => {
    const { id: userId, role } = req.user!;
    const staff = role === "TEACHER" || role === "ADMIN";
    const courseFilter: Prisma.CourseWhereInput =
      role === "ADMIN" ? {} : role === "TEACHER" ? { teacherId: userId } : { enrollments: { some: { userId } } };

    const quizzes = await prisma.quiz.findMany({
      where: { lesson: { module: { course: courseFilter } } },
      select: {
        id: true,
        title: true,
        passingScore: true,
        _count: { select: { questions: true } },
        lesson: {
          select: {
            id: true,
            title: true,
            orderNum: true,
            module: { select: { orderNum: true, course: { select: { id: true, title: true } } } },
          },
        },
      },
    });

    // Попытки сворачиваем в БД: одна строка на (тест, студент, сдан/не сдан), без выгрузки всех сдач.
    const quizIds = quizzes.map((q) => q.id);
    const rows = quizIds.length
      ? await prisma.quizSubmission.groupBy({
          by: ["quizId", "studentId", "passed"],
          where: { quizId: { in: quizIds }, ...(staff ? {} : { studentId: userId }) },
          _count: { _all: true },
          _sum: { score: true },
          _max: { score: true, submittedAt: true },
        })
      : [];

    const stats = new Map<
      string,
      { attempts: number; sum: number; best: number | null; last: Date | null; students: Set<string>; passed: boolean }
    >();
    for (const r of rows) {
      const s = stats.get(r.quizId) ?? { attempts: 0, sum: 0, best: null, last: null, students: new Set<string>(), passed: false };
      s.attempts += r._count._all;
      s.sum += r._sum.score ?? 0;
      if (r._max.score !== null && (s.best === null || r._max.score > s.best)) s.best = r._max.score;
      if (r._max.submittedAt && (!s.last || r._max.submittedAt > s.last)) s.last = r._max.submittedAt;
      s.students.add(r.studentId);
      if (r.passed) s.passed = true;
      stats.set(r.quizId, s);
    }

    const items = quizzes.map((q) => {
      const s = stats.get(q.id);
      const course = q.lesson.module.course;
      return {
        order: [q.lesson.module.orderNum, q.lesson.orderNum] as const,
        item: {
          id: q.id,
          title: q.title,
          lessonId: q.lesson.id,
          lessonTitle: q.lesson.title,
          courseId: course.id,
          courseTitle: course.title,
          questionCount: q._count.questions,
          passingScore: q.passingScore,
          attempts: s?.attempts ?? 0,
          bestScore: s?.best ?? null,
          passed: staff ? null : s?.passed ?? false,
          lastAttemptAt: s?.last ? s.last.toISOString() : null,
          avgScore: s && s.attempts ? Math.round(s.sum / s.attempts) : null,
          students: s?.students.size ?? 0,
        },
      };
    });

    // Курсы по названию, внутри курса — в порядке модулей и уроков.
    items.sort(
      (a, b) =>
        a.item.courseTitle.localeCompare(b.item.courseTitle, "ru") ||
        a.item.courseId.localeCompare(b.item.courseId) ||
        a.order[0] - b.order[0] ||
        a.order[1] - b.order[1] ||
        a.item.title.localeCompare(b.item.title, "ru")
    );
    res.json(items.map((x) => x.item));
  }));

// История попыток текущего пользователя: новые сверху (?limit=1..200, по умолчанию 50).
dashboardRouter.get(
  "/me/quiz-attempts",
  authenticateToken,
  safe(async (req, res) => {
    const asked = Number.parseInt(String(req.query.limit ?? ""), 10);
    const limit = Number.isFinite(asked) ? Math.min(200, Math.max(1, asked)) : 50;

    const submissions = await prisma.quizSubmission.findMany({
      where: { studentId: req.user!.id },
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      take: limit,
      select: {
        id: true,
        score: true,
        passed: true,
        submittedAt: true,
        quiz: {
          select: {
            id: true,
            title: true,
            passingScore: true,
            lesson: { select: { id: true, title: true, module: { select: { course: { select: { id: true, title: true } } } } } },
          },
        },
      },
    });

    res.json(
      submissions.map((s) => ({
        id: s.id,
        quizId: s.quiz.id,
        quizTitle: s.quiz.title,
        lessonId: s.quiz.lesson.id,
        lessonTitle: s.quiz.lesson.title,
        courseId: s.quiz.lesson.module.course.id,
        courseTitle: s.quiz.lesson.module.course.title,
        passingScore: s.quiz.passingScore,
        score: s.score,
        passed: s.passed,
        submittedAt: s.submittedAt.toISOString(),
      }))
    );
  }));

// Тест для прохождения: вопросы без верных ответов. Только записанным на курс.
dashboardRouter.get(
  "/me/quizzes/:id",
  authenticateToken,
  safe(async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: "Тест не найден" });

    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        questions: true,
        lesson: { select: { id: true, title: true, module: { select: { course: { select: { id: true, title: true } } } } } },
      },
    });
    if (!quiz) return res.status(404).json({ error: "Тест не найден" });

    const course = quiz.lesson.module.course;
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user!.id, courseId: course.id } },
      select: { id: true },
    });
    if (!enrollment) return res.status(403).json({ error: "Тест доступен только записанным на курс" });

    res.json({
      id: quiz.id,
      title: quiz.title,
      passingScore: quiz.passingScore,
      lessonId: quiz.lesson.id,
      lessonTitle: quiz.lesson.title,
      courseId: course.id,
      courseTitle: course.title,
      questions: quiz.questions.map(publicQuestion),
    });
  }));
