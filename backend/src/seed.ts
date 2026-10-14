import "dotenv/config";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { prisma } from "./prisma";

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@skillup.ru" },
    update: {},
    create: {
      email: "admin@skillup.ru",
      passwordHash,
      fullName: "Анна Администратор",
      role: "ADMIN",
    },
  });

  const teacher = await prisma.user.upsert({
    where: { email: "teacher@skillup.ru" },
    update: {},
    create: {
      email: "teacher@skillup.ru",
      passwordHash,
      fullName: "Иван Преподаватель",
      role: "TEACHER",
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@skillup.ru" },
    update: {},
    create: {
      email: "student@skillup.ru",
      passwordHash,
      fullName: "Мария Студентова",
      role: "STUDENT",
    },
  });

  // Пользователи создаются всегда (upsert), поэтому служебные справочники —
  // события и задания практики — тоже засеиваем до раннего выхода по курсу.
  await seedEvents();
  await seedLabTasks();

  const existing = await prisma.course.findFirst({ where: { title: "Основы веб-разработки" } });
  if (existing) {
    // Длительности записей добавили позже первичного сида — проставляем их для
    // уже существующих уроков, чтобы список в «Курсах» не был пустым.
    await fillDurations();
    console.log("Seed already applied");
    return;
  }

  const course = await prisma.course.create({
    data: {
      title: "Основы веб-разработки",
      description: "React, TypeScript и современный фронтенд для студентов 18–35 лет.",
      teacherId: teacher.id,
      modules: {
        create: [
          {
            title: "Модуль 1. HTML и CSS",
            orderNum: 1,
            lessons: {
              create: [
                {
                  title: "Семантика HTML",
                  content: "Изучаем семантические теги, структуру документа и доступность.",
                  orderNum: 1,
                  durationLabel: "22:00",
                },
                {
                  title: "Адаптивная вёрстка",
                  content: "Flexbox, Grid и адаптивность под планшеты.",
                  orderNum: 2,
                  durationLabel: "27:30",
                },
              ],
            },
          },
          {
            title: "Модуль 2. React",
            orderNum: 2,
            lessons: {
              create: [
                {
                  title: "Компоненты и состояние",
                  content: "Функциональные компоненты, хуки и поток данных.",
                  orderNum: 1,
                },
              ],
            },
          },
        ],
      },
    },
    include: { modules: { include: { lessons: true } } },
  });

  const firstLesson = course.modules[0].lessons[0];

  await prisma.quiz.create({
    data: {
      lessonId: firstLesson.id,
      title: "Проверка: HTML",
      passingScore: 70,
      questions: {
        create: [
          {
            type: "SINGLE_CHOICE",
            prompt: "Какой тег описывает основной контент страницы?",
            points: 2,
            payload: {
              options: [
                { id: "a", text: "<main>", isCorrect: true },
                { id: "b", text: "<div>", isCorrect: false },
                { id: "c", text: "<span>", isCorrect: false },
              ],
            },
          },
          {
            type: "MULTIPLE_CHOICE",
            prompt: "Выберите семантические элементы",
            points: 2,
            payload: {
              options: [
                { id: "a", text: "<article>", isCorrect: true },
                { id: "b", text: "<section>", isCorrect: true },
                { id: "c", text: "<b>", isCorrect: false },
              ],
            },
          },
          {
            type: "MATCHING",
            prompt: "Сопоставьте тег и назначение",
            points: 2,
            payload: {
              matchingPairs: [
                { leftId: "l1", leftText: "<nav>", rightId: "r1", rightText: "Навигация" },
                { leftId: "l2", leftText: "<footer>", rightId: "r2", rightText: "Подвал" },
              ],
            },
          },
          {
            type: "OPEN_ANSWER",
            prompt: "Как называется стандарт доступности веб-контента? (аббревиатура)",
            points: 2,
            payload: { correctAnswers: ["WCAG"], caseSensitive: false },
          },
        ],
      },
    },
  });

  await prisma.enrollment.create({
    data: { userId: student.id, courseId: course.id, progress: 0 },
  });

  await prisma.assignment.create({
    data: {
      lessonId: firstLesson.id,
      title: "Домашнее задание: сверстать страницу профиля",
      description: "Сделайте адаптивную страницу профиля на Flexbox/Grid, приложите ссылку или файл решения.",
      maxScore: 100,
      dueDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    },
  });

  const materialsDir = path.join(process.cwd(), "storage", "materials");
  fs.mkdirSync(materialsDir, { recursive: true });
  const guidePath = path.join(materialsDir, "html-basics.txt");
  fs.writeFileSync(guidePath, "Шпаргалка: семантические теги HTML — main, nav, footer, article, section.");
  await prisma.material.create({
    data: {
      lessonId: firstLesson.id,
      title: "Шпаргалка по HTML",
      fileUrl: "/storage/materials/html-basics.txt",
      mimeType: "text/plain",
      sizeBytes: fs.statSync(guidePath).size,
    },
  });

  await prisma.forumThread.create({
    data: {
      courseId: course.id,
      authorId: student.id,
      title: "Как лучше учить Grid?",
      posts: {
        create: {
          authorId: teacher.id,
          content: "Начните с MDN и затем соберите макет личного кабинета.",
        },
      },
    },
  });

  const start = new Date();
  start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 90 * 60 * 1000);

  await prisma.webinar.create({
    data: {
      courseId: course.id,
      teacherId: teacher.id,
      title: "Живой разбор домашних заданий",
      roomName: "skillup-live-html",
      startTime: start,
      endTime: end,
      isLive: false,
    },
  });

  await fillDurations();

  console.log("Seeded", { admin: admin.email, teacher: teacher.email, student: student.email });
}

