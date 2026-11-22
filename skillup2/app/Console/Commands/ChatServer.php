<?php

namespace App\Console\Commands;

use App\Services\Chat\WebinarHub;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Workerman\Connection\ConnectionInterface;
use Workerman\Connection\TcpConnection;
use Workerman\Timer;
use Workerman\Worker;

/**
 * WebSocket-сервер чата вебинаров (путь /ws, протокол как в Node: backend/src/services/webinarHub.ts).
 * Один процесс: состояние комнат хранится в памяти, поэтому count = 1.
 *
 *   php artisan skillup:ws                    — слушает WS_HOST:WS_PORT (по умолчанию 127.0.0.1:5002)
 *   php artisan skillup:ws --host=0.0.0.0 --port=5002
 */
class ChatServer extends Command
{
    protected $signature = 'skillup:ws {--host= : Адрес (по умолчанию WS_HOST)} {--port= : Порт (по умолчанию WS_PORT)}';

    protected $description = 'Запустить WebSocket-сервер чата вебинаров';

    public function handle(WebinarHub $hub): int
    {
        $host = (string) ($this->option('host') ?: config('skillup.ws.host'));
        $port = (int) ($this->option('port') ?: config('skillup.ws.port'));
        if ($port < 1 || $port > 65535) {
            $this->error('Некорректный порт.');

            return self::FAILURE;
        }

        // Workerman читает команду (start/stop) из argv: из artisan ей достаётся «start».
        global $argv;
        $argv = [$_SERVER['argv'][0] ?? 'artisan', 'start'];

        TcpConnection::$defaultMaxPackageSize = 131072;
        Worker::$pidFile = storage_path('app/skillup-ws.pid');
        Worker::$logFile = storage_path('logs/skillup-ws.log');

        $cert = config('skillup.ws.ssl_cert');
        $key = config('skillup.ws.ssl_key');
        $useSsl = is_string($cert) && $cert !== '' && is_file($cert) && is_string($key) && $key !== '' && is_file($key);
        $context = $useSsl ? ['ssl' => ['local_cert' => $cert, 'local_pk' => $key, 'verify_peer' => false]] : [];

        $worker = new Worker("websocket://{$host}:{$port}", $context);
        if ($useSsl) {
            $worker->transport = 'ssl';
        }
        $worker->name = 'skillup-ws';
        $worker->count = 1;

        // Присутствие склеивается по таймеру Workerman (WebinarHub::useScheduler): иначе вход сотни людей даёт лавину кадров.
        $hub->useScheduler(fn (float $seconds, \Closure $action) => Timer::add($seconds, $action, [], false));

        $worker->onWorkerStart = function () use ($hub) {
            // Соединения с БД, открытые до запуска воркера, не передаются в процесс.
            DB::purge();
            // Подключения, не вошедшие в комнату за 30 секунд, закрываются: открытые сокеты без join занимали бы память и дескрипторы.
            Timer::add(10, function () use ($hub) {
                $hub->dropIdle(30.0);
            });
        };
        $worker->onWebSocketConnect = function (TcpConnection $connection) {
            // Workerman 4: заголовки рукопожатия уже разобраны в $_SERVER.
            if (parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) !== '/ws') {
                $connection->close("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n", true);
            }
        };
        $worker->onConnect = function (TcpConnection $connection) use ($hub) {
            $connection->chat = $hub->connect(fn (string $data) => $connection->send($data), fn () => $connection->close());
        };
        $worker->onMessage = function (TcpConnection $connection, $data) use ($hub) {
            $hub->onMessage($connection->chat, (string) $data);
        };
        $worker->onClose = function (ConnectionInterface $connection) use ($hub) {
            $hub->close($connection->chat);
        };

        $scheme = $useSsl ? 'wss' : 'ws';
        $this->info("Чат и WebRTC вебинаров слушают {$scheme}://{$host}:{$port}/ws");
        Worker::runAll();

        return self::SUCCESS;
    }
}
