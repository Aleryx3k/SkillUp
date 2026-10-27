<?php

namespace App\Services;

/**
 * Проверка решений практики на сервере: верные ответы в браузер не отдаются, XP за задание начисляется только
 * за решение, которое прошло проверку здесь. Содержание заданий (строки, цвета) живёт на странице «Практика»;
 * менять его надо вместе с этим классом. Задание, для которого проверки нет, не засчитывается.
 */
final class LabAnswers
{
    /** Порядок строк в задании pz (номера строк в исходном порядке функции). */
    private const ORDER = [0, 1, 2, 3];

    /** Номер строки с ошибкой в задании bg (с нуля): `return` внутри цикла. */
    private const BUG_LINE = 4;

    /** Фон образца в задании ct и порог контраста уровня AA по WCAG. */
    private const CONTRAST_BG = '#7b8cff';

    private const AA = 4.5;

    /** Пары «структура — скобки» в задании mm. */
    private const PAIRS = ['list' => '[]', 'dict' => '{}', 'tuple' => '()'];

    public function supports(string $code): bool
    {
        return in_array($code, ['pz', 'bg', 'ct', 'mm'], true);
    }

    /**
     * @param  bool  $final  true — решение целиком (засчитывается); false — промежуточная проверка (для mm достаточно одной пары)
     * @return array{correct: bool, message: string}
     * @param mixed $answer
     */
    public function verify(string $code, $answer, bool $final = true): array
    {
        switch ($code) {
            case 'pz':
                return $this->order($answer);
            case 'bg':
                return $this->bug($answer);
            case 'ct':
                return $this->contrast($answer);
            case 'mm':
                return $this->pairs($answer, $final);
            default:
                return ['correct' => false, 'message' => 'Задание не проверяется'];
        }
    }

    /**
     * @param mixed $answer
     */
    private function order($answer): array
    {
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
        if (is_array($answer) && $arrayIsListFunction($answer) && $answer === self::ORDER) {
            return ['correct' => true, 'message' => 'Верно: определение, тело и вызов в нужном порядке.'];
        }

        return ['correct' => false, 'message' => 'Порядок неверный. Функцию сначала определяют, потом вызывают.'];
    }

    /**
     * @param mixed $answer
     */
    private function bug($answer): array
    {
        if ($answer === self::BUG_LINE) {
            return ['correct' => true, 'message' => 'Верно: return внутри цикла завершает функцию после первого элемента.'];
        }
        $line = is_int($answer) && $answer >= 0 && $answer <= self::BUG_LINE ? $answer + 1 : null;

        return ['correct' => false, 'message' => $line === null ? 'Ответ неверный.' : "Строка {$line} в порядке. Посмотрите, что происходит внутри цикла."];
    }

    /**
     * @param mixed $answer
     */
    private function contrast($answer): array
    {
        if (! is_int($answer) || $answer < 0 || $answer > 100) {
            return ['correct' => false, 'message' => 'Ответ неверный.'];
        }
        $ratio = $this->ratio($this->gray($answer), self::CONTRAST_BG);
        $text = number_format($ratio, 1, '.', '');
        if ($ratio >= self::AA) {
            return ['correct' => true, 'message' => "Верно: контраст {$text}:1 проходит уровень AA."];
        }

        return ['correct' => false, 'message' => "Контраст {$text}:1 ниже 4,5:1. Сделайте текст темнее или светлее."];
    }

    /**
     * @param mixed $answer
     */
    private function pairs($answer, bool $final): array
    {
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
        $valid = is_array($answer) && $answer !== [] && ! $arrayIsListFunction($answer)
            && count(array_diff_key($answer, self::PAIRS)) === 0;
        if (! $valid) {
            return ['correct' => false, 'message' => 'Ответ неверный.'];
        }
        foreach ($answer as $name => $brackets) {
            if ($brackets !== self::PAIRS[$name]) {
                return ['correct' => false, 'message' => "{$name} — не ".(is_string($brackets) ? $brackets : '?').'. Попробуйте ещё раз.'];
            }
        }
        if (count($answer) < count(self::PAIRS)) {
            return $final
                ? ['correct' => false, 'message' => 'Найдены не все пары.']
                : ['correct' => true, 'message' => array_key_last($answer).' — '.end($answer).'. Дальше.'];
        }

        return ['correct' => true, 'message' => 'Верно: все пары найдены.'];
    }

    private function gray(int $lightness): string
    {
        $v = str_pad(dechex((int) round($lightness / 100 * 255)), 2, '0', STR_PAD_LEFT);

        return "#{$v}{$v}{$v}";
    }

    /** Яркость цвета по WCAG 2.x (sRGB → линейная). */
    private function luminance(string $hex): float
    {
        $n = hexdec((string) substr($hex, 1));
        $channels = array_map(function (int $v): float {
            $c = $v / 255;

            return $c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
        }, [($n >> 16) & 255, ($n >> 8) & 255, $n & 255]);

        return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
    }

    private function ratio(string $a, string $b): float
    {
        $l = [$this->luminance($a), $this->luminance($b)];
        rsort($l);

        return ($l[0] + 0.05) / ($l[1] + 0.05);
    }
}
