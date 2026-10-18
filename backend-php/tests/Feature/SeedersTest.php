<?php


use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Material;
use App\Models\Quiz;
use App\Models\User;
use App\Models\Webinar;
use App\Services\FileStorage;
use Database\Seeders\BaseSeeder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/* Блок 2.10: сидеры демо-данных (порт seed.ts, seedReference.ts, seedContent.ts). Только для разработки. */

beforeEach(fn () => Storage::fake('skillup'));

it('демо-данные: пользователи, курсы, тесты, вебинары, материалы создаются, и под ними можно войти паролем из сида', function () {
    $this->seed(DatabaseSeeder::class);

    expect(User::query()->whereIn('email', ['admin@skillup.ru', 'teacher@skillup.ru', 'student@skillup.ru', 'sofia@skillup.ru'])->count())->toBe(4)
        ->and(Course::query()->where('title', 'Основы веб-разработки')->exists())->toBeTrue()
        ->and(Course::query()->count())->toBe(8)
        ->and(Quiz::query()->count())->toBe(10)
        ->and(Webinar::query()->where('room_name', 'skillup-live-html')->exists())->toBeTrue()
        ->and(DB::table('events')->count())->toBe(6)->and(DB::table('lab_tasks')->count())->toBe(4)
        ->and(Enrollment::query()->count())->toBeGreaterThan(20);
    $material = Material::query()->where('title', 'Шпаргалка по HTML')->first();
    expect(FileStorage::disk()->get('materials/html-basics.txt'))->toContain('семантические теги')->and($material->size_bytes)->toBe(strlen(FileStorage::disk()->get('materials/html-basics.txt')));

    $login = $this->postJson('/v1/auth/login', ['email' => 'admin@skillup.ru', 'password' => BaseSeeder::PASSWORD])->assertOk();
    expect($login->json('user.role'))->toBe('ADMIN');
    // Рейтинг и кабинет работают на демо-данных.
    $student = $this->postJson('/v1/auth/login', ['email' => 'sofia@skillup.ru', 'password' => BaseSeeder::PASSWORD])->assertOk();
    $this->getJson('/v1/rating', ['Authorization' => 'Bearer '.$student->json('token')])->assertOk();
});

it('повторный запуск ничего не дублирует', function () {
    $this->seed(DatabaseSeeder::class);
    $counts = fn () => collect(['users', 'courses', 'lessons', 'quizzes', 'questions', 'assignments', 'materials', 'webinars', 'forum_threads', 'forum_posts', 'enrollments', 'lesson_progress', 'quiz_submissions', 'assignment_submissions', 'activity_days', 'lab_completions', 'event_rsvps', 'notifications', 'audit_logs', 'events', 'lab_tasks'])
        ->mapWithKeys(fn ($t) => [$t => DB::table($t)->count()])->all();
    $before = $counts();

    $this->seed(DatabaseSeeder::class);

    expect($counts())->toBe($before);
});

it('вне окружения разработки сидеры с паролями не запускаются: production, staging, prod, live', function () {
    foreach (['production', 'staging', 'prod', 'live', ''] as $env) {
        app()->detectEnvironment(fn () => $env);
        foreach ([DatabaseSeeder::class, BaseSeeder::class, \Database\Seeders\DemoContentSeeder::class] as $seeder) {
            expect(fn () => app($seeder)->run())->toThrow(RuntimeException::class, 'нельзя загружать вне окружения разработки');
        }
    }
    expect(User::query()->where('email', 'admin@skillup.ru')->exists())->toBeFalse();
});

it('справочники (события, практика) без паролей: разрешены и в production, повторно не дублируются', function () {
    app()->detectEnvironment(fn () => 'production');

    app(\Database\Seeders\ReferenceSeeder::class)->run();
    app(\Database\Seeders\ReferenceSeeder::class)->run();

    expect(DB::table('lab_tasks')->count())->toBe(4)->and(DB::table('events')->count())->toBe(6)->and(User::query()->count())->toBe(0);
});

it('баллы демо-результатов не зависят от случайных UUID: два прогона на чистой базе дают одинаковые оценки', function () {
    $scores = function () {
        $this->seed(DatabaseSeeder::class);

        return DB::table('quiz_submissions')->join('quizzes', 'quizzes.id', '=', 'quiz_submissions.quiz_id')->join('users', 'users.id', '=', 'quiz_submissions.student_id')
            ->orderBy('users.email')->orderBy('quizzes.title')->get(['users.email', 'quizzes.title', 'quiz_submissions.score'])->map(fn ($r) => "{$r->email}|{$r->title}|{$r->score}")->all();
    };
    $first = $scores();
    DB::table('users')->delete();
    DB::table('courses')->delete();
    DB::table('events')->delete();
    DB::table('lab_tasks')->delete();

    expect($scores())->toBe($first)->and(count($first))->toBeGreaterThan(10);
});
