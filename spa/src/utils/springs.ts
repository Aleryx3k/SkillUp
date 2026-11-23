/**
 * springs.ts
 * RK4 damped harmonic oscillator → CSS linear() spring curves.
 * Ported from skillup2/public/landing.html and landing2.html.
 *
 * Exports:
 *   - buildSpringCurve(stiffness, damping, mass): { durationMs, easing }
 *   - SPRINGS: pre-built named presets
 *   - registerCssSpringVars(): writes --spring-* onto :root
 *   - motionAnimate(targets, keyframes, opts): Web Animations API helper
 *   - shakeElement(el): error shake
 */

export interface SpringResult {
  durationMs: number;
  easing: string;
}

export type SpringPreset = 'snappy' | 'bouncy' | 'gentle' | 'glide';

export interface MotionAnimateOptions {
  spring?: SpringPreset;
  duration?: number;
  delay?: number;
  stagger?: number;
  fill?: FillMode;
}

/** RK4 integration of damped harmonic oscillator.
 *  x(0) = 0 → 1, v(0) = 0.
 *  Returns 35-sample linear() easing and the natural settle time in ms. */
export function buildSpringCurve(
  stiffness: number,
  damping: number,
  mass: number,
): SpringResult {
  const dt = 0.008;
  let x = 0;
  let v = 0;
  const pts: number[] = [0];
  let settled = 0;
  let t = 0;

  const f = (px: number, pv: number): number =>
    (-stiffness * (px - 1) - damping * pv) / mass;

  for (let step = 0; step < 300; step++) {
    const k1x = v;
    const k1v = f(x, v);
    const k2x = v + 0.5 * dt * k1v;
    const k2v = f(x + 0.5 * dt * k1x, v + 0.5 * dt * k1v);
    const k3x = v + 0.5 * dt * k2v;
    const k3v = f(x + 0.5 * dt * k2x, v + 0.5 * dt * k2v);
    const k4x = v + dt * k3v;
    const k4v = f(x + dt * k3x, v + dt * k3v);

    x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    t += dt;
    pts.push(x);

    if (Math.abs(1 - x) < 0.002 && Math.abs(v) < 0.005) {
      settled += 1;
      if (settled > 6) break;
    } else {
      settled = 0;
    }
  }

  pts[pts.length - 1] = 1;

  // Sample 34 evenly-spaced points from the trajectory
  const sampleCount = 34;
  const out: string[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const pos = (i / sampleCount) * (pts.length - 1);
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const val =
      pts[idx] + ((pts[Math.min(pts.length - 1, idx + 1)] - pts[idx]) * frac);
    out.push(val.toFixed(4));
  }

  return {
    durationMs: Math.round(t * 1000),
    easing: `linear(${out.join(',')})`,
  };
}

/** Pre-built spring presets matching SkillUp landing exact parameters. */
export const SPRINGS: Record<SpringPreset, SpringResult> = {
  /** Quick, decisive: stiffness 360, damping 28, mass 1 */
  snappy: buildSpringCurve(360, 28, 1),
  /** Playful overshoot: stiffness 400, damping 19, mass 0.9 */
  bouncy: buildSpringCurve(400, 19, 0.9),
  /** Calm settling: stiffness 190, damping 24, mass 1.1 */
  gentle: buildSpringCurve(190, 24, 1.1),
  /** Smooth, no overshoot: stiffness 420, damping 42, mass 1 */
  glide: buildSpringCurve(420, 42, 1),
};

/** CSS cubic-bezier fallbacks used when linear() is unsupported. */
const FALLBACK_EASINGS: Record<SpringPreset, string> = {
  snappy: 'cubic-bezier(.22, 1, .36, 1)',
  bouncy: 'cubic-bezier(.34, 1.56, .64, 1)',
  gentle: 'cubic-bezier(.2, .85, .3, 1)',
  glide: 'cubic-bezier(.22, 1, .36, 1)',
};

/** True when the browser supports CSS linear() timing function. */
function supportsLinear(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.CSS?.supports === 'function' &&
      window.CSS.supports('animation-timing-function', 'linear(0, 1)')
    );
  } catch {
    return false;
  }
}

/** True when the user prefers reduced motion. */
export function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

/**
 * Writes --spring-snappy / bouncy / gentle / glide onto :root using the
 * RK4 linear() values when supported, otherwise leaves CSS fallback in place.
 * Call once at app bootstrap or rely on automatic registration on module import.
 */
export function registerCssSpringVars(): void {
  if (typeof document === 'undefined') return;
  if (!supportsLinear()) return;
  try {
    const root = document.documentElement;
    (Object.keys(SPRINGS) as SpringPreset[]).forEach((name) => {
      root.style.setProperty(`--spring-${name}`, SPRINGS[name].easing);
    });
  } catch {
    // Best-effort; CSS fallbacks remain in tokens.css.
  }
}

/** Alias for registerCssSpringVars */
export const registerSpringTokens = registerCssSpringVars;

// Auto-register at bootstrap when in browser environment
if (typeof window !== 'undefined') {
  registerCssSpringVars();
}

/**
 * Animate one or more DOM nodes using the Web Animations API with spring physics.
 *
 * Respects prefers-reduced-motion: when active, skips animation entirely.
 *
 * @param targets  CSS selector string, Element, NodeList, or Array of Elements.
 * @param keyframes  Keyframes array or object (same as el.animate()).
 * @param opts  spring, duration, delay, stagger, fill.
 */
export function motionAnimate(
  targets:
    | string
    | Element
    | NodeList
    | Element[]
    | ArrayLike<Element>
    | null
    | undefined,
  keyframes: Keyframe[] | PropertyIndexedKeyframes,
  opts?: MotionAnimateOptions,
): void {
  if (prefersReducedMotion()) return;

  let list: Element[];
  if (!targets) return;
  if (typeof targets === 'string') {
    list = Array.from(document.querySelectorAll(targets));
  } else if (targets instanceof Element) {
    list = [targets];
  } else {
    list = Array.from(targets as ArrayLike<Element>);
  }

  const cfg = opts ?? {};
  const preset: SpringPreset = cfg.spring ?? 'snappy';
  const sp = SPRINGS[preset];
  const dur = cfg.duration ?? sp.durationMs;
  const staggerMs = cfg.stagger ?? 0;
  const fillMode: FillMode = cfg.fill ?? 'both';

  list.forEach((node, idx) => {
    if (!(node instanceof HTMLElement) && !(node instanceof SVGElement)) return;
    if (typeof (node as HTMLElement).animate !== 'function') return;

    const delay = (cfg.delay ?? 0) + idx * staggerMs;

    try {
      node.animate(keyframes, {
        duration: dur,
        delay,
        easing: sp.easing,
        fill: fillMode,
      });
    } catch {
      // Fall back to cubic-bezier if linear() is rejected at runtime
      node.animate(keyframes, {
        duration: dur,
        delay,
        easing: FALLBACK_EASINGS[preset],
        fill: fillMode,
      });
    }
  });
}

/**
 * Tactile horizontal shake for validation error feedback.
 * Skips when prefers-reduced-motion is active.
 */
export function shakeElement(el: Element | null | undefined): void {
  if (!el) return;
  if (prefersReducedMotion()) return;
  if (typeof (el as HTMLElement).animate !== 'function') return;

  el.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-7px)' },
      { transform: 'translateX(6px)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(3px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 360, easing: 'ease-out' },
  );
}
