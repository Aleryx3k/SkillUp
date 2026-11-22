import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductReel from '../components/ProductReel';

/* ─────────────────────────────────────────────────────────────
   TYPES & INTERFACES
───────────────────────────────────────────────────────────── */
export interface StatItem {
  id: string;
  dataCount: string;
  targetNumber?: number;
  label: string;
  isQr?: boolean;
}

/* ─────────────────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────────────────── */
const STATS: StatItem[] = [
  { id: 'formats', dataCount: '4', targetNumber: 4, label: 'формата автотестов' },
  { id: 'webinar', dataCount: '500', targetNumber: 500, label: 'мест на вебинаре' },
  { id: 'labs', dataCount: '4', targetNumber: 4, label: 'браузерных тренажёра' },
  { id: 'qr', dataCount: 'QR', label: 'проверка диплома', isQr: true },
];

/* ─────────────────────────────────────────────────────────────
   HOOK: Smooth rAF Counter (Ease-out cubic)
   Exact logic from skillup2/public/landing2.html lines 1716-1729
───────────────────────────────────────────────────────────── */
export function useRafCounter(target: number, durationMs = 880): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setCount(target);
      return;
    }

    let start: number | null = null;
    let rafId: number;

    const step = (now: number) => {
      if (start === null) start = now;
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // ease-out cubic: 1 - Math.pow(1 - t, 3)
      const progress = 1 - Math.pow(1 - t, 3);
      setCount(Math.round(target * progress));

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, durationMs]);

  return count;
}

/* ─────────────────────────────────────────────────────────────
   COMPONENT: StatPill
───────────────────────────────────────────────────────────── */
interface StatPillProps {
  stat: StatItem;
}

const StatPill: React.FC<StatPillProps> = ({ stat }) => {
  const animatedValue = useRafCounter(stat.targetNumber ?? 0, 880);
  const displayValue = stat.isQr ? 'QR' : animatedValue;

  return (
    <div className="stat-pill" style={heroStyles.statPill}>
      <strong
        className="tabular"
        data-count={stat.dataCount}
        style={heroStyles.statStrong}
      >
        {displayValue}
      </strong>
      <span style={heroStyles.statSpan}>{stat.label}</span>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   COMPONENT: MagneticButton
   Exact physics from skillup2/public/landing2.html lines 1702-1712
───────────────────────────────────────────────────────────── */
interface MagneticButtonProps {
  variant: 'primary' | 'lemon' | 'outline';
  to: string;
  gotoLabel: string;
  className?: string;
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  variant,
  to,
  gotoLabel,
  className = '',
  children,
}) => {
  const navigate = useNavigate();
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const btn = btnRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width - 0.5) * 14;
    const dy = ((e.clientY - r.top) / r.height - 0.5) * 10;
    btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }, []);

  const handleMouseLeave = useCallback(() => {
    const btn = btnRef.current;
    if (btn) {
      btn.style.transform = '';
    }
  }, []);

  const handleClick = useCallback(() => {
    navigate(to);
  }, [navigate, to]);

  const variantStyle =
    variant === 'primary'
      ? heroStyles.btnPrimary
      : variant === 'lemon'
      ? heroStyles.btnLemon
      : heroStyles.btnOutline;

  return (
    <button
      ref={btnRef}
      type="button"
      className={`btn ${variantStyle.className} ${className}`}
      data-magnetic
      data-goto={gotoLabel}
      style={{ ...heroStyles.btnBase, ...variantStyle.style }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {children}
    </button>
  );
};

