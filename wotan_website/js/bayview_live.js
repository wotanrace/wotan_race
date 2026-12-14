(function () {
  const DEFAULT_API_BASE = 'https://wotan-bayview-live.wotanrace.workers.dev';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getApiBase() {
    try {
      const p = new URLSearchParams(window.location.search);
      const custom = (p.get('api') || '').trim().replace(/\/+$/, '');
      if (custom && /^https?:\/\//i.test(custom)) return custom;
    } catch (_) {}
    return DEFAULT_API_BASE;
  }

  function wsUrlFromHttp(base) {
    return base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:') + '/ws';
  }

  function rankClass(rank) {
    if (rank === 1) return 'bv-rank-1';
    if (rank === 2) return 'bv-rank-2';
    if (rank === 3) return 'bv-rank-3';
    return 'bv-rank-other';
  }

  function rankLabel(rank) {
    if (rank === 1) return '#1 OURO';
    if (rank === 2) return '#2 PRATA';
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

  function formatLocalStamp(isoOrMs) {
    if (!isoOrMs) return '--';
    const d = new Date(isoOrMs);
    if (Number.isNaN(d.getTime())) return String(isoOrMs);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function renderPlayersGrid(players, limit) {
    const slice = Array.isArray(players) ? (limit ? players.slice(0, limit) : players) : [];
    if (!slice.length) return '<div class="bv-empty">Sem dados da corrida ainda.</div>';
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
    const apiBase = getApiBase();
    let ws = null;
    let pingTimer = null;
    let reconnectTimer = null;
    let fallbackPollTimer = null;
    let retryMs = 1200;
    let destroyed = false;

    async function fetchSnapshot() {
      try {
        const res = await fetch(apiBase + '/data', { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        if (json && typeof json === 'object') onData(json, 'http');
      } catch (err) {
        onStatus('error', 'Sync HTTP falhou: ' + (err && err.message ? err.message : 'erro'));
      }
    }

    function clearTimers() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    }

    function connectWs() {
      if (destroyed) return;
      clearTimers();
      onStatus('connecting', 'Conectando WebSocket...');
      try {
        ws = new WebSocket(wsUrlFromHttp(apiBase));
      } catch (_) {
        scheduleReconnect();
        return;
      }

      ws.addEventListener('open', () => {
        retryMs = 1200;
        onStatus('live', 'AO VIVO · WebSocket');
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
            onStatus('live', 'AO VIVO · WebSocket');
          }
        } catch (_) {}
      });

      ws.addEventListener('close', () => {
        if (destroyed) return;
        onStatus('reconnecting', 'Reconectando WS...');
        scheduleReconnect();
      });

      ws.addEventListener('error', () => {
        if (destroyed) return;
        onStatus('reconnecting', 'Reconectando WS...');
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

    fetchSnapshot();
    connectWs();
    fallbackPollTimer = setInterval(() => {
      if (!ws || ws.readyState !== WebSocket.OPEN) fetchSnapshot();
    }, 8000);

    return {
      apiBase: apiBase,
      refresh: fetchSnapshot,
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
      <h1 class="upcoming-events-heading"><span>BAYVIEW HIGHWAY</span><span class="upcoming-events-slash" aria-hidden="true">//</span><span>PLACAR AO VIVO</span></h1>

      <div id="bvTelemetryMount"></div>
      <div id="bvPodiumMount"></div>

      <div class="bv-sections">
        <section class="hud-card" aria-label="Ranking Completo Bayview">
          <div class="hud-card-header roster-card-header">
            <span>RANKING DE VENCEDORES <span class="hud-header-accent">//</span> TEMPO REAL</span>
            <span id="bvRankingCount" class="bv-sync-meta">0 piloto(s)</span>
          </div>
          <div class="bv-toolbar">
            <div class="bv-search-wrap">
              <input id="bvSearchInput" class="bv-search-input" type="search" placeholder="Filtrar piloto..." autocomplete="off">
            </div>
            <div class="bv-sort-group" role="group" aria-label="Ordenação">
              <button type="button" class="bv-sort-btn active" data-sort="wins">Vitórias</button>
              <button type="button" class="bv-sort-btn" data-sort="recent">Mais Recente</button>
              <button type="button" class="bv-sort-btn" data-sort="bestTime">Melhor Tempo</button>
            </div>
          </div>
          <div class="bv-table-wrap">
            <table class="bv-table">
              <thead>
                <tr>
                  <th>POS</th>
                  <th>PILOTO</th>
                  <th>VITÓRIAS</th>
                  <th>WIN %</th>
                  <th>MELHOR TEMPO</th>
                  <th>ÚLTIMA VITÓRIA</th>
                  <th>PRÊMIO TOTAL</th>
                </tr>
              </thead>
              <tbody id="bvRankingTbody"></tbody>
            </table>
          </div>
          <div id="bvMobileCards" class="bv-mobile-cards"></div>
        </section>

        <section id="bvLastRaceCard" class="hud-card" aria-label="Última Corrida">
          <div class="hud-card-header roster-card-header">
            <span id="bvLastRaceTitle">ÚLTIMA CORRIDA <span class="hud-header-accent">//</span> BAYVIEW HIGHWAY</span>
            <span id="bvLastRaceStamp" class="bv-sync-meta">--</span>
          </div>
          <div id="bvLastRaceBody"></div>
        </section>

        <section class="hud-card" aria-label="Widget OBS Browser Source">
          <div class="hud-card-header roster-card-header">
            <span>WIDGET OBS LIVE <span class="hud-header-accent">//</span> SEM F5 (WEBSOCKET)</span>
            <a id="bvOpenObsLink" class="bv-sync-meta" href="#" target="_blank" rel="noopener noreferrer">ABRIR EM NOVA GUIA &gt;&gt;</a>
          </div>
          <div class="bv-obs-box">
            <div class="bv-obs-controls">
              <button type="button" class="bv-sort-btn active" data-obs-bg="transparent">Fundo Transparente (OBS)</button>
              <button type="button" class="bv-sort-btn" data-obs-bg="dark">Fundo Escuro</button>
              <button type="button" class="bv-sort-btn active" data-obs-rows="5">Top 5</button>
              <button type="button" class="bv-sort-btn" data-obs-rows="8">Top 8</button>
              <button type="button" class="bv-sort-btn" data-obs-rows="10">Top 10</button>
            </div>
            <div class="bv-obs-url-row">
              <input id="bvObsUrlInput" class="bv-obs-url-input" type="text" readonly value="">
              <button type="button" id="bvCopyObsBtn" class="bv-btn-primary">COPIAR URL OBS</button>
              <a id="bvApiLink" class="bv-btn-secondary" href="#" target="_blank" rel="noopener noreferrer">JSON API</a>
            </div>
            <iframe id="bvObsIframe" class="bv-obs-preview-frame" title="Preview do Widget OBS Bayview Live"></iframe>
          </div>
        </section>

        <section class="hud-card" aria-label="Histórico de Corridas">
          <div class="hud-card-header roster-card-header">
            <span>HISTÓRICO RECENTE <span class="hud-header-accent">//</span> CORRIDAS FINALIZADAS</span>
            <span id="bvHistoryCount" class="bv-sync-meta">--</span>
          </div>
          <div id="bvHistoryList" class="bv-history-list"></div>
        </section>
      </div>
    `;
  }

  function wireDashboardLogic(appEl, root) {
    const state = {
      data: null,
      revSeen: -1,
      connKind: 'connecting',
      connText: 'Conectando...',
      filter: '',
      sortBy: 'wins',
      expandedRaces: new Set(),
      obsRows: 5,
      obsBg: 'transparent',
      obsView: 'both',
      currentObsUrl: '',
      freshFlash: false
    };

    const telemetryMount = document.getElementById('bvTelemetryMount');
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
    const obsUrlInput = document.getElementById('bvObsUrlInput');
    const openObsLink = document.getElementById('bvOpenObsLink');
    const obsIframe = document.getElementById('bvObsIframe');
    const apiLink = document.getElementById('bvApiLink');

    let feed = null;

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

    function buildObsWidgetUrl() {
      const baseOrigin = window.location.protocol.startsWith('http')
        ? (window.location.origin + '/bayview_live/widget/')
        : (root + 'bayview_live/widget/');
      const qs = new URLSearchParams();
      qs.set('rows', String(state.obsRows));
      qs.set('bg', state.obsBg);
      qs.set('view', state.obsView);
      if (feed && feed.apiBase !== DEFAULT_API_BASE) qs.set('api', feed.apiBase);
      return baseOrigin + '?' + qs.toString();
    }

    function syncObsWidgetBox() {
      const url = buildObsWidgetUrl();
      if (obsUrlInput) obsUrlInput.value = url;
      if (openObsLink) openObsLink.href = url;
      if (apiLink) apiLink.href = (feed ? feed.apiBase : DEFAULT_API_BASE) + '/data';
      if (obsIframe && state.currentObsUrl !== url) {
        state.currentObsUrl = url;
        obsIframe.src = url;
      }
    }

    function updateStatusPillOnly() {
      if (!telemetryMount) return;
      const pill = telemetryMount.querySelector('.bv-conn-pill');
      if (!pill) return;
      pill.className = 'bv-conn-pill ' + (state.connKind === 'live' ? '' : (state.connKind === 'error' ? 'is-error' : 'is-connecting'));
      const txt = pill.querySelector('span:last-child');
      if (txt) txt.textContent = state.connText;
    }

    function renderTelemetryAndPodium() {
      const d = state.data || { totalRaces: 0, uniqueWinners: 0, ranking: [] };
      const top3 = (d.ranking || []).slice(0, 3);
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
                REV <strong>#${esc(d.revision != null ? d.revision : 0)}</strong> · Atualizado ${esc(formatLocalStamp(d.updatedAt))}
              </span>
            </div>
            <div class="bv-stat-pills">
              <div class="bv-stat-pill">
                <span class="bv-stat-pill-label">Corridas</span>
                <span class="bv-stat-pill-value">${esc(totalRacesCount)}</span>
              </div>
              <div class="bv-stat-pill">
                <span class="bv-stat-pill-label">Vencedores</span>
                <span class="bv-stat-pill-value">${esc(d.uniqueWinners || 0)}</span>
              </div>
              <div class="bv-stat-pill">
                <span class="bv-stat-pill-label">Líder</span>
                <span class="bv-stat-pill-value accent">${esc((top3[0] && top3[0].winner) || '--')}</span>
              </div>
            </div>
          </div>
        `;
      }

      if (podiumMount) {
        podiumMount.innerHTML = top3.length
          ? `<div class="bv-podium-grid">${top3.map(p => {
              const rCls = rankClass(p.rank);
              const pct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(0) : '0';
              return `
                <article class="bv-podium-card ${rCls} ${state.freshFlash ? 'bv-is-fresh' : ''}">
                  <div class="bv-podium-top">
                    <span class="bv-rank-badge ${rCls}">${esc(rankLabel(p.rank))}</span>
                    <span class="bv-wins-chip">${esc(p.wins)} WINS · ${esc(pct)}%</span>
                  </div>
                  <div class="bv-podium-name" title="${esc(p.winner)}">${esc(p.winner)}</div>
                  <div class="bv-podium-metrics">
                    <div class="bv-metric">
                      <span class="bv-metric-label">Melhor Tempo</span>
                      <span class="bv-metric-val">${esc(p.bestTime || '--')}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Última Vitória</span>
                      <span class="bv-metric-val">${esc(p.lastTime || '--')}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Prêmio Total</span>
                      <span class="bv-metric-val bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</span>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}</div>`
          : '<div class="hud-card"><div class="bv-empty">Aguardando primeiras corridas do servidor...</div></div>';
      }
    }

    function renderRankingViews() {
      const d = state.data || { totalRaces: 0, ranking: [] };
      const allRanking = d.ranking || [];
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const totalWinsMax = Math.max(1, Number((allRanking[0] && allRanking[0].wins) || 1));
      const rows = sortedRanking(allRanking);

      if (rankingCountEl) rankingCountEl.textContent = rows.length + ' piloto(s) listado(s)';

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
                  <td class="bv-mono">${esc((p.lastDate || '') + ' ' + (p.lastTime || ''))}</td>
                  <td class="bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</td>
                </tr>
              `;
            }).join('')
          : '<tr><td colspan="7" class="bv-empty">Nenhum piloto encontrado para este filtro.</td></tr>';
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
                    <span><strong>Melhor Tempo</strong>${esc(p.bestTime || '--')}</span>
                    <span><strong>Prêmio Total</strong><span class="bv-prize">${esc(p.totalPrize || formatMoney(p.totalPrizeValue))}</span></span>
                    <span><strong>Última Vitória</strong>${esc((p.lastDate || '') + ' ' + (p.lastTime || ''))}</span>
                    <span><strong>Aproveitamento</strong>${esc(sharePct)}</span>
                  </div>
                </article>
              `;
            }).join('')
          : '<div class="bv-empty">Nenhum piloto encontrado para este filtro.</div>';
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
        lastRaceTitle.innerHTML = `ÚLTIMA CORRIDA <span class="hud-header-accent">//</span> ${esc((lastRace && lastRace.where) || 'BAYVIEW HIGHWAY')}`;
      }
      if (lastRaceStamp) {
        lastRaceStamp.textContent = lastRace ? ((lastRace.date || '') + ' ' + (lastRace.time || '')) : '--';
      }
      if (lastRaceBody) {
        lastRaceBody.innerHTML = lastRace
          ? `
            <div class="bv-last-meta">
              <div class="bv-last-winner-call">
                <span class="bv-rank-badge bv-rank-1">VENCEDOR</span>
                <span class="bv-race-winner">${esc(lastRace.winner || '--')}</span>
                <span class="bv-mono">${esc(lastRace.winnerTime || '--')}</span>
                <span class="bv-prize">${esc(lastRace.winnerPrize || '$0')}</span>
              </div>
              <span class="bv-sync-meta">${esc(lastRace.totalRows || (lastRace.players ? lastRace.players.length : 0))} pilotos na corrida</span>
            </div>
            ${renderPlayersGrid(lastRace.players, 0)}
          `
          : '<div class="bv-empty">Sem dados da última corrida ainda.</div>';
      }

      if (historyCountEl) {
        historyCountEl.textContent = 'Mostrando últimas ' + racesList.length + ' de ' + totalRacesCount;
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
                      <span class="bv-race-meta">${esc(race.winnerTime || '--')} · ${esc(race.winnerPrize || '$0')} · ${esc((race.date || '') + ' ' + (race.time || ''))} · ${esc(race.totalRows || (race.players ? race.players.length : 0))} pilotos</span>
                    </div>
                    <span class="bv-race-caret">${isOpen ? 'FECHAR ▲' : 'VER TABELA ▼'}</span>
                  </button>
                  ${isOpen ? renderPlayersGrid(race.players, 20) : ''}
                </div>
              `;
            }).join('')
          : '<div class="bv-empty">Nenhuma corrida registrada.</div>';

        historyListEl.querySelectorAll('[data-race-toggle]').forEach(btn => {
          btn.addEventListener('click', () => {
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
      renderTelemetryAndPodium();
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

    appEl.querySelectorAll('[data-obs-bg]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.obsBg = btn.getAttribute('data-obs-bg') || 'transparent';
        appEl.querySelectorAll('[data-obs-bg]').forEach(b => b.classList.toggle('active', b === btn));
        syncObsWidgetBox();
      });
    });

    appEl.querySelectorAll('[data-obs-rows]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.obsRows = Number(btn.getAttribute('data-obs-rows') || 5);
        appEl.querySelectorAll('[data-obs-rows]').forEach(b => b.classList.toggle('active', b === btn));
        syncObsWidgetBox();
      });
    });

    const copyBtn = document.getElementById('bvCopyObsBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const val = buildObsWidgetUrl();
        try {
          await navigator.clipboard.writeText(val);
          copyBtn.textContent = 'COPIADO!';
          setTimeout(() => { copyBtn.textContent = 'COPIAR URL OBS'; }, 1600);
        } catch (_) {
          if (obsUrlInput) obsUrlInput.select();
        }
      });
    }

    feed = createLiveFeedClient(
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

    syncObsWidgetBox();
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
        subEl.textContent = 'HIGHWAY WINNERS · TEMPO REAL · ZERO F5';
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

      wireDashboardLogic(appEl, root);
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
              <p class="hero-sub portal-page-tagline">HIGHWAY WINNERS · TEMPO REAL · ZERO F5</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        ${buildDashboardSectionsMarkup()}
      </div>
    `;
    wireDashboardLogic(appEl, root);
  }

  function mountWidget() {
    const rootEl = document.getElementById('bvWidgetApp');
    if (!rootEl) return;

    const params = new URLSearchParams(window.location.search);
    const maxRows = Math.max(1, Math.min(20, Number(params.get('rows') || 5) || 5));
    const bgMode = (params.get('bg') || 'transparent').toLowerCase();
    const viewMode = (params.get('view') || 'both').toLowerCase();
    const customTitle = (params.get('title') || 'BAYVIEW // WINNERS LIVE').trim();

    if (bgMode === 'dark' || bgMode === 'card') {
      document.body.classList.add('bv-bg-dark');
    }

    let lastRev = -1;

    function renderWidget(data, flash) {
      const d = data || { totalRaces: 0, ranking: [], lastRace: null };
      const rows = (d.ranking || []).slice(0, maxRows);
      const last = d.lastRace || (d.races && d.races[0]) || null;

      const listHtml = viewMode === 'last' ? '' : (
        rows.length
          ? rows.map(p => {
              const r = Number(p.rank || 0);
              const rCls = rankClass(r);
              return `
                <div class="bv-wrow ${rCls} ${flash ? 'bv-is-fresh' : ''}">
                  <div class="bv-wrow-left">
                    <span class="bv-wrow-rank">#${esc(r)}</span>
                    <span class="bv-wrow-name">${esc(p.winner)}</span>
                  </div>
                  <div class="bv-wrow-right">
                    <span class="bv-wrow-best">${esc(p.bestTime || '--')}</span>
                    <span class="bv-wrow-wins">${esc(p.wins)} W</span>
                  </div>
                </div>
              `;
            }).join('')
          : '<div class="bv-empty">Aguardando placar...</div>'
      );

      const footHtml = viewMode === 'ranking' ? '' : `
        <div class="bv-widget-foot">
          <span class="bv-widget-last-label">Última</span>
          <span class="bv-widget-last-winner">${esc(last ? (last.winner + ' · ' + (last.winnerTime || '--') + ' · ' + (last.winnerPrize || '')) : 'Aguardando...')}</span>
        </div>
      `;

      rootEl.innerHTML = `
        <div class="bv-widget-shell ${flash ? 'bv-is-fresh' : ''}">
          <div class="bv-widget-head">
            <div class="bv-widget-title-wrap">
              <span id="bvWidgetDot" class="bv-widget-live-dot" title="Realtime WebSocket"></span>
              <span class="bv-widget-title">${esc(customTitle)}</span>
            </div>
            <span class="bv-widget-races">${esc(d.totalRaces || 0)} CORRIDAS</span>
          </div>
          ${listHtml ? `<div class="bv-widget-list">${listHtml}</div>` : ''}
          ${footHtml}
        </div>
      `;
    }

    renderWidget(null, false);

    createLiveFeedClient(
      (payload) => {
        const rev = Number(payload && payload.revision != null ? payload.revision : 0);
        const flash = lastRev >= 0 && rev > lastRev;
        lastRev = rev;
        renderWidget(payload, flash);
      },
      (kind) => {
        const dot = document.getElementById('bvWidgetDot');
        if (!dot) return;
        dot.style.background = kind === 'live' ? '#22c55e' : (kind === 'error' ? '#ff2430' : '#ffdc78');
        dot.style.boxShadow = '0 0 10px ' + dot.style.background;
      }
    );
  }

  window.WotanBayviewLive = {
    enhancePortalPage: enhancePortalPage,
    mountWidget: mountWidget
  };

  if (document.body && (document.body.dataset.liveRoute === 'bayview-live' || document.body.dataset.page === 'bayview-live')) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', enhancePortalPage);
    } else {
      enhancePortalPage();
    }
  }
})();