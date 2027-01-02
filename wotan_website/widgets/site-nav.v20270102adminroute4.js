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
      #wotanGlobalFixedNav.top-nav,
      .top-nav {
        position: fixed !important;
        top: var(--top-gap) !important;
        left: 50% !important;
        transform: translate3d(-50%, 0, 999px) !important;
        width: min(1260px, calc(100% - 20px)) !important;
        z-index: 2147483000 !important;
        margin: 0 !important;
        border-radius: 12px !important;
        background: rgba(14, 15, 22, 0.96) !important;
        backdrop-filter: blur(12px) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55) !important;
      }
      .wotan-nav-spacer {
        height: calc(var(--wotan-nav-h, 66px) + var(--top-gap));
        width: 100%;
        pointer-events: none;
      }
      .nav-links .nav-pill-portal {
        display: none !important;
      }
      @media (max-width: 768px) {
        .nav-links .nav-pill-portal {
          display: inline-flex !important;
        }
      }
      .top-nav .wotan-fkeys-hint {
        flex: 0 0 auto;
        margin-left: 8px;
        padding: 4px 8px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 999px;
        background: transparent;
        color: rgba(255, 255, 255, 0.72);
        font: inherit;
        font-size: 10px;
        letter-spacing: 0.08em;
        white-space: nowrap;
        cursor: pointer;
      }
      .top-nav .wotan-fkeys-hint:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.5); }
      .wotan-fkeys-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483600;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.72);
      }
      .wotan-fkeys-overlay[hidden] { display: none !important; }
      .wotan-fkeys-panel {
        width: min(360px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        overflow: auto;
        padding: 20px 22px;
        border: 1px solid rgba(57, 255, 20, 0.45);
        border-radius: 14px;
        background: rgba(10, 12, 16, 0.97);
        color: #f2f2f2;
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.65);
        font-family: inherit;
      }
      .wotan-fkeys-title { font-size: 16px; letter-spacing: 0.22em; margin-bottom: 14px; }
      .wotan-fkeys-row {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 5px 0;
        font-size: 12px;
        letter-spacing: 0.12em;
      }
      .wotan-fkeys-row kbd {
        min-width: 38px;
        padding: 2px 6px;
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-bottom-width: 2px;
        border-radius: 6px;
        text-align: center;
        font: inherit;
        color: #9dff8c;
      }
      .wotan-fkeys-foot { margin-top: 14px; font-size: 10px; letter-spacing: 0.16em; color: rgba(255, 255, 255, 0.55); }
      @media (max-width: 768px) {
        .top-nav .wotan-fkeys-hint { display: none !important; }
      }
      /* topgap1: one vertical gap G on every page (owner 2027-01-01):
         page top margin -> header = header -> hero parallax =
         checkered separator -> next parallax/block = G.
         G is the measured Bayview Live header->hero gap: 20px desktop
         (shell pad 12 + spacer slack 8), 16px at <=640px (8 + 8). */
      :root { --top-gap: 20px; }
      @media (max-width: 640px) { :root { --top-gap: 16px; } }
      .page-shell:has(> .wotan-nav-spacer) {
        padding-top: calc(var(--top-gap) - 8px) !important;
      }
      .wotan-nav-spacer + * { margin-top: calc(var(--top-gap) - 8px) !important; }
      .page-shell > .wotan-nav-spacer + * { margin-top: 0 !important; }
      .checkered-strip { margin-bottom: 0 !important; }
      .checkered-strip + * { margin-top: var(--top-gap) !important; }
      /* Grid shells (battle_cards 24px / dead_invite 22px row gap, strip
         margin -12px): measured strip->next base is 22px / 20px with the
         strip track clamped at 0, so offset the next block from there. */
      .bc-shell > .checkered-strip { margin-bottom: -12px !important; }
      .bc-shell > .checkered-strip + * { margin-top: calc(var(--top-gap) - 22px) !important; }
      .di-shell > .checkered-strip { margin-bottom: -12px !important; }
      .di-shell > .checkered-strip + * { margin-top: calc(var(--top-gap) - 20px) !important; }
      /* admin: first card margin collapses through the workspace root. */
      #adminWorkspaceRoot > :first-child { margin-top: 0 !important; }
      /* community: first head margin collapses through its shell. */
      .community-shell > :first-child { margin-top: 0 !important; }
      /* khan mount carries its own 14px top margin instead of a shell. */
      #khanNavMount { margin-top: calc(var(--top-gap) - 8px) !important; }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  ensureDoomPillStyles();

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getHomeHref(root) {
    return window.location.protocol.startsWith('http') ? '/bayview_live/' : (root + 'bayview_live/index.html');
  }

  function readSession() {
    /* profileopen1: merge vault state and localStorage. Either side may
       hold only the user or only the token while the session restores;
       rejecting a user-only state made PROFILE refuse to open. ownerSync
       still requires a real token, so nothing owner-only runs on user alone. */
    let st = null, ls = null;
    if (window.WotanApp && typeof window.WotanApp.getVaultState === 'function') {
      try { st = window.WotanApp.getVaultState(); } catch (_) {}
    }
    try { ls = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}'); } catch (_) {}
    const token = String((st && st.sessionToken) || (ls && ls.sessionToken) || '');
    const user = (st && st.user) || (ls && ls.user) || null;
    return (token || user) ? { sessionToken: token, user: user } : null;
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
    if (effectiveKey === 'badges' || effectiveKey === 'achievements') effectiveKey = 'loot';
    if (isBayviewRoute) effectiveKey = 'bayview-live';

    const renderItemHtml = i => `
      <a class="nav-pill ${i.cls || ''} ${i.live ? 'live-pill' : ''} ${i.doom ? 'doom-nav-pill' : ''} ${i.infernal ? 'infernal-nav-pill' : ''} ${i.valhalla ? 'valhalla-nav-pill' : ''} ${effectiveKey === i.key ? 'active' : ''}" href="${i.href}"${i.navKey ? ` data-nav-key="${i.navKey}"` : ''}>
        ${(i.doom || i.infernal || i.valhalla) ? `<span class="doom-pill-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="doom-pill-label">${i.label}</span>` : `${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}`}
      </a>
    `;

    const session = readSession();
    if (session && session.user) markAdminOptOutIfOwner(session.user);
    const showKhanAdmin = Boolean(session && session.user && session.user.isAdmin);

    const itemsAfterPortal = [
      { key: 'bayview-live', navKey: 'bayview-live', label: 'HOME', href: linkBase + 'bayview_live/' },
      { key: 'loot', label: 'LOOT', href: linkBase + 'loot/' },
      { key: 'events', label: 'EVENTS', href: linkBase + 'events/' },
      { key: 'battle_cards', label: "CAR'ds", href: linkBase + 'battle_cards/' },
      { key: 'dead_invite', label: 'DEAD INVITE', href: linkBase + 'dead_invite/' },
      { key: 'goat-cup', label: 'GOAT', href: linkBase + 'goat_cup/' },
      { key: 'league2027', label: 'KHAN', href: linkBase + 'league/' },
      { key: 'doom', label: 'DOOM', href: linkBase + 'doom/', doom: true },
      ...(showKhanAdmin ? [{ key: 'khan', label: 'KHAN', href: linkBase + 'khan/' }] : []),
      { key: 'dvds', label: 'DVD', href: linkBase + 'dvds/' },
      { key: 'magazines', label: 'MAG', href: linkBase + 'magazines/' },
      { key: 'bvtv', label: 'LIVE', href: linkBase + 'bvtv/', live: true },
      ...((session && session.user) ? [] : [{ key: 'community', label: 'COMMUNITY', href: linkBase + 'community/' }]),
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
          ${itemsAfterPortal.map(renderItemHtml).join('')}
        </div>
        <div id="navAuthSlot" class="nav-auth-slot"></div>
      </nav>
      <div class="wotan-nav-spacer" aria-hidden="true"></div>
    `;
  }


  // navprof2: page app bundles re-render the auth slot with the old
  // profile dot + LOGOUT. Central guard: logged-in slot is PROFILE only,
  // and COMMUNITY never shows logged-in (owner 2027-01-01 20:32).
  let navProfGuardQueued = false;

  function navProfRestoreLoggedOut() {
    const slot = document.getElementById('navAuthSlot');
    if (slot && slot.querySelector('#navProfileBtn, .nav-profile-dot, #navLogoutBtn')) {
      slot.innerHTML = '<button type="button" id="navLoginBtn" class="nav-login-btn nav-login-ghost-btn">LOGIN</button>';
      const btn = document.getElementById('navLoginBtn');
      if (btn) btn.addEventListener('click', () => {
        if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
          window.WotanApp.openAuthModal(null, 'Sign in to Wotan Race.', { mode: 'login' });
        } else window.location.href = '/bayview_live/';
      });
    }
    const links = document.querySelector('.top-nav .nav-links');
    if (links && ![...links.querySelectorAll('.nav-pill')].some(a => a.textContent.trim() === 'COMMUNITY')) {
      const a = document.createElement('a');
      a.className = 'nav-pill';
      a.href = window.location.protocol.startsWith('http') ? '/community/' : ((window.__wotanNavRoot || '../') + 'community/');
      a.textContent = 'COMMUNITY';
      const linksPill = [...links.querySelectorAll('.nav-pill')].find(x => x.textContent.trim() === 'LINKS');
      links.insertBefore(a, linksPill || null);
    }
  }

  function navProfGuard() {
    const session = readSession();
    if (!session || !session.user) { navProfRestoreLoggedOut(); return; }
    document.querySelectorAll('.top-nav .nav-pill').forEach(a => {
      if (a.textContent.trim() === 'COMMUNITY') a.remove();
    });
    const slot = document.getElementById('navAuthSlot');
    if (!slot) return;
    if (slot.querySelector('#navProfileBtn') && !slot.querySelector('.nav-profile-dot, #navLogoutBtn, #navLoginBtn')) return;
    const nick = getDisplayNick(session.user);
    const href = window.location.protocol.startsWith('http') ? '/profile/' : ((window.__wotanNavRoot || '../') + 'profile/');
    slot.innerHTML = `<a id="navProfileBtn" class="nav-login-btn nav-logout-btn nav-profile-btn" href="${href}" aria-label="Open Pilot Profile (${escHtml(nick)})" title="${escHtml(nick)}">PROFILE</a>`;
  }
  function navProfGuardSoon() {
    if (navProfGuardQueued) return;
    navProfGuardQueued = true;
    requestAnimationFrame(() => { navProfGuardQueued = false; navProfGuard(); });
  }
  function navProfGuardInit() {
    if (window.__wotanNavProfGuardBound) return;
    window.__wotanNavProfGuardBound = true;
    navProfGuardSoon();
    new MutationObserver(navProfGuardSoon)
      .observe(document.documentElement, { childList: true, subtree: true });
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
      `;
      const loginBtn = document.getElementById('navLoginBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', () => {
          if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
            window.WotanApp.openAuthModal(null, 'Sign in to Wotan Race.', { mode: 'login' });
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
      <a id="navProfileBtn" class="nav-login-btn nav-logout-btn nav-profile-btn" href="${profileHref}" aria-label="Open Pilot Profile (${escHtml(nick)})" title="${escHtml(nick)}">PROFILE</a>
    `;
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
    if (pagePath === '/status/' || pagePath.startsWith('/status/')) {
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


  // ===== Internal profile popup (20261231profpop1) =====
  // Owner order 2026-12-31: after login, PROFILE is ALWAYS an overlay popup
  // over the current page (login-popup frame 1400x850), never a navigation.
  // Strategy: same-origin iframe of the real /profile/ page, so every tab /
  // function (friends, soul collector, settings, avatar, garage...) is the
  // complete current one with zero porting/duplication. The EXTERNAL player
  // profile (bayview_live/player-profile.js, other racers) is untouched;
  // only links that point at the OWN /profile/ are intercepted.
  const PROFPOP_TABS = ['info', 'spotify', 'garage', 'carcards', 'avatar',
    'tuning', 'doom', 'friends', 'soul-collector', 'notifications', 'photos'];
  let profPopSavedScroll = 0;
  let profPopPrevOverflow = '';
  let profPopSuppressPop = false;
  let profPopLoginWatch = null;

  function profPopNormalizeTab(raw) {
    let tab = String(raw || '').replace(/^#/, '').trim().toLowerCase();
    if (tab === 'settings' || tab === 'profile' || tab === '1') tab = 'info';
    if (tab === 'soul' || tab === 'soulcollector') tab = 'soul-collector';
    return PROFPOP_TABS.includes(tab) ? tab : '';
  }
  function profPopIsFrame() {
    // profpopfix1 (2027-01-02): ?profpop=1 alone does NOT mean we are inside
    // the popup iframe. The /profile/ deep link redirects the TOP page to
    // /bayview_live/?profpop=1; treating that page as a frame left the
    // PROFILE click unbound, so clicking PROFILE looped /profile/ ->
    // redirect -> nothing opened. Inside the popup we are a real iframe.
    let framed = false;
    try { framed = window.parent !== window; } catch (_) { framed = true; }
    return framed && /[?&]profpop=1(?:&|$)/.test(String(window.location.search || ''));
  }
  function profPopOverlayEl() { return document.getElementById('wotanProfPopOverlay'); }
  function profPopIsOpen() {
    const o = profPopOverlayEl();
    return Boolean(o && !o.hidden);
  }
  function profPopEnsureStyles() {
    if (document.getElementById('wotanProfPopStyle')) return;
    const style = document.createElement('style');
    style.id = 'wotanProfPopStyle';
    style.textContent = `
      .wotan-profpop-overlay{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--top-gap,20px) + var(--wotan-nav-h,66px) - 8px + var(--top-gap,20px));bottom:var(--top-gap,20px);width:min(1260px,calc(100% - 20px));z-index:2147482900;display:flex;align-items:stretch;justify-content:center;padding:0;background:rgba(10,12,18,.42);backdrop-filter:blur(8px) saturate(1.15);-webkit-backdrop-filter:blur(8px) saturate(1.15);border-radius:14px}
      .wotan-profpop-overlay[hidden]{display:none!important}
      .wotan-profpop-frame{box-sizing:border-box;position:relative;width:100%;max-width:100%;height:100%;max-height:100%;border:1px solid rgba(255,255,255,.14);border-radius:14px;background:linear-gradient(90deg,rgba(17,18,23,.92) calc(100% - 25px),rgba(11,13,18,.92));box-shadow:0 24px 80px rgba(0,0,0,.55),inset -1px 0 0 rgba(57,255,20,.14);overflow:hidden;padding-right:25px}
      .wotan-profpop-frame iframe{display:block;width:100%;height:100%;border:0;background:#111217;border-radius:13px 0 0 13px}
      .wotan-profpop-overlay{scrollbar-width:thin;scrollbar-color:#c4001d #0b0d12}
      .wotan-profpop-overlay::-webkit-scrollbar{width:10px;height:10px}
      .wotan-profpop-overlay::-webkit-scrollbar-track{background:#0b0d12;border-radius:99px;margin:14px 0}
      .wotan-profpop-overlay::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ff1a2e,#7a0010 60%,#1d5c10);border-radius:99px;border:2px solid #0b0d12}
      .wotan-profpop-overlay::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#39ff14,#0f7a1e);box-shadow:0 0 12px rgba(57,255,20,.8)}
      .wotan-profpop-close{position:absolute;top:10px;right:10px;z-index:2;width:40px;height:40px;border:1px solid rgba(255,255,255,.28);border-radius:10px;background:rgba(10,12,16,.88);color:#fff;font-size:22px;line-height:1;cursor:pointer}
      .wotan-profpop-close:hover{border-color:#39ff14;color:#39ff14}
      .wotan-profpop-logout{position:absolute;top:10px;right:58px;z-index:2;height:40px;padding:0 16px;border:1px solid rgba(255,45,45,.75);border-radius:10px;background:rgba(24,6,10,.92);color:#ff5a5a;font:inherit;font-size:12px;font-weight:800;letter-spacing:.14em;cursor:pointer}
      .wotan-profpop-logout:hover{border-color:#ff2d2d;color:#fff;background:rgba(60,8,16,.95)}
      @media(max-width:640px){.wotan-profpop-overlay{width:calc(100% - 20px)}.wotan-profpop-frame{width:100%;max-width:100%;height:100%;max-height:100%}}
    `;
    (document.head || document.documentElement).appendChild(style);
  }
  function profPopSwitchTab(tab) {
    tab = profPopNormalizeTab(tab);
    if (!tab) return;
    const frame = document.getElementById('wotanProfPopFrame');
    const win = frame && frame.contentWindow;
    if (!win) return;
    try {
      const doc = win.document;
      const btn = doc.querySelector('[data-prof-tab="' + tab + '"]');
      if (btn) { btn.click(); return; }
      // Hash-only tabs (soul-collector/doom/photos): vault reads the hash
      // on load only. NOTE data-altar-open-tab enters the altar fullscreen,
      // it does not switch tabs, so never click it for #soul-collector.
      if (String(win.location.hash || '') !== '#' + tab) {
        frame.src = '/profile/?profpop=1#' + tab;
      }
    } catch (_) {
      frame.src = '/profile/?profpop=1#' + tab;
    }
  }
  function profPopWireFrame(frame) {
    frame.addEventListener('load', () => {
      try {
        const win = frame.contentWindow;
        const doc = win.document;
        if (!/\/profile(?:\/index\.html)?\/?$/.test(win.location.pathname)) return;
        // Clean frame: hide the duplicated site nav inside the popup only.
        // All profile content/tabs stay.
        const st = doc.createElement('style');
        st.textContent = '.top-nav,#wotanGlobalFixedNav,.wotan-nav-spacer{display:none!important}' +
          'html{scrollbar-width:thin;scrollbar-color:#c4001d #0b0d12}' +
          '::-webkit-scrollbar{width:10px;height:10px}' +
          '::-webkit-scrollbar-track{background:linear-gradient(180deg,#0b0d12,#14161d 50%,#0b0d12);border-radius:99px;margin:14px 0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.05)}' +
          '::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ff1a2e,#8f0014 55%,#14540c 115%);border-radius:99px;border:2px solid #0b0d12;box-shadow:0 0 8px rgba(225,6,0,.55)}' +
          '::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#39ff14,#0f7a1e 70%,#ff1a2e 130%);box-shadow:0 0 14px rgba(57,255,20,.85)}' +
          '::-webkit-scrollbar-corner{background:#0b0d12}';
        (doc.head || doc.documentElement).appendChild(st);
        doc.addEventListener('click', event => {
          const a = event.target && event.target.closest ? event.target.closest('a[href]') : null;
          if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
          let url;
          try { url = new URL(a.getAttribute('href'), win.location.href); } catch (_) { return; }
          if (url.origin !== window.location.origin) return;
          if (/^\/profile(?:\/index\.html)?\/?$/.test(url.pathname)) {
            event.preventDefault();
            profPopSwitchTab(url.hash);
            return;
          }
          // Leaving the profile (inventory, garage...): close the popup and
          // navigate the real page, never trap the destination in the frame.
          event.preventDefault();
          profPopClose();
          window.location.href = url.pathname + url.search + url.hash;
        }, true);
        doc.addEventListener('keydown', event => {
          if (event.key === 'Escape') { event.preventDefault(); profPopClose(); }
          else if (event.key === 'F1') { event.preventDefault(); profPopClose(); }
          else if (event.key === 'F4') { event.preventDefault(); profPopSwitchTab('friends'); }
        }, true);
      } catch (_) { /* same-origin expected; never break the host page */ }
    });
  }
  function profPopPlaceBelowHeader(overlay) {
    // Owner 2027-01-01 21:13: popup never covers the header — same
    // width as the header, below it with a gap, light glass behind.
    try {
      const nav = document.getElementById('wotanGlobalFixedNav') || document.querySelector('.top-nav');
      if (!nav) return;
      const rect = nav.getBoundingClientRect();
      const tokenGap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-gap'));
      const gap = Number.isFinite(tokenGap) && tokenGap > 0 ? tokenGap : (window.innerWidth <= 640 ? 16 : 20);
      overlay.style.left = rect.left + 'px';
      overlay.style.transform = 'none';
      overlay.style.width = rect.width + 'px';
      overlay.style.top = (rect.bottom + gap) + 'px';
      overlay.style.bottom = gap + 'px';
    } catch (_) {}
  }
  function profPopEnsureOverlay() {
    profPopEnsureStyles();
    let overlay = profPopOverlayEl();
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'wotanProfPopOverlay';
    overlay.className = 'wotan-profpop-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="wotan-profpop-frame" role="dialog" aria-modal="true" aria-label="Pilot Profile">' +
      '<button type="button" class="wotan-profpop-logout" title="Sign out">LOGOUT</button>' +
      '<button type="button" class="wotan-profpop-close" aria-label="Close profile">&times;</button>' +
      '<iframe id="wotanProfPopFrame" title="Pilot Profile" allowfullscreen></iframe></div>';
    overlay.addEventListener('click', event => {
      if (event.target === overlay) profPopClose();
    });
    overlay.querySelector('.wotan-profpop-close')
      .addEventListener('click', () => profPopClose());
    overlay.querySelector('.wotan-profpop-logout')
      .addEventListener('click', () => {
        try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
        try { if (window.WotanApp && typeof window.WotanApp.clearSession === 'function') window.WotanApp.clearSession(); } catch (_) {}
        profPopClose();
        navProfRestoreLoggedOut();
        window.location.reload();
        if (typeof window.__wotanNavRedraw === 'function') window.__wotanNavRedraw();
      });
    profPopWireFrame(overlay.querySelector('#wotanProfPopFrame'));
    document.body.appendChild(overlay);
    return overlay;
  }
  function profPopWatchLogin(tab) {
    if (profPopLoginWatch) return;
    const started = Date.now();
    profPopLoginWatch = setInterval(() => {
      if (readSession()) {
        clearInterval(profPopLoginWatch); profPopLoginWatch = null;
        profPopOpen(tab);
      } else if (Date.now() - started > 5 * 60 * 1000) {
        clearInterval(profPopLoginWatch); profPopLoginWatch = null;
      }
    }, 500);
  }
  window.WotanPopGeo = { apply: profPopPlaceBelowHeader };
  function profPopOpen(rawTab) {
    // adminroute1: opening the profile is the moment the admin session
    // is certainly restored; (re)run the owner sync here instead of
    // relying only on the one shot at page init.
    try { ownerSync(); } catch (_) {}
    const tab = profPopNormalizeTab(rawTab);
    if (profPopIsFrame()) { profPopSwitchTab(tab); return true; }
    if (!readSession()) {
      // Logged out: the current login popup (loginpop4), then the profile
      // popup opens by itself once the session exists.
      profPopWatchLogin(tab);
      fkeysRequireLogin('Sign in to open your profile.');
      return false;
    }
    const overlay = profPopEnsureOverlay();
    profPopPlaceBelowHeader(overlay);
    const frame = document.getElementById('wotanProfPopFrame');
    const wanted = '/profile/?profpop=1' + (tab ? '#' + tab : '');
    if (!profPopIsOpen()) {
      profPopSavedScroll = window.scrollY || window.pageYOffset || 0;
      profPopPrevOverflow = document.body.style.overflow || '';
      document.body.style.overflow = 'hidden';
      overlay.hidden = false;
      profPopPlaceBelowHeader(overlay);
      try {
        if (!window.history.state || !window.history.state.wotanProfPop) {
          window.history.pushState({ wotanProfPop: 1 }, '', window.location.href);
        }
      } catch (_) {}
    }
    let loaded = '';
    try { loaded = frame.contentWindow.location.pathname + frame.contentWindow.location.search; } catch (_) {}
    if (loaded !== '/profile/?profpop=1') frame.src = wanted;
    else if (tab) profPopSwitchTab(tab);
    const closeBtn = overlay.querySelector('.wotan-profpop-close');
    if (closeBtn) closeBtn.focus();
    return true;
  }
  function profPopClose(fromPopState) {
    const overlay = profPopOverlayEl();
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.style.overflow = profPopPrevOverflow;
    window.scrollTo(0, profPopSavedScroll);
    if (!fromPopState) {
      try {
        if (window.history.state && window.history.state.wotanProfPop) {
          profPopSuppressPop = true;
          window.history.back();
        }
      } catch (_) {}
    }
  }
  function profPopInit() {
    if (window.__wotanProfPopBound) return;
    window.__wotanProfPopBound = true;
    window.WotanProfilePopup = { open: profPopOpen, close: profPopClose, isOpen: profPopIsOpen };
    window.addEventListener('resize', () => { if (profPopIsOpen()) profPopPlaceBelowHeader(profPopOverlayEl()); });
    if (profPopIsFrame()) return; // inside the popup: real page, no nesting
    // Deep link /profile/#tab: land on the home base with the popup open;
    // closing returns to that base, no reload of the profile as a page.
    if (fkeysIsProfile()) {
      const tab = profPopNormalizeTab(window.location.hash);
      window.location.replace('/bayview_live/?profpop=' + (tab || '1'));
      return;
    }
    // Auto-open intent (?profpop=tab) from the deep-link redirect.
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has('profpop')) {
        const tab = profPopNormalizeTab(params.get('profpop'));
        params.delete('profpop');
        const qs = params.toString();
        window.history.replaceState(null, '',
          window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
        /* profileopen1: retry while the session restores async; a single
           60ms shot could land before readSession() saw the login. */
        setTimeout(() => profPopOpen(tab), 60);
        [700, 1800, 3500].forEach(ms => setTimeout(() => {
          if (!profPopIsOpen() && readSession()) profPopOpen(tab);
        }, ms));
      }
    } catch (_) {}
    window.addEventListener('popstate', () => {
      if (profPopSuppressPop) { profPopSuppressPop = false; return; }
      if (profPopIsOpen()) profPopClose(true);
    });
    // Every internal trigger: any link to the OWN /profile/ (nav PROFILE
    // dot/avatar/nick, /profile/#friends|soul|settings..., OPEN PROFILE
    // PAGE inside the external popup). Other racers' profiles never match
    // this path, so the external popup opens exactly as before.
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const a = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      let url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch (_) { return; }
      if (url.origin !== window.location.origin) return;
      if (!/^\/profile(?:\/index\.html)?\/?$/.test(url.pathname)) return;
      event.preventDefault();
      event.stopPropagation();
      profPopOpen(url.hash);
    }, true);
  }

  // ===== F1-F12 shortcuts (20261230fkeys1) =====
  const FKEYS_INTENT_KEY = 'wotan_fkeys_intent_v1';
  const FKEYS_LABELS = [
    ['F1', 'PROFILE'], ['F2', 'GARAGE'], ['F3', 'FIND RACER'], ['F4', 'FRIENDS'],
    ['F5', 'REFRESH LIVE'], ['F6', 'BAYVIEW LIVE'], ['F7', 'SCOREBOARD'],
    ['F8', 'EVENTS'], ['F9', 'DOOM'], ['F10', 'CEMETERY / ALTAR'],
    ['F11', 'FULLSCREEN'], ['F12', 'SHORTCUTS']
  ];

  function fkeysPath() {
    return String(window.location.pathname || '/').toLowerCase();
  }
  function fkeysIsEmbed() {
    try {
      if (window.parent !== window) return true;
    } catch (_) { return true; }
    return /[?&]embed=1(?:&|$)/.test(String(window.location.search || ''));
  }
  function fkeysIs3D() {
    if (/^\/(garage|cemetery|continental|editor)(?:\/|$)/.test(fkeysPath())) return true;
    if (document.body && document.body.classList &&
        (document.body.classList.contains('garage-page') || document.body.classList.contains('cemetery-page'))) return true;
    if (document.documentElement && document.documentElement.classList &&
        document.documentElement.classList.contains('altar-mode')) return true;
    return fkeysIsEmbed();
  }
  function fkeysIsHome() {
    const p = fkeysPath();
    return p === '/' || /^\/bayview_live(?:\/index\.html)?\/?$/.test(p);
  }
  function fkeysIsProfile() {
    return /^\/profile(?:\/index\.html)?\/?$/.test(fkeysPath());
  }
  function fkeysLoggedIn() {
    return Boolean(readSession());
  }
  function fkeysGo(path) {
    window.location.href = path;
  }
  function fkeysSetIntent(intent) {
    try { sessionStorage.setItem(FKEYS_INTENT_KEY, intent); } catch (_) {}
  }
  function fkeysPoll(fn, timeoutMs) {
    const started = Date.now();
    const tick = () => {
      if (fn()) return;
      if (Date.now() - started < (timeoutMs || 6000)) setTimeout(tick, 120);
    };
    tick();
  }
  function fkeysFocusSearch() {
    const input = document.getElementById('bvSearchInput');
    if (!input) return false;
    if (input.scrollIntoView) input.scrollIntoView({ block: 'center' });
    input.focus();
    if (input.select) input.select();
    return true;
  }
  function fkeysShowRanking() {
    const card = document.getElementById('bvRankingCard');
    if (!card) return false;
    const toggle = document.getElementById('bvRankingCollapseToggle');
    if (toggle && toggle.getAttribute('aria-expanded') === 'false') toggle.click();
    if (card.scrollIntoView) card.scrollIntoView({ block: 'start' });
    return true;
  }
  function fkeysOpenLogin(message) {
    if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
      window.WotanApp.openAuthModal(null, message, { mode: 'login' });
      return true;
    }
    return false;
  }
  function fkeysRequireLogin(message) {
    if (fkeysOpenLogin(message)) return;
    fkeysSetIntent('login');
    fkeysGo('/bayview_live/');
  }
  function fkeysConsumeIntent() {
    let intent = null;
    try {
      intent = sessionStorage.getItem(FKEYS_INTENT_KEY);
      if (intent) sessionStorage.removeItem(FKEYS_INTENT_KEY);
    } catch (_) {}
    if (!intent) return;
    if (intent === 'search') fkeysPoll(fkeysFocusSearch);
    else if (intent === 'ranking') fkeysPoll(fkeysShowRanking);
    else if (intent === 'login') {
      fkeysPoll(() => fkeysOpenLogin('Sign in to Wotan Race.'));
    }
  }
  function fkeysEnsureOverlay() {
    let overlay = document.getElementById('wotanFKeysOverlay');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'wotanFKeysOverlay';
    overlay.className = 'wotan-fkeys-overlay';
    overlay.hidden = true;
    const rows = FKEYS_LABELS.map(pair =>
      '<div class="wotan-fkeys-row"><kbd>' + pair[0] + '</kbd><span>' + pair[1] + '</span></div>').join('');
    overlay.innerHTML =
      '<div class="wotan-fkeys-panel" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">' +
      '<div class="wotan-fkeys-title">SHORTCUTS</div>' + rows +
      '<div class="wotan-fkeys-foot">ESC OR F12 TO CLOSE</div></div>';
    overlay.addEventListener('click', event => {
      if (event.target === overlay) fkeysCloseOverlay();
    });
    document.body.appendChild(overlay);
    return overlay;
  }
  function fkeysOverlayOpen() {
    const overlay = document.getElementById('wotanFKeysOverlay');
    return Boolean(overlay && !overlay.hidden);
  }
  function fkeysCloseOverlay() {
    const overlay = document.getElementById('wotanFKeysOverlay');
    if (overlay) overlay.hidden = true;
  }
  function fkeysToggleOverlay() {
    const overlay = fkeysEnsureOverlay();
    overlay.hidden = !overlay.hidden;
  }
  function fkeysToggleFullscreen() {
    try {
      let result = null;
      if (document.fullscreenElement) {
        result = document.exitFullscreen && document.exitFullscreen();
      } else if (document.documentElement && document.documentElement.requestFullscreen) {
        result = document.documentElement.requestFullscreen();
      }
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (_) {}
  }
  function fkeysIsTyping(event) {
    const check = el => {
      if (!el || el === document.body) return false;
      if (el.closest) {
        return Boolean(el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'));
      }
      const tag = String(el.tagName || '').toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
    };
    return check(event.target) || check(document.activeElement);
  }
  function fkeysHandle(event) {
    const key = String(event.key || '');
    if (key === 'Escape') {
      if (profPopIsOpen()) {
        event.preventDefault();
        event.stopPropagation();
        profPopClose();
        return;
      }
      if (!fkeysOverlayOpen()) return;
      event.preventDefault();
      event.stopPropagation();
      fkeysCloseOverlay();
      return;
    }
    if (!/^F(?:[1-9]|1[0-2])$/.test(key)) return;
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (fkeysIsTyping(event)) return;
    if (fkeysIs3D() && key !== 'F11' && key !== 'F12') return;
    event.preventDefault();
    event.stopPropagation();
    const loggedIn = fkeysLoggedIn();
    switch (key) {
      case 'F1':
        if (profPopIsOpen()) profPopClose();
        else profPopOpen('');
        break;
      case 'F2':
        if (loggedIn) fkeysGo('/garage/');
        else fkeysRequireLogin('Sign in to open the garage.');
        break;
      case 'F3':
        if (fkeysIsHome()) fkeysPoll(fkeysFocusSearch, 2000);
        else { fkeysSetIntent('search'); fkeysGo('/bayview_live/'); }
        break;
      case 'F4':
        profPopOpen('friends');
        break;
      case 'F5':
        if (typeof window.__wotanRefreshLive === 'function') {
          try {
            const result = window.__wotanRefreshLive();
            if (result && typeof result.catch === 'function') result.catch(() => {});
          } catch (_) {}
        }
        break;
      case 'F6':
        fkeysGo('/bayview_live/');
        break;
      case 'F7':
        if (fkeysIsHome()) fkeysPoll(fkeysShowRanking, 2000);
        else { fkeysSetIntent('ranking'); fkeysGo('/bayview_live/'); }
        break;
      case 'F8':
        fkeysGo('/events/');
        break;
      case 'F9':
        fkeysGo('/doom/');
        break;
      case 'F10':
        if (loggedIn) fkeysGo('/cemetery/?altar=1');
        else fkeysRequireLogin('Sign in to enter the cemetery.');
        break;
      case 'F11':
        fkeysToggleFullscreen();
        break;
      case 'F12':
        fkeysToggleOverlay();
        break;
    }
  }
  function initFKeys() {
    profPopInit();
    if (window.__wotanFKeysBound) return;
    window.__wotanFKeysBound = true;
    window.addEventListener('keydown', fkeysHandle, true);
    document.addEventListener('click', event => {
      const hint = event.target && event.target.closest ? event.target.closest('.wotan-fkeys-hint') : null;
      if (hint) fkeysToggleOverlay();
    });
    fkeysConsumeIntent();
  }

  function mount(target, activeKey, root) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return;
    const prefix = typeof root === 'string' ? root : '../';

    const draw = () => {
      el.innerHTML = `<div class="page-shell" style="padding-bottom:0;">${render(activeKey, prefix)}</div>`;
      const navEl = el.querySelector('.top-nav');
      if (navEl) {
        const oldFloating = document.getElementById('wotanGlobalFixedNav');
        if (oldFloating && oldFloating !== navEl) oldFloating.remove();
        navEl.id = 'wotanGlobalFixedNav';
        document.body.appendChild(navEl);
      }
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
      const syncNavH = () => {
        const n = document.getElementById('wotanGlobalFixedNav') || el.querySelector('.top-nav');
        if (n && n.offsetHeight) {
          document.documentElement.style.setProperty('--wotan-nav-h', (n.offsetHeight + 8) + 'px');
        }
      };
      syncNavH();
      if (!window.__wotanNavResizeBound) {
        window.__wotanNavResizeBound = true;
        window.addEventListener('resize', syncNavH);
      }
    };

    window.__wotanNavRoot = prefix;
    window.__wotanNavRedraw = draw;
    draw();
  }

  function pinTopNavToBody() {
    const navEl = document.querySelector('.top-nav');
    if (!navEl) return;
    if (navEl.parentElement !== document.body) {
      const oldFloating = document.getElementById('wotanGlobalFixedNav');
      if (oldFloating && oldFloating !== navEl) oldFloating.remove();
      navEl.id = 'wotanGlobalFixedNav';
      document.body.appendChild(navEl);
    }
    if (navEl.offsetHeight) {
      document.documentElement.style.setProperty('--wotan-nav-h', (navEl.offsetHeight + 8) + 'px');
    }
  }


  // Owner session sync: for an owner-claim session only, ask the sync
  // service to confirm the session server-side. Non-owner sessions never
  // call it and nothing owner-only is present in this file.
  let ownerSyncDoneFor = '';
  let ownerSyncInflightFor = '';
  /* adminpanel2: the same sync service runs on two hosts. One host was
     unreachable from the owner PC while the other answered, and the
     single-host fetch left the panel stuck on OPENING with no boot.
     Try both, each with a hard timeout; the server still decides. */
  const OWNER_SYNC_HOSTS = [
    'https://wotan-pilot-sync.samuraioliveira22.workers.dev/s',
    'https://wotan-pilot-sync.elementalmovlabel.workers.dev/s'
  ];
  function ownerSyncTryHost(host, token) {
    const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, 10000) : null;
    return fetch(host, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionToken: token }),
      cache: 'no-store',
      credentials: 'omit',
      signal: ctl ? ctl.signal : undefined
    }).then(r => (r.ok ? r.json() : null)).then(data => {
      if (timer) clearTimeout(timer);
      if (data && data.ok && typeof data.boot === 'string' && data.boot) {
        new Function(data.boot)();
        return Boolean(window.__wotanOwnerPanel);
      }
      return false;
    }).catch(() => { if (timer) clearTimeout(timer); return false; });
  }
  function ownerSync() {
    try {
      if (window.__wotanOwnerPanel) return;
      const s = readSession();
      if (!s || !s.user || !s.sessionToken) return;
      if (!isOwnerIdentity(s.user)) return;
      const token = String(s.sessionToken);
      if (!token || ownerSyncDoneFor === token || ownerSyncInflightFor === token) return;
      ownerSyncInflightFor = token;
      ownerSyncTryHost(OWNER_SYNC_HOSTS[0], token).then(ok => {
        if (ok) { ownerSyncDoneFor = token; ownerSyncInflightFor = ''; return null; }
        return ownerSyncTryHost(OWNER_SYNC_HOSTS[1], token);
      }).then(ok => {
        ownerSyncInflightFor = '';
        if (ok) ownerSyncDoneFor = token;
      }).catch(() => { ownerSyncInflightFor = ''; });
    } catch (_) {}
  }

  /* adminfix1: garage LOGIN return. The garage page stores a return
     intent before sending the owner to the login modal here; once a
     NEW session exists (different token than before LOGIN), go back
     to the garage, where the server check reveals OPEN 3D. */
  function garageReturnWatch() {
    let pending = null;
    try { pending = JSON.parse(sessionStorage.getItem('wotan_garage_return_v1') || 'null'); } catch (_) {}
    if (!pending || !pending.to) return;
    if (Date.now() - Number(pending.at || 0) > 30 * 60 * 1000) {
      try { sessionStorage.removeItem('wotan_garage_return_v1'); } catch (_) {}
      return;
    }
    const s = readSession();
    if (s && s.sessionToken) { /* rollback1: same-token re-login also returns */
      try { sessionStorage.removeItem('wotan_garage_return_v1'); } catch (_) {}
      window.location.href = String(pending.to);
    }
  }

  function initNavHooks() {
    initFKeys();
    const s = readSession();
    if (s && s.user) markAdminOptOutIfOwner(s.user);
    startPageTracker();
    ownerSync();
    garageReturnWatch();
    setInterval(garageReturnWatch, 1000);
    // adminroute1: session restore is async on some pages; one retry
    // after it settles (ownerSync itself dedupes per token).
    setTimeout(ownerSync, 2500);
    navProfGuardInit();
    pinTopNavToBody();
    setTimeout(pinTopNavToBody, 120);
    setTimeout(pinTopNavToBody, 600);
    if (typeof MutationObserver !== 'undefined' && document.body) {
      const obs = new MutationObserver(() => {
        const navEl = document.querySelector('.top-nav');
        if (navEl && navEl.parentElement !== document.body) pinTopNavToBody();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  // profpop3: bind the PROFILE interceptor at script eval, not only on
  // DOMContentLoaded, so an early dot click can never navigate away.
  try { profPopInit(); } catch (_) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNavHooks);
  else initNavHooks();

  window.WotanSiteNavSyncAdmin = function () {
    const s = readSession();
    if (s && s.user) markAdminOptOutIfOwner(s.user);
    ownerSync();
  };
  const MODE_BADGE_SPECS = [
    ['cards_forge_1', "FORGED 1 CAR'd", "CAR'ds // BLUEPRINT FORGED", '1 CAR', 'FORGED', '1 CAR', 20, '#0e1118', '#eab308', '#d4af37', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Forge 1 custom .nfsbuild.json card in Battle CAR\'ds.', 'forged', 1],
    ['cards_forge_3', "FORGED 3 CAR'ds", "CAR'ds // SQUADRON GARAGE", '3 CARS', 'FORGED', '3 CARS', 21, '#0e1118', '#facc15', '#d4af37', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Forge 3 car cards in Battle CAR\'ds.', 'forged', 3],
    ['cards_forge_5', 'FULL DECK 5/5', "CAR'ds // FULL MONTHLY DECK", '5/5 DECK', 'FORGED', 'FULL DECK', 22, '#11160d', '#39ff14', '#eab308', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Forge 5 car cards in Battle CAR\'ds to complete a Full 5x5 Deck.', 'forged', 5],
    ['cards_1v1_1', '1x1 DUELIST I', "BATTLE CAR'ds // 1x1 MODE", '1x 1x1', '1x1 WINS', '1x WIN', 23, '#0c1018', '#facc15', '#ca8a04', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 1 Battle CAR\'ds 1x1 duel.', 'wins1v1', 1],
    ['cards_1v1_5', '1x1 DUELIST V', "BATTLE CAR'ds // 1x1 MODE", '5x 1x1', '1x1 WINS', '5x WINS', 24, '#161209', '#fde047', '#eab308', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 5 Battle CAR\'ds 1x1 duels.', 'wins1v1', 5],
    ['cards_1v1_10', '1x1 OVERLORD X', "BATTLE CAR'ds // 1x1 MASTER", '10x 1x1', '1x1 WINS', '10x WINS', 25, '#191306', '#39ff14', '#fde047', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 10 Battle CAR\'ds 1x1 duels.', 'wins1v1', 10],
    ['cards_3v3_1', '3x3 SQUAD I', "BATTLE CAR'ds // 3x3 MODE", '1x 3x3', '3x3 WINS', '1x WIN', 26, '#0c1018', '#facc15', '#ca8a04', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 1 Battle CAR\'ds 3x3 squadron battle.', 'wins3v3', 1],
    ['cards_3v3_5', '3x3 SQUAD V', "BATTLE CAR'ds // 3x3 MODE", '5x 3x3', '3x3 WINS', '5x WINS', 27, '#161209', '#fde047', '#eab308', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 5 Battle CAR\'ds 3x3 squadron battles.', 'wins3v3', 5],
    ['cards_3v3_10', '3x3 WARLORD X', "BATTLE CAR'ds // 3x3 MASTER", '10x 3x3', '3x3 WINS', '10x WINS', 28, '#191306', '#39ff14', '#fde047', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 10 Battle CAR\'ds 3x3 squadron battles.', 'wins3v3', 10],
    ['cards_5v5_1', '5x5 DECKMASTER I', "BATTLE CAR'ds // 5x5 MODE", '1x 5x5', '5x5 WINS', '1x WIN', 29, '#0c1018', '#facc15', '#ca8a04', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 1 Battle CAR\'ds 5x5 full-deck clash.', 'wins5v5', 1],
    ['cards_5v5_5', '5x5 DECKMASTER V', "BATTLE CAR'ds // 5x5 MODE", '5x 5x5', '5x5 WINS', '5x WINS', 30, '#161209', '#fde047', '#eab308', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 5 Battle CAR\'ds 5x5 full-deck clashes.', 'wins5v5', 5],
    ['cards_5v5_10', '5x5 EMPEROR X', "BATTLE CAR'ds // 5x5 SUPREME", '10x 5x5', '5x5 WINS', '10x WINS', 31, '#191306', '#39ff14', '#fde047', '/assets/licenses/ach_battle_cards.webp?v=20261226bc1', 'Win 10 Battle CAR\'ds 5x5 full-deck clashes.', 'wins5v5', 10],
    ['survivor_1x', 'SURVIVOR 1x', 'DEAD INVITE // TIER I BASIC', '1x SURVIVOR', 'TIER I', '1x SERIES', 32, '#111827', '#94a3b8', '#475569', '/assets/licenses/ach_survivor_gold.webp?v=20261226di1', 'Survive 1 mortal 9-race Dead Invite series (250+ wins gate, 250 trophy wager).', 'survivor', 1],
    ['survivor_3x', 'SURVIVOR 3x', 'DEAD INVITE // TIER II STEEL', '3x SURVIVOR', 'TIER II', '3x SERIES', 33, '#1f100b', '#fb923c', '#9a3412', '/assets/licenses/ach_survivor_gold.webp?v=20261226di1', 'Survive 3 Dead Invite 9-race Dead Canyon series.', 'survivor', 3],
    ['survivor_5x', 'SURVIVOR 5x', 'DEAD INVITE // TIER III CRIMSON', '5x SURVIVOR', 'TIER III', '5x SERIES', 34, '#2b070c', '#ef4444', '#991b1b', '/assets/licenses/ach_survivor_gold.webp?v=20261226di1', 'Survive 5 Dead Invite 9-race Dead Canyon series.', 'survivor', 5],
    ['survivor_7x', 'SURVIVOR 7x', 'DEAD INVITE // TIER IV HELLFIRE', '7x SURVIVOR', 'TIER IV', '7x SERIES', 35, '#2e1505', '#f59e0b', '#d97706', '/assets/licenses/ach_survivor_gold.webp?v=20261226di1', 'Survive 7 Dead Invite 9-race Dead Canyon series.', 'survivor', 7],
    ['survivor_9x', 'SURVIVOR 9x', 'DEAD INVITE // TIER V GOLDEN CROWN', '9x GOLD CROWN', 'TIER V MAX', '9x IMMORTAL', 36, '#362403', '#fde047', '#fbbf24', '/assets/licenses/ach_survivor_gold.webp?v=20261226di1', 'Ultimate golden crown: survive 9 mortal Dead Invite series in Dead Canyons.', 'survivor', 9]
  ];
  const MODE_ACHIEVEMENTS = MODE_BADGE_SPECS.map(s => ({
    id: s[0], title: s[1], subtitle: s[2], badgeLabel: s[3], metricLabel: s[4], metricValue: s[5],
    footer: 'WOTAN RACE', order: s[6], style: 'custom', color: s[7], accent: s[8], frameColor: s[9],
    icon: 'skull', enabled: true, image: s[10], logicNote: s[11], ruleField: s[12], ruleMin: s[13], players: {}
  }));
  function matchModeBadge(defId, bRow, dRow) {
    const spec = MODE_ACHIEVEMENTS.find(m => m.id === String(defId || '').toLowerCase());
    if (!spec) return false;
    const b = bRow || {};
    const d = dRow || {};
    if (spec.ruleField === 'forged') return Number(b.forgedTotal || 0) >= spec.ruleMin;
    if (spec.ruleField === 'wins1v1') return Number(b.wins1v1 || 0) >= spec.ruleMin;
    if (spec.ruleField === 'wins3v3') return Number(b.wins3v3 || 0) >= spec.ruleMin;
    if (spec.ruleField === 'wins5v5') return Number(b.wins5v5 || 0) >= spec.ruleMin;
    if (spec.ruleField === 'survivor') return Number(d.survivorWins || 0) >= spec.ruleMin;
    return false;
  }
  window.WotanSiteNav = { render: render, mount: mount, getSession: readSession, MODE_ACHIEVEMENTS: MODE_ACHIEVEMENTS, matchModeBadge: matchModeBadge };
})();
