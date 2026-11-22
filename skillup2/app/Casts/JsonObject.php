<?php

namespace App\Casts;

use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Contracts\Database\Eloquent\SerializesCastableAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;
use stdClass;

/**
 * JSON-колонка, в которой хранится ОБЪЕКТ (payload вопроса, ответы студента, виджеты кабинета).
 *
 * Стандартный каст `array` теряет разницу между {} и []: json_decode('{}', true) даёт [],
 * и пустой объект записывается и отдаётся как пустой массив. Node/Prisma хранили и отдавали {}.
 * Здесь в коде значение — обычный PHP-массив (удобно работать), но пустое значение пишется в БД
 * и отдаётся в API как {}.
 *
 * Ограничение: пустые объекты ВНУТРИ значения ({"x": {}}) PHP-массивами не различимы и станут [].
 * Для наших данных это не встречается; импорт данных переносит JSON без этого ограничения.
 */
class JsonObject implements CastsAttributes, SerializesCastableAttributes
{
    /**
     * @param mixed $value
     */
    public function get($model, string $key, $value, array $attributes): ?array
    {
        if ($value === null) {
            return null;
        }
        $decoded = json_decode((string) $value, true, 512, JSON_THROW_ON_ERROR);

        return is_array($decoded) ? $decoded : null;
    }

    /**
     * @param mixed $value
     */
    public function set($model, string $key, $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }
        if ($value instanceof stdClass) {
            $value = (array) $value;
        }
        if (! is_array($value)) {
            $type = is_object($value) ? get_class($value) : gettype($value);
            throw new InvalidArgumentException("Колонка {$key} хранит JSON-объект, получено значение типа {$type}");
        }

        return $value === []
            ? '{}'
            : json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    /** В ответе API пустое значение — объект {}, как у Prisma.
     * @param mixed $value
     * @return mixed */
    public function serialize($model, string $key, $value, array $attributes)
    {
        return $value === [] ? new stdClass : $value;
    }
}
