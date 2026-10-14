import { prisma } from "./prisma";

/** Наполнение раздела «События» — те же рубрики и даты, что в макете. */
export async function seedEvents() {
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
export async function seedLabTasks() {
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
