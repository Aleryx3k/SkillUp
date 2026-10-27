<?php

use App\Console\Commands\ImportData;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\ForumThread;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Models\User;
use App\Models\VideoKey;
use App\Models\Webinar;
use Illuminate\Database\Eloquent\MassAssignmentException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Services\FileStorage;

/*
 * Блок 2.1: схема MySQL совпадает с Postgres, импорт переносит данные без потерь и откатывается при ошибке,
 * модели ведут себя как Prisma. Тесты на каждое замечание независимого ревью отмечены «ревью».
 */

/** Хэш «password123», выпущенный bcryptjs в Node: проверяет совместимость паролей при переносе. */
const NODE_BCRYPT_HASH = '$2a$04$u6fR4ihUL2EQGxIRzVFOyOsuDF6vTtME5jF77T6jM11/AsFLqBrvC';

const IDS = [
    'teacher' => '11111111-1111-4111-8111-111111111111',
    'student' => '22222222-2222-4222-8222-222222222222',
    'course' => '33333333-3333-4333-8333-333333333333',
    'module' => '44444444-4444-4444-8444-444444444444',
    'lesson' => '55555555-5555-4555-8555-555555555555',
    'quiz' => '66666666-6666-4666-8666-666666666666',
];

function userRow(string $id, string $email, array $over = []): array
{
    return array_merge(['id' => $id, 'email' => $email, 'password_hash' => NODE_BCRYPT_HASH, 'full_name' => 'Тест', 'role' => 'STUDENT', 'is_2fa_enabled' => false, 'totp_secret' => null, 'created_at' => '2026-10-14T21:30:54.014Z', 'city' => 'Москва', 'nick' => null, 'theme' => 'auto', 'widgets' => null], $over);
}

/**
 * Небольшая выгрузка в формате backend/scripts/export-data.ts (JSON пишется как есть, с объектами).
 * $overrides — сырые JSON-строки или массивы строк таблиц.
 */
