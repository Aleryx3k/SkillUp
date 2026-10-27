<?php

namespace App\Models\Concerns;

use App\Support\Uuid7;

/**
 * Ключ модели — UUID v7 (строка), создаётся при вставке, если не задан. Заменяет HasUuids из Laravel 9+.
 */
trait HasUuid7
{
    public static function bootHasUuid7()
    {
        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = Uuid7::make();
            }
        });
    }

    public function getIncrementing()
    {
        return false;
    }

    public function getKeyType()
    {
        return 'string';
    }
}
