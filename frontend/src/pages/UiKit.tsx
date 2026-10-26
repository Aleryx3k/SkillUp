import type { ReactNode } from "react";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Award, BarChart3, Bell, BookOpen, CalendarCheck, CalendarDays, Check, CheckCircle2, ClipboardCheck,
  ClipboardList, Clock, Copy, Download, ExternalLink, Flame, FlaskConical, GraduationCap, ListChecks, Lock, Mail, MapPin, Menu, Moon, Phone,
  Play, PlayCircle, Plus, QrCode, RefreshCw, RotateCcw, Search, Send, Share2, ShieldCheck, Star, Sun, Trophy, UserPlus, Users, Video, X, Zap,
  type LucideIcon,
} from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

/*
 * UI-kit: все элементы построены на тех же классах и токенах, что и сайт (index.css, tailwind.config.js).
 * Состояния hover, active и focus на сайте возникают по действию пользователя, поэтому здесь они показаны заранее
 * (те же цвета через «!»-переопределения) — для макета и дизайн-системы (практическая № 10).
 */

const COLORS: { name: string; token: string; hex: string; use: string }[] = [
  { name: "Кобальт", token: "neon-600", hex: "#2F4BFF", use: "Основной: кнопки, ссылки, активные элементы" },
  { name: "Кобальт тёмный", token: "neon-700", hex: "#2238D6", use: "Hover и active основной кнопки" },
  { name: "Кобальт светлый", token: "neon-50", hex: "#E8ECFF", use: "Фон меток, hover контурных кнопок" },
  { name: "Лимон", token: "lm", hex: "#FFE45C", use: "Акцент: «Up» в логотипе, активный пункт меню" },
  { name: "Чернила", token: "ink", hex: "#14152E", use: "Заголовки, тёмный текст на лимоне" },
  { name: "Розовый", token: "pk", hex: "#D81B7A", use: "Вторичная метка, дизайн-курсы" },
  { name: "Ошибка", token: "danger", hex: "#C2264B", use: "Сообщения об ошибках, опасное действие" },
  { name: "Успех", token: "ok", hex: "#0B5C41", use: "Текст успеха на мятном фоне #D6F5E8" },
  { name: "Фон страницы", token: "slate-50", hex: "#F2F4FB", use: "Фон страниц" },
  { name: "Линии", token: "slate-200", hex: "#DFE2F0", use: "Границы карточек и полей" },
  { name: "Приглушённый текст", token: "slate-500", hex: "#5B5E78", use: "Подписи, подсказки" },
  { name: "Основной текст", token: "slate-900", hex: "#14152E", use: "Текст" },
];

const ICON_GROUPS: [string, [string, LucideIcon][]][] = [
  ["Навигация", [["arrow-left", ArrowLeft], ["arrow-right", ArrowRight], ["menu", Menu], ["external-link", ExternalLink], ["map-pin", MapPin]]],
  ["Действия", [["search", Search], ["plus", Plus], ["copy", Copy], ["download", Download], ["share-2", Share2], ["send", Send], ["refresh-cw", RefreshCw], ["rotate-ccw", RotateCcw], ["x", X], ["check", Check], ["lock", Lock], ["qr-code", QrCode]]],
  ["Статусы", [["check-circle-2", CheckCircle2], ["alert-triangle", AlertTriangle], ["shield-check", ShieldCheck], ["bell", Bell], ["clock", Clock], ["flame", Flame], ["zap", Zap], ["star", Star]]],
  ["Обучение (отраслевые)", [["book-open", BookOpen], ["graduation-cap", GraduationCap], ["clipboard-check", ClipboardCheck], ["clipboard-list", ClipboardList], ["list-checks", ListChecks], ["award", Award], ["trophy", Trophy], ["video", Video], ["play", Play], ["play-circle", PlayCircle], ["calendar-days", CalendarDays], ["calendar-check", CalendarCheck], ["bar-chart-3", BarChart3], ["flask-conical", FlaskConical], ["users", Users], ["user-plus", UserPlus]]],
  ["Контакты и тема", [["mail", Mail], ["phone", Phone], ["sun", Sun], ["moon", Moon]]],
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-12">
      <h2 className="section-title mb-4">{title}</h2>
      {children}
    </section>
  );
}

