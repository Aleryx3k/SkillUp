/* =============================================================================
   SkillUp · Практика №10 — макет страниц сайта в Figma
   -----------------------------------------------------------------------------
   Плагин собирает из скриншотов сайта (папка assets) готовый макет:
     00 · Обложка            — титул, состав, легенда, палитра, контраст
     01 · Дизайн-система     — цвета, типографика, кнопки, поля, карточки (векторы)
     02..04 · Страницы       — Desktop 1440, Tablet 768, Mobile 375
     05 · UI-kit             — скриншоты живой страницы /ui-kit
     06 · Иконки             — 45 SVG по категориям
     07 · Логотип и бренд    — 8 версий логотипа + листы
   Запуск: Plugins → Development → Import plugin from manifest… → manifest.json,
   затем «Выбрать папку с ассетами» → figma-mockup/assets → «Собрать макет».
   ========================================================================== */

const TOKENS = {
  light: {
    bg: '#F2F4FB', surface: '#FFFFFF', text: '#14152E', muted: '#5B5E78', line: '#DFE2F0',
    cobalt: '#2F4BFF', cobaltHover: '#2238D6', cobaltActive: '#1B2EAC', cobaltSoft: '#E8ECFF',
    lemon: '#FFE45C', lemonHover: '#F5D63F', lemonActive: '#E8C82E',
    pink: '#D81B7A', pinkSoft: '#FDE7F2',
    danger: '#C2264B', dangerHover: '#A61F40', dangerActive: '#8B1935',
    ok: '#0B5C41', okBg: '#D6F5E8', success: '#047857', successHover: '#05634A',
    slate100: '#E9ECF7', slate300: '#C9CDE2', slate400: '#9497B3', slate600: '#474A66',
    slate700: '#33364F', slate800: '#1F2140', slate950: '#0E1020'
  },
  dark: {
    bg: '#0F1020', surface: '#171932', text: '#F1F2FB', muted: '#A3A7C8', line: '#292A4A',
    cobalt: '#8FA3FF', cobaltHover: '#B9C3FF', cobaltActive: '#D9DFFF', cobaltSoft: '#1D2350',
    lemon: '#FFE45C', lemonHover: '#F5D63F', lemonActive: '#E8C82E',
    pink: '#D81B7A', pinkSoft: '#3A1830',
    danger: '#C2264B', dangerHover: '#A61F40', dangerActive: '#8B1935',
    ok: '#8FE3BE', okBg: '#113D31', success: '#047857', successHover: '#05634A',
    slate100: '#181A31', slate300: '#3A3E64', slate400: '#7F84AB', slate600: '#BCC0DC',
    slate700: '#D2D5EA', slate800: '#E4E6F4', slate950: '#F8F9FF'
  }
};

/* Палитра в порядке страницы /ui-kit: подпись, значение, назначение */
const SWATCHES = [
  { theme: 'light', name: 'Кобальт', token: 'cobalt', hex: '#2F4BFF', use: 'Основной: кнопки, ссылки, активные элементы' },
  { theme: 'light', name: 'Кобальт тёмный', token: 'cobaltHover', hex: '#2238D6', use: 'Hover и active основной кнопки' },
  { theme: 'light', name: 'Кобальт светлый', token: 'cobaltSoft', hex: '#E8ECFF', use: 'Фон меток, hover контурных кнопок' },
  { theme: 'light', name: 'Лимон', token: 'lemon', hex: '#FFE45C', use: 'Акцент «Up» в логотипе, активный пункт меню' },
  { theme: 'light', name: 'Чернила', token: 'text', hex: '#14152E', use: 'Заголовки, тёмный текст на лимоне' },
  { theme: 'light', name: 'Розовый', token: 'pink', hex: '#D81B7A', use: 'Вторичная метка, дизлайк-курсы' },
  { theme: 'light', name: 'Ошибка', token: 'danger', hex: '#C2264B', use: 'Сообщения об ошибках, опасные действия' },
  { theme: 'light', name: 'Успех', token: 'ok', hex: '#0B5C41', use: 'Текст успеха на мятном фоне #D6F5E8' },
  { theme: 'light', name: 'Фон страницы', token: 'bg', hex: '#F2F4FB', use: 'Фон страниц' },
  { theme: 'light', name: 'Линии', token: 'line', hex: '#DFE2F0', use: 'Границы карточек и полей' },
  { theme: 'light', name: 'Приглушённый текст', token: 'muted', hex: '#5B5E78', use: 'Подписи, подсказки' },
  { theme: 'light', name: 'Основной текст', token: 'text', hex: '#14152E', use: 'Текст' },
  { theme: 'light', name: 'Поверхность', token: 'surface', hex: '#FFFFFF', use: 'Карточки, поля, шапка' },
  { theme: 'dark', name: 'Кобальт', token: 'cobalt', hex: '#8FA3FF', use: 'Ссылки и акценты в тёмной теме' },
  { theme: 'dark', name: 'Кобальт светлый', token: 'cobaltHover', hex: '#B9C3FF', use: 'Hover ссылок в тёмной теме' },
  { theme: 'dark', name: 'Кобальт тёмный', token: 'cobaltSoft', hex: '#1D2350', use: 'Фон меток в тёмной теме' },
  { theme: 'dark', name: 'Лимон', token: 'lemon', hex: '#FFE45C', use: 'Акцент, активный пункт меню' },
  { theme: 'dark', name: 'Текст', token: 'text', hex: '#F1F2FB', use: 'Основной текст' },
  { theme: 'dark', name: 'Приглушённый текст', token: 'muted', hex: '#A3A7C8', use: 'Подписи, подсказки' },
  { theme: 'dark', name: 'Линии', token: 'line', hex: '#292A4A', use: 'Границы карточек и полей' },
  { theme: 'dark', name: 'Поверхность', token: 'surface', hex: '#171932', use: 'Карточки, поля, шапка' },
  { theme: 'dark', name: 'Фон страницы', token: 'bg', hex: '#0F1020', use: 'Фон страниц' },
  { theme: 'dark', name: 'Успех', token: 'ok', hex: '#8FE3BE', use: 'Текст успеха на фоне #113D31' }
];

/* Типографика: стили создаются как Figma Text Styles */
const TYPE_SCALE = [
  { style: 'Display / Unbounded 40', font: 'Unbounded', weight: 'Bold', size: 40, line: 115, sample: 'Unbounded 700, 40 px — заголовок первого экрана' },
  { style: 'Heading / Unbounded 28', font: 'Unbounded', weight: 'Bold', size: 28, line: 120, sample: 'Unbounded 700, 28 px — заголовок страницы' },
  { style: 'Subhead / Unbounded 18', font: 'Unbounded', weight: 'Bold', size: 18, line: 130, sample: 'Unbounded 700, 18 px — заголовок раздела' },
  { style: 'Menu / Golos Text 15 SemiBold', font: 'Golos Text', weight: 'SemiBold', size: 15, line: 145, sample: 'Golos Text 600, 15 px — основной текст и пункты меню' },
  { style: 'Body / Golos Text 15', font: 'Golos Text', weight: 'Regular', size: 15, line: 155, sample: 'Golos Text 400, 15 px — текст, интервал 1,55' },
  { style: 'Caption / Golos Text 12', font: 'Golos Text', weight: 'SemiBold', size: 12, line: 140, sample: 'Golos Text 600, 12 px — подписи, метки, мелкий текст' }
];

/* Кнопки: 6 видов × 6 состояний, как в UI-kit сайта */
const BUTTON_STATES = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading'];
const BUTTON_KINDS = [
  { name: 'Основная', cls: 'btn-primary', fill: '#2F4BFF', text: '#FFFFFF',
    hover: '#2238D6', active: '#1B2EAC', disabledFill: '#B9C3FF', disabledText: '#FFFFFF' },
  { name: 'Контурная', cls: 'btn-outline', fill: '#FFFFFF', text: '#2F4BFF', stroke: '#2F4BFF',
    hover: '#E8ECFF', active: '#D9DFFF', disabledFill: '#FFFFFF', disabledText: '#B9C3FF', disabledStroke: '#DFE2F0' },
  { name: 'Лимонная', cls: 'btn-lemon', fill: '#FFE45C', text: '#14152E',
    hover: '#F5D63F', active: '#E8C82E', disabledFill: '#FFF3B8', disabledText: '#9497B3' },
  { name: 'Текстовая', cls: 'btn-ghost', fill: null, text: '#14152E',
    hover: '#E9ECF7', active: '#DFE2F0', disabledFill: null, disabledText: '#9497B3' },
  { name: 'Успех', cls: 'btn-success', fill: '#047857', text: '#FFFFFF',
    hover: '#05634A', active: '#044E3B', disabledFill: '#A7D9C6', disabledText: '#FFFFFF' },
  { name: 'Опасная', cls: 'btn-danger', fill: '#C2264B', text: '#FFFFFF',
    hover: '#A61F40', active: '#8B1935', disabledFill: '#EBB4C2', disabledText: '#FFFFFF' }
];

/* Иконки: категория → файлы (45 шт., 24×24, линия 2 px) */
const ICON_CATALOG = [
  ['Навигация', 'arrow-left arrow-right menu external-link map-pin'],
  ['Действия', 'search plus copy download share-2 send refresh-cw rotate-ccw x check lock qr-code'],
  ['Статусы', 'check-circle-2 alert-triangle shield-check bell clock flame zap star'],
  ['Обучение (отраслевые)', 'book-open graduation-cap clipboard-check clipboard-list list-checks award trophy video play play-circle calendar-days calendar-check bar-chart-3 flask-conical users user-plus'],
  ['Контакты и тема', 'mail phone sun moon']
];

/* Названия экранов по ключу файла: 01-landing-1440.png → landing */
const SCREEN_TITLES = {
  'landing': 'Главная / Landing',
  'login': 'Авторизация / Вход',
  'register': 'Регистрация',
  'cabinet': 'Личный кабинет',
  'lesson-main-screen': 'Основной экран — урок',
  'catalog': 'Каталог / список',
  'course-card': 'Карточка объекта — курс',
  'form-support': 'Форма — контакты и поддержка',
  'error-login': 'Ошибка входа',
  'empty-certificates': 'Пустое состояние — сертификаты',
  'public-catalog': 'Публичный каталог',
  'landing-dark': 'Главная — тёмная тема',
  'cabinet-dark': 'Личный кабинет — тёмная тема'
};

const UIKIT_TITLES = {
  'ui-kit-colors': 'Цвета',
  'ui-kit-type': 'Типографика',
  'ui-kit-buttons': 'Кнопки и состояния',
  'ui-kit-inputs': 'Поля ввода',
  'ui-kit-cards': 'Карточки, метки, прогресс',
  'ui-kit-icons': 'Иконки',
  'ui-kit-full-light': 'UI-kit целиком — светлая тема',
  'ui-kit-full-dark': 'UI-kit целиком — тёмная тема'
};

const BREAKPOINTS = [
  { group: 'desktop', label: 'Desktop', width: 1440, cols: 2, page: '02 · Страницы — Desktop 1440' },
  { group: 'tablet', label: 'Tablet', width: 768, cols: 3, page: '03 · Страницы — Tablet 768' },
  { group: 'mobile', label: 'Mobile', width: 375, cols: 4, page: '04 · Страницы — Mobile 375' }
];

const PAGE_NAMES = {
  cover: '00 · Обложка',
  kit: '01 · Дизайн-система',
  shots: '05 · UI-kit — скриншоты',
  icons: '06 · Иконки',
  logos: '07 · Логотип и бренд'
};

const state = { assets: [], fonts: {}, paintStyles: {}, textStyles: {} };

figma.showUI(__html__, { width: 440, height: 700 });

figma.ui.onmessage = async function (msg) {
  if (!msg || !msg.type) return;
  if (msg.type === 'asset') {
    const a = msg.asset;
    if (a && a.group && a.slug) {
      const exists = state.assets.some(function (x) { return x.group === a.group && x.slug === a.slug; });
      if (!exists) state.assets.push(a);
    }
    figma.ui.postMessage({ type: 'ack' });
    return;
  }
  if (msg.type === 'build') {
    try {
      await buildAll(msg.options || {});
      figma.ui.postMessage({ type: 'done' });
      figma.notify('Макет SkillUp собран');
    } catch (e) {
      const text = (e && e.message) || String(e);
      figma.ui.postMessage({ type: 'error', text: text });
      figma.notify('Ошибка сборки: ' + text, { error: true });
    }
  }
};

function log(text, cls) {
  figma.ui.postMessage({ type: 'log', text: text, cls: cls || '' });
}

/* ------------------------------- шрифты ---------------------------------- */

const FONT_DEFS = {
  display: { family: 'Unbounded', style: 'Bold' },
  headMd: { family: 'Unbounded', style: 'Medium' },
  body: { family: 'Golos Text', style: 'Regular' },
  bodyMd: { family: 'Golos Text', style: 'Medium' },
  bodySb: { family: 'Golos Text', style: 'SemiBold' },
  bodyB: { family: 'Golos Text', style: 'Bold' },
  mono: { family: 'Roboto Mono', style: 'Regular' }
};

const FONT_FALLBACK = {
  display: { family: 'Inter', style: 'Bold' },
  headMd: { family: 'Inter', style: 'Semi Bold' },
  body: { family: 'Inter', style: 'Regular' },
  bodyMd: { family: 'Inter', style: 'Medium' },
  bodySb: { family: 'Inter', style: 'Semi Bold' },
  bodyB: { family: 'Inter', style: 'Bold' },
  mono: { family: 'Roboto Mono', style: 'Regular' }
};

async function loadOne(key, def) {
  try {
    await figma.loadFontAsync(def);
    state.fonts[key] = def;
    return true;
  } catch (e) {
    return false;
  }
}

