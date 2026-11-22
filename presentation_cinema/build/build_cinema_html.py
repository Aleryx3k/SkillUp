#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
==============================================================================
SkillUp Cinema Presentation — Master HTML Cinema Motion Engine Builder (Track A)
File: presentation_cinema/build/build_cinema_html.py

Team Lead: @lead-html
Developers:
- @dev-html-flip   -> cinema_flip.js (FLIP Shared-Element Morphing Engine)
- @dev-html-motion -> cinema_motion.css & cinema_motion.js (Kinetic Typography & Springs)
- @dev-html-svg    -> cinema_svg.js (Dynamic WebRTC Topology & TCO Spline SVG)
- @dev-html-hud    -> cinema_hud.js (5-Act Timeline HUD, Showreel Autoplay & Hotkeys)
- @dev-html-scenes -> cinema_scenes_html.py (16 Cinematic Semantic Scenes)
- @dev-assets      -> prepare_cinema_assets.py (4K Cinema Assets & Color Palette)

Outputs 100% self-contained standalone HTML presentation:
presentation_cinema/SkillUp_Cinema_Presentation.html
- 60 FPS hardware accelerated animations
- Zero external CDN dependencies
- Full instant-mode support for Playwright E2E and PDF export
==============================================================================
"""

import base64
import json
import os
import sys
from pathlib import Path
import importlib.util

# Paths
ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
BUILD_DIR = ROOT / "presentation_cinema" / "build"
ASSETS_DIR = BUILD_DIR / "assets"
OUT_HTML = ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.html"


def load_b64_assets() -> dict[str, str]:
    """Encodes all assets from ASSETS_DIR into base64 data URIs."""
    assets = {}
    asset_files = {
        "landing_dark": "mockup_landing_dark.png",
        "landing_light": "mockup_landing_light.png",
        "mockup_register": "mockup_register.png",
        "mockup_catalog": "mockup_catalog.png",
        "mockup_cabinet": "mockup_cabinet.png",
        "mockup_cabinet_dark": "mockup_cabinet_dark.png",
        "mockup_lesson": "mockup_lesson.png",
        "cert_qr": "cert_qr.png",
        "chart_tco": "chart_tco.png",
        "chart_payback": "chart_payback.png",
        "qr_contact": "qr_contact.png",
        "qr_final": "qr_final.png",
    }

    # Aliases
    asset_aliases = {
        "register": "mockup_register",
        "catalog": "mockup_catalog",
        "cabinet": "mockup_cabinet",
        "cabinet_dark": "mockup_cabinet_dark",
        "lesson": "mockup_lesson",
    }

    for key, filename in asset_files.items():
        file_path = ASSETS_DIR / filename
        if not file_path.exists():
            # Fallback to presentation/build/assets if not found in cinema assets
            file_path = ROOT / "presentation" / "build" / "assets" / filename
        
        if file_path.exists():
            data = file_path.read_bytes()
            b64 = "data:image/png;base64," + base64.b64encode(data).decode("ascii")
            assets[key] = b64
        else:
            print(f"Warning: Asset file not found: {filename}")
            assets[key] = ""

    for alias, original in asset_aliases.items():
        if original in assets and alias not in assets:
            assets[alias] = assets[original]

    return assets


def load_scenes_html(imgs: dict[str, str]) -> tuple[str, list[str]]:
    """Loads 16 scenes HTML and speaker notes from cinema_scenes_html.py."""
    scenes_script = BUILD_DIR / "cinema_scenes_html.py"
    if not scenes_script.exists():
        raise FileNotFoundError(f"Missing {scenes_script}!")

    spec = importlib.util.spec_from_file_location("cinema_scenes_html", str(scenes_script))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.get_scenes_html(imgs)


def read_text_file(filename: str, fallback: str = "") -> str:
    """Reads a text file from BUILD_DIR with UTF-8 encoding."""
    p = BUILD_DIR / filename
    if p.exists():
        return p.read_text(encoding="utf-8")
    return fallback


BASE_CINEMA_CSS = """
/* ==========================================================================
   SkillUp Cinema Motion Engine — Master Base Styles
   ========================================================================== */
