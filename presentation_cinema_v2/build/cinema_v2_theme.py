"""
cinema_v2_theme.py
==================
Кинематографическая дизайн-система SkillUp Cinema v2 (Track B / PPTX Only).

Основана на эталонном визуале Слайда 08 WebRTC:
- Глубокий космический фон (Void Dark Navy: #070A12)
- Полупрозрачные карточки со свечением границ (#0D1322 / #1E293B)
- Неоновые акцентные узлы:
    * Hub Amber: #F59E0B (Центральный серверный узел, сигналинг, брокер)
    * Cyber Cyan: #06B6D4 (Активные видеопотоки, WebRTC, WebSocket)
    * Emerald Green: #10B981 (Двусторонний эфир, безопасность, окупаемость, 0 ₽)
    * Electric Indigo: #6366F1 (Ядро платформы, архитектура, база данных)
    * Violet Purple: #8B5CF6 (AI-модули, транскрипция Whisper, PWA)
    * Coral Pink: #F43F5E (Студенческий чат, геймификация XP, алерты)
- Чистая типографика: Segoe UI / Bahnschrift
- Гарантированный буфер TrueType-отступов >= 20%
- 100% чистый векторный логотип SkillUp (без отсутствующих глифов и символов [])
"""

from __future__ import annotations
import os
from pathlib import Path
from typing import Tuple, Dict, Any, Optional, List, Union

from PIL import Image, ImageDraw, ImageFont
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE

# ==============================================================================
# 1. 16:9 Widescreen Standard & Boundaries
# ==============================================================================

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
BUILD_DIR = ROOT / "presentation_cinema_v2" / "build"
ASSETS_DIR = BUILD_DIR / "assets"
OUT_PPTX = Path(os.environ.get("SKILLUP_CINEMA_V2_PPTX_PATH", str(ROOT / "presentation_cinema_v2" / "SkillUp_Cinema_v2.pptx")))
PREVIEWS_DIR = BUILD_DIR / "previews_pptx_v2"

SLIDE_W: float = 13.333
SLIDE_H: float = 7.500

CANVAS_MIN_X: float = 0.55
CANVAS_MAX_X: float = 12.78

# ==============================================================================
# 2. Master Cinema v2 Color Palette
# ==============================================================================

# Background & Void Card Surfaces
CLR_BG_VOID = RGBColor(0x07, 0x0A, 0x12)        # #070A12 - Ultra deep void
CLR_CARD_BG = RGBColor(0x0D, 0x13, 0x22)        # #0D1322 - Glassmorphic card surface
CLR_CARD_BORDER = RGBColor(0x1E, 0x29, 0x3B)    # #1E293B - Card border
CLR_CARD_BORDER_HI = RGBColor(0x33, 0x41, 0x55) # #334155 - High contrast border

# Neons
CLR_NEON_AMBER = RGBColor(0xF5, 0x9E, 0x0B)     # #F59E0B - Hub & Server Core
CLR_NEON_CYAN = RGBColor(0x06, 0xB6, 0xD4)      # #06B6D4 - Cyber Cyan / Live streams
CLR_NEON_GREEN = RGBColor(0x10, 0xB9, 0x81)     # #10B981 - Emerald / Success & Payback
CLR_NEON_INDIGO = RGBColor(0x63, 0x66, 0xF1)    # #6366F1 - Electric Indigo / Core
CLR_NEON_VIOLET = RGBColor(0x8B, 0x5C, 0xF6)    # #8B5CF6 - AI & Speech Whisper
CLR_NEON_PINK = RGBColor(0xF4, 0x3F, 0x5E)      # #F43F5E - Coral Pink / Chat & Alerts

# Text
CLR_TEXT_WHITE = RGBColor(0xF8, 0xFA, 0xFC)     # #F8FAFC - High contrast text
CLR_TEXT_MUTED = RGBColor(0x94, 0xA3, 0xB8)     # #94A3B8 - Slate secondary text
CLR_TEXT_DARK = RGBColor(0x64, 0x74, 0x8B)      # #64748B - Subdued labels
CLR_BADGE_BG = RGBColor(0x11, 0x18, 0x27)       # #111827 - Badge background

