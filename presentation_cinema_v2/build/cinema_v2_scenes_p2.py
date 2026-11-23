"""
cinema_v2_scenes_p2.py
======================
Генератор Сцен 09–16 для SkillUp Cinema v2 (PPTX Only).

Каждая сцена построена в эталонном визуальном стиле Слайда 08 WebRTC:
наглядные топологические графы, архитектурные созвездия, коннекторы данных,
статус-чипы телеметрии, кинетические анимации бегущих пакетов и нижние KPI-карточки.

- Слайд 09: Топология ИБ: 152-ФЗ, OWASP Top 10, AES-128 HLS и 2FA TOTP
- Слайд 10: Архитектурная матрица стека технологий (PHP 8.2, PGSQL, Redis, Docker, Tailwind)
- Слайд 11: Кластер инженерной команды полного цикла (DevOps, Backend, Frontend, QA)
- Слайд 12: Стресс-тест 500 онлайн: отклик < 45 мс при 85 МБ RAM (0 багов P0)
- Слайд 13: Граф юнит-экономики: себестоимость 45 ₽/мес на студента, 82% маржа
- Слайд 14: Финплан и TCO: график окупаемости за 6,7 месяцев и экономия 82%
- Слайд 15: Инвестиционное предложение: 3 пакета сотрудничества (Пилот, Enterprise, Seed)
- Слайд 16: Финал и контакты: якорный узел, живой QR-код демо, титры и каналы связи
"""

from __future__ import annotations
from pathlib import Path
from typing import Any, Dict, Optional, Union, List
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

try:
    import presentation_cinema_v2.build.cinema_v2_theme as ct
    import presentation_cinema_v2.build.cinema_v2_shapes as cs
    import presentation_cinema_v2.build.cinema_v2_morph_engine as morph
    import presentation_cinema_v2.build.cinema_v2_motion as motion
    import presentation_cinema_v2.build.cinema_v2_packet_choreo as choreo
except Exception:
    import cinema_v2_theme as ct
    import cinema_v2_shapes as cs
    import cinema_v2_morph_engine as morph
    import cinema_v2_motion as motion
    import cinema_v2_packet_choreo as choreo

def _get_asset_path(filename: str, assets_param: Optional[Any] = None) -> Path:
    """Безопасный резолвер путей к медиа-ассетам."""
    if isinstance(assets_param, dict) and filename in assets_param:
        return Path(assets_param[filename])
    if isinstance(assets_param, (str, Path)):
        p = Path(assets_param) / filename
        if p.exists():
            return p
    default_p = Path(__file__).parent / "assets" / filename
    return default_p

