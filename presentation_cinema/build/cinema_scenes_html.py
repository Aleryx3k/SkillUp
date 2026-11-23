"""
SkillUp Cinema Presentation — 16 Cinematic Scenes HTML Generator (Track A)
File: presentation_cinema/build/cinema_scenes_html.py

Semantic HTML structure for Slides 01–16 of SkillUp Cinema Presentation.
Features:
- Full 16-slide semantic markup partitioned into 5 cinematic acts.
- FLIP Shared-Element Morphing attributes (data-flip-id):
    * S02 -> S03: flip-hero-engine (Agenda Block 01 -> Mission Core Banner)
    * S05 -> S06: flip-cabinet-screen (Student Funnel Cabinet Preview -> Fullscreen Cabinet Zoom)
    * S13 -> S14: flip-fin-badge (Security/Standards Fin-Card -> TCO -82% KPI Card)
    * S15 -> S16: flip-portal-card (Investment Readiness Bar -> Finalist CTA Card)
- Kinetic Typography integration:
    * .kinetic-title, .kinetic-cinema on all slide titles
    * Cascading line wrappers: .masked-line > .line-inner with --line-idx
- Staggered cascade:
    * .stagger-item with --stagger-idx for list items, cards, badges, and metrics
- Interactive 3D Card Tilt & Border-Beam:
    * .tilt-card on all key cards and mockup frames
    * .border-beam on focus cards and hero elements
- Dynamic SVG Placeholders:
    * Slide 08: #webrtc-mesh-svg (Interactive WebRTC P2P/SFU live mesh)
    * Slide 14: #tco-live-chart-svg (Interactive TCO & Payback Bezier chart)
- Strict Zero-CDN dependencies: all assets embedded via base64 data URIs.
"""

import os
import base64
from pathlib import Path


# ==============================================================================
# 1. SPEAKER NOTES (16 SLIDES)
# ==============================================================================

SPEAKER_NOTES = [
    # Slide 01: Hero Title (Dark)
    "Здравствуйте, уважаемые члены комиссии! Представляю автономную образовательную платформу SkillUp. Главная цель проекта — удобное онлайн-образование с защищённым доступом без зависимости от зарубежных облачных сервисов. [КЛИК 1] В основе системы — 112 маршрутов REST API на Laravel, 38 таблиц MySQL, потоковое видео HLS AES-128 и собственный WebRTC-движок вебинаров. Разберём продукт по пяти ключевым блокам.",
    
    # Slide 02: Agenda (5 Blocks)
    "Презентация выстроена от ценности продукта к его архитектуре и экономике. В первом блоке рассмотрим миссию и 4-слойный стек, во втором — путь студента до QR-сертификата, в третьем — встроенный WebRTC и автопроверку тестов. [КЛИК 1] Четвёртый блок посвящён надёжности и шифрованию контента, а завершает защиту экономика окупаемости и план развития на 18 месяцев.",
    
    # Slide 03: Block 1 - Mission & Value Prop
    "Миссия SkillUp — удобное онлайн-образование с защищённым доступом. [КЛИК 1] Школам обычно приходится объединять три платных сервиса: конструктор курсов, внешний вебинарный сервис и видеохостинг; SkillUp закрывает все сценарии на сервере заказчика. [КЛИК 2] Платформа разделена на три чёткие роли: студент, преподаватель и администратор.",
    
    # Slide 04: Block 1 - Architecture & Tech Stack
    "На слайде представлена 4-слойная архитектура SkillUp. Верхние два слоя — клиент на React со встроенным WebRTC-модулем и бэкенд на Laravel 8 со 112 маршрутами REST API, проверкой прав и генерацией дипломов. [КЛИК 1] Третий и четвёртый слои отвечают за реальное время на базе WebSocket-хаба и очередей видео, субтитров и уведомлений, а также хранение в MySQL на 38 таблиц и локальном изолированном диске. Надёжность кода проверяется 48 автотестами и статическим анализом.",
    
    # Slide 05: Block 2 - Student Journey
    "Второй блок — путь студента, разделённый на 6 этапов: от защищённой регистрации и выбора курса в кэшируемом каталоге до изучения видеоуроков, вебинаров, отслеживания прогресса и выпуска диплома. [КЛИК 1] На реальных экранах интерфейса показаны форма регистрации с капчей, структура программы курса и тёмная тема личного кабинета.",
    
    # Slide 06: Block 2 - Student Cabinet
    "На экране — реальный интерфейс личного кабинета SkillUp: студент видит прогресс по каждому курсу, ближайший вебинар со входом в один клик и расписание на неделю. [КЛИК 1] Для удержания мотивации встроен опыт XP за прохождение уроков, тепловой календарь активности и рейтинг, а также приватные заметки и форум курса.",
    
    # Slide 07: Block 2 - PDF Certificates & QR
    "Финал пути студента — именной PDF-сертификат. Слева представлен серверный макет бланка. [КЛИК 1] После завершения всех уроков курса диплом выпускается автоматически, при этом уникальный индекс в базе исключает дубли при двойном клике, а рендер PDF не блокирует базу. [КЛИК 2] Для безопасности в Dompdf отключены сетевые запросы и вставка PHP-кода, а на бланк наносится 16-символьный криптостойкий код и QR для мгновенной проверки подлинности работодателем.",
    
    # Slide 08: Block 3 - WebRTC & Live Webinars (Dark)
    "Третий блок посвящён интерактивным возможностям платформы — собственному WebRTC-модулю живых вебинаров. [КЛИК 1] Для школ критично проводить занятия без зависимости от зарубежных сервисов. SkillUp использует лёгкий WebSocket-сигналинг на Workerman через порт 5002 и прямое P2P-медиа между браузерами с российскими STUN-серверами. [КЛИК 2] Для групп до 500 участников архитектура предусматривает масштабирование через SFU-сервер. В вебинарную комнату встроены чат, демонстрация экрана, опросы и локальная запись эфира.",
    
    # Slide 09: Block 3 - Real-time Chat & Polls
    "Чат реального времени в WebinarHub защищён от флуда и спама. [КЛИК 1] На уровне сервера действует ограничение: не более 5 сообщений за 10 секунд с мгновенной блокировкой нарушителей. Сообщения валидируются, очищаются от HTML и XSS и доставляются слушателям менее чем за 50 миллисекунд. [КЛИК 2] Преподаватель может запускать интерактивные опросы прямо во время трансляции и сразу видеть распределение голосов.",
    
    # Slide 10: Block 3 - QuizEngine & Interactive Lessons
    "Справа показан реальный экран урока: здесь работают защищённый видеоплеер с переключением качества HLS, блок текстовых материалов, скачивание безопасных файлов и панель вопросов. [КЛИК 1] Под уроком размещён модуль QuizEngine с 4 типами заданий: одиночный и множественный выбор, числовой ввод и сопоставление. Проверка тестов происходит мгновенно на бэкенде с начислением XP и защитой от повторных отправок.",
    
    # Slide 11: Block 4 - Access & Personal Data Security (Dark)
    "Переходим к четвёртому блоку — надёжности и защите персональных данных. [КЛИК 1] Архитектура безопасности SkillUp построена на принципах Defense in Depth: вход по JWT HS256 с двухфакторной аутентификацией TOTP через Google Authenticator, ролевая модель RBAC с проверкой прав в Laravel Policies на каждом запросе, защита от брутфорса и полный журнал аудита.",
    
    # Slide 12: Block 4 - HLS AES-128 & FileStorage
    "Отдельное внимание уделено защите учебных видео и безопасной загрузке файлов. [КЛИК 1] При загрузке видеоконтейнер проверяется на локальный файл без сетевых вставок, а затем шифруется по стандарту HLS AES-128 с уникальным ключом и вектором инициализации на каждый урок; ключ живёт по подписанной ссылке 300 секунд. Это не аппаратный DRM от записи экрана, но надёжный барьер от прямого выкачивания. [КЛИК 2] В хранилище файлов блокируются 25 опасных расширений, анализируются первые 512 байт содержимого, а выдача происходит строго из изолированной папки по HMAC-ссылкам.",
    
    # Slide 13: Block 4 - Standards & Quality
    "Надёжность платформы подкреплена техническими мерами защиты персональных данных по 152-ФЗ: база и файлы локализуются на сервере школы, а чекбоксы согласия оператор оформляет на витрине. [КЛИК 1] По OWASP Top 10 закрыты контроль доступа, SQL-инъекции, SSRF и лимиты запросов, а обновление стека с PHP 7.4 и Laravel 8 вынесено в ближайший этап дорожной карты. Стабильность кода подтверждают 48 автотестов PHPUnit и CI с PHPStan уровня 5.",
    
    # Slide 14: Block 5 - Economics & Payback
    "Переходим к пятому блоку — экономической модели на базе сравнения стоимости владения для центра на 150–300 студентов. Слева видно, что связка внешнего LMS, видеоконференций и видеохостинга обходится в 760 тысяч рублей в год, а собственный сервер со SkillUp — в 135 тысяч, это 82 процента экономии. [КЛИК 1] При бюджете внедрения 350 тысяч рублей точка пересечения затрат наступает через 6,7 месяца, чистая экономия за два года составляет 900 тысяч — 257 процентов ROI. По выручке это эквивалентно примерно 36 продажам курсов.",
    
    # Slide 15: Block 5 - Roadmap (12-18 months)
    "План развития на 12–18 месяцев строится последовательно. В первые полгода закрываем обновление стека на PHP 8.2 и Laravel 11, добавляем Redis для масштабирования вебинаров, S3-хранилище, а далее переходим к медиасерверу SFU на тысячу зрителей и адаптивному битрейту. [КЛИК 1] На следующих этапах подключаем оплату через СБП и ЮKassa с формами согласия по 152-ФЗ, PWA-клиент и AI-тьютора поверх уже работающей транскрибации Whisper.",
    
    # Slide 16: Final Summary (Dark)
    "Подведём итог: SkillUp объединяет в одном автономном контуре удобный путь студента с QR-сертификатами, встроенный WebRTC-интерактив, шифрование видео AES-128 и снижение инфраструктурных затрат на 82 процента с окупаемостью внедрения за 6,7 месяца. [КЛИК 1] Спасибо за внимание! Готов ответить на вопросы комиссии."
]


# ==============================================================================
# 2. ACT METADATA & BRAND HELPERS
# ==============================================================================

