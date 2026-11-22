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
        // DateTimeImmutable::createFromInterface есть только с PHP 8.0.
        return (new DateTimeImmutable($date->format('Y-m-d H:i:s.u'), $date->getTimezone()))
            ->setTimezone(new DateTimeZone('UTC'))
            ->format('Y-m-d\TH:i:s.v\Z');
    }
}
