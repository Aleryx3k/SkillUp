<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица lab_completions (model LabCompletion в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class LabCompletion extends Model
{
    protected $fillable = [];
    protected $casts = [
        'completed_at' => 'datetime',
    ];
    protected $table = 'lab_completions';
    public const CREATED_AT = 'completed_at';
    public const UPDATED_AT = null;
    public function task(): BelongsTo
    {
        return $this->belongsTo(LabTask::class, 'task_id');
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
