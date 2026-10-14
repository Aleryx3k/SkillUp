import "dotenv/config";
import { createServer } from "./app";
import { prisma } from "./prisma";

const server = createServer();
const port = Number(process.env.PORT || 5000);

server.listen(port, () => {
  console.log(`SkillUp API on :${port}`);
});

// Сеть не обслуживается, пока жив HTTP-сервер: логируем и продолжаем работу,
// иначе одна неудачная ошибка в маршруте роняет весь API (Express 4 не ловит
// отклонённые промисы async-обработчиков).
process.on("unhandledRejection", (reason) => {
  console.error("[api] unhandledRejection:", reason instanceof Error ? reason.message : reason);
});

process.on("uncaughtException", (err) => {
  console.error("[api] uncaughtException:", err?.message || err);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
