<?php

use App\Models\User;
use App\Support\JwtTokens;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Pest 1 (PHP 7.4): uses() вместо pest()->extend() из Pest 2+.
uses(TestCase::class, RefreshDatabase::class)->in('Feature');

uses(TestCase::class)->in('Unit');

/** Заголовок Authorization с действующим токеном пользователя. */
function bearer(User $user): array
{
    return ['Authorization' => 'Bearer '.app(JwtTokens::class)->issue($user)];
}

/** Тело файлового ответа (BinaryFileResponse): в Laravel 8 streamedContent() его не понимает. */
function fileBody($response): string
{
    ob_start();
    $response->baseResponse->sendContent();

    return (string) ob_get_clean();
}
