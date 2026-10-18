import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { getUser } from "../api";

// Универсальный плеер: HLS (m3u8) через hls.js, иначе — нативное воспроизведение (mp4 и др.).
// Поверх видео — водяной знак с именем и почтой зрителя: он медленно перемещается и остаётся в полноэкранном режиме
// (полноэкранным становится контейнер, а не сам <video>), поэтому запись экрана остаётся привязанной к аккаунту.
export default function VideoPlayer({
  src,
  subtitlesUrl,
}: {
  src: string;
  subtitlesUrl?: string | null;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const isHls = src.toLowerCase().includes(".m3u8");
  const user = getUser<{ fullName?: string; email?: string }>();
  const mark = [user?.fullName, user?.email].filter(Boolean).join(" · ");
  const [pos, setPos] = useState({ x: 6, y: 10 });

  useEffect(() => {
    if (!mark) return;
    const t = window.setInterval(() => setPos({ x: 4 + Math.random() * 52, y: 8 + Math.random() * 70 }), 15000);
    return () => window.clearInterval(t);
  }, [mark]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // Обычный файл (исходный формат без HLS): нативное воспроизведение.
    if (!isHls) {
      video.src = src;
      return () => video.removeAttribute("src");
    }

    // hls.js сам не прикрепляет Authorization к плейлисту: добавляем токен к запросам к нашему серверу, он его проверяет.
    // Сегменты и ключ в плейлисте уже с подписями. Чужим хостам (например, ссылке S3) токен не отдаём.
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
  }, [src, isHls]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrapRef.current?.requestFullscreen?.();
  };

  return (
    <div ref={wrapRef} className="relative overflow-hidden rounded-2xl bg-black">
      <video
        ref={ref}
        className="w-full bg-black"
        controls
        controlsList="nofullscreen nodownload"
        crossOrigin="anonymous"
        playsInline
      >
        {subtitlesUrl && <track kind="subtitles" srcLang="ru" src={subtitlesUrl} default />}
      </video>
      {mark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute select-none whitespace-nowrap text-xs font-semibold text-white"
          style={{ left: `${pos.x}%`, top: `${pos.y}%`, opacity: 0.22, textShadow: "0 0 3px rgba(0,0,0,.6)", transition: "left 4s ease, top 4s ease" }}
        >
          {mark}
        </div>
      )}
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-label="Во весь экран"
        title="Во весь экран"
        className="absolute right-2 top-2 rounded-md bg-black/50 px-2 py-1 text-xs font-semibold text-white hover:bg-black/70"
      >
        Во весь экран
      </button>
    </div>
  );
}
