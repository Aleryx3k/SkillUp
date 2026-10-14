import { Router } from "express";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

export const notificationsRouter = Router();

// Мои уведомления
notificationsRouter.get("/me/notifications", authenticateToken, async (req: AuthRequest, res) => {
  const items = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(items);
});

// Количество непрочитанных
notificationsRouter.get("/me/notifications/unread-count", authenticateToken, async (req: AuthRequest, res) => {
  const count = await prisma.notification.count({ where: { userId: req.user!.id, isRead: false } });
  res.json({ count });
});

// Прочитать одно
notificationsRouter.post("/notifications/:id/read", authenticateToken, async (req: AuthRequest, res) => {
  await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user!.id },
    data: { isRead: true },
  });
  res.json({ ok: true });
});

// Прочитать все
notificationsRouter.post("/me/notifications/read-all", authenticateToken, async (req: AuthRequest, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user!.id, isRead: false }, data: { isRead: true } });
  res.json({ ok: true });
});