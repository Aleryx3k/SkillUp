import base64
import json
from pathlib import Path

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
ASSETS_DIR = ROOT / "presentation" / "build" / "assets"
OUT_HTML = ROOT / "presentation" / "SkillUp_Presentation.html"


def img_b64(name: str) -> str:
    p = ASSETS_DIR / name
    data = p.read_bytes()
    return "data:image/png;base64," + base64.b64encode(data).decode("ascii")


def logo_html(dark: bool = False, small: bool = False) -> str:
    cls = "logo logo-dark" if dark else "logo"
    if small:
        cls += " logo-sm"
    return f'<div class="{cls}"><span class="logo-skill">Skill</span><span class="logo-up">Up</span></div>'


XP_COLOR_BY_BADGE = {
    "badge-cobalt": "#2F4BFF",
    "badge-ok": "#0B5C41",
    "badge-pink": "#D81B7A",
    "badge-indigo": "#5B4BFF",
    "badge-lemon": "#E5B800",
    "badge-dark-cobalt": "#8FA3FF",
    "badge-dark-ok": "#8FE3BE",
    "badge-dark-pink": "#FF80BF",
    "badge-dark-indigo": "#B7A6FF",
}


def header_html(block: str, title: str, num: int, total: int = 16, dark: bool = False, badge_cls: str = "badge-cobalt") -> str:
    pct = round((num / total) * 100, 2)
    bar_col = XP_COLOR_BY_BADGE.get(badge_cls, "#2F4BFF")
    return f"""
    <div class="xp-slide-track"><div class="xp-slide-fill" style="width:{pct}%;background:{bar_col};" data-step="0" data-anim="wipe"></div></div>
    <div class="slide-header">
      <div class="header-left">
        <span class="badge {badge_cls}" data-step="0" data-anim="fade">{block}</span>
        <h2 class="slide-title" data-step="0" data-anim="right" data-delay="40">{title}</h2>
      </div>
      {logo_html(dark=dark, small=True)}
    </div>
    <div class="header-line"></div>
    """


def footer_html(num: int, total: int = 16) -> str:
    return f"""
    <div class="slide-footer">
      <span>SkillUp · Удобное онлайн-образование с защищённым доступом</span>
      <span class="page-num">{num:02d} / {total:02d}</span>
    </div>
    """