/* ─────────────────────────────────────────────────────────────
   COMPONENT: HeroSection (Named Export)
   The left-side hero copy for PromoPage
───────────────────────────────────────────────────────────── */
export const HeroSection: React.FC = () => {
  return (
    <div className="promo-copy" style={heroStyles.promoCopy}>
      {/* 1. Kinetic kicker pills */}
      <div className="kinetic-kicker" style={heroStyles.kicker}>
        <span className="pill pill-pk" style={heroStyles.pillPk}>
          Интерактивная LMS-платформа
        </span>
        <span className="pill pill-soft" style={heroStyles.pillSoft}>
          Бесплатный старт
        </span>
      </div>

      {/* 2. Kinetic title: 3 lines with line-mask and line-rise animation */}
      <h1 className="ad-h1" style={heroStyles.adH1} aria-label="Профессия в IT через практику, а не лекции">
        <span className="line-mask" style={heroStyles.lineMask}>
          <span className="line-rise d1" style={heroStyles.lineRiseD1}>
            Профессия в IT
          </span>
        </span>
        <span className="line-mask" style={heroStyles.lineMask}>
          <span className="line-rise d2" style={heroStyles.lineRiseD2}>
            через <span className="hl-wipe" style={heroStyles.hlWipe}>практику</span>,
          </span>
        </span>
        <span className="line-mask" style={heroStyles.lineMask}>
          <span className="line-rise d3" style={heroStyles.lineRiseD3}>
            а не лекции.
          </span>
        </span>
      </h1>

      {/* 3. Subheader paragraph */}
      <p className="ad-sub" style={heroStyles.adSub}>
        Защищённое видео с субтитрами, 4 формата автотестов, тренажёры кода и UI,
        вебинары до 500 мест и официальный QR-диплом — в одном окне.
      </p>

      {/* 4. Stat strip with smooth rAF counter animations */}
      <div
        className="stat-strip"
        aria-label="Платформа в цифрах"
        style={heroStyles.statStrip}
      >
        {STATS.map((stat) => (
          <StatPill key={stat.id} stat={stat} />
        ))}
      </div>

      {/* 5. Magnetic CTA buttons navigating to '#/demo' and '#/apply' */}
      <div className="ad-cta-row" style={heroStyles.ctaRow}>
        <MagneticButton
          variant="primary"
          to="/demo"
          gotoLabel="demo"
          className="btn-primary btn-lg btn-sheen"
        >
          Попробовать бесплатно →
        </MagneticButton>
        <MagneticButton
          variant="lemon"
          to="/apply"
          gotoLabel="apply"
          className="btn-lemon btn-lg"
        >
          Подобрать курс
        </MagneticButton>
        <MagneticButton
          variant="outline"
          to="/demo"
          gotoLabel="demo"
          className="btn-outline btn-lg"
        >
          Мини-тест
        </MagneticButton>
      </div>

      {/* Injected hero scoped CSS for keyframes & pseudo-elements */}
      <style>{HERO_SCOPED_CSS}</style>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   COMPONENT: ProductReelPlaceholder (Named Export)
   Placeholder so page compiles & renders smoothly before / with reel engine
───────────────────────────────────────────────────────────── */
export const ProductReelPlaceholder: React.FC = () => {
  return (
    <div
      className="reel-box"
      aria-label="Анимированная презентация возможностей SkillUp"
      style={heroStyles.reelBox}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.14)',
          paddingBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '6px' }}>
          {['01 Видео', '02 Тесты', '03 Вебинар', '04 Диплом'].map((tab, idx) => (
            <span
              key={tab}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 700,
                background: idx === 0 ? 'var(--lemon, #FFE45C)' : 'rgba(255,255,255,0.12)',
                color: idx === 0 ? 'var(--lemon-ink, #14152E)' : '#FFFFFF',
              }}
            >
              {tab}
            </span>
          ))}
        </div>
        <span style={{ fontSize: '12px', opacity: 0.7 }}>4.5s Auto</span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 0',
          textAlign: 'center',
          gap: '12px',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
          }}
        >
          ⚡
        </div>
        <div>
          <div
            style={{
              fontFamily: "'Unbounded', sans-serif",
              fontSize: '1.05rem',
              fontWeight: 700,
              color: '#FFFFFF',
            }}
          >
            Интерактивный Product Reel
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: 'rgba(255,255,255,0.7)',
              marginTop: '4px',
              maxWidth: '300px',
            }}
          >
            HLS Видеоплеер · Тренажёр автотестов · Вебинары 500 мест · QR-верификация
          </div>
        </div>
      </div>

      <div
        style={{
          height: '4px',
          borderRadius: '999px',
          background: 'rgba(255,255,255,0.15)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: '65%',
            background: 'var(--lemon, #FFE45C)',
            borderRadius: '999px',
          }}
        />
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   COMPONENT: PromoPage (Default Export)
   Assembles Left Hero Copy + Right Product Reel
───────────────────────────────────────────────────────────── */
export const PromoPage: React.FC = () => {
  return (
    <section
      className="facet-panel promo-split"
      id="panel-promo"
      role="tabpanel"
      aria-labelledby="tab-promo"
      data-panel="promo"
      style={heroStyles.promoSplit}
    >
      {/* Left Column: Hero copy, stats, magnetic CTAs */}
      <HeroSection />

      {/* Right Column: Product Reel showcase */}
      <ProductReel />
    </section>
  );
};

export default PromoPage;