function makeExport(array $overrides = [], array $manifestOverrides = []): string
{
    $data = array_fill_keys(ImportData::TABLES, '[]');
    $data['users'] = json_encode([
        userRow(IDS['teacher'], 'Teacher@SkillUp.ru', ['full_name' => 'Иван Преподаватель', 'role' => 'TEACHER', 'is_2fa_enabled' => true, 'totp_secret' => 'JBSWY3DPEHPK3PXP', 'widgets' => ['wx' => 1, 'news' => 0]]),
        userRow(IDS['student'], 'student@skillup.ru', ['full_name' => 'Мария Студентова', 'created_at' => '2026-10-15T08:00:00.999Z', 'city' => 'Казань', 'nick' => 'Маша', 'theme' => 'dark']),
    ], JSON_UNESCAPED_UNICODE);
    $data['courses'] = json_encode([['id' => IDS['course'], 'title' => 'Основы веб-разработки', 'description' => null, 'teacher_id' => IDS['teacher'], 'created_at' => '2026-10-14T21:31:00.000Z', 'track' => 0]], JSON_UNESCAPED_UNICODE);
    $data['modules'] = json_encode([['id' => IDS['module'], 'course_id' => IDS['course'], 'title' => 'Модуль 1', 'order_num' => 1]], JSON_UNESCAPED_UNICODE);
    $data['lessons'] = json_encode([['id' => IDS['lesson'], 'module_id' => IDS['module'], 'title' => 'Семантика HTML', 'content' => 'Текст', 'video_s3_key' => null, 'hls_playlist_url' => null, 'subtitles_vtt_url' => null, 'order_num' => 1, 'video_error' => null, 'video_status' => 'NONE', 'video_url' => null, 'duration_label' => '22:00']], JSON_UNESCAPED_UNICODE);
    $data['quizzes'] = json_encode([['id' => IDS['quiz'], 'lesson_id' => IDS['lesson'], 'title' => 'Проверка: HTML', 'passing_score' => 70]], JSON_UNESCAPED_UNICODE);
    // Порядок в выгрузке = порядок, в котором Node отдавал вопросы. Второй вопрос с пустым payload {}.
    $data['questions'] = '[{"id":"aaaaaaaa-0000-4000-8000-000000000002","quiz_id":"'.IDS['quiz'].'","type":"OPEN_ANSWER","prompt":"Второй по id, первый по порядку","points":2,"payload":{"correctAnswers":["WCAG"],"caseSensitive":false}},'
        .'{"id":"aaaaaaaa-0000-4000-8000-000000000001","quiz_id":"'.IDS['quiz'].'","type":"SINGLE_CHOICE","prompt":"Первый по id, второй по порядку","points":1,"payload":{}}]';
    // Ответы студента — JSON-объект; пустой {} встречается в реальных данных (29 из 33 строк).
    $data['quiz_submissions'] = '[{"id":"bbbbbbbb-0000-4000-8000-000000000001","quiz_id":"'.IDS['quiz'].'","student_id":"'.IDS['student'].'","score":50,"passed":false,"answers_payload":{},"submitted_at":"2026-10-15T09:10:00.000Z"},'
        .'{"id":"bbbbbbbb-0000-4000-8000-000000000002","quiz_id":"'.IDS['quiz'].'","student_id":"'.IDS['student'].'","score":100,"passed":true,"answers_payload":{"0":"a","1":"b","nested":{"x":{},"y":[]}},"submitted_at":"2026-10-15T09:20:00.000Z"}]';
    $data['enrollments'] = json_encode([['id' => '77777777-7777-4777-8777-777777777777', 'user_id' => IDS['student'], 'course_id' => IDS['course'], 'progress' => 50, 'completed' => false, 'enrolled_at' => '2026-10-15T09:00:00.123Z']]);
    $data['video_keys'] = json_encode([['id' => '88888888-8888-4888-8888-888888888888', 'lesson_id' => IDS['lesson'], 'key_hex' => str_repeat('ab', 32), 'created_at' => '2026-10-15T10:00:00.000Z']]);
    $data['activity_days'] = json_encode([['id' => '99999999-9999-4999-8999-999999999999', 'user_id' => IDS['student'], 'day' => '2026-10-15T00:00:00.000Z', 'created_at' => '2026-10-15T20:21:30.783Z']]);

    foreach ($overrides as $table => $rows) {
        $data[$table] = is_string($rows) ? $rows : json_encode($rows, JSON_UNESCAPED_UNICODE);
    }

    $dir = storage_path('framework/testing/export-'.bin2hex(random_bytes(4)));
    File::ensureDirectoryExists($dir);
    $counts = $hashes = [];
    foreach ($data as $table => $json) {
        file_put_contents("{$dir}/{$table}.json", $json);
        $counts[$table] = count(json_decode($json, true));
        $hashes[$table] = hash('sha256', $json);
    }
    file_put_contents("{$dir}/manifest.json", json_encode(['source' => 'postgresql', 'exportedAt' => '2026-10-17T12:00:00.000Z', 'tables' => array_merge($counts, $manifestOverrides), 'sha256' => $hashes]));

    return $dir;
}

function import(string $dir, array $options = []): Tests\Support\ArtisanResult
{
    return test()->artisan('skillup:import', array_merge(['dir' => $dir, '--report' => storage_path('framework/testing/report.json')], $options));
}

afterEach(function () {
    File::deleteDirectories(storage_path('framework/testing'));
});

// ---------------------------------------------------------------- схема

it('схема MySQL совпадает со схемой Postgres, кроме осознанных отличий', function () {
    $this->artisan('skillup:schema-diff')->expectsOutputToContain('Схема совпадает с Postgres')->assertExitCode(0);
});

it('ревью: CHECK не пускает значения вне бывших enum Postgres', function (string $sql) {
    $user = User::factory()->create();
    expect(fn () => DB::statement($sql, [$user->id]))->toThrow(QueryException::class);
})->with([
    'роль' => ["UPDATE users SET role = 'SUPERUSER' WHERE id = ?"],
])->skip(function () {
    // MySQL 5.7 разбирает CHECK, но не исполняет его: значения роли ограничивает проверка запросов.
    return version_compare((string) DB::selectOne('SELECT VERSION() AS v')->v, '8.0.16', '<');
}, 'CHECK исполняется с MySQL 8.0.16');

it('ревью: длинный текст (больше 64 КБ) помещается, как в Postgres', function () {
    $teacher = User::factory()->teacher()->create();
    $course = $teacher->coursesTaught()->create(['title' => 'Курс', 'description' => str_repeat('я', 50_000)]); // 100 000 байт
    expect(mb_strlen($course->fresh()->description))->toBe(50_000);
});