# Backward compatible THEME dictionary
THEME: Dict[str, RGBColor] = {
    "bg": CLR_BG_VOID,
    "dark_bg": CLR_BG_VOID,
    "surface": CLR_CARD_BG,
    "dark_surface": CLR_CARD_BG,
    "line": CLR_CARD_BORDER,
    "dark_line": CLR_CARD_BORDER,
    "line_light": CLR_CARD_BORDER_HI,
    "text": CLR_TEXT_WHITE,
    "dark_text": CLR_TEXT_WHITE,
    "muted": CLR_TEXT_MUTED,
    "dark_muted": CLR_TEXT_MUTED,
    "amber": CLR_NEON_AMBER,
    "hub": CLR_NEON_AMBER,
    "cyan": CLR_NEON_CYAN,
    "emerald": CLR_NEON_GREEN,
    "ok": CLR_NEON_GREEN,
    "indigo": CLR_NEON_INDIGO,
    "violet": CLR_NEON_VIOLET,
    "pink": CLR_NEON_PINK,
    "coral": CLR_NEON_PINK,
    "white": CLR_TEXT_WHITE,
    "cobalt": CLR_NEON_INDIGO,
    "cobalt_soft": RGBColor(0x1E, 0x1E, 0x45),
}
C = THEME

# Typography
FONT_TITLE = "Segoe UI"
FONT_BODY = "Segoe UI"
FONT_NUM = "Bahnschrift"
FONT_MONO = "Consolas"

# ==============================================================================
# 3. TrueType Metric Measurement
# ==============================================================================

_FONT_CACHE: Dict[Tuple[str, float, bool], ImageFont.FreeTypeFont] = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def _get_ttf(font_name: str, pt: float, bold: bool) -> ImageFont.FreeTypeFont:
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
        if os.path.exists(path):
            _FONT_CACHE[key] = ImageFont.truetype(path, px)
        else:
            return ImageFont.load_default()
    return _FONT_CACHE[key]


def measure_text_width_in(text: str, pt: float, bold: bool = False, font_name: str = FONT_TITLE) -> float:
    font = _get_ttf(font_name, pt, bold)
    return float(_MEASURE_DRAW.textlength(text, font=font)) / 96.0


def calc_badge_width(text: str, pt: float = 9.5, bold: bool = True, min_w: float = 0.50, max_w: float = 5.5) -> float:
    needed = measure_text_width_in(text, pt, bold, FONT_TITLE) * 1.25 + 0.32
    return max(min_w, min(max_w, round(needed, 2)))

# ==============================================================================
# 4. Standard Styling, Logo & Header Helpers
# ==============================================================================

def apply_slide_background(slide) -> None:
    """Устанавливает глубокий тёмный кинематографический фон #070A12."""
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = CLR_BG_VOID


def set_bg(slide, color: RGBColor = CLR_BG_VOID) -> None:
    apply_slide_background(slide)


def style_card_shape(shape, fill_color: RGBColor = CLR_CARD_BG, border_color: RGBColor = CLR_CARD_BORDER, border_width_pt: float = 1.0) -> None:
    """Стилизует карточку как полупрозрачную неоновую плашку."""
    try:
        shape.shadow.inherit = False
    except Exception:
        pass
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    if border_color is not None:
        shape.line.color.rgb = border_color
        shape.line.width = Pt(border_width_pt)
    else:
        shape.line.fill.background()


