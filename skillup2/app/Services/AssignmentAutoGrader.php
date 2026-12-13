<?php

namespace App\Services;

use App\Models\Assignment;

/**
 * Автоматическая предварительная проверка практических заданий:
 * проверяет объём ответа и наличие ключевых терминов/конструкций,
 * выставляя балл и понятный комментарий студенту.
 */
class AssignmentAutoGrader
{
    /**
     * @return array{score: int, feedback: string}|null
     */
    public function evaluate(Assignment $assignment, ?string $content, ?string $fileUrl, bool $forceWhenNoKeywords = false): ?array
    {
        $maxScore = max(1, (int) $assignment->max_score);
        $minLength = max(1, (int) $assignment->auto_check_min_length);
        $text = trim((string) $content);
        $hasFile = $fileUrl !== null && trim($fileUrl) !== '';

        if ($text === '' && ! $hasFile) {
            return null;
        }

        $keywords = $this->normalizeKeywords($assignment->auto_check_keywords);

        if ($keywords === [] && ! $forceWhenNoKeywords) {
            return null;
        }

        if ($text === '' && $hasFile) {
            return [
                'score' => (int) round($maxScore * 0.75),
                'feedback' => 'Автопроверка: файл с решением загружен и принят к проверке (предварительно 75%). Преподаватель может скорректировать балл вручную.',
            ];
        }

        $len = mb_strlen($text, 'UTF-8');
        $lengthOk = $len >= $minLength;

        if ($keywords === []) {
            $ratio = $lengthOk ? 0.85 : 0.50;
            $score = max(1, (int) round($maxScore * $ratio));
            $feedback = $lengthOk
                ? "Автопроверка: ответ принят (длина {$len} симв., требовалось от {$minLength}). Преподаватель может уточнить оценку."
                : "Автопроверка: ответ короче рекомендуемого объёма ({$len} из {$minLength} симв.). Добавьте детализацию.";

            return ['score' => min($maxScore, $score), 'feedback' => $feedback];
        }

        $matched = [];
        $missing = [];
        foreach ($keywords as $kw) {
            if (mb_stripos($text, $kw, 0, 'UTF-8') !== false) {
                $matched[] = $kw;
            } else {
                $missing[] = $kw;
            }
        }

        $total = count($keywords);
        $matchedCount = count($matched);

        if ($matchedCount > 0) {
            $kwRatio = $matchedCount / $total;
            $ratio = 0.4 + 0.6 * $kwRatio;
            if (! $lengthOk) {
                $ratio = min($ratio, 0.7);
            }
            $score = max(1, min($maxScore, (int) round($maxScore * $ratio)));
            $parts = [
                "Автопроверка: найдено ключевых элементов {$matchedCount} из {$total} (" . implode(', ', $matched) . ').',
            ];
            if ($missing !== []) {
                $parts[] = 'Рекомендуется дополнить: ' . implode(', ', $missing) . '.';
            }
            if (! $lengthOk) {
                $parts[] = "Ответ короткий ({$len} из {$minLength} симв.).";
            }

            return ['score' => $score, 'feedback' => implode(' ', $parts)];
        }

        $ratio = $lengthOk ? 0.40 : 0.25;
        if ($hasFile) {
            $ratio = max($ratio, 0.65);
        }
        $score = max(1, min($maxScore, (int) round($maxScore * $ratio)));
        $feedback = 'Автопроверка: в тексте не обнаружены ожидаемые ключевые термины (' . implode(', ', $keywords) . '). '
            . ($hasFile ? 'Прикреплённый файл учтён, итоговый балл может уточнить преподаватель.' : 'Дополните решение по теме задания.');

        return ['score' => $score, 'feedback' => $feedback];
    }

    /**
     * @param  mixed  $raw
     * @return string[]
     */
    private function normalizeKeywords($raw): array
    {
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $raw = is_array($decoded) ? $decoded : explode(',', $raw);
        }
        if (! is_array($raw)) {
            return [];
        }

        $out = [];
        foreach ($raw as $item) {
            if (! is_string($item)) {
                continue;
            }
            $trimmed = trim($item);
            if ($trimmed !== '') {
                $out[] = $trimmed;
            }
        }

        return array_values(array_unique($out));
    }
}
