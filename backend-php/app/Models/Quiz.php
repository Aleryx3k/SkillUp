<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица quizzes (model Quiz в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class Quiz extends Model
{
    protected $fillable = ['title', 'passing_score'];
    protected $casts = [
        'passing_score' => 'integer',
    ];
    protected $table = 'quizzes';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'passing_score' => 70,
    ];
    public $timestamps = false;
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'lesson_id');
    }
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class, 'quiz_id');
    }
    public function submissions(): HasMany
    {
        return $this->hasMany(QuizSubmission::class, 'quiz_id');
    }
}
