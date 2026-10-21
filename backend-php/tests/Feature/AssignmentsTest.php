<?php

use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Material;
use App\Models\Notification;
use App\Models\User;
use App\Services\FileStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/*
 * Блок 2.5: задания, сдачи, материалы, загрузка файлов и раздача /storage.
 * Хелперы makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

beforeEach(fn () => Storage::fake('skillup'));

/** Курс с уроком и заданием; студент записан. */
function assignmentSetup(): array
{
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $assignment = $lessons[0]->assignments()->create(['title' => 'Задание', 'max_score' => 50]);

    return [$teacher, $course, $lessons[0], $student, $assignment];
}

function multipart(string $method, string $url, array $data, User $user)
{
    return test()->post($url, $data, bearer($user) + ['Accept' => 'application/json']);
}

// ---------------------------------------------------------------- задания

it('создание задания: владелец и админ, значения по умолчанию, уведомление записанным; студент и чужой преподаватель 403', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $enrolled = User::factory()->create();
    $stranger = User::factory()->create();
    enrollUser($enrolled, $course);
    $url = "/v1/lessons/{$lessons[0]->id}/assignments";

    $res = $this->postJson($url, ['title' => '  Сделать сайт  ', 'description' => 'Описание', 'maxScore' => 20, 'dueDate' => '2026-12-01T10:00:00Z'], bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['lessonId' => $lessons[0]->id, 'title' => 'Сделать сайт', 'description' => 'Описание', 'maxScore' => 20, 'dueDate' => '2026-12-01T10:00:00.000Z'])
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['id', 'lessonId', 'title', 'description', 'maxScore', 'dueDate', 'createdAt']);
    $defaults = $this->postJson($url, ['title' => 'Без полей', 'maxScore' => 0, 'dueDate' => null, 'description' => ''], bearer($teacher))->assertOk();
    expect($defaults->json())->toMatchArray(['maxScore' => 100, 'dueDate' => null, 'description' => null]);

    $note = Notification::query()->where('user_id', $enrolled->id)->first();
    expect($note)->type->toBe('ASSIGNMENT_NEW')->title->toBe('Новое задание: Сделать сайт')->body->toBe($lessons[0]->title)->link->toBe("/lessons/{$lessons[0]->id}")
        ->and(Notification::query()->where('user_id', $stranger->id)->count())->toBe(0)
        ->and(Notification::query()->where('user_id', $teacher->id)->count())->toBe(0);

    $this->postJson($url, ['title' => 'Админ'], bearer(User::factory()->admin()->create()))->assertOk();
    $this->postJson($url, ['title' => 'Чужой'], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson($url, ['title' => 'Студент'], bearer($enrolled))->assertStatus(403);
    $this->postJson('/v1/lessons/00000000-0000-4000-8000-000000000000/assignments', ['title' => 'У'], bearer($teacher))->assertStatus(404);
});

