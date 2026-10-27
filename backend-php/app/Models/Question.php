<?php

namespace App\Models;

use App\Casts\JsonObject;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица questions (model Question в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class Question extends Model
{
    use \App\Models\Concerns\SerializesJsonObjects;

    protected $fillable = ['type', 'prompt', 'points', 'payload', 'order_num'];
    protected $casts = [
        'points' => 'integer',
        'payload' => JsonObject::class,
        'order_num' => 'integer',
    ];
    protected $table = 'questions';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'points' => 1,
    ];
    public $timestamps = false;
    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class, 'quiz_id');
    }
}
