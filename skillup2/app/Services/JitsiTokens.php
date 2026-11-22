<?php

namespace App\Services;

/**
 * Токены комнат Jitsi (перенос backend/src/services/jitsiService.ts): JWT HS256 с теми же полями и сроком 4 часа.
 * Подпись собирается вручную: секрет сервера Jitsi задаёт сам Jitsi (по умолчанию в разработке он короче 32 байт,
 * а firebase/php-jwt такой ключ не принимает).
 */
final class JitsiTokens
{
    /** @param array{id: string, name: string, email: string} $user */
    public function generate(array $user, string $roomName, bool $moderator): string
    {
        $payload = [
            'context' => [
                'user' => ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'avatar' => ''],
                'features' => [
                    'recording' => $moderator ? 'true' : 'false',
                    'livestreaming' => $moderator ? 'true' : 'false', // в Node 'true' у всех: студент мог бы запустить трансляцию
                    'screenSharing' => $moderator ? 'true' : 'false',
                ],
            ],
            'aud' => 'jitsi',
            'iss' => (string) config('skillup.jitsi.app_id'),
            'sub' => (string) config('skillup.jitsi.domain'),
            'room' => $roomName,
            'moderator' => $moderator,
            'iat' => time(),
            'exp' => time() + 4 * 3600,
        ];
        $b64 = fn (string $s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $signing = $b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])).'.'.$b64(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        return $signing.'.'.$b64(hash_hmac('sha256', $signing, (string) config('skillup.jitsi.app_secret'), true));
    }
}
