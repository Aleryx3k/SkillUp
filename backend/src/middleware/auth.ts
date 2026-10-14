import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import speakeasy from "speakeasy";
import { prisma } from "../prisma";

export interface AuthRequest extends Request {
  user?: { id: string; role: "STUDENT" | "TEACHER" | "ADMIN"; is2faVerified?: boolean };
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.status(401).json({ error: "Доступ запрещен: токен отсутствует" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id?: string };
    if (!decoded.id) return res.status(403).json({ error: "Недействительный токен" });

    // Роль всегда берём из БД, чтобы изменение прав вступало в силу без повторного входа.
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, role: true },
    });
    if (!dbUser) return res.status(403).json({ error: "Пользователь не найден" });

    req.user = { id: dbUser.id, role: dbUser.role };
    next();
  } catch {
    return res.status(403).json({ error: "Недействительный токен" });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Недостаточно прав доступа" });
    }
    next();
  };
};

export const verify2FAStep = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers["x-2fa-code"] as string;
  if (!token || !req.user) {
    return res.status(401).json({ error: "Требуется двухфакторная аутентификация" });
  }

  const dbUser = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!dbUser?.totpSecret) {
    return res.status(401).json({ error: "2FA не настроена" });
  }

  const verified = speakeasy.totp.verify({
    secret: dbUser.totpSecret,
    encoding: "base32",
    token,
    window: 1,
  });

  if (!verified) {
    return res.status(400).json({ error: "Неверный код 2FA" });
  }

  next();
};
