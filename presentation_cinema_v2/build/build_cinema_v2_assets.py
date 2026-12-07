"""
build_cinema_v2_assets.py
=========================
Фабрика всех графических ассетов SkillUp Cinema v2 (24 слайда, ГЭК Edition):

1. Кроп реальных скриншотов из skillup2/figma-mockup/assets/Pages (Desktop)/ (только чтение!)
   в браузерной рамке в presentation_cinema_v2/build/assets/:
   - mockup_landing_dark.png   (11-landing-dark-1440.png, (0, 0, 1440, 920))
   - mockup_landing_light.png  (01-landing-1440.png, (0, 0, 1440, 920))
   - mockup_register.png       (03-register-1440.png, (440, 140, 1000, 760))
   - mockup_catalog.png        (07-course-card-1440.png, (0, 0, 1440, 950))
   - mockup_cabinet.png        (04-cabinet-1440.png, (0, 0, 1440, 1204) — все 6 курсов)
   - mockup_cabinet_dark.png   (12-cabinet-dark-1440.png, (0, 0, 1440, 920) — с сайдбаром)
   - mockup_lesson.png         (05-lesson-main-screen-1440.png, (0, 0, 1440, 1020) — полный плеер + watermark)
   - cert_qr.png               (300x300 QR-матрица для сертификата)

2. Matplotlib 300 DPI графики в presentation_cinema_v2/build/assets/hd/:
   - chart_tco_light.png       (SaaS 760 тыс. vs SkillUp Базовый 135 тыс. vs SLA 250 тыс.)
   - chart_payback_light.png   (TCO 24 мес., CAPEX 350 тыс., окупаемость 6,7 и 8,2 мес., зазор в M24)

3. 3x Hi-DPI Playwright Chromium (device_scale_factor=3) в presentation_cinema_v2/build/assets/hd/:
   - er_diagram_hd.png         (1220x500 @ 3x — 41 таблица из main в 6 доменах)
   - teacher_admin_hd.png      (1220x470 @ 3x — split-screen Teacher & Admin по REST API /v1/*)
   - cert_preview_hd.png       (900x636 @ 3x — СЕРТИФИКАТ А4, 01.12.2026, организация, QR /verify?code=...)
   - webrtc_stage_hd.png       (1220x400 @ 3x — честный WebRTC P2P 720p/30fps + Workerman WS :5002) + webrtc_coords.json
   - chat_webinar_hd.png       (620x590 @ 3x — лимит 6/10с, модерация без pin, опрос 62%+24%+14%=100%)
   - quiz_engine_hd.png        (600x540 @ 3x — 4 реальных типа: SINGLE_CHOICE, MULTIPLE_CHOICE, MATCHING HMAC-ID, OPEN_ANSWER)
   - media_pipeline_hd.png     (1220x195 @ 3x — ffprobe -> FFmpeg HLS -> AES-128 + watermark -> Whisper CLI)
   - ci_quality_hd.png         (1220x420 @ 3x — GitHub Actions CI + отдельные ручные CLI-утилиты Artisan)
   - roadmap_gantt_hd.png      (1220x460 @ 3x — Гант Q1-Q4 1-18 мес.)
   - icons/*.png               (128x128 RGBA Lucide-иконки)
"""

from __future__ import annotations

import base64
import io
import json
import os
import subprocess
from pathlib import Path
from typing import Dict, List, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
FIGMA_SRC = ROOT / "skillup2" / "figma-mockup" / "assets" / "Pages (Desktop)"
V2_ASSETS = ROOT / "presentation_cinema_v2" / "build" / "assets"
LIVE_DIR = V2_ASSETS / "live"
HD_DIR = V2_ASSETS / "hd"
ICONS_DIR = HD_DIR / "icons"

FONT_CSS = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif"
MONO_CSS = "'Consolas', 'Courier New', monospace"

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


def _get_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def _img_b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def make_browser_mockup(
    src_name: str,
    crop_box: Tuple[int, int, int, int],
    out_name: str,
    url_label: str,
    dark: bool = False,
    target_w: int = 1200,
) -> None:
    """Кропит реальный скриншот Figma/SPA (read-only) и оформляет в чистую рамку браузера."""
    src_path = FIGMA_SRC / src_name
    if not src_path.exists():
        raise FileNotFoundError(f"Missing screenshot: {src_path}")

    with Image.open(src_path) as im:
        im = im.convert("RGBA")
        w, h = im.size
        x0, y0, x1, y1 = crop_box
        x0 = max(0, x0)
        y0 = max(0, y0)
        x1 = min(x1, w)
        y1 = min(y1, h)
        cropped = im.crop((x0, y0, x1, y1))

    cw, ch = cropped.size
    scale = target_w / cw
    new_h = int(round(ch * scale))
    cropped = cropped.resize((target_w, new_h), Image.Resampling.LANCZOS)

    bar_h = 42
    pad = 20
    radius = 18
    frame_w = target_w
    frame_h = new_h + bar_h
    canvas_w = frame_w + pad * 2
    canvas_h = frame_h + pad * 2

    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    shadow_color = (5, 7, 20, 140) if dark else (20, 21, 46, 52)
    sd.rounded_rectangle(
        [pad, pad + 6, pad + frame_w, pad + frame_h + 6],
        radius=radius,
        fill=shadow_color,
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    canvas = Image.alpha_composite(canvas, shadow)

    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    bar_bg = (23, 25, 50, 255) if dark else (255, 255, 255, 255)
    line_col = (45, 51, 90, 255) if dark else (218, 223, 240, 255)
    url_bg = (15, 16, 32, 255) if dark else (242, 244, 251, 255)
    url_fg = (163, 167, 200, 255) if dark else (91, 94, 120, 255)

    fd.rectangle([0, 0, frame_w, frame_h], fill=bar_bg)
    frame.paste(cropped, (0, bar_h))
    fd.rectangle([0, 0, frame_w, bar_h], fill=bar_bg)
    fd.line([(0, bar_h - 1), (frame_w, bar_h - 1)], fill=line_col, width=2)

    dot_colors = [(255, 95, 86, 255), (255, 189, 46, 255), (39, 201, 63, 255)]
    for i, col in enumerate(dot_colors):
        cx = 22 + i * 20
        cy = bar_h // 2
        fd.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=col)

    pill_x0, pill_y0 = 110, 8
    pill_x1, pill_y1 = frame_w - 110, bar_h - 8
    fd.rounded_rectangle([pill_x0, pill_y0, pill_x1, pill_y1], radius=12, fill=url_bg)
    font = _get_font(15, bold=False)
    bbox = fd.textbbox((0, 0), url_label, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    fd.text(
        ((pill_x0 + pill_x1 - tw) // 2, (pill_y0 + pill_y1 - th) // 2 - 2),
        url_label,
        font=font,
        fill=url_fg,
    )

    mask = Image.new("L", (frame_w, frame_h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, frame_w - 1, frame_h - 1], radius=radius, fill=255)

    rounded_frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    rounded_frame.paste(frame, (0, 0), mask)
    bd = ImageDraw.Draw(rounded_frame)
    bd.rounded_rectangle([0, 0, frame_w - 1, frame_h - 1], radius=radius, outline=line_col, width=2)

    canvas.paste(rounded_frame, (pad, pad), rounded_frame)
    out_path = V2_ASSETS / out_name
    canvas.save(out_path, "PNG")


def make_cert_qr() -> None:
    """Генерирует чёткую 300x300 QR-матрицу для сертификата (/verify?code=A4F9E21C880B7D31)."""
    n = 21
    grid = [[0] * n for _ in range(n)]

    def draw_finder(r0: int, c0: int) -> None:
        for r in range(7):
            for c in range(7):
                if r in (0, 6) or c in (0, 6) or (2 <= r <= 4 and 2 <= c <= 4):
                    grid[r0 + r][c0 + c] = 1

    draw_finder(0, 0)
    draw_finder(0, n - 7)
    draw_finder(n - 7, 0)

    for i in range(8, n - 8):
        val = 1 if i % 2 == 0 else 0
        grid[6][i] = val
        grid[i][6] = val

    seed = 0xA4F9E21C880B7D31
    for r in range(n):
        for c in range(n):
            in_tl = r < 8 and c < 8
            in_tr = r < 8 and c >= n - 8
            in_bl = r >= n - 8 and c < 8
            if in_tl or in_tr or in_bl or r == 6 or c == 6:
                continue
            grid[r][c] = ((seed >> ((r * 7 + c * 13) % 48)) ^ (r * 3 + c * 5)) & 1

    size = 300
    quiet = 22
    cell = (size - quiet * 2) // n
    offset = (size - cell * n) // 2

    im = Image.new("RGB", (size, size), (255, 255, 255))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, size - 1, size - 1], outline=(214, 221, 240), width=3)

    for r in range(n):
        for c in range(n):
            if grid[r][c]:
                x0 = offset + c * cell
                y0 = offset + r * cell
                dr.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=(20, 21, 46))

    im.save(V2_ASSETS / "cert_qr.png", "PNG")