it('ревью: коды и комнаты чувствительны к регистру, как в Postgres', function () {
    $teacher = User::factory()->teacher()->create();
    $course = $teacher->coursesTaught()->create(['title' => 'Курс']);
    $make = fn (string $room) => (new Webinar(['title' => 'В', 'start_time' => now(), 'end_time' => now()]))
        ->forceFill(['course_id' => $course->id, 'teacher_id' => $teacher->id, 'room_name' => $room])->save();

    $make('skillup-abc123');
    $make('skillup-ABC123'); // в utf8mb4_unicode_ci это был бы дубликат
    expect(Webinar::where('room_name', 'SKILLUP-ABC123')->exists())->toBeFalse()
        ->and(Webinar::count())->toBe(2);
});

it('ревью: сессия MySQL работает в UTC', function () {
    expect(DB::selectOne('SELECT @@session.time_zone AS tz')->tz)->toBe('+00:00');
});

// ---------------------------------------------------------------- импорт

it('импорт переносит данные с преобразованиями из проекта', function () {
    import(makeExport())->assertExitCode(0);

    $teacher = User::find(IDS['teacher']);
    expect($teacher->email)->toBe('teacher@skillup.ru')
        ->and(password_verify('password123', $teacher->password_hash))->toBeTrue()
        ->and($teacher->totp_secret)->toBe('JBSWY3DPEHPK3PXP')
        ->and(DB::table('users')->where('id', $teacher->id)->value('totp_secret'))->not->toBe('JBSWY3DPEHPK3PXP')
        ->and($teacher->is_2fa_enabled)->toBeTrue()
        ->and($teacher->widgets)->toBe(['wx' => 1, 'news' => 0])
        ->and($teacher->toArray()['created_at'])->toBe('2026-10-14T21:30:54.014Z');

    expect(Question::orderBy('order_num')->pluck('prompt')->all())
        ->toBe(['Второй по id, первый по порядку', 'Первый по id, второй по порядку']);
    expect(Enrollment::first()->toArray()['enrolled_at'])->toBe('2026-10-15T09:00:00.123Z')
        ->and(VideoKey::first()->key_hex)->toBe(str_repeat('ab', 32))
        ->and(DB::table('activity_days')->value('day'))->toBe('2026-10-15');
});

it('ревью: JSON переносится без потерь — {} остаётся объектом, {"0":…} не становится списком', function () {
    import(makeExport())->assertExitCode(0);

    $type = fn (string $table, string $col, string $id) => DB::selectOne("SELECT JSON_TYPE({$col}) AS t FROM {$table} WHERE id = ?", [$id])->t;
    expect($type('quiz_submissions', 'answers_payload', 'bbbbbbbb-0000-4000-8000-000000000001'))->toBe('OBJECT')
        ->and($type('questions', 'payload', 'aaaaaaaa-0000-4000-8000-000000000001'))->toBe('OBJECT');

    $raw = json_decode(DB::table('quiz_submissions')->where('id', 'bbbbbbbb-0000-4000-8000-000000000002')->value('answers_payload'));
    expect($raw)->toBeInstanceOf(stdClass::class)
        ->and($raw->nested->x)->toBeInstanceOf(stdClass::class)
        ->and($raw->nested->y)->toBe([]);

    // И в ответе API модели пустой объект остаётся {}.
    expect(json_encode(QuizSubmission::find('bbbbbbbb-0000-4000-8000-000000000001')->toArray()['answers_payload']))->toBe('{}')
        ->and(json_encode(Question::find('aaaaaaaa-0000-4000-8000-000000000001')->toArray()['payload']))->toBe('{}');
});

it('импорт отказывается писать в непустую базу без --fresh, а с --fresh заменяет данные', function () {
    User::factory()->create(['email' => 'stray@example.com']);

    import(makeExport())->expectsOutputToContain('уже есть данные')->assertExitCode(1);
    expect(User::count())->toBe(1);

    import(makeExport(), ['--fresh' => true, '--force' => true])->assertExitCode(0);
    expect(User::where('email', 'stray@example.com')->exists())->toBeFalse()->and(User::count())->toBe(2);
});

it('email, совпадающие без учёта регистра, останавливают импорт', function () {
    $empty = ['courses' => '[]', 'modules' => '[]', 'lessons' => '[]', 'quizzes' => '[]', 'questions' => '[]', 'quiz_submissions' => '[]', 'enrollments' => '[]', 'video_keys' => '[]', 'activity_days' => '[]'];
    import(makeExport(['users' => [userRow(IDS['teacher'], 'Anna@x.ru'), userRow(IDS['student'], 'anna@x.ru')]] + $empty))
        ->expectsOutputToContain('совпадают без учёта регистра')
        ->assertExitCode(1);
    expect(User::count())->toBe(0);
});

