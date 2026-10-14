import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { storage } from "../services/storage";

function run(cmd: string, args: string[]): Promise<{ ok: boolean; stderr: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, windowsHide: true }, (error, _stdout, stderr) => {
      resolve({ ok: !error, stderr: (stderr as string) || (error ? error.message : "") });
    });
  });
}

export class SubtitleWorker {
  public static async whisperAvailable(): Promise<boolean> {
    return (await run("whisper", ["--help"])).ok;
  }

  // Автогенерация субтитров: извлечение аудио через ffmpeg + распознавание через Whisper.
  public static async generateFromVideo(
    lessonId: string,
    sourcePath: string,
    workRoot: string
  ): Promise<{ vttUrl?: string; note: string }> {
    if (!(await this.whisperAvailable())) {
      return { note: "Whisper не установлен — автогенерация недоступна. Загрузите VTT-файл вручную." };
    }

    const outDir = path.join(workRoot, "subs");
    fs.mkdirSync(outDir, { recursive: true });
    const audio = path.join(workRoot, "audio.mp3");
    const conv = await run("ffmpeg", ["-y", "-i", sourcePath, "-vn", "-acodec", "libmp3lame", "-q:a", "4", audio]);
    if (!conv.ok) return { note: "Не удалось извлечь аудио (нужен ffmpeg)." };

    const w = await run("whisper", [
      audio,
      "--model",
      "medium",
      "--language",
      "Russian",
      "--output_format",
      "vtt",
      "--output_dir",
      outDir,
    ]);
    if (!w.ok) return { note: "Ошибка Whisper при распознавании." };

    const vtt = fs.readdirSync(outDir).find((f) => f.toLowerCase().endsWith(".vtt"));
    if (!vtt) return { note: "VTT-файл не создан." };

    const key = `videos/${lessonId}/subtitles.vtt`;
    await storage.saveFile(key, path.join(outDir, vtt), "text/vtt");
    return { vttUrl: storage.publicUrl(key), note: "Субтитры сгенерированы (Whisper)." };
  }
}