/**
 * StudioBackdrop — high-performance 26px interactive canvas backdrop.
 *
 * Features (ported from skillup2/public/landing2.html §9):
 *  • 26 px grid with Figma-style dot nodes + anchor crosshairs
 *  • Ambient blurred CSS orbs (orb-a, orb-b, orb-c) with parallax tilt
 *  • Cursor aurora (440px blur) + mist (220px) with velocity stretch
 *  • Bokeh trail behind cursor sweep
 *  • IT/UX tokens ('def', '</>', 'px', '{ }', '+XP', 'SQL', '4.5:1', 'git', '=>', 'AA', 'QR', 'Hooks') revealed in cursor/wave zones
 *  • Figma vector anchor points + connecting lines
 *  • Click shockwaves with Figma crosshair guides
 *  • Bokeh sparks + +25 XP / code-token badge burst on click
 *  • Auto-pause when idle (no active physics) and document.hidden
 *  • Cleanly disabled under prefers-reduced-motion
 */

import { useEffect, useRef } from 'react';
import './StudioBackdrop.css';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Dot {
  bx: number;
  by: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  token: SkillToken | null;
  isAnchor: boolean;
}

interface SkillToken {
  text: string;
  kind: 'code' | 'ux' | 'xp';
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  speed: number;
  life: number;
  palette: number;
}

interface Guide {
  x: number;
  y: number;
  life: number;
  palette: number;
}

interface Spark {
  label: string | null;
  isXp?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  life: number;
  decay: number;
  color: string;
}

interface TrailDot {
  x: number;
  y: number;
  r: number;
  life: number;
  warm: boolean;
}

