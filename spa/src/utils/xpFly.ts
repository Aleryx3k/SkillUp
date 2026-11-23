/**
 * xpFly.ts
 * Web Animations API utilities for the SkillUp XP flight, particle sparks,
 * counter bouncing, and meter progression.
 * Ported from skillup2/public/landing2.html with enhanced TypeScript safety
 * and accessible prefers-reduced-motion handling.
 */

import { prefersReducedMotion } from './springs';

export { prefersReducedMotion };

export interface Point {
  x: number;
  y: number;
}

export interface BumpXpOptions {
  pillEl?: HTMLElement | null;
  numEl?: HTMLElement | null;
  barEl?: HTMLElement | null;
  currentXp?: number;
  duration?: number;
  runToken?: number;
  onUpdate?: (xp: number) => void;
  onComplete?: (xp: number) => void;
}

let displayedXp = 20;
let xpAnimRaf = 0;
let xpRunId = 0;

/**
 * Returns the center coordinates of a DOM node in viewport space.
 */
export function rectCenter(node: Element): Point {
  const r = node.getBoundingClientRect();
  return {
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
  };
}

/**
 * Spawns a radial particle burst of golden glowing dots around an origin.
 * Automatically skips when prefers-reduced-motion is active.
 *
 * @param origin - Coordinates or Element where the burst originates.
 * @param count - Number of sparks (default 12).
 */
