# SkillUp — образовательная платформа (Open Server 5.4.3 · PHP 7.4 · Laravel 8 · MySQL 5.7)

Автономная сборка образовательной платформы **SkillUp** для развёртывания под **Open Server Panel 5.4.3**: один сайт обслуживает и JSON REST API, и готовый SPA-интерфейс (`public/index.html` + скомпилированный React-бандл в `public/assets/`), а также промо-лендинги (`public/landing.html`, `public/landing2.html`).

Сборка полностью самодостаточна для работы на Open Server: каталог production-зависимостей `vendor/` и собранный фронтенд уже включены в проект — установка Composer или Node.js для запуска сайта не требуется. Dev-зависимости для тестирования и статического анализа (`phpunit/phpunit`, `pestphp/pest`, `phpstan/phpstan`) описаны в `composer.json` и используются в CI (`.github/workflows/ci.yml`) либо при локальном `composer install`.

---

## Архитектура и технологический стек

- **Серверная среда**: **Open Server 5.4.3**, **PHP 7.4**, **Laravel 8**, **MySQL 5.7** (или MySQL 8.x).
  > **Важно:** **MariaDB не поддерживается** (проверяется при запуске `setup.php`). В настройках Open Server необходимо выбрать именно модуль MySQL 5.7 (или MySQL 8.x) и PHP 7.4.
- **Авторизация и безопасность**:
  - Собственная stateless JWT-аутентификация (`app/Support/JwtTokens.php`, `app/Support/Hs256.php`, middleware `JwtAuthenticate.php`) на алгоритме HS256 (срок жизни токена — 7 дней). Роль пользователя (`STUDENT`, `TEACHER`, `ADMIN`) проверяется по БД при каждом запросе.
  - Централизованная авторизация через Laravel Policies (`app/Policies/`: `CoursePolicy`, `LessonPolicy`, `WebinarPolicy`, `AssignmentPolicy`, зарегистрированы в `AuthServiceProvider`) поверх `CourseAccess` и `Role`.
  - Двухфакторная аутентификация TOTP (`app/Services/Totp.php`, `app/Services/TwoFactorService.php`) с шифрованием секретов через `APP_KEY` и одноразовым `pending`-токеном.
  - Атомарное ограничение частоты запросов (`app/Http/Middleware/AtomicThrottle.php`) для защиты от брутфорса и спама.
  - Защита загружаемых файлов (`app/Services/FileStorage.php`): проверка расширений и двойных расширений, служебных файлов конфигурации сервера (`.htaccess`, `.htpasswd`, `.user.ini`, `php.ini`, `web.config`) и анализ начальных байтов (magic bytes) на PHP-теги (`<?php`, `<?=`, `<? `), ELF (`\x7FELF`), Windows PE (`MZ`), shebang-скрипты (`#!`) и PHAR-заглушки (`__HALT_COMPILER`).
- **Кэширование витрины и опциональная пагинация**:
  - `app/Support/PublicCatalogCache.php` — кэширование публичных маршрутов `/v1/public/courses` (без поискового запроса) и `/v1/public/teachers` на 10 минут без использования `Cache::tags()` (полностью совместимо с `CACHE_DRIVER=database` в Open Server), с автоматическим сбросом при изменении курсов, отзывов или профиля преподавателя.
  - `app/Support/OptionalPagination.php` — опциональная пагинация `?page=&per_page=` на `/v1/courses`, `/v1/me/courses` и `/v1/admin/users`: по умолчанию отдаётся плоский JSON-массив для совместимости с текущим SPA, при передаче `page`/`per_page` — объект `{"data": [...], "meta": {"page", "perPage", "total", "lastPage"}}`.
