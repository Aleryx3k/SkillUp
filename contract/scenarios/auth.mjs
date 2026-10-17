/**
 * Контрактные сценарии /v1/auth/* (блок 2.2). Шаги с одинаковым именем сравниваются между Node и PHP.
 * differences — шаги, где PHP отличается от Node осознанно (решения из docs/PHP_DESIGN.md).
 */

const session = (d) => ({ keys: Object.keys(d).sort(), user: d.user });

export const scenarios = [
  {
    name: "регистрация",
    async run(api) {
      const email = api.email("reg");
      await api.call("регистрация студента", "POST", "/v1/auth/register", { body: { email, password: "secret123", fullName: "Тест Тестов" } });
      await api.call("дубликат email", "POST", "/v1/auth/register", { body: { email, password: "secret123", fullName: "Дубль" } });
      await api.call("неполные поля", "POST", "/v1/auth/register", { body: { email: api.email("partial") } });
      await api.call("роль ADMIN игнорируется", "POST", "/v1/auth/register", {
        body: { email: api.email("admin-try"), password: "secret123", fullName: "Хакер", role: "ADMIN" },
      });
      await api.call("роль TEACHER", "POST", "/v1/auth/register", {
        body: { email: api.email("teacher-try"), password: "secret123", fullName: "Учитель", role: "TEACHER" },
      });
      await api.call("короткий пароль", "POST", "/v1/auth/register", {
        body: { email: api.email("short"), password: "123", fullName: "Короткий" },
      });
    },
    differences: {
      "роль TEACHER": "D7 — регистрация создаёт только студента, преподавателя назначает администратор",
      "короткий пароль": "в Node при регистрации длина пароля не проверялась; в PHP — не короче 6, как при смене пароля",
    },
  },
  {
    name: "вход и профиль",
    async run(api) {
      const email = api.email("login");
      const reg = await api.call("регистрация", "POST", "/v1/auth/register", { body: { email, password: "secret123", fullName: "Вход Входов" } });
      const token = reg.body?.token;
      await api.call("вход: успех", "POST", "/v1/auth/login", { body: { email, password: "secret123" }, project: session });
      await api.call("вход: неверный пароль", "POST", "/v1/auth/login", { body: { email, password: "wrong" } });
      await api.call("вход: неизвестный email", "POST", "/v1/auth/login", { body: { email: api.email("nobody"), password: "secret123" } });
      await api.call("вход: email в другом регистре", "POST", "/v1/auth/login", { body: { email: email.toUpperCase(), password: "secret123" }, project: session });
      await api.call("вход без полей", "POST", "/v1/auth/login", { body: {} });
      await api.call("me без токена", "GET", "/v1/auth/me");
      await api.call("me с мусорным токеном", "GET", "/v1/auth/me", { token: "not-a-jwt" });
      await api.call("me", "GET", "/v1/auth/me", { token });
      await api.call("смена ФИО", "PATCH", "/v1/auth/me", { token, body: { fullName: "  Новое Имя  " } });
      await api.call("пустое ФИО", "PATCH", "/v1/auth/me", { token, body: { fullName: "   " } });
    },
    differences: {
      "вход: email в другом регистре": "D3 — email без учёта регистра (в Node такой вход отклонялся)",
      "вход без полей": "в Node запрос без полей зависал без ответа; в PHP — 400",
    },
  },
  {
    name: "смена пароля",
    async run(api) {
      const email = api.email("pwd");
      const token = (await api.call("регистрация", "POST", "/v1/auth/register", { body: { email, password: "secret123", fullName: "Пароль" } })).body?.token;
      await api.call("короткий новый пароль", "POST", "/v1/auth/change-password", { token, body: { currentPassword: "secret123", newPassword: "123" } });
      await api.call("неверный текущий", "POST", "/v1/auth/change-password", { token, body: { currentPassword: "bad", newPassword: "newpass123" } });
      await api.call("успешная смена", "POST", "/v1/auth/change-password", { token, body: { currentPassword: "secret123", newPassword: "newpass123" } });
      await api.call("старый пароль больше не подходит", "POST", "/v1/auth/login", { body: { email, password: "secret123" } });
      await api.call("новый пароль подходит", "POST", "/v1/auth/login", { body: { email, password: "newpass123" }, project: session });
    },
  },
  {
    name: "двухфакторная аутентификация",
    async run(api) {
      const email = api.email("tfa");
      const token = (await api.call("регистрация", "POST", "/v1/auth/register", { body: { email, password: "secret123", fullName: "Два Фактора" } })).body?.token;
      await api.call("enable без настройки", "POST", "/v1/auth/2fa/enable", { token, body: { code: "123456" } });
      const setup = await api.call("настройка", "POST", "/v1/auth/2fa/setup", { token, body: {} });
      const secret = setup.body?.secret;
      await api.call("enable с неверным кодом", "POST", "/v1/auth/2fa/enable", { token, body: { code: "000000" } });
      await api.call("enable с верным кодом", "POST", "/v1/auth/2fa/enable", { token, body: { code: await api.totpNow(secret) } });
      const login = await api.call("вход требует второй шаг", "POST", "/v1/auth/login", { body: { email, password: "secret123" } });
      const pending = login.body?.pendingToken;
      await api.call("промежуточный токен на /auth/me", "GET", "/v1/auth/me", { token: pending });
      await api.call("verify с неверным кодом", "POST", "/v1/auth/2fa/verify-login", { body: { pendingToken: pending, code: "111111" } });
      await api.call("verify с мусорным токеном", "POST", "/v1/auth/2fa/verify-login", { body: { pendingToken: "garbage", code: "111111" } });
      await api.call("verify обычным токеном", "POST", "/v1/auth/2fa/verify-login", { body: { pendingToken: token, code: "111111" } });
      await api.call("verify с верным кодом", "POST", "/v1/auth/2fa/verify-login", {
        body: { pendingToken: pending, code: await api.totpNow(secret) },
        project: session,
      });
      // R2: повторная настройка у пользователя с включённой 2FA.
      await api.call("повторная настройка", "POST", "/v1/auth/2fa/setup", { token, body: {} });
      await api.call("вход после повторной настройки", "POST", "/v1/auth/login", { body: { email, password: "secret123" }, project: (d) => ({ requires2fa: d.requires2fa ?? false }) });
    },
    differences: {
      "промежуточный токен на /auth/me": "R1 — в Node промежуточный токен давал полный доступ (обход 2FA)",
      "вход после повторной настройки": "R2 — в Node /2fa/setup молча отключал 2FA; в PHP она остаётся до подтверждения нового секрета",
    },
  },
];
