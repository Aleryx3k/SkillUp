import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const KEY = "skillup_theme";
const listeners = new Set<() => void>();

/** Тема при первой загрузке: сохранённый выбор, иначе системная настройка. */
function detect(): Theme {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* хранилище недоступно (приватный режим) — берём системную тему */
  }
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* выбор просто не запомнится */
  }
  listeners.forEach((l) => l());
}

/** Вызывается один раз при старте (main.tsx): index.html уже выставил тему до отрисовки, здесь только подстраховка. */
export function initTheme() {
  if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = detect();
}

/**
 * Переключает тему. С поддержкой View Transitions новая тема «раскрывается» кругом из точки нажатия
 * (origin — координаты кнопки); без неё или при «меньше движения» — мгновенно.
 */
export function setTheme(theme: Theme, origin?: { x: number; y: number }) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduced) {
    apply(theme);
    return;
  }
  const root = document.documentElement;
  root.style.setProperty("--tx", `${origin?.x ?? window.innerWidth / 2}px`);
  root.style.setProperty("--ty", `${origin?.y ?? 0}px`);
  doc.startViewTransition(() => apply(theme));
}

export function useTheme(): { theme: Theme; toggle: (origin?: { x: number; y: number }) => void } {
  const theme = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    current,
    () => "light" as Theme
  );
  return { theme, toggle: (origin) => setTheme(theme === "dark" ? "light" : "dark", origin) };
}
