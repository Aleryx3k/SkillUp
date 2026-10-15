<?php

namespace App\Providers;

use App\Models\ApiDate;
use App\Support\JwtTokens;
use Illuminate\Support\Carbon;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(JwtTokens::class, fn () => JwtTokens::fromConfig());
    }

    public function boot(): void
    {
        // Дата, попавшая в ответ напрямую (не через модель), сериализуется так же, как у Prisma.
        Carbon::serializeUsing(fn (Carbon $date) => ApiDate::format($date));

        $this->guardConfiguration();
    }

    /**
     * Небезопасная конфигурация останавливает запуск сразу и с понятной причиной,
     * а не превращается в 500 на каждом запросе (R11 в docs/PHP_DESIGN.md).
     */
    private function guardConfiguration(): void
    {
        $secret = (string) config('skillup.jwt.secret');
        $secretProblem = strlen($secret) < 32
            ? 'JWT_SECRET не задан или короче 32 символов (HS256): укажите случайную строку, например php -r "echo bin2hex(random_bytes(32));"'
            : null;

        // artisan-команды (migrate, tinker) работают и без секрета, HTTP-приложение — нет.
        if ($secretProblem !== null && ! $this->app->runningInConsole()) {
            throw new RuntimeException($secretProblem);
        }

        if (! $this->app->isProduction()) {
            return;
        }
        if ($secretProblem !== null || in_array($secret, config('skillup.insecure_secrets'), true)) {
            throw new RuntimeException($secretProblem ?? 'JWT_SECRET совпадает с учебным значением: замените его.');
        }
        if (config('app.debug')) {
            throw new RuntimeException('В production нельзя включать APP_DEBUG: ошибки раскрыли бы SQL и пути к файлам.');
        }
        if ((string) config('app.key') === '') {
            throw new RuntimeException('Не задан APP_KEY: без него не расшифровать секреты 2FA. Выполните php artisan key:generate.');
        }
    }
}
