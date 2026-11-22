import React, { useCallback, useEffect, useState } from 'react';

interface ThemeToggleProps {
  size?: number;
}

export function ThemeToggle({ size = 15 }: ThemeToggleProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Read initial theme from document dataset
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    setTheme(current);
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';

    // Set custom properties for circular reveal origin at button center
    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
    root.style.setProperty('--tx', Math.round(rect.left + rect.width / 2) + 'px');
    root.style.setProperty('--ty', Math.round(rect.top + rect.height / 2) + 'px');

    const iconEl = (e.currentTarget as HTMLButtonElement).querySelector<HTMLElement>(
      next === 'dark' ? '.theme-sun' : '.theme-moon'
    );

    const apply = () => {
      root.dataset.theme = next;
      setTheme(next);
      try {
        localStorage.setItem('skillup_theme', next);
      } catch (_) {}
      if (iconEl && typeof iconEl.animate === 'function' && !prefersReduced) {
        iconEl.animate(
          [
            { opacity: 0, transform: 'rotate(-75deg) scale(.55)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, easing: 'cubic-bezier(.34, 1.56, .64, 1)' }
        );
      }
    };

    if (document.startViewTransition && !prefersReduced) {
      try {
        document.startViewTransition(apply);
        return;
      } catch (_) {}
    }
    apply();
  }, []);

  return (
    <button
      type="button"
      id="theme-toggle"
      className="btn btn-outline btn-xs theme-toggle-btn"
      aria-label="Переключить светлую и тёмную тему"
      onClick={handleClick}
      title={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
    >
      {/* Sun icon – shown in dark theme to switch back to light */}
      <svg
        className="theme-sun"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
      </svg>
      {/* Moon icon – shown in light theme to switch to dark */}
      <svg
        className="theme-moon"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
    </button>
  );
}

export default ThemeToggle;