it('ревью: «josé» и «jose» MySQL считает одним адресом — это ловится до загрузки', function () {
    $empty = ['courses' => '[]', 'modules' => '[]', 'lessons' => '[]', 'quizzes' => '[]', 'questions' => '[]', 'quiz_submissions' => '[]', 'enrollments' => '[]', 'video_keys' => '[]', 'activity_days' => '[]'];
    import(makeExport(['users' => [userRow(IDS['teacher'], 'josé@x.ru'), userRow(IDS['student'], 'jose@x.ru')]] + $empty))
        ->expectsOutputToContain('jose@x.ru и josé@x.ru')
        ->assertExitCode(1);
    expect(User::count())->toBe(0);
});

it('несовпадение числа строк с манифестом останавливает импорт', function () {
    import(makeExport([], ['users' => 3]))->expectsOutputToContain('users.json: строк 2, а в manifest.json 3')->assertExitCode(1);
});

it('ревью: файл, изменённый после выгрузки, не проходит проверку SHA-256', function () {
    $dir = makeExport();
    file_put_contents("{$dir}/courses.json", str_replace('Основы веб-разработки', 'Подменённый курс', file_get_contents("{$dir}/courses.json")));

    import($dir)->expectsOutputToContain('courses.json не совпадает с manifest.json по SHA-256')->assertExitCode(1);
    expect(User::count())->toBe(0);
});

it('колонка, которой нет в MySQL, останавливает импорт до загрузки', function () {
    $rows = json_decode(makeExportRows('courses'), true);
    $rows[0]['secret_field'] = 'x';
    import(makeExport(['courses' => $rows]))->expectsOutputToContain('courses: в MySQL нет колонок secret_field')->assertExitCode(1);
    expect(User::count())->toBe(0);
});

it('ошибка в середине загрузки откатывает всё, и в сообщении нет хэшей паролей и SQL с данными', function () {
    // Модуль ссылается на несуществующий курс: внешний ключ не даст его вставить.
    $dir = makeExport(['modules' => [['id' => IDS['module'], 'course_id' => '00000000-0000-4000-8000-000000000000', 'title' => 'Сирота', 'order_num' => 1]],
        'lessons' => '[]', 'quizzes' => '[]', 'questions' => '[]', 'quiz_submissions' => '[]', 'video_keys' => '[]']);

    $command = import($dir)->expectsOutputToContain('Перенос отменён, база не изменилась. Таблица modules')->assertExitCode(1);
    $command->doesntExpectOutputToContain('$2a$')->doesntExpectOutputToContain('insert into');
    $command->run();
    expect(User::count())->toBe(0)->and(Course::count())->toBe(0);
});

// ---------------------------------------------------------------- модели

it('модели: связи работают, даты в формате Node', function () {
    $teacher = User::factory()->teacher()->create();
    $course = $teacher->coursesTaught()->create(['title' => 'Курс', 'track' => 1]);
    $lesson = $course->modules()->create(['title' => 'М1', 'order_num' => 1])->lessons()->create(['title' => 'Урок']);

    expect($course->teacher->is($teacher))->toBeTrue()
        ->and($lesson->module->course->is($course))->toBeTrue()
        ->and($course->fresh()->toArray()['created_at'])->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/');
});

