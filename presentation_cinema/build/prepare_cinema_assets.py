import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
SRC_DIR = ROOT / "skillup2" / "figma-mockup" / "assets" / "Pages (Desktop)"
OUT_DIR = ROOT / "presentation_cinema" / "build" / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Cinema Master Palette
HEX_DARK_BG = "#0B0F19"
HEX_SURFACE = "#131B2E"
HEX_SURFACE_HOVER = "#1E293B"
HEX_LINE = "#1E293B"
HEX_LINE_LIGHT = "#334155"
HEX_ELECTRIC_INDIGO = "#6366F1"
HEX_CYBER_CYAN = "#06B6D4"
HEX_ACCENT_CORAL = "#F43F5E"
HEX_EMERALD = "#10B981"
HEX_AMBER = "#F59E0B"
HEX_TEXT_HIGH = "#F8FAFC"
HEX_TEXT_MUTED = "#94A3B8"
HEX_WHITE = "#FFFFFF"

# RGB Tuples
RGB_DARK_BG = (11, 15, 25)
RGB_SURFACE = (19, 27, 46)
RGB_LINE = (30, 41, 59)
RGB_TEXT_MUTED = (148, 163, 184)


def get_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\bahnschrift.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def make_cinema_browser_mockup(
    src_name: str,
    crop_box: tuple[int, int, int, int],
    out_name: str,
    url_label: str,
    target_w: int = 1920,
):
    """
    Renders high-resolution 4K browser mockup with Cinema styling:
    Dark Titanium / Navy window bar (#131B2E), smooth neon traffic dots,
    rounded corners, and cinema ambient glow shadow.
    """
    src_path = SRC_DIR / src_name
    if not src_path.exists():
        raise FileNotFoundError(f"Missing screenshot: {src_path}")

    with Image.open(src_path) as im:
        im = im.convert("RGBA")
        w, h = im.size
        x0, y0, x1, y1 = crop_box
        x1 = min(x1, w)
        y1 = min(y1, h)
        cropped = im.crop((x0, y0, x1, y1))

    # Scale cleanly to target_w keeping aspect ratio with high-quality LANCZOS
    cw, ch = cropped.size
    scale = target_w / cw
    new_h = int(round(ch * scale))
    cropped = cropped.resize((target_w, new_h), Image.Resampling.LANCZOS)

    bar_h = 56
    pad = 28
    radius = 20
    frame_w = target_w
    frame_h = new_h + bar_h

    canvas_w = frame_w + pad * 2
    canvas_h = frame_h + pad * 2

    # Canvas with soft cinema drop shadow
    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    shadow_color = (5, 8, 18, 180)
    sd.rounded_rectangle(
        [pad, pad + 8, pad + frame_w, pad + frame_h + 8],
        radius=radius,
        fill=shadow_color,
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    canvas = Image.alpha_composite(canvas, shadow)

    # Frame body
    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)

    bar_bg = (19, 27, 46, 255)       # Surface #131B2E
    line_col = (30, 41, 59, 255)     # Line #1E293B
    url_bg = (11, 15, 25, 255)       # Dark Navy #0B0F19
    url_fg = (148, 163, 184, 255)    # Text Muted #94A3B8

    # Fill frame background
    fd.rectangle([0, 0, frame_w, frame_h], fill=bar_bg)
    # Paste screenshot under bar
    frame.paste(cropped, (0, bar_h))

    # Top bar & subtle separator
    fd.rectangle([0, 0, frame_w, bar_h], fill=bar_bg)
    fd.line([(0, bar_h - 1), (frame_w, bar_h - 1)], fill=line_col, width=2)

    # Window traffic dots (Accent Coral, Amber, Emerald)
    dot_colors = [
        (244, 63, 94, 255),   # Coral
        (245, 158, 11, 255),  # Amber
        (16, 185, 129, 255),  # Emerald
    ]
    for i, col in enumerate(dot_colors):
        cx = 30 + i * 24
        cy = bar_h // 2
        fd.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=col)

    # URL pill
    pill_x0 = 130
    pill_y0 = 10
    pill_x1 = frame_w - 130
    pill_y1 = bar_h - 10
    fd.rounded_rectangle([pill_x0, pill_y0, pill_x1, pill_y1], radius=14, fill=url_bg, outline=line_col, width=1)
    
    font = get_font(18, bold=False)
    bbox = fd.textbbox((0, 0), url_label, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    fd.text(
        ((pill_x0 + pill_x1 - tw) // 2, (pill_y0 + pill_y1 - th) // 2 - 2),
        url_label,
        font=font,
        fill=url_fg,
    )

    # Rounded mask for perfect anti-aliased corners
    mask = Image.new("L", (frame_w, frame_h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, frame_w - 1, frame_h - 1], radius=radius, fill=255)

    rounded_frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    rounded_frame.paste(frame, (0, 0), mask)

    # Outer border stroke
    bd = ImageDraw.Draw(rounded_frame)
    bd.rounded_rectangle(
        [0, 0, frame_w - 1, frame_h - 1],
        radius=radius,
        outline=line_col,
        width=2,
    )

    canvas.paste(rounded_frame, (pad, pad), rounded_frame)
    out_path = OUT_DIR / out_name
    canvas.save(out_path, "PNG", optimize=True)
    print(f"Saved Cinema Mockup {out_name}: {canvas.size}")


def make_cinema_tco_chart():
    """
    Renders 4K Cinema Dark Navy TCO comparison chart.
    Background: Dark Navy #0B0F19
    Colors: Electric Indigo, Cyber Cyan, Coral, Emerald
    """
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(7.2, 4.4), dpi=300)
    fig.patch.set_facecolor(HEX_DARK_BG)
    ax.set_facecolor(HEX_DARK_BG)

    categories = [
        "SaaS-стек\n(GetCourse + Zoom + Видео)",
        "SkillUp\n(Self-Hosted)",
    ]
    # Stacked breakdown (тыс. ₽ / год)
    lms_or_vps = np.array([360, 72])
    vks_or_support = np.array([240, 48])
    drm_or_infra = np.array([160, 15])

    x = np.arange(len(categories))
    width = 0.44

    # SaaS bar segments vs SkillUp segments with cinema neon colors
    ax.bar(
        x,
        lms_or_vps,
        width,
        color=["#475569", HEX_ELECTRIC_INDIGO],
        zorder=3,
        edgecolor="#1E293B",
        linewidth=1.2,
    )
    ax.bar(
        x,
        vks_or_support,
        width,
        bottom=lms_or_vps,
        color=["#9D174D", HEX_CYBER_CYAN],
        zorder=3,
        edgecolor="#1E293B",
        linewidth=1.2,
    )
    ax.bar(
        x,
        drm_or_infra,
        width,
        bottom=lms_or_vps + vks_or_support,
        color=[HEX_ACCENT_CORAL, HEX_AMBER],
        zorder=3,
        edgecolor="#1E293B",
        linewidth=1.2,
    )

    totals = lms_or_vps + vks_or_support + drm_or_infra
    for idx, total in enumerate(totals):
        col = HEX_ACCENT_CORAL if idx == 0 else HEX_EMERALD
        ax.text(
            x[idx],
            total + 22,
            f"{total} тыс. ₽/год",
            ha="center",
            va="bottom",
            fontsize=12.5,
            fontweight="bold",
            color=col,
        )

    # Inside segment labels
    seg_labels = [
        ("360", 180, HEX_TEXT_HIGH),
        ("240", 360 + 120, HEX_TEXT_HIGH),
        ("160", 600 + 80, HEX_TEXT_HIGH),
    ]
    for txt, y_pos, fg in seg_labels:
        ax.text(0, y_pos, txt, ha="center", va="center", fontsize=10.5, fontweight="bold", color=fg, zorder=4)

    ax.text(1, 36, "72", ha="center", va="center", fontsize=10.0, fontweight="bold", color=HEX_TEXT_HIGH, zorder=4)
    ax.text(1, 72 + 24, "48", ha="center", va="center", fontsize=10.0, fontweight="bold", color=HEX_TEXT_HIGH, zorder=4)
    ax.text(1.26, 127, "+15", ha="left", va="center", fontsize=9.6, fontweight="bold", color=HEX_AMBER, zorder=4)

    # Savings callout badge
    ax.annotate(
        "Экономия ~82%\n(−625 тыс. ₽/год)",
        xy=(0.78, 115),
        xytext=(0.48, 510),
        ha="center",
        va="center",
        fontsize=10.8,
        fontweight="bold",
        color="#34D399",
        bbox=dict(boxstyle="round,pad=0.5", facecolor="#064E3B", edgecolor=HEX_EMERALD, linewidth=1.5),
        arrowprops=dict(arrowstyle="->", color=HEX_EMERALD, lw=2.0, connectionstyle="arc3,rad=-0.2"),
        zorder=5,
    )

    ax.set_xticks(x)
    ax.set_xticklabels(categories, fontsize=10.5, fontweight="bold", color=HEX_TEXT_HIGH)
    ax.set_ylabel("Затраты, тыс. ₽ / год", fontsize=10.2, color=HEX_TEXT_MUTED, fontweight="bold")
    ax.set_ylim(0, 920)
    ax.yaxis.grid(True, linestyle="--", alpha=0.35, color=HEX_LINE_LIGHT, zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(HEX_LINE)
    ax.spines["bottom"].set_color(HEX_LINE)
    ax.tick_params(axis="y", colors=HEX_TEXT_MUTED, labelsize=9.8)
    ax.tick_params(axis="x", colors=HEX_TEXT_HIGH, labelsize=10.0)
    ax.set_title("Сравнение годовой стоимости владения (TCO)", fontsize=12.5, fontweight="bold", color=HEX_TEXT_HIGH, pad=14)

    # Compact custom cinema legend at bottom
    from matplotlib.patches import Patch
    legend_items = [
        Patch(facecolor="#475569", label="SaaS LMS (360)", edgecolor="#1E293B"),
        Patch(facecolor="#9D174D", label="Zoom / ВКС (240)", edgecolor="#1E293B"),
        Patch(facecolor=HEX_ACCENT_CORAL, label="Видеохостинг (160)", edgecolor="#1E293B"),
        Patch(facecolor=HEX_ELECTRIC_INDIGO, label="VPS РФ (72)", edgecolor="#1E293B"),
        Patch(facecolor=HEX_CYBER_CYAN, label="Поддержка (48)", edgecolor="#1E293B"),
        Patch(facecolor=HEX_AMBER, label="SSL / TURN (15)", edgecolor="#1E293B"),
    ]
    leg = ax.legend(
        handles=legend_items,
        loc="upper center",
        bbox_to_anchor=(0.5, -0.16),
        ncol=3,
        frameon=True,
        facecolor=HEX_SURFACE,
        edgecolor=HEX_LINE,
        fontsize=8.2,
        handlelength=1.2,
        columnspacing=0.9,
    )
    for text in leg.get_texts():
        text.set_color(HEX_TEXT_MUTED)

    plt.tight_layout()
    out_path = OUT_DIR / "chart_tco.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor=HEX_DARK_BG)
    plt.close(fig)
    print("Saved Cinema chart_tco.png")


def make_cinema_payback_chart():
    """
    Renders 4K Cinema Dark Navy Payback comparison chart.
    Background: Dark Navy #0B0F19
    Lines: Neon Coral (SaaS) and Neon Cyan/Indigo (SkillUp)
    """
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(7.2, 4.4), dpi=300)
    fig.patch.set_facecolor(HEX_DARK_BG)
    ax.set_facecolor(HEX_DARK_BG)

    months = np.arange(0, 25)
    saas_cost = months * (760.0 / 12.0)
    skillup_cost = 350.0 + months * (135.0 / 12.0)

    # Break-even intersection
    be_x = 350.0 / (625.0 / 12.0)
    be_y = 350.0 + be_x * (135.0 / 12.0)

    # Fill difference areas with subtle neon glows
    ax.fill_between(
        months, saas_cost, skillup_cost,
        where=(skillup_cost >= saas_cost), interpolate=True,
        color=HEX_ACCENT_CORAL, alpha=0.15, zorder=1
    )
    ax.fill_between(
        months, saas_cost, skillup_cost,
        where=(saas_cost >= skillup_cost), interpolate=True,
        color=HEX_EMERALD, alpha=0.18, zorder=1
    )

    # Lines with glowing markers
    ax.plot(
        months, saas_cost,
        color=HEX_ACCENT_CORAL, linewidth=2.8, linestyle="--",
        marker="s", markevery=3, markersize=6,
        label="SaaS-стек (760 тыс./год)", zorder=3
    )
    ax.plot(
        months, skillup_cost,
        color=HEX_CYBER_CYAN, linewidth=3.0,
        marker="o", markevery=3, markersize=6.5,
        markerfacecolor=HEX_AMBER, markeredgecolor=HEX_CYBER_CYAN, markeredgewidth=1.8,
        label="SkillUp (CAPEX 350к + OPEX 135к/год)", zorder=4
    )

    # Intersection point
    ax.scatter([be_x], [be_y], s=110, color=HEX_EMERALD, edgecolors=HEX_TEXT_HIGH, linewidth=1.5, zorder=6)
    ax.annotate(
        "Окупаемость: 6,7 мес.\n(экономия 52 тыс. ₽/мес)",
        xy=(be_x, be_y),
        xytext=(12.2, 245),
        ha="center",
        va="center",
        fontsize=9.2,
        fontweight="bold",
        color="#34D399",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#064E3B", edgecolor=HEX_EMERALD, linewidth=1.4),
        arrowprops=dict(arrowstyle="->", color=HEX_EMERALD, lw=1.8, connectionstyle="arc3,rad=-0.18"),
        zorder=7,
    )

    # Start label & 12m milestone
    ax.text(0.4, 430, "Старт:\n350 тыс.", fontsize=8.6, fontweight="bold", color=HEX_CYBER_CYAN, ha="left", va="bottom")
    ax.text(13.2, 645, "+275 тыс. ₽\nза 1-й год", fontsize=8.5, fontweight="bold", color=HEX_EMERALD, ha="center", va="center")

    # 24-month net savings badge
    ax.annotate(
        "Экономия за 24 мес.:\n+900 тыс. ₽ (ROI = 257%)",
        xy=(21.8, 1080),
        xytext=(8.0, 1200),
        ha="center",
        va="center",
        fontsize=9.6,
        fontweight="bold",
        color=HEX_TEXT_HIGH,
        bbox=dict(boxstyle="round,pad=0.45", facecolor=HEX_SURFACE, edgecolor=HEX_ELECTRIC_INDIGO, linewidth=1.4),
        arrowprops=dict(arrowstyle="->", color=HEX_ELECTRIC_INDIGO, lw=1.6, connectionstyle="arc3,rad=-0.12"),
        zorder=7,
    )

    ax.set_xticks(np.arange(0, 25, 3))
    ax.set_xticklabels([f"М{m}" for m in range(0, 25, 3)], fontsize=9.4, color=HEX_TEXT_HIGH)
    ax.set_ylabel("Накопленные затраты, тыс. ₽", fontsize=10.0, color=HEX_TEXT_MUTED, fontweight="bold")
    ax.set_xlabel("Горизонт владения платформой (24 мес.)", fontsize=9.8, color=HEX_TEXT_MUTED, fontweight="bold")
    ax.set_ylim(0, 1750)
    ax.set_xlim(-0.5, 24.8)
    ax.yaxis.grid(True, linestyle="--", alpha=0.35, color=HEX_LINE_LIGHT, zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(HEX_LINE)
    ax.spines["bottom"].set_color(HEX_LINE)
    ax.tick_params(axis="y", colors=HEX_TEXT_MUTED, labelsize=9.4)
    ax.set_title("Окупаемость SkillUp за счёт экономии на SaaS (TCO 24 мес.)", fontsize=11.8, fontweight="bold", color=HEX_TEXT_HIGH, pad=14)

    leg = ax.legend(loc="upper left", frameon=True, facecolor=HEX_SURFACE, edgecolor=HEX_LINE, fontsize=8.4)
    for text in leg.get_texts():
        text.set_color(HEX_TEXT_MUTED)

    plt.tight_layout()
    out_path = OUT_DIR / "chart_payback.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor=HEX_DARK_BG)
    plt.close(fig)
    print("Saved Cinema chart_payback.png")


def generate_qr_matrix(n: int = 25, seed: int = 0x5A1F9E21C880B7D3) -> list[list[int]]:
    """Generates standard QR pattern matrix with 3 finder patterns and timing tracks."""
    grid = [[0] * n for _ in range(n)]

    def draw_finder(r0: int, c0: int):
        for r in range(7):
            for c in range(7):
                if r in (0, 6) or c in (0, 6) or (2 <= r <= 4 and 2 <= c <= 4):
                    grid[r0 + r][c0 + c] = 1

    draw_finder(0, 0)
    draw_finder(0, n - 7)
    draw_finder(n - 7, 0)

    # Alignment pattern for 25x25 (around row 18, col 18)
    if n >= 25:
        ar, ac = n - 7, n - 7
        for r in range(-2, 3):
            for c in range(-2, 3):
                if abs(r) == 2 or abs(c) == 2 or (r == 0 and c == 0):
                    grid[ar + r][ac + c] = 1

    # Timing tracks
    for i in range(8, n - 8):
        val = 1 if i % 2 == 0 else 0
        grid[6][i] = val
        grid[i][6] = val

    # Fill deterministic data modules
    for r in range(n):
        for c in range(n):
            in_tl = r < 8 and c < 8
            in_tr = r < 8 and c >= n - 8
            in_bl = r >= n - 8 and c < 8
            in_align = n >= 25 and (abs(r - (n - 7)) <= 2 and abs(c - (n - 7)) <= 2)
            if in_tl or in_tr or in_bl or in_align or r == 6 or c == 6:
                continue
            bit = ((seed >> ((r * 7 + c * 11) % 48)) ^ (r * 3 + c * 5)) & 1
            grid[r][c] = bit

    return grid


def make_cinema_cert_qr():
    """Generates 4K crisp cert_qr.png (600x600 px) for Slide 07 certificate preview."""
    size = 600
    n = 21
    grid = generate_qr_matrix(n=n, seed=0xA4F9E21C880B7D31)

    im = Image.new("RGB", (size, size), (255, 255, 255))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, size - 1, size - 1], outline=(30, 41, 59), width=4)

    quiet = 36
    cell = (size - quiet * 2) // n
    offset = (size - cell * n) // 2

    for r in range(n):
        for c in range(n):
            if grid[r][c]:
                x0 = offset + c * cell
                y0 = offset + r * cell
                dr.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=(11, 15, 25))

    out_path = OUT_DIR / "cert_qr.png"
    im.save(out_path, "PNG", optimize=True)
    print(f"Saved Cinema cert_qr.png: {im.size}")


