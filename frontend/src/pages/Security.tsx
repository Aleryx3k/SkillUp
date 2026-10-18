import { useState } from "react";
import { api } from "../api";

export default function Security() {
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="page-title">Безопасность</h1>
      <p className="text-slate-500">Ролевая модель STUDENT / TEACHER / ADMIN и двухфакторная аутентификация TOTP.</p>
      <button
        className="btn btn-primary"
        onClick={async () => {
          const data = await api<{ qr: string }>("/auth/2fa/setup", { method: "POST" });
          setQr(data.qr);
          setMsg("Отсканируйте QR в приложении-аутентификаторе");
        }}
      >
        Настроить 2FA
      </button>
      {qr && <img src={qr} alt="QR" className="w-48 h-48" />}
      {qr && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api("/auth/2fa/enable", { method: "POST", body: JSON.stringify({ code }) });
              setMsg("2FA включена");
            } catch (err) {
              // неверный или уже использованный код: коды 2FA одноразовые, нужно дождаться следующего
              setMsg((err as Error).message);
            }
          }}
        >
          <input className="input flex-1" placeholder="Код" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn btn-dark">Включить</button>
        </form>
      )}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
    </div>
  );
}