it('создание задания: пустое название — 400 с текстом Node; нецелый балл, чужие типы и неверная дата — 400, а не зависший запрос', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $url = "/v1/lessons/{$lessons[0]->id}/assignments";

    $this->postJson($url, ['title' => '   '], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Укажите название задания']);
    $this->postJson($url, [], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Укажите название задания']);
    foreach ([['maxScore' => 12.5], ['maxScore' => 1000001], ['dueDate' => 'не дата'], ['dueDate' => ['x']], ['description' => ['x']], ['title' => str_repeat('я', 256)]] as $bad) {
        $this->postJson($url, $bad + ['title' => 'Т'], bearer($teacher))->assertStatus(400);
    }
    // Как Number(maxScore) > 0 ? … : 100: мусор и отрицательные дают значение по умолчанию.
    foreach (['abc', -5, null, '', []] as $junk) {
        expect($this->postJson($url, ['title' => 'Т', 'maxScore' => $junk], bearer($teacher))->json('maxScore'))->toBe(100);
    }
    expect($this->postJson($url, ['title' => 'Т', 'maxScore' => '30'], bearer($teacher))->json('maxScore'))->toBe(30);
});

it('список заданий урока: записанный, владелец и админ видят с числом сдач; без записи 403; нет урока 404', function () {
    [$teacher, , $lesson, $student, $assignment] = assignmentSetup();
    $second = $lesson->assignments()->create(['title' => 'Второе']);
    $second->forceFill(['created_at' => now()->addMinute()])->save();
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $student->id, 'content' => 'x'])->save();

    $res = $this->getJson("/v1/lessons/{$lesson->id}/assignments", bearer($student))->assertOk();
    expect(array_column($res->json(), 'title'))->toBe(['Задание', 'Второе'])
        ->and($res->json('0._count'))->toBe(['submissions' => 1])->and($res->json('1._count'))->toBe(['submissions' => 0])
        ->and(array_keys($res->json('0')))->toEqualCanonicalizing(['id', 'lessonId', 'title', 'description', 'maxScore', 'dueDate', 'createdAt', '_count']);
    $this->getJson("/v1/lessons/{$lesson->id}/assignments", bearer($teacher))->assertOk();
    $this->getJson("/v1/lessons/{$lesson->id}/assignments", bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson("/v1/lessons/{$lesson->id}/assignments", bearer(User::factory()->create()))->assertStatus(403);
    $this->getJson("/v1/lessons/{$lesson->id}/assignments", bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->getJson('/v1/lessons/00000000-0000-4000-8000-000000000000/assignments', bearer($student))->assertStatus(404);
});

// ---------------------------------------------------------------- сдача

it('сдача текстом: 200, форма сдачи; повторная сдача сбрасывает оценку и обновляет время; моя сдача и null до неё', function () {
    [, , , $student, $assignment] = assignmentSetup();
    expect($this->getJson("/v1/assignments/{$assignment->id}/my-submission", bearer($student))->getContent())->toBe('null');

    $first = $this->postJson("/v1/assignments/{$assignment->id}/submit", ['content' => 'Мой ответ'], bearer($student))->assertOk();
    expect($first->json())->toMatchArray(['assignmentId' => $assignment->id, 'studentId' => $student->id, 'content' => 'Мой ответ', 'fileUrl' => null, 'status' => 'SUBMITTED', 'score' => null, 'feedback' => null, 'gradedAt' => null])
        ->and(array_keys($first->json()))->toEqualCanonicalizing(['id', 'assignmentId', 'studentId', 'content', 'fileUrl', 'status', 'score', 'feedback', 'submittedAt', 'gradedAt']);

    AssignmentSubmission::query()->whereKey($first->json('id'))->update(['status' => 'GRADED', 'score' => 40, 'feedback' => 'Хорошо', 'graded_at' => now(), 'submitted_at' => now()->subDay()]);
    $again = $this->postJson("/v1/assignments/{$assignment->id}/submit", ['content' => 'Новая версия'], bearer($student))->assertOk();
    expect($again->json('id'))->toBe($first->json('id'))
        ->and($again->json())->toMatchArray(['content' => 'Новая версия', 'status' => 'SUBMITTED', 'score' => null, 'feedback' => null, 'gradedAt' => null])
        ->and(strtotime($again->json('submittedAt')))->toBeGreaterThan(time() - 60)
        ->and(AssignmentSubmission::query()->where('student_id', $student->id)->count())->toBe(1);
    expect($this->getJson("/v1/assignments/{$assignment->id}/my-submission", bearer($student))->json('content'))->toBe('Новая версия');
});

it('сдача: нет задания 404, без записи 403, пусто 400, ответ не строка 400; пробельный текст с файлом допустим', function () {
    [, , , $student, $assignment] = assignmentSetup();
    $url = "/v1/assignments/{$assignment->id}/submit";

    $this->postJson('/v1/assignments/00000000-0000-4000-8000-000000000000/submit', ['content' => 'x'], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Задание не найдено']);
    $this->postJson($url, ['content' => 'x'], bearer(User::factory()->create()))->assertStatus(403);
    $this->postJson($url, [], bearer($student))->assertStatus(400)->assertExactJson(['error' => 'Добавьте текст ответа или файл']);
    $this->postJson($url, ['content' => '   '], bearer($student))->assertStatus(400);
    $this->postJson($url, ['content' => ['x']], bearer($student))->assertStatus(400);
    $this->postJson($url."?content=viaquery", [], bearer($student))->assertStatus(400);
    multipart('POST', $url, ['content' => '  ', 'file' => UploadedFile::fake()->createWithContent('a.txt', 'hi')], $student)->assertOk();
});

it('сдача с файлом: сохраняется в submissions/, ссылка подписана и открывается; пересдача удаляет прежний файл', function () {
    [, , , $student, $assignment] = assignmentSetup();
    $url = "/v1/assignments/{$assignment->id}/submit";

    $res = multipart('POST', $url, ['content' => 'смотрите файл', 'file' => UploadedFile::fake()->createWithContent('Отчёт 1.txt', 'первый')], $student)->assertOk();
    $raw = AssignmentSubmission::query()->whereKey($res->json('id'))->value('file_url');
    expect($raw)->toMatch('#^/storage/submissions/\d+-[a-z0-9]{8}-.+\.txt$#')
        ->and($res->json('fileUrl'))->toStartWith($raw.'?')->toContain('signature=')
        ->and(Storage::disk('skillup')->exists(substr($raw, strlen('/storage/'))))->toBeTrue();
    $this->get($res->json('fileUrl'))->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $old = substr($raw, strlen('/storage/'));

    $second = multipart('POST', $url, ['file' => UploadedFile::fake()->createWithContent('v2.txt', 'второй')], $student)->assertOk();
    $newRaw = AssignmentSubmission::query()->whereKey($second->json('id'))->value('file_url');
    expect($newRaw)->not->toBe($raw)->and(Storage::disk('skillup')->exists($old))->toBeFalse()
        ->and(Storage::disk('skillup')->exists(substr($newRaw, strlen('/storage/'))))->toBeTrue();
    // Текстовая пересдача файл не трогает.
    $third = $this->postJson($url, ['content' => 'без файла'], bearer($student))->assertOk();
    expect(AssignmentSubmission::query()->whereKey($third->json('id'))->value('file_url'))->toBe($newRaw);
});

it('сдача: запрещённые типы файлов — 400, файл не сохраняется', function () {
    [, , , $student, $assignment] = assignmentSetup();
    foreach (['shell.php', 'a.PHP', 'x.phtml', 'run.exe', 'report.php.txt', 'setup.bat'] as $name) {
        multipart('POST', "/v1/assignments/{$assignment->id}/submit", ['file' => UploadedFile::fake()->createWithContent($name, 'x')], $student)->assertStatus(400)->assertJsonPath('error', 'Этот тип файла загружать нельзя');
    }
    expect(Storage::disk('skillup')->allFiles())->toBe([])->and(AssignmentSubmission::query()->count())->toBe(0);
    // Обычные имена, в том числе с точками и кириллицей, проходят; в ключе остаётся безопасное имя.
    multipart('POST', "/v1/assignments/{$assignment->id}/submit", ['file' => UploadedFile::fake()->createWithContent('../../Курсовая работа.v2.docx', 'x')], $student)->assertOk();
    expect(Storage::disk('skillup')->allFiles()[0])->toMatch('#^submissions/[0-9]+-[a-z0-9]{8}-[A-Za-z0-9._-]+$#')->not->toContain('..');
});

// ---------------------------------------------------------------- проверка

it('оценка: владелец и админ; зажимается в [0, maxScore]; мусор — 0; отзыв; уведомление студенту; повторная оценка', function () {
    [$teacher, , $lesson, $student, $assignment] = assignmentSetup(); // maxScore 50
    $sub = (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $student->id, 'content' => 'x']);
    $sub->save();
    $url = "/v1/submissions/{$sub->id}/grade";

    $res = $this->postJson($url, ['score' => 45, 'feedback' => 'Отлично'], bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['score' => 45, 'feedback' => 'Отлично', 'status' => 'GRADED'])->and($res->json('gradedAt'))->not->toBeNull();
    $note = Notification::query()->where('user_id', $student->id)->where('type', 'ASSIGNMENT_GRADED')->first();
    expect($note)->title->toBe('Задание проверено: Задание')->body->toBe('Оценка: 45/50. Отзыв: Отлично')->link->toBe("/lessons/{$lesson->id}");

    expect($this->postJson($url, ['score' => 999], bearer($teacher))->json('score'))->toBe(50)
        ->and($this->postJson($url, ['score' => -7], bearer($teacher))->json('score'))->toBe(0)
        ->and($this->postJson($url, ['score' => 'abc'], bearer($teacher))->json('score'))->toBe(0)
        ->and($this->postJson($url, ['score' => null], bearer($teacher))->json('score'))->toBe(0)
        ->and($this->postJson($url, ['score' => '12'], bearer($teacher))->json('score'))->toBe(12)
        ->and($this->postJson($url, ['score' => 7.5], bearer($teacher))->json('score'))->toBe(8)
        ->and($this->postJson($url, ['score' => true], bearer($teacher))->json('score'))->toBe(1)
        ->and($this->postJson($url, ['score' => 10, 'feedback' => ''], bearer($teacher))->json('feedback'))->toBeNull();
    expect(Notification::query()->where('user_id', $student->id)->latest('created_at')->value('body'))->toBe('Оценка: 10/50');

    $this->postJson($url, ['score' => 1], bearer(User::factory()->admin()->create()))->assertOk();
    $this->postJson($url, ['score' => 1], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson($url, ['score' => 1], bearer($student))->assertStatus(403);
    $this->postJson($url, ['score' => 1, 'feedback' => ['x']], bearer($teacher))->assertStatus(400);
    $this->postJson('/v1/submissions/00000000-0000-4000-8000-000000000000/grade', ['score' => 1], bearer($teacher))->assertStatus(404)->assertExactJson(['error' => 'Сдача не найдена']);
});

it('задания курса со сдачами: владелец и админ; чужой преподаватель 403 (R6); email студента, порядок, подписанные файлы', function () {
    [$teacher, $course, $lesson, $student, $assignment] = assignmentSetup();
    $other = User::factory()->create(['full_name' => 'Второй']);
    enrollUser($other, $course);
    $first = (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $student->id, 'content' => 'a', 'file_url' => '/storage/submissions/1-abcdefgh-a.txt']);
    $first->save();
    $first->forceFill(['submitted_at' => now()->subHour()])->save();
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $other->id, 'content' => 'b'])->save();

    $res = $this->getJson("/v1/courses/{$course->id}/assignments", bearer($teacher))->assertOk();
    expect($res->json('0.lesson'))->toBe(['id' => $lesson->id, 'title' => $lesson->title])
        ->and(array_column($res->json('0.submissions'), 'content'))->toBe(['b', 'a'])
        ->and($res->json('0.submissions.0.student'))->toBe(['id' => $other->id, 'fullName' => 'Второй', 'email' => $other->email])
        ->and($res->json('0.submissions.1.fileUrl'))->toContain('signature=')
        ->and(array_keys($res->json('0.submissions.1')))->toEqualCanonicalizing(['id', 'assignmentId', 'studentId', 'content', 'fileUrl', 'status', 'score', 'feedback', 'submittedAt', 'gradedAt', 'student']);
    $this->getJson("/v1/courses/{$course->id}/assignments", bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson("/v1/courses/{$course->id}/assignments", bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->getJson("/v1/courses/{$course->id}/assignments", bearer($student))->assertStatus(403);
    $this->getJson('/v1/courses/00000000-0000-4000-8000-000000000000/assignments', bearer($teacher))->assertStatus(404);
});

it('мои задания: курсы с записью, своя сдача (массив из одного), новые первыми; чужих сдач нет', function () {
    [$teacher, $course, $lesson, $student, $assignment] = assignmentSetup();
    $newer = $lesson->assignments()->create(['title' => 'Новее']);
    $newer->forceFill(['created_at' => now()->addMinute()])->save();
    $foreign = makeCourseWithLessons($teacher, 1)[2][0]->assignments()->create(['title' => 'Не мой курс']);
    $rival = User::factory()->create();
    enrollUser($rival, $course);
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $rival->id, 'content' => 'чужая'])->save();
    (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $student->id, 'content' => 'моя'])->save();

    $res = $this->getJson('/v1/me/assignments', bearer($student))->assertOk();
    expect(array_column($res->json(), 'title'))->toBe(['Новее', 'Задание'])
        ->and($res->json('0.submissions'))->toBe([])
        ->and(array_column($res->json('1.submissions'), 'content'))->toBe(['моя'])
        ->and($res->json('0.lesson'))->toBe(['id' => $lesson->id, 'title' => $lesson->title])
        ->and($res->getContent())->not->toContain('чужая');
    $this->getJson('/v1/me/assignments', bearer($teacher))->assertOk()->assertExactJson([]);
});

