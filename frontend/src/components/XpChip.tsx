import { forwardRef, useEffect, useRef, useState } from "react";
import { Zap } from "lucide-react";
import { prefersReducedMotion } from "./xpFx";

/** Счётчик XP: число плавно догоняет значение, при росте «подпрыгивает». ref — цель для flyXp. */
export const XpChip = forwardRef<HTMLSpanElement, { value: number }>(function XpChip({ value }, ref) {
  const [shown, setShown] = useState(value);
  const [bump, setBump] = useState(0);
  const prev = useRef(value);

  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (value === from) return;
    if (value > from) setBump((n) => n + 1);
    if (prefersReducedMotion() || typeof requestAnimationFrame !== "function") {
      setShown(value);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 500);
      setShown(Math.round(from + (value - from) * k));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span ref={ref} className="inline-flex" aria-label={`Ваш XP: ${value}`} title="Ваш XP">
      <span key={bump} className={`chip chip-ok tabular-nums ${bump > 0 ? "xp-bump" : ""}`}>
        <Zap size={14} aria-hidden="true" /> {shown} XP
      </span>
    </span>
  );
});
