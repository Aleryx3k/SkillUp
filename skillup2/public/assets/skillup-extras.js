/**
 * Дополнения к интерфейсу SkillUp (без правки собранного бандла):
 *  - /catalog  — панель фильтров по категориям (направление, формат, уровень);
 *  - /profile  — блок смены аватара.
 * Скрипт подключается из public/index.html и работает поверх React-страниц:
 * перерисовки SPA отслеживаются интервалом, виджеты при необходимости пересоздаются.
 */
(function () {
  'use strict';

  var TOKEN_KEY = 'skillup_token';
  var STYLE_ID = 'sx-styles';
  var state = {
    courses: null,
    active: [],
    filtered: false
  };

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (error) { return ''; }
  }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function node(tag, className, html) {
    var element = document.createElement(tag);
    if (className) { element.className = className; }
    if (html !== undefined) { element.innerHTML = html; }
    return element;
  }

  function mainContainer() {
    return document.querySelector('main') || document.querySelector('#root > div') || null;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) { return; }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = ''
      + '.sx-panel,.sx-card{background:#fff;border:1px solid #DFE2F0;border-radius:16px;padding:14px 16px;margin:0 0 16px;'
      + 'font-family:"Golos Text",system-ui,Arial,sans-serif;color:#14152E;font-size:14px;line-height:1.5}'
      + '.sx-title{font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#5B5E78;margin:0 0 8px}'
      + '.sx-group{margin-bottom:10px}.sx-chips{display:flex;flex-wrap:wrap;gap:6px}'
      + '.sx-chip{border:1px solid #DFE2F0;background:#fff;border-radius:999px;padding:5px 11px;'
      + 'font:600 12.5px/1.2 "Golos Text",Arial,sans-serif;color:#14152E;cursor:pointer}'
      + '.sx-chip:hover{border-color:#B9C3FF}'
      + '.sx-chip[aria-pressed="true"]{background:#2F4BFF;border-color:#2F4BFF;color:#fff}'
      + '.sx-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-top:4px}'
      + '.sx-btn{border:1px solid #DFE2F0;background:#fff;border-radius:10px;padding:6px 11px;'
      + 'font:600 12.5px "Golos Text",Arial,sans-serif;cursor:pointer}'
      + '.sx-btn:hover{border-color:#B9C3FF}.sx-btn.sx-primary{background:#2F4BFF;border-color:#2F4BFF;color:#fff}'
      + '.sx-btn.sx-danger{color:#C2264B}.sx-muted{color:#5B5E78;font-size:12.5px}'
      + '.sx-avatar{width:104px;height:104px;border-radius:50%;background:#E8ECFF;color:#2F4BFF;display:grid;place-items:center;'
      + 'overflow:hidden;font:700 26px "Golos Text",Arial,sans-serif;border:3px solid #fff;'
      + 'box-shadow:0 10px 24px -16px rgba(20,21,46,.5)}'
      + '.sx-avatar img{width:100%;height:100%;object-fit:cover;display:block}'
      + '.sx-avatar.sx-drag{outline:3px dashed #2F4BFF;outline-offset:4px}'
      + '.sx-row{display:flex;flex-wrap:wrap;gap:16px;align-items:center}'
      + '.sx-status{font-size:13px;min-height:18px;margin:8px 0 0}'
      + '.sx-status.sx-ok{color:#0B5C41}.sx-status.sx-bad{color:#C2264B}';
    document.head.appendChild(style);
  }

  // ------------------------------------------------------------------ каталог

  function catalogGrid() {
    var anchors = document.querySelectorAll('main a[href^="/catalog/"]');
    if (!anchors.length) { return null; }
    var grid = anchors[0].parentElement;
    while (grid && grid.parentElement && grid.parentElement.children.length === 1) {
      grid = grid.parentElement;
    }
    return { grid: grid, anchors: anchors };
  }

  function cardOf(anchor, grid) {
    var current = anchor;
    while (current && current.parentElement && current.parentElement !== grid) {
      current = current.parentElement;
    }
    return current && current.parentElement === grid ? current : anchor;
  }

  function applyCatalogFilter() {
    var found = catalogGrid();
    if (!found) { return; }
    var map = state.courses || {};
    var active = state.active;
    var shown = 0;

    Array.prototype.forEach.call(found.anchors, function (anchor) {
      var id = (anchor.getAttribute('href') || '').split('/')[2] || '';
      var slugs = map[id] || [];
      var match = active.length === 0 || slugs.some(function (slug) { return active.indexOf(slug) >= 0; });
      var card = cardOf(anchor, found.grid);
      card.style.display = match ? '' : 'none';
      if (match) { shown++; }
    });

    var counter = document.querySelector('[data-sx="found"]');
    if (counter) { counter.textContent = 'Показано ' + shown + ' из ' + found.anchors.length; }
  }

  function renderCatalogPanel(panel, tree) {
    var groups = { DIRECTION: [], FORMAT: [], LEVEL: [] };
    tree.forEach(function (root) {
      if (!groups[root.kind]) { groups[root.kind] = []; }
      groups[root.kind].push(root);
    });
    var titles = { DIRECTION: 'Направление', FORMAT: 'Формат', LEVEL: 'Уровень' };

    var html = '<p class="sx-title">Фильтр по категориям</p>';
    Object.keys(titles).forEach(function (kind) {
      var roots = groups[kind] || [];
      if (!roots.length) { return; }
      html += '<div class="sx-group"><p class="sx-title">' + titles[kind] + '</p><div class="sx-chips">';
      roots.forEach(function (root) {
        html += '<button class="sx-chip" type="button" data-slug="' + esc(root.slug) + '" aria-pressed="false">' + esc(root.name) + '</button>';
        (root.children || []).forEach(function (child) {
          html += '<button class="sx-chip" type="button" data-slug="' + esc(child.slug) + '" aria-pressed="false">' + esc(root.name) + ' · ' + esc(child.name) + '</button>';
        });
      });
      html += '</div></div>';
    });
    html += '<div class="sx-bar"><span class="sx-muted" data-sx="found">Показано всех</span>'
      + '<button class="sx-btn" type="button" data-sx="reset">Сбросить фильтры</button></div>';
    panel.innerHTML = html;

    panel.addEventListener('click', function (event) {
      var chip = event.target.closest('.sx-chip');
      if (chip) {
        var slug = chip.getAttribute('data-slug');
        var index = state.active.indexOf(slug);
        if (index >= 0) { state.active.splice(index, 1); } else { state.active.push(slug); }
        chip.setAttribute('aria-pressed', index >= 0 ? 'false' : 'true');
        state.filtered = state.active.length > 0;
        applyCatalogFilter();
        return;
      }
      if (event.target.closest('[data-sx="reset"]')) {
        state.active = [];
        state.filtered = false;
        panel.querySelectorAll('.sx-chip').forEach(function (item) { item.setAttribute('aria-pressed', 'false'); });
        applyCatalogFilter();
      }
    });
  }

  function mountCatalog() {
    var container = mainContainer();
    if (!container) { return; }
    var panel = container.querySelector('[data-sx="catalog"]');
    if (!panel) {
      panel = node('section', 'sx-panel');
      panel.setAttribute('data-sx', 'catalog');
      panel.innerHTML = '<p class="sx-muted">Загружаем категории…</p>';
      container.insertBefore(panel, container.firstChild);
    }
    if (state.courses) { applyCatalogFilter(); }

    fetch('/v1/public/categories', { headers: { Accept: 'application/json' } })
      .then(function (response) { return response.json(); })
      .then(function (tree) {
        if (!Array.isArray(tree)) { throw new Error('categories'); }
        renderCatalogPanel(panel, tree);
        return fetch('/v1/public/courses', { headers: { Accept: 'application/json' } });
      })
      .then(function (response) { return response.json(); })
      .then(function (list) {
        if (!Array.isArray(list)) { throw new Error('courses'); }
        var map = {};
        list.forEach(function (course) {
          map[course.id] = (course.categories || []).map(function (category) { return category.slug; });
        });
        state.courses = map;
        applyCatalogFilter();
      })
      .catch(function () {
        if (panel) { panel.innerHTML = '<p class="sx-muted">Фильтры недоступны: нет ответа API.</p>'; }
      });
  }

  // ------------------------------------------------------------------ профиль

  var MAX_AVATAR = 2 * 1024 * 1024;
  var AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

  function say(card, text, ok) {
    var status = card.querySelector('[data-sx="status"]');
    if (!status) { return; }
    status.textContent = text;
    status.className = 'sx-status ' + (ok === true ? 'sx-ok' : (ok === false ? 'sx-bad' : ''));
  }

  function api(path, options) {
    var opts = options || {};
    opts.headers = Object.assign({ Accept: 'application/json', Authorization: 'Bearer ' + token() }, opts.headers || {});
    return fetch(path, opts).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok) { throw new Error(body.error || ('HTTP ' + response.status)); }
        return body;
      });
    });
  }

  function renderProfile(card, profile) {
    var avatar = card.querySelector('[data-sx="avatar"]');
    if (avatar) {
      avatar.innerHTML = '';
      if (profile.avatarUrl) {
        var image = document.createElement('img');
        image.src = profile.avatarUrl;
        image.alt = 'Аватар профиля';
        avatar.appendChild(image);
      } else {
        var parts = String(profile.fullName || 'S').trim().split(/\s+/);
        avatar.textContent = ((parts[0] || 'S').charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
      }
    }
    var link = card.querySelector('[data-sx="link"]');
    if (link) {
      if (profile.avatarUrl) { link.href = profile.avatarUrl; link.hidden = false; } else { link.hidden = true; }
    }
    card.setAttribute('data-sx-loaded', '1');
  }

  function uploadAvatar(card, file) {
    if (!file) { return; }
    if (AVATAR_TYPES.indexOf(file.type) < 0) { say(card, 'Нужен PNG, JPEG или WebP', false); return; }
    if (file.size > MAX_AVATAR) { say(card, 'Файл больше 2 МБ', false); return; }
    var data = new FormData();
    data.append('avatar', file);
    say(card, 'Загружаем…');
    api('/v1/auth/me/avatar', { method: 'POST', body: data })
      .then(function (profile) { renderProfile(card, profile); say(card, 'Аватар обновлён', true); })
      .catch(function (error) { say(card, 'Ошибка: ' + error.message, false); });
  }

  function bindProfile(card) {
    var input = card.querySelector('[data-sx="file"]');
    var pick = card.querySelector('[data-sx="pick"]');
    var remove = card.querySelector('[data-sx="remove"]');
    var avatar = card.querySelector('[data-sx="avatar"]');

    if (pick && input) {
      pick.addEventListener('click', function () { input.click(); });
      input.addEventListener('change', function () {
        uploadAvatar(card, input.files && input.files[0]);
        input.value = '';
      });
    }
    if (remove) {
      remove.addEventListener('click', function () {
        say(card, 'Удаляем…');
        api('/v1/auth/me/avatar', { method: 'DELETE' })
          .then(function (profile) { renderProfile(card, profile); say(card, 'Аватар удалён', true); })
          .catch(function (error) { say(card, 'Ошибка: ' + error.message, false); });
      });
    }
    if (avatar) {
      ['dragenter', 'dragover'].forEach(function (name) {
        avatar.addEventListener(name, function (event) { event.preventDefault(); avatar.classList.add('sx-drag'); });
      });
      ['dragleave', 'drop'].forEach(function (name) {
        avatar.addEventListener(name, function (event) { event.preventDefault(); avatar.classList.remove('sx-drag'); });
      });
      avatar.addEventListener('drop', function (event) {
        var files = event.dataTransfer ? event.dataTransfer.files : null;
        uploadAvatar(card, files && files[0]);
      });
    }
  }

  function mountProfile() {
    var container = mainContainer();
    if (!container) { return; }
    var card = container.querySelector('[data-sx="profile"]');
    if (!card) {
      card = node('section', 'sx-card');
      card.setAttribute('data-sx', 'profile');
      card.innerHTML = '<p class="sx-title">Аватар профиля</p>'
        + '<div class="sx-row">'
        + '<div class="sx-avatar" data-sx="avatar">?</div>'
        + '<div><div class="sx-row" style="gap:8px">'
        + '<button class="sx-btn sx-primary" type="button" data-sx="pick">Выбрать файл</button>'
        + '<button class="sx-btn sx-danger" type="button" data-sx="remove">Удалить</button>'
        + '<a class="sx-muted" data-sx="link" href="#" target="_blank" rel="noopener" hidden>открыть файл</a>'
        + '</div>'
        + '<p class="sx-muted" style="margin:8px 0 0">PNG, JPEG или WebP до 2 МБ. Файл можно перетащить на аватар.</p>'
        + '<p class="sx-status" data-sx="status"></p>'
        + '</div></div>'
        + '<input type="file" accept="image/png,image/jpeg,image/webp" data-sx="file" hidden>';
      container.insertBefore(card, container.firstChild);
      bindProfile(card);
    }

    if (!token()) {
      say(card, 'Войдите в систему, чтобы менять аватар', false);
      return;
    }
    api('/v1/auth/me')
      .then(function (profile) { renderProfile(card, profile); })
      .catch(function (error) { say(card, 'Профиль недоступен: ' + error.message, false); });
  }

  // ------------------------------------------------------------------ маршруты SPA

  var lastPath = null;

  function tick() {
    injectStyles();
    var path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';

    if (path !== lastPath) {
      state.active = [];
      state.filtered = false;
      lastPath = path;
    }

    // Нативные фильтры направлений теперь встроены в React-страницы /catalog и /courses.
    if (false && path === '/catalog') {
      if (!document.querySelector('[data-sx="catalog"]')) {
        mountCatalog();
      } else if (state.courses && state.filtered) {
        applyCatalogFilter();
      }
    } else if (path === '/profile') {
      if (!document.querySelector('[data-sx="profile"]')) {
        mountProfile();
      }
    }
  }

  window.addEventListener('popstate', function () { window.setTimeout(tick, 60); });
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () {
      var result = original.apply(this, arguments);
      window.setTimeout(tick, 80);
      return result;
    };
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tick);
  } else {
    tick();
  }
  window.setInterval(tick, 900);

})();