:root {
  --bg-light: #F2F4FB;
  --surface: #FFFFFF;
  --ink: #14152E;
  --muted: #5B5E78;
  --line: #DFE2F0;
  --slate100: #E9ECF7;
  --slate300: #C9CDE2;
  --cobalt: #2F4BFF;
  --cobalt-h: #2238D6;
  --cobalt-soft: #E8ECFF;
  --indigo: #5B4BFF;
  --indigo-soft: #ECE9FF;
  --lemon: #FFE45C;
  --pink: #D81B7A;
  --pink-soft: #FDE7F2;
  --danger: #C2264B;
  --ok: #0B5C41;
  --ok-bg: #D6F5E8;

  --dark-bg: #090B14;
  --dark-surface: #111528;
  --dark-card: #151A32;
  --dark-line: #22294A;
  --dark-text: #F1F2FB;
  --dark-muted: #9BA1C8;
  --dark-cobalt: #8FA3FF;
  --dark-cobalt-soft: #1D2350;
  --dark-indigo: #B7A6FF;
  --dark-indigo-bg: #231F4D;
  --dark-pink: #FF80BF;
  --dark-pink-soft: #3A1830;
  --dark-ok: #8FE3BE;
  --dark-ok-bg: #113D31;

  --neon-cyan: #00F0FF;
  --neon-emerald: #00FFA3;
  --neon-pink: #FF007A;
  --neon-violet: #9D4EDD;
  --neon-gold: #FFB703;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  width: 100%;
  height: 100%;
  background: #06080F;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: var(--ink);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.92em;
  background: rgba(47, 75, 255, 0.09);
  padding: 1px 5px;
  border-radius: 5px;
}
.slide-dark code {
  background: rgba(143, 163, 255, 0.16);
  color: #DCE2FF;
}

/* 16:9 Cinema Viewport Scaling */
.viewport {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle at 50% 50%, #0F1426 0%, #06080F 100%);
}

.deck {
  width: 1280px;
  height: 720px;
  position: relative;
  transform-origin: center center;
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.08);
}

/* Master Slide Container */
.slide {
  width: 1280px;
  height: 720px;
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 24px 44px 58px 44px; /* extra bottom padding for Cinema HUD timeline */
  overflow: hidden;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  z-index: 1;
  transition: opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.42s cubic-bezier(0.16, 1, 0.3, 1),
              visibility 0s linear 0.42s;
  will-change: opacity, transform;
}

.slide > *:not(.bg-orb):not(.top-accent):not(.xp-slide-track) {
  position: relative;
  z-index: 2;
}

.slide.active {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  z-index: 3;
  transform: none;
  transition: opacity 0.36s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.46s cubic-bezier(0.16, 1, 0.3, 1),
              visibility 0s linear 0s;
}

body.instant-mode .slide {
  transition: none !important;
}

.slide.pre-next { transform: translate3d(36px, 0, 0) scale(0.988); opacity: 0; transition: none !important; }
.slide.pre-prev { transform: translate3d(-36px, 0, 0) scale(0.988); opacity: 0; transition: none !important; }
.slide.pre-zoom { transform: scale(0.94); opacity: 0; transition: none !important; }
.slide.pre-split { transform: scale(1.03); opacity: 0; transition: none !important; }

/* Subtle XP Track */
.xp-slide-track {
  position: absolute; top: 0; left: 0; right: 0; height: 4px;
  background: rgba(20, 21, 46, 0.08); z-index: 4;
}
.slide-dark .xp-slide-track { background: rgba(255, 255, 255, 0.08); }
.xp-slide-fill { height: 100%; border-radius: 0 3px 3px 0; }