interface ActivePt {
  x: number;
  y: number;
  g: number;
  handle: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STEP = 26;

const SKILL_TOKENS: SkillToken[] = [
  { text: 'def',   kind: 'code' },
  { text: '</>',   kind: 'code' },
  { text: 'px',    kind: 'ux'   },
  { text: '{ }',   kind: 'code' },
  { text: '+XP',   kind: 'xp'   },
  { text: 'SQL',   kind: 'code' },
  { text: '4.5:1', kind: 'ux'   },
  { text: 'git',   kind: 'code' },
  { text: '=>',    kind: 'code' },
  { text: 'AA',    kind: 'ux'   },
  { text: 'QR',    kind: 'xp'   },
  { text: 'Hooks', kind: 'code' },
];

const BURST_LABELS = ['{ }', '</>', 'def', 'AA', '✓', 'QR', 'SQL', 'px'];
const SPARK_PALETTE = ['#FFE45C', '#6C86FF', '#F472B6', '#8FE3BE'];

const PULSE_PALETTES = [
  'radial-gradient(circle, rgba(47,75,255,.55) 0%, rgba(255,228,92,.36) 46%, rgba(216,27,122,.22) 68%, transparent 78%)',
  'radial-gradient(circle, rgba(255,228,92,.58) 0%, rgba(216,27,122,.34) 48%, rgba(47,75,255,.24) 68%, transparent 78%)',
  'radial-gradient(circle, rgba(216,27,122,.52) 0%, rgba(72,100,255,.38) 48%, rgba(255,228,92,.22) 68%, transparent 78%)',
];

// ─── Component ────────────────────────────────────────────────────────────────

export function StudioBackdrop() {
  const backdropRef = useRef<HTMLDivElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const auroraRef   = useRef<HTMLDivElement>(null);
  const mistRef     = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let prefersReduced = motionQuery ? motionQuery.matches : false;

    const backdrop = backdropRef.current;
    const canvas   = canvasRef.current;
    const auroraEl = auroraRef.current;
    const mistEl   = mistRef.current;

    if (!backdrop || !canvas || prefersReduced) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    document.documentElement.classList.add('has-stage-canvas');

    // ── State ────────────────────────────────────────────────────────────────
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    let dots:      Dot[]      = [];
    let ripples:   Ripple[]   = [];
    let guides:    Guide[]    = [];
    let sparks:    Spark[]    = [];
    let trail:     TrailDot[] = [];
    let activePts: ActivePt[] = [];

    let targetX      = vw * 0.5;
    let targetY      = vh * 0.5;
    let aurX         = targetX;
    let aurY         = targetY;
    let mistX        = targetX;
    let mistY        = targetY;
    let pointerSpeed = 0;
    let pointerAng   = 0;
    let auroraAlpha  = 0;
    let targetAlpha  = 0;
    let auroraSurge  = 0;
    let hasPointer   = false;
    let lastTrailX   = -999;
    let lastTrailY   = -999;
    let clickCount   = 0;
    let touchFadeTimer = 0;
    let stageRaf     = 0;
    let lastTs       = 0;
    let isDisposed   = false;

    // ── Orb parallax references ──────────────────────────────────────────────
    const bgOrbs = backdrop.querySelectorAll<HTMLElement>('.orb');

    // ── Grid rebuild ─────────────────────────────────────────────────────────
    function rebuildGrid() {
      if (isDisposed || !canvas || !ctx) return;
      vw  = window.innerWidth;
      vh  = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width  = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const cols = Math.ceil(vw / STEP) + 2;
      const rows = Math.ceil(vh / STEP) + 2;
      const ox   = (vw % STEP) * 0.5;
      const oy   = (vh % STEP) * 0.5;

      for (let r = 0; r < rows; r++) {
        const by = oy + r * STEP - STEP * 0.5;
        for (let c = 0; c < cols; c++) {
          const bx = ox + c * STEP - STEP * 0.5;
          const isTokenCell = (r % 2 === 0) && ((c + (r >> 1)) % 3 === 0);
          const token: SkillToken | null = isTokenCell
            ? SKILL_TOKENS[(c * 5 + r * 7) % SKILL_TOKENS.length]
            : null;
          const isAnchor = !isTokenCell && (r % 4 === 1) && (c % 4 === 1);
          dots.push({ bx, by, dx: 0, dy: 0, vx: 0, vy: 0, token, isAnchor });
        }
      }
    }

    // ── Backdrop pulse (DOM ring span) ───────────────────────────────────────
    function spawnBackdropPulse(x: number, y: number, paletteIdx: number) {
      if (isDisposed || !backdrop) return;
      const ring = document.createElement('span');
      ring.className = 'backdrop-pulse';
      ring.style.background = PULSE_PALETTES[paletteIdx % PULSE_PALETTES.length];
      ring.style.transform   = `translate3d(${x}px,${y}px,0) scale(0.18)`;
      backdrop.appendChild(ring);

      if (typeof ring.animate === 'function') {
        const anim = ring.animate([
          { transform: `translate3d(${x}px,${y}px,0) scale(0.18)`, opacity: '0.9' },
          { transform: `translate3d(${x}px,${y}px,0) scale(2.9)`,  opacity: '0'   },
        ], { duration: 780, easing: 'cubic-bezier(.22,1,.36,1)' });
        anim.onfinish = anim.oncancel = () => ring.remove();
      } else {
        window.setTimeout(() => ring.remove(), 800);
      }
    }

    // ── Click wave + sparks ───────────────────────────────────────────────────
    function triggerBackdropWave(x: number, y: number) {
      if (isDisposed) return;
      const paletteIdx = clickCount++;
      const maxR = Math.max(460, Math.min(860, Math.hypot(vw, vh) * 0.52));

      ripples.push({ x, y, r: 8, maxR, speed: 560, life: 1, palette: paletteIdx % 3 });
      guides.push({ x, y, life: 1, palette: paletteIdx % 3 });

      // Bokeh dot sparks (10)
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const spd = 70 + Math.random() * 175;
        sparks.push({
          label: null,
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r:  2.2 + Math.random() * 4.4,
          rot: 0, vrot: 0,
          life: 1,
          decay: 0.95 + Math.random() * 0.5,
          color: SPARK_PALETTE[(i + paletteIdx) % SPARK_PALETTE.length],
        });
      }

      // Label badge sparks (6)
      for (let j = 0; j < 6; j++) {
        const bAng = -Math.PI * 0.5 + (j - 2.5) * 0.52 + (Math.random() - 0.5) * 0.25;
        const bSpd = 95 + Math.random() * 115;
        const lbl  = j === 0 ? '+25 XP' : BURST_LABELS[(j + paletteIdx * 2) % BURST_LABELS.length];
        sparks.push({
          label: lbl,
          isXp:  lbl.indexOf('XP') !== -1,
          x, y,
          vx: Math.cos(bAng) * bSpd,
          vy: Math.sin(bAng) * bSpd - 28,
          r:  0,
          rot:  (Math.random() - 0.5) * 0.16,
          vrot: (Math.random() - 0.5) * 0.45,
          life: 1,
          decay: 0.78 + Math.random() * 0.25,
          color: SPARK_PALETTE[(j + paletteIdx) % SPARK_PALETTE.length],
        });
      }

      auroraSurge  = Math.min(0.65, auroraSurge + 0.44);
      hasPointer   = true;
      targetX      = x;
      targetY      = y;
      targetAlpha  = 1;
      spawnBackdropPulse(x, y, paletteIdx);
      wakeStage();
    }

