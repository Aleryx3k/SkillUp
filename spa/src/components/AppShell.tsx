import React, {
  useCallback,
  useEffect,
  useRef,
  useMemo,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SpringTabs, Tab } from './SpringTabs';
import { ThemeToggle } from './ThemeToggle';

/* ─── Types ────────────────────────────────────────────────────── */

export interface AppShellProps {
  /** Optional custom tabs to show in the facet-switcher */
  tabs?: Tab[];
  /** Optional controlled active tab id */
  activeTab?: string;
  /** Optional callback when user switches tab */
  onTabChange?: (id: string) => void;
  /** Content rendered inside the card stage */
  children?: React.ReactNode;
  /** Optional additional CSS class for .ad-shell */
  className?: string;
}

/* ─── Default Navigation Tabs ───────────────────────────────────── */
export const DEFAULT_TABS: Tab[] = [
  { id: 'promo', label: 'Промо' },
  { id: 'demo', label: 'Тест-драйв' },
  { id: 'courses', label: 'Курсы' },
  { id: 'apply', label: 'Заявка · QR' },
];

/* ─── Marquee items ─────────────────────────────────────────────── */
const MARQUEE_ITEMS = [
  'Python для начинающих',
  'JavaScript и React',
  'UI/UX-дизайн и Figma',
  'SQL и базы данных',
  'Git и командная работа',
  'HTML и CSS с нуля',
  '4 типа автопроверяемых тестов',
  'Вебинары до 500 мест',
  'PDF-диплом с QR-проверкой',
];

/* ─── Component ─────────────────────────────────────────────────── */

