# SkillUp — платформа онлайн-обучения

Веб-портал образовательного центра «SkillUp»: курсы и уроки, интерактивные тесты,
домашние задания с проверкой, вебинары (WebRTC) с чатом, сертификаты с проверкой,
аналитика, 2FA и защищённое видеовещание (HLS/DRM).

## Стек
- **Backend:** Node.js + Express + TypeScript + Prisma
- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS
- **БД:** PostgreSQL 16
- **Хранилище:** локально (`storage/`) или S3-совместимое (MinIO / AWS S3)

## Быстрый старт (Docker)
```bash
docker compose up --build
```
Поднимаются: Postgres, Redis, MinIO (+ автобакет), backend (сборка + миграции + сид),
frontend (nginx со сборкой SPA и проксированием API/WS).

- Портал: http://localhost:5173
- API: http://localhost:5000
- MinIO Console: http://localhost:9001 (minio_admin / minio_password)

## Локальный запуск (без Docker)
Требуется запущенный PostgreSQL. Создайте БД и роль согласно `backend/.env`.

```bash
# Backend
cd backend
cp .env.example .env
npm install
npx prisma db push
npm run seed
npm run dev        # http://localhost:5000

# Frontend (второй терминал)
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## Тесты

### Backend — интеграционные (API + WebSocket)
```bash
cd backend
npm test              # 8 набора: auth, курсы, тесты, вебинары, WS-хаб, события, рейтинг,
                      # кабинет, администрирование — 81 теста
npm run test:stress   # стресс-тест: HTTP-нагрузка + WS-комната
npx tsc --noEmit
```

### Frontend — юнит (React-компоненты)
```bash
cd frontend
npm test
```

## Опциональные инструменты обработки видео
Есть `ffmpeg` в PATH — включается HLS-транскодинг с шифрованием AES-128;
есть `whisper` — генерируются автосубтитры. Без них проект работает, видео хранится
и воспроизводится в исходном формате. Проверка: `GET /v1/media/capabilities`.

## Важно: доступ к защищённым данным
Все файлы в `storage/` (видео, ключи HLS `enc.key`/`enc.keyinfo`, субтитры, материалы,
записи вебинаров, сертификаты) раздаются от сервера **только авторизованным**
пользователям. Ключ шифрования HLS выдаётся строго владельцу урока,
передача токена в HLS-клиенте настроена в `VideoPlayer.tsx`.

## Структура
```
backend/   Express + Prisma (API и сервисы: storage, videoPipeline, notifications,
           quizEngine, events, lab, rating, dashboard, admin, audit)
frontend/  React SPA (страницы, компоненты: плеер, чат, менеджер видео)
schema.sql Эталонная SQL-схема (для документации)
docker-compose.yml / Dockerfile.* / nginx.conf
```