<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица webinars (model Webinar в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['title', 'start_time', 'end_time'])]
class Webinar extends Model
{
    protected $table = 'webinars';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'is_live' => false,
        'recording_s3_key' => null,
    ];

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'start_time' => 'datetime',
            'end_time' => 'datetime',
            'is_live' => 'boolean',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function attendance(): HasMany
    {
        return $this->hasMany(WebinarAttendance::class, 'webinar_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WebinarMessage::class, 'webinar_id');
    }

    public function pollVotes(): HasMany
    {
        return $this->hasMany(WebinarPollVote::class, 'webinar_id');
    }
}
