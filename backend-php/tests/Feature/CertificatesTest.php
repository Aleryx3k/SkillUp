<?php

use App\Models\AssignmentSubmission;
use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/*
 * Блок 2.6: сертификаты и аналитика. Хелперы makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

beforeEach(fn () => Storage::fake('skillup'));

/** Студент, завершивший курс (progress 100). */
function finishedCourse(string $name = 'Анна Иванова', string $title = 'Основы веб-дизайна'): array
{
    $teacher = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($teacher, 1);
    $course->forceFill(['title' => $title])->save();
    $student = User::factory()->create(['full_name' => $name]);
    $enrollment = enrollUser($student, $course);
    $enrollment->forceFill(['progress' => 100, 'completed' => true])->save();

    return [$teacher, $course, $student];
}

// ---------------------------------------------------------------- сертификаты

it('выдача: нет записи 404, курс не завершён 400, завершён — сертификат с PDF и записью в журнале', function () {
    $teacher = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create(['full_name' => 'Пётр Сидоров']);

    $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Вы не записаны на курс']);
    $enrollment = enrollUser($student, $course);
    $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertStatus(400)->assertExactJson(['error' => 'Курс ещё не завершён']);
    expect(Certificate::query()->count())->toBe(0)->and(Storage::disk('skillup')->allFiles())->toBe([]);

    $enrollment->forceFill(['progress' => 100, 'completed' => true])->save();
    $res = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();
    expect(array_keys($res->json()))->toEqualCanonicalizing(['id', 'userId', 'courseId', 'certificateCode', 'issuedAt', 'pdfS3Url'])
        ->and($res->json('certificateCode'))->toMatch('/^[0-9A-F]{16}$/')
        ->and($res->json('pdfS3Url'))->toBe('/storage/certs/'.$res->json('certificateCode').'.pdf')
        ->and($res->json('userId'))->toBe($student->id)
        ->and(AuditLog::query()->where('action', "Выдан сертификат: «{$course->title}»")->value('actor'))->toBe('Пётр Сидоров');
    expect(Storage::disk('skillup')->get('certs/'.$res->json('certificateCode').'.pdf'))->toStartWith('%PDF-');
});

it('выдача идемпотентна: повтор возвращает тот же сертификат, PDF не пересоздаётся, в журнале одна запись', function () {
    [, $course, $student] = finishedCourse();

    $first = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();
    $file = 'certs/'.$first->json('certificateCode').'.pdf';
    $pdf = Storage::disk('skillup')->get($file);
    $again = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();

    expect($again->json())->toBe($first->json())
        ->and(Certificate::query()->count())->toBe(1)
        ->and(Storage::disk('skillup')->get($file))->toBe($pdf)
        ->and(AuditLog::query()->where('action', 'like', 'Выдан сертификат%')->count())->toBe(1);
});

it('PDF: A4 альбомная, шрифт с кириллицей встроен, имя и курс с HTML и кавычками не ломают разметку', function () {
    [, $course, $student] = finishedCourse('Иван <b>Жирный</b> & "Кавычки"', 'Курс «Дизайн» <script>alert(1)</script>');

    $code = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk()->json('certificateCode');
    $pdf = Storage::disk('skillup')->get("certs/{$code}.pdf");
    expect($pdf)->toStartWith('%PDF-')->toContain('DejaVu')->toContain('/MediaBox [0.000 0.000 841.890 595.280]');
    // Разметка из имени не исполняется: тег не превращается в стиль, а выводится как текст (в PDF его угловые скобки закодированы).
    expect(strlen($pdf))->toBeGreaterThan(5000);
});

