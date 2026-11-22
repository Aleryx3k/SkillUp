"""
cinema_v2_scenes_p2.py
======================
Генератор Сцен 09–16 для SkillUp Cinema v2 (PPTX Only).

Каждая сцена построена на 100% нативных векторных фигурах в эталонном
стиле созвездия узлов Слайда 08 WebRTC:
- Слайд 09: Топология ИБ: 152-ФЗ, OWASP, AES-128 и 2FA
- Слайд 10: Созвездие стека технологий (PHP 8.2, PGSQL, Redis, Docker)
- Слайд 11: Кластер инженерной команды полного цикла
- Слайд 12: Стресс-тест 500 онлайн: задержка < 45 мс при 85 МБ RAM
- Слайд 13: Граф юнит-экономики: себестоимость 45 ₽/мес на студента
- Слайд 14: Финплан и TCO: точка безубыточности 6,7 месяцев
- Слайд 15: Инвестиционное предложение: 3 пакета сотрудничества
- Слайд 16: Финал и контакты: якорный узел, QR-код живого демо
"""

from __future__ import annotations
from typing import Any, Dict, Optional
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph

def build_slide_09(prs: Presentation) -> Any:
    """Слайд 09: Топология ИБ: 152-ФЗ, OWASP, AES-128 и 2FA."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · БЕЗОПАСНОСТЬ И КОМПЛАЕНС", "Комплексная защита данных: 152-ФЗ, OWASP и шифрование HLS", 9)

    # Верхние статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "КОМПЛАЕНС", "152-ФЗ ЛОКАЛИЗАЦИЯ", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ШИФРОВАНИЕ", "AES-128 + TTL 300C", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "АВТОРИЗАЦИЯ", "2FA TOTP RFC 6238", ct.CLR_NEON_AMBER)

    # Центральный хаб: 152-ФЗ Security Core
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="152-ФЗ Security Core",
        subtitle="Изолированный контур защиты ПДн",
        color=ct.CLR_NEON_GREEN, icon_char="🛡"
    )

    # 4 Узла периметра безопасности
    cs.create_orbit_node(slide, 2.20, 2.45, 0.70, "!!node_peer", "Локализация в РФ", "БД и медиа внутри страны", "🇷🇺", ct.CLR_NEON_GREEN, "left")
    cs.create_orbit_node(slide, 2.20, 4.25, 0.70, "!!node_user", "OWASP WAF", "AtomicThrottle, SQLi/SSRF", "🛑", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 10.30, 2.45, 0.70, "!!node_lms", "AES-128 HLS", "TTL 300с + Водяной знак", "🔒", ct.CLR_NEON_CYAN, "right")
    cs.create_orbit_node(slide, 10.30, 4.25, 0.70, "!!node_webrtc", "2FA TOTP", "AES-256 секреты в БД", "📱", ct.CLR_NEON_VIOLET, "right")

    # Связи контура безопасности
    cs.create_connector_line(slide, 2.90, 2.80, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_GREEN)
    cs.create_connector_line(slide, 2.90, 4.25, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.80, "!!link_hub_lms", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.25, "!!link_hub_rtc", ct.CLR_NEON_VIOLET)

    cs.create_packet_dots(slide, 2.90, 2.80, 5.74, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_GREEN)
    cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 2.80, "!!pkt_p2", 2, ct.CLR_NEON_CYAN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "100%", "title": "Локализация данных в РФ", "desc": "База данных, сессии и видео хранятся исключительно на серверах в России", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "300 сек.", "title": "TTL ключа шифрования HLS", "desc": "Динамические 16-байтные ключи делают невозможным скачивание курса", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "RFC 6238", "title": "Двухфакторная защита 2FA", "desc": "Секреты шифруются через AES-256-CBC с защитой от брутфорса", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Архитектура безопасности SkillUp гарантирует полное соответствие 152-ФЗ. "
        "Видео защищено AES-128 шифрованием, а база закрыта многоуровневым WAF и двухфакторной аутентификацией."
    )
    return slide

def build_slide_10(prs: Presentation) -> Any:
    """Слайд 10: Созвездие стека технологий (PHP 8.2, PGSQL, Redis, Docker)."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · ТЕХНОЛОГИЧЕСКИЙ СТЕК", "Современный стек: PHP 8.2, PostgreSQL 16, Redis, Docker", 10)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "БЭКЕНД", "PHP 8.2 + LARAVEL 11", ct.CLR_NEON_INDIGO)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ДЕПЛОЙ", "DOCKER COMPOSE", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 10.45, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ЛИЦЕНЗИИ", "0 ₽ ВНЕШНИХ ВЫПЛАТ", ct.CLR_NEON_GREEN)

    # Центральный хаб: SkillUp Core Monolith
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="SkillUp Core Engine",
        subtitle="Монолит высокой доступности",
        color=ct.CLR_NEON_INDIGO, icon_char="💎"
    )

    # 6 Узлов созвездия стека вокруг ядра
    tech_nodes = [
        {"x": 2.20, "y": 2.25, "tag": "!!node_peer", "title": "PHP 8.2 / Laravel 11", "desc": "OPcache, JIT, типизация", "icon": "🐘", "color": ct.CLR_NEON_INDIGO, "align": "left"},
        {"x": 2.20, "y": 4.45, "tag": "!!node_user", "title": "PostgreSQL 16", "desc": "ACID, индексы, JSONB", "icon": "🗄", "color": ct.CLR_NEON_CYAN, "align": "left"},
        {"x": 6.666, "y": 1.45, "tag": "!!node_lms", "title": "Docker & Nginx WSS", "desc": "Изолированные контейнеры", "icon": "🐳", "color": ct.CLR_NEON_CYAN, "align": "right"},
        {"x": 10.30, "y": 2.25, "tag": "!!node_webrtc", "title": "Redis 7.2 In-Memory", "desc": "Кэш сессий и Pub/Sub", "icon": "⚡", "color": ct.CLR_NEON_AMBER, "align": "right"},
        {"x": 10.30, "y": 4.45, "tag": "!!node_t5", "title": "FFmpeg & Whisper AI", "desc": "Транскодинг и субтитры", "icon": "🎞", "color": ct.CLR_NEON_VIOLET, "align": "right"},
    ]

    for node in tech_nodes:
        cs.create_orbit_node(slide, node["x"], node["y"], 0.68, node["tag"], node["title"], node["desc"], node["icon"], node["color"], node["align"])
        cs.create_connector_line(slide, node["x"] + 0.34, node["y"] + 0.34, 6.666, 3.35, f"{node['tag']}_link", node["color"])
        cs.create_packet_dots(slide, node["x"] + 0.34, node["y"] + 0.34, 6.666, 3.35, f"{node['tag']}_pkt", 2, node["color"])

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "100%", "title": "Open-Source стек", "desc": "Никаких скрытых роялти и платных библиотек с закрытым кодом", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "Docker", "title": "Развёртывание в 1 команду", "desc": "Готовый docker-compose.yml поднимает все сервисы за 3 минуты", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "1 Команда", "title": "Лёгкость сопровождения", "desc": "Стандартный промышленный стек, легко поддерживаемый обычными разработчиками", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Стек платформы выбран с прицелом на надёжность и независимость. "
        "PHP 8.2 с JIT-компиляцией, PostgreSQL 16, Redis 7.2 и Docker дают максимальную производительность без необходимости покупки сторонних лицензий."
    )
    return slide

