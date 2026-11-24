<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\CourseApplication;
use App\Models\Enrollment;
use App\Models\Review;
use App\Models\User;
use App\Models\Webinar;
use App\Services\Settings;
use App\Support\Passwords;
use Illuminate\Database\Seeder;

/**
 * Учётные записи и наполнение по практической работе №16.
 * Логины и пароли из задания: admin/admin1234 и user/user123 плюс дополнительные аккаунты.
 * Повторный запуск обновляет пароли и ники, дублей не создаёт; файл «Доступ.txt» перезаписывается.
 *
 *   php artisan db:seed --class=PracticalSeeder
 */
class PracticalSeeder extends Seeder
{

    /** Логин => [email, ФИО, роль, пароль, ник в рейтинге] */
    public const ACCOUNTS = [
        'admin' => ['admin@skillup.ru', 'Анна Администратор', 'ADMIN', 'admin1234', 'admin'],
        'user' => ['user@skillup.ru', 'Мария Пользователь', 'STUDENT', 'user123', 'user'],
        'teacher' => ['teacher@skillup.ru', 'Иван Преподаватель', 'TEACHER', 'teacher123', 'teacher'],
        'denis' => ['denis@skillup.ru', 'Денис Кротов', 'STUDENT', 'student1234', 'denis'],
        'elena' => ['elena@skillup.ru', 'Елена Миронова', 'TEACHER', 'teacher1234', 'elena'],
    ];

    private const ROLE_TITLES = ['ADMIN' => 'Администратор', 'TEACHER' => 'Преподаватель', 'STUDENT' => 'Студент'];

    public function run(): void
    {
        $this->guardEnvironment();

        foreach (self::ACCOUNTS as $login => [$email, $fullName, $role, $password, $nick]) {
            $user = User::query()->where('email', $email)->first() ?? new User();
            $user->forceFill([
                'email' => $email,
                'password_hash' => Passwords::hash($password),
                'full_name' => $fullName,
                'role' => $role,
                'nick' => $nick,
            ]);
            $user->save();

            if ($this->command !== null) {
                $this->command->line(sprintf('  %-8s %s / %s — %s', $login, $email, $password, self::ROLE_TITLES[$role]));
            }
        }

        // Новый пользователь user@skillup.ru должен иметь не меньше четырёх записей, как требует задание.
        $this->fillStudentRecords((string) User::query()->where('email', 'user@skillup.ru')->value('id'));
        $this->topUpStudentEnrollments();
        $this->topUpTeacherRecords();
        $this->writeCredentialsFile();
        $defaults = Settings::seedDefaults();

        if ($this->command !== null) {
            $this->command->info('Готово: учётные записи обновлены, «Доступ.txt» записан, системных параметров добавлено: '.$defaults.'.');
        }
    }

    /** Записи на курсы, заявки и отзывы для пользователя user@skillup.ru. */
    private function fillStudentRecords(string $userId): void
    {
        if ($userId === '') {
            return;
        }
        $courses = Course::query()->orderBy('created_at')->limit(4)->get();
        $progress = [40, 85, 100, 15];
        $completed = [false, false, true, false];

        foreach ($courses as $index => $course) {
            $exists = Enrollment::query()->where('user_id', $userId)->where('course_id', $course->id)->exists();
            if (! $exists) {
                (new Enrollment)->forceFill([
                    'user_id' => $userId,
                    'course_id' => $course->id,
                    'progress' => $progress[$index] ?? 0,
                    'completed' => $completed[$index] ?? false,
                    'enrolled_at' => now('UTC')->subDays(35 - $index * 7),
                ])->save();
            }
        }

        $user = User::query()->find($userId);
        if ($user === null) {
            return;
        }
        foreach ($courses->take(2) as $index => $course) {
            $hasApplication = CourseApplication::query()
                ->where('email', (string) $user->email)->where('course_id', $course->id)->exists();
            if (! $hasApplication) {
                (new CourseApplication)->forceFill([
                    'name' => (string) $user->full_name,
                    'email' => (string) $user->email,
                    'phone' => '+7 (900) 100-20-30',
                    'course_id' => $course->id,
                    'message' => $index === 0 ? 'Подскажите расписание ближайшей группы.' : 'Хочу оплатить курс в рассрочку.',
                    'status' => $index === 0 ? 'NEW' : 'DONE',
                ])->save();
            }

            $hasReview = Review::query()->where('user_id', $userId)->where('course_id', $course->id)->exists();
            if (! $hasReview) {
                (new Review)->forceFill([
                    'user_id' => $userId,
                    'course_id' => $course->id,
                    'rating' => $index === 0 ? 5 : 4,
                    'body' => $index === 0
                        ? 'Понятные уроки и много практики: тесты после каждой темы помогают закрепить материал.'
                        : 'Хороший курс, но хотелось бы больше примеров с реальными проектами.',
                    'status' => 'APPROVED',
                ])->save();
            }
        }
    }