/** Проставляет длительность записей демо-курса, если она ещё не задана. */
async function fillDurations(): Promise<void> {
  const durations: Record<string, string> = {
    "Семантика HTML": "22:00",
    "Адаптивная вёрстка": "27:30",
    "Компоненты и состояние": "29:40",
  };
  const lessons = await prisma.lesson.findMany({ where: { durationLabel: null } });
  for (const lesson of lessons) {
    const label = durations[lesson.title];
    if (label) await prisma.lesson.update({ where: { id: lesson.id }, data: { durationLabel: label } });
  }
}

/** Наполнение раздела «События» — те же рубрики и даты, что в макете. */
async function seedEvents() {
  const exists = await prisma.event.findFirst();
  if (exists) return;

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const at = (dayOffset: number, time: string) => {
    const [h, m] = time.split(":").map(Number);
    const d = new Date(start);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const events = [
    { title: "Лайвкодинг: лендинг за час", kind: "лайвкодинг", startAt: at(1, "15:00"), place: "Вебинар", capacity: 80, seedCount: 41 },
    { title: "Хакатон: интерфейс за 4 часа", kind: "хакатон", startAt: at(3, "11:00"), place: "Онлайн и офис", capacity: 60, seedCount: 34 },
    { title: "Мастер-класс: анимации в Figma", kind: "мастер-класс", startAt: at(6, "18:30"), place: "Вебинар", capacity: 120, seedCount: 71 },
    { title: "Карьерный день: резюме и портфолио", kind: "карьера", startAt: at(11, "12:00"), place: "Вебинар", capacity: 200, seedCount: 102 },
    { title: "Открытая лекция: ИИ в разработке", kind: "лекция", startAt: at(17, "19:00"), place: "Вебинар", capacity: 500, seedCount: 188 },
    { title: "Дедлайн итоговых проектов", kind: "дедлайн", startAt: at(24, "23:59"), place: "Платформа", capacity: 0, seedCount: 0 },
  ];

  for (const e of events) {
    await prisma.event.create({ data: e });
  }
}

/** Наполнение раздела «Практика»: четыре интерактивных задания. */
async function seedLabTasks() {
  const tasks = [
    { code: "pz", title: "Соберите функцию в правильном порядке", hint: "def, тело, затем вызов", orderNum: 1, rewardXp: 25 },
    { code: "bg", title: "Найдите строку с ошибкой", hint: "return внутри цикла", orderNum: 2, rewardXp: 25 },
    { code: "ct", title: "Подберите контраст не ниже 4,5", hint: "Уровень AA по WCAG", orderNum: 3, rewardXp: 25 },
    { code: "mm", title: "Найдите пары «структура — скобки»", hint: "list, dict, tuple", orderNum: 4, rewardXp: 25 },
  ];

  for (const t of tasks) {
    await prisma.labTask.upsert({ where: { code: t.code }, update: t, create: t });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });