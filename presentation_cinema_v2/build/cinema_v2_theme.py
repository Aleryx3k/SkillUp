"""
cinema_v2_theme.py
==================
Официальная дизайн-система SkillUp Cinema v2 (100% ДНК бренда из spa/src/styles/tokens.css).

Особенности:
- Чередование Светлой базовой темы (#EDF1FA / #FFFFFF) и Тёмной индиго-темы (#0B0C18 / #14172E)
- Фирменная палитра: Кобальт (#2F4BFF / #4864FF), Лимонный (#FFE45C + #14152E), Малиновый (#D81B7A), Изумрудный (#0B5C41 / #34D399)
- Безопасная типографика без tofu: строго Segoe UI и Consolas (0 Bahnschrift!)
- Строгий Canvas Clamping [0.55", 12.783"] и защитная зона футера y <= 6.95"
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

# Размеры слайда 16:9
SLIDE_W: float = 13.333
SLIDE_H: float = 7.500
MARGIN_X: float = 0.55
CANVAS_MIN_X: float = 0.55
CANVAS_MAX_X: float = 12.783
CONTENT_W: float = 12.233
CONTENT_TOP_Y: float = 1.25
CONTENT_MAX_Y: float = 6.96  # Строго выше разделителя футера (y=7.04")

# Директория HD-ассетов
BUILD_DIR = Path(__file__).resolve().parent
ASSETS_DIR = BUILD_DIR / "assets"
HD_DIR = ASSETS_DIR / "hd"
ICONS_DIR = HD_DIR / "icons"

# Шрифты (без Bahnschrift для полного исключения tofu)
FONT_TITLE: str = "Segoe UI"
FONT_BODY: str = "Segoe UI"
FONT_NUM: str = "Segoe UI"
FONT_MONO: str = "Consolas"

# ==============================================================================
# ОФИЦИАЛЬНЫЕ ЦВЕТОВЫЕ ТОКЕНЫ SKILLUP (spa/src/styles/tokens.css)
# ==============================================================================

# Light theme
LIGHT_BG = RGBColor(0xED, 0xF1, 0xFA)
LIGHT_CARD = RGBColor(0xFF, 0xFF, 0xFF)
LIGHT_SOFT = RGBColor(0xF3, 0xF6, 0xFE)
LIGHT_BORDER = RGBColor(0xD6, 0xDD, 0xF0)
LIGHT_BORDER_HI = RGBColor(0xB8, 0xC2, 0xE0)
LIGHT_INK = RGBColor(0x14, 0x15, 0x2E)
LIGHT_MUTED = RGBColor(0x54, 0x59, 0x76)
LIGHT_SUBTLE = RGBColor(0x84, 0x8A, 0xA8)

# Dark theme
DARK_BG = RGBColor(0x0B, 0x0C, 0x18)
DARK_CARD = RGBColor(0x14, 0x17, 0x2E)
DARK_SOFT = RGBColor(0x1B, 0x1F, 0x3D)
DARK_BORDER = RGBColor(0x2A, 0x31, 0x54)
DARK_INK = RGBColor(0xF4, 0xF5, 0xFC)
DARK_MUTED = RGBColor(0xA3, 0xA9, 0xC9)
DARK_SUBTLE = RGBColor(0x6E, 0x76, 0x9C)

# Brand Accents
COBALT = RGBColor(0x2F, 0x4B, 0xFF)
COBALT_HOVER = RGBColor(0x20, 0x36, 0xD6)
COBALT_SOFT = RGBColor(0xE8, 0xED, 0xFF)
COBALT_DARK = RGBColor(0x48, 0x64, 0xFF)
COBALT_LIGHT_TXT = RGBColor(0x8F, 0xA3, 0xFF)
COBALT_DARK_SOFT = RGBColor(0x1D, 0x23, 0x50)

LEMON = RGBColor(0xFF, 0xE4, 0x5C)
LEMON_INK = RGBColor(0x14, 0x15, 0x2E)
LEMON_SOFT = RGBColor(0xFF, 0xF7, 0xCC)
LEMON_DARK_SOFT = RGBColor(0x33, 0x2C, 0x12)

PINK = RGBColor(0xD8, 0x1B, 0x7A)
PINK_SOFT = RGBColor(0xFD, 0xE7, 0xF2)
PINK_DARK = RGBColor(0xFF, 0x6F, 0xB5)
PINK_DARK_SOFT = RGBColor(0x3A, 0x18, 0x30)

EMERALD = RGBColor(0x0B, 0x5C, 0x41)
EMERALD_SOFT = RGBColor(0xD6, 0xF5, 0xE8)
EMERALD_DARK = RGBColor(0x34, 0xD3, 0x99)
EMERALD_DARK_SOFT = RGBColor(0x11, 0x3D, 0x31)

INDIGO = RGBColor(0x5B, 0x4B, 0xFF)
INDIGO_SOFT = RGBColor(0xEC, 0xE9, 0xFF)
INDIGO_DARK = RGBColor(0xB7, 0xA6, 0xFF)
INDIGO_DARK_SOFT = RGBColor(0x23, 0x1F, 0x4D)

DANGER = RGBColor(0xC2, 0x26, 0x4B)
DANGER_SOFT = RGBColor(0xFE, 0xE2, 0xE8)

WHITE = RGBColor(0xFF, 0xFF, 0xFF)

# Обратная совместимость алиасов для вспомогательных скриптов
CLR_BG_VOID = DARK_BG
CLR_BG_DEEP = DARK_BG
CLR_CARD_BG = LIGHT_CARD
CLR_CARD_BORDER = LIGHT_BORDER
CLR_CARD_BORDER_HI = COBALT
CLR_TEXT_WHITE = DARK_INK
CLR_TEXT_MUTED = LIGHT_MUTED
CLR_TEXT_DIM = LIGHT_SUBTLE
CLR_NEON_AMBER = LEMON
CLR_NEON_CYAN = COBALT
CLR_NEON_GREEN = EMERALD_DARK
CLR_NEON_INDIGO = INDIGO
CLR_NEON_PINK = PINK
CLR_NEON_VIOLET = INDIGO_DARK

_TTF_CACHE: Dict[Tuple[str, float, bool], ImageFont.FreeTypeFont] = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def _get_ttf(font_name: str, pt: float, bold: bool = False) -> ImageFont.FreeTypeFont:
    key = (font_name.lower(), round(pt, 2), bool(bold))
    if key not in _TTF_CACHE:
        px = max(8, int(round(pt * 96.0 / 72.0)))
        fn = font_name.lower()
        if "consolas" in fn and os.path.exists(r"C:\Windows\Fonts\consolab.ttf" if bold else r"C:\Windows\Fonts\consola.ttf"):
            path = r"C:\Windows\Fonts\consolab.ttf" if bold else r"C:\Windows\Fonts\consola.ttf"
        elif bold and os.path.exists(r"C:\Windows\Fonts\segoeuib.ttf"):
            path = r"C:\Windows\Fonts\segoeuib.ttf"
        elif os.path.exists(r"C:\Windows\Fonts\segoeui.ttf"):
            path = r"C:\Windows\Fonts\segoeui.ttf"
        else:
            path = r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf"
        _TTF_CACHE[key] = ImageFont.truetype(path, px)
    return _TTF_CACHE[key]


def measure_text_w(text: str, pt: float, bold: bool = False, font_name: str = FONT_BODY) -> float:
    font = _get_ttf(font_name, pt, bold)
    return float(_MEASURE_DRAW.textlength(text, font=font)) / 96.0


def calc_badge_width(
    text: str,
    pt: float = 8.5,
    bold: bool = True,
    min_w: float = 0.80,
    max_w: float = 6.00,
) -> float:
    w_in = measure_text_w(text, pt, bold, FONT_BODY) * 1.24 + 0.34
    return max(min_w, min(max_w, round(w_in, 2)))


def clamp_x(x: float, w: float) -> float:
    if x < CANVAS_MIN_X:
        x = CANVAS_MIN_X
    if x + w > CANVAS_MAX_X:
        x = max(CANVAS_MIN_X, CANVAS_MAX_X - w)
    return round(x, 3)


def safe_text(s: str) -> str:
    """Гарантирует отсутствие нерендерящихся символов (tofu) в Segoe UI."""
    replacements = {
        "\u2212": "-",   # minus sign U+2212 -> ASCII hyphen-minus
        "✔": "+",
        "▶": ">",
        "🔒": "",
        "⚡": "",
        "★": "*",
        "✓": "+",
        "🎓": "",
        "🖥️": "",
        "🎬": "",
        "📡": "",
        "💼": "",
        "🤝": "",
    }
    for k, v in replacements.items():
        if k in s:
            s = s.replace(k, v)
    return s


def disable_shadow(shape: Any) -> None:
    try:
        shape.shadow.inherit = False
    except Exception:
        pass


def apply_slide_background(slide: Any, dark: bool = False) -> None:
    """Устанавливает фирменный фон слайда: светлый #EDF1FA или тёмный индиго #0B0C18."""
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = DARK_BG if dark else LIGHT_BG