async function loadFonts() {
  const keys = Object.keys(FONT_DEFS);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const ok = await loadOne(key, FONT_DEFS[key]);
    if (!ok) {
      const okFallback = await loadOne(key, FONT_FALLBACK[key]);
      if (!okFallback) {
        await loadOne(key, { family: 'Inter', style: 'Regular' });
        log('шрифт ' + FONT_DEFS[key].family + ' недоступен — заменён на Inter', 'err');
      }
    }
  }
  void state.fonts.mono;
}

/* ------------------------------ помощники -------------------------------- */

function hexToRgb(hex) {
  const h = String(hex || '#000000').replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16) / 255,
    g: parseInt(h.substring(2, 4), 16) / 255,
    b: parseInt(h.substring(4, 6), 16) / 255
  };
}

function solid(hex, opacity) {
  return { type: 'SOLID', color: hexToRgb(hex), opacity: opacity === undefined ? 1 : opacity };
}

function addText(parent, str, o) {
  const opts = o || {};
  const t = figma.createText();
  parent.appendChild(t);
  t.fontName = opts.font || state.fonts.body || { family: 'Inter', style: 'Regular' };
  t.characters = String(str === undefined || str === null ? '' : str);
  t.fontSize = opts.size || 14;
  t.fills = [solid(opts.color || '#14152E')];
  if (opts.line) t.lineHeight = { unit: 'PERCENT', value: opts.line };
  if (opts.spacing !== undefined) t.letterSpacing = { unit: 'PERCENT', value: opts.spacing };
  if (opts.width) {
    t.textAutoResize = 'NONE';
    t.resize(opts.width, Math.max(t.height, opts.size || 14));
    t.textAutoResize = 'HEIGHT';
    if (opts.align) t.textAlignHorizontal = opts.align;
  } else {
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  t.x = opts.x || 0;
  t.y = opts.y || 0;
  if (opts.name) t.name = opts.name;
  return t;
}

function addFrame(parent, o) {
  const opts = o || {};
  const f = figma.createFrame();
  parent.appendChild(f);
  f.name = opts.name || 'Frame';
  f.resize(opts.w || 100, opts.h || 100);
  f.x = opts.x || 0;
  f.y = opts.y || 0;
  f.fills = opts.fill ? [solid(opts.fill, opts.fillOpacity)] : [];
  f.clipsContent = !!opts.clip;
  if (opts.radius !== undefined) f.cornerRadius = opts.radius;
  if (opts.stroke) {
    f.strokes = [solid(opts.stroke)];
    f.strokeWeight = opts.strokeWeight || 1;
  }
  if (opts.layout) {
    f.layoutMode = opts.layout.dir || 'VERTICAL';
    f.primaryAxisSizingMode = 'AUTO';
    f.counterAxisSizingMode = opts.layout.fixed ? 'FIXED' : 'AUTO';
    f.itemSpacing = opts.layout.gap || 0;
    f.paddingTop = opts.layout.pt || 0;
    f.paddingRight = opts.layout.pr || 0;
    f.paddingBottom = opts.layout.pb || 0;
    f.paddingLeft = opts.layout.pl || 0;
  }
  return f;
}

function addRect(parent, o) {
  const opts = o || {};
  const r = figma.createRectangle();
  parent.appendChild(r);
  r.name = opts.name || 'Rectangle';
  r.resize(opts.w || 10, opts.h || 10);
  r.x = opts.x || 0;
  r.y = opts.y || 0;
  r.fills = opts.fill ? [solid(opts.fill, opts.fillOpacity)] : [];
  if (opts.radius !== undefined) r.cornerRadius = opts.radius;
  if (opts.stroke) {
    r.strokes = [solid(opts.stroke)];
    r.strokeWeight = opts.strokeWeight || 1;
  }
  return r;
}

async function newPage(name) {
  const page = figma.createPage();
  page.name = name;
  await figma.setCurrentPageAsync(page);
  try {
    page.backgrounds = [solid('#F7F8FD')];
  } catch (e) { /* фон страницы не критичен */ }
  return page;
}

/* --------------------------- стили Figma --------------------------------- */

function fontForType(def) {
  if (def.font === 'Unbounded') return state.fonts.display;
  if (def.weight === 'SemiBold') return state.fonts.bodySb;
  if (def.weight === 'Bold') return state.fonts.bodyB;
  if (def.weight === 'Medium') return state.fonts.bodyMd;
  return state.fonts.body;
}

function createPaintStyle(theme, name, hex) {
  const full = 'SkillUp / ' + (theme === 'light' ? 'Светлая' : 'Тёмная') + ' / ' + name;
  const cached = state.paintStyles['name:' + full];
  if (cached) return cached;
  try {
    const s = figma.createPaintStyle();
    s.name = full;
    s.paints = [solid(hex)];
    state.paintStyles['name:' + full] = s;
    return s;
  } catch (e) {
    return null;
  }
}

function createTextStyle(def) {
  const full = 'SkillUp / ' + def.style;
  const cached = state.textStyles['name:' + full];
  if (cached) return cached;
  try {
    const s = figma.createTextStyle();
    s.name = full;
    s.fontName = fontForType(def);
    s.fontSize = def.size;
    s.lineHeight = { unit: 'PERCENT', value: def.line };
    state.textStyles['name:' + full] = s;
    return s;
  } catch (e) {
    log('стиль текста «' + def.style + '» не создан', 'err');
    return null;
  }
}

/* Существующие стили SkillUp — чтобы повторная сборка не плодила дубли */
async function loadExistingStyles() {
  try {
    const paints = figma.getLocalPaintStylesAsync
      ? await figma.getLocalPaintStylesAsync()
      : figma.getLocalPaintStyles();
    for (let i = 0; i < paints.length; i++) {
      const s = paints[i];
      if (s.name.indexOf('SkillUp / ') === 0) state.paintStyles['name:' + s.name] = s;
    }
  } catch (e) { /* стили не прочитались — создадим новые */ }
  try {
    const texts = figma.getLocalTextStylesAsync
      ? await figma.getLocalTextStylesAsync()
      : figma.getLocalTextStyles();
    for (let i = 0; i < texts.length; i++) {
      const s = texts[i];
      if (s.name.indexOf('SkillUp / ') === 0) state.textStyles['name:' + s.name] = s;
    }
  } catch (e) { /* стили не прочитались — создадим новые */ }
}

/* ------------------------- изображения и метрики ------------------------- */

function assetImage(asset) {
  return figma.createImage(figma.base64Decode(asset.data));
}

function scaledSize(asset, width) {
  if (!asset.w || !asset.h) return { w: width, h: Math.round(width * 1.4) };
  return { w: width, h: Math.max(1, Math.round(asset.h * (width / asset.w))) };
}

function screenMeta(asset) {
  const m = /^(\d{2}[a-z]?)-(.+)$/.exec(asset.slug);
  const num = m ? m[1] : '';
  const key = m ? m[2] : asset.slug;
  const title = SCREEN_TITLES[key] || key.replace(/-/g, ' ');
  return { num: num, key: key, title: title };
}

/* ------------------------------ заголовки -------------------------------- */

function pageHeading(parent, title, subtitle) {
  addText(parent, title, { font: state.fonts.display, size: 40, color: '#14152E', x: 80, y: 64 });
  addText(parent, subtitle, { font: state.fonts.body, size: 16, color: '#5B5E78', x: 80, y: 136, width: 1200 });
  return 200;
}

function kitSection(parent, y, title, subtitle) {
  addText(parent, title, { font: state.fonts.display, size: 22, color: '#14152E', x: 80, y: y });
  if (subtitle) {
    addText(parent, subtitle, { font: state.fonts.body, size: 14, color: '#5B5E78', x: 80, y: y + 36, width: 1200 });
  }
  return y + (subtitle ? 88 : 60);
}

function chip(parent, x, y, label) {
  const r = addRect(parent, { name: 'Чип / ' + label, x: x, y: y, w: 10, h: 32, radius: 999, fill: '#E8ECFF' });
  const t = addText(parent, label, { font: state.fonts.bodySb, size: 13, color: '#2F4BFF', x: x + 14, y: y + 8 });
  r.resize(Math.round(t.width + 28), 32);
  return r.width;
}

/* ============================== 00 · ОБЛОЖКА ============================== */

async function buildCover() {
  const page = await newPage(PAGE_NAMES.cover);
  const light = TOKENS.light;

  const hero = addFrame(page, {
    name: 'Обложка / титул', x: 80, y: 80, w: 1440, h: 380,
    fill: light.surface, radius: 24, stroke: light.line
  });
  addText(hero, 'SkillUp', { font: state.fonts.display, size: 72, color: light.text, x: 48, y: 36 });
  addRect(hero, { name: 'Акцент', x: 52, y: 136, w: 200, h: 8, radius: 4, fill: light.lemon });
  addText(hero, 'Макет страниц сайта', { font: state.fonts.display, size: 28, color: light.text, x: 48, y: 168 });
  addText(hero, 'Практика №10 · дизайн страниц и дизайн-элементов · платформа онлайн-обучения SkillUp',
    { font: state.fonts.body, size: 16, color: light.muted, x: 48, y: 216 });

  let cx = 48;
  const chips = ['Desktop 1440', 'Tablet 768', 'Mobile 375', 'Светлая тема', 'Тёмная тема'];
  for (let i = 0; i < chips.length; i++) {
    cx += chip(hero, cx, 266, chips[i]) + 10;
  }

  const screens = state.assets.filter(function (a) {
    return a.group === 'desktop' || a.group === 'tablet' || a.group === 'mobile';
  });
  function count(group) {
    return screens.filter(function (a) { return a.group === group; }).length;
  }
  const kitShots = state.assets.filter(function (a) { return a.group === 'uikit'; });
  const icons = state.assets.filter(function (a) { return a.group === 'icons'; });
  const logos = state.assets.filter(function (a) { return a.group === 'logos'; });

  let y = kitSection(page, 520, 'Состав макета', 'Всё, что собирает плагин из папки assets');
  const rows = [
    ['00 · Обложка', 'титул, состав, палитра, контраст', '—'],
    ['01 · Дизайн-система', 'цвета, типографика, кнопки, поля, карточки (редактируемые слои)', '5 блоков'],
    ['02 · Страницы — Desktop 1440', 'экраны сайта на десктопе', count('desktop') + ' экранов'],
    ['03 · Страницы — Tablet 768', 'экраны сайта на планшете', count('tablet') + ' экранов'],
    ['04 · Страницы — Mobile 375', 'экраны сайта на телефоне', count('mobile') + ' экранов'],
    ['05 · UI-kit — скриншоты', 'живая страница /ui-kit сайта', kitShots.length + ' файлов'],
    ['06 · Иконки', '45 SVG, 24×24, линия 2 px', icons.length + ' иконок'],
    ['07 · Логотип и бренд', '8 версий логотипа + листы', logos.length + ' версий']
  ];

  for (let i = 0; i < rows.length; i++) {
    const rowY = y + i * 34;
    addText(page, rows[i][0], { font: state.fonts.bodySb, size: 15, color: light.text, x: 80, y: rowY });
    addText(page, rows[i][1], { font: state.fonts.body, size: 14, color: light.muted, x: 520, y: rowY });
    addText(page, rows[i][2], { font: state.fonts.bodySb, size: 14, color: light.cobalt, x: 1520, y: rowY });
  }
  y = y + rows.length * 34 + 48;

  /* палитра */
  y = kitSection(page, y, 'Палитра', 'Значения из классов сайта: кобальт, лимон, чернила и нейтральная шкала');
  const palette = SWATCHES.filter(function (s) { return s.theme === 'light'; });
  for (let i = 0; i < palette.length; i++) {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const x = 80 + col * 208;
    const sy = y + row * 132;
    addRect(page, {
      name: 'Цвет / ' + palette[i].name, x: x, y: sy, w: 188, h: 72,
      radius: 12, fill: palette[i].hex, stroke: light.line
    });
    addText(page, palette[i].name, { font: state.fonts.bodySb, size: 13, color: light.text, x: x, y: sy + 82 });
    addText(page, palette[i].hex, { font: state.fonts.mono, size: 12, color: light.muted, x: x, y: sy + 102 });
  }
  y = y + Math.ceil(palette.length / 7) * 132 + 32;

  /* контраст */
  y = kitSection(page, y, 'Контраст WCAG', 'Пары цветов из contrast.json — все не ниже 4,5:1 (AA)');
  const pairs = [
    ['Белый текст на кобальте', '#FFFFFF на #2F4BFF', '5.88:1'],
    ['Основной текст на белом', '#14152E на #FFFFFF', '17.85:1'],
    ['Приглушённый текст на фоне', '#5B5E78 на #F2F4FB', '5.76:1'],
    ['Чернила на лимоне', '#14152E на #FFE45C', '14.03:1'],
    ['Ошибка на белом', '#C2264B на #FFFFFF', '5.72:1'],
    ['Успех на мятном', '#0B5C41 на #D6F5E8', '6.90:1']
  ];
  for (let i = 0; i < pairs.length; i++) {
    const rowY = y + i * 30;
    addText(page, pairs[i][0], { font: state.fonts.body, size: 14, color: light.text, x: 80, y: rowY });
    addText(page, pairs[i][1], { font: state.fonts.mono, size: 12, color: light.muted, x: 520, y: rowY + 1 });
    addText(page, pairs[i][2], { font: state.fonts.bodySb, size: 14, color: light.ok, x: 840, y: rowY });
  }
  y = y + pairs.length * 30 + 48;

  /* примечания */
  const note = addFrame(page, {
    name: 'Примечания', x: 80, y: y, w: 1440, h: 200,
    fill: light.surface, radius: 16, stroke: light.line
  });
  addText(note, 'Что важно знать', { font: state.fonts.display, size: 18, color: light.text, x: 32, y: 24 });
  const notes = [
    'Скриншоты сняты с работающего сайта SkillUp на демо-данных (student@skillup.ru, teacher@skillup.ru).',
    'Дизайн не перерисовывался: экраны зафиксированы как есть, ширина кадра совпадает с шириной скриншота.',
    'Дизайн-система на странице 01 — редактируемые слои: цвета, текст, кнопки, поля, карточки, стили Figma.',
    'Шрифты Unbounded (заголовки) и Golos Text (текст) подключены в Figma; если их нет, плагин подставит Inter.',
    'Сетка кратна 4 px (Tailwind), поэтому 8 pt соблюдается не строго.'
  ];
  for (let i = 0; i < notes.length; i++) {
    addText(note, '· ' + notes[i], { font: state.fonts.body, size: 13, color: light.muted, x: 32, y: 64 + i * 24, width: 1360 });
  }

  figma.viewport.scrollAndZoomIntoView([hero]);
  log('00 · Обложка — готово');
  return page;
}

/* ========================= 01 · ДИЗАЙН-СИСТЕМА =========================== */

function kitColors(parent, y, theme) {
  const t = TOKENS[theme];
  const list = SWATCHES.filter(function (s) { return s.theme === theme; });
  const cols = 4;
  const cw = 340;
  const pitch = 176;
  for (let i = 0; i < list.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 80 + col * (cw + 20);
    const sy = y + row * pitch;
    const sw = addRect(parent, {
      name: 'Цвет / ' + list[i].name, x: x, y: sy, w: cw, h: 72,
      radius: 12, fill: list[i].hex, stroke: t.line
    });
    const style = createPaintStyle(theme, list[i].name + ' · ' + list[i].hex, list[i].hex);
    if (style) {
      try { sw.fillStyleId = style.id; } catch (e) { /* стиль не привязался */ }
    }
    addText(parent, list[i].name, { font: state.fonts.bodySb, size: 14, color: t.text, x: x, y: sy + 82 });
    addText(parent, list[i].hex + ' · ' + list[i].token, { font: state.fonts.mono, size: 12, color: t.muted, x: x, y: sy + 102 });
    addText(parent, list[i].use, { font: state.fonts.body, size: 11, color: t.muted, x: x, y: sy + 122, width: cw, line: 135 });
  }
  return y + Math.ceil(list.length / cols) * pitch + 24;
}

function kitType(parent, y) {
  const t = TOKENS.light;
  for (let i = 0; i < TYPE_SCALE.length; i++) {
    const def = TYPE_SCALE[i];
    addText(parent, def.style + ' · ' + def.size + ' px', { font: state.fonts.mono, size: 11, color: t.muted, x: 80, y: y });
    const sample = addText(parent, def.sample, {
      font: fontForType(def), size: def.size, color: t.text,
      x: 80, y: y + 20, width: 1400, line: def.line
    });
    const style = createTextStyle(def);
    if (style) {
      try { sample.textStyleId = style.id; } catch (e) { /* стиль не привязался */ }
    }
    y = y + 20 + Math.max(sample.height, def.size * 1.3) + 32;
  }
  return y + 16;
}

function buttonComponent(parent, kind, stateName, x, y) {
  const w = 132;
  const h = 40;
  const comp = figma.createComponent();
  parent.appendChild(comp);
  comp.name = 'Кнопка / ' + kind.name + ' / ' + stateName;
  comp.resize(w, h);
  comp.x = x;
  comp.y = y;
  comp.cornerRadius = 999;
  comp.clipsContent = false;

  let fill = kind.fill;
  let textColor = kind.text;
  let stroke = kind.stroke || null;
  if (stateName === 'Hover') fill = kind.hover;
  if (stateName === 'Active') fill = kind.active;
  if (stateName === 'Disabled') {
    fill = kind.disabledFill;
    textColor = kind.disabledText;
    stroke = kind.disabledStroke || null;
  }
  comp.fills = fill ? [solid(fill)] : [];

  if (stateName === 'Focus') {
    addRect(comp, {
      name: 'Фокус-кольцо', x: -5, y: -5, w: w + 10, h: h + 10,
      radius: 999, stroke: '#2F4BFF', strokeWeight: 2
    });
    comp.strokes = [solid('#2F4BFF')];
    comp.strokeWeight = 2;
  } else if (stroke) {
    comp.strokes = [solid(stroke)];
    comp.strokeWeight = 1.5;
  }

  const label = stateName === 'Loading' ? 'Отправляем…' : 'Кнопка';
  const txt = addText(comp, label, { font: state.fonts.bodySb, size: 13, color: textColor, x: 0, y: 0 });
  txt.textAutoResize = 'NONE';
  txt.resize(w, h);
  txt.textAlignHorizontal = 'CENTER';
  txt.textAlignVertical = 'CENTER';
  txt.x = 0;
  txt.y = 0;
}

function kitButtons(parent, y) {
  const t = TOKENS.light;
  const cellW = 172;
  const cellH = 72;
  const startX = 80 + 172;
  for (let s = 0; s < BUTTON_STATES.length; s++) {
    addText(parent, BUTTON_STATES[s], { font: state.fonts.bodySb, size: 12, color: t.muted, x: startX + s * cellW, y: y });
  }
  y += 36;
  for (let k = 0; k < BUTTON_KINDS.length; k++) {
    const kind = BUTTON_KINDS[k];
    addText(parent, kind.name, { font: state.fonts.bodySb, size: 13, color: t.text, x: 80, y: y + 10 });
    addText(parent, kind.cls, { font: state.fonts.mono, size: 11, color: t.muted, x: 80, y: y + 28 });
    for (let s = 0; s < BUTTON_STATES.length; s++) {
      buttonComponent(parent, kind, BUTTON_STATES[s], startX + s * cellW, y + 4);
    }
    y += cellH;
  }
  return y + 24;
}

function badge(parent, x, y, label, bg, fg) {
  const r = addRect(parent, { name: 'Метка / ' + label, x: x, y: y, w: 10, h: 24, radius: 999, fill: bg });
  const txt = addText(parent, label, { font: state.fonts.bodySb, size: 11, color: fg, x: x + 10, y: y + 6 });
  r.resize(Math.round(txt.width + 20), 24);
  return r.width;
}

function kitInputs(parent, y) {
  const t = TOKENS.light;
  const states = [
    { name: 'Default', fill: t.surface, stroke: t.line, value: 'Email', color: t.muted, weight: 1 },
    { name: 'Focus', fill: t.surface, stroke: t.cobalt, value: 'student@skillup.ru', color: t.text, weight: 2 },
    { name: 'Disabled', fill: t.slate100, stroke: t.line, value: 'Недоступно', color: t.slate400, weight: 1 },
    { name: 'Error', fill: t.surface, stroke: t.danger, value: 'student@skillup', color: t.text, weight: 2, hint: 'Неверный email или пароль' },
    { name: 'Success', fill: t.okBg, stroke: t.okBg, value: 'Профиль обновлён', color: t.ok, weight: 1 }
  ];
  const cw = 340;
  const pitch = 176;
  for (let i = 0; i < states.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 80 + col * (cw + 20);
    const sy = y + row * pitch;
    const st = states[i];
    addText(parent, st.name, { font: state.fonts.bodySb, size: 12, color: t.muted, x: x, y: sy });
    addFrame(parent, {
      name: 'Поле / ' + st.name, x: x, y: sy + 22, w: cw, h: 48,
      fill: st.fill, radius: 8, stroke: st.stroke, strokeWeight: st.weight
    });
    addText(parent, st.value, { font: state.fonts.body, size: 14, color: st.color, x: x + 14, y: sy + 38 });
    if (st.hint) {
      addText(parent, st.hint, { font: state.fonts.body, size: 12, color: t.danger, x: x, y: sy + 78 });
    }
  }
  return y + Math.ceil(states.length / 3) * pitch + 8;
}

function progressBar(parent, x, y, w, value, color, track) {
  addRect(parent, { name: 'Дорожка', x: x, y: y, w: w, h: 8, radius: 999, fill: track });
  addRect(parent, { name: 'Прогресс ' + value + '%', x: x, y: y, w: Math.round(w * value / 100), h: 8, radius: 999, fill: color });
}

function kitCards(parent, y) {
  const t = TOKENS.light;
  const cw = 340;
  const ch = 200;

  const course = addFrame(parent, { name: 'Карточка курса', x: 80, y: y, w: cw, h: ch, fill: t.surface, radius: 16, stroke: t.line });
  addRect(course, { name: 'Иконка курса', x: 24, y: 24, w: 40, h: 40, radius: 12, fill: t.cobaltSoft });
  addText(course, 'Карточка курса', { font: state.fonts.bodySb, size: 16, color: t.text, x: 24, y: 80 });
  addText(course, 'Описание в две-три строки.', { font: state.fonts.body, size: 13, color: t.muted, x: 24, y: 106, width: 292 });
  let bx = 24;
  bx += badge(course, bx, 152, 'Метка', t.cobaltSoft, t.cobalt) + 8;
  bx += badge(course, bx, 152, 'Розовый', t.pinkSoft, t.pink) + 8;
  badge(course, bx, 152, 'Подлинный', t.okBg, t.ok);

  const stat = addFrame(parent, { name: 'Плашка статистики', x: 80 + cw + 20, y: y, w: cw, h: ch, fill: t.surface, radius: 16, stroke: t.line });
  addRect(stat, { name: 'Иконка', x: 24, y: 24, w: 40, h: 40, radius: 12, fill: t.cobaltSoft });
  addText(stat, 'Плашка статистики', { font: state.fonts.body, size: 13, color: t.muted, x: 24, y: 84 });
  addText(stat, '85%', { font: state.fonts.display, size: 32, color: t.text, x: 24, y: 108 });

  const prog = addFrame(parent, { name: 'Прогресс и скелетон', x: 80 + (cw + 20) * 2, y: y, w: cw, h: ch, fill: t.surface, radius: 16, stroke: t.line });
  addText(prog, 'Прогресс 67%', { font: state.fonts.bodySb, size: 12, color: t.muted, x: 24, y: 24 });
  progressBar(prog, 24, 48, 292, 67, t.cobalt, t.slate100);
  addText(prog, 'Прогресс (розовый) 40%', { font: state.fonts.bodySb, size: 12, color: t.muted, x: 24, y: 72 });
  progressBar(prog, 24, 96, 292, 40, t.pink, t.slate100);
  addText(prog, 'Skeleton', { font: state.fonts.bodySb, size: 12, color: t.muted, x: 24, y: 124 });
  addRect(prog, { name: 'Скелетон', x: 24, y: 148, w: 292, h: 12, radius: 6, fill: t.slate100 });

  return y + ch + 24;
}

async function buildKit() {
  const page = await newPage(PAGE_NAMES.kit);
  let y = pageHeading(page, 'Дизайн-система SkillUp',
    'Токены из классов сайта: сетка 8 pt, Unbounded и Golos Text, светлая и тёмная темы. Все элементы — редактируемые слои и компоненты.');
  y = kitSection(page, y, 'Цвета — светлая тема', 'Значения из frontend/tailwind.config.js и frontend/src/index.css');
  y = kitColors(page, y, 'light');
  y = kitSection(page, y, 'Цвета — тёмная тема', 'Те же токены в тёмной теме: фон #0F1020, поверхность #171932');
  y = kitColors(page, y, 'dark');
  y = kitSection(page, y, 'Типографика', 'Стили сохранены как Figma Text Styles в разделе SkillUp');
  y = kitType(page, y);
  y = kitSection(page, y, 'Кнопки и состояния', 'Каждая кнопка — компонент (Assets → SkillUp), 6 видов × 6 состояний');
  y = kitButtons(page, y);
  y = kitSection(page, y, 'Поля ввода', 'Default, Focus, Disabled, Error, Success');
  y = kitInputs(page, y);
  y = kitSection(page, y, 'Карточки, метки, прогресс', 'Карточка курса, плашка статистики, прогресс и скелетон');
  y = kitCards(page, y);
  log('01 · Дизайн-система — готово');
  return page;
}

/* ====================== 02..04 · СТРАНИЦЫ СО СКРИНШОТАМИ ================== */

function screenshotFrame(asset, width) {
  const size = scaledSize(asset, width);
  const meta = screenMeta(asset);
  const frame = figma.createFrame();
  frame.name = (meta.num ? meta.num + ' · ' : '') + meta.title + ' — ' + width;
  frame.resize(size.w, size.h);
  frame.fills = [solid('#FFFFFF')];
  frame.clipsContent = true;
  frame.x = 0;
  frame.y = 0;

  const img = assetImage(asset);
  const rect = figma.createRectangle();
  frame.appendChild(rect);
  rect.name = 'Скриншот с сайта · ' + asset.name;
  rect.resize(size.w, size.h);
  rect.x = 0;
  rect.y = 0;
  rect.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'FILL' }];
  return frame;
}