- **Вебинары, чат и автономный WebRTC-движок**:
  - Сервер реального времени на базе **Workerman** (`app/Services/Chat/WebinarHub.php`, консольная команда `php artisan skillup:ws`, батник `start-chat.cmd`, порт `5002`).
  - Автономный клиентский WebRTC-движок `public/webinar-rtc.js` (с симлинком/подключением `public/js/webinar-rtc.js` в SPA) работает поверх WebSocket-сигналинга `skillup:ws` без зависимости от зарубежных серверов Jitsi: видео и звук ведущего, демонстрация экрана, поднятие руки, выдача слова студенту в эфир, реакция, чат, опросы и локальная запись вебинара в `.webm` с загрузкой на сервер.
  - По умолчанию используются российские STUN-серверы (`stun:stun.sipnet.ru:3478,stun:stun.zadarma.com:3478`), при необходимости подключается собственный TURN (`coturn`).
  - Учёт посещаемости вебинаров с защитой от накрутки и повторного закрытия сессии (`app/Services/AttendanceService.php`).
- **Видеоконвейер (HLS + AES-128 + подписанные ссылки)**:
  - Обработка загруженных видеоуроков (`app/Services/VideoPipeline.php`, фоновое задание `app/Jobs/ProcessVideo.php`): валидация контейнера через `ffprobe`, транскодирование через `ffmpeg` в сегментированный HLS-поток с шифрованием **AES-128** (уникальный ключ и IV на каждое видео в таблице `video_keys`).
  - Раздача плейлистов (`GET /v1/videos/{lesson}/playlist.m3u8`), ключей (`GET /v1/videos/key/{lesson}`) и сегментов защищена проверкой доступа к курсу (`app/Support/CourseAccess.php`) и короткоживущими HMAC-подписанными ссылками (`app/Support/VideoLinks.php`, `app/Services/FileLinks.php`).
  - Автоматическая генерация субтитров `.vtt` через локальный Whisper (`app/Jobs/GenerateSubtitles.php`).
- **PDF-сертификаты и QR-верификация**:
  - Генерация альбомных сертификатов A4 через **Dompdf** со встроенным шрифтом DejaVu Sans (полная поддержка кириллицы) и **Endroid QR Code** (`app/Services/CertificatePdf.php`).
  - QR-код на сертификате формируется из базового публичного адреса (`APP_PUBLIC_URL` → `APP_URL` → `CORS_ORIGIN`) и ведёт на страницу проверки `/verify?code=<КОД>`, которая обращается к публичному эндпоинту `GET /v1/certificates/verify/{code}`.
  - Выдача сертификата в `CertificateController::issue()` защищена уникальным индексом `UNIQUE(user_id, course_id)` и идемпотентна при конкурентных запросах (рендеринг PDF вынесен за пределы транзакционной блокировки БД).
- **Фоновая очередь (`QUEUE_CONNECTION=database`)**:
  - Задания хранятся в таблице `jobs` и выполняются воркером `start-worker.cmd` (`php artisan queue:work --timeout=0`):
    - `ProcessVideo` — нарезка и AES-128 шифрование HLS-видео;
    - `GenerateSubtitles` — распознавание речи в `.vtt` через Whisper;
    - `SendCourseNotification` — рассылка уведомлений студентам курса о новых уроках, заданиях и вебинарах.
- **Фронтенд**:
  - Скомпилированный React SPA-бандл в `public/assets/` (`public/index.html` с адаптацией под широкие экраны 1600–2560 px).
  - Промо-лендинги `public/landing.html` и `public/landing2.html` (интерактивная витрина с живой отправкой заявок в API `/v1/public/applications` и капчей `/v1/public/captcha`).

---

## Состав репозитория

