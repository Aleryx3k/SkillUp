"""
cinema_v2_scenes_p1.py
======================
Генератор Сцен 01–08 для SkillUp Cinema v2 (PPTX Only).

Каждая сцена построена на 100% нативных векторных фигурах в эталонном
стиле созвездия узлов Слайда 08 WebRTC:
- Слайд 01: Интро-ядро SkillUp и созвездие модулей
- Слайд 02: Проблематика EdTech и разрывы SaaS
- Слайд 03: 4-Уровневая изолированная On-Premise архитектура
- Слайд 04: In-Memory шина Redis 7.2 и база PostgreSQL 16
- Слайд 05: Воронка студента: граф онбординга от клика до сертификата
- Слайд 06: Личный кабинет студента: плеер HLS и геймификация XP
- Слайд 07: Медиаконвейер FFmpeg нарезки и локального Whisper AI
- Слайд 08: WebRTC вебинары (ТОЧНОЕ воспроизведение референса пользователя)
"""

from __future__ import annotations
from typing import Any, Dict, Optional
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph
import cinema_v2_motion as motion

def build_slide_01(prs: Presentation) -> Any:
    """Слайд 01: Интро-ядро SkillUp Platform."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)

    ct.add_header(slide, "АКТ 01 · ВВОДНАЯ ЧАСТЬ", "SkillUp — Автономная EdTech платформа полного цикла", 1)

    # Верхние статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "СТАТУС", "PRODUCTION READY", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.20, 0.34, "!!s01_chip_arch", "ТИП", "100% ON-PREMISE", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.25, 1.35, 2.10, 0.34, "!!s01_chip_sub", "ПОДПИСКИ", "0 ₽ ВНЕШНИХ", ct.CLR_NEON_AMBER)

    # Центральный хаб платформы
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.90,
        tag="!!hub_core", title="SkillUp Platform Core",
        subtitle="Автономный серверный монолит :5002",
        color=ct.CLR_NEON_AMBER, icon_char="⚡"
    )

    # 4 Орбитальных узла
    n_expert = cs.create_orbit_node(slide, 2.40, 2.35, 0.68, "!!node_peer", "Преподаватель", "Автор курсов & Host", "🎓", ct.CLR_NEON_INDIGO, "left")
    n_student = cs.create_orbit_node(slide, 10.25, 2.35, 0.68, "!!node_user", "Студент", "PWA Web / Мобильный", "👤", ct.CLR_NEON_CYAN, "right")
    n_lms = cs.create_orbit_node(slide, 2.40, 4.35, 0.68, "!!node_lms", "LMS & Интерактив", "Квизы, трекинг и XP", "🎮", ct.CLR_NEON_VIOLET, "left")
    n_webrtc = cs.create_orbit_node(slide, 10.25, 4.35, 0.68, "!!node_webrtc", "WebRTC Стриминг", "SFU / P2P вебинары", "📡", ct.CLR_NEON_GREEN, "right")

    # Соединительные линии
    l1 = cs.create_connector_line(slide, 3.08, 2.69, 5.71, 3.35, "!!link_hub_peer", ct.CLR_NEON_INDIGO)
    l2 = cs.create_connector_line(slide, 7.61, 3.35, 10.25, 2.69, "!!link_hub_user", ct.CLR_NEON_CYAN)
    l3 = cs.create_connector_line(slide, 3.08, 4.69, 5.71, 3.35, "!!link_hub_lms", ct.CLR_NEON_VIOLET)
    l4 = cs.create_connector_line(slide, 7.61, 3.35, 10.25, 4.69, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    # Бегущие точки пакетов
    cs.create_packet_dots(slide, 3.08, 2.69, 5.71, 3.35, "!!pkt_p1", 3, ct.CLR_NEON_INDIGO)
    cs.create_packet_dots(slide, 7.61, 3.35, 10.25, 2.69, "!!pkt_p2", 3, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "75–82%", "title": "Маржинальность школы", "desc": "Вся выручка остаётся у владельца, без комиссий платформ", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "< 50 мс", "title": "Задержка вебинаров", "desc": "Собственный WebRTC-сервер SFU без внешних облаков", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "6.7 мес.", "title": "Окупаемость On-Premise", "desc": "Полная независимость от зарубежных блокировок и SaaS", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Добро пожаловать на презентацию SkillUp — автономной EdTech платформы полного цикла. "
        "В центре системы — собственное ядро, объединяющее LMS, потоковый WebRTC и аналитику без единой внешней зависимости."
    )
    return slide

def build_slide_02(prs: Presentation) -> Any:
    """Слайд 02: Проблематика EdTech и разрывы SaaS."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 01 · БОЛИ И ВЫЗОВЫ", "Традиционный SaaS съедает маржу и блокирует суверенитет", 2)

    # Статус-чипы тревоги
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.40, 0.34, "!!s01_chip_stat", "РИСК", "БЛОКИРОВКИ ВКС", ct.CLR_NEON_PINK)
    cs.create_telemetry_chip(slide, 3.05, 1.35, 2.40, 0.34, "!!s01_chip_arch", "ПОТЕРИ", "ДО 35% ВЫРУЧКИ", ct.CLR_NEON_AMBER)
    cs.create_telemetry_chip(slide, 5.55, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ШТРАФЫ", "ДО 18 МЛН ₽ 152-ФЗ", ct.CLR_NEON_PINK)

    # Центральный хаб сжался и стал предупреждающим (SaaS-платформа)
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.25, radius=1.65,
        tag="!!hub_core", title="SaaS-Агрегаторы",
        subtitle="GetCourse / Teachable / Zoom",
        color=ct.CLR_NEON_PINK, icon_char="⚠"
    )

    # Смещенные узлы с предупреждениями
    cs.create_orbit_node(slide, 2.20, 2.45, 0.68, "!!node_peer", "Онлайн-школа", "Комиссии 25–35%", "🏢", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 10.45, 2.45, 0.68, "!!node_user", "Студент", "Сбои зарубежных CDN", "👤", ct.CLR_NEON_PINK, "right")
    cs.create_orbit_node(slide, 2.20, 4.25, 0.68, "!!node_lms", "База учеников", "Утечки и риски 152-ФЗ", "🔒", ct.CLR_NEON_PINK, "left")
    cs.create_orbit_node(slide, 10.45, 4.25, 0.68, "!!node_webrtc", "Зарубежный ВКС", "Риск отключения аккаунта", "❌", ct.CLR_NEON_PINK, "right")

    # Прерывистые разрывные линии
    cs.create_connector_line(slide, 2.88, 2.79, 5.84, 3.25, "!!link_hub_peer", ct.CLR_NEON_PINK, stroke_pt=1.5)
    cs.create_connector_line(slide, 7.49, 3.25, 10.45, 2.79, "!!link_hub_user", ct.CLR_NEON_PINK, stroke_pt=1.5)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "−35%", "title": "Потери маржи на SaaS", "desc": "Комиссии агрегаторов, эквайринг и плата за каждого ученика", "color": ct.CLR_NEON_PINK, "tag": "!!kpi_card_1"},
        {"val": "152-ФЗ", "title": "Угроза блокировки БД", "desc": "Хранение ПДн на зарубежных серверах грозит штрафами и баном", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_2"},
        {"val": "0 Дней", "title": "Гарантии работы ВКС", "desc": "Зарубежные сервисы видеоконференций могут отключить аккаунт в любой день", "color": ct.CLR_NEON_PINK, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключевой вызов EdTech-рынка: традиционные SaaS-сервисы забирают до 35% чистой прибыли, "
        "хранят персональные данные вне РФ и не дают контроля над трансляциями."
    )
    return slide

def build_slide_03(prs: Presentation) -> Any:
    """Слайд 03: 4-Уровневая изолированная On-Premise архитектура."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 02 · СИСТЕМНАЯ АРХИТЕКТУРА", "Изолированная 4-уровневая архитектура On-Premise", 3)

    # Верхние статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.40, 0.34, "!!s01_chip_stat", "УРОВНЕЙ", "4 ИЗОЛИРОВАННЫХ", ct.CLR_NEON_INDIGO)
    cs.create_telemetry_chip(slide, 3.05, 1.35, 2.50, 0.34, "!!s01_chip_arch", "ШИФРОВАНИЕ", "TLS 1.3 + WSS", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.65, 1.35, 2.20, 0.34, "!!s01_chip_sub", "СИГНАЛИНГ", "WORKERMAN WS", ct.CLR_NEON_AMBER)

    # Центральный хаб: Уровень 3 (Бэкенд-ядро)
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Уровень 3: Ядро API & WS",
        subtitle="PHP 8.2 + Laravel 11 + Workerman",
        color=ct.CLR_NEON_INDIGO, icon_char="⚙"
    )

    # Уровень 1 (Клиент), Уровень 2 (Прокси), Уровень 4 (Данные)
    cs.create_orbit_node(slide, 1.80, 3.35, 0.70, "!!node_user", "Уровень 1: Клиент", "PWA Web, iOS, Android", "💻", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 4.10, 3.35, 0.70, "!!node_peer", "Уровень 2: Шлюз", "Nginx WSS + SSL + Балансировщик", "🛡", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 9.30, 2.45, 0.70, "!!node_lms", "Уровень 4: БД", "PostgreSQL 16 (ПДн 152-ФЗ)", "🗄", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 9.30, 4.25, 0.70, "!!node_webrtc", "Уровень 4: Кэш", "Redis 7.2 In-Memory Pub/Sub", "⚡", ct.CLR_NEON_CYAN, "right")

    # Магистральные линии передачи данных
    cs.create_connector_line(slide, 2.50, 3.35, 4.10, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN, stroke_pt=2.0)
    cs.create_connector_line(slide, 4.80, 3.35, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER, stroke_pt=2.0)
    cs.create_connector_line(slide, 7.59, 3.35, 9.30, 2.80, "!!link_hub_lms", ct.CLR_NEON_GREEN, stroke_pt=1.5)
    cs.create_connector_line(slide, 7.59, 3.35, 9.30, 4.25, "!!link_hub_rtc", ct.CLR_NEON_CYAN, stroke_pt=1.5)

    # Бегущие пакеты сквозь шлюзы
    cs.create_packet_dots(slide, 2.50, 3.35, 4.10, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 4.80, 3.35, 5.74, 3.35, "!!pkt_p2", 2, ct.CLR_NEON_AMBER)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "4 Уровня", "title": "Полная изоляция контуров", "desc": "База данных закрыта от внешнего мира, доступ только через API", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "100%", "title": "On-Premise суверенитет", "desc": "Развёртывание на собственных серверах в РФ под Docker Compose", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "< 45 мс", "title": "Шина реального времени", "desc": "Сверхбыстрый WebSocket Workerman для чата, тестов и сигналинга", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ответ SkillUp — 4-уровневая архитектура с абсолютной изоляцией. "
        "Клиенты общаются только через защищенный обратный прокси Nginx, ядро работает на PHP 8.2 Workerman, а база изолирована в локальной сети."
    )
    return slide

def build_slide_04(prs: Presentation) -> Any:
    """Слайд 04: In-Memory шина Redis 7.2 и база PostgreSQL 16."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 02 · ПРОИЗВОДИТЕЛЬНОСТЬ ДАННЫХ", "In-Memory шина Redis 7.2 и шардирование PostgreSQL 16", 4)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "ОПЕРАЦИЙ", "100K+ OP/SEC", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ОТКЛИК КЭША", "< 1.2 MS", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ТРАНЗАКЦИИ", "ACID STRICT", ct.CLR_NEON_INDIGO)

    # Центральный хаб: Redis In-Memory Bus
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Redis 7.2 In-Memory Bus",
        subtitle="Сверхбыстрый Pub/Sub, сессии и стейты",
        color=ct.CLR_NEON_CYAN, icon_char="⚡"
    )

    # Узлы обмена данными
    cs.create_orbit_node(slide, 2.20, 2.45, 0.70, "!!node_peer", "WebSocket WS", "Стейт вебинаров и чата", "💬", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 2.20, 4.25, 0.70, "!!node_user", "Авторизация", "JWT + 10-мин pending", "🔑", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 10.30, 2.45, 0.70, "!!node_lms", "PostgreSQL 16", "Реляционная модель, ACID", "🗄", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 10.30, 4.25, 0.70, "!!node_webrtc", "Очереди задач", "Laravel Queue Workers", "📦", ct.CLR_NEON_VIOLET, "right")

    # Связи
    cs.create_connector_line(slide, 2.90, 2.80, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 2.90, 4.25, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.80, "!!link_hub_lms", ct.CLR_NEON_GREEN)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.25, "!!link_hub_rtc", ct.CLR_NEON_VIOLET)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "< 1.2 мс", "title": "Время отдачи из кэша", "desc": "Кэширование структуры курсов, прав доступа и метаданных", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "100k op/s", "title": "Пропускная способность", "desc": "Обработка кликов и сообщений в реальном времени", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "0 Потерь", "title": "Надёжность персистентности", "desc": "Сброс журналов на диск с защитой от сбоев питания", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключ к высокой скорости платформы — разделение холодного и горячего контуров. "
        "Redis держит активные сессии и комнаты вебинаров в оперативной памяти с откликом 1 миллисекунда."
    )
    return slide

