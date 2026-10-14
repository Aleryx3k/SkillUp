import { Router } from "express";
import fs from "fs";
import path from "path";
import { prisma } from "../prisma";
import { authenticateToken, AuthRequest, requireRole } from "../middleware/auth";
import { uploadVideoTemp, uploadVtt } from "../middleware/upload";
import { storage } from "../services/storage";
import { VideoProcessingPipeline } from "../services/videoPipeline";
import { SubtitleWorker } from "../workers/subtitleWorker";
import crypto from "crypto";

export const videosRouter = Router();

type UploadedFile = { path: string; originalname: string; filename: string };
const fileOf = (req: AuthRequest) => (req as AuthRequest & { file?: UploadedFile }).file;
const extOf = (name: string) => path.extname(name).toLowerCase() || ".mp4";

// Статус обработки видео урока
videosRouter.get("/lessons/:id/video", authenticateToken, async (req: AuthRequest, res) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      videoStatus: true,
      videoUrl: true,
      hlsPlaylistUrl: true,
      subtitlesVttUrl: true,
      videoError: true,
      videoS3Key: true,
    },
  });
  if (!lesson) return res.status(404).json({ error: "Урок не найден" });
  res.json(lesson);
});

// Загрузка видео урока (преподаватель/админ). Обработка асинхронная — сразу отвечаем PROCESSING.
videosRouter.post(
  "/lessons/:id/video",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  uploadVideoTemp.single("file"),
  async (req: AuthRequest, res) => {
    const file = fileOf(req);
    if (!file) return res.status(400).json({ error: "Файл видео не загружен" });

    const exists = await prisma.lesson.findUnique({ where: { id: req.params.id } });
    if (!exists) {
      fs.rmSync(file.path, { force: true });
      return res.status(404).json({ error: "Урок не найден" });
    }

    const lessonId = exists.id;
    const workRoot = path.join(process.cwd(), "storage", "tmp", `work-${lessonId}-${Date.now()}`);
    fs.mkdirSync(workRoot, { recursive: true });
    const stagedPath = path.join(workRoot, `source${extOf(file.originalname)}`);
    fs.copyFileSync(file.path, stagedPath);
    fs.rmSync(file.path, { force: true });

    await prisma.lesson.update({ where: { id: lessonId }, data: { videoStatus: "PROCESSING", videoError: null } });
    res.status(202).json({ status: "PROCESSING" });

    try {
      const result = await VideoProcessingPipeline.process(lessonId, stagedPath, workRoot);
      await prisma.lesson.update({
        where: { id: lessonId },
        data: {
          videoStatus: "READY",
          videoS3Key: result.sourceKey,
          videoUrl: result.videoUrl,
          hlsPlaylistUrl: result.hlsPlaylistUrl ?? null,
          videoError: result.note,
        },
      });
      if (result.keyHex) await prisma.videoKey.create({ data: { lessonId, keyHex: result.keyHex } });
      console.log(`[video] lesson ${lessonId}: ${result.mode} — ${result.note}`);
    } catch (e) {
      await prisma.lesson.update({
        where: { id: lessonId },
        data: { videoStatus: "FAILED", videoError: (e as Error).message },
      });
      console.error("[video] processing failed", e);
    } finally {
      fs.rmSync(workRoot, { recursive: true, force: true });
    }
  }
);

// Автогенерация субтитров (Whisper) — при отсутствии инструментов вернёт понятное сообщение
videosRouter.post(
  "/lessons/:id/video/subtitles/generate",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id } });
    if (!lesson) return res.status(404).json({ error: "Урок не найден" });
    if (!lesson.videoS3Key) return res.status(400).json({ error: "Сначала загрузите видео" });

    const sourceLocal = path.join(process.cwd(), "storage", lesson.videoS3Key);
    if (!fs.existsSync(sourceLocal)) {
      return res.status(400).json({ error: "Исходный файл недоступен локально для обработки" });
    }

    const workRoot = path.join(process.cwd(), "storage", "tmp", `subs-${lesson.id}-${Date.now()}`);
    fs.mkdirSync(workRoot, { recursive: true });
    try {
      const result = await SubtitleWorker.generateFromVideo(lesson.id, sourceLocal, workRoot);
      if (result.vttUrl) {
        await prisma.lesson.update({ where: { id: lesson.id }, data: { subtitlesVttUrl: result.vttUrl } });
      }
      res.json({ ok: !!result.vttUrl, note: result.note, subtitlesVttUrl: result.vttUrl ?? lesson.subtitlesVttUrl });
    } finally {
      fs.rmSync(workRoot, { recursive: true, force: true });
    }
  }
);

// Ручная загрузка VTT-субтитров
videosRouter.post(
  "/lessons/:id/video/subtitles",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  uploadVtt.single("file"),
  async (req: AuthRequest, res) => {
    const file = fileOf(req);
    if (!file) return res.status(400).json({ error: "VTT-файл не загружен" });
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.id } });
    if (!lesson) {
      fs.rmSync(file.path, { force: true });
      return res.status(404).json({ error: "Урок не найден" });
    }
    const key = `videos/${lesson.id}/subtitles.vtt`;
    await storage.saveFile(key, file.path, "text/vtt");
    fs.rmSync(file.path, { force: true });
    const updated = await prisma.lesson.update({
      where: { id: lesson.id },
      data: { subtitlesVttUrl: storage.publicUrl(key) },
    });
    res.json(updated);
  }
);

// Удалить видео урока
videosRouter.delete(
  "/lessons/:id/video",
  authenticateToken,
  requireRole(["TEACHER", "ADMIN"]),
  async (req: AuthRequest, res) => {
    await storage.deletePrefix(`videos/${req.params.id}`);
    await prisma.videoKey.deleteMany({ where: { lessonId: req.params.id } });
    await prisma.lesson.update({
      where: { id: req.params.id },
      data: {
        videoStatus: "NONE",
        videoS3Key: null,
        videoUrl: null,
        hlsPlaylistUrl: null,
        subtitlesVttUrl: null,
        videoError: null,
      },
    });
    res.json({ ok: true });
  }
);

// Служебная проверка возможностей обработки (драйвер хранилища, ffmpeg, whisper)
videosRouter.get("/media/capabilities", authenticateToken, async (_req, res) => {
  const [ffmpeg, whisper] = await Promise.all([
    VideoProcessingPipeline.ffmpegAvailable(),
    SubtitleWorker.whisperAvailable(),
  ]);
  res.json({
    driver: process.env.STORAGE_DRIVER || "local",
    ffmpeg,
    whisper,
    nonce: crypto.randomBytes(4).toString("hex"),
  });
});