<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица materials (model Material в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class Material extends Model
{
    protected $fillable = ['title'];
    protected $casts = [
        'size_bytes' => 'integer',
        'created_at' => 'datetime',
    ];
    protected $table = 'materials';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'mime_type' => null,
        'size_bytes' => null,
    ];
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'lesson_id');
    }
}