# ==============================================================================
# СЦЕНА 09: Информационная безопасность (152-ФЗ, OWASP, AES-128, 2FA)
# ==============================================================================
def build_slide_09(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 09: Топология ИБ: 152-ФЗ, OWASP Top 10, AES-128 и 2FA."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · БЕЗОПАСНОСТЬ И КОМПЛАЕНС", "Комплексная защита: 152-ФЗ, OWASP и шифрование HLS", 9)

    # Верхние статус-чипы телеметрии безопасности
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.70, 0.34, "!!s09_chip_stat", "КОМПЛАЕНС", "152-ФЗ ЛОКАЛИЗАЦИЯ В РФ", ct.CLR_NEON_GREEN)
    c2 = cs.create_telemetry_chip(slide, 4.00, 1.35, 2.50, 0.34, "!!s09_chip_arch", "ШИФРОВАНИЕ", "AES-128 + TTL 300C", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 7.20, 1.35, 2.50, 0.34, "!!s09_chip_sub", "АВТОРИЗАЦИЯ", "2FA TOTP RFC 6238", ct.CLR_NEON_AMBER)

    # Центральный хаб: 152-ФЗ Security Core
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="152-ФЗ Security Core",
        subtitle="Изолированный контур защиты ПДн",
        color=ct.CLR_NEON_GREEN, icon_char="★"
    )

    # 4 Узла периметра безопасности (x=3.20 слева дает lbl_x=0.70..3.10; x=9.80 справа дает lbl_x=10.60..12.70)
    n_rf = cs.create_orbit_node(slide, 3.20, 2.35, 0.70, "!!node_peer", "Локализация в РФ", "БД и медиа внутри страны", "●", ct.CLR_NEON_GREEN, "left")
    n_waf = cs.create_orbit_node(slide, 3.20, 4.15, 0.70, "!!node_user", "OWASP WAF", "AtomicThrottle, SQLi/SSRF", "●", ct.CLR_NEON_AMBER, "left")
    n_hls = cs.create_orbit_node(slide, 9.80, 2.35, 0.70, "!!node_lms", "AES-128 HLS", "TTL 300с + Водяной знак", "●", ct.CLR_NEON_CYAN, "right")
    n_2fa = cs.create_orbit_node(slide, 9.80, 4.15, 0.70, "!!node_webrtc", "2FA TOTP", "AES-256 секреты в БД", "●", ct.CLR_NEON_INDIGO, "right")

    # Связи контура безопасности
    l_peer = cs.create_connector_line(slide, 3.55, 2.70, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_GREEN)
    l_user = cs.create_connector_line(slide, 3.55, 4.15, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    l_lms = cs.create_connector_line(slide, 7.59, 3.35, 9.80, 2.70, "!!link_hub_lms", ct.CLR_NEON_CYAN)
    l_rtc = cs.create_connector_line(slide, 7.59, 3.35, 9.80, 4.15, "!!link_hub_rtc", ct.CLR_NEON_INDIGO)

    pkt1 = cs.create_packet_dots(slide, 3.55, 2.70, 5.74, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_GREEN)
    pkt2 = cs.create_packet_dots(slide, 7.59, 3.35, 9.80, 2.70, "!!pkt_p2", 2, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "100%", "title": "Локализация данных в РФ", "desc": "База данных, сессии и видео хранятся исключительно на серверах в России", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "300 сек.", "title": "TTL ключа шифрования HLS", "desc": "Динамические 16-байтные ключи делают невозможным скачивание курса", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "RFC 6238", "title": "Двухфакторная защита 2FA", "desc": "Секреты шифруются через AES-256-CBC с защитой от брутфорса", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Архитектура информационной безопасности SkillUp изначально проектировалась с прицелом на строгий государственный и корпоративный комплаенс. "
        "[КЛИК 2] Все базы данных пользователей, сессии и видеопотоки физически локализованы в защищенных дата-центрах на территории Российской Федерации в строгом соответствии со 152-ФЗ. "
        "[КЛИК 3] Медиапотоки HLS защищены динамическими 16-байтными AES-ключами со временем жизни триста секунд, а административный контур усилен двухфакторной аутентификацией TOTP по стандарту RFC 6238."
    )

    # Кинетическая хореография анимаций (0 Entrance на морф-узлы)
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=220, dur_ms=500, pulse_scale=1.06),
        (l_peer, "fade", 200),
        (l_user, "fade", 240),
        (l_lms, "fade", 280),
        (l_rtc, "fade", 320),
    ] + choreo.make_packet_stream_items(pkt1, (3.20, 2.35), base_delay_ms=300, interval_ms=120) \
      + choreo.make_packet_stream_items(pkt2, (6.666, 3.35), base_delay_ms=360, interval_ms=120)

    click_steps = [
        [(n_rf, "node_pulse", 0, 400, 1.08), (n_waf, "node_pulse", 80, 400, 1.08)],
        [(n_hls, "node_pulse", 0, 400, 1.08), (n_2fa, "node_pulse", 80, 400, 1.08)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 10: Архитектурная матрица стека технологий (без наложений)
# ==============================================================================
def build_slide_10(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 10: Четкая архитектурная матрица стека технологий без наложений."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · ТЕХНОЛОГИЧЕСКИЙ СТЕК", "Современный стек: PHP 8.2, PostgreSQL, Redis, Docker", 10)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.50, 0.34, "!!s10_chip_stat", "БЭКЕНД", "PHP 8.2 + LARAVEL 11", ct.CLR_NEON_INDIGO)
    c2 = cs.create_telemetry_chip(slide, 3.40, 1.35, 2.40, 0.34, "!!s10_chip_arch", "ДЕПЛОЙ", "DOCKER COMPOSE", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 9.80, 1.35, 2.50, 0.34, "!!s10_chip_sub", "ЛИЦЕНЗИИ", "0 ₽ ВНЕШНИХ ВЫПЛАТ", ct.CLR_NEON_GREEN)

    # Компактный верхний хаб: SkillUp Core Monolith
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=2.35, radius=1.45,
        tag="!!hub_core", title="SkillUp Core Engine",
        subtitle="Монолит высокой доступности",
        color=ct.CLR_NEON_INDIGO, icon_char="★"
    )

    # 4 Четкие категории стека в виде технологических блоков (без наложения овалов)
    cols_data = [
        {"x": 0.55, "tag": "!!node_peer", "badge": "BACKEND", "title": "PHP 8.2 · Laravel 11", "desc": "112 REST API · OPcache · JIT\nСтрогая типизация, Enums, DTO", "color": ct.CLR_NEON_INDIGO},
        {"x": 3.65, "tag": "!!node_user", "badge": "БАЗА & КЭШ", "title": "PostgreSQL 16 · Redis", "desc": "ACID транзакции, индексы JSONB\nRedis 7.2 Pub/Sub и кэш сессий", "color": ct.CLR_NEON_CYAN},
        {"x": 6.75, "tag": "!!node_lms", "badge": "ДЕПЛОЙ", "title": "Docker Compose · Nginx", "desc": "Изолированные контейнеры\nWSS реверс-прокси, SSL и TLS 1.3", "color": ct.CLR_NEON_AMBER},
        {"x": 9.85, "tag": "!!node_webrtc", "badge": "МЕДИА & UI", "title": "FFmpeg · Whisper · Tailwind", "desc": "HLS мультибитрейт, субтитры AI\nTailwind CSS и PWA со скоростью 60 FPS", "color": ct.CLR_NEON_GREEN},
    ]

    card_y = 3.35
    card_w = 2.93
    card_h = 2.15

    col_shapes = []
    links = []

    for col in cols_data:
        x = col["x"]
        card = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x), Inches(card_y), Inches(card_w), Inches(card_h)
        )
        card.name = col["tag"]
        cs.disable_shadow(card)
        cs.style_card_shape(card, fill_color=ct.CLR_CARD_BG, border_color=col["color"])

        # Верхняя акцентная полоска
        bar = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x + 0.16), Inches(card_y + 0.10), Inches(0.40), Inches(0.04)
        )
        bar.name = f"{col['tag']}_bar"
        cs.disable_shadow(bar)
        bar.fill.solid()
        bar.fill.fore_color.rgb = col["color"]
        bar.line.fill.background()

        # Текстовый фрейм внутри карточки
        tb = slide.shapes.add_textbox(
            Inches(x + 0.16), Inches(card_y + 0.18), Inches(card_w - 0.32), Inches(card_h - 0.22)
        )
        tb.name = f"{col['tag']}_text"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)

        p_b = tf.paragraphs[0]
        r_b = p_b.add_run()
        r_b.text = col["badge"]
        r_b.font.name = ct.FONT_TITLE
        r_b.font.size = Pt(8.5)
        r_b.font.bold = True
        r_b.font.color.rgb = col["color"]

        p_t = tf.add_paragraph()
        p_t.space_before = Pt(2)
        r_t = p_t.add_run()
        r_t.text = col["title"]
        r_t.font.name = ct.FONT_TITLE
        r_t.font.size = Pt(11.0)
        r_t.font.bold = True
        r_t.font.color.rgb = ct.CLR_TEXT_WHITE

        p_d = tf.add_paragraph()
        p_d.space_before = Pt(4)
        r_d = p_d.add_run()
        r_d.text = col["desc"]
        r_d.font.name = ct.FONT_BODY
        r_d.font.size = Pt(8.8)
        r_d.font.color.rgb = ct.CLR_TEXT_MUTED

        lnk = cs.create_connector_line(slide, 6.666, 3.08, x + card_w / 2.0, card_y, f"{col['tag']}_link", col["color"])
        col_shapes.append((card, bar, tb))
        links.append(lnk)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "100%", "title": "Open-Source стек", "desc": "Никаких скрытых роялти и платных библиотек с закрытым кодом", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "Docker", "title": "Развёртывание в 1 команду", "desc": "Готовый docker-compose.yml поднимает все сервисы за 3 минуты", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "1 Команда", "title": "Лёгкость сопровождения", "desc": "Стандартный промышленный стек, легко поддерживаемый штатными инженерами", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Технологический стек SkillUp основан на проверенных промышленных Open-Source решениях без привязки к закрытым проприетарным вендорам. "
        "[КЛИК 2] Бэкенд построен на PHP 8.2 и Laravel 11 с оптимизацией OPcache и строгой статической типизацией. Реляционные данные хранятся в PostgreSQL 16 с индексами JSONB, а брокером очередей и кэшем служит Redis 7.2. "
        "[КЛИК 3] Развертывание всей инфраструктуры упаковано в Docker Compose, что позволяет поднять production-окружение буквально в одну команду за три минуты без скрытых лицензионных платежей."
    )

    # Кинетическая хореография (0 Entrance на морф-карточки, анимация связей, плашек и кликов)
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=200, dur_ms=480, pulse_scale=1.06),
        (links[0], "fade", 180),
        (links[1], "fade", 220),
        (links[2], "fade", 260),
        (links[3], "fade", 300),
        (col_shapes[0][1], "wipe_right", 240),
        (col_shapes[1][1], "wipe_right", 280),
        (col_shapes[2][1], "wipe_right", 320),
        (col_shapes[3][1], "wipe_right", 360),
    ]

    click_steps = [
        [(col_shapes[0][2], "float_up", 0), (col_shapes[1][2], "float_up", 80), (core, "node_pulse", 120, 400, 1.07)],
        [(col_shapes[2][2], "float_up", 0), (col_shapes[3][2], "float_up", 80)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 11: Кластер инженерной команды полного цикла
# ==============================================================================
def build_slide_11(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 11: Кластер инженерной команды полного цикла."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · КОМАНДА И ЭКСПЕРТИЗА", "Сбалансированная инженерная команда полного цикла", 11)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.50, 0.34, "!!s11_chip_stat", "СОСТАВ", "4 ИНЖЕНЕРНЫХ РОЛИ", ct.CLR_NEON_INDIGO)
    c2 = cs.create_telemetry_chip(slide, 3.25, 1.35, 2.50, 0.34, "!!s11_chip_arch", "ПРОЦЕСС", "CI/CD АВТОМАТИЗАЦИЯ", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 5.95, 1.35, 2.50, 0.34, "!!s11_chip_sub", "ТЕСТИРОВАНИЕ", "PHPSTAN LEVEL 5", ct.CLR_NEON_GREEN)

    # Центральный хаб: Engineering Core
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.75,
        tag="!!hub_core", title="Команда SkillUp",
        subtitle="Экспертиза разработки EdTech",
        color=ct.CLR_NEON_INDIGO, icon_char="★"
    )

    # 4 Инженерные роли (безопасные координаты: 3.20 слева, 9.80 справа)
    roles = [
        {"x": 3.20, "y": 2.35, "tag": "!!node_peer", "title": "DevOps Инженер", "desc": "Docker, CI/CD, Nginx WSS", "color": ct.CLR_NEON_CYAN, "align": "left"},
        {"x": 3.20, "y": 4.15, "tag": "!!node_user", "title": "Backend Архитектор", "desc": "Laravel 11, Workerman WS", "color": ct.CLR_NEON_INDIGO, "align": "left"},
        {"x": 9.80, "y": 2.35, "tag": "!!node_lms", "title": "Frontend / UX Лид", "desc": "PWA, Tailwind, 60 FPS", "color": ct.CLR_NEON_AMBER, "align": "right"},
        {"x": 9.80, "y": 4.15, "tag": "!!node_webrtc", "title": "QA Инженер", "desc": "Стресс-тесты, 0 багов P0", "color": ct.CLR_NEON_GREEN, "align": "right"},
    ]

    role_nodes = []
    role_links = []
    role_dots = []

    for r in roles:
        node = cs.create_orbit_node(slide, r["x"], r["y"], 0.70, r["tag"], r["title"], r["desc"], "●", r["color"], r["align"])
        lnk = cs.create_connector_line(slide, r["x"] + 0.35, r["y"] + 0.35, 6.666, 3.35, f"{r['tag']}_link", r["color"])
        dots = cs.create_packet_dots(slide, r["x"] + 0.35, r["y"] + 0.35, 6.666, 3.35, f"{r['tag']}_pkt", 2, r["color"])
        role_nodes.append(node)
        role_links.append(lnk)
        role_dots.extend(dots)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "4 Роли", "title": "Полный стек разработки", "desc": "От проектирования серверной шины до юзабилити-тестирования", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "48 Тестов", "title": "Автоматическое покрытие", "desc": "Интеграционные и сквозные тесты гарантируют стабильность релизов", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "Level 5", "title": "Статический анализ PHPStan", "desc": "Строгий контроль типов и отсутствие скрытых ошибок времени выполнения", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] За разработкой и развитием платформы SkillUp стоит сбалансированная инженерная команда полного цикла. "
        "[КЛИК 2] Наш бэкенд-архитектор отвечает за масштабируемость шины Workerman и бизнес-логику платформы, DevOps-инженер обеспечивает автоматизацию CI/CD и безопасность развертывания Nginx WSS контура. "
        "[КЛИК 3] Frontend-лид гарантирует отзывчивый UX со скоростью 60 кадров в секунду на мобильных устройствах, а QA-инженер контролирует автоматизированное тестирование и нулевой уровень критических дефектов."
    )

    # Кинетическая хореография
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=220, dur_ms=480, pulse_scale=1.06),
    ] + [(lnk, "fade", 200 + i * 40) for i, lnk in enumerate(role_links)] \
      + choreo.make_packet_stream_items(role_dots, (6.666, 3.35), base_delay_ms=300, interval_ms=100)

    click_steps = [
        [(role_nodes[0], "node_pulse", 0, 400, 1.08), (role_nodes[1], "node_pulse", 80, 400, 1.08)],
        [(role_nodes[2], "node_pulse", 0, 400, 1.08), (role_nodes[3], "node_pulse", 80, 400, 1.08)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 12: Стресс-тест 500 онлайн: задержка < 45 мс при 85 МБ RAM
# ==============================================================================
def build_slide_12(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 12: Стресс-тест 500 онлайн: задержка < 45 мс при 85 МБ RAM."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · НАДЕЖНОСТЬ И ТЕСТИРОВАНИЕ", "Стресс-тест 500 онлайн: отклик < 45 мс при 85 МБ RAM", 12)

    # Статус-чипы стресс-теста
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.40, 0.34, "!!s12_chip_stat", "НАГРУЗКА", "500 ОНЛАЙН WS", ct.CLR_NEON_AMBER)
    c2 = cs.create_telemetry_chip(slide, 3.15, 1.35, 2.50, 0.34, "!!s12_chip_arch", "ОЗУ СЕРВЕРА", "ВСЕГО 85 МБ RAM", ct.CLR_NEON_GREEN)
    c3 = cs.create_telemetry_chip(slide, 5.85, 1.35, 2.40, 0.34, "!!s12_chip_sub", "ОШИБОК P0/P1", "0 КРИТИЧЕСКИХ", ct.CLR_NEON_CYAN)

    # Центральный хаб: Стресс-узел Workman WS
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Workman Stress Node",
        subtitle="500 активных WebSocket клиентов",
        color=ct.CLR_NEON_AMBER, icon_char="★"
    )

    # Узлы нагрузки (x=3.20 слева, x=9.80 справа)
    n_jm = cs.create_orbit_node(slide, 3.20, 2.35, 0.70, "!!node_peer", "JMeter Генератор", "Стресс-нагрузка 100 req/s", "●", ct.CLR_NEON_AMBER, "left")
    n_pool = cs.create_orbit_node(slide, 3.20, 4.15, 0.70, "!!node_user", "Пул соединений", "500 WS-потоков", "●", ct.CLR_NEON_CYAN, "left")
    n_ram = cs.create_orbit_node(slide, 9.80, 2.35, 0.70, "!!node_lms", "RAM Мониторинг", "85 МБ стабильного ОЗУ", "●", ct.CLR_NEON_GREEN, "right")
    n_rtt = cs.create_orbit_node(slide, 9.80, 4.15, 0.70, "!!node_webrtc", "Задержка шины", "Медиана 28 мс (P99 < 45)", "●", ct.CLR_NEON_CYAN, "right")

    # Связи с бегущими точками
    l1 = cs.create_connector_line(slide, 3.55, 2.70, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_AMBER)
    l2 = cs.create_connector_line(slide, 3.55, 4.15, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_CYAN)
    l3 = cs.create_connector_line(slide, 7.59, 3.35, 9.80, 2.70, "!!link_hub_lms", ct.CLR_NEON_GREEN)
    l4 = cs.create_connector_line(slide, 7.59, 3.35, 9.80, 4.15, "!!link_hub_rtc", ct.CLR_NEON_CYAN)

    pkt1 = cs.create_packet_dots(slide, 3.55, 2.70, 5.74, 3.35, "!!pkt_p1", 3, ct.CLR_NEON_AMBER)
    pkt2 = cs.create_packet_dots(slide, 7.59, 3.35, 9.80, 2.70, "!!pkt_p2", 3, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "500 Онлайн", "title": "Стресс-тестирование пройдено", "desc": "Одновременные участники вебинара, чат и интерактивные опросы", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_1"},
        {"val": "85 МБ RAM", "title": "Ультранизкое потребление", "desc": "Событийный цикл Workman потребляет минимум серверных ресурсов", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_2"},
        {"val": "< 45 мс", "title": "Время доставки сообщений", "desc": "Мгновенная реакция чата и реакций даже при пиковой нагрузке", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Надежность платформы подтверждена синтетическими стресс-тестами под реальной нагрузкой. "
        "[КЛИК 2] При одновременном подключении пятисот активных WebSocket-клиентов к вебинару, с непрерывным обменом реакциями и сообщениями в чате, процесс сервера Workerman потребляет всего 85 мегабайт оперативной памяти. "
        "[КЛИК 3] Медианное время доставки сообщений составляет 28 миллисекунд, а задержка P99 удерживается строго ниже 45 миллисекунд без единой потери пакетов или сбоев трансляции."
    )

    # Кинетическая хореография: физика бегущих пакетов M {-dx} {-dy} L 0 0 и пульсация стресс-хаба
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=200, dur_ms=500, pulse_scale=1.08),
        (l1, "fade", 180),
        (l2, "fade", 220),
        (l3, "fade", 260),
        (l4, "fade", 300),
    ] + choreo.make_packet_stream_items(pkt1, (3.20, 2.35), base_delay_ms=260, interval_ms=100, dur_ms=400) \
      + choreo.make_packet_stream_items(pkt2, (6.666, 3.35), base_delay_ms=320, interval_ms=100, dur_ms=400)

    click_steps = [
        [(n_jm, "node_pulse", 0, 400, 1.10), (core, "node_pulse", 80, 500, 1.12)],
        [(n_ram, "node_pulse", 0, 400, 1.10), (n_rtt, "node_pulse", 80, 400, 1.10)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 13: Граф юнит-экономики: себестоимость 45 ₽/мес на студента
# ==============================================================================
def build_slide_13(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 13: Граф юнит-экономики: себестоимость 45 ₽/мес на студента."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · БИЗНЕС-МОДЕЛЬ", "Юнит-экономика: себестоимость 45 ₽/мес на студента", 13)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.50, 0.34, "!!s13_chip_stat", "МАРЖИНАЛЬНОСТЬ", "75–82% ЧИСТЫМИ", ct.CLR_NEON_GREEN)
    c2 = cs.create_telemetry_chip(slide, 3.80, 1.35, 2.40, 0.34, "!!s13_chip_arch", "СЕБЕСТОИМОСТЬ", "45 ₽ / МЕСЯЦ", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 6.90, 1.35, 2.40, 0.34, "!!s13_chip_sub", "МЕТРИКА LTV/CAC", "4.8X РОСТ", ct.CLR_NEON_AMBER)

    # Центральный хаб: Profit Engine (Зеленый / Изумрудный)
    halo, core = cs.create_glow_hub(
        slide, cx=6.00, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Чистая маржа 82%",
        subtitle="Вся прибыль остаётся у владельца",
        color=ct.CLR_NEON_GREEN, icon_char="★"
    )

    # Граф финансовых потоков (x=3.20 слева, x=9.80 справа)
    n_check = cs.create_orbit_node(slide, 3.20, 2.35, 0.70, "!!node_user", "Чек курса", "5 000 ₽ со студента", "●", ct.CLR_NEON_CYAN, "left")
    n_host = cs.create_orbit_node(slide, 3.20, 4.15, 0.70, "!!node_peer", "Хостинг РФ", "Всего 45 ₽/мес затрат", "●", ct.CLR_NEON_AMBER, "left")
    n_saas = cs.create_orbit_node(slide, 9.80, 2.35, 0.70, "!!node_lms", "SaaS потери", "Минус 35% в GetCourse", "●", ct.CLR_NEON_PINK, "right")
    n_gain = cs.create_orbit_node(slide, 9.80, 4.15, 0.70, "!!node_webrtc", "Выгода SkillUp", "+625 000 ₽ / год", "●", ct.CLR_NEON_GREEN, "right")

    # Связи финпотоков
    l1 = cs.create_connector_line(slide, 3.55, 2.70, 5.08, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    l2 = cs.create_connector_line(slide, 3.55, 4.15, 5.08, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    l3 = cs.create_connector_line(slide, 6.92, 3.35, 9.80, 2.70, "!!link_hub_lms", ct.CLR_NEON_PINK)
    l4 = cs.create_connector_line(slide, 6.92, 3.35, 9.80, 4.15, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    pkt1 = cs.create_packet_dots(slide, 3.55, 2.70, 5.08, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    pkt2 = cs.create_packet_dots(slide, 6.92, 3.35, 9.80, 4.15, "!!pkt_p2", 3, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "75–82%", "title": "Рекордная рентабельность", "desc": "Отсутствие комиссии агрегаторов сохраняет до трети выручки школы", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "45 ₽ / чел", "title": "Инфраструктурные затраты", "desc": "Аренда российского VDS-сервера дешёвая и легко масштабируется", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "4.8x", "title": "Отношение LTV к CAC", "desc": "Здоровая экономика онлайн-школы с высокой окупаемостью рекламы", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Переход от аренды сторонних платформ к собственной On-Premise системе кардинально меняет юнит-экономику онлайн-школы. "
        "[КЛИК 2] Себестоимость инфраструктурного обслуживания одного активного ученика в SkillUp составляет всего 45 рублей в месяц. "
        "[КЛИК 3] В отличие от внешних SaaS-платформ, забирающих до 35 процентов оборота в виде подписок и комиссий, наша модель сохраняет от 75 до 82 процентов чистой маржи в бюджете создателя контента при коэффициенте LTV к CAC свыше 4,8."
    )

    # Кинетическая хореография
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=220, dur_ms=480, pulse_scale=1.06),
        (l1, "fade", 180),
        (l2, "fade", 220),
        (l3, "fade", 260),
        (l4, "fade", 300),
    ] + choreo.make_packet_stream_items(pkt1, (3.20, 2.35), base_delay_ms=260) \
      + choreo.make_packet_stream_items(pkt2, (6.00, 3.35), base_delay_ms=320)

    click_steps = [
        [(core, "node_pulse", 0, 450, 1.10), (n_gain, "node_pulse", 80, 400, 1.08)],
        [(n_host, "node_pulse", 0, 400, 1.08), (n_check, "node_pulse", 80, 400, 1.08)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 14: Финплан и TCO: окупаемость за 6,7 месяцев (с графиком TCO)
# ==============================================================================
def build_slide_14(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 14: Финплан и TCO: точка безубыточности 6,7 месяцев."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ФИНАНСОВЫЙ ПЛАН", "Экономия до 82% TCO и окупаемость за 6,7 месяцев", 14)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.50, 0.34, "!!s14_chip_stat", "БЕЗУБЫТОЧНОСТЬ", "6.7 МЕСЯЦЕВ", ct.CLR_NEON_GREEN)
    c2 = cs.create_telemetry_chip(slide, 3.25, 1.35, 2.50, 0.34, "!!s14_chip_arch", "ЭКОНОМИЯ TCO", "−82% ЗА 3 ГОДА", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 5.95, 1.35, 2.50, 0.34, "!!s14_chip_sub", "ROI ИНВЕСТИЦИЙ", "+257% НА ГОРИЗОНТЕ", ct.CLR_NEON_AMBER)

    # --------------------------------------------------------------------------
    # ЛЕВЫЙ БЛОК: Полноценный график TCO (chart_tco.png) в стилизованной рамке
    # --------------------------------------------------------------------------
    tco_path = _get_asset_path("chart_tco.png", assets)
    chart_x = 0.55
    chart_y = 1.85
    chart_w = 6.40
    chart_h = 3.65

    panel = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(chart_x), Inches(chart_y), Inches(chart_w), Inches(chart_h)
    )
    panel.name = "!!panel_tco_graph"
    cs.disable_shadow(panel)
    cs.style_card_shape(panel, fill_color=ct.CLR_CARD_BG, border_color=ct.CLR_CARD_BORDER)

    chart_pic = None
    if tco_path.exists():
        chart_pic = slide.shapes.add_picture(
            str(tco_path),
            Inches(chart_x + 0.12), Inches(chart_y + 0.12),
            Inches(chart_w - 0.24), Inches(chart_h - 0.24)
        )

    beacon = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(chart_x + 0.24), Inches(chart_y + 0.20), Inches(2.65), Inches(0.32)
    )
    beacon.name = "!!beacon_breakeven"
    cs.disable_shadow(beacon)
    beacon.fill.solid()
    beacon.fill.fore_color.rgb = ct.CLR_NEON_AMBER
    beacon.line.fill.background()
    tf_b = beacon.text_frame
    tf_b.word_wrap = False
    tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_b.margin_left = tf_b.margin_right = tf_b.margin_top = tf_b.margin_bottom = Inches(0)
    p_b = tf_b.paragraphs[0]
    p_b.alignment = PP_ALIGN.CENTER
    r_b = p_b.add_run()
    r_b.text = "★ ОКУПАЕМОСТЬ: 6,7 МЕСЯЦЕВ"
    r_b.font.name = ct.FONT_TITLE
    r_b.font.size = Pt(9.5)
    r_b.font.bold = True
    r_b.font.color.rgb = ct.CLR_BG_VOID

    # --------------------------------------------------------------------------
    # ПРАВЫЙ БЛОК: Топологический узел окупаемости и вехи возврата инвестиций
    # --------------------------------------------------------------------------
    halo, core = cs.create_glow_hub(
        slide, cx=9.90, cy=2.70, radius=1.65,
        tag="!!hub_core", title="Окупаемость 6.7 мес.",
        subtitle="Точка полного возврата CAPEX",
        color=ct.CLR_NEON_GREEN, icon_char="★"
    )

    # Вехи окупаемости (гарантированно внутри [0.55, 12.78])
    n_m3 = cs.create_orbit_node(slide, 7.80, 4.25, 0.70, "!!node_user", "3 Месяц", "Рост базы + экономия", "●", ct.CLR_NEON_CYAN, "left")
    n_m36 = cs.create_orbit_node(slide, 10.10, 4.25, 0.70, "!!node_peer", "36 Месяцев", "Экономия +4.6M ₽", "●", ct.CLR_NEON_AMBER, "right")

    l_u = cs.create_connector_line(slide, 8.15, 4.25, 9.15, 3.25, "!!link_hub_user", ct.CLR_NEON_CYAN)
    l_p = cs.create_connector_line(slide, 10.10, 3.45, 10.10, 4.25, "!!link_hub_peer", ct.CLR_NEON_AMBER)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "6.7 мес.", "title": "Срок возврата вложений", "desc": "Экономия на SaaS и подписках Zoom полностью окупает запуск", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "−82%", "title": "Снижение совокупной стоимости", "desc": "На 3-летнем горизонте владение On-Premise в 5 раз дешевле аренды", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "+257%", "title": "ROI внедрения платформы", "desc": "Высокая рентабельность инвестиций для средних и крупных онлайн-школ", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Финансовое моделирование совокупной стоимости владения наглядно показывает ключевое преимущество собственного ядра платформы. "
        "[КЛИК 2] За счет единовременных инвестиций в развертывание и минимальных операционных расходов на серверы в РФ, точка безубыточности наступает уже на 6,7 месяц эксплуатации. "
        "[КЛИК 3] На трехлетнем горизонте экономия по сравнению с ежемесячными подписками GetCourse и Zoom превышает 82 процента, генерируя свыше 4,6 миллионов рублей чистого финансового эффекта при ROI 257 процентов."
    )

    # Кинетическая хореография: появление графика TCO, маяк безубыточности на Клик 1, 36 месяцев на Клик 2
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=200, dur_ms=480, pulse_scale=1.06),
        (panel, "zoom_pop", 180),
    ]

    click_steps = [
        [(beacon, "zoom_pop", 0), (core, "node_pulse", 80, 500, 1.10), (l_u, "fade", 120), (n_m3, "node_pulse", 160, 400, 1.08)],
        [(l_p, "fade", 0), (n_m36, "node_pulse", 80, 450, 1.10)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 15: Инвестиционное предложение: 3 пакета сотрудничества
# ==============================================================================
def build_slide_15(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 15: Инвестиционное предложение: 3 пакета сотрудничества."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ИНВЕСТИЦИОННОЕ ПРЕДЛОЖЕНИЕ", "Форматы сотрудничества: Пилот, Enterprise и Seed", 15)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.40, 0.34, "!!s15_chip_stat", "СРОК ЗАПУСКА", "ОТ 14 ДНЕЙ", ct.CLR_NEON_CYAN)
    c2 = cs.create_telemetry_chip(slide, 3.30, 1.35, 2.70, 0.34, "!!s15_chip_arch", "ПРАВА", "100% КОД В СОБСТВЕННОСТЬ", ct.CLR_NEON_GREEN)
    c3 = cs.create_telemetry_chip(slide, 9.80, 1.35, 2.60, 0.34, "!!s15_chip_sub", "РАУНД ИНВЕСТИЦИЙ", "5M ₽ ЗА 15% ДОЛИ", ct.CLR_NEON_AMBER)

    # Центральный хаб: Инвест-узел
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=2.15, radius=1.30,
        tag="!!hub_core", title="Инвест-Портал",
        subtitle="3 Формата партнёрства",
        color=ct.CLR_NEON_CYAN, icon_char="★"
    )

    # 3 Контрастных инвестиционных пакета (без наложения)
    packages = [
        {
            "x": 0.55, "tag": "!!node_user", "badge": "ПАКЕТ 1 · ДЛЯ ОНЛАЙН-ШКОЛ",
            "title": "Готовый пилот", "price": "350 000 ₽",
            "desc": "• Развёртывание ядра на серверах заказчика в РФ\n• Брендирование витрины и личного кабинета PWA\n• Интеграция эквайринга, курсов и видеоуроков\n• Срок запуска: 10–14 рабочих дней под ключ",
            "color": ct.CLR_NEON_CYAN
        },
        {
            "x": 4.74, "tag": "!!node_peer", "badge": "ПАКЕТ 2 · ДЛЯ КОРПОРАЦИЙ",
            "title": "Enterprise контур", "price": "850 000 ₽",
            "desc": "• Индивидуальные интеграции с 1C, Bitrix24 и CRM\n• Кастомный видеоплеер HLS и водяные знаки\n• Отказоустойчивый кластер Nginx и балансировка\n• 12 месяцев персональной техподдержки и SLA",
            "color": ct.CLR_NEON_INDIGO
        },
        {
            "x": 8.93, "tag": "!!node_lms", "badge": "ПАКЕТ 3 · ДЛЯ ИНВЕСТОРОВ",
            "title": "Seed-раунд", "price": "5 000 000 ₽",
            "desc": "• Инвестиционный раунд за 15% доли компании\n• Масштабирование B2B-продаж по онлайн-школам\n• Разработка модуля генеративных AI-ассистентов\n• Прогнозируемый выход на дивиденды через 18 мес.",
            "color": ct.CLR_NEON_AMBER
        },
    ]

    card_y = 3.55
    card_w = 3.85
    card_h = 2.05

    pkg_cards = []
    pkg_bars = []
    pkg_tbs = []
    pkg_links = []

    for pkg in packages:
        x = pkg["x"]
        card = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x), Inches(card_y), Inches(card_w), Inches(card_h)
        )
        card.name = pkg["tag"]
        cs.disable_shadow(card)
        cs.style_card_shape(card, fill_color=ct.CLR_CARD_BG, border_color=pkg["color"])

        # Верхняя акцентная полоска
        bar = slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE,
            Inches(x + 0.16), Inches(card_y + 0.10), Inches(0.45), Inches(0.04)
        )
        bar.name = f"{pkg['tag']}_bar"
        cs.disable_shadow(bar)
        bar.fill.solid()
        bar.fill.fore_color.rgb = pkg["color"]
        bar.line.fill.background()

        # Текстовый фрейм внутри карточки
        tb = slide.shapes.add_textbox(
            Inches(x + 0.16), Inches(card_y + 0.18), Inches(card_w - 0.32), Inches(card_h - 0.22)
        )
        tb.name = f"{pkg['tag']}_text"
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)

        p_b = tf.paragraphs[0]
        r_b = p_b.add_run()
        r_b.text = pkg["badge"]
        r_b.font.name = ct.FONT_TITLE
        r_b.font.size = Pt(8.5)
        r_b.font.bold = True
        r_b.font.color.rgb = pkg["color"]

        p_t = tf.add_paragraph()
        p_t.space_before = Pt(2)
        r_t = p_t.add_run()
        r_t.text = f"{pkg['title']}  ·  {pkg['price']}"
        r_t.font.name = ct.FONT_TITLE
        r_t.font.size = Pt(11.5)
        r_t.font.bold = True
        r_t.font.color.rgb = ct.CLR_TEXT_WHITE

        p_d = tf.add_paragraph()
        p_d.space_before = Pt(4)
        r_d = p_d.add_run()
        r_d.text = pkg["desc"]
        r_d.font.name = ct.FONT_BODY
        r_d.font.size = Pt(8.8)
        r_d.font.color.rgb = ct.CLR_TEXT_MUTED

        lnk = cs.create_connector_line(slide, 6.666, 3.08, x + card_w / 2.0, card_y, f"{pkg['tag']}_link", pkg["color"])
        pkg_cards.append(card)
        pkg_bars.append(bar)
        pkg_tbs.append(tb)
        pkg_links.append(lnk)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "350 000 ₽", "title": "Пакет «Быстрый пилот»", "desc": "Развёртывание ядра на ваших серверах, брендинг и запуск первого курса", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_1"},
        {"val": "850 000 ₽", "title": "Пакет «Enterprise»", "desc": "Индивидуальные интеграции с 1C/CRM, кастомный плеер и год техподдержки", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_2"},
        {"val": "5 000 000 ₽", "title": "Seed-раунд инвестиций", "desc": "Привлечение раунда на масштабирование продаж и развитие AI-инструментов", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Для внедрения платформы мы предлагаем три прозрачных формата взаимодействия. "
        "[КЛИК 2] Пакет «Быстрый пилот» стоимостью 350 тысяч рублей позволяет развернуть ядро платформы под вашим брендом всего за 14 дней. Пакет «Enterprise» за 850 тысяч рублей включает глубокую кастомизацию, интеграцию с 1C и корпоративными CRM плюс год сопровождения. "
        "[КЛИК 3] Для венчурных инвесторов открыт Seed-раунд в 5 миллионов рублей за 15 процентов доли для масштабирования маркетинга и B2B-экспансии."
    )

    # Кинетическая хореография (0 Entrance на морф-карточки пакетов)
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=200, dur_ms=480, pulse_scale=1.06),
        (pkg_links[0], "fade", 180),
        (pkg_links[1], "fade", 240),
        (pkg_links[2], "fade", 300),
        (pkg_bars[0], "wipe_right", 220),
        (pkg_bars[1], "wipe_right", 280),
        (pkg_bars[2], "wipe_right", 340),
    ]

    click_steps = [
        [(pkg_tbs[0], "float_up", 0), (pkg_tbs[1], "float_up", 80)],
        [(pkg_tbs[2], "zoom_pop", 0), (core, "node_pulse", 80, 450, 1.08)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# СЦЕНА 16: Финал и контакты: якорный узел, QR-код живого демо
# ==============================================================================
def build_slide_16(prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Слайд 16: Финал и контакты: якорный узел, QR-код живого демо."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ФИНАЛ И КОНТАКТЫ", "Запустите суверенную платформу SkillUp уже сегодня", 16)

    # Статус-чипы
    c1 = cs.create_telemetry_chip(slide, 0.55, 1.35, 2.50, 0.34, "!!s16_chip_stat", "СТАТУС", "ГОТОВО К ВНЕДРЕНИЮ", ct.CLR_NEON_GREEN)
    c2 = cs.create_telemetry_chip(slide, 3.25, 1.35, 2.40, 0.34, "!!s16_chip_arch", "ДЕМО-СТЕНД", "ОНЛАЙН 24/7", ct.CLR_NEON_CYAN)
    c3 = cs.create_telemetry_chip(slide, 5.85, 1.35, 2.50, 0.34, "!!s16_chip_sub", "ОТВЕТ В ТЕЛЕГРАМ", "< 30 МИНУТ", ct.CLR_NEON_AMBER)

    # Центральный якорный хаб (Контакты & Демо)
    halo, core = cs.create_glow_hub(
        slide, cx=6.10, cy=3.35, radius=1.95,
        tag="!!hub_core", title="SkillUp Platform Core",
        subtitle="Демо-доступ и связь с командой",
        color=ct.CLR_NEON_INDIGO, icon_char="★"
    )

    # Левые контактные узлы (x=3.20 слева дает lbl_x=0.70..3.10)
    n_tg = cs.create_orbit_node(slide, 3.20, 2.35, 0.70, "!!node_user", "Telegram: @aleryx", "Быстрая связь напрямую", "●", ct.CLR_NEON_CYAN, "left")
    n_mail = cs.create_orbit_node(slide, 3.20, 4.15, 0.70, "!!node_peer", "Email команды", "contact@skillup.platform", "●", ct.CLR_NEON_AMBER, "left")

    # Связи к контактам
    l_u = cs.create_connector_line(slide, 3.55, 2.70, 5.12, 3.35, "!!link_hub_user", ct.CLR_NEON_CYAN)
    l_p = cs.create_connector_line(slide, 3.55, 4.15, 5.12, 3.35, "!!link_hub_peer", ct.CLR_NEON_AMBER)

    pkt1 = cs.create_packet_dots(slide, 3.55, 2.70, 5.12, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)

    # --------------------------------------------------------------------------
    # ПРАВЫЙ БЛОК: Реальный живой QR-код демо-стенда (qr_final.png)
    # --------------------------------------------------------------------------
    qr_path = _get_asset_path("qr_final.png", assets)
    qr_card_x = 9.20
    qr_card_y = 1.95
    qr_card_w = 3.50
    qr_card_h = 3.55

    qr_card = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(qr_card_x), Inches(qr_card_y), Inches(qr_card_w), Inches(qr_card_h)
    )
    qr_card.name = "!!node_webrtc"
    cs.disable_shadow(qr_card)
    cs.style_card_shape(qr_card, fill_color=ct.CLR_CARD_BG, border_color=ct.CLR_NEON_CYAN)

    # Верхняя полоска QR-карточки
    qr_bar = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(qr_card_x + 0.16), Inches(qr_card_y + 0.10), Inches(0.45), Inches(0.04)
    )
    qr_bar.name = "!!node_webrtc_bar"
    cs.disable_shadow(qr_bar)
    qr_bar.fill.solid()
    qr_bar.fill.fore_color.rgb = ct.CLR_NEON_CYAN
    qr_bar.line.fill.background()

    # Заголовок QR карточки
    qr_tb = slide.shapes.add_textbox(
        Inches(qr_card_x + 0.16), Inches(qr_card_y + 0.18), Inches(qr_card_w - 0.32), Inches(0.45)
    )
    qr_tb.name = "!!node_webrtc_lbl"
    tf_q = qr_tb.text_frame
    tf_q.word_wrap = True
    tf_q.margin_left = tf_q.margin_right = tf_q.margin_top = tf_q.margin_bottom = Inches(0)
    p_qt = tf_q.paragraphs[0]
    r_qt = p_qt.add_run()
    r_qt.text = "ЖИВОЕ ИНТЕРАКТИВНОЕ ДЕМО"
    r_qt.font.name = ct.FONT_TITLE
    r_qt.font.size = Pt(9.5)
    r_qt.font.bold = True
    r_qt.font.color.rgb = ct.CLR_NEON_CYAN

    # Вставка изображения QR-кода
    if qr_path.exists():
        slide.shapes.add_picture(
            str(qr_path),
            Inches(qr_card_x + (qr_card_w - 2.10) / 2.0),
            Inches(qr_card_y + 0.65),
            Inches(2.10), Inches(2.10)
        )

    # Подпись под QR-кодом
    qr_sub = slide.shapes.add_textbox(
        Inches(qr_card_x + 0.16), Inches(qr_card_y + 2.85), Inches(qr_card_w - 0.32), Inches(0.55)
    )
    qr_sub.name = "!!node_webrtc_sub"
    tf_qs = qr_sub.text_frame
    tf_qs.word_wrap = True
    tf_qs.margin_left = tf_qs.margin_right = tf_qs.margin_top = tf_qs.margin_bottom = Inches(0)
    p_qs = tf_qs.paragraphs[0]
    p_qs.alignment = PP_ALIGN.CENTER
    r_qs = p_qs.add_run()
    r_qs.text = "Наведите камеру смартфона\nWebRTC трансляция и кабинет PWA"
    r_qs.font.name = ct.FONT_BODY
    r_qs.font.size = Pt(8.5)
    r_qs.font.color.rgb = ct.CLR_TEXT_MUTED

    # Соединительная линия от ядра к QR-карточке
    l_rtc = cs.create_connector_line(slide, 7.08, 3.35, qr_card_x, 3.35, "!!link_hub_rtc", ct.CLR_NEON_CYAN)
    pkt2 = cs.create_packet_dots(slide, 7.08, 3.35, qr_card_x, 3.35, "!!pkt_p2", 2, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "14 Дней", "title": "Срок запуска платформы", "desc": "От первого контакта до работающего сервиса на ваших серверах", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "0 Рисков", "title": "Суверенное On-Premise", "desc": "Все данные и код полностью под вашим контролем в России", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "Демо 24/7", "title": "Готово к тестированию", "desc": "Подключитесь к живому вебинару и протестируйте кабинет прямо сейчас", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Платформа SkillUp представляет собой полностью готовый, технологически суверенный продукт для современного онлайн-образования. "
        "[КЛИК 2] Мы разворачиваем рабочий стенд на вашей инфраструктуре за 14 дней с передачей исходного кода в вашу собственность без каких-либо лицензионных рисков. "
        "[КЛИК 3] Наведите камеру смартфона на QR-код для перехода к живому интерактивному демо или свяжитесь с нами напрямую в Telegram. Будем рады обсудить запуск пилотного проекта!"
    )

    # Кинетическая хореография: Клик 1 запускает сигнал к QR коду, Клик 2 акцентирует контакты
    auto_items = [
        (c1, "float_up", 40),
        (c2, "float_up", 90),
        (c3, "float_up", 140),
        choreo.make_hub_pulse_item(core, delay_ms=200, dur_ms=500, pulse_scale=1.06),
        (l_u, "fade", 200),
        (l_p, "fade", 240),
    ] + choreo.make_packet_stream_items(pkt1, (3.20, 2.35), base_delay_ms=280)

    click_steps = [
        [(l_rtc, "fade", 0)] + choreo.make_packet_stream_items(pkt2, (6.10, 3.35), base_delay_ms=40) + [
            (qr_bar, "wipe_right", 80),
            (qr_tb, "float_up", 100),
            (qr_sub, "float_up", 140),
            (qr_card, "node_pulse", 160, 450, 1.06),
        ],
        [(n_tg, "node_pulse", 0, 400, 1.08), (n_mail, "node_pulse", 80, 400, 1.08)],
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)

    return slide

# ==============================================================================
# ДИСПЕТЧЕР СЦЕН
# ==============================================================================
def create_scene(idx: int, prs: Presentation, assets: Optional[Any] = None) -> Any:
    """Универсальный фасад вызова сцен 09–16."""
    builders = {
        9: build_slide_09,
        10: build_slide_10,
        11: build_slide_11,
        12: build_slide_12,
        13: build_slide_13,
        14: build_slide_14,
        15: build_slide_15,
        16: build_slide_16,
    }
    b = builders.get(idx)
    if not b:
        raise ValueError(f"Invalid scene index for part 2: {idx}")
    return b(prs, assets=assets)

if __name__ == "__main__":
    test_prs = Presentation()
    test_prs.slide_width = Inches(13.333)
    test_prs.slide_height = Inches(7.500)
    for i in range(9, 17):
        create_scene(i, test_prs)
    test_out = Path(__file__).parent / "test_v2_p2_scenes.pptx"
    test_prs.save(test_out)
    print(f"Self-test passed! Saved 8 scenes with animations to {test_out}")