it('ревью: поля, которые в Node ставит только сервер, массово не присваиваются', function (string $model, array $attempt) {
    try {
        $instance = new $model($attempt);
    } catch (MassAssignmentException $exception) {
        // Модель целиком под защитой: попытка заполнить её из запроса — громкая ошибка. Это тоже защита.
        expect(true)->toBeTrue();

        return;
    }
    foreach ($attempt as $field => $value) {
        $actual = array_key_exists($field, $instance->getAttributes()) ? $instance->getAttributes()[$field] : '(нет)';
        expect($actual)->not->toBe($value, "поле {$field} присвоилось массово");
    }
})->with([
    'прогресс курса' => [Enrollment::class, ['progress' => 100, 'completed' => true, 'user_id' => 'x', 'course_id' => 'y']],
    'результат теста' => [QuizSubmission::class, ['score' => 100, 'passed' => true, 'answers_payload' => ['a' => 1]]],
    'оценка задания' => [AssignmentSubmission::class, ['status' => 'GRADED', 'score' => 100, 'feedback' => 'ok', 'graded_at' => '2026-10-17']],
    'видео урока' => [Lesson::class, ['video_status' => 'READY', 'hls_playlist_url' => 'x', 'video_url' => 'y', 'module_id' => 'm']],
    'эфир вебинара' => [Webinar::class, ['is_live' => true, 'room_name' => 'r', 'recording_s3_key' => 'k', 'course_id' => 'c']],
    'сертификат' => [Certificate::class, ['certificate_code' => 'X', 'pdf_s3_url' => 'u']],
    'решённая тема' => [ForumThread::class, ['is_resolved' => true, 'course_id' => 'c']],
]);

it('ревью: объект после create содержит те же поля и значения по умолчанию, что вернула бы БД', function () {
    $teacher = User::factory()->teacher()->create();
    $student = User::factory()->create();
    $course = $teacher->coursesTaught()->create(['title' => 'Курс']);
    $module = $course->modules()->create(['title' => 'М1', 'order_num' => 1]);
    $lesson = $module->lessons()->create(['title' => 'Урок']);
    $quiz = $lesson->quizzes()->create(['title' => 'Тест']);
    $assignment = $lesson->assignments()->create(['title' => 'Задание']);
    $enrollment = (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id]);
    $enrollment->save();
    $submission = $assignment->submissions()->make(['content' => 'Решение'])->forceFill(['student_id' => $student->id]);
    $submission->save();

    foreach ([$course, $module, $lesson, $quiz, $assignment, $enrollment, $submission] as $created) {
        expect($created->toArray())->toEqual($created->fresh()->toArray());
    }
    expect($enrollment->progress)->toBe(0)->and($enrollment->completed)->toBeFalse()
        ->and($lesson->video_status)->toBe('NONE')->and($quiz->passing_score)->toBe(70)
        ->and($submission->status)->toBe('SUBMITTED')->and($assignment->max_score)->toBe(100);
});

it('ревью: время со смещением сохраняется в UTC, как new Date() в Node', function () {
    $teacher = User::factory()->teacher()->create();
    $course = $teacher->coursesTaught()->create(['title' => 'Курс']);
    $webinar = $course->webinars()->make(['title' => 'В', 'start_time' => '2026-10-20T10:00:00+03:00', 'end_time' => '2026-10-20T11:30:00-05:00'])
        ->forceFill(['teacher_id' => $teacher->id, 'room_name' => 'r1']);
    $webinar->save();

    expect(DB::table('webinars')->where('id', $webinar->id)->value('start_time'))->toBe('2026-10-20 07:00:00.000')
        ->and($webinar->fresh()->toArray()['end_time'])->toBe('2026-10-20T16:30:00.000Z');
});

it('ревью: номер вопроса обязателен — без него вставка падает, а не даёт нули', function () {
    $teacher = User::factory()->teacher()->create();
    $quiz = $teacher->coursesTaught()->create(['title' => 'К'])->modules()->create(['title' => 'М', 'order_num' => 1])
        ->lessons()->create(['title' => 'У'])->quizzes()->create(['title' => 'Т']);

    expect(fn () => $quiz->questions()->create(['type' => 'OPEN_ANSWER', 'prompt' => 'Вопрос', 'payload' => []]))->toThrow(QueryException::class);
    $q = $quiz->questions()->create(['type' => 'OPEN_ANSWER', 'prompt' => 'Вопрос', 'payload' => [], 'order_num' => 1]);
    expect(json_encode($q->toArray()['payload']))->toBe('{}');
});

/** Строки таблицы из стандартной выгрузки (для точечных правок в тестах). */
function makeExportRows(string $table): string
{
    return file_get_contents(makeExport()."/{$table}.json");
}

// ---------------------------------------------------------------- перенос файлов