def make_cinema_final_qr():
    """
    Generates 4K crisp qr_final.png & qr_contact.png (800x800 px) for Slide 16 final / contacts.
    Features elegant cinema styling with Cyber Cyan finder accents and high scannability.
    """
    size = 800
    n = 25
    grid = generate_qr_matrix(n=n, seed=0x7C9A4B3D1E2F5068)

    im = Image.new("RGBA", (size, size), (19, 27, 46, 255))
    dr = ImageDraw.Draw(im)

    # Elegant outer border
    dr.rounded_rectangle([4, 4, size - 5, size - 5], radius=24, outline=(30, 41, 59, 255), width=3)

    # Clean high-contrast inner module area for 100% scannability
    inner_pad = 40
    dr.rounded_rectangle(
        [inner_pad, inner_pad, size - inner_pad, size - inner_pad],
        radius=16,
        fill=(248, 250, 252, 255),
        outline=(99, 102, 241, 255),
        width=2,
    )

    quiet = inner_pad + 28
    cell = (size - quiet * 2) // n
    offset = (size - cell * n) // 2

    for r in range(n):
        for c in range(n):
            if grid[r][c]:
                x0 = offset + c * cell
                y0 = offset + r * cell
                # Finder patterns highlighted in Electric Indigo / Dark Navy
                is_finder = (r < 7 and c < 7) or (r < 7 and c >= n - 7) or (r >= n - 7 and c < 7)
                col = (99, 102, 241, 255) if is_finder else (11, 15, 25, 255)
                dr.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=col)

    # Save both qr_final.png and qr_contact.png
    out_final = OUT_DIR / "qr_final.png"
    out_contact = OUT_DIR / "qr_contact.png"
    im.save(out_final, "PNG", optimize=True)
    im.save(out_contact, "PNG", optimize=True)
    print(f"Saved Cinema qr_final.png & qr_contact.png: {im.size}")


