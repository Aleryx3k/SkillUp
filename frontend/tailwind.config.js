/**
 * Тема SkillUp — плоская, «школьная тетрадь»: светло-сиреневый фон, белые
 * карточки с тонкой рамкой, заголовки шрифтом Unbounded.
 *
 * Акценты: синий кобальт (`neon`/`brand`, основной), розовый (`pk`, дизайн-курсы
 * и вторичные метки) и лимонный (`lm`, активный пункт меню, кнопка на синем).
 * Шкала `slate` перекрашена в тёплые сине-серые тона макета, поэтому все страницы,
 * свёрстанные на slate-*, автоматически получают палитру темы.
 * @type {import('tailwindcss').Config}
 */

/* Кобальт: 50–200 — подсветки (меняются в тёмной теме), 300–900 — акценты и кнопки. */
const neon = {
  50: "rgb(var(--neon-50) / <alpha-value>)",
  100: "rgb(var(--neon-100) / <alpha-value>)",
  200: "rgb(var(--neon-200) / <alpha-value>)",
  300: "#2f4bff", // ссылки и мелкий акцентный текст (в тёмной теме осветляется в index.css)
  400: "#5468ff", // иконки, кольца фокуса
  500: "#2f4bff",
  600: "#2f4bff", // основной
  700: "#2238d6", // hover
  800: "#1a2ba3",
  900: "#14152e",
};

/* Нейтральная шкала макета: 50 — фон страницы, 200 — линии, 500 — приглушённый текст. */
const slate = {
  50: "rgb(var(--slate-50) / <alpha-value>)",
  100: "rgb(var(--slate-100) / <alpha-value>)",
  200: "rgb(var(--slate-200) / <alpha-value>)",
  300: "rgb(var(--slate-300) / <alpha-value>)",
  400: "rgb(var(--slate-400) / <alpha-value>)",
  500: "rgb(var(--slate-500) / <alpha-value>)",
  600: "rgb(var(--slate-600) / <alpha-value>)",
  700: "rgb(var(--slate-700) / <alpha-value>)",
  800: "rgb(var(--slate-800) / <alpha-value>)",
  900: "rgb(var(--slate-900) / <alpha-value>)",
  950: "rgb(var(--slate-950) / <alpha-value>)",
};

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Golos Text"', "system-ui", "sans-serif"],
        display: ["Unbounded", '"Golos Text"', "sans-serif"],
      },
      colors: {
        ink: "#14152e",
        slate,
        gray: slate,
        neon,
        brand: neon,
        lm: "#ffe45c",
        pk: { DEFAULT: "#d81b7a", soft: "rgb(var(--pk-soft) / <alpha-value>)" },
        /* Поверхность карточек и всплывающих слоёв: белая в светлой теме, тёмно-индиговая в тёмной */
        surface: "rgb(var(--surface) / <alpha-value>)",
      },
      backgroundImage: {
        /* Основной акцент — сплошной кобальт (кнопки, активные элементы) */
        "neon-gradient": "linear-gradient(120deg,#2f4bff 0%,#2f4bff 100%)",
        "neon-gradient-soft": "linear-gradient(120deg,#e8ecff,#e8ecff)",
        /* Обложка видео/курса из макета */
        "cover": "linear-gradient(135deg,#14152e,#2f4bff 70%,#ff4f9a)",
        "aurora-a": "none",
      },
      boxShadow: {
        /* Плоский стиль: карточки без теней, только всплывающие слои */
        card: "none",
        pop: "0 10px 24px rgba(20,21,46,.14)",
        glow: "none",
        "glow-lg": "0 10px 24px rgba(20,21,46,.14)",
        "glow-pink": "none",
      },
      borderColor: ({ theme }) => ({
        ...theme("colors"),
        DEFAULT: "rgb(var(--slate-200) / 1)",
      }),
      keyframes: {
        "aurora-a": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(90px,70px,0) scale(1.18)" },
        },
        "aurora-b": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1.1)" },
          "50%": { transform: "translate3d(-110px,50px,0) scale(.92)" },
        },
        "aurora-c": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(.95)" },
          "50%": { transform: "translate3d(60px,-80px,0) scale(1.2)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-7px)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "shine-sweep": {
          "100%": { transform: "translateX(130%)" },
        },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(.97)" },
          to: { opacity: "1", transform: "none" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(47,75,255,.4)" },
          "100%": { boxShadow: "0 0 0 14px rgba(47,75,255,0)" },
        },
        "gradient-pan": {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "bar-rise": {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "aurora-a": "aurora-a 22s ease-in-out infinite",
        "aurora-b": "aurora-b 28s ease-in-out infinite",
        "aurora-c": "aurora-c 24s ease-in-out infinite",
        float: "float 5s ease-in-out infinite",
        shine: "shine-sweep .75s ease",
        "pop-in": "pop-in .22s cubic-bezier(.2,.8,.2,1)",
        "pulse-ring": "pulse-ring 2.2s ease-out infinite",
        "gradient-pan": "gradient-pan 6s ease infinite",
        "bar-rise": "bar-rise .6s cubic-bezier(.2,.9,.2,1) backwards",
        "spin-slow": "spin-slow 14s linear infinite",
      },
    },
  },
  plugins: [],
};
