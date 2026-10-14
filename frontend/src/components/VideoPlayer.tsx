import { useEffect, useRef } from "react";
import Hls from "hls.js";

// Универсальный плеер: HLS (m3u8) через hls.js, иначе — нативное воспроизведение (mp4 и др.)
export default function VideoPlayer({
  src,
  subtitlesUrl,
}: {
  src: string;
  subtitlesUrl?: string | null;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const isHls = src.toLowerCase().includes(".m3u8");

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // hls.js сам не прикрепляет Authorization к вложениям (ключу и сегментам),
    // поэтому добавляем токен к каждому запросу к нашему серверу: он его проверяет.
    // Чужим хостам (например, ссылке S3) токен не отдаём.
    const apiOrigin = new URL(src, window.location.href).origin;
    const hls = new Hls({
      enableWorker: true,
      xhrSetup: (xhr, url) => {
        if (new URL(url, window.location.href).origin !== apiOrigin) return;
        const token = localStorage.getItem("skillup_token");
        if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.withCredentials = true;
      },
    });
    hls.loadSource(src);
    hls.attachMedia(video);
    return () => hls.destroy();
  }, [src]);

  return (
    <video ref={ref} className="w-full rounded-2xl bg-black" controls crossOrigin="anonymous" playsInline>
      {subtitlesUrl && <track kind="subtitles" srcLang="ru" src={subtitlesUrl} default />}
    </video>
  );
}