    // ── RAF loop ──────────────────────────────────────────────────────────────
    function wakeStage() {
      if (isDisposed || prefersReduced) return;
      if (!stageRaf && !document.hidden) {
        lastTs   = performance.now();
        stageRaf = window.requestAnimationFrame(drawStage);
      }
    }

    function drawStage(now: number) {
      stageRaf = 0;
      if (isDisposed || prefersReduced || !ctx) return;

      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const isDark = document.documentElement.dataset['theme'] === 'dark';
      ctx.clearRect(0, 0, vw, vh);

      // 1. Cursor aurora + mist velocity stretch ───────────────────────────
      const lerpAur  = 1 - Math.exp(-8.5  * dt);
      const lerpMist = 1 - Math.exp(-16.0 * dt);
      aurX  += (targetX - aurX)  * lerpAur;
      aurY  += (targetY - aurY)  * lerpAur;
      mistX += (targetX - mistX) * lerpMist;
      mistY += (targetY - mistY) * lerpMist;
      auroraAlpha += (targetAlpha - auroraAlpha)
        * (1 - Math.exp(-(targetAlpha > auroraAlpha ? 12.0 : 5.5) * dt));
      pointerSpeed *= Math.exp(-9.0  * dt);
      auroraSurge  *= Math.exp(-4.5  * dt);

      const stretch = Math.min(0.32, pointerSpeed * 0.00055);
      const sX = 1 + stretch + auroraSurge;
      const sY = Math.max(0.84, 1 - stretch * 0.38 + auroraSurge * 0.72);

      if (auroraEl) {
        auroraEl.style.opacity   = auroraAlpha.toFixed(3);
        auroraEl.style.transform =
          `translate3d(${(aurX - 220).toFixed(1)}px,${(aurY - 220).toFixed(1)}px,0) ` +
          `rotate(${pointerAng.toFixed(2)}rad) scale(${sX.toFixed(3)},${sY.toFixed(3)})`;
      }
      if (mistEl) {
        mistEl.style.opacity   = (auroraAlpha * 0.88).toFixed(3);
        mistEl.style.transform =
          `translate3d(${(mistX - 110).toFixed(1)}px,${(mistY - 110).toFixed(1)}px,0) ` +
          `scale(${(1 + auroraSurge * 0.85).toFixed(3)})`;
      }

      // Orb parallax
      if (hasPointer && bgOrbs.length) {
        const nx = (aurX / Math.max(1, vw) - 0.5);
        const ny = (aurY / Math.max(1, vh) - 0.5);
        bgOrbs.forEach((orb, oi) => {
          const depth = (oi + 1) * 16;
          const s = orb.style as CSSStyleDeclaration & { translate?: string };
          if ('translate' in s) {
            s.translate = `${(nx * depth).toFixed(1)}px ${(ny * depth).toFixed(1)}px`;
          } else {
            orb.style.marginLeft = `${(nx * depth).toFixed(1)}px`;
            orb.style.marginTop = `${(ny * depth).toFixed(1)}px`;
          }
        });
      }

      // 2. Bokeh trail ─────────────────────────────────────────────────────
      for (let ti = trail.length - 1; ti >= 0; ti--) {
        const tr = trail[ti];
        tr.life -= dt * 1.45;
        if (tr.life <= 0) { trail.splice(ti, 1); continue; }

        const trRad = tr.r * (1.28 - 0.35 * tr.life);
        const tg    = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, trRad);
        if (isDark) {
          tg.addColorStop(0, tr.warm
            ? `rgba(255,228,92,${(0.13 * tr.life).toFixed(3)})`
            : `rgba(96,122,255,${(0.16 * tr.life).toFixed(3)})`);
          tg.addColorStop(0.55, `rgba(216,27,122,${(0.06 * tr.life).toFixed(3)})`);
        } else {
          tg.addColorStop(0, tr.warm
            ? `rgba(255,214,68,${(0.18 * tr.life).toFixed(3)})`
            : `rgba(47,75,255,${(0.13 * tr.life).toFixed(3)})`);
          tg.addColorStop(0.55, `rgba(216,27,122,${(0.05 * tr.life).toFixed(3)})`);
        }
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, trRad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Ripple advance + Figma guides ───────────────────────────────────
      for (let ri = ripples.length - 1; ri >= 0; ri--) {
        const rp = ripples[ri];
        rp.r    += rp.speed * dt;
        rp.life  = Math.max(0, 1 - rp.r / rp.maxR);
        if (rp.r >= rp.maxR) ripples.splice(ri, 1);
      }

      for (let gi = guides.length - 1; gi >= 0; gi--) {
        const g = guides[gi];
        g.life -= dt * 1.45;
        if (g.life <= 0) { guides.splice(gi, 1); continue; }

        const gLen = 190 * (1 - g.life * 0.35);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = g.palette === 1
          ? (isDark
              ? `rgba(255,228,92,${(0.42 * g.life).toFixed(3)})`
              : `rgba(216,27,122,${(0.34 * g.life).toFixed(3)})`)
          : (isDark
              ? `rgba(143,163,255,${(0.42 * g.life).toFixed(3)})`
              : `rgba(47,75,255,${(0.34 * g.life).toFixed(3)})`);
        ctx.beginPath();
        ctx.moveTo(g.x - gLen, g.y);  ctx.lineTo(g.x + gLen, g.y);
        ctx.moveTo(g.x, g.y - gLen);  ctx.lineTo(g.x, g.y + gLen);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeRect(g.x - 4, g.y - 4, 8, 8);
        ctx.restore();
      }

      // 4. Grid dots ───────────────────────────────────────────────────────
      const centerX   = vw * 0.5;
      const centerY   = vh * 0.5;
      const maxVig    = Math.hypot(centerX, centerY) * 1.05;
      const HOVER_R   = 178;
      const WAVE_BAND = 78;
      const springK   = 220;
      const dampK     = Math.exp(-13 * dt);
      let   maxEnergyMove = 0;
      activePts = [];

      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';

      for (let di = 0; di < dots.length; di++) {
        const d  = dots[di];
        const cx = d.bx - centerX;
        const cy = d.by - centerY;
        const vig = Math.max(0.14, 1 - Math.hypot(cx, cy) / maxVig);

        let tdx = 0, tdy = 0, hoverGlow = 0, waveGlow = 0;

        if (auroraAlpha > 0.02) {
          const mdx    = d.bx - mistX;
          const mdy    = d.by - mistY;
          const mdist2 = mdx * mdx + mdy * mdy;
          if (mdist2 < HOVER_R * HOVER_R) {
            const mdist = Math.sqrt(mdist2) || 1;
            const t     = 1 - mdist / HOVER_R;
            hoverGlow   = t * t * (3 - 2 * t) * auroraAlpha;
            const push  = hoverGlow * (7 + auroraSurge * 12);
            tdx += (mdx / mdist) * push;
            tdy += (mdy / mdist) * push;
          }
        }

        for (let rj = 0; rj < ripples.length; rj++) {
          const w     = ripples[rj];
          const rdx   = d.bx - w.x;
          const rdy   = d.by - w.y;
          const rdist = Math.sqrt(rdx * rdx + rdy * rdy) || 1;
          const diff  = Math.abs(rdist - w.r);
          if (diff < WAVE_BAND) {
            const bell = Math.pow(Math.cos((diff / WAVE_BAND) * (Math.PI * 0.5)), 2) * w.life;
            waveGlow   = Math.max(waveGlow, bell);
            const wpush = bell * 15;
            tdx += (rdx / rdist) * wpush;
            tdy += (rdy / rdist) * wpush;
          }
        }

        d.vx = (d.vx + (tdx - d.dx) * springK * dt) * dampK;
        d.vy = (d.vy + (tdy - d.dy) * springK * dt) * dampK;
        d.dx += d.vx * dt;
        d.dy += d.vy * dt;

        const motionMag = Math.abs(d.dx) + Math.abs(d.dy) + Math.abs(d.vx) * 0.02 + Math.abs(d.vy) * 0.02;
        if (motionMag > maxEnergyMove) maxEnergyMove = motionMag;

        const px     = d.bx + d.dx;
        const py     = d.by + d.dy;
        const energy = Math.max(hoverGlow, waveGlow);

        // Token reveal
        if (d.token && energy > 0.24) {
          const tAlpha = Math.min(0.92, (energy - 0.16) * 1.05);
          if (d.token.kind === 'xp') {
            ctx.fillStyle = isDark
              ? `rgba(255,228,92,${tAlpha.toFixed(3)})`
              : `rgba(180,83,9,${tAlpha.toFixed(3)})`;
          } else if (d.token.kind === 'ux') {
            ctx.fillStyle = isDark
              ? `rgba(244,114,182,${tAlpha.toFixed(3)})`
              : `rgba(216,27,122,${tAlpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = isDark
              ? `rgba(164,182,255,${tAlpha.toFixed(3)})`
              : `rgba(47,75,255,${tAlpha.toFixed(3)})`;
          }
          ctx.font = '700 10.5px ui-monospace,"Cascadia Mono",Consolas,monospace';
          ctx.fillText(d.token.text, px, py);
          if (hoverGlow > 0.34 && activePts.length < 36)
            activePts.push({ x: px, y: py, g: hoverGlow, handle: true });
          continue;
        }

        if (energy > 0.04) {
          const dotR = 1.2 + energy * 2.25;
          if (energy > 0.24) {
            const haloR = dotR * 3.6;
            ctx.fillStyle = waveGlow > hoverGlow
              ? (isDark
                  ? `rgba(255,228,92,${(0.18 * waveGlow).toFixed(3)})`
                  : `rgba(216,27,122,${(0.15 * waveGlow).toFixed(3)})`)
              : (isDark
                  ? `rgba(116,142,255,${(0.18 * hoverGlow).toFixed(3)})`
                  : `rgba(47,75,255,${(0.14 * hoverGlow).toFixed(3)})`);
            ctx.beginPath();
            ctx.arc(px, py, haloR, 0, Math.PI * 2);
            ctx.fill();
          }
          if (waveGlow > hoverGlow) {
            ctx.fillStyle = isDark
              ? `rgba(255,228,92,${Math.min(0.95, 0.26 + waveGlow * 0.72).toFixed(3)})`
              : `rgba(216,27,122,${Math.min(0.88, 0.22 + waveGlow * 0.68).toFixed(3)})`;
          } else {
            ctx.fillStyle = isDark
              ? `rgba(164,182,255,${Math.min(0.90, 0.22 + hoverGlow * 0.68).toFixed(3)})`
              : `rgba(47,75,255,${Math.min(0.82, 0.20 + hoverGlow * 0.62).toFixed(3)})`;
          }
          if (d.isAnchor) {
            const h = dotR + 0.6;
            ctx.fillRect(px - h, py - h, h * 2, h * 2);
          } else {
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
          if (hoverGlow > 0.30 && activePts.length < 36)
            activePts.push({ x: px, y: py, g: hoverGlow, handle: d.isAnchor });
        } else {
          ctx.fillStyle = isDark
            ? `rgba(136,148,200,${(0.22 * vig).toFixed(3)})`
            : `rgba(72,90,156,${(0.18 * vig).toFixed(3)})`;
          if (d.isAnchor) {
            ctx.fillRect(px - 2.2, py - 0.5, 4.4, 1);
            ctx.fillRect(px - 0.5, py - 2.2, 1, 4.4);
          } else {
            ctx.beginPath();
            ctx.arc(px, py, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. Figma vector connecting lines ───────────────────────────────────
      if (activePts.length > 1) {
        ctx.lineWidth = 1;
        for (let ai = 0; ai < activePts.length; ai++) {
          const p1 = activePts[ai];
          for (let aj = ai + 1; aj < activePts.length; aj++) {
            const p2    = activePts[aj];
            const lx    = p2.x - p1.x;
            const ly    = p2.y - p1.y;
            const ldist = Math.sqrt(lx * lx + ly * ly);
            if (ldist < 58) {
              const lalpha = (1 - ldist / 58) * Math.min(p1.g, p2.g) * (isDark ? 0.32 : 0.22);
              ctx.strokeStyle = isDark
                ? `rgba(152,172,255,${lalpha.toFixed(3)})`
                : `rgba(47,75,255,${lalpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        }
      }

      // 6. Click shockwave rings ────────────────────────────────────────────
      for (let rk = 0; rk < ripples.length; rk++) {
        const wv = ripples[rk];
        const al = wv.life;
        ctx.save();
        ctx.lineWidth    = 16;
        ctx.strokeStyle  = isDark
          ? `rgba(108,134,255,${(0.13 * al).toFixed(3)})`
          : `rgba(47,75,255,${(0.10 * al).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth   = 1.6;
        ctx.strokeStyle = wv.palette === 1
          ? `rgba(255,228,92,${(0.58 * al).toFixed(3)})`
          : (wv.palette === 2
              ? `rgba(244,114,182,${(0.52 * al).toFixed(3)})`
              : (isDark
                  ? `rgba(143,163,255,${(0.55 * al).toFixed(3)})`
                  : `rgba(47,75,255,${(0.45 * al).toFixed(3)})`));
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Bokeh sparks + badge labels ─────────────────────────────────────
      for (let si = sparks.length - 1; si >= 0; si--) {
        const sp = sparks[si];
        sp.life -= sp.decay * dt;
        if (sp.life <= 0) { sparks.splice(si, 1); continue; }

        const drag = Math.exp(-3.0 * dt);
        sp.vx *= drag;
        sp.vy  = sp.vy * drag + (sp.label ? 36 * dt : 0);
        sp.x  += sp.vx * dt;
        sp.y  += sp.vy * dt;
        sp.rot += sp.vrot * dt;

        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life * (sp.label ? Math.min(1, sp.life * 1.4) : sp.life));

        if (sp.label) {
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.rot);
          if (sp.isXp) {
            const pw = 48, ph = 20, pr = 10;
            ctx.fillStyle   = '#14152E';
            ctx.strokeStyle = 'rgba(255,228,92,0.75)';
            ctx.lineWidth   = 1;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
              ctx.roundRect(-pw / 2, -ph / 2, pw, ph, pr);
            } else {
              ctx.rect(-pw / 2, -ph / 2, pw, ph);
            }
            ctx.fill();
            ctx.stroke();
            ctx.font      = '800 10.5px "Golos Text",system-ui,sans-serif';
            ctx.fillStyle = '#FFE45C';
            ctx.fillText(sp.label, 0, 0.5);
          } else {
            ctx.font      = '700 12.5px ui-monospace,"Cascadia Mono",Consolas,monospace';
            ctx.fillStyle = isDark
              ? sp.color
              : (sp.color === '#FFE45C' ? '#B45309'
                : sp.color === '#8FE3BE' ? '#0B5C41'
                : sp.color === '#F472B6' ? '#D81B7A' : '#2F4BFF');
            ctx.fillText(sp.label, 0, 0);
          }
        } else {
          const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r * 2.2);
          sg.addColorStop(0,    '#FFFFFF');
          sg.addColorStop(0.35, sp.color);
          sg.addColorStop(1,    'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Auto-pause when nothing is moving
      const stillMoving =
        trail.length > 0 ||
        ripples.length > 0 ||
        guides.length > 0 ||
        sparks.length > 0 ||
        maxEnergyMove > 0.08 ||
        auroraSurge > 0.02 ||
        pointerSpeed > 4 ||
        Math.abs(targetX - aurX) > 0.8 ||
        Math.abs(targetY - aurY) > 0.8 ||
        Math.abs(targetAlpha - auroraAlpha) > 0.01;

      if (stillMoving && !document.hidden && !prefersReduced && !isDisposed) {
        stageRaf = window.requestAnimationFrame(drawStage);
      }
    }

    // ── Event listeners ───────────────────────────────────────────────────────
    function onPointerMove(e: PointerEvent) {
      if (prefersReduced) return;
      const nx = e.clientX, ny = e.clientY;
      const dx = nx - targetX, dy = ny - targetY;
      const dist = Math.hypot(dx, dy);
      if (hasPointer && dist > 1) {
        pointerSpeed = Math.min(900, pointerSpeed * 0.4 + dist * 24);
        pointerAng   = Math.atan2(dy, dx);
      }
      hasPointer  = true;
      targetX     = nx;
      targetY     = ny;
      targetAlpha = e.pointerType === 'touch' ? 0.72 : 0.94;

      if (Math.hypot(nx - lastTrailX, ny - lastTrailY) > 10) {
        trail.push({ x: nx, y: ny, r: 30 + Math.min(34, dist * 0.7), life: 1, warm: trail.length % 3 === 1 });
        if (trail.length > 24) trail.shift();
        lastTrailX = nx; lastTrailY = ny;
      }

      if (e.pointerType === 'touch') {
        if (touchFadeTimer) window.clearTimeout(touchFadeTimer);
        touchFadeTimer = window.setTimeout(() => { targetAlpha = 0; wakeStage(); }, 950);
      }
      wakeStage();
    }

    function onPointerDown(e: PointerEvent) {
      if (prefersReduced) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target && typeof (e.target as HTMLElement).closest === 'function') {
        if ((e.target as HTMLElement).closest('#ad-card, input, textarea, select')) return;
      }
      triggerBackdropWave(e.clientX, e.clientY);
      if (e.pointerType === 'touch') {
        if (touchFadeTimer) window.clearTimeout(touchFadeTimer);
        touchFadeTimer = window.setTimeout(() => { targetAlpha = 0; wakeStage(); }, 1150);
      }
    }

    function onMouseLeave() {
      if (prefersReduced) return;
      targetAlpha = 0;
      wakeStage();
    }

    function onVisibilityChange() {
      if (document.hidden && stageRaf) {
        window.cancelAnimationFrame(stageRaf);
        stageRaf = 0;
      } else if (!document.hidden && !prefersReduced) {
        wakeStage();
      }
    }

    function onResize() {
      if (prefersReduced) return;
      rebuildGrid();
      wakeStage();
    }

    function onMotionChange(e: MediaQueryListEvent) {
      prefersReduced = e.matches;
      if (prefersReduced) {
        if (stageRaf) {
          window.cancelAnimationFrame(stageRaf);
          stageRaf = 0;
        }
        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        document.documentElement.classList.remove('has-stage-canvas');
      } else {
        document.documentElement.classList.add('has-stage-canvas');
        rebuildGrid();
        wakeStage();
      }
    }

    // Theme mutation observer (for dark/light switches)
    const themeObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && (m.attributeName === 'data-theme' || m.attributeName === 'class')) {
          wakeStage();
          break;
        }
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

    window.addEventListener('pointermove',        onPointerMove,      { passive: true });
    document.addEventListener('pointerdown',      onPointerDown,      { passive: true });
    document.addEventListener('mouseleave',       onMouseLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize',             onResize);
    if (motionQuery && typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
    }

    rebuildGrid();
    wakeStage();

    // ── Cleanup on unmount ────────────────────────────────────────────────────
    return () => {
      isDisposed = true;
      window.removeEventListener('pointermove',        onPointerMove);
      document.removeEventListener('pointerdown',      onPointerDown);
      document.removeEventListener('mouseleave',       onMouseLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize',             onResize);
      if (motionQuery && typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', onMotionChange);
      }
      themeObserver.disconnect();
      if (stageRaf) window.cancelAnimationFrame(stageRaf);
      if (touchFadeTimer) window.clearTimeout(touchFadeTimer);
      document.documentElement.classList.remove('has-stage-canvas');
      // Remove any lingering backdrop-pulse spans
      backdrop?.querySelectorAll('.backdrop-pulse').forEach(el => el.remove());
    };
  }, []);

  return (
    <div
      ref={backdropRef}
      className="studio-backdrop"
      id="studio-backdrop"
      aria-hidden="true"
    >
      {/* Ambient blurred orbs */}
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />

      {/* Cursor aurora glow */}
      <div ref={auroraRef} className="cursor-aurora" id="cursor-aurora" />

      {/* Cursor mist (tighter, faster) */}
      <div ref={mistRef} className="cursor-mist" id="cursor-mist" />

      {/* Fallback static dot grid — hidden when canvas is active */}
      <div className="studio-grid" aria-hidden="true" />

      {/* Main canvas */}
      <canvas
        ref={canvasRef}
        className="stage-canvas"
        id="stage-canvas"
      />
    </div>
  );
}

export default StudioBackdrop;

