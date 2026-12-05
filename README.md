# SkillUp — образовательная LMS-платформа с защищённым доступом

Автономная российская **self-hosted LMS-платформа** полного цикла: каталог и модули курсов, защищённое видео HLS AES-128 с динамическим водяным знаком, встроенные WebRTC-вебинары с чатом на Workerman `:5002`, тестирование `QuizEngine`, проверка домашних заданий, рейтинг XP и серверные PDF-сертификаты с публичной QR-верификацией.

- **Авторы проекта:** Рытов А.А., Арапов Н.Р.
- **Специальность:** `09.02.07` «Информационные системы и программирование» (2026)

---

## Структура репозитория

| Папка | Содержимое |
|---|---|
| [`skillup2/`](skillup2/) | **Основная платформа SkillUp** — бэкенд Laravel 8 (PHP 7.4), собранный клиент React 18 SPA, MySQL (`skillup.sql`), WebSocket-сервер вебинаров и тесты |
| [`presentation/`](presentation/) | **Презентация к защите (24 слайда)** — `SkillUp_Cinema_v2.pptx`, `SkillUp_Cinema_v2_SafeCompat.pptx`, речь спикеров на 12 минут (`SPEAKER_NOTES.md`) и PNG-превью |
| [`diagrams/`](diagrams/) | **Схемы и документация** — UML-диаграммы (PNG, `.drawio`, PDF), HD-схемы архитектуры и [`ТЗ_SkillUp_ГОСТ_по_проекту.docx`](diagrams/ТЗ_SkillUp_ГОСТ_по_проекту.docx) |
| [`spa/`](spa/) | Исходный код 5-страничной промо-витрины (React + Vite) |
| [`docs/`](docs/) | Собранная статическая витрина для публикации (GitHub Pages) |

---

## Ключевые показатели кодовой базы (`main`)

| Направление | Показатели |
|---|---|
| **Backend REST API** | **126** маршрутов `/v1/*` (**128** всего), **25** API-контроллеров (**27** с `/health` и `/storage`), JWT Bearer (HS256) + 2FA TOTP + 4 Laravel Policies |
| **База данных** | **41** таблица из **39** миграций (**42** таблицы в дампе `database/skillup.sql`), первичные ключи `UUIDv7` |
| **Вебинары и чат** | WebRTC P2P (`720p` камера / `30 fps` экран) + Workerman 4.1 WS (`:5002`) с антифлудом 6 сообщ./10 с и модерацией |
| **Защита контента и файлов** | HLS AES-128-CBC + динамический водяной знак + локальный Whisper; Zero Trust `FileStorage` (проверка 512 Б Magic Bytes, HMAC-ссылки 3 ч) |
| **Тестирование и CI** | **52** автотеста PHPUnit (**22** Feature + **30** Unit), статический анализ **PHPStan Level 5**, GitHub Actions CI |

---

## Быстрый запуск на Open Server 5.4.3

1. Скопируйте содержимое [`skillup2/`](skillup2/) в `OSPanel\domains\skillup\`.
2. Запустите Open Server (Apache + PHP 7.4 + MySQL 5.7).
3. В консоли Open Server выполните `setup.cmd` — создастся `.env`, импортируется база `skillup.sql` и демо-данные.
4. Для работы вебинаров и фоновых задач запустите `start-chat.cmd` (порт `:5002`) и `start-worker.cmd`.

Подробная инструкция и демо-учётные записи (`admin@skillup.ru`, `teacher@skillup.ru`, `student@skillup.ru`, пароль `password123`) описаны в [`skillup2/README-OPENSERVER.md`](skillup2/README-OPENSERVER.md).
