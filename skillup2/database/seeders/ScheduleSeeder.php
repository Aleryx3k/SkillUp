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
        [1, '19:00', 60, 'PHP и Laravel: бэкенд-разработка', 'Laravel API: маршруты, Policy и защита'],
        [2, '18:00', 75, 'SQL и базы данных', 'SQL: подзапросы и оконные функции'],
        [3, '19:00', 60, 'Docker и Linux для разработчика', 'Docker Compose: PHP + MySQL без боли'],
        [4, '12:00', 60, 'UI/UX-дизайн: основы', 'UX-исследования: как брать интервью'],
        [5, '11:00', 60, 'Python для начинающих', 'Python: файлы и обработка ошибок'],
        [6, '15:00', 60, 'Основы веб-разработки', 'Воскресный разбор: HTML, CSS и React'],
        [7, '19:00', 60, 'Git и командная работа', 'Git: ветки, конфликты, ревью'],
        [8, '18:30', 60, 'TypeScript на практике', 'TypeScript: дженерики и строгие типы'],
        [9, '19:00', 60, 'Figma: прототипы и анимации', 'Figma: компоненты и варианты'],
        [10, '18:00', 60, 'Тестирование ПО и автотесты (QA)', 'PHPUnit и PHPStan Level 5 в действии'],
        [11, '19:00', 60, 'Аналитика данных и BI-дашборды', 'Продуктовые метрики и SQL-витрины'],
        [12, '10:00', 90, 'REST API и WebSocket в реальном времени', 'Workerman WS :5002 и сигналинг WebRTC'],
        [13, '16:00', 60, 'Информационная безопасность веб-приложений', 'OWASP Top 10 и Zero Trust для файлов'],
    ];

    /** [день от понедельника, время, название, вид, место, вместимость] */
    private const EVENTS = [
        [0, '19:30', 'Открытый старт недели: обзор 20 курсов SkillUp', 'лекция', 'Вебинар', 250],
        [1, '20:30', 'Мастер-класс: код-ревью в команде', 'мастер-класс', 'Вебинар', 100],
        [2, '19:30', 'Практикум: проектирование БД без дублей', 'мастер-класс', 'Вебинар', 120],
        [3, '20:00', 'Разбор кейсов: защита веб-приложений от OWASP', 'лекция', 'Вебинар', 180],
        [4, '15:00', 'Хакатон выходного дня: лендинг за 4 часа', 'хакатон', 'Онлайн и офис', 60],
        [5, '17:00', 'Воркшоп: дизайн-система и токены в Figma', 'мастер-класс', 'Вебинар', 90],
        [6, '18:00', 'Консультация перед сдачей проектов и сертификацией', 'карьера', 'Вебинар', 200],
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
        $mainTeacher = User::query()->where('email', 'teacher@skillup.ru')->first();

        $webinars = 0;
        foreach (self::WEBINARS as $index => [$day, $time, $minutes, $courseTitle, $title]) {
            $course = Course::query()->where('title', $courseTitle)->first();
            if ($course === null) {
                continue;
            }
            [$hour, $minute] = array_map('intval', explode(':', $time));
            $start = $monday->copy()->addDays((int) $day)->setTime($hour, $minute);
            $room = 'skillup-s'.($index + 1);
            $teacherId = $mainTeacher !== null ? $mainTeacher->id : $course->teacher_id;
            $existing = Webinar::query()->where('room_name', $room)->first();
            if ($existing !== null) {
                $existing->forceFill([
                    'course_id' => $course->id,
                    'teacher_id' => $teacherId,
                    'title' => $title,
                    'start_time' => $start,
                    'end_time' => $start->copy()->addMinutes((int) $minutes),
                ])->save();
                continue;
            }
            (new Webinar)->forceFill([
                'course_id' => $course->id,
                'teacher_id' => $teacherId,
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
            [$hour, $minute] = array_map('intval', explode(':', $time));
            $startAt = $monday->copy()->addDays((int) $day)->setTime($hour, $minute);
            $existingEvent = Event::query()->where('title', $title)->first();
            if ($existingEvent !== null) {
                $existingEvent->forceFill([
                    'kind' => $kind,
                    'start_at' => $startAt,
                    'place' => $place,
                    'capacity' => (int) $capacity,
                ])->save();
                continue;
            }
            (new Event)->forceFill([
                'title' => $title,
                'kind' => $kind,
                'start_at' => $startAt,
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
