/* WOTAN RACE // DOOMSDAY CLOCK — Live countdown to 777 wins (10,000-race cycle) */
(function () {
  'use strict';

  const ENG = window.WotanDoomEngine || null;
  const TRIGGER_WINS = ENG ? ENG.TRIGGER_WINS : 777;
  const CYCLE_RACES = ENG ? ENG.CYCLE_RACES : 10000;
  const OVERALL_URL = ENG ? ENG.OVERALL_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const CURRENT_URL = ENG ? ENG.CURRENT_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/current.json';
  const ARCHIVE_URL = ENG ? ENG.ARCHIVE_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/archive.json';
  const DOOM_URL = '../data/doom.json';
  const REFRESH_MS = 60000;

  let latestData = null;
  let latestCurrent = null;
  let latestArchive = null;
  let latestDoom = null;
  let lastArchiveTotal = -1;
  let mountEl = null;
  // Live-quick optimistic overlay: +1 win shown before overall.json
  // catches up; cleared by render() once totalRaces reaches the race.
  let lqOptimistic = null;
  let lqOptimisticRaceNumber = 0;
  let lqLastRefreshAt = 0;

  // [live-quick-pure:start]
  // Guard for the optimistic +1 win from a live-quick winner event. Pure
  // (no DOM) so it can be unit-tested by extracting this block in node.
  // Rules: overall loaded, raceNumber beyond the board total, winner in the
  // current top 5 by season wins, never banned, once per raceNumber.
  function canApplyLiveQuickOptimistic(detail, data, appliedRaceNumber, isBannedFn) {
    if (!detail || !data || !Array.isArray(data.ranking)) return { ok: false, reason: 'no-data' };
    const winner = typeof detail.winner === 'string' ? detail.winner.trim() : '';
    const raceNumber = Number(detail.raceNumber || 0);
    const totalRaces = Number(data.totalRaces || 0);
    if (!winner) return { ok: false, reason: 'no-winner' };
    if (!(raceNumber > 0) || !(totalRaces > 0) || raceNumber <= totalRaces) return { ok: false, reason: 'not-new' };
    if (raceNumber === Number(appliedRaceNumber || 0)) return { ok: false, reason: 'already-applied' };
    if (typeof isBannedFn === 'function' && isBannedFn(winner)) return { ok: false, reason: 'banned' };
    const curse = data.doomCurse;
    if (curse && typeof curse === 'object' &&
        ((curse.harvest && (curse.harvest.collector || curse.harvest.target)) ||
         curse.eventOpen === false)) return { ok: false, reason: 'doom-frozen' };
    const cycNum = Math.max(1, Number(data.doomCycleNumber || (totalRaces > 0 ? Math.floor((totalRaces - 1) / 10000) + 1 : 1)));
    const seasonWinsOf = row => {
      if (!row) return 0;
      if (row.doomSeasonWins != null && Number.isFinite(Number(row.doomSeasonWins))) return Math.max(0, Number(row.doomSeasonWins));
      return cycNum === 1 ? Math.max(0, Number(row.wins || 0)) : 0;
    };
    const top5 = data.ranking.slice()
      .sort((a, b) => seasonWinsOf(b) - seasonWinsOf(a) || Number(b.wins || 0) - Number(a.wins || 0))
      .slice(0, 5);
    const winnerLower = winner.toLowerCase();
    const inTop5 = top5.some(r => String((r && (r.winner || r.nickname)) || '').trim().toLowerCase() === winnerLower);
    if (!inTop5) return { ok: false, reason: 'not-top5' };
    return { ok: true, reason: 'ok', raceNumber: raceNumber, winnerLower: winnerLower };
  }
  // [live-quick-pure:end]

  // [doom-curse-pure:start]
  // DOOM curse state (owner rule 2026-12-29): reaching 777 wins in the
  // 10,000-race cycle means THE APOCALYPSE HAS HAPPENED and the player is
  // CURSED until the sacrifice (1 Top 100 soul). Every new win while cursed
  // costs 7 wins, so the cursed player can fall below 777 - the clock must
  // NOT un-awaken. Primary source (tracker contract, frente C):
  //   overall.json "doomCurse": {version, cycle, triggerWins, decayPerWin,
  //     eventOpen, awakened: [{nickname, awakenedAtRace, doomSeasonWins,
  //     cursed, sacrificed, eventClosed}], harvest: null | {cycle,
  //     collector, target, totalRacesAtCollect, collectedAt}}
  //   cursed:true + eventOpen:true = cursed (persists below 777);
  //   harvest set / eventOpen:false = event closed, collector is INFERNAL.
  // Fallbacks, only when doomCurse is absent (recorder not restarted yet):
  //   data/doom.json "players"/"harvests", overall.json "doomHarvest",
  //   ranking rows at/above the trigger. Banned/excommunicated names never
  //   appear; other cycles are ignored. Pure (no DOM) for unit tests.
  function resolveDoomCurse(input) {
    const overall = (input && input.overall) || null;
    const doom = (input && input.doom) || null;
    const cycleNum = Math.max(1, Number((input && input.cycleNum) || 1));
    const trigger = Math.max(1, Number((input && input.triggerWins) || 777));
    const ranking = (input && Array.isArray(input.ranking)) ? input.ranking : [];
    const isBanned = (input && typeof input.isBanned === 'function') ? input.isBanned : function () { return false; };
    const sameCycle = c => c == null || Number(c) === cycleNum;
    const clean = n => String(n || '').trim();
    const finish = (cursed, harvest) => {
      const awakened = cursed.length > 0 || Boolean(harvest);
      const activeCursed = harvest ? [] : cursed;
      let headline = '';
      let subline = '';
      if (awakened) {
        headline = 'THE APOCALYPSE HAS HAPPENED';
        if (activeCursed.length) {
          subline = activeCursed.map(n => n + ' IS CURSED').join(' · ')
            + ' - EVERY NEW WIN COSTS 7 WINS UNTIL THE SACRIFICE';
        } else if (harvest && harvest.collector) {
          subline = harvest.collector + ' COLLECTED '
            + (harvest.target ? harvest.target + "'S SOUL" : 'A SOUL')
            + ' AND IS NOW INFERNAL';
        } else {
          subline = 'THE SOUL WAS COLLECTED - DOOM IS SEALED THIS CYCLE';
        }
      }
      return { awakened: awakened, cursed: activeCursed, harvest: harvest, headline: headline, subline: subline };
    };
    const dedupe = names => {
      const seen = {};
      const out = [];
      names.forEach(n => {
        const name = clean(n);
        if (!name || isBanned(name)) return;
        const k = name.toLowerCase();
        if (seen[k]) return;
        seen[k] = true;
        out.push(name);
      });
      return out;
    };

    // Primary: tracker doomCurse object for this cycle.
    const dc = (overall && overall.doomCurse && typeof overall.doomCurse === 'object'
      && sameCycle(overall.doomCurse.cycle)) ? overall.doomCurse : null;
    if (dc) {
      const awakenedEntries = (Array.isArray(dc.awakened) ? dc.awakened : [])
        .filter(e => e && typeof e === 'object' && clean(e.nickname) && !isBanned(clean(e.nickname)));
      if (!awakenedEntries.length) return finish([], null);
      let harvest = null;
      if (dc.harvest && typeof dc.harvest === 'object' && sameCycle(dc.harvest.cycle)) {
        const col = clean(dc.harvest.collector);
        harvest = { collector: (col && !isBanned(col)) ? col : '', target: clean(dc.harvest.target) };
      }
      const closed = Boolean(harvest) || dc.eventOpen === false
        || awakenedEntries.some(e => e.eventClosed === true);
      if (closed) {
        if (!harvest) {
          const sac = awakenedEntries.find(e => e.sacrificed === true);
          harvest = { collector: sac ? clean(sac.nickname) : '', target: '' };
        }
        return finish([], harvest);
      }
      const cursedNames = dedupe(awakenedEntries
        .filter(e => e.cursed === true)
        .map(e => e.nickname));
      return finish(cursedNames.length ? cursedNames
        : dedupe(awakenedEntries.map(e => e.nickname)), null);
    }

    // Fallbacks (doomCurse absent): doom.json, doomHarvest, ranking >= 777.
    let harvest = null;
    const noteHarvest = (collector, target) => {
      const col = clean(collector);
      if (!harvest && col && !isBanned(col)) harvest = { collector: col, target: clean(target) };
      else if (!harvest && col) harvest = { collector: '', target: clean(target) };
    };
    if (overall && overall.doomHarvest && typeof overall.doomHarvest === 'object' && sameCycle(overall.doomHarvest.cycle)) {
      noteHarvest(overall.doomHarvest.collectorDisplay || overall.doomHarvest.collector || overall.doomHarvest.nickname, overall.doomHarvest.targetDisplay || overall.doomHarvest.target);
    }
    if (doom && Array.isArray(doom.harvests)) {
      doom.harvests.forEach(h => {
        if (h && typeof h === 'object' && sameCycle(h.cycle)) {
          noteHarvest(h.collectorDisplay || h.collector, h.targetDisplay || h.target);
        }
      });
    }
    const cursed = [];
    if (doom && doom.players && typeof doom.players === 'object') {
      Object.keys(doom.players).forEach(k => {
        const info = (doom.players[k] && typeof doom.players[k] === 'object') ? doom.players[k] : {};
        if (!sameCycle(info.cycle)) return;
        if (info.harvested) { noteHarvest(info.display || k, info.target); return; }
        cursed.push(info.display || k);
      });
    }
    ranking.forEach(r => {
      if (r && Number(r.wins) >= trigger) cursed.push(r.name);
    });
    return finish(dedupe(cursed), harvest);
  }
  // [doom-curse-pure:end]

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function isBannedName(name) {
    const raw = String(name || '').trim();
    if (!raw) return false;
    if (raw.toLowerCase() === 'censored' || /\[banned\]/i.test(raw) || raw.includes('\u2588\u2588\u2588\u2588')) return true;
    const popup = window.WotanBayviewProfilePopup;
    return Boolean(popup && typeof popup.isBanned === 'function' && popup.isBanned(raw));
  }

  // [apoc-pure:start]
  // Owner order 2026-12-30: no flags on the lower rank cards (rank, name
  // and trophies only) and the collected victim's name is a hyperlink to
  // their profile wherever it appears in this block. Generic via the
  // harvest target, no hardcoded nickname.
  function profileHref(nick) {
    return '../bv/profiles/?player=' + encodeURIComponent(String(nick || '').trim());
  }
  function linkifyPlayerNames(text, names) {
    const raw = String(text || '');
    const wanted = (Array.isArray(names) ? names : [])
      .map(n => String(n || '').trim()).filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (!raw || !wanted.length) return esc(raw);
    let out = '';
    let rest = raw;
    while (rest) {
      let hit = null;
      let hitAt = -1;
      wanted.forEach(name => {
        const at = rest.toLowerCase().indexOf(name.toLowerCase());
        if (at >= 0 && (hitAt < 0 || at < hitAt)) { hit = name; hitAt = at; }
      });
      if (!hit) { out += esc(rest); break; }
      out += esc(rest.slice(0, hitAt));
      const shown = rest.slice(hitAt, hitAt + hit.length);
      out += `<a href="${esc(profileHref(shown))}" data-player-profile="${esc(shown)}" title="Open ${esc(shown)} profile">${esc(shown)}</a>`;
      rest = rest.slice(hitAt + hit.length);
    }
    return out;
  }
  // [apoc-pure:end]

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function buildClockSvg(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const r = 43;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - clamped / 100);
    const minAngle = (clamped / 100) * 360;
    const hrAngle = minAngle * 0.25;

    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 - 90) * (Math.PI / 180);
      const r1 = i === 0 ? 33 : 37;
      const r2 = 43;
      const x1 = 56 + Math.cos(a) * r1;
      const y1 = 56 + Math.sin(a) * r1;
      const x2 = 56 + Math.cos(a) * r2;
      const y2 = 56 + Math.sin(a) * r2;
      const col = i === 0 ? '#39ff14' : (i === 11 || i === 1 ? 'rgba(92,255,88,.72)' : 'rgba(57,255,20,.28)');
      const sw = i === 0 ? '2.6' : '1.3';
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
    return `<svg class="bv-dc-svg" viewBox="0 0 112 112" aria-hidden="true">
      <defs>
        <radialGradient id="bvDcAbyssGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#000000"/>
          <stop offset="68%" stop-color="#020803"/>
          <stop offset="100%" stop-color="#081d0a"/>
        </radialGradient>
      </defs>
      <circle cx="56" cy="56" r="52" fill="url(#bvDcAbyssGrad)" stroke="rgba(57,255,20,.34)" stroke-width="1" stroke-dasharray="3 4"/>
      <circle cx="56" cy="56" r="49" fill="none" stroke="rgba(46,230,64,.42)" stroke-width="1.3"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(22,120,34,.22)" stroke-width="4.5"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="#39ff14" stroke-width="4.5"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
        stroke-linecap="round" transform="rotate(-90 56 56)"/>
      ${ticks}
      <text x="56" y="25" text-anchor="middle" fill="#8dff7b" font-family="Orbitron,sans-serif" font-size="8.2" font-weight="900" letter-spacing="0.08em">777</text>
      <circle cx="56" cy="56" r="15" fill="#000" stroke="rgba(57,255,20,.38)" stroke-width="1"/>
      <g transform="rotate(${hrAngle.toFixed(1)} 56 56)">
        <polygon points="54.2,56 56,31 57.8,56" fill="rgba(165,255,155,.55)"/>
      </g>
      <g transform="rotate(${minAngle.toFixed(1)} 56 56)">
        <polygon points="54.6,61 56,16 57.4,61" fill="#39ff14"/>
      </g>
      <circle cx="56" cy="56" r="3.8" fill="#000" stroke="#39ff14" stroke-width="1.8"/>
    </svg>`;
  }

  function ensureMounted() {
    if (mountEl && mountEl.isConnected) return mountEl;
    const dashMount = document.getElementById('bvLiveDashboardMount');
    const heroHeader = document.querySelector('#app .page-shell > header.hero-card, header.bv-live-hero');
    const racingStrip = document.querySelector('#app .page-shell > .racing-strip');
    let el = document.getElementById('bvDoomsdayClock');
    if (!el) {
      el = document.createElement('section');
      el.id = 'bvDoomsdayClock';
      el.className = 'bv-doom-clock-wrap is-apocalypse';
      el.setAttribute('aria-label', 'Doomsday Clock — 777 Curse Countdown');
    }
    if (dashMount && dashMount.parentNode) {
      dashMount.parentNode.insertBefore(el, dashMount);
    } else if (racingStrip && racingStrip.parentNode) {
      racingStrip.insertAdjacentElement('afterend', el);
    } else if (heroHeader && heroHeader.parentNode) {
      heroHeader.insertAdjacentElement('afterend', el);
    } else {
      return null;
    }
    mountEl = el;
    return mountEl;
  }

