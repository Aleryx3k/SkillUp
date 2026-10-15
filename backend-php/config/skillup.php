<?php

/*
 * Настройки SkillUp. Значения по умолчанию совпадают с Node-бэкендом (backend/src),
 * см. docs/inventory/routes-webinars-video.md, раздел 5.
 */
return [

    'jwt' => [
        // HS256 требует ключ не короче 32 байт (проверяет firebase/php-jwt).
        'secret' => env('JWT_SECRET', ''),
        // Срок жизни обычного токена: 7 дней, как `expiresIn: "7d"` в Node.
        'ttl' => (int) env('JWT_TTL_SECONDS', 7 * 24 * 3600),
        // Промежуточный токен между паролем и кодом 2FA: 10 минут.
        'pending_ttl' => 600,
    ],

    // Единственный разрешённый origin для CORS (как CORS_ORIGIN в Node).
    'cors_origin' => env('CORS_ORIGIN', 'http://localhost:5173'),

    // Значения секрета, с которыми приложение не запускается в production.
    'insecure_secrets' => ['', 'change_me_in_production', 'changeme', 'secret'],

];
