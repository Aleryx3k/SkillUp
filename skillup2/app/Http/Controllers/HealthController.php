<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * GET /health. Node отвечал константой {status: "ok", latencyMs: 1};
 * здесь проверяется доступность БД, а latencyMs — реальное время запроса к ней.
 */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $started = hrtime(true);

        try {
            DB::select('select 1');
        } catch (Throwable $exception) {
            return response()->json(['status' => 'error', 'error' => 'База данных недоступна'], 503);
        }

        $latencyMs = (int) round((hrtime(true) - $started) / 1_000_000);

        return response()->json(['status' => 'ok', 'latencyMs' => max(1, $latencyMs)]);
    }
}
