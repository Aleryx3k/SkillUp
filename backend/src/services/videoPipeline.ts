import { execFile } from "child_process";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { storage } from "./storage";

function run(cmd: string, args: string[]): Promise<{ ok: boolean; stderr: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, windowsHide: true }, (error, _stdout, stderr) => {
      resolve({ ok: !error, stderr: (stderr as string) || (error ? error.message : "") });
    });
  });
}

export interface PipelineResult {
  mode: "hls" | "original";
  sourceKey: string;
  videoUrl: string;
  hlsPlaylistUrl?: string;
  keyHex?: string;
  note: string;
}

export class VideoProcessingPipeline {
  public static async ffmpegAvailable(): Promise<boolean> {
    return (await run("ffmpeg", ["-version"])).ok;
  }

  // Сохраняет исходник в хранилище и, если доступен ffmpeg, делает шифрованный HLS (AES-128).
  public static async process(lessonId: string, sourcePath: string, workRoot: string): Promise<PipelineResult> {
    const keyPrefix = `videos/${lessonId}`;
    const sourceKey = `${keyPrefix}/${path.basename(sourcePath)}`;
    await storage.saveFile(sourceKey, sourcePath);
    const videoUrl = storage.publicUrl(sourceKey);

    if (!(await this.ffmpegAvailable())) {
      return {
        mode: "original",
        sourceKey,
        videoUrl,
        note: "ffmpeg не установлен — видео доступно в исходном формате без HLS и DRM.",
      };
    }

    const outDir = path.join(workRoot, "hls");
    fs.mkdirSync(outDir, { recursive: true });
    const key = crypto.randomBytes(16);
    const keyHex = key.toString("hex");
    const keyPath = path.join(outDir, "enc.key");
    fs.writeFileSync(keyPath, key);
    const apiBase = process.env.API_PUBLIC_URL || "http://localhost:5000";
    const keyInfoPath = path.join(outDir, "enc.keyinfo");
    fs.writeFileSync(keyInfoPath, `${apiBase}/v1/videos/key/${lessonId}\n${keyPath}\n${keyHex}`);

    const playlistPath = path.join(outDir, "index.m3u8");
    const result = await run("ffmpeg", [
      "-y",
      "-i",
      sourcePath,
      "-c:v",
      "libx264",
      "-crf",
      "21",
      "-preset",
      "fast",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-hls_time",
      "4",
      "-hls_playlist_type",
      "vod",
      "-hls_key_info_file",
      keyInfoPath,
      "-hls_segment_filename",
      path.join(outDir, "segment_%03d.ts"),
      playlistPath,
    ]);

    if (!result.ok) {
      return { mode: "original", sourceKey, videoUrl, note: `Ошибка ffmpeg: ${result.stderr.slice(0, 300)}` };
    }

    await storage.saveDirectory(`${keyPrefix}/hls`, outDir);
    return {
      mode: "hls",
      sourceKey,
      videoUrl,
      hlsPlaylistUrl: storage.publicUrl(`${keyPrefix}/hls/index.m3u8`),
      keyHex,
      note: "HLS-транскодинг завершён (шифрование AES-128).",
    };
  }
}