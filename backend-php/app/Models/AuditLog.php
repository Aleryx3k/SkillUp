<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица audit_logs (model AuditLog в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class AuditLog extends Model
{
    protected $fillable = [];
    protected $casts = [
        'created_at' => 'datetime',
    ];
    protected $table = 'audit_logs';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'user_id' => null,
    ];
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
