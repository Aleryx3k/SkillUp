type LogoProps = {
  /** Высота строки вордмарка в пикселях (≈ кегль × 1.6). */
  size?: number;
  /** Оставлен для совместимости: вордмарк показывается всегда. */
  withText?: boolean;
  /** Оставлен для совместимости со старым знаком. */
  light?: boolean;
  /** Оставлен для совместимости со старым знаком. */
  still?: boolean;
  className?: string;
};

/** Фирменный вордмарк SkillUp: «Skill» и «Up» на лимонной плашке, шрифт Unbounded. */
export default function Logo({ size = 32, className = "" }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="SkillUp"
      className={`inline-flex items-center font-display font-bold leading-none text-slate-900 ${className}`}
      style={{ fontSize: Math.round(size * 0.6) }}
    >
      Skill
      <b className="ml-0.5 rounded-md bg-lm px-[.25em] py-[.1em] font-bold text-ink">Up</b>
    </span>
  );
}
