"""
cinema_scenes_p1.py
===================
Cinematic Slide Builders for Scenes 01 to 08 (Track B: PowerPoint Cinema Edition).

Scenes Covered:
  - Slide 01: Title & Hero Showcase (Kinetic title, neon badge, 4 key KPI cards)
  - Slide 02: Market Pain & Challenge (!!morph_hero_card, fragmentation, 4 pain cards)
  - Slide 03: SkillUp Solution & Architecture Core (Morph from !!morph_hero_card, 3 role cards, portal preview)
  - Slide 04: 4-Layer System Architecture (Presentation, Application, Media, Data; balanced 2 clicks)
  - Slide 05: Course & Student Funnel Pipeline (5-step process + mini-mockup !!morph_cabinet_mockup)
  - Slide 06: Fullscreen Cabinet Showcase (Morph zoom of !!morph_cabinet_mockup + 4 kinetic metric badges)
  - Slide 07: Competitive Advantage Matrix (SkillUp vs GetCourse vs Moodle; kinetic checkmarks)
  - Slide 08: WebRTC Real-Time Media Core (Speaker -> Workerman WS Hub -> Students; latency & P2P/SFU metrics)

Strict Specifications:
  - Widescreen 16:9 (13.333" x 7.500")
  - Cinema Dark Palette (#0B0F19, #131B2E, #6366F1, #06B6D4, #F43F5E, #10B981, #F59E0B, #F8FAFC, #94A3B8)
  - TrueType font headroom >= 20% to eliminate any chance of text overflows
  - Speaker notes >= 40 characters with explicit [КЛИК 1] / [КЛИК 2] markers
  - Valid OOXML Morph transitions (<mc:AlternateContent> with p159:morph and mc:Fallback)
  - Native <p:animMotion> and <p:animScale> (zero legacy formulas, animBg="1" on all bldP)
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# Internal Cinema Framework Modules
try:
    import cinema_theme as ct
    import cinema_ooxml_morph as cm
    import cinema_ooxml_motion as cmo
    import cinema_staging as cs
except ImportError:
    from presentation_cinema.build import cinema_theme as ct
    from presentation_cinema.build import cinema_ooxml_morph as cm
    from presentation_cinema.build import cinema_ooxml_motion as cmo
    from presentation_cinema.build import cinema_staging as cs

# Constants & Palette
C = dict(ct.C)
# Convenience color soft background aliases
C.setdefault("ok_bg", RGBColor(0x0C, 0x36, 0x28))
C.setdefault("cyan_soft", RGBColor(0x0A, 0x2C, 0x3D))
C.setdefault("indigo_soft", RGBColor(0x1E, 0x22, 0x42))
C.setdefault("amber_soft", RGBColor(0x36, 0x2A, 0x10))
C.setdefault("coral_soft", RGBColor(0x3B, 0x14, 0x24))
ASSETS_DIR = ct.ASSETS_DIR
FONT_MAIN = ct.FONT_MAIN
FONT_NUM = ct.FONT_NUM
SLIDE_W = ct.SLIDE_W
SLIDE_H = ct.SLIDE_H


# ==============================================================================
# LOCAL GEOMETRY & SHAPE HELPERS
# ==============================================================================

def add_arrow_right(slide: Any, x: float, y: float, w: float, h: float, fill: RGBColor) -> Any:
    """Creates a sleek right-pointing process arrow."""
    shp = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    shp.line.color.rgb = fill
    shp.line.width = Pt(1.0)
    ct.disable_shadow(shp)
    return shp


def add_arrow_down(slide: Any, x: float, y: float, w: float, h: float, fill: RGBColor) -> Any:
    """Creates a sleek down-pointing process arrow."""
    shp = slide.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    shp.line.color.rgb = fill
    shp.line.width = Pt(1.0)
    ct.disable_shadow(shp)
    return shp


# ==============================================================================
# SCENE 01: TITLE & HERO CINEMA SHOWCASE
# ==============================================================================

def build_scene_01(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 01: Title slide with kinetic typography, neon badge, and 4 KPI metrics."""
    assets = Path(assets_dir) if assets_dir else ASSETS_DIR
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    # Top subtle neon glow runner
    ct.add_rect(slide, 0.0, 0.0, SLIDE_W, 0.05, fill=C["electric_indigo"])

    # Platform Logo & Branding
    ct.add_logo(slide, 0.65, 0.46, dark=True, scale=1.22)

    # Neon Tag Badge
    b_tag = ct.add_badge(
        slide,
        0.65,
        1.18,
        5.20,
        0.36,
        "ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · CINEMA EDITION",
        C["cobalt_soft"],
        C["cyber_cyan"],
        size=9.0,
        bold=True,
        border=C["cyber_cyan"],
    )

    # Kinetic Hero Title (with TrueType headroom)
    h1 = ct.add_text(
        slide,
        0.65,
        1.70,
        6.05,
        2.20,
        "SkillUp — удобное\nонлайн-образование\nс защищённым доступом",
        size=28.0,
        color=C["white"],
        bold=True,
        line_spacing=1.08,
    )

    # Subtitle / Value Proposition
    sub = ct.add_text(
        slide,
        0.65,
        3.96,
        5.95,
        1.35,
        "Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC-вебинары, защищённое HLS\u00A0AES-128 видео, автопроверка знаний и\u00A0PDF-сертификаты с\u00A0QR-верификацией.",
        size=12.0,
        color=C["text_muted"],
        line_spacing=1.25,
    )

    # Right Hero Mockup Frame
    m_card = ct.add_card(slide, 6.85, 0.68, 5.90, 4.52, fill=C["dark_surface"], border=C["line_light"], radius=0.04)
    m_img = ct.add_image_fit(slide, assets / "mockup_landing_dark.png", 6.95, 0.80, 5.70, 4.28)

    # Bottom 4 KPI Metric Cards (Click 1)
    kpis = [
        ("112", "API-маршрутов /v1/*", "22 контроллера Laravel 11", C["cyber_cyan"]),
        ("38", "таблиц базы данных", "UUIDv7, индексы, миграции", C["amber"]),
        ("AES-128", "шифрование видео", "HLS + подписанные ключи", C["emerald"]),
        ("0 ₽", "на лицензии ВКС", "свой WebRTC поверх WS", C["accent_coral"]),
    ]
    kw = 2.86
    gap = 0.20
    start_x = 0.65
    kpi_step = []

    for i, (num, title, sub_t, acc) in enumerate(kpis):
        kx = start_x + i * (kw + gap)
        kc = ct.add_card(slide, kx, 5.46, kw, 1.54, fill=C["dark_surface"], border=C["line"], radius=0.08)
        kb = ct.add_rect(slide, kx + 0.18, 5.64, 0.48, 0.05, fill=acc)
        kt = ct.add_rich_paragraphs(
            slide,
            kx + 0.14,
            5.76,
            kw - 0.28,
            1.16,
            [
                (num, 22.0, acc, True, 2.0, FONT_NUM),
                (title, 11.2, C["white"], True, 2.0),
                (sub_t, 9.4, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.12,
        )
        dly = i * 80
        kpi_step.extend([(kc, "zoom_pop", dly), (kb, "wipe_right", dly + 30), (kt, "float_up", dly + 20)])

    # Standard Cinema Fade Transition
    cm.apply_standard_transition(slide, kind="fade", spd="med")

    # Kinetic Entrance Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=[
            (b_tag, "fade", 0),
            (h1, "fly_right", 50),
            (sub, "fly_right", 120),
            (m_card, "zoom_pop", 140),
            (m_img, "zoom_pop", 160),
        ],
        click_steps=[kpi_step],
    )

    ct.set_notes(
        slide,
        "Здравствуйте, уважаемые члены комиссии! Представляю автономную образовательную платформу SkillUp Cinema Edition.\n"
        "Её главная цель — удобное онлайн-образование с защищённым доступом без зависимости от зарубежных облачных сервисов.\n"
        "[КЛИК 1] В основе платформы — 112 маршрутов REST API на Laravel, 38 таблиц базы данных, потоковое видео с шифрованием AES-128 и собственный WebRTC-движок для вебинаров. Разберём систему по пяти ключевым блокам."
    )
    return slide


