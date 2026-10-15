import { prisma } from "../prisma";

// Веса XP повторяют логику прототипа: урок 10, верный ответ теста 4,
// задание практики 25, запись на событие 5.
const XP_LESSON = 10;
const XP_QUIZ_POINT = 4;
const XP_LAB = 25;
const XP_EVENT = 5;

// Порог уровня: 40 * n^2. Уровень — целочисленный корень из XP/40 (не более 5).
export const LEVELS = ["Новичок", "Ученик", "Практик", "Мастер", "Эксперт", "Легенда"];
const MAX_LEVEL = 5;

export interface XpBreakdown {
  lessons: number;
  quizzes: number;
  lab: number;
  events: number;
  total: number;
  level: number;
  levelName: string;
  nextLevelXp: number;
  toNextLevel: number;
}

export interface Achievement {
  code: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface LeaderboardRow {
  userId: string;
  name: string;
  xp: number;
  levelName: string;
  isMe: boolean;
  rank: number;
}

/** Утилиты даты: день хранится как UTC-полночь локальной календарной даты. */
// Prisma для `@db.Date` возвращает дату в UTC-полночи, поэтому и ключ дня, и
// запись считаем в UTC — иначе «серия» съезжала бы на сдвиг часового пояса.
function dayStart(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 24 * 60 * 60 * 1000);
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Считает XP студента по всем источникам и определяет уровень. */
export async function breakdownOf(userId: string): Promise<XpBreakdown> {
  const [lessons, quizSubs, labDone, events] = await Promise.all([
    prisma.lessonProgress.count({ where: { userId, completed: true } }),
    prisma.quizSubmission.findMany({
      where: { studentId: userId },
      select: { score: true, quiz: { select: { questions: { select: { points: true } } } } },
    }),
    prisma.labCompletion.count({ where: { userId } }),
    prisma.eventRsvp.count({ where: { userId } }),
  ]);

  const parts = {
    lessons: lessons * XP_LESSON,
    // `score` в базе — проценты (0–100), а XP начисляется за каждый верный балл теста:
    // переводим процент обратно в набранные баллы, иначе один тест на 100% дал бы 400 XP.
    quizzes: quizSubs.reduce((a, s) => {
      const maxPoints = s.quiz.questions.reduce((sum, q) => sum + q.points, 0);
      return a + Math.round((s.score / 100) * maxPoints) * XP_QUIZ_POINT;
    }, 0),
    lab: labDone * XP_LAB,
    events: events * XP_EVENT,
  };
  const total = parts.lessons + parts.quizzes + parts.lab + parts.events;
  const level = Math.min(MAX_LEVEL, Math.floor(Math.sqrt(Math.max(total, 0) / 40)));
  const nextLevelXp = 40 * (level + 1) * (level + 1);

  return {
    ...parts,
    total,
    level,
    levelName: LEVELS[level],
    nextLevelXp,
    toNextLevel: Math.max(0, nextLevelXp - total),
  };
}

/** Отмечает сегодняшний день активности (идемпотентно) и возвращает длину серии. */
export async function markToday(userId: string): Promise<number> {
  const today = dayStart(new Date());
  await prisma.activityDay.upsert({
    where: { userId_day: { userId, day: today } },
    update: {},
    create: { userId, day: today },
  });
  return streakOf(userId);
}

/** Длина текущей серии дней. Если сегодня ещё не было активности — серия считается до вчера. */
export async function streakOf(userId: string): Promise<number> {
  const rows = await prisma.activityDay.findMany({
    where: { userId },
    select: { day: true },
    orderBy: { day: "desc" },
    take: 400,
  });
  const days = new Set(rows.map((r) => dayKey(r.day)));

  let streak = 0;
  let cursor = dayStart(new Date());
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Последние 7 дней: true — студент был активен (от старого к сегодняшнему). */
export async function weekOf(userId: string): Promise<boolean[]> {
  const rows = await prisma.activityDay.findMany({ where: { userId }, select: { day: true } });
  const days = new Set(rows.map((r) => dayKey(r.day)));
  const out: boolean[] = [];
  for (let i = 6; i >= 0; i -= 1) out.push(days.has(dayKey(addDays(dayStart(new Date()), -i))));
  return out;
}

/** Достижения — вычисляются на лету из фактических данных студента. */
export async function achievementsOf(userId: string): Promise<Achievement[]> {
  const [lessonsDone, quizSubs, labDone, events, enrollments, totalLab] = await Promise.all([
    prisma.lessonProgress.count({ where: { userId, completed: true } }),
    prisma.quizSubmission.findMany({ where: { studentId: userId }, select: { score: true, passed: true } }),
    prisma.labCompletion.count({ where: { userId } }),
    prisma.eventRsvp.count({ where: { userId } }),
    prisma.enrollment.findMany({ where: { userId }, select: { completed: true } }),
    prisma.labTask.count(),
  ]);

  return [
    { code: "first_lesson", title: "Первый урок", description: "Пройден 1 урок", unlocked: lessonsDone >= 1 },
    { code: "perfect_test", title: "Отличник", description: "Тест сдан на все баллы", unlocked: quizSubs.some((s) => s.passed && s.score >= 100) },
    { code: "practitioner", title: "Практик", description: "2 задания практики", unlocked: labDone >= 2 },
    { code: "lab_master", title: "Мастер практики", description: "Все задания практики", unlocked: totalLab > 0 && labDone >= totalLab },
    { code: "graduate", title: "Выпускник", description: "Завершён курс", unlocked: enrollments.some((e) => e.completed) },
    { code: "on_streak", title: "На связи", description: "Серия 3 дня", unlocked: (await streakOf(userId)) >= 3 },
    { code: "activist", title: "Активист", description: "Запись на событие", unlocked: events >= 1 },
  ];
}

/** Таблица лидеров: все студенты, отсортированные по XP. */
export async function leaderboard(viewerId: string): Promise<{ rows: LeaderboardRow[]; myRank: number }> {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    select: { id: true, nick: true, fullName: true },
  });

  const scored = await Promise.all(
    students.map(async (s) => {
      const xp = await breakdownOf(s.id);
      return { userId: s.id, name: s.nick?.trim() || s.fullName, xp: xp.total, levelName: xp.levelName, isMe: s.id === viewerId, rank: 0 };
    })
  );

  scored.sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, "ru"));
  scored.forEach((row, i) => {
    row.rank = i + 1;
  });

  return { rows: scored, myRank: scored.find((r) => r.isMe)?.rank ?? 0 };
}

export async function summary(userId: string) {
  const xp = await breakdownOf(userId);
  const [streak, week, achievements] = await Promise.all([streakOf(userId), weekOf(userId), achievementsOf(userId)]);
  const { rows, myRank } = await leaderboard(userId);

  return {
    xp,
    streak,
    week,
    achievements,
    myRank,
    totalStudents: rows.length,
    top: rows.slice(0, 3),
    levelProgressPercent: xp.nextLevelXp ? Math.min(100, Math.round((xp.total / xp.nextLevelXp) * 100)) : 0,
  };
}

/** Доступ к расчётам рейтинга единой точкой: `Xp.summary(id)`, `Xp.markToday(id)`. */
export const Xp = {
  markToday,
  breakdownOf,
  streakOf,
  weekOf,
  achievementsOf,
  leaderboard,
  summary,
};