def build_slides_html(imgs: dict[str, str]) -> str:
    slides = []

    # SLIDE 1: Hero Title (Dark)
    slides.append(f"""
    <section class="slide slide-dark active" data-slide="1" data-trans="fade">
      <div class="bg-orb orb-cobalt" style="left:640px;top:-40px;width:480px;height:480px;"></div>
      <div class="bg-orb orb-pink" style="left:90px;top:360px;width:320px;height:320px;"></div>
      <div class="top-accent bg-cobalt"></div>
      <div class="hero-grid">
        <div class="hero-left">
          {logo_html(dark=True)}
          <span class="badge badge-dark-cobalt mt-16" data-step="0" data-anim="fade">ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · ЗАЩИТА ПРОЕКТА</span>
          <h1 class="hero-h1" data-step="0" data-anim="right" data-delay="60">SkillUp — удобное онлайн-образование с&nbsp;защищённым доступом</h1>
          <p class="hero-sub" data-step="0" data-anim="right" data-delay="140">Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC-вебинары, защищённое HLS&nbsp;AES-128 видео, автопроверка знаний и&nbsp;PDF-сертификаты с&nbsp;QR-верификацией.</p>
        </div>
        <div class="hero-right" data-step="0" data-anim="pop" data-delay="120">
          <div class="mockup-frame dark-frame float-hero">
            <img src="{imgs['landing_dark']}" alt="SkillUp Dark Landing">
          </div>
        </div>
      </div>
      <div class="kpi-row-4">
        <div class="kpi-card-dark" data-step="1" data-anim="pop" data-delay="0">
          <div class="kpi-bar bg-dark-cobalt"></div>
          <div class="kpi-val c-dark-cobalt" data-count="112" data-final="112">112</div>
          <div class="kpi-name">API-маршрутов /v1/*</div>
          <div class="kpi-desc">22 API-контроллера Laravel</div>
        </div>
        <div class="kpi-card-dark" data-step="1" data-anim="pop" data-delay="90">
          <div class="kpi-bar bg-lemon"></div>
          <div class="kpi-val c-lemon" data-count="38" data-final="38">38</div>
          <div class="kpi-name">таблиц данных MySQL</div>
          <div class="kpi-desc">+ migrations, ключи UUIDv7</div>
        </div>
        <div class="kpi-card-dark" data-step="1" data-anim="pop" data-delay="180">
          <div class="kpi-bar bg-dark-ok"></div>
          <div class="kpi-val c-dark-ok">AES-128</div>
          <div class="kpi-name">шифрование видео</div>
          <div class="kpi-desc">HLS + подписанные ключи</div>
        </div>
        <div class="kpi-card-dark" data-step="1" data-anim="pop" data-delay="270">
          <div class="kpi-bar bg-dark-pink"></div>
          <div class="kpi-val c-dark-pink" data-count="0" data-from="99" data-suffix=" ₽" data-final="0 ₽">0 ₽</div>
          <div class="kpi-name">на лицензии ВКС</div>
          <div class="kpi-desc">свой WebRTC поверх WS</div>
        </div>
      </div>
    </section>
    """)

    # SLIDE 2: Agenda (5 blocks)
    blocks_s2 = [
        ("01", "Обзор платформы и миссия", "Слайды 3–4", "Формулировка миссии, решение проблем типовых LMS, ролевая модель и&nbsp;4-слойная архитектура системы.", "c-cobalt", "bg-cobalt-soft", "acc-cobalt"),
        ("02", "Путь студента", "Слайды 5–7", "Этапы от&nbsp;регистрации и&nbsp;выбора курса до&nbsp;кабинета, трекинга прогресса, XP-рейтинга и&nbsp;PDF-сертификата с&nbsp;QR.", "c-ok", "bg-ok-soft", "acc-ok"),
        ("03", "Интерактивные технологии", "Слайды 8–10", "Живые вебинары на&nbsp;своём WebRTC-сигналинге (Workerman&nbsp;WS), антифлуд-чат, 4&nbsp;типа тестов и&nbsp;практикумы.", "c-pink", "bg-pink-soft", "acc-pink"),
        ("04", "Надёжность и безопасность", "Слайды 11–13", "JWT HS256 + 2FA TOTP, защита доступа, шифрование видео HLS&nbsp;AES-128, magic bytes файлов, меры 152-ФЗ и&nbsp;OWASP.", "c-indigo", "bg-indigo-soft", "acc-indigo"),
        ("05", "Окупаемость и развитие", "Слайды 14–15", "Сравнение TCO (−82% затрат к&nbsp;SaaS), точка окупаемости (6,7&nbsp;мес., ROI&nbsp;257%&nbsp;за&nbsp;24&nbsp;мес.) и&nbsp;план на&nbsp;12–18&nbsp;мес.", "c-ink", "bg-lemon", "acc-lemon"),
    ]
    cards_s2_top = "".join(
        f"""<div class="card agenda-card {acc}" data-step="0" data-anim="pop" data-delay="{90 + idx * 90}">
          <div class="agenda-top">
            <span class="num-pill {bg} {col}">{n}</span>
            <span class="range-pill">{rng}</span>
          </div>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>"""
        for idx, (n, t, rng, d, col, bg, acc) in enumerate(blocks_s2[:3])
    )
    cards_s2_bot = "".join(
        f"""<div class="card agenda-card {acc}" data-step="1" data-anim="pop" data-delay="{idx * 110}">
          <div class="agenda-top">
            <span class="num-pill {bg} {col}">{n}</span>
            <span class="range-pill">{rng}</span>
          </div>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>"""
        for idx, (n, t, rng, d, col, bg, acc) in enumerate(blocks_s2[3:])
    )
    slides.append(f"""
    <section class="slide slide-light" data-slide="2" data-trans="next">
      {header_html("СТРУКТУРА ПРЕЗЕНТАЦИИ", "Пять ключевых блоков презентации SkillUp", 2)}
      <div class="slide-body">
        <div class="grid-3">{cards_s2_top}</div>
        <div class="grid-2-centered">{cards_s2_bot}</div>
      </div>
      {footer_html(2)}
    </section>
    """)

    # SLIDE 3: Block 1 - Mission & Value Prop
    slides.append(f"""
    <section class="slide slide-light" data-slide="3" data-trans="next" data-block-start="1">
      {header_html("БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "Миссия и ценностное предложение SkillUp", 3)}
      <div class="slide-body cols-60-40">
        <div class="col-stack">
          <div class="mission-banner" data-step="0" data-anim="right" data-delay="80">
            <span class="badge bg-lemon c-ink">МИССИЯ ПЛАТФОРМЫ</span>
            <p class="mission-text">Удобное онлайн-образование с защищённым доступом — единая среда без&nbsp;утечки контента и&nbsp;зависимости от&nbsp;внешних ВКС.</p>
          </div>
          <div class="grid-2 gap-14">
            <div class="card pad-14" data-step="1" data-anim="right" data-delay="0">
              <span class="badge badge-pink mb-8">ПРОБЛЕМЫ ТИПОВЫХ LMS</span>
              <ul class="clean-list muted-list">
                <li>Разрозненный стек: LMS + ВКС + видео</li>
                <li>Блокировки и&nbsp;оплата зарубежных ВКС</li>
                <li>Скачивание платных видео по&nbsp;прямой ссылке</li>
                <li>Ежемесячные SaaS-комиссии за&nbsp;учеников</li>
              </ul>
            </div>
            <div class="card pad-14 border-ok" data-step="1" data-anim="left" data-delay="110">
              <span class="badge badge-ok mb-8">РЕШЕНИЕ SKILLUP</span>
              <ul class="clean-list ink-list">
                <li>Единое окно: уроки, чат, тесты, практика</li>
                <li>Свой WebRTC поверх WS (STUN РФ; TURN)</li>
                <li>HLS AES-128 + HMAC-ссылки и&nbsp;водяной знак</li>
                <li>Полное владение (self-hosted) и&nbsp;свой бренд</li>
              </ul>
            </div>
          </div>
          <div class="grid-3 gap-12">
            <div class="card pad-12" data-step="2" data-anim="pop" data-delay="0">
              <div class="role-code c-cobalt">STUDENT</div>
              <div class="role-name">Студент</div>
              <div class="role-desc">Курсы, эфиры, тесты, задания, XP и&nbsp;сертификаты</div>
            </div>
            <div class="card pad-12" data-step="2" data-anim="pop" data-delay="95">
              <div class="role-code c-ok">TEACHER</div>
              <div class="role-name">Преподаватель</div>
              <div class="role-desc">Курсы, вебинары, проверка работ и&nbsp;отчёты</div>
            </div>
            <div class="card pad-12" data-step="2" data-anim="pop" data-delay="190">
              <div class="role-code c-pink">ADMIN</div>
              <div class="role-name">Администратор</div>
              <div class="role-desc">Роли, аудит доступа, сброс 2FA и&nbsp;заявки</div>
            </div>
          </div>
        </div>
        <div class="card pad-14 flex-col" data-step="0" data-anim="pop" data-delay="120">
          <div class="card-head-sm">Промо-витрина и точка входа студента</div>
          <div class="img-box mt-8">
            <img src="{imgs['landing_light']}" alt="SkillUp Landing">
          </div>
          <div class="soft-box mt-10">
            <ul class="clean-list ink-list sm-list">
              <li>Автономная поставка: единый домен для&nbsp;SPA и&nbsp;REST API <code>/v1/*</code></li>
              <li>Светлая и&nbsp;тёмная темы интерфейса</li>
              <li>Быстрый запуск на Open Server 5.4.3 или Linux-сервере</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(3)}
    </section>
    """)

    # SLIDE 4: Block 1 - Architecture & Tech Stack
    layers = [
        ("СЛОЙ 1 · КЛИЕНТ И UX", "badge-cobalt", [
            ("React SPA + Промо", "Собранный бандл в&nbsp;<code>public/assets/</code>, светлая и&nbsp;тёмная темы, экран 375–2560&nbsp;px."),
            ("Промо-лендинги", "<code>landing.html</code> и&nbsp;<code>landing2.html</code>: каталог, спикеры, заявки с&nbsp;капчей."),
            ("WebRTC-модуль", "Автономный <code>public/webinar-rtc.js</code>: видео, экран, опросы, запись <code>.webm</code>."),
        ]),
        ("СЛОЙ 2 · ПРИЛОЖЕНИЕ И API", "badge-ok", [
            ("Laravel 8 · PHP 7.4", "22&nbsp;API-контроллера (24&nbsp;всего), 112&nbsp;маршрутов <code>/v1/*</code>, JSON UTF-8."),
            ("Доступ и защита", "Stateless JWT HS256, 2FA TOTP, Laravel Policies и&nbsp;<code>AtomicThrottle</code>."),
            ("Оценка и дипломы", "<code>QuizEngine</code> (4&nbsp;типа), Dompdf + Endroid QR (PDF A4), журнал <code>Audit</code>."),
        ]),
        ("СЛОЙ 3 · REAL-TIME И ОЧЕРЕДИ", "badge-pink", [
            ("Workerman WS (:5002)", "<code>WebinarHub</code> (1&nbsp;процесс): до&nbsp;500&nbsp;чел./тип комнаты, WSS в&nbsp;prod."),
            ("Queue: ProcessVideo", "Проверка <code>ffprobe</code>, нарезка HLS + шифрование AES-128-CBC."),
            ("Queue: Whisper & Notify", "Субтитры <code>.vtt</code> через локальный Whisper и&nbsp;очередь уведомлений."),
        ]),
        ("СЛОЙ 4 · ДАННЫЕ И ФАЙЛЫ", "badge-indigo", [
            ("MySQL 5.7 / 8.0", "38&nbsp;таблиц (+ migrations), UUIDv7, время UTC и&nbsp;уникальные индексы."),
            ("Кэш и пагинация", "<code>PublicCatalogCache</code> (10&nbsp;мин без tags) и&nbsp;<code>OptionalPagination</code> списков."),
            ("Локальное хранилище", "Диск <code>storage/app/files</code> вне&nbsp;public/, выдача по&nbsp;HMAC (S3&nbsp;— в&nbsp;Roadmap)."),
        ]),
    ]
    layers_html = ""
    for l_idx, (ltitle, bcls, cols) in enumerate(layers):
        st_num = 0 if l_idx < 2 else 1
        dly = 90 + l_idx * 90 if l_idx < 2 else (l_idx - 2) * 140
        cols_h = "".join(f'<div class="arch-col"><h4>{ct}</h4><p>{cd}</p></div>' for ct, cd in cols)
        layers_html += f"""
        <div class="card arch-row" data-step="{st_num}" data-anim="right" data-delay="{dly}">
          <div class="arch-label {bcls}">{ltitle}</div>
          <div class="arch-cols">{cols_h}</div>
        </div>"""
    slides.append(f"""
    <section class="slide slide-light" data-slide="4" data-trans="next">
      {header_html("БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "Архитектура и технологический стек", 4)}
      <div class="slide-body arch-body">
        {layers_html}
        <div class="qa-strip" data-step="1" data-anim="pop" data-delay="280">
          Контроль качества: PHPUnit (48&nbsp;тестов, 10&nbsp;файлов, SQLite&nbsp;:memory:) &nbsp;•&nbsp; PHPStan Level&nbsp;5 &nbsp;•&nbsp; CI GitHub Actions &nbsp;•&nbsp; Open Server 5.4.3 / MySQL
        </div>
      </div>
      {footer_html(4)}
    </section>
    """)

    # SLIDE 5: Block 2 - Student Journey
    steps_s5 = [
        ("01", "Регистрация и вход", "JWT-сессия, капча и&nbsp;защита входа через 2FA&nbsp;TOTP", "top-cobalt", "c-cobalt"),
        ("02", "Выбор курса", "Кэшируемый каталог, модули, отзывы и&nbsp;заявка", "top-cobalt-h", "c-cobalt-h"),
        ("03", "Изучение уроков", "HLS-видео AES-128, .vtt, файлы 512&nbsp;МБ, заметки", "top-ok", "c-ok"),
        ("04", "Практика и эфиры", "WebRTC-вебинары, тесты (4&nbsp;типа), ДЗ&nbsp;128&nbsp;МБ", "top-pink", "c-pink"),
        ("05", "Трекинг прогресса", "Дашборд %, календарь активностей, XP&nbsp;и&nbsp;рейтинг", "top-indigo", "c-indigo"),
        ("06", "Сертификат", "Автовыдача PDF&nbsp;A4 и&nbsp;QR-проверка подлинности", "top-ok", "c-ok"),
    ]
    steps_html = ""
    for i, (num, st, sd, topc, txtc) in enumerate(steps_s5):
        arrow = f'<div class="step-arrow" data-step="0" data-anim="wipe" data-delay="{115 + i * 75}">→</div>' if i < 5 else ""
        steps_html += f"""
        <div class="card step-card {topc}" data-step="0" data-anim="pop" data-delay="{80 + i * 75}">
          <span class="step-num {txtc}">{num}</span>
          <h4>{st}</h4>
          <p>{sd}</p>
        </div>{arrow}"""

    slides.append(f"""
    <section class="slide slide-light" data-slide="5" data-trans="next" data-block-start="1">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Путь студента: 6 этапов от старта до сертификата", 5, badge_cls="badge-ok")}
      <div class="slide-body">
        <div class="steps-row">{steps_html}</div>
        <div class="grid-3 gap-16 mt-14 previews-row">
          <div class="card pad-10 flex-col" data-step="1" data-anim="pop" data-delay="0">
            <div class="preview-title">Этап 01 · Регистрация и капча</div>
            <div class="img-box-sm"><img src="{imgs['register']}" alt="Регистрация"></div>
            <div class="preview-sub">POST /v1/auth/register + /v1/public/captcha</div>
          </div>
          <div class="card pad-10 flex-col" data-step="1" data-anim="pop" data-delay="100">
            <div class="preview-title">Этап 02 · Программа курса и вебинары</div>
            <div class="img-box-sm"><img src="{imgs['catalog']}" alt="Курс и модули"></div>
            <div class="preview-sub">Модули, уроки, прогресс 67%, форум</div>
          </div>
          <div class="card pad-10 flex-col" data-step="1" data-anim="pop" data-delay="200">
            <div class="preview-title">Этапы 03–06 · Кабинет (тёмная тема)</div>
            <div class="img-box-sm"><img src="{imgs['cabinet_dark']}" alt="Кабинет студента (тёмная тема)"></div>
            <div class="preview-sub">Дашборд прогресса, ближайший эфир, заметки</div>
          </div>
        </div>
      </div>
      {footer_html(5)}
    </section>
    """)

    # SLIDE 6: Block 2 - Student Cabinet
    slides.append(f"""
    <section class="slide slide-light" data-slide="6" data-trans="next">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Личный кабинет, прогресс и мотивация", 6, badge_cls="badge-ok")}
      <div class="slide-body cols-58-42">
        <div class="card pad-14 flex-col" data-step="0" data-anim="pop" data-delay="90">
          <div class="row-between">
            <span class="card-head-sm">Рабочий экран студента (/cabinet)</span>
            <span class="badge badge-cobalt">Light + Dark темы</span>
          </div>
          <div class="img-box mt-10"><img src="{imgs['cabinet']}" alt="Кабинет студента"></div>
        </div>
        <div class="col-stack">
          <div class="card pad-14" data-step="1" data-anim="left" data-delay="0">
            <span class="badge badge-cobalt mb-6">DASHBOARD</span>
            <h3 class="h3-sm">Единый дашборд прогресса</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Сводка активных курсов и&nbsp;% прохождения по&nbsp;модулям</li>
              <li>Вход в&nbsp;ближайший вебинар в&nbsp;1&nbsp;клик прямо с&nbsp;главной</li>
              <li>Недельное расписание занятий и&nbsp;событий с&nbsp;RSVP</li>
            </ul>
          </div>
          <div class="card pad-14" data-step="1" data-anim="left" data-delay="115">
            <span class="badge badge-ok mb-6">XP &amp; RATING</span>
            <h3 class="h3-sm">Геймификация и удержание</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Начисление опыта&nbsp;(<code>XP</code>) за&nbsp;уроки и&nbsp;улучшение оценок</li>
              <li>Календарь ежедневной учебной активности (<code>Activity</code>)</li>
              <li>Таблица лидеров (<code>Rating</code>) с&nbsp;кэшированием на&nbsp;30&nbsp;с</li>
            </ul>
          </div>
          <div class="card pad-14" data-step="1" data-anim="left" data-delay="230">
            <span class="badge badge-pink mb-6">WORKFLOW</span>
            <h3 class="h3-sm">Инструменты глубокой работы</h3>
            <ul class="clean-list muted-list mt-6">
              <li>Личные заметки к&nbsp;каждому уроку (до&nbsp;5&nbsp;000&nbsp;символов)</li>
              <li>Форум курса для&nbsp;вопросов преподавателю и&nbsp;группе</li>
              <li>Фоновые уведомления (<code>SendCourseNotification</code>) о&nbsp;дедлайнах</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(6)}
    </section>
    """)

    # SLIDE 7: Block 2 - PDF Certificates & QR
    slides.append(f"""
    <section class="slide slide-light" data-slide="7" data-trans="zoom">
      {header_html("БЛОК 02 · ПУТЬ СТУДЕНТА", "Автоматические PDF-сертификаты и QR-верификация", 7, badge_cls="badge-ok")}
      <div class="slide-body cols-54-46">
        <div class="flex-col" data-step="0" data-anim="pop" data-delay="90">
          <div class="cert-sheet sheen-card">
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
          <div class="card pad-14 left-cobalt" data-step="1" data-anim="left" data-delay="0">
            <h3 class="h3-sm">Условие и маршрут выпуска</h3>
            <p class="p-sm mt-4">Автовыдача через <code>POST /v1/courses/{{id}}/certificate</code> после 100% уроков (порог теста сейчас не блокирует выдачу — опция в&nbsp;Roadmap).</p>
          </div>
          <div class="card pad-14 left-ok" data-step="1" data-anim="left" data-delay="115">
            <h3 class="h3-sm">Идемпотентность при нагрузке</h3>
            <p class="p-sm mt-4">Индекс <code>UNIQUE(user_id, course_id)</code>: повторный клик возвращает готовый диплом; рендер PDF вынесен за пределы транзакции БД.</p>
          </div>
          <div class="card pad-14 left-pink" data-step="2" data-anim="left" data-delay="0">
            <h3 class="h3-sm">Безопасный рендеринг PDF</h3>
            <p class="p-sm mt-4">Dompdf с кириллицей DejaVu Sans, экранированием HTML и&nbsp;флагами <code>isRemoteEnabled=false</code>, <code>isPhpEnabled=false</code>.</p>
          </div>
          <div class="card pad-14 left-indigo" data-step="2" data-anim="left" data-delay="115">
            <h3 class="h3-sm">Мгновенная QR-верификация</h3>
            <p class="p-sm mt-4">Endroid QR кодирует <code>/verify?code=&lt;16-hex&gt;</code> (<code>random_bytes</code>). Работодатель проверяет диплом по публичной ссылке.</p>
          </div>
        </div>
      </div>
      {footer_html(7)}
    </section>
    """)

    # SLIDE 8: Block 3 - WebRTC & Live Webinars (Dark)
    svg_flow_yellow = """<svg class="rtc-svg-arrow" width="64" height="30" viewBox="0 0 64 30" fill="none">
      <line x1="4" y1="15" x2="54" y2="15" stroke="rgba(255,228,92,0.28)" stroke-width="2.5" stroke-linecap="round"/>
      <line class="flow-dash" x1="4" y1="15" x2="54" y2="15" stroke="#FFE45C" stroke-width="2.5" stroke-dasharray="6 7" stroke-linecap="round"/>
      <polyline points="47,8 56,15 47,22" fill="none" stroke="#FFE45C" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="flow-dot" cx="8" cy="15" r="3.2" fill="#FFE45C"/>
    </svg>"""
    svg_flow_green = """<svg class="rtc-svg-arrow" width="64" height="30" viewBox="0 0 64 30" fill="none">
      <line x1="4" y1="15" x2="54" y2="15" stroke="rgba(143,227,190,0.28)" stroke-width="2.5" stroke-linecap="round"/>
      <line class="flow-dash" x1="4" y1="15" x2="54" y2="15" stroke="#8FE3BE" stroke-width="2.5" stroke-dasharray="6 7" stroke-linecap="round"/>
      <polyline points="47,8 56,15 47,22" fill="none" stroke="#8FE3BE" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="flow-dot flow-dot-2" cx="8" cy="15" r="3.2" fill="#8FE3BE"/>
    </svg>"""
    slides.append(f"""
    <section class="slide slide-dark" data-slide="8" data-trans="split" data-block-start="1">
      <div class="bg-orb orb-pink" style="left:720px;top:60px;width:380px;height:380px;"></div>
      <div class="bg-orb orb-cobalt" style="left:80px;top:240px;width:300px;height:300px;"></div>
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ", "Живые вебинары и автономный WebRTC-сигналинг", 8, dark=True, badge_cls="badge-dark-pink")}
      <div class="slide-body">
        <div class="dark-banner" data-step="0" data-anim="right" data-delay="90">
          Полная независимость от Zoom и&nbsp;публичных серверов Jitsi: встроенный WebRTC-клиент (<code>public/webinar-rtc.js</code>) + Workerman WS (<code>skillup:ws</code>, порт&nbsp;5002)
        </div>
        <div class="dark-card pad-16 mt-12" data-step="1" data-anim="fade" data-delay="0">
          <div class="c-lemon bold fs-13 mb-10">Схема WebRTC-сигналинга и медиапотоков (P2P-mesh)</div>
          <div class="rtc-flow">
            <div class="rtc-node rtc-speaker" data-step="1" data-anim="right" data-delay="40">
              <h4>Преподаватель / Спикер</h4>
              <p>Камера, микрофон, демонстрация экрана, выдача слова (<code>floor</code>), запись <code>.webm</code></p>
            </div>
            <div class="rtc-arrow" data-step="1" data-anim="fade" data-delay="160">
              <span>SDP / ICE</span>
              {svg_flow_yellow}
            </div>
            <div class="rtc-node rtc-hub" data-step="1" data-anim="pop" data-delay="220">
              <h4 class="c-lemon">Workerman WebinarHub (:5002)</h4>
              <ul>
                <li>Обмен <code>rtc-offer / answer / ice</code> в&nbsp;WS-канале</li>
                <li>РФ STUN: <code>sipnet.ru</code>, <code>zadarma.com</code> (обмен IP)</li>
                <li>Закрытые сети: свой TURN (<code>coturn</code>) в&nbsp;контуре</li>
              </ul>
            </div>
            <div class="rtc-arrow" data-step="1" data-anim="fade" data-delay="340">
              <span>P2P Media</span>
              {svg_flow_green}
            </div>
            <div class="rtc-node rtc-students" data-step="1" data-anim="left" data-delay="400">
              <h4 class="c-dark-ok">Студенты в комнате</h4>
              <p>Просмотр эфира, «поднять руку» (<code>hand</code>), выход в&nbsp;эфир по&nbsp;слову ведущего, реакции</p>
            </div>
          </div>
        </div>
        <div class="grid-3 gap-16 mt-14">
          <div class="dark-card pad-16" data-step="2" data-anim="pop" data-delay="0">
            <div class="kpi-bar bg-dark-pink"></div>
            <h4 class="dark-h4 mt-10">Интерактив и границы P2P</h4>
            <ul class="clean-list dark-list mt-8">
              <li>Поднятие руки, выдача слова ведущим, реакции и&nbsp;экран в&nbsp;браузере</li>
              <li>Топология P2P-mesh оптимальна для&nbsp;живых групп до&nbsp;10–30&nbsp;зрителей</li>
            </ul>
          </div>
          <div class="dark-card pad-16" data-step="2" data-anim="pop" data-delay="100">
            <div class="kpi-bar bg-lemon"></div>
            <h4 class="dark-h4 mt-10">Локальная запись до 4 ГБ</h4>
            <ul class="clean-list dark-list mt-8">
              <li>Запись эфира на&nbsp;стороне ведущего в&nbsp;<code>.webm</code> с&nbsp;загрузкой на&nbsp;сервер</li>
              <li>Проверка разрешённых форматов записи и&nbsp;доступ по&nbsp;HMAC-ссылке</li>
            </ul>
          </div>
          <div class="dark-card pad-16" data-step="2" data-anim="pop" data-delay="200">
            <div class="kpi-bar bg-dark-ok"></div>
            <h4 class="dark-h4 mt-10">Контроль посещаемости</h4>
            <ul class="clean-list dark-list mt-8">
              <li><code>AttendanceService</code> фиксирует вход, периодический <code>heartbeat</code> и&nbsp;выход</li>
              <li>Защита от&nbsp;завышения интервала и&nbsp;идемпотентность (без трекинга фокуса)</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(8)}
    </section>
    """)

    # SLIDE 9: Block 3 - Real-time Chat, Polls & Moderation
    slides.append(f"""
    <section class="slide slide-light" data-slide="9" data-trans="next">
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ", "Чат реального времени, опросы и модерация", 9, badge_cls="badge-pink")}
      <div class="slide-body">
        <div class="card pad-14" data-step="0" data-anim="right" data-delay="90">
          <div class="proto-grid">
            <span class="badge badge-cobalt">ВХОДЯЩИЕ /WS</span>
            <span class="proto-in">join · message · typing · hand · floor · mod · rtc-offer / answer / ice · ping</span>
            <span class="badge badge-pink">ИСХОДЯЩИЕ /WS</span>
            <span class="proto-out">presence · roster · chat · typing · hand · floor · mod · error (история в&nbsp;MySQL; опросы&nbsp;— HTTP <code>/poll</code>)</span>
          </div>
        </div>
        <div class="grid-2x2 gap-16 mt-14">
          <div class="card pad-16" data-step="1" data-anim="right" data-delay="0">
            <span class="badge badge-cobalt mb-8">МАСШТАБ И ЗАЩИТА ОТ ДДОС</span>
            <h3 class="h3-md">До 500 подключений и 100 гостей</h3>
            <ul class="clean-list muted-list mt-8">
              <li><code>MAX_ROOM = 500</code> на&nbsp;тип канала (chat/rtc) в&nbsp;1&nbsp;процессе (модератор вне&nbsp;лимита)</li>
              <li>Гости без&nbsp;токена (<code>MAX_GUESTS = 100</code>) ограничены режимом только чтения</li>
              <li>Список <code>presence</code> до&nbsp;100&nbsp;имён; в&nbsp;prod поверх HTTPS нужен WSS (reverse proxy)</li>
            </ul>
          </div>
          <div class="card pad-16" data-step="1" data-anim="left" data-delay="110">
            <span class="badge badge-pink mb-8">АНТИФЛУД И ЛИМИТЫ КАДРОВ</span>
            <h3 class="h3-md">6 сообщений / 10 сек на юзера</h3>
            <ul class="clean-list muted-list mt-8">
              <li>Счётчик сообщений привязан к&nbsp;<code>user_id</code> — переподключение его не&nbsp;сбрасывает</li>
              <li>Антифлуд кадрами: <code>MAX_FRAMES = 60</code> за&nbsp;окно (для RTC-сигналинга&nbsp;— 600)</li>
              <li>Текст до&nbsp;2&nbsp;000&nbsp;символов, макс.&nbsp;размер фрейма&nbsp;— 16&nbsp;/&nbsp;64&nbsp;КБ</li>
            </ul>
          </div>
          <div class="card pad-16" data-step="2" data-anim="right" data-delay="0">
            <span class="badge badge-ok mb-8">МОДЕРАЦИЯ И КОНТРОЛЬ ДОСТУПА</span>
            <h3 class="h3-md">Mute, Ban и проверка прав</h3>
            <ul class="clean-list muted-list mt-8">
              <li>Ведущий&nbsp;— только администратор, спикер эфира или&nbsp;владелец курса</li>
              <li>Проверка активной записи на&nbsp;курс и&nbsp;отсев 2FA <code>pending</code>-токенов</li>
              <li>Мгновенный <code>mute/ban</code> в&nbsp;комнате и&nbsp;удаление сообщений модератором</li>
            </ul>
          </div>
          <div class="card pad-16" data-step="2" data-anim="left" data-delay="110">
            <span class="badge badge-indigo mb-8">ВОВЛЕЧЕНИЕ АУДИТОРИИ</span>
            <h3 class="h3-md">Опросы, форум и RSVP-события</h3>
            <ul class="clean-list muted-list mt-8">
              <li>Живые опросы на&nbsp;вебинаре через HTTP-маршрут <code>/v1/webinars/{{id}}/poll</code></li>
              <li>Постоянный форум курса (<code>ForumController</code>) для&nbsp;асинхронных вопросов</li>
              <li>Календарь открытых событий и&nbsp;встреч с&nbsp;регистрацией участников (RSVP)</li>
            </ul>
          </div>
        </div>
      </div>
      {footer_html(9)}
    </section>
    """)

    # SLIDE 10: Block 3 - QuizEngine & Lesson Screen
    slides.append(f"""
    <section class="slide slide-light" data-slide="10" data-trans="next">
      {header_html("БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ", "Система проверки знаний и среда урока", 10, badge_cls="badge-pink")}
      <div class="slide-body cols-46-54">
        <div class="col-stack">
          <div class="card pad-14" data-step="1" data-anim="right" data-delay="0">
            <span class="badge badge-cobalt mb-6">QUIZENGINE.PHP · 4 ТИПА</span>
            <h3 class="h3-md">Автоматическая проверка тестов</h3>
            <div class="q-list mt-8">
              <div class="q-item" data-step="1" data-anim="right" data-delay="55"><code>SINGLE_CHOICE</code><span>один верный вариант из&nbsp;списка</span></div>
              <div class="q-item" data-step="1" data-anim="right" data-delay="110"><code>MULTIPLE_CHOICE</code><span>точное совпадение множества ответов</span></div>
              <div class="q-item" data-step="1" data-anim="right" data-delay="165"><code>MATCHING</code><span>сопоставление пар (HMAC-ID, QUIZ_ID_SECRET)</span></div>
              <div class="q-item" data-step="1" data-anim="right" data-delay="220"><code>OPEN_ANSWER</code><span>проверка текста (trim, без&nbsp;регистра по&nbsp;умолч.)</span></div>
            </div>
            <div class="ok-line mt-10">Лимит: QUIZ_MAX_ATTEMPTS = 3 · Санитизация QuizPublic · XP за&nbsp;рост</div>
          </div>
          <div class="card pad-14" data-step="2" data-anim="up" data-delay="0">
            <span class="badge badge-ok mb-6">ПРАКТИКА И МУЛЬТИМЕДИА</span>
            <ul class="clean-list ink-list mt-4">
              <li><strong>Домашние задания:</strong> решения до&nbsp;128&nbsp;МБ, оценка и&nbsp;отзыв преподавателя</li>
              <li><strong>Практикумы (Lab):</strong> пошаговые задачи с&nbsp;автопроверкой (<code>LabAnswers</code>)</li>
              <li><strong>Субтитры .vtt:</strong> очередь <code>GenerateSubtitles</code> на&nbsp;базе локального Whisper</li>
            </ul>
          </div>
        </div>
        <div class="card pad-14 flex-col" data-step="0" data-anim="pop" data-delay="90">
          <div class="row-between">
            <span class="card-head-sm">Экран урока с плеером и заданиями</span>
            <span class="badge badge-ok">HLS (AES-128) + VTT</span>
          </div>
          <div class="img-box mt-8"><img src="{imgs['lesson']}" alt="Экран урока"></div>
          <div class="soft-box-line mt-8">На экране урока: защищённый HLS-плеер с субтитрами, отметка прохождения, заметки, материалы и домашние задания.</div>
        </div>
      </div>
      {footer_html(10)}
    </section>
    """)

    # SLIDE 11: Block 4 - Access & Personal Data Security (Dark)
    pillars_s11 = [
        ("01 · JWT HS256", "Stateless-токены со сверкой роли", "left-dark-cobalt", "badge-dark-cobalt", [
            "Ключ подписи ≥&nbsp;32&nbsp;байт, срок жизни токена&nbsp;— 7&nbsp;дней",
            "Актуальная роль сверяется по&nbsp;БД при&nbsp;каждом запросе (отзыв прав сразу)",
            "Стоп-проверка дефолтных секретов и&nbsp;<code>APP_KEY</code> (без блок-листа JWT)",
        ]),
        ("02 · 2FA TOTP", "Двухфакторная защита аккаунта", "left-dark-lemon", "badge-dark-lemon", [
            "Секреты TOTP шифруются ключом <code>APP_KEY</code> до&nbsp;сохранения в&nbsp;БД",
            "Одноразовый <code>pending</code>-токен (TTL&nbsp;10&nbsp;мин) перед вводом 6-значного кода",
            "Безопасная смена: старая 2FA активна до&nbsp;подтверждения новой",
        ]),
        ("03 · RBAC & Policies", "Гранулярная авторизация Laravel", "left-dark-ok", "badge-dark-ok", [
            "Политики <code>CoursePolicy</code>, <code>LessonPolicy</code>, <code>WebinarPolicy</code> и&nbsp;<code>AssignmentPolicy</code>",
            "Сервис <code>CourseAccess</code> проверяет активное зачисление (<code>active</code>) и&nbsp;владение",
            "Строгая изоляция личных кабинетов, оценок и&nbsp;приватных решений",
        ]),
        ("04 · Антибрутфорс и Аудит", "Атомарные лимиты и трассировка", "left-dark-pink", "badge-dark-pink", [
            "<code>AtomicThrottle</code>: 5&nbsp;входов/email, 5&nbsp;попыток 2FA, 5&nbsp;заявок/IP в&nbsp;минуту",
            "Подписанная арифметическая капча на&nbsp;регистрации и&nbsp;публичных заявках",
            "Журнал <code>Audit</code> фиксирует действия администраторов и&nbsp;критичные события",
        ]),
    ]
    p_cards = ""
    for p_idx, (tag, title, lcls, bcls, items) in enumerate(pillars_s11):
        st = 1 if p_idx < 2 else 2
        dly = (p_idx % 2) * 110
        anim = "right" if (p_idx % 2 == 0) else "left"
        li = "".join(f"<li>{it}</li>" for it in items)
        p_cards += f"""
        <div class="dark-card pad-18 {lcls}" data-step="{st}" data-anim="{anim}" data-delay="{dly}">
          <span class="badge {bcls} mb-8">{tag}</span>
          <h3 class="dark-h3">{title}</h3>
          <ul class="clean-list dark-list mt-10">{li}</ul>
        </div>"""
    slides.append(f"""
    <section class="slide slide-dark" data-slide="11" data-trans="split" data-block-start="1">
      <div class="bg-orb orb-indigo" style="left:650px;top:40px;width:400px;height:400px;"></div>
      <div class="bg-orb orb-cobalt" style="left:60px;top:330px;width:300px;height:300px;"></div>
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Защита доступа, аккаунтов и персональных данных", 11, dark=True, badge_cls="badge-dark-indigo")}
      <div class="slide-body grid-2x2 gap-16">
        {p_cards}
      </div>
      {footer_html(11)}
    </section>
    """)

    # SLIDE 12: Block 4 - HLS AES-128 & FileStorage Security
    slides.append(f"""
    <section class="slide slide-light" data-slide="12" data-trans="next">
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Шифрование видео (HLS AES-128) и защита файлов", 12, badge_cls="badge-indigo")}
      <div class="slide-body cols-50-50">
        <div class="card pad-16 flex-col" data-step="1" data-anim="right" data-delay="0">
          <span class="badge badge-cobalt mb-6">VIDEOPIPELINE.PHP · HLS AES-128</span>
          <h3 class="h3-md mb-10">Конвейер шифрования видеоуроков</h3>
          <div class="pipe-step bg-slate100" data-step="1" data-anim="right" data-delay="50">
            <h4 class="c-ink">1. Проверка контейнера и локальный fallback</h4>
            <p>Файл до&nbsp;2&nbsp;ГБ проверяет <code>ffprobe</code> (<code>-protocol_whitelist file</code> против SSRF). Если ffmpeg не&nbsp;установлен, возможен откат на&nbsp;<code>mode=original</code>.</p>
          </div>
          <div class="pipe-arrow pipe-pulse" data-step="1" data-anim="fade" data-delay="120">↓</div>
          <div class="pipe-step bg-cobalt-soft" data-step="1" data-anim="right" data-delay="170">
            <h4 class="c-cobalt">2. Нарезка HLS и шифрование AES-128-CBC</h4>
            <p>Очередь <code>ProcessVideo</code> режет видео в&nbsp;<code>.ts</code> и&nbsp;шифрует AES-128 с&nbsp;одним случайным ключом (16&nbsp;байт) и&nbsp;случайным IV на&nbsp;урок (<code>video_keys</code>).</p>
          </div>
          <div class="pipe-arrow pipe-pulse" data-step="1" data-anim="fade" data-delay="240">↓</div>
          <div class="pipe-step bg-ok-soft" data-step="1" data-anim="right" data-delay="290">
            <h4 class="c-ok">3. Защита выдачи от выкачивания (не DRM)</h4>
            <p>Плейлист, ключ <code>/key/{{lesson}}</code> (TTL&nbsp;300&nbsp;с) и&nbsp;сегменты (7200&nbsp;с) проверяют <code>CourseAccess</code> и&nbsp;HMAC; запись экрана клиента не&nbsp;блокируется.</p>
          </div>
        </div>

        <div class="card pad-16 flex-col" data-step="2" data-anim="left" data-delay="0">
          <span class="badge badge-pink mb-6">FILESTORAGE.PHP · ZERO TRUST</span>
          <h3 class="h3-md mb-10">Защита от вредоносных загрузок</h3>
          <div class="sec-step left-pink" data-step="2" data-anim="left" data-delay="50">
            <h4>Блокировка расширений и конфигов сервера</h4>
            <p>Запрещены 25&nbsp;исполняемых расширений (<code>.php</code>, <code>.phtml</code>, <code>.phar</code>, <code>.exe</code>, <code>.sh</code>, <code>.ps1</code>), включая двойные (<code>report.php.txt</code>), и&nbsp;конфиги <code>.htaccess</code> / <code>web.config</code>.</p>
          </div>
          <div class="sec-step left-cobalt mt-12" data-step="2" data-anim="left" data-delay="165">
            <h4>Инспекция реальных байтов (Magic Bytes)</h4>
            <p>Расширению и&nbsp;MIME из&nbsp;запроса сервер не&nbsp;доверяет: проверяются первые 512&nbsp;байт на&nbsp;скрытый PHP-код (<code>&lt;?php</code>), ELF, Windows PE&nbsp;(<code>MZ</code>), shebang (<code>#!</code>) и&nbsp;PHAR.</p>
          </div>
          <div class="sec-step left-ok mt-12" data-step="2" data-anim="left" data-delay="280">
            <h4>Изоляция путей и приватная раздача</h4>
            <p>Имя файла формирует только сервер; хранилище лежит вне&nbsp;<code>public/</code> на&nbsp;диске <code>storage/app/files</code> (S3&nbsp;— в&nbsp;плане), а&nbsp;скачивание идёт по&nbsp;HMAC <code>FileLinks</code> (3&nbsp;ч).</p>
          </div>
        </div>
      </div>
      {footer_html(12)}
    </section>
    """)

    # SLIDE 13: Block 4 - Standards & Quality
    cols_s13 = [
        ("Меры защиты по 152-ФЗ", "ЛОКАЛИЗАЦИЯ В РФ", "top-cobalt", "badge-cobalt", "c-cobalt", [
            ("Хранение данных в РФ", "База MySQL и&nbsp;хранилище файлов разворачиваются на&nbsp;сервере заказчика без зарубежного SaaS."),
            ("Технические меры и оговорки", "Свой WebRTC и&nbsp;РФ STUN-серверы; для&nbsp;полного комплаенса 152-ФЗ школа добавляет чекбокс согласия и&nbsp;регламенты."),
            ("Минимизация и аудит", "Доступ к&nbsp;ПДн разграничен по&nbsp;ролям, в&nbsp;публичных API поля скрыты, действия пишутся в&nbsp;<code>Audit</code>."),
        ]),
        ("OWASP Top 10 · Практика защиты", "ВЕБ-БЕЗОПАСНОСТЬ", "top-ok", "badge-ok", "c-ok", [
            ("A01 · Access Control", "Laravel Policies, <code>CourseAccess</code> и&nbsp;сверка активной роли по&nbsp;БД на&nbsp;каждом запросе."),
            ("A03 / A10 · Injection и SSRF", "ORM Eloquent + FormRequest, экранирование PDF, запрет сети в&nbsp;Dompdf и&nbsp;белый список <code>ffprobe</code>."),
            ("A05 / A06 · Конфиг и EOL-стек", "Лимиты JSON, <code>AtomicThrottle</code>. Baseline PHP&nbsp;7.4 / Laravel&nbsp;8&nbsp;(EOL) запланирован к&nbsp;апгрейду в&nbsp;Q1–Q2."),
        ]),
        ("Тестирование и CI-конвейер", "КАЧЕСТВО И НАДЁЖНОСТЬ", "top-indigo", "badge-indigo", "c-indigo", [
            ("48 автотестов PHPUnit", "10&nbsp;файлов: 18 Feature-тестов (<code>ApiSmoke</code>, <code>Access</code>, <code>CertificateFlow</code>) и&nbsp;30 Unit-тестов (<code>Quiz</code>, <code>Files</code>, <code>Hub</code>)."),
            ("Статический анализ и CI", "Конвейер GitHub Actions (<code>.github/workflows/ci.yml</code>): <code>php -l</code>, PHPUnit и&nbsp;PHPStan Level&nbsp;5."),
            ("Предсказуемость схемы", "Идемпотентность дипломов и&nbsp;посещаемости, автосверка БД через <code>skillup:schema-diff</code>."),
        ]),
    ]
    cols_h13 = ""
    for c_idx, (t, tag, topc, bcls, cc, items) in enumerate(cols_s13):
        st = 0 if c_idx == 0 else 1
        dly = 90 if c_idx == 0 else (c_idx - 1) * 150
        anim = "pop" if c_idx == 0 else "left"
        its = "".join(f'<div class="std-item"><h4 class="{cc}">{it}</h4><p>{idsc}</p></div>' for it, idsc in items)
        cols_h13 += f"""
        <div class="card pad-16 flex-col {topc}" data-step="{st}" data-anim="{anim}" data-delay="{dly}">
          <span class="badge {bcls} mb-8">{tag}</span>
          <h3 class="h3-md mb-10 std-title">{t}</h3>
          <div class="std-list">{its}</div>
        </div>"""
    slides.append(f"""
    <section class="slide slide-light" data-slide="13" data-trans="next">
      {header_html("БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Соответствие стандартам безопасности и контроль качества", 13, badge_cls="badge-indigo")}
      <div class="slide-body grid-3 gap-16">
        {cols_h13}
      </div>
      {footer_html(13)}
    </section>
    """)

    # SLIDE 14: Block 5 - Economics & Payback
    slides.append(f"""
    <section class="slide slide-light" data-slide="14" data-trans="next" data-block-start="1">
      {header_html("БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Экономика внедрения и срок окупаемости", 14, badge_cls="badge-lemon")}
      <div class="slide-body">
        <div class="grid-2 gap-16 charts-row">
          <div class="card pad-10 chart-card" data-step="0" data-anim="right" data-delay="90"><img src="{imgs['chart_tco']}" alt="Сравнение TCO"></div>
          <div class="card pad-10 chart-card" data-step="0" data-anim="left" data-delay="140"><img src="{imgs['chart_payback']}" alt="Кривая окупаемости"></div>
        </div>
        <div class="grid-3 gap-16 mt-12">
          <div class="card econ-kpi" data-step="1" data-anim="pop" data-delay="0">
            <div class="econ-pill bg-ok-soft c-ok" data-count="82" data-prefix="−" data-suffix="%" data-final="−82%">−82%</div>
            <div>
              <h4>Экономия на инфраструктуре</h4>
              <p>135&nbsp;тыс.&nbsp;₽/год вместо ~760&nbsp;тыс. за&nbsp;SaaS + ВКС + видео</p>
            </div>
          </div>
          <div class="card econ-kpi" data-step="1" data-anim="pop" data-delay="100">
            <div class="econ-pill bg-cobalt-soft c-cobalt" data-count="6.7" data-decimals="1" data-comma="1" data-suffix=" мес." data-final="6,7 мес.">6,7 мес.</div>
            <div>
              <h4>Окупаемость внедрения (TCO)</h4>
              <p>Экономия 625&nbsp;тыс.&nbsp;₽/год (~52&nbsp;тыс./мес.) покрывает 350&nbsp;тыс.</p>
            </div>
          </div>
          <div class="card econ-kpi" data-step="1" data-anim="pop" data-delay="200">
            <div class="econ-pill bg-lemon c-ink" data-count="257" data-prefix="+" data-suffix="%" data-final="+257%">+257%</div>
            <div>
              <h4>Чистый ROI за 24 месяца</h4>
              <p>Эффект +900&nbsp;тыс.&nbsp;₽ за&nbsp;2&nbsp;года; ~36&nbsp;курсов по&nbsp;15&nbsp;тыс.&nbsp;₽</p>
            </div>
          </div>
        </div>
        <div class="caption-left mt-6" data-step="1" data-anim="fade" data-delay="290">* Расчёт для центра на 150–300 активных студентов (РФ): SaaS 760 тыс. vs SkillUp 135 тыс. ₽/год. Cash-flow-окупаемость ~36 курсов при марже 65% без рекламы.</div>
      </div>
      {footer_html(14)}
    </section>
    """)

    # SLIDE 15: Block 5 - Roadmap (12-18 months)
    quarters = [
        ("Q1–Q2", "Ядро и актуальный стек", "pill-cobalt", "top-cobalt", [
            "Апгрейд PHP&nbsp;8.2+ и&nbsp;Laravel&nbsp;10/11 (закрытие OWASP&nbsp;A06&nbsp;EOL)",
            "Redis-адаптер <code>WebinarHub</code> (&gt; 500&nbsp;чел.) + Docker Compose",
            "Подключение промышленного S3-хранилища для&nbsp;HLS-видео",
        ]),
        ("Q2–Q3", "Видео и ВКС Pro", "pill-ok", "top-ok", [
            "Self-hosted SFU (LiveKit / Mediasoup) на&nbsp;1000+&nbsp;зрителей",
            "Адаптивный битрейт HLS (360p/720p/1080p) и&nbsp;пороги для&nbsp;диплома",
            "Автоматическое микширование записи эфира в&nbsp;MP4/HLS",
        ]),
        ("Q3–Q4", "Платежи и мобильность", "pill-pink", "top-pink", [
            "Интеграция ЮKassa / СБП с&nbsp;автозачислением и&nbsp;чеками 54-ФЗ",
            "Чекбоксы согласия на&nbsp;ПДн и&nbsp;инструменты комплаенса 152-ФЗ",
            "PWA и&nbsp;мобильный клиент с&nbsp;Telegram-ботом и&nbsp;CRM",
        ]),
        ("Q4+", "AI-инструменты обучения", "pill-lemon", "top-lemon", [
            "AI-тьютор с&nbsp;поиском ответов по&nbsp;транскриптам Whisper",
            "Автогенерация черновиков тестов по&nbsp;материалам лекций",
            "Предиктивная аналитика риска отчисления студентов",
        ]),
    ]
    q_cols = ""
    for q_idx, (qn, qt, pcls, topc, bullets) in enumerate(quarters):
        st = 0 if q_idx < 2 else 1
        dly = 110 + q_idx * 110 if q_idx < 2 else (q_idx - 2) * 140
        bl = "".join(f'<div class="rm-bullet"><span>• {b}</span></div>' for b in bullets)
        q_cols += f"""
        <div class="rm-col" data-step="{st}" data-anim="pop" data-delay="{dly}">
          <div class="rm-pill {pcls}">{qn}</div>
          <div class="card pad-14 rm-card {topc}">
            <h3 class="h3-sm mb-10">{qt}</h3>
            <div class="rm-bullets">{bl}</div>
          </div>
        </div>"""
    slides.append(f"""
    <section class="slide slide-light" data-slide="15" data-trans="next">
      {header_html("БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Дорожная карта развития платформы (12–18 месяцев)", 15, badge_cls="badge-lemon")}
      <div class="slide-body">
        <div class="rm-wrapper">
          <div class="rm-line rm-line-glow" data-step="0" data-anim="wipe" data-delay="80"></div>
          <div class="grid-4 gap-16">{q_cols}</div>
        </div>
        <div class="readiness-bar mt-14" data-step="1" data-anim="up" data-delay="240">
          Задел в коде: <code>FileStorage</code> готов к&nbsp;S3, транскрибация Whisper работает в&nbsp;<code>GenerateSubtitles</code>, схема масштабирования <code>WebinarHub</code> спроектирована.
        </div>
      </div>
      {footer_html(15)}
    </section>
    """)

    # SLIDE 16: Final Summary (Dark)
    sums = [
        ("01 · Платформа", "Единый self-hosted стек на&nbsp;Laravel&nbsp;8 + React + MySQL (112&nbsp;API&nbsp;/v1/*, 38&nbsp;таблиц) без&nbsp;SaaS-привязки.", "c-dark-cobalt", "bg-dark-cobalt", "Laravel · React · MySQL"),
        ("02 · Студент", "Бесшовный путь от&nbsp;регистрации и&nbsp;каталога до&nbsp;XP-рейтинга и&nbsp;PDF-сертификата с&nbsp;QR-проверкой.", "c-dark-ok", "bg-dark-ok", "JWT · XP · QR A4"),
        ("03 · Интерактив", "Встроенный WebRTC (Workerman&nbsp;WS), антифлуд-чат, 4&nbsp;типа тестов, практикумы и&nbsp;Whisper.", "c-dark-pink", "bg-dark-pink", "WS :5002 · QuizEngine"),
        ("04 · Надёжность", "JWT&nbsp;HS256, 2FA&nbsp;TOTP, Policies, видео HLS&nbsp;AES-128, magic bytes, меры 152-ФЗ и&nbsp;OWASP.", "c-dark-indigo", "bg-dark-indigo", "AES-128 · 152-ФЗ"),
        ("05 · Экономика", "Снижение TCO на&nbsp;82%, окупаемость внедрения за&nbsp;6,7&nbsp;мес. (ROI&nbsp;257% за&nbsp;24&nbsp;мес.) и&nbsp;план на&nbsp;18&nbsp;мес.", "c-lemon", "bg-lemon", "−82% TCO · 6,7 мес."),
    ]
    sum_html = "".join(
        f"""<div class="dark-card pad-18 flex-col final-sum-card" data-step="0" data-anim="pop" data-delay="{100 + s_idx * 75}">
          <div class="kpi-bar {b}"></div>
          <h4 class="{c} fs-15 mt-14 mb-8">{t}</h4>
          <p class="dark-p">{d}</p>
          <div class="final-tag">{ftag}</div>
        </div>"""
        for s_idx, (t, d, c, b, ftag) in enumerate(sums)
    )
    slides.append(f"""
    <section class="slide slide-dark" data-slide="16" data-trans="zoom" data-block-start="1">
      <div class="bg-orb orb-cobalt" style="left:700px;top:-40px;width:420px;height:420px;"></div>
      <div class="bg-orb orb-lemon" style="left:120px;top:380px;width:280px;height:280px;"></div>
      <div class="top-accent bg-lemon"></div>
      <div class="final-head">
        {logo_html(dark=True)}
        <span class="badge badge-dark-cobalt" data-step="0" data-anim="pop">ИТОГИ ЗАЩИТЫ ПРОЕКТА</span>
      </div>
      <h2 class="final-h2" data-step="0" data-anim="right" data-delay="50">SkillUp — готовая российская LMS с&nbsp;защитой контента,<br>собственными вебинарами и&nbsp;быстрой окупаемостью</h2>
      <div class="grid-5 gap-14 mt-18">
        {sum_html}
      </div>
      <div class="final-cta mt-20" data-step="1" data-anim="pop" data-delay="0">
        <div>
          <h3>Спасибо за внимание! Готов ответить на вопросы.</h3>
          <p>Автономная сборка · Open Server 5.4.3 / Linux · PHP 7.4 / Laravel 8 · MySQL 5.7+ · React SPA</p>
        </div>
        <div class="cta-pill"><span class="pulse-dot"></span>SKILLUP · /HEALTH = OK</div>
      </div>
    </section>
    """)

    return "\n".join(slides)


