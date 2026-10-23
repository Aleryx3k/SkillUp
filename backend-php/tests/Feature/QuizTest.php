<?php

use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Models\User;
use App\Services\QuizEngine;
use App\Services\QuizPublic;
use Illuminate\Support\Facades\DB;

/*
 * Блок 2.4: тесты. Перенос backend/tests/quizCatalog.test.ts + осознанные отличия (R5, проверка формы вопросов).
 * Тест XP «4 за балл» переносится вместе с /v1/rating (блок 2.7).
 * Хелперы makeCourse, makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

const MATCH_TEXT = ['<nav>' => 'Навигация', '<footer>' => 'Подвал', '<aside>' => 'Боковая колонка'];

/** Тест из четырёх вопросов по 2 балла: выбор, мульти-выбор, сопоставление, открытый. Создаётся через API. */
function quizBody(string $title = 'Тест'): array
{
    return [
        'title' => $title,
        'passingScore' => 70,
        'questions' => [
            ['type' => 'SINGLE_CHOICE', 'prompt' => 'Какой тег описывает основной контент?', 'points' => 2, 'payload' => ['options' => [['id' => 'a', 'text' => '<main>', 'isCorrect' => true], ['id' => 'b', 'text' => '<div>', 'isCorrect' => false]]]],
            ['type' => 'MULTIPLE_CHOICE', 'prompt' => 'Выберите семантические элементы', 'points' => 2, 'payload' => ['options' => [['id' => 'a', 'text' => '<article>', 'isCorrect' => true], ['id' => 'b', 'text' => '<section>', 'isCorrect' => true], ['id' => 'c', 'text' => '<b>', 'isCorrect' => false]]]],
            ['type' => 'MATCHING', 'prompt' => 'Сопоставьте тег и назначение', 'points' => 2, 'payload' => ['matchingPairs' => [
                ['leftId' => 'l1', 'leftText' => '<nav>', 'rightId' => 'r1', 'rightText' => 'Навигация'],
                ['leftId' => 'l2', 'leftText' => '<footer>', 'rightId' => 'r2', 'rightText' => 'Подвал'],
                ['leftId' => 'l3', 'leftText' => '<aside>', 'rightId' => 'r3', 'rightText' => 'Боковая колонка'],
            ]]],
            ['type' => 'OPEN_ANSWER', 'prompt' => 'Аббревиатура стандарта доступности?', 'points' => 2, 'payload' => ['correctAnswers' => ['WCAG'], 'caseSensitive' => false]],
        ],
    ];
}

/** @return array{teacher: User, course: \App\Models\Course, lesson: Lesson, quizId: string, questions: array<string, string>} */
function makeQuiz(?User $teacher = null, string $title = 'Тест'): array
{
    $teacher ??= User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $res = test()->postJson("/v1/lessons/{$lessons[0]->id}/quizzes", quizBody($title), bearer($teacher))->assertOk();

    return [
        'teacher' => $teacher, 'course' => $course, 'lesson' => $lessons[0], 'quizId' => $res->json('id'),
        'questions' => array_column($res->json('questions'), 'id', 'type'),
    ];
}

/** Ответы: all — всё верно (100%), half — верны два первых (50%), none — пусто (0%). */
function quizAnswers(User $student, array $fx, string $mode): array
{
    if ($mode === 'none') {
        return [];
    }
    $q = $fx['questions'];
    $answers = [
        $q['SINGLE_CHOICE'] => ['questionId' => $q['SINGLE_CHOICE'], 'selectedOptionIds' => ['a']],
        $q['MULTIPLE_CHOICE'] => ['questionId' => $q['MULTIPLE_CHOICE'], 'selectedOptionIds' => ['a', 'b']],
    ];
    if ($mode === 'all') {
        $pairs = test()->getJson("/v1/me/quizzes/{$fx['quizId']}", bearer($student))->assertOk()->json('questions.2.payload.matchingPairs');
        $answers[$q['MATCHING']] = ['questionId' => $q['MATCHING'], 'matchingAnswers' => array_map(fn ($p) => [
            'leftId' => $p['leftId'],
            'rightId' => collect($pairs)->firstWhere('rightText', MATCH_TEXT[$p['leftText']])['rightId'],
        ], $pairs)];
        $answers[$q['OPEN_ANSWER']] = ['questionId' => $q['OPEN_ANSWER'], 'textAnswer' => 'wcag'];
    }

    return $answers;
}

