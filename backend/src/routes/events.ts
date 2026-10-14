import { Router } from "express";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { Audit } from "../services/audit";
import { Xp } from "../services/xp";

export const eventsRouter = Router();

/** Собирает представление события для клиента: дата, запись текущего пользователя, заполненность. */
async function present(eventId: string, viewerId: string) {
  const e = await prisma.event.findUnique({ where: { id: eventId } });
  if (!e) return null;

  const rsvp = await prisma.eventRsvp.findUnique({
    where: { eventId_userId: { eventId, userId: viewerId } },
  });
  // Идемпотентный подсчёт: базовое наполнение сида плюс фактические записи.
  const realCount = await prisma.eventRsvp.count({ where: { eventId } });
  const booked = e.seedCount + realCount;
  const capacity = e.capacity;

  return {
    id: e.id,
    title: e.title,
    kind: e.kind,
    startAt: e.startAt.toISOString(),
    place: e.place,
    capacity,
    booked,
    isFull: capacity > 0 && booked >= capacity,
    fillPercent: capacity > 0 ? Math.min(100, Math.round((booked / capacity) * 100)) : 0,
    rsvped: !!rsvp,
  };
}

// Список событий (ближайшие первыми). Доступен всем авторизованным.
eventsRouter.get("/events", authenticateToken, async (req: AuthRequest, res) => {
  const events = await prisma.event.findMany({ orderBy: { startAt: "asc" } });
  const items = await Promise.all(events.map((e) => present(e.id, req.user!.id)));
  res.json(items.filter(Boolean));
});

// Создание события (преподаватель/админ).
eventsRouter.post("/events", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const { title, kind, startAt, place, capacity } = req.body;
  if (!title || !String(title).trim() || !startAt) {
    return res.status(400).json({ error: "Укажите название и дату события" });
  }

  const created = await prisma.event.create({
    data: {
      title: String(title).trim(),
      kind: String(kind || "лекция"),
      startAt: new Date(startAt),
      place: place ? String(place) : "Вебинар",
      capacity: Number(capacity) > 0 ? Number(capacity) : 0,
    },
  });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true } });
  await Audit.log(req.user!.id, user?.fullName || "Пользователь", `Создано событие «${created.title}»`);
  res.json(await present(created.id, req.user!.id));
});

// Запись на событие / отмена. Запись даёт 5 XP.
eventsRouter.post("/events/:id/rsvp", authenticateToken, async (req: AuthRequest, res) => {
  const event = await prisma.event.findUnique({ where: { id: req.params.id } });
  if (!event) return res.status(404).json({ error: "Событие не найдено" });

  const existing = await prisma.eventRsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: req.user!.id } },
  });

  if (existing) {
    await prisma.eventRsvp.delete({ where: { id: existing.id } });
    return res.json({ ...(await present(event.id, req.user!.id)), cancelled: true });
  }

  // Вместимость проверяем только для событий с ограничением (capacity > 0).
  // seedCount — демо-наполнение сида; для созданных вручную событий оно равно нулю.
  if (event.capacity > 0) {
    const realCount = await prisma.eventRsvp.count({ where: { eventId: event.id } });
    if (event.seedCount + realCount >= event.capacity) {
      return res.status(409).json({ error: "Событие заполнено, свободных мест нет" });
    }
  }

  await prisma.eventRsvp.create({ data: { eventId: event.id, userId: req.user!.id } });
  await Xp.markToday(req.user!.id);
  res.json({ ...(await present(event.id, req.user!.id)), cancelled: false });
});

// Удаление события (преподаватель/админ).
eventsRouter.delete("/events/:id", authenticateToken, requireRole(["TEACHER", "ADMIN"]), async (req: AuthRequest, res) => {
  const event = await prisma.event.findUnique({ where: { id: req.params.id } });
  if (!event) return res.status(404).json({ error: "Событие не найдено" });
  await prisma.event.delete({ where: { id: event.id } });
  res.json({ ok: true });
});