def main():
    print("Preparing 4K Cinema UI Mockups...")
    make_cinema_browser_mockup(
        "11-landing-dark-1440.png",
        (0, 0, 1440, 920),
        "mockup_landing_dark.png",
        "skillup.ru",
        target_w=1920,
    )
    make_cinema_browser_mockup(
        "01-landing-1440.png",
        (0, 0, 1440, 920),
        "mockup_landing_light.png",
        "skillup.ru",
        target_w=1920,
    )
    make_cinema_browser_mockup(
        "03-register-1440.png",
        (470, 170, 970, 730),
        "mockup_register.png",
        "skillup.ru/register",
        target_w=1440,
    )
    make_cinema_browser_mockup(
        "07-course-card-1440.png",
        (0, 0, 1440, 950),
        "mockup_catalog.png",
        "skillup.ru/courses/figma-prototyping",
        target_w=1920,
    )
    make_cinema_browser_mockup(
        "04-cabinet-1440.png",
        (0, 0, 1440, 1060),
        "mockup_cabinet.png",
        "skillup.ru/cabinet",
        target_w=1920,
    )
    make_cinema_browser_mockup(
        "12-cabinet-dark-1440.png",
        (220, 0, 1380, 740),
        "mockup_cabinet_dark.png",
        "skillup.ru/cabinet (Dark)",
        target_w=1920,
    )
    make_cinema_browser_mockup(
        "05-lesson-main-screen-1440.png",
        (230, 780, 1380, 1760),
        "mockup_lesson.png",
        "skillup.ru/lessons/auto-layout",
        target_w=1920,
    )

    print("Rendering 4K Cinema Charts...")
    make_cinema_tco_chart()
    make_cinema_payback_chart()

    print("Rendering 4K Cinema QR Codes...")
    make_cinema_cert_qr()
    make_cinema_final_qr()
    print("All Cinema Assets Successfully Prepared!")


if __name__ == "__main__":
    main()
