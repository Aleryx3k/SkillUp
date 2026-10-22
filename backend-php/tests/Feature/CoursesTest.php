<?php

use App\Models\AuditLog;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\ForumPost;
use App\Models\ForumThread;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\User;
use App\Models\Webinar;
use App\Services\QuizPublic;
use Illuminate\Support\Facades\DB;

/*
 * Блок 2.3: курсы, модули, уроки, запись, прогресс, форум, расписание.
 * Перенос backend/tests/courses.test.ts + осознанные отличия из docs/PHP_DESIGN.md (R5, R7).
 */

function makeCourse(User $teacher, string $title = 'Курс'): Course
{
    $course = (new Course)->forceFill(['title' => $title, 'teacher_id' => $teacher->id]);
    $course->save();

    return $course;
}

/** Курс с модулем и $lessons уроками (по порядку 1..N). */
function makeCourseWithLessons(User $teacher, int $lessons = 2): array
{
    $course = makeCourse($teacher);
    $module = $course->modules()->create(['title' => 'Модуль', 'order_num' => 1]);
    $items = [];
    for ($i = 1; $i <= $lessons; $i++) {
        $items[] = $module->lessons()->create(['title' => "Урок {$i}", 'content' => "Текст {$i}", 'order_num' => $i]);
    }

    return [$course, $module, $items];
}

function enrollUser(User $user, Course $course): Enrollment
{
    $e = (new Enrollment)->forceFill(['user_id' => $user->id, 'course_id' => $course->id]);
    $e->save();

    return $e;
}

// ---------------------------------------------------------------- курсы

it('каталог: без токена 401; курсы новые первыми с преподавателем, модулями, уроками по порядку и _count', function () {
    $this->getJson('/v1/courses')->assertStatus(401);

    $teacher = User::factory()->teacher()->create();
    [$old] = makeCourseWithLessons($teacher, 0);
    $old->forceFill(['created_at' => now()->subDay()])->save();
    [$new, $module] = makeCourseWithLessons($teacher, 0);
    $module->lessons()->create(['title' => 'Второй', 'order_num' => 2]);
    $module->lessons()->create(['title' => 'Первый', 'order_num' => 1]);
    $module->course->modules()->create(['title' => 'Модуль 0', 'order_num' => 0]);
    enrollUser(User::factory()->create(), $new);

    $res = $this->getJson('/v1/courses', bearer($teacher))->assertOk();
    expect($res->json('0.id'))->toBe($new->id)
        ->and($res->json('1.id'))->toBe($old->id)
        ->and($res->json('0._count'))->toBe(['enrollments' => 1])
        ->and($res->json('0.teacher'))->toBe(['id' => $teacher->id, 'fullName' => $teacher->full_name])
        ->and(array_keys($res->json('0')))->toContain('teacherId', 'track', 'createdAt', 'modules')
        ->and($res->json('0.modules.0.title'))->toBe('Модуль 0')
        ->and(array_column($res->json('0.modules.1.lessons'), 'title'))->toBe(['Первый', 'Второй'])
        ->and(array_keys($res->json('0.modules.1.lessons.0')))->toEqualCanonicalizing(['id', 'moduleId', 'title', 'content', 'videoS3Key', 'hlsPlaylistUrl', 'subtitlesVttUrl', 'orderNum', 'videoError', 'videoStatus', 'videoUrl', 'durationLabel']);
});

it('создание курса: студент 403; преподаватель 200, владелец, track и журнал', function () {
    $this->postJson('/v1/courses', ['title' => 'К'], bearer(User::factory()->create()))->assertStatus(403);

    $teacher = User::factory()->teacher()->create(['full_name' => 'Анна Учитель']);
    $res = $this->postJson('/v1/courses', ['title' => 'Алгебра', 'description' => 'описание', 'track' => '1'], bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['title' => 'Алгебра', 'description' => 'описание', 'teacherId' => $teacher->id, 'track' => 1])
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['id', 'title', 'description', 'track', 'teacherId', 'createdAt']);
    expect(AuditLog::query()->where('user_id', $teacher->id)->value('action'))->toBe('Курс «Алгебра» опубликован');

    // track: Number(track) === 1 ? 1 : 0
    expect($this->postJson('/v1/courses', ['title' => 'Б', 'track' => 2], bearer($teacher))->json('track'))->toBe(0)
        ->and($this->postJson('/v1/courses', ['title' => 'В', 'track' => true], bearer($teacher))->json('track'))->toBe(1)
        ->and($this->postJson('/v1/courses', ['title' => 'Г'], bearer($teacher))->json('track'))->toBe(0);
});

