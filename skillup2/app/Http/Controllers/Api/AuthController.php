<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\TwoFactorVerifyRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserPayload;
use App\Models\User;
use App\Services\Activity;
use App\Services\Audit;
use App\Services\Captcha;
use App\Services\FileStorage;
use App\Services\TwoFactorService;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Role;
use App\Support\Sql;
use App\Support\Text;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

/**
 * /v1/auth/* — перенос backend/src/routes/auth.ts (спецификация: docs/inventory/routes-core.md).
 * Осознанные отличия от Node (docs/PHP_DESIGN.md, разделы 5 и 12):
 *  - D3: email приводится к нижнему регистру при регистрации и входе;
 *  - D7: регистрация создаёт только студента, роль из тела игнорируется;
 *  - пароль при регистрации не короче 6 символов (как при смене пароля и создании админом);
 *  - R2: /2fa/setup готовит новый секрет, но не отключает действующую 2FA; секрет применяется в /2fa/enable;
 *  - R11: ограничение попыток входа и проверки кодов (маршруты, AppServiceProvider);
 *  - вход без полей — 400, а не зависший запрос; время ответа не выдаёт, есть ли такой email.
 */
class AuthController extends Controller
{
    public const MAX_LENGTH = 255;

    public const MAX_BIO = 2000;

    /** bcrypt учитывает только первые 72 байта пароля: более длинный создавал бы ложное чувство защиты (хвост ни на что не влиял). */
    public const MAX_PASSWORD_BYTES = 72;

    /** Аватар профиля: до 2 МБ, только растровые изображения. */
    public const MAX_AVATAR_BYTES = 2097152;

    private const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

    /** @var JwtTokens */
    private $tokens;

    /** @var Audit */
    private $audit;

    /** @var Activity */
    private $activity;

    /** @var TwoFactorService */
    private $twoFactor;

    /** @var Captcha */
    private $captcha;

    public function __construct(
        JwtTokens $tokens,
        Audit $audit,
        Activity $activity,
        TwoFactorService $twoFactor,
        Captcha $captcha
    ) {
        $this->tokens = $tokens;
        $this->audit = $audit;
        $this->activity = $activity;
        $this->twoFactor = $twoFactor;
        $this->captcha = $captcha;
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        if (! $this->captcha->passes($request)) {
            return response()->json(['error' => 'Неверный ответ на проверочный вопрос'], 400);
        }

        $email = self::normalizeEmail($request->input('email'));
        $password = (string) $request->input('password');
        $fullName = Text::trim((string) $request->input('fullName'));

        if ($error = self::emailError($email) ?? self::nameError($fullName) ?? self::passwordError($password, 'Пароль')) {
            return response()->json(['error' => $error], 400);
        }
        if (User::query()->where('email', $email)->exists()) {
            return response()->json(['error' => 'Email уже зарегистрирован'], 409);
        }

        try {
            $user = (new User)->forceFill([
                'email' => $email,
                'password_hash' => Passwords::hash($password),
                'full_name' => $fullName,
                'role' => Role::STUDENT, // D7: роль преподавателя выдаёт администратор
            ]);
            $user->save();
        } catch (QueryException $exception) {
            if (! Sql::isUniqueViolation($exception)) {
                throw $exception;
            }

            // Две одновременные регистрации с одним email: вторая получает тот же ответ, что при проверке выше.
            return response()->json(['error' => 'Email уже зарегистрирован'], 409);
        }

        return response()->json(['token' => $this->tokens->issue($user), 'user' => UserPayload::session($user)]);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $email = self::normalizeEmail($request->input('email'));
        $user = User::query()->where('email', $email)->first();
        // MySQL сравнивает без учёта диакритики и невидимых символов («jose» = «josé»): вход только по точному адресу.
        if ($user !== null && mb_strtolower($user->email) !== $email) {
            $user = null;
        }

        if (! Passwords::verify((string) $request->input('password'), $user === null ? null : $user->password_hash)) {
            return response()->json(['error' => 'Неверный email или пароль'], 401);
        }

        if ($user->is_2fa_enabled) {
            return response()->json(['requires2fa' => true, 'pendingToken' => $this->tokens->issuePending($user)]);
        }

        return $this->completeLogin($user, 'пароль');
    }

    public function verifyLogin(TwoFactorVerifyRequest $request): JsonResponse
    {
        [$user, $error, $status] = $this->twoFactor->verifyLogin(
            $request->input('pendingToken'),
            $request->input('code')
        );

        if ($error !== null || $user === null) {
            return response()->json(['error' => $error ?? 'Ошибка проверки 2FA'], $status);
        }

        return $this->completeLogin($user, '2FA пройдена');
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(UserPayload::mine($request->user()));
    }

    public function updateMe(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $changes = ['full_name' => Text::trim((string) $request->input('fullName'))];

        // Портфолио преподавателя (ТЗ FR-31): «О себе» — только у преподавателя и администратора; пустая строка очищает.
        if ($request->has('bio')) {
            $bio = $request->input('bio');
            if (! in_array($user->role, [Role::TEACHER, Role::ADMIN], true)) {
                return response()->json(['error' => 'Описание опыта доступно преподавателям'], 403);
            }
            if ($bio !== null && (! is_string($bio) || mb_strlen($bio) > self::MAX_BIO || ! Text::valid($bio))) {
                return response()->json(['error' => 'Описание опыта — текст до '.self::MAX_BIO.' символов'], 400);
            }
            $changes['bio'] = $bio === null || Text::trim($bio) === '' ? null : Text::trim($bio);
        }

        $user->forceFill($changes)->save();

        if ($user->role === Role::TEACHER && class_exists(\App\Support\PublicCatalogCache::class)) {
            \App\Support\PublicCatalogCache::forgetTeachers();
        }

        return response()->json(UserPayload::mine($user));
    }

