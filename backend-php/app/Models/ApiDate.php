<?php

namespace App\Models;

use DateTimeImmutable;
use DateTimeInterface;
use DateTimeZone;

/** Формат дат API: как Date.prototype.toISOString() в Node — UTC и ровно три знака миллисекунд. */
final class ApiDate
{
    public static function format(DateTimeInterface $date): string
    {
        return DateTimeImmutable::createFromInterface($date)
            ->setTimezone(new DateTimeZone('UTC'))
            ->format('Y-m-d\TH:i:s.v\Z');
    }
}
