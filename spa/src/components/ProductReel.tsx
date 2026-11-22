/**
 * ProductReel.tsx — Reel Engine & Interactive Scenes
 *
 * Owned jointly by Team 2:
 *  - Orchestration & Container: @dev-reel-engine
 *  - 4 Interactive Scene Views: @dev-reel-scenes (Scene0Video, Scene1Quiz, Scene2Webinar, Scene3QR)
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ReelScene {
  /** Short label for the pill nav, e.g. "01 Видео" */
  label?: string;
  /** Scene content rendered by @dev-reel-scenes */
  content: React.ReactNode;
}

export type ReelSceneItem = ReelScene | React.ReactNode;

export interface ProductReelProps {
  /** Array of scenes. Accepts ReelScene objects or ReactNode elements. Defaults to canonical SkillUp scenes. */
  scenes?: ReelSceneItem[];
  /** Auto-advance interval in ms (default 4500) */
  intervalMs?: number;
  /** ARIA label for the outer container */
  ariaLabel?: string;
  /** Called whenever the active scene index changes */
  onSceneChange?: (index: number) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCENE 0: 24-Bar GPU Equalizer, Live Timecode Scrubber, Whisper VTT
// ─────────────────────────────────────────────────────────────────────────────

const BAR_COUNT = 24;

export const Scene0Video: React.FC = () => {
  const reduced = prefersReducedMotion();
  const [bars, setBars] = useState<number[]>(() =>
    Array.from({ length: BAR_COUNT }, (_, i) =>
      0.18 + 0.62 * Math.sin((i / (BAR_COUNT - 1)) * Math.PI)
    )
  );
  // Timecode animation: 04:18 (258s) -> 04:23 (263s)
  const [currentTimeSec, setCurrentTimeSec] = useState(258.0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduced) return;
    const startTs = performance.now();
    const duration = 4500; // loop with reel interval

    const loop = (now: number) => {
      const elapsed = now - startTs;
      const progress = (elapsed % duration) / duration;
      // Animate timecode smoothly from 258.0 to 263.0
      setCurrentTimeSec(258.0 + progress * 5.0);

      // Animate 24 equalizer bars
      const t = now * 0.0032;
      setBars(
        Array.from({ length: BAR_COUNT }, (_, i) => {
          const wave1 = Math.sin(t * 1.8 + i * 0.45);
          const wave2 = Math.cos(t * 2.6 - i * 0.32);
          const base = 0.2 + 0.65 * Math.abs(wave1 * 0.6 + wave2 * 0.4);
          return Math.min(1, Math.max(0.12, base));
        })
      );

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  // Format mm:ss and fractions
  const totalSec = Math.floor(currentTimeSec);
  const mins = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSec % 60).toString().padStart(2, '0');
  const frac = Math.floor((currentTimeSec % 1) * 10);
  const scrubPercent = Math.min(
    100,
    Math.max(0, ((currentTimeSec - 258) / 5) * 100)
  );

  return (
    <div className="scene-wrap scene-video" aria-label="Плеер HLS с Whisper субтитрами">
      {/* Top player badge row */}
      <div className="scene-badge-row">
        <div className="scene-live-tag">
          <span className="live-dot-red" aria-hidden="true" />
          <span>HLS AES-128</span>
        </div>
        <span className="scene-codec-tag">1080p60 · WebVTT</span>
        <span className="scene-pill-lemon">Whisper AI v3</span>
      </div>

      {/* 24-Bar GPU Equalizer */}
      <div className="eq-container" aria-label="Аудио-эквалайзер 24 полосы" role="img">
        {bars.map((height, i) => {
          const pct = Math.round(height * 100);
          return (
            <div key={i} className="eq-bar-col">
              <div
                className="eq-bar-fill"
                style={{
                  height: `${pct}%`,
                  background:
                    i < 8
                      ? 'linear-gradient(180deg, #60A5FA 0%, #2F4BFF 100%)'
                      : i < 18
                      ? 'linear-gradient(180deg, #A78BFA 0%, #2F4BFF 100%)'
                      : 'linear-gradient(180deg, #FFE45C 0%, #F59E0B 100%)',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Live Timecode Scrubber */}
      <div className="scrubber-card">
        <div className="scrubber-labels">
          <div className="timecode-display">
            <span className="tc-play-icon" aria-hidden="true">▶</span>
            <span className="tc-value tabular">
              {mins}:{secs}.{frac}
            </span>
          </div>
          <span className="tc-total tabular">36:00.0</span>
        </div>
        <div className="scrub-track">
          <div
            className="scrub-fill"
            style={{ width: `${reduced ? 60 : scrubPercent}%` }}
          >
            <span className="scrub-thumb" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Whisper VTT Subtitles */}
      <div className="whisper-vtt-box" aria-live="polite">
        <div className="vtt-meta">
          <span className="vtt-track-id">00:04:18.420 ➔ 00:04:23.100</span>
          <span className="vtt-lang">RU · Auto-sync</span>
        </div>
        <p className="vtt-text">
          <span className="vtt-mark">▶ Whisper:</span> «f-строки подставляют значения прямо внутрь фигурных скобок…»
        </p>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SCENE 1: Animated SVG XP Gauge Ring (0% -> 92%), +40 XP Pop, Staggered Chips
// ─────────────────────────────────────────────────────────────────────────────

const QUIZ_CHIPS = [
  { icon: '✓', title: 'Выбор', desc: '1 или несколько ответов' },
  { icon: '✓', title: 'Пары', desc: 'Сопоставление терминов' },
  { icon: '✓', title: 'Ввод текста', desc: 'Эталонный regex-ответ' },
];

export const Scene1Quiz: React.FC = () => {
  const reduced = prefersReducedMotion();
  const [xpPercent, setXpPercent] = useState(reduced ? 92 : 0);
  const [showBadge, setShowBadge] = useState(reduced);
  const [chipsVisible, setChipsVisible] = useState(reduced ? 3 : 0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduced) {
      setXpPercent(92);
      setShowBadge(true);
      setChipsVisible(3);
      return;
    }

    setXpPercent(0);
    setShowBadge(false);
    setChipsVisible(0);

    const startTs = performance.now();
    const duration = 1200;

    const t1 = setTimeout(() => setChipsVisible(1), 120);
    const t2 = setTimeout(() => setChipsVisible(2), 260);
    const t3 = setTimeout(() => setChipsVisible(3), 400);

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const p = Math.min(elapsed / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(eased * 92);
      setXpPercent(val);

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setShowBadge(true);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [reduced]);

  // SVG circle calculations
  const radius = 50;
  const strokeWidth = 9;
  const circumference = 2 * Math.PI * radius; // ~314.16
  const strokeDashoffset = circumference * (1 - xpPercent / 100);

  return (
    <div className="scene-wrap scene-quiz" aria-label="Интерактивные тесты и XP прогресс">
      <div className="scene-badge-row">
        <span className="scene-pill-lemon">4 формата тестов</span>
        <span className="scene-codec-tag">Антисписывание · Эталоны на сервере</span>
      </div>

      <div className="quiz-center-row">
        {/* SVG Ring Gauge */}
        <div className="gauge-wrap" aria-label={`Прогресс тестов: ${xpPercent}%`} role="img">
          <svg
            className="gauge-svg"
            width="128"
            height="128"
            viewBox="0 0 128 128"
          >
            <defs>
              <linearGradient id="xpGaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2F4BFF" />
                <stop offset="50%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#FFE45C" />
              </linearGradient>
            </defs>
            {/* Background track */}
            <circle
              className="gauge-track"
              cx="64"
              cy="64"
              r={radius}
              strokeWidth={strokeWidth}
            />
            {/* Animated gauge fill */}
            <circle
              className="gauge-fill"
              cx="64"
              cy="64"
              r={radius}
              strokeWidth={strokeWidth}
              stroke="url(#xpGaugeGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 64 64)"
            />
          </svg>

          {/* Number inside ring */}
          <div className="gauge-content">
            <span className="gauge-val font-display tabular">{xpPercent}%</span>
            <span className="gauge-sub">Точность</span>
          </div>

          {/* +40 XP Pop Badge */}
          {showBadge && (
            <div className="xp-pop-badge font-display" aria-live="polite">
              +40 XP
            </div>
          )}
        </div>

        {/* Staggered Check Chips */}
        <div className="quiz-chips-col">
          {QUIZ_CHIPS.map((chip, idx) => {
            const isVisible = idx < chipsVisible;
            return (
              <div
                key={chip.title}
                className={`quiz-chip-item ${isVisible ? 'is-visible' : ''}`}
                style={{
                  transitionDelay: `${idx * 80}ms`,
                }}
              >
                <span className="chip-check-icon">{chip.icon}</span>
                <div className="chip-text-wrap">
                  <span className="chip-title">{chip.title}</span>
                  <span className="chip-desc">{chip.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="quiz-footer-note">
        <span className="qf-dot" aria-hidden="true" />
        <span>Мгновенный разбор ошибок и начисление опыта в профиль</span>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SCENE 2: Live Webinar Simulation, 2 Cascading Chat Msgs, 84% Yes Poll Bar
// ─────────────────────────────────────────────────────────────────────────────

export const Scene2Webinar: React.FC = () => {
  const reduced = prefersReducedMotion();
  const [msgCount, setMsgCount] = useState(reduced ? 2 : 0);
  const [pollPercent, setPollPercent] = useState(reduced ? 84 : 0);

  useEffect(() => {
    if (reduced) {
      setMsgCount(2);
      setPollPercent(84);
      return;
    }

    setMsgCount(0);
    setPollPercent(0);

    // Message 1 enters after 300ms
    const t1 = setTimeout(() => setMsgCount(1), 300);
    // Message 2 enters after 900ms
    const t2 = setTimeout(() => setMsgCount(2), 900);

    // Poll bar begins growing after 1200ms
    const t3 = setTimeout(() => {
      const startTs = performance.now();
      const dur = 1000;
      const animPoll = (now: number) => {
        const p = Math.min((now - startTs) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setPollPercent(Math.round(eased * 84));
        if (p < 1) requestAnimationFrame(animPoll);
      };
      requestAnimationFrame(animPoll);
    }, 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [reduced]);

  return (
    <div className="scene-wrap scene-webinar" aria-label="Живой вебинар с интерактивом">
      {/* Webinar Top Bar */}
      <div className="scene-badge-row">
        <div className="scene-live-tag">
          <span className="live-dot-red" aria-hidden="true" />
          <span>ПРЯМОЙ ЭФИР</span>
        </div>
        <span className="scene-pill-lemon">500 / 500 мест</span>
        <span className="scene-codec-tag">Jitsi + WebSocket</span>
      </div>

      {/* Cascading Chat */}
      <div className="webinar-chat-box" aria-label="Чат вебинара" aria-live="polite">
        {/* Message 1 (Student) */}
        <div
          className={`chat-msg msg-student ${msgCount >= 1 ? 'is-visible' : ''}`}
        >
          <div className="chat-avatar student-avatar">АМ</div>
          <div className="chat-bubble">
            <div className="chat-author">
              <span className="author-name">Алексей М.</span>
              <span className="author-tag">Студент</span>
            </div>
            <p className="chat-text">
              «f-строки работают быстрее обычного format() в цикле?»
            </p>
          </div>
        </div>

        {/* Message 2 (Instructor) */}
        <div
          className={`chat-msg msg-instructor ${msgCount >= 2 ? 'is-visible' : ''}`}
        >
          <div className="chat-avatar instructor-avatar">ИС</div>
          <div className="chat-bubble instructor-bubble">
            <div className="chat-author">
              <span className="author-name">Илья С.</span>
              <span className="author-tag pro-tag">Преподаватель</span>
            </div>
            <p className="chat-text">
              «Да! CPython преобразует их в байт-код BUILD_STRING без накладных вызовов.»
            </p>
          </div>
        </div>
      </div>

      {/* Live Poll Widget */}
      <div className="webinar-poll-card">
        <div className="poll-header">
          <span className="poll-icon">📊</span>
          <span className="poll-title">Опрос: Готовы писать код прямо в браузере?</span>
        </div>
        <div className="poll-bar-track">
          <div
            className="poll-bar-fill"
            style={{ width: `${pollPercent}%` }}
          >
            <span className="poll-bar-label font-display">Да — {pollPercent}%</span>
          </div>
          <span className="poll-bar-no">Нет 16%</span>
        </div>
        <div className="poll-meta">
          <span>420 из 500 участников проголосовали</span>
          <span className="poll-badge-live">Live</span>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SCENE 3: QR Certificate Card, Scanning Laser Bar, SVG Matrix, ✓ Подлинный
// ─────────────────────────────────────────────────────────────────────────────

// Realistic 21x21 QR Code Pattern for "SKILLUP-DEMO"
const QR_SIZE = 21;
const QR_GRID: number[][] = [
  [1,1,1,1,1,1,1, 0, 1,0,1,0,1, 0, 1,1,1,1,1,1,1],
  [1,0,0,0,0,0,1, 0, 0,1,0,1,0, 0, 1,0,0,0,0,0,1],
  [1,0,1,1,1,0,1, 0, 1,1,0,0,1, 0, 1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1, 0, 0,0,1,1,0, 0, 1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1, 0, 1,0,1,0,1, 0, 1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1, 0, 0,1,0,1,0, 0, 1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1, 0, 1,0,1,0,1, 0, 1,1,1,1,1,1,1],
  [0,0,0,0,0,0,0, 0, 0,1,1,0,0, 0, 0,0,0,0,0,0,0],
  [1,0,1,1,0,1,1, 1, 0,0,1,1,0, 1, 1,0,1,1,0,1,1],
  [0,1,0,0,1,0,0, 1, 1,0,1,0,1, 0, 0,1,0,0,1,0,0],
  [1,1,0,1,1,0,1, 0, 0,1,0,1,0, 1, 1,1,0,1,1,0,1],
  [0,0,1,0,0,1,0, 1, 1,0,1,0,1, 0, 0,0,1,0,0,1,0],
  [1,1,0,1,1,0,1, 0, 0,1,1,0,0, 1, 1,1,0,1,1,0,1],
  [0,0,0,0,0,0,0, 0, 1,0,0,1,1, 0, 0,0,0,0,0,0,0],
  [1,1,1,1,1,1,1, 0, 1,1,0,1,0, 1, 1,0,1,0,1,1,0],
  [1,0,0,0,0,0,1, 0, 0,0,1,0,1, 0, 0,1,1,0,0,1,1],
  [1,0,1,1,1,0,1, 0, 1,0,1,1,0, 1, 1,0,0,1,1,0,1],
  [1,0,1,1,1,0,1, 0, 0,1,0,0,1, 0, 0,1,0,1,0,1,0],
  [1,0,1,1,1,0,1, 0, 1,1,1,0,0, 1, 1,0,1,0,1,1,1],
  [1,0,0,0,0,0,1, 0, 0,0,1,1,1, 0, 0,1,1,0,0,1,0],
  [1,1,1,1,1,1,1, 0, 1,0,0,1,0, 1, 1,0,0,1,1,0,1],
];

export const Scene3QR: React.FC = () => {
  const reduced = prefersReducedMotion();
  const [verified, setVerified] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVerified(true);
      return;
    }
    setVerified(false);
    // Badge locks in after laser scans once
    const timer = setTimeout(() => {
      setVerified(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [reduced]);

  return (
    <div className="scene-wrap scene-cert" aria-label="Проверка подлинности QR-сертификата">
      <div className="scene-badge-row">
        <span className="scene-pill-lemon">Официальный PDF-диплом</span>
        <span className="scene-codec-tag">ID: SKILLUP-DEMO</span>
      </div>

      {/* Certificate Card */}
      <div className="cert-card">
        {/* Left Side: SVG QR Matrix + Laser */}
        <div className="qr-box-wrap" aria-label="QR-код сертификата с лазерным сканированием" role="img">
          <svg
            className="qr-matrix-svg"
            viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
            shapeRendering="crispEdges"
          >
            {QR_GRID.map((row, r) =>
              row.map((cell, c) =>
                cell === 1 ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c}
                    y={r}
                    width={1}
                    height={1}
                    fill="#14152E"
                  />
                ) : null
              )
            )}
          </svg>

          {/* Scanning Laser Bar */}
          {!reduced && <div className="qr-laser-bar" aria-hidden="true" />}
        </div>

        {/* Right Side: Credential Details */}
        <div className="cert-details">
          <div className="cert-issuer">SkillUp Academy · Диплом</div>
          <div className="cert-course font-display">Python &amp; Архитектура</div>
          <div className="cert-student">Выдан: Константин Васильев</div>

          {/* ✓ Подлинный Badge */}
          <div
            className={`cert-verify-badge ${verified ? 'is-verified' : ''}`}
            aria-live="polite"
          >
            <span className="verify-check-icon">✓</span>
            <span className="verify-label">Подлинный</span>
          </div>

          <div className="cert-hash-note">
            Снимок ФИО и курса зафиксирован в реестре
          </div>
        </div>
      </div>

      <div className="cert-footer-tip">
        <span>Любой HR проверяет диплом за секунду через камеру смартфона</span>
      </div>
    </div>
  );
};

// ─── Canonical Scenes Default Array ──────────────────────────────────────────

export const DEFAULT_SCENES: ReelScene[] = [
  { label: '01 Видео', content: <Scene0Video /> },
  { label: '02 Квиз', content: <Scene1Quiz /> },
  { label: '03 Вебинар', content: <Scene2Webinar /> },
  { label: '04 Диплом', content: <Scene3QR /> },
];

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCT REEL ENGINE (Container & Orchestration)
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_LABELS = ['01 Видео', '02 Квиз', '03 Вебинар', '04 Диплом'];

const ProductReel: React.FC<ProductReelProps> = ({
  scenes = DEFAULT_SCENES,
  intervalMs = 4500,
  ariaLabel = 'Анимированная презентация возможностей SkillUp',
  onSceneChange,
}) => {
  const [current, setCurrent] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [sceneKey, setSceneKey] = useState(0); // forces scene remount for animation

  // Normalize scenes so both ReelScene items and raw ReactNodes work smoothly
  const normalizedScenes = (scenes && scenes.length > 0 ? scenes : DEFAULT_SCENES).map((item, idx) => {
    if (item && typeof item === 'object' && 'content' in (item as unknown as Record<string, unknown>)) {
      const s = item as ReelScene;
      return {
        label: s.label || DEFAULT_LABELS[idx] || `0${idx + 1}`,
        content: s.content,
      };
    }
    return {
      label: DEFAULT_LABELS[idx] || `0${idx + 1}`,
      content: item as React.ReactNode,
    };
  });

  // Refs for spring thumb positioning
  const navRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Refs for interval management
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Touch tracking
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);

  const count = normalizedScenes.length;
  const isPaused = userPaused || hoverPaused;

  // ── Spring thumb positioning ──────────────────────────────────────────────

  const positionThumb = useCallback((idx: number) => {
    const btn = btnRefs.current[idx];
    const thumb = thumbRef.current;
    if (!btn || !thumb) return;

    // Offset from nav container origin
    const x = btn.offsetLeft - 3;
    const y = btn.offsetTop - 3;
    thumb.style.width = btn.offsetWidth + 'px';
    thumb.style.height = btn.offsetHeight + 'px';
    thumb.style.transform = `translate3d(${x}px,${y}px,0)`;
  }, []);

  // Position thumb on mount + resize
  useLayoutEffect(() => {
    positionThumb(current);
  }, [current, positionThumb]);

  useEffect(() => {
    const ro = new ResizeObserver(() => positionThumb(current));
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  }, [current, positionThumb]);

  // ── Scene activation ──────────────────────────────────────────────────────

  const goTo = useCallback(
    (idx: number) => {
      const next = ((idx % count) + count) % count;
      setCurrent(next);
      setSceneKey((k) => k + 1);
      onSceneChange?.(next);
      // Reset progress bar animation
      const fill = progressRef.current;
      if (fill) {
        fill.style.animation = 'none';
        void fill.offsetWidth;
        fill.style.animation = '';
      }
    },
    [count, onSceneChange]
  );

  // ── Auto-advance interval ─────────────────────────────────────────────────

  useEffect(() => {
    if (isPaused || prefersReducedMotion()) return;
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => {
        const next = (prev + 1) % count;
        setSceneKey((k) => k + 1);
        onSceneChange?.(next);
        // Reset progress bar on auto-advance
        const fill = progressRef.current;
        if (fill) {
          fill.style.animation = 'none';
          void fill.offsetWidth;
          fill.style.animation = '';
        }
        return next;
      });
    }, intervalMs);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, intervalMs, count, onSceneChange]);

  // Also position thumb when current changes via setCurrent in interval
  useLayoutEffect(() => {
    positionThumb(current);
  }, [current, positionThumb]);

  // ── Keyboard support ──────────────────────────────────────────────────────

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(current - 1);
      }
    },
    [current, goTo]
  );

  // ── Touch/swipe support ───────────────────────────────────────────────────

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0].clientX;
    touchStartY.current = e.changedTouches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      const dy = e.changedTouches[0].clientY - touchStartY.current;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        if (dx < 0) goTo(current + 1);
        else goTo(current - 1);
      }
    },
    [current, goTo]
  );

  // ── Pause / play toggle ───────────────────────────────────────────────────

  const togglePause = useCallback(() => {
    setUserPaused((p) => !p);
  }, []);

  // ── Hover pause ───────────────────────────────────────────────────────────

  const handleMouseEnter = useCallback(() => {
    if (!prefersReducedMotion()) setHoverPaused(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoverPaused(false);
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      className={`reel-box${isPaused ? ' is-paused' : ''}`}
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Decorative dot grid & glow orb */}
      <div className="reel-dots-bg" aria-hidden="true" />
      <div className="reel-glow-orb" aria-hidden="true" />

      {/* Header: pill nav + pause button */}
      <div className="reel-header">
        <div
          className="reel-nav"
          ref={navRef}
          role="group"
          aria-label="Слайды шоурила"
        >
          {/* Animated spring thumb */}
          <span className="reel-thumb" ref={thumbRef} aria-hidden="true" />

          {normalizedScenes.map((scene, i) => (
            <button
              key={i}
              type="button"
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              className={`reel-step-btn${current === i ? ' is-active' : ''}`}
              aria-pressed={current === i}
              onClick={() => goTo(i)}
            >
              {scene.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="reel-pause-btn"
          aria-label={
            userPaused ? 'Возобновить автопрокрутку' : 'Пауза автопрокрутки'
          }
          title="Пауза / Плей"
          onClick={togglePause}
        >
          {userPaused ? '▶' : '❚❚'}
        </button>
      </div>

      {/* Scene viewport */}
      <div className="reel-viewport">
        {normalizedScenes.map((scene, i) =>
          i === current ? (
            <div
              key={sceneKey}
              className="reel-scene is-active"
              data-scene={i}
              role="region"
              aria-label={scene.label}
            >
              {scene.content}
            </div>
          ) : null
        )}
      </div>

      {/* Progress bar */}
      <div className="reel-progress-bar" aria-hidden="true">
        <div
          className="reel-progress-fill"
          ref={progressRef}
          style={
            {
              '--reel-interval': `${intervalMs}ms`,
            } as React.CSSProperties
          }
        />
      </div>

      {/* Inlined styles for Reel container & all 4 scenes */}
      <style>{REEL_INLINE_CSS}</style>
    </div>
  );
};

export default ProductReel;

// ─────────────────────────────────────────────────────────────────────────────
// STYLES: Reel Box, Springs, Equalizer, Ring, Chat, Laser QR
// ─────────────────────────────────────────────────────────────────────────────

const REEL_INLINE_CSS = `
/* ─── Reel Container ─── */
.reel-box {
  position: relative;
  width: 100%;
  border-radius: 24px;
  background: #14152E;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(20, 21, 46, 0.45), 0 4px 16px rgba(47, 75, 255, 0.18);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  user-select: none;
  outline: none;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}
.reel-box:focus-visible {
  border-color: #FFE45C;
  box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.35);
}

/* Ambient glow & dot grid */
.reel-dots-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 18px 18px;
  opacity: 0.6;
  pointer-events: none;
  z-index: 0;
}
.reel-glow-orb {
  position: absolute;
  top: -40px;
  right: -40px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 228, 92, 0.18) 0%, rgba(47, 75, 255, 0.2) 60%, transparent 80%);
  filter: blur(28px);
  pointer-events: none;
  z-index: 0;
}

/* ─── Reel Header ─── */
.reel-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  gap: 12px;
}

/* Pill Navigation */
.reel-nav {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 3px;
  gap: 2px;
}
.reel-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  border-radius: 999px;
  background: var(--lemon, #FFE45C);
  box-shadow: 0 4px 12px rgba(255, 228, 92, 0.4);
  transition: transform 400ms var(--spring-glide, cubic-bezier(0.22, 1, 0.36, 1)), width 400ms var(--spring-glide, cubic-bezier(0.22, 1, 0.36, 1)), height 300ms ease;
  pointer-events: none;
  z-index: 1;
}
.reel-step-btn {
  position: relative;
  z-index: 2;
  border: none;
  background: transparent;
  padding: 6px 14px;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s ease;
}
.reel-step-btn:hover {
  color: #fff;
}
.reel-step-btn.is-active {
  color: var(--lemon-ink, #14152E);
}

/* Pause Button */
.reel-pause-btn {
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  border-radius: 999px;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.25s var(--spring-bouncy, cubic-bezier(0.34, 1.56, 0.64, 1));
}
.reel-pause-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  transform: scale(1.08);
}

/* ─── Reel Viewport ─── */
.reel-viewport {
  position: relative;
  z-index: 1;
  min-height: 290px;
  padding: 6px 16px 14px;
  display: flex;
  align-items: stretch;
}
.reel-scene {
  width: 100%;
  animation: reel-scene-enter 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes reel-scene-enter {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ─── Reel Progress Bar ─── */
.reel-progress-bar {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 3.5px;
  background: rgba(255, 255, 255, 0.09);
  overflow: hidden;
}
.reel-progress-fill {
  height: 100%;
  width: 100%;
  transform-origin: left center;
  background: linear-gradient(90deg, #2F4BFF 0%, #A78BFA 50%, #FFE45C 100%);
  animation: reel-fill-anim var(--reel-interval, 4500ms) linear infinite;
}
.reel-box.is-paused .reel-progress-fill {
  animation-play-state: paused;
}
@keyframes reel-fill-anim {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}

/* ─── Common Scene Wrapper & Badges ─── */
.scene-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  justify-content: space-between;
}
.scene-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.scene-live-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #FCA5A5;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 999px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.live-dot-red {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #EF4444;
  box-shadow: 0 0 8px #EF4444;
  animation: pulse-dot 1.4s ease-in-out infinite;
}
@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
.scene-codec-tag {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.07);
  padding: 3px 8px;
  border-radius: 6px;
}
.scene-pill-lemon {
  font-size: 11px;
  font-weight: 800;
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  padding: 3px 8px;
  border-radius: 999px;
}

/* ─── SCENE 0: Equalizer & Whisper ─── */
.eq-container {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 76px;
  padding: 10px 14px;
  background: rgba(10, 11, 26, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
}
.eq-bar-col {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
}
.eq-bar-fill {
  width: 100%;
  border-radius: 3px 3px 0 0;
  transition: height 0.07s linear;
  min-height: 4px;
}

.scrubber-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 10px;
}
.scrubber-labels {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
}
.timecode-display {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--lemon, #FFE45C);
  font-weight: 700;
}
.tc-play-icon {
  font-size: 10px;
}
.tc-total {
  color: rgba(255, 255, 255, 0.45);
}
.scrub-track {
  position: relative;
  width: 100%;
  height: 5px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  overflow: visible;
}
.scrub-fill {
  position: relative;
  height: 100%;
  background: linear-gradient(90deg, #2F4BFF, #FFE45C);
  border-radius: 999px;
}
.scrub-thumb {
  position: absolute;
  right: -4px;
  top: -3.5px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #FFE45C;
  box-shadow: 0 0 6px rgba(255, 228, 92, 0.8);
}

.whisper-vtt-box {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 9px 12px;
}
.vtt-meta {
  display: flex;
  justify-content: space-between;
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.45);
  margin-bottom: 4px;
}
.vtt-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: #fff;
}
.vtt-mark {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  margin-right: 4px;
}

/* ─── SCENE 1: XP Ring & Check Chips ─── */
.quiz-center-row {
  display: flex;
  align-items: center;
  gap: 20px;
}
.gauge-wrap {
  position: relative;
  width: 128px;
  height: 128px;
  flex-shrink: 0;
}
.gauge-svg {
  transform: rotate(0deg);
}
.gauge-track {
  fill: none;
  stroke: rgba(255, 255, 255, 0.1);
}
.gauge-fill {
  fill: none;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.1s linear;
}
.gauge-content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.gauge-val {
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  line-height: 1;
}
.gauge-sub {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.55);
  margin-top: 2px;
}
.xp-pop-badge {
  position: absolute;
  top: -4px;
  right: -6px;
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-size: 12px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 999px;
  box-shadow: 0 4px 14px rgba(255, 228, 92, 0.45);
  animation: badge-pop-anim 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes badge-pop-anim {
  from {
    opacity: 0;
    transform: scale(0.3) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

.quiz-chips-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex: 1;
}
.quiz-chip-item {
  display: flex;
  align-items: center;
  gap: 9px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  padding: 6px 10px;
  opacity: 0;
  transform: translateX(10px);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.quiz-chip-item.is-visible {
  opacity: 1;
  transform: translateX(0);
}
.chip-check-icon {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(16, 185, 129, 0.2);
  color: #34D399;
  border: 1px solid rgba(16, 185, 129, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}
.chip-text-wrap {
  display: flex;
  flex-direction: column;
}
.chip-title {
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}
.chip-desc {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
}
.quiz-footer-note {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  padding-top: 4px;
}
.qf-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #34D399;
}

/* ─── SCENE 2: Webinar & Cascading Chat ─── */
.webinar-chat-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 112px;
}
.chat-msg {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 0.38s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}
.chat-msg.is-visible {
  opacity: 1;
  transform: translateY(0);
}
.chat-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}
.student-avatar {
  background: rgba(47, 75, 255, 0.35);
  color: #93C5FD;
  border: 1px solid rgba(47, 75, 255, 0.5);
}
.instructor-avatar {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
}
.chat-bubble {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 7px 11px;
  flex: 1;
}
.instructor-bubble {
  background: rgba(255, 228, 92, 0.08);
  border-color: rgba(255, 228, 92, 0.25);
}
.chat-author {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 2px;
}
.author-name {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}
.author-tag {
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}
.pro-tag {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-weight: 800;
}
.chat-text {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.9);
}

.webinar-poll-card {
  background: rgba(10, 11, 26, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.poll-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  color: #fff;
}
.poll-bar-track {
  position: relative;
  width: 100%;
  height: 24px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  align-items: center;
}
.poll-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #10B981 0%, #34D399 70%, #FFE45C 100%);
  border-radius: 6px 0 0 6px;
  display: flex;
  align-items: center;
  padding-left: 8px;
  transition: width 0.12s linear;
}
.poll-bar-label {
  font-size: 11px;
  font-weight: 800;
  color: #14152E;
  white-space: nowrap;
}
.poll-bar-no {
  margin-left: auto;
  padding-right: 8px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
}
.poll-meta {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
}
.poll-badge-live {
  color: #34D399;
  font-weight: 700;
}

/* ─── SCENE 3: QR Certificate ─── */
.cert-card {
  display: flex;
  gap: 16px;
  align-items: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  padding: 12px 14px;
  position: relative;
  overflow: hidden;
}
.qr-box-wrap {
  position: relative;
  width: 104px;
  height: 104px;
  background: #fff;
  border-radius: 8px;
  padding: 6px;
  flex-shrink: 0;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}
.qr-matrix-svg {
  width: 100%;
  height: 100%;
}
.qr-laser-bar {
  position: absolute;
  left: 0;
  right: 0;
  height: 2.5px;
  background: #EF4444;
  box-shadow: 0 0 10px 3px rgba(239, 68, 68, 0.85);
  animation: laser-sweep 2.2s ease-in-out infinite alternate;
}
@keyframes laser-sweep {
  0%   { top: 4px; opacity: 0.8; }
  100% { top: calc(100% - 6px); opacity: 1; }
}

.cert-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}
.cert-issuer {
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.cert-course {
  font-size: 13.5px;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
}
.cert-student {
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.8);
}
.cert-verify-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.45);
  color: #34D399;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 800;
  width: fit-content;
  margin-top: 4px;
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cert-verify-badge.is-verified {
  opacity: 1;
  transform: scale(1);
}
.verify-check-icon {
  font-size: 12px;
}
.cert-hash-note {
  font-size: 9.5px;
  color: rgba(255, 255, 255, 0.45);
  margin-top: 2px;
}
.cert-footer-tip {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
  padding-top: 2px;
}

/* ─── Reduced Motion Overrides ─── */
@media (prefers-reduced-motion: reduce) {
  .reel-thumb,
  .reel-scene,
  .reel-progress-fill,
  .eq-bar-fill,
  .gauge-fill,
  .quiz-chip-item,
  .chat-msg,
  .poll-bar-fill,
  .qr-laser-bar,
  .cert-verify-badge {
    animation: none !important;
    transition: none !important;
  }
  .quiz-chip-item,
  .chat-msg,
  .cert-verify-badge {
    opacity: 1 !important;
    transform: none !important;
  }
}
`;
