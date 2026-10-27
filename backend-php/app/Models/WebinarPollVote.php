<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица webinar_poll_votes (model WebinarPollVote в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class WebinarPollVote extends Model
{
    protected $fillable = ['option_index'];
    protected $casts = [
        'option_index' => 'integer',
        'created_at' => 'datetime',
    ];
    protected $table = 'webinar_poll_votes';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
    public function webinar(): BelongsTo
    {
        return $this->belongsTo(Webinar::class, 'webinar_id');
    }
}
