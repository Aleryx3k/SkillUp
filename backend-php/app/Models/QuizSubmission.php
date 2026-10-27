<?php

namespace App\Models;

use App\Casts\JsonObject;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица quiz_submissions (model QuizSubmission в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class QuizSubmission extends Model
{
    use \App\Models\Concerns\SerializesJsonObjects;

    protected $fillable = [];
    protected $casts = [
        'score' => 'integer',
        'passed' => 'boolean',
        'answers_payload' => JsonObject::class,
        'submitted_at' => 'datetime',
    ];
    protected $table = 'quiz_submissions';
    public const CREATED_AT = 'submitted_at';
    public const UPDATED_AT = null;
    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class, 'quiz_id');
    }
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
