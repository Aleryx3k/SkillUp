import { Router } from "express";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { Xp } from "../services/xp";

export const ratingRouter = Router();

// Сводка рейтинга для текущего пользователя: XP, серия, достижения, место.
ratingRouter.get("/rating/me", authenticateToken, async (req: AuthRequest, res) => {
  res.json(await Xp.summary(req.user!.id));
});

// Таблица лидеров.
ratingRouter.get("/rating", authenticateToken, async (req: AuthRequest, res) => {
  const { rows, myRank } = await Xp.leaderboard(req.user!.id);
  res.json({ rows, myRank });
});

// Отметка активности: вызывается клиентом при заходе в кабинет, чтобы «серия» росла.
ratingRouter.post("/me/activity", authenticateToken, async (req: AuthRequest, res) => {
  const streak = await Xp.markToday(req.user!.id);
  res.json({ streak });
});