function submitQuiz(User $student, array $fx, string $mode)
{
    $answers = quizAnswers($student, $fx, $mode);
    // Пустые ответы — это JSON-объект {}, а не список.
    $body = '{"answers":'.($answers === [] ? '{}' : json_encode($answers)).'}';

    return test()->call('POST', "/v1/quizzes/{$fx['quizId']}/submit", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_AUTHORIZATION' => bearer($student)['Authorization']], $body);
}

function quizCatalog(User $user): array
{
    return test()->getJson('/v1/me/quizzes', bearer($user))->assertOk()->json();
}

// ---------------------------------------------------------------- создание теста

it('создание теста: владелец и администратор, вопросы нумеруются, автор видит свой payload, студент и чужой преподаватель 403', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);

    $res = $this->postJson("/v1/lessons/{$lessons[0]->id}/quizzes", quizBody('Мой тест'), bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['lessonId' => $lessons[0]->id, 'title' => 'Мой тест', 'passingScore' => 70])
        ->and(array_column($res->json('questions'), 'type'))->toBe(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MATCHING', 'OPEN_ANSWER'])
        ->and(array_keys($res->json('questions.0')))->toEqualCanonicalizing(['id', 'quizId', 'type', 'prompt', 'points', 'payload'])
        ->and($res->json('questions.0.payload.options.0.isCorrect'))->toBeTrue()
        ->and($res->json('questions.3.payload'))->toMatchArray(['correctAnswers' => ['WCAG'], 'caseSensitive' => false]);
    expect(DB::table('questions')->where('quiz_id', $res->json('id'))->orderBy('order_num')->pluck('order_num')->all())->toBe([1, 2, 3, 4]);

    $this->postJson("/v1/lessons/{$lessons[0]->id}/quizzes", quizBody(), bearer(User::factory()->admin()->create()))->assertOk();
    $this->postJson("/v1/lessons/{$lessons[0]->id}/quizzes", quizBody(), bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson("/v1/lessons/{$lessons[0]->id}/quizzes", quizBody(), bearer(User::factory()->create()))->assertStatus(403);
    $this->postJson('/v1/lessons/00000000-0000-4000-8000-000000000000/quizzes', quizBody(), bearer($teacher))->assertStatus(404)->assertExactJson(['error' => 'Урок не найден']);
});

it('создание теста: проходной балл и баллы по умолчанию, пустой список вопросов, неизвестный тип — 400 с текстом Node', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $url = "/v1/lessons/{$lessons[0]->id}/quizzes";

    $empty = $this->postJson($url, ['title' => 'Пустой'], bearer($teacher))->assertOk();
    expect($empty->json('passingScore'))->toBe(70)->and($empty->json('questions'))->toBe([]);
    $defaults = $this->postJson($url, ['title' => 'Т', 'passingScore' => 0, 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => 'В', 'payload' => ['correctAnswers' => ['x']]]]], bearer($teacher))->assertOk();
    expect($defaults->json('passingScore'))->toBe(70)->and($defaults->json('questions.0.points'))->toBe(1);

    $this->postJson($url, ['title' => 'Т', 'questions' => [['type' => 'NOPE', 'prompt' => 'В']]], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Неизвестный тип вопроса: NOPE']);
    $this->postJson($url, ['title' => 'Т', 'questions' => [['prompt' => 'В']]], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Неизвестный тип вопроса: undefined']);
});

it('создание теста: форма проверяется — название, баллы, варианты, пары, ответы', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $url = "/v1/lessons/{$lessons[0]->id}/quizzes";
    $opts = fn (array $o) => ['type' => 'SINGLE_CHOICE', 'prompt' => 'В', 'payload' => ['options' => $o]];
    $ok = [['id' => 'a', 'text' => 'А', 'isCorrect' => true], ['id' => 'b', 'text' => 'Б']];

    $bad = [
        ['title' => ''], ['title' => 5], ['title' => 'Т', 'passingScore' => 101], ['title' => 'Т', 'passingScore' => 'x'],
        ['title' => 'Т', 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => '', 'payload' => ['correctAnswers' => ['x']]]]],
        ['title' => 'Т', 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => 'В', 'points' => -1, 'payload' => ['correctAnswers' => ['x']]]]],
        ['title' => 'Т', 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => 'В', 'payload' => ['correctAnswers' => []]]]],
        ['title' => 'Т', 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => 'В', 'payload' => ['correctAnswers' => ['']]]]],
        ['title' => 'Т', 'questions' => [['type' => 'OPEN_ANSWER', 'prompt' => 'В', 'payload' => 'x']]],
        ['title' => 'Т', 'questions' => [$opts([['id' => 'a', 'text' => 'А', 'isCorrect' => true]])]],
        ['title' => 'Т', 'questions' => [$opts([['id' => 'a', 'text' => 'А'], ['id' => 'b', 'text' => 'Б']])]],
        ['title' => 'Т', 'questions' => [$opts([['id' => 'a', 'text' => 'А', 'isCorrect' => true], ['id' => 'b', 'text' => 'Б', 'isCorrect' => true]])]],
        ['title' => 'Т', 'questions' => [$opts([['id' => 'a', 'text' => 'А', 'isCorrect' => true], ['id' => 'a', 'text' => 'Б']])]],
        ['title' => 'Т', 'questions' => [$opts([['id' => 'a', 'text' => 'А', 'isCorrect' => 'yes'], ['id' => 'b', 'text' => 'Б']])]],
        ['title' => 'Т', 'questions' => [['type' => 'MATCHING', 'prompt' => 'В', 'payload' => ['matchingPairs' => [['leftId' => 'l1', 'leftText' => 'А', 'rightId' => 'r1']]]]]],
        ['title' => 'Т', 'questions' => [['type' => 'MATCHING', 'prompt' => 'В', 'payload' => ['matchingPairs' => [['leftId' => 'l1', 'leftText' => 'А', 'rightId' => 'r1', 'rightText' => 'а'], ['leftId' => 'l1', 'leftText' => 'Б', 'rightId' => 'r2', 'rightText' => 'б']]]]]],
        ['title' => 'Т', 'questions' => [['type' => 'MATCHING', 'prompt' => 'В', 'payload' => []]]],
    ];
    foreach ($bad as $i => $body) {
        expect($this->postJson($url, $body, bearer($teacher))->status())->toBe(400, "вариант {$i}");
    }
    expect(Quiz::query()->count())->toBe(0);
    // Неизвестные ключи payload не сохраняются.
    $res = $this->postJson($url, ['title' => 'Т', 'questions' => [$opts($ok) + ['x' => 1]]], bearer($teacher))->assertOk();
    $stored = DB::table('questions')->where('quiz_id', $res->json('id'))->value('payload');
    expect(json_decode($stored, true))->toBe(['options' => [['id' => 'a', 'text' => 'А', 'isCorrect' => true], ['id' => 'b', 'text' => 'Б', 'isCorrect' => false]]]);
});

