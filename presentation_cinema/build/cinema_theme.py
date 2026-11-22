"""
cinema_theme.py
===============
Master Visual Theme, Color Tokens, Fonts, and Geometry Helpers
for SkillUp Presentation (Cinema Edition Track B & Track A).

Designed specifically for 4K presentation screens:
- Contrast ratio >= 7:1 against Cinema Dark Navy (#0B0F19)
- Electric Indigo (#6366F1), Cyber Cyan (#06B6D4), Accent Coral (#F43F5E)
- Text High (#F8FAFC) & Text Muted (#94A3B8)
- Segoe UI & Bahnschrift TrueType geometry calculations with >= 18% reserve
"""

from __future__ import annotations
import os
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Union, Any

from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE

# ==============================================================================
# 1. CORE DIMENSIONS & PATHS
# ==============================================================================

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
BUILD_DIR = ROOT / "presentation_cinema" / "build"
ASSETS_DIR = BUILD_DIR / "assets"
OUT_PPTX = Path(os.environ.get("SKILLUP_CINEMA_PPTX_PATH", str(ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.pptx")))
OUT_HTML = ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.html"
OUT_PDF = ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.pdf"

# Standard 16:9 Widescreen dimensions (inches)
SLIDE_W: float = 13.333
SLIDE_H: float = 7.500

# ==============================================================================
# 2. COLOR PALETTE DEFINITIONS
# ==============================================================================

# HEX Color Strings (Cinema Master Palette)
HEX_DARK_BG: str = "#0B0F19"          # Кинематографический Dark Navy
HEX_SURFACE: str = "#131B2E"          # Dark Navy Card Surface
HEX_SURFACE_HOVER: str = "#1E293B"    # Surface highlight / Card Hover
HEX_LINE: str = "#1E293B"             # Card border & divider line
HEX_LINE_LIGHT: str = "#334155"       # Subtle border accent
HEX_ELECTRIC_INDIGO: str = "#6366F1"  # Electric Indigo (Brand Primary)
HEX_CYBER_CYAN: str = "#06B6D4"       # Cyber Cyan (Neon Secondary)
HEX_ACCENT_CORAL: str = "#F43F5E"     # Accent Coral (Highlight & Attention)
HEX_EMERALD: str = "#10B981"          # Emerald Green (Success & Savings)
HEX_AMBER: str = "#F59E0B"            # Amber / Gold (Metrics highlight)
HEX_TEXT_HIGH: str = "#F8FAFC"        # Text High Contrast (95% White)
HEX_TEXT_MUTED: str = "#94A3B8"       # Text Muted Secondary (Slate)
HEX_WHITE: str = "#FFFFFF"

# RGB Tuples (0..255) for Pillow, Matplotlib, etc.
RGB_DARK_BG: Tuple[int, int, int] = (11, 15, 25)
RGB_SURFACE: Tuple[int, int, int] = (19, 27, 46)
RGB_LINE: Tuple[int, int, int] = (30, 41, 59)
RGB_LINE_LIGHT: Tuple[int, int, int] = (51, 65, 85)
RGB_ELECTRIC_INDIGO: Tuple[int, int, int] = (99, 102, 241)
RGB_CYBER_CYAN: Tuple[int, int, int] = (6, 182, 212)
RGB_ACCENT_CORAL: Tuple[int, int, int] = (244, 63, 94)
RGB_EMERALD: Tuple[int, int, int] = (16, 185, 129)
RGB_AMBER: Tuple[int, int, int] = (245, 158, 11)
RGB_TEXT_HIGH: Tuple[int, int, int] = (248, 250, 252)
RGB_TEXT_MUTED: Tuple[int, int, int] = (148, 163, 184)
RGB_WHITE: Tuple[int, int, int] = (255, 255, 255)

# python-pptx RGBColor Palette dictionary
THEME: Dict[str, RGBColor] = {
    # Backgrounds & Surfaces
    "bg": RGBColor(0x0B, 0x0F, 0x19),
    "dark_bg": RGBColor(0x0B, 0x0F, 0x19),
    "navy": RGBColor(0x0B, 0x0F, 0x19),
    "surface": RGBColor(0x13, 0x1B, 0x2E),
    "dark_surface": RGBColor(0x13, 0x1B, 0x2E),
    "surface_hover": RGBColor(0x1E, 0x29, 0x3B),
    "card": RGBColor(0x13, 0x1B, 0x2E),
    "line": RGBColor(0x1E, 0x29, 0x3B),
    "dark_line": RGBColor(0x1E, 0x29, 0x3B),
    "line_light": RGBColor(0x33, 0x41, 0x55),

    # Typography
    "text": RGBColor(0xF8, 0xFA, 0xFC),
    "dark_text": RGBColor(0xF8, 0xFA, 0xFC),
    "text_high": RGBColor(0xF8, 0xFA, 0xFC),
    "muted": RGBColor(0x94, 0xA3, 0xB8),
    "dark_muted": RGBColor(0x94, 0xA3, 0xB8),
    "text_muted": RGBColor(0x94, 0xA3, 0xB8),

    # Accents & Neons
    "indigo": RGBColor(0x63, 0x66, 0xF1),
    "electric_indigo": RGBColor(0x63, 0x66, 0xF1),
    "cyan": RGBColor(0x06, 0xB6, 0xD4),
    "cyber_cyan": RGBColor(0x06, 0xB6, 0xD4),
    "coral": RGBColor(0xF4, 0x3F, 0x5E),
    "accent_coral": RGBColor(0xF4, 0x3F, 0x5E),
    "emerald": RGBColor(0x10, 0xB9, 0x81),
    "ok": RGBColor(0x10, 0xB9, 0x81),
    "dark_ok": RGBColor(0x34, 0xD3, 0x99),
    "dark_ok_bg": RGBColor(0x06, 0x4E, 0x3B),
    "amber": RGBColor(0xF5, 0x9E, 0x0B),
    "lemon": RGBColor(0xF5, 0x9E, 0x0B),
    "violet": RGBColor(0x8B, 0x5C, 0xF6),
    "dark_indigo": RGBColor(0xA5, 0xB4, 0xFC),

    # Legacy & Semantic Compatibility mappings
    "cobalt": RGBColor(0x63, 0x66, 0xF1),
    "cobalt_soft": RGBColor(0x1E, 0x1E, 0x45),
    "dark_cobalt": RGBColor(0x81, 0x8C, 0xF8),
    "dark_cobalt_soft": RGBColor(0x1E, 0x1E, 0x45),
    "pink": RGBColor(0xF4, 0x3F, 0x5E),
    "dark_pink": RGBColor(0xFB, 0x71, 0x85),
    "danger": RGBColor(0xF4, 0x3F, 0x5E),
    "white": RGBColor(0xFF, 0xFF, 0xFF),
}

# Alias C to THEME for 100% backward compatibility
C = THEME

# ==============================================================================
# 3. TYPOGRAPHY & MEASUREMENT
# ==============================================================================

FONT_MAIN: str = "Segoe UI"
FONT_NUM: str = "Bahnschrift"
FONT_MONO: str = "Consolas"

_FONT_CACHE: Dict[Tuple[str, float, bool], ImageFont.FreeTypeFont] = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def _get_ttf(font_name: str, pt: float, bold: bool) -> ImageFont.FreeTypeFont:
    """Loads true TrueType font for accurate sub-pixel text measurement."""
    key = (font_name.lower(), round(pt, 2), bool(bold))
    if key not in _FONT_CACHE:
        px = max(8, int(round(pt * 96.0 / 72.0)))
        nl = font_name.lower()
        if "bahnschrift" in nl and os.path.exists(r"C:\Windows\Fonts\bahnschrift.ttf"):
            path = r"C:\Windows\Fonts\bahnschrift.ttf"
        elif "consolas" in nl and os.path.exists(r"C:\Windows\Fonts\consola.ttf"):
            path = r"C:\Windows\Fonts\consolab.ttf" if bold else r"C:\Windows\Fonts\consola.ttf"
        elif bold and os.path.exists(r"C:\Windows\Fonts\segoeuib.ttf"):
            path = r"C:\Windows\Fonts\segoeuib.ttf"
        elif os.path.exists(r"C:\Windows\Fonts\segoeui.ttf"):
            path = r"C:\Windows\Fonts\segoeui.ttf"
        elif bold and os.path.exists(r"C:\Windows\Fonts\arialbd.ttf"):
            path = r"C:\Windows\Fonts\arialbd.ttf"
        elif os.path.exists(r"C:\Windows\Fonts\arial.ttf"):
            path = r"C:\Windows\Fonts\arial.ttf"
        else:
            return ImageFont.load_default()
        _FONT_CACHE[key] = ImageFont.truetype(path, px)
    return _FONT_CACHE[key]


def measure_text_width_in(text: str, pt: float, bold: bool = False, font_name: str = FONT_MAIN) -> float:
    """Measures precise rendered text width in inches."""
    font = _get_ttf(font_name, pt, bold)
    return float(_MEASURE_DRAW.textlength(text, font=font)) / 96.0


def calc_badge_width(text: str, pt: float = 9.0, bold: bool = True, min_w: float = 0.50, max_w: float = 5.5) -> float:
    """Calculates badge width with >= 24% TrueType reserve to ensure 0 text wrapping."""
    needed = measure_text_width_in(text, pt, bold, FONT_MAIN) * 1.25 + 0.32
    return max(min_w, min(max_w, round(needed, 2)))


def get_asset_path(name: str) -> Path:
    """Returns absolute path to an asset in presentation_cinema/build/assets/."""
    p = ASSETS_DIR / name
    if not p.exists():
        fallback = ROOT / "presentation" / "build" / "assets" / name
        if fallback.exists():
            return fallback
    return p

# ==============================================================================
# 4. PPTX GEOMETRY & SHAPE BUILDERS
# ==============================================================================

def set_bg(slide, color: RGBColor = THEME["bg"]):
    """Sets solid background color for the slide."""
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def set_round_radius(shape, radius_val: float = 0.06):
    """Sets corner rounding radius for rounded rectangle shapes."""
    try:
        shape.adjustments[0] = radius_val
    except Exception:
        pass


def disable_shadow(shape):
    """Disables shape shadow to prevent rendering inconsistencies in WPS."""
    try:
        shape.shadow.inherit = False
    except Exception:
        pass


def add_card(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: RGBColor = THEME["surface"],
    border: Optional[RGBColor] = THEME["line"],
    border_pt: float = 1.0,
    radius: float = 0.06,
):
    """Adds a modern rounded card shape with cinema styling."""
    sh = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x),
        Inches(y),
        Inches(w),
        Inches(h),
    )
    disable_shadow(sh)
    set_round_radius(sh, radius)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if border is not None:
        sh.line.color.rgb = border
        sh.line.width = Pt(border_pt)
    else:
        sh.line.fill.background()
    return sh


def add_rect(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: RGBColor,
    border: Optional[RGBColor] = None,
    border_pt: float = 1.0,
):
    """Adds a rectangle shape with solid fill."""
    sh = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(x),
        Inches(y),
        Inches(w),
        Inches(h),
    )
    disable_shadow(sh)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if border is not None:
        sh.line.color.rgb = border
        sh.line.width = Pt(border_pt)
    else:
        sh.line.fill.background()
    return sh


