import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import { api, getUser } from "../api";
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  Search,
  Share2,
  X,
} from "lucide-react";

/* ----------------------------------------------------------------- типы */

type Cert = {
  id: string;
  certificateCode: string;
  pdfS3Url: string | null;
  issuedAt: string;
  course: { title: string; teacher?: { fullName: string } };
};

/* -------------------------------------------------------------- QR-код */

/**
 * Настоящий QR-код (библиотека qrcode: версия, коррекция ошибок M, маска). Всегда тёмные модули на белом фоне
 * с «тихой зоной» в 4 модуля — в любой теме страницы: инвертированный или тёмный QR сканеры читают плохо.
 * Рисуется SVG из матрицы модулей, без canvas и без innerHTML.
 */
const QUIET_ZONE = 4;

export function CertQr({ text, size = 120 }: { text: string; size?: number }) {
  const qr = useMemo(() => {
    try {
      return QRCode.create(text, { errorCorrectionLevel: "M" });
    } catch {
      return null; // слишком длинный текст: рисовать нечего, ссылка остаётся рядом текстом
    }
  }, [text]);
  if (!qr) return null;

  const n = qr.modules.size;
  const data = qr.modules.data;
  let path = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (data[y * n + x]) path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
    }
  }
  const total = n + QUIET_ZONE * 2;

  return (
    <svg
      role="img"
      aria-label="QR-код со ссылкой на проверку сертификата"
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      style={{ borderRadius: 6, background: "#ffffff" }}
    >
      <rect width={total} height={total} fill="#ffffff" />
      <path d={path} fill="#14152e" />
    </svg>
  );
}

/* ---------------------------------------------------------- превью карточки */