export function spawnXpSparks(origin: Point | Element, count = 12): void {
  if (typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;
  if (typeof document.createElement('span').animate !== 'function') return;

  const pt: Point =
    'getBoundingClientRect' in origin ? rectCenter(origin as Element) : (origin as Point);
  const n = count || 12;

  for (let i = 0; i < n; i++) {
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText =
      'position:fixed;left:0;top:0;width:7px;height:7px;border-radius:50%;' +
      'background:#ffd84d;box-shadow:0 0 6px rgba(255,216,77,0.8),0 0 0 1px #14152e;' +
      'pointer-events:none;z-index:9999;will-change:transform,opacity;';
    document.body.appendChild(dot);

    const ang = (i / n) * Math.PI * 2 + (Math.random() * 0.4 - 0.2);
    const dist = 32 + Math.random() * 36;
    const dur = 550 + Math.random() * 250;

    const anim = dot.animate(
      [
        {
          transform: `translate3d(${pt.x}px, ${pt.y}px, 0) scale(1)`,
          opacity: 1,
        },
        {
          transform: `translate3d(${pt.x + Math.cos(ang) * dist}px, ${
            pt.y + Math.sin(ang) * dist
          }px, 0) scale(0.2)`,
          opacity: 0,
        },
      ],
      {
        duration: dur,
        easing: 'ease-out',
      },
    );

    const cleanup = () => {
      dot.remove();
    };
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }
}

/**
 * Animates a glowing "+40 XP" pill in a parabolic arc from a source button
 * to the target XP meter pill using the Web Animations API.
 * Spawns sparks at start and resolves when the flight completes.
 * Skips gracefully if prefers-reduced-motion is active.
 *
 * @param fromEl - Source element (e.g. quiz choice button).
 * @param toEl - Destination element (e.g. #td-xp counter pill).
 * @param label - Badge text (default '+40 XP').
 */
export function flyXpBadge(
  fromEl: Element | null | undefined,
  toEl: Element | null | undefined,
  label = '+40 XP',
): Promise<void> {
  if (
    !fromEl ||
    !toEl ||
    typeof document === 'undefined' ||
    prefersReducedMotion() ||
    typeof fromEl.animate !== 'function'
  ) {
    return Promise.resolve();
  }

  const i = rectCenter(fromEl);
  const r = rectCenter(toEl);
  const pad = 24;
  const o = {
    x: Math.min(Math.max(r.x, pad), Math.max(pad, window.innerWidth - pad)),
    y: Math.min(Math.max(r.y, pad), Math.max(pad, window.innerHeight - pad)),
  };

  // Immediate spark burst at launch button
  spawnXpSparks(i, 8);

  const pill = document.createElement('span');
  pill.textContent = label;
  pill.setAttribute('aria-hidden', 'true');
  pill.style.cssText =
    'position:fixed;left:0;top:0;z-index:9999;font-weight:900;font-size:15px;line-height:1;' +
    'padding:5px 12px;border-radius:999px;background:#14152e;color:#ffd84d;' +
    'box-shadow:0 4px 16px rgba(20,21,46,0.38),0 0 0 1px rgba(255,216,77,0.45);' +
    'pointer-events:none;white-space:nowrap;will-change:transform,opacity;';
  document.body.appendChild(pill);

  const d = (pill.offsetWidth || 56) / 2;
  const h = (pill.offsetHeight || 26) / 2;
  const peak = {
    x: (i.x + o.x) / 2 + (o.x < i.x ? -30 : 30),
    y: Math.min(i.y, o.y) - 65,
  };

  const pt = (p: Point, sc: number) =>
    `translate3d(${p.x - d}px, ${p.y - h}px, 0) scale(${sc})`;

  return new Promise((resolve) => {
    const anim = pill.animate(
      [
        { transform: pt(i, 0.4), opacity: 0 },
        { transform: pt({ x: i.x, y: i.y - 28 }, 1.35), opacity: 1, offset: 0.18 },
        { transform: pt(peak, 1.1), opacity: 1, offset: 0.55 },
        { transform: pt(o, 0.55), opacity: 0.9 },
      ],
      {
        duration: 1050,
        easing: 'cubic-bezier(.3, .7, .4, 1)',
      },
    );

    const cleanup = () => {
      pill.remove();
      resolve();
    };
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  });
}

/**
 * Animates the XP counter with bounce easing on the pill, updates the progress bar width,
 * transitions to `is-full` sheen at 100 XP, and rolls the displayed numeric value via rAF.
 *
 * @param targetXp - Target XP score (e.g. 60 or 100).
 * @param options - Custom element references and callbacks.
 */
export function bumpXpCounter(targetXp: number, options?: BumpXpOptions): number {
  const token = options?.runToken ?? ++xpRunId;
  const pillEl = options?.pillEl ?? (typeof document !== 'undefined' ? document.getElementById('td-xp') : null);
  const numEl = options?.numEl ?? (typeof document !== 'undefined' ? document.getElementById('td-xp-num') : null);
  const barEl = options?.barEl ?? (typeof document !== 'undefined' ? document.getElementById('td-bar') : null);

  if (xpAnimRaf && typeof window !== 'undefined') {
    window.cancelAnimationFrame(xpAnimRaf);
    xpAnimRaf = 0;
  }

  const startVal = options?.currentXp ?? displayedXp;
  const clampedXp = Math.min(100, Math.max(0, targetXp));

  // Bounce scale animation on pill with playful overshoot
  if (pillEl && !prefersReducedMotion()) {
    pillEl.classList.remove('xp-bump');
    if (typeof (pillEl as HTMLElement).offsetWidth === 'number') {
      void (pillEl as HTMLElement).offsetWidth;
    }
    pillEl.classList.add('xp-bump');

    if (typeof pillEl.animate === 'function') {
      try {
        pillEl.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.28)' },
            { transform: 'scale(1)' },
          ],
          {
            duration: 450,
            easing: 'cubic-bezier(.34, 1.56, .64, 1)',
          },
        );
      } catch {
        // Fall back to CSS class
      }
    }
  }

  // Update progress bar width and sheen class at 100 XP
  if (barEl) {
    barEl.style.width = `${clampedXp}%`;
    barEl.classList.toggle('is-full', clampedXp >= 100);
  }

  // Handle reduced motion: instant change
  if (prefersReducedMotion() || typeof window === 'undefined' || !window.requestAnimationFrame) {
    displayedXp = clampedXp;
    if (numEl) {
      numEl.textContent = String(clampedXp);
    }
    options?.onUpdate?.(clampedXp);
    options?.onComplete?.(clampedXp);
    return token;
  }

  const duration = options?.duration ?? 500;
  const startTime = performance.now();

  const step = (now: number) => {
    if (token !== xpRunId) return;

    const progress = Math.min(1, (now - startTime) / duration);
    const current = Math.round(startVal + (clampedXp - startVal) * progress);
    displayedXp = current;

    if (numEl) {
      numEl.textContent = String(current);
    }
    options?.onUpdate?.(current);

    if (progress < 1) {
      xpAnimRaf = window.requestAnimationFrame(step);
    } else {
      displayedXp = clampedXp;
      if (numEl) {
        numEl.textContent = String(clampedXp);
      }
      options?.onUpdate?.(clampedXp);
      options?.onComplete?.(clampedXp);
      xpAnimRaf = 0;
    }
  };

  xpAnimRaf = window.requestAnimationFrame(step);
  return token;
}

/**
 * Resets XP state back to initial value (default 20), cleans up animations,
 * resets the progress bar and removes the sheen effect.
 */
export function resetXpCounter(initialXp = 20, options?: BumpXpOptions): number {
  const token = ++xpRunId;
  if (xpAnimRaf && typeof window !== 'undefined') {
    window.cancelAnimationFrame(xpAnimRaf);
    xpAnimRaf = 0;
  }

  displayedXp = initialXp;
  const pillEl = options?.pillEl ?? (typeof document !== 'undefined' ? document.getElementById('td-xp') : null);
  const numEl = options?.numEl ?? (typeof document !== 'undefined' ? document.getElementById('td-xp-num') : null);
  const barEl = options?.barEl ?? (typeof document !== 'undefined' ? document.getElementById('td-bar') : null);

  if (numEl) {
    numEl.textContent = String(initialXp);
  }
  if (pillEl) {
    pillEl.classList.remove('xp-bump');
  }
  if (barEl) {
    barEl.style.width = `${initialXp}%`;
    barEl.classList.remove('is-full');
  }

  options?.onUpdate?.(initialXp);
  return token;
}

/**
 * Gets the current internal displayed XP value.
 */
export function getDisplayedXp(): number {
  return displayedXp;
}