def add_text(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    size: float = 11.5,
    color: Optional[RGBColor] = None,
    bold: bool = False,
    font_name: str = FONT_MAIN,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing: float = 1.15,
    margin_lr: float = 0.04,
    margin_tb: float = 0.02,
    space_after_pt: float = 2.5,
    word_wrap: bool = True,
):
    """Adds a text frame with strictly bounded dimensions and TrueType metrics."""
    if color is None:
        color = THEME["text"]
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = word_wrap
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)

    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after_pt) if idx < len(lines) - 1 else Pt(0)
        run = p.add_run()
        run.text = line
        run.font.name = font_name
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return tb


def add_rich_paragraphs(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    items: List[Union[Tuple[str, float, RGBColor, bool, float], Tuple[str, float, RGBColor, bool, float, str]]],
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing: float = 1.14,
    margin_lr: float = 0.04,
    margin_tb: float = 0.02,
):
    """
    Adds rich multi-paragraph text frame.
    items: list of (text, pt_size, color, bold, space_after_pt[, font_name])
    """
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)

    first = True
    for item in items:
        if len(item) == 5:
            txt, sz, col, bld, sp = item
            fname = FONT_MAIN
        else:
            txt, sz, col, bld, sp, fname = item
        sub_lines = txt.split("\n")
        for s_idx, sub in enumerate(sub_lines):
            p = tf.paragraphs[0] if first else tf.add_paragraph()
            first = False
            p.alignment = align
            p.line_spacing = line_spacing
            p.space_after = Pt(sp if s_idx == len(sub_lines) - 1 else min(sp, 2.0))
            r = p.add_run()
            r.text = sub
            r.font.name = fname
            r.font.size = Pt(sz)
            r.font.bold = bld
            r.font.color.rgb = col
    return tb


