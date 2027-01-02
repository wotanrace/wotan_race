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
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Pilot Profile">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>PILOT PROFILE // AVATAR &amp; GARAGE</span></div>
                <h1 class="hero-title">PILOT <span class="accent">PROFILE</span></h1>
                <div class="hero-kicker">EDITAR PERFIL • CUSTOMIZAR AVATAR • BANDEIRA • CARROS NFSU2</div>
                <p class="hero-sub">Configure your driver nickname, Elo profile, 2D Parallax Avatar, country flag shirt, and garage cars.</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>

          <div class="admin-tabs" role="tablist" style="margin-top:16px;">
            <button type="button" class="admin-tab-btn" data-prof-tab="info">01 // PERFIL</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="avatar">02 // AVATAR &amp; GARAGEM</button>
            <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span id="profAdminLinkWrap"></span>
              <a class="admin-action-btn" href="${linkBase}inventory/">VER LOJA FANTASMA &amp; INVENTÁRIO &gt;&gt;&gt;</a>
            </div>
          </div>

          <main id="profileTabBody" style="margin-top:14px;"></main>
          ${renderFooter(root)}
        </div>
      `;

      const tabBody = document.getElementById('profileTabBody');
      let activeProfTab = window.location.hash === '#avatar' ? 'avatar' : 'info';
      let lastProfEmail = (vaultState.user && vaultState.user.email) || '';
      let lastProfSig = JSON.stringify((vaultState.user && vaultState.user.avatarConfig) || null);
      let lastProfAuth = canEditOwnAvatar(vaultState.user);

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

      function renderProfileTabView() {
        if (!tabBody || !document.body.contains(tabBody)) return;
        document.querySelectorAll('[data-prof-tab]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.profTab === activeProfTab);
        });

        const user = vaultState.user;

        if (activeProfTab === 'avatar') {
          const editable = canEditOwnAvatar(user);
          tabBody.innerHTML = `
            <section class="hud-card" id="avatar">
              <div class="hud-card-header"><span class="hud-header-accent">02 //</span> ${editable ? 'AVATAR &amp; GARAGE PARALLAX STUDIO' : 'AVATAR &amp; GARAGE PREVIEW (VIEW ONLY)'}</div>
              <div class="hud-card-body">
                <div id="profileAvatarGate"></div>
                <div id="profileAvatarStudioRoot"></div>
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
              <div class="hud-card-header"><span class="hud-header-accent">PROFILE //</span> REFLEXÃO &amp; SPOTIFY</div>
              <div class="hud-card-body">
                <form id="profDetailsForm" class="admin-form-stack">
                  <label class="admin-label" for="profReflection">REFLEXÃO PESSOAL</label>
                  <textarea id="profReflection" class="admin-textarea" maxlength="500" placeholder="Escreva uma reflexão pessoal...">${escapeHtml(avCfg.reflection || '')}</textarea>
                  <label class="admin-label" for="profSpotify">UMA MÚSICA DO SPOTIFY</label>
                  <input id="profSpotify" class="admin-input" type="url" maxlength="300" value="${escapeHtml(avCfg.spotifyUrl || '')}" placeholder="https://open.spotify.com/track/...">
                  <button type="submit" class="submit-btn">SALVAR PERFIL &gt;&gt;&gt;</button>
                  <div id="profDetailsStatus" class="comment-feedback" role="status"></div>
                </form>
              </div>
            </section>
            ${isOwnerAdmin(user) ? `
            <section class="hud-card" style="grid-column:1/-1;">
              <div class="hud-card-header"><span class="hud-header-accent">ADMIN //</span> FOTOS DO CORREDOR</div>
              <div class="hud-card-body">
                <form id="adminProfilePhotosForm" class="admin-form-stack">
                  <label class="admin-label" for="adminPhotoNickname">CORREDOR</label>
                  <input id="adminPhotoNickname" class="admin-input" list="adminPhotoDrivers" maxlength="60" placeholder="Buscar nickname do corredor" required>
                  <datalist id="adminPhotoDrivers"></datalist>
                  <label class="admin-label" for="adminPhotoCar">CARRO ALVO</label>
                  <input id="adminPhotoCar" class="admin-input" maxlength="80" placeholder="Nome exato do carro NFSU2" required>
                  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
                    ${[0,1,2].map(i => `<label class="admin-label">PNG ${i + 1}<input class="admin-input" type="file" accept="image/png" data-admin-profile-photo="${i}"></label>`).join('')}
                  </div>
                  <div id="adminPhotoPreview" class="admin-form-stack"></div>
                  <button type="submit" class="submit-btn">SALVAR ATÉ 3 PNGS &gt;&gt;&gt;</button>
                  <div id="adminPhotoStatus" class="comment-feedback" role="status"></div>
                </form>
              </div>
            </section>` : ''}
          </div>
        `;

        const detailsForm = document.getElementById('profDetailsForm');
        detailsForm?.addEventListener('submit', async event => {
          event.preventDefault();
          const status = document.getElementById('profDetailsStatus');
          status.textContent = 'Salvando...';
          try {
            const res = await apiPostAction({ action:'savePilotProfileDetails', sessionToken:vaultState.sessionToken, reflection:document.getElementById('profReflection').value, spotifyUrl:document.getElementById('profSpotify').value.trim() });
            if (!res || !res.ok) throw new Error((res && res.error) || 'Não foi possível salvar.');
            if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
            status.textContent = 'Perfil salvo.';
          } catch (error) { status.textContent = error.message || 'Erro ao salvar perfil.'; }
        });

        const adminPhotosForm = document.getElementById('adminProfilePhotosForm');
        if (adminPhotosForm) {
          const driverInput = document.getElementById('adminPhotoNickname');
          const preview = document.getElementById('adminPhotoPreview');
          const existingPhotos = { nickname:'', keys:[] };
          const loadDriverList = async () => {
            try {
              const payload = await fetch(getApiUrl() + '?action=driverProfiles&_=' + Date.now(), { cache:'no-store' }).then(r => r.json());
              document.getElementById('adminPhotoDrivers').innerHTML = Object.values(payload.profiles || {}).map(p => `<option value="${escapeHtml(p.nickname || '')}"></option>`).join('');
            } catch (_) {}
          };
          loadDriverList();
          driverInput.addEventListener('change', async () => {
            const nick = driverInput.value.trim();
            existingPhotos.nickname = nick;
            try {
              const payload = await fetch(getApiUrl() + '?action=profileSocial&nickname=' + encodeURIComponent(nick), { cache:'no-store' }).then(r => r.json());
              existingPhotos.keys = Array.isArray(payload.carShowcase) ? payload.carShowcase.slice(0, 3) : [];
              const media = existingPhotos.keys.filter(Boolean).length ? await fetch(getApiUrl() + '?action=magazineMedia&keys=' + encodeURIComponent(existingPhotos.keys.filter(Boolean).join(',')), { cache:'no-store' }).then(r => r.json()) : { media:{} };
              preview.innerHTML = existingPhotos.keys.map((key, index) => key && media.media && media.media[key] ? `<div style="display:flex;align-items:center;gap:10px;"><img src="${escapeHtml(media.media[key])}" alt="Foto ${index + 1}" style="width:90px;height:64px;object-fit:cover;"><span>PNG ${index + 1}</span><button type="button" class="admin-action-btn" data-admin-photo-remove="${index}">REMOVER</button></div>` : '').join('');
            } catch (_) { preview.textContent = 'Perfil não encontrado ou fotos indisponíveis.'; }
          });
          preview.addEventListener('click', event => {
            const remove = event.target.closest('[data-admin-photo-remove]');
            if (!remove) return;
            existingPhotos.keys[Number(remove.dataset.adminPhotoRemove)] = '';
            remove.closest('div')?.remove();
          });
          adminPhotosForm.addEventListener('submit', async event => {
            event.preventDefault();
            const status = document.getElementById('adminPhotoStatus');
            status.textContent = 'Carregando PNGs...';
            try {
              const imageInputs = [...adminPhotosForm.querySelectorAll('[data-admin-profile-photo]')];
              const images = await Promise.all(imageInputs.map(async input => {
                if (!input.files || !input.files[0]) return '';
                const file = input.files[0];
                if (file.type !== 'image/png' || file.size > 600 * 1024) throw new Error('Cada arquivo precisa ser PNG com até 600 KB.');
                return await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || '')); reader.onerror = reject; reader.readAsDataURL(file); });
              }));
              const allImages = images.map((value, index) => value || existingPhotos.keys[index] || '');
              const preserve = images.map((value, index) => !value && Boolean(existingPhotos.keys[index]));
              const res = await apiPostAction({ action:'saveProfileCarImages', sessionToken:vaultState.sessionToken, nickname:driverInput.value.trim(), car:document.getElementById('adminPhotoCar').value.trim(), images:allImages, preserve });
              if (!res || !res.ok) throw new Error((res && res.error) || 'Upload falhou.');
              existingPhotos.keys = res.carShowcase || [];
              existingPhotos.nickname = driverInput.value.trim();
              imageInputs.forEach(input => { input.value = ''; });
              status.textContent = `Fotos de ${res.nickname} salvas.`;
              driverInput.dispatchEvent(new Event('change'));
            } catch (error) { status.textContent = error.message || 'Erro de upload.'; }
          });
        }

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
          window.location.hash = activeProfTab === 'avatar' ? '#avatar' : '';
          renderProfileTabView();
        });
      });

      function updateProfileAdminShortcut() {
        const wrap = document.getElementById('profAdminLinkWrap');
        if (!wrap || !document.body.contains(wrap)) return;
        wrap.innerHTML = isOwnerAdmin(vaultState.user)
          ? `<a class="admin-action-btn" href="${linkBase}admin/">PAINEL ADMIN &gt;&gt;&gt;</a>`
          : '';
      }

      onAuthChange(user => {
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

          <section class="hud-card goat-crew-showcase" aria-label="GOAT Crew Bracket Champions">
            <div class="hud-card-header">
              <span><span class="hud-header-accent">GOAT CREW //</span> SEASON 1 BRACKET GOATS</span>
              <span class="goat-crew-pill-tag">#GOAT CREW</span>
            </div>
            <div class="hud-card-body">
              <div class="goat-crew-grid">
                ${[
                  { nick: 'Zinci', cc: 'ph', country: 'Philippines', car: 'Acura RSX Type-S', title: 'TOP 1 // BRACKET GOAT', badge: 'GOAT CREW', overall: false },
                  { nick: 'J0gr', cc: 'ua', country: 'Ukraine', car: 'Nissan 350Z', title: 'TOP 1 // BRACKET GOAT', badge: 'OVERALL BEST TIME · GOAT CREW', overall: true },
                  { nick: 'DRIFFER', cc: 'ph', country: 'Philippines', car: 'Nissan 240SX', title: 'TOP 1 // BRACKET GOAT', badge: 'GOAT CREW', overall: false }
                ].map(g => `
                  <article class="goat-crew-card${g.overall ? ' is-overall-best' : ''}">
                    <div class="goat-crew-card-top">
                      <span class="goat-crew-kicker">${escapeHtml(g.title)}</span>
                      <span class="goat-crew-crown" aria-hidden="true">${g.overall ? '👑' : '🐐'}</span>
                    </div>
                    <div class="goat-crew-driver">
                      <img class="goat-crew-flag" src="https://flagcdn.com/w40/${escapeHtml(g.cc)}.png" alt="${escapeHtml(g.country)}" loading="lazy">
                      <strong>${escapeHtml(g.nick)}</strong>
                    </div>
                    <div class="goat-crew-meta">${escapeHtml(g.country)} // ${escapeHtml(g.car)}</div>
                    <div class="goat-crew-badge">${escapeHtml(g.badge)}</div>
                  </article>
                `).join('')}
              </div>
            </div>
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
          const fallbackCrew = [
            { cupLabel: 'BAYVIEW · BRACKET TOP 1', nick: 'Zinci', date: '—', month: 'Season 1', season: 'GOAT Crew' },
            { cupLabel: 'BAYVIEW · OVERALL BEST TIME', nick: 'J0gr', date: '—', month: 'Season 1', season: 'GOAT Crew' },
            { cupLabel: 'BAYVIEW · BRACKET TOP 1', nick: 'DRIFFER', date: '—', month: 'Season 1', season: 'GOAT Crew' }
          ];
          rowsEl.innerHTML = fallbackCrew.map(w => `
            <tr>
              <td><span class="goat-winner-cup">${escapeHtml(w.cupLabel)}</span></td>
              <td><strong>${escapeHtml(w.nick)}</strong></td>
              <td>${escapeHtml(w.date)}</td>
              <td>${escapeHtml(w.month)}</td>
              <td>${escapeHtml(w.season)}</td>
            </tr>
          `).join('');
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
