<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Event;
use App\Models\User;
use App\Models\Webinar;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Расписание на текущую и следующую неделю (ПР №16): вебинары по курсам и события платформы.
 * Даты считаются от понедельника текущей недели в часовом поясе отображения, поэтому
 * расписание всегда «на эту и следующую неделю». Повторный запуск не создаёт дублей.
 *
 *   php artisan db:seed --class=ScheduleSeeder --force
 */
class ScheduleSeeder extends Seeder
{
    /** [день от понедельника, время, длительность в минутах, курс, тема] */
    private const WEBINARS = [
        [0, '18:30', 60, 'HTML и CSS с нуля', 'Разбор домашки: вёрстка и доступность'],
        [1, '19:00', 60, 'JavaScript и React', 'React: состояние и эффекты'],
        [2, '18:00', 75, 'SQL и базы данных', 'SQL: подзапросы и оконные функции'],
        [4, '12:00', 60, 'UI/UX-дизайн: основы', 'UX-исследования: как брать интервью'],
        [5, '11:00', 60, 'Python для начинающих', 'Python: файлы и обработка ошибок'],
        [7, '19:00', 60, 'Git и командная работа', 'Git: ветки, конфликты, ревью'],
        [8, '18:30', 60, 'JavaScript и React', 'JavaScript: асинхронность и fetch'],
        [9, '19:00', 60, 'Figma: прототипы и анимации', 'Figma: компоненты и варианты'],
        [10, '18:00', 60, 'SQL и базы данных', 'Проектирование схем базы данных'],
        [12, '10:00', 90, 'Основы веб-разработки', 'Итоговый семинар: собираем проект'],
    ];

    /** [день от понедельника, время, название, вид, место, вместимость] */
    private const EVENTS = [
        [1, '20:30', 'Мастер-класс: код-ревью в команде', 'мастер-класс', 'Вебинар', 100],
        [4, '15:00', 'Хакатон выходного дня: лендинг за 4 часа', 'хакатон', 'Онлайн и офис', 60],
        [7, '20:00', 'Открытая лекция: карьера в аналитике', 'лекция', 'Вебинар', 300],
        [9, '20:30', 'Лайвкодинг: рефакторинг React-компонента', 'лайвкодинг', 'Вебинар', 80],
        [11, '19:30', 'Карьерный день: собеседование по SQL', 'карьера', 'Вебинар', 150],
        [13, '21:00', 'Дедлайн: сдача итоговых проектов', 'дедлайн', 'Платформа', 0],
    ];

    public function run(): void
    {
        $timezone = (string) config('skillup.display_timezone');
        $monday = Carbon::now($timezone)->startOfWeek(Carbon::MONDAY);
        $this->enrollDemoStudents();

        $webinars = 0;
        foreach (self::WEBINARS as $index => [$day, $time, $minutes, $courseTitle, $title]) {
            $course = Course::query()->where('title', $courseTitle)->first();
            if ($course === null) {
                continue;
            }
            [$hour, $minute] = array_map('intval', explode(':', $time));
            $start = $monday->copy()->addDays((int) $day)->setTime($hour, $minute);
            $room = 'skillup-s'.($index + 1);
            $exists = Webinar::query()->where('room_name', $room)->exists();
            if ($exists) {
                continue;
            }
            (new Webinar)->forceFill([
                'course_id' => $course->id,
                'teacher_id' => $course->teacher_id,
                'title' => $title,
                'room_name' => $room,
                'start_time' => $start,
                'end_time' => $start->copy()->addMinutes((int) $minutes),
                'is_live' => false,
            ])->save();
            $webinars++;
        }

        $events = 0;
        foreach (self::EVENTS as [$day, $time, $title, $kind, $place, $capacity]) {
            if (Event::query()->where('title', $title)->exists()) {
                continue;
            }
            [$hour, $minute] = array_map('intval', explode(':', $time));
            (new Event)->forceFill([
                'title' => $title,
                'kind' => $kind,
                'start_at' => $monday->copy()->addDays((int) $day)->setTime($hour, $minute),
                'place' => $place,
                'capacity' => (int) $capacity,
            ])->save();
            $events++;
        }

        if ($this->command !== null) {
            $this->command->info(sprintf(
                'Расписание: неделя %s — %s. Добавлено вебинаров: %d, событий: %d.',
                $monday->format('d.m.Y'),
                $monday->copy()->addDays(13)->format('d.m.Y'),
                $webinars,
                $events
            ));
        }
    }

    /** Демо-студенты записаны на все курсы, иначе расписание у них будет пустым. */
    private function enrollDemoStudents(): void
    {
        $students = User::query()->whereIn('email', ['user@skillup.ru', 'denis@skillup.ru'])->get();
        foreach ($students as $student) {
            foreach (Course::query()->get() as $course) {
                $exists = Enrollment::query()
                    ->where('user_id', $student->id)->where('course_id', $course->id)->exists();
                if ($exists) {
                    continue;
                }
                (new Enrollment)->forceFill([
                    'user_id' => $student->id,
                    'course_id' => $course->id,
                    'progress' => (int) (crc32($student->id.$course->id) % 90),
                    'completed' => false,
                    'enrolled_at' => now('UTC')->subDays(7),
                ])->save();
            }
        }
    }
}
