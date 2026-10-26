import { useEffect } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ClipboardCheck,
  GraduationCap,
  ListChecks,
  PlayCircle,
  Trophy,
  UserPlus,
  Video,
} from "lucide-react";
import ApplyForm from "../components/ApplyForm";
import Logo from "../components/Logo";
import ReviewsList from "../components/ReviewsList";
import ThemeToggle from "../components/ThemeToggle";
import { useActiveSection, useCountOnView, useScrollProgress } from "../hooks/useMotion";
import { usePageMeta } from "../hooks/usePageMeta";

/* ------------------------------------------------------------------ данные */

const FEATURES: { icon: typeof BookOpen; title: string; text: string; tone: "neon" | "pk" | "lm" }[] = [
  { icon: BookOpen, title: "Курсы и записи", text: "Уроки по порядку, видео и материалы в одном месте.", tone: "neon" },
  { icon: ListChecks, title: "Интерактивные тесты", text: "Проверяйте себя после каждой темы и сразу видите результат.", tone: "lm" },
  { icon: Video, title: "Вебинары и семинары", text: "Живые занятия с преподавателем и чатом прямо в браузере.", tone: "pk" },
  { icon: ClipboardCheck, title: "Домашние задания", text: "Сдавайте работы и получайте проверку с комментариями.", tone: "neon" },
  { icon: Award, title: "Сертификаты", text: "Документ по итогам курса с проверкой подлинности.", tone: "lm" },
  { icon: Trophy, title: "Рейтинг", text: "Следите за своим прогрессом и местом среди студентов.", tone: "pk" },
];

const STEPS: { icon: typeof UserPlus; title: string; text: string }[] = [
  { icon: UserPlus, title: "Регистрация", text: "Создайте аккаунт студента за минуту." },
  { icon: PlayCircle, title: "Курс и семинары", text: "Смотрите уроки и приходите на вебинары." },
  { icon: ListChecks, title: "Тесты и задания", text: "Закрепляйте знания и сдавайте работы." },
  { icon: GraduationCap, title: "Сертификат", text: "Завершите курс и получите документ." },
];

/** Факты о платформе (из требований проекта): отсчитываются при появлении на экране. */
const FACTS: { value: number; suffix: string; label: string }[] = [
  { value: 4, suffix: "", label: "типа тестов с автопроверкой" },
  { value: 255, suffix: "", label: "участников на одном вебинаре" },
  { value: 6, suffix: "", label: "разделов обучения в одном месте" },
];

const toneClass = {
  neon: "bg-neon-50 text-neon-600",
  pk: "bg-pk-soft text-pk",
  lm: "bg-lm text-ink",
};

/* ------------------------------------------------------------- помощники */

function Fact({ f }: { f: (typeof FACTS)[number] }) {
  const { ref, value } = useCountOnView<HTMLDivElement>(f.value);
  return (
          <div ref={ref} className="rounded-2xl border border-slate-200 bg-surface p-6 text-center md:text-left">
        <div className="font-display text-[clamp(2rem,4.4vw,3rem)] font-bold leading-none text-neon-600 tabular-nums">
          {value}
          {f.suffix}
        </div>
        <p className="mt-2 text-slate-500">{f.label}</p>
      </div>
      );
}

/** Слова заголовка поднимаются по очереди: каждое — свой inline-block со сдвигом задержки. */
function Words({ text, start, step = 70 }: { text: string; start: number; step?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="landing-up inline-block" style={{ animationDelay: `${start + i * step}ms` }}>
          {w}
          {"\u00A0"}
        </span>
      ))}
    </>
  );
}

function FeatureCard({ f }: { f: (typeof FEATURES)[number] }) {
  const Icon = f.icon;
  return (
          <div className="card card-hover h-full p-6">
        <span className={`mb-4 grid h-11 w-11 place-items-center rounded-xl ${toneClass[f.tone]}`}>
          <Icon size={22} aria-hidden="true" />
        </span>
        <h3 className="mb-1.5 font-display text-[1.05rem] font-bold leading-snug">{f.title}</h3>
        <p className="text-slate-500">{f.text}</p>
      </div>
      );
}

/* ------------------------------------------------------- первый экран: лестница */

const BARS: { h: string; cls: string; delay: number }[] = [
  { h: "28%", cls: "bg-slate-200", delay: 150 },
  { h: "48%", cls: "bg-neon-200", delay: 330 },
  { h: "70%", cls: "bg-neon-600", delay: 510 },
];