def add_brand_logo(
    slide: Any,
    x: float,
    y: float,
    dark: bool = False,
    morph: bool = True,
    scale: float = 1.0,
    align_left: bool = False,
) -> Tuple[Any, Any]:
    """Рисует фирменный логотип: 'Skill' + лимонная плашка 'Up' (#FFE45C)."""
    sw = (0.54 if align_left else 0.56) * scale
    uw = 0.42 * scale
    h = 0.35 * scale
    pt_sz = round(14.5 * scale, 1)

    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(sw), Inches(h))
    tb.name = "!!logo_skill" if morph else "logo_skill"
    tf = tb.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT if align_left else PP_ALIGN.RIGHT
    r = p.add_run()
    r.text = "Skill"
    r.font.name = FONT_TITLE
    r.font.size = Pt(pt_sz)
    r.font.bold = True
    r.font.color.rgb = DARK_INK if dark else LIGHT_INK

    up_bg = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x + sw + 0.04 * scale),
        Inches(y + 0.01 * scale),
        Inches(uw),
        Inches(h - 0.02 * scale),
    )
    up_bg.name = "!!logo_up" if morph else "logo_up"
    disable_shadow(up_bg)
    try:
        up_bg.adjustments[0] = 0.25
    except Exception:
        pass
    up_bg.fill.solid()
    up_bg.fill.fore_color.rgb = LEMON
    up_bg.line.fill.background()

    tf_u = up_bg.text_frame
    tf_u.word_wrap = False
    tf_u.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_u.margin_left = tf_u.margin_right = tf_u.margin_top = tf_u.margin_bottom = Inches(0)
    p_u = tf_u.paragraphs[0]
    p_u.alignment = PP_ALIGN.CENTER
    r_u = p_u.add_run()
    r_u.text = "Up"
    r_u.font.name = FONT_TITLE
    r_u.font.size = Pt(pt_sz - 1.0)
    r_u.font.bold = True
    r_u.font.color.rgb = LEMON_INK

    return tb, up_bg


