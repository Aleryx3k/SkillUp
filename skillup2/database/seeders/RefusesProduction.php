<?php

namespace Database\Seeders;

use RuntimeException;

/**
 * Демо-данные с общеизвестными паролями загружаются только в явно разрешённых окружениях (белый список): значение
 * APP_ENV вроде «prod», «staging» или «live» не должно открывать дверь с паролем password123.
 */
trait RefusesProduction
{
    protected function refuseInProduction(): void
    {
        if (! app()->environment(['local', 'development', 'dev', 'testing'])) {
            throw new RuntimeException('Демо-данные нельзя загружать вне окружения разработки (APP_ENV='.app()->environment().'): у них общеизвестные пароли.');
        }
    }
}
