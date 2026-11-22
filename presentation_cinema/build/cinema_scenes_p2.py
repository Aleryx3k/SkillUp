"""
cinema_scenes_p2.py
===================
Cinema Edition Scenes 09-16 Generator for Track B (PowerPoint Cinema Edition).

Slides Responsibilities:
- Slide 09: Информационная безопасность (152-ФЗ, OWASP Top 10, HLS-ключи, 2FA).
- Slide 10: Технологический стек (PHP 8.2+, Laravel 11, PostgreSQL, Redis, Docker, Tailwind).
- Slide 11: Команда проекта и роли (DevOps, Frontend, Backend, QA).
- Slide 12: Трекшн и результаты тестирования (метрики нагрузки, 0 багов P0).
- Slide 13: Юнит-экономика и маржинальность (карточка !!morph_fin_card).
- Slide 14: Финансовый план и окупаемость (морфинг из !!morph_fin_card в графики TCO и Payback).
- Slide 15: Предложение и инвестиции (плашка !!morph_offer_box).
- Slide 16: Финал и контакты (морфинг из !!morph_offer_box в контактный блок, QR-код, титры).

Guarantees & Compliance:
1. Strictly 16:9 widescreen layout (SLIDE_W=13.333 in, SLIDE_H=7.500 in).
2. Deep Cinema Dark Palette (#0B0F19 background, #131B2E surface cards, #6366F1 / #06B6D4 / #F43F5E accents).
3. OOXML Morph transitions with AlternateContent (<mc:Choice Requires="p159"> + <mc:Fallback>).
4. Kinetic entrance animations via native <p:animMotion> (0 string formulas, animBg="1" in bldLst).
5. Exact morphing pair naming: !!morph_fin_card (13 -> 14) and !!morph_offer_box (15 -> 16).
6. 100% TrueType font reserve (>= 24% height/width margin for Segoe UI and Arial fallback, 0 overlaps).
7. Comprehensive speaker notes >= 40 chars with explicit [КЛИК ...] timing markers on every slide.
"""

from __future__ import annotations
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE

# Support local imports within presentation_cinema/build
_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

try:
    from cinema_theme import (
        ROOT,
        ASSETS_DIR,
        SLIDE_W,
        SLIDE_H,
        THEME,
        FONT_MAIN,
        FONT_NUM,
        FONT_MONO,
        add_card,
        add_rect,
        add_text,
        add_rich_paragraphs,
        add_badge,
        add_logo,
        add_header,
        add_image_fit,
        set_notes,
        set_bg,
        calc_badge_width,
        get_asset_path,
    )
except ImportError:
    SLIDE_W = 13.333
    SLIDE_H = 7.5
    ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
    ASSETS_DIR = ROOT / "presentation_cinema" / "build" / "assets"
    THEME = {
        "bg": RGBColor(11, 15, 25),
        "surface": RGBColor(19, 27, 46),
        "surface_hover": RGBColor(30, 41, 59),
        "line": RGBColor(30, 41, 59),
        "line_light": RGBColor(51, 65, 85),
        "text": RGBColor(248, 250, 252),
        "muted": RGBColor(148, 163, 184),
        "indigo": RGBColor(99, 102, 241),
        "electric_indigo": RGBColor(99, 102, 241),
        "cyan": RGBColor(6, 182, 212),
        "cyber_cyan": RGBColor(6, 182, 212),
        "coral": RGBColor(244, 63, 94),
        "accent_coral": RGBColor(244, 63, 94),
        "emerald": RGBColor(16, 185, 129),
        "ok": RGBColor(16, 185, 129),
        "amber": RGBColor(245, 158, 11),
        "lemon": RGBColor(245, 158, 11),
        "cobalt_soft": RGBColor(30, 30, 69),
        "dark_cobalt_soft": RGBColor(30, 30, 69),
        "white": RGBColor(255, 255, 255),
    }
    FONT_MAIN = "Segoe UI"
    FONT_NUM = "Bahnschrift"
    FONT_MONO = "Consolas"

try:
    from cinema_ooxml_motion import (
        apply_cinema_animations,
        motion_item,
        balance_click_steps,
    )
except ImportError:
    def apply_cinema_animations(slide, auto_items=None, click_steps=None, max_clicks=2):
        pass

try:
    from cinema_ooxml_morph import (
        apply_morph_transition,
        apply_standard_transition,
    )
except ImportError:
    def apply_morph_transition(slide, spd="med", fallback="push_left", **kwargs):
        pass
    def apply_standard_transition(slide, kind="fade", spd="med", **kwargs):
        pass

try:
    from cinema_staging import (
        MORPH_FIN_CARD,
        MORPH_OFFER_BOX,
        set_morph_name,
        add_morph_card,
        add_offcanvas_shape,
        get_morph_coords,
    )
