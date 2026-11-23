"""
cinema_v2_scenes_p2.py
======================
Сцены 09–16 для SkillUp Cinema v2 (100% ДНК бренда SkillUp, Light/Dark ритм,
3x Hi-DPI графика, реальные факты проекта и кинематическая хореография).
"""

from __future__ import annotations

from typing import Any, List

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph
import cinema_v2_motion as motion


# ==============================================================================
# СЛАЙД 09 (LIGHT): ЧАТ, ОПРОСЫ И НАГРУЗОЧНЫЙ ПРОФИЛЬ WORKERMAN WS
# ==============================================================================

def build_slide_09(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 03 · БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "Интерактивный чат, антифлуд и нагрузочный профиль", 9,
        dark=False, badge_bg=ct.PINK_SOFT, badge_fg=ct.PINK,
    )

    # Слева — 3x HD макет живого вебинарного чата и опроса
    chat_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "chat_webinar_hd.png",
        0.55, 1.34, 6.10, 5.50, name="s09_chat_hd",
    )

    # Справа — 3 структурные карточки
    cards_data = [
        (
            "Anti-flood & Rate Limiting",
            "Ограничение: не более 5 сообщений за 10 секунд (AtomicThrottle). "
            "Автоматическая защита от спам-ботов и срыва трансляций в прямом эфире.",
            ct.PINK, "shield",
        ),
        (
            "Роли и модерация в реальном времени",
            "Права преподавателя и модератора: временный мут участника, удаление сообщений, "
            "выдача права слова (floor) и закрепление ключевых тезисов.",
            ct.COBALT, "users",
        ),
        (
            "Нагрузочный профиль Workerman WS :5002",
            "Асинхронный событийный цикл выдерживает до 500 одновременных WebSocket-клиентов "
            "при потреблении ~85 МБ RAM и медианной задержке доставки P99 < 45 мс.",
            ct.EMERALD, "activity",
        ),
    ]
    right_shapes: List[Any] = []
    for idx, (title, desc, col, ico) in enumerate(cards_data):
        cy = 1.38 + idx * (1.66 + 0.22)
        c = cs.add_surface_card(slide, 6.88, cy, 5.90, 1.66, dark=False, accent_left=col, radius=0.06, name=f"s09_card_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 7.12, cy + 0.24, 0.38, ico, col, name=f"s09_ico_{idx+1}")
        t = cs.add_textbox(slide, 7.64, cy + 0.20, 4.94, 0.30, title, pt=12.5, bold=True, color=ct.LIGHT_INK, name=f"s09_t_{idx+1}")
        d = cs.add_textbox(slide, 7.64, cy + 0.56, 4.94, 0.96, desc, pt=10.0, color=ct.LIGHT_MUTED, line_spacing=1.22, name=f"s09_d_{idx+1}")
        right_shapes.extend([c, ib, t, d])
        if ip:
            right_shapes.append(ip)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Вебинарный чат и опросы работают поверх Workerman WS (:5002). "
        "Встроен лимит AtomicThrottle (5 сообщ./10с), права модерации и подтверждённая ёмкость 500 онлайн при ~85 МБ RAM и P99 < 45 мс."
    )

    auto_items = [(hdr_title, "fly_right", 20)]
    if chat_pic:
        auto_items.append((chat_pic, "zoom_pop", 60))
    click1 = [(sh, "fly_left", i * 25) for i, sh in enumerate(right_shapes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 10 (LIGHT): QUIZENGINE И СРЕДА УРОКА
# ==============================================================================

def build_slide_10(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 03 · БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "QuizEngine: 4 типа тестирования и среда урока", 10,
        dark=False, badge_bg=ct.PINK_SOFT, badge_fg=ct.PINK,
    )

    # Слева — реальный скриншот экрана урока (/lesson)
    lesson_card, lesson_pic = cs.add_mockup_frame(
        slide, 0.55, 1.34, 5.10, 5.52,
        ct.ASSETS_DIR / "mockup_lesson.png",
        dark=False,
        top_title="Экран урока (/lesson)",
        top_pill=("HLS + QUIZENGINE", ct.COBALT_SOFT, ct.COBALT),
        border_color=ct.LIGHT_BORDER,
        name="s10_lesson_showcase",
    )

    # Справа — сетка 2x2 типов тестирования
    qtypes = [
        ("SINGLE CHOICE", ct.COBALT_SOFT, ct.COBALT, "Один верный ответ", "Классические тесты для быстрой проверки фактологии и базовых определений."),
        ("MULTI CHOICE", ct.EMERALD_SOFT, ct.EMERALD, "Множественный выбор", "Комплексный анализ: выбор всех подходящих архитектурных решений."),
        ("NUMERIC / TEXT", ct.PINK_SOFT, ct.PINK, "Точный ответ / код", "Проверка числовых расчётов, регулярных выражений и сниппетов кода."),
        ("ORDERING", ct.INDIGO_SOFT, ct.INDIGO, "Упорядочивание", "Выстраивание этапов конвейера CI/CD или шагов шифрования видео."),
    ]
    grid_shapes: List[Any] = []
    for idx, (badge, pbg, pfg, title, desc) in enumerate(qtypes):
        col_i = idx % 2
        row_i = idx // 2
        qx = 5.88 + col_i * (3.34 + 0.22)
        qy = 1.34 + row_i * (1.82 + 0.20)
        qc = cs.add_surface_card(slide, qx, qy, 3.34, 1.82, dark=False, radius=0.06, name=f"s10_qt_{idx+1}")
        qp = cs.add_pill(slide, qx + 0.18, qy + 0.18, 1.36, 0.26, badge, pbg, pfg, pt=8.0, name=f"s10_qp_{idx+1}")
        qt = cs.add_textbox(slide, qx + 0.18, qy + 0.54, 2.98, 0.30, title, pt=12.0, bold=True, color=ct.LIGHT_INK, name=f"s10_qtit_{idx+1}")
        qd = cs.add_textbox(slide, qx + 0.18, qy + 0.88, 2.98, 0.80, desc, pt=9.5, color=ct.LIGHT_MUTED, line_spacing=1.20, name=f"s10_qd_{idx+1}")
        grid_shapes.extend([qc, qp, qt, qd])

    # Нижний правый блок серверной защиты тестов
    anti_cheat = cs.add_surface_card(
        slide, 5.88, 5.38, 6.90, 1.48, dark=False,
        border_color=ct.EMERALD, border_pt=1.2, accent_left=ct.EMERALD,
        radius=0.06, name="s10_anticheat_card",
    )
    ac_t = cs.add_textbox(
        slide, 6.14, 5.54, 6.40, 0.30,
        "Мгновенная серверная проверка и защита от читерства",
        pt=12.0, bold=True, color=ct.LIGHT_INK, name="s10_ac_title",
    )
    ac_d = cs.add_textbox(
        slide, 6.14, 5.90, 6.40, 0.80,
        "Проверка ответов вынесена на сервер в QuizEngine.php. Клиент не получает эталонные ключи в API-ответе; "
        "повторные попытки и начисление опыта (XP) защищены транзакцией MySQL.",
        pt=9.8, color=ct.LIGHT_MUTED, line_spacing=1.22, name="s10_ac_desc",
    )

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Модуль QuizEngine.php поддерживает 4 типа тестов с моментальной серверной проверкой без утечки "
        "правильных ответов на фронтенд. Всё интегрировано прямо под видеоплеером на странице урока (/lesson)."
    )

    auto_items = [(hdr_title, "fly_right", 20), (lesson_card, "zoom_pop", 60)]
    if lesson_pic:
        auto_items.append((lesson_pic, "fade", 110))
    click1 = [(sh, "float_up", i * 22) for i, sh in enumerate(grid_shapes)] + [
        (anti_cheat, "float_up", 300), (ac_t, "fade", 330), (ac_d, "fade", 350),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 11 (DARK): ЗАЩИТА ДОСТУПА, АККАУНТОВ И ПДН (152-ФЗ + OWASP)
# ==============================================================================

def build_slide_11(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 04 · БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Защита доступа, аккаунтов и персональных данных", 11,
        dark=True, badge_bg=ct.INDIGO_DARK_SOFT, badge_fg=ct.INDIGO_DARK,
    )

    sec_cards = [
        (
            "ХРАНЕНИЕ В РФ", ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, "database", False,
            "Меры 152-ФЗ (Персональные данные)",
            "База MySQL и хранилище файлов разворачиваются полностью на сервере заказчика в РФ (self-hosted). "
            "В публичных эндпоинтах персональные поля скрыты, а критичные действия фиксируются в журнале аудита.",
        ),
        (
            "JWT HS256 + 2FA", ct.LEMON, ct.LEMON_INK, "key", True,
            "Аутентификация и сессии",
            "Защита сессий токенами JWT HS256 в HttpOnly-куках и обязательный второй фактор 2FA TOTP "
            "(Google Authenticator) при входе. Встроены счётчики защиты от брутфорса и автоблокировка.",
        ),
        (
            "LARAVEL POLICIES", ct.EMERALD_DARK_SOFT, ct.EMERALD_DARK, "lock", False,
            "Ролевая модель и доступ (RBAC)",
            "Чёткое разделение 3 ролей: студент, преподаватель, администратор. Авторизация проверяется на уровне "
            "middleware auth:api и доменных политик CourseAccess на каждом из 114 маршрутов.",
        ),
        (
            "A01..A10 МЕРЫ", ct.PINK_DARK_SOFT, ct.PINK_DARK, "shield", False,
            "Безопасность по OWASP Top 10",
            "Системная защита от SQL-инъекций (Eloquent ORM), XSS (экранирование шаблонов и PDF), CSRF, "
            "SSRF (белый список -protocol_whitelist file в ffprobe) и гибкое лимитирование частоты запросов.",
        ),
    ]

    grid_shapes: List[Any] = []
    for idx, (badge, pbg, pfg, ico, ink_ico, title, desc) in enumerate(sec_cards):
        col_i = idx % 2
        row_i = idx // 2
        sx = 0.55 + col_i * (5.98 + 0.27)
        sy = 1.36 + row_i * (2.64 + 0.24)
        sc = cs.add_surface_card(slide, sx, sy, 5.98, 2.64, dark=True, radius=0.07, name=f"s11_sec_{idx+1}")
        sp = cs.add_pill(slide, sx + 0.28, sy + 0.26, 1.56, 0.30, badge, pbg, pfg, pt=8.5, name=f"s11_sp_{idx+1}")
        ico_bg_col = ct.LEMON if ink_ico else (ct.COBALT_DARK if idx == 0 else (ct.EMERALD if idx == 2 else ct.PINK))
        ib, ip = cs.add_icon_badge(slide, sx + 5.26, sy + 0.24, 0.42, ico, ico_bg_col, ink_icon=ink_ico, name=f"s11_ico_{idx+1}")
        st = cs.add_textbox(slide, sx + 0.28, sy + 0.76, 5.38, 0.34, title, pt=14.0, bold=True, color=pfg if not ink_ico else ct.LEMON, name=f"s11_st_{idx+1}")
        sd = cs.add_textbox(slide, sx + 0.28, sy + 1.18, 5.38, 1.24, desc, pt=10.5, color=ct.DARK_MUTED, line_spacing=1.26, name=f"s11_sd_{idx+1}")
        grid_shapes.extend([sc, sp, ib, st, sd])
        if ip:
            grid_shapes.append(ip)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Безопасность контура выстроена от фундамента: хранение ПДн на сервере в РФ (152-ФЗ), "
        "JWT HS256 в HttpOnly-куках + 2FA TOTP, строгие Laravel Policies на каждом API-методе и защита по OWASP Top 10."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(sh, "float_up", 50 + i * 20) for i, sh in enumerate(grid_shapes[:12])]
    click1 = [(sh, "float_up", i * 20) for i, sh in enumerate(grid_shapes[12:])]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 12 (LIGHT): МЕДИАКОНВЕЙЕР HLS AES-128, WHISPER AI И FILESTORAGE
# ==============================================================================

def build_slide_12(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 04 · БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Медиаконвейер HLS AES-128, Whisper AI и защита файлов", 12,
        dark=False, badge_bg=ct.INDIGO_SOFT, badge_fg=ct.INDIGO,
    )

    # Верхняя 3x HD диаграмма 4 этапов медиаконвейера
    pipe_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "media_pipeline_hd.png",
        0.55, 1.28, ct.CONTENT_W, 1.98, name="s12_pipeline_hd",
    )

    # Нижние 2 детальные карточки
    c_left = cs.add_surface_card(slide, 0.55, 3.44, 5.98, 3.42, dark=False, accent_left=ct.COBALT, radius=0.06, name="s12_left")
    p_left = cs.add_pill(slide, 0.80, 3.64, 2.75, 0.28, "VIDEOPIPELINE.PHP · HLS + WHISPER", ct.COBALT_SOFT, ct.COBALT, pt=8.0, name="s12_pl")
    t_left = cs.add_textbox(slide, 0.80, 4.00, 5.45, 0.30, "Конвейер шифрования и субтитров", pt=12.5, bold=True, color=ct.LIGHT_INK, name="s12_tl")
    b_left = cs.add_bullet_list(slide, 0.80, 4.38, 5.45, 2.34, [
        "1. Проверка ffprobe: файл до 2 ГБ инспектируется с -protocol_whitelist file против SSRF (откат на mode=original).",
        "2. Нарезка HLS и AES-128: очередь ProcessVideo режет видео в .ts сегменты и шифрует уникальным ключом video_keys.",
        "3. Локальный Whisper AI: фоновое задание GenerateSubtitles создаёт транскрипт и субтитры без облачных API.",
        "4. Защита выдачи: плейлист, ключ /key/{lesson} (TTL 300 с) и сегменты проверяют CourseAccess и HMAC.",
    ], dark=False, pt=9.5, bullet_color=ct.COBALT, space_after_pt=6.0, name="s12_bl")

    c_right = cs.add_surface_card(slide, 6.80, 3.44, 5.98, 3.42, dark=False, accent_left=ct.PINK, radius=0.06, name="s12_right")
    p_right = cs.add_pill(slide, 7.05, 3.64, 2.40, 0.28, "FILESTORAGE.PHP · ZERO TRUST", ct.PINK_SOFT, ct.PINK, pt=8.0, name="s12_pr")
    t_right = cs.add_textbox(slide, 7.05, 4.00, 5.45, 0.30, "Защита от вредоносных загрузок", pt=12.5, bold=True, color=ct.LIGHT_INK, name="s12_tr")
    b_right = cs.add_bullet_list(slide, 7.05, 4.38, 5.45, 2.34, [
        "Блокировка расширений: запрещены 25 исполняемых форматов (.php, .phtml, .phar, .exe, .sh, .ps1), двойные (report.php.txt) и .htaccess.",
        "Инспекция Magic Bytes: сервер не верит MIME из запроса — сканирует первые 512 байт на PHP-теги, ELF, PE, shebang и PHAR.",
        "Изоляция путей: имя файла генерирует только сервер; хранилище расположено вне public/ в storage/app/files.",
        "Приватная выдача: скачивание материалов и ДЗ происходит строго по временным HMAC-ссылкам FileLinks (3 ч).",
    ], dark=False, pt=9.5, bullet_color=ct.PINK, space_after_pt=6.0, name="s12_br")

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Защита видео и файлов построена по принципу Zero Trust: видео шифруется AES-128 в HLS с ключами на 300 секунд, "
        "субтитры генерирует локальный Whisper, а загружаемые файлы проверяются по первым 512 байтам Magic Bytes."
    )

    auto_items = [(hdr_title, "fly_right", 20)]
    if pipe_pic:
        auto_items.append((pipe_pic, "zoom_pop", 60))
    auto_items.extend([
        (c_left, "float_up", 110), (p_left, "fade", 130), (t_left, "fade", 150), (b_left, "float_up", 170),
    ])
    click1 = [
        (c_right, "float_up", 0), (p_right, "fade", 40), (t_right, "fade", 70), (b_right, "float_up", 100),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 13 (LIGHT): СТАНДАРТЫ БЕЗОПАСНОСТИ И КОНТРОЛЬ КАЧЕСТВА (48 ТЕСТОВ)
# ==============================================================================

def build_slide_13(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 04 · БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Соответствие стандартам безопасности и контроль качества", 13,
        dark=False, badge_bg=ct.INDIGO_SOFT, badge_fg=ct.INDIGO,
    )

    cols = [
        {
            "badge": "ЛОКАЛИЗАЦИЯ В РФ", "pbg": ct.COBALT_SOFT, "pfg": ct.COBALT,
            "title": "Меры защиты по 152-ФЗ",
            "rows": [
                ("Хранение данных в РФ", "База MySQL и файловое хранилище разворачиваются на сервере заказчика без зарубежного SaaS."),
                ("Технические меры и оговорки", "Свой WebRTC и российские STUN-серверы; для полного комплаенса школа добавляет чекбокс согласия."),
                ("Минимизация и аудит", "Доступ к ПДн разграничен по ролям, в публичных API поля скрыты, действия пишутся в таблицу Audit."),
            ],
        },
        {
            "badge": "ВЕБ-БЕЗОПАСНОСТЬ", "pbg": ct.EMERALD_SOFT, "pfg": ct.EMERALD,
            "title": "OWASP Top 10 · Практика защиты",
            "rows": [
                ("A01 · Access Control", "Laravel Policies, проверка CourseAccess и сверка активной роли по БД на каждом API-запросе."),
                ("A03 / A10 · Injection и SSRF", "ORM Eloquent + FormRequest, экранирование PDF, запрет сети в Dompdf и белый список ffprobe."),
                ("A05 / A06 · Конфиг и апгрейд", "Лимиты JSON, AtomicThrottle. Baseline PHP 7.4 / Laravel 8 запланирован к апгрейду в Q1–Q2."),
            ],
        },
        {
            "badge": "КАЧЕСТВО И НАДЁЖНОСТЬ", "pbg": ct.INDIGO_SOFT, "pfg": ct.INDIGO,
            "title": "Тестирование и CI-конвейер",
            "rows": [
                ("48 автотестов PHPUnit", "10 тестовых файлов: 18 Feature-тестов (ApiSmoke, Access, CertificateFlow) и 30 Unit-тестов (Quiz, Files, Hub)."),
                ("Статический анализ и CI", "Конвейер GitHub Actions (.github/workflows/ci.yml): синтаксис php -l, PHPUnit и PHPStan Level 5."),
                ("Предсказуемость схемы", "Идемпотентность выпуска дипломов и учёта посещаемости, автосверка БД через skillup:schema-diff."),
            ],
        },
    ]

    col_shapes: List[Any] = []
    for c_idx, c in enumerate(cols):
        cx = 0.55 + c_idx * (3.91 + 0.25)
        main_card = cs.add_surface_card(slide, cx, 1.36, 3.91, 5.48, dark=False, accent_top=c["pfg"], radius=0.06, name=f"s13_col_{c_idx+1}")
        cp = cs.add_pill(slide, cx + 0.20, 1.56, 1.85, 0.26, c["badge"], c["pbg"], c["pfg"], pt=8.0, name=f"s13_cp_{c_idx+1}")
        ctit = cs.add_textbox(slide, cx + 0.20, 1.92, 3.51, 0.34, c["title"], pt=12.2, bold=True, color=ct.LIGHT_INK, name=f"s13_ct_{c_idx+1}")
        col_shapes.extend([main_card, cp, ctit])

        for r_idx, (r_title, r_desc) in enumerate(c["rows"]):
            ry = 2.40 + r_idx * (1.36 + 0.14)
            rc = cs.add_surface_card(slide, cx + 0.20, ry, 3.51, 1.36, dark=False, fill_color=ct.LIGHT_SOFT, border_color=ct.LIGHT_BORDER, radius=0.07, name=f"s13_r_{c_idx+1}_{r_idx+1}")
            rt = cs.add_textbox(slide, cx + 0.34, ry + 0.14, 3.23, 0.26, r_title, pt=10.5, bold=True, color=c["pfg"], name=f"s13_rt_{c_idx+1}_{r_idx+1}")
            rd = cs.add_textbox(slide, cx + 0.34, ry + 0.44, 3.23, 0.80, r_desc, pt=9.2, color=ct.LIGHT_INK, line_spacing=1.18, name=f"s13_rd_{c_idx+1}_{r_idx+1}")
            col_shapes.extend([rc, rt, rd])

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Инженерная зрелость кода подтверждена 48 автотестами PHPUnit (18 Feature + 30 Unit), "
        "статическим анализатором PHPStan Level 5 в GitHub Actions CI и строгим аудитом по 152-ФЗ и OWASP Top 10."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(sh, "float_up", 40 + i * 14) for i, sh in enumerate(col_shapes[:24])]
    click1 = [(sh, "float_up", i * 16) for i, sh in enumerate(col_shapes[24:])]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 14 (LIGHT): ЭКОНОМИКА ВНЕДРЕНИЯ И СРОК ОКУПАЕМОСТИ (TCO)