// ---------------------------------------------------------------- сдача

it('сдача: rewardXp — прирост XP над лучшей прежней попыткой; сумма наград равна XP за тесты в /rating/me', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $xp = fn () => $this->getJson('/v1/rating/me', bearer($student))->json('xp.quizzes');

    // 8 баллов по 4 XP. Первая попытка 50% = 4 балла = 16 XP.
    $half = submitQuiz($student, $fx, 'half')->assertOk();
    expect($half->json('rewardXp'))->toBe(16)->and($xp())->toBe(16);
    // Хуже или равно лучшему: награды нет, XP не меняется.
    $again = submitQuiz($student, $fx, 'half')->assertOk();
    $none = submitQuiz($student, $fx, 'none')->assertOk();
    expect($again->json('rewardXp'))->toBe(0)->and($none->json('rewardXp'))->toBe(0)->and($xp())->toBe(16);
});

it('сдача: лучшая попытка повышает XP на разницу, а не на весь результат; тесты считаются раздельно', function () {
    $fx = makeQuiz();
    $other = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    enrollUser($student, $other['course']);
    $xp = fn () => $this->getJson('/v1/rating/me', bearer($student))->json('xp.quizzes');

    submitQuiz($student, $fx, 'half')->assertOk();                       // 16
    $all = submitQuiz($student, $fx, 'all')->assertOk();                  // лучшая 32: прирост 16, а не 32
    expect($all->json('rewardXp'))->toBe(16)->and($xp())->toBe(32);
    $second = submitQuiz($student, $other, 'all')->assertOk();            // другой тест — свой отсчёт
    expect($second->json('rewardXp'))->toBe(32)->and($xp())->toBe(64);
});

it('сдача: 100%, 50%, 0%, результаты по вопросам и ответ {totalEarnedPoints, …, submissionId, passingScore}', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    $all = submitQuiz($student, $fx, 'all')->assertOk();
    expect($all->json())->toMatchArray(['totalEarnedPoints' => 8, 'maxPossiblePoints' => 8, 'percentage' => 100, 'passed' => true, 'passingScore' => 70])
        ->and(array_keys($all->json()))->toEqualCanonicalizing(['totalEarnedPoints', 'maxPossiblePoints', 'percentage', 'detailedResults', 'passed', 'submissionId', 'passingScore', 'rewardXp'])
        ->and($all->json('detailedResults'))->toHaveCount(4)
        ->and(array_keys($all->json('detailedResults.0')))->toEqualCanonicalizing(['questionId', 'isCorrect', 'points']);
    $half = submitQuiz($student, $fx, 'half')->assertOk();
    expect($half->json())->toMatchArray(['totalEarnedPoints' => 4, 'percentage' => 50, 'passed' => false]);
    $none = submitQuiz($student, $fx, 'none')->assertOk();
    expect($none->json())->toMatchArray(['totalEarnedPoints' => 0, 'percentage' => 0, 'passed' => false]);
    expect(QuizSubmission::query()->where('student_id', $student->id)->count())->toBe(3)
        ->and(QuizSubmission::query()->where('id', $all->json('submissionId'))->first())->score->toBe(100)->passed->toBeTrue();
});

