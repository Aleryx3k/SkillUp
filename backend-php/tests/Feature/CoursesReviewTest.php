<?php

use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\User;
use App\Models\Webinar;

/*
 * Блок 2.3: исправления по независимому ревью (безопасность и паритет с Node).
 * Хелперы makeCourse, makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

function courseWithSecrets(): array
{
    $teacher = User::factory()->teacher()->create();
    [$course, $module, $lessons] = makeCourseWithLessons($teacher, 1);
    $lessons[0]->forceFill(['video_s3_key' => 'videos/secret.mp4', 'hls_playlist_url' => '/storage/hls/x.m3u8', 'video_url' => '/storage/v.mp4'])->save();
    (new Webinar)->forceFill(['course_id' => $course->id, 'teacher_id' => $teacher->id, 'title' => 'В', 'room_name' => 'room-secret', 'recording_s3_key' => 'rec/secret', 'start_time' => now()->addDay(), 'end_time' => now()->addDay()->addHour()])->save();

    return [$teacher, $course, $lessons[0]];
}

it('R7: без записи каталог и карточка курса не отдают текст уроков, ссылки на видео, комнаты и email преподавателя', function () {
    [$teacher, $course] = courseWithSecrets();
    $stranger = User::factory()->create();

    foreach (["/v1/courses/{$course->id}" => fn ($r) => $r->json(), '/v1/courses' => fn ($r) => collect($r->json())->firstWhere('id', $course->id)] as $url => $pick) {
        $res = $this->getJson($url, bearer($stranger))->assertOk();
        $text = $res->getContent();
        expect($text)->not->toContain('Текст 1')->not->toContain('secret')->not->toContain($teacher->email);
        $lesson = $pick($res)['modules'][0]['lessons'][0];
        expect(array_keys($lesson))->toEqualCanonicalizing(array_values(array_intersect(array_keys($lesson), ['id', 'moduleId', 'title', 'orderNum', 'durationLabel', 'quizzes'])))
            ->and($lesson['title'])->toBe('Урок 1');
    }
});

it('R7: записанный студент, владелец и администратор видят уроки целиком', function () {
    [$teacher, $course] = courseWithSecrets();
    $student = User::factory()->create();
    enrollUser($student, $course);

    foreach ([$student, $teacher, User::factory()->admin()->create()] as $viewer) {
        $show = $this->getJson("/v1/courses/{$course->id}", bearer($viewer))->assertOk();
        expect($show->json('modules.0.lessons.0.content'))->toBe('Текст 1')
            // Внутренний ключ хранилища видят только те, кто управляет курсом (блок 2.9).
            ->and($show->json('modules.0.lessons.0.videoS3Key'))->toBe($viewer->id === $student->id ? null : 'videos/secret.mp4')
            ->and($show->json('webinars.0.roomName'))->toBe('room-secret');
        $list = collect($this->getJson('/v1/courses', bearer($viewer))->json())->firstWhere('id', $course->id);
        expect($list['modules'][0]['lessons'][0]['content'])->toBe('Текст 1');
    }
});

it('вопросы урока: наружу только варианты и пары (белый список); битая пара не роняет урок', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $quiz = (new Quiz)->forceFill(['lesson_id' => $lessons[0]->id, 'title' => 'Т']);
    $quiz->save();
    $quiz->questions()->create(['type' => 'SINGLE_CHOICE', 'prompt' => 'В1', 'payload' => ['explanation' => 'ответ А', 'hint' => 'подсказка', 'options' => [['id' => 'a', 'text' => 'А', 'isCorrect' => true]]], 'order_num' => 1]);
    $quiz->questions()->create(['type' => 'MATCHING', 'prompt' => 'В2', 'payload' => ['matchingPairs' => [[]]], 'order_num' => 2]);
    $student = User::factory()->create();
    enrollUser($student, $course);

    $res = $this->getJson("/v1/lessons/{$lessons[0]->id}", bearer($student))->assertOk();
    expect($res->getContent())->not->toContain('explanation')->not->toContain('подсказка')->not->toContain('ответ А')
        ->and($res->json('quizzes.0.questions.0.payload'))->toBe(['options' => [['id' => 'a', 'text' => 'А']]]);
});

it('запись и тема форума по id в другом регистре сохраняют канонический id', function () {
    $teacher = User::factory()->teacher()->create();
    $course = makeCourse($teacher);
    $student = User::factory()->create();

    $enroll = $this->postJson('/v1/courses/'.strtoupper($course->id).'/enroll', [], bearer($student))->assertOk();
    expect($enroll->json('courseId'))->toBe($course->id);
    $thread = $this->postJson('/v1/forum/'.strtoupper($course->id), ['title' => 'Т', 'content' => 'С'], bearer($student))->assertOk();
    expect($thread->json('courseId'))->toBe($course->id)
        ->and(Enrollment::query()->where('user_id', $student->id)->count())->toBe(1);
});

it('пределы: описание и урок до 100000 символов, сообщение форума до 20000 с понятным текстом, orderNum только целое', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, $module] = makeCourseWithLessons($teacher, 0);
    $long = str_repeat('я', 100001);

    $this->postJson('/v1/courses', ['title' => 'К', 'description' => $long], bearer($teacher))->assertStatus(400);
    $this->postJson("/v1/modules/{$module->id}/lessons", ['title' => 'У', 'content' => $long], bearer($teacher))->assertStatus(400);
    $this->postJson('/v1/courses', ['title' => 'К', 'description' => str_repeat('я', 100000)], bearer($teacher))->assertOk();

    $thread = $this->postJson("/v1/forum/{$course->id}", ['title' => 'Т', 'content' => str_repeat('я', 20001)], bearer($teacher));
    $thread->assertStatus(400)->assertJsonPath('error', 'Сообщение длиннее 20000 символов');

    foreach ([' 5', '5 ', '1e400', '0x10', 1e400, 2.5] as $bad) {
        $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'М', 'orderNum' => $bad], bearer($teacher))->assertStatus(400);
    }
    $this->postJson("/v1/courses/{$course->id}/modules", ['title' => 'М', 'orderNum' => '7'], bearer($teacher))->assertOk()->assertJsonPath('orderNum', 7);
});
