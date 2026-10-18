import { Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/useTheme";

/** Кнопка смены темы: солнце в тёмной теме (включит светлую), луна в светлой. Круг раскрывается из места нажатия. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className={`icon-btn theme-toggle ${className}`}
      aria-pressed={dark}
      aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"}
      title={dark ? "Светлая тема" : "Тёмная тема"}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <span className="theme-icon" data-dark={dark}>
        {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </span>
    </button>
  );
}