it('сдача: исходные id пар не принимаются (нельзя подобрать l1→r1), верное сопоставление по выданным id засчитывается', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $q = $fx['questions'];

    $guess = [
        $q['SINGLE_CHOICE'] => ['selectedOptionIds' => ['a']],
        $q['MULTIPLE_CHOICE'] => ['selectedOptionIds' => ['a', 'b']],
        $q['MATCHING'] => ['matchingAnswers' => [['leftId' => 'l1', 'rightId' => 'r1'], ['leftId' => 'l2', 'rightId' => 'r2'], ['leftId' => 'l3', 'rightId' => 'r3']]],
        $q['OPEN_ANSWER'] => ['textAnswer' => 'wcag'],
    ];
    $res = $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => $guess], bearer($student))->assertOk();
    expect($res->json('percentage'))->toBe(75)
        ->and(collect($res->json('detailedResults'))->firstWhere('questionId', $q['MATCHING'])['isCorrect'])->toBeFalse();
    // В сохранённых ответах лишних id нет, пары помечены как неверные.
    $stored = json_decode(DB::table('quiz_submissions')->where('id', $res->json('submissionId'))->value('answers_payload'), true);
    expect($stored[$q['MATCHING']]['matchingAnswers'][0])->toBe(['leftId' => '__invalid__', 'rightId' => '__invalid__']);
});

it('сдача: без записи 403, без answers 400 (порядок проверок как в Node: тест, answers, запись), нет теста 404', function () {
    $fx = makeQuiz();
    $outsider = User::factory()->create();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => new stdClass], bearer($outsider))->assertStatus(403)->assertExactJson(['error' => 'Запишитесь на курс, чтобы пройти тест']);
    // Без answers сначала 400, даже у не записанного.
    $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", [], bearer($outsider))->assertStatus(400)->assertExactJson(['error' => 'Передайте ответы в поле answers']);
    foreach ([['answers' => 'x'], ['answers' => []], ['answers' => 5], ['answers' => null], ['answers' => [1, 2]]] as $body) {
        $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", $body, bearer($student))->assertStatus(400);
    }
    $this->postJson('/v1/quizzes/00000000-0000-4000-8000-000000000000/submit', ['answers' => new stdClass], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Тест не найден']);
    // Владелец курса сдаёт тест только как записанный студент.
    $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => new stdClass], bearer($fx['teacher']))->assertStatus(403);
    expect(QuizSubmission::query()->count())->toBe(0);
});

it('сдача: мусор в ответах не роняет, а считается неверным; чужие ключи не сохраняются', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $q = $fx['questions'];

    $res = $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => [
        $q['SINGLE_CHOICE'] => 'a',
        $q['MULTIPLE_CHOICE'] => ['selectedOptionIds' => 'a'],
        $q['MATCHING'] => ['matchingAnswers' => [1, null, ['leftId' => ['x']]]],
        $q['OPEN_ANSWER'] => ['textAnswer' => 5],
        '00000000-0000-4000-8000-000000000000' => ['textAnswer' => str_repeat('я', 1000)],
    ]], bearer($student))->assertOk();
    expect($res->json('percentage'))->toBe(0);
    $stored = json_decode(DB::table('quiz_submissions')->where('id', $res->json('submissionId'))->value('answers_payload'), true);
    expect(array_keys($stored))->not->toContain('00000000-0000-4000-8000-000000000000');
});

it('движок: правила проверки как в Node', function () {
    $questions = [
        ['id' => 's', 'type' => 'SINGLE_CHOICE', 'points' => 1, 'payload' => ['options' => [['id' => 'a', 'isCorrect' => true], ['id' => 'b', 'isCorrect' => false]]]],
        ['id' => 'm', 'type' => 'MULTIPLE_CHOICE', 'points' => 2, 'payload' => ['options' => [['id' => 'a', 'isCorrect' => true], ['id' => 'b', 'isCorrect' => true], ['id' => 'c']]]],
        ['id' => 'o', 'type' => 'OPEN_ANSWER', 'points' => 3, 'payload' => ['correctAnswers' => ['  Ответ '], 'caseSensitive' => false]],
        ['id' => 'c', 'type' => 'OPEN_ANSWER', 'points' => 4, 'payload' => ['correctAnswers' => ['Case'], 'caseSensitive' => true]],
    ];
    $r = QuizEngine::evaluate($questions, [
        's' => ['selectedOptionIds' => ['a']],
        'm' => ['selectedOptionIds' => ['b', 'a']],   // порядок не важен
        'o' => ['textAnswer' => " оТвЕт\n"],            // trim и регистр
        'c' => ['textAnswer' => 'case'],                // с учётом регистра — неверно
    ]);
    expect($r['totalEarnedPoints'])->toBe(6)->and($r['maxPossiblePoints'])->toBe(10)->and($r['percentage'])->toBe(60);
    // частичных баллов нет: лишний или недостающий вариант — ноль
    expect(QuizEngine::evaluate([$questions[1]], ['m' => ['selectedOptionIds' => ['a']]])['totalEarnedPoints'])->toBe(0)
        ->and(QuizEngine::evaluate([$questions[1]], ['m' => ['selectedOptionIds' => ['a', 'b', 'c']]])['totalEarnedPoints'])->toBe(0)
        ->and(QuizEngine::evaluate([$questions[1]], ['m' => ['selectedOptionIds' => ['a', 'a', 'b']]])['totalEarnedPoints'])->toBe(0);
    // без вопросов — 0 %, а не деление на ноль; округление .5 вверх
    expect(QuizEngine::evaluate([], [])['percentage'])->toBe(0);
    expect(QuizEngine::evaluate([['id' => 'x', 'type' => 'OPEN_ANSWER', 'points' => 1, 'payload' => ['correctAnswers' => ['a']]], ['id' => 'y', 'type' => 'OPEN_ANSWER', 'points' => 7, 'payload' => ['correctAnswers' => ['a']]]], ['x' => ['textAnswer' => 'a']])['percentage'])->toBe(13);
    expect(QuizEngine::evaluate([['id' => 'x', 'type' => 'OPEN_ANSWER', 'points' => 1, 'payload' => ['correctAnswers' => ['a']]], ['id' => 'y', 'type' => 'OPEN_ANSWER', 'points' => 7, 'payload' => ['correctAnswers' => ['a']]]], ['y' => ['textAnswer' => 'a']])['percentage'])->toBe(88);
});