def build_slide_05(prs: Presentation) -> Any:
    """Слайд 05: Воронка студента: граф онбординга от клика до сертификата."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 03 · ПРОДУКТОВЫЙ ПУТЬ", "Бесшовная воронка: от первого клика до сертификата", 5)

    # Статус-чипы воронки
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "ЭТАПОВ ВОРОНКИ", "5 БЕСШОВНЫХ", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "КОНВЕРСИЯ ВХОДА", "88.4%", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ГЕЙМИФИКАЦИЯ", "XP + КВИЗЫ", ct.CLR_NEON_AMBER)

    # Цепочка 5 шагов воронки (граф)
    steps = [
        {"x": 1.20, "y": 3.35, "tag": "!!node_user", "title": "1. Старт", "sub": "1 клик Telegram/Email", "icon": "🚀", "color": ct.CLR_NEON_CYAN},
        {"x": 3.80, "y": 3.35, "tag": "!!node_peer", "title": "2. Каталог", "sub": "Выбор курса & демо", "icon": "📚", "color": ct.CLR_NEON_INDIGO},
        {"x": 6.666, "y": 3.35, "tag": "!!hub_core", "title": "3. Видеоплеер", "sub": "Адаптивный HLS 1080p", "icon": "▶", "color": ct.CLR_NEON_AMBER},
        {"x": 9.40, "y": 3.35, "tag": "!!node_lms", "title": "4. Интерактив", "sub": "Квизы, XP, ДЗ", "icon": "⭐", "color": ct.CLR_NEON_VIOLET},
        {"x": 11.90, "y": 3.35, "tag": "!!node_webrtc", "title": "5. Сертификат", "sub": "QR-верификация", "icon": "🎓", "color": ct.CLR_NEON_GREEN},
    ]

    for i in range(len(steps) - 1):
        cs.create_connector_line(
            slide,
            steps[i]["x"] + 0.35, steps[i]["y"],
            steps[i+1]["x"] - 0.35, steps[i+1]["y"],
            f"!!link_step_{i+1}", ct.CLR_NEON_CYAN, stroke_pt=2.0
        )
        cs.create_packet_dots(
            slide,
            steps[i]["x"] + 0.35, steps[i]["y"],
            steps[i+1]["x"] - 0.35, steps[i+1]["y"],
            f"!!pkt_step_{i+1}", 2, steps[i+1]["color"]
        )

    for st in steps:
        if st["tag"] == "!!hub_core":
            cs.create_glow_hub(slide, st["x"], st["y"], 1.55, st["tag"], st["title"], st["sub"], st["color"], icon_char=st["icon"])
        else:
            cs.create_orbit_node(slide, st["x"] - 0.35, st["y"] - 0.35, 0.70, st["tag"], st["title"], st["sub"], st["icon"], st["color"], "right" if st["x"] > 6.666 else "left")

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
    return slide

def build_slide_06(prs: Presentation) -> Any:
    """Слайд 06: Личный кабинет студента: видеоплеер HLS и геймификация XP."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 03 · ИНТЕРФЕЙС И ОПЫТ", "Личный кабинет: плеер HLS, XP-система и трекинг", 6)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "ПЛЕЕР", "ADAPTIVE HLS", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ГЕЙМИФИКАЦИЯ", "XP + УРОВНИ", ct.CLR_NEON_AMBER)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ОФЛАЙН", "PWA SERVICE WORKER", ct.CLR_NEON_GREEN)

    # Центральный зум в хаб личного кабинета
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=2.25,
        tag="!!hub_core", title="Интерфейс кабинета",
        subtitle="Видео HLS + Чат + Квиз + Прогресс",
        color=ct.CLR_NEON_INDIGO, icon_char="📱"
    )

    # Узлы фич кабинета
    cs.create_orbit_node(slide, 2.20, 2.50, 0.68, "!!node_user", "Плеер HLS", "Автосохранение секунды", "▶", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 2.20, 4.20, 0.68, "!!node_peer", "Шкала опыта (XP)", "Анимация начисления", "⚡", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 10.40, 2.50, 0.68, "!!node_lms", "Интерактивный квиз", "Мгновенная проверка", "✓", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 10.40, 4.20, 0.68, "!!node_webrtc", "Заметки и файлы", "Синхронизация в облаке", "📝", ct.CLR_NEON_VIOLET, "right")

    # Соединители
    cs.create_connector_line(slide, 2.88, 2.84, 5.54, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 2.88, 4.20, 5.54, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.79, 3.35, 10.40, 2.84, "!!link_hub_lms", ct.CLR_NEON_GREEN)
    cs.create_connector_line(slide, 7.79, 3.35, 10.40, 4.20, "!!link_hub_rtc", ct.CLR_NEON_VIOLET)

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
    return slide

