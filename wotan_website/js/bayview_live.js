(function () {
  const WORKER_BASE = 'https://wotan-bayview-live.wotanrace.workers.dev';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function rankClass(rank) {
    if (rank === 1) return 'bv-rank-1';
    if (rank === 2) return 'bv-rank-2';
    if (rank === 3) return 'bv-rank-3';
    return 'bv-rank-other';
  }

  function rankLabel(rank) {
    if (rank === 1) return '#1 GOLD';
    if (rank === 2) return '#2 SILVER';
    if (rank === 3) return '#3 BRONZE';
    return '#' + rank;
  }

  function parseRaceMs(timeStr) {
    const s = String(timeStr || '').trim();
    const m = s.match(/^(\d+):(\d+(?:\.\d+)?)$/);
    if (m) return Number(m[1]) * 60000 + Number(m[2]) * 1000;
    const sec = s.match(/^(\d+(?:\.\d+)?)$/);
    return sec ? Number(sec[1]) * 1000 : Number.POSITIVE_INFINITY;
  }

  function formatMoney(val) {
    const num = Number(val || 0);
    if (!Number.isFinite(num) || num <= 0) return '$0';
    return '$' + Math.round(num).toLocaleString('en-US');
  }

  function toEpochMs(value) {
    if (value == null || value === '') return null;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }

  function formatInZone(ms, timeZone, opts) {
    try {
      return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: timeZone }, opts)).format(new Date(ms));
    } catch (_) {
      return '--';
    }
  }

  function formatSingleUtc(ms, includeSeconds) {
    if (!ms) return '--';
    return formatInZone(ms, 'UTC', {
      hour: '2-digit',
      minute: '2-digit',
      second: includeSeconds ? '2-digit' : undefined,
      hourCycle: 'h23'
    });
  }

  function renderUtcTimeNode(value, opts) {
    const ms = toEpochMs(value);
    if (!ms) return '<span class="bv-mono">-- UTC</span>';
    const includeSeconds = Boolean(opts && opts.seconds);
    const utcClock = formatSingleUtc(ms, includeSeconds);
    return `
      <span class="bv-utc-wrap">
        <span class="bv-utc-time" tabindex="0" data-ts="${esc(ms)}" data-secs="${includeSeconds ? '1' : '0'}">
          <span>${esc(utcClock)}</span><span class="bv-utc-tag">UTC</span>
        </span>
        <button type="button" class="bv-tz-dot" data-ts="${esc(ms)}" data-secs="${includeSeconds ? '1' : '0'}" aria-label="Show full date and world clocks">i</button>
      </span>
    `;
  }

  function formatWorldClockDetails(ms, includeSeconds) {
    const zones = [
      { flag: '🌐', city: 'UTC', tz: 'UTC', h12: false, isUtc: true },
      { flag: '🇧🇷', city: 'Brazil (São Paulo)', tz: 'America/Sao_Paulo', h12: false },
      { flag: '🇺🇸', city: 'USA (New York)', tz: 'America/New_York', h12: true },
      { flag: '🇬🇧', city: 'Europe (London, UK)', tz: 'Europe/London', h12: false }
    ];
    return zones.map(z => {
      const dateStr = formatInZone(ms, z.tz, { month: 'short', day: '2-digit' });
      const timeStr = formatInZone(ms, z.tz, z.h12
        ? { hour: 'numeric', minute: '2-digit', second: includeSeconds ? '2-digit' : undefined, hour12: true }
        : { hour: '2-digit', minute: '2-digit', second: includeSeconds ? '2-digit' : undefined, hourCycle: 'h23' });
      return `
        <div class="bv-tz-row ${z.isUtc ? 'is-utc' : ''}">
          <span class="bv-tz-city">${esc(z.flag + ' ' + z.city)}</span>
          <span class="bv-tz-val">${esc(dateStr + ' · ' + timeStr)}</span>
        </div>
      `;
    }).join('');
  }

  let tzTooltipBound = false;
  function ensureTzTooltipDelegation() {
    if (tzTooltipBound) return;
    tzTooltipBound = true;

    let tipEl = document.getElementById('bvTzTooltip');
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.id = 'bvTzTooltip';
      tipEl.className = 'bv-tz-tooltip';
      tipEl.setAttribute('role', 'tooltip');
      tipEl.hidden = true;
      document.body.appendChild(tipEl);
    }

    let activeTarget = null;

    function getTrigger(node) {
      return node && node.closest ? node.closest('[data-ts].bv-utc-time, [data-ts].bv-tz-dot') : null;
    }

    function showFor(target) {
      const ms = Number(target && target.getAttribute('data-ts'));
      if (!Number.isFinite(ms) || ms <= 0) return;
      const includeSeconds = target.getAttribute('data-secs') === '1';
      activeTarget = target;
      tipEl.innerHTML = `
        <div class="bv-tz-title">FULL TIME &amp; WORLD CLOCKS</div>
        <div class="bv-tz-rows">${formatWorldClockDetails(ms, includeSeconds)}</div>
      `;
      tipEl.hidden = false;

      const rect = target.getBoundingClientRect();
      const tipRect = tipEl.getBoundingClientRect();
      let left = rect.left + (rect.width / 2) - (tipRect.width / 2);
      left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));
      let top = rect.top - tipRect.height - 10;
      if (top < 10) top = rect.bottom + 10;
      top = Math.max(10, Math.min(window.innerHeight - tipRect.height - 10, top));
      tipEl.style.left = Math.round(left) + 'px';
      tipEl.style.top = Math.round(top) + 'px';
    }

    function hideTip() {
      activeTarget = null;
      tipEl.hidden = true;
    }

    document.addEventListener('pointerover', ev => {
      const target = getTrigger(ev.target);
      if (target) showFor(target);
    });

    document.addEventListener('pointerout', ev => {
      if (!activeTarget) return;
      const rel = ev.relatedTarget;
      if (rel && activeTarget.contains(rel)) return;
      if (getTrigger(ev.target) === activeTarget) hideTip();
    });

    document.addEventListener('focusin', ev => {
      const target = getTrigger(ev.target);
      if (target) showFor(target);
    });

    document.addEventListener('focusout', ev => {
      if (!activeTarget) return;
      if (getTrigger(ev.target) === activeTarget) hideTip();
    });

    document.addEventListener('click', ev => {
      const target = getTrigger(ev.target);
      if (target) {
        if (target.classList.contains('bv-tz-dot')) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        if (activeTarget === target && !tipEl.hidden) hideTip();
        else showFor(target);
      } else if (!tipEl.hidden) {
        hideTip();
      }
    });

    window.addEventListener('scroll', hideTip, { passive: true });
  }

  function renderPlayersGrid(players, limit) {
    const slice = Array.isArray(players) ? (limit ? players.slice(0, limit) : players) : [];
    if (!slice.length) return '<div class="bv-empty">No race grid data yet.</div>';
    return `<div class="bv-players-grid">${slice.map(pl => {
      const posNum = Number(pl.pos);
      const pCls = (posNum >= 1 && posNum <= 3) ? ('bv-rank-' + posNum) : '';
      const goneCls = pl.state === 'gone' ? 'is-gone' : '';
      return `
        <div class="bv-player-row ${pCls} ${goneCls}">
          <div class="bv-player-left">
            <span class="bv-pos-pill">${esc(pl.pos || '–')}</span>
            <span class="bv-player-name">${esc(pl.name)}${pl.mine ? ' (BOT)' : ''}</span>
          </div>
          <div class="bv-player-right">
            <span class="bv-player-time">${esc(pl.time || '')}</span>
            ${pl.pay ? `<span class="bv-player-pay">${esc(pl.pay)}</span>` : ''}
          </div>
        </div>
      `;
    }).join('')}</div>`;
  }

  function createLiveFeedClient(onData, onStatus) {
    const wsUrl = WORKER_BASE.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
    let ws = null;
    let pingTimer = null;
    let reconnectTimer = null;
    let fallbackPollTimer = null;
    let retryMs = 1200;
    let destroyed = false;
    let cachedToken = '';
    let tokenExpiresAt = 0;

    async function ensureSessionToken(forceRefresh) {
      const now = Date.now();
      if (!forceRefresh && cachedToken && now < tokenExpiresAt - 15000) {
        return cachedToken;
      }
      const res = await fetch(WORKER_BASE + '/session', { cache: 'no-store' });
      if (!res.ok) throw new Error('Session HTTP ' + res.status);
      const json = await res.json();
      if (!json || !json.token) throw new Error('Missing session token');
      cachedToken = String(json.token);
      tokenExpiresAt = now + (Number(json.expiresIn || 120) * 1000);
      return cachedToken;
    }

    async function fetchSnapshot(forceToken) {
      try {
        let token = await ensureSessionToken(Boolean(forceToken));
        let res = await fetch(WORKER_BASE + '/data', {
          cache: 'no-store',
          headers: { 'X-Wotan-Session': token }
        });
        if (res.status === 403 && !forceToken) {
          token = await ensureSessionToken(true);
          res = await fetch(WORKER_BASE + '/data', {
            cache: 'no-store',
            headers: { 'X-Wotan-Session': token }
          });
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        if (json && typeof json === 'object') onData(json, 'http');
      } catch (err) {
        onStatus('error', 'Sync error: ' + (err && err.message ? err.message : 'failed'));
      }
    }

    function clearTimers() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    }

    async function connectWs() {
      if (destroyed) return;
      clearTimers();
      onStatus('connecting', 'Connecting WebSocket...');
      let token;
      try {
        token = await ensureSessionToken(false);
      } catch (_) {
        scheduleReconnect();
        return;
      }

      try {
        ws = new WebSocket(wsUrl + '/ws?st=' + encodeURIComponent(token));
      } catch (_) {
        scheduleReconnect();
        return;
      }

      ws.addEventListener('open', () => {
        retryMs = 1200;
        onStatus('live', 'LIVE · WebSocket');
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            try { ws.send('ping'); } catch (_) {}
          }
        }, 25000);
      });

      ws.addEventListener('message', ev => {
        try {
          const msg = JSON.parse(String(ev.data || ''));
          if (msg && msg.type === 'snapshot' && msg.data) {
            onData(msg.data, 'ws');
            onStatus('live', 'LIVE · WebSocket');
          }
        } catch (_) {}
      });

      ws.addEventListener('close', () => {
        if (destroyed) return;
        cachedToken = '';
        onStatus('reconnecting', 'Reconnecting WS...');
        scheduleReconnect();
      });

      ws.addEventListener('error', () => {
        if (destroyed) return;
        onStatus('reconnecting', 'Reconnecting WS...');
      });
    }

    function scheduleReconnect() {
      if (destroyed || reconnectTimer) return;
      const wait = retryMs;
      retryMs = Math.min(12000, Math.round(retryMs * 1.6));
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectWs();
      }, wait);
    }

    fetchSnapshot(false);
    connectWs();
    fallbackPollTimer = setInterval(() => {
      if (!ws || ws.readyState !== WebSocket.OPEN) fetchSnapshot(false);
    }, 8000);

    return {
      refresh: () => fetchSnapshot(true),
      destroy: function () {
        destroyed = true;
        clearTimers();
        if (fallbackPollTimer) { clearInterval(fallbackPollTimer); fallbackPollTimer = null; }
        if (ws) { try { ws.close(); } catch (_) {} }
      }
    };
  }

  function buildDashboardSectionsMarkup() {
    return `
      <h1 class="upcoming-events-heading"><span>BAYVIEW HIGHWAY</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>LIVE SCOREBOARD</span></h1>

      <div id="bvTelemetryMount"></div>

      <section id="bvLastWinnerSpotlight" class="bv-last-winner-hero" aria-label="Last Race Winner"></section>

      <div class="bv-sub-heading"><span>TOP 3 <span class="accent">//</span> OVERALL</span><span>TAP / HOVER (i) FOR FULL DATE &amp; WORLD CLOCKS</span></div>
      <div id="bvPodiumMount"></div>

      <div class="bv-sections">
        <section class="hud-card" aria-label="Full Leaderboard">
          <div class="hud-card-header roster-card-header">
            <span>TOTAL RANKING <span class="hud-header-accent">//</span> BAYVIEW WINNERS</span>
            <span id="bvRankingCount" class="bv-sync-meta">0 driver(s) ranked</span>
          </div>
          <div class="bv-toolbar">
            <div class="bv-search-wrap">
              <input id="bvSearchInput" class="bv-search-input" type="search" placeholder="Search driver..." autocomplete="off">
            </div>
            <div class="bv-sort-group" role="group" aria-label="Sort order">
              <button type="button" class="bv-sort-btn active" data-sort="wins">Wins</button>
              <button type="button" class="bv-sort-btn" data-sort="recent">Most Recent</button>
              <button type="button" class="bv-sort-btn" data-sort="bestTime">Best Time</button>
            </div>
          </div>
          <div class="bv-table-wrap">
            <table class="bv-table">
              <thead>
                <tr>
                  <th>POS</th>
                  <th>DRIVER</th>
                  <th>WINS</th>
                  <th>WIN %</th>
                  <th>BEST TIME</th>
                  <th>LAST WIN (UTC)</th>
                  <th>TOTAL BOUNTY</th>
                </tr>
              </thead>
              <tbody id="bvRankingTbody"></tbody>
            </table>
          </div>
          <div id="bvMobileCards" class="bv-mobile-cards"></div>
        </section>

        <section id="bvLastRaceCard" class="hud-card" aria-label="Latest Race Grid">
          <div class="hud-card-header roster-card-header">
            <span id="bvLastRaceTitle">LATEST RACE GRID <span class="hud-header-accent">//</span> BAYVIEW HIGHWAY</span>
            <span id="bvLastRaceStamp" class="bv-sync-meta">--</span>
          </div>
          <div id="bvLastRaceBody"></div>
        </section>

        <section class="hud-card" aria-label="Race History">
          <div class="hud-card-header roster-card-header">
            <span>RECENT RACES <span class="hud-header-accent">//</span> FINISHED EVENTS</span>
            <span id="bvHistoryCount" class="bv-sync-meta">--</span>
          </div>
          <div id="bvHistoryList" class="bv-history-list"></div>
        </section>
      </div>
    `;
  }

  function wireDashboardLogic(appEl) {
    ensureTzTooltipDelegation();

    const state = {
      data: null,
      revSeen: -1,
      connKind: 'connecting',
      connText: 'Connecting...',
      filter: '',
      sortBy: 'wins',
      expandedRaces: new Set(),
      freshFlash: false
    };

    const telemetryMount = document.getElementById('bvTelemetryMount');
    const lastWinnerMount = document.getElementById('bvLastWinnerSpotlight');
    const podiumMount = document.getElementById('bvPodiumMount');
    const rankingCountEl = document.getElementById('bvRankingCount');
    const rankingTbody = document.getElementById('bvRankingTbody');
    const mobileCardsEl = document.getElementById('bvMobileCards');
    const lastRaceCard = document.getElementById('bvLastRaceCard');
    const lastRaceTitle = document.getElementById('bvLastRaceTitle');
    const lastRaceStamp = document.getElementById('bvLastRaceStamp');
    const lastRaceBody = document.getElementById('bvLastRaceBody');
    const historyCountEl = document.getElementById('bvHistoryCount');
    const historyListEl = document.getElementById('bvHistoryList');

    function sortedRanking(list) {
      const q = state.filter.trim().toLowerCase();
      const filtered = (list || []).filter(item => !q || String(item.winner || '').toLowerCase().includes(q));
      const copy = filtered.slice();
      if (state.sortBy === 'recent') {
        copy.sort((a, b) => Number(b.lastAt || 0) - Number(a.lastAt || 0) || Number(a.rank || 999) - Number(b.rank || 999));
      } else if (state.sortBy === 'bestTime') {
        copy.sort((a, b) => parseRaceMs(a.bestTime) - parseRaceMs(b.bestTime) || Number(a.rank || 999) - Number(b.rank || 999));
      } else {
        copy.sort((a, b) => Number(a.rank || 999) - Number(b.rank || 999));
      }
      return copy;
    }

    function updateStatusPillOnly() {
      if (!telemetryMount) return;
      const pill = telemetryMount.querySelector('.bv-conn-pill');
      if (!pill) return;
      pill.className = 'bv-conn-pill ' + (state.connKind === 'live' ? '' : (state.connKind === 'error' ? 'is-error' : 'is-connecting'));
      const txt = pill.querySelector('span:last-child');
      if (txt) txt.textContent = state.connText;
    }

    function renderTelemetry() {
      const d = state.data || { totalRaces: 0, uniqueWinners: 0 };
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const connCss = state.connKind === 'live' ? '' : (state.connKind === 'error' ? 'is-error' : 'is-connecting');

      if (telemetryMount) {
        telemetryMount.innerHTML = `
          <div class="bv-telemetry-bar">
            <div class="bv-status-cluster">
              <span class="bv-conn-pill ${connCss}">
                <span class="bv-conn-dot"></span>
                <span>${esc(state.connText)}</span>
              </span>
              <span class="bv-sync-meta">
                REV <strong>#${esc(d.revision != null ? d.revision : 0)}</strong> · Updated ${renderUtcTimeNode(d.updatedAt, { seconds: true })}
              </span>
            </div>
            <div class="bv-stat-pills">
              <div class="bv-stat-pill">
                <span class="bv-stat-pill-label">Races</span>
                <span class="bv-stat-pill-value">${esc(totalRacesCount)}</span>
              </div>
              <div class="bv-stat-pill">
                <span class="bv-stat-pill-label">Winners</span>
                <span class="bv-stat-pill-value">${esc(d.uniqueWinners || 0)}</span>
              </div>
            </div>
          </div>
        `;
      }
    }

    function renderLastWinnerSpotlight() {
      if (!lastWinnerMount) return;
      const d = state.data || { totalRaces: 0, lastRace: null, races: [] };
      const lastRace = d.lastRace || (d.races && d.races[0]) || null;
      lastWinnerMount.classList.toggle('bv-is-fresh', Boolean(state.freshFlash));

      if (!lastRace) {
        lastWinnerMount.innerHTML = '<div class="bv-empty">Waiting for latest race result...</div>';
        return;
      }

      const players = Array.isArray(lastRace.players) ? lastRace.players : [];
      const secondPlace = players.find(p => String(p.pos) === '2') || null;
      const thirdPlace = players.find(p => String(p.pos) === '3') || null;
      const raceMs = toEpochMs(lastRace.finishedAt || lastRace.updatedAt || d.updatedAt);

      lastWinnerMount.innerHTML = `
        <div class="bv-lw-inner">
          <div class="bv-lw-top-row">
            <div class="bv-lw-tag-group">
              <span class="bv-lw-live-badge">★ LAST WINNER</span>
              <span class="bv-lw-track">${esc((lastRace.kind || 'Highway Race') + ' // ' + (lastRace.where || 'Bayview Highway'))}</span>
            </div>
            <div class="bv-lw-top-right">
              <div class="bv-sync-meta">Finished: ${renderUtcTimeNode(raceMs, { seconds: true })}</div>
              <span class="bv-lw-champ-tag">Race #${esc(d.totalRaces || 1)} Champion</span>
            </div>
          </div>

          <div class="bv-lw-main">
            <div class="bv-lw-left-col">
              <div class="bv-lw-winner-row">
                <span class="bv-flag-slot" data-flag-slot="true" title="Player flag" aria-hidden="true"></span>
                <div class="bv-lw-name" title="${esc(lastRace.winner)}">${esc(lastRace.winner || '--')}</div>
              </div>
              <div class="bv-lw-kpis">
                <div class="bv-lw-kpi">
                  <span class="bv-lw-kpi-label">Win Time</span>
                  <span class="bv-lw-kpi-val">${esc(lastRace.winnerTime || '--')}</span>
                </div>
                <div class="bv-lw-kpi">
                  <span class="bv-lw-kpi-label">Race Bounty</span>
                  <span class="bv-lw-kpi-val bounty">${esc(lastRace.winnerPrize || '$0')}</span>
                </div>
              </div>
            </div>

            <div class="bv-lw-right-col">
              <div class="bv-lw-runners-stack">
                <div class="bv-lw-runner-card r2">
                  <div class="bv-lw-runner-left">
                    <span class="bv-rank-badge bv-rank-2">#2</span>
                    <span class="bv-lw-runner-name">${esc((secondPlace && secondPlace.name) || '--')}</span>
                  </div>
                  <span class="bv-lw-runner-time">${esc((secondPlace && secondPlace.time) || '--')}</span>
                </div>
                <div class="bv-lw-runner-card r3">
                  <div class="bv-lw-runner-left">
                    <span class="bv-rank-badge bv-rank-3">#3</span>
                    <span class="bv-lw-runner-name">${esc((thirdPlace && thirdPlace.name) || '--')}</span>
                  </div>
                  <span class="bv-lw-runner-time">${esc((thirdPlace && thirdPlace.time) || '--')}</span>
                </div>
              </div>
              <button type="button" id="bvViewFullGridBtn" class="bv-lw-full-btn">VIEW FULL RACE TABLE ↓</button>
            </div>
          </div>
        </div>
      `;

      const fullGridBtn = document.getElementById('bvViewFullGridBtn');
      if (fullGridBtn && lastRaceCard) {
        fullGridBtn.addEventListener('click', () => {
          lastRaceCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          lastRaceCard.classList.remove('bv-is-fresh');
          void lastRaceCard.offsetWidth;
          lastRaceCard.classList.add('bv-is-fresh');
          setTimeout(() => lastRaceCard.classList.remove('bv-is-fresh'), 1200);
        });
      }
    }

    function trophySvg(rank) {
      const n = Number(rank);
      const stroke = n === 1 ? '#ffd700' : n === 2 ? '#e2e8f0' : '#d9823b';
      const fill = n === 1 ? 'rgba(255, 215, 0, 0.16)' : n === 2 ? 'rgba(226, 232, 240, 0.14)' : 'rgba(217, 130, 59, 0.16)';
      return `
        <svg class="bv-trophy-svg" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M7 5.5H4.5A1.5 1.5 0 0 0 3 7v1.2A3.8 3.8 0 0 0 6.8 12H7M17 5.5h2.5A1.5 1.5 0 0 1 21 7v1.2A3.8 3.8 0 0 1 17.2 12H17" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M12 14v4M8.5 20h7M10 18h4" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
    }

    function renderPodium() {
      if (!podiumMount) return;
      const d = state.data || { totalRaces: 0, ranking: [] };
      const top3 = (d.ranking || []).slice(0, 3);
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));

      podiumMount.innerHTML = top3.length
        ? `<div class="bv-podium-grid">${top3.map(p => {
            const rCls = rankClass(p.rank);
            const pct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(0) : '0';
            return `
              <article class="bv-podium-card ${rCls} ${state.freshFlash ? 'bv-is-fresh' : ''}">
                <div class="bv-podium-inner">
                  <div class="bv-podium-top">
                    <span class="bv-rank-badge ${rCls}">${esc(rankLabel(p.rank))}</span>
                    <span class="bv-wins-chip">${esc(p.wins)} WINS · ${esc(pct)}%</span>
                  </div>
                  <div class="bv-podium-driver-row">
                    <span class="bv-trophy-box" aria-hidden="true">${trophySvg(p.rank)}</span>
                    <div class="bv-podium-name" title="${esc(p.winner)}">${esc(p.winner)}</div>
                  </div>
                  <div class="bv-podium-metrics">
                    <div class="bv-metric">
                      <span class="bv-metric-label">Best Time</span>
                      <span class="bv-metric-val">${esc(p.bestTime || '--')}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Last Win</span>
                      <span class="bv-metric-val">${renderUtcTimeNode(p.lastAt, { seconds: false })}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Total Bounty</span>
                      <span class="bv-metric-val bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</span>
                    </div>
                  </div>
                </div>
              </article>
            `;
          }).join('')}</div>`
        : '<div class="hud-card"><div class="bv-empty">Waiting for leaderboard results...</div></div>';
    }

    function renderRankingViews() {
      const d = state.data || { totalRaces: 0, ranking: [] };
      const allRanking = d.ranking || [];
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const totalWinsMax = Math.max(1, Number((allRanking[0] && allRanking[0].wins) || 1));
      const rows = sortedRanking(allRanking);

      if (rankingCountEl) rankingCountEl.textContent = rows.length + ' driver(s) ranked';

      if (rankingTbody) {
        rankingTbody.innerHTML = rows.length
          ? rows.map(p => {
              const r = Number(p.rank || 0);
              const rCls = r <= 3 ? ('bv-row-' + r) : '';
              const badgeCls = rankClass(r);
              const widthPct = Math.max(8, Math.round((Number(p.wins || 0) / totalWinsMax) * 100));
              const sharePct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(1) + '%' : '--';
              return `
                <tr class="${rCls}">
                  <td><span class="bv-rank-badge ${badgeCls}">${esc('#' + r)}</span></td>
                  <td class="bv-driver-cell">${esc(p.winner)}</td>
                  <td>
                    <div class="bv-win-bar-wrap">
                      <span class="bv-mono">${esc(p.wins)}</span>
                      <span class="bv-win-bar-track"><span class="bv-win-bar-fill" style="width:${widthPct}%"></span></span>
                    </div>
                  </td>
                  <td class="bv-mono">${esc(sharePct)}</td>
                  <td class="bv-mono">${esc(p.bestTime || '--')}</td>
                  <td class="bv-mono">${renderUtcTimeNode(p.lastAt, { seconds: false })}</td>
                  <td class="bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</td>
                </tr>
              `;
            }).join('')
          : '<tr><td colspan="7" class="bv-empty">No drivers match this filter.</td></tr>';
      }

      if (mobileCardsEl) {
        mobileCardsEl.innerHTML = rows.length
          ? rows.map(p => {
              const r = Number(p.rank || 0);
              const rCls = rankClass(r);
              const sharePct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(1) + '%' : '--';
              return `
                <article class="bv-mobile-card ${rCls}">
                  <div class="bv-mobile-head">
                    <div class="bv-mobile-driver">
                      <span class="bv-rank-badge ${rCls}">${esc('#' + r)}</span>
                      <span class="bv-mobile-driver-name">${esc(p.winner)}</span>
                    </div>
                    <span class="bv-wins-chip">${esc(p.wins)} WINS</span>
                  </div>
                  <div class="bv-mobile-grid">
                    <span><strong>Best Time</strong>${esc(p.bestTime || '--')}</span>
                    <span><strong>Total Bounty</strong><span class="bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</span></span>
                    <span><strong>Last Win (UTC)</strong>${renderUtcTimeNode(p.lastAt, { seconds: false })}</span>
                    <span><strong>Win Rate</strong>${esc(sharePct)}</span>
                  </div>
                </article>
              `;
            }).join('')
          : '<div class="bv-empty">No drivers match this filter.</div>';
      }
    }

    function renderLastRaceAndHistory() {
      const d = state.data || { totalRaces: 0, races: [], lastRace: null };
      const lastRace = d.lastRace || (d.races && d.races[0]) || null;
      const racesList = (d.races || []).slice(0, 40);
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));

      if (lastRaceCard) {
        lastRaceCard.classList.toggle('bv-is-fresh', Boolean(state.freshFlash));
      }
      if (lastRaceTitle) {
        lastRaceTitle.innerHTML = `LATEST RACE GRID <span class="hud-header-accent">//</span> ${esc((lastRace && lastRace.where) || 'BAYVIEW HIGHWAY')}`;
      }
      if (lastRaceStamp) {
        lastRaceStamp.innerHTML = lastRace ? renderUtcTimeNode(lastRace.finishedAt || lastRace.updatedAt, { seconds: true }) : '--';
      }
      if (lastRaceBody) {
        lastRaceBody.innerHTML = lastRace
          ? `
            <div class="bv-last-meta">
              <div class="bv-last-winner-call">
                <span class="bv-rank-badge bv-rank-1">WINNER</span>
                <span class="bv-race-winner">${esc(lastRace.winner || '--')}</span>
                <span class="bv-mono">${esc(lastRace.winnerTime || '--')}</span>
                <span class="bv-prize">${esc(lastRace.winnerPrize || '$0')}</span>
              </div>
              <span class="bv-sync-meta">${esc(lastRace.totalRows || (lastRace.players ? lastRace.players.length : 0))} drivers on grid</span>
            </div>
            ${renderPlayersGrid(lastRace.players, 0)}
          `
          : '<div class="bv-empty">No race grid data yet.</div>';
      }

      if (historyCountEl) {
        historyCountEl.textContent = 'Showing last ' + racesList.length + ' of ' + totalRacesCount;
      }

      if (historyListEl) {
        historyListEl.innerHTML = racesList.length
          ? racesList.map((race, idx) => {
              const rId = race.id || String(idx);
              const isOpen = state.expandedRaces.has(rId);
              const num = Math.max(1, totalRacesCount - idx);
              return `
                <div class="bv-race-item">
                  <button type="button" class="bv-race-trigger" data-race-toggle="${esc(rId)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                    <div class="bv-race-summary">
                      <span class="bv-race-num">#${esc(num)}</span>
                      <span class="bv-race-winner">${esc(race.winner || '--')}</span>
                      <span class="bv-race-meta">${esc(race.winnerTime || '--')} · ${esc(race.winnerPrize || '$0')} · ${esc(race.totalRows || (race.players ? race.players.length : 0))} drivers · ${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false })}</span>
                    </div>
                    <span class="bv-race-caret">${isOpen ? 'CLOSE ▲' : 'VIEW GRID ▼'}</span>
                  </button>
                  ${isOpen ? renderPlayersGrid(race.players, 20) : ''}
                </div>
              `;
            }).join('')
          : '<div class="bv-empty">No races recorded yet.</div>';

        historyListEl.querySelectorAll('[data-race-toggle]').forEach(btn => {
          btn.addEventListener('click', ev => {
            if (ev.target && ev.target.closest && ev.target.closest('.bv-utc-time, .bv-tz-dot')) return;
            const id = btn.getAttribute('data-race-toggle');
            if (!id) return;
            if (state.expandedRaces.has(id)) state.expandedRaces.delete(id);
            else state.expandedRaces.add(id);
            renderLastRaceAndHistory();
          });
        });
      }
    }

    function renderAllDataViews() {
      renderTelemetry();
      renderLastWinnerSpotlight();
      renderPodium();
      renderRankingViews();
      renderLastRaceAndHistory();
    }

    const searchInput = document.getElementById('bvSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', ev => {
        state.filter = ev.target.value || '';
        renderRankingViews();
      });
    }

    appEl.querySelectorAll('[data-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sortBy = btn.getAttribute('data-sort') || 'wins';
        appEl.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b === btn));
        renderRankingViews();
      });
    });

    createLiveFeedClient(
      (payload) => {
        const nextRev = Number(payload && payload.revision != null ? payload.revision : 0);
        const changed = state.revSeen >= 0 && nextRev > state.revSeen;
        state.data = payload;
        state.revSeen = nextRev;
        state.freshFlash = changed;
        renderAllDataViews();
        if (changed) {
          setTimeout(() => {
            state.freshFlash = false;
            if (lastWinnerMount) lastWinnerMount.classList.remove('bv-is-fresh');
            if (lastRaceCard) lastRaceCard.classList.remove('bv-is-fresh');
            if (podiumMount) podiumMount.querySelectorAll('.bv-is-fresh').forEach(el => el.classList.remove('bv-is-fresh'));
          }, 1200);
        }
      },
      (kind, msg) => {
        state.connKind = kind;
        state.connText = msg;
        updateStatusPillOnly();
      }
    );

    renderAllDataViews();
  }

  function enhancePortalPage() {
    const appEl = document.getElementById('app');
    if (!appEl) return;

    const root = document.body.dataset.depth === '1' ? '../' : (document.body.dataset.depth === '2' ? '../../' : './');
    const shell = appEl.querySelector('.page-shell');
    const hero = shell && shell.querySelector('header.hero-card');
    const strip = shell && shell.querySelector('.checkered-strip');
    const footer = shell && shell.querySelector('footer.site-footer');

    if (shell && hero && footer) {
      shell.classList.add('compact-viewport');
      hero.classList.remove('socials-hero-card');
      hero.classList.add('bv-live-hero');

      const badgeEl = hero.querySelector('.hero-badge');
      if (badgeEl) {
        badgeEl.classList.add('bv-live-badge');
        badgeEl.removeAttribute('hidden');
        badgeEl.innerHTML = '<span class="dot"></span><span>BAYVIEW // LIVE SCOREBOARD</span>';
      }
      const subEl = hero.querySelector('.hero-sub');
      if (subEl) {
        subEl.removeAttribute('hidden');
        subEl.textContent = 'HIGHWAY WINNERS · REALTIME · ZERO F5';
      }

      shell.querySelectorAll('.nav-pill.active').forEach(pill => pill.classList.remove('active'));
      const livePill = shell.querySelector('.nav-pill.live-pill');
      if (livePill) livePill.classList.add('active');

      const anchor = strip || hero;
      let cursor = anchor.nextSibling;
      while (cursor && cursor !== footer) {
        const next = cursor.nextSibling;
        cursor.parentNode.removeChild(cursor);
        cursor = next;
      }

      const wrapper = document.createElement('div');
      wrapper.id = 'bvLiveDashboardMount';
      wrapper.innerHTML = buildDashboardSectionsMarkup();
      shell.insertBefore(wrapper, footer);

      wireDashboardLogic(appEl);
      return;
    }

    appEl.innerHTML = `
      <div class="page-shell compact-viewport">
        <header class="hero-card portal-page-hero bv-live-hero">
          <div class="hero-bg-art" style="background-image:url('${esc(root)}assets/header_bayview.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap"><img src="${esc(root)}assets/logo_bayview.jpg" alt="Bayview Live"></div>
            <div class="hero-copy">
              <div class="hero-badge bv-live-badge"><span class="dot"></span><span>BAYVIEW // LIVE SCOREBOARD</span></div>
              <p class="hero-sub portal-page-tagline">HIGHWAY WINNERS · REALTIME · ZERO F5</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        ${buildDashboardSectionsMarkup()}
      </div>
    `;
    wireDashboardLogic(appEl);
  }

  if (document.body && (document.body.dataset.liveRoute === 'bayview-live' || document.body.dataset.page === 'bayview-live')) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', enhancePortalPage);
    } else {
      enhancePortalPage();
    }
  }
})();