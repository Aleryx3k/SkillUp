import { testDatabaseUrl } from "./testDatabase";

/**
 * Перед прогоном заполняем тестовую базу справочниками (события и задания практики):
 * на них рассчитывают тесты рейтинга и событий. Операция идемпотентна.
 */
export default async function setup() {
  process.env.DATABASE_URL = testDatabaseUrl();
  const { prisma } = await import("../src/prisma");
  const { seedEvents, seedLabTasks } = await import("../src/seedReference");
  try {
    await seedEvents();
    await seedLabTasks();
  } finally {
    await prisma.$disconnect();
  }
}
