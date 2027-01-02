(function () {
  const CACHE_KEY = 'wotan_admin_http_cache_v1';
  const CACHE_TTL_MS = 10 * 60 * 1000;
  const CACHEABLE_ACTIONS = new Set(['parallaxRig', 'leagueData', 'infamousBook', 'crews', 'dvdsConfig']);
  const CACHEABLE_EVENTS = new Set(['bayview', 'league2027', 'mw']);
  const BOOTSTRAP_KEYS = {
    'a:leagueData:': 'leagueData',
    'a:infamousBook:all': 'infamousBook',
    'a:crews:league2027': 'crews',
    'a:dvdsConfig:': 'dvdsConfig',
    'a:parallaxRig:': 'parallaxRig',
    'e:bayview:': 'bayview',
    'e:league2027:': 'league2027'
  };
  const refreshedInSession = new Set();
  const origFetch = window.fetch.bind(window);
  let bootstrapPromise = null;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getApi() {
    try {
      const apiParam = new URLSearchParams(window.location.search).get('api');
      if (apiParam) return apiParam.trim();
    } catch (_) {}
    return String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  }

  function getSessionToken() {
    if (window.WotanApp && typeof window.WotanApp.getVaultState === 'function') {
      const s = window.WotanApp.getVaultState();
      if (s && s.sessionToken) return String(s.sessionToken);
    }
    try {
      const parsed = JSON.parse(localStorage.getItem('wotan_vault_session_v1') || '{}');
      return String(parsed.sessionToken || '');
    } catch (_) {
      return '';
    }
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeCache(map) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function clearCache() {
    try { localStorage.removeItem(CACHE_KEY); } catch (_) {}
    refreshedInSession.clear();
    bootstrapPromise = null;
  }

  function loadBootstrap(force) {
    if (bootstrapPromise && !force) return bootstrapPromise;
    const url = getApi();
    if (!url) return Promise.resolve(null);
    const token = getSessionToken();
    const bsUrl = url + '?action=adminBootstrap' + (token ? '&session=' + encodeURIComponent(token) : '');
    const bsAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const bsTimer = bsAbort ? setTimeout(() => { try { bsAbort.abort(); } catch (_) {} }, 12000) : 0;
    bootstrapPromise = origFetch(bsUrl, { cache: 'no-store', signal: bsAbort ? bsAbort.signal : undefined })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data || !data.ok) return null;
        const cur = readCache();
        const now = Date.now();
        Object.keys(BOOTSTRAP_KEYS).forEach(ck => {
          const field = BOOTSTRAP_KEYS[ck];
          if (data[field] !== undefined) {
            cur[ck] = { at: now, text: JSON.stringify(data[field]) };
            refreshedInSession.add(ck);
          }
        });
        if (data.suggestions !== undefined) {
          cur['p:listSuggestions'] = { at: now, text: JSON.stringify(data.suggestions) };
          refreshedInSession.add('p:listSuggestions');
        }
        writeCache(cur);
        return data;
      })
      .catch(() => null)
      .finally(() => { if (bsTimer) clearTimeout(bsTimer); });
    return bootstrapPromise;
  }

  function cacheKeyForUrl(rawUrl) {
    try {
      const u = new URL(String(rawUrl), window.location.href);
      if (u.hostname !== 'script.google.com') return '';
      const action = u.searchParams.get('action') || '';
      const event = u.searchParams.get('event') || '';
      if (action && CACHEABLE_ACTIONS.has(action)) {
        const extra = u.searchParams.get('book') || event || '';
        return 'a:' + action + ':' + extra;
      }
      if (!action && event && CACHEABLE_EVENTS.has(event)) {
        const season = u.searchParams.get('season') || '';
        return 'e:' + event + ':' + season;
      }
      return '';
    } catch (_) {
      return '';
    }
  }

  function parsePostAction(body) {
    if (typeof body !== 'string') return '';
    try { return String((JSON.parse(body) || {}).action || ''); } catch (_) { return ''; }
  }

  function jsonResp(text) {
    return new Response(text, { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  window.fetch = function (input, init) {
    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';

    if (method === 'POST' && urlStr.includes('script.google.com') && init) {
      const act = parsePostAction(init.body);
      if (act === 'listSuggestions') {
        const store = readCache();
        const hit = store['p:listSuggestions'];
        if (hit && hit.text) {
          if ((Date.now() - Number(hit.at || 0)) >= CACHE_TTL_MS) setTimeout(() => loadBootstrap(false), 0);
          return Promise.resolve(jsonResp(hit.text));
        }
        return loadBootstrap(false).then(bs => {
          if (bs && bs.suggestions !== undefined) return jsonResp(JSON.stringify(bs.suggestions));
          return origFetch(input, init);
        });
      }
      if (/^(save|delete|create|reset)/i.test(act)) {
        return origFetch(input, init).then(res => { clearCache(); return res; });
      }
      return origFetch(input, init);
    }

    if (method !== 'GET') return origFetch(input, init);
    const ck = cacheKeyForUrl(urlStr);
    if (!ck) return origFetch(input, init);

    const store = readCache();
    const entry = store[ck];
    const now = Date.now();
    if (entry && entry.text) {
      const fresh = (now - Number(entry.at || 0)) < CACHE_TTL_MS;
      if (!fresh || (!refreshedInSession.has(ck) && BOOTSTRAP_KEYS[ck])) {
        setTimeout(() => loadBootstrap(false), fresh ? 1200 : 0);
      }
      return Promise.resolve(jsonResp(entry.text));
    }

    if (BOOTSTRAP_KEYS[ck]) {
      return loadBootstrap(false).then(bs => {
        const field = BOOTSTRAP_KEYS[ck];
        if (bs && bs[field] !== undefined) return jsonResp(JSON.stringify(bs[field]));
        return origFetch(input, init);
      });
    }

    return origFetch(input, init).then(res => {
      if (res && res.ok) {
        res.clone().text().then(txt => {
          if (!txt) return;
          try { JSON.parse(txt); } catch (_) { return; }
          const cur = readCache();
          cur[ck] = { at: Date.now(), text: txt };
          writeCache(cur);
        }).catch(() => {});
      }
      return res;
    });
  };

  // Start the single coalesced bootstrap request IMMEDIATELY on script load (if cache cold/stale)!
  (function prewarm() {
    const store = readCache();
    const entry = store['a:leagueData:'];
    if (!entry || (Date.now() - Number(entry.at || 0)) >= CACHE_TTL_MS) {
      loadBootstrap(false);
    }
  })();

  // --- Left Sidebar + Embedded STATUS / ACHIEVEMENTS / APIS tabs inside /admin/ ---
  let statusActive = window.location.hash === '#status';
  let achActive = window.location.hash === '#achievements';
  let apisActive = window.location.hash === '#apis';
  let playersActive = window.location.hash === '#players';
  let notifActive = window.location.hash === '#notificacoes';
  let bvlActive = window.location.hash === '#bvl';
  let liveAchActive = window.location.hash === '#live_ach';
  let trackPayload = null;
  let trackPayloadAt = 0;
  let trackLoading = false;
  let trackTimer = 0;
  const trackSort = { bvl: 'views', live_ach: 'views' };
  let playersPayload = null;
  let playersLoading = false;
  let playersFilter = 'all';
  let playersSearch = '';
  let statusSort = 'views';
  let statusPayload = null;
  let statusLoading = false;
  let statusTimer = 0;
  let statusObserver = null;
  let mutatingDom = false;

  const EMBEDDED_IDS = ['adminEmbeddedStatusPanel', 'adminEmbeddedAchPanel', 'adminEmbeddedApisPanel', 'adminEmbeddedPlayersPanel', 'adminEmbeddedNotifPanel', 'adminEmbeddedBvlPanel', 'adminEmbeddedLiveAchPanel'];

  const ADMIN_SIDEBAR_GROUPS = [
    {
      label: 'COMPETIÇÃO & LIGA',
      items: [
        { type: 'adm', key: 'rounds', num: '01', text: 'RODADAS & KHAN' },
        { type: 'adm', key: 'scores', num: '02', text: 'LANÇAR PONTUAÇÕES' },
        { type: 'adm', key: 'registrations', num: '03', text: 'INSCRIÇÕES' },
        { type: 'adm', key: 'crews', num: '04', text: 'CREW LOGOS' },
        { type: 'adm', key: 'books', num: '05', text: 'PAST WINNERS CMS' }
      ]
    },
    {
      label: 'KHAN & LIVE HORUS',
      cls: 'is-khan-group',
      items: [
        { type: 'apis', id: 'admApisTabBtn', num: '06', text: 'APIS & KEYS (HORUS)', extraCls: 'is-apis-nav' },
        { type: 'adm', key: 'display-live', num: '07', text: 'DISPLAY LIVE' }
      ]
    },
    {
      label: 'STUDIO & VISUAL',
      items: [
        { type: 'adm', key: 'home-hero', num: '08', text: 'HOME HERO EFFECTS' },
        { type: 'adm', key: 'parallax', num: '09', text: 'PARALLAX RIG' },
        { type: 'adm', key: 'magazines', num: '10', text: 'MAGAZINES STUDIO' },
        { type: 'adm', key: 'dvds', num: '11', text: 'DVDS YOUTUBE' },
        { type: 'ach', id: 'admAchTabBtn', num: '12', text: 'ACHIEVEMENTS' }
      ]
    },
    {
      label: 'SISTEMA & TELEMETRIA',
      items: [
        { type: 'adm', key: 'save-codes', num: '13', text: 'REWARD CODES' },
        { type: 'adm', key: 'suggestions', num: '14', text: 'SUGGESTIONS' },
        { type: 'status', id: 'admStatusTabBtn', num: '15', text: 'STATUS & ACESSOS' },
        { type: 'players', id: 'admPlayersTabBtn', num: '16', text: 'PLAYERS REGISTRADOS' },
        { type: 'notif', id: 'admNotifTabBtn', num: '17', text: '🔔 DISPAROS / NOTIFICAÇÕES' },
        { type: 'bvl', id: 'admBvlTabBtn', num: '18', text: 'BVL' },
        { type: 'live_ach', id: 'admLiveAchTabBtn', num: '19', text: 'LIVE_ACH' }
      ]
    }
  ];

  function withObserverPaused(fn) {
    if (mutatingDom) return;
    mutatingDom = true;
    if (statusObserver) {
      try { statusObserver.disconnect(); } catch (_) {}
    }
    try {
      fn();
    } finally {
      if (statusObserver && document.documentElement) {
        try { statusObserver.observe(document.documentElement, { childList: true, subtree: true }); } catch (_) {}
      }
      mutatingDom = false;
    }
  }

  function formatDuration(ms) {
    const sec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
    if (m > 0) return m + 'm ' + String(s).padStart(2, '0') + 's';
    return s + 's';
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isFinite(d.getTime()) ? d.toLocaleString() : '—';
  }

  function sortedPages(pages) {
    const list = (Array.isArray(pages) ? pages : []).slice();
    if (statusSort === 'time') list.sort((a, b) => (b.totalTimeMs - a.totalTimeMs) || (b.views - a.views));
    else if (statusSort === 'avg') list.sort((a, b) => (b.avgTimeMs - a.avgTimeMs) || (b.views - a.views));
    else if (statusSort === 'last') list.sort((a, b) => (Date.parse(b.lastViewAt || '') || 0) - (Date.parse(a.lastViewAt || '') || 0));
    else list.sort((a, b) => (b.views - a.views) || (b.totalTimeMs - a.totalTimeMs));
    return list;
  }

  async function postAnalytics(payload) {
    const url = getApi();
    if (!url) throw new Error('APPS_SCRIPT_URL not configured.');
    const res = await origFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  function hideOtherPanels(wsRoot, hide) {
    const banner = document.getElementById('adminStatusBanner');
    if (!banner) return;
    let node = banner.nextElementSibling;
    while (node) {
      if (!EMBEDDED_IDS.includes(node.id)) {
        if (hide) {
          if (node.dataset.stPrevDisplay === undefined) node.dataset.stPrevDisplay = node.style.display || '';
          node.style.display = 'none';
        } else {
          if (node.dataset.stPrevDisplay !== undefined) {
            node.style.display = node.dataset.stPrevDisplay;
            delete node.dataset.stPrevDisplay;
          } else {
            node.style.display = '';
          }
        }
      }
      node = node.nextElementSibling;
    }
  }

  function ensureEmbeddedPanel(wsRoot, id, plainDiv) {
    let panel = document.getElementById(id);
    if (!panel) {
      panel = document.createElement(plainDiv ? 'div' : 'section');
      panel.id = id;
      if (!plainDiv) {
        panel.className = 'hud-card';
        panel.style.marginTop = '14px';
      }
      const banner = document.getElementById('adminStatusBanner');
      if (banner && banner.parentNode) banner.parentNode.insertBefore(panel, banner.nextSibling);
      else wsRoot.appendChild(panel);
    }
    return panel;
  }

  function ensureAchPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedAchPanel', false); }
  function ensurePanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedStatusPanel', false); }
  function ensureApisPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedApisPanel', true); }
  function ensurePlayersPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedPlayersPanel', true); }
  function ensureNotifPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedNotifPanel', true); }
  function ensureBvlPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedBvlPanel', false); }
  function ensureLiveAchPanel(wsRoot) { return ensureEmbeddedPanel(wsRoot, 'adminEmbeddedLiveAchPanel', false); }

  function showOnlyEmbeddedPanel(exceptId) {
    EMBEDDED_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = (id === exceptId) ? '' : 'none';
    });
  }

  function setSidebarLabel(btn, num, label) {
    if (!btn) return;
    btn.innerHTML = `<span class="adm-nav-num">${esc(num)}</span><span>${esc(label)}</span>`;
  }

  function buildSidebarShell(wsRoot, tabs) {
    if (!wsRoot || !tabs || tabs.dataset.sidebarBuilt === '1') return;

    const existingBtns = {};
    tabs.querySelectorAll('[data-adm-tab]').forEach(b => {
      existingBtns[b.dataset.admTab] = b;
    });
    const pubLink = tabs.querySelector('a.admin-action-btn');

    let shell = tabs.closest('.admin-layout-shell');
    if (!shell) {
      shell = document.createElement('div');
      shell.className = 'admin-layout-shell';

      const sidebar = document.createElement('aside');
      sidebar.className = 'admin-sidebar';
      sidebar.setAttribute('aria-label', 'Menu Administrativo');
      sidebar.innerHTML = '<div class="admin-sidebar-head"><span class="admin-sidebar-kicker">CONSOLE // MENU</span><span class="admin-sidebar-pill">ADMIN</span></div>';

      const contentCol = document.createElement('div');
      contentCol.className = 'admin-content-col';

      const nodesToMove = [];
      let cur = tabs.nextSibling;
      while (cur) {
        nodesToMove.push(cur);
        cur = cur.nextSibling;
      }

      tabs.parentNode.insertBefore(shell, tabs);
      sidebar.appendChild(tabs);
      shell.appendChild(sidebar);
      shell.appendChild(contentCol);
      nodesToMove.forEach(n => contentCol.appendChild(n));
    }

    tabs.classList.add('admin-sidebar-nav');
    tabs.innerHTML = '';

    let stBtn = document.getElementById('admStatusTabBtn');
    let achBtn = document.getElementById('admAchTabBtn');
    let apisBtn = document.getElementById('admApisTabBtn');
    let playersBtn = document.getElementById('admPlayersTabBtn');
    let notifBtn = document.getElementById('admNotifTabBtn');
    let bvlBtn = document.getElementById('admBvlTabBtn');
    let liveAchBtn = document.getElementById('admLiveAchTabBtn');

    ADMIN_SIDEBAR_GROUPS.forEach(group => {
      const grpEl = document.createElement('div');
      grpEl.className = 'admin-nav-group' + (group.cls ? ' ' + group.cls : '');
      const lbl = document.createElement('div');
      lbl.className = 'admin-nav-group-label';
      lbl.textContent = group.label;
      grpEl.appendChild(lbl);

      group.items.forEach(item => {
        let btn = null;
        if (item.type === 'adm') {
          btn = existingBtns[item.key];
          if (!btn) return;
          let labelText = item.text;
          if (item.key === 'suggestions') {
            const m = String(btn.textContent || '').match(/\(\d+\)/);
            if (m) labelText += ' ' + m[0];
          }
          setSidebarLabel(btn, item.num, labelText);
        } else {
          if (item.type === 'status') btn = stBtn;
          else if (item.type === 'ach') btn = achBtn;
          else if (item.type === 'apis') btn = apisBtn;
          else if (item.type === 'players') btn = playersBtn;
          else if (item.type === 'notif') btn = notifBtn;
          else if (item.type === 'bvl') btn = bvlBtn;
          else if (item.type === 'live_ach') btn = liveAchBtn;
          if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.id = item.id;
            btn.className = 'admin-tab-btn' + (item.extraCls ? ' ' + item.extraCls : '');
          }
          setSidebarLabel(btn, item.num, item.text);
          if (item.type === 'status') stBtn = btn;
          else if (item.type === 'ach') achBtn = btn;
          else if (item.type === 'apis') apisBtn = btn;
          else if (item.type === 'players') playersBtn = btn;
          else if (item.type === 'notif') notifBtn = btn;
          else if (item.type === 'bvl') bvlBtn = btn;
          else if (item.type === 'live_ach') liveAchBtn = btn;
        }
        grpEl.appendChild(btn);
      });
      tabs.appendChild(grpEl);
    });

    if (pubLink) {
      const footer = document.createElement('div');
      footer.className = 'admin-sidebar-footer';
      pubLink.classList.add('admin-sidebar-public-link');
      footer.appendChild(pubLink);
      tabs.appendChild(footer);
    }

    tabs.dataset.sidebarBuilt = '1';
  }

  function renderEmbeddedStatus(msg, isError) {
    withObserverPaused(() => {
      const wsRoot = document.getElementById('adminWorkspaceRoot');
      if (!wsRoot) return;
      const panel = ensurePanel(wsRoot);
      panel.style.display = '';
      hideOtherPanels(wsRoot, true);

      const data = statusPayload || { pages: [], totals: { pagesCount: 0, views: 0, totalTimeMs: 0, avgTimeMs: 0 }, generatedAt: '' };
      const totals = data.totals || {};
      const rows = sortedPages(data.pages);
      const totalViews = Number(totals.views || 0);
      const rowsHtml = rows.length ? rows.map(row => {
        const share = totalViews > 0 ? ((Number(row.views || 0) / totalViews) * 100) : 0;
        return `
          <tr>
            <td><a class="st-path-link" href="${esc(row.pagePath)}" target="_blank" rel="noopener">${esc(row.pagePath)}</a></td>
            <td class="num"><strong>${Number(row.views || 0).toLocaleString()}</strong></td>
            <td class="num">${esc(formatDuration(row.totalTimeMs))}</td>
            <td class="num">${esc(formatDuration(row.avgTimeMs))}</td>
            <td><span class="st-bar"><i style="width:${Math.min(100, share).toFixed(1)}%"></i></span><span>${share.toFixed(1)}%</span></td>
            <td>${esc(formatDate(row.lastViewAt))}</td>
          </tr>`;
      }).join('') : `<tr><td colspan="6" class="st-empty">${statusLoading ? 'Carregando estatísticas…' : 'Nenhuma visualização de terceiros registrada ainda.'}</td></tr>`;

      panel.innerHTML = `
        <div class="hud-card-header" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <span><span class="hud-header-accent">ANALYTICS //</span> SITE STATUS (ADMIN ONLY)</span>
          <div class="st-actions">
            <label class="st-toggle"><input type="checkbox" id="admStAuto" ${statusTimer ? 'checked' : ''}> Auto 30s</label>
            <button type="button" class="st-btn is-primary" id="admStRefresh" ${statusLoading ? 'disabled' : ''}>${statusLoading ? 'CARREGANDO…' : 'REFRESH'}</button>
            <a class="st-btn" href="/status/" target="_blank" rel="noopener">ABRIR /status/</a>
            <button type="button" class="st-btn is-danger" id="admStReset">RESET</button>
          </div>
        </div>
        <div class="hud-card-body">
          <p class="st-sub" style="margin:0 0 14px;">Visitas acumuladas de terceiros (cada F5 = +1 join) e tempo visível na tela. Conta admin (<code>wotanrace@gmail.com</code>) excluída no client e no servidor.</p>
          <div class="st-kpis">
            <div class="st-kpi"><span>TOTAL VIEWS (JOINS + F5)</span><strong>${Number(totals.views || 0).toLocaleString()}</strong></div>
            <div class="st-kpi"><span>TOTAL SCREEN TIME</span><strong>${esc(formatDuration(totals.totalTimeMs))}</strong></div>
            <div class="st-kpi"><span>AVG. TIME / VIEW</span><strong>${esc(formatDuration(totals.avgTimeMs))}</strong></div>
            <div class="st-kpi"><span>TRACKED PAGES</span><strong>${Number(totals.pagesCount || 0).toLocaleString()}</strong></div>
          </div>
          <div class="st-panel">
            <div class="st-panel-head">
              <span>Atualizado: ${esc(data.generatedAt ? formatDate(data.generatedAt) : '—')}</span>
              <div class="st-sort-group">
                <button type="button" class="st-sort-btn ${statusSort === 'views' ? 'active' : ''}" data-st-sort="views">VIEWS</button>
                <button type="button" class="st-sort-btn ${statusSort === 'time' ? 'active' : ''}" data-st-sort="time">TIME</button>
                <button type="button" class="st-sort-btn ${statusSort === 'avg' ? 'active' : ''}" data-st-sort="avg">AVG</button>
                <button type="button" class="st-sort-btn ${statusSort === 'last' ? 'active' : ''}" data-st-sort="last">LATEST</button>
              </div>
            </div>
            <div class="st-table-wrap">
              <table class="st-table">
                <thead>
                  <tr><th>PAGE</th><th class="num">VIEWS</th><th class="num">SCREEN TIME</th><th class="num">AVG / VIEW</th><th>SHARE</th><th>LAST VIEW</th></tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>
          ${window.WotanStatusInsights ? window.WotanStatusInsights.renderExtrasHtml(data) : ''}
          <div class="st-status ${isError ? 'is-error' : ''}">${esc(msg || '')}</div>
        </div>
      `;

      document.getElementById('admStRefresh')?.addEventListener('click', () => loadEmbeddedStatus(true));
      document.getElementById('admStAuto')?.addEventListener('change', ev => {
        if (ev.target.checked) {
          clearInterval(statusTimer);
          statusTimer = window.setInterval(() => { if (statusActive) loadEmbeddedStatus(false); }, 30000);
        } else {
          clearInterval(statusTimer);
          statusTimer = 0;
        }
      });
      document.getElementById('admStReset')?.addEventListener('click', async () => {
        if (!window.confirm('Zerar TODOS os contadores de views e tempo de tela?')) return;
        if (!window.confirm('Confirmação final: isso não pode ser desfeito. Limpar agora?')) return;
        const token = getSessionToken();
        if (!token) return;
        try {
          const res = await postAnalytics({ action: 'resetPageAnalytics', sessionToken: token });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Reset failed.');
          await loadEmbeddedStatus(true);
        } catch (err) {
          renderEmbeddedStatus('Erro ao zerar: ' + (err.message || err), true);
        }
      });
      panel.querySelectorAll('[data-st-sort]').forEach(btn => {
        btn.addEventListener('click', () => {
          statusSort = btn.dataset.stSort || 'views';
          renderEmbeddedStatus('', false);
        });
      });
    });
  }

  async function loadEmbeddedStatus(showBusy) {
    const token = getSessionToken();
    if (!token) { renderEmbeddedStatus('Faça login com a conta admin.', true); return; }
    if (statusLoading) return;
    statusLoading = true;
    if (showBusy) renderEmbeddedStatus('Carregando estatísticas…', false);
    try {
      const res = await postAnalytics({ action: 'getPageAnalytics', sessionToken: token });
      if (!res || !res.ok) throw new Error((res && res.error) || 'Erro ao carregar status.');
      statusPayload = res;
      statusLoading = false;
      if (statusActive) renderEmbeddedStatus('', false);
    } catch (err) {
      statusLoading = false;
      if (statusActive) renderEmbeddedStatus('Erro: ' + (err.message || err), true);
    }
  }

  function activateStatusTab(forceReload) {
    statusActive = true;
    achActive = false;
    apisActive = false;
    playersActive = false;
    notifActive = false;
    bvlActive = false;
    liveAchActive = false;
    clearInterval(trackTimer);
    trackTimer = 0;
    if (window.location.hash !== '#status') {
      try { window.history.replaceState(null, '', '#status'); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    const tabs = wsRoot && wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById('admStatusTabBtn');
    withObserverPaused(() => {
      showOnlyEmbeddedPanel('adminEmbeddedStatusPanel');
      if (tabs && btn) {
        tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      }
    });
    if (forceReload || (!statusPayload && !statusLoading)) {
      if (!statusLoading) loadEmbeddedStatus(true);
      else renderEmbeddedStatus('Carregando estatísticas…', false);
    } else {
      renderEmbeddedStatus('', false);
    }
  }

  function activateAchTab(forceReload) {
    achActive = true;
    statusActive = false;
    apisActive = false;
    playersActive = false;
    notifActive = false;
    bvlActive = false;
    liveAchActive = false;
    clearInterval(trackTimer);
    trackTimer = 0;
    clearInterval(statusTimer);
    statusTimer = 0;
    if (window.location.hash !== '#achievements') {
      try { window.history.replaceState(null, '', '#achievements'); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const tabs = wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById('admAchTabBtn');
    let panel = null;
    withObserverPaused(() => {
      panel = ensureAchPanel(wsRoot);
      showOnlyEmbeddedPanel('adminEmbeddedAchPanel');
      hideOtherPanels(wsRoot, true);
      if (tabs && btn) {
        tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      }
    });
    if (panel && window.WotanAchievementsStudio && typeof window.WotanAchievementsStudio.mount === 'function') {
      window.WotanAchievementsStudio.mount(panel, Boolean(forceReload));
    } else if (panel) {
      panel.innerHTML = '<div class="hud-card-body">Achievements Studio script not loaded.</div>';
    }
  }

  function activateApisTab() {
    apisActive = true;
    statusActive = false;
    achActive = false;
    playersActive = false;
    notifActive = false;
    bvlActive = false;
    liveAchActive = false;
    clearInterval(trackTimer);
    trackTimer = 0;
    clearInterval(statusTimer);
    statusTimer = 0;
    if (window.location.hash !== '#apis') {
      try { window.history.replaceState(null, '', '#apis'); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const tabs = wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById('admApisTabBtn');
    let panel = null;
    withObserverPaused(() => {
      panel = ensureApisPanel(wsRoot);
      showOnlyEmbeddedPanel('adminEmbeddedApisPanel');
      hideOtherPanels(wsRoot, true);
      if (tabs && btn) {
        tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      }
    });
    if (panel && window.WotanHorusApis && typeof window.WotanHorusApis.mount === 'function') {
      window.WotanHorusApis.mount(panel, { khanUrl: '../khan/' });
    } else if (panel) {
      panel.innerHTML = '<section class="hud-card"><div class="hud-card-body">Horus APIs module não carregado.</div></section>';
    }
  }


  function playersRows() {
    const data = playersPayload || { profiles: [], verified: new Set() };
    let rows = data.profiles.slice();
    if (playersFilter === 'site') rows = rows.filter(r => r.source === 'WEBSITE' || data.verified.has(r.key));
    else if (playersFilter === 'discord') rows = rows.filter(r => r.discordId);
    else if (playersFilter === 'verified') rows = rows.filter(r => data.verified.has(r.key));
    else if (playersFilter === 'unlinked') rows = rows.filter(r => (r.source === 'WEBSITE') && !r.discordId);
    if (playersSearch) rows = rows.filter(r => r.key.includes(playersSearch) || String(r.discordHandle || '').toLowerCase().includes(playersSearch));
    rows.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || a.key.localeCompare(b.key));
    return rows;
  }

  function renderPlayers(msg, isError) {
    withObserverPaused(() => {
      const wsRoot = document.getElementById('adminWorkspaceRoot');
      if (!wsRoot) return;
      const panel = ensurePlayersPanel(wsRoot);
      panel.style.display = '';
      hideOtherPanels(wsRoot, true);
      const data = playersPayload || { profiles: [], verified: new Set() };
      const rows = playersRows();
      const total = data.profiles.length;
      const siteCount = data.profiles.filter(r => r.source === 'WEBSITE' || data.verified.has(r.key)).length;
      const linkedCount = data.profiles.filter(r => r.discordId).length;
      const verifiedCount = data.profiles.filter(r => data.verified.has(r.key)).length;
      const body = rows.length ? rows.map(r => {
        const verified = data.verified.has(r.key);
        const discord = r.discordId
          ? '<span style="color:#57f287;font-weight:700;">VINCULADO</span>' + (r.discordHandle ? '<br><small>@' + esc(r.discordHandle) + '</small>' : '')
          : '<span style="color:#ff6b6b;font-weight:700;">SEM DISCORD</span>' + (r.discordHandle ? '<br><small>@' + esc(r.discordHandle) + ' (digitado)</small>' : '');
        return '<tr><td><strong>' + esc(r.nickname) + '</strong>' + (verified ? ' <span title="Verificado: site + Discord" style="color:#2f80ff;">✔</span>' : '') + '</td>'
          + '<td>' + esc(r.nationality || '—') + '</td><td>' + esc(r.car || '—') + '</td>'
          + '<td>' + esc(r.source || '—') + '</td>'
          + '<td>' + (r.updatedAt ? esc(formatDate(r.updatedAt)) : '—') + '</td>'
          + '<td>' + discord + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="st-empty">' + (playersLoading ? 'Carregando players…' : 'Nenhum player neste filtro.') + '</td></tr>';
      const filterBtn = (key, label) => '<button type="button" data-players-filter="' + key + '" class="admin-tab-btn' + (playersFilter === key ? ' active' : '') + '" style="padding:6px 12px;">' + label + '</button>';
      panel.innerHTML = '<section class="hud-card"><div class="hud-card-header"><span><span class="hud-header-accent">ADMIN //</span> PLAYERS REGISTRADOS</span></div>'
        + '<div class="hud-card-body">'
        + (msg ? '<p style="color:' + (isError ? '#ff6b6b' : '#9fd') + ';">' + esc(msg) + '</p>' : '')
        + '<p style="opacity:.85;">Total: <strong>' + total + '</strong> perfis · Site: <strong>' + siteCount + '</strong> · Discord vinculado: <strong>' + linkedCount + '</strong> · Verificados (site+Discord): <strong>' + verifiedCount + '</strong></p>'
        + '<p style="opacity:.6;font-size:.85em;">A data é a última atualização do perfil — o banco ainda não guarda a data original do registro. ✔ = selo verificado.</p>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0;">'
        + filterBtn('all', 'TODOS') + filterBtn('site', 'SITE') + filterBtn('discord', 'COM DISCORD') + filterBtn('verified', 'VERIFICADOS ✔') + filterBtn('unlinked', 'SITE SEM DISCORD')
        + '<input id="admPlayersSearch" type="search" placeholder="Buscar nickname/handle…" value="' + esc(playersSearch) + '" style="flex:1;min-width:180px;padding:8px;background:#0a0f0a;color:#eee;border:1px solid #2a3;">'
        + '<button type="button" id="admPlayersReload" class="admin-tab-btn" style="padding:6px 12px;">ATUALIZAR</button></div>'
        + '<div style="overflow:auto;max-height:65vh;"><table class="st-table" style="width:100%;border-collapse:collapse;"><thead><tr>'
        + '<th style="text-align:left;">NICKNAME</th><th style="text-align:left;">PAÍS</th><th style="text-align:left;">CARRO</th><th style="text-align:left;">ORIGEM</th><th style="text-align:left;">ÚLT. ATUALIZAÇÃO</th><th style="text-align:left;">DISCORD</th>'
        + '</tr></thead><tbody>' + body + '</tbody></table></div>'
        + '<p style="opacity:.7;">Mostrando ' + rows.length + ' de ' + total + '.</p>'
        + '</div></section>';
      panel.querySelectorAll('[data-players-filter]').forEach(btn => btn.addEventListener('click', () => { playersFilter = btn.dataset.playersFilter; renderPlayers('', false); }));
      const search = panel.querySelector('#admPlayersSearch');
      if (search) search.addEventListener('input', () => { playersSearch = search.value.trim().toLowerCase(); const pos = search.selectionStart; renderPlayers('', false); const again = panel.querySelector('#admPlayersSearch'); if (again) { again.focus(); again.setSelectionRange(pos, pos); } });
      const reload = panel.querySelector('#admPlayersReload');
      if (reload) reload.addEventListener('click', () => loadPlayers(true));
    });
  }

  async function loadPlayers(force) {
    if (playersLoading) return;
    if (playersPayload && !force) { renderPlayers('', false); return; }
    playersLoading = true;
    renderPlayers('Carregando players…', false);
    try {
      const base = getApi();
      if (!base) throw new Error('APPS_SCRIPT_URL não configurada.');
      const [profilesRes, verifiedRes] = await Promise.all([
        origFetch(base + '?action=driverProfiles').then(r => r.json()),
        origFetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers').then(r => r.json()).catch(() => ({ nicknames: [] }))
      ]);
      const list = Array.isArray(profilesRes.profiles) ? profilesRes.profiles : Object.values(profilesRes.profiles || {});
      playersPayload = {
        profiles: list.map(p => ({ ...p, key: String(p.nickname || '').trim().toLowerCase() })).filter(p => p.key),
        verified: new Set((verifiedRes.nicknames || []).map(n => String(n).trim().toLowerCase()))
      };
      playersLoading = false;
      renderPlayers('', false);
    } catch (error) {
      playersLoading = false;
      renderPlayers('Falha ao carregar players: ' + (error && error.message ? error.message : error), true);
    }
  }

  function activatePlayersTab(forceReload) {
    playersActive = true;
    notifActive = false;
    statusActive = false;
    achActive = false;
    apisActive = false;
    bvlActive = false;
    liveAchActive = false;
    clearInterval(trackTimer);
    trackTimer = 0;
    clearInterval(statusTimer);
    statusTimer = 0;
    if (window.location.hash !== '#players') {
      try { window.history.replaceState(null, '', '#players'); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const tabs = wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById('admPlayersTabBtn');
    withObserverPaused(() => {
      ensurePlayersPanel(wsRoot);
      showOnlyEmbeddedPanel('adminEmbeddedPlayersPanel');
      hideOtherPanels(wsRoot, true);
      if (tabs && btn) tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
    loadPlayers(Boolean(forceReload));
  }

  async function renderNotif(msg, isError) {
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const panel = ensureNotifPanel(wsRoot);
    panel.style.display = '';
    let history = [];
    try {
      const token = getSessionToken();
      const res = await postAnalytics({ action: 'adminListNotifications', sessionToken: token });
      if (res && res.ok) history = res.notifications || [];
    } catch (_) {}
    const rows = history.length ? history.map(n =>
      '<tr><td>' + esc(String(n.createdAt || '').slice(0, 16).replace('T', ' ')) + '</td>'
      + '<td>' + (n.target === 'all' ? '🌐 GLOBAL' : '👤 ' + esc(n.target)) + '</td>'
      + '<td><strong>' + esc(n.title) + '</strong><br><span style="opacity:.75;">' + esc(n.body) + '</span></td>'
      + '<td>' + Number(n.readCount || 0) + ' leram</td></tr>').join('')
      : '<tr><td colspan="4" class="st-empty">Nenhum disparo ainda.</td></tr>';
    panel.innerHTML = '<section class="hud-card"><div class="hud-card-header"><span><span class="hud-header-accent">ADMIN //</span> 🔔 DISPAROS DE NOTIFICAÇÃO</span></div>'
      + '<div class="hud-card-body">'
      + (msg ? '<p style="color:' + (isError ? '#ff6b6b' : '#9fd') + ';">' + esc(msg) + '</p>' : '')
      + '<p style="opacity:.85;">Dispara pro sininho 🔔 do perfil dos players. <strong>GLOBAL</strong> = todo mundo logado. <strong>Personalizado</strong> = só o nickname alvo.</p>'
      + '<div style="display:grid;gap:10px;max-width:720px;">'
      + '<label>ALVO<select id="admNotifTargetType" style="display:block;width:100%;padding:9px;background:#0a0f0a;color:#eee;border:1px solid #2a3;"><option value="all">🌐 GLOBAL — todos os players</option><option value="player">👤 PERSONALIZADO — um player</option></select></label>'
      + '<label id="admNotifNickWrap" style="display:none;">NICKNAME DO PLAYER<input id="admNotifNick" type="text" placeholder="Ex.: Kix_34" style="display:block;width:100%;padding:9px;background:#0a0f0a;color:#eee;border:1px solid #2a3;"></label>'
      + '<label>TÍTULO<input id="admNotifTitle" type="text" maxlength="120" placeholder="Ex.: GOAT CUP sábado!" style="display:block;width:100%;padding:9px;background:#0a0f0a;color:#eee;border:1px solid #2a3;"></label>'
      + '<label>MENSAGEM<textarea id="admNotifBody" maxlength="600" rows="3" placeholder="Texto da notificação..." style="display:block;width:100%;padding:9px;background:#0a0f0a;color:#eee;border:1px solid #2a3;"></textarea></label>'
      + '<label>LINK (OPCIONAL)<input id="admNotifLink" type="text" placeholder="/battle_cards/ ou https://..." style="display:block;width:100%;padding:9px;background:#0a0f0a;color:#eee;border:1px solid #2a3;"></label>'
      + '<button type="button" id="admNotifSend" class="admin-tab-btn" style="padding:12px;font-weight:900;">🔔 DISPARAR NOTIFICAÇÃO</button>'
      + '</div>'
      + '<h4 style="margin:22px 0 8px;">HISTÓRICO DE DISPAROS</h4>'
      + '<div style="overflow:auto;max-height:50vh;"><table class="st-table" style="width:100%;border-collapse:collapse;"><thead><tr><th style="text-align:left;">DATA</th><th style="text-align:left;">ALVO</th><th style="text-align:left;">NOTIFICAÇÃO</th><th style="text-align:left;">LEITURAS</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      + '</div></section>';
    const typeSel = panel.querySelector('#admNotifTargetType');
    const nickWrap = panel.querySelector('#admNotifNickWrap');
    if (typeSel) typeSel.addEventListener('change', () => { nickWrap.style.display = typeSel.value === 'player' ? '' : 'none'; });
    const sendBtn = panel.querySelector('#admNotifSend');
    if (sendBtn) sendBtn.addEventListener('click', async () => {
      const target = typeSel && typeSel.value === 'player'
        ? String(panel.querySelector('#admNotifNick').value || '').trim()
        : 'all';
      if (!target) { renderNotif('Informe o nickname do player alvo.', true); return; }
      sendBtn.disabled = true;
      sendBtn.textContent = 'DISPARANDO...';
      try {
        const res = await postAnalytics({
          action: 'adminSendNotification',
          sessionToken: getSessionToken(),
          target,
          title: panel.querySelector('#admNotifTitle').value,
          body: panel.querySelector('#admNotifBody').value,
          link: panel.querySelector('#admNotifLink').value
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Falha no disparo.');
        renderNotif('🔔 Notificação disparada para ' + (target === 'all' ? 'TODOS os players' : target) + '.', false);
      } catch (error) {
        renderNotif('Falha: ' + (error && error.message ? error.message : error), true);
      }
    });
  }

  function activateNotifTab(forceReload) {
    notifActive = true;
    playersActive = false;
    statusActive = false;
    achActive = false;
    apisActive = false;
    bvlActive = false;
    liveAchActive = false;
    clearInterval(trackTimer);
    trackTimer = 0;
    clearInterval(statusTimer);
    statusTimer = 0;
    if (window.location.hash !== '#notificacoes') {
      try { window.history.replaceState(null, '', '#notificacoes'); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const tabs = wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById('admNotifTabBtn');
    withObserverPaused(() => {
      ensureNotifPanel(wsRoot);
      showOnlyEmbeddedPanel('adminEmbeddedNotifPanel');
      hideOtherPanels(wsRoot, true);
      if (tabs && btn) tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
    renderNotif('', false);
  }


  // --- bvl / live_ach tabs (bvl1 2027-01-01; bvl2/bvl3/bvl4 fixes same day) ---
  // bvl4: dono printou de novo 21:08 "Carregando" + timeout 20s logado.
  // Soma dos timeouts em serie no bvl3: front 20s neutro + 0,8s + 20s
  // legacy = 40,8s pior caso; worker verify Apps Script ate 15s no caminho
  // critico; prewarm 1,5s depois, requisicao separada da do clique e sem
  // renderizar ao chegar; sem cache local, todo F5 comecava do "—".
  // Statistics/status e 1 hop direto sem espera em serie. bvl4 iguala:
  // cache local renderiza na hora, orcamento total 7s, leitura unica
  // compartilhada prewarm/clique, verify com deadline no worker.
  // bvl3: the read timed out at 20s in the owner's browser because admin
  // verification in the worker called the heavy Apps Script
  // getPageAnalytics (12s timeout + retry = up to 24s) and cached timeouts
  // as "not admin". Worker now verifies once, single-flight, caches the
  // verdict 60min, never caches unknown; this front prewarms the read in
  // the background on admin load so the click is served from that cache,
  // and no longer retries the same read 3x (stampede). Table shows the
  // numeric user ID and the SOURCE (where the popup was opened).
  // Bayview Live driver-popup opens (bvl) and achievement-card opens
  // (live_ach) with visible screen time. Data lives in the dedicated
  // counter worker, never in PageAnalytics, so STATUS & ACESSOS and
  // /status/ are not contaminated. Read is admin-gated in the worker via
  // the existing Apps Script admin check.
  // bvl2: the read used to go to wotan-bvl-analytics.../report and died in
  // the owner's browser as "Failed to fetch" (no HTTP status at all)
  // while the worker answered fine from outside -- "analytics" in the
  // hostname is a classic adblock/tracking-protection filter token, and
  // a client-side block rejects fetch() exactly like that. Primary read
  // is now the neutral wotan-bvl-live front door (/summary, service-bound
  // to the same store); the old URL stays only as a last fallback.
  const TRACK_REPORT_URLS = [
    'https://wotan-bvl-live.elementalmovlabel.workers.dev/summary',
    'https://wotan-bvl-analytics.elementalmovlabel.workers.dev/report'
  ];
  let trackError = '';
  const TRACK_TABS = {
    bvl: {
      panelId: 'adminEmbeddedBvlPanel', btnId: 'admBvlTabBtn', hash: '#bvl',
      title: 'BVL // DRIVER POPUP ACCESSES (BAYVIEW LIVE)',
      sub: 'Abertura do popup de perfil de cada driver na Bayview Live (cada abertura = +1 no contador daquele driver, ID numérico estável) e tempo visível com o popup aberto. SOURCE = de onde a popup abriu. Conta admin excluída no client e no servidor. Não entra no STATUS & ACESSOS.',
      col: 'DRIVER', trackedLabel: 'DRIVERS TRACKED', empty: 'Nenhuma abertura de popup registrada ainda.',
      data: () => (trackPayload && trackPayload.bvl) || null
    },
    live_ach: {
      panelId: 'adminEmbeddedLiveAchPanel', btnId: 'admLiveAchTabBtn', hash: '#live_ach',
      title: 'LIVE_ACH // ACHIEVEMENT READS (BAYVIEW LIVE)',
      sub: 'Achievement mais aberto/lido dentro da Bayview Live (cada abertura do card = +1; girar o card não reconta) e tempo visível com o card aberto. Conta admin excluída no client e no servidor. Não entra no STATUS & ACESSOS.',
      col: 'ACHIEVEMENT', trackedLabel: 'ACHIEVEMENTS TRACKED', empty: 'Nenhuma abertura de achievement registrada ainda.',
      data: () => (trackPayload && trackPayload.liveAch) || null
    }
  };

  // bvl4 (statistics-style): ultimo dado bom em localStorage renderiza NA
  // HORA ao abrir a aba (inclusive caindo direto no #bvl), atualizacao vai
  // atras. Payload parcial/vazio ou com contador menor que o ultimo bom
  // NUNCA sobrescreve o dado bom.
  const TRACK_CACHE_KEY = 'wotan_bvl_lastgood_v1';
  function validTrackPayload(d) {
    return Boolean(d && d.ok === true && d.bvl && Array.isArray(d.bvl.rows) && d.bvl.totals &&
      d.liveAch && Array.isArray(d.liveAch.rows) && d.liveAch.totals);
  }
  function acceptTrackPayload(data) {
    if (!validTrackPayload(data)) return false;
    if (trackPayload &&
        (Number(data.bvl.totals.opens || 0) < Number(trackPayload.bvl.totals.opens || 0) ||
         Number(data.liveAch.totals.opens || 0) < Number(trackPayload.liveAch.totals.opens || 0))) {
      return false; // contador so cresce: payload menor = parcial/velho
    }
    trackPayload = data;
    trackPayloadAt = Date.now();
    trackError = '';
    try { localStorage.setItem(TRACK_CACHE_KEY, JSON.stringify({ at: trackPayloadAt, payload: data })); } catch (_) {}
    return true;
  }
  (function loadTrackCache() {
    try {
      const c = JSON.parse(localStorage.getItem(TRACK_CACHE_KEY) || 'null');
      if (c && validTrackPayload(c.payload)) {
        trackPayload = c.payload;
        trackPayloadAt = Number(c.at || 0);
      }
    } catch (_) {}
  })();

  function sortedTrackRows(kind, rows) {
    const list = (Array.isArray(rows) ? rows : []).slice();
    const sort = trackSort[kind];
    if (sort === 'time') list.sort((a, b) => (b.totalTimeMs - a.totalTimeMs) || (b.opens - a.opens));
    else if (sort === 'avg') list.sort((a, b) => (b.avgTimeMs - a.avgTimeMs) || (b.opens - a.opens));
    else if (sort === 'last') list.sort((a, b) => (Date.parse(b.lastOpenAt || '') || 0) - (Date.parse(a.lastOpenAt || '') || 0));
    else list.sort((a, b) => (b.opens - a.opens) || (b.totalTimeMs - a.totalTimeMs));
    return list;
  }

  function renderTrackTab(kind, msg, isError) {
    if (kind === 'bvl' ? !bvlActive : !liveAchActive) return;
    const cfg = TRACK_TABS[kind];
    withObserverPaused(() => {
      const wsRoot = document.getElementById('adminWorkspaceRoot');
      if (!wsRoot) return;
      const panel = kind === 'bvl' ? ensureBvlPanel(wsRoot) : ensureLiveAchPanel(wsRoot);
      panel.style.display = '';
      hideOtherPanels(wsRoot, true);
      const hasData = Boolean(cfg.data());
      const data = cfg.data() || { rows: [], totals: { tracked: 0, opens: 0, totalTimeMs: 0, avgTimeMs: 0 } };
      const totals = data.totals || {};
      // A failed read is NOT zero opens: without a payload the KPIs show
      // an em dash, never 0 presented as real data.
      const kpi = v => hasData ? v : '—';
      const rows = sortedTrackRows(kind, data.rows);
      const totalOpens = Number(totals.opens || 0);
      const rowsHtml = !hasData && trackError && !trackLoading
        ? `<tr><td colspan="8" class="st-empty">Leitura falhou — sem dado para mostrar (isto não é zero). ${esc(trackError)}</td></tr>`
        : rows.length ? rows.map(row => {
        const share = totalOpens > 0 ? ((Number(row.opens || 0) / totalOpens) * 100) : 0;
        const name = kind === 'live_ach' && row.label && row.label !== row.key
          ? `<strong>${esc(row.label)}</strong> <span style="opacity:.55;">${esc(row.key)}</span>`
          : `<strong>${esc(row.label || row.key)}</strong>`;
        const srcList = Array.isArray(row.sources) && row.sources.length ? row.sources : [{ source: row.source || 'bayview_live', opens: row.opens || 0 }];
        const srcLabel = srcList[0].source === 'bayview_live' ? 'Bayview Live' : srcList[0].source;
        const srcTitle = srcList.map(x => `${x.source}: ${Number(x.opens || 0)}`).join(' · ');
        const srcCell = `${esc(srcLabel)}${srcList.length > 1 ? ` <span style="opacity:.55;">+${srcList.length - 1}</span>` : ''}`;
        return `
          <tr>
            <td class="num">${row.id == null ? '—' : Number(row.id)}</td>
            <td>${name}</td>
            <td title="${esc(srcTitle)}">${srcCell}</td>
            <td class="num"><strong>${Number(row.opens || 0).toLocaleString()}</strong></td>
            <td class="num">${esc(formatDuration(row.totalTimeMs))}</td>
            <td class="num">${esc(formatDuration(row.avgTimeMs))}</td>
            <td><span class="st-bar"><i style="width:${Math.min(100, share).toFixed(1)}%"></i></span><span>${share.toFixed(1)}%</span></td>
            <td>${esc(formatDate(row.lastOpenAt))}</td>
          </tr>`;
      }).join('') : `<tr><td colspan="8" class="st-empty">${trackLoading ? 'Carregando estatísticas…' : esc(cfg.empty)}</td></tr>`;
      const sortBtn = (key, label) => `<button type="button" class="st-sort-btn ${trackSort[kind] === key ? 'active' : ''}" data-track-sort="${key}">${label}</button>`;
      panel.innerHTML = `
        <div class="hud-card-header" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <span><span class="hud-header-accent">ANALYTICS //</span> ${esc(cfg.title)}</span>
          <div class="st-actions">
            <label class="st-toggle"><input type="checkbox" data-track-auto ${trackTimer ? 'checked' : ''}> Auto 30s</label>
            <button type="button" class="st-btn is-primary" data-track-refresh ${trackLoading ? 'disabled' : ''}>${trackLoading ? 'CARREGANDO…' : 'REFRESH'}</button>
          </div>
        </div>
        <div class="hud-card-body">
          <p class="st-sub" style="margin:0 0 14px;">${esc(cfg.sub)}</p>
          <div class="st-kpis">
            <div class="st-kpi"><span>TOTAL OPENS</span><strong>${kpi(Number(totals.opens || 0).toLocaleString())}</strong></div>
            <div class="st-kpi"><span>TOTAL SCREEN TIME</span><strong>${kpi(esc(formatDuration(totals.totalTimeMs)))}</strong></div>
            <div class="st-kpi"><span>AVG. TIME / OPEN</span><strong>${kpi(esc(formatDuration(totals.avgTimeMs)))}</strong></div>
            <div class="st-kpi"><span>${esc(cfg.trackedLabel)}</span><strong>${kpi(Number(totals.tracked || 0).toLocaleString())}</strong></div>
          </div>
          <div class="st-panel">
            <div class="st-panel-head">
              <span>Atualizado: ${esc(trackPayload && trackPayload.generatedAt ? formatDate(trackPayload.generatedAt) : '—')}</span>
              <div class="st-sort-group">${sortBtn('views', 'VIEWS')}${sortBtn('time', 'TIME')}${sortBtn('avg', 'AVG')}${sortBtn('last', 'LATEST')}</div>
            </div>
            <div class="st-table-wrap">
              <table class="st-table">
                <thead>
                  <tr><th class="num">ID</th><th>${esc(cfg.col)}</th><th>SOURCE</th><th class="num">OPENS</th><th class="num">SCREEN TIME</th><th class="num">AVG / OPEN</th><th>SHARE</th><th>LAST OPEN</th></tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>
          <div class="st-status ${isError ? 'is-error' : ''}">${esc(msg || '')}</div>
        </div>
      `;
      panel.querySelector('[data-track-refresh]')?.addEventListener('click', () => loadTrack(kind, true));
      panel.querySelector('[data-track-auto]')?.addEventListener('change', ev => {
        clearInterval(trackTimer);
        trackTimer = ev.target.checked
          ? window.setInterval(() => { if (bvlActive) loadTrack('bvl', false); else if (liveAchActive) loadTrack('live_ach', false); }, 30000)
          : 0;
        renderTrackTab(kind, '', false);
      });
      panel.querySelectorAll('[data-track-sort]').forEach(btn => {
        btn.addEventListener('click', () => {
          trackSort[kind] = btn.dataset.trackSort || 'views';
          renderTrackTab(kind, '', false);
        });
      });
    });
  }

  // bvl4: leitura com orcamento TOTAL de 7s, nunca 20+20 em serie.
  // Neutro ate 5s; legacy so se sobrar orcamento, com o resto do prazo.
  // HTTP (403/503/...) e veredito classificado na hora. 503 = verificacao
  // admin lenta no worker (deadline 4s la, verificacao continua atras e
  // grava cache): mostra o ultimo dado bom e retenta 1x atras apos 4s.
  // Uma leitura em voo por vez: prewarm e clique compartilham a MESMA
  // requisicao (antes eram 2 concorrentes e o prewarm nem renderizava).
  let trackInFlight = null;
  function fetchTrackOnce(token, url, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, timeoutMs) : 0;
    return origFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ sessionToken: token }),
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then(async res => {
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        throw Object.assign(new Error((data && data.error) || ('HTTP ' + res.status)), { httpStatus: res.status });
      }
      return data;
    }).finally(() => { if (timer) clearTimeout(timer); });
  }

  function loadTrack(kind, showBusy, retryLeft) {
    const token = getSessionToken();
    if (!token) { trackError = 'Faça login com a conta admin.'; renderTrackTab(kind, trackError, true); return Promise.resolve(false); }
    if (trackInFlight) {
      return trackInFlight.then(ok => { renderTrackTab(kind, ok ? '' : ('Erro: ' + trackError), !ok && !trackPayload); return ok; });
    }
    if (retryLeft === undefined) retryLeft = 1;
    trackLoading = true;
    if (showBusy) renderTrackTab(kind, trackPayload ? 'Atualizando…' : 'Carregando estatísticas…', false);
    const deadline = Date.now() + 7000;
    trackInFlight = (async () => {
      let lastNetErr = null;
      for (let i = 0; i < TRACK_REPORT_URLS.length; i++) {
        const remaining = deadline - Date.now();
        if (remaining < 1200) break;
        try {
          const data = await fetchTrackOnce(token, TRACK_REPORT_URLS[i], i === 0 ? Math.min(5000, remaining) : remaining);
          if (!acceptTrackPayload(data)) {
            trackError = 'Payload parcial/velho recusado — mantido o último dado bom.';
            return false;
          }
          return true;
        } catch (err) {
          if (err && err.httpStatus) {
            trackError = err.httpStatus === 503
              ? 'Verificação admin lenta (Apps Script) — mostrando o último dado bom e retentando atrás.'
              : err.httpStatus === 403
              ? 'Servidor recusou a leitura (HTTP 403: sessão não reconhecida como admin).'
              : 'Servidor respondeu HTTP ' + err.httpStatus + ' (' + (err.message || 'erro') + ').';
            if (err.httpStatus === 503 && retryLeft > 0) {
              setTimeout(() => loadTrack(kind, false, retryLeft - 1), 4000);
            }
            return false;
          }
          lastNetErr = err; // sem status HTTP: tenta o proximo endpoint no orcamento restante
        }
      }
      trackError = lastNetErr && lastNetErr.name === 'AbortError'
        ? 'Leitura estourou o limite de 7s (servidor de contadores lento) — não é dado zerado, clica REFRESH.'
        : 'Rede/bloqueio no navegador: nenhum endpoint respondeu (Failed to fetch). Extensão de bloqueio, DNS ou CORS — não é dado zerado.';
      return false;
    })().then(ok => {
      trackLoading = false;
      trackInFlight = null;
      renderTrackTab(kind, ok ? '' : ('Erro: ' + trackError), !ok);
      return ok;
    });
    return trackInFlight;
  }

  // bvl4 prewarm: dispara NA HORA que o admin abre (nao 1,5s depois), pela
  // mesma leitura compartilhada do clique. Se o token ainda nao chegou,
  // espera ele aparecer (poll curto). Falha de prewarm nao apaga dado bom.
  let trackPrewarmTries = 0;
  function prewarmTrack() {
    if (trackInFlight) return;
    const token = getSessionToken();
    if (!token) { if (++trackPrewarmTries < 30) setTimeout(prewarmTrack, 1000); return; }
    loadTrack(bvlActive ? 'bvl' : liveAchActive ? 'live_ach' : 'bvl', false);
  }
  setTimeout(prewarmTrack, 0);

  function activateTrackTab(kind, forceReload) {
    const cfg = TRACK_TABS[kind];
    bvlActive = kind === 'bvl';
    liveAchActive = kind === 'live_ach';
    statusActive = false;
    achActive = false;
    apisActive = false;
    playersActive = false;
    notifActive = false;
    clearInterval(statusTimer);
    statusTimer = 0;
    if (window.location.hash !== cfg.hash) {
      try { window.history.replaceState(null, '', cfg.hash); } catch (_) {}
    }
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    if (!wsRoot) return;
    const tabs = wsRoot.querySelector('.admin-tabs');
    const btn = document.getElementById(cfg.btnId);
    withObserverPaused(() => {
      if (kind === 'bvl') ensureBvlPanel(wsRoot); else ensureLiveAchPanel(wsRoot);
      showOnlyEmbeddedPanel(cfg.panelId);
      hideOtherPanels(wsRoot, true);
      if (tabs && btn) tabs.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
    // bvl4: dado bom (cache local/prewarm) renderiza NA HORA em qualquer
    // idade, igual statistics; atualizacao sempre atras, nunca bloqueando
    // a tela. Sem dado nenhum, leitura com orcamento de 7s.
    if (trackPayload) {
      renderTrackTab(kind, '', false);
      if (forceReload || (Date.now() - trackPayloadAt) > 30000) loadTrack(kind, false);
    } else loadTrack(kind, true);
  }

  function injectStatusTab(fromObserver) {
    const wsRoot = document.getElementById('adminWorkspaceRoot');
    const tabs = wsRoot && wsRoot.querySelector('.admin-tabs');
    if (!tabs) return;

    const needsSidebar = tabs.dataset.sidebarBuilt !== '1';
    const existingPanel = document.getElementById('adminEmbeddedStatusPanel');
    const existingAchPanel = document.getElementById('adminEmbeddedAchPanel');
    const existingApisPanel = document.getElementById('adminEmbeddedApisPanel');
    const existingPlayersPanel = document.getElementById('adminEmbeddedPlayersPanel');
    const existingNotifPanel = document.getElementById('adminEmbeddedNotifPanel');
    const existingBvlPanel = document.getElementById('adminEmbeddedBvlPanel');
    const existingLiveAchPanel = document.getElementById('adminEmbeddedLiveAchPanel');
    const needsPanel = statusActive && (!existingPanel || !wsRoot.contains(existingPanel));
    const needsAchPanel = achActive && (!existingAchPanel || !wsRoot.contains(existingAchPanel));
    const needsApisPanel = apisActive && (!existingApisPanel || !wsRoot.contains(existingApisPanel));
    const needsPlayersPanel = playersActive && (!existingPlayersPanel || !wsRoot.contains(existingPlayersPanel));
    const needsNotifPanel = notifActive && (!existingNotifPanel || !wsRoot.contains(existingNotifPanel));
    const needsBvlPanel = bvlActive && (!existingBvlPanel || !wsRoot.contains(existingBvlPanel));
    const needsLiveAchPanel = liveAchActive && (!existingLiveAchPanel || !wsRoot.contains(existingLiveAchPanel));

    if (fromObserver && !needsSidebar && tabs.dataset.stWired === '1' && !needsPanel && !needsAchPanel && !needsApisPanel && !needsPlayersPanel && !needsNotifPanel && !needsBvlPanel && !needsLiveAchPanel) return;

    withObserverPaused(() => {
      if (needsSidebar) buildSidebarShell(wsRoot, tabs);

      const btn = document.getElementById('admStatusTabBtn');
      const achBtn = document.getElementById('admAchTabBtn');
      const apisBtn = document.getElementById('admApisTabBtn');
      const playersBtn = document.getElementById('admPlayersTabBtn');
      const notifBtn = document.getElementById('admNotifTabBtn');
      const bvlBtn = document.getElementById('admBvlTabBtn');
      const liveAchBtn = document.getElementById('admLiveAchTabBtn');

      if (btn && btn.dataset.stBound !== '1') {
        btn.dataset.stBound = '1';
        btn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateStatusTab(true);
        });
      }
      if (achBtn && achBtn.dataset.stBound !== '1') {
        achBtn.dataset.stBound = '1';
        achBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateAchTab(false);
        });
      }
      if (apisBtn && apisBtn.dataset.stBound !== '1') {
        apisBtn.dataset.stBound = '1';
        apisBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateApisTab();
        });
      }
      if (playersBtn && playersBtn.dataset.stBound !== '1') {
        playersBtn.dataset.stBound = '1';
        playersBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activatePlayersTab(false);
        });
      }
      if (notifBtn && notifBtn.dataset.stBound !== '1') {
        notifBtn.dataset.stBound = '1';
        notifBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateNotifTab(false);
        });
      }
      if (bvlBtn && bvlBtn.dataset.stBound !== '1') {
        bvlBtn.dataset.stBound = '1';
        bvlBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateTrackTab('bvl', true);
        });
      }
      if (liveAchBtn && liveAchBtn.dataset.stBound !== '1') {
        liveAchBtn.dataset.stBound = '1';
        liveAchBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          activateTrackTab('live_ach', true);
        });
      }
      if (tabs.dataset.stWired !== '1') {
        tabs.dataset.stWired = '1';
        tabs.addEventListener('click', ev => {
          const other = ev.target && ev.target.closest ? ev.target.closest('[data-adm-tab]') : null;
          if (!other) return;
          statusActive = false;
          achActive = false;
          apisActive = false;
          playersActive = false;
    notifActive = false;
          bvlActive = false;
          liveAchActive = false;
          clearInterval(statusTimer);
          statusTimer = 0;
          clearInterval(trackTimer);
          trackTimer = 0;
          if (['#status', '#achievements', '#apis', '#players', '#notificacoes', '#bvl', '#live_ach'].includes(window.location.hash)) {
            try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
          }
          withObserverPaused(() => {
            showOnlyEmbeddedPanel(null);
            hideOtherPanels(wsRoot, false);
            ['admStatusTabBtn', 'admAchTabBtn', 'admApisTabBtn', 'admPlayersTabBtn', 'admNotifTabBtn', 'admBvlTabBtn', 'admLiveAchTabBtn'].forEach(id => {
              const el = document.getElementById(id);
              if (el) el.classList.remove('active');
            });
          });
        }, true);
      }
    });

    if (statusActive && needsPanel) activateStatusTab(false);
    else if (achActive && needsAchPanel) activateAchTab(false);
    else if (apisActive && needsApisPanel) activateApisTab();
    else if (playersActive && needsPlayersPanel) activatePlayersTab(false);
    else if (notifActive && needsNotifPanel) activateNotifTab(false);
    else if (bvlActive && needsBvlPanel) activateTrackTab('bvl', false);
    else if (liveAchActive && needsLiveAchPanel) activateTrackTab('live_ach', false);
  }

  function startObserver() {
    injectStatusTab(false);
    statusObserver = new MutationObserver(() => injectStatusTab(true));
    statusObserver.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#status') activateStatusTab(true);
      else if (window.location.hash === '#achievements') activateAchTab(false);
      else if (window.location.hash === '#apis') activateApisTab();
      else if (window.location.hash === '#players') activatePlayersTab(false);
      else if (window.location.hash === '#notificacoes') activateNotifTab(false);
      else if (window.location.hash === '#bvl') activateTrackTab('bvl', true);
      else if (window.location.hash === '#live_ach') activateTrackTab('live_ach', true);
    });
    window.WotanAdminFast = {
      clearCache: clearCache,
      origFetch: origFetch,
      refresh: () => loadBootstrap(true),
      openStatus: () => activateStatusTab(true),
      openAchievements: () => activateAchTab(false),
      openApis: () => activateApisTab(),
      openPlayers: () => activatePlayersTab(false),
      openNotificacoes: () => activateNotifTab(false),
      openBvl: () => activateTrackTab('bvl', true),
      openLiveAch: () => activateTrackTab('live_ach', true)
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver);
  else startObserver();
})();
