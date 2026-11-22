/**
 * ==============================================================================
 * SkillUp Cinema Presentation — FLIP Shared-Element Morphing Engine (Track A)
 * File: presentation_cinema/build/cinema_flip.js
 *
 * Algorithm: First-Last-Invert-Play (FLIP)
 * - F (First):  Measure bounding client rect and styles of [data-flip-id] source.
 * - L (Last):   Activate target slide, measure destination rect and styles.
 * - I (Invert): Invert deltas (translateX, translateY, scaleX, scaleY, borderRadius).
 * - P (Play):   Animate via requestAnimationFrame with cubic-bezier(0.16, 1, 0.3, 1).
 *
 * Key Morphings Supported:
 *   * S02 -> S03: Problem Card -> Platform Core Engine (data-flip-id="flip-hero-engine")
 *   * S05 -> S06: Funnel Step Preview -> Fullscreen Cabinet Zoom (data-flip-id="flip-cabinet-screen")
 *   * S13 -> S14: Unit-Economics Badge -> TCO Plaque (data-flip-id="flip-fin-badge")
 *   * S15 -> S16: Invest Action Button -> Finale Portal Card (data-flip-id="flip-portal-card")
 * ==============================================================================
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CinemaFLIP = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /**
   * High-precision cubic-bezier solver matching CSS cubic-bezier(x1, y1, x2, y2).
   * Designed for cubic-bezier(0.16, 1, 0.3, 1) — punchy spring launch with cinematic settle.
   */
  function createCubicBezierSolver(p1x, p1y, p2x, p2y) {
    const cx = 3 * p1x;
    const bx = 3 * (p2x - p1x) - cx;
    const ax = 1 - cx - bx;

    const cy = 3 * p1y;
    const by = 3 * (p2y - p1y) - cy;
    const ay = 1 - cy - by;

    function sampleCurveX(t) {
      return ((ax * t + bx) * t + cx) * t;
    }

    function sampleCurveY(t) {
      return ((ay * t + by) * t + cy) * t;
    }

    function sampleCurveDerivativeX(t) {
      return (3 * ax * t + 2 * bx) * t + cx;
    }

    return function solve(x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;

      // Newton-Raphson fast solver
      let t = x;
      for (let i = 0; i < 8; i++) {
        const currentX = sampleCurveX(t) - x;
        if (Math.abs(currentX) < 1e-6) return sampleCurveY(t);
        const d = sampleCurveDerivativeX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= currentX / d;
      }

      // Bisection fallback
      let t0 = 0;
      let t1 = 1;
      t = x;
      while (t0 < t1) {
        const currentX = sampleCurveX(t);
        if (Math.abs(currentX - x) < 1e-6) return sampleCurveY(t);
        if (x > currentX) {
          t0 = t;
        } else {
          t1 = t;
        }
        t = (t1 - t0) * 0.5 + t0;
      }

      return sampleCurveY(t);
    };
  }

  // Default Cinematic Spring Easing Curve: cubic-bezier(0.16, 1, 0.3, 1)
  const EASE_SPRING = createCubicBezierSolver(0.16, 1, 0.3, 1);

  /**
   * Preset profiles for the 4 key morphings defined in the specification.
   */
  const PRESET_MORPHS = {
    'flip-hero-engine': {
      label: 'S02 -> S03: Problem Card -> Platform Core Engine',
      duration: 850,
      glowColor: 'rgba(47, 75, 255, 0.5)',
      className: 'flip-engine-glow'
    },
    'flip-cabinet-screen': {
      label: 'S05 -> S06: Funnel Step Preview -> Fullscreen Cabinet Zoom',
      duration: 900,
      glowColor: 'rgba(11, 92, 65, 0.45)',
      className: 'flip-cabinet-glow'
    },
    'flip-fin-badge': {
      label: 'S13 -> S14: Unit-Economics Badge -> TCO Plaque',
      duration: 750,
      glowColor: 'rgba(216, 27, 122, 0.45)',
      className: 'flip-badge-glow'
    },
    'flip-portal-card': {
      label: 'S15 -> S16: Invest Button -> Finale Portal Card',
      duration: 850,
      glowColor: 'rgba(91, 75, 255, 0.55)',
      className: 'flip-portal-glow'
    }
  };

  /**
   * Internal storage for 'First' snapshots.
   * Maps data-flip-id -> RecordedState
   */
  const recordedSnapshots = new Map();

  /**
   * Detects effective CSS transform scale (e.g. stage scale in responsive 1920x1080 presentations).
   * Ensures sub-pixel FLIP delta accuracy under any container viewport scaling.
   */
  function getContainerScale(element) {
    if (!element || typeof window === 'undefined') return { scaleX: 1, scaleY: 1 };
    let cur = element.parentElement;
    let sX = 1;
    let sY = 1;

    while (cur && cur !== document.body && cur !== document.documentElement) {
      const transform = window.getComputedStyle(cur).transform;
      if (transform && transform !== 'none') {
        const m2d = transform.match(/^matrix\(([^,]+),\s*([^,]+),\s*([^,]+),\s*([^,]+)/);
        if (m2d) {
          const a = parseFloat(m2d[1]);
          const d = parseFloat(m2d[4]);
          if (!isNaN(a) && a > 0) sX *= a;
          if (!isNaN(d) && d > 0) sY *= d;
        } else {
          const m3d = transform.match(/^matrix3d\(([^,]+),[^,]+,[^,]+,[^,]+,[^,]+,\s*([^,]+)/);
          if (m3d) {
            const a = parseFloat(m3d[1]);
            const b = parseFloat(m3d[2]);
            if (!isNaN(a) && a > 0) sX *= a;
            if (!isNaN(b) && b > 0) sY *= b;
          }
        }
      }
      cur = cur.parentElement;
    }

    return { scaleX: sX, scaleY: sY };
  }

  /**
   * Injects CSS classes for GPU acceleration, z-index elevation and morph glowing aura.
   */
  function ensureInjectedStyles() {
    if (typeof document === 'undefined') return;
    const styleId = 'cinema-flip-engine-styles';
    if (document.getElementById(styleId)) return;

    const css = `
      .cinema-flipping {
        position: relative !important;
        z-index: 9999 !important;
        pointer-events: none !important;
        backface-visibility: hidden !important;
        -webkit-backface-visibility: hidden !important;
        transform-style: preserve-3d !important;
        transition: none !important;
      }
      .flip-engine-glow {
        box-shadow: 0 0 45px rgba(47, 75, 255, 0.5), 0 0 20px rgba(47, 75, 255, 0.3) !important;
      }
      .flip-cabinet-glow {
        box-shadow: 0 0 50px rgba(11, 92, 65, 0.45), 0 0 25px rgba(143, 227, 190, 0.3) !important;
      }
      .flip-badge-glow {
        box-shadow: 0 0 35px rgba(216, 27, 122, 0.5), 0 0 15px rgba(255, 128, 191, 0.35) !important;
      }
      .flip-portal-glow {
        box-shadow: 0 0 55px rgba(91, 75, 255, 0.55), 0 0 25px rgba(183, 166, 255, 0.4) !important;
      }
    `;

    const styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  }

  /**
   * Record 'First' geometry of all [data-flip-id] elements inside container.
   * @param {Element|string} [container] - DOM element or selector to search within.
   * @returns {Map<string, Object>} - Captured snapshots map.
   */
  function record(container) {
    if (typeof document === 'undefined') return recordedSnapshots;
    ensureInjectedStyles();

    let rootEl = document;
    if (typeof container === 'string') {
      rootEl = document.querySelector(container) || document;
    } else if ((typeof Element !== 'undefined' && container instanceof Element) || (container && container.querySelectorAll)) {
      rootEl = container;
    }

    const elements = rootEl.querySelectorAll('[data-flip-id]');
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    elements.forEach((el) => {
      const id = el.getAttribute('data-flip-id');
      if (!id) return;

      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const borderRadius = parseFloat(style.borderRadius) || 0;
      const opacity = parseFloat(style.opacity) || 1;
      const { scaleX, scaleY } = getContainerScale(el);

      recordedSnapshots.set(id, {
        id,
        el,
        rect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          right: rect.right,
          bottom: rect.bottom
        },
        borderRadius,
        opacity,
        scale: { scaleX, scaleY },
        timestamp: now
      });
    });

    return recordedSnapshots;
  }

  /**
   * Play FLIP animation on destination elements inside container.
   * Matches destination elements with recorded 'First' snapshots.
   *
   * @param {Element|string} [container] - Destination slide DOM element or selector.
   * @param {Object} [options] - Options { duration, instant, onStart, onComplete }.
   * @returns {Promise<Array<Element>>} - Resolves when all morph animations complete.
   */
  function play(container, options = {}) {
    if (typeof document === 'undefined') return Promise.resolve([]);
    ensureInjectedStyles();

    let rootEl = document;
    if (typeof container === 'string') {
      rootEl = document.querySelector(container) || document;
    } else if ((typeof Element !== 'undefined' && container instanceof Element) || (container && container.querySelectorAll)) {
      rootEl = container;
    }

    const targets = rootEl.querySelectorAll('[data-flip-id]');
    const isInstant = !!(
      options.instant ||
      options.duration === 0 ||
      (typeof window !== 'undefined' && window.CINEMA_INSTANT_MODE)
    );

    const animationPromises = [];

    targets.forEach((targetEl) => {
      const id = targetEl.getAttribute('data-flip-id');
      if (!id || !recordedSnapshots.has(id)) return;

      const first = recordedSnapshots.get(id);
      const lastRect = targetEl.getBoundingClientRect();
      const lastStyle = window.getComputedStyle(targetEl);
      const lastRadius = parseFloat(lastStyle.borderRadius) || 0;

      const { scaleX: stageScaleX, scaleY: stageScaleY } = getContainerScale(targetEl);

      // Delta Inversion (scaleX, scaleY, translateX, translateY, borderRadius)
      const deltaX = (first.rect.left - lastRect.left) / stageScaleX;
      const deltaY = (first.rect.top - lastRect.top) / stageScaleY;
      const scaleX = lastRect.width > 0 ? (first.rect.width / lastRect.width) : 1;
      const scaleY = lastRect.height > 0 ? (first.rect.height / lastRect.height) : 1;
      const firstRadius = first.borderRadius;

      // Check if there is actual movement or resizing
      const hasMovement = Math.abs(deltaX) > 0.5 || Math.abs(deltaY) > 0.5;
      const hasScaling = Math.abs(scaleX - 1) > 0.005 || Math.abs(scaleY - 1) > 0.005;
      const hasRadiusChange = Math.abs(firstRadius - lastRadius) > 0.5;

      if (!hasMovement && !hasScaling && !hasRadiusChange) {
        recordedSnapshots.delete(id);
        return;
      }

      const preset = PRESET_MORPHS[id] || {};
      const duration = options.duration !== undefined ? options.duration : (preset.duration || 800);
      const glowClass = preset.className || '';

      // Instant mode fallback (e.g. Playwright, PDF export)
      if (isInstant) {
        recordedSnapshots.delete(id);
        return;
      }

      // Apply Inverted state to target element
      targetEl.classList.add('cinema-flipping');
      if (glowClass) targetEl.classList.add(glowClass);
      targetEl.style.transformOrigin = '0 0';
      targetEl.style.willChange = 'transform, border-radius, box-shadow';
      targetEl.style.transform = `translate(${deltaX.toFixed(3)}px, ${deltaY.toFixed(3)}px) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
      targetEl.style.borderRadius = `${firstRadius.toFixed(2)}px`;

      // Force synchronous reflow so browser registers inverted position
      void targetEl.offsetWidth;

      // Play phase: Animate delta to 0 via requestAnimationFrame with spring physics
      const p = new Promise((resolve) => {
        let startTime = null;

        if (options.onStart) {
          options.onStart(targetEl, id);
        }

        // Notify global event listeners
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cinema:flip-start', {
            detail: { id, element: targetEl, duration }
          }));
        }

        function frame(timestamp) {
          if (!startTime) startTime = timestamp;
          const elapsed = timestamp - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = EASE_SPRING(progress);

          // Interpolate current values
          const curX = deltaX * (1 - eased);
          const curY = deltaY * (1 - eased);
          const curScaleX = scaleX + (1 - scaleX) * eased;
          const curScaleY = scaleY + (1 - scaleY) * eased;
          const curRadius = firstRadius + (lastRadius - firstRadius) * eased;

          targetEl.style.transform = `translate(${curX.toFixed(3)}px, ${curY.toFixed(3)}px) scale(${curScaleX.toFixed(4)}, ${curScaleY.toFixed(4)})`;
          targetEl.style.borderRadius = `${curRadius.toFixed(2)}px`;

          if (progress < 1) {
            requestAnimationFrame(frame);
          } else {
            // Animation finished: restore clean inline styles
            targetEl.style.transform = '';
            targetEl.style.transformOrigin = '';
            targetEl.style.borderRadius = '';
            targetEl.style.willChange = '';
            targetEl.classList.remove('cinema-flipping');
            if (glowClass) targetEl.classList.remove(glowClass);

            recordedSnapshots.delete(id);

            if (options.onComplete) {
              options.onComplete(targetEl, id);
            }

            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('cinema:flip-end', {
                detail: { id, element: targetEl }
              }));
            }

            resolve(targetEl);
          }
        }

        requestAnimationFrame(frame);
      });

      animationPromises.push(p);
    });

    return Promise.all(animationPromises);
  }

  /**
   * High-level slide transition orchestrator.
   * Records fromSlide, runs onSlideSwitch callback, then plays morphing into toSlide.
   *
   * @param {Element|string} fromSlide - Active source slide element or selector.
   * @param {Element|string} toSlide - Target destination slide element or selector.
   * @param {Function} [onSlideSwitch] - Synchronous DOM slide switch callback (e.g. toggling .active).
   * @param {Object} [options] - Morph options { duration, instant }.
   * @returns {Promise<Array<Element>>} - Resolves when transition ends.
   */
  async function transition(fromSlide, toSlide, onSlideSwitch, options = {}) {
    const fromEl = typeof fromSlide === 'string' ? document.querySelector(fromSlide) : fromSlide;
    const toEl = typeof toSlide === 'string' ? document.querySelector(toSlide) : toSlide;

    if (fromEl) {
      record(fromEl);
    }

    if (typeof onSlideSwitch === 'function') {
      onSlideSwitch();
    }

    if (toEl) {
      void toEl.offsetWidth; // Force layout
    }

    return play(toEl, options);
  }

  /**
   * Diagnostic helper: inspects all [data-flip-id] in DOM and validates slide pairings.
   */
  function diagnose() {
    if (typeof document === 'undefined') return [];
    const elements = Array.from(document.querySelectorAll('[data-flip-id]'));
    const report = elements.map((el) => {
      const id = el.getAttribute('data-flip-id');
      const slide = el.closest('[data-slide]') || el.closest('.slide');
      const slideNum = slide ? (slide.getAttribute('data-slide') || slide.className) : 'unknown';
      const rect = el.getBoundingClientRect();
      return {
        id,
        slide: slideNum,
        tag: el.tagName.toLowerCase(),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        left: Math.round(rect.left),
        top: Math.round(rect.top)
      };
    });

    console.table(report);
    return report;
  }

  /**
   * Global event listeners initialization.
   * Supports 'cinema:before-slidechange' and 'cinema:slidechange' custom events.
   */
  function init() {
    if (typeof window === 'undefined') return;
    ensureInjectedStyles();

    // Listen for before-slidechange to snapshot 'First' state
    window.addEventListener('cinema:before-slidechange', function (evt) {
      const detail = evt.detail || {};
      const from = detail.fromSlide || document.querySelector('.slide.active');
      if (from) {
        record(from);
      }
    });

    // Listen for slidechange to trigger 'Play' state
    window.addEventListener('cinema:slidechange', function (evt) {
      const detail = evt.detail || {};
      const { fromSlide, toSlide, instant } = detail;

      if (fromSlide && toSlide && !detail.handled) {
        detail.handled = true;
        transition(fromSlide, toSlide, null, { instant });
      } else if (toSlide) {
        play(toSlide, { instant });
      }
    });
  }

  // Auto-initialize when loaded in browser
  if (typeof window !== 'undefined') {
    init();
  }

  // Public API
  return {
    record,
    play,
    transition,
    diagnose,
    init,
    PRESET_MORPHS,
    solveCubicBezier: createCubicBezierSolver,
    getContainerScale,
    getSnapshots: () => recordedSnapshots
  };
});
