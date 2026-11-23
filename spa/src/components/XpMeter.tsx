/**
 * XpMeter.tsx
 * XP Meter component displaying live skill-check XP progress up to 100 XP.
 * Supports tactile bounce animation on counter pill, golden progress bar fill,
 * and shimmering sheen effect at 100 XP.
 * Respects prefers-reduced-motion.
 */

import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import './XpMeter.css';
import { bumpXpCounter, prefersReducedMotion } from '../utils/xpFly';

export interface XpMeterProps {
  /** Current XP points (0 to 100, default 20) */
  xp: number;
  /** Maximum XP ceiling (default 100) */
  maxXp?: number;
  /** Primary card heading (default "Пройдите быстрый тест-драйв") */
  title?: string;
  /** Supporting description */
  subtitle?: string;
  /** Top-left tag text (default "Живая проверка навыков") */
  tagLabel?: string;
  /** Whether to render title and subtitle blocks (default true) */
  showInfo?: boolean;
  /** Custom class for wrapping container */
  className?: string;
  /** Callback fired when XP hits maximum */
  onMaxReached?: () => void;
  /** Custom ref for counter pill */
  pillRef?: React.RefObject<HTMLSpanElement>;
  /** Custom ref for numeric span */
  numRef?: React.RefObject<HTMLSpanElement>;
  /** Custom ref for progress bar fill div */
  barRef?: React.RefObject<HTMLDivElement>;
}

export interface XpMeterHandle {
  pillElement: HTMLSpanElement | null;
  numElement: HTMLSpanElement | null;
  barElement: HTMLDivElement | null;
}

/**
 * Standalone XP Counter Pill with lightning icon and bounce animation.
 */
export const XpPill = forwardRef<
  HTMLSpanElement,
  {
    xp: number;
    id?: string;
    numId?: string;
    className?: string;
    numRef?: React.Ref<HTMLSpanElement>;
  }
>(function XpPill({ xp, id = 'td-xp', numId = 'td-xp-num', className = '', numRef }, ref) {
  return (
    <span
      id={id}
      ref={ref}
      className={`pill pill-lm tabular xp-pill ${className}`.trim()}
      title="Ваш XP"
      style={{ transformOrigin: 'center' }}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
      </svg>
      <span id={numId} ref={numRef}>
        {xp}
      </span>
      &nbsp;XP
    </span>
  );
});

/**
 * Standalone XP Progress Bar with gradient fill and sheen animation at 100 XP.
 */
export const XpProgressBar = forwardRef<
  HTMLDivElement,
  {
    xp: number;
    maxXp?: number;
    id?: string;
    className?: string;
  }
>(function XpProgressBar({ xp, maxXp = 100, id = 'td-bar', className = '' }, ref) {
  const percent = Math.min(100, Math.max(0, Math.round((xp / maxXp) * 100)));
  const isFull = percent >= 100;

  return (
    <div
      className={`xp-meter ${className}`.trim()}
      role="progressbar"
      aria-valuenow={xp}
      aria-valuemin={0}
      aria-valuemax={maxXp}
      aria-label="Прогресс набранного опыта XP"
    >
      <div
        id={id}
        ref={ref}
        className={`xp-meter-fill ${isFull ? 'is-full' : ''}`.trim()}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
});

/**
 * XpMeter - full component integrating header badge, XP counter pill,
 * title/subtitle descriptions, and progress bar.
 */
export const XpMeter = forwardRef<XpMeterHandle, XpMeterProps>(function XpMeter(
  {
    xp,
    maxXp = 100,
    title = 'Пройдите быстрый тест-драйв',
    subtitle = 'Ответьте на 2 вопроса из разных треков платформы — опыт прилетит прямо в счётчик.',
    tagLabel = 'Живая проверка навыков',
    showInfo = true,
    className = '',
    onMaxReached,
    pillRef: externalPillRef,
    numRef: externalNumRef,
    barRef: externalBarRef,
  },
  ref,
) {
  const internalPillRef = useRef<HTMLSpanElement>(null);
  const internalNumRef = useRef<HTMLSpanElement>(null);
  const internalBarRef = useRef<HTMLDivElement>(null);

  const pillRef = externalPillRef || internalPillRef;
  const numRef = externalNumRef || internalNumRef;
  const barRef = externalBarRef || internalBarRef;

  const [displayedXp, setDisplayedXp] = useState(xp);
  const prevXpRef = useRef(xp);

  useImperativeHandle(ref, () => ({
    pillElement: pillRef.current,
    numElement: numRef.current,
    barElement: barRef.current,
  }));

  // React to prop changes by smoothly bumping counter
  useEffect(() => {
    if (prevXpRef.current !== xp) {
      const prev = prevXpRef.current;
      prevXpRef.current = xp;

      bumpXpCounter(xp, {
        pillEl: pillRef.current,
        numEl: numRef.current,
        barEl: barRef.current,
        currentXp: prev,
        onUpdate: (val) => setDisplayedXp(val),
        onComplete: (finalXp) => {
          setDisplayedXp(finalXp);
          if (finalXp >= maxXp && onMaxReached) {
            onMaxReached();
          }
        },
      });
    }
  }, [xp, maxXp, onMaxReached, pillRef, numRef, barRef]);

  return (
    <div className={`xp-meter-wrap ${className}`.trim()}>
      <div className="xp-meter-header">
        {tagLabel && <span className="pill">{tagLabel}</span>}
        <XpPill xp={displayedXp} ref={pillRef} numRef={numRef} />
      </div>

      {showInfo && (
        <div>
          {title && (
            <h2
              className="font-display"
              style={{
                margin: 0,
                fontSize: '1.18rem',
                letterSpacing: '-0.02em',
                fontWeight: 700,
              }}
            >
              {title}
            </h2>
          )}
          {subtitle && (
            <p
              style={{
                margin: '5px 0 10px',
                fontSize: '13px',
                color: 'rgb(var(--muted))',
                lineHeight: 1.45,
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}

      <XpProgressBar xp={xp} maxXp={maxXp} ref={barRef} />
    </div>
  );
});

export default XpMeter;
