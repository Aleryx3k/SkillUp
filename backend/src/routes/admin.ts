import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { Audit } from "../services/audit";

export const adminRouter = Router();

const ROLES = ["STUDENT", "TEACHER", "ADMIN"] as const;
type Role = (typeof ROLES)[number];

const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLES as readonly string[]).includes(v);

const shapeUser = (u: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  is2faEnabled: boolean;
  createdAt: Date;
}) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  role: u.role,
  is2faEnabled: u.is2faEnabled,
  createdAt: u.createdAt.toISOString(),
});

// Раздел администрирования смонтирован на /v1/admin, поэтому проверка роли ниже
// применяется только к этому поддереву и не задевает остальные маршруты.
adminRouter.use(authenticateToken, requireRole(["ADMIN"]));

// Список пользователей с их XP (для админских экранов).
adminRouter.get("/users", async (_req: AuthRequest, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  const counts = await Promise.all(
    users.map((u) => prisma.enrollment.count({ where: { userId: u.id } }))
  );
  res.json(users.map((u, i) => ({ ...shapeUser(u), coursesCount: counts[i] })));
});

// Создание пользователя администратором.
adminRouter.post("/users", async (req: AuthRequest, res) => {
  const { email, password, fullName, role } = req.body;
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: "Заполните email, пароль и ФИО" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: "Пароль должен быть не короче 6 символов" });
  }

  const exists = await prisma.user.findUnique({ where: { email: String(email) } });
  if (exists) return res.status(409).json({ error: "Email уже зарегистрирован" });

  // Через админку разрешены все три роли, включая администратора.
  const userRole: Role = isRole(role) ? role : "STUDENT";
  const created = await prisma.user.create({
    data: {
      email: String(email),
      passwordHash: await bcrypt.hash(String(password), 10),
      fullName: String(fullName).trim(),
      role: userRole,
    },
  });

  await Audit.log(req.user!.id, "Администратор", `Создан пользователь ${created.fullName}, роль: ${userRole}`);
  res.json(shapeUser(created));
});

// Смена роли.
adminRouter.patch("/users/:id/role", async (req: AuthRequest, res) => {
  const { role } = req.body;
  if (!isRole(role)) return res.status(400).json({ error: "Неизвестная роль" });

  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) return res.status(404).json({ error: "Пользователь не найден" });

  // Не даём администратору снять роль с себя — иначе он может потерять доступ к разделу.
  if (target.id === req.user!.id && role !== "ADMIN") {
    return res.status(400).json({ error: "Нельзя изменить собственную роль администратора" });
  }

  const updated = await prisma.user.update({ where: { id: target.id }, data: { role } });
  await Audit.log(req.user!.id, "Администратор", `Роль изменена: ${target.fullName} → ${role}`);
  res.json(shapeUser(updated));
});

// Включение/отключение 2FA администратором.
adminRouter.patch("/users/:id/2fa", async (req: AuthRequest, res) => {
  const enabled = req.body?.enabled === true;
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) return res.status(404).json({ error: "Пользователь не найден" });

  const updated = await prisma.user.update({ where: { id: target.id }, data: { is2faEnabled: enabled } });
  await Audit.log(req.user!.id, "Администратор", `2FA ${enabled ? "включена" : "отключена"}: ${target.fullName}`);
  res.json(shapeUser(updated));
});

// Журнал безопасности.
adminRouter.get("/audit", async (_req: AuthRequest, res) => {
  res.json(await Audit.recent(30));
});
