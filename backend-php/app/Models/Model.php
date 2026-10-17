<?php

namespace App\Models;

use DateTimeInterface;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model as EloquentModel;

/**
 * Базовая модель SkillUp: UUID-ключи (как @default(uuid()) в Prisma) и даты в формате,
 * который отдавал Node: 2026-10-15T12:00:00.000Z (UTC, миллисекунды).
 */
abstract class Model extends EloquentModel
{
    use HasUuids;

    /** Колонки DATETIME(3): миллисекунды сохраняются, как у Prisma (иначе обрезались бы до секунд). */
    protected $dateFormat = 'Y-m-d H:i:s.v';

    /** Время всегда в UTC, а сериализация — ровно как у Prisma/JSON.stringify. */
    protected function serializeDate(DateTimeInterface $date): string
    {
        return ApiDate::format($date);
    }

    /**
     * Запись времени в БД — всегда в UTC, как new Date(...) в Node: «2026-10-20T10:00:00+03:00»
     * сохраняется как 07:00. Без этого Eloquent записал бы «стенные часы» 10:00 и сдвинул бы время.
     * Строка без смещения трактуется как UTC (часовой пояс приложения).
     */
    public function fromDateTime($value)
    {
        return empty($value) ? $value : $this->asDateTime($value)->utc()->format($this->getDateFormat());
    }
}