// ---------------------------------------------------------------- каталог

it('каталог: все три маршрута требуют токен', function () {
    $this->getJson('/v1/me/quizzes')->assertStatus(401);
    $this->getJson('/v1/me/quiz-attempts')->assertStatus(401);
    $this->getJson('/v1/me/quizzes/00000000-0000-4000-8000-000000000000')->assertStatus(401);
});

it('каталог студента: только курсы с записью; поля, попытки, лучший результат, «сдан», среднее', function () {
    $teacher = User::factory()->teacher()->create();
    $student = User::factory()->create();
    $rival = User::factory()->create();
    $mine = makeQuiz($teacher, 'Мой');
    $other = makeQuiz($teacher, 'Чужой');

    expect(collect(quizCatalog($student))->pluck('id')->all())->toBe([]);
    enrollUser($student, $mine['course']);
    enrollUser($rival, $mine['course']);
    $item = collect(quizCatalog($student))->firstWhere('id', $mine['quizId']);
    expect(collect(quizCatalog($student))->pluck('id')->all())->not->toContain($other['quizId'])
        ->and($item)->toMatchArray([
            'title' => 'Мой', 'lessonId' => $mine['lesson']->id, 'lessonTitle' => 'Урок 1', 'courseId' => $mine['course']->id, 'courseTitle' => $mine['course']->title,
            'questionCount' => 4, 'passingScore' => 70, 'attempts' => 0, 'bestScore' => null, 'passed' => false, 'lastAttemptAt' => null, 'avgScore' => null, 'students' => 0,
        ]);

    submitQuiz($rival, $mine, 'all')->assertOk(); // чужие попытки студенту не видны
    submitQuiz($student, $mine, 'none')->assertOk();
    expect(collect(quizCatalog($student))->firstWhere('id', $mine['quizId']))->toMatchArray(['attempts' => 1, 'bestScore' => 0, 'passed' => false]);
    submitQuiz($student, $mine, 'half')->assertOk();
    expect(collect(quizCatalog($student))->firstWhere('id', $mine['quizId']))->toMatchArray(['attempts' => 2, 'bestScore' => 50, 'passed' => false]);
    submitQuiz($student, $mine, 'all')->assertOk();
    $after = collect(quizCatalog($student))->firstWhere('id', $mine['quizId']);
    expect($after)->toMatchArray(['attempts' => 3, 'bestScore' => 100, 'passed' => true, 'avgScore' => 50, 'students' => 1])
        ->and(strtotime($after['lastAttemptAt']))->not->toBeFalse();
});

it('каталог преподавателя и администратора: свои курсы или все, статистика по всем студентам, passed = null', function () {
    $teacher = User::factory()->teacher()->create();
    $stranger = User::factory()->teacher()->create();
    $s1 = User::factory()->create();
    $s2 = User::factory()->create();
    $mine = makeQuiz($teacher);
    $foreign = makeQuiz($stranger);
    enrollUser($s1, $mine['course']);
    enrollUser($s2, $mine['course']);

    expect(collect(quizCatalog($teacher))->firstWhere('id', $mine['quizId']))->toMatchArray(['attempts' => 0, 'bestScore' => null, 'avgScore' => null, 'students' => 0, 'passed' => null, 'questionCount' => 4]);
    submitQuiz($s1, $mine, 'none')->assertOk();
    submitQuiz($s1, $mine, 'all')->assertOk();
    submitQuiz($s2, $mine, 'half')->assertOk();

    $list = quizCatalog($teacher);
    expect(collect($list)->pluck('id')->all())->not->toContain($foreign['quizId'])
        ->and(collect($list)->firstWhere('id', $mine['quizId']))->toMatchArray(['attempts' => 3, 'bestScore' => 100, 'avgScore' => 50, 'students' => 2, 'passed' => null]);

    $ids = collect(quizCatalog(User::factory()->admin()->create()))->pluck('id')->all();
    expect($ids)->toContain($mine['quizId'], $foreign['quizId']);
});