SPEAKER_NOTES = [
    "Здравствуйте, уважаемые члены комиссии! Представляю автономную образовательную платформу SkillUp. Главная цель проекта — удобное онлайн-образование с защищённым доступом без зависимости от зарубежных облачных сервисов. [КЛИК 1] В основе системы — 112 маршрутов REST API на Laravel, 38 таблиц MySQL, потоковое видео HLS AES-128 и собственный WebRTC-движок вебинаров. Разберём продукт по пяти ключевым блокам.",
    "Презентация выстроена от ценности продукта к его архитектуре и экономике. В первом блоке рассмотрим миссию и 4-слойный стек, во втором — путь студента до QR-сертификата, в третьем — встроенный WebRTC и автопроверку тестов. [КЛИК 1] Четвёртый блок посвящён надёжности и шифрованию контента, а завершает защиту экономика окупаемости и план развития на 18 месяцев.",
    "Миссия SkillUp — удобное онлайн-образование с защищённым доступом. [КЛИК 1] Школам обычно приходится объединять три платных сервиса: конструктор курсов, внешний вебинарный сервис и видеохостинг; SkillUp закрывает все сценарии на сервере заказчика. [КЛИК 2] Платформа разделена на три чёткие роли: студент, преподаватель и администратор.",
    "На слайде представлена 4-слойная архитектура SkillUp. Верхние два слоя — клиент на React со встроенным WebRTC-модулем и бэкенд на Laravel 8 со 112 маршрутами REST API, проверкой прав и генерацией дипломов. [КЛИК 1] Третий и четвёртый слои отвечают за реальное время на базе WebSocket-хаба и очередей видео, субтитров и уведомлений, а также хранение в MySQL на 38 таблиц и локальном изолированном диске. Надёжность кода проверяется 48 автотестами и статическим анализом.",
    "Второй блок — путь студента, разделённый на 6 этапов: от защищённой регистрации и выбора курса в кэшируемом каталоге до изучения видеоуроков, вебинаров, отслеживания прогресса и выпуска диплома. [КЛИК 1] На реальных экранах интерфейса показаны форма регистрации с капчей, структура программы курса и тёмная тема личного кабинета.",
    "На экране — реальный интерфейс личного кабинета SkillUp: студент видит прогресс по каждому курсу, ближайший вебинар со входом в один клик и расписание на неделю. [КЛИК 1] Для удержания мотивации встроен опыт XP за прохождение уроков, тепловой календарь активности и рейтинг, а также приватные заметки и форум курса.",
    "Финал пути студента — именной PDF-сертификат. Слева представлен серверный макет бланка. [КЛИК 1] После завершения всех уроков курса диплом выпускается автоматически, при этом уникальный индекс в базе исключает дубли при двойном клике, а рендер PDF не блокирует базу. [КЛИК 2] Для безопасности в Dompdf отключены сетевые запросы и вставка PHP-кода, а на бланк наносится 16-символьный криптостойкий код и QR для мгновенной проверки подлинности работодателем.",
    "Третий блок посвящён интерактивным возможностям платформы — и главная особенность здесь собственный движок вебинаров без подписки на Zoom. [КЛИК 1] Сигналинг работает через наш WebSocket-сервер: он соединяет спикера и студентов через российские STUN-серверы и, при необходимости, локальный TURN в закрытых сетях. [КЛИК 2] В эфире можно поднимать руку и выходить в голос; прямое соединение без медиасервера подходит для групп до 10–30 зрителей, запись сохраняется до 4 гигабайт, а посещаемость учитывается по контрольным отметкам активности.",
    "Чат реального времени в WebinarHub защищён от флуда и спама. [КЛИК 1] Комната принимает до 500 подключений на канал при лимите 100 гостей в режиме чтения. Частота сообщений — до 6 за 10 секунд на аккаунт, так что переподключение не сбрасывает ограничение. [КЛИК 2] Права модератора проверяются строго на сервере, доступны мут, бан, живые опросы через API, форум курса и календарь событий.",
    "Справа показан реальный экран урока: здесь работают защищённый HLS-плеер с субтитрами, заметки и загрузка домашних работ. [КЛИК 1] Движок тестов поддерживает 4 формата вопросов, при этом эталонные ответы никогда не уходят в браузер, а пары для сопоставления защищены подписью HMAC. [КЛИК 2] Дополнительно реализованы практические задания до 128 мегабайт, интерактивные практикумы и автосубтитры через локальный Whisper.",
    "Переходим к четвёртому блоку — надёжности и защите персональных данных. [КЛИК 1] Первый рубеж — собственная авторизация JWT со сверкой роли по базе при каждом запросе и обязательная защита продакшена от слабых ключей, дополненная двухфакторной аутентификацией TOTP. [КЛИК 2] Далее доступ проверяется политиками Laravel с учётом активного статуса зачисления, а от перебора паролей защищают атомарные лимиты и журнал аудита.",
    "Отдельное внимание уделено защите учебных видео и безопасной загрузке файлов. [КЛИК 1] При загрузке видеоконтейнер проверяется на локальный файл без сетевых вставок, а затем шифруется по стандарту HLS AES-128 с уникальным ключом и вектором инициализации на каждый урок; ключ живёт по подписанной ссылке 300 секунд. Это не аппаратный DRM от записи экрана, но надёжный барьер от прямого выкачивания. [КЛИК 2] В хранилище файлов блокируются 25 опасных расширений, анализируются первые 512 байт содержимого, а выдача происходит строго из изолированной папки по HMAC-ссылкам.",
    "Надёжность платформы подкреплена техническими мерами защиты персональных данных по 152-ФЗ: база и файлы локализуются на сервере школы, а чекбоксы согласия оператор оформляет на витрине. [КЛИК 1] По OWASP Top 10 закрыты контроль доступа, SQL-инъекции, SSRF и лимиты запросов, а обновление стека с PHP 7.4 и Laravel 8 вынесено в ближайший этап дорожной карты. Стабильность кода подтверждают 48 автотестов PHPUnit и CI с PHPStan уровня 5.",
    "Переходим к пятому блоку — экономической модели на базе сравнения стоимости владения для центра на 150–300 студентов. Слева видно, что связка внешнего LMS, видеоконференций и видеохостинга обходится в 760 тысяч рублей в год, а собственный сервер со SkillUp — в 135 тысяч, это 82 процента экономии. [КЛИК 1] При бюджете внедрения 350 тысяч рублей точка пересечения затрат наступает через 6,7 месяца, чистая экономия за два года составляет 900 тысяч — 257 процентов ROI. По выручке это эквивалентно примерно 36 продажам курсов.",
    "План развития на 12–18 месяцев строится последовательно. В первые полгода закрываем обновление стека на PHP 8.2 и Laravel 11, добавляем Redis для масштабирования вебинаров, S3-хранилище, а далее переходим к медиасерверу SFU на тысячу зрителей и адаптивному битрейту. [КЛИК 1] На следующих этапах подключаем оплату через СБП и ЮKassa с формами согласия по 152-ФЗ, PWA-клиент и AI-тьютора поверх уже работающей транскрибации Whisper.",
    "Подведём итог: SkillUp объединяет в одном автономном контуре удобный путь студента с QR-сертификатами, встроенный WebRTC-интерактив, шифрование видео AES-128 и снижение инфраструктурных затрат на 82 процента с окупаемостью внедрения за 6,7 месяца. [КЛИК 1] Спасибо за внимание! Готов ответить на вопросы комиссии."
]