    /** Досоздаёт записи на курсы, чтобы у каждого студента было не меньше четырёх (требование задания). */
    private function topUpStudentEnrollments(): void
    {
        $courses = Course::query()->orderBy('created_at')->get();
        if ($courses->isEmpty()) {
            return;
        }
        foreach (User::query()->where('role', 'STUDENT')->orderBy('created_at')->get() as $student) {
            $have = Enrollment::query()->where('user_id', $student->id)->count();
            foreach ($courses as $course) {
                if ($have >= 4) {
                    break;
                }
                $exists = Enrollment::query()
                    ->where('user_id', $student->id)->where('course_id', $course->id)->exists();
                if ($exists) {
                    continue;
                }
                // Прогресс детерминированный: повторный запуск даёт те же значения.
                $progress = (int) (crc32($student->id.$course->id) % 101);
                (new Enrollment)->forceFill([
                    'user_id' => $student->id,
                    'course_id' => $course->id,
                    'progress' => $progress,
                    'completed' => $progress === 100,
                    'enrolled_at' => now('UTC')->subDays(20 + $have * 3),
                ])->save();
                $have++;
            }
        }
    }

    /** У преподавателя тоже должно быть не меньше четырёх записей: свои курсы, вебинары и журнал. */
    private function topUpTeacherRecords(): void
    {
        $titles = ['Разбор домашних заданий', 'Практикум: типичные ошибки', 'Консультация перед зачётом', 'Открытый урок'];
        foreach (User::query()->where('role', 'TEACHER')->get() as $teacher) {
            $courseId = Course::query()->where('teacher_id', $teacher->id)->value('id');
            if ($courseId === null) {
                continue;
            }
            $total = Course::query()->where('teacher_id', $teacher->id)->count()
                + Webinar::query()->where('teacher_id', $teacher->id)->count();
            $index = 0;
            while ($total < 4 && $index < count($titles)) {
                $exists = Webinar::query()
                    ->where('teacher_id', $teacher->id)->where('title', $titles[$index])->exists();
                if (! $exists) {
                    $start = now('UTC')->addDays(3 + $index)->setTime(16, 0, 0);
                    (new Webinar)->forceFill([
                        'course_id' => $courseId,
                        'teacher_id' => $teacher->id,
                        'title' => $titles[$index],
                        'room_name' => 'skillup-'.substr(md5($teacher->id.'-'.$index), 0, 10),
                        'start_time' => $start,
                        'end_time' => $start->copy()->addMinutes(60),
                        'is_live' => false,
                    ])->save();
                    $total++;
                }
                $index++;
            }
        }
    }

    /** Файл с логинами и паролями — требование задания. */
    private function writeCredentialsFile(): void
    {
        $lines = [
            'SkillUp — доступы к системе (практическая работа №16)',
            'Сформировано: '.now(config('skillup.display_timezone'))->format('d.m.Y H:i'),
            'Адрес системы: http://skillup2/',
            '',
            'ЛОГИН      EMAIL                 ПАРОЛЬ        РОЛЬ',
            '---------- --------------------- ------------- ------------------',
        ];
        foreach (self::ACCOUNTS as $login => [$email, , $role, $password]) {
            $lines[] = sprintf('%-10s %-21s %-13s %s', $login, $email, $password, self::ROLE_TITLES[$role]);
        }
        $lines[] = '';
        $lines[] = 'Вход возможен по короткому логину (admin, user, teacher, denis, elena) или по email.';
        $lines[] = 'Остальные демонстрационные аккаунты (seed) используют пароль password123.';
        $lines[] = '';
        $lines[] = 'Проверка прав:';
        $lines[] = '  admin   — все разделы, управление пользователями, категории, отчёты, настройки системы;';
        $lines[] = '  teacher — свои курсы, проверка заданий, аналитика своих курсов;';
        $lines[] = '  denis   — только свои курсы, тесты, задания и личные настройки.';

        file_put_contents(base_path('Доступ.txt'), implode(PHP_EOL, $lines).PHP_EOL);
    }

    /**
     * Демо-пароли из задания общеизвестны, поэтому вне окружений разработки нужен явный --force:
     * стенд по умолчанию работает с APP_ENV=production, и запуск без флага должен падать.
     */
    private function guardEnvironment(): void
    {
        if (app()->environment(['local', 'development', 'dev', 'testing'])) {
            return;
        }
        $forced = $this->command !== null
            && $this->command->getDefinition()->hasOption('force')
            && $this->command->option('force');
        if (! $forced) {
            throw new \RuntimeException(
                'Демо-данные нельзя загружать вне окружения разработки (APP_ENV='.app()->environment().'): у них общеизвестные пароли. '
                .'Для демонстрационного стенда запустите с --force.'
            );
        }
    }

}