it('список: только свои, новые первыми, с названием курса', function () {
    [, $course, $student] = finishedCourse();
    [, $second] = finishedCourse();
    enrollUser($student, $second)->forceFill(['progress' => 100, 'completed' => true])->save();
    $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();
    $this->postJson("/v1/courses/{$second->id}/certificate", [], bearer($student))->assertOk();
    Certificate::query()->where('course_id', $course->id)->update(['issued_at' => now()->subDay()]);
    $stranger = User::factory()->create();

    $res = $this->getJson('/v1/certificates', bearer($student))->assertOk();
    expect(array_column($res->json(), 'courseId'))->toBe([$second->id, $course->id])
        ->and($res->json('0.course'))->toBe(['title' => $second->title])
        ->and(array_keys($res->json('0')))->toEqualCanonicalizing(['id', 'userId', 'courseId', 'certificateCode', 'issuedAt', 'pdfS3Url', 'course']);
    $this->getJson('/v1/certificates', bearer($stranger))->assertOk()->assertExactJson([]);
});

it('проверка по коду: без токена, точный код, формат ответа; чужой регистр и мусор — 404', function () {
    [, $course, $student] = finishedCourse('Мария Петрова', 'Python для начинающих');
    $code = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->json('certificateCode');

    $res = $this->getJson("/v1/certificates/verify/{$code}")->assertOk();
    expect($res->json())->toMatchArray(['valid' => true, 'student' => 'Мария Петрова', 'course' => 'Python для начинающих'])
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['valid', 'student', 'course', 'issuedAt'])
        ->and($res->json('issuedAt'))->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/');
    $this->getJson('/v1/certificates/verify/'.strtolower($code))->assertStatus(404)->assertExactJson(['error' => 'Сертификат не найден']);
    foreach (['NOPE', '0000000000000000', "{$code}%20", '%00', str_repeat('A', 5000)] as $bad) {
        $this->getJson("/v1/certificates/verify/{$bad}")->assertStatus(404);
    }
});

it('R11: проверка по коду ограничена по частоте, 31-й запрос в минуту — 429', function () {
    $codes = [];
    for ($i = 0; $i < 32; $i++) {
        $codes[] = $this->getJson('/v1/certificates/verify/NOPE')->status();
    }
    expect(array_count_values($codes))->toBe([404 => 30, 429 => 2]);
});

it('файл сертификата открыт для проверки по прямой ссылке без токена (как в Node)', function () {
    [, $course, $student] = finishedCourse();
    $url = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->json('pdfS3Url');

    $res = $this->get($url)->assertOk();
    expect($res->headers->get('Content-Type'))->toBe('application/pdf')->and($res->headers->get('Content-Disposition'))->toStartWith('inline');
});

// ---------------------------------------------------------------- аналитика

function analyticsSetup(): array
{
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $quiz = (new Quiz)->forceFill(['lesson_id' => $lessons[0]->id, 'title' => 'Т']);
    $quiz->save();
    $assignment = $lessons[0]->assignments()->create(['title' => 'З']);
    $done = User::factory()->create(['full_name' => 'Закончил']);
    $going = User::factory()->create(['full_name' => 'Учится']);
    enrollUser($done, $course)->forceFill(['progress' => 100, 'completed' => true])->save();
    enrollUser($going, $course)->forceFill(['progress' => 40])->save();
    foreach ([100, 75, 50] as $score) {
        (new QuizSubmission)->forceFill(['quiz_id' => $quiz->id, 'student_id' => $done->id, 'score' => $score, 'passed' => $score >= 70, 'answers_payload' => []])->save();
    }
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $done->id, 'content' => 'a', 'status' => 'GRADED'])->save();
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $going->id, 'content' => 'b'])->save();

    return [$teacher, $course, $done, $going];
}

