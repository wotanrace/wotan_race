(function () {
  const SESSION_KEY = 'wotan_vault_session_v1';

  /* regmodal2: registration modal gate (same rule as page.app regmodal1/2).
     Admin session (isAdmin, or owner email via google/github) or a known
     nickname must never be treated as unregistered, even if a stale/partial
     payload says needsNickname=true. Only a genuinely new account sees it. */
  function regmodalKnownNick(user) {
    const nick = user && user.nickname ? String(user.nickname).trim() : '';
    return (nick && nick.indexOf('@') === -1) ? nick : '';
  }
  function regmodalIsAdmin(user) {
    if (!user) return false;
    if (user.isAdmin === true) return true;
    const email = user.email ? String(user.email).trim().toLowerCase() : '';
    const provider = String(user.provider || user.authProvider || user.providerType || '').trim().toLowerCase();
    return email === 'wotanrace@gmail.com' && (provider === 'google' || provider === 'github');
  }
  function regmodalRegistered(user) {
    return regmodalIsAdmin(user) || Boolean(regmodalKnownNick(user));
  }
  function regmodalNormalize(user) {
    if (!user || typeof user !== 'object') return user || null;
    const out = Object.assign({}, user);
    if (regmodalIsAdmin(out)) {
      out.isAdmin = true;
      out.needsNickname = false;
      if (!regmodalKnownNick(out)) out.nickname = 'GOD_EMPEROR';
    } else if (regmodalKnownNick(out)) {
      out.needsNickname = false;
    }
    return out;
  }
  function regmodalGuard() {
    try {
      const st = readStoredSession();
      if (!st || !st.sessionToken || !st.user || !st.user.needsNickname) return;
      if (!regmodalRegistered(st.user)) return;
      writeStoredSession(st.sessionToken, regmodalNormalize(st.user));
      const modal = document.getElementById('wotanNickModal');
      if (modal) modal.classList.remove('open');
    } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCfg() {
    return window.WOTAN_CONFIG || {};
  }

  function getApiUrl() {
    return String(getCfg().APPS_SCRIPT_URL || '').trim();
  }

  function resolveCountryCode(countryName) {
    const target = String(countryName || '').trim().toLowerCase();
    const list = Array.isArray(getCfg().COUNTRIES) ? getCfg().COUNTRIES : [];
    const hit = list.find(c => c && String(c.name || '').trim().toLowerCase() === target);
    return hit && hit.code ? String(hit.code).toLowerCase() : '';
  }

  function buildCountryOptionsHtml() {
    const list = Array.isArray(getCfg().COUNTRIES) ? getCfg().COUNTRIES : [];
    return ['<option value="">Select nationality / country * (required)</option>'].concat(
      list.map(c => {
        const name = typeof c === 'string' ? c : String((c && c.name) || '');
        if (!name) return '';
        const code = typeof c === 'object' && c && c.code ? String(c.code).toLowerCase() : resolveCountryCode(name);
        return `<option value="${esc(name)}" data-code="${esc(code)}">${esc(name)}</option>`;
      })
    ).join('');
  }

  function buildCarOptionsHtml() {
    const list = Array.isArray(getCfg().CARS) ? getCfg().CARS : [];
    return ['<option value="">Select NFSU2 primary car * (required)</option>'].concat(
      list.map(car => `<option value="${esc(car)}">${esc(car)}</option>`)
    ).join('');
  }

  function readStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : { sessionToken: '', user: null };
    } catch (_) {
      return { sessionToken: '', user: null };
    }
  }

  function writeStoredSession(sessionToken, user) {
    user = regmodalNormalize(user);
    const payload = JSON.stringify({ sessionToken: sessionToken || '', user: user || null });
    try { localStorage.setItem(SESSION_KEY, payload); } catch (_) {}
    try {
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY, newValue: payload }));
    } catch (_) {}
  }

  async function apiPostAction(payload) {
    const apiUrl = getApiUrl();
    if (!apiUrl) return { ok: false, error: 'APPS_SCRIPT_URL not configured.' };
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      return await res.json();
    } finally {
      window.clearTimeout(tid);
    }
  }

  function enhanceAuthModals() {
    const authModal = document.getElementById('wotanAuthModal');
    const authForm = document.getElementById('authEmailForm');
    const nickModal = document.getElementById('wotanNickModal');
    const nickForm = document.getElementById('nickModalForm');
    const cOpts = buildCountryOptionsHtml();
    const carOpts = buildCarOptionsHtml();

    if (authModal && authForm && !document.getElementById('authCountrySelect')) {
      const submitBtn = document.getElementById('authEmailSubmitBtn');
      const group = document.createElement('div');
      group.id = 'authRegFieldsGroup';
      group.className = 'auth-reg-fields';
      group.hidden = true;
      group.innerHTML = `
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="authCountrySelect"><span>NATIONALITY / COUNTRY</span><span class="auth-req-tag">* REQUIRED</span></label>
          <select id="authCountrySelect" class="pill-input pill-select">${cOpts}</select>
        </div>
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="authCarSelect"><span>PRIMARY CAR (NFSU2)</span><span class="auth-req-tag">* REQUIRED</span></label>
          <select id="authCarSelect" class="pill-input pill-select">${carOpts}</select>
        </div>
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="authDiscordInput"><span>DISCORD HANDLE</span><span class="auth-opt-tag">OPTIONAL</span></label>
          <input id="authDiscordInput" class="pill-input" type="text" maxlength="60" placeholder="Discord username (optional, e.g. @driver)">
        </div>
      `;
      if (submitBtn && submitBtn.parentNode === authForm) {
        authForm.insertBefore(group, submitBtn);
      } else {
        authForm.appendChild(group);
      }

      const providerStack = authModal.querySelector('.auth-provider-stack');
      if (providerStack && !document.getElementById('authOauthHint')) {
        const hint = document.createElement('p');
        hint.id = 'authOauthHint';
        hint.className = 'auth-oauth-hint';
        hint.textContent = 'New Google/GitHub pilots complete Nickname, Nationality & Car right after sign-in (Discord optional).';
        providerStack.insertAdjacentElement('afterend', hint);
      }

      const tabReg = document.getElementById('authTabRegister');
      const tabLogin = document.getElementById('authTabLogin');
      const cSel = document.getElementById('authCountrySelect');
      const carSel = document.getElementById('authCarSelect');
      const dIn = document.getElementById('authDiscordInput');
      const titleEl = document.getElementById('authModalTitle');
      const emailIn = document.getElementById('authEmailInput');
      const nickIn = document.getElementById('authEmailNickInput');
      let regTypeBox = document.getElementById('authRegTypeBox');
      if (!regTypeBox) {
        regTypeBox = document.createElement('label');
        regTypeBox.id = 'authRegTypeBox';
        regTypeBox.className = 'bv-reg-type-box';
        regTypeBox.setAttribute('for', 'authUseAnymail');
        regTypeBox.hidden = true;
        regTypeBox.innerHTML = `
          <input id="authUseAnymail" class="bv-reg-type-checkbox" type="checkbox">
          <span class="bv-reg-type-meta">
            <span class="bv-reg-type-title">Type of Registration:</span>
            <span class="bv-reg-type-choices">
              <span id="authRegOptNick" class="is-selected">Nickname</span>
              <span class="bv-reg-type-slash">/</span>
              <span id="authRegOptEmail">Anymail</span>
            </span>
          </span>
        `;
        authForm.insertBefore(regTypeBox, authForm.firstChild);
      }
      const useAnymailCb = document.getElementById('authUseAnymail');
      const regOptNick = document.getElementById('authRegOptNick');
      const regOptEmail = document.getElementById('authRegOptEmail');

      const syncModeUi = () => {
        const isReg = Boolean(tabReg && tabReg.classList.contains('active'));
        const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
        group.hidden = !isReg;
        if (regTypeBox) regTypeBox.hidden = !isReg;
        if (regOptNick) regOptNick.classList.toggle('is-selected', !isAnymail);
        if (regOptEmail) regOptEmail.classList.toggle('is-selected', isAnymail);
        if (emailIn) {
          if (isReg) {
            emailIn.type = 'email';
            emailIn.hidden = !isAnymail;
            emailIn.required = isAnymail;
            emailIn.placeholder = 'Your email (any provider)...';
          } else {
            emailIn.type = 'text';
            emailIn.hidden = false;
            emailIn.required = true;
            emailIn.placeholder = 'In-game nickname or any email...';
          }
        }
        if (cSel) cSel.required = isReg;
        if (carSel) carSel.required = isReg;
        if (titleEl) titleEl.textContent = isReg ? '// PILOT REGISTRATION' : '// PILOT LOGIN';
      };

      if (useAnymailCb) useAnymailCb.addEventListener('change', syncModeUi);
      if (cSel) {
        cSel.classList.toggle('is-placeholder', !cSel.value);
        cSel.addEventListener('change', () => cSel.classList.toggle('is-placeholder', !cSel.value));
      }
      if (carSel) {
        carSel.classList.toggle('is-placeholder', !carSel.value);
        carSel.addEventListener('change', () => carSel.classList.toggle('is-placeholder', !carSel.value));
      }
      if (tabReg) tabReg.addEventListener('click', () => setTimeout(syncModeUi, 0));
      if (tabLogin) tabLogin.addEventListener('click', () => setTimeout(syncModeUi, 0));
      syncModeUi();

      const stashDraft = () => {
        const cVal = String((cSel && cSel.value) || '').trim();
        const carVal = String((carSel && carSel.value) || '').trim();
        const dVal = String((dIn && dIn.value) || '').trim();
        const nVal = String((document.getElementById('authEmailNickInput') || {}).value || '').trim();
        if (cVal || carVal || dVal || nVal) {
          window.__wotanPendingRegDraft = {
            nickname: nVal,
            countryName: cVal,
            countryCode: resolveCountryCode(cVal),
            car1: carVal,
            discordHandle: dVal
          };
        }
      };
      const gBtn = document.getElementById('authGoogleDriveBtn');
      const ghBtn = document.getElementById('authGithubBtn');
      if (gBtn) gBtn.addEventListener('click', stashDraft, true);
      if (ghBtn) ghBtn.addEventListener('click', stashDraft, true);

      authForm.addEventListener('submit', async ev => {
        const isReg = Boolean(tabReg && tabReg.classList.contains('active'));
        if (!isReg) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();

        const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
        const email = isAnymail ? String((emailIn || {}).value || '').trim().toLowerCase() : '';
        const nick = String((nickIn || {}).value || '').trim();
        const password = String((document.getElementById('authPassInput') || {}).value || '');
        const passwordConfirm = String((document.getElementById('authPassConfirmInput') || {}).value || '');
        const countryName = String((cSel && cSel.value) || '').trim();
        const countryCode = resolveCountryCode(countryName);
        const car1 = String((carSel && carSel.value) || '').trim();
        const discordHandle = String((dIn && dIn.value) || '').trim();
        const status = document.getElementById('authModalStatus');
        const btn = document.getElementById('authEmailSubmitBtn');

        if (status) status.className = 'modal-status-msg';
        if (isAnymail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { if (status) status.textContent = 'Enter a valid email address or uncheck Anymail.'; return; }
        if (password.length < 6) { if (status) status.textContent = 'Password must have at least 6 characters.'; return; }
        if (password !== passwordConfirm) { if (status) status.textContent = 'Passwords do not match.'; return; }
        if (nick.length < 2) { if (status) status.textContent = 'Nickname must have at least 2 characters.'; return; }
        if (nick.indexOf('@') !== -1 || (email && nick.toLowerCase() === email)) { if (status) status.textContent = 'Nickname must be valid (no @ allowed).'; return; }
        if (!countryName) { if (status) status.textContent = 'Select your Nationality / Country (required).'; return; }
        if (!car1) { if (status) status.textContent = 'Select your NFSU2 Primary Car (required).'; return; }

        if (btn) { btn.disabled = true; btn.textContent = 'REGISTERING...'; }
        if (status) { status.className = 'modal-status-msg info'; status.textContent = 'Connecting to Pilot Vault Sheet Database...'; }
        try {
          const res = await apiPostAction({
            action: 'emailRegister',
            registrationType: isAnymail ? 'anymail' : 'nickname',
            email,
            nickname: nick,
            password,
            countryName,
            countryCode,
            car1,
            discordHandle
          });
          if (!res || !res.ok || !res.sessionToken || !res.user) {
            if (status) { status.className = 'modal-status-msg'; status.textContent = (res && res.error) || 'Registration failed.'; }
            return;
          }
          writeStoredSession(res.sessionToken, res.user);
          authModal.classList.remove('open');
          window.location.reload();
        } catch (_) {
          if (status) { status.className = 'modal-status-msg'; status.textContent = 'Network error communicating with Pilot Vault.'; }
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'REGISTER ACCOUNT >>>'; }
        }
      }, true);
    }

    if (nickModal && nickForm && !document.getElementById('nickModalCountry')) {
      const nickStatus = document.getElementById('nickModalStatus');
      const titleEl = document.getElementById('nickModalTitle');
      const descEl = nickForm.querySelector('.auth-modal-desc');
      const saveBtn = document.getElementById('nickSaveBtn');
      if (titleEl) titleEl.textContent = '// COMPLETE PILOT REGISTRATION';
      if (descEl) descEl.textContent = 'Set your unique driver nickname, Nationality & Primary Car to appear on Live Scoreboard (Discord is optional).';
      if (saveBtn) saveBtn.textContent = 'COMPLETE REGISTRATION >>>';

      const wrap = document.createElement('div');
      wrap.className = 'auth-reg-fields';
      wrap.innerHTML = `
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="nickModalCountry"><span>NATIONALITY / COUNTRY</span><span class="auth-req-tag">* REQUIRED</span></label>
          <select id="nickModalCountry" class="pill-input pill-select" required>${cOpts}</select>
        </div>
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="nickModalCar"><span>PRIMARY CAR (NFSU2)</span><span class="auth-req-tag">* REQUIRED</span></label>
          <select id="nickModalCar" class="pill-input pill-select" required>${carOpts}</select>
        </div>
        <div class="auth-field-wrap">
          <label class="auth-field-label" for="nickModalDiscord"><span>DISCORD HANDLE</span><span class="auth-opt-tag">OPTIONAL</span></label>
          <input id="nickModalDiscord" class="pill-input" type="text" maxlength="60" placeholder="Discord username (optional)">
        </div>
      `;
      if (nickStatus && nickStatus.parentNode === nickForm) {
        nickForm.insertBefore(wrap, nickStatus);
      } else {
        nickForm.appendChild(wrap);
      }

      const draft = window.__wotanPendingRegDraft || {};
      const nCSel = document.getElementById('nickModalCountry');
      const nCarSel = document.getElementById('nickModalCar');
      if (draft.countryName && nCSel) nCSel.value = draft.countryName;
      if (draft.car1 && nCarSel) nCarSel.value = draft.car1;
      if (draft.discordHandle) document.getElementById('nickModalDiscord').value = draft.discordHandle;
      if (nCSel) {
        nCSel.classList.toggle('is-placeholder', !nCSel.value);
        nCSel.addEventListener('change', () => nCSel.classList.toggle('is-placeholder', !nCSel.value));
      }
      if (nCarSel) {
        nCarSel.classList.toggle('is-placeholder', !nCarSel.value);
        nCarSel.addEventListener('change', () => nCarSel.classList.toggle('is-placeholder', !nCarSel.value));
      }

      nickForm.addEventListener('submit', async ev => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const st = readStoredSession();
        const input = document.getElementById('nickModalInput');
        const cEl = document.getElementById('nickModalCountry');
        const carEl = document.getElementById('nickModalCar');
        const dEl = document.getElementById('nickModalDiscord');
        const status = document.getElementById('nickModalStatus');
        const btn = document.getElementById('nickSaveBtn');
        const nick = String((input && input.value) || '').trim();
        const countryName = String((cEl && cEl.value) || '').trim();
        const countryCode = resolveCountryCode(countryName);
        const car1 = String((carEl && carEl.value) || '').trim();
        const discordHandle = String((dEl && dEl.value) || '').trim();
        const email = st.user && st.user.email ? String(st.user.email).toLowerCase() : '';

        if (nick.length < 2) { if (status) status.textContent = 'Nickname must contain at least 2 characters.'; return; }
        if (nick.indexOf('@') !== -1 || (email && nick.toLowerCase() === email)) { if (status) status.textContent = 'Nickname must be different from your email (no @ allowed).'; return; }
        if (!countryName) { if (status) status.textContent = 'Select your Nationality / Country (required).'; return; }
        if (!car1) { if (status) status.textContent = 'Select your NFSU2 Primary Car (required).'; return; }

        if (btn) { btn.disabled = true; btn.textContent = 'SAVING...'; }
        if (status) status.textContent = '';
        try {
          const res = await apiPostAction({
            action: 'setNickname',
            sessionToken: st.sessionToken,
            nickname: nick,
            countryName,
            countryCode,
            car1,
            discordHandle,
            requireProfileFields: true
          });
          if (!res || !res.ok || !res.user) {
            if (status) status.textContent = (res && res.error) || 'Failed to save pilot registration.';
            return;
          }
          window.__wotanPendingRegDraft = null;
          writeStoredSession(st.sessionToken, res.user);
          nickModal.classList.remove('open');
          window.location.reload();
        } catch (_) {
          if (status) status.textContent = 'Network error saving registration.';
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'COMPLETE REGISTRATION >>>'; }
        }
      }, true);
    }
  }

  function applyModalModeUi(mode, customDesc) {
    enhanceAuthModals();
    const modal = document.getElementById('wotanAuthModal');
    if (!modal) return;
    const desc = document.getElementById('authModalDesc');
    if (desc) {
      if (customDesc) {
        desc.textContent = customDesc;
        desc.hidden = false;
      } else {
        desc.hidden = true;
      }
    }
    const status = document.getElementById('authModalStatus');
    if (status) status.textContent = '';
    const tab = document.getElementById(mode === 'register' ? 'authTabRegister' : 'authTabLogin');
    if (tab) tab.click();
  }

  let suppressLoginReset = false;

  function openAdaptedAuthModal(mode, customDesc) {
    const loginBtn = document.getElementById('navLoginBtn');
    const authModalExisting = document.getElementById('wotanAuthModal');
    if (authModalExisting) {
      authModalExisting.classList.add('open');
    } else if (loginBtn) {
      suppressLoginReset = true;
      try { loginBtn.click(); } finally { suppressLoginReset = false; }
    }
    setTimeout(() => {
      applyModalModeUi(mode, customDesc);
    }, 15);
  }

  function syncNavButtons() {
    const slot = document.getElementById('navAuthSlot');
    if (!slot) return;
    const loginBtn = document.getElementById('navLoginBtn');
    if (!loginBtn) return;
    loginBtn.classList.add('nav-login-ghost-btn');
    if (!loginBtn.dataset.authModeResetBound) {
      loginBtn.dataset.authModeResetBound = '1';
      loginBtn.addEventListener('click', () => {
        if (suppressLoginReset) return;
        document.body.classList.remove('mobile-nav-open');
        const toggle = document.getElementById('navMobileToggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        setTimeout(() => applyModalModeUi('login', ''), 10);
      });
    }
    const existingRegBtn = document.getElementById('navRegisterBtn');
    if (existingRegBtn) existingRegBtn.remove();
}

  function attachGlobalApi() {
    const prev = window.WotanApp || {};
    let openAuthWrapped = prev.openAuthModal;
    if (typeof openAuthWrapped === 'function' && !openAuthWrapped.__wotanModeResetWrapped) {
      const origOpenAuth = openAuthWrapped;
      openAuthWrapped = function (cb, desc, opts) {
        const out = origOpenAuth.apply(this, arguments);
        const mode = opts && opts.mode === 'register' ? 'register' : 'login';
        setTimeout(() => applyModalModeUi(mode, desc || ''), 10);
        return out;
      };
      openAuthWrapped.__wotanModeResetWrapped = true;
    } else if (!openAuthWrapped) {
      openAuthWrapped = (_, desc, opts) => openAdaptedAuthModal(opts && opts.mode === 'register' ? 'register' : 'login', desc);
    }
    window.WotanApp = {
      ...prev,
      openAuthModal: openAuthWrapped,
      openRegisterModal: prev.openRegisterModal || ((_, desc) => openAdaptedAuthModal('register', desc)),
      apiPostAction: prev.apiPostAction || apiPostAction,
      getVaultState: prev.getVaultState || readStoredSession,
      resolveCountryCode: prev.resolveCountryCode || resolveCountryCode
    };
  }

  function boot() {
    regmodalGuard();
    attachGlobalApi();
    syncNavButtons();
    enhanceAuthModals();
    const obs = new MutationObserver(() => {
      regmodalGuard();
      syncNavButtons();
      enhanceAuthModals();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    const nickObs = new MutationObserver(() => regmodalGuard());
    nickObs.observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
    window.addEventListener('storage', ev => { if (!ev || ev.key === SESSION_KEY) regmodalGuard(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