it('создание курса: пустое или не строковое название и описание — 400, а не зависший запрос', function () {
    $teacher = User::factory()->teacher()->create();
    foreach ([[], ['title' => ''], ['title' => '   '], ['title' => 5], ['title' => ['a']], ['title' => str_repeat('я', 256)], ['title' => 'К', 'description' => ['x']]] as $body) {
        $this->postJson('/v1/courses', $body, bearer($teacher))->assertStatus(400);
    }
});

it('детали курса: преподаватель с email, уроки с тестами, вебинары по времени, своя запись; 404 для несуществующего', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, $module, $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    $other = User::factory()->create();
    enrollUser($student, $course);
    enrollUser($other, $course);
    $quiz = (new Quiz)->forceFill(['lesson_id' => $lessons[0]->id, 'title' => 'Тест']);
    $quiz->save();
    foreach ([['Позже', '+2 day'], ['Раньше', '+1 day']] as [$title, $when]) {
        (new Webinar)->forceFill(['course_id' => $course->id, 'teacher_id' => $teacher->id, 'title' => $title, 'room_name' => 'r-'.$title.uniqid(), 'start_time' => now()->modify($when), 'end_time' => now()->modify($when)->addHour()])->save();
    }

    $res = $this->getJson("/v1/courses/{$course->id}", bearer($student))->assertOk();
    expect($res->json('teacher'))->toBe(['id' => $teacher->id, 'fullName' => $teacher->full_name, 'email' => $teacher->email])
        ->and($res->json('modules.0.lessons.0.quizzes.0.title'))->toBe('Тест')
        ->and(array_column($res->json('webinars'), 'title'))->toBe(['Раньше', 'Позже'])
        ->and($res->json('enrollments'))->toHaveCount(1)
        ->and($res->json('enrollments.0.userId'))->toBe($student->id);

    $this->getJson('/v1/courses/00000000-0000-4000-8000-000000000000', bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Курс не найден']);
});

it('модуль: владелец и администратор добавляют, чужой преподаватель 403, студент 403, нет курса 404, мусор 400', function () {
    $owner = User::factory()->teacher()->create();
    $course = makeCourse($owner);

    $res = $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'Введение', 'orderNum' => 3], bearer($owner))->assertOk();
    expect($res->json())->toMatchArray(['courseId' => $course->id, 'title' => 'Введение', 'orderNum' => 3]);
    expect($this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'Без номера', 'orderNum' => 0], bearer($owner))->json('orderNum'))->toBe(1);
    $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'Админ'], bearer(User::factory()->admin()->create()))->assertOk();

    $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'Чужой'], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'Студент'], bearer(User::factory()->create()))->assertStatus(403);
    $this->postJson('/v1/courses/00000000-0000-4000-8000-000000000000/modules', ['title' => 'М'], bearer($owner))->assertStatus(404);
    foreach ([[], ['title' => ''], ['title' => 'М', 'orderNum' => 'abc'], ['title' => 'М', 'orderNum' => 1.5]] as $body) {
        $this->postJson("/v1/courses/{$course->id}/modules", $body, bearer($owner))->assertStatus(400);
    }
});

