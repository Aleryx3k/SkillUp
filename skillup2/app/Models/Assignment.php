<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица assignments (model Assignment в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 *
 * @property string $id
 * @property string $lesson_id
 * @property string $title
 * @property ?string $description
 * @property int $max_score
 * @property ?\Illuminate\Support\Carbon $due_date
 * @property ?array $auto_check_keywords
 * @property int $auto_check_min_length
 */
class Assignment extends Model
{
    protected $fillable = ['title', 'description', 'max_score', 'due_date', 'auto_check_keywords', 'auto_check_min_length'];
    protected $casts = [
        'max_score' => 'integer',
        'due_date' => 'datetime',
        'created_at' => 'datetime',
        'auto_check_keywords' => 'array',
        'auto_check_min_length' => 'integer',
    ];
    protected $table = 'assignments';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'description' => null,
        'max_score' => 100,
        'due_date' => null,
        'auto_check_keywords' => null,
        'auto_check_min_length' => 20,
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
