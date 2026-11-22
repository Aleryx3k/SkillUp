<?php

// Помощники из новых версий Laravel, которых нет в Laravel 8 (перевод на PHP 7.4).

if (! function_exists('fake')) {
    /**
     * Генератор тестовых данных (как fake() в Laravel 9+). Для одной локали возвращается один и тот же объект,
     * поэтому ->unique() помнит уже выданные значения. Нужен только фабрикам и тестам (пакет faker — dev-зависимость).
     *
     * @param  string|null  $locale
     * @return \Faker\Generator
     */
    function fake($locale = null)
    {
        static $generators = [];
        $locale = $locale ?: config('app.faker_locale', 'en_US');

        return $generators[$locale] ?? $generators[$locale] = \Faker\Factory::create($locale);
    }
}
