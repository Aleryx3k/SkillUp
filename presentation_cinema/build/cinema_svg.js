/**
 * SkillUp Cinema Presentation — SVG Animation Engine
 * File: presentation_cinema/build/cinema_svg.js
 *
 * Implements:
 * 1. Slide 08: Live WebRTC Mesh & SFU Topology SVG Diagram
 *    - Pulsing glowing host, hub, and peer client nodes
 *    - Animated data packets (video, audio, signaling) flowing along Bezier curves (rAF & stroke-dash)
 *    - Real-time jittering latency counter (28ms -> 42ms) and dynamic bitrate HUD
 *    - Interactive topology switcher (P2P Mesh vs SFU Relay)
 * 2. Slide 14: Interactive TCO & Payback Financial Bezier SVG Chart
 *    - Smooth cubic Bezier curves (Traditional SaaS vs SkillUp Self-Hosted)
 *    - Break-even beacon (6.7 months, 425.6k ₽) with glowing pulse & datum line
 *    - Interactive crosshair & tooltip scrubber tracking month-by-month cashflow
 *    - Dynamic period toggle (1 год / 3 года) with smooth morphing transitions
 *
 * Zero external dependencies. 60 FPS requestAnimationFrame.
 * Exposes window.CinemaSVG = { mount, unmount, initWebRTC, initTCOChart, ... }
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CinemaSVG = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // --- Utility Helpers ---
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function formatMoney(num) {
    return Math.round(num).toLocaleString('ru-RU');
  }

  // --- SVG INLINE STYLES INJECTION ---
  const STYLE_ID = 'cinema-svg-engine-styles';
  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Cinema SVG Global Animations */
      .cinema-svg-container {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 320px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        user-select: none;
        overflow: hidden;
        border-radius: 16px;
        background: radial-gradient(120% 120% at 50% 10%, rgba(17, 24, 39, 0.85) 0%, rgba(10, 15, 29, 0.95) 100%);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 16px 40px -10px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(12px);
        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      }

      .cinema-svg-container svg {
        display: block;
        width: 100%;
        height: 100%;
        max-height: 100%;
      }

      /* WebRTC Glowing Pulses */
      @keyframes webrtc-pulse-halo {
        0% { transform: scale(0.92); opacity: 0.7; }
        50% { transform: scale(1.15); opacity: 0.2; }
        100% { transform: scale(0.92); opacity: 0.7; }
      }

      @keyframes webrtc-ring-ping {
        0% { r: 24px; opacity: 0.8; stroke-width: 2px; }
        70% { r: 48px; opacity: 0; stroke-width: 0.5px; }
        100% { r: 48px; opacity: 0; stroke-width: 0px; }
      }

      @keyframes webrtc-stream-dash {
        to { stroke-dashoffset: -48; }
      }

      @keyframes webrtc-stream-reverse {
        to { stroke-dashoffset: 48; }
      }

      .webrtc-stream-line {
        stroke-dasharray: 6 10;
        animation: webrtc-stream-dash 2.4s linear infinite;
      }

      .webrtc-stream-rev {
        stroke-dasharray: 6 10;
        animation: webrtc-stream-reverse 2.4s linear infinite;
      }

      .webrtc-node-halo {
        transform-origin: center;
        animation: webrtc-pulse-halo 3s ease-in-out infinite;
      }

      /* TCO Interactive Controls */
      .tco-svg-hud {
        position: absolute;
        top: 14px;
        right: 18px;
        display: flex;
        gap: 8px;
        z-index: 10;
      }

      .tco-period-btn {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #94A3B8;
        padding: 6px 14px;
        font-size: 11.5px;
        font-weight: 600;
        letter-spacing: 0.04em;
        border-radius: 20px;
        cursor: pointer;
        transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        backdrop-filter: blur(8px);
      }

      .tco-period-btn:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #FFFFFF;
        border-color: rgba(255, 255, 255, 0.3);
      }

      .tco-period-btn.active {
        background: #2563EB;
        color: #FFFFFF;
        border-color: #60A5FA;
        box-shadow: 0 0 16px rgba(37, 99, 235, 0.5);
      }

      .tco-kpi-badge {
        position: absolute;
        top: 14px;
        left: 20px;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 10;
        pointer-events: none;
      }

      .tco-kpi-pill {
        background: rgba(16, 185, 129, 0.15);
        border: 1px solid rgba(16, 185, 129, 0.4);
        color: #34D399;
        font-size: 12px;
        font-weight: 700;
        padding: 5px 12px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .tco-kpi-pill .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34D399;
        box-shadow: 0 0 8px #34D399;
      }

      /* Hover Tooltips */
      .cinema-chart-tooltip {
        position: absolute;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.15s ease, transform 0.15s ease;
        background: rgba(15, 23, 42, 0.94);
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 10px;
        padding: 10px 14px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.6);
        color: #F8FAFC;
        font-size: 11.5px;
        z-index: 50;
        transform: translate(-50%, -115%);
        white-space: nowrap;
        backdrop-filter: blur(10px);
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // MODULE 1: SLIDE 08 - WEBRTC MESH & SFU TOPOLOGY SVG DIAGRAM
  // =========================================================================

  class WebRTCMeshDiagram {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) return;

      this.options = Object.assign({
        mode: 'sfu', // 'sfu' or 'mesh'
        showJitter: true,
      }, options);

      this.running = false;
      this.rafId = null;
      this.ping = 28;
      this.targetPing = 28;
      this.lastPingUpdate = 0;
      this.bitrate = 2.45;
      this.lastBitrateUpdate = 0;

      this.particles = [];
      this.init();
    }

    init() {
      injectStyles();
      this.renderSkeleton();
      this.initParticles();
      this.bindEvents();
      this.start();
    }

    renderSkeleton() {
      this.container.innerHTML = `
        <div class="cinema-svg-container" id="webrtc-svg-box">
          <!-- Top Telemetry HUD -->
          <div style="position:absolute; top:12px; left:16px; right:16px; display:flex; justify-content:space-between; align-items:center; z-index:10; pointer-events:none;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.4); border-radius:20px; padding:4px 12px; display:flex; align-items:center; gap:6px;">
                <span style="width:7px; height:7px; border-radius:50%; background:#10B981; box-shadow:0 0 8px #10B981;"></span>
                <span style="font-size:11.5px; font-weight:700; color:#34D399; letter-spacing:0.02em;">WebRTC SFU RELAY ACTIVE</span>
              </div>
              <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); border-radius:20px; padding:4px 12px; font-size:11.5px; color:#94A3B8;">
                Кодек: <strong style="color:#F1F5F9;">VP8 1080p · Opus 48kHz</strong>
              </div>
            </div>

            <!-- Live Ping & Bitrate Counter -->
            <div style="display:flex; align-items:center; gap:10px; pointer-events:auto;">
              <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(59,130,246,0.3); border-radius:8px; padding:5px 12px; text-align:right;">
                <div style="font-size:9.5px; color:#64748B; text-transform:uppercase; font-weight:700;">Задержка (RTT)</div>
                <div id="webrtc-ping-counter" style="font-size:14px; font-weight:800; color:#38BDF8; font-variant-numeric:tabular-nums;">28 ms</div>
              </div>
              <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(245,158,11,0.3); border-radius:8px; padding:5px 12px; text-align:right;">
                <div style="font-size:9.5px; color:#64748B; text-transform:uppercase; font-weight:700;">Битрейт потока</div>
                <div id="webrtc-bitrate-counter" style="font-size:14px; font-weight:800; color:#FBBF24; font-variant-numeric:tabular-nums;">2.45 Mbps</div>
              </div>
              <div style="display:flex; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:20px; padding:2px;">
                <button id="webrtc-btn-sfu" class="tco-period-btn active" style="font-size:11px; padding:4px 10px;">SFU Switch</button>
                <button id="webrtc-btn-mesh" class="tco-period-btn" style="font-size:11px; padding:4px 10px;">P2P Mesh</button>
              </div>
            </div>
          </div>

          <!-- Master SVG Canvas -->
          <svg viewBox="0 0 960 410" preserveAspectRatio="xMidYMid meet" id="webrtc-master-svg">
            <defs>
              <!-- Glowing Filters -->
              <filter id="webrtc-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="webrtc-glow-lg" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>

              <!-- Linear Gradients -->
              <linearGradient id="grad-host" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#3B82F6" />
                <stop offset="100%" stop-color="#1D4ED8" />
              </linearGradient>
              <linearGradient id="grad-hub" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#F59E0B" />
                <stop offset="100%" stop-color="#D97706" />
              </linearGradient>
              <linearGradient id="grad-student-talk" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#10B981" />
                <stop offset="100%" stop-color="#047857" />
              </linearGradient>
              <linearGradient id="grad-student" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#818CF8" />
                <stop offset="100%" stop-color="#4F46E5" />
              </linearGradient>
            </defs>

            <!-- Grid Backdrop Lines -->
            <g opacity="0.12" stroke="#475569" stroke-width="0.8" stroke-dasharray="4 8">
              <line x1="60" y1="90" x2="900" y2="90" />
              <line x1="60" y1="210" x2="900" y2="210" />
              <line x1="60" y1="330" x2="900" y2="330" />
              <line x1="160" y1="40" x2="160" y2="380" />
              <line x1="480" y1="40" x2="480" y2="380" />
              <line x1="800" y1="40" x2="800" y2="380" />
            </g>

            <!-- CONNECTION TRACKS (BEZIER CURVES) -->
            <g id="webrtc-tracks-group">
              <!-- Path 1: Host -> Hub (SDP Offer / Upstream Media) -->
              <path id="track-host-hub" class="webrtc-path" d="M 160 210 C 270 175, 370 185, 480 210"
                    fill="none" stroke="rgba(59,130,246,0.22)" stroke-width="2.5" />
              <path class="webrtc-stream-line" d="M 160 210 C 270 175, 370 185, 480 210"
                    fill="none" stroke="#60A5FA" stroke-width="1.8" opacity="0.65" />

              <!-- Path 2: Hub -> Student A (Downstream 1080p) -->
              <path id="track-hub-p1" class="webrtc-path" d="M 480 210 C 580 145, 680 95, 790 90"
                    fill="none" stroke="rgba(245,158,11,0.2)" stroke-width="2.2" />
              <path class="webrtc-stream-line" d="M 480 210 C 580 145, 680 95, 790 90"
                    fill="none" stroke="#FBBF24" stroke-width="1.6" opacity="0.6" />

              <!-- Path 3: Hub <-> Student B (Interactive Floor Speaker) -->
              <path id="track-hub-p2" class="webrtc-path" d="M 480 210 C 590 205, 710 205, 830 210"
                    fill="none" stroke="rgba(16,185,129,0.25)" stroke-width="2.5" />
              <path class="webrtc-stream-line" d="M 480 210 C 590 205, 710 205, 830 210"
                    fill="none" stroke="#34D399" stroke-width="1.8" opacity="0.75" />

              <!-- Path 4: Hub -> Student C (Downstream Video/Audio) -->
              <path id="track-hub-p3" class="webrtc-path" d="M 480 210 C 580 270, 680 315, 790 325"
                    fill="none" stroke="rgba(245,158,11,0.2)" stroke-width="2.2" />
              <path class="webrtc-stream-line" d="M 480 210 C 580 270, 680 315, 790 325"
                    fill="none" stroke="#FBBF24" stroke-width="1.6" opacity="0.6" />

              <!-- Path 5: Hub -> Student D (Mobile PWA) -->
              <path id="track-hub-p4" class="webrtc-path" d="M 480 210 C 525 255, 570 305, 620 340"
                    fill="none" stroke="rgba(129,140,248,0.2)" stroke-width="2.0" />
              <path class="webrtc-stream-line" d="M 480 210 C 525 255, 570 305, 620 340"
                    fill="none" stroke="#818CF8" stroke-width="1.5" opacity="0.6" />

              <!-- Path 6: Hub -> Student E (Chat / Reactions / WS) -->
              <path id="track-hub-p5" class="webrtc-path" d="M 480 210 C 430 260, 385 305, 340 340"
                    fill="none" stroke="rgba(236,72,153,0.2)" stroke-width="2.0" />
              <path class="webrtc-stream-line" d="M 480 210 C 430 260, 385 305, 340 340"
                    fill="none" stroke="#F472B6" stroke-width="1.5" opacity="0.6" />

              <!-- DIRECT MESH BEZIER ARCS (Used in P2P Mesh Mode & High-Priority Audio) -->
              <path id="track-direct-mesh" class="webrtc-path" d="M 160 210 C 340 50, 660 50, 830 210"
                    fill="none" stroke="rgba(16,185,129,0.35)" stroke-width="2.0" stroke-dasharray="6 8" />

              <path id="track-mesh-p1-p2" class="webrtc-path-mesh" d="M 790 90 C 825 140, 835 165, 830 210"
                    fill="none" stroke="rgba(129,140,248,0.25)" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.4" />
              <path id="track-mesh-p2-p3" class="webrtc-path-mesh" d="M 830 210 C 835 255, 825 285, 790 325"
                    fill="none" stroke="rgba(129,140,248,0.25)" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.4" />
            </g>

            <!-- FLYING DATA PACKETS LAYER (rAF animates these) -->
            <g id="webrtc-particles-group"></g>

            <!-- TOPOLOGY NODES -->

            <!-- NODE 1: HOST / SPEAKER -->
            <g id="node-host" transform="translate(160, 210)" style="cursor:pointer;">
              <!-- Pulsing Halo Rings -->
              <circle r="46" fill="rgba(59,130,246,0.12)" class="webrtc-node-halo" />
              <circle r="34" fill="none" stroke="#3B82F6" stroke-width="1.5" opacity="0.4" />
              <!-- Node Body -->
              <circle r="26" fill="url(#grad-host)" filter="url(#webrtc-glow)" />
              <!-- Camera/Screen Icon -->
              <path d="M -8 -6 L 2 -6 C 4 -6 5 -5 5 -3 L 5 4 C 5 6 4 7 2 7 L -8 7 C -10 7 -11 6 -11 4 L -11 -3 C -11 -5 -10 -6 -8 -6 Z M 5 -1 L 11 -5 L 11 6 L 5 2 Z"
                    fill="#FFFFFF" />
              <!-- Labels -->
              <text y="-38" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">Преподаватель</text>
              <text y="-22" text-anchor="middle" fill="#93C5FD" font-size="10.5" font-weight="500">Host (Камера + Экран)</text>
              <!-- Dynamic status badge below -->
              <rect x="-48" y="32" width="96" height="18" rx="9" fill="rgba(37,99,235,0.25)" stroke="rgba(96,165,250,0.5)" stroke-width="1" />
              <text y="44.5" text-anchor="middle" fill="#BFDBFE" font-size="9.5" font-weight="600">1080p 60fps · VP8</text>
            </g>

            <!-- NODE 2: WORKERMAN WEBINARHUB & SFU SERVER -->
            <g id="node-hub" transform="translate(480, 210)" style="cursor:pointer;">
              <!-- Pulsing Halos -->
              <circle r="56" fill="rgba(245,158,11,0.1)" class="webrtc-node-halo" />
              <circle r="42" fill="none" stroke="#F59E0B" stroke-width="1.8" opacity="0.45" />
              <!-- Hexagonal Server Core -->
              <circle r="32" fill="url(#grad-hub)" filter="url(#webrtc-glow)" />
              <!-- Server Chip Icon -->
              <rect x="-9" y="-9" width="18" height="18" rx="3" fill="none" stroke="#FFFFFF" stroke-width="2" />
              <line x1="-5" y1="-5" x2="5" y2="-5" stroke="#FFFFFF" stroke-width="1.5" />
              <line x1="-5" y1="0" x2="5" y2="0" stroke="#FFFFFF" stroke-width="1.5" />
              <line x1="-5" y1="5" x2="5" y2="5" stroke="#FFFFFF" stroke-width="1.5" />
              <!-- Labels -->
              <text y="-44" text-anchor="middle" fill="#FDE68A" font-size="13.5" font-weight="800">Workerman Hub :5002</text>
              <text y="-28" text-anchor="middle" fill="#FCD34D" font-size="10.5">Сигналинг &amp; SFU Relay</text>
              <!-- Server Badge -->
              <rect x="-62" y="38" width="124" height="20" rx="10" fill="rgba(217,119,6,0.25)" stroke="rgba(251,191,36,0.6)" stroke-width="1" />
              <text y="51.5" text-anchor="middle" fill="#FEF3C7" font-size="10" font-weight="700">РФ STUN + TURN Relay</text>
            </g>

            <!-- NODE 3: STUDENT A (LISTENER) -->
            <g id="node-p1" transform="translate(790, 90)">
              <circle r="26" fill="rgba(129,140,248,0.12)" class="webrtc-node-halo" />
              <circle r="19" fill="url(#grad-student)" />
              <circle cx="0" cy="-3" r="5" fill="#FFFFFF" />
              <path d="M -8 11 C -8 6 8 6 8 11 Z" fill="#FFFFFF" />
              <text x="26" y="-2" fill="#E2E8F0" font-size="11.5" font-weight="700">Студент A</text>
              <text x="26" y="12" fill="#94A3B8" font-size="9.5">Зритель · 1080p</text>
            </g>

            <!-- NODE 4: STUDENT B (TALKER / FLOOR GRANTED) -->
            <g id="node-p2" transform="translate(830, 210)">
              <!-- Glowing ring for active speaker -->
              <circle r="36" fill="rgba(16,185,129,0.15)" class="webrtc-node-halo" />
              <circle r="26" fill="none" stroke="#10B981" stroke-width="1.8" opacity="0.6" />
              <circle r="21" fill="url(#grad-student-talk)" filter="url(#webrtc-glow)" />
              <!-- Mic symbol -->
              <path d="M -3 -6 C -3 -7.5 3 -7.5 3 -6 L 3 0 C 3 1.5 -3 1.5 -3 0 Z M -6 -1 C -6 4 6 4 6 -1 M 0 4 L 0 8 M -4 8 L 4 8"
                    fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" />
              <text x="30" y="-3" fill="#34D399" font-size="12" font-weight="800">Студент B (Слово)</text>
              <text x="30" y="11" fill="#A7F3D0" font-size="9.5">Двусторонний эфир</text>
            </g>

            <!-- NODE 5: STUDENT C (LISTENER) -->
            <g id="node-p3" transform="translate(790, 325)">
              <circle r="26" fill="rgba(129,140,248,0.12)" class="webrtc-node-halo" />
              <circle r="19" fill="url(#grad-student)" />
              <circle cx="0" cy="-3" r="5" fill="#FFFFFF" />
              <path d="M -8 11 C -8 6 8 6 8 11 Z" fill="#FFFFFF" />
              <text x="26" y="-2" fill="#E2E8F0" font-size="11.5" font-weight="700">Студент C</text>
              <text x="26" y="12" fill="#94A3B8" font-size="9.5">Зритель · 720p</text>
            </g>

            <!-- NODE 6: STUDENT D (MOBILE PWA) -->
            <g id="node-p4" transform="translate(620, 340)">
              <circle r="22" fill="rgba(129,140,248,0.12)" />
              <circle r="16" fill="url(#grad-student)" />
              <rect x="-4" y="-7" width="8" height="14" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.2" />
              <circle cx="0" cy="4" r="0.8" fill="#FFFFFF" />
              <text y="28" text-anchor="middle" fill="#CBD5E1" font-size="10" font-weight="600">Студент D (PWA)</text>
            </g>

            <!-- NODE 7: STUDENT E (INTERACTIVE CHAT) -->
            <g id="node-p5" transform="translate(340, 340)">
              <circle r="22" fill="rgba(236,72,153,0.12)" />
              <circle r="16" fill="#DB2777" />
              <path d="M -5 -4 L 5 -4 C 6 -4 6 -3 6 -2 L 6 2 C 6 3 6 4 5 4 L 0 4 L -3 7 L -3 4 L -5 4 C -6 4 -6 3 -6 2 L -6 -2 C -6 -3 -6 -4 -5 -4 Z"
                    fill="#FFFFFF" />
              <text y="28" text-anchor="middle" fill="#F472B6" font-size="10" font-weight="600">Студент E (Чат / XP)</text>
            </g>

            <!-- Callout Tag / Legend bottom -->
            <g transform="translate(480, 395)">
              <text text-anchor="middle" fill="#64748B" font-size="11" font-weight="500">
                ★ Топология: <tspan fill="#38BDF8">P2P для малых групп (&lt;10 чел)</tspan> + <tspan fill="#FBBF24">SFU Relay Workerman WS для аудиторий до 500+ чел</tspan>
              </text>
            </g>
          </svg>
        </div>
      `;
    }

    initParticles() {
      const svg = this.container.querySelector('#webrtc-master-svg');
      const particlesGroup = this.container.querySelector('#webrtc-particles-group');
      if (!svg || !particlesGroup) return;

      this.particles = [];
      particlesGroup.innerHTML = '';

      // Define packet streams along paths
      const streamDefs = [
        { pathId: 'track-host-hub', count: 4, color: '#60A5FA', glow: '#3B82F6', size: 4.2, speed: 0.00045, type: 'video' },
        { pathId: 'track-hub-p1', count: 3, color: '#FBBF24', glow: '#F59E0B', size: 3.8, speed: 0.0005, type: 'video' },
        { pathId: 'track-hub-p2', count: 4, color: '#34D399', glow: '#10B981', size: 4.0, speed: 0.0006, type: 'audio' },
        { pathId: 'track-hub-p3', count: 3, color: '#FBBF24', glow: '#F59E0B', size: 3.6, speed: 0.00048, type: 'video' },
        { pathId: 'track-hub-p4', count: 2, color: '#818CF8', glow: '#6366F1', size: 3.4, speed: 0.00052, type: 'mobile' },
        { pathId: 'track-hub-p5', count: 2, color: '#F472B6', glow: '#EC4899', size: 3.4, speed: 0.00042, type: 'chat' },
        { pathId: 'track-direct-mesh', count: 3, color: '#34D399', glow: '#10B981', size: 3.6, speed: 0.00035, type: 'p2p' },
      ];

      streamDefs.forEach(def => {
        const pathEl = svg.querySelector(`#${def.pathId}`);
        if (!pathEl) return;

        let pathLength = 100;
        try {
          pathLength = pathEl.getTotalLength();
        } catch (e) {
          pathLength = 300;
        }

        for (let i = 0; i < def.count; i++) {
          const circleGlow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circleGlow.setAttribute('r', (def.size * 1.8).toString());
          circleGlow.setAttribute('fill', def.glow);
          circleGlow.setAttribute('opacity', '0.35');

          const circleCore = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circleCore.setAttribute('r', def.size.toString());
          circleCore.setAttribute('fill', def.color);

          particlesGroup.appendChild(circleGlow);
          particlesGroup.appendChild(circleCore);

          this.particles.push({
            pathEl: pathEl,
            pathLength: pathLength,
            circleGlow: circleGlow,
            circleCore: circleCore,
            progress: (i / def.count),
            speed: def.speed + (Math.random() * 0.0001 - 0.00005),
            active: true
          });
        }
      });
    }

    bindEvents() {
      const btnSfu = this.container.querySelector('#webrtc-btn-sfu');
      const btnMesh = this.container.querySelector('#webrtc-btn-mesh');
      const meshTracks = this.container.querySelectorAll('.webrtc-path-mesh, #track-direct-mesh');

      if (btnSfu && btnMesh) {
        btnSfu.addEventListener('click', () => {
          btnSfu.classList.add('active');
          btnMesh.classList.remove('active');
          this.options.mode = 'sfu';
          meshTracks.forEach(t => t.style.opacity = '0.15');
        });

        btnMesh.addEventListener('click', () => {
          btnMesh.classList.add('active');
          btnSfu.classList.remove('active');
          this.options.mode = 'mesh';
          meshTracks.forEach(t => t.style.opacity = '0.85');
        });
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      let lastTime = performance.now();

      const loop = (now) => {
        if (!this.running) return;
        const delta = now - lastTime;
        lastTime = now;

        // 1. Update Telemetry Counters (Jitter: 28ms -> 42ms)
        if (now - this.lastPingUpdate > 360) {
          this.lastPingUpdate = now;
          // Target oscillates smoothly between 28ms and 42ms
          const wave = (Math.sin(now * 0.0015) + 1) * 0.5; // 0..1
          const jitter = (Math.random() - 0.5) * 4;
          this.targetPing = Math.round(28 + wave * 13 + jitter);
          this.targetPing = clamp(this.targetPing, 28, 42);
        }
        // Smooth lerp for ping display
        this.ping = lerp(this.ping, this.targetPing, 0.12);
        const pingEl = this.container.querySelector('#webrtc-ping-counter');
        if (pingEl) {
          pingEl.textContent = `${Math.round(this.ping)} ms`;
        }

        // Bitrate update (2.45 Mbps -> 2.82 Mbps)
        if (now - this.lastBitrateUpdate > 500) {
          this.lastBitrateUpdate = now;
          const bWave = (Math.cos(now * 0.0012) + 1) * 0.5;
          this.bitrate = 2.45 + bWave * 0.35 + (Math.random() * 0.06 - 0.03);
          const bitrateEl = this.container.querySelector('#webrtc-bitrate-counter');
          if (bitrateEl) {
            bitrateEl.textContent = `${this.bitrate.toFixed(2)} Mbps`;
          }
        }

        // 2. Animate Flying Packets along Bezier Paths
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          p.progress += p.speed * delta;
          if (p.progress >= 1.0) p.progress -= 1.0;

          try {
            const pt = p.pathEl.getPointAtLength(p.progress * p.pathLength);
            p.circleGlow.setAttribute('cx', pt.x);
            p.circleGlow.setAttribute('cy', pt.y);
            p.circleCore.setAttribute('cx', pt.x);
            p.circleCore.setAttribute('cy', pt.y);
          } catch (e) {
            // Path not measured yet
          }
        }

        this.rafId = requestAnimationFrame(loop);
      };

      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    destroy() {
      this.stop();
      if (this.container) {
        this.container.innerHTML = '';
      }
    }
  }

  // =========================================================================
  // MODULE 2: SLIDE 14 - TCO & PAYBACK INTERACTIVE BEZIER SVG CHART
  // =========================================================================

  class TCOPaybackChart {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) return;

      this.options = Object.assign({
        initialPeriod: '3y', // '1y' or '3y'
      }, options);

      this.currentPeriod = this.options.initialPeriod;
      this.animProgress = 1.0;
      this.animStartTime = 0;
      this.isAnimating = false;

      // Financial Constants (in thousands of rubles - тыс. ₽)
      // SaaS Traditional LMS + Zoom Pro + Vimeo/Kinescope Video: 760 тыс. ₽ / год = 63.33 тыс. ₽/мес
      this.saasPerYear = 760.0;
      this.saasPerMonth = 760.0 / 12.0;

      // SkillUp Self-Hosted:
      // Capex = 350 тыс. ₽ (one-time deployment & setup)
      // Opex = 135 тыс. ₽ / год = 11.25 тыс. ₽/мес (VPS РФ 72k + Поддержка 48k + SSL/TURN 15k)
      this.skillupCapex = 350.0;
      this.skillupOpexPerYear = 135.0;
      this.skillupPerMonth = 135.0 / 12.0;

      // Break-even Intersection: 350 / (625 / 12) = 6.72 months, cost = 425.6k ₽
      this.beMonth = 350.0 / ( (760.0 - 135.0) / 12.0 ); // 6.72
      this.beCost = this.skillupCapex + this.beMonth * this.skillupPerMonth; // 425.6k

      this.init();
    }

    init() {
      injectStyles();
      this.renderSkeleton();
      this.bindEvents();
      this.updateChart(false);
    }

    renderSkeleton() {
      this.container.innerHTML = `
        <div class="cinema-svg-container" id="tco-svg-box">
          <!-- Top Controls & Metrics HUD -->
          <div class="tco-kpi-badge">
            <div class="tco-kpi-pill">
              <span class="dot"></span>
              <span id="tco-header-savings">Экономия за 3 года: −1 525 000 ₽ (−67% TCO)</span>
            </div>
            <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:8px; padding:4px 10px; font-size:11px; color:#CBD5E1;">
              Окупаемость: <strong style="color:#FBBF24;">6,7 месяцев</strong>
            </div>
          </div>

          <div class="tco-svg-hud">
            <button class="tco-period-btn ${this.currentPeriod === '1y' ? 'active' : ''}" data-period="1y">1 год (12 мес)</button>
            <button class="tco-period-btn ${this.currentPeriod === '3y' ? 'active' : ''}" data-period="3y">3 года (36 мес)</button>
          </div>

          <!-- Master Chart SVG -->
          <svg viewBox="0 0 960 440" preserveAspectRatio="xMidYMid meet" id="tco-master-svg">
            <defs>
              <!-- Glowing Filters -->
              <filter id="tco-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>

              <!-- Area Fill Gradients -->
              <linearGradient id="tco-grad-savings" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#10B981" stop-opacity="0.32" />
                <stop offset="100%" stop-color="#10B981" stop-opacity="0.04" />
              </linearGradient>

              <linearGradient id="tco-grad-capex" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#F43F5E" stop-opacity="0.22" />
                <stop offset="100%" stop-color="#F43F5E" stop-opacity="0.03" />
              </linearGradient>

              <linearGradient id="tco-line-saas" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#F43F5E" />
                <stop offset="100%" stop-color="#FB7185" />
              </linearGradient>

              <linearGradient id="tco-line-skillup" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#38BDF8" />
                <stop offset="50%" stop-color="#34D399" />
                <stop offset="100%" stop-color="#10B981" />
              </linearGradient>
            </defs>

            <!-- Chart Area Coordinates: left=90, right=900, top=55, bottom=370 -->

            <!-- Gridlines & Axes -->
            <g id="tco-grid-group"></g>

            <!-- Area Fills (Pre-breakeven investment vs Post-breakeven net savings) -->
            <path id="tco-area-capex" fill="url(#tco-grad-capex)" />
            <path id="tco-area-savings" fill="url(#tco-grad-savings)" />

            <!-- Bezier Curve Paths -->
            <path id="tco-curve-saas" fill="none" stroke="url(#tco-line-saas)" stroke-width="3.2" filter="url(#tco-glow)" stroke-linecap="round" />
            <path id="tco-curve-skillup" fill="none" stroke="url(#tco-line-skillup)" stroke-width="3.8" filter="url(#tco-glow)" stroke-linecap="round" />

            <!-- Datum & Break-even Beacon Markers -->
            <g id="tco-be-marker" style="cursor:pointer;">
              <!-- Vertical Datum Line -->
              <line id="tco-be-line" stroke="#F59E0B" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.8" />
              <!-- Pulsing Rings -->
              <circle id="tco-be-pulse" r="14" fill="rgba(245,158,11,0.2)" />
              <circle id="tco-be-core" r="6" fill="#FBBF24" stroke="#FFFFFF" stroke-width="2" />
              <!-- Beacon Badge Callout -->
              <g id="tco-be-callout" transform="translate(0, -28)">
                <rect x="-85" y="-14" width="170" height="26" rx="13" fill="#0F172A" stroke="#F59E0B" stroke-width="1.5" />
                <text text-anchor="middle" y="3.5" fill="#FDE68A" font-size="11" font-weight="700">★ ОКУПАЕМОСТЬ: 6,7 МЕС.</text>
              </g>
            </g>

            <!-- End Labels on curves -->
            <g id="tco-end-labels">
              <text id="tco-label-saas" fill="#FB7185" font-size="12" font-weight="700">SaaS (760k/год)</text>
              <text id="tco-label-skillup" fill="#34D399" font-size="12" font-weight="700">SkillUp Self-Hosted</text>
            </g>

            <!-- Interactive Crosshair & Cursor Scrubber -->
            <g id="tco-scrubber-group" opacity="0" pointer-events="none">
              <line id="tco-scrub-line" y1="55" y2="370" stroke="rgba(255,255,255,0.4)" stroke-width="1.2" stroke-dasharray="3 3" />
              <circle id="tco-scrub-dot-saas" r="5" fill="#F43F5E" stroke="#FFFFFF" stroke-width="1.5" />
              <circle id="tco-scrub-dot-skillup" r="5" fill="#10B981" stroke="#FFFFFF" stroke-width="1.5" />
            </g>

            <!-- Invisible Hover Target Overlay for smooth tracking -->
            <rect id="tco-overlay-tracker" x="90" y="55" width="810" height="315" fill="transparent" style="cursor:crosshair;" />
          </svg>

          <!-- Floating Interactive Tooltip -->
          <div class="cinema-chart-tooltip" id="tco-tooltip">
            <div id="tco-tip-month" style="font-weight:700; color:#F8FAFC; margin-bottom:5px; font-size:12px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:3px;">
              Месяц 12
            </div>
            <div style="display:flex; justify-content:space-between; gap:16px; margin-bottom:3px;">
              <span style="color:#FB7185;">Традиционный SaaS:</span>
              <strong id="tco-tip-saas" style="color:#FB7185;">760 тыс. ₽</strong>
            </div>
            <div style="display:flex; justify-content:space-between; gap:16px; margin-bottom:4px;">
              <span style="color:#34D399;">SkillUp Платформа:</span>
              <strong id="tco-tip-skillup" style="color:#34D399;">485 тыс. ₽</strong>
            </div>
            <div style="display:flex; justify-content:space-between; gap:16px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.15);">
              <span style="color:#FDE68A; font-weight:600;">Чистая экономия:</span>
              <strong id="tco-tip-diff" style="color:#FDE68A;">+275 тыс. ₽</strong>
            </div>
          </div>
        </div>
      `;
    }

    bindEvents() {
      const btn1y = this.container.querySelector('[data-period="1y"]');
      const btn3y = this.container.querySelector('[data-period="3y"]');

      if (btn1y && btn3y) {
        btn1y.addEventListener('click', () => {
          if (this.currentPeriod === '1y') return;
          this.currentPeriod = '1y';
          btn1y.classList.add('active');
          btn3y.classList.remove('active');
          this.animatePeriodTransition();
        });

        btn3y.addEventListener('click', () => {
          if (this.currentPeriod === '3y') return;
          this.currentPeriod = '3y';
          btn3y.classList.add('active');
          btn1y.classList.remove('active');
          this.animatePeriodTransition();
        });
      }

      // Interactive Scrubber & Tooltip
      const overlay = this.container.querySelector('#tco-overlay-tracker');
      const tooltip = this.container.querySelector('#tco-tooltip');
      const scrubberGroup = this.container.querySelector('#tco-scrubber-group');
      const scrubLine = this.container.querySelector('#tco-scrub-line');
      const scrubDotSaas = this.container.querySelector('#tco-scrub-dot-saas');
      const scrubDotSkillUp = this.container.querySelector('#tco-scrub-dot-skillup');

      if (overlay && tooltip && scrubberGroup) {
        const bounds = { xMin: 90, xMax: 900, yMin: 55, yMax: 370 };

        overlay.addEventListener('pointermove', (e) => {
          const rect = overlay.getBoundingClientRect();
          const svgBox = this.container.querySelector('#tco-svg-box').getBoundingClientRect();
          const normX = clamp((e.clientX - rect.left) / rect.width, 0, 1);

          const maxMonths = this.currentPeriod === '1y' ? 12 : 36;
          const month = normX * maxMonths;
          const roundedMonth = Math.round(month);

          const saasVal = month * this.saasPerMonth;
          const skillupVal = this.skillupCapex + month * this.skillupPerMonth;
          const diffVal = saasVal - skillupVal;

          const svgX = bounds.xMin + normX * (bounds.xMax - bounds.xMin);
          const maxYVal = this.currentPeriod === '1y' ? 920 : 2550;
          const svgYSaas = bounds.yMax - (saasVal / maxYVal) * (bounds.yMax - bounds.yMin);
          const svgYSkillUp = bounds.yMax - (skillupVal / maxYVal) * (bounds.yMax - bounds.yMin);

          // Update Scrubber Graphics
          scrubberGroup.setAttribute('opacity', '1');
          scrubLine.setAttribute('x1', svgX);
          scrubLine.setAttribute('x2', svgX);
          scrubDotSaas.setAttribute('cx', svgX);
          scrubDotSaas.setAttribute('cy', svgYSaas);
          scrubDotSkillUp.setAttribute('cx', svgX);
          scrubDotSkillUp.setAttribute('cy', svgYSkillUp);

          // Update Tooltip Content
          const tipMonth = this.container.querySelector('#tco-tip-month');
          const tipSaas = this.container.querySelector('#tco-tip-saas');
          const tipSkillup = this.container.querySelector('#tco-tip-skillup');
          const tipDiff = this.container.querySelector('#tco-tip-diff');

          if (tipMonth) tipMonth.textContent = `Месяц ${roundedMonth} (${(roundedMonth / 12).toFixed(1)} г.)`;
          if (tipSaas) tipSaas.textContent = `${formatMoney(saasVal)} тыс. ₽`;
          if (tipSkillup) tipSkillup.textContent = `${formatMoney(skillupVal)} тыс. ₽`;
          if (tipDiff) {
            if (diffVal >= 0) {
              tipDiff.textContent = `+${formatMoney(diffVal)} тыс. ₽ (Выгода)`;
              tipDiff.style.color = '#34D399';
            } else {
              tipDiff.textContent = `${formatMoney(diffVal)} тыс. ₽ (Инвестиция)`;
              tipDiff.style.color = '#FB7185';
            }
          }

          // Position Tooltip
          tooltip.style.opacity = '1';
          tooltip.style.left = `${e.clientX - svgBox.left}px`;
          tooltip.style.top = `${e.clientY - svgBox.top - 12}px`;
        });

        overlay.addEventListener('pointerleave', () => {
          scrubberGroup.setAttribute('opacity', '0');
          tooltip.style.opacity = '0';
        });
      }
    }

    animatePeriodTransition() {
      const startPeriod = this.currentPeriod === '1y' ? '3y' : '1y';
      const targetPeriod = this.currentPeriod;
      const startTime = performance.now();
      const duration = 500;

      const animate = (now) => {
        const elapsed = now - startTime;
        const rawT = clamp(elapsed / duration, 0, 1);
        const t = easeOutCubic(rawT);

        this.updateChartWithInterpolation(startPeriod, targetPeriod, t);

        if (rawT < 1.0) {
          requestAnimationFrame(animate);
        } else {
          this.updateChart(false);
        }
      };

      requestAnimationFrame(animate);
    }

    updateChartWithInterpolation(fromP, toP, progress) {
      const maxMonthsFrom = fromP === '1y' ? 12 : 36;
      const maxMonthsTo = toP === '1y' ? 12 : 36;
      const curMaxMonths = lerp(maxMonthsFrom, maxMonthsTo, progress);

      const maxYFrom = fromP === '1y' ? 920 : 2550;
      const maxYTo = toP === '1y' ? 920 : 2550;
      const curMaxY = lerp(maxYFrom, maxYTo, progress);

      this.renderGeometry(curMaxMonths, curMaxY);
    }

    updateChart(transition = false) {
      const maxMonths = this.currentPeriod === '1y' ? 12 : 36;
      const maxY = this.currentPeriod === '1y' ? 920 : 2550;

      // Update KPI Header Callout
      const headerEl = this.container.querySelector('#tco-header-savings');
      if (headerEl) {
        if (this.currentPeriod === '1y') {
          headerEl.textContent = 'Экономия за 1-й год: −275 000 ₽ (−36% с учётом Capex 350k)';
        } else {
          headerEl.textContent = 'Экономия за 3 года: −1 525 000 ₽ (−67% TCO, +435% ROI)';
        }
      }

      this.renderGeometry(maxMonths, maxY);
    }

    renderGeometry(maxMonths, maxY) {
      const bounds = { xMin: 90, xMax: 890, yMin: 55, yMax: 370 };
      const width = bounds.xMax - bounds.xMin;
      const height = bounds.yMax - bounds.yMin;

      // 1. Render Gridlines & Axis Labels
      const gridGroup = this.container.querySelector('#tco-grid-group');
      if (gridGroup) {
        let gridHtml = '';

        // Horizontal Gridlines (Cost тыс. ₽)
        const yStep = maxY > 1200 ? 500 : 200;
        for (let yVal = 0; yVal <= maxY; yVal += yStep) {
          const y = bounds.yMax - (yVal / maxY) * height;
          gridHtml += `
            <line x1="${bounds.xMin}" y1="${y}" x2="${bounds.xMax}" y2="${y}" stroke="rgba(255,255,255,0.07)" stroke-width="1" />
            <text x="${bounds.xMin - 12}" y="${y + 4}" fill="#64748B" font-size="10.5" text-anchor="end" font-variant-numeric="tabular-nums">${yVal}k</text>
          `;
        }

        // Vertical Gridlines (Months)
        const mStep = maxMonths > 15 ? 6 : 2;
        for (let m = 0; m <= maxMonths; m += mStep) {
          const x = bounds.xMin + (m / maxMonths) * width;
          gridHtml += `
            <line x1="${x}" y1="${bounds.yMin}" x2="${x}" y2="${bounds.yMax}" stroke="rgba(255,255,255,0.06)" stroke-width="1" stroke-dasharray="3 3" />
            <text x="${x}" y="${bounds.yMax + 20}" fill="#94A3B8" font-size="10.5" text-anchor="middle">${m}м</text>
          `;
        }

        // Axis Titles
        gridHtml += `
          <text x="${bounds.xMin}" y="${bounds.yMin - 16}" fill="#94A3B8" font-size="11" font-weight="600">Накопленные затраты (тыс. ₽)</text>
          <text x="${bounds.xMax}" y="${bounds.yMax + 20}" fill="#64748B" font-size="10.5" text-anchor="end">Срок владения</text>
        `;

        gridGroup.innerHTML = gridHtml;
      }

      // 2. Generate Points for Smoothed Bezier Curves
      const steps = 24;
      const saasPts = [];
      const skillupPts = [];

      for (let i = 0; i <= steps; i++) {
        const m = (i / steps) * maxMonths;
        const x = bounds.xMin + (m / maxMonths) * width;

        const saasVal = m * this.saasPerMonth;
        const skillupVal = this.skillupCapex + m * this.skillupPerMonth;

        const ySaas = bounds.yMax - (saasVal / maxY) * height;
        const ySkillUp = bounds.yMax - (skillupVal / maxY) * height;

        saasPts.push({ x, y: ySaas });
        skillupPts.push({ x, y: ySkillUp });
      }

      // Smooth Cubic Bezier Path Builder
      const buildSmoothPath = (pts) => {
        if (!pts.length) return '';
        let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i === 0 ? 0 : i - 1];
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

          const cp1x = p1.x + (p2.x - p0.x) / 6;
          const cp1y = p1.y + (p2.y - p0.y) / 6;
          const cp2x = p2.x - (p3.x - p1.x) / 6;
          const cp2y = p2.y - (p3.y - p1.y) / 6;

          d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        }
        return d;
      };

      const pathSaas = buildSmoothPath(saasPts);
      const pathSkillUp = buildSmoothPath(skillupPts);

      const curveSaas = this.container.querySelector('#tco-curve-saas');
      const curveSkillUp = this.container.querySelector('#tco-curve-skillup');
      if (curveSaas) curveSaas.setAttribute('d', pathSaas);
      if (curveSkillUp) curveSkillUp.setAttribute('d', pathSkillUp);

      // 3. Break-Even Point Position
      const beX = bounds.xMin + (this.beMonth / maxMonths) * width;
      const beY = bounds.yMax - (this.beCost / maxY) * height;

      const beMarker = this.container.querySelector('#tco-be-marker');
      const beLine = this.container.querySelector('#tco-be-line');
      const bePulse = this.container.querySelector('#tco-be-pulse');
      const beCore = this.container.querySelector('#tco-be-core');
      const beCallout = this.container.querySelector('#tco-be-callout');

      if (beMarker && beLine && bePulse && beCore && beCallout) {
        if (this.beMonth <= maxMonths) {
          beMarker.style.display = 'block';
          beLine.setAttribute('x1', beX);
          beLine.setAttribute('y1', beY);
          beLine.setAttribute('x2', beX);
          beLine.setAttribute('y2', bounds.yMax);

          bePulse.setAttribute('cx', beX);
          bePulse.setAttribute('cy', beY);
          beCore.setAttribute('cx', beX);
          beCore.setAttribute('cy', beY);

          beCallout.setAttribute('transform', `translate(${beX}, ${beY - 24})`);
        } else {
          beMarker.style.display = 'none';
        }
      }

      // 4. Area Fills (Pre-breakeven investment vs Net Savings)
      const areaCapex = this.container.querySelector('#tco-area-capex');
      const areaSavings = this.container.querySelector('#tco-area-savings');

      if (areaCapex && areaSavings) {
        // Pre-breakeven Capex Area (from 0 to beMonth)
        let dCapex = `M ${bounds.xMin} ${bounds.yMax - (this.skillupCapex / maxY) * height}`;
        // SkillUp curve up to beX
        const preSteps = 10;
        for (let i = 0; i <= preSteps; i++) {
          const m = (i / preSteps) * this.beMonth;
          const x = bounds.xMin + (m / maxMonths) * width;
          const y = bounds.yMax - ((this.skillupCapex + m * this.skillupPerMonth) / maxY) * height;
          dCapex += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        // Down through SaaS curve back to 0
        for (let i = preSteps; i >= 0; i--) {
          const m = (i / preSteps) * this.beMonth;
          const x = bounds.xMin + (m / maxMonths) * width;
          const y = bounds.yMax - ((m * this.saasPerMonth) / maxY) * height;
          dCapex += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        dCapex += ' Z';
        areaCapex.setAttribute('d', dCapex);

        // Post-breakeven Savings Area (from beMonth to maxMonths)
        let dSavings = `M ${beX.toFixed(1)} ${beY.toFixed(1)}`;
        const postSteps = 18;
        // Top line is SaaS
        for (let i = 0; i <= postSteps; i++) {
          const m = this.beMonth + (i / postSteps) * (maxMonths - this.beMonth);
          const x = bounds.xMin + (m / maxMonths) * width;
          const y = bounds.yMax - ((m * this.saasPerMonth) / maxY) * height;
          dSavings += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        // Bottom line is SkillUp
        for (let i = postSteps; i >= 0; i--) {
          const m = this.beMonth + (i / postSteps) * (maxMonths - this.beMonth);
          const x = bounds.xMin + (m / maxMonths) * width;
          const y = bounds.yMax - ((this.skillupCapex + m * this.skillupPerMonth) / maxY) * height;
          dSavings += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        dSavings += ' Z';
        areaSavings.setAttribute('d', dSavings);
      }

      // 5. Curve End Labels
      const labelSaas = this.container.querySelector('#tco-label-saas');
      const labelSkillup = this.container.querySelector('#tco-label-skillup');
      if (labelSaas && labelSkillup && saasPts.length && skillupPts.length) {
        const lastSaas = saasPts[saasPts.length - 1];
        const lastSkillup = skillupPts[skillupPts.length - 1];

        const saasTotal = maxMonths * this.saasPerMonth;
        const skillupTotal = this.skillupCapex + maxMonths * this.skillupPerMonth;

        labelSaas.setAttribute('x', (lastSaas.x - 10).toString());
        labelSaas.setAttribute('y', (lastSaas.y - 12).toString());
        labelSaas.setAttribute('text-anchor', 'end');
        labelSaas.textContent = `Традиционный SaaS (${formatMoney(saasTotal)}k)`;

        labelSkillup.setAttribute('x', (lastSkillup.x - 10).toString());
        labelSkillup.setAttribute('y', (lastSkillup.y + 18).toString());
        labelSkillup.setAttribute('text-anchor', 'end');
        labelSkillup.textContent = `SkillUp Платформа (${formatMoney(skillupTotal)}k)`;
      }
    }

    destroy() {
      if (this.container) {
        this.container.innerHTML = '';
      }
    }
  }

  // =========================================================================
  // PUBLIC MASTER API & LIFECYCLE CONTROLLER
  // =========================================================================

  const CinemaSVG = {
    instances: {
      webrtc: null,
      tco: null,
    },

    /**
     * Initializes WebRTC Topology SVG into target container
     */
    initWebRTC(container, options) {
      if (this.instances.webrtc) {
        this.instances.webrtc.destroy();
      }
      this.instances.webrtc = new WebRTCMeshDiagram(container, options);
      return this.instances.webrtc;
    },

    /**
     * Initializes TCO & Payback Interactive SVG Chart into target container
     */
    initTCOChart(container, options) {
      if (this.instances.tco) {
        this.instances.tco.destroy();
      }
      this.instances.tco = new TCOPaybackChart(container, options);
      return this.instances.tco;
    },

    /**
     * Mounts SVG components for a specific active slide
     * Handles both 1-based (8, 14) and 0-based (7, 13) indexes
     */
    mount(slideIdx) {
      const idx = typeof slideIdx === 'number' ? slideIdx : parseInt(slideIdx, 10);

      // Slide 08: WebRTC Topology
      if (idx === 8 || idx === 7) {
        const target08 = document.querySelector('#webrtc-mesh-svg') ||
                         document.querySelector('[data-slide="8"] .rtc-flow') ||
                         document.querySelector('[data-slide="8"] #webrtc-diagram') ||
                         document.querySelector('.webrtc-mesh-diagram');
        if (target08 && (!this.instances.webrtc || this.instances.webrtc.container !== target08)) {
          this.initWebRTC(target08);
        } else if (this.instances.webrtc) {
          this.instances.webrtc.start();
        }
      } else if (this.instances.webrtc) {
        // Pause rAF when not on slide 8 to save battery & cpu
        this.instances.webrtc.stop();
      }

      // Slide 14: TCO & Payback Chart
      if (idx === 14 || idx === 13) {
        const target14 = document.querySelector('#tco-live-chart-svg') ||
                         document.querySelector('[data-slide="14"] .charts-row') ||
                         document.querySelector('[data-slide="14"] #tco-chart-container') ||
                         document.querySelector('.tco-chart-diagram');
        if (target14 && (!this.instances.tco || this.instances.tco.container !== target14)) {
          this.initTCOChart(target14);
        }
      }
    },

    /**
     * Unmounts / pauses animations for slide
     */
    unmount(slideIdx) {
      const idx = typeof slideIdx === 'number' ? slideIdx : parseInt(slideIdx, 10);
      if ((idx === 8 || idx === 7) && this.instances.webrtc) {
        this.instances.webrtc.stop();
      }
    },

    /**
     * Helper to return static markup container strings for slide builders
     */
    getWebRTCPlaceholderHTML() {
      return '<div id="webrtc-mesh-svg" class="webrtc-mesh-diagram" style="width:100%; height:380px; min-height:350px;"></div>';
    },

    getTCOChartPlaceholderHTML() {
      return '<div id="tco-live-chart-svg" class="tco-chart-diagram" style="width:100%; height:380px; min-height:350px;"></div>';
    },

    /**
     * Global Auto-Scan & Event Listeners
     */
    init() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      // 1. Listen for slide changes from Cinema Presentation Engine
      const handleSlideChange = (e) => {
        const detail = e.detail || {};
        const targetSlide = detail.to !== undefined ? detail.to :
                            detail.current !== undefined ? detail.current :
                            detail.slideIndex !== undefined ? detail.slideIndex :
                            detail.slide !== undefined ? detail.slide : detail;
        
        if (detail.from !== undefined) {
          this.unmount(detail.from);
        }
        this.mount(targetSlide);
      };

      document.addEventListener('cinema:slidechange', handleSlideChange);
      window.addEventListener('cinema:slidechange', handleSlideChange);

      // 2. Check if placeholders already exist in DOM or if slide 8 / 14 are active
      const tryAutoMount = () => {
        const webrtcEl = document.querySelector('#webrtc-mesh-svg');
        if (webrtcEl && !this.instances.webrtc) {
          this.initWebRTC(webrtcEl);
        }

        const tcoEl = document.querySelector('#tco-live-chart-svg');
        if (tcoEl && !this.instances.tco) {
          this.initTCOChart(tcoEl);
        }

        // Also check if slide 8 or 14 is currently marked active in DOM
        const activeSlide = document.querySelector('.slide.active, [data-active="true"]');
        if (activeSlide) {
          const sNum = parseInt(activeSlide.getAttribute('data-slide') || activeSlide.getAttribute('data-scene') || '0', 10);
          if (sNum) this.mount(sNum);
        }
      };

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tryAutoMount);
      } else {
        tryAutoMount();
      }
    }
  };

  // Auto-init on load if in browser
  if (typeof window !== 'undefined') {
    CinemaSVG.init();
  }

  return CinemaSVG;
});