export function AppShell({
  tabs = DEFAULT_TABS,
  activeTab: controlledActiveTab,
  onTabChange: controlledOnTabChange,
  children,
  className = '',
}: AppShellProps) {
  const cardRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number>(0);
  const tiltState = useRef({
    targetRx: 0,
    targetRy: 0,
    curRx: 0,
    curRy: 0,
    targetPx: 0,
    targetPy: 0,
    curPx: 0,
    curPy: 0,
  });

  // React Router integration
  const location = useLocation();
  const navigate = useNavigate();

  // Determine current active tab
  const activeTab = useMemo(() => {
    if (controlledActiveTab) return controlledActiveTab;
    const pathname = location.pathname.toLowerCase();
    if (pathname === '/' || pathname === '/promo' || pathname === '') {
      return 'promo';
    }
    if (pathname.startsWith('/demo')) {
      return 'demo';
    }
    if (pathname.startsWith('/courses')) {
      return 'courses';
    }
    if (pathname.startsWith('/apply')) {
      return 'apply';
    }
    return 'promo';
  }, [controlledActiveTab, location.pathname]);

  // Handle tab switching
  const handleTabChange = useCallback(
    (tabId: string) => {
      if (controlledOnTabChange) {
        controlledOnTabChange(tabId);
      }
      // Navigate to matching route if in default mode
      if (!controlledActiveTab) {
        switch (tabId) {
          case 'promo':
            navigate('/');
            break;
          case 'demo':
            navigate('/demo');
            break;
          case 'courses':
            navigate('/courses');
            break;
          case 'apply':
            navigate('/apply');
            break;
          default:
            navigate(`/${tabId}`);
            break;
        }
      }
    },
    [controlledOnTabChange, controlledActiveTab, navigate]
  );

  /* ── 3D Tilt logic ────────────────────────────────────────────── */
  const tickTilt = useCallback(() => {
    const s = tiltState.current;
    const card = cardRef.current;
    if (!card) return;

    s.curRx += (s.targetRx - s.curRx) * 0.12;
    s.curRy += (s.targetRy - s.curRy) * 0.12;
    s.curPx += (s.targetPx - s.curPx) * 0.14;
    s.curPy += (s.targetPy - s.curPy) * 0.14;

    card.style.transform = `rotateX(${s.curRx.toFixed(2)}deg) rotateY(${s.curRy.toFixed(2)}deg)`;
    card.style.setProperty('--px', s.curPx.toFixed(3));
    card.style.setProperty('--py', s.curPy.toFixed(3));

    const stillMoving =
      Math.abs(s.targetRx - s.curRx) > 0.02 ||
      Math.abs(s.targetRy - s.curRy) > 0.02 ||
      Math.abs(s.targetPx - s.curPx) > 0.005;

    if (stillMoving) {
      rafRef.current = window.requestAnimationFrame(tickTilt);
    } else {
      rafRef.current = 0;
      if (s.targetRx === 0 && s.targetRy === 0) {
        card.style.transform = '';
      }
    }
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasPointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    if (prefersReduced || !hasPointer) return;

    const handleMove = (e: MouseEvent) => {
      if (window.innerWidth < 920) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      const s = tiltState.current;
      s.targetPx = (x - 0.5) * 2;
      s.targetPy = (y - 0.5) * 2;
      s.targetRy = (x - 0.5) * 3.8;
      s.targetRx = (0.5 - y) * 2.8;
      if (!rafRef.current) rafRef.current = window.requestAnimationFrame(tickTilt);
    };

    const handleLeave = () => {
      const s = tiltState.current;
      s.targetRx = 0;
      s.targetRy = 0;
      s.targetPx = 0;
      s.targetPy = 0;
      if (!rafRef.current) rafRef.current = window.requestAnimationFrame(tickTilt);
    };

    card.addEventListener('mousemove', handleMove);
    card.addEventListener('mouseleave', handleLeave);
    return () => {
      card.removeEventListener('mousemove', handleMove);
      card.removeEventListener('mouseleave', handleLeave);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [tickTilt]);

  /* ── Glare tracking ───────────────────────────────────────────── */
  const handleCardMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`;
    const y = `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`;
    e.currentTarget.style.setProperty('--mx', x);
    e.currentTarget.style.setProperty('--my', y);
  }, []);

  /* ── Duplicated marquee items for seamless loop ────────────────── */
  const marqueeItems = useMemo(() => [...MARQUEE_ITEMS, ...MARQUEE_ITEMS], []);

  return (
    <>
      {/* Scoped CSS styles for AppShell */}
      <style>{APP_SHELL_CSS}</style>

      <main className={`ad-shell ${className}`.trim()}>
        <article
          className="ad-card"
          id="ad-card"
          ref={cardRef}
          onMouseMove={handleCardMouseMove}
          aria-label="Рекламная карточка платформы SkillUp"
        >
          {/* Specular border beam */}
          <div className="card-beam" aria-hidden="true" />

          {/* Cursor-tracking glare */}
          <div className="card-glare" aria-hidden="true" />

          {/* ── Top Chrome Rail ─────────────────────────────────── */}
          <header className="card-rail">
            <div className="rail-brand">
              {/* Brand wordmark: Skill[Up] */}
              <button
                type="button"
                className="wordmark-btn"
                onClick={() => navigate('/')}
                aria-label="SkillUp Главная"
              >
                <span className="wordmark">
                  Skill<span className="wordmark-up">Up</span>
                </span>
              </button>
              <span className="live-badge hide-xs">
                <span className="live-dot" aria-hidden="true" />
                IT &amp; Дизайн
              </span>
            </div>

            {/* Spring-animated tab switcher */}
            <SpringTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              ariaLabel="Разделы рекламной карточки"
            />

            <div className="rail-actions">
              <ThemeToggle />
              <a href="/login" className="btn btn-outline btn-xs hide-xs">
                Войти
              </a>
              <a href="#/courses" onClick={(e) => { e.preventDefault(); navigate('/courses'); }} className="btn btn-primary btn-xs">
                На сайт ↗
              </a>
            </div>
          </header>

          {/* ── Main card stage ─────────────────────────────────── */}
          <div className="card-stage" role="presentation">
            {children}
          </div>

          {/* ── Bottom marquee ticker ───────────────────────────── */}
          <div className="card-marquee" aria-hidden="true">
            <div className="marquee-track">
              {marqueeItems.map((item, i) => (
                <span key={i}>
                  <b>★</b> {item}
                </span>
              ))}
            </div>
          </div>
        </article>
      </main>
    </>
  );
}

export default AppShell;

/* ─── CSS ───────────────────────────────────────────────────────── */
const APP_SHELL_CSS = `
  /* ViewTransition circular reveal */
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none;
    mix-blend-mode: normal;
  }
  ::view-transition-new(root) {
    animation: su-theme-reveal .56s cubic-bezier(.22, 1, .36, 1) both;
  }
  @keyframes su-theme-reveal {
    from { clip-path: circle(0px at var(--tx, 50%) var(--ty, 0px)); }
    to   { clip-path: circle(150vmax at var(--tx, 50%) var(--ty, 0px)); }
  }

  /* Theme icon visibility */
  :root[data-theme="light"] .theme-moon { display: none; }
  :root[data-theme="dark"]  .theme-sun  { display: none; }

  /* ── Floating shell with halo ── */
  .ad-shell {
    position: relative;
    z-index: 1;
    margin: 0 auto;
    width: 100%;
    max-width: 1140px;
    min-width: 0;
    perspective: 1600px;
  }
  .ad-shell::before {
    content: "";
    position: absolute;
    inset: -3px;
    border-radius: 31px;
    background: conic-gradient(
      from 140deg at 50% 50%,
      rgba(47, 75, 255, .44),
      rgba(255, 228, 92, .45),
      rgba(216, 27, 122, .34),
      rgba(47, 75, 255, .44)
    );
    opacity: .34;
    filter: blur(18px);
    z-index: -1;
    transition: opacity .35s ease;
    animation: halo-breathe 7s ease-in-out infinite alternate;
  }
  .ad-shell:hover::before { opacity: .66; }
  @keyframes halo-breathe {
    from { transform: scale(.99); opacity: .28; }
    to   { transform: scale(1.012); opacity: .48; }
  }

  /* ── Card ── */
  .ad-card {
    position: relative;
    width: 100%;
    min-width: 0;
    border-radius: 28px;
    background: rgb(var(--card-bg));
    border: 1px solid rgb(var(--border));
    box-shadow: var(--card-shadow);
    overflow: hidden;
    overflow: clip;
    will-change: transform;
    transition: box-shadow .3s ease, border-color .3s ease;
    animation: card-enter .72s var(--spring-snappy, cubic-bezier(.22, 1, .36, 1)) backwards;
  }
  .ad-card:hover { border-color: rgb(var(--border-strong)); }
  @keyframes card-enter {
    from { opacity: 0; transform: translateY(26px) scale(.955); }
    to   { opacity: 1; transform: none; }
  }

  /* ── Specular border beam ── */
  .card-beam {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1.5px;
    pointer-events: none;
    overflow: hidden;
    z-index: 5;
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    opacity: .52;
    transition: opacity .3s ease;
  }
  .card-beam::before {
    content: "";
    position: absolute;
    inset: -45%;
    background: conic-gradient(
      from 0deg at 50% 50%,
      transparent 0deg,
      transparent 235deg,
      rgba(47, 75, 255, .85) 288deg,
      rgba(255, 228, 92, .95) 326deg,
      rgba(216, 27, 122, .65) 348deg,
      transparent 360deg
    );
    animation: beam-spin 8s linear infinite;
  }
  .ad-card:hover .card-beam { opacity: .92; }
  @keyframes beam-spin { to { transform: rotate(360deg); } }

  /* ── Cursor glare ── */
  .card-glare {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
    opacity: 0;
    transition: opacity .28s ease;
    background: radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), rgba(47, 75, 255, .09), transparent 56%);
  }
  :root[data-theme="dark"] .card-glare {
    background: radial-gradient(500px circle at var(--mx, 50%) var(--my, 50%), rgba(152, 172, 255, .16), transparent 55%);
  }
  .ad-card:hover .card-glare { opacity: 1; }

  /* ── Top chrome rail ── */
  .card-rail {
    position: relative;
    z-index: 2;
    min-width: 0;
    max-width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 22px;
    border-bottom: 1px solid rgb(var(--border));
    background: rgb(var(--card-soft) / .78);
    backdrop-filter: blur(10px);
    flex-wrap: wrap;
  }
  .rail-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .wordmark-btn {
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
  }

  /* ── Wordmark: Skill[Up] ── */
  .wordmark {
    display: inline-flex;
    align-items: baseline;
    gap: .12em;
    font-family: 'Unbounded', 'Golos Text', sans-serif;
    font-weight: 800;
    letter-spacing: -.04em;
    line-height: 1;
    font-size: 19px;
    color: rgb(var(--ink));
  }
  .wordmark-up {
    border-radius: .22em;
    background: var(--lemon, #FFE45C);
    color: var(--lemon-ink, #14152E);
    padding: .04em .22em .08em;
    display: inline-block;
    animation: badge-pop .72s .18s var(--spring-bouncy, cubic-bezier(.34, 1.56, .64, 1)) backwards;
  }
  @keyframes badge-pop {
    from { opacity: 0; transform: scale(.55) rotate(-14deg); }
    to   { opacity: 1; transform: none; }
  }

  /* ── Live badge ── */
  .live-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgb(var(--ok-bg, 214 245 232));
    color: rgb(var(--ok-fg, 11 92 65));
  }
  .live-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: currentColor;
    animation: pulse-ring 1.8s ease-in-out infinite;
  }
  @keyframes pulse-ring {
    0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(143, 227, 190, .55); }
    50%      { opacity: .65; transform: scale(1.22); box-shadow: 0 0 0 6px rgba(143, 227, 190, 0); }
  }

  /* ── Spring tab switcher ── */
  .facet-tabs {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 4px;
    border-radius: 13px;
    background: rgb(var(--card-bg));
    border: 1px solid rgb(var(--border));
    max-width: 100%;
    min-width: 0;
    scrollbar-width: none;
  }
  .facet-tabs::-webkit-scrollbar { display: none; }
  .facet-thumb {
    position: absolute;
    top: 4px;
    left: 4px;
    height: calc(100% - 8px);
    border-radius: 9px;
    background: rgb(var(--cobalt, 47 75 255));
    box-shadow: 0 6px 16px rgba(47, 75, 255, .32);
    transition: transform .40s var(--spring-glide, cubic-bezier(.22, 1, .36, 1)),
                width   .40s var(--spring-glide, cubic-bezier(.22, 1, .36, 1)),
                height  .25s ease;
    pointer-events: none;
    z-index: 0;
  }
  .facet-btn {
    position: relative;
    z-index: 1;
    border: 0;
    background: transparent;
    color: rgb(var(--muted));
    padding: 6px 12px;
    border-radius: 9px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: color .2s ease;
    white-space: nowrap;
  }
  .facet-btn:hover { color: rgb(var(--ink)); }
  .facet-btn[aria-selected="true"] { color: #ffffff; }

  /* ── Rail actions ── */
  .rail-actions {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .theme-toggle-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px;
    line-height: 0;
  }

  /* ── Buttons ── */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border-radius: 12px;
    border: 1px solid transparent;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    transition: transform .14s var(--spring-bouncy, cubic-bezier(.34, 1.56, .64, 1)),
                background .18s ease,
                box-shadow .18s ease,
                border-color .18s ease;
    -webkit-user-select: none;
    user-select: none;
  }
  .btn:active { transform: scale(.93); }
  .btn-primary {
    background: rgb(var(--cobalt, 47 75 255));
    color: #ffffff;
    border-color: rgba(47, 75, 255, 0);
  }
  .btn-primary:hover {
    background: rgb(var(--cobalt-hover, 32 54 214));
  }
  .btn-outline {
    background: transparent;
    color: rgb(var(--ink));
    border-color: rgb(var(--border));
  }
  .btn-outline:hover {
    border-color: rgb(var(--border-strong));
    background: rgb(var(--card-soft));
  }
  .btn-xs {
    padding: 5px 11px;
    font-size: 12px;
    border-radius: 9px;
  }
  .btn-sm {
    padding: 7px 14px;
    font-size: 13px;
  }
  .btn-lg {
    padding: 11px 22px;
    font-size: 15px;
  }
  .btn-lemon {
    background: var(--lemon, #FFE45C);
    color: var(--lemon-ink, #14152E);
    border-color: transparent;
  }

  /* ── Card stage ── */
  .card-stage {
    position: relative;
    z-index: 1;
    min-height: 480px;
    padding: 22px;
  }

  /* ── Marquee strip ── */
  .card-marquee {
    position: relative;
    z-index: 2;
    max-width: 100%;
    min-width: 0;
    border-top: 1px solid rgb(var(--border));
    background: #14152E;
    color: #F2F3FC;
    padding: 8.5px 0;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    mask-image: linear-gradient(90deg, transparent, black 4%, black 96%, transparent);
    -webkit-mask-image: linear-gradient(90deg, transparent, black 4%, black 96%, transparent);
  }
  :root[data-theme="dark"] .card-marquee {
    background: #0B0D1F;
  }
  .marquee-track {
    display: flex;
    width: max-content;
    gap: 26px;
    animation: marquee-scroll 26s linear infinite;
  }
  .card-marquee:hover .marquee-track {
    animation-play-state: paused;
  }
  .marquee-track span {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  .marquee-track b {
    color: var(--lemon, #FFE45C);
  }
  @keyframes marquee-scroll {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }

  /* ── Responsive breakpoints ── */
  @media (max-width: 920px) {
    .card-stage { min-height: 0; padding: 18px; }
  }

  @media (max-width: 600px) {
    .ad-card { border-radius: 22px; }
    .card-rail { padding: 10px 12px; gap: 9px; }
    .card-stage { min-height: 0; padding: 14px 12px; }
    .facet-tabs { width: 100%; justify-content: space-between; overflow-x: auto; }
    .facet-btn { flex: 1 0 auto; text-align: center; padding: 6px 8px; font-size: 11.5px; }
    .hide-xs { display: none !important; }
  }

  @media (max-width: 440px) {
    .card-rail { flex-direction: column; align-items: stretch; gap: 8px; }
    .rail-brand { justify-content: space-between; }
    .rail-actions { justify-content: flex-end; width: 100%; }
  }

  @media (max-width: 375px) {
    .hide-xs { display: none !important; }
    .wordmark { font-size: 17px; }
    .card-rail { padding: 8px 10px; }
    .facet-btn { padding: 5px 6px; font-size: 11px; }
  }

  /* ── Height-constrained screens (e.g. 1280x720) ── */
  @media (max-height: 750px) {
    .ad-shell { margin: 8px auto; }
    .card-rail { padding: 8px 16px; }
    .card-stage { min-height: 400px; padding: 14px 18px; }
  }

  /* ── Reduced motion ── */
  @media (prefers-reduced-motion: reduce) {
    .ad-shell::before { animation: none; }
    .live-dot { animation: none; }
    .wordmark-up { animation: none; }
    .card-beam::before { animation: none; }
    .ad-card { animation: none; }
    .marquee-track { animation: none; transform: none; }
    ::view-transition-new(root) { animation: none; }
  }
`;