def add_footer(slide: Any, scene_num: int, total_scenes: int = 16, dark: bool = False) -> Tuple[Any, Any]:
    """Единый чистый футер слайда (y = 7.04" .. 7.36")."""
    line_clr = DARK_BORDER if dark else LIGHT_BORDER
    txt_clr = DARK_MUTED if dark else LIGHT_MUTED

    rule = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(MARGIN_X), Inches(7.04), Inches(CONTENT_W), Inches(0.012),
    )
    rule.name = f"hud_footer_line_{scene_num:02d}"
    disable_shadow(rule)
    rule.fill.solid()
    rule.fill.fore_color.rgb = line_clr
    rule.line.fill.background()

    tb_f = slide.shapes.add_textbox(Inches(MARGIN_X), Inches(7.10), Inches(9.80), Inches(0.28))
    tb_f.name = f"hud_footer_txt_{scene_num:02d}"
    tf_f = tb_f.text_frame
    tf_f.word_wrap = False
    tf_f.margin_left = tf_f.margin_right = tf_f.margin_top = tf_f.margin_bottom = Inches(0)
    pf = tf_f.paragraphs[0]
    rf = pf.add_run()
    rf.text = "SkillUp · LMS Platform · Open Server 5.4.3 / Linux · Self-Hosted On-Premise"
    rf.font.name = FONT_BODY
    rf.font.size = Pt(9.0)
    rf.font.color.rgb = txt_clr

    tb_n = slide.shapes.add_textbox(Inches(11.60), Inches(7.10), Inches(1.18), Inches(0.28))
    tb_n.name = f"hud_footer_num_{scene_num:02d}"
    tf_n = tb_n.text_frame
    tf_n.word_wrap = False
    tf_n.margin_left = tf_n.margin_right = tf_n.margin_top = tf_n.margin_bottom = Inches(0)
    pn = tf_n.paragraphs[0]
    pn.alignment = PP_ALIGN.RIGHT
    rn = pn.add_run()
    rn.text = f"{scene_num:02d} / {total_scenes:02d}"
    rn.font.name = FONT_BODY
    rn.font.size = Pt(9.0)
    rn.font.bold = True
    rn.font.color.rgb = txt_clr

    return tb_f, tb_n


