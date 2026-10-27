<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица webinar_messages (model WebinarMessage в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class WebinarMessage extends Model
{
    protected $fillable = ['text'];
    protected $casts = [
        'created_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];
    protected $table = 'webinar_messages';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'user_id' => null,
        'role' => 'STUDENT',
        'deleted_at' => null,
    ];
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function webinar(): BelongsTo
    {
        return $this->belongsTo(Webinar::class, 'webinar_id');
    }
}
