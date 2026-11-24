<?php

namespace App\Providers;

use App\Http\Controllers\Api\AuthController;
use App\Models\ApiDate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Review;
use App\Models\User;
use App\Services\Chat\WebinarHub;
use App\Support\JwtTokens;
use App\Support\PublicCatalogCache;
use App\Support\Role;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use RuntimeException;
use Throwable;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(JwtTokens::class, fn () => JwtTokens::fromConfig());
        $this->app->singleton(WebinarHub::class, fn ($app) => new WebinarHub($app->make(JwtTokens::class), null, (array) config('skillup.webrtc')));
    }

    public function boot(): void
    {
        // Дата, попавшая в ответ напрямую (не через модель), сериализуется так же, как у Prisma.
        Carbon::serializeUsing(fn (Carbon $date) => ApiDate::format($date));

        $this->applySystemSettings();
        $this->guardConfiguration();
        $this->configureRateLimits();
        $this->registerPublicCacheInvalidation();
    }

    /** Системные параметры из БД переопределяют config('reports.*'); до миграций таблицы может не быть. */
    private function applySystemSettings(): void
    {
        try {
            \App\Services\Settings::apply();
        } catch (Throwable $exception) {
            // Первый запуск или миграции: работаем на значениях из config.
        }
    }

    /**
     * Автоматический сброс кэша публичной витрины при изменениях курсов, модулей, уроков,
     * записей, отзывов и профилей преподавателей (работает без Cache::tags()).
     */
    private function registerPublicCacheInvalidation(): void
    {
        $forgetCourses = function (): void {
            try {
                PublicCatalogCache::forgetCourses();
            } catch (Throwable $e) {
                // Игнорируем сбой кэша (например, при раннем запуске миграций до создания таблицы cache).
            }
        };
        $forgetAll = function (): void {
            try {
                PublicCatalogCache::forgetAll();
            } catch (Throwable $e) {
                // Игнорируем сбой кэша при раннем запуске CLI.
            }
        };

        Course::saved($forgetAll);
        Course::deleted($forgetAll);
        Module::saved($forgetCourses);
        Module::deleted($forgetCourses);
        Lesson::saved($forgetCourses);
        Lesson::deleted($forgetCourses);
        Enrollment::saved($forgetCourses);
        Enrollment::deleted($forgetCourses);
        Review::saved($forgetCourses);
        Review::deleted($forgetCourses);

        $onUserChange = function (User $user) use ($forgetAll): void {
            if ($user->role === Role::TEACHER || $user->getOriginal('role') === Role::TEACHER) {
                $forgetAll();
            }
        };
        User::saved($onUserChange);
        User::deleted($onUserChange);
    }

    /**
     * Ограничение попыток (R11 в docs/PHP_DESIGN.md): в Node подбирать пароль и код 2FA можно было без конца.
     * Превышение — 429 «Слишком много запросов. Подождите немного.» с заголовком Retry-After.
     */
    private function configureRateLimits(): void
    {
        $limits = config('skillup.rate_limits');

        RateLimiter::for('login', function (Request $request) use ($limits) {
            // Ключ строится по найденной учётной записи: MySQL считает «a@x» и «a\u{200B}@x» одним адресом
            // (collation), и ключ по написанию позволил бы обходить лимит вариантами записи.
            $email = $request->json('email');
            $normalized = is_string($email) ? AuthController::normalizeEmail($email) : '';
            $account = $normalized === '' ? null : User::query()->where('email', $normalized)->value('id');

            return [
                // Подбор пароля к одной учётной записи…
                Limit::perMinute($limits['login_per_email'])->by('login:'.($account ?? $normalized).'|'.$request->ip()),
                // …и перебор адресов с одного IP.
                Limit::perMinute($limits['login_per_ip'])->by('login-ip:'.$request->ip()),
            ];
        });
        RateLimiter::for('two-factor', fn (Request $request) => Limit::perMinute($limits['two_factor'])->by($this->limitKey('2fa', $request)));
        // Сдача теста: у ответа есть оракул «верно/неверно», безлимитные попытки позволяют подобрать ответ перебором.
        RateLimiter::for('quiz-submit', fn (Request $request) => Limit::perMinute($limits['quiz_submit'])->by($this->limitKey('quiz-submit', $request)));
        // Практика: ответ проверяется на сервере, поэтому лимит защищает от перебора.
        RateLimiter::for('lab', fn (Request $request) => Limit::perMinute($limits['lab'])->by($this->limitKey('lab', $request)));
        // Загрузка видео и запуск субтитров: каждый вызов — минуты работы ffmpeg/whisper на сервере.
        RateLimiter::for('video-upload', fn (Request $request) => Limit::perMinute($limits['video_upload'])->by($this->limitKey('video-upload', $request)));
        // Плейлист и подписанный ключ: каждый вызов читает хранилище и подписывает ссылки на сегменты.
        RateLimiter::for('video-playlist', fn (Request $request) => Limit::perMinute((int) config('skillup.rate_limits.video_playlist'))->by($this->limitKey('video-playlist', $request)));
        RateLimiter::for('video-key', fn (Request $request) => Limit::perMinute((int) config('skillup.rate_limits.video_key'))->by('video-key:'.$request->ip()));
        // Публичная проверка сертификатов: код — 64 бита, но перебор без ограничения не нужен никому.
        RateLimiter::for('verify', fn (Request $request) => Limit::perMinute($limits['verify_per_ip'])->by('verify:'.$request->ip()));
        RateLimiter::for('register', fn (Request $request) => Limit::perMinute($limits['register_per_ip'])->by('register:'.$request->ip()));
        // Публичная часть без входа: чтение каталога, отправка форм (заявка, обращение), сообщения в обращении.
        RateLimiter::for('public-read', fn (Request $request) => Limit::perMinute($limits['public_read_per_ip'])->by('public-read:'.$request->ip()));
        RateLimiter::for('public-form', fn (Request $request) => Limit::perMinute($limits['public_form_per_ip'])->by('public-form:'.$request->ip()));
        RateLimiter::for('support-message', fn (Request $request) => Limit::perMinute($limits['support_message_per_ip'])->by('support-message:'.$request->ip()));
    }

    /**
     * Ключ лимита: вошедший пользователь считается по id (повторный вход счётчик не сбрасывает), гость — по адресу.
     */
    private function limitKey(string $prefix, Request $request): string
    {
        $user = $request->user();

        return $prefix.':'.($user !== null ? $user->id : $request->ip());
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
        if (in_array((string) config('skillup.jitsi.app_secret'), config('skillup.insecure_jitsi_secrets'), true) || strlen((string) config('skillup.jitsi.app_secret')) < 16) {
            throw new RuntimeException('JITSI_APP_SECRET не задан, совпадает с учебным значением или короче 16 символов: подпись токенов вебинаров была бы подделываема. Задайте тот же секрет, что у сервера Jitsi.');
        }
        if (config('app.debug')) {
            throw new RuntimeException('В production нельзя включать APP_DEBUG: ошибки раскрыли бы SQL и пути к файлам.');
        }
        if (! config('skillup.captcha.enabled')) {
            throw new RuntimeException('В production нельзя отключать капчу (CAPTCHA_ENABLED=false): публичные формы остались бы без защиты от ботов.');
        }
        if ((string) config('app.key') === '') {
            throw new RuntimeException('Не задан APP_KEY: без него не расшифровать секреты 2FA. Выполните php artisan key:generate.');
        }
        if (in_array((string) config('cache.default'), ['array', 'file', 'null'], true)) {
            throw new RuntimeException('CACHE_STORE должен быть database, redis или memcached: от кэша зависят одноразовость кодов 2FA и счётчики лимитов, на array/file/null они не работают.');
        }
    }
}
