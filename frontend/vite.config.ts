/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // API — Laravel (php artisan serve, порт 8000); чат вебинаров — отдельный процесс (php artisan skillup:ws, порт 5002).
      "/v1": process.env.API_PROXY || "http://localhost:8000",
      "/storage": process.env.API_PROXY || "http://localhost:8000",
      "/ws": { target: (process.env.WS_PROXY || "http://localhost:5002").replace("http", "ws"), ws: true },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    testTimeout: 15_000,
  },
});
