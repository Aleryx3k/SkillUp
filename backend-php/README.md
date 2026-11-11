# SkillUp API на PHP 7.4 / Laravel 8 + MySQL

Бэкенд SkillUp на Laravel 8 + MySQL 5.7/8.x (порт с PHP 8.4/Laravel 13 под Open Server 5.4.3). Проект переноса и принятые решения: [../docs/PHP_DESIGN.md](../docs/PHP_DESIGN.md). Спецификация маршрутов прежнего бэкенда: [../docs/inventory/](../docs/inventory/). Сборка готовой папки для Open Server описана в [../tools/openserver/README-OPENSERVER.md](../tools/openserver/README-OPENSERVER.md).

## Требования

- PHP 7.4 с расширениями `pdo_mysql`, `mbstring`, `gd`, `bcmath`, `fileinfo`, `openssl`, `curl`, `dom`, `xmlwriter`, `tokenizer`, `ctype`, `json`
- Composer 2
- MySQL 5.7 или 8.x, базы `skillup` и `skillup74_test` (utf8mb4, часовой пояс UTC)

## Запуск в разработке

```bash
composer install
cp .env.example .env
php artisan key:generate
```

В `.env` задайте `JWT_SECRET` — случайную строку не короче 32 символов:

```bash
php -r "echo bin2hex(random_bytes(32));"
```

Затем:

```bash
php artisan migrate
php artisan serve --port=8000
```

Демо-данные (только разработка; пароль всех демо-пользователей `password123`, вне окружений local, development, dev, testing сидеры с паролями не запускаются):

```bash
php artisan db:seed
```

Обработку видео ведёт воркер очереди (без него загрузка остаётся в PROCESSING):

```bash
php artisan queue:work --timeout=0
```

Нужны `ffmpeg` и `ffprobe` в PATH (или `FFMPEG_BIN`, `FFPROBE_BIN`); для автосубтитров — `whisper`. Для видео до 2 ГБ `upload_max_filesize` и `post_max_size` в php.ini — от 2G, `client_max_body_size` у nginx — `2g`.

Проверка: `GET http://localhost:8000/health` отвечает `{"status":"ok","latencyMs":…}`.

Чат и автономный видеовебинар (встроенный WebRTC через `frontend/public/webinar-rtc.js` + российские STUN по умолчанию из `WEBRTC_STUN_URLS`, без зависимости от зарубежных серверов Jitsi) — отдельный процесс (Workerman), его запускают рядом с API:

```bash
php artisan skillup:ws        # ws://127.0.0.1:5002/ws (WS_HOST, WS_PORT; TLS — WS_SSL_CERT/WS_SSL_KEY)
```

В разработке фронтенд направляется на него переменной `WS_PROXY=http://localhost:5002` (vite проксирует `/ws`), либо подключается напрямую на порт `5002` в собранном пакете Open Server (`VITE_WS_PORT=5002`). Процесс держит состояние комнат в памяти, поэтому запускается в одном экземпляре (несколько — после Redis-fan-out, этап 4); следите за ним через systemd/supervisor (перезапуск при падении). Для работы за строгим мобильным NAT можно задать TURN-сервер (`WEBRTC_TURN_URL`, `WEBRTC_TURN_USER`, `WEBRTC_TURN_CREDENTIAL`).

## Перенос данных из PostgreSQL

```bash
# 1. Выгрузка из Postgres (только чтение; каталог должен быть новым). Скрипт Node остался в истории git:
#    git show 12533e3:backend/scripts/export-data.ts > export-data.ts (запускается в папке старого бэкенда с его .env)
npx tsx scripts/export-data.ts C:\path\to\skillup-export\YYYY-MM-DD

# 2. Схема и загрузка (в папке backend-php)
php artisan migrate
php artisan skillup:schema-diff
php artisan skillup:import C:\path\to\skillup-export\YYYY-MM-DD
```

Импорт загружает всё в одной транзакции и сверяет каждую строку с источником; при любой ошибке база не меняется. На непустую базу он без `--fresh` не пишет.

**Важно:**
- в выгрузке хэши паролей, секреты 2FA и ключи видео в открытом виде — не передавайте её и удалите после приёмки;
- секреты в MySQL зашифрованы ключом `APP_KEY`: сохраните его. Без него пользователи с 2FA не войдут и видео не расшифруется. Не запускайте `php artisan key:generate` на базе с данными; смена ключа — только через `APP_PREVIOUS_KEYS`.

## Тесты

```bash
vendor/bin/pest
```

Тесты идут только на базе с суффиксом `_test` на локальном хосте (`skillup_test`) и пересоздают её таблицы. На любой другой базе набор откажется запускаться.

## Что уже перенесено

| Блок | Состояние |
|---|---|
| 2.0 Каркас: JWT, роли, формат ошибок `{error}`, CORS, лимит тела, `/health` | готов |
| 2.1 Схема MySQL (28 таблиц), модели, сверка схем, перенос данных | готов |
| 2.2 Вход, регистрация, 2FA, профиль, админка (13 маршрутов), матрица прав, контрактный набор `../contract` | готов |
| 2.3 Курсы, модули, уроки, запись, прогресс, форум, расписание (14 маршрутов) | готов |
| 2.4 Тесты: создание, сдача и автопроверка, каталог, попытки, прохождение (5 маршрутов) | готов |
| 2.5 Задания, сдачи, оценка, материалы, загрузка файлов, раздача `/storage` (11 маршрутов), S3-драйвер | готов |
| 2.6 Сертификаты (PDF с кириллицей и QR) и аналитика преподавателя (5 маршрутов) | готов |
| 2.7 Кабинет, заметки, настройки, события, практика, уведомления, рейтинг (19 маршрутов) | готов |
| 2.8 Вебинары, HTTP-часть: создание, эфир, токен Jitsi, посещаемость, отчёт, опрос, история чата, запись (14 маршрутов) | готов |
| 2.8 WebSocket-чат вебинаров (`php artisan skillup:ws`, Workerman) | готов |
| 2.9 Видео: загрузка, HLS-шифрование, ключ, субтитры (7 маршрутов), очередь | готов |
| 2.10 Сидеры демо-данных (`php artisan db:seed`, только разработка) | готов |
| 2.11 | в работе, см. `../docs/TODO.md` |

## Файлы (блок 2.5)

- Корень файлов: `STORAGE_ROOT` (по умолчанию `storage/app/files`), ключи те же, что у Node: `materials/…`, `submissions/…`, `certificates/…`. Перенос из каталога storage прежнего бэкенда: `php artisan skillup:import-files <каталог>` (переносит только файлы, на которые ссылается база, без ключей HLS и файлов с запрещёнными расширениями; адрес ключа в плейлистах HLS становится относительным); ссылки в базе (`/storage/<ключ>`) остаются прежними.
- `STORAGE_DRIVER=s3` и `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_FORCE_PATH_STYLE`: файлы в S3-совместимом хранилище (приватный бакет), раздача — редиректом на ссылку на 5 минут после проверки прав. Не проверялось на живом S3/MinIO.
- Ссылки на файлы в ответах API подписаны (`FILE_LINK_TTL`, по умолчанию 3 часа).
- PHP для загрузок: `upload_max_filesize` и `post_max_size` не меньше 520M, достаточный `memory_limit`, `display_errors=Off`; у nginx `client_max_body_size` не меньше 520m.
