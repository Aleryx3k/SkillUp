import type { LucideIcon } from "lucide-react";
import { useCountUp, useReveal, useTilt } from "../hooks/useMotion";

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  /** Число «догоняет» значение с анимацией. */
  value: number;
  /** Суффикс после числа: «%», «баллов» и т.п. */
  suffix?: string;
  /** Знаков после запятой (для среднего балла). */
  decimals?: number;
  /** Задержка появления — каскад плиток. */
  index?: number;
};

/** Плитка статистики: 3D-наклон за курсором, появление при скролле, счётчик числа. */
export default function StatCard({
  icon: Icon,
  label,
  value,
  suffix = "",
  decimals = 0,
  index = 0,
}: StatCardProps) {
  const tiltRef = useTilt<HTMLDivElement>(6);
  const revealRef = useReveal<HTMLDivElement>();
  const animated = useCountUp(value, 700 + index * 120);
  const shown = decimals ? animated.toFixed(decimals) : Math.round(animated);

  return (
    <div ref={revealRef} className="reveal" style={{ transitionDelay: `${index * 70}ms` }}>
      <div ref={tiltRef} className="stat tilt h-full">
        <span className="stat-icon">
          <Icon size={20} />
        </span>
        <div className="neon-text text-2xl font-extrabold tabular-nums">
          {shown}
          {suffix}
        </div>
        <div className="text-sm text-slate-500">{label}</div>
      </div>
    </div>
  );
}