<?php

namespace App\Console\Commands;

use App\Models\Webinar;
use App\Services\Chat\WebinarHub;
use App\Support\JwtTokens;
use App\Support\Role;
use Closure;
use Illuminate\Console\Command;

/**
 * Замер хаба чата без сокетов: сколько кадров и байт и сколько процессорного времени уходит на вход N участников
 * («шторм присутствия») и на рассылку. Сеть и event loop сюда не входят: это стоимость самой логики хаба, её можно
 * мерить на любом числе участников (с реальными сокетами на Windows выше ~255 подключений не поднять: лимит select).
 * Ничего не пишет в базу: входят и выходят, шлют только «печатает…» (оно не сохраняется).
 *
 *   php artisan skillup:chat-bench --users=400 --guests=100
 */
class ChatBench extends Command
{
    protected $signature = 'skillup:chat-bench {--webinar= : id или название комнаты вебинара (по умолчанию первый)} {--users=400 : вошедших} {--guests=100 : гостей (не больше 100)} {--ramp=8 : секунд на вход зрителей}';

    protected $description = 'Замерить стоимость входа и рассылки в чате вебинара без сокетов';

    public function handle(JwtTokens $tokens): int
    {
        if (app()->environment('production')) {
            $this->error('Замер не запускается в production.');

            return self::FAILURE;
        }
        $webinar = $this->option('webinar')
            ? Webinar::query()->where('id', $this->option('webinar'))->orWhere('room_name', $this->option('webinar'))->first()
            : Webinar::query()->orderBy('start_time')->first();
        if ($webinar === null) {
            $this->error('Вебинар не найден.');

            return self::FAILURE;
        }
        $user = \App\Models\User::query()->where('role', Role::STUDENT)->first();
        if ($user === null) {
            $this->error('Нужен хотя бы один студент.');

            return self::FAILURE;
        }
        $token = $tokens->issue($user);
        $users = (int) $this->option('users');
        $guests = min(100, (int) $this->option('guests'));
        $ramp = max(1, (int) $this->option('ramp'));
        $this->line("Комната {$webinar->room_name}: {$users} вошедших + {$guests} гостей, вход за {$ramp} с.");

        $rows = [];
        foreach ([['присутствие сразу (как было)', false], ['присутствие склеено (как сейчас)', true]] as [$label, $coalesce]) {
            $rows[] = $this->measure($tokens, $webinar->room_name, $token, $users, $guests, $ramp, $coalesce, $label);
        }
        $this->table(['Режим', 'Вход 500: кадров', 'Вход: МБ', 'Рассылка×5: кадров', 'Рассылка: МБ', 'Выход 500: кадров', 'Выход: МБ', 'Логика хаба, с'], $rows);
        $this->line('Кадры — сколько раз хаб отдал строку сокету; МБ — суммарный объём. Время сети и event loop сюда не входит.');

        return self::SUCCESS;
    }

    private function measure(JwtTokens $tokens, string $room, string $token, int $users, int $guests, int $ramp, bool $coalesce, string $label): array
    {
        $frames = 0;
        $bytes = 0;
        $types = [];
        $now = 0.0; // виртуальное время, секунды: таймер присутствия срабатывает по нему
        $due = [];
        $clock = fn () => $now;
        $hub = new WebinarHub($tokens, $clock);
        if ($coalesce) {
            $hub->useScheduler(function (float $seconds, Closure $action) use (&$due, &$now) {
                $due[] = [$now + $seconds, $action];
            });
        }
        $sink = function (string $raw) use (&$frames, &$bytes, &$types) {
            $frames++;
            $bytes += strlen($raw);
            $type = preg_match('/^{"type":"([a-z]+)"/', $raw, $m) === 1 ? $m[1] : '?';
            $types[$type] = ($types[$type] ?? 0) + 1;
            if ($type === 'error' && ($types['error'] ?? 0) === 1) {
                $this->warn('  первая ошибка хаба: '.substr($raw, 0, 160));
            }
        };

        $total = $users + $guests;
        $conns = [];
        $cpu0 = hrtime(true);
        for ($i = 0; $i < $total; $i++) {
            $now = $i * ($ramp / $total);
            foreach ($due as $k => [$at, $action]) {
                if ($at <= $now) {
                    unset($due[$k]);
                    $action();
                }
            }
            $c = $hub->connect($sink);
            $join = ['type' => 'join', 'room' => $room];
            $i < $users ? $join['token'] = $token : $join['name'] = "Гость {$i}";
            $hub->onMessage($c, json_encode($join, JSON_UNESCAPED_UNICODE));
            $conns[] = $c;
        }
        $now += 5; // дать сработать последним таймерам
        foreach ($due as $k => [$at, $action]) {
            unset($due[$k]);
            $action();
        }
        $joinSec = (hrtime(true) - $cpu0) / 1e9;
        [$joinFrames, $joinBytes] = [$frames, $bytes];

        // Рассылка: «печатает…» от вошедшего пользователя идёт всем остальным (тот же путь, что у сообщений, но без записи в базу).
        $frames = 0;
        $bytes = 0;
        $t = hrtime(true);
        for ($m = 0; $m < 5; $m++) {
            $hub->onMessage($conns[0], json_encode(['type' => 'typing', 'room' => $room]));
        }
        $castSec = (hrtime(true) - $t) / 1e9;
        [$castFrames, $castBytes] = [$frames, $bytes];

        // Выход всех: в старом режиме каждый уход рассылает присутствие оставшимся (n² кадров), в склеенном — одна рассылка.
        $frames = 0;
        $bytes = 0;
        $t = hrtime(true);
        foreach ($conns as $c) {
            $hub->close($c);
        }
        foreach ($due as $k => [$at, $action]) {
            unset($due[$k]);
            $action();
        }
        $leaveSec = (hrtime(true) - $t) / 1e9;

        return [$label, number_format($joinFrames), round($joinBytes / 1048576, 1), number_format($castFrames), round($castBytes / 1048576, 2), number_format($frames), round($bytes / 1048576, 1), round($joinSec + $castSec + $leaveSec, 2)];
    }
}