const STATES: { label: string; extra: string; disabled?: boolean; text?: string }[] = [
  { label: "Default", extra: "" },
  { label: "Hover", extra: "HOVER" },
  { label: "Active", extra: "ACTIVE" },
  { label: "Focus", extra: "outline outline-[3px] outline-offset-2 outline-neon-600" },
  { label: "Disabled", extra: "", disabled: true },
  { label: "Loading", extra: "", disabled: true, text: "Отправляем…" },
];

/** Те же цвета, что у :hover и :active в index.css, но заданные заранее. */
const FORCED: Record<string, { HOVER: string; ACTIVE: string }> = {
  "btn-primary": { HOVER: "!bg-neon-700", ACTIVE: "!bg-neon-700 scale-[.98]" },
  "btn-lemon": { HOVER: "brightness-95", ACTIVE: "brightness-95 scale-[.98]" },
  "btn-outline": { HOVER: "!bg-neon-50", ACTIVE: "!bg-neon-50 scale-[.98]" },
  "btn-ghost": { HOVER: "!bg-neon-50 !text-slate-900", ACTIVE: "!bg-neon-50 !text-slate-900 scale-[.98]" },
  "btn-success": { HOVER: "!bg-emerald-800", ACTIVE: "!bg-emerald-800 scale-[.98]" },
  "btn-danger": { HOVER: "brightness-95", ACTIVE: "brightness-95 scale-[.98]" },
};
const BUTTONS: [string, string][] = [
  ["btn-primary", "Основная"],
  ["btn-outline", "Контурная"],
  ["btn-lemon", "Лимонная (на синем)"],
  ["btn-ghost", "Текстовая"],
  ["btn-success", "Успех"],
  ["btn-danger", "Опасная"],
];

