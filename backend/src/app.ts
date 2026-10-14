import "dotenv/config";
import { authenticateToken, AuthRequest } from "./middleware/auth";
import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import { createWebinarHub } from "./services/webinarHub";
import { authRouter } from "./routes/auth";
import { apiRouter } from "./routes/api";
import { assignmentsRouter } from "./routes/assignments";
import { materialsRouter } from "./routes/materials";
import { videosRouter } from "./routes/videos";
import { notificationsRouter } from "./routes/notifications";
import { webinarsRouter } from "./routes/webinars";
import { eventsRouter } from "./routes/events";
import { labRouter } from "./routes/lab";
import { ratingRouter } from "./routes/rating";
import { dashboardRouter } from "./routes/dashboard";
import { adminRouter } from "./routes/admin";

/** Собирает Express-приложение (все маршруты и middleware). Отдельно от listen — чтобы тесты могли поднять свой экземпляр. */
export function createApp(): express.Express {
  const app = express();
  app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173", credentials: true }));
  app.use(express.json({ limit: "10mb" }));
  app.use(
    "/storage",
    (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
      // Сертификаты для публичной проверки по коду остаются открытыми.
      if (req.path.startsWith("/certificates/") || req.path.startsWith("/certs/")) {
        return express.static(path.join(process.cwd(), "storage"))(req, res, next);
      }

      const token = (req.headers.authorization || "").split(" ")[1];
      if (!token) {
        return res.status(401).json({
          error: "Доступ к файлам разрешён только авторизованным пользователям (просмотр HLS/DRM)",
        });
      }
      authenticateToken(req, res, next);
    }
  );

  app.use("/v1/auth", authRouter);
  app.use("/v1", assignmentsRouter);
  app.use("/v1", materialsRouter);
  app.use("/v1", videosRouter);
  app.use("/v1", notificationsRouter);
  app.use("/v1", webinarsRouter);
  app.use("/v1", eventsRouter);
  app.use("/v1", labRouter);
  app.use("/v1", ratingRouter);
  app.use("/v1", dashboardRouter);
  app.use("/v1/admin", adminRouter);
  app.use("/v1", apiRouter);

  // Единый обработчик ошибок: маршрут не должен ронять процесс и должен отвечать JSON-ом.
  app.use(
    (err: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error("[api] необработанная ошибка в маршруте:", err?.message || err);
      if (res.headersSent) return next(err);
      res.status(500).json({ error: "Внутренняя ошибка сервера" });
    }
  );

  app.get("/health", (_req, res) => res.json({ status: "ok", latencyMs: 1 }));
  return app;
}

/** HTTP-сервер с приложением и WebSocket-хабом (/ws): комнаты вебинаров, чат, модерация, Redis-fanout. */
export function createServer(): http.Server {
  const server = http.createServer(createApp());
  createWebinarHub(server);
  return server;
}
