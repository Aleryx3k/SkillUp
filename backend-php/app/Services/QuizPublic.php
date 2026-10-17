<?php

namespace App\Services;

/**
 * Вопросы теста для клиента (перенос backend/src/services/quizPublic.ts).
 * Правильные ответы наружу не уходят: пары сопоставления получают непрозрачные id (HMAC от вопроса
 * и исходного id), правые части перемешиваются равномерной перестановкой Фишера — Йетса.
 */
final class QuizPublic
{
    public static function secret(): string
    {
        return (string) (config('skillup.quiz_id_secret') ?: config('skillup.jwt.secret'));
    }

    public static function opaqueId(string $questionId, string $side, string $id): string
    {
        return $side.substr(hash_hmac('sha256', "{$questionId}:{$side}:{$id}", self::secret()), 0, 16);
    }

    /**
     * @param  list<array{leftId: string, leftText: string, rightId: string, rightText: string}>  $pairs
     * @param  (callable(int, int): int)|null  $random  random(min, max), для тестов
     * @return list<array{leftId: string, leftText: string, rightId: string, rightText: string}>
     */
    public static function matchingPairs(string $questionId, array $pairs, ?callable $random = null): array
    {
        $random ??= fn (int $min, int $max) => random_int($min, $max);
        $rights = array_map(fn ($p) => ['rightId' => self::opaqueId($questionId, 'r', (string) $p['rightId']), 'rightText' => $p['rightText']], $pairs);
        for ($i = count($rights) - 1; $i > 0; $i--) {
            $j = $random(0, $i);
            [$rights[$i], $rights[$j]] = [$rights[$j], $rights[$i]];
        }

        return array_map(fn ($p, $i) => [
            'leftId' => self::opaqueId($questionId, 'l', (string) $p['leftId']),
            'leftText' => $p['leftText'],
            'rightId' => $rights[$i]['rightId'],
            'rightText' => $rights[$i]['rightText'],
        ], $pairs, array_keys($pairs));
    }

    /**
     * Payload вопроса без правильных ответов: у вариантов только {id, text}, без correctAnswers и caseSensitive.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>|stdClass  пустой payload остаётся объектом {}
     */
    public static function sanitizePayload(string $questionId, array $payload): array|\stdClass
    {
        // Белый список: наружу идут только варианты {id, text} и пары сопоставления. Любой другой ключ
        // (пояснение, подсказка, правильные ответы) остаётся на сервере, даже если его добавят позже.
        $out = [];
        if (isset($payload['options']) && is_array($payload['options'])) {
            $out['options'] = array_map(fn ($o) => ['id' => $o['id'] ?? null, 'text' => $o['text'] ?? null], $payload['options']);
        }
        if (isset($payload['matchingPairs']) && is_array($payload['matchingPairs'])) {
            $pairs = array_map(fn ($p) => [
                'leftId' => (string) ($p['leftId'] ?? ''),
                'leftText' => $p['leftText'] ?? '',
                'rightId' => (string) ($p['rightId'] ?? ''),
                'rightText' => $p['rightText'] ?? '',
            ], array_values($payload['matchingPairs']));
            $out['matchingPairs'] = self::matchingPairs($questionId, $pairs);
        }

        return $out === [] ? new \stdClass : $out;
    }
}
