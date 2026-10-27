<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Services\QuizEngine;
use App\Services\QuizPublic;
use App\Services\Xp;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Создание и сдача тестов (api.ts: POST /lessons/:id/quizzes, POST /quizzes/:id/submit).
 * Отличия от Node (docs/PHP_DESIGN.md, D2): тест добавляет владелец курса или администратор (R5);
 * форма вопросов проверяется (в Node структура payload не валидировалась, ошибка вылезала при сдаче);
 * вопросам присваивается порядковый номер; в сохранённые ответы попадают только ответы на вопросы этого теста.
 */
class QuizController extends Controller
{
    public const TYPES = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MATCHING', 'OPEN_ANSWER'];
    private const MAX_QUESTIONS = 200;
    private const MAX_ITEMS = 50;
    private const MAX_STRING = 5000;

    public function store(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $lesson->module->course)) {
            return response()->json(['error' => 'Добавлять тесты может владелец курса или администратор'], 403);
        }

        $title = $request->input('title');
        if (! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255) {
            return response()->json(['error' => 'Укажите название теста (до 255 символов)'], 400);
        }
        $passing = $request->input('passingScore');
        $passing = ! $passing ? 70 : $passing;
        if (! is_int($passing) || $passing < 1 || $passing > 100) {
            return response()->json(['error' => 'Проходной балл — целое число от 1 до 100'], 400);
        }
        $list = $request->input('questions');
        $arrayIsListFunction = function (array $array): bool {
            if (function_exists('array_is_list')) {
                return array_is_list($array);
            }
            if ($array === []) {
                return true;
            }
            $current_key = 0;
            foreach ($array as $key => $noop) {
                if ($key !== $current_key) {
                    return false;
                }
                ++$current_key;
            }
            return true;
        };
        $list = is_array($list) && $arrayIsListFunction($list) ? $list : [];
        if (count($list) > self::MAX_QUESTIONS) {
            return response()->json(['error' => 'В тесте не больше '.self::MAX_QUESTIONS.' вопросов'], 400);
        }

        // Как в Node, сначала проверяются типы всех вопросов.
        foreach ($list as $q) {
            $type = is_array($q) ? ($q['type'] ?? null) : null;
            if (! is_string($type) || ! in_array($type, self::TYPES, true)) {
                return response()->json(['error' => 'Неизвестный тип вопроса: '.(is_scalar($type) ? $type : 'undefined')], 400);
            }
        }
        $questions = [];
        foreach ($list as $i => $q) {
            $n = $i + 1;
            $prompt = $q['prompt'] ?? null;
            if (! is_string($prompt) || Text::trim($prompt) === '' || mb_strlen($prompt) > self::MAX_STRING) {
                return response()->json(['error' => "Вопрос {$n}: укажите формулировку"], 400);
            }
            $points = $q['points'] ?? null;
            $points = ! $points ? 1 : $points;
            if (! is_int($points) || $points < 1 || $points > 1000) {
                return response()->json(['error' => "Вопрос {$n}: баллы — целое число от 1 до 1000"], 400);
            }
            $payload = self::payload($q['type'], $q['payload'] ?? [], $n, $error);
            if ($payload === null) {
                return response()->json(['error' => $error], 400);
            }
            $questions[] = ['type' => $q['type'], 'prompt' => $prompt, 'points' => $points, 'payload' => $payload, 'order_num' => $n];
        }

        $quiz = DB::transaction(function () use ($lesson, $title, $passing, $questions) {
            $quiz = $lesson->quizzes()->create(['title' => $title, 'passing_score' => $passing]);
            foreach ($questions as $q) {
                $quiz->questions()->create($q);
            }

            return $quiz->load(['questions' => fn ($r) => $r->orderBy('order_num')->orderBy('id')]);
        });

        $data = Camel::keys($quiz->toArray());
        // Автор видит свой payload целиком (с верными ответами), порядковый номер наружу не идёт.
        $data['questions'] = $quiz->questions->map(fn ($q) => [
            'id' => $q->id, 'quizId' => $q->quiz_id, 'type' => $q->type, 'prompt' => $q->prompt, 'points' => $q->points,
            'payload' => $q->payload === [] || $q->payload === null ? new \stdClass : $q->payload,
        ])->all();

        return response()->json($data);
    }

    public function submit(Request $request, string $id): JsonResponse
    {
        $quiz = Quiz::query()->with(['questions' => fn ($q) => $q->orderBy('order_num')->orderBy('id'), 'lesson.module'])->find($id);
        if ($quiz === null) {
            return response()->json(['error' => 'Тест не найден'], 404);
        }

        // Как в Node: ответы — объект (не массив и не скаляр).
        $raw = json_decode($request->getContent());
        if (! $raw instanceof \stdClass || ! ($raw->answers ?? null) instanceof \stdClass) {
            return response()->json(['error' => 'Передайте ответы в поле answers'], 400);
        }

        if (! CourseAccess::isEnrolled($request->user(), $quiz->lesson->module->course_id)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы пройти тест'], 403);
        }

        $questions = $quiz->questions->map(fn ($q) => ['id' => $q->id, 'type' => $q->type, 'points' => $q->points, 'payload' => $q->payload ?? []])->all();
        // Ответы приводятся к известной форме до проверки и сохранения: лишние ключи, огромные списки и
        // «объект вместо списка» отбрасываются, в базу попадает не больше, чем допускает сам вопрос.
        $answers = self::normalizeAnswers($questions, $raw->answers);
        $resolved = QuizPublic::resolveMatchingAnswers($questions, $answers);
        $result = QuizEngine::evaluate($questions, $resolved);
        $passed = $result['percentage'] >= $quiz->passing_score;

        $stored = $resolved;
        $userId = $request->user()->id;
        $max = (int) config('skillup.quiz_max_attempts');
        $previousBest = null;
        $submission = DB::transaction(function () use ($quiz, $userId, $result, $passed, $stored, $max, &$previousBest) {
            // Запись на курс блокируется: параллельные сдачи одного студента не обойдут лимит попыток.
            Enrollment::query()->where('user_id', $userId)->where('course_id', $quiz->lesson->module->course_id)->lockForUpdate()->first();
            if ($max > 0 && QuizSubmission::query()->where('quiz_id', $quiz->id)->where('student_id', $userId)->count() >= $max) {
                return null;
            }
            $previousBest = QuizSubmission::query()->where('quiz_id', $quiz->id)->where('student_id', $userId)->max('score');
            $row = (new QuizSubmission)->forceFill([
                'quiz_id' => $quiz->id,
                'student_id' => $userId,
                'score' => $result['percentage'],
                'passed' => $passed,
                'answers_payload' => $stored,
            ]);
            $row->save();

            return $row;
        });
        if ($submission === null) {
            return response()->json(['error' => "Попытки закончились: на один тест даётся {$max}"], 403);
        }

        // XP за тест — лучшая попытка (Xp::breakdowns): награда этой попытки — прирост над прежним лучшим результатом, не меньше нуля.
        // Считается той же формулой, что и рейтинг, чтобы страница показывала ровно то, что начислено.
        $maxPoints = (int) $result['maxPossiblePoints'];
        $rewardXp = max(0, Xp::quizPoints($result['percentage'], $maxPoints) - ($previousBest === null ? 0 : Xp::quizPoints($previousBest, $maxPoints)));

        return response()->json($result + ['passed' => $passed, 'submissionId' => $submission->id, 'passingScore' => $quiz->passing_score, 'rewardXp' => $rewardXp]);
    }

    /**
     * Ответы студента в известной форме, только на вопросы этого теста (разбор идёт по JSON без assoc,
     * поэтому объект {"0": …} не превращается в список). Лишнее отбрасывается; спискам оставлен запас
     * в один элемент сверх допустимого, чтобы «слишком много» по-прежнему считалось неверным ответом.
     *
     * @param  list<array{id: string, type: string, points: int, payload: array<string, mixed>}>  $questions
     * @return array<string, array<string, mixed>>
     */
    private static function normalizeAnswers(array $questions, \stdClass $raw): array
    {
        $out = [];
        foreach ($questions as $q) {
            $given = $raw->{$q['id']} ?? null;
            if (! $given instanceof \stdClass) {
                continue;
            }
            switch ($q['type']) {
                case 'SINGLE_CHOICE':
                case 'MULTIPLE_CHOICE':
                    $out[$q['id']] = self::normalizeChoice($given, count((array) ($q['payload']['options'] ?? [])));
                    break;
                case 'MATCHING':
                    $out[$q['id']] = self::normalizeMatching($given, count((array) ($q['payload']['matchingPairs'] ?? [])));
                    break;
                default:
                    $out[$q['id']] = is_string($given->textAnswer ?? null) ? ['textAnswer' => mb_substr($given->textAnswer, 0, self::MAX_STRING)] : [];
                    break;
            }
        }

        return $out;
    }

    private static function normalizeChoice(\stdClass $given, int $options): array
    {
        $ids = $given->selectedOptionIds ?? [];
        if (! is_array($ids)) {
            return ['selectedOptionIds' => [null]]; // не список — заведомо неверный ответ
        }

        // Выбранные варианты — множество: повтор одного и того же id раньше считался лишним выбором и снижал балл.
        return ['selectedOptionIds' => array_values(array_unique(array_map(fn ($id) => is_string($id) && mb_strlen($id) <= self::MAX_STRING ? $id : null, array_slice($ids, 0, $options + 1))))];
    }

    private static function normalizeMatching(\stdClass $given, int $pairs): array
    {
        $list = $given->matchingAnswers ?? [];
        if (! is_array($list)) {
            return [];
        }
        $str = fn ($v) => is_string($v) && mb_strlen($v) <= self::MAX_STRING ? $v : null;

        return ['matchingAnswers' => array_map(
            fn ($m) => $m instanceof \stdClass ? ['leftId' => $str($m->leftId ?? null), 'rightId' => $str($m->rightId ?? null)] : ['leftId' => null, 'rightId' => null],
            array_slice($list, 0, $pairs + 1),
        )];
    }

    /**
     * Проверка и очистка payload вопроса: остаются только известные ключи нужной формы.
     * Возвращает null и текст ошибки в $error, если форма неверна.
     * @param mixed $payload
     */
    private static function payload(string $type, $payload, int $n, ?string &$error): ?array
    {
        $error = null;
        if ($payload === null) {
            $payload = [];
        }
        $arrayIsListFunction = function (array $array): bool {
            if (function_exists('array_is_list')) {
                return array_is_list($array);
            }
            if ($array === []) {
                return true;
            }
            $current_key = 0;
            foreach ($array as $key => $noop) {
                if ($key !== $current_key) {
                    return false;
                }
                ++$current_key;
            }
            return true;
        };
        if (! is_array($payload) || ($payload !== [] && $arrayIsListFunction($payload))) {
            $error = "Вопрос {$n}: payload должен быть объектом";

            return null;
        }
        $str = fn ($v) => is_string($v) && mb_strlen($v) <= self::MAX_STRING;

        if ($type === 'SINGLE_CHOICE' || $type === 'MULTIPLE_CHOICE') {
            $options = $payload['options'] ?? null;
            $arrayIsListFunction = function (array $array): bool {
                if (function_exists('array_is_list')) {
                    return array_is_list($array);
                }
                if ($array === []) {
                    return true;
                }
                $current_key = 0;
                foreach ($array as $key => $noop) {
                    if ($key !== $current_key) {
                        return false;
                    }
                    ++$current_key;
                }
                return true;
            };
            if (! is_array($options) || ! $arrayIsListFunction($options) || count($options) < 2 || count($options) > self::MAX_ITEMS) {
                $error = "Вопрос {$n}: нужно от 2 до ".self::MAX_ITEMS.' вариантов ответа';

                return null;
            }
            $clean = [];
            $ids = [];
            $correct = 0;
            foreach ($options as $o) {
                if (! is_array($o) || ! $str($o['id'] ?? null) || ($o['id'] ?? '') === '' || ! $str($o['text'] ?? null) || (isset($o['isCorrect']) && ! is_bool($o['isCorrect']))) {
                    $error = "Вопрос {$n}: у варианта нужны id, text и (необязательно) isCorrect: true/false";

                    return null;
                }
                if (isset($ids[$o['id']])) {
                    $error = "Вопрос {$n}: id вариантов должны быть уникальны";

                    return null;
                }
                $ids[$o['id']] = true;
                $isCorrect = $o['isCorrect'] ?? false;
                $correct += $isCorrect ? 1 : 0;
                $clean[] = ['id' => $o['id'], 'text' => $o['text'], 'isCorrect' => $isCorrect];
            }
            if ($correct === 0 || ($type === 'SINGLE_CHOICE' && $correct !== 1)) {
                $error = $type === 'SINGLE_CHOICE' ? "Вопрос {$n}: нужен ровно один верный вариант" : "Вопрос {$n}: нужен хотя бы один верный вариант";

                return null;
            }

            return ['options' => $clean];
        }

        if ($type === 'MATCHING') {
            $pairs = $payload['matchingPairs'] ?? null;
            $arrayIsListFunction = function (array $array): bool {
                if (function_exists('array_is_list')) {
                    return array_is_list($array);
                }
                if ($array === []) {
                    return true;
                }
                $current_key = 0;
                foreach ($array as $key => $noop) {
                    if ($key !== $current_key) {
                        return false;
                    }
                    ++$current_key;
                }
                return true;
            };
            if (! is_array($pairs) || ! $arrayIsListFunction($pairs) || count($pairs) < 1 || count($pairs) > self::MAX_ITEMS) {
                $error = "Вопрос {$n}: нужно от 1 до ".self::MAX_ITEMS.' пар';

                return null;
            }
            $clean = [];
            $left = [];
            $right = [];
            foreach ($pairs as $p) {
                foreach (['leftId', 'leftText', 'rightId', 'rightText'] as $key) {
                    if (! is_array($p) || ! $str($p[$key] ?? null) || ($p[$key] ?? '') === '') {
                        $error = "Вопрос {$n}: у пары нужны leftId, leftText, rightId, rightText";

                        return null;
                    }
                }
                if (isset($left[$p['leftId']]) || isset($right[$p['rightId']])) {
                    $error = "Вопрос {$n}: id в парах должны быть уникальны";

                    return null;
                }
                $left[$p['leftId']] = $right[$p['rightId']] = true;
                $clean[] = ['leftId' => $p['leftId'], 'leftText' => $p['leftText'], 'rightId' => $p['rightId'], 'rightText' => $p['rightText']];
            }

            return ['matchingPairs' => $clean];
        }

        // OPEN_ANSWER
        $answers = $payload['correctAnswers'] ?? null;
        $arrayIsListFunction = function (array $array): bool {
            if (function_exists('array_is_list')) {
                return array_is_list($array);
            }
            if ($array === []) {
                return true;
            }
            $current_key = 0;
            foreach ($array as $key => $noop) {
                if ($key !== $current_key) {
                    return false;
                }
                ++$current_key;
            }
            return true;
        };
        if (! is_array($answers) || ! $arrayIsListFunction($answers) || count($answers) < 1 || count($answers) > self::MAX_ITEMS) {
            $error = "Вопрос {$n}: укажите хотя бы один верный ответ (correctAnswers)";

            return null;
        }
        foreach ($answers as $a) {
            if (! $str($a) || Text::trim($a) === '') {
                $error = "Вопрос {$n}: верные ответы — непустые строки";

                return null;
            }
        }
        if (isset($payload['caseSensitive']) && ! is_bool($payload['caseSensitive'])) {
            $error = "Вопрос {$n}: caseSensitive — true или false";

            return null;
        }

        return ['correctAnswers' => $answers, 'caseSensitive' => $payload['caseSensitive'] ?? false];
    }
}
