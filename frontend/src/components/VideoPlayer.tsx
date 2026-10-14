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
    // поэтому каждый сетевой запрос переносим в наш сервер: он проверяет токен.
    const hls = new Hls({ enableWorker: true, xhrSetup: (xhr, config) => {
      const token = localStorage.getItem("skillup_token");
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
      config.withCredentials = true;
    }});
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