it('перенос файлов: только файлы из базы, без ключей HLS и запрещённых расширений, плейлист с относительным ключом, повтор ничего не меняет', function () {
    Storage::fake('skillup');
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $lesson = $lessons[0];
    $student = User::factory()->create();

    $old = sys_get_temp_dir().DIRECTORY_SEPARATOR.'old-storage-'.uniqid();
    foreach (["materials", "submissions", "certs", "videos/{$lesson->id}/hls"] as $dir) {
        mkdir($old.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $dir), 0777, true);
    }
    file_put_contents("$old/materials/1-doc.txt", 'материал');
    file_put_contents("$old/materials/2-unreferenced.txt", 'мусор тестового прогона');
    file_put_contents("$old/materials/3-evil.php", '<?php');
    file_put_contents("$old/submissions/s.txt", 'сдача');
    file_put_contents("$old/certs/c.pdf", '%PDF');
    file_put_contents("$old/videos/{$lesson->id}/source.mp4", 'видео');
    file_put_contents("$old/videos/{$lesson->id}/hls/segment_000.ts", 'ts');
    file_put_contents("$old/videos/{$lesson->id}/hls/enc.key", 'СЕКРЕТНЫЙ КЛЮЧ');
    file_put_contents("$old/videos/{$lesson->id}/hls/enc.keyinfo", 'http://localhost:5000/v1/videos/key/x');
    file_put_contents("$old/videos/{$lesson->id}/hls/index.m3u8", "#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI=\"http://localhost:5000/v1/videos/key/{$lesson->id}\",IV=0xAB\n#EXTINF:4,\nsegment_000.ts\n");

    DB::table('materials')->insert([
        ['id' => (string) \App\Support\Uuid7::make(), 'lesson_id' => $lesson->id, 'title' => 'ok', 'file_url' => '/storage/materials/1-doc.txt', 'mime_type' => 'text/plain', 'size_bytes' => 1, 'created_at' => now()],
        ['id' => (string) \App\Support\Uuid7::make(), 'lesson_id' => $lesson->id, 'title' => 'evil', 'file_url' => '/storage/materials/3-evil.php', 'mime_type' => 'text/plain', 'size_bytes' => 1, 'created_at' => now()],
        ['id' => (string) \App\Support\Uuid7::make(), 'lesson_id' => $lesson->id, 'title' => 'gone', 'file_url' => '/storage/materials/absent.txt', 'mime_type' => 'text/plain', 'size_bytes' => 1, 'created_at' => now()],
        ['id' => (string) \App\Support\Uuid7::make(), 'lesson_id' => $lesson->id, 'title' => 'traversal', 'file_url' => '/storage/materials/../../secret.txt', 'mime_type' => 'text/plain', 'size_bytes' => 1, 'created_at' => now()],
    ]);
    $lesson->forceFill(['video_s3_key' => "videos/{$lesson->id}/source.mp4", 'video_url' => "/storage/videos/{$lesson->id}/source.mp4", 'hls_playlist_url' => "/storage/videos/{$lesson->id}/hls/index.m3u8"])->save();

    $this->artisan('skillup:import-files', ['dir' => $old, '--dry-run' => true])->expectsOutputToContain('Проверка: перенесено 4')->assertExitCode(0);
    expect(Storage::disk('skillup')->allFiles())->toBe([]);

    $this->artisan('skillup:import-files', ['dir' => $old])->expectsOutputToContain('Готово: перенесено 4')->expectsOutputToContain('нет файла: materials/absent.txt')->assertExitCode(0);

    $disk = Storage::disk('skillup');
    expect($disk->get('materials/1-doc.txt'))->toBe('материал')->and($disk->exists('materials/2-unreferenced.txt'))->toBeFalse()
        ->and($disk->exists('materials/3-evil.php'))->toBeFalse()->and($disk->exists("videos/{$lesson->id}/hls/enc.key"))->toBeFalse()
        ->and($disk->exists("videos/{$lesson->id}/hls/enc.keyinfo"))->toBeFalse()->and($disk->exists("videos/{$lesson->id}/hls/segment_000.ts"))->toBeTrue()
        ->and($disk->get("videos/{$lesson->id}/hls/index.m3u8"))->toContain("URI=\"/v1/videos/key/{$lesson->id}\"")->not->toContain('localhost:5000')
        ->and($disk->get("videos/{$lesson->id}/source.mp4"))->toBe('видео');

    // Повтор: уже перенесённое не трогается.
    $this->artisan('skillup:import-files', ['dir' => $old])->expectsOutputToContain('перенесено 0, уже в хранилище 4')->assertExitCode(0);
    $this->artisan('skillup:import-files', ['dir' => $old.'-нет'])->expectsOutputToContain('Каталог не найден')->assertExitCode(1);
});