ACTS = [
    {"num": 1, "id": "01", "name": "ОБЗОР ПЛАТФОРМЫ И МИССИЯ", "short": "Обзор и миссия", "range": (1, 4), "badge_cls": "badge-cobalt", "dot_col": "#2F4BFF"},
    {"num": 2, "id": "02", "name": "ПУТЬ СТУДЕНТА И КАБИНЕТ", "short": "Путь студента", "range": (5, 7), "badge_cls": "badge-ok", "dot_col": "#0B5C41"},
    {"num": 3, "id": "03", "name": "ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "short": "WebRTC & Чат", "range": (8, 10), "badge_cls": "badge-pink", "dot_col": "#D81B7A"},
    {"num": 4, "id": "04", "name": "НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "short": "Безопасность & 152-ФЗ", "range": (11, 13), "badge_cls": "badge-indigo", "dot_col": "#5B4BFF"},
    {"num": 5, "id": "05", "name": "ОКУПАЕМОСТЬ И РАЗВИТИЕ", "short": "TCO & Дорожная карта", "range": (14, 16), "badge_cls": "badge-lemon", "dot_col": "#E5B800"},
]

def get_act_for_slide(slide_num: int):
    for a in ACTS:
        if a["range"][0] <= slide_num <= a["range"][1]:
            return a
    return ACTS[0]


def get_default_imgs() -> dict[str, str]:
    """
    Attempts to read base64 data URIs from assets directory.
    Falls back gracefully to transparent SVG data URIs if assets not found.
    """
    possible_dirs = [
        Path("presentation_cinema/build/assets"),
        Path("presentation/build/assets"),
        Path(__file__).parent / "assets",
        Path(__file__).parent.parent.parent / "presentation/build/assets",
    ]
    
    assets_dir = None
    for d in possible_dirs:
        if d.exists() and d.is_dir():
            assets_dir = d
            break
            
    img_files = {
        "landing_dark": "mockup_landing_dark.png",
        "landing_light": "mockup_landing_light.png",
        "register": "mockup_register.png",
        "catalog": "mockup_catalog.png",
        "cabinet": "mockup_cabinet.png",
        "cabinet_dark": "mockup_cabinet_dark.png",
        "cert_qr": "cert_qr.png",
        "lesson": "mockup_lesson.png",
        "chart_tco": "chart_tco.png",
        "chart_payback": "chart_payback.png",
    }
    
    imgs = {}
    for key, filename in img_files.items():
        loaded = False
        if assets_dir:
            fpath = assets_dir / filename
            if fpath.exists():
                try:
                    with open(fpath, "rb") as f:
                        b64 = base64.b64encode(f.read()).decode("utf-8")
                        mime = "image/png"
                        imgs[key] = f"data:{mime};base64,{b64}"
                        loaded = True
                except Exception:
                    pass
        if not loaded:
            # Fallback 1x1 transparent PNG data URI
            imgs[key] = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'><rect width='100%' height='100%' fill='%23171932'/><text x='50%' y='50%' fill='%238FA3FF' font-family='sans-serif' font-size='20' text-anchor='middle'>SkillUp Asset</text></svg>"
            
    return imgs


def logo_html(dark: bool = False, small: bool = False) -> str:
    """Renders standalone vector SVG logo without external dependencies."""
    c_cube = "#8FA3FF" if dark else "#2F4BFF"
    c_txt = "#FFFFFF" if dark else "#14152E"
    h = 24 if small else 32
    return f"""
    <div class="brand-logo" style="display:inline-flex;align-items:center;gap:10px;">
      <svg width="{h}" height="{h}" viewBox="0 0 32 32" fill="none">
        <rect x="2" y="2" width="28" height="28" rx="8" fill="{c_cube}"/>
        <path d="M9 16L14 21L23 11" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span style="font-family:'Unbounded','Segoe UI',sans-serif;font-weight:700;font-size:{h*0.62:.0f}px;color:{c_txt};letter-spacing:-0.03em;">SkillUp</span>
    </div>
    """


def header_html(act_title: str, title: str, num: int, total: int = 16, dark: bool = False, badge_cls: str = "badge-cobalt") -> str:
    """
    Renders the unified cinematic slide header with:
    - Glowing XP Progress Track at top
    - Act Badge with spring overshoot (.badge-spring)
    - Kinetic Typography Title with masked line revealing (.kinetic-title, .masked-line, .line-inner)
    - Brand Logo and Slide Counter Pill
    """
    pct = round((num / total) * 100)
    act = get_act_for_slide(num)
    
    # Split title if it contains delimiter ' · ' or if long
    title_lines = [title]
    if " · " in title and len(title) > 40:
        parts = title.split(" · ", 1)
        title_lines = [parts[0], parts[1]]
    elif len(title) > 52 and "," in title:
        parts = title.split(",", 1)
        title_lines = [parts[0] + ",", parts[1].strip()]

    masked_lines_html = "".join(
        f'<span class="masked-line" style="--line-idx:{i};"><span class="line-inner">{line}</span></span>'
        for i, line in enumerate(title_lines)
    )

    track_col = "var(--dark-cobalt)" if dark else "var(--cobalt)"
    return f"""
    <div class="xp-slide-track">
      <div class="xp-slide-fill" style="width:{pct}%;background:{track_col};"></div>
    </div>
    <div class="slide-header">
      <div class="header-left">
        <span class="badge {badge_cls} mb-6 badge-spring" data-step="0">
          <span class="pulse-dot"></span> АКТ {act['id']} · {act_title}
        </span>
        <h2 class="slide-title kinetic-title kinetic-cinema" data-step="0">
          {masked_lines_html}
        </h2>
      </div>
      <div class="header-right">
        {logo_html(dark=dark, small=True)}
        <div class="slide-page-badge">СЦЕНА {num:02d} <span style="opacity:0.4;">/</span> {total:02d}</div>
      </div>
    </div>
    <div class="header-line"></div>
    """


def footer_html(num: int, total: int = 16, dark: bool = False, act_num: int = 1) -> str:
    """
    Renders cinema bottom ticker: platform metadata, act dots indicators, and scene number.
    """
    dots_html = "".join(
        f'<span class="act-dot {"active" if a["num"] == act_num else ""}" title="{a["short"]}"></span>'
        for a in ACTS
    )
    return f"""
    <div class="slide-footer">
      <div class="footer-left">
        <span class="footer-brand">SkillUp · LMS Platform</span>
        <span class="footer-dot">•</span>
        <span class="footer-sub">Open Server 5.4.3 / Linux · Self-Hosted On-Premise</span>
      </div>
      <div class="footer-center">
        <div class="act-dots-bar">{dots_html}</div>
      </div>
      <div class="footer-right">
        <span class="page-num">{num:02d} <span style="opacity:0.4;">/</span> {total:02d}</span>
      </div>
    </div>
    """


# ==============================================================================
# 3. 16 CINEMATIC SCENES GENERATOR
# ==============================================================================

def build_slides_html(imgs: dict[str, str]) -> str:
    """
    Assembles the 16 cinematic presentation scenes with:
    - Shared-Element FLIP attributes (data-flip-id)
    - Kinetic Typography (.kinetic-title, .masked-line, .line-inner)
    - 3D Card Tilt (.tilt-card)
    - Border-Beam (.border-beam)
    - Staggered cascade (.stagger-item, --stagger-idx)
    - SVG placeholders (#webrtc-mesh-svg, #tco-live-chart-svg)
    """
    slides = []

    # --------------------------------------------------------------------------
    # SLIDE 01: Hero Title (Cinematic Dark)
    # Act 1 (Введение и Архитектура)
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-dark active scene-01" data-slide="1" data-act="1" data-act-title="Введение и Архитектура" data-trans="fade">
      <div class="bg-orb orb-cobalt" style="left:640px;top:-40px;width:480px;height:480px;"></div>
      <div class="bg-orb orb-pink" style="left:90px;top:360px;width:320px;height:320px;"></div>
      <div class="top-accent bg-cobalt"></div>
      
      <div class="hero-grid">
        <div class="hero-left">
          {logo_html(dark=True)}
          <span class="badge badge-dark-cobalt mt-16 badge-spring" data-step="0">
            <span class="pulse-dot"></span> ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · ЗАЩИТА ПРОЕКТА
          </span>
          <h1 class="hero-h1 kinetic-title kinetic-cinema" data-step="0">
            <span class="masked-line" style="--line-idx:0;"><span class="line-inner">SkillUp — удобное</span></span>
            <span class="masked-line" style="--line-idx:1;"><span class="line-inner">онлайн-образование</span></span>
            <span class="masked-line" style="--line-idx:2;"><span class="line-inner">с защищённым доступом</span></span>
          </h1>
          <p class="hero-sub stagger-item" style="--stagger-idx:3;" data-step="0">
            Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC-вебинары, защищённое HLS&nbsp;AES-128 видео, автопроверка знаний и&nbsp;PDF-сертификаты с&nbsp;QR-верификацией.
          </p>
        </div>
        <div class="hero-right" data-step="0">
          <div class="mockup-frame dark-frame float-hero tilt-card border-beam">
            <img src="{imgs['landing_dark']}" alt="SkillUp Dark Landing Mockup">
          </div>
        </div>
      </div>
      
      <div class="kpi-row-4 stagger-group mt-18">
        <div class="kpi-card-dark stagger-item tilt-card" style="--stagger-idx:0;" data-step="1">
          <div class="kpi-bar bg-dark-cobalt"></div>
          <div class="kpi-val c-dark-cobalt kpi-spring" data-count="112" data-final="112">112</div>
          <div class="kpi-name">API-маршрутов /v1/*</div>
          <div class="kpi-desc">22 API-контроллера Laravel</div>
        </div>
        <div class="kpi-card-dark stagger-item tilt-card" style="--stagger-idx:1;" data-step="1">
          <div class="kpi-bar bg-lemon"></div>
          <div class="kpi-val c-lemon kpi-spring" data-count="38" data-final="38">38</div>
          <div class="kpi-name">таблиц данных MySQL</div>
          <div class="kpi-desc">+ migrations, ключи UUIDv7</div>
        </div>
        <div class="kpi-card-dark stagger-item tilt-card" style="--stagger-idx:2;" data-step="1">
          <div class="kpi-bar bg-dark-ok"></div>
          <div class="kpi-val c-dark-ok kpi-spring">AES-128</div>
          <div class="kpi-name">шифрование видео</div>
          <div class="kpi-desc">HLS + подписанные ключи</div>
        </div>
        <div class="kpi-card-dark stagger-item tilt-card" style="--stagger-idx:3;" data-step="1">
          <div class="kpi-bar bg-dark-pink"></div>
          <div class="kpi-val c-dark-pink kpi-spring" data-count="0" data-from="99" data-suffix=" ₽" data-final="0 ₽">0 ₽</div>
          <div class="kpi-name">на лицензии ВКС</div>
          <div class="kpi-desc">свой WebRTC поверх WS</div>
        </div>
      </div>
      {footer_html(1, 16, dark=True, act_num=1)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 02: Agenda (5 Blocks) — Shared FLIP Origin
    # data-flip-id="flip-hero-engine" on Block 01
    # --------------------------------------------------------------------------
    blocks_s2 = [
        ("01", "Обзор платформы и миссия", "Слайды 3–4", "Формулировка миссии, решение проблем типовых LMS, ролевая модель и&nbsp;4-слойная архитектура системы.", "c-cobalt", "bg-cobalt-soft", "acc-cobalt", 'data-flip-id="flip-hero-engine"'),
        ("02", "Путь студента", "Слайды 5–7", "Этапы от&nbsp;регистрации и&nbsp;выбора курса до&nbsp;кабинета, трекинга прогресса, XP-рейтинга и&nbsp;PDF-сертификата с&nbsp;QR.", "c-ok", "bg-ok-soft", "acc-ok", ""),
        ("03", "Интерактивные технологии", "Слайды 8–10", "Живые вебинары на&nbsp;своём WebRTC-сигналинге (Workerman&nbsp;WS), антифлуд-чат, 4&nbsp;типа тестов и&nbsp;практикумы.", "c-pink", "bg-pink-soft", "acc-pink", ""),
        ("04", "Надёжность и безопасность", "Слайды 11–13", "JWT HS256 + 2FA TOTP, защита доступа, шифрование видео HLS&nbsp;AES-128, magic bytes файлов, меры 152-ФЗ и&nbsp;OWASP.", "c-indigo", "bg-indigo-soft", "acc-indigo", ""),
        ("05", "Окупаемость и развитие", "Слайды 14–15", "Сравнение TCO (−82% затрат к&nbsp;SaaS), точка окупаемости (6,7&nbsp;мес., ROI&nbsp;257%&nbsp;за&nbsp;24&nbsp;мес.) и&nbsp;план на&nbsp;12–18&nbsp;мес.", "c-ink", "bg-lemon", "acc-lemon", ""),
    ]
    cards_s2_top = "".join(
        f"""<div class="card agenda-card {acc} stagger-item tilt-card" style="--stagger-idx:{idx};" {flip} data-step="0">
          <div class="agenda-top">
            <span class="num-pill {bg} {col}">{n}</span>
            <span class="range-pill">{rng}</span>
          </div>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>"""
        for idx, (n, t, rng, d, col, bg, acc, flip) in enumerate(blocks_s2[:3])
    )
    cards_s2_bot = "".join(
        f"""<div class="card agenda-card {acc} stagger-item tilt-card" style="--stagger-idx:{idx+3};" {flip} data-step="1">
          <div class="agenda-top">
            <span class="num-pill {bg} {col}">{n}</span>
            <span class="range-pill">{rng}</span>
          </div>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>"""
        for idx, (n, t, rng, d, col, bg, acc, flip) in enumerate(blocks_s2[3:])
    )
    slides.append(f"""
    <section class="slide slide-light scene-02" data-slide="2" data-act="1" data-act-title="Введение и Архитектура" data-trans="next">
      {header_html("СТРУКТУРА ПРЕЗЕНТАЦИИ", "Пять ключевых блоков презентации SkillUp", 2, badge_cls="badge-cobalt")}
      <div class="slide-body">
        <div class="grid-3">{cards_s2_top}</div>
        <div class="grid-2-centered mt-14">{cards_s2_bot}</div>
      </div>
      {footer_html(2, 16, dark=False, act_num=1)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 03: Block 1 - Mission & Value Prop — Shared FLIP Target
    # data-flip-id="flip-hero-engine" on Mission Banner
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-03" data-slide="3" data-act="1" data-act-title="Введение и Архитектура" data-trans="morph" data-block-start="1">
      {header_html("БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "Миссия и ценностное предложение SkillUp", 3, badge_cls="badge-cobalt")}
      <div class="slide-body cols-60-40">
        <div class="col-stack">
          <div class="mission-banner border-beam tilt-card" data-flip-id="flip-hero-engine" data-step="0">
            <span class="badge bg-lemon c-ink badge-spring">МИССИЯ ПЛАТФОРМЫ</span>
            <p class="mission-text">Удобное онлайн-образование с защищённым доступом — единая среда без&nbsp;утечки контента и&nbsp;зависимости от&nbsp;внешних ВКС.</p>
          </div>
          <div class="grid-2 gap-14 mt-12">
            <div class="card pad-14 tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
              <span class="badge badge-pink mb-8">ПРОБЛЕМЫ ТИПОВЫХ LMS</span>
              <ul class="clean-list muted-list">
                <li>Разрозненный стек: LMS + ВКС + видео</li>
                <li>Блокировки и&nbsp;оплата зарубежных ВКС</li>
                <li>Скачивание платных видео по&nbsp;прямой ссылке</li>
                <li>Ежемесячные SaaS-комиссии за&nbsp;учеников</li>
              </ul>
            </div>
            <div class="card pad-14 border-ok border-beam tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
              <span class="badge badge-ok mb-8">РЕШЕНИЕ SKILLUP</span>
              <ul class="clean-list ink-list">
                <li>Единое окно: уроки, чат, тесты, практика</li>
                <li>Свой WebRTC поверх WS (STUN РФ; TURN)</li>
                <li>HLS AES-128 + HMAC-ссылки и&nbsp;водяной знак</li>
                <li>Полное владение (self-hosted) и&nbsp;свой бренд</li>
              </ul>
            </div>
          </div>
          <div class="grid-3 gap-12 mt-12">
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:0;" data-step="2">
              <div class="role-code c-cobalt">STUDENT</div>
              <div class="role-name">Студент</div>
              <div class="role-desc">Курсы, эфиры, тесты, задания, XP и&nbsp;сертификаты</div>
            </div>
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:1;" data-step="2">
              <div class="role-code c-ok">TEACHER</div>
              <div class="role-name">Преподаватель</div>
              <div class="role-desc">Курсы, вебинары, проверка работ и&nbsp;отчёты</div>
            </div>
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:2;" data-step="2">
              <div class="role-code c-pink">ADMIN</div>
              <div class="role-name">Администратор</div>
              <div class="role-desc">Роли, аудит доступа, сброс 2FA и&nbsp;заявки</div>
            </div>
          </div>
        </div>
        
        <div class="card pad-14 flex-col tilt-card border-beam" data-step="0">
          <div class="card-head-sm">Промо-витрина и точка входа студента</div>
          <div class="img-box mt-8">
            <img src="{imgs['landing_light']}" alt="SkillUp Landing Light">
          </div>
          <div class="soft-box mt-10">
            <ul class="clean-list ink-list sm-list">
              <li>Автономная поставка: единый домен для&nbsp;SPA и&nbsp;REST API <code>/v1/*</code></li>
              <li>Светлая и&nbsp;тёмная темы интерфейса с моментальным переключением</li>
              <li>Быстрый запуск на Open Server 5.4.3 или Linux-сервере</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(3, 16, dark=False, act_num=1)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 04: Block 1 - Architecture & Tech Stack (4 Layers)
    # --------------------------------------------------------------------------
    layers = [
        ("СЛОЙ 1 · КЛИЕНТ И UX", "badge-cobalt", [
            ("React SPA + Промо", "Собранный бандл в&nbsp;<code>public/assets/</code>, светлая и&nbsp;тёмная темы, экран 375–2560&nbsp;px."),
            ("Промо-лендинги", "<code>landing.html</code> и&nbsp;<code>landing2.html</code>: каталог, спикеры, заявки с&nbsp;капчей."),
            ("WebRTC-модуль", "Автономный <code>public/webinar-rtc.js</code>: видео, экран, опросы, запись <code>.webm</code>."),
        ]),
        ("СЛОЙ 2 · ЯДРО И API", "badge-ok", [
            ("Laravel 8 · 112 API", "22 контроллера, валидация <code>FormRequest</code>, ответы <code>ApiResponse</code>, DTO и&nbsp;политики."),
            ("Сервисы и движки", "<code>QuizEngine</code>, <code>CertificatePdf</code>, <code>FileStorage</code>, <code>TwoFactorService</code>."),
            ("Защита и доступ", "JWT HS256, <code>auth:api</code>, 2FA TOTP (Google Authenticator), <code>CourseAccess</code>."),
        ]),
        ("СЛОЙ 3 · REAL-TIME И ОЧЕРЕДИ", "badge-pink", [
            ("WebRTC Hub (WS)", "Workerman WebSocket сервер (порт 5002) для&nbsp;сигналинга вебинаров, чата и&nbsp;реакций."),
            ("Очереди задач", "Асинхронные задания: <code>ProcessVideo</code>, <code>GenerateSubtitles</code>, <code>SendCourseNotification</code>."),
            ("STUN / TURN", "Поддержка публичных STUN РФ; TURN для&nbsp;симметричных NAT и&nbsp;корпоративных сетей."),
        ]),
        ("СЛОЙ 4 · ДАННЫЕ И БЕЗОПАСНОСТЬ", "badge-indigo", [
            ("MySQL 5.7+ / 8.0", "38 таблиц, UUIDv7 ключи, внешние ключи каскадно, индексы под&nbsp;112 эндпоинтов."),
            ("Изоляция файлов", "<code>storage/app/files</code> вне веб-рута, проверка magic bytes, раздача по&nbsp;HMAC-ссылкам."),
            ("Контроль качества", "48 автотестов PHPUnit, PHPStan уровень 5, аудит согласий и&nbsp;действий 152-ФЗ."),
        ]),
    ]
    layers_html = ""
    for l_idx, (lt, bcls, items) in enumerate(layers):
        its = "".join(f'<div class="arch-item"><strong>{it}:</strong> <span>{idsc}</span></div>' for it, idsc in items)
        layers_html += f"""
        <div class="card pad-14 arch-layer tilt-card stagger-item" style="--stagger-idx:{l_idx};" data-step="{0 if l_idx < 2 else 1}">
          <div class="row-between mb-8">
            <span class="badge {bcls} badge-spring">{lt}</span>
            <span class="arch-num">0{l_idx+1}</span>
          </div>
          <div class="arch-items">{its}</div>
        </div>"""

    slides.append(f"""
    <section class="slide slide-light scene-04" data-slide="4" data-act="1" data-act-title="Введение и Архитектура" data-trans="next">
      {header_html("БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "4-слойная архитектура и технологический стек", 4, badge_cls="badge-cobalt")}
      <div class="slide-body arch-body">
        <div class="grid-4 gap-14">{layers_html}</div>
        <div class="stack-specs-bar mt-14 stagger-item" style="--stagger-idx:4;" data-step="2">
          <span><strong>Бэкенд:</strong> PHP 7.4 / 8.2 · Laravel 8 / 11 · Workerman WS :5002</span>
          <span><strong>Фронтенд:</strong> React 18 · Tailwind · WebRTC API</span>
          <span><strong>Данные:</strong> MySQL 5.7+ (38 табл.) · Redis (план)</span>
          <span><strong>Медиа:</strong> FFmpeg HLS AES-128 · Whisper AI</span>
        </div>
      </div>
      {footer_html(4, 16, dark=False, act_num=1)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 05: Block 2 - Student Journey (6 Stages) — Shared FLIP Origin
    # data-flip-id="flip-cabinet-screen" on Cabinet Preview Card
    # --------------------------------------------------------------------------
    steps_s5 = [
        ("01", "Регистрация", "Капча, e-mail, пароль, согласие 152-ФЗ"),
        ("02", "Каталог и старт", "Выбор курса, программа, силлабус"),
        ("03", "Видеоуроки", "HLS AES-128, субтитры, конспекты"),
        ("04", "Вебинары", "WebRTC, чат, демонстрация, реакция"),
        ("05", "Тесты и практика", "4 типа тестов, файлы, XP-рейтинг"),
        ("06", "Сертификат", "Именной PDF A4, QR-верификация"),
    ]
    steps_html = ""
    for s_idx, (sn, st, sd) in enumerate(steps_s5):
        arrow = '<div class="step-arrow">→</div>' if s_idx < 5 else ''
        steps_html += f"""
        <div class="step-pill-card tilt-card stagger-item" style="--stagger-idx:{s_idx};" data-step="0">
          <span class="step-num">{sn}</span>
          <h4>{st}</h4>
          <p>{sd}</p>
        </div>{arrow}"""

    slides.append(f"""
    <section class="slide slide-light scene-05" data-slide="5" data-act="2" data-act-title="Путь студента" data-trans="next" data-block-start="2">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Путь студента: 6 этапов от старта до сертификата", 5, badge_cls="badge-ok")}
      <div class="slide-body">
        <div class="steps-row">{steps_html}</div>
        <div class="grid-3 gap-16 mt-14 previews-row">
          <div class="card pad-10 flex-col tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
            <div class="preview-title">Этап 01 · Регистрация и капча</div>
            <div class="img-box-sm"><img src="{imgs['register']}" alt="Регистрация"></div>
            <div class="preview-sub">POST /v1/auth/register + /v1/public/captcha</div>
          </div>
          <div class="card pad-10 flex-col tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <div class="preview-title">Этап 02 · Программа курса и вебинары</div>
            <div class="img-box-sm"><img src="{imgs['catalog']}" alt="Курс и модули"></div>
            <div class="preview-sub">Модули, уроки, прогресс 67%, форум</div>
          </div>
          <div class="card pad-10 flex-col tilt-card border-beam stagger-item" style="--stagger-idx:2;" data-flip-id="flip-cabinet-screen" data-step="1">
            <div class="preview-title">Этапы 03–06 · Кабинет (тёмная тема)</div>
            <div class="img-box-sm"><img src="{imgs['cabinet_dark']}" alt="Кабинет студента (тёмная тема)"></div>
            <div class="preview-sub">Дашборд прогресса, ближайший эфир, заметки</div>
          </div>
        </div>
      </div>
      {footer_html(5, 16, dark=False, act_num=2)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 06: Block 2 - Student Cabinet, Progress & Gamification — Shared FLIP Target
    # data-flip-id="flip-cabinet-screen" on Fullscreen Cabinet Card
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-06" data-slide="6" data-act="2" data-act-title="Путь студента" data-trans="morph">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Личный кабинет, прогресс и мотивация", 6, badge_cls="badge-ok")}
      <div class="slide-body cols-58-42">
        <div class="card pad-14 flex-col tilt-card border-beam" data-flip-id="flip-cabinet-screen" data-step="0">
          <div class="row-between">
            <span class="card-head-sm">Рабочий экран студента (/cabinet)</span>
            <span class="badge badge-cobalt badge-spring">Light + Dark темы</span>
          </div>
          <div class="img-box mt-10"><img src="{imgs['cabinet']}" alt="Кабинет студента"></div>
        </div>
        <div class="col-stack">
          <div class="card pad-14 tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
            <span class="badge badge-cobalt mb-6 badge-spring">DASHBOARD</span>
            <h3 class="h3-sm">Единый дашборд прогресса</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Сводка активных курсов и&nbsp;% прохождения по&nbsp;модулям</li>
              <li>Вход в&nbsp;ближайший вебинар в&nbsp;1&nbsp;клик прямо с&nbsp;главной</li>
              <li>Недельное расписание занятий и&nbsp;событий с&nbsp;RSVP</li>
            </ul>
          </div>
          <div class="card pad-14 tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <span class="badge badge-ok mb-6 badge-spring">XP &amp; RATING</span>
            <h3 class="h3-sm">Геймификация и удержание</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Начисление опыта&nbsp;(<code>XP</code>) за&nbsp;уроки и&nbsp;улучшение оценок</li>
              <li>Календарь ежедневной учебной активности (<code>Activity</code>)</li>
              <li>Таблица лидеров (<code>Rating</code>) с&nbsp;кэшированием на&nbsp;30&nbsp;с</li>
            </ul>
          </div>
          <div class="card pad-14 tilt-card stagger-item" style="--stagger-idx:2;" data-step="1">
            <span class="badge badge-pink mb-6 badge-spring">WORKFLOW</span>
            <h3 class="h3-sm">Инструменты глубокой работы</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Личные заметки к&nbsp;каждому уроку (до&nbsp;5&nbsp;000&nbsp;символов)</li>
              <li>Форум курса для&nbsp;вопросов преподавателю и&nbsp;группе</li>
              <li>Фоновые уведомления (<code>SendCourseNotification</code>) о&nbsp;дедлайнах</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(6, 16, dark=False, act_num=2)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 07: Block 2 - PDF Certificates & QR Verification
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-07" data-slide="7" data-act="2" data-act-title="Путь студента" data-trans="zoom">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Автоматические PDF-сертификаты и QR-верификация", 7, badge_cls="badge-ok")}
      <div class="slide-body cols-54-46">
        <div class="flex-col" data-step="0">
          <div class="cert-sheet sheen-card tilt-card border-beam">
            <div class="cert-outer">
              <div class="cert-inner">
                <div class="cert-title">СЕРТИФИКАТ</div>
                <div class="cert-sub">ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА</div>
                <div class="cert-name">Мария Александровна Студентова</div>
                <div class="cert-line">Успешно прошёл(а) программу обучения:</div>
                <div class="cert-course">«Figma: прототипы и анимации»</div>
                <div class="cert-divider"></div>
                <div class="cert-verified">Верифицировано платформой SkillUp</div>
                <div class="cert-bottom">
                  <div class="cert-meta">Код проверки: <strong>A4F9E21C880B7D31</strong><br>Дата выдачи: 21.11.2026</div>
                  <div class="qr-wrap">
                    <img class="cert-qr-img" src="{imgs['cert_qr']}" alt="QR-код верификации" width="76" height="76">
                    <div class="qr-scan-line"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="caption-center mt-8">Серверный макет <code>CertificatePdf.php</code> (формат A4 альбомный, шрифт DejaVu Sans)</div>
        </div>
        <div class="col-stack">
          <div class="card pad-14 left-cobalt tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
            <h3 class="h3-sm">Условие и маршрут выпуска</h3>
            <p class="p-sm mt-4">Автовыдача через <code>POST /v1/courses/{{id}}/certificate</code> после 100% уроков (порог теста сейчас не блокирует выдачу — опция в&nbsp;Roadmap).</p>
          </div>
          <div class="card pad-14 left-ok tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <h3 class="h3-sm">Идемпотентность при нагрузке</h3>
            <p class="p-sm mt-4">Индекс <code>UNIQUE(user_id, course_id)</code>: повторный клик возвращает готовый диплом; рендер PDF вынесен за пределы транзакции БД.</p>
          </div>
          <div class="card pad-14 left-pink tilt-card stagger-item" style="--stagger-idx:2;" data-step="2">
            <h3 class="h3-sm">Безопасный рендеринг PDF</h3>
            <p class="p-sm mt-4">Dompdf с кириллицей DejaVu Sans, экранированием HTML и&nbsp;флагами <code>isRemoteEnabled=false</code>, <code>isPhpEnabled=false</code>.</p>
          </div>
          <div class="card pad-14 left-indigo tilt-card stagger-item" style="--stagger-idx:3;" data-step="2">
            <h3 class="h3-sm">Мгновенная QR-верификация</h3>
            <p class="p-sm mt-4">Endroid QR кодирует <code>/verify?code=&lt;16-hex&gt;</code> (<code>random_bytes</code>). Работодатель проверяет диплом по публичной ссылке.</p>
          </div>
        </div>
      </div>
      {footer_html(7, 16, dark=False, act_num=2)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 08: Block 3 - WebRTC & Live Webinars (Dark) — Dynamic SVG Placeholder
    # ID: #webrtc-mesh-svg (Cinema SVG Engine live mount)
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-dark scene-08" data-slide="8" data-act="3" data-act-title="Интерактивные технологии" data-trans="split" data-block-start="3">
      <div class="bg-orb orb-pink" style="left:720px;top:20px;width:420px;height:420px;"></div>
      <div class="bg-orb orb-cobalt" style="left:40px;top:280px;width:340px;height:340px;"></div>
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "Встроенные WebRTC-вебинары без внешних сервисов", 8, dark=True, badge_cls="badge-dark-pink")}
      
      <div class="slide-body">
        <!-- Live SVG Stage Container for cinema_svg.js -->
        <div id="webrtc-mesh-svg" class="webrtc-stage-wrapper tilt-card border-beam" data-step="0" style="min-height:330px; margin-bottom:14px;">
          <div class="cinema-svg-container" id="webrtc-fallback-box" style="height:330px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
              <span class="pulse-dot" style="width:10px; height:10px; background:#10B981;"></span>
              <strong style="color:#F8FAFC; font-size:16px; letter-spacing:0.02em;">WebRTC SFU &amp; P2P Mesh Engine Active</strong>
              <span style="background:rgba(255,255,255,0.08); padding:3px 10px; border-radius:12px; font-size:12px; color:#94A3B8;">VP8 / Opus · Workerman WS :5002</span>
            </div>
            <div style="font-size:13px; color:#94A3B8; text-align:center;">
              Интерактивная SVG-топология медиапотоков (преподаватель, студенты, signaling hub, пакеты Bezier).
            </div>
          </div>
        </div>

        <div class="grid-3 gap-14 stagger-group">
          <div class="kpi-card-dark tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
            <div class="kpi-bar bg-dark-pink"></div>
            <div class="kpi-val c-dark-pink kpi-spring">P2P &amp; SFU</div>
            <div class="kpi-name">Гибридная топология</div>
            <div class="kpi-desc">До 500 участников через SFU, Workerman сигналинг</div>
          </div>
          <div class="kpi-card-dark tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <div class="kpi-bar bg-lemon"></div>
            <div class="kpi-val c-lemon kpi-spring">&lt; 50 мс</div>
            <div class="kpi-name">Задержка медиапотока</div>
            <div class="kpi-desc">Прямой UDP стриминг без транскодинга на сервере</div>
          </div>
          <div class="kpi-card-dark tilt-card stagger-item" style="--stagger-idx:2;" data-step="1">
            <div class="kpi-bar bg-dark-ok"></div>
            <div class="kpi-val c-dark-ok kpi-spring">0 ₽ / мес</div>
            <div class="kpi-name">Экономия на Zoom</div>
            <div class="kpi-desc">Без абонентской платы и риска блокировок зарубежных ВКС</div>
          </div>
        </div>
      </div>
      {footer_html(8, 16, dark=True, act_num=3)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 09: Block 3 - Real-time Chat, Polls & Moderation
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-09" data-slide="9" data-act="3" data-act-title="Интерактивные технологии" data-trans="next">
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "Интерактивный чат, антифлуд и пульс аудитории", 9, badge_cls="badge-pink")}
      <div class="slide-body cols-50-50">
        <div class="card pad-14 chat-card tilt-card border-beam" data-step="0">
          <div class="row-between chat-head">
            <div class="chat-title-box">
              <span class="live-dot-pink"></span>
              <strong>Вебинарная комната · Чат эфира</strong>
            </div>
            <span class="badge badge-pink badge-spring">Workerman WS</span>
          </div>
          <div class="chat-stream mt-10">
            <div class="chat-msg msg-teacher stagger-item" style="--stagger-idx:0;">
              <span class="chat-author c-pink">Преподаватель:</span>
              <span class="chat-txt">Коллеги, начинаем разбор архитектуры. Задавайте вопросы в чат!</span>
            </div>
            <div class="chat-msg msg-student stagger-item" style="--stagger-idx:1;">
              <span class="chat-author c-cobalt">Алексей (Студент):</span>
              <span class="chat-txt">Подскажите, как работает защита от нарезки видео?</span>
            </div>
            <div class="chat-msg msg-teacher stagger-item" style="--stagger-idx:2;">
              <span class="chat-author c-pink">Преподаватель:</span>
              <span class="chat-txt">Используется HLS AES-128 с временными HMAC-ключами на 300 секунд.</span>
            </div>
            <div class="chat-poll-box mt-10 stagger-item" style="--stagger-idx:3;">
              <div class="poll-question">Опрос: Насколько понятен механизм сигналинга?</div>
              <div class="poll-bar-wrap mt-6">
                <div class="poll-bar-fill" style="width:78%; background:var(--pink);"></div>
                <span class="poll-pct">78% — Всё прозрачно</span>
              </div>
            </div>
          </div>
        </div>

        <div class="col-stack">
          <div class="card pad-14 left-pink tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
            <h3 class="h3-sm">Anti-flood &amp; Rate Limiting</h3>
            <p class="p-sm mt-4">Ограничение: не более 5 сообщений за 10 секунд (<code>AtomicThrottle</code>). Защита от спам-ботов и срыва трансляций.</p>
          </div>
          <div class="card pad-14 left-cobalt tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <h3 class="h3-sm">Роли и модерация в реальном времени</h3>
            <p class="p-sm mt-4">Права модератора: временный мут участника, удаление некорректных сообщений, закрепление важных тезисов преподавателя.</p>
          </div>
          <div class="card pad-14 left-ok tilt-card stagger-item" style="--stagger-idx:2;" data-step="1">
            <h3 class="h3-sm">Интерактивные опросы и фидбек</h3>
            <p class="p-sm mt-4">Мгновенный сбор голосов слушателей во время трансляции без перезагрузки страницы (latency &lt; 50 ms).</p>
          </div>
        </div>
      </div>
      {footer_html(9, 16, dark=False, act_num=3)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 10: Block 3 - QuizEngine & Interactive Lessons
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-10" data-slide="10" data-act="3" data-act-title="Интерактивные технологии" data-trans="next">
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ", "QuizEngine · 4 типа тестирования и тренажёр знаний", 10, badge_cls="badge-pink")}
      <div class="slide-body cols-46-54">
        <div class="card pad-10 flex-col tilt-card border-beam" data-step="0">
          <div class="row-between mb-8">
            <span class="card-head-sm">Экран интерактивного урока (/lesson)</span>
            <span class="badge badge-cobalt badge-spring">HLS + QuizEngine</span>
          </div>
          <div class="img-box"><img src="{imgs['lesson']}" alt="Экран урока"></div>
        </div>

        <div class="col-stack">
          <div class="grid-2 gap-12">
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:0;" data-step="1">
              <span class="badge badge-cobalt mb-6 badge-spring">SINGLE CHOICE</span>
              <h4 class="h4-sm">Один верный ответ</h4>
              <p class="p-xs mt-4">Классические тесты для проверки фактологии и базовых определений.</p>
            </div>
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
              <span class="badge badge-ok mb-6 badge-spring">MULTI CHOICE</span>
              <h4 class="h4-sm">Множественный выбор</h4>
              <p class="p-xs mt-4">Комплексный анализ: выбор всех подходящих архитектурных решений.</p>
            </div>
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:2;" data-step="1">
              <span class="badge badge-pink mb-6 badge-spring">NUMERIC / TEXT</span>
              <h4 class="h4-sm">Точный ответ / код</h4>
              <p class="p-xs mt-4">Проверка числовых расчётов, регулярных выражений и сниппетов кода.</p>
            </div>
            <div class="card pad-12 tilt-card stagger-item" style="--stagger-idx:3;" data-step="1">
              <span class="badge badge-indigo mb-6 badge-spring">ORDERING</span>
              <h4 class="h4-sm">Упорядочивание</h4>
              <p class="p-xs mt-4">Выстраивание этапов конвейера CI/CD или шагов шифрования видео.</p>
            </div>
          </div>

          <div class="card pad-14 left-ok tilt-card stagger-item mt-10" style="--stagger-idx:4;" data-step="2">
            <h3 class="h3-sm">Мгновенная проверка и защита от читерства</h3>
            <p class="p-sm mt-4">Проверка ответов вынесена на сервер в <code>QuizEngine.php</code>. Клиент не хранит правильные ключи; начисление <code>XP</code> защищено транзакцией БД.</p>
          </div>
        </div>
      </div>
      {footer_html(10, 16, dark=False, act_num=3)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 11: Block 4 - Access & Personal Data Security (Dark)
    # --------------------------------------------------------------------------
    p_cards_data = [
        ("Меры 152-ФЗ (Персональные данные)", "Хранение в РФ", "База MySQL и файлы размещаются на инфраструктуре в РФ (self-hosted). В публичных API поля скрыты, действия пишутся в журнал аудита.", "c-dark-cobalt", "bg-dark-cobalt"),
        ("Аутентификация и сессии", "JWT HS256 + 2FA", "Защита токенами в куках HttpOnly + 2FA TOTP (Google Authenticator) при входе. Защита от брутфорса и автоблокировка.", "c-lemon", "bg-lemon"),
        ("Ролевая модель и доступ (RBAC)", "Laravel Policies", "3 роли: студент, преподаватель, администратор. Проверка прав на уровне middleware и политик на каждом API-эндпоинте.", "c-dark-ok", "bg-dark-ok"),
        ("Безопасность по OWASP Top 10", "A01..A10 меры", "Защита от SQL-инъекций (Eloquent ORM), XSS (экранирование), CSRF, SSRF (белый список ffprobe) и лимитирование запросов.", "c-dark-pink", "bg-dark-pink"),
    ]
    p_cards = "".join(
        f"""<div class="kpi-card-dark pad-16 flex-col tilt-card stagger-item" style="--stagger-idx:{p_idx};" data-step="{0 if p_idx < 2 else 1}">
          <div class="row-between mb-8">
            <span class="badge {bg} badge-spring">{tag}</span>
          </div>
          <h3 class="{col} h3-sm mb-6">{t}</h3>
          <p class="p-sm opacity-90">{d}</p>
        </div>"""
        for p_idx, (t, tag, d, col, bg) in enumerate(p_cards_data)
    )
    slides.append(f"""
    <section class="slide slide-dark scene-11" data-slide="11" data-act="4" data-act-title="Надёжность и безопасность" data-trans="split" data-block-start="4">
      <div class="bg-orb orb-indigo" style="left:650px;top:40px;width:400px;height:400px;"></div>
      <div class="bg-orb orb-cobalt" style="left:60px;top:330px;width:300px;height:300px;"></div>
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Защита доступа, аккаунтов и персональных данных", 11, dark=True, badge_cls="badge-dark-indigo")}
      <div class="slide-body grid-2x2 gap-16">
        {p_cards}
      </div>
      {footer_html(11, 16, dark=True, act_num=4)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 12: Block 4 - HLS AES-128 Video Encryption & FileStorage Zero Trust
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-12" data-slide="12" data-act="4" data-act-title="Надёжность и безопасность" data-trans="next">
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Шифрование видео (HLS AES-128) и защита файлов", 12, badge_cls="badge-indigo")}
      <div class="slide-body cols-50-50">
        <div class="card pad-16 flex-col tilt-card border-beam" data-step="1">
          <span class="badge badge-cobalt mb-6 badge-spring">VIDEOPIPELINE.PHP · HLS AES-128</span>
          <h3 class="h3-md mb-10">Конвейер шифрования видеоуроков</h3>
          <div class="pipe-step bg-slate100 stagger-item" style="--stagger-idx:0;">
            <h4 class="c-ink">1. Проверка контейнера и локальный fallback</h4>
            <p>Файл до&nbsp;2&nbsp;ГБ проверяет <code>ffprobe</code> (<code>-protocol_whitelist file</code> против SSRF). Если ffmpeg не&nbsp;установлен, возможен откат на&nbsp;<code>mode=original</code>.</p>
          </div>
          <div class="pipe-arrow pipe-pulse">↓</div>
          <div class="pipe-step bg-cobalt-soft stagger-item" style="--stagger-idx:1;">
            <h4 class="c-cobalt">2. Нарезка HLS и шифрование AES-128-CBC</h4>
            <p>Очередь <code>ProcessVideo</code> режет видео в&nbsp;<code>.ts</code> и&nbsp;шифрует AES-128 с&nbsp;одним случайным ключом (16&nbsp;байт) и&nbsp;случайным IV на&nbsp;урок (<code>video_keys</code>).</p>
          </div>
          <div class="pipe-arrow pipe-pulse">↓</div>
          <div class="pipe-step bg-ok-soft stagger-item" style="--stagger-idx:2;">
            <h4 class="c-ok">3. Защита выдачи от выкачивания (не DRM)</h4>
            <p>Плейлист, ключ <code>/key/{{lesson}}</code> (TTL&nbsp;300&nbsp;с) и&nbsp;сегменты (7200&nbsp;с) проверяют <code>CourseAccess</code> и&nbsp;HMAC; запись экрана клиента не&nbsp;блокируется.</p>
          </div>
        </div>

        <div class="card pad-16 flex-col tilt-card" data-step="2">
          <span class="badge badge-pink mb-6 badge-spring">FILESTORAGE.PHP · ZERO TRUST</span>
          <h3 class="h3-md mb-10">Защита от вредоносных загрузок</h3>
          <div class="sec-step left-pink stagger-item" style="--stagger-idx:0;">
            <h4>Блокировка расширений и конфигов сервера</h4>
            <p>Запрещены 25&nbsp;исполняемых расширений (<code>.php</code>, <code>.phtml</code>, <code>.phar</code>, <code>.exe</code>, <code>.sh</code>, <code>.ps1</code>), включая двойные (<code>report.php.txt</code>), и&nbsp;конфиги <code>.htaccess</code> / <code>web.config</code>.</p>
          </div>
          <div class="sec-step left-cobalt mt-12 stagger-item" style="--stagger-idx:1;">
            <h4>Инспекция реальных байтов (Magic Bytes)</h4>
            <p>Расширению и&nbsp;MIME из&nbsp;запроса сервер не&nbsp;доверяет: проверяются первые 512&nbsp;байт на&nbsp;скрытый PHP-код (<code>&lt;?php</code>), ELF, Windows PE&nbsp;(<code>MZ</code>), shebang (<code>#!</code>) и&nbsp;PHAR.</p>
          </div>
          <div class="sec-step left-ok mt-12 stagger-item" style="--stagger-idx:2;">
            <h4>Изоляция путей и приватная раздача</h4>
            <p>Имя файла формирует только сервер; хранилище лежит вне&nbsp;<code>public/</code> на&nbsp;диске <code>storage/app/files</code> (S3&nbsp;— в&nbsp;плане), а&nbsp;скачивание идёт по&nbsp;HMAC <code>FileLinks</code> (3&nbsp;ч).</p>
          </div>
        </div>
      </div>
      {footer_html(12, 16, dark=False, act_num=4)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 13: Block 4 - Standards Compliance & Quality Matrix — Shared FLIP Origin
    # data-flip-id="flip-fin-badge" on Pillar 01 (Меры защиты по 152-ФЗ)
    # --------------------------------------------------------------------------
    cols_s13 = [
        ("Меры защиты по 152-ФЗ", "ЛОКАЛИЗАЦИЯ В РФ", "top-cobalt", "badge-cobalt", "c-cobalt", 'data-flip-id="flip-fin-badge"', [
            ("Хранение данных в РФ", "База MySQL и&nbsp;хранилище файлов разворачиваются на&nbsp;сервере заказчика без зарубежного SaaS."),
            ("Технические меры и оговорки", "Свой WebRTC и&nbsp;РФ STUN-серверы; для&nbsp;полного комплаенса 152-ФЗ школа добавляет чекбокс согласия и&nbsp;регламенты."),
            ("Минимизация и аудит", "Доступ к&nbsp;ПДн разграничен по&nbsp;ролям, в&nbsp;публичных API поля скрыты, действия пишутся в&nbsp;<code>Audit</code>."),
        ]),
        ("OWASP Top 10 · Практика защиты", "ВЕБ-БЕЗОПАСНОСТЬ", "top-ok", "badge-ok", "c-ok", "", [
            ("A01 · Access Control", "Laravel Policies, <code>CourseAccess</code> и&nbsp;сверка активной роли по&nbsp;БД на&nbsp;каждом запросе."),
            ("A03 / A10 · Injection и SSRF", "ORM Eloquent + FormRequest, экранирование PDF, запрет сети в&nbsp;Dompdf и&nbsp;белый список <code>ffprobe</code>."),
            ("A05 / A06 · Конфиг и EOL-стек", "Лимиты JSON, <code>AtomicThrottle</code>. Baseline PHP&nbsp;7.4 / Laravel&nbsp;8&nbsp;(EOL) запланирован к&nbsp;апгрейду в&nbsp;Q1–Q2."),
        ]),
        ("Тестирование и CI-конвейер", "КАЧЕСТВО И НАДЁЖНОСТЬ", "top-indigo", "badge-indigo", "c-indigo", "", [
            ("48 автотестов PHPUnit", "10&nbsp;файлов: 18 Feature-тестов (<code>ApiSmoke</code>, <code>Access</code>, <code>CertificateFlow</code>) и&nbsp;30 Unit-тестов (<code>Quiz</code>, <code>Files</code>, <code>Hub</code>)."),
            ("Статический анализ и CI", "Конвейер GitHub Actions (<code>.github/workflows/ci.yml</code>): <code>php -l</code>, PHPUnit и&nbsp;PHPStan Level&nbsp;5."),
            ("Предсказуемость схемы", "Идемпотентность дипломов и&nbsp;посещаемости, автосверка БД через <code>skillup:schema-diff</code>."),
        ]),
    ]
    cols_h13 = ""
    for c_idx, (t, tag, topc, bcls, cc, flip, items) in enumerate(cols_s13):
        st = 0 if c_idx == 0 else 1
        its = "".join(f'<div class="std-item stagger-item" style="--stagger-idx:{i};"><h4 class="{cc}">{it}</h4><p>{idsc}</p></div>' for i, (it, idsc) in enumerate(items))
        cols_h13 += f"""
        <div class="card pad-16 flex-col {topc} tilt-card stagger-item border-beam" style="--stagger-idx:{c_idx};" {flip} data-step="{st}">
          <span class="badge {bcls} mb-8 badge-spring">{tag}</span>
          <h3 class="h3-md mb-10 std-title">{t}</h3>
          <div class="std-list">{its}</div>
        </div>"""

    slides.append(f"""
    <section class="slide slide-light scene-13" data-slide="13" data-act="4" data-act-title="Надёжность и безопасность" data-trans="next">
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Соответствие стандартам безопасности и контроль качества", 13, badge_cls="badge-indigo")}
      <div class="slide-body grid-3 gap-16">
        {cols_h13}
      </div>
      {footer_html(13, 16, dark=False, act_num=4)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 14: Block 5 - Economics & Payback — Shared FLIP Target & SVG Chart
    # data-flip-id="flip-fin-badge" on -82% KPI Card
    # ID: #tco-live-chart-svg (Cinema SVG Engine live mount)
    # --------------------------------------------------------------------------
    slides.append(f"""
    <section class="slide slide-light scene-14" data-slide="14" data-act="5" data-act-title="Окупаемость и развитие" data-trans="morph" data-block-start="5">
      {header_html("БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Финансовая модель TCO: SaaS vs SkillUp On-Premise", 14, badge_cls="badge-lemon")}
      <div class="slide-body">
        <!-- Live SVG Stage Container for cinema_svg.js -->
        <div id="tco-live-chart-svg" class="tco-stage-wrapper tilt-card border-beam" data-step="0" style="min-height:310px; margin-bottom:14px;">
          <div class="cinema-svg-container" id="tco-fallback-box" style="height:310px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
              <span class="pulse-dot" style="width:10px; height:10px; background:#0B5C41;"></span>
              <strong style="color:#14152E; font-size:16px;">TCO &amp; Payback Interactive Engine Active</strong>
              <span style="background:rgba(11,92,65,0.1); color:#0B5C41; padding:3px 10px; border-radius:12px; font-size:12px; font-weight:700;">−82% TCO · Точка окупаемости 6,7 мес.</span>
            </div>
            <div style="font-size:13px; color:#5B5E78; text-align:center;">
              Интерактивный график окупаемости со сглаженными кривыми Безье и переключателем 1 год / 3 года.
            </div>
          </div>
        </div>

        <div class="grid-3 gap-16 mt-6 stagger-group">
          <div class="card econ-kpi border-beam tilt-card stagger-item" style="--stagger-idx:0;" data-flip-id="flip-fin-badge" data-step="1">
            <div class="econ-pill bg-ok-soft c-ok kpi-spring" data-count="82" data-prefix="−" data-suffix="%" data-final="−82%">−82%</div>
            <div>
              <h4>Экономия на инфраструктуре</h4>
              <p>135&nbsp;тыс.&nbsp;₽/год вместо 760&nbsp;тыс.&nbsp;₽/год (SaaS связка LMS + Zoom + видео)</p>
            </div>
          </div>
          <div class="card econ-kpi tilt-card stagger-item" style="--stagger-idx:1;" data-step="1">
            <div class="econ-pill bg-cobalt-soft c-cobalt kpi-spring" data-count="6.7" data-suffix=" мес" data-final="6,7 мес">6,7 мес</div>
            <div>
              <h4>Срок окупаемости внедрения</h4>
              <p>При бюджете 350&nbsp;тыс.&nbsp;₽ точка пересечения затрат наступает на&nbsp;7-м месяце</p>
            </div>
          </div>
          <div class="card econ-kpi tilt-card stagger-item" style="--stagger-idx:2;" data-step="1">
            <div class="econ-pill bg-lemon c-ink kpi-spring" data-count="257" data-suffix="%" data-final="257%">257%</div>
            <div>
              <h4>ROI за 24 месяца</h4>
              <p>Чистая экономия ~900&nbsp;тыс.&nbsp;₽ за&nbsp;2&nbsp;года; эквивалентно 36&nbsp;продажам курсов</p>
            </div>
          </div>
        </div>
      </div>
      {footer_html(14, 16, dark=False, act_num=5)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 15: Block 5 - Roadmap (12-18 Months) — Shared FLIP Origin
    # data-flip-id="flip-portal-card" on Readiness Bar
    # --------------------------------------------------------------------------
    quarters = [
        ("Q1 · 1–3 МЕС", "Стабилизация и масштабирование", "bg-cobalt-soft c-cobalt", "top-cobalt", [
            "Апгрейд стека: PHP 8.2 + Laravel 11",
            "Redis для очередей, кэша и веб-сокетов",
            "Поддержка внешнего S3-хранилища видео",
        ]),
        ("Q2 · 4–6 МЕС", "Медиасервер и качество связи", "bg-ok-soft c-ok", "top-ok", [
            "Переход на WebRTC SFU (до 1000 участников)",
            "Адаптивный битрейт (ABR) для слабых сетей",
            "Полноценная доска для рисования на вебинаре",
        ]),
        ("Q3 · 7–12 МЕС", "Монетизация и комплаенс", "bg-pink-soft c-pink", "top-pink", [
            "Интеграция оплат: СБП, ЮKassa, Тинькофф",
            "Чекбоксы согласий и автооферты по 152-ФЗ",
            "Мобильное PWA-приложение для студентов",
        ]),
        ("Q4 · 13–18 МЕС", "Интеллектуальные сервисы", "bg-lemon c-ink", "top-lemon", [
            "AI-тьютор на базе локальной LLM",
            "Суммаризация вебинаров по Whisper-субтитрам",
            "Предиктивная аналитика риска отчисления студентов",
        ]),
    ]
    q_cols = ""
    for q_idx, (qn, qt, pcls, topc, bullets) in enumerate(quarters):
        st = 0 if q_idx < 2 else 1
        bl = "".join(f'<div class="rm-bullet stagger-item" style="--stagger-idx:{b_i};"><span>• {b}</span></div>' for b_i, b in enumerate(bullets))
        q_cols += f"""
        <div class="rm-col tilt-card stagger-item" style="--stagger-idx:{q_idx};" data-step="{st}">
          <div class="rm-pill {pcls}">{qn}</div>
          <div class="card pad-14 rm-card {topc}">
            <h3 class="h3-sm mb-10">{qt}</h3>
            <div class="rm-bullets">{bl}</div>
          </div>
        </div>"""

    slides.append(f"""
    <section class="slide slide-light scene-15" data-slide="15" data-act="5" data-act-title="Окупаемость и развитие" data-trans="next">
      {header_html("БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Дорожная карта развития платформы (12–18 месяцев)", 15, badge_cls="badge-lemon")}
      <div class="slide-body">
        <div class="rm-wrapper">
          <div class="rm-line rm-line-glow" data-step="0"></div>
          <div class="grid-4 gap-16">{q_cols}</div>
        </div>
        <div class="readiness-bar mt-14 tilt-card border-beam stagger-item" style="--stagger-idx:4;" data-flip-id="flip-portal-card" data-step="1">
          <span class="badge bg-cobalt c-white badge-spring">ИНВЕСТИЦИОННЫЙ ЗАДЕЛ</span>
          <p>Задел в коде: <code>FileStorage</code> готов к&nbsp;S3, транскрибация Whisper работает в&nbsp;<code>GenerateSubtitles</code>, схема масштабирования <code>WebinarHub</code> спроектирована.</p>
        </div>
      </div>
      {footer_html(15, 16, dark=False, act_num=5)}
    </section>
    """)

    # --------------------------------------------------------------------------
    # SLIDE 16: Final Summary (Dark) — Shared FLIP Target
    # data-flip-id="flip-portal-card" on Final CTA
    # --------------------------------------------------------------------------
    sums = [
        ("01 · Платформа", "Единый self-hosted стек на&nbsp;Laravel&nbsp;8 + React + MySQL (112&nbsp;API&nbsp;/v1/*, 38&nbsp;таблиц) без&nbsp;SaaS-привязки.", "c-dark-cobalt", "bg-dark-cobalt", "Laravel · React · MySQL"),
        ("02 · Студент", "Бесшовный путь от&nbsp;регистрации и&nbsp;каталога до&nbsp;XP-рейтинга и&nbsp;PDF-сертификата с&nbsp;QR-проверкой.", "c-dark-ok", "bg-dark-ok", "JWT · XP · QR A4"),
        ("03 · Интерактив", "Встроенный WebRTC (Workerman&nbsp;WS), антифлуд-чат, 4&nbsp;типа тестов, практикумы и&nbsp;Whisper.", "c-dark-pink", "bg-dark-pink", "WS :5002 · QuizEngine"),
        ("04 · Надёжность", "JWT&nbsp;HS256, 2FA&nbsp;TOTP, Policies, видео HLS&nbsp;AES-128, magic bytes, меры 152-ФЗ и&nbsp;OWASP.", "c-dark-indigo", "bg-dark-indigo", "AES-128 · 152-ФЗ"),
        ("05 · Экономика", "Снижение TCO на&nbsp;82%, окупаемость внедрения за&nbsp;6,7&nbsp;мес. (ROI&nbsp;257% за&nbsp;24&nbsp;мес.) и&nbsp;план на&nbsp;18&nbsp;мес.", "c-lemon", "bg-lemon", "−82% TCO · 6,7 мес."),
    ]
    sum_html = "".join(
        f"""<div class="dark-card pad-18 flex-col final-sum-card tilt-card stagger-item" style="--stagger-idx:{s_idx};" data-step="0">
          <div class="kpi-bar {b}"></div>
          <h4 class="{c} fs-15 mt-14 mb-8">{t}</h4>
          <p class="dark-p">{d}</p>
          <div class="final-tag">{ftag}</div>
        </div>"""
        for s_idx, (t, d, c, b, ftag) in enumerate(sums)
    )
    slides.append(f"""
    <section class="slide slide-dark scene-16" data-slide="16" data-act="5" data-act-title="Окупаемость и развитие" data-trans="zoom" data-block-start="1">
      <div class="bg-orb orb-cobalt" style="left:700px;top:-40px;width:420px;height:420px;"></div>
      <div class="bg-orb orb-lemon" style="left:120px;top:380px;width:280px;height:280px;"></div>
      <div class="top-accent bg-lemon"></div>
      
      <div class="final-head">
        {logo_html(dark=True)}
        <span class="badge badge-dark-cobalt badge-spring" data-step="0">ИТОГИ ЗАЩИТЫ ПРОЕКТА</span>
      </div>
      
      <h2 class="final-h2 kinetic-title kinetic-cinema" data-step="0">
        <span class="masked-line" style="--line-idx:0;"><span class="line-inner">SkillUp — готовая российская LMS</span></span>
        <span class="masked-line" style="--line-idx:1;"><span class="line-inner">с защитой контента, вебинарами</span></span>
        <span class="masked-line" style="--line-idx:2;"><span class="line-inner">и быстрой окупаемостью</span></span>
      </h2>
      
      <div class="grid-5 gap-14 mt-18 stagger-group">
        {sum_html}
      </div>
      
      <div class="final-cta mt-20 tilt-card border-beam stagger-item" style="--stagger-idx:5;" data-flip-id="flip-portal-card" data-step="1">
        <div>
          <h3>Спасибо за внимание! Готов ответить на вопросы комиссии.</h3>
          <p>Автономная сборка · Open Server 5.4.3 / Linux · PHP 7.4 / Laravel 8 · MySQL 5.7+ · React SPA</p>
        </div>
        <div class="cta-pill"><span class="pulse-dot"></span>SKILLUP · /HEALTH = OK</div>
      </div>
      {footer_html(16, 16, dark=True, act_num=5)}
    </section>
    """)

    return "\n".join(slides)


# ==============================================================================
# 4. PUBLIC ENTRYPOINTS
# ==============================================================================

def get_scenes_html(imgs: dict[str, str] = None) -> tuple[str, list[str]]:
    """
    Primary API contract for Lead HTML:
    Returns (slides_html, speaker_notes) where:
    - slides_html: combined string of 16 semantic HTML <section> slides
    - speaker_notes: list of 16 speaker note strings
    """
    if imgs is None or not isinstance(imgs, dict):
        imgs = get_default_imgs()
    else:
        # Merge with defaults to ensure all keys exist
        defaults = get_default_imgs()
        merged = dict(defaults)
        merged.update(imgs)
        imgs = merged

    html = build_slides_html(imgs)
    return html, SPEAKER_NOTES


SCENES_BASE_CSS = """
:root {
  --bg-light: #F2F4FB;
  --surface: #FFFFFF;
  --ink: #14152E;
  --muted: #5B5E78;
  --line: #DFE2F0;
  --slate100: #E9ECF7;
  --slate300: #C9CDE2;
  --cobalt: #2F4BFF;
  --cobalt-h: #2238D6;
  --cobalt-soft: #E8ECFF;
  --indigo: #5B4BFF;
  --indigo-soft: #ECE9FF;
  --lemon: #FFE45C;
  --pink: #D81B7A;
  --pink-soft: #FDE7F2;
  --danger: #C2264B;
  --ok: #0B5C41;
  --ok-bg: #D6F5E8;

  --dark-bg: #0F1020;
  --dark-surface: #171932;
  --dark-line: #292A4A;
  --dark-text: #F1F2FB;
  --dark-muted: #A3A7C8;
  --dark-cobalt: #8FA3FF;
  --dark-cobalt-soft: #1D2350;
  --dark-indigo: #B7A6FF;
  --dark-indigo-bg: #231F4D;
  --dark-pink: #FF80BF;
  --dark-pink-soft: #3A1830;
  --dark-ok: #8FE3BE;
  --dark-ok-bg: #113D31;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 100%;
  height: 100%;
  background: #090A14;
  font-family: 'Golos Text', 'Segoe UI', system-ui, sans-serif;
  color: var(--ink);
  overflow: hidden;
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.92em;
  background: rgba(47, 75, 255, 0.09);
  padding: 1px 5px;
  border-radius: 5px;
}
.slide-dark code {
  background: rgba(143, 163, 255, 0.16);
  color: #DCE2FF;
}

.viewport {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.deck {
  width: 1280px;
  height: 720px;
  position: relative;
  transform-origin: center center;
  overflow: hidden;
  border-radius: 6px;
}

.slide {
  width: 1280px;
  height: 720px;
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 28px 48px 22px 48px;
  overflow: hidden;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  z-index: 1;
  transition: opacity 0.20s ease,
              transform 0.36s cubic-bezier(0.22, 1, 0.36, 1),
              visibility 0s linear 0.36s;
}
.slide > *:not(.bg-orb):not(.top-accent):not(.xp-slide-track) { position: relative; z-index: 2; }
.slide.active {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  z-index: 3;
  transform: none;
  transition: opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.44s cubic-bezier(0.22, 1, 0.36, 1),
              visibility 0s linear 0s;
}
body.instant-mode .slide { transition: none !important; }
.slide.pre-next { transform: translate3d(42px, 0, 0) scale(0.985); opacity: 0; transition: none !important; }
.slide.pre-prev { transform: translate3d(-42px, 0, 0) scale(0.985); opacity: 0; transition: none !important; }
.slide.pre-zoom { transform: scale(0.92); opacity: 0; transition: none !important; }
.slide.pre-split { transform: scale(1.04); opacity: 0; transition: none !important; }

/* Subtle XP Track + Animated Ambient Orbs + Wipe */
.xp-slide-track { position: absolute; top: 0; left: 0; right: 0; height: 5px; background: rgba(20, 21, 46, 0.08); z-index: 4; }
.slide-dark .xp-slide-track { background: rgba(255, 255, 255, 0.08); }
.xp-slide-fill { height: 100%; border-radius: 0 3px 3px 0; }

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(66px);
  opacity: 0.24;
  pointer-events: none;
  z-index: 0;
  animation: orbFloat 9s ease-in-out infinite alternate;
}
.orb-cobalt { background: #2F4BFF; }
.orb-pink { background: #D81B7A; animation-delay: -3s; }
.orb-indigo { background: #5B4BFF; animation-delay: -2s; }
.orb-lemon { background: #FFE45C; opacity: 0.14; animation-delay: -4s; }
@keyframes orbFloat {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  100% { transform: translate3d(18px, -14px, 0) scale(1.07); }
}

.xp-wipe {
  position: absolute; top: 0; bottom: 0; left: -45%; width: 42%;
  background: linear-gradient(112deg, transparent 0%, rgba(47,75,255,0.24) 30%, rgba(216,27,122,0.34) 55%, rgba(255,228,92,0.42) 78%, transparent 100%);
  pointer-events: none; z-index: 60; opacity: 0;
}
.xp-wipe.go { animation: xpSweep 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
@keyframes xpSweep {
  0% { transform: translate3d(0, 0, 0); opacity: 0.95; }
  100% { transform: translate3d(380%, 0, 0); opacity: 0; }
}

/* Step-by-step Entrance Animations */
body:not(.instant-mode) .slide [data-step] {
  opacity: 0;
  transition-property: opacity, transform, clip-path;
  transition-duration: 0.44s;
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--d, 0ms);
  will-change: opacity, transform;
}
body:not(.instant-mode) .slide [data-step][data-anim="pop"] { transform: translate3d(0, 14px, 0) scale(0.92); }
body:not(.instant-mode) .slide [data-step][data-anim="up"] { transform: translate3d(0, 24px, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="right"] { transform: translate3d(-32px, 0, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="left"] { transform: translate3d(32px, 0, 0); }
body:not(.instant-mode) .slide [data-step][data-anim="wipe"] { clip-path: inset(0 100% 0 0); transform: none; }
body:not(.instant-mode) .slide [data-step][data-anim="fade"] { transform: none; }
body:not(.instant-mode) .slide.active [data-step].is-visible {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
  clip-path: inset(0 0 0 0);
}
body.instant-mode .slide [data-step] {
  opacity: 1 !important;
  transform: none !important;
  clip-path: none !important;
  transition: none !important;
}
body.instant-mode .bg-orb,
body.instant-mode .float-hero,
body.instant-mode .flow-dash,
body.instant-mode .flow-dot,
body.instant-mode .qr-scan-line,
body.instant-mode .sheen-card::after,
body.instant-mode .pipe-pulse,
body.instant-mode .rm-line-glow::after,
body.instant-mode .pulse-dot {
  animation: none !important;
}
body.instant-mode .qr-scan-line,
body.instant-mode .xp-toast,
body.instant-mode .xp-wipe { display: none !important; }

.slide-light { background: var(--bg-light); color: var(--ink); }
.slide-dark { background: var(--dark-bg); color: var(--dark-text); }

.top-accent { position: absolute; top: 0; left: 0; right: 0; height: 6px; }
.bg-cobalt { background: var(--cobalt); }
.bg-lemon { background: var(--lemon); }
.bg-cobalt-soft { background: var(--cobalt-soft); }
.bg-indigo-soft { background: var(--indigo-soft); }
.bg-ok-soft { background: var(--ok-bg); }
.bg-pink-soft { background: var(--pink-soft); }
.bg-slate100 { background: var(--slate100); }
.bg-dark-cobalt { background: var(--dark-cobalt); }
.bg-dark-indigo { background: var(--dark-indigo); }
.bg-dark-ok { background: var(--dark-ok); }
.bg-dark-pink { background: var(--dark-pink); }
.bg-pink { background: var(--pink); }

.c-cobalt { color: var(--cobalt); }
.c-cobalt-h { color: var(--cobalt-h); }
.c-indigo { color: var(--indigo); }
.c-ok { color: var(--ok); }
.c-pink { color: var(--pink); }
.c-ink { color: var(--ink); }
.c-lemon { color: var(--lemon); }
.c-dark-cobalt { color: var(--dark-cobalt); }
.c-dark-indigo { color: var(--dark-indigo); }
.c-dark-ok { color: var(--dark-ok); }
.c-dark-pink { color: var(--dark-pink); }

/* Logo */
.logo { display: inline-flex; align-items: center; gap: 4px; font-family: 'Unbounded', 'Segoe UI', sans-serif; font-weight: 800; font-size: 22px; line-height: 1; }
.logo-sm { font-size: 17px; }
.logo-skill { color: var(--ink); letter-spacing: -0.02em; }
.logo-dark .logo-skill { color: #FFFFFF; }
.logo-up { background: var(--lemon); color: var(--ink); padding: 4px 8px; border-radius: 7px; font-size: 0.9em; }

/* Header & Footer */
.slide-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.header-left { display: flex; flex-direction: column; gap: 7px; }
.slide-title { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 24px; font-weight: 700; line-height: 1.15; letter-spacing: -0.01em; }
.slide-dark .slide-title { color: #FFFFFF; }
.header-line { height: 1.5px; background: var(--line); margin: 12px 0 14px 0; flex-shrink: 0; }
.slide-dark .header-line { background: var(--dark-line); }

.slide-body { flex: 1; display: flex; flex-direction: column; min-height: 0; }

.slide-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--muted);
  flex-shrink: 0;
}
.slide-dark .slide-footer { border-top-color: var(--dark-line); color: var(--dark-muted); }
.page-num { font-weight: 700; color: var(--ink); }
.slide-dark .page-num { color: var(--dark-text); }

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.badge-cobalt { background: var(--cobalt-soft); color: var(--cobalt); }
.badge-indigo { background: var(--indigo-soft); color: var(--indigo); }
.badge-ok { background: var(--ok-bg); color: var(--ok); }
.badge-pink { background: var(--pink-soft); color: var(--pink); }
.badge-slate { background: var(--slate100); color: var(--ink); }
.badge-lemon { background: var(--lemon); color: var(--ink); }
.badge-dark-cobalt { background: var(--dark-cobalt-soft); color: var(--dark-cobalt); border: 1px solid var(--dark-line); }
.badge-dark-indigo { background: var(--dark-indigo-bg); color: var(--dark-indigo); border: 1px solid var(--dark-line); }
.badge-dark-lemon { background: #2D2A1E; color: var(--lemon); }
.badge-dark-ok { background: var(--dark-ok-bg); color: var(--dark-ok); }
.badge-dark-pink { background: var(--dark-pink-soft); color: var(--dark-pink); }

/* Cards */
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.dark-card {
  background: var(--dark-surface);
  border: 1px solid var(--dark-line);
  border-radius: 14px;
}
.pad-10 { padding: 10px 12px; }
.pad-12 { padding: 12px 14px; }
.pad-14 { padding: 14px 16px; }
.pad-16 { padding: 16px 18px; }
.pad-18 { padding: 18px 20px; }

.mt-4 { margin-top: 4px; }
.mt-6 { margin-top: 6px; }
.mt-8 { margin-top: 8px; }
.mt-10 { margin-top: 10px; }
.mt-12 { margin-top: 12px; }
.mt-14 { margin-top: 14px; }
.mt-16 { margin-top: 16px; }
.mt-18 { margin-top: 18px; }
.mt-20 { margin-top: 20px; }
.mb-6 { margin-bottom: 6px; }
.mb-8 { margin-bottom: 8px; }
.mb-10 { margin-bottom: 10px; }

/* Layouts */
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; }
.grid-2x2 { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; flex: 1; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); }
.grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); }
.grid-2-centered { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; width: 78%; margin: 18px auto 0 auto; }

.gap-12 { gap: 12px; }
.gap-14 { gap: 14px; }
.gap-16 { gap: 16px; }

.cols-60-40 { display: grid; grid-template-columns: 1.48fr 1fr; gap: 18px; }
.cols-58-42 { display: grid; grid-template-columns: 1.42fr 1fr; gap: 18px; }
.cols-54-46 { display: grid; grid-template-columns: 1.18fr 1fr; gap: 20px; }
.cols-46-54 { display: grid; grid-template-columns: 0.92fr 1.08fr; gap: 18px; }
.cols-46-54 > .col-stack > .card:last-child { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.cols-50-50 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

.col-stack { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.flex-col { display: flex; flex-direction: column; min-height: 0; }
.row-between { display: flex; align-items: center; justify-content: space-between; }

/* Slide 1 Hero */
.hero-grid { display: grid; grid-template-columns: 1.04fr 1fr; gap: 24px; align-items: center; margin-top: 8px; }
.hero-left { display: flex; flex-direction: column; }
.hero-h1 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 31px; font-weight: 700; line-height: 1.14; color: #FFFFFF; margin-top: 16px; }
.hero-sub { font-size: 15px; line-height: 1.48; color: var(--dark-muted); margin-top: 16px; }
.mockup-frame { background: var(--dark-surface); border: 1px solid var(--dark-line); border-radius: 16px; padding: 10px; height: 420px; display: flex; align-items: center; justify-content: center; transition: box-shadow 0.25s ease; }
.mockup-frame img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; }
.float-hero { animation: heroFloat 5.5s ease-in-out infinite alternate; }
@keyframes heroFloat {
  0% { transform: translate3d(0, 0px, 0); }
  100% { transform: translate3d(0, -6px, 0); }
}

/* Hover micro-polish (shadow only to avoid transform conflict) */
.card, .dark-card, .kpi-card-dark { transition: box-shadow 0.22s ease, border-color 0.22s ease; }
.card:hover { box-shadow: 0 10px 24px rgba(20, 21, 46, 0.08); }
.dark-card:hover, .kpi-card-dark:hover { border-color: rgba(143, 163, 255, 0.45); box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35); }

.kpi-row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: auto; }
.kpi-card-dark { background: var(--dark-surface); border: 1px solid var(--dark-line); border-radius: 14px; padding: 14px 16px; }
.kpi-bar { width: 42px; height: 5px; border-radius: 99px; }
.kpi-val { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 24px; font-weight: 700; margin-top: 10px; }
.kpi-name { font-size: 13.5px; font-weight: 700; color: #FFFFFF; margin-top: 4px; }
.kpi-desc { font-size: 12px; color: var(--dark-muted); margin-top: 2px; }

/* Slide 2 Agenda */
.agenda-card { padding: 18px 20px; position: relative; overflow: hidden; display: flex; flex-direction: column; min-height: 215px; }
.agenda-card::before { content: ""; position: absolute; left: 0; top: 18px; bottom: 18px; width: 6px; border-radius: 0 4px 4px 0; }
.acc-cobalt::before { background: var(--cobalt); }
.acc-indigo::before { background: var(--indigo); }
.acc-ok::before { background: var(--ok); }
.acc-pink::before { background: var(--pink); }
.acc-ink::before { background: var(--ink); }
.acc-lemon::before { background: var(--lemon); }
.acc-cobalt-h::before { background: var(--cobalt-h); }
.agenda-top { display: flex; justify-content: space-between; align-items: center; }
.num-pill { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 14px; font-weight: 700; padding: 5px 12px; border-radius: 999px; }
.range-pill { font-size: 11px; font-weight: 700; color: var(--muted); background: var(--slate100); padding: 4px 10px; border-radius: 999px; }
.agenda-card h3 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 15.5px; font-weight: 700; margin-top: 14px; line-height: 1.25; }
.agenda-card p { font-size: 13px; color: var(--muted); line-height: 1.42; margin-top: 8px; }

/* Slide 3 Mission */
.mission-banner { background: var(--cobalt); border-radius: 14px; padding: 16px 20px; color: #FFFFFF; }
.mission-text { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 16px; font-weight: 700; line-height: 1.32; margin-top: 8px; }
.border-ok { border-color: var(--ok); border-width: 1.5px; }
.clean-list { list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; line-height: 1.34; }
.clean-list li { position: relative; padding-left: 14px; }
.clean-list li::before { content: "•"; position: absolute; left: 0; font-weight: 700; }
.muted-list { color: var(--muted); }
.ink-list { color: var(--ink); }
.sm-list { font-size: 12px; gap: 5px; }
.dark-list { color: var(--dark-muted); font-size: 12.5px; gap: 7px; }
.role-code { font-size: 11px; font-weight: 800; letter-spacing: 0.04em; }
.role-name { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 13.5px; font-weight: 700; margin-top: 3px; }
.role-desc { font-size: 11.5px; color: var(--muted); line-height: 1.28; margin-top: 4px; }
.card-head-sm { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 13px; font-weight: 700; }
.img-box { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.img-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
.soft-box { background: var(--slate100); border-radius: 10px; padding: 10px 12px; }
.soft-box-line { background: var(--slate100); border-radius: 10px; padding: 8px 12px; font-size: 11.5px; color: var(--muted); line-height: 1.3; }

/* Slide 4 Architecture */
.arch-body { gap: 10px; }
.arch-row { display: grid; grid-template-columns: 215px 1fr; gap: 14px; padding: 10px 14px; align-items: stretch; flex: 1; }
.arch-label { display: flex; align-items: center; justify-content: center; text-align: center; border-radius: 10px; padding: 8px 10px; font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 11.5px; font-weight: 700; line-height: 1.3; }
.arch-cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; align-items: center; }
.arch-col h4 { font-size: 13.5px; font-weight: 700; color: var(--ink); }
.arch-col p { font-size: 11.8px; color: var(--muted); line-height: 1.32; margin-top: 3px; }
.qa-strip { background: var(--dark-bg); color: var(--lemon); border-radius: 10px; padding: 9px 16px; font-size: 12px; font-weight: 700; text-align: center; }

/* Slide 5 Steps */
.steps-row { display: flex; align-items: stretch; gap: 6px; }
.step-card { flex: 1; padding: 12px 12px; position: relative; overflow: hidden; border-top-width: 5px; }
.top-cobalt { border-top: 5px solid var(--cobalt); }
.top-cobalt-h { border-top: 5px solid var(--cobalt-h); }
.top-indigo { border-top: 5px solid var(--indigo); }
.top-ok { border-top: 5px solid var(--ok); }
.top-pink { border-top: 5px solid var(--pink); }
.top-lemon { border-top: 5px solid var(--lemon); }
.top-ink { border-top: 5px solid var(--ink); }
.step-num { display: inline-block; background: var(--slate100); font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
.step-card h4 { font-size: 13px; font-weight: 700; margin-top: 8px; line-height: 1.2; }
.step-card p { font-size: 11.5px; color: var(--muted); line-height: 1.3; margin-top: 6px; }
.step-arrow { display: flex; align-items: center; font-size: 16px; font-weight: 800; color: var(--slate300); }
.previews-row { flex: 1; min-height: 0; }
.preview-title { font-size: 12.5px; font-weight: 700; margin-bottom: 6px; }
.img-box-sm { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.img-box-sm img { max-width: 100%; max-height: 215px; object-fit: contain; }
.preview-sub { font-size: 11px; color: var(--muted); text-align: center; margin-top: 6px; }

/* Slide 6 & 7 */
.h3-sm { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 14px; font-weight: 700; line-height: 1.25; }
.h3-md { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 15.5px; font-weight: 700; line-height: 1.25; }
.p-sm { font-size: 12.2px; color: var(--muted); line-height: 1.38; }

.cert-sheet { background: #FFFFFF; border: 1px solid var(--line); border-radius: 12px; padding: 16px; flex: 1; display: flex; position: relative; overflow: hidden; }
.sheen-card::after {
  content: ""; position: absolute; top: -40%; bottom: -40%; left: -35%; width: 26%;
  background: linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%);
  animation: certSheen 5.5s ease-in-out infinite; pointer-events: none;
}
@keyframes certSheen {
  0%, 55% { transform: translateX(0); opacity: 0; }
  75% { opacity: 0.9; }
  100% { transform: translateX(520%); opacity: 0; }
}
.qr-wrap { position: relative; width: 76px; height: 76px; overflow: hidden; border-radius: 4px; }
.qr-scan-line {
  position: absolute; left: 2px; right: 2px; top: 4px; height: 2px;
  background: linear-gradient(90deg, transparent, #2F4BFF, #0B5C41, transparent);
  box-shadow: 0 0 8px rgba(47,75,255,0.75);
  animation: qrScan 2.6s ease-in-out infinite alternate; pointer-events: none;
}
@keyframes qrScan {
  0% { transform: translateY(4px); }
  100% { transform: translateY(66px); }
}
.cert-outer { border: 4px solid #2563EB; flex: 1; padding: 9px; display: flex; }
.cert-inner { border: 1.5px solid #1E3A8A; flex: 1; padding: 24px 28px 18px 28px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.cert-title { font-size: 28px; font-weight: 800; color: #1E3A8A; letter-spacing: 0.04em; margin-top: 10px; }
.cert-sub { font-size: 12px; font-weight: 700; color: var(--muted); margin-top: 6px; letter-spacing: 0.06em; }
.cert-name { font-size: 21px; font-weight: 700; color: var(--ink); margin-top: 28px; }
.cert-line { font-size: 12.5px; color: var(--muted); margin-top: 18px; }
.cert-course { font-size: 17px; font-weight: 700; color: #2563EB; margin-top: 8px; }
.cert-divider { width: 58%; height: 1px; background: var(--slate300); margin: 16px auto 7px auto; }
.cert-verified { font-size: 11.5px; font-weight: 700; color: #1E3A8A; }
.cert-bottom { width: 100%; margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; text-align: left; }
.cert-qr-img { border: 1px solid var(--line); border-radius: 4px; }
.cert-meta { font-size: 11px; color: var(--muted); line-height: 1.5; }
.caption-center { font-size: 11.5px; color: var(--muted); text-align: center; }
.caption-left { font-size: 11px; color: var(--muted); }

.left-cobalt { border-left: 5px solid var(--cobalt); }
.left-indigo { border-left: 5px solid var(--indigo); }
.left-ok { border-left: 5px solid var(--ok); }
.left-pink { border-left: 5px solid var(--pink); }
.left-ink { border-left: 5px solid var(--ink); }
.left-dark-cobalt { border-left: 6px solid var(--dark-cobalt); }
.left-dark-lemon { border-left: 6px solid var(--lemon); }
.left-dark-ok { border-left: 6px solid var(--dark-ok); }
.left-dark-pink { border-left: 6px solid var(--dark-pink); }

/* Slide 8 WebRTC */
.dark-banner { background: var(--dark-surface); border: 1px solid var(--dark-line); border-left: 5px solid var(--dark-cobalt); border-radius: 12px; padding: 12px 18px; font-size: 13.5px; font-weight: 700; color: #FFFFFF; }
.bold { font-weight: 700; }
.fs-13 { font-size: 13px; }
.fs-15 { font-size: 15px; }
.rtc-flow { display: grid; grid-template-columns: 1fr 70px 1.45fr 70px 1.15fr; align-items: center; gap: 6px; }
.rtc-node { border-radius: 12px; padding: 14px 16px; min-height: 128px; display: flex; flex-direction: column; justify-content: center; }
.rtc-speaker { background: var(--cobalt); color: #FFFFFF; text-align: center; }
.rtc-speaker p { font-size: 12px; color: var(--cobalt-soft); margin-top: 6px; line-height: 1.35; }
.rtc-hub { background: var(--dark-bg); border: 1.5px solid var(--lemon); color: var(--dark-text); }
.rtc-hub ul { list-style: none; font-size: 12px; margin-top: 7px; line-height: 1.45; }
.rtc-hub li::before { content: "• "; color: var(--lemon); }
.rtc-students { background: var(--dark-ok-bg); border: 1px solid var(--dark-ok); text-align: center; }
.rtc-students p { font-size: 12px; color: var(--dark-text); margin-top: 6px; line-height: 1.35; }
.rtc-node h4 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 13px; font-weight: 700; }
.rtc-arrow { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.rtc-arrow span { display: block; font-size: 10.5px; font-weight: 700; color: var(--dark-muted); }
.rtc-svg-arrow { display: block; overflow: visible; }
.flow-dash { animation: flowDash 1.1s linear infinite; }
@keyframes flowDash { to { stroke-dashoffset: -26; } }
.flow-dot { animation: flowDot 1.6s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
.flow-dot-2 { animation-delay: 0.4s; }
@keyframes flowDot {
  0% { transform: translateX(0); opacity: 0.2; }
  15% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateX(44px); opacity: 0.15; }
}
.dark-h4 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 13.5px; font-weight: 700; color: #FFFFFF; }
.dark-h3 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 16px; font-weight: 700; color: #FFFFFF; }

/* Slide 9 & 10 */
.proto-grid { display: grid; grid-template-columns: 165px 1fr; gap: 8px 14px; align-items: center; }
.proto-in { font-size: 13px; color: var(--ink); font-weight: 600; }
.proto-out { font-size: 12.5px; color: var(--muted); }
.q-list { display: flex; flex-direction: column; gap: 7px; }
.q-item { display: flex; align-items: center; gap: 10px; background: var(--slate100); padding: 7px 10px; border-radius: 8px; font-size: 12px; }
.q-item code { min-width: 142px; font-weight: 700; color: var(--cobalt); background: transparent; padding: 0; }
.ok-line { font-size: 11.5px; font-weight: 700; color: var(--ok); }

/* Slide 12 Pipeline */
.pipe-step { border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; flex: 1; display: flex; flex-direction: column; justify-content: center; }
.pipe-step h4 { font-size: 13.5px; font-weight: 700; margin-bottom: 4px; }
.pipe-step p { font-size: 12px; color: var(--ink); line-height: 1.38; }
.pipe-arrow { text-align: center; font-size: 16px; font-weight: 800; color: var(--slate300); line-height: 1.1; margin: 2px 0; }
.pipe-pulse { color: var(--cobalt); animation: pipePulse 1.8s ease-in-out infinite; }
@keyframes pipePulse {
  0%, 100% { opacity: 0.45; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(3px); }
}
.sec-step { background: var(--bg-light); border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; flex: 1; display: flex; flex-direction: column; justify-content: center; }
.sec-step h4 { font-size: 13.5px; font-weight: 700; color: var(--ink); margin-bottom: 5px; }
.sec-step p { font-size: 12px; color: var(--muted); line-height: 1.38; }

/* Slide 11 Security Grid */
.grid-2x2 .dark-card { display: flex; flex-direction: column; justify-content: center; }
.grid-2x2 .dark-list { font-size: 13.5px; line-height: 1.46; gap: 10px; }

/* Slide 13 Standards */
.std-title { min-height: 40px; }
.std-list { display: flex; flex-direction: column; gap: 10px; flex: 1; }
.std-item { background: var(--bg-light); border: 1px solid var(--line); border-radius: 10px; padding: 11px 13px; flex: 1; }
.std-item h4 { font-size: 13px; font-weight: 700; margin-bottom: 4px; }
.std-item p { font-size: 11.8px; color: var(--ink); line-height: 1.35; }

/* Slide 14 Economics */
.charts-row { flex: 1; min-height: 0; }
.chart-card { display: flex; align-items: center; justify-content: center; overflow: hidden; }
.chart-card img { max-width: 100%; max-height: 325px; object-fit: contain; }
.econ-kpi { display: flex; align-items: center; gap: 14px; padding: 12px 14px; }
.econ-pill { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 16px; font-weight: 700; padding: 10px 14px; border-radius: 12px; white-space: nowrap; }
.econ-kpi h4 { font-size: 13.5px; font-weight: 700; }
.econ-kpi p { font-size: 11.5px; color: var(--muted); line-height: 1.3; margin-top: 3px; }

/* Slide 15 Roadmap */
.rm-wrapper { position: relative; flex: 1; display: flex; flex-direction: column; }
.rm-wrapper > .grid-4 { flex: 1; }
.rm-line { position: absolute; top: 20px; left: 12%; right: 12%; height: 4px; background: var(--slate300); z-index: 0; overflow: hidden; }
.rm-line-glow::after {
  content: ""; position: absolute; inset: 0; width: 32%;
  background: linear-gradient(90deg, transparent, var(--cobalt), var(--pink), var(--lemon), transparent);
  animation: rmGlow 3.2s linear infinite;
}
@keyframes rmGlow {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(420%); }
}
.rm-col { display: flex; flex-direction: column; align-items: center; z-index: 1; height: 100%; }
.rm-pill { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 14px; font-weight: 700; padding: 8px 24px; border-radius: 999px; margin-bottom: 14px; }
.pill-cobalt { background: var(--cobalt); color: #FFFFFF; }
.pill-ok { background: var(--ok); color: #FFFFFF; }
.pill-pink { background: var(--pink); color: #FFFFFF; }
.pill-lemon { background: var(--lemon); color: var(--ink); }
.rm-card { width: 100%; flex: 1; display: flex; flex-direction: column; }
.rm-bullets { display: flex; flex-direction: column; gap: 10px; flex: 1; }
.rm-bullet { background: var(--bg-light); border-radius: 10px; padding: 10px 12px; font-size: 12px; line-height: 1.38; color: var(--ink); flex: 1; display: flex; align-items: center; }
.readiness-bar { background: var(--cobalt-soft); border: 1px solid var(--cobalt); border-radius: 10px; padding: 10px 16px; font-size: 12.5px; font-weight: 700; color: var(--cobalt-h); text-align: center; }

/* Slide 16 Final */
.final-head { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
.final-h2 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 25px; font-weight: 700; line-height: 1.24; color: #FFFFFF; margin-top: 18px; }
.grid-5 { flex: 1; margin-top: 22px; margin-bottom: 22px; }
.final-sum-card { justify-content: flex-start; }
.dark-p { font-size: 13px; color: var(--dark-text); line-height: 1.46; }
.final-tag { margin-top: auto; padding-top: 10px; border-top: 1px solid var(--dark-line); font-size: 11px; font-weight: 700; color: var(--dark-muted); letter-spacing: 0.02em; }
.final-cta { margin-top: auto; background: var(--cobalt); border-radius: 16px; padding: 24px 30px; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
.final-cta h3 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 22px; font-weight: 700; color: #FFFFFF; }
.final-cta p { font-size: 13.5px; color: var(--cobalt-soft); margin-top: 6px; }
.cta-pill { background: var(--lemon); color: var(--ink); font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 14px; font-weight: 700; padding: 14px 22px; border-radius: 999px; white-space: nowrap; display: inline-flex; align-items: center; gap: 10px; }
.pulse-dot {
  width: 10px; height: 10px; border-radius: 50%; background: var(--ok);
  box-shadow: 0 0 0 0 rgba(11, 92, 65, 0.7);
  animation: healthPulse 1.8s infinite;
}
@keyframes healthPulse {
  0% { box-shadow: 0 0 0 0 rgba(11, 92, 65, 0.65); }
  70% { box-shadow: 0 0 0 9px rgba(11, 92, 65, 0); }
  100% { box-shadow: 0 0 0 0 rgba(11, 92, 65, 0); }
}

/* Step Dots in HUD + XP Toast + TCO Calculator Modal */
.step-dots { display: inline-flex; align-items: center; gap: 4px; margin: 0 4px; }
.step-dot { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,0.25); transition: transform 0.2s, background 0.2s; }
.step-dot.done { background: var(--lemon); transform: scale(1.15); }

.xp-toast {
  position: fixed; top: 16px; right: 20px; z-index: 160;
  background: rgba(15, 16, 32, 0.92); color: var(--lemon);
  border: 1px solid rgba(255, 228, 92, 0.35);
  border-radius: 999px; padding: 7px 14px;
  font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 11px; font-weight: 700;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  opacity: 0; transform: translateY(-10px) scale(0.95); pointer-events: none;
  transition: opacity 0.26s ease, transform 0.26s ease;
}
.xp-toast.show { opacity: 1; transform: translateY(0) scale(1); }

.tco-modal {
  position: fixed; inset: 0; background: rgba(9, 10, 20, 0.84); backdrop-filter: blur(8px);
  z-index: 250; display: none; align-items: center; justify-content: center;
}
.tco-modal.open { display: flex; }
.tco-panel {
  width: 660px; max-width: 92vw; background: var(--dark-surface); border: 1px solid var(--dark-line);
  border-radius: 18px; padding: 24px 28px; color: var(--dark-text); box-shadow: 0 24px 60px rgba(0,0,0,0.55);
}
.tco-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.tco-head h3 { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 16px; color: #FFFFFF; }
.tco-sliders { display: grid; gap: 14px; }
.tco-row { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.tco-row-top { display: flex; justify-content: space-between; color: var(--dark-muted); }
.tco-row-top strong { color: var(--lemon); font-family: 'Unbounded', 'Segoe UI', sans-serif; }
.tco-row input[type=range] { width: 100%; accent-color: var(--cobalt); cursor: pointer; }
.tco-out-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
.tco-out { background: var(--dark-bg); border: 1px solid var(--dark-line); border-radius: 12px; padding: 12px 14px; }
.tco-out span { font-size: 11px; color: var(--dark-muted); display: block; }
.tco-out strong { font-family: 'Unbounded', 'Segoe UI', sans-serif; font-size: 18px; color: #FFFFFF; display: block; margin-top: 4px; }
.tco-note { font-size: 11px; color: var(--dark-muted); margin-top: 14px; }

/* Interactive Controls HUD */
.hud {
  position: fixed;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(15, 16, 32, 0.88);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 6px 12px;
  border-radius: 999px;
  z-index: 100;
  color: #F1F2FB;
  font-size: 12px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
  transition: opacity 0.2s;
}
.hud.hidden { opacity: 0; pointer-events: none; }
.hud button {
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.12);
  color: #F1F2FB;
  padding: 5px 10px;
  border-radius: 999px;
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  font-weight: 600;
}
.hud button:hover { background: var(--cobalt); border-color: var(--cobalt); }
.hud-counter { font-weight: 700; padding: 0 6px; font-variant-numeric: tabular-nums; }
.progress-top { position: fixed; top: 0; left: 0; height: 3px; background: var(--lemon); z-index: 101; transition: width 0.25s; }

/* Grid Overview */
.grid-overlay {
  position: fixed; inset: 0; background: rgba(9, 10, 20, 0.94); z-index: 200;
  display: none; flex-direction: column; padding: 24px 36px; overflow-y: auto; color: #fff;
}
.grid-overlay.open { display: flex; }
.grid-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.grid-items { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.grid-thumb {
  background: var(--dark-surface); border: 2px solid var(--dark-line); border-radius: 10px;
  padding: 12px 14px; cursor: pointer; transition: border-color 0.15s;
}
.grid-thumb:hover, .grid-thumb.cur { border-color: var(--lemon); }
.grid-thumb-num { font-size: 11px; font-weight: 700; color: var(--dark-cobalt); }
.grid-thumb-title { font-size: 13px; font-weight: 600; margin-top: 4px; line-height: 1.3; }

/* Speaker Notes Drawer */
.notes-drawer {
  position: fixed; right: 18px; bottom: 62px; width: 420px; max-height: 45vh; overflow-y: auto;
  background: rgba(15, 16, 32, 0.95); border: 1px solid var(--dark-line); border-radius: 14px;
  padding: 16px 18px; color: #F1F2FB; z-index: 150; display: none; box-shadow: 0 12px 32px rgba(0,0,0,0.45);
}
.notes-drawer.open { display: block; }
.notes-drawer h4 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--lemon); margin-bottom: 8px; }
.notes-drawer p { font-size: 13px; line-height: 1.5; color: #DCE0F5; }

/* Print & PDF Export */
@page {
  size: 13.333in 7.5in;
  margin: 0;
}
@media print {
  html, body {
    width: 1280px !important;
    height: auto !important;
    background: none !important;
    overflow: visible !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .viewport { display: block !important; width: 1280px !important; height: auto !important; }
  .deck {
    width: 1280px !important;
    height: auto !important;
    transform: none !important;
  }
  .slide {
    display: flex !important;
    position: relative !important;
    width: 1280px !important;
    height: 720px !important;
    opacity: 1 !important;
    visibility: visible !important;
    transform: none !important;
    transition: none !important;
    page-break-after: always !important;
    break-after: page !important;
  }
  .slide [data-step] {
    opacity: 1 !important;
    transform: none !important;
    clip-path: none !important;
    transition: none !important;
  }
  .slide:last-of-type {
    page-break-after: auto !important;
    break-after: auto !important;
  }
  .hud, .progress-top, .grid-overlay, .notes-drawer, .xp-toast, .xp-wipe, .tco-modal, .bg-orb, .qr-scan-line { display: none !important; }
  .sheen-card::after, .rm-line-glow::after, .float-hero, .pipe-pulse, .flow-dash, .flow-dot, .pulse-dot { animation: none !important; }
}

/* ==========================================================================
   Cinema Edition Layout & HUD Integration
   ========================================================================== */
:root {
  --cinema-bg-dark: #0B0F19;
  --cinema-surface-dark: #131B2E;
  --cinema-border-dark: rgba(255, 255, 255, 0.08);
}

.slide-dark {
  background: var(--cinema-bg-dark) !important;
}

.slide {
  padding-bottom: 60px !important; /* Space for Bottom Cinema HUD */
}

.webrtc-stage-wrapper, .tco-stage-wrapper {
  width: 100%;
  border-radius: 16px;
  overflow: hidden;
  position: relative;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 16px 40px -10px rgba(0, 0, 0, 0.5);
}

.act-dots-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.act-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  transition: all 0.3s ease;
}

.slide-light .act-dot {
  background: rgba(20, 21, 46, 0.25);
}

.act-dot.active {
  width: 20px;
  border-radius: 4px;
  background: var(--cobalt);
  box-shadow: 0 0 10px rgba(47, 75, 255, 0.6);
}

.slide-dark .act-dot.active {
  background: var(--dark-cobalt);
  box-shadow: 0 0 10px rgba(143, 163, 255, 0.7);
}

.slide {
  user-select: none;
}
"""


if __name__ == "__main__":
    import sys
    print("Testing cinema_scenes_html.py generator...")
    imgs = get_default_imgs()
    html, notes = get_scenes_html(imgs)
    print(f"Generated {len(html)} bytes of HTML for {len(notes)} scenes.")
    
    # Assert all 4 FLIP pairs
    flips = ["flip-hero-engine", "flip-cabinet-screen", "flip-fin-badge", "flip-portal-card"]
    for f in flips:
        count = html.count(f'data-flip-id="{f}"')
        print(f"FLIP [{f}]: found {count} occurrences (expected at least 2)")
        assert count >= 2, f"FLIP key {f} has only {count} occurrences!"
        
    # Assert SVG placeholders
    assert 'id="webrtc-mesh-svg"' in html, "Missing #webrtc-mesh-svg placeholder!"
    assert 'id="tco-live-chart-svg"' in html, "Missing #tco-live-chart-svg placeholder!"
    
    # Assert kinetic typography
    assert '.kinetic-title' in html or 'kinetic-title' in html, "Missing .kinetic-title!"
    assert 'masked-line' in html, "Missing .masked-line!"
    assert 'line-inner' in html, "Missing .line-inner!"
    
    print("All assertions passed successfully!")
