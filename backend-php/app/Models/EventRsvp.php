<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица event_rsvps (model EventRsvp в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class EventRsvp extends Model
{
    protected $fillable = [];
    protected $casts = [
        'created_at' => 'datetime',
    ];
    protected $table = 'event_rsvps';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'event_id');
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
