"""
cinema_v2_shapes.py
===================
Фабрика 100% нативных векторных фигур PowerPoint (OOXML) для SkillUp Cinema v2:
- Центральные хабы с ореолом свечения (create_glow_hub / add_hub_node)
- Орбитальные узлы систем и пользователей (create_orbit_node / add_orbit_node)
- Соединительные линии и дуги передачи потоков (create_connector_line / add_curved_connector)
- Бегущие пакеты данных (create_packet_dots / add_packet_dot)
- Верхние чипы телеметрии и статусов (create_telemetry_chip / add_status_chip / add_metric_pill)
- Нижние карточки KPI и характеристик (create_kpi_bar_bottom / add_kpi_card)
- Большие фоновые контейнеры графов (add_glass_panel)
- Радарные маяки точек окупаемости (add_beacon)

Все фигуры снабжаются сквозными метками '!!' для нативного бесшовного морфинга в PowerPoint.
Поддерживаются обе конвенции именования (create_* и add_*).
"""

from __future__ import annotations
from typing import List, Dict, Any, Optional, Tuple, Union
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR

try:
    from presentation_cinema_v2.build.cinema_v2_theme import (
        CLR_BG_VOID,
        CLR_CARD_BG,
        CLR_CARD_BORDER,
        CLR_CARD_BORDER_HI,
        CLR_NEON_AMBER,
        CLR_NEON_CYAN,
        CLR_NEON_GREEN,
        CLR_NEON_INDIGO,
        CLR_NEON_VIOLET,
        CLR_NEON_PINK,
        CLR_TEXT_WHITE,
        CLR_TEXT_MUTED,
        CLR_TEXT_DARK,
        FONT_TITLE,
        FONT_BODY,
        FONT_NUM,
        FONT_MONO,
        style_card_shape,
    )
except ImportError:
    from cinema_v2_theme import (
        CLR_BG_VOID,
        CLR_CARD_BG,
        CLR_CARD_BORDER,
        CLR_CARD_BORDER_HI,
        CLR_NEON_AMBER,
        CLR_NEON_CYAN,
        CLR_NEON_GREEN,
        CLR_NEON_INDIGO,
        CLR_NEON_VIOLET,
        CLR_NEON_PINK,
        CLR_TEXT_WHITE,
        CLR_TEXT_MUTED,
        CLR_TEXT_DARK,
        FONT_TITLE,
        FONT_BODY,
        FONT_NUM,
        FONT_MONO,
        style_card_shape,
    )


def disable_shadow(shape) -> None:
    """Отключает тень для предотвращения визуальных артефактов в WPS Presentation."""
    try:
        shape.shadow.inherit = False
    except Exception:
        pass


# ==============================================================================
# 1. Фоновые панели созвездия
# ==============================================================================

def add_glass_panel(
    slide,
    x: float = 0.65,
    y: float = 1.60,
    w: float = 12.03,
    h: float = 4.80,
    bg_color: RGBColor = CLR_CARD_BG,
    border_color: RGBColor = CLR_CARD_BORDER,
    border_pt: float = 1.0,
    radius: float = 0.04,
    morph_name: Optional[str] = "!!glass_container",
) -> Any:
    """
    Создает большой фоновый контейнер (стеклянную панель созвездия).
    """
    panel = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if morph_name:
        panel.name = morph_name
    disable_shadow(panel)
    try:
        panel.adjustments[0] = radius
    except Exception:
        pass
    panel.fill.solid()
    panel.fill.fore_color.rgb = bg_color
    panel.line.color.rgb = border_color
    panel.line.width = Pt(border_pt)
    return panel


# ==============================================================================
# 2. Центральные хабы с ореолом свечения
# ==============================================================================

