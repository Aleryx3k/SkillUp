"""
build_cinema_v2_assets.py
=========================
Фабрика 3x Hi-DPI графических ассетов на базе Playwright Chromium для SkillUp Cinema v2.

Генерирует в presentation_cinema_v2/build/assets/hd/:
1. chart_tco_light.png & chart_payback_light.png — эталонные светлые графики (только чтение из presentation/)
2. webrtc_stage_hd.png + webrtc_coords.json — 3x HD диаграмма WebRTC (Workerman Hub :5002, P2P/SFU)
3. cert_preview_hd.png — 3x HD макет серверного PDF-сертификата с QR-кодом
4. chat_webinar_hd.png — 3x HD интерфейс вебинарного чата и опроса Workerman WS
5. media_pipeline_hd.png — 3x HD 4-этапный горизонтальный медиаконвейер FFmpeg + AES-128 + Whisper
6. icons/*.png — набор чётких Lucide-иконок (128x128 RGBA)
"""

from __future__ import annotations

import base64
import json
import shutil
from pathlib import Path
from typing import Dict, List, Tuple

from playwright.sync_api import sync_playwright

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
ORIG_ASSETS = ROOT / "presentation" / "build" / "assets"
V2_ASSETS = ROOT / "presentation_cinema_v2" / "build" / "assets"
HD_DIR = V2_ASSETS / "hd"
ICONS_DIR = HD_DIR / "icons"

FONT_CSS = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif"
MONO_CSS = "'Consolas', 'Courier New', monospace"

# Lucide SVG path inner content (viewBox="0 0 24 24")
LUCIDE_ICONS: Dict[str, str] = {
    "layers": '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "user": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    "video": '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    "mic": '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    "smartphone": '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    "message": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    "shield": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "key": '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    "server": '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    "database": '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    "code": '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    "cpu": '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    "award": '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    "trending": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    "check": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "activity": '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    "rocket": '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    "zap": '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    "terminal": '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    "file-check": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    "bar-chart": '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
}


def copy_base_assets() -> None:
    """Копирует светлые графики и мокапы из presentation/build/assets без изменения источника."""
    HD_DIR.mkdir(parents=True, exist_ok=True)
    ICONS_DIR.mkdir(parents=True, exist_ok=True)

    pairs = [
        ("chart_tco.png", "hd/chart_tco_light.png"),
        ("chart_payback.png", "hd/chart_payback_light.png"),
    ]
    for src_name, dst_rel in pairs:
        src = ORIG_ASSETS / src_name
        dst = V2_ASSETS / dst_rel
        if src.exists():
            shutil.copyfile(src, dst)

    # Убеждаемся, что все мокапы и cert_qr присутствуют в V2_ASSETS
    for fn in [
        "cert_qr.png",
        "mockup_cabinet.png",
        "mockup_cabinet_dark.png",
        "mockup_catalog.png",
        "mockup_landing_dark.png",
        "mockup_landing_light.png",
        "mockup_lesson.png",
        "mockup_register.png",
    ]:
        src = ORIG_ASSETS / fn
        dst = V2_ASSETS / fn
        if src.exists() and not dst.exists():
            shutil.copyfile(src, dst)


