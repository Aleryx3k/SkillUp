<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Собственная капча без сторонних сервисов (ТЗ FR-33, BR-13): арифметический пример и подписанный токен.
 * Токен не хранится: в нём срок и подпись ответа ключом приложения; повторное использование блокируется по метке в кэше.
 *
 * Честно о защите: пример решается программой за миллисекунды, поэтому капча отсекает только простых ботов. От
 * целенаправленного спама защищает ограничение частоты (throttle) на тех же маршрутах. Для замены на reCAPTCHA или
 * hCaptcha достаточно переписать этот класс: контроллеры вызывают только challenge() и passes().
 */
final class Captcha
{
    private const TTL = 300;

    /** @return array{token: string, question: string} */
    public function challenge(): array
    {
        $a = random_int(3, 19);
        $b = random_int(2, 9);
        switch (random_int(0, 2)) {
            case 0:
                [$text, $answer] = ["{$a} + {$b}", $a + $b];
                break;
            case 1:
                [$text, $answer] = ["{$a} − {$b}", $a - $b];
                break;
            default:
                [$text, $answer] = ["{$b} × {$a}", $b * $a];
                break;
        }
        $nonce = bin2hex(random_bytes(8));
        $exp = now()->timestamp + self::TTL;

        return ['token' => "{$nonce}.{$exp}.".$this->sign($nonce, $exp, $answer), 'question' => "Сколько будет {$text}?"];
    }

    /** Принимает ответ один раз; при отключённой капче (CAPTCHA_ENABLED=false, только для разработки и тестов) всегда истина. */
    public function passes(Request $request): bool
    {
        if (! config('skillup.captcha.enabled')) {
            return true;
        }
        $token = $request->input('captchaToken');
        $answer = $request->input('captchaAnswer');
        if (! is_string($token) || (! is_string($answer) && ! is_int($answer)) || ! preg_match('/^-?\d{1,4}$/', trim((string) $answer))) {
            return false;
        }
        $parts = explode('.', $token);
        if (count($parts) !== 3 || ! ctype_xdigit($parts[0]) || ! ctype_digit($parts[1]) || (int) $parts[1] < now()->timestamp) {
            return false;
        }
        if (! hash_equals($this->sign($parts[0], (int) $parts[1], (int) trim((string) $answer)), $parts[2])) {
            return false;
        }

        // Cache::add атомарна: из двух одновременных запросов с одним токеном пройдёт один.
        return Cache::add('captcha-used:'.$parts[0], 1, self::TTL + 60);
    }

    private function sign(string $nonce, int $exp, int $answer): string
    {
        return hash_hmac('sha256', "{$nonce}|{$exp}|{$answer}", (string) config('app.key'));
    }
}