/* DOOM-BAR-FROZEN (owner order 2026-12-30): once a soul harvest closes
     the DOOM event for the current cycle, every player's DOOM bar stays
     frozen at the DOOM value it had when the event closed - it never
     advances again until the cycle reset. The tracker doomSeasonWins
     keeps counting post-harvest wins (collector 777 at the collect race,
     then 781), so the frozen value is derived from real data, never
     hardcoded: live doomSeasonWins minus that player's wins in races
     after doomCurse.harvest.totalRacesAtCollect, counted from the race
     history already loaded (archive / board races / driver records).
     The victim was zeroed by the harvest itself, so her bar stays 0 the
     same way; post-harvest wins subtract back out. Exact derivations
     (history reaches back to the collect race, or the player has not
     won since before it) are persisted per player+cycle+collectRace so
     the value stays frozen even after the recent-races window slides
     past the collect race. Total WINS and WIN % are untouched: only
     the DOOM value freezes, and only while the event is closed inside
     its cycle - at the cycle reset the new season counts live again. */
  // [doom-frozen-pure:start]
  function doomFrozenEvent(data, harvests) {
    const d = data || {};
    const totalRaces = Math.max(0, Number(d.totalRaces || 0));
    const cycleSize = Math.max(100, Number(d.doomCycleSize || 10000));
    const cycleNum = Math.max(1, Number(d.doomCycleNumber ||
      (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const cycleEnd = Math.max(cycleSize, Number(d.doomCycleEndRace || 0) || cycleNum * cycleSize);
    const candidates = [];
    const curse = d.doomCurse;
    if (curse && typeof curse === 'object') {
      const h = curse.harvest;
      if (h && typeof h === 'object' && (h.collector || h.collectorKey || h.target)) {
        candidates.push({ cycle: Number(h.cycle || curse.cycle) || 0,
          collectRace: Math.max(0, Number(h.totalRacesAtCollect || h.collectRace || 0)),
          collector: String(h.collector || h.collectorKey || '').trim(),
          target: String(h.target || '').trim() });
      } else if (curse.eventOpen === false && Array.isArray(curse.awakened)) {
        const sac = curse.awakened.find(a => a && a.sacrificed && a.nickname);
        if (sac) candidates.push({ cycle: Number(curse.cycle) || 0, collectRace: 0,
          collector: String(sac.nickname).trim(), target: '' });
      }
    }
    (Array.isArray(harvests) ? harvests : []).forEach(h => {
      if (!h || typeof h !== 'object') return;
      const collector = String(h.collectorDisplay || h.collector || h.collectorKey || '').trim();
      const target = String(h.targetDisplay || h.target || h.targetKey || '').trim();
      if (!collector && !target) return;
      candidates.push({ cycle: Number(h.cycle) || 0,
        collectRace: Math.max(0, Number(h.totalRacesAtCollect || h.collectRace || 0)),
        collector, target });
    });
    const current = candidates
      .filter(c => !c.cycle || c.cycle === cycleNum)
      .sort((a, b) => (b.collectRace > 0) - (a.collectRace > 0))[0] || null;
    if (!current) return null;
    if (totalRaces > 0 && totalRaces >= cycleEnd) return null;
    return { closed: true, cycle: cycleNum, cycleSize, cycleEnd, totalRaces,
             collectRace: current.collectRace, collector: current.collector,
             target: current.target };
  }
  function doomFrozenWins(name, liveWins, event, races, lastRaceNumber, stored) {
    if (!event || !event.closed) return null;
    const live = Math.max(0, Math.floor(Number(liveWins) || 0));
    const key = String(name || '').trim().toLowerCase();
    const storedOk = Boolean(stored && Number(stored.cycle) === event.cycle &&
      event.collectRace > 0 && Number(stored.collectRace) === event.collectRace &&
      Number.isFinite(Number(stored.value)));
    if (!(event.collectRace > 0)) {
      return storedOk
        ? { value: Math.min(live, Math.max(0, Math.floor(Number(stored.value)))),
            exact: false, stored: true, pending: false, postWins: null }
        : { value: live, exact: false, stored: false, pending: true, postWins: null };
    }
    const seen = new Set();
    let postWins = 0;
    let minNum = Infinity;
    (Array.isArray(races) ? races : []).forEach(r => {
      const num = Math.floor(Number(r && r.num) || 0);
      if (!(num > 0) || seen.has(num)) return;
      seen.add(num);
      if (num < minNum) minNum = num;
      if (num > event.collectRace &&
          String((r && r.winner) || '').trim().toLowerCase() === key) postWins += 1;
    });
    const last = Math.floor(Number(lastRaceNumber) || 0);
    const exact = minNum <= event.collectRace || (last > 0 && last <= event.collectRace);
    if (!exact && storedOk) {
      return { value: Math.min(live, Math.max(0, Math.floor(Number(stored.value)))),
               exact: false, stored: true, pending: false, postWins };
    }
    return { value: Math.max(0, Math.min(live, live - postWins)),
             exact, stored: false, pending: false, postWins };
  }
  // [doom-frozen-pure:end]
  const DOOM_FROZEN_STORE_KEY = 'bv-doom-frozen-v1';
  function doomFrozenStoreRead() {
    try {
      const raw = JSON.parse(localStorage.getItem(DOOM_FROZEN_STORE_KEY) || 'null');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (_) { return {}; }
  }
  function applyDoomFrozen(name, liveWins, event, races, lastRaceNumber) {
    if (!event) return null;
    const key = String(name || '').trim().toLowerCase();
    const store = doomFrozenStoreRead();
    const result = doomFrozenWins(name, liveWins, event, races, lastRaceNumber, store[key]);
    if (result && result.exact && event.collectRace > 0) {
      const prev = store[key];
      if (!prev || Number(prev.cycle) !== event.cycle ||
          Number(prev.collectRace) !== event.collectRace ||
          Number(prev.value) !== result.value) {
        store[key] = { cycle: event.cycle, collectRace: event.collectRace, value: result.value };
        try { localStorage.setItem(DOOM_FROZEN_STORE_KEY, JSON.stringify(store)); } catch (_) {}
      }
    }
    return result;
  }

  function doomFrozenRawPool(archive, current) {
    const races = [];
    [archive, current].forEach(src => {
      if (!src || typeof src !== 'object') return;
      const names = Array.isArray(src.d) ? src.d : [];
      const pushRec = rec => {
        if (!Array.isArray(rec)) return;
        const wIdx = rec[3] != null ? Number(rec[3]) : -1;
        races.push({ num: Number(rec[0]) || 0,
                     winner: wIdx >= 0 && wIdx < names.length ? names[wIdx] : '' });
      };
      (Array.isArray(src.r) ? src.r : []).forEach(pushRec);
      if (src.lr) pushRec(src.lr);
    });
    return races;
  }

  function render() {
    const el = ensureMounted();
    if (!el) return;

    const totalRaces = Math.max(0, Number((latestData && latestData.totalRaces) || 0));
    const cycNum = Math.max(1, Number((latestData && latestData.doomCycleNumber) || (totalRaces > 0 ? Math.floor((totalRaces - 1) / CYCLE_RACES) + 1 : 1)));
    const frozenEvent = doomFrozenEvent(latestData,
      latestDoom && Array.isArray(latestDoom.harvests) ? latestDoom.harvests : []);
    const frozenPool = frozenEvent ? doomFrozenRawPool(latestArchive, latestCurrent) : [];
    const seasonWinsOf = (row) => {
      if (!row) return 0;
      let live;
      if (row.doomSeasonWins != null && Number.isFinite(Number(row.doomSeasonWins))) live = Math.max(0, Number(row.doomSeasonWins));
      else live = cycNum === 1 ? Math.max(0, Number(row.wins || 0)) : 0;
      if (!frozenEvent) return live;
      const applied = applyDoomFrozen(row.winner || row.nickname || '', live,
        frozenEvent, frozenPool, Number(row.lastRaceNumber || 0));
      return applied ? applied.value : live;
    };
    if (lqOptimistic && (frozenEvent || totalRaces >= lqOptimistic.raceNumber)) lqOptimistic = null;
    const ranking = (latestData && Array.isArray(latestData.ranking))
      ? latestData.ranking
          .map(r => (lqOptimistic && String((r && (r.winner || r.nickname)) || '').trim().toLowerCase() === lqOptimistic.winnerLower)
            ? Object.assign({}, r, { doomSeasonWins: seasonWinsOf(r) + 1, wins: Number(r.wins || 0) + 1 })
            : r)
          .sort((a, b) => seasonWinsOf(b) - seasonWinsOf(a) || Number(b.wins || 0) - Number(a.wins || 0))
      : [];
    const top5 = ranking.slice(0, 5);
    const leader = top5[0] || null;
    const leaderWins = seasonWinsOf(leader);
    const remaining = Math.max(0, TRIGGER_WINS - leaderWins);
    const pct = Math.min(100, (leaderWins / TRIGGER_WINS) * 100);
    const curse = resolveDoomCurse({
      overall: latestData,
      doom: latestDoom,
      cycleNum: cycNum,
      triggerWins: TRIGGER_WINS,
      ranking: ranking.map(r => ({ name: String(r.winner || r.nickname || ''), wins: seasonWinsOf(r) })),
      isBanned: isBannedName,
    });
    const awakened = curse.awakened;
    el.classList.toggle('is-awakened', awakened);
    // DOOM-CLEAN (owner order 2026-12-30 20:37): the harvest closed the
    // event, so the Bayview Live banner goes clean -- headline + the
    // collector/target line only ("deixa so o nome do kire e o alvo").
    // No 777 CURSE bar, no APOCALYPSE PROBABILITY/ETA, no top-5 rank
    // chips, no kicker/cycle pill. Nothing is deleted: with no harvest
    // (event open again, next cycle) every block renders as before.
    // The DOOM page (doom/doom.js) is untouched and keeps its bar.
    const eventClosed = Boolean(curse.harvest);
    el.classList.toggle('is-event-closed', eventClosed);
    const clockPct = awakened ? 100 : pct;

    const headlineTxt = awakened
      ? curse.headline
      : `${fmtNum(remaining)} WINS TO DOOM`;
    const sublineNames = (curse.cursed || []).concat(
      curse.harvest ? [curse.harvest.collector, curse.harvest.target] : []);
    const cursedLineHtml = awakened && curse.subline
      ? `<div class="bv-dc-cursed-line" style="color:#ff6b5e;font:900 12px Orbitron,sans-serif;letter-spacing:0.08em;line-height:1.35;text-align:center;text-shadow:0 0 10px rgba(255,60,40,.45)">${linkifyPlayerNames(curse.subline, sublineNames)}</div>`
      : '';

    const trophySvg = `<svg class="bv-dc-trophy-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v2h3v3c0 2.2-1.8 4-4 4h-.3A5 5 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 13H8c-2.2 0-4-1.8-4-4V6h3V4Zm-1 4v1c0 1.1.9 2 2 2h.1A6 6 0 0 1 7 8H6Zm12 0h-1a6 6 0 0 1-1.1 3H16c1.1 0 2-.9 2-2V8Z"/></svg>`;

    const victimNick = curse.harvest ? String(curse.harvest.target || '').trim() : '';
    const rankCardsHtml = eventClosed ? '' : top5.map((r, idx) => {
      const nick = String(r.winner || r.nickname || '');
      const w = seasonWinsOf(r);
      const inner = `
        <span class="bv-dc-pos">#${idx + 1}</span>
        <strong class="bv-dc-nick">${esc(nick)}</strong>
        <span class="bv-dc-trophies">${trophySvg}<em>${fmtNum(w)}</em></span>
      `;
      if (victimNick && nick.trim().toLowerCase() === victimNick.toLowerCase()) {
        return `<a class="bv-dc-rank-card is-profile-link${idx === 0 ? ' is-p1' : ''}" href="${esc(profileHref(nick))}" data-player-profile="${esc(nick)}" title="Open ${esc(nick)} profile">${inner}</a>`;
      }
      return `<button type="button" class="bv-dc-rank-card${idx === 0 ? ' is-p1' : ''}" data-dc-nick="${esc(nick)}" title="Open ${esc(nick)} profile">${inner}</button>`;
    }).join('');

    let probTxt = awakened ? '100.0%' : '...';
    let etaTxt = awakened ? 'ACTIVE NOW' : 'SYNCING...';

    if (!eventClosed && ENG && latestData && latestArchive) {
      const stats = ENG.computeTelemetry(latestData, latestCurrent, latestArchive);
      const sim = ENG.runSimulation(stats, { cycleLen: CYCLE_RACES, targetWins: TRIGGER_WINS, model: 'BAYES', scope: 'ALL' });
      ENG.writeSimCache(sim, latestData.totalRaces);
      probTxt = `${sim.overallProb.toFixed(1)}%`;
      if (sim.alreadyHit) {
        etaTxt = 'ACTIVE NOW';
      } else if (sim.etaMs !== null && sim.p50Turn !== null) {
        etaTxt = ENG.fmtDateShort(sim.etaMs);
      } else if (sim.linearTurnsNeeded !== null && sim.linearTurnsNeeded < 1e6) {
        etaTxt = `~${ENG.fmtDateShort(sim.refTs + (sim.linearTurnsNeeded / sim.pace) * 3600000)}`;
      } else {
        etaTxt = 'BEYOND 10K RESET';
      }
    } else if (!eventClosed && ENG && latestData && !awakened) {
      const cached = ENG.readSimCache(latestData.totalRaces, CYCLE_RACES, TRIGGER_WINS, 'BAYES', 'ALL');
      if (cached) {
        probTxt = `${Number(cached.overallProb).toFixed(1)}%`;
        if (cached.alreadyHit) {
          etaTxt = 'ACTIVE NOW';
        } else if (cached.etaMs !== null && cached.p50Turn !== null) {
          etaTxt = ENG.fmtDateShort(cached.etaMs);
        } else if (cached.linearTurnsNeeded !== null && cached.linearTurnsNeeded < 1e6) {
          etaTxt = `~${ENG.fmtDateShort(cached.refTs + (cached.linearTurnsNeeded / cached.pace) * 3600000)}`;
        } else {
          etaTxt = 'BEYOND 10K RESET';
        }
      }
    }

    if (!eventClosed && awakened) { probTxt = '100.0%'; etaTxt = 'ACTIVE NOW'; }

    const sideHtml = eventClosed ? '' : `
      <a class="bv-dc-under" href="../doom/#dmApocalypseCalcMount" title="Open DOOM // 777 Apocalypse Calculator">
        <span class="bv-dc-under-kicker">APOCALYPSE PROBABILITY</span>
        <span class="bv-dc-under-row">
          <strong class="bv-dc-under-prob">${esc(probTxt)}</strong>
          <span class="bv-dc-under-sep">-</span>
          <span class="bv-dc-under-eta"><span class="bv-dc-under-label">ESTIMATED TIME</span><strong>${esc(etaTxt)}</strong></span>
        </span>
      </a>`;

    const headRowHtml = eventClosed ? '' : `
        <div class="bv-dc-head-row">
          <span class="bv-dc-kicker">DOOMSDAY CLOCK</span>
          ${latestData && latestData.totalRaces ? `<span class="bv-dc-cycle-pill">CYCLE ${fmtNum(latestData.totalRaces % CYCLE_RACES || CYCLE_RACES)} / ${fmtNum(CYCLE_RACES)}</span>` : ''}
        </div>`;
    const barsHtml = eventClosed ? '' : `
        <div class="bv-dc-bars">
          <div class="bv-dc-bar-box">
            <div class="bv-dc-bar-meta"><span>777 CURSE</span><strong>${fmtNum(leaderWins)} / ${TRIGGER_WINS} (${pct.toFixed(1)}%)</strong></div>
            <div class="bv-dc-track"><div class="bv-dc-fill" style="width:${clockPct.toFixed(2)}%"></div></div>
          </div>
        </div>`;

    el.innerHTML = `
      <div class="bv-dc-banner-void" aria-hidden="true">
        <img class="bv-dc-void-portal" src="../assets/licenses/doom_portal_bg.webp?v=20261223doom3" alt="">
        <img class="bv-dc-void-portal is-left" src="../assets/licenses/doom_portal_bg.webp?v=20261223doom3" alt="">
        <div class="bv-dc-void-veil"></div>
        <i class="bv-dc-void-smoke s1"></i>
        <i class="bv-dc-void-smoke s2"></i>
        <span class="bv-dc-void-orbit"><i class="o1"></i><i class="o2"></i><i class="o3"></i><i class="o4"></i></span>
        <span class="bv-dc-ash"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      </div>
      <span class="bv-dc-banner-claws" aria-hidden="true">
        <img class="bv-dc-edge-claw bc-left" src="../assets/licenses/doom_banner_claws_side.webp?v=20261224dc5" alt="">
        <img class="bv-dc-edge-claw bc-right" src="../assets/licenses/doom_banner_claws_side.webp?v=20261224dc5" alt="">
        <img class="bv-dc-edge-claw bc-top-l" src="../assets/licenses/doom_banner_claws_top.webp?v=20261224dc5" alt="">
        <img class="bv-dc-edge-claw bc-top-r" src="../assets/licenses/doom_banner_claws_top.webp?v=20261224dc5" alt="">
        <img class="bv-dc-edge-claw bc-bot-l" src="../assets/licenses/doom_banner_claws_top.webp?v=20261224dc5" alt="">
        <img class="bv-dc-edge-claw bc-bot-r" src="../assets/licenses/doom_banner_claws_top.webp?v=20261224dc5" alt="">
      </span>
      <span class="bv-dc-banner-skulls" aria-hidden="true">
        <img class="bv-dc-banner-skull sk-top-center" src="../assets/licenses/doom_clock_skulls.webp?v=20261224dc5" alt="">
        <img class="bv-dc-banner-skull sk-left" src="../assets/licenses/doom_clock_skulls.webp?v=20261224dc5" alt="">
        <img class="bv-dc-banner-skull sk-right" src="../assets/licenses/doom_clock_skulls.webp?v=20261224dc5" alt="">
      </span>
      <div class="bv-dc-dial-stage">
        <span class="bv-dc-seal" aria-hidden="true"></span>
        <i class="bv-dc-smoke s1" aria-hidden="true"></i>
        <i class="bv-dc-smoke s2" aria-hidden="true"></i>
        <i class="bv-dc-smoke s3" aria-hidden="true"></i>
        ${buildClockSvg(clockPct)}
        <span class="bv-dc-hands-ring" aria-hidden="true">
          <img class="bv-dc-claw c-left" src="../assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
          <img class="bv-dc-claw c-right" src="../assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
          <img class="bv-dc-claw c-top" src="../assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
          <img class="bv-dc-claw c-bot" src="../assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
        </span>
        <span class="bv-dc-orbit-ring" aria-hidden="true">
          <i class="bv-dc-rock r1"></i>
          <i class="bv-dc-rock r2"></i>
          <i class="bv-dc-rock r3"></i>
          <i class="bv-dc-rock r4"></i>
          <i class="bv-dc-rock r5"></i>
          <i class="bv-dc-rock r6"></i>
        </span>
      </div>
      <div class="bv-dc-center">
        ${headRowHtml}
        <div class="bv-dc-headline">
          <strong class="bv-dc-remaining">${esc(headlineTxt)}</strong>
        </div>
        ${cursedLineHtml}
        ${rankCardsHtml ? `<div class="bv-dc-rank-grid">${rankCardsHtml}</div>` : ''}
        ${barsHtml}
        ${sideHtml}
      </div>
    `;

    el.style.cursor = 'pointer';
    el.onclick = (ev) => {
      if (ev.target.closest('[data-dc-nick]') || ev.target.closest('a')) return;
      window.location.href = '../doom/#dmApocalypseCalcMount';
    };
    el.querySelectorAll('[data-dc-nick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nick = btn.getAttribute('data-dc-nick');
        if (nick && window.WotanBayviewProfilePopup && typeof window.WotanBayviewProfilePopup.open === 'function') {
          window.WotanBayviewProfilePopup.open(nick);
        }
      });
    });
  }

  // bvsmooth1: one shared archive fetch+parse with Bayview Live via
  // the engine loader; direct fetch only as fallback for a stale
  // cached engine without the loader.
  function fetchArchiveShared() {
    if (ENG && typeof ENG.loadSharedArchive === 'function') return ENG.loadSharedArchive();
    return fetch(`${ARCHIVE_URL}?_=${Math.floor(Date.now() / 120000)}`, { cache: 'default' })
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  function applyArchive(ar) {
    if (!ar || !Array.isArray(ar.r) || ar === latestArchive) return;
    latestArchive = ar;
    if (ENG && typeof ENG.setSharedSnapshot === 'function') ENG.setSharedSnapshot(latestData, latestCurrent, latestArchive);
    window.dispatchEvent(new CustomEvent('wotan:doom-archive-ready'));
    render();
  }

  async function refresh(forceFresh) {
    const ts = forceFresh ? Date.now() : Math.floor(Date.now() / 30000);
    const needArchiveNow = !latestArchive || (latestData && Math.abs(Number(latestData.totalRaces || 0) - lastArchiveTotal) >= 25);
    const arFetch = needArchiveNow ? fetchArchiveShared() : null;

    try {
      const [ovR, cuR, dmR] = await Promise.allSettled([
        fetch(`${OVERALL_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
        fetch(`${CURRENT_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
        fetch(`${DOOM_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      ]);
      if (ovR.status === 'fulfilled' && ovR.value && Array.isArray(ovR.value.ranking)) latestData = ovR.value;
      if (cuR.status === 'fulfilled' && cuR.value && Array.isArray(cuR.value.r)) latestCurrent = cuR.value;
      if (dmR.status === 'fulfilled' && dmR.value) latestDoom = dmR.value;
      if (ENG && typeof ENG.setSharedSnapshot === 'function') ENG.setSharedSnapshot(latestData, latestCurrent, latestArchive);
    } catch (_) {}
    render();

    const curTot = Number((latestData && latestData.totalRaces) || 0);
    if (arFetch) {
      lastArchiveTotal = curTot;
      applyArchive(await arFetch);
    } else if (!latestArchive || Math.abs(curTot - lastArchiveTotal) >= 25) {
      lastArchiveTotal = curTot;
      fetchArchiveShared().then(applyArchive).catch(() => {});
    }
  }

  // Perf: clock does not process off screen. The 60s refresh is
  // skipped while gated/hidden and runs immediately on return.
  let refreshPending = false;
  const clockAwake = () => typeof window.__bvBlockAwake !== 'function' || window.__bvBlockAwake(mountEl);
  const gatedRefresh = () => { if (clockAwake()) refresh(); else refreshPending = true; };
  document.addEventListener('bv:gate-on', e => {
    if (e.target && e.target.id === 'bvDoomsdayClock' && refreshPending) { refreshPending = false; refresh(); }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && refreshPending && clockAwake()) { refreshPending = false; refresh(); }
  });

  // Live-quick winner: optimistic +1 (guarded) and immediate refresh
  // (throttled to 2s) instead of waiting for the 60s cycle. The next
  // overall.json reconciles by replacing latestData whole.
  window.addEventListener('wotan:live-quick-state', e => {
    const detail = e && e.detail;
    const verdict = canApplyLiveQuickOptimistic(detail, latestData, lqOptimisticRaceNumber, isBannedName);
    if (verdict.ok) {
      lqOptimistic = { raceNumber: verdict.raceNumber, winnerLower: verdict.winnerLower };
      lqOptimisticRaceNumber = verdict.raceNumber;
      render();
    }
    const now = Date.now();
    if (now - lqLastRefreshAt >= 2000) {
      lqLastRefreshAt = now;
      if (clockAwake()) refresh(true);
      else refreshPending = true;
    }
  });

  const obs = new MutationObserver(() => {
    if (!mountEl || !mountEl.isConnected) {
      if (ensureMounted()) render();
    }
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { render(); refresh(); });
  } else {
    render();
    refresh();
  }
  setInterval(gatedRefresh, REFRESH_MS);
})();
