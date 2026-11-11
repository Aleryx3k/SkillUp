/*
 * SkillUp WebRTC — встроенный медиа-движок вебинаров поверх skillup:ws.
 * Работает полностью автономно (OpenServer / локальная сеть / VPS в РФ) без зарубежных сервисов,
 * реализует совместимый интерфейс window.JitsiMeetExternalAPI для собранного React-бандла.
 */
(function () {
  'use strict';

  var STYLE_ID = 'skillup-webrtc-styles';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.sk-rtc-root{position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:radial-gradient(circle at 18% 0%,#1a224d 0%,#0b0d1b 68%);color:#eef2ff;font-family:"Golos Text",system-ui,-apple-system,sans-serif;overflow:hidden;user-select:none}',
      '.sk-rtc-root *{box-sizing:border-box}',
      '.sk-rtc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:rgba(11,13,27,.76);backdrop-filter:blur(10px);border-bottom:1px solid rgba(148,163,184,.16);z-index:4;flex-shrink:0;flex-wrap:wrap}',
      '.sk-rtc-top-l,.sk-rtc-top-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sk-rtc-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(255,255,255,.08);color:#e2e8f0;border:1px solid rgba(255,255,255,.1)}',
      '.sk-rtc-pill.ok{background:rgba(16,185,129,.16);border-color:rgba(16,185,129,.35);color:#6ee7b7}',
      '.sk-rtc-pill.warn{background:rgba(245,158,11,.16);border-color:rgba(245,158,11,.35);color:#fcd34d}',
      '.sk-rtc-pill.err{background:rgba(239,68,68,.18);border-color:rgba(239,68,68,.4);color:#fca5a5}',
      '.sk-rtc-pill.live{background:rgba(216,27,122,.22);border-color:rgba(216,27,122,.5);color:#f9a8d4}',
      '.sk-rtc-dot{width:7px;height:7px;border-radius:50%;background:currentColor;flex-shrink:0}',
      '.sk-rtc-dot.pulse{animation:skRtcPulse 1.5s ease-in-out infinite}',
      '@keyframes skRtcPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}',
      '.sk-rtc-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;font-size:12px;line-height:1.4;border-bottom:1px solid rgba(255,255,255,.1);z-index:4;flex-shrink:0;flex-wrap:wrap}',
      '.sk-rtc-banner.warn{background:rgba(245,158,11,.16);color:#fde68a}',
      '.sk-rtc-banner.info{background:rgba(47,75,255,.22);color:#dbeafe}',
      '.sk-rtc-banner.ok{background:rgba(16,185,129,.18);color:#d1fae5}',
      '.sk-rtc-banner.err{background:rgba(239,68,68,.2);color:#fee2e2}',
      '.sk-rtc-banner-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sk-rtc-body{position:relative;flex:1 1 auto;min-height:0;display:flex;overflow:hidden}',
      '.sk-rtc-stage{flex:1 1 auto;min-width:0;min-height:0;padding:12px;display:flex;flex-direction:column;gap:10px;position:relative}',
      '.sk-rtc-main{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}',
      '.sk-rtc-strip{display:flex;gap:10px;height:122px;flex-shrink:0;overflow-x:auto;padding-bottom:2px}',
      '.sk-rtc-tile{position:relative;width:100%;height:100%;border-radius:12px;overflow:hidden;background:#060813;border:1px solid rgba(148,163,184,.18);display:flex;align-items:center;justify-content:center;cursor:pointer}',
      '.sk-rtc-strip .sk-rtc-tile{width:210px;min-width:180px;height:100%;flex-shrink:0}',
      '.sk-rtc-tile.pinned{border-color:#5b74ff;box-shadow:0 0 0 1px #5b74ff}',
      '.sk-rtc-tile video{width:100%;height:100%;object-fit:contain;display:block;background:#050711}',
      '.sk-rtc-tile.mirror video{transform:scaleX(-1)}',
      '.sk-rtc-tile-tag{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;background:rgba(6,8,19,.76);backdrop-filter:blur(6px);color:#f8fafc;font-size:12px;font-weight:600;border:1px solid rgba(255,255,255,.12);max-width:calc(100% - 20px)}',
      '.sk-rtc-tile-tag span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.sk-rtc-unblock{position:absolute;z-index:3;padding:10px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(47,75,255,.92);color:#fff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,.45)}',
      '.sk-rtc-unblock:hover{background:#405cff}',
      '.sk-rtc-empty{margin:auto;max-width:520px;text-align:center;padding:24px 22px;border-radius:16px;background:rgba(20,24,48,.78);border:1px solid rgba(148,163,184,.2);backdrop-filter:blur(10px)}',
      '.sk-rtc-empty h3{margin:0 0 8px;font-size:18px;font-weight:700;color:#fff}',
      '.sk-rtc-empty p{margin:0 0 16px;font-size:13px;line-height:1.55;color:#cbd5e1}',
      '.sk-rtc-empty-acts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}',
      '.sk-rtc-audio-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;background:radial-gradient(circle at center,#1d2658 0%,#090c1a 72%);border-radius:12px;border:1px solid rgba(148,163,184,.2)}',
      '.sk-rtc-avatar-ring{width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#2f4bff,#d81b7a);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;color:#fff;box-shadow:0 0 0 8px rgba(47,75,255,.22);animation:skRtcSpeak 2s ease-in-out infinite}',
      '@keyframes skRtcSpeak{0%,100%{box-shadow:0 0 0 6px rgba(47,75,255,.22)}50%{box-shadow:0 0 0 14px rgba(216,27,122,.2)}}',
      '.sk-rtc-drawer{width:280px;max-width:85%;background:rgba(15,18,38,.96);border-left:1px solid rgba(148,163,184,.2);display:flex;flex-direction:column;z-index:5;flex-shrink:0}',
      '.sk-rtc-drawer-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(148,163,184,.16);font-size:13px;font-weight:700}',
      '.sk-rtc-drawer-bd{flex:1 1 auto;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}',
      '.sk-rtc-drawer-sec{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#94a3b8;margin-top:4px}',
      '.sk-rtc-peer-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);font-size:12px}',
      '.sk-rtc-peer-meta{min-width:0;display:flex;flex-direction:column;gap:2px}',
      '.sk-rtc-peer-meta strong{color:#f8fafc;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.sk-rtc-peer-meta small{color:#94a3b8;font-size:11px}',
      '.sk-rtc-dock{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:rgba(11,13,27,.86);backdrop-filter:blur(10px);border-top:1px solid rgba(148,163,184,.16);z-index:4;flex-shrink:0;flex-wrap:wrap}',
      '.sk-rtc-dock-grp{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sk-rtc-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#f8fafc;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s,transform .12s;font-family:inherit}',
      '.sk-rtc-btn:hover:not(:disabled){background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.28)}',
      '.sk-rtc-btn:active:not(:disabled){transform:scale(.97)}',
      '.sk-rtc-btn:disabled{opacity:.48;cursor:not-allowed}',
      '.sk-rtc-btn.sm{padding:5px 10px;font-size:11.5px;border-radius:8px}',
      '.sk-rtc-btn.primary{background:#2f4bff;border-color:#4b64ff;color:#fff}',
      '.sk-rtc-btn.primary:hover:not(:disabled){background:#3c57ff}',
      '.sk-rtc-btn.active{background:rgba(16,185,129,.22);border-color:rgba(16,185,129,.55);color:#6ee7b7}',
      '.sk-rtc-btn.danger{background:rgba(239,68,68,.22);border-color:rgba(239,68,68,.55);color:#fca5a5}',
      '.sk-rtc-btn.warn{background:rgba(245,158,11,.24);border-color:rgba(245,158,11,.6);color:#fde68a}',
      '.sk-rtc-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#f59e0b;color:#111827;font-size:11px;font-weight:800}',
      '.sk-rtc-vol{display:inline-flex;align-items:center;gap:6px;padding:0 6px}',
      '.sk-rtc-vol input[type=range]{width:76px;accent-color:#5b74ff;cursor:pointer}',
      '.sk-rtc-audio-bin{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;opacity:0}',
      '@media (max-width:640px){.sk-rtc-btn{padding:7px 10px;font-size:12px}.sk-rtc-strip{height:96px}.sk-rtc-vol input[type=range]{width:54px}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function iconSvg(kind) {
    var map = {
      mic: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
      micOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
      cam: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
      screen: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
      hand: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v6"/><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
      rec: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7"/></svg>',
      users: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      fs: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
      vol: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
    };
    return map[kind] || '';
  }

  function makeIconSpan(kind) {
    var s = el('span');
    s.style.display = 'inline-flex';
    s.style.alignItems = 'center';
    s.innerHTML = iconSvg(kind);
    return s;
  }

  function peerNum(id) {
    var m = String(id || '').match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.floor(sec));
    var mm = String(Math.floor(s / 60)).padStart(2, '0');
    var ss = String(s % 60).padStart(2, '0');
    return mm + ':' + ss;
  }

  function translateDeviceError(err) {
    var name = (err && err.name) || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Доступ к устройству или экрану отклонён в браузере.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'Камера или микрофон не найдены на этом устройстве.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Устройство занято другой программой.';
    }
    if (!window.isSecureContext) {
      return 'Для захвата камеры, микрофона и экрана браузер требует HTTPS или адрес http://localhost.';
    }
    return (err && err.message) ? err.message : 'Не удалось получить доступ к медиапотоку.';
  }

  function getAuthToken() {
    try {
      return localStorage.getItem('skillup_token') || '';
    } catch (e) {
      return '';
    }
  }

  function findWebinarIdFromUrl() {
    var m = window.location.pathname.match(/\/webinars\/([0-9a-f-]{8,64})/i);
    return m ? m[1] : null;
  }

  function initials(name) {
    var parts = String(name || 'С').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name || 'С').slice(0, 2).toUpperCase();
  }

  function SkillUpWebinarAPI(domain, options) {
    injectStyles();
    this.domain = domain;
    this.options = options || {};
    this.roomName = String(this.options.roomName || '');
    this.displayName = String((this.options.userInfo && this.options.userInfo.displayName) || 'Участник');
    this.parentNode = this.options.parentNode || null;
    this.listeners = {};
    this.disposed = false;
    this.explicitClose = false;

    this.wsPort = String(window.SKILLUP_WS_PORT || '5002');
    this.wsUrlIndex = 0;
    this.wsReconnectAttempt = 0;
    this.wsReconnectTimer = null;
    this.wsPingTimer = null;
    this.ws = null;
    this.wsState = 'connecting'; // connecting | open | failed | banned
    this.wsEverOpened = false;

    var toolbar = (this.options.interfaceConfigOverwrite && this.options.interfaceConfigOverwrite.TOOLBAR_BUTTONS) || [];
    this.hintModerator = toolbar.indexOf('desktop') !== -1 || toolbar.indexOf('recording') !== -1;

    this.selfId = null;
    this.userId = null;
    this.moderator = this.hintModerator;
    this.canPublish = this.hintModerator;
    this.hasRaisedHand = false;
    this.iceServers = [];

    // Активные локальные медиапотоки
    this.camStream = null;
    this.micStream = null;
    this.screenStream = null;
    this.micMuted = false;

    // Участники и их RTCPeerConnection
    // peerId -> { peerId, userId, name, role, moderator, canPublish, media, pc, polite, makingOffer, ignoreOffer, pendingCandidates, queue, iceState, dc, remoteStreams: Map<id, {stream, audioEl?}> }
    this.peers = new Map();
    this.hands = new Set();
    this.speakers = new Set();

    // Воспроизведение и раскладка
    this.pinnedTileKey = null;
    this.remoteMuted = false;
    this.remoteVolume = 0.9;
    this.autoplayBlocked = false;
    this.drawerOpen = false;
    this.banner = null; // { kind: 'info'|'warn'|'ok'|'err', text, persist?, actionLabel?, onAction? }

    // Запись эфира
    this.recorder = null;
    this.recChunks = [];
    this.recStartedAt = 0;
    this.recTimer = null;
    this.recCanvasTimer = null;
    // Индикаторы в тулбаре, обновляемые без перерисовки всего дока
    this.recLabelNode = null;
    this.recAudioCtx = null;
    this.pendingRecBlob = null;
    this.uploadingRec = false;

    // Постоянные DOM-узлы видео/аудио (ключ -> { el, streamId })
    this.videoElements = new Map();
    this.audioElements = new Map();

    this._buildDom();
    if (!window.isSecureContext && this.canPublish) {
      this.banner = {
        kind: 'warn',
        persist: true,
        text: 'Сайт открыт по HTTP без localhost: браузер разрешит просмотр эфира, но для камеры/микрофона/экрана откройте страницу по HTTPS или http://localhost.'
      };
    }
    this._renderAll();
    this._connectWs();

    this._onOnline = this._handleOnline.bind(this);
    this._onVis = this._handleVisibility.bind(this);
    window.addEventListener('online', this._onOnline);
    document.addEventListener('visibilitychange', this._onVis);
  }

  SkillUpWebinarAPI.prototype.addListener = function (event, fn) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
  };

  SkillUpWebinarAPI.prototype.removeListener = function (event, fn) {
    var list = this.listeners[event];
    if (!list) return;
    this.listeners[event] = list.filter(function (f) { return f !== fn; });
  };

  SkillUpWebinarAPI.prototype._emit = function (event, data) {
    var list = this.listeners[event] || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](data); } catch (e) {}
    }
  };

  SkillUpWebinarAPI.prototype.executeCommand = function (cmd) {
    if (this.disposed) return;
    if (cmd === 'toggleAudio') this.toggleMic();
    else if (cmd === 'toggleVideo') this.toggleCamera();
    else if (cmd === 'toggleShareScreen') this.toggleScreen();
    else if (cmd === 'toggleRaiseHand') this.toggleHand();
    else if (cmd === 'hangup') this.dispose();
  };

  SkillUpWebinarAPI.prototype.dispose = function () {
    if (this.disposed) return;
    this.disposed = true;
    this.explicitClose = true;
    window.removeEventListener('online', this._onOnline);
    document.removeEventListener('visibilitychange', this._onVis);
    clearTimeout(this.wsReconnectTimer);
    clearInterval(this.wsPingTimer);
    this._stopRecording(true);
    this._stopAllLocalMedia(true);

    var self = this;
    this.peers.forEach(function (peer) {
      self._cleanupPeerConnection(peer);
    });
    this.peers.clear();
    this.videoElements.clear();
    this.audioElements.clear();

    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }
    if (this.parentNode && this.root && this.root.parentNode === this.parentNode) {
      this.parentNode.removeChild(this.root);
    }
  };

  // ------------------------------------------------------------------ WebSocket и сигналинг

  SkillUpWebinarAPI.prototype._wsCandidateUrls = function () {
    if (window.location.protocol === 'https:') {
      return [
        'wss://' + window.location.hostname + ':' + this.wsPort + '/ws',
        'wss://' + window.location.host + '/ws'
      ];
    }
    return ['ws://' + window.location.hostname + ':' + this.wsPort + '/ws'];
  };

  SkillUpWebinarAPI.prototype._handleOnline = function () {
    if (!this.disposed && this.wsState !== 'banned' && (!this.ws || this.ws.readyState > 1)) {
      this.wsReconnectAttempt = 0;
      this._connectWs();
    }
  };

  SkillUpWebinarAPI.prototype._handleVisibility = function () {
    if (document.visibilityState === 'visible') this._handleOnline();
  };

  SkillUpWebinarAPI.prototype._connectWs = function () {
    if (this.disposed || this.explicitClose || this.wsState === 'banned') return;
    clearTimeout(this.wsReconnectTimer);
    this.wsReconnectTimer = null;

    var urls = this._wsCandidateUrls();
    var url = urls[this.wsUrlIndex % urls.length];
    this.wsState = 'connecting';
    this._renderHeaderAndBanner();

    var ws;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      this.wsState = 'failed';
      this._scheduleReconnect(false);
      this._renderAll();
      return;
    }

    var self = this;
    var openedThisSocket = false;
    this.ws = ws;

    ws.onopen = function () {
      if (self.ws !== ws || self.disposed) return;
      openedThisSocket = true;
      self.wsEverOpened = true;
      self.wsReconnectAttempt = 0;
      self.wsState = 'open';
      self._sendWs({
        type: 'join',
        kind: 'rtc',
        room: self.roomName,
        name: self.displayName,
        token: getAuthToken() || undefined
      });
      clearInterval(self.wsPingTimer);
      self.wsPingTimer = setInterval(function () {
        if (self.ws && self.ws.readyState === 1 && self.selfId) {
          self._sendWs({ type: 'ping', room: self.roomName });
        }
      }, 20000);
      self._renderHeaderAndBanner();
    };

    ws.onmessage = function (ev) {
      if (self.ws !== ws || self.disposed) return;
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg && typeof msg === 'object') self._onWsMessage(msg);
    };

    ws.onerror = function () {
      if (self.ws !== ws) return;
      if (!openedThisSocket && urls.length > 1) {
        self.wsUrlIndex = (self.wsUrlIndex + 1) % urls.length;
      }
    };

    ws.onclose = function () {
      if (self.ws !== ws) return;
      clearInterval(self.wsPingTimer);
      self.peers.forEach(function (peer) {
        self._cleanupPeerConnection(peer);
      });
      self.peers.clear();
      if (self.explicitClose || self.disposed || self.wsState === 'banned') {
        self._renderAll();
        return;
      }
      self.wsState = openedThisSocket ? 'connecting' : 'failed';
      self._renderAll();
      self._scheduleReconnect(openedThisSocket);
    };
  };

  SkillUpWebinarAPI.prototype._scheduleReconnect = function (quickAlternate) {
    if (this.disposed || this.explicitClose || this.wsState === 'banned' || this.wsReconnectTimer) return;
    var self = this;
    var urls = this._wsCandidateUrls();
    var delay;
    if (!quickAlternate && this.wsUrlIndex > 0 && urls.length > 1 && this.wsReconnectAttempt === 0) {
      delay = 150;
    } else {
      delay = Math.min(12000, 900 * Math.pow(1.6, this.wsReconnectAttempt));
      this.wsReconnectAttempt += 1;
    }
    this.wsReconnectTimer = setTimeout(function () {
      self.wsReconnectTimer = null;
      self._connectWs();
    }, delay);
  };

  SkillUpWebinarAPI.prototype._sendWs = function (payload) {
    if (this.ws && this.ws.readyState === 1) {
      try {
        this.ws.send(JSON.stringify(payload));
        return true;
      } catch (e) {}
    }
    return false;
  };

  SkillUpWebinarAPI.prototype._onWsMessage = function (msg) {
    var type = msg.type;
    if (type === 'rtc-welcome') {
      this._handleWelcome(msg);
    } else if (type === 'rtc-peer-joined') {
      this._handlePeerJoined(msg.peer);
    } else if (type === 'rtc-peer-left') {
      this._handlePeerLeft(msg.peerId);
    } else if (type === 'rtc-media') {
      this._handlePeerMedia(msg);
    } else if (type === 'rtc-offer' || type === 'rtc-answer' || type === 'rtc-ice' || type === 'rtc-request') {
      this._handleRtcSignal(msg);
    } else if (type === 'hand') {
      if (msg.from) {
        if (msg.raised) this.hands.add(String(msg.from));
        else this.hands.delete(String(msg.from));
        if (String(msg.from) === String(this.userId)) {
          this.hasRaisedHand = !!msg.raised;
        }
        this._renderAll();
      }
    } else if (type === 'floor') {
      this._handleFloor(msg);
    } else if (type === 'mod') {
      if (msg.action === 'ban' && msg.target && String(msg.target) === String(this.userId)) {
        this.wsState = 'banned';
        this.explicitClose = true;
        this._stopAllLocalMedia(true);
        this._setBanner('err', 'Вы отключены ведущим от вебинара.', true);
        if (this.ws) try { this.ws.close(); } catch (e) {}
        this._renderAll();
      }
    } else if (type === 'error' && msg.text) {
      this._setBanner('warn', msg.text);
      if (/отключен|доступа|войдите|недействителен/i.test(msg.text)) {
        this.wsState = 'banned';
        this.explicitClose = true;
      }
      this._renderAll();
    }
  };

  SkillUpWebinarAPI.prototype._handleWelcome = function (msg) {
    var self = this;
    this.selfId = msg.selfId;
    this.userId = msg.userId || null;
    this.moderator = !!msg.moderator;
    this.canPublish = !!msg.canPublish;
    this.iceServers = Array.isArray(msg.iceServers) ? msg.iceServers : [];
    this.hands = new Set(Array.isArray(msg.hands) ? msg.hands.map(String) : []);
    this.speakers = new Set(Array.isArray(msg.speakers) ? msg.speakers.map(String) : []);
    this.hasRaisedHand = !!(this.userId && this.hands.has(String(this.userId)));

    // Сбросить старых пиров при переподключении
    this.peers.forEach(function (peer) {
      self._cleanupPeerConnection(peer);
    });
    this.peers.clear();

    var list = Array.isArray(msg.peers) ? msg.peers : [];
    for (var i = 0; i < list.length; i++) {
      var info = list[i];
      if (!info || !info.peerId || info.peerId === this.selfId) continue;
      this.peers.set(info.peerId, this._makePeerRecord(info));
    }
    this._syncPeers();
    this._broadcastLocalMediaState();
    this._emit('videoConferenceJoined', { roomName: this.roomName, id: this.selfId });
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype._handlePeerJoined = function (info) {
    if (!info || !info.peerId || info.peerId === this.selfId) return;
    var existing = this.peers.get(info.peerId);
    if (existing) this._cleanupPeerConnection(existing);
    var rec = this._makePeerRecord(info);
    this.peers.set(info.peerId, rec);
    this._syncPeers();
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype._handlePeerLeft = function (peerId) {
    var peer = this.peers.get(peerId);
    if (!peer) return;
    this._cleanupPeerConnection(peer);
    this.peers.delete(peerId);
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype._handlePeerMedia = function (msg) {
    var peer = this.peers.get(msg.peerId);
    if (!peer) return;
    var prevMedia = peer.media || {};
    peer.canPublish = !!msg.canPublish;
    peer.media = msg.media || { cam: false, mic: false, screen: false };

    // Мгновенно убрать остановленный видеопоток, не дожидаясь RTCP таймаута
    if (prevMedia.camStreamId && !peer.media.cam) {
      this._removeRemoteStreamById(peer, prevMedia.camStreamId);
    }
    if (prevMedia.screenStreamId && !peer.media.screen) {
      this._removeRemoteStreamById(peer, prevMedia.screenStreamId);
    }
    if (!peer.media.cam && !peer.media.screen) {
      peer.remoteStreams.forEach(function (entry, sid) {
        if (entry.stream.getVideoTracks().length > 0 && entry.stream.getAudioTracks().length === 0) {
          peer.remoteStreams.delete(sid);
        }
      });
    }
    this._syncPeers();
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype._handleFloor = function (msg) {
    if (Array.isArray(msg.speakers)) {
      this.speakers = new Set(msg.speakers.map(String));
    }
    var target = String(msg.to || '');
    if (target) this.hands.delete(target);

    if (this.userId && target === String(this.userId)) {
      this.hasRaisedHand = false;
      var nextPublish = this.moderator || !!msg.granted;
      if (this.canPublish !== nextPublish) {
        this.canPublish = nextPublish;
        if (!this.canPublish) {
          this._stopAllLocalMedia(true);
          this._setBanner('info', 'Доступ к микрофону и камере завершён ведущим.');
        } else {
          this._setBanner('ok', 'Ведущий дал вам слово — можно включить микрофон или камеру.');
        }
      }
    }

    this.peers.forEach(function (peer) {
      if (peer.userId && String(peer.userId) === target) {
        peer.canPublish = peer.moderator || !!msg.granted;
        if (!peer.canPublish) {
          peer.media = { cam: false, mic: false, screen: false };
          peer.remoteStreams.clear();
        }
      }
    });

    this._syncPeers();
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype._makePeerRecord = function (info) {
    return {
      peerId: info.peerId,
      userId: info.userId || null,
      name: info.name || 'Участник',
      role: info.role || 'STUDENT',
      moderator: !!info.moderator,
      canPublish: !!info.canPublish,
      media: info.media || { cam: false, mic: false, screen: false },
      pc: null,
      polite: peerNum(this.selfId) > peerNum(info.peerId),
      makingOffer: false,
      ignoreOffer: false,
      needsRenegotiate: false,
      pendingCandidates: [],
      queue: Promise.resolve(),
      senders: { mic: null, cam: null, screen: null, screenAudio: null },
      iceState: 'new',
      dc: null,
      remoteStreams: new Map()
    };
  };

  // ------------------------------------------------------------------ RTCPeerConnection (Perfect Negotiation)

  SkillUpWebinarAPI.prototype._needsConnection = function (peer) {
    return !!(this.canPublish || peer.canPublish);
  };

  SkillUpWebinarAPI.prototype._syncPeers = function () {
    var self = this;
    this.peers.forEach(function (peer) {
      if (self._needsConnection(peer)) {
        if (!peer.pc) self._ensurePeerConnection(peer);
        self._syncLocalTracksToPeer(peer);
      } else if (peer.pc) {
        self._cleanupPeerConnection(peer);
      }
    });
  };

  SkillUpWebinarAPI.prototype._cleanupPeerConnection = function (peer) {
    if (peer.dc) {
      try { peer.dc.close(); } catch (e) {}
      peer.dc = null;
    }
    if (peer.pc) {
      peer.pc.onicecandidate = null;
      peer.pc.onnegotiationneeded = null;
      peer.pc.oniceconnectionstatechange = null;
      peer.pc.ontrack = null;
      peer.pc.ondatachannel = null;
      try { peer.pc.close(); } catch (e) {}
      peer.pc = null;
    }
    peer.senders = { mic: null, cam: null, screen: null, screenAudio: null };
    peer.pendingCandidates = [];
    peer.makingOffer = false;
    peer.ignoreOffer = false;
    peer.iceState = 'new';
    peer.remoteStreams.clear();
  };

  SkillUpWebinarAPI.prototype._ensurePeerConnection = function (peer) {
    if (peer.pc || typeof RTCPeerConnection === 'undefined') return peer.pc;
    var self = this;
    var pc = new RTCPeerConnection({
      iceServers: this.iceServers.length ? this.iceServers : [{ urls: ['stun:stun.sipnet.ru:3478', 'stun:stun.zadarma.com:3478'] }]
    });
    peer.pc = pc;

    // Невежливая сторона открывает лёгкий канал данных, чтобы ICE установился сразу даже без активной камеры
    if (!peer.polite) {
      try {
        var dc = pc.createDataChannel('meta');
        peer.dc = dc;
      } catch (e) {}
    } else {
      pc.ondatachannel = function (ev) {
        peer.dc = ev.channel;
      };
    }

    pc.onicecandidate = function (ev) {
      if (peer.pc !== pc) return;
      self._sendWs({
        type: 'rtc-ice',
        room: self.roomName,
        to: peer.peerId,
        candidate: ev.candidate ? ev.candidate.toJSON() : null
      });
    };

    pc.oniceconnectionstatechange = function () {
      if (peer.pc !== pc) return;
      peer.iceState = pc.iceConnectionState || 'new';
      if (peer.iceState === 'failed' && !peer.polite && typeof pc.restartIce === 'function') {
        try { pc.restartIce(); } catch (e) {}
      }
      self._renderStageAndDrawer();
    };

    pc.ontrack = function (ev) {
      if (peer.pc !== pc) return;
      var track = ev.track;
      var stream = (ev.streams && ev.streams[0]) || new MediaStream([track]);
      if (!peer.remoteStreams.has(stream.id)) {
        peer.remoteStreams.set(stream.id, { stream: stream });
      }
      track.onended = function () {
        if (!stream.getTracks().some(function (t) { return t.readyState === 'live'; })) {
          peer.remoteStreams.delete(stream.id);
          self._renderStageAndDrawer();
        }
      };
      stream.onremovetrack = function () {
        if (stream.getTracks().length === 0) {
          peer.remoteStreams.delete(stream.id);
          self._renderStageAndDrawer();
        }
      };
      self._renderStageAndDrawer();
    };

    pc.onnegotiationneeded = function () {
      if (peer.pc !== pc) return;
      self._enqueuePeerTask(peer, function () {
        if (peer.pc !== pc) return Promise.resolve();
        if (pc.signalingState !== 'stable') {
          peer.needsRenegotiate = true;
          return Promise.resolve();
        }
        return self._makeOffer(peer, pc);
      });
    };

    return pc;
  };

  SkillUpWebinarAPI.prototype._enqueuePeerTask = function (peer, fn) {
    peer.queue = peer.queue.then(fn, fn).catch(function () {});
    return peer.queue;
  };

  SkillUpWebinarAPI.prototype._makeOffer = function (peer, pc) {
    if (!peer.pc || peer.pc !== pc || this.disposed) return Promise.resolve();
    if (pc.signalingState !== 'stable') {
      peer.needsRenegotiate = true;
      return Promise.resolve();
    }
    var self = this;
    peer.makingOffer = true;
    peer.needsRenegotiate = false;
    var p;
    if (typeof pc.createOffer === 'function') {
      p = pc.createOffer().then(function (offer) {
        return pc.setLocalDescription(offer);
      });
    } else {
      p = pc.setLocalDescription();
    }
    return p.then(function () {
      if (peer.pc !== pc || !pc.localDescription) return;
      self._sendWs({
        type: 'rtc-offer',
        room: self.roomName,
        to: peer.peerId,
        sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
      });
    }).catch(function () {}).then(function () {
      peer.makingOffer = false;
    });
  };

  SkillUpWebinarAPI.prototype._handleRtcSignal = function (msg) {
    var peerId = msg.from;
    var peer = this.peers.get(peerId);
    if (!peer && msg.fromUserId) {
      peer = this._makePeerRecord({
        peerId: peerId,
        userId: msg.fromUserId,
        name: msg.fromName,
        role: msg.fromModerator ? 'TEACHER' : 'STUDENT',
        moderator: !!msg.fromModerator,
        canPublish: !!msg.fromCanPublish
      });
      this.peers.set(peerId, peer);
    }
    if (!peer) return;

    var self = this;
    if (!peer.pc && this._needsConnection(peer)) {
      this._ensurePeerConnection(peer);
      this._syncLocalTracksToPeer(peer);
    }
    if (!peer.pc) return;

    var pc = peer.pc;
    if (msg.type === 'rtc-offer' || msg.type === 'rtc-answer') {
      var sdp = msg.sdp;
      this._enqueuePeerTask(peer, function () {
        if (peer.pc !== pc || !sdp) return Promise.resolve();
        var offerCollision = sdp.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
        peer.ignoreOffer = !peer.polite && offerCollision;
        if (peer.ignoreOffer) return Promise.resolve();
        if (offerCollision && peer.polite) peer.needsRenegotiate = true;

        return pc.setRemoteDescription(sdp).then(function () {
          return self._drainPendingCandidates(peer, pc);
        }).then(function () {
          if (sdp.type !== 'offer') return null;
          return pc.createAnswer().then(function (ans) {
            return pc.setLocalDescription(ans);
          }).then(function () {
            if (!pc.localDescription) return;
            self._sendWs({
              type: 'rtc-answer',
              room: self.roomName,
              to: peer.peerId,
              sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
            });
          });
        }).then(function () {
          if (peer.needsRenegotiate && peer.pc === pc && pc.signalingState === 'stable') {
            return self._makeOffer(peer, pc);
          }
        }).catch(function () {});
      });
    } else if (msg.type === 'rtc-ice') {
      var cand = msg.candidate;
      this._enqueuePeerTask(peer, function () {
        if (peer.pc !== pc) return Promise.resolve();
        if (!pc.remoteDescription || !pc.remoteDescription.type) {
          peer.pendingCandidates.push(cand);
          return Promise.resolve();
        }
        return pc.addIceCandidate(cand || undefined).catch(function () {});
      });
    } else if (msg.type === 'rtc-request') {
      this._enqueuePeerTask(peer, function () {
        return self._makeOffer(peer, pc);
      });
    }
  };

  SkillUpWebinarAPI.prototype._drainPendingCandidates = function (peer, pc) {
    if (!peer.pendingCandidates.length) return Promise.resolve();
    var list = peer.pendingCandidates.splice(0, peer.pendingCandidates.length);
    var p = Promise.resolve();
    list.forEach(function (c) {
      p = p.then(function () {
        return pc.addIceCandidate(c || undefined).catch(function () {});
      });
    });
    return p;
  };

  SkillUpWebinarAPI.prototype._syncLocalTracksToPeer = function (peer) {
    var pc = peer.pc;
    if (!pc) return;
    var canSend = !!this.canPublish;
    var micTrack = canSend && this.micStream ? (this.micStream.getAudioTracks()[0] || null) : null;
    var camTrack = canSend && this.camStream ? (this.camStream.getVideoTracks()[0] || null) : null;
    var screenVideo = canSend && this.screenStream ? (this.screenStream.getVideoTracks()[0] || null) : null;
    var screenAudio = canSend && this.screenStream ? (this.screenStream.getAudioTracks()[0] || null) : null;

    this._syncSlot(pc, peer.senders, 'mic', micTrack, this.micStream);
    this._syncSlot(pc, peer.senders, 'cam', camTrack, this.camStream);
    this._syncSlot(pc, peer.senders, 'screen', screenVideo, this.screenStream);
    this._syncSlot(pc, peer.senders, 'screenAudio', screenAudio, this.screenStream);
  };

  SkillUpWebinarAPI.prototype._syncSlot = function (pc, senders, slot, track, stream) {
    var cur = senders[slot];
    if (track && stream) {
      if (cur && cur.track !== track) {
        try {
          if (cur.track && cur.track.readyState !== 'ended') {
            cur.replaceTrack(track).catch(function () {});
          } else {
            pc.removeTrack(cur);
            senders[slot] = pc.addTrack(track, stream);
          }
        } catch (e) {}
      } else if (!cur) {
        try { senders[slot] = pc.addTrack(track, stream); } catch (e) {}
      }
    } else if (cur) {
      try { pc.removeTrack(cur); } catch (e) {}
      senders[slot] = null;
    }
  };

  SkillUpWebinarAPI.prototype._syncAllLocalTracks = function () {
    var self = this;
    this.peers.forEach(function (peer) {
      if (peer.pc) self._syncLocalTracksToPeer(peer);
    });
    this._broadcastLocalMediaState();
  };

  SkillUpWebinarAPI.prototype._broadcastLocalMediaState = function () {
    this._sendWs({
      type: 'rtc-media',
      room: this.roomName,
      cam: !!(this.canPublish && this.camStream),
      mic: !!(this.canPublish && this.micStream && !this.micMuted),
      screen: !!(this.canPublish && this.screenStream),
      camStreamId: this.camStream ? this.camStream.id : null,
      screenStreamId: this.screenStream ? this.screenStream.id : null
    });
  };

  SkillUpWebinarAPI.prototype._removeRemoteStreamById = function (peer, streamId) {
    if (!streamId) return;
    if (peer.remoteStreams.has(streamId)) {
      peer.remoteStreams.delete(streamId);
    }
  };

  // ------------------------------------------------------------------ Захват медиа (камера, микрофон, экран)

  SkillUpWebinarAPI.prototype._requirePublishRight = function () {
    if (!this.canPublish) {
      this._setBanner('warn', 'Чтобы говорить или показывать экран, поднимите руку — ведущий выдаст слово.');
      this._renderHeaderAndBanner();
      return false;
    }
    if (!navigator.mediaDevices) {
      this._setBanner('warn', translateDeviceError({}), true);
      this._renderHeaderAndBanner();
      return false;
    }
    return true;
  };

  SkillUpWebinarAPI.prototype.toggleMic = function () {
    var self = this;
    if (this.micStream) {
      this.micMuted = !this.micMuted;
      this.micStream.getAudioTracks().forEach(function (t) { t.enabled = !self.micMuted; });
      this._broadcastLocalMediaState();
      this._renderAll();
      return Promise.resolve();
    }
    if (!this._requirePublishRight()) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({ audio: true, video: false }).then(function (stream) {
      if (self.disposed || !self.canPublish) {
        self._stopStream(stream);
        return;
      }
      self.micStream = stream;
      self.micMuted = false;
      self._syncAllLocalTracks();
      self._renderAll();
    }).catch(function (err) {
      self._setBanner('warn', translateDeviceError(err));
      self._renderHeaderAndBanner();
    });
  };

  SkillUpWebinarAPI.prototype.toggleCamera = function () {
    var self = this;
    if (this.camStream) {
      this._stopStream(this.camStream);
      this.camStream = null;
      this._syncAllLocalTracks();
      this._renderAll();
      return Promise.resolve();
    }
    if (!this._requirePublishRight()) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then(function (stream) {
      if (self.disposed || !self.canPublish) {
        self._stopStream(stream);
        return;
      }
      self.camStream = stream;
      self._syncAllLocalTracks();
      self._renderAll();
    }).catch(function (err) {
      self._setBanner('warn', translateDeviceError(err));
      self._renderHeaderAndBanner();
    });
  };

  SkillUpWebinarAPI.prototype.startCamAndMic = function () {
    var self = this;
    if (!this._requirePublishRight()) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true
    }).then(function (stream) {
      if (self.disposed || !self.canPublish) {
        self._stopStream(stream);
        return;
      }
      var vTracks = stream.getVideoTracks();
      var aTracks = stream.getAudioTracks();
      if (vTracks.length) {
        self._stopStream(self.camStream);
        self.camStream = new MediaStream(vTracks);
      }
      if (aTracks.length) {
        self._stopStream(self.micStream);
        self.micStream = new MediaStream(aTracks);
        self.micMuted = false;
      }
      self._syncAllLocalTracks();
      self._renderAll();
    }).catch(function (err) {
      // Если нет камеры (настольный ПК), пробуем взять хотя бы микрофон
      if (err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError')) {
        return self.toggleMic();
      }
      self._setBanner('warn', translateDeviceError(err));
      self._renderHeaderAndBanner();
    });
  };

  SkillUpWebinarAPI.prototype.toggleScreen = function () {
    var self = this;
    if (this.screenStream) {
      this._stopStream(this.screenStream);
      this.screenStream = null;
      this._syncAllLocalTracks();
      this._renderAll();
      return Promise.resolve();
    }
    if (!this._requirePublishRight()) return Promise.resolve();
    if (!navigator.mediaDevices.getDisplayMedia) {
      this._setBanner('warn', 'Демонстрация экрана не поддерживается в этом браузере.');
      this._renderHeaderAndBanner();
      return Promise.resolve();
    }
    return navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 30 } },
      audio: true
    }).then(function (stream) {
      if (self.disposed || !self.canPublish) {
        self._stopStream(stream);
        return;
      }
      self.screenStream = stream;
      stream.getVideoTracks().forEach(function (t) {
        t.onended = function () {
          if (self.screenStream === stream) {
            self._stopStream(stream);
            self.screenStream = null;
            self._syncAllLocalTracks();
            self._renderAll();
          }
        };
      });
      self._syncAllLocalTracks();
      self._renderAll();
    }).catch(function (err) {
      if (err && err.name === 'NotAllowedError') return; // пользователь нажал Отмена в системном окне
      self._setBanner('warn', translateDeviceError(err));
      self._renderHeaderAndBanner();
    });
  };

  SkillUpWebinarAPI.prototype._stopStream = function (stream) {
    if (!stream) return;
    stream.getTracks().forEach(function (t) {
      try { t.stop(); } catch (e) {}
    });
  };

  SkillUpWebinarAPI.prototype._stopAllLocalMedia = function (silent) {
    this._stopStream(this.camStream);
    this._stopStream(this.micStream);
    this._stopStream(this.screenStream);
    this.camStream = null;
    this.micStream = null;
    this.screenStream = null;
    this.micMuted = false;
    if (!silent) this._syncAllLocalTracks();
  };

  // ------------------------------------------------------------------ Рука / слово / звук

  SkillUpWebinarAPI.prototype.toggleHand = function () {
    this.hasRaisedHand = !this.hasRaisedHand;
    this._sendWs({ type: 'hand', room: this.roomName, raised: this.hasRaisedHand });
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype.setFloor = function (targetUserId, grant) {
    if (!this.moderator || !targetUserId) return;
    this._sendWs({ type: 'floor', room: this.roomName, target: String(targetUserId), grant: !!grant });
  };

  SkillUpWebinarAPI.prototype.toggleMuteAllRemote = function () {
    this.remoteMuted = !this.remoteMuted;
    if (!this.remoteMuted) this.autoplayBlocked = false;
    this._applyAudioVolumes();
    this._renderAll();
  };

  SkillUpWebinarAPI.prototype.setRemoteVolume = function (val) {
    this.remoteVolume = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.remoteVolume > 0 && this.remoteMuted) this.remoteMuted = false;
    this._applyAudioVolumes();
  };

  SkillUpWebinarAPI.prototype._applyAudioVolumes = function () {
    var muted = this.remoteMuted;
    var vol = this.remoteVolume;
    this.videoElements.forEach(function (entry, key) {
      if (key.indexOf('local-') === 0) return;
      entry.video.muted = muted;
      entry.video.volume = vol;
    });
    this.audioElements.forEach(function (audio) {
      audio.muted = muted;
      audio.volume = vol;
    });
  };

  SkillUpWebinarAPI.prototype.unblockAutoplay = function () {
    this.autoplayBlocked = false;
    this.remoteMuted = false;
    this.videoElements.forEach(function (entry, key) {
      if (key.indexOf('local-') === 0) return;
      entry.video.muted = false;
      try { entry.video.play(); } catch (e) {}
    });
    this.audioElements.forEach(function (audio) {
      audio.muted = false;
      try { audio.play(); } catch (e) {}
    });
    this._renderStageAndDrawer();
  };

  // ------------------------------------------------------------------ Локальная запись эфира и загрузка в SkillUp

  SkillUpWebinarAPI.prototype.toggleRecording = function () {
    if (this.recorder && this.recorder.state === 'recording') {
      this._stopRecording(false);
    } else {
      this._startRecording();
    }
  };

  SkillUpWebinarAPI.prototype._startRecording = function () {
    if (typeof MediaRecorder === 'undefined') {
      this._setBanner('warn', 'Запись эфира через MediaRecorder не поддерживается в этом браузере.');
      this._renderHeaderAndBanner();
      return;
    }
    var hasSource = !!(this.screenStream || this.camStream || this.micStream || this._collectVideoTiles().length);
    if (!hasSource) {
      this._setBanner('warn', 'Сначала включите камеру, экран или микрофон для записи.');
      this._renderHeaderAndBanner();
      return;
    }

    var self = this;
    this.pendingRecBlob = null;
    this.recChunks = [];

    var canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    var ctx = canvas.getContext('2d');

    var drawFrame = function () {
      ctx.fillStyle = '#0b0d1b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      var tiles = self._collectVideoTiles();
      var chosen = self._pickSpotlightTile(tiles);
      var vEntry = chosen ? self.videoElements.get(chosen.key) : null;
      var vid = vEntry ? vEntry.video : null;

      if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        var scale = Math.min(canvas.width / vid.videoWidth, canvas.height / vid.videoHeight);
        var dw = vid.videoWidth * scale;
        var dh = vid.videoHeight * scale;
        ctx.drawImage(vid, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = '#192149';
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2 - 20, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eef2ff';
        ctx.font = 'bold 34px "Golos Text", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SkillUp Вебинар', canvas.width / 2, canvas.height / 2 + 86);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '20px "Golos Text", system-ui, sans-serif';
        ctx.fillText(self.displayName, canvas.width / 2, canvas.height / 2 + 122);
      }
    };
    drawFrame();
    this.recCanvasTimer = setInterval(drawFrame, 40); // 25 fps стабильный поток даже при смене камеры/экрана

    var canvasStream = canvas.captureStream(25);
    var composed = new MediaStream(canvasStream.getVideoTracks());

    // Микшируем локальный микрофон, звук вкладки и аудио гостей в единый аудиотрек
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        var audioCtx = new AC();
        var dest = audioCtx.createMediaStreamDestination();
        var connectAudio = function (stream) {
          if (!stream || stream.getAudioTracks().length === 0) return;
          try {
            audioCtx.createMediaStreamSource(stream).connect(dest);
          } catch (e) {}
        };
        connectAudio(this.micStream);
        connectAudio(this.screenStream);
        this.peers.forEach(function (peer) {
          peer.remoteStreams.forEach(function (entry) { connectAudio(entry.stream); });
        });
        dest.stream.getAudioTracks().forEach(function (t) { composed.addTrack(t); });
        this.recAudioCtx = audioCtx;
      }
    } catch (e) {}

    var mime = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ].find(function (m) { return MediaRecorder.isTypeSupported(m); }) || '';

    try {
      var rec = mime ? new MediaRecorder(composed, { mimeType: mime }) : new MediaRecorder(composed);
      this.recorder = rec;
      this.recStartedAt = Date.now();
      rec.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) self.recChunks.push(ev.data);
      };
      rec.onstop = function () {
        clearInterval(self.recTimer);
        clearInterval(self.recCanvasTimer);
        self.recTimer = null;
        self.recCanvasTimer = null;
        canvasStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
        if (self.recAudioCtx) {
          try { self.recAudioCtx.close(); } catch (e) {}
          self.recAudioCtx = null;
        }
        var chunks = self.recChunks;
        self.recChunks = [];
        self.recorder = null;
        if (!self.disposed && chunks.length) {
          self.pendingRecBlob = new Blob(chunks, { type: mime || 'video/webm' });
          self.banner = {
            kind: 'ok',
            persist: true,
            text: 'Запись готова (' + Math.max(0.1, (self.pendingRecBlob.size / 1048576)).toFixed(1) + ' МБ).',
            recordingReady: true
          };
        }
        self._renderAll();
      };
      rec.start(1000);
      this.recTimer = setInterval(function () {
        if (self.recLabelNode) {
          self.recLabelNode.textContent = 'Стоп ' + formatDuration((Date.now() - self.recStartedAt) / 1000);
        }
      }, 1000);
      this._renderAll();
    } catch (err) {
      clearInterval(this.recCanvasTimer);
      this.recCanvasTimer = null;
      this._setBanner('warn', 'Не удалось запустить запись: ' + (err && err.message || 'ошибка MediaRecorder'));
      this._renderHeaderAndBanner();
    }
  };

  SkillUpWebinarAPI.prototype._stopRecording = function (discard) {
    clearInterval(this.recTimer);
    clearInterval(this.recCanvasTimer);
    this.recTimer = null;
    this.recCanvasTimer = null;
    if (discard) this.recChunks = [];
    if (this.recorder && this.recorder.state !== 'inactive') {
      try { this.recorder.stop(); } catch (e) {}
    } else if (this.recAudioCtx) {
      try { this.recAudioCtx.close(); } catch (e) {}
      this.recAudioCtx = null;
    }
    this.recLabelNode = null;
  };

  SkillUpWebinarAPI.prototype._downloadPendingRecording = function () {
    if (!this.pendingRecBlob) return;
    var url = URL.createObjectURL(this.pendingRecBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'webinar-' + (this.roomName || 'skillup') + '.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  SkillUpWebinarAPI.prototype._uploadPendingRecording = function () {
    if (!this.pendingRecBlob || this.uploadingRec) return;
    var self = this;
    var token = getAuthToken();
    var webinarId = findWebinarIdFromUrl();
    if (!token || !webinarId) {
      this._setBanner('warn', 'Не удалось определить ID вебинара или токен — скачайте файл и загрузите через форму выше.');
      this._renderHeaderAndBanner();
      return;
    }
    this.uploadingRec = true;
    this._renderHeaderAndBanner();

    var fd = new FormData();
    fd.append('file', this.pendingRecBlob, 'webinar-' + (this.roomName || webinarId) + '.webm');

    fetch('/v1/webinars/' + encodeURIComponent(webinarId) + '/recording', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      body: fd
    }).then(function (resp) {
      return resp.json().catch(function () { return {}; }).then(function (data) {
        if (!resp.ok) throw new Error(data.error || ('Ошибка загрузки: ' + resp.status));
        return data;
      });
    }).then(function () {
      self.uploadingRec = false;
      self.pendingRecBlob = null;
      self.banner = {
        kind: 'ok',
        persist: true,
        text: 'Запись сохранена на страницу вебинара.',
        reloadAfterSave: true
      };
      self._renderHeaderAndBanner();
    }).catch(function (err) {
      self.uploadingRec = false;
      self._setBanner('err', (err && err.message) || 'Не удалось загрузить запись', true);
      self._renderHeaderAndBanner();
    });
  };

  // ------------------------------------------------------------------ DOM и рендер

  SkillUpWebinarAPI.prototype._setBanner = function (kind, text, persist) {
    var self = this;
    this.banner = { kind: kind, text: text, persist: !!persist };
    if (!persist) {
      setTimeout(function () {
        if (self.banner && self.banner.text === text) {
          self.banner = null;
          self._renderHeaderAndBanner();
        }
      }, 5000);
    }
  };

  SkillUpWebinarAPI.prototype._buildDom = function () {
    var self = this;
    this.root = el('div', 'sk-rtc-root');
    this.topEl = el('div', 'sk-rtc-top');
    this.bannerEl = el('div');
    this.bannerEl.style.display = 'none';
    this.bodyEl = el('div', 'sk-rtc-body');
    this.stageEl = el('div', 'sk-rtc-stage');
    this.mainEl = el('div', 'sk-rtc-main');
    this.stripEl = el('div', 'sk-rtc-strip');
    this.stripEl.style.display = 'none';
    this.audioBinEl = el('div', 'sk-rtc-audio-bin');
    this.drawerEl = el('div', 'sk-rtc-drawer');
    this.drawerEl.style.display = 'none';
    this.dockEl = el('div', 'sk-rtc-dock');

    this.stageEl.appendChild(this.mainEl);
    this.stageEl.appendChild(this.stripEl);
    this.bodyEl.appendChild(this.stageEl);
    this.bodyEl.appendChild(this.drawerEl);
    this.root.appendChild(this.topEl);
    this.root.appendChild(this.bannerEl);
    this.root.appendChild(this.bodyEl);
    this.root.appendChild(this.dockEl);
    this.root.appendChild(this.audioBinEl);

    if (this.parentNode) {
      this.parentNode.innerHTML = '';
      this.parentNode.appendChild(this.root);
    }
    this.root.addEventListener('fullscreenchange', function () {
      self._renderHeaderAndBanner();
    });
  };

  SkillUpWebinarAPI.prototype._renderAll = function () {
    if (this.disposed) return;
    this._renderHeaderAndBanner();
    this._renderStageAndDrawer();
    this._renderDock();
  };

  SkillUpWebinarAPI.prototype._renderHeaderAndBanner = function () {
    var self = this;
    this.topEl.innerHTML = '';
    var left = el('div', 'sk-rtc-top-l');
    var right = el('div', 'sk-rtc-top-r');

    var statusCls = 'sk-rtc-pill ';
    var statusText = 'Подключение WebRTC...';
    if (this.wsState === 'open') {
      var anyLive = !!(this.camStream || this.screenStream || this.micStream) || this._hasAnyRemoteMedia();
      statusCls += anyLive ? 'live' : 'ok';
      statusText = anyLive ? 'WebRTC • В эфире' : 'WebRTC • Подключено';
    } else if (this.wsState === 'banned') {
      statusCls += 'err';
      statusText = 'Доступ ограничен';
    } else if (this.wsState === 'failed') {
      statusCls += 'err';
      statusText = 'Нет связи с :5002';
    } else {
      statusCls += 'warn';
    }
    var stPill = el('span', statusCls);
    var dot = el('span', 'sk-rtc-dot' + (this.wsState === 'open' ? ' pulse' : ''));
    stPill.appendChild(dot);
    stPill.appendChild(document.createTextNode(statusText));
    left.appendChild(stPill);

    var roomCount = 1 + this.peers.size;
    left.appendChild(el('span', 'sk-rtc-pill', 'Участников (видео): ' + roomCount));

    var roleLabel = this.moderator ? 'Ведущий' : (this.canPublish ? 'Слово предоставлено' : 'Зритель');
    right.appendChild(el('span', 'sk-rtc-pill', roleLabel));

    if (document.fullscreenEnabled) {
      var fsBtn = el('button', 'sk-rtc-btn sm');
      fsBtn.type = 'button';
      fsBtn.title = 'На весь экран';
      fsBtn.appendChild(makeIconSpan('fs'));
      fsBtn.onclick = function () {
        if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
        else if (self.root.requestFullscreen) self.root.requestFullscreen().catch(function () {});
      };
      right.appendChild(fsBtn);
    }

    this.topEl.appendChild(left);
    this.topEl.appendChild(right);

    // Баннер
    if (!this.banner) {
      this.bannerEl.style.display = 'none';
      this.bannerEl.innerHTML = '';
    } else {
      this.bannerEl.style.display = 'flex';
      this.bannerEl.className = 'sk-rtc-banner ' + (this.banner.kind || 'info');
      this.bannerEl.innerHTML = '';
      this.bannerEl.appendChild(el('span', '', this.banner.text));
      var acts = el('div', 'sk-rtc-banner-acts');
      if (this.banner.recordingReady && this.pendingRecBlob) {
        var saveBtn = el('button', 'sk-rtc-btn sm primary', this.uploadingRec ? 'Загрузка...' : 'Сохранить на страницу');
        saveBtn.type = 'button';
        saveBtn.disabled = this.uploadingRec;
        saveBtn.onclick = function () { self._uploadPendingRecording(); };
        acts.appendChild(saveBtn);

        var dlBtn = el('button', 'sk-rtc-btn sm', 'Скачать .webm');
        dlBtn.type = 'button';
        dlBtn.onclick = function () { self._downloadPendingRecording(); };
        acts.appendChild(dlBtn);
      }
      if (this.banner.reloadAfterSave) {
        var relBtn = el('button', 'sk-rtc-btn sm primary', 'Обновить страницу');
        relBtn.type = 'button';
        relBtn.onclick = function () { window.location.reload(); };
        acts.appendChild(relBtn);
      }
      var closeBtn = el('button', 'sk-rtc-btn sm', '×');
      closeBtn.type = 'button';
      closeBtn.onclick = function () {
        self.banner = null;
        self._renderHeaderAndBanner();
      };
      acts.appendChild(closeBtn);
      this.bannerEl.appendChild(acts);
    }
  };

  SkillUpWebinarAPI.prototype._hasAnyRemoteMedia = function () {
    var found = false;
    this.peers.forEach(function (peer) {
      if (peer.media && (peer.media.cam || peer.media.screen || peer.media.mic)) found = true;
      peer.remoteStreams.forEach(function (entry) {
        if (entry.stream.getTracks().some(function (t) { return t.readyState === 'live'; })) found = true;
      });
    });
    return found;
  };

  SkillUpWebinarAPI.prototype._collectVideoTiles = function () {
    var tiles = [];
    if (this.screenStream && this.screenStream.getVideoTracks().length > 0) {
      tiles.push({
        key: 'local-screen',
        stream: this.screenStream,
        label: this.displayName + ' • Ваш экран',
        isLocal: true,
        isScreen: true,
        mirror: false,
        priority: 30
      });
    }
    if (this.camStream && this.camStream.getVideoTracks().length > 0) {
      tiles.push({
        key: 'local-cam',
        stream: this.camStream,
        label: this.displayName + ' (вы)' + (this.micMuted ? ' • звук выкл' : ''),
        isLocal: true,
        isScreen: false,
        mirror: true,
        priority: 15
      });
    }

    this.peers.forEach(function (peer) {
      peer.remoteStreams.forEach(function (entry, sid) {
        var stream = entry.stream;
        var vTracks = stream.getVideoTracks().filter(function (t) { return t.readyState === 'live'; });
        if (vTracks.length === 0) return;
        var isScreen = !!(peer.media && peer.media.screenStreamId && peer.media.screenStreamId === sid)
          || !!(peer.media && peer.media.screen && !peer.media.cam);
        var roleTag = peer.moderator ? 'Ведущий' : 'Спикер';
        tiles.push({
          key: 'remote-' + peer.peerId + '-' + sid,
          stream: stream,
          peerId: peer.peerId,
          label: peer.name + ' (' + roleTag + ')' + (isScreen ? ' • Экран' : ''),
          isLocal: false,
          isScreen: isScreen,
          mirror: false,
          priority: (isScreen ? 100 : 50) + (peer.moderator ? 20 : 0)
        });
      });
    });

    tiles.sort(function (a, b) { return b.priority - a.priority; });
    return tiles;
  };

  SkillUpWebinarAPI.prototype._pickSpotlightTile = function (tiles) {
    if (!tiles.length) return null;
    if (this.pinnedTileKey) {
      for (var i = 0; i < tiles.length; i++) {
        if (tiles[i].key === this.pinnedTileKey) return tiles[i];
      }
      this.pinnedTileKey = null;
    }
    return tiles[0];
  };

  SkillUpWebinarAPI.prototype._getOrCreateTileNode = function (tile) {
    var self = this;
    var cached = this.videoElements.get(tile.key);
    if (!cached || cached.stream !== tile.stream) {
      var wrap = el('div', 'sk-rtc-tile' + (tile.mirror ? ' mirror' : ''));
      var video = document.createElement('video');
      video.autoplay = true;
      video.playsInline = true;
      video.srcObject = tile.stream;
      if (tile.isLocal) {
        video.muted = true;
      } else {
        video.muted = this.remoteMuted;
        video.volume = this.remoteVolume;
      }
      var tag = el('div', 'sk-rtc-tile-tag');
      tag.appendChild(el('span', '', tile.label));

      wrap.appendChild(video);
      wrap.appendChild(tag);

      wrap.onclick = function () {
        self.pinnedTileKey = self.pinnedTileKey === tile.key ? null : tile.key;
        self._renderStageAndDrawer();
      };

      if (!tile.isLocal) {
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function (err) {
            if (err && err.name === 'NotAllowedError') {
              video.muted = true;
              self.autoplayBlocked = true;
              try { video.play(); } catch (e) {}
              self._renderStageAndDrawer();
            }
          });
        }
      } else {
        try { video.play(); } catch (e) {}
      }

      cached = { wrap: wrap, video: video, tagText: tag.firstChild, stream: tile.stream };
      this.videoElements.set(tile.key, cached);
    }

    cached.tagText.textContent = tile.label;
    cached.wrap.className = 'sk-rtc-tile'
      + (tile.mirror ? ' mirror' : '')
      + (this.pinnedTileKey === tile.key ? ' pinned' : '');

    // Поверх видео — кнопка разблокировки звука при политике автоплея
    var oldBtn = cached.wrap.querySelector('.sk-rtc-unblock');
    if (!tile.isLocal && this.autoplayBlocked) {
      if (!oldBtn) {
        var uBtn = el('button', 'sk-rtc-unblock', 'Включить звук эфира');
        uBtn.type = 'button';
        uBtn.onclick = function (e) {
          e.stopPropagation();
          self.unblockAutoplay();
        };
        cached.wrap.appendChild(uBtn);
      }
    } else if (oldBtn) {
      oldBtn.parentNode.removeChild(oldBtn);
    }

    return cached.wrap;
  };

  SkillUpWebinarAPI.prototype._syncRemoteAudioOnlyElements = function (tiles) {
    var self = this;
    var activeStreamsInVideo = new Set(tiles.map(function (t) { return t.stream.id; }));
    var liveAudioKeys = new Set();
    var audioSpeakers = [];

    this.peers.forEach(function (peer) {
      peer.remoteStreams.forEach(function (entry, sid) {
        var stream = entry.stream;
        var hasLiveAudio = stream.getAudioTracks().some(function (t) { return t.readyState === 'live'; });
        if (!hasLiveAudio) return;

        // Аудио уже играет внутри <video>, если поток показан как плитка; иначе вешаем <audio>
        if (!activeStreamsInVideo.has(sid)) {
          var aKey = 'audio-' + peer.peerId + '-' + sid;
          liveAudioKeys.add(aKey);
          audioSpeakers.push({ name: peer.name, moderator: peer.moderator });
          var audio = self.audioElements.get(aKey);
          if (!audio) {
            audio = document.createElement('audio');
            audio.autoplay = true;
            audio.srcObject = stream;
            audio.muted = self.remoteMuted;
            audio.volume = self.remoteVolume;
            self.audioElements.set(aKey, audio);
            self.audioBinEl.appendChild(audio);
            var pp = audio.play();
            if (pp && typeof pp.catch === 'function') {
              pp.catch(function (err) {
                if (err && err.name === 'NotAllowedError') {
                  audio.muted = true;
                  self.autoplayBlocked = true;
                  try { audio.play(); } catch (e) {}
                  self._renderStageAndDrawer();
                }
              });
            }
          }
        }
      });
    });

    this.audioElements.forEach(function (audio, key) {
      if (!liveAudioKeys.has(key)) {
        audio.srcObject = null;
        if (audio.parentNode) audio.parentNode.removeChild(audio);
        self.audioElements.delete(key);
      }
    });

    return audioSpeakers;
  };

  SkillUpWebinarAPI.prototype._renderStageAndDrawer = function () {
    var self = this;
    var tiles = this._collectVideoTiles();
    var tileKeys = new Set(tiles.map(function (t) { return t.key; }));

    // Очистить неактуальные кешированные видеоэлементы
    this.videoElements.forEach(function (entry, key) {
      if (!tileKeys.has(key)) {
        entry.video.srcObject = null;
        if (entry.wrap.parentNode) entry.wrap.parentNode.removeChild(entry.wrap);
        self.videoElements.delete(key);
      }
    });

    var audioSpeakers = this._syncRemoteAudioOnlyElements(tiles);

    // Снимаем текущих детей без удаления их srcObject внутри videoElements
    this.mainEl.innerHTML = '';
    this.stripEl.innerHTML = '';

    if (this.wsState === 'failed' && !this.wsEverOpened) {
      this.stripEl.style.display = 'none';
      var down = el('div', 'sk-rtc-empty');
      down.appendChild(el('h3', '', 'Сервер вебинаров (:5002) не отвечает'));
      down.appendChild(el('p', '', 'Для работы видеоэфира и чата запустите start-chat.cmd (команда php artisan skillup:ws) в папке сайта и не закрывайте окно.'));
      var downActs = el('div', 'sk-rtc-empty-acts');
      var retryBtn = el('button', 'sk-rtc-btn primary', 'Подключиться снова');
      retryBtn.type = 'button';
      retryBtn.onclick = function () {
        self.wsReconnectAttempt = 0;
        self._connectWs();
      };
      downActs.appendChild(retryBtn);
      down.appendChild(downActs);
      this.mainEl.appendChild(down);
    } else if (tiles.length > 0) {
      var spot = this._pickSpotlightTile(tiles);
      this.mainEl.appendChild(this._getOrCreateTileNode(spot));
      var others = tiles.filter(function (t) { return t.key !== spot.key; });
      if (others.length > 0) {
        this.stripEl.style.display = 'flex';
        for (var i = 0; i < others.length; i++) {
          this.stripEl.appendChild(this._getOrCreateTileNode(others[i]));
        }
      } else {
        this.stripEl.style.display = 'none';
      }
    } else if (audioSpeakers.length > 0 || (this.micStream && !this.micMuted)) {
      this.stripEl.style.display = 'none';
      var card = el('div', 'sk-rtc-audio-card');
      var firstSpeaker = audioSpeakers[0] ? audioSpeakers[0].name : this.displayName;
      card.appendChild(el('div', 'sk-rtc-avatar-ring', initials(firstSpeaker)));
      card.appendChild(el('h3', '', firstSpeaker + ' в эфире (только звук)'));
      if (this.autoplayBlocked) {
        var u = el('button', 'sk-rtc-btn primary', 'Включить звук эфира');
        u.type = 'button';
        u.onclick = function () { self.unblockAutoplay(); };
        card.appendChild(u);
      }
      this.mainEl.appendChild(card);
    } else {
      this.stripEl.style.display = 'none';
      var box = el('div', 'sk-rtc-empty');
      if (this.canPublish) {
        box.appendChild(el('h3', '', 'Комната готова к эфиру'));
        box.appendChild(el('p', '', 'Выберите источник трансляции — участники, открывшие страницу вебинара, увидят и услышат вас автоматически.'));
        var acts = el('div', 'sk-rtc-empty-acts');
        var bBoth = el('button', 'sk-rtc-btn primary', 'Камера и микрофон');
        bBoth.type = 'button';
        bBoth.onclick = function () { self.startCamAndMic(); };
        acts.appendChild(bBoth);

        var bScr = el('button', 'sk-rtc-btn', 'Показать экран');
        bScr.type = 'button';
        bScr.onclick = function () { self.toggleScreen(); };
        acts.appendChild(bScr);

        var bMic = el('button', 'sk-rtc-btn', 'Только микрофон');
        bMic.type = 'button';
        bMic.onclick = function () { self.toggleMic(); };
        acts.appendChild(bMic);

        box.appendChild(acts);
      } else {
        var hasHost = false;
        this.peers.forEach(function (p) { if (p.moderator) hasHost = true; });
        box.appendChild(el('h3', '', hasHost ? 'Ведущий в комнате — эфир скоро начнётся' : 'Ожидание подключения ведущего'));
        box.appendChild(el('p', '', hasHost
          ? 'Преподаватель уже в комнате. Как только он включит камеру, микрофон или экран, трансляция появится здесь автоматически.'
          : 'Страница подключена по WebRTC. Оставайтесь на месте — когда преподаватель начнёт трансляцию, она откроется сама.'));
      }
      this.mainEl.appendChild(box);
    }

    this._renderDrawer();
  };

  SkillUpWebinarAPI.prototype._renderDrawer = function () {
    var self = this;
    if (!this.moderator || !this.drawerOpen) {
      this.drawerEl.style.display = 'none';
      this.drawerEl.innerHTML = '';
      return;
    }
    this.drawerEl.style.display = 'flex';
    this.drawerEl.innerHTML = '';

    var hd = el('div', 'sk-rtc-drawer-hd');
    hd.appendChild(el('span', '', 'Участники и запросы слова'));
    var close = el('button', 'sk-rtc-btn sm', '×');
    close.type = 'button';
    close.onclick = function () {
      self.drawerOpen = false;
      self._renderDrawer();
    };
    hd.appendChild(close);
    this.drawerEl.appendChild(hd);

    var bd = el('div', 'sk-rtc-drawer-bd');

    // Секция поднятых рук
    var handUsers = [];
    this.hands.forEach(function (uid) {
      var name = uid;
      self.peers.forEach(function (p) { if (String(p.userId) === uid) name = p.name; });
      if (String(self.userId) === uid) name = self.displayName;
      handUsers.push({ userId: uid, name: name });
    });

    if (handUsers.length > 0) {
      bd.appendChild(el('div', 'sk-rtc-drawer-sec', 'Подняли руку'));
      handUsers.forEach(function (item) {
        var row = el('div', 'sk-rtc-peer-row');
        var meta = el('div', 'sk-rtc-peer-meta');
        meta.appendChild(el('strong', '', item.name));
        meta.appendChild(el('small', '', 'Просит слово'));
        row.appendChild(meta);
        var give = el('button', 'sk-rtc-btn sm primary', 'Дать слово');
        give.type = 'button';
        give.onclick = function () { self.setFloor(item.userId, true); };
        row.appendChild(give);
        bd.appendChild(row);
      });
    }

    // Секция всех участников WebRTC
    bd.appendChild(el('div', 'sk-rtc-drawer-sec', 'В видеокомнате (' + (1 + this.peers.size) + ')'));
    var meRow = el('div', 'sk-rtc-peer-row');
    var meMeta = el('div', 'sk-rtc-peer-meta');
    meMeta.appendChild(el('strong', '', this.displayName + ' (вы)'));
    meMeta.appendChild(el('small', '', 'Ведущий'));
    meRow.appendChild(meMeta);
    bd.appendChild(meRow);

    this.peers.forEach(function (peer) {
      var row = el('div', 'sk-rtc-peer-row');
      var meta = el('div', 'sk-rtc-peer-meta');
      meta.appendChild(el('strong', '', peer.name));
      var sub = (peer.moderator ? 'Ведущий' : (peer.canPublish ? 'Слово выдано' : 'Зритель')) + ' · ' + peer.iceState;
      meta.appendChild(el('small', '', sub));
      row.appendChild(meta);

      if (!peer.moderator && peer.userId) {
        if (peer.canPublish) {
          var revoke = el('button', 'sk-rtc-btn sm danger', 'Забрать');
          revoke.type = 'button';
          revoke.onclick = function () { self.setFloor(peer.userId, false); };
          row.appendChild(revoke);
        } else {
          var grant = el('button', 'sk-rtc-btn sm', 'Слово');
          grant.type = 'button';
          grant.onclick = function () { self.setFloor(peer.userId, true); };
          row.appendChild(grant);
        }
      }
      bd.appendChild(row);
    });

    this.drawerEl.appendChild(bd);
  };

  SkillUpWebinarAPI.prototype._renderDock = function () {
    var self = this;
    this.dockEl.innerHTML = '';
    var left = el('div', 'sk-rtc-dock-grp');
    var right = el('div', 'sk-rtc-dock-grp');

    if (this.canPublish) {
      var micActive = !!(this.micStream && !this.micMuted);
      var micBtn = el('button', 'sk-rtc-btn' + (micActive ? ' active' : (this.micStream ? ' danger' : '')));
      micBtn.type = 'button';
      micBtn.appendChild(makeIconSpan(micActive ? 'mic' : 'micOff'));
      micBtn.appendChild(document.createTextNode(micActive ? 'Микрофон вкл' : (this.micStream ? 'Микрофон выкл' : 'Микрофон')));
      micBtn.onclick = function () { self.toggleMic(); };
      left.appendChild(micBtn);

      var camBtn = el('button', 'sk-rtc-btn' + (this.camStream ? ' active' : ''));
      camBtn.type = 'button';
      camBtn.appendChild(makeIconSpan('cam'));
      camBtn.appendChild(document.createTextNode(this.camStream ? 'Камера вкл' : 'Камера'));
      camBtn.onclick = function () { self.toggleCamera(); };
      left.appendChild(camBtn);

      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        var scrBtn = el('button', 'sk-rtc-btn' + (this.screenStream ? ' primary' : ''));
        scrBtn.type = 'button';
        scrBtn.appendChild(makeIconSpan('screen'));
        scrBtn.appendChild(document.createTextNode(this.screenStream ? 'Остановить экран' : 'Экран'));
        scrBtn.onclick = function () { self.toggleScreen(); };
        left.appendChild(scrBtn);
      }

      if (this.moderator) {
        var isRec = !!(this.recorder && this.recorder.state === 'recording');
        var recBtn = el('button', 'sk-rtc-btn' + (isRec ? ' danger' : ''));
        recBtn.type = 'button';
        recBtn.appendChild(makeIconSpan('rec'));
        var recLabel = isRec ? ('Стоп ' + formatDuration((Date.now() - this.recStartedAt) / 1000)) : 'Запись эфира';
        var recText = document.createTextNode(recLabel);
        this.recLabelNode = isRec ? recText : null;
        recBtn.appendChild(recText);
        recBtn.onclick = function () { self.toggleRecording(); };
        right.appendChild(recBtn);

        var drBtn = el('button', 'sk-rtc-btn' + (this.drawerOpen ? ' primary' : ''));
        drBtn.type = 'button';
        drBtn.appendChild(makeIconSpan('users'));
        drBtn.appendChild(document.createTextNode('Участники'));
        if (this.hands.size > 0) {
          drBtn.appendChild(el('span', 'sk-rtc-badge', String(this.hands.size)));
        }
        drBtn.onclick = function () {
          self.drawerOpen = !self.drawerOpen;
          self._renderDrawer();
          self._renderDock();
        };
        right.appendChild(drBtn);
      }
    } else {
      var handBtn = el('button', 'sk-rtc-btn' + (this.hasRaisedHand ? ' warn' : ''));
      handBtn.type = 'button';
      handBtn.disabled = this.wsState !== 'open';
      handBtn.appendChild(makeIconSpan('hand'));
      handBtn.appendChild(document.createTextNode(this.hasRaisedHand ? 'Опустить руку' : 'Поднять руку'));
      handBtn.onclick = function () { self.toggleHand(); };
      left.appendChild(handBtn);
    }

    // Регулятор громкости для слушателей (и спикеров, слушающих других)
    var volBox = el('div', 'sk-rtc-vol');
    var muteBtn = el('button', 'sk-rtc-btn sm' + (this.remoteMuted ? ' danger' : ''));
    muteBtn.type = 'button';
    muteBtn.title = this.remoteMuted ? 'Включить звук' : 'Отключить звук входящего эфира';
    muteBtn.appendChild(makeIconSpan('vol'));
    muteBtn.appendChild(document.createTextNode(this.remoteMuted ? 'Без звука' : 'Звук'));
    muteBtn.onclick = function () { self.toggleMuteAllRemote(); };
    volBox.appendChild(muteBtn);

    var range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = '1';
    range.step = '0.05';
    range.value = this.remoteMuted ? '0' : String(this.remoteVolume);
    range.title = 'Громкость эфира';
    range.oninput = function () {
      self.setRemoteVolume(range.value);
    };
    range.onchange = function () {
      self._renderDock();
    };
    volBox.appendChild(range);
    right.appendChild(volBox);

    this.dockEl.appendChild(left);
    this.dockEl.appendChild(right);
  };

  window.JitsiMeetExternalAPI = SkillUpWebinarAPI;
  window.SkillUpWebinarAPI = SkillUpWebinarAPI;
})();