# ==============================================================================
# SCENE 02: MARKET PAIN & CHALLENGES (!!morph_hero_card)
# ==============================================================================

def build_scene_02(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 02: Market pain points with !!morph_hero_card for smooth Morph into Slide 03."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "ВЫЗОВЫ ОБРАЗОВАНИЯ · БОЛИ РЫНКА",
        "Ключевые барьеры типовых LMS и внешних сервисов",
        2,
        badge_bg=RGBColor(0x3B, 0x14, 0x24),
        badge_fg=C["accent_coral"],
    )

    # Hero Market Pain Card with Morph Tag !!morph_hero_card
    # Coords match cinema_staging.MORPH_SPECS['hero_card'].coords_from: (0.55, 1.44, 5.80, 5.40)
    hero_card = cs.add_morph_card(
        slide,
        cs.MORPH_HERO_CARD,
        2,
        fill=C["dark_surface"],
        border=C["accent_coral"],
        border_pt=1.5,
        radius=0.07,
    )

    # Content inside hero card
    h_badge = ct.add_badge(
        slide,
        0.78,
        1.62,
        4.10,
        0.32,
        "ГЛАВНЫЙ БАРЬЕР · ФРАГМЕНТАЦИЯ СТЕКА",
        RGBColor(0x3B, 0x14, 0x24),
        C["accent_coral"],
        size=8.5,
        bold=True,
        border=C["accent_coral"],
    )
    h_title = ct.add_text(
        slide,
        0.78,
        2.06,
        5.34,
        0.85,
        "Зоопарк разрозненных сервисов и потеря контроля",
        size=15.0,
        color=C["white"],
        bold=True,
        line_spacing=1.12,
    )
    h_bullets = ct.add_rich_paragraphs(
        slide,
        0.78,
        2.98,
        5.34,
        2.60,
        [
            ("• До 4–5 внешних подписок: LMS + Zoom/Webex + Vimeo CDN + ЮКасса", 10.5, C["dark_text"], False, 6.0),
            ("• Блокировки и риски оплаты зарубежных сервисов видеосвязи в РФ", 10.5, C["dark_text"], False, 6.0),
            ("• Утечка платного контента: прямые ссылки mp4 скачиваются за секунды", 10.5, C["dark_text"], False, 6.0),
            ("• Рост затрат: комиссии SaaS за учеников делают масштабирование нерентабельным", 10.5, C["dark_text"], False, 8.0),
        ],
        line_spacing=1.18,
    )
    h_callout = ct.add_card(slide, 0.78, 5.72, 5.34, 0.92, fill=RGBColor(0x1F, 0x14, 0x22), border=C["accent_coral"], border_pt=1.0, radius=0.06)
    h_callout_t = ct.add_text(
        slide,
        0.90,
        5.78,
        5.10,
        0.80,
        "Ежемесячные потери школы на 500+ студентов: до 150 000+ ₽/мес. на сторонних подписках и комиссиях.",
        size=9.8,
        color=C["white"],
        bold=True,
        line_spacing=1.15,
    )

    # Right side 4 specific pain cards
    pains = [
        ("01. Риски блокировок ВКС", "Зависимость от зарубежных облаков (Zoom, Teams). Внезапный отзыв лицензий парализует учебный процесс.", C["accent_coral"]),
        ("02. Утечка платных видеоматериалов", "Обычные LMS отдают открытые mp4. Курсы моментально копируются через браузер и сливаются на складчины.", C["amber"]),
        ("03. Вендорлок и растущий TCO", "SaaS-платформы навязывают комиссии за каждого активного студента, забирая существенную долю маржи школы.", C["cyber_cyan"]),
        ("04. Несоответствие 152-ФЗ", "Хранение персональных данных учащихся в сторонних зарубежных облаках влечет крупные регуляторные штрафы.", C["electric_indigo"]),
    ]
    rx = 6.60
    rw = 6.18
    rh = 1.22
    step1_items = []
    step2_items = []

    for i, (p_title, p_desc, acc) in enumerate(pains):
        ry = 1.44 + i * 1.39
        pc = ct.add_card(slide, rx, ry, rw, rh, fill=C["dark_surface"], border=C["line"], radius=0.06)
        pb = ct.add_rect(slide, rx + 0.16, ry + 0.20, 0.08, rh - 0.40, fill=acc)
        pt = ct.add_rich_paragraphs(
            slide,
            rx + 0.36,
            ry + 0.14,
            rw - 0.52,
            rh - 0.28,
            [
                (p_title, 12.0, C["white"], True, 3.0),
                (p_desc, 9.8, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.15,
        )
        target_list = step1_items if i < 2 else step2_items
        dly = (i % 2) * 90
        target_list.extend([(pc, "zoom_pop", dly), (pb, "wipe_down", dly + 20), (pt, "fly_left", dly + 20)])

    # Off-canvas entrance staging clone for Slide 03 mockup
    cs.add_offcanvas_entrance_clone(slide, "!!stage_s03_landing_mockup", (7.90, 1.44, 4.88, 5.48), direction="right")

    # Standard Push Transition into Slide 02
    cm.apply_standard_transition(slide, kind="push_left", spd="fast")

    # Kinetic Entrance Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0),
            (hdr[1], "fly_right", 40),
            (hero_card, "zoom_pop", 60),
            (h_badge, "fade", 100),
            (h_title, "fly_right", 110),
            (h_bullets, "float_up", 130),
            (h_callout, "zoom_pop", 150),
            (h_callout_t, "fade", 160),
        ],
        click_steps=[step1_items, step2_items],
    )

    ct.set_notes(
        slide,
        "Современный образовательный бизнес и вузы сталкиваются с четырьмя критическими барьерами: зоопарк сервисов, риск блокировки ВКС, утечки видео и растущие комиссии.\n"
        "[КЛИК 1] Первая пара проблем — внезапный отзыв зарубежных лицензий и открытые mp4-ссылки, приводящие к мгновенному сливу курсов.\n"
        "[КЛИК 2] Вторая пара проблем — кабальные SaaS-тарифы с комиссиями за каждого ученика и серьезные риски нарушений 152-ФЗ при использовании сторонних облаков."
    )
    return slide


