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
    const raceLookup = new Map();

    function registerRaceLookup(race, num) {
      if (!race) return '';
      const key = String(race.id || ('race-' + num));
      raceLookup.set(key, { race: race, raceNumber: num });
      return key;
    }

    function openRaceReplay(raceKey) {
      const entry = raceLookup.get(String(raceKey || ''));
      if (entry && entry.race) {
        BayviewReplayController.open(entry.race, entry.raceNumber);
      }
    }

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
              <div class="bv-lw-actions">
                <button type="button" class="bv-replay-btn is-compact" data-replay-key="${esc(registerRaceLookup(lastRace, d.totalRaces || 1))}">▶ VIEW REPLAY</button>
                <button type="button" id="bvViewFullGridBtn" class="bv-lw-full-btn">VIEW FULL RACE TABLE ↓</button>
              </div>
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
        const lastKey = registerRaceLookup(lastRace, totalRacesCount || 1);
        lastRaceBody.innerHTML = lastRace
          ? `
            <div class="bv-last-meta">
              <div class="bv-last-winner-call">
                <span class="bv-rank-badge bv-rank-1">WINNER</span>
                <span class="bv-race-winner">${esc(lastRace.winner || '--')}</span>
                <span class="bv-mono">${esc(lastRace.winnerTime || '--')}</span>
                <span class="bv-prize">${esc(lastRace.winnerPrize || '$0')}</span>
              </div>
              <div class="bv-race-head-actions">
                <button type="button" class="bv-replay-btn is-sm" data-replay-key="${esc(lastKey)}">▶ VIEW REPLAY</button>
                <span class="bv-sync-meta">${esc(lastRace.totalRows || (lastRace.players ? lastRace.players.length : 0))} drivers on grid</span>
              </div>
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
              const lookupKey = registerRaceLookup(race, num);
              return `
                <div class="bv-race-item">
                  <div class="bv-race-head">
                    <button type="button" class="bv-race-trigger" data-race-toggle="${esc(rId)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                      <div class="bv-race-summary">
                        <span class="bv-race-num">#${esc(num)}</span>
                        <span class="bv-race-winner">${esc(race.winner || '--')}</span>
                        <span class="bv-race-meta">${esc(race.winnerTime || '--')} · ${esc(race.winnerPrize || '$0')} · ${esc(race.totalRows || (race.players ? race.players.length : 0))} drivers · ${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false })}</span>
                      </div>
                      <span class="bv-race-caret">${isOpen ? 'CLOSE ▲' : 'VIEW GRID ▼'}</span>
                    </button>
                    <button type="button" class="bv-replay-btn is-sm" data-replay-key="${esc(lookupKey)}">▶ VIEW REPLAY</button>
                  </div>
                  ${isOpen ? renderPlayersGrid(race.players, 20) : ''}
                </div>
              `;
            }).join('')
          : '<div class="bv-empty">No races recorded yet.</div>';

        historyListEl.querySelectorAll('[data-race-toggle]').forEach(btn => {
          btn.addEventListener('click', ev => {
            if (ev.target && ev.target.closest && ev.target.closest('.bv-utc-time, .bv-tz-dot, [data-replay-key]')) return;
            const id = btn.getAttribute('data-race-toggle');
            if (!id) return;
            if (state.expandedRaces.has(id)) state.expandedRaces.delete(id);
            else state.expandedRaces.add(id);
            renderLastRaceAndHistory();
          });
        });
      }
    }

    appEl.addEventListener('click', ev => {
      const replayBtn = ev.target && ev.target.closest ? ev.target.closest('[data-replay-key]') : null;
      if (!replayBtn) return;
      ev.preventDefault();
      ev.stopPropagation();
      openRaceReplay(replayBtn.getAttribute('data-replay-key'));
    });

    function renderAllDataViews() {
      raceLookup.clear();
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
      const bayviewPill = shell.querySelector('.nav-pill[data-nav-key="bayview-live"]') || shell.querySelector('.nav-pill[href*="bayview_live"]');
      if (bayviewPill) bayviewPill.classList.add('active');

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

  const BayviewReplayController = (function () {
    const ANCHORS = [[.245,.520],[.243,.570],[.232,.640],[.242,.715],[.275,.735],[.320,.708],[.365,.718],[.425,.752],[.468,.818],[.535,.812],[.605,.778],[.675,.785],[.718,.735],[.732,.640],[.775,.575],[.778,.460],[.772,.378],[.730,.348],[.662,.320],[.620,.245],[.568,.210],[.495,.245],[.415,.245],[.335,.265],[.270,.335],[.246,.425]];
    const INNER_BRANCH = [[.246,.545],[.256,.555],[.272,.575],[.287,.600],[.300,.630],[.308,.660],[.318,.706]];
    const STREETS = [[[.275,.36],[.345,.41],[.430,.46],[.510,.44],[.595,.40],[.675,.39],[.755,.42]],[[.295,.52],[.385,.53],[.475,.56],[.565,.52],[.655,.54],[.745,.56]],[[.345,.66],[.435,.65],[.520,.67],[.615,.64],[.705,.67]],[[.365,.27],[.378,.39],[.388,.53],[.402,.70]],[[.468,.25],[.478,.39],[.475,.56],[.488,.78]],[[.568,.22],[.560,.37],[.565,.52],[.580,.75]],[[.642,.29],[.635,.43],[.655,.54],[.665,.76]],[[.290,.42],[.360,.45],[.438,.37],[.525,.32],[.618,.35]],[[.505,.45],[.545,.59],[.605,.63],[.692,.60]]];
    const PALETTE = [
      '#ffd700', '#e2e8f0', '#fb923c', '#00e5ff', '#22c55e',
      '#ec4899', '#a855f7', '#38bdf8', '#a3e635', '#ff3b5c',
      '#2dd4bf', '#facc15', '#818cf8', '#fb7185', '#34d399',
      '#60a5fa', '#e879f9', '#bef264', '#67e8f9', '#f43f5e',
      '#fde047', '#c084fc', '#4ade80', '#f472b6', '#3b82f6', '#fdba74'
    ];

    function smooth(points, closed, steps) {
      const out = [], n = points.length, count = closed ? n : n - 1;
      for (let i = 0; i < count; i++) {
        const p0 = closed ? points[(i - 1 + n) % n] : points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = closed ? points[(i + 1) % n] : points[i + 1];
        const p3 = closed ? points[(i + 2) % n] : points[Math.min(n - 1, i + 2)];
        for (let j = 0; j < steps; j++) {
          const t = j / steps, t2 = t * t, t3 = t2 * t;
          out.push([
            .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
            .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
          ]);
        }
      }
      if (!closed) out.push(points[n - 1]);
      return out;
    }

    const LOOP = smooth(ANCHORS, true, 24);
    const BRANCH = smooth(INNER_BRANCH, false, 16);
    const SMOOTH_STREETS = STREETS.map(s => smooth(s, false, 12));

    let modalEl = null;
    let rafId = 0;
    let lastFrameTs = 0;
    let state = {
      open: false,
      playing: true,
      speed: 5,
      elapsedMs: 0,
      durationMs: 90000,
      winMs: 72000,
      allLabels: false,
      selectedIdx: -1,
      racers: []
    };

    function formatClock(ms) {
      const secTotal = Math.max(0, ms / 1000);
      const mins = Math.floor(secTotal / 60);
      const secs = (secTotal % 60).toFixed(2).padStart(5, '0');
      return String(mins).padStart(2, '0') + ':' + secs;
    }

    function buildRacers(race) {
      const winParsed = parseRaceMs(race && race.winnerTime);
      const winMs = Number.isFinite(winParsed) && winParsed > 1000 ? winParsed : 72000;
      const list = (Array.isArray(race && race.players) && race.players.length)
        ? race.players
        : (race && race.winner ? [{ pos: '1', name: race.winner, time: race.winnerTime || '--', pay: race.winnerPrize || '', state: 'finished' }] : []);
      let maxMs = winMs;

      const racers = list.map((pl, idx) => {
        const rawPos = String(pl.pos || '').trim();
        const numPos = Number(rawPos);
        const rankNum = Number.isFinite(numPos) && numPos > 0 ? numPos : (idx + 1);
        const timeStr = String(pl.time || '').trim();
        let finishMs = Infinity;
        if (pl.state !== 'gone' && !/didn'?t start|dnf|out/i.test(timeStr)) {
          if (rankNum === 1) {
            finishMs = winMs;
          } else if (timeStr.startsWith('+')) {
            const gapMs = parseRaceMs(timeStr.slice(1));
            if (Number.isFinite(gapMs)) finishMs = winMs + gapMs;
          } else {
            const absMs = parseRaceMs(timeStr);
            if (Number.isFinite(absMs) && absMs >= winMs * 0.6) finishMs = absMs;
          }
        }
        if (Number.isFinite(finishMs) && finishMs > maxMs) maxMs = finishMs;

        const nameHash = String(pl.name || '').split('').reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) | 0), 7);
        const lanePattern = [-5.5, -2.5, 0, 2.5, 5.5];
        return {
          idx: idx,
          badgeText: Number.isFinite(numPos) && numPos > 0 ? String(numPos) : '–',
          rankNum: rankNum,
          name: pl.name || '--',
          rawTime: timeStr || '--',
          pay: pl.pay || '',
          color: PALETTE[idx % PALETTE.length],
          finishMs: finishMs,
          dns: !Number.isFinite(finishMs),
          lanePx: lanePattern[idx % lanePattern.length],
          phaseShift: ((Math.abs(nameHash) % 100) / 100) * Math.PI * 2,
          waveAmp: 0.006 + ((Math.abs(nameHash) % 5) * 0.0025),
          gridSlotOffset: -0.004 - (idx * 0.0014)
        };
      });

      return { racers: racers, winMs: winMs, durationMs: Math.round(maxMs + 2500) };
    }

    function ensureModal() {
      if (modalEl) return modalEl;
      modalEl = document.createElement('div');
      modalEl.id = 'bvReplayModal';
      modalEl.className = 'bv-replay-backdrop';
      modalEl.hidden = true;
      modalEl.innerHTML = `
        <div class="bv-replay-dialog" role="dialog" aria-modal="true" aria-labelledby="bvReplayTitle">
          <div class="bv-replay-header">
            <div class="bv-replay-title-group">
              <span id="bvReplayTitle" class="bv-replay-title">BAYVIEW RACE REPLAY</span>
              <span id="bvReplaySub" class="bv-replay-sub">--</span>
            </div>
            <button type="button" id="bvReplayCloseBtn" class="bv-replay-close" aria-label="Close replay">✕ CLOSE</button>
          </div>
          <div class="bv-replay-controls">
            <div class="bv-replay-btn-group">
              <button type="button" id="bvReplayPlayBtn" class="bv-ctrl-btn active">⏸ PAUSE</button>
              <button type="button" id="bvReplayRestartBtn" class="bv-ctrl-btn">↺ RESTART</button>
              <button type="button" class="bv-ctrl-btn" data-replay-speed="1">1×</button>
              <button type="button" class="bv-ctrl-btn" data-replay-speed="2">2×</button>
              <button type="button" class="bv-ctrl-btn active" data-replay-speed="5">5×</button>
              <button type="button" class="bv-ctrl-btn" data-replay-speed="10">10×</button>
              <button type="button" id="bvReplayLabelsBtn" class="bv-ctrl-btn">ALL NAMES</button>
            </div>
            <div class="bv-replay-scrub-wrap">
              <input type="range" id="bvReplayScrubber" class="bv-replay-scrubber" min="0" max="1000" value="0" aria-label="Replay timeline">
              <span id="bvReplayClock" class="bv-replay-clock">00:00.00 / 00:00.00</span>
            </div>
          </div>
          <div class="bv-replay-body">
            <div class="bv-replay-stage">
              <canvas id="bvReplayCanvas" class="bv-replay-canvas"></canvas>
              <div class="bv-replay-stage-hint">
                <span>BAYVIEW OUTER RING · REAL FINISH ORDER &amp; EXACT TIME GAPS</span>
                <span>CLICK DRIVER ON RIGHT TO TRACK</span>
              </div>
            </div>
            <div id="bvReplayRoster" class="bv-replay-roster"></div>
          </div>
        </div>
      `;
      document.body.appendChild(modalEl);

      const closeBtn = document.getElementById('bvReplayCloseBtn');
      const playBtn = document.getElementById('bvReplayPlayBtn');
      const restartBtn = document.getElementById('bvReplayRestartBtn');
      const labelsBtn = document.getElementById('bvReplayLabelsBtn');
      const scrubber = document.getElementById('bvReplayScrubber');

      if (closeBtn) closeBtn.addEventListener('click', close);
      modalEl.addEventListener('click', ev => { if (ev.target === modalEl) close(); });
      document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && state.open) close(); });

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          if (state.elapsedMs >= state.durationMs && !state.playing) state.elapsedMs = 0;
          state.playing = !state.playing;
          syncControlsUi();
        });
      }
      if (restartBtn) {
        restartBtn.addEventListener('click', () => {
          state.elapsedMs = 0;
          state.playing = true;
          syncControlsUi();
        });
      }
      if (labelsBtn) {
        labelsBtn.addEventListener('click', () => {
          state.allLabels = !state.allLabels;
          labelsBtn.classList.toggle('active', state.allLabels);
          drawFrame();
        });
      }
      modalEl.querySelectorAll('[data-replay-speed]').forEach(btn => {
        btn.addEventListener('click', () => {
          const sp = Number(btn.getAttribute('data-replay-speed')) || 5;
          state.speed = sp;
          modalEl.querySelectorAll('[data-replay-speed]').forEach(b => b.classList.toggle('active', b === btn));
        });
      });
      if (scrubber) {
        scrubber.addEventListener('input', ev => {
          const ratio = Number(ev.target.value || 0) / 1000;
          state.elapsedMs = ratio * state.durationMs;
          drawFrame();
          syncClockAndRoster();
        });
      }

      return modalEl;
    }

    function syncControlsUi() {
      const playBtn = document.getElementById('bvReplayPlayBtn');
      if (playBtn) {
        playBtn.textContent = state.playing ? '⏸ PAUSE' : '▶ PLAY';
        playBtn.classList.toggle('active', state.playing);
      }
      if (modalEl) {
        modalEl.querySelectorAll('[data-replay-speed]').forEach(b => {
          b.classList.toggle('active', Number(b.getAttribute('data-replay-speed')) === state.speed);
        });
      }
    }

    function syncClockAndRoster() {
      const clockEl = document.getElementById('bvReplayClock');
      const scrubber = document.getElementById('bvReplayScrubber');
      const rosterEl = document.getElementById('bvReplayRoster');
      if (clockEl) clockEl.textContent = formatClock(state.elapsedMs) + ' / ' + formatClock(state.durationMs);
      if (scrubber) scrubber.value = String(Math.round((state.elapsedMs / Math.max(1, state.durationMs)) * 1000));
      if (rosterEl) {
        rosterEl.querySelectorAll('[data-racer-idx]').forEach(item => {
          const idx = Number(item.getAttribute('data-racer-idx'));
          const r = state.racers[idx];
          if (!r) return;
          item.classList.toggle('is-selected', idx === state.selectedIdx);
          const statusEl = item.querySelector('.bv-replay-driver-status');
          if (!statusEl) return;
          if (r.dns) {
            statusEl.textContent = r.rawTime;
            statusEl.classList.remove('is-finished');
          } else if (state.elapsedMs >= r.finishMs) {
            statusEl.textContent = 'FIN · ' + r.rawTime;
            statusEl.classList.add('is-finished');
          } else {
            const pct = Math.min(99, Math.max(0, Math.round((state.elapsedMs / r.finishMs) * 100)));
            statusEl.textContent = pct + '%';
            statusEl.classList.remove('is-finished');
          }
        });
      }
    }

    function renderRosterList() {
      const rosterEl = document.getElementById('bvReplayRoster');
      if (!rosterEl) return;
      rosterEl.innerHTML = state.racers.map(r => `
        <button type="button" class="bv-replay-driver-item ${r.dns ? 'is-dns' : ''}" data-racer-idx="${r.idx}">
          <span class="bv-replay-driver-left">
            <span class="bv-replay-swatch" style="background:${esc(r.color)}">${esc(r.badgeText)}</span>
            <span class="bv-replay-driver-name" title="${esc(r.name)}">${esc(r.name)}</span>
          </span>
          <span class="bv-replay-driver-status">${esc(r.dns ? r.rawTime : '0%')}</span>
        </button>
      `).join('');
      rosterEl.querySelectorAll('[data-racer-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-racer-idx'));
          state.selectedIdx = (state.selectedIdx === idx) ? -1 : idx;
          syncClockAndRoster();
          drawFrame();
        });
      });
    }

    function computeProgress(racer, elapsedMs) {
      if (racer.dns) {
        return ((racer.gridSlotOffset % 1) + 1) % 1;
      }
      if (elapsedMs >= racer.finishMs) {
        const settle = Math.min(0.025, ((elapsedMs - racer.finishMs) / 5000) * 0.025);
        return (1 + settle) % 1;
      }
      const rawU = Math.max(0, Math.min(1, elapsedMs / Math.max(1, racer.finishMs)));
      const eased = Math.pow(rawU, 0.94);
      const wave = Math.sin(rawU * Math.PI) * Math.sin(rawU * Math.PI * 2 + racer.phaseShift) * racer.waveAmp;
      const u = Math.max(0, Math.min(0.999, eased + wave));
      return ((u % 1) + 1) % 1;
    }

    function drawFrame() {
      const canvas = document.getElementById('bvReplayCanvas');
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width, h = rect.height;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, w, h);

      const padX = w < 460 ? 22 : 34;
      const padY = h < 300 ? 20 : 28;
      const project = p => [
        padX + ((p[0] - .232) / (.778 - .232)) * (w - padX * 2),
        padY + ((p[1] - .210) / (.818 - .210)) * (h - padY * 2)
      ];
      const trace = (pts, closed) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const [x, y] = project(p);
          if (!i) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        if (closed) ctx.closePath();
      };

      ctx.strokeStyle = 'rgba(150,155,175,.05)';
      ctx.lineWidth = 1;
      for (let x = 24; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 24; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(86,91,112,.26)';
      ctx.lineWidth = 1.6;
      SMOOTH_STREETS.forEach(s => { trace(s, false); ctx.stroke(); });

      trace(LOOP, true);
      ctx.shadowColor = 'rgba(230,25,56,.68)';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = 'rgba(230,25,56,.60)';
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.shadowBlur = 0;

      trace(LOOP, true);
      ctx.strokeStyle = '#d5d5df';
      ctx.lineWidth = 7.5;
      ctx.stroke();

      trace(LOOP, true);
      ctx.strokeStyle = '#181821';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      trace(LOOP, true);
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,.22)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.globalAlpha = .34;
      trace(BRANCH, false);
      ctx.strokeStyle = '#b8b8c2';
      ctx.lineWidth = 5;
      ctx.stroke();
      trace(BRANCH, false);
      ctx.strokeStyle = '#181821';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();

      const [sx, sy] = project(ANCHORS[0]);
      const cell = 4.5, cols = 8;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < 2; r++) {
          ctx.fillStyle = (c + r) % 2 ? '#14141a' : '#f3efe6';
          ctx.fillRect(sx - cols * cell / 2 + c * cell, sy - cell + r * cell, cell, cell);
        }
      }

      const drawOrder = state.racers.slice().sort((a, b) => {
        if (a.idx === state.selectedIdx) return 1;
        if (b.idx === state.selectedIdx) return -1;
        return b.rankNum - a.rankNum;
      });

      drawOrder.forEach(r => {
        const prog = computeProgress(r, state.elapsedMs);
        const fIdx = (prog * LOOP.length) % LOOP.length;
        const idx0 = Math.floor(fIdx) % LOOP.length;
        const idx1 = (idx0 + 1) % LOOP.length;
        const frac = fIdx - Math.floor(fIdx);
        const [x0, y0] = project(LOOP[idx0]);
        const [x1, y1] = project(LOOP[idx1]);
        const cx = x0 + (x1 - x0) * frac;
        const cy = y0 + (y1 - y0) * frac;
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const px = cx + Math.sin(angle) * r.lanePx;
        const py = cy - Math.cos(angle) * r.lanePx;

        const isSel = r.idx === state.selectedIdx;
        const radius = isSel ? 11.5 : (r.rankNum <= 3 ? 10 : 8.5);

        ctx.save();
        ctx.globalAlpha = r.dns ? 0.45 : 1;
        ctx.translate(px, py);

        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.moveTo(radius + 5, 0);
        ctx.lineTo(radius - 3, -5);
        ctx.lineTo(radius - 3, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.shadowColor = r.color;
        ctx.shadowBlur = isSel ? 16 : 8;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.lineWidth = isSel ? 2.5 : 1.5;
        ctx.strokeStyle = isSel ? '#ffffff' : '#09090d';
        ctx.stroke();

        ctx.fillStyle = '#09090d';
        ctx.font = `900 ${radius >= 10 ? 9.5 : 8}px Orbitron, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.badgeText, 0, 0.5);
        ctx.restore();

        const showTag = isSel || state.allLabels || r.rankNum <= 3;
        if (showTag && !r.dns) {
          const label = '#' + r.badgeText + ' ' + r.name;
          ctx.save();
          ctx.font = '700 10px Orbitron, sans-serif';
          const tw = Math.min(130, ctx.measureText(label).width);
          const lx = Math.max(4, Math.min(w - tw - 14, px - (tw + 10) / 2));
          const ly = py - radius - 20 < 4 ? py + radius + 6 : py - radius - 20;
          ctx.fillStyle = 'rgba(9, 10, 15, 0.9)';
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(lx, ly, tw + 10, 15, 5);
          } else {
            ctx.rect(lx, ly, tw + 10, 15);
          }
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, lx + 5, ly + 8, 128);
          ctx.restore();
        }
      });
    }

    function tick(now) {
      if (!state.open) {
        rafId = 0;
        return;
      }
      if (!lastFrameTs) lastFrameTs = now;
      const dt = Math.min(100, Math.max(0, now - lastFrameTs));
      lastFrameTs = now;
      if (state.playing) {
        state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + dt * state.speed);
        if (state.elapsedMs >= state.durationMs) {
          state.playing = false;
          syncControlsUi();
        }
      }
      drawFrame();
      syncClockAndRoster();
      rafId = requestAnimationFrame(tick);
    }

    function open(race, raceNumber) {
      ensureModal();
      const built = buildRacers(race);
      state.racers = built.racers;
      state.winMs = built.winMs;
      state.durationMs = built.durationMs;
      state.elapsedMs = 0;
      state.playing = true;
      state.selectedIdx = -1;
      state.open = true;

      const titleEl = document.getElementById('bvReplayTitle');
      const subEl = document.getElementById('bvReplaySub');
      if (titleEl) titleEl.textContent = 'BAYVIEW RACE REPLAY // RACE #' + (raceNumber || 1);
      if (subEl) subEl.textContent = (race.winner || '--') + ' · ' + (race.winnerTime || '--') + ' · ' + state.racers.length + ' DRIVERS';

      renderRosterList();
      syncControlsUi();
      syncClockAndRoster();
      modalEl.hidden = false;
      document.body.style.overflow = 'hidden';
      lastFrameTs = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function close() {
      state.open = false;
      state.playing = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (modalEl) modalEl.hidden = true;
      document.body.style.overflow = '';
    }

    return { open: open, close: close };
  })();

  if (document.body && (document.body.dataset.liveRoute === 'bayview-live' || document.body.dataset.page === 'bayview-live')) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', enhancePortalPage);
    } else {
      enhancePortalPage();
    }
  }
})();