/* WOTAN RACE — EXCOMMUNICADO GUARD (regra fundamental, 2026-12-28)
   Excommunicado sobrepoe TUDO: verificado/Diamond, license tier, selos,
   acesso verified-only, mural, editar perfil, notificacoes e login.
   Quem tenta logar/cadastrar como excommunicado, ou tem sessao aberta
   como excommunicado, cai na tela travada e nao sai dela.
   Fonte da verdade: /data/excommunicado.json (matcher identico ao de
   bayview_live/player-profile.js). Regras embutidas = fallback
   fail-closed se o fetch falhar. Wotan_Race nunca bloqueia. */
(function () {
  'use strict';
  if (typeof window !== 'undefined' && window.__wotanExcommGuard) return;

  var SESSION_KEY = 'wotan_vault_session_v1';
  var LOCK_KEY = 'wotan_excommunicado_lock_v1';
  var RULES_CACHE_KEY = 'wotan_excomm_rules_v1';
  var OWNER_EMAIL = 'wotanrace@gmail.com';
  var FALLBACK_RULES = [{"id":"madkilla","label":"mad_killa","exact":["madkilla","mad_killa","madkilla_yt","killa_mad","mad_123_kill"],"required_groups":[["\\bmad(?:d)?\\b","^mad","mad$"],["\\bkill(?:a|ah|er|z|s)?\\b","(?<!s)killa?(?:er|z|s)?"]],"compound_pairs":[["mad","kill"]],"goldMultiplier":1},{"id":"tulipsniper","label":"TulipSniper","exact":["tulipsniper","tulipsn1per","tulip_sniper","tulip_sn1per","tulip sniper","tulip sn1per","snipertulip","sn1pertulip","tulipsniper_yt","tulip_sniper_br","tulip1sniper"],"required_groups":[["\\btul[i1l]p(?:s|z)?\\b","tul[i1l]p"],["\\bsn[i1l]p(?:er|3r|ah|a|z|s)?\\b","sn[i1l]p(?:er|3r|a|z|s)?"]],"compound_pairs":[["tulip","snip"],["snip","tulip"]],"goldMultiplier":1},{"id":"ezragebait","label":"ezragebait","exact":["ezragebait","ez_ragebait","ezrage_bait","ez_rage_bait","ezrageba1t","ezrageb8","ragebait","rage_bait","rageba1t","rageb8","ragebait_ez","ezragebait_yt","ezragebait_br","ez_rage","ezrage"],"required_groups":[["\\brage\\b","r[a4@]g[e3]"],["\\bb[a4@][i1l]t\\b","b[a4@][i1l]t","b8"]],"compound_pairs":[["rage","bait"],["bait","rage"],["ez","rage"]],"goldMultiplier":1},{"id":"auto_domtore","label":"DOM_TORE","exact":["DOM_TORE","domtore"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_domt0re","label":"DOM_T0RE","exact":["DOM_T0RE","domt0re"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_yourdoomt0re","label":"Your_DOOM_T0RE","exact":["Your_DOOM_T0RE","yourdoomt0re"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_zorayz","label":"Zorayz","exact":["Zorayz","zorayz"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1},{"id":"auto_mistanugz","label":"Mista__Nugz","exact":["Mista__Nugz","mistanugz"],"required_groups":[],"compound_pairs":[],"goldMultiplier":3},{"id":"auto_drakkarus","label":"Drakkarus","exact":["Drakkarus","drakkarus"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_krawella","label":"krawella","exact":["krawella"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1,"effectiveFromMs":1798476650349},{"id":"auto_sonofagun","label":"Sonofagun","exact":["Sonofagun","sonofagun"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1,"effectiveFromMs":1798492687790}];

  var rules = FALLBACK_RULES;
  try {
    var cachedRules = JSON.parse(localStorage.getItem(RULES_CACHE_KEY) || 'null');
    if (cachedRules && Array.isArray(cachedRules.rules) && cachedRules.rules.length) {
      rules = cachedRules.rules;
    }
  } catch (_) {}

  /* Matcher: semantica identica a matchExcommunicado() do player-profile.js
     (exact case-insensitive + required_groups + compound_pairs sobre o
     nick "flat" sem pontuacao). */
  function matchExcommunicado(name, rulesOverride) {
    var raw = String(name || '').trim();
    if (!raw) return null;
    var lower = raw.toLowerCase();
    var flat = lower.replace(/[^a-z0-9]+/g, '');
    if (flat === 'wotanrace') return null; /* Wotan_Race nunca bloqueia */
    if (/\[BANNED\]/i.test(raw) || raw.indexOf('████') !== -1) {
      return { matched: true, label: raw, nickname: raw };
    }
    var list = Array.isArray(rulesOverride) ? rulesOverride : rules;
    for (var i = 0; i < list.length; i++) {
      var rule = list[i];
      if (!rule || typeof rule !== 'object') continue;
      var exact = Array.isArray(rule.exact) ? rule.exact : [];
      for (var e = 0; e < exact.length; e++) {
        if (String(exact[e] || '').trim().toLowerCase() === lower) {
          return { matched: true, label: String(rule.label || raw), nickname: raw };
        }
      }
      var groups = Array.isArray(rule.required_groups) ? rule.required_groups : [];
      if (groups.length) {
        var allOk = groups.every(function (grp) {
          return Array.isArray(grp) && grp.some(function (tok) {
            var t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
            return t && flat.indexOf(t) !== -1;
          });
        });
        if (allOk) return { matched: true, label: String(rule.label || raw), nickname: raw };
      }
      var pairs = Array.isArray(rule.compound_pairs) ? rule.compound_pairs : [];
      var pairHit = pairs.some(function (pair) {
        return Array.isArray(pair) && pair.length >= 2 && pair.every(function (tok) {
          var t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
          return t && flat.indexOf(t) !== -1;
        });
      });
      if (pairHit) return { matched: true, label: String(rule.label || raw), nickname: raw };
    }
    return null;
  }

  function isOwnerUser(user) {
    if (!user) return false;
    if (user.isAdmin === true) return true;
    return String(user.email || '').trim().toLowerCase() === OWNER_EMAIL;
  }

  function readSession() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return s && typeof s === 'object' ? s : null;
    } catch (_) { return null; }
  }

  function sessionNick(user) {
    if (!user) return '';
    var nick = String(user.nickname || user.displayNick || '').trim();
    if (nick && nick.indexOf('@') === -1) return nick;
    var dn = String(user.displayNick || '').trim();
    return dn && dn.indexOf('@') === -1 ? dn : '';
  }

  function wipeSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
    try {
      var kill = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (/vault_session|session_token|sessionToken/i.test(k) && k !== LOCK_KEY) kill.push(k);
      }
      kill.forEach(function (k) { try { localStorage.removeItem(k); } catch (_) {} });
    } catch (_) {}
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
  }

  function readLock() {
    try {
      var l = JSON.parse(localStorage.getItem(LOCK_KEY) || 'null');
      if (l && l.nick) return l;
    } catch (_) {}
    try {
      var m = document.cookie.match(/(?:^|;\s*)wotan_excommunicado_lock=([^;]*)/);
      if (m && m[1]) return { nick: decodeURIComponent(m[1]) };
    } catch (_) {}
    return null;
  }

  function persistLock(nick, label) {
    var payload = JSON.stringify({ nick: nick, label: label || nick, at: Date.now() });
    try { localStorage.setItem(LOCK_KEY, payload); } catch (_) {}
    try {
      document.cookie = 'wotan_excommunicado_lock=' + encodeURIComponent(nick) +
        '; path=/; max-age=31536000; SameSite=Lax' +
        (window.location.protocol === 'https:' ? '; Secure' : '');
    } catch (_) {}
  }

  var locked = false;
  var lockNick = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function buildOverlay() {
    var ov = document.createElement('div');
    ov.id = 'wotanExcommLock';
    ov.setAttribute('role', 'alertdialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Você está excommunicado');
    ov.tabIndex = -1;
    ov.innerHTML =
      '<style>' +
      '#wotanExcommLock{position:fixed!important;inset:0!important;z-index:2147483647!important;' +
      'background:radial-gradient(circle at 50% 38%,#2a0508 0%,#120203 46%,#000 100%)!important;' +
      'color:#f5e9d0!important;display:flex!important;align-items:center!important;justify-content:center!important;' +
      'font-family:Georgia,"Times New Roman",serif!important;text-align:center!important;' +
      'padding:24px!important;box-sizing:border-box!important;overflow:hidden!important;' +
      'user-select:none!important;-webkit-user-select:none!important;cursor:not-allowed!important}' +
      '#wotanExcommLock .wx-frame{border:1px solid rgba(201,162,39,.75);outline:1px solid rgba(201,162,39,.25);outline-offset:6px;' +
      'padding:44px 40px;max-width:760px;width:100%;background:rgba(0,0,0,.55);box-shadow:0 0 80px rgba(180,0,20,.35),inset 0 0 60px rgba(0,0,0,.8)}' +
      '#wotanExcommLock .wx-seal{font-size:15px;letter-spacing:.55em;color:#c9a227;margin-bottom:18px}' +
      '#wotanExcommLock .wx-nick{font-family:Arial,Helvetica,sans-serif;font-size:15px;letter-spacing:.3em;color:#ff4655;margin-bottom:10px;word-break:break-all}' +
      '#wotanExcommLock h1{font-size:clamp(30px,6vw,54px);line-height:1.08;margin:0 0 22px;color:#fff;' +
      'letter-spacing:.06em;text-shadow:0 0 24px rgba(255,30,45,.65),0 2px 0 #000;font-weight:700}' +
      '#wotanExcommLock .wx-line{font-size:clamp(16px,2.6vw,21px);line-height:1.55;margin:0 auto 12px;max-width:620px;color:#f0e2c4}' +
      '#wotanExcommLock .wx-run{font-size:clamp(26px,5vw,42px);letter-spacing:.5em;margin:26px 0 6px;color:#ff1e2d;' +
      'font-weight:700;text-shadow:0 0 26px rgba(255,30,45,.8)}' +
      '#wotanExcommLock .wx-en{font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:.14em;' +
      'color:rgba(240,226,196,.55);margin-top:20px;line-height:1.7;text-transform:uppercase}' +
      '</style>' +
      '<div class="wx-frame">' +
      '<div class="wx-seal">— CONTINENTAL —</div>' +
      '<div class="wx-nick">' + esc(lockNick) + '</div>' +
      '<h1>VOCÊ ESTÁ EXCOMMUNICADO</h1>' +
      '<p class="wx-line">Há uma ordem de recompensa ativa sobre você.</p>' +
      '<p class="wx-line">Não há nenhuma segurança oferecida pelos hotéis e as regras do Continental estão ativas.</p>' +
      '<div class="wx-run">CORRA.</div>' +
      '<div class="wx-en">You are excommunicado. An active bounty order is upon you.<br>' +
      'No hotel offers you safety. The Continental rules are in effect. Run.</div>' +
      '</div>';
    return ov;
  }

  function assertOverlay() {
    if (!locked) return;
    var ov = document.getElementById('wotanExcommLock');
    if (!ov) {
      ov = buildOverlay();
      (document.body || document.documentElement).appendChild(ov);
    }
    try {
      document.documentElement.style.setProperty('overflow', 'hidden', 'important');
      if (document.body) document.body.style.setProperty('overflow', 'hidden', 'important');
    } catch (_) {}
    try { if (document.activeElement !== ov) ov.focus({ preventScroll: true }); } catch (_) {}
  }

  function lock(nick, label) {
    var cleanNick = String(nick || '').trim() || 'EXCOMMUNICADO';
    if (locked && lockNick === cleanNick) { assertOverlay(); return; }
    locked = true;
    lockNick = cleanNick;
    persistLock(cleanNick, label);
    wipeSession();
    assertOverlay();
  }

  function checkSession() {
    if (locked) { assertOverlay(); return true; }
    var s = readSession();
    var user = s && s.user;
    if (user && !isOwnerUser(user)) {
      var nick = sessionNick(user);
      var hit = nick && matchExcommunicado(nick);
      if (hit) { lock(nick, hit.label); return true; }
    }
    return false;
  }

  function checkLockFlag() {
    var l = readLock();
    if (l && l.nick && String(l.nick).toLowerCase().replace(/[^a-z0-9]+/g, '') !== 'wotanrace') {
      lock(l.nick, l.label);
      return true;
    }
    return false;
  }

  /* ---- interceptacao de requisicoes (login/cadastro/acoes) ---- */
  var AUTH_ACTIONS = {
    emailLogin: 1, emailRegister: 1, setNickname: 1, claimDriverProfile: 1,
    redeemPlayerClaimCode: 1, verifyPlayerClaimCode: 1,
    setPlayerClaimPassword: 1, generatePlayerClaimCode: 1
  };

  function inspectPayload(data) {
    if (!data || typeof data !== 'object') return false;
    var action = String(data.action || '');
    if (AUTH_ACTIONS[action]) {
      var candidates = [data.nickname, data.identifier, data.email, data.nick];
      for (var i = 0; i < candidates.length; i++) {
        var v = String(candidates[i] || '').trim();
        if (!v || v.indexOf('@') !== -1) continue;
        var hit = matchExcommunicado(v);
        if (hit) { lock(v, hit.label); return true; }
      }
    }
    if (data.sessionToken) return checkSession();
    return false;
  }

  function inspectResponseData(data) {
    if (!data || typeof data !== 'object') return;
    if (data.excommunicated === true) {
      lock(data.nickname || lockNick || 'EXCOMMUNICADO', data.label);
      return;
    }
    var user = data.user;
    if (user && !isOwnerUser(user)) {
      var nick = sessionNick(user);
      var hit = nick && matchExcommunicado(nick);
      if (hit) lock(nick, hit.label);
    }
  }

  function neverResolve() { return new Promise(function () {}); }

  if (typeof window !== 'undefined' && typeof window.fetch === 'function' && !window.__wotanExcommFetchWrapped) {
    window.__wotanExcommFetchWrapped = true;
    var nativeFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (locked) { assertOverlay(); return neverResolve(); }
        var body = init && init.body;
        if (typeof body === 'string' && body.charAt(0) === '{') {
          var data = null;
          try { data = JSON.parse(body); } catch (_) {}
          if (data && inspectPayload(data)) return neverResolve(); /* senha nunca sai */
        }
        if (checkSession()) return neverResolve();
      } catch (_) {}
      var result = nativeFetch(input, init);
      try {
        result.then(function (res) {
          try {
            if (res && typeof res.clone === 'function') {
              res.clone().json().then(inspectResponseData).catch(function () {});
            }
          } catch (_) {}
        }).catch(function () {});
      } catch (_) {}
      return result;
    };
  }

  if (typeof window !== 'undefined' && window.XMLHttpRequest && !window.__wotanExcommXhrWrapped) {
    window.__wotanExcommXhrWrapped = true;
    var xhrSend = window.XMLHttpRequest.prototype.send;
    window.XMLHttpRequest.prototype.send = function (body) {
      try {
        if (locked) { assertOverlay(); return; }
        if (typeof body === 'string' && body.charAt(0) === '{') {
          var data = null;
          try { data = JSON.parse(body); } catch (_) {}
          if (data && inspectPayload(data)) return;
        }
        if (checkSession()) return;
        var self = this;
        this.addEventListener('load', function () {
          try { inspectResponseData(JSON.parse(self.responseText || 'null')); } catch (_) {}
        });
      } catch (_) {}
      return xhrSend.apply(this, arguments);
    };
  }

  /* ---- formularios de login/cadastro ---- */
  function scanForm(form) {
    if (!form || !form.querySelectorAll) return false;
    var inputs = form.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      var type = String(el.type || '').toLowerCase();
      if (type === 'password' || type === 'hidden' || type === 'checkbox' || type === 'radio') continue;
      var hint = (el.id + ' ' + el.name + ' ' + (el.placeholder || '')).toLowerCase();
      var isNickField = /nick|authemailinput|authemailnickinput|nickmodalinput|identifier|login|user/.test(hint);
      if (!isNickField) continue;
      var v = String(el.value || '').trim();
      if (!v || v.indexOf('@') !== -1) continue;
      var hit = matchExcommunicado(v);
      if (hit) { lock(v, hit.label); return true; }
    }
    return false;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('submit', function (ev) {
      try {
        if (locked || scanForm(ev.target) || checkSession()) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          assertOverlay();
        }
      } catch (_) {}
    }, true);

    ['keydown', 'keyup', 'keypress', 'contextmenu', 'wheel', 'touchmove'].forEach(function (type) {
      document.addEventListener(type, function (ev) {
        if (locked) { ev.preventDefault(); ev.stopImmediatePropagation(); assertOverlay(); }
      }, { capture: true, passive: false });
    });
    document.addEventListener('click', function (ev) {
      if (locked) { ev.preventDefault(); ev.stopImmediatePropagation(); assertOverlay(); }
    }, true);
  }

  /* ---- atualiza regras da fonte da verdade e re-checa ---- */
  function refreshRules() {
    try {
      var url = '/data/excommunicado.json?_=' + Math.floor(Date.now() / 60000);
      var f = window.__wotanExcommFetchWrapped && window.fetch ? window.fetch : null;
      /* usa fetch nativo via wrapper: payload sem action/session nao e barrado */
      (f || fetch)(url, { cache: 'default' }).then(function (r) {
        return r && r.ok ? r.json() : null;
      }).then(function (d) {
        if (d && Array.isArray(d.rules) && d.rules.length) {
          rules = d.rules;
          try {
            localStorage.setItem(RULES_CACHE_KEY, JSON.stringify({ at: Date.now(), rules: rules }));
          } catch (_) {}
          checkSession();
        }
      }).catch(function () {});
    } catch (_) {}
  }

  /* ---- boot ---- */
  if (typeof window !== 'undefined') {
    window.__wotanExcommGuard = true;
    window.WotanExcommGuard = {
      match: function (name) { return matchExcommunicado(name); },
      isExcommunicado: function (name) { return Boolean(matchExcommunicado(name)); },
      lock: lock,
      isLocked: function () { return locked; }
    };
    if (!checkLockFlag()) checkSession();
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
          if (!checkLockFlag()) checkSession();
          assertOverlay();
        });
      }
      try {
        var mo = new MutationObserver(function () { if (locked) assertOverlay(); });
        mo.observe(document.documentElement, { childList: true, subtree: false });
      } catch (_) {}
    }
    window.addEventListener('storage', function () {
      if (!checkLockFlag()) checkSession();
    });
    window.addEventListener('focus', function () {
      if (!checkLockFlag()) checkSession();
    });
    window.setInterval(function () {
      if (locked) { assertOverlay(); persistLock(lockNick, lockNick); }
      else if (!checkLockFlag()) checkSession();
    }, 1000);
    refreshRules();
    window.setInterval(refreshRules, 120000);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { matchExcommunicado: matchExcommunicado, FALLBACK_RULES: FALLBACK_RULES };
  }
})();
