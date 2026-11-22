<?php

namespace App\Support;

use Illuminate\Database\QueryException;

/**
 * Распознавание ошибок SQL в Laravel 8 (где нет UniqueConstraintViolationException из Laravel 10+).
 */
final class Sql
{
    public static function isUniqueViolation(QueryException $exception): bool
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $driverCode = (int) ($exception->errorInfo[1] ?? 0);

        if ($sqlState === '23505') {
            return true;
        }

        if ($sqlState === '23000' && $driverCode === 1062) {
            return true;
        }

        if ($sqlState === '23000' && in_array($driverCode, [19, 1555, 2067], true)) {
            return stripos($exception->getMessage(), 'UNIQUE constraint failed') !== false;
        }

        return false;
    }
}
