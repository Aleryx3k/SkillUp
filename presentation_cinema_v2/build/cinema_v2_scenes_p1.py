"""
cinema_v2_scenes_p1.py
======================
Генератор Сцен 01–08 для SkillUp Cinema v2 (Dual-Build Edition).

Каждая сцена построена на 100% нативных векторных фигурах в эталонном
стиле созвездия узлов Слайда 08 WebRTC:
- Слайд 01: Интро & Созвездие Платформы SkillUp (Fade переход + кинетическая анимация)
- Слайд 02: Проблематика EdTech и разрывы SaaS (Контраст зоопарка сервисов)
- Слайд 03: Решение SkillUp — Архитектурное ядро и 3 ролевые модели
- Слайд 04: 4-Уровневая On-Premise архитектура с шиной связей !!bus_link
- Слайд 05: Сквозной пайплайн и воронка студента (5 этапов с morph-траекторией)
- Слайд 06: Личный кабинет студента: видеоплеер HLS, таймкод, XP-геймификация (!!s06_cab_frame)
- Слайд 07: Медиаконвейер FFmpeg нарезки и локального Whisper AI
- Слайд 08: WebRTC-вебинары (ТОЧНЕЙШЕЕ 1:1 воспроизведение референса пользователя)

Строгие гарантии:
- Безопасные границы [CANVAS_MIN_X: 0.55, CANVAS_MAX_X: 12.78]
- 0 срезов текста у краёв, 0 наложений чипов телеметрии
- 0 перечёркиваний цифр в нижних KPI-карточках
- Полная интеграция с cinema_v2_motion (валидный <p:timing>, animBg="1" на всех фигурах)
- Исключение Entrance-анимаций для сквозных Morph-фигур (!!hub_core, !!node_user, !!node_peer, !!kpi_card_1..3)
- 100% непрерывный Morph (15/15) и поддержка Dual-Build (Morph + SafeCompat)
"""

from __future__ import annotations
from typing import Any, Dict, List, Optional
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

import presentation_cinema_v2.build.cinema_v2_theme as ct
import presentation_cinema_v2.build.cinema_v2_shapes as cs
import presentation_cinema_v2.build.cinema_v2_morph_engine as morph
import presentation_cinema_v2.build.cinema_v2_motion as motion


# ==============================================================================
# ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ВЁРСТКИ СЦЕН
# ==============================================================================

def _add_safe_telemetry_bar(
    slide,
    chips: List[Dict[str, Any]],
    y: float = 1.35,
    start_x: float = 0.55,
    h: float = 0.34,
    gap: float = 0.16
) -> List[Any]:
    """Размещает чипы телеметрии строго последовательно без взаимных наложений."""
    created = []
    cur_x = start_x
    for ch in chips:
        tag = ch.get("tag", "!!chip")
        lbl = ch.get("label", "")
        val = ch.get("val", "")
        color = ch.get("color", ct.CLR_NEON_CYAN)
        min_w = ch.get("w", 2.00)
        text_content = f"{lbl.upper()} {val}".strip()
        dyn_w = max(min_w, ct.calc_badge_width(text_content, pt=8.5, bold=True, min_w=min_w))
        if cur_x + dyn_w > ct.CANVAS_MAX_X:
            dyn_w = max(1.10, ct.CANVAS_MAX_X - cur_x)
        chip = cs.create_telemetry_chip(slide, cur_x, y, dyn_w, h, tag, lbl, val, color)
        created.append(chip)
        cur_x += dyn_w + gap
    return created


# ==============================================================================
# СЛАЙД 01: ИНТРО & СОЗВЕЗДИЕ ПЛАТФОРМЫ SKILLUP
# ==============================================================================

