/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/v1": process.env.API_PROXY || "http://localhost:5000",
      "/storage": process.env.API_PROXY || "http://localhost:5000",
      // WS_PROXY нужен PHP-бэкенду: чат там отдельный процесс (php artisan skillup:ws, порт 5002), а не часть API.
      "/ws": { target: (process.env.WS_PROXY || process.env.API_PROXY || "http://localhost:5000").replace("http", "ws"), ws: true },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    testTimeout: 15_000,
  },
});
