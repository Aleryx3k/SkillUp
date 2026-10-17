<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица assignment_submissions (model AssignmentSubmission в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['content', 'file_url'])]
class AssignmentSubmission extends Model
{
    protected $table = 'assignment_submissions';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'file_url' => null,
        'status' => 'SUBMITTED',
        'score' => null,
        'feedback' => null,
        'graded_at' => null,
    ];

    public const CREATED_AT = 'submitted_at';
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'submitted_at' => 'datetime',
            'graded_at' => 'datetime',
        ];
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(Assignment::class, 'assignment_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
