import { useState } from "react";
import { api } from "../api";

export default function Verify() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <form
        className="card p-8 w-full max-w-md space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            const data = await api(`/certificates/verify/${code}`);
            setResult(data);
          } catch (err) {
            setResult(null);
            setError((err as Error).message);
          }
        }}
      >
        <h1 className="text-2xl font-extrabold">Проверка сертификата</h1>
        <input className="input" placeholder="Код" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-primary btn-lg btn-block">Проверить</button>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {result && (
          <p className="text-emerald-700 text-sm">
            Подлинный: {result.student} · {result.course}
          </p>
        )}
      </form>
    </div>
  );
}
