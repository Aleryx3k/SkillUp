<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;

/** Сообщение в обращении в техподдержку (ТЗ FR-32): автор USER (гость) или STAFF (администратор). */
class SupportMessage extends Model
{
    protected $fillable = [];
    protected $table = 'support_messages';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }
}
