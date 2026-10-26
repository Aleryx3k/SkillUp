import { useEffect, useState } from "react";
import { api, setStoredUser } from "../api";

type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  is2faEnabled: boolean;
  createdAt: string;
  bio?: string | null;
};

export default function Profile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Profile>("/auth/me").then((p) => {
      setProfile(p);
      setFullName(p.fullName);
      setBio(p.bio ?? "");
    });
  }, []);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const updated = await api<Profile>("/auth/me", { method: "PATCH", body: JSON.stringify(canBio ? { fullName, bio } : { fullName }) });
      setProfile(updated);
      setStoredUser({
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        role: updated.role,
        is2faEnabled: updated.is2faEnabled,
      });
      setMsg("Профиль обновлён");
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const changePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
      });
      setCurPwd("");
      setNewPwd("");
      setMsg("Пароль успешно изменён");
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  if (!profile) return <div>Загрузка...</div>;
  const canBio = profile.role === "TEACHER" || profile.role === "ADMIN";

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="page-title">Личный кабинет</h1>

      {msg && <div className="text-emerald-700 bg-emerald-50 p-3 rounded-lg text-sm">{msg}</div>}
      {err && <div className="text-red-600 bg-red-50 p-3 rounded-lg text-sm">{err}</div>}

      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-lg">Профиль</h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50">
            <div className="text-slate-500">Email</div>
            <div className="font-semibold">{profile.email}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <div className="text-slate-500">Роль</div>
            <div className="font-semibold">{profile.role}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <div className="text-slate-500">2FA</div>
            <div className="font-semibold">{profile.is2faEnabled ? "Включена" : "Выключена"}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <div className="text-slate-500">Дата регистрации</div>
            <div className="font-semibold">{new Date(profile.createdAt).toLocaleDateString("ru-RU")}</div>
          </div>
        </div>
        <form onSubmit={saveName} className="space-y-3">
          <div className="flex gap-2 items-end">
            <label className="flex-1">
              <span className="text-sm text-slate-500">ФИО</span>
              <input
                className="input mt-1"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
            <button className="btn btn-primary">Сохранить</button>
          </div>
          {canBio && (
            <label className="block">
              <span className="text-sm text-slate-500">О себе: опыт и достижения (видно на странице «Преподаватели»)</span>
              <textarea className="input mt-1 min-h-[96px]" maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} />
            </label>
          )}
        </form>
      </section>

      <section className="card p-6 space-y-4">
        <h2 className="font-bold text-lg">Смена пароля</h2>
        <form onSubmit={changePwd} className="grid sm:grid-cols-3 gap-3">
          <input
            className="input"
            type="password"
            placeholder="Текущий пароль"
            value={curPwd}
            onChange={(e) => setCurPwd(e.target.value)}
          />
          <input
            className="input"
            type="password"
            placeholder="Новый пароль"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
          />
          <button className="btn btn-dark">Изменить пароль</button>
        </form>
      </section>
    </div>
  );
}