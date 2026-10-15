<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    // SkillUp: как cors({origin: CORS_ORIGIN, credentials: true}) в Node — один origin фронтенда.
    'paths' => ['v1/*', 'storage/*', 'health'],

    // Как значение по умолчанию пакета cors в Node.
    'allowed_methods' => ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],

    'allowed_origins' => [env('CORS_ORIGIN', 'http://localhost:5173')],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    // Пакет cors в Node не отправлял Access-Control-Max-Age.
    'max_age' => null,

    'supports_credentials' => true,

];
