/**
 * SkillUp Cinema Presentation HUD & Playback Controller (Track A)
 * presentation_cinema/build/cinema_hud.js
 * 
 * Features:
 * 1. Bottom Cinematic Timeline Bar:
 *    - 5 Semantic Acts progress partition with neon glow
 *    - Scene counter (01/16) and current chapter/act title ticker
 *    - Interactive act jumping and tooltip inspection
 * 2. Showreel Autoplay Mode:
 *    - Paced cinema autoplay (8-12 seconds per slide with per-slide adaptation)
 *    - Circular SVG countdown ring and linear countdown indicator
 *    - Automatic pause on user interaction (hover, key, click)
 * 3. Interactive Hotkeys:
 *    - Left/Right arrows: Navigate slides / steps
 *    - Space: Toggle Showreel Autoplay (Play/Pause)
 *    - 'F': Fullscreen toggle
 *    - 'C': Interactive TCO Calculator modal / event
 *    - '?': Cyber-style Help HUD overlay
 *    - 'O': 16-slide Overview Grid lightbox
 *    - 'Home' / 'End': First / Last slide
 *    - 'Escape': Close active modal/drawer/grid
 * 4. Playwright instant-mode compatibility:
 *    - Zero animation delays, instant step reveal, global ready hooks
 */