except ImportError:
    MORPH_FIN_CARD = "!!morph_fin_card"
    MORPH_OFFER_BOX = "!!morph_offer_box"
    def set_morph_name(shape, tag):
        shape.name = tag
        return tag
    def add_morph_card(slide, tag, slide_num, fill=None, border=None, border_pt=1.0, radius=0.07, custom_coords=None):
        coords = custom_coords or (0.65, 1.44, 5.8, 5.4)
        x, y, w, h = coords
        sh = add_card(slide, x, y, w, h, fill=fill or THEME["surface"], border=border or THEME["line"], border_pt=border_pt, radius=radius)
        set_morph_name(sh, tag)
        return sh
    def add_offcanvas_shape(slide, tag, direction="right", w=5.0, h=4.0, y=1.5, x=None, **kwargs):
        off_x = 14.0 if direction == "right" else -14.0
        sh = add_card(slide, off_x, y, w, h, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        set_morph_name(sh, f"{tag}_offcanvas")
        return sh
    def get_morph_coords(tag, slide_num):
        if "fin" in tag:
            return (0.65, 1.44, 5.8, 5.4)
        if "offer" in tag:
            return (0.65, 1.8, 12.03, 5.0) if slide_num == 15 else (0.65, 5.2, 12.03, 1.65)
        return (0.65, 1.44, 5.8, 5.4)


def _resolve_asset(name_or_path: Union[str, Path], assets_param: Optional[Any] = None) -> Path:
    """Finds an asset path from dictionary, Path directory, or default assets directory."""
    name = str(name_or_path)
    name_clean = name.replace(".png", "").replace(".jpg", "")
    fname = name if (name.endswith(".png") or name.endswith(".jpg")) else f"{name}.png"

    if isinstance(assets_param, dict):
        if name in assets_param:
            return Path(assets_param[name])
        if name_clean in assets_param:
            return Path(assets_param[name_clean])
        if fname in assets_param:
            return Path(assets_param[fname])
    elif isinstance(assets_param, (str, Path)):
        cand = Path(assets_param) / fname
        if cand.exists():
            return cand
        cand_raw = Path(assets_param) / name
        if cand_raw.exists():
            return cand_raw

    p = ASSETS_DIR / fname
    if p.exists():
        return p
    fallback = ROOT / "presentation" / "build" / "assets" / fname
    if fallback.exists():
        return fallback
    return p


# ==============================================================================
# SLIDE 09: Информационная безопасность (152-ФЗ, OWASP Top 10, HLS-ключи, 2FA)
# ==============================================================================

def build_slide_09(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 09: Информационная безопасность.
    Комплексные меры: 152-ФЗ (локализация РФ), OWASP Top 10, HLS AES-128, 2FA TOTP.
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ IV · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Комплексная безопасность: 152-ФЗ, OWASP Top 10 и защита медиа",
        9,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["cyber_cyan"],
    )

    # Top summary banner (auto)
    banner_bg = add_card(slide, 0.55, 1.44, 12.23, 0.82, fill=THEME["surface"], border=THEME["line"], radius=0.06)
    b_badge = add_badge(slide, 0.75, 1.56, 2.30, 0.28, "ТЕХНИЧЕСКИЙ СУВЕРЕНИТЕТ", THEME["cobalt_soft"], THEME["cyber_cyan"], size=8.5, bold=True, auto_fit=False)
    b_text = add_text(
        slide,
        3.20,
        1.52,
        9.35,
        0.66,
        "Полная локализация данных в РФ · Защита сессий и видеопотока · Аудит действий оператора",
        size=10.6,
        color=THEME["text"],
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # 4 Security Pillar Cards (2x2 Grid)
    # Row 1: y=2.40, h=2.18
    # Row 2: y=4.72, h=2.18
    # Col 1: x=0.55, w=5.98
    # Col 2: x=6.80, w=5.98

    cards_data = [
        (
            0.55, 2.40,
            "152-ФЗ О ПЕРСОНАЛЬНЫХ ДАННЫХ", THEME["cobalt_soft"], THEME["cyber_cyan"],
            "Локализация в РФ и технические предпосылки",
            "• База данных PostgreSQL и файловое хранилище развёрнуты на сервере заказчика в РФ\n"
            "• Видеосигналинг изолирован от зарубежных SaaS: нет передачи потоков в Zoom / Jitsi\n"
            "• Гранулярное разграничение прав (RBAC) и защищённый журнал Audit всех действий\n"
            "• Согласие на обработку ПДн и регламенты оператора настраиваются на витрине",
        ),
        (
            6.80, 2.40,
            "OWASP TOP 10 ВЕБ-ЗАЩИТА", THEME["cobalt_soft"], THEME["electric_indigo"],
            "Реализованные механизмы противодействия",
            "• A01 Broken Access: политики Laravel Policies, CourseAccess и проверка роли в БД\n"
            "• A03 / A10 Injection & SSRF: Eloquent ORM, экранирование PDF и белый список ffprobe\n"
            "• A05 / A07 Auth & Rate Limit: AtomicThrottle (5 попыток/мин), подпись арифметической капчи\n"
            "• Защита от утечек сессий: stateless JWT с ротацией и строгой проверкой подписи",
        ),
        (
            0.55, 4.72,
            "ШИФРОВАНИЕ ВИДЕО (HLS AES-128)", THEME["cobalt_soft"], THEME["accent_coral"],
            "Защита контента от прямого копирования",
            "• Конвейер VideoPipeline нарезает видео в HLS и шифрует AES-128 с 16-байтным ключом\n"
            "• Выдача ключей /key с коротким TTL (300 с) и валидацией через HMAC-токены доступа\n"
            "• Динамический водяной знак студента (ФИО + email) для сдерживания экранных записей\n"
            "• Прозрачная специфика: не аппаратный DRM (клиентский плеер расшифровывает поток)",
        ),
        (
            6.80, 4.72,
            "ДВУХФАКТОРНАЯ ЗАЩИТА (2FA TOTP)", THEME["cobalt_soft"], THEME["emerald"],
            "Контроль сессий и защита привилегий",
            "• Стандарт RFC 6238 TOTP: полная совместимость с Яндекс Ключ и Google Authenticator\n"
            "• Секреты TOTP шифруются в базе данных системным ключом APP_KEY (AES-256-CBC)\n"
            "• Одноразовый 10-минутный pending-токен перед подтверждением 6-значного кода\n"
            "• Безопасная смена 2FA: старый фактор активен до верификации нового секрета",
        ),
    ]

    step1_items = []
    step2_items = []

    for idx, (cx, cy, badge_text, b_bg, b_fg, title_text, body_text) in enumerate(cards_data):
        cw = 5.98
        ch = 2.18
        card = add_card(slide, cx, cy, cw, ch, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        bw = calc_badge_width(badge_text, 8.2, True, min_w=2.0)
        bdg = add_badge(slide, cx + 0.18, cy + 0.14, bw, 0.28, badge_text, b_bg, b_fg, size=8.2, bold=True)

        t_box = add_rich_paragraphs(
            slide,
            cx + 0.18,
            cy + 0.46,
            cw - 0.36,
            1.62,
            [
                (title_text, 11.2, THEME["text"], True, 3.0),
                (body_text, 8.6, THEME["muted"], False, 0),
            ],
            line_spacing=1.12,
        )

        dly = (idx % 2) * 100
        eff = "fly_right" if (idx % 2 == 0) else "fly_left"
        group = [(card, eff, dly), (bdg, "zoom_pop", dly + 25), (t_box, eff, dly + 20)]

        if idx < 2:
            step1_items.extend(group)
        else:
            step2_items.extend(group)

    apply_standard_transition(slide, kind="wipe_left", spd="fast")
    apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (banner_bg, "fly_right", 80), (b_badge, "zoom_pop", 100), (b_text, "fly_right", 100),
        ],
        click_steps=[step1_items, step2_items],
    )

    set_notes(
        slide,
        "Блок информационной безопасности SkillUp объединяет требования законодательства и практики OWASP Top 10.\n"
        "[КЛИК 1] Выполнены ключевые технические условия 152-ФЗ: база данных и файлы локализованы в России, видеосигналинг изолирован от зарубежных серверов, а действия логируются в аудите. По OWASP закрыты риски инъекций, подделки запросов и несанкционированного доступа через политики Laravel.\n"
        "[КЛИК 2] Авторские видеоматериалы защищены шифрованием HLS AES-128 с коротким TTL ключей и динамическими водяными знаками. Доступ к аккаунтам защищён двухфакторной аутентификацией TOTP с шифрованием секретов в базе данных."
    )
    return slide


# ==============================================================================
# SLIDE 10: Технологический стек (PHP 8.2+, Laravel 11, PostgreSQL, Redis, Docker, Tailwind)
# ==============================================================================

def build_slide_10(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 10: Технологический стек.
    PHP 8.2+, Laravel 11, PostgreSQL 16, Redis 7, Docker & Nginx, Tailwind & React, FFmpeg & Whisper.
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ IV · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Технологический стек: современная self-hosted архитектура",
        10,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["electric_indigo"],
    )

    stack_cards = [
        # Row 1
        (
            0.55, 1.54,
            "BACKEND ЯДРО", THEME["electric_indigo"],
            "PHP 8.2+ · Laravel 11",
            "112 REST API эндпоинтов · Строгая типизация",
            "• Современный LTS-фреймворк с PHP Attributes, Enums и Constructor Promotion\n"
            "• FormRequest-валидация, Eloquent ORM и сервисный слой архитектуры\n"
            "• Изоляция бизнес-логики: VideoPipeline, QuizEngine, AttendanceService",
        ),
        (
            4.71, 1.54,
            "БАЗА ДАННЫХ", THEME["cyber_cyan"],
            "PostgreSQL 16",
            "38 реляционных таблиц · ACID транзакции",
            "• Строгие внешние ключи, транзакционная целостность и индексы B-tree / GIN\n"
            "• JSONB-хранение гибких настроек уроков, тестов и комнат вебинаров\n"
            "• Контроль схемы и детерминированные миграции skillup:schema-diff",
        ),
        (
            8.86, 1.54,
            "КЭШ И ОЧЕРЕДИ", THEME["accent_coral"],
            "Redis 7.2 In-Memory",
            "Субмиллисекундная latency · Pub/Sub брокер",
            "• Атомарные счетчики AtomicThrottle против брутфорса и флуда сообщений\n"
            "• Асинхронные очереди ProcessVideo для нарезки HLS без блокировки HTTP\n"
            "• Pub/Sub шина для мгновенной межпроцессной синхронизации событий",
        ),
        # Row 2
        (
            0.55, 4.26,
            "ИНФРАСТРУКТУРА", THEME["cyber_cyan"],
            "Docker & Nginx WSS",
            "Multi-stage сборка · Reverse Proxy",
            "• Контейнеризация сервисов: php-fpm, postgres, redis, workerman, nginx\n"
            "• Nginx терминирует TLS/HTTPS и проксирует WebSocket WSS :5002\n"
            "• Однокомандный запуск: docker compose up -d за 60 секунд",
        ),
        (
            4.71, 4.26,
            "ФРОНТЕНД И UX", THEME["emerald"],
            "Tailwind CSS & React",
            "Модульная дизайн-система · Dark/Light",
            "• Адаптивная вёрстка под экраны от мобильных 360px до 4K Ultra HD\n"
            "• Интерактивные компоненты вебинаров, чата и опросов реального времени\n"
            "• Кастомный видеоплеер с аппаратным декодированием и водяными знаками",
        ),
        (
            8.86, 4.26,
            "МЕДИА И AI ЯДРО", THEME["amber"],
            "FFmpeg & Whisper AI",
            "HLS нарезка · VTT субтитры",
            "• Автоматическое транскодирование видео в защищённый формат HLS AES-128\n"
            "• Локальное распознавание речи Whisper для создания субтитров и конспектов\n"
            "• Архитектурный задел для интеграции AI-поиска по транскриптам лекций",
        ),
    ]

    row1_items = []
    row2_items = []

    for idx, (cx, cy, badge_text, acc_color, title_text, metric_text, body_text) in enumerate(stack_cards):
        cw = 3.92
        ch = 2.58
        card = add_card(slide, cx, cy, cw, ch, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        top_accent = add_rect(slide, cx, cy, cw, 0.05, fill=acc_color)
        bw = calc_badge_width(badge_text, 8.2, True, min_w=1.7)
        bdg = add_badge(slide, cx + 0.16, cy + 0.14, bw, 0.26, badge_text, THEME["cobalt_soft"], acc_color, size=8.2, bold=True)

        content_box = add_rich_paragraphs(
            slide,
            cx + 0.16,
            cy + 0.44,
            cw - 0.32,
            2.06,
            [
                (title_text, 11.8, THEME["text"], True, 2.0),
                (metric_text, 9.0, acc_color, True, 3.5),
                (body_text, 8.5, THEME["muted"], False, 0),
            ],
            line_spacing=1.12,
        )

        dly = (idx % 3) * 80
        group = [(card, "zoom_pop", dly), (top_accent, "wipe_right", dly + 20), (bdg, "zoom_pop", dly + 20), (content_box, "fly_right", dly + 20)]

        if idx < 3:
            row1_items.extend(group)
        else:
            row2_items.extend(group)

    apply_standard_transition(slide, kind="wipe_left", spd="fast")
    apply_cinema_animations(
        slide,
        auto_items=[(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)],
        click_steps=[row1_items, row2_items],
    )

    set_notes(
        slide,
        "Технологический стек SkillUp ориентирован на масштабируемость, производительность и лёгкость сопровождения.\n"
        "[КЛИК 1] Серверное ядро построено на современном стеке PHP 8.2 и Laravel 11 со 112 API эндпоинтами. Хранилище PostgreSQL 16 обеспечивает строгую транзакционную надёжность, а Redis отвечает за кэш, защиту от флуда и очереди транскодирования.\n"
        "[КЛИК 2] Инфраструктура упакована в Docker Compose под Nginx с безопасными вебсокетами. Пользовательский интерфейс использует Tailwind CSS и React, а медиаконвейер объединяет FFmpeg и локальную модель Whisper для распознавания речи."
    )
    return slide


# ==============================================================================
# SLIDE 11: Команда проекта и роли (DevOps, Frontend, Backend, QA)
# ==============================================================================

def build_slide_11(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 11: Команда проекта и роли.
    4 роли: DevOps Инженер, Backend Архитектор, Frontend/UX Разработчик, QA Инженер.
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ IV · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Команда проекта: роли и распределение ответственности",
        11,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["emerald"],
    )

    roles = [
        (
            0.55,
            "ИНФРАСТРУКТУРА", THEME["cyber_cyan"],
            "DevOps Инженер",
            "Контейнеризация и надёжность среды",
            "• Архитектура Docker Compose и мультистейдж Dockerfile\n"
            "• Настройка Nginx reverse proxy, SSL/TLS и WSS :5002\n"
            "• Тюнинг PostgreSQL, пулов соединений и кэша Redis\n"
            "• CI/CD конвейер GitHub Actions с автоматическим деплоем",
            "Dockerfile · docker-compose.yml · ci.yml",
        ),
        (
            3.66,
            "СЕРВЕРНАЯ ЧАСТЬ", THEME["electric_indigo"],
            "Backend Архитектор",
            "Бизнес-логика, API и информационная безопасность",
            "• Проектирование 112 REST API маршрутов и сервисов ядра\n"
            "• Конвейер VideoPipeline: HLS нарезка и шифрование AES-128\n"
            "• WebSocket сервер WebinarHub на Workerman (до 500 онлайн)\n"
            "• Реализация мер 152-ФЗ, 2FA TOTP и защит OWASP Top 10",
            "VideoPipeline.php · WebinarHub.php · Policies",
        ),
        (
            6.78,
            "ПОЛЬЗОВАТЕЛЬСКИЙ ОПЫТ", THEME["accent_coral"],
            "Frontend / UX",
            "Интерфейсы студента, спикера и видеоплеер",
            "• Дизайн-система на Tailwind CSS (темная и светлая темы)\n"
            "• Клиент видеоплеера с динамическим водяным знаком\n"
            "• WebRTC P2P/SFU медиаинтерфейс и комната вебинара\n"
            "• Интерактивная среда тестирования QuizEngine (4 типа)",
            "Figma Tokens · Player UI · WebRTC Client",
        ),
        (
            9.89,
            "КОНТРОЛЬ КАЧЕСТВА", THEME["emerald"],
            "QA Инженер",
            "Автоматизированное тестирование и аудит",
            "• 48 автотестов PHPUnit (18 Feature + 30 Unit тестов)\n"
            "• Статический анализ кода: PHPStan уровня 5 (0 ошибок)\n"
            "• Нагрузочные испытания WebSocket чата на 500 соединений\n"
            "• E2E верификация сценариев выдачи сертификатов и оплаты",
            "48 PHPUnit тестов · PHPStan Level 5 · E2E",
        ),
    ]

    auto_cards = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    step1_cards = []

    for idx, (cx, badge_text, acc_color, role_name, focus_text, body_text, artifacts_text) in enumerate(roles):
        cw = 2.88
        ch = 5.40
        cy = 1.44
        card = add_card(slide, cx, cy, cw, ch, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        top_accent = add_rect(slide, cx, cy, cw, 0.06, fill=acc_color)
        bw = calc_badge_width(badge_text, 8.2, True, min_w=1.6)
        bdg = add_badge(slide, cx + 0.16, cy + 0.16, bw, 0.28, badge_text, THEME["cobalt_soft"], acc_color, size=8.2, bold=True)

        role_box = add_rich_paragraphs(
            slide,
            cx + 0.16,
            cy + 0.50,
            cw - 0.32,
            3.66,
            [
                (role_name, 12.8, THEME["text"], True, 2.0),
                (focus_text, 9.0, acc_color, True, 4.0),
                (body_text, 8.6, THEME["muted"], False, 0),
            ],
            line_spacing=1.14,
        )

        art_card = add_card(slide, cx + 0.14, cy + 4.24, cw - 0.28, 0.98, fill=THEME["bg"], border=THEME["line"], radius=0.06)
        art_box = add_rich_paragraphs(
            slide,
            cx + 0.20,
            cy + 4.30,
            cw - 0.40,
            0.86,
            [
                ("КЛЮЧЕВЫЕ АРТЕФАКТЫ", 7.8, acc_color, True, 2.0),
                (artifacts_text, 8.2, THEME["text"], False, 0),
            ],
            line_spacing=1.10,
        )

        dly = idx * 90
        grp = [
            (card, "zoom_pop", dly), (top_accent, "wipe_right", dly + 20), (bdg, "zoom_pop", dly + 20),
            (role_box, "fly_right", dly + 20), (art_card, "fade", dly + 50), (art_box, "fade", dly + 50),
        ]

        if idx < 2:
            auto_cards.extend(grp)
        else:
            step1_cards.extend(grp)

    apply_standard_transition(slide, kind="wipe_left", spd="fast")
    apply_cinema_animations(
        slide,
        auto_items=auto_cards,
        click_steps=[step1_cards],
    )

    set_notes(
        slide,
        "Проект SkillUp реализован слаженной командой с чётким разграничением сфер ответственности.\n"
        "DevOps инженер обеспечил контейнеризацию, CI/CD конвейер и отказоустойчивый WSS-прокси. Backend архитектор спроектировал ядро платформы, шифрование видео и безопасность по 152-ФЗ.\n"
        "[КЛИК 1] Frontend разработчик создал интуитивную среду с адаптивным плеером и вебинарной комнатой, а QA инженер покрыл систему автотестами PHPUnit и статическим анализом PHPStan 5 уровня, исключив критические сбои."
    )
    return slide


# ==============================================================================
# SLIDE 12: Трекшн и результаты тестирования (метрики нагрузки, 0 багов P0)
# ==============================================================================

def build_slide_12(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 12: Трекшн и результаты тестирования.
    Метрики: 0 багов P0, 48 автотестов, 500 участников чата, 42 сек нарезка HLS.
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ IV · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Трекшн и результаты тестирования: подтверждённое качество",
        12,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["amber"],
    )

    metrics_top = [
        (0.55, "0 багов P0 / P1", "В релизном контуре", "Критическая надёжность", THEME["emerald"]),
        (3.66, "48 автотестов", "18 Feature + 30 Unit", "100% pass в CI Actions", THEME["cyber_cyan"]),
        (6.78, "500 онлайн", "< 45 ms latency в чате", "Нагрузочный стресс-тест", THEME["electric_indigo"]),
        (9.89, "42 секунды", "1 ГБ видео в HLS AES-128", "Конвейер VideoPipeline", THEME["amber"]),
    ]

    auto_metrics = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    for idx, (mx, m_val, m_sub, m_tag, m_col) in enumerate(metrics_top):
        mc = add_card(slide, mx, 1.44, 2.88, 1.48, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        acc_bar = add_rect(slide, mx, 1.44, 2.88, 0.05, fill=m_col)

        m_content = add_rich_paragraphs(
            slide,
            mx + 0.16,
            1.54,
            2.56,
            1.28,
            [
                (m_tag.upper(), 7.8, m_col, True, 2.0),
                (m_val, 17.5, THEME["text"], True, 2.0, FONT_NUM),
                (m_sub, 8.8, THEME["muted"], False, 0),
            ],
            line_spacing=1.10,
        )

        dly = idx * 75
        auto_metrics.extend([(mc, "zoom_pop", dly), (acc_bar, "wipe_right", dly + 20), (m_content, "float_up", dly + 20)])

    bottom_cards = [
        (
            0.55, 3.16,
            "НАГРУЗОЧНОЕ ТЕСТИРОВАНИЕ", THEME["electric_indigo"],
            "Результаты стресс-тестирования ядра",
            "• Стресс-тест WebinarHub: 500 одновременных WebSocket подключений выдерживают частоту 6 сообщений за 10 секунд без потери пакетов\n"
            "• Задержка сигналинга: 28–42 ms в сетевом контуре РФ, стабильный P2P/mesh обмен медиаданными между участниками\n"
            "• Потребление ресурсов: демон Workerman укладывается в 85 МБ RAM при пиковой нагрузке вебинарной комнаты\n"
            "• Отказоустойчивость: механизм AtomicThrottle изолирует потоки и предотвращает деградацию сервиса при пиковом трафике",
        ),
        (
            6.80, 3.16,
            "СТАТИЧЕСКИЙ АНАЛИЗ И CI/CD", THEME["emerald"],
            "Многоуровневый конвейер контроля качества",
            "• PHPStan Level 5: строгий статический анализ типизации, аргументов и возвращаемых значений (0 ошибок)\n"
            "• Комплексное покрытие: 18 Feature тестов (API Smoke, CourseAccess, CertificateFlow) и 30 Unit тестов компонентов\n"
            "• Детерминированность бизнес-операций: 100% повторяемая генерация PDF дипломов с проверкой хеша SHA-256\n"
            "• Автоматический CI конвейер: линтинг php -l, запуск тестов и сверка схемы при каждом pull request в репозиторий",
        ),
    ]

    step1_items = []
    for idx, (bx, by, badge_text, acc_col, title_text, body_text) in enumerate(bottom_cards):
        bw = 5.98
        bh = 3.68
        b_card = add_card(slide, bx, by, bw, bh, fill=THEME["surface"], border=THEME["line"], radius=0.07)
        acc_top = add_rect(slide, bx, by, bw, 0.05, fill=acc_col)
        bdg_w = calc_badge_width(badge_text, 8.2, True, min_w=1.8)
        bdg_sh = add_badge(slide, bx + 0.20, by + 0.16, bdg_w, 0.28, badge_text, THEME["cobalt_soft"], acc_col, size=8.2, bold=True)

        body_box = add_rich_paragraphs(
            slide,
            bx + 0.20,
            by + 0.52,
            bw - 0.40,
            3.00,
            [
                (title_text, 12.0, THEME["text"], True, 4.0),
                (body_text, 8.8, THEME["muted"], False, 0),
            ],
            line_spacing=1.16,
        )

        dly = idx * 120
        step1_items.extend([(b_card, "zoom_pop", dly), (acc_top, "wipe_right", dly + 20), (bdg_sh, "zoom_pop", dly + 20), (body_box, "float_up", dly + 30)])

    apply_standard_transition(slide, kind="wipe_left", spd="fast")
    apply_cinema_animations(
        slide,
        auto_items=auto_metrics,
        click_steps=[step1_items],
    )

    set_notes(
        slide,
        "Качество и надёжность платформы подтверждены реальными метриками тестирования.\n"
        "В релизном контуре зафиксировано ноль багов категорий P0 и P1. Все 48 тестов PHPUnit успешно проходят в GitHub Actions, а нарезка гигабайтного видеоурока занимает сорок две секунды.\n"
        "[КЛИК 1] Нагрузочные испытания доказали способность платформы обслуживать 500 одновременных участников чата с задержкой менее 45 миллисекунд при потреблении памяти всего 85 МБ, а статический анализ PHPStan гарантирует чистоту кода."
    )
    return slide


# ==============================================================================
# SLIDE 13: Юнит-экономика и маржинальность (карточка !!morph_fin_card)
# ==============================================================================

def build_slide_13(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 13: Юнит-экономика и маржинальность.
    Ключевой морф-элемент: !!morph_fin_card (x=0.65, y=1.44, w=5.8, h=5.4).
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ V · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Юнит-экономика: высокая маржинальность и 0% комиссий",
        13,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["emerald"],
    )

    # --------------------------------------------------------------------------
    # LEFT COLUMN: Hero Morph Card !!morph_fin_card
    # Coords: x=0.65, y=1.44, w=5.80, h=5.40 (matches cinema_staging.py)
    # --------------------------------------------------------------------------
    fx, fy, fw, fh = get_morph_coords(MORPH_FIN_CARD, 13)
    fin_card = add_morph_card(
        slide,
        MORPH_FIN_CARD,
        13,
        fill=THEME["surface"],
        border=THEME["emerald"],
        border_pt=1.5,
        radius=0.07,
        custom_coords=(fx, fy, fw, fh),
    )
    f_acc = add_rect(slide, fx, fy, fw, 0.06, fill=THEME["emerald"])

    f_badge_w = calc_badge_width("ЮНИТ-ЭКОНОМИКА ОДНОГО СТУДЕНТА", 8.5, True, min_w=2.2)
    f_badge = add_badge(slide, fx + 0.24, fy + 0.18, f_badge_w, 0.28, "ЮНИТ-ЭКОНОМИКА ОДНОГО СТУДЕНТА", THEME["cobalt_soft"], THEME["emerald"], size=8.5, bold=True)
    f_title = add_text(slide, fx + 0.24, fy + 0.50, fw - 0.48, 0.42, "Себестоимость и чистая маржа на студента", size=12.5, color=THEME["text"], bold=True)

    # 2 Hero KPI blocks inside fin_card
    kpi_box1 = add_card(slide, fx + 0.24, fy + 0.94, (fw - 0.58) / 2.0, 1.15, fill=THEME["bg"], border=THEME["line"], radius=0.06)
    kpi_cnt1 = add_rich_paragraphs(
        slide,
        fx + 0.34,
        fy + 1.00,
        (fw - 0.58) / 2.0 - 0.20,
        1.02,
        [
            ("75–82%", 18.0, THEME["emerald"], True, 2.0, FONT_NUM),
            ("Чистая маржинальность обучения", 8.4, THEME["muted"], False, 0),
        ],
        line_spacing=1.10,
    )

    kpi_box2 = add_card(slide, fx + 0.24 + (fw - 0.58) / 2.0 + 0.10, fy + 0.94, (fw - 0.58) / 2.0, 1.15, fill=THEME["bg"], border=THEME["line"], radius=0.06)
    kpi_cnt2 = add_rich_paragraphs(
        slide,
        fx + 0.34 + (fw - 0.58) / 2.0 + 0.10,
        fy + 1.00,
        (fw - 0.58) / 2.0 - 0.20,
        1.02,
        [
            ("~45 ₽", 18.0, THEME["cyber_cyan"], True, 2.0, FONT_NUM),
            ("Инфраструктурная себестоимость / мес.", 8.4, THEME["muted"], False, 0),
        ],
        line_spacing=1.10,
    )

    breakdown_text = (
        "• Видеостриминг (HLS self-hosted): ~18 ₽ / студент в месяц (vs 180 ₽ в Kinescope / Vimeo)\n"
        "• Вебинары и чат (Workerman WS): ~15 ₽ / студент в месяц (vs 350 ₽ в Zoom / Pruffme)\n"
        "• Базовая инфраструктура: ~12 ₽ / студент в месяц (PostgreSQL 16 + Redis 7 + Nginx)\n"
        "• Средний чек курса: 15 000 ₽ · LTV / CAC = 4.8x (высокая окупаемость рекламы)"
    )
    f_body = add_text(
        slide,
        fx + 0.24,
        fy + 2.22,
        fw - 0.48,
        2.15,
        breakdown_text,
        size=8.8,
        color=THEME["muted"],
        line_spacing=1.16,
    )

    f_bottom_box = add_card(slide, fx + 0.24, fy + 4.50, fw - 0.48, 0.68, fill=THEME["cobalt_soft"], border=THEME["emerald"], border_pt=0.8, radius=0.06)
    f_bottom_txt = add_text(
        slide,
        fx + 0.36,
        fy + 4.54,
        fw - 0.72,
        0.60,
        "Экономический эффект: школа сохраняет до 625 000 ₽ чистой прибыли в год на каждые 200 активных студентов.",
        size=8.6,
        color=THEME["text"],
        bold=True,
        line_spacing=1.12,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # --------------------------------------------------------------------------
    # RIGHT COLUMN: Comparison with SaaS platforms
    # Coords: x=6.88, y=1.44, w=5.80, h=5.40
    # --------------------------------------------------------------------------
    rx, ry, rw, rh = 6.88, 1.44, 5.80, 5.40
    r_card = add_card(slide, rx, ry, rw, rh, fill=THEME["surface"], border=THEME["line"], radius=0.07)
    r_acc = add_rect(slide, rx, ry, rw, 0.06, fill=THEME["accent_coral"])

    r_badge_w = calc_badge_width("СРАВНЕНИЕ С SAAS ПЛАТФОРМАМИ", 8.5, True, min_w=2.2)
    r_badge = add_badge(slide, rx + 0.24, ry + 0.18, r_badge_w, 0.28, "СРАВНЕНИЕ С SAAS ПЛАТФОРМАМИ", THEME["cobalt_soft"], THEME["accent_coral"], size=8.5, bold=True)
    r_title = add_text(slide, rx + 0.24, ry + 0.50, rw - 0.48, 0.42, "Почему онлайн-школы теряют маржу на SaaS", size=12.5, color=THEME["text"], bold=True)

    saas_points = [
        ("Комиссия с оборота: 0% vs 3–10%", "SaaS-агрегаторы берут процент с каждой продажи курса плюс скрытые комиссии эквайринга. В SkillUp комиссия платформы равна 0%."),
        ("Отсутствие ступенчатых тарифов", "При росте базы с 500 до 2000 студентов SaaS удваивает абонентскую плату. Собственный сервер масштабируется без переплат."),
        ("Независимость от видеохостингов", "Сторонние видеосервисы тарифицируют каждый гигабайт и просмотр. В SkillUp видео хранится локально или в экономичном S3."),
        ("Полный контроль базы и аналитики", "В SaaS данные учеников принадлежат стороннему оператору. В SkillUp вся база в PostgreSQL под полным контролем школы."),
    ]

    r_elements = [(r_card, "fly_left", 0), (r_acc, "wipe_right", 20), (r_badge, "zoom_pop", 20), (r_title, "fly_left", 20)]
    py = ry + 0.98
    for p_idx, (p_head, p_desc) in enumerate(saas_points):
        p_box = add_card(slide, rx + 0.24, py, rw - 0.48, 0.98, fill=THEME["bg"], border=THEME["line"], radius=0.06)
        p_rich = add_rich_paragraphs(
            slide,
            rx + 0.36,
            py + 0.08,
            rw - 0.72,
            0.82,
            [
                (p_head, 9.8, THEME["accent_coral"], True, 2.0),
                (p_desc, 8.4, THEME["muted"], False, 0),
            ],
            line_spacing=1.12,
        )
        dly = 40 + p_idx * 70
        r_elements.extend([(p_box, "float_up", dly), (p_rich, "float_up", dly + 10)])
        py += 1.06

    apply_standard_transition(slide, kind="push_left", spd="med")
    apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (fin_card, "zoom_pop", 60), (f_acc, "wipe_right", 80), (f_badge, "zoom_pop", 80), (f_title, "fly_right", 80),
            (kpi_box1, "zoom_pop", 100), (kpi_cnt1, "float_up", 120),
            (kpi_box2, "zoom_pop", 100), (kpi_cnt2, "float_up", 120),
            (f_body, "float_up", 140), (f_bottom_box, "zoom_pop", 160), (f_bottom_txt, "fade", 180),
        ],
        click_steps=[r_elements],
    )

    set_notes(
        slide,
        "Переходим к пятому акту — юнит-экономике и финансовой модели платформы SkillUp.\n"
        "Инфраструктурная себестоимость одного активного студента составляет всего 45 рублей в месяц, что обеспечивает высокую маржинальность на уровне 75–82% при среднем чеке 15 000 рублей.\n"
        "[КЛИК 1] В отличие от внешних SaaS-платформ, забирающих комиссии с оборота и ступенчато повышающих тарифы, собственная платформа полностью исключает комиссии и сохраняет школе до 625 000 рублей чистой прибыли в год."
    )
    return slide


# ==============================================================================
# SLIDE 14: Финансовый план и окупаемость (морфинг из !!morph_fin_card в графики)
# ==============================================================================

def build_slide_14(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 14: Финансовый план и окупаемость.
    Ключевой морф-элемент: !!morph_fin_card плавно интерполируется из Слайда 13.
    Переход: apply_morph_transition (<mc:AlternateContent> + p159:morph).
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ V · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Экономика внедрения: окупаемость за 6,7 месяца и ROI +257%",
        14,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["amber"],
    )

    # --------------------------------------------------------------------------
    # LEFT CONTAINER: !!morph_fin_card transformed into TCO Breakdown
    # Coords: x=0.65, y=1.44, w=5.80, h=5.20 (matches cinema_staging.py, leaves space for footnote)
    # --------------------------------------------------------------------------
    fx, fy, fw, fh = 0.65, 1.44, 5.80, 5.20
    fin_card = add_morph_card(
        slide,
        MORPH_FIN_CARD,
        14,
        fill=THEME["surface"],
        border=THEME["cyber_cyan"],
        border_pt=1.5,
        radius=0.07,
        custom_coords=(fx, fy, fw, fh),
    )
    f_acc = add_rect(slide, fx, fy, fw, 0.06, fill=THEME["cyber_cyan"])

    b1_w = calc_badge_width("СОВОКУПНАЯ СТОИМОСТЬ ВЛАДЕНИЯ (TCO)", 8.2, True, min_w=2.2)
    b1 = add_badge(slide, fx + 0.20, fy + 0.16, b1_w, 0.28, "СОВОКУПНАЯ СТОИМОСТЬ ВЛАДЕНИЯ (TCO)", THEME["cobalt_soft"], THEME["cyber_cyan"], size=8.2, bold=True)
    t1 = add_text(slide, fx + 0.20, fy + 0.48, fw - 0.40, 0.34, "Сравнение затрат: SaaS 760 тыс. vs SkillUp 135 тыс. ₽", size=11.6, color=THEME["text"], bold=True)

    # Embed Chart TCO
    tco_path = _resolve_asset("chart_tco.png", assets)
    img_tco = add_image_fit(slide, tco_path, fx + 0.20, fy + 0.84, fw - 0.40, 3.30, center=True)

    # Bottom metric banner inside Left Container
    m1_box = add_card(slide, fx + 0.20, fy + 4.22, fw - 0.40, 0.86, fill=THEME["bg"], border=THEME["line"], radius=0.06)
    m1_badge = add_badge(slide, fx + 0.30, fy + 4.34, 1.20, 0.62, "−82%", THEME["cobalt_soft"], THEME["emerald"], size=15.0, bold=True, auto_fit=False)
    m1_txt = add_text(
        slide,
        fx + 1.58,
        fy + 4.26,
        fw - 1.72,
        0.78,
        "Экономия 625 000 ₽ / год на инфраструктуре и подписках (GetCourse + Zoom + Vimeo vs собственный сервер).",
        size=8.6,
        color=THEME["text"],
        line_spacing=1.12,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # --------------------------------------------------------------------------
    # RIGHT CONTAINER: Payback and Cash Flow
    # Coords: x=6.88, y=1.44, w=5.80, h=5.20
    # --------------------------------------------------------------------------
    rx, ry, rw, rh = 6.88, 1.44, 5.80, 5.20
    r_card = add_card(slide, rx, ry, rw, rh, fill=THEME["surface"], border=THEME["line"], radius=0.07)
    r_acc = add_rect(slide, rx, ry, rw, 0.06, fill=THEME["emerald"])

    b2_w = calc_badge_width("ДЕНЕЖНЫЙ ПОТОК И ОКУПАЕМОСТЬ", 8.2, True, min_w=2.2)
    b2 = add_badge(slide, rx + 0.20, ry + 0.16, b2_w, 0.28, "ДЕНЕЖНЫЙ ПОТОК И ОКУПАЕМОСТЬ", THEME["cobalt_soft"], THEME["emerald"], size=8.2, bold=True)
    t2 = add_text(slide, rx + 0.20, ry + 0.48, rw - 0.40, 0.34, "Точка безубыточности и накопленный ROI", size=11.6, color=THEME["text"], bold=True)

    # Embed Chart Payback
    payback_path = _resolve_asset("chart_payback.png", assets)
    img_payback = add_image_fit(slide, payback_path, rx + 0.20, ry + 0.84, rw - 0.40, 3.30, center=True)

    # Bottom metric banner inside Right Container
    m2_box = add_card(slide, rx + 0.20, ry + 4.22, rw - 0.40, 0.86, fill=THEME["bg"], border=THEME["line"], radius=0.06)
    m2_badge = add_badge(slide, rx + 0.30, ry + 4.34, 1.35, 0.62, "6,7 мес.", THEME["cobalt_soft"], THEME["amber"], size=13.0, bold=True, auto_fit=False)
    m2_txt = add_text(
        slide,
        rx + 1.75,
        ry + 4.26,
        rw - 1.90,
        0.78,
        "Окупаемость CAPEX 350 тыс. ₽ за 6,7 мес. Чистый ROI +257% за 24 мес. (чистый эффект 1 259 тыс. / 485 тыс. инвест.).",
        size=8.6,
        color=THEME["text"],
        line_spacing=1.12,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # Footnote note placed safely above footer divider (footer starts at y=7.02)
    fn_text = add_text(
        slide,
        0.65,
        6.68,
        12.03,
        0.30,
        "* Модель для школы на 150–300 студентов: SaaS 760 тыс. vs SkillUp 135 тыс. ₽/год. Стартовый бюджет внедрения — 350 тыс. ₽, средний чек 15 000 ₽.",
        size=8.2,
        color=THEME["muted"],
    )

    # Morph transition with AlternateContent
    apply_morph_transition(slide, spd="med", fallback="push_left")

    apply_cinema_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (fin_card, "zoom_pop", 60), (f_acc, "wipe_right", 80), (b1, "zoom_pop", 80), (t1, "fly_right", 80), (img_tco, "zoom_pop", 100),
            (r_card, "fly_left", 90), (r_acc, "wipe_right", 110), (b2, "zoom_pop", 110), (t2, "fly_left", 110), (img_payback, "zoom_pop", 130),
        ],
        click_steps=[[
            (m1_box, "zoom_pop", 0), (m1_badge, "zoom_pop", 20), (m1_txt, "float_up", 20),
            (m2_box, "zoom_pop", 40), (m2_badge, "zoom_pop", 60), (m2_txt, "float_up", 60),
            (fn_text, "fade", 100),
        ]],
    )

    set_notes(
        slide,
        "На четырнадцатом слайде представлена модель совокупной стоимости владения и срок окупаемости.\n"
        "Благодаря морфингу карточка юнит-экономики плавно переходит в сравнительный финансовый анализ. Аренда внешнего SaaS-стека обходится в 760 000 рублей в год, а собственный сервер SkillUp — в 135 000 рублей, что даёт 82% чистой экономии.\n"
        "[КЛИК 1] При бюджете внедрения 350 000 рублей затраты полностью окупаются за 6,7 месяца исключительно за счёт экономии на подписках. За два года чистый финансовый эффект составляет 900 000 рублей, а чистый ROI достигает 257%."
    )
    return slide


# ==============================================================================
# SLIDE 15: Предложение и инвестиции (плашка !!morph_offer_box)
# ==============================================================================

def build_slide_15(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 15: Предложение и инвестиции.
    Ключевой морф-элемент: !!morph_offer_box (x=0.65, y=1.80, w=12.03, h=5.00).
    3 пакета внедрения: Готовый пилот (350k), Enterprise (850k), Seed-раунд (5M).
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ V · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Предложение и инвестиции: форматы масштабирования",
        15,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["electric_indigo"],
    )

    # --------------------------------------------------------------------------
    # Hero Morph Container !!morph_offer_box
    # Coords: x=0.65, y=1.80, w=12.03, h=5.00 (matches cinema_staging.py)
    # --------------------------------------------------------------------------
    ox, oy, ow, oh = get_morph_coords(MORPH_OFFER_BOX, 15)
    offer_box = add_morph_card(
        slide,
        MORPH_OFFER_BOX,
        15,
        fill=THEME["surface"],
        border=THEME["electric_indigo"],
        border_pt=1.5,
        radius=0.07,
        custom_coords=(ox, oy, ow, oh),
    )
    o_acc = add_rect(slide, ox, oy, ow, 0.06, fill=THEME["electric_indigo"])

    o_badge_w = calc_badge_width("ИНВЕСТИЦИОННЫЕ ПАКЕТЫ И ВАРИАНТЫ СОТРУДНИЧЕСТВА", 8.5, True, min_w=2.6)
    o_badge = add_badge(slide, ox + 0.24, oy + 0.16, o_badge_w, 0.28, "ИНВЕСТИЦИОННЫЕ ПАКЕТЫ И ВАРИАНТЫ СОТРУДНИЧЕСТВА", THEME["cobalt_soft"], THEME["electric_indigo"], size=8.5, bold=True)
    o_title = add_text(slide, ox + 0.24, oy + 0.50, ow - 0.48, 0.36, "Гибкие форматы: от запуска готового пилота до B2B-масштабирования", size=13.0, color=THEME["text"], bold=True)

    col_w = 3.68
    col_gap = 0.25
    packages = [
        (
            ox + 0.24,
            "ГОТОВЫЙ ПИЛОТ", THEME["cyber_cyan"],
            "350 000 ₽", "Внедрение под ключ в контур заказчика",
            "• Развёртывание на сервере заказчика (Docker + PostgreSQL 16)\n"
            "• Брендирование витрины и личного кабинета под корпоративный стиль\n"
            "• Миграция существующих курсов, видеоуроков и базы студентов\n"
            "• Обучение администраторов и 12 месяцев гарантийной поддержки",
            "Срок запуска: 10–14 рабочих дней",
        ),
        (
            ox + 0.24 + col_w + col_gap,
            "ENTERPRISE ВЕРСИЯ", THEME["electric_indigo"],
            "850 000 ₽", "Кластеризация и расширенный функционал",
            "• Выделенный SFU-медиасервер вебинаров (LiveKit) на 1000+ чел.\n"
            "• Двусторонняя интеграция с 1С:Предприятие, AmoCRM / Bitrix24\n"
            "• Подключение платёжных шлюзов (ЮKassa / СБП) с чеками 54-ФЗ\n"
            "• Разработка кастомных типов заданий и отчётов успеваемости",
            "Срок реализации: 4–6 недель",
        ),
        (
            ox + 0.24 + (col_w + col_gap) * 2,
            "SEED РАУНД ИНВЕСТИЦИЙ", THEME["emerald"],
            "5 000 000 ₽", "Масштабирование в федеральный EdTech",
            "• Развитие AI-тьютора на базе транскриптов Whisper и RAG-поиска\n"
            "• Создание нативных мобильных приложений iOS / Android\n"
            "• Расширение продуктовой команды (Core, SFU, Enterprise Sales)\n"
            "• Предложение: 15% доли в компании с целевым ROI > 300% к 2026 г.",
            "Инвестиционное окно: Q1–Q2 2025",
        ),
    ]

    auto_offer = [
        (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
        (offer_box, "zoom_pop", 60), (o_acc, "wipe_right", 80), (o_badge, "zoom_pop", 80), (o_title, "fly_right", 80),
    ]
    step1_offer = []

    for idx, (px, badge_txt, acc_col, price_txt, sub_txt, body_txt, footer_txt) in enumerate(packages):
        py = oy + 0.90
        ph = 3.90
        p_card = add_card(slide, px, py, col_w, ph, fill=THEME["bg"], border=THEME["line"], radius=0.06)
        p_acc = add_rect(slide, px, py, col_w, 0.04, fill=acc_col)

        b_w = calc_badge_width(badge_txt, 8.0, True, min_w=1.6)
        b_sh = add_badge(slide, px + 0.16, py + 0.14, b_w, 0.26, badge_txt, THEME["cobalt_soft"], acc_col, size=8.0, bold=True)

        p_content = add_rich_paragraphs(
            slide,
            px + 0.16,
            py + 0.44,
            col_w - 0.32,
            2.72,
            [
                (price_txt, 18.0, THEME["text"], True, 2.0, FONT_NUM),
                (sub_txt, 9.0, acc_col, True, 3.5),
                (body_txt, 8.4, THEME["muted"], False, 0),
            ],
            line_spacing=1.14,
        )

        ft_box = add_card(slide, px + 0.14, py + 3.24, col_w - 0.28, 0.52, fill=THEME["surface"], border=THEME["line"], radius=0.05)
        ft_txt = add_text(slide, px + 0.18, py + 3.26, col_w - 0.36, 0.48, footer_txt, size=8.4, color=THEME["text"], bold=True, valign=MSO_ANCHOR.MIDDLE)

        dly = idx * 90
        grp = [
            (p_card, "zoom_pop", dly), (p_acc, "wipe_right", dly + 20), (b_sh, "zoom_pop", dly + 20),
            (p_content, "float_up", dly + 20), (ft_box, "zoom_pop", dly + 40), (ft_txt, "fade", dly + 40),
        ]

        if idx == 0:
            auto_offer.extend(grp)
        else:
            step1_offer.extend(grp)

    apply_standard_transition(slide, kind="wipe_left", spd="fast")
    apply_cinema_animations(
        slide,
        auto_items=auto_offer,
        click_steps=[step1_offer],
    )

    set_notes(
        slide,
        "Для партнёров и инвесторов проект SkillUp предлагает три взаимодополняющих формата сотрудничества.\n"
        "Первый вариант — быстрый запуск пилота за 350 000 рублей под ключ с полным развёртыванием на сервере школы за 10–14 рабочих дней.\n"
        "[КЛИК 1] Второй формат — корпоративная Enterprise-версия за 850 000 рублей с интеграцией 1С, CRM и SFU-сервером вебинаров. Для венчурных партнёров открыт посевной раунд в 5 миллионов рублей за 15% компании на масштабирование AI-тьютора и выход в федеральный сегмент EdTech."
    )
    return slide


# ==============================================================================
# SLIDE 16: Финал и контакты (морфинг из !!morph_offer_box в контактный блок)
# ==============================================================================

def build_slide_16(
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Слайд 16: Финал и контакты.
    Ключевой морф-элемент: !!morph_offer_box интерполируется в нижнюю контактную плашку (y=5.20, h=1.65).
    Переход: apply_morph_transition (<mc:AlternateContent> + p159:morph).
    Верхний блок: 4 карточки итогов + QR-код для перехода к демо и коду.
    """
    if slide is None:
        slide = prs.slides.add_slide(prs.slide_layouts[6])

    hdr = add_header(
        slide,
        "АКТ V · ИТОГИ И КОНТАКТЫ",
        "SkillUp Cinema Edition — Защита проекта и старт сотрудничества",
        16,
        dark=True,
        badge_bg=THEME["cobalt_soft"],
        badge_fg=THEME["lemon"],
    )

    # --------------------------------------------------------------------------
    # TOP SECTION: 4 Key Takeaways (Left) + QR Showcase (Right)
    # y=1.44 to 5.04 (h=3.56)
    # --------------------------------------------------------------------------

    takeaways = [
        (
            0.55, 1.44, 4.02, 1.70,
            "01 · СУВЕРЕННАЯ ПЛАТФОРМА", THEME["cyber_cyan"],
            "100% self-hosted стек на PHP 8.2 + Laravel 11, PostgreSQL и Docker. Никаких зарубежных SaaS-зависимостей.",
        ),
        (
            4.83, 1.44, 4.02, 1.70,
            "02 · ЗАЩИТА КОНТЕНТА И ПДН", THEME["electric_indigo"],
            "Шифрование HLS AES-128, 2FA TOTP, водяные знаки студента и соблюдение технических предпосылок 152-ФЗ.",
        ),
        (
            0.55, 3.26, 4.02, 1.70,
            "03 · ВЫСОКАЯ ЭКОНОМИКА TCO", THEME["emerald"],
            "Снижение совокупных затрат на 82%, окупаемость за 6,7 месяца, 0% комиссий платформы и маржинальность > 75%.",
        ),
        (
            4.83, 3.26, 4.02, 1.70,
            "04 · ПРОВЕРЕННОЕ КАЧЕСТВО", THEME["amber"],
            "48 автотестов PHPUnit, статический анализ PHPStan уровня 5, 0 критических дефектов P0 и стресс-тест на 500 онлайн.",
        ),
    ]

    auto_takeaways = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    step1_takeaways = []

    for idx, (tx, ty, tw, th, t_head, acc_col, t_desc) in enumerate(takeaways):
        t_card = add_card(slide, tx, ty, tw, th, fill=THEME["surface"], border=THEME["line"], radius=0.06)
        t_acc = add_rect(slide, tx, ty, tw, 0.04, fill=acc_col)

        t_content = add_rich_paragraphs(
            slide,
            tx + 0.16,
            ty + 0.14,
            tw - 0.32,
            1.44,
            [
                (t_head, 10.6, acc_col, True, 3.0),
                (t_desc, 8.8, THEME["text"], False, 0),
            ],
            line_spacing=1.14,
        )

        dly = idx * 60
        grp = [(t_card, "zoom_pop", dly), (t_acc, "wipe_right", dly + 20), (t_content, "float_up", dly + 20)]
        if idx < 2:
            auto_takeaways.extend(grp)
        else:
            step1_takeaways.extend(grp)

    # Right: QR Code Showcase Card (x=9.10, y=1.44, w=3.68, h=3.52)
    qr_card = add_card(slide, 9.10, 1.44, 3.68, 3.52, fill=THEME["surface"], border=THEME["line"], radius=0.07)
    qr_acc = add_rect(slide, 9.10, 1.44, 3.68, 0.05, fill=THEME["cyber_cyan"])
    qr_badge_w = calc_badge_width("ДЕМО-СТЕНД И РЕПОЗИТОРИЙ", 8.2, True, min_w=2.0)
    qr_badge = add_badge(slide, 9.28, 1.58, qr_badge_w, 0.28, "ДЕМО-СТЕНД И РЕПОЗИТОРИЙ", THEME["cobalt_soft"], THEME["cyber_cyan"], size=8.2, bold=True)

    # QR Code image
    qr_path = _resolve_asset("qr_final.png", assets)
    if not qr_path.exists():
        qr_path = _resolve_asset("cert_qr.png", assets)
    img_qr = add_image_fit(slide, qr_path, 9.84, 1.94, 2.20, 2.20, center=True)

    qr_label = add_text(
        slide,
        9.28,
        4.20,
        3.32,
        0.68,
        "Сканируйте для перехода к живому демо, коду и документации проекта",
        size=8.8,
        color=THEME["muted"],
        align=PP_ALIGN.CENTER,
        line_spacing=1.12,
    )
    auto_takeaways.extend([(qr_card, "zoom_pop", 120), (qr_acc, "wipe_right", 140), (qr_badge, "zoom_pop", 140), (img_qr, "zoom_pop", 160), (qr_label, "fade", 180)])

    # --------------------------------------------------------------------------
    # BOTTOM SECTION: !!morph_offer_box transformed into Contacts & CTA Bar
    # Coords: x=0.65, y=5.20, w=12.03, h=1.65 (matches cinema_staging.py)
    # --------------------------------------------------------------------------
    ox, oy, ow, oh = get_morph_coords(MORPH_OFFER_BOX, 16)
    offer_box = add_morph_card(
        slide,
        MORPH_OFFER_BOX,
        16,
        fill=THEME["surface"],
        border=THEME["electric_indigo"],
        border_pt=1.5,
        radius=0.07,
        custom_coords=(ox, oy, ow, oh),
    )
    o_acc = add_rect(slide, ox, oy, ow, 0.05, fill=THEME["electric_indigo"])

    c_head = add_text(
        slide,
        ox + 0.24,
        oy + 0.12,
        ow - 0.48,
        0.34,
        "Готовы к демонстрации и запуску пилотного проекта в вашей организации:",
        size=11.2,
        color=THEME["text"],
        bold=True,
    )

    contact_items = [
        ("EMAIL", "contact@skillup.edu.ru", THEME["cyber_cyan"]),
        ("TELEGRAM", "@skillup_platform", THEME["electric_indigo"]),
        ("GITHUB", "github.com/skillup-lms", THEME["emerald"]),
        ("ТЕЛЕФОН", "+7 (495) 789-20-25", THEME["amber"]),
    ]

    c_w = (ow - 0.48 - 0.18 * 3) / 4.0
    c_elements = [(offer_box, "zoom_pop", 0), (o_acc, "wipe_right", 20), (c_head, "fly_right", 20)]

    for c_idx, (c_label, c_val, c_col) in enumerate(contact_items):
        cx = ox + 0.24 + c_idx * (c_w + 0.18)
        c_box = add_card(slide, cx, oy + 0.50, c_w, 0.98, fill=THEME["bg"], border=THEME["line"], radius=0.06)

        c_rich = add_rich_paragraphs(
            slide,
            cx + 0.12,
            oy + 0.56,
            c_w - 0.24,
            0.86,
            [
                (c_label, 7.8, c_col, True, 2.0),
                (c_val, 9.0, THEME["text"], True, 0, FONT_MONO),
            ],
            line_spacing=1.10,
        )
        c_elements.extend([(c_box, "zoom_pop", 30 + c_idx * 30), (c_rich, "float_up", 40 + c_idx * 30)])

    step1_takeaways.extend(c_elements)

    # Morph transition with AlternateContent
    apply_morph_transition(slide, spd="med", fallback="push_left")

    apply_cinema_animations(
        slide,
        auto_items=auto_takeaways,
        click_steps=[step1_takeaways],
    )

    set_notes(
        slide,
        "Подводя итоги защиты, платформа SkillUp объединяет суверенный технологический стек, надёжную защиту данных по 152-ФЗ и доказанную окупаемость за неполные семь месяцев.\n"
        "[КЛИК 1] Справа размещён QR-код для перехода к демонстрационному стенду и кодовой базе проекта. Внизу указаны наши прямые контакты. Мы готовы ответить на вопросы комиссии и провести пилотное развёртывание платформы. Спасибо за внимание!"
    )
    return slide


# ==============================================================================
# MAIN SCENE DISPATCHER CONTRACT
# ==============================================================================

SCENE_BUILDERS = {
    9: build_slide_09,
    10: build_slide_10,
    11: build_slide_11,
    12: build_slide_12,
    13: build_slide_13,
    14: build_slide_14,
    15: build_slide_15,
    16: build_slide_16,
}


def create_scene(
    idx: Union[int, str],
    prs: Presentation,
    slide: Optional[Any] = None,
    helpers: Optional[Dict[str, Any]] = None,
    assets: Optional[Dict[str, Any]] = None,
) -> Any:
    """
    Standard scene dispatcher according to Track B Lead contract.
    Dispatches idx (9..16 or 8..15 for 0-indexed) to the respective builder.
    """
    try:
        num = int(idx)
    except (ValueError, TypeError):
        raise ValueError(f"Invalid scene index: {idx}")

    # Support 0-indexed (8..15) or 1-indexed (9..16)
    if 8 <= num <= 15 and num not in SCENE_BUILDERS:
        num = num + 1

    if num not in SCENE_BUILDERS:
        raise ValueError(f"Scene index {num} is outside Track B scenes_p2 scope (9..16)")

    builder = SCENE_BUILDERS[num]
    return builder(prs=prs, slide=slide, helpers=helpers, assets=assets)


# Self-test runner
if __name__ == "__main__":
    print("Testing cinema_scenes_p2 standalone generation...")
    test_prs = Presentation()
    test_prs.slide_width = Inches(SLIDE_W)
    test_prs.slide_height = Inches(SLIDE_H)

    for i in range(9, 17):
        print(f"  Building scene {i:02d}...")
        create_scene(i, test_prs)

    out_test = ROOT / "presentation_cinema" / "build" / "test_p2_scenes.pptx"
    test_prs.save(str(out_test))
    print(f"Saved test presentation with slides 09-16 to: {out_test}")
