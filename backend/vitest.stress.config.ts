import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./tests/testDatabase";

/** Конфиг стресс-тестов: длинные таймауты, запуск отдельно от npm test (npm run test:stress). */
export default defineConfig({
  test: {
    include: ["tests/stress/**/*.test.ts"],
    environment: "node",
    testTimeout: 300_000,
    hookTimeout: 120_000,
    // Последовательно: стресс делит одну PostgreSQL и один module-state хаба.
    pool: "forks",
    fileParallelism: false,
    // В тестах Redis не участвует — fanout локальный.
    env: { REDIS_URL: "", DATABASE_URL: testDatabaseUrl() },
  },
});
