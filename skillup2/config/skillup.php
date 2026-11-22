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

    // Ограничение попыток в минуту (R11). Поднимать только для служебных прогонов (контрактный набор).
    'rate_limits' => [
        'login_per_email' => (int) env('RATE_LIMIT_LOGIN_PER_EMAIL', 5),
        'login_per_ip' => (int) env('RATE_LIMIT_LOGIN_PER_IP', 30),
        'two_factor' => (int) env('RATE_LIMIT_TWO_FACTOR', 5),
        'register_per_ip' => (int) env('RATE_LIMIT_REGISTER_PER_IP', 10),
        'quiz_submit' => (int) env('RATE_LIMIT_QUIZ_SUBMIT', 20),
        'lab' => (int) env('RATE_LIMIT_LAB', 60),
        'video_upload' => (int) env('RATE_LIMIT_VIDEO_UPLOAD', 10),
        'video_playlist' => (int) env('RATE_LIMIT_VIDEO_PLAYLIST', 120),
        'video_key' => (int) env('RATE_LIMIT_VIDEO_KEY', 120),
        'verify_per_ip' => (int) env('RATE_LIMIT_VERIFY_PER_IP', 30),
        'public_read_per_ip' => (int) env('RATE_LIMIT_PUBLIC_READ_PER_IP', 120),
        'public_form_per_ip' => (int) env('RATE_LIMIT_PUBLIC_FORM_PER_IP', 5),
        'support_message_per_ip' => (int) env('RATE_LIMIT_SUPPORT_MESSAGE_PER_IP', 20),
    ],

    // Публичная часть (ТЗ FR-29…FR-34). Капча включена всегда, кроме явного CAPTCHA_ENABLED=false (разработка, тесты).
    'captcha' => ['enabled' => filter_var(env('CAPTCHA_ENABLED', true), FILTER_VALIDATE_BOOLEAN)],

    // Контакты на странице «Контакты»: значения-заглушки заменяются в .env данными центра.
    'contacts' => [
        'name' => env('CONTACT_NAME') ?: 'Образовательный центр «SkillUp»',
        'email' => env('CONTACT_EMAIL') ?: 'info@skillup.ru',
        'phone' => env('CONTACT_PHONE') ?: '+7 (000) 000-00-00',
        'address' => env('CONTACT_ADDRESS') ?: 'Адрес уточняется',
        'hours' => env('CONTACT_HOURS') ?: 'Пн–Пт, 10:00–19:00 (МСК)',
    ],

    // Новый секрет 2FA ждёт подтверждения кодом столько секунд; действующая 2FA до этого не меняется (R2).
    'pending_totp_ttl' => 600,

    // Часовой пояс для «человеческих» значений: время в журнале (ЧЧ:ММ) и календарный день активности.
    // В Node это был пояс процесса; здесь он задан явно.
    'display_timezone' => env('DISPLAY_TIMEZONE', 'Europe/Moscow'),

    // Ключ непрозрачных id пар сопоставления; без него используется JWT_SECRET.
    'quiz_id_secret' => env('QUIZ_ID_SECRET', ''),

    // Jitsi: токены комнат вебинаров подписываются общим секретом с сервером Jitsi.
    'jitsi' => [
        'app_id' => env('JITSI_APP_ID') ?: 'skillup_edu',
        'app_secret' => env('JITSI_APP_SECRET') ?: 'jitsi_secret_key',
        'domain' => env('JITSI_DOMAIN') ?: 'meet.ffmuc.net',
        // Токены комнат (JWT) нужны только своему Jitsi с проверкой токенов. Публичные инстансы
        // (meet.ffmuc.net, meet.jit.si) пускают без токена: тогда API отдаёт пустую строку, фронтенд
        // не передаёт jwt, а ведущим становится первый вошедший в комнату.
        'token' => filter_var(env('JITSI_TOKEN', false), FILTER_VALIDATE_BOOLEAN),
    ],

    // WebSocket-чат и WebRTC-сигналинг вебинаров (php artisan skillup:ws): по умолчанию слушает локальный адрес/порт 5002.
    'ws' => [
        'host' => env('WS_HOST') ?: '127.0.0.1',
        'port' => (int) (env('WS_PORT') ?: 5002),
        'ssl_cert' => env('WS_SSL_CERT') ?: null,
        'ssl_key' => env('WS_SSL_KEY') ?: null,
    ],

    // Встроенный WebRTC-эфир (Вариант 1, работает в РФ поверх skillup:ws без зарубежных сервисов).
    'webrtc' => [
        'stun_urls' => array_values(array_filter(array_map('trim', explode(',', (string) env('WEBRTC_STUN_URLS', 'stun:stun.sipnet.ru:3478,stun:stun.zadarma.com:3478'))))),
        'turn_url' => env('WEBRTC_TURN_URL') ?: null,
        'turn_user' => env('WEBRTC_TURN_USER') ?: null,
        'turn_credential' => env('WEBRTC_TURN_CREDENTIAL') ?: null,
    ],

    // Попыток сдачи одного теста на студента (решение владельца); 0 — без ограничения.
    'quiz_max_attempts' => (int) env('QUIZ_MAX_ATTEMPTS', 3),

    // Защита видео: подписанные ссылки на сегменты (на длину урока с запасом) и на ключ (коротко: плеер берёт его сразу после плейлиста).
    'video_segment_ttl' => (int) env('VIDEO_SEGMENT_TTL', 7200),
    'video_key_ttl' => (int) env('VIDEO_KEY_TTL', 300),

    // Видео и субтитры: команды ffmpeg/ffprobe/whisper (строка или массив «команда + аргументы»), модель Whisper,
    // публичный адрес API для ключа HLS (пусто — относительный путь /v1/videos/key/<урок>: плеер добавит токен только
    // к запросам на тот же сервер, что и плейлист).
    'media' => [
        'ffmpeg' => env('FFMPEG_BIN') ?: 'ffmpeg',
        'ffprobe' => env('FFPROBE_BIN') ?: 'ffprobe',
        'whisper' => env('WHISPER_BIN') ?: 'whisper',
        'whisper_model' => env('WHISPER_MODEL') ?: 'medium',
        'api_public_url' => env('API_PUBLIC_URL') ?: null,
    ],

    // Кэш таблицы лидеров, секунд (0 — без кэша): расчёт охватывает всех студентов.
    'rating_cache_ttl' => (int) env('RATING_CACHE_TTL', 30),

    // Срок действия подписанной ссылки на файл, секунд (FileLinks): страницы с материалами не обновляют ссылки сами,
    // поэтому срок — 3 часа.
    'file_link_ttl' => (int) env('FILE_LINK_TTL', 10800),

    // Публичный URL приложения для ссылок в QR-кодах сертификатов (с откатом к APP_URL и CORS_ORIGIN).
    'public_url' => env('APP_PUBLIC_URL') ?: env('APP_URL') ?: env('CORS_ORIGIN', 'http://localhost:5173'),

    // Единственный разрешённый origin для CORS (как CORS_ORIGIN в Node).
    'cors_origin' => env('CORS_ORIGIN', 'http://localhost:5173'),

    // Значения секрета, с которыми приложение не запускается в production.
    'insecure_secrets' => ['', 'change_me_in_production', 'changeme', 'secret'],

    // Секрет Jitsi по умолчанию (учебный): в production с ним приложение не запускается.
    'insecure_jitsi_secrets' => ['', 'jitsi_secret_key', 'change_me_in_production', 'changeme', 'secret'],

];
