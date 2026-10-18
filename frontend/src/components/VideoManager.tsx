import { useCallback, useEffect, useRef, useState } from "react";
import { api, upload } from "../api";

type VideoInfo = {
  id: string;
  videoStatus: "NONE" | "UPLOADED" | "PROCESSING" | "READY" | "FAILED";
  videoUrl?: string | null;
  hlsPlaylistUrl?: string | null;
  subtitlesVttUrl?: string | null;
  videoError?: string | null;
  videoS3Key?: string | null;
};
type Caps = { driver: string; ffmpeg: boolean; whisper: boolean };

const STATUS_LABEL: Record<string, string> = {
  NONE: "Видео не загружено",
  UPLOADED: "Загружается",
  PROCESSING: "Обработка (транскодинг)...",
  READY: "Готово",
  FAILED: "Ошибка обработки",
};

export default function VideoManager({ lessonId, onUpdated }: { lessonId: string; onUpdated: () => void }) {
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [caps, setCaps] = useState<Caps | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [vtt, setVtt] = useState<File | null>(null);
  const timer = useRef<number | null>(null);

  const loadInfo = useCallback(() => {
    api<VideoInfo>(`/lessons/${lessonId}/video`).then(setInfo).catch(() => setInfo(null));
  }, [lessonId]);

  useEffect(() => {
    loadInfo();
    api<Caps>("/media/capabilities").then(setCaps).catch(() => setCaps(null));
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [loadInfo]);

  // Опрос статуса, пока видео обрабатывается: интервал живёт, пока статус PROCESSING
  // (обработка идёт в очереди и может занять минуты, одного повторного запроса мало).
  const onUpdatedRef = useRef(onUpdated);
  onUpdatedRef.current = onUpdated;
  const videoStatus = info?.videoStatus;
  useEffect(() => {
    if (videoStatus !== "PROCESSING") return;
    const t = window.setInterval(() => {
      loadInfo();
      onUpdatedRef.current();
    }, 2500);
    return () => window.clearInterval(t);
  }, [videoStatus, loadInfo]);

  const uploadVideo = async (file: File) => {
    setBusy(true);
    setMsg("Загрузка файла...");
    try {
      const form = new FormData();
      form.append("file", file);
      await upload(`/lessons/${lessonId}/video`, form);
      setMsg("Файл загружен, идёт обработка...");
      loadInfo();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const generateSubs = async () => {
    setBusy(true);
    setMsg("");
    try {
      const r = await api<{ ok: boolean; note: string }>(`/lessons/${lessonId}/video/subtitles/generate`, { method: "POST" });
      setMsg(r.note);
      loadInfo();
      onUpdated();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const uploadVtt = async () => {
    if (!vtt) return;
    setBusy(true);
    setMsg("");
    try {
      const form = new FormData();
      form.append("file", vtt);
      await upload(`/lessons/${lessonId}/video/subtitles`, form);
      setVtt(null);
      setMsg("Субтитры загружены");
      loadInfo();
      onUpdated();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const removeVideo = async () => {
    if (!confirm("Удалить видео урока?")) return;
    setBusy(true);
    setMsg("");
    try {
      await api(`/lessons/${lessonId}/video`, { method: "DELETE" });
      setMsg("Видео удалено");
      loadInfo();
      onUpdated();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const status = info?.videoStatus || "NONE";
  const badge =
    status === "READY"
      ? "bg-emerald-100 text-emerald-700"
      : status === "FAILED"
      ? "bg-red-100 text-red-700"
      : status === "PROCESSING"
      ? "bg-amber-100 text-amber-700"
      : "bg-slate-200 text-slate-600";

  return (
    <section className="glass space-y-3 rounded-2xl border-slate-200 p-5">
      <div className="flex justify-between items-center">
        <h3 className="font-bold">Видео урока</h3>
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${badge}`}>{STATUS_LABEL[status]}</span>
      </div>

      {caps && (
        <p className="text-xs text-slate-500">
          Хранилище: <b>{caps.driver}</b> · ffmpeg: {caps.ffmpeg ? "есть" : "нет"} · Whisper:{" "}
          {caps.whisper ? "есть" : "нет"}
        </p>
      )}

      <input
        type="file"
        accept="video/*"
        disabled={busy}
        className="text-sm"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) uploadVideo(f);
          e.target.value = "";
        }}
      />

      {info?.videoError && <p className="text-xs text-slate-600">{info.videoError}</p>}
      {msg && <p className="text-sm text-slate-700">{msg}</p>}

      <div className="flex flex-wrap gap-2 items-center pt-1">
        <button disabled={busy} className="btn btn-outline" onClick={generateSubs}>
          Автогенерировать субтитры
        </button>
        <input type="file" accept=".vtt" className="text-sm" onChange={(e) => setVtt(e.target.files?.[0] || null)} />
        <button disabled={busy || !vtt} className="btn btn-outline" onClick={uploadVtt}>
          Загрузить VTT
        </button>
        <button disabled={busy} className="btn btn-danger btn-sm" onClick={removeVideo}>
          Удалить видео
        </button>
      </div>
    </section>
  );
}