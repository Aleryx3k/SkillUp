<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Xp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Рейтинг (backend/src/routes/rating.ts): сводка пользователя, таблица лидеров, отметка активности. */
class RatingController extends Controller
{
    /**
     * @readonly
     */
    private Xp $xp;
    public function __construct(Xp $xp)
    {
        $this->xp = $xp;
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->xp->summary($request->user()->id));
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->xp->leaderboard($request->user()->id));
    }

    /** Клиент вызывает при заходе в кабинет: день отмечается, серия растёт. */
    public function activity(Request $request): JsonResponse
    {
        return response()->json(['streak' => $this->xp->markToday($request->user()->id)]);
    }
}
