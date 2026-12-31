(function () {
  'use strict';

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('achNavMount', 'achievements', '../');
  }

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  const TRACKER_OVERALL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const ACH_CACHE_KEY = 'wotan_bv_ach_cache_v2';
  const ACH_MEDIA_CACHE_KEY = 'wotan_bv_ach_media_v1';

  const BUILTIN_MILESTONES = [
    { id: 'milionario', minWins: 500, title: 'MILLIONAIRE TAG', subtitle: '$1M BOUNTY // 500+ BAYVIEW WINS', badgeLabel: '$1,000,000', metricLabel: 'BOUNTY', metricValue: '$1,000,000', footer: 'WOTAN RACE', order: 8, style: 'money', color: '#0d3318', accent: '#39ff14', frameColor: '#d4af37', icon: 'crown', image: '../assets/achievements/milionario.png?v=20261227mil3', enabled: true, logicNote: 'Auto-unlocked at 500+ wins = $1M bounty. Money falls, the ape collects.', players: {} },
    { id: 'wins_11',  minWins: 11,  title: '11 WINS',  subtitle: 'CRIMSON CARBON I // 11+ BAYVIEW WINS',   badgeLabel: '11+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO I / VI',   footer: 'WOTAN RACE', order: 9,  style: 'carbon-0', color: '#1a060a', accent: '#e04856', frameColor: '#1b1f28', icon: 'shield', enabled: true, logicNote: 'Auto-unlocked at 11+ official Bayview Live wins (stacks & evolves up to 999).', players: {} },
    { id: 'wins_33',  minWins: 33,  title: '33 WINS',  subtitle: 'CRIMSON CARBON II // 33+ BAYVIEW WINS',  badgeLabel: '33+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO II / VI',  footer: 'WOTAN RACE', order: 10, style: 'carbon-1', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'star',   enabled: true, logicNote: 'Evolves from 11 WINS at 33+ official Bayview Live wins.', players: {} },
    { id: 'wins_111', minWins: 111, title: '111 WINS', subtitle: 'CRIMSON CARBON III // 111+ BAYVIEW WINS',badgeLabel: '111+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO III / VI', footer: 'WOTAN RACE', order: 11, style: 'carbon-2', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'bolt',   enabled: true, logicNote: 'Evolves from 33 WINS at 111+ official Bayview Live wins.', players: {} },
    { id: 'wins_333', minWins: 333, title: '333 WINS', subtitle: 'CRIMSON CARBON IV // 333+ BAYVIEW WINS', badgeLabel: '333+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO IV / VI',  footer: 'WOTAN RACE', order: 12, style: 'carbon-3', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'flame',  enabled: true, logicNote: 'Evolves from 111 WINS at 333+ official Bayview Live wins.', players: {} },
    { id: 'wins_666', minWins: 666, title: '666 WINS', subtitle: 'CRIMSON CARBON V // 666+ BAYVIEW WINS',  badgeLabel: '666+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO V / VI',   footer: 'WOTAN RACE', order: 13, style: 'carbon-4', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'trophy', enabled: true, logicNote: 'Evolves from 333 WINS at 666+ official Bayview Live wins.', players: {} },
    { id: 'wins_999', minWins: 999, title: '999 WINS', subtitle: 'CRIMSON CARBON MAX // 999+ BAYVIEW WINS',badgeLabel: '999+ WINS', metricLabel: 'EVOLUTION', metricValue: 'MAX // VI',    footer: 'WOTAN RACE', order: 14, style: 'carbon-5', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'crown',  enabled: true, logicNote: 'Final evolution of the Win Milestone card at 999+ wins.', players: {} }
  ];
  const BUILTIN_NEW_ERA = [
    { id: 'new_era_racer', title: 'NEW ERA RACER', subtitle: 'NEW ERA 2027 // 01 JAN LOOP', badgeLabel: 'NEW ERA 2027', metricLabel: 'EDITION', metricValue: 'UNIQUE 2027', footer: 'WOTAN RACE', order: 5, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#10b981', icon: 'star', image: '../assets/achievements/new_era_racer.svg?v=20261231newyear5', enabled: true, logicNote: 'Exclusive New Era 2027 badge for every driver who raced the Bayview loop on Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'battle_world_conqueror', title: 'INQUISITOR OF THE NEW DYNASTY', subtitle: 'NEW DYNASTY 2027 // FIRST WIN OF THE DYNASTY', badgeLabel: 'FROM 01 JAN 2027', metricLabel: 'NEW DYNASTY WINS', metricValue: 'INQUISITOR', footer: 'WOTAN RACE', order: 6, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#d4af37', icon: 'trophy', image: '../assets/achievements/battle_world_conqueror.svg?v=20261231newyear5', enabled: true, logicNote: 'Awarded to every driver who wins at least one Bayview race in the New Dynasty, from Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'last_ride_2026', title: 'LAST RIDE OF 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC LOOP', badgeLabel: '31 DEC 2026', metricLabel: 'EDITION', metricValue: 'UNIQUE 2026', footer: 'WOTAN RACE', order: 7, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#10b981', icon: 'star', image: '../assets/achievements/last_ride_2026.svg?v=20261231newyear5', enabled: true, logicNote: 'Exclusive badge for every driver who raced the Bayview loop on Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'final_winner_2026', title: 'LAST POLE POSITION 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC WINNER', badgeLabel: '31 DEC 2026', metricLabel: 'LAST WINS', metricValue: 'POLE POSITION', footer: 'WOTAN RACE', order: 7.5, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#d4af37', icon: 'trophy', image: '../assets/achievements/final_winner_2026.svg?v=20261231newyear5', enabled: true, logicNote: 'Awarded to every driver who won at least one Bayview race on the last day of 2026, Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} }
  ];
  const MILESTONE_BY_ID = Object.fromEntries(BUILTIN_MILESTONES.map(m => [m.id, m.minWins]));

  let activeFilter = 'all';
  let defs = [];
  let ranking = [];
  let battleStats = {};
  let deadStats = {};
  const mediaCache = {};

  try {
    const mc = JSON.parse(localStorage.getItem(ACH_MEDIA_CACHE_KEY) || '{}');
    if (mc && mc.items && typeof mc.items === 'object') Object.assign(mediaCache, mc.items);
  } catch (_) {}

  function iconSvg(iconName) {
    const k = String(iconName || 'shield').toLowerCase();
    if (k === 'trophy') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 10h28v14c0 9-6 16-14 16s-14-7-14-16V10z" fill="currentColor" opacity="0.92"/><path d="M18 14h-8v6c0 6 4 10 9 10M46 14h8v6c0 6-4 10-9 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="28" y="38" width="8" height="10" fill="currentColor"/><path d="M20 50h24l2 6H18l2-6z" fill="currentColor"/></svg>';
    if (k === 'crown') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 46L14 18l18 14 18-14 6 28H8z" fill="currentColor"/><rect x="8" y="48" width="48" height="6" rx="2" fill="currentColor"/></svg>';
    if (k === 'star') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7.6 15.8L57 24.2 44.3 36.4 47.4 54 32 45.6 16.6 54l3.1-17.6L7 24.2l17.4-2.4z" fill="currentColor"/></svg>';
    if (k === 'flame') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M34 6c2 10-4 16-4 16s8-2 10-9c8 8 12 17 12 25 0 11-9 20-20 20S12 49 12 38c0-9 6-18 12-23 0 6 3 9 3 9s-1-10 7-18z" fill="currentColor"/></svg>';
    if (k === 'bolt') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M36 4L14 36h15l-4 24 25-34H34l2-22z" fill="currentColor"/></svg>';
    if (k === 'medal') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6h10l6 18h-8L20 6zm14 0h10l-8 18h-8l6-18z" fill="currentColor" opacity="0.8"/><circle cx="32" cy="40" r="16" fill="currentColor"/><path d="M32 29l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4L32 46l-6.7 3.5 1.3-7.4-5.4-5.2 7.5-1.1L32 29z" fill="#0b0d12" opacity="0.55"/></svg>';
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l20 8v16c0 14-8.6 23.8-20 28C20.6 53.8 12 44 12 30V14l20-8z" fill="currentColor" opacity="0.92"/><path d="M32 16l5 10 11 1.6-8 7.8 1.9 11L32 41.2 22.1 46.4 24 35.4l-8-7.8L27 26l5-10z" fill="#0b0d12" opacity="0.55"/></svg>';
  }

  // [new-year-guard-pure:start]
  // Last-good union (same rule as player-profile.js): a seeded payload
  // with an emptied roster or a missing def never removes a badge/holder
  // already shown. Incoming fields win per def; players are unioned.
  function dynastyStreakLevelOf(player) {
    if (!player || typeof player !== 'object') return 0;
    const n = Math.floor(Number(player.dynastyStreakLevel));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  // Per-player union: fields from both sides survive a partial payload,
  // and dynastyStreakLevel (max win streak, STREAK-PLAN) only ever grows:
  // a stale/partial payload can never lower the displayed LEVEL.
  function mergeAchievementPlayers(prevPlayers, nextPlayers) {
    const prev = (prevPlayers && typeof prevPlayers === 'object') ? prevPlayers : {};
    const next = (nextPlayers && typeof nextPlayers === 'object') ? nextPlayers : {};
    const out = {};
    Object.keys(prev).forEach(key => {
      const p = prev[key];
      out[key] = (p && typeof p === 'object') ? Object.assign({}, p) : p;
    });
    Object.keys(next).forEach(key => {
      const old = out[key];
      const inc = next[key];
      if (old && inc && typeof old === 'object' && typeof inc === 'object') {
        const merged = Object.assign({}, old, inc);
        const level = Math.max(dynastyStreakLevelOf(old), dynastyStreakLevelOf(inc));
        if (level > 0) merged.dynastyStreakLevel = level;
        out[key] = merged;
      } else if (inc != null) {
        out[key] = inc;
      }
    });
    return out;
  }
  function mergeAchievementDefinitions(prevDefs, nextDefs) {
    const prev = Array.isArray(prevDefs) ? prevDefs : [];
    const next = Array.isArray(nextDefs) ? nextDefs : [];
    if (!prev.length) return next.slice();
    if (!next.length) return prev.slice();
    const byId = new Map();
    prev.forEach(def => {
      if (!def || !def.id) return;
      byId.set(String(def.id).toLowerCase(), Object.assign({}, def, {
        players: mergeAchievementPlayers(null, def.players),
      }));
    });
    next.forEach(def => {
      if (!def || !def.id) return;
      const id = String(def.id).toLowerCase();
      const old = byId.get(id);
      const players = mergeAchievementPlayers(old ? old.players : null, def.players);
      byId.set(id, Object.assign({}, old || {}, def, { players }));
    });
    return Array.from(byId.values());
  }
  // [new-year-guard-pure:end]
  function mergeBuiltins(list) {
    const out = Array.isArray(list) ? list.slice() : [];
    const seen = new Set(out.map(d => String((d && d.id) || '').toLowerCase()));
    BUILTIN_MILESTONES.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    BUILTIN_NEW_ERA.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    const modeBuiltins = (window.WotanSiteNav && window.WotanSiteNav.MODE_ACHIEVEMENTS) || [];
    modeBuiltins.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    return out
      .filter(d => d && d.enabled !== false)
      .sort((a, b) => (Number(a.order || 99) - Number(b.order || 99)) || String(a.title || '').localeCompare(String(b.title || '')));
  }

  function cardHtml(def) {
    const bgSrc = (def.bgImageKey && mediaCache[def.bgImageKey]) || def.bgImage || '';
    const emSrc = (def.imageKey && mediaCache[def.imageKey]) || def.image || '';
    const frSrc = (def.frameImageKey && mediaCache[def.frameImageKey]) || def.frameImage || '';
    const hasBg = Boolean(def.bgImageKey || def.bgImage);
    const hasEm = Boolean(def.imageKey || def.image);
    const bgHtml = hasBg ? `<img class="bv-ach-bg-img"${bgSrc ? ` src="${esc(bgSrc)}"` : ' style="display:none"'}${def.bgImageKey ? ` data-ach-media-key="${esc(def.bgImageKey)}"` : ''} alt="">` : '';
    const frHtml = (def.frameImageKey || def.frameImage) ? `<img class="bv-ach-frame-img"${frSrc ? ` src="${esc(frSrc)}"` : ' style="display:none"'}${def.frameImageKey ? ` data-ach-media-key="${esc(def.frameImageKey)}"` : ''} alt="">` : '';
    const emHtml = hasEm ? `<img class="bv-ach-png"${emSrc ? ` src="${esc(emSrc)}"` : ' style="display:none"'}${def.imageKey ? ` data-ach-media-key="${esc(def.imageKey)}"` : ''} alt="${esc(def.title)}">` : `<span class="bv-ach-svg">${iconSvg(def.icon)}</span>`;
    const wmHtml = (hasBg || hasEm) ? '' : `<span class="bv-ach-watermark" aria-hidden="true">${iconSvg(def.icon)}</span>`;
    const vars = `--ach-bg:${esc(def.color || '#142a46')};--ach-accent:${esc(def.accent || '#60a5fa')};--ach-frame:${esc(def.frameColor || '#95aac0')};`;
    return `<article class="bv-ach-card is-${esc(def.style || 'steel-blue')}" style="${vars}">
      <span class="bv-ach-slot" aria-hidden="true"></span>
      <div class="bv-ach-inner">
        ${bgHtml}${wmHtml}
        <div class="bv-ach-title">${esc(def.title || 'ACHIEVEMENT')}</div>
        <div class="bv-ach-emblem">${emHtml}</div>
        <div class="bv-ach-name">RACER</div>
        ${def.badgeLabel ? `<div class="bv-ach-pill">${esc(def.badgeLabel)}</div>` : ''}
        ${(def.metricValue || def.metricLabel) ? `<div class="bv-ach-metric">${esc(def.metricValue || def.metricLabel)}</div>` : ''}
      </div>
      <div class="bv-ach-footer">${esc(def.footer || 'WOTAN RACE')}</div>
      ${frHtml}
    </article>`;
  }

  function render() {
    const listEl = document.getElementById('achcList');
    const totalEl = document.getElementById('achcTotalCount');
    const msEl = document.getElementById('achcMilestoneCount');
    const evEl = document.getElementById('achcEventCount');
    const msCount = defs.filter(d => MILESTONE_BY_ID[d.id]).length;
    if (totalEl) totalEl.textContent = String(defs.length);
    if (msEl) msEl.textContent = String(msCount);
    if (evEl) evEl.textContent = String(Math.max(0, defs.length - msCount));

    const shown = defs.filter(d => {
      const isMs = Boolean(MILESTONE_BY_ID[d.id]);
      if (activeFilter === 'milestone') return isMs;
      if (activeFilter === 'event') return !isMs;
      return true;
    });

    if (!listEl) return;
    if (!shown.length) {
      listEl.innerHTML = '<div class="achc-empty">No achievements in this category yet.</div>';
      return;
    }

    const renderRow = def => {
      const minWins = MILESTONE_BY_ID[def.id] || 0;
      const isMs = minWins > 0;
      let holders = [];
      let holderCount = 0;
      if (isMs) {
        const matched = ranking.filter(r => Number(r && r.wins || 0) >= minWins);
        holderCount = matched.length;
        holders = matched.slice(0, 8).map(r => `${r.winner} (${Number(r.wins).toLocaleString()})`);
      } else if (window.WotanSiteNav && window.WotanSiteNav.matchModeBadge && (String(def.id).startsWith('cards_') || String(def.id).startsWith('survivor_'))) {
        const allKeys = new Set([...Object.keys(battleStats), ...Object.keys(deadStats)]);
        const matched = [];
        allKeys.forEach(nk => {
          if (window.WotanSiteNav.matchModeBadge(def.id, battleStats[nk], deadStats[nk])) {
            const label = (battleStats[nk] && battleStats[nk].nickname) || (deadStats[nk] && deadStats[nk].nickname) || nk;
            matched.push(label);
          }
        });
        const entries = Object.values(def.players || {});
        const merged = Array.from(new Set([...matched, ...entries.map(p => String((p && p.nickname) || '')).filter(Boolean)]));
        holderCount = merged.length;
        holders = merged.slice(0, 8);
      } else {
        const entries = Object.values(def.players || {});
        holderCount = entries.length;
        holders = entries.slice(0, 8).map(p => String((p && p.nickname) || '')).filter(Boolean);
      }
      const desc = isMs
        ? `Automatically unlocked at <strong>${minWins} official Bayview Live wins</strong>. Stackable evolution: your profile displays your single highest evolved Carbon Win card instead of repeating prior stages.`
        : (def.id === 'goat_winners'
            ? 'Exclusive champion badge awarded to the winners of GOAT Cup Season 1.'
            : (def.id === 'goat_registered'
                ? 'Official competitor credential awarded to all verified GOAT Cup Season 1 registrants.'
                : esc(def.logicNote || def.subtitle || 'Official custom Wotan Race achievement.')));
      const accent = esc(def.accent || '#38bdf8');
      const holdersHtml = holders.length
        ? `<div class="achc-holders"><span>UNLOCKED BY (${holderCount}):</span>${holders.map(h => `<span class="achc-holder-pill">${esc(h)}</span>`).join('')}${holderCount > holders.length ? `<span class="achc-holder-pill">+${holderCount - holders.length} more</span>` : ''}</div>`
        : `<div class="achc-holders"><span>${isMs ? (ranking.length ? '0 RACERS HAVE REACHED THIS YET — BE THE FIRST!' : 'Loading live leaderboard count…') : '0 holders assigned yet.'}</span></div>`;

      return `<article id="${esc(def.id)}" class="achc-card-row">
        <div class="achc-stage"><div class="achc-scale">${cardHtml(def)}</div></div>
        <div class="achc-meta">
          <div class="achc-badges">
            <span class="achc-tag ${isMs ? 'is-milestone' : 'is-event'}">${isMs ? 'WIN MILESTONE' : 'EVENT HONOR'}</span>
            <span class="achc-tag">${esc(def.badgeLabel || def.id.toUpperCase())}</span>
          </div>
          <h2>${esc(def.title)}</h2>
          <p>${desc}</p>
          <div class="achc-chip-grid">
            <div class="achc-chip" style="--chip-accent:${accent}"><span>UNLOCK RULE</span><strong>${isMs ? `${minWins}+ Bayview Wins` : 'Official Event Roster'}</strong></div>
            <div class="achc-chip" style="--chip-accent:${accent}"><span>CURRENT HOLDERS</span><strong>${holderCount.toLocaleString()} ${holderCount === 1 ? 'Driver' : 'Drivers'}</strong></div>
            <div class="achc-chip" style="--chip-accent:${accent}"><span>STACKABLE</span><strong>${isMs ? 'YES // Auto-Sync' : 'Permanent Honor'}</strong></div>
          </div>
          ${holdersHtml}
        </div>
      </article>`;
    };

    const milestones = shown.filter(d => Boolean(MILESTONE_BY_ID[d.id]));
    const events = shown.filter(d => !MILESTONE_BY_ID[d.id]);
    const blocks = [];
    if (milestones.length) {
      blocks.push(`<div class="achc-group-head"><h2>WIN MILESTONES</h2><span>AUTOMATIC CAREER PROGRESSION (${milestones.length})</span></div>`);
      blocks.push(milestones.map(renderRow).join(''));
    }
    if (events.length) {
      blocks.push(`<div class="achc-group-head is-event"><h2>EVENT HONORS &amp; TOURNAMENTS</h2><span>OFFICIAL ROSTER BADGES (${events.length})</span></div>`);
      blocks.push(events.map(renderRow).join(''));
    }
    listEl.innerHTML = blocks.join('');
  }

  async function hydrateMedia() {
    const api = apiUrl();
    if (!api) return;
    const keys = [];
    defs.forEach(d => {
      if (d.imageKey && !mediaCache[d.imageKey]) keys.push(d.imageKey);
      if (d.bgImageKey && !mediaCache[d.bgImageKey]) keys.push(d.bgImageKey);
      if (d.frameImageKey && !mediaCache[d.frameImageKey]) keys.push(d.frameImageKey);
    });
    const unique = Array.from(new Set(keys));
    for (let i = 0; i < unique.length; i += 12) {
      try {
        const res = await fetch(api + '?action=magazineMedia&keys=' + encodeURIComponent(unique.slice(i, i + 12).join(',')));
        const json = await res.json();
        if (json && json.media) {
          Object.assign(mediaCache, json.media);
          render();
        }
      } catch (_) {}
    }
  }

  async function init() {
    try {
      const cached = JSON.parse(localStorage.getItem(ACH_CACHE_KEY) || '{}');
      if (cached && Array.isArray(cached.definitions)) {
        defs = mergeBuiltins(window.WotanNickAlias ? window.WotanNickAlias.mergeAchievements(cached.definitions) : cached.definitions);
        render();
      }
    } catch (_) {}

    document.querySelectorAll('[data-achc-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.achcFilter || 'all';
        document.querySelectorAll('[data-achc-filter]').forEach(b => b.classList.toggle('is-active', b === btn));
        render();
      });
    });

    // Load overall.json + static achievements.json + live Apps Script in parallel
    const overallTask = fetch(TRACKER_OVERALL + '?_=' + Math.floor(Date.now() / 60000))
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d && Array.isArray(d.ranking)) { ranking = window.WotanNickAlias ? window.WotanNickAlias.mergeRanking(d.ranking) : d.ranking; render(); } })
      .catch(() => {});

    const staticTask = fetch('../data/achievements.json?_=' + Math.floor(Date.now() / 60000))
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && Array.isArray(d.definitions) && !defs.length) {
          defs = mergeBuiltins(window.WotanNickAlias ? window.WotanNickAlias.mergeAchievements(d.definitions) : d.definitions);
          render();
        }
      }).catch(() => {});

    const api = apiUrl();
    const liveTask = api
      ? fetch(api + '?action=achievements')
          .then(r => (r.ok ? r.json() : null))
          .then(d => {
            if (d && d.ok && d.seeded && Array.isArray(d.definitions)) {
              const incomingDefs = window.WotanNickAlias ? window.WotanNickAlias.mergeAchievements(d.definitions) : d.definitions;
              defs = mergeBuiltins(mergeAchievementDefinitions(defs, incomingDefs));
              render();
              hydrateMedia();
            }
          }).catch(() => {})
      : Promise.resolve();

    const modeTask = api
      ? Promise.allSettled([
          fetch(api + '?action=battleCardsData').then(r => r.ok ? r.json() : null),
          fetch(api + '?action=deadInviteData').then(r => r.ok ? r.json() : null),
        ]).then(([bcR, diR]) => {
          if (bcR.status === 'fulfilled' && bcR.value && bcR.value.stats) battleStats = bcR.value.stats;
          if (diR.status === 'fulfilled' && diR.value && diR.value.stats) deadStats = diR.value.stats;
          render();
        }).catch(() => {})
      : Promise.resolve();

    await Promise.all([staticTask, overallTask]);
    hydrateMedia();
    await Promise.all([liveTask, modeTask]);
  }

  init();
})();