it('удаление задания: владелец и админ; сдачи и файлы удаляются; нет задания 404; чужой 403', function () {
    [$teacher, , , $student, $assignment] = assignmentSetup();
    multipart('POST', "/v1/assignments/{$assignment->id}/submit", ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $student)->assertOk();
    expect(Storage::disk('skillup')->allFiles())->toHaveCount(1);

    $this->deleteJson("/v1/assignments/{$assignment->id}", [], bearer($student))->assertStatus(403);
    $this->deleteJson("/v1/assignments/{$assignment->id}", [], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->deleteJson("/v1/assignments/{$assignment->id}", [], bearer($teacher))->assertOk()->assertExactJson(['ok' => true]);
    expect(Assignment::query()->count())->toBe(0)->and(AssignmentSubmission::query()->count())->toBe(0)->and(Storage::disk('skillup')->allFiles())->toBe([]);
    $this->deleteJson("/v1/assignments/{$assignment->id}", [], bearer($teacher))->assertStatus(404);
});

// ---------------------------------------------------------------- материалы

it('материалы: загрузка владельцем, список с подписанной ссылкой, тип определяется по файлу; студент 403, без файла 400', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $url = "/v1/lessons/{$lessons[0]->id}/materials";

    $res = multipart('POST', $url, ['title' => '  Конспект  ', 'file' => UploadedFile::fake()->createWithContent('notes.txt', 'Привет, мир')], $teacher)->assertOk();
    expect($res->json())->toMatchArray(['lessonId' => $lessons[0]->id, 'title' => 'Конспект', 'mimeType' => 'text/plain', 'sizeBytes' => strlen('Привет, мир')])
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['id', 'lessonId', 'title', 'fileUrl', 'mimeType', 'sizeBytes', 'createdAt'])
        ->and($res->json('fileUrl'))->toMatch('#^/storage/materials/\d+-[a-z0-9]{8}-notes\.txt\?expires=\d+&signature=[a-f0-9]+$#');
    // Без названия — имя файла; тип по содержимому, а не по заявленному клиентом.
    $second = multipart('POST', $url, ['file' => UploadedFile::fake()->createWithContent('script.js', "<?xml version=\"1.0\"?><svg xmlns=\"http://www.w3.org/2000/svg\"/>")], $teacher)->assertOk();
    expect($second->json('title'))->toBe('script.js');

    $list = $this->getJson($url, bearer($student))->assertOk();
    expect($list->json())->toHaveCount(2)->and(array_column($list->json(), 'title'))->toContain('Конспект', 'script.js');
    $this->get($list->json('0.fileUrl'))->assertOk();

    multipart('POST', $url, ['title' => 'x', 'file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $student)->assertStatus(403);
    multipart('POST', $url, ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], User::factory()->teacher()->create())->assertStatus(403);
    multipart('POST', $url, ['title' => 'без файла'], $teacher)->assertStatus(400)->assertExactJson(['error' => 'Файл не загружен']);
    multipart('POST', $url, ['file' => UploadedFile::fake()->createWithContent('evil.php', '<?php')], $teacher)->assertStatus(400);
    multipart('POST', '/v1/lessons/00000000-0000-4000-8000-000000000000/materials', ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $teacher)->assertStatus(404);
    expect(Material::query()->count())->toBe(2)->and(Storage::disk('skillup')->allFiles())->toHaveCount(2);
});

