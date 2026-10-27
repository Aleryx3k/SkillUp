<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Обращение в техподдержку (ТЗ FR-32). Токен гостя наружу отдаётся только при создании. */
class SupportTicket extends Model
{
    protected $fillable = [];
    protected $hidden = ['token'];
    protected $table = 'support_tickets';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = 'updated_at';
    protected function casts(): array
    {
        return ['created_at' => 'datetime', 'updated_at' => 'datetime'];
    }
    public function messages(): HasMany
    {
        return $this->hasMany(SupportMessage::class, 'ticket_id');
    }
}
