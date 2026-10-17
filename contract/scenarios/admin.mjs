/**
 * Контрактные сценарии /v1/admin/* (блок 2.2). Администратора делает хук promote (прямо в базе),
 * потому что через API стать администратором нельзя.
 */

const profileKeys = (d) => ({ keys: Object.keys(d).sort(), role: d.role, is2faEnabled: d.is2faEnabled, fullName: d.fullName });

export const scenarios = [
  {
    name: "администрирование",
    async run(api) {
      const reg = (label) => api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Пользователь ${label}` } });
      const admin = await reg("admin");
      const student = await reg("student");
      api.promote(admin.body.user.id);
      const at = admin.body.token;
      const st = student.body.token;

      await api.call("без токена", "GET", "/v1/admin/users");
      await api.call("студенту запрещено", "GET", "/v1/admin/users", { token: st });
      await api.call("список пользователей", "GET", "/v1/admin/users", {
        token: at,
        project: (list) => ({ isArray: Array.isArray(list), hasAdmin: list.some((u) => u.id === admin.body.user.id), itemKeys: Object.keys(list[0] ?? {}).sort() }),
      });
      const created = await api.call("создание пользователя", "POST", "/v1/admin/users", {
        token: at,
        body: { email: api.email("created"), password: "secret123", fullName: "Созданный Админом", role: "STUDENT" },
        project: profileKeys,
      });
      await api.call("смена роли на TEACHER", "PATCH", `/v1/admin/users/${created.body?.id}/role`, { token: at, body: { role: "TEACHER" }, project: profileKeys });
      await api.call("неизвестная роль", "PATCH", `/v1/admin/users/${created.body?.id}/role`, { token: at, body: { role: "GOD" } });
      await api.call("понизить себя нельзя", "PATCH", `/v1/admin/users/${admin.body.user.id}/role`, { token: at, body: { role: "STUDENT" } });
      await api.call("занятый email", "POST", "/v1/admin/users", { token: at, body: { email: api.email("created"), password: "secret123", fullName: "Дубль" } });
      await api.call("короткий пароль", "POST", "/v1/admin/users", { token: at, body: { email: api.email("short"), password: "123", fullName: "Короткий" } });
      await api.call("без полей", "POST", "/v1/admin/users", { token: at, body: { email: api.email("partial") } });
      await api.call("2FA включить", "PATCH", `/v1/admin/users/${student.body.user.id}/2fa`, { token: at, body: { enabled: true }, project: profileKeys });
      await api.call("2FA выключить строкой", "PATCH", `/v1/admin/users/${student.body.user.id}/2fa`, { token: at, body: { enabled: "true" }, project: profileKeys });
      await api.call("журнал", "GET", "/v1/admin/audit", {
        token: at,
        project: (list) => ({ isArray: Array.isArray(list), itemKeys: Object.keys(list[0] ?? {}).sort(), recentAction: list.find((r) => r.action.startsWith("2FA"))?.action }),
      });
    },
  },
];
