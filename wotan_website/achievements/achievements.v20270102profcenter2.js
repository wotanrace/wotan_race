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
    { id: 'wins_111', minWins: 111, title: '111 WINS', subtitle: 'CRIMSON CARBON I // 111+ BAYVIEW WINS',badgeLabel: '111+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO I / V', footer: 'WOTAN RACE', order: 11, style: 'carbon-2', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'bolt',   enabled: true, logicNote: 'Auto-unlocked at 111+ official Bayview Live wins.', players: {} },
    { id: 'wins_333', minWins: 333, title: '333 WINS', subtitle: 'CRIMSON CARBON II // 333+ BAYVIEW WINS', badgeLabel: '333+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO II / V',  footer: 'WOTAN RACE', order: 12, style: 'carbon-3', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'flame',  enabled: true, logicNote: 'Evolves from 111 WINS at 333+ official Bayview Live wins.', players: {} },
    { id: 'wins_666', minWins: 666, title: '666 WINS', subtitle: 'CRIMSON CARBON III // 666+ BAYVIEW WINS',  badgeLabel: '666+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO III / V',   footer: 'WOTAN RACE', order: 13, style: 'carbon-4', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'trophy', enabled: true, logicNote: 'Evolves from 333 WINS at 666+ official Bayview Live wins.', players: {} },
    { id: 'wins_888', minWins: 888, title: '888 WINS', subtitle: 'CRIMSON CARBON IV // 888+ BAYVIEW WINS', badgeLabel: '888+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO IV / V', footer: 'WOTAN RACE', order: 14, style: 'carbon-4', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'skull', enabled: true, logicNote: 'Evolves from 666 WINS at 888+ official Bayview Live wins.', players: {} },
    { id: 'wins_999', minWins: 999, title: '999 WINS', subtitle: 'CRIMSON CARBON MAX // 999+ BAYVIEW WINS',badgeLabel: '999+ WINS', metricLabel: 'EVOLUTION', metricValue: 'MAX // V',    footer: 'WOTAN RACE', order: 15, style: 'carbon-5', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'crown',  enabled: true, logicNote: 'Final evolution of the Win Milestone card at 999+ wins.', players: {} }
  ];
  const BUILTIN_NEW_ERA = [
    { id: 'new_era_racer', title: 'NEW ERA RACER 2027', subtitle: 'NEW ERA 2027 // 01 JAN LOOP', badgeLabel: 'NEW ERA 2027', metricLabel: 'EDITION', metricValue: 'UNIQUE 2027', footer: 'WOTAN RACE', order: 5, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#10b981', icon: 'star', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/new_era_racer.v20270101achpng3.png', enabled: true, logicNote: 'Exclusive New Era 2027 badge for every driver who raced the Bayview loop on Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'battle_world_conqueror', title: 'INQUISITOR OF THE NEW DYNASTY 2027', subtitle: 'NEW DYNASTY 2027 // FIRST WIN OF THE DYNASTY', badgeLabel: 'FROM 01 JAN 2027', metricLabel: 'NEW DYNASTY WINS', metricValue: 'INQUISITOR', footer: 'WOTAN RACE', order: 6, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#d4af37', icon: 'trophy', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/battle_world_conqueror.v20270101achpng3.png', enabled: true, logicNote: 'Awarded to every driver who wins at least one Bayview race in the New Dynasty, from Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'last_ride_2026', title: 'LAST RIDE OF 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC LOOP', badgeLabel: '31 DEC 2026', metricLabel: 'EDITION', metricValue: 'UNIQUE 2026', footer: 'WOTAN RACE', order: 7, style: 'custom', color: '#05070f', accent: '#22d3ee', frameColor: '#22d3ee', icon: 'star', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/last_ride_2026.v20270101achpng4.png', enabled: true, logicNote: 'Exclusive badge for every driver who raced the Bayview loop on Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'final_winner_2026', title: 'LAST POLE POSITION 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC WINNER', badgeLabel: '31 DEC 2026', metricLabel: 'LAST WINS', metricValue: 'POLE POSITION', footer: 'WOTAN RACE', order: 7.5, style: 'custom', color: '#0a0601', accent: '#ffd34d', frameColor: '#ffd34d', icon: 'trophy', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/final_winner_2026.v20270101achpng3.png', enabled: true, logicNote: 'Awarded to every driver who won at least one Bayview race on the last day of 2026, Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} }
  ];
  const MILESTONE_BY_ID = Object.fromEntries(BUILTIN_MILESTONES.map(m => [m.id, m.minWins]));
  // INFERNAL harvest badges (owner order 2026-12-31): catalog entries
  // for the three INFERNAL soul-collector badges. Holders are derived from the recorded
  // harvest (getSoulCollectorState, same source as the profile), never
  // from a roster payload: collectors hold COLUMNS OF HELL + ALTAR OF
  // SACRIFICE, victims hold DAMNED SOUL.
  const BUILTIN_IMMORTAL = [
    { id: 'columns-of-hell', title: 'COLUMNS OF HELL', subtitle: 'INFERNAL COLLECTOR', badgeLabel: 'HELL COLLECTOR', metricLabel: '', metricValue: 'SOUL TAKEN', footer: 'WOTAN RACE', order: -3, style: 'columns-of-hell', color: '#0a0203', accent: '#ff2b3d', frameColor: '#17171c', icon: 'flame', enabled: true, logicNote: 'Awarded to the DOOM collector who collected a Top 100 soul and sealed it between the columns of hell.', players: {} },
    { id: 'altar-of-sacrifice', title: 'ALTAR OF SACRIFICE', subtitle: 'SOUL SACRIFICED', badgeLabel: 'SOUL SACRIFICED', metricLabel: '', metricValue: 'SOUL TAKEN', footer: 'WOTAN RACE', order: -2, style: 'altar-of-sacrifice', color: '#0a0203', accent: '#ff2b3d', frameColor: '#17171c', icon: 'skull', enabled: true, logicNote: 'Awarded to the DOOM collector who stood at the altar of sacrifice and collected a Top 100 soul.', players: {} },
    { id: 'damned-soul', title: 'DAMNED SOUL', subtitle: 'SOUL COLLECTED', badgeLabel: 'SOUL COLLECTED', metricLabel: '', metricValue: 'SOUL TAKEN', footer: 'WOTAN RACE', order: -1, style: 'damned-soul', color: '#f4f1e6', accent: '#1d7a35', frameColor: '#e9e5d8', icon: 'skull', enabled: true, logicNote: 'The collected victim: a Top 100 soul taken at the altar of sacrifice by the DOOM collector.', players: {} }
  ];
  const IMMORTAL_IDS = { 'columns-of-hell': 1, 'altar-of-sacrifice': 1, 'damned-soul': 1 };
  let soulHarvests = [];
  try {
    const seed = JSON.parse(localStorage.getItem('bv-soul-harvests-v1') || 'null');
    if (Array.isArray(seed)) soulHarvests = seed;
  } catch (_) {}
  function immortalHolders(id) {
    const seen = new Set(); const out = [];
    (Array.isArray(soulHarvests) ? soulHarvests : []).forEach(h => {
      if (!h || typeof h !== 'object') return;
      const collector = String(h.collectorDisplay || h.collector || '').trim();
      const target = String(h.targetDisplay || h.target || '').trim();
      if (!collector || !target || collector.toLowerCase() === target.toLowerCase()) return;
      const name = id === 'damned-soul' ? target : collector;
      if (seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase()); out.push(name);
    });
    return out;
  }
  /* RARITY TIERS (owner order 2026-12-31): COMMON < UNCOMMON < RARE
     < EPIC < CARBON < INFERNAL < VALHALLA (owner 2026-12-31 04:10, VALHALLA last, 888/999 INFERNAL per owner 2026-12-31 05:36:
     old tier folded into EPIC, CARBON inserted, ladder stays 7). Explicit map = single source for the tier shown on the
     card; unknown badge = COMMON. Mirror of the player-profile.js map (catalog renders its own cards). */
  const ACHIEVEMENT_RARITY = {
    'goat_winners': 'VALHALLA',
    'columns-of-hell': 'INFERNAL', 'altar-of-sacrifice': 'INFERNAL', 'damned-soul': 'INFERNAL', 'wins_999': 'INFERNAL', 'wins_888': 'INFERNAL',
    'wins_111': 'CARBON', 'wins_333': 'CARBON', 'wins_666': 'CARBON', 'bug_bounty': 'CARBON',
    'final_winner_2026': 'EPIC', 'battle_world_conqueror': 'EPIC', 'xmas_winner': 'EPIC',
    'cards_5v5_10': 'EPIC', 'survivor_9x': 'EPIC', 'cards_3v3_10': 'EPIC', 'cards_1v1_10': 'EPIC',
    'cards_5v5_5': 'RARE', 'survivor_7x': 'RARE', 'cards_3v3_5': 'RARE', 'goat_registered': 'RARE', 'cards_1v1_5': 'RARE', 'cards_forge_5': 'RARE',
    'milionario': 'UNCOMMON', 'survivor_5x': 'UNCOMMON', 'new_era_racer': 'UNCOMMON', 'last_ride_2026': 'UNCOMMON', 'cards_5v5_1': 'UNCOMMON', 'survivor_3x': 'UNCOMMON', 'xmas_2026': 'UNCOMMON',
    'cards_3v3_1': 'COMMON', 'cards_1v1_1': 'COMMON', 'cards_forge_3': 'COMMON', 'survivor_1x': 'COMMON', 'cards_forge_1': 'COMMON', 'trickster': 'COMMON'
  };
  function achievementRarityOf(badge) {
    return ACHIEVEMENT_RARITY[String((badge && badge.id) || '').toLowerCase()] || 'COMMON';
  }

  /* SEASONAL UNIQUE (owner order 2027-01-01 02:55): Christmas + New Year
     cards are WHITE with a UNIQUE header tag, exception to the black
     standard. Display only: ACHIEVEMENT_RARITY / RANDOM weight / catalog
     RANDOM weight keeps the internal tier; catalog row grouping is
     display-only UNIQUE (ACHUNIQUE1), tag/class as before. Art/icons untouched. */
  const SEASONAL_UNIQUE_IDS = { 'xmas_2026': 1, 'xmas_winner': 1, 'last_ride_2026': 1, 'final_winner_2026': 1, 'new_era_racer': 1, 'battle_world_conqueror': 1 };
  function isSeasonalUnique(badge) { return Boolean(SEASONAL_UNIQUE_IDS[String((badge && badge.id) || '').toLowerCase()]); }
  function seasonalClass(badge) { return isSeasonalUnique(badge) ? ' is-seasonal-unique' : ''; }
  function rarityChipHtml(badge) {
    if (isSeasonalUnique(badge)) return `<div class="bv-ach-rarity is-unique" aria-label="Rarity UNIQUE">UNIQUE</div>`;
    const tier = achievementRarityOf(badge);
    return `<div class="bv-ach-rarity is-${tier.toLowerCase()}" aria-label="Rarity ${tier}">${tier}</div>`;
  }


  let defs = [];
  let ranking = [];
  let battleStats = {};
  let deadStats = {};
  let driverProfilesByKey = {};
  let driverProfilesLoaded = false;
  const mediaCache = {};

  try {
    const mc = JSON.parse(localStorage.getItem(ACH_MEDIA_CACHE_KEY) || '{}');
    if (mc && mc.items && typeof mc.items === 'object') Object.assign(mediaCache, mc.items);
  } catch (_) {}

  function iconSvg(iconName) {
    const k = String(iconName || 'shield').toLowerCase();
    if (k === 'skull') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a8 8 0 0 0-5 14.25V20a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20v-3.25A8 8 0 0 0 12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9.4" cy="11.7" r="1.7" fill="currentColor"/><circle cx="14.6" cy="11.7" r="1.7" fill="currentColor"/><path d="M12 13.6l1 2.2h-2l1-2.2Z" fill="currentColor"/><path d="M9.8 18.4v2M12 18.4v2.1M14.2 18.4v2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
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
  // Canonical 2027 titles (owner rename): a stale Apps Script payload,
  // old localStorage cache or fallback definition must never revert
  // these two titles/subtitles to the pre-2027 wording.
  const CANONICAL_NEW_YEAR_2027 = {
    new_era_racer: { title: 'NEW ERA RACER 2027', subtitle: 'NEW ERA 2027 // 01 JAN LOOP', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/new_era_racer.v20270101achpng3.png' },
    battle_world_conqueror: { title: 'INQUISITOR OF THE NEW DYNASTY 2027', subtitle: 'NEW DYNASTY 2027 // FIRST WIN OF THE DYNASTY', image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/battle_world_conqueror.v20270101achpng3.png' },
    last_ride_2026: { image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/last_ride_2026.v20270101achpng4.png' },
    final_winner_2026: { image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/final_winner_2026.v20270101achpng3.png' },
    xmas_winner: { image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/xmas_winner.v20270101achpng6.png' },
    xmas_2026: { image: 'https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/xmas_2026.v20270101achpng6.png' },
  };
  function canonicalNewYearDef(def) {
    if (!def || !def.id) return def;
    const canon = CANONICAL_NEW_YEAR_2027[String(def.id).toLowerCase()];
    return canon ? Object.assign({}, def, canon) : def;
  }
  function mergeAchievementDefinitions(prevDefs, nextDefs) {
    const prev = Array.isArray(prevDefs) ? prevDefs : [];
    const next = Array.isArray(nextDefs) ? nextDefs : [];
    if (!prev.length) return next.map(canonicalNewYearDef);
    if (!next.length) return prev.map(canonicalNewYearDef);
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
    return Array.from(byId.values()).map(canonicalNewYearDef);
  }
  // [new-year-guard-pure:end]
  // [new-era-2027-pure:start]
  // Owner correction 2026-12-31: ALL FOUR badges use the PLAYER'S OWN
  // time zone from nationality/countryCode, same as the chatbot.
  // Unknown nationality = UTC date only. NEVER the all-time-zones
  // window (that granted NEW ERA RACER to PUKISAN in Malaysia on
  // Dec 31 local, before his 2027) and never America/Sao_Paulo for
  // winners. LAST RIDE = raced Dec 31 2026 local (day 31 stays);
  // LAST POLE POSITION = won Dec 31 2026 local; NEW ERA RACER =
  // raced Jan 1 2027 local; INQUISITOR = won on/after Jan 1 2027
  // local, no end.
  const COUNTRY_TIME_ZONE = {AD:'Europe/Andorra',AE:'Asia/Dubai',AF:'Asia/Kabul',AG:'America/Antigua',AI:'America/Anguilla',AL:'Europe/Tirane',AM:'Asia/Yerevan',AO:'Africa/Luanda',AQ:'Antarctica/McMurdo',AR:'America/Argentina/Buenos_Aires',AS:'Pacific/Pago_Pago',AT:'Europe/Vienna',AU:'Australia/Sydney',AW:'America/Aruba',AX:'Europe/Mariehamn',AZ:'Asia/Baku',BA:'Europe/Sarajevo',BB:'America/Barbados',BD:'Asia/Dhaka',BE:'Europe/Brussels',BF:'Africa/Ouagadougou',BG:'Europe/Sofia',BH:'Asia/Bahrain',BI:'Africa/Bujumbura',BJ:'Africa/Porto-Novo',BL:'America/St_Barthelemy',BM:'Atlantic/Bermuda',BN:'Asia/Brunei',BO:'America/La_Paz',BQ:'America/Kralendijk',BR:'America/Sao_Paulo',BS:'America/Nassau',BT:'Asia/Thimphu',BW:'Africa/Gaborone',BY:'Europe/Minsk',BZ:'America/Belize',CA:'America/Toronto',CC:'Indian/Cocos',CD:'Africa/Kinshasa',CF:'Africa/Bangui',CG:'Africa/Brazzaville',CH:'Europe/Zurich',CI:'Africa/Abidjan',CK:'Pacific/Rarotonga',CL:'America/Santiago',CM:'Africa/Douala',CN:'Asia/Shanghai',CO:'America/Bogota',CR:'America/Costa_Rica',CU:'America/Havana',CV:'Atlantic/Cape_Verde',CW:'America/Curacao',CX:'Indian/Christmas',CY:'Asia/Nicosia',CZ:'Europe/Prague',DE:'Europe/Berlin',DJ:'Africa/Djibouti',DK:'Europe/Copenhagen',DM:'America/Dominica',DO:'America/Santo_Domingo',DZ:'Africa/Algiers',EC:'America/Guayaquil',EE:'Europe/Tallinn',EG:'Africa/Cairo',EH:'Africa/El_Aaiun',ER:'Africa/Asmara',ES:'Europe/Madrid',ET:'Africa/Addis_Ababa',FI:'Europe/Helsinki',FJ:'Pacific/Fiji',FK:'Atlantic/Stanley',FM:'Pacific/Chuuk',FO:'Atlantic/Faroe',FR:'Europe/Paris',GA:'Africa/Libreville',GB:'Europe/London',GD:'America/Grenada',GE:'Asia/Tbilisi',GF:'America/Cayenne',GG:'Europe/Guernsey',GH:'Africa/Accra',GI:'Europe/Gibraltar',GL:'America/Nuuk',GM:'Africa/Banjul',GN:'Africa/Conakry',GP:'America/Guadeloupe',GQ:'Africa/Malabo',GR:'Europe/Athens',GS:'Atlantic/South_Georgia',GT:'America/Guatemala',GU:'Pacific/Guam',GW:'Africa/Bissau',GY:'America/Guyana',HK:'Asia/Hong_Kong',HN:'America/Tegucigalpa',HR:'Europe/Zagreb',HT:'America/Port-au-Prince',HU:'Europe/Budapest',ID:'Asia/Jakarta',IE:'Europe/Dublin',IL:'Asia/Jerusalem',IM:'Europe/Isle_of_Man',IN:'Asia/Kolkata',IO:'Indian/Chagos',IQ:'Asia/Baghdad',IR:'Asia/Tehran',IS:'Atlantic/Reykjavik',IT:'Europe/Rome',JE:'Europe/Jersey',JM:'America/Jamaica',JO:'Asia/Amman',JP:'Asia/Tokyo',KE:'Africa/Nairobi',KG:'Asia/Bishkek',KH:'Asia/Phnom_Penh',KI:'Pacific/Kiritimati',KM:'Indian/Comoro',KN:'America/St_Kitts',KP:'Asia/Pyongyang',KR:'Asia/Seoul',KW:'Asia/Kuwait',KY:'America/Cayman',KZ:'Asia/Almaty',LA:'Asia/Vientiane',LB:'Asia/Beirut',LC:'America/St_Lucia',LI:'Europe/Vaduz',LK:'Asia/Colombo',LR:'Africa/Monrovia',LS:'Africa/Maseru',LT:'Europe/Vilnius',LU:'Europe/Luxembourg',LV:'Europe/Riga',LY:'Africa/Tripoli',MA:'Africa/Casablanca',MC:'Europe/Monaco',MD:'Europe/Chisinau',ME:'Europe/Podgorica',MF:'America/Marigot',MG:'Indian/Antananarivo',MH:'Pacific/Majuro',MK:'Europe/Skopje',ML:'Africa/Bamako',MM:'Asia/Yangon',MN:'Asia/Ulaanbaatar',MO:'Asia/Macau',MP:'Pacific/Saipan',MQ:'America/Martinique',MR:'Africa/Nouakchott',MS:'America/Montserrat',MT:'Europe/Malta',MU:'Indian/Mauritius',MV:'Indian/Maldives',MW:'Africa/Blantyre',MX:'America/Mexico_City',MY:'Asia/Kuala_Lumpur',MZ:'Africa/Maputo',NA:'Africa/Windhoek',NC:'Pacific/Noumea',NE:'Africa/Niamey',NF:'Pacific/Norfolk',NG:'Africa/Lagos',NI:'America/Managua',NL:'Europe/Amsterdam',NO:'Europe/Oslo',NP:'Asia/Kathmandu',NR:'Pacific/Nauru',NU:'Pacific/Niue',NZ:'Pacific/Auckland',OM:'Asia/Muscat',PA:'America/Panama',PE:'America/Lima',PF:'Pacific/Tahiti',PG:'Pacific/Port_Moresby',PH:'Asia/Manila',PK:'Asia/Karachi',PL:'Europe/Warsaw',PM:'America/Miquelon',PN:'Pacific/Pitcairn',PR:'America/Puerto_Rico',PS:'Asia/Gaza',PT:'Europe/Lisbon',PW:'Pacific/Palau',PY:'America/Asuncion',QA:'Asia/Qatar',RE:'Indian/Reunion',RO:'Europe/Bucharest',RS:'Europe/Belgrade',RU:'Europe/Moscow',RW:'Africa/Kigali',SA:'Asia/Riyadh',SB:'Pacific/Guadalcanal',SC:'Indian/Mahe',SD:'Africa/Khartoum',SE:'Europe/Stockholm',SG:'Asia/Singapore',SH:'Atlantic/St_Helena',SI:'Europe/Ljubljana',SJ:'Arctic/Longyearbyen',SK:'Europe/Bratislava',SL:'Africa/Freetown',SM:'Europe/San_Marino',SN:'Africa/Dakar',SO:'Africa/Mogadishu',SR:'America/Paramaribo',SS:'Africa/Juba',ST:'Africa/Sao_Tome',SV:'America/El_Salvador',SX:'America/Lower_Princes',SY:'Asia/Damascus',SZ:'Africa/Mbabane',TC:'America/Grand_Turk',TD:'Africa/Ndjamena',TF:'Indian/Kerguelen',TG:'Africa/Lome',TH:'Asia/Bangkok',TJ:'Asia/Dushanbe',TK:'Pacific/Fakaofo',TL:'Asia/Dili',TM:'Asia/Ashgabat',TN:'Africa/Tunis',TO:'Pacific/Tongatapu',TR:'Europe/Istanbul',TT:'America/Port_of_Spain',TV:'Pacific/Funafuti',TW:'Asia/Taipei',TZ:'Africa/Dar_es_Salaam',UA:'Europe/Kyiv',UG:'Africa/Kampala',UM:'Pacific/Midway',US:'America/New_York',UY:'America/Montevideo',UZ:'Asia/Tashkent',VA:'Europe/Vatican',VC:'America/St_Vincent',VE:'America/Caracas',VG:'America/Tortola',VI:'America/St_Thomas',VN:'Asia/Ho_Chi_Minh',VU:'Pacific/Efate',WF:'Pacific/Wallis',WS:'Pacific/Apia',YE:'Asia/Aden',YT:'Indian/Mayotte',ZA:'Africa/Johannesburg',ZM:'Africa/Lusaka',ZW:'Africa/Harare'};
  const COUNTRY_NAME_ALIASES = {usa:'US','united states of america':'US',uk:'GB','great britain':'GB',england:'GB',scotland:'GB',wales:'GB',russia:'RU','south korea':'KR','korea':'KR','north korea':'KP',vietnam:'VN',iran:'IR',syria:'SY',laos:'LA',bolivia:'BO',venezuela:'VE',moldova:'MD',tanzania:'TZ',brunei:'BN',palestine:'PS','czech republic':'CZ',czechia:'CZ',macedonia:'MK','ivory coast':'CI',holland:'NL',turkiye:'TR',turkey:'TR'};
  let countryNameToCode = null;
  function countryCodeOf(identity) {
    const o = (identity && typeof identity === 'object') ? identity : { nationality: identity };
    let code = String(o.countryCode || o.country_code || '').trim().toUpperCase();
    if (COUNTRY_TIME_ZONE[code]) return code;
    const name = String(o.nationality || o.country || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!name) return '';
    if (COUNTRY_TIME_ZONE[name.toUpperCase()]) return name.toUpperCase();
    if (COUNTRY_NAME_ALIASES[name]) return COUNTRY_NAME_ALIASES[name];
    try {
      if (!countryNameToCode) {
        countryNameToCode = {};
        const dn = new Intl.DisplayNames(['en'], { type: 'region' });
        Object.keys(COUNTRY_TIME_ZONE).forEach(c => { try { countryNameToCode[String(dn.of(c)).toLowerCase()] = c; } catch (_) {} });
      }
      return countryNameToCode[name] || '';
    } catch (_) { return ''; }
  }
  function playerTimeZone(identity) {
    const code = countryCodeOf(identity);
    return code ? COUNTRY_TIME_ZONE[code] : 'UTC';
  }
  function localDateKey(ms, identity) {
    if (!ms) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: playerTimeZone(identity), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
      const v = {}; parts.forEach(p => { v[p.type] = p.value; });
      return v.year + '-' + v.month + '-' + v.day;
    } catch (_) { return new Date(ms).toISOString().slice(0, 10); }
  }
  function newEraRaceMs(race) {
    const v = race && race.finishedAt; // only finishedAt decides, never updatedAt
    const n = Number(v);
    if (Number.isFinite(n) && n > 1000000000000) return n;
    const parsed = Date.parse(v || '');
    return Number.isFinite(parsed) ? parsed : 0;
  }
  function raceIsWin(r, key) {
    if (!r) return false;
    if (typeof r.winner === 'boolean') return r.winner;
    const pos = String(r.pos != null && r.pos !== '' ? r.pos : (r.position != null ? r.position : '')).trim();
    if (pos === '1') return true;
    return Boolean(key) && String(r.winner || '').trim().toLowerCase() === key;
  }
  function newEraAchievementHit(id, races, key, identity) {
    const list = Array.isArray(races) ? races : [];
    if (id === 'new_era_racer') {
      return list.some(r => localDateKey(newEraRaceMs(r), identity) === '2027-01-01');
    }
    if (id === 'battle_world_conqueror') {
      return list.some(r => localDateKey(newEraRaceMs(r), identity) >= '2027-01-01' && raceIsWin(r, key));
    }
    return false;
  }
  function last2026AchievementHit(id, races, key, identity) {
    const list = Array.isArray(races) ? races : [];
    if (id === 'last_ride_2026') {
      return list.some(r => localDateKey(newEraRaceMs(r), identity) === '2026-12-31');
    }
    if (id === 'final_winner_2026') {
      return list.some(r => localDateKey(newEraRaceMs(r), identity) === '2026-12-31' && raceIsWin(r, key));
    }
    return false;
  }
  // A roster grant can never show before the player's own target date
  // arrives (known nationality = his zone; unknown = UTC). This removes
  // early/wrong grants like PUKISAN (Malaysia, still Dec 31) at display.
  function presenceBadgeTooEarly(id, identity, nowMs) {
    const target = (id === 'new_era_racer' || id === 'battle_world_conqueror') ? '2027-01-01'
      : ((id === 'last_ride_2026' || id === 'final_winner_2026') ? '2026-12-31' : '');
    if (!target) return false;
    return localDateKey(nowMs || Date.now(), identity) < target;
  }
  // [new-era-2027-pure:end]
  // [catalog-holder-gate-pure:start]
  // Catalog UNLOCKED BY uses the SAME too-early gate as the profile for
  // all four New Year badges. Identity: nationality/countryCode on the
  // roster entry itself, else driver_profiles.json by nick key, else
  // unknown = UTC. While driver_profiles is still loading, a holder with
  // no nationality on the entry stays hidden (never flash an early US
  // grant under the UTC fallback, then hide it). Filtering is display
  // only: roster/LEVEL data is untouched, so the holder appears intact
  // once his local target date arrives.
  const NEW_YEAR_BADGE_IDS = { new_era_racer: 1, battle_world_conqueror: 1, last_ride_2026: 1, final_winner_2026: 1 };
  function visibleAchievementHolders(def, profilesByKey, nowMs, profilesLoaded) {
    const entries = Object.entries((def && def.players) || {});
    const id = String((def && def.id) || '').toLowerCase();
    if (!NEW_YEAR_BADGE_IDS[id]) return entries;
    return entries.filter(([key, entry]) => {
      const own = (entry && typeof entry === 'object') ? entry : {};
      let identity = own;
      if (!countryCodeOf(own)) {
        const nickKey = String(own.nickname || key || '').trim().toLowerCase();
        const prof = (profilesByKey && (profilesByKey[String(key || '').trim().toLowerCase()] || profilesByKey[nickKey])) || null;
        if (!prof && !profilesLoaded) return false;
        identity = prof || {};
      }
      return !presenceBadgeTooEarly(id, identity, nowMs);
    });
  }
  // [catalog-holder-gate-pure:end]
  function mergeBuiltins(list) {
    const out = (Array.isArray(list) ? list : []).filter(d => !['wins_11','wins_33'].includes(String((d && d.id) || '').toLowerCase())); /* retired milestones (owner 2026-12-31) */
    const seen = new Set(out.map(d => String((d && d.id) || '').toLowerCase()));
    BUILTIN_MILESTONES.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    BUILTIN_NEW_ERA.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    BUILTIN_IMMORTAL.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    const modeBuiltins = (window.WotanSiteNav && window.WotanSiteNav.MODE_ACHIEVEMENTS) || [];
    modeBuiltins.forEach(m => {
      if (!seen.has(m.id)) out.push(Object.assign({}, m));
    });
    return out.map(canonicalNewYearDef)
      .filter(d => d && d.enabled !== false)
      .sort((a, b) => (Number(a.order || 99) - Number(b.order || 99)) || String(a.title || '').localeCompare(String(b.title || '')));
  }


  /* [ny26-face] External 2026 face = internal badge-2026 animation face
     (owner 2026-12-31): same composition/palette, deck 132x186 is exactly
     half of the 264x372 open card, so scale(2) in bv-ach3d matches it. */
  function ny26FaceMarkup(b, fallbackName) {
    const winner = String(b.id || '').toLowerCase() === 'final_winner_2026';
    const emblem = `<img class="bv-ny26-png" src="https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/${winner ? 'final_winner_2026.v20270101achpng3.png' : 'last_ride_2026.v20270101achpng4.png'}" alt="${esc(b.title)}">`;
    const deco = winner ? '<span class="bv-ny26-rays" aria-hidden="true"></span>'
      : '<span class="bv-ny26-road" aria-hidden="true"></span><span class="bv-ny26-checker" aria-hidden="true"></span>';
    const sub = winner ? 'THE LAST CHECKERED FLAG OF THE YEAR<br>31 . 12 . 2026'
      : 'ONE LAST RIDE THROUGH BAYVIEW<br>31 . 12 . 2026';
    return `<article class="bv-ach-card is-ny26${winner ? ' is-winner' : ''} is-tier-${achievementRarityOf(b).toLowerCase()}${seasonalClass(b)}" title="${esc(b.title + (b.subtitle ? ' \u2014 ' + b.subtitle : ''))}">
      ${deco}
      <div class="bv-ny26-inner">
        ${rarityChipHtml(b)}
        <div class="bv-ny26-emblem">${emblem}</div>
        <div class="bv-ny26-title">${esc(b.title)}</div>
        <div class="bv-ny26-rule"></div>
        <div class="bv-ny26-sub">${sub}</div>
        <div class="bv-ny26-footer">WOTAN RACE</div>
      </div>
    </article>`;
  }
  function cardHtml(def) {
    if (['last_ride_2026','final_winner_2026'].includes(String(def.id || '').toLowerCase())) return ny26FaceMarkup(def, 'RACER');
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
    return `<article class="bv-ach-card is-${esc(def.style || 'steel-blue')} is-tier-${achievementRarityOf(def).toLowerCase()}${seasonalClass(def)}" style="${vars}">
      <span class="bv-ach-slot" aria-hidden="true"></span>
      <div class="bv-ach-inner">
        ${bgHtml}${wmHtml}
        ${rarityChipHtml(def)}
        <div class="bv-ach-emblem">${emHtml}</div>
        <div class="bv-ach-title">${esc(def.title || 'ACHIEVEMENT')}</div>
        ${def.badgeLabel ? `<div class="bv-ach-pill">${esc(def.badgeLabel)}</div>` : ''}
        ${((def.metricValue || def.metricLabel) && String(def.metricValue || def.metricLabel).trim().toUpperCase() !== String(def.badgeLabel || '').trim().toUpperCase()) ? `<div class="bv-ach-metric">${esc(def.metricValue || def.metricLabel)}</div>` : ''}
      </div>
      <div class="bv-ach-footer">${esc(def.footer || 'WOTAN RACE')}</div>
      ${frHtml}
    </article>`;
  }

  /* VERTICAL TIER RANKING (owner correction 2026-12-31 02:58):
     7 horizontal rows stacked one over another, VALHALLA on top
     down to COMMON; cards of the tier side by side inside the row.
     Listing cards show the FULL face (tag + symbol + title +
     value, ACHTEXT1 owner 2027-01-01 04:37). Hover scales the
     tile (CSS transform, no reflow, no
     tooltip); click opens the details modal with
     name/tier/rule/holders. Data, holders and the rarity map are
     untouched. */
  /* ACHUNIQUE1 (owner 2027-01-01 04:24): UNIQUE row of its own at the
     TOP, above VALHALLA. Grouping is display-only via isSeasonalUnique;
     internal ACHIEVEMENT_RARITY / RANDOM weight of the 6 seasonal cards
     is untouched. */
  const TIER_ORDER = ['UNIQUE', 'VALHALLA', 'INFERNAL', 'CARBON', 'EPIC', 'RARE', 'UNCOMMON', 'COMMON'];
  /* SUB-TABS (owner 2026-12-31 04:52): BAYVIEW | CAR'ds — card
     achievements never mix with Bayview ones. CAR'ds = exactly the
     12 cards_* ids; SURVIVOR (Dead Invite) stays in BAYVIEW. */
  const CARD_ACH_IDS = new Set([
    'cards_5v5_10', 'cards_3v3_10', 'cards_1v1_10',
    'cards_5v5_5', 'cards_3v3_5', 'cards_1v1_5', 'cards_forge_5',
    'cards_5v5_1',
    'cards_3v3_1', 'cards_1v1_1', 'cards_forge_3', 'cards_forge_1'
  ]);
  /* 4 sub-tabs (owner 2026-12-31 04:54): BAYVIEW | CAR'ds |
     DEAD INVITE | KHANDESTINE — nothing mixed, each badge in
     exactly one tab. Correction 05:34: INQUISITOR OF THE NEW
     DYNASTY and NEW ERA RACER 2027 are NOT Khandestine, they
     belong to BAYVIEW; KHANDESTINE tab stays, empty for now. */
  const DEAD_ACH_IDS = new Set(['survivor_9x', 'survivor_7x', 'survivor_5x', 'survivor_3x', 'survivor_1x']);
  const KHAN_ACH_IDS = new Set([]);
  const TAB_HASH = { bayview: '', cards: '#cards', dead: '#dead-invite', khan: '#khandestine' };
  function tabFromHash() {
    const h = window.location.hash;
    return h === '#cards' ? 'cards' : h === '#dead-invite' ? 'dead' : h === '#khandestine' ? 'khan' : 'bayview';
  }
  function tabOfDef(def) {
    const id = String((def && def.id) || '').toLowerCase();
    return CARD_ACH_IDS.has(id) ? 'cards' : DEAD_ACH_IDS.has(id) ? 'dead' : KHAN_ACH_IDS.has(id) ? 'khan' : 'bayview';
  }
  let activeTab = tabFromHash();
  function syncSubtabs() {
    document.querySelectorAll('[data-ach-tab]').forEach(btn => {
      const on = btn.getAttribute('data-ach-tab') === activeTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setTab(tab, pushHash) {
    const next = TAB_HASH.hasOwnProperty(tab) ? tab : 'bayview';
    if (next === activeTab) { syncSubtabs(); return; }
    activeTab = next;
    closeDetail();
    syncSubtabs();
    if (pushHash) {
      try { history.replaceState(null, '', TAB_HASH[next] || (window.location.pathname + window.location.search)); } catch (_) {}
    }
    render();
  }
  let lastBoardHtml = '';
  let openDetailId = '';
  let lastTileEl = null;
  let openedViaKeyboard = false;

  function ny26ArtMarkup(b) {
    const winner = String(b.id || '').toLowerCase() === 'final_winner_2026';
    const emblem = `<img class="bv-ny26-png" src="https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/${winner ? 'final_winner_2026.v20270101achpng3.png' : 'last_ride_2026.v20270101achpng4.png'}" alt="${esc(b.title)}">`;
    const deco = winner ? '<span class="bv-ny26-rays" aria-hidden="true"></span>'
      : '<span class="bv-ny26-road" aria-hidden="true"></span><span class="bv-ny26-checker" aria-hidden="true"></span>';
    const sub = winner ? 'THE LAST CHECKERED FLAG OF THE YEAR<br>31 . 12 . 2026'
      : 'ONE LAST RIDE THROUGH BAYVIEW<br>31 . 12 . 2026';
    /* ACHTEXT1 (owner 2027-01-01 04:37): tile shows the FULL face,
       title + value included, exactly like ny26FaceMarkup. Nobody
       ordered text hidden/omitted on catalog tiles. */
    return `<article class="bv-ach-card is-ny26${winner ? ' is-winner' : ''} is-tier-${achievementRarityOf(b).toLowerCase()}${seasonalClass(b)}" aria-hidden="true">
      ${deco}
      <div class="bv-ny26-inner">
        ${rarityChipHtml(b)}
        <div class="bv-ny26-emblem">${emblem}</div>
        <div class="bv-ny26-title">${esc(b.title)}</div>
        <div class="bv-ny26-rule"></div>
        <div class="bv-ny26-sub">${sub}</div>
        <div class="bv-ny26-footer">WOTAN RACE</div>
      </div>
    </article>`;
  }

  // Listing card: FULL face, same as cardHtml / profile deck
  // (ACHTEXT1, owner 2027-01-01 04:37): rarity tag alone on top,
  // symbol/art in the middle untouched, title + value once as plain
  // text below (same badgeLabel/metric dedupe as cardHtml, e.g.
  // MILLIONAIRE shows $1,000,000 once), footer, no nickname.
  // Text is never hidden/omitted on a tile.
  function artCardHtml(def) {
    if (['last_ride_2026', 'final_winner_2026'].includes(String(def.id || '').toLowerCase())) return ny26ArtMarkup(def);
    const bgSrc = (def.bgImageKey && mediaCache[def.bgImageKey]) || def.bgImage || '';
    const emSrc = (def.imageKey && mediaCache[def.imageKey]) || def.image || '';
    const frSrc = (def.frameImageKey && mediaCache[def.frameImageKey]) || def.frameImage || '';
    const hasBg = Boolean(def.bgImageKey || def.bgImage);
    const hasEm = Boolean(def.imageKey || def.image);
    const bgHtml = hasBg ? `<img class="bv-ach-bg-img"${bgSrc ? ` src="${esc(bgSrc)}"` : ' style="display:none"'}${def.bgImageKey ? ` data-ach-media-key="${esc(def.bgImageKey)}"` : ''} alt="">` : '';
    const frHtml = (def.frameImageKey || def.frameImage) ? `<img class="bv-ach-frame-img"${frSrc ? ` src="${esc(frSrc)}"` : ' style="display:none"'}${def.frameImageKey ? ` data-ach-media-key="${esc(def.frameImageKey)}"` : ''} alt="">` : '';
    const emHtml = (hasEm && emSrc) ? `<img class="bv-ach-png" src="${esc(emSrc)}"${def.imageKey ? ` data-ach-media-key="${esc(def.imageKey)}"` : ''} alt="">` : `<span class="bv-ach-svg">${iconSvg(def.icon)}</span>`;
    const wmHtml = (hasBg || hasEm) ? '' : `<span class="bv-ach-watermark" aria-hidden="true">${iconSvg(def.icon)}</span>`;
    const vars = `--ach-bg:${esc(def.color || '#142a46')};--ach-accent:${esc(def.accent || '#60a5fa')};--ach-frame:${esc(def.frameColor || '#95aac0')};`;
    return `<article class="bv-ach-card is-${esc(def.style || 'steel-blue')} is-tier-${achievementRarityOf(def).toLowerCase()}${seasonalClass(def)}" style="${vars}" aria-hidden="true">
      <span class="bv-ach-slot" aria-hidden="true"></span>
      <div class="bv-ach-inner">
        ${bgHtml}${wmHtml}
        ${rarityChipHtml(def)}
        <div class="bv-ach-emblem">${emHtml}</div>
        <div class="bv-ach-title">${esc(def.title || 'ACHIEVEMENT')}</div>
        ${def.badgeLabel ? `<div class="bv-ach-pill">${esc(def.badgeLabel)}</div>` : ''}
        ${((def.metricValue || def.metricLabel) && String(def.metricValue || def.metricLabel).trim().toUpperCase() !== String(def.badgeLabel || '').trim().toUpperCase()) ? `<div class="bv-ach-metric">${esc(def.metricValue || def.metricLabel)}</div>` : ''}
      </div>
      <div class="bv-ach-footer">${esc(def.footer || 'WOTAN RACE')}</div>
      ${frHtml}
    </article>`;
  }

  function holdersInfo(def) {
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
    } else if (IMMORTAL_IDS[String(def.id || '').toLowerCase()]) {
      const names = immortalHolders(String(def.id).toLowerCase());
      holderCount = names.length;
      holders = names.slice(0, 8);
    } else {
      const entries = visibleAchievementHolders(def, driverProfilesByKey, Date.now(), driverProfilesLoaded)
        .map(([, p]) => p);
      holderCount = entries.length;
      holders = entries.slice(0, 8).map(p => String((p && p.nickname) || '')).filter(Boolean);
    }
    return { minWins, isMs, holders, holderCount };
  }

  function detailHtml(def) {
    const { minWins, isMs, holders, holderCount } = holdersInfo(def);
    const tier = isSeasonalUnique(def) ? 'UNIQUE' : achievementRarityOf(def);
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
    return `<div class="achc-stage"><div class="achc-scale">${cardHtml(def)}</div></div>
      <div class="achc-meta">
        <div class="achc-badges">
          <span class="achc-tag achc-rarity is-${tier.toLowerCase()}">${tier}</span>
          <span class="achc-meta-text">${isMs ? 'WIN MILESTONE' : 'EVENT HONOR'}</span>
          <span class="achc-meta-text">${esc(def.badgeLabel || def.id.toUpperCase())}</span>
        </div>
        <h2>${esc(def.title)}</h2>
        <p>${desc}</p>
        <div class="achc-chip-grid">
          <div class="achc-chip" style="--chip-accent:${accent}"><span>UNLOCK RULE</span><strong>${isMs ? `${minWins}+ Bayview Wins` : (IMMORTAL_IDS[String(def.id || '').toLowerCase()] ? 'Soul Harvest' : 'Official Event Roster')}</strong></div>
          <div class="achc-chip" style="--chip-accent:${accent}"><span>CURRENT HOLDERS</span><strong>${holderCount.toLocaleString()} ${holderCount === 1 ? 'Driver' : 'Drivers'}</strong></div>
          <div class="achc-chip" style="--chip-accent:${accent}"><span>STACKABLE</span><strong>${isMs ? 'YES // Auto-Sync' : 'Permanent Honor'}</strong></div>
        </div>
        ${holdersHtml}
      </div>`;
  }


  /* NYFX1 (owner 2027-01-01 09:21): New Year effect restored in the
     catalog detail too — original fireworks/year/eye/audio inside the
     standard UNIQUE card face, lazy on hover/pointerdown/click of a
     New Year tile only. Closing the detail stops everything. */
  const NY_FX_YEAR = { last_ride_2026: 2026, final_winner_2026: 2026, xmas_2026: 2026, xmas_winner: 2026, new_era_racer: 2027, battle_world_conqueror: 2027 };
  let nyFxPromise = null;
  let nyFxActiveId = '';
  function ensureNewYearFx() {
    if (window.WotanNewYearFx && !window.WotanNewYearFx.__vitalStub) return Promise.resolve(window.WotanNewYearFx);
    if (nyFxPromise) return nyFxPromise;
    nyFxPromise = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = '/widgets/new-year-fx.v20270102profcenter2.js?v=v20270102profcenter2';
      s.onload = () => {
        try {
          window.WotanNewYearFx.configure({ assets: {
            audio: '/widgets/new-year-audio.js?v=20261231frameaudio1',
            badge2026Js: '/widgets/badge-2026.v20270102profcenter2.js?v=v20270102profcenter2',
            badge2026Css: '/widgets/badge-2026.v20270102profcenter2.css?v=v20270102profcenter2',
            badge2027Js: '/widgets/badge-2027.v20270102profcenter2.js?v=v20270102profcenter2',
            badge2027Css: '/widgets/badge-2027.v20270102profcenter2.css?v=v20270102profcenter2'
          } });
        } catch (_) {}
        resolve(window.WotanNewYearFx || null);
      };
      s.onerror = () => { nyFxPromise = null; resolve(null); };
      document.head.appendChild(s);
    });
    return nyFxPromise;
  }
  function stopNewYearFx(reason) {
    nyFxActiveId = '';
    try { if (window.WotanNewYearFx && window.WotanNewYearFx.close) window.WotanNewYearFx.close(reason || 'api'); } catch (_) {}
  }
  function nyFxGesture(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const tile = t.closest('[data-ach-id]');
    if (!tile || !NY_FX_YEAR[String(tile.getAttribute('data-ach-id') || '').toLowerCase()]) return;
    ensureNewYearFx().then(fx => { if (fx && fx.preload) fx.preload(); });
  }
  document.addEventListener('pointerover', nyFxGesture, true);
  document.addEventListener('pointerdown', nyFxGesture, true);

  function openDetail(id, tileEl, viaKeyboard) {
    const def = defs.find(d => String(d.id).toLowerCase() === String(id).toLowerCase());
    const wrap = document.getElementById('achcDetail');
    const body = document.getElementById('achcDetailBody');
    if (!def || !wrap || !body) return;
    openDetailId = String(def.id);
    lastTileEl = tileEl || null;
    openedViaKeyboard = Boolean(viaKeyboard);
    stopNewYearFx('replaced');
    body.innerHTML = detailHtml(def);
    wrap.hidden = false;
    const closeBtn = wrap.querySelector('.achc-detail-close');
    if (closeBtn) closeBtn.focus();
    const nyYear = NY_FX_YEAR[String(def.id || '').toLowerCase()];
    if (nyYear) {
      nyFxActiveId = String(def.id);
      ensureNewYearFx().then(fx => {
        if (!fx || nyFxActiveId !== String(def.id) || wrap.hidden) return;
        const play = () => {
          if (nyFxActiveId !== String(def.id) || wrap.hidden) return;
          const mount = body.querySelector('.achc-scale .bv-ach-card');
          if (!mount) return;
          try {
            fx.play({ badge: def, year: nyYear, mount, inCard: true,
              onClose: info => {
                if (nyFxActiveId !== String(def.id)) return;
                nyFxActiveId = '';
                if (info && info.reason !== 'api' && info.reason !== 'replaced') closeDetail();
              } });
          } catch (_) {}
        };
        if (fx.preload) fx.preload().then(play); else play();
      });
    }
  }

  function closeDetail() {
    const wrap = document.getElementById('achcDetail');
    if (!wrap || wrap.hidden) return;
    stopNewYearFx('api');
    wrap.hidden = true;
    openDetailId = '';
    if (openedViaKeyboard && lastTileEl && document.contains(lastTileEl)) lastTileEl.focus({ preventScroll: true });
    lastTileEl = null;
  }

  function render() {
    const listEl = document.getElementById('achcList');
    if (!listEl || !defs.length) return;
    const byTier = {};
    TIER_ORDER.forEach(t => { byTier[t] = []; });
    defs.forEach(def => {
      if (tabOfDef(def) !== activeTab) return;
      byTier[isSeasonalUnique(def) ? 'UNIQUE' : achievementRarityOf(def)].push(def);
    });
    const html = TIER_ORDER.filter(tier => byTier[tier].length).map(tier => {
      const tiles = byTier[tier].map(def =>
        `<button type="button" class="achc-tile" data-ach-id="${esc(def.id)}" aria-label="${esc(def.title)} — ${isSeasonalUnique(def) ? 'UNIQUE' : tier}. Open details">${artCardHtml(def)}</button>`
      ).join('');
      return `<section class="achc-row is-${tier.toLowerCase()}" aria-label="${tier}">
        <h2 class="achc-row-head">${tier}</h2>
        <div class="achc-row-cards">${tiles}</div>
      </section>`;
    }).join('');
    // Identical board = no DOM swap, so a data refresh never kills hover.
    if (html !== lastBoardHtml) {
      lastBoardHtml = html;
      listEl.innerHTML = html;
    }
    if (openDetailId && !nyFxActiveId) {
      const def = defs.find(d => String(d.id) === openDetailId);
      const body = document.getElementById('achcDetailBody');
      if (def && body) body.innerHTML = detailHtml(def);
    }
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
    syncSubtabs();
    document.querySelectorAll('[data-ach-tab]').forEach(btn => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-ach-tab'), true));
    });
    window.addEventListener('hashchange', () => {
      setTab(tabFromHash(), false);
    });
    const boardEl = document.getElementById('achcList');
    if (boardEl) {
      boardEl.addEventListener('click', ev => {
        const tile = ev.target.closest ? ev.target.closest('[data-ach-id]') : null;
        if (tile) openDetail(tile.getAttribute('data-ach-id'), tile, ev.detail === 0);
      });
    }
    const detailEl = document.getElementById('achcDetail');
    if (detailEl) {
      detailEl.addEventListener('click', ev => {
        if (ev.target.closest && ev.target.closest('[data-achc-close]')) closeDetail();
      });
    }
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') closeDetail();
    });
    try {
      const cached = JSON.parse(localStorage.getItem(ACH_CACHE_KEY) || '{}');
      if (cached && Array.isArray(cached.definitions)) {
        defs = mergeBuiltins(window.WotanNickAlias ? window.WotanNickAlias.mergeAchievements(cached.definitions) : cached.definitions);
        render();
      }
    } catch (_) {}


    // Load overall.json + static achievements.json + live Apps Script in parallel
    const overallTask = fetch(TRACKER_OVERALL + '?_=' + Math.floor(Date.now() / 60000))
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d && Array.isArray(d.ranking)) { ranking = window.WotanNickAlias ? window.WotanNickAlias.mergeRanking(d.ranking) : d.ranking; render(); } })
      .catch(() => {});

    const profilesTask = fetch('../data/driver_profiles.json?_=' + Math.floor(Date.now() / 60000))
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const raw = (d && d.profiles && typeof d.profiles === 'object') ? d.profiles : {};
        const canon = window.WotanNickAlias && window.WotanNickAlias.mergeProfiles
          ? window.WotanNickAlias.mergeProfiles(raw) : raw;
        const byKey = {};
        Object.keys(canon || {}).forEach(k => {
          const prof = canon[k];
          if (!prof || typeof prof !== 'object') return;
          // Last-good: a known nationality is never blanked by a later
          // partial profile without one.
          const prev = byKey[String(k).trim().toLowerCase()];
          if (prev && countryCodeOf(prev) && !countryCodeOf(prof)) return;
          byKey[String(k).trim().toLowerCase()] = prof;
          const nick = String(prof.nickname || '').trim().toLowerCase();
          if (nick && !(byKey[nick] && countryCodeOf(byKey[nick]) && !countryCodeOf(prof))) byKey[nick] = prof;
        });
        driverProfilesByKey = byKey;
      }).catch(() => {})
      .then(() => { driverProfilesLoaded = true; render(); });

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

    const soulTask = api
      ? fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'getSoulCollectorState' }) })
          .then(r => (r.ok ? r.json() : null))
          .then(state => {
            if (!state || state.ok === false) return;
            const harvests = [].concat(
              Array.isArray(state.harvests) ? state.harvests : [],
              state.harvestThisCycle ? [state.harvestThisCycle] : [],
              (!Array.isArray(state.harvests) && state.harvest) ? [state.harvest] : []);
            if (!harvests.length && soulHarvests.length) return; /* last-good */
            soulHarvests = harvests;
            try { localStorage.setItem('bv-soul-harvests-v1', JSON.stringify(harvests)); } catch (_) {}
            render();
          }).catch(() => {})
      : Promise.resolve();

    await Promise.all([staticTask, overallTask, profilesTask, soulTask]);
    hydrateMedia();
    await Promise.all([liveTask, modeTask]);
  }

  init();
})();