it('урок: владелец и администратор добавляют, чужой преподаватель 403, нет модуля 404, мусор 400', function () {
    $owner = User::factory()->teacher()->create();
    [, $module] = makeCourseWithLessons($owner, 0);

    $res = $this->postJson("/v1/modules/{$module->id}/lessons", ['title' => 'Урок', 'content' => 'Текст', 'orderNum' => 2], bearer($owner))->assertOk();
    expect($res->json())->toMatchArray(['moduleId' => $module->id, 'title' => 'Урок', 'content' => 'Текст', 'orderNum' => 2, 'videoStatus' => 'NONE', 'videoS3Key' => null]);
    $this->postJson("/v1/modules/{$module->id}/lessons", ['title' => 'Без текста'], bearer($owner))->assertOk()->assertJsonPath('content', null)->assertJsonPath('orderNum', 1);

    $this->postJson("/v1/modules/{$module->id}/lessons", ['title' => 'Чужой'], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson("/v1/modules/{$module->id}/lessons", ['title' => 'Админ'], bearer(User::factory()->admin()->create()))->assertOk();
    $this->postJson('/v1/modules/00000000-0000-4000-8000-000000000000/lessons', ['title' => 'У'], bearer($owner))->assertStatus(404);
    foreach ([[], ['title' => ' '], ['title' => 'У', 'content' => ['x']]] as $body) {
        $this->postJson("/v1/modules/{$module->id}/lessons", $body, bearer($owner))->assertStatus(400);
    }
});

it('запись на курс идемпотентна, повтор возвращает ту же запись; несуществующий курс 404', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create();

    $first = $this->postJson("/v1/courses/{$course->id}/enroll", [], bearer($student))->assertOk();
    expect(array_keys($first->json()))->toEqualCanonicalizing(['id', 'userId', 'courseId', 'progress', 'completed', 'enrolledAt'])
        ->and($first->json())->toMatchArray(['userId' => $student->id, 'courseId' => $course->id, 'progress' => 0, 'completed' => false]);
    $second = $this->postJson("/v1/courses/{$course->id}/enroll", [], bearer($student))->assertOk();
    expect($second->json('id'))->toBe($first->json('id'))
        ->and(Enrollment::query()->where('user_id', $student->id)->count())->toBe(1);

    $this->postJson('/v1/courses/00000000-0000-4000-8000-000000000000/enroll', [], bearer($student))->assertStatus(404);
    // Преподаватель тоже может записаться (как в Node).
    $this->postJson("/v1/courses/{$course->id}/enroll", [], bearer($teacher))->assertOk();
});

it('мои записи: только свои, с курсом, преподавателем и модулями с уроками по порядку', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, $module] = makeCourseWithLessons($teacher, 0);
    $module->lessons()->create(['title' => 'Б', 'order_num' => 2]);
    $module->lessons()->create(['title' => 'А', 'order_num' => 1]);
    $student = User::factory()->create();
    enrollUser($student, $course);
    enrollUser(User::factory()->create(), $course);

    $res = $this->getJson('/v1/me/enrollments', bearer($student))->assertOk();
    expect($res->json())->toHaveCount(1)
        ->and($res->json('0.course.teacher'))->toBe(['fullName' => $teacher->full_name])
        ->and(array_column($res->json('0.course.modules.0.lessons'), 'title'))->toBe(['А', 'Б'])
        ->and($res->json('0.userId'))->toBe($student->id);
    $this->getJson('/v1/me/enrollments', bearer(User::factory()->create()))->assertOk()->assertExactJson([]);
});

// ---------------------------------------------------------------- уроки и прогресс

it('урок: записанный студент, владелец и админ читают; без записи 403 (R7); нет урока 404', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();

    $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer($student))->assertStatus(403);
    $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer(User::factory()->teacher()->create()))->assertStatus(403);
    enrollUser($student, $course);
    $res = $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer($student))->assertOk();
    expect($res->json('title'))->toBe('Урок 1')
        ->and($res->json('module.id'))->toBe($lessons[0]->module_id)
        ->and($res->json('module.course.id'))->toBe($course->id)
        ->and($res->json('quizzes'))->toBe([]);
    $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer($teacher))->assertOk();
    $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson('/v1/lessons/00000000-0000-4000-8000-000000000000', bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Урок не найден']);
});