def add_logo(slide, x: float = 11.55, y: float = 0.32, scale: float = 0.85):
    """
    Создает чистый 100% векторный логотип SkillUp:
    'Skill' (белый текст) + 'Up' (янтарная пилюля с темным текстом).
    0 отсутствующих глифов, 0 символов [].
    """
    w1 = 0.58 * scale
    h1 = 0.36 * scale
    w2 = 0.44 * scale
    h2 = 0.32 * scale
    
    tb_skill = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w1), Inches(h1))
    tb_skill.name = "!!logo_skill"
    tf1 = tb_skill.text_frame
    tf1.word_wrap = False
    tf1.margin_left = tf1.margin_right = tf1.margin_top = tf1.margin_bottom = Inches(0)
    p1 = tf1.paragraphs[0]
    r1 = p1.add_run()
    r1.text = "Skill"
    r1.font.name = FONT_TITLE
    r1.font.size = Pt(16.0 * scale)
    r1.font.bold = True
    r1.font.color.rgb = CLR_TEXT_WHITE

    pill = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x + 0.56 * scale), Inches(y + 0.02 * scale),
        Inches(w2), Inches(h2)
    )
    pill.name = "!!logo_up"
    try:
        pill.shadow.inherit = False
        pill.adjustments[0] = 0.35
    except Exception:
        pass
    pill.fill.solid()
    pill.fill.fore_color.rgb = CLR_NEON_AMBER
    pill.line.fill.background()
    
    tf2 = pill.text_frame
    tf2.word_wrap = False
    tf2.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf2.margin_left = tf2.margin_right = tf2.margin_top = tf2.margin_bottom = Inches(0)
    p2 = tf2.paragraphs[0]
    p2.alignment = PP_ALIGN.CENTER
    r2 = p2.add_run()
    r2.text = "Up"
    r2.font.name = FONT_TITLE
    r2.font.size = Pt(14.0 * scale)
    r2.font.bold = True
    r2.font.color.rgb = CLR_BG_VOID
    
    return [tb_skill, pill]


def add_header(slide, act_pill: str, title: str, scene_idx: int, total_scenes: int = 16) -> Tuple[Any, Any, Any]:
    """
    Создает кинематографический верхний HUD в стиле Слайда 08:
    - Левый бейдж акта (розово-фиолетовый pill)
    - Главный заголовок сцены (21.5pt белый жирный)
    - Правый векторный логотип SkillUp и СЦЕНА XX / 16 (0 tofu глифов)
    """
    apply_slide_background(slide)

    # 1. Акт пилюля (слева вверху)
    bw = calc_badge_width(act_pill, 9.5, True, min_w=2.60)
    pill = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(0.55), Inches(0.35), Inches(bw), Inches(0.32)
    )
    pill.name = f"!!hud_act_pill_{scene_idx:02d}"
    pill.fill.solid()
    pill.fill.fore_color.rgb = RGBColor(0x23, 0x12, 0x28)
    pill.line.color.rgb = CLR_NEON_PINK
    pill.line.width = Pt(1.0)
    tf_p = pill.text_frame
    tf_p.word_wrap = False
    tf_p.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_p.margin_left = tf_p.margin_right = Inches(0.12)
    tf_p.margin_top = tf_p.margin_bottom = Inches(0.02)
    p_p = tf_p.paragraphs[0]
    p_p.text = act_pill.upper()
    p_p.alignment = PP_ALIGN.CENTER
    if p_p.runs:
        p_p.runs[0].font.name = FONT_TITLE
        p_p.runs[0].font.size = Pt(9.5)
        p_p.runs[0].font.bold = True
        p_p.runs[0].font.color.rgb = CLR_NEON_PINK

    # 2. Главный заголовок
    tb_title = slide.shapes.add_textbox(
        Inches(0.55), Inches(0.70), Inches(10.20), Inches(0.64)
    )
    tb_title.name = f"!!hud_title_{scene_idx:02d}"
    tf_t = tb_title.text_frame
    tf_t.word_wrap = True
    tf_t.vertical_anchor = MSO_ANCHOR.TOP
    tf_t.margin_left = tf_t.margin_right = Inches(0)
    tf_t.margin_top = tf_t.margin_bottom = Inches(0)
    p_t = tf_t.paragraphs[0]
    p_t.text = title
    if p_t.runs:
        p_t.runs[0].font.name = FONT_TITLE
        p_t.runs[0].font.size = Pt(20.0)
        p_t.runs[0].font.bold = True
        p_t.runs[0].font.color.rgb = CLR_TEXT_WHITE

    # 3. Правый логотип SkillUp и номер сцены
    add_logo(slide, 11.55, 0.32, scale=0.85)

    tb_sc = slide.shapes.add_textbox(Inches(10.80), Inches(0.66), Inches(1.98), Inches(0.28))
    tb_sc.name = f"!!hud_scene_badge_{scene_idx:02d}"
    tf_sc = tb_sc.text_frame
    tf_sc.word_wrap = False
    tf_sc.margin_left = tf_sc.margin_right = tf_sc.margin_top = tf_sc.margin_bottom = Inches(0)
    p_sc = tf_sc.paragraphs[0]
    p_sc.alignment = PP_ALIGN.RIGHT
    r_sc = p_sc.add_run()
    r_sc.text = f"СЦЕНА {scene_idx:02d} / {total_scenes:02d}"
    r_sc.font.name = FONT_TITLE
    r_sc.font.size = Pt(9.5)
    r_sc.font.bold = True
    r_sc.font.color.rgb = CLR_TEXT_MUTED

    # Bottom timeline anchor line
    line = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(0.55), Inches(7.05), Inches(12.23), Inches(0.012)
    )
    line.name = f"!!hud_bottom_line_{scene_idx:02d}"
    line.fill.solid()
    line.fill.fore_color.rgb = CLR_CARD_BORDER
    line.line.fill.background()

    # Footer caption
    foot = slide.shapes.add_textbox(Inches(0.55), Inches(7.10), Inches(9.50), Inches(0.28))
    foot.name = f"!!hud_footer_{scene_idx:02d}"
    ftf = foot.text_frame
    ftf.word_wrap = False
    ftf.vertical_anchor = MSO_ANCHOR.TOP
    ftf.margin_left = ftf.margin_right = ftf.margin_top = ftf.margin_bottom = Inches(0)
    fp = ftf.paragraphs[0]
    fr = fp.add_run()
    fr.text = "SkillUp · Отечественная образовательная среда с топологией микросервисов"
    fr.font.name = FONT_BODY
    fr.font.size = Pt(9.0)
    fr.font.color.rgb = CLR_TEXT_MUTED

    return (pill, tb_title, tb_sc)


