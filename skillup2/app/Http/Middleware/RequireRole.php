<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Аналог requireRole из Node: `->middleware('role:TEACHER,ADMIN')`.
 * Ставится после `jwt`, роль берётся у пользователя из БД.
 */
class RequireRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if ($user === null || ! in_array($user->role, $roles, true)) {
            return response()->json(['error' => 'Недостаточно прав доступа'], 403);
        }

        return $next($request);
    }
}