/* Glowing Ambient Orbs */
.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(64px);
  opacity: 0.22;
  pointer-events: none;
  z-index: 0;
  animation: orbFloat 10s ease-in-out infinite alternate;
}
.orb-cobalt { background: #2F4BFF; }
.orb-pink { background: #D81B7A; animation-delay: -3.5s; }
.orb-indigo { background: #5B4BFF; animation-delay: -2s; }
.orb-lemon { background: #FFE45C; opacity: 0.15; animation-delay: -5s; }

@keyframes orbFloat {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  100% { transform: translate3d(16px, -14px, 0) scale(1.08); }
}

/* Step-by-Step Micro Animations */
body:not(.instant-mode) .slide [data-step] {
  opacity: 0;
  transition-property: opacity, transform, clip-path;
  transition-duration: 0.44s;
  transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: var(--d, 0ms);
  will-change: opacity, transform;
}
body:not(.instant-mode) .slide [data-step][data-anim="pop"] { transform: translate3d(0, 14px, 0) scale(0.94); }
body:not(.instant-mode) .slide [data-step][data-anim="up"] { transform: translate3d(0, 24px, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="right"] { transform: translate3d(-28px, 0, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="left"] { transform: translate3d(28px, 0, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="wipe"] { clip-path: inset(0 100% 0 0); transform: none; }
body:not(.instant-mode) .slide [data-step][data-anim="fade"] { transform: none; }
body:not(.instant-mode) .slide.active [data-step].is-visible {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
  clip-path: inset(0 0 0 0);
}

body.instant-mode .slide [data-step] {
  opacity: 1 !important;
  transform: none !important;
  clip-path: none !important;
  transition: none !important;
}

body.instant-mode .bg-orb,
body.instant-mode .float-hero,
body.instant-mode .pulse-dot,
body.instant-mode .flow-dash,
body.instant-mode .qr-scan-line {
  animation: none !important;
}

.slide-light { background: var(--bg-light); color: var(--ink); }
.slide-dark { background: var(--dark-bg); color: var(--dark-text); }

.top-accent { position: absolute; top: 0; left: 0; right: 0; height: 5px; }
.bg-cobalt { background: var(--cobalt); }
.bg-lemon { background: var(--lemon); }
.bg-cobalt-soft { background: var(--cobalt-soft); }
.bg-indigo-soft { background: var(--indigo-soft); }
.bg-ok-soft { background: var(--ok-bg); }
.bg-pink-soft { background: var(--pink-soft); }
.bg-slate100 { background: var(--slate100); }
.bg-dark-cobalt { background: var(--dark-cobalt); }
.bg-dark-indigo { background: var(--dark-indigo); }
.bg-dark-ok { background: var(--dark-ok); }
.bg-dark-pink { background: var(--dark-pink); }
.bg-pink { background: var(--pink); }

.c-cobalt { color: var(--cobalt); }
.c-cobalt-h { color: var(--cobalt-h); }
.c-indigo { color: var(--indigo); }
.c-ok { color: var(--ok); }
.c-pink { color: var(--pink); }
.c-ink { color: var(--ink); }
.c-lemon { color: var(--lemon); }
.c-dark-cobalt { color: var(--dark-cobalt); }
.c-dark-indigo { color: var(--dark-indigo); }
.c-dark-ok { color: var(--dark-ok); }
.c-dark-pink { color: var(--dark-pink); }

/* Logo */
.logo { display: inline-flex; align-items: center; gap: 4px; font-weight: 800; font-size: 20px; line-height: 1; }
.logo-sm { font-size: 16px; }
.logo-skill { color: var(--ink); letter-spacing: -0.02em; }
.logo-dark .logo-skill { color: #FFFFFF; }
.logo-up { background: var(--lemon); color: var(--ink); padding: 3px 7px; border-radius: 6px; font-size: 0.9em; font-weight: 800; }

/* Slide Header & Footer */
.slide-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.header-left { display: flex; flex-direction: column; gap: 6px; }
.slide-title { font-size: 23px; font-weight: 700; line-height: 1.15; letter-spacing: -0.01em; }
.slide-dark .slide-title { color: #FFFFFF; }
.header-line { height: 1.5px; background: var(--line); margin: 10px 0 12px 0; flex-shrink: 0; }
.slide-dark .header-line { background: var(--dark-line); }

.slide-body { flex: 1; display: flex; flex-direction: column; min-height: 0; }

.slide-footer {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
  color: var(--muted);
  flex-shrink: 0;
}
.slide-dark .slide-footer { border-top-color: var(--dark-line); color: var(--dark-muted); }
.page-num { font-weight: 700; color: var(--ink); }
.slide-dark .page-num { color: var(--dark-text); }

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.badge-cobalt { background: var(--cobalt-soft); color: var(--cobalt); }
.badge-indigo { background: var(--indigo-soft); color: var(--indigo); }
.badge-ok { background: var(--ok-bg); color: var(--ok); }
.badge-pink { background: var(--pink-soft); color: var(--pink); }
.badge-slate { background: var(--slate100); color: var(--ink); }
.badge-lemon { background: var(--lemon); color: var(--ink); }
.badge-dark-cobalt { background: var(--dark-cobalt-soft); color: var(--dark-cobalt); border: 1px solid var(--dark-line); }
.badge-dark-indigo { background: var(--dark-indigo-bg); color: var(--dark-indigo); border: 1px solid var(--dark-line); }
.badge-dark-lemon { background: #2D2A1E; color: var(--lemon); }
.badge-dark-ok { background: var(--dark-ok-bg); color: var(--dark-ok); }
.badge-dark-pink { background: var(--dark-pink-soft); color: var(--dark-pink); }

/* Cards & Layouts */
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.dark-card {
  background: var(--dark-surface);
  border: 1px solid var(--dark-line);
  border-radius: 14px;
}
.pad-10 { padding: 10px 12px; }
.pad-12 { padding: 12px 14px; }
.pad-14 { padding: 14px 16px; }
.pad-16 { padding: 16px 18px; }
.pad-18 { padding: 18px 20px; }

.mt-4 { margin-top: 4px; }
.mt-6 { margin-top: 6px; }
.mt-8 { margin-top: 8px; }
.mt-10 { margin-top: 10px; }
.mt-12 { margin-top: 12px; }
.mt-14 { margin-top: 14px; }
.mt-16 { margin-top: 16px; }
.mt-18 { margin-top: 18px; }
.mt-20 { margin-top: 20px; }
.mb-6 { margin-bottom: 6px; }
.mb-8 { margin-bottom: 8px; }
.mb-10 { margin-bottom: 10px; }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; }
.grid-2x2 { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; flex: 1; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); }
.grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); }
.grid-2-centered { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; width: 78%; margin: 16px auto 0 auto; }

.gap-12 { gap: 12px; }
.gap-14 { gap: 14px; }
.gap-16 { gap: 16px; }

.cols-60-40 { display: grid; grid-template-columns: 1.48fr 1fr; gap: 18px; }
.cols-58-42 { display: grid; grid-template-columns: 1.42fr 1fr; gap: 18px; }
.cols-54-46 { display: grid; grid-template-columns: 1.18fr 1fr; gap: 18px; }
.cols-46-54 { display: grid; grid-template-columns: 0.92fr 1.08fr; gap: 18px; }
.cols-46-54 > .col-stack > .card:last-child { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.cols-50-50 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }

.col-stack { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.flex-col { display: flex; flex-direction: column; min-height: 0; }
.row-between { display: flex; align-items: center; justify-content: space-between; }

/* Hero */
.hero-grid { display: grid; grid-template-columns: 1.04fr 1fr; gap: 24px; align-items: center; margin-top: 6px; }
.hero-left { display: flex; flex-direction: column; }
.hero-h1 { font-size: 30px; font-weight: 700; line-height: 1.14; color: #FFFFFF; margin-top: 14px; }
.hero-sub { font-size: 14.5px; line-height: 1.48; color: var(--dark-muted); margin-top: 14px; }
.mockup-frame { background: var(--dark-surface); border: 1px solid var(--dark-line); border-radius: 16px; padding: 10px; height: 410px; display: flex; align-items: center; justify-content: center; }
.mockup-frame img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; }
.float-hero { animation: heroFloat 5s ease-in-out infinite alternate; }

@keyframes heroFloat {
  0% { transform: translate3d(0, 0px, 0); }
  100% { transform: translate3d(0, -6px, 0); }
}

.kpi-row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: auto; }
.kpi-card-dark { background: var(--dark-surface); border: 1px solid var(--dark-line); border-radius: 14px; padding: 12px 14px; }
.kpi-bar { width: 40px; height: 5px; border-radius: 99px; }
.kpi-val { font-size: 23px; font-weight: 700; margin-top: 8px; }
.kpi-name { font-size: 13px; font-weight: 700; color: #FFFFFF; margin-top: 3px; }
.kpi-desc { font-size: 11.5px; color: var(--dark-muted); margin-top: 2px; }

/* Agenda */
.agenda-card { padding: 16px 18px; position: relative; overflow: hidden; display: flex; flex-direction: column; min-height: 205px; }
.agenda-card::before { content: ""; position: absolute; left: 0; top: 16px; bottom: 16px; width: 6px; border-radius: 0 4px 4px 0; }
.acc-cobalt::before { background: var(--cobalt); }
.acc-indigo::before { background: var(--indigo); }
.acc-ok::before { background: var(--ok); }
.acc-pink::before { background: var(--pink); }
.acc-ink::before { background: var(--ink); }
.acc-lemon::before { background: var(--lemon); }
.acc-cobalt-h::before { background: var(--cobalt-h); }
.agenda-top { display: flex; justify-content: space-between; align-items: center; }
.num-pill { font-size: 13.5px; font-weight: 700; padding: 4px 11px; border-radius: 999px; }
.range-pill { font-size: 10.5px; font-weight: 700; color: var(--muted); background: var(--slate100); padding: 3px 9px; border-radius: 999px; }
.agenda-card h3 { font-size: 15px; font-weight: 700; margin-top: 12px; line-height: 1.25; }
.agenda-card p { font-size: 12.5px; color: var(--muted); line-height: 1.4; margin-top: 6px; }

/* Mission */
.mission-banner { background: var(--cobalt); border-radius: 14px; padding: 14px 18px; color: #FFFFFF; }
.mission-text { font-size: 15.5px; font-weight: 700; line-height: 1.32; margin-top: 6px; }
.border-ok { border-color: var(--ok); border-width: 1.5px; }
.clean-list { list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12px; line-height: 1.34; }
.clean-list li { position: relative; padding-left: 13px; }
.clean-list li::before { content: "•"; position: absolute; left: 0; font-weight: 700; }
.muted-list { color: var(--muted); }
.ink-list { color: var(--ink); }
.sm-list { font-size: 11.5px; gap: 4px; }
.dark-list { color: var(--dark-muted); font-size: 12px; gap: 6px; }
.role-code { font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em; }
.role-name { font-size: 13px; font-weight: 700; margin-top: 2px; }
.role-desc { font-size: 11px; color: var(--muted); line-height: 1.28; margin-top: 3px; }
.card-head-sm { font-size: 12.5px; font-weight: 700; }
.img-box { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.img-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
.soft-box { background: var(--slate100); border-radius: 10px; padding: 9px 11px; }

/* Architecture */
.arch-body { gap: 8px; }
.arch-row { display: grid; grid-template-columns: 210px 1fr; gap: 12px; padding: 9px 12px; align-items: stretch; flex: 1; }
.arch-label { display: flex; align-items: center; justify-content: center; text-align: center; border-radius: 8px; padding: 7px 9px; font-size: 11px; font-weight: 700; line-height: 1.3; }
.arch-cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; align-items: center; }
.arch-col h4 { font-size: 13px; font-weight: 700; color: var(--ink); }
.arch-col p { font-size: 11.5px; color: var(--muted); line-height: 1.3; margin-top: 2px; }

/* Steps */
.steps-row { display: flex; align-items: stretch; gap: 6px; }
.step-card { flex: 1; padding: 11px 11px; position: relative; overflow: hidden; border-top-width: 5px; }
.top-cobalt { border-top: 5px solid var(--cobalt); }
.top-cobalt-h { border-top: 5px solid var(--cobalt-h); }
.top-indigo { border-top: 5px solid var(--indigo); }
.top-ok { border-top: 5px solid var(--ok); }
.top-pink { border-top: 5px solid var(--pink); }
.top-lemon { border-top: 5px solid var(--lemon); }
.top-ink { border-top: 5px solid var(--ink); }
.step-num { display: inline-block; background: var(--slate100); font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.step-card h4 { font-size: 12.5px; font-weight: 700; margin-top: 6px; line-height: 1.2; }
.step-card p { font-size: 11px; color: var(--muted); line-height: 1.3; margin-top: 5px; }
.step-arrow { display: flex; align-items: center; font-size: 15px; font-weight: 800; color: var(--slate300); }
.previews-row { flex: 1; min-height: 0; }
.preview-title { font-size: 12px; font-weight: 700; margin-bottom: 5px; }
.img-box-sm { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.img-box-sm img { max-width: 100%; max-height: 200px; object-fit: contain; }
.preview-sub { font-size: 10.5px; color: var(--muted); text-align: center; margin-top: 5px; }

/* Cert */
.h3-sm { font-size: 13.5px; font-weight: 700; line-height: 1.25; }
.h3-md { font-size: 15px; font-weight: 700; line-height: 1.25; }
.p-sm { font-size: 11.8px; color: var(--muted); line-height: 1.38; }

.cert-sheet { background: #FFFFFF; border: 1px solid var(--line); border-radius: 12px; padding: 14px; flex: 1; display: flex; position: relative; overflow: hidden; }
.qr-wrap { position: relative; width: 72px; height: 72px; overflow: hidden; border-radius: 4px; }
.qr-scan-line {
  position: absolute; left: 2px; right: 2px; top: 4px; height: 2px;
  background: linear-gradient(90deg, transparent, #2F4BFF, #0B5C41, transparent);
  box-shadow: 0 0 8px rgba(47,75,255,0.75);
  animation: qrScan 2.6s ease-in-out infinite alternate; pointer-events: none;
}
@keyframes qrScan {
  0% { transform: translateY(4px); }
  100% { transform: translateY(62px); }
}
.cert-outer { border: 4px solid #2563EB; flex: 1; padding: 8px; display: flex; }
.cert-inner { border: 1.5px solid #1E3A8A; flex: 1; padding: 20px 24px 16px 24px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.cert-title { font-size: 26px; font-weight: 800; color: #1E3A8A; letter-spacing: 0.04em; margin-top: 8px; }
.cert-sub { font-size: 11.5px; font-weight: 700; color: var(--muted); margin-top: 5px; letter-spacing: 0.06em; }
.cert-name { font-size: 20px; font-weight: 700; color: var(--ink); margin-top: 24px; }
.cert-line { font-size: 12px; color: var(--muted); margin-top: 16px; }
.cert-course { font-size: 16px; font-weight: 700; color: #2563EB; margin-top: 7px; }
.cert-divider { width: 56%; height: 1px; background: var(--slate300); margin: 14px auto 6px auto; }
.cert-verified { font-size: 11px; font-weight: 700; color: #1E3A8A; }
.cert-bottom { width: 100%; margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; text-align: left; }
.cert-qr-img { border: 1px solid var(--line); border-radius: 4px; }
.cert-meta { font-size: 10.5px; color: var(--muted); line-height: 1.45; }

.left-cobalt { border-left: 5px solid var(--cobalt); }
.left-indigo { border-left: 5px solid var(--indigo); }
.left-ok { border-left: 5px solid var(--ok); }
.left-pink { border-left: 5px solid var(--pink); }
.left-ink { border-left: 5px solid var(--ink); }
.left-dark-cobalt { border-left: 6px solid var(--dark-cobalt); }
.left-dark-lemon { border-left: 6px solid var(--lemon); }
.left-dark-ok { border-left: 6px solid var(--dark-ok); }
.left-dark-pink { border-left: 6px solid var(--dark-pink); }

.dark-h4 { font-size: 13px; font-weight: 700; color: #FFFFFF; }
.dark-h3 { font-size: 15.5px; font-weight: 700; color: #FFFFFF; }

/* Pipe & Security */
.pipe-step { border: 1px solid var(--line); border-radius: 10px; padding: 11px 13px; flex: 1; display: flex; flex-direction: column; justify-content: center; }
.pipe-step h4 { font-size: 13px; font-weight: 700; margin-bottom: 3px; }
.pipe-step p { font-size: 11.5px; color: var(--ink); line-height: 1.35; }
.pipe-arrow { text-align: center; font-size: 15px; font-weight: 800; color: var(--slate300); line-height: 1.1; margin: 2px 0; }
.pipe-pulse { color: var(--cobalt); }
.sec-step { background: var(--bg-light); border: 1px solid var(--line); border-radius: 10px; padding: 11px 13px; flex: 1; display: flex; flex-direction: column; justify-content: center; }
.sec-step h4 { font-size: 13px; font-weight: 700; color: var(--ink); margin-bottom: 4px; }
.sec-step p { font-size: 11.5px; color: var(--muted); line-height: 1.35; }

/* Standards */
.std-title { min-height: 38px; }
.std-list { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.std-item { background: var(--bg-light); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; flex: 1; }
.std-item h4 { font-size: 12.5px; font-weight: 700; margin-bottom: 3px; }
.std-item p { font-size: 11.5px; color: var(--ink); line-height: 1.32; }

/* Economics & Roadmap */
.charts-row { flex: 1; min-height: 0; }
.chart-card { display: flex; align-items: center; justify-content: center; overflow: hidden; }
.chart-card img { max-width: 100%; max-height: 310px; object-fit: contain; }
.econ-kpi { display: flex; align-items: center; gap: 12px; padding: 11px 13px; }
.econ-pill { font-size: 15px; font-weight: 700; padding: 9px 13px; border-radius: 11px; white-space: nowrap; }
.econ-kpi h4 { font-size: 13px; font-weight: 700; }
.econ-kpi p { font-size: 11px; color: var(--muted); line-height: 1.3; margin-top: 2px; }

.rm-wrapper { position: relative; flex: 1; display: flex; flex-direction: column; }
.rm-wrapper > .grid-4 { flex: 1; }
.rm-line { position: absolute; top: 18px; left: 12%; right: 12%; height: 4px; background: var(--slate300); z-index: 0; overflow: hidden; }
.rm-col { display: flex; flex-direction: column; align-items: center; z-index: 1; height: 100%; }
.rm-pill { font-size: 13.5px; font-weight: 700; padding: 7px 22px; border-radius: 999px; margin-bottom: 12px; }
.pill-cobalt { background: var(--cobalt); color: #FFFFFF; }
.pill-ok { background: var(--ok); color: #FFFFFF; }
.pill-pink { background: var(--pink); color: #FFFFFF; }
.pill-lemon { background: var(--lemon); color: var(--ink); }
.rm-card { width: 100%; flex: 1; display: flex; flex-direction: column; }
.rm-bullets { display: flex; flex-direction: column; gap: 8px; flex: 1; }
.rm-bullet { background: var(--bg-light); border-radius: 9px; padding: 9px 11px; font-size: 11.5px; line-height: 1.35; color: var(--ink); flex: 1; display: flex; align-items: center; }
.readiness-bar { background: var(--cobalt-soft); border: 1px solid var(--cobalt); border-radius: 9px; padding: 9px 14px; font-size: 12px; font-weight: 700; color: var(--cobalt-h); text-align: center; }

/* Final */
.final-head { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
.final-h2 { font-size: 24px; font-weight: 700; line-height: 1.24; color: #FFFFFF; margin-top: 14px; }
.dark-p { font-size: 12.5px; color: var(--dark-text); line-height: 1.44; }
.final-tag { margin-top: auto; padding-top: 8px; border-top: 1px solid var(--dark-line); font-size: 10.5px; font-weight: 700; color: var(--dark-muted); letter-spacing: 0.02em; }
.final-cta { margin-top: auto; background: var(--cobalt); border-radius: 14px; padding: 20px 26px; display: flex; justify-content: space-between; align-items: center; gap: 18px; }
.final-cta h3 { font-size: 20px; font-weight: 700; color: #FFFFFF; }
.final-cta p { font-size: 13px; color: var(--cobalt-soft); margin-top: 5px; }
.cta-pill { background: var(--lemon); color: var(--ink); font-size: 13.5px; font-weight: 700; padding: 12px 20px; border-radius: 999px; white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; }
.pulse-dot {
  width: 9px; height: 9px; border-radius: 50%; background: var(--ok);
  animation: healthPulse 1.8s infinite;
}
@keyframes healthPulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

/* Speaker Notes Drawer */
.notes-drawer {
  position: fixed;
  bottom: 60px;
  right: 20px;
  width: 440px;
  max-height: 280px;
  background: rgba(15, 23, 42, 0.94);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 16px;
  color: #F8FAFC;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 16px 40px rgba(0,0,0,0.6);
  transform: translateY(120%);
  opacity: 0;
  pointer-events: none;
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
}
.notes-drawer.open {
  transform: translateY(0);
  opacity: 1;
  pointer-events: auto;
}
.notes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--neon-cyan);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 8px;
}
.notes-content {
  font-size: 12.5px;
  line-height: 1.5;
  color: #E2E8F0;
  overflow-y: auto;
  max-height: 200px;
}
.notes-close {
  cursor: pointer;
  background: transparent;
  border: none;
  color: #FFF;
  font-size: 14px;
}

/* ==========================================================================
   Print & PDF Export: Exact 16 Pages (13.333in x 7.5in)
   ========================================================================== */
@media print {
  @page {
    size: 13.333in 7.5in;
    margin: 0;
  }
  html, body {
    width: 100% !important;
    height: auto !important;
    overflow: visible !important;
    background: #090B14 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .viewport {
    width: 100% !important;
    height: auto !important;
    display: block !important;
    transform: none !important;
    background: transparent !important;
  }
  .deck {
    width: 1280px !important;
    height: auto !important;
    transform: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    overflow: visible !important;
    display: block !important;
  }
  .slide {
    display: flex !important;
    position: relative !important;
    width: 1280px !important;
    height: 720px !important;
    opacity: 1 !important;
    visibility: visible !important;
    transform: none !important;
    transition: none !important;
    box-sizing: border-box !important;
  }
  .slide:not(:last-child) {
    page-break-after: always !important;
    break-after: page !important;
  }
  .slide:last-child {
    page-break-after: avoid !important;
    break-after: avoid !important;
  }
  .slide [data-step] {
    opacity: 1 !important;
    transform: none !important;
    clip-path: none !important;
    transition: none !important;
  }
  #cinema-toast-container,
  .cinema-toast-container,
  .cinema-toast,
  .xp-toast,
  #xpToast,
  #cinema-hud-root,
  .cinema-timeline-bar,
  .cinema-hud-dock,
  .hud-bar,
  .notes-drawer,
  .cinema-modal-overlay,
  .bg-orb,
  .portal-wipe,
  .portal-wipe-overlay {
    display: none !important;
  }
}
"""


def build_cinema_html() -> Path:
    """Builds the single autonomous SkillUp_Cinema_Presentation.html file."""
    print(">>> [Track A] Starting build_cinema_html.py...")
    
    # 1. Base64 Assets
    print("Loading media assets from presentation_cinema/build/assets...")
    imgs = load_b64_assets()
    print(f"Loaded {len(imgs)} base64 asset entries.")

    # 2. Scenes HTML & Notes
    print("Loading 16 scenes from cinema_scenes_html.py...")
    slides_html, speaker_notes = load_scenes_html(imgs)
    print(f"Loaded {len(speaker_notes)} scenes ({len(slides_html)} chars of semantic HTML).")

    # 3. Motion CSS & JS
    print("Reading cinema_motion.css & cinema_motion.js...")
    cinema_motion_css = read_text_file("cinema_motion.css")
    cinema_motion_js = read_text_file("cinema_motion.js")

    # 4. FLIP Morphing JS
    print("Reading cinema_flip.js...")
    cinema_flip_js = read_text_file("cinema_flip.js")

    # 5. Dynamic SVG JS
    print("Reading cinema_svg.js...")
    cinema_svg_js = read_text_file("cinema_svg.js")

    # 6. Cinema HUD JS
    print("Reading cinema_hud.js...")
    cinema_hud_js = read_text_file("cinema_hud.js")

    # 7. Serialize Notes JSON
    notes_json = json.dumps(speaker_notes, ensure_ascii=False)

    # 8. HTML Template Assembly
    html_content = f"""<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SkillUp Cinema Motion Engine · Презентация платформы</title>
  
  <!-- Base Cinema Styles -->
  <style>
{BASE_CINEMA_CSS}
  </style>

  <!-- Cinema Motion & Kinetic Typography Styles -->
  <style>
{cinema_motion_css}
  </style>
</head>
<body>
  <div class="viewport" id="viewport">
    <div class="deck" id="deck">
      <!-- 16 Cinematic Semantic Scenes -->
{slides_html}
    </div>
  </div>

  <!-- Speaker Notes Drawer -->
  <div class="notes-drawer" id="notesDrawer">
    <div class="notes-header">
      <span>Спикерские заметки · Слайд <span id="notesSlideNum">1</span></span>
      <button class="notes-close" id="btnCloseNotesDrawer">✕</button>
    </div>
    <div class="notes-content" id="notesText"></div>
  </div>

  <!-- Master Speaker Notes Data -->
  <script>
    window.__CINEMA_SPEAKER_NOTES__ = {notes_json};
  </script>

  <!-- Cinema Motion & Kinetics Runtime Engine -->
  <script>
{cinema_motion_js}
  </script>

  <!-- Cinema FLIP Shared-Element Morphing Engine -->
  <script>
{cinema_flip_js}
  </script>

  <!-- Cinema Dynamic SVG Animation Engine (WebRTC & TCO) -->
  <script>
{cinema_svg_js}
  </script>

  <!-- Cinema HUD, Timeline & Playback Controller -->
  <script>
{cinema_hud_js}
  </script>

  <!-- Deck Viewport Auto-Scaling & Runtime Initialization Glue -->
  <script>
    (function() {{
      const deck = document.getElementById('deck');
      const notesDrawer = document.getElementById('notesDrawer');
      const notesText = document.getElementById('notesText');
      const notesNum = document.getElementById('notesSlideNum');
      const btnCloseNotes = document.getElementById('btnCloseNotesDrawer');
      const notes = window.__CINEMA_SPEAKER_NOTES__ || [];

      function fitDeck() {{
        if (!deck) return;
        const sw = window.innerWidth;
        const sh = window.innerHeight;
        // Scale 1280x720 canvas to viewport with letterbox margin
        const scale = Math.min(sw / 1280, sh / 720);
        deck.style.transform = 'scale(' + scale + ')';
      }}

      window.addEventListener('resize', fitDeck);
      fitDeck();

      // Speaker Notes drawer sync
      function updateNotes(slideIdx) {{
        if (notesNum) notesNum.textContent = String(slideIdx + 1);
        if (notesText) notesText.textContent = notes[slideIdx] || '';
      }}

      if (btnCloseNotes) {{
        btnCloseNotes.addEventListener('click', () => {{
          if (notesDrawer) notesDrawer.classList.remove('open');
        }});
      }}

      // Listen to cinema slidechange to sync notes
      window.addEventListener('cinema:slidechange', (e) => {{
        const to = (e && e.detail && typeof e.detail.to === 'number') ? e.detail.to : 0;
        updateNotes(to);
      }});

      // Initial notes update
      updateNotes(0);

      // Global compatibility hooks for QA & Automation
      window.__goSlide = function(idx, instant) {{
        if (window.Cinema && typeof window.Cinema.go === 'function') {{
          window.Cinema.go(idx, !!instant);
        }} else if (window.CinemaHUD && typeof window.CinemaHUD.go === 'function') {{
          window.CinemaHUD.go(idx, !!instant);
        }}
      }};
      window.CinemaEngine = {{
        goToSlide: (idx, instant) => window.__goSlide(idx, instant),
        next: () => window.Cinema && window.Cinema.next && window.Cinema.next(),
        prev: () => window.Cinema && window.Cinema.prev && window.Cinema.prev()
      }};

      // DOM Ready Initialization
      document.addEventListener('DOMContentLoaded', () => {{
        fitDeck();
        if (window.CinemaMotion && typeof window.CinemaMotion.init === 'function') {{
          window.CinemaMotion.init();
        }}
        if (window.CinemaFLIP && typeof window.CinemaFLIP.init === 'function') {{
          window.CinemaFLIP.init();
        }}
        if (window.CinemaSVG && typeof window.CinemaSVG.init === 'function') {{
          window.CinemaSVG.init();
        }}
      }});
    }})();
  </script>
</body>
</html>
"""

    # Write output HTML
    OUT_HTML.parent.mkdir(parents=True, exist_ok=True)
    OUT_HTML.write_text(html_content, encoding="utf-8")
    size_kb = OUT_HTML.stat().st_size // 1024
    print(f"SUCCESS: Generated autonomous Cinema HTML file:")
    print(f"Path: {OUT_HTML} ({size_kb} KB)")
    return OUT_HTML


if __name__ == "__main__":
    out = build_cinema_html()
    print("Done!")