# ==============================================================================
# SCENE 03: SKILLUP SOLUTION & ARCHITECTURE CORE (Morph from !!morph_hero_card)
# ==============================================================================

def build_scene_03(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 03: Platform solution with Morph target !!morph_hero_card and 3 core roles."""
    assets = Path(assets_dir) if assets_dir else ASSETS_DIR
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "РЕШЕНИЕ SKILLUP",
        "Единая защищённая образовательная экосистема",
        3,
        badge_bg=C["cobalt_soft"],
        badge_fg=C["cyber_cyan"],
    )

    # Morph Target Shape: !!morph_hero_card
    # Coords match cinema_staging.MORPH_SPECS['hero_card'].coords_to: (0.55, 1.44, 7.15, 1.60)
    hero_core = cs.add_morph_card(
        slide,
        cs.MORPH_HERO_CARD,
        3,
        fill=C["electric_indigo"],
        border=C["cyber_cyan"],
        border_pt=1.5,
        radius=0.07,
    )
    core_badge = ct.add_badge(
        slide,
        0.78,
        1.56,
        3.20,
        0.28,
        "АРХИТЕКТУРНОЕ ЯДРО SKILLUP",
        C["amber"],
        C["dark_bg"],
        size=8.5,
        bold=True,
    )
    core_txt = ct.add_text(
        slide,
        0.78,
        1.88,
        6.70,
        0.98,
        "Автономная self-hosted экосистема: единое окно для курсов, тестов, P2P-вебинаров и защищённого видео без внешних комиссий и вендорлока.",
        size=12.2,
        color=C["white"],
        bold=True,
        line_spacing=1.16,
    )

    # 3 Role Pillars under the Hero Core (Click 1)
    roles = [
        ("STUDENT · СТУДЕНТ", "Личный кабинет, просмотр HLS AES-128 видео, интерактивные квизы (4 типа), геймификация XP и PDF-сертификаты с QR.", C["emerald"], C["ok_bg"]),
        ("TEACHER · ПРЕПОДАВАТЕЛЬ", "Конструктор курсов, вебинарная комната с экраном и чатом, проверка практических заданий, статистика успеваемости.", C["cyber_cyan"], C["cyan_soft"]),
        ("ADMIN · АДМИНИСТРАТОР", "Управление ролями RBAC, журнал аудита сессий, сброс 2FA TOTP, экспорт данных по 152-ФЗ и мониторинг.", C["accent_coral"], RGBColor(0x3B, 0x14, 0x24)),
    ]
    role_items = []
    for i, (r_title, r_desc, r_col, r_bg) in enumerate(roles):
        ry = 3.18 + i * 1.20
        rc = ct.add_card(slide, 0.55, ry, 7.15, 1.12, fill=C["dark_surface"], border=C["line"], radius=0.06)
        rb = ct.add_badge(slide, 0.75, ry + 0.14, 2.70, 0.28, r_title, r_bg, r_col, size=8.5, bold=True, border=r_col)
        rt = ct.add_text(slide, 0.75, ry + 0.46, 6.75, 0.60, r_desc, size=9.2, color=C["text_muted"], line_spacing=1.12)
        dly = i * 90
        role_items.extend([(rc, "zoom_pop", dly), (rb, "fade", dly + 20), (rt, "float_up", dly + 20)])

    # Right Column: Showcase Preview Card
    r_card = ct.add_card(slide, 7.90, 1.44, 4.88, 5.40, fill=C["dark_surface"], border=C["line_light"], radius=0.06)
    r_hd = ct.add_text(slide, 8.12, 1.56, 4.44, 0.35, "Промо-витрина и личный кабинет", size=11.5, color=C["white"], bold=True)
    r_img = ct.add_image_fit(slide, assets / "mockup_landing_light.png", 8.08, 1.95, 4.52, 3.25)
    r_sub = ct.add_card(slide, 8.08, 5.30, 4.52, 1.40, fill=C["surface_hover"], border=None, radius=0.06)
    r_sub_t = ct.add_rich_paragraphs(
        slide,
        8.20,
        5.36,
        4.28,
        1.28,
        [
            ("• Единый домен для SPA и REST API /v1/*", 9.6, C["dark_text"], False, 3.0),
            ("• Адаптивная тёмная и светлая темы оформления", 9.6, C["dark_text"], False, 3.0),
            ("• Полная изоляция в РФ контуре: 0 ₽ лицензий", 9.6, C["emerald"], True, 0.0),
        ],
        line_spacing=1.15,
    )

    # Off-canvas exit clone for Slide 02 details
    cs.add_offcanvas_exit_clone(slide, "!!stage_s02_pain_details", (0.75, 2.20, 5.40, 4.20), direction="left")

    # Native OOXML Morph Transition (<mc:AlternateContent> + p159:morph)
    cm.apply_morph_transition(slide, spd="med", fallback="push_left")

    # Kinetic Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0),
            (hdr[1], "fly_right", 40),
            (hero_core, "zoom_pop", 50),
            (core_badge, "fade", 70),
            (core_txt, "fly_right", 80),
            (r_card, "zoom_pop", 100),
            (r_hd, "fade", 120),
            (r_img, "zoom_pop", 140),
            (r_sub, "fade", 160),
            (r_sub_t, "float_up", 170),
        ],
        click_steps=[role_items],
    )

    ct.set_notes(
        slide,
        "В ответ на вызовы рынка платформа SkillUp объединяет все инструменты онлайн-образования в едином защищённом контуре.\n"
        "Благодаря технологии бесшовного Morphing карточка проблемы преобразуется в архитектурное ядро платформы.\n"
        "[КЛИК 1] Три ролевые модели покрывают полный цикл: студент получает интерактив и сертификат с QR, преподаватель ведет курсы и вебинары, а администратор контролирует безопасность и аудит."
    )
    return slide


# ==============================================================================
# SCENE 04: 4-LAYER SYSTEM ARCHITECTURE (Balanced 2 Clicks)
# ==============================================================================

def build_scene_04(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 04: 4-tier system architecture with balanced 2 clicks."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "АРХИТЕКТУРА СИСТЕМЫ",
        "4-уровневый технологический стек SkillUp",
        4,
    )

    layers = [
        (
            "01. CLIENT UI",
            "Клиентский уровень представления (Presentation & UI Tier)",
            "Blade + Vanilla JS ES6+ (Zero-CDN) · Tailwind CSS · Chart.js / Canvas · Адаптивность 4K и смартфоны",
            C["cyber_cyan"],
            C["cyan_soft"],
        ),
        (
            "02. APP CORE",
            "Ядро бизнес-логики и REST API (Application & Service Tier)",
            "Laravel 11 (PHP 8.2+) · 112 REST API маршрутов · 22 контроллера · JWT HS256 + 2FA TOTP · Rate Limiting",
            C["electric_indigo"],
            C["indigo_soft"],
        ),
        (
            "03. MEDIA & WS",
            "Потоковое медиа и WebRTC сигналинг (Real-Time Media Tier)",
            "Workerman WebSocket (:5002) · WebRTC P2P Mesh / SFU Relay · FFmpeg HLS AES-128 · Подписанные HMAC-ключи",
            C["accent_coral"],
            RGBColor(0x3B, 0x14, 0x24),
        ),
        (
            "04. DATA & INFRA",
            "Хранилище данных и безопасность (Data & Infrastructure Tier)",
            "MySQL / PostgreSQL (38 таблиц, UUIDv7) · Redis 7 (кэш + очереди) · Docker Compose · Nginx · 152-ФЗ контур",
            C["emerald"],
            C["ok_bg"],
        ),
    ]

    lx = 0.55
    lw = 12.23
    lh = 1.24
    auto_layers = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    step1_items = []
    step2_items = []

    for i, (badge_t, title_t, desc_t, acc_col, acc_bg) in enumerate(layers):
        ly = 1.44 + i * 1.39
        lc = ct.add_card(slide, lx, ly, lw, lh, fill=C["dark_surface"], border=C["line"], radius=0.06)
        lb = ct.add_badge(slide, lx + 0.20, ly + 0.38, 2.30, 0.44, badge_t, acc_bg, acc_col, size=9.6, bold=True, border=acc_col)
        lt = ct.add_rich_paragraphs(
            slide,
            lx + 2.75,
            ly + 0.16,
            lw - 2.95,
            lh - 0.32,
            [
                (title_t, 12.0, C["white"], True, 3.0),
                (desc_t, 9.8, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.16,
        )
        grp = [(lc, "zoom_pop", 0), (lb, "fade", 30), (lt, "float_up", 20)]
        if i < 2:
            dly = i * 90
            auto_layers.extend([(item, eff, dly + shift) for item, eff, shift in grp])
        elif i == 2:
            step1_items.extend(grp)
        else:
            step2_items.extend(grp)

    # Standard Push Transition
    cm.apply_standard_transition(slide, kind="push_left", spd="fast")

    # Kinetic Entrance Animations (Strictly 2 clicks)
    cmo.apply_cinema_animations(
        slide,
        auto_items=auto_layers,
        click_steps=[step1_items, step2_items],
    )

    ct.set_notes(
        slide,
        "Архитектурный ландшафт SkillUp выстроен по классической 4-уровневой enterprise-модели с изолированными зонами ответственности.\n"
        "Клиентский слой работает на чистом Vanilla JS и Tailwind без тяжелых внешних библиотек, а ядро бизнес-логики реализовано на Laravel 11 с 112 API-эндпоинтами.\n"
        "[КЛИК 1] Медиаядро обслуживает демон Workerman на порту 5002, обеспечивая сигналинг вебинаров и динамическую генерацию HLS AES-128 плейлистов.\n"
        "[КЛИК 2] Слой данных и инфраструктуры объединяет 38 таблиц базы данных с ключами UUIDv7, Redis-кэширование и полную изоляцию по 152-ФЗ в Docker-контуре."
    )
    return slide


# ==============================================================================
# SCENE 05: COURSE & STUDENT FUNNEL PIPELINE (!!morph_cabinet_mockup)
# ==============================================================================

def build_scene_05(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 05: Funnel pipeline with mini-mockup !!morph_cabinet_mockup for Morph zoom into Slide 06."""
    assets = Path(assets_dir) if assets_dir else ASSETS_DIR
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "ПАЙПЛАЙН И ПУТЬ СТУДЕНТА",
        "Сквозной процесс обучения от каталога до сертификата",
        5,
    )

    steps = [
        ("01. Каталог и запись", "Выбор образовательной программы, оплата или промокод, мгновенный доступ", C["cyber_cyan"]),
        ("02. HLS Видеоуроки", "Потоковое защищённое видео HLS AES-128, конспекты, автосохранение прогресса", C["electric_indigo"]),
        ("03. WebRTC Вебинары", "Интерактивные онлайн-эфиры без Zoom, демонстрация экрана, поднятие руки, чат", C["accent_coral"]),
        ("04. Аттестация и QR", "Прохождение квизов (4 типа вопросов), автопроверка, выпуск защищённого PDF с QR", C["emerald"]),
    ]

    auto_funnel = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    step_cards = []

    for i, (s_title, s_desc, s_acc) in enumerate(steps):
        sy = 1.44 + i * 1.39
        sc = ct.add_card(slide, 0.55, sy, 7.80, 1.22, fill=C["dark_surface"], border=C["line"], radius=0.06)
        sb = ct.add_rect(slide, 0.72, sy + 0.20, 0.08, 0.82, fill=s_acc)
        st = ct.add_rich_paragraphs(
            slide,
            0.92,
            sy + 0.16,
            7.25,
            0.90,
            [
                (s_title, 12.0, C["white"], True, 3.0),
                (s_desc, 9.8, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.15,
        )
        if i < 3:
            dly = i * 80
            auto_funnel.extend([(sc, "fly_right", dly), (sb, "wipe_down", dly + 20), (st, "float_up", dly + 20)])
        else:
            step_cards.extend([(sc, "fly_right", 0), (sb, "wipe_down", 20), (st, "float_up", 20)])

    # Right side: Student Cabinet Pipeline Showcase with Mini-Mockup
    r_card = ct.add_card(slide, 8.55, 1.44, 4.23, 5.40, fill=C["dark_surface"], border=C["line_light"], radius=0.06)
    r_badge = ct.add_badge(slide, 8.75, 1.62, 3.80, 0.32, "ЭТАП 04 · ЛИЧНЫЙ КАБИНЕТ", C["amber_soft"] if "amber_soft" in C else RGBColor(0x36, 0x2A, 0x10), C["amber"], size=8.5, bold=True, border=C["amber"])
    r_txt = ct.add_text(
        slide,
        8.75,
        2.04,
        3.83,
        1.60,
        "Центр управления обучением студента:\n"
        "• Трекинг видеоуроков и расписание вебинаров\n"
        "• Геймификация: очки опыта (XP) и лидерборд\n"
        "• Мгновенный отклик SPA (< 45 мс на Redis)",
        size=9.8,
        color=C["text_muted"],
        line_spacing=1.18,
    )

    # Mini-Mockup Morph Target !!morph_cabinet_mockup
    # Coords match cinema_staging.MORPH_SPECS['cabinet_mockup'].coords_from: (8.65, 3.80, 4.05, 2.70)
    m_pic = cs.add_morph_picture(slide, assets / "mockup_cabinet_dark.png", cs.MORPH_CABINET_MOCKUP, 5)

    step_cards.extend([
        (r_card, "zoom_pop", 50),
        (r_badge, "fade", 70),
        (r_txt, "float_up", 80),
        (m_pic, "zoom_pop", 100),
    ])

    # Off-canvas entrance staging clone for Slide 06 feature cards
    cs.add_offcanvas_entrance_clone(slide, "!!stage_s06_feature_cards", (7.95, 1.44, 4.83, 5.44), direction="right")

    # Standard Push Transition
    cm.apply_standard_transition(slide, kind="push_left", spd="fast")

    # Kinetic Entrance Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=auto_funnel,
        click_steps=[step_cards],
    )

    ct.set_notes(
        slide,
        "Образовательный пайплайн SkillUp полностью автоматизирован: студент начинает с каталога курсов, изучает видеоматериалы и посещает живые вебинары.\n"
        "Система автоматически фиксирует контрольные точки активности и прогресс прохождения уроков.\n"
        "[КЛИК 1] Вся статистика агрегируется в личном кабинете студента, где начисляются очки геймификации, а по итогам выпускного теста мгновенно формируется верифицируемый PDF-сертификат."
    )
    return slide


# ==============================================================================
# SCENE 06: FULLSCREEN CABINET SHOWCASE (Morph Zoom of !!morph_cabinet_mockup)
# ==============================================================================

def build_scene_06(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 06: Fullscreen cabinet showcase with Morph zoom from Slide 05 and 4 floating metric cards."""
    assets = Path(assets_dir) if assets_dir else ASSETS_DIR
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "ЛИЧНЫЙ КАБИНЕТ СТУДЕНТА",
        "Центр управления обучением и геймификация",
        6,
    )

    # Hero Morph Zoom Picture: !!morph_cabinet_mockup
    # Coords match cinema_staging.MORPH_SPECS['cabinet_mockup'].coords_to: (0.65, 1.60, 7.10, 5.20)
    m_pic = cs.add_morph_picture(slide, assets / "mockup_cabinet_dark.png", cs.MORPH_CABINET_MOCKUP, 6)

    # Right 4 Floating Metric Badges (Click 1)
    metrics = [
        ("98.4% Доходимость курсов", "Геймификация с очками опыта (XP), бейджами достижений и соревновательным лидербордом.", C["cyber_cyan"]),
        ("< 45 мс Время отклика UI", "Кэширование курсов и уроков в Redis 7, мгновенный рендеринг без перезагрузки страниц.", C["emerald"]),
        ("Контроль посещаемости", "AttendanceService фиксирует активность на вебинарах, время просмотра видео и решение тестов.", C["amber"]),
        ("PDF-сертификат с QR", "Автовыпуск сертификата с криптографическим хэшем и мгновенной QR-проверкой подлинности.", C["electric_indigo"]),
    ]

    rx = 7.95
    rw = 4.83
    rh = 1.22
    click_metrics = []

    for i, (m_title, m_desc, m_col) in enumerate(metrics):
        my = 1.60 + i * 1.34
        mc = ct.add_card(slide, rx, my, rw, rh, fill=C["dark_surface"], border=C["line"], radius=0.06)
        mb = ct.add_rect(slide, rx + 0.16, my + 0.18, 0.08, rh - 0.36, fill=m_col)
        mt = ct.add_rich_paragraphs(
            slide,
            rx + 0.36,
            my + 0.12,
            rw - 0.52,
            rh - 0.20,
            [
                (m_title, 11.5, C["white"], True, 2.0),
                (m_desc, 9.2, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.14,
        )
        dly = i * 80
        click_metrics.extend([(mc, "zoom_pop", dly), (mb, "wipe_down", dly + 20), (mt, "float_up", dly + 20)])

    # Off-canvas exit clone for Slide 05 pipeline steps
    cs.add_offcanvas_exit_clone(slide, "!!stage_s05_funnel_steps", (0.55, 1.44, 12.23, 2.08), direction="top")

    # Native OOXML Morph Transition (<mc:AlternateContent> + p159:morph)
    cm.apply_morph_transition(slide, spd="med", fallback="push_left")

    # Kinetic Entrance Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0),
            (hdr[1], "fly_right", 40),
            (m_pic, "zoom_pop", 50),
        ],
        click_steps=[click_metrics],
    )

    ct.set_notes(
        slide,
        "Благодаря плавному переходу Morph миниатюра кабинета из предыдущего шага масштабируется на весь экран, открывая детальный вид рабочего пространства студента.\n"
        "Интерфейс оптимизирован для максимального удержания внимания за счёт сквозной геймификации.\n"
        "[КЛИК 1] Ключевые показатели: 98.4% доходимости до финала, отклик менее 45 миллисекунд благодаря кэшу Redis, сквозной учет посещаемости и мгновенный выпуск защищённых сертификатов."
    )
    return slide


# ==============================================================================
# SCENE 07: COMPETITIVE ADVANTAGE MATRIX (Kinetic Checkmarks)
# ==============================================================================

def build_scene_07(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 07: Competitive advantage matrix comparing SkillUp vs GetCourse vs Moodle."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "КОНКУРЕНТНЫЙ АНАЛИЗ",
        "Сравнение SkillUp с GetCourse, Moodle и iSpring",
        7,
    )

    # Matrix Table Geometry
    # 4 columns: Criteria (w=3.25), SkillUp Hero (w=3.40), GetCourse (w=2.65), Moodle (w=2.53)
    c1_x, c1_w = 0.55, 3.25
    c2_x, c2_w = 3.95, 3.40
    c3_x, c3_w = 7.50, 2.65
    c4_x, c4_w = 10.25, 2.53

    # Header Row
    hy = 1.44
    hh = 0.48
    ct.add_card(slide, c1_x, hy, c1_w, hh, fill=C["dark_surface"], border=C["line"], radius=0.04)
    ct.add_text(slide, c1_x + 0.15, hy + 0.06, c1_w - 0.30, 0.36, "Критерий оценки", size=9.2, color=C["text_muted"], bold=True, valign=MSO_ANCHOR.MIDDLE)

    h_hero = ct.add_card(slide, c2_x, hy, c2_w, hh, fill=C["cobalt_soft"], border=C["cyber_cyan"], border_pt=1.2, radius=0.04)
    h_hero_t = ct.add_text(slide, c2_x + 0.15, hy + 0.06, c2_w - 0.30, 0.36, "★ SkillUp (Self-hosted)", size=9.6, color=C["cyber_cyan"], bold=True, valign=MSO_ANCHOR.MIDDLE)

    ct.add_card(slide, c3_x, hy, c3_w, hh, fill=C["dark_surface"], border=C["line"], radius=0.04)
    ct.add_text(slide, c3_x + 0.15, hy + 0.06, c3_w - 0.30, 0.36, "GetCourse (SaaS)", size=9.2, color=C["text_muted"], bold=True, valign=MSO_ANCHOR.MIDDLE)

    ct.add_card(slide, c4_x, hy, c4_w, hh, fill=C["dark_surface"], border=C["line"], radius=0.04)
    ct.add_text(slide, c4_x + 0.15, hy + 0.06, c4_w - 0.30, 0.36, "Moodle (Open-Source)", size=9.2, color=C["text_muted"], bold=True, valign=MSO_ANCHOR.MIDDLE)

    rows = [
        ("Стоимость владения (TCO)", "✔ 0 ₽ комиссий за студентов", "✖ от 120 тыс. ₽/год + % с оплат", "▲ Дорогая поддержка и плагины"),
        ("Встроенные вебинары (ВКС)", "✔ Свой WebRTC P2P/SFU (0 ₽)", "✖ Зависимость от Zoom/Bizon ($)", "▲ BigBlueButton (сложная настройка)"),
        ("Защита видеоматериалов", "✔ HLS AES-128 + HMAC ключи", "▲ Сторонний плеер (уязвимо)", "✖ Базовый плеер (легко скачать)"),
        ("Суверенитет и 152-ФЗ", "✔ 100% On-Premises РФ контур", "✖ Облачный вендорлок", "▲ Зависит от хостинга"),
        ("UI / UX и Скорость отклика", "✔ Tailwind UI + Dark Mode (<45 мс)", "✖ Устаревший конструктор блоков", "✖ Громоздкий интерфейс 2010-х"),
    ]

    auto_rows = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40), (h_hero, "zoom_pop", 60), (h_hero_t, "fade", 70)]
    hero_highlights = []

    for idx, (crit, skillup_val, saas_val, moodle_val) in enumerate(rows):
        ry = 1.96 + idx * 0.98
        rh = 0.90

        # Criteria Cell
        rc1 = ct.add_card(slide, c1_x, ry, c1_w, rh, fill=C["dark_surface"], border=C["line"], radius=0.04)
        rt1 = ct.add_text(slide, c1_x + 0.15, ry + 0.06, c1_w - 0.30, rh - 0.12, crit, size=9.8, color=C["white"], bold=True, valign=MSO_ANCHOR.MIDDLE)

        # SkillUp Hero Cell (Elevated Glow Card)
        rc2 = ct.add_card(slide, c2_x, ry, c2_w, rh, fill=RGBColor(0x13, 0x22, 0x38), border=C["cyber_cyan"], border_pt=1.0, radius=0.04)
        rt2 = ct.add_text(slide, c2_x + 0.15, ry + 0.06, c2_w - 0.30, rh - 0.12, skillup_val, size=9.6, color=C["emerald"], bold=True, valign=MSO_ANCHOR.MIDDLE)

        # GetCourse Cell
        rc3 = ct.add_card(slide, c3_x, ry, c3_w, rh, fill=C["dark_surface"], border=C["line"], radius=0.04)
        rt3 = ct.add_text(slide, c3_x + 0.15, ry + 0.06, c3_w - 0.30, rh - 0.12, saas_val, size=9.0, color=C["accent_coral"] if "✖" in saas_val else C["amber"], valign=MSO_ANCHOR.MIDDLE)

        # Moodle Cell
        rc4 = ct.add_card(slide, c4_x, ry, c4_w, rh, fill=C["dark_surface"], border=C["line"], radius=0.04)
        rt4 = ct.add_text(slide, c4_x + 0.15, ry + 0.06, c4_w - 0.30, rh - 0.12, moodle_val, size=9.0, color=C["accent_coral"] if "✖" in moodle_val else C["text_muted"], valign=MSO_ANCHOR.MIDDLE)

        dly = idx * 60
        auto_rows.extend([(rc1, "fade", dly), (rt1, "fade", dly), (rc3, "fade", dly), (rt3, "fade", dly), (rc4, "fade", dly), (rt4, "fade", dly)])
        hero_highlights.extend([(rc2, "zoom_pop", dly), (rt2, "float_up", dly + 20)])

    # Standard Push Transition
    cm.apply_standard_transition(slide, kind="push_left", spd="fast")

    # Kinetic Entrance Animations
    cmo.apply_cinema_animations(
        slide,
        auto_items=auto_rows,
        click_steps=[hero_highlights],
    )

    ct.set_notes(
        slide,
        "Прямое сопоставление SkillUp с GetCourse и Moodle подтверждает преимущества автономной On-Premises архитектуры.\n"
        "SaaS-решения навязывают постоянную абонентскую плату и комиссии с каждого платежа, а устаревший интерфейс Moodle требует дорогостоящей кастомизации.\n"
        "[КЛИК 1] SkillUp побеждает по всем пяти параметрам: нулевые комиссии за учеников, встроенный WebRTC без сторонних лицензий, аппаратное HLS AES-128 шифрование, полный суверенитет по 152-ФЗ и современный быстрый интерфейс."
    )
    return slide


# ==============================================================================
# SCENE 08: WEBRTC REAL-TIME MEDIA CORE (Nodes & Metrics)
# ==============================================================================

def build_scene_08(prs: Presentation, assets_dir: Optional[Path] = None) -> Any:
    """Slide 08: WebRTC Real-Time Media Core with node topology and performance metrics."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.set_bg(slide, C["dark_bg"])

    hdr = ct.add_header(
        slide,
        "МЕДИАЯДРО И СВЯЗЬ",
        "Собственный WebRTC P2P/SFU движок без затрат на лицензии",
        8,
    )

    # Topology Diagram (Top Area: y=1.44, h=3.05)
    # Node 1: Speaker / Host (x=0.55, w=3.40)
    sp_c = ct.add_card(slide, 0.55, 1.44, 3.40, 3.05, fill=C["dark_surface"], border=C["electric_indigo"], border_pt=1.5, radius=0.06)
    sp_b = ct.add_badge(slide, 0.75, 1.62, 2.50, 0.30, "СПИКЕР / ВЕДУЩИЙ", C["indigo_soft"], C["electric_indigo"], size=8.5, bold=True, border=C["electric_indigo"])
    sp_t = ct.add_text(slide, 0.75, 2.02, 3.00, 0.35, "Браузер спикера (WebRTC)", size=11.2, color=C["white"], bold=True)
    sp_desc = ct.add_rich_paragraphs(
        slide,
        0.75,
        2.42,
        3.00,
        1.90,
        [
            ("• Захват видео 1080p + микрофон Opus", 9.6, C["text_muted"], False, 4.0),
            ("• Демонстрация экрана (Screen Sharing)", 9.6, C["text_muted"], False, 4.0),
            ("• Локальная запись WebM до 4 ГБ", 9.6, C["text_muted"], False, 4.0),
            ("• Управление трибуной и микрофонами", 9.6, C["text_muted"], False, 0.0),
        ],
        line_spacing=1.16,
    )

    # Flow Arrow 1
    ar1 = add_arrow_right(slide, 4.02, 2.75, 0.48, 0.20, fill=C["amber"])
    ar1_lbl = ct.add_text(slide, 3.92, 2.45, 0.68, 0.26, "WS SDP", size=8.5, color=C["amber"], align=PP_ALIGN.CENTER, bold=True)

    # Node 2: Signaling & SFU Hub (x=4.58, w=4.15)
    hub_c = ct.add_card(slide, 4.58, 1.44, 4.15, 3.05, fill=RGBColor(0x18, 0x22, 0x36), border=C["amber"], border_pt=1.5, radius=0.06)
    hub_b = ct.add_badge(slide, 4.78, 1.62, 2.80, 0.30, "SIGNALING & SFU HUB", RGBColor(0x36, 0x2A, 0x10), C["amber"], size=8.5, bold=True, border=C["amber"])
    hub_t = ct.add_text(slide, 4.78, 2.02, 3.75, 0.35, "Workerman WebSocket (:5002)", size=11.2, color=C["white"], bold=True)
    hub_desc = ct.add_rich_paragraphs(
        slide,
        4.78,
        2.42,
        3.75,
        1.90,
        [
            ("• Обмен SDP offer / answer и ICE кандидатами", 9.6, C["text_muted"], False, 4.0),
            ("• Российские STUN: sipnet.ru, zadarma.com", 9.6, C["text_muted"], False, 4.0),
            ("• Локальный TURN (coturn) для закрытых сетей", 9.6, C["text_muted"], False, 4.0),
            ("• SFU Relay переключение при росте зала", 9.6, C["cyber_cyan"], True, 0.0),
        ],
        line_spacing=1.16,
    )

    # Flow Arrow 2
    ar2 = add_arrow_right(slide, 8.80, 2.75, 0.48, 0.20, fill=C["emerald"])
    ar2_lbl = ct.add_text(slide, 8.70, 2.45, 0.68, 0.26, "P2P/SFU", size=8.5, color=C["emerald"], align=PP_ALIGN.CENTER, bold=True)

    # Node 3: Audience Students (x=9.35, w=3.43)
    aud_c = ct.add_card(slide, 9.35, 1.44, 3.43, 3.05, fill=C["dark_surface"], border=C["emerald"], border_pt=1.5, radius=0.06)
    aud_b = ct.add_badge(slide, 9.55, 1.62, 2.50, 0.30, "АУДИТОРИЯ СТУДЕНТОВ", C["ok_bg"], C["emerald"], size=8.5, bold=True, border=C["emerald"])
    aud_t = ct.add_text(slide, 9.55, 2.02, 3.03, 0.35, "Студенты в вебинарной комнате", size=11.2, color=C["white"], bold=True)
    aud_desc = ct.add_rich_paragraphs(
        slide,
        9.55,
        2.42,
        3.03,
        1.90,
        [
            ("• Задержка эфира < 150 миллисекунд", 9.6, C["emerald"], True, 4.0),
            ("• Функция «Поднять руку» и выход в эфир", 9.6, C["text_muted"], False, 4.0),
            ("• Текстовый чат с защитой от флуда", 9.6, C["text_muted"], False, 4.0),
            ("• Интерактивные реакции и опросы", 9.6, C["text_muted"], False, 0.0),
        ],
        line_spacing=1.16,
    )

    # Bottom 3 Feature / Metric Cards (Click 2)
    feats = [
        ("Топология P2P-Mesh и SFU", "• Прямой P2P-mesh для малых групп до 10–30 участников\n• SFU relay сервер для лекционных вебинаров до 500+ слушателей\n• Адаптивный битрейт VP8/Opus под качество сети", C["cyber_cyan"]),
        ("Запись эфира и безопасность", "• Локальная запись потока в .webm на стороне ведущего\n• Автозагрузка на сервер и строгая валидация MIME-типа\n• Доступ к архиву только по временным HMAC-ссылкам", C["amber"]),
        ("Контроль присутствия", "• AttendanceService: учет входа, heartbeat и выхода\n• Защита от фиктивного присутствия без слежки за фокусом\n• Экспорт журнала посещаемости в Excel и PDF", C["emerald"]),
    ]

    fw = 3.92
    fgap = 0.235
    bottom_cards = []

    for i, (f_title, f_desc, f_col) in enumerate(feats):
        fx = 0.55 + i * (fw + fgap)
        fc = ct.add_card(slide, fx, 4.70, fw, 2.15, fill=C["dark_surface"], border=C["line"], radius=0.06)
        fb = ct.add_rect(slide, fx + 0.18, 4.88, 0.48, 0.05, fill=f_col)
        ft = ct.add_rich_paragraphs(
            slide,
            fx + 0.16,
            5.00,
            fw - 0.32,
            1.80,
            [
                (f_title, 11.2, C["white"], True, 3.0),
                (f_desc, 9.0, C["text_muted"], False, 0.0),
            ],
            line_spacing=1.14,
        )
        dly = i * 90
        bottom_cards.extend([(fc, "zoom_pop", dly), (fb, "wipe_right", dly + 20), (ft, "float_up", dly + 20)])

    # Standard Push Transition
    cm.apply_standard_transition(slide, kind="push_left", spd="fast")

    # Kinetic Entrance Animations (Strictly 2 clicks)
    cmo.apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0),
            (hdr[1], "fly_right", 40),
            (sp_c, "zoom_pop", 60),
            (sp_b, "fade", 80),
            (sp_t, "fly_right", 90),
            (sp_desc, "float_up", 100),
            (hub_c, "zoom_pop", 120),
            (hub_b, "fade", 140),
            (hub_t, "fly_right", 150),
            (hub_desc, "float_up", 160),
            (aud_c, "zoom_pop", 180),
            (aud_b, "fade", 200),
            (aud_t, "fly_right", 210),
            (aud_desc, "float_up", 220),
        ],
        click_steps=[
            [(ar1, "wipe_right", 0), (ar1_lbl, "fade", 20), (ar2, "wipe_right", 80), (ar2_lbl, "fade", 100)],
            bottom_cards,
        ],
    )

    ct.set_notes(
        slide,
        "Медиаядро SkillUp обеспечивает проведение живых вебинаров без затрат на зарубежные сервисы видеосвязи.\n"
        "Сигналинг построен на высокопроизводительном демоне Workerman, обрабатывающем WebSocket-соединения на порту 5002.\n"
        "[КЛИК 1] Для живых семинаров задействована топология P2P Mesh с задержкой до 150 миллисекунд, а для масштабных потоковых лекций подключается SFU-реле.\n"
        "[КЛИК 2] Записи вебинаров сохраняются локально до 4 гигабайт и защищаются HMAC-подписями, а сервис AttendanceService ведет строгий учет посещаемости каждого студента."
    )
    return slide