| Путь | Назначение |
|---|---|
| `app/Http/Controllers/Api/` | 23 API-контроллера (`Auth`, `Course`, `Lesson`, `Quiz`, `QuizCatalog`, `Assignment`, `Material`, `Video`, `Webinar`, `Event`, `Forum`, `Lab`, `Dashboard`, `Rating`, `Certificate`, `Analytics`, `Admin`, `AdminPublic`, `Public`, `Review`, `Schedule`, `Notification`, `Storage`) |
| `app/Http/Middleware/` | `JwtAuthenticate`, `RequireRole`, `JsonBodyOnly`, `LimitJsonBody`, `RejectMalformedJson`, `AtomicThrottle`, `UnescapedUnicodeJson` |
| `app/Http/Requests/` | FormRequest-валидаторы запросов (`LoginRequest`, `RegisterRequest`, `UpdateProfileRequest`, `ChangePasswordRequest`, `TwoFactorVerifyRequest`, `WebinarStoreRequest`, `WebinarUpdateRequest`, `AssignmentStoreRequest`, `AssignmentGradeRequest`, `AdminCreateUserRequest`) |
| `app/Http/Resources/` | Форматирование JSON-ответов (`UserPayload`, `CoursePayload`, `WebinarPayload`, `AssignmentPayload`) |
| `app/Policies/` | Политики авторизации (`CoursePolicy`, `LessonPolicy`, `WebinarPolicy`, `AssignmentPolicy`) |
| `app/Models/` | 31 Eloquent-модель на базе `App\Models\Model` (UUIDv7, `DATETIME(3)`, ISO-8601 в UTC с миллисекундами) |
| `app/Services/` | `AttendanceService`, `Audit`, `Captcha`, `CertificatePdf`, `FileLinks`, `FileStorage`, `JitsiTokens`, `LabAnswers`, `Notifications`, `QuizEngine`, `QuizPublic`, `Totp`, `TwoFactorService`, `VideoPipeline`, `Xp`, `Activity`, `Chat/WebinarHub` |
| `app/Support/` | `JwtTokens`, `Hs256`, `Passwords`, `Uuid7`, `Role`, `Camel`, `Text`, `Input`, `Js`, `CourseAccess`, `VideoLinks`, `PublicCatalogCache`, `OptionalPagination` |
| `app/Jobs/` | `ProcessVideo`, `GenerateSubtitles`, `SendCourseNotification` |
| `app/Console/Commands/` | `skillup:ws`, `skillup:create-user`, `skillup:import`, `skillup:import-files`, `skillup:schema-diff`, `skillup:chat-bench` |
| `config/skillup.php` | Конфигурация JWT, rate limits, публичного URL (`public_url`), CORS, WebRTC/STUN/TURN, WebSocket, видео, TTL ссылок и контактов |
| `config/filesystems.php` | Конфигурация дисков (`FILESYSTEM_DRIVER=local`, диск `skillup` → `storage/app/files`) |
| `database/` | 36 миграций (39 таблиц, включая индексы производительности и уникальность сертификатов) и сидеры (`ReferenceSeeder`, `DemoSeeder`, `DatabaseSeeder`) |
| `public/` | `index.php` (вход Laravel), `index.html` (вход SPA), `landing.html` и `landing2.html` (промо-страницы), `webinar-rtc.js` (WebRTC-клиент), `assets/` (сборка React) |
| `routes/api.php` | Все 114 маршрутов приложения (`/v1/*`, `/health`, `/storage/{key}`) |
| `tests/` и `phpunit.xml` | Автотесты проекта: Feature (`ApiSmokeTest`, `AccessAndStorageTest`, `CertificateAndCourseFlowTest`) и Unit (`AttendanceServiceTest`, `FileStorageSecurityTest`, `QuizEngineTest`, `RoleTest`, `WebinarHubTest`) |
| `setup.cmd`, `setup.php` | Автоматическая установка под Open Server 5.4.3 (проверка PHP/расширений/MySQL, генерация `.env`, создание БД, миграции и демо-данные) |
| `start-worker.cmd` | Запуск обработчика очереди (`php artisan queue:work --timeout=0`) |
| `start-chat.cmd` | Запуск сервера чата и WebRTC-сигналинга вебинаров (`php artisan skillup:ws`, порт 5002) |
| `README-OPENSERVER.md` | Подробная памятка по настройке модулей и лимитов в Open Server Panel |

---

## Требования к окружению (Open Server 5.4.3)