function HeroStairs() {
  const chip = "flex items-center gap-2 rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-sm font-semibold shadow-pop";
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[520px]" aria-hidden="true">
      {/* ступени растут по очереди слева направо, последняя — «Up» */}
      <div className="absolute inset-x-[6%] bottom-[8%] top-[6%] flex items-end gap-[4%]">
        {BARS.map((b) => (
          <div
            key={b.h}
            className={`landing-rise flex-1 rounded-2xl ${b.cls}`}
            style={{ height: b.h, animationDelay: `${b.delay}ms` } as CSSProperties}
          />
        ))}
        <div
          className="landing-rise relative flex flex-1 items-start justify-center rounded-2xl bg-lm pt-5"
          style={{ height: "92%", animationDelay: "690ms" }}
        >
          <span className="landing-pop font-display text-[clamp(1.4rem,3.4vw,2.4rem)] font-bold text-ink" style={{ animationDelay: "1250ms" }}>
            Up
          </span>
        </div>
      </div>
      <div className="landing-line absolute inset-x-0 bottom-[8%] h-[3px] rounded-full bg-slate-300" />

      {/* значки «садятся» на ступени и остаются на месте: у каждой ступени — своё достижение */}
      <div className="landing-pop absolute bottom-[42%] left-0" style={{ animationDelay: "1500ms" }}>
        <div className={chip}>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-neon-50 text-neon-600">
            <Award size={14} />
          </span>
          Сертификат
        </div>
      </div>
      <div className="landing-pop absolute left-0 top-[14%]" style={{ animationDelay: "1700ms" }}>
        <div className={chip}>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#d6f5e8] text-[#0b5c41]">
            <Check size={14} />
          </span>
          Тест пройден
        </div>
      </div>
      <div className="landing-pop absolute right-[2%] top-[-2%]" style={{ animationDelay: "1900ms" }}>
        <div className={chip}>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-pk-soft text-pk">
            <Video size={14} />
          </span>
          Семинар сегодня
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ страница */

/** Сцена первого экрана играет один раз при загрузке: после перезагрузки браузер возвращает прежнюю прокрутку и сцена шла бы за кадром. */
function useStartAtTop() {
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    if (!window.location.hash) window.scrollTo(0, 0);
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);
}