it('урок: вопросы без правильных ответов, у сопоставления непрозрачные id и перемешанные правые части', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $quiz = (new Quiz)->forceFill(['lesson_id' => $lessons[0]->id, 'title' => 'Тест']);
    $quiz->save();
    $make = fn (string $type, array $payload, int $order) => $quiz->questions()->create(['type' => $type, 'prompt' => "В{$order}", 'points' => 2, 'payload' => $payload, 'order_num' => $order]);
    $single = $make('SINGLE_CHOICE', ['options' => [['id' => 'a', 'text' => 'А', 'isCorrect' => true], ['id' => 'b', 'text' => 'Б', 'isCorrect' => false]]], 1);
    $pairs = array_map(fn ($i) => ['leftId' => "l{$i}", 'leftText' => "L{$i}", 'rightId' => "r{$i}", 'rightText' => "R{$i}"], range(1, 8));
    $match = $make('MATCHING', ['matchingPairs' => $pairs], 2);
    $open = $make('OPEN_ANSWER', ['correctAnswers' => ['секрет'], 'caseSensitive' => true], 3);
    enrollUser($student = User::factory()->create(), $lessons[0]->module->course);

    $res = $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer($student))->assertOk();
    $text = $res->getContent();
    expect($text)->not->toContain('isCorrect')->not->toContain('correctAnswers')->not->toContain('caseSensitive')->not->toContain('секрет')->not->toContain('"l1"')->not->toContain('"r1"')
        ->and(array_column($res->json('quizzes.0.questions'), 'id'))->toBe([$single->id, $match->id, $open->id])
        ->and(array_keys($res->json('quizzes.0.questions.0')))->toEqualCanonicalizing(['id', 'quizId', 'type', 'prompt', 'points', 'payload'])
        ->and($res->json('quizzes.0.questions.0.payload'))->toBe(['options' => [['id' => 'a', 'text' => 'А'], ['id' => 'b', 'text' => 'Б']]])
        ->and($open->id)->toBe($res->json('quizzes.0.questions.2.id'));
    // Открытый ответ — пустой объект {}, а не [].
    expect($text)->toContain('"payload":{}');

    $left = array_column($res->json('quizzes.0.questions.1.payload.matchingPairs'), 'leftText');
    expect($left)->toBe(array_column($pairs, 'leftText'));
    // Правые части — те же тексты, но в случайном порядке (у 8 пар совпадение порядка практически исключено).
    $rights = array_column($res->json('quizzes.0.questions.1.payload.matchingPairs'), 'rightText');
    expect($rights)->not->toBe(array_column($pairs, 'rightText'))->and($rights)->toEqualCanonicalizing(array_column($pairs, 'rightText'));
    // Id детерминированы по вопросу и исходному id, поэтому при сдаче расшифровываются.
    expect($res->json('quizzes.0.questions.1.payload.matchingPairs.0.leftId'))->toBe(QuizPublic::opaqueId($match->id, 'l', 'l1'));
});

it('прохождение урока: прогресс считается по всем урокам курса, курс завершается один раз и пишется в журнал', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 3);
    $student = User::factory()->create(['full_name' => 'Иван Студент']);
    enrollUser($student, $course);

    $this->postJson("/v1/lessons/{$lessons[0]->id}/complete", [], bearer($student))->assertOk()->assertExactJson(['ok' => true, 'alreadyDone' => false, 'rewardXp' => 10]);
    expect(Enrollment::query()->where('user_id', $student->id)->first())->progress->toBe(33)->completed->toBeFalse();
    // Повторная отметка не даёт XP: страница по этим полям не показывает «+10 XP» второй раз.
    $this->postJson("/v1/lessons/{$lessons[0]->id}/complete", [], bearer($student))->assertOk()->assertExactJson(['ok' => true, 'alreadyDone' => true, 'rewardXp' => 0]);
    expect(Enrollment::query()->where('user_id', $student->id)->value('progress'))->toBe(33);
    $this->postJson("/v1/lessons/{$lessons[1]->id}/complete", [], bearer($student))->assertOk();
    expect(Enrollment::query()->where('user_id', $student->id)->value('progress'))->toBe(67);
    expect(AuditLog::query()->where('action', 'like', 'Завершён курс%')->count())->toBe(0);

    $this->postJson("/v1/lessons/{$lessons[2]->id}/complete", [], bearer($student))->assertOk();
    $this->postJson("/v1/lessons/{$lessons[2]->id}/complete", [], bearer($student))->assertOk();
    $e = Enrollment::query()->where('user_id', $student->id)->first();
    expect($e->progress)->toBe(100)->and($e->completed)->toBeTrue()
        ->and(AuditLog::query()->where('action', 'like', 'Завершён курс%')->count())->toBe(1)
        ->and(AuditLog::query()->where('action', 'like', 'Завершён курс%')->first())->actor->toBe('Иван Студент')
        ->and(DB::table('lesson_progress')->where('user_id', $student->id)->count())->toBe(3)
        ->and(DB::table('activity_days')->where('user_id', $student->id)->count())->toBe(1);
});

it('прохождение без записи — 403 (R7): ни прогресса, ни дня активности, ни журнала', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $stranger = User::factory()->create();

    $this->postJson("/v1/lessons/{$lessons[0]->id}/complete", [], bearer($stranger))->assertStatus(403);
    expect(DB::table('lesson_progress')->count())->toBe(0)
        ->and(DB::table('activity_days')->where('user_id', $stranger->id)->count())->toBe(0)
        ->and(AuditLog::query()->count())->toBe(0);
    $this->postJson('/v1/lessons/00000000-0000-4000-8000-000000000000/complete', [], bearer($stranger))->assertStatus(404);
});