def _img_b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def render_webrtc_stage(page) -> None:
    """Рендерит 3x HD-диаграмму WebRTC (1220x420 @ 3x = 3660x1260) и сохраняет webrtc_coords.json."""
    W, H = 1220, 420

    # Точные координаты узлов в системе 1220x420
    host = (195.0, 218.0)
    hub = (595.0, 218.0)
    stu_a = (945.0, 118.0)
    stu_b = (990.0, 218.0)
    stu_c = (945.0, 318.0)
    stu_e = (420.0, 336.0)
    stu_d = (770.0, 336.0)

    # Точки начала/конца дуг (у краёв кругов)
    p_host_hub = ((232.0, 218.0), (546.0, 218.0))
    p_hub_a = ((642.0, 204.0), (918.0, 122.0))
    p_hub_b = ((646.0, 218.0), (958.0, 218.0))
    p_hub_c = ((642.0, 232.0), (918.0, 314.0))
    p_hub_e = ((562.0, 254.0), (439.0, 322.0))
    p_hub_d = ((628.0, 254.0), (751.0, 322.0))

    def _q_pt(p0, p1, p2, t):
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        return [round(x / W, 5), round(y / H, 5)]

    ctrl_host_hub = (389.0, 200.0)
    ctrl_hub_a = (775.0, 134.0)
    ctrl_hub_b = (802.0, 218.0)
    ctrl_hub_c = (775.0, 302.0)
    ctrl_hub_e = (505.0, 294.0)
    ctrl_hub_d = (685.0, 294.0)

    coords = {
        "canvas_px": [W, H],
        "hub_center": [round(hub[0] / W, 5), round(hub[1] / H, 5)],
        "hub_ring_diam_norm": [round(118.0 / W, 5), round(118.0 / H, 5)],
        "streams": {
            "host_to_hub": {
                "start": [round(p_host_hub[0][0] / W, 5), round(p_host_hub[0][1] / H, 5)],
                "end": [round(p_host_hub[1][0] / W, 5), round(p_host_hub[1][1] / H, 5)],
                "samples": [_q_pt(p_host_hub[0], ctrl_host_hub, p_host_hub[1], t) for t in (0.30, 0.55, 0.80)],
                "color": "#60A5FA",
            },
            "hub_to_a": {
                "start": [round(p_hub_a[0][0] / W, 5), round(p_hub_a[0][1] / H, 5)],
                "end": [round(p_hub_a[1][0] / W, 5), round(p_hub_a[1][1] / H, 5)],
                "samples": [_q_pt(p_hub_a[0], ctrl_hub_a, p_hub_a[1], t) for t in (0.35, 0.70)],
                "color": "#FFE45C",
            },
            "hub_to_b": {
                "start": [round(p_hub_b[0][0] / W, 5), round(p_hub_b[0][1] / H, 5)],
                "end": [round(p_hub_b[1][0] / W, 5), round(p_hub_b[1][1] / H, 5)],
                "samples": [_q_pt(p_hub_b[0], ctrl_hub_b, p_hub_b[1], t) for t in (0.28, 0.54, 0.80)],
                "color": "#34D399",
            },
            "hub_to_c": {
                "start": [round(p_hub_c[0][0] / W, 5), round(p_hub_c[0][1] / H, 5)],
                "end": [round(p_hub_c[1][0] / W, 5), round(p_hub_c[1][1] / H, 5)],
                "samples": [_q_pt(p_hub_c[0], ctrl_hub_c, p_hub_c[1], t) for t in (0.35, 0.70)],
                "color": "#FFE45C",
            },
            "hub_to_e": {
                "start": [round(p_hub_e[0][0] / W, 5), round(p_hub_e[0][1] / H, 5)],
                "end": [round(p_hub_e[1][0] / W, 5), round(p_hub_e[1][1] / H, 5)],
                "samples": [_q_pt(p_hub_e[0], ctrl_hub_e, p_hub_e[1], t) for t in (0.76,)],
                "color": "#FF6FB5",
            },
            "hub_to_d": {
                "start": [round(p_hub_d[0][0] / W, 5), round(p_hub_d[0][1] / H, 5)],
                "end": [round(p_hub_d[1][0] / W, 5), round(p_hub_d[1][1] / H, 5)],
                "samples": [_q_pt(p_hub_d[0], ctrl_hub_d, p_hub_d[1], t) for t in (0.76,)],
                "color": "#8FA3FF",
            },
        },
    }
    (HD_DIR / "webrtc_coords.json").write_text(json.dumps(coords, indent=2), encoding="utf-8")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: {W}px; height: {H}px; background: transparent;
    font-family: {FONT_CSS}; overflow: hidden;
  }}
  .stage {{
    position: relative; width: {W}px; height: {H}px; border-radius: 20px;
    background: radial-gradient(95% 110% at 50% 25%, #171D3E 0%, #0E1228 65%, #090B18 100%);
    border: 1.5px solid #2A3566;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);
    overflow: hidden;
  }}
  .grid-bg {{
    position: absolute; inset: 0; opacity: 0.16;
    background-image:
      linear-gradient(to right, rgba(72, 100, 255, 0.28) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(72, 100, 255, 0.28) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: radial-gradient(ellipse at 50% 50%, black 40%, transparent 85%);
  }}
  .hud {{
    position: absolute; top: 16px; left: 22px; right: 22px;
    display: flex; align-items: center; justify-content: space-between;
    z-index: 4;
  }}
  .hud-left, .hud-right {{ display: flex; align-items: center; gap: 10px; }}
  .pill-live {{
    display: inline-flex; align-items: center; gap: 7px;
    padding: 6px 13px; border-radius: 999px;
    background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(52, 211, 153, 0.45);
    color: #34D399; font-size: 11px; font-weight: 700; letter-spacing: 0.4px;
  }}
  .dot-live {{ width: 7px; height: 7px; border-radius: 50%; background: #34D399; box-shadow: 0 0 8px #34D399; }}
  .pill-codec {{
    padding: 6px 13px; border-radius: 999px;
    background: rgba(27, 31, 61, 0.85); border: 1px solid #2E3868;
    color: #C4CAE8; font-size: 11px; font-weight: 600;
  }}
  .pill-codec b {{ color: #F4F5FC; }}
  .stat-box {{
    padding: 5px 12px; border-radius: 10px;
    background: rgba(20, 23, 46, 0.9); border: 1px solid #2B3463;
    text-align: center;
  }}
  .stat-k {{ font-size: 9px; font-weight: 700; color: #8A93BF; letter-spacing: 0.5px; }}
  .stat-v {{ font-size: 13px; font-weight: 800; line-height: 1.15; margin-top: 1px; }}
  .seg {{
    display: inline-flex; padding: 3px; border-radius: 999px;
    background: #11152C; border: 1px solid #2B3463;
  }}
  .seg-on {{
    padding: 5px 12px; border-radius: 999px; background: #2F4BFF;
    color: #FFFFFF; font-size: 11px; font-weight: 700;
    box-shadow: 0 0 12px rgba(47, 75, 255, 0.55);
  }}
  .seg-off {{ padding: 5px 12px; color: #8A93BF; font-size: 11px; font-weight: 600; }}
  svg.links {{ position: absolute; inset: 0; z-index: 2; }}
  .label {{ position: absolute; z-index: 5; pointer-events: none; }}
  .lbl-title {{ font-size: 13.5px; font-weight: 700; color: #F4F5FC; line-height: 1.2; }}
  .lbl-sub {{ font-size: 11px; font-weight: 500; color: #9BA3C9; margin-top: 2px; }}
  .hub-hdr {{
    position: absolute; left: {int(hub[0]-150)}px; top: 62px; width: 300px;
    text-align: center; z-index: 5;
  }}
  .hub-hdr .lbl-title {{ color: #FFE45C; font-size: 15px; }}
  .hub-hdr .lbl-sub {{ color: #CBD2F0; font-size: 11.5px; }}
  .stun-chip {{
    position: absolute; left: {int(hub[0]-92)}px; top: 288px; width: 184px;
    padding: 4px 10px; border-radius: 999px; text-align: center;
    background: rgba(255, 228, 92, 0.12); border: 1px solid rgba(255, 228, 92, 0.5);
    color: #FFE45C; font-size: 10.5px; font-weight: 700; z-index: 5;
  }}
  .host-chip {{
    position: absolute; left: {int(host[0]-65)}px; top: 266px; width: 130px;
    padding: 3px 8px; border-radius: 999px; text-align: center;
    background: rgba(47, 75, 255, 0.22); border: 1px solid rgba(110, 134, 255, 0.55);
    color: #B4C3FF; font-size: 10px; font-weight: 700; z-index: 5;
  }}
  .bottom-note {{
    position: absolute; bottom: 12px; left: 0; right: 0; text-align: center;
    font-size: 11.5px; color: #9BA3C9; z-index: 5;
  }}
  .bottom-note b.c1 {{ color: #7DA0FF; }}
  .bottom-note b.c2 {{ color: #FFE45C; }}
</style>
</head>
<body>
<div class="stage">
  <div class="grid-bg"></div>
  <div class="hud">
    <div class="hud-left">
      <div class="pill-live"><span class="dot-live"></span> WebRTC SFU RELAY ACTIVE</div>
      <div class="pill-codec">Кодек: <b>VP8 1080p · Opus 48kHz</b></div>
    </div>
    <div class="hud-right">
      <div class="stat-box"><div class="stat-k">ЗАДЕРЖКА (RTT)</div><div class="stat-v" style="color:#60A5FA;">29 ms</div></div>
      <div class="stat-box"><div class="stat-k">БИТРЕЙТ ПОТОКА</div><div class="stat-v" style="color:#FFE45C;">2.74 Mbps</div></div>
      <div class="seg"><span class="seg-on">SFU Switch</span><span class="seg-off">P2P Mesh</span></div>
    </div>
  </div>

  <svg class="links" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
    <defs>
      <radialGradient id="g-hub" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFE45C" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="#F59E0B" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#FFE45C" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g-host" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#4864FF" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#4864FF" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g-green" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#10B981" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="core-hub" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE45C"/>
        <stop offset="100%" stop-color="#F59E0B"/>
      </linearGradient>
      <linearGradient id="core-host" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4864FF"/>
        <stop offset="100%" stop-color="#2238D6"/>
      </linearGradient>
      <linearGradient id="core-b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#34D399"/>
        <stop offset="100%" stop-color="#059669"/>
      </linearGradient>
    </defs>

    <!-- Glow halos -->
    <circle cx="{hub[0]}" cy="{hub[1]}" r="96" fill="url(#g-hub)"/>
    <circle cx="{hub[0]}" cy="{hub[1]}" r="59" fill="none" stroke="#FFE45C" stroke-opacity="0.38" stroke-width="1.5" stroke-dasharray="6 5"/>
    <circle cx="{host[0]}" cy="{host[1]}" r="64" fill="url(#g-host)"/>
    <circle cx="{stu_b[0]}" cy="{stu_b[1]}" r="52" fill="url(#g-green)"/>

    <!-- Subtle P2P bypass arc -->
    <path d="M {host[0]+22} {host[1]-28} Q 585 118 {stu_a[0]-26} {stu_a[1]-4}"
          fill="none" stroke="#34D399" stroke-opacity="0.24" stroke-width="1.6" stroke-dasharray="6 7"/>

    <!-- Main Data Links -->
    <path d="M {p_host_hub[0][0]} {p_host_hub[0][1]} Q {ctrl_host_hub[0]} {ctrl_host_hub[1]} {p_host_hub[1][0]} {p_host_hub[1][1]}"
          fill="none" stroke="#60A5FA" stroke-opacity="0.72" stroke-width="2.5" stroke-dasharray="7 6"/>
    <path d="M {p_hub_a[0][0]} {p_hub_a[0][1]} Q {ctrl_hub_a[0]} {ctrl_hub_a[1]} {p_hub_a[1][0]} {p_hub_a[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.62" stroke-width="2" stroke-dasharray="6 6"/>
    <path d="M {p_hub_b[0][0]} {p_hub_b[0][1]} L {p_hub_b[1][0]} {p_hub_b[1][1]}"
          fill="none" stroke="#34D399" stroke-opacity="0.75" stroke-width="2.5" stroke-dasharray="7 6"/>
    <path d="M {p_hub_c[0][0]} {p_hub_c[0][1]} Q {ctrl_hub_c[0]} {ctrl_hub_c[1]} {p_hub_c[1][0]} {p_hub_c[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.62" stroke-width="2" stroke-dasharray="6 6"/>
    <path d="M {p_hub_e[0][0]} {p_hub_e[0][1]} Q {ctrl_hub_e[0]} {ctrl_hub_e[1]} {p_hub_e[1][0]} {p_hub_e[1][1]}"
          fill="none" stroke="#FF6FB5" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="5 5"/>
    <path d="M {p_hub_d[0][0]} {p_hub_d[0][1]} Q {ctrl_hub_d[0]} {ctrl_hub_d[1]} {p_hub_d[1][0]} {p_hub_d[1][1]}"
          fill="none" stroke="#8FA3FF" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="5 5"/>

    <!-- Node Circles -->
    <!-- Host -->
    <circle cx="{host[0]}" cy="{host[1]}" r="34" fill="url(#core-host)" stroke="#93A8FF" stroke-width="2"/>
    <g transform="translate({host[0]-13}, {host[1]-13}) scale(1.08)" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["video"]}
    </g>

    <!-- Workerman Hub -->
    <circle cx="{hub[0]}" cy="{hub[1]}" r="44" fill="url(#core-hub)" stroke="#FFF3B0" stroke-width="2.2"/>
    <g transform="translate({hub[0]-15}, {hub[1]-15}) scale(1.25)" fill="none" stroke="#14152E" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["server"]}
    </g>

    <!-- Student A -->
    <circle cx="{stu_a[0]}" cy="{stu_a[1]}" r="24" fill="#5B4BFF" stroke="#B7A6FF" stroke-width="1.8"/>
    <g transform="translate({stu_a[0]-10}, {stu_a[1]-10}) scale(0.84)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["user"]}
    </g>

    <!-- Student B -->
    <circle cx="{stu_b[0]}" cy="{stu_b[1]}" r="28" fill="url(#core-b)" stroke="#A7F3D0" stroke-width="2"/>
    <g transform="translate({stu_b[0]-11.5}, {stu_b[1]-11.5}) scale(0.96)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["mic"]}
    </g>

    <!-- Student C -->
    <circle cx="{stu_c[0]}" cy="{stu_c[1]}" r="24" fill="#5B4BFF" stroke="#B7A6FF" stroke-width="1.8"/>
    <g transform="translate({stu_c[0]-10}, {stu_c[1]-10}) scale(0.84)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["user"]}
    </g>

    <!-- Student E (Chat) -->
    <circle cx="{stu_e[0]}" cy="{stu_e[1]}" r="21" fill="#D81B7A" stroke="#FF99CC" stroke-width="1.8"/>
    <g transform="translate({stu_e[0]-9}, {stu_e[1]-9}) scale(0.76)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["message"]}
    </g>

    <!-- Student D (PWA) -->
    <circle cx="{stu_d[0]}" cy="{stu_d[1]}" r="21" fill="#2F4BFF" stroke="#93A8FF" stroke-width="1.8"/>
    <g transform="translate({stu_d[0]-9}, {stu_d[1]-9}) scale(0.76)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      {LUCIDE_ICONS["smartphone"]}
    </g>
  </svg>

  <!-- Crisp HTML Labels (zero collision) -->
  <div class="label" style="left: 28px; top: 194px; width: 122px; text-align: right;">
    <div class="lbl-title">Преподаватель</div>
    <div class="lbl-sub">Host (Камера + Экран)</div>
  </div>
  <div class="host-chip">1080p 60fps · VP8</div>

  <div class="hub-hdr">
    <div class="lbl-title">Workerman Hub :5002</div>
    <div class="lbl-sub">Сигналинг &amp; SFU Relay</div>
  </div>
  <div class="stun-chip">РФ STUN + TURN Relay</div>

  <div class="label" style="left: {int(stu_a[0]+34)}px; top: {int(stu_a[1]-16)}px;">
    <div class="lbl-title">Студент A</div>
    <div class="lbl-sub">Зритель · 1080p</div>
  </div>
  <div class="label" style="left: {int(stu_b[0]+38)}px; top: {int(stu_b[1]-16)}px;">
    <div class="lbl-title" style="color:#34D399;">Студент B (Слово)</div>
    <div class="lbl-sub">Двусторонний эфир</div>
  </div>
  <div class="label" style="left: {int(stu_c[0]+34)}px; top: {int(stu_c[1]-16)}px;">
    <div class="lbl-title">Студент C</div>
    <div class="lbl-sub">Зритель · 720p</div>
  </div>
  <div class="label" style="left: {int(stu_e[0]-158)}px; top: {int(stu_e[1]-14)}px; width: 128px; text-align: right;">
    <div class="lbl-title" style="color:#FF85C0; font-size:12.5px;">Студент E</div>
    <div class="lbl-sub">Чат / Опросы / XP</div>
  </div>
  <div class="label" style="left: {int(stu_d[0]+30)}px; top: {int(stu_d[1]-14)}px;">
    <div class="lbl-title" style="color:#93A8FF; font-size:12.5px;">Студент D</div>
    <div class="lbl-sub">PWA Мобильный</div>
  </div>

  <div class="bottom-note">
    Топология: <b class="c1">P2P для малых групп (&lt;10 чел)</b> + <b class="c2">SFU Relay Workerman WS</b> для аудиторий до 500+ чел
  </div>
</div>
</body></html>"""

    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "webrtc_stage_hd.png"), omit_background=True)


def render_cert_preview(page) -> None:
    """Рендерит 3x HD превью серверного PDF-сертификата (680x480 @ 3x)."""
    W, H = 680, 480
    qr_b64 = _img_b64(V2_ASSETS / "cert_qr.png")
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; }}
  .wrap {{
    width: {W}px; height: {H}px; padding: 14px; background: transparent;
  }}
  .cert {{
    width: 100%; height: 100%; background: #FFFFFF; border-radius: 16px;
    border: 4px solid #2F4BFF; padding: 10px; position: relative;
    box-shadow: 0 14px 30px rgba(20, 21, 46, 0.14);
  }}
  .inner {{
    width: 100%; height: 100%; border: 1.5px solid #B8C2E0; border-radius: 10px;
    padding: 26px 34px; display: flex; flex-direction: column;
    align-items: center; justify-content: space-between; text-align: center;
    background: radial-gradient(circle at 50% 0%, #F4F7FF 0%, #FFFFFF 55%);
  }}
  .brand {{ display: inline-flex; align-items: center; gap: 6px; font-weight: 800; font-size: 16px; color: #14152E; }}
  .up {{ background: #FFE45C; color: #14152E; padding: 2px 8px; border-radius: 6px; font-weight: 900; }}
  .h1 {{ font-size: 28px; font-weight: 900; color: #1E3A8A; letter-spacing: 1.2px; margin-top: 4px; }}
  .sub {{ font-size: 12px; font-weight: 700; color: #545976; letter-spacing: 0.8px; margin-top: 4px; }}
  .name {{ font-size: 23px; font-weight: 800; color: #14152E; margin-top: 10px; }}
  .desc {{ font-size: 13px; color: #545976; margin-top: 6px; }}
  .course {{ font-size: 19px; font-weight: 800; color: #2F4BFF; margin-top: 4px; }}
  .rule {{ width: 72%; height: 1.5px; background: #D6DDF0; margin: 10px auto 6px; }}
  .ver {{ font-size: 12.5px; font-weight: 700; color: #1E3A8A; }}
  .bottom {{
    width: 100%; display: flex; justify-content: space-between; align-items: flex-end;
    margin-top: 8px;
  }}
  .meta {{ text-align: left; font-size: 11.5px; color: #545976; line-height: 1.55; }}
  .meta b {{ color: #14152E; font-family: {MONO_CSS}; }}
  .qr-box {{
    padding: 5px; border: 1.5px solid #D6DDF0; border-radius: 8px; background: #FFFFFF;
  }}
  .qr-box img {{ width: 72px; height: 72px; display: block; }}
</style></head>
<body><div class="wrap"><div class="cert"><div class="inner">
  <div>
    <div class="brand"><span>Skill</span><span class="up">Up</span></div>
    <div class="h1">СЕРТИФИКАТ</div>
    <div class="sub">ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА</div>
  </div>
  <div>
    <div class="name">Мария Александровна Студентова</div>
    <div class="desc">успешно освоил(а) программу обучения:</div>
    <div class="course">«Figma: прототипы и анимации»</div>
    <div class="rule"></div>
    <div class="ver">Верифицировано платформой SkillUp</div>
  </div>
  <div class="bottom">
    <div class="meta">
      <div>Код проверки: <b>A4F9E21C880B7D31</b></div>
      <div>Дата выдачи: <b>21.11.2026</b></div>
    </div>
    <div class="qr-box"><img src="data:image/png;base64,{qr_b64}"/></div>
  </div>
</div></div></div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "cert_preview_hd.png"), omit_background=True)


def render_chat_webinar(page) -> None:
    """Рендерит 3x HD макет вебинарного чата и опроса Workerman WS (640x450 @ 3x)."""
    W, H = 640, 450
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; }}
  .card {{
    width: {W}px; height: {H}px; background: #FFFFFF; border-radius: 18px;
    border: 1.5px solid #D6DDF0; padding: 20px 22px;
    display: flex; flex-direction: column; justify-content: space-between;
  }}
  .top {{
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 12px; border-bottom: 1px solid #E9EDF7;
  }}
  .title {{ font-size: 16px; font-weight: 800; color: #14152E; }}
  .ws-pill {{
    background: #FDE7F2; color: #D81B7A; font-size: 10.5px; font-weight: 800;
    padding: 5px 11px; border-radius: 999px; letter-spacing: 0.4px;
  }}
  .msgs {{ display: flex; flex-direction: column; gap: 10px; margin: 12px 0; }}
  .msg {{
    padding: 10px 13px; border-radius: 12px; font-size: 13px; line-height: 1.4;
    border: 1px solid #E5EBF9; background: #F7F9FE; color: #14152E;
  }}
  .msg.host {{ background: #F0F4FF; border-color: #D2DCFF; }}
  .msg-hdr {{ display: flex; align-items: center; gap: 8px; margin-bottom: 3px; }}
  .role-host {{ font-size: 11px; font-weight: 800; color: #D81B7A; }}
  .role-stu {{ font-size: 11px; font-weight: 800; color: #2F4BFF; }}
  .ts {{ font-size: 10.5px; color: #848AA8; font-family: {MONO_CSS}; }}
  .poll {{
    padding: 12px 14px; border-radius: 12px; background: #F3F6FE;
    border: 1.5px solid #D6DDF0;
  }}
  .poll-q {{ font-size: 12.5px; font-weight: 800; color: #14152E; margin-bottom: 8px; }}
  .bar-bg {{
    width: 100%; height: 24px; border-radius: 8px; background: #E4EAF8;
    position: relative; overflow: hidden;
  }}
  .bar-fill {{
    width: 78%; height: 100%; border-radius: 8px;
    background: linear-gradient(90deg, #2F4BFF, #5B4BFF);
    display: flex; align-items: center; padding-left: 10px;
    color: #FFFFFF; font-size: 11.5px; font-weight: 700;
  }}
  .bar-votes {{
    position: absolute; right: 10px; top: 4px; font-size: 11px; font-weight: 700; color: #545976;
  }}
  .foot {{
    display: flex; align-items: center; justify-content: space-between;
    padding-top: 8px; border-top: 1px solid #E9EDF7;
    font-size: 11px; color: #545976;
  }}
  .ok-pill {{
    background: #D6F5E8; color: #0B5C41; font-weight: 800; font-size: 10.5px;
    padding: 3px 9px; border-radius: 999px;
  }}
</style></head>
<body><div class="card">
  <div class="top">
    <div class="title">Вебинарная комната · Чат эфира</div>
    <div class="ws-pill">WORKERMAN WS :5002</div>
  </div>
  <div class="msgs">
    <div class="msg host">
      <div class="msg-hdr"><span class="role-host">Преподаватель</span><span class="ts">18:04:12</span></div>
      Коллеги, начинаем разбор архитектуры. Задавайте вопросы в чат!
    </div>
    <div class="msg">
      <div class="msg-hdr"><span class="role-stu">Алексей (Студент)</span><span class="ts">18:04:39</span></div>
      Подскажите, как работает защита от выкачивания видео?
    </div>
    <div class="msg host">
      <div class="msg-hdr"><span class="role-host">Преподаватель</span><span class="ts">18:04:55</span></div>
      Используется HLS AES-128 с временными HMAC-ключами на 300 секунд.
    </div>
  </div>
  <div class="poll">
    <div class="poll-q">Опрос: Насколько понятен механизм сигналинга?</div>
    <div class="bar-bg">
      <div class="bar-fill">78% — Всё прозрачно</div>
      <div class="bar-votes">42 голоса</div>
    </div>
  </div>
  <div class="foot">
    <span>AtomicThrottle · макс. 5 сообщ./10 с</span>
    <span class="ok-pill">P99 &lt; 45 мс · Онлайн OK</span>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "chat_webinar_hd.png"), omit_background=True)


def render_media_pipeline(page) -> None:
    """Рендерит 3x HD горизонтальный конвейер медиаобработки (1220x195 @ 3x)."""
    W, H = 1220, 195
    steps = [
        ("01 · ПРОВЕРКА", "ffprobe валидация", "Файл до 2 ГБ, защита SSRF\n-protocol_whitelist file", "#2F4BFF", "#E8EDFF", LUCIDE_ICONS["file-check"]),
        ("02 · НАРЕЗКА HLS", "FFmpeg ProcessVideo", "Очередь нарезки в .ts фрагменты\nс откатом на mode=original", "#5B4BFF", "#ECE9FF", LUCIDE_ICONS["cpu"]),
        ("03 · ШИФРОВАНИЕ", "AES-128-CBC + Ключ", "16 байт ключ в video_keys,\nTTL 300 с + HMAC-подпись", "#D81B7A", "#FDE7F2", LUCIDE_ICONS["lock"]),
        ("04 · СУБТИТРЫ AI", "Whisper On-Premise", "GenerateSubtitles локально\nна сервере без платных API", "#0B5C41", "#D6F5E8", LUCIDE_ICONS["terminal"]),
    ]
    cards_html = []
    for i, (badge, title, desc, col, bg, svg_path) in enumerate(steps):
        desc_br = desc.replace("\n", "<br>")
        cards_html.append(f"""
        <div class="step">
          <div class="top-bar" style="background:{col};"></div>
          <div class="row">
            <span class="badge" style="background:{bg}; color:{col};">{badge}</span>
            <div class="ico" style="background:{col};">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{svg_path}</svg>
            </div>
          </div>
          <div class="st-title">{title}</div>
          <div class="st-desc">{desc_br}</div>
        </div>""")
        if i < 3:
            cards_html.append("""
        <div class="arrow">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2F4BFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
          </svg>
        </div>""")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; }}
  .wrap {{
    width: {W}px; height: {H}px; display: flex; align-items: center; justify-content: space-between;
    padding: 8px 10px;
  }}
  .step {{
    position: relative; overflow: hidden;
    width: 270px; height: 170px; background: #FFFFFF; border-radius: 16px;
    border: 1.5px solid #D6DDF0; padding: 16px 16px 14px;
    display: flex; flex-direction: column; justify-content: flex-start;
    box-shadow: 0 4px 12px rgba(20, 21, 46, 0.05);
  }}
  .top-bar {{ position: absolute; top: 0; left: 0; right: 0; height: 4px; }}
  .row {{ display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }}
  .badge {{ font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.4px; }}
  .ico {{
    width: 30px; height: 30px; border-radius: 9px; display: flex;
    align-items: center; justify-content: center;
  }}
  .st-title {{ font-size: 15.5px; font-weight: 800; color: #14152E; margin-bottom: 6px; }}
  .st-desc {{ font-size: 11.8px; color: #545976; line-height: 1.45; }}
  .arrow {{ width: 32px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }}
</style></head>
<body><div class="wrap">{"".join(cards_html)}</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "media_pipeline_hd.png"), omit_background=True)


def render_icons(page) -> None:
    """Рендерит прозрачные 128x128 Lucide PNG-иконки в белом и акцентных цветах."""
    page.set_viewport_size({"width": 64, "height": 64})
    for name, svg_inner in LUCIDE_ICONS.items():
        # Белые иконки для цветных плашек-бейджей
        html = f"""<!doctype html><html><body style="margin:0;background:transparent;width:64px;height:64px;display:flex;align-items:center;justify-content:center;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{svg_inner}</svg>
        </body></html>"""
        page.set_content(html)
        page.screenshot(path=str(ICONS_DIR / f"{name}_white.png"), omit_background=True)

        # Тёмные (#14152E) иконки для лимонного бейджа
        html_dark = html.replace("#FFFFFF", "#14152E")
        page.set_content(html_dark)
        page.screenshot(path=str(ICONS_DIR / f"{name}_ink.png"), omit_background=True)


def build_all_hd_assets() -> None:
    print("[Assets HD] Копирование эталонных графиков и мокапов...")
    copy_base_assets()

    print("[Assets HD] Запуск Playwright Chromium (device_scale_factor=3)...")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx_hd = browser.new_context(device_scale_factor=3)
        page_hd = ctx_hd.new_page()

        print("  -> webrtc_stage_hd.png + webrtc_coords.json")
        render_webrtc_stage(page_hd)
        print("  -> cert_preview_hd.png")
        render_cert_preview(page_hd)
        print("  -> chat_webinar_hd.png")
        render_chat_webinar(page_hd)
        print("  -> media_pipeline_hd.png")
        render_media_pipeline(page_hd)

        ctx_ico = browser.new_context(device_scale_factor=2)
        page_ico = ctx_ico.new_page()
        print(f"  -> {len(LUCIDE_ICONS)*2} PNG-иконок в hd/icons/")
        render_icons(page_ico)

        browser.close()
    print("[Assets HD] Готово!")


if __name__ == "__main__":
    build_all_hd_assets()
