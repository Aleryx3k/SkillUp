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

## Тесты

```bash
vendor/bin/pest
```

Тесты идут только на базе с суффиксом `_test` на локальном хосте (`skillup_test`) и пересоздают её таблицы. На любой другой базе набор откажется запускаться.

## Что уже перенесено

| Блок | Состояние |
|---|---|
| 2.0 Каркас: JWT, роли, формат ошибок `{error}`, CORS, лимит тела, `/health` | готов |
| 2.1–2.11 | в работе, см. `../docs/TODO.md` |