async function buildScreensPage(bp, assets) {
  const page = await newPage(bp.page);
  pageHeading(page, bp.label + ' ' + bp.width,
    assets.length + ' экранов · ширина кадра ' + bp.width + ' px · скриншоты сняты с сайта на демо-данных');

  const top = 224;
  const gapX = 120;
  const gapY = 140;
  const labelH = 40;
  const colX = [];
  for (let c = 0; c < bp.cols; c++) colX.push(80 + c * (bp.width + gapX));
  const colY = colX.map(function () { return top; });

  for (let i = 0; i < assets.length; i++) {
    const c = i % bp.cols;
    const meta = screenMeta(assets[i]);
    const x = colX[c];
    const y = colY[c];
    addText(page, (meta.num ? meta.num + ' · ' : '') + meta.title,
      { font: state.fonts.bodySb, size: 15, color: '#14152E', x: x, y: y });
    addText(page, bp.label + ' ' + bp.width + ' px',
      { font: state.fonts.mono, size: 11, color: '#5B5E78', x: x, y: y + 22 });
    const frame = screenshotFrame(assets[i], bp.width);
    frame.x = x;
    frame.y = y + labelH;
    colY[c] = y + labelH + frame.height + gapY;
  }
  log(bp.page + ' — ' + assets.length + ' экранов');
  return page;
}

