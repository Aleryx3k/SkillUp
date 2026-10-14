import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import speakeasy from "speakeasy";
import QRCode from "qrcode";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { Audit } from "../services/audit";
import { Xp } from "../services/xp";

export const authRouter = Router();

const signToken = (user: { id: string; role: string; email: string }) =>
  jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET as string, {
    expiresIn: "7d",
  });

authRouter.post("/register", async (req, res) => {
  const { email, password, fullName, role } = req.body;
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: "Заполните все поля" });
  }
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return res.status(409).json({ error: "Email уже зарегистрирован" });
  const allowed = ["STUDENT", "TEACHER"];
  const userRole = allowed.includes(role) ? role : "STUDENT";
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, fullName, role: userRole },
  });
  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, is2faEnabled: user.is2faEnabled },
  });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ error: "Неверный email или пароль" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Неверный email или пароль" });

  if (user.is2faEnabled) {
    const pending = jwt.sign({ id: user.id, pending2fa: true }, process.env.JWT_SECRET as string, {
      expiresIn: "10m",
    });
    return res.json({ requires2fa: true, pendingToken: pending });
  }

  const token = signToken(user);
  // Успешный вход — событие безопасности; заодно отмечаем активный день для «серии».
  await Audit.log(user.id, user.fullName, `Вход: ${user.role}, пароль`);
  await Xp.markToday(user.id).catch(() => undefined);
  res.json({
    token,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, is2faEnabled: user.is2faEnabled },
  });
});

authRouter.post("/2fa/verify-login", async (req, res) => {
  const { pendingToken, code } = req.body;
  try {
    const decoded = jwt.verify(pendingToken, process.env.JWT_SECRET as string) as { id: string; pending2fa?: boolean };
    if (!decoded.pending2fa) return res.status(400).json({ error: "Неверный этап входа" });
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user?.totpSecret) return res.status(400).json({ error: "2FA не настроена" });
    const verified = speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: "base32",
      token: code,
      window: 1,
    });
    if (!verified) return res.status(400).json({ error: "Неверный код 2FA" });
    const token = signToken(user);
    await Audit.log(user.id, user.fullName, `Вход: ${user.role}, 2FA пройдена`);
    await Xp.markToday(user.id).catch(() => undefined);
    res.json({
      token,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, is2faEnabled: user.is2faEnabled },
    });
  } catch {
    res.status(403).json({ error: "Сессия 2FA истекла" });
  }
});

authRouter.get("/me", authenticateToken, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, fullName: true, role: true, is2faEnabled: true, createdAt: true },
  });
  res.json(user);
});

authRouter.patch("/me", authenticateToken, async (req: AuthRequest, res) => {
  const { fullName } = req.body;
  if (!fullName || !String(fullName).trim()) {
    return res.status(400).json({ error: "Укажите ФИО" });
  }
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { fullName: String(fullName).trim() },
    select: { id: true, email: true, fullName: true, role: true, is2faEnabled: true, createdAt: true },
  });
  res.json(user);
});

authRouter.post("/change-password", authenticateToken, async (req: AuthRequest, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Заполните все поля" });
  }
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: "Новый пароль должен быть не короче 6 символов" });
  }
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: "Пользователь не найден" });
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) return res.status(400).json({ error: "Неверный текущий пароль" });
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  res.json({ ok: true });
});

authRouter.post("/2fa/setup", authenticateToken, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  const secret = speakeasy.generateSecret({ name: `SkillUp (${user?.email})` });
  await prisma.user.update({
    where: { id: req.user!.id },
    data: { totpSecret: secret.base32, is2faEnabled: false },
  });
  const qr = await QRCode.toDataURL(secret.otpauth_url || "");
  res.json({ qr, secret: secret.base32 });
});

authRouter.post("/2fa/enable", authenticateToken, async (req: AuthRequest, res) => {
  const { code } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user?.totpSecret) return res.status(400).json({ error: "Сначала настройте 2FA" });
  const verified = speakeasy.totp.verify({
    secret: user.totpSecret,
    encoding: "base32",
    token: code,
    window: 1,
  });
  if (!verified) return res.status(400).json({ error: "Неверный код 2FA" });
  await prisma.user.update({ where: { id: user.id }, data: { is2faEnabled: true } });
  res.json({ ok: true });
});