    /**
     * POST /v1/auth/me/avatar (multipart): пользователь добавляет аватар к своей записи в личном кабинете.
     * Прежний файл удаляется, имя генерирует сервер (FileStorage), в ответе — профиль с avatarUrl.
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $file = $request->file('avatar');
        if (! $file instanceof UploadedFile) {
            return response()->json(['error' => 'Выберите файл изображения'], 400);
        }
        if ($error = FileStorage::rejection($file, self::MAX_AVATAR_BYTES)) {
            return response()->json(['error' => $error], 400);
        }
        if (! in_array((string) $file->getMimeType(), self::AVATAR_TYPES, true)) {
            return response()->json(['error' => 'Аватар: PNG, JPEG или WebP'], 400);
        }

        $user = $request->user();
        $previous = FileStorage::keyFromUrl($user->avatar_url);
        $key = FileStorage::put($file, 'avatars/'.$user->id);
        $user->forceFill(['avatar_url' => FileStorage::url($key)])->save();
        if ($previous !== null && $previous !== $key) {
            FileStorage::delete($previous);
        }
        $this->audit->log((string) $user->id, (string) $user->full_name, 'Загружен аватар профиля');

        return response()->json(UserPayload::mine($user));
    }

    /** DELETE /v1/auth/me/avatar: удалить аватар и вернуть профиль без него. */
    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        $key = FileStorage::keyFromUrl($user->avatar_url);
        if ($key !== null) {
            FileStorage::delete($key);
        }
        if ($user->avatar_url !== null) {
            $user->forceFill(['avatar_url' => null])->save();
            $this->audit->log((string) $user->id, (string) $user->full_name, 'Удалён аватар профиля');
        }

        return response()->json(UserPayload::mine($user));
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $new = (string) $request->input('newPassword');
        if ($error = self::passwordError($new, 'Новый пароль')) {
            return response()->json(['error' => $error], 400);
        }

        $user = $request->user();
        if (! Passwords::verify((string) $request->input('currentPassword'), $user->password_hash)) {
            return response()->json(['error' => 'Неверный текущий пароль'], 400);
        }

        $user->forceFill(['password_hash' => Passwords::hash($new)])->save();

        return response()->json(['ok' => true]);
    }

    /**
     * Новый секрет 2FA и QR-код. В отличие от Node (R2), действующая 2FA не отключается и старый
     * секрет не перезаписывается: новый секрет ждёт подтверждения кодом в /2fa/enable.
     */
    public function setupTwoFactor(Request $request): JsonResponse
    {
        return response()->json($this->twoFactor->beginSetup($request->user()));
    }

    public function enableTwoFactor(Request $request): JsonResponse
    {
        $error = $this->twoFactor->enable(
            $request->user(),
            $request->input('code'),
            $request->input('currentCode')
        );

        if ($error !== null) {
            return response()->json(['error' => $error], 400);
        }

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------ общее

    private function completeLogin(User $user, string $method): JsonResponse
    {
        $this->audit->log($user->id, $user->full_name, "Вход: {$user->role}, {$method}");
        $this->activity->markToday($user->id);

        return response()->json(['token' => $this->tokens->issue($user), 'user' => UserPayload::session($user)]);
    }

    /** D3: email без учёта регистра и краевых пробелов.
     * @param mixed $email */
    public static function normalizeEmail($email): string
    {
        return mb_strtolower(Text::trim((string) $email));
    }

    /**
     * Ошибка формата почты (вызывать после normalizeEmail) или null. Принимаются обычные ASCII-адреса: адреса с
     * невидимыми символами и «похожими» буквами позволяли заводить двойников, а MySQL считает их равными настоящим.
     */
    public static function emailError(string $email): ?string
    {
        return $email === '' || strlen($email) > self::MAX_LENGTH || filter_var($email, FILTER_VALIDATE_EMAIL) === false
            ? 'Некорректный адрес почты'
            : null;
    }

    /** Имя без управляющих символов (NUL, переводы строк) и невидимых символов нулевой ширины: ими подделывают одинаковые на вид имена. */
    public static function nameError(string $name, string $subject = 'ФИО'): ?string
    {
        return preg_match('/[\p{Cc}\x{200B}-\x{200D}\x{2060}\x{FEFF}]/u', $name) === 1 ? "{$subject} содержит недопустимый символ" : null;
    }

    /** Текст ошибки пароля или null. NUL ломает bcrypt, поэтому отклоняется здесь, а не 500-й ошибкой. */
    public static function passwordError(string $password, string $subject): ?string
    {
        if (Passwords::hasNul($password)) {
            return "{$subject} содержит недопустимый символ";
        }
        if (strlen($password) > self::MAX_PASSWORD_BYTES) {
            return "{$subject} не должен быть длиннее ".self::MAX_PASSWORD_BYTES.' байт (около 36 русских букв или 72 латинских символа)';
        }

        return Passwords::length($password) < Passwords::MIN_LENGTH ? "{$subject} должен быть не короче 6 символов" : null;
    }
}
