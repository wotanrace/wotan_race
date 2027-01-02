(function () {
  const userAgent = navigator.userAgent || '';
  const isTouchCapable = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window || (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  const screenWidth = (window.screen && window.screen.width) || window.innerWidth || 390;
  const screenHeight = (window.screen && window.screen.height) || window.innerHeight || 800;
  const shortSide = Math.min(screenWidth, screenHeight);
  const samsungInternet = /SamsungBrowser/i.test(userAgent)
    && !/SmartTV|Tizen/i.test(userAgent)
    && ((isTouchCapable && (shortSide <= 900 || (window.devicePixelRatio || 1) >= 2)) || /Android|Mobile/i.test(userAgent));
  function syncSamsungMobileViewport() {
    if (!samsungInternet) return;
    document.documentElement.dataset.samsungMobile = 'true';
    document.documentElement.classList.add('samsung-mobile-force');
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport && document.head) {
      viewport = document.createElement('meta');
      viewport.setAttribute('name', 'viewport');
      document.head.appendChild(viewport);
    }
    if (viewport) {
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover');
    }
    const targetMobileW = Math.max(360, Math.min(430, shortSide > 0 && shortSide <= 540 ? shortSide : 390));
    if (window.innerWidth > 640) {
      document.documentElement.style.zoom = (window.innerWidth / targetMobileW).toFixed(4);
    } else {
      document.documentElement.style.zoom = '';
    }
  }
  if (samsungInternet) {
    syncSamsungMobileViewport();
    window.addEventListener('DOMContentLoaded', syncSamsungMobileViewport);
    window.addEventListener('resize', syncSamsungMobileViewport, { passive: true });
    window.addEventListener('orientationchange', syncSamsungMobileViewport, { passive: true });
    window.addEventListener('pageshow', syncSamsungMobileViewport, { passive: true });
  }
  function isSamsungForcedMobile() {
    return document.documentElement.dataset.samsungMobile === 'true';
  }
  const cfg = window.WOTAN_CONFIG;
  if (!cfg) return;

  const ICONS = {
    nickname: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 13a8 8 0 0 1 16 0"/><path d="M5 13l2 4h10l2-4"/></svg>',
    discord: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/></svg>',
    nationality: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>',
    primaryCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 14l2-5h10l4 4v3H3v-2z"/><circle cx="7.5" cy="16.5" r="1.5" fill="currentColor"/><circle cx="16.5" cy="16.5" r="1.5" fill="currentColor"/></svg>',
    backupCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13l7-6 7 6"/><path d="M5 19l7-6 7 6"/></svg>',
    bestUtc: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7s-.2-1.7-1-2.4c-.9-1-1.9-1-2.4-1C16.2 3.3 12 3.3 12 3.3h0s-4.2 0-7.6.3c-.5.1-1.5.1-2.4 1C1.2 5.3 1 7 1 7S.8 9 .8 11v1.9c0 2 .2 4 .2 4s.2 1.7 1 2.4c.9 1 2.1.9 2.6 1 1.9.2 7.4.3 7.4.3s4.2 0 7.6-.3c.5-.1 1.5-.1 2.4-1 .8-.7 1-2.4 1-2.4s.2-2 .2-4V11c0-2-.2-4-.2-4zM9.7 15.2V8.8l6.3 3.2-6.3 3.2z"/></svg>',
    twitch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.3 2L3 5.4V19h4.6v3h2.8l3-3h4l4.6-4.6V2H4.3zm15.8 11.4l-2.8 2.8h-4.6l-2.6 2.6v-2.6H6.2V4h13.9v9.4z"/><path d="M15.4 6.8h2v5.4h-2zm-5.4 0h2v5.4h-2z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.8 4.8 0 0 1 15 2h-3.4v13.2a2.9 2.9 0 1 1-2-2.7V9a6.4 6.4 0 1 0 5.4 6.3V8.6a8.2 8.2 0 0 0 4.8 1.5V6.7a4.9 4.9 0 0 1-3.2-.9z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    discordSocial: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="4"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/></svg>'
  };

  function getRootPrefix() {
    if (document.body.dataset.depth === 'root') return '/';
    const depth = Number(document.body.dataset.depth || '0');
    return depth > 0 ? '../'.repeat(depth) : '';
  }

  function getApiUrl() {
    const params = new URLSearchParams(window.location.search);
    return (params.get('api') || cfg.APPS_SCRIPT_URL || '').trim();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  const SESSION_KEY = 'wotan_vault_session_v1';

  /* regmodal1: registration modal gate.
     A signed-in account that the SERVER already knows (admin session, or a
     real non-email nickname) must never be treated as unregistered, in any
     browser, even when a partial/stale payload says needsNickname=true.
     Only a genuinely new account with no nickname anywhere sees the modal. */
  const OWNER_ADMIN_SESSION_EMAIL = 'wotanrace@gmail.com';
  const OWNER_ADMIN_DISPLAY_NICK = 'GOD_EMPEROR';
  function stripVersionParamFromUrl() {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('v')) return;
      url.searchParams.delete('v');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }
  stripVersionParamFromUrl();
  function knownNickname(user) {
    const nick = user && user.nickname ? String(user.nickname).trim() : '';
    return (nick && nick.indexOf('@') === -1) ? nick : '';
  }
  function isAdminSessionUser(user) {
    if (!user) return false;
    if (user.isAdmin === true) return true;
    const email = user.email ? String(user.email).trim().toLowerCase() : '';
    const provider = String(user.provider || user.authProvider || user.providerType || '').trim().toLowerCase();
    return email === OWNER_ADMIN_SESSION_EMAIL && (provider === 'google' || provider === 'github');
  }
  function isRegisteredSessionUser(user) {
    return isAdminSessionUser(user) || Boolean(knownNickname(user));
  }
  function readStoredSessionUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.user ? parsed.user : null;
    } catch (e) { return null; }
  }
  function sameSessionIdentity(prevUser, nextUser, prevToken, nextToken) {
    if (prevToken && nextToken && String(prevToken) === String(nextToken)) return true;
    const a = prevUser && prevUser.email ? String(prevUser.email).trim().toLowerCase() : '';
    const b = nextUser && nextUser.email ? String(nextUser.email).trim().toLowerCase() : '';
    return Boolean(a && b && a === b);
  }
  function normalizeSessionUser(user, prevUser, prevToken, nextToken) {
    if (!user || typeof user !== 'object') return user || null;
    const out = Object.assign({}, user);
    /* Never regress a known account: a partial payload that lost the
       nickname/admin flag does not erase the last-good session. */
    if (prevUser && sameSessionIdentity(prevUser, out, prevToken, nextToken)) {
      if (!knownNickname(out) && knownNickname(prevUser)) out.nickname = knownNickname(prevUser);
      if (!out.isAdmin && prevUser.isAdmin) out.isAdmin = true;
      if (!out.email && prevUser.email) out.email = prevUser.email;
      if (!out.provider && prevUser.provider) out.provider = prevUser.provider;
    }
    if (isAdminSessionUser(out)) {
      out.isAdmin = true;
      out.needsNickname = false;
      if (!knownNickname(out)) out.nickname = OWNER_ADMIN_DISPLAY_NICK;
    } else if (knownNickname(out)) {
      out.needsNickname = false;
    }
    return out;
  }
  function closeNicknameModalIfRegistered() {
    if (!isRegisteredSessionUser(vaultState.user)) return;
    try {
      const modal = document.getElementById('wotanNickModal');
      if (modal) modal.classList.remove('open');
    } catch (e) {}
  }
  const ELO_THRESHOLDS = [
    { rank: 'ROOKIE', min: 0, next: 1 },
    { rank: 'STREET', min: 1, next: 3 },
    { rank: 'OUTLAW', min: 3, next: 6 },
    { rank: 'BLACKLIST', min: 6, next: 10 },
    { rank: '#GOAT', min: 10, next: 10 }
  ];

  const vaultState = {
    sessionToken: '',
    user: null,
    shopItems: Array.isArray(cfg.MYSTERY_SHOP) ? cfg.MYSTERY_SHOP : [],
    googleClientId: (cfg.AUTH && cfg.AUTH.GOOGLE_CLIENT_ID) || '',
    githubClientId: (cfg.AUTH && cfg.AUTH.GITHUB_CLIENT_ID) || 'Ov23liyjXPrvlHiBX4vf',
    loaded: false,
    authListeners: [],
    pendingAction: null,
    gsiInitialized: false,
    hasGeminiKey: false
  };

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) { vaultState.sessionToken = ''; vaultState.user = null; return; }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sessionToken) {
        const prevUser = vaultState.user;
        const prevToken = vaultState.sessionToken;
        vaultState.sessionToken = String(parsed.sessionToken);
        vaultState.user = normalizeSessionUser(parsed.user || null, prevUser, prevToken, vaultState.sessionToken);
        closeNicknameModalIfRegistered();
      } else if (parsed && !parsed.sessionToken) {
        vaultState.sessionToken = '';
        vaultState.user = null;
      }
    } catch (e) {}
  }

  function saveStoredSession(token, user) {
    const prevUser = vaultState.user || readStoredSessionUser();
    const prevToken = vaultState.sessionToken;
    vaultState.sessionToken = token || '';
    vaultState.user = token ? normalizeSessionUser(user || null, prevUser, prevToken, token) : null;
    user = vaultState.user;
    try {
      if (!token) {
        localStorage.removeItem(SESSION_KEY);
      } else {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ sessionToken: token, user: user || null }));
      }
    } catch (e) {}
    closeNicknameModalIfRegistered();
    notifyAuthChange();
  }

  function clearSession() {
    saveStoredSession('', null);
  }

  function onAuthChange(fn) {
    if (typeof fn === 'function') vaultState.authListeners.push(fn);
  }

  function notifyAuthChange() {
    renderHeaderAuthSlot();
    vaultState.authListeners.forEach(fn => {
      try { fn(vaultState.user); } catch (e) {}
    });
  }

  function getEloMeta(points) {
    const pts = Number(points || 0);
    for (let i = ELO_THRESHOLDS.length - 1; i >= 0; i--) {
      if (pts >= ELO_THRESHOLDS[i].min) return ELO_THRESHOLDS[i];
    }
    return ELO_THRESHOLDS[0];
  }

  function getEloClass(rank) {
    const map = {
      '#GOAT': 'elo-goat',
      BLACKLIST: 'elo-blacklist',
      OUTLAW: 'elo-outlaw',
      STREET: 'elo-street'
    };
    return map[String(rank || '').toUpperCase()] || '';
  }

  function renderEloBadge(rank, points) {
    const r = String(rank || 'ROOKIE').toUpperCase();
    const ptsText = (points !== undefined && points !== null) ? (' • ' + Number(points) + ' PT') : '';
    return `<span class="elo-badge ${getEloClass(r)}">${escapeHtml(r + ptsText)}</span>`;
  }

  function renderItemTags() {
    return '';
  }

  function extractYouTubeId(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
    return m ? m[1] : '';
  }

  function buildYouTubeEmbedUrl(rawUrl) {
    const id = extractYouTubeId(rawUrl);
    return id ? ('https://www.youtube.com/embed/' + encodeURIComponent(id) + '?rel=0') : '';
  }

  async function apiPostAction(payload, options) {
    const apiUrl = getApiUrl();
    if (!apiUrl) {
      return { ok: false, error: 'APPS_SCRIPT_URL not configured in js/events.js.' };
    }
    const timeoutMs = Number(options && options.timeoutMs) || 30000;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const result = await res.json();
      if (!res.ok && (!result || !result.error)) {
        throw new Error('Registration service returned HTTP ' + res.status + '.');
      }
      return result;
    } catch (err) {
      if (controller.signal.aborted) {
        throw new Error('The server did not respond within 30 seconds. Your registration is saved in this tab; retrying will resume it.');
      }
      throw err;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function syncVaultFromServer() {
    const apiUrl = getApiUrl();
    if (!apiUrl) return null;
    const heroRevisionAtFetch = Number(window.WotanHomeHeroConfigRevision || 0);
    const rigRevisionAtFetch = Number(window.WotanParallaxRigRevision || 0);
    const tokenAtFetch = vaultState.sessionToken;
    try {
      const query = new URLSearchParams({ action:'vault', _:String(Date.now()) });
      if (vaultState.sessionToken) query.set('session', vaultState.sessionToken);
      const res = await fetch(apiUrl + '?' + query.toString(), { cache:'no-store' });
      const data = await res.json();
      if (data && data.ok) {
        if (Array.isArray(data.shopItems) && data.shopItems.length) {
          vaultState.shopItems = data.shopItems;
        }
        if (data.googleClientId) vaultState.googleClientId = data.googleClientId;
        if (data.githubClientId) vaultState.githubClientId = data.githubClientId;
        if (data.hasGeminiKey !== undefined) vaultState.hasGeminiKey = Boolean(data.hasGeminiKey);
        if (data.parallaxRig && Number(window.WotanParallaxRigRevision || 0) === rigRevisionAtFetch) {
          cacheParallaxRigConfig(data.parallaxRig);
          applyPageHeaderAssetsToPage(data.parallaxRig);
          if (data.parallaxRig.homepageHero && Number(window.WotanHomeHeroConfigRevision || 0) === heroRevisionAtFetch) {
            window.WotanHomeHeroConfig = data.parallaxRig.homepageHero;
            cacheHomeHeroConfig(window.WotanHomeHeroConfig);
            applyHomeHeroConfigToPage(window.WotanHomeHeroConfig);
          }
          if (window.WotanParallaxStudio) window.WotanParallaxStudio.setRigConfig(data.parallaxRig);
        }
        /* tokenfix1: a slow vault reply for an OLD token must never clear
           or overwrite a NEWER login made while it was in flight (profile
           popup iframe + host page sync at the same time). Only act when
           the token is still the one this request was sent with. */
        const sessionUnchanged = vaultState.sessionToken === tokenAtFetch;
        if (sessionUnchanged && tokenAtFetch && !data.user && data.sessionValid !== true) {
          saveStoredSession('', null);
        } else if (sessionUnchanged && data.user) {
          if (data.user.avatarConfig && window.WotanParallaxStudio) {
            window.WotanParallaxStudio.setUserAvatarConfig(data.user.avatarConfig);
          }
          saveStoredSession(tokenAtFetch, data.user);
        }
        vaultState.loaded = true;
        if (vaultState.user && vaultState.user.needsNickname && !isRegisteredSessionUser(vaultState.user)) {
          openNicknameModal(null, { auto: true });
        }
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function getDisplayNick(user) {
    if (!user) return '';
    if (isAdminSessionUser(user)) return OWNER_ADMIN_DISPLAY_NICK;
    if (user.nickname && user.nickname.indexOf('@') === -1) return user.nickname;
    return 'SET NICKNAME';
  }

  const OWNER_ADMIN_EMAIL = 'OWNER ACCOUNT';
  function isOwnerAdmin(user) {
    return Boolean(user && user.isAdmin);
  }

  function renderHeaderAuthSlot() {
    const slot = document.getElementById('navAuthSlot');
    if (!slot) return;
    const root = getRootPrefix();
    const user = vaultState.user;
    const closeMobileMenu = () => {
      document.body.classList.remove('mobile-nav-open');
      const toggle = document.getElementById('navMobileToggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    };
    if (!user) {
      slot.innerHTML = `
        <button type="button" id="navLoginBtn" class="nav-login-btn nav-login-ghost-btn">LOGIN</button>
        <button type="button" id="navRegisterBtn" class="nav-login-btn nav-register-btn">REGISTER</button>
      `;
      const loginBtn = document.getElementById('navLoginBtn');
      const regBtn = document.getElementById('navRegisterBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', () => {
          closeMobileMenu();
          openAuthModal(null, 'Sign in or switch to Register with Nationality, Car, and optional Discord.', { mode: 'login' });
        });
      }
      if (regBtn) {
        regBtn.addEventListener('click', () => {
          closeMobileMenu();
          openAuthModal(null, 'Create your Wotan Race Pilot account. Nationality & Car are required (Discord is optional).', { mode: 'register' });
        });
      }
      return;
    }

    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const profileHref = linkBase + 'profile/';
    const nick = getDisplayNick(user);
    const hasPhoto = Boolean(user.avatarUrl);
    const isProfilePage = document.body.dataset.page === 'profile';
    slot.innerHTML = `
      <a class="nav-profile-dot ${isProfilePage ? 'active' : ''}" href="${profileHref}" aria-label="Open Pilot Profile (${escapeHtml(nick)})" title="${escapeHtml(nick)} — Perfil">
        ${hasPhoto ? `<img class="nav-profile-dot-img" src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(nick)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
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
        closeMobileMenu();
        clearSession();
      });
    }
  }

  function buildAuthCountryOptionsHtml() {
    const list = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
    return ['<option value="">Select nationality / country * (required)</option>'].concat(
      list.map(c => {
        const name = typeof c === 'string' ? c : String((c && c.name) || '');
        if (!name) return '';
        const code = typeof c === 'object' && c && c.code ? String(c.code).toLowerCase() : resolveCountryCode(name);
        return `<option value="${escapeHtml(name)}" data-code="${escapeHtml(code)}">${escapeHtml(name)}</option>`;
      })
    ).join('');
  }

  function buildAuthCarOptionsHtml() {
    const list = Array.isArray(cfg.CARS) ? cfg.CARS : [];
    return ['<option value="">Select NFSU2 primary car * (required)</option>'].concat(
      list.map(car => `<option value="${escapeHtml(car)}">${escapeHtml(car)}</option>`)
    ).join('');
  }

  function ensureAuthModals() {
    if (document.getElementById('wotanAuthModal')) return;
    const countryOptsHtml = buildAuthCountryOptionsHtml();
    const carOptsHtml = buildAuthCarOptionsHtml();
    const authRoot = getRootPrefix();
    const html = `<style id="wotanAuthPopupStyle">
#wotanAuthModal .wotan-auth-popup{display:grid;grid-template-columns:60% 40%;width:min(1400px,96vw);max-width:1400px;height:min(850px,92vh);max-height:min(850px,92vh);border:1px solid #383b46;border-radius:14px;background:#111217;box-shadow:0 24px 80px rgba(0,0,0,.7);overflow:hidden}
#wotanAuthModal .wotan-auth-art{position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 78%,rgba(0,255,140,.20),transparent 55%),linear-gradient(160deg,#0a1410,#05070a 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6%}
#wotanAuthModal .wotan-auth-smoke{position:absolute;inset:auto -10% -12% -10%;height:56%;pointer-events:none;filter:blur(16px);opacity:.95;background:radial-gradient(ellipse 55% 90% at 18% 100%,rgba(0,255,140,.5),transparent 70%),radial-gradient(ellipse 60% 100% at 52% 110%,rgba(0,230,120,.55),transparent 72%),radial-gradient(ellipse 50% 85% at 84% 100%,rgba(0,255,170,.42),transparent 70%);animation:wotanAuthSmoke 7s ease-in-out infinite alternate}
#wotanAuthModal .wotan-auth-hummer{position:relative;width:92%;max-width:760px;filter:drop-shadow(0 0 14px rgba(0,255,170,.55)) drop-shadow(0 18px 24px rgba(0,0,0,.8));animation:wotanAuthNeon 2.6s ease-in-out infinite}
#wotanAuthModal .wotan-auth-brand{position:relative;font-family:Orbitron,sans-serif;font-weight:900;font-size:clamp(28px,4.2vw,58px);letter-spacing:.14em;color:#eafff3;text-shadow:0 0 8px rgba(0,255,170,.9),0 0 26px rgba(0,255,140,.65),0 0 54px rgba(0,255,140,.4);animation:wotanAuthNeon 2.6s ease-in-out infinite}
@keyframes wotanAuthNeon{0%,100%{filter:drop-shadow(0 0 10px rgba(0,255,170,.45)) drop-shadow(0 18px 24px rgba(0,0,0,.8))}50%{filter:drop-shadow(0 0 24px rgba(0,255,170,.95)) drop-shadow(0 18px 24px rgba(0,0,0,.8))}}
@keyframes wotanAuthSmoke{from{transform:translateX(-2%) translateY(0) scale(1)}to{transform:translateX(2%) translateY(-3%) scale(1.06)}}
#wotanAuthModal .wotan-auth-side{display:flex;flex-direction:column;min-width:0;min-height:0;background:#111217}
#wotanAuthModal .wotan-auth-side .wotan-modal-body{flex:1;overflow-y:auto;padding:22px}
#wotanAuthModal .auth-mode-tabs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
@media(max-width:640px){#wotanAuthModal{padding:7px}#wotanAuthModal .wotan-auth-popup{grid-template-columns:1fr;grid-template-rows:170px 1fr;width:100%;height:min(850px,95vh);max-height:95vh}#wotanAuthModal .wotan-auth-art{gap:4px}#wotanAuthModal .wotan-auth-hummer{width:78%;max-width:340px}#wotanAuthModal .wotan-auth-brand{font-size:24px}#wotanAuthModal .wotan-auth-side .wotan-modal-body{padding:16px}}
@media(prefers-reduced-motion:reduce){#wotanAuthModal .wotan-auth-hummer,#wotanAuthModal .wotan-auth-brand,#wotanAuthModal .wotan-auth-smoke{animation:none}}
#wotanAuthModal .wotan-modal-head{padding:22px 36px;font-size:17px;letter-spacing:.08em}
#wotanAuthModal .wotan-modal-close{width:46px;height:46px;font-size:20px}
#wotanAuthModal .wotan-auth-side .wotan-modal-body{padding:32px 36px;display:flex;flex-direction:column;justify-content:safe center;gap:18px}
#wotanAuthModal .auth-provider-stack{gap:14px}
#wotanAuthModal .auth-provider-btn{min-height:64px;padding:18px 24px;font-size:16px;letter-spacing:.1em;border-radius:14px;width:100%}
#wotanAuthModal .oauth-btn-icon{width:27px;height:27px}
#wotanAuthModal .auth-oauth-hint{font-size:14px;line-height:1.5}
#wotanAuthModal .auth-divider{font-size:13px;margin:4px 0}
#wotanAuthModal .auth-mode-tabs{gap:12px}
#wotanAuthModal .auth-mode-tab{min-height:60px;padding:16px 12px;font-size:16px;letter-spacing:.1em}
#wotanAuthModal .auth-email-form{gap:16px}
#wotanAuthModal .auth-email-form .pill-input,#wotanNickModal .pill-input{min-height:60px;padding:16px 24px;font-size:16px;width:100%;box-sizing:border-box}
#wotanAuthModal .auth-reg-fields{gap:16px}
#wotanAuthModal .auth-field-wrap,#wotanNickModal .auth-field-wrap{gap:8px}
#wotanAuthModal .auth-field-label,#wotanNickModal .auth-field-label{font-size:13px;padding:0 6px}
#wotanAuthModal .submit-btn,#wotanNickModal .submit-btn{min-height:64px;padding:18px 24px;font-size:17px;letter-spacing:.1em;width:100%}
#wotanAuthModal .bv-reg-type-box{padding:16px 20px;font-size:15px}
#wotanAuthModal .modal-status-msg,#wotanNickModal .modal-status-msg{font-size:15px}
#wotanNickModal .wotan-modal-body{display:flex;flex-direction:column;gap:16px;padding:28px 32px}
@media(max-width:640px){#wotanAuthModal .wotan-modal-head{padding:16px 18px;font-size:15px}#wotanAuthModal .wotan-auth-side .wotan-modal-body{padding:20px 18px;gap:14px}#wotanAuthModal .auth-provider-btn{min-height:58px;font-size:15px;padding:15px 18px}#wotanAuthModal .auth-mode-tabs{gap:8px}#wotanAuthModal .auth-mode-tab{min-height:56px;font-size:15px;padding:14px 6px}#wotanAuthModal .auth-email-form .pill-input,#wotanNickModal .pill-input{min-height:56px;font-size:16px;padding:14px 20px}#wotanAuthModal .submit-btn,#wotanNickModal .submit-btn{min-height:60px;font-size:16px}}
</style>
      <div id="wotanAuthModal" class="wotan-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
        <div class="wotan-modal wotan-auth-popup">
          <div class="wotan-auth-art" aria-hidden="true">
            <div class="wotan-auth-smoke"></div>
            <img class="wotan-auth-hummer" src="${authRoot}assets/battle_cards/hummer_card.webp" alt="">
            <div class="wotan-auth-brand">WOTAN RACE</div>
          </div>
          <div class="wotan-auth-side">
          <div class="wotan-modal-head">
            <span id="authModalTitle">// PILOT LOGIN &amp; REGISTER</span>
            <button type="button" id="authModalClose" class="wotan-modal-close" aria-label="Close">✕</button>
          </div>
          <div class="wotan-modal-body">
            <p id="authModalDesc" class="auth-modal-desc" hidden></p>
            <div class="auth-provider-stack">
              <button type="button" id="authGoogleDriveBtn" class="auth-provider-btn google-drive-btn">
                <svg class="oauth-btn-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.38a4.6 4.6 0 0 1-2 3.02v2.53h3.25c1.9-1.75 2.97-4.33 2.97-7.39z"/><path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.63-2.38l-3.25-2.53c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.6-4.12H3.04v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 13.93A6 6 0 0 1 6.08 12c0-.67.12-1.32.32-1.93v-2.6H3.04A10 10 0 0 0 2 12c0 1.62.39 3.15 1.04 4.53l3.36-2.6z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.8.5 3.84 1.52l2.88-2.88A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.96 5.47l3.36 2.6c.8-2.36 3-4.12 5.6-4.12z"/></svg>
                <span>CONTINUE WITH GOOGLE</span>
              </button>
            </div>
            <div class="auth-divider"><span>OR</span></div>
            <div class="auth-mode-tabs">
              <button type="button" id="authTabRegister" class="auth-mode-tab">REGISTER</button>
              <button type="button" id="authTabLogin" class="auth-mode-tab active">LOGIN</button>
              <button type="button" id="authTabCode" class="auth-mode-tab">CODE</button>
            </div>
            <form id="authEmailForm" class="auth-email-form" novalidate>
              <label id="authRegTypeBox" class="bv-reg-type-box" for="authUseAnymail" hidden>
                <input id="authUseAnymail" class="bv-reg-type-checkbox" type="checkbox">
                <span class="bv-reg-type-meta">
                  <span class="bv-reg-type-title">Type of Registration:</span>
                  <span class="bv-reg-type-choices">
                    <span id="authRegOptNick" class="is-selected">Nickname</span>
                    <span class="bv-reg-type-slash">/</span>
                    <span id="authRegOptEmail">Anymail</span>
                  </span>
                </span>
              </label>
              <input id="authEmailNickInput" class="pill-input" type="text" maxlength="30" placeholder="Unique driver nickname * (no @)" hidden>
              <input id="authEmailInput" class="pill-input" type="text" maxlength="100" placeholder="In-game nickname or any email..." required>
              <input id="authClaimCodeInput" class="pill-input" type="text" maxlength="80" placeholder="One-time code from Discord..." autocomplete="one-time-code" hidden>
              <input id="authPassInput" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Password..." required>
              <input id="authPassConfirmInput" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Repeat password..." hidden>
              <div id="authRegFieldsGroup" class="auth-reg-fields" hidden>
                <div class="auth-field-wrap">
                  <label class="auth-field-label" for="authCountrySelect"><span>NATIONALITY / COUNTRY</span><span class="auth-req-tag">* REQUIRED</span></label>
                  <select id="authCountrySelect" class="pill-input pill-select">${countryOptsHtml}</select>
                </div>
                <div class="auth-field-wrap">
                  <label class="auth-field-label" for="authCarSelect"><span>PRIMARY CAR (NFSU2)</span><span class="auth-req-tag">* REQUIRED</span></label>
                  <select id="authCarSelect" class="pill-input pill-select">${carOptsHtml}</select>
                </div>
                <div class="auth-field-wrap">
                  <label class="auth-field-label" for="authDiscordInput"><span>DISCORD HANDLE</span><span class="auth-opt-tag">OPTIONAL</span></label>
                  <input id="authDiscordInput" class="pill-input" type="text" maxlength="60" placeholder="Discord username (optional, e.g. @driver)">
                </div>
              </div>
              <button type="submit" id="authEmailSubmitBtn" class="submit-btn">SIGN IN &gt;&gt;&gt;</button>
            </form>
            <div id="authModalStatus" class="modal-status-msg info"></div>
          </div>
          </div>
        </div>
      </div>

      <div id="wotanNickModal" class="wotan-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="nickModalTitle">
        <div class="wotan-modal">
          <div class="wotan-modal-head">
            <span id="nickModalTitle">// COMPLETE PILOT REGISTRATION</span>
            <button type="button" id="nickModalClose" class="wotan-modal-close" aria-label="Close">✕</button>
          </div>
          <form id="nickModalForm" class="wotan-modal-body" novalidate>
            <p class="auth-modal-desc">Set your unique driver nickname, Nationality &amp; Primary Car to appear on Live Scoreboard (Discord is optional).</p>
            <div class="auth-field-wrap">
              <label class="auth-field-label" for="nickModalInput"><span>DRIVER NICKNAME</span><span class="auth-req-tag">* REQUIRED</span></label>
              <input id="nickModalInput" class="pill-input" type="text" maxlength="30" placeholder="Enter your street callsign (no @)..." required>
            </div>
            <div class="auth-field-wrap">
              <label class="auth-field-label" for="nickModalCountry"><span>NATIONALITY / COUNTRY</span><span class="auth-req-tag">* REQUIRED</span></label>
              <select id="nickModalCountry" class="pill-input pill-select" required>${countryOptsHtml}</select>
            </div>
            <div class="auth-field-wrap">
              <label class="auth-field-label" for="nickModalCar"><span>PRIMARY CAR (NFSU2)</span><span class="auth-req-tag">* REQUIRED</span></label>
              <select id="nickModalCar" class="pill-input pill-select" required>${carOptsHtml}</select>
            </div>
            <div class="auth-field-wrap">
              <label class="auth-field-label" for="nickModalDiscord"><span>DISCORD HANDLE</span><span class="auth-opt-tag">OPTIONAL</span></label>
              <input id="nickModalDiscord" class="pill-input" type="text" maxlength="60" placeholder="Discord username (optional)">
            </div>
            <div id="nickModalStatus" class="modal-status-msg"></div>
            <button type="submit" id="nickSaveBtn" class="submit-btn">COMPLETE REGISTRATION &gt;&gt;&gt;</button>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    const authModal = document.getElementById('wotanAuthModal');
    const authClose = document.getElementById('authModalClose');
    const googleBtn = document.getElementById('authGoogleDriveBtn');
    const nickModal = document.getElementById('wotanNickModal');
    const nickClose = document.getElementById('nickModalClose');
    const nickForm = document.getElementById('nickModalForm');

    authClose.addEventListener('click', () => {
      authModal.classList.remove('open');
      vaultState.pendingAction = null;
    });
    authModal.addEventListener('click', e => {
      if (e.target === authModal) {
        authModal.classList.remove('open');
        vaultState.pendingAction = null;
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && authModal.classList.contains('open')) {
        authModal.classList.remove('open');
        vaultState.pendingAction = null;
      }
    });

    nickClose.addEventListener('click', () => {
      if (vaultState.user && vaultState.user.needsNickname) {
        document.getElementById('nickModalStatus').textContent = 'Complete your nickname, nationality, and car before continuing. Click LOGOUT in the header to sign out.';
        return;
      }
      nickModal.classList.remove('open');
    });

    let authEmailMode = 'login';
    let claimStep = 1;
    let claimResetTicket = '';
    const tabReg = document.getElementById('authTabRegister');
    const tabLogin = document.getElementById('authTabLogin');
    const tabCode = document.getElementById('authTabCode');
    const authTitle = document.getElementById('authModalTitle');
    const regTypeBox = document.getElementById('authRegTypeBox');
    const useAnymailCb = document.getElementById('authUseAnymail');
    const regOptNick = document.getElementById('authRegOptNick');
    const regOptEmail = document.getElementById('authRegOptEmail');
    const emailForm = document.getElementById('authEmailForm');
    const emailInput = document.getElementById('authEmailInput');
    const claimCodeInput = document.getElementById('authClaimCodeInput');
    const emailNickInput = document.getElementById('authEmailNickInput');
    const passInput = document.getElementById('authPassInput');
    const passConfirmInput = document.getElementById('authPassConfirmInput');
    const regFieldsGroup = document.getElementById('authRegFieldsGroup');
    const countrySelect = document.getElementById('authCountrySelect');
    const carSelect = document.getElementById('authCarSelect');
    const discordInput = document.getElementById('authDiscordInput');
    const emailSubmitBtn = document.getElementById('authEmailSubmitBtn');
    const modalStatus = document.getElementById('authModalStatus');

    function capturePendingDraft() {
      const cName = String(countrySelect && countrySelect.value || '').trim();
      const cOpt = countrySelect && countrySelect.selectedOptions ? countrySelect.selectedOptions[0] : null;
      const cCode = (cOpt && cOpt.getAttribute('data-code')) || (cName ? resolveCountryCode(cName) : '');
      const carVal = String(carSelect && carSelect.value || '').trim();
      const discVal = String(discordInput && discordInput.value || '').trim();
      const nickVal = String(emailNickInput && emailNickInput.value || '').trim();
      if (cName || carVal || discVal || nickVal) {
        vaultState.pendingRegDraft = { nickname: nickVal, countryName: cName, countryCode: cCode, car1: carVal, discordHandle: discVal };
      }
    }

    googleBtn.addEventListener('click', () => {
      vaultState.pendingAuthIntent = authEmailMode;
      capturePendingDraft();
      startGoogleSignInFlow();
    });

    function syncAuthRegTypeFields() {
      const isReg = authEmailMode === 'register';
      const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
      if (regTypeBox) regTypeBox.hidden = !isReg;
      if (regOptNick) regOptNick.classList.toggle('is-selected', !isAnymail);
      if (regOptEmail) regOptEmail.classList.toggle('is-selected', isAnymail);
      if (isReg) {
        emailInput.type = 'email';
        emailInput.hidden = !isAnymail;
        emailInput.required = isAnymail;
        emailInput.placeholder = 'Your email (any provider)...';
      } else {
        emailInput.type = 'text';
        emailInput.hidden = false;
        emailInput.required = true;
        emailInput.placeholder = authEmailMode === 'code' ? 'Exact player nickname...' : 'In-game nickname or any email...';
      }
    }

    function setAuthEmailMode(mode) {
      authEmailMode = mode === 'register' ? 'register' : (mode === 'code' ? 'code' : 'login');
      claimStep = 1;
      claimResetTicket = '';
      claimCodeInput.value = '';
      passInput.value = '';
      passConfirmInput.value = '';
      const isReg = authEmailMode === 'register';
      const isCode = authEmailMode === 'code';
      tabReg.classList.toggle('active', isReg);
      tabLogin.classList.toggle('active', authEmailMode === 'login');
      tabCode.classList.toggle('active', isCode);
      if (authTitle) authTitle.textContent = isReg ? '// PILOT REGISTRATION' : (isCode ? '// FIRST LOGIN WITH CODE' : '// PILOT LOGIN');
      emailNickInput.hidden = !isReg;
      claimCodeInput.hidden = !isCode;
      claimCodeInput.required = isCode;
      passInput.hidden = isCode;
      passInput.required = !isCode;
      passConfirmInput.hidden = !isReg;
      passConfirmInput.required = isReg;
      if (regFieldsGroup) regFieldsGroup.hidden = !isReg;
      emailNickInput.required = isReg;
      if (countrySelect) countrySelect.required = isReg;
      if (carSelect) carSelect.required = isReg;
      passInput.placeholder = isReg ? 'Password (min 6 chars)...' : 'Password...';
      emailSubmitBtn.textContent = isReg ? 'REGISTER ACCOUNT >>>' : (isCode ? 'VERIFY CODE >>>' : 'SIGN IN >>>');
      syncAuthRegTypeFields();
      modalStatus.textContent = '';
    }
    if (useAnymailCb) useAnymailCb.addEventListener('change', syncAuthRegTypeFields);
    authModal._setMode = setAuthEmailMode;
    tabReg.addEventListener('click', () => setAuthEmailMode('register'));
    tabLogin.addEventListener('click', () => setAuthEmailMode('login'));
    tabCode.addEventListener('click', () => setAuthEmailMode('code'));
    setAuthEmailMode('login');

    emailForm.addEventListener('submit', async e => {
      e.preventDefault();
      const rawId = String(emailInput.value || '').trim().toLowerCase();
      const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
      const email = isAnymail ? rawId : '';
      const nick = String(emailNickInput.value || '').trim();
      const password = String(passInput.value || '');
      const passwordConfirm = String(passConfirmInput.value || '');
      const countryName = String(countrySelect ? countrySelect.value : '').trim();
      const cOpt = countrySelect && countrySelect.selectedOptions ? countrySelect.selectedOptions[0] : null;
      const countryCode = (cOpt && cOpt.getAttribute('data-code')) || (countryName ? resolveCountryCode(countryName) : '');
      const car1 = String(carSelect ? carSelect.value : '').trim();
      const discordHandle = String(discordInput ? discordInput.value : '').trim();
      modalStatus.className = 'modal-status-msg';

      if (authEmailMode === 'code') {
        if (claimStep === 1) {
          const code = String(claimCodeInput.value || '').trim().toUpperCase();
          if (rawId.length < 2 || rawId.indexOf('@') !== -1 || !/^[A-F0-9]{12,80}$/.test(code)) {
            modalStatus.textContent = 'Enter the exact nickname and the complete code from Discord.';
            return;
          }
          emailSubmitBtn.disabled = true;
          emailSubmitBtn.textContent = 'VERIFYING...';
          try {
            const verified = await apiPostAction({ action: 'verifyPlayerClaimCode', nickname: rawId, code });
            if (!verified || !verified.ok || !verified.resetTicket) {
              modalStatus.textContent = (verified && verified.error) || 'Nickname and code could not be verified.';
              return;
            }
            claimResetTicket = verified.resetTicket;
            claimStep = 2;
            emailInput.value = verified.nickname || rawId;
            emailInput.readOnly = true;
            claimCodeInput.hidden = true;
            claimCodeInput.required = false;
            passInput.hidden = false;
            passInput.required = true;
            passInput.placeholder = 'Create password (6+ characters)...';
            passConfirmInput.hidden = false;
            passConfirmInput.required = true;
            emailSubmitBtn.textContent = 'CREATE PASSWORD >>>';
            modalStatus.className = 'modal-status-msg info';
            modalStatus.textContent = 'Code verified. Choose a password for this account.';
            passInput.focus();
          } catch (_) {
            modalStatus.textContent = 'Network error communicating with Pilot Vault.';
          } finally {
            emailSubmitBtn.disabled = false;
            if (claimStep === 1) emailSubmitBtn.textContent = 'VERIFY CODE >>>';
          }
          return;
        }
        if (password.length < 6 || password.length > 64) {
          modalStatus.textContent = 'Password must have 6 to 64 characters.';
          return;
        }
        if (password !== passwordConfirm) {
          modalStatus.textContent = 'Passwords do not match.';
          return;
        }
        emailSubmitBtn.disabled = true;
        emailSubmitBtn.textContent = 'SAVING PASSWORD...';
        try {
          completeAuthResult(await apiPostAction({ action: 'setPlayerClaimPassword', resetTicket: claimResetTicket, password }));
        } catch (_) {
          modalStatus.textContent = 'Network error communicating with Pilot Vault.';
        } finally {
          emailSubmitBtn.disabled = false;
          if (authEmailMode === 'code' && claimStep === 2) emailSubmitBtn.textContent = 'CREATE PASSWORD >>>';
        }
        return;
      }

      if (authEmailMode === 'login') {
        if (!rawId) {
          modalStatus.textContent = 'Enter your in-game nickname or email address.';
          return;
        }
      } else {
        if (isAnymail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          modalStatus.textContent = 'Enter a valid email address or switch registration type to Nickname.';
          return;
        }
      }
      if (password.length < 6) {
        modalStatus.textContent = 'Password must have at least 6 characters.';
        return;
      }
      if (authEmailMode === 'register') {
        if (password !== passwordConfirm) {
          modalStatus.textContent = 'Passwords do not match.';
          return;
        }
        if (nick.length < 2) {
          modalStatus.textContent = 'Nickname must have at least 2 characters.';
          return;
        }
        if (nick.indexOf('@') !== -1 || (email && nick.toLowerCase() === email)) {
          modalStatus.textContent = 'Nickname must be valid (no @ allowed).';
          return;
        }
        if (!countryName) {
          modalStatus.textContent = 'Select your Nationality / Country (required).';
          return;
        }
        if (!car1) {
          modalStatus.textContent = 'Select your NFSU2 Primary Car (required).';
          return;
        }
      }

      emailSubmitBtn.disabled = true;
      emailSubmitBtn.textContent = authEmailMode === 'register' ? 'REGISTERING...' : 'SIGNING IN...';
      modalStatus.className = 'modal-status-msg info';
      modalStatus.textContent = 'Connecting to Pilot Vault Sheet Database...';

      try {
        const payload = authEmailMode === 'register'
          ? {
              action: 'emailRegister',
              registrationType: isAnymail ? 'anymail' : 'nickname',
              email: email,
              nickname: nick,
              password: password,
              countryName: countryName,
              countryCode: countryCode,
              car1: car1,
              discordHandle: discordHandle
            }
          : {
              action: 'emailLogin',
              identifier: rawId,
              email: rawId,
              password: password
            };
        const res = await apiPostAction(payload);
        completeAuthResult(res);
      } catch (err) {
        modalStatus.className = 'modal-status-msg';
        modalStatus.textContent = 'Network error communicating with Pilot Vault.';
      } finally {
        emailSubmitBtn.disabled = false;
        emailSubmitBtn.textContent = authEmailMode === 'register' ? 'REGISTER ACCOUNT >>>' : 'SIGN IN >>>';
      }
    });

    nickForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = document.getElementById('nickModalInput');
      const countryEl = document.getElementById('nickModalCountry');
      const carEl = document.getElementById('nickModalCar');
      const discordEl = document.getElementById('nickModalDiscord');
      const status = document.getElementById('nickModalStatus');
      const btn = document.getElementById('nickSaveBtn');
      const nick = String(input.value || '').trim();
      const countryName = String(countryEl ? countryEl.value : '').trim();
      const cOpt = countryEl && countryEl.selectedOptions ? countryEl.selectedOptions[0] : null;
      const countryCode = (cOpt && cOpt.getAttribute('data-code')) || (countryName ? resolveCountryCode(countryName) : '');
      const car1 = String(carEl ? carEl.value : '').trim();
      const discordHandle = String(discordEl ? discordEl.value : '').trim();
      const email = (vaultState.user && vaultState.user.email) ? vaultState.user.email.toLowerCase() : '';

      if (nick.length < 2) {
        status.textContent = 'Nickname must contain at least 2 characters.';
        return;
      }
      if (nick.indexOf('@') !== -1 || (email && nick.toLowerCase() === email)) {
        status.textContent = 'Nickname must be different from your email (no @ allowed).';
        return;
      }
      if (!countryName) {
        status.textContent = 'Select your Nationality / Country (required).';
        return;
      }
      if (!car1) {
        status.textContent = 'Select your NFSU2 Primary Car (required).';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'SAVING...';
      status.textContent = '';
      try {
        const res = await apiPostAction({
          action: 'setNickname',
          sessionToken: vaultState.sessionToken,
          nickname: nick,
          countryName: countryName,
          countryCode: countryCode,
          car1: car1,
          discordHandle: discordHandle,
          requireProfileFields: true
        });
        if (!res || !res.ok || !res.user) {
          status.textContent = (res && res.error) || 'Failed to save pilot registration.';
          return;
        }
        vaultState.pendingRegDraft = null;
        vaultState.pendingAuthIntent = null;
        saveStoredSession(vaultState.sessionToken, res.user);
        nickModal.classList.remove('open');
        input.value = '';
        await runPendingAuthAction();
      } catch (err) {
        status.textContent = 'Network error saving registration.';
      } finally {
        btn.disabled = false;
        btn.textContent = 'COMPLETE REGISTRATION >>>';
      }
    });
  }

  async function runPendingAuthAction() {
    const fn = vaultState.pendingAction;
    vaultState.pendingAction = null;
    if (typeof fn === 'function' && vaultState.user && !vaultState.user.needsNickname) {
      await fn();
    }
  }

  function completeAuthResult(payload) {
    const status = document.getElementById('authModalStatus');
    const authModal = document.getElementById('wotanAuthModal');
    if (!payload || !payload.ok || !payload.sessionToken || !payload.user) {
      if (status) {
        status.className = 'modal-status-msg';
        status.textContent = (payload && payload.error) || 'Authentication failed.';
      }
      return;
    }
    saveStoredSession(payload.sessionToken, payload.user);
    if (authModal) authModal.classList.remove('open');
    if (vaultState.user && vaultState.user.needsNickname && !isRegisteredSessionUser(vaultState.user)) {
      openNicknameModal(null, { auto: true });
    } else {
      runPendingAuthAction();
    }
  }

  function getOAuthRedirectUri() {
    if (window.location.protocol.startsWith('http')) {
      return window.location.origin + '/auth/callback/';
    }
    return getApiUrl();
  }

  const OAUTH_PENDING_KEY = 'wotan_oauth_pending_state_v1';

  function savePendingOAuthState(state) {
    const payload = JSON.stringify({ state: state, ts: Date.now() });
    try { localStorage.setItem(OAUTH_PENDING_KEY, payload); } catch (e) {}
    try { sessionStorage.setItem(OAUTH_PENDING_KEY, payload); } catch (e) {}
  }

  async function generateOAuthPollTokens() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const secret = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    const challenge = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    return { secret, challenge };
  }

  function launchOAuthPopup(authUrl, pollSecret, providerLabel) {
    ensureAuthModals();
    const apiUrl = getApiUrl();
    const status = document.getElementById('authModalStatus');
    const popupName = providerLabel === 'Google' ? 'wotanGoogleOAuth' : 'wotanGithubOAuth';

    try {
      sessionStorage.setItem('wotan_auth_return', window.location.href);
    } catch (e) {}

    status.className = 'modal-status-msg info';
    status.textContent = 'Opening ' + providerLabel + ' authorization window... Complete sign-in to return automatically.';

    const popup = window.open(authUrl, popupName, 'width=520,height=680');
    if (!popup || popup.closed) {
      status.innerHTML = 'Popup blocked by browser. <a class="auth-provider-btn" style="margin-top:8px;" href="' + escapeHtml(authUrl) + '">CONTINUE TO ' + escapeHtml(providerLabel.toUpperCase()) + ' &gt;&gt;&gt;</a>';
      return;
    }

    let settled = false;
    const msgHandler = ev => {
      if (settled || !ev || ev.origin !== window.location.origin || !ev.data || ev.data.type !== 'wotan_auth_result') return;
      settled = true;
      clearInterval(pollTimer);
      window.removeEventListener('message', msgHandler);
      completeAuthResult(ev.data.payload);
    };
    window.addEventListener('message', msgHandler);

    let attempts = 0;
    const pollTimer = setInterval(async () => {
      if (settled) {
        clearInterval(pollTimer);
        return;
      }
      attempts++;
      try {
        const data = await apiPostAction({ action: 'pollAuth', pollSecret: pollSecret });
        if (data && !data.pending) {
          settled = true;
          clearInterval(pollTimer);
          window.removeEventListener('message', msgHandler);
          if (popup && !popup.closed) {
            try { popup.close(); } catch (e) {}
          }
          completeAuthResult(data);
        } else if (attempts > 75 || (popup && popup.closed && attempts > 5)) {
          clearInterval(pollTimer);
          window.removeEventListener('message', msgHandler);
          if (!settled) {
            status.className = 'modal-status-msg';
            status.textContent = providerLabel + ' login window closed before completion.';
          }
        }
      } catch (e) {}
    }, 1600);
  }

  async function startGoogleSignInFlow() {
    ensureAuthModals();
    const status = document.getElementById('authModalStatus');
    const apiUrl = getApiUrl();

    if (!vaultState.googleClientId) {
      await syncVaultFromServer();
    }

    const clientId = vaultState.googleClientId || (cfg.AUTH && cfg.AUTH.GOOGLE_CLIENT_ID);
    if (!apiUrl || !clientId) {
      status.className = 'modal-status-msg';
      status.textContent = 'Google OAuth Client ID or APPS_SCRIPT_URL missing.';
      return;
    }

    const { secret, challenge } = await generateOAuthPollTokens();
    const state = 'google|' + window.location.origin + '|' + challenge;
    savePendingOAuthState(state);
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&response_type=code'
      + '&scope=' + encodeURIComponent('openid email profile')
      + '&prompt=select_account'
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, secret, 'Google');
  }

  async function startGitHubSignInFlow() {
    ensureAuthModals();
    const status = document.getElementById('authModalStatus');
    const apiUrl = getApiUrl();
    const clientId = vaultState.githubClientId || (cfg.AUTH && cfg.AUTH.GITHUB_CLIENT_ID);
    if (!apiUrl || !clientId) {
      status.className = 'modal-status-msg';
      status.textContent = 'GitHub OAuth Client ID or APPS_SCRIPT_URL missing.';
      return;
    }

    const { secret, challenge } = await generateOAuthPollTokens();
    const state = window.location.origin + '|' + challenge;
    savePendingOAuthState(state);
    const authUrl = 'https://github.com/login/oauth/authorize'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&scope=' + encodeURIComponent('read:user user:email')
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, secret, 'GitHub');
  }

  function openAuthModal(pendingFn, customDesc, options) {
    ensureAuthModals();
    vaultState.pendingAction = typeof pendingFn === 'function' ? pendingFn : null;
    const modal = document.getElementById('wotanAuthModal');
    const desc = document.getElementById('authModalDesc');
    const status = document.getElementById('authModalStatus');
    const targetMode = options && options.mode === 'register' ? 'register' : 'login';
    if (modal && typeof modal._setMode === 'function') modal._setMode(targetMode);
    if (desc) {
      if (customDesc) {
        desc.textContent = customDesc;
        desc.hidden = false;
      } else {
        desc.textContent = '';
        desc.hidden = true;
      }
    }
    if (status) {
      status.className = 'modal-status-msg info';
      status.textContent = '';
    }
    modal.classList.add('open');
    setTimeout(() => { const f = document.getElementById(targetMode === 'register' ? 'authEmailNickInput' : 'authEmailInput'); if (f && !f.hidden) f.focus(); }, 60);
  }

  function openNicknameModal(pendingFn, opts) {
    const gateUser = normalizeSessionUser(vaultState.user, readStoredSessionUser(), vaultState.sessionToken, vaultState.sessionToken);
    if (gateUser) vaultState.user = gateUser;
    if (isRegisteredSessionUser(vaultState.user) && (vaultState.user.needsNickname || typeof pendingFn === 'function' || (opts && opts.auto))) {
      closeNicknameModalIfRegistered();
      if (typeof pendingFn === 'function') { try { pendingFn(); } catch (e) {} }
      return;
    }
    ensureAuthModals();
    if (typeof pendingFn === 'function') {
      vaultState.pendingAction = pendingFn;
    }
    const modal = document.getElementById('wotanNickModal');
    const input = document.getElementById('nickModalInput');
    const countryEl = document.getElementById('nickModalCountry');
    const carEl = document.getElementById('nickModalCar');
    const discordEl = document.getElementById('nickModalDiscord');
    const status = document.getElementById('nickModalStatus');
    const draft = vaultState.pendingRegDraft || {};
    const u = vaultState.user || {};
    const isFirstSetup = Boolean(u.needsNickname);
    const av = u.avatarConfig || {};
    if (status) status.textContent = '';
    if (input) {
      input.value = (u.nickname && u.nickname.indexOf('@') === -1)
        ? u.nickname
        : (draft.nickname || '');
      setTimeout(() => input.focus(), 60);
    }
    if (countryEl) {
      countryEl.value = draft.countryName || (!isFirstSetup && av.countryName ? av.countryName : '');
    }
    if (carEl) {
      carEl.value = draft.car1 || (!isFirstSetup && av.car1 ? av.car1 : '');
    }
    if (discordEl) {
      discordEl.value = draft.discordHandle || av.discordHandle || '';
    }
    modal.classList.add('open');
  }

  function requireAuthenticatedUser(actionFn, promptMessage) {
    if (!vaultState.user || !vaultState.sessionToken) {
      openAuthModal(actionFn, promptMessage || 'Sign in with Google Drive or GitHub to continue.');
      return false;
    }
    if (vaultState.user.needsNickname && !isRegisteredSessionUser(vaultState.user)) {
      openNicknameModal(actionFn);
      return false;
    }
    return true;
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getHomeHref(root) {
    return window.location.protocol.startsWith('http') ? '/' : (root + 'index.html');
  }

  let navDropdownBound = false;
  function ensureNavDropdownListeners() {
    if (navDropdownBound) return;
    navDropdownBound = true;
    document.addEventListener('click', ev => {
      const mobileOpen = ev.target.closest('#navMobileToggle');
      const mobileClose = ev.target.closest('#navMobileClose');
      const mobileLink = ev.target.closest('#navMobileMenu a');
      if (mobileOpen || mobileClose || mobileLink) {
        if (mobileOpen) ev.preventDefault();
        const open = mobileOpen ? true : false;
        document.body.classList.toggle('mobile-nav-open', open);
        const toggle = document.getElementById('navMobileToggle');
        if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (mobileOpen || mobileClose) return;
      }
      const trigger = ev.target.closest('#navGoatCupBtn');
      if (trigger) {
        ev.preventDefault();
        ev.stopPropagation();
        const wrap = trigger.closest('.nav-cup-dropdown');
        if (!wrap) return;
        const nextOpen = !wrap.classList.contains('open');
        wrap.classList.toggle('open', nextOpen);
        trigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        return;
      }
      if (!ev.target.closest('.nav-cup-dropdown')) {
        document.querySelectorAll('.nav-cup-dropdown.open').forEach(el => {
          el.classList.remove('open');
          const btn = el.querySelector('#navGoatCupBtn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') {
        document.body.classList.remove('mobile-nav-open');
        const toggle = document.getElementById('navMobileToggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        document.querySelectorAll('.nav-cup-dropdown.open').forEach(el => {
          el.classList.remove('open');
          const btn = el.querySelector('#navGoatCupBtn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  function renderNav(activeKey, root) {
    ensureNavDropdownListeners();
    if (!window.WotanSiteNav) throw new Error('Shared site navigation widget did not load.');
    return window.WotanSiteNav.render(activeKey, root);
  }

  function renderCommunitySection(title) {
    return `
      <section class="hud-card community-section" aria-label="Community Likes and Comments">
        <div class="hud-card-header"><span class="hud-header-accent">//</span> ${escapeHtml(title || 'COMMUNITY REACTIONS & COMMENTS')}</div>
        <div class="hud-card-body">
          <div class="community-top-bar">
            <div class="community-actions-left">
              <button type="button" id="commLikeBtn" class="like-toggle-btn">
                <span>♥ LIKE</span>
                <span id="commLikeCount">0</span>
              </button>
              <span id="commCountPill" class="community-count-pill">0 COMMENTS</span>
            </div>
            <div id="commPilotStatus" class="community-pilot-status"></div>
          </div>

          <div class="comment-composer">
            <textarea id="commTextarea" class="comment-textarea" maxlength="500" placeholder="Drop your street commentary, rivalry callout, or car spec notes..."></textarea>
            <div class="comment-composer-foot">
              <span class="comment-hint">Sign in with Google Drive or GitHub • Likes increase your Pilot Elo.</span>
              <button type="button" id="commSendBtn" class="comment-send-btn">SEND</button>
            </div>
            <div id="commFeedback" class="comment-feedback" aria-live="polite"></div>
          </div>

          <div id="commList" class="comment-list">
            <div class="roster-empty">Loading community feed...</div>
          </div>
        </div>
      </section>
    `;
  }

  function mountCommunityWidget(targetId, onDataUpdate) {
    const likeBtn = document.getElementById('commLikeBtn');
    const likeCountEl = document.getElementById('commLikeCount');
    const countPill = document.getElementById('commCountPill');
    const pilotStatusEl = document.getElementById('commPilotStatus');
    const textarea = document.getElementById('commTextarea');
    const sendBtn = document.getElementById('commSendBtn');
    const feedbackEl = document.getElementById('commFeedback');
    const listEl = document.getElementById('commList');
    if (!likeBtn || !sendBtn || !listEl) return;

    function isAlive() {
      return document.body.contains(likeBtn);
    }

    function updatePilotHeader() {
      if (!pilotStatusEl || !isAlive()) return;
      if (!vaultState.user) {
        pilotStatusEl.innerHTML = '<span>Guest view • Click SEND or LIKE to authenticate</span>';
      } else {
        pilotStatusEl.innerHTML = `${renderEloBadge(vaultState.user.eloRank, vaultState.user.eloPoints)} <strong>${escapeHtml(getDisplayNick(vaultState.user))}</strong>`;
      }
    }

    function renderCommunityData(data) {
      if (!data || !data.ok || !isAlive()) return;
      likeCountEl.textContent = String(data.pageLikes || 0);
      likeBtn.classList.toggle('liked', Boolean(data.userLiked));
      const cCount = Number(data.commentsCount || (data.comments ? data.comments.length : 0));
      countPill.textContent = cCount + (cCount === 1 ? ' COMMENT' : ' COMMENTS');
      if (typeof onDataUpdate === 'function') {
        try { onDataUpdate({ likes: Number(data.pageLikes || 0), comments: cCount }); } catch (e) {}
      }

      const comments = Array.isArray(data.comments) ? data.comments : [];
      if (!comments.length) {
        listEl.innerHTML = '<div class="roster-empty">No comments yet. Be the first street racer on this board.</div>';
        return;
      }

      listEl.innerHTML = comments.map(c => {
        const avatarHtml = c.avatarUrl
          ? `<img class="comment-avatar" src="${escapeHtml(c.avatarUrl)}" alt="${escapeHtml(c.nickname)}">`
          : `<span class="comment-avatar">${escapeHtml((c.nickname || 'W').slice(0, 1).toUpperCase())}</span>`;
        return `
          <article class="comment-card">
            <div class="comment-card-head">
              <div class="comment-author-meta">
                ${avatarHtml}
                <span class="comment-author-name">${escapeHtml(c.nickname)}</span>
                ${renderEloBadge(c.eloRank || 'ROOKIE', c.eloPoints)}
                <span class="comment-provider-tag">${escapeHtml(c.provider || 'VAULT')}</span>
              </div>
              <span class="comment-time">${escapeHtml(formatRelativeTime(c.createdAt))}</span>
            </div>
            <div class="comment-body">${escapeHtml(c.text)}</div>
            <div class="comment-card-foot">
              <button type="button" class="comment-like-btn ${c.userLiked ? 'liked' : ''}" data-comment-id="${escapeHtml(c.id)}">
                ♥ <span>${Number(c.likesCount || 0)}</span>
              </button>
            </div>
          </article>
        `;
      }).join('');

      listEl.querySelectorAll('.comment-like-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.commentId;
          const performLike = async () => {
            try {
              const res = await apiPostAction({
                action: 'toggleCommentLike',
                targetId: targetId,
                commentId: cid,
                sessionToken: vaultState.sessionToken
              });
              if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
              renderCommunityData(res);
            } catch (e) {}
          };
          if (!requireAuthenticatedUser(performLike, 'Sign in with Google Drive or GitHub to like this comment.')) return;
          performLike();
        });
      });
    }

    async function loadCommunity() {
      if (!isAlive()) return;
      updatePilotHeader();
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        listEl.innerHTML = '<div class="roster-empty">APPS_SCRIPT_URL not configured in js/events.js.</div>';
        return;
      }
      try {
        const qs = '?action=community&target=' + encodeURIComponent(targetId)
          + (vaultState.sessionToken ? ('&session=' + encodeURIComponent(vaultState.sessionToken)) : '');
        const res = await fetch(apiUrl + qs);
        const data = await res.json();
        renderCommunityData(data);
      } catch (e) {
        if (isAlive()) listEl.innerHTML = '<div class="roster-empty">Unable to load community feed right now.</div>';
      }
    }

    likeBtn.addEventListener('click', () => {
      const performPageLike = async () => {
        feedbackEl.textContent = '';
        try {
          const res = await apiPostAction({
            action: 'toggleLike',
            targetId: targetId,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(performPageLike, 'Sign in with Google Drive or GitHub to react.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(performPageLike);
            return;
          }
          if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
          renderCommunityData(res);
        } catch (err) {
          feedbackEl.textContent = 'Error updating reaction.';
        }
      };
      if (!requireAuthenticatedUser(performPageLike, 'Sign in with Google Drive or GitHub to like this page.')) return;
      performPageLike();
    });

    sendBtn.addEventListener('click', () => {
      const text = String(textarea.value || '').trim();
      const performSend = async () => {
        const msgText = String(textarea.value || '').trim();
        if (!msgText) {
          feedbackEl.className = 'comment-feedback';
          feedbackEl.textContent = 'Write a comment before clicking SEND.';
          return;
        }
        sendBtn.disabled = true;
        sendBtn.textContent = 'SENDING...';
        feedbackEl.className = 'comment-feedback ok';
        feedbackEl.textContent = 'Saving comment to Google Drive...';
        try {
          const res = await apiPostAction({
            action: 'postComment',
            targetId: targetId,
            text: msgText,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(performSend, 'Sign in with Google Drive or GitHub to post a comment.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(performSend);
            return;
          }
          if (!res || !res.ok) {
            feedbackEl.className = 'comment-feedback';
            feedbackEl.textContent = (res && res.error) || 'Could not post comment.';
            return;
          }
          textarea.value = '';
          feedbackEl.className = 'comment-feedback ok';
          feedbackEl.textContent = 'Comment posted.';
          if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
          renderCommunityData(res);
        } catch (err) {
          feedbackEl.className = 'comment-feedback';
          feedbackEl.textContent = 'Network error posting comment.';
        } finally {
          sendBtn.disabled = false;
          sendBtn.textContent = 'SEND';
        }
      };

      if (!text) {
        if (!vaultState.user || !vaultState.sessionToken) {
          openAuthModal(null, 'Sign in with Google Drive or GitHub to comment.');
          return;
        }
        feedbackEl.className = 'comment-feedback';
        feedbackEl.textContent = 'Write a comment before clicking SEND.';
        return;
      }
      if (!requireAuthenticatedUser(performSend, 'Sign in with Google Drive or GitHub to send your comment.')) return;
      performSend();
    });

    onAuthChange(() => {
      if (!isAlive()) return;
      updatePilotHeader();
      loadCommunity();
    });

    loadCommunity();
  }

  function renderFooter(root) {
    const footerOrder = ['youtube', 'twitch', 'discord', 'tiktok', 'instagram'];
    const orderedSocials = footerOrder.map(key => (cfg.SOCIALS || []).find(s => s.key === key)).filter(Boolean);
    const socialLinks = orderedSocials.map(s => {
      const iconKey = s.key === 'discord' ? 'discordSocial' : s.key;
      const href = s.url ? s.url : (root + 'socials/');
      const target = s.url ? ' target="_blank" rel="noopener noreferrer"' : '';
      const label = s.key === 'discord' ? 'DISCORD' : s.name;
      return `<a class="footer-social-link" href="${escapeHtml(href)}"${target}>${ICONS[iconKey] || ''}<span>${escapeHtml(label)}</span></a>`;
    }).join('');
    return `
      <footer class="site-footer">
        <div class="footer-brand"><span>WOTAN RACE</span> // CLANDESTINE STREETS 2027</div>
        <div class="footer-socials">${socialLinks}</div>
      </footer>
    `;
  }

  function renderPrizeHeadline(ev) {
    if (ev.prizeCashText) {
      const rewardText = String(ev.prizeRestText || '').trim().replace(/^\+\s*/, '');
      if (/^STREET REWARDS$/i.test(rewardText)) {
        return `<span class="portal-prize-value"><span class="${ev.key === 'league2027' ? 'prize-cash-white' : 'cash-glow'}">${escapeHtml(ev.prizeCashText)}</span><span class="portal-prize-plus"> + </span></span><span class="portal-prize-rewards">${escapeHtml(rewardText)}</span>`;
      }
      return `<span class="${ev.key === 'league2027' ? 'prize-cash-white' : 'cash-glow'}">${escapeHtml(ev.prizeCashText)}</span>${escapeHtml(ev.prizeRestText || '')}`;
    }
    const headline = String(ev.prizeHeadline || '');
    const rewardMatch = headline.match(/^(.*?)\s*\+\s*(STREET REWARDS)$/i);
    if (rewardMatch) {
      return `<span class="portal-prize-value">${escapeHtml(rewardMatch[1])}<span class="portal-prize-plus"> + </span></span><span class="portal-prize-rewards">${escapeHtml(rewardMatch[2])}</span>`;
    }
    return escapeHtml(headline);
  }

  function schedulePortalCardJustify() {
    const resetAndAlign = () => {
      const cards = document.querySelectorAll('.portal-grid .portal-card');
      cards.forEach(card => {
        const title = card.querySelector('.portal-card-title');
        const prize = card.querySelector('.portal-card-prize');
        [title,prize].filter(Boolean).forEach(line => {
          line.style.letterSpacing = '';
          line.style.wordSpacing = '';
          line.style.fontSize = '';
        });
        if (prize) prize.querySelectorAll('.portal-prize-value,.portal-prize-rewards').forEach(line => { line.style.letterSpacing = ''; });
      });
      if (window.innerWidth <= 640) return;
      requestAnimationFrame(() => {
        const measure = element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const rect = range.getBoundingClientRect();
          return rect.width;
        };
        cards.forEach(card => {
          const title = card.querySelector('.portal-card-title');
          const prize = card.querySelector('.portal-card-prize');
          if (!title || !prize) return;
          const titleWidth = measure(title);
          prize.querySelectorAll('.portal-prize-value,.portal-prize-rewards').forEach(line => {
            const text = String(line.textContent || '').trim();
            const characterCount = Array.from(text).length;
            if (characterCount < 2 || !titleWidth) return;
            line.style.letterSpacing = '0px';
            const naturalWidth = measure(line);
            const spacing = Math.max(0,(titleWidth-naturalWidth)/(characterCount-1));
            line.style.letterSpacing = `${spacing.toFixed(2)}px`;
          });
        });
      });
    };
    resetAndAlign();
    if (!window.__portalCardJustifyResizeBound) {
      window.addEventListener('resize',resetAndAlign,{ passive:true });
      window.__portalCardJustifyResizeBound = true;
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resetAndAlign);
  }
  const DEFAULT_HOME_HERO_CONFIG = {
    logoLayers: {
      desktop: { serpent:{x:0,y:0,z:0,scale:1,zIndex:10}, cards:{x:0,y:-15,z:-2,scale:1,zIndex:20}, skull:{x:0,y:18,z:3,scale:0.62,zIndex:30}, wordmark:{x:0,y:-18,z:6,scale:0.86,zIndex:40} },
      mobile: { serpent:{x:0,y:0,z:0,scale:1,zIndex:10}, cards:{x:0,y:-15,z:-2,scale:1,zIndex:20}, skull:{x:0,y:18,z:3,scale:0.62,zIndex:30}, wordmark:{x:0,y:-18,z:6,scale:0.86,zIndex:40} }
    },
    flags: { leftAngle: 60, rightAngle: -60, leftScale: 0.71, rightScale: 0.73, leftX: 15, leftY: -12.9, leftZ:73.9, rightX: -19.3, rightY: 23.1, rightZ:41.2, leftPerspective: 8, rightPerspective: -8 },
    mobileCanvas: { flags:{ leftAngle:60, rightAngle:-60, leftScale:0.71, rightScale:0.73, leftX:15, leftY:-12.9, leftZ:73.9, rightX:-19.3, rightY:23.1, rightZ:41.2, leftPerspective:8, rightPerspective:-8 }, hummers:{ leftX:0,leftY:0,leftZ:0,leftScale:1,rightX:0,rightY:0,rightZ:0,rightScale:1 }, neon:{ z:0,scale:1,thickness:2 } },
    parallax: { mouseX: 100, mouseY: 100, gyroX: 100, gyroY: 100, scroll: 100, smoothing: 9, wallpaper:100, hummers:100, smoke:100, logo:100 },
    neon: { desktop: { leftStartX:29,leftStartY:61,leftEndX:43,leftEndY:61,rightStartX:57,rightStartY:61,rightEndX:71,rightEndY:61 }, mobile: { leftStartX:14,leftStartY:56,leftEndX:35,leftEndY:56,rightStartX:65,rightStartY:56,rightEndX:86,rightEndY:56 } }
  };
  const HOME_HERO_CACHE_KEY = 'wotan_home_hero_config_v3';
  const PARALLAX_RIG_CACHE_KEY = 'wotan_parallax_rig_config_v1';
  window.WotanHomeHeroConfigRevision = Number(window.WotanHomeHeroConfigRevision || 0);
  window.WotanParallaxRigRevision = Number(window.WotanParallaxRigRevision || 0);
  function cacheParallaxRigConfig(config) {
    if (!config || typeof config !== 'object') return;
    window.WotanParallaxRigRevision += 1;
    window.WotanParallaxRigConfig = config;
    try { localStorage.setItem(PARALLAX_RIG_CACHE_KEY, JSON.stringify(config)); } catch (e) {}
  }
  window.WotanCacheParallaxRigConfig = cacheParallaxRigConfig;
  try {
    const cachedRig = localStorage.getItem(PARALLAX_RIG_CACHE_KEY);
    if (cachedRig) window.WotanParallaxRigConfig = JSON.parse(cachedRig);
  } catch (e) {}
  function cacheHomeHeroConfig(config) {
    window.WotanHomeHeroConfigRevision += 1;
    try { localStorage.setItem(HOME_HERO_CACHE_KEY, JSON.stringify(config || DEFAULT_HOME_HERO_CONFIG)); } catch (e) {}
  }
  try {
    const cachedHomeHero = localStorage.getItem(HOME_HERO_CACHE_KEY);
    window.WotanHomeHeroConfig = cachedHomeHero ? JSON.parse(cachedHomeHero) : DEFAULT_HOME_HERO_CONFIG;
  } catch (e) {
    window.WotanHomeHeroConfig = DEFAULT_HOME_HERO_CONFIG;
  }
  window.WotanCacheHomeHeroConfig = cacheHomeHeroConfig;
  function getHomeHeroCanvasProfile(hero) {
    const requestedMode = hero && hero.dataset.homeHeroPreviewMode;
    if (requestedMode === 'mobile') return { desktopMix:0 };
    if (requestedMode === 'tablet') return { desktopMix:0.5 };
    if (requestedMode === 'desktop') return { desktopMix:1 };
    const width = Math.max(1,Number(window.innerWidth) || (hero ? hero.getBoundingClientRect().width : 1));
    const mobileAnchor = 640;
    const tabletAnchor = 832;
    const desktopAnchor = 1024;
    let desktopMix = 0;
    if (width <= mobileAnchor) desktopMix = 0;
    else if (width < tabletAnchor) desktopMix = 0.5 * (width - mobileAnchor) / (tabletAnchor - mobileAnchor);
    else if (width < desktopAnchor) desktopMix = 0.5 + 0.5 * (width - tabletAnchor) / (desktopAnchor - tabletAnchor);
    else desktopMix = 1;
    return { desktopMix:Math.max(0,Math.min(1,desktopMix)) };
  }
  function interpolateHomeHeroSettings(mobileSettings,desktopSettings,desktopMix) {
    const mobile = mobileSettings || {};
    const desktop = desktopSettings || {};
    const result = {};
    new Set([...Object.keys(mobile),...Object.keys(desktop)]).forEach(key => {
      const mobileValue = mobile[key];
      const desktopValue = desktop[key];
      const mobileNumber = mobileValue == null || mobileValue === '' ? NaN : Number(mobileValue);
      const desktopNumber = desktopValue == null || desktopValue === '' ? NaN : Number(desktopValue);
      if (Number.isFinite(mobileNumber) && Number.isFinite(desktopNumber)) {
        const value = mobileNumber + (desktopNumber - mobileNumber) * desktopMix;
        result[key] = key === 'zIndex' ? (desktopMix < 0.5 ? mobileNumber : desktopNumber) : value;
      } else result[key] = desktopMix < 0.5 ? (mobileValue ?? desktopValue) : (desktopValue ?? mobileValue);
    });
    return result;
  }
  function applyHomeHeroEffects(hero, incoming) {
    if (!hero) return;
    const base = DEFAULT_HOME_HERO_CONFIG;
    const config = incoming && typeof incoming === 'object' ? incoming : base;
    const { desktopMix } = getHomeHeroCanvasProfile(hero);
    const mobileCanvas = Object.assign({},base.mobileCanvas,config.mobileCanvas || {});
    mobileCanvas.flags = Object.assign({},base.mobileCanvas.flags,mobileCanvas.flags || {});
    mobileCanvas.hummers = Object.assign({},base.mobileCanvas.hummers,mobileCanvas.hummers || {});
    mobileCanvas.neon = Object.assign({},base.mobileCanvas.neon,mobileCanvas.neon || {});
    const desktopFlags = Object.assign({},base.flags,config.flags || {});
    const flags = interpolateHomeHeroSettings(mobileCanvas.flags,desktopFlags,desktopMix);
    const logoLayers = Object.fromEntries(['desktop','mobile'].map(canvas => [canvas,Object.fromEntries(['serpent','cards','skull','wordmark'].map(part => [part,Object.assign({},base.logoLayers[canvas][part],config.logoLayers && config.logoLayers[canvas] && config.logoLayers[canvas][part] || {})]))]));
    const activeLogoLayers = Object.fromEntries(['serpent','cards','skull','wordmark'].map(part => [part,interpolateHomeHeroSettings(logoLayers.mobile[part],logoLayers.desktop[part],desktopMix)]));
    const normalizeNeon = canvas => {
      const incomingNeon = config.neon && config.neon[canvas] || {};
      const fallback = base.neon[canvas];
      return Object.assign({},fallback,incomingNeon,{
        leftStartX:incomingNeon.leftStartX ?? incomingNeon.leftStart ?? fallback.leftStartX,
        leftStartY:incomingNeon.leftStartY ?? fallback.leftStartY,
        leftEndX:incomingNeon.leftEndX ?? incomingNeon.leftEnd ?? fallback.leftEndX,
        leftEndY:incomingNeon.leftEndY ?? fallback.leftEndY,
        rightStartX:incomingNeon.rightStartX ?? incomingNeon.rightStart ?? fallback.rightStartX,
        rightStartY:incomingNeon.rightStartY ?? fallback.rightStartY,
        rightEndX:incomingNeon.rightEndX ?? incomingNeon.rightEnd ?? fallback.rightEndX,
        rightEndY:incomingNeon.rightEndY ?? fallback.rightEndY
      });
    };
    const activeNeon = interpolateHomeHeroSettings(normalizeNeon('mobile'),normalizeNeon('desktop'),desktopMix);
    const mobileHummerDefaults = Object.fromEntries(['left','right'].flatMap(side => [[`${side}X`,0],[`${side}Y`,0],[`${side}Z`,0],[`${side}Scale`,1]]));
    const activeHummers = interpolateHomeHeroSettings(mobileCanvas.hummers,mobileHummerDefaults,desktopMix);
    const mobileNeonEffects = Object.assign({},base.mobileCanvas.neon,config.neon && config.neon.mobile || {},config.mobileCanvas && config.mobileCanvas.neon || {});
    const desktopNeonEffects = Object.assign({z:0,scale:1,thickness:2},config.neon && config.neon.desktop || {});
    const activeNeonEffects = interpolateHomeHeroSettings(mobileNeonEffects,desktopNeonEffects,desktopMix);
    const inner = hero.classList.contains('home-hero-card') ? (hero.querySelector('.hero-inner') || hero) : hero;
    const box = inner.getBoundingClientRect();
    const frameX = value => `${(Number(value) || 0) * box.width / 100}px`;
    const frameY = value => `${(Number(value) || 0) * box.height / 100}px`;
    const frameZ = value => `${(Number(value) || 0) * Math.min(box.width,box.height) / 100}px`;
    const hummers = hero.querySelector('.home-hero-hummers');
    const logo = hero.querySelector('.home-hero-logo-master') || hero.querySelector('.hero-logo-wrap');
    const logoLayerParts = hero.querySelectorAll('.home-hero-logo-layer');
    const leftHummer = hero.querySelector('.home-hero-hummer-left');
    const rightHummer = hero.querySelector('.home-hero-hummer-right');
    if (hummers && logo && leftHummer && rightHummer && box.width > 0) {
      const logoSide = Math.min(160 + 40 * desktopMix,box.width * (.36 + .08 * desktopMix),box.height * .9);
      logo.style.width = `${logoSide}px`;
      logo.style.height = `${logoSide}px`;
      const logoHalf = logoSide / 2;
      const wheelGap = 10;
      const desiredWidth = Math.min(320,box.width * .36);
      const hummerWidth = Math.max(0,Math.min(desiredWidth,(box.width / 2 - logoHalf - wheelGap - 8) / .818));
      leftHummer.style.width = `${hummerWidth}px`;
      rightHummer.style.width = `${hummerWidth}px`;
      const leftWidth = hummerWidth;
      const rightWidth = hummerWidth;
      const actualWheelGap = wheelGap + hummerWidth * .09;
      const center = hummers.clientWidth / 2;
      leftHummer.style.left = `${center - logoHalf - actualWheelGap - leftWidth * .819}px`;
      leftHummer.style.right = 'auto';
      rightHummer.style.left = `${center + logoHalf + actualWheelGap - rightWidth * .181}px`;
      rightHummer.style.right = 'auto';
      ['left','right'].forEach(side => {
        hero.style.setProperty(`--home-hummer-${side}-x`,frameX(activeHummers[`${side}X`]));
        hero.style.setProperty(`--home-hummer-${side}-y`,frameY(activeHummers[`${side}Y`]));
        hero.style.setProperty(`--home-hummer-${side}-z`,frameZ(activeHummers[`${side}Z`]));
        const scale = Number(activeHummers[`${side}Scale`]);
        hero.style.setProperty(`--home-hummer-${side}-scale`,String(Number.isFinite(scale) ? Math.max(.2,Math.min(2.5,scale)) : 1));
      });
      const flag = hero.querySelector('.home-hero-flag-left');
      const flagWidth = flag ? (flag.offsetWidth || 0) : 0;
      const flagScale = Math.max(.2,Math.min(1.5,Number(flags.leftScale) || base.flags.leftScale));
      hero.style.setProperty('--home-flag-anchor-offset',`${logoHalf + flagWidth * .08 * flagScale}px`);
    }
    logoLayerParts.forEach(layer => {
      const part = layer.dataset.logoPart;
      const settings = activeLogoLayers[part];
      if (!settings) return;
      hero.style.setProperty(`--home-logo-${part}-x`,frameX(settings.x));
      hero.style.setProperty(`--home-logo-${part}-y`,frameY(settings.y));
      hero.style.setProperty(`--home-logo-${part}-z`,frameZ(settings.z));
      const scale = Number(settings.scale);
      hero.style.setProperty(`--home-logo-${part}-scale`,String(Number.isFinite(scale) ? scale : 1));
      layer.style.zIndex = String(Number.isFinite(Number(settings.zIndex)) ? Number(settings.zIndex) : Number(base.logoLayers.desktop[part].zIndex));
    });
    const vars = {
      '--home-flag-left-angle': `${Number(flags.leftAngle) || 0}deg`,
      '--home-flag-right-angle': `${Number(flags.rightAngle) || 0}deg`,
      '--home-flag-left-scale': String(Math.max(0.2, Math.min(1.5, Number(flags.leftScale) || base.flags.leftScale))),
      '--home-flag-right-scale': String(Math.max(0.2, Math.min(1.5, Number(flags.rightScale) || base.flags.rightScale))),
      '--home-flag-left-x': frameX(flags.leftX),
      '--home-flag-left-y': frameY(flags.leftY),
      '--home-flag-left-z': frameZ(flags.leftZ),
      '--home-flag-right-x': frameX(flags.rightX),
      '--home-flag-right-y': frameY(flags.rightY),
      '--home-flag-right-z': frameZ(flags.rightZ),
      '--home-flag-left-perspective': `${Number(flags.leftPerspective) || 0}deg`,
      '--home-flag-right-perspective': `${Number(flags.rightPerspective) || 0}deg`
    };
    Object.keys(vars).forEach(key => hero.style.setProperty(key, vars[key]));
    const points = activeNeon;
    const neonLengthScale = Number.isFinite(Number(activeNeonEffects.scale)) ? Math.max(.2,Math.min(3,Number(activeNeonEffects.scale))) : 1;
    const neonThickness = Number.isFinite(Number(activeNeonEffects.thickness)) ? Math.max(1,Math.min(12,Number(activeNeonEffects.thickness))) : 2;
    [['left','leftStart','leftEnd'],['right','rightStart','rightEnd']].forEach(([side,start,end]) => {
      const element = hero.querySelector(`.home-hero-wheel-neon-${side}`);
      if (!element) return;
      const number = (key, fallback) => Math.max(0,Math.min(100,Number.isFinite(Number(points[key])) ? Number(points[key]) : fallback));
      const x1 = number(`${start}X`,base.neon.desktop[`${start}X`]);
      const y1 = number(`${start}Y`,base.neon.desktop[`${start}Y`]);
      const x2 = number(`${end}X`,base.neon.desktop[`${end}X`]);
      const y2 = number(`${end}Y`,base.neon.desktop[`${end}Y`]);
      const dx = (x2-x1)*box.width/100;
      const dy = (y2-y1)*box.height/100;
      const segmentScale = neonLengthScale;
      element.style.left = `${x1 + (x2-x1)*(1-segmentScale)/2}%`;
      element.style.top = `${y1 + (y2-y1)*(1-segmentScale)/2}%`;
      element.style.width = `${Math.hypot(dx,dy) * segmentScale}px`;
      element.style.height = `${neonThickness}px`;
      element.style.transform = `translate3d(var(--parallax-x,0px),var(--parallax-y,0px),0) translateY(-50%) rotate(${Math.atan2(dy,dx)}rad) translateZ(${frameZ(activeNeonEffects.z)})`;
      element.style.transformOrigin = 'left center';
    });
    if (!hero.__homeHeroNeonResizeObserver && window.ResizeObserver) {
      hero.__homeHeroNeonResizeObserver = new ResizeObserver(() => applyHomeHeroEffects(hero,hero.__homeHeroConfig || incoming));
      hero.__homeHeroNeonResizeObserver.observe(inner);
      if (inner !== hero) hero.__homeHeroNeonResizeObserver.observe(hero);
      if (logo) hero.__homeHeroNeonResizeObserver.observe(logo);
      if (leftHummer) hero.__homeHeroNeonResizeObserver.observe(leftHummer);
      if (rightHummer) hero.__homeHeroNeonResizeObserver.observe(rightHummer);
      hero.querySelectorAll('.home-hero-flag').forEach(flag => hero.__homeHeroNeonResizeObserver.observe(flag));
    }
    if (!hero.__homeHeroDeviceQueryBound) {
      const refreshDeviceLayout = () => applyHomeHeroEffects(hero,hero.__homeHeroConfig || incoming);
      window.addEventListener('resize',refreshDeviceLayout,{ passive:true });
      hero.__homeHeroDeviceQueryBound = true;
    }
    hero.__homeHeroConfig = config;
  }
  window.WotanApplyHomeHeroEffects = applyHomeHeroEffects;
  function mergeHomeHeroConfig(baseConfig, overrideConfig) {
    const isPlainObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const base = isPlainObject(baseConfig) ? baseConfig : {};
    const override = isPlainObject(overrideConfig) ? overrideConfig : {};
    const merged = Object.assign({},base);
    Object.entries(override).forEach(([key,value]) => {
      merged[key] = isPlainObject(value) && isPlainObject(base[key])
        ? mergeHomeHeroConfig(base[key],value)
        : value;
    });
    return merged;
  }
  window.WotanMergeHomeHeroConfig = mergeHomeHeroConfig;
  function applyHomeHeroConfigToPage(config) {
    const pageKey = getPageHeaderKey();
    const rig = window.WotanParallaxRigConfig || {};
    const baseConfig = config || DEFAULT_HOME_HERO_CONFIG;
    document.querySelectorAll('.home-hero-card, .hero-card:not(.home-hero-card)').forEach(hero => {
      const targetPageKey = hero.classList.contains('admin-home-hero-preview') ? (window.WotanAdminHomeHeroPage || pageKey) : pageKey;
      const pageConfig = rig.pageHeroes && rig.pageHeroes[targetPageKey];
      const activeConfig = targetPageKey === 'home' ? baseConfig : mergeHomeHeroConfig(baseConfig,pageConfig || {});
      if (!hero.classList.contains('home-hero-card') && !hero.querySelector('.home-hero-logo-master')) {
        ensureSharedHomeHeroComposition(hero);
      }
      applyHomeHeroEffects(hero,activeConfig);
    });
  }

  function getPageHeaderKey() {
    const body = document.body;
    const page = body && body.dataset.page || '';
    if (page === 'event') return `event-${body.dataset.event || 'bayview'}`;
    return page;
  }
  window.WotanGetPageHeaderKey = getPageHeaderKey;

  function applyPageHeaderCopy(hero, config) {
    if (!hero || !config || typeof config !== 'object') return;
    const copy = hero.querySelector('.hero-copy');
    if (!copy) return;
    const applyTextPosition = (node,prefix,defaultY) => {
      if (!node) return;
      const coordinate = (key,fallback) => {
        const raw = config[key];
        const value = raw === undefined || raw === null || raw === '' ? fallback : Number(raw);
        return Number.isFinite(value) ? Math.max(0,Math.min(100,value)) : fallback;
      };
      node.dataset.headerCopyPositioned = 'true';
      node.style.setProperty('--header-copy-x', `${coordinate(prefix+'X',50)}%`);
      node.style.setProperty('--header-copy-y', `${coordinate(prefix+'Y',defaultY)}%`);
    };
    if (['upperText','upperEnabled','upperX','upperY'].some(key => Object.prototype.hasOwnProperty.call(config,key))) {
      let badge = copy.querySelector('.hero-badge');
      if (!badge && config.upperEnabled && String(config.upperText || '').trim()) {
        badge = document.createElement('div');
        badge.className = 'hero-badge portal-page-custom-upper';
        badge.innerHTML = '<span class="dot" aria-hidden="true"></span><span></span>';
        copy.prepend(badge);
      }
      if (badge) {
        let label = badge.querySelector('span:not(.dot)');
        if (!label) { label = document.createElement('span'); badge.appendChild(label); }
        label.textContent = String(config.upperText || '');
        badge.hidden = config.upperEnabled === false || !String(config.upperText || '').trim();
      }
      applyTextPosition(badge,'upper',10);
    }
    if (['lowerText','lowerEnabled','lowerX','lowerY'].some(key => Object.prototype.hasOwnProperty.call(config,key))) {
      let tagline = copy.querySelector('.hero-sub');
      if (!tagline && config.lowerEnabled && String(config.lowerText || '').trim()) {
        tagline = document.createElement('p');
        tagline.className = 'hero-sub portal-page-tagline';
        copy.appendChild(tagline);
      }
      if (tagline) {
        tagline.textContent = String(config.lowerText || '');
        tagline.hidden = config.lowerEnabled === false || !String(config.lowerText || '').trim();
      }
      applyTextPosition(tagline,'lower',92);
    }
  }
  window.WotanApplyPageHeaderCopy = applyPageHeaderCopy;

  async function applyPageHeaderAssetsToPage(rig = window.WotanParallaxRigConfig) {
    const pageKey = getPageHeaderKey();
    const pageHeaders = rig && rig.pageHeaders || {};
    const pageHeaderCopy = pageHeaders[pageKey] || pageHeaders[document.body && document.body.dataset.page] || null;
    const headerConfig = pageKey === 'home'
      ? (pageHeaderCopy || pageHeaders.home || null)
      : Object.assign({},pageHeaders.home || {},pageHeaderCopy || {});
    const hero = document.querySelector('.hero-card');
    if (!hero) return;
    ensureSharedHomeHeroComposition(hero);
    if (pageHeaderCopy && ['upperText','upperEnabled','upperX','upperY','lowerText','lowerEnabled','lowerX','lowerY'].some(key => Object.prototype.hasOwnProperty.call(pageHeaderCopy,key))) {
      applyPageHeaderCopy(hero,pageHeaderCopy);
    }
    if (!headerConfig) return;
    const apiUrl = getApiUrl();
    const assetKeys = ['wallpaper','smoke','hummer','flag','serpent','cards','skull','wordmark'];
    const mediaKeys = assetKeys.map(key => headerConfig[key]).filter(value => typeof value === 'string' && value.startsWith('media:')).map(value => value.slice(6));
    let media = {};
    if (apiUrl && mediaKeys.length) {
      try {
        const url = apiUrl + '?action=magazineMedia&keys=' + encodeURIComponent(mediaKeys.join(',')) + '&_=' + Date.now();
        const response = await fetch(url, { cache:'no-store' });
        const result = await response.json();
        if (result && result.ok && result.media) media = result.media;
      } catch (_) {}
    }
    const resolveAsset = value => typeof value === 'string' && value.startsWith('media:') ? (media[value.slice(6)] || '') : value;
    Object.entries(headerConfig).filter(([layer]) => assetKeys.includes(layer)).forEach(([layer, rawValue]) => {
      const value = resolveAsset(rawValue);
      if (!value) return;
      if (layer === 'wallpaper') hero.querySelectorAll('.home-hero-wallpaper,.hero-bg-art').forEach(node => { node.style.backgroundImage = `url("${value}")`; });
      else if (layer === 'smoke') hero.querySelectorAll('.home-smoke-emitter').forEach(node => { node.src = value; });
      else if (layer === 'hummer') hero.querySelectorAll('.home-hero-hummer').forEach(node => { node.src = value; });
      else if (layer === 'flag') hero.querySelectorAll('.home-hero-flag').forEach(node => { node.src = value; });
      else {
        const selector = { serpent:'[data-logo-part="serpent"]', cards:'.home-hero-logo-cards-image', skull:'[data-logo-part="skull"]', wordmark:'[data-logo-part="wordmark"]' }[layer];
        if (selector) hero.querySelectorAll(selector).forEach(node => { node.src = value; });
      }
    });
  }

  function renderHomeHeroFrame(root, options = {}) {
    const preview = Boolean(options.preview);
    const classes = `hero-card home-hero-card${preview ? ' admin-home-hero-preview' : ''}`;
    const mode = options.mode === 'mobile' ? 'mobile' : 'desktop';
    const previewAttributes = preview ? ` data-home-hero-preview-mode="${mode}"` : '';
    const overlayMarkup = options.overlayMarkup || '';
    return `
      <header class="${classes}"${previewAttributes}>
        <div class="hero-bg-art home-hero-wallpaper" style="background-image:url('${root}assets/background_homepage_wotan_race.v20261209sharedhero.png')"></div>
        <div class="hero-inner">
          <div class="home-hero-wheel-neon home-hero-wheel-neon-left" aria-hidden="true"></div>
          <div class="home-hero-wheel-neon home-hero-wheel-neon-right" aria-hidden="true"></div>
          <div class="home-hero-hummers" aria-hidden="true">
            <img class="home-hero-hummer home-hero-hummer-left" src="${root}assets/wotan_hummer.png" alt="">
            <img class="home-hero-hummer home-hero-hummer-right" src="${root}assets/wotan_hummer.png" alt="">
          </div>
          <div class="home-hero-smoke" aria-hidden="true">
            <img class="home-smoke-emitter home-smoke-emitter-left" src="${root}assets/smoke_wotan_race.v20261209sharedhero.png" fetchpriority="high" decoding="async" alt="">
            <img class="home-smoke-emitter home-smoke-emitter-right" src="${root}assets/smoke_wotan_race.v20261209sharedhero.png" fetchpriority="high" decoding="async" alt="">
          </div>
          <div class="home-card-particles" aria-hidden="true">
            <span class="home-falling-card" style="--card-left:9%;--fall-delay:-2s;--fall-time:9.4s;--spin-time:3.4s;--card-drift:26px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
            <span class="home-falling-card" style="--card-left:24%;--fall-delay:-7s;--fall-time:11s;--spin-time:4.1s;--card-drift:-18px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
            <span class="home-falling-card" style="--card-left:41%;--fall-delay:-4.5s;--fall-time:10.2s;--spin-time:3.8s;--card-drift:20px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
            <span class="home-falling-card" style="--card-left:61%;--fall-delay:-9s;--fall-time:12s;--spin-time:4.4s;--card-drift:-24px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
            <span class="home-falling-card" style="--card-left:78%;--fall-delay:-5.8s;--fall-time:9.8s;--spin-time:3.7s;--card-drift:16px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
            <span class="home-falling-card" style="--card-left:91%;--fall-delay:-1.2s;--fall-time:11.4s;--spin-time:4.2s;--card-drift:-20px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png?v=20261208heroadminxyz3" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png?v=20261208heroadminxyz3" alt=""></span></span>
          </div>
          <div class="home-hero-flags" aria-hidden="true">
            <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
          </div>
          <div class="hero-logo-wrap">
            <div class="home-hero-logo-stack" role="img" aria-label="Wotan Race logo">
              <img class="home-hero-logo-layer home-hero-logo-serpent" data-logo-part="serpent" src="${root}assets/serpent_wotan_race.v20261209cachefix.webp" fetchpriority="high" decoding="async" alt="">
              <div class="home-hero-logo-layer home-hero-logo-cards" data-logo-part="cards"><img class="home-hero-logo-cards-image" src="${root}assets/wotan_race_cards.webp?v=20261209layeredlogo2" alt=""></div>
              <img class="home-hero-logo-layer home-hero-logo-skull" data-logo-part="skull" src="${root}assets/skull_wotan_race.webp?v=20261209layeredlogo2" alt="">
              <img class="home-hero-logo-layer home-hero-logo-wordmark" data-logo-part="wordmark" src="${root}assets/logo_wotan_png.webp?v=20261209layeredlogo2" alt="">
            </div>
          </div>
          ${overlayMarkup}
          <div class="hero-copy">
            <p class="hero-sub home-hero-sub-justified">Racing hearts. Roaring engines.</p>
          </div>
        </div>
      </header>`;
  }
  window.WotanRenderHomeHeroFrame = renderHomeHeroFrame;

  function renderHome(appEl) {
    const root = getRootPrefix();
    const eventEntries = Object.entries(cfg.EVENTS);
    const renderPortalCard = ([eventKey, ev]) => {
      const cardArt = eventKey === 'bayview' ? 'assets/WOTAN_RACE_BAYVIEW.jpg?v=20261208bayview6' : ev.headerArt;
      const cardTitle = eventKey === 'league2027' ? 'KHANDESTINE LEAGUE 2027' : ev.name;
      const cardTitleMarkup = eventKey === 'league2027' ? 'KHANDESTINE<br class="portal-title-mobile-break"> LEAGUE 2027' : escapeHtml(cardTitle).replace(/ \/\/ /g, ' <span class="portal-title-slash">//</span> ');
      const logo = `<div class="portal-card-logo ${eventKey === 'league2027' ? '' : 'portal-card-logo-goat'}"><img src="${root}${ev.logo}" alt="${escapeHtml(ev.name)} Logo"></div>`;
      return `
        <a class="portal-card ${eventKey === 'league2027' ? 'portal-card-league' : 'portal-card-goat'}${eventKey === 'bayview' ? ' portal-card-bayview' : eventKey === 'mw' ? ' portal-card-rockport' : ''}" href="${root}${ev.route || (ev.slug + '/')}">
          <div class="portal-card-art" style="background-image:url('${root}${cardArt}')">
            <span class="portal-format-tag">${escapeHtml(ev.formatLabel)}</span>${logo}
          </div>
          <div class="portal-card-body">
            <h2 class="portal-card-title">${cardTitleMarkup}</h2>
            <p class="portal-card-prize">${renderPrizeHeadline(ev)}</p>
            <span class="portal-card-btn">OPEN REGISTRATION &gt;&gt;&gt;</span>
          </div>
        </a>
      `;
    };
    const goatEntries = eventEntries.filter(([eventKey]) => eventKey === 'bayview' || eventKey === 'mw' || eventKey === 'rockport');
    const leagueEntries = eventEntries.filter(([eventKey]) => eventKey === 'league2027');
    const sealLogo = (goatEntries.find(([eventKey]) => eventKey === 'bayview') || goatEntries[0])?.[1]?.logo;
    const peakArt = leagueEntries[0]?.[1]?.headerArt || 'assets/header_league2027.jpg';
    const peakCard = `<a class="portal-card portal-card-league portal-card-peak" href="${root}peak_squad/"><div class="portal-card-art" style="background-image:url('${root}${peakArt}')"><span class="portal-format-tag">POINTS</span></div><div class="portal-card-body"><h2 class="portal-card-title">PEAK SQUAD<br class="portal-title-mobile-break"> LEAGUE 2027</h2><p class="portal-card-prize">KHANDESTINE<br>CREW POINTS</p><span class="portal-card-btn">OPEN REGISTRATION &gt;&gt;&gt;</span></div></a>`;
    const cards = `${goatEntries.length ? `<div class="portal-goat-pair">${goatEntries.map(renderPortalCard).join('')}<span class="portal-goat-seal" aria-hidden="true"><img src="${root}${sealLogo}" alt=""></span></div>` : ''}<div class="portal-league-pair">${leagueEntries.map(renderPortalCard).join('')}${peakCard}</div>`;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('home', root)}
        ${renderHomeHeroFrame(root)}
        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="upcoming-events-heading"><span>UPCOMING EVENTS</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>CLANDESTINE STREET SERIES</span></div>
        <section class="portal-carousel" aria-label="Upcoming events">
          <button type="button" class="portal-carousel-arrow portal-carousel-prev" aria-label="Previous events"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5"/></svg></button>
          <section class="portal-grid">${cards}</section>
          <button type="button" class="portal-carousel-arrow portal-carousel-next" aria-label="Next events"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
        </section>
        <section class="portal-hub-strip" aria-label="Series Sections">
          <a class="hub-tile" href="${root}dvds/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>
            </span>
            <span class="hub-tile-title">DVDS</span>
            <span class="hub-tile-sub"><span class="hub-tile-sub-desktop">VIDEO ARCHIVE</span><span class="hub-tile-sub-mobile">VIDEO //<br>ARCHIVE</span></span>
          </a>
          <a class="hub-tile" href="${root}magazines/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v16H4.5A2.5 2.5 0 0 0 2 21V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v16h6.5a2.5 2.5 0 0 1 2.5 2V5.5z"/></svg>
            </span>
            <span class="hub-tile-title">MAGS</span>
            <span class="hub-tile-sub"><span class="hub-tile-sub-desktop">BOTS ISSUES</span><span class="hub-tile-sub-mobile">BOTS<br>ISSUES</span></span>
          </a>
          <a class="hub-tile" href="${root}bvtv/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="13" rx="2"/><polygon points="10 9.5 15.5 12.5 10 15.5 10 9.5" fill="currentColor" stroke="none"/></svg>
            </span>
            <span class="hub-tile-title">LIVES</span>
            <span class="hub-tile-sub"><span class="hub-tile-sub-desktop">BVTV SIGNAL</span><span class="hub-tile-sub-mobile">BVTV //<br>SIGNAL</span></span>
          </a>
          <a class="hub-tile" href="${root}socials/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>
            </span>
            <span class="hub-tile-title">HUB</span>
            <span class="hub-tile-sub"><span class="hub-tile-sub-desktop">CLANDESTINE LINKS</span><span class="hub-tile-sub-mobile">CLANDESTINE //<br>LINKS</span></span>
          </a>
        </section>
        ${renderFooter(root)}
      </div>
    `;
    const portalGrid = appEl.querySelector('.portal-grid');
    applyHomeHeroEffects(appEl.querySelector('.home-hero-card'), window.WotanHomeHeroConfig);
    initHomeHeroParallax(appEl.querySelector('.home-hero-card'));
    const scrollPortalCarousel = direction => {
      if (!portalGrid) return;
      const maxScroll = Math.max(0, portalGrid.scrollWidth - portalGrid.clientWidth);
      const currentScroll = portalGrid.scrollLeft;
      const edgeTolerance = Math.max(8, portalGrid.clientWidth * 0.02);
      if (direction > 0 && maxScroll - currentScroll <= edgeTolerance) {
        portalGrid.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      if (direction < 0 && currentScroll <= edgeTolerance) {
        portalGrid.scrollTo({ left: maxScroll, behavior: 'smooth' });
        return;
      }
      portalGrid.scrollBy({ left: direction * portalGrid.clientWidth, behavior: 'smooth' });
    };
    appEl.querySelector('.portal-carousel-prev')?.addEventListener('click', () => scrollPortalCarousel(-1));
    appEl.querySelector('.portal-carousel-next')?.addEventListener('click', () => scrollPortalCarousel(1));
    if (portalGrid) {
      let dragStartX = 0;
      let dragStartScroll = 0;
      let pointerId = null;
      let didDrag = false;
      let suppressDragClick = false;
      portalGrid.addEventListener('wheel', ev => {
        const maxScroll = Math.max(0, portalGrid.scrollWidth - portalGrid.clientWidth);
        if (!maxScroll) return;
        const horizontalDelta = ev.deltaX || (ev.shiftKey ? ev.deltaY : 0);
        if (horizontalDelta > 0 && portalGrid.scrollLeft >= maxScroll - 2) portalGrid.scrollLeft = 0;
        else if (horizontalDelta < 0 && portalGrid.scrollLeft <= 2) portalGrid.scrollLeft = maxScroll;
      }, { passive:true });
      portalGrid.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        pointerId = ev.pointerId;
        dragStartX = ev.clientX;
        dragStartScroll = portalGrid.scrollLeft;
        didDrag = false;
      });
      portalGrid.addEventListener('pointermove', ev => {
        if (pointerId !== ev.pointerId) return;
        const delta = ev.clientX - dragStartX;
        if (Math.abs(delta) > 5) {
          if (!didDrag) {
            didDrag = true;
            portalGrid.classList.add('is-dragging');
            portalGrid.setPointerCapture(pointerId);
          }
        }
        if (didDrag) {
          const maxScroll = Math.max(0, portalGrid.scrollWidth - portalGrid.clientWidth);
          const nextScroll = dragStartScroll - delta;
          if (maxScroll > 0 && nextScroll > maxScroll) portalGrid.scrollLeft = nextScroll - maxScroll;
          else if (maxScroll > 0 && nextScroll < 0) portalGrid.scrollLeft = maxScroll + nextScroll;
          else portalGrid.scrollLeft = nextScroll;
        }
      });
      const endDrag = ev => {
        if (pointerId !== ev.pointerId) return;
        if (portalGrid.hasPointerCapture(pointerId)) portalGrid.releasePointerCapture(pointerId);
        if (didDrag) {
          suppressDragClick = true;
          setTimeout(() => { suppressDragClick = false; }, 0);
        }
        portalGrid.classList.remove('is-dragging');
        pointerId = null;
      };
      portalGrid.addEventListener('pointerup', endDrag);
      portalGrid.addEventListener('pointercancel', endDrag);
      portalGrid.addEventListener('click', ev => {
        if (!suppressDragClick) return;
        ev.preventDefault();
        ev.stopPropagation();
        suppressDragClick = false;
      }, true);
      portalGrid.addEventListener('dragstart', ev => ev.preventDefault());
    }
    schedulePortalCardJustify();
    renderHeaderAuthSlot();
  }

  function ensureSharedHomeHeroComposition(hero) {
    if (!hero || hero.classList.contains('home-hero-card') || hero.querySelector('.home-hero-logo-master')) return;
    const root = getRootPrefix();
    const wallpaper = hero.querySelector('.hero-bg-art');
    if (wallpaper) {
      wallpaper.classList.add('home-hero-wallpaper');
      wallpaper.style.backgroundImage = `url("${root}assets/background_homepage_wotan_race.v20261209sharedhero.png")`;
    }
    // Replace the page-specific single mark with the same independently
    // positioned Home logo layers while keeping its tag and title intact.
    hero.querySelectorAll('.hero-inner .hero-logo-wrap').forEach(logo => logo.remove());
    hero.querySelectorAll('.home-hero-flags').forEach(flags => flags.remove());
    hero.insertAdjacentHTML('beforeend', `
      <div class="home-hero-hummers shared-home-hero-hummers" aria-hidden="true">
        <img class="home-hero-hummer home-hero-hummer-left" src="${root}assets/wotan_hummer.png" alt="">
        <img class="home-hero-hummer home-hero-hummer-right" src="${root}assets/wotan_hummer.png" alt="">
      </div>
      <div class="home-hero-smoke shared-home-hero-smoke" aria-hidden="true">
        <img class="home-smoke-emitter home-smoke-emitter-left" src="${root}assets/smoke_wotan_race.v20261209sharedhero.png" fetchpriority="high" decoding="async" alt="">
        <img class="home-smoke-emitter home-smoke-emitter-right" src="${root}assets/smoke_wotan_race.v20261209sharedhero.png" fetchpriority="high" decoding="async" alt="">
      </div>
      <div class="home-card-particles shared-home-card-particles" aria-hidden="true">
        <span class="home-falling-card" style="--card-left:12%;--fall-delay:-2s;--fall-time:10s;--spin-time:3.6s;--card-drift:22px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png" alt=""></span></span>
        <span class="home-falling-card" style="--card-left:37%;--fall-delay:-6s;--fall-time:11s;--spin-time:4s;--card-drift:-18px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png" alt=""></span></span>
        <span class="home-falling-card" style="--card-left:68%;--fall-delay:-4s;--fall-time:10.5s;--spin-time:3.8s;--card-drift:18px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png" alt=""></span></span>
        <span class="home-falling-card" style="--card-left:89%;--fall-delay:-8s;--fall-time:12s;--spin-time:4.2s;--card-drift:-20px"><span class="home-card-spin"><img class="home-card-face" src="${root}assets/wotan_card_front.png" alt=""><img class="home-card-back" src="${root}assets/wotan_card_back.png" alt=""></span></span>
      </div>
      <div class="home-hero-flags shared-home-hero-flags" aria-hidden="true">
        <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png" alt="">
        <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png" alt="">
      </div>
      <div class="home-hero-wheel-neon home-hero-wheel-neon-left shared-home-hero-wheel-neon" aria-hidden="true"></div>
      <div class="home-hero-wheel-neon home-hero-wheel-neon-right shared-home-hero-wheel-neon" aria-hidden="true"></div>
      <div class="hero-logo-wrap home-hero-logo-master shared-home-hero-logo">
        <div class="home-hero-logo-stack" role="img" aria-label="Wotan Race logo">
          <img class="home-hero-logo-layer home-hero-logo-serpent" data-logo-part="serpent" src="${root}assets/serpent_wotan_race.v20261209cachefix.webp" fetchpriority="high" decoding="async" alt="">
          <div class="home-hero-logo-layer home-hero-logo-cards" data-logo-part="cards"><img class="home-hero-logo-cards-image" src="${root}assets/wotan_race_cards.webp" alt=""></div>
          <img class="home-hero-logo-layer home-hero-logo-skull" data-logo-part="skull" src="${root}assets/skull_wotan_race.webp" alt="">
          <img class="home-hero-logo-layer home-hero-logo-wordmark" data-logo-part="wordmark" src="${root}assets/logo_wotan_png.webp" alt="">
        </div>
      </div>`);
    hero.classList.add('home-hero-card','shared-home-hero-page');
    const pageKey = getPageHeaderKey();
    const rig = window.WotanParallaxRigConfig || {};
    const pageConfig = rig.pageHeroes && rig.pageHeroes[pageKey];
    const homeConfig = window.WotanHomeHeroConfig || DEFAULT_HOME_HERO_CONFIG;
    applyHomeHeroEffects(hero,pageKey === 'home' ? homeConfig : mergeHomeHeroConfig(homeConfig,pageConfig || {}));
    initHomeHeroParallax(hero);
    hero.querySelectorAll('.home-hero-flag').forEach(flag => {
      if (!flag.complete) flag.addEventListener('load',() => applyHomeHeroEffects(hero,hero.__homeHeroConfig || window.WotanHomeHeroConfig),{ once:true });
    });
  }

  function initHomeHeroParallax(hero) {
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (hero.__homeHeroParallaxBound) return;
    hero.__homeHeroParallaxBound = true;
    const wallpaper = hero.querySelector('.home-hero-wallpaper') || hero.querySelector('.hero-bg-art');
    const logoLayer = hero.querySelector('.home-hero-logo-master') || hero.querySelector('.hero-logo-wrap');
    const layers = [
      [wallpaper, 3, 2, 'wallpaper'],
      ['.home-hero-hummer-left', 2, -2],
      ['.home-hero-hummer-right', 2, -2],
      ['.home-hero-smoke', -10, -4],
      ['.home-hero-wheel-neon-left', 1, 1, 'hummers'],
      ['.home-hero-wheel-neon-right', 1, 1, 'hummers'],
      ['.home-hero-flags', 1, 1, 'logo'],
      [logoLayer, 2, -2, 'logo']
    ].map(([selectorOrElement, xScale, yScale, explicitGroup]) => ({ element: typeof selectorOrElement === 'string' ? hero.querySelector(selectorOrElement) : selectorOrElement, xScale, yScale, group: explicitGroup || (typeof selectorOrElement === 'string' && selectorOrElement.includes('hummer') ? 'hummers' : typeof selectorOrElement === 'string' && selectorOrElement.includes('smoke') ? 'smoke' : 'logo') })).filter(layer => layer.element);
    const clamp = value => Math.max(-1, Math.min(1, value));
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    let motionMode = 'mouse';
    const paint = () => {
      frameId = 0;
      const settings = Object.assign({ mouseX:100, mouseY:100, gyroX:100, gyroY:100, scroll:100, smoothing:9, wallpaper:100, hummers:100, smoke:100, logo:100 }, window.WotanHomeHeroConfig && window.WotanHomeHeroConfig.parallax || {});
      const smoothing = Math.max(0.02, Math.min(0.3, (Number(settings.smoothing) || 9) / 100));
      const gainX = motionMode === 'gyro' ? (Number(settings.gyroX) || 0) / 100 : motionMode === 'scroll' ? 0 : (Number(settings.mouseX) || 0) / 100;
      const gainY = motionMode === 'gyro' ? (Number(settings.gyroY) || 0) / 100 : motionMode === 'scroll' ? (Number(settings.scroll) || 0) / 100 : (Number(settings.mouseY) || 0) / 100;
      currentX += (targetX - currentX) * smoothing;
      currentY += (targetY - currentY) * smoothing;
      layers.forEach(({ element, xScale, yScale, group }) => {
        const layerGain = (Number(settings[group]) || 0) / 100;
        element.style.setProperty('--parallax-x', `${(currentX * xScale * gainX * layerGain).toFixed(2)}px`);
        element.style.setProperty('--parallax-y', `${(currentY * yScale * gainY * layerGain).toFixed(2)}px`);
      });
      const logoGain = (Number(settings.logo) || 0) / 100;
      const logoMotionX = currentX * gainX * logoGain;
      const logoMotionY = currentY * gainY * logoGain;
      const skull = hero.querySelector('.home-hero-logo-skull');
      const wordmark = hero.querySelector('.home-hero-logo-wordmark');
      if (skull) {
        skull.style.setProperty('--home-logo-skull-parallax-x', `${(-logoMotionX * 3).toFixed(2)}px`);
        skull.style.setProperty('--home-logo-skull-parallax-y', `${(logoMotionY * 2.2).toFixed(2)}px`);
        skull.style.setProperty('--home-logo-skull-rotate-x', `${(logoMotionY * -4).toFixed(2)}deg`);
        skull.style.setProperty('--home-logo-skull-rotate-y', `${(logoMotionX * 5).toFixed(2)}deg`);
      }
      if (wordmark) {
        wordmark.style.setProperty('--home-logo-wordmark-parallax-x', `${(logoMotionX * 4).toFixed(2)}px`);
        wordmark.style.setProperty('--home-logo-wordmark-parallax-y', `${(logoMotionY * -2.8).toFixed(2)}px`);
        wordmark.style.setProperty('--home-logo-wordmark-rotate-x', `${(logoMotionY * 3).toFixed(2)}deg`);
        wordmark.style.setProperty('--home-logo-wordmark-rotate-y', `${(logoMotionX * -4).toFixed(2)}deg`);
      }
      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) frameId = requestAnimationFrame(paint);
    };
    const moveTo = (x, y, mode) => {
      if (mode) motionMode = mode;
      targetX = clamp(x);
      targetY = clamp(y);
      if (!frameId) frameId = requestAnimationFrame(paint);
    };
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (pointerQuery.matches) {
      let pointerX = 0;
      let pointerY = 0;
      let scrollY = 0;
      const updateDesktopMotion = () => moveTo(pointerX, clamp(pointerY + scrollY), 'mouse');
      const updateDesktopScroll = () => {
        const bounds = hero.getBoundingClientRect();
        const distance = window.innerHeight * 0.55 || 1;
        scrollY = clamp((window.innerHeight * 0.35 - bounds.top) / distance) * 0.14;
        updateDesktopMotion();
      };
      hero.addEventListener('pointermove', event => {
        const bounds = hero.getBoundingClientRect();
        pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
        updateDesktopMotion();
      });
      hero.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; updateDesktopMotion(); });
      window.addEventListener('scroll', updateDesktopScroll, { passive: true });
      updateDesktopScroll();
      return;
    }

    let orientationDetected = false;
    let permissionRequested = false;
    let fallbackTimer = 0;
    const onOrientation = event => {
      if (!Number.isFinite(event.gamma) || !Number.isFinite(event.beta)) return;
      orientationDetected = true;
      window.clearTimeout(fallbackTimer);
      moveTo(event.gamma / 45, (event.beta - 35) / 65, 'gyro');
    };
    const useScrollFallback = () => {
      if (orientationDetected) return;
      const bounds = hero.getBoundingClientRect();
      const distance = window.innerHeight * 0.55 || 1;
      moveTo(0, clamp((window.innerHeight * 0.35 - bounds.top) / distance), 'scroll');
    };
    const startOrientation = async () => {
      if (permissionRequested) return;
      permissionRequested = true;
      if (typeof DeviceOrientationEvent === 'undefined') return;
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          if (await DeviceOrientationEvent.requestPermission() !== 'granted') return;
        } catch (_) { return; }
      }
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
      fallbackTimer = window.setTimeout(useScrollFallback, 1400);
    };
    hero.addEventListener('touchstart', startOrientation, { passive: true, once: true });
    window.addEventListener('scroll', useScrollFallback, { passive: true });
    useScrollFallback();
  }
  window.WotanInitHomeHeroParallax = initHomeHeroParallax;

  function openMediaEditionModal(item, opts, root, onStatsUpdate) {
    const existing = document.getElementById('wotanEditionModal');
    if (existing) existing.remove();
    const editionLabel = opts.kindLabel + ' ' + item.edition;
    const embedUrl = buildYouTubeEmbedUrl(item.youtubeUrl || '');
    const mediaHtml = embedUrl
      ? `
        <div class="dvd-video-wrap">
          <iframe class="dvd-embed-iframe" src="${escapeHtml(embedUrl)}" title="${escapeHtml(item.title || editionLabel)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
        </div>
        ${item.youtubeUrl ? `<div class="dvd-video-foot"><a class="nav-pill" href="${escapeHtml(item.youtubeUrl)}" target="_blank" rel="noopener noreferrer">OPEN ON YOUTUBE &gt;&gt;&gt;</a></div>` : ''}
      `
      : `<img src="${root}${item.cover}" alt="${escapeHtml(item.alt || editionLabel)}">`;
    const html = `
      <div id="wotanEditionModal" class="wotan-modal-backdrop open" role="dialog" aria-modal="true" aria-labelledby="editionModalTitle">
        <div class="wotan-modal wotan-edition-modal ${embedUrl ? 'has-video' : ''}">
          <div class="wotan-modal-head">
            <span id="editionModalTitle">// ${escapeHtml(item.title || editionLabel)} — ${escapeHtml(item.status || 'WATCH NOW')}</span>
            <button type="button" id="editionModalClose" class="wotan-modal-close" aria-label="Close">CLOSE ✕</button>
          </div>
          <div class="edition-modal-scroll">
            <div class="edition-modal-grid ${embedUrl ? 'has-video' : ''}">
              <div class="edition-modal-cover ${embedUrl ? 'is-video' : ''}">
                ${mediaHtml}
              </div>
              <div class="edition-modal-side">
                ${renderCommunitySection(editionLabel + ' // LIKES & COMMENTS')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    const backdrop = document.getElementById('wotanEditionModal');
    const closeBtn = document.getElementById('editionModalClose');
    function closeEdition() {
      backdrop.remove();
      try {
        const u = new URL(window.location.href);
        if (u.searchParams.has('edition')) {
          u.searchParams.delete('edition');
          window.history.replaceState(null, '', u.pathname + u.search + u.hash);
        }
      } catch (e) {}
    }
    closeBtn.addEventListener('click', closeEdition);
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closeEdition();
    });

    try {
      const u = new URL(window.location.href);
      u.searchParams.set('edition', item.id);
      window.history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}

    mountCommunityWidget(item.id, stats => {
      if (typeof onStatsUpdate === 'function') onStatsUpdate(item.id, stats);
    });
  }

  function renderMediaShowcasePage(appEl, opts) {
    const root = getRootPrefix();
    const renderMediaCards = items => (items || []).map(item => {
      const locked = Boolean(opts.lockAll) || /coming soon/i.test(String(item.status || ''));
      const statusLabel = opts.lockAll ? 'COMING SOON' : String(item.comingSoonText || item.status || 'COMING SOON');
      const cardRole = locked ? 'aria-disabled="true"' : 'tabindex="0" role="button"';
      const cardLabel = locked ? (opts.kindLabel + ' ' + item.edition + ' — Coming soon') : ('Open ' + opts.kindLabel + ' ' + item.edition);
      const coverSrc = /^(?:https?:|data:)/i.test(String(item.cover || '')) ? item.cover : (root + String(item.cover || ''));
      return `
      <article class="media-card media-card-coming ${locked ? 'media-card-locked' : ''}" ${cardRole} data-edition-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(cardLabel)}">
        <div class="media-cover-wrap">
          <img src="${escapeHtml(coverSrc)}" data-cover-media-key="${escapeHtml(item.coverMediaKey || '')}" alt="${escapeHtml(item.alt || (opts.kindLabel + ' ' + item.edition))}">
          <div class="media-coming-overlay" aria-hidden="true">
            <span class="media-coming-stamp">${escapeHtml(statusLabel)}</span>
            <span class="media-coming-code">${escapeHtml(opts.kindLabel)} // ${escapeHtml(item.edition)}</span>
          </div>
        </div>
        <div class="media-editorial-bar">
          <div class="media-editorial-left">
            <span class="media-editorial-kicker">${escapeHtml(opts.kindLabel)}</span>
            <span class="media-editorial-num">${escapeHtml(item.edition)}</span>
          </div>
          <span class="media-coming-pill">${escapeHtml(statusLabel)}</span>
        </div>
        <div class="media-edition-footer">
          <span class="media-edition-stats" data-stats-for="${escapeHtml(item.id)}">♥ 0 • 0 COMMENTS</span>
          <span class="media-edition-open">${escapeHtml(item.ctaText || (locked ? 'COMING SOON' : 'OPEN EDITION >>>'))}</span>
        </div>
      </article>
    `; }).join('');
    const cards = renderMediaCards(opts.items || []);

    appEl.innerHTML = `
      <div class="page-shell compact-viewport">
        ${renderNav(opts.navKey, root)}
        <header class="hero-card portal-page-hero">
          <div class="hero-bg-art" style="background-image:url('${root}${opts.headerArt}')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap">
              <img src="${root}${opts.logo}" alt="${escapeHtml(opts.logoAlt)}">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(opts.badge)}</span></div>
              <p class="hero-sub portal-page-tagline">${escapeHtml(opts.kicker || '')}</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="upcoming-events-heading"><span>${opts.headingHtml}</span></div>
        <div class="media-carousel">
          <button type="button" class="media-carousel-arrow" data-media-scroll="prev" aria-label="Previous editions">‹</button>
          <section class="media-grid media-carousel-track" aria-label="${escapeHtml(opts.kindLabel)} editions">${cards}</section>
          <button type="button" class="media-carousel-arrow" data-media-scroll="next" aria-label="Next editions">›</button>
        </div>
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    const mediaTrack = appEl.querySelector('.media-carousel-track');
    appEl.querySelectorAll('[data-media-scroll]').forEach(btn => btn.addEventListener('click', () => {
      if (!mediaTrack) return;
      const card = mediaTrack.querySelector('.media-card');
      const step = card ? card.getBoundingClientRect().width + 16 : mediaTrack.clientWidth * 0.8;
      mediaTrack.scrollBy({ left: (btn.dataset.mediaScroll === 'next' ? 1 : -1) * step, behavior: 'smooth' });
    }));

    function applyCardStats(editionId, stats) {
      const el = document.querySelector('[data-stats-for="' + editionId + '"]');
      if (!el || !stats) return;
      const likes = Number(stats.likes || 0);
      const comms = Number(stats.comments || 0);
      el.textContent = '♥ ' + likes + ' • ' + comms + (comms === 1 ? ' COMMENT' : ' COMMENTS');
    }

    const itemsById = {};
    (opts.items || []).forEach(it => { itemsById[it.id] = { ...it, ...(opts.lockAll ? { status: 'COMING SOON' } : {}) }; });

    function bindMediaCardClicks() {
      document.querySelectorAll('.media-card[data-edition-id]').forEach(cardEl => {
        if (opts.lockAll) return;
        const openFn = () => {
          const item = itemsById[cardEl.dataset.editionId];
          if (!opts.lockAll && item && !/coming soon/i.test(String(item.status || ''))) openMediaEditionModal(item, opts, root, applyCardStats);
        };
        cardEl.addEventListener('click', openFn);
        cardEl.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFn();
          }
        });
      });
    }
    bindMediaCardClicks();

    const apiUrl = getApiUrl();
    if (opts.navKey === 'dvds' && apiUrl) {
      fetch(apiUrl + '?action=dvdsConfig&_=' + Date.now(), { cache:'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data && data.ok && Array.isArray(data.dvds)) {
            const remoteItems = data.dvds.map(remote => {
              if (!remote || !remote.id) return;
              const existingItem = itemsById[remote.id] || {};
              const merged = { ...existingItem, ...remote, ...(opts.lockAll ? { status:'COMING SOON' } : {}) };
              const remoteCover = String(remote.cover || '').trim();
              const remoteCoverMediaKey = String(remote.coverMediaKey || '').trim();
              if (remoteCover || remoteCoverMediaKey) {
                merged.cover = remoteCover || String(existingItem.cover || '').trim();
                merged.coverMediaKey = remoteCoverMediaKey;
              } else {
                merged.cover = String(existingItem.cover || '').trim();
                merged.coverMediaKey = String(existingItem.coverMediaKey || '').trim();
              }
              itemsById[remote.id] = merged;
              return merged;
            });
            const validRemoteItems = remoteItems.filter(Boolean);
            if (opts.navKey === 'dvds') {
              const track = appEl.querySelector('.media-carousel-track');
              if (track) {
                track.innerHTML = renderMediaCards(validRemoteItems);
                bindMediaCardClicks();
              }
              const currentTargets = validRemoteItems.map(item => item.id).filter(Boolean);
              if (currentTargets.length) fetch(apiUrl + '?action=communityStats&targets=' + encodeURIComponent(currentTargets.join(',')), { cache:'no-store' })
                .then(response => response.json())
                .then(statsData => { if (statsData && statsData.ok && statsData.stats) Object.keys(statsData.stats).forEach(id => applyCardStats(id, statsData.stats[id])); })
                .catch(() => {});
            }
            const mediaKeys = data.dvds.map(item => item && item.coverMediaKey).filter(Boolean);
            if (mediaKeys.length) fetch(apiUrl + '?action=magazineMedia&keys=' + encodeURIComponent(mediaKeys.join(',')) + '&_=' + Date.now(), { cache:'no-store' }).then(response => response.json()).then(mediaData => {
              if (!mediaData || !mediaData.ok || !mediaData.media) return;
              Object.entries(mediaData.media).forEach(([key, dataUrl]) => {
                if (typeof dataUrl !== 'string' || !/^data:image\//i.test(dataUrl)) return;
                document.querySelectorAll('.media-cover-wrap img[data-cover-media-key="' + key + '"]').forEach(image => { image.src = dataUrl; });
              });
            }).catch(() => {});
          }
        })
        .catch(() => {});
    }

    const targetList = (opts.items || []).map(i => i.id).filter(Boolean);
    if (apiUrl && targetList.length) {
      fetch(apiUrl + '?action=communityStats&targets=' + encodeURIComponent(targetList.join(',')))
        .then(r => r.json())
        .then(data => {
          if (data && data.ok && data.stats) {
            Object.keys(data.stats).forEach(k => applyCardStats(k, data.stats[k]));
          }
        })
        .catch(() => {});
    }

    try {
      const initialId = new URLSearchParams(window.location.search).get('edition');
      if (!opts.lockAll && initialId && itemsById[initialId] && !/coming soon/i.test(String(itemsById[initialId].status || ''))) {
        openMediaEditionModal(itemsById[initialId], opts, root, applyCardStats);
      }
    } catch (e) {}
  }