export default function UiKit() {
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between px-5 py-4">
          <Logo size={32} />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-[1160px] px-5 pb-20 pt-10">
        <h1 className="page-title">Дизайн-система SkillUp: UI-kit</h1>
        <p className="mt-2 max-w-[640px] text-slate-500">Собрана из реальных классов сайта. Сетка 8 pt, шрифты Unbounded и Golos Text, светлая и тёмная темы.</p>

        <Section id="colors" title="Цвета">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COLORS.map((c) => (
              <div key={c.token} className="card overflow-hidden">
                <div className="h-16 border-b border-slate-200" style={{ background: c.token === "ok" ? "#D6F5E8" : c.hex }}>
                  {c.token === "ok" && <span className="block p-3 text-sm font-bold" style={{ color: c.hex }}>Aa Успешно</span>}
                </div>
                <div className="p-3 text-sm">
                  <div className="font-bold">{c.name}</div>
                  <div className="text-slate-500">{c.hex} · {c.token}</div>
                  <div className="mt-1 text-xs text-slate-500">{c.use}</div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="type" title="Типографика">
          <div className="card divide-y divide-slate-200">
            {[
              ["Unbounded 700, 40 px — заголовок первого экрана", "font-display text-[40px] font-bold leading-[1.1]"],
              ["Unbounded 700, 28 px — заголовок страницы", "font-display text-[28px] font-bold leading-tight"],
              ["Unbounded 700, 18 px — заголовок раздела", "font-display text-lg font-bold"],
              ["Golos Text 600, 15 px — основной текст и пункты меню", "text-[15px] font-semibold"],
              ["Golos Text 400, 15 px — текст, интервал 1,55", "text-[15px]"],
              ["Golos Text 600, 12 px — подписи, метки, мелкий текст", "text-xs font-semibold text-slate-500"],
            ].map(([t, c]) => (
              <div key={t} className="p-4"><span className={c}>{t}</span></div>
            ))}
          </div>
        </Section>

        <Section id="buttons" title="Кнопки и состояния">
          <div className="card overflow-x-auto p-5">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="pb-3 pr-3 font-semibold">Вид</th>
                  {STATES.map((s) => <th key={s.label} className="pb-3 pr-3 font-semibold">{s.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {BUTTONS.map(([cls, label]) => (
                  <tr key={cls} className="border-t border-slate-200/60">
                    <td className="py-3 pr-3 font-semibold">{label}<div className="text-xs font-normal text-slate-500">.{cls}</div></td>
                    {STATES.map((s) => (
                      <td key={s.label} className="py-3 pr-3">
                        <button type="button" disabled={s.disabled} className={`btn ${cls} ${s.extra === "HOVER" ? FORCED[cls].HOVER : s.extra === "ACTIVE" ? FORCED[cls].ACTIVE : s.extra}`}>
                          {s.text ?? "Кнопка"}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200/60 pt-5">
              <span className="text-xs font-semibold text-slate-500">Размеры:</span>
              <button className="btn btn-primary btn-sm">Малая 12 px</button>
              <button className="btn btn-primary">Обычная 14 px</button>
              <button className="btn btn-primary btn-lg">Крупная 16 px</button>
              <button className="btn btn-primary" type="button"><ArrowRight size={18} aria-hidden="true" /> С иконкой</button>
              <button className="icon-btn" aria-label="Уведомления"><Bell size={20} aria-hidden="true" /></button>
              <a className="lnk" href="#buttons">Текстовая ссылка</a>
            </div>
          </div>
        </Section>

        <Section id="inputs" title="Поля ввода">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card space-y-4 p-5">
              <label className="block"><span className="field-label">Default</span><input className="input" placeholder="Email" /></label>
              <label className="block"><span className="field-label">Focus</span><input className="input !border-neon-600" defaultValue="student@skillup.ru" /></label>
              <label className="block"><span className="field-label">Disabled</span><input className="input opacity-45" disabled defaultValue="Недоступно" /></label>
            </div>
            <div className="card space-y-4 p-5">
              <label className="block"><span className="field-label">Выпадающий список</span><select className="input"><option>Студент</option><option>Преподаватель</option></select></label>
              <label className="block"><span className="field-label">Многострочное поле</span><textarea className="input" placeholder="Комментарий" /></label>
            </div>
            <div className="card space-y-3 p-5">
              <span className="field-label">Error</span>
              <input className="input" defaultValue="student@skillup" aria-invalid />
              <div className="rounded-lg border border-[#c2264b]/30 bg-[#c2264b]/5 p-3 text-sm text-[#c2264b]">Неверный email или пароль</div>
              <span className="field-label">Success</span>
              <div className="rounded-lg bg-[rgb(var(--ok-bg))] p-3 text-sm font-semibold text-[rgb(var(--ok-fg))]">Профиль обновлён</div>
            </div>
          </div>
        </Section>

        <Section id="cards" title="Карточки, метки, прогресс">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card card-hover p-6">
              <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-neon-50 text-neon-600"><BookOpen size={22} aria-hidden="true" /></span>
              <h3 className="font-display text-[1.05rem] font-bold">Карточка курса</h3>
              <p className="mt-1.5 text-slate-500">Описание в две–три строки.</p>
              <div className="mt-4 flex items-center gap-2"><span className="chip">Метка</span><span className="chip chip-pk">Дизайн</span><span className="chip chip-ok">Подлинный</span></div>
            </div>
            <div className="stat"><div className="stat-icon"><Users size={18} aria-hidden="true" /></div><span className="field-label">Плитка статистики</span><span className="stat-value">85%</span></div>
            <div className="card space-y-3 p-6">
              <span className="field-label">Прогресс 67%</span>
              <div className="progress"><div className="progress-bar" style={{ width: "67%" }} /></div>
              <span className="field-label">Прогресс (розовый) 40%</span>
              <div className="progress progress-pk"><div className="progress-bar" style={{ width: "40%" }} /></div>
              <span className="field-label">Skeleton</span>
              <div className="skeleton h-5 w-full" />
            </div>
          </div>
        </Section>

        <Section id="icons" title="Иконки (outline, сетка 24×24, линия 2 px, скругление round)">
          <div className="space-y-5">
            {ICON_GROUPS.map(([group, icons]) => (
              <div key={group}>
                <div className="field-label">{group}</div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                  {icons.map(([name, Icon]) => (
                    <div key={name} className="card flex flex-col items-center gap-2 p-3 text-center">
                      <Icon size={24} strokeWidth={2} className="text-ink" aria-hidden="true" />
                      <span className="text-[11px] text-slate-500">{name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>
      </main>
    </div>
  );
}
