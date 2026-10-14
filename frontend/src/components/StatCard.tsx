import type { LucideIcon } from "lucide-react";
import { useCountUp } from "../hooks/useMotion";

type StatCardProps = {
  /** Оставлен для совместимости: в плоской теме плитки без иконок. */
  icon?: LucideIcon;
  label: string;
  /** Число «догоняет» значение с анимацией. */
  value: number;
  /** Суффикс после числа: «%», «баллов» и т.п. */
  suffix?: string;
  /** Знаков после запятой (для среднего балла). */
  decimals?: number;
  /** Каскад: чуть разная длительность счётчика у соседних плиток. */
  index?: number;
};

/** Плитка статистики из макета: подпись сверху, крупное число шрифтом Unbounded. */
export default function StatCard({ label, value, suffix = "", decimals = 0, index = 0 }: StatCardProps) {
  const animated = useCountUp(value, 700 + index * 120);
  const shown = decimals ? animated.toFixed(decimals) : Math.round(animated);

  return (
    <div className="stat h-full">
      <small className="block text-[13px] text-slate-500">{label}</small>
      <b className="stat-value tabular-nums">
        {shown}
        {suffix}
      </b>
    </div>
  );
}
