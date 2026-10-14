import { Router } from "express";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { Xp } from "../services/xp";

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