it('каталог: курсы по названию (русский порядок), внутри — модули и уроки', function () {
    $teacher = User::factory()->teacher()->create();
    $student = User::factory()->create();
    $courses = [];
    $make = function (string $title, int $moduleOrder, int $lessonOrder, string $quizTitle) use ($teacher, $student, &$courses) {
        $course = $courses[$title] ??= (function () use ($title, $teacher, $student) {
            $c = (new \App\Models\Course)->forceFill(['title' => $title, 'teacher_id' => $teacher->id]);
            $c->save();
            enrollUser($student, $c);

            return $c;
        })();
        $module = $course->modules()->create(['title' => 'М', 'order_num' => $moduleOrder]);
        $lesson = $module->lessons()->create(['title' => 'У', 'order_num' => $lessonOrder]);

        return $lesson->quizzes()->create(['title' => $quizTitle])->id;
    };
    $make('Бета', 1, 1, 'Б1');
    $make('Альфа', 2, 1, 'А-второй-модуль');
    $make('Альфа', 1, 2, 'А-второй-урок');
    $make('Ёлка', 1, 1, 'Е');
    $make('Вега', 1, 1, 'В');

    expect(collect(quizCatalog($student))->pluck('title')->all())->toBe(['А-второй-урок', 'А-второй-модуль', 'Б1', 'В', 'Е']);
});

it('история попыток: только свои, новые сверху, лимит как parseInt, мусор не ломает', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    $rival = User::factory()->create();
    enrollUser($student, $fx['course']);
    enrollUser($rival, $fx['course']);

    $this->getJson('/v1/me/quiz-attempts', bearer($student))->assertOk()->assertExactJson([]);
    submitQuiz($student, $fx, 'none')->assertOk();
    submitQuiz($rival, $fx, 'all')->assertOk();
    $newest = submitQuiz($student, $fx, 'all')->assertOk();
    QuizSubmission::query()->whereKey($newest->json('submissionId'))->update(['submitted_at' => now()->addMinute()]);

    $res = $this->getJson('/v1/me/quiz-attempts', bearer($student))->assertOk();
    expect($res->json())->toHaveCount(2)
        ->and($res->json('0'))->toMatchArray(['quizId' => $fx['quizId'], 'quizTitle' => 'Тест', 'courseId' => $fx['course']->id, 'courseTitle' => $fx['course']->title, 'lessonId' => $fx['lesson']->id, 'score' => 100, 'passed' => true, 'passingScore' => 70])
        ->and(array_keys($res->json('0')))->toEqualCanonicalizing(['id', 'quizId', 'quizTitle', 'lessonId', 'lessonTitle', 'courseId', 'courseTitle', 'passingScore', 'score', 'passed', 'submittedAt'])
        ->and($res->json('1'))->toMatchArray(['score' => 0, 'passed' => false]);

    expect($this->getJson('/v1/me/quiz-attempts?limit=1', bearer($student))->json())->toHaveCount(1)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=1', bearer($student))->json('0.score'))->toBe(100)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=abc', bearer($student))->json())->toHaveCount(2)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=1abc', bearer($student))->json())->toHaveCount(1)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=0', bearer($student))->json())->toHaveCount(1)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=-5', bearer($student))->json())->toHaveCount(1)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=999', bearer($student))->json())->toHaveCount(2);
});

it('тест для прохождения: без верных ответов; доступ только записанным (в том числе преподавателю курса); кривой id — 404', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    $res = $this->getJson("/v1/me/quizzes/{$fx['quizId']}", bearer($student))->assertOk();
    $raw = $res->getContent();
    expect($res->json())->toMatchArray(['id' => $fx['quizId'], 'title' => 'Тест', 'passingScore' => 70, 'courseId' => $fx['course']->id, 'lessonId' => $fx['lesson']->id])
        ->and($res->json('questions'))->toHaveCount(4)
        ->and($raw)->not->toContain('isCorrect')->not->toContain('correctAnswers')->not->toContain('caseSensitive')->not->toContain('WCAG')
        ->and($res->json('questions.0.payload'))->toBe(['options' => [['id' => 'a', 'text' => '<main>'], ['id' => 'b', 'text' => '<div>']]])
        ->and($raw)->toContain('"payload":{}')
        ->and(array_keys($res->json('questions.0')))->toEqualCanonicalizing(['id', 'type', 'prompt', 'points', 'payload']);

    $this->getJson("/v1/me/quizzes/{$fx['quizId']}", bearer(User::factory()->create()))->assertStatus(403)->assertJsonPath('error', 'Тест доступен только записанным на курс');
    $this->getJson("/v1/me/quizzes/{$fx['quizId']}", bearer($fx['teacher']))->assertStatus(403);
    $this->getJson('/v1/me/quizzes/00000000-0000-4000-8000-000000000000', bearer($student))->assertStatus(404);
    $this->getJson('/v1/me/quizzes/not-a-uuid', bearer($student))->assertStatus(404);
});