def build_slide_07(prs: Presentation) -> Any:
    """Слайд 07: Медиаконвейер FFmpeg нарезки и локального Whisper AI."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 03 · МЕДИАТЕХНОЛОГИИ", "Автономный конвейер транскодинга FFmpeg и AI-субтитров", 7)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "ТРАНСКОДИНГ", "FFMPEG HLS VOD", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "AI МОДЕЛЬ", "WHISPER ON-PREMISE", ct.CLR_NEON_VIOLET)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "СТОИМОСТЬ AI", "0 ₽ ЗА МИНУТУ", ct.CLR_NEON_GREEN)

    # Центральный хаб: Конвейер обработки медиа
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Media Processing Hub",
        subtitle="FFmpeg 6.1 + Whisper AI Local",
        color=ct.CLR_NEON_VIOLET, icon_char="🎞"
    )

    # 4 Шага конвейера
    cs.create_orbit_node(slide, 2.20, 2.45, 0.70, "!!node_peer", "1. Загрузка MP4", "Оригинал 4K/1080p", "📤", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 2.20, 4.25, 0.70, "!!node_user", "2. Авто-нарезка", "1080p, 720p, 480p HLS", "⚙", ct.CLR_NEON_INDIGO, "left")
    cs.create_orbit_node(slide, 10.30, 2.45, 0.70, "!!node_lms", "3. Whisper AI", "Локальная транскрипция", "🤖", ct.CLR_NEON_VIOLET, "right")
    cs.create_orbit_node(slide, 10.30, 4.25, 0.70, "!!node_webrtc", "4. Защита HLS", "AES-128 шифрование", "🔒", ct.CLR_NEON_GREEN, "right")

    # Линии конвейера с бегущими точками
    cs.create_connector_line(slide, 2.90, 2.80, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 2.90, 4.25, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_INDIGO)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.80, "!!link_hub_lms", ct.CLR_NEON_VIOLET)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.25, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    cs.create_packet_dots(slide, 2.90, 2.80, 5.74, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 2.80, "!!pkt_p2", 2, ct.CLR_NEON_VIOLET)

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
    return slide

def build_slide_08(prs: Presentation) -> Any:
    """
    Слайд 08: WebRTC-вебинары без внешних сервисов.
    ТОЧНОЕ ВОСПРОИЗВЕДЕНИЕ РЕФЕРЕНСНЫХ СКРИНШОТОВ ПОЛЬЗОВАТЕЛЯ!
    """
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 03 · БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "Встроенные WebRTC-вебинары без внешних сервисов", 8)

    # 1. Верхние статус-чипы ровно как на скриншоте:
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.25, 0.34, "!!s01_chip_stat", "● WebRTC SFU RELAY ACTIVE", "", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.90, 1.35, 2.15, 0.34, "!!s01_chip_arch", "КОДЕК", "VP8 1080p - Opus 48kHz", ct.CLR_TEXT_MUTED)
    cs.create_telemetry_chip(slide, 8.40, 1.35, 1.45, 0.34, "!!s08_chip_rtt", "ЗАДЕРЖКА (RTT)", "29 ms", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 9.95, 1.35, 1.55, 0.34, "!!s08_chip_bit", "БИТРЕЙТ ПОТОКА", "2.71 Mbps", ct.CLR_NEON_AMBER)
    # Переключатели SFU Switch / P2P Mesh
    cs.create_telemetry_chip(slide, 11.60, 1.35, 1.15, 0.34, "!!s08_chip_sfu", "SFU Switch", "", ct.CLR_CARD_BORDER)
    cs.create_telemetry_chip(slide, 12.80, 1.35, 1.05, 0.34, "!!s08_chip_p2p", "P2P Mesh", "", ct.CLR_NEON_CYAN)

    # 2. Центральный узел: Workman Hub :5002 (Сигналинг & SFU Relay)
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Workman Hub :5002",
        subtitle="Сигналинг & SFU Relay",
        color=ct.CLR_NEON_AMBER, icon_char="≡"
    )

    # Под-плашка STUN/TURN ровно под центральным хабом
    stun_chip = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(6.00), Inches(4.30), Inches(1.35), Inches(0.26)
    )
    stun_chip.name = "!!s08_stun_chip"
    stun_chip.fill.solid()
    stun_chip.fill.fore_color.rgb = RGBColor(0x1B, 0x14, 0x12)
    stun_chip.line.color.rgb = ct.CLR_NEON_AMBER
    stun_chip.line.width = Pt(0.75)
    tf_st = stun_chip.text_frame
    tf_st.word_wrap = False
    tf_st.vertical_anchor = MSO_ANCHOR.MIDDLE
    p_st = tf_st.paragraphs[0]
    p_st.alignment = PP_ALIGN.CENTER
    r_st = p_st.add_run()
    r_st.text = "РФ STUN + TURN Relay"
    r_st.font.name = ct.FONT_TITLE
    r_st.font.size = Pt(8.0)
    r_st.font.color.rgb = ct.CLR_NEON_AMBER

    # 3. Левый узел: Преподаватель (Host Камера + Экран, 1080p 60fps · VP8)
    cs.create_orbit_node(
        slide, x=3.10, y=3.25, size=0.72,
        tag="!!node_peer", title="Преподаватель ●",
        desc="Host (Камера + Экран) | 1080p 60fps · VP8",
        icon_char="📹", color=ct.CLR_NEON_INDIGO, align_text="left"
    )

    # 4. Правые орбитальные узлы студентов A, B, C, D, E (как на скриншоте!)
    cs.create_orbit_node(slide, 9.80, 2.05, 0.58, "!!node_s_a", "Студент A", "Зритель · 1080p", "👤", ct.CLR_NEON_INDIGO, "right")
    cs.create_orbit_node(slide, 10.30, 3.25, 0.65, "!!node_user", "Студент B (Слово)", "Двусторонний эфир", "🎤", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 9.80, 4.45, 0.58, "!!node_s_c", "Студент C", "Зритель · 720p", "👤", ct.CLR_NEON_INDIGO, "right")
    cs.create_orbit_node(slide, 8.20, 5.05, 0.52, "!!node_s_d", "Студент D", "PWA Мобильный", "📱", ct.CLR_NEON_INDIGO, "right")
    cs.create_orbit_node(slide, 5.10, 5.05, 0.52, "!!node_s_e", "Студент E", "Чат / Опрос / XP", "💬", ct.CLR_NEON_PINK, "left")

    # 5. Соединительные кривые и бегущие пакеты потоков данных
    cs.create_connector_line(slide, 3.82, 3.61, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN, stroke_pt=2.0)
    cs.create_connector_line(slide, 7.59, 3.35, 9.80, 2.34, "!!link_s_a", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 3.57, "!!link_hub_user", ct.CLR_NEON_GREEN, stroke_pt=2.2)
    cs.create_connector_line(slide, 7.59, 3.35, 9.80, 4.74, "!!link_s_c", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.59, 3.35, 8.20, 5.31, "!!link_s_d", ct.CLR_NEON_INDIGO)
    cs.create_connector_line(slide, 6.666, 4.27, 5.62, 5.31, "!!link_s_e", ct.CLR_NEON_PINK)

    # Бегущие светящиеся точки пакетов по траекториям (как на скриншоте!)
    cs.create_packet_dots(slide, 3.82, 3.61, 5.74, 3.35, "!!pkt_stream_in", 4, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 7.59, 3.35, 9.80, 2.34, "!!pkt_stream_a", 3, ct.CLR_NEON_AMBER)
    cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 3.57, "!!pkt_stream_b", 4, ct.CLR_NEON_GREEN)
    cs.create_packet_dots(slide, 7.59, 3.35, 9.80, 4.74, "!!pkt_stream_c", 3, ct.CLR_NEON_AMBER)

    # Подстрочный комментарий топологии
    tb_subnote = slide.shapes.add_textbox(Inches(0.90), Inches(5.40), Inches(3.90), Inches(0.26))
    tb_subnote.name = "!!s08_subnote_label"
    tf_sn = tb_subnote.text_frame
    p_sn = tf_sn.paragraphs[0]
    p_sn.alignment = PP_ALIGN.LEFT
    r_sn = p_sn.add_run()
    r_sn.text = "★ Топология: P2P (<10 чел) + SFU Relay Workman WS (до 500+ чел)"
    r_sn.font.name = ct.FONT_TITLE
    r_sn.font.size = Pt(8.5)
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
    ], y=5.75, h=1.35)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключевая жемчужина платформы: встроенные WebRTC-вебинары. "
        "Показываем гибридную топологию P2P и SFU Relay на Workman WS. Задержка всего 29 мс, ноль затрат на Zoom и полная защита от санкционных отключений."
    )
    return slide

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