def build_slide_11(prs: Presentation) -> Any:
    """Слайд 11: Кластер инженерной команды полного цикла."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · КОМАНДА И ЭКСПЕРТИЗА", "Сбалансированная инженерная команда полного цикла", 11)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "СОСТАВ", "4 ИНЖЕНЕРНЫХ РОЛИ", ct.CLR_NEON_INDIGO)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ПРОЦЕСС", "CI/CD АВТОМАТИЗАЦИЯ", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ТЕСТИРОВАНИЕ", "PHPSTAN LEVEL 5", ct.CLR_NEON_GREEN)

    # Центральный хаб: Engineering Core
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.75,
        tag="!!hub_core", title="Команда SkillUp",
        subtitle="Экспертиза разработки EdTech",
        color=ct.CLR_NEON_INDIGO, icon_char="👥"
    )

    # 4 Инженерные роли
    roles = [
        {"x": 2.20, "y": 2.45, "tag": "!!node_peer", "title": "DevOps Инженер", "desc": "Docker, CI/CD, Nginx WSS", "icon": "🛠", "color": ct.CLR_NEON_CYAN, "align": "left"},
        {"x": 2.20, "y": 4.25, "tag": "!!node_user", "title": "Backend Архитектор", "desc": "Laravel 11, Workerman WS", "icon": "⚙", "color": ct.CLR_NEON_INDIGO, "align": "left"},
        {"x": 10.30, "y": 2.45, "tag": "!!node_lms", "title": "Frontend / UX Лид", "desc": "PWA, Tailwind, 60 FPS", "icon": "🎨", "color": ct.CLR_NEON_AMBER, "align": "right"},
        {"x": 10.30, "y": 4.25, "tag": "!!node_webrtc", "title": "QA Инженер", "desc": "Стресс-тесты, 0 багов P0", "icon": "🧪", "color": ct.CLR_NEON_GREEN, "align": "right"},
    ]

    for r in roles:
        cs.create_orbit_node(slide, r["x"], r["y"], 0.70, r["tag"], r["title"], r["desc"], r["icon"], r["color"], r["align"])
        cs.create_connector_line(slide, r["x"] + 0.35, r["y"] + 0.35, 6.666, 3.35, f"{r['tag']}_link", r["color"])
        cs.create_packet_dots(slide, r["x"] + 0.35, r["y"] + 0.35, 6.666, 3.35, f"{r['tag']}_pkt", 2, r["color"])

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "4 Роли", "title": "Полный стек разработки", "desc": "От проектирования серверной шины до юзабилити-тестирования", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_1"},
        {"val": "48 Тестов", "title": "Автоматическое покрытие", "desc": "Интеграционные и сквозные тесты гарантируют стабильность релизов", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "Level 5", "title": "Статический анализ PHPStan", "desc": "Строгий контроль типов и отсутствие скрытых ошибок времени выполнения", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] За продуктом стоит опытная инженерная команда полного цикла: "
        "архитектура, безопасность, высоконагруженный бэкенд и интуитивный пользовательский интерфейс."
    )
    return slide

def build_slide_12(prs: Presentation) -> Any:
    """Слайд 12: Стресс-тест 500 онлайн: задержка < 45 мс при 85 МБ RAM."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 04 · НАДЕЖНОСТЬ И ТЕСТИРОВАНИЕ", "Стресс-тест 500 онлайн: отклик < 45 мс при 85 МБ RAM", 12)

    # Статус-чипы стресс-теста
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "НАГРУЗКА", "500 ОНЛАЙН WS", ct.CLR_NEON_AMBER)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ОЗУ СЕРВЕРА", "ВСЕГО 85 МБ RAM", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ОШИБОК P0/P1", "0 КРИТИЧЕСКИХ", ct.CLR_NEON_CYAN)

    # Центральный хаб: Стресс-узел Workman WS
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Workman Stress Node",
        subtitle="500 активных WebSocket клиентов",
        color=ct.CLR_NEON_AMBER, icon_char="⚡"
    )

    # Узлы нагрузки
    cs.create_orbit_node(slide, 2.20, 2.45, 0.70, "!!node_peer", "JMeter Генератор", "Стресс-нагрузка 100 req/s", "📈", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 2.20, 4.25, 0.70, "!!node_user", "Пул соединений", "500 WS-потоков", "👥", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 10.30, 2.45, 0.70, "!!node_lms", "RAM Мониторинг", "85 МБ стабильного ОЗУ", "📊", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 10.30, 4.25, 0.70, "!!node_webrtc", "Задержка шины", "Медиана 28 мс (P99 < 45)", "⏱", ct.CLR_NEON_CYAN, "right")

    # Связи с бегущими точками
    cs.create_connector_line(slide, 2.90, 2.80, 5.74, 3.35, "!!link_hub_peer", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 2.90, 4.25, 5.74, 3.35, "!!link_hub_user", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 2.80, "!!link_hub_lms", ct.CLR_NEON_GREEN)
    cs.create_connector_line(slide, 7.59, 3.35, 10.30, 4.25, "!!link_hub_rtc", ct.CLR_NEON_CYAN)

    cs.create_packet_dots(slide, 2.90, 2.80, 5.74, 3.35, "!!pkt_p1", 3, ct.CLR_NEON_AMBER)
    cs.create_packet_dots(slide, 7.59, 3.35, 10.30, 2.80, "!!pkt_p2", 3, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "500 Онлайн", "title": "Стресс-тестирование пройдено", "desc": "Одновременные участники вебинара, чат и интерактивные опросы", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_1"},
        {"val": "85 МБ RAM", "title": "Ультранизкое потребление", "desc": "Событийный цикл Workman потребляет минимум серверных ресурсов", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_2"},
        {"val": "< 45 мс", "title": "Время доставки сообщений", "desc": "Мгновенная реакция чата и реакций даже при пиковой нагрузке", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Результаты стресс-теста: 500 одновременных участников вебинара создают нагрузку всего 85 МБ оперативной памяти сервера. "
        "Задержка сигналинга остаётся ниже 45 миллисекунд."
    )
    return slide

def build_slide_13(prs: Presentation) -> Any:
    """Слайд 13: Граф юнит-экономики: себестоимость 45 ₽/мес на студента."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · БИЗНЕС-МОДЕЛЬ", "Юнит-экономика: себестоимость 45 ₽/мес на студента", 13)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "МАРЖИНАЛЬНОСТЬ", "75–82% ЧИСТЫМИ", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "СЕБЕСТОИМОСТЬ", "45 ₽ / МЕСЯЦ", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "МЕТРИКА LTV/CAC", "4.8X РОСТ", ct.CLR_NEON_AMBER)

    # Центральный хаб: Profit Engine (Зеленый / Изумрудный)
    halo, core = cs.create_glow_hub(
        slide, cx=4.60, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Чистая маржа 82%",
        subtitle="Вся прибыль остаётся у владельца",
        color=ct.CLR_NEON_GREEN, icon_char="💰"
    )

    # Граф финансовых потоков
    cs.create_orbit_node(slide, 1.60, 2.45, 0.70, "!!node_user", "Чек курса", "5 000 ₽ со студента", "💳", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 1.60, 4.25, 0.70, "!!node_peer", "Хостинг РФ", "Всего 45 ₽/мес затрат", "🖥", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 8.80, 2.45, 0.70, "!!node_lms", "SaaS потери", "Минус 35% в GetCourse", "❌", ct.CLR_NEON_PINK, "right")
    cs.create_orbit_node(slide, 8.80, 4.25, 0.70, "!!node_webrtc", "Выгода SkillUp", "+625 000 ₽ / год", "📈", ct.CLR_NEON_GREEN, "right")

    # Связи финпотоков
    cs.create_connector_line(slide, 2.30, 2.80, 3.68, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 2.30, 4.25, 3.68, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 5.52, 3.35, 8.80, 2.80, "!!link_hub_lms", ct.CLR_NEON_PINK)
    cs.create_connector_line(slide, 5.52, 3.35, 8.80, 4.25, "!!link_hub_rtc", ct.CLR_NEON_GREEN)

    cs.create_packet_dots(slide, 2.30, 2.80, 3.68, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 5.52, 3.35, 8.80, 4.25, "!!pkt_p2", 3, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "75–82%", "title": "Рекордная рентабельность", "desc": "Отсутствие комиссии агрегаторов сохраняет до трети выручки школы", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "45 ₽ / чел", "title": "Инфраструктурные затраты", "desc": "Аренда российского VDS-сервера дешёвая и легко масштабируется", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "4.8x", "title": "Отношение LTV к CAC", "desc": "Здоровая экономика онлайн-школы с высокой окупаемостью рекламы", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Юнит-экономика нагляднее всего: стоимость обслуживания одного активного ученика составляет всего 45 рублей в месяц. "
        "Владелец курса забирает до 82% чистой маржи."
    )
    return slide

def build_slide_14(prs: Presentation) -> Any:
    """Слайд 14: Финплан и TCO: точка безубыточности 6,7 месяцев."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ФИНАНСОВЫЙ ПЛАН", "Экономия до 82% TCO и окупаемость за 6,7 месяцев", 14)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "БЕЗУБЫТОЧНОСТЬ", "6.7 МЕСЯЦЕВ", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ЭКОНОМИЯ TCO", "−82% ЗА 3 ГОДА", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ROI ИНВЕСТИЦИЙ", "+257% НА ГОРИЗОНТЕ", ct.CLR_NEON_AMBER)

    # Центральный хаб: Точка окупаемости (Break-even Beacon)
    halo, core = cs.create_glow_hub(
        slide, cx=7.40, cy=3.35, radius=1.85,
        tag="!!hub_core", title="Окупаемость 6.7 мес.",
        subtitle="Точка полного возврата инвестиций",
        color=ct.CLR_NEON_GREEN, icon_char="🎯"
    )

    # Траектория окупаемости
    cs.create_orbit_node(slide, 1.80, 4.25, 0.70, "!!node_user", "Старт проекта", "Разовый CAPEX пилота", "🚩", ct.CLR_NEON_INDIGO, "left")
    cs.create_orbit_node(slide, 4.40, 3.80, 0.70, "!!node_peer", "3 Месяц", "Рост базы + экономия", "📈", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 10.40, 2.45, 0.70, "!!node_lms", "12 Месяцев", "Чистая прибыль +1.8M ₽", "💎", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 10.40, 4.25, 0.70, "!!node_webrtc", "36 Месяцев", "Экономия +4.6M ₽", "🏆", ct.CLR_NEON_AMBER, "right")

    # Линия роста окупаемости
    cs.create_connector_line(slide, 2.50, 4.25, 4.40, 3.80, "!!link_hub_peer", ct.CLR_NEON_CYAN, stroke_pt=2.2)
    cs.create_connector_line(slide, 5.10, 3.80, 6.48, 3.35, "!!link_hub_user", ct.CLR_NEON_GREEN, stroke_pt=2.5)
    cs.create_connector_line(slide, 8.32, 3.35, 10.40, 2.80, "!!link_hub_lms", ct.CLR_NEON_GREEN, stroke_pt=2.5)
    cs.create_connector_line(slide, 8.32, 3.35, 10.40, 4.25, "!!link_hub_rtc", ct.CLR_NEON_AMBER, stroke_pt=2.0)

    cs.create_packet_dots(slide, 2.50, 4.25, 6.48, 3.35, "!!pkt_p1", 3, ct.CLR_NEON_GREEN)
    cs.create_packet_dots(slide, 8.32, 3.35, 10.40, 2.80, "!!pkt_p2", 3, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "6.7 мес.", "title": "Срок возврата вложений", "desc": "Экономия на SaaS и подписках Zoom полностью окупает запуск", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "−82%", "title": "Снижение совокупной стоимости", "desc": "На 3-летнем горизонте владение On-Premise в 5 раз дешевле аренды", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "+257%", "title": "ROI внедрения платформы", "desc": "Высокая рентабельность инвестиций для средних и крупных онлайн-школ", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Финансовое сравнение: на графике точка безубыточности наступает уже на 7-й месяц. "
        "Далее онлайн-школа получает чистую экономию свыше 4,6 миллионов рублей за три года."
    )
    return slide

