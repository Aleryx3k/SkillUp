<?php

/**
 * SkillUp: первичная настройка под Open Server (PHP 7.4, MySQL 5.7). Запускается через setup.cmd.
 *
 * Что делает: проверяет PHP и расширения, создаёт .env (ключи генерируются), создаёт базу, применяет миграции
 * и загружает демо-данные. Повторный запуск безопасен: существующий .env и данные не перезаписываются.
 *
 *   setup.cmd [--host=127.0.0.1] [--port=3306] [--db=skillup] [--user=root] [--password=] [--yes] [--no-demo]
 */

$root = __DIR__;
chdir($root);

$opts = [];
foreach (array_slice($argv, 1) as $a) {
    if ($a === '--help' || $a === '-h') {
        echo "setup.cmd [--host=127.0.0.1] [--port=3306] [--db=skillup] [--user=root] [--password=] [--yes] [--no-demo]\n";
        echo "  --yes      не задавать вопросов (значения по умолчанию или из параметров)\n";
        echo "  --no-demo  не загружать демо-данные (останутся только справочники)\n";
        exit(0);
    }
    if (preg_match('/^--([a-z-]+)(?:=(.*))?$/', $a, $m)) {
        $opts[$m[1]] = $m[2] ?? '1';
    }
}
$yes = isset($opts['yes']);

function say(string $s = ''): void
{
    echo $s."\n";
}

function fail(string $s): void
{
    fwrite(STDERR, "\nОШИБКА: {$s}\n");
    exit(1);
}

function ask(string $label, string $default, array $opts, string $key, bool $yes): string
{
    if (isset($opts[$key])) {
        return (string) $opts[$key];
    }
    if ($yes) {
        return $default;
    }
    echo "{$label} [{$default}]: ";
    $line = fgets(STDIN);

    return $line === false || trim($line) === '' ? $default : trim($line);
}

say('== SkillUp: настройка под Open Server');

// ---------------------------------------------------------------- PHP
if (PHP_VERSION_ID < 70400) {
    fail('Нужен PHP 7.4 или новее, найден '.PHP_VERSION.'. В Open Server выберите модуль PHP 7.4 (Настройки - Модули).');
}
if (PHP_VERSION_ID >= 80100) {
    say('Предупреждение: проект собран и проверен на PHP 7.4, найден '.PHP_VERSION.'. Рекомендуется PHP 7.4.');
}
$need = ['pdo_mysql', 'mbstring', 'gd', 'bcmath', 'fileinfo', 'openssl', 'curl', 'dom', 'xmlwriter', 'tokenizer', 'ctype', 'json'];
$missing = array_values(array_filter($need, function ($e) {
    return ! extension_loaded($e);
}));
if ($missing) {
    fail('Не включены расширения PHP: '.implode(', ', $missing).".\n"
        .'Откройте php.ini выбранного модуля PHP (Open Server: меню - Настройки - Модули, либо кнопка «Конфигурация»), '
        ."включите строки extension=... и перезапустите Open Server.\nphp.ini: ".(php_ini_loaded_file() ?: 'не найден'));
}
say('PHP '.PHP_VERSION.', расширения в порядке.');
foreach (['upload_max_filesize' => 100, 'post_max_size' => 100] as $k => $mb) {
    if ((int) ini_get($k) < $mb) {
        say("Подсказка: {$k}=".ini_get($k)." в php.ini; для загрузки видео нужно не менее {$mb}M (см. README-OPENSERVER.md).");
    }
}

// ---------------------------------------------------------------- параметры БД
say();
say('MySQL: параметры подключения (Enter - значение по умолчанию Open Server).');
$dbHost = ask('Адрес', '127.0.0.1', $opts, 'host', $yes);
$dbPort = ask('Порт', '3306', $opts, 'port', $yes);
$dbName = ask('Имя базы', 'skillup', $opts, 'db', $yes);
$dbUser = ask('Пользователь', 'root', $opts, 'user', $yes);
$dbPass = ask('Пароль', '', $opts, 'password', $yes);
if (! preg_match('/^[A-Za-z0-9_]{1,64}$/', $dbName)) {
    fail('Имя базы: только латинские буквы, цифры и «_».');
}

$envFile = $root.'/.env';
$setEnvValue = function (string $content, string $key, string $value): string {
    $line = "{$key}={$value}";
    if (preg_match('/^'.preg_quote($key, '/').'=/m', $content) === 1) {
        return (string) preg_replace('/^'.preg_quote($key, '/').'=.*$/m', str_replace('$', '\\$', $line), $content, 1);
    }

    return rtrim($content, "\r\n")."\r\n".$line."\r\n";
};

