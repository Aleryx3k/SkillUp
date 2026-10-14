import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Стресс-тесты запускаются отдельно: npm run test:stress
    exclude: ["**/node_modules/**", "tests/stress/**"],
    environment: "node",
    testTimeout: 20_000,
    hookTimeout: 20_000,
    // Один файл за раз: тесты делят одну PostgreSQL и module-state WebSocket-хаба.
    pool: "forks",
    fileParallelism: false,
    // В тестах Redis не участвует (fanout локальный) — убираем попытки подключения и шум в логах.
    env: { REDIS_URL: "" },
  },
});