def create_glow_hub(
    slide,
    cx: float,
    cy: float,
    radius: float,
    tag: str,
    title: str,
    subtitle: str = "",
    color: RGBColor = CLR_NEON_AMBER,
    glow_color: Optional[RGBColor] = None,
    icon_char: str = "⚡"
) -> Tuple[Any, Any]:
    """
    Создает центральный серверный узел (Hub) с ореолом свечения:
    - Внешний ореол (полупрозрачный круг большего диаметра)
    - Внутренний акцентный шар с иконкой и подписями
    """
    if glow_color is None:
        glow_color = color

    # 1. Внешний ореол свечения
    halo_r = radius * 1.55
    halo = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(cx - halo_r / 2.0),
        Inches(cy - halo_r / 2.0),
        Inches(halo_r),
        Inches(halo_r)
    )
    halo.name = f"{tag}_halo"
    disable_shadow(halo)
    halo.fill.solid()
    halo.fill.fore_color.rgb = RGBColor(0x18, 0x1A, 0x24)
    halo.line.color.rgb = color
    halo.line.width = Pt(0.75)

    # 2. Внутреннее ядро узла
    core = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(cx - radius / 2.0),
        Inches(cy - radius / 2.0),
        Inches(radius),
        Inches(radius)
    )
    core.name = tag
    disable_shadow(core)
    core.fill.solid()
    core.fill.fore_color.rgb = color
    core.line.color.rgb = CLR_TEXT_WHITE
    core.line.width = Pt(1.5)

    tf = core.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.05)
    tf.margin_top = tf.margin_bottom = Inches(0.05)

    p0 = tf.paragraphs[0]
    p0.alignment = PP_ALIGN.CENTER
    r0 = p0.add_run()
    r0.text = icon_char
    r0.font.name = FONT_TITLE
    r0.font.size = Pt(18)
    r0.font.bold = True
    r0.font.color.rgb = CLR_BG_VOID

    # 3. Текстовая плашка описания хаба под/над ним
    label_w = 3.20
    label_h = 0.55
    tb = slide.shapes.add_textbox(
        Inches(cx - label_w / 2.0),
        Inches(cy - radius / 2.0 - 0.60),
        Inches(label_w),
        Inches(label_h)
    )
    tb.name = f"{tag}_label"
    tf_l = tb.text_frame
    tf_l.word_wrap = True
    tf_l.margin_left = tf_l.margin_right = Inches(0)
    tf_l.margin_top = tf_l.margin_bottom = Inches(0)

    p_t = tf_l.paragraphs[0]
    p_t.alignment = PP_ALIGN.CENTER
    r_t = p_t.add_run()
    r_t.text = title
    r_t.font.name = FONT_TITLE
    r_t.font.size = Pt(11.5)
    r_t.font.bold = True
    r_t.font.color.rgb = CLR_TEXT_WHITE

    if subtitle:
        p_sub = tf_l.add_paragraph()
        p_sub.alignment = PP_ALIGN.CENTER
        p_sub.space_before = Pt(1)
        r_sub = p_sub.add_run()
        r_sub.text = subtitle
        r_sub.font.name = FONT_TITLE
        r_sub.font.size = Pt(9.0)
        r_sub.font.color.rgb = color

    return halo, core