/* ========================== 05 · UI-KIT (СКРИНШОТЫ) ====================== */

function imageCard(asset, width, name) {
  const size = scaledSize(asset, width);
  const frame = figma.createFrame();
  frame.name = name;
  frame.resize(size.w, size.h);
  frame.fills = [solid('#FFFFFF')];
  frame.clipsContent = true;
  frame.x = 0;
  frame.y = 0;
  const img = assetImage(asset);
  const rect = figma.createRectangle();
  frame.appendChild(rect);
  rect.name = 'Изображение · ' + asset.name;
  rect.resize(size.w, size.h);
  rect.x = 0;
  rect.y = 0;
  rect.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'FILL' }];
  return frame;
}

async function buildShotsPage() {
  const shots = state.assets.filter(function (a) { return a.group === 'uikit'; });
  const page = await newPage(PAGE_NAMES.shots);
  pageHeading(page, 'UI-kit — скриншоты живой страницы',
    shots.length + ' файлов · страница /ui-kit сайта: цвета, типографика, кнопки, поля, карточки, иконки; светлая и тёмная темы');
  if (!shots.length) {
    log('05 · UI-kit — скриншотов нет', 'err');
    return page;
  }

  const width = 900;
  const gapX = 120;
  const gapY = 120;
  const top = 224;
  const colX = [80, 80 + width + gapX];
  const colY = [top, top];

  for (let i = 0; i < shots.length; i++) {
    const c = i % 2;
    const title = UIKIT_TITLES[shots[i].slug] || shots[i].slug;
    addText(page, title, { font: state.fonts.bodySb, size: 15, color: '#14152E', x: colX[c], y: colY[c] });
    addText(page, shots[i].name, { font: state.fonts.mono, size: 11, color: '#5B5E78', x: colX[c], y: colY[c] + 22 });
    const frame = imageCard(shots[i], width, title + ' — 900');
    frame.x = colX[c];
    frame.y = colY[c] + 40;
    colY[c] = colY[c] + 40 + frame.height + gapY;
  }
  log('05 · UI-kit — ' + shots.length + ' файлов');
  return page;
}

/* ============================== 06 · ИКОНКИ ============================== */

async function buildIconsPage() {
  const icons = state.assets.filter(function (a) { return a.group === 'icons'; });
  const page = await newPage(PAGE_NAMES.icons);
  pageHeading(page, 'Иконки',
    icons.length + ' SVG · сетка 24×24 · линия 2 px · скругление round · Lucide, цвет #14152E');

  const bySlug = {};
  icons.forEach(function (a) { bySlug[a.slug] = a; });
  const used = {};

  const cell = 128;
  const cardW = 112;
  const cardH = 112;
  const perRow = 10;
  let y = 224;

  for (let c = 0; c < ICON_CATALOG.length; c++) {
    const cat = ICON_CATALOG[c][0];
    const names = ICON_CATALOG[c][1].split(' ');
    const available = names.filter(function (n) { return !!bySlug[n]; });
    if (!available.length) continue;

    addText(page, cat + ' · ' + available.length, { font: state.fonts.display, size: 16, color: '#14152E', x: 80, y: y });
    y += 40;

    for (let i = 0; i < available.length; i++) {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const x = 80 + col * cell;
      const cy = y + row * (cardH + 16);
      const card = addFrame(page, {
        name: 'Иконка / ' + available[i], x: x, y: cy, w: cardW, h: cardH,
        fill: '#FFFFFF', radius: 12, stroke: '#DFE2F0'
      });
      try {
        const node = figma.createNodeFromSvg(bySlug[available[i]].svg);
        card.appendChild(node);
        node.x = Math.round((cardW - node.width) / 2);
        node.y = 30;
      } catch (e) {
        log('иконка ' + available[i] + ' не разобрана', 'err');
      }
      addText(card, available[i], {
        font: state.fonts.mono, size: 10, color: '#5B5E78',
        x: 6, y: cardH - 34, width: cardW - 12, align: 'CENTER'
      });
      used[available[i]] = true;
    }
    y += Math.ceil(available.length / perRow) * (cardH + 16) + 48;
  }

  const rest = Object.keys(bySlug).filter(function (n) { return !used[n]; });
  if (rest.length) {
    addText(page, 'Прочие · ' + rest.length, { font: state.fonts.display, size: 16, color: '#14152E', x: 80, y: y });
    y += 40;
    for (let i = 0; i < rest.length; i++) {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const x = 80 + col * cell;
      const cy = y + row * (cardH + 16);
      const card = addFrame(page, {
        name: 'Иконка / ' + rest[i], x: x, y: cy, w: cardW, h: cardH,
        fill: '#FFFFFF', radius: 12, stroke: '#DFE2F0'
      });
      try {
        const node = figma.createNodeFromSvg(bySlug[rest[i]].svg);
        card.appendChild(node);
        node.x = Math.round((cardW - node.width) / 2);
        node.y = 30;
      } catch (e) { /* иконка без SVG */ }
      addText(card, rest[i], {
        font: state.fonts.mono, size: 10, color: '#5B5E78',
        x: 6, y: cardH - 34, width: cardW - 12, align: 'CENTER'
      });
    }
  }
  log('06 · Иконки — ' + icons.length + ' шт.');
  return page;
}

/* ========================== 07 · ЛОГОТИП И БРЕНД ========================== */

async function buildLogosPage() {
  const logos = state.assets.filter(function (a) { return a.group === 'logos'; });
  const sheets = state.assets.filter(function (a) { return a.group === 'sheets'; });
  const page = await newPage(PAGE_NAMES.logos);
  pageHeading(page, 'Логотип и бренд',
    logos.length + ' векторных версий · текст в SVG зависит от шрифта Unbounded — при необходимости выделить и Flatten');

  const cardW = 520;
  const cardH = 200;
  for (let i = 0; i < logos.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 80 + col * (cardW + 40);
    const y = 224 + row * (cardH + 64);
    const onDark = /on-dark|mono-white/i.test(logos[i].slug);
    const card = addFrame(page, {
      name: 'Логотип / ' + logos[i].slug, x: x, y: y, w: cardW, h: cardH,
      fill: onDark ? '#14152E' : '#FFFFFF', radius: 16, stroke: '#DFE2F0'
    });
    try {
      const node = figma.createNodeFromSvg(logos[i].svg);
      card.appendChild(node);
      const k = Math.min(1, 420 / Math.max(node.width, 1), 120 / Math.max(node.height, 1));
      if (k < 1) node.rescale(k);
      node.x = Math.round((cardW - node.width) / 2);
      node.y = Math.round((cardH - node.height) / 2);
    } catch (e) {
      log('логотип ' + logos[i].slug + ' не разобран', 'err');
    }
    addText(page, logos[i].slug, { font: state.fonts.mono, size: 11, color: '#5B5E78', x: x, y: y + cardH + 10 });
  }

  let y = 224 + Math.ceil(logos.length / 2) * (cardH + 64) + 40;
  if (sheets.length) {
    addText(page, 'Листы', { font: state.fonts.display, size: 16, color: '#14152E', x: 80, y: y });
    y += 40;
    for (let i = 0; i < sheets.length; i++) {
      const frame = imageCard(sheets[i], 1200, 'Лист / ' + sheets[i].slug);
      frame.x = 80;
      frame.y = y;
      addText(page, sheets[i].name, { font: state.fonts.mono, size: 11, color: '#5B5E78', x: 80, y: y + frame.height + 8 });
      y += frame.height + 48;
    }
  }
  log('07 · Логотип — ' + logos.length + ' версий');
  return page;
}

/* ============================ СБОРКА ЦЕЛИКОМ ============================= */

async function cleanupPrevious() {
  await figma.loadAllPagesAsync();
  const ours = figma.root.children.filter(function (p) { return /^[01]\d · /.test(p.name); });
  for (let i = 0; i < ours.length; i++) {
    if (figma.root.children.length <= 1) break;
    try {
      ours[i].remove();
    } catch (e) {
      log('страницу «' + ours[i].name + '» удалить не удалось', 'err');
    }
  }
  log('прежние страницы плагина удалены: ' + ours.length);
}

async function step(name, fn) {
  try {
    await fn();
  } catch (e) {
    log(name + ': ' + ((e && e.message) || e), 'err');
  }
}

async function buildAll(options) {
  await loadFonts();
  await loadExistingStyles();
  if (options.clean) await cleanupPrevious();
  if (!state.assets.length) {
    log('файлы не переданы — будут созданы только пустые разделы', 'err');
  }

  if (options.cover) await step('Обложка', buildCover);
  if (options.kit) await step('Дизайн-система', buildKit);
  if (options.editable) await step('Редактируемые экраны и компоненты', buildEditableAll);

  if (options.pages) {
    for (let i = 0; i < BREAKPOINTS.length; i++) {
      const bp = BREAKPOINTS[i];
      const list = state.assets.filter(function (a) { return a.group === bp.group; });
      list.sort(function (a, b) {
        return String(a.slug).localeCompare(String(b.slug), 'ru', { numeric: true });
      });
      await step(bp.page, function () { return buildScreensPage(bp, list); });
    }
  }

  if (options.shots) await step('UI-kit', buildShotsPage);
  if (options.icons) await step('Иконки', buildIconsPage);
  if (options.logos) await step('Логотип', buildLogosPage);

  await figma.loadAllPagesAsync();
  const cover = figma.root.children.filter(function (p) { return p.name === PAGE_NAMES.cover; })[0];
  const target = cover || figma.root.children[0];
  if (target) {
    try { await figma.setCurrentPageAsync(target); } catch (e) { /* остаёмся на текущей */ }
  }
  log('Готово. Страниц в файле: ' + figma.root.children.length, 'ok');
}

/* =============================================================================
   РЕДАКТИРУЕМЫЙ МАКЕТ: библиотека компонентов + страницы из auto-layout
   -----------------------------------------------------------------------------
   Каждый экран собирается из слоёв: фреймы с auto-layout, текстовые слои,
   прямоугольники и инстансы компонентов. Ничего не «в картинке» — всё
   редактируется, компоненты правятся в одном месте и меняются на всех экранах.
   ========================================================================== */

/* Фрейм с auto-layout. dir: 'VERTICAL' | 'HORIZONTAL'.
   o.h — фиксированная высота, o.w — фиксированная ширина, o.fill — растянуть
   по ширине родителя, o.grow — занять свободное место в ряду. */
function auto(name, dir, o) {
  const opts = o || {};
  const parent = opts.parent || figma.currentPage;
  const f = figma.createFrame();
  parent.appendChild(f);
  f.name = name;
  f.resize(Math.max(1, opts.w || 240), Math.max(1, opts.h || 40));
  f.layoutMode = dir;
  if (dir === 'VERTICAL') {
    f.primaryAxisSizingMode = opts.h ? 'FIXED' : 'AUTO';
    f.counterAxisSizingMode = opts.w ? 'FIXED' : 'AUTO';
  } else {
    f.primaryAxisSizingMode = opts.w ? 'FIXED' : 'AUTO';
    f.counterAxisSizingMode = opts.h ? 'FIXED' : 'AUTO';
  }
  f.itemSpacing = opts.gap || 0;
  f.paddingTop = opts.pt || 0;
  f.paddingRight = opts.pr || 0;
  f.paddingBottom = opts.pb || 0;
  f.paddingLeft = opts.pl || 0;
  if (opts.align) { try { f.counterAxisAlignItems = opts.align; } catch (e) { /* нет вложений */ } }
  if (opts.justify) { try { f.primaryAxisAlignItems = opts.justify; } catch (e) { /* нет вложений */ } }
  f.fills = opts.bg ? [solid(opts.bg, opts.bgOpacity)] : [];
  f.clipsContent = !!opts.clip;
  if (opts.radius !== undefined) f.cornerRadius = opts.radius;
  if (opts.stroke) {
    f.strokes = [solid(opts.stroke)];
    f.strokeWeight = opts.strokeWeight || 1;
  }
  if (opts.fill && parent.type !== 'PAGE') {
    try {
      const pDir = parent.layoutMode || 'NONE';
      if (pDir === 'VERTICAL') {
        f.counterAxisSizingMode = 'FIXED';
      } else if (pDir === 'HORIZONTAL') {
        f.primaryAxisSizingMode = 'FIXED';
      }
    } catch (e) { /* останется как есть */ }
    try { f.layoutAlign = 'STRETCH'; } catch (e) { /* останется фиксированным */ }
  }
  if (opts.stretchH) {
    try { f.layoutAlign = 'STRETCH'; } catch (e) { /* останется фиксированным */ }
  }
  if (opts.grow) {
    try {
      const pDir = (parent.layoutMode && parent.layoutMode !== 'NONE') ? parent.layoutMode : 'VERTICAL';
      if (pDir === 'HORIZONTAL') {
        if (dir === 'VERTICAL') f.counterAxisSizingMode = 'FIXED';
        else f.primaryAxisSizingMode = 'FIXED';
      } else {
        if (dir === 'VERTICAL') f.primaryAxisSizingMode = 'FIXED';
        else f.counterAxisSizingMode = 'FIXED';
      }
      f.layoutGrow = 1;
    } catch (e) { /* останется фиксированным */ }
  }
  return f;
}

/* Текст внутри auto-layout: растянуть по ширине и переносить строки */
function label(parent, str, o) {
  const opts = o || {};
  const t = addText(parent, str, opts);
  if (opts.fill) {
    try {
      t.textAutoResize = 'HEIGHT';
      t.layoutAlign = 'STRETCH';
    } catch (e) { /* останется по содержимому */ }
  }
  if (opts.grow) {
    try { t.layoutGrow = 1; } catch (e) { /* останется по содержимому */ }
  }
  return t;
}

