/**
 * Выгрузка всех таблиц PostgreSQL в JSON для переноса в MySQL (Laravel: php artisan skillup:import).
 * Только чтение: данные Node-бэкенда не меняются. См. docs/PHP_DESIGN.md, раздел 3.
 *
 *   npx tsx scripts/export-data.ts <новый каталог>
 *
 * - Все таблицы читаются в одной транзакции REPEATABLE READ: это один согласованный срез базы.
 * - Файлы пишутся во временный каталог, который переименовывается в целевой только после успеха;
 *   существующий каталог не перезаписывается (нельзя получить смесь двух выгрузок).
 * - manifest.json содержит число строк и SHA-256 каждого файла: импорт проверяет и то и другое.
 * - В выгрузке есть хэши паролей, секреты 2FA и ключи видео в открытом виде: каталог создаётся
 *   с правами только для владельца, а после приёмки переноса его нужно удалить.
 */
import "dotenv/config";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { prisma } from "../src/prisma";

// Порядок: родительские таблицы раньше дочерних (так же их загружает импорт).
const TABLES = [
  "users", "courses", "modules", "lessons", "quizzes", "questions", "quiz_submissions",
  "webinars", "webinar_attendance", "webinar_messages", "webinar_poll_votes",
  "forum_threads", "forum_posts", "certificates", "enrollments", "lesson_progress",
  "video_keys", "assignments", "assignment_submissions", "materials", "notifications",
  "events", "event_rsvps", "lab_tasks", "lab_completions", "lesson_notes",
  "activity_days", "audit_logs",
];

// Вопросы выгружаются в физическом порядке строк: в нём их отдавал Node (orderBy не было),
// и по нему импорт проставит новую колонку order_num.
const ORDER_BY: Record<string, string> = { questions: "ctid" };

async function main() {
  const outDir = process.argv[2];
  if (!outDir) throw new Error("Укажите каталог: npx tsx scripts/export-data.ts <каталог>");
  if (fs.existsSync(outDir)) throw new Error(`Каталог ${outDir} уже существует: укажите новый, чтобы не смешать выгрузки`);

  // Все таблицы, которые есть в базе, должны быть в списке: иначе новая таблица молча не перенесётся.
  const present = await prisma.$queryRawUnsafe<{ table_name: string }[]>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '_prisma_migrations'"
  );
  const unknown = present.map((r) => r.table_name).filter((t) => !TABLES.includes(t));
  if (unknown.length) throw new Error(`В базе есть таблицы, которых нет в списке выгрузки: ${unknown.join(", ")}`);

  const tmpDir = `${outDir}.tmp-${process.pid}`;
  fs.mkdirSync(tmpDir, { recursive: true, mode: 0o700 });

  const counts: Record<string, number> = {};
  const sha256: Record<string, string> = {};
  try {
    await prisma.$transaction(
      async (tx) => {
        for (const table of TABLES) {
          const order = ORDER_BY[table] ?? "id";
          const rows = await tx.$queryRawUnsafe<Record<string, unknown>[]>(`SELECT * FROM "${table}" ORDER BY ${order}`);
          const [{ count }] = await tx.$queryRawUnsafe<{ count: bigint }[]>(`SELECT COUNT(*) AS count FROM "${table}"`);
          if (Number(count) !== rows.length) {
            throw new Error(`${table}: выгружено ${rows.length} строк, а COUNT(*) = ${count}`);
          }
          // Date → ISO-строка UTC (toISOString), jsonb — как есть (объекты и массивы различаются).
          const body = JSON.stringify(rows, null, 1);
          fs.writeFileSync(path.join(tmpDir, `${table}.json`), body, { encoding: "utf8", mode: 0o600 });
          counts[table] = rows.length;
          sha256[table] = crypto.createHash("sha256").update(body, "utf8").digest("hex");
          console.log(`${table.padEnd(24)} ${rows.length}`);
        }
      },
      { isolationLevel: "RepeatableRead", timeout: 10 * 60 * 1000 }
    );

    fs.writeFileSync(
      path.join(tmpDir, "manifest.json"),
      JSON.stringify({ source: "postgresql", exportedAt: new Date().toISOString(), tables: counts, sha256 }, null, 2),
      { encoding: "utf8", mode: 0o600 }
    );
    fs.renameSync(tmpDir, outDir);
  } catch (e) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw e;
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`Готово: ${TABLES.length} таблиц, ${total} строк → ${outDir}`);
  console.log("ВНИМАНИЕ: в выгрузке хэши паролей, секреты 2FA и ключи видео. Не передавайте её и удалите после приёмки переноса.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
