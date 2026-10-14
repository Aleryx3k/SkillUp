/**
 * Тема SkillUp — «SaaS-минимализм» (светлая, в духе Linear/Notion).
 *
 * Нейтральная шкала `slate` оставлена стандартной (светлой): 50 — фон страницы,
 * 900 — самый тёмный текст. Акцент — индиго (`neon`/`brand`): спокойный, но
 * выразительный, отлично читается на белом и задаёт продуктовый характер.
 * @type {import('tailwindcss').Config}
 */

/* Акцент «индиго»: 50 — подсветка фона, 600 — основной (кнопки, ссылки). */
const neon = {
  50: "#eef2ff",
  100: "#e0e7ff",
  200: "#c7d2fe",
  300: "#4f46e5", // indigo-600 — ссылки и мелкий акцентный текст (контраст на белом)
  400: "#6366f1", // indigo-500 — иконки, кольца фокуса
  500: "#4f46e5",
  600: "#4338ca", // hover
  700: "#3730a3",
  800: "#312e81",
  900: "#1e1b4b",
};

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#0f172a",
        neon,
        brand: neon,
        /* slate/gray/blue/violet/pink/emerald/red/amber оставлены стандартными
           Tailwind (светлыми) — вся вёрстка на них автоматически светлеет. */
      },
      backgroundImage: {
        /* Основной акцент — сплошной индиго (кнопки, лого, активные пункты) */
        "neon-gradient": "linear-gradient(120deg,#4f46e5 0%,#6366f1 55%,#7c73f0 100%)",
        "neon-gradient-soft": "linear-gradient(120deg,rgba(79,70,229,.08),rgba(99,102,241,.08))",
        /* Мягкое однотонное индиго-пятно фона (Aurora) */
        "aurora-a": "radial-gradient(circle at 30% 30%, rgba(99,102,241,.16), transparent 65%)",
      },
      boxShadow: {
        /* Мягкие «воздушные» тени вместо неонового свечения */
        card: "0 1px 2px rgba(15,23,42,.04), 0 8px 24px -12px rgba(15,23,42,.12)",
        pop: "0 12px 40px -12px rgba(15,23,42,.22), 0 0 0 1px rgba(15,23,42,.06)",
        glow: "0 1px 2px rgba(15,23,42,.10), 0 6px 16px -8px rgba(79,70,229,.45)",
        "glow-lg": "0 2px 4px rgba(15,23,42,.12), 0 12px 28px -10px rgba(79,70,229,.55)",
        "glow-pink": "0 6px 16px -8px rgba(236,72,153,.5)",
      },
      borderColor: ({ theme }) => ({
        ...theme("colors"),
        DEFAULT: "rgba(15,23,42,.08)",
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
          "0%": { boxShadow: "0 0 0 0 rgba(79,70,229,.4)" },
          "100%": { boxShadow: "0 0 0 14px rgba(79,70,229,0)" },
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
