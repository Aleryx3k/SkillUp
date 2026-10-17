# SkillUp API на Laravel 13 + MySQL

Перенос Node-бэкенда (`../backend`) на PHP. Проект переноса и принятые решения: [../docs/PHP_DESIGN.md](../docs/PHP_DESIGN.md). Спецификация маршрутов Node: [../docs/inventory/](../docs/inventory/). Пока идёт перенос, сайт работает на Node; переключение — только после согласования.

## Требования

- PHP 8.4 с расширениями `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `zip`, `intl`, `sodium`
- Composer 2
- MySQL 8.4, базы `skillup` и `skillup_test` (utf8mb4, часовой пояс UTC)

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

Проверка: `GET http://localhost:8000/health` отвечает `{"status":"ok","latencyMs":…}`.

## Перенос данных из PostgreSQL

```bash
# 1. Выгрузка (в папке backend, только чтение Postgres; каталог должен быть новым)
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
| 2.5–2.11 | в работе, см. `../docs/TODO.md` |
