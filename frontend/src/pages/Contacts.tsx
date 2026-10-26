import { useEffect, useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { api } from "../api";
import PublicShell from "../components/PublicShell";
import SupportChat from "../components/SupportChat";
import { usePageMeta } from "../hooks/usePageMeta";

type ContactInfo = { name: string; email: string; phone: string; address: string; hours: string };

/** «Контакты» (ТЗ FR-34): данные центра и окно онлайн-поддержки (FR-32). Данные берутся с сервера (настройки CONTACT_*). */
export default function Contacts() {
  usePageMeta("Контакты", "Контакты образовательного центра SkillUp и онлайн-поддержка.");
  const [info, setInfo] = useState<ContactInfo | null>(null);
  useEffect(() => {
    api<ContactInfo>("/public/contacts").then(setInfo).catch(() => {});
  }, []);

  const rows = info
    ? [
        { icon: Mail, label: "Почта", value: info.email, href: `mailto:${info.email}` },
        { icon: Phone, label: "Телефон", value: info.phone, href: `tel:${info.phone.replace(/[^\d+]/g, "")}` },
        { icon: MapPin, label: "Адрес", value: info.address },
        { icon: Clock, label: "Часы работы", value: info.hours },
      ]
    : [];

  return (
    <PublicShell>
      <h1 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">Контакты</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="section-title">{info?.name ?? "Образовательный центр"}</h2>
          <ul className="mt-4 space-y-3">
            {rows.map((r) => {
              const Icon = r.icon;
              return (
                <li key={r.label} className="card flex items-center gap-4 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-neon-50 text-neon-600">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm text-slate-500">{r.label}</div>
                    {r.href ? (
                      <a className="lnk font-semibold" href={r.href}>
                        {r.value}
                      </a>
                    ) : (
                      <div className="font-semibold">{r.value}</div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2 className="section-title">Онлайн-поддержка</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">Напишите вопрос — ответ появится в этом окне. Входить в аккаунт не нужно.</p>
          <SupportChat />
        </section>
      </div>
    </PublicShell>
  );
}
