import { Router } from "express";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { Xp } from "../services/xp";

export const labRouter = Router();

// Список заданий практики с отметками выполнения текущего пользователя.
labRouter.get("/lab/tasks", authenticateToken, async (req: AuthRequest, res) => {
  const tasks = await prisma.labTask.findMany({ orderBy: { orderNum: "asc" } });
  const done = await prisma.labCompletion.findMany({
    where: { userId: req.user!.id },
    select: { taskId: true, completedAt: true },
  });
  const doneByTask = new Map(done.map((d) => [d.taskId, d.completedAt]));

  res.json(
    tasks.map((t) => ({
      code: t.code,
      title: t.title,
      hint: t.hint,
      rewardXp: t.rewardXp,
      completed: doneByTask.has(t.id),
      completedAt: doneByTask.get(t.id)?.toISOString() ?? null,
    }))
  );
});

// Отметка о выполнении задания. Идемпотентна: повторная отправка не начисляет XP второй раз.
labRouter.post("/lab/tasks/:code/complete", authenticateToken, async (req: AuthRequest, res) => {
  const task = await prisma.labTask.findUnique({ where: { code: req.params.code } });
  if (!task) return res.status(404).json({ error: "Задание не найдено" });

  const existing = await prisma.labCompletion.findUnique({
    where: { taskId_userId: { taskId: task.id, userId: req.user!.id } },
  });
  const alreadyDone = !!existing;

  if (!existing) {
    await prisma.labCompletion.create({ data: { taskId: task.id, userId: req.user!.id } });
    await Xp.markToday(req.user!.id);
  }

  const xp = await Xp.breakdownOf(req.user!.id);
  res.json({ ok: true, alreadyDone, rewardXp: alreadyDone ? 0 : task.rewardXp, xp });
});
