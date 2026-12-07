"""
cinema_v2_scenes_p1.py
======================
Сцены 01–12 для SkillUp Cinema v2 (ГЭК Edition · 24 слайда, отображаемые номера 01/24 – 12/24).
Весь нативный текст строго >= 12.0 pt, чистый автокаскад (click_steps=[]),
только канонические Morph-теги !!logo_skill, !!logo_up, !!act_badge.
"""

from __future__ import annotations

import re
from typing import Any, List, Sequence, Tuple

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph
import cinema_v2_motion as motion


def _add_card_bullets(
    slide: Any,
    x: float,
    y: float,
    w: float,
    h: float,
    items: Sequence[str],
    dark: bool = False,
    pt: float = 12.0,
    bullet_color: RGBColor | None = None,
    space_after_pt: float = 3.0,
    line_spacing: float = 1.14,
    name: str = "bullets",
) -> Any:
    """Компактный буллит-список без выхода за границы карточки (шрифт >= 12 pt)."""
    pt = max(float(pt), 12.0)
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)

    b_clr = bullet_color or (ct.COBALT_LIGHT_TXT if dark else ct.COBALT)
    t_clr = ct.DARK_INK if dark else ct.LIGHT_INK

    for idx, raw in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after_pt)

        rb = p.add_run()
        rb.text = "•  "
        rb.font.name = ct.FONT_BODY
        rb.font.size = Pt(pt)
        rb.font.bold = True
        rb.font.color.rgb = b_clr

        for seg in re.split(r"(\*\*.*?\*\*)", ct.safe_text(raw)):
            if not seg:
                continue
            is_hl = seg.startswith("**") and seg.endswith("**") and len(seg) > 4
            rt = p.add_run()
            rt.text = seg[2:-2] if is_hl else seg
            rt.font.name = ct.FONT_BODY
            rt.font.size = Pt(pt)
            rt.font.bold = is_hl
            rt.font.color.rgb = b_clr if is_hl else t_clr

    return tb


def _add_arch_bus_strip(
    slide: Any,
    dark: bool,
    active_indices: Tuple[int, int],
) -> Tuple[List[Any], List[Tuple[float, float]]]:
    """Рисует 4-узловую горизонтальную шину слоёв (без off-canvas или лишних !!-тегов)."""
    bus_bg = cs.add_surface_card(
        slide, 0.55, 5.70, ct.CONTENT_W, 1.12,
        dark=dark,
        fill_color=ct.DARK_CARD if dark else ct.LIGHT_CARD,
        border_color=ct.DARK_BORDER if dark else ct.LIGHT_BORDER,
        radius=0.07,
        name="arch_bus_bg",
    )
    nodes_meta = [
        ("01 React 18 SPA", ct.COBALT_DARK_SOFT if dark else ct.COBALT_SOFT, ct.COBALT_LIGHT_TXT if dark else ct.COBALT),
        ("02 Laravel API (126)", ct.EMERALD_DARK_SOFT if dark else ct.EMERALD_SOFT, ct.EMERALD_DARK if dark else ct.EMERALD),
        ("03 Workerman WS :5002", ct.PINK_DARK_SOFT if dark else ct.PINK_SOFT, ct.PINK_DARK if dark else ct.PINK_BADGE),
        ("04 MySQL (41) + Files", ct.INDIGO_DARK_SOFT if dark else ct.INDIGO_SOFT, ct.INDIGO_DARK if dark else ct.INDIGO),
    ]
    node_shapes: List[Any] = []
    centers: List[Tuple[float, float]] = []
    nw, nh = 2.52, 0.56
    gap = 0.56
    start_x = 0.78
    ny = 5.98
    for idx, (label, nbg, nfg) in enumerate(nodes_meta):
        nx = start_x + idx * (nw + gap)
        is_active = idx in active_indices
        nd = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(nx), Inches(ny), Inches(nw), Inches(nh),
        )
        nd.name = f"arch_node_{idx + 1}"
        cs.style_card_shape(
            nd,
            fill_color=nbg if is_active else (ct.DARK_SOFT if dark else ct.LIGHT_SOFT),
            border_color=nfg if is_active else (ct.DARK_BORDER if dark else ct.LIGHT_BORDER),
            line_width_pt=2.2 if is_active else 0.9,
            radius=0.14,
        )
        tf = nd.text_frame
        tf.word_wrap = False
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.margin_left = tf.margin_right = Inches(0.06)
        tf.margin_top = tf.margin_bottom = Inches(0)
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = ct.safe_text(label)
        r.font.name = ct.FONT_TITLE
        r.font.size = Pt(12.0)
        r.font.bold = True
        r.font.color.rgb = nfg if is_active else (ct.DARK_MUTED if dark else ct.LIGHT_MUTED)
        node_shapes.append(nd)
        centers.append((nx + nw / 2.0, ny + nh / 2.0))

        if idx < 3:
            ax = nx + nw + 0.12
            arr = slide.shapes.add_shape(
                MSO_SHAPE.RIGHT_ARROW,
                Inches(ax), Inches(ny + 0.18), Inches(0.32), Inches(0.20),
            )
            arr.name = f"arch_arr_{idx + 1}"
            ct.disable_shadow(arr)
            arr.fill.solid()
            arr.fill.fore_color.rgb = ct.DARK_BORDER if dark else ct.LIGHT_BORDER_HI
            arr.line.fill.background()
            node_shapes.append(arr)

    return [bus_bg] + node_shapes, centers


# ==============================================================================
# СЦЕНА 00 (LIGHT, 01 / 25): ОФИЦИАЛЬНЫЙ ТИТУЛЬНЫЙ СЛАЙД (КСТ им. М.Ф. Панова)
# ==============================================================================

