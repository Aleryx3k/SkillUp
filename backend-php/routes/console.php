<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Рабочие каталоги обработки видео, оставшиеся от убитых процессов (там копии видео), чистятся раз в сутки.
Illuminate\Support\Facades\Schedule::call(fn () => \App\Services\VideoPipeline::cleanStaleTemp())->daily()->name('video-temp-cleanup');