/* Инстанс компонента с подменой текста в слое «Label» */
function inst(parent, comp, name, textValue) {
  const node = comp.createInstance();
  parent.appendChild(node);
  node.name = name || comp.name;
  if (textValue !== undefined && textValue !== null) {
    const t = node.findOne(function (n) { return n.type === 'TEXT' && n.name === 'Label'; });
    if (t) {
      try { t.characters = String(textValue); } catch (e) { log('текст инстанса: ' + e.message, 'err'); }
    }
  }
  return node;
}

/* Ряд равных колонок: дети тянутся по ширине и высоте */
function grid(parent, items, cols, o) {
  const opts = o || {};
  const gap = opts.gap === undefined ? 20 : opts.gap;
  let rowNode = null;
  for (let i = 0; i < items.length; i++) {
    const col = i % cols;
    if (col === 0) {
      rowNode = auto(opts.name || 'Ряд', 'HORIZONTAL', {
        parent: parent, gap: gap, fill: true, align: opts.align || 'MIN'
      });
    }
    const cell = auto('Колонка ' + (i + 1), 'VERTICAL', {
      parent: rowNode, gap: 0, grow: true
    });
    try { cell.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
    items[i](cell);
  }
  return rowNode;
}

/* Прямоугольник-плашка внутри auto-layout */
function box(parent, o) {
  const opts = o || {};
  const r = figma.createRectangle();
  parent.appendChild(r);
  r.name = opts.name || 'Плашка';
  r.resize(Math.max(1, opts.w || 40), Math.max(1, opts.h || 40));
  r.fills = opts.fill ? [solid(opts.fill)] : [];
  if (opts.radius !== undefined) r.cornerRadius = opts.radius;
  if (opts.stroke) {
    r.strokes = [solid(opts.stroke)];
    r.strokeWeight = opts.strokeWeight || 1;
  }
  if (opts.fillWidth) {
    try {
      r.resize(Math.max(1, opts.w || 40), Math.max(1, opts.h || 40));
      r.layoutAlign = 'STRETCH';
    } catch (e) { /* без растяжения */ }
  }
  if (opts.grow) {
    try { r.layoutGrow = 1; } catch (e) { /* без растяжения */ }
  }
  return r;
}

/* ------------------------- библиотека компонентов ------------------------- */

const LIB = { button: {}, badge: {}, input: {}, navItem: {}, logo: {}, progress: {} };
const LIB_STATES = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading'];

function variantSet(parent, comps, name) {
  try {
    const set = figma.combineAsVariants(comps, parent);
    set.name = name;
    return set;
  } catch (e) {
    log('варианты «' + name + '»: ' + e.message, 'err');
    return null;
  }
}

function compButton(holder, kind, stateName) {
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Состояние=' + stateName;
  c.resize(124, 40);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'AUTO';
  c.counterAxisSizingMode = 'FIXED';
  c.primaryAxisAlignItems = 'CENTER';
  c.counterAxisAlignItems = 'CENTER';
  c.paddingLeft = 18;
  c.paddingRight = 18;
  c.cornerRadius = 999;

  let fill = kind.fill;
  let textColor = kind.text;
  let stroke = kind.stroke || null;
  if (stateName === 'Hover') fill = kind.hover;
  if (stateName === 'Active') fill = kind.active;
  if (stateName === 'Disabled') {
    fill = kind.disabledFill;
    textColor = kind.disabledText;
    stroke = kind.disabledStroke || null;
  }
  c.fills = fill ? [solid(fill)] : [];
  if (stroke) {
    c.strokes = [solid(stroke)];
    c.strokeWeight = 1.5;
  }
  if (stateName === 'Focus') {
    c.strokes = [solid('#2F4BFF')];
    c.strokeWeight = 2;
  }

  const txt = addText(c, stateName === 'Loading' ? 'Отправляем…' : 'Кнопка', {
    font: state.fonts.bodySb, size: 13, color: textColor
  });
  txt.name = 'Label';
  return c;
}

function compBadge(holder, name, bg, fg) {
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Вид=' + name;
  c.resize(80, 24);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'AUTO';
  c.counterAxisSizingMode = 'FIXED';
  c.counterAxisAlignItems = 'CENTER';
  c.primaryAxisAlignItems = 'CENTER';
  c.paddingLeft = 10;
  c.paddingRight = 10;
  c.cornerRadius = 999;
  c.fills = [solid(bg)];
  const txt = addText(c, 'Метка', { font: state.fonts.bodySb, size: 11, color: fg });
  txt.name = 'Label';
  return c;
}

function compInput(holder, stateName) {
  const t = TOKENS.light;
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Состояние=' + stateName;
  c.resize(320, 48);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'FIXED';
  c.counterAxisSizingMode = 'FIXED';
  c.counterAxisAlignItems = 'CENTER';
  c.paddingLeft = 14;
  c.paddingRight = 14;
  c.cornerRadius = 8;

  let fill = t.surface;
  let stroke = t.line;
  let color = t.muted;
  let weight = 1;
  let value = 'Email';
  if (stateName === 'Focus') { stroke = t.cobalt; weight = 2; color = t.text; value = 'student@skillup.ru'; }
  if (stateName === 'Error') { stroke = t.danger; weight = 2; color = t.text; value = 'student@skillup'; }
  if (stateName === 'Disabled') { fill = t.slate100; color = t.slate400; value = 'Недоступно'; }
  c.fills = [solid(fill)];
  c.strokes = [solid(stroke)];
  c.strokeWeight = weight;

  const txt = addText(c, value, { font: state.fonts.body, size: 14, color: color });
  txt.name = 'Label';
  return c;
}

function compNavItem(holder, stateName) {
  const t = TOKENS.light;
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Состояние=' + stateName;
  c.resize(232, 38);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'FIXED';
  c.counterAxisSizingMode = 'FIXED';
  c.counterAxisAlignItems = 'CENTER';
  c.paddingLeft = 12;
  c.paddingRight = 12;
  c.cornerRadius = 12;

  let fill = null;
  if (stateName === 'Active') fill = t.lemon;
  if (stateName === 'Hover') fill = t.slate100;
  c.fills = fill ? [solid(fill)] : [];

  const txt = addText(c, 'Мой кабинет', { font: state.fonts.bodySb, size: 15, color: t.text });
  txt.name = 'Label';
  return c;
}

function compLogo(holder, name, onDark) {
  const t = TOKENS.light;
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Вид=' + name;
  c.resize(120, 28);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'AUTO';
  c.counterAxisSizingMode = 'FIXED';
  c.counterAxisAlignItems = 'CENTER';
  c.fills = [];

  addText(c, 'Skill', {
    font: state.fonts.display, size: 20, color: onDark ? '#FFFFFF' : t.text
  });
  const up = auto('Up', 'HORIZONTAL', { parent: c, pl: 4, pr: 4, fill: false, align: 'CENTER' });
  up.cornerRadius = 4;
  up.fills = [solid(t.lemon)];
  addText(up, 'Up', { font: state.fonts.display, size: 20, color: t.text });
  return c;
}

function compProgress(holder, name, color) {
  const t = TOKENS.light;
  const c = figma.createComponent();
  holder.appendChild(c);
  c.name = 'Вид=' + name;
  c.resize(292, 8);
  c.layoutMode = 'HORIZONTAL';
  c.primaryAxisSizingMode = 'FIXED';
  c.counterAxisSizingMode = 'FIXED';
  c.cornerRadius = 999;
  c.fills = [solid(t.slate100)];

  const fill = auto('Заполнение', 'HORIZONTAL', { parent: c, w: 196, h: 8, fill: false });
  fill.cornerRadius = 999;
  fill.fills = [solid(color)];
  fill.layoutGrow = 0;
  return c;
}

async function buildLibrary() {
  const page = await newPage('10 · Компоненты (варианты)');
  const t = TOKENS.light;
  pageHeading(page, 'Компоненты с вариантами',
    'Кнопки, метки, поля, пункты меню, логотип, прогресс. Правка компонента меняет все инстансы на страницах экранов.');
  let y = 244;

  /* кнопки: 6 наборов по 6 состояний */
  y = kitSection(page, y, 'Кнопки — 6 видов × 6 состояний', 'Наборы «Кнопка / Основная» и т. д.; свойства Вид и Состояние переключаются в инстансе');
  for (let k = 0; k < BUTTON_KINDS.length; k++) {
    const kind = BUTTON_KINDS[k];
    addText(page, kind.name + ' · ' + kind.cls, { font: state.fonts.bodySb, size: 13, color: t.text, x: 80, y: y });
    y += 24;
    const holder = auto('Кнопки / ' + kind.name, 'HORIZONTAL', { parent: page, w: 1400, gap: 12 });
    holder.x = 80;
    holder.y = y;
    const comps = [];
    LIB.button[kind.name] = {};
    for (let s = 0; s < LIB_STATES.length; s++) {
      const c = compButton(holder, kind, LIB_STATES[s]);
      comps.push(c);
      LIB.button[kind.name][LIB_STATES[s]] = c;
    }
    variantSet(holder, comps, 'Кнопка / ' + kind.name);
    y = y + holder.height + 40;
  }

  /* метки */
  y = kitSection(page, y, 'Метки', 'Свойство Вид: Кобальт, Розовый, Успех, Чернила');
  const badgeHolder = auto('Метки', 'HORIZONTAL', { parent: page, w: 1400, gap: 12 });
  badgeHolder.x = 80;
  badgeHolder.y = y;
  const badgeDefs = [
    ['Кобальт', t.cobaltSoft, t.cobalt],
    ['Розовый', t.pinkSoft, t.pink],
    ['Успех', t.okBg, t.ok],
    ['Чернила', t.slate100, t.text]
  ];
  const badges = [];
  for (let i = 0; i < badgeDefs.length; i++) {
    const c = compBadge(badgeHolder, badgeDefs[i][0], badgeDefs[i][1], badgeDefs[i][2]);
    badges.push(c);
    LIB.badge[badgeDefs[i][0]] = c;
  }
  variantSet(badgeHolder, badges, 'Метка');
  y = y + badgeHolder.height + 48;

  /* поля ввода */
  y = kitSection(page, y, 'Поля ввода', 'Состояния: Default, Focus, Error, Disabled');
  const inputHolder = auto('Поля', 'HORIZONTAL', { parent: page, w: 1400, gap: 20 });
  inputHolder.x = 80;
  inputHolder.y = y;
  const inputs = [];
  const inputStates = ['Default', 'Focus', 'Error', 'Disabled'];
  for (let i = 0; i < inputStates.length; i++) {
    const c = compInput(inputHolder, inputStates[i]);
    inputs.push(c);
    LIB.input[inputStates[i]] = c;
  }
  variantSet(inputHolder, inputs, 'Поле');
  y = y + inputHolder.height + 48;

  /* пункты меню */
  y = kitSection(page, y, 'Пункты меню', 'Состояния: Default, Hover, Active (лимонная подсветка)');
  const navHolder = auto('Пункты меню', 'HORIZONTAL', { parent: page, w: 1400, gap: 16 });
  navHolder.x = 80;
  navHolder.y = y;
  const navs = [];
  const navStates = ['Default', 'Hover', 'Active'];
  for (let i = 0; i < navStates.length; i++) {
    const c = compNavItem(navHolder, navStates[i]);
    navs.push(c);
    LIB.navItem[navStates[i]] = c;
  }
  variantSet(navHolder, navs, 'Пункт меню');
  y = y + navHolder.height + 48;

  /* логотип и прогресс */
  y = kitSection(page, y, 'Логотип и прогресс', 'Логотип: обычный и на тёмном; прогресс: кобальт и розовый');
  const logoHolder = auto('Логотипы', 'HORIZONTAL', { parent: page, w: 1400, gap: 40, align: 'CENTER' });
  logoHolder.x = 80;
  logoHolder.y = y;
  const logos = [compLogo(logoHolder, 'Обычный', false), compLogo(logoHolder, 'На тёмном', true)];
  LIB.logo.horizontal = logos[0];
  LIB.logo.onDark = logos[1];
  variantSet(logoHolder, logos, 'Логотип');
  const progHolder = auto('Прогресс', 'VERTICAL', { parent: page, w: 1400, gap: 12 });
  progHolder.x = 80;
  progHolder.y = y + logoHolder.height + 32;
  const progs = [compProgress(progHolder, 'Кобальт', t.cobalt), compProgress(progHolder, 'Розовый', t.pink)];
  LIB.progress.cobalt = progs[0];
  LIB.progress.pink = progs[1];
  variantSet(progHolder, progs, 'Прогресс');

  log('10 · Компоненты — ' + (BUTTON_KINDS.length * LIB_STATES.length + badges.length + inputs.length + navs.length + logos.length + progs.length) + ' вариантов');
  return page;
}

/* ------------------------- блоки экранов --------------------------------- */

function ctxOf(width) {
  return {
    w: width,
    pad: width >= 1200 ? 48 : (width >= 700 ? 32 : 20),
    mobile: width < 600,
    tablet: width < 1000
  };
}

function btnInst(parent, kindName, stateName, textValue) {
  const set = LIB.button[kindName];
  if (!set) return null;
  const comp = set[stateName] || set.Default;
  if (!comp) return null;
  return inst(parent, comp, 'Кнопка / ' + kindName, textValue);
}

function badgeInst(parent, view, textValue) {
  const comp = LIB.badge[view] || LIB.badge['Кобальт'];
  if (!comp) return null;
  return inst(parent, comp, 'Метка / ' + view, textValue);
}

function fieldInst(parent, stateName, textValue, stretch, width) {
  const comp = LIB.input[stateName] || LIB.input.Default;
  if (!comp) return null;
  const node = inst(parent, comp, 'Поле / ' + stateName, textValue);
  if (width) {
    try { node.resize(width, node.height); } catch (e) { /* останется 320 px */ }
  }
  if (stretch) {
    try { node.layoutAlign = 'STRETCH'; } catch (e) { /* останется 320 px */ }
  }
  return node;
}

function bHeader(root, ctx) {
  const t = TOKENS.light;
  const bar = auto('Шапка', 'HORIZONTAL', {
    parent: root, fill: true, bg: t.surface,
    pt: 16, pb: 16, pl: ctx.pad, pr: ctx.pad, gap: 24, align: 'CENTER'
  });
  if (LIB.logo.horizontal) inst(bar, LIB.logo.horizontal, 'Логотип');

  if (!ctx.tablet) {
    const nav = auto('Меню', 'HORIZONTAL', { parent: bar, gap: 22, align: 'CENTER' });
    const items = ['Возможности', 'Как это работает', 'Курсы', 'Преподаватели', 'Контакты'];
    for (let i = 0; i < items.length; i++) {
      label(nav, items[i], { font: state.fonts.bodySb, size: 14, color: t.muted });
    }
  }

  auto('Отступ', 'HORIZONTAL', { parent: bar, grow: true, w: 8, h: 8 });

  const right = auto('Действия', 'HORIZONTAL', { parent: bar, gap: 10, align: 'CENTER' });
  box(right, { name: 'Переключатель темы', w: 32, h: 32, radius: 999, fill: t.slate100 });
  if (!ctx.mobile) btnInst(right, 'Контурная', 'Default', 'Войти');
  btnInst(right, 'Основная', 'Default', 'Начать учиться');
  return bar;
}

function bHeroArt(parent) {
  const t = TOKENS.light;
  const wrap = auto('Иллюстрация', 'VERTICAL', { parent: parent, w: 460, gap: 16, pb: 8 });
  const top = auto('Подписи', 'HORIZONTAL', { parent: wrap, gap: 8, justify: 'MAX' });
  badgeInst(top, 'Успех', 'Тест пройден');
  badgeInst(top, 'Кобальт', 'Семинар сегодня');
  const bars = auto('Столбцы', 'HORIZONTAL', { parent: wrap, gap: 14, h: 240, align: 'MAX' });
  const defs = [
    [110, t.slate200 || '#DFE2F0'],
    [170, '#B9C3FF'],
    [230, t.cobalt],
    [280, t.lemon]
  ];
  for (let i = 0; i < defs.length; i++) {
    box(bars, { name: 'Столбец ' + (i + 1), w: 84, h: defs[i][0], radius: 12, fill: defs[i][1] });
  }
  return wrap;
}

function bHero(root, ctx) {
  const t = TOKENS.light;
  const wrap = auto('Первый экран', 'HORIZONTAL', {
    parent: root, fill: true, pt: 48, pb: 48, pl: ctx.pad, pr: ctx.pad, gap: 40
  });
  const left = auto('Текст', 'VERTICAL', { parent: wrap, grow: true, gap: 18, justify: 'CENTER' });
  label(left, 'Платформа онлайн-обучения для студентов', {
    font: state.fonts.bodySb, size: 13, color: t.cobalt, fill: true
  });
  label(left, 'Учись по ступеням — расти с каждым занятием', {
    font: state.fonts.display, size: ctx.mobile ? 30 : 46, line: 115, color: t.text, fill: true
  });
  label(left, 'Курсы, семинары, тесты и задания в одном месте. Учитесь в своём темпе, проверяйте знания и получайте сертификаты.', {
    font: state.fonts.body, size: 16, color: t.muted, line: 160, fill: true
  });
  const btns = auto('Кнопки', 'HORIZONTAL', { parent: left, gap: 12, pt: 10 });
  btnInst(btns, 'Основная', 'Default', 'Начать учиться →');
  if (!ctx.mobile) btnInst(btns, 'Контурная', 'Default', 'У меня есть аккаунт');
  if (!ctx.tablet) bHeroArt(wrap);
  return wrap;
}

function bStats(root, ctx, items) {
  const t = TOKENS.light;
  const wrap = auto('Цифры', 'VERTICAL', { parent: root, fill: true, pl: ctx.pad, pr: ctx.pad, pb: 40 });
  grid(wrap, items.map(function (it) {
    return function (cell) {
      const card = auto('Показатель — ' + it[0], 'VERTICAL', {
        parent: cell, bg: t.surface, radius: 16, pt: 24, pb: 24, pl: 24, pr: 24, gap: 6
      });
      try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
      label(card, it[0], { font: state.fonts.display, size: 34, color: t.cobalt });
      label(card, it[1], { font: state.fonts.body, size: 13, color: t.muted, fill: true });
    };
  }), ctx.mobile ? 1 : 3, { gap: 16, name: 'Показатели' });
  return wrap;
}

function bFeatures(root, ctx) {
  const t = TOKENS.light;
  const wrap = auto('Всё для учёбы', 'VERTICAL', {
    parent: root, fill: true, pl: ctx.pad, pr: ctx.pad, pb: 48, gap: 8
  });
  label(wrap, 'Всё для учёбы', { font: state.fonts.display, size: ctx.mobile ? 24 : 32, color: t.text, fill: true });
  label(wrap, 'От первого урока до сертификата — без лишних сервисов.', {
    font: state.fonts.body, size: 15, color: t.muted, fill: true
  });

  const items = [
    ['Курсы и записи', 'Уроки по порядку, видео и материалы в одном месте.', t.cobaltSoft],
    ['Интерактивные тесты', 'Проверьте себя после каждой темы и сразу видите результат.', '#FFF3B8'],
    ['Вебинары и семинары', 'Живые занятия с преподавателем и чатом прямо в браузере.', t.pinkSoft],
    ['Домашние задания', 'Сдавайте работы и получайте проверку с комментариями.', t.cobaltSoft],
    ['Сертификаты', 'Документ по итогам курса с проверкой подлинности.', '#FFF3B8'],
    ['Рейтинг', 'Следите за своим прогрессом и местом среди студентов.', t.pinkSoft]
  ];

  grid(wrap, items.map(function (it) {
    return function (cell) {
      const card = auto('Карточка — ' + it[0], 'VERTICAL', {
        parent: cell, bg: t.surface, radius: 16, pt: 24, pb: 24, pl: 24, pr: 24, gap: 10
      });
      try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
      box(card, { name: 'Иконка', w: 40, h: 40, radius: 12, fill: it[2] });
      label(card, it[0], { font: state.fonts.bodySb, size: 16, color: t.text, fill: true });
      label(card, it[1], { font: state.fonts.body, size: 13, color: t.muted, fill: true });
    };
  }), ctx.mobile ? 1 : (ctx.tablet ? 2 : 3), { gap: 16, name: 'Сетка возможностей' });
  return wrap;
}

function bSteps(root, ctx) {
  const t = TOKENS.light;
  const wrap = auto('Как это работает', 'VERTICAL', {
    parent: root, fill: true, pl: ctx.pad, pr: ctx.pad, pb: 48, gap: 8
  });
  label(wrap, 'Как это работает', { font: state.fonts.display, size: ctx.mobile ? 24 : 32, color: t.text, fill: true });
  label(wrap, 'Четыре шага — четыре ступени.', { font: state.fonts.body, size: 15, color: t.muted, fill: true });

  const steps = [
    ['1', 'Регистрация', 'Создайте аккаунт студента за минуту.'],
    ['2', 'Курсы и семинары', 'Смотрите уроки и приходите на вебинары.'],
    ['3', 'Тесты и задания', 'Закрепляйте знания и сдавайте работы.'],
    ['4', 'Сертификат', 'Завершите курс и получите документ.']
  ];

  grid(wrap, steps.map(function (s, idx) {
    return function (cell) {
      const active = idx === steps.length - 1;
      const card = auto('Шаг ' + s[0] + ' — ' + s[1], 'VERTICAL', {
        parent: cell, bg: active ? t.lemon : t.surface, radius: 16,
        pt: 22, pb: 22, pl: 22, pr: 22, gap: 8
      });
      try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
      const head = auto('Шапка шага', 'HORIZONTAL', { parent: card, gap: 8, justify: 'MAX', align: 'CENTER' });
      box(head, { name: 'Иконка', w: 36, h: 36, radius: 10, fill: active ? t.text : t.cobaltSoft });
      label(head, s[0], { font: state.fonts.display, size: 20, color: active ? t.text : t.slate400 });
      label(card, s[1], { font: state.fonts.bodySb, size: 15, color: t.text, fill: true });
      label(card, s[2], { font: state.fonts.body, size: 13, color: active ? t.slate700 : t.muted, fill: true });
    };
  }), ctx.mobile ? 2 : 4, { gap: 16, name: 'Четыре шага' });
  return wrap;
}

function bForm(root, ctx) {
  const t = TOKENS.light;
  const wrap = auto('Записаться на курс', 'HORIZONTAL', {
    parent: root, fill: true, pl: ctx.pad, pr: ctx.pad, pb: 56, gap: 40
  });
  const left = auto('Текст', 'VERTICAL', { parent: wrap, gap: 10, grow: true, justify: 'CENTER' });
  label(left, 'Записаться на курс', { font: state.fonts.display, size: ctx.mobile ? 24 : 32, color: t.text, fill: true });
  label(left, 'Оставьте заявку — мы подскажем подходящий курс и свяжемся с вами. Регистрироваться для этого не нужно.', {
    font: state.fonts.body, size: 15, color: t.muted, line: 155, fill: true
  });
  label(left, 'Посмотреть все курсы', { font: state.fonts.bodySb, size: 14, color: t.cobalt });

  const cardW = ctx.mobile ? Math.max(280, ctx.w - ctx.pad * 2) : 520;
  const card = auto('Форма', 'VERTICAL', {
    parent: wrap, w: cardW, bg: t.surface, radius: 20, pt: 24, pb: 24, pl: 24, pr: 24, gap: 12
  });
  fieldInst(card, 'Default', 'Имя', true);
  fieldInst(card, 'Default', 'Email', true);
  fieldInst(card, 'Default', 'Телефон (необязательно)', true);
  fieldInst(card, 'Default', 'Комментарий (необязательно)', true);

  const captcha = auto('Проверка', 'HORIZONTAL', { parent: card, gap: 10, align: 'CENTER' });
  label(captcha, 'Сколько будет 3 × 9?', { font: state.fonts.body, size: 13, color: t.muted });
  fieldInst(captcha, 'Default', 'Ответ', false, 110);

  const btnRow = auto('Отправка', 'HORIZONTAL', { parent: card, gap: 12, pt: 4 });
  btnInst(btnRow, 'Основная', 'Default', 'Записаться на курс');
  return wrap;
}

function bCta(root, ctx) {
  const t = TOKENS.light;
  const wrap = auto('Призыв', 'VERTICAL', { parent: root, fill: true, pl: ctx.pad, pr: ctx.pad, pb: 64 });
  const card = auto('CTA', 'VERTICAL', {
    parent: wrap, bg: t.cobalt, radius: 24, pt: 36, pb: 36, pl: 36, pr: 36, gap: 12
  });
  try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }

  label(card, 'Сделайте первый шаг', { font: state.fonts.display, size: ctx.mobile ? 26 : 36, color: '#FFFFFF', fill: true });
  const chipUp = auto('Up', 'HORIZONTAL', { parent: card, pl: 10, pr: 10, pt: 2, pb: 2 });
  chipUp.fills = [solid(t.lemon)];
  chipUp.cornerRadius = 10;
  addText(chipUp, 'Up', { font: state.fonts.display, size: 24, color: t.text });

  label(card, 'Регистрация бесплатная и занимает минуту.', { font: state.fonts.body, size: 15, color: '#E8ECFF' });
  const btns = auto('Кнопки', 'HORIZONTAL', { parent: card, gap: 12, pt: 8 });
  btnInst(btns, 'Лимонная', 'Default', 'Создать аккаунт →');
  btnInst(btns, 'Контурная', 'Default', 'Войти');
  return wrap;
}

