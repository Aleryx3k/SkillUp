<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица assignments (model Assignment в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class Assignment extends Model
{
    protected $fillable = ['title', 'description', 'max_score', 'due_date'];
    protected $casts = [
        'max_score' => 'integer',
        'due_date' => 'datetime',
        'created_at' => 'datetime',
    ];
    protected $table = 'assignments';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'description' => null,
        'max_score' => 100,
        'due_date' => null,
    ];
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'lesson_id');
    }
    public function submissions(): HasMany
    {
        return $this->hasMany(AssignmentSubmission::class, 'assignment_id');
    }
}
