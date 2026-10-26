import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { usePageMeta } from "../hooks/usePageMeta";

export default function Verify() {
  usePageMeta("Проверка сертификата", "Проверьте подлинность сертификата SkillUp по коду.");
  // QR в PDF сертификата ведёт сюда с ?code=…: код подставляется и проверяется сразу.
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get("code") || "");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  const check = async (value: string) => {
    setError("");
    try {
      setResult(await api(`/certificates/verify/${encodeURIComponent(value.trim())}`));
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    const initial = params.get("code");
    if (initial) void check(initial);
  }, []);

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <form
        className="card p-8 w-full max-w-md space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void check(code);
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