if (is_file($envFile)) {
    say('.env уже есть: проверяем параметры базы и секреты.');
    $rawEnv = (string) file_get_contents($envFile);
    $cur = [];
    foreach (preg_split('/\r?\n/', $rawEnv) ?: [] as $line) {
        if (preg_match('/^([A-Z0-9_]+)=(.*)$/', $line, $m)) {
            $cur[$m[1]] = trim($m[2], "\"' \r");
        }
    }

    $envChanged = false;
    if (($cur['DB_CONNECTION'] ?? 'mysql') === 'sqlite' && ! is_file((string) ($cur['DB_DATABASE'] ?? ''))) {
        $q = function (string $v): string {
            return '"'.addcslashes($v, "\"\\").'"';
        };
        $rawEnv = $setEnvValue($rawEnv, 'DB_CONNECTION', 'mysql');
        $rawEnv = $setEnvValue($rawEnv, 'DB_HOST', $dbHost);
        $rawEnv = $setEnvValue($rawEnv, 'DB_PORT', $dbPort);
        $rawEnv = $setEnvValue($rawEnv, 'DB_DATABASE', $dbName);
        $rawEnv = $setEnvValue($rawEnv, 'DB_USERNAME', $q($dbUser));
        $rawEnv = $setEnvValue($rawEnv, 'DB_PASSWORD', $q($dbPass));
        $envChanged = true;
        say('Обнаружен несуществующий путь SQLite: .env переключён на MySQL.');
    } else {
        $dbHost = $cur['DB_HOST'] ?? $dbHost;
        $dbPort = $cur['DB_PORT'] ?? $dbPort;
        $dbName = $cur['DB_DATABASE'] ?? $dbName;
        $dbUser = $cur['DB_USERNAME'] ?? $dbUser;
        $dbPass = $cur['DB_PASSWORD'] ?? $dbPass;
    }

    if (strlen((string) ($cur['APP_KEY'] ?? '')) < 20) {
        $rawEnv = $setEnvValue($rawEnv, 'APP_KEY', 'base64:'.base64_encode(random_bytes(32)));
        $envChanged = true;
    }
    if (strlen((string) ($cur['JWT_SECRET'] ?? '')) < 32) {
        $rawEnv = $setEnvValue($rawEnv, 'JWT_SECRET', bin2hex(random_bytes(32)));
        $envChanged = true;
    }
    if (strlen((string) ($cur['QUIZ_ID_SECRET'] ?? '')) < 32) {
        $rawEnv = $setEnvValue($rawEnv, 'QUIZ_ID_SECRET', bin2hex(random_bytes(32)));
        $envChanged = true;
    }
    if (strlen((string) ($cur['JITSI_APP_SECRET'] ?? '')) < 16) {
        $rawEnv = $setEnvValue($rawEnv, 'JITSI_APP_SECRET', bin2hex(random_bytes(16)));
        $envChanged = true;
    }
    if ($envChanged) {
        file_put_contents($envFile, $rawEnv);
        say('.env обновлён (параметры БД и/или недостающие секреты).');
    }
}

