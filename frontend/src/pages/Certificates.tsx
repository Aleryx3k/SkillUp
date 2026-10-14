import { useEffect, useState } from "react";
import { api } from "../api";

type Cert = { id: string; certificateCode: string; pdfS3Url: string; issuedAt: string; course: { title: string } };

export default function Certificates() {
  const [items, setItems] = useState<Cert[]>([]);
  useEffect(() => {
    api<Cert[]>("/certificates").then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="page-title">Сертификаты</h1>
      <div className="grid md:grid-cols-2 gap-4">
        {items.map((c) => (
          <div key={c.id} className="card p-6">
            <div className="font-bold">{c.course.title}</div>
            <div className="text-sm text-slate-500 mt-1">Код: {c.certificateCode}</div>
            <div className="text-xs text-slate-500 mt-1">{new Date(c.issuedAt).toLocaleDateString("ru-RU")}</div>
            <a className="mt-4 inline-block font-semibold text-neon-600 hover:text-neon-700 hover:underline" href={c.pdfS3Url} target="_blank" rel="noreferrer">
              Скачать PDF
            </a>
          </div>
        ))}
        {items.length === 0 && <p className="text-slate-500">Сертификаты появятся после завершения курса.</p>}
      </div>
    </div>
  );
}