CSS = """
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
"""


def main():
    imgs = {
        "landing_dark": img_b64("mockup_landing_dark.png"),
        "landing_light": img_b64("mockup_landing_light.png"),
        "register": img_b64("mockup_register.png"),
        "catalog": img_b64("mockup_catalog.png"),
        "cabinet": img_b64("mockup_cabinet.png"),
        "cabinet_dark": img_b64("mockup_cabinet_dark.png"),
        "cert_qr": img_b64("cert_qr.png"),
        "lesson": img_b64("mockup_lesson.png"),
        "chart_tco": img_b64("chart_tco.png"),
        "chart_payback": img_b64("chart_payback.png"),
    }

    slides_html = build_slides_html(imgs)
    notes_json = json.dumps(SPEAKER_NOTES, ensure_ascii=False)

    html = f"""<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SkillUp — Презентация образовательной платформы</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">
  <style>{CSS}</style>
</head>
<body>
  <div class="progress-top" id="progressBar"></div>
  <div class="xp-toast" id="xpToast">+100 XP</div>
  <div class="viewport" id="viewport">
    <main class="deck" id="deck">
      <div class="xp-wipe" id="xpWipe"></div>
      {slides_html}
    </main>
  </div>

  <div class="hud" id="hud">
    <button type="button" id="btnPrev" title="Назад (←)">←</button>
    <span class="hud-counter" id="counter">01 / 16</span>
    <span class="step-dots" id="stepDots"></span>
    <button type="button" id="btnNext" title="Вперёд (→ / Пробел)">→</button>
    <button type="button" id="btnRevealAll" title="Показать все шаги слайда (A)">Все (A)</button>
    <button type="button" id="btnTco" title="Калькулятор TCO (C)">TCO (C)</button>
    <button type="button" id="btnGrid" title="Все слайды (G)">Сетка (G)</button>
    <button type="button" id="btnNotes" title="Заметки докладчика (N)">Заметки (N)</button>
    <button type="button" id="btnPrint" title="Печать / PDF (P)">PDF (P)</button>
    <button type="button" id="btnFull" title="Полный экран (F)">Экран (F)</button>
  </div>

  <aside class="notes-drawer" id="notesDrawer">
    <h4>Заметки спикера · Слайд <span id="notesSlideNum">1</span></h4>
    <p id="notesText"></p>
  </aside>

  <div class="tco-modal" id="tcoModal">
    <div class="tco-panel">
      <div class="tco-head">
        <h3>Интерактивный расчёт TCO и окупаемости</h3>
        <button type="button" id="btnCloseTco" style="padding:6px 14px;border-radius:8px;border:none;background:#2F4BFF;color:#fff;cursor:pointer;font-weight:700;">Закрыть (Esc)</button>
      </div>
      <div class="tco-sliders">
        <label class="tco-row">
          <div class="tco-row-top"><span>Активных студентов</span><strong id="lblStudents">200</strong></div>
          <input type="range" id="rngStudents" min="50" max="1000" step="50" value="200">
        </label>
        <label class="tco-row">
          <div class="tco-row-top"><span>Бюджет внедрения (CAPEX)</span><strong id="lblCapex">350 тыс. ₽</strong></div>
          <input type="range" id="rngCapex" min="150" max="600" step="25" value="350">
        </label>
        <label class="tco-row">
          <div class="tco-row-top"><span>Средний чек курса</span><strong id="lblPrice">15 тыс. ₽</strong></div>
          <input type="range" id="rngPrice" min="5" max="40" step="1" value="15">
        </label>
      </div>
      <div class="tco-out-grid">
        <div class="tco-out"><span>SaaS / год</span><strong id="outSaas">760 тыс. ₽</strong></div>
        <div class="tco-out"><span>SkillUp / год</span><strong id="outSkillup" style="color:#8FE3BE;">135 тыс. ₽</strong></div>
        <div class="tco-out"><span>Экономия TCO</span><strong id="outSave" style="color:#FFE45C;">−82%</strong></div>
        <div class="tco-out"><span>Окупаемость</span><strong id="outPayback" style="color:#8FA3FF;">6,7 мес.</strong></div>
        <div class="tco-out"><span>ROI за 24 мес.</span><strong id="outRoi" style="color:#FFE45C;">+257%</strong></div>
        <div class="tco-out"><span>Курсов (маржа 65%)</span><strong id="outCourses">~36 курсов</strong></div>
      </div>
      <p class="tco-note">При базовых параметрах (200 студентов, CAPEX 350 тыс. ₽, чек 15 тыс. ₽) расчёт совпадает со Слайдом 14.</p>
    </div>
  </div>

  <div class="grid-overlay" id="gridOverlay">
    <div class="grid-head">
      <h3>Навигация по слайдам (16)</h3>
      <button type="button" id="btnCloseGrid" style="padding:8px 16px;border-radius:8px;border:none;background:#2F4BFF;color:#fff;cursor:pointer;font-weight:700;">Закрыть (Esc)</button>
    </div>
    <div class="grid-items" id="gridItems"></div>
  </div>

  <script>
    (function() {{
      const slides = Array.from(document.querySelectorAll('.slide'));
      const total = slides.length;
      const notes = {notes_json};
      let current = 0;
      let currentStep = 0;
      let toastTimer = null;

      const deck = document.getElementById('deck');
      const xpWipe = document.getElementById('xpWipe');
      const xpToast = document.getElementById('xpToast');
      const counter = document.getElementById('counter');
      const stepDots = document.getElementById('stepDots');
      const progressBar = document.getElementById('progressBar');
      const notesDrawer = document.getElementById('notesDrawer');
      const notesText = document.getElementById('notesText');
      const notesSlideNum = document.getElementById('notesSlideNum');
      const gridOverlay = document.getElementById('gridOverlay');
      const gridItems = document.getElementById('gridItems');
      const hud = document.getElementById('hud');
      const tcoModal = document.getElementById('tcoModal');

      // Apply per-element CSS custom delay from data-delay
      document.querySelectorAll('[data-delay]').forEach(el => {{
        el.style.setProperty('--d', (el.dataset.delay || '0') + 'ms');
      }});

      function fitDeck() {{
        const sw = window.innerWidth;
        const sh = window.innerHeight;
        const scale = Math.min(sw / 1280, sh / 720);
        deck.style.transform = 'scale(' + scale + ')';
      }}

      function getMaxStep(slideEl) {{
        let mx = 0;
        slideEl.querySelectorAll('[data-step]').forEach(el => {{
          const s = parseInt(el.dataset.step || '0', 10);
          if (s > mx) mx = s;
        }});
        return mx;
      }}

      function runCounter(el, instant) {{
        if (!el.dataset.count) return;
        const finalTxt = el.dataset.final || el.textContent;
        if (instant) {{
          el.textContent = finalTxt;
          return;
        }}
        const target = parseFloat(el.dataset.count);
        const startVal = parseFloat(el.dataset.from || '0');
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const useComma = el.dataset.comma === '1';
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const dur = 720;
        const t0 = performance.now();
        function frame(now) {{
          const p = Math.min(1, (now - t0) / dur);
          const ease = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
          const val = startVal + (target - startVal) * ease;
          let numStr = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
          if (useComma) numStr = numStr.replace('.', ',');
          el.textContent = prefix + numStr + suffix;
          if (p < 1) requestAnimationFrame(frame);
          else el.textContent = finalTxt;
        }}
        requestAnimationFrame(frame);
      }}

      function renderStepDots(maxStep) {{
        stepDots.innerHTML = '';
        for (let i = 1; i <= maxStep; i++) {{
          const dot = document.createElement('span');
          dot.className = 'step-dot' + (currentStep >= i ? ' done' : '');
          stepDots.appendChild(dot);
        }}
      }}

      function revealStep(slideEl, step, instant) {{
        const els = slideEl.querySelectorAll('[data-step]');
        els.forEach(el => {{
          const s = parseInt(el.dataset.step || '0', 10);
          const wasVis = el.classList.contains('is-visible');
          if (s <= step || instant) {{
            el.classList.add('is-visible');
            if (!wasVis || instant) {{
              el.querySelectorAll('[data-count]').forEach(c => runCounter(c, instant));
              if (el.dataset.count) runCounter(el, instant);
            }}
          }} else {{
            el.classList.remove('is-visible');
          }}
        }});
        renderStepDots(getMaxStep(slideEl));
      }}

      function showXpToast(text) {{
        if (document.body.classList.contains('instant-mode')) return;
        xpToast.textContent = text;
        xpToast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => xpToast.classList.remove('show'), 950);
      }}

      function triggerWipe() {{
        xpWipe.classList.remove('go');
        void xpWipe.offsetWidth;
        xpWipe.classList.add('go');
      }}

      function go(idx, instantReveal, startStep) {{
        if (idx < 0) idx = 0;
        if (idx >= total) idx = total - 1;
        const dir = idx > current ? 1 : (idx < current ? -1 : 0);

        if (instantReveal) document.body.classList.add('instant-mode');
        else document.body.classList.remove('instant-mode');

        const prevSlide = slides[current];
        const nextSlide = slides[idx];

        if (prevSlide !== nextSlide) {{
          prevSlide.classList.remove('active');
          prevSlide.querySelectorAll('[data-step]').forEach(el => el.classList.remove('is-visible'));
        }}

        current = idx;
        currentStep = instantReveal ? getMaxStep(nextSlide) : (typeof startStep === 'number' ? startStep : 0);

        if (!instantReveal && prevSlide !== nextSlide) {{
          const tKind = nextSlide.dataset.trans || 'next';
          const preCls = dir < 0 ? 'pre-prev' : (tKind === 'zoom' ? 'pre-zoom' : (tKind === 'split' ? 'pre-split' : 'pre-next'));
          nextSlide.classList.add(preCls);
          void nextSlide.offsetWidth;
          nextSlide.classList.remove(preCls);
          if (nextSlide.dataset.blockStart === '1' && dir > 0) {{
            triggerWipe();
            showXpToast('+100 XP · Новый блок');
          }} else if (dir > 0) {{
            showXpToast('+50 XP · Слайд ' + String(idx + 1).padStart(2, '0'));
          }}
        }}

        nextSlide.classList.add('active');
        requestAnimationFrame(() => {{
          revealStep(nextSlide, currentStep, !!instantReveal);
        }});

        counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
        progressBar.style.width = (((current + 1) / total) * 100) + '%';
        notesSlideNum.textContent = String(current + 1);
        notesText.textContent = notes[current] || '';
        Array.from(gridItems.children).forEach((el, i) => el.classList.toggle('cur', i === current));
      }}

      function nextAction(jumpSlide) {{
        const sEl = slides[current];
        const mx = getMaxStep(sEl);
        if (!jumpSlide && currentStep < mx) {{
          currentStep += 1;
          revealStep(sEl, currentStep, false);
        }} else if (current < total - 1) {{
          go(current + 1, false, 0);
        }}
      }}

      function prevAction(jumpSlide) {{
        const sEl = slides[current];
        if (!jumpSlide && currentStep > 0) {{
          currentStep -= 1;
          revealStep(sEl, currentStep, false);
        }} else if (current > 0) {{
          const prevEl = slides[current - 1];
          go(current - 1, false, getMaxStep(prevEl));
        }}
      }}

      slides.forEach((s, i) => {{
        const titleEl = s.querySelector('h1, h2');
        const title = titleEl ? titleEl.textContent.trim() : ('Слайд ' + (i + 1));
        const item = document.createElement('div');
        item.className = 'grid-thumb' + (i === 0 ? ' cur' : '');
        item.innerHTML = '<div class="grid-thumb-num">Слайд ' + String(i + 1).padStart(2, '0') + '</div><div class="grid-thumb-title"></div>';
        item.querySelector('.grid-thumb-title').textContent = title;
        item.addEventListener('click', () => {{ go(i, false, 0); gridOverlay.classList.remove('open'); }});
        gridItems.appendChild(item);
      }});

      document.getElementById('btnPrev').addEventListener('click', () => prevAction(false));
      document.getElementById('btnNext').addEventListener('click', () => nextAction(false));
      document.getElementById('btnRevealAll').addEventListener('click', () => {{
        currentStep = getMaxStep(slides[current]);
        revealStep(slides[current], currentStep, false);
      }});
      document.getElementById('btnTco').addEventListener('click', () => tcoModal.classList.toggle('open'));
      document.getElementById('btnCloseTco').addEventListener('click', () => tcoModal.classList.remove('open'));
      document.getElementById('btnGrid').addEventListener('click', () => gridOverlay.classList.toggle('open'));
      document.getElementById('btnCloseGrid').addEventListener('click', () => gridOverlay.classList.remove('open'));
      document.getElementById('btnNotes').addEventListener('click', () => notesDrawer.classList.toggle('open'));
      document.getElementById('btnPrint').addEventListener('click', () => window.print());
      document.getElementById('btnFull').addEventListener('click', () => {{
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      }});

      // Interactive TCO Calculator logic
      const rngStudents = document.getElementById('rngStudents');
      const rngCapex = document.getElementById('rngCapex');
      const rngPrice = document.getElementById('rngPrice');
      function updateTco() {{
        const st = parseInt(rngStudents.value, 10);
        const capex = parseInt(rngCapex.value, 10);
        const price = parseInt(rngPrice.value, 10);
        document.getElementById('lblStudents').textContent = String(st);
        document.getElementById('lblCapex').textContent = capex + ' тыс. ₽';
        document.getElementById('lblPrice').textContent = price + ' тыс. ₽';

        const r = st / 200.0;
        const saas = Math.round(360 * Math.pow(r, 0.78) + 240 * Math.pow(r, 0.55) + 160 * Math.pow(r, 0.65));
        const skillup = Math.round(72 * (1 + Math.max(0, (st - 200) / 500)) + 48 + 15 * Math.max(1, r * 0.7));
        const saveYear = Math.max(1, saas - skillup);
        const savePct = Math.round((saveYear / saas) * 100);
        const paybackMo = (capex / (saveYear / 12.0));
        const net24 = Math.round(2 * saveYear - capex);
        const roi24 = Math.round((net24 / capex) * 100);
        const courses = Math.ceil(capex / (price * 0.65));

        document.getElementById('outSaas').textContent = saas + ' тыс. ₽';
        document.getElementById('outSkillup').textContent = skillup + ' тыс. ₽';
        document.getElementById('outSave').textContent = '−' + savePct + '%';
        document.getElementById('outPayback').textContent = paybackMo.toFixed(1).replace('.', ',') + ' мес.';
        document.getElementById('outRoi').textContent = (roi24 >= 0 ? '+' : '') + roi24 + '%';
        document.getElementById('outCourses').textContent = '~' + courses + ' курсов';
      }}
      [rngStudents, rngCapex, rngPrice].forEach(inp => inp.addEventListener('input', updateTco));
      updateTco();

      window.addEventListener('keydown', (e) => {{
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {{ e.preventDefault(); nextAction(e.shiftKey); }}
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {{ e.preventDefault(); prevAction(e.shiftKey); }}
        else if (e.key === 'Home') {{ e.preventDefault(); go(0, false, 0); }}
        else if (e.key === 'End') {{ e.preventDefault(); go(total - 1, false, getMaxStep(slides[total - 1])); }}
        else if (e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'ф') {{ currentStep = getMaxStep(slides[current]); revealStep(slides[current], currentStep, false); }}
        else if (e.key.toLowerCase() === 'c' || e.key.toLowerCase() === 'с') {{ tcoModal.classList.toggle('open'); }}
        else if (e.key.toLowerCase() === 'g' || e.key.toLowerCase() === 'п') {{ gridOverlay.classList.toggle('open'); }}
        else if (e.key.toLowerCase() === 'n' || e.key.toLowerCase() === 'т') {{ notesDrawer.classList.toggle('open'); }}
        else if (e.key.toLowerCase() === 'p' || e.key.toLowerCase() === 'з') {{ window.print(); }}
        else if (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'а') {{ document.getElementById('btnFull').click(); }}
        else if (e.key.toLowerCase() === 'h' || e.key.toLowerCase() === 'р') {{ hud.classList.toggle('hidden'); }}
        else if (e.key === 'Escape') {{ gridOverlay.classList.remove('open'); notesDrawer.classList.remove('open'); tcoModal.classList.remove('open'); }}
      }});

      let touchX = null;
      window.addEventListener('touchstart', (e) => {{ touchX = e.changedTouches[0].screenX; }});
      window.addEventListener('touchend', (e) => {{
        if (touchX === null) return;
        const dx = e.changedTouches[0].screenX - touchX;
        if (dx < -45) nextAction(false);
        else if (dx > 45) prevAction(false);
        touchX = null;
      }});

      window.addEventListener('resize', fitDeck);
      fitDeck();
      go(0, false, 0);
      window.__goSlide = (idx, instant) => go(idx, !!instant, 0);
    }})();
  </script>
</body>
</html>
"""
    OUT_HTML.write_text(html, encoding="utf-8")
    print(f"Saved HTML: {OUT_HTML} ({OUT_HTML.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
