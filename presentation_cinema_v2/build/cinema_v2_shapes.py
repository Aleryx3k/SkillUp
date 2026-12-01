"""
cinema_v2_shapes.py
===================
Библиотека чистых SaaS-компонентов в стиле SkillUp (spa/src/styles/tokens.css).

Полностью заменяет примитивные "планеты и шары" на высокоточные интерфейсные элементы:
- Карточки с мягкими границами и цветными акцентными полосами (без пересечений текста)
- Автоматически расширяемые пиллы-бейджи с 0 обрезаний
- Бейджи с 3x Hi-DPI PNG-иконками Lucide
- Витрины для реальных скриншотов и HD-диаграмм с сохранением пропорций (aspect-fit)
- Единые KPI-карточки в стиле SkillUp (Light & Dark)
- Фирменный мотив «4 ступени роста SkillUp»
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

from PIL import Image
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

import cinema_v2_theme as ct


def set_round(shape: Any, radius: float = 0.06) -> None:
    try:
        shape.adjustments[0] = radius
    except Exception:
        pass


def style_card_shape(
    card: Any,
    fill_color: Optional[RGBColor] = None,
    border_color: Optional[RGBColor] = None,
    line_width_pt: float = 1.0,
    radius: float = 0.06,
) -> None:
    """Стилизует прямоугольную скруглённую карточку."""
    ct.disable_shadow(card)
    set_round(card, radius)
    card.fill.solid()
    card.fill.fore_color.rgb = fill_color if fill_color is not None else ct.LIGHT_CARD
    if border_color is not None:
        card.line.color.rgb = border_color
        card.line.width = Pt(line_width_pt)
    else:
        card.line.fill.background()


def add_surface_card(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    dark: bool = False,
    fill_color: Optional[RGBColor] = None,
    border_color: Optional[RGBColor] = None,
    border_pt: float = 1.0,
    accent_left: Optional[RGBColor] = None,
    accent_top: Optional[RGBColor] = None,
    radius: float = 0.06,
    name: str = "card",
) -> Any:
    """Создаёт чистую SaaS-карточку с опциональной цветной акцентной полосой."""
    bg = fill_color or (ct.DARK_CARD if dark else ct.LIGHT_CARD)
    bd = border_color if border_color is not None else (ct.DARK_BORDER if dark else ct.LIGHT_BORDER)

    card = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h),
    )
    card.name = name
    style_card_shape(card, fill_color=bg, border_color=bd, line_width_pt=border_pt, radius=radius)

    if accent_left is not None:
        bar_l = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x + 0.06), Inches(y + 0.14), Inches(0.055), Inches(max(0.20, h - 0.28)),
        )
        bar_l.name = f"{name}_accent_l"
        ct.disable_shadow(bar_l)
        set_round(bar_l, 0.5)
        bar_l.fill.solid()
        bar_l.fill.fore_color.rgb = accent_left
        bar_l.line.fill.background()

    if accent_top is not None:
        bar_t = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x + 0.16), Inches(y + 0.07), Inches(max(0.40, w - 0.32)), Inches(0.045),
        )
        bar_t.name = f"{name}_accent_t"
        ct.disable_shadow(bar_t)
        set_round(bar_t, 0.5)
        bar_t.fill.solid()
        bar_t.fill.fore_color.rgb = accent_top
        bar_t.line.fill.background()

    return card


def add_pill(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    bg: RGBColor,
    fg: RGBColor,
    pt: float = 12.0,
    bold: bool = True,
    auto_w: bool = True,
    border_color: Optional[RGBColor] = None,
    name: str = "pill",
) -> Any:
    """Создаёт аккуратный скруглённый пилл-бейдж без обрезания текста (шрифт >= 12 pt)."""
    pt = max(float(pt), 12.0)
    h = max(float(h), 0.34)
    txt_clean = ct.safe_text(text)
    final_w = ct.calc_badge_width(txt_clean, pt=pt, bold=bold, min_w=w, max_w=8.4) if auto_w else w
    pill = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(final_w), Inches(h),
    )
    pill.name = name
    ct.disable_shadow(pill)
    set_round(pill, 0.50)
    pill.fill.solid()
    pill.fill.fore_color.rgb = bg
    if border_color is not None:
        pill.line.color.rgb = border_color
        pill.line.width = Pt(0.85)
    else:
        pill.line.fill.background()

    tf = pill.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = txt_clean
    r.font.name = ct.FONT_BODY
    r.font.size = Pt(pt)
    r.font.bold = bold
    r.font.color.rgb = fg
    return pill


def add_icon_badge(
    slide: Any,
    x: float,
    y: float,
    size: float,
    icon_name: str,
    bg_color: RGBColor,
    ink_icon: bool = False,
    radius: float = 0.26,
    name: str = "icon_badge",
) -> Tuple[Any, Optional[Any]]:
    """Создаёт цветной квадратный/круглый бейдж с чёткой PNG-иконкой Lucide внутри."""
    bg = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(size), Inches(size),
    )
    bg.name = f"{name}_bg"
    ct.disable_shadow(bg)
    set_round(bg, radius)
    bg.fill.solid()
    bg.fill.fore_color.rgb = bg_color
    bg.line.fill.background()

    suffix = "ink" if ink_icon else "white"
    icon_path = ct.ICONS_DIR / f"{icon_name}_{suffix}.png"
    pic = None
    if icon_path.exists():
        pad = size * 0.22
        isz = size - 2.0 * pad
        pic = slide.shapes.add_picture(
            str(icon_path),
            Inches(x + pad), Inches(y + pad),
            Inches(isz), Inches(isz),
        )
        pic.name = f"{name}_ico"
    return bg, pic


def add_picture_fit(
    slide: Any,
    img_path: Path,
    x: float,
    y: float,
    w: float,
    h: float,
    name: str = "picture",
) -> Optional[Any]:
    """Вписывает изображение в прямоугольник (x, y, w, h) с точным сохранением пропорций."""
    if not img_path.exists():
        return None
    with Image.open(img_path) as im:
        px_w, px_h = im.size
    if px_w <= 0 or px_h <= 0:
        return None
    scale = min(w / px_w, h / px_h)
    dw = px_w * scale
    dh = px_h * scale
    dx = x + (w - dw) / 2.0
    dy = y + (h - dh) / 2.0
    pic = slide.shapes.add_picture(str(img_path), Inches(dx), Inches(dy), Inches(dw), Inches(dh))
    pic.name = name
    return pic


def add_mockup_frame(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    img_path: Path,
    dark: bool = False,
    top_title: str = "",
    top_pill: Optional[Tuple[str, RGBColor, RGBColor]] = None,
    caption: str = "",
    border_color: Optional[RGBColor] = None,
    name: str = "mockup_frame",
) -> Tuple[Any, Optional[Any]]:
    """Создаёт стильную витрину-карточку с реальным скриншотом продукта внутри."""
    card = add_surface_card(
        slide, x, y, w, h, dark=dark,
        border_color=border_color, border_pt=1.1,
        radius=0.05, name=name,
    )
    ink = ct.DARK_INK if dark else ct.LIGHT_INK
    muted = ct.DARK_MUTED if dark else ct.LIGHT_MUTED

    pad_x = 0.18
    img_y = y + 0.16
    img_h = h - 0.32

    if top_title or top_pill:
        pw = 0.0
        if top_pill:
            ptxt, pbg, pfg = top_pill
            pw = ct.calc_badge_width(ptxt, pt=12.0, bold=True, min_w=1.2, max_w=3.2)
            add_pill(
                slide, x + w - pw - 0.16, y + 0.12, pw, 0.34,
                ptxt, pbg, pfg, pt=12.0, bold=True, auto_w=False, name=f"{name}_pill",
            )
        if top_title:
            title_w = (w - pw - 0.48) if top_pill else (w - 0.36)
            title_w = max(1.2, title_w)
            t_txt = ct.safe_text(top_title)
            needs_wrap = ct.measure_text_w(t_txt, 12.5, True, ct.FONT_TITLE) * 1.12 > title_w
            tb = slide.shapes.add_textbox(Inches(x + 0.18), Inches(y + 0.12), Inches(title_w), Inches(0.36))
            tb.name = f"{name}_title"
            tf = tb.text_frame
            tf.word_wrap = needs_wrap
            tf.vertical_anchor = MSO_ANCHOR.MIDDLE
            tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
            p = tf.paragraphs[0]
            r = p.add_run()
            r.text = t_txt
            r.font.name = ct.FONT_TITLE
            r.font.size = Pt(12.5)
            r.font.bold = True
            r.font.color.rgb = ink
        cap_h = 0.50 if caption else 0.0
        img_y = y + 0.54
        img_h = h - (0.54 + cap_h + 0.12)
    elif caption:
        cap_h = 0.50
        img_h = h - 0.72

    pic = add_picture_fit(
        slide, img_path,
        x + pad_x, img_y, w - 2 * pad_x, max(0.8, img_h),
        name=f"{name}_img",
    )

    if caption:
        cap_txt = ct.safe_text(caption)
        tb_c = slide.shapes.add_textbox(
            Inches(x + 0.18), Inches(y + h - 0.52), Inches(w - 0.36), Inches(0.46),
        )
        tb_c.name = f"{name}_cap"
        tf_c = tb_c.text_frame
        tf_c.word_wrap = True
        tf_c.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf_c.margin_left = tf_c.margin_right = tf_c.margin_top = tf_c.margin_bottom = Inches(0)
        pc = tf_c.paragraphs[0]
        pc.alignment = PP_ALIGN.CENTER
        pc.line_spacing = 1.10
        rc = pc.add_run()
        rc.text = cap_txt
        rc.font.name = ct.FONT_BODY
        rc.font.size = Pt(12.0)
        rc.font.color.rgb = muted

    return card, pic


def add_textbox(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    pt: float = 12.0,
    bold: bool = False,
    color: Optional[RGBColor] = None,
    align: PP_ALIGN = PP_ALIGN.LEFT,
    font_name: str = ct.FONT_BODY,
    line_spacing: float = 1.15,
    name: str = "txt",
) -> Any:
    pt = max(float(pt), 12.0)
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    lines = ct.safe_text(text).split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = line
        r.font.name = font_name
        r.font.size = Pt(pt)
        r.font.bold = bold
        r.font.color.rgb = color if color is not None else ct.LIGHT_INK
    return tb


def add_bullet_list(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    items: Sequence[str],
    dark: bool = False,
    pt: float = 12.0,
    bullet_color: Optional[RGBColor] = None,
    text_color: Optional[RGBColor] = None,
    space_after_pt: float = 5.0,
    name: str = "bullets",
) -> Any:
    """Чистый буллит-список без выхода за границы карточки (шрифт >= 12 pt)."""
    pt = max(float(pt), 12.0)
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)

    b_clr = bullet_color or (ct.COBALT_LIGHT_TXT if dark else ct.COBALT)
    t_clr = text_color or (ct.DARK_INK if dark else ct.LIGHT_INK)

    for idx, raw in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = 1.18
        p.space_after = Pt(space_after_pt)

        rb = p.add_run()
        rb.text = "•  "
        rb.font.name = ct.FONT_BODY
        rb.font.size = Pt(pt)
        rb.font.bold = True
        rb.font.color.rgb = b_clr

        rt = p.add_run()
        rt.text = ct.safe_text(raw)
        rt.font.name = ct.FONT_BODY
        rt.font.size = Pt(pt)
        rt.font.color.rgb = t_clr

    return tb


def add_kpi_strip(
    slide: Any,
    items: Sequence[Dict[str, Any]],
    y: float = 5.40,
    h: float = 1.48,
    dark: bool = False,
    gap: float = 0.20,
    morph_tags: bool = True,
) -> List[Any]:
    """
    Создаёт полосу из 3 или 4 KPI-карточек строго выше футера (y + h <= 6.94").
    Текст встроен внутрь text_frame самой карточки -> единый Morph и 0 пересечений линий!
    """
    n = len(items)
    card_w = (ct.CONTENT_W - gap * (n - 1)) / n
    ink = ct.DARK_INK if dark else ct.LIGHT_INK
    muted = ct.DARK_MUTED if dark else ct.LIGHT_MUTED
    bg = ct.DARK_CARD if dark else ct.LIGHT_CARD
    bd = ct.DARK_BORDER if dark else ct.LIGHT_BORDER

    cards: List[Any] = []
    for idx, item in enumerate(items):
        cx = ct.MARGIN_X + idx * (card_w + gap)
        val = ct.safe_text(str(item.get("val", "")))
        title = ct.safe_text(str(item.get("title", "")))
        desc = ct.safe_text(str(item.get("desc", "")))
        accent = item.get("color", ct.COBALT_DARK if dark else ct.COBALT)
        tag = item.get("tag", f"!!kpi_card_{idx + 1}")
        if not morph_tags:
            tag = tag.lstrip("!")

        card = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(cx), Inches(y), Inches(card_w), Inches(h),
        )
        card.name = tag
        style_card_shape(card, fill_color=bg, border_color=bd, line_width_pt=1.0, radius=0.08)

        # Короткая цветная полоска строго над текстом (margin_top = 0.18" > y + 0.12")
        bar = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(cx + 0.18), Inches(y + 0.08), Inches(0.46), Inches(0.040),
        )
        bar.name = f"kpi_bar_{idx + 1}"
        ct.disable_shadow(bar)
        set_round(bar, 0.5)
        bar.fill.solid()
        bar.fill.fore_color.rgb = accent
        bar.line.fill.background()

        tf = card.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = Inches(0.16)
        tf.margin_right = Inches(0.14)
        tf.margin_top = Inches(0.15)
        tf.margin_bottom = Inches(0.06)

        p0 = tf.paragraphs[0]
        p0.alignment = PP_ALIGN.LEFT
        p0.line_spacing = 1.05
        p0.space_after = Pt(1.5)
        r0 = p0.add_run()
        r0.text = val
        r0.font.name = ct.FONT_NUM
        r0.font.size = Pt(19.0 if n == 3 else 18.0)
        r0.font.bold = True
        r0.font.color.rgb = accent

        p1 = tf.add_paragraph()
        p1.alignment = PP_ALIGN.LEFT
        p1.line_spacing = 1.08
        p1.space_after = Pt(1.0)
        r1 = p1.add_run()
        r1.text = title
        r1.font.name = ct.FONT_TITLE
        r1.font.size = Pt(12.5)
        r1.font.bold = True
        r1.font.color.rgb = ink

        if desc:
            p2 = tf.add_paragraph()
            p2.alignment = PP_ALIGN.LEFT
            p2.line_spacing = 1.08
            r2 = p2.add_run()
            r2.text = desc
            r2.font.name = ct.FONT_BODY
            r2.font.size = Pt(12.0)
            r2.font.color.rgb = muted

        cards.append(card)
    return cards


def add_steps_motif(slide: Any, x: float, y: float, scale: float = 1.0, name: str = "steps_motif") -> List[Any]:
    """Фирменный визуальный мотив «4 ступени роста SkillUp» (серый -> индиго -> кобальт -> лимон Up)."""
    cols = [
        RGBColor(0x36, 0x3D, 0x62),
        RGBColor(0x4B, 0x5E, 0xC8),
        ct.COBALT,
        ct.LEMON,
    ]
    heights = [0.22, 0.36, 0.52, 0.72]
    bw = 0.20 * scale
    gap = 0.08 * scale
    shapes = []
    base_y = y + 0.72 * scale
    for i, (col, bh) in enumerate(zip(cols, heights)):
        bh_s = bh * scale
        bx = x + i * (bw + gap)
        by = base_y - bh_s
        bar = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(bx), Inches(by), Inches(bw), Inches(bh_s),
        )
        bar.name = f"{name}_{i+1}"
        ct.disable_shadow(bar)
        set_round(bar, 0.20)
        bar.fill.solid()
        bar.fill.fore_color.rgb = col
        bar.line.fill.background()
        shapes.append(bar)
    return shapes


def add_packet_dot(
    slide: Any,
    cx: float,
    cy: float,
    size: float = 0.11,
    fill_color: RGBColor = ct.COBALT_LIGHT_TXT,
    border_color: RGBColor = ct.WHITE,
    name: str = "pkt_dot",
) -> Any:
    """Светящаяся точка-пакет для анимации поверх 3x HD диаграммы WebRTC на Сл.08."""
    dot = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(cx - size / 2.0),
        Inches(cy - size / 2.0),
        Inches(size),
        Inches(size),
    )
    dot.name = name
    ct.disable_shadow(dot)
    dot.fill.solid()
    dot.fill.fore_color.rgb = fill_color
    dot.line.color.rgb = border_color
    dot.line.width = Pt(1.0)
    return dot
