<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Системные параметры (ПР №16): настраиваются администратором в БД и переопределяют config('reports.*').
 * Читаются один раз за процесс (кэш), при сохранении кэш сбрасывается.
 */
final class Settings
{
    /** Ключ в таблице settings => [ключ конфига, подпись для админки, максимальная длина]. */
    public const DEFINITIONS = [
        'report.organization' => ['config' => 'reports.organization', 'label' => 'Организация', 'max' => 120],
        'report.unit' => ['config' => 'reports.unit', 'label' => 'Подразделение', 'max' => 120],
        'report.system' => ['config' => 'reports.system', 'label' => 'Наименование системы', 'max' => 160],
        'report.system_id' => ['config' => 'reports.system_id', 'label' => 'Идентификатор объекта', 'max' => 60],
        'report.url' => ['config' => 'reports.url', 'label' => 'URL системы', 'max' => 200],
        'report.signer_position' => ['config' => 'reports.signer.position', 'label' => 'Должность подписанта', 'max' => 120],
        'report.signer_name' => ['config' => 'reports.signer.name', 'label' => 'Ф.И.О. подписанта', 'max' => 120],
        'report.normative' => ['config' => 'reports.normative', 'label' => 'Нормативный документ', 'max' => 300],
    ];

    private const CACHE_KEY = 'skillup.settings';

    /** Все сохранённые параметры (пустой массив, если таблицы ещё нет). */
    public static function all(): array
    {
        try {
            return (array) Cache::rememberForever(self::CACHE_KEY, function (): array {
                return DB::table('settings')->pluck('value', 'key')->all();
            });
        } catch (\Throwable $exception) {
            return [];
        }
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        $values = self::all();

        return isset($values[$key]) && $values[$key] !== null && $values[$key] !== '' ? (string) $values[$key] : $default;
    }

    public static function set(string $key, ?string $value): void
    {
        DB::table('settings')->updateOrInsert(
            ['key' => $key],
            ['value' => $value, 'updated_at' => now('UTC')->format('Y-m-d H:i:s.v')]
        );
        Cache::forget(self::CACHE_KEY);
    }

    /** Переносит значения из БД в config — дальше отчёты читают их как обычные настройки. */
    public static function apply(): void
    {
        foreach (self::DEFINITIONS as $key => $definition) {
            $value = self::get($key);
            if ($value !== null) {
                config([$definition['config'] => $value]);
            }
        }
    }

    /** Заполняет пустую таблицу значениями по умолчанию из config. */
    public static function seedDefaults(): int
    {
        $created = 0;
        foreach (self::DEFINITIONS as $key => $definition) {
            if (self::get($key) !== null) {
                continue;
            }
            self::set($key, (string) config($definition['config']));
            $created++;
        }

        return $created;
    }
}
