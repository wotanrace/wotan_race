(function () {
  'use strict';

  const HORUS_ORIGIN = 'https://horus-live-tracker.pages.dev';
  const WORKER_ORIGIN = 'https://wotan-khan-live.wotan-khan-live.workers.dev';
  const VAULT_SESSION_KEY = 'wotan_vault_session_v1';

  const TABS = [
    { id: 'full', label: '🗺️ FULL BAYVIEW (2D/3D)', path: '/?embed=1' },
    { id: 'outer', label: '🏁 OUTER RING · GOAT (2D/3D)', path: '/outer-ring/?embed=1' },
  ];

  function injectStyles() {
    if (document.getElementById('horusCrossEmbedStyle')) return;
    const st = document.createElement('style');
    st.id = 'horusCrossEmbedStyle';
    st.textContent = `
      .hlx-wrap {
        margin: 18px auto 0;
        border: 1px solid rgba(168, 85, 247, 0.48);
        border-radius: 14px;
        background: linear-gradient(180deg, rgba(16, 12, 30, 0.96), rgba(9, 8, 18, 0.98));
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52), 0 0 24px rgba(145, 70, 255, 0.14);
        overflow: hidden;
        font-family: "Exo 2", "Segoe UI", system-ui, sans-serif;
        color: #f1f0fa;
      }
      .hlx-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(168, 85, 247, 0.3);
        background: linear-gradient(90deg, rgba(91, 33, 182, 0.42), rgba(15, 13, 27, 0.92));
      }
      .hlx-title {
        display: flex;
        align-items: center;
        gap: 10px;
        font-family: "Orbitron", "Segoe UI", sans-serif;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: .09em;
        color: #f3e8ff;
      }
      .hlx-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #a855f7;
        box-shadow: 0 0 10px #a855f7;
      }
      .hlx-badge {
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .06em;
        border: 1px solid rgba(168, 85, 247, 0.5);
        background: rgba(20, 14, 38, 0.85);
        color: #e9d5ff;
        font-variant-numeric: tabular-nums;
      }
      .hlx-badge.is-live {
        border-color: rgba(77, 255, 136, 0.6);
        color: #86efac;
        background: rgba(20, 83, 45, 0.38);
      }
      .hlx-bar {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        background: rgba(12, 10, 23, 0.92);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .hlx-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
      .hlx-tab {
        padding: 7px 12px;
        border-radius: 8px;
        border: 1px solid #352c55;
        background: #17132a;
        color: #d8d1f0;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .05em;
        cursor: pointer;
      }
      .hlx-tab.is-active {
        border-color: #a855f7;
        background: linear-gradient(180deg, #9146ff, #5b21b6);
        color: #fff;
      }
      .hlx-links { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .hlx-btn {
        padding: 6px 10px;
        border-radius: 7px;
        border: 1px solid rgba(168, 85, 247, 0.45);
        background: rgba(88, 28, 135, 0.28);
        color: #f3e8ff;
        font-size: 10.5px;
        font-weight: 800;
        text-decoration: none;
        cursor: pointer;
      }
      .hlx-btn:hover { border-color: #c084fc; background: rgba(124, 58, 237, 0.45); }
      .hlx-frame {
        display: block;
        width: 100%;
        height: 690px;
        border: 0;
        background: #07060f;
      }
      @media (max-width: 900px) {
        .hlx-frame { height: 560px; }
      }
    `;
    document.head.appendChild(st);
  }

  function readWotanSessionToken() {
    try {
      const raw = localStorage.getItem(VAULT_SESSION_KEY);
      if (!raw) return '';
      const parsed = JSON.parse(raw);
      return String((parsed && parsed.sessionToken) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function buildWidgetNode(defaultTabId, collapsible) {
    const wrap = document.createElement('section');
    wrap.id = 'horusCrossDisplay';
    wrap.className = 'hlx-wrap';
    wrap.setAttribute('aria-label', 'Horus Live Parallel Telemetry Display');

    const startTab = TABS.find(t => t.id === defaultTabId) || TABS[0];
    let loaded = !collapsible;

    wrap.innerHTML = `
      <div class="hlx-head">
        <div class="hlx-title">
          <span class="hlx-dot"></span>
          <span>HORUS PARALLEL TELEMETRY // 32-CAR LIVE RADAR (2D + 3D)</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span id="hlxLiveBadge" class="hlx-badge">SERVER: CHECKING…</span>
          ${collapsible ? `<button type="button" id="hlxToggleExpand" class="hlx-tab is-active">ABRIR DISPLAY AO VIVO ↓</button>` : ''}
        </div>
      </div>
      <div id="hlxBody" ${collapsible ? 'style="display:none;"' : ''}>
        <div class="hlx-bar">
          <div class="hlx-tabs">
            ${TABS.map(t => `<button type="button" class="hlx-tab ${t.id === startTab.id ? 'is-active' : ''}" data-hlx-tab="${t.id}">${t.label}</button>`).join('')}
          </div>
          <div class="hlx-links">
            <a class="hlx-btn" href="${HORUS_ORIGIN}/downloads/wotan-khan-live-chromium-v1.1.0.zip" download>EXT. CHROME v1.1.0</a>
            <a class="hlx-btn" href="${HORUS_ORIGIN}/downloads/wotan-khan-live-firefox-v1.1.0.zip" download style="border-color:#fb923c;color:#fed7aa;">EXT. FIREFOX v1.1.0</a>
            <a id="hlxPopout" class="hlx-btn" href="${HORUS_ORIGIN}${startTab.path.replace('?embed=1', '')}" target="_blank" rel="noopener">ABRIR FULLSCREEN ↗</a>
          </div>
        </div>
        <iframe id="hlxIframe" class="hlx-frame" loading="${collapsible ? 'lazy' : 'eager'}" src="${loaded ? (HORUS_ORIGIN + startTab.path) : 'about:blank'}" title="Horus Live Telemetry 2D and 3D Map"></iframe>
      </div>
    `;

    const badge = wrap.querySelector('#hlxLiveBadge');
    const iframe = wrap.querySelector('#hlxIframe');
    const popout = wrap.querySelector('#hlxPopout');
    const bodyEl = wrap.querySelector('#hlxBody');

    async function refreshLiveCounter() {
      try {
        const r = await fetch(`${WORKER_ORIGIN}/api/summary?room=main`, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        const act = Number(d.activeCount || 0);
        const max = Number(d.maxSlots || 32);
        badge.textContent = `HORUS PARALLEL: ${act} / ${max} LIVE`;
        badge.className = act > 0 ? 'hlx-badge is-live' : 'hlx-badge';
      } catch (_) {}
    }

    function sendCrossSession() {
      const tok = readWotanSessionToken();
      if (!tok || !iframe || !iframe.contentWindow) return;
      try {
        iframe.contentWindow.postMessage({ kind: 'wotan-cross-session', sessionToken: tok }, HORUS_ORIGIN);
      } catch (_) {}
    }

    iframe.addEventListener('load', sendCrossSession);

    wrap.querySelectorAll('[data-hlx-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-hlx-tab');
        const tab = TABS.find(t => t.id === id) || TABS[0];
        wrap.querySelectorAll('[data-hlx-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
        iframe.src = HORUS_ORIGIN + tab.path;
        popout.href = HORUS_ORIGIN + tab.path.replace('?embed=1', '');
      });
    });

    const expBtn = wrap.querySelector('#hlxToggleExpand');
    if (expBtn && bodyEl) {
      expBtn.addEventListener('click', () => {
        const opening = bodyEl.style.display === 'none';
        bodyEl.style.display = opening ? 'block' : 'none';
        expBtn.textContent = opening ? 'OCULTAR DISPLAY ↑' : 'ABRIR DISPLAY AO VIVO ↓';
        if (opening && !loaded) {
          loaded = true;
          iframe.src = HORUS_ORIGIN + startTab.path;
        }
      });
    }

    refreshLiveCounter();
    setInterval(refreshLiveCounter, 10000);
    return wrap;
  }

  function tryMount() {
    if (document.getElementById('horusCrossDisplay')) return true;
    const page = (document.body && document.body.dataset && document.body.dataset.page) || '';
    const isBayview = (document.body && document.body.dataset && document.body.dataset.liveRoute === 'bayview-live') || /\/bayview_live(?:\/|$)/i.test(location.pathname);

    if (page === 'bvtv') {
      const bvtvSection = document.querySelector('section.hud-card.portal-page-content');
      if (!bvtvSection || !bvtvSection.parentNode) return false;
      injectStyles();
      bvtvSection.parentNode.insertBefore(buildWidgetNode('full', false), bvtvSection.nextSibling);
      return true;
    }

    if (page === 'khan') {
      const target = document.getElementById('twitch-live');
      if (!target || !target.parentNode) return false;
      injectStyles();
      target.parentNode.insertBefore(buildWidgetNode('full', false), target.nextSibling);
      return true;
    }

    if (isBayview) {
      const shell = document.querySelector('.page-shell');
      const footer = document.querySelector('.site-footer');
      if (!shell) return false;
      injectStyles();
      const node = buildWidgetNode('outer', true);
      if (footer && footer.parentNode === shell) shell.insertBefore(node, footer);
      else shell.appendChild(node);
      return true;
    }
    return false;
  }

  function boot() {
    if (tryMount()) return;
    const obs = new MutationObserver(() => {
      if (tryMount()) obs.disconnect();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 20000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
