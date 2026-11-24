"""
cinema_v2_scenes_p1.py
======================
Сцены 01–08 для SkillUp Cinema v2 (100% ДНК бренда SkillUp, Light/Dark ритм,
3x Hi-DPI графика Playwright + реальные скриншоты продукта + нативная кинематика).
"""

from __future__ import annotations

import json
from typing import Any, List, Tuple

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph
import cinema_v2_motion as motion


def _hex_to_rgb(hx: str) -> RGBColor:
    h = hx.lstrip("#")
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


# ==============================================================================
# СЛАЙД 01 (DARK): ТИТУЛЬНАЯ ВИТРИНА SKILLUP
# ==============================================================================

def build_slide_01(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_standard_transition(slide, kind="fade", spd="med")

    # Логотип в левом верхнем углу (выровнен точно по левой направляющей 0.55")
    logo_s, logo_u = ct.add_brand_logo(slide, x=0.55, y=0.40, dark=True, morph=True, scale=1.28, align_left=True)

    # Пилл акта
    act_pill = cs.add_pill(
        slide, 0.55, 0.96, 4.20, 0.30,
        "ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · ЗАЩИТА ПРОЕКТА",
        ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, pt=8.5, bold=True, name="!!act_badge",
    )

    # Главный заголовок
    tb_title = slide.shapes.add_textbox(Inches(0.55), Inches(1.40), Inches(5.90), Inches(2.00))
    tb_title.name = "s01_hero_title"
    tf = tb_title.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    for idx, (line, clr) in enumerate([
        ("SkillUp — удобное", ct.DARK_INK),
        ("онлайн-образование", ct.DARK_INK),
        ("с защищённым доступом", ct.LEMON),
    ]):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = 1.06
        r = p.add_run()
        r.text = line
        r.font.name = ct.FONT_TITLE
        r.font.size = Pt(28.5)
        r.font.bold = True
        r.font.color.rgb = clr

    tb_sub = cs.add_textbox(
        slide, 0.55, 3.44, 5.75, 1.18,
        "Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC-вебинары, "
        "защищённое HLS AES-128 видео, автопроверка знаний и PDF-сертификаты с QR-верификацией.",
        pt=12.0, bold=False, color=ct.DARK_MUTED, line_spacing=1.28, name="s01_hero_sub",
    )

    # Фирменный мотив «4 ступени роста SkillUp» + бейдж деплоя
    steps = cs.add_steps_motif(slide, 0.55, 4.72, scale=0.82, name="s01_steps")
    deploy_pill = cs.add_pill(
        slide, 1.80, 4.92, 3.60, 0.34,
        "PHP 7.4 · Laravel 8 · React 18 · MySQL",
        ct.DARK_SOFT, ct.DARK_INK, pt=9.0, bold=True,
        border_color=ct.DARK_BORDER, name="s01_stack_pill",
    )

    # Справа — реальный скриншот тёмной главной страницы сайта
    mock_card, mock_pic = cs.add_mockup_frame(
        slide, 6.62, 0.42, 6.16, 4.86,
        ct.ASSETS_DIR / "mockup_landing_dark.png",
        dark=True, border_color=ct.DARK_BORDER, name="s01_mockup_card",
    )

    # 4 нижние KPI-карточки (сквозные !!kpi_card_1..4)
    kpis = cs.add_kpi_strip(slide, [
        {"val": "114", "title": "API-маршрутов /v1/*", "desc": "22 контроллера Laravel 8, DTO и Policies", "color": ct.COBALT_LIGHT_TXT, "tag": "!!kpi_card_1"},
        {"val": "38", "title": "таблиц базы данных", "desc": "MySQL 5.7+ / 8.0, ключи UUIDv7 и индексы", "color": ct.LEMON, "tag": "!!kpi_card_2"},
        {"val": "AES-128", "title": "шифрование видео", "desc": "Поток HLS + подписанные ключи TTL 300с", "color": ct.EMERALD_DARK, "tag": "!!kpi_card_3"},
        {"val": "0 ₽", "title": "на лицензии ВКС", "desc": "Свой WebRTC поверх Workerman WS (:5002)", "color": ct.PINK_DARK, "tag": "!!kpi_card_4"},
    ], y=5.56, h=1.28, dark=True, gap=0.18, morph_tags=True)

    ct.add_footer(slide, scene_num=1, dark=True)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Приветствие комиссии. Представляем SkillUp — автономную отечественную LMS-платформу "
        "полного цикла (PHP 7.4, Laravel 8, React 18 SPA, MySQL 5.7+/8.0, Workerman WS :5002). "
        "114 API-маршрутов, 38 таблиц БД, видео HLS AES-128 и встроенные вебинары без затрат на Zoom."
    )

    auto_items = [
        (logo_s, "fade", 0),
        (logo_u, "zoom_pop", 30),
        (act_pill, "float_up", 60),
        (tb_title, "fly_right", 90),
        (tb_sub, "float_up", 140),
        (deploy_pill, "float_up", 180),
        (mock_card, "zoom_pop", 120),
    ] + [(st, "float_up", 160 + i * 45) for i, st in enumerate(steps)]
    if mock_pic is not None:
        auto_items.append((mock_pic, "fade", 160))

    click1 = [(k, "float_up", i * 55) for i, k in enumerate(kpis)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 02 (LIGHT): СТРУКТУРА ПРЕЗЕНТАЦИИ — 5 БЛОКОВ
# ==============================================================================

def build_slide_02(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 01 · СТРУКТУРА ПРЕЗЕНТАЦИИ",
        "Пять ключевых блоков презентации SkillUp", 2, dark=False,
    )

    blocks = [
        {
            "num": "01", "rng": "Слайды 3–4", "icon": "layers", "col": ct.COBALT, "bg": ct.COBALT_SOFT,
            "title": "Обзор платформы и миссия",
            "desc": "Формулировка миссии, решение проблем типовых SaaS LMS, ролевая модель и 4-слойная архитектура системы.",
        },
        {
            "num": "02", "rng": "Слайды 5–7", "icon": "users", "col": ct.EMERALD, "bg": ct.EMERALD_SOFT,
            "title": "Путь студента",
            "desc": "Этапы от регистрации с капчей и каталога курсов до кабинета, трекинга прогресса, XP-рейтинга и PDF-сертификата с QR.",
        },
        {
            "num": "03", "rng": "Слайды 8–10", "icon": "video", "col": ct.PINK, "bg": ct.PINK_SOFT,
            "title": "Интерактивные технологии",
            "desc": "Живые вебинары на своём WebRTC-сигналинге (Workerman WS), антифлуд-чат, опросы и QuizEngine (4 типа тестов).",
        },
        {
            "num": "04", "rng": "Слайды 11–13", "icon": "shield", "col": ct.INDIGO, "bg": ct.INDIGO_SOFT,
            "title": "Надёжность и безопасность",
            "desc": "JWT HS256 + 2FA TOTP, RBAC Policies, шифрование видео HLS AES-128, проверка Magic Bytes, 152-ФЗ, OWASP и 48 автотестов.",
        },
        {
            "num": "05", "rng": "Слайды 14–15", "icon": "trending", "col": ct.LEMON_INK, "bg": ct.LEMON,
            "title": "Окупаемость и развитие",
            "desc": "Сравнение TCO (-82% затрат к SaaS), точка окупаемости 6,7 мес. (ROI +257% за 24 мес.) и дорожная карта на 12–18 мес.",
        },
    ]

    cards: List[Any] = []
    # Верхний ряд: 3 карточки (x=0.55, 4.71, 8.87; w=3.91, h=2.56)
    for i in range(3):
        b = blocks[i]
        cx = 0.55 + i * (3.91 + 0.25)
        cy, cw, ch = 1.40, 3.91, 2.54
        card = cs.add_surface_card(
            slide, cx, cy, cw, ch, dark=False,
            accent_left=ct.LEMON if b["num"] == "05" else b["col"],
            radius=0.07, name=f"s02_block_{i+1}",
        )
        p_num = cs.add_pill(slide, cx + 0.24, cy + 0.22, 0.52, 0.28, b["num"], b["bg"], b["col"], pt=9.5, auto_w=False, name=f"s02_num_{i+1}")
        p_rng = cs.add_pill(slide, cx + cw - 1.38, cy + 0.22, 1.16, 0.28, b["rng"], ct.LIGHT_SOFT, ct.LIGHT_MUTED, pt=8.5, auto_w=False, name=f"s02_rng_{i+1}")
        ico_bg, ico_pic = cs.add_icon_badge(slide, cx + 0.88, cy + 0.20, 0.34, b["icon"], b["col"], ink_icon=False, name=f"s02_ico_{i+1}")
        tb_t = cs.add_textbox(slide, cx + 0.24, cy + 0.70, cw - 0.44, 0.42, b["title"], pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s02_bt_{i+1}")
        tb_d = cs.add_textbox(slide, cx + 0.24, cy + 1.18, cw - 0.44, 1.18, b["desc"], pt=10.5, bold=False, color=ct.LIGHT_MUTED, line_spacing=1.25, name=f"s02_bd_{i+1}")
        cards.extend([card, p_num, p_rng, ico_bg, tb_t, tb_d])
        if ico_pic:
            cards.append(ico_pic)

    # Нижний ряд: 2 карточки по центру (w=5.00, h=2.54, gap=0.40)
    for j in range(2):
        b = blocks[3 + j]
        cx = 1.465 + j * (5.00 + 0.40)
        cy, cw, ch = 4.20, 5.00, 2.54
        is_lemon = (b["num"] == "05")
        card = cs.add_surface_card(
            slide, cx, cy, cw, ch, dark=False,
            accent_left=ct.LEMON if is_lemon else b["col"],
            radius=0.07, name=f"s02_block_{4+j}",
        )
        p_num = cs.add_pill(slide, cx + 0.24, cy + 0.22, 0.52, 0.28, b["num"], b["bg"], b["col"], pt=9.5, auto_w=False, name=f"s02_num_{4+j}")
        p_rng = cs.add_pill(slide, cx + cw - 1.44, cy + 0.22, 1.22, 0.28, b["rng"], ct.LIGHT_SOFT, ct.LIGHT_MUTED, pt=8.5, auto_w=False, name=f"s02_rng_{4+j}")
        ico_bg, ico_pic = cs.add_icon_badge(
            slide, cx + 0.88, cy + 0.20, 0.34, b["icon"],
            ct.LEMON if is_lemon else b["col"], ink_icon=is_lemon, name=f"s02_ico_{4+j}",
        )
        tb_t = cs.add_textbox(slide, cx + 0.24, cy + 0.70, cw - 0.44, 0.42, b["title"], pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s02_bt_{4+j}")
        tb_d = cs.add_textbox(slide, cx + 0.24, cy + 1.18, cw - 0.44, 1.18, b["desc"], pt=10.5, bold=False, color=ct.LIGHT_MUTED, line_spacing=1.25, name=f"s02_bd_{4+j}")
        cards.extend([card, p_num, p_rng, ico_bg, tb_t, tb_d])
        if ico_pic:
            cards.append(ico_pic)

    slide.notes_slide.notes_text_frame.text = (
        "Навигация по защите: 5 логических блоков — от миссии и 4-слойной архитектуры до пути студента, "
        "интерактивного WebRTC/QuizEngine, безопасности по 152-ФЗ/OWASP и расчёта окупаемости TCO."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(el, "float_up", 60 + idx * 18) for idx, el in enumerate(cards[:18])]
    click1 = [(el, "float_up", idx * 20) for idx, el in enumerate(cards[18:])]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 03 (LIGHT): МИССИЯ И ЦЕННОСТНОЕ ПРЕДЛОЖЕНИЕ
# ==============================================================================

def build_slide_03(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 01 · БЛОК 01 · ОБЗОР ПЛАТФОРМЫ",
        "Миссия и ценностное предложение SkillUp", 3, dark=False,
    )

    # Левая колонка: Миссия + Сравнение + 3 Роли
    banner = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(1.34), Inches(6.80), Inches(1.40))
    banner.name = "!!cta_banner"
    cs.style_card_shape(banner, fill_color=ct.COBALT, border_color=None, radius=0.08)

    m_pill = cs.add_pill(slide, 0.78, 1.48, 2.00, 0.28, "МИССИЯ ПЛАТФОРМЫ", ct.LEMON, ct.LEMON_INK, pt=8.5, name="s03_mission_pill")
    m_txt = cs.add_textbox(
        slide, 0.78, 1.84, 6.36, 0.78,
        "Удобное онлайн-образование с защищённым доступом — единая среда без утечки контента и зависимости от внешних ВКС.",
        pt=13.0, bold=True, color=ct.WHITE, line_spacing=1.22, name="s03_mission_txt",
    )

    # Сравнение: Проблемы типовых LMS vs Решение SkillUp
    c_prob = cs.add_surface_card(slide, 0.55, 2.86, 3.30, 2.40, dark=False, border_color=ct.LIGHT_BORDER, name="s03_card_prob")
    p_prob = cs.add_pill(slide, 0.75, 3.00, 2.20, 0.27, "ПРОБЛЕМЫ ТИПОВЫХ LMS", ct.PINK_SOFT, ct.PINK, pt=8.0, name="s03_pill_prob")
    b_prob = cs.add_bullet_list(slide, 0.75, 3.34, 2.94, 1.84, [
        "Разрозненный стек: LMS + ВКС + видео",
        "Блокировки и оплата зарубежных ВКС",
        "Скачивание платных видео по прямой ссылке",
        "Ежемесячные SaaS-комиссии за учеников",
    ], dark=False, pt=8.9, bullet_color=ct.PINK, space_after_pt=2.5, name="s03_bul_prob")

    c_sol = cs.add_surface_card(slide, 4.05, 2.86, 3.30, 2.40, dark=False, border_color=ct.EMERALD, border_pt=1.2, name="s03_card_sol")
    p_sol = cs.add_pill(slide, 4.25, 3.00, 1.80, 0.27, "РЕШЕНИЕ SKILLUP", ct.EMERALD_SOFT, ct.EMERALD, pt=8.0, name="s03_pill_sol")
    b_sol = cs.add_bullet_list(slide, 4.25, 3.34, 2.94, 1.84, [
        "Единое окно: уроки, чат, тесты, практика",
        "Свой WebRTC поверх WS (STUN РФ; TURN)",
        "HLS AES-128 + HMAC-ссылки и водяной знак",
        "Полное владение (self-hosted) и свой бренд",
    ], dark=False, pt=8.9, bullet_color=ct.EMERALD, space_after_pt=2.5, name="s03_bul_sol")

    # 3 Ролевые карточки снизу слева
    roles = [
        ("STUDENT", "Студент", "Курсы, эфиры, тесты, задания, XP и сертификаты", ct.COBALT),
        ("TEACHER", "Преподаватель", "Конструктор курсов, вебинары, проверка работ", ct.EMERALD),
        ("ADMIN", "Администратор", "Роли RBAC, аудит доступа, сброс 2FA и заявки", ct.PINK),
    ]
    role_shapes: List[Any] = []
    for idx, (rk, rt, rd, rc) in enumerate(roles):
        rx = 0.55 + idx * (2.14 + 0.19)
        rcard = cs.add_surface_card(slide, rx, 5.42, 2.14, 1.44, dark=False, accent_top=rc, radius=0.07, name=f"s03_role_{idx+1}")
        rk_tb = cs.add_textbox(slide, rx + 0.16, 5.56, 1.82, 0.20, rk, pt=8.0, bold=True, color=rc, name=f"s03_rk_{idx+1}")
        rt_tb = cs.add_textbox(slide, rx + 0.16, 5.78, 1.82, 0.28, rt, pt=11.5, bold=True, color=ct.LIGHT_INK, name=f"s03_rt_{idx+1}")
        rd_tb = cs.add_textbox(slide, rx + 0.16, 6.08, 1.82, 0.70, rd, pt=8.8, color=ct.LIGHT_MUTED, line_spacing=1.18, name=f"s03_rd_{idx+1}")
        role_shapes.extend([rcard, rk_tb, rt_tb, rd_tb])

    # Правая витрина с реальным светлым лендингом сайта
    right_card, right_pic = cs.add_mockup_frame(
        slide, 7.58, 1.34, 5.20, 5.52,
        ct.ASSETS_DIR / "mockup_landing_light.png",
        dark=False, top_title="Промо-витрина и точка входа студента",
        border_color=ct.LIGHT_BORDER, name="s03_right_showcase",
    )
    # Подправим высоту картинки, чтобы аккуратно разместить нижний инфо-бокс внутри витрины
    if right_pic is not None:
        right_pic.top = Inches(1.80)
        right_pic.height = Inches(3.52)
        # Пропорционально пересчитаем ширину (1248/859 = 1.4528)
        new_w = 3.52 * (1248.0 / 859.0)
        if new_w > 4.86:
            new_w = 4.86
            right_pic.height = Inches(new_w / (1248.0 / 859.0))
        right_pic.width = Inches(new_w)
        right_pic.left = Inches(7.58 + (5.20 - new_w) / 2.0)

    info_box = cs.add_surface_card(slide, 7.78, 5.48, 4.80, 1.20, dark=False, fill_color=ct.LIGHT_SOFT, border_color=ct.LIGHT_BORDER, name="s03_info_box")
    info_bul = cs.add_bullet_list(slide, 7.94, 5.58, 4.48, 1.02, [
        "Автономная поставка: единый домен для React SPA и API /v1/*",
        "Светлая и тёмная темы интерфейса с мгновенным переключением",
        "Быстрый запуск на Open Server 5.4.3 (Windows) или Linux",
    ], dark=False, pt=9.0, bullet_color=ct.COBALT, space_after_pt=3.0, name="s03_info_bul")

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Миссия SkillUp: объединить курсы, вебинары, тесты и защиту контента на собственном сервере школы. "
        "Убираем комиссии SaaS, риск отключения Zoom и пиратство видео. Справа — живой светлый лендинг платформы."
    )

    auto_items = [
        (hdr_title, "fly_right", 20),
        (m_pill, "zoom_pop", 40), (m_txt, "float_up", 60),
        (c_prob, "float_up", 90), (p_prob, "fade", 110), (b_prob, "float_up", 130),
        (c_sol, "float_up", 110), (p_sol, "fade", 130), (b_sol, "float_up", 150),
        (right_card, "zoom_pop", 120), (info_box, "float_up", 180), (info_bul, "float_up", 200),
    ]
    if right_pic:
        auto_items.append((right_pic, "fade", 150))

    click1 = [(rs, "float_up", i * 25) for i, rs in enumerate(role_shapes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 04 (LIGHT): 4-СЛОЙНАЯ АРХИТЕКТУРА И СТЕК
# ==============================================================================

def build_slide_04(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 01 · БЛОК 01 · ОБЗОР ПЛАТФОРМЫ",
        "4-слойная архитектура и технологический стек", 4, dark=False,
    )

    layers = [
        {
            "pill": "СЛОЙ 1 · КЛИЕНТ И UX", "num": "01", "icon": "code", "col": ct.COBALT, "bg": ct.COBALT_SOFT,
            "items": [
                "React 18 + TypeScript + Vite SPA: бандл в public/assets/, светлая и тёмная темы, адаптив 375–2560 px.",
                "Промо-витрины landing.html и landing2.html: каталог, спикеры, заявки с капчей.",
                "WebRTC-модуль public/webinar-rtc.js: видео, экран, опросы и запись .webm.",
            ],
        },
        {
            "pill": "СЛОЙ 2 · ЯДРО И API", "num": "02", "icon": "server", "col": ct.EMERALD, "bg": ct.EMERALD_SOFT,
            "items": [
                "Laravel 8 · PHP 7.4 · 114 API: 22 контроллера, FormRequest валидация, ApiResponse и Policies.",
                "Сервисы и движки: QuizEngine, CertificatePdf, FileStorage, TwoFactorService.",
                "Защита доступа: JWT HS256 (HttpOnly), auth:api, 2FA TOTP, CourseAccess.",
            ],
        },
        {
            "pill": "СЛОЙ 3 · REAL-TIME И ОЧЕРЕДИ", "num": "03", "icon": "zap", "col": ct.PINK, "bg": ct.PINK_SOFT,
            "items": [
                "WebRTC Hub (WS): Workerman 4.1 WebSocket (порт 5002) для сигналинга, чата и реакций.",
                "Очереди задач: асинхронные задания ProcessVideo, GenerateSubtitles, SendCourseNotification.",
                "STUN / TURN: публичные STUN РФ (sipnet.ru, zadarma.com) и TURN (coturn) для закрытых сетей.",
            ],
        },
        {
            "pill": "СЛОЙ 4 · ДАННЫЕ И ЗАЩИТА", "num": "04", "icon": "database", "col": ct.INDIGO, "bg": ct.INDIGO_SOFT,
            "items": [
                "MySQL 5.7+ / 8.0: 38 таблиц (36+ миграций), ключи UUIDv7, индексы под 114 эндпоинтов.",
                "Изоляция файлов: storage/app/files вне веб-рута, проверка Magic Bytes, раздача по HMAC.",
                "Контроль качества: 48 автотестов PHPUnit, PHPStan Level 5, аудит согласий 152-ФЗ.",
            ],
        },
    ]

    layer_shapes: List[Any] = []
    for idx, ly in enumerate(layers):
        lx = 0.55 + idx * (2.91 + 0.197)
        card = cs.add_surface_card(
            slide, lx, 1.36, 2.91, 4.56, dark=False,
            accent_top=ly["col"], radius=0.06, name=f"s04_layer_{idx+1}",
        )
        pl = cs.add_pill(slide, lx + 0.16, 1.54, 2.14, 0.26, ly["pill"], ly["bg"], ly["col"], pt=7.6, auto_w=False, name=f"s04_pill_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, lx + 2.40, 1.50, 0.34, ly["icon"], ly["col"], name=f"s04_ico_{idx+1}")
        bl = cs.add_bullet_list(slide, lx + 0.16, 1.94, 2.58, 3.84, ly["items"], dark=False, pt=9.5, bullet_color=ly["col"], space_after_pt=7.0, name=f"s04_bul_{idx+1}")
        layer_shapes.extend([card, pl, ib, bl])
        if ip:
            layer_shapes.append(ip)

    # Нижняя сводная строка стека
    sum_card = cs.add_surface_card(slide, 0.55, 6.10, 12.23, 0.72, dark=False, accent_left=ct.COBALT, radius=0.08, name="s04_summary_card")
    sum_txt = cs.add_textbox(
        slide, 0.80, 6.32, 11.75, 0.30,
        "Бэкенд: PHP 7.4 · Laravel 8 · Workerman 4.1 (:5002)   |   Фронтенд: React 18 · TS · WebRTC   |   Данные и медиа: MySQL 5.7+ (38 табл.) · HLS AES-128 · Whisper",
        pt=9.8, bold=True, color=ct.LIGHT_INK, name="s04_summary_txt",
    )

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Разделение на 4 чистых слоя: React 18 TypeScript SPA на клиенте, Laravel 8 (PHP 7.4) "
        "со 114 API на сервере, демон Workerman 4.1 на порту 5002 для WebRTC/чата и изолированное хранилище MySQL 5.7+ (38 таблиц)."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(sh, "float_up", 50 + i * 16) for i, sh in enumerate(layer_shapes[:10])]
    click1 = [(sh, "float_up", i * 16) for i, sh in enumerate(layer_shapes[10:])] + [(sum_card, "float_up", 180), (sum_txt, "fade", 210)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 05 (LIGHT): ПУТЬ СТУДЕНТА — 6 ЭТАПОВ И ЖИВЫЕ ЭКРАНЫ
# ==============================================================================

def build_slide_05(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 02 · БЛОК 02 · ПУТЬ СТУДЕНТА",
        "Путь студента: 6 этапов от старта до сертификата", 5,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    steps_info = [
        ("01", "Регистрация", "Капча, email, пароль, согласие 152-ФЗ", ct.COBALT),
        ("02", "Каталог и старт", "Выбор курса, программа, силлабус", ct.INDIGO),
        ("03", "Видеоуроки", "HLS AES-128, субтитры, конспекты", ct.PINK),
        ("04", "Вебинары", "WebRTC, чат, экран, реакции", ct.COBALT),
        ("05", "Тесты и практика", "4 типа тестов, файлы, XP-рейтинг", ct.EMERALD),
        ("06", "Сертификат", "Именной PDF А4, QR-верификация", ct.LEMON_INK),
    ]

    step_shapes: List[Any] = []
    for idx, (num, title, desc, col) in enumerate(steps_info):
        sx = 0.55 + idx * (1.90 + 0.166)
        is_last = (num == "06")
        sc = cs.add_surface_card(slide, sx, 1.30, 1.90, 1.24, dark=False, accent_top=ct.LEMON if is_last else col, radius=0.08, name=f"s05_step_{idx+1}")
        sp = cs.add_pill(
            slide, sx + 0.14, 1.44, 0.44, 0.24, num,
            ct.LEMON if is_last else ct.LIGHT_SOFT, col, pt=8.0, auto_w=False, name=f"s05_sn_{idx+1}",
        )
        st = cs.add_textbox(slide, sx + 0.14, 1.74, 1.62, 0.26, title, pt=10.0, bold=True, color=ct.LIGHT_INK, name=f"s05_st_{idx+1}")
        sd = cs.add_textbox(slide, sx + 0.14, 2.02, 1.62, 0.44, desc, pt=8.2, color=ct.LIGHT_MUTED, line_spacing=1.15, name=f"s05_sd_{idx+1}")
        step_shapes.extend([sc, sp, st, sd])

    showcases = [
        ("Этап 01 · Регистрация и капча", "mockup_register.png", "POST /v1/auth/register + /v1/public/captcha", ct.LIGHT_BORDER),
        ("Этап 02 · Программа курса и уроки", "mockup_catalog.png", "Модули, уроки, прогресс 67%, форум", ct.LIGHT_BORDER),
        ("Этапы 03–06 · Кабинет (тёмная тема)", "mockup_cabinet_dark.png", "Дашборд прогресса, ближайший эфир, заметки", ct.COBALT),
    ]
    mock_shapes: List[Any] = []
    for idx, (stitle, fn, scap, bcol) in enumerate(showcases):
        mx = 0.55 + idx * (3.91 + 0.25)
        mc, mp = cs.add_mockup_frame(
            slide, mx, 2.74, 3.91, 4.10,
            ct.ASSETS_DIR / fn,
            dark=False, top_title=stitle, caption=scap,
            border_color=bcol, name=f"s05_mock_{idx+1}",
        )
        mock_shapes.append(mc)
        if mp:
            mock_shapes.append(mp)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Сквозной путь студента за 6 логичных шагов: от защищённой регистрации с капчей "
        "и соглашением 152-ФЗ к программе курса, плееру, живому вебинару, XP-рейтингу и PDF-сертификату."
    )

    auto_items = [(hdr_title, "fly_right", 20)] + [(sh, "float_up", 40 + i * 15) for i, sh in enumerate(step_shapes)]
    click1 = [(sh, "zoom_pop", i * 60) for i, sh in enumerate(mock_shapes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 06 (LIGHT): ЛИЧНЫЙ КАБИНЕТ, ПРОГРЕСС И МОТИВАЦИЯ
# ==============================================================================

def build_slide_06(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 02 · БЛОК 02 · ПУТЬ СТУДЕНТА",
        "Личный кабинет, прогресс и мотивация", 6,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    # Слева — большой реальный скриншот кабинета студента (/cabinet)
    cab_card, cab_pic = cs.add_mockup_frame(
        slide, 0.55, 1.34, 7.25, 5.52,
        ct.ASSETS_DIR / "mockup_cabinet.png",
        dark=False,
        top_title="Рабочий экран студента (/cabinet)",
        top_pill=("LIGHT + DARK ТЕМЫ", ct.COBALT_SOFT, ct.COBALT),
        border_color=ct.COBALT,
        name="s06_cab_showcase",
    )

    # Справа — 3 чистые карточки характеристик (никаких шаров!)
    feats = [
        (
            "DASHBOARD", ct.COBALT_SOFT, ct.COBALT, "bar-chart",
            "Единый дашборд прогресса",
            [
                "Сводка активных курсов и % прохождения по модулям",
                "Вход в ближайший вебинар в 1 клик прямо с главной",
                "Недельное расписание занятий и событий с RSVP",
            ],
        ),
        (
            "XP & RATING", ct.EMERALD_SOFT, ct.EMERALD, "award",
            "Геймификация и удержание",
            [
                "Начисление опыта (XP) за уроки и улучшение оценок",
                "Календарь ежедневной учебной активности (Activity)",
                "Таблица лидеров (Rating) с кэшированием на 30 с",
            ],
        ),
        (
            "WORKFLOW", ct.PINK_SOFT, ct.PINK, "layers",
            "Инструменты глубокой работы",
            [
                "Личные заметки к каждому уроку (до 5 000 символов)",
                "Форум курса для вопросов преподавателю и группе",
                "Фоновые уведомления (SendCourseNotification) о дедлайнах",
            ],
        ),
    ]

    right_shapes: List[Any] = []
    for idx, (badge, pbg, pfg, ico, title, buls) in enumerate(feats):
        fy = 1.34 + idx * (1.71 + 0.195)
        fc = cs.add_surface_card(slide, 8.04, fy, 4.74, 1.71, dark=False, accent_left=pfg, radius=0.06, name=f"s06_feat_{idx+1}")
        fp = cs.add_pill(slide, 8.26, fy + 0.14, 1.30, 0.25, badge, pbg, pfg, pt=8.0, name=f"s06_fp_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 12.22, fy + 0.12, 0.34, ico, pfg, name=f"s06_ico_{idx+1}")
        ft = cs.add_textbox(slide, 8.26, fy + 0.44, 4.20, 0.32, title, pt=11.5, bold=True, color=ct.LIGHT_INK, name=f"s06_ft_{idx+1}")
        fb = cs.add_bullet_list(slide, 8.26, fy + 0.78, 4.30, 0.86, buls, dark=False, pt=9.1, bullet_color=pfg, space_after_pt=2.5, name=f"s06_fb_{idx+1}")
        right_shapes.extend([fc, fp, ib, ft, fb])
        if ip:
            right_shapes.append(ip)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Живой личный кабинет студента (/cabinet) поддерживает мгновенное переключение светлой "
        "и тёмной темы: дашборд прогресса, ближайший вебинар, расписание, опыт XP и личные заметки к урокам."
    )

    auto_items = [(hdr_title, "fly_right", 20), (cab_card, "zoom_pop", 60)]
    if cab_pic:
        auto_items.append((cab_pic, "fade", 110))
    click1 = [(sh, "fly_left", i * 25) for i, sh in enumerate(right_shapes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 07 (LIGHT): PDF-СЕРТИФИКАТЫ И QR-ВЕРИФИКАЦИЯ
# ==============================================================================

def build_slide_07(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 02 · БЛОК 02 · ПУТЬ СТУДЕНТА",
        "Автоматические PDF-сертификаты и QR-верификация", 7,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    cert_card, cert_pic = cs.add_mockup_frame(
        slide, 0.55, 1.36, 6.72, 5.48,
        ct.HD_DIR / "cert_preview_hd.png",
        dark=False,
        caption="Серверный макет CertificatePdf.php (формат А4 альбомный, шрифт DejaVu Sans)",
        border_color=ct.LIGHT_BORDER,
        name="s07_cert_card",
    )

    specs = [
        ("Условие и маршрут выпуска", "Автовыдача через POST /v1/courses/{id}/certificate после 100% прохождения уроков (порог теста — опция в Roadmap).", ct.COBALT, "award"),
        ("Идемпотентность при нагрузке", "Индекс UNIQUE(user_id, course_id): повторный запрос возвращает готовый диплом; рендер PDF вынесен за пределы транзакции БД.", ct.EMERALD, "database"),
        ("Безопасный рендеринг PDF", "Dompdf 3.0 с кириллицей DejaVu Sans, экранированием HTML и строгими флагами isRemoteEnabled=false, isPhpEnabled=false.", ct.PINK, "shield"),
        ("Мгновенная QR-верификация", "Endroid QR 4.6 кодирует /verify?code=<16-hex> (random_bytes). Работодатель проверяет подлинность диплома по публичной ссылке.", ct.INDIGO, "check"),
    ]
    spec_shapes: List[Any] = []
    for idx, (title, desc, col, ico) in enumerate(specs):
        sy = 1.36 + idx * (1.24 + 0.173)
        sc = cs.add_surface_card(slide, 7.52, sy, 5.26, 1.24, dark=False, accent_left=col, radius=0.06, name=f"s07_spec_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 7.76, sy + 0.22, 0.38, ico, col, name=f"s07_ico_{idx+1}")
        st = cs.add_textbox(slide, 8.28, sy + 0.14, 4.30, 0.28, title, pt=11.5, bold=True, color=ct.LIGHT_INK, name=f"s07_st_{idx+1}")
        sd = cs.add_textbox(slide, 8.28, sy + 0.44, 4.30, 0.72, desc, pt=9.2, color=ct.LIGHT_MUTED, line_spacing=1.18, name=f"s07_sd_{idx+1}")
        spec_shapes.extend([sc, ib, st, sd])
        if ip:
            spec_shapes.append(ip)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] По завершении курса студент мгновенно получает официальный альбомный PDF-сертификат А4 "
        "через Dompdf 3.0 с криптографическим QR-кодом /verify?code=... для проверки работодателем."
    )

    auto_items = [(hdr_title, "fly_right", 20), (cert_card, "zoom_pop", 60)]
    if cert_pic:
        auto_items.append((cert_pic, "fade", 110))
    click1 = [(sh, "fly_left", i * 25) for i, sh in enumerate(spec_shapes)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
    return slide


# ==============================================================================
# СЛАЙД 08 (DARK): ВСТРОЕННЫЕ WEBRTC-ВЕБИНАРЫ (3X HD СХЕМА + НАТИВНЫЕ ПАКЕТЫ)
# ==============================================================================

def build_slide_08(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, fallback="push_left")

    _, hdr_title, _ = ct.add_header(
        slide, "АКТ 03 · БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "Встроенные WebRTC-вебинары без внешних сервисов", 8,
        dark=True, badge_bg=ct.PINK_DARK_SOFT, badge_fg=ct.PINK_DARK,
    )

    # 3x Hi-DPI диаграмма из Playwright HTML/SVG (точная цветовая палитра, иконки и кривые)
    stage_x, stage_y, stage_w, stage_h = 0.55, 1.28, ct.CONTENT_W, 4.18
    stage_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "webrtc_stage_hd.png",
        stage_x, stage_y, stage_w, stage_h,
        name="s08_webrtc_stage_hd",
    )

    # Нативные светящиеся точки-пакеты и пульсирующее кольцо поверх точных координат из webrtc_coords.json
    packet_items: List[Tuple[Any, str, int, int, Any]] = []
    pulse_ring = None

    coords_path = ct.HD_DIR / "webrtc_coords.json"
    if stage_pic is not None and coords_path.exists():
        coords = json.loads(coords_path.read_text(encoding="utf-8"))
        pic_x = stage_pic.left / 914400.0
        pic_y = stage_pic.top / 914400.0
        pic_w = stage_pic.width / 914400.0
        pic_h = stage_pic.height / 914400.0

        # Мягкое нативное пульсирующее кольцо вокруг Workerman Hub :5002
        hcx = pic_x + coords["hub_center"][0] * pic_w
        hcy = pic_y + coords["hub_center"][1] * pic_h
        ring_d = coords["hub_ring_diam_norm"][0] * pic_w
        pulse_ring = slide.shapes.add_shape(
            MSO_SHAPE.OVAL,
            Inches(hcx - ring_d / 2.0), Inches(hcy - ring_d / 2.0),
            Inches(ring_d), Inches(ring_d),
        )
        pulse_ring.name = "s08_hub_pulse_ring"
        ct.disable_shadow(pulse_ring)
        pulse_ring.fill.background()
        pulse_ring.line.color.rgb = ct.LEMON
        pulse_ring.line.width = Pt(1.25)

        # Бегущие пакеты данных вдоль каждой кривой
        stream_delay = 140
        for s_key, s_data in coords.get("streams", {}).items():
            sx = pic_x + s_data["start"][0] * pic_w
            sy = pic_y + s_data["start"][1] * pic_h
            pcol = _hex_to_rgb(s_data["color"])
            for p_idx, (tx_n, ty_n) in enumerate(s_data.get("samples", [])):
                tx = pic_x + tx_n * pic_w
                ty = pic_y + ty_n * pic_h
                dot = cs.add_packet_dot(
                    slide, tx, ty, size=0.105,
                    fill_color=pcol, border_color=ct.WHITE,
                    name=f"s08_pkt_{s_key}_{p_idx+1}",
                )
                dx_n = (tx - sx) / ct.SLIDE_W
                dy_n = (ty - sy) / ct.SLIDE_H
                packet_items.append((dot, "packet_flight", stream_delay + p_idx * 90, 540, (dx_n, dy_n)))
            stream_delay += 70

    kpis = cs.add_kpi_strip(slide, [
        {"val": "P2P & SFU", "title": "Гибридная топология", "desc": "Малые группы (<10 чел) по P2P Mesh; до 500+ через Workerman WS SFU", "color": ct.PINK_DARK, "tag": "s08_kpi_1"},
        {"val": "< 50 мс", "title": "Задержка медиапотока", "desc": "Прямой UDP-стриминг без транскодинга на сервере + РФ STUN/TURN", "color": ct.LEMON, "tag": "s08_kpi_2"},
        {"val": "0 ₽ / мес", "title": "Экономия на Zoom", "desc": "Без абонентской платы и риска блокировок зарубежных сервисов ВКС", "color": ct.EMERALD_DARK, "tag": "s08_kpi_3"},
    ], y=5.56, h=1.30, dark=True, gap=0.22, morph_tags=False)

    slide.notes_slide.notes_text_frame.text = (
        "[КЛИК 1] Ключевая инженерная фишка — собственный WebRTC-модуль (public/webinar-rtc.js) и Workerman WS (:5002). "
        "Малые группы работают в P2P, крупные вебинары переключаются в SFU Relay до 500+ слушателей при 0 ₽ затрат на Zoom."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 20)]
    if stage_pic is not None:
        auto_items.append((stage_pic, "zoom_pop", 50))
    if pulse_ring is not None:
        auto_items.append((pulse_ring, "node_pulse", 220))
    auto_items.extend(packet_items)

    click1 = [(k, "float_up", i * 50) for i, k in enumerate(kpis)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[click1])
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
    }
    if scene_idx not in builders:
        raise ValueError(f"Scene {scene_idx} not in p1 (1..8)")
    return builders[scene_idx](prs)