def add_card(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: RGBColor = CLR_CARD_BG,
    border: Optional[RGBColor] = CLR_CARD_BORDER,
    border_pt: float = 1.0,
    radius: float = 0.06,
    name: Optional[str] = None,
):
    clamped_x = max(CANVAS_MIN_X, min(CANVAS_MAX_X - w, x))
    sh = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(clamped_x), Inches(y), Inches(w), Inches(h)
    )
    if name:
        sh.name = name
    try:
        sh.shadow.inherit = False
        sh.adjustments[0] = radius
    except Exception:
        pass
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
    font_name: str = FONT_BODY,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing: float = 1.15,
    name: Optional[str] = None,
):
    if color is None:
        color = CLR_TEXT_WHITE
    clamped_x = max(CANVAS_MIN_X, min(CANVAS_MAX_X - w, x))
    tb = slide.shapes.add_textbox(Inches(clamped_x), Inches(y), Inches(w), Inches(h))
    if name:
        tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = tf.margin_right = Inches(0.04)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = line
        r.font.name = font_name
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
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
    name: Optional[str] = None,
):
    clamped_x = max(CANVAS_MIN_X, min(CANVAS_MAX_X - w, x))
    tb = slide.shapes.add_textbox(Inches(clamped_x), Inches(y), Inches(w), Inches(h))
    if name:
        tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = tf.margin_right = Inches(0.04)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    first = True
    for item in items:
        if len(item) == 5:
            txt, sz, col, bld, sp = item
            fname = FONT_BODY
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


def set_notes(slide, text: str):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text.strip()


def get_asset_path(name: str) -> Path:
    p = ASSETS_DIR / name
    if not p.exists():
        fallback = ROOT / "presentation_cinema" / "build" / "assets" / name
        if fallback.exists():
            return fallback
    return p