function bFooter(root, ctx) {
  const t = TOKENS.light;
  const bar = auto('Подвал', 'HORIZONTAL', {
    parent: root, fill: true, bg: t.surface,
    pt: 28, pb: 28, pl: ctx.pad, pr: ctx.pad, gap: 24, align: 'CENTER'
  });
  if (LIB.logo.horizontal) inst(bar, LIB.logo.horizontal, 'Логотип');

  const links = ctx.mobile
    ? ['Курсы', 'Контакты']
    : ['Курсы', 'Преподаватели', 'Контакты', 'Проверить подлинность сертификата'];
  const nav = auto('Ссылки', 'HORIZONTAL', { parent: bar, gap: 18, align: 'CENTER' });
  for (let i = 0; i < links.length; i++) {
    label(nav, links[i], { font: state.fonts.bodySb, size: 13, color: t.cobalt });
  }

  auto('Отступ', 'HORIZONTAL', { parent: bar, grow: true, w: 8, h: 8 });
  label(bar, '© 2026 SkillUp', { font: state.fonts.body, size: 13, color: t.muted });
  return bar;
}

/* --------------------- личный кабинет и внутренние экраны ------------------ */

const NAV_ITEMS = ['Мой кабинет', 'Курсы и записи', 'Тесты', 'Мои задания', 'Практика', 'Расписание',
  'Рейтинг', 'События', 'Сертификаты', 'Поддержка', 'Профиль', 'Безопасность'];