def build_slide_15(prs: Presentation) -> Any:
    """Слайд 15: Инвестиционное предложение: 3 пакета сотрудничества."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ИНВЕСТИЦИОННОЕ ПРЕДЛОЖЕНИЕ", "Форматы сотрудничества: Пилот, Enterprise и Seed-раунд", 15)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "СРОК ЗАПУСКА", "ОТ 14 ДНЕЙ", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ПРАВА", "100% КОД В СОБСТВЕННОСТЬ", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "РАУНД ИНВЕСТИЦИЙ", "5M ₽ ЗА 15% ДОЛИ", ct.CLR_NEON_AMBER)

    # Центральный хаб: Инвест-узел
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.00, radius=1.75,
        tag="!!hub_core", title="Инвест-Портал",
        subtitle="3 Формата партнёрства",
        color=ct.CLR_NEON_CYAN, icon_char="🤝"
    )

    # 3 Пакета сотрудничества как узлы
    cs.create_orbit_node(slide, 1.80, 3.40, 0.70, "!!node_user", "1. Готовый пилот", "350k ₽ · Запуск за 14 дней", "🚀", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 6.32, 4.60, 0.70, "!!node_peer", "2. Enterprise", "850k ₽ · Интеграции + 1 год", "🏢", ct.CLR_NEON_INDIGO, "right")
    cs.create_orbit_node(slide, 10.40, 3.40, 0.70, "!!node_lms", "3. Seed-раунд", "5M ₽ за 15% · Экспансия", "💎", ct.CLR_NEON_AMBER, "right")

    # Соединители
    cs.create_connector_line(slide, 2.50, 3.40, 5.79, 3.00, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 6.666, 3.88, 6.666, 4.60, "!!link_hub_user", ct.CLR_NEON_INDIGO)
    cs.create_connector_line(slide, 7.54, 3.00, 10.40, 3.40, "!!link_hub_lms", ct.CLR_NEON_AMBER)

    cs.create_packet_dots(slide, 2.50, 3.40, 5.79, 3.00, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 7.54, 3.00, 10.40, 3.40, "!!pkt_p2", 2, ct.CLR_NEON_AMBER)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "350 000 ₽", "title": "Пакет «Быстрый пилот»", "desc": "Развёртывание ядра на ваших серверах, брендинг и запуск первого курса", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_1"},
        {"val": "850 000 ₽", "title": "Пакет «Enterprise»", "desc": "Индивидуальные интеграции с 1C/CRM, кастомный плеер и год техподдержки", "color": ct.CLR_NEON_INDIGO, "tag": "!!kpi_card_2"},
        {"val": "5 000 000 ₽", "title": "Seed-раунд инвестиций", "desc": "Привлечение раунда на масштабирование продаж и развитие AI-инструментов", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Мы предлагаем три прозрачных сценария взаимодействия: "
        "быстрый пилот от 350 тысяч рублей, корпоративное внедрение под ключ либо инвестиционное участие в развитии продукта."
    )
    return slide

def build_slide_16(prs: Presentation) -> Any:
    """Слайд 16: Финал и контакты: якорный узел, QR-код живого демо."""
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide)
    morph.apply_continuous_morph(slide)

    ct.add_header(slide, "АКТ 05 · ФИНАЛ И КОНТАКТЫ", "Запустите суверенную платформу SkillUp уже сегодня", 16)

    # Статус-чипы
    cs.create_telemetry_chip(slide, 0.55, 1.35, 2.30, 0.34, "!!s01_chip_stat", "СТАТУС", "ГОТОВО К ВНЕДРЕНИЮ", ct.CLR_NEON_GREEN)
    cs.create_telemetry_chip(slide, 2.95, 1.35, 2.30, 0.34, "!!s01_chip_arch", "ДЕМО-СТЕНД", "ОНЛАЙН 24/7", ct.CLR_NEON_CYAN)
    cs.create_telemetry_chip(slide, 5.35, 1.35, 2.30, 0.34, "!!s01_chip_sub", "ОТВЕТ В ТЕЛЕГРАМ", "< 30 МИНУТ", ct.CLR_NEON_AMBER)

    # Центральный якорный хаб (Контакты & Демо)
    halo, core = cs.create_glow_hub(
        slide, cx=6.666, cy=3.35, radius=2.10,
        tag="!!hub_core", title="SkillUp Platform Core",
        subtitle="Демо-доступ и связь с командой",
        color=ct.CLR_NEON_INDIGO, icon_char="🚀"
    )

    # Контактные узлы
    cs.create_orbit_node(slide, 1.80, 2.45, 0.70, "!!node_user", "Telegram: @aleryx", "Быстрая связь напрямую", "✈", ct.CLR_NEON_CYAN, "left")
    cs.create_orbit_node(slide, 1.80, 4.25, 0.70, "!!node_peer", "Email команды", "contact@skillup.platform", "✉", ct.CLR_NEON_AMBER, "left")
    cs.create_orbit_node(slide, 10.40, 2.45, 0.70, "!!node_lms", "GitHub Репозиторий", "github.com/Aleryx3k/SkillUp", "💻", ct.CLR_NEON_GREEN, "right")
    cs.create_orbit_node(slide, 10.40, 4.25, 0.70, "!!node_webrtc", "Живое демо", "Тест WebRTC и кабинета", "🌐", ct.CLR_NEON_VIOLET, "right")

    # Связи к контактам
    cs.create_connector_line(slide, 2.50, 2.80, 5.61, 3.35, "!!link_hub_peer", ct.CLR_NEON_CYAN)
    cs.create_connector_line(slide, 2.50, 4.25, 5.61, 3.35, "!!link_hub_user", ct.CLR_NEON_AMBER)
    cs.create_connector_line(slide, 7.71, 3.35, 10.40, 2.80, "!!link_hub_lms", ct.CLR_NEON_GREEN)
    cs.create_connector_line(slide, 7.71, 3.35, 10.40, 4.25, "!!link_hub_rtc", ct.CLR_NEON_VIOLET)

    cs.create_packet_dots(slide, 2.50, 2.80, 5.61, 3.35, "!!pkt_p1", 2, ct.CLR_NEON_CYAN)
    cs.create_packet_dots(slide, 7.71, 3.35, 10.40, 2.80, "!!pkt_p2", 2, ct.CLR_NEON_GREEN)

    # 3 Нижние KPI карточки
    cs.create_kpi_bar_bottom(slide, [
        {"val": "14 Дней", "title": "Срок запуска платформы", "desc": "От первого контакта до работающего сервиса на ваших серверах", "color": ct.CLR_NEON_GREEN, "tag": "!!kpi_card_1"},
        {"val": "0 Рисков", "title": "Суверенное On-Premise", "desc": "Все данные и код полностью под вашим контролем в России", "color": ct.CLR_NEON_CYAN, "tag": "!!kpi_card_2"},
        {"val": "Демо 24/7", "title": "Готово к тестированию", "desc": "Подключитесь к живому вебинару и протестируйте кабинет прямо сейчас", "color": ct.CLR_NEON_AMBER, "tag": "!!kpi_card_3"},
    ])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Спасибо за внимание! Платформа SkillUp готова к запуску пилота за 14 дней. "
        "Переходите по ссылке или пишите в Telegram для предоставления тестового доступа к демо-стенду."
    )
    return slide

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
    return b(prs)