def build_slide_00_kst_title(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_standard_transition(slide, kind="fade", spd="med")

    # Полнокадровый фон шаблона КСТ им. М.Ф. Панова (префикс hud_ исключает ORPHAN GATE)
    bg_pic = slide.shapes.add_picture(
        str(ct.HD_DIR / "kst_title_bg.png"),
        Inches(0.0), Inches(0.0), width=Inches(ct.SLIDE_W), height=Inches(ct.SLIDE_H),
    )
    bg_pic.name = "hud_s00_kst_bg"

    navy_kst = RGBColor(0x24, 0x45, 0x5A)
    black_kst = RGBColor(0x00, 0x00, 0x00)

    # 1. Шапка образовательной организации (Arial 12.5 pt, h=1.54 без TIGHT)
    org_tb = slide.shapes.add_textbox(Inches(2.40), Inches(0.12), Inches(8.53), Inches(1.54))
    org_tb.name = "s00_org_txt"
    tf_o = org_tb.text_frame
    tf_o.word_wrap = True
    tf_o.margin_left = tf_o.margin_right = tf_o.margin_top = tf_o.margin_bottom = Inches(0)
    org_lines = [
        "ДЕПАРТАМЕНТ ОБРАЗОВАНИЯ И НАУКИ ГОРОДА МОСКВЫ",
        "ГОСУДАРСТВЕННОЕ БЮДЖЕТНОЕ ПРОФЕССИОНАЛЬНОЕ",
        "ОБРАЗОВАТЕЛЬНОЕ УЧРЕЖДЕНИЕ ГОРОДА МОСКВЫ",
        "«КОЛЛЕДЖ СОВРЕМЕННЫХ ТЕХНОЛОГИЙ",
        "имени Героя Советского Союза М.Ф. Панова»",
    ]
    for idx, txt in enumerate(org_lines):
        po = tf_o.paragraphs[0] if idx == 0 else tf_o.add_paragraph()
        po.alignment = PP_ALIGN.CENTER
        po.line_spacing = 1.12
        ro = po.add_run()
        ro.text = txt
        ro.font.name = "Arial"
        ro.font.size = Pt(12.5)
        ro.font.bold = False
        ro.font.color.rgb = navy_kst

    # 2. Заголовок «ДИПЛОМНАЯ РАБОТА»
    title_tb = slide.shapes.add_textbox(Inches(2.00), Inches(1.60), Inches(9.33), Inches(0.82))
    title_tb.name = "s00_diploma_title"
    tf_t = title_tb.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_right = tf_t.margin_top = tf_t.margin_bottom = Inches(0)
    pt_t = tf_t.paragraphs[0]
    pt_t.alignment = PP_ALIGN.CENTER
    rt_t = pt_t.add_run()
    rt_t.text = "ПРОЕКТНАЯ РАБОТА"
    rt_t.font.name = "Arial"
    rt_t.font.size = Pt(34.0)
    rt_t.font.bold = True
    rt_t.font.color.rgb = navy_kst

    # 3. Тема работы (подчёркнута как в официальном шаблоне)
    topic_tb = slide.shapes.add_textbox(Inches(0.75), Inches(2.52), Inches(9.50), Inches(1.35))
    topic_tb.name = "s00_hero_title"
    tf_h = topic_tb.text_frame
    tf_h.word_wrap = True
    tf_h.margin_left = tf_h.margin_right = tf_h.margin_top = tf_h.margin_bottom = Inches(0)

    p1 = tf_h.paragraphs[0]
    p1.alignment = PP_ALIGN.CENTER
    p1.line_spacing = 1.18
    r1_lbl = p1.add_run()
    r1_lbl.text = "Тема: "
    r1_lbl.font.name = "Arial"
    r1_lbl.font.size = Pt(24.0)
    r1_lbl.font.underline = False
    r1_lbl.font.color.rgb = black_kst

    r1_val = p1.add_run()
    r1_val.text = "SkillUp — образовательная LMS-платформа"
    r1_val.font.name = "Arial"
    r1_val.font.size = Pt(24.0)
    r1_val.font.underline = True
    r1_val.font.color.rgb = black_kst

    p2 = tf_h.add_paragraph()
    p2.alignment = PP_ALIGN.CENTER
    p2.line_spacing = 1.18
    r2_val = p2.add_run()
    r2_val.text = "с защищённым доступом"
    r2_val.font.name = "Arial"
    r2_val.font.size = Pt(24.0)
    r2_val.font.underline = True
    r2_val.font.color.rgb = black_kst

    # 4. Реквизиты (редактируемые поля по шаблону, Arial 16.0 pt)
    def _add_kst_meta(name: str, x: float, y: float, w: float, text: str) -> Any:
        tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(0.46))
        tb.name = name
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT
        p.line_spacing = 1.12
        r = p.add_run()
        r.text = text
        r.font.name = "Arial"
        r.font.size = Pt(16.0)
        r.font.bold = False
        r.font.color.rgb = black_kst
        return tb

    spec_tb = _add_kst_meta(
        "s00_meta_spec", 0.45, 4.68, 8.85,
        "Специальность: 09.02.07 Информационные системы и программирование",
    )
    group_tb = _add_kst_meta("s00_meta_group", 2.70, 5.18, 5.60, "Группа: СИП-213/25")
    stud_tb = _add_kst_meta("s00_meta_students", 2.70, 5.68, 5.60, "Студенты: Рытов А.А., Арапов Н.Р.")

    # 5. Город и год (bottom = 7.28" <= 7.305" в безопасной зоне)
    city_tb = slide.shapes.add_textbox(Inches(4.50), Inches(6.82), Inches(4.33), Inches(0.46))
    city_tb.name = "s00_city_year"
    tf_c = city_tb.text_frame
    tf_c.word_wrap = True
    tf_c.margin_left = tf_c.margin_right = tf_c.margin_top = tf_c.margin_bottom = Inches(0)
    pc = tf_c.paragraphs[0]
    pc.alignment = PP_ALIGN.CENTER
    rc = pc.add_run()
    rc.text = "Москва 2026 г."
    rc.font.name = "Arial"
    rc.font.size = Pt(17.0)
    rc.font.bold = False
    rc.font.color.rgb = navy_kst

    slide.notes_slide.notes_text_frame.text = (
        "Слайд 01 · Официальный титульный лист (КСТ им. М.Ф. Панова)\n\n"
        "Здравствуйте, уважаемые члены государственной экзаменационной комиссии! "
        "Представляем проектную работу по специальности 09.02.07 «Информационные системы и программирование», "
        "группа СИП-213/25. Разработчики — Рытов А.А. и Арапов Н.Р. "
        "Тема проекта: «SkillUp — образовательная LMS-платформа с защищённым доступом»."
    )

    _ = bg_pic
    auto_items: List[Any] = [
        (org_tb, "fade", 0, 280),
        (title_tb, "fade", 120, 280),
        (topic_tb, "fade", 240, 280),
        ([spec_tb, group_tb, stud_tb], "fade", 360, 280),
        (city_tb, "fade", 480, 280),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 01 (LIGHT, 02 / 25): ТИТУЛЬНЫЙ СЛАЙД ПРОЕКТА (09.02.07)
# ==============================================================================

def build_slide_01(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    # Верхняя шапка с каноническими !!act_badge, !!logo_skill, !!logo_up
    act_pill = cs.add_pill(
        slide, ct.MARGIN_X, 0.22, 5.20, 0.36,
        "ВЫПУСКНАЯ КВАЛИФИКАЦИОННАЯ РАБОТА · 09.02.07",
        ct.COBALT_SOFT, ct.COBALT, pt=12.0, bold=True, name="!!act_badge",
    )
    ct.add_brand_logo(slide, x=11.74, y=0.24, dark=False, morph=True, scale=1.0)

    # Блок образовательной организации
    org_card = cs.add_surface_card(
        slide, 0.55, 0.72, ct.CONTENT_W, 1.04,
        dark=False, fill_color=ct.LIGHT_SOFT, border_color=ct.LIGHT_BORDER,
        radius=0.06, name="s01_org_card",
    )
    org_tb = slide.shapes.add_textbox(Inches(0.80), Inches(0.80), Inches(ct.CONTENT_W - 0.50), Inches(0.88))
    org_tb.name = "s01_org_txt"
    tf_o = org_tb.text_frame
    tf_o.word_wrap = True
    tf_o.margin_left = tf_o.margin_right = tf_o.margin_top = tf_o.margin_bottom = Inches(0)
    org_lines = [
        ("Выпускная квалификационная работа", 14.5, True, ct.LIGHT_INK),
        ("Специальность 09.02.07 «Информационные системы и программирование»", 12.5, True, ct.COBALT),
    ]
    for idx, (txt, sz, bld, col) in enumerate(org_lines):
        po = tf_o.paragraphs[0] if idx == 0 else tf_o.add_paragraph()
        po.line_spacing = 1.15
        po.space_after = Pt(3.0)
        ro = po.add_run()
        ro.text = ct.safe_text(txt)
        ro.font.name = ct.FONT_TITLE
        ro.font.size = Pt(sz)
        ro.font.bold = bld
        ro.font.color.rgb = col

    # Центральная карточка темы ВКР
    hero_card = cs.add_surface_card(
        slide, 0.55, 1.92, ct.CONTENT_W, 2.52,
        dark=False, fill_color=ct.LIGHT_CARD, border_color=ct.COBALT, border_pt=1.3,
        accent_left=ct.COBALT, radius=0.07, name="s01_hero_card",
    )
    theme_pill = cs.add_pill(
        slide, 0.86, 2.10, 2.60, 0.34,
        "ТЕМА ВЫПУСКНОЙ РАБОТЫ",
        ct.LEMON, ct.LEMON_INK, pt=12.0, bold=True, name="s01_theme_pill",
    )
    hero_tb = slide.shapes.add_textbox(Inches(0.86), Inches(2.52), Inches(9.75), Inches(1.06))
    hero_tb.name = "s01_hero_title"
    tf_h = hero_tb.text_frame
    tf_h.word_wrap = True
    tf_h.margin_left = tf_h.margin_right = tf_h.margin_top = tf_h.margin_bottom = Inches(0)
    for idx, (line, col) in enumerate([
        ("SkillUp — образовательная LMS-платформа", ct.LIGHT_INK),
        ("с защищённым доступом", ct.COBALT),
    ]):
        ph = tf_h.paragraphs[0] if idx == 0 else tf_h.add_paragraph()
        ph.line_spacing = 1.08
        rh = ph.add_run()
        rh.text = line
        rh.font.name = ct.FONT_TITLE
        rh.font.size = Pt(24.0)
        rh.font.bold = True
        rh.font.color.rgb = col

    hero_sub = cs.add_textbox(
        slide, 0.86, 3.64, 9.75, 0.72,
        "Self-hosted веб-платформа полного цикла: курсы, WebRTC P2P вебинары, HLS AES-128 видео, автотесты и сертификаты с QR.",
        pt=12.5, bold=False, color=ct.LIGHT_MUTED, line_spacing=1.16, name="s01_hero_sub",
    )
    steps = cs.add_steps_motif(slide, 11.05, 2.62, scale=1.30, name="s01_steps")

    # Нижние карточки: Разработчик / Руководство + редактируемые поля
    dev_card = cs.add_surface_card(
        slide, 0.55, 4.60, 5.98, 1.78,
        dark=False, accent_top=ct.COBALT, radius=0.06, name="s01_dev_card",
    )
    dev_pill = cs.add_pill(
        slide, 0.80, 4.80, 2.65, 0.34,
        "АВТОРЫ И РАЗРАБОТЧИКИ", ct.COBALT_SOFT, ct.COBALT, pt=12.0, name="s01_dev_pill",
    )
    dev_txt = cs.add_textbox(
        slide, 0.80, 5.24, 5.48, 1.02,
        "Разработчики: Рытов А.А., Арапов Н.Р.\nНаправление: 09.02.07 (ИСиП)\nФормат: Self-hosted LMS · Open Server 5.4.3",
        pt=12.5, bold=False, color=ct.LIGHT_INK, line_spacing=1.22, name="s01_dev_txt",
    )

    sup_card = cs.add_surface_card(
        slide, 6.80, 4.60, 5.98, 1.78,
        dark=False, accent_top=ct.EMERALD, radius=0.06, name="s01_sup_card",
    )
    sup_pill = cs.add_pill(
        slide, 7.05, 4.80, 2.45, 0.34,
        "ПАРАМЕТРЫ ПРОЕКТА", ct.EMERALD_SOFT, ct.EMERALD, pt=12.0, name="s01_sup_pill",
    )
    sup_txt = cs.add_textbox(
        slide, 7.05, 5.24, 5.48, 1.02,
        "Стек: PHP 7.4 · Laravel 8 · React 18 · MySQL · WS :5002\nБаза кода: 126 маршрутов API · 41 табл. · 52 теста\nКачество: PHPStan Level 5 · GitHub Actions CI",
        pt=12.5, bold=False, color=ct.LIGHT_INK, line_spacing=1.22, name="s01_sup_txt",
    )

    city_tb = cs.add_textbox(
        slide, 0.55, 6.48, ct.CONTENT_W, 0.34,
        "Москва · 2026",
        pt=13.0, bold=True, color=ct.LIGHT_MUTED, align=PP_ALIGN.CENTER, name="s01_city_year",
    )

    ct.add_footer(slide, scene_num=1, dark=False)

    slide.notes_slide.notes_text_frame.text = (
        "Уважаемые члены комиссии! Представляем выпускную квалификационную работу "
        "по специальности 09.02.07 «Информационные системы и программирование». "
        "Тема проекта: «SkillUp — образовательная LMS-платформа с защищённым доступом», разработчики — Рытов А.А. и Арапов Н.Р. "
        "Это полностью автономная self-hosted система на PHP 7.4, Laravel 8, React 18, MySQL и Workerman WebSocket, "
        "реализующая полный цикл обучения, 126 маршрутов API /v1/*, 41 таблицу БД и 52 автотеста PHPUnit."
    )

    _ = act_pill
    auto_items: List[Any] = [
        ([org_card, org_tb], "fade", 0, 260),
        ([hero_card, theme_pill, hero_tb, hero_sub], "float_up", 60, 320),
        ([dev_card, dev_pill, dev_txt], "float_up", 140, 300),
        ([sup_card, sup_pill, sup_txt], "float_up", 200, 300),
        (city_tb, "fade", 260, 260),
    ] + [(st, "float_up", 120 + i * 45, 260) for i, st in enumerate(steps)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 02 (DARK, 02 / 24): ТИТУЛЬНАЯ ВИТРИНА SKILLUP
# ==============================================================================

def build_slide_02(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    # Канонические сквозные теги (!!act_badge, !!logo_skill, !!logo_up)
    cs.add_pill(
        slide, ct.MARGIN_X, 0.22, 4.60, 0.36,
        "ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · ВИТРИНА ПРОДУКТА",
        ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, pt=12.0, bold=True, name="!!act_badge",
    )
    ct.add_brand_logo(slide, x=11.74, y=0.24, dark=True, morph=True, scale=1.0)

    # Главный заголовок: раздельные параграфы (не слипающиеся в XML)
    tb_title = slide.shapes.add_textbox(Inches(0.55), Inches(0.84), Inches(5.90), Inches(2.05))
    tb_title.name = "s02_hero_title"
    tf = tb_title.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    for idx, (line, clr) in enumerate([
        ("SkillUp — удобное", ct.DARK_INK),
        ("онлайн-образование", ct.DARK_INK),
        ("с защищённым доступом", ct.LEMON),
    ]):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = 1.08
        p.space_after = Pt(2.0)
        r = p.add_run()
        r.text = line
        r.font.name = ct.FONT_TITLE
        r.font.size = Pt(26.0)
        r.font.bold = True
        r.font.color.rgb = clr

    tb_sub = cs.add_textbox(
        slide, 0.55, 2.98, 5.85, 1.32,
        "Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC P2P вебинары, "
        "защищённое HLS AES-128 видео, автопроверка знаний и PDF-сертификаты с QR-верификацией.",
        pt=12.5, bold=False, color=ct.DARK_MUTED, line_spacing=1.22, name="s02_hero_sub",
    )

    steps = cs.add_steps_motif(slide, 0.55, 4.44, scale=0.72, name="s02_steps")
    deploy_pill = cs.add_pill(
        slide, 1.66, 4.56, 4.46, 0.36,
        "PHP 7.4 · Laravel 8 · React 18 · MySQL",
        ct.DARK_SOFT, ct.DARK_INK, pt=12.0, bold=True,
        border_color=ct.DARK_BORDER, name="s02_stack_pill",
    )

    # Справа — реальный скриншот тёмной витрины (ниже зоны шапки/логотипа)
    mock_card, mock_pic = cs.add_mockup_frame(
        slide, 6.62, 0.78, 6.16, 4.40,
        ct.ASSETS_DIR / "mockup_landing_dark.png",
        dark=True, border_color=ct.DARK_BORDER, name="s02_mockup_card",
    )

    # 4 нижние KPI-карточки со строго верифицированными счётчиками main
    kpis = cs.add_kpi_strip(slide, [
        {"val": "126", "title": "маршрутов API (128 всего)", "desc": "25 контроллеров, 4 политики доступа", "color": ct.COBALT_LIGHT_TXT, "tag": "s02_kpi_1"},
        {"val": "41", "title": "таблица базы данных", "desc": "39 миграций MySQL, ключи UUIDv7", "color": ct.LEMON, "tag": "s02_kpi_2"},
        {"val": "52", "title": "автотеста PHPUnit", "desc": "22 Feature + 30 Unit, PHPStan L5", "color": ct.EMERALD_DARK, "tag": "s02_kpi_3"},
        {"val": "WebRTC", "title": "P2P + HLS AES-128", "desc": "Workerman WS :5002 и защита видео", "color": ct.PINK_DARK, "tag": "s02_kpi_4"},
    ], y=5.34, h=1.50, dark=True, gap=0.16, morph_tags=False)

    ct.add_footer(slide, scene_num=2, dark=True)

    slide.notes_slide.notes_text_frame.text = (
        "На втором слайде — продуктовая витрина SkillUp в тёмной теме. Платформа объединяет в одном "
        "self-hosted контуре онлайн-курсы, живые вебинары на базе WebRTC P2P и Workerman WS на порту 5002, "
        "потоковое видео HLS с шифрованием AES-128 и серверную выдачу PDF-сертификатов. "
        "В актуальной ветке main реализовано 126 маршрутов API /v1/* (128 всего с /health и /storage), "
        "41 таблица БД из 39 миграций и 52 автотеста PHPUnit при 0 ₽/мес затрат на лицензии ВКС."
    )

    mock_group: List[Any] = [mock_card] + ([mock_pic] if mock_pic is not None else [])
    auto_items: List[Any] = [
        (tb_title, "fly_right", 0, 280),
        (tb_sub, "fade", 80, 300),
        (mock_group, "float_up", 100, 340),
        (deploy_pill, "fade", 160, 280),
    ] + [(st, "float_up", 120 + i * 45, 280) for i, st in enumerate(steps)] + [
        (k, "float_up", 220 + i * 65, 320) for i, k in enumerate(kpis)
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 03 (LIGHT, 03 / 24): СТРУКТУРА ЗАЩИТЫ — 5 БЛОКОВ
# ==============================================================================

def build_slide_03(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "СТРУКТУРА ЗАЩИТЫ",
        "Пять ключевых блоков доклада и демонстрации", 3, dark=False,
    )

    blocks = [
        {
            "num": "01", "rng": "Слайды 04–08", "icon": "layers", "col": ct.COBALT, "bg": ct.COBALT_SOFT,
            "title": "Обзор, аналоги и архитектура",
            "desc": "Цель и задачи ВКР, сравнение с аналогами, модель RBAC, 4-слойная архитектура и ER-модель (41 таблица).",
        },
        {
            "num": "02", "rng": "Слайды 09–13", "icon": "users", "col": ct.EMERALD, "bg": ct.EMERALD_SOFT,
            "title": "Путь студента, кабинет и админка",
            "desc": "6 этапов обучения, живые экраны SPA, личный кабинет, модули Teacher/Admin и PDF-сертификаты с QR.",
        },
        {
            "num": "03", "rng": "Слайды 14–16", "icon": "video", "col": ct.PINK_BADGE, "bg": ct.PINK_SOFT,
            "title": "Интерактивные технологии",
            "desc": "Вебинары WebRTC P2P + WS :5002, чат с лимитом 6/10с, опросы, QuizEngine (4 типа) и урок HLS.",
        },
        {
            "num": "04", "rng": "Слайды 17–20", "icon": "shield", "col": ct.INDIGO, "bg": ct.INDIGO_SOFT,
            "title": "Безопасность, медиа и качество",
            "desc": "JWT Bearer + 2FA TOTP, контур OWASP, конвейер HLS AES-128 + Whisper, FileStorage и CI (52 теста).",
        },
        {
            "num": "05", "rng": "Слайды 21–24", "icon": "trending", "col": ct.LEMON_INK, "bg": ct.LEMON,
            "title": "Экономика, roadmap и внедрение",
            "desc": "Анализ TCO и окупаемость 6,7–8,2 мес., дорожная карта Q1–Q4 (18 мес.), Open Server 5.4.3 и итоги ВКР.",
        },
    ]

    block_groups: List[List[Any]] = []
    for i in range(3):
        b = blocks[i]
        cx = 0.55 + i * (3.91 + 0.25)
        cy, cw, ch = 1.32, 3.91, 2.66
        card = cs.add_surface_card(
            slide, cx, cy, cw, ch, dark=False,
            accent_left=b["col"], radius=0.07, name=f"s03_block_{i+1}",
        )
        p_num = cs.add_pill(slide, cx + 0.22, cy + 0.20, 0.56, 0.34, b["num"], b["bg"], b["col"], pt=12.0, auto_w=False, name=f"s03_num_{i+1}")
        ico_bg, ico_pic = cs.add_icon_badge(slide, cx + 0.88, cy + 0.19, 0.36, b["icon"], b["col"], ink_icon=False, name=f"s03_ico_{i+1}")
        p_rng = cs.add_pill(slide, cx + cw - 1.88, cy + 0.20, 1.68, 0.34, b["rng"], ct.LIGHT_SOFT, ct.LIGHT_MUTED, pt=12.0, auto_w=False, name=f"s03_rng_{i+1}")
        tb_t = cs.add_textbox(slide, cx + 0.22, cy + 0.70, cw - 0.40, 0.48, b["title"], pt=13.5, bold=True, color=ct.LIGHT_INK, name=f"s03_bt_{i+1}")
        tb_d = cs.add_textbox(slide, cx + 0.22, cy + 1.22, cw - 0.40, 1.28, b["desc"], pt=12.0, bold=False, color=ct.LIGHT_MUTED, line_spacing=1.20, name=f"s03_bd_{i+1}")
        grp: List[Any] = [card, p_num, p_rng, ico_bg]
        if ico_pic is not None:
            grp.append(ico_pic)
        grp.extend([tb_t, tb_d])
        block_groups.append(grp)

    for j in range(2):
        b = blocks[3 + j]
        cx = 0.865 + j * (5.60 + 0.40)
        cy, cw, ch = 4.18, 5.60, 2.66
        is_lemon = (b["num"] == "05")
        card = cs.add_surface_card(
            slide, cx, cy, cw, ch, dark=False,
            accent_left=ct.LEMON if is_lemon else b["col"],
            radius=0.07, name=f"s03_block_{4+j}",
        )
        p_num = cs.add_pill(slide, cx + 0.24, cy + 0.20, 0.56, 0.34, b["num"], b["bg"], b["col"], pt=12.0, auto_w=False, name=f"s03_num_{4+j}")
        ico_bg, ico_pic = cs.add_icon_badge(
            slide, cx + 0.90, cy + 0.19, 0.36, b["icon"],
            ct.LEMON if is_lemon else b["col"], ink_icon=is_lemon, name=f"s03_ico_{4+j}",
        )
        p_rng = cs.add_pill(slide, cx + cw - 1.88, cy + 0.20, 1.68, 0.34, b["rng"], ct.LIGHT_SOFT, ct.LIGHT_MUTED, pt=12.0, auto_w=False, name=f"s03_rng_{4+j}")
        tb_t = cs.add_textbox(slide, cx + 0.24, cy + 0.70, cw - 0.44, 0.46, b["title"], pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s03_bt_{4+j}")
        tb_d = cs.add_textbox(slide, cx + 0.24, cy + 1.22, cw - 0.44, 1.28, b["desc"], pt=12.0, bold=False, color=ct.LIGHT_MUTED, line_spacing=1.22, name=f"s03_bd_{4+j}")
        grp = [card, p_num, p_rng, ico_bg]
        if ico_pic is not None:
            grp.append(ico_pic)
        grp.extend([tb_t, tb_d])
        block_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "Доклад структурирован в пять последовательных блоков на 24 слайдах. Первый блок (слайды 04–08) раскрывает "
        "цель и задачи ВКР, сравнительную матрицу с аналогами, ролевую модель RBAC, 4-слойную архитектуру и ER-модель БД. "
        "Второй блок (слайды 09–13) показывает путь студента, личный кабинет, рабочие места преподавателя и администратора, "
        "а также PDF-сертификаты с QR. Третий (14–16) — WebRTC P2P вебинары, чат и QuizEngine. Четвёртый (17–20) — безопасность "
        "OWASP, HLS AES-128, FileStorage и CI. Пятый (21–24) — расчёт TCO, дорожную карту Q1–Q4, Open Server и итоги."
    )

    auto_items = [(hdr_title, "fly_right", 0, 280)] + [
        (grp, "fade", 220 + i * 500, 400) for i, grp in enumerate(block_groups)
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 04 (LIGHT, 04 / 24): БЛОК 01 — ЦЕЛЬ, ЗАДАЧИ ВКР И МАТРИЦА АНАЛОГОВ
# ==============================================================================

def build_slide_04(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "01 · ОБЗОР, АНАЛОГИ И АРХИТЕКТУРА",
        "Цель, задачи ВКР и матрица сравнения аналогов", 4, dark=False,
    )

    # Верхняя пара карточек: Цель ВКР и Задачи ВКР (высота 1.68" — с запасом для 3 строк задач)
    goal_card = cs.add_surface_card(
        slide, 0.55, 1.24, 4.25, 1.68,
        dark=False, accent_left=ct.COBALT, radius=0.06, name="s04_goal_card",
    )
    goal_pill = cs.add_pill(
        slide, 0.78, 1.34, 1.40, 0.34,
        "ЦЕЛЬ ВКР", ct.COBALT_SOFT, ct.COBALT, pt=12.0, name="s04_goal_pill",
    )
    goal_txt = cs.add_textbox(
        slide, 0.78, 1.74, 3.86, 1.08,
        "Создать автономную self-hosted LMS-платформу с защищённым доступом, курсами и вебинарами без внешних ВКС.",
        pt=12.0, color=ct.LIGHT_INK, line_spacing=1.18, name="s04_goal_txt",
    )

    task_card = cs.add_surface_card(
        slide, 4.96, 1.24, 7.82, 1.68,
        dark=False, accent_left=ct.EMERALD, radius=0.06, name="s04_task_card",
    )
    task_pill = cs.add_pill(
        slide, 5.18, 1.34, 2.00, 0.34,
        "ЗАДАЧИ ПРОЕКТА", ct.EMERALD_SOFT, ct.EMERALD, pt=12.0, name="s04_task_pill",
    )
    task_bul = _add_card_bullets(
        slide, 5.18, 1.74, 7.46, 1.12,
        [
            "1. Спроектировать БД (41 табл., UUIDv7) и REST API (126 маршрутов, 4 Policies).",
            "2. Встроить WebRTC P2P + WS :5002, QuizEngine (4 типа) и PDF с QR.",
            "3. Закрыть защиту (JWT + 2FA, HLS AES-128, Magic Bytes) и CI (52 теста).",
        ],
        dark=False, pt=12.0, bullet_color=ct.EMERALD, space_after_pt=2.5, line_spacing=1.12, name="s04_task_bul",
    )

    # Матрица сравнения аналогов (чистая сетка из карточек + 1-строчных ячеек)
    cols = [
        ("Критерий", 0.55, 2.68, ct.LIGHT_SOFT, ct.LIGHT_INK, ct.LIGHT_BORDER, False),
        ("SkillUp (ВКР)", 3.31, 2.52, ct.COBALT, ct.WHITE, ct.COBALT, True),
        ("GetCourse (SaaS)", 5.91, 2.24, ct.LIGHT_SOFT, ct.LIGHT_INK, ct.LIGHT_BORDER, False),
        ("Moodle (PHP)", 8.23, 2.24, ct.LIGHT_SOFT, ct.LIGHT_INK, ct.LIGHT_BORDER, False),
        ("BBB + внеш. LMS", 10.55, 2.23, ct.LIGHT_SOFT, ct.LIGHT_INK, ct.LIGHT_BORDER, False),
    ]

    matrix_shapes: List[Any] = []
    hdr_y, hdr_h = 3.04, 0.42
    for c_idx, (ctitle, cx, cw, cbg, cfg, cbd, is_hi) in enumerate(cols):
        hcard = cs.add_surface_card(
            slide, cx, hdr_y, cw, hdr_h,
            dark=False, fill_color=cbg, border_color=cbd, border_pt=1.3 if is_hi else 1.0,
            radius=0.08, name=f"s04_mhdr_{c_idx}",
        )
        htxt = cs.add_textbox(
            slide, cx + 0.06, hdr_y + 0.05, cw - 0.12, hdr_h - 0.10,
            ctitle, pt=12.0, bold=True, color=cfg, align=PP_ALIGN.CENTER, name=f"s04_mht_{c_idx}",
        )
        matrix_shapes.extend([hcard, htxt])

    rows = [
        ("Владение и 152-ФЗ", "Self-hosted в РФ", "Облако, закрытый код", "Self-hosted, монолит", "2 контура серверов"),
        ("OPEX (250 уч. / год)", "135–250 тыс. ₽", "~760 тыс. ₽ (с ВКС)", "Админ + плагины ВКС", "Свой медиасервер"),
        ("Живые вебинары", "WebRTC P2P + WS :5002", "Внешний / доп. тариф", "Сторонний плагин", "Есть, сложный стек"),
        ("Защита видеоуроков", "HLS AES-128 + метка", "На старших тарифах", "Нет из коробки", "Только запись эфира"),
        ("Сертификаты и QR", "Dompdf A4 + проверка QR", "Базовые шаблоны", "Сторонний модуль", "Нет (только ВКС)"),
        ("UX и стек разработки", "React 18 + Laravel 8", "Перегруженный UI", "Устаревший шаблон", "Разрозненный UX"),
    ]

    row_y0 = 3.52
    row_h = 0.50
    row_gap = 0.05
    for r_idx, r_vals in enumerate(rows):
        ry = row_y0 + r_idx * (row_h + row_gap)
        row_bg_alt = ct.LIGHT_CARD if r_idx % 2 == 0 else ct.LIGHT_SOFT
        for c_idx, val in enumerate(r_vals):
            _, cx, cw, _, _, _, is_hi = cols[c_idx]
            cell_bg = ct.COBALT_SOFT if is_hi else row_bg_alt
            cell_bd = ct.COBALT if is_hi else ct.LIGHT_BORDER
            cell_fg = ct.COBALT if is_hi else (ct.LIGHT_INK if c_idx == 0 else ct.LIGHT_MUTED)
            cc = cs.add_surface_card(
                slide, cx, ry, cw, row_h,
                dark=False, fill_color=cell_bg, border_color=cell_bd,
                border_pt=1.1 if is_hi else 0.75, radius=0.06, name=f"s04_mc_{r_idx}_{c_idx}",
            )
            ctb = cs.add_textbox(
                slide, cx + 0.08, ry + 0.08, cw - 0.16, row_h - 0.14,
                val, pt=12.0, bold=(c_idx in (0, 1)),
                color=cell_fg,
                align=PP_ALIGN.LEFT if c_idx == 0 else PP_ALIGN.CENTER,
                line_spacing=1.08,
                name=f"s04_mt_{r_idx}_{c_idx}",
            )
            matrix_shapes.extend([cc, ctb])

    slide.notes_slide.notes_text_frame.text = (
        "Цель ВКР — создать единую self-hosted LMS-платформу с защищённым доступом без привязки к платным SaaS и "
        "зарубежным ВКС. На слайде сформулированы три ключевые задачи проекта и приведена матрица сравнения с аналогами: "
        "GetCourse (~760 тыс. ₽/год с ВКС, закрытый облачный код), Moodle (монолит без встроенного ВКС и AES-128 защиты) "
        "и связка BBB + внешняя LMS (два раздельных контура серверов). SkillUp объединяет их в одном стеке React 18 + Laravel 8."
    )

    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        ([goal_card, goal_pill, goal_txt], "float_up", 220, 400),
        ([task_card, task_pill, task_bul], "float_up", 820, 400),
        (matrix_shapes, "fade", 1450, 420),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 05 (DARK, 05 / 24): БЛОК 01 — ЦЕННОСТЬ И РОЛЕВАЯ МОДЕЛЬ RBAC
# ==============================================================================

def build_slide_05(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "01 · ОБЗОР, АНАЛОГИ И АРХИТЕКТУРА",
        "Ценностное предложение и ролевая модель RBAC", 5, dark=True,
    )

    # Плашка 4 Policies над ролями (высота 1.06" — 2 строки с запасом)
    pol_card = cs.add_surface_card(
        slide, 0.55, 1.28, 5.55, 1.06,
        dark=True, fill_color=ct.DARK_SOFT, border_color=ct.COBALT_DARK,
        border_pt=1.1, radius=0.06, name="s05_pol_card",
    )
    pol_pill = cs.add_pill(
        slide, 0.76, 1.36, 2.20, 0.34,
        "4 LARAVEL POLICIES", ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, pt=12.0, name="s05_pol_pill",
    )
    pol_txt = cs.add_textbox(
        slide, 0.76, 1.74, 5.18, 0.56,
        "Курсы · Уроки · Вебинары · Задания (4 политики Laravel)",
        pt=12.0, bold=False, color=ct.DARK_INK, font_name=ct.FONT_BODY, line_spacing=1.12, name="s05_pol_txt",
    )

    roles = [
        ("STUDENT", "Студент", "Каталог и запись, HLS-уроки с заметками, вебинары WebRTC, тесты (4 типа), ДЗ, XP и сертификаты.", ct.COBALT_LIGHT_TXT, ct.COBALT_DARK_SOFT, ct.COBALT_DARK, "user"),
        ("TEACHER", "Преподаватель", "Конструктор курсов, модулей и уроков, проведение вебинаров, модерация чата и проверка ДЗ.", ct.EMERALD_DARK, ct.EMERALD_DARK_SOFT, ct.EMERALD_DARK, "video"),
        ("ADMIN", "Администратор", "Управление пользователями и ролями RBAC, сброс 2FA TOTP, журнал аудита, заявки и тикеты.", ct.PINK_DARK, ct.PINK_DARK_SOFT, ct.PINK_DARK, "shield"),
    ]
    role_groups: List[List[Any]] = []
    for idx, (rk, rt, rd, fg_c, bg_c, acc_c, rico) in enumerate(roles):
        ry = 2.46 + idx * (1.36 + 0.12)
        rcard = cs.add_surface_card(slide, 0.55, ry, 5.55, 1.36, dark=True, accent_left=acc_c, radius=0.07, name=f"s05_role_{idx+1}")
        rpill = cs.add_pill(slide, 0.80, ry + 0.12, 1.30, 0.34, rk, bg_c, fg_c, pt=12.0, name=f"s05_rk_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 5.50, ry + 0.12, 0.36, rico, acc_c, name=f"s05_ico_{idx+1}")
        rt_tb = cs.add_textbox(slide, 2.22, ry + 0.12, 3.12, 0.36, rt, pt=14.0, bold=True, color=ct.DARK_INK, name=f"s05_rt_{idx+1}")
        rd_tb = cs.add_textbox(slide, 0.80, ry + 0.52, 5.05, 0.78, rd, pt=12.0, color=ct.DARK_MUTED, line_spacing=1.16, name=f"s05_rd_{idx+1}")
        grp: List[Any] = [rcard, rpill, ib]
        if ip is not None:
            grp.append(ip)
        grp.extend([rt_tb, rd_tb])
        role_groups.append(grp)

    # Справа: витрина светлого лендинга + ценностное предложение (достаточно места под 3 буллита)
    right_card, right_pic = cs.add_mockup_frame(
        slide, 6.34, 1.28, 6.44, 3.66,
        ct.ASSETS_DIR / "mockup_landing_light.png",
        dark=True, top_title="Промо-витрина и точка входа (Light)",
        border_color=ct.DARK_BORDER, name="s05_right_showcase",
    )

    info_box = cs.add_surface_card(
        slide, 6.34, 5.06, 6.44, 1.76,
        dark=True, fill_color=ct.DARK_CARD, border_color=ct.DARK_BORDER,
        accent_left=ct.LEMON, name="s05_info_box",
    )
    info_hdr = cs.add_textbox(
        slide, 6.56, 5.16, 6.04, 0.36,
        "Ценностное предложение платформы",
        pt=13.0, bold=True, color=ct.LEMON, name="s05_info_hdr",
    )
    info_bul = _add_card_bullets(slide, 6.56, 5.56, 6.04, 1.18, [
        "Единое окно: витрина, LMS-кабинет и вебинары.",
        "Светлая и тёмная темы, сверка роли по БД на запросе.",
        "0 ₽ / мес на ВКС, полная автономность на сервере школы.",
    ], dark=True, pt=12.0, bullet_color=ct.LEMON, space_after_pt=3.0, line_spacing=1.12, name="s05_info_bul")

    slide.notes_slide.notes_text_frame.text = (
        "Ролевая модель SkillUp строится на трёх чётко разделённых ролях — STUDENT, TEACHER и ADMIN — "
        "и четырёх доменных политиках Laravel: CoursePolicy, LessonPolicy, WebinarPolicy и AssignmentPolicy. "
        "При каждом HTTP-запросе middleware JwtAuthenticate загружает актуальную роль пользователя из базы данных MySQL, "
        "поэтому отзыв прав срабатывает мгновенно без ожидания истечения токена. Справа показана светлая версия промо-витрины: "
        "единый домен объединяет публичный каталог, учебный кабинет и вебинары при нулевых затратах на внешние ВКС."
    )

    right_group: List[Any] = [right_card] + ([right_pic] if right_pic is not None else [])
    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        ([pol_card, pol_pill, pol_txt], "fade", 220, 360),
        (right_group, "fade", 1950, 420),
        ([info_box, info_hdr, info_bul], "float_up", 2450, 400),
    ] + [(grp, "float_up", 300 + i * 550, 400) for i, grp in enumerate(role_groups)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 06 (LIGHT, 06 / 24): БЛОК 01 — АРХИТЕКТУРА (СЛОИ 1–2)
# ==============================================================================

def build_slide_06(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "01 · ОБЗОР, АНАЛОГИ И АРХИТЕКТУРА",
        "4-слойная архитектура: Слои 1–2 (Клиент и REST API)", 6, dark=False,
    )

    layers = [
        {
            "pill": "СЛОЙ 1 · КЛИЕНТ (REACT 18 SPA + ПРОМО)", "icon": "code", "col": ct.COBALT, "bg": ct.COBALT_SOFT,
            "items": [
                "**React 18 + TypeScript SPA:** готовая сборка LMS в поставке (светлая/тёмная темы, **плеер HLS с водяным знаком**).",
                "**5-страничная промо-витрина:** каталог, преподаватели, отзывы, заявки и **проверка сертификата**.",
                "**Встроенный WebRTC-клиент:** прямые **P2P-соединения**, камера до **720p**, экран до **30 fps** и локальная запись .webm.",
            ],
        },
        {
            "pill": "СЛОЙ 2 · ЯДРО LARAVEL 8 REST API", "icon": "server", "col": ct.EMERALD, "bg": ct.EMERALD_SOFT,
            "items": [
                "**Laravel 8 (PHP 7.4):** **126 основных маршрутов REST API** (128 всего) и **25 серверных контроллеров**.",
                "**Аутентификация JWT (HS256, 7 дн.):** через заголовок запроса (не в cookie) и **сверка роли с БД**.",
                "**Защита и валидация:** **2FA TOTP** (шифрованный секрет и одноразовый шаг), **AtomicThrottle (429)** и **4 Laravel Policies**.",
            ],
        },
    ]

    layer_groups: List[List[Any]] = []
    for idx, ly in enumerate(layers):
        lx = 0.55 + idx * (5.98 + 0.27)
        card = cs.add_surface_card(slide, lx, 1.32, 5.98, 4.22, dark=False, accent_top=ly["col"], radius=0.06, name=f"s06_layer_{idx+1}")
        pl = cs.add_pill(slide, lx + 0.22, 1.54, 4.30, 0.36, ly["pill"], ly["bg"], ly["col"], pt=12.0, name=f"s06_pill_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, lx + 5.36, 1.52, 0.40, ly["icon"], ly["col"], name=f"s06_ico_{idx+1}")
        bl = _add_card_bullets(slide, lx + 0.22, 2.08, 5.52, 3.30, ly["items"], dark=False, pt=12.5, bullet_color=ly["col"], space_after_pt=10.0, line_spacing=1.18, name=f"s06_bul_{idx+1}")
        grp: List[Any] = [card, pl, ib]
        if ip is not None:
            grp.append(ip)
        grp.append(bl)
        layer_groups.append(grp)

    bus_shapes, centers = _add_arch_bus_strip(slide, dark=False, active_indices=(0, 1))

    c1x, c1y = centers[0]
    c2x, c2y = centers[1]
    pulse_ring = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(c2x + 1.04), Inches(c2y - 0.22), Inches(0.14), Inches(0.14))
    pulse_ring.name = "s06_hub_pulse"
    ct.disable_shadow(pulse_ring)
    pulse_ring.fill.solid()
    pulse_ring.fill.fore_color.rgb = ct.EMERALD
    pulse_ring.line.color.rgb = ct.WHITE
    pulse_ring.line.width = Pt(1.0)

    # Пакеты строго в межблочных зазорах (без наложения на рамки и текст узлов)
    gap_mid_x = (c1x + c2x) / 2.0
    pkt_specs: List[Any] = [
        (cs.add_packet_dot(slide, gap_mid_x, c1y - 0.19, size=0.09, fill_color=ct.COBALT, border_color=ct.WHITE, name="s06_pkt_req_1"),
         "packet_pass", 1950, 420, (0.20 / ct.SLIDE_W, 0.0)),
        (cs.add_packet_dot(slide, gap_mid_x, c1y + 0.19, size=0.09, fill_color=ct.EMERALD, border_color=ct.WHITE, name="s06_pkt_res_1"),
         "packet_pass", 2350, 420, (-0.20 / ct.SLIDE_W, 0.0)),
    ]

    slide.notes_slide.notes_text_frame.text = (
        "На слайде показаны первые два слоя архитектуры SkillUp. Клиентский уровень — это React 18 TypeScript SPA: "
        "основной LMS-бандл размещён в skillup2/public/assets/, а 5-страничная промо-витрина — в корневом каталоге spa/ для docs/. "
        "Вебинарный модуль public/webinar-rtc.js организует WebRTC P2P соединения с камерой до 720p и экраном до 30 fps. "
        "На втором слое работает Laravel 8 REST API: 126 маршрутов /v1/* (128 вместе с /health и /storage/{path}) в 25 API-контроллерах, "
        "защищённых middleware jwt через заголовок Authorization: Bearer, 2FA TOTP и четырьмя политиками доступа."
    )

    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (layer_groups[0], "float_up", 250, 420),
        (layer_groups[1], "float_up", 950, 420),
        (bus_shapes, "fade", 1600, 380),
        (pulse_ring, "fade", 1950, 220),
        (pulse_ring, "node_pulse", 2150, 650, {"scale": 1.14, "repeat_count": 3000}),
    ] + pkt_specs
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 07 (DARK, 07 / 24): БЛОК 01 — АРХИТЕКТУРА (СЛОИ 3–4)
# ==============================================================================

def build_slide_07(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "01 · ОБЗОР, АНАЛОГИ И АРХИТЕКТУРА",
        "4-слойная архитектура: Слои 3–4 (Real-Time и Данные)", 7, dark=True,
    )

    layers = [
        {
            "pill": "СЛОЙ 3 · REAL-TIME И ОЧЕРЕДИ ЗАДАЧ", "icon": "zap", "col": ct.PINK_DARK, "bg": ct.PINK_DARK_SOFT,
            "items": [
                "**Workerman 4.1 WS (:5002, WebinarHub):** сигналинг **WebRTC**, присутствие и чат с лимитом **6 сообщ./10 с**.",
                "**Фоновая очередь в БД:** нарезка видео **HLS AES-128** (VideoPipeline) и автосубтитры через **Whisper**.",
                "**Уведомления и сеть:** оповещения о новых уроках, заданиях и вебинарах; **РФ STUN + TURN**.",
            ],
        },
        {
            "pill": "СЛОЙ 4 · БАЗА ДАННЫХ И ХРАНИЛИЩЕ", "icon": "database", "col": ct.INDIGO_DARK, "bg": ct.INDIGO_DARK_SOFT,
            "items": [
                "**MySQL 5.7+ / 8.0:** **41 таблица** из 39 миграций (42 в дампе), ключи **UUIDv7** и связи FK.",
                "**FileStorage вне public/:** проверка расширений и первых **512 Б (Magic Bytes)**, выдача по **HMAC (TTL 3 ч)**.",
                "**Локальный диск на PHP 7.4** (S3 в Q1 с PHP 8.2); **52 автотеста PHPUnit** и **PHPStan Level 5**.",
            ],
        },
    ]

    layer_groups: List[List[Any]] = []
    for idx, ly in enumerate(layers):
        lx = 0.55 + idx * (5.98 + 0.27)
        card = cs.add_surface_card(slide, lx, 1.32, 5.98, 4.22, dark=True, accent_top=ly["col"], radius=0.06, name=f"s07_layer_{idx+1}")
        pl = cs.add_pill(slide, lx + 0.22, 1.54, 4.10, 0.36, ly["pill"], ly["bg"], ly["col"], pt=12.0, name=f"s07_pill_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, lx + 5.36, 1.52, 0.40, ly["icon"], ly["col"], name=f"s07_ico_{idx+1}")
        bl = _add_card_bullets(slide, lx + 0.22, 2.08, 5.52, 3.30, ly["items"], dark=True, pt=12.5, bullet_color=ly["col"], space_after_pt=10.0, line_spacing=1.18, name=f"s07_bul_{idx+1}")
        grp: List[Any] = [card, pl, ib]
        if ip is not None:
            grp.append(ip)
        grp.append(bl)
        layer_groups.append(grp)

    bus_shapes, centers = _add_arch_bus_strip(slide, dark=True, active_indices=(2, 3))

    c2x, _ = centers[1]
    c3x, c3y = centers[2]
    c4x, _ = centers[3]
    pulse_ring = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(c3x + 1.06), Inches(c3y - 0.21), Inches(0.14), Inches(0.14))
    pulse_ring.name = "s07_hub_pulse"
    ct.disable_shadow(pulse_ring)
    pulse_ring.fill.solid()
    pulse_ring.fill.fore_color.rgb = ct.PINK_DARK
    pulse_ring.line.color.rgb = ct.WHITE
    pulse_ring.line.width = Pt(1.0)

    gap_23_x = (c2x + c3x) / 2.0
    gap_34_x = (c3x + c4x) / 2.0
    pkt_specs: List[Any] = [
        (cs.add_packet_dot(slide, gap_23_x, c3y - 0.19, size=0.09, fill_color=ct.PINK_DARK, border_color=ct.WHITE, name="s07_pkt_ws_1"),
         "packet_pass", 1950, 420, (0.20 / ct.SLIDE_W, 0.0)),
        (cs.add_packet_dot(slide, gap_34_x, c3y - 0.19, size=0.09, fill_color=ct.INDIGO_DARK, border_color=ct.WHITE, name="s07_pkt_db_1"),
         "packet_pass", 2350, 420, (0.20 / ct.SLIDE_W, 0.0)),
    ]

    slide.notes_slide.notes_text_frame.text = (
        "Третий и четвёртый слои обеспечивают реальное время, фоновые задания и изолированное хранение данных. "
        "Демон Workerman 4.1 на порту 5002 обслуживает JSON-сигналинг WebRTC, присутствие и антифлуд-чат с ограничением 6/10 с. "
        "Очередь QUEUE_CONNECTION=database запускает ProcessVideo для нарезки HLS AES-128, GenerateSubtitles через Whisper CLI "
        "и SendCourseNotification для уведомлений студентам о новых уроках, заданиях и вебинарах. В MySQL 41 таблица из 39 миграций "
        "с ключами UUIDv7, а файлы в FileStorage изолированы вне public/ и проверяются по 512 Б Magic Bytes."
    )

    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (layer_groups[0], "float_up", 250, 420),
        (layer_groups[1], "float_up", 950, 420),
        (bus_shapes, "fade", 1600, 380),
        (pulse_ring, "fade", 1950, 220),
        (pulse_ring, "node_pulse", 2150, 650, {"scale": 1.14, "repeat_count": 3000}),
    ] + pkt_specs
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 08 (LIGHT, 08 / 24): БЛОК 01 — УКРУПНЁННАЯ ER-МОДЕЛЬ БД (41 ТАБЛИЦА)
# ==============================================================================

def build_slide_08(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "01 · ОБЗОР, АНАЛОГИ И АРХИТЕКТУРА",
        "Укрупнённая ER-модель базы данных (41 таблица)", 8, dark=False,
    )

    er_card, er_pic = cs.add_mockup_frame(
        slide, 0.55, 1.26, ct.CONTENT_W, 4.02,
        ct.HD_DIR / "er_diagram_hd.png",
        dark=False,
        top_title="Логическая схема БД по 6 доменам (MySQL 5.7+ / 8.0)",
        top_pill=("41 ТАБЛИЦА · UUIDV7", ct.COBALT_SOFT, ct.COBALT),
        border_color=ct.LIGHT_BORDER,
        name="s08_er_frame",
    )

    kpis = cs.add_kpi_strip(slide, [
        {"val": "41 / 39", "title": "таблица / миграций", "desc": "42 в дампе БД со служебной", "color": ct.COBALT, "tag": "s08_kpi_1"},
        {"val": "UUIDv7", "title": "первичные ключи", "desc": "Монотонный порядок в B-Tree", "color": ct.EMERALD, "tag": "s08_kpi_2"},
        {"val": "UNIQUE", "title": "ограничения связей", "desc": "Уникальные пары и каскады FK", "color": ct.PINK_BADGE, "tag": "s08_kpi_3"},
        {"val": "6 доменов", "title": "модульная схема", "desc": "RBAC, курсы, ДЗ, тесты, ВКС", "color": ct.INDIGO, "tag": "s08_kpi_4"},
    ], y=5.40, h=1.44, dark=False, gap=0.18, morph_tags=False)

    slide.notes_slide.notes_text_frame.text = (
        "На слайде представлена укрупнённая ER-модель базы данных SkillUp: 41 таблица, развёрнутая из 39 миграций Laravel "
        "(в итоговом дампе skillup.sql — 42 таблицы со служебной migrations). Сущности сгруппированы в 6 доменов: "
        "пользователи и RBAC, каталог с категориями, прогресс и задания, тесты и сертификаты, вебинары и комьюнити, "
        "а также медиаконвейер video_keys и очереди jobs. Ключи UUIDv7 обеспечивают быструю вставку в B-Tree индексы, "
        "а составные ключи UNIQUE(user_id, course_id) гарантируют идемпотентность записей и сертификатов."
    )

    er_grp: List[Any] = [er_card] + ([er_pic] if er_pic is not None else [])
    auto_items: List[Any] = [
        (hdr_title, "fly_right", 0, 280),
        (er_grp, "fade", 220, 420),
    ] + [(k, "float_up", 900 + i * 480, 380) for i, k in enumerate(kpis)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 09 (LIGHT, 09 / 24): БЛОК 02 — ПУТЬ СТУДЕНТА (6 СКВОЗНЫХ ЭТАПОВ)
# ==============================================================================

def build_slide_09(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "02 · ПУТЬ СТУДЕНТА И КАБИНЕТ",
        "Путь студента: 6 сквозных этапов от старта до сертификата", 9,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    steps_info = [
        ("01", "Регистрация", "Математическая капча, email и пароль; чекбокс согласия 152-ФЗ запланирован в Q1.", ct.COBALT, ct.COBALT_SOFT, "user"),
        ("02", "Каталог и старт", "Выбор курса, просмотр программы и модулей, запись на обучение.", ct.INDIGO, ct.INDIGO_SOFT, "layers"),
        ("03", "Видеоуроки HLS", "Поток HLS AES-128, водяной знак студента, субтитры .vtt и заметки.", ct.PINK_BADGE, ct.PINK_SOFT, "video"),
        ("04", "Живые вебинары", "WebRTC P2P + WS :5002, чат, опросы, экран и передача слова.", ct.COBALT, ct.COBALT_SOFT, "mic"),
        ("05", "Тесты и практика", "QuizEngine (4 типа), загрузка ДЗ в FileStorage, XP-рейтинг.", ct.EMERALD, ct.EMERALD_SOFT, "check"),
        ("06", "Сертификат А4", "Серверный PDF (Dompdf 3.0) и публичная проверка по QR-коду.", ct.LEMON_INK, ct.LEMON, "award"),
    ]

    step_groups: List[List[Any]] = []
    for idx, (num, title, desc, col, pbg, ico) in enumerate(steps_info):
        c_i = idx % 3
        r_i = idx // 3
        sx = 0.55 + c_i * (3.91 + 0.25)
        sy = 1.32 + r_i * (2.14 + 0.20)
        is_last = (num == "06")
        sc = cs.add_surface_card(slide, sx, sy, 3.91, 2.14, dark=False, accent_top=ct.LEMON if is_last else col, radius=0.07, name=f"s09_step_{idx+1}")
        sp = cs.add_pill(slide, sx + 0.22, sy + 0.20, 0.56, 0.34, num, pbg, col, pt=12.0, auto_w=False, name=f"s09_sn_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, sx + 3.30, sy + 0.18, 0.38, ico, ct.LEMON if is_last else col, ink_icon=is_last, name=f"s09_ico_{idx+1}")
        st = cs.add_textbox(slide, sx + 0.22, sy + 0.70, 3.46, 0.36, title, pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s09_st_{idx+1}")
        sd = cs.add_textbox(slide, sx + 0.22, sy + 1.12, 3.46, 0.88, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.18, name=f"s09_sd_{idx+1}")
        grp: List[Any] = [sc, sp, ib]
        if ip is not None:
            grp.append(ip)
        grp.extend([st, sd])
        step_groups.append(grp)

    track_bg = cs.add_surface_card(slide, 0.55, 5.96, ct.CONTENT_W, 0.88, dark=False, fill_color=ct.LIGHT_CARD, border_color=ct.LIGHT_BORDER, radius=0.07, name="s09_track_bg")
    track_line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.30), Inches(6.39), Inches(10.70), Inches(0.03))
    track_line.name = "s09_track_line"
    ct.disable_shadow(track_line)
    track_line.fill.solid()
    track_line.fill.fore_color.rgb = ct.LIGHT_BORDER_HI
    track_line.line.fill.background()

    labels = ["01 Старт", "02 Курс", "03 Урок", "04 Эфир", "05 Тесты", "06 Сертификат"]
    track_nodes: List[Any] = [track_bg, track_line]
    for i, lbl in enumerate(labels):
        nx = 0.76 + i * 2.02
        is_end = (i == 5)
        nd = cs.add_pill(
            slide, nx, 6.23, 1.72, 0.34, lbl,
            ct.LEMON if is_end else ct.COBALT_SOFT,
            ct.LEMON_INK if is_end else ct.COBALT,
            pt=12.0, auto_w=False, name=f"s09_tn_{i+1}",
        )
        track_nodes.append(nd)

    # Точки-импульсы строго в промежутках (0.30") на линии между плашками — 0 перекрытий текста
    pkt_specs = []
    for i in range(5):
        gap_mid_x = 0.76 + i * 2.02 + 1.72 + 0.15
        dot = cs.add_packet_dot(
            slide, gap_mid_x, 6.40, size=0.09,
            fill_color=ct.COBALT, border_color=ct.WHITE, name=f"s09_pkt_{i+1}",
        )
        pkt_specs.append((dot, "packet_pass", 3150 + i * 240, 420, (0.14 / ct.SLIDE_W, 0.0)))

    slide.notes_slide.notes_text_frame.text = (
        "Открываем второй блок — сквозной путь студента за 6 логических этапов. На старте пользователь проходит "
        "регистрацию с математической капчей; явный чекбокс согласия по 152-ФЗ запланирован в релизе Q1 при переходе "
        "к промышленной эксплуатации. Далее студент записывается на курс, изучает видеоуроки с HLS AES-128 и динамическим "
        "водяным знаком, участвует в живых вебинарах WebRTC P2P, сдаёт тесты QuizEngine и практику, зарабатывает XP-баллы "
        "и по завершении получает именной PDF-сертификат А4 с публичной QR-верификацией."
    )

    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (track_nodes, "fade", 2950, 380),
    ] + [(grp, "float_up", 220 + i * 460, 380) for i, grp in enumerate(step_groups)] + pkt_specs
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 10 (DARK, 10 / 24): БЛОК 02 — ЖИВЫЕ ЭКРАНЫ ПУТИ СТУДЕНТА
# ==============================================================================

def build_slide_10(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "02 · ПУТЬ СТУДЕНТА И КАБИНЕТ",
        "Живые экраны пути студента в React SPA", 10,
        dark=True, badge_bg=ct.EMERALD_DARK_SOFT, badge_fg=ct.EMERALD_DARK,
    )

    showcases = [
        ("01 · Регистрация и капча", "mockup_register.png", "Форма регистрации, капча и проверка QR", ct.DARK_BORDER),
        ("02 · Программа курса", "mockup_catalog.png", "Прогресс 67% (2/3), модули и вебинары", ct.DARK_BORDER),
        ("03–06 · Кабинет (Dark)", "mockup_cabinet_dark.png", "Сайдбар, 3 курса в работе, 85%, эфир", ct.COBALT_DARK),
    ]
    mock_groups: List[List[Any]] = []
    for idx, (stitle, fn, scap, bcol) in enumerate(showcases):
        mx = 0.55 + idx * (3.91 + 0.25)
        mc, mp = cs.add_mockup_frame(
            slide, mx, 1.32, 3.91, 5.50,
            ct.ASSETS_DIR / fn,
            dark=True, top_title=stitle, caption=scap,
            border_color=bcol, name=f"s10_mock_{idx+1}",
        )
        mgrp: List[Any] = [mc] + ([mp] if mp is not None else [])
        mock_groups.append(mgrp)

    slide.notes_slide.notes_text_frame.text = (
        "На слайде представлены реальные экраны React 18 SPA на ключевых этапах пути студента. Слева — форма регистрации "
        "POST /v1/auth/register с математической капчей и ссылкой на публичную проверку подлинности сертификата. "
        "В центре — страница курса с программой из двух модулей, индикатором прогресса 67% (2 из 3 уроков) и расписанием "
        "вебинаров. Справа — тёмная версия личного кабинета с полностью видимым боковым сайдбаром навигации, 3 курсами "
        "в работе, средним прогрессом 85%, календарём недели и баннером ближайшего эфира."
    )

    auto_items = [(hdr_title, "fly_right", 0, 280)] + [
        (grp, "float_up", 250 + i * 650, 420) for i, grp in enumerate(mock_groups)
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 11 (LIGHT, 11 / 24): БЛОК 02 — ЛИЧНЫЙ КАБИНЕТ СТУДЕНТА
# ==============================================================================

def build_slide_11(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "02 · ПУТЬ СТУДЕНТА И КАБИНЕТ",
        "Личный кабинет студента: прогресс, расписание и XP", 11,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    cab_card, cab_pic = cs.add_mockup_frame(
        slide, 0.55, 1.30, 6.45, 5.54,
        ct.ASSETS_DIR / "mockup_cabinet.png",
        dark=False,
        top_title="Кабинет студента (Light)",
        top_pill=("DARK НА СЛ. 10", ct.COBALT_SOFT, ct.COBALT),
        border_color=ct.COBALT,
        name="s11_cab_showcase",
    )

    feats = [
        (
            "6 КУРСОВ", ct.COBALT_SOFT, ct.COBALT, "bar-chart",
            "3 в работе + 3 завершено (85%)",
            [
                "3 курса в работе + 3 завершено = 6 курсов.",
                "Вход в ближайший вебинар в 1 клик с главной.",
                "Полный список 6 курсов (Dark-тема — на сл. 10).",
            ],
        ),
        (
            "РАСПИСАНИЕ", ct.EMERALD_SOFT, ct.EMERALD, "award",
            "Календарь недели и XP",
            [
                "Недельное расписание занятий и событий RSVP.",
                "Начисление опыта (XP) и трекер активности Activity.",
                "Таблица лидеров Rating с серверным кэшем на 30 с.",
            ],
        ),
        (
            "СЕРВИСЫ", ct.PINK_SOFT, ct.PINK_BADGE, "layers",
            "Заметки, форум и рассылка",
            [
                "Личные заметки к каждому уроку (до 5 000 символов).",
                "Форум курса для вопросов группе и преподавателю.",
                "Уведомления о новых уроках, ДЗ и эфирах.",
            ],
        ),
    ]

    right_groups: List[List[Any]] = []
    for idx, (badge, pbg, pfg, ico, title, buls) in enumerate(feats):
        fy = 1.30 + idx * (1.74 + 0.16)
        fc = cs.add_surface_card(slide, 7.22, fy, 5.56, 1.74, dark=False, accent_left=pfg, radius=0.06, name=f"s11_feat_{idx+1}")
        fp = cs.add_pill(slide, 7.42, fy + 0.12, 1.66, 0.34, badge, pbg, pfg, pt=12.0, auto_w=False, name=f"s11_fp_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 12.22, fy + 0.12, 0.36, ico, pfg, name=f"s11_ico_{idx+1}")
        ft = cs.add_textbox(slide, 9.18, fy + 0.14, 2.94, 0.36, title, pt=12.0, bold=True, color=ct.LIGHT_INK, name=f"s11_ft_{idx+1}")
        fb = _add_card_bullets(slide, 7.42, fy + 0.54, 5.20, 1.14, buls, dark=False, pt=12.0, bullet_color=pfg, space_after_pt=2.5, line_spacing=1.12, name=f"s11_fb_{idx+1}")
        grp: List[Any] = [fc, fp, ib]
        if ip is not None:
            grp.append(ip)
        grp.extend([ft, fb])
        right_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "На слайде показан полный кадр светлого личного кабинета студента (/cabinet) с перекрёстной ссылкой на тёмную "
        "версию с предыдущего слайда 10. Дашборд агрегирует статистику обучения: 3 курса в работе и 3 завершено — "
        "всего 6 курсов при среднем прогрессе 85%. С главной страницы студент в один клик переходит в ближайший вебинар, "
        "видит недельное расписание, зарабатывает опыт XP в рейтинге и получает уведомления SendCourseNotification о новых уроках, ДЗ и эфирах."
    )

    cab_group: List[Any] = [cab_card] + ([cab_pic] if cab_pic is not None else [])
    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (cab_group, "fade", 220, 420),
    ] + [(grp, "fly_left", 850 + i * 580, 400) for i, grp in enumerate(right_groups)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 12 (DARK, 12 / 24): БЛОК 02 — РАБОЧИЕ МЕСТА ПРЕПОДАВАТЕЛЯ И АДМИНА
# ==============================================================================

def build_slide_12(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "02 · ПУТЬ СТУДЕНТА И КАБИНЕТ",
        "Рабочие места Преподавателя и Администратора", 12,
        dark=True, badge_bg=ct.EMERALD_DARK_SOFT, badge_fg=ct.EMERALD_DARK,
    )

    ta_card, ta_pic = cs.add_mockup_frame(
        slide, 0.55, 1.26, ct.CONTENT_W, 3.64,
        ct.HD_DIR / "teacher_admin_hd.png",
        dark=True,
        top_title="Реальные экраны Преподавателя и Администратора",
        top_pill=("RBAC + 4 POLICIES", ct.EMERALD_DARK_SOFT, ct.EMERALD_DARK),
        border_color=ct.DARK_BORDER,
        name="s12_ta_showcase",
    )

    # Две карточки реальных возможностей контроллеров снизу (высота 1.82" для 2 буллитов без переполнения)
    t_card = cs.add_surface_card(
        slide, 0.55, 5.02, 5.98, 1.82,
        dark=True, accent_left=ct.EMERALD_DARK, radius=0.06, name="s12_teacher_card",
    )
    t_pill = cs.add_pill(
        slide, 0.78, 5.14, 2.40, 0.34,
        "ПРЕПОДАВАТЕЛЬ (TEACHER)", ct.EMERALD_DARK_SOFT, ct.EMERALD_DARK, pt=12.0, name="s12_teacher_pill",
    )
    t_bul = _add_card_bullets(slide, 0.78, 5.54, 5.56, 1.22, [
        "Управление курсами, модулями, уроками, видео и материалами.",
        "Проверка сданных ДЗ, проведение вебинаров, модерация и опросы.",
    ], dark=True, pt=12.0, bullet_color=ct.EMERALD_DARK, space_after_pt=4.0, line_spacing=1.14, name="s12_teacher_bul")

    a_card = cs.add_surface_card(
        slide, 6.80, 5.02, 5.98, 1.82,
        dark=True, accent_left=ct.PINK_DARK, radius=0.06, name="s12_admin_card",
    )
    a_pill = cs.add_pill(
        slide, 7.03, 5.14, 2.40, 0.34,
        "АДМИНИСТРАТОР (ADMIN)", ct.PINK_DARK_SOFT, ct.PINK_DARK, pt=12.0, name="s12_admin_pill",
    )
    a_bul = _add_card_bullets(slide, 7.03, 5.54, 5.56, 1.22, [
        "Управление пользователями, ролями RBAC и принудительный сброс 2FA TOTP.",
        "Журнал аудита (30 последних событий), заявки с сайта, отзывы и тикеты.",
    ], dark=True, pt=12.0, bullet_color=ct.PINK_DARK, space_after_pt=4.0, line_spacing=1.14, name="s12_admin_bul")

    slide.notes_slide.notes_text_frame.text = (
        "Помимо личного кабинета студента в SkillUp реализованы специализированные рабочие места Преподавателя и "
        "Администратора поверх защищённых маршрутов /v1/*. Преподаватель через CourseController, AssignmentController и "
        "WebinarController управляет структурой курсов и уроков, проверяет практические задания студентов, запускает вебинары "
        "и опросы в эфире. Администратор через AdminController, Audit и AdminPublicController ведёт учёт пользователей, "
        "назначает роли RBAC, принудительно сбрасывает скомпрометированную 2FA TOTP с очисткой секрета, просматривает журнал аудита (30 записей) и заявки."
    )

    ta_group: List[Any] = [ta_card] + ([ta_pic] if ta_pic is not None else [])
    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (ta_group, "fade", 220, 420),
        ([t_card, t_pill, t_bul], "float_up", 900, 400),
        ([a_card, a_pill, a_bul], "float_up", 1550, 400),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


def create_scene(scene_idx: int, prs: Presentation) -> Any:
    builders = {
        1: build_slide_01,
        2: build_slide_02,
        3: build_slide_03,
        4: build_slide_04,
        5: build_slide_05,
        6: build_slide_06,
        7: build_slide_07,
        8: build_slide_08,
        9: build_slide_09,
        10: build_slide_10,
        11: build_slide_11,
        12: build_slide_12,
    }
    if scene_idx not in builders:
        raise ValueError(f"Scene {scene_idx} not in p1 (1..12)")
    return builders[scene_idx](prs)
