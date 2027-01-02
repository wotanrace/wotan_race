(function () {
  function makeVaultPages(ctx) {
    const {
      cfg, vaultState, OWNER_ADMIN_EMAIL,
      getRootPrefix, getApiUrl, escapeHtml, renderNav, renderFooter, renderHeaderAuthSlot,
      onAuthChange, clearSession, openAuthModal, openNicknameModal,
      startGoogleSignInFlow, startGitHubSignInFlow, apiPostAction,
      fetchLeagueData, fetchInfamousBook, fetchDvdsConfig, fetchEventRosterList, extractYouTubeId,
      isOwnerAdmin, getDisplayNick, saveStoredSession, requireAuthenticatedUser,
      getEloMeta, renderEloBadge, formatRelativeTime,
      getHomeHref, renderCommunitySection, mountCommunityWidget
    } = ctx || {};
    /* PLATE EDITOR (plate1, owner order 2026-12-31): edit plate numbers/symbols
       + US state flag, persisted by backend action savePlate into the car slot
       blueprint visual.plate {text,stateFlag}. Symbols whitelist is identical
       in front, Apps Script and the Discord worker validator. */
    const PLATE_TEXT_RE = /^[A-Z0-9 _.\'!?#@&+=:;()\/*-]{1,10}$/;
    const PLATE_STATES = 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map(s => { const i = s.indexOf(' '); return [s.slice(0, i), s.slice(i + 1)]; });
    const PLATE_STATE_CODES = new Set(PLATE_STATES.map(s => s[0]));
    function plateStateOf(entry) {
      const raw = String((entry && (entry.plateState || (entry.blueprint && entry.blueprint.visual && entry.blueprint.visual.plate && entry.blueprint.visual.plate.stateFlag))) || '').trim().toUpperCase();
      return PLATE_STATE_CODES.has(raw) ? raw : '';
    }
    function plateFlagHtml(state) {
      return state ? `<img class="bv-gr-plate-flag" src="https://flagcdn.com/w80/us-${state.toLowerCase()}.png" alt="${escapeHtml(state)} state flag" title="${escapeHtml(state)}" loading="lazy">` : '';
    }
    function plateEditorHtml(slotKey, plateTxt, state) {
      const opts = ['<option value="">No state flag</option>'].concat(PLATE_STATES.map(([c, n]) =>
        `<option value="${c}"${c === state ? ' selected' : ''}>${c} - ${n}</option>`)).join('');
      return `<form class="bv-gr-plate-editor" data-plate-editor="${slotKey}">
        <label class="bv-gr-plate-label">LICENSE PLATE
          <span class="bv-gr-plate-preview">${plateFlagHtml(state)}<span class="bv-gr-plate" data-plate-preview>${escapeHtml(plateTxt)}</span></span>
        </label>
        <div class="bv-gr-plate-row">
          <input class="bv-gr-plate-input" data-plate-input maxlength="10" value="${escapeHtml(plateTxt)}" autocomplete="off" spellcheck="false" aria-label="Plate text, up to 10 characters">
          <select class="bv-gr-plate-state" data-plate-state aria-label="State flag">${opts}</select>
          <button type="submit" class="bv-gr-plate-save">SAVE PLATE</button>
        </div>
        <small class="bv-gr-plate-hint">1-10 chars: A-Z, 0-9 and symbols - _ . ' ! ? # @ &amp; + = : ; ( ) / *</small>
        <div class="bv-gr-plate-status" data-plate-status role="status" aria-live="polite"></div>
      </form>`;
    }
    function bindPlateEditorPreview(form) {
      const input = form.querySelector('[data-plate-input]');
      const sel = form.querySelector('[data-plate-state]');
      const prev = form.querySelector('[data-plate-preview]');
      const flagWrap = form.querySelector('.bv-gr-plate-preview');
      const sync = () => {
        input.value = input.value.toUpperCase().slice(0, 10);
        if (prev) prev.textContent = input.value || 'PLATE';
        const old = flagWrap.querySelector('.bv-gr-plate-flag');
        if (old) old.remove();
        if (sel.value) flagWrap.insertAdjacentHTML('afterbegin', plateFlagHtml(sel.value));
      };
      input.addEventListener('input', sync);
      sel.addEventListener('change', sync);
    }
    function bindPlateEditors(box, remount, postAction, sessionTokenOf) {
      box.querySelectorAll('[data-plate-editor]').forEach(form => {
        bindPlateEditorPreview(form);
        form.addEventListener('submit', async ev => {
          ev.preventDefault();
          const slotKey = form.dataset.plateEditor === 'backup' ? 'backup' : 'main';
          const input = form.querySelector('[data-plate-input]');
          const sel = form.querySelector('[data-plate-state]');
          const status = form.querySelector('[data-plate-status]');
          const plateText = String(input.value || '').trim().toUpperCase();
          const plateState = String(sel.value || '').trim().toUpperCase();
          if (!PLATE_TEXT_RE.test(plateText)) { status.textContent = 'Plate must be 1-10 chars: A-Z, 0-9 and symbols - _ . \' ! ? # @ & + = : ; ( ) / *'; return; }
          if (plateState && !PLATE_STATE_CODES.has(plateState)) { status.textContent = 'Pick a valid state flag.'; return; }
          const sessionToken = sessionTokenOf();
          if (!sessionToken) { status.textContent = 'Sign in to edit your plate.'; return; }
          status.textContent = 'Saving plate...';
          try {
            const res = await postAction({ action: 'savePlate', sessionToken, slot: slotKey, plateText, plateState });
            if (!res || !res.ok) throw new Error((res && res.error) || 'Plate save failed.');
            await remount(slotKey, 'ok', `Plate saved: ${res.entry.plate}${res.entry.plateState ? ' (' + res.entry.plateState + ')' : ''}`);
          } catch (err) {
            status.textContent = String((err && err.message) || err || 'Plate save failed.');
          }
        });
      });
    }

    const HOME_HERO_DEFAULTS = {
      logoLayers:{ desktop:{ serpent:{x:0,y:0,z:0,scale:1,zIndex:10}, cards:{x:0,y:-15,z:-2,scale:1,zIndex:20}, skull:{x:0,y:18,z:3,scale:0.62,zIndex:30}, wordmark:{x:0,y:-18,z:6,scale:0.86,zIndex:40} }, mobile:{ serpent:{x:0,y:0,z:0,scale:1,zIndex:10}, cards:{x:0,y:-15,z:-2,scale:1,zIndex:20}, skull:{x:0,y:18,z:3,scale:0.62,zIndex:30}, wordmark:{x:0,y:-18,z:6,scale:0.86,zIndex:40} } },
      flags: { leftAngle:60, rightAngle:-60, leftScale:0.71, rightScale:0.73, leftX:15, leftY:-12.9, leftZ:73.9, rightX:-19.3, rightY:23.1, rightZ:41.2, leftPerspective:8, rightPerspective:-8 },
      mobileCanvas: { flags:{ leftAngle:60, rightAngle:-60, leftScale:0.71, rightScale:0.73, leftX:15, leftY:-12.9, leftZ:73.9, rightX:-19.3, rightY:23.1, rightZ:41.2, leftPerspective:8, rightPerspective:-8 }, hummers:{ leftX:0,leftY:0,leftZ:0,leftScale:1,rightX:0,rightY:0,rightZ:0,rightScale:1 }, neon:{ z:0,scale:1,thickness:2 } },
      parallax: { mouseX:100, mouseY:100, gyroX:100, gyroY:100, scroll:100, smoothing:9, wallpaper:100, hummers:100, smoke:100, logo:100 },
      neon: { desktop:{ leftStartX:29,leftStartY:61,leftEndX:43,leftEndY:61,rightStartX:57,rightStartY:61,rightEndX:71,rightEndY:61 }, mobile:{ leftStartX:14,leftStartY:56,leftEndX:35,leftEndY:56,rightStartX:65,rightStartY:56,rightEndX:86,rightEndY:56 } }
    };
    function normalizeHomeHeroConfig(raw) {
      const config = raw && typeof raw === 'object' ? raw : {};
      const mergeNumbers = (defaults, incoming) => Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
        const value = incoming && incoming[key];
        const number = Number(value);
        const resolved = value !== '' && value !== null && value !== undefined && Number.isFinite(number) ? number : fallback;
        return [key,key === 'zIndex' ? Math.round(resolved) : resolved];
      }));
      const logoLayers = Object.fromEntries(['desktop','mobile'].map(device => [device,Object.fromEntries(['serpent','cards','skull','wordmark'].map(part => [part,mergeNumbers(HOME_HERO_DEFAULTS.logoLayers[device][part],config.logoLayers && config.logoLayers[device] && config.logoLayers[device][part])]))]));
      ['serpent','cards','skull','wordmark'].forEach(part => {
        const mobileScale = Number(logoLayers.mobile[part].scale);
        const mobileDefaultScale = Number(HOME_HERO_DEFAULTS.logoLayers.mobile[part].scale);
        const desktopScale = Number(logoLayers.desktop[part].scale);
        const desktopDefaultScale = Number(HOME_HERO_DEFAULTS.logoLayers.desktop[part].scale);
        if (mobileScale === mobileDefaultScale && desktopScale !== desktopDefaultScale) logoLayers.mobile[part].scale = desktopScale;
      });
      return {
        logoLayers,
        flags:mergeNumbers(HOME_HERO_DEFAULTS.flags,config.flags),
        mobileCanvas:{
          flags:mergeNumbers(HOME_HERO_DEFAULTS.mobileCanvas.flags,config.mobileCanvas && config.mobileCanvas.flags),
          hummers:mergeNumbers(HOME_HERO_DEFAULTS.mobileCanvas.hummers,config.mobileCanvas && config.mobileCanvas.hummers),
          neon:mergeNumbers(HOME_HERO_DEFAULTS.mobileCanvas.neon,config.mobileCanvas && config.mobileCanvas.neon)
        },
        parallax:mergeNumbers(HOME_HERO_DEFAULTS.parallax,config.parallax),
        neon:Object.fromEntries(['desktop','mobile'].map(device => {
          const incoming = config.neon && config.neon[device] || {};
          const mapped = Object.assign({},incoming,{
            leftStartX:incoming.leftStartX ?? incoming.leftStart,
            leftEndX:incoming.leftEndX ?? incoming.leftEnd,
            rightStartX:incoming.rightStartX ?? incoming.rightStart,
            rightEndX:incoming.rightEndX ?? incoming.rightEnd
          });
          return [device,mergeNumbers(HOME_HERO_DEFAULTS.neon[device],mapped)];
        }))
      };
    }

    function mergeHomeHeroValues(baseConfig,overrideConfig) {
      const isPlainObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
      const base = isPlainObject(baseConfig) ? baseConfig : {};
      const override = isPlainObject(overrideConfig) ? overrideConfig : {};
      const merged = Object.assign({},base);
      Object.entries(override).forEach(([key,value]) => {
        merged[key] = isPlainObject(value) && isPlainObject(base[key])
          ? mergeHomeHeroValues(base[key],value)
          : value;
      });
      return merged;
    }

    function resolvePageHomeHeroConfig(rig,pageKey,pageDraft) {
      const homeConfig = rig && rig.homepageHero || HOME_HERO_DEFAULTS;
      if (pageKey === 'home') return normalizeHomeHeroConfig(pageDraft || homeConfig);
      const pageConfig = pageDraft || (rig && rig.pageHeroes && rig.pageHeroes[pageKey]) || {};
      return normalizeHomeHeroConfig(mergeHomeHeroValues(homeConfig,pageConfig));
    }

    function snapshotPageHeaderConfig(rig,pageKey,copy) {
      const pageHeaders = rig && rig.pageHeaders || {};
      const home = pageHeaders.home || {};
      const current = pageHeaders[pageKey] || {};
      const assetKeys = ['wallpaper','smoke','hummer','flag','serpent','cards','skull','wordmark'];
      if (pageKey === 'home') return Object.assign({},current,copy || {});
      const assetSnapshot = {};
      assetKeys.forEach(key => {
        assetSnapshot[key] = Object.prototype.hasOwnProperty.call(current,key)
          ? current[key]
          : Object.prototype.hasOwnProperty.call(home,key) ? home[key] : null;
      });
      return Object.assign({},current,assetSnapshot,copy || {});
    }

    // Canvas edits publish locally before network persistence so every open view updates immediately.
    function publishCanvasRigDraft(rig) {
      if (!rig || typeof rig !== 'object') return;
      window.WotanParallaxRigConfig = rig;
      if (window.WotanCacheParallaxRigConfig) window.WotanCacheParallaxRigConfig(rig);
      if (!rig.homepageHero) return;
      const homeHero = normalizeHomeHeroConfig(rig.homepageHero);
      window.WotanHomeHeroConfig = homeHero;
      if (window.WotanCacheHomeHeroConfig) window.WotanCacheHomeHeroConfig(homeHero);
      document.querySelectorAll('.home-hero-card, .hero-card:not(.home-hero-card)').forEach(hero => {
        const isAdminPreview = hero.classList.contains('admin-home-hero-preview');
        const pageKey = isAdminPreview
          ? (window.WotanAdminHomeHeroPage || 'home')
          : (window.WotanGetPageHeaderKey ? window.WotanGetPageHeaderKey() : document.body && document.body.dataset.page);
        const override = rig.pageHeroes && rig.pageHeroes[pageKey];
        const resolvedOverride = pageKey === 'home' ? homeHero : mergeHomeHeroValues(homeHero,override || {});
        const previewConfig = isAdminPreview
          ? (window.WotanAdminHomeHeroDraft || resolvedOverride)
          : resolvedOverride;
        if (window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(hero,previewConfig);
        const headerCopy = rig.pageHeaders && rig.pageHeaders[pageKey];
        if (!hero.classList.contains('admin-home-hero-preview') && window.WotanApplyPageHeaderCopy && headerCopy) window.WotanApplyPageHeaderCopy(hero,headerCopy);
      });
    }

    function canEditOwnAvatar(u) {
      return Boolean(u && vaultState.sessionToken && !u.needsNickname);
    }

    function mountReadonlyLoginGate(containerEl, msgText) {
      if (!containerEl) return;
      containerEl.innerHTML = `
        <div class="vault-readonly-gate">
          <div class="vault-readonly-copy">
            <span class="vault-readonly-badge">VIEW ONLY // SOMENTE LEITURA</span>
            <p class="vault-readonly-text">${escapeHtml(msgText || 'Somente o corredor autenticado pode customizar ou salvar seu Avatar e Garagem. Externamente a exibição é apenas visualização.')}</p>
          </div>
          <div class="vault-readonly-actions">
            <button type="button" class="auth-provider-btn google-drive-btn" data-gate-auth="email">EMAIL / SENHA</button>
            <button type="button" class="auth-provider-btn" data-gate-auth="google">GOOGLE</button>
            <button type="button" class="auth-provider-btn" data-gate-auth="github">GITHUB</button>
          </div>
        </div>
      `;
      const em = containerEl.querySelector('[data-gate-auth="email"]');
      const g = containerEl.querySelector('[data-gate-auth="google"]');
      const gh = containerEl.querySelector('[data-gate-auth="github"]');
      if (em) em.addEventListener('click', () => openAuthModal(null, 'Entre ou cadastre-se para liberar a edição do seu Avatar.'));
      if (g) g.addEventListener('click', () => { openAuthModal(null, 'Entre com Google para editar seu Avatar.'); startGoogleSignInFlow(); });
      if (gh) gh.addEventListener('click', () => { openAuthModal(null, 'Entre com GitHub para editar seu Avatar.'); startGitHubSignInFlow(); });
    }

    function renderProfilePage(appEl) {
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('profile', root)}

          <div class="checkered-strip" aria-hidden="true"></div>

          <section id="altarEntryBar" class="altar-header-bar" aria-label="Sacrifice Altar" title="Everyone may enter the 3D altar and look. Only the DOOM who reaches 777 DOOM wins in this cycle is worthy to sacrifice one soul from the Top 100.">
            <div class="altar-header-title-row">
              <button type="button" class="altar-header-title" data-altar-open-tab title="Open the SOUL COLLECTOR tab">SOUL COLLECTOR // SACRIFICE ALTAR</button>
              <span class="altar-status-pill" data-altar-status-pill role="status"><span class="altar-status-dot" aria-hidden="true"></span><span data-altar-status-text>…</span></span>
            </div>
            <div class="altar-header-actions">
              <strong data-altar-trophies class="altar-header-trophies">YOUR TROPHIES: …</strong>
              <button type="button" data-altar-enter class="altar-header-enter">ENTER THE ALTAR OF SACRIFICE</button>
            </div>
            <div data-altar-gate-msg role="status" style="display:none;margin-top:12px;border:1px solid rgba(251,191,36,.55);background:rgba(251,191,36,.09);color:#fde68a;padding:12px 14px;font-weight:800;"></div>
            <div id="soulSimBannerSlot"></div>
          </section>

          <div class="profile-layout">
            <aside class="profile-sidebar">
          <div class="admin-tabs profile-tab-row profile-left-menu" role="tablist">
            <button type="button" class="admin-tab-btn" data-prof-tab="info">01 // PERFIL</button>
            ${canEditOwnAvatar(vaultState.user) ? '<button type="button" class="admin-tab-btn" data-prof-tab="spotify">02 // SPOTIFY</button>' : ''}
            <button type="button" class="admin-tab-btn" data-prof-tab="garage">03 // GARAGE (2)</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="carcards">04 // CAR'ds (5)</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="avatar">05 // AVATAR</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="tuning">07 // NFS MW TUNING</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="notifications">09 // 🔔 NOTIFICAÇÕES <span id="profNotifBadge" style="display:none;background:#dc2626;color:#fff;border-radius:999px;padding:0 7px;font-size:11px;font-weight:900;"></span></button>
            ${canEditOwnAvatar(vaultState.user) ? '<button type="button" class="admin-tab-btn" data-prof-tab="friends">11 // FRIENDS <span id="profFriendsBadge" style="display:none;background:#dc2626;color:#fff;border-radius:999px;padding:0 7px;font-size:11px;font-weight:900;"></span></button>' : ''}
            <div class="profile-menu-shop">
              <a class="admin-action-btn" href="${linkBase}inventory/">VER LOJA FANTASMA &amp; INVENTÁRIO &gt;&gt;&gt;</a>
            </div>
          </div>
            </aside>
            <div class="profile-content-col">

          <main id="profileTabBody" style="margin-top:14px;"></main>
            </div>
          </div>
          ${renderFooter(root)}
        </div>
      `;


      // "Almost verified" notification (2026-12-28): shown ONLY to a signed-in
      // site account that is NOT yet VERIFIED - RACER (Discord + site account)
      // and never to an excommunicado. It is computed live, so it can never
      // duplicate: one card while eligible, gone the moment DOOMBOT verifies
      // the driver. Read state is per-nickname in localStorage.
      const almostVerifiedState = async (nick) => {
        const nickKey = String(nick || '').trim().toLowerCase();
        if (!nickKey) return null;
        if (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick)) return null;
        try {
          const vr = await fetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers', { cache: 'no-store' });
          const vj = vr.ok ? await vr.json() : null;
          if (!vj || !Array.isArray(vj.nicknames)) return null; // fail closed
          if (vj.nicknames.some(n => String(n).trim().toLowerCase() === nickKey)) return null;
        } catch (_) { return null; }
        let read = false;
        try { read = localStorage.getItem('wotan_almost_verified_read_' + nickKey) === '1'; } catch (_) {}
        return { read };
      };
      const almostVerifiedCardHtml = (read) => `
              <article id="almostVerifiedNotif" style="border:1px solid ${read ? 'rgba(255,255,255,.12)' : 'rgba(47,128,255,.65)'};border-radius:10px;padding:12px 14px;margin-bottom:10px;background:${read ? 'rgba(255,255,255,.02)' : 'rgba(47,128,255,.08)'};">
                <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;">
                  <strong>${read ? '' : '🔔 '}YOUR VERIFIED TAG IS ALMOST YOURS</strong>
                  <span style="display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(47,128,255,.7);border-radius:999px;padding:3px 10px 3px 5px;background:rgba(47,128,255,.14);font-size:11px;font-weight:900;letter-spacing:.06em;color:#9ec5ff;">
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#2f80ff" d="M12 1.8l2.5 2 3.1-.4 1 3 3 1-.4 3.1 2 2.5-2 2.5.4 3.1-3 1-1 3-3.1-.4-2.5 2-2.5-2-3.1.4-1-3-3-1 .4-3.1-2-2.5 2-2.5-.4-3.1 3-1 1-3 3.1.4z"/><path fill="#fff" d="M10.6 15.6l-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4z"/></svg>
                    VERIFIED — RACER
                  </span>
                </div>
                <p style="margin:8px 0 0;">Your profile is about to earn the <strong>VERIFIED — RACER</strong> tag. To claim it, all you have to do is join the <strong>Wotan_Race</strong> Discord. Your account already exists here on the site, so the moment you join the Discord, <strong>DOOMBOT</strong> will upgrade your tag to verified automatically.</p>
                <p style="margin:10px 0 0;"><a href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener" style="display:inline-block;border:1px solid rgba(47,128,255,.7);border-radius:8px;padding:8px 14px;font-weight:900;color:#9ec5ff;text-decoration:none;">JOIN THE WOTAN_RACE DISCORD →</a></p>
              </article>`;

      const tabBody = document.getElementById('profileTabBody');
      if (canEditOwnAvatar(vaultState.user)) {
        apiPostAction({ action: 'getFriendsState', sessionToken: vaultState.sessionToken })
          .then(res => {
            const badge = document.getElementById('profFriendsBadge');
            const pending = (res && res.ok && Number(res.pendingIncoming)) || 0;
            if (badge && pending > 0) { badge.textContent = String(pending); badge.style.display = 'inline-block'; }
          })
          .catch(() => null);
      }
      if (vaultState.user && vaultState.sessionToken) {
        Promise.all([
          apiPostAction({ action: 'getNotifications', sessionToken: vaultState.sessionToken }).catch(() => null),
          almostVerifiedState(vaultState.user && vaultState.user.nickname)
        ]).then(([res, almost]) => {
          const badge = document.getElementById('profNotifBadge');
          const total = ((res && res.ok && res.unread) || 0) + (almost && !almost.read ? 1 : 0);
          if (badge && total > 0) { badge.textContent = String(total); badge.style.display = 'inline-block'; }
        }).catch(() => null);
      }
      let activeProfTab = window.location.hash === '#spotify' && canEditOwnAvatar(vaultState.user)
        ? 'spotify'
        : (window.location.hash === '#garage' ? 'garage'
        : (window.location.hash === '#carcards' ? 'carcards'
        : (window.location.hash === '#avatar' ? 'avatar'
        : (window.location.hash === '#tuning' ? 'tuning'
        : (window.location.hash === '#doom' ? 'doom'
        : (window.location.hash === '#friends' && canEditOwnAvatar(vaultState.user) ? 'friends'
        : (window.location.hash === '#soul-collector' ? 'soul-collector'
        : (window.location.hash === '#notifications' ? 'notifications'
        : (window.location.hash === '#photos' && isOwnerAdmin(vaultState.user) ? 'photos' : 'info')))))))));
      let lastProfEmail = (vaultState.user && vaultState.user.email) || '';
      let lastProfSig = JSON.stringify((vaultState.user && vaultState.user.avatarConfig) || null);
      let lastProfAuth = canEditOwnAvatar(vaultState.user);
      let soulShowMortals = true;
      let soulShowImmortals = true;
      let soulConfirmTarget = '';
      let soulCollectBusy = false;
      let soulCollectSettled = false; // terminal latch after a real success
      let soulNotice = '';
      let soulNoticeKind = 'ok';
      let soulRenderSeq = 0;
      // Altar entry + worthiness + admin simulation (owner orders 2026-12-30
      // 01:44/01:45, corrected 01:59): EVERYONE signed in may enter the 3D altar
      // and look; only the eligible DOOM (backend getSoulCollectorState verdict,
      // awakened post-decay included) is worthy to sacrifice. Admin simulation
      // is a READ-ONLY local view transform of the
      // public state payload: it never calls collectSoul and never writes as the
      // simulated player; the backend still validates the real session on collect.
      let soulSimMode = ''; // '' | 'leader' | 'eligible' (admin only)
      let soulSimLeaderName = '';
      let soulAltarEntered = false;
      let soulGateNotice = '';
      let soulGateOpen = false;
      let soulMyTrophiesText = ''; // real counter text, '' = not loaded yet
      let soulStateCache = null; // { state, at } real backend payload, 30s reuse
      const SOUL_STATE_CACHE_MS = 30000;
      const soulNum = (v, fb) => { const n = Number(v); return Number.isFinite(n) ? n : fb; };
      const soulFmt = v => soulNum(v, 0).toLocaleString('en-US');
      function soulTriggerWins(state) {
        const c = (state && state.cycle && typeof state.cycle === 'object') ? state.cycle : {};
        return soulNum(c.triggerWins != null ? c.triggerWins : (state && state.triggerWins), 777);
      }
      function soulLeaderRow(state) {
        const rows = (state && Array.isArray(state.top100)) ? state.top100 : [];
        return rows.find(r => r && soulNum(r.rank, 0) === 1) || rows[0] || null;
      }
      // Transform the real backend payload into the simulated player's view.
      // Leader = current rank 1 (real wins). Eligible = same leader at 777.
      function applySoulSimulation(state) {
        if (!soulSimMode || !state) return state;
        const leader = soulLeaderRow(state);
        if (!leader) return state;
        const trigger = soulTriggerWins(state);
        const harvest = state.harvestThisCycle || null;
        const leaderName = String(leader.nickname || '');
        soulSimLeaderName = leaderName;
        const simWins = soulSimMode === 'eligible'
          ? Math.max(trigger, soulNum(leader.doomSeasonWins, 0))
          : soulNum(leader.doomSeasonWins, 0);
        const kind = String(leader.immortalKind || '').toUpperCase();
        const eligible = simWins >= trigger || String(leader.status || '').toUpperCase() === 'DOOM';
        const canCollect = eligible && !harvest && !leader.immortal;
        // Owner 2026-12-30 (Kireee 775/777): SIMULATE AS LEADER was blocked
        // from selecting a victim because the real leader is not eligible
        // yet (775 < 777 -> canCollect false -> COLLECT disabled). Admin
        // simulation is a PREVIEW of the sacrifice FX in BOTH modes: it may
        // select a mortal Top 100 victim and run the full animation, but it
        // NEVER calls collectSoul, never drains trophies, never writes.
        // me.eligible/canCollect stay truthful; previewCollect is the
        // separate admin-only preview permission (soulSimMode is only
        // settable by isOwnerAdmin, see setSoulSimulation).
        const previewCollect = true;
        const me = {
          loggedIn: true,
          nickname: leaderName,
          rankingNickname: leaderName,
          rank: leader.rank != null ? leader.rank : 1,
          doomSeasonWins: simWins,
          trophies: soulNum(leader.trophies, 0),
          wins: soulNum(leader.wins, 0),
          winsToTrigger: eligible ? 0 : Math.max(0, trigger - simWins),
          awakened: eligible,
          cursed: eligible && !harvest,
          eligible,
          canCollect,
          previewCollect,
          isInfernal: kind === 'INFERNAL',
          isValhalla: kind === 'VALHALLA',
          reasonCode: harvest ? 'ALREADY_COLLECTED_THIS_CYCLE' : (eligible ? null : 'NOT_ELIGIBLE'),
          reason: null,
          simulated: true
        };
        const rows = (Array.isArray(state.top100) ? state.top100 : []).map(r => {
          const isSelf = String((r && r.nickname) || '') === leaderName;
          const row = Object.assign({}, r, { isSelf });
          if (isSelf && soulSimMode === 'eligible') {
            row.doomSeasonWins = simWins;
            if (!row.immortal) row.status = 'DOOM';
          }
          const st = String(row.status || '').toUpperCase();
          // Preview: any mortal (non-immortal, non-self) Top 100 row is
          // selectable so the admin can watch the FX; immortals/self stay
          // blocked exactly like the real sacrifice.
          row.collectable = Boolean(previewCollect && !isSelf && !row.immortal && soulNum(row.rank, 999) <= 100);
          row.reason = row.immortal ? 'IMMORTAL \u2014 CANNOT BE COLLECTED'
            : isSelf ? 'YOU CANNOT COLLECT YOUR OWN SOUL'
            : null;
          return row;
        });
        const immortals = (Array.isArray(state.immortalsOutsideTop100) ? state.immortalsOutsideTop100 : [])
          .map(r => Object.assign({}, r, { isSelf: String((r && r.nickname) || '') === leaderName, collectable: false }));
        return Object.assign({}, state, { me, top100: rows, immortalsOutsideTop100: immortals, simulated: true });
      }
      // One verdict for every ENTER click (profile bar, soul tab, simulation).
      // enter = may open/look at the 3D altar (every signed-in driver);
      // worthy = may sacrifice (only the eligible DOOM, post-decay included).

      // Xbox-style INFERNAL toast (agent 5 snippet), rendered in the PARENT so
      // fixed positioning is the real viewport, not the altar iframe's.
      function showInfernalToastParent(winner) {
        if (!document.getElementById('afxToastStyle')) {
          const st = document.createElement('style'); st.id = 'afxToastStyle';
          st.textContent = `.afx-toast{position:fixed;left:50%;bottom:max(22px,env(safe-area-inset-bottom));z-index:2147483000;
  display:flex;align-items:center;gap:14px;box-sizing:border-box;
  width:max-content;max-width:min(calc(100vw - 16px),580px);padding:10px 26px 10px 10px;
  background:linear-gradient(180deg,rgba(16,26,19,.96),rgba(5,10,7,.96));
  border:1px solid rgba(92,255,155,.55);border-radius:999px;overflow:hidden;
  box-shadow:0 18px 50px rgba(0,0,0,.75),0 0 34px rgba(46,255,120,.28),inset 0 1px 0 rgba(190,255,210,.18);
  -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  font-family:"Segoe UI",Arial,Helvetica,sans-serif;color:#eafff0;pointer-events:none;
  opacity:0;transform:translate(-50%,160%) scale(.94);
  transition:transform .55s cubic-bezier(.2,1.35,.35,1),opacity .35s ease}
.afx-toast.afx-top{bottom:auto;top:max(22px,env(safe-area-inset-top));transform:translate(-50%,-160%) scale(.94)}
.afx-toast.afx-in{opacity:1;transform:translate(-50%,0) scale(1)}
.afx-toast.afx-out{opacity:0;transform:translate(-50%,160%) scale(.96);transition:transform .45s cubic-bezier(.55,-.1,.7,.4),opacity .4s ease}
.afx-toast.afx-top.afx-out{transform:translate(-50%,-160%) scale(.96)}
.afx-toast::after{content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(105deg,transparent 30%,rgba(140,255,180,.28) 48%,rgba(230,255,238,.5) 52%,transparent 68%);
  transform:translateX(-130%)}
.afx-toast.afx-in::after{animation:afx-sheen 1.15s ease .45s 1 forwards}
@keyframes afx-sheen{to{transform:translateX(130%)}}
.afx-toast-icon{position:relative;flex:0 0 auto;width:62px;height:62px;border-radius:50%;
  display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 38%,#2f9e57 0%,#14532d 58%,#04150a 100%);
  border:2px solid rgba(140,255,180,.85);
  box-shadow:0 0 22px rgba(64,255,140,.65),inset 0 0 16px rgba(0,0,0,.55)}
.afx-toast.afx-in .afx-toast-icon{animation:afx-pop .6s cubic-bezier(.2,1.6,.4,1) .08s both}
@keyframes afx-pop{0%{transform:scale(.4) rotate(-14deg)}60%{transform:scale(1.14) rotate(4deg)}100%{transform:scale(1) rotate(0)}}
.afx-toast-icon::before{content:"";position:absolute;inset:-7px;border-radius:50%;
  border:1px solid rgba(110,255,170,.55)}
.afx-toast.afx-in .afx-toast-icon::before{animation:afx-ring 1.1s ease-out .15s 2}
@keyframes afx-ring{0%{transform:scale(.82);opacity:.9}100%{transform:scale(1.28);opacity:0}}
.afx-toast-skull{width:46px;height:46px;object-fit:contain;position:relative;z-index:1;
  filter:drop-shadow(0 0 7px rgba(110,255,170,.9))}
.afx-toast-fallback{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  font-size:15px;font-weight:800;letter-spacing:.12em;color:#baffd2}
.afx-toast-text{min-width:0;line-height:1.18}
.afx-toast-kicker{font-size:11px;font-weight:700;letter-spacing:.34em;color:#8dffb4;text-transform:uppercase;overflow-wrap:anywhere}
.afx-toast-title{overflow-wrap:anywhere;font-size:clamp(15px,4.6vw,24px);font-weight:800;letter-spacing:.04em;color:#f2fff5;
  text-shadow:0 0 14px rgba(80,255,150,.55);white-space:nowrap}
.afx-toast-sub{font-size:12px;font-weight:700;letter-spacing:.42em;color:#c9ffd9;text-transform:uppercase;overflow-wrap:anywhere}
.afx-toast-winner{letter-spacing:.14em;color:#8dffb4}
.afx-toast .afx-line{opacity:0;transform:translateX(16px)}
.afx-toast.afx-in .afx-line{animation:afx-line-in .45s ease forwards}
.afx-toast.afx-in .afx-line:nth-child(1){animation-delay:.28s}
.afx-toast.afx-in .afx-line:nth-child(2){animation-delay:.40s}
.afx-toast.afx-in .afx-line:nth-child(3){animation-delay:.52s}
@keyframes afx-line-in{to{opacity:1;transform:translateX(0)}}
@media (max-width:460px){
  .afx-toast{gap:10px;padding:8px 18px 8px 8px;border-radius:28px;-webkit-backdrop-filter:none;backdrop-filter:none}
  .afx-toast-icon{width:50px;height:50px}
  .afx-toast-skull{width:38px;height:38px}
  .afx-toast-kicker{font-size:9px;letter-spacing:.26em}
  .afx-toast-sub{font-size:10px;letter-spacing:.3em}
}
@media (prefers-reduced-motion:reduce){
  .afx-toast,.afx-toast.afx-out{transition:opacity .2s ease;transform:translate(-50%,0)}
  .afx-toast.afx-in::after,.afx-toast.afx-in .afx-toast-icon,
  .afx-toast.afx-in .afx-toast-icon::before{animation:none}
  .afx-toast .afx-line{opacity:1;transform:none}
  .afx-toast.afx-in .afx-line{animation:none}
}`; document.head.appendChild(st);
        }
        if (typeof window.showInfernalToast !== 'function') { (function () {
  'use strict';
  var active = null; // { el, promise } singleton: re-entry returns same Promise

  /**
   * showInfernalToast({ winner, holdMs, position, skullSrc, mount })
   * Xbox-achievement style pill: slides in bottom-center (default),
   * green skull in a circle, sheen sweep, holds ~4s, slides out.
   * Resolves AFTER the exit finishes, so the FX sequencer can await it.
   * Fire ONLY after backend-confirmed collect (or admin-simulate preview).
   */
  function showInfernalToast(opts) {
    opts = opts || {};
    if (active) return active.promise;

    var holdMs = (typeof opts.holdMs === 'number' && opts.holdMs >= 0) ? opts.holdMs : 4000;
    var skullSrc = opts.skullSrc || '../assets/licenses/doom_skull_md.webp';
    var mount = opts.mount || document.body;

    var el = document.createElement('div');
    el.className = 'afx-toast' + (opts.position === 'top' ? ' afx-top' : '');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML =
      '<div class="afx-toast-icon" aria-hidden="true">' +
        '<span class="afx-toast-fallback">777</span>' +
        '<img class="afx-toast-skull" alt="">' +
      '</div>' +
      '<div class="afx-toast-text">' +
        '<div class="afx-toast-kicker afx-line">ACHIEVEMENT UNLOCKED</div>' +
        '<div class="afx-toast-title afx-line">YOU HAVE BECOME INFERNAL</div>' +
        '<div class="afx-toast-sub afx-line">IMMORTAL<span class="afx-toast-winner"></span></div>' +
      '</div>';

    var img = el.querySelector('.afx-toast-skull');
    img.onerror = function () { img.remove(); }; // 777 fallback stays visible
    img.src = skullSrc;

    if (opts.winner) { // textContent only: nicknames never become markup
      el.querySelector('.afx-toast-winner').textContent = ' \u00B7 ' + String(opts.winner);
    }

    mount.appendChild(el);

    var promise = new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.classList.add('afx-in'); });
      });
      // enter .55s + hold (default 4s) -> exit .45s -> resolve + cleanup
      setTimeout(function () {
        el.classList.remove('afx-in');
        el.classList.add('afx-out');
        setTimeout(function () {
          el.remove();
          if (active && active.el === el) active = null;
          resolve();
        }, 480);
      }, 560 + holdMs);
    });

    active = { el: el, promise: promise };
    return promise;
  }

  window.showInfernalToast = showInfernalToast;
  window.AFX = window.AFX || {};
  window.AFX.showInfernalToast = showInfernalToast;
})(); }
        return window.showInfernalToast({ winner: winner || '' });
      }
      function altarGateVerdict(state, opts) {
        const trigger = soulTriggerWins(state);
        const cycleObj = (state && state.cycle && typeof state.cycle === 'object') ? state.cycle : {};
        const cycleEndRace = soulNum(cycleObj.cycleEndRace, 10000);
        const harvest = (state && (state.harvestThisCycle || state.harvest)) || null;
        const me = (state && state.me) || null;
        if (!me) return { enter: false, worthy: false, message: 'SIGN IN FIRST. EVERYONE MAY ENTER THE ALTAR AFTER SIGN IN. ONLY THE DOOM MAY SACRIFICE.' };
        if (opts && opts.excommunicated) return { enter: true, worthy: false, message: 'YOU ARE NOT WORTHY. EXCOMMUNICATED DRIVERS CAN NEVER SACRIFICE. ONLY THE DOOM MAY SACRIFICE.' };
        if (harvest) return { enter: true, worthy: false, message: 'YOU ARE NOT WORTHY. THE SOUL WAS ALREADY COLLECTED THIS CYCLE. THE ALTAR REOPENS AT RACE ' + soulFmt(cycleEndRace + 1) + '.' };
        if (me.isInfernal || me.isValhalla) return { enter: true, worthy: false, message: 'YOU ARE NOT WORTHY. YOU ARE IMMORTAL (' + (me.isValhalla ? 'VALHALLA' : 'INFERNAL') + '). ONLY THE DOOM MAY SACRIFICE.' };
        if ((me.canCollect || me.eligible) && state.eventOpen === true && !harvest) /* altar777guard1: fail-closed, partial payload never worthy */ return { enter: true, worthy: true, message: 'YOU ARE THE DOOM. CHOOSE YOUR VICTIM.' };
        if (me.eligible) return { enter: true, worthy: false, message: 'YOU ARE NOT WORTHY. THE EVENT IS CLOSED. ONLY THE DOOM MAY SACRIFICE.' };
        const missing = me.winsToTrigger != null
          ? Math.max(0, soulNum(me.winsToTrigger, 0))
          : Math.max(0, trigger - soulNum(me.doomSeasonWins, 0));
        return { enter: true, worthy: false, missing, message: 'YOU ARE NOT WORTHY. ONLY THE DOOM MAY SACRIFICE. ' + soulFmt(missing) + (missing === 1 ? ' WIN' : ' WINS') + ' MISSING.' };
      }
      // Real trophy counter for the signed-in driver. The backend payload has
      // NO me.trophies (measured): trophies live on top100/immortal rows, so
      // derive from the self row; outside those lists say so, never invent.
      function soulMyTrophies(state) {
        const me = (state && state.me) || null;
        if (!me) return { value: null, text: 'YOUR TROPHIES: SIGN IN FIRST' };
        // Trophy transfer (owner 2026-12-30): victim loses all trophies to
        // the collector (Animosity- 427 -> 0, Kireee 777 -> 1204). Backend
        // flagged trophiesEffective already includes the harvest overlay;
        // old backend: derive it from harvests[] (absorbed falls back to
        // targetWins, recorded targetTrophies was 0). Never both.
        const harvestDelta = (name) => {
          const key = String(name || '').trim().toLowerCase();
          let delta = 0; const seen = {};
          ((state && state.harvests) || []).forEach(h => {
            if (!h) return;
            const ck = String(h.collectorKey || h.collector || '').trim().toLowerCase();
            const tk = String(h.targetKey || h.target || '').trim().toLowerCase();
            const dedupe = String(h.cycle) + '|' + ck + '|' + tk;
            if (!ck || !tk || seen[dedupe]) return;
            seen[dedupe] = true;
            const amt = [h.trophiesAbsorbed, h.absorbedTrophies, h.targetTrophies, h.targetWins, h.targetDoomSeasonWins]
              .map(Number).find(n => Number.isFinite(n) && n > 0) || 0;
            if (ck === key) delta += amt;
            if (tk === key) delta -= amt;
          });
          return delta;
        };
        if (me.trophiesEffective === true && me.trophies != null) {
          const v = Math.max(0, soulNum(me.trophies, 0));
          return { value: v, text: 'YOUR TROPHIES: ' + soulFmt(v) };
        }
        const meWins = Math.max(0, Math.max(soulNum(me.wins, 0), soulNum(me.doomSeasonWins, 0))
          + harvestDelta(me.rankingNickname || me.nickname));
        if (meWins > 0 || harvestDelta(me.rankingNickname || me.nickname) !== 0) return { value: meWins, text: 'YOUR TROPHIES: ' + soulFmt(meWins) };
        const rows = [].concat(
          (state && Array.isArray(state.top100)) ? state.top100 : [],
          (state && Array.isArray(state.immortalsOutsideTop100)) ? state.immortalsOutsideTop100 : []);
        const names = [me.rankingNickname, me.nickname].filter(Boolean).map(n => String(n).toLowerCase());
        const self = rows.find(r => r && (r.isSelf || names.indexOf(String(r.nickname || '').toLowerCase()) !== -1));
        if (self) {
          const v = self.trophiesEffective === true
            ? Math.max(0, soulNum(self.trophies, 0))
            : Math.max(0, Math.max(soulNum(self.wins, 0), soulNum(self.doomSeasonWins, 0)) + harvestDelta(self.nickname));
          return { value: v, text: 'YOUR TROPHIES: ' + soulFmt(v) };
        }
        return { value: null, text: 'YOUR TROPHIES: NOT IN THE TOP 100 LIST' };
      }
      function updateAltarTrophyCounters(state) {
        soulMyTrophiesText = soulMyTrophies(state).text;
        document.querySelectorAll('[data-altar-trophies]').forEach(el => { el.textContent = soulMyTrophiesText; });
        const pill = document.querySelector('[data-altar-status-pill]');
        if (pill) {
          const nick = String((vaultState.user && vaultState.user.nickname) || '');
          const excommunicated = Boolean(!soulSimMode && nick && window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick));
          const verdict = altarGateVerdict(state, { excommunicated });
          const me = (state && state.me) || null;
          let label = 'NOT WORTHY';
          if (!me) label = 'SIGN IN FIRST';
          else if (verdict.worthy) label = 'YOU ARE THE DOOM';
          else if (verdict.missing != null) label = soulFmt(verdict.missing) + (verdict.missing === 1 ? ' WIN' : ' WINS') + ' MISSING';
          else if (me.isInfernal || me.isValhalla) label = 'IMMORTAL';
          else if (state && (state.harvestThisCycle || state.harvest)) label = 'SOUL COLLECTED';
          const textEl = pill.querySelector('[data-altar-status-text]');
          if (textEl) textEl.textContent = label;
          pill.classList.toggle('is-doom', Boolean(verdict.worthy));
        }
        return soulMyTrophiesText;
      }
      function showAltarGateMessage(message, isOpen) {
        soulGateNotice = message || '';
        soulGateOpen = Boolean(isOpen);
        document.querySelectorAll('[data-altar-gate-msg]').forEach(el => {
          el.textContent = soulGateNotice;
          el.style.display = soulGateNotice ? 'block' : 'none';
          el.style.borderColor = isOpen ? 'rgba(57,255,20,.65)' : 'rgba(251,191,36,.55)';
          el.style.background = isOpen ? 'rgba(57,255,20,.1)' : 'rgba(251,191,36,.09)';
          el.style.color = isOpen ? '#bbf7a8' : '#fde68a';
        });
      }
      function soulSimBannerHtml() {
        if (!soulSimMode) return '';
        const who = soulSimLeaderName ? escapeHtml(soulSimLeaderName) : 'LEADER';
        const label = soulSimMode === 'eligible'
          ? 'ADMIN SIMULATION - VIEWING AS ' + who + ' AT 777 WINS (ELIGIBLE) - READ ONLY, NOTHING IS SAVED'
          : 'ADMIN SIMULATION - VIEWING AS ' + who + ' - READ ONLY, NOTHING IS SAVED';
        const btn = 'display:inline-flex;align-items:center;min-height:36px;padding:8px 12px;border:1px solid rgba(255,255,255,.35);border-radius:7px;background:rgba(20,22,31,.9);color:#fff;font-family:var(--font-display,\'Orbitron\',sans-serif);font-size:.7rem;font-weight:800;letter-spacing:.06em;cursor:pointer;';
        return '<div role="status" style="margin-top:12px;border:2px solid #fbbf24;background:rgba(251,191,36,.14);color:#fde68a;padding:12px 14px;font-weight:900;">'
          + label
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">'
          + (soulSimMode === 'eligible'
            ? '<button type="button" data-soul-sim="leader" style="' + btn + '">SIMULATE AS LEADER</button>'
            : '<button type="button" data-soul-sim="eligible" style="' + btn + '">SIMULATE ELIGIBLE (777)</button>')
          + '<button type="button" data-soul-sim="exit" style="' + btn + '">EXIT SIMULATION</button>'
          + '</div></div>';
      }
      function updateSoulSimBanner() {
        const slot = document.getElementById('soulSimBannerSlot');
        if (slot) slot.innerHTML = soulSimBannerHtml();
      }
      let soulStatePromise = null; // single shared in-flight query
      function fetchSoulState() {
        if (soulStateCache && (Date.now() - soulStateCache.at) < SOUL_STATE_CACHE_MS) return Promise.resolve(soulStateCache.state);
        if (soulStatePromise) return soulStatePromise;
        soulStatePromise = apiPostAction({ action: 'getSoulCollectorState', sessionToken: vaultState.sessionToken })
          .then(state => {
            if (state && state.ok !== false) soulStateCache = { state, at: Date.now() };
            return state;
          })
          .finally(() => { soulStatePromise = null; });
        return soulStatePromise;
      }
      function cachedSoulState() {
        return soulStateCache ? soulStateCache.state : null;
      }
      // Owner rule (strict): ENTER / deep-link / simulate NEVER start a new
      // getSoulCollectorState query from the click. They reuse the cache
      // (any age) or attach to the query already in flight from page load
      // (the trophy preload below); with neither, entry still happens at
      // once with a neutral status. Only the preload (and the refresh
      // after a real collect) may call fetchSoulState().
      function sharedSoulStatePromise() {
        return soulStatePromise || null;
      }

      // Fullscreen altar (owner 02:21/02:22): the existing cemetery engine
      // fills the viewport BELOW the site header (header z-index stays on
      // top). No 2D data page anywhere in the flow.
      let soulOverlayEl = null;
      let soulOverlaySuppressed = false; // user closed it: tab must not reopen
      let soulOverlayScrollY = 0;
      let soulHiddenEls = []; // inline-hidden profile chrome, restored on ESC close
      let soulOverlayState = null; // last view state posted to the altar
      function soulOverlayRows(state) {
        const rowsRaw = ((state && (state.top100 || state.targets || state.players || state.rows || state.list)) || [])
          .concat(Array.isArray(state && state.immortalsOutsideTop100) ? state.immortalsOutsideTop100 : []);
        return rowsRaw.map((r, i) => {
          const kind = String((r && (r.immortalKind || r.classification || r.tier || r.status || r.kind)) || '').toUpperCase();
          return {
            name: String((r && (r.nickname || r.name || r.display || r.displayNick || r.target)) || '').trim(),
            rank: r && r.rank != null ? soulNum(r.rank, i + 1) : null,
            wins: soulNum(r && r.wins, 0),
            doomSeasonWins: soulNum(r && r.doomSeasonWins, 0),
            trophies: soulNum(r && r.trophies, 0),
            trophiesEffective: Boolean(r && r.trophiesEffective === true),
            absorbedTrophies: soulNum(r && r.absorbedTrophies, 0),
            countryCode: String((r && (r.countryCode || r.country_code)) || ''),
            nationality: String((r && (r.nationality || r.country)) || ''),
            immortal: Boolean(r && (r.immortal === true || r.isImmortal === true || kind.indexOf('IMMORTAL') !== -1 || kind.indexOf('INFERNAL') !== -1 || kind.indexOf('VALHALLA') !== -1)),
            kind, isSelf: Boolean(r && (r.isSelf || r.isViewer)),
            collectable: r && typeof r.collectable === 'boolean' ? r.collectable : null,
            excommunicado: Boolean(r && (r.excommunicado === true || r.isExcommunicado === true || (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(String((r.nickname || r.name || r.display || r.displayNick || r.target) || '')))))
          };
        }).filter(r => r.name);
      }
      function soulOverlayVerdict(state) {
        const nick = String((vaultState.user && vaultState.user.nickname) || '');
        const excommunicated = Boolean(!soulSimMode && nick && window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick));
        const verdict = altarGateVerdict(state, { excommunicated });
        const me = (state && (state.me || state.viewer || state.eligibility)) || {};
        const harvest = state && (state.harvestThisCycle || state.harvest);
        const canCollect = !harvest && (typeof me.canCollect === 'boolean' ? me.canCollect : Boolean(me.eligible));
        // Admin simulation preview (both modes): worthy FOR THE PREVIEW
        // ONLY. Outside simulation the gate is untouched: only the real
        // eligible DOOM is worthy. confirmSoulCollect checks soulSimMode
        // first and returns the preview result, so this can never reach
        // collectSoul / the backend.
        const preview = Boolean(soulSimMode && state && state.simulated && me.previewCollect);
        if (preview) {
          return { verdict: Object.assign({}, verdict, { enter: true, worthy: true, message: 'CHOOSE YOUR VICTIM. NOTHING IS SAVED.' }), worthy: true, preview: true };
        }
        return { verdict, worthy: Boolean(verdict.worthy && canCollect && !excommunicated), preview: false };
      }
      function postSoulOverlayState() {
        if (!soulOverlayEl || !soulOverlayState) return;
        const frame = soulOverlayEl.querySelector('#soulAltarFrame');
        if (!frame || !frame.contentWindow) return;
        const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
        frame.contentWindow.postMessage({
          type: 'soul-altar-state',
          canCollect: Boolean(worthy && !soulCollectBusy),
          worthy, bannerText: '', statusText: soulSimMode ? verdict.message : '', statusOpen: worthy,
          myTrophiesText: soulMyTrophies(soulOverlayState).text,
          simulated: Boolean(soulSimMode),
          harvests: (soulOverlayState && Array.isArray(soulOverlayState.harvests)) ? soulOverlayState.harvests : [],
          harvestThisCycle: (soulOverlayState && soulOverlayState.harvestThisCycle) || null,
          selected: soulConfirmTarget || '',
          rows: soulOverlayRows(soulOverlayState)
        }, window.location.origin);
      }
      function paintSoulOverlayBar(message, isDoom) {
        // Owner 02:32: NO text over the scene. Status/verdict live only in
        // the skull popup (iframe) and on the profile bar behind the
        // overlay. This only toggles the minimal admin-sim buttons.
        if (!soulOverlayEl) return;
        const sim = soulOverlayEl.querySelector('[data-altar-fs-sim]');
        if (sim) {
          sim.style.display = soulSimMode ? 'inline-flex' : 'none';
          const toggle = sim.querySelector('[data-soul-sim-toggle]');
          if (toggle) { toggle.dataset.soulSim = soulSimMode === 'eligible' ? 'leader' : 'eligible'; toggle.textContent = soulSimMode === 'eligible' ? 'SIMULATE AS LEADER' : 'SIMULATE ELIGIBLE (777)'; }
        }
      }
      function openAltarFullscreen() {
        soulOverlaySuppressed = false;
        soulAltarEntered = true;
        // Owner print 02:39: the profile hero copy carries
        // z-index:2147483000 !important (page.style.css .hero-card
        // .hero-copy, parent deliberately not trapping it), so it beats
        // the overlay z-index and paints over the game. No z-index race:
        // explicitly hide hero/banner/sidebar/content while fullscreen
        // (social-settings.css body.altar-fullscreen-open rules). Only
        // the fixed site nav stays above the overlay.
        document.body.classList.add('altar-fullscreen-open');
        // Owner 02:49: no hero tag/badge may paint over the game. The
        // profile badge (PILOT PROFILE) lives in .hero-copy/.hero-card;
        // hide every profile chrome node inline too, so even a stale
        // social-settings.css edge cannot uncover it. Only the fixed
        // site nav (.top-nav) stays. Restored exactly on ESC close.
        if (!soulHiddenEls.length) {
          document.querySelectorAll('.page-shell > *:not(.top-nav), .hero-card, .hero-copy, .hero-badge, .hero-inner, .hero-logo-wrap, #profAdminMenu').forEach(node => {
            soulHiddenEls.push({ node, display: node.style.display, visibility: node.style.visibility });
            node.style.display = 'none'; node.style.visibility = 'hidden';
          });
        }
        if (soulOverlayEl && document.body.contains(soulOverlayEl)) { paintSoulOverlayBar(); return; }
        soulOverlayScrollY = window.scrollY || 0;
        const el = document.createElement('div');
        el.id = 'altarFullscreen';
        el.className = 'altar-fullscreen';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'Sacrifice Altar');
        // Inline critical styles: the overlay must cover hero/menu/banner
        // even if a stale CSS edge is served (owner print 02:32). Only the
        // site nav (z-index 2147483000) stays above it.
        el.style.cssText = 'position:fixed;top:var(--wotan-nav-h,66px);left:0;right:0;bottom:0;'
          + 'z-index:2147482000;background:#000;display:flex;flex-direction:column;';
        el.innerHTML =
          '<div class="altar-fs-controls" style="position:absolute;top:8px;right:10px;z-index:2;display:flex;gap:8px;align-items:center;">'
          + '<span data-altar-fs-sim style="display:none;gap:8px;">'
          + '<button type="button" data-soul-sim-toggle data-soul-sim="eligible">SIMULATE ELIGIBLE (777)</button>'
          + '<button type="button" data-soul-sim="exit">EXIT SIMULATION</button></span>'
          + '</div>'
          + '<iframe id="soulAltarFrame" class="altar-fs-frame" title="Sacrifice Altar" '
          + 'style="flex:1 1 auto;width:100%;height:100%;border:0;display:block;background:#000;" '
          + 'src="../cemetery/?altar=1&embed=1&v=20261230cemtimer1"></iframe>';
        document.body.appendChild(el);
        soulOverlayEl = el;
        document.body.style.overflow = 'hidden';
        el.addEventListener('click', event => {
          const simBtn = event.target && event.target.closest ? event.target.closest('[data-soul-sim]') : null;
          if (simBtn) setSoulSimulation(simBtn.dataset.soulSim);
        });
        const frame = el.querySelector('#soulAltarFrame');
        frame.addEventListener('load', () => {
          postSoulOverlayState();
          try {
            frame.contentDocument.addEventListener('keydown', event => {
              if (event.key === 'Escape' && soulOverlayEl) closeAltarFullscreen();
            });
          } catch (_) { /* cross-origin guard: parent ESC listener remains */ }
        });
        paintSoulOverlayBar();
        postSoulOverlayState();
      }
      function closeAltarFullscreen() {
        soulOverlaySuppressed = true;
        soulAltarEntered = false;
        soulConfirmTarget = '';
        if (soulOverlayEl) { soulOverlayEl.remove(); soulOverlayEl = null; }
        document.body.classList.remove('altar-fullscreen-open');
        soulHiddenEls.forEach(({ node, display, visibility }) => { node.style.display = display; node.style.visibility = visibility; });
        soulHiddenEls = [];
        document.body.style.overflow = '';
        window.scrollTo(0, soulOverlayScrollY);
      }
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && soulOverlayEl) closeAltarFullscreen();
      });
      if (!window.__soulAltarBridge) {
        window.__soulAltarBridge = true;
        window.addEventListener('message', event => {
          if (event.origin !== window.location.origin) return;
          const data = event.data || {};
          const frame = document.getElementById('soulAltarFrame');
          if (!frame || event.source !== frame.contentWindow) return;
          if (data.type === 'soul-altar-ready') { postSoulOverlayState(); return; }
          if (data.type === 'soul-altar-no') { soulConfirmTarget = ''; paintSoulOverlayBar(); return; }
          if (data.type === 'soul-altar-infernal-toast') { if (typeof showInfernalToastParent === 'function') showInfernalToastParent(String(data.winner || '')); return; }
          if (data.type === 'soul-altar-close') { closeAltarFullscreen(); return; }
          if (data.type === 'soul-altar-confirm-yes') { soulConfirmTarget = String(data.target || ''); confirmSoulCollect(true); return; }
          if (data.type === 'soul-altar-select' || data.type === 'soul-altar-collect') {
            const target = String(data.target || '');
            if (!target || !soulOverlayState) return;
            const row = soulOverlayRows(soulOverlayState).find(r => r.name === target && !r.immortal);
            if (!row || row.isSelf || (row.rank != null && row.rank > 100)) return;
            const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
            if (data.type === 'soul-altar-collect' && (!worthy || soulCollectBusy)) {
              paintSoulOverlayBar(soulSimMode
                ? 'ADMIN SIMULATION - READ ONLY. NO SOUL WAS COLLECTED. NOTHING WAS SAVED.'
                : verdict.message, false);
              return;
            }
            if (row.collectable === false && worthy) return;
            paintSoulOverlayBar();
            postSoulOverlayState();
          }
        });
      }
      async function confirmSoulCollect(fromAltarFx) {
        const postResult = r => { const f = document.getElementById('soulAltarFrame'); if (f && f.contentWindow) f.contentWindow.postMessage(Object.assign({ type: 'soul-altar-result' }, r), window.location.origin); };
        if (!soulConfirmTarget || soulCollectBusy) return;
        if (soulCollectSettled || !soulOverlayState) {
          // Answer at once: never leave the altar waiting the full 5:00.
          const wt = soulConfirmTarget; soulConfirmTarget = '';
          if (fromAltarFx) postResult({ ok: false, preview: false, target: wt, error: 'THE SACRIFICE WAS REFUSED. NO SOUL WAS COLLECTED.' });
          return;
        }
        const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
        if (soulSimMode) {
          const simRow = soulOverlayRows(soulOverlayState).find(r => r.name === soulConfirmTarget);
          const simTarget = soulConfirmTarget; soulConfirmTarget = '';
          paintSoulOverlayBar('ADMIN SIMULATION PREVIEW - READ ONLY. NO SOUL WAS COLLECTED. NOTHING WAS SAVED.', false);
          if (fromAltarFx && simRow) postResult({ ok: true, preview: true, target: simTarget, trophies: Math.max(0, Math.floor(Math.max(simRow.wins || 0, simRow.doomSeasonWins || 0))), winner: soulSimLeaderName || '' });
          return;
        }
        if (soulOverlayState.simulated) { // simulated view, sim exited: never collect for real
          const wt = soulConfirmTarget; soulConfirmTarget = '';
          if (fromAltarFx) postResult({ ok: false, preview: true, target: wt, error: 'ADMIN SIMULATION PREVIEW - NO SOUL WAS COLLECTED. NOTHING WAS SAVED.' });
          return;
        }
        if (!worthy) { const wt = soulConfirmTarget; soulConfirmTarget = ''; if (fromAltarFx) postResult({ ok: false, preview: false, target: wt, error: verdict.message }); paintSoulOverlayBar(verdict.message, false); postSoulOverlayState(); return; }
        const target = soulConfirmTarget;
        soulCollectBusy = true;
        paintSoulOverlayBar('COLLECTING THE SOUL OF ' + target + '...', true);
        postSoulOverlayState();
        let res = null;
        try {
          res = await apiPostAction({ action: 'collectSoul', sessionToken: vaultState.sessionToken, target, targetNickname: target });
        } catch (_) { res = null; }
        soulCollectBusy = false;
        soulConfirmTarget = '';
        soulStateCache = null;
        if (res && res.ok === true) {
          soulCollectSettled = true;
          const rowT = soulOverlayRows(soulOverlayState).find(r => r.name === target);
          const absorbedRaw = [res.trophiesAbsorbed, res.absorbedTrophies,
            res.harvest && res.harvest.trophiesAbsorbed, res.harvest && res.harvest.targetWins]
            .find(v => v != null && Number.isFinite(Number(v)) && Number(v) > 0);
          const victimTrophies = rowT ? Math.max(0, Math.floor(Math.max(rowT.wins || 0, rowT.doomSeasonWins || 0))) : 0;
          if (fromAltarFx) postResult({ ok: true, preview: false, target, trophies: absorbedRaw != null ? Math.max(0, Math.floor(Number(absorbedRaw))) : victimTrophies, winner: String((vaultState.user && vaultState.user.nickname) || '') });
          else if (typeof showInfernalToastParent === 'function') showInfernalToastParent(target);
          paintSoulOverlayBar('SOUL COLLECTED — ' + target + ' HAS BEEN HARVESTED. YOU ASCEND TO INFERNAL.', true);
        } else {
          if (fromAltarFx) postResult({ ok: false, preview: false, target, error: 'THE SACRIFICE WAS REFUSED — ' + String((res && res.error) || 'THE SERVER REFUSED THE COLLECTION.') + ' NO SOUL WAS COLLECTED.' });
          paintSoulOverlayBar('COLLECT FAILED — ' + String((res && res.error) || 'THE SERVER REFUSED THE COLLECTION. ANOTHER DOOM MAY HAVE COLLECTED FIRST.'), false);
        }
        const state = await fetchSoulState().catch(() => null);
        if (state && state.ok !== false) {
          soulOverlayState = applySoulSimulation(state);
          updateAltarTrophyCounters(soulOverlayState);
          postSoulOverlayState();
        }
        paintSoulOverlayBar();
      }
      function enterAltarFlow(btn) {
        if (!vaultState.user || !vaultState.sessionToken) {
          soulAltarEntered = false;
          showAltarGateMessage('SIGN IN FIRST. EVERYONE MAY ENTER THE ALTAR AFTER SIGN IN. ONLY THE DOOM MAY SACRIFICE.', false);
          if (activeProfTab !== 'soul-collector') {
            activeProfTab = 'soul-collector';
            window.location.hash = '#soul-collector';
          }
          renderProfileTabView();
          return;
        }
        // Straight into the 3D fullscreen. Button never disabled, entry
        // never waits for the backend; verdict from cache or background.
        openAltarFullscreen();
        const cached = cachedSoulState();
        if (cached && cached.ok !== false) {
          soulOverlayState = applySoulSimulation(cached);
          const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
          updateSoulSimBanner();
          updateAltarTrophyCounters(soulOverlayState);
          showAltarGateMessage(verdict.message, worthy);
          paintSoulOverlayBar(verdict.message, worthy);
          postSoulOverlayState();
        } else {
          paintSoulOverlayBar();
        }
        const sharedSoulState = sharedSoulStatePromise();
        if (sharedSoulState) sharedSoulState.then(state => {
          if (!state || state.ok === false) {
            paintSoulOverlayBar();
            return;
          }
          soulOverlayState = applySoulSimulation(state);
          const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
          updateSoulSimBanner();
          updateAltarTrophyCounters(soulOverlayState);
          showAltarGateMessage(verdict.message, worthy);
          paintSoulOverlayBar(verdict.message, worthy);
          postSoulOverlayState();
        }).catch(() => {
          paintSoulOverlayBar();
        });
      }
      function setSoulSimulation(mode) {
        if (!isOwnerAdmin(vaultState.user)) return;
        soulSimMode = (mode === 'leader' || mode === 'eligible') ? mode : '';
        soulConfirmTarget = '';
        soulNotice = '';
        soulGateNotice = '';
        updateSoulSimBanner();
        if (!soulSimMode) { closeAltarFullscreen(); renderProfileTabView(); return; }
        openAltarFullscreen();
        const cached = cachedSoulState();
        if (cached && cached.ok !== false) {
          soulOverlayState = applySoulSimulation(cached);
          const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
          updateAltarTrophyCounters(soulOverlayState);
          paintSoulOverlayBar(verdict.message, worthy);
          postSoulOverlayState();
        } else {
          paintSoulOverlayBar();
        }
        const sharedSoulState = sharedSoulStatePromise();
        if (sharedSoulState) sharedSoulState.then(state => {
          if (!state || state.ok === false || !soulSimMode) return;
          soulOverlayState = applySoulSimulation(state);
          const { verdict, worthy } = soulOverlayVerdict(soulOverlayState);
          updateSoulSimBanner();
          updateAltarTrophyCounters(soulOverlayState);
          paintSoulOverlayBar(verdict.message, worthy);
          postSoulOverlayState();
        }).catch(() => null);
      }
      appEl.addEventListener('click', event => {
        const enterBtn = event.target && event.target.closest ? event.target.closest('[data-altar-enter]') : null;
        if (enterBtn) { enterAltarFlow(enterBtn); return; }
        const openTabBtn = event.target && event.target.closest ? event.target.closest('[data-altar-open-tab]') : null;
        if (openTabBtn) { enterAltarFlow(openTabBtn); return; }
        const simBtn = event.target && event.target.closest ? event.target.closest('[data-soul-sim]') : null;
        if (simBtn) setSoulSimulation(simBtn.dataset.soulSim);
      });
      // Trophy counter must be visible BEFORE ENTER is pressed: load the real
      // state async (30s cache shared with tab/enter), never block the profile.
      if (vaultState.user && vaultState.sessionToken) {
        fetchSoulState().then(state => {
          if (state && state.ok !== false) updateAltarTrophyCounters(applySoulSimulation(state));
        }).catch(() => null);
      } else {
        soulMyTrophiesText = 'YOUR TROPHIES: SIGN IN FIRST';
        document.querySelectorAll('[data-altar-trophies]').forEach(el => { el.textContent = soulMyTrophiesText; });
        const pillText = document.querySelector('[data-altar-status-text]');
        if (pillText) pillText.textContent = 'SIGN IN FIRST';
      }

      function saveUserAvatarAction(avatarCfg, statusEl) {
        const doSave = async () => {
          try {
            const res = await apiPostAction({
              action: 'saveUserAvatar',
              sessionToken: vaultState.sessionToken,
              avatarConfig: avatarCfg
            });
            if (res && res.authRequired) {
              openAuthModal(doSave, 'Faça login para salvar seu Avatar e Garagem no Pilot Vault.');
              return false;
            }
            if (!res || !res.ok) {
              if (statusEl) statusEl.textContent = (res && res.error) || 'Erro ao salvar avatar no banco.';
              return false;
            }
            if (res.user) {
              if (res.user.avatarConfig && window.WotanParallaxStudio) {
                window.WotanParallaxStudio.setUserAvatarConfig(res.user.avatarConfig);
              }
              saveStoredSession(vaultState.sessionToken, res.user);
            }
            return true;
          } catch (err) {
            if (statusEl) statusEl.textContent = 'Erro de rede ao salvar avatar.';
            return false;
          }
        };
        if (!requireAuthenticatedUser(doSave, 'Faça login ou registre-se para salvar seu Avatar e Garagem no banco de dados.')) {
          return Promise.resolve(false);
        }
        return doSave();
      }

      async function renderProfileTabView() {
        if (!tabBody || !document.body.contains(tabBody)) return;
        document.querySelectorAll('[data-prof-tab]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.profTab === activeProfTab);
        });
        const leftMenuEl = document.querySelector('.profile-left-menu');
        const activeMenuBtn = leftMenuEl && leftMenuEl.querySelector('[data-prof-tab].active');
        if (leftMenuEl && activeMenuBtn && leftMenuEl.scrollWidth > leftMenuEl.clientWidth) {
          const menuRect = leftMenuEl.getBoundingClientRect();
          const btnRect = activeMenuBtn.getBoundingClientRect();
          leftMenuEl.scrollLeft += btnRect.left - menuRect.left - (menuRect.width - btnRect.width) / 2;
        }

        const user = vaultState.user;

        if (activeProfTab === 'photos') {
          if (!isOwnerAdmin(user)) { activeProfTab = 'info'; renderProfileTabView(); return; }
          tabBody.innerHTML = `<section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">ADMIN //</span> PILOT PHOTO MANAGER</div><div class="hud-card-body"><p class="auth-modal-desc">Select any pilot, then upload a profile portrait and up to three car photos. Only the site admin can upload or replace these images; pilots cannot upload profile photos.</p><form id="adminProfilePhotosForm" class="admin-form-stack"><label class="admin-label" for="adminPhotoNickname">PILOT PROFILE</label><input id="adminPhotoNickname" class="admin-input" list="adminPhotoDrivers" maxlength="60" placeholder="Select or type pilot nickname" required><datalist id="adminPhotoDrivers"></datalist><label class="admin-label" for="adminProfilePortrait">PROFILE PHOTO</label><input id="adminProfilePortrait" class="admin-input" type="file" accept="image/png,image/jpeg,image/webp"><label class="admin-label" for="adminPhotoCar">CAR PHOTO LABEL (OPTIONAL)</label><input id="adminPhotoCar" class="admin-input" maxlength="80" placeholder="Exact NFSU2 car name"><div id="adminPhotoPreview" class="profile-car-showcase-grid"></div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">${[0,1,2].map(i=>`<label class="admin-label">CAR PHOTO ${i+1}<input class="admin-input" type="file" accept="image/png,image/jpeg,image/webp" data-admin-profile-photo="${i}"></label>`).join('')}</div><button type="submit" class="submit-btn">SAVE PROFILE &amp; CAR PHOTOS &gt;&gt;&gt;</button><div id="adminPhotoStatus" class="comment-feedback" role="status"></div></form></div></section>`;
          const driverInput = document.getElementById('adminPhotoNickname');
          const preview = document.getElementById('adminPhotoPreview');
          const existing = { keys:[], profilePhotoKey:'', removeProfilePhoto:false };
          fetch(getApiUrl() + '?action=driverProfiles&_=' + Date.now(), { cache:'no-store' }).then(r=>r.json()).then(data=>{ document.getElementById('adminPhotoDrivers').innerHTML=Object.values(data.profiles||{}).map(p=>`<option value="${escapeHtml(p.nickname||'')}"></option>`).join(''); }).catch(()=>{});
          driverInput.addEventListener('change', async () => {
            const nickname=driverInput.value.trim(); existing.keys=[]; existing.profilePhotoKey=''; existing.removeProfilePhoto=false; preview.innerHTML='';
            if (!nickname) return;
            try {
              const data=await fetch(getApiUrl()+'?action=profileSocial&nickname='+encodeURIComponent(nickname)+'&_='+Date.now(),{cache:'no-store'}).then(r=>r.json());
              existing.keys=Array.isArray(data.carShowcase)?data.carShowcase.slice(0,3):[];
              existing.profilePhotoKey=String(data.profilePhotoKey||'');
              const keys=[...existing.keys.filter(Boolean), ...(existing.profilePhotoKey?[existing.profilePhotoKey]:[])]; const media=keys.length?await fetch(getApiUrl()+'?action=magazineMedia&keys='+encodeURIComponent(keys.join(',')),{cache:'no-store'}).then(r=>r.json()):{media:{}};
              preview.innerHTML=(existing.profilePhotoKey&&media.media&&media.media[existing.profilePhotoKey]?`<div class="profile-car-showcase-slot"><img src="${escapeHtml(media.media[existing.profilePhotoKey])}" alt="Profile photo"><span class="profile-car-slot-label">PROFILE PHOTO</span><button type="button" class="admin-action-btn" data-admin-photo-remove-profile>REMOVE</button></div>`:'')+existing.keys.map((key,index)=>key&&media.media&&media.media[key]?`<div class="profile-car-showcase-slot"><img src="${escapeHtml(media.media[key])}" alt="Pilot car photo ${index+1}"><span class="profile-car-slot-label">CAR PHOTO ${index+1}</span><button type="button" class="admin-action-btn" data-admin-photo-remove="${index}">REMOVE</button></div>`:'').join('');
              document.getElementById('adminPhotoCar').value=data.carShowcaseTargetCar||'';
            } catch (_) { preview.textContent='Pilot profile or gallery unavailable.'; }
          });
          preview.addEventListener('click', event=>{const portrait=event.target.closest('[data-admin-photo-remove-profile]');if(portrait){existing.profilePhotoKey='';existing.removeProfilePhoto=true;portrait.closest('.profile-car-showcase-slot')?.remove();return;}const button=event.target.closest('[data-admin-photo-remove]');if(!button)return;existing.keys[Number(button.dataset.adminPhotoRemove)]='';button.closest('.profile-car-showcase-slot')?.remove();});
          document.getElementById('adminProfilePhotosForm').addEventListener('submit', async event=>{
            event.preventDefault(); const status=document.getElementById('adminPhotoStatus'); status.textContent='Uploading PNGs...';
            try {
              const inputs=[...event.currentTarget.querySelectorAll('[data-admin-profile-photo]')];
              const readImage=input=>new Promise((resolve,reject)=>{const file=input.files&&input.files[0];if(!file){resolve('');return;}if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>600*1024){reject(new Error('Each photo must be PNG, JPEG or WebP under 600 KB.'));return;}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=reject;reader.readAsDataURL(file);});
              const portrait=await readImage(document.getElementById('adminProfilePortrait'));
              const images=await Promise.all(inputs.map(readImage));
              const payload=await apiPostAction({action:'saveProfileCarImages',sessionToken:vaultState.sessionToken,nickname:driverInput.value.trim(),car:document.getElementById('adminPhotoCar').value.trim(),profilePhotoDataUrl:portrait,removeProfilePhoto:existing.removeProfilePhoto,images:images,preserve:images.map((value,index)=>!value&&Boolean(existing.keys[index]))});
              if(!payload||!payload.ok)throw new Error((payload&&payload.error)||'Upload failed.'); existing.keys=payload.carShowcase||[];existing.profilePhotoKey=payload.profilePhotoKey||'';existing.removeProfilePhoto=false;inputs.forEach(input=>input.value='');document.getElementById('adminProfilePortrait').value='';status.textContent=`Profile photos saved for ${payload.nickname}.`;driverInput.dispatchEvent(new Event('change'));
            } catch(error) { status.textContent=error.message||'Upload failed.'; }
          });
          return;
        }

        if (activeProfTab === 'spotify') {
          if (!canEditOwnAvatar(user)) { activeProfTab = 'info'; renderProfileTabView(); return; }
          const nickname = String(user.nickname || '').trim();
          tabBody.innerHTML = `<section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">SPOTIFY //</span> YOUR ONE PROFILE TRACK</div><div class="hud-card-body"><p class="auth-modal-desc">Set one Spotify track for your public driver profile. Paste a track link from open.spotify.com; albums, playlists and other services are not accepted.</p><form id="profSpotifyForm" class="admin-form-stack"><label class="admin-label" for="profSpotifyTrack">SPOTIFY TRACK LINK</label><input id="profSpotifyTrack" class="admin-input" type="url" inputmode="url" maxlength="300" placeholder="https://open.spotify.com/track/..." autocomplete="url"><button type="submit" class="submit-btn">SAVE SPOTIFY TRACK &gt;&gt;&gt;</button><button type="button" id="profSpotifyClear" class="admin-action-btn">REMOVE TRACK</button><div id="profSpotifyStatus" class="comment-feedback" role="status" aria-live="polite"></div></form></div></section>`;
          const input = document.getElementById('profSpotifyTrack');
          const status = document.getElementById('profSpotifyStatus');
          try {
            const params = new URLSearchParams({ action:'profileSocial', nickname, session:vaultState.sessionToken || '', _:String(Date.now()) });
            const profile = await fetch(getApiUrl() + '?' + params.toString(), { cache:'no-store' }).then(response => response.json());
            input.value = String(profile.spotifyUrl || '');
            if (!profile.claimed || !profile.isOwner) throw new Error('This account has not claimed this driver profile. Claim it using this account nickname first.');
          } catch (error) { status.textContent = error.message || 'Could not load your Spotify track.'; }
          const saveSpotify = async spotifyUrl => {
            status.textContent = 'Saving Spotify track...';
            try {
              const result = await apiPostAction({ action:'savePilotProfileDetails', sessionToken:vaultState.sessionToken, spotifyUrl });
              if (!result || !result.ok) throw new Error((result && result.error) || 'Could not save the Spotify track.');
              if (result.user) saveStoredSession(vaultState.sessionToken, result.user);
              input.value = spotifyUrl;
              status.textContent = spotifyUrl ? 'Spotify track saved to your public profile.' : 'Spotify track removed from your public profile.';
            } catch (error) { status.textContent = error.message || 'Could not save the Spotify track.'; }
          };
          document.getElementById('profSpotifyForm').addEventListener('submit', event => {
            event.preventDefault();
            const spotifyUrl = input.value.trim();
            if (!/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[A-Za-z0-9]{10,64}(?:\?[^\s]*)?$/i.test(spotifyUrl)) {
              status.textContent = 'Paste one Spotify track URL from https://open.spotify.com/track/…';
              return;
            }
            saveSpotify(spotifyUrl);
          });
          document.getElementById('profSpotifyClear').addEventListener('click', () => { input.value = ''; saveSpotify(''); });
          return;
        }

        const mountBlueprintGarage = async (bpBox, editable, fbSlot = '', fbType = '', fbText = '') => {
          if (!bpBox) return;
          const nick = String((user && user.nickname) || '').trim();
          const nickKey = nick.toLowerCase();
          let carsMap = {};
          try {
            const sr = await fetch(root + 'data/player_cars.json?v=20261225pc1', { cache: 'no-cache' });
            if (sr.ok) { const sj = await sr.json(); if (sj && sj.cars) Object.assign(carsMap, sj.cars); }
          } catch (_) {}
          if (getApiUrl()) {
            try {
              const lr = await fetch(getApiUrl() + '?action=playerCars&_=' + Date.now(), { cache: 'no-store' });
              if (lr.ok) {
                const lj = await lr.json();
                if (lj && lj.ok && lj.cars) {
                                    Object.keys(lj.cars).forEach(k => {
                    const nk = k.toLowerCase();
                    const prevRec = carsMap[nk] || {};
                    const nextRec = Object.assign({}, prevRec, lj.cars[k]);
                    ['main', 'backup'].forEach(slot => {
                      const prevSlot = prevRec[slot], nextSlot = nextRec[slot];
                      if (prevSlot && nextSlot && prevSlot.plate && !nextSlot.plate) {
                        nextRec[slot] = Object.assign({}, nextSlot, { plate: prevSlot.plate, plateState: plateStateOf(prevSlot) });
                      }
                    });
                    carsMap[nk] = nextRec;
                  });
                }
              }
            } catch (_) {}
          }
          const rec = carsMap[nickKey] || {};
          const nowMs = Date.now();
          const slotHtml = (slotKey, title) => {
            const ent = rec[slotKey] || null;
            const isCustom = Boolean(ent && ent.carId);
            const nextMs = Number((ent && ent.nextChangeAtMs) || 0);
            const locked = isCustom && nextMs > nowMs;
            const lockDate = locked ? String(ent.nextChangeAt || new Date(nextMs).toISOString()).slice(0, 16).replace('T', ' ') + ' UTC' : '';
            const modelTxt = isCustom ? (ent.carLabel || ent.carId) : 'Wotan Hummer H2';
            const plateTxt = isCustom ? (ent.plate || ent.carId) : 'WOTAN';
            const plateState = isCustom ? plateStateOf(ent) : '';
            const href = isCustom ? (ent.presetSlug ? `${linkBase}garage/?v=20261231fitfix1&car=${encodeURIComponent(ent.presetSlug)}` : `${linkBase}garage/?v=20261231fitfix1&driver=${encodeURIComponent(nick)}&slot=${slotKey}`) : `${linkBase}garage/?v=20261231fitfix1&car=hummer`;
            const fb = fbSlot === slotKey && fbText ? `<div class="bv-gr-fb ${fbType === 'err' ? 'is-err' : 'is-ok'}">${escapeHtml(fbText)}</div>` : '';
            return `<article class="bv-gr-slot-card${isCustom ? ' is-custom' : ' is-default'}">
              <div class="bv-gr-slot-media"><img src="${escapeHtml(root)}assets/wotan_hummer.png" alt="${escapeHtml(modelTxt)}"><span class="bv-gr-slot-kicker">${title}</span><span class="bv-gr-slot-src${isCustom ? ' is-live' : ''}">${isCustom ? escapeHtml(String(ent.source || 'SITE').replace(/_/g, ' ')) : 'DEFAULT'}</span></div>
              <div class="bv-gr-slot-body">
                <div class="bv-gr-slot-title"><strong>${escapeHtml(modelTxt)}</strong><span class="bv-gr-plate-wrap">${plateFlagHtml(plateState)}<span class="bv-gr-plate">${escapeHtml(plateTxt)}</span></span></div>
                <a class="bv-tab-action-link bv-gr-view-btn" href="${escapeHtml(href)}">VIEW IN 3D GARAGE →</a>
                ${editable && isCustom ? plateEditorHtml(slotKey, plateTxt, plateState) : ''}
                  ${editable ? `<div class="bv-gr-upload-row"><label class="bv-gr-upload-btn${locked ? ' is-locked' : ''}">${locked ? `LOCKED (${escapeHtml(lockDate)})` : 'UPLOAD .NFSBUILD.JSON'}<input type="file" accept=".json,.nfsbuild" data-prof-bp-slot="${slotKey}" ${locked ? 'disabled' : ''} hidden></label><small>Discord: <code>/${slotKey === 'backup' ? 'backup_car' : 'main_car'}</code> · 7-day lock</small></div>${fb}` : '<small class="bv-gr-slot-hint">Sign in to upload your .nfsbuild.json (7-day lock).</small>'}
              </div>
            </article>`;
          };
          bpBox.innerHTML = `<div class="bv-gr-onboard-head"><div><small>MAIN &amp; BACKUP 3D BLUEPRINTS (.NFSBUILD.JSON · MAX 64 KB)</small><h4>YOUR GARAGE (2 CARS) — 7-DAY COOLDOWN PER SLOT</h4></div><a class="bv-tab-action-link" href="${linkBase}cemetery/">CEMETERY 3D →</a></div>
            <div class="bv-gr-slots-grid">${slotHtml('main', 'MAIN CAR')}${slotHtml('backup', 'BACKUP CAR')}</div>
            <div class="bv-gr-onboard-steps">
              <div><b>01</b><span>Join <a href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">Discord</a> &amp; run <code>/gametag</code>, <code>/nationality</code>, <code>/car</code>.</span></div>
              <div><b>02</b><span>Issue your <strong>Driver License</strong> (<code>VISA PASS</code> / <code>WR-XXXX</code>).</span></div>
              <div><b>03</b><span>Run <code>/reset_my_password</code> in <code>#reset_password</code> &amp; sign in on site.</span></div>
              <div><b>04</b><span>Upload cars here or via <code>/main_car</code> &amp; <code>/backup_car</code> and set Spotify.</span></div>
            </div>`;
          bindPlateEditors(bpBox, (slotKey, type, text) => mountBlueprintGarage(bpBox, editable, slotKey, type, text), apiPostAction, () => vaultState.sessionToken);
          bpBox.querySelectorAll('[data-prof-bp-slot]').forEach(inp => {
            inp.addEventListener('change', async ev => {
              const file = ev.target.files && ev.target.files[0];
              const slotKey = inp.dataset.profBpSlot === 'backup' ? 'backup' : 'main';
              inp.value = '';
              if (!file) return;
              try {
                const text = await file.text();
                if (text.length > 65536 || /"(?:__proto__|constructor|prototype)"\s*:/i.test(text) || /[<>]/.test(text)) {
                  throw new Error('Rejected: invalid size or unsafe content.');
                }
                const bp = JSON.parse(text);
                if (!bp || bp.format !== 'nfsu2-car-blueprint' || bp.v !== 1 || bp.game !== 'ug2') {
                  throw new Error('Only standardized NFSU2 .nfsbuild.json (v1) files are accepted.');
                }
                const res = await apiPostAction({ action: 'savePlayerCarBlueprint', sessionToken: vaultState.sessionToken, slot: slotKey, blueprint: bp });
                if (!res || !res.ok) throw new Error((res && res.error) || 'Upload rejected.');
                await mountBlueprintGarage(bpBox, editable, slotKey, 'ok', `Saved ${res.entry?.carLabel || bp.carModel?.id}! ${res.alert || '7-day cooldown active.'}`);
              } catch (err) {
                await mountBlueprintGarage(bpBox, editable, slotKey, 'err', String((err && err.message) || err));
              }
            });
          });
        };

        if (activeProfTab === 'garage') {
          const loggedIn = Boolean(user);
          tabBody.innerHTML = `
            <section class="hud-card" id="garage">
              <div class="hud-card-header"><span class="hud-header-accent">03 //</span> GARAGE (2 CARS — MAIN &amp; BACKUP)</div>
              <div class="hud-card-body">
                <div id="profileGarageGate"></div>
                <section id="profileGarageBpBox" class="bv-gr-onboard-card" aria-label="Main and Backup 3D Car Blueprints"></section>
              </div>
            </section>
          `;
          if (!loggedIn) {
            mountReadonlyLoginGate(document.getElementById('profileGarageGate'), 'Sign in to manage your 2 Garage cars (Main & Backup .nfsbuild.json).');
          }
          mountBlueprintGarage(document.getElementById('profileGarageBpBox'), loggedIn);
          return;
        }

        if (activeProfTab === 'carcards') {
          const loggedIn = Boolean(user);
          const nick = String((user && (user.nickname || user.displayNick)) || 'PILOT').trim();
          const nickKey = nick.toLowerCase();
          const localKey = 'wotan_user_carcards_v1_' + (nickKey || 'guest');
          tabBody.innerHTML = `
            <section class="hud-card" id="carcards">
              <div class="hud-card-header"><span class="hud-header-accent">04 //</span> BATTLE CAR'ds — 5 MONTHLY DECK FRAMES</div>
              <div class="hud-card-body">
                <div id="profileCarCardsGate"></div>
                <div id="profileCarCardsStatus" class="comment-feedback" role="status" aria-live="polite" style="margin-bottom:12px;"></div>
                <div id="profileCarCardsGrid" class="wcc-profile-slots-grid"></div>
              </div>
            </section>
          `;
          if (!loggedIn) {
            mountReadonlyLoginGate(document.getElementById('profileCarCardsGate'), 'Sign in to attach .nfsbuild.json files and forge up to 5 Battle CAR\'ds.');
          }
          const gridEl = document.getElementById('profileCarCardsGrid');
          const statusEl = document.getElementById('profileCarCardsStatus');
          const E = window.WotanCarCardsEngine;
          // Battle CAR'ds uploader is verified-only: registered on the site
          // AND a member of the Discord server (live verified list).
          let cardsVerified = false;
          if (loggedIn) {
            try {
              const vr = await fetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers', { cache: 'no-store' });
              const vj = vr.ok ? await vr.json() : null;
              cardsVerified = Boolean(vj && Array.isArray(vj.nicknames)
                && vj.nicknames.some(n => String(n).trim().toLowerCase() === nickKey))
                && !(window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick)); /* EXCOMMUNICADO sobrepoe verified-only */
            } catch (_) { cardsVerified = false; }
          }
          if (loggedIn && !cardsVerified) {
            if (statusEl) statusEl.innerHTML = '🔒 <strong>VERIFIED ONLY</strong> — Battle CAR\'ds are locked for non-verified pilots. Join the <a href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">Wotan Race Discord</a>, register there with the same nickname, and the uploader unlocks automatically.';
          }

          const loadUserSlots = async () => {
            const slots = [null, null, null, null, null];
            try {
              const cached = JSON.parse(localStorage.getItem(localKey) || '[]');
              if (Array.isArray(cached)) {
                cached.slice(0, 5).forEach((item, i) => { if (item && item.ok) slots[i] = item; });
              }
            } catch (_) {}
            if (loggedIn && getApiUrl() && nickKey) {
              try {
                const r = await fetch(getApiUrl() + '?action=battleCards&owner=' + encodeURIComponent(nick) + '&_=' + Date.now(), { cache: 'no-store' });
                if (r.ok) {
                  const j = await r.json();
                  const list = (j && (j.cards || j.deck)) || [];
                  if (Array.isArray(list)) {
                    list.slice(0, 5).forEach((rawCard, idx) => {
                      const slotIdx = Number.isInteger(rawCard.slot) ? Math.max(0, Math.min(4, rawCard.slot)) : idx;
                      if (rawCard && rawCard.blueprint && E) {
                        const built = E.computeCarCardStats(rawCard.blueprint, { owner: nick, cardId: rawCard.cardId });
                        if (built && built.ok) slots[slotIdx] = built;
                      } else if (rawCard && rawCard.ok) {
                        slots[slotIdx] = rawCard;
                      }
                    });
                  }
                }
              } catch (_) {}
            }
            return slots;
          };

          const renderSlots = async () => {
            if (!gridEl) return;
            const slots = await loadUserSlots();
            gridEl.innerHTML = slots.map((card, idx) => {
              if (card && E) {
                return `<div class="wcc-slot-filled" data-slot-idx="${idx}">${E.renderCarCardHtml(card, { assetBase: '../assets/car_cards/', licenseBase: '../assets/licenses/', cardId: card.cardId || ('SLOT_' + (idx + 1)) })}</div>`;
              }
              return `
                <article class="wcc-empty-slot-card" data-slot-idx="${idx}">
                  <span class="wcc-empty-slot-kicker">SLOT 0${idx + 1} // EMPTY</span>
                  <div class="wcc-empty-slot-icon">+</div>
                  <strong class="wcc-empty-slot-title">NO CAR'd GENERATED</strong>
                  <p class="wcc-empty-slot-sub">Attach a standardized <code>.nfsbuild.json</code> (v1) blueprint to forge this card.</p>
                  ${loggedIn && cardsVerified
                    ? `<label class="wcc-attach-btn">ATTACH .JSON<input type="file" accept=".json,.nfsbuild" data-card-attach-slot="${idx}" hidden></label>`
                    : `<span class="wcc-empty-slot-sub">${loggedIn ? '🔒 Verified pilots only — join the Discord to unlock' : 'Sign in to attach'}</span>`}
                </article>
              `;
            }).join('');

            gridEl.querySelectorAll('.wcc-card-scene').forEach(sceneEl => {
              const card3d = sceneEl.querySelector('.wcc-card-3d');
              sceneEl.addEventListener('click', () => sceneEl.classList.toggle('is-flipped'));
              sceneEl.addEventListener('pointermove', e => {
                if (sceneEl.classList.contains('is-flipped') || !card3d) return;
                const r = sceneEl.getBoundingClientRect();
                const nx = (e.clientX - r.left) / r.width - 0.5;
                const ny = (e.clientY - r.top) / r.height - 0.5;
                card3d.style.setProperty('--ry', (nx * 14).toFixed(2) + 'deg');
                card3d.style.setProperty('--rx', (-ny * 12).toFixed(2) + 'deg');
              });
              sceneEl.addEventListener('pointerleave', () => {
                if (!card3d) return;
                card3d.style.setProperty('--ry', '0deg');
                card3d.style.setProperty('--rx', '0deg');
              });
            });

            gridEl.querySelectorAll('[data-card-attach-slot]').forEach(inp => {
              inp.addEventListener('change', async ev => {
                const file = ev.target.files && ev.target.files[0];
                const slotIdx = Number(inp.dataset.cardAttachSlot || 0);
                inp.value = '';
                if (!file || !E) return;
                if (!cardsVerified) { if (statusEl) statusEl.textContent = '🔒 Verified only: join the Discord server to unlock Battle CAR\'ds.'; return; }
                try {
                  if (statusEl) statusEl.textContent = `Validating ${file.name} for Slot 0${slotIdx + 1}...`;
                  const text = await file.text();
                  const val = E.validateNfsBuildClient(text);
                  if (!val || !val.ok) throw new Error((val && val.error) || 'Invalid .nfsbuild.json file.');
                  const card = E.computeCarCardStats(val.blueprint, { owner: nick });
                  if (!card || !card.ok) throw new Error('Could not compute card stats.');
                  card.cardId = `CARD_${nickKey}_${slotIdx + 1}_${Date.now().toString(36)}`;
                  if (getApiUrl() && vaultState.sessionToken) {
                    try {
                      await apiPostAction({ action: 'forgeBattleCard', sessionToken: vaultState.sessionToken, slot: slotIdx, blueprint: val.blueprint });
                    } catch (_) {}
                  }
                  const cur = await loadUserSlots();
                  cur[slotIdx] = card;
                  try { localStorage.setItem(localKey, JSON.stringify(cur)); } catch (_) {}
                  if (statusEl) statusEl.textContent = `Generated ${card.carLabel} (${card.ovr} OVR / ${card.totalHp} HP) in Slot 0${slotIdx + 1}!`;
                  await renderSlots();
                } catch (err) {
                  if (statusEl) statusEl.textContent = String((err && err.message) || err);
                }
              });
            });
          };
          renderSlots();
          return;
        }

        if (activeProfTab === 'notifications') {
          const loggedIn = Boolean(user);
          tabBody.innerHTML = `
            <section class="hud-card" id="notifications">
              <div class="hud-card-header"><span class="hud-header-accent">09 //</span> 🔔 NOTIFICAÇÕES</div>
              <div class="hud-card-body">
                <div id="profileNotifGate"></div>
                <div id="profileNotifList"><p class="auth-modal-desc">Carregando notificações...</p></div>
              </div>
            </section>`;
          if (!loggedIn) {
            mountReadonlyLoginGate(document.getElementById('profileNotifGate'), 'Faça login para ver suas notificações.');
            document.getElementById('profileNotifList').innerHTML = '';
            return;
          }
          try {
            const res = await apiPostAction({ action: 'getNotifications', sessionToken: vaultState.sessionToken });
            const listEl = document.getElementById('profileNotifList');
            if (!res || !res.ok) throw new Error((res && res.error) || 'Falha ao carregar.');
            const items = res.notifications || [];
            const almost = await almostVerifiedState(user && user.nickname);
            const almostHtml = almost ? almostVerifiedCardHtml(almost.read) : '';
            listEl.innerHTML = almostHtml + (items.length ? items.map(n => `
              <article style="border:1px solid ${n.read ? 'rgba(255,255,255,.12)' : 'rgba(251,191,36,.55)'};border-radius:10px;padding:12px 14px;margin-bottom:10px;background:${n.read ? 'rgba(255,255,255,.02)' : 'rgba(251,191,36,.07)'};">
                <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <strong>${n.read ? '' : '🔔 '}${escapeHtml(n.title)}</strong>
                  <small style="opacity:.65;">${escapeHtml(String(n.createdAt || '').slice(0, 16).replace('T', ' '))}${n.target === 'all' ? ' · GLOBAL' : ' · PRA VOCÊ'}</small>
                </div>
                <p style="margin:6px 0 0;">${escapeHtml(n.body)}</p>
                ${n.link ? `<p style="margin:8px 0 0;"><a href="${escapeHtml(n.link)}" ${/^https:/.test(n.link) ? 'target="_blank" rel="noopener"' : ''}>ABRIR →</a></p>` : ''}
              </article>`).join('')
              : (almostHtml ? '' : '<p class="auth-modal-desc">Nenhuma notificação por aqui ainda. Quando rolar novidade, o sininho avisa. 🔔</p>'));
            if (almost && !almost.read) {
              try { localStorage.setItem('wotan_almost_verified_read_' + String(user.nickname || '').trim().toLowerCase(), '1'); } catch (_) {}
            }
            if (res.unread > 0 || (almost && !almost.read)) {
              await apiPostAction({ action: 'markNotificationsRead', sessionToken: vaultState.sessionToken }).catch(() => null);
              const badge = document.getElementById('profNotifBadge');
              if (badge) badge.style.display = 'none';
            }
          } catch (err) {
            const listEl = document.getElementById('profileNotifList');
            if (listEl) listEl.innerHTML = `<p class="auth-modal-desc">${escapeHtml(String((err && err.message) || err))}</p>`;
          }
          return;
        }

        if (activeProfTab === 'avatar') {
          const editable = canEditOwnAvatar(user);
          tabBody.innerHTML = `
            <section class="hud-card" id="avatar">
              <div class="hud-card-header"><span class="hud-header-accent">02 //</span> ${editable ? 'AVATAR &amp; GARAGE PARALLAX STUDIO' : 'AVATAR &amp; GARAGE PREVIEW (VIEW ONLY)'}</div>
              <div class="hud-card-body">
                <div id="profileAvatarGate"></div>
                <section id="profileBlueprintGarageBox" class="bv-gr-onboard-card" style="margin-bottom:16px;" aria-label="Main and Backup 3D Car Blueprints"></section>
                <div id="profileAvatarStudioRoot"></div>
                <section class="profile-car-showcase-settings" aria-label="Car profile photos">
                  <div class="profile-car-showcase-head"><h3>CAR SHOWCASE PHOTOS</h3><span>3 SQUARE SLOTS // JPG / PNG / WEBP</span></div>
                  <div id="profileCarShowcaseGrid" class="profile-car-showcase-grid"></div>
                  <div id="profileCarShowcaseStatus" class="comment-feedback" role="status" aria-live="polite"></div>
                </section>
              </div>
            </section>
          `;
          const gateEl = document.getElementById('profileAvatarGate');
          if (!editable) {
            mountReadonlyLoginGate(
              gateEl,
              user && user.needsNickname
                ? 'Defina seu nickname de piloto antes de editar o seu Avatar.'
                : 'Apenas o corredor autenticado pode editar seu próprio avatar. Faça login abaixo para desbloquear o editor.'
            );
          }
          const rootEl = document.getElementById('profileAvatarStudioRoot');
          if (rootEl && window.WotanParallaxStudio) {
            const uCfg = (user && user.avatarConfig) || window.WotanParallaxStudio.getDefaultAvatarConfig();
            window.WotanParallaxStudio.mountUserStudio(rootEl, {
              mode: editable ? 'customizer' : 'view',
              isEditable: () => canEditOwnAvatar(vaultState.user),
              avatarConfig: uCfg,
              onSaveUser: editable ? saveUserAvatarAction : null
            });
          }
          const showcaseGrid = document.getElementById('profileCarShowcaseGrid');
          const showcaseStatus = document.getElementById('profileCarShowcaseStatus');
          const showcaseKeys = Array.isArray(user && user.avatarConfig && user.avatarConfig.carShowcase) ? user.avatarConfig.carShowcase.slice(0, 3) : ['', '', ''];
          while (showcaseKeys.length < 3) showcaseKeys.push('');
          const renderShowcase = media => {
            if (!showcaseGrid) return;
            showcaseGrid.innerHTML = [0,1,2].map(index => {
              const key = showcaseKeys[index];
              const src = key && media && media[key] ? media[key] : '';
              return `<div class="profile-car-showcase-slot">${src ? `<img src="${escapeHtml(src)}" alt="Car showcase ${index + 1}">` : '<span class="profile-car-coming-soon">COMING<br>SOON</span>'}<span class="profile-car-slot-label">${index === 0 ? 'MAIN CAR' : 'CAR ' + (index + 1)}</span></div>`;
            }).join('');
          };
          const loadShowcase = async () => {
            try {
              const profile = await fetch(getApiUrl() + '?action=profileSocial&nickname=' + encodeURIComponent(user.nickname || '') + '&_=' + Date.now(), { cache:'no-store' }).then(response => response.json());
              showcaseKeys.splice(0, 3, ...(Array.isArray(profile.carShowcase) ? profile.carShowcase.slice(0, 3) : ['', '', '']));
              const targetLabel = document.getElementById('profileCarShowcaseGrid')?.previousElementSibling?.querySelector('span');
              if (targetLabel && profile.carShowcaseTargetCar) targetLabel.textContent = `ADMIN PHOTOS // ${profile.carShowcaseTargetCar}`;
            } catch (_) {}
            const keys = showcaseKeys.filter(Boolean);
            if (!keys.length || !getApiUrl()) { renderShowcase({}); return; }
            try {
              const response = await fetch(getApiUrl() + '?action=magazineMedia&keys=' + encodeURIComponent(keys.join(',')) + '&_=' + Date.now(), { cache:'no-store' });
              const data = await response.json();
              renderShowcase(data && data.media || {});
            } catch (_) { renderShowcase({}); }
          };
          if (showcaseStatus) showcaseStatus.textContent = 'Profile photos are managed by an admin.';
          loadShowcase();

          const bpBox = document.getElementById('profileBlueprintGarageBox');
          const mountBlueprintBox = async (fbSlot = '', fbType = '', fbText = '') => {
            if (!bpBox) return;
            const nick = String((user && user.nickname) || '').trim();
            const nickKey = nick.toLowerCase();
            let carsMap = {};
            try {
              const sr = await fetch(root + 'data/player_cars.json?v=20261225pc1', { cache: 'no-cache' });
              if (sr.ok) { const sj = await sr.json(); if (sj && sj.cars) Object.assign(carsMap, sj.cars); }
            } catch (_) {}
            if (getApiUrl()) {
              try {
                const lr = await fetch(getApiUrl() + '?action=playerCars&_=' + Date.now(), { cache: 'no-store' });
                if (lr.ok) {
                  const lj = await lr.json();
                  if (lj && lj.ok && lj.cars) {
                                      Object.keys(lj.cars).forEach(k => {
                    const nk = k.toLowerCase();
                    const prevRec = carsMap[nk] || {};
                    const nextRec = Object.assign({}, prevRec, lj.cars[k]);
                    ['main', 'backup'].forEach(slot => {
                      const prevSlot = prevRec[slot], nextSlot = nextRec[slot];
                      if (prevSlot && nextSlot && prevSlot.plate && !nextSlot.plate) {
                        nextRec[slot] = Object.assign({}, nextSlot, { plate: prevSlot.plate, plateState: plateStateOf(prevSlot) });
                      }
                    });
                    carsMap[nk] = nextRec;
                  });
                  }
                }
              } catch (_) {}
            }
            const rec = carsMap[nickKey] || {};
            const nowMs = Date.now();
            const slotHtml = (slotKey, title) => {
              const ent = rec[slotKey] || null;
              const isCustom = Boolean(ent && ent.carId);
              const nextMs = Number((ent && ent.nextChangeAtMs) || 0);
              const locked = isCustom && nextMs > nowMs;
              const lockDate = locked ? String(ent.nextChangeAt || new Date(nextMs).toISOString()).slice(0, 16).replace('T', ' ') + ' UTC' : '';
              const modelTxt = isCustom ? (ent.carLabel || ent.carId) : 'Wotan Hummer H2';
              const plateTxt = isCustom ? (ent.plate || ent.carId) : 'WOTAN';
              const plateState = isCustom ? plateStateOf(ent) : '';
              const href = isCustom ? (ent.presetSlug ? `${linkBase}garage/?v=20261231fitfix1&car=${encodeURIComponent(ent.presetSlug)}` : `${linkBase}garage/?v=20261231fitfix1&driver=${encodeURIComponent(nick)}&slot=${slotKey}`) : `${linkBase}garage/?v=20261231fitfix1&car=hummer`;
              const fb = fbSlot === slotKey && fbText ? `<div class="bv-gr-fb ${fbType === 'err' ? 'is-err' : 'is-ok'}">${escapeHtml(fbText)}</div>` : '';
              return `<article class="bv-gr-slot-card${isCustom ? ' is-custom' : ' is-default'}">
                <div class="bv-gr-slot-media"><img src="${escapeHtml(root)}assets/wotan_hummer.png" alt="${escapeHtml(modelTxt)}"><span class="bv-gr-slot-kicker">${title}</span><span class="bv-gr-slot-src${isCustom ? ' is-live' : ''}">${isCustom ? escapeHtml(String(ent.source || 'SITE').replace(/_/g, ' ')) : 'DEFAULT'}</span></div>
                <div class="bv-gr-slot-body">
                  <div class="bv-gr-slot-title"><strong>${escapeHtml(modelTxt)}</strong><span class="bv-gr-plate-wrap">${plateFlagHtml(plateState)}<span class="bv-gr-plate">${escapeHtml(plateTxt)}</span></span></div>
                  <a class="bv-tab-action-link bv-gr-view-btn" href="${escapeHtml(href)}">VIEW IN 3D GARAGE →</a>
                  ${editable && isCustom ? plateEditorHtml(slotKey, plateTxt, plateState) : ''}
                  ${editable ? `<div class="bv-gr-upload-row"><label class="bv-gr-upload-btn${locked ? ' is-locked' : ''}">${locked ? `LOCKED (${escapeHtml(lockDate)})` : 'UPLOAD .NFSBUILD.JSON'}<input type="file" accept=".json,.nfsbuild" data-prof-bp-slot="${slotKey}" ${locked ? 'disabled' : ''} hidden></label><small>Discord: <code>/${slotKey === 'backup' ? 'backup_car' : 'main_car'}</code> · 7-day lock</small></div>${fb}` : '<small class="bv-gr-slot-hint">Sign in to upload your .nfsbuild.json (7-day lock).</small>'}
                </div>
              </article>`;
            };
            bpBox.innerHTML = `<div class="bv-gr-onboard-head"><div><small>MAIN &amp; BACKUP 3D BLUEPRINTS (.NFSBUILD.JSON · MAX 64 KB)</small><h4>YOUR GARAGE — 7-DAY COOLDOWN PER SLOT</h4></div><a class="bv-tab-action-link" href="${linkBase}cemetery/">CEMETERY 3D →</a></div>
              <div class="bv-gr-slots-grid">${slotHtml('main', 'MAIN CAR')}${slotHtml('backup', 'BACKUP CAR')}</div>
              <div class="bv-gr-onboard-steps">
                <div><b>01</b><span>Join <a href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">Discord</a> &amp; run <code>/gametag</code>, <code>/nationality</code>, <code>/car</code>.</span></div>
                <div><b>02</b><span>Issue your <strong>Driver License</strong> (<code>VISA PASS</code> / <code>WR-XXXX</code>).</span></div>
                <div><b>03</b><span>Run <code>/reset_my_password</code> in <code>#reset_password</code> &amp; sign in on site.</span></div>
                <div><b>04</b><span>Upload cars here or via <code>/main_car</code> &amp; <code>/backup_car</code> and set Spotify.</span></div>
              </div>`;
            bindPlateEditors(bpBox, (slotKey, type, text) => mountBlueprintBox(slotKey, type, text), apiPostAction, () => vaultState.sessionToken);
            bpBox.querySelectorAll('[data-prof-bp-slot]').forEach(inp => {
              inp.addEventListener('change', async ev => {
                const file = ev.target.files && ev.target.files[0];
                const slotKey = inp.dataset.profBpSlot === 'backup' ? 'backup' : 'main';
                inp.value = '';
                if (!file) return;
                try {
                  const text = await file.text();
                  if (text.length > 65536 || /"(?:__proto__|constructor|prototype)"\s*:/i.test(text) || /[<>]/.test(text)) {
                    throw new Error('Rejected: invalid size or unsafe content.');
                  }
                  const bp = JSON.parse(text);
                  if (!bp || bp.format !== 'nfsu2-car-blueprint' || bp.v !== 1 || bp.game !== 'ug2') {
                    throw new Error('Only standardized NFSU2 .nfsbuild.json (v1) files are accepted.');
                  }
                  const res = await apiPostAction({ action: 'savePlayerCarBlueprint', sessionToken: vaultState.sessionToken, slot: slotKey, blueprint: bp });
                  if (!res || !res.ok) throw new Error((res && res.error) || 'Upload rejected.');
                  await mountBlueprintBox(slotKey, 'ok', `Saved ${res.entry?.carLabel || bp.carModel?.id}! ${res.alert || '7-day cooldown active.'}`);
                } catch (err) {
                  await mountBlueprintBox(slotKey, 'err', String((err && err.message) || err));
                }
              });
            });
          };
          mountBlueprintBox();
          return;
        }

        if (activeProfTab === 'tuning') {
          const editable = canEditOwnAvatar(user);
          tabBody.innerHTML = `<section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">03 //</span> NFS MOST WANTED SAVE TUNING</div><div class="hud-card-body"><div id="nfsmwTuningGate"></div><div id="nfsmwTuningRoot"></div></div></section>`;
          if (!editable) mountReadonlyLoginGate(document.getElementById('nfsmwTuningGate'), 'Sign in to inspect your own local NFS Most Wanted save file. The save is parsed in this browser and is never uploaded.');
          const tuningRoot = document.getElementById('nfsmwTuningRoot');
          if (editable && tuningRoot && window.WotanNfsmwTuning) window.WotanNfsmwTuning.mount(tuningRoot);
          return;
        }

        if (activeProfTab === 'doom') {
          const nick = String((user && (user.displayNick || (user.nickname && user.nickname.indexOf('@') === -1 ? user.nickname : '') || user.email)) || 'PILOT').trim();
          const key = nick.toLowerCase();
          tabBody.innerHTML = `<div class="bv-doom-vault" aria-label="DOOM Vault Loading"><div class="bv-doom-empty-crypt"><strong>AWAKENING DOOM CRYPT…</strong><small>Reading Infernal Wall &amp; Death Relics Garage.</small></div></div>`;
          try {
            const d = await fetch('../data/doom.json?_=' + Math.floor(Date.now() / 30000), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
            const players = (d && d.players) || {};
            const infernals = (d && d.infernals) || {};
            const harvests = (d && Array.isArray(d.harvests)) ? d.harvests : [];
            const activeInfo = players[key] || null;
            const infInfo = infernals[key] || null;
            const souls = [];
            const seen = new Set();
            const pushSoul = r => {
              if (!r || typeof r !== 'object') return;
              const t = String(r.targetDisplay || r.target || r.display || r.nick || '').trim();
              if (!t) return;
              const cy = Number(r.cycle != null ? r.cycle : 1);
              const uid = t.toLowerCase() + '|' + cy;
              if (seen.has(uid)) return;
              seen.add(uid);
              souls.push({ target: t, cycle: cy, winsFrozen: Number(r.winsFrozen != null ? r.winsFrozen : (r.wins != null ? r.wins : 0)), car: String(r.car || r.harvestedCar || '').trim(), collectedAt: String(r.collectedAt || '').trim() });
            };
            harvests.forEach(h => { if (h && String(h.collector || h.collectorDisplay || '').trim().toLowerCase() === key) pushSoul(h); });
            if (activeInfo && Array.isArray(activeInfo.souls)) activeInfo.souls.forEach(pushSoul);
            if (activeInfo && activeInfo.target) pushSoul(activeInfo);
            if (infInfo && Array.isArray(infInfo.souls)) infInfo.souls.forEach(pushSoul);
            const cars = [];
            const seenCar = new Set();
            const pushCar = (m, f, cy) => {
              const mm = String(m || '').trim();
              if (!mm) return;
              const ff = String(f || 'Unknown Soul').trim();
              const ck = mm.toLowerCase() + '|' + ff.toLowerCase() + '|' + (cy || 1);
              if (seenCar.has(ck)) return;
              seenCar.add(ck);
              cars.push({ model: mm, fromNick: ff, cycle: Number(cy || 1) });
            };
            if (activeInfo && Array.isArray(activeInfo.relicCars)) activeInfo.relicCars.forEach(c => pushCar(c && (c.model || c.car), c && (c.fromNick || c.from), c && c.cycle));
            if (infInfo && Array.isArray(infInfo.relicCars)) infInfo.relicCars.forEach(c => pushCar(c && (c.model || c.car), c && (c.fromNick || c.from), c && c.cycle));
            souls.forEach(s => { if (s.car) pushCar(s.car, s.target, s.cycle); });
            const isDoom = Boolean(activeInfo);
            const isInf = Boolean(infInfo);
            const pill = isDoom && isInf ? '<span class="bv-doom-tier-pill">DOOM + ETERNAL INFERNAL</span>' : (isDoom ? '<span class="bv-doom-tier-pill">TIER 5 // ACTIVE DOOM</span>' : (isInf ? '<span class="bv-doom-tier-pill is-infernal-pill">TIER 6 // INFERNAL</span>' : '<span class="bv-doom-tier-pill is-unclaimed">UNCURSED VESSEL</span>'));
            const carSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 14l2-5c.4-1 1.4-1.7 2.5-1.7h9c1.1 0 2.1.7 2.5 1.7l2 5v4h-2v-1.5H5V18H3v-4Z"/><circle cx="7" cy="14.5" r="1.4" fill="currentColor"/><circle cx="17" cy="14.5" r="1.4" fill="currentColor"/></svg>';
            const soulsHtml = souls.length
              ? `<div class="bv-doom-list">${souls.map(s => `<article class="bv-doom-soul-card"><div class="bv-doom-soul-main"><div class="bv-doom-soul-top"><span class="bv-doom-soul-name">${escapeHtml(s.target)}</span><span class="bv-doom-soul-tag">CYCLE #${s.cycle}</span></div><span class="bv-doom-soul-meta">${s.car ? 'Seized car: ' + escapeHtml(s.car) : 'Harvested onto Infernal Wall of DOOM'}</span></div><div class="bv-doom-soul-wins">${s.winsFrozen.toLocaleString()}<small>WINS ABSORBED</small></div></article>`).join('')}</div>`
              : `<div class="bv-doom-empty-crypt"><strong>INFERNAL WALL EMPTY</strong><small>No souls harvested by ${escapeHtml(nick)} yet. Every soul claimed under DOOM is displayed here forever.</small></div>`;
            const carsHtml = cars.length
              ? `<div class="bv-doom-list">${cars.map(c => `<article class="bv-doom-relic-car"><div class="bv-doom-car-cage">${carSvg}<span class="bv-doom-car-frost" aria-hidden="true"></span></div><div class="bv-doom-relic-info"><strong>${escapeHtml(c.model)}</strong><span>Frozen from ${escapeHtml(c.fromNick)} · Cycle #${c.cycle}</span></div><span class="bv-doom-relic-badge">FROZEN RELIC</span></article>`).join('')}</div>`
              : `<div class="bv-doom-empty-crypt"><strong>DEATH RELICS GARAGE SEALED</strong><small>No frozen cars possessed yet. Each captured soul freezes their active car inside this garage forever.</small></div>`;
            if (activeProfTab !== 'doom' || !document.body.contains(tabBody)) return;
            tabBody.innerHTML = `<section class="bv-doom-vault">
              <span class="bv-doom-vault-fog" aria-hidden="true"></span>
              <span class="bv-doom-vault-ash" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
              <span class="bv-doom-vault-claws" aria-hidden="true">
                <img class="dc-corner-tl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
                <img class="dc-corner-tr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
                <img class="dc-corner-bl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
                <img class="dc-corner-br" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
              </span>
              <div class="bv-doom-vault-hero">
                <div class="bv-doom-vault-stage">
                  <article class="bv-license-card is-doom"><div class="bv-lic-inner"><img class="bv-doom-portal-img" src="/assets/licenses/doom_portal_bg.webp?v=20261223doom3" alt="" aria-hidden="true"><div class="bv-lic-title">DOOM</div><div class="bv-lic-name">${escapeHtml(isDoom || isInf ? nick : '777 CURSE')}</div><div class="bv-lic-code">777</div></div><span class="bv-doom-hands-rig" aria-hidden="true"><img class="bv-doom-hands-img h-base" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-tl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-ml" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-bl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-tr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-mr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-br" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-top" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""><img class="bv-doom-hands-img h-bot" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt=""></span></article>
                </div>
                <div class="bv-doom-vault-copy">
                  <div class="bv-doom-vault-kicker"><small>DOOM CRYPT // ${escapeHtml(nick)}</small>${pill}</div>
                  <h3>THE HARVEST VAULT</h3>
                  <p>Collected souls are permanently displayed on the <strong>Infernal Wall of DOOM</strong>, and the active car driven by each captured soul is <strong>frozen forever</strong> inside your <strong>Death Relics Garage</strong>.</p>
                  <div class="bv-doom-vault-stats">
                    <div class="bv-doom-stat-box"><span>SOULS COLLECTED</span><strong>${souls.length}</strong></div>
                    <div class="bv-doom-stat-box"><span>DEATH RELIC CARS</span><strong>${cars.length}</strong></div>
                    <div class="bv-doom-stat-box"><span>CURSE IMMUNITY</span><strong>${isDoom || isInf ? 'ETERNAL' : 'MORTAL'}</strong></div>
                  </div>
                </div>
              </div>
              <div class="bv-doom-vault-grid">
                <section class="bv-doom-panel"><div class="bv-doom-panel-head"><h4>INFERNAL WALL // SOULS</h4><span>${souls.length} COLLECTED</span></div>${soulsHtml}</section>
                <section class="bv-doom-panel"><div class="bv-doom-panel-head"><h4>DEATH RELICS GARAGE</h4><span>${cars.length} FROZEN CARS</span></div>${carsHtml}</section>
              </div>
            </section>`;
          } catch (_) {}
          return;
        }


        if (activeProfTab === 'friends') {
          if (!canEditOwnAvatar(user)) { activeProfTab = 'info'; renderProfileTabView(); return; }
          const friendsCss = `<style>
            .friends-tab{border:1px solid rgba(54,215,245,.42);background:linear-gradient(180deg,rgba(6,14,20,.96),rgba(5,5,8,.98));color:#e2f4fb;padding:20px}
            .friends-tab h3{margin:4px 0 8px;font-size:clamp(1.5rem,4vw,2.6rem);letter-spacing:.08em;color:#fff}
            .friends-kicker{color:#36d7f5;font-weight:900;letter-spacing:.16em;font-size:.78rem}
            .friends-sub{color:#b8d4de;max-width:860px;line-height:1.55}
            .friends-status{border:1px solid rgba(251,191,36,.55);background:rgba(251,191,36,.09);color:#fde68a;padding:12px 14px;font-weight:800;margin:14px 0}
            .friends-status.is-error{border-color:rgba(255,42,31,.7);background:rgba(255,42,31,.1);color:#fecaca}
            .friends-status.is-ok{border-color:rgba(57,255,20,.65);background:rgba(57,255,20,.1);color:#bbf7a8}
            .friends-group{margin-top:20px}
            .friends-group h4{margin:0 0 10px;letter-spacing:.12em;color:#7dd3fc}
            .friends-list{display:grid;gap:8px}
            .friends-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.035);padding:11px 12px}
            .friends-name{font-weight:900;color:#fff;text-decoration:none;overflow-wrap:anywhere}
            .friends-name:hover{color:#36d7f5;text-decoration:underline}
            .friends-meta{display:block;color:#9fb8c4;font-size:.82rem;margin-top:2px}
            .friends-actions{display:flex;gap:8px;flex-wrap:wrap}
            .friends-btn{border:1px solid rgba(54,215,245,.65);background:rgba(54,215,245,.12);color:#bdf3ff;padding:9px 13px;font-weight:900;letter-spacing:.07em;cursor:pointer}
            .friends-btn:hover:not(:disabled){background:rgba(54,215,245,.24);color:#fff}
            .friends-btn:disabled{opacity:.5;cursor:wait}
            .friends-btn.is-accept{border-color:rgba(57,255,20,.65);background:rgba(57,255,20,.14);color:#d6ffc9}
            .friends-btn.is-quiet{border-color:rgba(255,255,255,.3);background:transparent;color:#cbd5e1}
            .friends-empty{border:1px dashed rgba(255,255,255,.25);padding:20px;text-align:center;color:#b8d4de}
          </style>`;
          const cleanFriendsError = (msg, fallback) => {
            const raw = String(msg || '').trim();
            if (!raw || /server error|exception|tempo limite|bloqueio|j\u00e1 existe|ja existe|already exists|lock|timeout|timed out|SERVER_BUSY|SERVER_ERROR/i.test(raw)) return fallback || 'Friends unavailable right now. Try again.';
            return raw;
          };
          const friendsPostWithRetry = async payload => {
            let last = null;
            for (let attempt = 0; attempt < 3; attempt++) {
              if (attempt) await new Promise(r => window.setTimeout(r, attempt === 1 ? 600 : 1500));
              try { last = await apiPostAction(payload); }
              catch (err) { last = { ok: false, error: (err && err.message) || '' }; }
              if (!last || last.ok || last.authRequired) return last;
              if (cleanFriendsError(last.error, '') === String(last.error || '').trim() && last.error) return last;
            }
            return last;
          };
          const friendsShell = inner => `<section class="friends-tab" aria-label="Friends">${friendsCss}<div class="friends-kicker">11 // FRIENDS</div><h3>YOUR FRIENDS</h3>${inner}</section>`;
          tabBody.innerHTML = friendsShell(`<div class="friends-status">LOADING FRIENDS…</div>`);
          let friendsState = null;
          try {
            friendsState = await friendsPostWithRetry({ action: 'getFriendsState', sessionToken: vaultState.sessionToken });
          } catch (_) { friendsState = null; }
          if (activeProfTab !== 'friends' || !document.body.contains(tabBody)) return;
          const renderFriends = (rawState, notice, noticeKind) => {
            /* Declared aliases: lists show canonical nick, duplicates
               collapse, actions target the canonical nick. */
            const aliasApi = window.WotanNickAlias;
            const canonList = list => {
              const seen = new Set(); const out = [];
              (Array.isArray(list) ? list : []).forEach(e => {
                if (!e || !e.nickname) return;
                const nick = aliasApi ? aliasApi.canonicalName(e.nickname) : e.nickname;
                const k = nick.trim().toLowerCase();
                if (seen.has(k)) return;
                seen.add(k); out.push(Object.assign({}, e, { nickname: nick }));
              });
              return out;
            };
            const state = Object.assign({}, rawState, {
              incoming: canonList(rawState && rawState.incoming),
              outgoing: canonList(rawState && rawState.outgoing),
              friends: canonList(rawState && rawState.friends)
            });
            const profileHref = nick => linkBase + 'bv/profiles/?player=' + encodeURIComponent(nick);
            const rowHtml = (entry, actionsHtml) => `
              <div class="friends-row">
                <div><a class="friends-name" href="${escapeHtml(profileHref(entry.nickname))}">${escapeHtml(entry.nickname)}</a>
                <span class="friends-meta">${entry.createdAt ? escapeHtml(String(entry.createdAt).slice(0, 10)) : ''}</span></div>
                <div class="friends-actions">${actionsHtml}</div>
              </div>`;
            const groupHtml = (title, list, actionsFor, emptyText) => `
              <div class="friends-group"><h4>${title} (${list.length})</h4>
              ${list.length ? `<div class="friends-list">${list.map(e => rowHtml(e, actionsFor(e))).join('')}</div>` : `<div class="friends-empty">${emptyText}</div>`}
              </div>`;
            const btn = (action, nick, label, cls) => `<button type="button" class="friends-btn ${cls || ''}" data-friend-vault-action="${action}" data-friend-nick="${escapeHtml(nick)}">${label}</button>`;
            tabBody.innerHTML = friendsShell(`
              <p class="friends-sub">Friend requests and your friends list. Open another racer's profile and press <strong>+ ADD FRIEND</strong> to send a request.</p>
              ${notice ? `<div class="friends-status ${noticeKind === 'error' ? 'is-error' : 'is-ok'}">${escapeHtml(notice)}</div>` : ''}
              ${groupHtml('REQUESTS FOR YOU', state.incoming || [], e => btn('accept', e.nickname, 'ACCEPT', 'is-accept') + btn('decline', e.nickname, 'DECLINE', 'is-quiet'), 'No friend requests waiting for you.')}
              ${groupHtml('REQUESTS YOU SENT', state.outgoing || [], e => btn('cancel', e.nickname, 'CANCEL REQUEST', 'is-quiet'), 'You have no pending sent requests.')}
              ${groupHtml('FRIENDS', state.friends || [], e => btn('remove', e.nickname, 'REMOVE', 'is-quiet'), 'No friends yet.')}
            `);
            const badge = document.getElementById('profFriendsBadge');
            if (badge) {
              const pending = Number(state.pendingIncoming) || 0;
              badge.textContent = pending > 0 ? String(pending) : '';
              badge.style.display = pending > 0 ? 'inline-block' : 'none';
            }
            tabBody.querySelectorAll('[data-friend-vault-action]').forEach(el => {
              el.addEventListener('click', async () => {
                const actionMap = { accept: 'acceptFriendRequest', decline: 'declineFriendRequest', cancel: 'cancelFriendRequest', remove: 'removeFriend' };
                const nick = el.dataset.friendNick || '';
                tabBody.querySelectorAll('[data-friend-vault-action]').forEach(b => { b.disabled = true; });
                let result = null;
                try {
                  result = await friendsPostWithRetry({ action: actionMap[el.dataset.friendVaultAction], sessionToken: vaultState.sessionToken, target: nick });
                } catch (_) { result = null; }
                if (activeProfTab !== 'friends' || !document.body.contains(tabBody)) return;
                if (result && result.ok) {
                  const doneText = el.dataset.friendVaultAction === 'accept' ? 'You and ' + nick + ' are now friends.'
                    : el.dataset.friendVaultAction === 'decline' ? 'Friend request from ' + nick + ' declined.'
                    : el.dataset.friendVaultAction === 'cancel' ? 'Friend request to ' + nick + ' cancelled.'
                    : nick + ' removed from your friends.';
                  renderFriends(result, doneText, 'ok');
                } else {
                  renderFriends(state, cleanFriendsError(result && result.error, 'Friends action failed. Try again.'), 'error');
                }
              });
            });
          };
          if (!friendsState || friendsState.ok === false) {
            const detail = cleanFriendsError(friendsState && friendsState.error, '');
            tabBody.innerHTML = friendsShell(`
              <div class="friends-status is-error">FRIENDS UNAVAILABLE — THE SERVER DID NOT RETURN YOUR FRIENDS.</div>
              <p class="friends-sub">${detail ? escapeHtml(detail) : 'Try again in a moment.'}</p>
              <button type="button" id="friendsRetryBtn" class="friends-btn">RETRY</button>`);
            const retry = document.getElementById('friendsRetryBtn');
            if (retry) retry.addEventListener('click', () => renderProfileTabView());
            return;
          }
          renderFriends(friendsState, '', '');
          return;
        }

        if (activeProfTab === 'soul-collector') {
          // No 2D data page (owner 02:22): this tab is only a doorway.
          // Logged in falls straight into the 3D fullscreen; behind it a
          // bare ENTER button, no cycle cards, no Top 100 table.
          if (!user || !vaultState.sessionToken) {
            tabBody.innerHTML = `<section class="soul-doorway" aria-label="Sacrifice Altar">
              <p>SIGN IN FIRST. EVERYONE MAY ENTER THE ALTAR AFTER SIGN IN. ONLY THE DOOM MAY SACRIFICE.</p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
                <button type="button" id="soulEmailBtn" class="auth-provider-btn google-drive-btn">REGISTER / SIGN IN WITH ANY EMAIL</button>
                <button type="button" id="soulGoogleBtn" class="auth-provider-btn">LOGIN WITH GOOGLE</button>
                <button type="button" id="soulGithubBtn" class="auth-provider-btn">LOGIN WITH GITHUB</button>
              </div></section>`;
            const emBtn = document.getElementById('soulEmailBtn');
            const gBtn = document.getElementById('soulGoogleBtn');
            const ghBtn = document.getElementById('soulGithubBtn');
            if (emBtn) emBtn.addEventListener('click', () => openAuthModal(null, 'Sign in to enter the Sacrifice Altar.'));
            if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with Google.'); startGoogleSignInFlow(); });
            if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with GitHub.'); startGitHubSignInFlow(); });
            return;
          }
          tabBody.innerHTML = `<section class="soul-doorway" aria-label="Sacrifice Altar">
            <button type="button" class="altar-header-enter" data-altar-enter>ENTER THE ALTAR OF SACRIFICE</button>
          </section>`;
          if (!soulOverlaySuppressed) enterAltarFlow(null);
          return;
        }

        if (!user) {
          tabBody.innerHTML = `
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">01 //</span> LOGIN PARA EDITAR PERFIL</div>
              <div class="hud-card-body">
                <div class="vault-identity-box">
                  <div class="vault-nick-heading">GUEST ACCESS // UNVERIFIED DRIVER</div>
                  <p class="auth-modal-desc">Somente corredores autenticados podem editar perfil, nickname, bandeira e customizar seu Avatar. Entre com Email, Google ou GitHub.</p>
                  <div class="auth-provider-stack">
                    <button type="button" id="profEmailBtn" class="auth-provider-btn google-drive-btn">REGISTER / SIGN IN WITH ANY EMAIL</button>
                    <button type="button" id="profGoogleBtn" class="auth-provider-btn">LOGIN WITH GOOGLE DRIVE</button>
                    <button type="button" id="profGithubBtn" class="auth-provider-btn">LOGIN WITH GITHUB</button>
                  </div>
                </div>
              </div>
            </section>
          `;
          const emBtn = document.getElementById('profEmailBtn');
          const gBtn = document.getElementById('profGoogleBtn');
          const ghBtn = document.getElementById('profGithubBtn');
          if (emBtn) emBtn.addEventListener('click', () => openAuthModal(null, 'Sign in or register to edit your Pilot Profile.'));
          if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with Google Drive.'); startGoogleSignInFlow(); });
          if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with GitHub.'); startGitHubSignInFlow(); });
          return;
        }

        const pts = Number(user.eloPoints || 0);
        const elo = getEloMeta(pts);
        const pct = elo.rank === '#GOAT' ? 100 : Math.min(100, Math.round((pts / Math.max(1, elo.next)) * 100));
        const avCfg = user.avatarConfig || (window.WotanParallaxStudio ? window.WotanParallaxStudio.getDefaultAvatarConfig() : {});
        const invList = Array.isArray(user.inventory) ? user.inventory : [];

        tabBody.innerHTML = `
          <div class="vault-profile-grid">
            <section class="hud-card">
              <div class="hud-card-header">${isOwnerAdmin(user) ? '<span class="hud-header-accent" id="profAdminTrigger" role="button" tabindex="0" aria-haspopup="menu" aria-expanded="false" title="Admin options" style="cursor:pointer;">01 //</span>' : '<span class="hud-header-accent">01 //</span>'} IDENTIDADE &amp; NICKNAME</div>
              <div class="hud-card-body">
                <div class="vault-nick-heading">
                  <span>${escapeHtml(getDisplayNick(user))}</span>
                  ${renderEloBadge(user.eloRank || elo.rank, pts)}
                  <span class="comment-provider-tag">${escapeHtml(user.provider || 'VAULT')}</span>
                </div>
                <div class="comment-time" style="margin:6px 0;">Conta: ${escapeHtml(user.email)}</div>
                <div class="elo-progress-wrap"><div class="elo-progress-fill" style="width:${pct}%"></div></div>
                <div class="comment-hint" style="margin:8px 0;">Elo: ${pts} pt (${elo.rank === '#GOAT' ? 'MAX TIER #GOAT' : ('Próximo nível: ' + elo.next + ' pt')}) • Itens no Vault: ${invList.length}</div>
                <form id="profNickForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                  <input id="profNickInput" class="pill-input" type="text" maxlength="30" value="${escapeHtml(user.nickname && user.nickname.indexOf('@') === -1 ? user.nickname : '')}" placeholder="Novo nickname (sem @)..." style="flex:1;min-width:180px;" required>
                  <button type="submit" id="profSaveNickBtn" class="submit-btn">ATUALIZAR NICKNAME &gt;&gt;&gt;</button>
                </form>
                <div id="profNickStatus" class="comment-feedback" style="margin-top:8px;"></div>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">AVATAR //</span> CONFIGURAÇÃO SALVA</div>
              <div class="hud-card-body">
                <div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;color:var(--silver);">
                  <div><strong>Sexo / Etnia / Cabelo:</strong> ${escapeHtml(avCfg.sex || 'male')} • ${escapeHtml(avCfg.ethnicity || 'caucasian')} • ${escapeHtml(avCfg.hair || 'short')}</div>
                  <div><strong>País na Blusa:</strong> ${escapeHtml(avCfg.countryName || 'Brazil')} (${avCfg.applyFlag !== false ? 'Bandeira Ativa' : 'Blusa Branca'})</div>
                  <div><strong>Carro 1:</strong> ${escapeHtml(avCfg.car1 || 'Nissan Skyline GT-R R34')} (${escapeHtml(avCfg.car1Tint || '#ffffff')})</div>
                  <div><strong>Carro 2:</strong> ${escapeHtml(avCfg.car2 || 'Honda Civic Si')} (${escapeHtml(avCfg.car2Tint || '#ffffff')})</div>
                </div>
                <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
                  <button type="button" id="profEditAvatarBtn" class="submit-btn">EDITAR AVATAR &amp; GARAGEM &gt;&gt;&gt;</button>
                  <a class="nav-pill" href="${linkBase}inventory/">ABRIR INVENTÁRIO</a>
                </div>
              </div>
            </section>
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">PROFILE //</span> REFLEXÃO PESSOAL</div>
              <div class="hud-card-body"><form id="profDetailsForm" class="admin-form-stack"><label class="admin-label" for="profReflection">REFLEXÃO PESSOAL</label><textarea id="profReflection" class="admin-textarea" maxlength="500" placeholder="Escreva uma reflexão pessoal...">${escapeHtml(avCfg.reflection || '')}</textarea><button type="submit" class="submit-btn">SALVAR REFLEXÃO &gt;&gt;&gt;</button><div id="profDetailsStatus" class="comment-feedback" role="status"></div></form></div>
            </section>
          </div>
        `;

        document.getElementById('profDetailsForm')?.addEventListener('submit', async event => {
          event.preventDefault();
          const status=document.getElementById('profDetailsStatus'); status.textContent='Salvando...';
          try { const res=await apiPostAction({action:'savePilotProfileDetails',sessionToken:vaultState.sessionToken,reflection:document.getElementById('profReflection').value});if(!res||!res.ok)throw new Error((res&&res.error)||'Não foi possível salvar.');if(res.user)saveStoredSession(vaultState.sessionToken,res.user);status.textContent='Perfil salvo.'; }
          catch(error){status.textContent=error.message||'Erro ao salvar perfil.';}
        });

        const nickForm = document.getElementById('profNickForm');
        const nickInput = document.getElementById('profNickInput');
        const nickStatus = document.getElementById('profNickStatus');
        const nickBtn = document.getElementById('profSaveNickBtn');
        if (nickForm) {
          nickForm.addEventListener('submit', async e => {
            e.preventDefault();
            const val = String(nickInput.value || '').trim();
            if (!val || val.indexOf('@') !== -1) {
              nickStatus.className = 'comment-feedback';
              nickStatus.textContent = 'Informe um nickname válido sem @.';
              return;
            }
            nickBtn.disabled = true;
            nickStatus.className = 'comment-feedback ok';
            nickStatus.textContent = 'Salvando nickname...';
            try {
              const res = await apiPostAction({
                action: 'setNickname',
                sessionToken: vaultState.sessionToken,
                nickname: val
              });
              if (!res || !res.ok) {
                nickStatus.className = 'comment-feedback';
                nickStatus.textContent = (res && res.error) || 'Erro ao atualizar nickname.';
                return;
              }
              if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
              nickStatus.className = 'comment-feedback ok';
              nickStatus.textContent = 'Nickname atualizado!';
            } catch (err) {
              nickStatus.className = 'comment-feedback';
              nickStatus.textContent = 'Erro de rede.';
            } finally {
              nickBtn.disabled = false;
            }
          });
        }
        const goAvBtn = document.getElementById('profEditAvatarBtn');
        if (goAvBtn) {
          goAvBtn.addEventListener('click', () => {
            activeProfTab = 'avatar';
            window.location.hash = '#avatar';
            renderProfileTabView();
          });
        }
        updateProfileAdminShortcut();
      }

      document.querySelectorAll('[data-prof-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeProfTab = btn.dataset.profTab;
          window.location.hash = ['spotify','avatar','tuning','doom','soul-collector','friends','photos','notifications','carcards','garage'].includes(activeProfTab) ? '#' + activeProfTab : '';
          renderProfileTabView();
        });
      });

      // Admin trigger (owner order 2027-01-02 04:56, supersedes the
      // 2026-12-30 banner dot): no parallax banner on the profile and no
      // red dot. The "01 //" of the identity section is the admin trigger:
      // hover + click, admin only. Non-admins get the plain "01 //": no
      // trigger id, no handler, no submenu, no admin markup in the DOM.
      function updateProfileAdminShortcut() {
        if (!isOwnerAdmin(vaultState.user)) {
          const staleMenu = document.getElementById('profAdminMenu');
          if (staleMenu) staleMenu.remove();
          const staleStyle = document.getElementById('profAdminTriggerStyle');
          if (staleStyle) staleStyle.remove();
          return;
        }
        const trigger = document.getElementById('profAdminTrigger');
        if (!trigger || trigger.dataset.profAdminBound === '1') return;
        trigger.dataset.profAdminBound = '1';
        if (!document.getElementById('profAdminTriggerStyle')) {
          const st = document.createElement('style');
          st.id = 'profAdminTriggerStyle';
          st.textContent = '#profAdminTrigger{cursor:pointer;transition:color .15s ease,text-shadow .15s ease;}'
            + '#profAdminTrigger:hover,#profAdminTrigger:focus-visible{color:#fff;text-shadow:0 0 12px rgba(225,6,0,.95),0 0 3px rgba(225,6,0,.9);text-decoration:underline;text-underline-offset:3px;}';
          (document.head || document.documentElement).appendChild(st);
        }
        const oldMenu = document.getElementById('profAdminMenu');
        if (oldMenu) oldMenu.remove();
        const itemStyle = 'display:block;width:100%;box-sizing:border-box;text-align:left;background:transparent;border:0;border-top:1px solid rgba(255,255,255,.08);padding:11px 14px;color:#f3f4f6;font:800 .78rem var(--font-display,inherit);letter-spacing:.05em;text-decoration:none;cursor:pointer;';
        const wrap = document.createElement('div');
        wrap.innerHTML = `
          <div id="profAdminMenu" role="menu" aria-label="Admin options"
            style="display:none;position:fixed;z-index:9999;width:min(300px,86vw);background:rgba(10,10,14,.97);border:1px solid rgba(225,6,0,.65);border-radius:10px;box-shadow:0 18px 44px rgba(0,0,0,.7);overflow:hidden;">
            <div style="padding:10px 14px 8px;color:#ff6b5e;font:900 .72rem var(--font-display,inherit);letter-spacing:.14em;">ADMIN OPTIONS</div>
            <button type="button" role="menuitem" id="profAdminPhotosBtn" style="${itemStyle}">06 // ADMIN PHOTOS</button>
            <button type="button" role="menuitem" id="profAdminSimLeaderBtn" style="${itemStyle}">SIMULATE AS LEADER</button>
            <button type="button" role="menuitem" id="profAdminSimEligibleBtn" style="${itemStyle}">SIMULATE ELIGIBLE (777)</button>
            <button type="button" role="menuitem" id="profAdminSimExitBtn" style="${itemStyle}">EXIT SIMULATION</button>
            <button type="button" role="menuitem" id="profAdminPanelBtn" style="${itemStyle}">ADMIN PANEL &gt;&gt;&gt;</button>
            <a role="menuitem" href="${linkBase}inventory/" style="${itemStyle}">VER LOJA FANTASMA &amp; INVENTÁRIO &gt;&gt;&gt;</a>
            <a role="menuitem" href="${linkBase}khan/" style="${itemStyle}">KHAN &gt;&gt;&gt;</a>
          </div>`;
        const menu = wrap.firstElementChild;
        document.body.appendChild(menu);
        const closeMenu = () => { menu.style.display = 'none'; trigger.setAttribute('aria-expanded', 'false'); };
        const toggleMenu = event => {
          if (event) event.stopPropagation();
          if (menu.style.display !== 'none') { closeMenu(); return; }
          const rect = trigger.getBoundingClientRect();
          menu.style.top = (rect.bottom + 8) + 'px';
          menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 308)) + 'px';
          menu.style.display = 'block';
          trigger.setAttribute('aria-expanded', 'true');
        };
        trigger.addEventListener('click', toggleMenu);
        trigger.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleMenu(event); }
        });
        menu.addEventListener('click', event => event.stopPropagation());
        document.addEventListener('click', () => { if (document.body.contains(menu)) closeMenu(); });
        document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.contains(menu)) closeMenu(); });
        window.addEventListener('resize', () => { if (document.body.contains(menu)) closeMenu(); });
        document.getElementById('profAdminPanelBtn').addEventListener('click', () => {
          // profpopfix1 (2027-01-02): ADMIN PANEL must OPEN the owner panel
          // and stay open. It was a plain link to the old admin route; the
          // profile-popup link interceptor closed the popup and navigated
          // the host page there, and that route only redirects home/Live.
          // The panel boot (server-verified, owner only) already lives on
          // the host page and/or this frame; call it, never navigate.
          /* adminpanel2: keep the menu OPEN while opening, so OPENING /
             FAILED stays visible instead of hiding behind a closed menu.
             The menu closes only when the panel actually opens. */
          const openPanel = () => {
            try {
              const host = (window.parent && window.parent !== window) ? window.parent : null;
              const panel = (host && host.__wotanOwnerPanel) || window.__wotanOwnerPanel;
              if (panel && typeof panel.open === 'function') {
                panel.open();
                /* adminpanel1: the panel overlay shares the profile popup
                   z-index; if it was created first it opens UNDER the
                   profile popup and the click looks dead. Bring it to
                   the front and only report success if it is visible. */
                try {
                  const doc = (host && host.document) || document;
                  const ov = doc.querySelector('#wotanOwnerPanelOverlay')
                    || doc.querySelector('.wotan-profpop-overlay:not(#wotanProfPopOverlay)');
                  if (ov) {
                    ov.style.zIndex = '2147483001';
                    doc.body.appendChild(ov);
                    ov.hidden = false;
                  }
                } catch (_) {}
                return true;
              }
            } catch (_) {}
            return false;
          };
          // adminroute1: the panel boot only exists after the server
          // confirms the admin session (ownerSync in site-nav). The old
          // code only polled for it: if that first sync ran before the
          // session was restored, or failed once, nothing ever retried
          // and this click silently did nothing. Re-trigger the sync
          // (host + this frame) on every poll; the server still decides,
          // a partial/fake payload never opens anything. Still no nav.
          const kickSync = () => {
            try {
              const host = (window.parent && window.parent !== window) ? window.parent : null;
              if (host && typeof host.WotanSiteNavSyncAdmin === 'function') host.WotanSiteNavSyncAdmin();
            } catch (_) {}
            try {
              if (typeof window.WotanSiteNavSyncAdmin === 'function') window.WotanSiteNavSyncAdmin();
            } catch (_) {}
          };
          const panelBtn = document.getElementById('profAdminPanelBtn');
          if (panelBtn) panelBtn.textContent = 'OPENING ADMIN PANEL\u2026';
          kickSync();
          if (openPanel()) {
            if (panelBtn) panelBtn.textContent = 'ADMIN PANEL >>>';
            closeMenu();
          } else {
            /* adminpanel1: poll for the boot, re-kick sync every 2s (the
               old 250ms kick burned the worker rate limit and blocked
               the panel fetch itself). Failure is visible, never silent. */
            let tries = 0;
            const iv = setInterval(() => {
              tries++;
              if (tries % 4 === 0) kickSync();
              if (openPanel()) {
                clearInterval(iv);
                if (panelBtn) panelBtn.textContent = 'ADMIN PANEL >>>';
                closeMenu();
              } else if (tries >= 64) {
                clearInterval(iv);
                if (panelBtn) panelBtn.textContent = 'ADMIN PANEL FAILED \u2014 CLICK TO RETRY';
                menu.style.display = 'block';
                trigger.setAttribute('aria-expanded', 'true');
              }
            }, 500);
          }
        });
        document.getElementById('profAdminPhotosBtn').addEventListener('click', () => {
          closeMenu();
          activeProfTab = 'photos';
          window.location.hash = '#photos';
          renderProfileTabView();
        });
        document.getElementById('profAdminSimLeaderBtn').addEventListener('click', () => { closeMenu(); setSoulSimulation('leader'); });
        document.getElementById('profAdminSimEligibleBtn').addEventListener('click', () => { closeMenu(); setSoulSimulation('eligible'); });
        document.getElementById('profAdminSimExitBtn').addEventListener('click', () => { closeMenu(); setSoulSimulation('exit'); });
      }

      onAuthChange(user => {
        if (!isOwnerAdmin(user) && soulSimMode) { soulSimMode = ''; soulAltarEntered = false; updateSoulSimBanner(); }
        const em = (user && user.email) || '';
        const sig = JSON.stringify((user && user.avatarConfig) || null);
        const canEdit = canEditOwnAvatar(user);
        if (user && user.avatarConfig && window.WotanParallaxStudio) {
          window.WotanParallaxStudio.setUserAvatarConfig(user.avatarConfig);
        }
        updateProfileAdminShortcut();
        if (activeProfTab === 'info' || em !== lastProfEmail || sig !== lastProfSig || canEdit !== lastProfAuth) {
          lastProfEmail = em;
          lastProfSig = sig;
          lastProfAuth = canEdit;
          renderProfileTabView();
        }
      });

      renderHeaderAuthSlot();
      updateProfileAdminShortcut();
      renderProfileTabView();
    }

    function renderInventoryPage(appEl) {
      const root = getRootPrefix();
      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('inventory', root)}
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Vault">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>PILOT VAULT // PROFILE &amp; GARAGE</span></div>
                <h1 class="hero-title">PILOT <span class="accent">GARAGE</span></h1>
                <div class="hero-kicker">WOTAN RACE • CLANDESTINE STREET SERIES 2027</div>
                <p class="hero-sub">Customize your Pilot Avatar, country flag shirt, and 2D garage cars.</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>

          <main class="inventory-layout">
            <section class="hud-card" id="avatar-studio" aria-label="Pilot Avatar and Garage Studio">
              <div class="hud-card-header"><span class="hud-header-accent">00 //</span> PILOT AVATAR &amp; GARAGE PARALLAX STUDIO</div>
              <div class="hud-card-body">
                <div id="invAvatarReadonlyGate"></div>
                <div id="inventoryAvatarStudioRoot"></div>
              </div>
            </section>

            <section class="hud-card" aria-label="Pilot Vault Profile">
              <div class="hud-card-header"><span class="hud-header-accent">01 //</span> PILOT ACCOUNT &amp; ELO</div>
              <div id="vaultProfileBody" class="hud-card-body"></div>
            </section>
          </main>

          ${renderFooter(root)}
        </div>
      `;

      const vaultBody = document.getElementById('vaultProfileBody');

      function renderVaultView() {
        const user = vaultState.user;

        if (!user) {
          vaultBody.innerHTML = `
            <div class="vault-profile-grid">
              <div class="vault-identity-box">
                <div class="vault-nick-heading">GUEST ACCESS</div>
                <p class="auth-modal-desc">Sign in with your email, Google, or GitHub account to customize your Pilot Avatar and garage.</p>
                <div class="auth-provider-stack">
                  <button type="button" id="invEmailBtn" class="auth-provider-btn google-drive-btn">REGISTER / SIGN IN WITH ANY EMAIL</button>
                  <button type="button" id="invGoogleBtn" class="auth-provider-btn">LOGIN WITH GOOGLE DRIVE</button>
                  <button type="button" id="invGithubBtn" class="auth-provider-btn">LOGIN WITH GITHUB</button>
                </div>
              </div>
              <div class="vault-identity-box">
                <div class="reg-google-title">ELO RANK PROGRESSION SYSTEM</div>
                <p class="auth-modal-desc">Every received reaction adds Pilot Elo points across all boards and tournaments:</p>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
                  ${renderEloBadge('ROOKIE', 0)}
                  ${renderEloBadge('STREET', 1)}
                  ${renderEloBadge('OUTLAW', 3)}
                  ${renderEloBadge('BLACKLIST', 6)}
                  ${renderEloBadge('#GOAT', 10)}
                </div>
              </div>
            </div>
          `;
          const emBtn = document.getElementById('invEmailBtn');
          const gBtn = document.getElementById('invGoogleBtn');
          const ghBtn = document.getElementById('invGithubBtn');
          if (emBtn) emBtn.addEventListener('click', () => openAuthModal(null, 'Register or sign in with any email directly into the Pilot Vault Sheet database.'));
          if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with Google Drive to inspect your Pilot Vault.'); startGoogleSignInFlow(); });
          if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with GitHub to inspect your Pilot Vault.'); startGitHubSignInFlow(); });
        } else {
          const pts = Number(user.eloPoints || 0);
          const elo = getEloMeta(pts);
          const pct = elo.rank === '#GOAT' ? 100 : Math.min(100, Math.round((pts / Math.max(1, elo.next)) * 100));

          vaultBody.innerHTML = `
            <div class="vault-profile-grid">
              <div class="vault-identity-box">
                <div class="vault-nick-heading">
                  <span>${escapeHtml(getDisplayNick(user))}</span>
                  ${renderEloBadge(user.eloRank || elo.rank, pts)}
                  <span class="comment-provider-tag">${escapeHtml(user.provider || 'VAULT')}</span>
                </div>
                <div class="comment-time">Verified Account: ${escapeHtml(user.email)}</div>
                <div class="elo-progress-wrap"><div class="elo-progress-fill" style="width:${pct}%"></div></div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span class="comment-hint">Elo Progress: ${pts} pt (${elo.rank === '#GOAT' ? 'MAX TIER #GOAT' : ('Next threshold: ' + elo.next + ' pt')})</span>
                  <button type="button" id="editNickBtn" class="nav-pill">EDIT NICKNAME</button>
                </div>
              </div>
            </div>
          `;
          const editNickBtn = document.getElementById('editNickBtn');
          if (editNickBtn) editNickBtn.addEventListener('click', () => openNicknameModal());
        }
      }

      onAuthChange(renderVaultView);
      renderHeaderAuthSlot();
      renderVaultView();

      const avStudioRoot = document.getElementById('inventoryAvatarStudioRoot');
      const avGateEl = document.getElementById('invAvatarReadonlyGate');
      if (avStudioRoot && window.WotanParallaxStudio) {
        let lastInvEmail = (vaultState.user && vaultState.user.email) || '';
        let lastInvSig = JSON.stringify((vaultState.user && vaultState.user.avatarConfig) || null);
        let lastInvAuth = canEditOwnAvatar(vaultState.user);
        const mountInvStudio = () => {
          const editable = canEditOwnAvatar(vaultState.user);
          if (avGateEl) {
            if (!editable) {
              mountReadonlyLoginGate(
                avGateEl,
                'Exibição externa em modo leitura. Somente o corredor autenticado pode editar e salvar seu Avatar e Garagem.'
              );
            } else {
              avGateEl.innerHTML = '';
            }
          }
          const uCfg = (vaultState.user && vaultState.user.avatarConfig) || window.WotanParallaxStudio.getDefaultAvatarConfig();
          window.WotanParallaxStudio.mountUserStudio(avStudioRoot, {
            mode: editable ? 'customizer' : 'view',
            isEditable: () => canEditOwnAvatar(vaultState.user),
            avatarConfig: uCfg,
            onSaveUser: editable ? async (avatarCfg, statusEl) => {
              const doSave = async () => {
                try {
                  const res = await apiPostAction({
                    action: 'saveUserAvatar',
                    sessionToken: vaultState.sessionToken,
                    avatarConfig: avatarCfg
                  });
                  if (res && res.authRequired) {
                    openAuthModal(doSave, 'Faça login para salvar seu Avatar e Garagem no Pilot Vault.');
                    return false;
                  }
                  if (!res || !res.ok) {
                    if (statusEl) statusEl.textContent = (res && res.error) || 'Erro ao salvar avatar no banco.';
                    return false;
                  }
                  if (res.user) {
                    if (res.user.avatarConfig) window.WotanParallaxStudio.setUserAvatarConfig(res.user.avatarConfig);
                    saveStoredSession(vaultState.sessionToken, res.user);
                  }
                  return true;
                } catch (err) {
                  if (statusEl) statusEl.textContent = 'Erro de rede ao salvar avatar.';
                  return false;
                }
              };
              if (!requireAuthenticatedUser(doSave, 'Faça login ou registre-se para salvar seu Avatar e Garagem no banco de dados.')) {
                return false;
              }
              return doSave();
            } : null
          });
        };
        mountInvStudio();
        onAuthChange(user => {
          const em = (user && user.email) || '';
          const sig = JSON.stringify((user && user.avatarConfig) || null);
          const canEdit = canEditOwnAvatar(user);
          if (user && user.avatarConfig) {
            window.WotanParallaxStudio.setUserAvatarConfig(user.avatarConfig);
          }
          if (em !== lastInvEmail || sig !== lastInvSig || canEdit !== lastInvAuth) {
            lastInvEmail = em;
            lastInvSig = sig;
            lastInvAuth = canEdit;
            mountInvStudio();
          }
        });
      }
    }

    function renderRegAuthSlide(containerEl, opts = {}) {
      if (!containerEl) return;
      const entry = opts.pendingEntry || {};
      let busy = false;
      const googleIconSvg = '<svg class="oauth-btn-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12z"/><path fill="#4285F4" d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.3-2.56c-.91.61-2.08.98-3.32.98-2.55 0-4.72-1.72-5.49-4.04l-3.41 2.63C4.74 19.81 8.11 22 12 22z"/><path fill="#FBBC05" d="M6.51 13.96A5.99 5.99 0 0 1 6.2 12c0-.68.12-1.34.31-1.96L3.1 7.41A9.96 9.96 0 0 0 2 12c0 1.61.39 3.14 1.1 4.59l3.41-2.63z"/><path fill="#34A853" d="M12 6c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.99 14.69 2 12 2 8.11 2 4.74 4.19 3.1 7.41l3.41 2.63C7.28 7.72 9.45 6 12 6z"/></svg>';
      const githubIconSvg = '<svg class="oauth-btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"/></svg>';

      containerEl.innerHTML = `
        <div class="reg-s2-shell">
          <div class="reg-s2-top">
            <div class="reg-s2-top-heading">
              <span class="reg-s2-badge">STEP 2</span>
              <button type="button" id="regBackSlide1Btn" class="reg-back-btn">&larr; BACK</button>
            </div>
            <div class="reg-s2-meta-grid">
              <span class="reg-s2-meta-item"><strong>NICKNAME</strong>${escapeHtml(entry.nickname || '')}</span>
              <span class="reg-s2-meta-item"><strong>CAR</strong>${escapeHtml(entry.primaryCar || '')}</span>
              <span class="reg-s2-meta-item"><strong>NATIONALITY</strong>${escapeHtml(entry.nationality || '')}</span>
              <span class="reg-s2-meta-item"><strong>UTC</strong>${escapeHtml(entry.bestUtc || '')}</span>
            </div>
          </div>

          <div class="reg-s2-intro">
            <div class="reg-s2-title">FINISH REGISTRATION</div>
            <p class="reg-s2-desc">Choose how to save your account:</p>
          </div>

          <div class="reg-s2-email-box">
            <div class="reg-s2-method-head">
              <span class="reg-s2-method-label">EMAIL &amp; PASSWORD</span>
            </div>
            <form id="regS2EmailForm" class="reg-s2-email-form" novalidate>
              <input id="regS2EmailInput" class="pill-input" type="email" maxlength="100" placeholder="you@example.com" required>
              <input id="regS2PassInput" class="pill-input" type="password" minlength="6" maxlength="80" placeholder="Password (min 6 characters)" required>
              <input id="regS2PassConfirmInput" class="pill-input" type="password" minlength="6" maxlength="80" placeholder="Confirm password" required>
              <button type="submit" id="regS2EmailBtn" class="submit-btn reg-submit-inside">FINISH &gt;&gt;&gt;</button>
            </form>
          </div>

          <div class="reg-s2-divider"><span>OR CONTINUE WITH</span></div>

          <div class="reg-s2-oauth-grid">
            <button type="button" id="regS2GoogleBtn" class="auth-provider-btn google-drive-btn">${googleIconSvg}<span>GOOGLE</span></button>
            <button type="button" id="regS2GithubBtn" class="auth-provider-btn">${githubIconSvg}<span>GITHUB</span></button>
          </div>

          <div id="regSlide2Status" class="reg-inline-status" role="status" aria-live="polite"></div>

        </div>
      `;

      const statusEl = document.getElementById('regSlide2Status');
      const backBtn = document.getElementById('regBackSlide1Btn');
      const emailForm = document.getElementById('regS2EmailForm');
      const emailInput = document.getElementById('regS2EmailInput');
      const passInput = document.getElementById('regS2PassInput');
      const passConfirmInput = document.getElementById('regS2PassConfirmInput');
      const emailBtn = document.getElementById('regS2EmailBtn');
      const googleBtn = document.getElementById('regS2GoogleBtn');
      const githubBtn = document.getElementById('regS2GithubBtn');
      const feedbackFrame = containerEl.closest('#regWizardCard') || containerEl;
      let submitOverlay = feedbackFrame.querySelector('.reg-s2-submit-overlay');
      if (!submitOverlay) {
        submitOverlay = document.createElement('div');
        submitOverlay.className = 'reg-s2-submit-overlay';
        submitOverlay.dataset.state = 'idle';
        submitOverlay.setAttribute('aria-hidden', 'true');
        submitOverlay.innerHTML = '<div class="reg-s2-submit-feedback" role="status" aria-live="polite"><span class="reg-s2-submit-spinner" aria-hidden="true"></span><span class="reg-s2-submit-check" aria-hidden="true">✓</span><span class="reg-s2-submit-message">Saving your account and registration...</span></div>';
        feedbackFrame.appendChild(submitOverlay);
      }
      const submitMessage = submitOverlay.querySelector('.reg-s2-submit-message');

      function setSubmissionFeedback(state, message) {
        if (!submitOverlay) return;
        submitOverlay.dataset.state = state || 'idle';
        submitOverlay.classList.toggle('is-visible', state === 'loading' || state === 'success');
        submitOverlay.setAttribute('aria-hidden', state === 'loading' || state === 'success' ? 'false' : 'true');
        if (submitMessage && message) submitMessage.textContent = message;
      }

      function setStatus(type, msg) {
        if (!statusEl) return;
        statusEl.className = 'reg-inline-status' + (msg ? (' show ' + (type || 'info')) : '');
        statusEl.textContent = msg || '';
      }

      function setBusy(state, labelOverride) {
        busy = Boolean(state);
        [backBtn, emailBtn, googleBtn, githubBtn].forEach(b => {
          if (b) b.disabled = busy;
        });
        if (busy) {
          setSubmissionFeedback('loading', 'Saving your account and registration...');
        } else if (submitOverlay && submitOverlay.dataset.state === 'loading') {
          setSubmissionFeedback('idle', '');
        }
        if (emailBtn && !busy) {
          emailBtn.textContent = 'FINISH >>>';
        } else if (emailBtn && labelOverride) {
          emailBtn.textContent = labelOverride;
        }
      }

      backBtn.addEventListener('click', () => {
        if (busy) return;
        if (typeof opts.onBack === 'function') opts.onBack();
      });

      emailForm.addEventListener('submit', async ev => {
        ev.preventDefault();
        if (busy) return;
        const email = String(emailInput.value || '').trim().toLowerCase();
        const nick = String(entry.nickname || '').trim();
        const password = String(passInput.value || '');
        const passwordConfirm = String(passConfirmInput.value || '');

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setStatus('error', 'Please enter a valid email address.');
          return;
        }
        if (password.length < 6) {
          setStatus('error', 'Password must be at least 6 characters.');
          return;
        }
        if (password !== passwordConfirm) {
          setStatus('error', 'Passwords do not match.');
          return;
        }
        if (nick.length < 2 || nick.indexOf('@') !== -1 || nick.toLowerCase() === email) {
          setStatus('error', 'Return to Step 1 and enter a valid nickname.');
          return;
        }

        setBusy(true, 'SAVING...');
        setStatus('info', 'Saving your account and registration...');
        try {
          const authRes = await apiPostAction({
            action: 'emailRegister',
            email: email,
            nickname: nick,
            password: password
          }, { timeoutMs: 30000 });
          if (!authRes || !authRes.ok || !authRes.sessionToken || !authRes.user) {
            setStatus('error', (authRes && authRes.error) || 'Could not save account.');
            setBusy(false);
            return;
          }
          saveStoredSession(authRes.sessionToken, authRes.user);
          if (typeof opts.onFinalize === 'function') {
            const done = await opts.onFinalize({ linkAccount: true, sessionToken: authRes.sessionToken, setStatus });
            setBusy(false);
            if (!done) return;
          } else {
            setBusy(false);
          }
        } catch (err) {
          setStatus('error', err && err.message ? err.message : 'Network error. Please try again.');
          setBusy(false);
        }
      });

      googleBtn.addEventListener('click', () => {
        if (busy) return;
        setStatus('info', 'Opening Google sign-in...');
        if (typeof opts.onOAuth === 'function') opts.onOAuth('google', setStatus);
      });

      githubBtn.addEventListener('click', () => {
        if (busy) return;
        setStatus('info', 'Opening GitHub sign-in...');
        if (typeof opts.onOAuth === 'function') opts.onOAuth('github', setStatus);
      });


    }

    function renderBvtvPage(appEl) {
      const root = getRootPrefix();
      const ch = encodeURIComponent(cfg.TWITCH_CHANNEL || 'wotan_race');
      const host = window.location.hostname || '';
      const parentHosts = Array.from(new Set([host, 'www.wotanrace.org', 'wotanrace.github.io', '127.0.0.1', 'localhost'].filter(Boolean)));
      const parentQuery = parentHosts.map(p => 'parent=' + encodeURIComponent(p)).join('&');
      const playerSrc = `https://player.twitch.tv/?channel=${ch}&${parentQuery}&muted=false`;
      const chatSrc = `https://www.twitch.tv/embed/${ch}/chat?darkpopout&${parentQuery}`;

      appEl.innerHTML = `
        <div class="page-shell compact-viewport">
          ${renderNav('bvtv', root)}
          <header class="hero-card portal-page-hero">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_bayview.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="BVTV Live">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span># BVTV // LIVE</span></div>
                <p class="hero-sub hero-sub-justified portal-page-tagline" aria-label="WHISKEY OSCAR TANGO ALFA NOVEMBER"><span>WHISKEY</span> <span>OSCAR</span> <span class="hero-sub-tango">TANGO</span> <span>ALFA</span> <span>NOVEMBER</span></p>
              </div>
            </div>
          </header>
          <div class="checkered-strip" aria-hidden="true"></div>
          <div class="upcoming-events-heading"><span>CLANDESTINE</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>BROADCAST SIGNAL</span></div>
          <section class="hud-card portal-page-content">
            <div class="hud-card-header bvtv-feed-header">
              <span>BVTV BROADCAST FEED <span class="hud-header-accent">//</span> TWITCH.TV/WOTAN_RACE</span>
            </div>
            <div class="hud-card-body">
<div id="bvtvGrid" class="bvtv-grid">
                <div class="bvtv-player-column">
                  <div class="bvtv-player-frame">
                    <iframe src="${playerSrc}" allowfullscreen scrolling="no" title="Broadcast Signal Twitch Player"></iframe>
                  </div>
                  <div class="bvtv-feed-actions">
                    <button id="toggleChatBtn" type="button" class="social-btn-secondary">TOGGLE CHAT</button>
                    <a class="submit-btn" href="https://www.twitch.tv/${escapeHtml(cfg.TWITCH_CHANNEL)}" target="_blank" rel="noopener noreferrer">OPEN TWITCH &gt;&gt;&gt;</a>
                  </div>
                </div>
                <div id="bvtvChatWrap" class="bvtv-chat-frame">
                  <iframe src="${chatSrc}" scrolling="no" title="Broadcast Signal Twitch Chat"></iframe>
                </div>
              </div>
            </div>
          </section>
          ${renderFooter(root)}
        </div>
      `;
      renderHeaderAuthSlot();
      const toggleBtn = document.getElementById('toggleChatBtn');
      const grid = document.getElementById('bvtvGrid');
      const chatWrap = document.getElementById('bvtvChatWrap');
      if (toggleBtn && grid && chatWrap) {
        toggleBtn.addEventListener('click', () => {
          const hidden = chatWrap.style.display === 'none';
          chatWrap.style.display = hidden ? '' : 'none';
          grid.classList.toggle('chat-hidden', !hidden);
        });
      }
    }

    function render404Page(appEl) {
      const root = getRootPrefix();
      const homeHref = typeof getHomeHref === 'function' ? getHomeHref(root) : (window.location.protocol.startsWith('http') ? '/' : root + 'index.html');
      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('', root)}
          <section class="hud-card error-404-card" aria-label="Error 404">
            <div class="hud-card-header"><span class="hud-header-accent">404 //</span> CHIMERA GLITCH — ROUTE NOT FOUND</div>
            <div class="hud-card-body error-404-grid">
              <div class="error-404-art-wrap">
                <img src="${root}assets/art_404.jpg" alt="404 Glitched Car Motorcycle Bicycle Metamorphosis">
                <div class="error-404-scanbadge">ERR_404 // SPEC MISMATCH</div>
              </div>
              <div class="error-404-copy">
                <div class="error-404-code">404 <span class="accent">// GLITCH</span></div>
                <h1 class="error-404-heading">CAR FRONT. MOTO CORE. BICYCLE REAR.</h1>
                <p class="error-404-desc">Looks like our underground garage compiled a Silvia S15 nose onto a sportbike engine and a fixie pedal rear wheel. Whatever URL you requested rolled off the highway.</p>
                <div class="error-404-meta">DETECTED CHASSIS: SILVIA + SUPERBIKE + PEDAL // CODE 404</div>
                <div class="error-404-actions">
                  <a class="portal-card-btn" href="${homeHref}">BACK TO PORTAL &gt;&gt;&gt;</a>
                  <a class="social-btn-secondary" href="${root}register/race/bayview/">BAYVIEW REGISTER</a>
                  <a class="social-btn-secondary" href="${root}register/race/rockport/">ROCKPORT REGISTER</a>
                  <a class="social-btn-secondary" href="${root}register/race/khandestine/">KHANDESTINE LEAGUE</a>
                  <a class="social-btn-secondary" href="${root}live/">BVTV / LIVE</a>
                </div>
              </div>
            </div>
          </section>
          ${renderFooter(root)}
        </div>
      `;
    }

    function renderGoatCupPage(appEl) {
      const root = getRootPrefix();
      const bayview = cfg.EVENTS && cfg.EVENTS.bayview;
      const rockport = cfg.EVENTS && cfg.EVENTS.mw;
      const cups = [
        { key: 'bayview', event: bayview, label: 'GOAT CUP // BAYVIEW' },
        { key: 'rockport', event: rockport, label: 'GOAT CUP // ROCKPORT' }
      ];

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('goat-cup', root)}
          <header class="hero-card goat-cup-hero-card portal-page-hero">
            <div class="hero-bg-art goat-cup-hero-art" style="background-image:url('${root}assets/header_goatcup.jpg?v=20261208p')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}${(bayview && bayview.logo) || 'assets/logo_goat.jpg'}" alt="GOAT CUP">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>The streets crown the GOATED</span></div>
                <p class="hero-sub goat-cup-hero-copy portal-page-tagline"><span>A new GOAT rises every month.</span></p>
              </div>
            </div>
          </header>
          <div class="checkered-strip" aria-hidden="true"></div>
          <div class="upcoming-events-heading"><span>#GOAT <span class="accent">CUP</span></span></div>

          <section class="goat-cup-choices" aria-label="Choose a GOAT CUP race">
            ${cups.map(({ key, event, label }) => {
              const raceRoute = event && (event.route || (event.slug + '/'));
              const raceArt = key === 'bayview' ? 'assets/WOTAN_RACE_BAYVIEW.jpg?v=20261208bayview6' : ((event && event.headerArt) || ('assets/header_' + (key === 'rockport' ? 'mw' : 'bayview') + '.jpg'));
              return `
                <a class="goat-cup-banner goat-cup-banner-${key}" href="${root}${raceRoute || ('register/race/' + key + '/')}" style="background-image:linear-gradient(90deg,rgba(5,5,7,.92),rgba(5,5,7,.25)),url('${root}${raceArt}')">
                  <span class="goat-cup-banner-mark">${escapeHtml(label).replace(' // ', ' <span class="portal-title-slash">//</span> ')}</span>
                </a>
              `;
            }).join('')}
          </section>

          <section class="hud-card goat-winners-card">
            <div class="hud-card-header"><span class="hud-header-accent">GOATED //</span> ALL GOAT CUP WINNERS</div>
            <div class="hud-card-body">
              <div class="goat-winners-table-wrap">
                <table class="goat-winners-table">
                  <thead><tr><th>CUP</th><th>GOATED</th><th>DATE</th><th>MONTH</th><th>SEASON</th></tr></thead>
                  <tbody id="goatWinnersRows"><tr><td colspan="5" class="roster-empty">Loading GOATED winners...</td></tr></tbody>
                </table>
              </div>
            </div>
          </section>
          ${renderFooter(root)}
        </div>
      `;

      renderHeaderAuthSlot();

      const rowsEl = document.getElementById('goatWinnersRows');
      const dateValue = value => {
        const parsed = value ? new Date(value) : null;
        return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
      };
      const formatDate = value => {
        const date = dateValue(value);
        return date ? date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '—';
      };
      const formatMonth = value => {
        const date = dateValue(value);
        return date ? date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—';
      };

      Promise.all(cups.map(async cup => {
        const response = await fetchInfamousBook(cup.key);
        return (response && Array.isArray(response.entries) ? response.entries : []).map(entry => ({
          ...entry,
          cupLabel: cup.label.replace('GOAT CUP // ', ''),
          winnerDate: entry.updatedAt || ''
        }));
      })).then(groups => {
        if (!rowsEl || !document.body.contains(rowsEl)) return;
        const winners = groups.flat().sort((a, b) => {
          const dateDiff = (Date.parse(b.winnerDate) || 0) - (Date.parse(a.winnerDate) || 0);
          return dateDiff || Number(b.chapterNum || 0) - Number(a.chapterNum || 0);
        });
        if (!winners.length) {
          rowsEl.innerHTML = '<tr><td colspan="5" class="roster-empty">No GOATED winners recorded yet.</td></tr>';
          return;
        }
        rowsEl.innerHTML = winners.map(winner => `
          <tr>
            <td><span class="goat-winner-cup">${escapeHtml(winner.cupLabel)}</span></td>
            <td><strong>${escapeHtml(winner.driverNick || winner.title || '—')}</strong></td>
            <td>${escapeHtml(formatDate(winner.winnerDate))}</td>
            <td>${escapeHtml(formatMonth(winner.winnerDate))}</td>
            <td>${escapeHtml(winner.season || ('Season ' + Number(winner.chapterNum || 1)))}</td>
          </tr>
        `).join('');
      }).catch(() => {
        if (rowsEl) rowsEl.innerHTML = '<tr><td colspan="5" class="roster-empty">Winner list unavailable.</td></tr>';
      });
    }

    function renderLeague2027Page(appEl) {
      const root = getRootPrefix();
      const linkBase = window.location.protocol.startsWith('http') ? '/' : root;
      const league = cfg.EVENTS && cfg.EVENTS.league2027;
      const logo = (league && league.logo) || 'assets/logo_khan.svg';
      const art = (league && league.headerArt) || 'assets/WOTAN_RACE_KHANDESTINE_2027.jpg';
      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('league2027', root)}
          <header class="hero-card goat-cup-hero-card league-2027-hero-card portal-page-hero">
            <div class="hero-bg-art goat-cup-hero-art" style="background-image:url('${root}${art}')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap"><img src="${root}${logo}" alt="2027 League"></div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>2027 LEAGUE</span></div>
                <p class="hero-sub portal-page-tagline">Khandestine and Peak Squad</p>
              </div>
            </div>
          </header>
          <div class="checkered-strip" aria-hidden="true"></div>
          <div class="upcoming-events-heading"><span>KHANDESTINE LEAGUE</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>PEAK SQUAD</span></div>
          <section class="goat-cup-choices league-2027-choices" aria-label="Choose a 2027 League division">
            <a class="goat-cup-banner league-2027-banner league-2027-banner-khan" href="${root}register/race/khandestine/" style="background-image:linear-gradient(90deg,rgba(5,5,7,.92),rgba(5,5,7,.25)),url('${root}${art}')">
              <span class="goat-cup-banner-mark">KHANDESTINE LEAGUE</span>
            </a>
            <a class="goat-cup-banner league-2027-banner league-2027-banner-peak" href="${root}peak-squad/" style="background-image:linear-gradient(90deg,rgba(5,5,7,.92),rgba(5,5,7,.25)),url('${root}${art}')">
              <span class="goat-cup-banner-mark">PEAK SQUAD</span>
            </a>
          </section>
          <section class="league-current-standings" aria-label="Current season standings">
            <article class="hud-card league-current-standing-card">
              <div class="hud-card-header"><span class="hud-header-accent">CURRENT //</span> KHANDESTINE LEAGUE</div>
              <div class="hud-card-body">
                <p class="league-standing-season" id="leagueCurrentProgress">CURRENT SEASON 1 · 0 / 33 TRACKS SCORED</p>
                <ol class="league-standing-list" id="leagueCurrentTopThree"><li class="roster-empty">Loading current standings...</li></ol>
                <a class="submit-btn league-standing-link" href="${linkBase}standings/">SEE ALL CURRENT STANDINGS &gt;&gt;&gt;</a>
              </div>
            </article>
            <article class="hud-card league-current-standing-card">
              <div class="hud-card-header"><span class="hud-header-accent">CURRENT //</span> PEAK SQUAD</div>
              <div class="hud-card-body">
                <p class="league-standing-season" id="peakCurrentProgress">CURRENT SEASON 1 · 0 / 33 TRACKS SCORED</p>
                <ol class="league-standing-list" id="peakCurrentTopThree"><li class="roster-empty">Loading current standings...</li></ol>
                <a class="submit-btn league-standing-link" href="${linkBase}peak-squad/">SEE ALL CURRENT STANDINGS &gt;&gt;&gt;</a>
              </div>
            </article>
          </section>
          ${renderFooter(root)}
        </div>
      `;
      renderHeaderAuthSlot();
      Promise.resolve(fetchLeagueData()).then(data => {
        const leagueRows = Array.isArray(data && data.standings) ? data.standings : [];
        const peakRows = Array.isArray(data && data.peakStandings) ? data.peakStandings : [];
        const completed = Math.max(0, Number(data && data.summary && data.summary.completedRounds || 0));
        const progress = `CURRENT SEASON 1 · ${Math.min(33, completed)} / 33 TRACKS SCORED`;
        ['leagueCurrentProgress', 'peakCurrentProgress'].forEach(id => {
          const node = document.getElementById(id);
          if (node) node.textContent = progress;
        });
        const paintTopThree = (id, rows, nameOf, pointsOf) => {
          const list = document.getElementById(id);
          if (!list) return;
          const top = rows.slice().sort((a, b) => Number(a.rank || 999) - Number(b.rank || 999) || Number(pointsOf(b) || 0) - Number(pointsOf(a) || 0)).slice(0, 3);
          list.innerHTML = top.length ? top.map((row, index) => `<li><span class="league-standing-rank">${index + 1}</span><strong>${escapeHtml(nameOf(row) || '—')}</strong><span class="league-standing-points">${Number(pointsOf(row) || 0)} PTS</span></li>`).join('') : '<li class="roster-empty">No current standings posted yet.</li>';
        };
        paintTopThree('leagueCurrentTopThree', leagueRows, row => row.driverNick, row => row.totalPoints);
        paintTopThree('peakCurrentTopThree', peakRows, row => row.crewName, row => row.totalPoints);
      }).catch(() => {
        ['leagueCurrentTopThree', 'peakCurrentTopThree'].forEach(id => {
          const node = document.getElementById(id);
          if (node) node.innerHTML = '<li class="roster-empty">Current standings unavailable.</li>';
        });
      });
    }

    function renderPastWinnersPage(appEl, compKey) {
      const pwMap = cfg.PAST_WINNERS_PAGES || {};
      const pageData = pwMap[compKey] || pwMap.bayview;
      if (!pageData) {
        render404Page(appEl);
        return;
      }
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav(pageData.navKey, root)}
          <header class="hero-card ${pageData.key === "bayview" || pageData.key === "rockport" ? "goat-past-winners-hero" : ""}">
            <div class="hero-bg-art" style="background-image:url('${root}${pageData.headerArt}')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}${pageData.logo}" alt="${escapeHtml(pageData.title)}">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(pageData.badge)}</span></div>
                <h1 class="hero-title ${(pageData.key === "bayview" || pageData.key === "rockport") ? "goat-past-winners-title" : ""}">${pageData.titleHtml || escapeHtml(pageData.title)}</h1>
                ${pageData.kicker ? `<div class="hero-kicker">${escapeHtml(pageData.kicker)}</div>` : ''}
                <p class="hero-sub">${escapeHtml(pageData.description)}</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>

          <section class="hud-card" aria-label="Past Winners By Season">
            <div class="hud-card-header"><span class="hud-header-accent">PAST WINNERS //</span> SEASON HISTORY (${escapeHtml(pageData.eventName)})</div>
            <div class="hud-card-body">
              <div class="book-toolbar">
                <input id="bookSearchInput" class="pill-input book-search-input" type="search" placeholder="Search season or winner nickname...">
                <div class="standings-btn-group">
                  <a class="submit-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="${linkBase}${pageData.eventRoute}">REGISTER &gt;&gt;&gt;</a>
                  <span id="bookAdminBtnWrap"></span>
                </div>
              </div>
              <div id="bookChaptersGrid" class="book-chapters-grid">
                <div class="roster-empty">Loading past winners...</div>
              </div>
            </div>
          </section>

          ${renderFooter(root)}
        </div>
      `;
      renderHeaderAuthSlot();

      const gridEl = document.getElementById('bookChaptersGrid');
      const searchEl = document.getElementById('bookSearchInput');
      const adminBtnWrap = document.getElementById('bookAdminBtnWrap');

      function updateAdminShortcut() {
        if (!adminBtnWrap || !document.body.contains(adminBtnWrap)) return;
        adminBtnWrap.innerHTML = isOwnerAdmin(vaultState.user)
          ? `<a class="admin-action-btn" href="${linkBase}admin/">EDIT IN ADMIN &gt;&gt;&gt;</a>`
          : '';
      }
      updateAdminShortcut();
      onAuthChange(updateAdminShortcut);

      let winnersList = [];
      function renderWinners() {
        if (!document.body.contains(gridEl)) return;
        const q = String(searchEl ? searchEl.value : '').trim().toLowerCase();
        const filtered = !q ? winnersList : winnersList.filter(w => {
          const blob = [w.season, w.driverNick, w.title, w.vehicle, w.recordStat, w.story].join(' ').toLowerCase();
          return blob.indexOf(q) !== -1;
        });
        if (!filtered.length) {
          gridEl.innerHTML = `<div class="roster-empty">No past winners recorded for ${escapeHtml(pageData.eventName)} yet.</div>`;
          return;
        }
        gridEl.innerHTML = filtered.map(w => `
          <article class="book-chapter-card is-live-entry">
            <div class="book-chapter-top">
              <span class="book-chapter-num">${escapeHtml(w.season || ('SEASON ' + Number(w.chapterNum || 1)))}</span>
              <span class="book-chapter-season">${escapeHtml(pageData.eventName)}</span>
            </div>
            <h2 class="book-chapter-title">${escapeHtml(w.driverNick || w.title || 'Season Winner')}</h2>
            <div class="book-meta-pills">
              ${w.vehicle ? `<span class="book-meta-pill">${escapeHtml(w.vehicle)}</span>` : ''}
              ${w.recordStat ? `<span class="book-meta-pill record">${escapeHtml(w.recordStat)}</span>` : ''}
            </div>
            ${w.story ? `<p class="book-chapter-story">${escapeHtml(w.story)}</p>` : ''}
          </article>
        `).join('');
      }

      if (searchEl) searchEl.addEventListener('input', renderWinners);

      (async () => {
        const liveData = await fetchInfamousBook(pageData.key);
        const liveEntries = (liveData && Array.isArray(liveData.entries))
          ? liveData.entries.map(e => ({ ...e, isLive: true }))
          : [];
        winnersList = liveEntries.sort((a, b) => Number(a.chapterNum || 999) - Number(b.chapterNum || 999));
        renderWinners();
      })();
    }

    return {
      renderProfilePage: renderProfilePage,
      renderInventoryPage: renderInventoryPage,
      renderRegAuthSlide: renderRegAuthSlide,
      renderBvtvPage: renderBvtvPage,
      render404Page: render404Page,
      renderGoatCupPage: renderGoatCupPage,
      renderLeague2027Page: renderLeague2027Page,
      renderPastWinnersPage: renderPastWinnersPage,
      renderInfamousBookPage: renderPastWinnersPage
    };
  }

  window.WotanVaultPages = {
    renderProfilePage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderProfilePage(appEl);
    },
    renderInventoryPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderInventoryPage(appEl);
    },
    renderRegAuthSlide: function (containerEl, opts, ctx) {
      return makeVaultPages(ctx).renderRegAuthSlide(containerEl, opts);
    },
    renderBvtvPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderBvtvPage(appEl);
    },
    render404Page: function (appEl, ctx) {
      return makeVaultPages(ctx).render404Page(appEl);
    },
    renderGoatCupPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderGoatCupPage(appEl);
    },
    renderLeague2027Page: function (appEl, ctx) {
      return makeVaultPages(ctx).renderLeague2027Page(appEl);
    },
    renderPastWinnersPage: function (appEl, ctx, compKey) {
      return makeVaultPages(ctx).renderPastWinnersPage(appEl, compKey);
    },
    renderInfamousBookPage: function (appEl, ctx, bookKey) {
      return makeVaultPages(ctx).renderPastWinnersPage(appEl, bookKey);
    }
  };
})();