# ==============================================================================

def build_slide_14(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 05 · БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Экономика внедрения и срок окупаемости", 14,
        dark=False, badge_bg=ct.LEMON, badge_fg=ct.LEMON_INK,
    )

    # 2 чистые белые карточки со светлыми графиками (без дублирования заголовков графиков)
    tco_card, tco_pic = cs.add_mockup_frame(
        slide, 0.55, 1.32, 5.98, 3.92,
        ct.HD_DIR / "chart_tco_light.png",
        dark=False, border_color=ct.LIGHT_BORDER, name="s14_tco_card",
    )
    pay_card, pay_pic = cs.add_mockup_frame(
        slide, 6.80, 1.32, 5.98, 3.92,
        ct.HD_DIR / "chart_payback_light.png",
        dark=False, border_color=ct.LIGHT_BORDER, name="s14_pay_card",
    )

    # 3 нижние белые KPI-карточки (кликовый reveal, без конфликта с Morph)
    kpis = cs.add_kpi_strip(slide, [
        {"val": "-82%", "title": "Экономия на инфраструктуре", "desc": "135 тыс. ₽/год вместо ~760 тыс. ₽ за SaaS LMS + ВКС + видео", "color": ct.EMERALD, "tag": "s14_kpi_1"},
        {"val": "6,7 мес.", "title": "Окупаемость внедрения (TCO)", "desc": "Экономия 625 тыс. ₽/год (~52 тыс./мес.) покрывает старт 350 тыс.", "color": ct.COBALT, "tag": "s14_kpi_2"},
        {"val": "+257%", "title": "Чистый ROI за 24 месяца", "desc": "Чистый эффект +900 тыс. ₽ за 2 года; эквивалентно ~36 курсам", "color": ct.LEMON_INK, "tag": "s14_kpi_3"},
    ], y=5.38, h=1.28, dark=False, gap=0.22, morph_tags=False)

    # Примечание модели
    note = cs.add_textbox(
        slide, 0.55, 6.74, 12.23, 0.24,
        "* Расчёт для учебного центра на 150–300 активных студентов (РФ): SaaS 760 тыс. vs SkillUp 135 тыс. ₽/год. Стартовый бюджет внедрения — 350 тыс. ₽.",
        pt=8.2, color=ct.LIGHT_MUTED, name="s14_footnote",
    )

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Финансовое обоснование внедрения для центра на 150–300 студентов: "
        "стоимость владения падает на 82% (с 760 до 135 тыс. ₽/год), окупаемость наступает на 6,7 месяце, ROI за 24 мес. составляет +257%."
    )

    auto_items = [(hdr_title, "fly_right", 20), (tco_card, "zoom_pop", 60), (pay_card, "zoom_pop", 100)]
    if tco_pic:
        auto_items.append((tco_pic, "fade", 110))
    if pay_pic:
        auto_items.append((pay_pic, "fade", 140))
    click1 = [(k, "float_up", i * 50) for i, k in enumerate(kpis)] + [(note, "fade", 180)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 15 (LIGHT): ДОРОЖНАЯ КАРТА РАЗВИТИЯ (12–18 МЕСЯЦЕВ)
# ==============================================================================

def build_slide_15(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 05 · БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Дорожная карта развития платформы (12–18 месяцев)", 15,
        dark=False, badge_bg=ct.LEMON, badge_fg=ct.LEMON_INK,
    )

    quarters = [
        (
            "Q1 · 1–3 МЕС", ct.COBALT_SOFT, ct.COBALT, "Стабилизация и рост",
            [
                "Апгрейд стека: PHP 8.2 + Laravel 11 + PostgreSQL 16 (опционально)",
                "Redis 7 для очередей, кэша и веб-сокетов Workerman",
                "Поддержка внешнего S3-хранилища для видеолекций",
            ],
        ),
        (
            "Q2 · 4–6 МЕС", ct.EMERALD_SOFT, ct.EMERALD, "Медиасервер и связь",
            [
                "Масштабирование WebRTC SFU до 1000 участников онлайн",
                "Адаптивный битрейт (ABR) для стабильной работы в слабых сетях",
                "Интерактивная доска для совместного рисования на вебинаре",
            ],
        ),
        (
            "Q3 · 7–12 МЕС", ct.PINK_SOFT, ct.PINK, "Монетизация и комплаенс",
            [
                "Интеграция приёма оплат: СБП, ЮKassa, Т-Банк",
                "Автогенерация оферт и чекбоксов согласий по 152-ФЗ",
                "Офлайн-PWA и мобильное приложение для студентов",
            ],
        ),
        (
            "Q4 · 13–18 МЕС", ct.LEMON, ct.LEMON_INK, "Интеллектуальные сервисы",
            [
                "AI-тьютор для помощи по материалам на базе локальной LLM",
                "Суммаризация вебинаров по транскрипции Whisper AI",
                "Предиктивная аналитика риска отчисления студентов",
            ],
        ),
    ]

    q_shapes: List[Any] = []
    for idx, (qtag, pbg, pfg, qtitle, qitems) in enumerate(quarters):
        qx = 0.55 + idx * (2.91 + 0.197)
        qc = cs.add_surface_card(slide, qx, 1.36, 2.91, 4.54, dark=False, accent_top=ct.LEMON if idx == 3 else pfg, radius=0.06, name=f"s15_q_{idx+1}")
        qp = cs.add_pill(slide, qx + 0.18, 1.54, 1.44, 0.28, qtag, pbg, pfg, pt=8.5, auto_w=False, name=f"s15_qp_{idx+1}")
        qt = cs.add_textbox(slide, qx + 0.18, 1.90, 2.55, 0.44, qtitle, pt=11.0, bold=True, color=ct.LIGHT_INK, name=f"s15_qt_{idx+1}")
        q_shapes.extend([qc, qp, qt])

        for m_idx, item_txt in enumerate(qitems):
            my = 2.42 + m_idx * (1.02 + 0.14)
            mc = cs.add_surface_card(slide, qx + 0.18, my, 2.55, 1.02, dark=False, fill_color=ct.LIGHT_SOFT, border_color=ct.LIGHT_BORDER, radius=0.07, name=f"s15_m_{idx+1}_{m_idx+1}")
            mt = cs.add_textbox(slide, qx + 0.30, my + 0.16, 2.31, 0.72, f"•  {item_txt}", pt=9.2, color=ct.LIGHT_INK, line_spacing=1.18, name=f"s15_mt_{idx+1}_{m_idx+1}")
            q_shapes.extend([mc, mt])

    # Нижняя плашка инженерного задела (на уровне архитектурной преемственности)
    res_card = cs.add_surface_card(
        slide, 0.55, 6.08, 12.23, 0.76, dark=False,
        fill_color=ct.COBALT_SOFT, border_color=ct.COBALT, border_pt=1.1,
        radius=0.08, name="s15_reserve_card",
    )
    res_pill = cs.add_pill(slide, 0.76, 6.31, 1.95, 0.30, "ИНЖЕНЕРНЫЙ ЗАДЕЛ", ct.COBALT, ct.WHITE, pt=8.2, name="s15_res_pill")
    res_txt = cs.add_textbox(
        slide, 2.88, 6.22, 9.68, 0.48,
        "Задел в коде уже заложен: драйвер FileStorage готов к S3, транскрибация Whisper работает в GenerateSubtitles, схема масштабирования WebinarHub спроектирована.",
        pt=10.0, bold=True, color=ct.LIGHT_INK, name="s15_res_txt",
    )

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Чёткая дорожная карта на 12–18 месяцев: в Q1 переводим стек на PHP 8.2 / Laravel 11 / Redis и S3, "
        "далее расширяем SFU до 1000 слушателей, подключаем СБП/ЮKassa и локального AI-тьютора на базе уже работающего Whisper."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(sh, "float_up", 40 + i * 14) for i, sh in enumerate(q_shapes[:18])]
    click1 = [(sh, "float_up", i * 14) for i, sh in enumerate(q_shapes[18:])] + [
        (res_card, "float_up", 280), (res_pill, "zoom_pop", 310), (res_txt, "fade", 330),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 16 (DARK): ИТОГИ ЗАЩИТЫ ПРОЕКТА
# ==============================================================================

def build_slide_16(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, fallback="push_left")

    # Логотип Skill + Lemon Up слева сверху (ровно по левой направляющей 0.55")
    ct.add_brand_logo(slide, x=0.55, y=0.40, dark=True, morph=True, scale=1.25, align_left=True)

    # Пилл справа сверху
    cs.add_pill(
        slide, 10.30, 0.42, 2.48, 0.32,
        "ИТОГИ ЗАЩИТЫ ПРОЕКТА",
        ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, pt=8.5, auto_w=False, name="!!act_badge",
    )

    tb_title = slide.shapes.add_textbox(Inches(0.55), Inches(1.00), Inches(12.20), Inches(1.22))
    tb_title.name = "s16_hero_title"
    tf = tb_title.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    for idx, (txt_line, clr) in enumerate([
        ("SkillUp — готовая российская LMS", ct.DARK_INK),
        ("с защитой контента, вебинарами и быстрой окупаемостью", ct.LEMON),
    ]):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = 1.10
        r = p.add_run()
        r.text = txt_line
        r.font.name = ct.FONT_TITLE
        r.font.size = Pt(24.0)
        r.font.bold = True
        r.font.color.rgb = clr

    pillars = [
        ("01 · Платформа", "Единый self-hosted стек на Laravel 8 + React 18 + MySQL (114 API /v1/*, 38 табл.) без SaaS-привязки.", "Laravel · React · MySQL", ct.COBALT_LIGHT_TXT),
        ("02 · Студент", "Бесшовный путь от регистрации и каталога до XP-рейтинга и PDF-сертификата с QR-проверкой.", "JWT · XP · QR А4", ct.EMERALD_DARK),
        ("03 · Интерактив", "Встроенный WebRTC (Workerman WS), антифлуд-чат, 4 типа тестов, практикумы и Whisper AI.", "WS :5002 · QuizEngine", ct.PINK_DARK),
        ("04 · Надёжность", "JWT HS256, 2FA TOTP, Policies, видео HLS AES-128, Magic Bytes, меры 152-ФЗ и 48 тестов.", "AES-128 · 152-ФЗ · CI", ct.INDIGO_DARK),
        ("05 · Экономика", "Снижение TCO на 82%, окупаемость внедрения за 6,7 мес. (ROI +257% за 24 мес.) и план на 18 мес.", "-82% TCO · 6,7 мес.", ct.LEMON),
    ]
    p_shapes: List[Any] = []
    for idx, (ptit, pdesc, pfoot, pcol) in enumerate(pillars):
        px = 0.55 + idx * (2.31 + 0.17)
        pc = cs.add_surface_card(slide, px, 2.34, 2.31, 2.66, dark=True, accent_top=pcol, radius=0.07, name=f"s16_pil_{idx+1}")
        pt_b = cs.add_textbox(slide, px + 0.18, 2.54, 1.95, 0.30, ptit, pt=12.0, bold=True, color=pcol, name=f"s16_pt_{idx+1}")
        pd_b = cs.add_textbox(slide, px + 0.18, 2.94, 1.95, 1.46, pdesc, pt=9.5, color=ct.DARK_INK, line_spacing=1.22, name=f"s16_pd_{idx+1}")
        pf_b = cs.add_textbox(slide, px + 0.18, 4.54, 1.95, 0.28, pfoot, pt=8.5, bold=True, color=ct.DARK_MUTED, font_name=ct.FONT_MONO, name=f"s16_pf_{idx+1}")
        p_shapes.extend([pc, pt_b, pd_b, pf_b])

    # Фирменный кобальтовый CTA-баннер с лимонной кнопкой
    cta_banner = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(5.32), Inches(12.23), Inches(1.38))
    cta_banner.name = "!!cta_banner"
    cs.style_card_shape(cta_banner, fill_color=ct.COBALT, border_color=None, radius=0.08)

    cta_t = cs.add_textbox(
        slide, 0.88, 5.50, 8.20, 0.52,
        "Спасибо за внимание! Готов ответить на вопросы комиссии.",
        pt=17.0, bold=True, color=ct.WHITE, name="s16_cta_title",
    )
    cta_s = cs.add_textbox(
        slide, 0.88, 6.06, 8.20, 0.34,
        "Автономная сборка · Open Server 5.4.3 / Linux · PHP 7.4 / Laravel 8 · MySQL 5.7+ · React 18 SPA",
        pt=10.5, color=ct.COBALT_SOFT, name="s16_cta_sub",
    )
    cta_btn = cs.add_pill(
        slide, 9.48, 5.70, 2.96, 0.62,
        "SKILLUP · /HEALTH = OK",
        ct.LEMON, ct.LEMON_INK, pt=11.0, bold=True, auto_w=False, name="s16_cta_btn",
    )

    ct.add_footer(slide, scene_num=16, dark=True)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Итоговый слайд защиты: 5 столпов SkillUp (Платформа, Студент, Интерактив, Надёжность и Экономика). "
        "Система полностью собрана, протестирована 48 автотестами и готова к вопросам государственной аттестационной комиссии."
    )

    auto_items = [(tb_title, "fly_right", 20)] + [(sh, "float_up", 50 + i * 18) for i, sh in enumerate(p_shapes)]
    click1 = [(cta_t, "float_up", 0), (cta_s, "fade", 60), (cta_btn, "zoom_pop", 120)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


def create_scene(scene_idx: int, prs: Presentation) -> Any:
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
    if scene_idx not in builders:
        raise ValueError(f"Scene {scene_idx} not in p2 (9..16)")
    return builders[scene_idx](prs)