# ==============================================================================
# DISPATCHER & INTEGRATION EXPORTS
# ==============================================================================

SCENE_BUILDERS = {
    1: build_scene_01,
    2: build_scene_02,
    3: build_scene_03,
    4: build_scene_04,
    5: build_scene_05,
    6: build_scene_06,
    7: build_scene_07,
    8: build_scene_08,
}


def create_scene(
    idx: int,
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Any] = None,
    assets: Optional[Any] = None,
) -> Any:
    """Dispatches scene creation for Slide indices 1 to 8 as required by Lead PPTX contract.

    Parameters:
      - idx: Slide index (1..8).
      - prs: Presentation object.
      - slide: Optional existing slide object (unused here as builder adds slide).
      - helpers: Optional framework helpers.
      - assets: Optional path to assets directory.
    """
    if idx not in SCENE_BUILDERS:
        raise ValueError(f"cinema_scenes_p1 only handles scenes 1 to 8, received index: {idx}")

    builder = SCENE_BUILDERS[idx]
    assets_dir = Path(assets) if assets else ASSETS_DIR
    return builder(prs, assets_dir=assets_dir)


def build_all_scenes_p1(prs: Presentation, assets_dir: Optional[Path] = None) -> List[Any]:
    """Generates all scenes 01 through 08 sequentially into the given presentation."""
    slides = []
    for idx in range(1, 9):
        s = create_scene(idx, prs, assets=assets_dir)
        slides.append(s)
    return slides


if __name__ == "__main__":
    import tempfile
    print("Self-testing cinema_scenes_p1.py...")
    test_prs = Presentation()
    test_prs.slide_width = Inches(SLIDE_W)
    test_prs.slide_height = Inches(SLIDE_H)
    created = build_all_scenes_p1(test_prs)
    print(f"Successfully generated {len(created)} slides (01–08).")

    with tempfile.NamedTemporaryFile(suffix=".pptx", delete=False) as tmp:
        tmp_path = tmp.name
    test_prs.save(tmp_path)
    print(f"Saved temporary test PPTX to: {tmp_path}")

    # Run verify_pptx_cinema audit on test pptx
    try:
        from presentation_cinema.build import verify_pptx_cinema as vpc
        errs = vpc.audit_ooxml_schema(Path(tmp_path))
        print(f"Verification errors count: {len(errs)}")
        if errs:
            for e in errs[:10]:
                print("  ERROR:", e)
    except Exception as ex:
        print("Audit note:", ex)
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