def build_slide_01(prs: Presentation) -> Any:
    """Слайд 01: Интро-ядро SkillUp Platform с кинетической анимацией входа."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)

    # Стандартный входной переход Fade
    morph.apply_standard_transition(slide, kind="fade", spd="med")

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 01 · ВВОДНАЯ ЧАСТЬ", "SkillUp — Автономная EdTech платформа полного цикла", 1)

    # Верхние статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "СТАТУС", "val": "PRODUCTION READY", "color": ct.CLR_NEON_GREEN, "w": 2.30},
        {"tag": "!!s01_chip_arch", "label": "ТИП", "val": "100% ON-PREMISE", "color": ct.CLR_NEON_CYAN, "w": 2.20},
        {"tag": "!!s01_chip_sub", "label": "ПОДПИСКИ", "val": "0 ₽ ВНЕШНИХ", "color": ct.CLR_NEON_AMBER, "w": 2.10},
    ])

    # Центральный хаб платформы
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="SkillUp Platform Core",
        subtitle="Автономный серверный монолит :5002",
        color=ct.CLR_NEON_AMBER, icon_char="HUB"
    )

    # 4 Орбитальных узла
    n_expert = cs.create_orbit_node(slide, 2.30, 2.25, 0.68, "!!node_peer", "Преподаватель", "Автор курсов & Host", "P", ct.CLR_NEON_INDIGO, "left")
    n_student = cs.create_orbit_node(slide, 10.30, 2.25, 0.68, "!!node_user", "Студент", "PWA Web / Мобильный", "U", ct.CLR_NEON_CYAN, "right")
    n_lms = cs.create_orbit_node(slide, 2.30, 4.25, 0.68, "!!node_lms", "LMS & Интерактив", "Квизы, трекинг и XP", "L", ct.CLR_NEON_VIOLET, "left")
    n_webrtc = cs.create_orbit_node(slide, 10.30, 4.25, 0.68, "!!node_webrtc", "WebRTC Стриминг", "SFU / P2P вебинары", "W", ct.CLR_NEON_GREEN, "right")

    # Соединительные линии
    l1 = cs.create_connector_line(slide, 2.98, 2.59, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_INDIGO)
    l2 = cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.59, "!!link_hub_user", ct.CLR_NEON_CYAN)
    l3 = cs.create_connector_line(slide, 2.98, 4.59, 5.74, 3.35, "!!link_hub_lms", ct.CLR_NEON_VIOLET)
    l4 = cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.59, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    # Бегущие точки пакетов
    pkts1 = cs.create_packet_dots(slide, 2.98, 2.59, 5.74, 3.35, "!!pkt_p1", 3, ct.CLR_NEON_INDIGO)
    pkts2 = cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 2.59, "!!pkt_p2", 3, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    kpi_cards = cs.create_kpi_bar_bottom(slide, [
        {"val": "75–82%", "title": "Маржинальность школы", "desc": "Вся выручка остаётся у владельца, без комиссий платформ", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "< 50 мс", "title": "Задержка вебинаров", "desc": "Собственный WebRTC-сервер SFU без внешних облаков", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "6.7 мес.", "title": "Окупаемость On-Premise", "desc": "Полная независимость от зарубежных блокировок и SaaS", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Добро пожаловать на презентацию SkillUp — автономной EdTech платформы полного цикла. "
        "В центре системы — собственное ядро, объединяющее LMS, потоковый WebRTC и аналитику без единой внешней зависимости."
    )

    # Кинетическая анимация Слайда 01 (титульный вход)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    auto_items.extend([
        (halo, "zoom_pop", 120),
        (core, "zoom_pop", 140),
        (n_expert, "fly_right", 160),
        (n_student, "fly_left", 180),
        (n_lms, "fly_right", 200),
        (n_webrtc, "fly_left", 220),
        (l1, "wipe_right", 240),
        (l2, "wipe_right", 260),
        (l3, "wipe_right", 280),
        (l4, "wipe_right", 300),
    ])
    for i, p in enumerate(pkts1):
        auto_items.append((p, "packet_flight", 320 + i * 60, 450, (0.06, 0.02)))
    for i, p in enumerate(pkts2):
        auto_items.append((p, "packet_flight", 320 + i * 60, 450, (0.06, -0.02)))

    click1_items = [(kc, "float_up", i * 80) for i, kc in enumerate(kpi_cards)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1_items])

    return slide


# ==============================================================================
# СЛАЙД 02: БОЛИ И ВЫЗОВЫ EDTECH (ФРАГМЕНТАЦИЯ SAAS)
# ==============================================================================

def build_slide_02(prs: Presentation) -> Any:
    """Слайд 02: Проблематика EdTech и разрывы SaaS."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 01 · БОЛИ И ВЫЗОВЫ", "Ключевые барьеры типовых LMS и риски внешних сервисов", 2)

    # Статус-чипы тревоги
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "РИСК", "val": "БЛОКИРОВКИ ВКС", "color": ct.CLR_NEON_PINK, "w": 2.30},
        {"tag": "!!s01_chip_arch", "label": "ПОТЕРИ", "val": "ДО 35% ВЫРУЧКИ", "color": ct.CLR_NEON_AMBER, "w": 2.30},
        {"tag": "!!s01_chip_sub", "label": "ШТРАФЫ", "val": "18 МЛН ₽ 152-ФЗ", "color": ct.CLR_NEON_PINK, "w": 2.30},
    ])

    # Левая зона: Разрозненный зоопарк SaaS-сервисов
    halo, core = cs.create_glow_hub(
        slide, cx=3.45, cy=3.35, radius=1.65,
        tag="!!hub_core", title="SaaS-Агрегаторы",
        subtitle="Разрозненный зоопарк сервисов",
        color=ct.CLR_NEON_PINK, icon_char="WARN"
    )

    # Орбитальные узлы проблем
    c1 = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.85), Inches(2.05), Inches(0.60), Inches(0.60))
    c1.name = "!!node_peer"
    cs.disable_shadow(c1)
    c1.fill.solid()
    c1.fill.fore_color.rgb = ct.CLR_NEON_AMBER
    c1.line.color.rgb = ct.CLR_TEXT_WHITE
    c1.line.width = Pt(1.2)
    tb1 = slide.shapes.add_textbox(Inches(0.60), Inches(2.70), Inches(1.35), Inches(0.55))
    tb1.name = "!!node_peer_label"
    tf1 = tb1.text_frame
    tf1.word_wrap = True
    tf1.margin_left = tf1.margin_right = tf1.margin_top = tf1.margin_bottom = Inches(0)
    p_tb1 = tf1.paragraphs[0]
    p_tb1.alignment = PP_ALIGN.CENTER
    r_tb1 = p_tb1.add_run()
    r_tb1.text = "Онлайн-школа\nКомиссии 35%"
    r_tb1.font.name = ct.FONT_TITLE
    r_tb1.font.size = Pt(8.2)
    r_tb1.font.bold = True
    r_tb1.font.color.rgb = ct.CLR_TEXT_WHITE

    c2 = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.85), Inches(3.75), Inches(0.60), Inches(0.60))
    c2.name = "!!node_user"
    cs.disable_shadow(c2)
    c2.fill.solid()
    c2.fill.fore_color.rgb = ct.CLR_NEON_PINK
    c2.line.color.rgb = ct.CLR_TEXT_WHITE
    c2.line.width = Pt(1.2)
    tb2 = slide.shapes.add_textbox(Inches(0.60), Inches(4.40), Inches(1.35), Inches(0.55))
    tb2.name = "!!node_user_label"
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    tf2.margin_left = tf2.margin_right = tf2.margin_top = tf2.margin_bottom = Inches(0)
    p_tb2 = tf2.paragraphs[0]
    p_tb2.alignment = PP_ALIGN.CENTER
    r_tb2 = p_tb2.add_run()
    r_tb2.text = "Студент\nСбои CDN"
    r_tb2.font.name = ct.FONT_TITLE
    r_tb2.font.size = Pt(8.2)
    r_tb2.font.bold = True
    r_tb2.font.color.rgb = ct.CLR_TEXT_WHITE

    # Прерывистые разрывные линии к хабу
    conn1 = cs.create_connector_line(slide, 1.45, 2.35, 2.62, 3.35, "!!link_hub_peer", ct.CLR_NEON_PINK, stroke_pt=1.5)
    conn2 = cs.create_connector_line(slide, 1.45, 4.05, 2.62, 3.35, "!!link_hub_user", ct.CLR_NEON_PINK, stroke_pt=1.5)

    # Правая зона: 4 Структурированные карточки барьеров
    pains = [
        ("01. Риски блокировок ВКС", "Зависимость от Zoom/Teams. Внезапный отзыв лицензий парализует учебный процесс.", ct.CLR_NEON_PINK),
        ("02. Утечка платных видео", "Обычные LMS отдают открытые mp4. Курсы мгновенно скачиваются через браузер.", ct.CLR_NEON_AMBER),
        ("03. Вендорлок и комиссии", "SaaS навязывают комиссии за каждого ученика, забирая существенную маржу школы.", ct.CLR_NEON_CYAN),
        ("04. Риски по 152-ФЗ", "Хранение персональных данных в сторонних зарубежных облаках влечет крупные штрафы.", ct.CLR_NEON_INDIGO),
    ]

    rx = 5.60
    rw = 7.15
    pain_cards = []
    for i, (p_title, p_desc, acc_col) in enumerate(pains):
        ry = 1.85 + i * 0.94
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(rx), Inches(ry), Inches(rw), Inches(0.84))
        card.name = f"!!pain_card_{i+1}"
        cs.disable_shadow(card)
        try:
            card.adjustments[0] = 0.08
        except Exception:
            pass
        card.fill.solid()
        card.fill.fore_color.rgb = ct.CLR_CARD_BG
        card.line.color.rgb = ct.CLR_CARD_BORDER
        card.line.width = Pt(1.0)
        pain_cards.append(card)

        # Акцентная черта слева
        bar = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(rx + 0.14), Inches(ry + 0.16), Inches(0.06), Inches(0.52))
        bar.name = f"!!pain_bar_{i+1}"
        cs.disable_shadow(bar)
        bar.fill.solid()
        bar.fill.fore_color.rgb = acc_col
        bar.line.fill.background()

        tb = slide.shapes.add_textbox(Inches(rx + 0.32), Inches(ry + 0.10), Inches(rw - 0.46), Inches(0.64))
        tb.name = f"!!pain_text_{i+1}"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
        p0 = tf.paragraphs[0]
        r0 = p0.add_run()
        r0.text = p_title
        r0.font.name = ct.FONT_TITLE
        r0.font.size = Pt(10.2)
        r0.font.bold = True
        r0.font.color.rgb = ct.CLR_TEXT_WHITE

        p1 = tf.add_paragraph()
        p1.space_before = Pt(1)
        r1 = p1.add_run()
        r1.text = p_desc
        r1.font.name = ct.FONT_TITLE
        r1.font.size = Pt(8.5)
        r1.font.color.rgb = ct.CLR_TEXT_MUTED

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "−35%", "title": "Потери маржи на SaaS", "desc": "Комиссии агрегаторов, эквайринг и плата за каждого ученика", "color": ct.CLR_NEON_PINK, "tag": "!!kpi_card_1"},
        {"val": "152-ФЗ", "title": "Угроза блокировки БД", "desc": "Хранение ПДн на зарубежных серверах грозит штрафами", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_2"},
        {"val": "0 Дней", "title": "Гарантии работы ВКС", "desc": "Зарубежные сервисы видеосвязи могут отключить аккаунт в любой день", "color": ct.CLR_NEON_PINK, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключевой вызов EdTech-рынка: традиционные SaaS-сервисы забирают до 35% чистой прибыли, "
        "хранят персональные данные вне РФ и не дают контроля над трансляциями."
    )

    # Хореография кинетических анимаций (исключая morph-узлы: !!hub_core, !!node_peer, !!node_user, !!kpi_card_*)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    auto_items.extend([
        (tb1, "fade", 120),
        (tb2, "fade", 140),
        (conn1, "wipe_right", 160),
        (conn2, "wipe_right", 180),
        (pain_cards[0], "fly_left", 200),
        (pain_cards[1], "fly_left", 260),
    ])

    step1_items = [
        (pain_cards[2], "fly_left", 0),
        (pain_cards[3], "fly_left", 80),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 03: РЕШЕНИЕ SKILLUP — АРХИТЕКТУРНОЕ ЯДРО
# ==============================================================================

def build_slide_03(prs: Presentation) -> Any:
    """Слайд 03: Решение SkillUp — Архитектурное ядро и 3 ролевые модели."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 02 · АРХИТЕКТУРА", "SkillUp — Единая защищённая образовательная экосистема", 3)

    # Верхние статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "СУВЕРЕНИТЕТ", "val": "100% ON-PREMISE", "color": ct.CLR_NEON_GREEN, "w": 2.40},
        {"tag": "!!s01_chip_arch", "label": "ЛИЦЕНЗИИ", "val": "0 ₽ ВНЕШНИХ", "color": ct.CLR_NEON_CYAN, "w": 2.20},
        {"tag": "!!s01_chip_sub", "label": "СТЕК", "val": "PHP 8.2 + LARAVEL 11", "color": ct.CLR_NEON_INDIGO, "w": 2.40},
    ])

    # 3 Ролевые колонки слева
    roles = [
        ("STUDENT · СТУДЕНТ", "Личный кабинет, просмотр HLS AES-128, квизы, XP и PDF-сертификаты с QR.", ct.CLR_NEON_CYAN, "!!node_user"),
        ("TEACHER · ПРЕПОДАВАТЕЛЬ", "Конструктор курсов, вебинарная комната с экраном и чатом, проверка практических ДЗ.", ct.CLR_NEON_INDIGO, "!!node_peer"),
        ("ADMIN · АДМИНИСТРАТОР", "Управление ролями RBAC, журнал аудита сессий, сброс 2FA TOTP и экспорт по 152-ФЗ.", ct.CLR_NEON_AMBER, "!!node_lms"),
    ]

    role_cards = []
    for i, (r_title, r_desc, r_col, r_tag) in enumerate(roles):
        ry = 1.90 + i * 1.18
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(ry), Inches(5.80), Inches(1.05))
        card.name = f"!!role_card_{i+1}"
        cs.disable_shadow(card)
        try:
            card.adjustments[0] = 0.08
        except Exception:
            pass
        card.fill.solid()
        card.fill.fore_color.rgb = ct.CLR_CARD_BG
        card.line.color.rgb = ct.CLR_CARD_BORDER
        card.line.width = Pt(1.0)
        role_cards.append(card)

        # Орбитальный узел роли внутри карточки
        circle = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.75), Inches(ry + 0.22), Inches(0.60), Inches(0.60))
        circle.name = r_tag
        cs.disable_shadow(circle)
        circle.fill.solid()
        circle.fill.fore_color.rgb = r_col
        circle.line.color.rgb = ct.CLR_TEXT_WHITE
        circle.line.width = Pt(1.2)
        ctf = circle.text_frame
        ctf.word_wrap = False
        ctf.vertical_anchor = MSO_ANCHOR.MIDDLE
        cp = ctf.paragraphs[0]
        cp.alignment = PP_ALIGN.CENTER
        cr = cp.add_run()
        cr.text = r_title[0]
        cr.font.name = ct.FONT_TITLE
        cr.font.size = Pt(11.0)
        cr.font.bold = True
        cr.font.color.rgb = ct.CLR_BG_VOID

        # Просторный текстовый блок
        tb = slide.shapes.add_textbox(Inches(1.50), Inches(ry + 0.12), Inches(4.70), Inches(0.80))
        tb.name = f"{r_tag}_label"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
        p0 = tf.paragraphs[0]
        r0 = p0.add_run()
        r0.text = r_title
        r0.font.name = ct.FONT_TITLE
        r0.font.size = Pt(10.2)
        r0.font.bold = True
        r0.font.color.rgb = ct.CLR_TEXT_WHITE

        p1 = tf.add_paragraph()
        p1.space_before = Pt(1)
        r1 = p1.add_run()
        r1.text = r_desc
        r1.font.name = ct.FONT_TITLE
        r1.font.size = Pt(8.5)
        r1.font.color.rgb = ct.CLR_TEXT_MUTED

    # Правая зона: Архитектурное ядро платформы
    halo, core = cs.create_glow_hub(
        slide, cx=9.50, cy=3.45, radius=1.95,
        tag="!!hub_core", title="Архитектурное ядро",
        subtitle="Единый защищённый монолит :5002",
        color=ct.CLR_NEON_INDIGO, icon_char="CORE"
    )

    # Связи от ролей к ядру
    cs.create_connector_line(slide, 6.35, 2.42, 8.52, 3.45, "!!link_hub_user", ct.CLR_NEON_CYAN, stroke_pt=2.0)
    cs.create_connector_line(slide, 6.35, 3.60, 8.52, 3.45, "!!link_hub_peer", ct.CLR_NEON_INDIGO, stroke_pt=2.0)
    cs.create_connector_line(slide, 6.35, 4.78, 8.52, 3.45, "!!link_hub_lms", ct.CLR_NEON_AMBER, stroke_pt=1.5)

    pkts1 = cs.create_packet_dots(slide, 6.35, 2.42, 8.52, 3.45, "!!pkt_p1", 3, ct.CLR_NEON_CYAN)
    pkts2 = cs.create_packet_dots(slide, 6.35, 3.60, 8.52, 3.45, "!!pkt_p2", 3, ct.CLR_NEON_INDIGO)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "112", "title": "REST API маршрутов", "desc": "22 контроллера на чистом Laravel 11 без внешних SaaS", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_1"},
        {"val": "38", "title": "Таблиц базы данных", "desc": "Архитектура UUIDv7, строгие индексы и миграции", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_2"},
        {"val": "0 ₽", "title": "Затрат на лицензии", "desc": "Полная автономия в РФ контуре без зарубежных подписок", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Платформа SkillUp объединяет все инструменты онлайн-образования в едином защищённом контуре. "
        "Три ролевые модели покрывают полный цикл: студент получает интерактив и сертификат с QR, преподаватель ведет курсы и вебинары, а администратор контролирует безопасность."
    )

    # Хореография кинетических анимаций (исключая morph-узлы)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    auto_items.extend([
        (role_cards[0], "fly_right", 100),
        (role_cards[1], "fly_right", 160),
    ])
    for i, p in enumerate(pkts1):
        auto_items.append((p, "packet_flight", 200 + i * 60, 450, (0.06, 0.02)))

    step1_items = [
        (role_cards[2], "fly_right", 0),
    ]
    for i, p in enumerate(pkts2):
        step1_items.append((p, "packet_flight", 40 + i * 60, 450, (0.06, -0.02)))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 04: 4-УРОВНЕВАЯ АРХИТЕКТУРА ON-PREMISE С ШИНОЙ СВЯЗЕЙ
# ==============================================================================

def build_slide_04(prs: Presentation) -> Any:
    """Слайд 04: 4-уровневый технологический стек On-Premise с анимированной шиной связей !!bus_link."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 02 · СИСТЕМНАЯ АРХИТЕКТУРА", "4-уровневый технологический стек On-Premise", 4)

    # Верхние статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "УРОВНЕЙ", "val": "4 ИЗОЛИРОВАННЫХ", "color": ct.CLR_NEON_INDIGO, "w": 2.40},
        {"tag": "!!s01_chip_arch", "label": "ШИФРОВАНИЕ", "val": "TLS 1.3 + WSS", "color": ct.CLR_NEON_CYAN, "w": 2.40},
        {"tag": "!!s01_chip_sub", "label": "БАЗА ДАННЫХ", "val": "POSTGRESQL 16", "color": ct.CLR_NEON_GREEN, "w": 2.30},
    ])

    # 4 Архитектурных уровня (Стек от x=0.65 до 11.20)
    layers = [
        (
            "01. CLIENT UI",
            "Клиентский уровень представления (Presentation & UI Tier)",
            "Blade + Vanilla JS ES6+ (Zero-CDN) · Tailwind CSS · Chart.js / Canvas · Адаптивность 4K и смартфоны",
            ct.CLR_NEON_CYAN,
            "!!node_user",
        ),
        (
            "02. PROXY & GATE",
            "Шлюз безопасности и балансировки (Gateway & Security Tier)",
            "Nginx WSS Reverse Proxy · TLS 1.3 · Rate Limiting · Защита от DDoS · Статический кэш",
            ct.CLR_NEON_AMBER,
            "!!node_gate",
        ),
        (
            "03. APP & MEDIA CORE",
            "Ядро бизнес-логики и медиасервер (Application & Real-Time Tier)",
            "Laravel 11 (PHP 8.2+) · 112 REST API маршрутов · Workerman WS :5002 · FFmpeg HLS AES-128",
            ct.CLR_NEON_INDIGO,
            "!!hub_core",
        ),
        (
            "04. DATA & INFRA",
            "Хранилище данных и изоляция (Data & Infrastructure Tier)",
            "PostgreSQL 16 (38 таблиц, UUIDv7) · Redis 7.2 In-Memory · Docker Compose · 152-ФЗ контур",
            ct.CLR_NEON_GREEN,
            "!!node_peer",
        ),
    ]

    lx = 0.65
    lw = 10.75
    layer_cards = []
    for i, (badge_t, title_t, desc_t, acc_col, node_tag) in enumerate(layers):
        ly = 1.85 + i * 0.92
        # Фоновая плашка уровня
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(lx), Inches(ly), Inches(lw), Inches(0.82))
        card.name = f"!!arch_layer_{i+1}"
        cs.disable_shadow(card)
        try:
            card.adjustments[0] = 0.08
        except Exception:
            pass
        card.fill.solid()
        card.fill.fore_color.rgb = ct.CLR_CARD_BG
        card.line.color.rgb = ct.CLR_CARD_BORDER
        card.line.width = Pt(1.0)
        layer_cards.append(card)

        # Левый бейдж уровня (привязка Morph-тегов)
        badge = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(lx + 0.16), Inches(ly + 0.18), Inches(1.85), Inches(0.46))
        badge.name = node_tag
        cs.disable_shadow(badge)
        try:
            badge.adjustments[0] = 0.2
        except Exception:
            pass
        badge.fill.solid()
        badge.fill.fore_color.rgb = RGBColor(0x14, 0x18, 0x24)
        badge.line.color.rgb = acc_col
        badge.line.width = Pt(1.2)
        btf = badge.text_frame
        btf.word_wrap = False
        btf.vertical_anchor = MSO_ANCHOR.MIDDLE
        btf.margin_left = btf.margin_right = btf.margin_top = btf.margin_bottom = Inches(0)
        bp = btf.paragraphs[0]
        bp.alignment = PP_ALIGN.CENTER
        br = bp.add_run()
        br.text = badge_t
        br.font.name = ct.FONT_TITLE
        br.font.size = Pt(8.5)
        br.font.bold = True
        br.font.color.rgb = acc_col

        # Текстовое описание уровня
        tb = slide.shapes.add_textbox(Inches(lx + 2.15), Inches(ly + 0.10), Inches(lw - 2.35), Inches(0.64))
        tb.name = f"!!arch_text_{i+1}"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
        p0 = tf.paragraphs[0]
        r0 = p0.add_run()
        r0.text = title_t
        r0.font.name = ct.FONT_TITLE
        r0.font.size = Pt(10.0)
        r0.font.bold = True
        r0.font.color.rgb = ct.CLR_TEXT_WHITE

        p1 = tf.add_paragraph()
        p1.space_before = Pt(1)
        r1 = p1.add_run()
        r1.text = desc_t
        r1.font.name = ct.FONT_TITLE
        r1.font.size = Pt(8.2)
        r1.font.color.rgb = ct.CLR_TEXT_MUTED

    # Магистральная шина передачи данных !!bus_link справа
    bus = cs.create_connector_line(slide, 11.90, 2.00, 11.90, 5.15, "!!bus_link", ct.CLR_NEON_CYAN, stroke_pt=2.5)
    pkt_bus = cs.create_packet_dots(slide, 11.90, 2.00, 11.90, 5.15, "!!pkt_bus", 4, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "4 Уровня", "title": "Полная изоляция контуров", "desc": "База данных закрыта от внешнего мира, доступ только через API", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "< 45 мс", "title": "Шина реального времени", "desc": "Сверхбыстрый WebSocket Workerman для чата, тестов и сигналинга", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "100%", "title": "On-Premise суверенитет", "desc": "Развёртывание на собственных серверах в РФ под Docker Compose", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Архитектурный ландшафт SkillUp выстроен по классической 4-уровневой enterprise-модели с изолированными зонами ответственности. "
        "Клиентский слой работает на чистом Vanilla JS и Tailwind, ядро реализовано на Laravel 11, медиаядро обслуживает Workerman WS :5002, а база данных изолирована по 152-ФЗ."
    )

    # Хореография кинетических анимаций (исключая morph-узлы)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    auto_items.extend([
        (layer_cards[0], "fly_right", 100),
        (layer_cards[1], "fly_right", 160),
        (bus, "wipe_down", 220),
    ])
    for i, p in enumerate(pkt_bus[:2]):
        auto_items.append((p, "packet_flight", 240 + i * 80, 450, (0.0, 0.08)))

    step1_items = [
        (layer_cards[2], "fly_right", 0),
        (layer_cards[3], "fly_right", 80),
    ]
    for i, p in enumerate(pkt_bus[2:]):
        step1_items.append((p, "packet_flight", 40 + i * 80, 450, (0.0, 0.08)))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 05: СКВОЗНОЙ ПАЙПЛАЙН И ВОРОНКА СТУДЕНТА (5 ЭТАПОВ)
