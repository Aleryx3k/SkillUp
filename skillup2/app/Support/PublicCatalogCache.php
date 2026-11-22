<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

/**
 * Кэширование публичной витрины (/v1/public/courses без поиска и /v1/public/teachers) на простых ключах
 * без Cache::tags(): безопасно для драйвера database на Open Server 5.4.3 и драйвера array в тестах.
 */
final class PublicCatalogCache
{
    /** Время жизни кэша витрины: 10 минут. */
    public const TTL_SECONDS = 600;

    public const KEY_COURSES_DEFAULT = 'skillup:public:courses:v1';

    public const KEY_COURSES_KEYS = 'skillup:public:courses:keys:v1';

    public const KEY_TEACHERS = 'skillup:public:teachers:v1';

    private const MAX_TRACKED_KEYS = 50;

    /**
     * Ключ кэша для публичного списка курсов с учётом нормализованных фильтров.
     *
     * @param  array<string, scalar|null>  $filters
     */
    public static function coursesKey(array $filters = []): string
    {
        $normalized = [];
        foreach ($filters as $k => $v) {
            if ($v !== null && $v !== '') {
                $normalized[(string) $k] = is_string($v) ? Text::trim($v) : $v;
            }
        }
        if ($normalized === []) {
            return self::KEY_COURSES_DEFAULT;
        }
        ksort($normalized);

        return self::KEY_COURSES_DEFAULT.':'.md5((string) json_encode($normalized));
    }

    /**
     * Возвращает кэшированный список публичных курсов или вычисляет и сохраняет его.
     *
     * @param  array<string, scalar|null>  $filters
     * @param  callable(): array<int, array<string, mixed>>  $resolver
     * @return array<int, array<string, mixed>>
     */
    public static function rememberCourses(array $filters, callable $resolver): array
    {
        $key = self::coursesKey($filters);
        if ($key !== self::KEY_COURSES_DEFAULT) {
            self::trackCourseKey($key);
        }

        return Cache::remember($key, self::TTL_SECONDS, $resolver);
    }

    /**
     * Возвращает кэшированный список преподавателей витрины или вычисляет и сохраняет его.
     *
     * @param  callable(): array<int, array<string, mixed>>  $resolver
     * @return array<int, array<string, mixed>>
     */
    public static function rememberTeachers(callable $resolver): array
    {
        return Cache::remember(self::KEY_TEACHERS, self::TTL_SECONDS, $resolver);
    }

    /** Сбрасывает кэш публичного каталога курсов (основной и все зарегистрированные варианты фильтров). */
    public static function forgetCourses(): void
    {
        Cache::forget(self::KEY_COURSES_DEFAULT);

        $keys = Cache::get(self::KEY_COURSES_KEYS, []);
        if (is_array($keys)) {
            foreach ($keys as $key) {
                if (is_string($key) && $key !== '') {
                    Cache::forget($key);
                }
            }
        }
        Cache::forget(self::KEY_COURSES_KEYS);
    }

    /** Сбрасывает кэш публичного списка преподавателей. */
    public static function forgetTeachers(): void
    {
        Cache::forget(self::KEY_TEACHERS);
    }

    /** Сбрасывает весь кэш публичной витрины. */
    public static function forgetAll(): void
    {
        self::forgetCourses();
        self::forgetTeachers();
    }

    private static function trackCourseKey(string $key): void
    {
        $keys = Cache::get(self::KEY_COURSES_KEYS, []);
        if (! is_array($keys)) {
            $keys = [];
        }
        if (! in_array($key, $keys, true)) {
            if (count($keys) >= self::MAX_TRACKED_KEYS) {
                $evicted = array_shift($keys);
                if (is_string($evicted)) {
                    Cache::forget($evicted);
                }
            }
            $keys[] = $key;
            Cache::put(self::KEY_COURSES_KEYS, $keys, self::TTL_SECONDS * 2);
        }
    }
}