def add_badge(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    bg: RGBColor = THEME["dark_cobalt_soft"],
    fg: RGBColor = THEME["cyan"],
    size: float = 9.0,
    bold: bool = True,
    border: Optional[RGBColor] = None,
    auto_fit: bool = True,
):
    """Adds a pill-shaped badge with auto-fitted width."""
    if auto_fit:
        w = max(w, calc_badge_width(text, size, bold, min_w=w))
    sh = add_card(slide, x, y, w, h, fill=bg, border=border, border_pt=0.8, radius=0.5)
    tf = sh.text_frame
    tf.word_wrap = False
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_MAIN
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = fg
    return sh


def add_logo(slide, x: float, y: float, dark: bool = True, scale: float = 1.0):
    """Renders the SkillUp logo badge (Skill in white/text, Up in Amber pill)."""
    skill_col = THEME["white"] if dark else THEME["text"]
    w1 = 0.66 * scale
    h1 = 0.44 * scale
    w2 = 0.54 * scale
    h2 = 0.38 * scale
    s1 = add_text(
        slide,
        x,
        y,
        w1,
        h1,
        "Skill",
        size=18 * scale,
        color=skill_col,
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
        margin_lr=0.0,
        margin_tb=0.0,
        word_wrap=False,
    )
    pill = add_card(
        slide,
        x + 0.68 * scale,
        y + 0.03 * scale,
        w2,
        h2,
        fill=THEME["amber"],
        border=None,
        radius=0.25,
    )
    tf = pill.text_frame
    tf.word_wrap = False
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.0)
    tf.margin_bottom = Inches(0.0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = "Up"
    r.font.name = FONT_MAIN
    r.font.size = Pt(15.5 * scale)
    r.font.bold = True
    r.font.color.rgb = THEME["bg"]
    return [s1, pill]


def add_header(
    slide,
    block_label: str,
    title: str,
    slide_num: int,
    total: int = 16,
    dark: bool = True,
    badge_bg: Optional[RGBColor] = None,
    badge_fg: Optional[RGBColor] = None,
):
    """
    Renders Cinema standard slide header:
    - Dark Navy slide background
    - Neon badge with section name
    - SkillUp Logo top right
    - Slide Title in Text High (#F8FAFC)
    - Subtle neon divider line
    - Footer with chapter info and slide pagination
    """
    set_bg(slide, THEME["bg"] if dark else THEME["surface"])
    if badge_bg is None:
        badge_bg = THEME["dark_cobalt_soft"]
    if badge_fg is None:
        badge_fg = THEME["cyber_cyan"]

    bw = calc_badge_width(block_label, 9.0, True, min_w=2.1)
    badge_sh = add_badge(slide, 0.55, 0.30, bw, 0.34, block_label, badge_bg, badge_fg, size=9.0, bold=True)
    # Right-aligned SkillUp Logo
    add_logo(slide, 11.61, 0.27, dark=dark, scale=0.92)

    title_col = THEME["text"]
    title_sh = add_text(slide, 0.55, 0.68, 12.23, 0.56, title, size=21.2, color=title_col, bold=True, line_spacing=1.08)

    line_col = THEME["line"]
    add_rect(slide, 0.55, 1.29, 12.23, 0.015, fill=line_col)

    # Footer (static cinema timeline anchor)
    add_rect(slide, 0.55, 7.02, 12.23, 0.012, fill=line_col)
    foot_col = THEME["muted"]
    add_text(
        slide,
        0.55,
        7.08,
        9.5,
        0.30,
        "SkillUp · Автономная отечественная образовательная платформа",
        size=9.2,
        color=foot_col,
        bold=False,
    )
    add_text(
        slide,
        11.2,
        7.08,
        1.58,
        0.30,
        f"{slide_num:02d} / {total:02d}",
        size=9.2,
        color=title_col,
        bold=True,
        align=PP_ALIGN.RIGHT,
    )
    return [badge_sh, title_sh]


def add_image_fit(
    slide,
    img_path: Union[str, Path],
    box_x: float,
    box_y: float,
    box_w: float,
    box_h: float,
    center: bool = True,
):
    """
    Adds image scaled to fit box preserving aspect ratio, centered in box.
    """
    img_path = Path(img_path)
    if not img_path.exists():
        fallback = get_asset_path(img_path.name)
        if fallback.exists():
            img_path = fallback
        else:
            raise FileNotFoundError(f"Missing asset image: {img_path}")

    with Image.open(img_path) as im:
        pw, ph = im.size
    ratio = pw / ph
    box_ratio = box_w / box_h
    if ratio > box_ratio:
        w = box_w
        h = w / ratio
    else:
        h = box_h
        w = h * ratio

    x = box_x + (box_w - w) / 2.0 if center else box_x
    y = box_y + (box_h - h) / 2.0 if center else box_y
    return slide.shapes.add_picture(str(img_path), Inches(x), Inches(y), Inches(w), Inches(h))


def set_notes(slide, text: str):
    """Sets speaker notes for the slide."""
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text.strip()
