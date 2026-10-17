<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица webinar_attendance (model WebinarAttendance в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
#[Fillable([])]
class WebinarAttendance extends Model
{
    protected $table = 'webinar_attendance';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'left_at' => null,
        'duration_sec' => 0,
    ];

    public const CREATED_AT = 'joined_at';
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'joined_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'left_at' => 'datetime',
            'duration_sec' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function webinar(): BelongsTo
    {
        return $this->belongsTo(Webinar::class, 'webinar_id');
    }
}
