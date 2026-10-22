// Эффект «+N XP»: искры у источника и надпись, летящая дугой к счётчику XP.
// Слой рисуется в <body> (position: fixed), поэтому не обрезается карточками и не зависит от прокрутки.

/** Пользователь просит поменьше движения: вместо полёта — мгновенное обновление. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function centerOf(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function burst(at: { x: number; y: number }) {
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("span");
    s.setAttribute("aria-hidden", "true");
    s.style.cssText = "position:fixed;left:0;top:0;width:7px;height:7px;border-radius:50%;background:#ffd84d;box-shadow:0 0 0 1px #14152e;pointer-events:none;z-index:60";
    document.body.appendChild(s);
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
    const d = 34 + Math.random() * 34;
    const anim = s.animate(
      [
        { transform: `translate(${at.x}px,${at.y}px) scale(1)`, opacity: 1 },
        { transform: `translate(${at.x + Math.cos(a) * d}px,${at.y + Math.sin(a) * d}px) scale(.2)`, opacity: 0 },
      ],
      { duration: 550 + Math.random() * 250, easing: "ease-out" }
    );
    anim.onfinish = anim.oncancel = () => s.remove();
  }
}

/**
 * Запускает вылет «+N XP» из `from` в `to`. Возвращает Promise, который выполняется, когда надпись долетела
 * (или сразу, если анимации недоступны: движение отключено, старый браузер, тесты в jsdom). Ошибок не бросает.
 */
export function flyXp(from: Element | null, to: Element | null, label: string, tone: "xp" | "bonus" | "loss" = "xp"): Promise<void> {
  if (!from || !to || prefersReducedMotion() || typeof (from as HTMLElement).animate !== "function") return Promise.resolve();
  const start = centerOf(from);
  // Счётчик может быть выше видимой области (страница прокручена к кнопке): надпись тогда улетает к ближайшему краю экрана.
  const raw = centerOf(to);
  const margin = 24;
  const end = {
    x: Math.min(Math.max(raw.x, margin), Math.max(margin, window.innerWidth - margin)),
    y: Math.min(Math.max(raw.y, margin), Math.max(margin, window.innerHeight - margin)),
  };
  if (tone !== "loss") burst(start); // списание XP без праздника: надпись просто возвращается к кнопке

  const el = document.createElement("span");
  el.textContent = label;
  el.setAttribute("aria-hidden", "true");
  const color = tone === "bonus" ? "#7dffb0" : tone === "loss" ? "#ff8a9b" : "#ffd84d";
  // Тёмная «пилюля» под текстом: золотой, зелёный и розовый читаются и на светлой, и на тёмной теме (на бледном фоне голый текст терялся).
  el.style.cssText = `position:fixed;left:0;top:0;z-index:60;font-weight:900;font-size:16px;line-height:1;padding:5px 10px;border-radius:999px;background:#14152e;color:${color};box-shadow:0 4px 14px rgba(20,21,46,.35),0 0 0 1px ${color}66;pointer-events:none;white-space:nowrap;will-change:transform,opacity`;
  document.body.appendChild(el);
  const w = el.offsetWidth / 2;
  const h = el.offsetHeight / 2;
  const mid = { x: (start.x + end.x) / 2 + 30, y: Math.min(start.y, end.y) - 60 }; // дуга: вверх и в сторону
  const at = (p: { x: number; y: number }, scale: number) => `translate(${p.x - w}px,${p.y - h}px) scale(${scale})`;

  return new Promise((resolve) => {
    const anim = el.animate(
      [
        { transform: at(start, 0.4), opacity: 0 },
        { transform: at({ x: start.x, y: start.y - 26 }, 1.35), opacity: 1, offset: 0.18 },
        { transform: at(mid, 1.1), opacity: 1, offset: 0.55 },
        { transform: at(end, 0.55), opacity: 0.9 },
      ],
      { duration: 1050, easing: "cubic-bezier(.3,.7,.4,1)" }
    );
    const done = () => {
      el.remove();
      resolve();
    };
    anim.onfinish = done;
    anim.oncancel = done;
  });
}