(function () {
  'use strict';

  // --- SLIDE DATA & 5 SEMANTIC ACTS ---
  const ACTS = [
    {
      id: 1,
      num: '01',
      title: 'Обзор платформы и миссия',
      shortTitle: 'Обзор и миссия',
      range: [0, 3], // slides 1-4 (0-indexed 0..3)
      color: '#00F0FF', // Neon Cyan
      bgSoft: 'rgba(0, 240, 255, 0.12)',
      duration: 10
    },
    {
      id: 2,
      num: '02',
      title: 'Путь студента и личный кабинет',
      shortTitle: 'Путь студента',
      range: [4, 6], // slides 5-7 (0-indexed 4..6)
      color: '#00FFA3', // Neon Emerald
      bgSoft: 'rgba(0, 255, 163, 0.12)',
      duration: 10
    },
    {
      id: 3,
      num: '03',
      title: 'Интерактивные технологии & WebRTC',
      shortTitle: 'Технологии & WebRTC',
      range: [7, 9], // slides 8-10 (0-indexed 7..9)
      color: '#FF007A', // Neon Pink
      bgSoft: 'rgba(255, 0, 122, 0.12)',
      duration: 11
    },
    {
      id: 4,
      num: '04',
      title: 'Надёжность, безопасность и 152-ФЗ',
      shortTitle: 'Безопасность 152-ФЗ',
      range: [10, 12], // slides 11-13 (0-indexed 10..12)
      color: '#9D4EDD', // Neon Violet
      bgSoft: 'rgba(157, 78, 221, 0.12)',
      duration: 11
    },
    {
      id: 5,
      num: '05',
      title: 'Окупаемость TCO и развитие',
      shortTitle: 'Экономика & Рост',
      range: [13, 15], // slides 14-16 (0-indexed 13..15)
      color: '#FFB703', // Neon Amber / Gold
      bgSoft: 'rgba(255, 183, 3, 0.12)',
      duration: 11
    }
  ];

  const SLIDES_INFO = [
    { num: 1, act: 1, title: 'SkillUp LMS · Защищённая платформа онлайн-образования', duration: 8, dark: true },
    { num: 2, act: 1, title: 'Структура презентации · Пять ключевых блоков SkillUp', duration: 9, dark: false },
    { num: 3, act: 1, title: 'Миссия и ценностное предложение платформы', duration: 10, dark: false },
    { num: 4, act: 1, title: '4-слойная архитектура и технологический стек', duration: 12, dark: false },
    { num: 5, act: 2, title: 'Сквозной путь студента: от каталога до практики', duration: 10, dark: false },
    { num: 6, act: 2, title: 'Личный кабинет студента, расписание и геймификация XP', duration: 10, dark: false },
    { num: 7, act: 2, title: 'Верифицируемые PDF-сертификаты с криптографическим QR', duration: 9, dark: false },
    { num: 8, act: 3, title: 'WebRTC P2P/SFU: живые интерактивные вебинары', duration: 12, dark: true },
    { num: 9, act: 3, title: 'Интерактивный чат, антифлуд и пульс аудитории', duration: 10, dark: false },
    { num: 10, act: 3, title: 'QuizEngine · 4 типа тестирования и тренажёр знаний', duration: 10, dark: false },
    { num: 11, act: 4, title: 'Безопасность данных: 152-ФЗ, JWT HS256 и 2FA TOTP', duration: 12, dark: true },
    { num: 12, act: 4, title: 'Защита контента: HLS AES-128 шифрование и FileStorage', duration: 11, dark: false },
    { num: 13, act: 4, title: 'Стандарты качества, тесты PHPUnit и соответствие OWASP', duration: 11, dark: false },
    { num: 14, act: 5, title: 'Финансовая модель TCO: SaaS vs SkillUp On-Premise', duration: 12, dark: false },
    { num: 15, act: 5, title: 'Дорожная карта развития платформы (12–18 месяцев)', duration: 11, dark: false },
    { num: 16, act: 5, title: 'Итоги и готовность к внедрению · Платформа под ключ', duration: 10, dark: true }
  ];

  // Helper: Find Act by slide index (0..15)
  function getActBySlideIndex(idx) {
    for (const act of ACTS) {
      if (idx >= act.range[0] && idx <= act.range[1]) return act;
    }
    return ACTS[0];
  }

  // --- INSTANT MODE DETECTION ---
  const urlParams = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const isInstant = (
    urlParams.has('instant') ||
    urlParams.has('export') ||
    urlParams.has('print') ||
    (typeof window !== 'undefined' && (window.__INSTANT_MODE__ === true || window.CINEMA_INSTANT_MODE === true)) ||
    (typeof document !== 'undefined' && (document.body?.classList.contains('instant-mode') || document.documentElement?.classList.contains('instant-mode')))
  );

  // --- EMBEDDED CINEMA HUD STYLES ---
  const HUD_CSS = `
    /* Cinema HUD Root Variables */
    :root {
      --hud-bg: rgba(11, 15, 25, 0.88);
      --hud-bg-hover: rgba(18, 24, 40, 0.95);
      --hud-border: rgba(255, 255, 255, 0.12);
      --hud-border-glow: rgba(0, 240, 255, 0.4);
      --hud-text: #F8FAFC;
      --hud-text-muted: #94A3B8;
      --hud-neon-cyan: #00F0FF;
      --hud-neon-pink: #FF007A;
      --hud-neon-green: #00FFA3;
      --hud-neon-amber: #FFB703;
      --hud-font: 'Unbounded', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* Instant Mode Overrides */
    body.instant-mode *,
    html.instant-mode * {
      transition-duration: 0.001ms !important;
      animation-duration: 0.001ms !important;
      animation-iteration-count: 1 !important;
    }

    /* Cinema HUD Dock Container */
    #cinema-hud-root {
      position: fixed;
      bottom: 0;
      left: 0;
      width: 100%;
      z-index: 10000;
      pointer-events: none;
      font-family: var(--hud-font);
      display: flex;
      flex-direction: column;
      user-select: none;
      -webkit-font-smoothing: antialiased;
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
    }

    /* 5-Act Neon Timeline Bar at the top of HUD */
    .cinema-timeline-bar {
      position: relative;
      width: 100%;
      height: 6px;
      background: rgba(15, 23, 42, 0.9);
      display: flex;
      gap: 3px;
      padding: 0;
      margin: 0;
      pointer-events: auto;
      cursor: pointer;
      box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.5);
    }

    .cinema-act-track {
      position: relative;
      height: 100%;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
      transition: background 0.2s ease, transform 0.2s ease;
      flex: 1;
    }

    .cinema-act-track:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    .cinema-act-fill {
      height: 100%;
      width: 0%;
      transition: width 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 0 10px currentColor;
    }

    /* Floating Act Tooltip on Timeline hover */
    .cinema-timeline-tooltip {
      position: absolute;
      bottom: 12px;
      transform: translateX(-50%);
      background: rgba(11, 15, 25, 0.95);
      border: 1px solid var(--hud-border);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 11px;
      color: #FFF;
      pointer-events: none;
      white-space: nowrap;
      opacity: 0;
      transition: opacity 0.15s ease, transform 0.15s ease;
      z-index: 10010;
      box-shadow: 0 4px 14px rgba(0,0,0,0.6);
    }
    .cinema-timeline-tooltip.visible {
      opacity: 1;
    }

    /* Main HUD Dock Bar */
    .cinema-hud-dock {
      height: 52px;
      background: var(--hud-bg);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      border-top: 1px solid var(--hud-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      pointer-events: auto;
      box-shadow: 0 -12px 32px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }

    /* Left: Act & Scene Metadata */
    .cinema-hud-left {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 280px;
      flex: 1;
    }

    .cinema-act-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      background: rgba(0, 240, 255, 0.1);
      color: var(--hud-neon-cyan);
      border: 1px solid rgba(0, 240, 255, 0.3);
      transition: all 0.3s ease;
      box-shadow: 0 0 12px rgba(0, 240, 255, 0.15);
    }

    .cinema-act-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      box-shadow: 0 0 8px currentColor;
    }

    .cinema-scene-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow: hidden;
      max-width: 520px;
    }

    .cinema-scene-title {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--hud-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: color 0.3s ease;
    }

    .cinema-scene-sub {
      font-size: 10px;
      font-weight: 500;
      color: var(--hud-text-muted);
      letter-spacing: 0.02em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Center: 5 Acts Mini Quick-Jump Pills */
    .cinema-hud-center {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 0 0 auto;
    }

    .cinema-act-pill {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 10.5px;
      font-weight: 600;
      color: var(--hud-text-muted);
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .cinema-act-pill:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #FFF;
      border-color: rgba(255, 255, 255, 0.25);
      transform: translateY(-1px);
    }

    .cinema-act-pill.active {
      background: rgba(255, 255, 255, 0.15);
      color: #FFF;
      border-color: currentColor;
      box-shadow: 0 0 10px currentColor;
    }

    /* Right: Controls & Showreel Autoplay */
    .cinema-hud-right {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      min-width: 280px;
      flex: 1;
    }

    /* Scene Counter 01 / 16 */
    .cinema-counter {
      display: flex;
      align-items: baseline;
      gap: 4px;
      font-family: var(--hud-font);
      padding: 3px 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      font-variant-numeric: tabular-nums;
    }

    .cinema-counter-cur {
      font-size: 14px;
      font-weight: 800;
      color: #FFF;
      letter-spacing: 0.04em;
    }

    .cinema-counter-sep {
      font-size: 11px;
      color: var(--hud-text-muted);
    }

    .cinema-counter-total {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--hud-text-muted);
    }

    /* Showreel Autoplay Button with Circular Progress Ring */
    .cinema-autoplay-btn {
      position: relative;
      display: flex;
      align-items: center;
      gap: 7px;
      background: rgba(0, 240, 255, 0.08);
      border: 1px solid rgba(0, 240, 255, 0.25);
      color: var(--hud-neon-cyan);
      border-radius: 20px;
      padding: 5px 12px 5px 8px;
      cursor: pointer;
      font-family: var(--hud-font);
      font-size: 11px;
      font-weight: 700;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .cinema-autoplay-btn:hover {
      background: rgba(0, 240, 255, 0.18);
      border-color: var(--hud-neon-cyan);
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.3);
      transform: translateY(-1px);
    }

    .cinema-autoplay-btn.playing {
      background: rgba(0, 255, 163, 0.12);
      border-color: var(--hud-neon-green);
      color: var(--hud-neon-green);
      box-shadow: 0 0 14px rgba(0, 255, 163, 0.25);
    }

    .cinema-timer-ring-wrap {
      position: relative;
      width: 22px;
      height: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .cinema-timer-svg {
      width: 22px;
      height: 22px;
      transform: rotate(-90deg);
    }

    .cinema-timer-bg-circle {
      fill: none;
      stroke: rgba(255, 255, 255, 0.15);
      stroke-width: 2.5;
    }

    .cinema-timer-progress-circle {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-dasharray: 63;
      stroke-dashoffset: 63;
      transition: stroke-dashoffset 0.1s linear;
    }

    .cinema-play-icon {
      position: absolute;
      width: 10px;
      height: 10px;
      fill: currentColor;
    }

    .cinema-autoplay-label {
      font-size: 10.5px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    /* Icon Action Buttons */
    .cinema-btn-group {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .cinema-icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--hud-text);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative;
    }

    .cinema-icon-btn:hover {
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.3);
      color: #FFF;
      transform: translateY(-1px);
    }

    .cinema-icon-btn:active {
      transform: translateY(0);
    }

    .cinema-icon-btn svg {
      width: 15px;
      height: 15px;
      fill: currentColor;
    }

    /* Hotkey Badge on Hover */
    .cinema-icon-btn[data-hotkey]::after {
      content: attr(data-hotkey);
      position: absolute;
      top: -24px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 9px;
      font-weight: 700;
      color: #FFF;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;
      white-space: nowrap;
    }

    .cinema-icon-btn:hover[data-hotkey]::after {
      opacity: 1;
    }

    /* Toast Notification HUD */
    .cinema-toast-container {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 10050;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
      font-family: var(--hud-font);
    }

    .cinema-toast {
      background: rgba(11, 15, 25, 0.92);
      backdrop-filter: blur(16px);
      border: 1px solid var(--hud-border);
      border-left: 4px solid var(--hud-neon-cyan);
      border-radius: 8px;
      padding: 10px 16px;
      color: #FFF;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
      transform: translateX(40px);
      opacity: 0;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .cinema-toast.show {
      transform: translateX(0);
      opacity: 1;
    }

    /* --- OVERVIEW GRID MODAL ('O') --- */
    .cinema-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(5, 8, 16, 0.88);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      z-index: 10020;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .cinema-modal-overlay.open {
      opacity: 1;
      pointer-events: auto;
    }

    .cinema-modal-box {
      width: 100%;
      max-width: 1140px;
      max-height: 88vh;
      background: rgba(15, 23, 42, 0.95);
      border: 1px solid var(--hud-border);
      border-radius: 16px;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(0, 240, 255, 0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform: scale(0.96);
      transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .cinema-modal-overlay.open .cinema-modal-box {
      transform: scale(1);
    }

    .cinema-modal-header {
      padding: 18px 24px;
      border-bottom: 1px solid var(--hud-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(11, 15, 25, 0.7);
    }

    .cinema-modal-title {
      font-size: 15px;
      font-weight: 700;
      color: #FFF;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .cinema-modal-close-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 8px;
      color: #FFF;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 16px;
      transition: all 0.2s ease;
    }

    .cinema-modal-close-btn:hover {
      background: rgba(255, 0, 122, 0.25);
      border-color: var(--hud-neon-pink);
    }

    .cinema-grid-content {
      padding: 24px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    .cinema-grid-card {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 10px;
      padding: 14px;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      display: flex;
      flex-direction: column;
      gap: 8px;
      position: relative;
    }

    .cinema-grid-card:hover {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(0, 240, 255, 0.5);
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
    }

    .cinema-grid-card.active {
      border-color: var(--hud-neon-cyan);
      background: rgba(0, 240, 255, 0.08);
      box-shadow: 0 0 16px rgba(0, 240, 255, 0.25);
    }

    .cinema-grid-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .cinema-grid-card-num {
      font-size: 11px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.1);
      color: #FFF;
    }

    .cinema-grid-card-act {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .cinema-grid-card-title {
      font-size: 11.5px;
      font-weight: 600;
      color: #E2E8F0;
      line-height: 1.35;
      flex: 1;
    }

    /* --- TCO CALCULATOR MODAL ('C') --- */
    .cinema-tco-modal .cinema-modal-box {
      max-width: 820px;
    }

    .cinema-tco-body {
      padding: 24px;
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 24px;
    }

    .cinema-tco-sliders {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .cinema-slider-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .cinema-slider-header {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: var(--hud-text);
      font-weight: 600;
    }

    .cinema-slider-val {
      color: var(--hud-neon-cyan);
      font-weight: 800;
    }

    .cinema-slider-input {
      width: 100%;
      height: 6px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.15);
      outline: none;
      -webkit-appearance: none;
      cursor: pointer;
    }

    .cinema-slider-input::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--hud-neon-cyan);
      cursor: pointer;
      box-shadow: 0 0 10px var(--hud-neon-cyan);
    }

    .cinema-tco-results {
      background: rgba(11, 15, 25, 0.8);
      border: 1px solid var(--hud-border);
      border-radius: 12px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      justify-content: center;
    }

    .cinema-res-card {
      border-left: 3px solid var(--hud-neon-green);
      padding-left: 12px;
    }

    .cinema-res-label {
      font-size: 10.5px;
      color: var(--hud-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .cinema-res-val {
      font-size: 20px;
      font-weight: 800;
      color: #FFF;
      margin-top: 2px;
    }

    .cinema-jump-tco-btn {
      margin-top: 10px;
      background: linear-gradient(135deg, #2F4BFF, #00F0FF);
      color: #FFF;
      border: none;
      border-radius: 8px;
      padding: 10px 16px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      text-align: center;
    }

    .cinema-jump-tco-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(0, 240, 255, 0.35);
    }

    /* --- HELP MODAL ('?') --- */
    .cinema-help-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      padding: 24px;
    }

    .cinema-help-item {
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 10px 14px;
    }

    .cinema-kbd {
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.25);
      border-radius: 5px;
      padding: 3px 8px;
      font-family: monospace;
      font-size: 11px;
      font-weight: 800;
      color: var(--hud-neon-cyan);
      box-shadow: 0 2px 0 rgba(0,0,0,0.5);
    }

    .cinema-help-desc {
      font-size: 12px;
      color: #E2E8F0;
      font-weight: 500;
    }

    /* Responsive */
    @media (max-width: 900px) {
      .cinema-hud-center { display: none; }
      .cinema-grid-content { grid-template-columns: repeat(2, 1fr); }
      .cinema-tco-body { grid-template-columns: 1fr; }
    }
  `;

  // --- CONTROLLER CLASS ---
  class CinemaHUDController {
    constructor() {
      this.total = SLIDES_INFO.length; // 16
      this.current = 0;
      this.isInstantMode = isInstant;
      this.isAutoplay = false;
      this.autoplayTimer = null;
      this.autoplayAnimFrame = null;
      this.autoplayStartTime = 0;
      this.autoplayDuration = 10000;
      this.lastUserInteraction = Date.now();
      this.interactionPauseDuration = 4000; // pause 4s on user interaction
      this.isInteracting = false;
      
      // Cache references
      this.slides = [];
      this.dom = {};

      this.init();
    }

    init() {
      // Inject CSS
      this.injectStyles();

      // Discover Slides in DOM
      this.discoverSlides();

      // Create HUD DOM structure
      this.createHUD();

      // Create Modals (Grid, TCO, Help)
      this.createModals();

      // Create Toast Container
      this.createToasts();

      // Setup Keyboard & Pointer Events
      this.bindEvents();

      // Register into window.Cinema
      this.exportGlobalAPI();

      // Apply initial slide state
      this.updateHUD(this.current, true);

      // Instant mode configuration
      if (this.isInstantMode) {
        document.body?.classList.add('instant-mode');
        document.documentElement?.classList.add('instant-mode');
        this.revealAllSteps(this.current);
      } else {
        this.animateSteps(this.current);
      }

      // Mark ready for Playwright & automation
      window.__CINEMA_READY__ = true;
    }

    injectStyles() {
      if (document.getElementById('cinema-hud-styles')) return;
      const styleEl = document.createElement('style');
      styleEl.id = 'cinema-hud-styles';
      styleEl.textContent = HUD_CSS;
      document.head.appendChild(styleEl);
    }

    discoverSlides() {
      const found = document.querySelectorAll('section.slide, .slide[data-slide], .slide');
      if (found.length > 0) {
        this.slides = Array.from(found);
        this.total = this.slides.length;
        // Find if any is marked active
        const activeIdx = this.slides.findIndex(s => s.classList.contains('active'));
        if (activeIdx >= 0) this.current = activeIdx;
      }
    }

    createHUD() {
      if (document.getElementById('cinema-hud-root')) return;

      const root = document.createElement('div');
      root.id = 'cinema-hud-root';
      root.className = 'hud-bar';

      // 1. Neon Timeline Bar with 5 Act Segments
      const timeline = document.createElement('div');
      timeline.className = 'cinema-timeline-bar';
      timeline.id = 'cinema-timeline-bar';

      // Floating tooltip
      const tooltip = document.createElement('div');
      tooltip.className = 'cinema-timeline-tooltip';
      tooltip.id = 'cinema-timeline-tooltip';
      timeline.appendChild(tooltip);

      // Create 5 Act Segment Tracks
      ACTS.forEach((act, idx) => {
        const track = document.createElement('div');
        track.className = 'cinema-act-track';
        track.dataset.actIdx = idx;
        track.dataset.actTitle = act.title;
        track.style.setProperty('--act-col', act.color);

        const fill = document.createElement('div');
        fill.className = 'cinema-act-fill';
        fill.id = `cinema-act-fill-${idx}`;
        fill.style.backgroundColor = act.color;
        fill.style.color = act.color;

        track.appendChild(fill);

        // Hover tooltip
        track.addEventListener('mousemove', (e) => {
          const rect = timeline.getBoundingClientRect();
          const x = e.clientX - rect.left;
          tooltip.style.left = `${x}px`;
          tooltip.textContent = `Акт ${act.num}: ${act.title} (Слайды ${act.range[0] + 1}–${act.range[1] + 1})`;
          tooltip.classList.add('visible');
        });

        track.addEventListener('mouseleave', () => {
          tooltip.classList.remove('visible');
        });

        // Click to jump to act start
        track.addEventListener('click', (e) => {
          e.stopPropagation();
          this.go(act.range[0]);
        });

        timeline.appendChild(track);
      });

      root.appendChild(timeline);

      // 2. Main HUD Dock Bar
      const dock = document.createElement('div');
      dock.id = 'hud';
      dock.className = 'cinema-hud-dock hud-bar';

      // Left Metadata
      const left = document.createElement('div');
      left.className = 'cinema-hud-left';
      left.innerHTML = `
        <div class="cinema-act-badge" id="hud-act-badge">
          <span class="cinema-act-dot"></span>
          <span id="hud-act-name">АКТ 01</span>
        </div>
        <div class="cinema-scene-title-wrap">
          <div class="cinema-scene-title" id="hud-scene-title">SkillUp LMS</div>
          <div class="cinema-scene-sub" id="hud-scene-sub">Обзор платформы и миссия</div>
        </div>
      `;
      dock.appendChild(left);

      // Center Act Navigation Pills
      const center = document.createElement('div');
      center.className = 'cinema-hud-center';
      ACTS.forEach((act, idx) => {
        const pill = document.createElement('button');
        pill.className = `cinema-act-pill ${idx === 0 ? 'active' : ''}`;
        pill.id = `cinema-act-pill-${idx}`;
        pill.innerHTML = `<span>${act.num}</span><span>${act.shortTitle}</span>`;
        pill.addEventListener('click', () => this.go(act.range[0]));
        center.appendChild(pill);
      });
      dock.appendChild(center);

      // Right Controls & Autoplay
      const right = document.createElement('div');
      right.className = 'cinema-hud-right';
      right.innerHTML = `
        <!-- Autoplay Button with Countdown Ring -->
        <button class="cinema-autoplay-btn" id="hud-btn-autoplay" title="Showreel Autoplay (Space)">
          <div class="cinema-timer-ring-wrap">
            <svg class="cinema-timer-svg" viewBox="0 0 24 24">
              <circle class="cinema-timer-bg-circle" cx="12" cy="12" r="10"></circle>
              <circle class="cinema-timer-progress-circle" id="hud-timer-circle" cx="12" cy="12" r="10"></circle>
            </svg>
            <svg class="cinema-play-icon" id="hud-play-icon" viewBox="0 0 24 24">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </div>
          <span class="cinema-autoplay-label" id="hud-autoplay-status">PLAY</span>
        </button>

        <!-- Slide Counter 01 / 16 -->
        <div class="cinema-counter">
          <span class="cinema-counter-cur" id="hud-counter-cur">01</span>
          <span class="cinema-counter-sep">/</span>
          <span class="cinema-counter-total" id="hud-counter-total">16</span>
        </div>

        <!-- Action Buttons -->
        <div class="cinema-btn-group">
          <button class="cinema-icon-btn" id="hud-btn-prev" title="Предыдущий слайд (←)" data-hotkey="←">
            <svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
          </button>
          <button class="cinema-icon-btn" id="hud-btn-next" title="Следующий слайд (→)" data-hotkey="→">
            <svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
          </button>
          <button class="cinema-icon-btn" id="hud-btn-grid" title="Сетка всех 16 сцен (O)" data-hotkey="O">
            <svg viewBox="0 0 24 24"><path d="M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z"/></svg>
          </button>
          <button class="cinema-icon-btn" id="hud-btn-tco" title="Калькулятор TCO (C)" data-hotkey="C">
            <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm6 12H6v-1c0-2 4-3.1 6-3.1s6 1.1 6 3.1v1z"/></svg>
          </button>
          <button class="cinema-icon-btn" id="hud-btn-help" title="Справка по клавишам (?)" data-hotkey="?">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16h-2v-2h2v2zm1.07-7.75l-.9.92C12.45 11.9 12 12.5 12 14h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg>
          </button>
          <button class="cinema-icon-btn" id="hud-btn-full" title="Полноэкранный режим (F)" data-hotkey="F">
            <svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
          </button>
        </div>
      `;
      dock.appendChild(right);
      root.appendChild(dock);

      document.body.appendChild(root);
      this.dom.root = root;
    }

    createModals() {
      // 1. Overview Grid Modal
      const gridModal = document.createElement('div');
      gridModal.className = 'cinema-modal-overlay';
      gridModal.id = 'cinema-grid-modal';
      gridModal.innerHTML = `
        <div class="cinema-modal-box">
          <div class="cinema-modal-header">
            <div class="cinema-modal-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#00F0FF"><path d="M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z"/></svg>
              <span>Сетка сцен презентации (16 слайдов)</span>
            </div>
            <button class="cinema-modal-close-btn" id="cinema-close-grid">✕</button>
          </div>
          <div class="cinema-grid-content" id="cinema-grid-cards"></div>
        </div>
      `;
      document.body.appendChild(gridModal);
      this.dom.gridModal = gridModal;

      // Populate Grid Cards
      const gridContainer = gridModal.querySelector('#cinema-grid-cards');
      SLIDES_INFO.forEach((info, idx) => {
        const act = getActBySlideIndex(idx);
        const card = document.createElement('div');
        card.className = `cinema-grid-card ${idx === this.current ? 'active' : ''}`;
        card.id = `cinema-grid-thumb-${idx}`;
        card.innerHTML = `
          <div class="cinema-grid-card-top">
            <span class="cinema-grid-card-num">${String(info.num).padStart(2, '0')}</span>
            <span class="cinema-grid-card-act" style="color: ${act.color}">АКТ ${act.num}</span>
          </div>
          <div class="cinema-grid-card-title">${info.title}</div>
        `;
        card.addEventListener('click', () => {
          this.go(idx);
          this.toggleGrid(false);
        });
        gridContainer.appendChild(card);
      });

      gridModal.querySelector('#cinema-close-grid').addEventListener('click', () => this.toggleGrid(false));
      gridModal.addEventListener('click', (e) => {
        if (e.target === gridModal) this.toggleGrid(false);
      });

      // 2. Interactive TCO Calculator Modal
      const tcoModal = document.createElement('div');
      tcoModal.className = 'cinema-modal-overlay cinema-tco-modal tco-modal';
      tcoModal.id = 'tcoModal';
      tcoModal.innerHTML = `
        <div class="cinema-modal-box">
          <div class="cinema-modal-header">
            <div class="cinema-modal-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#00FFA3"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm6 12H6v-1c0-2 4-3.1 6-3.1s6 1.1 6 3.1v1z"/></svg>
              <span>Интерактивный TCO & Финплан: SaaS vs SkillUp</span>
            </div>
            <button class="cinema-modal-close-btn" id="cinema-close-tco">✕</button>
          </div>
          <div class="cinema-tco-body">
            <div class="cinema-tco-sliders">
              <div class="cinema-slider-group">
                <div class="cinema-slider-header">
                  <span>Активные студенты:</span>
                  <span class="cinema-slider-val" id="tco-val-students">1 200</span>
                </div>
                <input type="range" class="cinema-slider-input" id="tco-slider-students" min="200" max="5000" step="50" value="1200">
              </div>

              <div class="cinema-slider-group">
                <div class="cinema-slider-header">
                  <span>Тариф SaaS на студента / мес:</span>
                  <span class="cinema-slider-val" id="tco-val-price">850 ₽</span>
                </div>
                <input type="range" class="cinema-slider-input" id="tco-slider-price" min="300" max="2500" step="50" value="850">
              </div>

              <div class="cinema-slider-group">
                <div class="cinema-slider-header">
                  <span>CAPEX внедрения SkillUp:</span>
                  <span class="cinema-slider-val" id="tco-val-capex">1.2 млн ₽</span>
                </div>
                <input type="range" class="cinema-slider-input" id="tco-slider-capex" min="400000" max="3000000" step="100000" value="1200000">
              </div>
            </div>

            <div class="cinema-tco-results">
              <div class="cinema-res-card">
                <div class="cinema-res-label">Годовая экономия к SaaS</div>
                <div class="cinema-res-val" id="tco-res-savings" style="color: #00FFA3">11.7 млн ₽</div>
              </div>
              <div class="cinema-res-card" style="border-left-color: #00F0FF">
                <div class="cinema-res-label">Срок окупаемости CAPEX</div>
                <div class="cinema-res-val" id="tco-res-payback" style="color: #00F0FF">1.4 мес</div>
              </div>
              <div class="cinema-res-card" style="border-left-color: #FFB703">
                <div class="cinema-res-label">ROI за 24 месяца</div>
                <div class="cinema-res-val" id="tco-res-roi" style="color: #FFB703">1 850%</div>
              </div>
              <button class="cinema-jump-tco-btn" id="cinema-jump-slide14">
                Перейти к слайду 14 (Экономика & TCO) →
              </button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(tcoModal);
      this.dom.tcoModal = tcoModal;

      // Bind TCO Sliders
      const sStudents = tcoModal.querySelector('#tco-slider-students');
      const sPrice = tcoModal.querySelector('#tco-slider-price');
      const sCapex = tcoModal.querySelector('#tco-slider-capex');

      const updateTco = () => {
        const students = parseInt(sStudents.value, 10);
        const price = parseInt(sPrice.value, 10);
        const capex = parseInt(sCapex.value, 10);

        tcoModal.querySelector('#tco-val-students').textContent = students.toLocaleString('ru-RU');
        tcoModal.querySelector('#tco-val-price').textContent = `${price.toLocaleString('ru-RU')} ₽`;
        tcoModal.querySelector('#tco-val-capex').textContent = `${(capex / 1e6).toFixed(1)} млн ₽`;

        const saasAnnual = students * price * 12;
        const skillupAnnualServer = 480000; // 40k/mo
        const savingsAnnual = Math.max(0, saasAnnual - skillupAnnualServer);
        const monthlySavings = savingsAnnual / 12;
        const paybackMonths = monthlySavings > 0 ? (capex / monthlySavings).toFixed(1) : '∞';
        const roi2Y = capex > 0 ? Math.round(((savingsAnnual * 2 - capex) / capex) * 100) : 0;

        tcoModal.querySelector('#tco-res-savings').textContent = `${(savingsAnnual / 1e6).toFixed(1)} млн ₽ / год`;
        tcoModal.querySelector('#tco-res-payback').textContent = `${paybackMonths} мес`;
        tcoModal.querySelector('#tco-res-roi').textContent = `${roi2Y}%`;
      };

      sStudents.addEventListener('input', updateTco);
      sPrice.addEventListener('input', updateTco);
      sCapex.addEventListener('input', updateTco);
      updateTco();

      tcoModal.querySelector('#cinema-close-tco').addEventListener('click', () => this.toggleTco(false));
      tcoModal.querySelector('#cinema-jump-slide14').addEventListener('click', () => {
        this.go(13); // slide 14 is index 13
        this.toggleTco(false);
      });
      tcoModal.addEventListener('click', (e) => {
        if (e.target === tcoModal) this.toggleTco(false);
      });

      // 3. Help Modal
      const helpModal = document.createElement('div');
      helpModal.className = 'cinema-modal-overlay';
      helpModal.id = 'cinema-help-modal';
      helpModal.innerHTML = `
        <div class="cinema-modal-box" style="max-width: 680px">
          <div class="cinema-modal-header">
            <div class="cinema-modal-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#00F0FF"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16h-2v-2h2v2zm1.07-7.75l-.9.92C12.45 11.9 12 12.5 12 14h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg>
              <span>Горячие клавиши управления Cinema Track A</span>
            </div>
            <button class="cinema-modal-close-btn" id="cinema-close-help">✕</button>
          </div>
          <div class="cinema-help-grid">
            <div class="cinema-help-item">
              <span class="cinema-kbd">Space</span>
              <span class="cinema-help-desc">Запуск / Пауза Showreel Autoplay</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">← / →</span>
              <span class="cinema-help-desc">Предыдущий / Следующий слайд</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">F</span>
              <span class="cinema-help-desc">Полноэкранный режим (Fullscreen)</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">O</span>
              <span class="cinema-help-desc">Сетка всех 16 сцен (Overview Grid)</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">C</span>
              <span class="cinema-help-desc">Интерактивный калькулятор TCO</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">? / H</span>
              <span class="cinema-help-desc">Открыть данную справку</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">Home / End</span>
              <span class="cinema-help-desc">Первый / Последний слайд</span>
            </div>
            <div class="cinema-help-item">
              <span class="cinema-kbd">Esc</span>
              <span class="cinema-help-desc">Закрыть активное модальное окно</span>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(helpModal);
      this.dom.helpModal = helpModal;

      helpModal.querySelector('#cinema-close-help').addEventListener('click', () => this.toggleHelp(false));
      helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) this.toggleHelp(false);
      });
    }

    createToasts() {
      let toastBox = document.getElementById('cinema-toast-container');
      if (!toastBox) {
        toastBox = document.createElement('div');
        toastBox.className = 'cinema-toast-container';
        toastBox.id = 'cinema-toast-container';
        document.body.appendChild(toastBox);
      }
      this.dom.toastBox = toastBox;
    }

    showToast(msg, duration = 2500) {
      if (this.isInstantMode) return;
      const toast = document.createElement('div');
      toast.className = 'cinema-toast';
      toast.textContent = msg;
      this.dom.toastBox.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('show'));
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 350);
      }, duration);
    }

    // --- EVENT BINDING ---
    bindEvents() {
      // Buttons in Dock
      document.getElementById('hud-btn-prev')?.addEventListener('click', () => this.prev());
      document.getElementById('hud-btn-next')?.addEventListener('click', () => this.next());
      document.getElementById('hud-btn-autoplay')?.addEventListener('click', () => this.toggleAutoplay());
      document.getElementById('hud-btn-grid')?.addEventListener('click', () => this.toggleGrid());
      document.getElementById('hud-btn-tco')?.addEventListener('click', () => this.toggleTco());
      document.getElementById('hud-btn-help')?.addEventListener('click', () => this.toggleHelp());
      document.getElementById('hud-btn-full')?.addEventListener('click', () => this.toggleFullscreen());

      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        // Ignore if typing in an input
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

        switch (e.key) {
          case 'ArrowRight':
          case 'PageDown':
            e.preventDefault();
            this.handleUserInteraction();
            this.next();
            break;
          case 'ArrowLeft':
          case 'PageUp':
            e.preventDefault();
            this.handleUserInteraction();
            this.prev();
            break;
          case ' ':
            e.preventDefault();
            this.toggleAutoplay();
            break;
          case 'f':
          case 'F':
          case 'а':
          case 'А':
            e.preventDefault();
            this.toggleFullscreen();
            break;
          case 'o':
          case 'O':
          case 'щ':
          case 'Щ':
            e.preventDefault();
            this.toggleGrid();
            break;
          case 'c':
          case 'C':
          case 'с':
          case 'С':
            e.preventDefault();
            this.toggleTco();
            break;
          case '?':
          case 'h':
          case 'H':
          case 'р':
          case 'Р':
            e.preventDefault();
            this.toggleHelp();
            break;
          case 'n':
          case 'N':
          case 'т':
          case 'Т':
            e.preventDefault();
            this.toggleNotes();
            break;
          case 'p':
          case 'P':
          case 'з':
          case 'З':
            e.preventDefault();
            window.print();
            break;
          case 'Home':
            e.preventDefault();
            this.go(0);
            break;
          case 'End':
            e.preventDefault();
            this.go(this.total - 1);
            break;
          case 'Escape':
            this.closeAllModals();
            break;
        }
      });

      // Pointer interaction pause for autoplay
      window.addEventListener('pointermove', () => this.handleUserInteraction(), { passive: true });
      window.addEventListener('click', () => this.handleUserInteraction(), { passive: true });

      // Listen for external slide changes
      window.addEventListener('cinema:slidechange', (e) => {
        if (e.detail && typeof e.detail.to === 'number' && e.detail.to !== this.current) {
          this.updateHUD(e.detail.to, e.detail.instant);
        }
      });
    }

    handleUserInteraction() {
      this.lastUserInteraction = Date.now();
      if (this.isAutoplay && !this.isInteracting) {
        this.isInteracting = true;
        // Temporary pause reset for autoplay
        this.resetAutoplayProgress();
      }
    }

    // --- NAVIGATION API ---
    go(idx, instant = false) {
      if (idx < 0) idx = 0;
      if (idx >= this.total) idx = this.total - 1;

      const from = this.current;
      const to = idx;
      const wasInstant = instant || this.isInstantMode;

      // Dispatch before-slidechange event (for FLIP engine measurements)
      window.dispatchEvent(new CustomEvent('cinema:before-slidechange', {
        detail: { from, to, instant: wasInstant }
      }));

      // Update Slides in DOM if present
      if (this.slides.length > 0) {
        const prevSlide = this.slides[from];
        const nextSlide = this.slides[to];

        if (prevSlide && prevSlide !== nextSlide) {
          prevSlide.classList.remove('active');
        }

        if (nextSlide) {
          nextSlide.classList.add('active');
          if (wasInstant) {
            this.revealAllSteps(to);
          } else {
            this.animateSteps(to);
          }
        }
      }

      this.current = to;
      this.updateHUD(to, wasInstant);

      // Dispatch Cinema contract event
      window.dispatchEvent(new CustomEvent('cinema:slidechange', {
        detail: { from, to, instant: wasInstant }
      }));

      // Reset autoplay timer for new slide
      if (this.isAutoplay) {
        this.startAutoplayTimer();
      }
    }

    next() {
      if (this.current < this.total - 1) {
        this.go(this.current + 1);
      } else if (this.isAutoplay) {
        // Loop back to start in autoplay
        this.go(0);
      }
    }

    prev() {
      if (this.current > 0) {
        this.go(this.current - 1);
      }
    }

    animateSteps(slideIdx) {
      const slide = this.slides[slideIdx];
      if (!slide) return;
      const steps = slide.querySelectorAll('[data-step]');
      if (!steps || steps.length === 0) return;
      steps.forEach((el) => {
        el.classList.remove('is-visible');
        const stepNum = parseInt(el.getAttribute('data-step') || '0', 10);
        const delay = Math.max(30, stepNum * 180 + 60);
        setTimeout(() => {
          if (this.current === slideIdx) {
            el.classList.add('is-visible');
          }
        }, delay);
      });
    }

    revealAllSteps(slideIdx) {
      const slide = this.slides[slideIdx];
      if (!slide) return;
      slide.querySelectorAll('[data-step]').forEach(el => el.classList.add('is-visible'));
    }

    // --- HUD STATE UPDATES ---
    updateHUD(slideIdx, instant = false) {
      const info = SLIDES_INFO[slideIdx] || { num: slideIdx + 1, title: `Слайд ${slideIdx + 1}` };
      const currentAct = getActBySlideIndex(slideIdx);

      // 1. Counter: 01 / 16
      const curEl = document.getElementById('hud-counter-cur');
      const totalEl = document.getElementById('hud-counter-total');
      if (curEl) curEl.textContent = String(slideIdx + 1).padStart(2, '0');
      if (totalEl) totalEl.textContent = String(this.total).padStart(2, '0');

      const notesNum = document.getElementById('notesSlideNum');
      if (notesNum) notesNum.textContent = String(slideIdx + 1);

      // 2. Act Badge & Titles
      const actBadge = document.getElementById('hud-act-badge');
      const actName = document.getElementById('hud-act-name');
      const sceneTitle = document.getElementById('hud-scene-title');
      const sceneSub = document.getElementById('hud-scene-sub');

      if (actBadge) {
        actBadge.style.color = currentAct.color;
        actBadge.style.borderColor = currentAct.color;
        actBadge.style.background = currentAct.bgSoft;
      }
      if (actName) actName.textContent = `АКТ ${currentAct.num}`;
      if (sceneTitle) sceneTitle.textContent = info.title;
      if (sceneSub) sceneSub.textContent = currentAct.title;

      // 3. Act Mini-Pills
      ACTS.forEach((act, idx) => {
        const pill = document.getElementById(`cinema-act-pill-${idx}`);
        if (pill) {
          const isActive = (act === currentAct);
          pill.classList.toggle('active', isActive);
          if (isActive) {
            pill.style.borderColor = act.color;
            pill.style.color = act.color;
          } else {
            pill.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            pill.style.color = 'var(--hud-text-muted)';
          }
        }
      });

      // 4. Update the 5-Act Neon Timeline Bar
      ACTS.forEach((act, idx) => {
        const fill = document.getElementById(`cinema-act-fill-${idx}`);
        if (!fill) return;

        const [start, end] = act.range;
        const actSlideCount = end - start + 1;

        if (slideIdx < start) {
          // Future act
          fill.style.width = '0%';
        } else if (slideIdx > end) {
          // Completed act
          fill.style.width = '100%';
        } else {
          // Current act: proportional fill
          const progressInAct = (slideIdx - start + 1) / actSlideCount;
          fill.style.width = `${Math.round(progressInAct * 100)}%`;
        }
      });

      // 5. Update Grid Thumbnails
      SLIDES_INFO.forEach((_, idx) => {
        const card = document.getElementById(`cinema-grid-thumb-${idx}`);
        if (card) {
          card.classList.toggle('active', idx === slideIdx);
        }
      });
    }

    // --- SHOWREEL AUTOPLAY ENGINE ---
    toggleAutoplay(forceState) {
      if (this.isInstantMode) return;

      const nextState = (typeof forceState === 'boolean') ? forceState : !this.isAutoplay;
      this.isAutoplay = nextState;

      const btn = document.getElementById('hud-btn-autoplay');
      const label = document.getElementById('hud-autoplay-status');
      const icon = document.getElementById('hud-play-icon');

      if (this.isAutoplay) {
        btn?.classList.add('playing');
        if (label) label.textContent = 'PAUSE';
        if (icon) {
          icon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
        }
        this.showToast('Showreel Autoplay: ON', 1800);
        this.startAutoplayTimer();
      } else {
        btn?.classList.remove('playing');
        if (label) label.textContent = 'PLAY';
        if (icon) {
          icon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
        }
        this.stopAutoplayTimer();
        this.resetAutoplayProgress();
        this.showToast('Showreel Autoplay: PAUSED', 1500);
      }
    }

    startAutoplayTimer() {
      this.stopAutoplayTimer();
      if (!this.isAutoplay || this.isInstantMode) return;

      const info = SLIDES_INFO[this.current] || { duration: 10 };
      this.autoplayDuration = (info.duration || 10) * 1000;
      this.autoplayStartTime = performance.now();

      const ringCircle = document.getElementById('hud-timer-circle');
      const circumference = 63; // 2 * PI * r(10) ~ 62.83

      const step = (timestamp) => {
        if (!this.isAutoplay) return;

        // Check if temporarily paused due to recent interaction
        const now = Date.now();
        if (now - this.lastUserInteraction < this.interactionPauseDuration) {
          // Adjust start time so the timer is paused during interaction
          this.autoplayStartTime = timestamp;
          this.autoplayAnimFrame = requestAnimationFrame(step);
          return;
        }

        const elapsed = timestamp - this.autoplayStartTime;
        const progress = Math.min(1, elapsed / this.autoplayDuration);

        if (ringCircle) {
          const offset = circumference - (circumference * progress);
          ringCircle.style.strokeDashoffset = String(offset);
        }

        if (progress >= 1) {
          this.next();
        } else {
          this.autoplayAnimFrame = requestAnimationFrame(step);
        }
      };

      this.autoplayAnimFrame = requestAnimationFrame(step);
    }

    stopAutoplayTimer() {
      if (this.autoplayAnimFrame) {
        cancelAnimationFrame(this.autoplayAnimFrame);
        this.autoplayAnimFrame = null;
      }
    }

    resetAutoplayProgress() {
      const ringCircle = document.getElementById('hud-timer-circle');
      if (ringCircle) ringCircle.style.strokeDashoffset = '63';
    }

    // --- MODAL CONTROLS ---
    toggleGrid(forceState) {
      const overlay = this.dom.gridModal;
      if (!overlay) return;
      const isOpen = overlay.classList.contains('open');
      const targetState = (typeof forceState === 'boolean') ? forceState : !isOpen;
      overlay.classList.toggle('open', targetState);
    }

    toggleTco(forceState) {
      const overlay = this.dom.tcoModal;
      if (!overlay) return;
      const isOpen = overlay.classList.contains('open');
      const targetState = (typeof forceState === 'boolean') ? forceState : !isOpen;
      overlay.classList.toggle('open', targetState);
    }

    toggleHelp(forceState) {
      const overlay = this.dom.helpModal;
      if (!overlay) return;
      const isOpen = overlay.classList.contains('open');
      const targetState = (typeof forceState === 'boolean') ? forceState : !isOpen;
      overlay.classList.toggle('open', targetState);
    }

    toggleNotes(forceState) {
      const drawer = document.getElementById('notesDrawer') || document.querySelector('.notes-drawer');
      if (drawer) {
        const isOpen = drawer.classList.contains('open');
        const targetState = (typeof forceState === 'boolean') ? forceState : !isOpen;
        drawer.classList.toggle('open', targetState);
      }
    }

    closeAllModals() {
      this.toggleGrid(false);
      this.toggleTco(false);
      this.toggleHelp(false);
      this.toggleNotes(false);
    }

    toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    // --- EXPORT GLOBAL API ---
    exportGlobalAPI() {
      const self = this;
      const api = {
        get current() { return self.current; },
        set current(val) { self.go(val); },
        get total() { return self.total; },
        get isInstantMode() { return self.isInstantMode; },
        get isAutoplay() { return self.isAutoplay; },
        isAutoplaying: () => self.isAutoplay,
        goTo: (idx, instant) => self.go(idx, instant),
        go: (idx, instant) => self.go(idx, instant),
        next: () => self.next(),
        prev: () => self.prev(),
        revealAllSteps: (idx) => self.revealAllSteps(typeof idx === 'number' ? idx : self.current),
        animateSteps: (idx) => self.animateSteps(typeof idx === 'number' ? idx : self.current),
        toggleAutoplay: (state) => self.toggleAutoplay(state),
        toggleGrid: (state) => self.toggleGrid(state),
        toggleTco: (state) => self.toggleTco(state),
        toggleHelp: (state) => self.toggleHelp(state),
        toggleNotes: (state) => self.toggleNotes(state),
        toggleFullscreen: () => self.toggleFullscreen(),
        showToast: (msg, dur) => self.showToast(msg, dur),
        acts: ACTS,
        slidesInfo: SLIDES_INFO,
        isReady: () => true
      };

      // Keep sync with window.Cinema
      window.Cinema = Object.defineProperties(window.Cinema || {}, Object.getOwnPropertyDescriptors(api));
      window.CinemaHUD = api;
      window.__goSlide = (idx, instant) => self.go(idx, !!instant);
    }
  }

  // Auto-initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.__cinemaHudInstance = new CinemaHUDController();
    });
  } else {
    window.__cinemaHudInstance = new CinemaHUDController();
  }
})();