it('материалы: список — записанным, владельцу и админу (R7); удаление убирает строку и файл; чужой 403, нет материала 404', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $material = multipart('POST', "/v1/lessons/{$lessons[0]->id}/materials", ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $teacher)->json();

    $this->getJson("/v1/lessons/{$lessons[0]->id}/materials", bearer(User::factory()->create()))->assertStatus(403);
    $this->getJson("/v1/lessons/{$lessons[0]->id}/materials", bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->getJson("/v1/lessons/{$lessons[0]->id}/materials", bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson('/v1/lessons/00000000-0000-4000-8000-000000000000/materials', bearer($student))->assertStatus(404);

    $this->deleteJson("/v1/materials/{$material['id']}", [], bearer($student))->assertStatus(403);
    $this->deleteJson("/v1/materials/{$material['id']}", [], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->deleteJson("/v1/materials/{$material['id']}", [], bearer($teacher))->assertOk()->assertExactJson(['ok' => true]);
    expect(Material::query()->count())->toBe(0)->and(Storage::disk('skillup')->allFiles())->toBe([]);
    $this->deleteJson("/v1/materials/{$material['id']}", [], bearer($teacher))->assertStatus(404)->assertExactJson(['error' => 'Материал не найден']);
});

// ---------------------------------------------------------------- раздача /storage

it('/storage: подпись открывает файл без токена; истёкшая и подделанная подписи, чужой путь — нет', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $material = multipart('POST', "/v1/lessons/{$lessons[0]->id}/materials", ['file' => UploadedFile::fake()->createWithContent('a.txt', 'секрет')], $teacher)->json();
    $link = $material['fileUrl'];

    $this->get($link)->assertOk();
    expect($this->get($link)->streamedContent() ?: file_get_contents(Storage::disk('skillup')->path(substr(parse_url($link, PHP_URL_PATH), 9))))->toBe('секрет');
    $this->get(strtok($link, '?'))->assertStatus(401);
    // Подделанная, чужая и истёкшая подпись — понятный отказ «обновите страницу», а не пустой 401.
    $this->get($link.'0')->assertStatus(403)->assertJsonPath('error', 'Ссылка на файл устарела или повреждена: обновите страницу');
    $this->get(str_replace('materials/', 'submissions/', $link))->assertStatus(403);

    $this->travel(2)->hours(); // срок жизни ссылки — 3 часа
    $this->get($link)->assertOk();
    $this->travel(2)->hours();
    $this->get($link)->assertStatus(403);
    $this->travelBack();
});

it('/storage: по токену — материал записанному, владельцу, админу; чужому 403; без токена 401; битый токен 403', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $material = multipart('POST', "/v1/lessons/{$lessons[0]->id}/materials", ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $teacher)->json();
    $path = strtok($material['fileUrl'], '?');

    $this->get($path, bearer($student))->assertOk();
    $this->get($path, bearer($teacher))->assertOk();
    $this->get($path, bearer(User::factory()->admin()->create()))->assertOk();
    $this->get($path, bearer(User::factory()->create()))->assertStatus(403);
    $this->get($path, bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->get($path)->assertStatus(401);
    $this->get($path, ['Authorization' => 'Bearer not-a-jwt'])->assertStatus(403);
    $this->get('/storage/materials/nope.txt', bearer($student))->assertStatus(403); // файла нет в базе: доступа нет
    expect(Storage::disk('skillup')->put('misc/x.txt', 'x'))->toBeTrue();
    $this->get('/storage/misc/x.txt', bearer($student))->assertStatus(403);
    $this->get('/storage/misc/x.txt', bearer(User::factory()->admin()->create()))->assertOk();
});

it('/storage: файл сдачи — автору, владельцу курса и админу; другой студент 403', function () {
    [$teacher, , , $student, $assignment] = assignmentSetup();
    $sub = multipart('POST', "/v1/assignments/{$assignment->id}/submit", ['file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $student)->json();
    $path = strtok($sub['fileUrl'], '?');
    $rival = User::factory()->create();
    enrollUser($rival, Assignment::query()->find($assignment->id)->lesson->module->course);

    $this->get($path, bearer($student))->assertOk();
    $this->get($path, bearer($teacher))->assertOk();
    $this->get($path, bearer(User::factory()->admin()->create()))->assertOk();
    $this->get($path, bearer($rival))->assertStatus(403);
    $this->get($path, bearer(User::factory()->teacher()->create()))->assertStatus(403);
});

it('/storage: сертификаты открыты, выход из каталога и мусорные пути — 404, нет файла 404', function () {
    Storage::disk('skillup')->put('certificates/abc.pdf', '%PDF-1.4');
    Storage::disk('skillup')->put('certs/x.txt', 'x');
    Storage::disk('skillup')->put('secret.txt', 'тайна');
    $this->get('/storage/certificates/abc.pdf')->assertOk();
    $this->get('/storage/certs/x.txt')->assertOk();

    foreach (['/storage/certificates/../secret.txt', '/storage/certificates/%2e%2e/secret.txt', '/storage/certs/..%2fsecret.txt', '/storage/certs//x.txt', '/storage/certs/x%00.txt', '/storage/certs/..%5csecret.txt'] as $url) {
        expect($this->get($url)->status())->toBeIn([404, 401, 403]);
        expect($this->get($url)->getContent())->not->toContain('тайна');
    }
    $this->get('/storage/certificates/missing.pdf')->assertStatus(404);
});

it('/storage: потоковая отдача с Range (нужна плееру); html и svg отдаются вложением, а не в браузере', function () {
    Storage::disk('skillup')->put('certificates/video.bin', str_repeat('0123456789', 100));
    $partial = $this->get('/storage/certificates/video.bin', ['Range' => 'bytes=10-19']);
    $partial->assertStatus(206)->assertHeader('Content-Range', 'bytes 10-19/1000');
    expect($partial->streamedContent())->toBe('0123456789');

    Storage::disk('skillup')->put('certs/page.html', '<script>alert(1)</script>');
    Storage::disk('skillup')->put('certs/pic.png', "\x89PNG\r\n\x1a\n");
    $html = $this->get('/storage/certs/page.html');
    expect($html->headers->get('Content-Disposition'))->toStartWith('attachment')
        ->and($html->headers->get('X-Content-Type-Options'))->toBe('nosniff');
    expect($this->get('/storage/certs/pic.png')->headers->get('Content-Disposition'))->toStartWith('inline');
});

// ---------------------------------------------------------------- исправления по ревью блока 2.5

it('срок сдачи: только настоящая дата ISO 8601 с годом от 1970; мусор, относительные слова и невозможные даты — 400', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $url = "/v1/lessons/{$lessons[0]->id}/assignments";

    foreach (['0000-00-00', '-0001-01-01', '99999-01-01', '2020-02-30', 'tomorrow', 'next friday', '@99999999999999', '1960-01-01', '2026-13-01', 1800000000000, ['x']] as $bad) {
        $this->postJson($url, ['title' => 'Т', 'dueDate' => $bad], bearer($teacher))->assertStatus(400);
    }
    foreach (['2026-12-01' => '2026-12-01T00:00:00.000Z', '2026-12-01T10:30' => '2026-12-01T07:30:00.000Z', '2026-12-01T10:30:15+03:00' => '2026-12-01T07:30:15.000Z', '2026-12-01 10:00:00.123Z' => '2026-12-01T10:00:00.123Z'] as $in => $out) {
        expect($this->postJson($url, ['title' => 'Т', 'dueDate' => $in], bearer($teacher))->assertOk()->json('dueDate'))->toBe($out);
    }
});

it('строка "0" — обычный текст, как в JS: описание, ответ и отзыв сохраняются', function () {
    [$teacher, , $lesson, $student, $assignment] = assignmentSetup();

    expect($this->postJson("/v1/lessons/{$lesson->id}/assignments", ['title' => 'Т', 'description' => '0'], bearer($teacher))->json('description'))->toBe('0');
    $sub = $this->postJson("/v1/assignments/{$assignment->id}/submit", ['content' => '0'], bearer($student))->assertOk();
    expect($sub->json('content'))->toBe('0');
    expect($this->postJson("/v1/submissions/{$sub->json('id')}/grade", ['score' => 5, 'feedback' => '0'], bearer($teacher))->json('feedback'))->toBe('0');
    expect(Notification::query()->where('type', 'ASSIGNMENT_GRADED')->value('body'))->toBe('Оценка: 5/50. Отзыв: 0');
    // Настоящие «ложные» значения по-прежнему пусты.
    expect($this->postJson("/v1/lessons/{$lesson->id}/assignments", ['title' => 'Т', 'description' => 0], bearer($teacher))->json('description'))->toBeNull();
});

it('невалидный UTF-8 в полях формы — 400, а не 500; файл и строка не остаются', function () {
    [$teacher, , $lesson, $student, $assignment] = assignmentSetup();
    $bad = "\xff\xfe\xc3(";

    multipart('POST', "/v1/assignments/{$assignment->id}/submit", ['content' => $bad, 'file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $student)->assertStatus(400);
    expect(AssignmentSubmission::query()->count())->toBe(0)->and(Storage::disk('skillup')->allFiles())->toBe([]);
    multipart('POST', "/v1/lessons/{$lesson->id}/materials", ['title' => $bad, 'file' => UploadedFile::fake()->createWithContent('a.txt', 'x')], $teacher)->assertStatus(400);
    expect(Material::query()->count())->toBe(0)->and(Storage::disk('skillup')->allFiles())->toBe([]);
});

it('/storage: каталог под ключом — 404, а не 500', function () {
    Storage::disk('skillup')->makeDirectory('certificates/sub');
    Storage::disk('skillup')->makeDirectory('materials');
    $this->get('/storage/certificates/sub')->assertStatus(404);
    $this->get('/storage/materials', bearer(User::factory()->admin()->create()))->assertStatus(404);
});

it('S3: при STORAGE_DRIVER=s3 диск skillup строится на S3 и раздача идёт редиректом на короткую подписанную ссылку', function () {
    config(['filesystems.disks.skillup' => [
        'driver' => 's3', 'key' => 'k', 'secret' => 's', 'region' => 'us-east-1', 'bucket' => 'skillup',
        'endpoint' => 'http://minio.test:9000', 'use_path_style_endpoint' => true, 'visibility' => 'private', 'throw' => false,
    ]]);
    Storage::forgetDisk('skillup');
    expect(FileStorage::isLocal())->toBeFalse();
    $url = Storage::disk('skillup')->temporaryUrl('materials/a.txt', now()->addMinutes(5));
    expect($url)->toStartWith('http://minio.test:9000/skillup/materials/a.txt?')->toContain('X-Amz-Signature=')->toMatch('/X-Amz-Expires=(299|300)\b/'); // SDK считает срок в целых секундах: на границе секунды 299
    Storage::forgetDisk('skillup');
});
