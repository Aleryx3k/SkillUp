<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Тесты пересоздают таблицы (RefreshDatabase = migrate:fresh), поэтому база обязана
     * оканчиваться на _test и быть локальной. Проверка стоит здесь, а не в setUp: трейты
     * (и очистка базы) запускаются раньше setUp.
     *
     * Смотрим на параметры соединения, которыми оно реально подключится (с учётом DB_URL),
     * а не на config: DB_URL подменяет базу только при открытии соединения. Само соединение
     * ленивое, запроса к базе здесь нет.
     */
    public function createApplication(): Application
    {
        $app = parent::createApplication();

        $connection = $app['db']->connection();
        $database = (string) $connection->getDatabaseName();
        $host = (string) $connection->getConfig('host');

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException("Тесты запускаются только на базе с суффиксом _test, получена «{$database}».");
        }
        if (! in_array($host, ['127.0.0.1', 'localhost', '::1'], true)) {
            throw new RuntimeException("Тесты запускаются только на локальной базе, получен хост «{$host}».");
        }

        return $app;
    }
}