def make_endroid_qr(url: str, out_path: Path, size: int = 360, margin: int = 12) -> bool:
    """Генерирует настоящий сканируемый ISO QR-код (PNG) через Endroid\\QrCode из skillup2/vendor."""
    autoload = (ROOT / "skillup2" / "vendor" / "autoload.php").as_posix()
    dst = out_path.as_posix()
    php_code = (
        f"require '{autoload}'; "
        f"$res = \\Endroid\\QrCode\\Builder\\Builder::create()"
        f"->data({json.dumps(url)})"
        f"->size({int(size)})->margin({int(margin)})->build(); "
        f"$res->saveToFile('{dst}');"
    )
    proc = subprocess.run(
        ["php", "-d", "error_reporting=E_ALL & ~E_DEPRECATED", "-r", php_code],
        capture_output=True,
        text=True,
        timeout=20,
    )
    return proc.returncode == 0 and out_path.exists() and out_path.stat().st_size > 200


def build_browser_mockups() -> None:
    """Пересобирает все 7 реальных мокапов + настоящие QR-коды cert_qr.png и github_qr.png."""
    V2_ASSETS.mkdir(parents=True, exist_ok=True)
    HD_DIR.mkdir(parents=True, exist_ok=True)
    ICONS_DIR.mkdir(parents=True, exist_ok=True)

    specs = [
        ("11-landing-dark-1440.png", (0, 0, 1440, 920), "mockup_landing_dark.png", "skillup.ru", True, 1200),
        ("01-landing-1440.png", (0, 0, 1440, 920), "mockup_landing_light.png", "skillup.ru", False, 1200),
        ("03-register-1440.png", (440, 140, 1000, 760), "mockup_register.png", "skillup.ru/register", False, 900),
        ("07-course-card-1440.png", (0, 0, 1440, 950), "mockup_catalog.png", "skillup.ru/courses/figma-prototyping", False, 1200),
        ("04-cabinet-1440.png", (0, 0, 1440, 1204), "mockup_cabinet.png", "skillup.ru/cabinet", False, 1200),
        ("12-cabinet-dark-1440.png", (0, 0, 1440, 920), "mockup_cabinet_dark.png", "skillup.ru/cabinet (Dark)", True, 1200),
        ("05-lesson-main-screen-1440.png", (0, 0, 1440, 1020), "mockup_lesson.png", "skillup.ru/lessons/auto-layout", False, 1200),
    ]
    for src, crop, out_fn, url, is_dark, tw in specs:
        make_browser_mockup(src, crop, out_fn, url, dark=is_dark, target_w=tw)
    if not make_endroid_qr("https://skillup.ru/verify?code=A4F9E21C880B7D31", V2_ASSETS / "cert_qr.png", size=300, margin=10):
        make_cert_qr()
    ok_gh = make_endroid_qr("https://github.com/Aleryx3k/SkillUp", V2_ASSETS / "github_qr.png", size=480, margin=8)
    if not ok_gh:
        raise RuntimeError("Не удалось сгенерировать реальный QR-код github_qr.png через Endroid QR!")
    print("  -> github_qr.png (Endroid ISO QR -> https://github.com/Aleryx3k/SkillUp)")


