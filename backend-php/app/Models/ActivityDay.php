<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица activity_days (model ActivityDay в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
#[Fillable([])]
class ActivityDay extends Model
{
    protected $table = 'activity_days';

    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'day' => 'date',
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
