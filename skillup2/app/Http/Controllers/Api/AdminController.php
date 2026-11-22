<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminCreateUserRequest;
use App\Http\Resources\UserPayload;
use App\Models\User;
use App\Services\Audit;
use App\Support\OptionalPagination;
use App\Support\Passwords;
use App\Support\PublicCatalogCache;
use App\Support\Role;
use App\Support\Sql;
use App\Support\Text;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * /v1/admin/* — перенос backend/src/routes/admin.ts. Весь раздел: токен и роль ADMIN (routes/api.php).
 * Записи журнала — с автором «Администратор», как в Node.
 */
class AdminController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    private const ACTOR = 'Администратор';

    public function __construct(Audit $audit)
    {
        $this->audit = $audit;
    }

    /** Все пользователи по дате регистрации и число их записей на курсы (одним запросом, без N+1). */
    public function users(Request $request): JsonResponse
    {
        $query = User::query()->withCount('enrollments')->orderBy('created_at')->orderBy('id');
        $pagination = OptionalPagination::parse($request);

        if ($pagination !== null) {
            $total = (clone $query)->toBase()->getCountForPagination();
            $users = $query->forPage($pagination['page'], $pagination['perPage'])->get();
            $items = $users->map(fn (User $u) => UserPayload::profile($u) + ['coursesCount' => $u->enrollments_count])->all();

            return response()->json(OptionalPagination::wrap($items, (int) $total, $pagination['page'], $pagination['perPage']));
        }

        $users = $query->limit(1000)->get();

        return response()->json($users->map(fn (User $u) => UserPayload::profile($u) + ['coursesCount' => $u->enrollments_count])->all());
    }

    public function createUser(AdminCreateUserRequest $request): JsonResponse
    {
        $email = AuthController::normalizeEmail($request->input('email'));
        $password = (string) $request->input('password');
        $fullName = Text::trim((string) $request->input('fullName'));

        if ($error = AuthController::emailError($email) ?? AuthController::nameError($fullName) ?? AuthController::passwordError($password, 'Пароль')) {
            return response()->json(['error' => $error], 400);
        }
        if (User::query()->where('email', $email)->exists()) {
            return response()->json(['error' => 'Email уже зарегистрирован'], 409);
        }

        // Роль не задана — студент; неизвестная роль отклоняется (как при смене роли), а не превращается молча в студента.
        $requested = $request->input('role');
        if ($requested !== null && $requested !== '' && ! in_array($requested, User::ROLES, true)) {
            return response()->json(['error' => 'Неизвестная роль'], 400);
        }
        $role = in_array($requested, User::ROLES, true) ? $requested : Role::STUDENT;
        try {
            $user = (new User)->forceFill([
                'email' => $email,
                'password_hash' => Passwords::hash($password),
                'full_name' => $fullName,
                'role' => $role,
            ]);
            $user->save();
        } catch (QueryException $exception) {
            if (! Sql::isUniqueViolation($exception)) {
                throw $exception;
            }

            return response()->json(['error' => 'Email уже зарегистрирован'], 409);
        }

        if ($role === Role::TEACHER) {
            PublicCatalogCache::forgetTeachers();
        }

        $this->audit->log($request->user()->id, self::ACTOR, "Создан пользователь {$fullName}, роль: {$role}");

        return response()->json(UserPayload::profile($user->refresh()));
    }

    public function updateRole(Request $request, string $id): JsonResponse
    {
        $role = $request->input('role');
        if (! in_array($role, User::ROLES, true)) {
            return response()->json(['error' => 'Неизвестная роль'], 400);
        }

        $target = User::query()->find($id);
        if ($target === null) {
            return response()->json(['error' => 'Пользователь не найден'], 404);
        }
        if ($target->id === $request->user()->id && $role !== Role::ADMIN) {
            return response()->json(['error' => 'Нельзя изменить собственную роль администратора'], 400);
        }

        $target->forceFill(['role' => $role])->save();
        PublicCatalogCache::forgetAll();
        $this->audit->log($request->user()->id, self::ACTOR, "Роль изменена: {$target->full_name} → {$role}");

        return response()->json(UserPayload::profile($target));
    }

    /** Строго true включает 2FA, любое другое значение выключает (как в Node). */
    public function updateTwoFactor(Request $request, string $id): JsonResponse
    {
        $target = User::query()->find($id);
        if ($target === null) {
            return response()->json(['error' => 'Пользователь не найден'], 404);
        }

        // Только настоящий булев тип: раньше любое другое значение (строка «true», число, пустое тело) молча отключало 2FA и стирало секрет.
        if (! is_bool($request->input('enabled'))) {
            return response()->json(['error' => 'Поле enabled должно быть true или false'], 400);
        }
        $enabled = $request->input('enabled');
        if ($enabled && ! $target->totp_secret) {
            // Без секрета пользователь не смог бы войти (в Node так и было): сначала он настраивает 2FA сам.
            return response()->json(['error' => 'У пользователя нет секрета 2FA: он должен сам настроить её в профиле'], 400);
        }
        // При отключении секрет стирается: повторное «включить» подставило бы старый секрет с потерянного устройства.
        $target->forceFill($enabled ? ['is_2fa_enabled' => true] : ['is_2fa_enabled' => false, 'totp_secret' => null])->save();
        $this->audit->log($request->user()->id, self::ACTOR, ($enabled ? '2FA включена: ' : '2FA отключена: ').$target->full_name);

        return response()->json(UserPayload::profile($target));
    }

    public function audit(): JsonResponse
    {
        return response()->json($this->audit->recent(30));
    }
}