1. **Open Server Panel 5.4.3** (или новее) со следующими активными модулями («Настройки → Модули»):
   - **HTTP**: Apache (для PHP 7.4) с включённым `mod_rewrite` и чтением `.htaccess`.
   - **PHP**: **PHP 7.4** (обязательные расширения: `pdo_mysql`, `mbstring`, `gd`, `bcmath`, `fileinfo`, `openssl`, `curl`, `dom`, `xmlwriter`, `tokenizer`, `ctype`, `json`; для запуска тестов в памяти также `pdo_sqlite` / `sqlite3`).
   - **MySQL / MariaDB**: **MySQL 5.7** (или MySQL 8.0). **MariaDB не поддерживается.**
2. **FFmpeg и Whisper (для видеоуроков и автосубтитров)**:
   - `ffmpeg` и `ffprobe` — необходимы для нарезки и AES-128 шифрования загружаемых видеоуроков в HLS. Должны быть доступны в системном `PATH` либо указаны полными путями в `.env` (`FFMPEG_BIN`, `FFPROBE_BIN`).
   - `whisper` (необязательно) — для автоматической генерации субтитров `.vtt` (`WHISPER_BIN`, `WHISPER_MODEL`).
   - Проверить доступность утилит можно через `GET /v1/media/capabilities`. Даже без `ffmpeg` вся остальная платформа (курсы, тесты, задания, сертификаты, вебинары, WebRTC-эфиры) работает в полном объёме.

---

## Пошаговая установка и запуск в Open Server 5.4.3

### Шаг 1. Размещение папки сайта
1. Скопируйте каталог проекта в папку доменов Open Server, например:
   `C:\OSPanel\domains\skillup\` (или используйте текущую папку, добавив домен `skillup` во вкладке «Настройки → Домены» с указанием на корень проекта; корневой `.htaccess` сам перенаправит запросы в `public/`).
2. В «Настройки → Модули» выберите **PHP 7.4** и **MySQL 5.7**, затем запустите (или перезапустите) Open Server.

### Шаг 2. Первичная настройка (`setup.cmd` / `setup.php`)
Откройте консоль Open Server («Меню → Дополнительно → Консоль»), перейдите в папку проекта и запустите установщик (либо просто дважды щёлкните `setup.cmd` в Проводнике):

```bat
cd /d C:\OSPanel\domains\skillup
setup.cmd
```

Доступные флаги `setup.cmd` (`php setup.php`):
- `--yes` — не задавать интерактивных вопросов (использовать значения по умолчанию Open Server: `127.0.0.1:3306`, база `skillup`, пользователь `root`, пустой пароль);
- `--no-demo` — загрузить только базовые справочники (`ReferenceSeeder`) без демо-пользователей и курсов;
- `--host=127.0.0.1 --port=3306 --db=skillup --user=root --password=` — явная передача параметров подключения к MySQL.

**Что делает `setup.php`:**
1. Проверяет версию PHP (7.4) и наличие всех обязательных расширений PHP.
2. Подключается к MySQL, проверяет версию сервера (выдаёт предупреждение, если обнаружена MariaDB) и создаёт базу данных `skillup` в кодировке `utf8mb4_unicode_ci`.
3. Если файла `.env` ещё нет — генерирует его со случайными криптографическими ключами (`APP_KEY`, `JWT_SECRET`, `QUIZ_ID_SECRET`, `JITSI_APP_SECRET`) и прописывает `APP_URL`, `APP_PUBLIC_URL`, `CORS_ORIGIN`, `FILESYSTEM_DRIVER=local`, `QUEUE_CONNECTION=database`, `CACHE_DRIVER=database`, `CACHE_STORE=database`.
4. Создаёт рабочие каталоги в `storage/` и `bootstrap/cache/`.
5. Применяет все миграции (`php artisan migrate --force`) и заполняет базу демо-данными (`DatabaseSeeder`), если таблица `users` пуста.
6. Повторный запуск `setup.cmd` полностью безопасен: существующий `.env` и данные пользователей не перезаписываются.

> **Настройка домена для QR-кодов и CORS:** если ваш сайт в Open Server открывается по адресу `http://skillup`, укажите в `.env`:
> ```dotenv
> APP_URL=http://skillup
> APP_PUBLIC_URL=http://skillup
> CORS_ORIGIN=http://skillup
> ```
> После изменения `.env` выполните `php artisan config:clear`.

