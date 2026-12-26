/* WOTAN RACE // Battle CAR'ds Controller (Forge 5/Month + 1x1 / 3x3 / 5x5 Matchmaking) */
(function () {
  'use strict';

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('bcNavMount', 'battle_cards', '../');
  }

  const E = window.WotanCarCardsEngine;
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SAMPLES = {
    hummer: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'HUMMER', hash: '0x6126dd4d' }, visual: { plate: { text: 'WOTAN' }, neon: { underglow: { rgb: [57, 255, 20] } } }, performance: { levels: { weight: 0, transmission: 2, nitrous: 3, engine: 3, turbo: 3, suspension: 0, brakes: 2, ecu: 3, tires: 3 }, parts: new Array(24).fill(0).map((_, i) => i + 6), uniques: [] } },
    cturix: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'SKYLINE', hash: '0x11111111' }, visual: { plate: { text: 'CTX008' }, parts: { kitCarbon: 'l3', spoiler: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(36).fill(0).map((_, i) => i), uniques: [] } },
    snowysilvia: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'G35', hash: '0x22222222' }, visual: { plate: { text: 'SNWCOAT' }, parts: { spoiler: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(36).fill(0).map((_, i) => i), uniques: [] } },
    monroe: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: '350Z', hash: '0x33333333' }, visual: { plate: { text: 'HWKWND75' }, parts: { hoodCarbon: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(35).fill(0).map((_, i) => i), uniques: ['engine', 'turbo'] } },
  };

  const HOUSE_DECK = [
    { cardId: 'HOUSE_WOTAN_H2', slug: 'hummer', owner: 'Wotan', portraitFile: 'front_hummer.webp', raw: SAMPLES.hummer },
    { cardId: 'HOUSE_CTURIX_R34', slug: 'cturix', owner: 'CturiX', portraitFile: 'front_cturix.webp', raw: SAMPLES.cturix },
    { cardId: 'HOUSE_SNOWY_G35', slug: 'snowysilvia', owner: 'SnowySilvia', portraitFile: 'front_snowysilvia.webp', raw: SAMPLES.snowysilvia },
    { cardId: 'HOUSE_MONROE_350Z', slug: 'monroe', owner: 'Monroe_the_Cat', portraitFile: 'front_monroe.webp', raw: SAMPLES.monroe },
    { cardId: 'HOUSE_WUSHOO_R34', slug: 'nicolas_wushoo', owner: 'nicolas_wushoo', portraitFile: 'front_nicolas_wushoo.webp', raw: Object.assign({}, SAMPLES.cturix, { visual: { plate: { text: 'WUSHOO' } }, performance: { levels: SAMPLES.cturix.performance.levels, parts: new Array(35).fill(0), uniques: ['weight', 'engine', 'turbo'] } }) },
  ].map(h => Object.assign(E.computeCarCardStats(h.raw, { owner: h.owner, slug: h.slug, imageUrl: h.portraitFile }), { cardId: h.cardId, isHouse: true }));

  const ACH_LIST = [
    { id: 'cards_forge_1', title: 'CAR\'d FORGER I', desc: 'Forge 1 car card', check: st => st.forged >= 1 },
    { id: 'cards_forge_3', title: 'CAR\'d FORGER III', desc: 'Forge 3 car cards', check: st => st.forged >= 3 },
    { id: 'cards_forge_5', title: 'FULL DECK (5/5)', desc: 'Forge 5 car cards', check: st => st.forged >= 5 },
    { id: 'cards_1v1_1', title: '1x1 DUELIST I', desc: 'Win 1x1 · 1 time', check: st => st.wins1v1 >= 1 },
    { id: 'cards_1v1_5', title: '1x1 DUELIST V', desc: 'Win 1x1 · 5 times', check: st => st.wins1v1 >= 5 },
    { id: 'cards_1v1_10', title: '1x1 OVERLORD X', desc: 'Win 1x1 · 10 times', check: st => st.wins1v1 >= 10 },
    { id: 'cards_3v3_1', title: '3x3 SQUAD I', desc: 'Win 3x3 · 1 time', check: st => st.wins3v3 >= 1 },
    { id: 'cards_3v3_5', title: '3x3 SQUAD V', desc: 'Win 3x3 · 5 times', check: st => st.wins3v3 >= 5 },
    { id: 'cards_3v3_10', title: '3x3 WARLORD X', desc: 'Win 3x3 · 10 times', check: st => st.wins3v3 >= 10 },
    { id: 'cards_5v5_1', title: '5x5 DECKMASTER I', desc: 'Win 5x5 · 1 time', check: st => st.wins5v5 >= 1 },
    { id: 'cards_5v5_5', title: '5x5 DECKMASTER V', desc: 'Win 5x5 · 5 times', check: st => st.wins5v5 >= 5 },
    { id: 'cards_5v5_10', title: '5x5 EMPEROR X', desc: 'Win 5x5 · 10 times', check: st => st.wins5v5 >= 10 },
  ];

  const MODE_NEED = { '1v1': 1, '3v3': 3, '5v5': 5 };
  let activeMode = '1v1';
  let pendingBlueprint = null;
  let pendingCard = null;
  let remoteCards = [];
  let remoteStats = {};
  let usedThisMonth = 0;
  let maxMonthly = 5;
  let selectedCardIds = [];

  function getSession() {
    if (window.WotanSiteNav && typeof window.WotanSiteNav.getSession === 'function') {
      return window.WotanSiteNav.getSession();
    }
    try { return JSON.parse(localStorage.getItem('wotan_vault_session_v1') || 'null'); } catch (_) { return null; }
  }

  function currentNick() {
    const s = getSession();
    return String((s && s.user && s.user.nickname) || '').trim();
  }

  function currentToken() {
    const s = getSession();
    return String((s && s.sessionToken) || '').trim();
  }

  function setMsg(text, type) {
    const el = document.getElementById('bcForgeMsg');
    if (!el) return;
    el.className = 'bc-status-msg' + (type ? ' is-' + type : '');
    el.textContent = text;
  }

  function previewRawBlueprint(rawObj, labelHint) {
    const nick = currentNick() || labelHint || 'YOUR PILOT';
    const card = E.computeCarCardStats(rawObj, { owner: nick });
    const slot = document.getElementById('bcPreviewSlot');
    const forgeBtn = document.getElementById('bcForgeBtn');
    if (!card || !card.ok) {
      pendingBlueprint = null;
      pendingCard = null;
      if (forgeBtn) forgeBtn.disabled = true;
      setMsg((card && card.error) || 'Invalid blueprint.', 'err');
      if (slot) slot.innerHTML = '<div class="bc-empty-card">INVALID .nfsbuild.json</div>';
      return;
    }
    pendingBlueprint = typeof rawObj === 'string' ? JSON.parse(rawObj) : rawObj;
    pendingCard = card;
    if (slot) slot.innerHTML = E.renderCarCardHtml(card, { assetBase: '../assets/car_cards/' });
    if (forgeBtn) forgeBtn.disabled = !(currentToken() && currentNick() && usedThisMonth < maxMonthly);
    setMsg(`Validated ${card.carLabel} — ${card.totalHp} HP · FORÇA ${card.ovr}. Ready to forge.`, 'ok');
  }

  function getPoolCards() {
    const mappedRemote = remoteCards.map(rc => {
      const card = rc.blueprint
        ? E.computeCarCardStats(rc.blueprint, { owner: rc.nickname })
        : null;
      if (card && card.ok) return Object.assign(card, { cardId: rc.cardId, isRemote: true });
      return {
        ok: true,
        cardId: rc.cardId,
        carId: rc.carId || 'HUMMER',
        carLabel: rc.carLabel || 'NFSU2 Machine',
        cls: 'PRO',
        suit: 'spade',
        plate: rc.plate || 'WOTAN',
        owner: rc.nickname || 'PILOT',
        rarity: rc.ovr >= 86 ? 'DOOM-FORGED' : 'PRO TUNER',
        totalHp: Number(rc.totalHp || 450),
        ovr: Number(rc.ovr || 76),
        stats: rc.stats || { speed: 76, accel: 76, handling: 76, nitro: 76, armor: 76 },
        uniques: [],
        partsCount: 30,
        portraitFile: (E.CAR_SPECS[rc.carId] && E.CAR_SPECS[rc.carId].img) || '',
        isRemote: true,
      };
    });
    const combined = [...mappedRemote, ...HOUSE_DECK];
    return combined;
  }

  function renderDeckAndAuth() {
    const nick = currentNick();
    const token = currentToken();
    const hint = document.getElementById('bcAuthHint');
    const qPill = document.getElementById('bcQuotaBadge');
    const forgeBtn = document.getElementById('bcForgeBtn');

    if (hint) {
      hint.textContent = (token && nick)
        ? `Signed in as ${nick} (${Math.max(0, maxMonthly - usedThisMonth)} slots left this month).`
        : 'Sign in from the top bar to save forged CAR\'ds & record official wins.';
    }
    if (qPill) {
      qPill.textContent = `${usedThisMonth} / ${maxMonthly} USED THIS MONTH`;
      qPill.classList.toggle('is-full', usedThisMonth >= maxMonthly);
    }
    if (forgeBtn) forgeBtn.disabled = !(pendingBlueprint && token && nick && usedThisMonth < maxMonthly);

    const pool = getPoolCards();
    const grid = document.getElementById('bcDeckGrid');
    const countEl = document.getElementById('bcPoolCount');
    if (countEl) countEl.textContent = `(${pool.length} CARDS)`;

    const need = MODE_NEED[activeMode];
    selectedCardIds = selectedCardIds.filter(id => pool.some(c => c.cardId === id)).slice(0, need);

    if (grid) {
      grid.innerHTML = pool.map(c => E.renderCarCardHtml(c, {
        assetBase: '../assets/car_cards/',
        selectable: true,
        selected: selectedCardIds.includes(c.cardId),
        cardId: c.cardId,
      })).join('');
      grid.querySelectorAll('[data-card-id]').forEach(el => {
        el.addEventListener('click', () => {
          const cid = el.dataset.cardId;
          if (selectedCardIds.includes(cid)) {
            selectedCardIds = selectedCardIds.filter(x => x !== cid);
          } else {
            if (selectedCardIds.length >= need) selectedCardIds.shift();
            selectedCardIds.push(cid);
          }
          renderSelectionMeta();
          el.closest('.bc-deck-grid').querySelectorAll('[data-card-id]').forEach(cardEl => {
            cardEl.classList.toggle('is-selected', selectedCardIds.includes(cardEl.dataset.cardId));
          });
        });
      });
    }

    const oppSel = document.getElementById('bcOppSelect');
    if (oppSel && !oppSel.options.length) {
      const owners = Array.from(new Set(pool.map(c => c.owner))).filter(Boolean);
      const opts = ['HOUSE WOTAN BOSS DECK', ...owners];
      oppSel.innerHTML = opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
    }
    renderSelectionMeta();
    renderAchievements();
  }

  function renderSelectionMeta() {
    const need = MODE_NEED[activeMode];
    const labels = { '1v1': '1x1 DUEL (1 CARD)', '3v3': '3x3 SQUADRON (3 CARDS)', '5v5': '5x5 FULL DECK (5 CARDS)' };
    const tEl = document.getElementById('bcModeTitle');
    const cEl = document.getElementById('bcPickCount');
    const hEl = document.getElementById('bcNeedHint');
    if (tEl) tEl.textContent = labels[activeMode];
    if (cEl) cEl.textContent = `${selectedCardIds.length} / ${need}`;
    if (hEl) hEl.textContent = String(need);
  }

  function renderAchievements() {
    const nk = currentNick().toLowerCase();
    const rs = (nk && remoteStats[nk]) || {};
    let ls = {};
    try { ls = JSON.parse(localStorage.getItem('wotan_bcards_local_stats_v1') || '{}'); } catch (_) {}
    const st = {
      forged: Math.max(Number(rs.forgedTotal || 0), usedThisMonth, Number(ls.forged || 0)),
      wins1v1: Math.max(Number(rs.wins1v1 || 0), Number(ls.wins1v1 || 0)),
      wins3v3: Math.max(Number(rs.wins3v3 || 0), Number(ls.wins3v3 || 0)),
      wins5v5: Math.max(Number(rs.wins5v5 || 0), Number(ls.wins5v5 || 0)),
    };
    const recEl = document.getElementById('bcRecordPill');
    if (recEl) recEl.textContent = `1x1: ${st.wins1v1}W · 3x3: ${st.wins3v3}W · 5x5: ${st.wins5v5}W`;

    const grid = document.getElementById('bcAchGrid');
    if (!grid) return;
    grid.innerHTML = ACH_LIST.map(a => {
      const earned = a.check(st);
      return `<article class="bc-ach-tile${earned ? ' is-earned' : ''}">
        <img src="../assets/licenses/ach_battle_cards.webp" alt="">
        <div><strong>${esc(a.title)}</strong><small>${esc(a.desc)}${earned ? ' · UNLOCKED' : ''}</small></div>
      </article>`;
    }).join('');
  }

  async function refreshRemote() {
    const url = apiUrl();
    if (!url) { renderDeckAndAuth(); return; }
    try {
      const nk = encodeURIComponent(currentNick());
      const res = await fetch(`${url}?action=battleCardsData&nickname=${nk}&_=${Date.now()}`);
      const json = await res.json();
      if (json && json.ok) {
        remoteCards = Array.isArray(json.cards) ? json.cards : [];
        remoteStats = (json.stats && typeof json.stats === 'object') ? json.stats : {};
        usedThisMonth = Number(json.usedThisMonth || 0);
        maxMonthly = Number(json.maxMonthly || 5);
      }
    } catch (_) {}
    renderDeckAndAuth();
  }

  async function forgePendingCard() {
    const token = currentToken();
    const url = apiUrl();
    if (!pendingBlueprint || !token || !url) return;
    const btn = document.getElementById('bcForgeBtn');
    if (btn) btn.disabled = true;
    setMsg('Forging Battle CAR\'d to Wotan Vault...', '');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'forgeBattleCard', sessionToken: token, blueprint: pendingBlueprint }),
      });
      const json = await res.json();
      if (!json || !json.ok) {
        setMsg((json && json.error) || 'Failed to forge CAR\'d.', 'err');
      } else {
        setMsg(`Forged ${json.card.carLabel} (${json.card.totalHp} HP · FORÇA ${json.card.ovr})!`, 'ok');
        await refreshRemote();
      }
    } catch (err) {
      setMsg('Network error forging card.', 'err');
    }
    if (btn) btn.disabled = false;
  }

  async function startBattle() {
    const pool = getPoolCards();
    const need = MODE_NEED[activeMode];
    if (selectedCardIds.length < need) {
      selectedCardIds = pool.slice(0, need).map(c => c.cardId);
      renderDeckAndAuth();
    }
    const playerCards = selectedCardIds.map(id => pool.find(c => c.cardId === id)).filter(Boolean);
    const oppName = (document.getElementById('bcOppSelect') || {}).value || 'HOUSE WOTAN BOSS DECK';
    let oppPool = oppName === 'HOUSE WOTAN BOSS DECK'
      ? HOUSE_DECK.slice()
      : pool.filter(c => c.owner === oppName);
    while (oppPool.length < need) oppPool = oppPool.concat(HOUSE_DECK);
    const oppCards = oppPool.slice(0, need);

    const axes = ['speed', 'accel', 'handling', 'nitro', 'armor'];
    const axisLabels = { speed: 'VELOCIDADE', accel: 'ACELERAÇÃO', handling: 'DIRIGIBILIDADE', nitro: 'NITRO', armor: 'CHASSIS' };
    let pWins = 0, oWins = 0;
    const roundRows = playerCards.map((pc, idx) => {
      const oc = oppCards[idx];
      // Balanced duel chooses each lane's signature axis cleanly + HP tiebreak edge
      const axis = axes[(idx + Math.floor(Math.random() * axes.length)) % axes.length];
      const pv = (pc.stats && pc.stats[axis]) || pc.ovr || 70;
      const ov = (oc.stats && oc.stats[axis]) || oc.ovr || 70;
      const win = pv > ov || (pv === ov && pc.ovr >= oc.ovr);
      if (win) pWins++; else oWins++;
      return `<div class="bc-round-row">
        <div><strong>${esc(pc.carLabel)}</strong> (${esc(pc.owner)}) — <b style="color:${win ? '#4ade80' : '#94a3b8'}">${pv}</b></div>
        <div class="bc-round-mid">R${idx + 1} · ${axisLabels[axis]}</div>
        <div style="text-align:right"><b>${ov}</b> — ${esc(oc.carLabel)} (${esc(oc.owner)})</div>
      </div>`;
    }).join('');

    const playerWon = pWins > oWins;
    const stage = document.getElementById('bcBattleStage');
    if (stage) {
      stage.innerHTML = `<div class="bc-duel-rounds">
        <div class="bc-duel-head">
          <span>${esc(currentNick() || 'CHALLENGER')} (${pWins}) VS (${oWins}) ${esc(oppName)}</span>
          <span class="${playerWon ? 'is-win' : 'is-loss'}">${playerWon ? 'VICTORY // CAR\'ds WON' : 'DEFEAT // RIVAL WON'}</span>
        </div>
        ${roundRows}
      </div>`;
    }

    // Update local + server Battle CAR'ds match records
    try {
      const ls = JSON.parse(localStorage.getItem('wotan_bcards_local_stats_v1') || '{}');
      if (playerWon) {
        if (activeMode === '1v1') ls.wins1v1 = (ls.wins1v1 || 0) + 1;
        if (activeMode === '3v3') ls.wins3v3 = (ls.wins3v3 || 0) + 1;
        if (activeMode === '5v5') ls.wins5v5 = (ls.wins5v5 || 0) + 1;
      }
      localStorage.setItem('wotan_bcards_local_stats_v1', JSON.stringify(ls));
    } catch (_) {}

    const token = currentToken();
    const url = apiUrl();
    if (token && url) {
      try {
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'recordBattleCardMatch',
            sessionToken: token,
            mode: activeMode,
            opponentNick: oppName,
            playerDeckIds: selectedCardIds,
            won: playerWon,
          }),
        });
        await refreshRemote();
        return;
      } catch (_) {}
    }
    renderAchievements();
  }

  function wire() {
    document.getElementById('bcFileInput')?.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > E.MAX_NFSBUILD_BYTES) { setMsg('File exceeds 64 KB limit.', 'err'); return; }
      const txt = await f.text();
      previewRawBlueprint(txt, 'YOU');
    });

    document.querySelectorAll('[data-bc-sample]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.bcSample;
        if (SAMPLES[k]) previewRawBlueprint(SAMPLES[k], k.toUpperCase());
      });
    });

    document.getElementById('bcForgeBtn')?.addEventListener('click', forgePendingCard);
    document.getElementById('bcBattleBtn')?.addEventListener('click', startBattle);
    document.getElementById('bcAutoFillBtn')?.addEventListener('click', () => {
      const pool = getPoolCards();
      const need = MODE_NEED[activeMode];
      selectedCardIds = pool.slice(0, need).map(c => c.cardId);
      renderDeckAndAuth();
    });

    document.querySelectorAll('[data-bc-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.bcMode || '1v1';
        document.querySelectorAll('[data-bc-mode]').forEach(b => b.classList.toggle('is-active', b === btn));
        selectedCardIds = [];
        renderDeckAndAuth();
      });
    });

    previewRawBlueprint(SAMPLES.hummer, 'Wotan');
    refreshRemote();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
