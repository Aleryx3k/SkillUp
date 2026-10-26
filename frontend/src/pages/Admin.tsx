import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { api, getUser } from "../api";
import AdminPublic from "../components/AdminPublic";

// Поля ровно те, что отдаёт GET /admin/users (профиль и число записей на курсы).
type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  is2faEnabled: boolean;
  createdAt: string;
  coursesCount?: number;
};
type AuditRow = { id: string; actor: string; userId: string | null; action: string; at: string; time: string };
type Role = "STUDENT" | "TEACHER" | "ADMIN";
type Notice = { kind: "ok" | "error"; text: string } | null;

const ROLES: Role[] = ["STUDENT", "TEACHER", "ADMIN"];
const ROLE_LABEL: Record<Role, string> = { STUDENT: "Студент", TEACHER: "Преподаватель", ADMIN: "Администратор" };
const DATE = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Текст ошибки для пользователя: сбой сети (fetch бросает TypeError по-английски) переводим. */
function messageOf(err: unknown, fallback: string) {
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте подключение и повторите попытку.";
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Раздел только для администратора: сервер всё равно проверяет роль, здесь лишь не показываем чужим пустую страницу. */
export default function Admin() {
  const me = getUser<{ id: string; role: string }>();
  if (me?.role !== "ADMIN") {
    return <div className="card p-6 text-slate-700">Раздел доступен только администратору.</div>;
  }
  return <AdminPanel meId={me.id} />;
}

function AdminPanel({ meId }: { meId: string }) {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [audit, setAudit] = useState<AuditRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "STUDENT" as Role });
  const [creating, setCreating] = useState(false);

  const loadAudit = useCallback(async () => {
    try {
      setAudit(await api<AuditRow[]>("/admin/audit"));
    } catch (err) {
      setNotice({ kind: "error", text: messageOf(err, "Не удалось загрузить журнал") });
    }
  }, []);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setUsers(await api<AdminUser[]>("/admin/users"));
    } catch (err) {
      setLoadError(messageOf(err, "Не удалось загрузить пользователей"));
    }
    await loadAudit();
  }, [loadAudit]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Подставляет ответ сервера в строку: число записей на курсы в ответе PATCH не приходит, оставляем прежнее. */
  const merge = (fresh: AdminUser) =>
    setUsers((list) => (list ? list.map((u) => (u.id === fresh.id ? { ...u, ...fresh, coursesCount: fresh.coursesCount ?? u.coursesCount } : u)) : list));

  const changeRole = async (user: AdminUser, role: Role) => {
    if (role === user.role) return;
    if (!window.confirm(`Изменить роль «${user.fullName}» на «${ROLE_LABEL[role]}»?`)) return;
    setBusyId(user.id);
    setNotice(null);
    try {
      merge(await api<AdminUser>(`/admin/users/${user.id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }));
      setNotice({ kind: "ok", text: `Роль «${user.fullName}» изменена: ${ROLE_LABEL[role]}.` });
      void loadAudit();
    } catch (err) {
      setNotice({ kind: "error", text: messageOf(err, "Не удалось изменить роль") });
    } finally {
      setBusyId("");
    }
  };

  // Включить 2FA за пользователя нельзя (без его секрета он не сможет войти): админ только сбрасывает её.
  const resetTwoFactor = async (user: AdminUser) => {
    if (!window.confirm(`Сбросить 2FA у «${user.fullName}»? Он войдёт по паролю и сможет настроить 2FA заново.`)) return;
    setBusyId(user.id);
    setNotice(null);
    try {
      merge(await api<AdminUser>(`/admin/users/${user.id}/2fa`, { method: "PATCH", body: JSON.stringify({ enabled: false }) }));
      setNotice({ kind: "ok", text: `2FA у «${user.fullName}» сброшена.` });
      void loadAudit();
    } catch (err) {
      setNotice({ kind: "error", text: messageOf(err, "Не удалось сбросить 2FA") });
    } finally {
      setBusyId("");
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setNotice(null);
    try {
      const created = await api<AdminUser>("/admin/users", { method: "POST", body: JSON.stringify(form) });
      setUsers((list) => [...(list ?? []), { ...created, coursesCount: 0 }]);
      setForm({ fullName: "", email: "", password: "", role: "STUDENT" });
      setNotice({ kind: "ok", text: `Пользователь «${created.fullName}» создан.` });
      void loadAudit();
    } catch (err) {
      setNotice({ kind: "error", text: messageOf(err, "Не удалось создать пользователя") });
    } finally {
      setCreating(false);
    }
  };

  const counts = useMemo(() => {
    const list = users ?? [];
    return {
      total: list.length,
      students: list.filter((u) => u.role === "STUDENT").length,
      teachers: list.filter((u) => u.role === "TEACHER").length,
      admins: list.filter((u) => u.role === "ADMIN").length,
      twoFactor: list.filter((u) => u.is2faEnabled).length,
    };
  }, [users]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users ?? []).filter(
      (u) => (roleFilter === "ALL" || u.role === roleFilter) && (q === "" || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
    );
  }, [users, query, roleFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Администрирование</h1>
          <p className="mt-1 text-slate-500">Пользователи, роли, двухфакторная защита и журнал безопасности.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
          <RefreshCw size={16} aria-hidden="true" /> Обновить
        </button>
      </div>

      {notice && (
        <p role={notice.kind === "error" ? "alert" : "status"} className={`card p-4 text-sm ${notice.kind === "error" ? "text-red-600" : "text-slate-700"}`}>
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2" aria-label="Сводка по пользователям">
        <span className="chip">Всего: {counts.total}</span>
        <span className="chip">Студентов: {counts.students}</span>
        <span className="chip">Преподавателей: {counts.teachers}</span>
        <span className="chip">Администраторов: {counts.admins}</span>
        <span className="chip chip-ok">С 2FA: {counts.twoFactor}</span>
      </div>

      <section className="card p-5">
        <h2 className="section-title">Новый пользователь</h2>
        <form className="mt-3 grid gap-3 md:grid-cols-5" onSubmit={createUser}>
          <label className="md:col-span-1">
            <span className="field-label">Имя и фамилия</span>
            <input className="input" required maxLength={255} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </label>
          <label className="md:col-span-1">
            <span className="field-label">Email</span>
            <input className="input" type="email" required maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="md:col-span-1">
            <span className="field-label">Пароль</span>
            <input className="input" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          <label className="md:col-span-1">
            <span className="field-label">Роль</span>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button className="btn btn-primary btn-block" disabled={creating}>
              <UserPlus size={16} aria-hidden="true" /> {creating ? "Создаём…" : "Создать"}
            </button>
          </div>
        </form>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Пользователи</h2>
          <div className="flex flex-wrap gap-2">
            <input className="input w-56" type="search" placeholder="Поиск по имени и email" aria-label="Поиск пользователей" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="input w-48" aria-label="Фильтр по роли" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "ALL")}>
              <option value="ALL">Все роли</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {loadError}
          </p>
        )}
        {users === null && !loadError && <p className="mt-3 text-sm text-slate-500">Загрузка…</p>}
        {users !== null && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Пользователь</th>
                  <th className="py-2 pr-3 font-semibold">Регистрация</th>
                  <th className="py-2 pr-3 font-semibold">Курсов</th>
                  <th className="py-2 pr-3 font-semibold">Роль</th>
                  <th className="py-2 font-semibold">2FA</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((u) => (
                  <tr key={u.id} className="border-t border-slate-200/60" data-testid={`user-${u.id}`}>
                    <td className="py-2 pr-3">
                      <div className="font-semibold text-slate-900">
                        {u.fullName}
                        {u.id === meId && <span className="chip ml-2">Это вы</span>}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{DATE.format(new Date(u.createdAt))}</td>
                    <td className="py-2 pr-3 tabular-nums text-slate-600">{u.coursesCount ?? 0}</td>
                    <td className="py-2 pr-3">
                      <select
                        className="input w-44"
                        aria-label={`Роль: ${u.fullName}`}
                        value={u.role}
                        disabled={busyId === u.id || u.id === meId}
                        title={u.id === meId ? "Свою роль изменить нельзя" : undefined}
                        onChange={(e) => void changeRole(u, e.target.value as Role)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2">
                      {u.is2faEnabled ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="chip chip-ok">
                            <ShieldCheck size={14} aria-hidden="true" /> Включена
                          </span>
                          <button type="button" className="btn btn-outline btn-sm" disabled={busyId === u.id} onClick={() => void resetTwoFactor(u)}>
                            Сбросить
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-500">Нет</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && <p className="py-4 text-sm text-slate-500">Никого не найдено.</p>}
          </div>
        )}
      </section>

      <AdminPublic />

      <section className="card p-5">
        <h2 className="section-title">Журнал безопасности</h2>
        {audit === null && <p className="mt-3 text-sm text-slate-500">Загрузка…</p>}
        {audit !== null && audit.length === 0 && <p className="mt-3 text-sm text-slate-500">Записей пока нет.</p>}
        {audit !== null && audit.length > 0 && (
          <ul className="mt-3 divide-y divide-slate-200/60">
            {audit.map((row) => (
              <li key={row.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-sm">
                <time className="chip" dateTime={row.at} title={DATE_TIME.format(new Date(row.at))}>
                  {row.time}
                </time>
                <span className="font-semibold text-slate-900">{row.actor}</span>
                <span className="text-slate-700">{row.action}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