### Шаг 3. Запуск фоновых процессов

Для полной функциональности платформы помимо веб-сервера Open Server запускаются два фоновых процесса:

| Процесс | Как запустить |За что отвечает |
|---|---|---|
| **Веб-сервер и БД** | Open Server (Apache + PHP 7.4 + MySQL 5.7) | Отдача SPA, лендингов, REST API `/v1/*` и защищённых файлов `/storage/*` |
| **Воркер очереди** | Двойной клик по `start-worker.cmd` или `php artisan queue:work --timeout=0` | Фоновое транскодирование и AES-128 шифрование видео (`ProcessVideo`), генерация субтитров (`GenerateSubtitles`), рассылка уведомлений по курсам (`SendCourseNotification`) |
| **WebSocket-сервер вебинаров** | Двойной клик по `start-chat.cmd` или `php artisan skillup:ws` | Чат вебинаров в реальном времени, опросы, управление комнатой и WebRTC-сигналинг (порт `5002`) |
| **Планировщик (опционально)** | `php artisan schedule:work` | Очистка временных папок прерванных обработок видео |

> `start-worker.cmd` и `start-chat.cmd` автоматически ищут `php.exe` версии 7.4 в стандартных путях Open Server (`C:\OSPanel\modules\php\PHP_7.4\php.exe`, `C:\OpenServer\...`) либо используют переменную окружения `SKILLUP_PHP`.

### Шаг 4. Вход в систему

Откройте в браузере адрес сайта (например, `http://skillup/` или `http://localhost/`):
- **Приложение (SPA)**: `/`
- **Промо-лендинг 1**: `/landing.html`
- **Промо-лендинг 2**: `/landing2.html`
- **Проверка здоровья API**: `/health` → `{"status":"ok","latencyMs":...}`

**Учётные записи демо-стенда** (общий пароль для всех — `password123`):
- **Администратор**: `admin@skillup.ru`
- **Преподаватель**: `teacher@skillup.ru`
- **Студент**: `student@skillup.ru`

Для создания собственного администратора или преподавателя из консоли используйте команду:
```bash
php artisan skillup:create-user admin2@skillup.ru "Иван Петров" --role=ADMIN
```

---

## Автоматическое тестирование и CI (`tests/`, `phpunit.xml`, `.github/workflows/ci.yml`)

