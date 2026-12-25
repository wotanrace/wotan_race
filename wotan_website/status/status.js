(function () {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const appRoot = document.getElementById('statusApp');
  if (!appRoot) return;

  let sortBy = 'views';
  let lastPayload = null;
  let refreshTimer = 0;
  let loading = false;

  function apiUrl() {
    return String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  }

  function readSession() {
    if (window.WotanApp && typeof window.WotanApp.getVaultState === 'function') {
      const s = window.WotanApp.getVaultState();
      if (s && s.sessionToken) return { sessionToken: s.sessionToken, user: s.user || null };
    }
    try {
      const raw = localStorage.getItem('wotan_vault_session_v1');
      if (!raw) return { sessionToken: '', user: null };
      const parsed = JSON.parse(raw);
      return {
        sessionToken: String((parsed && parsed.sessionToken) || ''),
        user: (parsed && parsed.user) || null
      };
    } catch (_) {
      return { sessionToken: '', user: null };
    }
  }

  function isAdmin(user) {
    return Boolean(user && user.isAdmin === true);
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
    return `${s}s`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isFinite(d.getTime()) ? d.toLocaleString() : '—';
  }

  function renderNavShell() {
    const navHtml = window.WotanSiteNav ? window.WotanSiteNav.render('status', '../') : '';
    return `<div class="st-page">${navHtml}<main class="st-main" id="statusMain"></main></div>`;
  }

  function bindNavToggle() {
    const toggle = document.getElementById('navMobileToggle');
    const closeBtn = document.getElementById('navMobileClose');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const open = document.body.classList.toggle('mobile-nav-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        document.body.classList.remove('mobile-nav-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      });
    }
  }

  function renderGate(title, message, showSignIn) {
    const main = document.getElementById('statusMain');
    if (!main) return;
    main.innerHTML = `
      <section class="st-gate" role="alert">
        <h2>${esc(title)}</h2>
        <p>${esc(message)}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          ${showSignIn ? '<button type="button" class="st-btn is-primary" id="stSignInBtn">ADMIN SIGN IN</button>' : ''}
          <a class="st-btn" href="/">BACK TO PORTAL</a>
        </div>
      </section>
    `;
    const signIn = document.getElementById('stSignInBtn');
    if (signIn) {
      signIn.addEventListener('click', () => {
        if (window.WotanApp && window.WotanApp.openAuthModal) {
          window.WotanApp.openAuthModal(() => loadAnalytics(true), 'Sign in with the verified owner OAuth account.');
        }
      });
    }
  }

  function getSortedPages(pages) {
    const list = (Array.isArray(pages) ? pages : []).slice();
    if (sortBy === 'time') {
      list.sort((a, b) => (b.totalTimeMs - a.totalTimeMs) || (b.views - a.views));
    } else if (sortBy === 'avg') {
      list.sort((a, b) => (b.avgTimeMs - a.avgTimeMs) || (b.views - a.views));
    } else if (sortBy === 'last') {
      list.sort((a, b) => (Date.parse(b.lastViewAt || '') || 0) - (Date.parse(a.lastViewAt || '') || 0));
    } else {
      list.sort((a, b) => (b.views - a.views) || (b.totalTimeMs - a.totalTimeMs));
    }
    return list;
  }

  function renderDashboard(statusMsg, isError) {
    const main = document.getElementById('statusMain');
    if (!main) return;
    const data = lastPayload || { pages: [], totals: { pagesCount: 0, views: 0, totalTimeMs: 0, avgTimeMs: 0 }, generatedAt: '' };
    const totals = data.totals || {};
    const rows = getSortedPages(data.pages);
    const totalViews = Number(totals.views || 0);
    const autoOn = Boolean(refreshTimer);

    const rowsHtml = rows.length ? rows.map(row => {
      const share = totalViews > 0 ? ((Number(row.views || 0) / totalViews) * 100) : 0;
      const href = row.pagePath === '/' ? '/' : row.pagePath;
      return `
        <tr>
          <td><a class="st-path-link" href="${esc(href)}" target="_blank" rel="noopener">${esc(row.pagePath)}</a></td>
          <td class="num"><strong>${Number(row.views || 0).toLocaleString()}</strong></td>
          <td class="num">${esc(formatDuration(row.totalTimeMs))}</td>
          <td class="num">${esc(formatDuration(row.avgTimeMs))}</td>
          <td><span class="st-bar"><i style="width:${Math.min(100, share).toFixed(1)}%"></i></span><span>${share.toFixed(1)}%</span></td>
          <td>${esc(formatDate(row.lastViewAt))}</td>
        </tr>
      `;
    }).join('') : '<tr><td colspan="6" class="st-empty">No third-party page views recorded yet.</td></tr>';

    main.innerHTML = `
      <header class="st-header">
        <div>
          <span class="st-eyebrow">ADMIN ONLY // VERIFIED OWNER OAUTH</span>
          <h1>SITE STATUS</h1>
          <p class="st-sub">Cumulative third-party views (every F5 = +1 join) and visible foreground screen time. Owner visits excluded client-side and server-side.</p>
        </div>
        <div class="st-actions">
          <label class="st-toggle"><input type="checkbox" id="stAutoRefresh" ${autoOn ? 'checked' : ''}> Auto 30s</label>
          <button type="button" class="st-btn is-primary" id="stRefreshBtn" ${loading ? 'disabled' : ''}>${loading ? 'LOADING…' : 'REFRESH'}</button>
          <a class="st-btn" href="/admin/">ADMIN PANEL</a>
          <button type="button" class="st-btn is-danger" id="stResetBtn">RESET</button>
        </div>
      </header>
      <section class="st-kpis">
        <div class="st-kpi"><span>TOTAL VIEWS (JOINS + F5)</span><strong>${Number(totals.views || 0).toLocaleString()}</strong></div>
        <div class="st-kpi"><span>TOTAL SCREEN TIME</span><strong>${esc(formatDuration(totals.totalTimeMs))}</strong></div>
        <div class="st-kpi"><span>AVG. TIME / VIEW</span><strong>${esc(formatDuration(totals.avgTimeMs))}</strong></div>
        <div class="st-kpi"><span>TRACKED PAGES</span><strong>${Number(totals.pagesCount || 0).toLocaleString()}</strong></div>
      </section>
      <section class="st-panel">
        <div class="st-panel-head">
          <span>Updated: ${esc(data.generatedAt ? formatDate(data.generatedAt) : '—')}</span>
          <div class="st-sort-group" role="group" aria-label="Sort pages">
            <button type="button" class="st-sort-btn ${sortBy === 'views' ? 'active' : ''}" data-sort="views">VIEWS</button>
            <button type="button" class="st-sort-btn ${sortBy === 'time' ? 'active' : ''}" data-sort="time">TIME</button>
            <button type="button" class="st-sort-btn ${sortBy === 'avg' ? 'active' : ''}" data-sort="avg">AVG</button>
            <button type="button" class="st-sort-btn ${sortBy === 'last' ? 'active' : ''}" data-sort="last">LATEST</button>
          </div>
        </div>
        <div class="st-table-wrap">
          <table class="st-table">
            <thead>
              <tr>
                <th>PAGE</th>
                <th class="num">VIEWS</th>
                <th class="num">SCREEN TIME</th>
                <th class="num">AVG / VIEW</th>
                <th>SHARE</th>
                <th>LAST VIEW</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </section>
      ${window.WotanStatusInsights ? window.WotanStatusInsights.renderExtrasHtml(data) : ''}
      <div class="st-status ${isError ? 'is-error' : ''}" role="status" aria-live="polite">${esc(statusMsg || '')}</div>
    `;

    document.getElementById('stRefreshBtn')?.addEventListener('click', () => loadAnalytics(true));
    document.getElementById('stAutoRefresh')?.addEventListener('change', ev => {
      if (ev.target.checked) {
        clearInterval(refreshTimer);
        refreshTimer = window.setInterval(() => loadAnalytics(false), 30000);
      } else {
        clearInterval(refreshTimer);
        refreshTimer = 0;
      }
    });
    document.getElementById('stResetBtn')?.addEventListener('click', handleReset);
    main.querySelectorAll('[data-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        sortBy = btn.dataset.sort || 'views';
        renderDashboard('', false);
      });
    });
  }

  async function postJson(payload) {
    const url = apiUrl();
    if (!url) throw new Error('APPS_SCRIPT_URL not configured.');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function loadAnalytics(showBusy) {
    const sess = readSession();
    if (!sess.sessionToken) {
      clearInterval(refreshTimer); refreshTimer = 0;
      renderGate('ADMIN ACCESS REQUIRED', 'Sign in with the verified owner OAuth account to view site status.', true);
      return;
    }
    if (sess.user && !isAdmin(sess.user)) {
      clearInterval(refreshTimer); refreshTimer = 0;
      renderGate('ACCESS DENIED', 'This status page is restricted exclusively to the site administrator.', false);
      return;
    }
    if (loading) return;
    loading = true;
    if (showBusy && lastPayload) renderDashboard('Refreshing…', false);
    try {
      const res = await postJson({ action: 'getPageAnalytics', sessionToken: sess.sessionToken });
      if (!res || !res.ok) {
        clearInterval(refreshTimer); refreshTimer = 0;
        if (res && res.authRequired) {
          renderGate('ADMIN ACCESS REQUIRED', 'Session expired. Sign in again with the owner account.', true);
          return;
        }
        if (res && res.adminRequired) {
          renderGate('ACCESS DENIED', 'This status page is restricted exclusively to the site administrator.', false);
          return;
        }
        renderDashboard((res && res.error) || 'Failed to load analytics.', true);
        return;
      }
      lastPayload = res;
      if (window.WotanSiteNavSyncAdmin) window.WotanSiteNavSyncAdmin();
      renderDashboard('', false);
    } catch (err) {
      if (lastPayload) renderDashboard('Error refreshing: ' + (err.message || err), true);
      else renderGate('STATUS UNAVAILABLE', 'Could not load status data: ' + (err.message || err), false);
    } finally {
      loading = false;
    }
  }

  async function handleReset() {
    if (!window.confirm('Reset ALL cumulative page views and screen time counters?')) return;
    if (!window.confirm('Final confirmation: this cannot be undone. Clear all counters now?')) return;
    const sess = readSession();
    if (!sess.sessionToken) return;
    try {
      const res = await postJson({ action: 'resetPageAnalytics', sessionToken: sess.sessionToken });
      if (!res || !res.ok) throw new Error((res && res.error) || 'Reset failed.');
      await loadAnalytics(true);
    } catch (err) {
      renderDashboard('Reset error: ' + (err.message || err), true);
    }
  }

  function boot() {
    appRoot.innerHTML = renderNavShell();
    bindNavToggle();
    loadAnalytics(true);
    window.addEventListener('storage', ev => {
      if (ev.key === 'wotan_vault_session_v1') loadAnalytics(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
