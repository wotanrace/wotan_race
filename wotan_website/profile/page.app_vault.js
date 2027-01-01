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

    function renderAdminPage(appEl) {
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('admin', root)}
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Race Admin">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>CONTROL</span></div>
                <h1 class="hero-title">RACE &amp; BOOK ADMIN</h1>
                <p class="hero-sub">Staff area</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>
          <main id="adminWorkspaceRoot"></main>
          ${renderFooter(root)}
        </div>
      `;
      renderHeaderAuthSlot();

      const wsRoot = document.getElementById('adminWorkspaceRoot');
      const adminState = {
        activeTab: (() => {
          const hash = window.location.hash;
          if (hash.indexOf('#suggestions') === 0) return 'suggestions';
          if (hash.indexOf('#registrations') === 0) return 'registrations';
          if (hash.indexOf('#books') === 0) return 'books';
          if (hash.indexOf('#home-hero') === 0) return 'home-hero';
          if (hash.indexOf('#parallax') === 0) return 'parallax';
          if (hash.indexOf('#magazines') === 0) return 'magazines';
          if (hash.indexOf('#dvds') === 0) return 'dvds';
          if (hash.indexOf('#crews') === 0) return 'crews';
          if (hash.indexOf('#save-codes') === 0) return 'save-codes';
          return 'rounds';
        })(),
        league: { rounds: [], results: [], standings: [], summary: {}, legacyBackend: false },
        parallaxRig: null,
        parallaxRigLoaded: false,
        headerPage: 'home',
        homeHeroCanvasMode: 'desktop',
        pageHeaderTextDraft: {},
        pageHeroDrafts: {},
        homeHero: normalizeHomeHeroConfig(null),
        books: { entries: [], legacyBackend: false },
        crews: [],
        dvds: (cfg.DVDS || []).slice(0, 3),
        roster: [],
        registrations: { event: 'bayview', season: 1, availableSeasons: [1], entries: [] },
        registrationLoading: false,
        suggestions: [],
        saveRewardCodes: [],
        saveRewardCodesLoaded: false,
        saveRewardCodesLoading: false,
        saveRewardCodesNotice: { type:'', text:'' },
        selectedRoundId: '',
        scoreRows: [],
        selectedBookKey: window.location.hash === '#books-rockport' ? 'rockport' : (window.location.hash === '#books-peak-squad' ? 'peak-squad' : 'bayview'),
        loaded: false,
        loading: false
      };

      wsRoot.addEventListener('change', async event => {
        const pageSelect = event.target;
        if (!pageSelect || pageSelect.id !== 'admHomeHeroPage') return;
        event.stopPropagation();
        const targetPage = pageSelect.value;
        const currentPage = adminState.headerPage || 'home';
        const form = pageSelect.form;
        const next = normalizeHomeHeroConfig(adminState.homeHero);
        if (form) form.querySelectorAll('[data-home-hero-setting]').forEach(input => {
          const parts = input.dataset.homeHeroSetting.split('.');
          let target = next;
          for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
          target[parts[parts.length - 1]] = Number(input.value);
        });
        adminState.pageHeroDrafts[currentPage] = next;
        adminState.headerPage = targetPage;
        const requestId = (adminState.headerPageLoadRequest || 0) + 1;
        adminState.headerPageLoadRequest = requestId;
        const cachedRig = adminState.parallaxRig || {};
        adminState.homeHero = resolvePageHomeHeroConfig(cachedRig,targetPage,adminState.pageHeroDrafts[targetPage]);
        if (window.WotanCacheHomeHeroConfig) window.WotanCacheHomeHeroConfig(adminState.homeHero);
        renderAdminView();
        setAdminStatus('info', `Loading saved header settings for ${targetPage.toUpperCase()}...`);
        try {
          const response = await fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' });
          const result = await response.json();
          if (!response.ok || !result || !result.ok || !result.parallaxRig) throw new Error('Could not refresh the saved page header settings.');
          if (requestId !== adminState.headerPageLoadRequest) return;
          const freshRig = result.parallaxRig;
          freshRig.pageHeroes = Object.assign({}, freshRig.pageHeroes || {}, adminState.pageHeroDrafts || {});
          adminState.parallaxRig = freshRig;
          adminState.parallaxRigLoaded = true;
          adminState.homeHero = resolvePageHomeHeroConfig(freshRig,targetPage,adminState.pageHeroDrafts[targetPage]);
          if (window.WotanCacheParallaxRigConfig) window.WotanCacheParallaxRigConfig(freshRig);
          if (window.WotanCacheHomeHeroConfig) window.WotanCacheHomeHeroConfig(adminState.homeHero);
          renderAdminView();
          setAdminStatus('success', `${targetPage.toUpperCase()} header settings loaded from the latest saved configuration.`);
        } catch (error) {
          if (requestId !== adminState.headerPageLoadRequest) return;
          renderAdminView();
          setAdminStatus('error', error.message || 'Unable to load the selected page header.');
        }
      }, true);

      wsRoot.addEventListener('click', event => {
        const tab = event.target.closest('[data-home-hero-canvas-tab]');
        if (!tab || !wsRoot.contains(tab)) return;
        event.preventDefault();
        event.stopPropagation();
        const mode = tab.dataset.homeHeroCanvasTab === 'mobile' ? 'mobile' : 'desktop';
        adminState.homeHeroCanvasMode = mode;
        wsRoot.querySelectorAll('[data-home-hero-canvas-tab]').forEach(item => {
          const active = item.dataset.homeHeroCanvasTab === mode;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        wsRoot.querySelectorAll('[data-home-hero-canvas-panel]').forEach(panel => { panel.hidden = panel.dataset.homeHeroCanvasPanel !== mode; });
        const status = wsRoot.querySelector('[data-home-hero-canvas-status]');
        if (status) status.textContent = `${mode.toUpperCase()} CANVAS ACTIVE`;
        else {
          const tabs = wsRoot.querySelector('.admin-home-hero-canvas-tabs');
          if (tabs) {
            const indicator = document.createElement('span');
            indicator.dataset.homeHeroCanvasStatus = 'true';
            indicator.setAttribute('aria-live','polite');
            indicator.textContent = `${mode.toUpperCase()} CANVAS ACTIVE`;
            indicator.style.cssText = 'flex-basis:100%;text-align:center;color:var(--green);font:800 .72rem var(--font-display);letter-spacing:.06em';
            tabs.appendChild(indicator);
          }
        }
        const preview = wsRoot.querySelector('.admin-home-hero-preview');
        if (preview) {
          preview.dataset.homeHeroPreviewMode = mode;
          positionNeonHandles(adminState.homeHero);
          requestAnimationFrame(() => {
            if (!document.body.contains(preview)) return;
            if (window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(preview, adminState.homeHero);
            positionNeonHandles(adminState.homeHero);
          });
        }
      }, true);

      function bindGateActions() {
        const gBtn = document.getElementById('admGoogleBtn');
        const ghBtn = document.getElementById('admGithubBtn');
        const outBtn = document.getElementById('admLogoutBtn');
        if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with verified owner Google account.'); startGoogleSignInFlow(); });
        if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in via verified owner GitHub account.'); startGitHubSignInFlow(); });
        if (outBtn) outBtn.addEventListener('click', () => clearSession());
      }

      function syncScoreRowsForSelectedRound() {
        const rId = adminState.selectedRoundId;
        if (!rId) {
          adminState.scoreRows = [];
          return;
        }
        const existing = (adminState.league.results || [])
          .filter(r => r.roundId === rId)
          .sort((a, b) => (a.position || 999) - (b.position || 999));
        adminState.scoreRows = existing.map(r => ({
          position: Number(r.position || 1),
          driverNick: r.driverNick || '',
          teamOrClan: r.teamOrClan || '',
          primaryCar: r.primaryCar || '',
          points: Number(r.points || 0),
          bonusPoints: Number(r.bonusPoints || 0),
          status: r.status || 'FINISHED',
          notes: r.notes || ''
        }));
      }

      async function refreshAdminData() {
        if (adminState.loading) return;
        adminState.loading = true;
        const [lData, bData, rData, crewData, dData, registrationData, suggestionData, rigData] = await Promise.all([
          fetchLeagueData(),
          fetchInfamousBook('all'),
          fetchEventRosterList('league2027'),
          fetch(getApiUrl() + '?action=crews&event=league2027').then(res => res.json()).catch(() => ({ crews:[] })),
          typeof fetchDvdsConfig === 'function' ? fetchDvdsConfig() : Promise.resolve({ ok: true, dvds: (cfg.DVDS || []).slice(0, 3) }),
          fetchEventRosterList('bayview'),
          apiPostAction({ action: 'listSuggestions', sessionToken: vaultState.sessionToken }).catch(() => ({ ok: false, suggestions: [] })),
          fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' }).then(res => res.json()).catch(() => ({ ok:false, parallaxRig:null }))
        ]);
        adminState.league = lData;
        adminState.parallaxRigLoaded = Boolean(rigData && rigData.ok);
        adminState.parallaxRig = rigData && rigData.parallaxRig && typeof rigData.parallaxRig === 'object' ? rigData.parallaxRig : {};
        adminState.homeHero = resolvePageHomeHeroConfig(adminState.parallaxRig,adminState.headerPage);
        if (window.WotanCacheParallaxRigConfig && adminState.parallaxRigLoaded) window.WotanCacheParallaxRigConfig(adminState.parallaxRig);
        if (window.WotanCacheHomeHeroConfig) window.WotanCacheHomeHeroConfig(adminState.homeHero);
        adminState.books = bData;
        adminState.crews = crewData && Array.isArray(crewData.crews) ? crewData.crews : [];
        if (dData && Array.isArray(dData.dvds)) adminState.dvds = dData.dvds;
        adminState.roster = (rData && Array.isArray(rData.entries)) ? rData.entries : [];
        if (registrationData && registrationData.ok) {
          adminState.registrations = {
            event: 'bayview',
            season: Number(registrationData.selectedSeason || registrationData.currentSeason || 1),
            availableSeasons: registrationData.availableSeasons || [1],
            entries: registrationData.entries || []
          };
        }
        adminState.suggestions = (suggestionData && suggestionData.ok && Array.isArray(suggestionData.suggestions)) ? suggestionData.suggestions : [];
        if (!adminState.selectedRoundId && lData.rounds && lData.rounds.length) {
          adminState.selectedRoundId = lData.rounds[lData.rounds.length - 1].roundId;
        } else if (adminState.selectedRoundId && !(lData.rounds || []).some(r => r.roundId === adminState.selectedRoundId)) {
          adminState.selectedRoundId = (lData.rounds && lData.rounds[0]) ? lData.rounds[0].roundId : '';
        }
        syncScoreRowsForSelectedRound();
        adminState.loaded = true;
        adminState.loading = false;
        renderAdminView();
      }

      function renderAdminView() {
        if (!wsRoot || !document.body.contains(wsRoot)) return;
        const user = vaultState.user;

        if (!user) {
          wsRoot.innerHTML = `
            <section class="hud-card" style="margin-top:20px;">
              <div class="hud-card-header"><span class="hud-header-accent">AUTH GATE //</span> OWNER LOGIN REQUIRED</div>
              <div class="hud-card-body">
                <div class="vault-identity-box">
                  <div class="vault-nick-heading">AUTHENTICATE AS SITE OWNER (OAUTH)</div>
                  <p class="auth-modal-desc">Only the verified site owner authenticated via <strong>Google or GitHub OAuth</strong> can create race rounds, assign Khan locations &amp; participant totals, post League scores, and edit Past Winners.</p>
                  <div class="auth-provider-stack">
                    <button type="button" id="admGoogleBtn" class="auth-provider-btn google-drive-btn">SIGN IN WITH GOOGLE (OWNER)</button>
                    <button type="button" id="admGithubBtn" class="auth-provider-btn">SIGN IN WITH GITHUB (OWNER)</button>
                  </div>
                </div>
              </div>
            </section>
          `;
          bindGateActions();
          return;
        }

        if (!isOwnerAdmin(user)) {
          wsRoot.innerHTML = `
            <section class="hud-card" style="margin-top:20px;">
              <div class="hud-card-header"><span class="hud-header-accent">RESTRICTED //</span> ACCESS DENIED</div>
              <div class="hud-card-body">
                <div class="status-banner show error">
                  Signed in as <strong>${escapeHtml(user.email)}</strong> (${escapeHtml(getDisplayNick(user))}). Admin Race Control is strictly locked to the verified owner OAuth account.
                </div>
                <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
                  <button type="button" id="admLogoutBtn" class="submit-btn">SIGN OUT &amp; SWITCH ACCOUNT &gt;&gt;&gt;</button>
                  <a class="nav-pill" href="${linkBase}standings/">BACK TO LEAGUE STANDINGS</a>
                </div>
              </div>
            </section>
          `;
          bindGateActions();
          return;
        }

        if (!adminState.loaded) {
          wsRoot.innerHTML = '<div class="roster-empty" style="margin:24px 0;">Loading Race Control &amp; Google Sheets Vault data...</div>';
          refreshAdminData();
          return;
        }

        const lData = adminState.league;
        const rounds = lData.rounds || [];
        const selectedRound = rounds.find(r => r.roundId === adminState.selectedRoundId) || null;
        const khanPresets = (cfg.LEAGUE_PRESETS && cfg.LEAGUE_PRESETS.KHAN_LOCATIONS) || [];
        const pointSystems = (cfg.LEAGUE_PRESETS && cfg.LEAGUE_PRESETS.POINTS_SYSTEMS) || [];
        const carsDatalist = (cfg.CARS || []).map(c => `<option value="${escapeHtml(c)}">`).join('');

        const backendWarning = (lData.legacyBackend || adminState.books.legacyBackend)
          ? `<div class="status-banner show error" style="margin-top:16px;">
               <strong>Apps Script v3 Update Required:</strong> Your deployed Google Apps Script Web App returned the previous v2 schema. Open your Apps Script project, paste the updated <code>apps-script/Code.gs</code>, and deploy a <strong>New version</strong> so League Rounds, Scores, and Past Winners save to Google Sheets.
             </div>`
          : '';

        wsRoot.innerHTML = `
          <datalist id="adminCarsList">${carsDatalist}</datalist>
          <section class="stats-strip" style="margin-top:18px;">
            <div class="stat-pill"><span class="stat-label">ADMIN OWNER</span><span class="stat-val" style="color:#39ff14;font-size:0.95rem;">${escapeHtml(user.email)}</span></div>
            <div class="stat-pill"><span class="stat-label">LEAGUE ROUNDS</span><span class="stat-val">${rounds.length}</span></div>
            <div class="stat-pill"><span class="stat-label">RANKED DRIVERS</span><span class="stat-val">${(lData.standings || []).length}</span></div>
            <div class="stat-pill"><span class="stat-label">REGISTERED PILOTS</span><span class="stat-val">${adminState.roster.length}</span></div>
          </section>

          ${backendWarning}

          <div class="admin-tabs" role="tablist">
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'rounds' ? 'active' : ''}" data-adm-tab="rounds">01 // RODADAS &amp; KHAN</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'scores' ? 'active' : ''}" data-adm-tab="scores">02 // LANÇAR PONTUAÇÕES</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'books' ? 'active' : ''}" data-adm-tab="books">03 // PAST WINNERS CMS</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'crews' ? 'active' : ''}" data-adm-tab="crews">04 // CREW LOGOS</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'parallax' ? 'active' : ''}" data-adm-tab="parallax">04 // PARALLAX RIG (WEB / MOBILE)</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'home-hero' ? 'active' : ''}" data-adm-tab="home-hero">05 // HOME HERO EFFECTS</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'magazines' ? 'active' : ''}" data-adm-tab="magazines">05 // MAGAZINES STUDIO CMS</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'dvds' ? 'active' : ''}" data-adm-tab="dvds">06 // DVDS YOUTUBE</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'save-codes' ? 'active' : ''}" data-adm-tab="save-codes">09 // REWARD CODES</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'registrations' ? 'active' : ''}" data-adm-tab="registrations">07 // INSCRIÇÕES</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'suggestions' ? 'active' : ''}" data-adm-tab="suggestions">08 // SUGGESTIONS (${adminState.suggestions.length})</button>
            <a class="admin-action-btn" style="margin-left:auto;" href="${linkBase}standings/">VER TABELA PÚBLICA &gt;&gt;&gt;</a>
          </div>

          <div id="adminStatusBanner" class="status-banner"></div>

          ${adminState.activeTab === 'rounds' ? renderAdminRoundsTab(rounds, khanPresets) : ''}
          ${adminState.activeTab === 'scores' ? renderAdminScoresTab(rounds, selectedRound, pointSystems) : ''}
          ${adminState.activeTab === 'books' ? renderAdminBooksTab() : ''}
          ${adminState.activeTab === 'crews' ? renderAdminCrewsTab() : ''}
          ${adminState.activeTab === 'home-hero' ? renderAdminHomeHeroTab() : ''}
          ${adminState.activeTab === 'parallax' ? '<section class="hud-card"><div class="hud-card-body"><div id="adminParallaxStudioRoot"></div></div></section>' : ''}
          ${adminState.activeTab === 'magazines' ? '<section class="hud-card"><div class="hud-card-body"><div id="adminMagazinesStudioRoot"></div></div></section>' : ''}
          ${adminState.activeTab === 'dvds' ? renderAdminDvdsTab() : ''}
          ${adminState.activeTab === 'save-codes' ? renderAdminSaveRewardCodesTab() : ''}
          ${adminState.activeTab === 'registrations' ? renderAdminRegistrationsTab() : ''}
          ${adminState.activeTab === 'suggestions' ? renderAdminSuggestionsTab() : ''}
        `;

        const canvasTabs = wsRoot.querySelector('.admin-home-hero-canvas-tabs');
        if (canvasTabs) {
          const mode = adminState.homeHeroCanvasMode === 'mobile' ? 'mobile' : 'desktop';
          const indicator = document.createElement('span');
          indicator.dataset.homeHeroCanvasStatus = 'true';
          indicator.setAttribute('aria-live','polite');
          indicator.textContent = `${mode.toUpperCase()} CANVAS ACTIVE`;
          indicator.style.cssText = 'flex-basis:100%;text-align:center;color:var(--green);font:800 .72rem var(--font-display);letter-spacing:.06em';
          canvasTabs.appendChild(indicator);
        }
        wireAdminTabEvents(rounds, selectedRound, pointSystems);
      }

      function renderAdminRegistrationsTab() {
        const r = adminState.registrations;
        const events = [
          { key: 'bayview', label: 'GOAT CUP // BAYVIEW' },
          { key: 'mw', label: 'GOAT CUP // ROCKPORT' },
          { key: 'league2027', label: 'KHANDESTINE LEAGUE' }
        ];
        const eventOptions = events.map(ev => `<option value="${ev.key}" ${r.event === ev.key ? 'selected' : ''}>${ev.label}</option>`).join('');
        const seasonOptions = (r.availableSeasons || [r.season || 1]).map(season => `<option value="${season}" ${Number(r.season) === Number(season) ? 'selected' : ''}>SEASON ${season}</option>`).join('');
        const rows = (r.entries || []).map((entry, index) => `
          <tr>
            <td><strong>${escapeHtml(entry.nickname || '')}</strong></td>
            <td>${escapeHtml(entry.discord || '')}</td>
            <td>${escapeHtml(entry.nationality || '')}</td>
            <td>${escapeHtml(entry.primaryCar || '')} <span class="admin-car-color" style="--admin-car-color:${escapeHtml(entry.primaryCarTint || '#7a869a')}" title="Car color"></span></td>
            <td>${escapeHtml(entry.backupCar || '')} <span class="admin-car-color" style="--admin-car-color:${escapeHtml(entry.backupCarTint || '#7a869a')}" title="Backup color"></span></td>
            <td>${escapeHtml(entry.bestUtc || '')}</td>
            <td><button type="button" class="admin-btn-sm danger" data-reg-delete="${index}">APAGAR</button></td>
          </tr>`).join('');
        return `
          <section class="hud-card admin-registrations-card">
            <div class="hud-card-header"><span class="hud-header-accent">REGISTRATION CONTROL //</span> INSCRIÇÕES</div>
            <div class="hud-card-body">
              <div class="admin-registration-filters">
                <label class="admin-registration-filter">CAMPEONATO
                  <select class="admin-select" id="admRegEvent">${eventOptions}</select>
                </label>
                <label class="admin-registration-filter">TEMPORADA
                  <select class="admin-select" id="admRegSeason">${seasonOptions}</select>
                </label>
                <span class="admin-registration-count">${(r.entries || []).length} inscrições</span>
              </div>
              ${adminState.registrationLoading ? '<div class="roster-empty">Carregando inscrições...</div>' : `
                <div class="admin-score-table-wrap">
                  <table class="admin-score-table admin-registration-table">
                    <thead><tr><th>NICKNAME</th><th>DISCORD</th><th>PAÍS</th><th>CAR</th><th>BACKUP</th><th>UTC</th><th>AÇÃO</th></tr></thead>
                    <tbody>${rows || '<tr><td colspan="7" class="roster-empty">Nenhuma inscrição nesta temporada.</td></tr>'}</tbody>
                  </table>
                </div>`}
            </div>
          </section>`;
      }

      function renderAdminCrewsTab() {
        return `<section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">CREWS //</span> ADMIN LOGO ASSIGNMENT</div><div class="hud-card-body"><div class="roster-table-wrap"><table class="roster-table"><thead><tr><th>CREW</th><th>MEMBERS</th><th>LOGO URL</th><th></th></tr></thead><tbody>${adminState.crews.length ? adminState.crews.map((crew,idx) => `<tr><td><span class="crew-logo-placeholder">${crew.logoUrl ? `<img src="${escapeHtml(crew.logoUrl)}" alt="">` : ''}</span> ${escapeHtml(crew.name)}</td><td>${Number(crew.memberCount || 0)}</td><td><input class="pill-input" type="url" data-crew-logo-url="${idx}" value="${escapeHtml(crew.logoUrl || '')}" placeholder="https://..."></td><td><button type="button" class="admin-btn-sm" data-save-crew-logo="${idx}">SAVE</button></td></tr>`).join('') : '<tr><td colspan="4" class="roster-empty">No crews registered yet.</td></tr>'}</tbody></table></div></div></section>`;
      }

      function renderAdminHomeHeroTab() {
        const pageKey = adminState.headerPage || 'home';
        window.WotanAdminHomeHeroPage = pageKey;
        const c = normalizeHomeHeroConfig(adminState.homeHero);
        window.WotanAdminHomeHeroDraft = c;
        const field = (path, label, value, min, max, step, unit = '') => {
          const displayUnit = unit || (path.toLowerCase().includes('scale') ? '×' : path.toLowerCase().includes('angle') || path.toLowerCase().includes('perspective') ? '°' : path.startsWith('flags.') || path.startsWith('parallax.') ? '%' : '');
          const freeAxis = /^(?:flags|mobileCanvas\.flags)\.(left|right)(X|Y|Z)$/.test(path) || /^mobileCanvas\.hummers\.(left|right)(X|Y|Z)$/.test(path) || /^logoLayers\.(desktop|mobile)\.(serpent|cards|skull|wordmark)\.(x|y|z)$/.test(path);
          const rangeMin = freeAxis ? -100 : min;
          const rangeMax = freeAxis ? 100 : max;
          const valueUnit = freeAxis ? '%' : displayUnit;
          const sliderStep = freeAxis ? 0.1 : step;
          return `<label class="admin-home-hero-field"><span>${label}</span><div class="admin-home-hero-range"><input type="range" min="${rangeMin}" max="${rangeMax}" step="${sliderStep}" data-home-hero-slider="${path}" value="${escapeHtml(value)}"><input class="admin-home-hero-entry" type="number" step="any" data-home-hero-setting="${path}" value="${escapeHtml(value)}" aria-label="${label} value"><span class="admin-home-hero-unit">${valueUnit}</span></div></label>`;
        };
        const flagColumns = {
          left: [
            ['flags.leftAngle','LEFT FLAG ANGLE',c.flags.leftAngle,-90,90,1],
            ['flags.leftScale','LEFT FLAG SCALE',c.flags.leftScale,0.2,1.5,0.01],
            ['flags.leftX','LEFT FLAG X (%)',c.flags.leftX,-100,100,0.1],['flags.leftY','LEFT FLAG Y (%)',c.flags.leftY,-100,100,0.1],['flags.leftZ','LEFT FLAG Z (%)',c.flags.leftZ,-100,100,0.1],
            ['flags.leftPerspective','LEFT 3D ANGLE',c.flags.leftPerspective,-60,60,1]
          ],
          right: [
            ['flags.rightAngle','RIGHT FLAG ANGLE',c.flags.rightAngle,-90,90,1],
            ['flags.rightScale','RIGHT FLAG SCALE',c.flags.rightScale,0.2,1.5,0.01],
            ['flags.rightX','RIGHT FLAG X (%)',c.flags.rightX,-100,100,0.1],['flags.rightY','RIGHT FLAG Y (%)',c.flags.rightY,-100,100,0.1],['flags.rightZ','RIGHT FLAG Z (%)',c.flags.rightZ,-100,100,0.1],
            ['flags.rightPerspective','RIGHT 3D ANGLE',c.flags.rightPerspective,-60,60,1]
          ]
        };
        const mobileFlagColumns = {
          left: [
            ['mobileCanvas.flags.leftAngle','LEFT FLAG ANGLE',c.mobileCanvas.flags.leftAngle,-90,90,1],
            ['mobileCanvas.flags.leftScale','LEFT FLAG SCALE',c.mobileCanvas.flags.leftScale,0.2,1.5,0.01],
            ['mobileCanvas.flags.leftX','LEFT FLAG X (%)',c.mobileCanvas.flags.leftX,-100,100,0.1],['mobileCanvas.flags.leftY','LEFT FLAG Y (%)',c.mobileCanvas.flags.leftY,-100,100,0.1],['mobileCanvas.flags.leftZ','LEFT FLAG Z (%)',c.mobileCanvas.flags.leftZ,-100,100,0.1],
            ['mobileCanvas.flags.leftPerspective','LEFT 3D ANGLE',c.mobileCanvas.flags.leftPerspective,-60,60,1]
          ],
          right: [
            ['mobileCanvas.flags.rightAngle','RIGHT FLAG ANGLE',c.mobileCanvas.flags.rightAngle,-90,90,1],
            ['mobileCanvas.flags.rightScale','RIGHT FLAG SCALE',c.mobileCanvas.flags.rightScale,0.2,1.5,0.01],
            ['mobileCanvas.flags.rightX','RIGHT FLAG X (%)',c.mobileCanvas.flags.rightX,-100,100,0.1],['mobileCanvas.flags.rightY','RIGHT FLAG Y (%)',c.mobileCanvas.flags.rightY,-100,100,0.1],['mobileCanvas.flags.rightZ','RIGHT FLAG Z (%)',c.mobileCanvas.flags.rightZ,-100,100,0.1],
            ['mobileCanvas.flags.rightPerspective','RIGHT 3D ANGLE',c.mobileCanvas.flags.rightPerspective,-60,60,1]
          ]
        };
        const mobileHummerColumns = {
          left: ['X','Y','Z'].map(axis => [`mobileCanvas.hummers.left${axis}`,`LEFT HUMMER ${axis} (%)`,c.mobileCanvas.hummers[`left${axis}`],-100,100,0.1,'%']).concat([['mobileCanvas.hummers.leftScale','LEFT HUMMER SCALE',c.mobileCanvas.hummers.leftScale,0.2,2.5,0.01]]),
          right: ['X','Y','Z'].map(axis => [`mobileCanvas.hummers.right${axis}`,`RIGHT HUMMER ${axis} (%)`,c.mobileCanvas.hummers[`right${axis}`],-100,100,0.1,'%']).concat([['mobileCanvas.hummers.rightScale','RIGHT HUMMER SCALE',c.mobileCanvas.hummers.rightScale,0.2,2.5,0.01]])
        };
        const parallax = [
          ['parallax.mouseX','MOUSE X INTENSITY (%)',c.parallax.mouseX,0,200,1],['parallax.mouseY','MOUSE Y INTENSITY (%)',c.parallax.mouseY,0,200,1],
          ['parallax.gyroX','GYROSCOPE X INTENSITY (%)',c.parallax.gyroX,0,200,1],['parallax.gyroY','GYROSCOPE Y INTENSITY (%)',c.parallax.gyroY,0,200,1],
          ['parallax.scroll','MOBILE SCROLL INTENSITY (%)',c.parallax.scroll,0,200,1],['parallax.smoothing','SMOOTHING (%)',c.parallax.smoothing,2,30,1],
          ['parallax.wallpaper','WALLPAPER PARALLAX (%)',c.parallax.wallpaper,0,200,1],['parallax.hummers','HUMMERS PARALLAX (%)',c.parallax.hummers,0,200,1],
          ['parallax.smoke','SMOKE PARALLAX (%)',c.parallax.smoke,0,200,1],['parallax.logo','LOGO PARALLAX (%)',c.parallax.logo,0,200,1]
        ];
        const logoLayerControls = device => {
          const labels = { serpent:'SERPENT RING', cards:'RACE CARDS', skull:'SKULL', wordmark:'WOTAN WORDMARK' };
          const orderedParts = Object.entries(c.logoLayers[device]).sort((a,b) => Number(b[1].zIndex)-Number(a[1].zIndex));
          const stackRows = orderedParts.map(([part,settings],index) => `<div class="admin-home-hero-layer-row" draggable="true" data-home-hero-layer-row data-logo-device="${device}" data-logo-part="${part}"><span class="admin-home-hero-layer-grip" aria-hidden="true">⠿</span><span class="admin-home-hero-layer-name">${labels[part]}</span><span class="admin-home-hero-layer-order">${settings.zIndex}</span><span class="admin-home-hero-layer-actions"><button type="button" data-home-hero-layer-move="up" data-logo-device="${device}" data-logo-part="${part}" aria-label="Move ${labels[part]} up" ${index===0?'disabled':''}>↑</button><button type="button" data-home-hero-layer-move="down" data-logo-device="${device}" data-logo-part="${part}" aria-label="Move ${labels[part]} down" ${index===orderedParts.length-1?'disabled':''}>↓</button></span></div>`).join('');
          const parts = Object.entries(labels).map(([part,label]) => {
            const settings = c.logoLayers[device][part];
            const axisFields = ['x','y','z'].map(axis => field(`logoLayers.${device}.${part}.${axis}`,`${axis.toUpperCase()} POSITION (%)`,settings[axis],-100,100,0.1,'%')).join('');
            return `<div class="admin-home-hero-logo-part"><h3>${label}</h3>${field(`logoLayers.${device}.${part}.zIndex`,'Z-INDEX',settings.zIndex,-1000,1000,1)}${axisFields}${field(`logoLayers.${device}.${part}.scale`,'SCALE',settings.scale,0.1,3,0.01,'×')}</div>`;
          }).join('');
          return `<section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">${device.toUpperCase()} LOGO //</span> LAYER STACK • DRAG TO REORDER</div><div class="hud-card-body"><div class="admin-home-hero-layer-stack" data-home-hero-layer-stack="${device}">${stackRows}</div><div class="admin-home-hero-logo-grid">${parts}</div></div></section>`;
        };
        const neonRows = device => {
          const n = c.neon[device];
          return `<div class="admin-home-hero-neon-row"><strong>${device.toUpperCase()}</strong>${field(`neon.${device}.leftStartX`,'LEFT NEON A X',n.leftStartX,0,100,0.1,'%')}${field(`neon.${device}.leftStartY`,'LEFT NEON A Y',n.leftStartY,0,100,0.1,'%')}${field(`neon.${device}.leftEndX`,'LEFT NEON B X',n.leftEndX,0,100,0.1,'%')}${field(`neon.${device}.leftEndY`,'LEFT NEON B Y',n.leftEndY,0,100,0.1,'%')}${field(`neon.${device}.rightStartX`,'RIGHT NEON C X',n.rightStartX,0,100,0.1,'%')}${field(`neon.${device}.rightStartY`,'RIGHT NEON C Y',n.rightStartY,0,100,0.1,'%')}${field(`neon.${device}.rightEndX`,'RIGHT NEON D X',n.rightEndX,0,100,0.1,'%')}${field(`neon.${device}.rightEndY`,'RIGHT NEON D Y',n.rightEndY,0,100,0.1,'%')}</div>`;
        };
        const neonHandles = device => {
          const n = c.neon[device];
          return `<div class="admin-home-hero-neon-handles" data-neon-handles="${device}"><button type="button" class="admin-home-hero-neon-dot" data-neon-device="${device}" data-neon-point="leftStart" style="left:${n.leftStartX}%;top:${n.leftStartY}%">A</button><button type="button" class="admin-home-hero-neon-dot" data-neon-device="${device}" data-neon-point="leftEnd" style="left:${n.leftEndX}%;top:${n.leftEndY}%">B</button><button type="button" class="admin-home-hero-neon-dot" data-neon-device="${device}" data-neon-point="rightStart" style="left:${n.rightStartX}%;top:${n.rightStartY}%">C</button><button type="button" class="admin-home-hero-neon-dot" data-neon-device="${device}" data-neon-point="rightEnd" style="left:${n.rightEndX}%;top:${n.rightEndY}%">D</button></div>`;
        };
        const pageOptions = [['home','PORTAL / HOME'],['reward','REWARD'],['goat-cup','GOAT CUP'],['league-2027','2027 LEAGUE'],['peak-squad','PEAK SQUAD'],['standings','KHANDESTINE STANDINGS'],['dvds','DVDS'],['magazines','MAGS'],['bvtv','LIVE'],['socials','LINKS'],['suggestions','SUGGESTIONS'],['event-bayview','GOAT CUP / BAYVIEW REGISTRATION'],['event-rockport','GOAT CUP / ROCKPORT REGISTRATION'],['event-league2027','KHANDESTINE REGISTRATION'],['past-winners-bayview','BAYVIEW WINNERS'],['past-winners-rockport','ROCKPORT WINNERS'],['past-winners-khandestine','KHANDESTINE WINNERS'],['infamous-bayview','BAYVIEW BOOK'],['infamous-rockport','ROCKPORT BOOK'],['profile','PROFILE'],['inventory','INVENTORY']].map(([value,label]) => `<option value="${value}" ${pageKey===value?'selected':''}>${label}</option>`).join('');
        const headerAssets = [['wallpaper','BACKGROUND'],['smoke','SMOKE'],['hummer','HUMMER H2'],['flag','FLAGS'],['serpent','SERPENT'],['cards','RACE CARDS'],['skull','SKULL'],['wordmark','WORDMARK']];
        const pageHeaderConfig = ((adminState.parallaxRig || {}).pageHeaders || {})[pageKey] || {};
        const headerAssetRows = headerAssets.map(([key,label]) => {
          const hasPageAsset = Object.prototype.hasOwnProperty.call(pageHeaderConfig,key);
          const assetState = pageHeaderConfig[key] ? 'PAGE ASSET SAVED • UPLOAD TO REPLACE' : hasPageAsset ? 'PAGE DEFAULT SAVED • UPLOAD TO REPLACE' : pageKey === 'home' ? 'DEFAULT HOME ASSET' : 'LANDING BASELINE • SAVES PAGE COPY ON EDIT';
          return `<label class="admin-page-header-asset"><span>${label}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/avif" data-header-asset="${key}"><small>${assetState}</small></label>`;
        }).join('');
        const defaultHeaderCopy = {
          home:{upperText:'',upperEnabled:false,lowerText:'Racing hearts. Roaring engines.',lowerEnabled:true},
          reward:{upperText:'',upperEnabled:false,lowerText:'',lowerEnabled:false},
          'goat-cup':{upperText:'The streets crown the GOATED',upperEnabled:true,lowerText:'A new GOAT rises every month.',lowerEnabled:true},
          'league-2027':{upperText:'2027 LEAGUE',upperEnabled:true,lowerText:'Khandestine and Peak Squad',lowerEnabled:true},
          'peak-squad':{upperText:'PEAK SQUAD // CREW LEAGUE',upperEnabled:true,lowerText:'Season Points Based with Khandestine Runs',lowerEnabled:true},
          standings:{upperText:'KHANDESTINE LEAGUE // OFFICIAL POINTS TABLE',upperEnabled:true,lowerText:'POINTS FORMAT • NO CLAN WITHOUT A KHAN — CLAN-DESTINED FOR ONE CROWN',lowerEnabled:true},
          dvds:{upperText:'DVD COVERS // WOTAN RACE',upperEnabled:true,lowerText:'BAYVIEW STREET RECORDS',lowerEnabled:true},
          magazines:{upperText:'STREET MAGAZINES // WOTAN RACE',upperEnabled:true,lowerText:'THE INFAMOUS BOOK OF THE STREETS',lowerEnabled:true},
          bvtv:{upperText:'# BVTV // LIVE',upperEnabled:true,lowerText:'WHISKEY OSCAR TANGO ALFA NOVEMBER',lowerEnabled:true},
          socials:{upperText:'OFFICIAL LINKS // @wotan_race',upperEnabled:true,lowerText:'Clandestine Social Links',lowerEnabled:true},
          suggestions:{upperText:'COMMUNITY FEEDBACK // WOTAN RACE',upperEnabled:true,lowerText:'YOUR IDEA CAN SHAPE THE NEXT EDITION',lowerEnabled:true},
          'event-bayview':{upperText:'WOTAN_RACE BAYVIEW • SEASON 1',upperEnabled:true,lowerText:'A new GOAT rises every month.',lowerEnabled:true},
          'event-rockport':{upperText:'WOTAN_RACE ROCKPORT • SEASON 1',upperEnabled:true,lowerText:'A new GOAT rises every month.',lowerEnabled:true},
          'event-league2027':{upperText:'ANNUAL POINTS • SEASON 1',upperEnabled:true,lowerText:'Only one Khan, above all, annual season.',lowerEnabled:true},
          'past-winners-bayview':{upperText:'BAYVIEW STREET RECORDS',upperEnabled:true,lowerText:'GOAT CUP HALL OF FAME',lowerEnabled:true},
          'past-winners-rockport':{upperText:'ROCKPORT STREET RECORDS',upperEnabled:true,lowerText:'GOAT CUP HALL OF FAME',lowerEnabled:true},
          'past-winners-khandestine':{upperText:'KHANDESTINE LEAGUE',upperEnabled:true,lowerText:'PAST SEASON WINNERS',lowerEnabled:true},
          'infamous-bayview':{upperText:'BAYVIEW STREET RECORDS',upperEnabled:true,lowerText:'THE INFAMOUS BOOK OF THE STREETS',lowerEnabled:true},
          'infamous-rockport':{upperText:'ROCKPORT STREET RECORDS',upperEnabled:true,lowerText:'THE INFAMOUS BOOK OF THE STREETS',lowerEnabled:true},
          profile:{upperText:'PILOT PROFILE',upperEnabled:true,lowerText:'Manage your profile across Wotan Race Multiverse',lowerEnabled:true},
          inventory:{upperText:'PILOT VAULT // INVENTORY',upperEnabled:true,lowerText:'Your race items and rewards.',lowerEnabled:true}
        };
        const pageHeaderText = Object.assign({}, defaultHeaderCopy[pageKey] || {upperText:'',upperEnabled:false,lowerText:'',lowerEnabled:false}, pageHeaderConfig, adminState.pageHeaderTextDraft[pageKey] || {});
        const positionDefaults = { upperX:50, upperY:10, lowerX:50, lowerY:92 };
        const positionValue = key => {
          const value = Number(pageHeaderText[key]);
          return Number.isFinite(value) ? Math.max(0,Math.min(100,value)) : positionDefaults[key];
        };
        const positionControl = (key,label) => `<div class="admin-page-header-position-field"><span>${label}</span><div class="admin-page-header-position-control"><input type="range" min="0" max="100" step="0.1" value="${positionValue(key)}" data-header-copy-position="${key}" aria-label="${label} slider"><input type="number" min="0" max="100" step="0.1" value="${positionValue(key)}" data-header-copy-position="${key}" aria-label="${label} value"><b>%</b></div></div>`;
        const headerTextControls = `<div class="admin-page-header-copy"><h3>HEADER TEXT // ADD, EDIT OR REMOVE</h3><div class="admin-page-header-copy-grid">${[['upper','UPPER TEXT'],['lower','LOWER TEXT']].map(([key,label]) => `<div class="admin-page-header-copy-field"><span>${label}</span><input type="text" aria-label="${label}" maxlength="120" value="${escapeHtml(pageHeaderText[key+'Text'] || '')}" data-header-copy-text="${key}" placeholder="Leave blank to remove"><div class="admin-page-header-position-grid">${positionControl(key+'X','X POSITION')}${positionControl(key+'Y','Y POSITION')}</div><span class="admin-page-header-copy-actions"><label><input type="checkbox" data-header-copy-enabled="${key}" ${pageHeaderText[key+'Enabled'] !== false ? 'checked' : ''}> SHOW</label><button type="button" class="admin-btn-sm" data-header-copy-clear="${key}">REMOVE</button></span></div>`).join('')}</div><small data-header-copy-save-status aria-live="polite">Text and X/Y positions update the preview and auto-save after each edit.</small></div>`;
        const canvasMode = adminState.homeHeroCanvasMode === 'mobile' ? 'mobile' : 'desktop';
        return `<form id="admHomeHeroForm" class="admin-home-hero-form">
          <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">HEADER TARGET //</span> PAGE DESKTOP + MOBILE</div><div class="hud-card-body"><label class="admin-label" for="admHomeHeroPage">EDIT PAGE HEADER</label><select class="admin-select" id="admHomeHeroPage">${pageOptions}</select><p class="admin-hint">Each saved page keeps its own transforms, text and uploaded layers.</p>${headerTextControls}<div class="admin-page-header-assets">${headerAssetRows}</div></div></section>
          <section class="hud-card admin-home-hero-preview-panel"><div class="hud-card-header"><span class="hud-header-accent">LIVE PREVIEW //</span> DRAG A–D TO DRAW NEON • MOVE POINTER FOR PARALLAX</div><div class="hud-card-body">${window.WotanRenderHomeHeroFrame(root,{preview:true,mode:canvasMode,overlayMarkup:neonHandles('desktop')+neonHandles('mobile')})}<div class="admin-home-hero-canvas-tabs"><button type="button" class="admin-action-btn ${canvasMode === 'desktop' ? 'is-active' : ''}" data-home-hero-canvas-tab="desktop" aria-pressed="${canvasMode === 'desktop'}">DESKTOP CANVAS</button><button type="button" class="admin-action-btn ${canvasMode === 'mobile' ? 'is-active' : ''}" data-home-hero-canvas-tab="mobile" aria-pressed="${canvasMode === 'mobile'}">MOBILE CANVAS</button></div></div></section>
          <div class="admin-home-hero-canvas-panel" data-home-hero-canvas-panel="desktop" ${canvasMode === 'desktop' ? '' : 'hidden'}>
            <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">DESKTOP CANVAS //</span> FLAG CROSSING &amp; SCALE</div><div class="hud-card-body"><div class="admin-home-hero-flags-grid"><div class="admin-home-hero-flag-column"><h3>LEFT FLAG</h3>${flagColumns.left.map(item => field(...item)).join('')}</div><div class="admin-home-hero-flag-column"><h3>RIGHT FLAG</h3>${flagColumns.right.map(item => field(...item)).join('')}</div></div><div class="admin-home-hero-neon">${neonRows('desktop')}</div></div></section>
            ${logoLayerControls('desktop')}
          </div>
          <div class="admin-home-hero-canvas-panel" data-home-hero-canvas-panel="mobile" ${canvasMode === 'mobile' ? '' : 'hidden'}>
            <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">MOBILE CANVAS //</span> FLAG CROSSING &amp; SCALE</div><div class="hud-card-body"><div class="admin-home-hero-flags-grid"><div class="admin-home-hero-flag-column"><h3>LEFT FLAG</h3>${mobileFlagColumns.left.map(item => field(...item)).join('')}</div><div class="admin-home-hero-flag-column"><h3>RIGHT FLAG</h3>${mobileFlagColumns.right.map(item => field(...item)).join('')}</div></div></div></section>
            ${logoLayerControls('mobile')}
            <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">MOBILE HUMMERS //</span> POSITION &amp; SCALE</div><div class="hud-card-body"><div class="admin-home-hero-flags-grid"><div class="admin-home-hero-flag-column"><h3>LEFT HUMMER</h3>${mobileHummerColumns.left.map(item => field(...item)).join('')}</div><div class="admin-home-hero-flag-column"><h3>RIGHT HUMMER</h3>${mobileHummerColumns.right.map(item => field(...item)).join('')}</div></div></div></section>
            <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">MOBILE NEON //</span> X, Y, Z &amp; SCALE</div><div class="hud-card-body admin-home-hero-neon">${neonRows('mobile')}<div class="admin-home-hero-grid">${field('mobileCanvas.neon.z','NEON Z (%)',c.mobileCanvas.neon.z,-100,100,0.1,'%')}${field('mobileCanvas.neon.scale','NEON LENGTH SCALE',c.mobileCanvas.neon.scale,0.2,3,0.01,'×')}${field('mobileCanvas.neon.thickness','NEON THICKNESS',c.mobileCanvas.neon.thickness,1,12,0.5,'px')}</div></div></section>
          </div>
          <section class="hud-card"><div class="hud-card-header"><span class="hud-header-accent">PARALLAX //</span> MOUSE • GYROSCOPE • SCROLL</div><div class="hud-card-body"><div class="admin-home-hero-grid">${parallax.map(item => field(...item)).join('')}</div></div></section>
          <div class="admin-home-hero-save"><button type="submit" id="admSaveHomeHeroBtn" class="submit-btn">SAVE ${escapeHtml(pageKey.toUpperCase())} HEADER SETTINGS &gt;&gt;&gt;</button><span>Transforms, text and uploaded layers save only to this page.</span></div>
        </form>`;
      }

      function renderAdminSuggestionsTab() {
        const rows = (adminState.suggestions || []).map(item => `
          <article class="hud-card admin-suggestion-item">
            <div class="hud-card-header"><strong>${escapeHtml(item.nickname || 'PILOT')}</strong><span class="admin-suggestion-date">${escapeHtml(item.createdAt || '')}</span></div>
            <div class="hud-card-body">
              <div class="admin-suggestion-email">${escapeHtml(item.email || '')}</div>
              <p class="admin-suggestion-text">${escapeHtml(item.text || '')}</p>
            </div>
          </article>`).join('');
        return `<section class="admin-suggestions-list"><div class="admin-suggestions-count">${(adminState.suggestions || []).length} SUGGESTIONS</div>${rows || '<div class="roster-empty">No suggestions yet.</div>'}</section>`;
      }

      function renderAdminSaveRewardCodesTab() {
        const rows = (adminState.saveRewardCodes || []).map(item => `
          <tr>
            <td><code>${escapeHtml(item.code)}</code></td>
            <td><span class="status-pill ${item.status === 'AVAILABLE' ? 'success' : 'muted'}">${escapeHtml(item.status)}</span></td>
            <td>${escapeHtml(item.createdAt || '—')}</td>
            <td>${escapeHtml(item.redeemedAt || '—')}</td>
            <td>${item.rewardClaimed ? 'CLAIMED' : (item.status === 'REDEEMED' ? 'READY' : '—')}</td>
            <td><button type="button" class="admin-btn-sm" data-save-code-copy="${escapeHtml(item.code)}" ${item.status === 'AVAILABLE' ? '' : 'disabled'}>COPY</button></td>
          </tr>`).join('');
        const loading = adminState.saveRewardCodesLoading;
        return `
          <section class="hud-card">
            <div class="hud-card-header"><span class="hud-header-accent">REWARD //</span> ONE-TIME CODES</div>
            <div class="hud-card-body">
              <p class="muted">Generate one-time codes for the NFSU2 race save prize. Each code grants one $1,000,000 download.</p>
              <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:14px 0;">
                <label class="admin-label" for="admSaveCodeCount">CODES TO CREATE
                  <input id="admSaveCodeCount" class="admin-input" type="number" min="1" max="100" step="1" value="1" style="display:block;width:140px;margin-top:5px;">
                </label>
                <button type="button" id="admCreateSaveCodesBtn" class="submit-btn">GENERATE CODES &gt;&gt;&gt;</button>
                <button type="button" id="admRefreshSaveCodesBtn" class="social-btn-secondary">REFRESH LIST</button>
              </div>
              <div id="admSaveCodesStatus" class="status-banner ${adminState.saveRewardCodesNotice.text ? 'show ' + adminState.saveRewardCodesNotice.type : ''}" aria-live="polite">${escapeHtml(adminState.saveRewardCodesNotice.text)}</div>
              <div style="overflow-x:auto;">
                <table class="admin-table">
                  <thead><tr><th>CODE</th><th>STATUS</th><th>CREATED</th><th>REDEEMED</th><th>REWARD</th><th></th></tr></thead>
                  <tbody>${loading ? '<tr><td colspan="6">Loading codes…</td></tr>' : (rows || '<tr><td colspan="6">No reward codes yet.</td></tr>')}</tbody>
                </table>
              </div>
            </div>
          </section>`;
      }

      async function loadAdminSaveRewardCodes() {
        if (adminState.saveRewardCodesLoading) return;
        adminState.saveRewardCodesLoading = true;
        renderAdminView();
        try {
          const result = await apiPostAction({ action:'listSaveRewardCodes', sessionToken:vaultState.sessionToken });
          if (!result || !result.ok || !Array.isArray(result.codes)) throw new Error((result && result.error) || 'Could not load save reward codes.');
          adminState.saveRewardCodes = result.codes;
          adminState.saveRewardCodesLoaded = true;
          adminState.saveRewardCodesNotice = { type:'', text:'' };
        } catch (error) {
          adminState.saveRewardCodesNotice = { type:'error', text:error.message || 'Could not load save reward codes.' };
        } finally {
          adminState.saveRewardCodesLoading = false;
          renderAdminView();
        }
      }

      async function loadAdminRegistrations(eventKey, season) {
        adminState.registrationLoading = true;
        renderAdminView();
        try {
          const data = await fetchEventRosterList(eventKey, season);
          if (!data || !data.ok) throw new Error((data && data.error) || 'Falha ao carregar inscrições.');
          adminState.registrations = {
            event: eventKey,
            season: Number(data.selectedSeason || data.currentSeason || season || 1),
            availableSeasons: data.availableSeasons || [Number(data.selectedSeason || season || 1)],
            entries: data.entries || []
          };
        } catch (err) {
          setAdminStatus('error', err.message || 'Erro ao carregar inscrições.');
        } finally {
          adminState.registrationLoading = false;
          renderAdminView();
        }
      }

      function setAdminStatus(type, msg) {
        const el = document.getElementById('adminStatusBanner');
        if (!el) return;
        el.className = 'status-banner show ' + type;
        el.textContent = msg;
      }

      function formatAdminError(error, context) {
        const prefix = context || 'Operation failed.';
        if (error instanceof Error) {
          const detail = error.stack || `${error.name || 'Error'}: ${error.message || 'Unknown error'}`;
          const causeValue = error.cause;
          const cause = causeValue ? `\nCaused by: ${causeValue.stack || causeValue.message || String(causeValue)}` : '';
          return `${prefix}\n${detail}${cause}`;
        }
        if (typeof error === 'string') return `${prefix}\n${error}`;
        try { return `${prefix}\n${JSON.stringify(error, null, 2)}`; }
        catch (_) { return `${prefix}\n${String(error)}`; }
      }

      function renderAdminRoundsTab(rounds, khanPresets) {
        const nextNum = rounds.length ? (Math.max(...rounds.map(r => Number(r.roundNum || 0))) + 1) : 1;
        const leagueSeason = Number((adminState.league && adminState.league.leagueSeason) || 1);
        return `
          <section class="hud-card" style="margin-bottom:16px;">
            <div class="hud-card-header"><span class="hud-header-accent">SEASONS //</span> KHANDESTINE MANUAL SEASON CONTROL</div>
            <div class="hud-card-body" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
              <div style="font-size:0.86rem;color:#c9cedb;">
                <strong>GOAT CUP (Bayview &amp; Rockport):</strong> Monthly auto-season (Season 1 = Dec 2026).<br>
                <strong>Khandestine League:</strong> Manual annual season control (currently <strong>Season ${leagueSeason}</strong>).
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="admin-label" for="admLeagueSeasonInput" style="margin:0;">KHAN SEASON #</label>
                <input class="admin-input" id="admLeagueSeasonInput" type="number" min="1" max="999" value="${leagueSeason}" style="width:90px;">
                <button type="button" id="admSaveSeasonBtn" class="submit-btn" style="padding:8px 14px;font-size:0.75rem;">SAVE SEASON</button>
              </div>
            </div>
          </section>
          <div class="admin-grid-2">
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">ROUND //</span> CREATE OR EDIT RACE ROUND</div>
              <div class="hud-card-body">
                <form id="admRoundForm" class="admin-form-stack">
                  <input type="hidden" id="admRoundId" value="">
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRoundNum">RODADA (#)</label>
                      <input class="admin-input" id="admRoundNum" type="number" min="1" max="99" value="${nextNum}" required>
                    </div>
                    <div>
                      <label class="admin-label" for="admTotalParticipants">TOTAL DE PARTICIPANTES</label>
                      <input class="admin-input" id="admTotalParticipants" type="number" min="0" max="999" value="${adminState.roster.length || 0}" required>
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admRoundTitle">TÍTULO DA CORRIDA</label>
                    <input class="admin-input" id="admRoundTitle" type="text" maxlength="120" placeholder="Ex: ROUND 1 // BAYVIEW MIDNIGHT GP">
                  </div>
                  <div>
                    <label class="admin-label" for="admKhanLocation">LOCALIZAÇÃO DA CORRIDA (KHAN) *</label>
                    <input class="admin-input" id="admKhanLocation" type="text" maxlength="100" placeholder="Select preset below or type custom Khan..." required>
                    <div class="admin-chip-strip">
                      ${khanPresets.map(loc => `<button type="button" class="admin-chip-btn" data-pick-khan="${escapeHtml(loc)}">${escapeHtml(loc)}</button>`).join('')}
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRaceDate">DATA / HORÁRIO (UTC)</label>
                      <input class="admin-input" id="admRaceDate" type="text" maxlength="40" placeholder="2027-01-15 21:00 UTC">
                    </div>
                    <div>
                      <label class="admin-label" for="admRoundStatus">STATUS</label>
                      <select class="admin-select" id="admRoundStatus">
                        <option value="SCHEDULED">SCHEDULED</option>
                        <option value="LIVE">LIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRoundSeason">TEMPORADA</label>
                      <input class="admin-input" id="admRoundSeason" type="text" maxlength="40" value="SEASON 2027">
                    </div>
                    <div>
                      <label class="admin-label" for="admRoundFormat">FORMATO</label>
                      <input class="admin-input" id="admRoundFormat" type="text" maxlength="60" value="POINTS // KHAN">
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admRoundNotes">REGRAS / OBSERVAÇÕES</label>
                    <textarea class="admin-textarea" id="admRoundNotes" placeholder="Circuit constraints, bonus lap rules, heat count..."></textarea>
                  </div>
                  <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="submit" id="admSaveRoundBtn" class="submit-btn" style="flex:1;">SALVAR RODADA &gt;&gt;&gt;</button>
                    <button type="button" id="admResetRoundBtn" class="admin-btn-sm">LIMPAR FORM</button>
                  </div>
                </form>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">CALENDAR //</span> CONFIGURED LEAGUE ROUNDS (${rounds.length})</div>
              <div class="hud-card-body">
                ${!rounds.length ? '<div class="roster-empty">No rounds created yet. Use the form on the left to add Round 1 and set the Khan location.</div>' : `
                  <div class="admin-score-table-wrap">
                    <table class="admin-score-table">
                      <thead>
                        <tr><th>#</th><th>TITLE / LOCATION (KHAN)</th><th>PARTICIPANTS</th><th>STATUS</th><th>ACTIONS</th></tr>
                      </thead>
                      <tbody>
                        ${rounds.map(r => `
                          <tr>
                            <td><strong>R${Number(r.roundNum)}</strong></td>
                            <td>
                              <strong>${escapeHtml(r.title)}</strong><br>
                              <small style="color:#9ba3b4;">Khan: ${escapeHtml(r.khanLocation)} • ${escapeHtml(r.raceDate || 'TBA')}</small>
                            </td>
                            <td>${Number(r.totalParticipants || 0)}</td>
                            <td><span class="round-status-pill ${escapeHtml(r.status)}">${escapeHtml(r.status)}</span></td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="admin-btn-sm green" data-score-round="${escapeHtml(r.roundId)}">LANÇAR PONTOS</button>
                                <button type="button" class="admin-btn-sm" data-edit-round="${escapeHtml(r.roundId)}">EDITAR</button>
                                <button type="button" class="admin-btn-sm danger" data-del-round="${escapeHtml(r.roundId)}">EXCLUIR</button>
                              </div>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                `}
              </div>
            </section>
          </div>
        `;
      }

      function renderAdminScoresTab(rounds, selectedRound, pointSystems) {
        if (!rounds.length) {
          return `<section class="hud-card"><div class="hud-card-body"><div class="roster-empty">Create at least one Race Round in Tab 01 first before entering scores.</div></div></section>`;
        }
        const gridRows = adminState.scoreRows || [];
        return `
          <section class="hud-card">
            <div class="hud-card-header"><span class="hud-header-accent">SCOREBOARD //</span> LANÇAR PONTUAÇÕES POR RODADA</div>
            <div class="hud-card-body">
              <div class="admin-field-row" style="align-items:end;margin-bottom:14px;">
                <div>
                  <label class="admin-label" for="admSelectRound">SELECIONE A RODADA</label>
                  <select class="admin-select" id="admSelectRound">
                    ${rounds.map(r => `<option value="${escapeHtml(r.roundId)}" ${r.roundId === adminState.selectedRoundId ? 'selected' : ''}>R${Number(r.roundNum)} — ${escapeHtml(r.title)} (${escapeHtml(r.khanLocation)})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="admin-label" for="admScoreParticipants">TOTAL DE PARTICIPANTES NA RODADA</label>
                  <input class="admin-input" id="admScoreParticipants" type="number" min="0" max="999" value="${selectedRound ? Number(selectedRound.totalParticipants || 0) : gridRows.length}">
                </div>
              </div>

              ${selectedRound ? `
                <div class="round-meta-grid" style="margin-bottom:14px;grid-template-columns:repeat(3,minmax(0,1fr));">
                  <div class="round-meta-box"><span class="round-meta-label">KHAN LOCATION</span><strong>${escapeHtml(selectedRound.khanLocation)}</strong></div>
                  <div class="round-meta-box"><span class="round-meta-label">DATE / UTC</span><strong>${escapeHtml(selectedRound.raceDate || 'TBA')}</strong></div>
                  <div class="round-meta-box"><span class="round-meta-label">ROUND STATUS</span><strong>${escapeHtml(selectedRound.status)}</strong></div>
                </div>
              ` : ''}

              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
                <button type="button" id="admAddScoreRow" class="admin-btn-sm primary">+ ADICIONAR PILOTO</button>
                <button type="button" id="admImportRoster" class="admin-btn-sm green">IMPORTAR TODOS INSCRITOS (${adminState.roster.length})</button>
                <button type="button" id="admSortGridPos" class="admin-btn-sm">ORDENAR POR POSIÇÃO</button>
                <button type="button" id="admSyncGridParticipants" class="admin-btn-sm">DEFINIR PARTICIPANTES = ${gridRows.length}</button>
                <select id="admPointsPresetSel" class="admin-select" style="width:auto;padding:6px 10px;font-size:0.75rem;">
                  ${pointSystems.map(ps => `<option value="${escapeHtml(ps.id)}">${escapeHtml(ps.label)}</option>`).join('')}
                </select>
                <button type="button" id="admApplyPointsPreset" class="admin-btn-sm">AUTO-PREENCHER PONTOS POR POSIÇÃO</button>
              </div>

              ${adminState.roster.length ? `
                <div style="margin-bottom:14px;">
                  <span class="admin-label">PILOTOS INSCRITOS NA KHANDESTINE LEAGUE (CLIQUE PARA ADICIONAR AO GRID):</span>
                  <div class="admin-chip-strip">
                    ${adminState.roster.map((drv, idx) => `<button type="button" class="admin-chip-btn" data-add-roster="${idx}">+ ${escapeHtml(drv.nickname)} (${escapeHtml(drv.primaryCar || '-')})</button>`).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="admin-score-table-wrap">
                <table class="admin-score-table">
                  <thead>
                    <tr>
                      <th style="width:62px;">POS</th>
                      <th>PILOTO</th>
                      <th>CLÃ / TAG</th>
                      <th>CARRO</th>
                      <th style="width:82px;">PONTOS F1</th>
                      <th style="width:74px;">TOTAL</th>
                      <th style="width:112px;">STATUS</th>
                      <th>NOTAS</th>
                      <th style="width:52px;">REM</th>
                    </tr>
                  </thead>
                  <tbody id="admScoreTableBody">
                    ${!gridRows.length ? '<tr><td colspan="9" class="roster-empty">Grid vazio. Clique em "+ ADICIONAR PILOTO" ou importe os pilotos inscritos acima.</td></tr>' : gridRows.map((row, idx) => `
                      <tr data-row-idx="${idx}">
                        <td><input class="admin-mini-input" data-field="position" type="number" min="1" max="999" value="${Number(row.position || (idx + 1))}"></td>
                        <td><input class="admin-mini-input" data-field="driverNick" type="text" maxlength="60" value="${escapeHtml(row.driverNick)}"></td>
                        <td><input class="admin-mini-input" data-field="teamOrClan" type="text" maxlength="60" value="${escapeHtml(row.teamOrClan)}"></td>
                        <td><input class="admin-mini-input" data-field="primaryCar" list="adminCarsList" type="text" maxlength="60" value="${escapeHtml(row.primaryCar)}"></td>
                        <td><input class="admin-mini-input" data-field="points" type="number" value="${Number(row.points || 0)}" readonly></td>
                        <td><strong class="adm-row-total" style="color:#39ff14;">${Number(row.points || 0)}</strong></td>
                        <td>
                          <select class="admin-mini-input" data-field="status">
                            <option value="FINISHED" ${row.status === 'FINISHED' ? 'selected' : ''}>FINISHED</option>
                            <option value="DNF" ${row.status === 'DNF' ? 'selected' : ''}>DNF</option>
                            <option value="DQ" ${row.status === 'DQ' ? 'selected' : ''}>DQ</option>
                            <option value="DNS" ${row.status === 'DNS' ? 'selected' : ''}>DNS</option>
                          </select>
                        </td>
                        <td><input class="admin-mini-input" data-field="notes" type="text" maxlength="200" value="${escapeHtml(row.notes)}"></td>
                        <td><button type="button" class="admin-btn-sm danger" data-remove-row="${idx}">✕</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:10px;">
                <button type="button" id="admSaveScoresBtn" class="submit-btn">SALVAR PONTUAÇÕES NA PLANILHA &amp; ATUALIZAR TABELA &gt;&gt;&gt;</button>
              </div>
            </div>
          </section>

          <section class="hud-card" style="margin-top:20px;">
            <div class="hud-card-header"><span class="hud-header-accent">LIVE STANDINGS //</span> CLASSIFICAÇÃO GERAL ATUAL (${(adminState.league.standings || []).length} PILOTOS)</div>
            <div class="hud-card-body">
              <div class="roster-table-wrap">
                <table class="roster-table">
                  <thead><tr><th>#</th><th>PILOTO</th><th>CLÃ</th><th>CORRIDAS</th><th>VITÓRIAS / PÓDIOS</th><th>TOTAL PTS</th></tr></thead>
                  <tbody>
                    ${!(adminState.league.standings || []).length ? '<tr><td colspan="6" class="roster-empty">No standings saved yet.</td></tr>' : (adminState.league.standings || []).map(s => `
                      <tr>
                        <td>#${Number(s.rank)}</td>
                        <td><strong>${escapeHtml(s.driverNick)}</strong></td>
                        <td>${escapeHtml(s.teamOrClan || '-')}</td>
                        <td>${Number(s.roundsRaced || 0)}</td>
                        <td>${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</td>
                        <td><strong style="color:#39ff14;">${Number(s.totalPoints || 0)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        `;
      }

      function renderAdminBooksTab() {
        const bookKey = adminState.selectedBookKey;
        const entries = (adminState.books.entries || []).filter(e => e.bookKey === bookKey);
        const nextCh = entries.length ? (Math.max(...entries.map(e => Number(e.chapterNum || 0))) + 1) : 1;
        return `
          <div class="admin-grid-2">
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">PAST WINNERS //</span> ADD OR EDIT SEASON WINNER</div>
              <div class="hud-card-body">
                <form id="admBookForm" class="admin-form-stack">
                  <input type="hidden" id="admBookEntryId" value="">
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookSelect">COMPETITION</label>
                      <select class="admin-select" id="admBookSelect">
                        <option value="bayview" ${bookKey === 'bayview' ? 'selected' : ''}>GOAT CUP - BAYVIEW // PAST WINNERS</option>
                        <option value="rockport" ${bookKey === 'rockport' ? 'selected' : ''}>GOAT CUP - ROCKPORT // PAST WINNERS</option>
                        <option value="khandestine" ${bookKey === 'khandestine' ? 'selected' : ''}>KHANDESTINE LEAGUE // PAST WINNERS</option>
                        <option value="peak-squad" ${bookKey === 'peak-squad' ? 'selected' : ''}>PEAK SQUAD // WINNERS</option>
                      </select>
                    </div>
                    <div>
                      <label class="admin-label" for="admBookChapterNum">SEASON (#)</label>
                      <input class="admin-input" id="admBookChapterNum" type="number" min="1" max="999" value="${nextCh}" required>
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admBookTitle">TITLE / EDITION *</label>
                    <input class="admin-input" id="admBookTitle" type="text" maxlength="140" required placeholder="Ex: Season 1 Champion">
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookDriver">WINNER NICKNAME *</label>
                      <input class="admin-input" id="admBookDriver" type="text" maxlength="60" placeholder="Winner nickname">
                    </div>
                    <div>
                      <label class="admin-label" for="admBookVehicle">WINNING CAR</label>
                      <input class="admin-input" id="admBookVehicle" list="adminCarsList" type="text" maxlength="80" placeholder="Nissan Skyline GT-R R34">
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookRecord">PRIZE / RESULT</label>
                      <input class="admin-input" id="admBookRecord" type="text" maxlength="100" placeholder="1,000,000 COIN + 1x DVD">
                    </div>
                    <div>
                      <label class="admin-label" for="admBookSeason">SEASON LABEL</label>
                      <input class="admin-input" id="admBookSeason" type="text" maxlength="40" value="Season ${nextCh}">
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admBookStory">NOTES (OPTIONAL)</label>
                    <textarea class="admin-textarea" id="admBookStory" placeholder="Optional short note about the final match or season..."></textarea>
                  </div>
                  <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="submit" id="admSaveBookBtn" class="submit-btn" style="flex:1;">SAVE WINNER &gt;&gt;&gt;</button>
                    <button type="button" id="admResetBookBtn" class="admin-btn-sm">CLEAR</button>
                  </div>
                </form>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">SAVED //</span> PAST WINNERS (${entries.length})</div>
              <div class="hud-card-body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                  <a class="nav-pill" href="${linkBase}past-winners/${bookKey}/">OPEN PAST WINNERS &gt;&gt;&gt;</a>
                </div>
                ${!entries.length ? '<div class="roster-empty">No past winners saved yet for this competition.</div>' : `
                  <div style="display:flex;flex-direction:column;gap:10px;">
                    ${entries.map(en => `
                      <article class="book-chapter-card is-live-entry" style="padding:14px;">
                        <div class="book-chapter-top">
                          <span class="book-chapter-num">${escapeHtml(en.season || ('Season ' + Number(en.chapterNum || 1)))}</span>
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="admin-btn-sm" data-edit-book="${escapeHtml(en.entryId)}">EDIT</button>
                            <button type="button" class="admin-btn-sm danger" data-del-book="${escapeHtml(en.entryId)}">DELETE</button>
                          </div>
                        </div>
                        <h3 class="book-chapter-title" style="font-size:0.94rem;">${escapeHtml(en.driverNick || en.title)}</h3>
                        <div class="book-meta-pills">
                          ${en.vehicle ? `<span class="book-meta-pill">${escapeHtml(en.vehicle)}</span>` : ''}
                          ${en.recordStat ? `<span class="book-meta-pill record">${escapeHtml(en.recordStat)}</span>` : ''}
                        </div>
                        ${en.story ? `<p class="book-chapter-story" style="font-size:0.82rem;">${escapeHtml(en.story)}</p>` : ''}
                      </article>
                    `).join('')}
                  </div>
                `}
              </div>
            </section>
          </div>
        `;
      }

      function renderAdminDvdsTab() {
        const list = Array.isArray(adminState.dvds) ? adminState.dvds : (cfg.DVDS || []);
        return `
          <section class="hud-card">
            <div class="hud-card-header"><span class="hud-header-accent">DVD STUDIO //</span> FULL PAGE CONTENT CONTROL</div>
            <div class="hud-card-body">
              <form id="admDvdsForm" class="admin-form-stack">
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
                  ${list.map((d, idx) => {
                    const yId = typeof extractYouTubeId === 'function' ? extractYouTubeId(d.youtubeUrl || '') : '';
                    return `
                      <div class="book-chapter-card is-live-entry" style="padding:14px;gap:8px;">
                        <div class="book-chapter-top">
                          <span class="book-chapter-num">VOLUME ${escapeHtml(d.edition || ('#00' + (idx + 1)))}</span><button type="button" class="admin-btn-sm danger" data-dvd-remove="${idx}">REMOVE</button>
                          <span class="book-chapter-season">${yId ? ('YT ID: ' + escapeHtml(yId)) : 'NO VIDEO ID'}</span>
                        </div>
                        <div><label class="admin-label" for="admDvdEdition_${idx}">EDITION LABEL</label><input class="admin-input" id="admDvdEdition_${idx}" type="text" maxlength="40" value="${escapeHtml(d.edition || ('#00' + (idx + 1)))}"></div>
                        <div>
                          <label class="admin-label" for="admDvdTitle_${idx}">TITLE</label>
                          <input class="admin-input" id="admDvdTitle_${idx}" type="text" maxlength="80" value="${escapeHtml(d.title || ('DVD VOLUME ' + (d.edition || ('#00' + (idx + 1)))))}">
                        </div>
                        <div>
                          <label class="admin-label" for="admDvdStatus_${idx}">OUTER STATUS / BADGE TEXT</label>
                          <input class="admin-input" id="admDvdStatus_${idx}" type="text" maxlength="40" value="${escapeHtml(d.status || 'WATCH NOW')}">
                        </div>
                        <div><label class="admin-label" for="admDvdSoon_${idx}">COMING SOON / OUT SOON TEXT</label><input class="admin-input" id="admDvdSoon_${idx}" type="text" maxlength="48" value="${escapeHtml(d.comingSoonText || d.status || 'COMING SOON')}"></div>
                        <div><label class="admin-label" for="admDvdCta_${idx}">CARD ACTION TEXT</label><input class="admin-input" id="admDvdCta_${idx}" type="text" maxlength="56" value="${escapeHtml(d.ctaText || 'OPEN EDITION >>>')}"></div>
                        <div><label class="admin-label" for="admDvdAlt_${idx}">COVER ACCESSIBILITY TEXT</label><input class="admin-input" id="admDvdAlt_${idx}" type="text" maxlength="100" value="${escapeHtml(d.alt || ('DVD ' + (d.edition || 'volume')))}"></div>
                        <div><label class="admin-label" for="admDvdCover_${idx}">COVER IMAGE URL</label><input class="admin-input" id="admDvdCover_${idx}" type="url" value="${escapeHtml(d.cover || '')}" placeholder="https://... or assets/cover.jpg"></div>
                        <div><label class="admin-label" for="admDvdCoverFile_${idx}">UPLOAD COVER IMAGE</label><input class="admin-input" id="admDvdCoverFile_${idx}" type="file" accept="image/png,image/jpeg,image/webp,image/avif" data-dvd-cover-upload="${idx}"><small>${d.coverMediaKey ? 'Online cover image saved' : 'Upload replaces the cover after Save'}</small></div>
                        <div>
                          <label class="admin-label" for="admDvdUrl_${idx}">YOUTUBE VIDEO / EMBED LINK</label>
                          <input class="admin-input" id="admDvdUrl_${idx}" type="url" maxlength="500" placeholder="https://www.youtube.com/watch?v=..." value="${escapeHtml(d.youtubeUrl || '')}">
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px;">
                  <button type="button" id="admAddDvdBtn" class="social-btn-secondary">ADD DVD EDITION +</button>
                  <button type="submit" id="admSaveDvdsBtn" class="submit-btn">SAVE ALL DVD CONTENT &gt;&gt;&gt;</button>
                  <a class="nav-pill" href="${linkBase}dvds/">OPEN DVDS PAGE &gt;&gt;&gt;</a>
                </div>
              </form>
            </div>
          </section>
        `;
      }

      function wireAdminTabEvents(rounds, selectedRound, pointSystems) {
        wsRoot.querySelectorAll('[data-adm-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            adminState.activeTab = btn.dataset.admTab;
            if (adminState.activeTab === 'save-codes') window.history.replaceState(null, '', '#save-codes');
            renderAdminView();
          });
        });

        if (adminState.activeTab === 'save-codes') {
          const createBtn = document.getElementById('admCreateSaveCodesBtn');
          const refreshBtn = document.getElementById('admRefreshSaveCodesBtn');
          if (!adminState.saveRewardCodesLoaded && !adminState.saveRewardCodesLoading) loadAdminSaveRewardCodes();
          if (refreshBtn) refreshBtn.addEventListener('click', () => {
            adminState.saveRewardCodesLoaded = false;
            loadAdminSaveRewardCodes();
          });
          if (createBtn) createBtn.addEventListener('click', async () => {
            const count = Math.max(1, Math.min(100, Math.floor(Number((document.getElementById('admSaveCodeCount') || {}).value || 1))));
            createBtn.disabled = true;
            createBtn.textContent = 'GENERATING...';
            try {
              const result = await apiPostAction({ action:'createSaveRewardCodes', sessionToken:vaultState.sessionToken, count:count });
              if (!result || !result.ok || !Array.isArray(result.codes)) throw new Error((result && result.error) || 'Could not generate save reward codes.');
              adminState.saveRewardCodes = result.codes;
              adminState.saveRewardCodesLoaded = true;
              adminState.saveRewardCodesNotice = { type:'success', text:`${Array.isArray(result.created) ? result.created.length : count} reward code(s) generated. Copy each available code for its racer.` };
              renderAdminView();
            } catch (error) {
              createBtn.disabled = false;
              createBtn.textContent = 'GENERATE CODES >>>';
              adminState.saveRewardCodesNotice = { type:'error', text:error.message || 'Could not generate save reward codes.' };
              setAdminStatus('error', error.message || 'Could not generate save reward codes.');
            }
          });
          wsRoot.querySelectorAll('[data-save-code-copy]').forEach(button => button.addEventListener('click', async () => {
            const code = button.dataset.saveCodeCopy || '';
            try {
              await navigator.clipboard.writeText(code);
              button.textContent = 'COPIED';
              setTimeout(() => { if (button.isConnected) button.textContent = 'COPY'; }, 1200);
            } catch (_) {
              setAdminStatus('error', 'Clipboard access was denied. Select and copy the code from the list.');
            }
          }));
        }

        if (adminState.activeTab === 'registrations') {
          const eventSelect = document.getElementById('admRegEvent');
          const seasonSelect = document.getElementById('admRegSeason');
          if (eventSelect) eventSelect.addEventListener('change', () => loadAdminRegistrations(eventSelect.value));
          if (seasonSelect) seasonSelect.addEventListener('change', () => loadAdminRegistrations(adminState.registrations.event, Number(seasonSelect.value)));
          wsRoot.querySelectorAll('[data-reg-delete]').forEach(btn => btn.addEventListener('click', async () => {
            const entry = adminState.registrations.entries[Number(btn.dataset.regDelete)];
            if (!entry) return;
            btn.disabled = true;
            btn.textContent = 'APAGANDO...';
            try {
              const result = await apiPostAction({ action: 'deleteRaceEntry', sessionToken: vaultState.sessionToken, event: adminState.registrations.event, season: adminState.registrations.season, nickname: entry.nickname });
              if (!result || !result.ok) {
                btn.disabled = false;
                btn.textContent = 'APAGAR';
                setAdminStatus('error', (result && result.error) || 'Não foi possível apagar a inscrição.');
                return;
              }
              adminState.registrations = { event: result.event, season: Number(result.selectedSeason || adminState.registrations.season), availableSeasons: result.availableSeasons || adminState.registrations.availableSeasons, entries: result.entries || [] };
              renderAdminView();
              setAdminStatus('success', 'Inscrição de ' + entry.nickname + ' apagada.');
            } catch (err) {
              btn.disabled = false;
              btn.textContent = 'APAGAR';
              setAdminStatus('error', 'Falha de rede ao apagar inscrição.');
            }
          }));
        }

        if (adminState.activeTab === 'crews') {
          wsRoot.querySelectorAll('[data-save-crew-logo]').forEach(btn => btn.addEventListener('click', async () => {
            const crew = adminState.crews[Number(btn.dataset.saveCrewLogo)];
            const input = wsRoot.querySelector(`[data-crew-logo-url="${btn.dataset.saveCrewLogo}"]`);
            if (!crew || !input) return;
            btn.disabled = true;
            try {
              const result = await apiPostAction({ action:'saveCrewLogo', sessionToken:vaultState.sessionToken, crewId:crew.crewId, logoUrl:input.value.trim() });
              if (!result || !result.ok) { setAdminStatus('error', result && result.error || 'Could not save crew logo.'); return; }
              crew.logoUrl = result.logoUrl;
              renderAdminView();
              setAdminStatus('success', 'Crew logo saved.');
            } catch (err) {
              setAdminStatus('error', 'Network error saving crew logo.');
            } finally { btn.disabled = false; }
          }));
        }

        if (adminState.activeTab === 'rounds') {
          const saveSeasonBtn = document.getElementById('admSaveSeasonBtn');
          if (saveSeasonBtn) {
            saveSeasonBtn.addEventListener('click', async () => {
              const sVal = Math.max(1, Math.floor(Number((document.getElementById('admLeagueSeasonInput') || {}).value || 1)));
              saveSeasonBtn.disabled = true;
              saveSeasonBtn.textContent = 'SAVING...';
              try {
                const res = await apiPostAction({
                  action: 'saveEventSeason',
                  sessionToken: vaultState.sessionToken,
                  event: 'league2027',
                  season: sVal
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to update Khandestine season.');
                  return;
                }
                adminState.league.leagueSeason = res.leagueSeason || sVal;
                setAdminStatus('success', 'Khandestine League active season updated to Season ' + adminState.league.leagueSeason + '.');
                renderAdminView();
              } catch (err) {
                setAdminStatus('error', 'Network error updating Khandestine season.');
              } finally {
                if (document.body.contains(saveSeasonBtn)) {
                  saveSeasonBtn.disabled = false;
                  saveSeasonBtn.textContent = 'SAVE SEASON';
                }
              }
            });
          }

          wsRoot.querySelectorAll('[data-pick-khan]').forEach(btn => {
            btn.addEventListener('click', () => {
              const kEl = document.getElementById('admKhanLocation');
              if (kEl) kEl.value = btn.dataset.pickKhan;
            });
          });

          const resetBtn = document.getElementById('admResetRoundBtn');
          if (resetBtn) resetBtn.addEventListener('click', () => renderAdminView());

          const rForm = document.getElementById('admRoundForm');
          if (rForm) {
            rForm.addEventListener('submit', async e => {
              e.preventDefault();
              const btn = document.getElementById('admSaveRoundBtn');
              btn.disabled = true;
              btn.textContent = 'SAVING ROUND...';
              try {
                const res = await apiPostAction({
                  action: 'saveLeagueRound',
                  sessionToken: vaultState.sessionToken,
                  roundId: document.getElementById('admRoundId').value.trim(),
                  roundNum: Number(document.getElementById('admRoundNum').value || 1),
                  totalParticipants: Number(document.getElementById('admTotalParticipants').value || 0),
                  title: document.getElementById('admRoundTitle').value.trim(),
                  khanLocation: document.getElementById('admKhanLocation').value.trim(),
                  raceDate: document.getElementById('admRaceDate').value.trim(),
                  status: document.getElementById('admRoundStatus').value,
                  season: document.getElementById('admRoundSeason').value.trim(),
                  format: document.getElementById('admRoundFormat').value.trim(),
                  notes: document.getElementById('admRoundNotes').value.trim()
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save race round.');
                  return;
                }
                adminState.league = res;
                adminState.selectedRoundId = res.savedRoundId || adminState.selectedRoundId;
                syncScoreRowsForSelectedRound();
                renderAdminView();
                setAdminStatus('success', 'Race round saved cleanly to Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving race round.');
              } finally {
                if (document.body.contains(btn)) {
                  btn.disabled = false;
                  btn.textContent = 'SALVAR RODADA >>>';
                }
              }
            });
          }

          wsRoot.querySelectorAll('[data-edit-round]').forEach(btn => {
            btn.addEventListener('click', () => {
              const rnd = rounds.find(r => r.roundId === btn.dataset.editRound);
              if (!rnd) return;
              document.getElementById('admRoundId').value = rnd.roundId;
              document.getElementById('admRoundNum').value = rnd.roundNum;
              document.getElementById('admTotalParticipants').value = rnd.totalParticipants;
              document.getElementById('admRoundTitle').value = rnd.title;
              document.getElementById('admKhanLocation').value = rnd.khanLocation;
              document.getElementById('admRaceDate').value = rnd.raceDate;
              document.getElementById('admRoundStatus').value = rnd.status || 'SCHEDULED';
              document.getElementById('admRoundSeason').value = rnd.season || 'SEASON 2027';
              document.getElementById('admRoundFormat').value = rnd.format || 'POINTS // KHAN';
              document.getElementById('admRoundNotes').value = rnd.notes || '';
              document.getElementById('admSaveRoundBtn').textContent = 'ATUALIZAR RODADA R' + rnd.roundNum + ' >>>';
              window.scrollTo({ top: 320, behavior: 'smooth' });
            });
          });

          wsRoot.querySelectorAll('[data-score-round]').forEach(btn => {
            btn.addEventListener('click', () => {
              adminState.selectedRoundId = btn.dataset.scoreRound;
              syncScoreRowsForSelectedRound();
              adminState.activeTab = 'scores';
              renderAdminView();
            });
          });

          wsRoot.querySelectorAll('[data-del-round]').forEach(btn => {
            btn.addEventListener('click', async () => {
              if (!window.confirm('Excluir esta rodada e todas as pontuações lançadas nela?')) return;
              try {
                const res = await apiPostAction({
                  action: 'deleteLeagueRound',
                  sessionToken: vaultState.sessionToken,
                  roundId: btn.dataset.delRound
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to delete round.');
                  return;
                }
                adminState.league = res;
                if (adminState.selectedRoundId === btn.dataset.delRound) {
                  adminState.selectedRoundId = (res.rounds && res.rounds[0]) ? res.rounds[0].roundId : '';
                  syncScoreRowsForSelectedRound();
                }
                renderAdminView();
                setAdminStatus('success', 'Round deleted from Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error deleting round.');
              }
            });
          });
        }

        if (adminState.activeTab === 'scores' && rounds.length) {
          const selRound = document.getElementById('admSelectRound');
          if (selRound) {
            selRound.addEventListener('change', () => {
              adminState.selectedRoundId = selRound.value;
              syncScoreRowsForSelectedRound();
              renderAdminView();
            });
          }

          const tbody = document.getElementById('admScoreTableBody');
          if (tbody) {
            tbody.addEventListener('input', e => {
              const tr = e.target.closest('tr[data-row-idx]');
              if (!tr) return;
              const idx = Number(tr.dataset.rowIdx);
              const field = e.target.dataset.field;
              if (!field || !adminState.scoreRows[idx]) return;
              const val = e.target.value;
              adminState.scoreRows[idx][field] = (field === 'position' || field === 'points' || field === 'bonusPoints') ? Number(val || 0) : val;
              if (field === 'position') {
                const f1Table = [25,18,15,12,10,8,6,4,2,1];
                adminState.scoreRows[idx].points = Number(val) >= 1 && Number(val) <= 10 ? f1Table[Number(val)-1] : 0;
                adminState.scoreRows[idx].bonusPoints = 0;
                const pointsInput = tr.querySelector('[data-field="points"]');
                if (pointsInput) pointsInput.value = String(adminState.scoreRows[idx].points);
              }
              if (field === 'points' || field === 'bonusPoints' || field === 'position') {
                const totalCell = tr.querySelector('.adm-row-total');
                if (totalCell) totalCell.textContent = String(Number(adminState.scoreRows[idx].points || 0));
              }
            });
            tbody.addEventListener('change', e => {
              const tr = e.target.closest('tr[data-row-idx]');
              if (!tr) return;
              const idx = Number(tr.dataset.rowIdx);
              const field = e.target.dataset.field;
              if (field === 'status' && adminState.scoreRows[idx]) {
                adminState.scoreRows[idx].status = e.target.value;
              }
            });
          }

          wsRoot.querySelectorAll('[data-remove-row]').forEach(btn => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.dataset.removeRow);
              adminState.scoreRows.splice(idx, 1);
              renderAdminView();
            });
          });

          const addRowBtn = document.getElementById('admAddScoreRow');
          if (addRowBtn) {
            addRowBtn.addEventListener('click', () => {
              const nextPos = adminState.scoreRows.length + 1;
              adminState.scoreRows.push({
                position: nextPos,
                driverNick: '',
                teamOrClan: '',
                primaryCar: '',
                points: 0,
                bonusPoints: 0,
                status: 'FINISHED',
                notes: ''
              });
              renderAdminView();
            });
          }

          wsRoot.querySelectorAll('[data-add-roster]').forEach(btn => {
            btn.addEventListener('click', () => {
              const drv = adminState.roster[Number(btn.dataset.addRoster)];
              if (!drv) return;
              if (adminState.scoreRows.some(r => r.driverNick.trim().toLowerCase() === drv.nickname.trim().toLowerCase())) {
                setAdminStatus('info', drv.nickname + ' already on this grid.');
                return;
              }
              adminState.scoreRows.push({
                position: adminState.scoreRows.length + 1,
                driverNick: drv.nickname,
                teamOrClan: 'SOLO',
                primaryCar: drv.primaryCar || '',
                points: 0,
                bonusPoints: 0,
                status: 'FINISHED',
                notes: ''
              });
              renderAdminView();
            });
          });

          const importAllBtn = document.getElementById('admImportRoster');
          if (importAllBtn) {
            importAllBtn.addEventListener('click', () => {
              const existing = new Set(adminState.scoreRows.map(r => r.driverNick.trim().toLowerCase()));
              let added = 0;
              adminState.roster.forEach(drv => {
                if (!existing.has(drv.nickname.trim().toLowerCase())) {
                  adminState.scoreRows.push({
                    position: adminState.scoreRows.length + 1,
                    driverNick: drv.nickname,
                    teamOrClan: 'SOLO',
                    primaryCar: drv.primaryCar || '',
                    points: 0,
                    bonusPoints: 0,
                    status: 'FINISHED',
                    notes: ''
                  });
                  added++;
                }
              });
              renderAdminView();
              setAdminStatus('info', added ? (added + ' drivers imported onto grid.') : 'All registered drivers are already in the grid.');
            });
          }

          const sortBtn = document.getElementById('admSortGridPos');
          if (sortBtn) {
            sortBtn.addEventListener('click', () => {
              adminState.scoreRows.sort((a, b) => (Number(a.position) || 999) - (Number(b.position) || 999));
              renderAdminView();
            });
          }

          const syncCountBtn = document.getElementById('admSyncGridParticipants');
          if (syncCountBtn) {
            syncCountBtn.addEventListener('click', () => {
              const tpEl = document.getElementById('admScoreParticipants');
              if (tpEl) tpEl.value = String(adminState.scoreRows.length);
            });
          }

          const presetBtn = document.getElementById('admApplyPointsPreset');
          if (presetBtn) {
            presetBtn.addEventListener('click', () => {
              const sysId = document.getElementById('admPointsPresetSel').value;
              const sys = pointSystems.find(s => s.id === sysId) || pointSystems[0];
              if (!sys) return;
              adminState.scoreRows.forEach(r => {
                const pos = Number(r.position || 0);
                if (r.status === 'DNF' || r.status === 'DQ' || r.status === 'DNS') {
                  r.points = 0;
                } else if (pos >= 1 && pos <= sys.table.length) {
                  r.points = sys.table[pos - 1];
                } else {
                  r.points = 0;
                }
              });
              renderAdminView();
              setAdminStatus('info', 'Applied "' + sys.label + '" points based on current positions.');
            });
          }

          const saveScoresBtn = document.getElementById('admSaveScoresBtn');
          if (saveScoresBtn) {
            saveScoresBtn.addEventListener('click', async () => {
              const validRows = adminState.scoreRows.filter(r => String(r.driverNick || '').trim().length > 0);
              const totalParticipantsVal = Number(document.getElementById('admScoreParticipants').value || validRows.length);
              saveScoresBtn.disabled = true;
              saveScoresBtn.textContent = 'SAVING GRID & UPDATING STANDINGS...';
              try {
                const res = await apiPostAction({
                  action: 'saveLeagueRoundResults',
                  sessionToken: vaultState.sessionToken,
                  roundId: adminState.selectedRoundId,
                  totalParticipants: totalParticipantsVal,
                  results: validRows
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save round scores.');
                  return;
                }
                adminState.league = res;
                syncScoreRowsForSelectedRound();
                renderAdminView();
                setAdminStatus('success', 'Saved ' + validRows.length + ' driver scores! Standings updated live.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving race scores.');
              } finally {
                if (document.body.contains(saveScoresBtn)) {
                  saveScoresBtn.disabled = false;
                  saveScoresBtn.textContent = 'SALVAR PONTUAÇÕES NA PLANILHA & ATUALIZAR TABELA >>>';
                }
              }
            });
          }
        }

        if (adminState.activeTab === 'books') {
          const bSel = document.getElementById('admBookSelect');
          if (bSel) {
            bSel.addEventListener('change', () => {
              adminState.selectedBookKey = bSel.value;
              renderAdminView();
            });
          }

          const resetBookBtn = document.getElementById('admResetBookBtn');
          if (resetBookBtn) resetBookBtn.addEventListener('click', () => renderAdminView());

          const bookForm = document.getElementById('admBookForm');
          if (bookForm) {
            bookForm.addEventListener('submit', async e => {
              e.preventDefault();
              const btn = document.getElementById('admSaveBookBtn');
              btn.disabled = true;
              btn.textContent = 'SAVING...';
              try {
                const res = await apiPostAction({
                  action: 'saveInfamousEntry',
                  sessionToken: vaultState.sessionToken,
                  returnAll: true,
                  entryId: document.getElementById('admBookEntryId').value.trim(),
                  bookKey: document.getElementById('admBookSelect').value,
                  chapterNum: Number(document.getElementById('admBookChapterNum').value || 1),
                  title: document.getElementById('admBookTitle').value.trim(),
                  driverNick: document.getElementById('admBookDriver').value.trim(),
                  vehicle: document.getElementById('admBookVehicle').value.trim(),
                  recordStat: document.getElementById('admBookRecord').value.trim(),
                  season: document.getElementById('admBookSeason').value.trim(),
                  story: document.getElementById('admBookStory').value.trim()
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save chapter.');
                  return;
                }
                adminState.books = res;
                renderAdminView();
                setAdminStatus('success', 'Winner saved to Past Winners in Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving winner.');
              } finally {
                if (document.body.contains(btn)) {
                  btn.disabled = false;
                  btn.textContent = 'SAVE WINNER >>>';
                }
              }
            });
          }

          wsRoot.querySelectorAll('[data-edit-book]').forEach(btn => {
            btn.addEventListener('click', () => {
              const en = (adminState.books.entries || []).find(e => e.entryId === btn.dataset.editBook);
              if (!en) return;
              document.getElementById('admBookEntryId').value = en.entryId;
              document.getElementById('admBookSelect').value = en.bookKey;
              document.getElementById('admBookChapterNum').value = en.chapterNum;
              document.getElementById('admBookTitle').value = en.title;
              document.getElementById('admBookDriver').value = en.driverNick;
              document.getElementById('admBookVehicle').value = en.vehicle;
              document.getElementById('admBookRecord').value = en.recordStat;
              document.getElementById('admBookSeason').value = en.season || 'Season 1';
              document.getElementById('admBookStory').value = en.story;
              document.getElementById('admSaveBookBtn').textContent = 'UPDATE WINNER >>>';
              window.scrollTo({ top: 320, behavior: 'smooth' });
            });
          });

          wsRoot.querySelectorAll('[data-del-book]').forEach(btn => {
            btn.addEventListener('click', async () => {
              if (!window.confirm('Delete this winner entry?')) return;
              try {
                const res = await apiPostAction({
                  action: 'deleteInfamousEntry',
                  sessionToken: vaultState.sessionToken,
                  entryId: btn.dataset.delBook,
                  returnAll: true
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to delete winner.');
                  return;
                }
                adminState.books = res;
                renderAdminView();
                setAdminStatus('success', 'Winner removed from Past Winners sheet.');
              } catch (err) {
                setAdminStatus('error', 'Network error deleting winner.');
              }
            });
          });
        }

        if (adminState.activeTab === 'home-hero') {
          const form = document.getElementById('admHomeHeroForm');
          const preview = form && form.querySelector('.admin-home-hero-preview');
          const savedHeaderAssets = ((adminState.parallaxRig || {}).pageHeaders || {})[adminState.headerPage || 'home'] || {};
          const readHeaderCopyControls = () => ({
            upperText:(form.querySelector('[data-header-copy-text="upper"]') || {}).value || '',
            upperEnabled:Boolean((form.querySelector('[data-header-copy-enabled="upper"]') || {}).checked),
            lowerText:(form.querySelector('[data-header-copy-text="lower"]') || {}).value || '',
            lowerEnabled:Boolean((form.querySelector('[data-header-copy-enabled="lower"]') || {}).checked),
            upperX:Number((form.querySelector('[data-header-copy-position="upperX"]') || {}).value ?? 50),
            upperY:Number((form.querySelector('[data-header-copy-position="upperY"]') || {}).value ?? 10),
            lowerX:Number((form.querySelector('[data-header-copy-position="lowerX"]') || {}).value ?? 50),
            lowerY:Number((form.querySelector('[data-header-copy-position="lowerY"]') || {}).value ?? 92)
          });
          const applyHeaderCopyPosition = (node,key,config) => {
            if (!node) return;
            const defaults = { upperX:50, upperY:10, lowerX:50, lowerY:92 };
            const read = (name) => {
              const raw = config[name];
              const value = raw === undefined || raw === null || raw === '' ? defaults[name] : Number(raw);
              return Number.isFinite(value) ? Math.max(0,Math.min(100,value)) : defaults[name];
            };
            node.dataset.headerCopyPositioned = 'true';
            node.style.setProperty('--header-copy-x', `${read(key+'X')}%`);
            node.style.setProperty('--header-copy-y', `${read(key+'Y')}%`);
          };
          const applyHeaderCopyPreview = config => {
            if (!preview || !config) return;
            const copy = preview.querySelector('.hero-copy');
            if (!copy) return;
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
              badge.hidden = !config.upperEnabled || !String(config.upperText || '').trim();
              applyHeaderCopyPosition(badge,'upper',config);
            }
            let tagline = copy.querySelector('.hero-sub');
            if (!tagline && config.lowerEnabled && String(config.lowerText || '').trim()) {
              tagline = document.createElement('p');
              tagline.className = 'hero-sub home-hero-sub-justified portal-page-tagline';
              copy.appendChild(tagline);
            }
            if (tagline) {
              tagline.classList.add('home-hero-sub-justified');
              tagline.classList.toggle('portal-page-tagline', adminState.headerPage !== 'home');
              tagline.textContent = String(config.lowerText || '');
              tagline.hidden = !config.lowerEnabled || !String(config.lowerText || '').trim();
              applyHeaderCopyPosition(tagline,'lower',config);
            }
          };
          const applyPreviewHeaderAssets = assets => {
            Object.entries(assets || {}).forEach(([layer,value]) => {
              if (!value || typeof value !== 'string' || value.startsWith('media:')) return;
              if (layer === 'wallpaper') preview.querySelectorAll('.home-hero-wallpaper,.hero-bg-art').forEach(node => { node.style.backgroundImage = `url("${value}")`; });
              else if (layer === 'smoke') preview.querySelectorAll('.home-smoke-emitter').forEach(node => { node.src = value; });
              else if (layer === 'hummer') preview.querySelectorAll('.home-hero-hummer').forEach(node => { node.src = value; });
              else if (layer === 'flag') preview.querySelectorAll('.home-hero-flag').forEach(node => { node.src = value; });
              else {
                const selector = { serpent:'[data-logo-part="serpent"]', cards:'.home-hero-logo-cards-image', skull:'[data-logo-part="skull"]', wordmark:'[data-logo-part="wordmark"]' }[layer];
                if (selector) preview.querySelectorAll(selector).forEach(node => { node.src = value; });
              }
            });
          };
          if (preview) {
            const inheritedHeaderAssets = ((adminState.parallaxRig || {}).pageHeaders || {}).home || {};
            const previewAssets = Object.assign({},inheritedHeaderAssets,savedHeaderAssets);
            const previewKeys = Object.values(previewAssets).filter(value => typeof value === 'string' && value.startsWith('media:')).map(value => value.slice(6));
            if (previewKeys.length) fetch(getApiUrl() + '?action=magazineMedia&keys=' + encodeURIComponent(previewKeys.join(',')) + '&_=' + Date.now(), { cache:'no-store' }).then(response => response.json()).then(result => {
              if (!result || !result.ok || !result.media || !document.body.contains(preview)) return;
              const resolved = Object.fromEntries(Object.entries(previewAssets).map(([key,value]) => [key, typeof value === 'string' && value.startsWith('media:') ? result.media[value.slice(6)] : value]));
              applyPreviewHeaderAssets(resolved);
            }).catch(() => {});
            else applyPreviewHeaderAssets(previewAssets);
            applyHeaderCopyPreview(readHeaderCopyControls());
          }
          const readHomeHeroControls = () => {
            const next = normalizeHomeHeroConfig(adminState.homeHero);
            form.querySelectorAll('[data-home-hero-setting]').forEach(input => {
              const parts = input.dataset.homeHeroSetting.split('.');
              let target = next;
              for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
              target[parts[parts.length - 1]] = Number(input.value);
            });
            window.WotanAdminHomeHeroDraft = next;
            return next;
          };
          const setHeaderCopySaveStatus = (message,state) => {
            const status = form.querySelector('[data-header-copy-save-status]');
            if (!status) return;
            status.textContent = message;
            status.dataset.state = state || 'info';
          };
          const persistHeaderCopy = async (targetPage,copy) => {
            const previousRig = adminState.parallaxRig || {};
            const payload = Object.assign({},previousRig,{cacheRevision:Date.now()});
            payload.pageHeaders = Object.assign({},payload.pageHeaders || {},{
              [targetPage]:snapshotPageHeaderConfig(payload,targetPage,copy)
            });
            const saved = await apiPostAction({action:'saveParallaxRig',sessionToken:vaultState.sessionToken,parallaxRig:payload});
            if (!saved || !saved.ok) throw new Error((saved && saved.error) || 'Header text positions could not be saved.');
            const response = await fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(),{cache:'no-store'});
            const verified = await response.json();
            const verifiedRig = verified && verified.ok && verified.parallaxRig;
            const verifiedCopy = verifiedRig && verifiedRig.pageHeaders && verifiedRig.pageHeaders[targetPage];
            const keys = ['upperText','upperEnabled','upperX','upperY','lowerText','lowerEnabled','lowerX','lowerY'];
            const sameValue = key => {
              const expected = copy[key];
              const actual = verifiedCopy && verifiedCopy[key];
              if (key.endsWith('Enabled')) return Boolean(actual) === Boolean(expected);
              if (key.endsWith('X') || key.endsWith('Y')) return Number(actual) === Number(expected);
              return String(actual == null ? '' : actual) === String(expected == null ? '' : expected);
            };
            if (!response.ok || !verifiedRig || !verifiedCopy || keys.some(key => !sameValue(key))) {
              throw new Error('The saved X/Y positions were not returned by the server; the public header was not updated.');
            }
            adminState.parallaxRig = verifiedRig;
            adminState.parallaxRigLoaded = true;
            if (window.WotanCacheParallaxRigConfig) window.WotanCacheParallaxRigConfig(verifiedRig);
            publishCanvasRigDraft(verifiedRig);
            return verifiedRig;
          };
          const enqueueHeaderCopySave = (targetPage,copy) => {
            const previous = adminState.headerCopySaveQueue || Promise.resolve();
            const task = previous.catch(() => {}).then(() => persistHeaderCopy(targetPage,copy));
            adminState.headerCopySaveQueue = task;
            return task;
          };
          const scheduleHeaderCopySave = (copy,immediate) => {
            const targetPage = adminState.headerPage || 'home';
            const snapshot = Object.assign({},copy);
            if (adminState.headerCopySaveTimer) clearTimeout(adminState.headerCopySaveTimer);
            adminState.headerCopySaveTimer = null;
            if (immediate) {
              setHeaderCopySaveStatus('Saving and verifying this page…','saving');
              return enqueueHeaderCopySave(targetPage,snapshot).then(() => {
                if (adminState.headerPage === targetPage && document.body.contains(form)) setHeaderCopySaveStatus('Saved and verified for this page.','saved');
              }).catch(error => {
                if (adminState.headerPage === targetPage && document.body.contains(form)) {
                  const details = formatAdminError(error, 'Header text auto-save failed.');
                  setHeaderCopySaveStatus(details, 'error');
                  setAdminStatus('error', details);
                }
              });
            }
            setHeaderCopySaveStatus('Preview updated • saving this page…','saving');
            adminState.headerCopySaveTimer = setTimeout(() => {
              adminState.headerCopySaveTimer = null;
              enqueueHeaderCopySave(targetPage,snapshot).then(() => {
                if (adminState.headerPage === targetPage && document.body.contains(form)) setHeaderCopySaveStatus('Saved and verified for this page.','saved');
              }).catch(error => {
                if (adminState.headerPage === targetPage && document.body.contains(form)) {
                  const details = formatAdminError(error, 'Header text auto-save failed.');
                  setHeaderCopySaveStatus(details, 'error');
                  setAdminStatus('error', details);
                }
              });
            },650);
          };
          form.querySelectorAll('[data-header-copy-text],[data-header-copy-enabled]').forEach(control => {
            control.addEventListener('input', () => {
              const copy = readHeaderCopyControls();
              adminState.pageHeaderTextDraft[adminState.headerPage || 'home'] = copy;
              applyHeaderCopyPreview(copy);
              scheduleHeaderCopySave(copy,false);
            });
            control.addEventListener('change', () => {
              const copy = readHeaderCopyControls();
              adminState.pageHeaderTextDraft[adminState.headerPage || 'home'] = copy;
              applyHeaderCopyPreview(copy);
              scheduleHeaderCopySave(copy,true);
            });
          });
          form.querySelectorAll('[data-header-copy-position]').forEach(control => control.addEventListener('input', () => {
            const key = control.dataset.headerCopyPosition;
            const value = Math.max(0,Math.min(100,Number(control.value)));
            if (!Number.isFinite(value)) return;
            form.querySelectorAll(`[data-header-copy-position="${key}"]`).forEach(pair => { pair.value = String(value); });
            const copy = readHeaderCopyControls();
            adminState.pageHeaderTextDraft[adminState.headerPage || 'home'] = copy;
            applyHeaderCopyPreview(copy);
            scheduleHeaderCopySave(copy,false);
          }));
          form.querySelectorAll('[data-header-copy-clear]').forEach(button => button.addEventListener('click', () => {
            const key = button.dataset.headerCopyClear;
            const input = form.querySelector(`[data-header-copy-text="${key}"]`);
            const enabled = form.querySelector(`[data-header-copy-enabled="${key}"]`);
            if (input) input.value = '';
            if (enabled) enabled.checked = false;
            const copy = readHeaderCopyControls();
            adminState.pageHeaderTextDraft[adminState.headerPage || 'home'] = copy;
            applyHeaderCopyPreview(copy);
            scheduleHeaderCopySave(copy,true);
          }));
          form.querySelectorAll('[data-header-asset]').forEach(input => input.addEventListener('change', async () => {
            const file = input.files && input.files[0];
            if (!file) return;
            if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) { setAdminStatus('error', 'Choose a PNG, JPEG, WebP or AVIF image.'); input.value = ''; return; }
            input.disabled = true;
            setAdminStatus('info', 'Uploading selected header layer and refreshing the shared cache...');
            try {
              const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error('Could not read image file.'));
                reader.readAsDataURL(file);
              });
              const mediaKey = `hero_${pageKey.replace(/[^a-z0-9]+/gi,'_')}_${input.dataset.headerAsset}_${Date.now()}`;
              const mediaResult = await apiPostAction({ action:'saveMagazineMedia', sessionToken:vaultState.sessionToken, mediaKey, dataUrl });
              if (!mediaResult || !mediaResult.ok) throw new Error((mediaResult && mediaResult.error) || 'Header image upload failed.');
              const previousRig = adminState.parallaxRig || {};
              const pageHeaders = Object.assign({}, previousRig.pageHeaders || {});
              pageHeaders[pageKey] = Object.assign({}, snapshotPageHeaderConfig(previousRig,pageKey,readHeaderCopyControls()), adminState.pageHeaderTextDraft[pageKey] || {}, { [input.dataset.headerAsset]:`media:${mediaKey}` });
              const pageHeroes = Object.assign({}, previousRig.pageHeroes || {});
              if (pageKey !== 'home') pageHeroes[pageKey] = normalizeHomeHeroConfig(adminState.homeHero);
              const payload = Object.assign({}, previousRig, { pageHeaders, pageHeroes, cacheRevision:Date.now() });
              const saved = await apiPostAction({ action:'saveParallaxRig', sessionToken:vaultState.sessionToken, parallaxRig:payload });
              if (!saved || !saved.ok) throw new Error((saved && saved.error) || 'Header image uploaded but its page configuration did not save.');
              const verified = await fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' }).then(response => response.json());
              const verifiedAsset = verified && verified.ok && verified.parallaxRig && verified.parallaxRig.pageHeaders && verified.parallaxRig.pageHeaders[pageKey] && verified.parallaxRig.pageHeaders[pageKey][input.dataset.headerAsset];
              if (verifiedAsset !== `media:${mediaKey}`) throw new Error('Saved image was not returned by the shared configuration; reload prevented.');
              adminState.parallaxRig = verified.parallaxRig;
              adminState.parallaxRigLoaded = true;
              publishCanvasRigDraft(verified.parallaxRig);
              renderAdminView();
              setAdminStatus('success', `${pageKey.toUpperCase()} ${input.dataset.headerAsset.toUpperCase()} uploaded; all pages now fetch the new revision.`);
            } catch (error) {
              setAdminStatus('error', error.message || 'Header image upload failed.');
            } finally {
              if (document.body.contains(input)) input.disabled = false;
            }
          }));
          let previewPointerX = 0;
          let previewPointerY = 0;
          let activeNeonHandle = null;
          const logoLayerLabels = { serpent:'SERPENT RING', cards:'RACE CARDS', skull:'SKULL', wordmark:'WOTAN WORDMARK' };
          const renderLogoLayerStacks = config => form.querySelectorAll('[data-home-hero-layer-stack]').forEach(stack => {
            const device = stack.dataset.homeHeroLayerStack;
            const ordered = Object.entries(config.logoLayers[device]).sort((a,b) => Number(b[1].zIndex)-Number(a[1].zIndex));
            stack.innerHTML = ordered.map(([part,settings],index) => `<div class="admin-home-hero-layer-row" draggable="true" data-home-hero-layer-row data-logo-device="${device}" data-logo-part="${part}"><span class="admin-home-hero-layer-grip" aria-hidden="true">⠿</span><span class="admin-home-hero-layer-name">${logoLayerLabels[part]}</span><span class="admin-home-hero-layer-order">z ${settings.zIndex}</span><span class="admin-home-hero-layer-actions"><button type="button" data-home-hero-layer-move="up" data-logo-device="${device}" data-logo-part="${part}" aria-label="Move ${logoLayerLabels[part]} up" ${index===0?'disabled':''}>↑</button><button type="button" data-home-hero-layer-move="down" data-logo-device="${device}" data-logo-part="${part}" aria-label="Move ${logoLayerLabels[part]} down" ${index===ordered.length-1?'disabled':''}>↓</button></span></div>`).join('');
          });
          const syncControlPair = (path, value) => {
            const entry = form.querySelector(`[data-home-hero-setting="${path}"]`);
            const slider = form.querySelector(`[data-home-hero-slider="${path}"]`);
            if (entry) entry.value = value;
            if (slider) {
              if (Number(value) < Number(slider.min)) slider.min = String(Math.floor(Number(value)) - 10);
              if (Number(value) > Number(slider.max)) slider.max = String(Math.ceil(Number(value)) + 10);
              slider.value = value;
            }
          };
          const reorderLogoLayers = (device, movingPart, targetPart) => {
            const next = readHomeHeroControls();
            const ordered = Object.keys(next.logoLayers[device]).sort((a,b) => Number(next.logoLayers[device][b].zIndex)-Number(next.logoLayers[device][a].zIndex));
            const from = ordered.indexOf(movingPart);
            const to = ordered.indexOf(targetPart);
            if (from < 0 || to < 0 || from === to) return;
            ordered.splice(to,0,ordered.splice(from,1)[0]);
            ordered.forEach((part,index) => {
              const zIndex = (ordered.length-index)*10;
              next.logoLayers[device][part].zIndex = zIndex;
              syncControlPair(`logoLayers.${device}.${part}.zIndex`,zIndex);
            });
            adminState.homeHero = next;
            window.WotanHomeHeroConfig = next;
            if (preview && window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(preview,next);
            renderLogoLayerStacks(next);
          };
          form.querySelectorAll('[data-home-hero-layer-stack]').forEach(stack => {
            stack.addEventListener('click',event => {
              const button = event.target.closest('[data-home-hero-layer-move]');
              if (!button || button.disabled) return;
              const device = button.dataset.logoDevice;
              const part = button.dataset.logoPart;
              const ordered = Object.entries(adminState.homeHero.logoLayers[device]).sort((a,b) => Number(b[1].zIndex)-Number(a[1].zIndex)).map(([name]) => name);
              const index = ordered.indexOf(part);
              const target = ordered[index + (button.dataset.homeHeroLayerMove === 'up' ? -1 : 1)];
              if (target) reorderLogoLayers(device,part,target);
            });
            stack.addEventListener('dragstart',event => {
              const row = event.target.closest('[data-home-hero-layer-row]');
              if (!row) return;
              event.dataTransfer.setData('text/plain',JSON.stringify({device:row.dataset.logoDevice,part:row.dataset.logoPart}));
              event.dataTransfer.effectAllowed = 'move';
            });
            stack.addEventListener('dragover',event => { if (event.target.closest('[data-home-hero-layer-row]')) event.preventDefault(); });
            stack.addEventListener('drop',event => {
              const row = event.target.closest('[data-home-hero-layer-row]');
              if (!row) return;
              event.preventDefault();
              try {
                const source = JSON.parse(event.dataTransfer.getData('text/plain'));
                if (source.device === row.dataset.logoDevice) reorderLogoLayers(source.device,source.part,row.dataset.logoPart);
              } catch (error) {}
            });
          });
          form.querySelectorAll('[data-home-hero-setting],[data-home-hero-slider]').forEach(input => input.addEventListener('change',() => {
            const path = input.dataset.homeHeroSetting || input.dataset.homeHeroSlider;
            if (/^logoLayers\.(desktop|mobile)\.[^.]+\.zIndex$/.test(path)) renderLogoLayerStacks(readHomeHeroControls());
          }));
          renderLogoLayerStacks(adminState.homeHero);
          const positionNeonHandles = config => {
            if (!preview) return;
            const renderedWidth = preview.getBoundingClientRect().width;
            const device = preview.dataset.homeHeroPreviewMode || ((renderedWidth || window.innerWidth) <= 640 ? 'mobile' : 'desktop');
            const n = config.neon[device];
            const points = { leftStart:['leftStartX','leftStartY'],leftEnd:['leftEndX','leftEndY'],rightStart:['rightStartX','rightStartY'],rightEnd:['rightEndX','rightEndY'] };
            preview.querySelectorAll(`.admin-home-hero-neon-dot[data-neon-device="${device}"]`).forEach(dot => {
              const [xKey,yKey] = points[dot.dataset.neonPoint];
              dot.style.left = `${n[xKey]}%`;
              dot.style.top = `${n[yKey]}%`;
            });
          };
          const updatePreviewParallax = (x, y) => {
            if (!preview) return;
            const p = normalizeHomeHeroConfig(adminState.homeHero).parallax;
            const layers = [
              ['.home-hero-wallpaper',3,2,'wallpaper'],
              ['.home-hero-hummer-left',2,-2,'hummers'],
              ['.home-hero-hummer-right',2,-2,'hummers'],
              ['.home-hero-smoke',-10,-4,'smoke'],
              ['.hero-logo-wrap',2,-2,'logo']
            ];
            layers.forEach(([selector,scaleX,scaleY,group]) => {
              const el = preview.querySelector(selector);
              if (!el) return;
              const gainX = Number(p.mouseX) / 100 * Number(p[group]) / 100;
              const gainY = Number(p.mouseY) / 100 * Number(p[group]) / 100;
              el.style.setProperty('--parallax-x', `${(x * scaleX * gainX).toFixed(2)}px`);
              el.style.setProperty('--parallax-y', `${(y * scaleY * gainY).toFixed(2)}px`);
            });
            const logoGainX = Number(p.mouseX) / 100 * Number(p.logo) / 100;
            const logoGainY = Number(p.mouseY) / 100 * Number(p.logo) / 100;
            const skull = preview.querySelector('.home-hero-logo-skull');
            const wordmark = preview.querySelector('.home-hero-logo-wordmark');
            if (skull) {
              skull.style.setProperty('--home-logo-skull-parallax-x', `${(-x * 3 * logoGainX).toFixed(2)}px`);
              skull.style.setProperty('--home-logo-skull-parallax-y', `${(y * 2.2 * logoGainY).toFixed(2)}px`);
              skull.style.setProperty('--home-logo-skull-rotate-x', `${(y * -4 * logoGainY).toFixed(2)}deg`);
              skull.style.setProperty('--home-logo-skull-rotate-y', `${(x * 5 * logoGainX).toFixed(2)}deg`);
            }
            if (wordmark) {
              wordmark.style.setProperty('--home-logo-wordmark-parallax-x', `${(x * 4 * logoGainX).toFixed(2)}px`);
              wordmark.style.setProperty('--home-logo-wordmark-parallax-y', `${(y * -2.8 * logoGainY).toFixed(2)}px`);
              wordmark.style.setProperty('--home-logo-wordmark-rotate-x', `${(y * 3 * logoGainY).toFixed(2)}deg`);
              wordmark.style.setProperty('--home-logo-wordmark-rotate-y', `${(x * -4 * logoGainX).toFixed(2)}deg`);
            }
          };
          if (form) {
            form.querySelectorAll('[data-home-hero-setting],[data-home-hero-slider]').forEach(input => {
              input.addEventListener('input', () => {
                const path = input.dataset.homeHeroSetting || input.dataset.homeHeroSlider;
                if (input.value === '' || !Number.isFinite(Number(input.value))) return;
                const value = /^logoLayers\.(desktop|mobile)\.[^.]+\.zIndex$/.test(path) ? String(Math.round(Number(input.value))) : input.value;
                syncControlPair(path,value);
                const next = readHomeHeroControls();
                adminState.homeHero = next;
                window.WotanHomeHeroConfig = next;
                if (preview && window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(preview, next);
                positionNeonHandles(next);
                updatePreviewParallax(previewPointerX, previewPointerY);
              });
            });
          }
          if (preview) {
            preview.querySelectorAll('.admin-home-hero-neon-dot').forEach(dot => {
              dot.addEventListener('pointerdown', event => {
                activeNeonHandle = dot;
                dot.setPointerCapture(event.pointerId);
                event.preventDefault();
              });
              dot.addEventListener('pointerup', () => { activeNeonHandle = null; });
              dot.addEventListener('pointercancel', () => { activeNeonHandle = null; });
            });
            preview.addEventListener('pointermove', event => {
              const bounds = preview.getBoundingClientRect();
              previewPointerX = ((event.clientX - bounds.left) / bounds.width - .5) * 2;
              previewPointerY = ((event.clientY - bounds.top) / bounds.height - .5) * 2;
              if (activeNeonHandle) {
                const innerBounds = preview.querySelector('.hero-inner').getBoundingClientRect();
                const device = activeNeonHandle.dataset.neonDevice;
                const point = activeNeonHandle.dataset.neonPoint;
                const x = Math.max(0,Math.min(100,(event.clientX-innerBounds.left)/innerBounds.width*100));
                const y = Math.max(0,Math.min(100,(event.clientY-innerBounds.top)/innerBounds.height*100));
                const keys = { leftStart:['leftStartX','leftStartY'],leftEnd:['leftEndX','leftEndY'],rightStart:['rightStartX','rightStartY'],rightEnd:['rightEndX','rightEndY'] }[point];
                syncControlPair(`neon.${device}.${keys[0]}`,x.toFixed(1));
                syncControlPair(`neon.${device}.${keys[1]}`,y.toFixed(1));
                adminState.homeHero = readHomeHeroControls();
                window.WotanHomeHeroConfig = adminState.homeHero;
                positionNeonHandles(adminState.homeHero);
                if (window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(preview,adminState.homeHero);
              }
              updatePreviewParallax(previewPointerX, previewPointerY);
            });
            preview.addEventListener('pointerleave', () => {
              previewPointerX = previewPointerY = 0;
              updatePreviewParallax(0,0);
            });
            positionNeonHandles(adminState.homeHero);
            if (window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(preview, adminState.homeHero);
          }
          if (form) form.addEventListener('submit', async event => {
            event.preventDefault();
            const btn = document.getElementById('admSaveHomeHeroBtn');
            const buttonLabel = btn ? btn.textContent : '';
            const setSaveButtonFeedback = state => {
              if (!btn || !document.body.contains(btn)) return;
              if (adminState.homeHeroSaveFeedbackTimer) clearTimeout(adminState.homeHeroSaveFeedbackTimer);
              adminState.homeHeroSaveFeedbackTimer = null;
              btn.dataset.saveState = state;
              if (state === 'saving') {
                btn.disabled = true;
                btn.textContent = 'SAVING...';
                return;
              }
              btn.disabled = false;
              btn.textContent = state === 'saved' ? 'SAVED ✓' : 'SAVE FAILED — SEE ERROR';
              adminState.homeHeroSaveFeedbackTimer = setTimeout(() => {
                if (!document.body.contains(btn) || btn.dataset.saveState !== state) return;
                delete btn.dataset.saveState;
                btn.textContent = buttonLabel;
                adminState.homeHeroSaveFeedbackTimer = null;
              }, 4000);
            };
            const reportSaveFailure = (error, context) => {
              const details = formatAdminError(error, context);
              setAdminStatus('error', details);
              setSaveButtonFeedback('error');
            };
            const next = readHomeHeroControls();
            for (const device of ['desktop','mobile']) {
              const n = next.neon[device];
              const values = [n.leftStartX,n.leftStartY,n.leftEndX,n.leftEndY,n.rightStartX,n.rightStartY,n.rightEndX,n.rightEndY];
              if (values.some(value => !Number.isFinite(value) || value < 0 || value > 100)) {
                reportSaveFailure(new Error(`${device.toUpperCase()}: each neon point must stay within the banner.`), 'Home Hero settings were not saved.');
                return;
              }
            }
            if (!adminState.parallaxRigLoaded) {
              reportSaveFailure(new Error('Could not load the saved parallax configuration; settings were not overwritten.'), 'Home Hero settings were not saved.');
              return;
            }
            const targetPage = adminState.headerPage || 'home';
            const headerCopy = readHeaderCopyControls();
            adminState.pageHeaderTextDraft[targetPage] = headerCopy;
            if (adminState.headerCopySaveTimer) clearTimeout(adminState.headerCopySaveTimer);
            adminState.headerCopySaveTimer = null;
            try { await (adminState.headerCopySaveQueue || Promise.resolve()); } catch (_) {}
            setSaveButtonFeedback('saving');
            const previousRig = adminState.parallaxRig || {};
            let saveAccepted = false;
            try {
              window.WotanAdminHomeHeroDraft = next;
              const payload = Object.assign({}, adminState.parallaxRig || {}, { cacheRevision:Date.now() });
              if (targetPage === 'home') payload.homepageHero = next;
              else payload.pageHeroes = Object.assign({}, payload.pageHeroes || {}, { [targetPage]: next });
              payload.pageHeaders = Object.assign({}, payload.pageHeaders || {}, {
                [targetPage]:snapshotPageHeaderConfig(payload,targetPage,headerCopy)
              });
              publishCanvasRigDraft(payload);
              const result = await apiPostAction({ action:'saveParallaxRig', sessionToken:vaultState.sessionToken, parallaxRig:payload });
              if (!result || !result.ok) {
                publishCanvasRigDraft(previousRig);
                reportSaveFailure(result || new Error('The save request returned no response.'), 'Server rejected the Home Hero save.');
                return;
              }
              saveAccepted = true;
              const verifyResponse = await fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' });
              const verified = await verifyResponse.json();
              const verifiedHero = targetPage === 'home' ? verified && verified.parallaxRig && verified.parallaxRig.homepageHero : verified && verified.parallaxRig && verified.parallaxRig.pageHeroes && verified.parallaxRig.pageHeroes[targetPage];
              if (!verifyResponse.ok || !verified || !verified.ok || !verified.parallaxRig || !verifiedHero) {
                reportSaveFailure({httpStatus:verifyResponse.status,response:verified}, 'Save was accepted, but the selected page header could not be verified.');
                return;
              }
              const verifiedHeaderCopy = verified.parallaxRig.pageHeaders && verified.parallaxRig.pageHeaders[targetPage];
              if (!verifiedHeaderCopy || ['upperText','upperEnabled','upperX','upperY','lowerText','lowerEnabled','lowerX','lowerY'].some(key => verifiedHeaderCopy[key] !== headerCopy[key])) {
                adminState.parallaxRig = verified.parallaxRig;
                publishCanvasRigDraft(verified.parallaxRig);
                reportSaveFailure({expected:headerCopy,received:verifiedHeaderCopy || null}, 'Saved header text does not match the values entered; cache refresh was not accepted.');
                return;
              }
              const verifiedHomeHero = normalizeHomeHeroConfig(verifiedHero);
              const flagsMatch = Object.entries(next.flags).every(([key,value]) => Number(verifiedHomeHero.flags[key]) === Number(value));
              const mobileFlagsMatch = Object.entries(next.mobileCanvas.flags).every(([key,value]) => Number(verifiedHomeHero.mobileCanvas.flags[key]) === Number(value));
              const mobileHummersMatch = Object.entries(next.mobileCanvas.hummers).every(([key,value]) => Number(verifiedHomeHero.mobileCanvas.hummers[key]) === Number(value));
              const mobileNeonMatch = Object.entries(next.mobileCanvas.neon).every(([key,value]) => Number(verifiedHomeHero.mobileCanvas.neon[key]) === Number(value));
              const logoLayersMatch = Object.entries(next.logoLayers).every(([device,parts]) => Object.entries(parts).every(([part,values]) => Object.entries(values).every(([key,value]) => Number(verifiedHomeHero.logoLayers[device][part][key]) === Number(value))));
              if (!flagsMatch || !mobileFlagsMatch || !mobileHummersMatch || !mobileNeonMatch || !logoLayersMatch) {
                adminState.parallaxRig = verified.parallaxRig;
                adminState.homeHero = verifiedHomeHero;
                publishCanvasRigDraft(verified.parallaxRig);
                reportSaveFailure({expected:next,received:verifiedHomeHero}, 'Saved Home Hero canvas values do not match the values entered.');
                return;
              }
              adminState.parallaxRig = verified.parallaxRig;
              adminState.homeHero = verifiedHomeHero;
              delete adminState.pageHeroDrafts[targetPage];
              publishCanvasRigDraft(verified.parallaxRig);
              if (window.WotanApplyHomeHeroEffects) window.WotanApplyHomeHeroEffects(document.querySelector('.admin-home-hero-preview'), adminState.homeHero);
              setSaveButtonFeedback('saved');
              setAdminStatus('success', `${targetPage.toUpperCase()} header settings saved and verified.`);
            } catch (err) {
              if (!saveAccepted) publishCanvasRigDraft(previousRig);
              reportSaveFailure(err, 'Error saving Home Hero settings.');
            } finally {
              window.WotanAdminHomeHeroDraft = null;
              if (btn && document.body.contains(btn) && btn.dataset.saveState === 'saving') {
                btn.disabled = false;
                delete btn.dataset.saveState;
                btn.textContent = buttonLabel;
              }
            }
          });
        }

        if (adminState.activeTab === 'parallax') {
          const pxRoot = document.getElementById('adminParallaxStudioRoot');
          if (pxRoot && window.WotanParallaxStudio) {
            window.WotanParallaxStudio.mountAdminStudio(pxRoot, {
              onSaveRig: async (rigPayload, statusEl) => {
                const previousRig = adminState.parallaxRig || {};
                let saveAccepted = false;
                try {
                  const payload = Object.assign({}, adminState.parallaxRig || {}, rigPayload || {});
                  publishCanvasRigDraft(payload);
                  const res = await apiPostAction({
                    action: 'saveParallaxRig',
                    sessionToken: vaultState.sessionToken,
                    parallaxRig: payload
                  });
                  if (!res || !res.ok) {
                    const errMsg = (res && res.error) || 'Erro ao salvar Rig no Google Sheets (atualize Code.gs).';
                    publishCanvasRigDraft(previousRig);
                    if (statusEl) statusEl.textContent = errMsg;
                    setAdminStatus('error', errMsg);
                    return false;
                  }
                  saveAccepted = true;
                  const verified = await fetch(getApiUrl() + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' }).then(response => response.json());
                  if (!verified || !verified.ok || !verified.parallaxRig) {
                    const errMsg = 'Rig save returned success, but the saved configuration could not be reloaded.';
                    if (statusEl) statusEl.textContent = errMsg;
                    setAdminStatus('error', errMsg);
                    return false;
                  }
                  adminState.parallaxRig = verified.parallaxRig;
                  adminState.homeHero = normalizeHomeHeroConfig(verified.parallaxRig.homepageHero);
                  publishCanvasRigDraft(verified.parallaxRig);
                  setAdminStatus('success', 'Parallax Rig Web & Mobile + Noir salvo no Google Sheets!');
                  return true;
                } catch (err) {
                  if (!saveAccepted) publishCanvasRigDraft(previousRig);
                  if (statusEl) statusEl.textContent = 'Erro de rede ao salvar Rig.';
                  setAdminStatus('error', 'Erro de rede ao salvar Rig.');
                  return false;
                }
              }
            });
          }
        }

        if (adminState.activeTab === 'magazines') {
          const magRoot = document.getElementById('adminMagazinesStudioRoot');
          if (magRoot) {
            const cssId = 'wotanMagazinesStudioCss';
            if (!document.getElementById(cssId)) {
              const lnk = document.createElement('link');
              lnk.id = cssId;
              lnk.rel = 'stylesheet';
              lnk.href = root + 'css/magazines_studio.css?v=20261207c';
              document.head.appendChild(lnk);
            }
            const mountMag = () => {
              if (window.WotanMagazinesStudio && typeof window.WotanMagazinesStudio.mountAdminStudio === 'function') {
                window.WotanMagazinesStudio.mountAdminStudio(magRoot, ctx);
                return true;
              }
              return false;
            };
            if (!mountMag()) {
              const s = document.createElement('script');
              s.src = root + 'js/magazines_studio.js?v=20261207c';
              s.onload = mountMag;
              document.head.appendChild(s);
            }
          }
        }

        if (adminState.activeTab === 'dvds') {
          const dvdsForm = document.getElementById('admDvdsForm');
          const addDvdBtn = document.getElementById('admAddDvdBtn');
          if (addDvdBtn) addDvdBtn.addEventListener('click', () => {
            const nextNumber = Math.max(0, ...(adminState.dvds || []).map(dvd => Number(String(dvd.edition || '').replace(/\D/g,'')) || 0)) + 1;
            adminState.dvds = [...(adminState.dvds || []), { id:`dvd-${String(nextNumber).padStart(3,'0')}`, edition:`#${String(nextNumber).padStart(3,'0')}`, title:`DVD VOLUME #${String(nextNumber).padStart(3,'0')}`, status:'COMING SOON', comingSoonText:'COMING SOON', ctaText:'COMING SOON', cover:'', youtubeUrl:'' }];
            renderAdminView();
          });
          wsRoot.querySelectorAll('[data-dvd-remove]').forEach(button => button.addEventListener('click', () => {
            adminState.dvds.splice(Number(button.dataset.dvdRemove), 1);
            renderAdminView();
          }));
          wsRoot.querySelectorAll('[data-dvd-cover-upload]').forEach(input => input.addEventListener('change', async () => {
            const file = input.files && input.files[0];
            if (!file) return;
            const dvd = adminState.dvds[Number(input.dataset.dvdCoverUpload)];
            if (!dvd) return;
            input.disabled = true;
            setAdminStatus('info', 'Uploading DVD cover to the shared media store...');
            try {
              const dataUrl = await new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read cover image.')); reader.readAsDataURL(file); });
              const mediaKey = `dvd_cover_${dvd.id}_${Date.now()}`;
              const res = await apiPostAction({ action:'saveMagazineMedia', sessionToken:vaultState.sessionToken, mediaKey, dataUrl });
              if (!res || !res.ok) throw new Error((res && res.error) || 'DVD cover upload failed.');
              dvd.coverMediaKey = mediaKey;
              dvd.cover = '';
              const note = input.parentElement.querySelector('small');
              if (note) note.textContent = 'Uploaded. Click SAVE ALL DVD CONTENT to publish.';
              setAdminStatus('success', 'Cover uploaded. Save all DVD content to publish it.');
            } catch (error) {
              setAdminStatus('error', error.message || 'DVD cover upload failed.');
            } finally { input.disabled = false; }
          }));
          if (dvdsForm) {
            dvdsForm.addEventListener('submit', async ev => {
              ev.preventDefault();
              const btn = document.getElementById('admSaveDvdsBtn');
              const baseList = Array.isArray(adminState.dvds) ? adminState.dvds : (cfg.DVDS || []);
              const payloadDvds = baseList.map((d, idx) => ({
                id: d.id,
                edition: String((document.getElementById('admDvdEdition_' + idx) || {}).value || d.edition || '').trim(),
                title: String((document.getElementById('admDvdTitle_' + idx) || {}).value || d.title || '').trim(),
                status: String((document.getElementById('admDvdStatus_' + idx) || {}).value || d.status || 'WATCH NOW').trim(),
                comingSoonText: String((document.getElementById('admDvdSoon_' + idx) || {}).value || d.comingSoonText || '').trim(),
                ctaText: String((document.getElementById('admDvdCta_' + idx) || {}).value || d.ctaText || '').trim(),
                alt: String((document.getElementById('admDvdAlt_' + idx) || {}).value || d.alt || '').trim(),
                cover: String((document.getElementById('admDvdCover_' + idx) || {}).value || d.cover || '').trim(),
                coverMediaKey: d.coverMediaKey || '',
                youtubeUrl: String((document.getElementById('admDvdUrl_' + idx) || {}).value || '').trim()
              }));
              for (let i = 0; i < payloadDvds.length; i++) {
                if (!/coming\s+soon/i.test(payloadDvds[i].status) && payloadDvds[i].youtubeUrl && typeof extractYouTubeId === 'function' && !extractYouTubeId(payloadDvds[i].youtubeUrl)) {
                  setAdminStatus('error', 'DVD #' + (i + 1) + ': invalid YouTube URL.');
                  return;
                }
              }
              if (btn) { btn.disabled = true; btn.textContent = 'SAVING...'; }
              try {
                const res = await apiPostAction({
                  action: 'saveDvdsConfig',
                  sessionToken: vaultState.sessionToken,
                  dvds: payloadDvds
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save DVD content.');
                  return;
                }
                adminState.dvds = res.dvds || payloadDvds;
                renderAdminView();
                setAdminStatus('success', 'DVD page content, covers, statuses and video links saved.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving DVD links.');
              } finally {
                if (btn && document.body.contains(btn)) {
                  btn.disabled = false;
                  btn.textContent = 'SAVE ALL DVD CONTENT >>>';
                }
              }
            });
          }
        }
      }

      onAuthChange(() => {
        renderAdminView();
      });
      renderAdminView();
    }

    function renderProfilePage(appEl) {
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('profile', root)}
          <header class="hero-card profile-hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <span id="profAdminDotWrap"></span>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Pilot Profile">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>PILOT PROFILE</span></div>
                <p class="hero-sub">Manage your profile across Wotan Race Multiverse</p>
              </div>
            </div>
          </header>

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
          document.querySelectorAll('.page-shell > *:not(.top-nav), .hero-card, .hero-copy, .hero-badge, .hero-inner, .hero-logo-wrap, #profAdminDotWrap').forEach(node => {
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
              <div class="hud-card-header"><span class="hud-header-accent">01 //</span> IDENTIDADE &amp; NICKNAME</div>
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
      }

      document.querySelectorAll('[data-prof-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeProfTab = btn.dataset.profTab;
          window.location.hash = ['spotify','avatar','tuning','doom','soul-collector','friends','photos','notifications','carcards','garage'].includes(activeProfTab) ? '#' + activeProfTab : '';
          renderProfileTabView();
        });
      });

      // Admin dot (owner order 2026-12-30): the signed-in admin sees the
      // profile exactly like a regular user. Every admin-only option lives
      // behind a discreet dot on the right corner of the parallax banner;
      // clicking it opens the admin submenu. Non-admins get nothing: no dot,
      // no submenu, no admin markup in the rendered DOM.
      function updateProfileAdminShortcut() {
        const wrap = document.getElementById('profAdminDotWrap');
        if (!wrap || !document.body.contains(wrap)) return;
        if (!isOwnerAdmin(vaultState.user)) { wrap.innerHTML = ''; return; }
        if (document.getElementById('profAdminDot')) return;
        const itemStyle = 'display:block;width:100%;box-sizing:border-box;text-align:left;background:transparent;border:0;border-top:1px solid rgba(255,255,255,.08);padding:11px 14px;color:#f3f4f6;font:800 .78rem var(--font-display,inherit);letter-spacing:.05em;text-decoration:none;cursor:pointer;';
        wrap.innerHTML = `
          <button type="button" id="profAdminDot" aria-label="Admin options" aria-haspopup="menu" aria-expanded="false" title="Admin options"
            style="position:absolute;top:14px;right:14px;z-index:6;width:14px;height:14px;border-radius:50%;border:2px solid rgba(225,6,0,.9);background:rgba(5,5,7,.55);padding:0;cursor:pointer;box-shadow:0 0 0 3px rgba(225,6,0,.18);"></button>
          <div id="profAdminMenu" role="menu" aria-label="Admin options"
            style="display:none;position:fixed;z-index:9999;width:min(300px,86vw);background:rgba(10,10,14,.97);border:1px solid rgba(225,6,0,.65);border-radius:10px;box-shadow:0 18px 44px rgba(0,0,0,.7);overflow:hidden;">
            <div style="padding:10px 14px 8px;color:#ff6b5e;font:900 .72rem var(--font-display,inherit);letter-spacing:.14em;">ADMIN OPTIONS</div>
            <button type="button" role="menuitem" id="profAdminPhotosBtn" style="${itemStyle}">06 // ADMIN PHOTOS</button>
            <button type="button" role="menuitem" id="profAdminSimLeaderBtn" style="${itemStyle}">SIMULATE AS LEADER</button>
            <button type="button" role="menuitem" id="profAdminSimEligibleBtn" style="${itemStyle}">SIMULATE ELIGIBLE (777)</button>
            <button type="button" role="menuitem" id="profAdminSimExitBtn" style="${itemStyle}">EXIT SIMULATION</button>
            <a role="menuitem" href="${linkBase}admin/" style="${itemStyle}">PAINEL ADMIN &gt;&gt;&gt;</a>
            <a role="menuitem" href="${linkBase}inventory/" style="${itemStyle}">VER LOJA FANTASMA &amp; INVENTÁRIO &gt;&gt;&gt;</a>
            <a role="menuitem" href="${linkBase}khan/" style="${itemStyle}">KHAN &gt;&gt;&gt;</a>
          </div>`;
        const dot = document.getElementById('profAdminDot');
        const menu = document.getElementById('profAdminMenu');
        const closeMenu = () => { menu.style.display = 'none'; dot.setAttribute('aria-expanded', 'false'); };
        dot.addEventListener('click', event => {
          event.stopPropagation();
          if (menu.style.display !== 'none') { closeMenu(); return; }
          const rect = dot.getBoundingClientRect();
          menu.style.top = (rect.bottom + 8) + 'px';
          menu.style.right = Math.max(8, window.innerWidth - rect.right) + 'px';
          menu.style.display = 'block';
          dot.setAttribute('aria-expanded', 'true');
        });
        menu.addEventListener('click', event => event.stopPropagation());
        document.addEventListener('click', () => { if (document.body.contains(menu)) closeMenu(); });
        document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.contains(menu)) closeMenu(); });
        window.addEventListener('resize', () => { if (document.body.contains(menu)) closeMenu(); });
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
      renderAdminPage: renderAdminPage,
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
    renderAdminPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderAdminPage(appEl);
    },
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