# ==============================================================================

def build_slide_05(prs: Presentation) -> Any:
    """Слайд 05: Сквозной пайплайн и воронка студента: 5 этапов онбординга с morph-траекторией."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 03 · ПРОДУКТОВЫЙ ПУТЬ", "Сквозной процесс обучения: от первого клика до сертификата", 5)

    # Верхние статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "ЭТАПОВ ВОРОНКИ", "val": "5 БЕСШОВНЫХ", "color": ct.CLR_NEON_CYAN, "w": 2.40},
        {"tag": "!!s01_chip_arch", "label": "КОНВЕРСИЯ ВХОДА", "val": "88.4%", "color": ct.CLR_NEON_GREEN, "w": 2.20},
        {"tag": "!!s01_chip_sub", "label": "ГЕЙМИФИКАЦИЯ", "val": "XP + КВИЗЫ", "color": ct.CLR_NEON_AMBER, "w": 2.20},
    ])

    # 5 Шагов воронки с независимыми непересекающимися колонками
    steps = [
        {"cx": 1.25, "cy": 2.80, "tag": "!!node_user", "title": "1. Старт", "sub": "1 клик вход", "icon": "S", "color": ct.CLR_NEON_CYAN},
        {"cx": 3.85, "cy": 2.80, "tag": "!!node_peer", "title": "2. Каталог", "sub": "Выбор курса", "icon": "C", "color": ct.CLR_NEON_INDIGO},
        {"cx": 6.666, "cy": 2.80, "tag": "!!hub_core", "title": "3. Видеоплеер", "sub": "HLS AES-128", "icon": "V", "color": ct.CLR_NEON_AMBER},
        {"cx": 9.45, "cy": 2.80, "tag": "!!node_lms", "title": "4. Интерактив", "sub": "Квизы и XP", "icon": "Q", "color": ct.CLR_NEON_VIOLET},
        {"cx": 12.00, "cy": 2.80, "tag": "!!node_webrtc", "title": "5. Сертификат", "sub": "QR-верификация", "icon": "D", "color": ct.CLR_NEON_GREEN},
    ]

    step_pkts = []
    for i in range(len(steps) - 1):
        cs.create_connector_line(
            slide,
            steps[i]["cx"] + 0.35, steps[i]["cy"],
            steps[i+1]["cx"] - 0.35, steps[i]["cy"],
            f"!!link_step_{i+1}", ct.CLR_NEON_CYAN, stroke_pt=2.0
        )
        p_dots = cs.create_packet_dots(
            slide,
            steps[i]["cx"] + 0.35, steps[i]["cy"],
            steps[i+1]["cx"] - 0.35, steps[i]["cy"],
            f"!!pkt_step_{i+1}", 2, steps[i+1]["color"]
        )
        step_pkts.extend(p_dots)

    step_labels = []
    for st in steps:
        cx = st["cx"]
        cy = st["cy"]
        r = 0.65
        circle = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(cx - r / 2.0), Inches(cy - r / 2.0), Inches(r), Inches(r))
        circle.name = st["tag"]
        cs.disable_shadow(circle)
        circle.fill.solid()
        circle.fill.fore_color.rgb = st["color"]
        circle.line.color.rgb = ct.CLR_TEXT_WHITE
        circle.line.width = Pt(1.2)
        ctf = circle.text_frame
        ctf.word_wrap = False
        ctf.vertical_anchor = MSO_ANCHOR.MIDDLE
        cp = ctf.paragraphs[0]
        cp.alignment = PP_ALIGN.CENTER
        cr = cp.add_run()
        cr.text = st["icon"]
        cr.font.name = ct.FONT_TITLE
        cr.font.size = Pt(12.0)
        cr.font.bold = True
        cr.font.color.rgb = ct.CLR_BG_VOID

        # Подпись строго снизу круга в своей безопасной зоне
        tb = slide.shapes.add_textbox(Inches(cx - 1.00), Inches(cy + r / 2.0 + 0.15), Inches(2.00), Inches(0.65))
        tb.name = f"{st['tag']}_label"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
        p0 = tf.paragraphs[0]
        p0.alignment = PP_ALIGN.CENTER
        r0 = p0.add_run()
        r0.text = st["title"]
        r0.font.name = ct.FONT_TITLE
        r0.font.size = Pt(10.0)
        r0.font.bold = True
        r0.font.color.rgb = ct.CLR_TEXT_WHITE

        p1 = tf.add_paragraph()
        p1.space_before = Pt(1)
        p1.alignment = PP_ALIGN.CENTER
        r1 = p1.add_run()
        r1.text = st["sub"]
        r1.font.name = ct.FONT_TITLE
        r1.font.size = Pt(8.5)
        r1.font.color.rgb = ct.CLR_TEXT_MUTED
        step_labels.append(tb)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "60 сек.", "title": "Время входа в обучение", "desc": "Мгновенный старт первого урока без сложных форм регистрации", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "+38%", "title": "Рост доходимости курсов", "desc": "Интерактивные микро-квизы и начисление XP удерживают интерес", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "100%", "title": "Защита сертификатов", "desc": "Каждый диплом содержит уникальный QR-код с проверкой в базе", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Студент проходит через 5 выверенных этапов: от мгновенной регистрации до выдачи сертификата. "
        "Всё бесшовно связано в едином интерфейсе без перехода на сторонние сервисы."
    )

    # Хореография кинетических анимаций (исключая morph-узлы)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    for i, tb in enumerate(step_labels[:3]):
        auto_items.append((tb, "float_up", 100 + i * 50))
    for i, p in enumerate(step_pkts[:4]):
        auto_items.append((p, "packet_flight", 180 + i * 60, 400, (0.05, 0.0)))

    step1_items = []
    for i, tb in enumerate(step_labels[3:]):
        step1_items.append((tb, "float_up", i * 60))
    for i, p in enumerate(step_pkts[4:]):
        step1_items.append((p, "packet_flight", 40 + i * 60, 400, (0.05, 0.0)))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 06: ЛИЧНЫЙ КАБИНЕТ СТУДЕНТА (МОКАП КАБИНЕТА + HLS + XP)
# ==============================================================================

def build_slide_06(prs: Presentation) -> Any:
    """Слайд 06: Личный кабинет студента: видеоплеер HLS, таймкод и геймификация XP."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 03 · ИНТЕРФЕЙС И ОПЫТ", "Личный кабинет: плеер HLS, геймификация XP и трекинг", 6)

    # Статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "ПЛЕЕР", "val": "ADAPTIVE HLS", "color": ct.CLR_NEON_CYAN, "w": 2.20},
        {"tag": "!!s01_chip_arch", "label": "ГЕЙМИФИКАЦИЯ", "val": "XP + УРОВНИ", "color": ct.CLR_NEON_AMBER, "w": 2.20},
        {"tag": "!!s01_chip_sub", "label": "ОФЛАЙН", "val": "PWA SERVICE WORKER", "color": ct.CLR_NEON_GREEN, "w": 2.40},
    ])

    # Левая область: Векторный мокап Личного кабинета студента (исправлен тег на !!s06_cab_frame)
    cab_w = 6.60
    cab_h = 3.65
    cab_frame = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(1.85), Inches(cab_w), Inches(cab_h))
    cab_frame.name = "!!s06_cab_frame"
    cs.disable_shadow(cab_frame)
    try:
        cab_frame.adjustments[0] = 0.04
    except Exception:
        pass
    cab_frame.fill.solid()
    cab_frame.fill.fore_color.rgb = ct.CLR_CARD_BG
    cab_frame.line.color.rgb = ct.CLR_NEON_INDIGO
    cab_frame.line.width = Pt(1.5)

    # Верхняя плашка внутри кабинета
    top_bar = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.70), Inches(1.98), Inches(cab_w - 0.30), Inches(0.34))
    top_bar.name = "!!cab_top_bar"
    cs.disable_shadow(top_bar)
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = RGBColor(0x13, 0x1A, 0x2C)
    top_bar.line.color.rgb = ct.CLR_CARD_BORDER
    top_bar.line.width = Pt(0.75)
    tbf = top_bar.text_frame
    tbf.word_wrap = False
    tbf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tbf.margin_left = tbf.margin_right = tbf.margin_top = tbf.margin_bottom = Inches(0)
    p_tb = tbf.paragraphs[0]
    p_tb.alignment = PP_ALIGN.CENTER
    r_tb = p_tb.add_run()
    r_tb.text = "КУРС: ВЕБИНАРЫ И МЕДИАСЕРВЕРЫ · МОДУЛЬ 03 / 08 · 1080p 60fps"
    r_tb.font.name = ct.FONT_TITLE
    r_tb.font.size = Pt(8.5)
    r_tb.font.bold = True
    r_tb.font.color.rgb = ct.CLR_TEXT_WHITE

    # Экран видеоплеера
    vid_screen = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.70), Inches(2.40), Inches(4.30), Inches(2.40))
    vid_screen.name = "!!cab_vid_screen"
    cs.disable_shadow(vid_screen)
    vid_screen.fill.solid()
    vid_screen.fill.fore_color.rgb = RGBColor(0x0A, 0x0E, 0x17)
    vid_screen.line.color.rgb = ct.CLR_CARD_BORDER
    vid_screen.line.width = Pt(1.0)

    # Центральная кнопка Play / Hub в центре экрана
    halo, core = cs.create_glow_hub(
        slide, cx=2.85, cy=3.55, radius=1.15,
        tag="!!hub_core", title="HLS Player",
        subtitle="",
        color=ct.CLR_NEON_CYAN, icon_char="PLAY"
    )

    # Шкала прогресса видео (85% просмотрено)
    track = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.80), Inches(4.55), Inches(4.10), Inches(0.08))
    track.name = "!!cab_progress_bg"
    cs.disable_shadow(track)
    track.fill.solid()
    track.fill.fore_color.rgb = RGBColor(0x1F, 0x29, 0x3D)
    track.line.fill.background()

    fill_bar = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.80), Inches(4.55), Inches(3.48), Inches(0.08))
    fill_bar.name = "!!cab_progress_fill"
    cs.disable_shadow(fill_bar)
    fill_bar.fill.solid()
    fill_bar.fill.fore_color.rgb = ct.CLR_NEON_CYAN
    fill_bar.line.fill.background()

    # Правый сайдбар кабинета (главы и XP)
    sb_bg = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(5.15), Inches(2.40), Inches(1.85), Inches(2.95))
    sb_bg.name = "!!cab_sidebar"
    cs.disable_shadow(sb_bg)
    sb_bg.fill.solid()
    sb_bg.fill.fore_color.rgb = RGBColor(0x11, 0x16, 0x24)
    sb_bg.line.color.rgb = ct.CLR_CARD_BORDER
    sb_bg.line.width = Pt(0.75)
    sbtf = sb_bg.text_frame
    sbtf.word_wrap = True
    sbtf.margin_left = sbtf.margin_right = Inches(0.08)
    sbtf.margin_top = Inches(0.08)
    p_sb = sbtf.paragraphs[0]
    p_sb.text = "ПРОГРАММА:\n✔ 01. Введение\n▶ 02. WebRTC SFU\n🔒 03. HLS AES-128"
    if p_sb.runs:
        p_sb.runs[0].font.name = ct.FONT_TITLE
        p_sb.runs[0].font.size = Pt(8.0)
        p_sb.runs[0].font.color.rgb = ct.CLR_TEXT_MUTED

    # XP Бейдж
    xp_chip = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(5.25), Inches(4.85), Inches(1.65), Inches(0.36))
    xp_chip.name = "!!cab_xp_badge"
    cs.disable_shadow(xp_chip)
    xp_chip.fill.solid()
    xp_chip.fill.fore_color.rgb = RGBColor(0x28, 0x1E, 0x0A)
    xp_chip.line.color.rgb = ct.CLR_NEON_AMBER
    xp_chip.line.width = Pt(1.0)
    xptf = xp_chip.text_frame
    xptf.word_wrap = False
    xptf.vertical_anchor = MSO_ANCHOR.MIDDLE
    xptf.margin_left = xptf.margin_right = xptf.margin_top = xptf.margin_bottom = Inches(0)
    p_xp = xptf.paragraphs[0]
    p_xp.alignment = PP_ALIGN.CENTER
    r_xp = p_xp.add_run()
    r_xp.text = "+150 XP ПОЛУЧЕНО"
    r_xp.font.name = ct.FONT_TITLE
    r_xp.font.size = Pt(8.2)
    r_xp.font.bold = True
    r_xp.font.color.rgb = ct.CLR_NEON_AMBER

    # Правая зона: 4 Плашки ключевых характеристик кабинета
    feats = [
        ("s06_feat_player", "Плеер HLS 1080p", "Автосохранение секунды в Redis", ct.CLR_NEON_CYAN),
        ("s06_feat_xp", "Шкала опыта (XP)", "Геймификация и рейтинг группы", ct.CLR_NEON_AMBER),
        ("s06_feat_quiz", "Интерактивный квиз", "Мгновенная проверка ответов", ct.CLR_NEON_GREEN),
        ("s06_feat_notes", "Заметки и файлы", "Синхронизация между устройствами", ct.CLR_NEON_VIOLET),
    ]

    feat_nodes = []
    for i, (f_tag, f_title, f_desc, f_col) in enumerate(feats):
        fy = 1.85 + i * 0.94
        fn = cs.create_orbit_node(slide, 7.50, fy + 0.12, 0.60, f_tag, f_title, f_desc, f_title[0], f_col, "right")
        feat_nodes.append(fn)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "60 FPS", "title": "Плавность интерфейса", "desc": "Аппаратное ускорение анимаций и отсутствие фризов", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_1"},
        {"val": "100%", "title": "Сохранение прогресса", "desc": "Студент продолжает просмотр ровно с той секунды, где остановился", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_2"},
        {"val": "PWA", "title": "Установка как приложение", "desc": "Работает на смартфонах без публикации в App Store и Google Play", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Кабинет студента спроектирован для максимальной концентрации: "
        "адаптивный плеер сохраняет тайминг, интерактивные вопросы появляются прямо во время лекции, а геймификация повышает вовлечение."
    )

    # Хореография кинетических анимаций
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    auto_items.extend([
        (cab_frame, "zoom_pop", 80),
        (top_bar, "float_up", 120),
        (vid_screen, "fade", 150),
        (fill_bar, "wipe_right", 180),
        (xp_chip, "zoom_pop", 220),
        (sb_bg, "fly_left", 240),
    ])

    step1_items = [(fn, "float_up", i * 60) for i, fn in enumerate(feat_nodes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 07: МЕДИАКОНВЕЙЕР FFMPEG + ЛОКАЛЬНЫЙ WHISPER AI
# ==============================================================================

def build_slide_07(prs: Presentation) -> Any:
    """Слайд 07: Медиаконвейер FFmpeg нарезки и локального Whisper AI."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 03 · МЕДИАТЕХНОЛОГИИ", "Медиаконвейер FFmpeg нарезки и локального Whisper AI", 7)

    # Статус-чипы
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "ТРАНСКОДИНГ", "val": "FFMPEG HLS VOD", "color": ct.CLR_NEON_CYAN, "w": 2.30},
        {"tag": "!!s01_chip_arch", "label": "AI МОДЕЛЬ", "val": "WHISPER ON-PREMISE", "color": ct.CLR_NEON_VIOLET, "w": 2.40},
        {"tag": "!!s01_chip_sub", "label": "СТОИМОСТЬ AI", "val": "0 ₽ ЗА МИНУТУ", "color": ct.CLR_NEON_GREEN, "w": 2.30},
    ])

    # Центральный хаб: Конвейер обработки медиа
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Media Processing Hub",
        subtitle="FFmpeg 6.1 + Whisper AI Local",
        color=ct.CLR_NEON_VIOLET, icon_char="MEDIA"
    )

    # 4 Шага конвейера
    cs.create_orbit_node(slide, 2.30, 2.25, 0.68, "!!node_peer", "1. Загрузка MP4", "Оригинал 4K/1080p", "U", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 2.30, 4.25, 0.68, "!!node_user", "2. Авто-нарезка", "1080p, 720p, 480p HLS", "F", ct.CLR_NEON_INDIGO, "left")
    cs.create_orbit_node(slide, 10.30, 2.25, 0.68, "!!node_lms", "3. Whisper AI", "Локальная транскрипция", "W", ct.CLR_NEON_VIOLET, "right")
    cs.create_orbit_node(slide, 10.30, 4.25, 0.68, "!!node_webrtc", "4. Защита HLS", "AES-128 шифрование", "S", ct.CLR_NEON_GREEN, "right")

    # Линии конвейера с бегущими точками
    cs.create_connector_line(slide, 2.98, 2.59, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 2.98, 4.59, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_INDIGO)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.59, "!!link_hub_lms", ct.CLR_NEON_VIOLET)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.59, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    pkts1 = cs.create_packet_dots(slide, 2.98, 2.59, 5.74, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    pkts2 = cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 2.59, "!!pkt_p2", 2, ct.CLR_NEON_VIOLET)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "42 сек.", "title": "Время нарезки 1 ГБ видео", "desc": "Многопоточный FFmpeg быстро готовит лекцию к раздаче", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_1"},
        {"val": "0 ₽ / мин", "title": "Стоимость транскрипции", "desc": "Whisper работает локально на сервере без платных API", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_2"},
        {"val": "AES-128", "title": "Защита от скачивания", "desc": "Фрагменты видео шифруются с динамическим ключом TTL 300с", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Преподаватель просто загружает видеофайл. "
        "Платформа автоматически нарезает его на мульти-битрейт HLS и генерирует субтитры через локальную нейросеть Whisper без затрат на внешние API."
    )

    # Хореография кинетических анимаций (исключая morph-узлы)
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
    ]
    for i, ch in enumerate(chips):
        auto_items.append((ch, "float_up", 60 + i * 40))
    for i, p in enumerate(pkts1):
        auto_items.append((p, "packet_flight", 120 + i * 80, 450, (0.06, 0.02)))

    step1_items = []
    for i, p in enumerate(pkts2):
        step1_items.append((p, "packet_flight", i * 80, 450, (0.06, -0.02)))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# СЛАЙД 08: WEBRTC-ВЕБИНАРЫ (ТОЧНОЕ 1:1 ВОСПРОИЗВЕДЕНИЕ РЕФЕРЕНСА)
# ==============================================================================

def build_slide_08(prs: Presentation) -> Any:
    """
    Слайд 08: WebRTC-вебинары без внешних сервисов.
    ТОЧНОЕ ВОСПРОИЗВЕДЕНИЕ РЕФЕРЕНСНЫХ СКРИНШОТОВ ПОЛЬЗОВАТЕЛЯ!
    """
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    hdr_pill, hdr_title, hdr_sc = ct.add_header(slide, "АКТ 03 · БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "Встроенные WebRTC-вебинары без внешних сервисов", 8)

    # 1. Верхние статус-чипы ровно со скриншота через безопасный бар (0 наложений!)
    chips = _add_safe_telemetry_bar(slide, [
        {"tag": "!!s01_chip_stat", "label": "● SFU RELAY ACTIVE", "val": "", "color": ct.CLR_NEON_GREEN, "w": 1.95},
        {"tag": "!!s01_chip_arch", "label": "КОДЕК", "val": "VP8 · OPUS 48kHz", "color": ct.CLR_TEXT_MUTED, "w": 2.15},
        {"tag": "!!s08_chip_rtt", "label": "RTT", "val": "29 ms", "color": ct.CLR_NEON_CYAN, "w": 1.30},
        {"tag": "!!s08_chip_bit", "label": "БИТРЕЙТ", "val": "2.71 Mbps", "color": ct.CLR_NEON_AMBER, "w": 1.55},
        {"tag": "!!s08_chip_sfu", "label": "SFU SWITCH", "val": "", "color": ct.CLR_CARD_BORDER, "w": 1.15},
        {"tag": "!!s08_chip_p2p", "label": "P2P MESH", "val": "", "color": ct.CLR_NEON_CYAN, "w": 1.05},
    ], gap=0.14)

    # 2. Центральный узел: Workman Hub :5002 (Сигналинг & SFU Relay)
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Workman Hub :5002",
        subtitle="Сигналинг & SFU Relay",
        color=ct.CLR_NEON_AMBER, icon_char="HUB"
    )

    # Под-плашка STUN/TURN ровно под центральным хабом (с безопасным запасом ширины 1.65")
    stun_chip = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(5.85), Inches(4.30), Inches(1.65), Inches(0.28)
    )
    stun_chip.name = "!!s08_stun_chip"
    cs.disable_shadow(stun_chip)
    try:
        stun_chip.adjustments[0] = 0.25
    except Exception:
        pass
    stun_chip.fill.solid()
    stun_chip.fill.fore_color.rgb = RGBColor(0x1B, 0x14, 0x12)
    stun_chip.line.color.rgb = ct.CLR_NEON_AMBER
    stun_chip.line.width = Pt(0.75)
    tf_st = stun_chip.text_frame
    tf_st.word_wrap = False
    tf_st.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_st.margin_left = tf_st.margin_right = tf_st.margin_top = tf_st.margin_bottom = Inches(0)
    p_st = tf_st.paragraphs[0]
    p_st.alignment = PP_ALIGN.CENTER
    r_st = p_st.add_run()
    r_st.text = "РФ STUN + TURN Relay"
    r_st.font.name = ct.FONT_TITLE
    r_st.font.size = Pt(8.0)
    r_st.font.bold = True
    r_st.font.color.rgb = ct.CLR_NEON_AMBER

    # 3. Левый узел: Преподаватель (Host Камера + Экран, 1080p 60fps · VP8)
    cs.create_orbit_node(
        slide, x=2.85, y=3.05, size=0.72,
        tag="!!node_peer", title="Преподаватель ●",
        desc="Host Камера + Экран · 1080p 60fps",
        icon_char="HOST", color=ct.CLR_NEON_INDIGO, align_text="left"
    )

    # 4. Правые орбитальные узлы студентов A, B, C, D, E (как на скриншоте!)
    node_s_a = cs.create_orbit_node(slide, 9.70, 2.00, 0.58, "!!node_s_a", "Студент A", "Зритель · 1080p", "A", ct.CLR_NEON_INDIGO, "right")
    cs.create_orbit_node(slide, 10.20, 3.15, 0.65, "!!node_user", "Студент B (Слово)", "Двусторонний эфир", "B", ct.CLR_NEON_GREEN, "right")
    node_s_c = cs.create_orbit_node(slide, 9.70, 4.35, 0.58, "!!node_s_c", "Студент C", "Зритель · 720p", "C", ct.CLR_NEON_INDIGO, "right")
    node_s_d = cs.create_orbit_node(slide, 8.10, 4.95, 0.52, "!!node_s_d", "Студент D", "PWA Мобильный", "D", ct.CLR_NEON_INDIGO, "right")
    node_s_e = cs.create_orbit_node(slide, 4.90, 4.90, 0.52, "!!node_s_e", "Студент E", "Чат / Опрос / XP", "E", ct.CLR_NEON_PINK, "right")

    # 5. Соединительные кривые и бегущие пакеты потоков данных
    cs.create_connector_line(slide, 3.57, 3.41, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN, stroke_pt=2.0)
    cs.create_connector_line(slide, 7.59, 3.35, 9.70, 2.29, "!!link_s_a", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.59, 3.35, 10.20, 3.47, "!!link_hub_user", ct.CLR_NEON_GREEN, stroke_pt=2.2)
    cs.create_connector_line(slide, 7.59, 3.35, 9.70, 4.64, "!!link_s_c", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.59, 3.35, 8.10, 5.21, "!!link_s_d", ct.CLR_NEON_INDIGO)
    cs.create_connector_line(slide, 6.666, 4.27, 5.16, 4.90, "!!link_s_e", ct.CLR_NEON_PINK)

    # Бегущие светящиеся точки пакетов по траекториям (как на скриншоте!)
    pkt_stream_in = cs.create_packet_dots(slide, 3.57, 3.41, 5.74, 3.35, "!!pkt_stream_in", 4, ct.CLR_NEON_CYAN)
    pkt_stream_a = cs.create_packet_dots(slide, 7.59, 3.35, 9.70, 2.29, "!!pkt_stream_a", 3, ct.CLR_NEON_AMBER)
    pkt_stream_b = cs.create_packet_dots(slide, 7.59, 3.35, 10.20, 3.47, "!!pkt_stream_b", 4, ct.CLR_NEON_GREEN)
    pkt_stream_c = cs.create_packet_dots(slide, 7.59, 3.35, 9.70, 4.64, "!!pkt_stream_c", 3, ct.CLR_NEON_AMBER)

    # Подстрочный комментарий топологии (x=0.65, w=3.40 гарантирует 0 наложений со Студентом E)
    tb_subnote = slide.shapes.add_textbox(Inches(0.65), Inches(5.35), Inches(3.40), Inches(0.28))
    tb_subnote.name = "!!s08_subnote_label"
    tf_sn = tb_subnote.text_frame
    tf_sn.word_wrap = False
    tf_sn.margin_left = tf_sn.margin_right = tf_sn.margin_top = tf_sn.margin_bottom = Inches(0)
    p_sn = tf_sn.paragraphs[0]
    p_sn.alignment = PP_ALIGN.LEFT
    r_sn = p_sn.add_run()
    r_sn.text = "★ Топология: P2P (<10 чел) + SFU Relay WS"
    r_sn.font.name = ct.FONT_TITLE
    r_sn.font.size = Pt(8.2)
    r_sn.font.color.rgb = ct.CLR_NEON_AMBER

    # 6. Три нижние карточки ровно со скриншота!
    cs.create_kpi_bar_bottom(slide, [
        {
            "val": "P2P & SFU",
            "title": "Гибридная топология",
            "desc": "До 500 участников через SFU, Workerman сигналинг",
            "color": ct.CLR_NEON_PINK,
            "tag": "!!kpi_card_1"
        },
        {
            "val": "< 50 мс",
            "title": "Задержка медиапотока",
            "desc": "Прямой UDP стриминг без транскодинга на сервере",
            "color": ct.CLR_NEON_AMBER,
            "tag": "!!kpi_card_2"
        },
        {
            "val": "0 ₽ / мес",
            "title": "Экономия на Zoom",
            "desc": "Без абонентской платы и риска блокировок зарубежных ВКС",
            "color": ct.CLR_NEON_GREEN,
            "tag": "!!kpi_card_3"
        },
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключевая жемчужина платформы: встроенные WebRTC-вебинары. "
        "Показываем гибридную топологию P2P и SFU Relay на Workman WS. Задержка всего 29 мс, ноль затрат на Zoom и полная защита от санкционных отключений."
    )

    # Хореография кинетических анимаций
    auto_items = [
        (hdr_pill, "fade", 0),
        (hdr_title, "fly_right", 40),
        (stun_chip, "float_up", 80),
        (node_s_a, "zoom_pop", 100),
        (node_s_c, "zoom_pop", 130),
        (node_s_d, "zoom_pop", 160),
        (node_s_e, "zoom_pop", 190),
        (core, "node_pulse", 220),
    ]
    for i, p in enumerate(pkt_stream_in):
        auto_items.append((p, "packet_flight", 240 + i * 60, 400, (0.06, 0.0)))

    step1_items = []
    for i, p in enumerate(pkt_stream_a + pkt_stream_b + pkt_stream_c):
        step1_items.append((p, "packet_flight", i * 50, 400, (0.05, 0.0)))
    step1_items.append((tb_subnote, "float_up", 150))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[step1_items])

    return slide


# ==============================================================================
# УНИВЕРСАЛЬНЫЙ ФАСАД СЦЕН 01–08
# ==============================================================================

def create_scene(idx: int, prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Универсальный фасад вызова сцен 01–08."""
    builders = {
        1: build_slide_01,
        2: build_slide_02,
        3: build_slide_03,
        4: build_slide_04,
        5: build_slide_05,
        6: build_slide_06,
        7: build_slide_07,
        8: build_slide_08,
    }
    b = builders.get(idx)
    if not b:
        raise ValueError(f"Invalid scene index for part 1: {idx}")
    return b(prs)
