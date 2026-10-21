# SkillUp — платформа онлайн-обучения

Веб-портал образовательного центра «SkillUp»: курсы и уроки, интерактивные тесты с автопроверкой,
домашние задания, вебинары (Jitsi) с чатом, сертификаты с проверкой, аналитика, 2FA и
защищённое видео (HLS, AES-128).

## Стек
- **Backend:** PHP 8.4 + Laravel 13 (API `/v1`, чат вебинаров на Workerman, очередь для видео), каталог `backend-php/`
- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS, каталог `frontend/`
- **БД:** MySQL 8.4
- **Хранилище файлов:** локальный том или S3-совместимое (MinIO, AWS S3; бакет приватный)

## Быстрый старт (Docker)
```bash
cp .env.example .env     # затем заполните секреты (подсказки внутри файла)
docker compose up -d --build
```
Поднимаются: MySQL, миграции (разовая задача), php-fpm, воркер очереди (видео, рассылки), WebSocket-чат,
планировщик, frontend (nginx: сборка SPA, проксирование `/v1`, `/storage`, `/ws`).

- Портал: http://localhost:5173
- Демо-данные (только для разработки, пароль всех демо-пользователей `password123`):
  `docker compose run --rm -e APP_ENV=local migrate php artisan db:seed`
- Хранилище S3 вместо тома: `docker compose --profile s3 up -d` и `STORAGE_DRIVER=s3` с переменными `S3_*` в `.env`.

Перенос данных из прежней версии (PostgreSQL) — командой `php artisan skillup:import <каталог выгрузки>`,
подробности в [backend-php/README.md](backend-php/README.md).

## Локальный запуск (без Docker)
Нужны PHP 8.4 (расширения pdo_mysql, intl, gd, mbstring), Composer 2, MySQL 8.4, ffmpeg (по желанию), Node 20.

```bash
# Backend
cd backend-php
composer install
cp .env.example .env && php artisan key:generate   # задайте JWT_SECRET, DB_*
php artisan migrate
php artisan db:seed                  # демо-данные, только для разработки
php artisan serve --port=8000        # API
php artisan queue:work --timeout=0   # второй терминал: обработка видео, рассылки
php artisan skillup:ws               # третий терминал: чат вебинаров, порт 5002

# Frontend (отдельный терминал)
cd frontend
npm install
API_PROXY=http://localhost:8000 WS_PROXY=http://localhost:5002 npm run dev   # http://localhost:5173
```

## Тесты
```bash
cd backend-php && vendor/bin/pest     # интеграционные тесты API, чата, видео (на базе *_test)
cd frontend && npm test               # юнит-тесты React-компонентов
cd frontend && npx tsc --noEmit
```
Тесты работают только на базах с именем `*_test`; ffmpeg нужен тестам видео (без него они пропускаются).

## Видео и субтитры
`ffmpeg` и `ffprobe` в PATH (в Docker-образе есть) — HLS-транскодинг с шифрованием AES-128 в очереди;
`whisper` — автосубтитры (в образ не входит; без него субтитры загружаются файлом VTT).
Проверка возможностей: `GET /v1/media/capabilities`.

Установка вне Docker:
- ffmpeg (с ffprobe): Windows — `winget install Gyan.FFmpeg`, Debian/Ubuntu — `apt install ffmpeg`; затем `ffmpeg -version` и `ffprobe -version` должны работать из PATH (или задайте `FFMPEG_BIN`, `FFPROBE_BIN`).
- whisper (автосубтитры): `pip install -U openai-whisper` (нужны Python 3.9+ и ffmpeg; первый запуск скачивает модель, `WHISPER_MODEL` по умолчанию `medium`, нужна память под неё). Команда `whisper --help` должна работать из PATH или задайте `WHISPER_BIN`. Первый вызов может занимать десятки секунд (импорт библиотек): проверка возможностей ждёт до 90 секунд.
- Без whisper субтитры загружаются файлом WebVTT (UTF-8, первая строка `WEBVTT`).

Защита видео: плеер получает плейлист от приложения (`/v1/videos/<урок>/playlist.m3u8`), сегменты в нём — подписанные ссылки на `VIDEO_SEGMENT_TTL` секунд (по умолчанию 2 часа, чтобы урок досматривался), ключ шифрования — подписанная ссылка на `VIDEO_KEY_TTL` секунд (5 минут), привязанная к пользователю и проверяющая запись на курс заново. Поверх видео выводится водяной знак с именем и почтой зрителя. Это сдерживает пересылку, но не запись экрана.

## Задержка и доступность
- Задержка ≤ 1 с обеспечивается **только для живого эфира**: видео и звук идут через Jitsi (WebRTC), чат вебинара — через WebSocket. Записи вебинаров и уроки (HLS, сегменты по 4 секунды) задержки реального времени не дают и в это требование не входят.
- API отвечает быстро за счёт индексов и агрегатов в SQL; `GET /health` показывает задержку базы (`latencyMs`) и годится для проверки доступности.
- Доступность 99,9%: код её не гарантирует, это свойство развёртывания. В Compose все сервисы перезапускаются сами (`restart: unless-stopped`), у фронтенда проверка идёт через `GET /health` (nginx → php-fpm → база), у чата — по порту 5002, у копий — по свежести файла; состояние видно в `docker compose ps`. Реакции на сбой извне нет: нужен внешний мониторинг, который опрашивает `/health` и шлёт оповещение. Чат и очередь в одном экземпляре, поэтому при их перезапуске зал на секунды отключается (чат переподключается сам).

### Резервные копии
- Сервис `backup` делает дамп MySQL при старте и затем раз в `BACKUP_INTERVAL_HOURS` (24) часов, хранит `BACKUP_KEEP_DAYS` (14) дней в томе `backups`. Если копии нет дольше двух интервалов, контейнер получает статус unhealthy.
- Это копия **на том же сервере**: при отказе диска пропадёт вместе с базой. Том нужно регулярно выгружать наружу, например: `docker run --rm -v skillup_backups:/b -v "$PWD":/out alpine tar czf /out/backups.tgz -C /b .` (имя тома зависит от имени проекта Compose).
- Том `files` (видео, материалы, записи) копируется отдельно: `docker run --rm -v skillup_files:/f -v "$PWD":/out alpine tar czf /out/files.tgz -C /f .`; при `STORAGE_DRIVER=s3` его заменяет резервирование бакета.
- Восстановление: `docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" skillup' < skillup-<дата>.sql` (на пустую или очищенную базу; потом `docker compose restart php ws queue`).
- Автоматической проверки восстановления нет: проверьте его вручную на тестовом стенде до того, как копии понадобятся.

## Безопасность
- Файлы (видео, материалы, записи, сдачи) отдаёт только приложение: по подписанной ссылке или по токену с проверкой записи на курс.
  Ключ HLS получает записанный студент, владелец курса и администратор.
- Production не запускается с учебными секретами, `APP_DEBUG`, слабым `JWT_SECRET`/`JITSI_APP_SECRET` или кэшем `array`/`file`.
- Демо-сидеры с известным паролем запускаются только при `APP_ENV` local, development, dev или testing.

## Структура
```
backend-php/  Laravel: API, модели, сервисы, очередь, чат (Workerman), сидеры, тесты
frontend/     React SPA (страницы, компоненты: плеер, чат, менеджер видео)
docs/         проектная документация: PHP_DESIGN.md, TODO.md, inventory/ (спецификация маршрутов)
docker/       настройки PHP для образа
docker-compose.yml / Dockerfile.backend / Dockerfile.frontend / nginx.conf
```