function bSidebar(parent, ctx, active) {
  const t = TOKENS.light;
  const side = auto('Меню слева', 'VERTICAL', {
    parent: parent, w: 264, bg: t.surface, pt: 20, pb: 20, pl: 16, pr: 16, gap: 8
  });
  try { side.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
  if (LIB.logo.horizontal) inst(side, LIB.logo.horizontal, 'Логотип');

  const list = auto('Пункты меню', 'VERTICAL', { parent: side, gap: 2, pt: 16 });
  for (let i = 0; i < NAV_ITEMS.length; i++) {
    const state = NAV_ITEMS[i] === active ? 'Active' : 'Default';
    const node = inst(list, LIB.navItem[state] || LIB.navItem.Default, 'Пункт — ' + NAV_ITEMS[i], NAV_ITEMS[i]);
    if (node) {
      try { node.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
    }
  }

  auto('Распорка', 'VERTICAL', { parent: side, h: 24, w: 24 });
  const user = auto('Пользователь', 'HORIZONTAL', { parent: side, gap: 10, align: 'CENTER' });
  box(user, { name: 'Аватар', w: 36, h: 36, radius: 999, fill: t.cobalt });
  const names = auto('Имя', 'VERTICAL', { parent: user, gap: 2 });
  label(names, 'Мария Студентова', { font: state.fonts.bodySb, size: 13, color: t.text });
  label(names, 'Студент', { font: state.fonts.body, size: 11, color: t.muted });
  label(side, 'Выйти', { font: state.fonts.bodySb, size: 12, color: t.cobalt });
  return side;
}

function bAppShell(root, ctx, active, buildContent) {
  const row = auto('Каркас кабинета', 'HORIZONTAL', { parent: root, fill: true, gap: 0 });
  if (!ctx.mobile) bSidebar(row, ctx, active);
  const main = auto('Контент', 'VERTICAL', {
    parent: row, grow: true, pt: 20, pb: 40, pl: ctx.mobile ? 16 : 32, pr: ctx.mobile ? 16 : 32,
    gap: 18, bg: TOKENS.light.bg
  });
  buildContent(main, ctx);
  return main;
}

function bAppTop(main, ctx) {
  const t = TOKENS.light;
  const bar = auto('Верхняя панель', 'HORIZONTAL', { parent: main, fill: true, gap: 12, align: 'CENTER' });
  auto('Отступ', 'HORIZONTAL', { parent: bar, grow: true, w: 8, h: 8 });
  const search = auto('Поиск', 'HORIZONTAL', {
    parent: bar, w: ctx.mobile ? 200 : 380, bg: t.surface, radius: 999,
    pt: 11, pb: 11, pl: 18, pr: 18, stroke: t.line
  });
  label(search, 'Поиск курсов…', { font: state.fonts.body, size: 14, color: t.muted });
  box(bar, { name: 'Уведомления', w: 36, h: 36, radius: 999, fill: t.surface });
  return bar;
}

function bTitle(main, text, sub, xp) {
  const t = TOKENS.light;
  const head = auto('Заголовок страницы', 'HORIZONTAL', { parent: main, fill: true, gap: 12, align: 'CENTER' });
  const col = auto('Текст', 'VERTICAL', { parent: head, gap: 4, grow: true });
  label(col, text, { font: state.fonts.display, size: 28, color: t.text, fill: true });
  if (sub) label(col, sub, { font: state.fonts.body, size: 14, color: t.muted, fill: true });
  if (xp) badgeInst(head, 'Успех', xp);
  return head;
}

function bBanner(main) {
  const t = TOKENS.light;
  const card = auto('Баннер вебинара', 'HORIZONTAL', {
    parent: main, fill: true, bg: t.cobalt, radius: 20,
    pt: 22, pb: 22, pl: 24, pr: 24, gap: 16, align: 'CENTER'
  });
  const left = auto('Текст', 'VERTICAL', { parent: card, gap: 6, grow: true });
  label(left, 'Ближайший вебинар', { font: state.fonts.bodySb, size: 12, color: '#E8ECFF' });
  label(left, 'Встреча с выпускниками: первая работа в IT', {
    font: state.fonts.display, size: 20, color: '#FFFFFF', fill: true
  });
  label(left, 'Вт, 12:00. Начнётся через 15 ч 39 мин', { font: state.fonts.body, size: 13, color: '#E8ECFF' });
  btnInst(card, 'Лимонная', 'Default', 'Открыть вебинар');
  return card;
}

function bStatRow(main, ctx, items) {
  const t = TOKENS.light;
  grid(main, items.map(function (it) {
    return function (cell) {
      const card = auto('Показатель — ' + it[0], 'VERTICAL', {
        parent: cell, bg: it[2] ? t.lemon : t.surface, radius: 16,
        pt: 22, pb: 22, pl: 22, pr: 22, gap: 6
      });
      try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
      label(card, it[0], { font: state.fonts.body, size: 13, color: it[2] ? t.slate700 : t.muted });
      label(card, it[1], { font: state.fonts.display, size: 32, color: t.text });
    };
  }), ctx.mobile ? 1 : 3, { gap: 16, name: 'Три показателя' });
}

function bSchedule(main, ctx) {
  const t = TOKENS.light;
  const card = auto('Расписание недели', 'VERTICAL', {
    parent: main, fill: true, bg: t.surface, radius: 20, pt: 20, pb: 20, pl: 20, pr: 20, gap: 14
  });
  const head = auto('Шапка расписания', 'HORIZONTAL', { parent: card, fill: true, gap: 8, align: 'CENTER' });
  label(head, 'Расписание недели', { font: state.fonts.bodySb, size: 16, color: t.text, grow: true });
  btnInst(head, 'Контурная', 'Default', '‹');
  if (!ctx.mobile) btnInst(head, 'Контурная', 'Default', 'Сегодня');
  btnInst(head, 'Контурная', 'Default', '›');

  const days = auto('Дни', 'HORIZONTAL', { parent: card, fill: true, gap: 10 });
  const all = [
    ['Пн, 26', ''],
    ['Вт, 27', '12:00 Встреча с выпускниками: первая работа в IT'],
    ['Ср, 28', ''],
    ['Чт, 29', ''],
    ['Пт, 30', ''],
    ['Сб, 31', ''],
    ['Вс, 1', '']
  ];
  const defs = ctx.mobile ? all.slice(0, 3) : all;
  for (let i = 0; i < defs.length; i++) {
    const cell = auto('День — ' + defs[i][0], 'VERTICAL', {
      parent: days, grow: true, bg: t.bg, radius: 12,
      pt: 12, pb: 12, pl: 12, pr: 12, gap: 8
    });
    try { cell.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
    label(cell, defs[i][0], { font: state.fonts.bodySb, size: 13, color: t.text });
    if (defs[i][1]) label(cell, defs[i][1], { font: state.fonts.body, size: 11, color: t.pink, fill: true });
  }
  return card;
}

function bCourseList(main, ctx, courses) {
  const t = TOKENS.light;
  const card = auto('Мои курсы', 'VERTICAL', {
    parent: main, fill: true, bg: t.surface, radius: 20, pt: 20, pb: 20, pl: 20, pr: 20, gap: 2
  });
  const head = auto('Шапка списка', 'HORIZONTAL', { parent: card, fill: true, gap: 8, align: 'CENTER', pb: 8 });
  label(head, 'Мои курсы', { font: state.fonts.bodySb, size: 16, color: t.text, grow: true });
  label(head, 'Каталог →', { font: state.fonts.bodySb, size: 13, color: t.cobalt });

  for (let i = 0; i < courses.length; i++) {
    const row = auto('Курс — ' + courses[i][0], 'HORIZONTAL', {
      parent: card, fill: true, gap: 16, pt: 12, pb: 12, align: 'CENTER'
    });
    const col = auto('Название', 'VERTICAL', { parent: row, gap: 4, grow: true });
    label(col, courses[i][0], { font: state.fonts.bodySb, size: 15, color: t.text, fill: true });
    label(col, courses[i][1], { font: state.fonts.body, size: 13, color: t.muted });
    if (LIB.progress.cobalt && !ctx.mobile) inst(row, LIB.progress.cobalt, 'Прогресс — ' + courses[i][0]);
    label(row, courses[i][2], { font: state.fonts.bodySb, size: 13, color: t.text });
  }
  return card;
}

function bVideo(main, ctx) {
  const player = auto('Плеер', 'VERTICAL', {
    parent: main, fill: true, bg: '#0B0B0B', radius: 16, h: ctx.mobile ? 210 : 400,
    pt: 18, pb: 14, pl: 18, pr: 18, gap: 10, justify: 'SPACE_BETWEEN'
  });
  const top = auto('Верх плеера', 'HORIZONTAL', { parent: player, fill: true, gap: 8 });
  label(top, 'Мария Студентова · student@skillup.ru', { font: state.fonts.body, size: 12, color: '#7F84AB', grow: true });
  label(top, 'Во весь экран', { font: state.fonts.bodySb, size: 12, color: '#FFFFFF' });

  const controls = auto('Управление', 'HORIZONTAL', { parent: player, fill: true, gap: 12, align: 'CENTER' });
  label(controls, '▶', { font: state.fonts.body, size: 14, color: '#FFFFFF' });
  label(controls, '0:00 / 0:08', { font: state.fonts.bodySb, size: 12, color: '#FFFFFF', grow: true });
  label(controls, 'звук', { font: state.fonts.body, size: 11, color: '#FFFFFF' });
  label(controls, 'экран', { font: state.fonts.body, size: 11, color: '#FFFFFF' });
  return player;
}

function bCard(main, name, title) {
  const t = TOKENS.light;
  const card = auto(name, 'VERTICAL', {
    parent: main, fill: true, bg: t.surface, radius: 16, pt: 20, pb: 20, pl: 20, pr: 20, gap: 12
  });
  if (title) label(card, title, { font: state.fonts.bodySb, size: 16, color: t.text, fill: true });
  return card;
}

function bNotes(main) {
  const t = TOKENS.light;
  const card = bCard(main, 'Мои заметки', 'Мои заметки');
  const area = auto('Поле заметки', 'VERTICAL', {
    parent: card, fill: true, bg: t.bg, radius: 8, h: 110, pt: 14, pb: 14, pl: 14, pr: 14, gap: 6
  });
  label(area, 'Записывайте мысли по уроку: их видите только вы', {
    font: state.fonts.body, size: 13, color: t.muted, fill: true
  });
  label(card, '0 / 5000', { font: state.fonts.body, size: 11, color: t.muted });
  return card;
}

function bMaterials(main) {
  const t = TOKENS.light;
  const card = bCard(main, 'Материалы', 'Материалы');
  const row = auto('Файл', 'HORIZONTAL', {
    parent: card, fill: true, gap: 12, align: 'CENTER', bg: t.bg, radius: 10, pt: 12, pb: 12, pl: 14, pr: 14
  });
  label(row, 'Горячие клавиши Figma', { font: state.fonts.bodySb, size: 14, color: t.cobalt, grow: true });
  label(row, '1 КБ', { font: state.fonts.body, size: 12, color: t.muted });
  return card;
}

function bHomework(main) {
  const t = TOKENS.light;
  const card = bCard(main, 'Домашние задания', 'Домашние задания');
  const inner = auto('Задание', 'VERTICAL', {
    parent: card, fill: true, bg: t.bg, radius: 12, pt: 16, pb: 16, pl: 16, pr: 16, gap: 10
  });
  const head = auto('Шапка задания', 'HORIZONTAL', { parent: inner, fill: true, gap: 8, align: 'CENTER' });
  label(head, 'Задание: Auto layout', { font: state.fonts.bodySb, size: 15, color: t.text, grow: true });
  badgeInst(head, 'Чернила', 'Не сдано');
  label(inner, 'Соберите карточку товара на auto layout, чтобы она растягивалась по ширине.', {
    font: state.fonts.body, size: 13, color: t.muted, fill: true
  });
  label(inner, 'Срок сдачи: 21.10.2026, 23:30', { font: state.fonts.body, size: 12, color: t.muted });

  const answer = auto('Ответ', 'HORIZONTAL', {
    parent: inner, fill: true, bg: t.surface, radius: 8, h: 80,
    pt: 12, pb: 12, pl: 14, pr: 14, stroke: t.line
  });
  label(answer, 'Введите ответ…', { font: state.fonts.body, size: 13, color: t.muted });

  const actions = auto('Отправка работы', 'HORIZONTAL', { parent: inner, gap: 12, align: 'CENTER' });
  btnInst(actions, 'Контурная', 'Default', 'Выбор файла');
  label(actions, 'Не выбран ни один файл', { font: state.fonts.body, size: 12, color: t.muted, grow: true });
  btnInst(actions, 'Основная', 'Default', 'Сдать задание');
  return card;
}

function bFilters(main, ctx) {
  const t = TOKENS.light;
  const bar = auto('Фильтры каталога', 'HORIZONTAL', { parent: main, fill: true, gap: 10, align: 'CENTER' });
  const chips = ctx.mobile ? ['Все', 'Дизайн'] : ['Все курсы', 'Для начинающих', 'Дизайн', 'Разработка', 'Бесплатные'];
  for (let i = 0; i < chips.length; i++) {
    btnInst(bar, i === 0 ? 'Основная' : 'Контурная', 'Default', chips[i]);
  }
  auto('Отступ', 'HORIZONTAL', { parent: bar, grow: true, w: 8, h: 8 });
  const search = auto('Поиск', 'HORIZONTAL', {
    parent: bar, w: ctx.mobile ? 160 : 280, bg: t.surface, radius: 999,
    pt: 11, pb: 11, pl: 16, pr: 16, stroke: t.line
  });
  label(search, 'Поиск курсов…', { font: state.fonts.body, size: 13, color: t.muted });
  return bar;
}

function bCourseCard(cell, data) {
  const t = TOKENS.light;
  const card = auto('Курс — ' + data.title, 'VERTICAL', {
    parent: cell, bg: t.surface, radius: 16, pt: 20, pb: 20, pl: 20, pr: 20, gap: 10
  });
  try { card.layoutAlign = 'STRETCH'; } catch (e) { /* без растяжения */ }
  box(card, { name: 'Обложка', w: 40, h: 40, radius: 12, fill: t.cobaltSoft });
  label(card, data.title, { font: state.fonts.bodySb, size: 15, color: t.text, fill: true });
  label(card, data.author, { font: state.fonts.body, size: 12, color: t.muted, fill: true });
  const badges = auto('Метки', 'HORIZONTAL', { parent: card, gap: 6, align: 'CENTER' });
  badgeInst(badges, 'Кобальт', data.level);
  badgeInst(badges, data.free ? 'Успех' : 'Розовый', data.free ? 'Бесплатно' : 'Платно');
  if (LIB.progress.cobalt) inst(card, LIB.progress.cobalt, 'Прогресс');
  return card;
}

function bCourseGrid(main, ctx, list) {
  grid(main, list.map(function (d) {
    return function (cell) { bCourseCard(cell, d); };
  }), ctx.mobile ? 1 : (ctx.tablet ? 2 : 3), { gap: 16, name: 'Сетка курсов' });
}

function bCourseHero(main, ctx) {
  const t = TOKENS.light;
  const card = auto('Карточка курса — шапка', 'VERTICAL', {
    parent: main, fill: true, bg: t.surface, radius: 20, pt: 28, pb: 28, pl: 28, pr: 28, gap: 12
  });
  const badges = auto('Метки', 'HORIZONTAL', { parent: card, gap: 8 });
  badgeInst(badges, 'Кобальт', 'UI/UX-дизайн');
  badgeInst(badges, 'Успех', 'Сертификат');
  label(card, 'UI/UX-дизайн: основы', { font: state.fonts.display, size: ctx.mobile ? 24 : 34, color: t.text, fill: true });
  label(card, '8 модулей · 32 урока · 12 часов видео · преподаватель Елена Миронова', {
    font: state.fonts.body, size: 14, color: t.muted, fill: true
  });
  if (LIB.progress.cobalt) inst(card, LIB.progress.cobalt, 'Прогресс курса');
  const actions = auto('Действия', 'HORIZONTAL', { parent: card, gap: 12, pt: 6 });
  btnInst(actions, 'Основная', 'Default', 'Продолжить обучение');
  btnInst(actions, 'Контурная', 'Default', 'Программа курса');
  return card;
}

function bProgram(main, items) {
  const t = TOKENS.light;
  const card = bCard(main, 'Программа курса', 'Программа курса');
  for (let i = 0; i < items.length; i++) {
    const row = auto('Модуль ' + (i + 1), 'HORIZONTAL', {
      parent: card, fill: true, gap: 12, align: 'CENTER', pt: 10, pb: 10
    });
    box(row, { name: 'Номер', w: 28, h: 28, radius: 8, fill: t.cobaltSoft });
    label(row, items[i][0], { font: state.fonts.bodySb, size: 14, color: t.text, grow: true });
    label(row, items[i][1], { font: state.fonts.body, size: 12, color: t.muted });
  }
  return card;
}

function bAlert(parent, text) {
  const t = TOKENS.light;
  const a = auto('Сообщение об ошибке', 'HORIZONTAL', {
    parent: parent, fill: true, bg: '#FBE9EE', radius: 12, pt: 14, pb: 14, pl: 16, pr: 16,
    gap: 10, align: 'CENTER', stroke: t.danger
  });
  label(a, text, { font: state.fonts.bodySb, size: 13, color: t.danger, grow: true });
  return a;
}

function bAuthCard(root, ctx, mode) {
  const t = TOKENS.light;
  const page = auto('Центр экрана', 'VERTICAL', {
    parent: root, fill: true, pt: 60, pb: 60, pl: ctx.pad, pr: ctx.pad, align: 'CENTER'
  });
  const card = auto('Карточка ' + (mode === 'register' ? 'регистрации' : 'входа'), 'VERTICAL', {
    parent: page, w: ctx.mobile ? Math.max(280, ctx.w - 2 * ctx.pad) : 440,
    bg: t.surface, radius: 20, pt: 32, pb: 32, pl: 32, pr: 32, gap: 14
  });
  if (LIB.logo.horizontal) inst(card, LIB.logo.horizontal, 'Логотип');

  label(card, mode === 'register' ? 'Регистрация' : 'Вход на платформу', {
    font: state.fonts.display, size: 26, color: t.text, fill: true
  });
  label(card, mode === 'register'
    ? 'Создайте аккаунт студента за минуту.'
    : 'Войдите по email или выберите демо-роль.', {
    font: state.fonts.body, size: 14, color: t.muted, fill: true
  });

  fieldInst(card, 'Default', 'student@skillup.ru', true);
  if (mode === 'register') fieldInst(card, 'Default', 'Как вас зовут', true);
  fieldInst(card, 'Default', 'Введите пароль', true);

  const actions = auto('Действия', 'HORIZONTAL', { parent: card, gap: 12, align: 'CENTER', pt: 4 });
  btnInst(actions, 'Основная', 'Default', mode === 'register' ? 'Создать аккаунт' : 'Войти');
  label(actions, mode === 'register' ? 'Вход' : 'Регистрация', {
    font: state.fonts.bodySb, size: 14, color: t.cobalt
  });

  if (mode === 'login') {
    label(card, 'Демо-вход, пароль password123', {
      font: state.fonts.body, size: 12, color: t.muted, pt: 6
    });
    const roles = [
      ['Студент', 'Расписание, записи уроков, тесты'],
      ['Преподаватель', 'Курсы, вебинары, проверка заданий'],
      ['Администратор', 'Пользователи, роли, безопасность']
    ];
    for (let i = 0; i < roles.length; i++) {
      const r = auto('Роль — ' + roles[i][0], 'VERTICAL', {
        parent: card, fill: true, bg: i === 0 ? t.cobaltSoft : t.bg, radius: 12,
        pt: 14, pb: 14, pl: 16, pr: 16, gap: 4, stroke: i === 0 ? t.cobalt : t.line
      });
      label(r, roles[i][0], { font: state.fonts.bodySb, size: 14, color: t.text, fill: true });
      label(r, roles[i][1], { font: state.fonts.body, size: 12, color: t.muted, fill: true });
    }
  }

  label(card, 'Проверить подлинность сертификата', {
    font: state.fonts.bodySb, size: 13, color: t.cobalt
  });
  return card;
}

function bEmptyState(parent) {
  const t = TOKENS.light;
  const card = auto('Пустое состояние', 'VERTICAL', {
    parent: parent, fill: true, bg: t.surface, radius: 20, pt: 48, pb: 48, pl: 32, pr: 32,
    gap: 12, align: 'CENTER'
  });
  box(card, { name: 'Иконка', w: 56, h: 56, radius: 16, fill: t.cobaltSoft });
  label(card, 'Пока нет сертификатов', { font: state.fonts.display, size: 22, color: t.text });
  label(card, 'Пройдите курс до конца — документ появится здесь автоматически.', {
    font: state.fonts.body, size: 14, color: t.muted, width: 420, align: 'CENTER'
  });
  const actions = auto('Действия', 'HORIZONTAL', { parent: card, gap: 12, pt: 6 });
  btnInst(actions, 'Основная', 'Default', 'Перейти к каталогу');
  return card;
}

/* ------------------------------ экраны ---------------------------------- */

const DEMO_COURSES = [
  { title: 'Основы веб-разработки', author: 'Иван Преподаватель', level: 'Начальный', free: true },
  { title: 'Python для начинающих', author: 'Иван Преподаватель', level: 'Начальный', free: true },
  { title: 'UI/UX-дизайн: основы', author: 'Елена Миронова', level: 'Дизайн', free: false },
  { title: 'JavaScript и React', author: 'Дмитрий Карпов', level: 'Средний', free: false },
  { title: 'HTML и CSS с нуля', author: 'Дмитрий Карпов', level: 'Начальный', free: true },
  { title: 'Figma: прототипы и анимации', author: 'Елена Миронова', level: 'Дизайн', free: false }
];

const EDIT_SCREENS = [
  {
    key: 'landing', name: '01 · Главная',
    build: function (root, ctx) {
      bHeader(root, ctx);
      bHero(root, ctx);
      bStats(root, ctx, [
        ['4', 'типа тестов с автопроверкой'],
        ['500', 'участников на одном вебинаре'],
        ['6', 'разделов обучения в одном месте']
      ]);
      bFeatures(root, ctx);
      bSteps(root, ctx);
      bForm(root, ctx);
      bCta(root, ctx);
      bFooter(root, ctx);
    }
  },
  {
    key: 'login', name: '02 · Вход на платформу',
    build: function (root, ctx) { bAuthCard(root, ctx, 'login'); }
  },
  {
    key: 'register', name: '03 · Регистрация',
    build: function (root, ctx) { bAuthCard(root, ctx, 'register'); }
  },
  {
    key: 'cabinet', name: '04 · Личный кабинет',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Мой кабинет', function (main) {
        bAppTop(main, ctx);
        bTitle(main, 'Привет, Мария', 'Расписание, записи и тесты в одной среде.');
        bBanner(main);
        bStatRow(main, ctx, [
          ['Курсов в работе', '3', false],
          ['Средний прогресс', '85%', false],
          ['Курсов завершено', '3', true]
        ]);
        bSchedule(main, ctx);
        bCourseList(main, ctx, [
          ['Основы веб-разработки', 'Иван Преподаватель', '100%'],
          ['Python для начинающих', 'Иван Преподаватель', '75%'],
          ['UI/UX-дизайн: основы', 'Елена Миронова', '67%'],
          ['JavaScript и React', 'Дмитрий Карпов', '100%'],
          ['HTML и CSS с нуля', 'Дмитрий Карпов', '100%'],
          ['Figma: прототипы и анимации', 'Елена Миронова', '67%']
        ]);
      });
    }
  }
];

