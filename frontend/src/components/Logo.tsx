import { useId } from "react";

type LogoProps = {
  /** Размер знака в пикселях (квадрат). */
  size?: number;
  /** Показывать вордмарк рядом со знаком. */
  withText?: boolean;
  /** Светлая тема — для тёмных панелей (лого-экран). */
  light?: boolean;
  /** Отключить анимацию столбиков (для скриншотов/тестов). */
  still?: boolean;
  className?: string;
};

/**
 * Фирменный логотип SkillUp: неоновый градиент, знак из «ступеней роста»
 * с вылетающей искрой и вордмарк Skill<b>Up</b>.
 */
export default function Logo({
  size = 36,
  withText = true,
  light = false,
  still = false,
  className = "",
}: LogoProps) {
  const gid = useId();
  const id = `su-${gid}`;

  return (
    <span className={`group/logo inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 04848"
        fill="none"
        role="img"
        aria-label="SkillUp"
        className="shrink-0 drop-shadow-[0_0_14px_rgba(34,211,238,.45)] transition duration-300 group-hover/logo:scale-105"
      >
        <defs>
          <linearGradient id={id} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22d3ee" />
            <stop offset="0.55" stopColor="#818cf8" />
            <stop offset="1" stopColor="#e879f9" />
          </linearGradient>
        </defs>

        {/* Стеклянная плашка знака */}
        <rect x="1" y="1" width="46" height="46" rx="14" fill={`url(#${id})`} opacity="0.92" />
        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          rx="14"
          stroke="rgba(255,255,255,.35)"
          strokeWidth="1"
          fill="none"
        />

        {/* Ступени роста: вырастают снизу вверх с задержкой друг за другом */}
        <g style={{ transformOrigin: "32px 38px" }}>
          <rect
            x="13"
            y="30"
            width="6"
            height="8"
            rx="2"
            fill="#fff"
            fillOpacity="0.7"
            className={still ? "" : "origin-bottom animate-bar-rise"}
            style={still ? undefined : { animationDelay: "0.05s" }}
          />
          <rect
            x="21"
            y="24"
            width="6"
            height="14"
            rx="2"
            fill="#fff"
            fillOpacity="0.86"
            className={still ? "" : "origin-bottom animate-bar-rise"}
            style={still ? undefined : { animationDelay: "0.18s" }}
          />
          <rect
            x="29"
            y="16"
            width="6"
            height="22"
            rx="2"
            fill="#fff"
            className={still ? "" : "origin-bottom animate-bar-rise"}
            style={still ? undefined : { animationDelay: "0.31s" }}
          />
        </g>

        {/* Искра над вершиной */}
        <circle
          cx="32"
          cy="10.5"
          r="2.6"
          fill="#fff"
          className={still ? "" : "animate-pulse-ring"}
          style={still ? undefined : { transformOrigin: "32px 10.5px" }}
        />
      </svg>
      {withText && (
        <span className={`text-lg font-extrabold tracking-tight ${light ? "text-slate-900" : "text-slate-900"}`}>
          Skill<span className="neon-text">Up</span>
        </span>
      )}
    </span>
  );
}