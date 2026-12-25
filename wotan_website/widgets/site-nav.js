(function () {
  const SESSION_KEY = 'wotan_vault_session_v1';
  const ADMIN_OPTOUT_KEY = 'wotan_admin_browser_optout';
  const OWNER_EMAIL = 'wotanrace@gmail.com';
  const GEO_CACHE_KEY = 'wotan_geo_cc_v1';
  const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec';

  function ensureDoomPillStyles() {
    if (typeof document === 'undefined' || document.getElementById('wotanDoomPillStyle')) return;
    const style = document.createElement('style');
    style.id = 'wotanDoomPillStyle';
    style.textContent = `
      .top-nav .nav-pill.doom-nav-pill,
      .top-nav .nav-pill.doom-nav-pill:visited {
        position: relative !important;
        overflow: hidden !important;
        isolation: isolate;
        background: radial-gradient(circle at 50% 65%, rgba(12, 62, 18, 0.92) 0%, #030a04 68%, #010301 100%) !important;
        border: 1px solid rgba(57, 255, 20, 0.62) !important;
        color: #9dff8c !important;
        text-shadow: 0 0 8px rgba(57, 255, 20, 0.58) !important;
        box-shadow: 0 0 10px rgba(57, 255, 20, 0.22), inset 0 0 9px rgba(20, 120, 34, 0.28) !important;
        animation: wotanDoomPillPulse 3.2s ease-in-out infinite;
      }
      .top-nav .nav-pill.doom-nav-pill:hover,
      .top-nav .nav-pill.doom-nav-pill.active,
      .top-nav .nav-pill.doom-nav-pill.active:hover {
        background: radial-gradient(circle at 50% 60%, rgba(20, 102, 28, 0.95) 0%, #041206 66%, #010402 100%) !important;
        border-color: #39ff14 !important;
        color: #e2ffdc !important;
        text-shadow: 0 0 10px rgba(57, 255, 20, 0.85) !important;
        box-shadow: 0 0 16px rgba(57, 255, 20, 0.45), inset 0 0 12px rgba(57, 255, 20, 0.26) !important;
      }
      .doom-nav-pill .doom-pill-label,
      .infernal-nav-pill .doom-pill-label,
      .valhalla-nav-pill .doom-pill-label {
        position: relative;
        z-index: 2;
      }
      .doom-nav-pill .doom-pill-sparks,
      .infernal-nav-pill .doom-pill-sparks,
      .valhalla-nav-pill .doom-pill-sparks {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 1;
        overflow: hidden;
        border-radius: inherit;
      }
      .doom-nav-pill .doom-pill-sparks i,
      .infernal-nav-pill .doom-pill-sparks i,
      .valhalla-nav-pill .doom-pill-sparks i {
        position: absolute;
        bottom: -4px;
        width: 2.5px;
        height: 2.5px;
        border-radius: 50%;
        background: #4dff3a;
        box-shadow: 0 0 5px #39ff14;
        opacity: 0;
        animation: wotanDoomSpark 2.8s linear infinite;
      }
      .doom-nav-pill .doom-pill-sparks i:nth-child(1), .infernal-nav-pill .doom-pill-sparks i:nth-child(1), .valhalla-nav-pill .doom-pill-sparks i:nth-child(1) { left: 12%; animation-duration: 2.4s; animation-delay: 0s; }
      .doom-nav-pill .doom-pill-sparks i:nth-child(2), .infernal-nav-pill .doom-pill-sparks i:nth-child(2), .valhalla-nav-pill .doom-pill-sparks i:nth-child(2) { left: 28%; width: 2px; height: 2px; animation-duration: 3.1s; animation-delay: 0.7s; }
      .doom-nav-pill .doom-pill-sparks i:nth-child(3), .infernal-nav-pill .doom-pill-sparks i:nth-child(3), .valhalla-nav-pill .doom-pill-sparks i:nth-child(3) { left: 46%; animation-duration: 2.2s; animation-delay: 1.3s; }
      .doom-nav-pill .doom-pill-sparks i:nth-child(4), .infernal-nav-pill .doom-pill-sparks i:nth-child(4), .valhalla-nav-pill .doom-pill-sparks i:nth-child(4) { left: 63%; width: 2px; height: 2px; animation-duration: 2.9s; animation-delay: 0.3s; }
      .doom-nav-pill .doom-pill-sparks i:nth-child(5), .infernal-nav-pill .doom-pill-sparks i:nth-child(5), .valhalla-nav-pill .doom-pill-sparks i:nth-child(5) { left: 78%; animation-duration: 2.6s; animation-delay: 1.8s; }
      .doom-nav-pill .doom-pill-sparks i:nth-child(6), .infernal-nav-pill .doom-pill-sparks i:nth-child(6), .valhalla-nav-pill .doom-pill-sparks i:nth-child(6) { left: 90%; width: 1.8px; height: 1.8px; animation-duration: 3.3s; animation-delay: 1.0s; }
      @keyframes wotanDoomPillPulse {
        0%, 100% { box-shadow: 0 0 9px rgba(57, 255, 20, 0.2), inset 0 0 8px rgba(20, 120, 34, 0.25); }
        50% { box-shadow: 0 0 15px rgba(57, 255, 20, 0.36), inset 0 0 12px rgba(57, 255, 20, 0.22); }
      }
      @keyframes wotanDoomSpark {
        0% { transform: translateY(0) translateX(0) scale(0.7); opacity: 0; }
        20% { opacity: 0.9; }
        65% { opacity: 0.65; }
        100% { transform: translateY(-28px) translateX(4px) scale(0.35); opacity: 0; }
      }
      .top-nav .nav-pill.infernal-nav-pill,
      .top-nav .nav-pill.infernal-nav-pill:visited {
        position: relative !important;
        overflow: hidden !important;
        isolation: isolate;
        background: radial-gradient(circle at 50% 65%, rgba(86, 22, 4, 0.92) 0%, #0d0200 68%, #030000 100%) !important;
        border: 1px solid rgba(255, 92, 24, 0.65) !important;
        color: #ffb87a !important;
        text-shadow: 0 0 8px rgba(255, 86, 20, 0.62) !important;
        box-shadow: 0 0 10px rgba(255, 82, 16, 0.24), inset 0 0 9px rgba(140, 32, 6, 0.3) !important;
        animation: wotanInfPillPulse 3.2s ease-in-out infinite;
      }
      .top-nav .nav-pill.infernal-nav-pill:hover,
      .top-nav .nav-pill.infernal-nav-pill.active,
      .top-nav .nav-pill.infernal-nav-pill.active:hover {
        background: radial-gradient(circle at 50% 60%, rgba(132, 34, 6, 0.95) 0%, #160401 66%, #050100 100%) !important;
        border-color: #ff6a1f !important;
        color: #ffe8d2 !important;
        text-shadow: 0 0 10px rgba(255, 110, 32, 0.9) !important;
        box-shadow: 0 0 16px rgba(255, 86, 20, 0.48), inset 0 0 12px rgba(255, 92, 24, 0.28) !important;
      }
      .infernal-nav-pill .doom-pill-sparks i { background: #ff7a1f; box-shadow: 0 0 5px #ff4500; }
      .infernal-nav-pill .doom-pill-sparks i:nth-child(3n) { background: #ffd066; box-shadow: 0 0 5px #ff9100; }
      @keyframes wotanInfPillPulse {
        0%, 100% { box-shadow: 0 0 9px rgba(255, 82, 16, 0.22), inset 0 0 8px rgba(130, 30, 5, 0.28); }
        50% { box-shadow: 0 0 15px rgba(255, 92, 24, 0.38), inset 0 0 12px rgba(255, 82, 16, 0.24); }
      }
      .top-nav .nav-pill.valhalla-nav-pill,
      .top-nav .nav-pill.valhalla-nav-pill:visited {
        position: relative !important;
        overflow: hidden !important;
        isolation: isolate;
        background: radial-gradient(circle at 50% 60%, rgba(140, 102, 12, 0.94) 0%, #241903 68%, #090600 100%) !important;
        border: 1px solid rgba(255, 215, 0, 0.72) !important;
        color: #fff0a6 !important;
        text-shadow: 0 0 9px rgba(255, 215, 0, 0.75) !important;
        box-shadow: 0 0 12px rgba(255, 215, 0, 0.28), inset 0 0 10px rgba(212, 165, 24, 0.32) !important;
        animation: wotanValPillPulse 3.2s ease-in-out infinite;
      }
      .top-nav .nav-pill.valhalla-nav-pill:hover,
      .top-nav .nav-pill.valhalla-nav-pill.active,
      .top-nav .nav-pill.valhalla-nav-pill.active:hover {
        background: radial-gradient(circle at 50% 55%, rgba(196, 146, 18, 0.96) 0%, #3a2904 66%, #120c01 100%) !important;
        border-color: #ffe86e !important;
        color: #ffffff !important;
        text-shadow: 0 0 12px rgba(255, 232, 110, 0.95) !important;
        box-shadow: 0 0 18px rgba(255, 215, 0, 0.56), inset 0 0 14px rgba(255, 215, 0, 0.34) !important;
      }
      .valhalla-nav-pill .doom-pill-sparks i { background: #ffe47a; box-shadow: 0 0 6px #ffd700; }
      .valhalla-nav-pill .doom-pill-sparks i:nth-child(2n) { background: #ffffff; box-shadow: 0 0 6px #ffe875; }
      @keyframes wotanValPillPulse {
        0%, 100% { box-shadow: 0 0 10px rgba(255, 215, 0, 0.24), inset 0 0 9px rgba(200, 150, 20, 0.28); }
        50% { box-shadow: 0 0 18px rgba(255, 224, 96, 0.48), inset 0 0 13px rgba(255, 215, 0, 0.32); }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  ensureDoomPillStyles();

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getHomeHref(root) {
    return window.location.protocol.startsWith('http') ? '/' : (root + 'index.html');
  }

  function readSession() {
    if (window.WotanApp && typeof window.WotanApp.getVaultState === 'function') {
      try {
        const st = window.WotanApp.getVaultState();
        if (st && (st.sessionToken || st.user)) return { sessionToken: String(st.sessionToken || ''), user: st.user || null };
      } catch (_) {}
    }
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
      return s && (s.sessionToken || s.user) ? s : null;
    } catch (_) {
      return null;
    }
  }

  function isOwnerIdentity(user) {
    if (!user) return false;
    if (user.isAdmin === true) return true;
    return String(user.email || '').trim().toLowerCase() === OWNER_EMAIL;
  }

  function markAdminOptOutIfOwner(user) {
    if (isOwnerIdentity(user)) {
      try { localStorage.setItem(ADMIN_OPTOUT_KEY, '1'); } catch (_) {}
      return true;
    }
    return false;
  }

  function getDisplayNick(user) {
    if (!user) return 'PILOT';
    if (user.displayNick) return user.displayNick;
    if (user.nickname && String(user.nickname).indexOf('@') === -1) return user.nickname;
    return 'SET NICKNAME';
  }

  function render(activeKey, root) {
    ensureDoomPillStyles();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const homeHref = getHomeHref(root);
    const isBayviewRoute = Boolean(
      (document.body && document.body.dataset && document.body.dataset.liveRoute === 'bayview-live') ||
      /\/bayview_live(?:\/|$)/i.test(window.location.pathname || '')
    );
    let effectiveKey = activeKey === 'standings' || activeKey === 'past-winners-khandestine' ? 'league2027' : activeKey;
    if (effectiveKey === 'infernal' || effectiveKey === 'valhalla') effectiveKey = 'doom';
    if (isBayviewRoute) effectiveKey = 'bayview-live';

    const renderItemHtml = i => `
      <a class="nav-pill ${i.live ? 'live-pill' : ''} ${i.doom ? 'doom-nav-pill' : ''} ${i.infernal ? 'infernal-nav-pill' : ''} ${i.valhalla ? 'valhalla-nav-pill' : ''} ${effectiveKey === i.key ? 'active' : ''}" href="${i.href}"${i.navKey ? ` data-nav-key="${i.navKey}"` : ''}>
        ${(i.doom || i.infernal || i.valhalla) ? `<span class="doom-pill-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="doom-pill-label">${i.label}</span>` : `${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}`}
      </a>
    `;

    const session = readSession();
    if (session && session.user) markAdminOptOutIfOwner(session.user);
    const showKhanAdmin = Boolean(session && session.user && session.user.isAdmin);

    const itemsAfterPortal = [
      { key: 'bayview-live', navKey: 'bayview-live', label: 'BAYVIEW', href: linkBase + 'bayview_live/' },
      { key: 'goat-cup', label: 'GOAT', href: linkBase + 'goat_cup/' },
      { key: 'league2027', label: '2027 LEAGUE', href: linkBase + 'league/' },
      { key: 'doom', label: 'DOOM', href: linkBase + 'doom/', doom: true },
      ...(showKhanAdmin ? [{ key: 'khan', label: 'KHAN', href: linkBase + 'khan/' }] : []),
      { key: 'dvds', label: 'DVD', href: linkBase + 'dvds/' },
      { key: 'magazines', label: 'MAG', href: linkBase + 'magazines/' },
      { key: 'bvtv', label: 'LIVE', href: linkBase + 'bvtv/', live: true },
      { key: 'community', label: 'COMMUNITY', href: linkBase + 'community/' },
      { key: 'socials', label: 'LINKS', href: linkBase + 'socials/' },
    ];

    return `
      <nav class="top-nav" aria-label="Primary Navigation">
        <span class="nav-language-control" aria-label="Language: English"><span class="nav-language-dot"></span><span role="img" aria-label="English">🇬🇧</span><span>EN</span></span>
        <a class="nav-brand" href="${homeHref}">
          <span style="display:inline-flex;align-items:center;gap:8px;"><span class="nav-dot"></span><span>wotanrace.org</span></span>
        </a>
        <button type="button" id="navMobileToggle" class="nav-mobile-toggle" aria-label="Open menu" aria-expanded="false"><span class="nav-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span></button>
        <div class="nav-links" id="navMobileMenu">
          <button type="button" id="navMobileClose" class="nav-mobile-close" aria-label="Close menu"><span class="nav-close-icon" aria-hidden="true">×</span></button>
          ${renderItemHtml({ key: 'home', label: 'PORTAL', href: homeHref })}
          ${itemsAfterPortal.map(renderItemHtml).join('')}
        </div>
        <div id="navAuthSlot" class="nav-auth-slot"></div>
      </nav>
    `;
  }

  function hydrateAuthSlot(root, onSessionChange) {
    const slot = document.getElementById('navAuthSlot');
    if (!slot) return;
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const homeHref = getHomeHref(root);
    const session = readSession();
    const user = session ? session.user : null;

    if (!user) {
      slot.innerHTML = `
        <button type="button" id="navLoginBtn" class="nav-login-btn nav-login-ghost-btn">LOGIN</button>
        <button type="button" id="navRegisterBtn" class="nav-login-btn nav-register-btn">REGISTER</button>
      `;
      const loginBtn = document.getElementById('navLoginBtn');
      const regBtn = document.getElementById('navRegisterBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', () => {
          if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
            window.WotanApp.openAuthModal(null, 'Sign in to Wotan Race.', { mode: 'login' });
          } else {
            window.location.href = homeHref;
          }
        });
      }
      if (regBtn) {
        regBtn.addEventListener('click', () => {
          if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
            window.WotanApp.openAuthModal(null, 'Create your Wotan Race Pilot account.', { mode: 'register' });
          } else {
            window.location.href = homeHref;
          }
        });
      }
      return;
    }

    const profileHref = linkBase + 'profile/';
    const nick = getDisplayNick(user);
    const hasPhoto = Boolean(user.avatarUrl);
    const isProfilePage = document.body && document.body.dataset && document.body.dataset.page === 'profile';

    slot.innerHTML = `
      <a class="nav-profile-dot ${isProfilePage ? 'active' : ''}" href="${profileHref}" aria-label="Open Pilot Profile (${escHtml(nick)})" title="${escHtml(nick)}">
        ${hasPhoto ? `<img class="nav-profile-dot-img" src="${escHtml(user.avatarUrl)}" alt="${escHtml(nick)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
        <svg class="nav-profile-dot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="8.5" r="4"></circle>
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path>
        </svg>
      </a>
      <button type="button" id="navLogoutBtn" class="nav-login-btn nav-logout-btn" title="Sign out">LOGOUT</button>
    `;
    const outBtn = document.getElementById('navLogoutBtn');
    if (outBtn) {
      outBtn.addEventListener('click', () => {
        try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
        if (typeof onSessionChange === 'function') onSessionChange();
      });
    }
  }

  function guessCountryFallback(tz, lang) {
    const TZ_CC = {
      'America/Sao_Paulo': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR', 'America/Manaus': 'BR', 'America/Belem': 'BR',
      'America/Argentina/Buenos_Aires': 'AR', 'America/Buenos_Aires': 'AR',
      'America/Santiago': 'CL', 'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Mexico_City': 'MX', 'America/Montevideo': 'UY',
      'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT',
      'Europe/Lisbon': 'PT', 'Europe/Warsaw': 'PL', 'Europe/Kiev': 'UA', 'Europe/Kyiv': 'UA', 'Europe/Moscow': 'RU',
      'Europe/Istanbul': 'TR', 'Asia/Istanbul': 'TR', 'Asia/Dubai': 'AE', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR',
      'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Toronto': 'CA',
      'Pacific/Auckland': 'NZ', 'Australia/Sydney': 'AU',
    };
    if (tz && TZ_CC[tz]) return TZ_CC[tz];
    const m = String(lang || '').match(/[-_]([A-Za-z]{2})$/);
    if (m) return m[1].toUpperCase();
    return 'UN';
  }

  async function resolveCountryFast(tz, lang) {
    try {
      const cached = sessionStorage.getItem(GEO_CACHE_KEY);
      if (cached && /^[A-Z]{2}$/.test(cached)) return cached;
    } catch (_) {}
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 950);
      const res = await fetch('https://api.country.is/', { signal: ctrl.signal, cache: 'force-cache' });
      clearTimeout(tid);
      if (res.ok) {
        const data = await res.json();
        const cc = String((data && data.country) || '').trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(cc)) {
          try { sessionStorage.setItem(GEO_CACHE_KEY, cc); } catch (_) {}
          return cc;
        }
      }
    } catch (_) {}
    return guessCountryFallback(tz, lang);
  }

  function normalizeReferrerSource() {
    try {
      const ref = String(document.referrer || '').trim();
      if (!ref) return 'Direct / Bookmark';
      const u = new URL(ref);
      const host = String(u.hostname || '').toLowerCase().replace(/^www\./, '');
      if (!host) return 'Direct / Bookmark';
      if (host === 'wotanrace.org' || host.endsWith('.wotanrace.org')) return 'wotanrace.org (internal)';
      return host.slice(0, 48);
    } catch (_) {
      return 'Direct / Bookmark';
    }
  }

  function startPageTracker() {
    if (!window.location.protocol.startsWith('http')) return;
    if (window.__wotanStatusTrackerStarted) return;
    window.__wotanStatusTrackerStarted = true;

    const rawPath = String(window.location.pathname || '/').toLowerCase().replace(/index\.html$/i, '');
    const pagePath = (rawPath.startsWith('/') ? rawPath : '/' + rawPath).replace(/\/+$/, '/') || '/';
    if (pagePath === '/status/' || pagePath === '/admin/' || pagePath.startsWith('/status/') || pagePath.startsWith('/admin/')) {
      return;
    }

    function isExcludedBrowser() {
      try {
        if (localStorage.getItem(ADMIN_OPTOUT_KEY) === '1') return true;
      } catch (_) {}
      const auth = readSession();
      return Boolean(auth && auth.user && markAdminOptOutIfOwner(auth.user));
    }

    if (isExcludedBrowser()) return;

    const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || DEFAULT_API_URL).trim();
    const visitId = 'v_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } })();
    const lang = String(navigator.language || '').slice(0, 16);
    const source = normalizeReferrerSource();
    let countryCode = guessCountryFallback(tz, lang);
    let pendingMs = 0;
    let visibleStart = document.visibilityState === 'visible' ? Date.now() : 0;
    let joinSent = false;

    function sendEvent(eventType, deltaMs, useBeacon) {
      const url = apiUrl();
      if (!url || isExcludedBrowser()) return;
      const auth = readSession();
      const body = JSON.stringify({
        action: 'trackPageView',
        pagePath: pagePath,
        eventType: eventType,
        visitId: visitId,
        deltaMs: Math.max(0, Math.min(120000, Math.round(deltaMs || 0))),
        sessionToken: (auth && auth.sessionToken) || '',
        country: countryCode,
        source: source,
        lang: lang,
        tz: tz,
      });
      try {
        if (useBeacon && navigator.sendBeacon) {
          const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
          if (navigator.sendBeacon(url, blob)) return;
        }
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body,
          keepalive: true,
          cache: 'no-store'
        }).catch(() => {});
      } catch (_) {}
    }

    function flush(eventType, useBeacon) {
      const now = Date.now();
      if (visibleStart) {
        pendingMs += Math.max(0, now - visibleStart);
        visibleStart = document.visibilityState === 'visible' ? now : 0;
      }
      const delta = pendingMs;
      pendingMs = 0;
      if (eventType !== 'join' && delta < 1000) return;
      sendEvent(eventType, delta, useBeacon);
    }

    async function sendInitialJoin() {
      if (joinSent || isExcludedBrowser()) return;
      if (!apiUrl()) return;
      countryCode = await resolveCountryFast(tz, lang);
      if (joinSent || isExcludedBrowser()) return;
      joinSent = true;
      sendEvent('join', 0, false);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(sendInitialJoin, 150));
    } else {
      setTimeout(sendInitialJoin, 150);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flush('leave', true);
      } else {
        visibleStart = Date.now();
      }
    });
    window.addEventListener('pagehide', () => flush('leave', true));
    window.addEventListener('beforeunload', () => flush('leave', true));
    window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isExcludedBrowser()) {
        flush('heartbeat', true);
      }
    }, 30000);
  }

  function mount(target, activeKey, root) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return;
    const prefix = typeof root === 'string' ? root : '../';

    const draw = () => {
      el.innerHTML = `<div class="page-shell" style="padding-bottom:0;">${render(activeKey, prefix)}</div>`;
      const toggle = document.getElementById('navMobileToggle');
      const menu = document.getElementById('navMobileMenu');
      const closeBtn = document.getElementById('navMobileClose');
      const setOpen = open => {
        document.body.classList.toggle('mobile-nav-open', open);
        if (menu) menu.classList.toggle('open', open);
        if (toggle) toggle.setAttribute('aria-expanded', String(open));
      };
      if (toggle) toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('mobile-nav-open')));
      if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
      if (menu) menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
      hydrateAuthSlot(prefix, draw);
    };

    draw();
  }

  function initNavHooks() {
    const s = readSession();
    if (s && s.user) markAdminOptOutIfOwner(s.user);
    startPageTracker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNavHooks);
  else initNavHooks();

  window.WotanSiteNavSyncAdmin = function () {
    const s = readSession();
    if (s && s.user) markAdminOptOutIfOwner(s.user);
  };
  window.WotanSiteNav = { render: render, mount: mount };
})();
