import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
SRC_DIR = ROOT / "skillup2" / "figma-mockup" / "assets" / "Pages (Desktop)"
OUT_DIR = ROOT / "presentation" / "build" / "assets"
PREV_DIR = ROOT / "presentation" / "build" / "previews"

OUT_DIR.mkdir(parents=True, exist_ok=True)
PREV_DIR.mkdir(parents=True, exist_ok=True)


def get_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def make_browser_mockup(
    src_name: str,
    crop_box: tuple[int, int, int, int],
    out_name: str,
    url_label: str,
    dark: bool = False,
    target_w: int = 1280,
):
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

    # Scale cleanly to target_w keeping aspect ratio
    cw, ch = cropped.size
    scale = target_w / cw
    new_h = int(round(ch * scale))
    cropped = cropped.resize((target_w, new_h), Image.Resampling.LANCZOS)

    bar_h = 44
    pad = 24
    radius = 18
    frame_w = target_w
    frame_h = new_h + bar_h

    canvas_w = frame_w + pad * 2
    canvas_h = frame_h + pad * 2

    # Base transparent canvas + shadow
    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    shadow_color = (5, 7, 20, 140) if dark else (20, 21, 46, 55)
    sd.rounded_rectangle(
        [pad, pad + 6, pad + frame_w, pad + frame_h + 6],
        radius=radius,
        fill=shadow_color,
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    canvas = Image.alpha_composite(canvas, shadow)

    # Frame body
    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)

    bar_bg = (23, 25, 50, 255) if dark else (255, 255, 255, 255)
    line_col = (41, 42, 74, 255) if dark else (223, 226, 240, 255)
    url_bg = (15, 16, 32, 255) if dark else (242, 244, 251, 255)
    url_fg = (163, 167, 200, 255) if dark else (91, 94, 120, 255)

    # Fill frame background
    fd.rectangle([0, 0, frame_w, frame_h], fill=bar_bg)
    # Paste screenshot under bar
    frame.paste(cropped, (0, bar_h))

    # Draw top bar & separator
    fd.rectangle([0, 0, frame_w, bar_h], fill=bar_bg)
    fd.line([(0, bar_h - 1), (frame_w, bar_h - 1)], fill=line_col, width=2)

    # Window traffic dots
    dot_colors = [(255, 95, 86, 255), (255, 189, 46, 255), (39, 201, 63, 255)]
    for i, col in enumerate(dot_colors):
        cx = 22 + i * 20
        cy = bar_h // 2
        fd.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=col)

    # URL pill
    pill_x0, pill_y0 = 110, 9
    pill_x1, pill_y1 = frame_w - 110, bar_h - 9
    fd.rounded_rectangle([pill_x0, pill_y0, pill_x1, pill_y1], radius=12, fill=url_bg)
    font = get_font(15, bold=False)
    bbox = fd.textbbox((0, 0), url_label, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    fd.text(
        ((pill_x0 + pill_x1 - tw) // 2, (pill_y0 + pill_y1 - th) // 2 - 2),
        url_label,
        font=font,
        fill=url_fg,
    )

    # Rounded mask
    mask = Image.new("L", (frame_w, frame_h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, frame_w - 1, frame_h - 1], radius=radius, fill=255)

    rounded_frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    rounded_frame.paste(frame, (0, 0), mask)

    # Border stroke on rounded_frame
    bd = ImageDraw.Draw(rounded_frame)
    bd.rounded_rectangle(
        [0, 0, frame_w - 1, frame_h - 1],
        radius=radius,
        outline=line_col,
        width=2,
    )

    canvas.paste(rounded_frame, (pad, pad), rounded_frame)
    out_path = OUT_DIR / out_name
    canvas.save(out_path, "PNG")
    print(f"Saved {out_name}: {canvas.size}")


def make_tco_chart():
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(6.4, 3.9), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")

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

    ax.bar(
        x,
        lms_or_vps,
        width,
        color=["#9497B3", "#2F4BFF"],
        zorder=3,
    )
    ax.bar(
        x,
        vks_or_support,
        width,
        bottom=lms_or_vps,
        color=["#C2264B", "#0B5C41"],
        zorder=3,
    )
    ax.bar(
        x,
        drm_or_infra,
        width,
        bottom=lms_or_vps + vks_or_support,
        color=["#D81B7A", "#FFE45C"],
        zorder=3,
    )

    totals = lms_or_vps + vks_or_support + drm_or_infra
    for idx, total in enumerate(totals):
        col = "#C2264B" if idx == 0 else "#0B5C41"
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
        ("360", 180, "#FFFFFF"),
        ("240", 360 + 120, "#FFFFFF"),
        ("160", 600 + 80, "#FFFFFF"),
    ]
    for txt, y_pos, fg in seg_labels:
        ax.text(0, y_pos, txt, ha="center", va="center", fontsize=10, fontweight="bold", color=fg, zorder=4)

    ax.text(1, 36, "72", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(1, 72 + 24, "48", ha="center", va="center", fontsize=9.5, fontweight="bold", color="#FFFFFF", zorder=4)
    ax.text(1.26, 127, "+15", ha="left", va="center", fontsize=9.2, fontweight="bold", color="#14152E", zorder=4)

    # Savings callout badge
    ax.annotate(
        "Экономия ~82%\n(−625 тыс. ₽/год)",
        xy=(0.78, 115),
        xytext=(0.48, 495),
        ha="center",
        va="center",
        fontsize=10.5,
        fontweight="bold",
        color="#0B5C41",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#D6F5E8", edgecolor="#0B5C41", linewidth=1.3),
        arrowprops=dict(arrowstyle="->", color="#0B5C41", lw=1.8, connectionstyle="arc3,rad=-0.2"),
        zorder=5,
    )

    ax.set_xticks(x)
    ax.set_xticklabels(categories, fontsize=10.2, fontweight="bold", color="#14152E")
    ax.set_ylabel("Затраты, тыс. ₽ / год", fontsize=10, color="#5B5E78", fontweight="bold")
    ax.set_ylim(0, 910)
    ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#C9CDE2", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#DFE2F0")
    ax.spines["bottom"].set_color("#DFE2F0")
    ax.tick_params(axis="y", colors="#5B5E78", labelsize=9.5)
    ax.set_title("Сравнение годовой стоимости владения (TCO)", fontsize=12, fontweight="bold", color="#14152E", pad=12)

    # Compact custom legend at bottom
    from matplotlib.patches import Patch
    legend_items = [
        Patch(facecolor="#9497B3", label="SaaS LMS (360)"),
        Patch(facecolor="#C2264B", label="Zoom / ВКС (240)"),
        Patch(facecolor="#D81B7A", label="Видеохостинг (160)"),
        Patch(facecolor="#2F4BFF", label="VPS РФ (72)"),
        Patch(facecolor="#0B5C41", label="Поддержка (48)"),
        Patch(facecolor="#FFE45C", label="SSL / TURN (15)"),
    ]
    ax.legend(
        handles=legend_items,
        loc="upper center",
        bbox_to_anchor=(0.5, -0.17),
        ncol=3,
        frameon=False,
        fontsize=8.0,
        handlelength=1.2,
        columnspacing=0.9,
    )

    plt.tight_layout()
    out_path = OUT_DIR / "chart_tco.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)
    print("Saved chart_tco.png")


def make_payback_chart():
    plt.rcParams["font.family"] = "DejaVu Sans"
    fig, ax = plt.subplots(figsize=(6.4, 3.9), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")

    months = np.arange(0, 25)
    saas_cost = months * (760.0 / 12.0)           # 0 -> 760 -> 1520
    skillup_cost = 350.0 + months * (135.0 / 12.0)  # 350 -> 485 -> 620

    # Break-even intersection: 350 / (625 / 12) = 6.72 months
    be_x = 350.0 / (625.0 / 12.0)
    be_y = 350.0 + be_x * (135.0 / 12.0)  # ~425.6k

    # Fill difference areas cleanly
    ax.fill_between(
        months, saas_cost, skillup_cost,
        where=(skillup_cost >= saas_cost), interpolate=True,
        color="#FDE7F2", alpha=0.75, zorder=1
    )
    ax.fill_between(
        months, saas_cost, skillup_cost,
        where=(saas_cost >= skillup_cost), interpolate=True,
        color="#D6F5E8", alpha=0.75, zorder=1
    )

    # Lines
    ax.plot(
        months, saas_cost,
        color="#C2264B", linewidth=2.6, linestyle="--",
        marker="s", markevery=3, markersize=5.5,
        label="SaaS-стек (760 тыс./год)", zorder=3
    )
    ax.plot(
        months, skillup_cost,
        color="#2F4BFF", linewidth=2.8,
        marker="o", markevery=3, markersize=6,
        markerfacecolor="#FFE45C", markeredgecolor="#2F4BFF", markeredgewidth=1.5,
        label="SkillUp (CAPEX 350к + OPEX 135к/год)", zorder=4
    )

    # Intersection point
    ax.scatter([be_x], [be_y], s=95, color="#0B5C41", zorder=6)
    ax.annotate(
        "Окупаемость: 6,7 мес.\n(экономия 52 тыс. ₽/мес)",
        xy=(be_x, be_y),
        xytext=(12.2, 235),
        ha="center",
        va="center",
        fontsize=9.0,
        fontweight="bold",
        color="#0B5C41",
        bbox=dict(boxstyle="round,pad=0.38", facecolor="#D6F5E8", edgecolor="#0B5C41", linewidth=1.2),
        arrowprops=dict(arrowstyle="->", color="#0B5C41", lw=1.6, connectionstyle="arc3,rad=-0.18"),
        zorder=7,
    )

    # Start label & 12m milestone
    ax.text(0.4, 415, "Старт:\n350 тыс.", fontsize=8.4, fontweight="bold", color="#2F4BFF", ha="left", va="bottom")
    ax.text(13.2, 635, "+275 тыс. ₽\nза 1-й год", fontsize=8.3, fontweight="bold", color="#0B5C41", ha="center", va="center")

    # 24-month net savings badge cleanly below legend
    ax.annotate(
        "Экономия за 24 мес.:\n+900 тыс. ₽ (ROI = 257%)",
        xy=(21.8, 1080),
        xytext=(7.8, 1185),
        ha="center",
        va="center",
        fontsize=9.3,
        fontweight="bold",
        color="#14152E",
        bbox=dict(boxstyle="round,pad=0.4", facecolor="#FFE45C", edgecolor="#14152E", linewidth=1.1),
        arrowprops=dict(arrowstyle="->", color="#14152E", lw=1.4, connectionstyle="arc3,rad=-0.12"),
        zorder=7,
    )

    ax.set_xticks(np.arange(0, 25, 3))
    ax.set_xticklabels([f"М{m}" for m in range(0, 25, 3)], fontsize=9.2, color="#14152E")
    ax.set_ylabel("Накопленные затраты, тыс. ₽", fontsize=9.8, color="#5B5E78", fontweight="bold")
    ax.set_xlabel("Горизонт владения платформой (24 мес.)", fontsize=9.5, color="#5B5E78", fontweight="bold")
    ax.set_ylim(0, 1750)
    ax.set_xlim(-0.5, 24.8)
    ax.yaxis.grid(True, linestyle="--", alpha=0.45, color="#C9CDE2", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#DFE2F0")
    ax.spines["bottom"].set_color("#DFE2F0")
    ax.tick_params(axis="y", colors="#5B5E78", labelsize=9.2)
    ax.set_title("Окупаемость SkillUp за счёт экономии на SaaS (TCO 24 мес.)", fontsize=11.2, fontweight="bold", color="#14152E", pad=12)

    ax.legend(loc="upper left", frameon=True, facecolor="#FFFFFF", edgecolor="#DFE2F0", fontsize=8.0)

    plt.tight_layout()
    out_path = OUT_DIR / "chart_payback.png"
    fig.savefig(out_path, dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)
    print(f"Saved chart_payback.png (crossover={be_x:.2f}m, 24m savings={saas_cost[-1]-skillup_cost[-1]:.0f}k)")


def make_cert_qr():
    """Generate a crisp 300x300 QR code graphic for Slide 7 certificate preview."""
    n = 21
    grid = [[0] * n for _ in range(n)]

    def draw_finder(r0: int, c0: int):
        for r in range(7):
            for c in range(7):
                if r in (0, 6) or c in (0, 6) or (2 <= r <= 4 and 2 <= c <= 4):
                    grid[r0 + r][c0 + c] = 1

    draw_finder(0, 0)
    draw_finder(0, n - 7)
    draw_finder(n - 7, 0)

    # Timing patterns
    for i in range(8, n - 8):
        val = 1 if i % 2 == 0 else 0
        grid[6][i] = val
        grid[i][6] = val

    # Deterministic data modules avoiding finders + separators
    seed = 0xA4F9E21C880B7D31
    for r in range(n):
        for c in range(n):
            in_tl = r < 8 and c < 8
            in_tr = r < 8 and c >= n - 8
            in_bl = r >= n - 8 and c < 8
            if in_tl or in_tr or in_bl or r == 6 or c == 6:
                continue
            bit = ((seed >> ((r * 7 + c * 13) % 48)) ^ (r * 3 + c * 5)) & 1
            grid[r][c] = bit

    size = 300
    quiet = 24
    cell = (size - quiet * 2) // n
    offset = (size - cell * n) // 2

    im = Image.new("RGB", (size, size), (255, 255, 255))
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, size - 1, size - 1], outline=(223, 226, 240), width=3)

    for r in range(n):
        for c in range(n):
            if grid[r][c]:
                x0 = offset + c * cell
                y0 = offset + r * cell
                dr.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=(20, 21, 46))

    out_path = OUT_DIR / "cert_qr.png"
    im.save(out_path, "PNG")
    print(f"Saved cert_qr.png: {im.size}")


def main():
    make_browser_mockup(
        "11-landing-dark-1440.png",
        (0, 0, 1440, 920),
        "mockup_landing_dark.png",
        "skillup.ru",
        dark=True,
        target_w=1200,
    )
    make_browser_mockup(
        "01-landing-1440.png",
        (0, 0, 1440, 920),
        "mockup_landing_light.png",
        "skillup.ru",
        dark=False,
        target_w=1200,
    )
    make_browser_mockup(
        "03-register-1440.png",
        (470, 170, 970, 730),
        "mockup_register.png",
        "skillup.ru/register",
        dark=False,
        target_w=900,
    )
    make_browser_mockup(
        "07-course-card-1440.png",
        (0, 0, 1440, 950),
        "mockup_catalog.png",
        "skillup.ru/courses/figma-prototyping",
        dark=False,
        target_w=1200,
    )
    make_browser_mockup(
        "04-cabinet-1440.png",
        (0, 0, 1440, 1060),
        "mockup_cabinet.png",
        "skillup.ru/cabinet",
        dark=False,
        target_w=1200,
    )
    make_browser_mockup(
        "12-cabinet-dark-1440.png",
        (220, 0, 1380, 740),
        "mockup_cabinet_dark.png",
        "skillup.ru/cabinet (Dark)",
        dark=True,
        target_w=1160,
    )
    make_browser_mockup(
        "05-lesson-main-screen-1440.png",
        (230, 780, 1380, 1760),
        "mockup_lesson.png",
        "skillup.ru/lessons/auto-layout",
        dark=False,
        target_w=1150,
    )
    make_tco_chart()
    make_payback_chart()
    make_cert_qr()


if __name__ == "__main__":
    main()