it('пары сопоставления: порядок правых частей меняется, левые на месте, id непрозрачные и проверяемые', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    $orders = [];
    for ($i = 0; $i < 12; $i++) {
        $pairs = $this->getJson("/v1/me/quizzes/{$fx['quizId']}", bearer($student))->json('questions.2.payload.matchingPairs');
        expect(array_column($pairs, 'leftText'))->toBe(['<nav>', '<footer>', '<aside>']);
        expect(array_column($pairs, 'rightText'))->toEqualCanonicalizing(['Навигация', 'Подвал', 'Боковая колонка']);
        foreach ($pairs as $p) {
            expect($p['leftId'])->toMatch('/^l[0-9a-f]{16}$/')->and($p['rightId'])->toMatch('/^r[0-9a-f]{16}$/');
        }
        $orders[implode(',', array_column($pairs, 'rightText'))] = true;
    }
    expect(count($orders))->toBeGreaterThan(1);
});

it('перестановка равномерна: «своё» место не запрещено, одна и пустая пары не ломаются, id стабильны и расшифровываются', function () {
    $two = [['leftId' => 'l1', 'leftText' => 'A', 'rightId' => 'r1', 'rightText' => 'a'], ['leftId' => 'l2', 'leftText' => 'B', 'rightId' => 'r2', 'rightText' => 'b']];
    $q = '11111111-1111-1111-1111-111111111111';

    // random → всегда верхняя граница: обмена нет, исходный порядок допустим
    expect(array_column(QuizPublic::matchingPairs($q, $two, fn ($min, $max) => $max), 'rightText'))->toBe(['a', 'b']);
    $kept = 0;
    for ($i = 0; $i < 400; $i++) {
        $kept += QuizPublic::matchingPairs($q, $two)[0]['rightText'] === 'a' ? 1 : 0;
    }
    expect($kept)->toBeGreaterThan(100)->toBeLessThan(300);
    expect(QuizPublic::matchingPairs($q, [$two[0]]))->toHaveCount(1)->and(QuizPublic::matchingPairs($q, []))->toBe([]);

    $one = [$two[0]];
    $a = QuizPublic::matchingPairs($q, $one)[0];
    expect(QuizPublic::matchingPairs($q, $one)[0])->toBe($a)
        ->and(QuizPublic::matchingPairs('22222222-2222-2222-2222-222222222222', $one)[0]['leftId'])->not->toBe($a['leftId'])
        ->and($a['leftId'])->not->toContain('l1');

    $questions = [['id' => $q, 'type' => 'MATCHING', 'payload' => ['matchingPairs' => $one]]];
    $resolved = QuizPublic::resolveMatchingAnswers($questions, [$q => ['matchingAnswers' => [['leftId' => $a['leftId'], 'rightId' => $a['rightId']]]]]);
    expect($resolved[$q]['matchingAnswers'])->toBe([['leftId' => 'l1', 'rightId' => 'r1']]);
    $raw = QuizPublic::resolveMatchingAnswers($questions, [$q => ['matchingAnswers' => [['leftId' => 'l1', 'rightId' => 'r1']]]]);
    expect($raw[$q]['matchingAnswers'])->toBe([['leftId' => '__invalid__', 'rightId' => '__invalid__']]);
});

// ---------------------------------------------------------------- исправления по ревью блока 2.4

it('сдача: в базу попадает только нормализованный ответ — без лишних ключей, огромных списков и глубокой вложенности', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $q = $fx['questions'];
    $nested = json_decode(str_repeat('{"x":', 150).'1'.str_repeat('}', 150));

    $res = $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => [
        $q['SINGLE_CHOICE'] => ['selectedOptionIds' => ['a'], 'junk' => str_repeat('J', 500000), 'deep' => $nested],
        $q['MULTIPLE_CHOICE'] => ['selectedOptionIds' => array_fill(0, 5000, 'a')],
        $q['MATCHING'] => ['matchingAnswers' => array_fill(0, 5000, ['leftId' => 'x', 'rightId' => 'y', 'extra' => 1])],
        $q['OPEN_ANSWER'] => ['textAnswer' => str_repeat('я', 20000), 'junk' => 1],
    ]], bearer($student))->assertOk();
    $stored = DB::table('quiz_submissions')->where('id', $res->json('submissionId'))->value('answers_payload');
    expect(strlen($stored))->toBeLessThan(20000)
        ->and($stored)->not->toContain('junk')->not->toContain('deep')->not->toContain('extra')
        ->and(json_decode($stored, true)[$q['SINGLE_CHOICE']])->toBe(['selectedOptionIds' => ['a']])
        ->and(json_decode($stored, true)[$q['MULTIPLE_CHOICE']]['selectedOptionIds'])->toBe(['a']) // 5000 повторов одного варианта — это один выбор
        ->and(count(json_decode($stored, true)[$q['MATCHING']]['matchingAnswers']))->toBe(4);
    // Одиночный выбор с верным ответом засчитан, остальные нет.
    expect($res->json('totalEarnedPoints'))->toBe(2);
});

