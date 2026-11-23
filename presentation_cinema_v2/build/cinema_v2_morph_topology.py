"""
cinema_v2_morph_topology.py
===========================
Сквозная матрица координат, тегов и оф-канвас стейджинга Morph для всех 16 сцен (Track B).

Обеспечивает непрерывный переход «камеры» и физическую трансформацию
общих сущностей платформы:
1. !!hub_core: Центральный серверный узел SkillUp (перемещается, пульсирует, зумится).
2. !!node_user: Студент / Клиент (путешествует по воронке, вебинару, плееру, финмодели).
3. !!node_peer: Преподаватель / Архитектор (источник контента, стример, инвестор).
4. !!bus_link: Магистральная линия передачи данных (соединяет ядро и узлы).
5. !!kpi_card_1, !!kpi_card_2, !!kpi_card_3: 3 нижние карточки телеметрии подсистем.
6. Оф-канвас стейджинг (Off-Canvas Staging):
   Размещение запускаемых и вылетающих узлов за границами холста (x = -14.0 или +14.0 in).
"""

from __future__ import annotations
import sys
from pathlib import Path

_SCRIPT_DIR = Path(__file__).resolve().parent
_ROOT = _SCRIPT_DIR.parent.parent
for _p in (str(_SCRIPT_DIR), str(_ROOT)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from typing import Dict, Any, Tuple, Optional, List
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

try:
    import cinema_v2_theme as ct
    import cinema_v2_shapes as cs
except ImportError:
    from presentation_cinema_v2.build import cinema_v2_theme as ct
    from presentation_cinema_v2.build import cinema_v2_shapes as cs

# Центральные координаты холста
CENTER_X = 6.666
CENTER_Y = 3.400

# Границы оф-канвас стейджинга (вылет/влёт за пределы слайда 13.333 x 7.500 in)
OFFCANVAS_LEFT_X: float = -14.0
OFFCANVAS_RIGHT_X: float = 14.0
OFFCANVAS_TOP_Y: float = -8.0
OFFCANVAS_BOTTOM_Y: float = 8.5

# Сквозные Morph-теги: строго 7 канонических сущностей (в диапазоне 5-10)
TAG_HUB_CORE = "!!hub_core"      # 1. Центральное ядро / серверный хаб
TAG_NODE_USER = "!!node_user"    # 2. Узел студента / клиента
TAG_NODE_PEER = "!!node_peer"    # 3. Узел преподавателя / источника
TAG_BUS_LINK = "!!bus_link"      # 4. Магистральная шина данных
TAG_KPI_1 = "!!kpi_card_1"       # 5. Нижняя метрика #1
TAG_KPI_2 = "!!kpi_card_2"       # 6. Нижняя метрика #2
TAG_KPI_3 = "!!kpi_card_3"       # 7. Нижняя метрика #3

CORE_MORPH_TAGS = [
    TAG_HUB_CORE,
    TAG_NODE_USER,
    TAG_NODE_PEER,
    TAG_BUS_LINK,
    TAG_KPI_1,
    TAG_KPI_2,
    TAG_KPI_3,
]

ALLOWED_MORPH_TAGS = set(CORE_MORPH_TAGS)

# ==============================================================================
# 1. РЕЕСТР КООРДИНАТ ЦЕНТРАЛЬНОГО ХАБА (!!hub_core)
# ==============================================================================

HUB_COORDINATES: Dict[int, Dict[str, Any]] = {
    1:  {"cx": 6.666, "cy": 3.400, "r": 2.20, "color": "amber",  "title": "SkillUp Platform Hub", "sub": "Единое ядро обучения", "icon": "⚡"},
    2:  {"cx": 6.666, "cy": 3.250, "r": 1.70, "color": "pink",   "title": "SaaS Базовый разрыв",  "sub": "Зависимость и потери маржи", "icon": "⚠️"},
    3:  {"cx": 6.666, "cy": 3.350, "r": 1.85, "color": "indigo", "title": "4-Уровневая шина",     "sub": "Архитектурное ядро", "icon": "🛡️"},
    4:  {"cx": 6.666, "cy": 3.350, "r": 1.85, "color": "indigo", "title": "Шина данных и кэша",   "sub": "PostgreSQL 16 + Redis In-Memory", "icon": "💾"},
    5:  {"cx": 4.200, "cy": 3.350, "r": 1.75, "color": "cyan",   "title": "Воронка студента",     "sub": "Шлюз входа и онбординга", "icon": "🎓"},
    6:  {"cx": 6.666, "cy": 3.350, "r": 2.25, "color": "indigo", "title": "Личный кабинет",       "sub": "Полноэкранный интерактив", "icon": "🖥️"},
    7:  {"cx": 6.666, "cy": 3.350, "r": 1.75, "color": "violet", "title": "Whisper & FFmpeg Hub", "sub": "Конвейер видео и AI-транскрипции", "icon": "🎬"},
    8:  {"cx": 6.666, "cy": 4.060, "r": 1.60, "color": "amber",  "title": "Workman Hub :5002",    "sub": "Сигналинг & SFU/P2P Relay", "icon": "📡"},
    9:  {"cx": 6.666, "cy": 3.350, "r": 1.85, "color": "green",  "title": "152-ФЗ Security Hub",  "sub": "Изолированный контур защиты", "icon": "🔒"},
    10: {"cx": 6.666, "cy": 3.350, "r": 1.85, "color": "indigo", "title": "Ядро стека технологий", "sub": "PHP 8.2 + Laravel 11 + Docker", "icon": "⚙️"},
    11: {"cx": 6.666, "cy": 3.350, "r": 1.75, "color": "indigo", "title": "Инженерное ядро",      "sub": "4 роли полного цикла разработки", "icon": "👥"},
    12: {"cx": 6.666, "cy": 3.350, "r": 1.85, "color": "amber",  "title": "Стресс-тест 500 Онлайн","sub": "WebSocket Worker: 85 МБ RAM", "icon": "🚀"},
    13: {"cx": 4.600, "cy": 3.350, "r": 1.85, "color": "green",  "title": "Маржинальность 82%",   "sub": "Себестоимость 45 ₽/мес на студента", "icon": "📈"},
    14: {"cx": 7.400, "cy": 3.350, "r": 1.85, "color": "green",  "title": "Точка безубыточности", "sub": "Окупаемость 6,7 месяцев", "icon": "★"},
    15: {"cx": 6.666, "cy": 3.000, "r": 1.75, "color": "cyan",   "title": "Инвест-оффер",         "sub": "3 пакета внедрения и раунда", "icon": "💼"},
    16: {"cx": 6.666, "cy": 4.000, "r": 1.95, "color": "indigo", "title": "Якорный контакт",      "sub": "Запуск демо и партнерство", "icon": "🤝"}
}

# ==============================================================================
# 2. РЕЕСТР КООРДИНАТ СТУДЕНТА (!!node_user)
# ==============================================================================

USER_COORDINATES: Dict[int, Dict[str, Any]] = {
    1:  {"cx": 10.40, "cy": 2.40, "r": 0.65, "title": "Студент", "sub": "Онлайн-поток", "icon": "👨‍🎓"},
    2:  {"cx": 10.40, "cy": 2.60, "r": 0.65, "title": "Студент", "sub": "Потери доступа", "icon": "⚠️"},
    3:  {"cx": 2.20,  "cy": 2.00, "r": 0.65, "title": "Web / PWA", "sub": "Студент", "icon": "📱"},
    4:  {"cx": 2.20,  "cy": 2.00, "r": 0.65, "title": "Клиент", "sub": "React 18", "icon": "💻"},
    5:  {"cx": 2.20,  "cy": 3.35, "r": 0.65, "title": "Студент", "sub": "Старт онбординга", "icon": "🏁"},
    6:  {"cx": 2.20,  "cy": 2.40, "r": 0.65, "title": "Студент", "sub": "В кабинете", "icon": "👤"},
    7:  {"cx": 10.60, "cy": 3.35, "r": 0.65, "title": "Студент", "sub": "Плеер HLS", "icon": "▶️"},
    8:  {"cx": 10.95, "cy": 4.06, "r": 0.68, "title": "Студент B", "sub": "Трибуна, голос", "icon": "🎤"},
    9:  {"cx": 10.40, "cy": 3.35, "r": 0.65, "title": "Студент", "sub": "2FA TOTP", "icon": "🔑"},
    10: {"cx": 10.40, "cy": 2.40, "r": 0.65, "title": "Студент", "sub": "PWA Frontend", "icon": "🌐"},
    11: {"cx": 10.40, "cy": 2.40, "r": 0.65, "title": "QA", "sub": "Тестирование UX", "icon": "🔍"},
    12: {"cx": 10.40, "cy": 3.35, "r": 0.65, "title": "500 Клиентов", "sub": "WebSocket", "icon": "⚡"},
    13: {"cx": 2.20,  "cy": 3.35, "r": 0.65, "title": "Студент", "sub": "45 ₽/мес себестоимость", "icon": "💳"},
    14: {"cx": 2.20,  "cy": 3.35, "r": 0.65, "title": "Студент", "sub": "Масштаб 500+ чел", "icon": "📈"},
    15: {"cx": 2.20,  "cy": 3.00, "r": 0.65, "title": "Клиент", "sub": "LTV 4.8x", "icon": "💎"},
    16: {"cx": 2.20,  "cy": 4.00, "r": 0.65, "title": "Студент", "sub": "QR Живое демо", "icon": "📱"}
}

# ==============================================================================
# 3. РЕЕСТР КООРДИНАТ ПРЕПОДАВАТЕЛЯ / СТРИМЕРА (!!node_peer)
# ==============================================================================

PEER_COORDINATES: Dict[int, Dict[str, Any]] = {
    1:  {"cx": 2.80, "cy": 2.40, "r": 0.65, "title": "Эксперт", "sub": "Автор курсов", "icon": "👨‍🏫"},
    2:  {"cx": 2.80, "cy": 2.60, "r": 0.65, "title": "Школа", "sub": "Комиссии 30%", "icon": "🏢"},
    3:  {"cx": 2.20, "cy": 4.60, "r": 0.65, "title": "Преподаватель", "sub": "Host / Admin", "icon": "🎙️"},
    4:  {"cx": 2.20, "cy": 4.60, "r": 0.65, "title": "Админ-панель", "sub": "Управление", "icon": "⚙️"},
    5:  {"cx": 9.40, "cy": 3.35, "r": 0.65, "title": "Куратор", "sub": "Проверка ДЗ", "icon": "📝"},
    6:  {"cx": 11.20,"cy": 2.40, "r": 0.65, "title": "Наставник", "sub": "Аналитика", "icon": "📊"},
    7:  {"cx": 2.60, "cy": 3.35, "r": 0.65, "title": "Преподаватель", "sub": "Загрузка MP4", "icon": "📹"},
    8:  {"cx": 2.65, "cy": 4.06, "r": 0.70, "title": "Спикер / Host", "sub": "1080p WebM + экран", "icon": "🎥"},
    9:  {"cx": 2.60, "cy": 3.35, "r": 0.65, "title": "Офицер ИБ", "sub": "Аудит логов", "icon": "🛡️"},
    10: {"cx": 2.60, "cy": 2.40, "r": 0.65, "title": "Backend", "sub": "Laravel 11", "icon": "🐘"},
    11: {"cx": 2.60, "cy": 2.40, "r": 0.65, "title": "DevOps", "sub": "CI/CD Docker", "icon": "🐳"},
    12: {"cx": 2.60, "cy": 3.35, "r": 0.65, "title": "JMeter", "sub": "Генератор стресса", "icon": "🔥"},
    13: {"cx": 11.20,"cy": 3.35, "r": 0.65, "title": "Выручка", "sub": "100% в школу", "icon": "💰"},
    14: {"cx": 11.20,"cy": 3.35, "r": 0.65, "title": "Экономия", "sub": "−82% vs SaaS", "icon": "📉"},
    15: {"cx": 11.20,"cy": 3.00, "r": 0.65, "title": "Инвестор", "sub": "Seed 5M ₽", "icon": "🤝"},
    16: {"cx": 11.20,"cy": 4.00, "r": 0.65, "title": "Партнер", "sub": "Договор пилота", "icon": "✍️"}
}

# ==============================================================================
# 4. РЕЕСТР МАГИСТРАЛЬНОЙ ШИНЫ ДАННЫХ (!!bus_link)
# ==============================================================================

def get_bus_link_coords(slide_idx: int) -> Tuple[float, float, float, float]:
    """Возвращает (x1, y1, x2, y2) соединительной линии между peer и hub."""
    peer = PEER_COORDINATES.get(slide_idx, {"cx": 2.80, "cy": 2.40})
    hub = HUB_COORDINATES.get(slide_idx, {"cx": 6.666, "cy": 3.400})
    return (peer["cx"], peer["cy"], hub["cx"], hub["cy"])

# ==============================================================================
# 5. РЕЕСТР 3 НИЖНИХ КАРТОЧЕК KPI (!!kpi_card_1, !!kpi_card_2, !!kpi_card_3)
# ==============================================================================

KPI_DATA: Dict[int, List[Dict[str, Any]]] = {
    1: [
        {"val": "100%", "title": "SELF-HOSTED", "desc": "Полный контроль над кодом, базой и видео", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_1},
        {"val": "112 API", "title": "МАСШТАБ СТЕКА", "desc": "38 таблиц БД, REST v1 + WebSocket :5002", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_2},
        {"val": "WS :5002", "title": "WEBRTC МЕДИАЯДРО", "desc": "Встроенный видеостриминг без сторонних SaaS", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_3},
    ],
    2: [
        {"val": "−82%", "title": "ЗАТРАТЫ К SAAS", "desc": "Устранение пожизненных комиссий за учеников", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "0 ₽", "title": "КОМИССИИ", "desc": "Никаких скрытых тарифов и платежей за рост базы", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "152-ФЗ", "title": "КОМПЛАЕНС РФ", "desc": "Устранение рисков трансграничной передачи ПДн", "color": ct.CLR_NEON_PINK, "tag": TAG_KPI_3},
    ],
    3: [
        {"val": "ALL-IN-ONE", "title": "ЕДИНЫЙ КОНТУР", "desc": "LMS + WebRTC + тесты + видео в одном окне", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_1},
        {"val": "1 КОМАНДА", "title": "БЫСТРЫЙ ЗАПУСК", "desc": "Развёртывание на Open Server 5.4.3 или Linux", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "DRM AES", "title": "ЗАЩИТА ВИДЕО", "desc": "HLS AES-128 шифрование и подпись HMAC-ссылок", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_3},
    ],
    4: [
        {"val": "4 УРОВНЯ", "title": "АРХИТЕКТУРА", "desc": "Чёткое разделение: UI → App → Media → Storage", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_1},
        {"val": "LARAVEL 11", "title": "БИЗНЕС-ЛОГИКА", "desc": "Policies, FormRequest, Service Layer, Jobs", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "REDIS & DB", "title": "ХРАНИЛИЩЕ", "desc": "MySQL 5.7+ / PostgreSQL + кэш очередей", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_3},
    ],
    5: [
        {"val": "6 ЭТАПОВ", "title": "ПУТЬ СТУДЕНТА", "desc": "От регистрации и каталога до QR-диплома", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_1},
        {"val": "4 ТИПА", "title": "QUIZ ENGINE", "desc": "Автопроверка тестов, сопоставлений и эссе", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_2},
        {"val": "PDF A4 QR", "title": "СЕРТИФИКАЦИЯ", "desc": "Мгновенная криптографическая проверка подлинности", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_3},
    ],
    6: [
        {"val": "LIGHT / DARK", "title": "ИНТЕРФЕЙС", "desc": "Адаптивные темы оформления под освещение", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_1},
        {"val": "1 КЛИК", "title": "ВХОД В ЭФИР", "desc": "Бесшовный переход к живому вебинару с главной", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_2},
        {"val": "5 000 ЗН.", "title": "ЗАМЕТКИ", "desc": "Личный блокнот студента с автосохранением", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_3},
    ],
    7: [
        {"val": "WHISPER AI", "title": "СУБТИТРЫ", "desc": "Нейросетевая транскрипция лекций в текст", "color": ct.CLR_NEON_VIOLET, "tag": TAG_KPI_1},
        {"val": "FFMPEG", "title": "HLS КОДИРОВАНИЕ", "desc": "Нарезка чанков .m3u8 1080p/720p/480p на лету", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "VTT ПОИСК", "title": "ИНДЕКСАЦИЯ", "desc": "Мгновенный переход к уроку по фразе лектора", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_3},
    ],
    8: [
        {"val": "28–42 МС", "title": "RTT ЗАДЕРЖКА", "desc": "Отечественные STUN/TURN серверы в РФ", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_1},
        {"val": "ДО 500+", "title": "SFU ОНЛАЙН", "desc": "Массовые трансляции без перегрузки сети", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_2},
        {"val": "2.45 MBPS", "title": "АДАПТИВНЫЙ ПОТОК", "desc": "VP8/H.264 видеокодек + чистый звук Opus 48 кГц", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_3},
    ],
    9: [
        {"val": "152-ФЗ РФ", "title": "ЛОКАЛИЗАЦИЯ", "desc": "База MySQL и файлы на локальном сервере школы", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "TOTP 2FA", "title": "БЕЗОПАСНЫЙ ВХОД", "desc": "Защита аккаунтов от компрометации паролей", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "OWASP TOP 10", "title": "ВЕБ-СТАНДАРТ", "desc": "Eloquent ORM, CSP, no-eval, лимиты запросов", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_3},
    ],
    10: [
        {"val": "PHP 8.2+", "title": "БЭКЕНД ЯДРО", "desc": "Laravel 11, строгая типизация, 112 эндпоинтов", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_1},
        {"val": "REACT 18", "title": "ФРОНТЕНД SPA", "desc": "Tailwind CSS, Vite, FLIP-анимации 60 FPS", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "DOCKER", "title": "ОРКЕСТРАЦИЯ", "desc": "Развёртывание в 1 команду через docker-compose", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_3},
    ],
    11: [
        {"val": "4 РОЛИ", "title": "КОМАНДА", "desc": "Архитектор, Fullstack, DevOps, QA инженеры", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_1},
        {"val": "100% CI", "title": "АВТОМАТИЗАЦИЯ", "desc": "GitHub Actions: PHPUnit, php -l, PHPStan", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_2},
        {"val": "0 ДОЛГА", "title": "КАЧЕСТВО КОДА", "desc": "Документированные маршруты и строгие контракты", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_3},
    ],
    12: [
        {"val": "0 ОШИБОК", "title": "СТАБИЛЬНОСТЬ", "desc": "0 критических сбоев P0 под пиковой нагрузкой", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "85 МБ RAM", "title": "ЭФФЕКТИВНОСТЬ", "desc": "Потребление памяти Workerman WS процессом", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_2},
        {"val": "500 ОНЛАЙН", "title": "СТРЕСС-ТЕСТ", "desc": "100% доставленных сообщений антифлуд-чата", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_3},
    ],
    13: [
        {"val": "82% МАРЖА", "title": "ОПЕРАЦИОННАЯ", "desc": "Без ежемесячных комиссий внешним SaaS", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "45 ₽/МЕС", "title": "СЕБЕСТОИМОСТЬ", "desc": "Инфраструктурные затраты на одного студента", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "LTV / CAC 7.7", "title": "ЮНИТ-ЭКОНОМИКА", "desc": "Высокая окупаемость затрат на привлечение", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_3},
    ],
    14: [
        {"val": "6,7 МЕС.", "title": "ОКУПАЕМОСТЬ", "desc": "Полный возврат первоначальных инвестиций", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "ROI +257%", "title": "ДОХОДНОСТЬ", "desc": "Экономический эффект за 24 месяца внедрения", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_2},
        {"val": "+1.52 МЛН", "title": "ЧИСТАЯ ВЫГОДА", "desc": "Накопленная экономия школы к 36 месяцу", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_3},
    ],
    15: [
        {"val": "ГОТОВНОСТЬ", "title": "СТАТУС v2.0", "desc": "100% производственная готовность к запуску", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_1},
        {"val": "ROADMAP 18", "title": "РАЗВИТИЕ", "desc": "AI-тьютор, Whisper, мобильное приложение PWA", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_2},
        {"val": "B2B ПАКЕТЫ", "title": "МОНЕТИЗАЦИЯ", "desc": "Лицензирование для корпоративных академий", "color": ct.CLR_NEON_AMBER, "tag": TAG_KPI_3},
    ],
    16: [
        {"val": "SKILLUP OK", "title": "СТАТУС СИСТЕМЫ", "desc": "Все сервисы активны: /health status = 200", "color": ct.CLR_NEON_GREEN, "tag": TAG_KPI_1},
        {"val": "QR ДЕМО", "title": "ИНТЕРАКТИВ", "desc": "Сканируйте QR-код для запуска демо-кабинета", "color": ct.CLR_NEON_CYAN, "tag": TAG_KPI_2},
        {"val": "СПАСИБО!", "title": "ЗАЩИТА", "desc": "Готов ответить на вопросы государственной комиссии", "color": ct.CLR_NEON_INDIGO, "tag": TAG_KPI_3},
    ],
}

# ==============================================================================
# 6. ОФФ-КАНВАС СТЕЙДЖИНГ (ОФ-КАНВАС ЗАПУСКИ И ВЫЛЕТЫ)
# ==============================================================================

OFFCANVAS_REGISTRY: Dict[int, Dict[str, List[Dict[str, Any]]]] = {
    1: {
        "entrances": [
            {"tag": "!!stage_s02_pain_burst", "target_coords": (8.80, 2.00, 3.80, 3.00), "direction": "right"},
        ],
        "exits": []
    },
    2: {
        "entrances": [
            {"tag": "!!stage_s03_solution_cards", "target_coords": (8.80, 1.80, 3.80, 3.40), "direction": "right"},
        ],
        "exits": [
            {"tag": "!!stage_s02_pain_burst", "source_coords": (8.80, 2.00, 3.80, 3.00), "direction": "left"},
        ]
    },
    7: {
        "entrances": [
            {"tag": "!!stage_s08_webrtc_orbitals", "target_coords": (10.45, 2.65, 1.30, 0.75), "direction": "right"},
        ],
        "exits": []
    },
    8: {
        "entrances": [],
        "exits": [
            {"tag": "!!stage_s08_webrtc_orbitals", "source_coords": (10.45, 2.65, 1.30, 0.75), "direction": "right"},
        ]
    },
    13: {
        "entrances": [
            {"tag": "!!stage_s14_tco_curve", "target_coords": (7.40, 3.35, 3.60, 2.40), "direction": "right"},
        ],
        "exits": []
    },
    14: {
        "entrances": [],
        "exits": [
            {"tag": "!!stage_s14_tco_curve", "source_coords": (7.40, 3.35, 3.60, 2.40), "direction": "left"},
        ]
    },
    15: {
        "entrances": [
            {"tag": "!!stage_s16_qr_card", "target_coords": (6.666, 4.00, 2.20, 2.20), "direction": "top"},
        ],
        "exits": []
    },
    16: {
        "entrances": [],
        "exits": [
            {"tag": "!!stage_s16_qr_card", "source_coords": (6.666, 4.00, 2.20, 2.20), "direction": "bottom"},
        ]
    }
}


def add_offcanvas_shape(
    slide: Any,
    tag: str,
    direction: str = "right",
    w: float = 3.60,
    h: float = 2.40,
    y: float = 2.00,
    x: Optional[float] = None,
    shape_type: Any = MSO_SHAPE.ROUNDED_RECTANGLE,
    fill_color: Optional[RGBColor] = None,
    border_color: Optional[RGBColor] = None,
) -> Any:
    """Создает намеренный оф-канвас объект за границами видимости слайда."""
    if direction == "left":
        px = x if x is not None else OFFCANVAS_LEFT_X
        py = y
    elif direction == "right":
        px = x if x is not None else OFFCANVAS_RIGHT_X
        py = y
    elif direction == "top":
        px = x if x is not None else 6.666
        py = OFFCANVAS_TOP_Y
    elif direction == "bottom":
        px = x if x is not None else 6.666
        py = OFFCANVAS_BOTTOM_Y
    else:
        px = x if x is not None else OFFCANVAS_RIGHT_X
        py = y

    shape = slide.shapes.add_shape(shape_type, Inches(px), Inches(py), Inches(w), Inches(h))
    shape.name = tag if tag.startswith("!!") else f"!!{tag}"
    ct.style_card_shape(shape, fill_color=fill_color or ct.CLR_CARD_BG, border_color=border_color or ct.CLR_CARD_BORDER)
    return shape


def stage_scene_offcanvas(slide: Any, slide_idx: int) -> List[Any]:
    """Размещает все необходимые оф-канвас запуски и посадки для заданной сцены."""
    reg = OFFCANVAS_REGISTRY.get(slide_idx, {"entrances": [], "exits": []})
    created = []

    for ent in reg.get("entrances", []):
        shp = add_offcanvas_shape(
            slide=slide,
            tag=ent["tag"],
            direction=ent.get("direction", "right"),
            w=ent.get("target_coords", (0, 0, 3.60, 2.40))[2],
            h=ent.get("target_coords", (0, 0, 3.60, 2.40))[3],
            y=ent.get("target_coords", (0, 2.00, 3.60, 2.40))[1],
        )
        created.append(shp)

    for ex in reg.get("exits", []):
        shp = add_offcanvas_shape(
            slide=slide,
            tag=ex["tag"],
            direction=ex.get("direction", "left"),
            w=ex.get("source_coords", (0, 0, 3.60, 2.40))[2],
            h=ex.get("source_coords", (0, 0, 3.60, 2.40))[3],
            y=ex.get("source_coords", (0, 2.00, 3.60, 2.40))[1],
        )
        created.append(shp)

    return created


# ==============================================================================
# 7. САНИТАЙЗЕР И НОРМАЛИЗАТОР MORPH-ТЕГОВ (ПРАВИЛО 5-10 СУЩНОСТЕЙ + ФИКС СЛ. 06)
# ==============================================================================

def sanitize_slide_morph_tags(slide: Any, slide_idx: int) -> int:
    """
    Сканирует слайд и очищает лишние '!!'-теги, оставляя строго 7 канонических
    сквозных сущностей CORE_MORPH_TAGS.
    На Слайде 06 принудительно устраняет дубль '!!hub_core_halo' -> 's06_cab_frame'.
    Возвращает количество очищенных/исправленных тегов на слайде.
    """
    fixed = 0
    seen_tags = set()

    for sh in list(slide.shapes):
        name = sh.name or ""
        if not name.startswith("!!"):
            continue

        # 1. Фикс для Слайда 06: устранение дубля !!hub_core_halo
        if slide_idx == 6 and name in ("!!hub_core_halo", "hub_core_halo"):
            sh.name = "s06_cab_frame"
            fixed += 1
            continue

        # 2. Очистка вспомогательных элементов (ореолы, лейблы, полоски, текстовые рамки)
        if (
            name.endswith("_halo") or
            name.endswith("_label") or
            name.endswith("_bar") or
            name.endswith("_text") or
            name.endswith("_lbl") or
            name.endswith("_sub") or
            name.endswith("_link")
        ):
            sh.name = name.lstrip("!")
            fixed += 1
            continue

        # 3. Очистка HUD, чипов и логотипов от '!!'
        if (
            name.startswith("!!hud_") or
            name.startswith("!!logo_") or
            name.startswith("!!s0") or
            name.startswith("!!s1") or
            name.startswith("!!chip_")
        ):
            sh.name = name.lstrip("!")
            fixed += 1
            continue

        # 4. Очистка пакетов от '!!' (пакеты анимируются с помощью Motion, а не Morph)
        if name.startswith("!!pkt_"):
            sh.name = name.lstrip("!")
            fixed += 1
            continue

        # 5. Проверка канонических тегов и устранение дубликатов на одном слайде
        if name in ALLOWED_MORPH_TAGS:
            if name in seen_tags:
                sh.name = f"{name.lstrip('!')}_dup"
                fixed += 1
            else:
                seen_tags.add(name)
            continue

        # 6. Если тег не канонический и не парный офф-канвас !!stage_*
        if not name.startswith("!!stage_"):
            sh.name = name.lstrip("!")
            fixed += 1

    return fixed


def sanitize_presentation_morph_tags(prs: Any) -> Dict[str, Any]:
    """
    Выполняет пакетную очистку всех 16 слайдов презентации от лишних '!!'-тегов,
    гарантируя соответствие правилу 5-10 сквозных Morph-сущностей и 0 дубликатов на Слайде 06.
    """
    total_fixed = 0
    per_slide = {}
    for idx, slide in enumerate(prs.slides, 1):
        cnt = sanitize_slide_morph_tags(slide, idx)
        per_slide[idx] = cnt
        total_fixed += cnt
    return {"total_fixed": total_fixed, "per_slide": per_slide}


# ==============================================================================
# 8. ФАБРИКА СБОРКИ СКВОЗНОЙ ТОПОЛОГИИ НА СЛАЙДЕ
# ==============================================================================

def apply_scene_morph_topology(
    slide: Any,
    slide_idx: int,
    include_bus: bool = True,
    include_kpis: bool = True,
    include_offcanvas: bool = True
) -> Dict[str, Any]:
    """
    Размещает все 6 сквозных элементов топологии на слайде с эталонными координатами v2:
    - !!hub_core (Центральный узел со свечением)
    - !!node_user (Студент)
    - !!node_peer (Преподаватель/Архитектор)
    - !!bus_link (Магистральная шина)
    - !!kpi_card_1..3 (3 нижние карточки)
    - Оф-канвас запуски
    """
    result = {}

    # 1. Центральный хаб
    hub_info = HUB_COORDINATES[slide_idx]
    color_map = {
        "amber": ct.CLR_NEON_AMBER,
        "cyan": ct.CLR_NEON_CYAN,
        "green": ct.CLR_NEON_GREEN,
        "indigo": ct.CLR_NEON_INDIGO,
        "violet": ct.CLR_NEON_VIOLET,
        "pink": ct.CLR_NEON_PINK,
    }
    hub_color = color_map.get(hub_info["color"], ct.CLR_NEON_AMBER)
    halo, hub = cs.create_glow_hub(
        slide=slide,
        cx=hub_info["cx"],
        cy=hub_info["cy"],
        radius=hub_info["r"],
        tag=TAG_HUB_CORE,
        title=hub_info["title"],
        subtitle=hub_info["sub"],
        color=hub_color,
        icon_char=hub_info.get("icon", "⚡")
    )
    # КРИТИЧЕСКИ ВАЖНО: Ореол свечения не должен иметь префикс '!!',
    # чтобы не конкурировать с ядром !!hub_core и устранить дубль на Слайде 06:
    halo.name = "s06_hub_halo" if slide_idx == 6 else "hub_core_halo"
    result["hub_halo"] = halo
    result["hub_core"] = hub

    # 2. Узел студента
    user_info = USER_COORDINATES[slide_idx]
    u_r = user_info["r"]
    u_align = "left" if user_info["cx"] >= 6.666 else "right"
    u_node = cs.create_orbit_node(
        slide=slide,
        x=user_info["cx"] - u_r / 2.0,
        y=user_info["cy"] - u_r / 2.0,
        size=u_r,
        tag=TAG_NODE_USER,
        title=user_info["title"],
        desc=user_info["sub"],
        color=ct.CLR_NEON_CYAN,
        icon_char=user_info.get("icon", "👨‍🎓"),
        align_text=u_align
    )
    result["node_user"] = u_node

    # 3. Узел преподавателя / источника
    peer_info = PEER_COORDINATES[slide_idx]
    p_r = peer_info["r"]
    p_align = "left" if peer_info["cx"] >= 6.666 else "right"
    p_node = cs.create_orbit_node(
        slide=slide,
        x=peer_info["cx"] - p_r / 2.0,
        y=peer_info["cy"] - p_r / 2.0,
        size=p_r,
        tag=TAG_NODE_PEER,
        title=peer_info["title"],
        desc=peer_info["sub"],
        color=ct.CLR_NEON_INDIGO,
        icon_char=peer_info.get("icon", "👨‍🏫"),
        align_text=p_align
    )
    result["node_peer"] = p_node

    # 4. Соединительная шина
    if include_bus:
        x1, y1, x2, y2 = get_bus_link_coords(slide_idx)
        bus = cs.create_connector_line(
            slide=slide,
            x1=x1, y1=y1, x2=x2, y2=y2,
            tag=TAG_BUS_LINK,
            color=ct.CLR_CARD_BORDER,
            stroke_pt=1.5
        )
        result["bus_link"] = bus

    # 5. 3 нижние карточки KPI
    if include_kpis:
        kpis = KPI_DATA[slide_idx]
        cards = cs.create_kpi_bar_bottom(slide=slide, kpi_data=kpis, y=5.75, h=1.35)
        result["kpi_cards"] = cards

    # 6. Оф-канвас запуски
    if include_offcanvas:
        oc_shapes = stage_scene_offcanvas(slide, slide_idx)
        result["offcanvas"] = oc_shapes

    return result


# ==============================================================================
# 8. СКВОЗНОЙ АУДИТ НЕПРЕРЫВНОСТИ MORPH (VERIFICATION TOOL)
# ==============================================================================

def verify_continuous_morph_topology(prs: Any) -> Dict[str, Any]:
    """
    Аудирует презентацию на непрерывность всех сквозных морф-тегов v2 (16/16 слайдов),
    проверяет правило 5-10 устойчивых сущностей и отсутствие дублей (включая !!hub_core_halo на Слайде 06).
    """
    EMU = 914400.0
    report: Dict[str, Any] = {
        "status": "PASS",
        "slides_count": len(prs.slides),
        "tag_presence": {},
        "transition_deltas": [],
        "offcanvas_shapes": [],
        "tag_counts_per_slide": {},
        "duplicates": [],
        "errors": [],
        "warnings": [],
    }

    found_by_tag: Dict[str, Dict[int, Tuple[float, float]]] = {}

    for sidx, slide in enumerate(prs.slides, 1):
        names_on_slide = []
        for sh in slide.shapes:
            sh_name = sh.name or ""
            x = (sh.left or 0) / EMU
            y = (sh.top or 0) / EMU
            w = (sh.width or 0) / EMU
            h = (sh.height or 0) / EMU

            is_offcanvas = (
                x < -0.05 or (x + w) > ct.SLIDE_W + 0.05 or
                y < -0.05 or (y + h) > ct.SLIDE_H + 0.05
            )

            if is_offcanvas:
                report["offcanvas_shapes"].append({
                    "slide": sidx,
                    "name": sh_name,
                    "x": round(x, 2),
                    "y": round(y, 2),
                })

            if sh_name.startswith("!!"):
                names_on_slide.append(sh_name)

            for req_tag in CORE_MORPH_TAGS:
                if sh_name.startswith(req_tag):
                    found_by_tag.setdefault(req_tag, {})[sidx] = (round(x, 2), round(y, 2))

        # Проверка дубликатов на слайде
        seen = set()
        for tag in names_on_slide:
            if tag in seen:
                dup_msg = f"Слайд {sidx:02d}: Обнаружен дубликат морф-тега '{tag}'"
                report["duplicates"].append(dup_msg)
                report["errors"].append(dup_msg)
                report["status"] = "FAIL"
            seen.add(tag)

        # Контроль дубля !!hub_core_halo на Слайде 06
        if sidx == 6:
            halo_count = sum(1 for n in names_on_slide if "hub_core_halo" in n)
            if halo_count > 1:
                dup_halo = f"Слайд 06: КРИТИЧЕСКИЙ ДУБЛЬ !!hub_core_halo ({halo_count} шт.)"
                report["duplicates"].append(dup_halo)
                report["errors"].append(dup_halo)
                report["status"] = "FAIL"

        # Проверка правила 5-10 устойчивых сквозных сущностей
        tag_count = len(names_on_slide)
        report["tag_counts_per_slide"][sidx] = tag_count
        if tag_count > 12:
            report["warnings"].append(
                f"Слайд {sidx:02d}: Слишком много '!!'-тегов ({tag_count} шт., рекомендуется 5-10)"
            )

    expected = set(range(1, len(prs.slides) + 1))
    for req_tag in CORE_MORPH_TAGS:
        covered = set(found_by_tag.get(req_tag, {}).keys())
        missing = expected - covered
        report["tag_presence"][req_tag] = {
            "count": len(covered),
            "missing": sorted(list(missing)),
            "is_continuous": len(missing) == 0,
        }
        if missing:
            report["errors"].append(f"Сквозной тег '{req_tag}' отсутствует на сценах: {sorted(list(missing))}")
            report["status"] = "FAIL"

    # Дельты перемещения хаба
    hub_pos = found_by_tag.get(TAG_HUB_CORE, {})
    for s in range(1, len(prs.slides)):
        if s in hub_pos and (s + 1) in hub_pos:
            dx = hub_pos[s + 1][0] - hub_pos[s][0]
            dy = hub_pos[s + 1][1] - hub_pos[s][1]
            report["transition_deltas"].append({
                "transition": f"Слайд {s:02d} -> {s+1:02d}",
                "delta": f"dx={dx:+.2f}\", dy={dy:+.2f}\""
            })

    return report


def print_continuous_morph_audit(prs: Any) -> bool:
    """Печатает форматированный отчет аудита непрерывного морфинга v2."""
    rep = verify_continuous_morph_topology(prs)
    print("=" * 75)
    print("SKILLUP CINEMA V2: СКВОЗНОЙ АУДИТ ТОПОЛОГИИ MORPH (16 СЦЕН)")
    print("=" * 75)
    print(f"Слайдов в презентации: {rep['slides_count']} | Общий статус: {rep['status']}")

    print("\n--- Проверка присутствия сквозных тегов (16/16 слайдов) ---")
    for tag, info in rep["tag_presence"].items():
        status_str = f"OK [{info['count']}/16]" if info["is_continuous"] else f"FAIL (Пропуски: {info['missing']})"
        print(f"  {tag:<18} : {status_str}")

    print(f"\n--- Дельты перемещения ядра (!!hub_core) на 15 переходах ---")
    for d in rep["transition_deltas"]:
        print(f"  {d['transition']} : {d['delta']}")

    print(f"\n--- Оф-канвас стейджинг (вылет/влёт за пределы холста): {len(rep['offcanvas_shapes'])} шт. ---")
    for oc in rep["offcanvas_shapes"]:
        print(f"  Слайд {oc['slide']:02d}: '{oc['name']}' на ({oc['x']}\", {oc['y']}\")")

    if rep["errors"]:
        print("\n--- Ошибки ---")
        for e in rep["errors"]:
            print(f"  [ERROR] {e}")

    print("=" * 75)
    return rep["status"] == "PASS"


if __name__ == "__main__":
    from pptx import Presentation
    print("Запуск самотестирования модуля cinema_v2_morph_topology.py...")

    test_prs = Presentation()
    test_prs.slide_width = Inches(ct.SLIDE_W)
    test_prs.slide_height = Inches(ct.SLIDE_H)

    for i in range(1, 17):
        s = test_prs.slides.add_slide(test_prs.slide_layouts[6])
        ct.apply_slide_background(s)
        apply_scene_morph_topology(s, i)

    ok = print_continuous_morph_audit(test_prs)
    if ok:
        print("\nВсе 16 сцен успешно снабжены сквозной Morph-топологией v2!")
    else:
        print("\nОшибка самотестирования!")
        exit(1)