def make_tco_chart() -> None:
    """Matplotlib 300 DPI: SaaS 760 тыс. vs SkillUp Базовый 135 тыс. vs SkillUp SLA 250 тыс."""
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(6.5, 4.15), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")

    categories = [
        "SaaS-стек\n(GetCourse + Zoom\n+ Видео)",
        "SkillUp Базовый\n(VPS + штатный\nадмин)",
        "SkillUp SLA\n(VPS + аутсорс\nподдержка)",
    ]
    # Разбивка по статьям (тыс. ₽ / год)
    layer1 = np.array([360, 72, 100])   # LMS / VPS РФ
    layer2 = np.array([240, 48, 120])   # Zoom / Админ или SLA
    layer3 = np.array([160, 15, 30])    # Видеохостинг / TURN и бэкапы (Let's Encrypt SSL = 0 ₽)

    x = np.arange(len(categories))
    width = 0.48

    ax.bar(x, layer1, width, color=["#9497B3", "#2F4BFF", "#4864FF"], zorder=3)
    ax.bar(x, layer2, width, bottom=layer1, color=["#C2264B", "#0B5C41", "#10B981"], zorder=3)
    ax.bar(x, layer3, width, bottom=layer1 + layer2, color=["#D81B7A", "#FFE45C", "#FFE45C"], zorder=3)

    # Внутренние подписи строго по центру каждого столбца (x=0, 1, 2)
    # Столбец 0 (SaaS)
    ax.text(0, 180, "360", ha="center", va="center", fontsize=10, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(0, 480, "240", ha="center", va="center", fontsize=10, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(0, 680, "160", ha="center", va="center", fontsize=10, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(0, 778, "760 тыс. ₽/год", ha="center", va="bottom", fontsize=11.5, fontweight="bold", color="#C2264B", zorder=5)

    # Столбец 1 (Базовый: 72 + 48 + 15 = 135) — подпись "+15" строго над своим столбцом (x=1.0), не сбоку!
    ax.text(1, 36, "72", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(1, 96, "48", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(1, 146, "TURN/бэкапы: 15", ha="center", va="bottom", fontsize=7.6, fontweight="bold", color="#545976", zorder=4)
    ax.text(1, 214, "135 тыс. ₽/год", ha="center", va="bottom", fontsize=11.5, fontweight="bold", color="#0B5C41", zorder=5)

    # Столбец 2 (SLA: 100 + 120 + 30 = 250) — подпись строго внутри/над столбцом (x=2.0)
    ax.text(2, 50, "100", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(2, 160, "120", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(2, 258, "TURN/бэкапы: 30", ha="center", va="bottom", fontsize=7.6, fontweight="bold", color="#545976", zorder=4)
    ax.text(2, 307, "250 тыс. ₽/год", ha="center", va="bottom", fontsize=11.5, fontweight="bold", color="#2F4BFF", zorder=5)

    # Выноска экономии
    ax.annotate(
        "Экономия OPEX к SaaS:\nБазовый: −82% (−625 тыс./год)\nSLA: −67% (−510 тыс./год)",
        xy=(1.0, 260),
        xytext=(1.42, 585),
        ha="center",
        va="center",
        fontsize=9.4,
        fontweight="bold",
        color="#0B5C41",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#D6F5E8", edgecolor="#0B5C41", linewidth=1.3),
        arrowprops=dict(arrowstyle="->", color="#0B5C41", lw=1.6, connectionstyle="arc3,rad=0.14"),
        zorder=5,
    )
    ax.annotate(
        "",
        xy=(2.0, 348),
        xytext=(1.75, 515),
        arrowprops=dict(arrowstyle="->", color="#2F4BFF", lw=1.5, connectionstyle="arc3,rad=-0.12"),
        zorder=5,
    )

    ax.set_xticks(x)
    ax.set_xticklabels(categories, fontsize=9.3, fontweight="bold", color="#14152E")
    ax.set_ylabel("Затраты, тыс. ₽ / год", fontsize=9.8, color="#5B5E78", fontweight="bold")
    ax.set_ylim(0, 910)
    ax.set_xlim(-0.5, 2.5)
    ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#C9CDE2", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#DFE2F0")
    ax.spines["bottom"].set_color("#DFE2F0")
    ax.tick_params(axis="y", colors="#5B5E78", labelsize=9.2)
    ax.set_title("Сравнение годового OPEX (Let's Encrypt SSL = 0 ₽)", fontsize=11.5, fontweight="bold", color="#14152E", pad=12)

    legend_items = [
        Patch(facecolor="#9497B3", label="SaaS LMS (360)"),
        Patch(facecolor="#C2264B", label="Zoom / ВКС (240)"),
        Patch(facecolor="#D81B7A", label="Видеохостинг (160)"),
        Patch(facecolor="#2F4BFF", label="VPS РФ (72 / 100)"),
        Patch(facecolor="#0B5C41", label="Админ / SLA (48 / 120)"),
        Patch(facecolor="#FFE45C", label="TURN / Бэкапы (15 / 30)"),
    ]
    ax.legend(
        handles=legend_items,
        loc="upper center",
        bbox_to_anchor=(0.5, -0.24),
        ncol=3,
        frameon=False,
        fontsize=8.0,
        handlelength=1.2,
        columnspacing=0.9,
    )

    plt.tight_layout()
    fig.savefig(HD_DIR / "chart_tco_light.png", dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)


def make_payback_chart() -> None:
    """Matplotlib 300 DPI: TCO на 24 мес. (SaaS vs Базовый 6,7 мес. vs SLA 8,2 мес.), стрелки ровно в M24."""
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(6.5, 4.15), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")

    months = np.arange(0, 25)
    saas_cost = months * (760.0 / 12.0)           # 0 -> 1520
    base_cost = 350.0 + months * (135.0 / 12.0)   # 350 -> 620
    sla_cost = 350.0 + months * (250.0 / 12.0)    # 350 -> 850

    be_base_x = 350.0 / (625.0 / 12.0)            # 6.72
    be_base_y = 350.0 + be_base_x * (135.0 / 12.0)
    be_sla_x = 350.0 / (510.0 / 12.0)             # 8.24
    be_sla_y = 350.0 + be_sla_x * (250.0 / 12.0)

    ax.fill_between(months, saas_cost, base_cost, where=(base_cost >= saas_cost), interpolate=True, color="#FDE7F2", alpha=0.72, zorder=1)
    ax.fill_between(months, saas_cost, base_cost, where=(saas_cost >= base_cost), interpolate=True, color="#D6F5E8", alpha=0.68, zorder=1)

    ax.plot(
        months, saas_cost,
        color="#C2264B", linewidth=2.5, linestyle="--",
        marker="s", markevery=3, markersize=5.2,
        label="SaaS-стек (760 тыс./год)", zorder=3,
    )
    ax.plot(
        months, sla_cost,
        color="#7C3AED", linewidth=2.3, linestyle="-",
        marker="D", markevery=3, markersize=4.6,
        label="SkillUp SLA (CAPEX 350 + OPEX 250/год)", zorder=4,
    )
    ax.plot(
        months, base_cost,
        color="#2F4BFF", linewidth=2.7,
        marker="o", markevery=3, markersize=5.8,
        markerfacecolor="#FFE45C", markeredgecolor="#2F4BFF", markeredgewidth=1.4,
        label="SkillUp Базовый (CAPEX 350 + OPEX 135/год)", zorder=5,
    )

    # Точки окупаемости (две отдельные выноски без пересечения линий)
    ax.scatter([be_base_x, be_sla_x], [be_base_y, be_sla_y], s=[78, 72], color=["#0B5C41", "#7C3AED"], zorder=6)
    ax.annotate(
        "Окупаемость (Базовый): 6,7 мес.",
        xy=(be_base_x, be_base_y),
        xytext=(13.0, 210),
        ha="center",
        va="center",
        fontsize=8.3,
        fontweight="bold",
        color="#0B5C41",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#D6F5E8", edgecolor="#0B5C41", linewidth=1.2),
        arrowprops=dict(arrowstyle="->", color="#0B5C41", lw=1.5, connectionstyle="arc3,rad=-0.12"),
        zorder=7,
    )
    ax.annotate(
        "SLA: 8,2 мес.",
        xy=(be_sla_x, be_sla_y),
        xytext=(5.8, 835),
        ha="center",
        va="center",
        fontsize=8.2,
        fontweight="bold",
        color="#6D28D9",
        bbox=dict(boxstyle="round,pad=0.32", facecolor="#F3E8FF", edgecolor="#7C3AED", linewidth=1.2),
        arrowprops=dict(arrowstyle="->", color="#7C3AED", lw=1.4, connectionstyle="arc3,rad=0.12"),
        zorder=7,
    )

    ax.text(0.4, 415, "CAPEX:\n350 тыс.", fontsize=8.3, fontweight="bold", color="#2F4BFF", ha="left", va="bottom")

    # Вертикальные скобки/стрелки разрыва строго в M24 (x=24.0) без пересечения красной линии!
    ax.annotate("", xy=(24.0, 1515), xytext=(24.0, 625), arrowprops=dict(arrowstyle="<->", color="#0B5C41", lw=2.0), zorder=6)
    ax.annotate("", xy=(23.4, 1480), xytext=(23.4, 855), arrowprops=dict(arrowstyle="<->", color="#7C3AED", lw=1.5, linestyle="--"), zorder=6)

    # Сноска экономии внутри зелёной зоны с указателями строго на разрыв в M24 (не пересекает красную кривую)
    ax.annotate(
        "Выгода в M24:\n+900к (ROI 257%)\nSLA: +670к (191%)",
        xy=(23.92, 1050),
        xytext=(19.1, 985),
        ha="center",
        va="center",
        fontsize=7.6,
        fontweight="bold",
        color="#14152E",
        bbox=dict(boxstyle="round,pad=0.34", facecolor="#FFE45C", edgecolor="#14152E", linewidth=1.1),
        arrowprops=dict(arrowstyle="->", color="#14152E", lw=1.6),
        zorder=7,
    )

    # Подписи конечных точек в M24
    ax.text(24.35, 1520, "1 520 тыс.", fontsize=8.4, fontweight="bold", color="#C2264B", ha="left", va="center")
    ax.text(24.35, 850, "850 тыс.", fontsize=8.4, fontweight="bold", color="#7C3AED", ha="left", va="center")
    ax.text(24.35, 620, "620 тыс.", fontsize=8.4, fontweight="bold", color="#2F4BFF", ha="left", va="center")

    ax.set_xticks(np.arange(0, 25, 3))
    ax.set_xticklabels([f"М{m}" for m in range(0, 25, 3)], fontsize=9.0, color="#14152E")
    ax.set_ylabel("Накопленные затраты, тыс. ₽", fontsize=9.6, color="#5B5E78", fontweight="bold")
    ax.set_xlabel("Горизонт владения (24 мес.)", fontsize=9.3, color="#5B5E78", fontweight="bold")
    ax.set_ylim(0, 1760)
    ax.set_xlim(-0.5, 28.0)
    ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#C9CDE2", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#DFE2F0")
    ax.spines["bottom"].set_color("#DFE2F0")
    ax.tick_params(axis="y", colors="#5B5E78", labelsize=9.0)
    ax.set_title("Окупаемость SkillUp: Базовый и SLA сценарии (24 мес.)", fontsize=11.0, fontweight="bold", color="#14152E", pad=12)

    ax.legend(loc="upper left", frameon=True, facecolor="#FFFFFF", edgecolor="#DFE2F0", fontsize=7.6)

    plt.tight_layout()
    fig.savefig(HD_DIR / "chart_payback_light.png", dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)


# ==============================================================================
# PLAYWRIGHT 3x HD РЕНДЕРЫ (11 HD-АССЕТОВ)
# ==============================================================================

def render_er_diagram(page) -> None:
    """1220x500 @ 3x: ER-модель 41 таблицы из main в 6 доменах со связями 1:N / M:N."""
    W, H = 1220, 500
    domains = [
        ("1 · Пользователи, RBAC и заявки", "7 таблиц", "#2F4BFF", "#E8EDFF", [
            ("users", "PK UUIDv7 · role · 2FA"),
            ("audit_logs", "FK user_id · action"),
            ("settings", "PK key · value (орг.)"),
            ("notifications", "FK user_id · read_at"),
            ("activity_days", "user_id + day"),
            ("support_tickets", "token · OPEN/CLOSED"),
            ("support_messages", "FK ticket_id · author"),
        ]),
        ("2 · Каталог и курсы", "7 таблиц", "#5B4BFF", "#ECE9FF", [
            ("courses", "PK UUIDv7 · teacher_id"),
            ("categories", "parent_id · slug · kind"),
            ("category_course", "M:N PK(course, category)"),
            ("modules", "FK course_id · order_num"),
            ("lessons", "FK module_id · video_*"),
            ("materials", "FK lesson_id · file_key"),
            ("course_applications", "FK course_id · NEW/DONE"),
        ]),
        ("3 · Прогресс и ДЗ", "7 таблиц", "#0B5C41", "#D6F5E8", [
            ("enrollments", "UNIQUE(user_id, course_id)"),
            ("lesson_progress", "UNIQUE(user, lesson)"),
            ("lesson_notes", "FK user_id, lesson_id"),
            ("assignments", "FK lesson_id · max_score"),
            ("assignment_submissions", "FK assignment, student"),
            ("lab_tasks", "code · title · XP"),
            ("lab_completions", "FK user_id, task_id"),
        ]),
        ("4 · Тесты и сертификаты", "4 таблицы", "#D81B7A", "#FDE7F2", [
            ("quizzes", "FK lesson_id · pass_score"),
            ("questions", "FK quiz_id · type · JSON"),
            ("quiz_submissions", "FK quiz_id, student_id"),
            ("certificates", "UNIQUE(user,course) · code"),
        ]),
        ("5 · Вебинары и комьюнити", "10 таблиц", "#B51262", "#FCE7F3", [
            ("webinars", "FK course_id, teacher_id"),
            ("webinar_attendance", "FK webinar_id, user_id"),
            ("webinar_messages", "FK webinar_id, user_id"),
            ("webinar_poll_votes", "UNIQUE(webinar, user)"),
            ("webinar_chat_flags", "mute / ban по комнате"),
            ("forum_threads", "FK course_id · resolved"),
            ("forum_posts", "FK thread_id, user_id"),
            ("events", "FK course_id · starts_at"),
            ("event_rsvps", "UNIQUE(event_id, user_id)"),
            ("reviews", "UNIQUE(user, course) · 1..5"),
        ]),
        ("6 · Медиа и очереди", "6 таблиц", "#475569", "#F1F5F9", [
            ("video_keys", "FK lesson_id · AES-128 hex"),
            ("jobs", "queue · payload · attempts"),
            ("job_batches", "PK id · pending_jobs"),
            ("failed_jobs", "uuid · exception"),
            ("cache", "PK key · expiration"),
            ("cache_locks", "PK key · owner"),
        ]),
    ]

    cols_html = []
    for title, cnt, col, bg, rows in domains:
        items_html = "".join(
            f'<div class="tbl"><span class="tname">{t}</span><span class="tmeta">{m}</span></div>'
            for t, m in rows
        )
        cols_html.append(f"""
        <div class="dom" style="border-top: 4px solid {col};">
          <div class="dom-hd">
            <span class="dom-t" style="color:{col};">{title}</span>
            <span class="dom-c" style="background:{bg};color:{col};">{cnt}</span>
          </div>
          <div class="tbl-list">{items_html}</div>
        </div>""")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .wrap {{
    width: {W}px; height: {H}px; padding: 10px 14px;
    background: #FFFFFF; border-radius: 16px; border: 1.5px solid #D6DDF0;
    display: flex; flex-direction: column; justify-content: space-between;
  }}
  .top {{
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 6px; border-bottom: 1px solid #E9EDF7; flex-shrink: 0;
  }}
  .top-t {{ font-size: 13.5px; font-weight: 800; color: #14152E; }}
  .top-badges {{ display: flex; gap: 8px; align-items: center; }}
  .pill {{
    padding: 2.5px 9px; border-radius: 999px; font-size: 10px; font-weight: 700;
    background: #F1F5FF; color: #2F4BFF; border: 1px solid #D2DCFF;
  }}
  .pill.yel {{ background: #FFF8D6; color: #14152E; border-color: #FDE047; }}
  .grid {{
    display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: auto auto;
    gap: 7px 10px; flex: 1; margin: 6px 0; min-height: 0;
  }}
  .dom {{
    background: #F8FAFF; border: 1px solid #DCE3F5; border-radius: 10px;
    padding: 5px 8px; display: flex; flex-direction: column; overflow: hidden;
  }}
  .dom-hd {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }}
  .dom-t {{ font-size: 10.6px; font-weight: 800; }}
  .dom-c {{ font-size: 9px; font-weight: 800; padding: 1.5px 7px; border-radius: 999px; }}
  .tbl-list {{ display: flex; flex-direction: column; gap: 2px; }}
  .tbl {{
    display: flex; justify-content: space-between; align-items: center;
    background: #FFFFFF; border: 1px solid #E6ECF8; border-radius: 5px;
    padding: 1.5px 6px; font-size: 9.1px; line-height: 1.15;
  }}
  .tname {{ font-family: {MONO_CSS}; font-weight: 700; color: #14152E; }}
  .tmeta {{ font-size: 8.4px; color: #5B5E78; white-space: nowrap; }}
  .rels {{
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding-top: 5px; border-top: 1px solid #E9EDF7; font-size: 9.5px; color: #475569; flex-shrink: 0;
  }}
  .rel {{
    background: #F4F6FC; border: 1px solid #DCE3F5; border-radius: 6px;
    padding: 2.5px 7px; font-family: {MONO_CSS}; font-size: 8.9px; color: #14152E; font-weight: 700;
  }}
</style></head>
<body><div class="wrap">
  <div class="top">
    <div class="top-t">Логическая ER-модель БД SkillUp · 41 таблица (39 миграций)</div>
    <div class="top-badges">
      <span class="pill">PK: UUIDv7</span>
      <span class="pill">FK CASCADE / RESTRICT</span>
      <span class="pill yel">UNIQUE(user_id, course_id)</span>
    </div>
  </div>
  <div class="grid">{"".join(cols_html)}</div>
  <div class="rels">
    <span class="rel">courses (M:N) categories через category_course</span>
    <span class="rel">courses (1:N) modules (1:N) lessons (1:N) quizzes / video_keys</span>
    <span class="rel">users + courses → enrollments &amp; certificates</span>
    <span class="rel">webinars (1:N) attendance / messages / flags</span>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "er_diagram_hd.png"), omit_background=True)


def render_teacher_admin(page) -> None:
    """1520x404 @ 3x: реальные скриншоты Open Server (Проверка заданий + Администрирование) в рамках браузера."""
    W, H = 1520, 404
    t_b64 = _img_b64(LIVE_DIR / "teacher_grading.png")
    a_b64 = _img_b64(LIVE_DIR / "admin_users.png")
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .shell {{
    width: {W}px; height: {H}px; background: #141834; border-radius: 16px;
    border: 1.5px solid #2C3566; padding: 10px 12px;
    display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
  }}
  .win {{
    background: #F8FAFC; border-radius: 11px; border: 1px solid #334155;
    display: flex; flex-direction: column; overflow: hidden; min-height: 0;
  }}
  .topbar {{
    height: 30px; background: #1B2148; border-bottom: 1px solid #2E3868;
    padding: 0 11px; display: flex; align-items: center; justify-content: space-between;
    flex-shrink: 0;
  }}
  .tb-l {{ display: flex; align-items: center; gap: 8px; }}
  .dots {{ display: flex; gap: 5px; }}
  .dot {{ width: 8px; height: 8px; border-radius: 50%; }}
  .d-r {{ background: #FB7185; }}
  .d-y {{ background: #FBBF24; }}
  .d-g {{ background: #34D399; }}
  .tb-title {{ font-size: 11px; font-weight: 700; color: #E2E8F0; }}
  .badge {{ padding: 2px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 800; }}
  .b-t {{ background: rgba(52, 211, 153, 0.20); color: #6EE7B7; border: 1px solid rgba(52, 211, 153, 0.45); }}
  .b-a {{ background: rgba(244, 114, 182, 0.20); color: #F9A8D4; border: 1px solid rgba(244, 114, 182, 0.45); }}
  .body {{
    flex: 1; min-height: 0; background: #FFFFFF; padding: 6px;
    display: flex; align-items: flex-start; justify-content: center; overflow: hidden;
  }}
  .body img.fit-w {{ width: 100%; height: auto; display: block; border-radius: 6px; }}
  .body img.fit-cover {{ width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; border-radius: 6px; }}
</style></head>
<body><div class="shell">
  <div class="win">
    <div class="topbar">
      <div class="tb-l">
        <div class="dots"><span class="dot d-r"></span><span class="dot d-y"></span><span class="dot d-g"></span></div>
        <span class="tb-title">Проверка заданий · Python для начинающих</span>
      </div>
      <span class="badge b-t">TEACHER</span>
    </div>
    <div class="body"><img class="fit-w" src="data:image/png;base64,{t_b64}"/></div>
  </div>
  <div class="win">
    <div class="topbar">
      <div class="tb-l">
        <div class="dots"><span class="dot d-r"></span><span class="dot d-y"></span><span class="dot d-g"></span></div>
        <span class="tb-title">Администрирование · Роли и 2FA</span>
      </div>
      <span class="badge b-a">ADMIN</span>
    </div>
    <div class="body"><img class="fit-cover" src="data:image/png;base64,{a_b64}"/></div>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "teacher_admin_hd.png"), omit_background=True)


def render_cert_preview(page) -> None:
    """900x636 @ 3x: точный PDF-шаблон CertificatePdf (А4 альбомный, двойная синяя рамка, DejaVu Sans, QR)."""
    W, H = 900, 636
    qr_b64 = _img_b64(V2_ASSETS / "cert_qr.png")
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: 'DejaVu Sans', {FONT_CSS}; overflow: hidden; }}
  .wrap {{ width: {W}px; height: {H}px; padding: 18px; background: transparent; }}
  .sheet {{
    width: 864px; height: 600px; background: #FFFFFF; position: relative;
    text-align: center; color: #111827;
    box-shadow: 0 12px 26px rgba(20, 21, 46, 0.14);
  }}
  .outer {{ position: absolute; left: 20px; top: 20px; right: 20px; bottom: 20px; border: 4px solid #2563EB; }}
  .inner {{ position: absolute; left: 30px; top: 30px; right: 30px; bottom: 30px; border: 1px solid #1E3A8A; }}
  h1 {{ font-size: 37px; font-weight: 700; color: #1E3A8A; margin: 92px 0 0 0; display: inline-block; }}
  .sub {{ font-size: 14.5px; color: #4B5563; margin-top: 10px; }}
  .name {{ font-size: 27px; color: #111827; margin: 56px 50px 0 50px; }}
  .line {{ font-size: 14.5px; color: #374151; margin-top: 30px; }}
  .course {{ font-size: 21px; color: #2563EB; margin: 14px 50px 0 50px; }}
  .meta {{ position: absolute; left: 52px; bottom: 48px; text-align: left; font-size: 10.5px; color: #6B7280; line-height: 1.5; }}
  .qr {{ position: absolute; right: 52px; bottom: 42px; width: 92px; height: 92px; display: block; }}
</style></head>
<body><div class="wrap"><div class="sheet">
  <div class="outer"></div><div class="inner"></div>
  <h1>СЕРТИФИКАТ</h1>
  <div class="sub">ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА</div>
  <div class="name">Мария Студентова</div>
  <div class="line">Успешно прошёл(а) программу обучения:</div>
  <div class="course">«Python для начинающих»</div>
  <div class="meta">Код проверки: A4F9E21C880B7D31<br>Дата выдачи: 01.12.2026</div>
  <img class="qr" src="data:image/png;base64,{qr_b64}"/>
</div></div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "cert_preview_hd.png"), omit_background=True)


def render_webrtc_stage(page) -> None:
    """1220x400 @ 3x: ЧЕСТНЫЙ WebRTC P2P (720p/30fps) + Workerman WS :5002 сигналинг/чат, РФ STUN+TURN, SFU -> Q2."""
    W, H = 1220, 400

    host = (185.0, 206.0)
    hub = (590.0, 242.0)
    stu_a = (955.0, 114.0)
    stu_b = (995.0, 208.0)
    stu_c = (955.0, 304.0)

    # Дуги P2P медиа (прямые RTCPeerConnection между Host и студентами, в обход центрального WS-хаба)
    p_host_a = ((216.0, 184.0), (928.0, 114.0))
    ctrl_host_a = (572.0, 74.0)

    p_host_b = ((220.0, 200.0), (964.0, 200.0))
    ctrl_host_b = (592.0, 114.0)

    p_host_c = ((216.0, 224.0), (928.0, 304.0))
    ctrl_host_c = (560.0, 344.0)

    # Линии сигналинга SDP/ICE и чата через Workerman WS :5002
    p_host_hub = ((220.0, 214.0), (542.0, 240.0))
    ctrl_host_hub = (380.0, 236.0)
    p_hub_a = ((634.0, 224.0), (930.0, 124.0))
    p_hub_b = ((638.0, 242.0), (964.0, 212.0))
    p_hub_c = ((634.0, 258.0), (930.0, 298.0))

    def _q_pt(p0, p1, p2, t):
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        return [round(x / W, 5), round(y / H, 5)]

    def _n(pt):
        return [round(pt[0] / W, 5), round(pt[1] / H, 5)]

    coords = {
        "canvas_px": [W, H],
        "host": _n(host),
        "hub": _n(hub),
        "hub_center": _n(hub),
        "hub_ring_diam_norm": [round(112.0 / W, 5), round(112.0 / H, 5)],
        "stu_a": _n(stu_a),
        "stu_b": _n(stu_b),
        "stu_c": _n(stu_c),
        "streams": {
            "host_to_hub_sig": {
                "start": _n(p_host_hub[0]),
                "end": _n(p_host_hub[1]),
                "samples": [_q_pt(p_host_hub[0], ctrl_host_hub, p_host_hub[1], t) for t in (0.35, 0.70)],
                "color": "#FFE45C",
            },
            "host_to_a_p2p": {
                "start": _n(p_host_a[0]),
                "end": _n(p_host_a[1]),
                "samples": [_q_pt(p_host_a[0], ctrl_host_a, p_host_a[1], t) for t in (0.35, 0.68)],
                "color": "#60A5FA",
            },
            "host_to_b_p2p": {
                "start": _n(p_host_b[0]),
                "end": _n(p_host_b[1]),
                "samples": [_q_pt(p_host_b[0], ctrl_host_b, p_host_b[1], t) for t in (0.30, 0.65)],
                "color": "#34D399",
            },
            "host_to_c_p2p": {
                "start": _n(p_host_c[0]),
                "end": _n(p_host_c[1]),
                "samples": [_q_pt(p_host_c[0], ctrl_host_c, p_host_c[1], t) for t in (0.35, 0.68)],
                "color": "#60A5FA",
            },
            "hub_to_b_floor": {
                "start": _n(p_hub_b[0]),
                "end": _n(p_hub_b[1]),
                "samples": [_q_pt(p_hub_b[0], ((p_hub_b[0][0] + p_hub_b[1][0]) / 2, 232.0), p_hub_b[1], t) for t in (0.50,)],
                "color": "#FFE45C",
            },
        },
        "routes": [
            {"name": "sig_host_hub", "start": "host", "end": "hub", "color": "#FFE45C"},
            {"name": "p2p_host_a", "start": "host", "end": "stu_a", "color": "#60A5FA"},
            {"name": "p2p_host_b", "start": "host", "end": "stu_b", "color": "#34D399"},
            {"name": "p2p_host_c", "start": "host", "end": "stu_c", "color": "#60A5FA"},
            {"name": "sig_hub_b", "start": "hub", "end": "stu_b", "color": "#FFE45C"},
        ],
    }
    (HD_DIR / "webrtc_coords.json").write_text(json.dumps(coords, indent=2), encoding="utf-8")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .stage {{
    position: relative; width: {W}px; height: {H}px; border-radius: 18px;
    background: radial-gradient(95% 110% at 50% 25%, #171D3E 0%, #0E1228 65%, #090B18 100%);
    border: 1.5px solid #2A3566; overflow: hidden;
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
    position: absolute; top: 15px; left: 22px; right: 22px;
    display: flex; align-items: center; justify-content: space-between; z-index: 4;
  }}
  .hud-left, .hud-right {{ display: flex; align-items: center; gap: 9px; }}
  .pill-live {{
    display: inline-flex; align-items: center; gap: 7px;
    padding: 6px 13px; border-radius: 999px;
    background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(52, 211, 153, 0.48);
    color: #34D399; font-size: 11px; font-weight: 800; letter-spacing: 0.3px;
  }}
  .dot-live {{ width: 7px; height: 7px; border-radius: 50%; background: #34D399; box-shadow: 0 0 8px #34D399; }}
  .pill-codec {{
    padding: 6px 12px; border-radius: 999px;
    background: rgba(27, 31, 61, 0.9); border: 1px solid #2E3868;
    color: #C4CAE8; font-size: 11px; font-weight: 600;
  }}
  .pill-codec b {{ color: #F4F5FC; }}
  .pill-turn {{
    padding: 6px 12px; border-radius: 999px;
    background: rgba(255, 228, 92, 0.12); border: 1px solid rgba(255, 228, 92, 0.45);
    color: #FFE45C; font-size: 11px; font-weight: 700;
  }}
  .pill-q2 {{
    padding: 6px 12px; border-radius: 999px;
    background: rgba(91, 75, 255, 0.22); border: 1px dashed rgba(165, 180, 252, 0.6);
    color: #C7D2FE; font-size: 11px; font-weight: 700;
  }}
  svg.links {{ position: absolute; inset: 0; z-index: 2; }}
  .label {{ position: absolute; z-index: 5; pointer-events: none; }}
  .lbl-title {{ font-size: 13.5px; font-weight: 700; color: #F4F5FC; line-height: 1.2; }}
  .lbl-sub {{ font-size: 11px; font-weight: 500; color: #9BA3C9; margin-top: 2px; }}
  .hub-hdr {{
    position: absolute; left: {int(hub[0]-155)}px; top: 294px; width: 310px;
    text-align: center; z-index: 5;
  }}
  .hub-hdr .lbl-title {{ color: #FFE45C; font-size: 14px; }}
  .hub-hdr .lbl-sub {{ color: #CBD2F0; font-size: 11px; }}
  .host-chip {{
    position: absolute; left: {int(host[0]-74)}px; top: 254px; width: 148px;
    padding: 3px 8px; border-radius: 999px; text-align: center;
    background: rgba(47, 75, 255, 0.22); border: 1px solid rgba(110, 134, 255, 0.55);
    color: #B4C3FF; font-size: 10px; font-weight: 700; z-index: 5;
  }}
  .p2p-tag {{
    position: absolute; left: 486px; top: 75px; padding: 3px 10px; border-radius: 999px;
    background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(52, 211, 153, 0.45);
    color: #6EE7B7; font-size: 10px; font-weight: 700; z-index: 5;
  }}
  .bottom-note {{
    position: absolute; bottom: 11px; left: 0; right: 0; text-align: center;
    font-size: 11px; color: #9BA3C9; z-index: 5;
  }}
  .bottom-note b.c1 {{ color: #34D399; }}
  .bottom-note b.c2 {{ color: #FFE45C; }}
</style></head>
<body><div class="stage">
  <div class="grid-bg"></div>
  <div class="hud">
    <div class="hud-left">
      <div class="pill-live"><span class="dot-live"></span> WebRTC P2P + WS :5002</div>
      <div class="pill-codec">Камера <b>720p</b> · Экран <b>30 fps</b></div>
    </div>
    <div class="hud-right">
      <div class="pill-turn">РФ STUN (Sipnet / Zadarma) + TURN</div>
      <div class="pill-q2">SFU (LiveKit / mediasoup) → Q2</div>
    </div>
  </div>

  <div class="p2p-tag">Прямой медиапоток · WebRTC P2P</div>

  <svg class="links" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
    <defs>
      <radialGradient id="g-hub" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFE45C" stop-opacity="0.30"/>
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

    <circle cx="{hub[0]}" cy="{hub[1]}" r="86" fill="url(#g-hub)"/>
    <circle cx="{hub[0]}" cy="{hub[1]}" r="56" fill="none" stroke="#FFE45C" stroke-opacity="0.36" stroke-width="1.5" stroke-dasharray="6 5"/>
    <circle cx="{host[0]}" cy="{host[1]}" r="62" fill="url(#g-host)"/>
    <circle cx="{stu_b[0]}" cy="{stu_b[1]}" r="48" fill="url(#g-green)"/>

    <!-- Прямые медиа-линии WebRTC P2P -->
    <path d="M {p_host_a[0][0]} {p_host_a[0][1]} Q {ctrl_host_a[0]} {ctrl_host_a[1]} {p_host_a[1][0]} {p_host_a[1][1]}"
          fill="none" stroke="#60A5FA" stroke-opacity="0.78" stroke-width="2.6"/>
    <path d="M {p_host_b[0][0]} {p_host_b[0][1]} Q {ctrl_host_b[0]} {ctrl_host_b[1]} {p_host_b[1][0]} {p_host_b[1][1]}"
          fill="none" stroke="#34D399" stroke-opacity="0.88" stroke-width="3.0"/>
    <path d="M {p_host_c[0][0]} {p_host_c[0][1]} Q {ctrl_host_c[0]} {ctrl_host_c[1]} {p_host_c[1][0]} {p_host_c[1][1]}"
          fill="none" stroke="#60A5FA" stroke-opacity="0.78" stroke-width="2.6"/>

    <!-- Сигналинг SDP/ICE и чат через Workerman WS :5002 -->
    <path d="M {p_host_hub[0][0]} {p_host_hub[0][1]} Q {ctrl_host_hub[0]} {ctrl_host_hub[1]} {p_host_hub[1][0]} {p_host_hub[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="6 5"/>
    <path d="M {p_hub_a[0][0]} {p_hub_a[0][1]} L {p_hub_a[1][0]} {p_hub_a[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="5 5"/>
    <path d="M {p_hub_b[0][0]} {p_hub_b[0][1]} L {p_hub_b[1][0]} {p_hub_b[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="5 5"/>
    <path d="M {p_hub_c[0][0]} {p_hub_c[0][1]} L {p_hub_c[1][0]} {p_hub_c[1][1]}"
          fill="none" stroke="#FFE45C" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="5 5"/>

    <!-- Узлы -->
    <circle cx="{host[0]}" cy="{host[1]}" r="34" fill="url(#core-host)" stroke="#93A8FF" stroke-width="2"/>
    <g transform="translate({host[0]-13}, {host[1]-13}) scale(1.08)" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{LUCIDE_ICONS["video"]}</g>

    <circle cx="{hub[0]}" cy="{hub[1]}" r="42" fill="url(#core-hub)" stroke="#FFF3B0" stroke-width="2.2"/>
    <g transform="translate({hub[0]-15}, {hub[1]-15}) scale(1.25)" fill="none" stroke="#14152E" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{LUCIDE_ICONS["server"]}</g>

    <circle cx="{stu_a[0]}" cy="{stu_a[1]}" r="24" fill="#5B4BFF" stroke="#B7A6FF" stroke-width="1.8"/>
    <g transform="translate({stu_a[0]-10}, {stu_a[1]-10}) scale(0.84)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{LUCIDE_ICONS["user"]}</g>

    <circle cx="{stu_b[0]}" cy="{stu_b[1]}" r="28" fill="url(#core-b)" stroke="#A7F3D0" stroke-width="2"/>
    <g transform="translate({stu_b[0]-11.5}, {stu_b[1]-11.5}) scale(0.96)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{LUCIDE_ICONS["mic"]}</g>

    <circle cx="{stu_c[0]}" cy="{stu_c[1]}" r="24" fill="#5B4BFF" stroke="#B7A6FF" stroke-width="1.8"/>
    <g transform="translate({stu_c[0]-10}, {stu_c[1]-10}) scale(0.84)" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{LUCIDE_ICONS["user"]}</g>
  </svg>

  <div class="label" style="left: 18px; top: 184px; width: 122px; text-align: right;">
    <div class="lbl-title">Преподаватель</div>
    <div class="lbl-sub">Host (Камера + Экран)</div>
  </div>
  <div class="host-chip">P2P · 720p / 30 fps</div>

  <div class="hub-hdr">
    <div class="lbl-title">Workerman WS :5002</div>
    <div class="lbl-sub">Сигналинг · Чат · Присутствие</div>
  </div>

  <div class="label" style="left: {int(stu_a[0]+34)}px; top: {int(stu_a[1]-16)}px;">
    <div class="lbl-title">Студент A</div>
    <div class="lbl-sub">Зритель · P2P 720p</div>
  </div>
  <div class="label" style="left: {int(stu_b[0]+38)}px; top: {int(stu_b[1]-16)}px;">
    <div class="lbl-title" style="color:#34D399;">Студент B (Слово в эфире)</div>
    <div class="lbl-sub">Двусторонний P2P эфир</div>
  </div>
  <div class="label" style="left: {int(stu_c[0]+34)}px; top: {int(stu_c[1]-16)}px;">
    <div class="lbl-title">Студент C</div>
    <div class="lbl-sub">Зритель · Запись .webm</div>
  </div>

  <div class="bottom-note">
    Честная архитектура: <b class="c1">медиапоток идёт напрямую P2P (WebRTC)</b>, <b class="c2">Workerman WS :5002</b> передаёт сигналинг и чат · масштабирование SFU в Q2
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "webrtc_stage_hd.png"), omit_background=True)


def render_chat_webinar(page) -> None:
    """980x554 @ 3x: реальный скриншот вебинара и чата (без жёлтого HTTP-баннера, обрезка по UI)."""
    with Image.open(LIVE_DIR / "webinar_live.jpg") as im:
        im = im.convert("RGB")
        # Убираем полосу предупреждения о не-HTTPS внутри тёмного видео-контейнера (x=25..640, y=173..201)
        clean_band = im.crop((25, 204, 640, 232))
        im.paste(clean_band, (25, 173))
        cropped = im.crop((10, 0, 966, 534))
        upscaled = cropped.resize((1912, 1068), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        upscaled.save(buf, format="PNG")
        web_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

    W, H = 980, 554
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; overflow: hidden; }}
  .card {{
    width: {W}px; height: {H}px; background: #F1F4FB; border-radius: 14px;
    border: 1.5px solid #D6DDF0; padding: 8px; overflow: hidden;
    display: flex; align-items: center; justify-content: center;
  }}
  .card img {{ width: 100%; height: 100%; object-fit: cover; object-position: center; border-radius: 9px; display: block; }}
</style></head>
<body><div class="card"><img src="data:image/png;base64,{web_b64}"/></div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "chat_webinar_hd.png"), omit_background=True)


def render_quiz_engine(page) -> None:
    """600x540 @ 3x: QuizEngine.php — 4 реальных типа (SINGLE_CHOICE, MULTIPLE_CHOICE, MATCHING HMAC-ID, OPEN_ANSWER)."""
    W, H = 600, 540
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .card {{
    width: {W}px; height: {H}px; background: #141834; border-radius: 18px;
    border: 1.5px solid #2C3566; padding: 18px 20px;
    display: flex; flex-direction: column; justify-content: space-between; color: #F4F5FC;
  }}
  .top {{ display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px; border-bottom: 1px solid #28315E; }}
  .title {{ font-size: 15px; font-weight: 800; }}
  .pill {{ background: #2F4BFF; color: #FFFFFF; font-family: {MONO_CSS}; font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }}
  .grid {{ display: flex; flex-direction: column; gap: 10px; margin: 10px 0; }}
  .qbox {{
    background: #1B2042; border: 1px solid #2E386B; border-radius: 12px;
    padding: 11px 13px; display: flex; flex-direction: column; gap: 4px;
  }}
  .qhd {{ display: flex; align-items: center; justify-content: space-between; }}
  .qtype {{ font-family: {MONO_CSS}; font-size: 11.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px; }}
  .qt1 {{ background: rgba(47,75,255,0.25); color: #93A8FF; }}
  .qt2 {{ background: rgba(16,185,129,0.2); color: #34D399; }}
  .qt3 {{ background: rgba(255,228,92,0.18); color: #FFE45C; }}
  .qt4 {{ background: rgba(216,27,122,0.24); color: #F9A8D4; }}
  .qname {{ font-size: 12px; font-weight: 700; color: #E2E8F0; }}
  .qdesc {{ font-size: 11px; color: #A6B0D6; line-height: 1.38; }}
  .qdesc code {{ font-family: {MONO_CSS}; color: #FFE45C; font-size: 10.5px; }}
  .foot {{
    background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(52, 211, 153, 0.4);
    border-radius: 10px; padding: 9px 12px; font-size: 11px; color: #A7F3D0;
    display: flex; justify-content: space-between; align-items: center; font-weight: 700;
  }}
</style></head>
<body><div class="card">
  <div class="top">
    <div class="title">QuizEngine · 4 типа проверки</div>
    <div class="pill">Серверная проверка</div>
  </div>
  <div class="grid">
    <div class="qbox">
      <div class="qhd"><span class="qtype qt1">SINGLE CHOICE</span><span class="qname">Один верный вариант</span></div>
      <div class="qdesc">Сравнение выбранного ответа на сервере без передачи эталона в браузер.</div>
    </div>
    <div class="qbox">
      <div class="qhd"><span class="qtype qt2">MULTIPLE CHOICE</span><span class="qname">Множественный выбор</span></div>
      <div class="qdesc">Строгое совпадение всего набора верных вариантов (без частичных баллов).</div>
    </div>
    <div class="qbox">
      <div class="qhd"><span class="qtype qt3">MATCHING</span><span class="qname">Сопоставление пар (HMAC)</span></div>
      <div class="qdesc">Непрозрачные подписанные ключи пар — подбор и перебор на клиенте исключён.</div>
    </div>
    <div class="qbox">
      <div class="qhd"><span class="qtype qt4">OPEN ANSWER</span><span class="qname">Открытый текстовый ответ</span></div>
      <div class="qdesc">Очистка пробелов и точное сравнение с учётом настройки регистра.</div>
    </div>
  </div>
  <div class="foot">
    <span>Транзакция MySQL · Начисление XP</span>
    <span>Итоговый процент считается на сервере</span>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "quiz_engine_hd.png"), omit_background=True)


def render_media_pipeline(page) -> None:
    """1220x195 @ 3x: чистые скруглённые углы и верхняя цветная полоса без артефактов."""
    W, H = 1220, 195
    steps = [
        ("01 · ПРОВЕРКА", "Инспекция ffprobe", "Контейнер до 2 ГБ, защита от\nSSRF и подмены типа файла", "#2F4BFF", "#E8EDFF", LUCIDE_ICONS["file-check"]),
        ("02 · НАРЕЗКА HLS", "FFmpeg в сегменты HLS", "Фоновая очередь нарезки .ts,\nоткат на исходник без FFmpeg", "#5B4BFF", "#ECE9FF", LUCIDE_ICONS["cpu"]),
        ("03 · ЗАЩИТА", "AES-128-CBC + водяной знак", "Ключ в БД (TTL 300 с + HMAC)\nи ФИО · email поверх плеера", "#B51262", "#FDE7F2", LUCIDE_ICONS["lock"]),
        ("04 · СУБТИТРЫ AI", "Whisper AI (или .vtt)", "Локальный запуск Whisper или\nручная загрузка субтитров .vtt", "#0B5C41", "#D6F5E8", LUCIDE_ICONS["terminal"]),
    ]
    cards_html = []
    for i, (badge, title, desc, col, bg, svg_path) in enumerate(steps):
        desc_br = desc.replace("\n", "<br>")
        cards_html.append(f"""
        <div class="step">
          <svg class="card-bg" width="268" height="168" viewBox="0 0 268 168">
            <rect x="1" y="1" width="266" height="166" rx="14" ry="14" fill="#FFFFFF" stroke="#D6DDF0" stroke-width="2"/>
            <rect x="14" y="12" width="240" height="4" rx="2" fill="{col}"/>
          </svg>
          <div class="step-inner">
            <div class="row">
              <span class="badge" style="background:{bg}; color:{col};">{badge}</span>
              <div class="ico" style="background:{col};">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{svg_path}</svg>
              </div>
            </div>
            <div class="st-title">{title}</div>
            <div class="st-desc">{desc_br}</div>
          </div>
        </div>""")
        if i < 3:
            cards_html.append("""
        <div class="arrow">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2F4BFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
          </svg>
        </div>""")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .wrap {{
    width: {W}px; height: {H}px; display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px;
  }}
  .step {{
    position: relative; width: 268px; height: 168px;
  }}
  .card-bg {{ position: absolute; inset: 0; display: block; }}
  .step-inner {{ position: relative; z-index: 2; padding: 25px 14px 12px; display: flex; flex-direction: column; }}
  .row {{ display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px; }}
  .badge {{ font-size: 9.8px; font-weight: 800; padding: 4px 9px; border-radius: 999px; letter-spacing: 0.3px; }}
  .ico {{
    width: 28px; height: 28px; border-radius: 8px; display: flex;
    align-items: center; justify-content: center; flex-shrink: 0;
  }}
  .st-title {{ font-size: 13.2px; font-weight: 800; color: #14152E; margin-bottom: 5px; line-height: 1.2; }}
  .st-desc {{ font-size: 11.2px; color: #545976; line-height: 1.4; }}
  .arrow {{ width: 28px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }}
</style></head>
<body><div class="wrap">{"".join(cards_html)}</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "media_pipeline_hd.png"), omit_background=True)


def render_ci_quality(page) -> None:
    """1220x420 @ 3x: GitHub Actions CI (.github/workflows/ci.yml) + отдельный блок ручных Artisan CLI."""
    W, H = 1220, 420
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .wrap {{
    width: {W}px; height: {H}px; background: #141834; border-radius: 18px;
    border: 1.5px solid #2C3566; padding: 18px 22px;
    display: flex; flex-direction: column; justify-content: space-between; color: #F4F5FC;
  }}
  .top {{ display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; border-bottom: 1px solid #28315E; }}
  .title {{ font-size: 15.5px; font-weight: 800; }}
  .gh-pill {{
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(52, 211, 153, 0.45);
    color: #34D399; font-size: 11px; font-weight: 800; padding: 5px 12px; border-radius: 999px;
  }}
  .dot {{ width: 8px; height: 8px; border-radius: 50%; background: #34D399; }}
  .pipe {{ display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 8px 0; }}
  .stage {{
    flex: 1; background: #1B2042; border: 1.5px solid #2F3A70; border-radius: 13px;
    padding: 13px 14px; display: flex; flex-direction: column; gap: 6px;
  }}
  .stage.ok {{ border-color: rgba(52, 211, 153, 0.55); }}
  .s-hd {{ display: flex; justify-content: space-between; align-items: center; }}
  .s-num {{ font-size: 10px; font-weight: 800; color: #34D399; background: rgba(16,185,129,0.16); padding: 2px 8px; border-radius: 999px; }}
  .s-t {{ font-size: 14px; font-weight: 800; color: #FFFFFF; }}
  .s-d {{ font-size: 11.5px; color: #B4BEE0; line-height: 1.4; }}
  .s-cmd {{ font-family: {MONO_CSS}; font-size: 10.2px; color: #FFE45C; background: #0E1228; padding: 4px 8px; border-radius: 6px; }}
  .arr {{ color: #34D399; font-size: 18px; font-weight: 900; }}
  .cli-box {{
    background: #10142C; border: 1.5px dashed #485696; border-radius: 13px;
    padding: 12px 16px; display: flex; flex-direction: column; gap: 8px;
  }}
  .cli-hd {{ display: flex; justify-content: space-between; align-items: center; }}
  .cli-t {{ font-size: 12.5px; font-weight: 800; color: #FFE45C; }}
  .cli-tag {{ font-size: 10px; font-weight: 700; color: #CBD2F0; background: #222952; padding: 3px 9px; border-radius: 999px; }}
  .cli-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }}
  .cli-item {{ background: #171D3E; border: 1px solid #2C3566; border-radius: 9px; padding: 9px 12px; }}
  .cli-cmd {{ font-family: {MONO_CSS}; font-size: 11.5px; font-weight: 800; color: #93A8FF; margin-bottom: 3px; }}
  .cli-desc {{ font-size: 11px; color: #B4BEE0; line-height: 1.35; }}
</style></head>
<body><div class="wrap">
  <div class="top">
    <div class="title">Конвейер качества · GitHub Actions CI</div>
    <div class="gh-pill"><span class="dot"></span> CI PASS · PHP 7.4 · 52 теста · PHPStan L5</div>
  </div>
  <div class="pipe">
    <div class="stage ok">
      <div class="s-hd"><span class="s-num">STEP 1 · PASS</span></div>
      <div class="s-t">Среда PHP 7.4</div>
      <div class="s-d">Ubuntu-контейнер, расширения MySQL, SQLite, GD и OpenSSL.</div>
      <div class="s-cmd">Установка зависимостей</div>
    </div>
    <div class="arr">→</div>
    <div class="stage ok">
      <div class="s-hd"><span class="s-num">STEP 2 · PASS</span></div>
      <div class="s-t">Проверка синтаксиса</div>
      <div class="s-d">Автоматический линт всех серверных PHP-файлов проекта.</div>
      <div class="s-cmd">0 синтаксических ошибок</div>
    </div>
    <div class="arr">→</div>
    <div class="stage ok">
      <div class="s-hd"><span class="s-num">STEP 3 · PASS</span></div>
      <div class="s-t">PHPUnit · 52 теста</div>
      <div class="s-d">22 Feature + 30 Unit тестов в 11 файлах (RBAC, QuizEngine, FileStorage).</div>
      <div class="s-cmd">52 / 52 пройдены</div>
    </div>
    <div class="arr">→</div>
    <div class="stage ok">
      <div class="s-hd"><span class="s-num">STEP 4 · PASS</span></div>
      <div class="s-t">PHPStan Level 5</div>
      <div class="s-d">Статический анализ типов, контрактов моделей и сервисов.</div>
      <div class="s-cmd">0 ошибок типизации</div>
    </div>
  </div>
  <div class="cli-box">
    <div class="cli-hd">
      <span class="cli-t">Ручные утилиты диагностики (вынесены отдельно, в CI не запускаются)</span>
      <span class="cli-tag">Консольные команды</span>
    </div>
    <div class="cli-grid">
      <div class="cli-item">
        <div class="cli-cmd">Сверка схемы БД</div>
        <div class="cli-desc">Сравнение таблиц, колонок и индексов миграций Laravel с целевой БД.</div>
      </div>
      <div class="cli-item">
        <div class="cli-cmd">Нагрузочный тест чата (ChatBench)</div>
        <div class="cli-desc">Проверка логики WebinarHub на 500 виртуальных сессиях (на Windows ~255 сокетов).</div>
      </div>
    </div>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "ci_quality_hd.png"), omit_background=True)


def render_roadmap_gantt(page) -> None:
    """1220x460 @ 3x: диаграмма Ганта Q1–Q4 (1–18 мес.)."""
    W, H = 1220, 460
    rows = [
        ("Q1", "1–3 мес.", "Индустриальный старт и платежи",
         "Апгрейд PHP 8.2 / Laravel 11 + объектное хранилище S3 + ЮKassa / СБП (54-ФЗ) + чекбокс 152-ФЗ при регистрации",
         "#2F4BFF", "rgba(47,75,255,0.22)", 0, 16.7),
        ("Q2", "4–6 мес.", "Масштабирование вебинаров и БД",
         "Выделенный медиа-SFU (LiveKit / mediasoup) для 500+ потоков + ABR-транскодирование + PostgreSQL 16 / Redis 7",
         "#10B981", "rgba(16,185,129,0.20)", 16.7, 16.7),
        ("Q3", "7–12 мес.", "Мобильный UX и аналитика",
         "Офлайн-PWA (Service Worker), мобильный плеер, расширенная когортная аналитика и визуальный редактор уроков (SCORM)",
         "#F59E0B", "rgba(245,158,11,0.20)", 33.4, 33.3),
        ("Q4", "13–18 мес.", "Enterprise GPU · Локальный AI",
         "Локальный AI-тьютор на базе транскриптов Whisper в изолированном GPU-контуре заказчика",
         "#EC4899", "rgba(236,72,153,0.22)", 66.7, 33.3),
    ]
    bars_html = []
    for q, rng, title, desc, col, bg, left_pct, width_pct in rows:
        bars_html.append(f"""
        <div class="g-row">
          <div class="g-meta">
            <div class="g-q" style="background:{bg}; color:{col}; border-color:{col};">{q} · {rng}</div>
            <div class="g-title">{title}</div>
          </div>
          <div class="g-track">
            <div class="g-grid"><span></span><span></span><span></span><span></span></div>
            <div class="g-bar" style="left:{left_pct}%; width:{width_pct}%; background:{col};">
              <span>{q}</span>
            </div>
            <div class="g-desc">{desc}</div>
          </div>
        </div>""")

    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .wrap {{
    width: {W}px; height: {H}px; background: #141834; border-radius: 18px;
    border: 1.5px solid #2C3566; padding: 18px 22px;
    display: flex; flex-direction: column; justify-content: space-between; color: #F4F5FC;
  }}
  .top {{ display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px; border-bottom: 1px solid #28315E; }}
  .title {{ font-size: 15.5px; font-weight: 800; }}
  .scale {{ display: flex; gap: 18px; font-family: {MONO_CSS}; font-size: 11px; color: #9BA3C9; font-weight: 700; }}
  .rows {{ display: flex; flex-direction: column; gap: 11px; margin: 6px 0; flex: 1; justify-content: center; }}
  .g-row {{
    display: grid; grid-template-columns: 270px 1fr; gap: 14px; align-items: center;
    background: #1A2044; border: 1px solid #2D386E; border-radius: 12px; padding: 11px 14px;
  }}
  .g-meta {{ display: flex; flex-direction: column; gap: 4px; }}
  .g-q {{
    align-self: flex-start; font-size: 10.5px; font-weight: 800; padding: 3px 9px;
    border-radius: 999px; border: 1px solid;
  }}
  .g-title {{ font-size: 13px; font-weight: 800; color: #FFFFFF; }}
  .g-track {{ position: relative; display: flex; flex-direction: column; gap: 7px; }}
  .g-grid {{
    position: relative; height: 22px; background: #0E1228; border-radius: 999px;
    border: 1px solid #28315E; display: grid; grid-template-columns: 16.7% 16.7% 33.3% 33.3%;
  }}
  .g-grid span {{ border-right: 1px dashed rgba(148, 163, 184, 0.2); }}
  .g-grid span:last-child {{ border-right: none; }}
  .g-bar {{
    position: absolute; top: 2px; height: 18px; border-radius: 999px;
    display: flex; align-items: center; justify-content: center;
    font-size: 10.5px; font-weight: 900; color: #FFFFFF;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
  }}
  .g-desc {{ font-size: 11.4px; color: #CBD5E1; line-height: 1.35; }}
  .foot {{
    display: flex; justify-content: space-between; align-items: center;
    padding-top: 8px; border-top: 1px solid #28315E; font-size: 11px; color: #9BA3C9;
  }}
  .foot b {{ color: #FFE45C; }}
</style></head>
<body><div class="wrap">
  <div class="top">
    <div class="title">Дорожная карта развития SkillUp · Горизонт 18 месяцев (Q1–Q4)</div>
    <div class="scale"><span>Q1: 1–3м</span><span>Q2: 4–6м</span><span>Q3: 7–12м</span><span>Q4: 13–18м</span></div>
  </div>
  <div class="rows">{"".join(bars_html)}</div>
  <div class="foot">
    <span>База текущего релиза: <b>PHP 7.4 · Laravel 8 · Open Server 5.4.3 · WebRTC P2P</b></span>
    <span>Промышленный переход без переписывания ядра бизнес-логики</span>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "roadmap_gantt_hd.png"), omit_background=True)


def render_watermark_loupe(page) -> None:
    """560x260 @ 3x: дизайнерская лупа 3x с выноской на водяной знак студента поверх плеера (Слайд 16)."""
    W, H = 560, 260
    html = f"""<!doctype html>
<html><head><meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {W}px; height: {H}px; background: transparent; font-family: {FONT_CSS}; overflow: hidden; }}
  .stage {{ position: relative; width: {W}px; height: {H}px; background: transparent; }}
  svg.overlay {{ position: absolute; inset: 0; z-index: 2; }}
  .loupe {{
    position: absolute; left: 146px; top: 56px; width: 406px; height: 194px;
    background: linear-gradient(145deg, #161D3D 0%, #090C1C 100%);
    border: 2.5px solid #FFE45C; border-radius: 18px;
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
    padding: 13px 15px; display: flex; flex-direction: column; justify-content: space-between;
    z-index: 3;
  }}
  .l-hdr {{ display: flex; align-items: center; justify-content: space-between; gap: 8px; }}
  .l-left {{ display: flex; align-items: center; gap: 8px; }}
  .l-ico {{
    width: 24px; height: 24px; border-radius: 50%; background: #FFE45C; color: #14152E;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }}
  .l-title {{ font-size: 11.5px; font-weight: 800; color: #FFE45C; letter-spacing: 0.35px; }}
  .l-pill {{
    background: rgba(216, 27, 122, 0.22); border: 1px solid rgba(244, 114, 182, 0.55);
    color: #F9A8D4; padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 800;
  }}
  .lens {{
    position: relative; background: #05060C; border: 1.5px solid #2C3668; border-radius: 11px;
    padding: 18px 14px; text-align: center; overflow: hidden;
  }}
  .lens::after {{
    content: ""; position: absolute; inset: 0;
    background: linear-gradient(125deg, rgba(255, 255, 255, 0.08) 0%, transparent 48%, rgba(255, 228, 92, 0.05) 100%);
    pointer-events: none;
  }}
  .wm-zoom {{
    position: relative; z-index: 2; font-size: 18.5px; font-weight: 600; color: #E2E8F0;
    letter-spacing: 0.2px; white-space: nowrap;
  }}
  .l-cap {{ font-size: 11px; color: #9BA3C9; text-align: center; font-weight: 600; }}
</style></head>
<body><div class="stage">
  <svg class="overlay" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
    <rect x="6" y="11" width="118" height="27" rx="13" fill="rgba(255, 228, 92, 0.14)" stroke="#FFE45C" stroke-width="2.4"/>
    <line x1="116" y1="36" x2="156" y2="76" stroke="#FFE45C" stroke-width="2.6" stroke-dasharray="5 4"/>
    <circle cx="116" cy="36" r="4.5" fill="#FFE45C" stroke="#14152E" stroke-width="1.5"/>
    <circle cx="156" cy="76" r="4.5" fill="#FFE45C" stroke="#14152E" stroke-width="1.5"/>
  </svg>
  <div class="loupe">
    <div class="l-hdr">
      <div class="l-left">
        <div class="l-ico">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#14152E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <span class="l-title">ЛУПА 3× · ВОДЯНОЙ ЗНАК</span>
      </div>
      <span class="l-pill">ПОВЕРХ ВИДЕО</span>
    </div>
    <div class="lens">
      <div class="wm-zoom">Мария Студентова · student@skillup.ru</div>
    </div>
    <div class="l-cap">Динамическая метка ФИО + email защищает от записи экрана</div>
  </div>
</div></body></html>"""
    page.set_viewport_size({"width": W, "height": H})
    page.set_content(html)
    page.screenshot(path=str(HD_DIR / "watermark_loupe_hd.png"), omit_background=True)


def render_icons(page) -> None:
    """Рендерит прозрачные 128x128 Lucide PNG-иконки в белом и тёмном цветах."""
    page.set_viewport_size({"width": 64, "height": 64})
    for name, svg_inner in LUCIDE_ICONS.items():
        html = (
            '<!doctype html><html><body style="margin:0;background:transparent;width:64px;height:64px;'
            'display:flex;align-items:center;justify-content:center;">'
            '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" '
            f'stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">{svg_inner}</svg>'
            "</body></html>"
        )
        page.set_content(html)
        page.screenshot(path=str(ICONS_DIR / f"{name}_white.png"), omit_background=True)

        page.set_content(html.replace("#FFFFFF", "#14152E"))
        page.screenshot(path=str(ICONS_DIR / f"{name}_ink.png"), omit_background=True)


def build_all_assets() -> None:
    print("[Assets] 1/3 Кроп реальных скриншотов из skillup2/figma-mockup...")
    build_browser_mockups()

    print("[Assets] 2/3 Генерация Matplotlib графиков 300 DPI (TCO & Payback)...")
    make_tco_chart()
    make_payback_chart()

    print("[Assets] 3/3 Рендеринг 9 HD-диаграмм (3x) и иконок в Playwright Chromium...")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx_hd = browser.new_context(device_scale_factor=3)
        page_hd = ctx_hd.new_page()

        for label, fn in [
            ("er_diagram_hd.png", render_er_diagram),
            ("teacher_admin_hd.png", render_teacher_admin),
            ("cert_preview_hd.png", render_cert_preview),
            ("webrtc_stage_hd.png + webrtc_coords.json", render_webrtc_stage),
            ("chat_webinar_hd.png", render_chat_webinar),
            ("quiz_engine_hd.png", render_quiz_engine),
            ("watermark_loupe_hd.png", render_watermark_loupe),
            ("media_pipeline_hd.png", render_media_pipeline),
            ("ci_quality_hd.png", render_ci_quality),
            ("roadmap_gantt_hd.png", render_roadmap_gantt),
        ]:
            print(f"  -> {label}")
            fn(page_hd)

        ctx_ico = browser.new_context(device_scale_factor=2)
        page_ico = ctx_ico.new_page()
        print(f"  -> {len(LUCIDE_ICONS) * 2} PNG-иконок в hd/icons/")
        render_icons(page_ico)

        browser.close()
    print("[Assets] Все ассеты успешно сгенерированы!")


if __name__ == "__main__":
    build_all_assets()
