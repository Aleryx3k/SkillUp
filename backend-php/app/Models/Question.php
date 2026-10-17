<?php

namespace App\Models;

use App\Casts\JsonObject;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица questions (model Question в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['type', 'prompt', 'points', 'payload', 'order_num'])]
class Question extends Model
{
    protected $table = 'questions';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'points' => 1,
    ];

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'payload' => JsonObject::class,
            'order_num' => 'integer',
        ];
    }

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class, 'quiz_id');
    }
}
