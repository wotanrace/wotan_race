(function () {
  'use strict';

  const ENG = window.WotanDoomEngine || null;
  const TRIGGER_WINS = ENG ? ENG.TRIGGER_WINS : 777;
  const CYCLE_RACES = ENG ? ENG.CYCLE_RACES : 10000;
  const OVERALL_URL = ENG ? ENG.OVERALL_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const CURRENT_URL = ENG ? ENG.CURRENT_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/current.json';
  const ARCHIVE_URL = ENG ? ENG.ARCHIVE_URL : 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/archive.json';
  const DOOM_URL = '../data/doom.json';

  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('en-US');

  function isBannedName(name) {
    const raw = String(name || '').trim();
    if (!raw) return false;
    if (raw.toLowerCase() === 'censored' || /\[banned\]/i.test(raw) || raw.includes('\u2588\u2588\u2588\u2588')) return true;
    const popup = window.WotanBayviewProfilePopup;
    return Boolean(popup && typeof popup.isBanned === 'function' && popup.isBanned(raw));
  }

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


  // Mount shared Wotan Race header menu (single source: widgets/site-nav.js)
  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('doomNavMount', 'doom', '../');
  }

  function buildClockSvg(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const r = 44;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - clamped / 100);
    const minAngle = (clamped / 100) * 360;
    const hrAngle = minAngle * 0.25;
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 - 90) * (Math.PI / 180);
      const r1 = i === 0 ? 34 : 38;
      const x1 = 56 + Math.cos(a) * r1;
      const y1 = 56 + Math.sin(a) * r1;
      const x2 = 56 + Math.cos(a) * 43;
      const y2 = 56 + Math.sin(a) * 43;
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${i === 0 ? '#4dff3a' : 'rgba(110,255,105,.38)'}" stroke-width="${i === 0 ? '2.4' : '1.4'}" stroke-linecap="round"/>`;
    }
    return `<svg class="bv-dc-svg" viewBox="0 0 112 112" aria-hidden="true">
      <circle cx="56" cy="56" r="50" fill="#010302" stroke="rgba(46,230,64,.45)" stroke-width="1.5"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(34,120,46,.22)" stroke-width="5"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="#39ff14" stroke-width="5" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" stroke-linecap="round" transform="rotate(-90 56 56)"/>
      ${ticks}
      <text x="56" y="25" text-anchor="middle" fill="#8dff7b" font-family="Orbitron,sans-serif" font-size="8" font-weight="900">777</text>
      <circle cx="56" cy="56" r="14" fill="#000" stroke="rgba(57,255,20,.32)" stroke-width="1"/>
      <g transform="rotate(${hrAngle.toFixed(1)} 56 56)"><line x1="56" y1="56" x2="56" y2="34" stroke="rgba(165,255,155,.55)" stroke-width="2.4" stroke-linecap="round"/></g>
      <g transform="rotate(${minAngle.toFixed(1)} 56 56)"><line x1="56" y1="60" x2="56" y2="18" stroke="#39ff14" stroke-width="2.2" stroke-linecap="round"/></g>
      <circle cx="56" cy="56" r="3.6" fill="#000" stroke="#4dff3a" stroke-width="1.8"/>
    </svg>`;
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

  function renderClock(overall, doom) {
    const mount = document.getElementById('dmClockMount');
    if (!mount) return;
    const totalRaces = Number((overall && overall.totalRaces) || 0);
    const cycleNum = Math.floor(Math.max(0, totalRaces > 0 ? totalRaces - 1 : 0) / CYCLE_RACES) + 1;
    const frozenEvent = doomFrozenEvent(overall,
      doom && Array.isArray(doom.harvests) ? doom.harvests : []);
    const frozenPool = frozenEvent
      ? doomFrozenRawPool(calcState.archive, calcState.current) : [];
    const seasonWinsOf = (row) => {
      if (!row) return 0;
      let live;
      if (row.doomSeasonWins != null && Number.isFinite(Number(row.doomSeasonWins))) live = Math.max(0, Number(row.doomSeasonWins));
      else live = cycleNum === 1 ? Math.max(0, Number(row.wins || 0)) : 0;
      if (!frozenEvent) return live;
      const applied = applyDoomFrozen(row.winner || row.nickname || '', live,
        frozenEvent, frozenPool, Number(row.lastRaceNumber || 0));
      return applied ? applied.value : live;
    };
    const ranking = (overall && Array.isArray(overall.ranking))
      ? overall.ranking.slice().sort((a, b) => seasonWinsOf(b) - seasonWinsOf(a) || Number(b.wins || 0) - Number(a.wins || 0))
      : [];
    const top5 = ranking.slice(0, 5);
    const leader = top5[0] || null;
    const leaderWins = seasonWinsOf(leader);
    const leaderName = String((leader && (leader.winner || leader.nickname)) || '—');
    const racesInCycle = totalRaces % CYCLE_RACES;
    const racesToReset = Math.max(0, CYCLE_RACES - racesInCycle);
    const cyclePct = Math.min(100, (racesInCycle / CYCLE_RACES) * 100);
    const remaining = Math.max(0, TRIGGER_WINS - leaderWins);
    const pct = Math.min(100, (leaderWins / TRIGGER_WINS) * 100);
    const minsLeft = ((remaining / TRIGGER_WINS) * 60).toFixed(1);
    const curse = resolveDoomCurse({
      overall: overall,
      doom: doom,
      cycleNum: cycleNum,
      triggerWins: TRIGGER_WINS,
      ranking: ranking.map(r => ({ name: String(r.winner || r.nickname || ''), wins: seasonWinsOf(r) })),
      isBanned: isBannedName,
    });
    const awakened = curse.awakened;
    const clockPct = awakened ? 100 : pct;
    const sublineNames = (curse.cursed || []).concat(
      curse.harvest ? [curse.harvest.collector, curse.harvest.target] : []);
    const cursedLineHtml = awakened && curse.subline
      ? `<div class="bv-dc-cursed-line" style="color:#ff6b5e;font:900 12px Orbitron,sans-serif;letter-spacing:0.08em;line-height:1.35;text-shadow:0 0 10px rgba(255,60,40,.45)">${linkifyPlayerNames(curse.subline, sublineNames)}</div>`
      : '';

    const trophySvg = `<svg class="bv-dc-trophy-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v2h3v3c0 2.2-1.8 4-4 4h-.3A5 5 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 13H8c-2.2 0-4-1.8-4-4V6h3V4Zm-1 4v1c0 1.1.9 2 2 2h.1A6 6 0 0 1 7 8H6Zm12 0h-1a6 6 0 0 1-1.1 3H16c1.1 0 2-.9 2-2V8Z"/></svg>`;

    mount.innerHTML = `<div class="bv-doom-clock-wrap is-apocalypse${awakened ? ' is-awakened' : ''}">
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
          <i class="bv-dc-rock r1"></i><i class="bv-dc-rock r2"></i><i class="bv-dc-rock r3"></i>
          <i class="bv-dc-rock r4"></i><i class="bv-dc-rock r5"></i><i class="bv-dc-rock r6"></i>
        </span>
      </div>
      <div class="bv-dc-center">
        <div class="bv-dc-head-row">
          <span class="bv-dc-kicker">DOOMSDAY CLOCK</span>
          <a class="bv-dc-rules-btn bv-dc-rules-inline" href="../bayview_live/">SCOREBOARD →</a>
        </div>
        <div class="bv-dc-headline">
          <strong class="bv-dc-remaining">${esc(awakened ? curse.headline : `${fmt(remaining)} WINS TO DOOM`)}</strong>
        </div>
        ${cursedLineHtml}
        <div class="bv-dc-rank-grid">
          ${top5.map((r, i) => `<a class="bv-dc-rank-card${i === 0 ? ' is-p1' : ''}" href="../bayview_live/"><span class="bv-dc-pos">#${i + 1}</span><strong class="bv-dc-nick">${esc(r.winner || r.nickname)}</strong><span class="bv-dc-trophies">${trophySvg}<em>${fmt(seasonWinsOf(r))}</em></span></a>`).join('')}
        </div>
        <div class="bv-dc-bars">
          <div class="bv-dc-bar-box">
            <div class="bv-dc-bar-meta"><span>777 CURSE</span><strong>${fmt(leaderWins)} / 777 (${pct.toFixed(1)}%)</strong></div>
            <div class="bv-dc-track"><div class="bv-dc-fill" style="width:${clockPct.toFixed(2)}%"></div></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  function renderHolders(doom) {
    const cntEl = document.getElementById('dmHoldersCount');
    const bodyEl = document.getElementById('dmHoldersBody');
    const doomEntries = (doom && doom.players && typeof doom.players === 'object') ? Object.entries(doom.players) : [];
    const infEntries = (doom && doom.infernals && typeof doom.infernals === 'object') ? Object.entries(doom.infernals) : [];
    const harvests = (doom && Array.isArray(doom.harvests)) ? doom.harvests : [];
    const total = doomEntries.length + infEntries.length + harvests.length;
    if (cntEl) cntEl.textContent = `${doomEntries.length} DOOM · ${infEntries.length} INFERNAL · ${harvests.length} SOULS`;
    if (!bodyEl) return;
    if (!total) {
      bodyEl.className = 'dm-holders-empty';
      bodyEl.textContent = 'No player has awakened DOOM or harvested a soul yet. Inspect any driver\'s profile → DOOM tab to view their Infernal Wall and Death Relics Garage.';
      return;
    }
    bodyEl.className = '';
    const rowsHtml = [
      ...harvests.map(h => {
        const col = String(h.collectorDisplay || h.collector || 'DOOM');
        const tgt = String(h.targetDisplay || h.target || '—');
        const car = String(h.car || h.harvestedCar || '—');
        const wins = fmt(h.winsFrozen || h.wins || 0);
        return `<tr><td><strong style="color:#b9ffb0;">${esc(col)}</strong></td><td>SOUL HARVEST</td><td>#${esc(h.cycle || 1)}</td><td>FROZEN RELIC: <strong>${esc(car)}</strong></td><td>${esc(tgt)} (${wins}w)</td></tr>`;
      }),
      ...doomEntries.map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        return `<tr><td><strong>${esc(info.display || k)}</strong></td><td>DOOM (ACTIVE)</td><td>#${esc(info.cycle || 1)}</td><td>${esc(info.harvested ? 'CLAIMED' : 'ACTIVE (-7/WIN)')}</td><td>${esc(info.target || '—')}</td></tr>`;
      }),
      ...infEntries.map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        const cycTxt = Array.isArray(info.cycles) && info.cycles.length ? info.cycles.map(c => '#' + c).join(', ') : ('#' + (info.firstCycle || 1));
        const relics = Array.isArray(info.relicCars) ? info.relicCars.map(c => c.model || c.car).filter(Boolean).join(', ') : '';
        return `<tr><td><strong style="color:#ff9e5e;">${esc(info.display || k)}</strong></td><td><span style="color:#ff8a4c;">INFERNAL</span></td><td>${esc(cycTxt)}</td><td>${relics ? `RELICS: ${esc(relics)}` : 'ETERNAL IMMUNITY'}</td><td>—</td></tr>`;
      }),
    ].join('');
    bodyEl.innerHTML = `<table class="dm-holders-table"><thead><tr><th>DRIVER</th><th>EVENT / TIER</th><th>CYCLE(S)</th><th>DEATH RELIC / STATUS</th><th>CAPTURED SOUL</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
  }

  let lastArchiveTotal = -1;
  let telemetryStats = null;
  const calcState = {
    overall: null,
    current: null,
    archive: null,
    doom: null,
    cycleLen: CYCLE_RACES,
    elapsed: 0,
    targetWins: TRIGGER_WINS,
    scope: 'ALL',
    winsOverride: 0,
    winsEdited: false,
    pace: 21.5,
    paceEdited: false,
    model: 'BAYES',
    dirty: false,
    controlsReady: false,
    lastSyncTs: 0,
  };

  function buildTelemetryStats(ov, cu, ar) {
    return ENG.computeTelemetry(ov, cu, ar);
  }

  function fmtDateShort(ms, tz) {
    return ENG.fmtDateShort(ms, tz);
  }

  function fmtDurationFromHours(hrs) {
    return ENG.fmtDurationFromHours(hrs);
  }

  function runApocalypseSimulation(stats) {
    return ENG.runSimulation(stats, calcState);
  }

  function renderCalculatorShell() {
    const mount = document.getElementById('dmApocalypseCalcMount');
    if (!mount) return;
    if (!calcState.controlsReady) {
      mount.innerHTML = `
        <div class="dm-calc-head">
          <div class="dm-calc-head-title">
            <small>PROBABILISTIC TELEMETRY ENGINE // SEASON RISK &amp; ETA</small>
            <h2>777 APOCALYPSE PROBABILITY CALCULATOR</h2>
          </div>
          <div class="dm-calc-head-actions">
            <span class="dm-calc-sync-pill" id="dmCalcStatusPill">SYNCING DATA...</span>
            <button type="button" class="dm-calc-sync-btn" id="dmCalcSyncBtn">⟳ SYNC LIVE</button>
          </div>
        </div>
        <div class="dm-calc-controls">
          <div class="dm-calc-field">
            <label for="dmCalcElapsed">TURNS ELAPSED (X / CYCLE) <em id="dmCalcElapsedPct">0.0%</em></label>
            <div class="dm-calc-input-row">
              <input id="dmCalcElapsed" class="dm-calc-input" type="number" min="0" max="1000000" value="${calcState.elapsed}">
            </div>
            <input id="dmCalcElapsedRange" class="dm-calc-range" type="range" min="0" max="${calcState.cycleLen}" value="${calcState.elapsed}">
          </div>
          <div class="dm-calc-field">
            <label for="dmCalcCycle">VARIABLE CYCLE LENGTH (RACES) <em>RESET CAP</em></label>
            <div class="dm-calc-input-row">
              <input id="dmCalcCycle" class="dm-calc-input" type="number" min="777" max="1000000" step="100" value="${calcState.cycleLen}">
            </div>
            <div class="dm-calc-presets" id="dmCalcCyclePresets">
              <button type="button" class="dm-calc-chip" data-cycle="5000">5K</button>
              <button type="button" class="dm-calc-chip is-active" data-cycle="10000">10K</button>
              <button type="button" class="dm-calc-chip" data-cycle="15000">15K</button>
              <button type="button" class="dm-calc-chip" data-cycle="20000">20K</button>
            </div>
          </div>
          <div class="dm-calc-field">
            <label for="dmCalcPace">SERVER RACE PACE (RACES / HR) <em>TIMESTAMPED</em></label>
            <div class="dm-calc-input-row">
              <input id="dmCalcPace" class="dm-calc-input" type="number" min="0.5" max="200" step="0.1" value="${calcState.pace.toFixed(1)}">
            </div>
            <div class="dm-calc-presets" id="dmCalcModelBar">
              <button type="button" class="dm-calc-chip is-active" data-model="BAYES">BAYESIAN</button>
              <button type="button" class="dm-calc-chip" data-model="BINOMIAL">BINOMIAL</button>
              <button type="button" class="dm-calc-chip" data-model="HOT">HOT FORM</button>
            </div>
          </div>
          <div class="dm-calc-field">
            <label for="dmCalcScope">CONTENDER FOCUS <em>SIMULATE WINNER</em></label>
            <select id="dmCalcScope" class="dm-calc-select">
              <option value="ALL">ALL CONTENDERS (COMBINED ODDS)</option>
            </select>
          </div>
          <div class="dm-calc-field">
            <label for="dmCalcWins">CONTENDER WINS (RELOADABLE) <em id="dmCalcNeedHint">NEED 777</em></label>
            <input id="dmCalcWins" class="dm-calc-input" type="number" min="0" max="5000" value="${calcState.winsOverride}">
          </div>
          <div class="dm-calc-field">
            <label for="dmCalcTarget">DOOM TRIGGER THRESHOLD <em>DEFAULT 777</em></label>
            <input id="dmCalcTarget" class="dm-calc-input" type="number" min="1" max="100000" value="${calcState.targetWins}">
          </div>
        </div>
        <div id="dmCalcResults"></div>
      `;
      calcState.controlsReady = true;

      const elEl = mount.querySelector('#dmCalcElapsed');
      const elRange = mount.querySelector('#dmCalcElapsedRange');
      const cycEl = mount.querySelector('#dmCalcCycle');
      const paceEl = mount.querySelector('#dmCalcPace');
      const scopeEl = mount.querySelector('#dmCalcScope');
      const winsEl = mount.querySelector('#dmCalcWins');
      const tgtEl = mount.querySelector('#dmCalcTarget');
      const syncBtn = mount.querySelector('#dmCalcSyncBtn');

      function markCustom() {
        calcState.dirty = true;
        renderCalculatorResults();
      }

      elEl.addEventListener('input', () => {
        const v = Math.max(0, Math.min(calcState.cycleLen, Number(elEl.value) || 0));
        calcState.elapsed = v;
        elRange.value = String(v);
        markCustom();
      });
      elRange.addEventListener('input', () => {
        const v = Math.max(0, Math.min(calcState.cycleLen, Number(elRange.value) || 0));
        calcState.elapsed = v;
        elEl.value = String(v);
        markCustom();
      });
      cycEl.addEventListener('input', () => {
        const c = Math.max(100, Math.min(1000000, Number(cycEl.value) || CYCLE_RACES));
        calcState.cycleLen = c;
        elRange.max = String(c);
        if (calcState.elapsed > c) {
          calcState.elapsed = c;
          elEl.value = String(c);
          elRange.value = String(c);
        }
        mount.querySelectorAll('#dmCalcCyclePresets [data-cycle]').forEach(btn => {
          btn.classList.toggle('is-active', Number(btn.getAttribute('data-cycle')) === c);
        });
        markCustom();
      });
      mount.querySelectorAll('#dmCalcCyclePresets [data-cycle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const c = Number(btn.getAttribute('data-cycle')) || CYCLE_RACES;
          calcState.cycleLen = c;
          cycEl.value = String(c);
          elRange.max = String(c);
          if (!calcState.dirty && telemetryStats) {
            const rIn = telemetryStats.totalRaces > 0 && telemetryStats.totalRaces % c === 0
              ? c
              : telemetryStats.totalRaces % c;
            calcState.elapsed = rIn;
            elEl.value = String(rIn);
            elRange.value = String(rIn);
          } else if (calcState.elapsed > c) {
            calcState.elapsed = c;
            elEl.value = String(c);
            elRange.value = String(c);
          }
          mount.querySelectorAll('#dmCalcCyclePresets [data-cycle]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderCalculatorResults();
        });
      });
      mount.querySelectorAll('#dmCalcModelBar [data-model]').forEach(btn => {
        btn.addEventListener('click', () => {
          calcState.model = btn.getAttribute('data-model') || 'BAYES';
          mount.querySelectorAll('#dmCalcModelBar [data-model]').forEach(b => b.classList.toggle('is-active', b === btn));
          renderCalculatorResults();
        });
      });
      paceEl.addEventListener('input', () => {
        calcState.pace = Math.max(0.1, Math.min(500, Number(paceEl.value) || 21.5));
        calcState.paceEdited = true;
        markCustom();
      });
      scopeEl.addEventListener('change', () => {
        calcState.scope = scopeEl.value || 'ALL';
        calcState.winsEdited = false;
        const list = telemetryStats ? telemetryStats.contenders : [];
        const match = list.find(c => c.name === calcState.scope);
        const w = match ? match.w : (list[0] ? list[0].w : calcState.winsOverride);
        calcState.winsOverride = w;
        winsEl.value = String(w);
        renderCalculatorResults();
      });
      winsEl.addEventListener('input', () => {
        calcState.winsOverride = Math.max(0, Number(winsEl.value) || 0);
        calcState.winsEdited = true;
        markCustom();
      });
      tgtEl.addEventListener('input', () => {
        calcState.targetWins = Math.max(1, Number(tgtEl.value) || TRIGGER_WINS);
        markCustom();
      });
      syncBtn.addEventListener('click', async () => {
        syncBtn.disabled = true;
        syncBtn.textContent = '⟳ SYNCING...';
        calcState.dirty = false;
        calcState.winsEdited = false;
        calcState.paceEdited = false;
        lastArchiveTotal = -1;
        await refresh(true);
        syncBtn.disabled = false;
        syncBtn.textContent = '⟳ SYNC LIVE';
      });
    }

    syncControlsFromLive();
    renderCalculatorResults();
  }

  function syncControlsFromLive() {
    const mount = document.getElementById('dmApocalypseCalcMount');
    if (!mount || !telemetryStats) return;
    const scopeEl = mount.querySelector('#dmCalcScope');
    if (scopeEl) {
      const prev = calcState.scope;
      const opts = [`<option value="ALL">ALL CONTENDERS (TOP 12 COMPETING RISK)</option>`];
      telemetryStats.contenders.forEach(c => {
        opts.push(`<option value="${esc(c.name)}">#${c.rank} ${esc(c.name)} (${fmt(c.w)} wins · ${(c.r1500 * 100).toFixed(1)}% form)</option>`);
      });
      opts.push(`<option value="CUSTOM">CUSTOM HYPOTHETICAL DRIVER</option>`);
      scopeEl.innerHTML = opts.join('');
      scopeEl.value = Array.from(scopeEl.options).some(o => o.value === prev) ? prev : 'ALL';
      calcState.scope = scopeEl.value;
    }

    if (!calcState.dirty) {
      const cLen = calcState.cycleLen || CYCLE_RACES;
      const liveElapsed = telemetryStats.totalRaces > 0 && telemetryStats.totalRaces % cLen === 0
        ? cLen
        : telemetryStats.totalRaces % cLen;
      calcState.elapsed = liveElapsed;
      const elEl = mount.querySelector('#dmCalcElapsed');
      const elRange = mount.querySelector('#dmCalcElapsedRange');
      if (elEl) elEl.value = String(liveElapsed);
      if (elRange) {
        elRange.max = String(cLen);
        elRange.value = String(liveElapsed);
      }
    }
    if (!calcState.paceEdited) {
      calcState.pace = telemetryStats.weightedPace;
      const paceEl = mount.querySelector('#dmCalcPace');
      if (paceEl) paceEl.value = calcState.pace.toFixed(1);
    }
    if (!calcState.winsEdited) {
      const m = telemetryStats.contenders.find(c => c.name === calcState.scope) || telemetryStats.contenders[0];
      calcState.winsOverride = m ? m.w : 0;
      const winsEl = mount.querySelector('#dmCalcWins');
      if (winsEl) winsEl.value = String(calcState.winsOverride);
    }
  }

  function renderCalculatorResults() {
    const mount = document.getElementById('dmApocalypseCalcMount');
    if (!mount) return;
    const out = mount.querySelector('#dmCalcResults');
    if (!out) return;

    const hasArc = !!(telemetryStats && telemetryStats.hasArchive);
    const calcCycleNum = Math.max(1, Number((calcState.overall && calcState.overall.doomCycleNumber) || 1));
    const curse = calcState.dirty ? null : resolveDoomCurse({
      overall: calcState.overall,
      doom: calcState.doom,
      cycleNum: calcCycleNum,
      triggerWins: TRIGGER_WINS,
      ranking: ((calcState.overall && Array.isArray(calcState.overall.ranking)) ? calcState.overall.ranking : [])
        .map(r => ({ name: String((r && (r.winner || r.nickname)) || ''), wins: Number((r && r.doomSeasonWins) || 0) })),
      isBanned: isBannedName,
    });
    const curseAwakened = Boolean(curse && curse.awakened);
    if (!hasArc && !calcState.dirty && calcState.model !== 'BINOMIAL') {
      const cached = telemetryStats && ENG.readSimCache(telemetryStats.totalRaces, calcState.cycleLen, calcState.targetWins, calcState.model, calcState.scope);
      if (!cached) {
        const pill = mount.querySelector('#dmCalcStatusPill');
        if (pill) pill.textContent = 'SYNCING ARCHIVE...';
        out.innerHTML = `<div class="dm-calc-hero-grid"><div class="dm-calc-kpi-card"><small>CALIBRATING TELEMETRY ARCHIVE</small><div class="dm-calc-prob-row"><strong class="dm-calc-prob-val">...</strong><span class="dm-calc-risk-tag">SYNCING</span></div><div class="dm-calc-sub">Downloading cycle block history to eliminate transient estimates.</div></div><div class="dm-calc-eta-card"><small>ESTIMATED APOCALYPSE DATE &amp; TIME</small><div class="dm-calc-eta-main">SYNCING...</div></div></div>`;
        return;
      }
      const cp = curseAwakened ? 100 : Number(cached.overallProb || 0);
      const pill = mount.querySelector('#dmCalcStatusPill');
      if (pill) pill.textContent = 'CACHED LIVE · SYNCING ARCHIVE';
      const cEta = (curseAwakened || cached.alreadyHit) ? 'ACTIVE NOW' : (cached.etaMs ? fmtDateShort(cached.etaMs) : 'BEYOND RESET');
      out.innerHTML = `<div class="dm-calc-hero-grid"><div class="dm-calc-kpi-card"><small>APOCALYPSE PROBABILITY BEFORE TURN ${fmt(cached.cycleLen)}</small><div class="dm-calc-prob-row"><strong class="dm-calc-prob-val">${cp.toFixed(1)}%</strong><span class="dm-calc-risk-tag">${esc(cached.riskLabel || 'SYNCING')}</span></div><div class="dm-calc-track"><div class="dm-calc-fill" style="width:${Math.min(100, cp).toFixed(2)}%"></div></div><div class="dm-calc-sub">Turns: <strong>${fmt(cached.elapsed)} / ${fmt(cached.cycleLen)}</strong> · Refreshing exact archive blocks...</div></div><div class="dm-calc-eta-card"><small>ESTIMATED APOCALYPSE DATE &amp; TIME (MEDIAN HIT)</small><div class="dm-calc-eta-main">${esc(cEta)}</div></div></div>`;
      return;
    }

    const sim = runApocalypseSimulation(telemetryStats);
    if (hasArc && !calcState.dirty) {
      ENG.writeSimCache(sim, telemetryStats.totalRaces);
    }
    const pctDone = sim.cycleLen > 0 ? Math.min(100, (sim.elapsed / sim.cycleLen) * 100) : 0;
    const elPctEl = mount.querySelector('#dmCalcElapsedPct');
    if (elPctEl) elPctEl.textContent = `${pctDone.toFixed(1)}% OF ${fmt(sim.cycleLen)}`;
    const needHintEl = mount.querySelector('#dmCalcNeedHint');
    if (needHintEl) needHintEl.textContent = `NEED ${fmt(Math.max(0, sim.target - calcState.winsOverride))}`;

    const pill = mount.querySelector('#dmCalcStatusPill');
    if (pill) {
      const srcTag = telemetryStats && telemetryStats.hasArchive ? 'FULL ARCHIVE' : 'LIVE SNAPSHOT';
      pill.className = `dm-calc-sync-pill${calcState.dirty ? ' is-custom' : ''}`;
      pill.textContent = calcState.dirty ? `WHAT-IF SIMULATION · ${srcTag}` : `LIVE SYNCED · ${srcTag}`;
    }

    const p = curseAwakened ? 100 : sim.overallProb;
    const riskLabel = curseAwakened
      ? 'THE APOCALYPSE HAS HAPPENED'
      : sim.alreadyHit
      ? 'DOOM AWAKENED'
      : p >= 85 ? 'CRITICAL IMMINENT'
        : p >= 60 ? 'HIGH PROBABILITY'
          : p >= 35 ? 'CONTESTED SEASON'
            : p > 1 ? 'LOW PROBABILITY'
              : 'MATHEMATICALLY UNREACHABLE';
    const isLow = p < 35;

    const msPerRace = 3600000 / sim.pace;
    const resetEtaMs = sim.refTs + sim.rem * msPerRace;
    const resetHrsLeft = sim.rem / sim.pace;

    let mainEtaDateTxt = 'UNLIKELY BEFORE RESET';
    let mainEtaSubTxt = `Reset hits at Turn ${fmt(sim.cycleLen)} before any driver reaches ${fmt(sim.target)}.`;
    let countdownTxt = `Cycle reset in ${fmtDurationFromHours(resetHrsLeft)}`;
    let windowTxt = '—';
    let targetTurnTxt = sim.linearTurnsNeeded !== null
      ? `Turn ${fmt(Math.round(sim.elapsed + sim.linearTurnsNeeded))} (beyond ${fmt(sim.cycleLen)})`
      : '—';

    if (curseAwakened) {
      mainEtaDateTxt = 'ACTIVE NOW';
      mainEtaSubTxt = linkifyPlayerNames(curse.subline,
        (curse.cursed || []).concat(curse.harvest ? [curse.harvest.collector, curse.harvest.target] : []));
      countdownTxt = '0m (777 REACHED)';
      windowTxt = `Turn ${fmt(sim.elapsed)}`;
      targetTurnTxt = `Turn ${fmt(sim.elapsed)} / ${fmt(sim.cycleLen)}`;
    } else if (sim.alreadyHit) {
      mainEtaDateTxt = 'ACTIVE NOW';
      mainEtaSubTxt = `${sim.alreadyHit.name} already holds ${fmt(sim.alreadyHit.w)} / ${fmt(sim.target)} wins.`;
      countdownTxt = '0m (THRESHOLD MET)';
      windowTxt = `Turn ${fmt(sim.elapsed)}`;
      targetTurnTxt = `Turn ${fmt(sim.elapsed)} / ${fmt(sim.cycleLen)}`;
    } else if (sim.p50Turn !== null) {
      const turnsFromNow = Math.max(0, sim.p50Turn - sim.elapsed);
      const hrsLeft = turnsFromNow / sim.pace;
      const apocEtaMs = sim.refTs + hrsLeft * 3600000;
      const p10Ms = sim.refTs + (Math.max(0, (sim.p10Turn || sim.p50Turn) - sim.elapsed) / sim.pace) * 3600000;
      const p90Ms = sim.refTs + (Math.max(0, (sim.p90Turn || sim.p50Turn) - sim.elapsed) / sim.pace) * 3600000;
      mainEtaDateTxt = fmtDateShort(apocEtaMs);
      mainEtaSubTxt = `BRT: ${fmtDateShort(apocEtaMs, 'America/Sao_Paulo')} · Local Browser TZ`;
      countdownTxt = `${fmtDurationFromHours(hrsLeft)} (${fmt(Math.round(turnsFromNow))} races left)`;
      targetTurnTxt = `Turn ${fmt(Math.round(sim.p50Turn))} / ${fmt(sim.cycleLen)}`;
      windowTxt = `${fmtDateShort(p10Ms).split(' · ')[0]} → ${fmtDateShort(p90Ms).split(' · ')[0]} (Turn ${fmt(Math.round(sim.p10Turn))}–${fmt(Math.round(sim.p90Turn))})`;
    } else if (sim.linearTurnsNeeded !== null && sim.linearTurnsNeeded < 1e6) {
      const projEtaMs = sim.refTs + (sim.linearTurnsNeeded / sim.pace) * 3600000;
      mainEtaDateTxt = `~${fmtDateShort(projEtaMs)} (POST-RESET)`;
      mainEtaSubTxt = `${esc(sim.linearDriver)} would finish ${fmt(Math.round(sim.elapsed + sim.linearTurnsNeeded))} / ${fmt(sim.cycleLen)} at current form.`;
      countdownTxt = `${fmtDurationFromHours(sim.linearTurnsNeeded / sim.pace)} needed vs ${fmtDurationFromHours(resetHrsLeft)} to reset`;
    }

    const pace24Txt = telemetryStats && telemetryStats.pace24 ? `${telemetryStats.pace24.toFixed(1)} r/h` : '—';
    const pace72Txt = telemetryStats && telemetryStats.pace72 ? `${telemetryStats.pace72.toFixed(1)} r/h` : '—';
    const paceCycTxt = telemetryStats && telemetryStats.paceFull ? `${telemetryStats.paceFull.toFixed(1)} r/h` : `${sim.pace.toFixed(1)} r/h`;
    const avgMinPerRace = (60 / sim.pace).toFixed(2);

    const rowsHtml = sim.perRow.slice(0, 8).map(c => {
      const impossible = c.need > sim.rem;
      const isFocus = calcState.scope === c.name || (calcState.scope === 'ALL' && c.simP >= 5);
      let indEtaCell = 'Beyond Reset';
      if (c.need <= 0) {
        indEtaCell = 'AWAKENED';
      } else if (!impossible && c.indEtaTurns !== null && c.indEtaTurns <= sim.rem) {
        indEtaCell = fmtDateShort(sim.refTs + (c.indEtaTurns / sim.pace) * 3600000);
      } else if (c.indEtaTurns !== null && c.indEtaTurns < 250000) {
        indEtaCell = `Out (${fmt(Math.round(sim.elapsed + c.indEtaTurns))}t)`;
      }
      return `<tr class="${isFocus ? 'is-focus' : ''}">
        <td><strong>#${c.rank || '★'}</strong></td>
        <td><strong style="color:#e7ffe2;">${esc(c.name)}</strong></td>
        <td>${fmt(c.w)}</td>
        <td>${fmt(c.need)}</td>
        <td>${impossible ? '<span style="color:#7c8f7d;">&gt;100% (CAP)</span>' : `${(c.reqShare * 100).toFixed(2)}%`}</td>
        <td>${(c.cycRate * 100).toFixed(2)}%</td>
        <td>${(c.r1500 * 100).toFixed(2)}%</td>
        <td>
          <span class="dm-calc-prob-bar">
            <i><b style="width:${Math.min(100, c.simP).toFixed(1)}%"></b></i>
            <strong>${c.simP.toFixed(1)}%</strong>
          </span>
        </td>
        <td>${esc(indEtaCell)}</td>
      </tr>`;
    }).join('');

    out.innerHTML = `
      <div class="dm-calc-hero-grid">
        <div class="dm-calc-kpi-card">
          <small>APOCALYPSE PROBABILITY BEFORE TURN ${fmt(sim.cycleLen)}</small>
          <div class="dm-calc-prob-row">
            <strong class="dm-calc-prob-val">${p.toFixed(1)}%</strong>
            <span class="dm-calc-risk-tag${isLow ? ' is-low' : ''}">${riskLabel}</span>
          </div>
          <div class="dm-calc-track"><div class="dm-calc-fill" style="width:${Math.min(100, p).toFixed(2)}%"></div></div>
          <div class="dm-calc-sub">
            Turns: <strong>${fmt(sim.elapsed)} / ${fmt(sim.cycleLen)}</strong> (${fmt(sim.rem)} remaining) · Target: <strong>${fmt(sim.target)} wins</strong>.
            Model: <strong>${esc(sim.model === 'BAYES' ? 'Bayesian Empirical Blocks (3,200 MC runs)' : (sim.model === 'HOT' ? 'Recent 1,500-Race Form Weighting' : 'Exact Stationary Cycle Binomial (w / x)'))}</strong>.
          </div>
        </div>

        <div class="dm-calc-eta-card">
          <small>ESTIMATED APOCALYPSE DATE &amp; TIME (MEDIAN HIT)</small>
          <div class="dm-calc-eta-main">${esc(mainEtaDateTxt)}</div>
          <div class="dm-calc-sub">${mainEtaSubTxt}</div>
          <div class="dm-calc-eta-grid">
            <div class="dm-calc-mini-box">
              <span>ESTIMATED COUNTDOWN</span>
              <strong>${esc(countdownTxt)}</strong>
            </div>
            <div class="dm-calc-mini-box">
              <span>MEDIAN STRIKE TURN</span>
              <strong>${esc(targetTurnTxt)}</strong>
            </div>
            <div class="dm-calc-mini-box">
              <span>80% PROBABILITY WINDOW</span>
              <strong>${esc(windowTxt)}</strong>
            </div>
            <div class="dm-calc-mini-box">
              <span>CYCLE RESET (${fmt(sim.cycleLen)}) ETA</span>
              <strong>${esc(fmtDateShort(resetEtaMs))}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="dm-calc-metrics-strip">
        <div class="dm-calc-stat"><span>LIVE PACING (WEIGHTED)</span><strong>${sim.pace.toFixed(2)} races/hr (${avgMinPerRace}m/race)</strong></div>
        <div class="dm-calc-stat"><span>LAST 24H CADENCE</span><strong>${pace24Txt}</strong></div>
        <div class="dm-calc-stat"><span>LAST 72H CADENCE</span><strong>${pace72Txt}</strong></div>
        <div class="dm-calc-stat"><span>CYCLE AVG CADENCE</span><strong>${paceCycTxt}</strong></div>
      </div>

      <div class="dm-calc-table-wrap">
        <table class="dm-calc-table">
          <thead>
            <tr>
              <th>RANK</th>
              <th>CONTENDER</th>
              <th>WINS</th>
              <th>NEED (${fmt(sim.target)})</th>
              <th>REQ WIN SHARE</th>
              <th>CYCLE RATE</th>
              <th>RECENT 1.5K</th>
              <th>DOOM FIRST %</th>
              <th>SOLO ETA (LOCAL)</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <p class="dm-calc-footnote">Precision note: Weighted cadence derives from exact server timestamps (${telemetryStats && telemetryStats.hasArchive ? 'full cycle archive + current feed' : 'live feed; full block history loads automatically'}). Empirical volatility measures 250-race grind variance per driver; stationary Binomial uses fixed cumulative w/x.</p>
    `;
  }

  async function refresh(forceArchive) {
    const ts = forceArchive ? Date.now() : Math.floor(Date.now() / 30000);
    const needArNow = !calcState.archive || forceArchive || (calcState.overall && Math.abs(Number(calcState.overall.totalRaces || 0) - lastArchiveTotal) >= 25);
    const arPromise = needArNow
      ? fetch(`${ARCHIVE_URL}?_=${forceArchive ? Date.now() : Math.floor(Date.now() / 120000)}`, { cache: forceArchive ? 'no-store' : 'default' })
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null)
      : null;

    const [ovR, cuR, dmR] = await Promise.allSettled([
      fetch(`${OVERALL_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      fetch(`${CURRENT_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      fetch(`${DOOM_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
    ]);
    const ov = ovR.status === 'fulfilled' ? ovR.value : calcState.overall;
    const cu = cuR.status === 'fulfilled' ? cuR.value : calcState.current;
    const dm = dmR.status === 'fulfilled' ? dmR.value : calcState.doom;
    if (ov) calcState.overall = ov;
    if (cu) calcState.current = cu;
    if (dm) calcState.doom = dm;
    calcState.lastSyncTs = Date.now();

    renderClock(calcState.overall, calcState.doom);
    renderHolders(calcState.doom);

    telemetryStats = buildTelemetryStats(calcState.overall, calcState.current, calcState.archive);
    renderCalculatorShell();

    const curTot = Number((calcState.overall && calcState.overall.totalRaces) || 0);
    if (arPromise) {
      lastArchiveTotal = curTot;
      const ar = await arPromise;
      if (ar && Array.isArray(ar.r)) {
        calcState.archive = ar;
        telemetryStats = buildTelemetryStats(calcState.overall, calcState.current, calcState.archive);
        renderClock(calcState.overall, calcState.doom);
        syncControlsFromLive();
        renderCalculatorResults();
      }
    } else if (!calcState.archive || Math.abs(curTot - lastArchiveTotal) >= 25) {
      lastArchiveTotal = curTot;
      fetch(`${ARCHIVE_URL}?_=${Math.floor(Date.now() / 120000)}`, { cache: 'default' })
        .then(r => (r.ok ? r.json() : null))
        .then(ar => {
          if (ar && Array.isArray(ar.r)) {
            calcState.archive = ar;
            telemetryStats = buildTelemetryStats(calcState.overall, calcState.current, calcState.archive);
            renderClock(calcState.overall, calcState.doom);
            syncControlsFromLive();
            renderCalculatorResults();
          }
        })
        .catch(() => {});
    }
  }

  // F5 REFRESH LIVE: real refresher, no page reload.
  window.__wotanRefreshLive = () => refresh(true);
  refresh();
  setInterval(refresh, 60000);

  // Dual-Layer Dark Singularity Vortex (strict obsidian / ash / faint toxic-emerald palette — zero cartoon/neon rainbow)
  // Back canvas (z-index: 0): heavy Gargantua-style abyss, dense black smoke, faint warped dust, razor photon edge
  // Front canvas (z-index: 25, pointer-events: none): subtle obsidian debris, drifting ash embers & torn black-mist wisps
  (function initBlackHole() {
    const bgCanvas = document.getElementById('dmBhBgCanvas');
    const fgCanvas = document.getElementById('dmBhFgCanvas');
    if (!bgCanvas || !fgCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');
    const fgCtx = fgCanvas.getContext('2d');
    const counterEl = document.getElementById('dmAbyssCounter');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = window.innerWidth || 1280;
    let H = window.innerHeight || 720;
    let dpr = 1;
    let absorbedCount = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    function resize() {
      W = Math.max(320, window.innerWidth || 1280);
      H = Math.max(320, window.innerHeight || 720);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const cv of [bgCanvas, fgCanvas]) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => {
      targetMouseX = (e.clientX / Math.max(1, W) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, H) - 0.5) * 2;
    }, { passive: true });

    // Dense drifting abyssal black smoke clouds
    const smoke = Array.from({ length: 44 }, (_, i) => ({
      angle: (i / 44) * Math.PI * 2 + Math.random() * 0.25,
      radius: 0.14 + Math.random() * 0.56,
      speed: 0.06 + Math.random() * 0.14,
      size: 110 + Math.random() * 170,
      lit: Math.random() > 0.76,
      alpha: 0.12 + Math.random() * 0.16,
    }));

    // Sparse muted stars distorted around event horizon
    const stars = Array.from({ length: 115 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.1,
      a: 0.12 + Math.random() * 0.34,
      ph: Math.random() * Math.PI * 2,
    }));

    // Subtle accretion dust flecks orbiting the tilted disk (background)
    const diskDust = Array.from({ length: 160 }, () => ({
      angle: Math.random() * Math.PI * 2,
      band: 1.18 + Math.random() * 2.15,
      speed: 0.18 + Math.random() * 0.42,
      len: 0.08 + Math.random() * 0.32,
      w: 0.6 + Math.random() * 2.0,
      tone: Math.random() > 0.82 ? 'emerald' : (Math.random() > 0.45 ? 'ash' : 'void'),
      alpha: 0.08 + Math.random() * 0.26,
    }));

    // Foreground entities (strictly grim/minimal — zero cartoons, zero bright rainbows)
    const fgMotes = [];
    function makeRockPoly(verts) {
      const pts = [];
      for (let i = 0; i < verts; i++) {
        const a = (i / verts) * Math.PI * 2;
        const rad = 0.55 + Math.random() * 0.55;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      return pts;
    }

    function spawnFgMote(randomStart) {
      const maxR = Math.hypot(W * 0.58, H * 0.66);
      const roll = Math.random();
      // 42% obsidian rock shard, 38% fine ash ember, 20% thin dark wisp/mist filament
      const kind = roll < 0.42 ? 'rock' : (roll < 0.80 ? 'ember' : 'wisp');
      const startR = randomStart
        ? (130 + Math.random() * (maxR - 130))
        : (maxR * (0.95 + Math.random() * 0.25));
      fgMotes.push({
        kind,
        angle: Math.random() * Math.PI * 2,
        r: startR,
        maxR,
        vR: kind === 'ember' ? (28 + Math.random() * 34) : (kind === 'rock' ? (36 + Math.random() * 32) : (22 + Math.random() * 22)),
        angMul: 0.55 + Math.random() * 0.45,
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 1.4,
        sz: kind === 'rock' ? (3.5 + Math.random() * 6.5) : (kind === 'ember' ? (0.8 + Math.random() * 1.5) : (18 + Math.random() * 26)),
        poly: kind === 'rock' ? makeRockPoly(5 + Math.floor(Math.random() * 3)) : null,
        wobPh: Math.random() * Math.PI * 2,
        hot: kind === 'ember' && Math.random() > 0.62,
        trail: [],
      });
    }

    const totalFg = W < 640 ? 22 : 34;
    for (let i = 0; i < totalFg; i++) spawnFgMote(true);

    function drawRock(ctx, m, rimAlpha) {
      ctx.save();
      ctx.rotate(m.spin);
      ctx.fillStyle = '#030504';
      ctx.strokeStyle = `rgba(62, 118, 66, ${rimAlpha.toFixed(2)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      const pts = m.poly;
      ctx.moveTo(pts[0][0] * m.sz, pts[0][1] * m.sz);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * m.sz, pts[i][1] * m.sz);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawWisp(ctx, m, prox, toward) {
      // Torn dark spectral smoke ribbon stretched radially toward singularity
      const len = m.sz * (1.2 + (1 - prox) * 1.8);
      const thick = 2.6 + prox * 3.5;
      ctx.save();
      ctx.rotate(toward);
      const g = ctx.createLinearGradient(-len, 0, len * 0.4, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.45, 'rgba(6,14,8,0.52)');
      g.addColorStop(0.82, 'rgba(42,92,48,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(-len * 0.25, -thick, len * 0.4, 0);
      ctx.quadraticCurveTo(-len * 0.25, thick * 0.8, -len, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    let lastT = performance.now();
    let tAccum = 0;

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastT) / 1000));
      lastT = now;
      tAccum += dt;

      mouseX += (targetMouseX - mouseX) * Math.min(1, dt * 2.5);
      mouseY += (targetMouseY - mouseY) * Math.min(1, dt * 2.5);

      const scrollShift = Math.min(H * 0.14, (window.scrollY || 0) * 0.08);
      const cx = W * 0.5 + mouseX * 18;
      const cy = H * 0.40 - scrollShift * 0.35 + mouseY * 12;
      const holeR = Math.max(62, Math.min(W, H) * 0.145);
      const maxDim = Math.max(W, H);

      // ====== 1. BACKGROUND ABYSS (z-index: 0) ======
      const bg = bgCtx.createRadialGradient(cx, cy, holeR * 0.35, cx, cy, maxDim * 0.82);
      bg.addColorStop(0, '#000000');
      bg.addColorStop(0.24, '#020603');
      bg.addColorStop(0.54, '#030504');
      bg.addColorStop(1, '#000000');
      bgCtx.fillStyle = bg;
      bgCtx.fillRect(0, 0, W, H);

      // Faint gravitationally lensed stars (cold dim white-green)
      for (const st of stars) {
        const px = st.x * W;
        const py = st.y * H;
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < holeR * 1.18) continue;
        const pull = Math.min(30, (holeR * holeR * 0.38) / Math.max(24, dist));
        const wx = px - (dx / dist) * pull;
        const wy = py - (dy / dist) * pull;
        const tw = 0.65 + 0.35 * Math.sin(tAccum * 1.1 + st.ph);
        bgCtx.fillStyle = `rgba(148,176,150,${(st.a * tw).toFixed(2)})`;
        bgCtx.beginPath();
        bgCtx.arc(wx, wy, st.r, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Billowing obsidian black smoke clouds spiraling slowly
      for (const sm of smoke) {
        sm.angle += dt * sm.speed * 0.72;
        const rx = sm.radius * W * 0.85;
        const ry = sm.radius * H * 0.68;
        const sx = cx + Math.cos(sm.angle) * rx;
        const sy = cy + Math.sin(sm.angle) * ry;
        const g = bgCtx.createRadialGradient(sx, sy, 6, sx, sy, sm.size);
        g.addColorStop(0, 'rgba(0,0,0,0.94)');
        if (sm.lit) {
          g.addColorStop(0.45, `rgba(10,38,15,${(sm.alpha * 0.9).toFixed(2)})`);
        } else {
          g.addColorStop(0.48, `rgba(10,14,11,${(sm.alpha * 0.8).toFixed(2)})`);
        }
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bgCtx.fillStyle = g;
        bgCtx.beginPath();
        bgCtx.arc(sx, sy, sm.size, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Atmospheric dark-emerald lensing halo (tight, moody, zero bright wash)
      const lens = bgCtx.createRadialGradient(cx, cy, holeR * 0.88, cx, cy, holeR * 2.25);
      lens.addColorStop(0, '#000000');
      lens.addColorStop(0.32, 'rgba(0,0,0,0.98)');
      lens.addColorStop(0.40, 'rgba(34,197,52,0.28)');
      lens.addColorStop(0.56, 'rgba(8,38,14,0.16)');
      lens.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = lens;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, holeR * 2.25, 0, Math.PI * 2);
      bgCtx.fill();

      // Back half of Gargantua dust disk (organic shredded arcs, no chunky neon hoops)
      bgCtx.save();
      bgCtx.translate(cx, cy);
      bgCtx.rotate(-0.14);
      bgCtx.scale(1, 0.24);
      for (const d of diskDust) {
        d.angle += dt * d.speed * 0.6;
        const rr = holeR * d.band;
        const sA = d.angle;
        const col = d.tone === 'emerald'
          ? `rgba(46,204,64,${(d.alpha * 0.72).toFixed(2)})`
          : (d.tone === 'ash' ? `rgba(88,108,90,${(d.alpha * 0.55).toFixed(2)})` : `rgba(0,0,0,${(d.alpha * 1.4).toFixed(2)})`);
        bgCtx.strokeStyle = col;
        bgCtx.lineWidth = d.w;
        bgCtx.beginPath();
        bgCtx.arc(0, 0, rr, sA, sA + d.len);
        bgCtx.stroke();
      }
      bgCtx.restore();

      // Pure pitch-black event horizon + razor dark-emerald photon rim
      bgCtx.fillStyle = '#000000';
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, holeR * 0.96, 0, Math.PI * 2);
      bgCtx.fill();

      bgCtx.strokeStyle = 'rgba(46,204,64,0.58)';
      bgCtx.lineWidth = 1.6;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, holeR * 0.98, 0, Math.PI * 2);
      bgCtx.stroke();

      // Thin front horizon veil
      bgCtx.save();
      bgCtx.translate(cx, cy);
      bgCtx.rotate(-0.14);
      bgCtx.scale(1, 0.24);
      bgCtx.strokeStyle = 'rgba(46,204,64,0.34)';
      bgCtx.lineWidth = 2.4;
      bgCtx.beginPath();
      bgCtx.arc(0, 0, holeR * 1.46, 0.16, Math.PI - 0.16);
      bgCtx.stroke();
      bgCtx.strokeStyle = 'rgba(84,104,86,0.22)';
      bgCtx.lineWidth = 1.4;
      bgCtx.beginPath();
      bgCtx.arc(0, 0, holeR * 1.88, 0.24, Math.PI - 0.24);
      bgCtx.stroke();
      bgCtx.restore();

      // ====== 2. FOREGROUND DEBRIS / ASH / DARK WISPS (z-index: 25, ultra clean & grim) ======
      fgCtx.clearRect(0, 0, W, H);

      for (let i = fgMotes.length - 1; i >= 0; i--) {
        const m = fgMotes[i];
        const prox = Math.max(0.08, m.r / m.maxR);
        const grav = 1 + (1 - prox) * 2.8;
        m.r -= dt * m.vR * grav;
        m.angle += dt * m.angMul * (0.16 + 0.9 / Math.max(0.26, prox * 2.1));
        m.spin += dt * m.vSpin;

        const wob = Math.sin(tAccum * 1.6 + m.wobPh) * 8 * prox;
        const px = cx + Math.cos(m.angle) * m.r;
        const py = cy + Math.sin(m.angle) * m.r * 0.72 + wob;
        const toward = Math.atan2(cy - py, cx - px);

        if (m.r <= holeR * 0.92) {
          if (m.kind === 'rock') {
            absorbedCount++;
            if (counterEl) counterEl.textContent = `SINGULARITY // ${absorbedCount.toLocaleString('en-US')} CONSUMED`;
          }
          fgMotes.splice(i, 1);
          spawnFgMote(false);
          continue;
        }

        // Subtle edge fade + horizon pull fade
        const alphaBase = prox > 0.95 ? Math.max(0, (1.18 - prox) / 0.23) : 1;
        const horizonFade = Math.max(0.12, Math.min(1, m.r / (holeR * 2.0)));

        if (m.kind === 'ember') {
          m.trail.push([px, py]);
          if (m.trail.length > 7) m.trail.shift();
          if (m.trail.length > 1) {
            fgCtx.beginPath();
            fgCtx.moveTo(m.trail[0][0], m.trail[0][1]);
            for (let k = 1; k < m.trail.length; k++) fgCtx.lineTo(m.trail[k][0], m.trail[k][1]);
            fgCtx.strokeStyle = m.hot
              ? `rgba(57,255,20,${(0.24 * alphaBase * horizonFade).toFixed(2)})`
              : `rgba(130,152,132,${(0.16 * alphaBase * horizonFade).toFixed(2)})`;
            fgCtx.lineWidth = m.sz * 0.65;
            fgCtx.lineCap = 'round';
            fgCtx.stroke();
          }
          fgCtx.fillStyle = m.hot
            ? `rgba(92,255,84,${(0.55 * alphaBase * horizonFade).toFixed(2)})`
            : `rgba(162,182,164,${(0.38 * alphaBase * horizonFade).toFixed(2)})`;
          fgCtx.beginPath();
          fgCtx.arc(px, py, m.sz, 0, Math.PI * 2);
          fgCtx.fill();
        } else if (m.kind === 'rock') {
          const rockAlpha = alphaBase * horizonFade;
          fgCtx.save();
          fgCtx.translate(px, py);
          fgCtx.globalAlpha = Math.min(0.86, 0.28 + rockAlpha * 0.62);
          drawRock(fgCtx, m, 0.25 + (1 - prox) * 0.45);
          fgCtx.restore();
        } else {
          fgCtx.save();
          fgCtx.translate(px, py);
          fgCtx.globalAlpha = 0.48 * alphaBase * horizonFade;
          drawWisp(fgCtx, m, prox, toward);
          fgCtx.restore();
        }
      }

      if (!reduced) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  })();
})();