В проект включены конфигурация `phpunit.xml`, настройки статического анализа `phpstan.neon` (уровень 5) и набор автоматических тестов в каталоге `tests/`. Тесты запускаются в изолированном окружении (`APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `CACHE_DRIVER=array`, `QUEUE_CONNECTION=sync`) и не затрагивают рабочую базу MySQL.

### Структура тестов

- **Feature-тесты (`tests/Feature/`, используют `RefreshDatabase`)**:
  - `ApiSmokeTest.php` — базовые проверки API (`GET /health`, публичный каталог преподавателей `/v1/public/teachers`, вход по JWT, создание тестов);
  - `AccessAndStorageTest.php` — проверка прав доступа к защищённым файлам `/storage/*` (`recordings/`, `submissions/`), запрет несанкционированных операций в вебинарах, форуме и админке, идемпотентность `/attendance/leave` и изоляция request-scoped кэшей `CourseAccess` / `WebinarController`;
  - `CertificateAndCourseFlowTest.php` — сквозные сценарии обучения: регистрация, вход и смена пароля/профиля, создание курса/модуля/урока/задания/теста, запись студента, прохождение уроков до 100%, сдача и оценка задания, прохождение теста с начислением XP, выпуск PDF-сертификата с проверкой файла на диске, идемпотентность повторного запроса, публичная проверка `/v1/certificates/verify/{code}` и формирование QR-URL из `config('skillup.public_url')`.
- **Unit-тесты (`tests/Unit/`)**:
  - `AttendanceServiceTest.php` — расчёт времени присутствия, окно вебинара, ограничение `HEARTBEAT_CAP_SEC`, повторный вход и идемпотентность `recordLeave()`;
  - `FileStorageSecurityTest.php` — проверка `FileStorage::rejection()` на поддельные файлы с PHP-тегами, ELF, PE (`MZ`), shebang (`#!`), PHAR (`__HALT_COMPILER`), служебные имена (`.htaccess`, `.user.ini`, `web.config`) и двойные расширения, а также пропуск легитимных PDF/PNG/JPEG/ZIP/SVG/текста;
  - `QuizEngineTest.php` — проверка вопросов (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `OPEN_ANSWER`, `MATCHING`), округление процентов, порог прохождения и санитизация данных в `QuizPublic`;
  - `RoleTest.php` — константы ролей `Role` (`STUDENT`, `TEACHER`, `ADMIN`), middleware `RequireRole` и права `CourseAccess::canManage()`;
  - `WebinarHubTest.php` — проверка токена комнаты и записи на курс при входе в чат, readonly-режим гостя, флуд-лимит, модерация (mute/ban/удаление), WebRTC-сигналинг и передача слова.

### Запуск тестов и CI

Поскольку автономный каталог `vendor/` собран без dev-зависимостей (`--no-dev`), для запуска PHPUnit/Pest локально требуется предварительно установить dev-пакеты через Composer (`composer install`):

```bash
composer install
C:\OSPanel\modules\php\PHP_7.4\php.exe vendor/bin/phpunit
# или через Artisan:
C:\OSPanel\modules\php\PHP_7.4\php.exe artisan test
```

В репозитории также настроен GitHub Actions workflow `.github/workflows/ci.yml` для PHP 7.4, который автоматически выполняет проверку синтаксиса (`php -l`), прогон всех тестов (`vendor/bin/phpunit`) и статический анализ кода (`phpstan` level 5 по `phpstan.neon`).

---

## Обзор API и возможностей

Все маршруты API расположены под префиксом `/v1` (за исключением `GET /health` и раздачи файлов `GET /storage/{key}`). Формат ответов — JSON без экранирования кириллицы (`UnescapedUnicodeJson`), формат ошибок — `{"error": "Сообщение"}`.

| Раздел | Основные маршруты и функции |
|---|---|
| **Аутентификация (`/v1/auth/*`)** | Регистрация, вход по email/паролю, двухфакторная проверка `2fa/verify-login`, настройка и включение TOTP (`2fa/setup`, `2fa/enable`), профиль `me`, смена пароля |
| **Публичная часть (`/v1/public/*`)** | Арифметическая капча с подписанным токеном, контакты центра, каталог курсов и преподавателей, отзывы, подача заявки на обучение (`applications`), обращение в поддержку |
| **Курсы и уроки (`/v1/courses/*`, `/v1/lessons/*`)** | CRUD курсов, модулей и уроков, запись студентов на курс, отметка прогресса прохождения, личные заметки к уроку, форум и расписание |
| **Тесты (`/v1/quizzes/*`)** | Создание и редактирование тестов (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `OPEN_ANSWER`, `MATCHING`), лимит попыток (`QUIZ_MAX_ATTEMPTS`), начисление XP за улучшение результата |
| **Задания и материалы** | Загрузка учебных материалов урока (до 512 МБ), отправка решений студентами (до 128 МБ), проверка и выставление оценок преподавателем |
| **Видео и медиа (`/v1/videos/*`, `/v1/media/capabilities`)** | Загрузка видео (до 2 ГБ), статус обработки (`PROCESSING` → `READY` / `FAILED`), HLS-плейлист, ключ AES-128, загрузка и Whisper-генерация `.vtt` субтитров |
| **Вебинары (`/v1/webinars/*`)** | Расписание и комнаты вебинаров, статус эфира (`live`), учёт времени присутствия (`attendance`, `leave`, отчёт), интерактивные опросы, история чата, загрузка записи эфира (до 4 ГБ) |
| **Сертификаты (`/v1/certificates/*`)** | Выпуск PDF-сертификата по завершении курса (`POST /v1/courses/{id}/certificate`), список сертификатов студента, публичная проверка по коду и QR (`GET /v1/certificates/verify/{code}`) |
| **Кабинет и геймификация** | Дашборд, календарь активностей (`Activity`), начисление опыта (`Xp`), таблица лидеров (`Rating`) с кэшированием, интерактивные практикумы (`Lab`), события с RSVP, уведомления |
| **Администрирование (`/v1/admin/*`)** | Управление пользователями и ролями, сброс 2FA, журнал аудита (`Audit`), обработка заявок на курсы, модерация отзывов и тикетов поддержки |

Полный список маршрутов доступен по команде:
```bash
php artisan route:list
```

---

## Полезные консольные команды

| Команда | Описание |
|---|---|
| `php artisan migrate` | Применить миграции базы данных |
| `php artisan db:seed` | Загрузить демо-данные (работает при `APP_ENV=local`) |
| `php artisan queue:work --timeout=0` | Запустить обработчик фоновой очереди (аналог `start-worker.cmd`) |
| `php artisan skillup:ws` | Запустить Workerman WebSocket-сервер чата и WebRTC (аналог `start-chat.cmd`) |
| `php artisan skillup:create-user <email> "<ФИО>" --role=ADMIN` | Создать пользователя с указанной ролью (`ADMIN`, `TEACHER`, `STUDENT`) |
| `php artisan skillup:import <каталог>` | Импорт данных из JSON-выгрузки со сверкой |
| `php artisan skillup:import-files <каталог>` | Перенос файлов в `storage/app/files` |
| `php artisan skillup:schema-diff` | Сверка схемы таблиц БД |
| `php artisan skillup:chat-bench` | Нагрузочный замер рассылки сообщений в `WebinarHub` |
| `php artisan schedule:work` | Запуск планировщика для очистки временных каталогов видео |
| `php artisan config:clear` | Сброс кэша конфигурации после редактирования `.env` |

---

## Диагностика и решение типовых проблем

| Симптом | Причина и решение |
|---|---|
| **Сайт открывается, но `/health` или `/v1/*` возвращает 404** | В Apache не включён `mod_rewrite` или игнорируется `.htaccess`. Проверьте настройки модуля Apache в Open Server (`AllowOverride All`). |
| **`setup.cmd` сообщает о MariaDB** | В Open Server выбран модуль MariaDB. Переключите модуль БД на **MySQL 5.7** (или MySQL 8.0) в «Настройки → Модули» и перезапустите сервер. |
| **`setup.cmd` сообщает о недостающих расширениях PHP** | Откройте `php.ini` модуля PHP 7.4 в Open Server, раскомментируйте указанные `extension=...` и перезапустите Open Server. |
| **QR-код в сертификате ведёт на `localhost:5173` или неверный домен** | Проверьте `APP_PUBLIC_URL` и `APP_URL` в `.env` (должен быть указан реальный адрес вашего сайта в Open Server, например `http://skillup`), затем выполните `php artisan config:clear`. |
| **Видеоурок остаётся в статусе `PROCESSING`** | Убедитесь, что запущено окно `start-worker.cmd` и установлен `ffmpeg` (проверьте `GET /v1/media/capabilities` и лог `storage/logs/laravel.log`). |
| **На странице вебинара чат пишет «Нет соединения»** | Запустите `start-chat.cmd` (`php artisan skillup:ws`) и разрешите PHP доступ к сети на порту `5002` в брандмауэре Windows. |
| **Не приходят уведомления о новых вебинарах и заданиях** | Уведомления рассылаются через очередь (`SendCourseNotification`) — запустите `start-worker.cmd`. |
