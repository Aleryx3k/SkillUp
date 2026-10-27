<?php

namespace App\Models\Concerns;

use App\Casts\JsonObject;
use stdClass;

/**
 * В Laravel 8 пустое значение каста не доходит до serialize() (проверка `$attributes[$key] &&`),
 * поэтому пустой JSON-объект уходил в ответ как []. Здесь возвращаем {} для колонок с кастом JsonObject.
 */
trait SerializesJsonObjects
{
    public function attributesToArray()
    {
        $attributes = parent::attributesToArray();

        foreach ($this->getCasts() as $key => $cast) {
            if ($cast === JsonObject::class && array_key_exists($key, $attributes) && $attributes[$key] === []) {
                $attributes[$key] = new stdClass;
            }
        }

        return $attributes;
    }
}