function CertCard({
  c,
  idx,
  onOpen,
}: {
  c: Cert;
  idx: number;
  onOpen: (c: Cert) => void;
}) {
  const user = getUser<{ fullName: string }>();
  const issued = new Date(c.issuedAt).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className="cert-card group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(67,56,202,0.14)]"
      style={{ animationDelay: `${idx * 80}ms` } as CSSProperties}
      onClick={() => onOpen(c)}
      tabIndex={0}
      role="button"
      aria-label={`Открыть сертификат: ${c.course.title}`}
      onKeyDown={(e) => e.key === "Enter" && onOpen(c)}
    >
      {/* Визуальное превью сертификата */}
      <div className="relative overflow-hidden bg-gradient-to-br from-neon-600 via-[#312e81] to-[#1e1b4b] px-6 pb-4 pt-5">
        {/* Декоративные круги */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border-[20px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-6 left-10 h-24 w-24 rounded-full border-[14px] border-white/5" />

        {/* Логотип платформы мини */}
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-lm">
            <Award size={14} className="text-ink" />
          </div>
          <span className="text-xs font-bold tracking-widest text-white/70 uppercase">
            SkillUp
          </span>
        </div>

        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
          Сертификат об окончании
        </p>
        <h3 className="mt-1 font-display text-[1.05rem] font-bold leading-snug text-white line-clamp-2">
          {c.course.title}
        </h3>

        <div className="mt-3 flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {c.certificateCode}
          </span>
        </div>
      </div>

      {/* Нижняя часть карточки */}
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="text-[13px] font-semibold text-slate-900 truncate max-w-[160px]">
            {user?.fullName || "Студент"}
          </p>
          <p className="text-[12px] text-slate-500">{issued}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <CheckCircle2 size={16} className="text-emerald-500" />
          <span className="text-[12px] font-semibold text-emerald-600">
            Подлинный
          </span>
        </div>
      </div>

      {/* Hover оверлей */}
      <div className="absolute inset-0 flex items-center justify-center bg-neon-600/0 opacity-0 transition-all duration-300 group-hover:bg-neon-600/5 group-hover:opacity-100">
        <span className="rounded-full bg-neon-600 px-4 py-1.5 text-sm font-bold text-white shadow-lg transition-transform duration-300 translate-y-2 group-hover:translate-y-0">
          Открыть →
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------ Детальное модальное */

function CertModal({ c, onClose }: { c: Cert; onClose: () => void }) {
  const user = getUser<{ fullName: string }>();
  const verifyUrl = `${window.location.origin}/verify?code=${c.certificateCode}`;
  const [copied, setCopied] = useState(false);

  const issued = new Date(c.issuedAt).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const copyCode = () => {
    navigator.clipboard.writeText(verifyUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Закрыть по Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(14,16,32,0.7)", backdropFilter: "blur(8px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-in relative flex w-full max-w-[720px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Кнопка закрытия */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          aria-label="Закрыть"
        >
          <X size={18} />
        </button>

        {/* Верхняя часть — визуальный сертификат */}
        <div className="relative overflow-hidden bg-gradient-to-br from-neon-600 via-[#312e81] to-[#1e1b4b] px-8 pb-10 pt-8">
          {/* Декор */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border-[28px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-10 left-0 h-40 w-40 rounded-full border-[18px] border-white/5" />
          <div className="pointer-events-none absolute right-16 bottom-2 h-20 w-20 rounded-full border-[10px] border-dashed border-white/10" />

          <div className="relative">
            {/* Заголовок */}
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lm shadow-lg">
                <Award size={20} className="text-ink" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
                  SkillUp Platform
                </p>
              </div>
            </div>

            <p className="mb-1 text-sm font-semibold uppercase tracking-[0.12em] text-white/70">
              Сертификат об успешном окончании
            </p>
            <h2 className="font-display text-[1.6rem] font-bold leading-tight text-white">
              {c.course.title}
            </h2>

            <div className="mt-5 border-t border-white/15 pt-5">
              <p className="text-[11px] uppercase tracking-widest text-white/50">
                Выдан студенту
              </p>
              <p className="mt-1 font-display text-xl font-bold text-white">
                {user?.fullName || "Студент"}
              </p>
              {c.course.teacher && (
                <p className="mt-0.5 text-sm text-white/60">
                  Преподаватель: {c.course.teacher.fullName}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm font-semibold text-white">
                📅 {issued}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-sm font-semibold text-white">
                {c.certificateCode}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/25 px-3 py-1 text-sm font-semibold text-emerald-300">
                <CheckCircle2 size={13} />
                Подтверждён
              </span>
            </div>
          </div>
        </div>

        {/* Нижняя часть — действия */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          {/* Ссылка для проверки */}
          <div className="min-w-0 space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Ссылка для проверки подлинности
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <QrCode size={14} className="shrink-0 text-slate-400" />
                <span className="flex-1 truncate font-mono text-[12px] text-slate-600">
                  {verifyUrl}
                </span>
                <button
                  onClick={copyCode}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-neon-50 hover:text-neon-600"
                  title="Скопировать ссылку"
                >
                  {copied ? (
                    <CheckCircle2 size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {c.pdfS3Url && (
                <a
                  href={c.pdfS3Url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm gap-1.5"
                >
                  <Download size={14} />
                  Скачать PDF
                </a>
              )}
              <button
                onClick={copyCode}
                className="btn btn-outline btn-sm gap-1.5"
              >
                <Share2 size={14} />
                {copied ? "Скопировано!" : "Поделиться"}
              </button>
              <a
                href={verifyUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm gap-1.5 text-slate-600"
              >
                <ExternalLink size={14} />
                Страница проверки
              </a>
            </div>
          </div>

          {/* QR-код */}
          <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <CertQr text={verifyUrl} size={106} />
            <p className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Сканируйте для
              <br />
              проверки
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- Пустое состояние */

function EmptyState() {
  return (
    <div className="cert-card flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neon-50">
        <Award size={28} className="text-neon-600" />
      </div>
      <div>
        <h3 className="font-display text-lg font-bold text-slate-900">
          Сертификатов пока нет
        </h3>
        <p className="mt-1 max-w-[300px] text-sm text-slate-500">
          Завершите курс и пройдите финальный тест — сертификат появится здесь автоматически.
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- страница */

export default function Certificates() {
  const [items, setItems] = useState<Cert[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Cert | null>(null);

  useEffect(() => {
    api<Cert[]>("/certificates")
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter(
    (c) =>
      c.course.title.toLowerCase().includes(query.toLowerCase()) ||
      c.certificateCode.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <style>{CERT_CSS}</style>

      <div className="space-y-6">
        {/* Шапка страницы */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="page-title flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon-50">
                <Award size={20} className="text-neon-600" />
              </span>
              Сертификаты
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Загружаем сертификаты…"
                : items.length === 0
                  ? "Завершите курс, чтобы получить сертификат"
                  : `${items.length} ${items.length === 1 ? "сертификат" : items.length < 5 ? "сертификата" : "сертификатов"}`}
            </p>
          </div>

          {items.length > 0 && (
            <div className="relative sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                placeholder="Поиск по курсу или коду…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input pl-8 text-sm"
                id="cert-search"
              />
            </div>
          )}
        </div>

        {/* Статистика */}
        {!loading && items.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Сертификатов получено", value: items.length, color: "text-neon-600" },
              {
                label: "Последний выдан",
                value: new Date(
                  Math.max(...items.map((c) => new Date(c.issuedAt).getTime())),
                ).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
                color: "text-slate-900",
              },
              {
                label: "Первый сертификат",
                value: new Date(
                  Math.min(...items.map((c) => new Date(c.issuedAt).getTime())),
                ).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }),
                color: "text-slate-900",
              },
            ].map((s, i) => (
              <div
                key={s.label}
                className="cert-card stat rounded-2xl"
                style={{ animationDelay: `${i * 60}ms` } as CSSProperties}
              >
                <p className="text-[12px] font-semibold text-slate-500">{s.label}</p>
                <b className={`stat-value text-[1.5rem] ${s.color}`}>{s.value}</b>
              </div>
            ))}
          </div>
        )}

        {/* Skeleton-загрузка */}
        {loading && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="skeleton h-36 rounded-none" />
                <div className="p-5 space-y-2">
                  <div className="skeleton h-4 w-3/4 rounded-md" />
                  <div className="skeleton h-3 w-1/2 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Сетка сертификатов */}
        {!loading && filtered.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c, i) => (
              <CertCard key={c.id} c={c} idx={i} onOpen={setSelected} />
            ))}
          </div>
        )}

        {/* Нет результатов поиска */}
        {!loading && items.length > 0 && filtered.length === 0 && (
          <p className="py-8 text-center text-slate-500">
            По запросу «{query}» ничего не найдено.
          </p>
        )}

        {/* Пустое состояние */}
        {!loading && items.length === 0 && <EmptyState />}
      </div>

      {/* Модальное окно */}
      {selected && (
        <CertModal c={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}

/* ---------------------------------------------------------------- CSS */

const CERT_CSS = `
@keyframes cert-in {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: none; }
}
@keyframes modal-in {
  from { opacity: 0; transform: translateY(28px) scale(0.96); }
  to   { opacity: 1; transform: none; }
}
.cert-card {
  animation: cert-in 0.55s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
}
.modal-in {
  animation: modal-in 0.4s cubic-bezier(0.2, 0.9, 0.25, 1);
}
`;