export default function Landing() {
  usePageMeta("SkillUp", "Платформа онлайн-обучения: курсы, вебинары, тесты и задания, сертификаты. Запишитесь на курс без регистрации.");
  useStartAtTop();
  const progress = useScrollProgress<HTMLDivElement>();
  const active = useActiveSection(["features", "how"]);
  const navCls = (id: string) => `btn btn-ghost btn-sm nav-link${active === id ? " is-active" : ""}`;
  return (
    <div className="min-h-dvh overflow-x-hidden bg-slate-50">
      <style>{LANDING_CSS}</style>

      {/* шапка */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50/90 backdrop-blur">
        <div ref={progress} className="landing-progress absolute inset-x-0 top-0 h-[3px] origin-left bg-neon-600" aria-hidden="true" style={{ transform: "scaleX(0)" }} />
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3 px-5 py-3.5">
          <Link to="/" aria-label="SkillUp — на главную">
            <Logo size={32} />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <a href="#features" className={navCls("features")}>Возможности</a>
            <a href="#how" className={navCls("how")}>Как это работает</a>
            <Link to="/catalog" className="btn btn-ghost btn-sm">Курсы</Link>
            <Link to="/teachers" className="btn btn-ghost btn-sm">Преподаватели</Link>
            <Link to="/contacts" className="btn btn-ghost btn-sm">Контакты</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn btn-outline btn-sm">Войти</Link>
            <Link to="/login?mode=register" className="btn btn-primary btn-sm hidden sm:inline-flex">Начать учиться</Link>
          </div>
        </div>
      </header>

      {/* первый экран */}
      <section className="mx-auto grid max-w-[1160px] items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-20">
        <div>
          <span className="chip mb-5">
            Платформа онлайн-обучения для студентов
          </span>
          <h1
            className="font-display text-[clamp(2.1rem,5.2vw,3.7rem)] font-bold leading-[1.08] text-slate-900"
          >
            <Words text="Учись по ступеням —" start={120} />
            <span className="landing-up inline-block rounded-lg bg-lm px-2 text-ink" style={{ animationDelay: "400ms" }}>расти</span>{" "}
            <Words text="с каждым занятием" start={470} />
          </h1>
          <p className="mt-5 max-w-[520px] text-[1.05rem] text-slate-500">
            Курсы, семинары, тесты и задания в одном месте. Учитесь в своём темпе, проверяйте знания и получайте
            сертификаты.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login?mode=register" className="btn btn-primary btn-lg group">
              Начать учиться
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/login" className="btn btn-outline btn-lg">
              У меня есть аккаунт
            </Link>
          </div>
        </div>
        <HeroStairs />
      </section>

      {/* цифры */}
      <section className="mx-auto max-w-[1160px] px-5 pb-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {FACTS.map((f) => (
            <Fact key={f.label} f={f} />
          ))}
        </div>
      </section>

      {/* возможности */}
      <section id="features" className="mx-auto max-w-[1160px] scroll-mt-20 px-5 py-16 md:py-20">
                  <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-bold leading-tight">Всё для учёбы</h2>
          <p className="mt-2 max-w-[560px] text-slate-500">От первого урока до сертификата — без лишних сервисов.</p>
                <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} f={f} />
          ))}
        </div>
      </section>

      {/* как это работает */}
      <section id="how" className="mx-auto max-w-[1160px] scroll-mt-20 px-5 py-16 md:py-20">
                  <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-bold leading-tight">Как это работает</h2>
          <p className="mt-2 text-slate-500">Четыре шага — четыре ступени.</p>
                <ol className="mt-10 grid gap-4 md:grid-cols-4 md:items-end">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const last = i === STEPS.length - 1;
            return (
              <li key={s.title} style={{ marginTop: 0 }}>
                                  <div
                    className={`rounded-2xl border p-5 md:min-h-[var(--step-h)] ${last ? "border-transparent bg-lm text-ink" : "border-slate-200 bg-surface"}`}
                    style={{ "--step-h": `${150 + i * 34}px` } as CSSProperties}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span
                        className={`grid h-10 w-10 place-items-center rounded-xl ${last ? "bg-ink text-lm" : "bg-neon-50 text-neon-600"}`}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className={`font-display text-2xl font-bold ${last ? "text-ink/40" : "text-slate-300"}`}>
                        {i + 1}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold">{s.title}</h3>
                    <p className={`mt-1 text-sm ${last ? "text-ink/75" : "text-slate-500"}`}>{s.text}</p>
                  </div>
                              </li>
            );
          })}
        </ol>
      </section>

      <ReviewsList />

      {/* заявка на курс без регистрации */}
      <section id="apply" className="mx-auto grid max-w-[1160px] scroll-mt-20 gap-8 px-5 py-16 md:grid-cols-[1fr_1.1fr] md:py-20">
        <div>
          <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-bold leading-tight">Записаться на курс</h2>
          <p className="mt-2 max-w-[460px] text-slate-500">Оставьте заявку — мы подскажем подходящий курс и свяжемся с вами. Регистрироваться для этого не нужно.</p>
          <Link to="/catalog" className="lnk mt-4 inline-block">Посмотреть все курсы</Link>
        </div>
        <ApplyForm />
      </section>

      {/* призыв */}
      <section className="mx-auto max-w-[1160px] px-5 pb-16 pt-6 md:pb-24">
                  <div className="relative overflow-hidden bg-neon-600 px-7 py-12 text-white md:px-12 md:py-16" style={{ borderRadius: "28px 28px 6px 28px" }}>
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border-[28px] border-dashed border-white/10" aria-hidden="true" />
            <div className="relative max-w-[620px]">
              <h2 className="font-display text-[clamp(1.6rem,3.6vw,2.5rem)] font-bold leading-tight">
                Сделайте первый шаг <span className="rounded-lg bg-lm px-2 text-ink">Up</span>
              </h2>
              <p className="mt-3 text-white/80">Регистрация бесплатная и занимает минуту.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/login?mode=register" className="btn btn-lemon btn-lg">
                  Создать аккаунт
                  <ArrowRight size={18} />
                </Link>
                <Link to="/login" className="btn btn-lg border-[1.5px] border-white/60 text-white hover:bg-white/10">
                  Войти
                </Link>
              </div>
            </div>
          </div>
              </section>

      {/* подвал */}
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500">
          <Logo size={28} />
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Ссылки">
            <Link to="/catalog" className="lnk">Курсы</Link>
            <Link to="/teachers" className="lnk">Преподаватели</Link>
            <Link to="/contacts" className="lnk">Контакты</Link>
            <Link to="/verify" className="lnk">Проверить подлинность сертификата</Link>
          </nav>
          <span>© {new Date().getFullYear()} SkillUp</span>
        </div>
      </footer>
    </div>
  );
}

/* Анимации лендинга: одна сцена при загрузке (заголовок и лестница), остальное — ответ на действие. При «меньше движения» гасятся общим правилом в index.css. */
const LANDING_CSS = `
@keyframes landing-rise { from { transform: scaleY(0); } 70% { transform: scaleY(1.04); } to { transform: scaleY(1); } }
@keyframes landing-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes landing-pop { from { opacity: 0; transform: translateY(10px) scale(.85); } 70% { opacity: 1; transform: scale(1.06); } to { opacity: 1; transform: none; } }
@keyframes landing-line { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.landing-rise { transform-origin: bottom; animation: landing-rise .75s cubic-bezier(.2,.9,.25,1) backwards; }
.landing-up { animation: landing-up .7s cubic-bezier(.2,.8,.2,1) backwards; }
.landing-pop { animation: landing-pop .55s cubic-bezier(.2,.9,.25,1) backwards; }
.landing-line { transform-origin: left; animation: landing-line .8s cubic-bezier(.2,.8,.2,1) backwards; }
.landing-progress { transition: transform .08s linear; }
.nav-link { position: relative; }
.nav-link::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 3px; height: 2px; border-radius: 2px; background: currentColor; transform: scaleX(0); transform-origin: left; transition: transform .3s cubic-bezier(.2,.8,.2,1); }
.nav-link.is-active { color: #4338ca; }
.nav-link.is-active::after { transform: scaleX(1); }
`;