// ---------------------------------------------------------------- MySQL
say();
say("== Подключение к MySQL {$dbHost}:{$dbPort}");
try {
    $pdo = new PDO("mysql:host={$dbHost};port={$dbPort};charset=utf8mb4", $dbUser, $dbPass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (Throwable $e) {
    fail('Не удалось подключиться к MySQL: '.$e->getMessage()."\nПроверьте, что MySQL запущен в Open Server, и адрес/порт/пароль (Open Server: Настройки - Модули - MySQL).");
}
$version = (string) $pdo->query('SELECT VERSION()')->fetchColumn();
say("Версия сервера: {$version}");
if (stripos($version, 'mariadb') !== false) {
    say('Предупреждение: проект проверен на MySQL 5.7/8.x; MariaDB не поддерживается.');
}
$pdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
say("База {$dbName} готова.");

// ---------------------------------------------------------------- .env
if (! is_file($envFile)) {
    $q = function (string $v): string {
        return '"'.addcslashes($v, "\"\\").'"';
    };
    $env = [
        'APP_NAME=SkillUp',
        'APP_ENV=production',
        'APP_KEY=base64:'.base64_encode(random_bytes(32)),
        'APP_DEBUG=false',
        'APP_URL=http://localhost',
        'APP_PUBLIC_URL=http://localhost',
        'CORS_ORIGIN=http://localhost',
        'LOG_CHANNEL=single',
        'LOG_LEVEL=warning',
        '',
        'DB_CONNECTION=mysql',
        "DB_HOST={$dbHost}",
        "DB_PORT={$dbPort}",
        "DB_DATABASE={$dbName}",
        'DB_USERNAME='.$q($dbUser),
        'DB_PASSWORD='.$q($dbPass),
        '',
        // Очередь хранится в БД и обрабатывается отдельным процессом (start-worker.cmd): перекодирование видео
        // длится минуты, а субтитры — часы, внутри HTTP-запроса такая работа обрывалась бы по max_execution_time.
        'FILESYSTEM_DRIVER=local',
        'QUEUE_CONNECTION=database',
        'CACHE_DRIVER=database',
        'CACHE_STORE=database',
        'SESSION_DRIVER=array',
        '',
        'JWT_SECRET='.bin2hex(random_bytes(32)),
        'QUIZ_ID_SECRET='.bin2hex(random_bytes(32)),
        'JITSI_APP_ID=skillup_edu',
        'JITSI_APP_SECRET='.bin2hex(random_bytes(16)),
        // Публичный Jitsi работает без токенов: вебинары открываются сразу после установки.
        'JITSI_DOMAIN=meet.ffmuc.net',
        'JITSI_TOKEN=false',
        'CAPTCHA_ENABLED=true',
        'DISPLAY_TIMEZONE=Europe/Moscow',
        '',
        'WS_HOST=0.0.0.0',
        'WS_PORT=5002',
        'WEBRTC_STUN_URLS=stun:stun.sipnet.ru:3478,stun:stun.zadarma.com:3478',
        'FFMPEG_BIN=ffmpeg',
        'FFPROBE_BIN=ffprobe',
        'WHISPER_BIN=whisper',
        '',
    ];
    file_put_contents($envFile, implode("\r\n", $env));
    say('.env создан (ключи сгенерированы).');
}

// ---------------------------------------------------------------- каталоги
foreach (['storage/app/files', 'storage/framework/cache', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs', 'bootstrap/cache'] as $d) {
    if (! is_dir($root.'/'.$d) && ! mkdir($root.'/'.$d, 0775, true)) {
        fail("Не удалось создать каталог {$d} (проверьте права на папку сайта).");
    }
}

// ---------------------------------------------------------------- миграции и демо-данные
say();
say('== Таблицы и данные');
// Демо-данные разрешены только в окружении local: на время настройки включаем его для этого процесса (в .env остаётся production).
putenv('APP_ENV=local');
$_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'local';

require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$run = function (string $cmd, array $args = []) use ($kernel): int {
    $code = $kernel->call($cmd, $args);
    echo $kernel->output();

    return $code;
};
if ($run('migrate', ['--force' => true]) !== 0) {
    fail('Миграции не применились (см. вывод выше).');
}
$users = (int) Illuminate\Support\Facades\DB::table('users')->count();
if ($users === 0) {
    $seed = isset($opts['no-demo']) ? 'ReferenceSeeder' : 'DatabaseSeeder';
    if ($run('db:seed', ['--class' => $seed, '--force' => true]) !== 0) {
        fail('Демо-данные не загрузились (см. вывод выше).');
    }
} else {
    say("В базе уже есть пользователи ({$users}): данные не трогаем.");
}
if (Illuminate\Support\Facades\Schema::hasTable('categories')
    && (int) Illuminate\Support\Facades\DB::table('categories')->count() === 0) {
    $run('db:seed', ['--class' => 'CategorySeeder', '--force' => true]);
}

say();
say('== Готово');
say('1) В Open Server добавьте/включите сайт из этой папки (папка называется по имени сайта, например skillup) и перезапустите сервер.');
say('2) Откройте сайт в браузере: http://skillup/ (или адрес, который показывает Open Server).');
say('3) Видео уроков и уведомления о новых вебинарах/заданиях: запустите start-worker.cmd и оставьте окно открытым.');
say('4) Чат вебинаров (по желанию): запустите start-chat.cmd и оставьте окно открытым.');
if (! isset($opts['no-demo'])) {
    say('Демо-вход (пароль password123): admin@skillup.ru, teacher@skillup.ru, student@skillup.ru.');
}