def add_header(
    slide: Any,
    act_text: str,
    title_text: str,
    scene_num: int,
    total_scenes: int = 16,
    dark: bool = False,
    badge_bg: Optional[RGBColor] = None,
    badge_fg: Optional[RGBColor] = None,
) -> Tuple[Any, Any, Any]:
    """Добавляет каноническую шапку сцены + логотип SkillUp + футер."""
    if badge_bg is None:
        badge_bg = COBALT_DARK_SOFT if dark else COBALT_SOFT
    if badge_fg is None:
        badge_fg = COBALT_LIGHT_TXT if dark else COBALT

    ink = DARK_INK if dark else LIGHT_INK
    muted = DARK_MUTED if dark else LIGHT_MUTED
    line_clr = DARK_BORDER if dark else LIGHT_BORDER

    act_clean = safe_text(act_text).upper()
    bw = calc_badge_width(act_clean, pt=8.5, bold=True, min_w=1.80, max_w=5.20)
    pill = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(MARGIN_X), Inches(0.28), Inches(bw), Inches(0.30),
    )
    pill.name = "!!act_badge"
    disable_shadow(pill)
    try:
        pill.adjustments[0] = 0.50
    except Exception:
        pass
    pill.fill.solid()
    pill.fill.fore_color.rgb = badge_bg
    pill.line.fill.background()

    tf_p = pill.text_frame
    tf_p.word_wrap = False
    tf_p.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_p.margin_left = tf_p.margin_right = tf_p.margin_top = tf_p.margin_bottom = Inches(0)
    pp = tf_p.paragraphs[0]
    pp.alignment = PP_ALIGN.CENTER
    rp = pp.add_run()
    rp.text = act_clean
    rp.font.name = FONT_BODY
    rp.font.size = Pt(8.5)
    rp.font.bold = True
    rp.font.color.rgb = badge_fg

    # Заголовок слайда
    tb_t = slide.shapes.add_textbox(Inches(MARGIN_X), Inches(0.61), Inches(10.30), Inches(0.49))
    tb_t.name = f"hud_title_{scene_num:02d}"
    tf_t = tb_t.text_frame
    tf_t.word_wrap = True
    tf_t.vertical_anchor = MSO_ANCHOR.TOP
    tf_t.margin_left = tf_t.margin_right = tf_t.margin_top = tf_t.margin_bottom = Inches(0)
    pt_h = tf_t.paragraphs[0]
    rt_h = pt_h.add_run()
    rt_h.text = safe_text(title_text)
    rt_h.font.name = FONT_TITLE
    rt_h.font.size = Pt(19.0)
    rt_h.font.bold = True
    rt_h.font.color.rgb = ink

    # Логотип справа
    add_brand_logo(slide, x=11.74, y=0.26, dark=dark, morph=True, scale=1.0)

    # Индикатор сцены справа под логотипом
    tb_sc = slide.shapes.add_textbox(Inches(10.98), Inches(0.66), Inches(1.80), Inches(0.28))
    tb_sc.name = f"hud_scene_badge_{scene_num:02d}"
    tf_sc = tb_sc.text_frame
    tf_sc.word_wrap = False
    tf_sc.margin_left = tf_sc.margin_right = tf_sc.margin_top = tf_sc.margin_bottom = Inches(0)
    p_sc = tf_sc.paragraphs[0]
    p_sc.alignment = PP_ALIGN.RIGHT
    r_sc = p_sc.add_run()
    r_sc.text = f"СЦЕНА {scene_num:02d} / {total_scenes:02d}"
    r_sc.font.name = FONT_BODY
    r_sc.font.size = Pt(9.5)
    r_sc.font.bold = True
    r_sc.font.color.rgb = muted

    # Тонкая линия под шапкой
    hdr_rule = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(MARGIN_X), Inches(1.13), Inches(CONTENT_W), Inches(0.012),
    )
    hdr_rule.name = f"hud_top_line_{scene_num:02d}"
    disable_shadow(hdr_rule)
    hdr_rule.fill.solid()
    hdr_rule.fill.fore_color.rgb = line_clr
    hdr_rule.line.fill.background()

    add_footer(slide, scene_num=scene_num, total_scenes=total_scenes, dark=dark)
    return pill, tb_t, tb_sc