it('сдача: объект {"0": …} вместо списка не засчитывается', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $q = $fx['questions'];
    $body = '{"answers":{"'.$q['SINGLE_CHOICE'].'":{"selectedOptionIds":{"0":"a"}},"'.$q['MULTIPLE_CHOICE'].'":{"selectedOptionIds":["a","b"]}}}';
    $res = $this->call('POST', "/v1/quizzes/{$fx['quizId']}/submit", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_AUTHORIZATION' => bearer($student)['Authorization']], $body)->assertOk();
    expect($res->json('totalEarnedPoints'))->toBe(2); // верен только мульти-выбор
});

it('сдача: не больше 20 в минуту (ограничение перебора ответов)', function () {
    config(['skillup.quiz_max_attempts' => 0]); // лимит попыток выключен — меряем только лимит в минуту
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    $codes = [];
    for ($i = 0; $i < 22; $i++) {
        $codes[] = $this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => new stdClass], bearer($student))->status();
    }
    expect(array_count_values($codes))->toBe([200 => 20, 429 => 2]);
});

it('решение владельца: три попытки на тест — четвёртая сдача 403, у другого студента свой счёт, 0 отключает лимит', function () {
    $fx = makeQuiz();
    $first = User::factory()->create();
    enrollUser($first, $fx['course']);
    $second = User::factory()->create();
    enrollUser($second, $fx['course']);

    for ($i = 1; $i <= 3; $i++) {
        submitQuiz($first, $fx, 'half')->assertOk();
    }
    submitQuiz($first, $fx, 'half')->assertStatus(403)->assertJsonPath('error', 'Попытки закончились: на один тест даётся 3');

    submitQuiz($second, $fx, 'half')->assertOk();

    config(['skillup.quiz_max_attempts' => 0]);
    submitQuiz($first, $fx, 'half')->assertOk();
});

it('история попыток: тяжёлый ответ в базе не ломает её; limit — массив, список, объект и пробелы как в JS', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    submitQuiz($student, $fx, 'half')->assertOk();
    submitQuiz($student, $fx, 'none')->assertOk();
    // Строка, которую раньше мог оставить огромный ответ: сортировка по ней упиралась в sort_buffer_size.
    DB::table('quiz_submissions')->where('student_id', $student->id)->update(['answers_payload' => json_encode(['junk' => str_repeat('J', 900000)])]);

    $this->getJson('/v1/me/quiz-attempts', bearer($student))->assertOk()->assertJsonCount(2);
    expect($this->getJson('/v1/me/quiz-attempts?limit[]=1', bearer($student))->assertOk()->json())->toHaveCount(1)
        ->and($this->getJson('/v1/me/quiz-attempts?limit[a]=1', bearer($student))->assertOk()->json())->toHaveCount(2)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=1&limit=2', bearer($student))->assertOk()->json())->toHaveCount(2)
        ->and($this->getJson('/v1/me/quiz-attempts?limit=%C2%A01', bearer($student))->assertOk()->json())->toHaveCount(1);
});

it('открытый ответ: U+0085 не пробел, как в JS (trim), а NBSP и BOM — пробелы', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $open = fn (string $text) => collect($this->postJson("/v1/quizzes/{$fx['quizId']}/submit", ['answers' => [$fx['questions']['OPEN_ANSWER'] => ['textAnswer' => $text]]], bearer($student))->json('detailedResults'))->firstWhere('questionId', $fx['questions']['OPEN_ANSWER'])['isCorrect'];

    expect($open("\u{0085}wcag"))->toBeFalse()
        ->and($open("\u{00A0}wcag\u{FEFF}"))->toBeTrue()
        ->and($open("\u{2003}WCAG\u{2028}"))->toBeTrue();
});

it('сдача: повтор одного и того же варианта в множественном выборе не снижает балл (находка тестировщика)', function () {
    $fx = makeQuiz();
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);
    $q = $fx['questions'];
    $body = json_encode(['answers' => [
        $q['SINGLE_CHOICE'] => ['questionId' => $q['SINGLE_CHOICE'], 'selectedOptionIds' => ['a']],
        $q['MULTIPLE_CHOICE'] => ['questionId' => $q['MULTIPLE_CHOICE'], 'selectedOptionIds' => ['a', 'a', 'b', 'b']],
    ]]);
    $res = test()->call('POST', "/v1/quizzes/{$fx['quizId']}/submit", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_AUTHORIZATION' => bearer($student)['Authorization']], $body)->assertOk();
    // Те же два верных вопроса, что в режиме «half» (4 балла из 8 = 50%): повторы не превращают верный ответ в неверный.
    expect($res->json('percentage'))->toBe(50)->and($res->json('totalEarnedPoints'))->toBe(4);
});
