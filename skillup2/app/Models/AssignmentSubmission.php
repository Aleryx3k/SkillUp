<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица assignment_submissions (model AssignmentSubmission в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 *
 * @property string $id
 * @property string $assignment_id
 * @property string $student_id
 * @property ?string $content
 * @property ?string $file_url
 * @property string $status
 * @property ?int $score
 * @property ?string $feedback
 * @property bool $auto_graded
 */
class AssignmentSubmission extends Model
{
    protected $fillable = ['content', 'file_url'];
    protected $casts = [
        'score' => 'integer',
        'auto_graded' => 'boolean',
        'submitted_at' => 'datetime',
        'graded_at' => 'datetime',
    ];
    protected $table = 'assignment_submissions';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'file_url' => null,
        'status' => 'SUBMITTED',
        'score' => null,
        'feedback' => null,
        'auto_graded' => false,
        'graded_at' => null,
    ];
    public const CREATED_AT = 'submitted_at';
    public const UPDATED_AT = null;
    public function assignment(): BelongsTo
    {
        return $this->belongsTo(Assignment::class, 'assignment_id');
    }
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