// ---------------------------------------------------------------- форум

it('форум: студент создаёт тему, видит её с первым сообщением; преподаватель владелец переключает «решено»', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create(['full_name' => 'Иван']);
    enrollUser($student, $course);

    $created = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Вопрос', 'content' => 'Как сделать сетку?'], bearer($student))->assertOk();
    expect(array_keys($created->json()))->toEqualCanonicalizing(['id', 'courseId', 'authorId', 'title', 'isResolved', 'createdAt', 'posts'])
        ->and($created->json())->toMatchArray(['courseId' => $course->id, 'authorId' => $student->id, 'title' => 'Вопрос', 'isResolved' => false])
        ->and($created->json('posts'))->toHaveCount(1)
        ->and(array_keys($created->json('posts.0')))->toEqualCanonicalizing(['id', 'threadId', 'authorId', 'content', 'createdAt']);
    $threadId = $created->json('id');

    $list = $this->getJson("/v1/forum/{$course->id}", bearer($student))->assertOk();
    expect($list->json('0'))->toMatchArray(['id' => $threadId, 'courseId' => $course->id, 'title' => 'Вопрос', 'author' => 'Иван', 'authorRole' => 'STUDENT', 'isResolved' => false])
        ->and(array_keys($list->json('0')))->toEqualCanonicalizing(['id', 'courseId', 'title', 'author', 'authorRole', 'isResolved', 'createdAt', 'replies'])
        ->and($list->json('0.replies'))->toHaveCount(1)
        ->and(array_keys($list->json('0.replies.0')))->toEqualCanonicalizing(['id', 'author', 'content', 'createdAt']);

    $this->postJson("/v1/forum/thread/{$threadId}/resolve", [], bearer($student))->assertStatus(403);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", [], bearer($teacher))->assertOk()->assertExactJson(['id' => $threadId, 'isResolved' => true]);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", [], bearer($teacher))->assertOk()->assertExactJson(['id' => $threadId, 'isResolved' => false]);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", ['isResolved' => true], bearer($teacher))->assertJsonPath('isResolved', true);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", ['isResolved' => true], bearer($teacher))->assertJsonPath('isResolved', true);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", ['isResolved' => 'true'], bearer($teacher))->assertStatus(400);
    $this->postJson("/v1/forum/thread/{$threadId}/resolve", ['isResolved' => null], bearer($teacher))->assertStatus(400);
});

it('форум: ответ в тему, порядок (новые темы первыми, ответы по времени), чужой преподаватель не отмечает', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create();
    enrollUser($student, $course);

    $old = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Старая', 'content' => 'Первое'], bearer($student))->json('id');
    ForumThread::query()->whereKey($old)->update(['created_at' => now()->subHour()]);
    $new = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Новая', 'content' => 'Раз'], bearer($student))->json('id');

    $reply = $this->postJson("/v1/forum/thread/{$old}/posts", ['content' => 'Ответ'], bearer($teacher))->assertOk();
    expect(array_keys($reply->json()))->toEqualCanonicalizing(['id', 'threadId', 'authorId', 'content', 'createdAt', 'author'])
        ->and($reply->json('author'))->toBe(['fullName' => $teacher->full_name, 'role' => 'TEACHER']);
    ForumPost::query()->whereKey($reply->json('id'))->update(['created_at' => now()->addMinute()]);

    $list = $this->getJson("/v1/forum/{$course->id}", bearer($student))->json();
    expect(array_column($list, 'id'))->toBe([$new, $old])
        ->and(array_column($list[1]['replies'], 'content'))->toBe(['Первое', 'Ответ']);

    $this->postJson("/v1/forum/thread/{$old}/resolve", [], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson("/v1/forum/thread/{$old}/resolve", [], bearer(User::factory()->admin()->create()))->assertOk();
});