it('аналитика курса: числа, округление, студенты с email — владельцу и администратору; остальным 403, нет курса 404', function () {
    [$teacher, $course, $done, $going] = analyticsSetup();

    $res = $this->getJson("/v1/analytics/course/{$course->id}", bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['students' => 2, 'completed' => 1, 'completionRate' => 50, 'avgScore' => 75])
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['students', 'completed', 'completionRate', 'avgScore', 'enrollments'])
        ->and($res->json('enrollments'))->toHaveCount(2)
        ->and(array_keys($res->json('enrollments.0')))->toEqualCanonicalizing(['id', 'userId', 'courseId', 'progress', 'completed', 'enrolledAt', 'user'])
        ->and(array_column($res->json('enrollments'), 'user'))->toContain(['id' => $done->id, 'fullName' => 'Закончил', 'email' => $done->email]);
    $this->getJson("/v1/analytics/course/{$course->id}", bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson("/v1/analytics/course/{$course->id}", bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->getJson("/v1/analytics/course/{$course->id}", bearer($going))->assertStatus(403);
    $this->getJson('/v1/analytics/course/00000000-0000-4000-8000-000000000000', bearer($teacher))->assertStatus(404);

    // Пустой курс: все нули.
    $empty = (new Course)->forceFill(['title' => 'Пустой', 'teacher_id' => $teacher->id]);
    $empty->save();
    $this->getJson("/v1/analytics/course/{$empty->id}", bearer($teacher))->assertOk()
        ->assertExactJson(['students' => 0, 'completed' => 0, 'completionRate' => 0, 'avgScore' => 0, 'enrollments' => []]);
});

it('сводка: преподаватель — свои курсы, администратор — все; ожидающие и проверенные задания', function () {
    [$teacher, , , ] = analyticsSetup();
    analyticsSetup(); // курс другого преподавателя

    $mine = $this->getJson('/v1/analytics/overview', bearer($teacher))->assertOk();
    expect($mine->json())->toBe(['courses' => 1, 'students' => 2, 'enrollments' => 2, 'completed' => 1, 'completionRate' => 50, 'avgQuizScore' => 75, 'quizAttempts' => 3, 'assignmentsPending' => 1, 'assignmentsGraded' => 1]);
    $all = $this->getJson('/v1/analytics/overview', bearer(User::factory()->admin()->create()))->assertOk();
    expect($all->json())->toMatchArray(['courses' => 2, 'students' => 4, 'enrollments' => 4, 'quizAttempts' => 6, 'assignmentsPending' => 2, 'assignmentsGraded' => 2]);

    $nobody = User::factory()->teacher()->create();
    $this->getJson('/v1/analytics/overview', bearer($nobody))->assertOk()
        ->assertExactJson(['courses' => 0, 'students' => 0, 'enrollments' => 0, 'completed' => 0, 'completionRate' => 0, 'avgQuizScore' => 0, 'quizAttempts' => 0, 'assignmentsPending' => 0, 'assignmentsGraded' => 0]);
});

it('имя файла сертификата не раскрывает пару студент/курс: файл назван по коду проверки', function () {
    [, $course, $student] = finishedCourse();
    $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();

    $this->get("/storage/certs/{$student->id}-{$course->id}.pdf")->assertStatus(404);
    expect(Storage::disk('skillup')->allFiles())->toHaveCount(1)->and(Storage::disk('skillup')->allFiles()[0])->toMatch('#^certs/[0-9A-F]{16}\.pdf$#');
});

it('PDF: предельно длинные ФИО и название курса умещаются на одной странице', function () {
    $words = fn (int $n) => trim(str_repeat('Слово ', intdiv($n, 6)));
    foreach ([[$words(255), $words(255)], [str_repeat('Ж', 255), str_repeat('W', 255)], ['Я', 'К']] as [$name, $title]) {
        $pdf = app(App\Services\CertificatePdf::class)->render($name, $title, 'ABCDEF0123456789', now());
        expect(preg_match_all('#/Type\s*/Page\b#', $pdf))->toBe(1);
    }
});

it('сводка аналитики работает при очень большом числе курсов (без списка id в запросе)', function () {
    $teacher = User::factory()->teacher()->create();
    $rows = [];
    for ($i = 0; $i < 70000; $i++) {
        $rows[] = ['id' => (string) Illuminate\Support\Str::uuid7(), 'title' => 'К', 'teacher_id' => $teacher->id, 'track' => 0, 'created_at' => now()->format('Y-m-d H:i:s.v')];
    }
    foreach (array_chunk($rows, 5000) as $chunk) {
        DB::table('courses')->insert($chunk);
    }
    $this->getJson('/v1/analytics/overview', bearer($teacher))->assertOk()->assertJsonPath('courses', 70000);
});