EDIT_SCREENS.push(
  {
    key: 'lesson', name: '05 · Урок (основной экран)',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Курсы и записи', function (main) {
        bAppTop(main, ctx);
        bTitle(main, 'Auto layout', 'Модуль 2 · Урок 4', '416 XP');
        bVideo(main, ctx);
        label(main, 'Защищённый HLS (AES-128) · с субтитрами', {
          font: state.fonts.body, size: 12, color: TOKENS.light.muted, fill: true
        });
        bNotes(main);
        const row = auto('Кнопки урока', 'HORIZONTAL', { parent: main, gap: 12 });
        btnInst(row, 'Контурная', 'Default', 'Отметить урок пройденным');
        bMaterials(main);
        bHomework(main);
      });
    }
  },
  {
    key: 'catalog', name: '06 · Каталог',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Курсы и записи', function (main) {
        bAppTop(main, ctx);
        bTitle(main, 'Каталог курсов', 'Все курсы платформы — от основ до практики.');
        bFilters(main, ctx);
        bCourseGrid(main, ctx, DEMO_COURSES);
      });
    }
  },
  {
    key: 'course', name: '07 · Карточка курса',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Курсы и записи', function (main) {
        bAppTop(main, ctx);
        bCourseHero(main, ctx);
        bProgram(main, [
          ['Введение в профессию', '3 урока'],
          ['Исследование и прототипы', '5 уроков'],
          ['Визуальный язык', '6 уроков'],
          ['Компоненты и авто-лейаут', '7 уроков'],
          ['Дизайн-система', '4 урока']
        ]);
      });
    }
  },
  {
    key: 'support', name: '08 · Поддержка',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Поддержка', function (main) {
        bAppTop(main, ctx);
        bTitle(main, 'Поддержка', 'Ответим в течение рабочего дня.');
        bForm(main, ctx);
      });
    }
  },
  {
    key: 'error', name: '09a · Ошибка входа',
    build: function (root, ctx) {
      const wrap = auto('Обёртка ошибки', 'VERTICAL', {
        parent: root, fill: true, pt: 60, pb: 60, pl: ctx.pad, pr: ctx.pad, gap: 16, align: 'CENTER'
      });
      bAlert(wrap, 'Неверный email или пароль');
      bAuthCard(wrap, ctx, 'login');
    }
  },
  {
    key: 'empty', name: '09b · Пустое состояние',
    build: function (root, ctx) {
      bAppShell(root, ctx, 'Сертификаты', function (main) {
        bAppTop(main, ctx);
        bTitle(main, 'Мои сертификаты', 'Документ появится, когда курс будет пройден.');
        bEmptyState(main);
      });
    }
  }
);

/* --------------------- сборка страниц с редактируемыми экранами ------------- */

async function buildEditableScreens(width, pageTitle) {
  const page = await newPage(pageTitle);
  const ctx = ctxOf(width);
  pageHeading(page, 'Экраны ' + width + ' px — редактируемые слои',
    EDIT_SCREENS.length + ' экранов · auto-layout, текстовые слои, инстансы компонентов со страницы 10');

  const cols = width >= 1200 ? 2 : (width >= 700 ? 3 : 4);
  const gapX = 80;
  const gapY = 120;
  const labelH = 44;
  const top = 200;
  const colX = [];
  for (let c = 0; c < cols; c++) colX.push(80 + c * (width + gapX));
  const colY = colX.map(function () { return top; });

  for (let i = 0; i < EDIT_SCREENS.length; i++) {
    const screen = EDIT_SCREENS[i];
    const c = i % cols;
    const x = colX[c];
    const y = colY[c];
    addText(page, screen.name, { font: state.fonts.bodySb, size: 15, color: '#14152E', x: x, y: y });
    addText(page, 'слои · ' + width + ' px', {
      font: state.fonts.mono, size: 11, color: '#5B5E78', x: x, y: y + 22
    });

    const root = auto(screen.name + ' — ' + width, 'VERTICAL', {
      parent: page, w: width, bg: TOKENS.light.bg
    });
    try {
      screen.build(root, ctx);
    } catch (e) {
      log(screen.name + ': ' + ((e && e.message) || e), 'err');
    }
    root.x = x;
    root.y = y + labelH;
    colY[c] = y + labelH + root.height + gapY;
  }
  log(pageTitle + ' — ' + EDIT_SCREENS.length + ' экранов');
  return page;
}

async function buildEditableAll() {
  await buildLibrary();
  await buildEditableScreens(1440, '11 · Экраны 1440 (слои)');
  await buildEditableScreens(768, '12 · Экраны 768 (слои)');
  await buildEditableScreens(375, '13 · Экраны 375 (слои)');
}

























