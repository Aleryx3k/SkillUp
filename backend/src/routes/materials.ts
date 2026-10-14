import { Router } from "express";
import fs from "fs";
import path from "path";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { uploadMaterial, getUploadedFile } from "../middleware/upload";
import { storage } from "../services/storage";

export const materialsRouter = Router();

// Материалы урока (для всех авторизованных)
materialsRouter.get("/lessons/:id/materials", authenticateToken, async (req: AuthRequest, res) => {
  const materials = await prisma.material.findMany({
    where: { lessonId: req.params.id },
    orderBy: { createdAt: "desc" },
  });
  res.json(materials);
});

// Загрузка материала урока (преподаватель/админ) — файл сохраняется в хранилище (local/S3)
materialsRouter.post(
  "/lessons/:id/materials",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  uploadMaterial.single("file"),
  async (req: AuthRequest, res) => {
    const file = getUploadedFile(req);
    if (!file) return res.status(400).json({ error: "Файл не загружен" });

    const key = `materials/${file.filename}`;
    const sizeBytes = fs.statSync(file.path).size;
    await storage.saveFile(key, file.path, file.mimetype);
    fs.rmSync(file.path, { force: true });

    const title = (req.body.title as string)?.trim() || file.originalname;
    const material = await prisma.material.create({
      data: {
        lessonId: req.params.id,
        title,
        fileUrl: storage.publicUrl(key),
        mimeType: file.mimetype,
        sizeBytes,
      },
    });
    res.json(material);
  }
);

// Удалить материал (преподаватель/админ)
materialsRouter.delete(
  "/materials/:id",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const material = await prisma.material.findUnique({ where: { id: req.params.id } });
    if (!material) return res.status(404).json({ error: "Материал не найден" });
    await storage.deleteKey(`materials/${path.basename(material.fileUrl)}`);
    await prisma.material.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }
);