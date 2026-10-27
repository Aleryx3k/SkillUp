<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица enrollments (model Enrollment в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class Enrollment extends Model
{
    protected $fillable = [];
    protected $casts = [
        'progress' => 'integer',
        'completed' => 'boolean',
        'enrolled_at' => 'datetime',
    ];
    protected $table = 'enrollments';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'progress' => 0,
        'completed' => false,
    ];
    public const CREATED_AT = 'enrolled_at';
    public const UPDATED_AT = null;
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