function renderMediaComingSoonPage(appEl, opts) {
    const root = getRootPrefix();
    appEl.innerHTML = `
      <div class="page-shell compact-viewport">
        ${renderNav(opts.navKey, root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${opts.headerArt}')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap">
              <img src="${root}${opts.logo}" alt="${escapeHtml(opts.logoAlt)}">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(opts.badge)}</span></div>
              <h1 class="hero-title">${opts.titleHtml}</h1>
              <div class="hero-kicker">${escapeHtml(opts.kicker)}</div>
              <p class="hero-sub">${escapeHtml(opts.subtitle)}</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="hud-card" aria-label="${escapeHtml(opts.sectionTitle)}">
          <div class="hud-card-header">${escapeHtml(opts.sectionTitle)} <span class="hud-header-accent">//</span> COMING SOON</div>
          <div class="hud-card-body" style="min-height:220px;display:flex;align-items:center;justify-content:center;text-align:center;">
            <h2 class="hero-title"><span class="accent">COMING SOON</span></h2>
          </div>
        </section>
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();
  }

      function renderDvdsPage(appEl) {
    renderMediaShowcasePage(appEl, {
      navKey: 'dvds',
      kindLabel: 'DVD',
      kindLabelPlural: 'DVDs',
      items: cfg.DVDS || [],
      headerArt: 'assets/header_bayview.jpg',
      logo: 'assets/logo_bayview.jpg',
      logoAlt: 'Wotan Race DVDs',
      badge: 'CHAMPIONSHIP COLLECTION // @wotan_race',
      titleHtml: 'DVD <span class="accent">COVERS</span>',
      headingHtml: 'DVD <span class="accent">COVERS</span>',
      kicker: 'BAYVIEW STREET RECORDS',
      subtitle: ''
    });
  }

  async function fetchDvdsConfig() {
    const apiUrl = getApiUrl();
    const fallback = (cfg.DVDS || []);
    if (!apiUrl) return { ok: true, dvds: fallback };
    try {
      const res = await fetch(apiUrl + '?action=dvdsConfig');
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.dvds) && data.dvds.length) return data;
    } catch (e) {}
    return { ok: true, dvds: fallback };
  }

  function renderMagazinesPage(appEl) {
    renderMediaShowcasePage(appEl, {
      navKey: 'magazines',
      kindLabel: 'MAGAZINE',
      kindLabelPlural: 'Magazines',
      items: cfg.MAGAZINES || [],
      headerArt: 'assets/header_mw.jpg',
      logo: 'assets/logo_mw.jpg',
      logoAlt: 'Wotan Race Magazines',
      badge: 'PRINT // STREET ZINE // WOTANRACE.ORG',
      titleHtml: 'STREET <span class="accent">MAGAZINES</span>',
      headingHtml: 'STREET <span class="accent">MAGAZINES</span>',
      kicker: 'The Infamous Book of the Streets',
      subtitle: ''
    });
  }

  function renderBvtvPage(appEl) {
    mountVaultPage('renderBvtvPage', appEl);
  }

  function renderSocialsPage(appEl) {
    const root = getRootPrefix();
    const cards = (cfg.SOCIALS || []).map(s => {
      const iconKey = s.key === 'discord' ? 'discordSocial' : s.key;
      const bodyHtml = `
          <div class="social-card-head">
            <div class="social-icon-box">${ICONS[iconKey] || ''}</div>
            <div>
              <h2 class="social-platform">${escapeHtml(s.name)}</h2>
              <div class="social-handle">${escapeHtml(s.handle)}</div>
            </div>
          </div>
          <p class="social-desc">${escapeHtml(s.desc)}</p>
          <div class="social-actions">
            ${s.url
              ? `<span class="portal-card-btn">${escapeHtml(s.cta)}</span>`
              : `<span class="portal-card-btn" style="background:var(--bg-panel);border-color:var(--border-subtle);color:var(--silver);">HANDLE: ${escapeHtml(s.handle)}</span>`}
          </div>
      `;
      if (s.url) {
        return `<a class="social-card social-card-link ${s.key === 'discord' ? 'discord-wide' : ''}" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${bodyHtml}</a>`;
      }
      return `<article class="social-card ${s.key === 'discord' ? 'discord-wide' : ''}">${bodyHtml}</article>`;
    }).join('');

    appEl.innerHTML = `
      <div class="page-shell compact-viewport">
        ${renderNav('socials', root)}
        <header class="hero-card socials-hero-card portal-page-hero">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="Wotan Race Socials">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>OFFICIAL LINKS // @wotan_race</span></div>
              <p class="hero-sub portal-page-tagline">Clandestine Social Links</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="upcoming-events-heading"><span>WOTAN RACE</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>SOCIALS</span></div>
        <section class="socials-grid portal-page-content">${cards}</section>
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();
  }

  function renderSuggestionsPage(appEl) {
    const root = getRootPrefix();
    const signedIn = Boolean(vaultState.user && vaultState.sessionToken && !vaultState.user.needsNickname);
    appEl.innerHTML = `
      <div class="page-shell compact-viewport">
        ${renderNav('suggestions', root)}
        <header class="hero-card portal-page-hero">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap"><img src="${root}assets/logo_league2027.jpg" alt="Wotan Race"></div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>COMMUNITY FEEDBACK // WOTAN RACE</span></div>
              <div class="portal-page-tagline portal-page-tagline-stack"><span>YOUR IDEA CAN SHAPE THE NEXT EDITION</span><span>Send your suggestion to the Wotan Race team.</span></div>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="upcoming-events-heading"><span>RACE</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>SUGGESTIONS</span></div>
        <section class="hud-card suggestion-card portal-page-content">
          <div class="hud-card-header"><span class="hud-header-accent">COMMUNITY //</span> SUGGESTION BOX</div>
          <div class="hud-card-body">
            ${signedIn ? `
              <div class="suggestion-signed-as">SIGNED IN AS <strong>${escapeHtml(getDisplayNick(vaultState.user))}</strong></div>
              <form id="suggestionForm" class="suggestion-form">
                <label class="admin-label" for="suggestionText">YOUR SUGGESTION</label>
                <textarea id="suggestionText" class="admin-input suggestion-textarea" maxlength="1200" minlength="5" placeholder="Share your idea for Wotan Race..." required></textarea>
                <div class="suggestion-form-foot"><span id="suggestionStatus" role="status" aria-live="polite"></span><button id="suggestionSubmit" type="submit" class="submit-btn">SEND SUGGESTION &gt;&gt;&gt;</button></div>
              </form>` : `
              <p class="suggestion-login-copy">Sign in to send a suggestion. Your account nickname will be saved with it.</p>
              <button id="suggestionLogin" type="button" class="submit-btn">SIGN IN TO CONTINUE &gt;&gt;&gt;</button>`}
          </div>
        </section>
        ${renderFooter(root)}
      </div>`;
    renderHeaderAuthSlot();
    const login = document.getElementById('suggestionLogin');
    if (login) login.addEventListener('click', () => openAuthModal(null, 'Sign in to send your Wotan Race suggestion.'));
    const form = document.getElementById('suggestionForm');
    if (form) form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const field = document.getElementById('suggestionText');
      const status = document.getElementById('suggestionStatus');
      const btn = document.getElementById('suggestionSubmit');
      const suggestion = String(field.value || '').trim();
      if (suggestion.length < 5) { status.textContent = 'Please enter at least 5 characters.'; return; }
      btn.disabled = true;
      status.textContent = 'Sending...';
      try {
        const res = await apiPostAction({ action: 'submitSuggestion', sessionToken: vaultState.sessionToken, suggestion: suggestion });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Could not send suggestion.');
        form.reset();
        status.textContent = 'Suggestion sent. Thank you!';
      } catch (err) { status.textContent = err.message || 'Network error. Try again.'; }
      finally { btn.disabled = false; }
    });
  }


  const COUNTRY_CODE_MAP = (() => {
    const map = Object.create(null);
    (cfg.COUNTRIES || []).forEach(c => {
      if (c && c.name && c.code) {
        map[c.name.toLowerCase()] = c.code;
      }
    });
    const aliases = {
      'usa': 'us',
      'u.s.a.': 'us',
      'u.s.': 'us',
      'united states of america': 'us',
      'uk': 'gb',
      'u.k.': 'gb',
      'great britain': 'gb',
      'england': 'gb-eng',
      'scotland': 'gb-sct',
      'wales': 'gb-wls',
      'brasil': 'br',
      'türkiye': 'tr',
      'turkiye': 'tr',
      'czech republic': 'cz',
      'holland': 'nl',
      'korea': 'kr',
      'republic of korea': 'kr',
      'russian federation': 'ru'
    };
    Object.keys(aliases).forEach(k => { map[k] = aliases[k]; });
    return map;
  })();

  function resolveCountryCode(name) {
    const raw = String(name || '').trim();
    const key = raw.toLowerCase();
    const regionalIndicators = Array.from(raw).slice(0, 2);
    if (regionalIndicators.length === 2) {
      const points = regionalIndicators.map(char => char.codePointAt(0));
      if (points.every(point => point >= 0x1f1e6 && point <= 0x1f1ff)) {
        return points.map(point => String.fromCharCode(point - 127397)).join('').toLowerCase();
      }
    }
    const prefixedCode = key.match(/^([a-z]{2})\b/);
    if (prefixedCode) return prefixedCode[1] === 'uk' ? 'gb' : prefixedCode[1];
    const withoutFlag = key.replace(/^[^a-z]+/, '').trim();
    return COUNTRY_CODE_MAP[key] || COUNTRY_CODE_MAP[withoutFlag] || '';
  }

  function renderFlagDot(countryName) {
    const label = String(countryName || '').trim() || 'Unknown';
    const code = resolveCountryCode(label);
    if (!code) {
      return `<span class="flag-dot-wrap" title="${escapeHtml(label)}"><span class="flag-dot-fallback">--</span></span>`;
    }
    const shortCode = code.slice(0, 2).toUpperCase();
    return `<span class="flag-dot-wrap" title="${escapeHtml(label)}"><img class="flag-dot-img" src="https://flagcdn.com/w40/${escapeHtml(code)}.png" alt="${escapeHtml(label)} flag" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';"><span class="flag-dot-fallback" style="display:none;">${escapeHtml(shortCode)}</span></span>`;
  }

  function setupCustomDropdown(container, options, onSelect) {
    const trigger = container.querySelector('.dropdown-trigger');
    const triggerText = container.querySelector('.dropdown-trigger-text');
    const searchInput = container.querySelector('.dropdown-search');
    const listEl = container.querySelector('.dropdown-list');
    let selectedVal = '';

    const normalized = options.map(opt => (
      typeof opt === 'string'
        ? { value: opt, label: opt, flagHtml: '' }
        : { value: opt.value, label: opt.label, flagHtml: opt.flagHtml || '' }
    ));

    function renderOptions(filterText) {
      const q = String(filterText || '').trim().toLowerCase();
      const filtered = q ? normalized.filter(o => o.label.toLowerCase().includes(q)) : normalized;
      if (!filtered.length) {
        listEl.innerHTML = '<div class="dropdown-empty">No matching option</div>';
        return;
      }
      listEl.innerHTML = filtered.map(opt => {
        const inner = opt.flagHtml
          ? `<span class="dropdown-option-country">${opt.flagHtml}<span>${escapeHtml(opt.label)}</span></span>`
          : escapeHtml(opt.label);
        return `<button type="button" class="dropdown-option ${opt.value === selectedVal ? 'selected' : ''}" data-value="${escapeHtml(opt.value)}">${inner}</button>`;
      }).join('');
    }

    function openMenu() {
      document.querySelectorAll('.custom-dropdown.open').forEach(el => {
        if (el !== container) el.classList.remove('open');
      });
      container.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      if (searchInput) {
        searchInput.value = '';
        renderOptions('');
        setTimeout(() => searchInput.focus(), 10);
      } else {
        renderOptions('');
      }
    }

    function closeMenu() {
      container.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    }

    trigger.addEventListener('click', () => {
      if (container.classList.contains('open')) closeMenu();
      else openMenu();
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => renderOptions(searchInput.value));
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          closeMenu();
          trigger.focus();
        }
      });
    }

    listEl.addEventListener('click', e => {
      const btn = e.target.closest('.dropdown-option');
      if (!btn) return;
      selectedVal = btn.dataset.value || '';
      const matched = normalized.find(o => o.value === selectedVal);
      if (matched && matched.flagHtml) {
        triggerText.innerHTML = `<span class="dropdown-trigger-country">${matched.flagHtml}<span>${escapeHtml(matched.label)}</span></span>`;
      } else {
        triggerText.textContent = matched ? matched.label : selectedVal;
      }
      triggerText.classList.remove('placeholder');
      onSelect(selectedVal);
      closeMenu();
    });

    renderOptions('');
    return {
      getValue: () => selectedVal,
      reset: placeholder => {
        selectedVal = '';
        triggerText.textContent = placeholder;
        triggerText.classList.add('placeholder');
      }
    };
  }

  function openImageLightbox(src, title, alt) {
    const existing = document.getElementById('wotanLightbox');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'wotanLightbox';
    backdrop.className = 'lightbox-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', title || 'Image Zoom Preview');
    backdrop.innerHTML = `
      <div class="lightbox-dialog">
        <div class="lightbox-top">
          <span class="lightbox-title">${escapeHtml(title || '')}</span>
          <button type="button" class="lightbox-close" aria-label="Close preview">CLOSE ✕</button>
        </div>
        <img class="lightbox-img" src="${escapeHtml(src)}" alt="${escapeHtml(alt || title || 'Preview')}">
      </div>
    `;

    function close() {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.closest('.lightbox-close')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    const closeBtn = backdrop.querySelector('.lightbox-close');
    if (closeBtn) closeBtn.focus();
  }

  function getClientCurrentSeason(ev) {
    if (ev && ev.seasonMode === 'manual') return 1;
    const now = new Date();
    const yr = now.getUTCFullYear();
    const mo = now.getUTCMonth() + 1;
    return Math.max(1, (yr - 2026) * 12 + (mo - 11));
  }

  function openRulesModal(ev, competitionHref) {
    if (!ev) return;
    const existing = document.getElementById('wotanRulesModal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    const isGoatCupRules = /^GOAT CUP(?:\s|$)/i.test(String(ev.name || ''));
    const rulesModalTitle = isGoatCupRules ? 'GOAT CUP - RULES' : `${ev.name || 'COMPETITION'} - RULES`;
    backdrop.id = 'wotanRulesModal';
    backdrop.className = 'wotan-modal-backdrop open';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'rulesModalTitle');
    backdrop.innerHTML = `
      <div class="wotan-modal wotan-rules-modal">
        <div class="wotan-modal-head">
          <span id="rulesModalTitle">${escapeHtml(rulesModalTitle)}</span>
          <button type="button" class="wotan-modal-close" aria-label="Close rules">X</button>
        </div>
        <div class="rules-modal-scroll">
          ${ev.fullRulesHtml || `<p>${escapeHtml(ev.rulesPreview || ev.trackNote || '')}</p>`}
          <div class="card-action-row" style="margin-top:14px;padding-top:12px;">
            <a class="submit-btn card-action-link" href="${escapeHtml(competitionHref)}">BACK TO COMPETITION &gt;&gt;&gt;</a>
          </div>
        </div>
      </div>
    `;

    function close() {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.closest('.wotan-modal-close')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    const closeBtn = backdrop.querySelector('.wotan-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function renderGoatRulesPage(appEl) {
    const root = getRootPrefix();
    const linkBase = window.location.protocol.startsWith('http') ? '/' : root;
    const goatRules = {
      name: 'GOAT CUP',
      fullRulesHtml: `
        <div class="rules-doc">
          <div class="rules-doc-hero">
            <h3>GOAT CUP // OFFICIAL RULES</h3>
            <p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p>
            <p class="rules-doc-sub goat-rules-sub">OFFICIAL REGULATIONS • BAYVIEW NFSU2 • ROCKPORT MW<br>NFSU2.XYZ WOTAN - CLANDESTINE HOST</p>
          </div>
          <section class="rules-doc-sec">
            <h4>1. RACE FORMAT</h4>
            <ul class="rules-doc-list">
              <li><strong>Bayview:</strong> each race is 3 laps.</li>
              <li><strong>Rockport:</strong> each race is 2 laps.</li>
            </ul>
          </section>
          <section class="rules-doc-sec">
            <h4>2. UTC BRACKETS &amp; QUALIFICATION</h4>
            <p>One driver is selected from each UTC bracket. A player may be selected in a maximum of one UTC bracket; the same player cannot qualify through multiple UTC brackets.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>3. COMPETITIVE INTEGRITY &amp; CREW DISQUALIFICATION</h4>
            <p>Cheats, hacks, external tools that provide an unfair advantage, and Dyno bug exploits are prohibited.</p>
            <p>If a member holding a GOAT Crew Tag is caught cheating, the entire crew is disqualified from the competition.</p>
            <p>Evidence may be reviewed by the organization. The accused participant must have an opportunity to present a defense before a disciplinary decision is made.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>4. EVENT INDEPENDENCE</h4>
            <p>GOAT CUP Bayview and Rockport are independent events. Their results do not add to the Khandestine League standings.</p>
          </section>
        </div>
      `
    };
    appEl.innerHTML = `<div class="page-shell">${renderNav('goat-cup', root)}<main class="section-wrap"><div class="section-heading"><span>GOAT CUP</span><span class="accent">//</span><span>OFFICIAL RULES</span></div></main>${renderFooter(root)}</div>`;
    openRulesModal(goatRules, `${linkBase}goat_cup/`);
  }

    function openCarColorRequirementModal() {
    const existing = document.getElementById('wotanCarColorModal');
    if (existing) existing.remove();
    const backdrop = document.createElement('div');
    backdrop.id = 'wotanCarColorModal';
    backdrop.className = 'wotan-modal-backdrop open';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'carColorModalTitle');
    backdrop.innerHTML = `
      <div class="wotan-modal car-color-required-modal">
        <div class="wotan-modal-head">
          <span id="carColorModalTitle">CAR COLORS REQUIRED</span>
          <button type="button" class="wotan-modal-close" aria-label="Close"><span aria-hidden="true">×</span></button>
        </div>
        <div class="rules-modal-scroll car-color-required-body">
          <div class="car-color-error-art" role="img" aria-label="Error: car colors are required">
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="39"></circle><path d="M37 37l26 26M63 37L37 63"></path></svg>
          </div>
          <p>You must set a color for each car and race with those colors during the event.</p>
          <button type="button" class="submit-btn wotan-car-color-confirm">SET COLORS</button>
        </div>
      </div>`;
    function close() {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.closest('.wotan-modal-close, .wotan-car-color-confirm')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    const confirmBtn = backdrop.querySelector('.wotan-car-color-confirm');
    if (confirmBtn) confirmBtn.focus();
  }

  function renderCarTintPicker(field, label) {
      const presets = Array.isArray(cfg.CAR_TINT_PRESETS) ? cfg.CAR_TINT_PRESETS : [];
      return `<div class="car-tint-picker" data-tint-picker="${field}">
        <button type="button" class="car-tint-trigger" data-tint-open aria-label="Choose ${label}" title="Choose ${label}">
          <span class="car-tint-dot" aria-hidden="true" style="background-color:#000;color:#ff202f;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;line-height:1">×</span>
        </button>
        <div class="car-tint-menu" role="group" aria-label="${escapeHtml(label)} presets">
          ${presets.map(color => `<button type="button" class="car-tint-swatch" data-tint-value="${escapeHtml(color.hex)}" aria-label="${escapeHtml(color.name)}" title="${escapeHtml(color.name)}" style="--swatch-color:${escapeHtml(color.hex)}"></button>`).join('')}
        </div>
      </div>`;
    }

  function initBayviewMiniTrack(canvas) {
    if (!canvas || canvas.dataset.running === 'true') return;
    canvas.dataset.running = 'true';
    const ctx = canvas.getContext('2d');
    const anchors = [[.245,.520],[.243,.570],[.232,.640],[.242,.715],[.275,.735],[.320,.708],[.365,.718],[.425,.752],[.468,.818],[.535,.812],[.605,.778],[.675,.785],[.718,.735],[.732,.640],[.775,.575],[.778,.460],[.772,.378],[.730,.348],[.662,.320],[.620,.245],[.568,.210],[.495,.245],[.415,.245],[.335,.265],[.270,.335],[.246,.425]];
    const innerBranch = [[.246,.545],[.256,.555],[.272,.575],[.287,.600],[.300,.630],[.308,.660],[.318,.706]];
    const streets=[[[.275,.36],[.345,.41],[.430,.46],[.510,.44],[.595,.40],[.675,.39],[.755,.42]],[[.295,.52],[.385,.53],[.475,.56],[.565,.52],[.655,.54],[.745,.56]],[[.345,.66],[.435,.65],[.520,.67],[.615,.64],[.705,.67]],[[.365,.27],[.378,.39],[.388,.53],[.402,.70]],[[.468,.25],[.478,.39],[.475,.56],[.488,.78]],[[.568,.22],[.560,.37],[.565,.52],[.580,.75]],[[.642,.29],[.635,.43],[.655,.54],[.665,.76]],[[.290,.42],[.360,.45],[.438,.37],[.525,.32],[.618,.35]],[[.505,.45],[.545,.59],[.605,.63],[.692,.60]]];
    const smooth=(points,closed,steps)=>{const out=[],n=points.length,count=closed?n:n-1;for(let i=0;i<count;i++){const p0=closed?points[(i-1+n)%n]:points[Math.max(0,i-1)],p1=points[i],p2=closed?points[(i+1)%n]:points[i+1],p3=closed?points[(i+2)%n]:points[Math.min(n-1,i+2)];for(let j=0;j<steps;j++){const t=j/steps,t2=t*t,t3=t2*t;out.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}if(!closed)out.push(points[n-1]);return out;};
    const loop=smooth(anchors,true,24),branch=smooth(innerBranch,false,16),project=(p,w,h)=>[10+((p[0]-.232)/(.778-.232))*(w-20),9+((p[1]-.210)/(.818-.210))*(h-18)];
    const trace=(pts,w,h,closed)=>{ctx.beginPath();pts.forEach((p,i)=>{const [x,y]=project(p,w,h);if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);});if(closed)ctx.closePath();};
    const racers=['#ff7900','#ff7900','#ff7900','#48ff00'];
    const gridOffsets=[-.022,-.012,0,.028],laneOffsets=[-1.5,1.5,-1.5,1.5];
    let raceStartedAt=null;
    const drawTriangle=(x,y,angle,color)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.shadowColor=color;ctx.shadowBlur=9;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4.5);ctx.lineTo(-5,4.5);ctx.closePath();ctx.fill();ctx.restore();};
    const draw=now=>{const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h){requestAnimationFrame(draw);return;}const dpr=Math.min(window.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle='#09090d';ctx.fillRect(0,0,w,h);
      if(raceStartedAt===null)raceStartedAt=now;
      ctx.strokeStyle='rgba(150,155,175,.045)';ctx.lineWidth=1;for(let x=20;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=20;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(86,91,112,.23)';ctx.lineWidth=1.4;streets.forEach(s=>{trace(smooth(s,false,12),w,h,false);ctx.stroke();});
      trace(loop,w,h,true);ctx.shadowColor='rgba(230,25,56,.72)';ctx.shadowBlur=12;ctx.strokeStyle='rgba(230,25,56,.65)';ctx.lineWidth=8;ctx.stroke();ctx.shadowBlur=0;trace(loop,w,h,true);ctx.strokeStyle='#d5d5df';ctx.lineWidth=5;ctx.stroke();trace(loop,w,h,true);ctx.strokeStyle='#181821';ctx.lineWidth=2.6;ctx.stroke();trace(loop,w,h,true);ctx.setLineDash([3,5]);ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=.7;ctx.stroke();ctx.setLineDash([]);
      // Keep the closed inner branch joined to the main loop and its dotted racing line at the start.
      ctx.save();ctx.globalAlpha=.30;trace(branch,w,h,false);ctx.shadowColor='rgba(230,25,56,.72)';ctx.shadowBlur=8;ctx.strokeStyle='rgba(230,25,56,.68)';ctx.lineWidth=7;ctx.stroke();ctx.shadowBlur=0;trace(branch,w,h,false);ctx.strokeStyle='#b8b8c2';ctx.lineWidth=4.6;ctx.stroke();trace(branch,w,h,false);ctx.strokeStyle='#181821';ctx.lineWidth=2.5;ctx.stroke();trace(branch,w,h,false);ctx.setLineDash([2,3]);ctx.lineDashOffset=-(now*.014);ctx.strokeStyle='rgba(220,220,230,.78)';ctx.lineWidth=1.15;ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.restore();
      const [sx,sy]=project(anchors[0],w,h),cell=4,cols=8;for(let c=0;c<cols;c++)for(let r=0;r<2;r++){ctx.fillStyle=(c+r)%2?'#14141a':'#f3efe6';ctx.fillRect(sx-cols*cell/2+c*cell,sy-cell+r*cell,cell,cell);}
      const lapMs=30000,gridMs=2100,finishMs=4300,cycleMs=gridMs+lapMs+finishMs,cycleElapsed=(now-raceStartedAt)%cycleMs,launched=cycleElapsed>=gridMs,raceElapsed=Math.max(0,cycleElapsed-gridMs);
      for(let i=0;i<racers.length;i++){const duration=lapMs*(i===3?.98:1.01+i*.008);let progress;if(!launched)progress=gridOffsets[i];else progress=gridOffsets[i]+Math.min(1,raceElapsed/duration);progress=((progress%1)+1)%1;const p=progress*loop.length,idx=Math.floor(p)%loop.length,next=loop[(idx+1)%loop.length],[x,y]=project(loop[idx],w,h),[nx,ny]=project(next,w,h),angle=Math.atan2(ny-y,nx-x),lane=laneOffsets[i];drawTriangle(x+Math.sin(angle)*lane,y-Math.cos(angle)*lane,angle,racers[i]);}
      requestAnimationFrame(draw);};requestAnimationFrame(draw);
  }
  function initRockportMiniTrack(canvas) {
    if (!canvas || canvas.dataset.running === 'true') return;
    canvas.dataset.running = 'true';
    const ctx = canvas.getContext('2d');
    const route = [[634,444],[648,431],[666,421],[678,405],[685,384],[693,360],[703,344],[712,326],[713,304],[706,282],[704,260],[718,246],[734,232],[742,214],[740,194],[729,178],[722,166],[734,152],[744,136],[744,118],[735,104],[718,100],[702,104],[684,114],[666,124],[654,132],[634,134],[612,122],[588,118],[564,122],[544,122],[524,110],[506,105],[488,102],[462,104],[440,108],[418,110],[404,124],[398,144],[388,158],[372,165],[358,174],[354,192],[356,212],[362,232],[368,250],[374,268],[372,286],[360,304],[348,322],[338,338],[327,356],[325,374],[334,390],[352,405],[374,423],[402,440],[430,450],[454,460],[476,472],[492,468],[508,470],[526,482],[550,492],[574,488],[598,483],[616,475],[624,458]];
    const campus = [[521,206],[543,212],[558,228],[562,248],[555,268],[539,282],[520,287],[499,282],[485,267],[480,247],[486,227],[501,212]];
    const roads = [
      [[483,258],[505,244],[528,234],[556,224]],[[491,232],[514,222],[539,214]],[[501,212],[517,244],[536,282]],[[531,211],[544,244],[551,269]],[[493,273],[520,266],[549,255]],
      [[506,105],[496,128],[472,144],[442,158],[418,178],[414,198],[422,226],[434,264],[444,304],[448,324]],[[362,228],[390,222],[418,214]],[[474,144],[484,174],[494,198],[502,212]],[[488,182],[526,180],[564,176],[596,184],[618,194]],
      [[654,132],[678,150],[702,166],[722,166]],[[682,146],[698,124],[714,102]],[[672,146],[646,164],[634,182],[654,202],[674,218],[698,228],[718,224],[724,200],[714,178],[702,166]],[[556,228],[582,214],[610,200],[624,198],[632,214],[636,232],[656,232],[678,236],[688,248],[704,260]],
      [[676,238],[682,268],[686,294],[678,324],[672,344],[676,360],[690,372]],[[368,296],[398,282],[422,284],[438,290],[450,296],[458,276],[470,272],[486,268]],[[350,322],[386,332],[418,334],[442,330]],
      [[538,284],[548,310],[562,336],[582,362],[602,386],[618,404]],[[560,338],[542,334],[534,342],[544,350],[562,344]],[[564,340],[578,332],[594,326],[602,334],[596,348],[580,352],[568,346]],
      [[422,334],[434,358],[452,384],[474,404],[502,418],[526,428],[554,428],[584,426],[600,420]],[[454,332],[482,342],[504,354],[522,376],[532,398],[550,404],[576,400],[598,404]],[[434,354],[458,346],[476,354],[498,356],[514,372]],[[444,368],[468,370],[498,382],[516,396],[532,396]],[[452,386],[474,400],[488,386],[468,370]],
      [[588,380],[608,384],[612,402],[596,414]],[[598,378],[616,372],[632,376],[636,394],[626,408],[608,414],[596,422]],[[636,394],[652,412],[662,422]],[[596,422],[616,434],[628,444]],[[422,444],[444,440],[468,448],[484,458],[502,456],[520,466],[536,476],[552,488]]
    ];
    const smooth = (points, closed, steps = 10) => {
      const out = [], n = points.length, count = closed ? n : n - 1;
      for (let i = 0; i < count; i++) {
        const p0 = closed ? points[(i - 1 + n) % n] : points[Math.max(0, i - 1)], p1 = points[i], p2 = closed ? points[(i + 1) % n] : points[i + 1], p3 = closed ? points[(i + 2) % n] : points[Math.min(n - 1, i + 2)];
        for (let j = 0; j < steps; j++) {
          const t = j / steps, t2 = t * t, t3 = t2 * t;
          out.push([0.5 * (2*p1[0] + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3), 0.5 * (2*p1[1] + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);
        }
      }
      if (!closed) out.push(points[n - 1]);
      return out;
    };
    const main = smooth(route, true, 10), inner = smooth(campus, true, 10), streetPaths = roads.map(road => smooth(road, false, 6));
    const racers = ['#ff7900','#ff7900','#ff7900','#48ff00'];
    const gridOffsets = [-.022,-.012,0,.028];
    const trace = (points, project, closed) => { ctx.beginPath(); points.forEach((point,i) => { const [x,y] = project(point); if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }); if (closed) ctx.closePath(); };
    const drawTriangle = (x,y,angle,color) => { ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.shadowColor=color;ctx.shadowBlur=9;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4.5);ctx.lineTo(-5,4.5);ctx.closePath();ctx.fill();ctx.restore(); };
    let startedAt = null;
    const draw = now => {
      const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
      if(!w||!h){requestAnimationFrame(draw);return;}
      const dpr=Math.min(window.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle='#09090d';ctx.fillRect(0,0,w,h);
      const scale=Math.min((w-28)/(744-325),(h-28)/(492-100)),ox=(w-(744-325)*scale)/2,oy=(h-(492-100)*scale)/2;
      const project=p=>[ox+(p[0]-325)*scale,oy+(p[1]-100)*scale];
      if(startedAt===null)startedAt=now;
      ctx.strokeStyle='rgba(150,155,175,.045)';ctx.lineWidth=1;for(let x=18;x<w;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=18;y<h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(174,180,198,.13)';streetPaths.forEach((road,i)=>{trace(road,project,false);ctx.lineWidth=i%4===0?1.2:.75;ctx.stroke();});
      trace(inner,project,true);ctx.strokeStyle='rgba(196,201,216,.18)';ctx.lineWidth=1.15;ctx.stroke();
      trace(main,project,true);ctx.shadowColor='rgba(230,25,56,.72)';ctx.shadowBlur=12;ctx.strokeStyle='rgba(230,25,56,.62)';ctx.lineWidth=8;ctx.stroke();ctx.shadowBlur=0;trace(main,project,true);ctx.strokeStyle='#d5d5df';ctx.lineWidth=5;ctx.stroke();trace(main,project,true);ctx.strokeStyle='#181821';ctx.lineWidth=2.6;ctx.stroke();trace(main,project,true);ctx.setLineDash([3,5]);ctx.lineDashOffset=-(now*.014);ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=.7;ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
      const [sx,sy]=project(route[0]),heading=Math.atan2(route[1][1]-route[0][1],route[1][0]-route[0][0]),cell=4,cols=8;
      ctx.save();ctx.translate(sx,sy);ctx.rotate(heading+Math.PI/2);for(let c=0;c<cols;c++)for(let r=0;r<2;r++){ctx.fillStyle=(c+r)%2?'#14141a':'#f3efe6';ctx.fillRect(-cols*cell/2+c*cell,-cell+r*cell,cell,cell);}ctx.restore();
      const launch=2100,lapMs=30000,cycle=launch+lapMs+4200,elapsed=(now-startedAt)%cycle,launched=elapsed>=launch,raceElapsed=Math.max(0,elapsed-launch);
      for(let i=0;i<racers.length;i++){const duration=lapMs*(i===3?.98:1.01+i*.008);let progress=gridOffsets[i]+(launched?raceElapsed/duration:0);progress=((progress%1)+1)%1;const pos=progress*main.length,index=Math.floor(pos)%main.length,next=main[(index+1)%main.length],[x,y]=project(main[index]),[nx,ny]=project(next);drawTriangle(x,y,Math.atan2(ny-y,nx-x),racers[i]);}
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  function renderEventPage(appEl, eventKey) {
    const ev = cfg.EVENTS[eventKey];
    if (!ev) return renderHome(appEl);
    const root = getRootPrefix();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const goatRoute = eventKey === 'bayview' ? 'register/goat/bayview/' : (eventKey === 'mw' || eventKey === 'rockport' ? 'register/goat/rockport/' : '');
    const competitionHref = linkBase + (goatRoute || ev.route || ('register/race/' + eventKey + '/'));
    const initialSeason = getClientCurrentSeason(ev);
    const rosterLocationTag = eventKey === 'bayview' ? 'BAYVIEW' : (eventKey === 'mw' || eventKey === 'rockport' ? 'ROCKPORT' : '');
    const rosterDateTag = (ev.trackSpecs || []).find(item => item.title === 'DATE')?.sub || '';
    const isGoatCupEvent = eventKey === 'bayview' || eventKey === 'mw' || eventKey === 'rockport';
    const eventHeroArt = isGoatCupEvent ? 'assets/goat_cup_test_bg.png' : ev.headerArt;
    const isLeagueEvent = eventKey === 'league2027' || eventKey === 'khandestine';
    const isCrewLeague = eventKey === 'league2027' || eventKey === 'khandestine';
    const leagueDivision = new URLSearchParams(window.location.search).get('division') === 'peak' ? 'peak' : 'khandestine';
    const activeRulesConfig = leagueDivision === 'peak' ? Object.assign({}, ev, { fullRulesHtml: `
      <div class="rules-doc">
        <div class="rules-doc-hero"><h3>PEAK SQUAD</h3><p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p><p class="rules-doc-sub">KHANDESTINE LEAGUE • SQUAD POINTS</p></div>
        <section class="rules-doc-sec"><h4>CREW PLATOONS</h4><p>Each platoon contains ten registered crew members: five starters and five reserves. When a crew registers more than ten members, an additional platoon is formed, following the same 5 starter / 5 reserve structure.</p></section>
        <section class="rules-doc-sec"><h4>STAGE SCORING</h4><p>Peak Squad runs within the Khandestine stages and uses the same circuits and lap counts. For each stage, the crew’s three highest-scoring driver results are added to its Peak Squad total.</p><p>Driver points follow the Khandestine Formula 1 scale: 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 for positions one through ten. Crew standings accumulate those three results across the season.</p></section>
      </div>` }) : ev;
    const eventHeroImpact = isLeagueEvent ? 'Only one Khan, above all, annual season.' : 'A new GOAT rises every month.';
    const eventTitleHeading = isLeagueEvent
      ? '<span>KHANDESTINE LEAGUE</span>'
      : `<span>GOAT CUP</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>${eventKey === 'bayview' ? 'BAYVIEW' : 'ROCKPORT'}</span>`;
    const lastWinnersSlug = eventKey === 'bayview' ? 'bayview' : (eventKey === 'mw' || eventKey === 'rockport' ? 'rockport' : 'khandestine');
    const resultsButtonHtml = `
      <div class="card-action-row">
        <a class="submit-btn reg-submit-inside card-action-link" href="${linkBase}${isLeagueEvent ? 'standings/' : 'goat/' + lastWinnersSlug + '/'}">${isLeagueEvent ? 'STANDINGS' : 'LAST WINNERS'} &gt;&gt;&gt;</a>
      </div>
    `;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav(eventKey, root)}

        <header class="hero-card event-registration-hero">
          <div class="hero-bg-art" style="background-image:url('${root}${eventHeroArt}')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap">
              <img src="${root}${ev.logo}" alt="${escapeHtml(ev.name)}">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span id="regHeroBadgeText">${escapeHtml(isGoatCupEvent ? `WOTAN_RACE ${rosterLocationTag || 'BAYVIEW'} • SEASON ${initialSeason}` : ev.seasonBadge + ' • SEASON ' + initialSeason)}</span></div>
              <p class="hero-sub event-registration-impact">${escapeHtml(eventHeroImpact)}</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="upcoming-events-heading event-title-heading">${eventTitleHeading}</div>

        <main class="cockpit-grid">
          <section class="hud-card mobile-collapsible-card" aria-label="Circuit and Rules">
            <div class="hud-card-header mobile-collapsible-header"><span><span class="hud-header-accent">01 //</span> CIRCUIT &amp; RULES</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-label="Expand Circuit and Rules"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body">
              <div class="rewards-img-wrap${eventKey === 'bayview' ? ' bayview-track-wrap' : eventKey === 'mw' || eventKey === 'rockport' ? ' rockport-track-wrap' : ''}" id="trackImgTrigger" ${eventKey === 'bayview' || eventKey === 'mw' || eventKey === 'rockport' ? `aria-label="${eventKey === 'bayview' ? 'Bayview' : 'Rockport'} circuit map"` : `role="button" tabindex="0" aria-label="Click to zoom ${escapeHtml(ev.name)} map"`}>
                ${eventKey === 'bayview' ? '<canvas id="bayviewMiniTrack" class="bayview-mini-track" aria-hidden="true"></canvas>' : eventKey === 'mw' || eventKey === 'rockport' ? '<canvas id="rockportMiniTrack" class="rockport-mini-track" aria-hidden="true"></canvas>' : `<img src="${root}${ev.trackArt || ev.headerArt}" alt="${escapeHtml(ev.name + ' Map')}"><div class="rewards-zoom-hint" aria-hidden="true"><span class="rewards-zoom-pill">CLICK TO ZOOM</span></div>`}
              </div>
              <div class="rewards-chips track-specs-chips">
                ${(ev.trackSpecs || []).map(t => `
                  <div class="reward-chip">
                    <div class="reward-chip-title ${t.accent || 'white'}">${escapeHtml(t.title)}</div>
                    <div class="reward-chip-sub">${t.laps ? `<span class="lap-count-highlight">${escapeHtml(String(t.laps))} LAPS</span> &bull; ` : t.highlight ? `<span class="lap-count-highlight">${escapeHtml(t.sub)}</span>` : escapeHtml(t.sub)}${t.laps ? escapeHtml(t.sub) : ''}</div>
                  </div>
                `).join('')}
              </div>
              ${ev.rulesPreview ? `<div class="rules-preview-box"><p class="rules-preview-text">${escapeHtml(ev.rulesPreview)}</p></div>` : ''}
              <div class="card-action-row" style="gap:8px;flex-wrap:wrap;">
                <button type="button" id="openRulesModalBtn" class="submit-btn reg-submit-inside" style="width:auto;flex:1 1 150px;">READ RULES &gt;&gt;&gt;</button>
                
              </div>
            </div>
          </section>

          <section id="regWizardCard" class="hud-card reg-wizard-card mobile-collapsible-card" aria-label="Registration Form">
            <div class="hud-card-header reg-card-header mobile-collapsible-header">
              <span><span class="hud-header-accent">02 //</span> REGISTRATION</span>
              <span id="regStepBadge" class="reg-step-badge">STEP 1 / ${isCrewLeague ? '3' : '2'}</span>
              <button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-label="Expand Registration"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
            </div>
            <div class="hud-card-body reg-card-body">
              <div class="reg-slider-viewport">
                <div id="regSlide1" class="reg-slide reg-slide-1 active">
                  <form id="entryForm" class="reg-entry-form" novalidate>
                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.nickname}<span class="field-num">1</span><span class="field-name">NICKNAME</span></div>
                      <input id="fNickname" class="pill-input" type="text" maxlength="60" placeholder="@nickname" required>
                    </div>

                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.discord}<span class="field-num">2</span><span class="field-name">DISCORD</span></div>
                      <input id="fDiscord" class="pill-input" type="text" maxlength="60" placeholder="@username" required>
                    </div>

                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.nationality}<span class="field-num">3</span><span class="field-name">COUNTRY</span></div>
                      <div id="ddNationality" class="custom-dropdown">
                        <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                          <span class="dropdown-trigger-text placeholder">Select country...</span>
                          <span class="dropdown-arrow"></span>
                        </button>
                        <div class="dropdown-menu" role="listbox">
                          <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search country..."></div>
                          <div class="dropdown-list"></div>
                        </div>
                      </div>
                    </div>

                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.primaryCar}<span class="field-num">4</span><span class="field-name">CAR</span></div>
                      <div class="car-field-control">
                        <div id="ddPrimaryCar" class="custom-dropdown">
                          <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                            <span class="dropdown-trigger-text placeholder">Select car...</span>
                            <span class="dropdown-arrow"></span>
                          </button>
                          <div class="dropdown-menu" role="listbox">
                            <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search car..."></div>
                            <div class="dropdown-list"></div>
                          </div>
                        </div>
                        ${renderCarTintPicker('primaryCar', 'Car color')}
                      </div>
                    </div>

                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.backupCar}<span class="field-num">5</span><span class="field-name">BACKUP</span></div>
                      <div class="car-field-control">
                        <div id="ddBackupCar" class="custom-dropdown">
                          <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                            <span class="dropdown-trigger-text placeholder">Select backup...</span>
                            <span class="dropdown-arrow"></span>
                          </button>
                          <div class="dropdown-menu" role="listbox">
                            <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search car..."></div>
                            <div class="dropdown-list"></div>
                          </div>
                        </div>
                        ${renderCarTintPicker('backupCar', 'Backup color')}
                      </div>
                    </div>

                    <div class="form-row">
                      <div class="field-label-pill">${ICONS.bestUtc}<span class="field-num">6</span><span class="field-name">BEST UTC</span></div>
                      <div id="ddBestUtc" class="custom-dropdown">
                        <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                          <span class="dropdown-trigger-text placeholder">Select UTC...</span>
                          <span class="dropdown-arrow"></span>
                        </button>
                        <div class="dropdown-menu" role="listbox">
                          <div class="dropdown-list"></div>
                        </div>
                      </div>
                    </div>

                    <div id="regSlide1Banner" class="reg-inline-status" role="status" aria-live="polite"></div>

                    <div class="reg-form-actions card-action-row">
                      <button id="submitBtn" class="submit-btn reg-submit-inside" type="submit">${isCrewLeague ? 'CONTINUE' : 'REGISTER'} &gt;&gt;&gt;</button>
                    </div>
                  </form>
                </div>
                <div id="regSlide2" class="reg-slide reg-slide-2 ${isCrewLeague ? 'crew-step-slide' : ''}" aria-live="polite">${isCrewLeague ? `
                  <div class="crew-registration-step">
                    <h3>PEAK SQUAD // CREW LEAGUE</h3>
                    <p class="crew-intro">Season Points Based with Khandestine Runs</p>
                    <p>Do you have a crew?</p>
                    <div class="crew-mode-options" role="group" aria-label="Crew membership choice">
                      <button type="button" class="crew-mode-btn" data-crew-belong="yes">YES</button>
                      <button type="button" class="crew-mode-btn" data-crew-belong="no">NO — REGISTER INDIVIDUALLY</button>
                    </div>
                    <div class="crew-listed-step" hidden>
                      <p>Is your crew already listed?</p>
                      <div class="crew-mode-options" role="group" aria-label="Crew list choice">
                        <button type="button" class="crew-mode-btn" data-crew-listed="yes">YES — SELECT CREW</button>
                        <button type="button" class="crew-mode-btn" data-crew-listed="no">NO — CREATE NEW CREW</button>
                      </div>
                    </div>
                    <div class="crew-existing-fields" hidden>
                      <label for="crewSelect">AVAILABLE CREWS</label>
                      <select id="crewSelect" class="pill-input"><option value="">Loading crews...</option></select>
                    </div>
                    <div class="crew-create-fields" hidden>
                      <label for="crewNameInput">NEW CREW</label>
                      <input id="crewNameInput" class="pill-input" type="text" maxlength="4" pattern="[A-Za-z]{1,4}" placeholder="4 LETTERS">
                    </div>
                    <div class="crew-roster-note">PEAK SQUAD: 5 STARTERS + 5 RESERVES PER PLATOON</div>
                    <div class="crew-preview-separator" aria-hidden="true"></div>
                    <div class="crew-name-preview" id="crewNamePreviewWrap" hidden><strong id="crewNamePreview">[CREW] - NAME</strong></div>
                    <div id="crewStepStatus" class="reg-inline-status" role="status" aria-live="polite"></div>
                    <div class="crew-step-actions">
                      <button type="button" class="nav-pill" data-crew-back>BACK</button>
                      <button type="button" class="submit-btn" data-crew-continue>CONTINUE &gt;&gt;&gt;</button>
                    </div>
                  </div>` : ''}</div>
                ${isCrewLeague ? '<div id="regSlide3" class="reg-slide reg-slide-3" aria-live="polite"></div>' : ''}
              </div>
            </div>
          </section>

          <aside class="hud-card mobile-collapsible-card" aria-label="Winner Rewards">
            <div class="hud-card-header mobile-collapsible-header"><span><span class="hud-header-accent">03 //</span> WINNER REWARDS</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-label="Expand Winner Rewards"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body">
              <div class="rewards-img-wrap" id="rewardsImgTrigger" role="button" tabindex="0" aria-label="Click to zoom ${escapeHtml(ev.name)} rewards">
                <img src="${root}${ev.rewardsArt}" alt="${escapeHtml(ev.name)} Rewards">
                <div class="rewards-zoom-hint" aria-hidden="true">
                  <span class="rewards-zoom-pill">CLICK TO ZOOM</span>
                </div>
              </div>
              <div class="rewards-chips">
                ${ev.rewardsList.map(r => `
                  <div class="reward-chip is-reward">
                    <div class="reward-chip-kicker">${escapeHtml(r.kicker || 'WINNER OF')}</div>
                    <div class="reward-chip-val ${r.accent === 'cash' ? 'cash' : ''}">${escapeHtml(r.value || r.title || '').replace(/#GOAT/g, '<span class="goat-reward-accent">#GOAT</span>')}</div>
                  </div>
                `).join('')}
              </div>
              ${resultsButtonHtml}
            </div>
          </aside>
        </main>

        <div id="statusBanner" class="status-banner" role="status" aria-live="polite"></div>

        <section class="hud-card roster-section" aria-label="Registered Drivers">
          <div class="hud-card-header roster-card-header">
            <div class="roster-header-title">
              <span class="hud-header-accent">04 //</span>
              <span id="rosterSeasonHeading">REGISTERED DRIVERS</span>
              <span id="rosterDriverCountBadge" class="roster-driver-count-badge" aria-label="Registered driver count">0</span>
            </div>
            <div class="roster-header-desktop-stats" aria-label="Season and driver totals">
              <span class="roster-header-stat">SEASON: <strong id="rosterDesktopSeason">${initialSeason}</strong></span>
              <span class="roster-header-stat">TOTAL RACERS: <strong id="rosterDesktopRacers">0</strong></span>
              <span class="roster-header-stat">COUNTRIES: <strong id="rosterDesktopCountries">0</strong></span>
            </div>
            <button type="button" class="roster-collapse-toggle" id="rosterCollapseToggle" aria-expanded="true" aria-controls="rosterBodyContent" aria-label="Collapse Registered Drivers">
              <span class="roster-collapse-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 13V3m0 0L3.5 7.5M8 3l4.5 4.5"/></svg></span>
            </button>
          </div>
          <div class="hud-card-body" id="rosterBodyContent">
            <div class="roster-header-stats">
              <div class="roster-header-stat roster-season-stat"><span id="rosterSeasonTag">SEASON: ${initialSeason}</span></div>
              ${rosterLocationTag ? `<div class="roster-header-stat"><span class="stat-label">LOCATION:</span><span>${escapeHtml(rosterLocationTag)}</span></div>` : ''}
              ${rosterDateTag ? `<div class="roster-header-stat"><span class="stat-label">DATE:</span><span>${escapeHtml(rosterDateTag)}</span></div>` : ''}
              <div class="roster-header-stat">
                <span class="stat-label">COUNTRIES:</span>
                <span id="statNationalities" class="stat-value">0</span>
              </div>
              <span id="statDrivers" class="stat-value" hidden>0</span>
              <span id="rosterSeasonTabs" class="roster-season-tabs"></span>
            </div>
            <div class="roster-table-wrap">
              <table class="roster-table">
                <thead>
                  <tr>
                    <th><span class="roster-desktop-label">NICKNAME</span><span class="roster-mobile-label">@NICK</span></th>
                    <th class="flag-col"><span class="roster-desktop-label">FLAG</span><span class="roster-mobile-label roster-flag-label">.</span></th>
                    <th>COUNTRY</th>
                    <th class="roster-car-col">CAR 1</th>
                    <th class="roster-backup-col">BACKUP</th>
                    <th class="roster-discord-col">DISCORD</th>
                    <th class="roster-utc-col">BEST UTC</th>
                    <th class="roster-details-col">DETAILS</th>
                    <th class="roster-type-col">TYPE_REG</th>
                  </tr>
                </thead>
                <tbody id="rosterBody">
                  <tr><td colspan="9" class="roster-empty">Loading registrations...</td></tr>
                </tbody>
              </table>
            </div>
            <div id="rosterMobile" class="roster-cards-mobile"></div>
          </div>
        </section>
        <section class="hud-card event-past-winners-card mobile-collapsible-card" aria-label="Past Winners">
          <div class="hud-card-header mobile-collapsible-header">
            <span><span class="hud-header-accent">05 //</span> ${(eventKey === 'bayview' || eventKey === 'mw') ? 'GOAT HISTORIC' : 'PAST WINNERS'}</span>
            <button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-label="Expand Past Winners"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          </div>
          <div class="hud-card-body">
            <div class="roster-table-wrap">
              <table class="roster-table">
                <thead><tr><th>SEASON</th><th>WINNER</th><th>DATE</th><th>CAR</th>${isGoatCupEvent ? '' : '<th>REWARD</th>'}</tr></thead>
                <tbody id="eventPastWinnersRows"><tr><td colspan="5" class="roster-empty">Loading past winners...</td></tr></tbody>
              </table>
            </div>
          </div>
        </section>

        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();
    ensureVaultModule().catch(() => {});
    const eventPastWinnersRows = document.getElementById('eventPastWinnersRows');
    if (eventPastWinnersRows) {
      fetchInfamousBook(lastWinnersSlug).then(data => {
        const winners = (data && Array.isArray(data.entries) ? data.entries : [])
          .slice()
          .sort((a, b) => Number(a.chapterNum || 999) - Number(b.chapterNum || 999));
        eventPastWinnersRows.innerHTML = winners.length ? winners.map(w => `
          <tr>
            <td>${escapeHtml(w.season || ('SEASON ' + Number(w.chapterNum || 1)))}</td>
            <td><strong>${escapeHtml(w.driverNick || w.title || 'Season Winner')}</strong></td>
            <td>${escapeHtml(w.raceDate || w.eventDate || w.date || '—')}</td>
            <td>${escapeHtml(w.vehicle || '—')}</td>${isGoatCupEvent ? '' : `<td>${escapeHtml(w.recordStat || '—')}</td>`}
          </tr>
        `).join('') : isGoatCupEvent ? '<tr><td colspan="4" class="roster-empty">No past winners recorded yet.</td></tr>' : '<tr><td colspan="5" class="roster-empty">No past winners recorded yet.</td></tr>';
      });
    }

    const rulesModalBtn = document.getElementById('openRulesModalBtn');
    if (rulesModalBtn) {
      rulesModalBtn.addEventListener('click', () => openRulesModal(activeRulesConfig, competitionHref));
    }
    if (new URLSearchParams(window.location.search).get('rules') === '1') {
      openRulesModal(activeRulesConfig, competitionHref);
    }

    function prefillNicknameFromSession() {
      const u = vaultState.user;
      const nickInput = document.getElementById('fNickname');
      if (nickInput && !nickInput.value.trim() && u && !u.needsNickname) {
        nickInput.value = u.nickname;
      }
    }
    prefillNicknameFromSession();
    onAuthChange(prefillNicknameFromSession);

    const state = { nationality: '', primaryCar: '', backupCar: '', primaryCarTint: '', backupCarTint: '', bestUtc: '' };
    const countryOptions = (cfg.COUNTRIES || []).map(c => ({
      value: c.name,
      label: c.name,
      flagHtml: renderFlagDot(c.name)
    }));
    const ddNationality = setupCustomDropdown(document.getElementById('ddNationality'), countryOptions, v => { state.nationality = v; });
    const ddPrimary = setupCustomDropdown(document.getElementById('ddPrimaryCar'), cfg.CARS, v => { state.primaryCar = v; });
    const ddBackup = setupCustomDropdown(document.getElementById('ddBackupCar'), cfg.CARS, v => { state.backupCar = v; });
    const ddUtc = setupCustomDropdown(document.getElementById('ddBestUtc'), cfg.UTC_TIMES, v => { state.bestUtc = v; });

    document.querySelectorAll('.car-tint-picker').forEach(picker => {
      const field = picker.dataset.tintPicker;
      const trigger = picker.querySelector('[data-tint-open]');
      const dot = picker.querySelector('.car-tint-dot');
      trigger.addEventListener('click', event => {
        event.stopPropagation();
        document.querySelectorAll('.car-tint-picker.open').forEach(other => { if (other !== picker) other.classList.remove('open'); });
        picker.classList.toggle('open');
      });
      picker.querySelectorAll('[data-tint-value]').forEach(swatch => {
        swatch.addEventListener('click', event => {
          event.stopPropagation();
          const value = swatch.dataset.tintValue;
          state[field + 'Tint'] = value;
          dot.style.backgroundColor = value;
          dot.textContent = '';
          trigger.setAttribute('aria-label', 'Selected ' + (field === 'primaryCar' ? 'car' : 'backup car') + ' color ' + value);
          trigger.title = trigger.getAttribute('aria-label');
          picker.querySelectorAll('.car-tint-swatch').forEach(item => item.classList.toggle('selected', item === swatch));
          picker.classList.remove('open');
        });
      });
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.custom-dropdown')) {
        document.querySelectorAll('.custom-dropdown.open').forEach(el => el.classList.remove('open'));
      }
      if (!e.target.closest('.car-tint-picker')) {
        document.querySelectorAll('.car-tint-picker.open').forEach(el => el.classList.remove('open'));
      }
    });

    const eventCardQuery = window.matchMedia('(max-width: 640px)');
    const collapsibleCards = Array.from(document.querySelectorAll('.mobile-collapsible-card'));
    function syncEventCardCollapse() {
      const mobile = eventCardQuery.matches || isSamsungForcedMobile();
      collapsibleCards.forEach(card => {
        const toggle = card.querySelector('.mobile-collapse-toggle');
        const collapsed = mobile;
        card.classList.toggle('mobile-collapsed', collapsed);
        if (toggle) {
          toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
          const label = card.getAttribute('aria-label') || 'section';
          toggle.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Collapse ') + label);
        }
      });
    }
    collapsibleCards.forEach(card => {
      const toggle = card.querySelector('.mobile-collapse-toggle');
      if (toggle) toggle.addEventListener('click', () => {
        const expanded = card.classList.toggle('mobile-collapsed') === false;
        toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        toggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + (card.getAttribute('aria-label') || 'section'));
      });
    });
    syncEventCardCollapse();
    eventCardQuery.addEventListener('change', syncEventCardCollapse);

    if (eventKey === 'bayview') initBayviewMiniTrack(document.getElementById('bayviewMiniTrack'));
    if (eventKey === 'mw' || eventKey === 'rockport') initRockportMiniTrack(document.getElementById('rockportMiniTrack'));

    const trackTrigger = document.getElementById('trackImgTrigger');
    if (eventKey !== 'bayview' && eventKey !== 'mw' && eventKey !== 'rockport' && trackTrigger && ev.trackArt) {
      const triggerTrackZoom = () => openImageLightbox(root + ev.trackArt, ev.name + ' // MAP', ev.name + ' Map');
      trackTrigger.addEventListener('click', triggerTrackZoom);
      trackTrigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerTrackZoom();
        }
      });
    }

    const rewardsTrigger = document.getElementById('rewardsImgTrigger');
    if (rewardsTrigger) {
      const triggerZoom = () => openImageLightbox(root + ev.rewardsArt, ev.name + ' // REWARDS', ev.name + ' Rewards');
      rewardsTrigger.addEventListener('click', triggerZoom);
      rewardsTrigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerZoom();
        }
      });
    }

    const statusBanner = document.getElementById('statusBanner');
    const statDrivers = document.getElementById('statDrivers');
    const rosterDriverCountBadge = document.getElementById('rosterDriverCountBadge');
    const statNationalities = document.getElementById('statNationalities');
    const rosterBody = document.getElementById('rosterBody');
    const rosterMobile = document.getElementById('rosterMobile');
    const submitBtn = document.getElementById('submitBtn');
    const heroSeasonSub = document.getElementById('regHeroSeasonSub');
    const heroBadgeText = document.getElementById('regHeroBadgeText');
    const rosterSeasonHeading = document.getElementById('rosterSeasonHeading');
    const rosterSeasonTag = document.getElementById('rosterSeasonTag');
    const rosterSeasonTabs = document.getElementById('rosterSeasonTabs');
    const rosterSection = document.querySelector('.roster-section');
    const rosterCollapseToggle = document.getElementById('rosterCollapseToggle');
    if (rosterSection && rosterCollapseToggle) {
      const rosterViewportQuery = window.matchMedia('(max-width: 640px)');
      const syncRosterCollapse = () => {
        const collapsed = rosterViewportQuery.matches || isSamsungForcedMobile();
        rosterSection.classList.toggle('is-collapsed', collapsed);
        rosterCollapseToggle.setAttribute('aria-expanded', String(!collapsed));
        rosterCollapseToggle.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Collapse ') + 'Registered Drivers');
      };
      syncRosterCollapse();
      rosterViewportQuery.addEventListener('change', syncRosterCollapse);
      rosterCollapseToggle.addEventListener('click', () => {
        const isExpanded = rosterCollapseToggle.getAttribute('aria-expanded') === 'true';
        const expanded = !isExpanded;
        rosterCollapseToggle.setAttribute('aria-expanded', String(expanded));
        rosterCollapseToggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + 'Registered Drivers');
        rosterSection.classList.toggle('is-collapsed', !expanded);
      });
    }
    let activeSeasonState = initialSeason;
    let selectedSeasonState = initialSeason;

    function setStatus(type, msg) {
      statusBanner.className = 'status-banner show ' + type;
      statusBanner.textContent = msg;
      statusBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderRoster(payload) {
      if (payload && payload.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(payload.parallaxRig);
      }
      if (payload && Number(payload.currentSeason) >= 1) activeSeasonState = Number(payload.currentSeason);
      if (payload && Number(payload.selectedSeason) >= 1) selectedSeasonState = Number(payload.selectedSeason);
      if (heroBadgeText) heroBadgeText.textContent = isGoatCupEvent ? `WOTAN_RACE ${rosterLocationTag} • SEASON ${activeSeasonState}` : ev.seasonBadge + ' • SEASON ' + activeSeasonState;
      if (heroSeasonSub) heroSeasonSub.textContent = eventKey === 'league2027' ? '' : 'Registration & Historic - Season ' + selectedSeasonState;
      if (rosterSeasonHeading) rosterSeasonHeading.textContent = 'REGISTERED DRIVERS';
      if (rosterSeasonTag) rosterSeasonTag.textContent = 'SEASON: ' + selectedSeasonState;
      const desktopSeasonTag = document.getElementById('rosterDesktopSeason');
      if (desktopSeasonTag) desktopSeasonTag.textContent = selectedSeasonState;

      if (rosterSeasonTabs) {
        const seasonsList = (payload && Array.isArray(payload.availableSeasons) && payload.availableSeasons.length)
          ? payload.availableSeasons
          : [activeSeasonState];
        if (seasonsList.length > 1) {
          rosterSeasonTabs.innerHTML = seasonsList.map(sNum => `
            <button type="button" class="season-tab-btn ${Number(sNum) === selectedSeasonState ? 'active' : ''}" data-pick-season="${Number(sNum)}">SEASON ${Number(sNum)}${Number(sNum) === activeSeasonState ? ' (ACTIVE)' : ''}</button>
          `).join('');
          rosterSeasonTabs.querySelectorAll('[data-pick-season]').forEach(btn => {
            btn.addEventListener('click', () => {
              const sPick = Number(btn.dataset.pickSeason || activeSeasonState);
              loadLiveRoster(sPick);
            });
          });
        } else {
          rosterSeasonTabs.innerHTML = '';
        }
      }

      const entries = (payload && payload.entries) ? payload.entries : [];
      const driverCount = String((payload && payload.totalDrivers != null) ? payload.totalDrivers : entries.length);
      statDrivers.textContent = driverCount;
      if (rosterDriverCountBadge) rosterDriverCountBadge.textContent = driverCount;
      statNationalities.textContent = String((payload && payload.uniqueNationalities != null) ? payload.uniqueNationalities : 0);
      const desktopRacers = document.getElementById('rosterDesktopRacers');
      const desktopCountries = document.getElementById('rosterDesktopCountries');
      const desktopSeason = document.getElementById('rosterDesktopSeason');
      if (desktopRacers) desktopRacers.textContent = driverCount;
      if (desktopCountries) desktopCountries.textContent = String((payload && payload.uniqueNationalities != null) ? payload.uniqueNationalities : 0);
      if (desktopSeason) desktopSeason.textContent = selectedSeasonState;

      if (!entries.length) {
        rosterBody.innerHTML = `<tr><td colspan="9" class="roster-empty">No racers registered in Season ${selectedSeasonState} yet.</td></tr>`;
        rosterMobile.innerHTML = `<div class="roster-empty">No racers registered in Season ${selectedSeasonState} yet.</div>`;
        return;
      }

      const px = window.WotanParallaxStudio;
      const pilotsMap = {};
      const badgeFor = (item, idx) => {
        const k = `ev_${eventKey}_s${selectedSeasonState}_${idx}`;
        pilotsMap[k] = item;
        return px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(item, k) : '';
      };
      const compactRosterText = (value, maxLength = 7) => {
        const text = String(value || '');
        const chars = Array.from(text);
        return chars.length > maxLength ? chars.slice(0, maxLength).join('') + '…' : text;
      };
      const rosterUtcHour = value => {
        const text = String(value || '');
        const match = text.match(/^\s*(\d{1,2})/);
        return match ? match[1].padStart(2, '0') : text;
      };

      rosterBody.innerHTML = entries.map((item, idx) => {
        const nickname = String(item.nickname || '');
        const nationality = String(item.nationality || '');
        const shownNickname = compactRosterText(nickname, 8);
        const mobileNationality = Array.from(nationality).slice(0, 5).join('');
        const backupCar = String(item.backupCar || '');
        const discord = String(item.discord || '');
        const bestUtc = String(item.bestUtc || '');
        const typeReg = String(item.typeReg || 'WEBSITE').toUpperCase() === 'DISCORD' ? 'DISCORD' : 'WEBSITE';
        return `
        <tr>
          <td><div class="roster-nick-wrap">${badgeFor(item, idx)}<strong class="roster-nickname" title="${escapeHtml(nickname)}">${escapeHtml(shownNickname)}</strong></div></td>
          <td class="flag-cell">${renderFlagDot(nationality)}</td>
          <td><span class="roster-desktop-label">${escapeHtml(nationality)}</span><span class="roster-mobile-label" title="${escapeHtml(nationality)}">${escapeHtml(mobileNationality)}</span></td>
          <td class="roster-nowrap" title="${escapeHtml(item.primaryCar || '')}">${escapeHtml(item.primaryCar || '')}</td>
          <td class="roster-nowrap" title="${escapeHtml(backupCar)}">${escapeHtml(compactRosterText(backupCar))}</td>
          <td class="roster-nowrap" title="${escapeHtml(discord)}">${escapeHtml(compactRosterText(discord))}</td>
          <td class="roster-nowrap" title="${escapeHtml(bestUtc)}">${escapeHtml(rosterUtcHour(bestUtc))}</td>
          <td class="roster-details-cell"><details class="roster-driver-details">
            <summary>+ DETAILS</summary>
            <div class="roster-driver-details-content">
              <span><strong>BACKUP</strong><span title="${escapeHtml(backupCar)}">${escapeHtml(compactRosterText(backupCar))}</span></span>
              <span><strong>DISCORD</strong><span title="${escapeHtml(discord)}">${escapeHtml(compactRosterText(discord))}</span></span>
              <span><strong>BEST UTC</strong><span title="${escapeHtml(bestUtc)}">${escapeHtml(rosterUtcHour(bestUtc))}</span></span>
              <span><strong>TYPE_REG</strong><span>${typeReg}</span></span>
            </div>
          </details></td>
          <td class="roster-nowrap roster-type-col">${typeReg}</td>
        </tr>`;
      }).join('');;

      rosterMobile.innerHTML = '';

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(rosterBody, pilotsMap);
        px.hydratePilotAvatars(rosterMobile, pilotsMap);
      }
    }

    async function loadLiveRoster(requestedSeason) {
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        statDrivers.textContent = '0';
        if (rosterDriverCountBadge) rosterDriverCountBadge.textContent = '0';
        statNationalities.textContent = '0';
        rosterBody.innerHTML = '<tr><td colspan="9" class="roster-empty">Registration service is not configured yet.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Registration service is not configured yet.</div>';
        return;
      }
      try {
        const sParam = (requestedSeason && Number(requestedSeason) >= 1) ? ('&season=' + Number(requestedSeason)) : '';
        const res = await fetch(apiUrl + '?event=' + encodeURIComponent(eventKey) + sParam + '&_=' + Date.now(), { cache: 'no-store' });
        const data = await res.json();
        if (data && data.ok) renderRoster(data);
        else setStatus('error', (data && data.error) || 'Failed to load registrations.');
      } catch (err) {
        rosterBody.innerHTML = '<tr><td colspan="9" class="roster-empty">Unable to load registrations right now.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Unable to load registrations right now.</div>';
      }
    }

    const regWizardCard = document.getElementById('regWizardCard');
    const regStepBadge = document.getElementById('regStepBadge');
    const regSlide1 = document.getElementById('regSlide1');
    const regSlide2 = document.getElementById('regSlide2');
    const regSlide3 = document.getElementById('regSlide3');
    const regSlide1Banner = document.getElementById('regSlide1Banner');
    const pendingRegistrationStorageKey = 'wotan_pending_registration_' + eventKey;
    let pendingEntry = null;
    try {
      const savedEntry = JSON.parse(sessionStorage.getItem(pendingRegistrationStorageKey) || 'null');
      if (savedEntry && savedEntry.event === eventKey) pendingEntry = savedEntry;
    } catch (err) {}

    function persistPendingEntry(entry) {
      pendingEntry = entry;
      try { sessionStorage.setItem(pendingRegistrationStorageKey, JSON.stringify(entry)); } catch (err) {}
    }

    function clearPendingEntry() {
      pendingEntry = null;
      try { sessionStorage.removeItem(pendingRegistrationStorageKey); } catch (err) {}
    }

    function setAuthFrameFeedback(state, message) {
      const overlay = regWizardCard && regWizardCard.querySelector('.reg-s2-submit-overlay');
      if (!overlay) return;
      overlay.dataset.state = state || 'idle';
      overlay.classList.toggle('is-visible', state === 'loading' || state === 'success');
      overlay.setAttribute('aria-hidden', state === 'loading' || state === 'success' ? 'false' : 'true');
      const label = overlay.querySelector('.reg-s2-submit-message');
      if (label && message) label.textContent = message;
    }

    async function showPendingRegistrationAuth() {
      if (!pendingEntry || isCrewLeague) return false;
      await ensureVaultModule();
      window.WotanVaultPages.renderRegAuthSlide(regSlide2, {
        pendingEntry: pendingEntry,
        onBack: () => showRegStep(1, 'prev'),
        onFinalize: async ({ linkAccount, sessionToken, setStatus: authStatus }) => pendingEntry
          ? finalizeEntrySubmission(pendingEntry, { linkAccount, sessionToken, setStatus: authStatus, authFrameFeedback: true })
          : false,
        onOAuth: (provider, authStatus) => {
          const finishAfterOAuth = async () => {
            if (!pendingEntry) return;
            authStatus('info', 'Account connected! Saving your registration...');
            await finalizeEntrySubmission(pendingEntry, {
              linkAccount: true,
              sessionToken: vaultState.sessionToken,
              setStatus: authStatus,
              authFrameFeedback: true
            });
          };
          openAuthModal(finishAfterOAuth, 'Sign in to finish your registration.');
          if (provider === 'google') startGoogleSignInFlow();
          else startGitHubSignInFlow();
        }
      }, getVaultPageCtx());
      showRegStep(2, 'next');
      return true;
    }

    function setSlide1Banner(type, msg) {
      if (!regSlide1Banner) return;
      regSlide1Banner.className = 'reg-inline-status' + (msg ? (' show ' + (type || 'info')) : '');
      regSlide1Banner.textContent = msg || '';
    }

    function showRegStep(stepNum, dir) {
      if (!regWizardCard || !regSlide1 || !regSlide2) return;
      [regSlide1, regSlide2, regSlide3].filter(Boolean).forEach(slide => slide.classList.remove('active', 'anim-next', 'anim-prev'));
      regWizardCard.classList.toggle('is-step-2', stepNum >= 2);
      const target = isCrewLeague ? (stepNum === 1 ? regSlide1 : stepNum === 2 ? regSlide2 : regSlide3) : (stepNum === 1 ? regSlide1 : regSlide2);
      if (!target) return;
      target.classList.add('active', dir === 'prev' ? 'anim-prev' : 'anim-next');
      if (regStepBadge) regStepBadge.textContent = 'STEP ' + stepNum + ' / ' + (isCrewLeague ? '3' : '2');
    }

    async function finalizeEntrySubmission(entryObj, opts) {
      const cfgOpts = opts || {};
      const reportStatus = typeof cfgOpts.setStatus === 'function' ? cfgOpts.setStatus : setStatus;
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        reportStatus('error', 'Registration service is not configured yet.');
        return false;
      }
      const tokenToSend = cfgOpts.linkAccount ? (cfgOpts.sessionToken || vaultState.sessionToken || '') : '';
      const useAccount = Boolean(cfgOpts.linkAccount && tokenToSend);
      if (cfgOpts.authFrameFeedback) setAuthFrameFeedback('loading', 'Saving your account and registration...');
      try {
        const data = await apiPostAction({
            event: entryObj.event,
            nickname: entryObj.nickname,
            discord: entryObj.discord,
            nationality: entryObj.nationality,
            primaryCar: entryObj.primaryCar,
            backupCar: entryObj.backupCar,
            primaryCarTint: entryObj.primaryCarTint,
            backupCarTint: entryObj.backupCarTint,
            bestUtc: entryObj.bestUtc,
            crewId: entryObj.crewId || '',
            sessionToken: tokenToSend,
            linkAccount: useAccount
          }, { timeoutMs: 30000 });
        if (!data || !data.ok) {
          if (cfgOpts.authFrameFeedback) setAuthFrameFeedback('idle', '');
          reportStatus('error', (data && data.error) || 'Registration failed.');
          return false;
        }
        renderRoster(data);
        document.getElementById('entryForm').reset();
        state.nationality = '';
        state.primaryCar = '';
        state.backupCar = '';
        state.primaryCarTint = '';
        state.backupCarTint = '';
        document.querySelectorAll('.car-tint-picker').forEach(picker => {
          picker.classList.remove('open');
          const trigger = picker.querySelector('[data-tint-open]');
          const dot = picker.querySelector('.car-tint-dot');
          if (dot) { dot.style.backgroundColor = '#000'; dot.textContent = '×'; }
          if (trigger) { trigger.setAttribute('aria-label', 'Choose ' + (picker.dataset.tintPicker === 'primaryCar' ? 'car' : 'backup car') + ' color'); trigger.title = trigger.getAttribute('aria-label'); }
          picker.querySelectorAll('.car-tint-swatch').forEach(item => item.classList.remove('selected'));
        });
        state.bestUtc = '';
        ddNationality.reset('Select country...');
        ddPrimary.reset('Select car...');
        ddBackup.reset('Select backup...');
        ddUtc.reset('Select UTC...');
        clearPendingEntry();
        const successMessage = 'Registration confirmed for ' + ev.name + ' (Season ' + activeSeasonState + ').';
        if (cfgOpts.authFrameFeedback) {
          reportStatus('success', successMessage);
          setAuthFrameFeedback('success', 'REGISTRATION SAVED · OK');
          await new Promise(resolve => window.setTimeout(resolve, 1400));
          setAuthFrameFeedback('idle', '');
          setSlide1Banner('', '');
          showRegStep(1, 'prev');
          setStatus('', '');
        } else {
          setSlide1Banner('', '');
          showRegStep(1, 'prev');
          setStatus('success', successMessage);
        }
        return true;
      } catch (err) {
        if (cfgOpts.authFrameFeedback) setAuthFrameFeedback('idle', '');
        reportStatus('error', err && err.message ? err.message : 'Network error while saving registration. Please try again.');
        return false;
      }
    }

    document.getElementById('entryForm').addEventListener('submit', async e => {
      e.preventDefault();
      const nickname = document.getElementById('fNickname').value.trim();
      const discord = document.getElementById('fDiscord').value.trim();
      const nationality = state.nationality;

      if (!state.primaryCarTint || !state.backupCarTint) {
        openCarColorRequirementModal();
        return;
      }

      if (!nickname || !discord || !nationality || !state.primaryCar || !state.backupCar || !state.bestUtc) {
        setSlide1Banner('error', 'Complete every required registration field.');
        setStatus('error', 'Complete every required registration field.');
        return;
      }

      const apiUrl = getApiUrl();
      if (!apiUrl) {
        setSlide1Banner('error', 'Registration service is not configured yet.');
        return;
      }

      const entryObj = {
        event: eventKey,
        nickname: nickname,
        discord: discord,
        nationality: nationality,
        primaryCar: state.primaryCar,
        backupCar: state.backupCar,
        primaryCarTint: state.primaryCarTint,
        backupCarTint: state.backupCarTint,
        bestUtc: state.bestUtc
      };
      persistPendingEntry(entryObj);

      if (isCrewLeague) {
        setSlide1Banner('', '');
        showRegStep(2, 'next');
        return;
      }

      const isSignedPilot = Boolean(vaultState.user && vaultState.sessionToken && !vaultState.user.needsNickname);
      if (isSignedPilot) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'SAVING...';
        setSlide1Banner('info', 'Saving your registration...');
        try {
          await finalizeEntrySubmission(entryObj, {
            linkAccount: true,
            sessionToken: vaultState.sessionToken,
            setStatus: (t, m) => { setSlide1Banner(t, m); setStatus(t, m); }
          });
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'REGISTER >>>';
        }
        return;
      }

      setSlide1Banner('', '');
      submitBtn.disabled = true;
      submitBtn.textContent = 'LOADING...';
      try {
        await showPendingRegistrationAuth();
      } catch (err) {
        setSlide1Banner('error', err && err.message ? err.message : 'Could not load sign-in options. Try again.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'REGISTER >>>';
      }
    });

    if (isCrewLeague) {
      const crewSelect = document.getElementById('crewSelect');
      const crewNameInput = document.getElementById('crewNameInput');
      const crewStatus = document.getElementById('crewStepStatus');
      const setCrewStatus = (type, message) => {
        if (!crewStatus) return;
        crewStatus.className = 'reg-inline-status' + (message ? ' show ' + type : '');
        crewStatus.textContent = message || '';
      };
      let hasCrew = null;
      let crewIsListed = null;
      let crewsCache = [];
      const loadCrews = async () => {
        const apiUrl = getApiUrl();
        if (!apiUrl || !crewSelect) return;
        try {
          const response = await fetch(apiUrl + '?action=crews&event=league2027');
          const payload = await response.json();
          crewsCache = payload && Array.isArray(payload.crews) ? payload.crews : [];
          crewSelect.innerHTML = '<option value="">Select a crew...</option>' + crewsCache.map(crew => `<option value="${escapeHtml(crew.crewId)}">${escapeHtml(crew.name)}</option>`).join('');
        } catch (err) {
          crewSelect.innerHTML = '<option value="">Crew list unavailable</option>';
        }
      };
      loadCrews();
      const belongOptions = document.querySelectorAll('[data-crew-belong]');
      const listedStep = document.querySelector('.crew-listed-step');
      const existingFields = document.querySelector('.crew-existing-fields');
      const createFields = document.querySelector('.crew-create-fields');
      const listedOptions = document.querySelectorAll('[data-crew-listed]');
      const crewNamePreviewWrap = document.getElementById('crewNamePreviewWrap');
      const crewNamePreview = document.getElementById('crewNamePreview');
      const nicknameInput = document.getElementById('fNickname');
      const updateCrewNamePreview = () => {
        const chosenCrew = crewSelect && crewsCache.find(item => item.crewId === crewSelect.value);
        const crewName = chosenCrew ? chosenCrew.name : (crewNameInput && crewNameInput.value ? crewNameInput.value : 'CREW');
        if (crewNamePreview) crewNamePreview.textContent = `[${crewName}] - ${(nicknameInput && nicknameInput.value.trim()) || 'NAME'}`;
        if (crewNamePreviewWrap) crewNamePreviewWrap.hidden = !(hasCrew && crewIsListed !== null);
      };
      nicknameInput?.addEventListener('input', updateCrewNamePreview);
      crewSelect?.addEventListener('change', updateCrewNamePreview);
      crewNameInput?.addEventListener('input', () => {
        crewNameInput.value = crewNameInput.value.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase();
        updateCrewNamePreview();
      });
      belongOptions.forEach(button => button.addEventListener('click', () => {
        hasCrew = button.dataset.crewBelong === 'yes';
        belongOptions.forEach(item => item.classList.toggle('active', item === button));
        listedStep.hidden = !hasCrew;
        if (!hasCrew) {
          crewIsListed = null;
          listedOptions.forEach(item => item.classList.remove('active'));
          existingFields.hidden = true;
          createFields.hidden = true;
        }
        updateCrewNamePreview();
        setCrewStatus('', '');
      }));
      listedOptions.forEach(button => button.addEventListener('click', () => {
        crewIsListed = button.dataset.crewListed === 'yes';
        listedOptions.forEach(item => item.classList.toggle('active', item === button));
        existingFields.hidden = !crewIsListed;
        createFields.hidden = crewIsListed;
        updateCrewNamePreview();
        setCrewStatus('', '');
      }));
      document.querySelector('[data-crew-back]')?.addEventListener('click', () => showRegStep(1, 'prev'));
      document.querySelector('[data-crew-continue]')?.addEventListener('click', async event => {
        const button = event.currentTarget;
        if (!pendingEntry) { showRegStep(1, 'prev'); return; }
        button.disabled = true;
        try {
          if (hasCrew === null) { setCrewStatus('error', 'Choose YES or NO to continue.'); return; }
          let crew = null;
          if (hasCrew && crewIsListed === null) { setCrewStatus('error', 'Choose whether your crew is already listed.'); return; }
          if (hasCrew && crewIsListed) {
            crew = crewsCache.find(item => item.crewId === crewSelect.value);
            if (!crew) { setCrewStatus('error', 'Select an available crew.'); return; }
          } else if (hasCrew && !crewIsListed) {
            const name = String(crewNameInput.value || '').trim().toUpperCase();
            if (!/^[A-Z]{1,4}$/.test(name)) { setCrewStatus('error', 'Crew names use up to 4 letters.'); return; }
            const response = await fetch(getApiUrl(), { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ action:'createCrew', event:'league2027', name }) });
            const payload = await response.json();
            if (!payload || !payload.ok || !payload.crew) { setCrewStatus('error', payload && payload.error || 'Could not create this crew.'); return; }
            crew = payload.crew;
            updateCrewNamePreview();
            crewsCache = payload.crews || crewsCache.concat(crew);
            crewSelect.innerHTML = '<option value="">Select a crew...</option>' + crewsCache.map(item => `<option value="${escapeHtml(item.crewId)}">${escapeHtml(item.name)}</option>`).join('');
            crewSelect.value = crew.crewId;
          }
          pendingEntry.crewId = crew ? crew.crewId : '';
          pendingEntry.crewName = crew ? crew.name : '';
          const signed = Boolean(vaultState.user && vaultState.sessionToken && !vaultState.user.needsNickname);
          if (signed) {
            setCrewStatus('info', 'Saving registration...');
            await finalizeEntrySubmission(pendingEntry, { linkAccount:true, sessionToken:vaultState.sessionToken, setStatus:(t,m)=>{setCrewStatus(t,m);setStatus(t,m);} });
            return;
          }
          await ensureVaultModule();
          window.WotanVaultPages.renderRegAuthSlide(regSlide3, {
            pendingEntry,
            onBack: () => showRegStep(2, 'prev'),
            onFinalize: async ({ linkAccount, sessionToken, setStatus: authStatus }) => pendingEntry ? finalizeEntrySubmission(pendingEntry, { linkAccount, sessionToken, setStatus: authStatus }) : false,
            onOAuth: (provider, authStatus) => {
              const afterOAuth = async () => {
                if (!pendingEntry) return;
                authStatus('info', 'Account connected! Saving your registration...');
                await finalizeEntrySubmission(pendingEntry, { linkAccount:true, sessionToken:vaultState.sessionToken, setStatus:authStatus });
              };
              openAuthModal(afterOAuth, 'Sign in to finish your registration.');
              if (provider === 'google') startGoogleSignInFlow(); else startGitHubSignInFlow();
            }
          }, getVaultPageCtx());
          showRegStep(3, 'next');
        } catch (err) {
          setCrewStatus('error', 'Could not continue registration. Try again.');
        } finally {
          button.disabled = false;
        }
      });
    }

    const urlSeasonParam = Number(new URLSearchParams(window.location.search).get('season') || 0);
    loadLiveRoster(urlSeasonParam >= 1 ? urlSeasonParam : 0);
    if (pendingEntry && !isCrewLeague) {
      setSlide1Banner('info', 'Recovered your pending registration. Finishing it now...');
      const resumeWithSavedSession = Boolean(vaultState.user && vaultState.sessionToken && !vaultState.user.needsNickname);
      if (resumeWithSavedSession) {
        finalizeEntrySubmission(pendingEntry, {
          linkAccount: true,
          sessionToken: vaultState.sessionToken,
          setStatus: (type, message) => { setSlide1Banner(type, message); setStatus(type, message); }
        }).then(done => {
          if (!done && pendingEntry) showPendingRegistrationAuth().catch(() => {
            setSlide1Banner('error', 'Your pending registration is saved in this tab. Sign in again to finish it.');
          });
        });
      } else {
        showPendingRegistrationAuth().catch(() => {
          setSlide1Banner('error', 'Your pending registration is saved in this tab. Sign in to finish it.');
        });
      }
    }
  }

  async function fetchLeagueData() {
    const apiUrl = getApiUrl();
    const empty = {
      ok: false,
      legacyBackend: false,
      rounds: [],
      results: [],
      standings: [],
      summary: { totalRounds: 0, completedRounds: 0, liveRounds: 0, peakParticipants: 0, rankedDrivers: 0 }
    };
    if (!apiUrl) return empty;
    try {
      const res = await fetch(apiUrl + '?action=leagueData');
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.rounds) || !Array.isArray(data.standings)) {
        return { ...empty, legacyBackend: Boolean(data && data.ok && data.event !== undefined) };
      }
      return data;
    } catch (e) {
      return empty;
    }
  }

  async function fetchInfamousBook(bookKey) {
    const apiUrl = getApiUrl();
    const empty = { ok: false, legacyBackend: false, book: bookKey, entries: [] };
    if (!apiUrl) return empty;
    try {
      const res = await fetch(apiUrl + '?action=infamousBook&book=' + encodeURIComponent(bookKey || 'all'));
      const data = await res.json();
      if (!data || !data.ok || data.book === undefined || !Array.isArray(data.entries)) {
        return { ...empty, legacyBackend: Boolean(data && data.ok && data.event !== undefined) };
      }
      return data;
    } catch (e) {
      return empty;
    }
  }

  async function fetchEventRosterList(eventKey, season) {
    const apiUrl = getApiUrl();
    if (!apiUrl) return { ok: false, entries: [] };
    try {
      const seasonQuery = Number(season) >= 1 ? '&season=' + encodeURIComponent(Math.floor(Number(season))) : '';
      const res = await fetch(apiUrl + '?event=' + encodeURIComponent(eventKey) + seasonQuery);
      return await res.json();
    } catch (e) {
      return { ok: false, entries: [] };
    }
  }

  function renderPastWinnersPage(appEl, compKey) {
    mountVaultPage('renderPastWinnersPage', appEl, compKey);
  }

  function renderInfamousBookPage(appEl, bookKey) {
    renderPastWinnersPage(appEl, bookKey);
  }

  function renderStandingsPage(appEl) {
    const ev = cfg.EVENTS && cfg.EVENTS.league2027;
    const root = getRootPrefix();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('standings', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${(ev && ev.headerArt) || 'assets/header_league2027.jpg'}')"></div>
          <div class="hero-inner">
            <div class="home-hero-flags" aria-hidden="true">
              <img class="home-hero-flag home-hero-flag-left" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
              <img class="home-hero-flag home-hero-flag-right" src="${root}assets/wotan_race_flag.png?v=20261208heroadminxyz3" alt="">
            </div>
            <div class="hero-logo-wrap">
              <img src="${root}${(ev && ev.logo) || 'assets/logo_league2027.jpg'}" alt="Khandestine League Logo">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>KHANDESTINE LEAGUE // OFFICIAL POINTS TABLE</span></div>
              <h1 class="hero-title">LEAGUE <span class="accent">STANDINGS</span></h1>
              <div class="hero-kicker">POINTS FORMAT • NO CLAN WITHOUT A KHAN — CLAN-DESTINED FOR ONE CROWN</div>
              <p class="hero-sub">Season prize: <span class="prize-cash-white">$50 USD CASH</span> + DVD + MAG. Track every Khan race round, participant count, and driver point total.</p>
              <p class="hero-sub standings-winner-date">WINNERS WILL BE ANNOUNCED: 12/12/2027</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>

        <section class="stats-strip" aria-label="League Telemetry">
          <div class="stat-pill">
            <span class="stat-label">TOTAL ROUNDS</span>
            <span class="stat-val" id="stTotalRounds">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">RANKED DRIVERS</span>
            <span class="stat-val" id="stRankedDrivers">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">PEAK PARTICIPANTS / RACE</span>
            <span class="stat-val" id="stPeakParticipants">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">REGISTERED ROSTER</span>
            <span class="stat-val" id="stRegisteredRoster">--</span>
          </div>
        </section>

        <div class="standings-actions-bar">
          <input id="standingsSearchInput" class="pill-input book-search-input" type="search" placeholder="Filter standings by driver nickname, clan, or car...">
          <div class="standings-btn-group">
            <a class="submit-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="${linkBase}register/league/khandestine/">OPEN REGISTRATION &gt;&gt;&gt;</a>
            <span id="standingsAdminBar"></span>
          </div>
        </div>

        <div id="standingsBackendHint"></div>

        <section class="hud-card" aria-label="Overall League Points Table">
          <div class="hud-card-header"><span class="hud-header-accent">01 //</span> OVERALL SEASON POINTS CLASSIFICATION</div>
          <div class="hud-card-body">
            <div class="roster-table-wrap">
              <table class="roster-table standings-table">
                <thead>
                  <tr>
                    <th>POS</th>
                    <th>DRIVER</th>
                    <th>CLAN / CREW</th>
                    <th>CAR</th>
                    <th>RACES</th>
                    <th>W / POD</th>
                    <th>ROUND BREAKDOWN</th>
                    <th>BONUS</th>
                    <th>TOTAL PTS</th>
                  </tr>
                </thead>
                <tbody id="standingsTableBody">
                  <tr><td colspan="9" class="roster-empty">Loading league points table...</td></tr>
                </tbody>
              </table>
            </div>
            <div id="standingsMobileList" class="roster-cards-mobile"></div>
          </div>
        </section>

        <section class="hud-card" style="margin-top:22px;" aria-label="Race Rounds and Khan Locations">
          <div class="hud-card-header"><span class="hud-header-accent">02 //</span> RACE ROUNDS &amp; KHAN LOCATIONS</div>
          <div class="hud-card-body">
            <div id="standingsRoundsGrid" class="rounds-grid">
              <div class="roster-empty">Loading scheduled and completed race rounds...</div>
            </div>
          </div>
        </section>

        ${renderCommunitySection('LEAGUE STANDINGS CALLOUTS & RIVALRIES')}
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    const adminBarEl = document.getElementById('standingsAdminBar');
    const searchEl = document.getElementById('standingsSearchInput');
    const tbodyEl = document.getElementById('standingsTableBody');
    const mobileEl = document.getElementById('standingsMobileList');
    const roundsEl = document.getElementById('standingsRoundsGrid');
    const hintEl = document.getElementById('standingsBackendHint');

    function updateStandingsAdminBar() {
      if (!adminBarEl || !document.body.contains(adminBarEl)) return;
      if (isOwnerAdmin(vaultState.user)) {
        adminBarEl.innerHTML = `<a class="admin-action-btn" href="${linkBase}admin/">LANÇAR PONTOS &amp; GERENCIAR CORRIDAS (ADMIN) &gt;&gt;&gt;</a>`;
      } else {
        adminBarEl.innerHTML = `<a class="nav-pill" href="${linkBase}admin/" title="Restricted to verified owner OAuth session">RACE ADMIN LOGIN</a>`;
      }
    }
    updateStandingsAdminBar();
    onAuthChange(updateStandingsAdminBar);

    let leagueState = { rounds: [], results: [], standings: [], summary: {}, rosterByNick: {} };

    function enrichLeaguePilot(rowObj) {
      const nickKey = String((rowObj && rowObj.driverNick) || '').trim().toLowerCase();
      const reg = (leagueState.rosterByNick && leagueState.rosterByNick[nickKey]) || null;
      return Object.assign({}, reg || {}, rowObj || {}, {
        nickname: (rowObj && rowObj.driverNick) || (reg && reg.nickname) || '',
        avatarUrl: (rowObj && rowObj.avatarUrl) || (reg && reg.avatarUrl) || '',
        avatarConfig: (rowObj && rowObj.avatarConfig) || (reg && reg.avatarConfig) || null,
        hasCustomAvatar: Boolean((rowObj && rowObj.hasCustomAvatar) || (reg && reg.hasCustomAvatar)),
        primaryCar: (rowObj && rowObj.primaryCar) || (reg && reg.primaryCar) || '',
        backupCar: (rowObj && rowObj.backupCar) || (reg && reg.backupCar) || '',
        nationality: (rowObj && rowObj.nationality) || (reg && reg.nationality) || '',
        eloRank: (rowObj && rowObj.eloRank) || (reg && reg.eloRank) || '',
        itemTags: (rowObj && rowObj.itemTags && rowObj.itemTags.length) ? rowObj.itemTags : ((reg && reg.itemTags) || [])
      });
    }

    function renderStandingsRows() {
      if (!document.body.contains(tbodyEl)) return;
      const q = String(searchEl ? searchEl.value : '').trim().toLowerCase();
      const rows = (leagueState.standings || []).filter(s => {
        if (!q) return true;
        return [s.driverNick, s.teamOrClan, s.primaryCar].join(' ').toLowerCase().indexOf(q) !== -1;
      });

      if (!rows.length) {
        const msg = (leagueState.standings || []).length
          ? 'No drivers match your search filter.'
          : 'No race scores posted yet for Season 2027. Once Admin posts Round 1 results, rankings appear here automatically.';
        tbodyEl.innerHTML = `<tr><td colspan="9" class="roster-empty">${msg}</td></tr>`;
        mobileEl.innerHTML = `<div class="roster-empty">${msg}</div>`;
        return;
      }

      const px = window.WotanParallaxStudio;
      const pilotsMap = {};
      const badgeFor = (row, idx) => {
        const k = `st_overall_${idx}`;
        const p = enrichLeaguePilot(row);
        pilotsMap[k] = p;
        return px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(p, k) : '';
      };

      tbodyEl.innerHTML = rows.map((s, idx) => {
        const rCls = s.rank <= 3 ? ('rank-' + s.rank) : '';
        const roundsSorted = (leagueState.rounds || []).map(r => {
          const b = s.roundBreakdown && s.roundBreakdown[r.roundId];
          if (!b) return '';
          return `<span class="round-mini-chip" title="${escapeHtml(r.khanLocation + ' (Pos ' + b.position + ')')}">R${Number(r.roundNum)}: ${Number(b.totalPoints)}</span>`;
        }).filter(Boolean).join('');
        const bonusLabel = s.bonusPoints > 0 ? ('+' + s.bonusPoints) : String(s.bonusPoints || 0);
        return `
          <tr>
            <td><span class="standings-rank-badge ${rCls}">#${Number(s.rank)}</span></td>
            <td><div class="roster-nick-wrap">${badgeFor(s, idx)}<strong>${escapeHtml(s.driverNick)}</strong></div></td>
            <td>${escapeHtml(s.teamOrClan || 'SOLO')}</td>
            <td>${escapeHtml(s.primaryCar || '-')}</td>
            <td>${Number(s.roundsRaced || 0)}</td>
            <td>${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</td>
            <td><div class="round-chip-list">${roundsSorted || '-'}</div></td>
            <td>${escapeHtml(bonusLabel)}</td>
            <td><span class="standings-total-pts">${Number(s.totalPoints || 0)}</span></td>
          </tr>
        `;
      }).join('');

      mobileEl.innerHTML = rows.map((s, idx) => {
        const rCls = s.rank <= 3 ? ('rank-' + s.rank) : '';
        return `
          <div class="roster-mobile-card">
            <div class="roster-mobile-head">
              <span class="roster-nick-wrap">${badgeFor(s, idx)}<span class="standings-rank-badge ${rCls}">#${Number(s.rank)}</span> <strong>${escapeHtml(s.driverNick)}</strong></span>
              <span class="standings-total-pts">${Number(s.totalPoints || 0)} PTS</span>
            </div>
            <div class="roster-mobile-grid">
              <span><strong>Clan</strong>${escapeHtml(s.teamOrClan || 'SOLO')}</span>
              <span><strong>Record</strong>${Number(s.roundsRaced || 0)} R • ${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</span>
              <span><strong>Machine</strong>${escapeHtml(s.primaryCar || '-')}</span>
              <span><strong>Bonus</strong>${escapeHtml(s.bonusPoints > 0 ? ('+' + s.bonusPoints) : String(s.bonusPoints || 0))}</span>
            </div>
          </div>
        `;
      }).join('');

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(tbodyEl, pilotsMap);
        px.hydratePilotAvatars(mobileEl, pilotsMap);
      }
    }

    function renderRoundsCards() {
      if (!document.body.contains(roundsEl)) return;
      const rounds = leagueState.rounds || [];
      const results = leagueState.results || [];
      if (!rounds.length) {
        roundsEl.innerHTML = '<div class="roster-empty">No Khandestine League race rounds configured yet.</div>';
        return;
      }

      const px = window.WotanParallaxStudio;
      const roundPilotsMap = {};

      roundsEl.innerHTML = rounds.map(r => {
        const roundResults = results
          .filter(res => res.roundId === r.roundId)
          .sort((a, b) => (a.position || 999) - (b.position || 999));
        const resTable = roundResults.length
          ? `
            <div class="roster-table-wrap" style="margin-top:6px;">
              <table class="roster-table">
                <thead><tr><th>POS</th><th>DRIVER</th><th>CAR</th><th>PTS</th><th>BONUS</th><th>TOTAL</th><th>STATUS</th></tr></thead>
                <tbody>
                  ${roundResults.map((rr, idx) => {
                    const rk = `st_rnd_${r.roundId}_${idx}`;
                    const p = enrichLeaguePilot(rr);
                    roundPilotsMap[rk] = p;
                    const badgeHtml = px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(p, rk) : '';
                    return `
                    <tr>
                      <td>#${Number(rr.position || 0)}</td>
                      <td><div class="roster-nick-wrap">${badgeHtml}<strong>${escapeHtml(rr.driverNick)}</strong>${rr.teamOrClan ? ' <small>(' + escapeHtml(rr.teamOrClan) + ')</small>' : ''}</div></td>
                      <td>${escapeHtml(rr.primaryCar || '-')}</td>
                      <td>${Number(rr.points || 0)}</td>
                      <td>${Number(rr.bonusPoints || 0)}</td>
                      <td><strong>${Number(rr.totalPoints || 0)}</strong></td>
                      <td>${escapeHtml(rr.status || 'FINISHED')}</td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `
          : '<div class="roster-empty" style="padding:10px;">Results pending publication.</div>';

        return `
          <article class="round-card">
            <div class="round-card-head">
              <div>
                <div class="codex-tile-kicker">ROUND ${Number(r.roundNum)} // ${escapeHtml(r.season || 'SEASON 2027')}</div>
                <h3 class="book-chapter-title" style="margin-top:4px;">${escapeHtml(r.title)}</h3>
              </div>
              <span class="round-status-pill ${escapeHtml(r.status || 'SCHEDULED')}">${escapeHtml(r.status || 'SCHEDULED')}</span>
            </div>
            <div class="round-meta-grid">
              <div class="round-meta-box">
                <span class="round-meta-label">LOCATION (KHAN)</span>
                <strong>${escapeHtml(r.khanLocation || '-')}</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">TOTAL PARTICIPANTS</span>
                <strong>${Number(r.totalParticipants || 0)} Drivers</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">DATE / UTC</span>
                <strong>${escapeHtml(r.raceDate || 'TBA')}</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">FORMAT</span>
                <strong>${escapeHtml(r.format || 'POINTS // KHAN')}</strong>
              </div>
            </div>
            ${r.notes ? `<p class="book-chapter-story" style="font-size:0.82rem;">${escapeHtml(r.notes)}</p>` : ''}
            ${resTable}
          </article>
        `;
      }).join('');

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(roundsEl, roundPilotsMap);
      }
    }

    if (searchEl) searchEl.addEventListener('input', renderStandingsRows);

    (async () => {
      const [lData, rData] = await Promise.all([
        fetchLeagueData(),
        fetchEventRosterList('league2027')
      ]);
      const rosterByNick = {};
      ((rData && rData.entries) || []).forEach(ent => {
        const nk = String(ent.nickname || '').trim().toLowerCase();
        if (nk) rosterByNick[nk] = ent;
      });
      if (lData && lData.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(lData.parallaxRig);
      } else if (rData && rData.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(rData.parallaxRig);
      }
      leagueState = Object.assign({}, lData, { rosterByNick });

      const sRounds = document.getElementById('stTotalRounds');
      const sDrivers = document.getElementById('stRankedDrivers');
      const sPeak = document.getElementById('stPeakParticipants');
      const sReg = document.getElementById('stRegisteredRoster');
      if (sRounds && document.body.contains(sRounds)) sRounds.textContent = String((lData.rounds || []).length);
      if (sDrivers && document.body.contains(sDrivers)) sDrivers.textContent = String((lData.standings || []).length);
      if (sPeak && document.body.contains(sPeak)) sPeak.textContent = String((lData.summary && lData.summary.peakParticipants) || 0);
      if (sReg && document.body.contains(sReg)) sReg.textContent = String((rData && rData.totalDrivers) || (rData && rData.entries && rData.entries.length) || 0);

      if (hintEl && document.body.contains(hintEl) && lData.legacyBackend) {
        hintEl.innerHTML = `<div class="status-banner show info" style="margin-bottom:14px;">Apps Script Web App v3 update required on Google Apps Script to activate live League Standings sheets (owner can verify in /admin/).</div>`;
      }

      renderStandingsRows();
      renderRoundsCards();
    })();

    mountCommunityWidget('khandestine-standings');
  }

  function renderPeakSquadPage(appEl) {
    const ev = cfg.EVENTS && cfg.EVENTS.league2027;
    const root = getRootPrefix();
    const linkBase = window.location.protocol.startsWith('http') ? '/' : root;
    const art = (ev && ev.headerArt) || 'assets/header_league2027.jpg';
    const logo = (ev && ev.logo) || 'assets/logo_khan.svg';
    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('league2027', root)}
        <header class="hero-card peak-squad-hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${art}')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap"><img src="${root}${logo}" alt="Peak Squad"></div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>PEAK SQUAD // CREW LEAGUE</span></div>
              <h1 class="hero-title">PEAK <span class="accent">SQUAD</span></h1>
              <p class="hero-sub">Season Points Based with Khandestine Runs</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <div class="peak-squad-layout">
          <section class="hud-card peak-squad-panel mobile-collapsible-card mobile-collapsed" aria-label="Peak Squad Format">
            <div class="hud-card-header mobile-collapsible-header"><span><span class="hud-header-accent">03 //</span> PEAK SQUAD FORMAT</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-controls="peakSquadFormatBody" aria-label="Expand Peak Squad Format"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body" id="peakSquadFormatBody">
              <p class="peak-squad-format-copy">Each platoon has 10 crew members: 5 starters and 5 reserves. A crew adds another platoon for each additional 10 members. Peak Squad uses the same Khandestine runs. The three highest driver scores from each crew count toward its stage total.</p>
              <div class="card-action-row peak-squad-actions">
                <button type="button" id="peakSquadRulesBtn" class="submit-btn reg-submit-inside">READ FULL RULES &gt;&gt;&gt;</button>
                <a class="submit-btn card-action-link" href="${linkBase}register/league/khandestine/?division=peak">OPEN REGISTRATION &gt;&gt;&gt;</a>
              </div>
            </div>
          </section>
          <section class="hud-card peak-squad-panel mobile-collapsible-card mobile-collapsed" aria-label="Peak Squad Information">
            <div class="hud-card-header mobile-collapsible-header"><span>PEAK SQUAD INFORMATION</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-controls="peakSquadInfoBody" aria-label="Expand Peak Squad Information"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body peak-squad-info-body" id="peakSquadInfoBody">
              <section class="stats-strip" aria-label="Peak Squad Standings">
                <div class="stat-pill"><span class="stat-label">CREWS</span><span class="stat-val" id="peakCrewCount">0</span></div>
                <div class="stat-pill"><span class="stat-label">PLATOONS</span><span class="stat-val" id="peakPlatoonCount">0</span></div>
                <div class="stat-pill"><span class="stat-label">CREW RACERS</span><span class="stat-val" id="peakMemberCount">0</span></div>
                <div class="stat-pill"><span class="stat-label">ROUNDS SCORED</span><span class="stat-val" id="peakRoundsCount">0</span></div>
              </section>
            </div>
          </section>
        </div>
        <div class="peak-squad-tables">
          <section class="hud-card peak-squad-panel peak-squad-wide mobile-collapsible-card mobile-collapsed" aria-label="Peak Squad Crew Standings">
            <div class="hud-card-header mobile-collapsible-header"><span><span class="hud-header-accent">01 //</span> PEAK SQUAD CREW STANDINGS</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-controls="peakSquadTableBody" aria-label="Expand Peak Squad Crew Standings"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body" id="peakSquadTableBody"><div class="roster-table-wrap peak-squad-table-wrap">
              <table class="roster-table standings-table"><thead><tr><th>POS</th><th>CREW</th><th>PLATOONS</th><th>MEMBERS</th><th>ROUNDS</th><th>PEAK POINTS</th></tr></thead>
              <tbody id="peakSquadRows"><tr><td colspan="6" class="roster-empty">Loading Peak Squad standings...</td></tr></tbody></table>
            </div></div>
          </section>
          <section class="hud-card peak-squad-panel peak-squad-wide mobile-collapsible-card mobile-collapsed" aria-label="Peak Squad Past Winners">
            <div class="hud-card-header mobile-collapsible-header"><span><span class="hud-header-accent">02 //</span> PEAK SQUAD PAST WINNERS</span><button type="button" class="mobile-collapse-toggle" aria-expanded="false" aria-controls="peakWinnerTableBody" aria-label="Expand Peak Squad Past Winners"><svg class="mobile-collapse-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
            <div class="hud-card-body" id="peakWinnerTableBody"><div class="roster-table-wrap peak-squad-table-wrap">
              <table class="roster-table standings-table"><thead><tr><th>SEASON</th><th>CREW</th><th>WINNER</th><th>DATE</th></tr></thead>
              <tbody id="peakWinnerRows"><tr><td colspan="4" class="roster-empty">Loading Peak Squad winners...</td></tr></tbody></table>
            </div></div>
          </section>
        </div>
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();
    const peakViewport = window.matchMedia('(max-width: 760px)');
    const peakFrames = Array.from(appEl.querySelectorAll('.peak-squad-panel'));
    const syncPeakFrameCollapse = () => {
      peakFrames.forEach(frame => {
        const toggle = frame.querySelector('.mobile-collapse-toggle');
        const collapsed = peakViewport.matches || isSamsungForcedMobile();
        frame.classList.toggle('mobile-collapsed', collapsed);
        if (toggle) {
          toggle.setAttribute('aria-expanded', String(!collapsed));
          toggle.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Collapse ') + (frame.getAttribute('aria-label') || 'section'));
        }
      });
    };
    peakFrames.forEach(frame => {
      const toggle = frame.querySelector('.mobile-collapse-toggle');
      if (!toggle) return;
      toggle.addEventListener('click', () => {
        const expanded = frame.classList.toggle('mobile-collapsed') === false;
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.setAttribute('aria-label', (expanded ? 'Collapse ' : 'Expand ') + (frame.getAttribute('aria-label') || 'section'));
      });
    });
    syncPeakFrameCollapse();
    peakViewport.addEventListener('change', syncPeakFrameCollapse);
    const peakRulesButton = document.getElementById('peakSquadRulesBtn');
    if (peakRulesButton) {
      const peakRulesConfig = Object.assign({}, ev, { fullRulesHtml: `
        <div class="rules-doc">
          <div class="rules-doc-hero"><h3>PEAK SQUAD</h3><p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p><p class="rules-doc-sub">KHANDESTINE LEAGUE • SQUAD POINTS</p></div>
          <section class="rules-doc-sec"><h4>CREW PLATOONS</h4><p>Each platoon contains ten registered crew members: five starters and five reserves. When a crew registers more than ten members, an additional platoon is formed, following the same 5 starter / 5 reserve structure.</p></section>
          <section class="rules-doc-sec"><h4>STAGE SCORING</h4><p>Peak Squad runs within the Khandestine stages and uses the same circuits and lap counts. For each stage, the crew’s three highest-scoring driver results are added to its Peak Squad total.</p><p>Driver points follow the Khandestine Formula 1 scale: 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 for positions one through ten. Crew standings accumulate those three results across the season.</p></section>
        </div>` });
      peakRulesButton.addEventListener('click', () => openRulesModal(peakRulesConfig, linkBase + 'peak_squad/'));
    }
    const tbody = document.getElementById('peakSquadRows');
    const winnersBody = document.getElementById('peakWinnerRows');
    const formatPeakWinnerDate = value => {
      const date = value ? new Date(value) : null;
      return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', { day:'2-digit', month:'2-digit', year:'numeric', timeZone:'UTC' }) : '—';
    };
    fetchLeagueData().then(data => {
      if (!document.body.contains(tbody)) return;
      const crews = Array.isArray(data.peakStandings) ? data.peakStandings : [];
      document.getElementById('peakCrewCount').textContent = crews.length;
      document.getElementById('peakPlatoonCount').textContent = crews.reduce((n, crew) => n + Number(crew.platoons || 0), 0);
      document.getElementById('peakMemberCount').textContent = crews.reduce((n, crew) => n + Number(crew.memberCount || 0), 0);
      document.getElementById('peakRoundsCount').textContent = crews.reduce((n, crew) => n + Number(crew.roundsScored || 0), 0);
      tbody.innerHTML = crews.length ? crews.map((crew, index) => `<tr><td>${index + 1}</td><td><strong>${escapeHtml(crew.crewName || '—')}</strong></td><td>${Number(crew.platoons || 0)}</td><td>${Number(crew.memberCount || 0)}</td><td>${Number(crew.roundsScored || 0)}</td><td><strong>${Number(crew.totalPoints || 0)}</strong></td></tr>`).join('') : '<tr><td colspan="6" class="roster-empty">No Peak Squad results recorded yet.</td></tr>';
    });
    fetchInfamousBook('peak-squad').then(data => {
      if (!document.body.contains(winnersBody)) return;
      const entries = data && Array.isArray(data.entries) ? data.entries : [];
      winnersBody.innerHTML = entries.length ? entries.map(entry => `<tr><td>${escapeHtml(entry.season || ('Season ' + Number(entry.chapterNum || 1)))}</td><td><strong>${escapeHtml(entry.crewName || entry.teamName || '—')}</strong></td><td>${escapeHtml(entry.driverNick || entry.title || '—')}</td><td>${escapeHtml(formatPeakWinnerDate(entry.updatedAt || ''))}</td></tr>`).join('') : '<tr><td colspan="4" class="roster-empty">No Peak Squad winners recorded yet.</td></tr>';
    }).catch(() => { if (winnersBody) winnersBody.innerHTML = '<tr><td colspan="4" class="roster-empty">Peak Squad winners are unavailable.</td></tr>'; });
  }

  function getVaultPageCtx() {
    return {
      cfg: cfg,
      vaultState: vaultState,
      OWNER_ADMIN_EMAIL: OWNER_ADMIN_EMAIL,
      getRootPrefix: getRootPrefix,
      getApiUrl: getApiUrl,
      escapeHtml: escapeHtml,
      renderNav: renderNav,
      renderFooter: renderFooter,
      renderHeaderAuthSlot: renderHeaderAuthSlot,
      onAuthChange: onAuthChange,
      clearSession: clearSession,
      openAuthModal: openAuthModal,
      openNicknameModal: openNicknameModal,
      startGoogleSignInFlow: startGoogleSignInFlow,
      startGitHubSignInFlow: startGitHubSignInFlow,
      apiPostAction: apiPostAction,
      fetchLeagueData: fetchLeagueData,
      fetchInfamousBook: fetchInfamousBook,
      fetchDvdsConfig: fetchDvdsConfig,
      fetchEventRosterList: fetchEventRosterList,
      extractYouTubeId: extractYouTubeId,
      isOwnerAdmin: isOwnerAdmin,
      getDisplayNick: getDisplayNick,
      saveStoredSession: saveStoredSession,
      requireAuthenticatedUser: requireAuthenticatedUser,
      getEloMeta: getEloMeta,
      renderEloBadge: renderEloBadge,
      renderItemTags: renderItemTags,
      formatRelativeTime: formatRelativeTime,
      getHomeHref: getHomeHref,
      renderCommunitySection: renderCommunitySection,
      mountCommunityWidget: mountCommunityWidget
    };
  }

  window.WotanApp = {
    openAuthModal: openAuthModal,
    openRegisterModal: (pendingFn, customDesc) => openAuthModal(pendingFn, customDesc, { mode: 'register' }),
    openNicknameModal: openNicknameModal,
    apiPostAction: apiPostAction,
    saveStoredSession: saveStoredSession,
    getVaultState: () => vaultState,
    getDisplayNick: getDisplayNick,
    resolveCountryCode: resolveCountryCode,
    renderFlagDot: renderFlagDot
  };

  let vaultScriptPromise = null;
  function ensureVaultModule() {
    if (window.WotanVaultPages && typeof window.WotanVaultPages.renderRegAuthSlide === 'function') {
      return Promise.resolve(window.WotanVaultPages);
    }
    if (vaultScriptPromise) return vaultScriptPromise;
    vaultScriptPromise = new Promise((resolve, reject) => {
      const root = getRootPrefix();
      const s = document.createElement('script');
      s.src = root + 'js/app_vault.js?v=20261215mob1';
      s.onload = () => {
        if (window.WotanVaultPages && typeof window.WotanVaultPages.renderRegAuthSlide === 'function') resolve(window.WotanVaultPages);
        else {
          vaultScriptPromise = null;
          reject(new Error('Pilot Vault script loaded without exporting WotanVaultPages.'));
        }
      };
      s.onerror = () => {
        vaultScriptPromise = null;
        reject(new Error('Failed to load Pilot Vault module.'));
      };
      document.head.appendChild(s);
    });
    return vaultScriptPromise;
  }

  function mountVaultPage(fnName, appEl, extraArg) {
    const invoke = () => {
      if (window.WotanVaultPages && typeof window.WotanVaultPages[fnName] === 'function') {
        window.WotanVaultPages[fnName](appEl, getVaultPageCtx(), extraArg);
        appEl.querySelectorAll('.hero-card:not(.home-hero-card)').forEach(ensureSharedHomeHeroComposition);
        if (document.body.dataset.page !== 'admin') {
          const cachedRig = window.WotanParallaxRigConfig || {};
          applyHomeHeroConfigToPage(cachedRig.homepageHero || window.WotanHomeHeroConfig);
          applyPageHeaderAssetsToPage(cachedRig);
        }
        renderHeaderAuthSlot();
        return true;
      }
      return false;
    };
    if (invoke()) return;
    ensureVaultModule().then(invoke).catch(() => {
      const root = getRootPrefix();
      appEl.innerHTML = `<div class="page-shell">${renderNav('', root)}<div class="status-banner show error">Failed to load Pilot Vault module.</div>${renderFooter(root)}</div>`;
    });
  }

  function render404Page(appEl) {
    mountVaultPage('render404Page', appEl);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (window.location.protocol.startsWith('http') && /\/index\.html$/i.test(window.location.pathname)) {
      window.history.replaceState(null, '', window.location.pathname.replace(/index\.html$/i, '') + window.location.search + window.location.hash);
    }
    window.addEventListener('storage', ev => {
      if (ev.key === PARALLAX_RIG_CACHE_KEY && ev.newValue) {
        try {
          const rig = JSON.parse(ev.newValue);
          window.WotanParallaxRigRevision += 1;
          window.WotanParallaxRigConfig = rig;
          if (window.WotanParallaxStudio) window.WotanParallaxStudio.setRigConfig(rig);
          applyPageHeaderAssetsToPage(rig);
          if (rig.homepageHero) {
            window.WotanHomeHeroConfig = rig.homepageHero;
            window.WotanHomeHeroConfigRevision += 1;
            cacheHomeHeroConfig(rig.homepageHero);
            applyHomeHeroConfigToPage(rig.homepageHero);
          }
        } catch (_) {}
      }
      if (ev.key === HOME_HERO_CACHE_KEY && ev.newValue) {
        try {
          window.WotanHomeHeroConfig = JSON.parse(ev.newValue);
          window.WotanHomeHeroConfigRevision += 1;
          applyHomeHeroConfigToPage(window.WotanHomeHeroConfig);
        } catch (_) {}
      }
      if (ev.key === SESSION_KEY) {
        loadStoredSession();
        notifyAuthChange();
        if (vaultState.user) {
          const authModal = document.getElementById('wotanAuthModal');
          if (authModal) authModal.classList.remove('open');
          if (vaultState.user.needsNickname && !isRegisteredSessionUser(vaultState.user)) openNicknameModal(null, { auto: true });
          else runPendingAuthAction();
        }
      }
    });
    loadStoredSession();
    const appEl = document.getElementById('app');
    if (!appEl) return;
    if (window.WotanParallaxRigConfig && window.WotanParallaxStudio) {
      window.WotanParallaxStudio.setRigConfig(window.WotanParallaxRigConfig);
    }
    const pageType = document.body.dataset.page || 'event';
    if (pageType === 'home') renderHome(appEl);
    else if (pageType === 'goat-cup') mountVaultPage('renderGoatCupPage', appEl);
    else if (pageType === 'goat-rules') renderGoatRulesPage(appEl);
    else if (pageType === 'league-2027') mountVaultPage('renderLeague2027Page', appEl);
    else if (pageType === 'peak-squad') renderPeakSquadPage(appEl);
    else if (pageType === 'past-winners-bayview' || pageType === 'infamous-bayview') renderPastWinnersPage(appEl, 'bayview');
    else if (pageType === 'past-winners-rockport' || pageType === 'infamous-rockport') renderPastWinnersPage(appEl, 'rockport');
    else if (pageType === 'past-winners-khandestine') renderPastWinnersPage(appEl, 'khandestine');
    else if (pageType === 'standings' && new URLSearchParams(window.location.search).get('division') === 'peak') {
      const pageRoot = window.location.protocol.startsWith('http') ? '/' : getRootPrefix();
      window.location.replace(pageRoot + 'peak_squad/');
    }
    else if (pageType === 'standings') renderStandingsPage(appEl);
    else if (pageType === 'admin') mountVaultPage('renderAdminPage', appEl);
    else if ((pageType === 'reward' || pageType === 'save-editor') && (window.WotanRewardPage || window.WotanSaveRewardPage)) (window.WotanRewardPage || window.WotanSaveRewardPage).render(appEl, { root:getRootPrefix(), renderNav:renderNav, renderFooter:renderFooter });
    else if (pageType === 'dvds') renderDvdsPage(appEl);
    else if (pageType === 'magazines') renderMagazinesPage(appEl);
    else if (pageType === 'bvtv') renderBvtvPage(appEl);
    else if (pageType === 'community' && window.WotanCommunityPage) window.WotanCommunityPage.render(appEl, { root:getRootPrefix(), renderNav:renderNav, renderFooter:renderFooter });
    else if (pageType === 'socials') renderSocialsPage(appEl);
    else if (pageType === 'suggestions') renderSuggestionsPage(appEl);
    else if (pageType === 'profile') mountVaultPage('renderProfilePage', appEl);
    else if (pageType === 'inventory') mountVaultPage('renderInventoryPage', appEl);
    else if (pageType === '404') render404Page(appEl);
    else {
      const params = new URLSearchParams(window.location.search);
      const key = document.body.dataset.event || params.get('event') || 'bayview';
      renderEventPage(appEl, key);
    }
    if (pageType !== 'home') appEl.querySelectorAll('.hero-card:not(.home-hero-card)').forEach(ensureSharedHomeHeroComposition);
    const vaultRenderedPage = ['goat-cup','league-2027','admin','profile','inventory','404'].includes(pageType);
    if (!vaultRenderedPage) {
      const cachedRig = window.WotanParallaxRigConfig || {};
      applyHomeHeroConfigToPage(cachedRig.homepageHero || window.WotanHomeHeroConfig);
      applyPageHeaderAssetsToPage(cachedRig);
    }
    renderHeaderAuthSlot();
    if (pageType !== 'admin') {
      let refreshPending = false;
      const refreshSavedHero = async () => {
        if (refreshPending || document.visibilityState === 'hidden') return;
        refreshPending = true;
        const revisionAtFetch = Number(window.WotanHomeHeroConfigRevision || 0);
        try {
          const query = new URLSearchParams({ action:'parallaxRig', _:String(Date.now()) });
          const response = await fetch(getApiUrl() + '?' + query.toString(),{cache:'no-store'});
          const data = await response.json();
          if (data && data.ok && data.parallaxRig) {
            cacheParallaxRigConfig(data.parallaxRig);
            applyPageHeaderAssetsToPage(data.parallaxRig);
          }
          const config = data && data.ok && data.parallaxRig && data.parallaxRig.homepageHero;
          if (config && Number(window.WotanHomeHeroConfigRevision || 0) === revisionAtFetch) {
            window.WotanHomeHeroConfig = config;
            cacheHomeHeroConfig(config);
            applyHomeHeroConfigToPage(config);
          }
        } catch (_) {}
        finally { refreshPending = false; }
      };
      window.addEventListener('focus',refreshSavedHero);
      document.addEventListener('visibilitychange',() => { if (document.visibilityState === 'visible') refreshSavedHero(); });
      refreshSavedHero();
    }
    syncVaultFromServer();
  });
})();