def add_hub_node(
    slide,
    cx: float = 6.66,
    cy: float = 4.06,
    w: float = 1.80,
    h: float = 1.10,
    title: str = "Workerman WS :5002",
    subtitle: str = "Сигналинг & SFU Relay",
    badge_text: str = "РФ STUN + TURN Relay",
    theme_color: RGBColor = CLR_NEON_AMBER,
    morph_name: str = "!!hub_core",
) -> Tuple[Any, Any, Any]:
    """
    Создает прямоугольный центральный серверный узел (Hub Core) с ореолом свечения и статусным бейджем:
    - Внешнее светящееся кольцо (Halo)
    - Внутреннее серверное ядро со скругленными углами
    - Текст с названием и ролью
    - Нижний бейдж протокола / юрисдикции
    """
    x = cx - w / 2.0
    y = cy - h / 2.0

    # 1. Внешний ореол свечения
    halo_pad = 0.22
    halo = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x - halo_pad),
        Inches(y - halo_pad),
        Inches(w + halo_pad * 2),
        Inches(h + halo_pad * 2),
    )
    halo.name = f"{morph_name}_halo"
    disable_shadow(halo)
    try:
        halo.adjustments[0] = 0.22
    except Exception:
        pass
    halo.fill.solid()
    halo.fill.fore_color.rgb = RGBColor(0x1A, 0x14, 0x0C)
    halo.line.color.rgb = theme_color
    halo.line.width = Pt(1.5)

    # 2. Центральное серверное ядро
    core = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    core.name = morph_name
    disable_shadow(core)
    try:
        core.adjustments[0] = 0.16
    except Exception:
        pass
    core.fill.solid()
    core.fill.fore_color.rgb = RGBColor(0x24, 0x1A, 0x0A)
    core.line.color.rgb = theme_color
    core.line.width = Pt(2.0)

    tf = core.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.06)
    tf.margin_top = Inches(0.06)
    tf.margin_bottom = Inches(0.18)

    p1 = tf.paragraphs[0]
    p1.alignment = PP_ALIGN.CENTER
    r1 = p1.add_run()
    r1.text = title
    r1.font.name = FONT_TITLE
    r1.font.size = Pt(11.5)
    r1.font.bold = True
    r1.font.color.rgb = CLR_TEXT_WHITE

    p2 = tf.add_paragraph()
    p2.alignment = PP_ALIGN.CENTER
    p2.space_before = Pt(2)
    r2 = p2.add_run()
    r2.text = subtitle
    r2.font.name = FONT_BODY
    r2.font.size = Pt(9.2)
    r2.font.color.rgb = theme_color

    # 3. Нижний прикрепленный бейдж
    bw = min(w + 0.10, 1.70)
    bh = 0.28
    bx = cx - bw / 2.0
    by = cy + h / 2.0 - 0.14
    badge = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(bx), Inches(by), Inches(bw), Inches(bh)
    )
    badge.name = f"{morph_name}_badge"
    disable_shadow(badge)
    try:
        badge.adjustments[0] = 0.5
    except Exception:
        pass
    badge.fill.solid()
    badge.fill.fore_color.rgb = CLR_BG_VOID
    badge.line.color.rgb = theme_color
    badge.line.width = Pt(1.0)

    btf = badge.text_frame
    btf.word_wrap = False
    btf.vertical_anchor = MSO_ANCHOR.MIDDLE
    btf.margin_left = btf.margin_right = Inches(0.04)
    btf.margin_top = btf.margin_bottom = Inches(0.01)
    bp = btf.paragraphs[0]
    bp.alignment = PP_ALIGN.CENTER
    br = bp.add_run()
    br.text = badge_text
    br.font.name = FONT_TITLE
    br.font.size = Pt(8.2)
    br.font.bold = True
    br.font.color.rgb = theme_color

    return (core, halo, badge)


# ==============================================================================
# 3. Орбитальные узлы
# ==============================================================================

def create_orbit_node(
    slide,
    x: float,
    y: float,
    size: float,
    tag: str,
    title: str,
    desc: str = "",
    icon_char: str = "●",
    color: RGBColor = CLR_NEON_CYAN,
    align_text: str = "right"
) -> Any:
    """
    Создает круглый орбитальный узел (клиент, микросервис, модуль):
    - Круглая иконка-узел с неоновой границей
    - Текстовый лейбл с выравниванием справа или слева
    """
    circle = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(x), Inches(y), Inches(size), Inches(size)
    )
    circle.name = tag
    disable_shadow(circle)
    circle.fill.solid()
    circle.fill.fore_color.rgb = color
    circle.line.color.rgb = CLR_TEXT_WHITE
    circle.line.width = Pt(1.25)

    tf_c = circle.text_frame
    tf_c.word_wrap = False
    tf_c.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_c.margin_left = tf_c.margin_right = Inches(0)
    tf_c.margin_top = tf_c.margin_bottom = Inches(0)
    p_c = tf_c.paragraphs[0]
    p_c.alignment = PP_ALIGN.CENTER
    r_c = p_c.add_run()
    r_c.text = icon_char
    r_c.font.name = FONT_TITLE
    r_c.font.size = Pt(size * 22)
    r_c.font.bold = True
    r_c.font.color.rgb = CLR_BG_VOID

    lbl_w = 2.40
    lbl_h = 0.50
    lbl_x = (x + size + 0.12) if align_text == "right" else (x - lbl_w - 0.12)
    lbl_y = y - 0.05

    tb = slide.shapes.add_textbox(
        Inches(lbl_x), Inches(lbl_y), Inches(lbl_w), Inches(lbl_h)
    )
    tb.name = f"{tag}_label"
    tf_l = tb.text_frame
    tf_l.word_wrap = True
    tf_l.margin_left = tf_l.margin_right = Inches(0)
    tf_l.margin_top = tf_l.margin_bottom = Inches(0)

    p0 = tf_l.paragraphs[0]
    p0.alignment = PP_ALIGN.LEFT if align_text == "right" else PP_ALIGN.RIGHT
    r0 = p0.add_run()
    r0.text = title
    r0.font.name = FONT_TITLE
    r0.font.size = Pt(11.0)
    r0.font.bold = True
    r0.font.color.rgb = CLR_TEXT_WHITE

    if desc:
        p1 = tf_l.add_paragraph()
        p1.alignment = PP_ALIGN.LEFT if align_text == "right" else PP_ALIGN.RIGHT
        p1.space_before = Pt(2)
        r1 = p1.add_run()
        r1.text = desc
        r1.font.name = FONT_TITLE
        r1.font.size = Pt(8.5)
        r1.font.color.rgb = CLR_TEXT_MUTED

    return circle


