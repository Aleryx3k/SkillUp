<?php

use App\Models\ApiDate;
use App\Support\Camel;
use App\Support\JwtTokens;

it('ключи переводятся в camelCase так же, как их называет Prisma', function () {
    expect(Camel::keys([
        'full_name' => 'Анна',
        'is_2fa_enabled' => true,
        'video_s3_key' => 'k',
        'hls_playlist_url' => 'u',
        'pdf_s3_url' => 'p',
        'key_hex' => 'h',
        'lesson' => ['module_id' => 'm', 'order_num' => 2],
        'items' => [['created_at' => 'x']],
    ]))->toBe([
        'fullName' => 'Анна',
        'is2faEnabled' => true,
        'videoS3Key' => 'k',
        'hlsPlaylistUrl' => 'u',
        'pdfS3Url' => 'p',
        'keyHex' => 'h',
        'lesson' => ['moduleId' => 'm', 'orderNum' => 2],
        'items' => [['createdAt' => 'x']],
    ]);
});

it('ревью: `_count`, ключи-идентификаторы и содержимое JSON-колонок не меняются', function () {
    $uuid = '3f2a1c9e-1b2c-4d5e-8f90-1234567890ab';

    expect(Camel::keys([
        '_count' => ['enrollments' => 3],
        'by_lesson' => [$uuid => ['done_at' => 1]],
        'payload' => ['matching_pairs' => [['left_id' => 'l1']], 'correct_answers' => ['WCAG']],
        'widgets' => ['weather_city' => 'Москва'],
        'answers_payload' => ['q_1' => ['text_answer' => 'x']],
        'alreadyCamel' => 1,
    ]))->toBe([
        '_count' => ['enrollments' => 3],
        'byLesson' => [$uuid => ['doneAt' => 1]],
        'payload' => ['matching_pairs' => [['left_id' => 'l1']], 'correct_answers' => ['WCAG']],
        'widgets' => ['weather_city' => 'Москва'],
        'answersPayload' => ['q_1' => ['text_answer' => 'x']],
        'alreadyCamel' => 1,
    ]);
});

it('дата форматируется как toISOString() в Node: UTC и три знака миллисекунд', function () {
    $date = new DateTimeImmutable('2026-10-15 15:04:05.123456', new DateTimeZone('Europe/Moscow'));
    expect(ApiDate::format($date))->toBe('2026-10-15T12:04:05.123Z');
});

it('короткий JWT_SECRET отклоняется сразу понятной ошибкой', function () {
    new JwtTokens('change_me_in_production', 3600, 600);
})->throws(RuntimeException::class, 'не короче 32 символов');
