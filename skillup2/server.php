<?php

error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
ini_set('display_errors', '0');

/**
 * Встроенный сервер PHP: отдаёт файлы из public/, маршруты API — в index.php, остальное — в index.html (SPA).
 */

$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '');

$publicDir = realpath(__DIR__.'/public');
$file = $publicDir !== false ? realpath($publicDir.$uri) : false;
if ($uri !== '/' && $file !== false && strncmp($file, $publicDir, strlen($publicDir)) === 0 && is_file($file)) {
    $base = basename($file);
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    if ($ext !== 'php' && $base !== '' && $base[0] !== '.') {
        $mimes = [
            'js' => 'application/javascript; charset=UTF-8',
            'css' => 'text/css; charset=UTF-8',
            'json' => 'application/json; charset=UTF-8',
            'svg' => 'image/svg+xml',
            'png' => 'image/png',
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'gif' => 'image/gif',
            'ico' => 'image/x-icon',
            'woff' => 'font/woff',
            'woff2' => 'font/woff2',
            'ttf' => 'font/ttf',
            'html' => 'text/html; charset=UTF-8',
        ];
        if (isset($mimes[$ext])) {
            header('Content-Type: ' . $mimes[$ext]);
        }
        header('Content-Length: ' . filesize($file));
        readfile($file);
        exit;
    }
}

if (!preg_match('#^/(v1(/|$)|storage(/|$)|health$)#', $uri)) {
    if (file_exists(__DIR__.'/public/index.html')) {
        header('Content-Type: text/html; charset=UTF-8');
        readfile(__DIR__.'/public/index.html');
        exit;
    }
}

require_once __DIR__.'/public/index.php';
