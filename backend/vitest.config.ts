import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./tests/testDatabase";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Стресс-тесты запускаются отдельно: npm run test:stress
    exclude: ["**/node_modules/**", "tests/stress/**"],
    environment: "node",
    globalSetup: ["./tests/globalSetup.ts"],
    testTimeout: 20_000,
    hookTimeout: 20_000,
    // Один файл за раз: тесты делят одну PostgreSQL и module-state WebSocket-хаба.
    pool: "forks",
    fileParallelism: false,
    // В тестах Redis не участвует (fanout локальный) — убираем попытки подключения и шум в логах.
    // Отдельная база *_test: рабочие данные тесты не трогают (см. tests/testDatabase.ts).
    env: { REDIS_URL: "", DATABASE_URL: testDatabaseUrl() },
  },
});