it('форум: несуществующий курс или тема, пустые и не строковые поля', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $thread = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Т', 'content' => 'С'], bearer($student))->json('id');
    $missing = '00000000-0000-4000-8000-000000000000';

    $this->getJson("/v1/forum/{$missing}", bearer($student))->assertStatus(404);
    $this->postJson("/v1/forum/{$missing}", ['title' => 'Т', 'content' => 'С'], bearer($student))->assertStatus(404);
    $this->postJson("/v1/forum/thread/{$missing}/posts", ['content' => 'С'], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Тема не найдена']);
    $this->postJson("/v1/forum/thread/{$missing}/resolve", [], bearer($teacher))->assertStatus(404)->assertExactJson(['error' => 'Тема не найдена']);
    foreach ([[], ['title' => '', 'content' => 'С'], ['title' => 'Т', 'content' => ' '], ['title' => 'Т', 'content' => ['x']], ['title' => 5, 'content' => 'С']] as $body) {
        $this->postJson("/v1/forum/{$course->id}", $body, bearer($student))->assertStatus(400);
    }
    foreach ([[], ['content' => ''], ['content' => 7]] as $body) {
        $this->postJson("/v1/forum/thread/{$thread}/posts", $body, bearer($student))->assertStatus(400);
    }
    expect(ForumThread::query()->count())->toBe(1);
});

it('решение владельца: форум закрыт записью — посторонний 403 на чтение, тему и ответ; записанный, владелец и админ проходят', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $outsider = User::factory()->create();
    $admin = User::factory()->admin()->create();

    $thread = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Вопрос', 'content' => 'Первое'], bearer($student))->assertOk()->json('id');

    $this->getJson("/v1/forum/{$course->id}", bearer($outsider))->assertStatus(403)->assertExactJson(['error' => 'Запишитесь на курс, чтобы открыть форум']);
    $this->postJson("/v1/forum/{$course->id}", ['title' => 'Чужая', 'content' => 'Текст'], bearer($outsider))->assertStatus(403);
    $this->postJson("/v1/forum/thread/{$thread}/posts", ['content' => 'Чужой ответ'], bearer($outsider))->assertStatus(403);

    $this->postJson("/v1/forum/{$course->id}", ['title' => 'Вторая', 'content' => 'Ещё'], bearer($student))->assertOk();

    $this->getJson("/v1/forum/{$course->id}", bearer($teacher))->assertOk();
    $this->postJson("/v1/forum/thread/{$thread}/posts", ['content' => 'Ответ владельца'], bearer($teacher))->assertOk();
    $this->getJson("/v1/forum/{$course->id}", bearer($admin))->assertOk();
    $this->postJson("/v1/forum/thread/{$thread}/posts", ['content' => 'Ответ админа'], bearer($admin))->assertOk();
});

// ---------------------------------------------------------------- расписание

it('расписание: студент — вебинары своих курсов; преподаватель — ещё и свои; по времени начала', function () {
    $teacher = User::factory()->teacher()->create();
    $mine = makeCourse($teacher);
    $foreign = makeCourse(User::factory()->teacher()->create());
    $student = User::factory()->create();
    enrollUser($student, $mine);
    $webinar = function (Course $c, User $t, string $title, string $when) {
        (new Webinar)->forceFill(['course_id' => $c->id, 'teacher_id' => $t->id, 'title' => $title, 'room_name' => 'r'.uniqid(), 'start_time' => now()->modify($when), 'end_time' => now()->modify($when)->addHour()])->save();
    };
    $webinar($mine, $teacher, 'Поздний', '+3 day');
    $webinar($mine, $teacher, 'Ранний', '+1 day');
    $webinar($foreign, $foreign->teacher, 'Чужой', '+2 day');

    $res = $this->getJson('/v1/schedule', bearer($student))->assertOk();
    expect(array_column($res->json(), 'title'))->toBe(['Ранний', 'Поздний'])
        ->and($res->json('0.course'))->toBe(['title' => $mine->title])
        ->and($res->json('0.teacher'))->toBe(['fullName' => $teacher->full_name])
        ->and(array_keys($res->json('0')))->toContain('roomName', 'startTime', 'endTime', 'isLive', 'recordingS3Key');

    expect(array_column($this->getJson('/v1/schedule', bearer($teacher))->json(), 'title'))->toBe(['Ранний', 'Поздний']);
    $foreignTeacher = $foreign->teacher;
    expect(array_column($this->getJson('/v1/schedule', bearer($foreignTeacher))->json(), 'title'))->toBe(['Чужой']);
    $this->getJson('/v1/schedule', bearer(User::factory()->create()))->assertOk()->assertExactJson([]);
});