def add_orbit_node(
    slide,
    cx: float,
    cy: float,
    w: float = 1.35,
    h: float = 0.80,
    title: str = "Студент A",
    subtitle: str = "1080p видео",
    icon_label: str = "●",
    status_color: RGBColor = CLR_NEON_CYAN,
    border_color: Optional[RGBColor] = None,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает прямоугольный скругленный орбитальный узел (карточку):
    Включает статусный индикатор, имя узла и подстрочник потока данных.
    """
    x = cx - w / 2.0
    y = cy - h / 2.0

    if border_color is None:
        border_color = status_color

    node = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if morph_name:
        node.name = morph_name
    disable_shadow(node)
    try:
        node.adjustments[0] = 0.16
    except Exception:
        pass
    node.fill.solid()
    node.fill.fore_color.rgb = CLR_CARD_BG
    node.line.color.rgb = border_color
    node.line.width = Pt(1.2)

    tf = node.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.05)
    tf.margin_top = tf.margin_bottom = Inches(0.03)

    p1 = tf.paragraphs[0]
    p1.alignment = PP_ALIGN.CENTER
    
    r_dot = p1.add_run()
    r_dot.text = f"{icon_label} "
    r_dot.font.name = FONT_TITLE
    r_dot.font.size = Pt(9.5)
    r_dot.font.bold = True
    r_dot.font.color.rgb = status_color

    r_title = p1.add_run()
    r_title.text = title
    r_title.font.name = FONT_TITLE
    r_title.font.size = Pt(10.0)
    r_title.font.bold = True
    r_title.font.color.rgb = CLR_TEXT_WHITE

    if subtitle:
        p2 = tf.add_paragraph()
        p2.alignment = PP_ALIGN.CENTER
        p2.space_before = Pt(2)
        r2 = p2.add_run()
        r2.text = subtitle
        r2.font.name = FONT_BODY
        r2.font.size = Pt(8.4)
        r2.font.color.rgb = CLR_TEXT_MUTED

    return node


# ==============================================================================
# 4. Коннекторы и пакеты данных
# ==============================================================================

def create_connector_line(
    slide,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    tag: str,
    color: RGBColor = CLR_CARD_BORDER_HI,
    stroke_pt: float = 1.25
) -> Any:
    """Создает соединительную линию между узлами."""
    line = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT,
        Inches(x1), Inches(y1),
        Inches(x2), Inches(y2)
    )
    line.name = tag
    line.line.color.rgb = color
    line.line.width = Pt(stroke_pt)
    return line


def add_curved_connector(
    slide,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    color: RGBColor = CLR_NEON_CYAN,
    width_pt: float = 1.4,
    dashed: bool = False,
    connector_type=MSO_CONNECTOR.CURVE,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает плавный векторный коннектор / дугу созвездия между узлами.
    """
    conn = slide.shapes.add_connector(
        connector_type,
        Inches(x0), Inches(y0),
        Inches(x1), Inches(y1)
    )
    if morph_name:
        conn.name = morph_name
    conn.line.color.rgb = color
    conn.line.width = Pt(width_pt)
    return conn


def create_packet_dots(
    slide,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    tag_prefix: str,
    count: int = 3,
    color: RGBColor = CLR_NEON_AMBER,
    dot_size: float = 0.09
) -> List[Any]:
    """Создает светящиеся точки-пакеты данных вдоль соединительной линии."""
    dots = []
    for i in range(count):
        t = (i + 1) / (count + 1)
        px = x1 + (x2 - x1) * t
        py = y1 + (y2 - y1) * t
        dot = slide.shapes.add_shape(
            MSO_SHAPE.OVAL,
            Inches(px - dot_size / 2.0),
            Inches(py - dot_size / 2.0),
            Inches(dot_size),
            Inches(dot_size)
        )
        dot.name = f"{tag_prefix}_pkt_{i+1}"
        disable_shadow(dot)
        dot.fill.solid()
        dot.fill.fore_color.rgb = color
        dot.line.color.rgb = CLR_TEXT_WHITE
        dot.line.width = Pt(0.5)
        dots.append(dot)
    return dots


def add_packet_dot(
    slide,
    cx: float,
    cy: float,
    r: float = 0.09,
    color: RGBColor = CLR_NEON_CYAN,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает одиночную векторную точку пакета данных на траектории дуги.
    """
    dot = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(cx - r), Inches(cy - r),
        Inches(r * 2), Inches(r * 2)
    )
    if morph_name:
        dot.name = morph_name
    disable_shadow(dot)
    dot.fill.solid()
    dot.fill.fore_color.rgb = color
    dot.line.fill.background()
    return dot


# ==============================================================================
# 5. Чипы телеметрии и статусные пилюли
# ==============================================================================

def create_telemetry_chip(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    tag: str,
    label: str,
    value: str,
    color: RGBColor = CLR_NEON_CYAN,
    is_active: bool = True
) -> Any:
    """Создает верхний компактный статус-чип телеметрии (RTT, битрейт, кодек)."""
    chip = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    chip.name = tag
    disable_shadow(chip)
    try:
        chip.adjustments[0] = 0.24
    except Exception:
        pass
    chip.fill.solid()
    chip.fill.fore_color.rgb = RGBColor(0x0E, 0x14, 0x24)
    chip.line.color.rgb = color if is_active else CLR_CARD_BORDER
    chip.line.width = Pt(1.0)

    tf = chip.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0.02)

    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER

    r_lbl = p.add_run()
    r_lbl.text = label.upper() + (" " if value else "")
    r_lbl.font.name = FONT_TITLE
    r_lbl.font.size = Pt(7.5)
    r_lbl.font.bold = True
    r_lbl.font.color.rgb = CLR_TEXT_MUTED

    if value:
        r_val = p.add_run()
        r_val.text = value
        r_val.font.name = FONT_MONO
        r_val.font.size = Pt(9.5)
        r_val.font.bold = True
        r_val.font.color.rgb = color

    return chip


def add_status_chip(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    label: str,
    value: str,
    val_color: RGBColor = CLR_NEON_CYAN,
    bg_color: Optional[RGBColor] = None,
    border_color: Optional[RGBColor] = None,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает чип телеметрии с гибкой настройкой фона и рамки.
    """
    if bg_color is None:
        bg_color = CLR_CARD_BG
    if border_color is None:
        border_color = CLR_CARD_BORDER

    chip = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if morph_name:
        chip.name = morph_name
    disable_shadow(chip)
    try:
        chip.adjustments[0] = 0.24
    except Exception:
        pass
    chip.fill.solid()
    chip.fill.fore_color.rgb = bg_color
    chip.line.color.rgb = border_color
    chip.line.width = Pt(1.0)

    tf = chip.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0.01)

    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    if label:
        r_lbl = p.add_run()
        r_lbl.text = f"{label}: " if not label.endswith(":") else f"{label} "
        r_lbl.font.name = FONT_TITLE
        r_lbl.font.size = Pt(8.8)
        r_lbl.font.color.rgb = CLR_TEXT_MUTED

    r_val = p.add_run()
    r_val.text = value
    r_val.font.name = FONT_NUM if any(ch.isdigit() for ch in value) else FONT_TITLE
    r_val.font.size = Pt(10.0)
    r_val.font.bold = True
    r_val.font.color.rgb = val_color

    return chip


def add_metric_pill(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    fg_color: RGBColor = CLR_NEON_GREEN,
    bg_color: Optional[RGBColor] = None,
    border_color: Optional[RGBColor] = None,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает круглую пилюлю с активным статусом (например, ● WebRTC SFU RELAY ACTIVE).
    """
    if bg_color is None:
        bg_color = CLR_BG_VOID
    if border_color is None:
        border_color = fg_color

    pill = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if morph_name:
        pill.name = morph_name
    disable_shadow(pill)
    try:
        pill.adjustments[0] = 0.5
    except Exception:
        pass
    pill.fill.solid()
    pill.fill.fore_color.rgb = bg_color
    pill.line.color.rgb = border_color
    pill.line.width = Pt(1.0)

    tf = pill.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0.01)

    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_TITLE
    r.font.size = Pt(9.0)
    r.font.bold = True
    r.font.color.rgb = fg_color
    return pill


# ==============================================================================
# 6. Карточки KPI и характеристики
# ==============================================================================

def create_kpi_bar_bottom(
    slide,
    kpi_data: List[Dict[str, Any]],
    y: float = 5.75,
    h: float = 1.35
) -> List[Any]:
    """
    Создает 3-4 нижние карточки в эталонном стиле Слайда 08:
    Каждая карточка содержит:
    - Цветную верхнюю акцентную полоску
    - Большой показатель (22pt Segoe UI Bold / Bahnschrift)
    - Подзаголовок (10.5pt Segoe UI Bold)
    - Описание (8.5pt Segoe UI Muted)
    """
    cards = []
    x_start = 0.55
    spacing = 0.25
    try:
        from cinema_v2_theme import SLIDE_W
    except ImportError:
        from presentation_cinema_v2.build.cinema_v2_theme import SLIDE_W
    total_w = SLIDE_W - 2 * x_start
    card_w = (total_w - (len(kpi_data) - 1) * spacing) / len(kpi_data)

    for i, data in enumerate(kpi_data):
        cx = x_start + i * (card_w + spacing)
        color = data.get("color", CLR_NEON_INDIGO)
        tag = data.get("tag", f"!!kpi_card_{i+1}")

        card = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(cx), Inches(y), Inches(card_w), Inches(h)
        )
        card.name = tag
        disable_shadow(card)
        style_card_shape(card, fill_color=CLR_CARD_BG, border_color=CLR_CARD_BORDER)

        bar = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(cx + 0.18), Inches(y + 0.16), Inches(0.40), Inches(0.04)
        )
        bar.name = f"{tag}_bar"
        disable_shadow(bar)
        bar.fill.solid()
        bar.fill.fore_color.rgb = color
        bar.line.fill.background()

        tf = card.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = Inches(0.18)
        tf.margin_right = Inches(0.18)
        tf.margin_top = Inches(0.30)
        tf.margin_bottom = Inches(0.10)

        p0 = tf.paragraphs[0]
        r0 = p0.add_run()
        r0.text = data.get("val", "")
        r0.font.name = FONT_TITLE
        r0.font.size = Pt(17.5)
        r0.font.bold = True
        r0.font.color.rgb = color

        p1 = tf.add_paragraph()
        p1.space_before = Pt(2)
        r1 = p1.add_run()
        r1.text = data.get("title", "")
        r1.font.name = FONT_TITLE
        r1.font.size = Pt(10.5)
        r1.font.bold = True
        r1.font.color.rgb = CLR_TEXT_WHITE

        p2 = tf.add_paragraph()
        p2.space_before = Pt(2)
        r2 = p2.add_run()
        r2.text = data.get("desc", "")
        r2.font.name = FONT_TITLE
        r2.font.size = Pt(8.5)
        r2.font.color.rgb = CLR_TEXT_MUTED

        cards.append(card)

    return cards


def add_kpi_card(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    kpi_value: str,
    kpi_title: str,
    kpi_sub: str = "",
    accent_color: RGBColor = CLR_NEON_CYAN,
    morph_name: Optional[str] = None,
) -> Any:
    """
    Создает одиночную нижнюю / боковую KPI-карточку метрики.
    """
    card = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if morph_name:
        card.name = morph_name
    disable_shadow(card)
    try:
        card.adjustments[0] = 0.10
    except Exception:
        pass
    card.fill.solid()
    card.fill.fore_color.rgb = CLR_CARD_BG
    card.line.color.rgb = CLR_CARD_BORDER
    card.line.width = Pt(1.0)

    accent_bar = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(x + 0.16), Inches(y + 0.14), Inches(0.40), Inches(0.04)
    )
    if morph_name:
        accent_bar.name = f"{morph_name}_bar"
    disable_shadow(accent_bar)
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = accent_color
    accent_bar.line.fill.background()

    tb = slide.shapes.add_textbox(
        Inches(x + 0.14), Inches(y + 0.22), Inches(w - 0.28), Inches(h - 0.30)
    )
    if morph_name:
        tb.name = f"{morph_name}_text"
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.TOP
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)

    p_num = tf.paragraphs[0]
    r_num = p_num.add_run()
    r_num.text = kpi_value
    r_num.font.name = FONT_NUM
    r_num.font.size = Pt(21.0)
    r_num.font.bold = True
    r_num.font.color.rgb = accent_color

    p_title = tf.add_paragraph()
    p_title.space_before = Pt(3)
    r_title = p_title.add_run()
    r_title.text = kpi_title
    r_title.font.name = FONT_TITLE
    r_title.font.size = Pt(10.5)
    r_title.font.bold = True
    r_title.font.color.rgb = CLR_TEXT_WHITE

    if kpi_sub:
        p_sub = tf.add_paragraph()
        p_sub.space_before = Pt(2)
        r_sub = p_sub.add_run()
        r_sub.text = kpi_sub
        r_sub.font.name = FONT_BODY
        r_sub.font.size = Pt(8.8)
        r_sub.font.color.rgb = CLR_TEXT_MUTED

    return card


# ==============================================================================
# 7. Радарный маяк (Точка окупаемости)
# ==============================================================================

def add_beacon(
    slide,
    cx: float,
    cy: float,
    label: str = "★ ОКУПАЕМОСТЬ: 6,7 МЕС.",
    color: RGBColor = CLR_NEON_GREEN,
    morph_name: Optional[str] = "!!beacon_breakeven",
) -> Tuple[Any, Any]:
    """
    Создает маяк точки перелома / окупаемости (радарный узел + плашка со звездой).
    """
    r = 0.12
    dot = slide.shapes.add_shape(
        MSO_SHAPE.OVAL,
        Inches(cx - r), Inches(cy - r),
        Inches(r * 2), Inches(r * 2)
    )
    if morph_name:
        dot.name = f"{morph_name}_dot"
    disable_shadow(dot)
    dot.fill.solid()
    dot.fill.fore_color.rgb = color
    dot.line.color.rgb = CLR_TEXT_WHITE
    dot.line.width = Pt(1.5)

    bw = 2.45
    bh = 0.38
    bx = cx - bw / 2.0
    by = cy - bh - 0.14
    box = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(bx), Inches(by), Inches(bw), Inches(bh)
    )
    if morph_name:
        box.name = morph_name
    disable_shadow(box)
    try:
        box.adjustments[0] = 0.35
    except Exception:
        pass
    box.fill.solid()
    box.fill.fore_color.rgb = RGBColor(0x06, 0x36, 0x22)
    box.line.color.rgb = color
    box.line.width = Pt(1.4)

    tf = box.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = tf.margin_right = Inches(0.06)
    tf.margin_top = tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r_txt = p.add_run()
    r_txt.text = label
    r_txt.font.name = FONT_TITLE
    r_txt.font.size = Pt(9.5)
    r_txt.font.bold = True
    r_txt.font.color.rgb = color

    return (dot, box)
