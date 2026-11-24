<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Категории и классификаторы (ПР №16): иерархия «родитель → дети» и три вида справочника.
 * Курс может входить в несколько категорий — связь через таблицу category_course.
 */
class Category extends Model
{
    protected $fillable = [];

    protected $table = 'categories';

    protected $casts = ['order_num' => 'integer', 'created_at' => 'datetime'];

    protected $attributes = ['order_num' => 0, 'kind' => 'DIRECTION'];

    public const CREATED_AT = 'created_at';

    public const UPDATED_AT = null;

    /** Виды классификатора: направление обучения, формат занятия, уровень подготовки. */
    public const KINDS = ['DIRECTION' => 'Направление', 'FORMAT' => 'Формат', 'LEVEL' => 'Уровень'];

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('order_num')->orderBy('name');
    }

    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'category_course', 'category_id', 'course_id');
    }
}
