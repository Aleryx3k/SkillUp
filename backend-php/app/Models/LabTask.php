<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица lab_tasks (model LabTask в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
#[Fillable([])]
class LabTask extends Model
{
    protected $table = 'lab_tasks';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'hint' => null,
        'order_num' => 1,
        'reward_xp' => 25,
    ];

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'order_num' => 'integer',
            'reward_xp' => 'integer',
        ];
    }

    public function completions(): HasMany
    {
        return $this->hasMany(LabCompletion::class, 'task_id');
    }
}
