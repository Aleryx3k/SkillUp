<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица events (model Event в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['title', 'kind', 'start_at', 'place', 'capacity'])]
class Event extends Model
{
    protected $table = 'events';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'place' => 'Вебинар',
        'capacity' => 0,
        'seed_count' => 0,
    ];

    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'capacity' => 'integer',
            'seed_count' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function rsvps(): HasMany
    {
        return $this->hasMany(EventRsvp::class, 'event_id');
    }
}