/* ─────────────────────────────────────────────────────────────
   STYLES: CSS-in-JS Tokens matching landing2.html & tokens.css
───────────────────────────────────────────────────────────── */
const heroStyles = {
  promoSplit: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.08fr) minmax(0, 0.92fr)',
    gap: '24px',
    alignItems: 'stretch',
    width: '100%',
  } as React.CSSProperties,

  promoCopy: {
    padding: '12px 6px 12px 12px',
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
    gap: '4px',
    minWidth: 0,
  } as React.CSSProperties,

  kicker: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '8px',
    marginBottom: '8px',
  } as React.CSSProperties,

  pillPk: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 11px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: 700,
    background: 'rgb(var(--pink-soft, 253 231 242))',
    color: 'rgb(var(--pink, 216 27 122))',
  } as React.CSSProperties,

  pillSoft: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 11px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: 700,
    background: 'rgb(var(--surface-soft, 245 247 253))',
    color: 'rgb(var(--muted, 91 94 120))',
    border: '1px solid rgb(var(--border, 218 223 240))',
  } as React.CSSProperties,

  adH1: {
    margin: '6px 0 0',
    fontFamily: "'Unbounded', 'Golos Text', system-ui, sans-serif",
    fontSize: 'clamp(1.52rem, 2.7vw, 2.28rem)',
    fontWeight: 800,
    lineHeight: 1.12,
    letterSpacing: '-0.03em',
    color: 'rgb(var(--ink, 20 21 46))',
  } as React.CSSProperties,

  lineMask: {
    display: 'block',
    overflow: 'hidden',
    paddingBottom: '3px',
  } as React.CSSProperties,

  lineRiseD1: {
    display: 'inline-block',
    animationDelay: '0.08s',
  } as React.CSSProperties,

  lineRiseD2: {
    display: 'inline-block',
    animationDelay: '0.18s',
  } as React.CSSProperties,

  lineRiseD3: {
    display: 'inline-block',
    animationDelay: '0.28s',
  } as React.CSSProperties,

  hlWipe: {
    position: 'relative' as const,
    display: 'inline-block',
    padding: '0 0.22em 0.04em',
    color: 'var(--lemon-ink, #14152E)',
    zIndex: 1,
  } as React.CSSProperties,

  adSub: {
    margin: '11px 0 0',
    color: 'rgb(var(--muted, 91 94 120))',
    fontSize: '0.94rem',
    maxWidth: '475px',
    lineHeight: 1.5,
    overflowWrap: 'anywhere' as const,
  } as React.CSSProperties,

  statStrip: {
    marginTop: '15px',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: '8px',
  } as React.CSSProperties,

  statPill: {
    padding: '9px 10px',
    borderRadius: '13px',
    background: 'rgb(var(--card-soft, 243 246 254))',
    border: '1px solid rgb(var(--border, 214 221 240))',
  } as React.CSSProperties,

  statStrong: {
    display: 'block',
    fontFamily: "'Unbounded', 'Golos Text', system-ui, sans-serif",
    fontSize: '1.12rem',
    lineHeight: 1.1,
    color: 'rgb(var(--link, 47 75 255))',
    fontVariantNumeric: 'tabular-nums',
  } as React.CSSProperties,

  statSpan: {
    display: 'block',
    marginTop: '3px',
    fontSize: '11px',
    color: 'rgb(var(--muted, 91 94 120))',
    lineHeight: 1.24,
  } as React.CSSProperties,

  ctaRow: {
    marginTop: '18px',
    display: 'flex',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
    gap: '9px',
  } as React.CSSProperties,

  btnBase: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    borderRadius: '14px',
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
    padding: '11px 18px',
    fontSize: '13.5px',
    fontFamily: 'inherit',
    transition: 'transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
    willChange: 'transform',
  } as React.CSSProperties,

  btnPrimary: {
    className: 'btn-primary',
    style: {
      background: 'rgb(var(--cobalt, 47 75 255))',
      color: '#FFFFFF',
      border: '1px solid transparent',
      boxShadow: '0 10px 24px rgba(47, 75, 255, 0.26)',
    } as React.CSSProperties,
  },

  btnLemon: {
    className: 'btn-lemon',
    style: {
      background: 'var(--lemon, #FFE45C)',
      color: 'var(--lemon-ink, #14152E)',
      border: '1px solid transparent',
      boxShadow: '0 6px 18px rgba(255, 228, 92, 0.35)',
    } as React.CSSProperties,
  },

  btnOutline: {
    className: 'btn-outline',
    style: {
      background: 'rgb(var(--surface, 255 255 255))',
      color: 'rgb(var(--ink, 20 21 46))',
      border: '1px solid rgb(var(--border-strong, 184 194 224))',
    } as React.CSSProperties,
  },

  reelBox: {
    position: 'relative' as const,
    minWidth: 0,
    maxWidth: '100%',
    borderRadius: '22px',
    padding: '18px',
    background:
      'radial-gradient(circle at 82% 14%, rgba(255, 228, 92, 0.26), transparent 46%), linear-gradient(150deg, #2740F5 0%, #13164B 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.18)',
    boxShadow: '0 22px 48px rgba(17, 22, 72, 0.35)',
    minHeight: '384px',
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'space-between',
  } as React.CSSProperties,
};

