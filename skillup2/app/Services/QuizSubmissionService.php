<?php

namespace App\Services;

use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Обработка и сохранение сдачи тестов.
 */
class QuizSubmissionService
{
    public const MAX_STRING = 5000;

    /**
     * @return array{result: array<string, mixed>, submission: ?QuizSubmission, maxAttemptsReached: bool, maxAttempts: int, rewardXp: int, passed: bool}
     */
    public function submit(Quiz $quiz, User $user, stdClass $rawAnswers): array
    {
        $questions = $quiz->questions->map(fn ($q) => [
            'id' => $q->id,
            'type' => $q->type,
            'points' => $q->points,
            'payload' => $q->payload ?? [],
        ])->all();

        $answers = self::normalizeAnswers($questions, $rawAnswers);
        $resolved = QuizPublic::resolveMatchingAnswers($questions, $answers);
        $result = QuizEngine::evaluate($questions, $resolved);
        $passed = $result['percentage'] >= $quiz->passing_score;

        $stored = $resolved;
        $userId = $user->id;
        $max = (int) config('skillup.quiz_max_attempts');
        $previousBest = null;

        $submission = DB::transaction(function () use ($quiz, $userId, $result, $passed, $stored, $max, &$previousBest) {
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
            return [
                'result' => $result,
                'submission' => null,
                'maxAttemptsReached' => true,
                'maxAttempts' => $max,
                'rewardXp' => 0,
                'passed' => $passed,
            ];
        }

        $maxPoints = (int) $result['maxPossiblePoints'];
        $rewardXp = max(0, Xp::quizPoints($result['percentage'], $maxPoints) - ($previousBest === null ? 0 : Xp::quizPoints($previousBest, $maxPoints)));

        return [
            'result' => $result,
            'submission' => $submission,
            'maxAttemptsReached' => false,
            'maxAttempts' => $max,
            'rewardXp' => $rewardXp,
            'passed' => $passed,
        ];
    }

    /**
     * @param  list<array{id: string, type: string, points: int, payload: array<string, mixed>}>  $questions
     * @return array<string, array<string, mixed>>
     */
    public static function normalizeAnswers(array $questions, stdClass $raw): array
    {
        $out = [];
        foreach ($questions as $q) {
            $given = $raw->{$q['id']} ?? null;
            if (! $given instanceof stdClass) {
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

    private static function normalizeChoice(stdClass $given, int $options): array
    {
        $ids = $given->selectedOptionIds ?? [];
        if (! is_array($ids)) {
            return ['selectedOptionIds' => [null]];
        }

        return ['selectedOptionIds' => array_values(array_unique(array_map(fn ($id) => is_string($id) && mb_strlen($id) <= self::MAX_STRING ? $id : null, array_slice($ids, 0, $options + 1))))];
    }

    private static function normalizeMatching(stdClass $given, int $pairs): array
    {
        $list = $given->matchingAnswers ?? [];
        if (! is_array($list)) {
            return [];
        }
        $str = fn ($v) => is_string($v) && mb_strlen($v) <= self::MAX_STRING ? $v : null;

        return ['matchingAnswers' => array_map(
            fn ($m) => $m instanceof stdClass ? ['leftId' => $str($m->leftId ?? null), 'rightId' => $str($m->rightId ?? null)] : ['leftId' => null, 'rightId' => null],
            array_slice($list, 0, $pairs + 1),
        )];
    }
}
