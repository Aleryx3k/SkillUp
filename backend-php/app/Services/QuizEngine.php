<?php

namespace App\Services;

use App\Support\Text;

/**
 * Автопроверка теста (перенос backend/src/services/quizEngine.ts, правила совпадают с Node):
 *  - SINGLE/MULTIPLE_CHOICE: множество выбранных id совпадает с множеством верных (частичных баллов нет);
 *  - MATCHING: столько же пар, сколько в вопросе, и каждая верная пара есть среди ответов;
 *  - OPEN_ANSWER: ответ после trim равен одному из correctAnswers (без учёта регистра, если нет caseSensitive);
 *  - percentage = round(набрано / максимум × 100), максимум — сумма баллов всех вопросов (0, если вопросов нет).
 * Ответ в неожиданной форме (не массив, не строка) просто считается неверным: в Node такой запрос падал.
 */
final class QuizEngine
{
    /**
     * @param  list<array{id: string, type: string, points: int, payload: array<string, mixed>}>  $questions
     * @param  array<string, mixed>  $userAnswers  ответы по id вопроса (после resolveMatchingAnswers)
     * @return array{totalEarnedPoints: int, maxPossiblePoints: int, percentage: int, detailedResults: list<array{questionId: string, isCorrect: bool, points: int}>}
     */
    public static function evaluate(array $questions, array $userAnswers): array
    {
        $earnedTotal = 0;
        $max = 0;
        $details = [];

        foreach ($questions as $q) {
            $max += $q['points'];
            $answer = $userAnswers[$q['id']] ?? null;
            if (! is_array($answer)) {
                $details[] = ['questionId' => $q['id'], 'isCorrect' => false, 'points' => 0];

                continue;
            }

            switch ($q['type']) {
                case 'SINGLE_CHOICE':
                case 'MULTIPLE_CHOICE':
                    $isCorrect = self::choiceCorrect($q['payload'], $answer);
                    break;
                case 'MATCHING':
                    $isCorrect = self::matchingCorrect($q['payload'], $answer);
                    break;
                case 'OPEN_ANSWER':
                    $isCorrect = self::openCorrect($q['payload'], $answer);
                    break;
                default:
                    $isCorrect = false;
                    break;
            }
            $earned = $isCorrect ? $q['points'] : 0;
            $earnedTotal += $earned;
            $details[] = ['questionId' => $q['id'], 'isCorrect' => $isCorrect, 'points' => $earned];
        }

        return [
            'totalEarnedPoints' => $earnedTotal,
            'maxPossiblePoints' => $max,
            'percentage' => $max === 0 ? 0 : (int) round($earnedTotal / $max * 100),
            'detailedResults' => $details,
        ];
    }

    private static function choiceCorrect(array $payload, array $answer): bool
    {
        $correct = [];
        foreach ((array) ($payload['options'] ?? []) as $option) {
            if (is_array($option) && ! empty($option['isCorrect'])) {
                $correct[] = (string) ($option['id'] ?? '');
            }
        }
        $selected = $answer['selectedOptionIds'] ?? [];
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
        if (! is_array($selected) || ! $arrayIsListFunction($selected)) {
            return false;
        }
        foreach ($selected as $id) {
            if (! is_string($id)) {
                return false;
            }
        }
        sort($correct, SORT_STRING);
        sort($selected, SORT_STRING);

        return $correct === $selected;
    }

    private static function matchingCorrect(array $payload, array $answer): bool
    {
        $pairs = (array) ($payload['matchingPairs'] ?? []);
        $given = $answer['matchingAnswers'] ?? [];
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
        if (! is_array($given) || ! $arrayIsListFunction($given) || count($pairs) !== count($given)) {
            return false;
        }
        foreach ($pairs as $pair) {
            $found = false;
            foreach ($given as $g) {
                if (is_array($g) && ($g['leftId'] ?? null) === ($pair['leftId'] ?? null) && ($g['rightId'] ?? null) === ($pair['rightId'] ?? null)) {
                    $found = true;
                    break;
                }
            }
            if (! $found) {
                return false;
            }
        }

        return true;
    }

    private static function openCorrect(array $payload, array $answer): bool
    {
        $input = is_string($answer['textAnswer'] ?? null) ? $answer['textAnswer'] : '';
        $caseSensitive = ! empty($payload['caseSensitive']);
        $input = Text::trim($input);
        $input = $caseSensitive ? $input : mb_strtolower($input);

        foreach ((array) ($payload['correctAnswers'] ?? []) as $valid) {
            if (! is_string($valid)) {
                continue;
            }
            $valid = Text::trim($valid);
            if (($caseSensitive ? $valid : mb_strtolower($valid)) === $input) {
                return true;
            }
        }

        return false;
    }
}