/* ─────────────────────────────────────────────────────────────
   SCOPED KEYFRAMES & UTILITY CSS
   Exact keyframes from skillup2/public/landing2.html lines 530-622
───────────────────────────────────────────────────────────── */
const HERO_SCOPED_CSS = `
/* Line-mask & Line-rise kinetic animations */
.line-mask {
  display: block;
  overflow: hidden;
  padding-bottom: 3px;
}

.line-rise {
  display: inline-block;
  animation: hero-line-rise .72s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

.line-rise.d1 { animation-delay: .08s; }
.line-rise.d2 { animation-delay: .18s; }
.line-rise.d3 { animation-delay: .28s; }

@keyframes hero-line-rise {
  from { opacity: 0; transform: translateY(108%) rotate(1.5deg); }
  to { opacity: 1; transform: none; }
}

/* Lemon highlight wipe on 'практику' */
.hl-wipe {
  position: relative;
  display: inline-block;
  padding: 0 .22em .04em;
  color: var(--lemon-ink, #14152E);
  z-index: 1;
}

.hl-wipe::before {
  content: "";
  position: absolute;
  inset: 2px 0 0;
  background: var(--lemon, #FFE45C);
  border-radius: 10px;
  z-index: -1;
  transform-origin: left;
  animation: hero-wipe-x .72s .36s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)) backwards;
}

@keyframes hero-wipe-x {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

/* Subheader slide-up animation */
.ad-sub {
  animation: hero-slide-up .64s .32s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

@keyframes hero-slide-up {
  from { opacity: 0; transform: translateY(16px) scale(.98); }
  to { opacity: 1; transform: none; }
}

/* Stat pill pop & hover physics */
.stat-pill {
  transition: transform .35s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)), border-color .2s ease, box-shadow .25s ease;
  animation: hero-stat-pop .65s var(--spring-bouncy, cubic-bezier(.175,.885,.32,1.275)) backwards;
}

.stat-pill:nth-child(1) { animation-delay: .36s; }
.stat-pill:nth-child(2) { animation-delay: .43s; }
.stat-pill:nth-child(3) { animation-delay: .50s; }
.stat-pill:nth-child(4) { animation-delay: .57s; }

@keyframes hero-stat-pop {
  from { opacity: 0; transform: translateY(18px) scale(.92); }
  to { opacity: 1; transform: none; }
}

.stat-pill:hover {
  transform: translateY(-4px) scale(1.03);
  border-color: rgb(var(--link, 47 75 255));
  box-shadow: 0 12px 24px rgba(47, 75, 255, .14);
}

/* CTA row entry animation */
.ad-cta-row {
  animation: hero-slide-up .68s .52s var(--spring-snappy, cubic-bezier(.2,.8,.2,1)) backwards;
}

/* Button hover feedback */
.btn:hover:not(:disabled) {
  filter: brightness(1.05);
}

.btn:active:not(:disabled) {
  transform: translateY(1px);
}

/* Primary button shimmer */
.btn-sheen {
  position: relative;
  overflow: hidden;
}

.btn-sheen::after {
  content: "";
  position: absolute;
  top: -50%;
  left: -60%;
  width: 40%;
  height: 200%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
  transform: rotate(25deg);
  animation: hero-btn-sheen 4.2s infinite ease-in-out;
}

@keyframes hero-btn-sheen {
  0%, 75% { left: -60%; }
  100% { left: 140%; }
}

/* Responsive queries */
@media (max-width: 980px) {
  .promo-split {
    grid-template-columns: 1fr !important;
  }
}

@media (max-width: 640px) {
  .stat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}

/* Prefers-reduced-motion safety */
@media (prefers-reduced-motion: reduce) {
  .line-rise,
  .hl-wipe::before,
  .ad-sub,
  .stat-pill,
  .ad-cta-row,
  .btn-sheen::after {
    animation: none !important;
    transform: none !important;
    transition: none !important;
  }
}
`;
