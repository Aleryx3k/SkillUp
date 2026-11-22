<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Опциональная пагинация (?page=&per_page=) с сохранением обратной совместимости со SPA:
 * без параметров page/per_page эндпоинты отдают плоский JSON-массив, с ними — объект {data, meta}.
 */
final class OptionalPagination
{
    public const DEFAULT_PER_PAGE = 20;

    public const MAX_PER_PAGE = 100;

    /**
     * Возвращает [page, perPage], если передан хотя бы один из параметров page/per_page, иначе null.
     *
     * @return array{page: int, perPage: int}|null
     */
    public static function parse(Request $request): ?array
    {
        if (! $request->query->has('page') && ! $request->query->has('per_page')) {
            return null;
        }

        $page = self::parsePositiveInt($request->query('page'), 1, 1, 1000000);
        $perPage = self::parsePositiveInt($request->query('per_page'), self::DEFAULT_PER_PAGE, 1, self::MAX_PER_PAGE);

        return ['page' => $page, 'perPage' => $perPage];
    }

    /**
     * Формирует стандартную обёртку ответа пагинации.
     *
     * @param  array<int, mixed>  $items
     * @return array{data: array<int, mixed>, meta: array{page: int, perPage: int, total: int, lastPage: int}}
     */
    public static function wrap(array $items, int $total, int $page, int $perPage): array
    {
        return [
            'data' => array_values($items),
            'meta' => [
                'page' => $page,
                'perPage' => $perPage,
                'total' => $total,
                'lastPage' => max(1, (int) ceil($total / max(1, $perPage))),
            ],
        ];
    }

    /**
     * @param  mixed  $raw
     */
    private static function parsePositiveInt($raw, int $default, int $min, int $max): int
    {
        if (is_int($raw)) {
            return max($min, min($max, $raw));
        }
        if (is_string($raw)) {
            $trimmed = trim($raw);
            if ($trimmed !== '' && preg_match('/^-?\d+$/', $trimmed) === 1) {
                return max($min, min($max, (int) $trimmed));
            }
        }

        return $default;
    }
}
