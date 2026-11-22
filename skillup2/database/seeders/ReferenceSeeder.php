<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\LabTask;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Справочники: события и задания практики (порт backend/src/seedReference.ts). Паролей здесь нет, поэтому запуск разрешён в любом
 * окружении (без заданий практики раздел «Практика» пуст). Повторный запуск ничего не дублирует.
 */
class ReferenceSeeder extends Seeder
{
    public function run(): void
    {
        $this->events();
        $this->labTasks();
    }

    private function events(): void
    {
        if (Event::query()->exists()) {
            return;
        }
        $tz = config('skillup.display_timezone');
        $start = CarbonImmutable::now($tz)->startOfDay();
        $at = function (int $dayOffset, string $time) use ($start): CarbonImmutable {
            [$h, $m] = array_map('intval', explode(':', $time));

            return $start->addDays($dayOffset)->setTime($h, $m);
        };

        $events = [
            ['Лайвкодинг: лендинг за час', 'лайвкодинг', $at(1, '15:00'), 'Вебинар', 80, 41],
            ['Хакатон: интерфейс за 4 часа', 'хакатон', $at(3, '11:00'), 'Онлайн и офис', 60, 34],
            ['Мастер-класс: анимации в Figma', 'мастер-класс', $at(6, '18:30'), 'Вебинар', 120, 71],
            ['Карьерный день: резюме и портфолио', 'карьера', $at(11, '12:00'), 'Вебинар', 200, 102],
            ['Открытая лекция: ИИ в разработке', 'лекция', $at(17, '19:00'), 'Вебинар', 500, 188],
            ['Дедлайн итоговых проектов', 'дедлайн', $at(24, '23:59'), 'Платформа', 0, 0],
        ];
        foreach ($events as [$title, $kind, $startAt, $place, $capacity, $seedCount]) {
            (new Event)->forceFill(['title' => $title, 'kind' => $kind, 'start_at' => $startAt, 'place' => $place, 'capacity' => $capacity, 'seed_count' => $seedCount])->save();
        }
    }

    private function labTasks(): void
    {
        $tasks = [
            ['pz', 'Соберите функцию в правильном порядке', 'def, тело, затем вызов', 1],
            ['bg', 'Найдите строку с ошибкой', 'return внутри цикла', 2],
            ['ct', 'Подберите контраст не ниже 4,5', 'Уровень AA по WCAG', 3],
            ['mm', 'Найдите пары «структура — скобки»', 'list, dict, tuple', 4],
        ];
        foreach ($tasks as [$code, $title, $hint, $order]) {
            $task = LabTask::query()->where('code', $code)->first() ?? (new LabTask);
            $task->forceFill(['code' => $code, 'title' => $title, 'hint' => $hint, 'order_num' => $order, 'reward_xp' => 25])->save();
        }
    }
}
