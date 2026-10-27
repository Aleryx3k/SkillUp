<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserPayload;
use App\Models\User;
use App\Services\Activity;
use App\Services\Audit;
use App\Services\Captcha;
use App\Services\Totp;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Text;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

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
    /**
     * @readonly
     */
    private JwtTokens $tokens;
    /**
     * @readonly
     */
    private Audit $audit;
    /**
     * @readonly
     */
    private Activity $activity;
    /**
     * @readonly
     */
    private Totp $totp;
    /**
     * @readonly
     */
    private Captcha $captcha;
    public const MAX_LENGTH = 255;

    public const MAX_BIO = 2000;

    public function __construct(JwtTokens $tokens, Audit $audit, Activity $activity, Totp $totp, Captcha $captcha)
    {
        $this->tokens = $tokens;
        $this->audit = $audit;
        $this->activity = $activity;
        $this->totp = $totp;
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
                'role' => 'STUDENT', // D7: роль преподавателя выдаёт администратор
            ]);
            $user->save();
        } catch (UniqueConstraintViolationException $exception) {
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

        if (! Passwords::verify((string) $request->input('password'), ($nullsafeVariable1 = $user) ? $nullsafeVariable1->password_hash : null)) {
            return response()->json(['error' => 'Неверный email или пароль'], 401);
        }

        if ($user->is_2fa_enabled) {
            return response()->json(['requires2fa' => true, 'pendingToken' => $this->tokens->issuePending($user)]);
        }

        return $this->completeLogin($user, 'пароль');
    }

    public function verifyLogin(Request $request): JsonResponse
    {
        $claims = is_string($request->input('pendingToken')) ? $this->tokens->decode($request->input('pendingToken')) : null;
        if ($claims === null || ! isset($claims->id) || ! is_string($claims->id)) {
            return response()->json(['error' => 'Сессия 2FA истекла'], 403);
        }
        if (empty($claims->pending2fa)) {
            return response()->json(['error' => 'Неверный этап входа'], 400);
        }

        $user = User::query()->find($claims->id);
        if ($user === null || ! $user->totp_secret) {
            return response()->json(['error' => '2FA не настроена'], 400);
        }
        if (! $this->totp->verify($user->totp_secret, $request->input('code'), $user->id)) {
            return response()->json(['error' => 'Неверный код 2FA'], 400);
        }

        return $this->completeLogin($user, '2FA пройдена');
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(UserPayload::mine($request->user()));
    }

    public function updateMe(Request $request): JsonResponse
    {
        $fullName = $request->input('fullName');
        if (! is_string($fullName) || Text::trim($fullName) === '') {
            return response()->json(['error' => 'Укажите ФИО'], 400);
        }
        if (mb_strlen($fullName) > self::MAX_LENGTH) {
            return response()->json(['error' => 'ФИО слишком длинное'], 400);
        }
        if ($error = self::nameError(Text::trim($fullName))) {
            return response()->json(['error' => $error], 400);
        }

        $user = $request->user();
        $changes = ['full_name' => Text::trim($fullName)];
        // Портфолио преподавателя (ТЗ FR-31): «О себе» — только у преподавателя и администратора; пустая строка очищает.
        if ($request->has('bio')) {
            $bio = $request->input('bio');
            if (! in_array($user->role, ['TEACHER', 'ADMIN'], true)) {
                return response()->json(['error' => 'Описание опыта доступно преподавателям'], 403);
            }
            if ($bio !== null && (! is_string($bio) || mb_strlen($bio) > self::MAX_BIO || ! Text::valid($bio))) {
                return response()->json(['error' => 'Описание опыта — текст до '.self::MAX_BIO.' символов'], 400);
            }
            $changes['bio'] = $bio === null || Text::trim($bio) === '' ? null : Text::trim($bio);
        }
        $user->forceFill($changes)->save();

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
        $user = $request->user();
        $secret = $this->totp->generateSecret();
        Cache::put(self::pendingSecretKey($user), encrypt($secret), (int) config('skillup.pending_totp_ttl'));

        return response()->json([
            'qr' => $this->totp->qrDataUri($this->totp->provisioningUri($secret, $user->email)),
            'secret' => $secret,
        ]);
    }

    public function enableTwoFactor(Request $request): JsonResponse
    {
        $user = $request->user();
        $pending = Cache::get(self::pendingSecretKey($user));

        // Новый секрет из /2fa/setup; без него — сохранённый (как в Node: повторное включение безвредно).
        $secret = $pending !== null ? decrypt($pending) : $user->totp_secret;
        if (! $secret) {
            return response()->json(['error' => 'Сначала настройте 2FA'], 400);
        }

        // R2: действующий второй фактор заменяется только с кодом текущего секрета. Иначе украденный
        // токен (setup + enable) подменил бы секрет и запер владельца.
        // Обе проверки идут до траты кодов: неверный второй код не сжигает верный первый, повтор в том же окне возможен.
        $steps = [];
        if ($pending !== null && $user->is_2fa_enabled && $user->totp_secret) {
            $current = $this->totp->matchedStep($user->totp_secret, $request->input('currentCode'));
            if ($current === null) {
                return response()->json(['error' => 'Введите код текущей 2FA (currentCode)'], 400);
            }
            $steps[] = [$user->totp_secret, $current];
        }
        $step = $this->totp->matchedStep($secret, $request->input('code'));
        if ($step === null) {
            return response()->json(['error' => 'Неверный код 2FA'], 400);
        }
        $steps[] = [$secret, $step];
        foreach ($steps as [$stepSecret, $stepNumber]) {
            if (! $this->totp->consume($user->id, $stepSecret, $stepNumber)) {
                return response()->json(['error' => 'Этот код уже использован: подождите следующий (до 30 секунд)'], 400);
            }
        }

        $user->forceFill(['totp_secret' => $secret, 'is_2fa_enabled' => true])->save();
        Cache::forget(self::pendingSecretKey($user));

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

    /** bcrypt учитывает только первые 72 байта пароля: более длинный создавал бы ложное чувство защиты (хвост ни на что не влиял). */
    public const MAX_PASSWORD_BYTES = 72;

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

    private static function pendingSecretKey(User $user): string
    {
        return "2fa:pending-secret:{$user->id}";
    }
}
