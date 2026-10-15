<?php

use App\Models\User;
use App\Support\JwtTokens;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

pest()->extend(TestCase::class)->in('Unit');

/** Заголовок Authorization с действующим токеном пользователя. */
function bearer(User $user): array
{
    return ['Authorization' => 'Bearer '.app(JwtTokens::class)->issue($user)];
}
