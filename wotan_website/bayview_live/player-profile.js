(function () {
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  let provider = null;
  let social = null;
  let socialLoaded = false;
  let currentName = '';
  let activeTab = 'overview';
  let profileRefreshTimer = 0;
  let profileRecords = null;
  let profileRaceMode = 'latest';
  let selectedProfileCar = '';
  let countryCarRankingsPromise = null;
  let achievementsData = null;
  let achTabBadges = [];
  let achTabName = '';
  let achDeckBadges = [];
  let achDeckName = '';
  let achievementsPromise = null;
  let excommData = null;
  let excommPromise = null;
  // DOOMBOT excommunicado showcase: exactly these 3 banned drivers are shown
  // ONLY in the DOOMBOT table and in the profile opened from it. They stay
  // banned/censored in the scoreboard filter and absent from every ranking.
  const DOOMBOT_EXCOM_NAMES = new Set(['krawella', 'mista__nugz', 'dom_tore']);
  // RESET AFTER EXCOMMUNICADO (Wotan order, 2026-12-29): Antao's ban was
  // lifted after reanalysis, but as a grave punishment he returns with
  // literally 0 wins. Everything he raced before resetAtMs is wiped from
  // his own profile (wins, times, history, skulls, DOOM season). Every
  // other driver's listings stay exactly as published, with the wins
  // redistributed from him staying redistributed. The only pre-reset
  // records kept are his 10 best win times: listed in the profile BEST 10
  // and in the car/country 10 BEST TIMES, each marked EXCOMMUNICADO,
  // until new wins/times replace them. Seed mirrors `resets` in
  // /data/excommunicado.json so first paint is already correct.
  const RESET_DRIVERS_SEED = [{
    label: 'Antao', exact: ['Antao', 'antao'], resetAtMs: 1798535982000,
    nationality: 'Ukraine', countryCode: 'ua',
    bestTimes: [
      {"id": "race-1798524740197-1k1cw", "number": 7305, "finishedAt": 1798524740197, "time": "1:09.68", "car": "Nissan 240SX"},
      {"id": "race-1798524043215-2hl1c", "number": 7301, "finishedAt": 1798524043215, "time": "1:09.85", "car": "Nissan 240SX"},
      {"id": "race-1798525424402-rfgj7", "number": 7309, "finishedAt": 1798525424402, "time": "1:09.87", "car": "Nissan 240SX"},
      {"id": "race-1798526107495-gjv2i", "number": 7311, "finishedAt": 1798526107495, "time": "1:09.95", "car": "Nissan 240SX"},
      {"id": "race-1798525585374-ogtpz", "number": 7310, "finishedAt": 1798525585374, "time": "1:09.98", "car": "Nissan 240SX"},
      {"id": "race-1798524217712-66v37", "number": 7302, "finishedAt": 1798524217712, "time": "1:10.11", "car": "Nissan 240SX"},
      {"id": "race-1798523361446-z2rn4", "number": 7300, "finishedAt": 1798523361446, "time": "1:10.12", "car": "Nissan 240SX"},
      {"id": "race-1798524916268-92xv4", "number": 7306, "finishedAt": 1798524916268, "time": "1:10.30", "car": "Nissan 240SX"},
      {"id": "race-1797759434800-hobxp", "number": 2936, "finishedAt": 1797759434800, "time": "1:10.32", "car": ""},
      {"id": "race-1798522840971-213eg", "number": 7298, "finishedAt": 1798522840971, "time": "1:10.34", "car": "Nissan 240SX"}
    ],
    carBestTimes: [
      { car: 'Nissan 240SX', time: '1:09.68' },
      { car: 'Toyota Corolla AE86', time: '1:07.70' },
    ],
    countryBestTime: { time: '1:07.70', car: 'Toyota Corolla AE86' },
  }];
  function resetDriverFor(name) {
    const lower = String(name || '').trim().toLowerCase();
    if (!lower) return null;
    const fetched = (excommData && Array.isArray(excommData.resets)) ? excommData.resets : [];
    for (const r of fetched.concat(RESET_DRIVERS_SEED)) {
      if (!r) continue;
      const names = [r.label].concat(Array.isArray(r.exact) ? r.exact : []);
      if (names.some(n => String(n || '').trim().toLowerCase() === lower)) return r;
    }
    return null;
  }
  function wipeResetProfileRecords(name, data) {
    const reset = resetDriverFor(name);
    if (!reset || !data || typeof data !== 'object') return data;
    const resetAt = Number(reset.resetAtMs || 0);
    // A profile regenerated after the reset only contains post-reset races
    // (the archive stays censored for the pre-reset era), so trust it.
    if (resetAt > 0 && Number(data.updatedAt || 0) >= resetAt) return data;
    return {
      ...data,
      recordedRaces: 0, totalRaces: 0, wins: 0, doomSeasonWins: 0,
      podiums: 0, bestTime: '', goldSkulls: 0, silverSkulls: 0, bronzeSkulls: 0,
      totalBountyValue: 0, totalPrize: '$0', lastRaceNumber: 0, lastRaceId: '',
      lastPlayedAt: 0, lastObservedCar: '', cars: [], recentRaces: [], latest: [],
      best: [], carStats: [], resetAtMs: resetAt,
    };
  }
  // Merge marked pre-reset best-time rows into a 10 BEST TIMES list. A real
  // post-reset row for the same driver replaces the marked one once it is
  // at least as fast; faster new times from anyone push the marked row
  // down and eventually out of the top 10.
  function mergeResetTimeRows(rows, markedRows) {
    let out = (Array.isArray(rows) ? rows : []).slice();
    (markedRows || []).forEach(marked => {
      const key = String(marked.nickname || '').trim().toLowerCase();
      const existing = out.find(r => String(r.nickname || r.winner || '').trim().toLowerCase() === key);
      if (existing && timeMs(existing.time) && timeMs(existing.time) <= timeMs(marked.time)) return;
      out = out.filter(r => String(r.nickname || r.winner || '').trim().toLowerCase() !== key);
      out.push(marked);
    });
    return out.sort((a, b) => (timeMs(a.time) || 1e12) - (timeMs(b.time) || 1e12)).slice(0, 10);
  }
  function resetCarMarkedRows(model) {
    const marked = [];
    const fetched = (excommData && Array.isArray(excommData.resets)) ? excommData.resets : [];
    const seen = new Set();
    fetched.concat(RESET_DRIVERS_SEED).forEach(r => {
      if (!r || seen.has(String(r.label || '').toLowerCase())) return;
      seen.add(String(r.label || '').toLowerCase());
      (Array.isArray(r.carBestTimes) ? r.carBestTimes : []).forEach(entry => {
        if (entry && String(entry.car || '').trim().toLowerCase() === String(model || '').trim().toLowerCase()) {
          marked.push({
            nickname: r.label, time: entry.time, wins: 0,
            country: r.nationality || '', countryCode: r.countryCode || '',
            excommunicadoReset: true,
          });
        }
      });
    });
    return marked;
  }
  function resetCountryMarkedRows(country) {
    const marked = [];
    const fetched = (excommData && Array.isArray(excommData.resets)) ? excommData.resets : [];
    const seen = new Set();
    fetched.concat(RESET_DRIVERS_SEED).forEach(r => {
      if (!r || seen.has(String(r.label || '').toLowerCase())) return;
      seen.add(String(r.label || '').toLowerCase());
      if (r.countryBestTime && String(r.nationality || '').trim().toLowerCase() === String(country || '').trim().toLowerCase()) {
        marked.push({
          nickname: r.label, time: r.countryBestTime.time, car: r.countryBestTime.car || '',
          wins: 0, excommunicadoReset: true,
        });
      }
    });
    return marked;
  }
  // Drop stale pre-reset rows from MOST WINS lists: a reset driver's wins
  // there can never exceed his current (post-reset) overall wins.
  function filterResetWinsRows(rows) {
    const ranking = (provider && provider.getData && provider.getData().ranking) || [];
    return (Array.isArray(rows) ? rows : []).filter(row => {
      const reset = resetDriverFor(row && (row.nickname || row.winner));
      if (!reset) return true;
      const current = ranking.find(r => String(r.winner || '').trim().toLowerCase() === String(reset.label || '').trim().toLowerCase());
      return Number(row.wins || 0) <= Number(current && current.wins || 0);
    });
  }

  let doombotExcomData = null;
  let doombotExcomPromise = null;
  let continentalData = null;
  let continentalPromise = null;
  let khanData = null;
  let khanPromise = null;
  let doomData = null;
  let doomPromise = null;
  let playerCarsData = null;
  let playerCarsPromise = null;
  let garageUploadFeedback = { slot: '', type: '', text: '' };
  let renderTabRef = async () => {};
  let claimedSet = null;
  let claimedPromise = null;
  const CLAIMED_CACHE_KEY = 'wotan_bv_claimed_drivers_v1';
  const ACH_CACHE_KEY = 'wotan_bv_ach_cache_v2';
  const EXCOMM_CACHE_KEY = 'wotan_bv_excomm_v2';
  const CONT_CACHE_KEY = 'wotan_bv_cont_v1';
  const KHAN_CACHE_KEY = 'wotan_bv_khan_v1';
  const DOOM_CACHE_KEY = 'wotan_bv_doom_v1';
  const ACH_MEDIA_CACHE_KEY = 'wotan_bv_ach_media_v1';
  const REG_CACHE_TTL_MS = 10 * 60 * 1000;
  function readJsonCache(k) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) { return null; }
  }
  function writeJsonCache(k, val) {
    try { localStorage.setItem(k, JSON.stringify(val)); } catch (_) {}
  }
  function hydrateInstantCaches() {
    const c = readJsonCache(CLAIMED_CACHE_KEY);
    if (c && Array.isArray(c.claimed)) {
      claimedSet = new Set(c.claimed.map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
    }
    const a = readJsonCache(ACH_CACHE_KEY);
    if (a && Array.isArray(a.definitions)) {
      achievementsData = { definitions: a.definitions, seeded: Boolean(a.seeded), updatedAt: a.updatedAt || '', _loadedAt: Number(a.at || 0) };
    }
    const ex = readJsonCache(EXCOMM_CACHE_KEY);
    if (ex && Array.isArray(ex.rules)) {
      excommData = { rules: ex.rules, nicknames: Array.isArray(ex.nicknames) ? ex.nicknames : [], resets: Array.isArray(ex.resets) ? ex.resets : [], _loadedAt: Number(ex.at || 0) };
    }
    const co = readJsonCache(CONT_CACHE_KEY);
    if (co && co.players && typeof co.players === 'object') {
      continentalData = { players: co.players, _loadedAt: Number(co.at || 0) };
    }
    const kh = readJsonCache(KHAN_CACHE_KEY);
    if (kh && kh.players && typeof kh.players === 'object') {
      khanData = { players: kh.players, _loadedAt: Number(kh.at || 0) };
    }
    const dm = readJsonCache(DOOM_CACHE_KEY);
    if (dm && dm.players && typeof dm.players === 'object') {
      doomData = {
        players: dm.players,
        infernals: (dm.infernals && typeof dm.infernals === 'object') ? dm.infernals : {},
        valhallas: (dm.valhallas && typeof dm.valhallas === 'object') ? dm.valhallas : {},
        harvests: Array.isArray(dm.harvests) ? dm.harvests : [],
        _loadedAt: Number(dm.at || 0),
      };
    }
  }
  hydrateInstantCaches();
  // [badgekeep-pure:start]
  // Last-good union helpers (badgekeep1): a partial/empty/late source
  // never erases a badge, profile field or country that is already
  // known. Removal only happens on an explicit, complete signal; none
  // of the current payloads carry one, so merges here only ever add.
  function badgeKeepKey(n) { return String(n || '').trim().toLowerCase(); }
  function mergeVerifiedNames(current, verifiedNames, claimedNames) {
    const out = new Set();
    (current || []).forEach(n => { const k = badgeKeepKey(n); if (k) out.add(k); });
    if (!Array.isArray(verifiedNames) || !Array.isArray(claimedNames)) return out;
    const claimed = new Set(claimedNames.map(badgeKeepKey).filter(Boolean));
    verifiedNames.forEach(n => {
      const k = badgeKeepKey(n);
      if (k && claimed.has(k)) out.add(k);
    });
    return out;
  }
  function isDiscordSourceProfile(p) {
    const s = String((p && p.source) || '').trim().toUpperCase();
    return s === 'DISCORD' || s.startsWith('DISCORD_REG_');
  }
  function hasChangeCountryTrigger(p) {
    if (!p || typeof p !== 'object') return false;
    if (p.changeCountry === true || p.countryChange === true) return true;
    const trig = String(p.countryChangeTrigger || p.changeCountryTrigger || '').trim().toUpperCase();
    return trig === 'CHANGE COUNTRY';
  }
  function mergeProfileRecord(current, next) {
    if (!current || typeof current !== 'object') return next;
    if (!next || typeof next !== 'object') return current;
    const curTs = Date.parse(String(current.updatedAt || '')) || 0;
    const nextTs = Date.parse(String(next.updatedAt || '')) || 0;
    const curDiscord = isDiscordSourceProfile(current);
    const nextDiscord = isDiscordSourceProfile(next);
    const incomingWins = nextTs > curTs || (nextTs === curTs && (nextDiscord || !curDiscord));
    const merged = Object.assign({}, current);
    Object.keys(next).forEach(k => {
      const v = next[k];
      const empty = v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length);
      if (empty) return; // a partial record never blanks a known field
      if (incomingWins || merged[k] === '' || merged[k] === null || merged[k] === undefined) merged[k] = v;
    });
    // Country lock (owner rule 2026-12-30): once a country is known it
    // never changes from a partial/old source. It only changes with the
    // player's explicit CHANGE COUNTRY trigger, or when a DISCORD
    // registration record corrects a non-DISCORD claim (Kix_34:
    // Ukraine/DISCORD must win over Dominica from an in-game chat claim).
    const knownCountry = String(current.nationality || '').trim();
    const nextCountry = String(next.nationality || '').trim();
    if (knownCountry && nextCountry && knownCountry.toLowerCase() !== nextCountry.toLowerCase()
        && !hasChangeCountryTrigger(next) && !(nextDiscord && !curDiscord)) {
      merged.nationality = current.nationality;
      if (current.countryCode) merged.countryCode = current.countryCode;
      else delete merged.countryCode;
    }
    if (nextCountry && (hasChangeCountryTrigger(next) || (nextDiscord && !curDiscord))) {
      merged.nationality = next.nationality;
      if (next.countryCode) merged.countryCode = next.countryCode;
    }
    if (nextDiscord && !curDiscord) {
      merged.source = next.source;
      if (next.discordId) merged.discordId = next.discordId;
      if (next.discordHandle) merged.discordHandle = next.discordHandle;
    }
    // A DISCORD registration identity is never downgraded by a claim.
    if (curDiscord && !nextDiscord) {
      merged.source = current.source;
      if (current.discordId) merged.discordId = current.discordId;
      if (current.discordHandle) merged.discordHandle = current.discordHandle;
    }
    if (current.nickname && !merged.nickname) merged.nickname = current.nickname;
    merged.updatedAt = nextTs > curTs ? next.updatedAt : current.updatedAt;
    return merged;
  }
  // [badgekeep-pure:end]
  const VERIFIED_SEED_SET = new Set(['1nfernal','_mono','_toxicvenom_','ali_reigns','amroo_9','anxietyandyou','driffer','el_yahir','firebitek','flyzzz','fsavage972','gimjeongeun','hisokarb','hitoribocchi','itzlordbull','j0gr','jayctrs','kailee','kaishir0u','kh0nshu','kicr3b0s','kire','kix_34','metelow','mrrebel','nastyanismo','negggyyy','nocci_magadavo','noi','santana','scandalouz','scharnhorst','sealicuh','shakespear','skadi','suzuna tsuzuri','toninot','u2br-jackson','wangan_emperor','wotan_race','zinci']);
  const VERIFIED_CACHE_KEY = 'wotan_bv_verified_drivers_v1';
  // Seed + last-good cache paint the seal on the first frame; the live
  // answer only ever adds names (badgekeep1), so the header seal can
  // never appear and then vanish on a tab switch or reopen.
  let liveVerifiedSet = new Set(VERIFIED_SEED_SET);
  try {
    const cachedVerified = JSON.parse(localStorage.getItem(VERIFIED_CACHE_KEY) || 'null');
    if (Array.isArray(cachedVerified)) cachedVerified.forEach(n => { const k = badgeKeepKey(n); if (k) liveVerifiedSet.add(k); });
  } catch (_) {}
  let verifiedSettled = false;
  const verifiedReadyPromise = Promise.all([
    fetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers').then(r => r.ok ? r.json() : null).catch(() => null),
    apiUrl() ? fetch(apiUrl() + '?action=claimedDrivers').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null)
  ]).then(([ver, cl]) => {
    verifiedSettled = true;
    if (!ver || !cl || !Array.isArray(cl.claimed) || !Array.isArray(ver.nicknames)) return;
    liveVerifiedSet = mergeVerifiedNames(liveVerifiedSet,
      window.WotanNickAlias ? window.WotanNickAlias.mergeNameList(ver.nicknames) : ver.nicknames,
      window.WotanNickAlias ? window.WotanNickAlias.mergeNameList(cl.claimed) : cl.claimed);
    try { if (liveVerifiedSet.size) localStorage.setItem(VERIFIED_CACHE_KEY, JSON.stringify(Array.from(liveVerifiedSet))); } catch (_) {}
    document.dispatchEvent(new CustomEvent('wotan-verified-loaded'));
  }).catch(() => { verifiedSettled = true; });
  const COLD_SEED = {"excomm":{"rules":[{"id":"madkilla","label":"mad_killa","exact":["madkilla","mad_killa","madkilla_yt","killa_mad","mad_123_kill"],"required_groups":[["\\bmad(?:d)?\\b","^mad","mad$"],["\\bkill(?:a|ah|er|z|s)?\\b","(?<!s)killa?(?:er|z|s)?"]],"compound_pairs":[["mad","kill"]],"category":"cheater","goldMultiplier":1},{"id":"tulipsniper","label":"TulipSniper","exact":["tulipsniper","tulipsn1per","tulip_sniper","tulip_sn1per","tulip sniper","tulip sn1per","snipertulip","sn1pertulip","tulipsniper_yt","tulip_sniper_br","tulip1sniper"],"required_groups":[["\\btul[i1l]p(?:s|z)?\\b","tul[i1l]p"],["\\bsn[i1l]p(?:er|3r|ah|a|z|s)?\\b","sn[i1l]p(?:er|3r|a|z|s)?"]],"compound_pairs":[["tulip","snip"],["snip","tulip"]],"category":"cheater","goldMultiplier":1},{"id":"ezragebait","label":"ezragebait","exact":["ezragebait","ez_ragebait","ezrage_bait","ez_rage_bait","ezrageba1t","ezrageb8","ragebait","rage_bait","rageba1t","rageb8","ragebait_ez","ezragebait_yt","ezragebait_br","ez_rage","ezrage"],"required_groups":[["\\brage\\b","r[a4@]g[e3]"],["\\bb[a4@][i1l]t\\b","b[a4@][i1l]t","b8"]],"compound_pairs":[["rage","bait"],["bait","rage"],["ez","rage"]],"category":"cheater","goldMultiplier":1},{"id":"auto_domtore","label":"DOM_TORE","exact":["DOM_TORE","domtore"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":2},{"id":"auto_domt0re","label":"DOM_T0RE","exact":["DOM_T0RE","domt0re"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":2},{"id":"auto_yourdoomt0re","label":"Your_DOOM_T0RE","exact":["Your_DOOM_T0RE","yourdoomt0re"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":2},{"id":"auto_zorayz","label":"Zorayz","exact":["Zorayz","zorayz"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":1},{"id":"auto_mistanugz","label":"Mista__Nugz","exact":["Mista__Nugz","mistanugz"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":3},{"id":"auto_drakkarus","label":"Drakkarus","exact":["Drakkarus","drakkarus"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":2},{"id":"auto_krawella","label":"krawella","exact":["krawella"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":1,"effectiveFromMs":1798476650349},{"id":"auto_sonofagun","label":"Sonofagun","exact":["Sonofagun","sonofagun"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":1,"effectiveFromMs":1798492687790},{"id":"auto_treav0r8507","label":"treav0r8507","exact":["treav0r8507"],"required_groups":[],"compound_pairs":[],"category":"cheater","goldMultiplier":3,"effectiveFromMs":1798527559000}],"nicknames":[]},"claimed":["1312k","1deyan2deisyan","1nfernal","2226","4ndre","_mono","_toxicsmoke_","_toxicvenom_","aasdadsd","ali_reigns","amroo_9","animosity-","antao","anxietyandyou","billy510","blooddamon","btwsm","checkpilot4989","cupsey","don_glug_glug","driffer","el_yahir","f2q2","firebitek","flyzzz","fozer","fsavage972","ghostweed","gimjeongeun","grifon","gt0","hayoss","heenoi","hisokarb","hitman366","hitoribocchi","itzlordbull","j0gr","jasmine_j2k","jayctrs","jeff091506","jon4h","jonta12","jontaa","jose006","k1r","kailee","kaishir0u","kh0nshu","kicr3b0s","kire","kix_34","metelow","mrrebel","nastyanismo","naxitoelbroko","negggyyy","nixyjuppie","nmos","nocci_magadavo","noi","nyvi","perigonw","prabro","r34ct","rickandm0rty","roadrunnermf","rokta","rycooper","sadf","santana","satuu","scandalouz","scharnhorst","sealicuh","senpairakku","shakespear","shirakamifubuki","silverwolf999","skadi","smokeracer3601","smokev2","st0ney","strycandrew","stuart_little","suzuna tsuzuri","tenssi","tequilafestival","test","test4","tiohsonic","toninot","tr herosper","u2br-jackson","v0id","v0id_","venon_systempro","viltrumite","vorcaro","vullnerali","vulnerali","wangan_emperor","wotan__race","wotan_race","xakatonix711","xarelltoo","xthegrezzo","yuurei","zero","zev3","zinci"]};
  if (!excommData) excommData = { rules: COLD_SEED.excomm.rules, nicknames: COLD_SEED.excomm.nicknames, resets: [], _loadedAt: 0 };
  if (!claimedSet) claimedSet = new Set(COLD_SEED.claimed);
  if (!continentalData) continentalData = { players: {}, _loadedAt: 0 };
  if (!khanData) khanData = { players: {}, _loadedAt: 0 };
  if (!doomData) doomData = { players: {}, infernals: {}, valhallas: {}, harvests: [], _loadedAt: 0 };
  let openToken = 0;
  const TRACKER_RAW_BASE = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER';
  const RECORDS_TTL_MS = 60000;
  const SOCIAL_TTL_MS = 90000;
  const MEDIA_TTL_MS = 600000;
  const recordsCache = new Map();
  const recordsInFlight = new Map();
  const slugFallbackCache = new Map();
  const socialCache = new Map();
  /* FEATURED flash fix (owner 2026-12-31 02:40): featured ids persist
     per nick so the deck paints FEATURED on the first render, never a
     RANDOM frame while profileSocial is still in flight. [] stored =
     known to have no featured (random paints direct). */
  const FEATURED_ACH_STORE_KEY = 'bv-featured-ach-v1';
  function knownFeaturedIds(name) {
    try {
      const store = JSON.parse(localStorage.getItem(FEATURED_ACH_STORE_KEY) || '{}');
      const v = store && store[String(name || '').trim().toLowerCase()];
      return Array.isArray(v) ? v.slice(0, 3) : null;
    } catch (_) { return null; }
  }
  function rememberFeaturedIds(name, ids) {
    if (!Array.isArray(ids)) return;
    try {
      const store = JSON.parse(localStorage.getItem(FEATURED_ACH_STORE_KEY) || '{}') || {};
      store[String(name || '').trim().toLowerCase()] = ids.slice(0, 3);
      localStorage.setItem(FEATURED_ACH_STORE_KEY, JSON.stringify(store));
    } catch (_) {}
  }
  const socialInFlight = new Map();
  const mediaCache = new Map();
  const mediaInFlight = new Map();
  (function hydrateAchMediaCache() {
    const m = readJsonCache(ACH_MEDIA_CACHE_KEY);
    if (!m || !m.items || typeof m.items !== 'object') return;
    const now = Date.now();
    Object.keys(m.items).forEach(k => {
      const v = m.items[k];
      if (k && typeof v === 'string' && v.startsWith('data:image/')) {
        mediaCache.set(k, { at: Number(m.at || now), value: v });
      }
    });
  })();

  function sha1Hex(str) {
    const bytes = new TextEncoder().encode(String(str || ''));
    const len = bytes.length, bitLen = len * 8;
    const padded = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(padded);
    buf.set(bytes); buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padded - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(padded - 4, bitLen >>> 0, false);
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Uint32Array(80);
    const rotl = (n, s) => (n << s) | (n >>> (32 - s));
    for (let i = 0; i < padded; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
      for (let j = 16; j < 80; j++) w[j] = rotl(w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let j = 0; j < 80; j++) {
        let f, k;
        if (j < 20) { f = (b & c) | ((~b) & d); k = 0x5a827999; }
        else if (j < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (j < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const t = (rotl(a, 5) + f + e + k + w[j]) >>> 0;
        e = d; d = c; c = rotl(b, 30) >>> 0; b = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    return [h0, h1, h2, h3, h4].map(v => v.toString(16).padStart(8, '0')).join('');
  }
  function trackerSlug(name) {
    const raw = String(name || '');
    const clean = raw.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x00-\x7F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown-driver';
    return clean.slice(0, 56) + '-' + sha1Hex(raw.toLowerCase()).slice(0, 8);
  }
  function peekRecords(name) {
    const e = recordsCache.get(String(name || '').trim().toLowerCase());
    return e ? e.data : null;
  }
  /* Declared aliases: fetch each alias driver record and merge by
     race identity (recentRaces dedupe by id, wins baseline dedupe).
     Raw history entries keep their original winner field. */
  async function mergeAliasDriverRecords(name, primary) {
    const alias = window.WotanNickAlias;
    if (!alias || !alias.isDeclared(name)) return primary;
    const names = alias.namesFor(name);
    const records = [];
    if (primary) records.push(primary);
    const have = new Set(records.map(r => String(r.nickname || '').trim().toLowerCase()));
    await Promise.all(names.filter(n => !have.has(n.toLowerCase())).map(async n => {
      try {
        const slug = trackerSlug(n);
        const res = await fetch(TRACKER_RAW_BASE + '/drivers/' + slug + '/profile.json');
        if (res.ok) { const d = await res.json(); if (d) records.push(d); }
      } catch (_) {}
    }));
    return records.length > 1 ? alias.mergeDriverRecords(records, name) : primary;
  }
  function loadFastRecords(name, forceFresh) {
    const clean = String(name || '').trim();
    const key = clean.toLowerCase();
    if (!key) return Promise.resolve(null);
    const cached = recordsCache.get(key);
    if (!forceFresh && cached && (Date.now() - cached.at) < RECORDS_TTL_MS) return Promise.resolve(cached.data);
    if (!forceFresh && recordsInFlight.has(key)) return recordsInFlight.get(key);
    const task = (async () => {
      try {
        await loadExcommunicado(false).catch(() => null);
        if (isDoombotExcomName(clean)) {
          const drv = await loadDoombotExcomDriver(clean).catch(() => null);
          if (drv) {
            const data = excomProfileRecords(drv);
            recordsCache.set(key, { at: Date.now(), data });
            return data;
          }
        }
        const slug = slugFallbackCache.get(key) || trackerSlug(clean);
        const url = TRACKER_RAW_BASE + '/drivers/' + slug + '/profile.json' + (forceFresh ? '?_=' + Date.now() : '');
        const res = await fetch(url, { cache: forceFresh ? 'no-store' : 'default' });
        let data = res.ok ? await res.json() : null;
        if (!data && provider && provider.loadPlayerRecords) {
          data = await provider.loadPlayerRecords(clean);
          if (data && data.slug) slugFallbackCache.set(key, String(data.slug));
        }
        data = await mergeAliasDriverRecords(clean, data);
        data = wipeResetProfileRecords(clean, data);
        if (data) recordsCache.set(key, { at: Date.now(), data });
        return data || (cached ? wipeResetProfileRecords(clean, cached.data) : null);
      } catch (_) {
        if (provider && provider.loadPlayerRecords) {
          try {
            const fb = wipeResetProfileRecords(clean, await provider.loadPlayerRecords(clean));
            if (fb) { recordsCache.set(key, { at: Date.now(), data: fb }); return fb; }
          } catch (__) {}
        }
        return cached ? cached.data : null;
      } finally {
        recordsInFlight.delete(key);
      }
    })();
    if (!forceFresh) recordsInFlight.set(key, task);
    return task;
  }

  function loadCountryCarRankings() {
    if (!countryCarRankingsPromise) {
      const url = new URL('/data/country_car_rankings.json', window.location.href);
      url.searchParams.set('_', String(Date.now()));
      countryCarRankingsPromise = fetch(url, { cache:'no-store' }).then(response => {
        if (!response.ok) throw new Error('Country and car rankings unavailable.');
        return response.json();
      }).catch(error => { countryCarRankingsPromise = null; throw error; });
    }
    return countryCarRankingsPromise;
  }

  function authState() { return window.WotanApp && window.WotanApp.getVaultState ? window.WotanApp.getVaultState() : {}; }

  // FRIENDS (owner order 2026-12-30): visible "+ ADD FRIEND" button in
  // the driver identity (rides with the persistent banner to every tab).
  // Relation is server state (Apps Script Friendships sheet), resolved
  // from the session nickname server-side. States: guest (sign in),
  // none (+ ADD FRIEND), outgoing (REQUEST SENT / cancel), incoming
  // (ACCEPT REQUEST / DECLINE), friends (FRIENDS / remove), self (none).
  let friendState = { forName: '', relation: 'guest', busy: false, error: '' };
  // Server exceptions (Apps Script lock/sheet races) must never reach the
  // screen raw or in Portuguese: transient errors retry, then a short
  // English message. Real English validation errors stay visible.
  function isTransientServerError(msg) {
    return /server error|exception|tempo limite|bloqueio|j\u00e1 existe|ja existe|already exists|lock|timeout|timed out|SERVER_BUSY|SERVER_ERROR/i.test(String(msg || ''));
  }
  function cleanFriendError(msg, fallback) {
    const raw = String(msg || '').trim();
    if (!raw || isTransientServerError(raw)) return fallback || 'Friends unavailable right now. Try again.';
    return raw;
  }
  async function friendPostWithRetry(payload) {
    let last = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await new Promise(r => window.setTimeout(r, attempt === 1 ? 600 : 1500));
      try {
        last = await window.WotanApp.apiPostAction(payload);
      } catch (err) {
        last = { ok: false, error: (err && err.message) || 'Friends unavailable right now. Try again.' };
        if (!isTransientServerError(last.error) && !/fetch|network|did not respond/i.test(last.error)) return last;
        continue;
      }
      if (!last || last.ok || last.authRequired || last.relation) return last;
      if (!isTransientServerError(last.error)) return last;
    }
    return last;
  }
  function friendSelfKey() {
    const st = authState();
    const nick = String((st && st.user && (st.user.nickname || st.user.displayNick)) || '').trim();
    return nick && nick.indexOf('@') === -1 ? (window.WotanNickAlias ? window.WotanNickAlias.canonicalKey(nick) : nick.toLowerCase()) : '';
  }
  function renderFriendActionHtml(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return '';
    if (social && social.isOwner) return '';
    if (friendSelfKey() && friendSelfKey() === key) return '';
    const st = authState();
    const logged = Boolean(st && st.sessionToken);
    const rel = friendState.forName === key ? friendState.relation : (logged ? 'loading' : 'guest');
    if (rel === 'self') return '';
    const busy = friendState.forName === key && friendState.busy;
    const dis = busy ? ' disabled' : '';
    let buttons = '';
    if (rel === 'guest') {
      buttons = `<button type="button" class="bv-friend-btn is-add" data-friend-action="login">+ ADD FRIEND</button>`;
    } else if (rel === 'loading') {
      buttons = `<button type="button" class="bv-friend-btn is-add" data-friend-action="send" disabled>+ ADD FRIEND</button>`;
    } else if (rel === 'outgoing') {
      buttons = `<span class="bv-friend-state">REQUEST SENT</span><button type="button" class="bv-friend-btn is-cancel" data-friend-action="cancel"${dis}>CANCEL REQUEST</button>`;
    } else if (rel === 'incoming') {
      buttons = `<button type="button" class="bv-friend-btn is-accept" data-friend-action="accept"${dis}>ACCEPT REQUEST</button><button type="button" class="bv-friend-btn is-decline" data-friend-action="decline"${dis}>DECLINE</button>`;
    } else if (rel === 'friends') {
      buttons = `<span class="bv-friend-state is-friends">FRIENDS</span><button type="button" class="bv-friend-btn is-remove" data-friend-action="remove"${dis}>REMOVE</button>`;
    } else {
      buttons = `<button type="button" class="bv-friend-btn is-add" data-friend-action="send"${dis}>+ ADD FRIEND</button>`;
    }
    const err = friendState.forName === key && friendState.error
      ? `<span class="bv-friend-error" role="status">${esc(cleanFriendError(friendState.error))}</span>` : '';
    return `<div class="bv-friend-action" data-friend-action-wrap>${buttons}${err}</div>`;
  }
  function updateFriendActionDom(scopeEl) {
    const wrap = scopeEl && scopeEl.querySelector('[data-friend-action-wrap]');
    if (!wrap) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = renderFriendActionHtml(currentName);
    const next = tmp.querySelector('[data-friend-action-wrap]');
    if (next) wrap.replaceWith(next); else wrap.remove();
  }
  function getRaceList(name) {
    if (!provider) return [];
    const key = String(name || '').trim().toLowerCase();
    const unique = new Map();
    const normalizeTimeGap = (rawTimeInput, rawGapInput, winnerTime) => {
      const rawTime = String(rawTimeInput || '').trim();
      const rawGap = String(rawGapInput || '').trim();
      const gapMatch = rawTime.match(/^\+\s*(\d+(?:\.\d+)?)$/);
      let time = rawTime;
      if (gapMatch && winnerTime && timeMs(winnerTime)) {
        const absMs = timeMs(winnerTime) + Math.round(Number(gapMatch[1]) * 1000);
        const mins = Math.floor(absMs / 60000);
        const secs = ((absMs % 60000) / 1000).toFixed(2).padStart(5, '0');
        time = `${mins}:${secs}`;
      }
      return { time, gap: gapMatch ? rawTime : rawGap };
    };
    const addItem = (item) => {
      if (!item || !item.id) return;
      const prev = unique.get(item.id);
      if (!prev) {
        unique.set(item.id, item);
        return;
      }
      unique.set(item.id, {
        id: prev.id,
        number: prev.number && prev.number !== '—' ? prev.number : item.number,
        finishedAt: prev.finishedAt || item.finishedAt,
        pos: prev.pos || item.pos,
        time: (prev.time && !String(prev.time).startsWith('+')) ? prev.time : (item.time || prev.time),
        gap: prev.gap || item.gap,
        car: String(prev.car || item.car || '').trim(),
        carSource: ((prev.carSource === 'race' || item.carSource === 'race') && String(prev.car || item.car || '').trim()) ? 'race' : '',
        winner: Boolean(prev.winner || item.winner),
        winnerTime: prev.winnerTime || item.winnerTime,
        silverSkullEarned: Boolean(prev.silverSkullEarned || item.silverSkullEarned),
        goldSkullEarned: Boolean(prev.goldSkullEarned || item.goldSkullEarned),
        goldSkullCount: Math.max(Number(prev.goldSkullCount || 0), Number(item.goldSkullCount || 0)) || 1,
      });
    };
    if (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key) {
      const recSources = []
        .concat(Array.isArray(profileRecords.recentRaces) ? profileRecords.recentRaces : [])
        .concat(Array.isArray(profileRecords.latest) ? profileRecords.latest : []);
      recSources.forEach(r => {
        if (!r) return;
        const id = String(r.id || (r.raceNumber || r.number ? 'num:' + (r.raceNumber || r.number) : r.finishedAt || ''));
        if (!id) return;
        const pos = String(r.pos != null && r.pos !== '' ? r.pos : (r.position != null ? r.position : '')).trim();
        const isWin = typeof r.winner === 'boolean'
          ? r.winner
          : (pos === '1' || (typeof r.winner === 'string' && r.winner.trim().toLowerCase() === key));
        const wt = String(r.winnerTime || '').trim();
        const tg = normalizeTimeGap(r.time || (isWin ? wt : ''), r.gap, wt);
        const obsCar = String(r.carSource || '').toLowerCase() === 'race' ? String(r.car || '').trim() : '';
        addItem({
          id,
          number: r.number || r.raceNumber || '—',
          finishedAt: r.finishedAt || r.updatedAt || '',
          pos: pos || (isWin ? '1' : ''),
          time: tg.time,
          gap: isWin ? '' : tg.gap,
          car: obsCar,
          carSource: obsCar ? 'race' : '',
          winner: isWin,
          winnerTime: wt,
          silverSkullEarned: Boolean(r.silverSkullEarned),
          goldSkullEarned: Boolean(r.goldSkullEarned),
          goldSkullCount: Math.max(1, Number(r.goldSkullCount) || 1),
        });
      });
    }
    const data = provider.getData() || {};
    const all = [].concat(data.recentRaces || [], data.races || [], provider.getArchive() || [], data.lastRace ? [data.lastRace] : []);
    all.forEach(race => {
      if (!race || race.final === false) return;
      const players = Array.isArray(race.players) ? race.players : [];
      const player = players.find(p => String((p && (p.name || p.nickname || p.winner || p.driver)) || '').trim().toLowerCase() === key);
      const isWinner = String(race.winner || '').trim().toLowerCase() === key;
      if (!player && !isWinner) return;
      const id = String(race.id || (race.raceNumber ? 'num:' + race.raceNumber : race.finishedAt || race.updatedAt || ''));
      if (!id) return;
      const pos = player ? String(player.pos || '') : '1';
      const wt = String(race.winnerTime || '').trim();
      const rawTime = player && player.time ? String(player.time).trim() : (isWinner ? wt : '');
      const tg = normalizeTimeGap(rawTime, player && player.gap ? String(player.gap) : '', wt);
      const v2Car = String((player && player.car) || '').trim();
      addItem({
        id,
        number: race.raceNumber || race.number || '—',
        finishedAt: race.finishedAt || race.updatedAt || '',
        pos,
        time: tg.time,
        gap: isWinner ? '' : tg.gap,
        car: v2Car,
        carSource: v2Car ? 'race' : '',
        winner: isWinner,
        winnerTime: wt,
        silverSkullEarned: Boolean(player && player.silverSkullEarned),
        goldSkullEarned: Boolean(player && player.goldSkullEarned),
        goldSkullCount: Math.max(1, Number(player && player.goldSkullCount) || 1),
      });
    });
    const resetDrv = resetDriverFor(name);
    const allRaces = Array.from(unique.values());
    const visibleRaces = resetDrv
      ? allRaces.filter(r => epoch(r.finishedAt) >= Number(resetDrv.resetAtMs || 0))
      : allRaces;
    return visibleRaces.sort((a,b) => epoch(b.finishedAt)-epoch(a.finishedAt) || Number(b.number || 0)-Number(a.number || 0));
  }
  function shortCarLabel(car) {
    const raw = String(car || '').trim();
    if (!raw) return '';
    const map = {
      'acura integra type-r': 'Integra R',
      'acura integra type r': 'Integra R',
      'acura rsx type-s': 'RSX-S',
      'acura rsx type s': 'RSX-S',
      'ford focus zx3': 'Focus ZX3',
      'ford mustang gt': 'Mustang GT',
      'honda civic si': 'Civic Si',
      'honda s2000': 'S2000',
      'hyundai tiburon gt': 'Tiburon GT',
      'lexus is 300': 'IS 300',
      'mazda mx-5 miata': 'Miata',
      'mitsubishi 3000gt vr-4': '3000GT',
      'mitsubishi eclipse gsx': 'Eclipse GSX',
      'mitsubishi lancer es': 'Lancer ES',
      'mitsubishi lancer evolution viii': 'Evo VIII',
      'nissan 240sx': '240SX',
      'nissan 350z': '350Z',
      'nissan sentra se-r spec-v': 'Sentra SE-R',
      'nissan skyline gt-r r34': 'Skyline R34',
      'nissan skyline gt-r': 'Skyline R34',
      'peugeot 106': '106',
      'peugeot 206': '206',
      'subaru impreza 2.5 rs': 'Impreza RS',
      'subaru impreza wrx sti': 'WRX STi',
      'toyota celica gt-s': 'Celica GT-S',
      'toyota corolla ae86': 'Corolla AE86',
      'toyota corolla': 'Corolla AE86',
      'toyota supra': 'Supra',
      'vauxhall / opel corsa': 'Opel Corsa',
      'vauxhall corsa': 'Opel Corsa',
      'volkswagen golf gti': 'Golf GTI',
    };
    const hit = map[raw.toLowerCase()];
    if (hit) return hit;
    return raw.replace(/^(Acura|Audi|Cadillac|Dodge|Ford|Honda|Hummer|Hyundai|Infiniti|Lexus|Lincoln|Mazda|Mitsubishi|Nissan|Peugeot|Pontiac|Subaru|Toyota|Vauxhall|Volkswagen)\s+/i, '');
  }
  function buildDynamicCarBreakdown(races) {
    const map = new Map();
    const backendUpdated = Number(profileRecords && profileRecords.updatedAt || 0);
    const hasBackendStats = Boolean(profileRecords && Array.isArray(profileRecords.carStats) && profileRecords.carStats.length);
    const backendRaceIds = new Set();
    if (hasBackendStats && profileRecords) {
      [].concat(profileRecords.recentRaces || [], profileRecords.latest || []).forEach(r => {
        if (r && r.id) backendRaceIds.add(String(r.id));
      });
      profileRecords.carStats.forEach(cs => {
        const car = String(cs && cs.car || '').trim();
        if (!car) return;
        const ms = timeMs(cs.bestTime);
        map.set(car.toLowerCase(), {
          car,
          shortCar: shortCarLabel(car),
          wins: Math.max(0, Number(cs.wins) || 0),
          races: Math.max(0, Number(cs.races) || 0),
          bestTime: String(cs.bestTime || ''),
          bestMs: ms,
          lastUsedAt: Number(cs.lastUsedAt) || 0,
        });
      });
    }
    let hasObserved = false;
    (Array.isArray(races) ? races : []).forEach(r => {
      const car = String(r && r.carSource || '').toLowerCase() === 'race' ? String(r.car || '').trim() : '';
      if (!car) return;
      hasObserved = true;
      const rTs = epoch(r.finishedAt);
      if (hasBackendStats && (backendRaceIds.has(String(r.id || '')) || (backendUpdated > 0 && rTs > 0 && rTs <= backendUpdated))) {
        return;
      }
      const key = car.toLowerCase();
      const entry = map.get(key) || {
        car,
        shortCar: shortCarLabel(car),
        wins: 0,
        races: 0,
        bestTime: '',
        bestMs: 0,
        lastUsedAt: 0,
      };
      entry.races += 1;
      if (r.winner) entry.wins += 1;
      if (rTs > entry.lastUsedAt) entry.lastUsedAt = rTs;
      const ms = r.winner ? timeMs(r.time) : 0;
      if (ms > 0 && (!entry.bestMs || ms < entry.bestMs)) {
        entry.bestMs = ms;
        entry.bestTime = String(r.time || '');
      }
      map.set(key, entry);
    });
    const list = Array.from(map.values()).sort((a, b) => (b.wins - a.wins) || (b.races - a.races) || (b.lastUsedAt - a.lastUsedAt) || a.car.localeCompare(b.car));
    const latestRaceCar = ((Array.isArray(races) ? races : []).find(r => r && String(r.carSource || '').toLowerCase() === 'race' && r.car) || {}).car || '';
    return { list, hasObserved: hasObserved || list.some(item => item.races > 0), latestRaceCar };
  }
  function epoch(value) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 1000000000000) return n;
    const parsed = Date.parse(value || '');
    return Number.isFinite(parsed) ? parsed : 0;
  }
  function timeMs(value) {
    const match = String(value || '').trim().match(/^(\d+):(\d+(?:\.\d+)?)$/);
    if (match) return Number(match[1]) * 60000 + Number(match[2]) * 1000;
    const sec = String(value || '').trim().match(/^(\d+(?:\.\d+)?)$/);
    return sec ? Number(sec[1]) * 1000 : 0;
  }
  function avgTimePerDay(name, sourceRaces) {
    const days = new Map();
    (Array.isArray(sourceRaces) ? sourceRaces : getRaceList(name)).forEach(race => {
      const ms = timeMs(race.time);
      const at = epoch(race.finishedAt);
      if (!ms || !at) return;
      const day = new Date(at).toISOString().slice(0,10);
      days.set(day,(days.get(day)||0)+ms);
    });
    if (!days.size) return '—';
    const avg = Array.from(days.values()).reduce((sum,n)=>sum+n,0)/days.size;
    const minutes = Math.floor(avg/60000), seconds = Math.round((avg%60000)/1000);
    return `${minutes}m ${String(seconds).padStart(2,'0')}s`;
  }
  function storeMedia(map) {
    if (!map || typeof map !== 'object') return;
    const now = Date.now();
    let achDirty = false;
    Object.keys(map).forEach(k => {
      if (!k || !map[k]) return;
      mediaCache.set(k, { at: now, value: map[k] });
      if (k.startsWith('ach_') && typeof map[k] === 'string' && map[k].length < 220000) achDirty = true;
    });
    if (achDirty) {
      const items = {};
      mediaCache.forEach((entry, k) => {
        if (k.startsWith('ach_') && entry && typeof entry.value === 'string' && entry.value.length < 220000) {
          items[k] = entry.value;
        }
      });
      writeJsonCache(ACH_MEDIA_CACHE_KEY, { at: now, items });
    }
  }
  function mediaUrl(keys) {
    const wanted = Array.from(new Set((Array.isArray(keys) ? keys : []).filter(Boolean))).slice(0, 12);
    if (!wanted.length) return Promise.resolve({});
    const now = Date.now(), out = {}, missing = [];
    wanted.forEach(k => { const h = mediaCache.get(k); if (h && (now - h.at) < MEDIA_TTL_MS) out[k] = h.value; else missing.push(k); });
    if (!missing.length) return Promise.resolve(out);
    const rk = missing.slice().sort().join(',');
    let req = mediaInFlight.get(rk);
    if (!req) {
      req = fetch(apiUrl() + '?action=magazineMedia&keys=' + encodeURIComponent(missing.join(',')), { cache: 'default' })
        .then(r => r.json()).then(d => { const m = (d && d.media) || {}; storeMedia(m); return m; })
        .catch(() => ({})).finally(() => { mediaInFlight.delete(rk); });
      mediaInFlight.set(rk, req);
    }
    return req.then(m => Object.assign({}, out, m));
  }
  // [new-year-guard-pure:start]
  // Last-good union for achievement definitions: a partial/seeded payload
  // (same def count but emptied roster, or a missing def) must never make
  // a displayed badge disappear. Incoming fields win per def, players are
  // unioned per def (incoming per-player override wins), defs only in the
  // previous payload are retained. Intentional removals therefore do not
  // propagate through this path - that is the owner's last-good rule.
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
    new_era_racer: { title: 'NEW ERA RACER 2027', subtitle: 'NEW ERA 2027 // 01 JAN LOOP' },
    battle_world_conqueror: { title: 'INQUISITOR OF THE NEW DYNASTY 2027', subtitle: 'NEW DYNASTY 2027 // FIRST WIN OF THE DYNASTY' },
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
  function loadAchievements(forceFresh) {
    if (achievementsData && !forceFresh && (Date.now() - (achievementsData._loadedAt || 0)) < 60000) {
      return Promise.resolve(achievementsData);
    }
    if (achievementsPromise && !forceFresh) return achievementsPromise;
    const api = apiUrl();
    const fallbackUrl = new URL('/data/achievements.json', window.location.href);
    fallbackUrl.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const fetchLive = api
      ? fetch(api + '?action=achievements' + (forceFresh ? '&_=' + Date.now() : ''), { cache: forceFresh ? 'no-store' : 'default' })
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);
    const baseFetch = fetchLive.then(live => {
      if (live && live.ok && live.seeded && Array.isArray(live.definitions)) {
        const now = Date.now();
        const mergedLive = mergeAchievementDefinitions(achievementsData && achievementsData.definitions, live.definitions);
        achievementsData = { definitions: mergedLive, seeded: true, updatedAt: live.updatedAt || '', _loadedAt: now };
        writeJsonCache(ACH_CACHE_KEY, { at: now, seeded: true, updatedAt: live.updatedAt || '', definitions: mergedLive });
        return achievementsData;
      }
      return fetch(fallbackUrl, { cache: forceFresh ? 'no-store' : 'default' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          if (d && Array.isArray(d.definitions)) {
            const now = Date.now();
            const mergedStatic = mergeAchievementDefinitions(achievementsData && achievementsData.definitions, d.definitions);
            achievementsData = { definitions: mergedStatic, seeded: false, updatedAt: d.updatedAt || '', _loadedAt: now };
            writeJsonCache(ACH_CACHE_KEY, { at: now, seeded: false, updatedAt: d.updatedAt || '', definitions: mergedStatic });
            return achievementsData;
          }
          return achievementsData || { definitions: [], _loadedAt: Date.now() };
        })
        .catch(() => achievementsData || { definitions: [], _loadedAt: Date.now() });
    });
    const req = Promise.all([
      baseFetch,
      api ? fetch(api + '?action=battleCardsData').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null),
      api ? fetch(api + '?action=deadInviteData').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null),
    ]).then(([achRes, bcRes, diRes]) => {
      if (bcRes && bcRes.stats) window.__wotanModeBattleStats = bcRes.stats;
      if (diRes && diRes.stats) window.__wotanModeDeadStats = diRes.stats;
      return achRes;
    }).finally(() => {
      if (achievementsPromise === req) achievementsPromise = null;
    });
    achievementsPromise = req;
    return req;
  }

  /* DAMNED-SOUL:BEGIN
     Collected victim = DAMNED SOUL (owner order 2026-12-30): white
     achievement + pale/dead profile, generic for ANY harvested player.
     Source of truth is the recorded harvest (backend
     getSoulCollectorState harvests[] collector/target/targetWins, same
     source as the main-wins transfer overlay). Names always come from
     the harvest, never hardcoded. No harvest for that player = profile
     exactly as before. Instant paint seeds from the shared
     bv-soul-harvests-v1 cache (written by mainwins1 / here) and from
     doom.json harvests; once the backend answers, ONLY its list counts.
     Backend is read-only here: nothing is collected or written. */
  let soulHarvests = null;
  let soulHarvestsFromBackend = false;
  let soulHarvestsAt = 0;
  let soulHarvestsPromise = null;
  let soulInfernals = null;
  let soulCycleTotalRaces = 0;
  try {
    const seedHarvests = JSON.parse(localStorage.getItem('bv-soul-harvests-v1') || 'null');
    if (Array.isArray(seedHarvests)) soulHarvests = seedHarvests;
    const seedInfernals = JSON.parse(localStorage.getItem('bv-soul-infernals-v1') || 'null');
    if (seedInfernals && typeof seedInfernals === 'object') soulInfernals = seedInfernals;
  } catch (_) {}
  function normalizeSoulHarvests(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach(h => {
      if (!h || typeof h !== 'object') return;
      const collector = String(h.collectorDisplay || h.collector || '').trim();
      const target = String(h.targetDisplay || h.target || '').trim();
      if (!collector || !target) return;
      if (collector.toLowerCase() === target.toLowerCase()) return;
      const cycle = Number(h.cycle) > 0 ? Math.floor(Number(h.cycle)) : 1;
      const dedupe = cycle + '|' + collector.toLowerCase() + '|' + target.toLowerCase();
      if (seen.has(dedupe)) return;
      seen.add(dedupe);
      const winsRaw = [h.trophiesAbsorbed, h.absorbedTrophies, h.targetTrophies, h.targetWins, h.targetDoomSeasonWins, h.winsFrozen]
        .map(Number).find(n => Number.isFinite(n) && n > 0);
      out.push({
        collector, target, cycle,
        targetWins: winsRaw ? Math.floor(winsRaw) : 0,
        totalRacesAtCollect: Math.max(0, Number(h.totalRacesAtCollect || h.collectRace || 0)),
        collectedAt: String(h.collectedAt || h.at || '').trim(),
      });
    });
    return out;
  }
  function soulHarvestPool(harvests) {
    if (Array.isArray(harvests)) return harvests;
    if (soulHarvestsFromBackend) return soulHarvests || [];
    return [].concat(soulHarvests || [], (doomData && Array.isArray(doomData.harvests)) ? doomData.harvests : []);
  }
  function damnedHarvestFor(name, harvests) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return null;
    const mine = normalizeSoulHarvests(soulHarvestPool(harvests)).filter(h => h.target.toLowerCase() === key);
    if (!mine.length) return null;
    mine.sort((a, b) => (b.cycle - a.cycle) || String(b.collectedAt).localeCompare(String(a.collectedAt)));
    return mine[0];
  }
  /* DOOM-UNTIL-CYCLE-END (owner order 2026-12-30): the collector of a
     recorded harvest stays DOOM (license + status) until the cycle
     reaches its end - totalRaces >= cycle * 10,000 (10,000 in cycle 1).
     Only then does INFERNAL (license + status) switch on, by itself.
     The red INFERNAL souls-captured banner bar is kept either way.
     Generic for ANY collector; names always from the harvest / backend
     infernals, never hardcoded. A sealed harvest from an earlier cycle
     is INFERNAL already, even while a new cycle is running. */
  function collectorHarvestsFor(name, harvests) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return [];
    return normalizeSoulHarvests(soulHarvestPool(harvests))
      .filter(h => h.collector.toLowerCase() === key)
      .sort((a, b) => (a.cycle - b.cycle) || String(a.collectedAt).localeCompare(String(b.collectedAt)));
  }
  function normalizeSoulInfernals(raw) {
    const out = {};
    const add = (nick, info) => {
      const n = String(nick || '').trim();
      if (n) out[n.toLowerCase()] = (info && typeof info === 'object') ? info : { nickname: n };
    };
    if (Array.isArray(raw)) raw.forEach(x => {
      if (typeof x === 'string') add(x);
      else if (x && typeof x === 'object') add(x.nickname || x.name || x.collector || x.display, x);
    });
    else if (raw && typeof raw === 'object') Object.entries(raw).forEach(([k, v]) => {
      if (v === false || v === null) return;
      add((v && typeof v === 'object' && (v.nickname || v.name || v.display)) || k, v);
    });
    return out;
  }
  function soulInfernalInfo(name, infernals) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return null;
    const pool = infernals !== undefined ? normalizeSoulInfernals(infernals)
      : (soulInfernals ? normalizeSoulInfernals(soulInfernals)
        : normalizeSoulInfernals(doomData && doomData.infernals));
    return Object.prototype.hasOwnProperty.call(pool, key) ? pool[key] : null;
  }
  function isSoulInfernal(name, infernals) { return Boolean(soulInfernalInfo(name, infernals)); }
  function soulCycleInfo(override) {
    const o = override && typeof override === 'object' ? override : {};
    let data = {};
    try { data = (provider && typeof provider.getData === 'function' ? provider.getData() : null) || {}; } catch (_) {}
    const totalRaces = Math.max(0, Number(o.totalRaces || 0), Number(data.totalRaces || 0), Number(soulCycleTotalRaces || 0));
    const cycleSize = Math.max(100, Number(o.cycleSize || o.doomCycleSize || data.doomCycleSize || 10000));
    const cycleNum = Math.max(1, Number(o.cycleNum || o.cycle || data.doomCycleNumber ||
      (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const cycleEnd = Math.max(cycleSize, Number(o.cycleEnd || data.doomCycleEndRace || 0) || cycleNum * cycleSize);
    return { totalRaces, cycleSize, cycleNum, cycleEnd };
  }
  /* Collector state: { harvests, sealed, pending, cycleEnd, totalRaces }
     sealed  = a harvest cycle already ended (totalRaces >= cycle end)
               or a listed INFERNAL with no pending harvest cycle.
     pending = harvested in a cycle that has not reached its end yet
               (totalRaces unknown = not ended, same as doomcol).
     null    = not a collector / not listed. */
  function collectorSoulState(name, harvests, override) {
    const mine = collectorHarvestsFor(name, harvests);
    const listed = soulInfernalInfo(name);
    if (!mine.length && !listed) return null;
    const info = soulCycleInfo(override);
    const sealedHarvest = mine.some(h => info.totalRaces >= h.cycle * info.cycleSize);
    const pendingHarvest = mine.filter(h => info.totalRaces < h.cycle * info.cycleSize);
    let pending = pendingHarvest.length > 0;
    let cycleEnd = pending ? Math.min.apply(null, pendingHarvest.map(h => h.cycle * info.cycleSize)) : info.cycleEnd;
    if (!mine.length && listed) {
      const listedCycle = Number(listed.cycle || listed.firstCycle || listed.doomCycle || 0);
      if (listedCycle > 0 && info.totalRaces < listedCycle * info.cycleSize) {
        pending = true; cycleEnd = listedCycle * info.cycleSize;
      }
    }
    const sealed = sealedHarvest || (Boolean(listed) && !pending) || (mine.length > 0 && !pending);
    return { harvests: mine, listed: Boolean(listed), sealed, pending,
             soulsCaptured: mine.length, totalRaces: info.totalRaces,
             cycleSize: info.cycleSize, cycleNum: info.cycleNum, cycleEnd };
  }
  function damnedCollectorHref(collector) {
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    return rootPrefix + 'bv/profiles/?player=' + encodeURIComponent(String(collector || '').trim());
  }
  function damnedCollectorGarageHref(collector) {
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    return rootPrefix + 'bv/profiles/?player=' + encodeURIComponent(String(collector || '').trim()) + '&tab=garage';
  }
  /* COLLECTED status (owner order 2026-12-30): a harvested victim shows
     COLLECTED wherever her status shows, and clicking it opens the
     collector profile already on the GARAGE tab. Generic: collector and
     victim always come from the recorded harvest. No harvest = null =
     status exactly as before. Punitive/eternal statuses keep winning
     over COLLECTED at each render site (EXCOMMUNICADO / TRICKSTER /
     IMMORTAL / active DOOM), same override rule as the badges. */
  function collectedStatusFor(name, harvests) {
    const h = damnedHarvestFor(name, harvests);
    if (!h) return null;
    return { label: 'COLLECTED', collector: h.collector, cycle: h.cycle, href: damnedCollectorGarageHref(h.collector) };
  }
  function collectedStatusHtml(name) {
    const c = collectedStatusFor(name);
    if (!c) return '';
    return `<a class="bv-mortal-chip is-collected" data-collected-collector="${esc(c.collector)}" href="${esc(c.href)}" title="Collected by ${esc(c.collector)}. Open ${esc(c.collector)} garage">COLLECTED</a>`;
  }
  function damnedSoulCard(name, harvest) {
    const h = harvest || damnedHarvestFor(name);
    if (!h) return null;
    return {
      id: 'damned-soul', title: 'DAMNED SOUL',
      subtitle: 'COLLECTED BY THE INFERNAL ' + h.collector,
      badgeLabel: 'SOUL COLLECTED',
      metricLabel: '', metricValue: h.targetWins > 0 ? h.targetWins.toLocaleString() + ' WINS TAKEN' : 'SOUL TAKEN',
      image: '', imageKey: '', bgImage: '', bgImageKey: '', frameImage: '', frameImageKey: '',
      icon: 'damned-soul', style: 'damned-soul',
      color: '#f4f1e6', accent: '#1d7a35', frameColor: '#e9e5d8',
      footer: 'DAMNED SOUL', order: -1,
      logicNote: 'COLLECTED BY THE INFERNAL ' + h.collector + '. THIS SOUL BELONGS TO A DEMON OF THE ASPHALT.',
      displayName: String(name || h.target || ''),
      damnedCollector: h.collector, damnedCycle: h.cycle, damnedTargetWins: h.targetWins,
    };
  }
  /* ALTAR OF SACRIFICE + COLUMNS OF HELL (owner order 2026-12-31):
     collector achievements derived from the SAME recorded harvest as
     DAMNED SOUL (collector side). ALTAR = sacrificed/collected a soul
     at the altar; COLUMNS = collection + infernal seal of that act.
     Granted the moment the harvest exists (no waiting for race
     10,000) and they do NOT touch the license: collector stays DOOM
     until the cycle end, INFERNAL + IMMORTAL license only then
     (doomlic1). Names/victims always from the harvest, never
     hardcoded; no harvest = no cards; payload defs can never grant
     them (filtered in getPlayerAchievements, like damned-soul). */
  function collectorAchievementCards(name) {
    const mine = collectorHarvestsFor(name);
    if (!mine.length) return [];
    const victims = mine.map(h => h.target).join(', ');
    const winsTaken = mine.reduce((sum, h) => sum + (h.targetWins || 0), 0);
    const metricValue = winsTaken > 0 ? winsTaken.toLocaleString() + ' WINS TAKEN'
      : (mine.length > 1 ? mine.length + ' SOULS TAKEN' : 'SOUL TAKEN');
    const base = {
      image: '', imageKey: '', bgImage: '', bgImageKey: '', frameImage: '', frameImageKey: '',
      color: '#0a0203', accent: '#ff2b3d', frameColor: '#17171c',
      footer: 'WOTAN RACE', displayName: String(name || mine[0].collector || ''),
      metricLabel: '', metricValue,
    };
    return [
      Object.assign({}, base, {
        id: 'columns-of-hell', title: 'COLUMNS OF HELL',
        subtitle: 'INFERNAL COLLECTOR // ' + victims,
        badgeLabel: 'HELL COLLECTOR', icon: 'flame', style: 'columns-of-hell', order: -3,
        logicNote: 'Collected the soul of ' + victims + ' and sealed it between the columns of hell. The infernal collector of this cycle.',
      }),
      Object.assign({}, base, {
        id: 'altar-of-sacrifice', title: 'ALTAR OF SACRIFICE',
        subtitle: 'SOUL SACRIFICED // ' + victims,
        badgeLabel: 'SOUL SACRIFICED', icon: 'skull', style: 'altar-of-sacrifice', order: -2,
        logicNote: 'Stood at the altar of sacrifice and collected the soul of ' + victims + ' from the Top 100.',
      }),
    ];
  }
  /* DAMNED-LICENSE-CAGE (owner order 2026-12-30): green magic particles
     born in the MIDDLE of the cage, as if the soul is held by magic.
     Deterministic table (no Math.random = stable markup, no rerender
     churn); CSS-only transform/opacity, pointer-events:none. Same span
     in every copy of the card (achievement, driver license, wallet
     record, 3D front clone) because all of them render through
     buildAchCardMarkup. */
  function damnedCageParticlesHtml() {
    const pts = [
      [-30,-34,0,2.6,3],[-18,-46,.5,3.1,2],[-6,-52,1.1,2.8,4],[8,-48,.2,3.4,2],
      [20,-40,.8,2.7,3],[32,-28,1.5,3.2,2],[37,-10,.4,2.9,3],[29,11,1.8,3.5,2],
      [14,23,.9,2.6,3],[-2,27,1.3,3.0,2],[-16,21,.1,3.3,3],[-30,9,1.6,2.8,2],
      [-37,-13,.7,3.1,3],[0,-32,2.0,2.5,4],
    ];
    return '<span class="bv-damned-cage-particles" aria-hidden="true">'
      + pts.map(p => `<i style="--dx:${p[0]}px;--dy:${p[1]}px;--delay:${p[2]}s;--dur:${p[3]}s;--sz:${p[4]}px"></i>`).join('')
      + '</span>';
  }
  function loadSoulHarvests() {
    if (soulHarvestsFromBackend && (Date.now() - soulHarvestsAt) < 300000) return Promise.resolve(soulHarvests);
    if (soulHarvestsPromise) return soulHarvestsPromise;
    const post = (window.WotanApp && typeof window.WotanApp.apiPostAction === 'function')
      ? window.WotanApp.apiPostAction({ action: 'getSoulCollectorState' })
      : (apiUrl()
        ? fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'getSoulCollectorState' }) }).then(r => r.json())
        : Promise.resolve(null));
    const req = Promise.resolve(post).then(state => {
      if (!state || state.ok === false) return soulHarvests;
      const harvests = [].concat(
        Array.isArray(state.harvests) ? state.harvests : [],
        state.harvestThisCycle ? [state.harvestThisCycle] : [],
        (!Array.isArray(state.harvests) && state.harvest) ? [state.harvest] : []);
      /* Last-good: an empty/partial payload never erases a harvest
         already known (seed cache / doom.json / earlier backend). */
      if (!harvests.length && Array.isArray(soulHarvests) && soulHarvests.length) return soulHarvests;
      soulHarvests = harvests;
      soulHarvestsFromBackend = true;
      soulHarvestsAt = Date.now();
      if (state.infernals !== undefined) {
        const nextInfernals = normalizeSoulInfernals(state.infernals);
        if (Object.keys(nextInfernals).length || !soulInfernals || !Object.keys(soulInfernals).length) soulInfernals = nextInfernals;
      }
      const stateTotal = Number(state.totalRaces || state.racesTotal || state.totalMatches || 0);
      if (stateTotal > soulCycleTotalRaces) soulCycleTotalRaces = stateTotal;
      try {
        localStorage.setItem('bv-soul-harvests-v1', JSON.stringify(harvests));
        if (soulInfernals) localStorage.setItem('bv-soul-infernals-v1', JSON.stringify(soulInfernals));
      } catch (_) {}
      return soulHarvests;
    }).catch(() => soulHarvests).finally(() => { if (soulHarvestsPromise === req) soulHarvestsPromise = null; });
    soulHarvestsPromise = req;
    return req;
  }
  /* DAMNED-GLB:BEGIN (owner order 2026-12-30: NO cartoon, ultra-real
     GLB only). One lazy WebGL canvas over the whole dialog, only for a
     collected victim (damnedHarvestFor). three@0.170.0 = same version
     the cemetery engine already loads; dynamic import so normal
     profiles download zero 3D code. pointer-events:none everywhere.
     Load failure removes the overlay - never a drawn fallback. */
  const DAMNED_GLB_URL = (typeof window !== 'undefined' && window.WOTAN_DAMNED_GLB_URL)
    || '/assets/damned-crow.glb.b64?v=20261230damnedglb1';
  let damnedGlbState = null; // {canvas, dispose} singleton
  function damnedGlbOverlayHtml() {
    return '<div class="bv-damned-glb" aria-hidden="true">'
      + '<span class="bv-damned-miasma"></span>'
      + '<span class="bv-damned-fog is-a"></span><span class="bv-damned-fog is-b"></span>'
      + '<canvas class="bv-damned-glb-canvas"></canvas></div>';
  }
  function destroyDamnedGlb() {
    if (damnedGlbState) { try { damnedGlbState.dispose(); } catch (_) {} damnedGlbState = null; }
  }
  async function initDamnedGlb(overlay) {
    const canvas = overlay && overlay.querySelector('.bv-damned-glb-canvas');
    if (!canvas || canvas.dataset.damnedGlbInit) return;
    canvas.dataset.damnedGlbInit = '1';
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, disposed = false, renderer = null, ro = null;
    const dispose = () => { disposed = true; cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } };
    destroyDamnedGlb(); damnedGlbState = { canvas, dispose };
    try {
      const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
      // GLTFLoader imports bare 'three': inject the same importmap the
      // cemetery page ships, before the first module load on this page.
      if (!document.querySelector('script[type="importmap"]')) {
        const im = document.createElement('script'); im.type = 'importmap';
        im.textContent = JSON.stringify({ imports: {
          three: CDN + 'build/three.module.min.js',
          'three/addons/': CDN + 'examples/jsm/' } });
        document.head.appendChild(im);
      }
      const [THREE, gltfMod, skelMod] = await Promise.all([
        import('three'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/utils/SkeletonUtils.js').catch(() => null),
      ]);
      if (disposed || !canvas.isConnected) return dispose();
      // .b64 route: GitHub push_files is UTF-8 only, so the GLB ships as
      // base64 text same-origin; decode is lossless (sha256 checked in repo).
      let gltf;
      if (/\.b64(\?|$)/.test(DAMNED_GLB_URL)) {
        const res = await fetch(DAMNED_GLB_URL);
        if (!res.ok) throw new Error('damned glb b64 HTTP ' + res.status);
        const bin = atob((await res.text()).replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        gltf = await new gltfMod.GLTFLoader().parseAsync(bytes.buffer, '');
      } else {
        gltf = await new gltfMod.GLTFLoader().loadAsync(DAMNED_GLB_URL);
      }
      if (disposed || !canvas.isConnected) return dispose();
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 10);
      scene.add(new THREE.HemisphereLight(0xe8f0d8, 0x1a2114, 1.55));
      const key = new THREE.DirectionalLight(0xfff2dd, 3.1); key.position.set(4, 6, 6); scene.add(key);
      const rim = new THREE.DirectionalLight(0x9fe870, 1.5); rim.position.set(-6, 2, -4); scene.add(rim);
      // Normalize the real model: fit height=1, centered, whatever its units/origin.
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const norm = 1 / (Math.max(size.x, size.y, size.z) || 1);
      // Crow Grab3D: perched, wings folded, no clip. ry~0.65 = 3/4 view,
      // beak+eye visible; ry~1.35 = side profile; ry~0.15 = front.
      const spots = [ // x,y in dialog space, scale, rotY, phase, animSpeed
        { x: -4.35, y: 1.9, s: 1.85, ry: 0.65, ph: 0, sp: 1 },
        { x: 4.55, y: 2.3, s: 1.15, ry: 1.35, ph: 2.1, sp: 0.8 },
        { x: 4.65, y: -2.5, s: 1.05, ry: 0.15, ph: 4.2, sp: 0.55 },
      ];
      const birds = [], mixers = []; let spread = 1, scaleMul = 1;
      spots.forEach(spot => {
        const inner = (skelMod && skelMod.clone) ? skelMod.clone(gltf.scene) : gltf.scene.clone(true);
        inner.scale.setScalar(norm); inner.position.copy(center).multiplyScalar(-norm);
        const holder = new THREE.Group(); holder.add(inner);
        holder.position.set(spot.x, spot.y, 0); holder.scale.setScalar(spot.s);
        holder.rotation.y = spot.ry; scene.add(holder); birds.push({ holder, spot });
        if (gltf.animations && gltf.animations.length) {
          const mixer = new THREE.AnimationMixer(inner);
          gltf.animations.forEach(clip => mixer.clipAction(clip).play());
          mixer.setTime(spot.ph); mixers.push({ mixer, sp: spot.sp });
        }
      });
      const resize = () => {
        const w = overlay.clientWidth || 1, h = overlay.clientHeight || 1;
        const dpr = Math.min(window.devicePixelRatio || 1, w < 640 ? 1.25 : 1.5);
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = 10 / Math.max(0.62, Math.min(1, camera.aspect / 1.45));
        spread = Math.max(0.34, Math.min(1, camera.aspect / 1.45));
        scaleMul = camera.aspect < 0.8 ? 1.5 : 1;
        camera.updateProjectionMatrix();
      };
      resize();
      if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(overlay); }
      const clock = new THREE.Clock(); let last = 0;
      const frame = now => {
        if (disposed) return;
        if (!canvas.isConnected) return dispose();
        raf = requestAnimationFrame(frame);
        if (document.hidden || now - last < 33) return; // ~30fps cap
        const dt = Math.min(clock.getDelta(), 0.05); last = now;
        const t = clock.elapsedTime;
        birds.forEach(({ holder, spot }) => {
          holder.scale.setScalar(spot.s * scaleMul);
          holder.position.x = spot.x * spread + (reduced ? 0 : Math.sin(t * 0.35 + spot.ph) * 0.22 * spread);
          holder.position.y = spot.y + (reduced ? 0 : Math.sin(t * 0.9 + spot.ph) * 0.14);
          holder.rotation.y = spot.ry + (reduced ? 0 : Math.sin(t * 0.5 + spot.ph) * 0.18);
        });
        if (!reduced) mixers.forEach(m => m.mixer.update(dt * m.sp));
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      canvas.dataset.damnedGlbReady = '1';
    } catch (err) {
      const dlg = overlay.closest('.bv-player-profile-dialog');
      if (dlg) dlg.dataset.damnedGlbError = String(err && err.message || err).slice(0, 240);
      dispose(); if (overlay.isConnected) overlay.remove(); // no cartoon fallback, ever
    }
  }
  function applyDamnedTheme(modalEl, name) {
    const dlg = modalEl && modalEl.querySelector('.bv-player-profile-dialog');
    if (!dlg) return;
    const damned = Boolean(damnedHarvestFor(name));
    dlg.classList.toggle('is-damned-soul', damned);
    let overlay = dlg.querySelector(':scope > .bv-damned-glb');
    if (damned && !overlay) {
      dlg.insertAdjacentHTML('beforeend', damnedGlbOverlayHtml());
      overlay = dlg.querySelector(':scope > .bv-damned-glb');
      initDamnedGlb(overlay);
    } else if (!damned && overlay) {
      destroyDamnedGlb(); overlay.remove();
    }
  }
  /* DAMNED-GLB:END */
  /* DAMNED-SOUL:END */
  let damnedSoulSvgSeq = 0;
  function achievementIconSvg(iconName) {
    const k = String(iconName || 'shield').toLowerCase();
    if (k === 'damned-soul') {
      /* Captured soul (owner order 2026-12-30): the damned soul
         imprisoned in a chained, padlocked cage, green with white.
         Shroud/face adapted from the altar soul (cemetery ghostSVG).
         Unique gradient ids per instance (front/watermark/back). */
      const u = 'bvds' + (++damnedSoulSvgSeq);
      return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="${u}aura" cx=".5" cy=".42" r=".58">
<stop offset="0" stop-color="#ffffff" stop-opacity=".95"/>
<stop offset=".34" stop-color="#c9ffc9" stop-opacity=".6"/>
<stop offset=".62" stop-color="#39ff14" stop-opacity=".26"/>
<stop offset=".84" stop-color="#39ff14" stop-opacity=".07"/>
<stop offset="1" stop-color="#39ff14" stop-opacity="0"/>
</radialGradient>
<linearGradient id="${u}body" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#ffffff"/>
<stop offset=".3" stop-color="#eaffea"/>
<stop offset=".52" stop-color="#7fe889"/>
<stop offset=".8" stop-color="#22b843"/>
<stop offset="1" stop-color="#0e7a2e"/>
</linearGradient>
<linearGradient id="${u}core" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#0a3d1c" stop-opacity=".34"/>
<stop offset=".55" stop-color="#0d5c27" stop-opacity=".2"/>
<stop offset="1" stop-color="#39ff14" stop-opacity="0"/>
</linearGradient>
<linearGradient id="${u}iron" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="#061f10"/>
<stop offset=".38" stop-color="#1d5c31"/>
<stop offset=".55" stop-color="#eaffea"/>
<stop offset=".72" stop-color="#14532a"/>
<stop offset="1" stop-color="#04150a"/>
</linearGradient>
<linearGradient id="${u}lock" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#ffffff"/>
<stop offset=".42" stop-color="#c9ffc9"/>
<stop offset=".78" stop-color="#57d95e"/>
<stop offset="1" stop-color="#0e7a2e"/>
</linearGradient>
<filter id="${u}soft" x="-40%" y="-40%" width="180%" height="180%">
<feGaussianBlur stdDeviation="2.1"/>
</filter>
</defs>
<ellipse cx="60" cy="57" rx="54" ry="55" fill="url(#${u}aura)"/>
<ellipse cx="60" cy="112" rx="42" ry="5.5" fill="#04150a" opacity=".28" filter="url(#${u}soft)"/>
<g fill="#39ff14">
<path d="M12 34l1.8 4.6L18.4 40l-4.6 1.8L12 46.4l-1.8-4.6L5.6 40l4.6-1.4z" opacity=".85"/>
<path d="M108 28l1.5 3.9 3.9 1.2-3.9 1.5-1.5 3.9-1.5-3.9-3.9-1.5 3.9-1.2z" opacity=".8"/>
<path d="M104 62l1.1 5.5 4.4 1.5-4.4 1.4-1.1 5.6-1.1-5.6-4.4-1.4 4.4-1.5z" fill="#ffffff" opacity=".85"/>
<circle cx="15" cy="62" r="1.7" fill="#ffffff" opacity=".85"/>
<circle cx="108" cy="88" r="1.5" opacity=".75"/>
<circle cx="10" cy="86" r="1.3" opacity=".7"/>
</g>
<!-- captured soul: tattered shroud adapted from the altar soul (cemetery ghostSVG) -->
<g>
<path fill="#57d95e" opacity=".9" stroke="#0e7a2e" stroke-width="1.2" d="M45 60C34 63 27 71 25 82l6-5-1 11 6-7 1 10 5-8c1-8 4-15 9-19z"/>
<path fill="#57d95e" opacity=".9" stroke="#0e7a2e" stroke-width="1.2" d="M75 60c11 3 18 11 20 22l-6-5 1 11-6-7-1 10-5-8c-1-8-4-15-9-19z"/>
<path fill="url(#${u}body)" stroke="#0e7a2e" stroke-opacity=".55" stroke-width="1.4" d="M60 21c13 0 21 10 21.5 24 .3 9-2.5 14 2.5 22 4.5 7.5 3 15 6.5 24l-7.5-5 3 12-8.5-7 1 14-7.5-9-2 16-5.5-12-5 13-4-13-7 10 1-13-8 7 3-12-7 5c3-8 1-14 4-21 2.5-6 1-11 1.5-18C41 31 48 21 60 21z"/>
<path fill="url(#${u}core)" d="M60 29c9.5 0 15 7.5 15.5 18 .3 7-2 11 1.5 17.5 3.2 6 2 12 4.5 19l-5.5-4 2 10-6.5-5.5.5 11-5.5-7-1.5 12-4-9.5-3.5 10-3-10-5 7.5.5-10-6 5.5 2-9.5-5 4c2-6.5.5-11 3-16.5 2-4.5.8-8.5 1.2-14C48.5 36 53 29 60 29z"/>
<g fill="none" stroke="#0e7a2e" stroke-opacity=".38" stroke-width="1.6" stroke-linecap="round">
<path d="M47 72q13 6 26 0"/><path d="M46 80q14 7 28 0"/><path d="M48 88q12 6 24 0"/>
</g>
<g fill="none" stroke="#0e7a2e" stroke-opacity=".45" stroke-width="2" stroke-linecap="round">
<path d="M44 34c-3 12-1 22-4 34"/><path d="M76 34c3 12 1 22 4 34"/>
<path d="M49 27c-2 8-1 14-3 21"/><path d="M71 27c2 8 1 14 3 21"/>
</g>
<ellipse cx="60" cy="47" rx="12.5" ry="16.5" fill="#02120a" opacity=".94"/>
<g fill="#39ff14">
<path d="M49 43q5.5-4.5 10-1-4.5 4-10 1z"/>
<path d="M71 43q-5.5-4.5-10-1 4.5 4 10 1z"/>
</g>
<g fill="#ffffff"><circle cx="54.6" cy="42.2" r="1.15"/><circle cx="65.4" cy="42.2" r="1.15"/></g>
<ellipse cx="60" cy="57.5" rx="4.2" ry="8.5" fill="#000"/>
<ellipse cx="60" cy="59.5" rx="1.9" ry="5" fill="#39ff14" opacity=".4" filter="url(#${u}soft)"/>
<g fill="none" stroke="#39ff14" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round">
<path d="M51.5 48c-.8 5-.5 8.5-1.8 12.5"/><path d="M68.5 48c.8 5 .5 8.5 1.8 12.5"/>
</g>
<g fill="none" stroke="#a9f7a0" stroke-linecap="round" filter="url(#${u}soft)">
<path d="M50 94c-4 6 1 10-3 15" stroke-opacity=".55" stroke-width="3.4"/>
<path d="M70 94c4 6-1 10 3 15" stroke-opacity=".55" stroke-width="3.4"/>
</g>
</g>
<!-- prison cage in front of the soul -->
<g fill="none" stroke="url(#${u}iron)" stroke-linecap="round">
<path d="M22 101V54c0-22 16-37 38-37s38 15 38 37v47" stroke-width="5"/>
<path d="M34.5 101V50c0-17 8-28.5 18-32.5" stroke-width="4"/>
<path d="M85.5 101V50c0-17-8-28.5-18-32.5" stroke-width="4"/>
<path d="M47 101V38c0-10 3-17 7.5-20.5" stroke-width="3.6"/>
<path d="M73 101V38c0-10-3-17-7.5-20.5" stroke-width="3.6"/>
<path d="M60 101V17" stroke-width="3.1"/>
<path d="M23 42q37-10 74 0" stroke-width="3.6"/>
<path d="M22 72h76" stroke-width="3.6"/>
</g>
<g fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-linecap="round" transform="translate(-1.3 0)">
<path d="M22 101V54c0-22 16-37 38-37s38 15 38 37v47" stroke-width="1.1"/>
<path d="M34.5 101V50c0-17 8-28.5 18-32.5" stroke-width="1"/>
<path d="M85.5 101V50c0-17-8-28.5-18-32.5" stroke-width="1"/>
<path d="M47 101V38c0-10 3-17 7.5-20.5" stroke-width="1"/>
<path d="M73 101V38c0-10-3-17-7.5-20.5" stroke-width="1"/>
</g>
<circle cx="60" cy="10.5" r="6" fill="none" stroke="url(#${u}iron)" stroke-width="4"/>
<circle cx="60" cy="17" r="3.4" fill="#0b2e18" stroke="#c9ffc9" stroke-width="1.2"/>
<!-- chains to the padlock -->
<g fill="none" stroke="#0b2e18" stroke-width="3">
<ellipse cx="29" cy="79" rx="5.2" ry="3.2" transform="rotate(28 29 79)"/>
<ellipse cx="38" cy="85" rx="5.2" ry="3.2" transform="rotate(28 38 85)"/>
<ellipse cx="47" cy="91" rx="5.2" ry="3.2" transform="rotate(28 47 91)"/>
<ellipse cx="91" cy="79" rx="5.2" ry="3.2" transform="rotate(-28 91 79)"/>
<ellipse cx="82" cy="85" rx="5.2" ry="3.2" transform="rotate(-28 82 85)"/>
<ellipse cx="73" cy="91" rx="5.2" ry="3.2" transform="rotate(-28 73 91)"/>
</g>
<g fill="none" stroke="#eaffea" stroke-opacity=".75" stroke-width="1">
<ellipse cx="28.2" cy="78.2" rx="5.2" ry="3.2" transform="rotate(28 28.2 78.2)"/>
<ellipse cx="37.2" cy="84.2" rx="5.2" ry="3.2" transform="rotate(28 37.2 84.2)"/>
<ellipse cx="46.2" cy="90.2" rx="5.2" ry="3.2" transform="rotate(28 46.2 90.2)"/>
<ellipse cx="90.2" cy="78.2" rx="5.2" ry="3.2" transform="rotate(-28 90.2 78.2)"/>
<ellipse cx="81.2" cy="84.2" rx="5.2" ry="3.2" transform="rotate(-28 81.2 84.2)"/>
<ellipse cx="72.2" cy="90.2" rx="5.2" ry="3.2" transform="rotate(-28 72.2 90.2)"/>
</g>
<!-- cage base + padlock -->
<path d="M15 101h90l-5 11H20z" fill="url(#${u}iron)" stroke="#04150a" stroke-width="1.4"/>
<rect x="13" y="98.5" width="94" height="6" rx="3" fill="#0b2e18" stroke="#c9ffc9" stroke-opacity=".65" stroke-width="1"/>
<path d="M52 93v-4.5a8 8 0 0 1 16 0V93" fill="none" stroke="#0b2e18" stroke-width="4.6" stroke-linecap="round"/>
<rect x="48.5" y="92" width="23" height="19" rx="4.5" fill="url(#${u}lock)" stroke="#0b2e18" stroke-width="2.2"/>
<circle cx="60" cy="99.5" r="3.1" fill="#02120a"/>
<path d="M60 101.5v4.6" stroke="#02120a" stroke-width="3" stroke-linecap="round"/>
<path d="M52 95.5h7" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;
    }
    if (k === 'skull') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a8 8 0 0 0-5 14.25V20a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20v-3.25A8 8 0 0 0 12 2.5Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9.4" cy="11.7" r="1.7" fill="currentColor"/><circle cx="14.6" cy="11.7" r="1.7" fill="currentColor"/><path d="M12 13.6l1 2.2h-2l1-2.2Z" fill="currentColor"/><path d="M9.8 18.4v2M12 18.4v2.1M14.2 18.4v2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    }
    if (k === 'trophy') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 10h28v14c0 9-6 16-14 16s-14-7-14-16V10z" fill="currentColor" opacity="0.92"/><path d="M18 14h-8v6c0 6 4 10 9 10M46 14h8v6c0 6-4 10-9 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="28" y="38" width="8" height="10" fill="currentColor"/><path d="M20 50h24l2 6H18l2-6z" fill="currentColor"/></svg>';
    }
    if (k === 'crown') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 46L14 18l18 14 18-14 6 28H8z" fill="currentColor"/><rect x="8" y="48" width="48" height="6" rx="2" fill="currentColor"/></svg>';
    }
    if (k === 'star') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7.6 15.8L57 24.2 44.3 36.4 47.4 54 32 45.6 16.6 54l3.1-17.6L7 24.2l17.4-2.4z" fill="currentColor"/></svg>';
    }
    if (k === 'flame') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M34 6c2 10-4 16-4 16s8-2 10-9c8 8 12 17 12 25 0 11-9 20-20 20S12 49 12 38c0-9 6-18 12-23 0 6 3 9 3 9s-1-10 7-18z" fill="currentColor"/></svg>';
    }
    if (k === 'bolt') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M36 4L14 36h15l-4 24 25-34H34l2-22z" fill="currentColor"/></svg>';
    }
    if (k === 'medal') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6h10l6 18h-8L20 6zm14 0h10l-8 18h-8l6-18z" fill="currentColor" opacity="0.8"/><circle cx="32" cy="40" r="16" fill="currentColor"/><path d="M32 29l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4L32 46l-6.7 3.5 1.3-7.4-5.4-5.2 7.5-1.1L32 29z" fill="#0b0d12" opacity="0.55"/></svg>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l20 8v16c0 14-8.6 23.8-20 28C20.6 53.8 12 44 12 30V14l20-8z" fill="currentColor" opacity="0.92"/><path d="M32 16l5 10 11 1.6-8 7.8 1.9 11L32 41.2 22.1 46.4 24 35.4l-8-7.8L27 26l5-10z" fill="#0b0d12" opacity="0.55"/></svg>';
  }
  function cachedMediaSrc(key) {
    if (!key) return '';
    const hit = mediaCache.get(key);
    return (hit && (Date.now() - hit.at) < MEDIA_TTL_MS) ? hit.value : '';
  }
  const BUILTIN_WIN_MILESTONES = [
    { id: 'wins_11',  minWins: 11,  title: '11 WINS',  subtitle: 'CRIMSON CARBON I // 11+ BAYVIEW WINS',   badgeLabel: '11+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO I / VI',   footer: 'WOTAN RACE', order: 9,  style: 'carbon-0', color: '#1a060a', accent: '#e04856', frameColor: '#1b1f28', icon: 'shield', enabled: true, logicNote: 'Auto-unlocked at 11+ official Bayview Live wins.',  players: {} },
    { id: 'wins_33',  minWins: 33,  title: '33 WINS',  subtitle: 'CRIMSON CARBON II // 33+ BAYVIEW WINS',  badgeLabel: '33+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO II / VI',  footer: 'WOTAN RACE', order: 10, style: 'carbon-1', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'star',   enabled: true, logicNote: 'Evolves at 33+ official Bayview Live wins.',  players: {} },
    { id: 'wins_111', minWins: 111, title: '111 WINS', subtitle: 'CRIMSON CARBON III // 111+ BAYVIEW WINS',badgeLabel: '111+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO III / VI', footer: 'WOTAN RACE', order: 11, style: 'carbon-2', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'bolt',   enabled: true, logicNote: 'Evolves at 111+ official Bayview Live wins.', players: {} },
    { id: 'wins_333', minWins: 333, title: '333 WINS', subtitle: 'CRIMSON CARBON IV // 333+ BAYVIEW WINS', badgeLabel: '333+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO IV / VI',  footer: 'WOTAN RACE', order: 12, style: 'carbon-3', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'flame',  enabled: true, logicNote: 'Evolves at 333+ official Bayview Live wins.', players: {} },
    { id: 'wins_666', minWins: 666, title: '666 WINS', subtitle: 'CRIMSON CARBON V // 666+ BAYVIEW WINS',  badgeLabel: '666+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO V / VI',   footer: 'WOTAN RACE', order: 13, style: 'carbon-4', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'trophy', enabled: true, logicNote: 'Evolves at 666+ official Bayview Live wins.', players: {} },
    { id: 'wins_999', minWins: 999, title: '999 WINS', subtitle: 'CRIMSON CARBON MAX // 999+ BAYVIEW WINS',badgeLabel: '999+ WINS', metricLabel: 'EVOLUTION', metricValue: 'MAX // VI',    footer: 'WOTAN RACE', order: 14, style: 'carbon-5', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'crown',  enabled: true, logicNote: 'Final evolution at 999+ official Bayview Live wins.', players: {} }
  ];
  const BUILTIN_BOUNTY_ACHIEVEMENTS = [
    { id: 'milionario', minWins: 500, title: 'MILLIONAIRE TAG', subtitle: '$1M BOUNTY // 500+ BAYVIEW WINS', badgeLabel: '$1,000,000', metricLabel: 'BOUNTY', metricValue: '$1,000,000', footer: 'WOTAN RACE', order: 8, style: 'money', color: '#0d3318', accent: '#39ff14', frameColor: '#d4af37', icon: 'crown', image: '/assets/achievements/milionario.png?v=20261227mil3', enabled: true, players: {} }
  ];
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
  const BUILTIN_NEW_ERA_ACHIEVEMENTS = [
    { id: 'new_era_racer', title: 'NEW ERA RACER 2027', subtitle: 'NEW ERA 2027 // 01 JAN LOOP', badgeLabel: 'NEW ERA 2027', metricLabel: 'EDITION', metricValue: 'UNIQUE 2027', footer: 'WOTAN RACE', order: 5, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#10b981', icon: 'star', image: '/assets/achievements/new_era_racer.svg?v=20261231newyear5', enabled: true, logicNote: 'Exclusive New Era 2027 badge for every driver who raced the Bayview loop on Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'battle_world_conqueror', title: 'INQUISITOR OF THE NEW DYNASTY 2027', subtitle: 'NEW DYNASTY 2027 // FIRST WIN OF THE DYNASTY', badgeLabel: 'FROM 01 JAN 2027', metricLabel: 'NEW DYNASTY WINS', metricValue: 'INQUISITOR', footer: 'WOTAN RACE', order: 6, style: 'custom', color: '#050a0c', accent: '#fde047', frameColor: '#d4af37', icon: 'trophy', image: '/assets/achievements/battle_world_conqueror.svg?v=20261231newyear5', enabled: true, logicNote: 'Awarded to every driver who wins at least one Bayview race in the New Dynasty, from Jan 1 2027 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'last_ride_2026', title: 'LAST RIDE OF 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC LOOP', badgeLabel: '31 DEC 2026', metricLabel: 'EDITION', metricValue: 'UNIQUE 2026', footer: 'WOTAN RACE', order: 7, style: 'custom', color: '#05070f', accent: '#22d3ee', frameColor: '#22d3ee', icon: 'star', image: '/assets/achievements/last_ride_2026.svg?v=20261231random2face2', enabled: true, logicNote: 'Exclusive badge for every driver who raced the Bayview loop on Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} },
    { id: 'final_winner_2026', title: 'LAST POLE POSITION 2026', subtitle: 'LAST DAY OF 2026 // 31 DEC WINNER', badgeLabel: '31 DEC 2026', metricLabel: 'LAST WINS', metricValue: 'POLE POSITION', footer: 'WOTAN RACE', order: 7.5, style: 'custom', color: '#0a0601', accent: '#ffd34d', frameColor: '#ffd34d', icon: 'trophy', image: '/assets/achievements/final_winner_2026.svg?v=20261231random2face2', enabled: true, logicNote: 'Awarded to every driver who won at least one Bayview race on the last day of 2026, Dec 31 2026 in his own nationality time zone (UTC date if nationality unknown).', players: {} }
  ];
  const WIN_MILESTONE_MAP = Object.fromEntries(BUILTIN_WIN_MILESTONES.map(m => [m.id, m.minWins]));
  const WIN_MILESTONE_STAGE_MAP = Object.fromEntries(BUILTIN_WIN_MILESTONES.map((m, idx) => [m.id, idx + 1]));
  function getMergedAchievementDefs() {
    const rawDefs = (achievementsData && Array.isArray(achievementsData.definitions)) ? achievementsData.definitions.slice() : [];
    const raw = window.WotanNickAlias ? window.WotanNickAlias.mergeAchievements(rawDefs) : rawDefs;
    const seen = new Set(raw.map(d => String((d && d.id) || '').toLowerCase()));
    BUILTIN_WIN_MILESTONES.forEach(m => { if (!seen.has(m.id)) { raw.push(Object.assign({}, m)); seen.add(m.id); } });
    BUILTIN_BOUNTY_ACHIEVEMENTS.forEach(m => { if (!seen.has(m.id)) { raw.push(Object.assign({}, m)); seen.add(m.id); } });
    BUILTIN_NEW_ERA_ACHIEVEMENTS.forEach(m => { if (!seen.has(m.id)) { raw.push(Object.assign({}, m)); seen.add(m.id); } });
    const modeBuiltins = (window.WotanSiteNav && window.WotanSiteNav.MODE_ACHIEVEMENTS) || [];
    modeBuiltins.forEach(m => { if (!seen.has(m.id)) { raw.push(Object.assign({}, m)); seen.add(m.id); } });
    return raw.map(canonicalNewYearDef).filter(d => d && d.enabled !== false).sort((a, b) => (Number(a.order != null ? a.order : 99) - Number(b.order != null ? b.order : 99)) || String(a.title || '').localeCompare(String(b.title || '')));
  }
  function resolveDriverWins(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return 0;
    if (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key && profileRecords.wins != null) {
      return Math.max(0, Number(profileRecords.wins) || 0);
    }
    const rankingList = (provider && provider.getData && provider.getData().ranking) || [];
    const ranking = rankingList.find(row => String((row && row.winner) || '').trim().toLowerCase() === key);
    if (ranking && ranking.wins != null) return Math.max(0, Number(ranking.wins) || 0);
    return 0;
  }
  function normalizeBadgeCard(def, key, name, driverWins, isAutoWin) {
    const override = (def.players && def.players[key] && typeof def.players[key] === 'object') ? def.players[key] : {};
    // INQUISITOR level = max dynasty win streak (STREAK-PLAN): roster
    // dynastyStreakLevel, default 1 for a grant without level recorded.
    const dynastyStreakLevel = String(def.id || '').toLowerCase() === 'battle_world_conqueror'
      ? Math.max(1, dynastyStreakLevelOf(override)) : 0;
    const canonTitle = canonicalNewYearDef({ id: def.id,
      title: String(override.title || def.title || 'ACHIEVEMENT'),
      subtitle: String(override.subtitle || def.subtitle || '') });
    return {
      dynastyStreakLevel,
      id: String(def.id || ''),
      title: canonTitle.title,
      subtitle: canonTitle.subtitle,
      badgeLabel: String(override.badgeLabel || def.badgeLabel || ''),
      metricLabel: dynastyStreakLevel ? 'DYNASTY STREAK' : String(override.metricLabel || def.metricLabel || ''),
      metricValue: dynastyStreakLevel ? ('LEVEL ' + dynastyStreakLevel) : String(override.metricValue || def.metricValue || (isAutoWin ? (driverWins + ' WINS') : '')),
      image: String(override.image || def.image || '').trim(),
      imageKey: String(override.imageKey || def.imageKey || '').trim(),
      bgImage: String(override.bgImage || def.bgImage || '').trim(),
      bgImageKey: String(override.bgImageKey || def.bgImageKey || '').trim(),
      frameImage: String(override.frameImage || def.frameImage || '').trim(),
      frameImageKey: String(override.frameImageKey || def.frameImageKey || '').trim(),
      icon: String(override.icon || def.icon || 'shield'),
      style: String(override.style || def.style || 'steel-blue').replace(/[^a-z0-9-]/gi, '').toLowerCase(),
      color: String(override.color || def.color || '#142a46'),
      accent: String(override.accent || def.accent || '#60a5fa'),
      frameColor: String(override.frameColor || def.frameColor || '#95aac0'),
      footer: String(override.footer || def.footer || 'WOTAN RACE'),
      logicNote: String(override.logicNote || def.logicNote || ''),
      order: Number(override.order != null ? override.order : (def.order != null ? def.order : 99)),
      status: Number(def.status != null ? def.status : 0) || 0,
      displayName: String(override.nickname || name || ''),
    };
  }
  function getPlayerAchievements(name, winsOverride) {
    const exm = matchExcommunicado(name, null);
    if (exm && exm.category === 'trickster') return [tricksterAchievementCard(name)]; /* badges off, only TRICKSTER */
    if (exm) return []; /* cheater: no achievements, excommunicado overrides all */
    const key = String(name || '').trim().toLowerCase();
    const damned = damnedSoulCard(name);
    const collectorCards = collectorAchievementCards(name);
    const defs = getMergedAchievementDefs();
    if (!key) return [];
    if (!defs.length) return collectorCards.concat(damned ? [damned] : []);
    const driverWins = winsOverride != null ? Math.max(0, Number(winsOverride) || 0) : resolveDriverWins(name);
    const bStatsMap = window.__wotanModeBattleStats || {};
    const dStatsMap = window.__wotanModeDeadStats || {};
    const identityProfile = (provider && provider.getProfile ? provider.getProfile(name) : null) || {};
    const identity = {
      nationality: identityProfile.nationality || (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key ? profileRecords.nationality : '') || (String(currentName || '').trim().toLowerCase() === key && social ? social.nationality : '') || '',
      countryCode: identityProfile.countryCode || (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key ? profileRecords.countryCode : '') || (String(currentName || '').trim().toLowerCase() === key && social ? social.countryCode : '') || '',
    };
    const newEraRaces = (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key
      && defs.some(d => { const i = String(d.id || '').toLowerCase(); return i === 'new_era_racer' || i === 'battle_world_conqueror' || i === 'last_ride_2026' || i === 'final_winner_2026'; }))
      ? getRaceList(name) : [];
    const unlocked = defs.filter(def => {
      const idLow = String(def.id || '').toLowerCase();
      const hasPlayer = def.players && typeof def.players === 'object' && Object.prototype.hasOwnProperty.call(def.players, key);
      const minWins = WIN_MILESTONE_MAP[idLow] || 0;
      const modeHit = Boolean(window.WotanSiteNav && window.WotanSiteNav.matchModeBadge && window.WotanSiteNav.matchModeBadge(idLow, bStatsMap[key], dStatsMap[key]));
      const bountyHit = idLow === 'milionario' && driverWins >= 500;
      const newEraHit = ((idLow === 'new_era_racer' || idLow === 'battle_world_conqueror')
        && newEraAchievementHit(idLow, newEraRaces, key, identity))
        || ((idLow === 'last_ride_2026' || idLow === 'final_winner_2026')
        && last2026AchievementHit(idLow, newEraRaces, key, identity));
      if (idLow === 'damned-soul' || idLow === 'damned_soul'
        || idLow === 'altar-of-sacrifice' || idLow === 'altar_of_sacrifice'
        || idLow === 'columns-of-hell' || idLow === 'columns_of_hell') return false; /* derived from harvest only */
      if (presenceBadgeTooEarly(idLow, identity)) return false;
      return Boolean(hasPlayer || modeHit || bountyHit || newEraHit || (minWins > 0 && driverWins >= minWins));
    });
    const eventCards = [];
    const milestoneDefs = [];
    unlocked.forEach(def => {
      const idLow = String(def.id || '').toLowerCase();
      if (WIN_MILESTONE_MAP[idLow]) milestoneDefs.push(def);
      else eventCards.push(normalizeBadgeCard(def, key, name, driverWins, false));
    });
    if (milestoneDefs.length) {
      milestoneDefs.sort((a, b) => (WIN_MILESTONE_MAP[String(a.id || '').toLowerCase()] || 0) - (WIN_MILESTONE_MAP[String(b.id || '').toLowerCase()] || 0));
      const topDef = milestoneDefs[milestoneDefs.length - 1];
      const topId = String(topDef.id || '').toLowerCase();
      const stage = WIN_MILESTONE_STAGE_MAP[topId] || milestoneDefs.length;
      const totalStages = BUILTIN_WIN_MILESTONES.length;
      const nextMs = BUILTIN_WIN_MILESTONES.find(m => m.minWins > (WIN_MILESTONE_MAP[topId] || 0));
      const card = normalizeBadgeCard(topDef, key, name, driverWins, true);
      card.evolutionStage = stage;
      card.evolutionMax = totalStages;
      card.evolutionTrail = milestoneDefs.map(d => String(d.title || d.id));
      card.nextMilestoneLabel = nextMs ? nextMs.title : 'MAX TIER';
      eventCards.push(card);
    }
    collectorCards.forEach(c => eventCards.push(c));
    if (damned) eventCards.push(damned);
    return eventCards.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  }

  /* RARITY TIERS (owner order 2026-12-31): COMMON < UNCOMMON < RARE
     < MYTHIC < EPIC < LEGENDARY < IMMORTAL (MYTHIC below EPIC, his
     order). Explicit map = single source for the tier shown on the
     card; unknown badge = COMMON. Status (RANDOM weight) stays in
     ACHIEVEMENT_STATUS below, unchanged for the 35 existing badges. */
  const ACHIEVEMENT_RARITY = {
    'columns-of-hell': 'IMMORTAL', 'altar-of-sacrifice': 'IMMORTAL', 'damned-soul': 'IMMORTAL',
    'goat_winners': 'LEGENDARY', 'wins_999': 'LEGENDARY', 'bug_bounty': 'LEGENDARY', 'milionario': 'LEGENDARY',
    'wins_666': 'EPIC', 'final_winner_2026': 'EPIC', 'battle_world_conqueror': 'EPIC', 'xmas_winner': 'EPIC',
    'wins_333': 'MYTHIC', 'cards_5v5_10': 'MYTHIC', 'survivor_9x': 'MYTHIC', 'cards_3v3_10': 'MYTHIC', 'cards_1v1_10': 'MYTHIC',
    'wins_111': 'RARE', 'cards_5v5_5': 'RARE', 'survivor_7x': 'RARE', 'cards_3v3_5': 'RARE', 'goat_registered': 'RARE', 'cards_1v1_5': 'RARE', 'cards_forge_5': 'RARE',
    'survivor_5x': 'UNCOMMON', 'wins_33': 'UNCOMMON', 'new_era_racer': 'UNCOMMON', 'last_ride_2026': 'UNCOMMON', 'cards_5v5_1': 'UNCOMMON', 'survivor_3x': 'UNCOMMON', 'xmas_2026': 'UNCOMMON',
    'cards_3v3_1': 'COMMON', 'cards_1v1_1': 'COMMON', 'cards_forge_3': 'COMMON', 'survivor_1x': 'COMMON', 'wins_11': 'COMMON', 'cards_forge_1': 'COMMON', 'trickster': 'COMMON'
  };
  function achievementRarityOf(badge) {
    return ACHIEVEMENT_RARITY[String((badge && badge.id) || '').toLowerCase()] || 'COMMON';
  }
  function rarityChipHtml(badge) {
    const tier = achievementRarityOf(badge);
    return `<div class="bv-ach-rarity is-${tier.toLowerCase()}" aria-label="Rarity ${tier}">${tier}</div>`;
  }
  /* [ny26-face] External 2026 face = internal badge-2026 animation face
     (owner 2026-12-31): same composition/palette, deck 132x186 is exactly
     half of the 264x372 open card, so scale(2) in bv-ach3d matches it. */
  function ny26FaceMarkup(b, fallbackName) {
    const winner = String(b.id || '').toLowerCase() === 'final_winner_2026';
    const emblem = winner
      ? '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="M28 12h40v22c0 13-9 22-20 22S28 47 28 34z" fill="currentColor" opacity=".30"/><path d="M28 12h40v22c0 13-9 22-20 22S28 47 28 34z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M28 18H14c0 14 6 20 16 21M68 18h14c0 14-6 20-16 21" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M48 56v12M34 82h28M40 68h16l3 14H37z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M48 22l3.2 6.5 7.1 1-5.1 5 1.2 7-6.4-3.3-6.4 3.3 1.2-7-5.1-5 7.1-1z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="M14 30h26M8 44h30M14 58h24" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".65"/><path d="M46 14v68" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M46 16c10-6 20 5 34 0v26c-14 5-24-6-34 0z" fill="currentColor" opacity=".28"/><path d="M46 16c10-6 20 5 34 0v26c-14 5-24-6-34 0z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M57 13.5v25M69 15v25M46 29c10-6 20 5 34 0" stroke="currentColor" stroke-width="3" opacity=".8"/></svg>';
    const deco = winner ? '<span class="bv-ny26-rays" aria-hidden="true"></span>'
      : '<span class="bv-ny26-road" aria-hidden="true"></span><span class="bv-ny26-checker" aria-hidden="true"></span>';
    const sub = winner ? 'THE LAST CHECKERED FLAG OF THE YEAR<br>31 . 12 . 2026'
      : 'ONE LAST RIDE THROUGH BAYVIEW<br>31 . 12 . 2026';
    return `<article class="bv-ach-card is-ny26${winner ? ' is-winner' : ''}" title="${esc(b.title + (b.subtitle ? ' \u2014 ' + b.subtitle : ''))}">
      ${deco}
      <div class="bv-ny26-inner">
        <div class="bv-ny26-kicker">WOTAN RACE <b>//</b> ACHIEVEMENT</div>
        <div class="bv-ny26-emblem">${emblem}</div>
        <div class="bv-ny26-year">2026</div>
        <div class="bv-ny26-title">${esc(b.title)}</div>
        <div class="bv-ny26-rule"></div>
        <div class="bv-ny26-sub">${sub}</div>
        ${rarityChipHtml(b)}
        <div class="bv-ny26-name">${esc(b.displayName || fallbackName || '')}</div>
        <div class="bv-ny26-footer">WOTAN RACE</div>
      </div>
    </article>`;
  }
  function buildAchCardMarkup(b, fallbackName) {
    if (['last_ride_2026','final_winner_2026'].includes(String(b.id || '').toLowerCase())) return ny26FaceMarkup(b, fallbackName);
    const bgResolved = (b.bgImageKey && cachedMediaSrc(b.bgImageKey)) || b.bgImage || '';
    const emblemResolved = (b.imageKey && cachedMediaSrc(b.imageKey)) || b.image || '';
    const frameResolved = (b.frameImageKey && cachedMediaSrc(b.frameImageKey)) || b.frameImage || '';
    const hasBgLayer = Boolean(b.bgImageKey || b.bgImage);
    const hasEmblemLayer = Boolean(b.imageKey || b.image);
    const bgHtml = hasBgLayer
      ? `<img class="bv-ach-bg-img"${bgResolved ? ` src="${esc(bgResolved)}"` : ' style="display:none"'}${b.bgImageKey ? ` data-ach-media-key="${esc(b.bgImageKey)}"` : ''} alt="">`
      : '';
    const frameHtml = (b.frameImageKey || b.frameImage)
      ? `<img class="bv-ach-frame-img"${frameResolved ? ` src="${esc(frameResolved)}"` : ' style="display:none"'}${b.frameImageKey ? ` data-ach-media-key="${esc(b.frameImageKey)}"` : ''} alt="">`
      : '';
    const emblem = hasEmblemLayer
      ? `<img class="bv-ach-png"${emblemResolved ? ` src="${esc(emblemResolved)}"` : ' style="display:none"'}${b.imageKey ? ` data-ach-media-key="${esc(b.imageKey)}"` : ''} alt="${esc(b.title)}">`
      : `<span class="bv-ach-svg">${achievementIconSvg(b.icon)}</span>`;
    const watermark = (hasBgLayer || hasEmblemLayer) ? '' : `<span class="bv-ach-watermark" aria-hidden="true">${achievementIconSvg(b.icon)}</span>`;
    const pillHtml = b.badgeLabel ? `<div class="bv-ach-pill">${esc(b.badgeLabel)}</div>` : '';
    const evoMax = Number(b.evolutionMax || 0);
    const evoStage = Number(b.evolutionStage || 0);
    const evoPipsHtml = evoMax > 1
      ? `<div class="bv-ach-evo-pips" aria-label="Evolution stage ${evoStage} of ${evoMax}">${Array.from({ length: evoMax }, (_, idx) => `<i class="${idx < evoStage ? 'is-on' : ''}${idx === evoStage - 1 ? ' is-head' : ''}"></i>`).join('')}</div>`
      : '';
    const metricHtml = (b.metricValue || b.metricLabel)
      ? `<div class="bv-ach-metric">${esc(b.metricValue || b.metricLabel)}</div>`
      : '';
    const tipText = evoMax > 1
      ? `${b.title} (Stage ${evoStage}/${evoMax} · Stacked: ${(b.evolutionTrail || []).join(' → ')} · Next: ${b.nextMilestoneLabel || 'MAX'})`
      : `${b.title}${b.subtitle ? ' — ' + b.subtitle : ''}`;
    const cssVars = `--ach-bg:${esc(b.color)};--ach-accent:${esc(b.accent)};--ach-frame:${esc(b.frameColor)};`;
    return `<article class="bv-ach-card is-${esc(b.style)}" style="${cssVars}" title="${esc(tipText)}">
      <span class="bv-ach-slot" aria-hidden="true"></span>
      <div class="bv-ach-inner">
        ${bgHtml}
        ${watermark}
        <div class="bv-ach-title">${esc(b.title)}</div>
        ${rarityChipHtml(b)}
        <div class="bv-ach-emblem">${emblem}${b.id === 'damned-soul' ? damnedCageParticlesHtml() : ''}</div>
        <div class="bv-ach-name">${esc(b.displayName || fallbackName)}</div>
        ${pillHtml}
        ${evoPipsHtml}
        ${metricHtml}
      </div>
      <div class="bv-ach-footer">${esc(b.footer)}</div>
      ${frameHtml}
    </article>`;
  }
  function buildAchCardBackMarkup(b, fallbackName) {
    // Card back built only from real badge fields; missing fields stay hidden.
    const rows = [];
    const isDamned = b.id === 'damned-soul' && b.damnedCollector;
    if (isDamned) {
      rows.push(`<div class="bv-damned-speech"><span class="bv-damned-speech-skull" aria-hidden="true">${achievementIconSvg('skull')}</span><p class="bv-damned-speech-text">${esc(b.logicNote)}</p></div>`);
      rows.push(`<a class="bv-damned-collector-link" data-damned-collector="${esc(b.damnedCollector)}" href="${esc(damnedCollectorHref(b.damnedCollector))}">GO TO ${esc(b.damnedCollector)} PROFILE \u2192</a>`);
    } else {
      if (b.subtitle) rows.push(`<p class="bv-ach3d-back-sub">${esc(b.subtitle)}</p>`);
      if (b.logicNote) rows.push(`<p class="bv-ach3d-back-note">${esc(b.logicNote)}</p>`);
    }
    if (Number(b.evolutionMax || 0) > 1) {
      rows.push(`<p class="bv-ach3d-back-note">Stage ${Number(b.evolutionStage || 0)} of ${Number(b.evolutionMax)}${(b.evolutionTrail || []).length ? ' · ' + esc((b.evolutionTrail || []).join(' → ')) : ''}</p>`);
      if (b.nextMilestoneLabel) rows.push(`<p class="bv-ach3d-back-note">Next: ${esc(b.nextMilestoneLabel)}</p>`);
    }
    const chips = [];
    const rarityTier = achievementRarityOf(b);
    chips.push(`<span class="bv-ach-rarity-chip is-${rarityTier.toLowerCase()}">${rarityTier}</span>`);
    if (b.id !== 'trickster' && b.id !== 'damned-soul') chips.push('<span>EARNED</span>');
    if (isDamned && b.damnedCycle) chips.push(`<span>CYCLE #${esc(b.damnedCycle)}</span>`);
    if (b.badgeLabel) chips.push(`<span>${esc(b.badgeLabel)}</span>`);
    if (b.metricValue || b.metricLabel) chips.push(`<span>${esc(b.metricValue || b.metricLabel)}</span>`);
    const cssVars = `--ach-bg:${esc(b.color)};--ach-accent:${esc(b.accent)};--ach-frame:${esc(b.frameColor)};`;
    return `<div class="bv-ach3d-back is-${esc(b.style)}" style="${cssVars}">
      <span class="bv-ach3d-back-mark" aria-hidden="true">${achievementIconSvg(b.icon)}</span>
      <div class="bv-ach3d-back-kicker">WOTAN RACE // ACHIEVEMENT</div>
      <div class="bv-ach3d-back-title">${esc(b.title)}</div>
      ${rows.join('')}
      ${chips.length ? `<div class="bv-ach3d-back-chips">${chips.join('')}</div>` : ''}
      <div class="bv-ach3d-back-name">${esc(b.displayName || fallbackName)}</div>
      <div class="bv-ach3d-back-footer">${esc(b.footer || 'WOTAN RACE')}</div>
    </div>`;
  }
  function openAchCard3d(b, fallbackName, sourceCard) {
    if (!b) return;
    // [new-year-fx-hook] Integration point for the fireworks/eye modules
    // (agents 3/4/5): a module loaded before this file (or any time before
    // the click) registers window.WotanNewYearFx.play({ badge, year,
    // fallbackName, sourceCard, onClose }) and returns true when it takes
    // over the presentation (2026: fireworks; 2027: 6s fireworks + happy
    // audio, explosion at 7s into the all-seeing eye + sinister music,
    // then it removes its own overlay, calls onClose() and the profile
    // ACHIEVEMENTS tab is back in view). Until a module registers, these
    // four badges open the normal drag-to-turn 3D card below.
    const newYearFxYear = { last_ride_2026: 2026, final_winner_2026: 2026, new_era_racer: 2027, battle_world_conqueror: 2027 }[String(b.id || '').toLowerCase()];
    if (newYearFxYear && window.WotanNewYearFx && typeof window.WotanNewYearFx.play === 'function') {
      try {
        if (window.WotanNewYearFx.play({ badge: b, year: newYearFxYear, fallbackName, sourceCard, dynastyStreakLevel: b.dynastyStreakLevel || 0, onClose: () => {} })) return;
      } catch (_) { /* fall through to the 3D card */ }
    }
    document.getElementById('bvAchCard3dModal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'bvAchCard3dModal';
    overlay.className = 'bv-ach3d-overlay';
    overlay.innerHTML = `<div class="bv-ach3d-stage" role="dialog" aria-modal="true" aria-label="${esc(b.title)} achievement card">
      <button type="button" class="bv-ach3d-close" aria-label="Close card">×</button>
      <div class="bv-ach3d-shadow" aria-hidden="true"></div>
      <div class="bv-ach3d-scene">
        <div class="bv-ach3d-card">
          <div class="bv-ach3d-face bv-ach3d-face-front"><div class="bv-ach3d-front-slot"></div><span class="bv-ach3d-gloss" aria-hidden="true"></span></div>
          <div class="bv-ach3d-face bv-ach3d-face-back">${buildAchCardBackMarkup(b, fallbackName)}<span class="bv-ach3d-gloss" aria-hidden="true"></span></div>
          <span class="bv-ach3d-edge bv-ach3d-edge-left" aria-hidden="true"></span>
          <span class="bv-ach3d-edge bv-ach3d-edge-right" aria-hidden="true"></span>
          <span class="bv-ach3d-edge bv-ach3d-edge-top" aria-hidden="true"></span>
          <span class="bv-ach3d-edge bv-ach3d-edge-bottom" aria-hidden="true"></span>
        </div>
      </div>
      <div class="bv-ach3d-hint">DRAG TO TURN THE CARD · CLICK OUTSIDE OR PRESS ESC TO CLOSE</div>
    </div>`;
    const slot = overlay.querySelector('.bv-ach3d-front-slot');
    if (sourceCard) {
      const front = sourceCard.cloneNode(true);
      front.removeAttribute('data-ach-card-index');
      front.removeAttribute('data-ach-deck-index');
      front.removeAttribute('data-damned-license-card');
      front.removeAttribute('tabindex');
      front.removeAttribute('role');
      front.removeAttribute('aria-haspopup');
      front.removeAttribute('title');
      slot.appendChild(front);
    } else {
      slot.innerHTML = buildAchCardMarkup(b, fallbackName);
    }
    document.body.appendChild(overlay);
    const card = overlay.querySelector('.bv-ach3d-card');
    const shadow = overlay.querySelector('.bv-ach3d-shadow');
    let rotX = -8, rotY = -18, dragging = false, lastX = 0, lastY = 0;
    const applyRot = () => {
      card.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      const gloss = 50 + 42 * Math.sin(rotY * Math.PI / 180);
      overlay.style.setProperty('--ach3d-gloss-x', gloss.toFixed(1) + '%');
      const flat = Math.abs(Math.cos(rotY * Math.PI / 180));
      shadow.style.transform = `translateX(-50%) scaleX(${(0.35 + 0.65 * flat).toFixed(3)})`;
      shadow.style.opacity = String(0.45 + 0.4 * flat);
    };
    applyRot();
    const onMove = event => {
      if (!dragging) return;
      rotY += (event.clientX - lastX) * 0.55;
      rotX -= (event.clientY - lastY) * 0.4;
      rotX = Math.max(-72, Math.min(72, rotX));
      lastX = event.clientX; lastY = event.clientY;
      applyRot();
    };
    const endDrag = () => {
      dragging = false;
      card.classList.remove('is-dragging');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', endDrag);
      document.removeEventListener('pointercancel', endDrag);
    };
    const close = () => { endDrag(); overlay.remove(); };
    overlay.querySelector('.bv-ach3d-scene').addEventListener('pointerdown', event => {
      if (event.target.closest && event.target.closest('a[data-damned-collector]')) return; /* link stays clickable */
      dragging = true; lastX = event.clientX; lastY = event.clientY;
      card.classList.add('is-dragging');
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);
      event.preventDefault();
    });
    let downX = 0, downY = 0, downInside = false;
    overlay.addEventListener('pointerdown', event => {
      downX = event.clientX; downY = event.clientY;
      downInside = event.target !== overlay;
    });
    overlay.addEventListener('click', event => {
      // A drag that ends outside the card fires click on the overlay
      // (common ancestor): only a real outside click (pointerdown also
      // outside, no drag distance) closes the card.
      const dragged = Math.hypot(event.clientX - downX, event.clientY - downY) > 6;
      const collectorLink = event.target.closest && event.target.closest('a[data-damned-collector]');
      if (collectorLink) {
        event.preventDefault();
        const collector = collectorLink.getAttribute('data-damned-collector') || '';
        const href = collectorLink.getAttribute('href') || '';
        close();
        if (collector && window.WotanBayviewProfilePopup) window.WotanBayviewProfilePopup.open(collector);
        else if (href) window.location.href = href;
        return;
      }
      if (event.target.closest('.bv-ach3d-close')) { close(); return; }
      if (event.target === overlay && !downInside && !dragged) close();
    });
    overlay.querySelector('.bv-ach3d-close').focus();
  }
  /* RANDOM deck (owner order 2026-12-31): no forced
     interleaving. True random draw weighted by each badge's status
     (small scale inside 0-100: 29.6 top, 4.0 floor, owner correction 2026-12-31): key = u^(1/status),
     highest keys first, so important badges tend to the front
     without ever becoming a fixed order. Status lives here, the
     single source the profile deck reads; a def may override it
     with its own numeric `status` field. */
  const ACHIEVEMENT_STATUS = {
    'columns-of-hell': 29.6,
    'altar-of-sacrifice': 29.0,
    'damned-soul': 28.0,
    'goat_winners': 27.2,
    'wins_999': 26.7,
    'bug_bounty': 26.1,
    'milionario': 25.3,
    'wins_666': 24.5,
    'final_winner_2026': 24.0,
    'battle_world_conqueror': 23.5,
    'xmas_winner': 22.7,
    'wins_333': 21.9,
    'cards_5v5_10': 21.3,
    'survivor_9x': 20.8,
    'cards_3v3_10': 20.3,
    'cards_1v1_10': 19.7,
    'wins_111': 18.7,
    'cards_5v5_5': 18.1,
    'survivor_7x': 17.6,
    'cards_3v3_5': 17.1,
    'goat_registered': 16.5,
    'cards_1v1_5': 16.0,
    'cards_forge_5': 15.5,
    'survivor_5x': 14.9,
    'wins_33': 13.9,
    'new_era_racer': 13.3,
    'last_ride_2026': 12.8,
    'cards_5v5_1': 12.3,
    'survivor_3x': 11.7,
    'xmas_2026': 11.2,
    'cards_3v3_1': 10.7,
    'cards_1v1_1': 10.1,
    'cards_forge_3': 9.6,
    'survivor_1x': 9.1,
    'wins_11': 8.0,
    'cards_forge_1': 7.5,
    'trickster': 4.0
  };
  function achievementStatusOf(badge) {
    const own = Number(badge && badge.status);
    if (Number.isFinite(own) && own > 0) return Math.min(30, own); /* owner 2026-12-31: small scale, cap override at 30 */
    const table = ACHIEVEMENT_STATUS[String((badge && badge.id) || '').toLowerCase()];
    return table != null ? table : 6;
  }
  function weightedRandomBadges(badges, count) {
    return (badges || [])
      .map(b => ({ b, key: Math.pow(Math.random(), 1 / Math.max(1, achievementStatusOf(b))) }))
      .sort((x, y) => y.key - x.key)
      .slice(0, count)
      .map(x => x.b);
  }
  function renderAchievementsSection(name, winsOverride) {
    const badges = getPlayerAchievements(name, winsOverride);
    const damnedOnly = badges.find(b => b.id === 'damned-soul') || null;
    if (damnedOnly) {
      /* Collected victim, main profile (owner order 2026-12-30): the
         achievements deck is removed here - driver license + the white
         DAMNED SOUL achievement only. Every badge still lives in the
         ACHIEVEMENTS tab (renderAchievementsTabHtml, untouched).
         DAMNEDFLOW (owner order 2026-12-30 17:38): this ACHIEVEMENT
         card opens the drag-to-turn 3D card like every achievement;
         the GO TO <collector> PROFILE link lives only on the 3D back.
         The driver license next to it opens the DMV list instead. */
      achDeckBadges = [damnedOnly];
      achDeckName = name;
      const damnedAchCard = buildAchCardMarkup(damnedOnly, name)
        .replace('<article ', '<article data-ach-deck-index="0" tabindex="0" role="button" aria-haspopup="dialog" aria-label="DAMNED SOUL achievement. Open the 3D card" ');
      return `<section class="bv-profile-achievements is-damned-only"><header class="bv-ach-head"><div class="bv-status-title-wrap"><h3>DAMNED SOUL</h3></div><span>COLLECTED</span></header><div class="bv-ach-deck is-damned-only">${damnedAchCard}</div></section>`;
    }
    const storedFeaturedIds = knownFeaturedIds(name);
    const featuredIds = (social && Array.isArray(social.featuredAchievements)) ? social.featuredAchievements : (storedFeaturedIds || []);
    if (!socialLoaded && storedFeaturedIds === null && badges.length) {
      /* Featured unknown yet (first visit, profileSocial pending):
         never paint a RANDOM deck that may flip to FEATURED. */
      achDeckBadges = [];
      achDeckName = name;
      return `<section class="bv-profile-achievements"><header class="bv-ach-head"><div class="bv-status-title-wrap"><h3>ACHIEVEMENTS</h3></div><span>${badges.length} ${badges.length === 1 ? 'BADGE' : 'BADGES'}</span></header><div class="bv-ach-empty"><span>LOADING ACHIEVEMENTS…</span><small></small></div></section>`;
    }
    const featured = featuredIds.map(id => badges.find(b => String(b.id) === String(id))).filter(Boolean).slice(0, 3);
    const isFeatured = featured.length > 0;
    const shown = isFeatured ? featured : weightedRandomBadges(badges, 3);
    const modeLabel = isFeatured ? 'FEATURED' : 'RANDOM';
    const ownerBtn = (social && social.isOwner && !(badges.length === 1 && badges[0].id === 'trickster')) ? `<button type="button" class="bv-featured-choose" data-featured-achievements>CHOOSE 3</button>` : '';
    achDeckBadges = shown;
    achDeckName = name;
    const body = badges.length
      ? `<div class="bv-ach-deck">${shown.map((b, i) => buildAchCardMarkup(b, name).replace('<article ', `<article data-ach-deck-index="${i}" tabindex="0" role="button" aria-haspopup="dialog" `)).join('')}</div>`
      : `<div class="bv-ach-empty"><span>${achievementsData ? 'NO ACHIEVEMENTS YET' : 'LOADING ACHIEVEMENTS…'}</span><small>${achievementsData ? 'Win 11+ Bayview races or join events to unlock badges.' : ''}</small></div>`;
    return `<section class="bv-profile-achievements"><header class="bv-ach-head"><div class="bv-status-title-wrap"><h3>ACHIEVEMENTS</h3><span class="bv-ach-mode ${isFeatured ? 'is-featured' : 'is-random'}">${modeLabel}</span>${ownerBtn}</div><span>${badges.length} ${badges.length === 1 ? 'BADGE' : 'BADGES'}</span></header>${body}</section>`;
  }
  function featuredCarCandidates(name, profile, carSummary) {
    const out = [], seen = new Set();
    const push = (car) => { const c = String(car || '').trim(); if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); out.push(c); } };
    ((carSummary && carSummary.list) || []).forEach(c => push(c.car));
    push(profileRecords && profileRecords.lastObservedCar);
    push(profile && profile.car);
    push(profileRecords && profileRecords.car);
    push(profileRecords && profileRecords.backupCar);
    push(profile && profile.backupCar);
    return out;
  }
  /* COLLECTED-CARS (owner order 2026-12-30): a harvested victim's car
     fills the COLLECTED CARS slots first, CENTER slot first (owner order
     2026-12-30: section centered, the first collected car of each DOOM
     always in the middle of the 3, then left, then right), generic for
     ANY collector. Source of truth = recorded harvest
     (collectorHarvestsFor: backend getSoulCollectorState + seed cache),
     enriched by data/player_cars.json doomCollection (car label, plate,
     country, garage slug, render image) and by the victim profile
     (car/country). No harvest + no doomCollection entry for this
     collector = no collected car is invented. Render images are real
     garage-engine renders keyed by garage slug, never drawn cars. */
  const COLLECTED_CAR_RENDERS = {
    /* real garage-engine render (Cofre assets), embedded as data URI:
       GitHub push_files is UTF-8 only, binary jpg cannot ship as file */
    animosity: 'data:image/jpeg;base64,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',
  };
  function collectedCarSlug(nick) {
    return String(nick || '').trim().toLowerCase().replace(/-+$/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function collectedCarsFor(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return [];
    const wotanAliases = new Set(['wotan', 'wotan_race', 'wotan__race', 'wotan_lineup', 'wotan_33', 'wotan_youtube']);
    const isCollector = c => {
      const ck = String(c || '').trim().toLowerCase();
      return ck === key || (wotanAliases.has(ck) && wotanAliases.has(key));
    };
    const byVictim = new Map();
    const put = (victim, patch) => {
      const vk = String(victim || '').trim().toLowerCase();
      if (!vk || vk === key) return;
      const cur = byVictim.get(vk) || { victim: String(victim).trim(), cycle: 1, carLabel: '', plate: '', country: '', countryCode: '', garageSlug: '', image: '', trophies: 0 };
      Object.keys(patch).forEach(k => { if (patch[k] === '' || patch[k] == null) return; if (k === 'trophies' && cur.trophies > 0) return; cur[k] = patch[k]; });
      byVictim.set(vk, cur);
    };
    collectorHarvestsFor(name).forEach(h => put(h.target, { cycle: h.cycle || 1, trophies: h.targetWins > 0 ? h.targetWins : 0 }));
    const vault = (playerCarsData && Array.isArray(playerCarsData.doomCollection)) ? playerCarsData.doomCollection : [];
    vault.forEach(dc => {
      if (!dc || dc.hidden || !isCollector(dc.collector || 'wotan')) return;
      put(dc.nickname, {
        carLabel: String(dc.carLabel || dc.carId || '').trim(),
        plate: String(dc.plate || '').trim(),
        country: String(dc.country || '').trim(),
        countryCode: String(dc.countryCode || '').trim().toLowerCase(),
        garageSlug: String(dc.garageSlug || '').trim(),
        image: String(dc.image || dc.thumb || '').trim(),
        trophies: [dc.trophies, dc.targetWins].map(Number).find(n => Number.isFinite(n) && n > 0) || 0,
      });
    });
    const rootPfx = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    return Array.from(byVictim.values()).sort((a, b) => (a.cycle - b.cycle) || a.victim.localeCompare(b.victim)).map(entry => {
      let victimProfile = {};
      try { victimProfile = (provider && provider.getProfile && provider.getProfile(entry.victim)) || {}; } catch (_) {}
      const slug = entry.garageSlug || collectedCarSlug(entry.victim);
      const render = COLLECTED_CAR_RENDERS[slug] || '';
      const imagePath = entry.image || render;
      const image = imagePath ? (/^(https?:)?\/\//.test(imagePath) || imagePath.startsWith('/') || imagePath.startsWith('data:') ? imagePath : rootPfx + imagePath) : '';
      let countryCode = entry.countryCode || String(victimProfile.countryCode || '').trim().toLowerCase();
      if (!/^[a-z]{2}$/.test(countryCode) && window.WotanApp && window.WotanApp.resolveCountryCode) {
        countryCode = String(window.WotanApp.resolveCountryCode(entry.country || victimProfile.nationality || '') || '').trim().toLowerCase();
      }
      return {
        victim: entry.victim,
        cycle: entry.cycle,
        carLabel: entry.carLabel || String(victimProfile.car || '').trim() || 'COLLECTED CAR',
        plate: entry.plate,
        countryCode: /^[a-z]{2}$/.test(countryCode) ? countryCode : '',
        garageSlug: slug,
        image,
        trophies: entry.trophies > 0 ? Math.floor(entry.trophies) : 0,
      };
    });
  }
  function renderFeaturedCars(name, profile, carSummary) {
    const chosen = (social && Array.isArray(social.featuredCars)) ? social.featuredCars.slice(0, 3) : [];
    const showcase = (social && Array.isArray(social.carShowcase)) ? social.carShowcase : [];
    const isOwner = Boolean(social && social.isOwner);
    const collected = collectedCarsFor(name).slice(0, 3);
    const collectedLabels = new Set(collected.map(c => c.carLabel.toLowerCase()));
    const featured = chosen.map((car, i) => ({ car: String(car || '').trim(), key: showcase[i] || '' }))
      .filter(f => f.car && !collectedLabels.has(f.car.toLowerCase()));
    const filled = Math.min(3, collected.length + featured.length);
    /* Centered section: 1st harvest -> center slot, 2nd -> left, 3rd ->
       right, so the first collected car never leaves the middle. */
    const collectedBySlot = [null, null, null];
    [1, 0, 2].forEach((slot, i) => { if (collected[i]) collectedBySlot[slot] = collected[i]; });
    let featuredIdx = 0;
    const slots = [0, 1, 2].map(i => {
      const got = collectedBySlot[i];
      if (got) {
        const flag = got.countryCode
          ? `<img class="bv-collected-car-flag" src="https://flagcdn.com/w160/${esc(got.countryCode)}.png" alt="${esc(got.countryCode.toUpperCase())}" loading="lazy">`
          : '';
        /* Owner rule 2026-12-30 21:23: white text = car name ONLY; the
           victim nickname lives ONLY in the lower frame (flag | yellow
           nickname | green trophy + number, no trophy word). alt/title
           carry no nickname either: exactly 1x per slot. */
        const trophySvg = '<svg class="bv-collected-car-trophy-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1a5 5 0 0 0 5 5c.54 0 1.05-.09 1.53-.25A6 6 0 0 0 11 15.92V18H7v2h10v-2h-4v-2.08a6 6 0 0 0 1.47-3.17c.48.16.99.25 1.53.25a5 5 0 0 0 5-5V7a2 2 0 0 0-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>';
        const inner = `${got.image ? `<img class="bv-featured-car-img is-collected-car-img" src="${esc(got.image)}" alt="${esc(got.carLabel)}" loading="lazy">` : ''}<span class="bv-featured-car-name">${esc(got.carLabel)}</span><span class="bv-collected-car-owner">${flag}<strong class="bv-collected-car-nick">${esc(got.victim)}</strong>${got.trophies > 0 ? `<span class="bv-collected-car-trophies">${trophySvg}${got.trophies.toLocaleString('en-US')}</span>` : ''}</span>`;
        const video = collectedCarVideoFor(name, got.victim);
        return `<div class="bv-featured-car-slot is-filled is-collected${i === 1 ? ' is-center-slot' : ''}${video ? ' has-collected-video' : ''}" title="Collected car">${inner}${video ? collectedVideoOverlayHtml(video) : ''}</div>`;
      }
      const feat = featured[featuredIdx++];
      const car = feat ? feat.car : '';
      const key = feat ? feat.key : '';
      const src = key ? cachedMediaSrc(key) : '';
      const inner = car
        ? `${src || key ? `<img class="bv-featured-car-img"${src ? ` src="${esc(src)}"` : ' style="display:none"'}${key ? ` data-featured-car-key="${esc(key)}"` : ''} alt="${esc(car)}">` : ''}<span class="bv-featured-car-name">${esc(car)}</span>`
        : `<span class="bv-featured-car-plus" aria-hidden="true">+</span><span class="bv-featured-car-empty">${isOwner ? 'SELECT CAR' : 'EMPTY SLOT'}</span>`;
      return isOwner
        ? `<button type="button" class="bv-featured-car-slot${car ? ' is-filled' : ' is-empty'}" data-featured-cars title="Choose your 3 collected cars">${inner}</button>`
        : `<div class="bv-featured-car-slot${car ? ' is-filled' : ' is-empty'}">${inner}</div>`;
    }).join('');
    return `<section class="bv-featured-cars"><header class="bv-featured-cars-head"><h3>COLLECTED CARS</h3><span>${filled}/3</span></header><div class="bv-featured-cars-row">${slots}</div></section>`;
  }
  /* COLLECTED-CAR VIDEO (owner order 2026-12-30 19:05): hover over the
     collected car shows PLAY + caption; play opens the TikTok embed inside
     a frame over the profile (the slot is far too small for a vertical
     video). Explicit collector|victim -> video map, fail-closed: any
     other pair renders exactly as before. The TikTok iframe is created
     only on play click (zero weight before); hover/focus only preconnects.
     Touch: first tap on the slot reveals PLAY, tap on PLAY opens. */
  const COLLECTED_CAR_VIDEOS = {
    'kireee|animosity-': { videoId: '7725011683047001352', caption: 'Kireee recorded his own perspective sacrificing Animosity- 💀' },
  };
  function collectedCarVideoFor(collector, victim) {
    const key = String(collector || '').trim().toLowerCase() + '|' + String(victim || '').trim().toLowerCase();
    return COLLECTED_CAR_VIDEOS[key] || null;
  }
  function collectedVideoOverlayHtml(video) {
    return `<div class="bv-collected-video-overlay"><button type="button" class="bv-collected-video-play" data-collected-video-play="${esc(video.videoId)}" data-collected-video-caption="${esc(video.caption)}" aria-label="Play video: ${esc(video.caption)}"><span class="bv-collected-video-play-icon" aria-hidden="true"></span><span class="bv-collected-video-play-label">PLAY</span></button><p class="bv-collected-video-caption">${esc(video.caption)}</p></div>`;
  }
  let collectedVideoPreconnected = false;
  function preconnectCollectedVideo() {
    if (collectedVideoPreconnected) return;
    collectedVideoPreconnected = true;
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = 'https://www.tiktok.com';
    document.head.appendChild(link);
  }
  /* The embed/v2 player is capped at 325x578 inside a white page body;
     the iframe gets that exact box and is scaled uniformly to the frame
     (scale 1 at full size) so no white strip can appear around it. */
  function fitCollectedVideo(modal) {
    const embed = modal.querySelector('.bv-collected-video-embed');
    const iframe = embed && embed.querySelector('iframe');
    if (!embed || !iframe || !embed.clientWidth) return;
    const scale = embed.clientWidth / 325;
    iframe.style.transform = scale === 1 ? '' : `scale(${scale})`;
  }
  function closeCollectedVideo(modal) {
    const back = modal._bvVideoReturnFocus;
    modal.remove();
    document.removeEventListener('keydown', modal._bvVideoOnKey, true);
    window.removeEventListener('resize', modal._bvVideoOnResize);
    if (back && document.body.contains(back)) back.focus();
  }
  function openCollectedVideo(playBtn) {
    document.querySelectorAll('.bv-collected-video-modal').forEach(m => closeCollectedVideo(m));
    const videoId = String(playBtn.dataset.collectedVideoPlay || '').replace(/[^0-9]/g, '');
    if (!videoId) return;
    const caption = String(playBtn.dataset.collectedVideoCaption || '');
    const modal = document.createElement('div');
    modal.className = 'bv-collected-video-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', caption);
    modal.innerHTML = `<div class="bv-collected-video-frame"><button type="button" class="bv-collected-video-close" aria-label="Close video">&times;</button><div class="bv-collected-video-embed"><iframe src="https://www.tiktok.com/embed/v2/${videoId}" title="${esc(caption)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen scrolling="no" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="bv-collected-video-modal-caption">${esc(caption)}</p></div>`;
    modal._bvVideoReturnFocus = playBtn;
    modal._bvVideoOnKey = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeCollectedVideo(modal);
    };
    modal.addEventListener('click', event => {
      if (event.target === modal || event.target.closest('.bv-collected-video-close')) closeCollectedVideo(modal);
    });
    modal._bvVideoOnResize = () => fitCollectedVideo(modal);
    document.addEventListener('keydown', modal._bvVideoOnKey, true);
    window.addEventListener('resize', modal._bvVideoOnResize);
    document.body.appendChild(modal);
    fitCollectedVideo(modal);
    modal.querySelector('.bv-collected-video-close').focus();
  }
  if (!window.__bvCollectedVideoWired) {
    window.__bvCollectedVideoWired = true;
    document.addEventListener('mouseover', event => {
      if (event.target.closest && event.target.closest('.has-collected-video')) preconnectCollectedVideo();
    });
    document.addEventListener('focusin', event => {
      const play = event.target.closest && event.target.closest('[data-collected-video-play]');
      if (!play) return;
      preconnectCollectedVideo();
      /* keyboard focus only: a touch tap also focuses the button, and
         revealing here would let that same first tap open the video */
      const slot = play.closest('.has-collected-video');
      if (slot && play.matches(':focus-visible')) slot.classList.add('is-video-revealed');
    });
    document.addEventListener('click', event => {
      const hoverCapable = Boolean(window.matchMedia && window.matchMedia('(hover: hover)').matches);
      const play = event.target.closest && event.target.closest('[data-collected-video-play]');
      if (play) {
        const slot = play.closest('.has-collected-video');
        const revealed = Boolean(slot && slot.classList.contains('is-video-revealed'));
        if (!revealed && !hoverCapable) { if (slot) slot.classList.add('is-video-revealed'); return; }
        openCollectedVideo(play);
        return;
      }
      const slot = event.target.closest && event.target.closest('.has-collected-video');
      document.querySelectorAll('.has-collected-video.is-video-revealed').forEach(s => { if (s !== slot) s.classList.remove('is-video-revealed'); });
      if (slot && !hoverCapable) slot.classList.toggle('is-video-revealed');
    });
  }
  function openFeaturedPicker(kind) {
    document.getElementById('bvFeaturedPickerModal')?.remove();
    const isCars = kind === 'cars';
    const profile = provider && provider.getProfile(currentName) || {};
    const items = isCars
      ? featuredCarCandidates(currentName, profile, buildDynamicCarBreakdown(getRaceList(currentName))).map(car => ({ value: car, label: car }))
      : getPlayerAchievements(currentName, resolveDriverWins(currentName)).map(b => ({ value: String(b.id), label: b.title }));
    const current = ((isCars ? social && social.featuredCars : social && social.featuredAchievements) || []).map(String);
    const modal = document.createElement('div');
    modal.id = 'bvFeaturedPickerModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="Choose featured ${isCars ? 'cars' : 'achievements'}"><header><div><span>WOTAN RACE // FEATURED</span><strong>${isCars ? 'YOUR 3 COLLECTED CARS' : 'YOUR 3 ACHIEVEMENTS'}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body"><p class="bv-featured-picker-note">Pick up to 3, in display order.</p><div class="bv-featured-picker-list">${items.length ? items.map(it => `<label class="bv-featured-picker-item"><input type="checkbox" value="${esc(it.value)}"${current.includes(it.value) ? ' checked' : ''}><span>${esc(it.label)}</span></label>`).join('') : '<p class="bv-profile-data-empty">Nothing to choose yet.</p>'}</div><div class="bv-featured-picker-actions"><span class="bv-featured-picker-status" role="status" aria-live="polite"></span><button type="button" class="bv-featured-picker-save">SAVE</button></div></div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-profile-data-close]')) modal.remove(); });
    modal.addEventListener('change', () => {
      const checked = [...modal.querySelectorAll('input:checked')];
      if (checked.length > 3) { checked[checked.length - 1].checked = false; modal.querySelector('.bv-featured-picker-status').textContent = 'Max 3.'; }
    });
    modal.querySelector('.bv-featured-picker-save').addEventListener('click', async () => {
      const state = authState();
      const status = modal.querySelector('.bv-featured-picker-status');
      if (!state || !state.sessionToken) { status.textContent = 'Sign in first.'; return; }
      const picked = [...modal.querySelectorAll('input:checked')].map(i => i.value).slice(0, 3);
      const payload = { action: 'saveProfileFeatured', sessionToken: state.sessionToken };
      if (isCars) payload.featuredCars = picked; else payload.featuredAchievements = picked;
      status.textContent = 'Saving…';
      try {
        const result = await window.WotanApp.apiPostAction(payload);
        if (!result || !result.ok) throw new Error((result && result.error) || 'Save failed.');
        modal.remove();
        invalidateSocial(currentName);
        await getProfileSocial(true);
        await renderTabRef();
      } catch (error) { status.textContent = error.message || 'Save failed.'; }
    });
  }
  function openAchievementsGuide(name) {
    document.getElementById('bvAchGuideModal')?.remove();
    const defs = getMergedAchievementDefs();
    const driverWins = resolveDriverWins(name);
    const badges = getPlayerAchievements(name, driverWins);
    const activeEvoId = (badges.find(b => b.evolutionMax > 1) || {}).id || '';
    const earnedSet = new Set(badges.map(b => b.id));
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const gridHtml = defs.map(def => {
      const id = String(def.id || '');
      const minWins = WIN_MILESTONE_MAP[id.toLowerCase()] || 0;
      const stage = WIN_MILESTONE_STAGE_MAP[id.toLowerCase()] || 0;
      const hasPassed = minWins > 0 && driverWins >= minWins;
      const isCurrentEvo = id === activeEvoId;
      const earned = minWins > 0 ? hasPassed : earnedSet.has(id);
      const sample = normalizeBadgeCard(def, '', name || 'RACER', minWins || 0, minWins > 0);
      sample.displayName = earned ? (name || 'RACER') : 'RACER';
      if (stage > 0) {
        sample.evolutionStage = stage;
        sample.evolutionMax = BUILTIN_WIN_MILESTONES.length;
      }
      const rule = minWins > 0
        ? `Evo ${stage}/${BUILTIN_WIN_MILESTONES.length}: auto-evolves at ${minWins}+ Bayview Live wins.`
        : (id === 'goat_winners'
            ? 'GOAT Cup Season 1 champions.'
            : (id === 'goat_registered' ? 'Official GOAT Cup Season 1 registrants.' : (def.logicNote || def.subtitle || 'Official Wotan Race badge.')));
      const statusChip = isCurrentEvo
        ? '<i class="bv-lic-guide-now">ACTIVE EVO</i>'
        : (earned ? `<i class="bv-lic-guide-now">${minWins > 0 ? 'EVOLVED ✓' : 'EARNED'}</i>` : '');
      return `<div class="bv-ach-guide-card${earned ? ' is-earned' : ''}">
        <div class="bv-lic-guide-card-top">
          <em>${minWins > 0 ? `EVO STAGE ${stage}` : 'EVENT'}</em>
          ${statusChip}
        </div>
        <div class="bv-lic-guide-preview">${buildAchCardMarkup(sample, sample.displayName)}</div>
        <strong>${esc(def.title)}</strong>
        <p>${esc(rule)}</p>
      </div>`;
    }).join('');
    const modal = document.createElement('div');
    modal.id = 'bvAchGuideModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog bv-ach-guide-dialog" role="dialog" aria-modal="true" aria-label="Achievements details"><header><div><span>WOTAN RACE // ACHIEVEMENTS</span><strong>BADGES &amp; WIN MILESTONES</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body"><div class="bv-ach-guide-grid">${gridHtml}</div><div class="bv-lic-guide-footer"><a class="bv-lic-read-more" href="${esc(rootPrefix)}achievements/">READ MORE →</a></div></div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', ev => { if (ev.target === modal || ev.target.closest('[data-profile-data-close]')) modal.remove(); });
    // Hydrate any PNG layers inside guide modal
    const keys = Array.from(new Set([...modal.querySelectorAll('[data-ach-media-key]')].map(img => img.dataset.achMediaKey).filter(Boolean)));
    for (let i = 0; i < keys.length; i += 12) {
      mediaUrl(keys.slice(i, i + 12)).then(m => {
        if (!document.body.contains(modal)) return;
        modal.querySelectorAll('[data-ach-media-key]').forEach(img => {
          const u = m[img.dataset.achMediaKey];
          if (u) { img.src = u; img.style.display = ''; }
        });
      }).catch(() => {});
    }
  }
  function loadExcommunicado(forceFresh) {
    if (excommData && !forceFresh && (Date.now() - (excommData._loadedAt || 0)) < 120000) {
      return Promise.resolve(excommData);
    }
    if (excommPromise && !forceFresh) return excommPromise;
    const url = new URL('/data/excommunicado.json', window.location.href);
    url.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const req = fetch(url, { cache: forceFresh ? 'no-store' : 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && Array.isArray(d.rules)) {
          const now = Date.now();
          excommData = { rules: d.rules, nicknames: Array.isArray(d.nicknames) ? d.nicknames : [], resets: Array.isArray(d.resets) ? d.resets : [], _loadedAt: now };
          writeJsonCache(EXCOMM_CACHE_KEY, { at: now, rules: excommData.rules, nicknames: excommData.nicknames, resets: excommData.resets });
          return excommData;
        }
        return excommData || { rules: [], nicknames: [], resets: [], _loadedAt: Date.now() };
      })
      .catch(() => excommData || { rules: [], nicknames: [], resets: [], _loadedAt: Date.now() })
      .finally(() => { if (excommPromise === req) excommPromise = null; });
    excommPromise = req;
    return req;
  }
  function isDoombotExcomName(name) {
    const k = String(name || '').trim().toLowerCase();
    return DOOMBOT_EXCOM_NAMES.has(k) || Boolean(doombotExcomData && doombotExcomData.has(k));
  }
  function loadDoombotExcom() {
    if (doombotExcomData) return Promise.resolve(doombotExcomData);
    if (doombotExcomPromise) return doombotExcomPromise;
    const url = new URL('/data/doombot_excommunicado.json', window.location.href);
    url.searchParams.set('v', '20261229antaoreset2');
    doombotExcomPromise = fetch(url, { cache: 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const map = new Map();
        (d && Array.isArray(d.drivers) ? d.drivers : []).forEach(drv => {
          if (drv && drv.name) { /* allowlist = drivers in doombot_excommunicado.json, category cheater|trickster */
            map.set(String(drv.name).trim().toLowerCase(), drv);
          }
        });
        doombotExcomData = map;
        return map;
      })
      .catch(err => { doombotExcomPromise = null; throw err; });
    return doombotExcomPromise;
  }
  function doombotExcomDriver(name) {
    if (!doombotExcomData) return null;
    return doombotExcomData.get(String(name || '').trim().toLowerCase()) || null;
  }
  async function loadDoombotExcomDriver(name) {
    await loadDoombotExcom();
    return doombotExcomDriver(name);
  }
  function excomFmtTime(sec) {
    if (sec == null || !Number.isFinite(Number(sec))) return '';
    const t = Number(sec);
    return `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  }
  function excomProfileRecords(drv) {
    const races = (Array.isArray(drv.races) ? drv.races : []).slice().sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));
    const recentRaces = races.map(r => ({
      id: r.id,
      raceNumber: r.n || '—',
      finishedAt: r.ts,
      pos: String(r.pos),
      position: String(r.pos),
      time: '', /* excommunicado: no times shown */
      gap: '',
      car: r.car || '',
      carSource: r.car ? 'race' : '',
      winner: r.pos === 1,
      winnerTime: '',
      silverSkullEarned: false,
      goldSkullEarned: false,
      goldSkullCount: 1,
    }));
    const carMap = new Map();
    races.forEach(r => {
      if (!r.car) return;
      const e = carMap.get(r.car) || { car: r.car, races: 0, wins: 0, podiums: 0, bestTime: '', bestSec: null, lastUsedAt: 0 };
      e.races += 1;
      if (r.pos === 1) e.wins += 1;
      if (Number.isInteger(r.pos) && r.pos <= 3) e.podiums += 1;
      if (r.pos === 1 && r.time != null && (e.bestSec == null || r.time < e.bestSec)) { e.bestSec = r.time; e.bestTime = excomFmtTime(r.time); }
      if (Number(r.ts || 0) > e.lastUsedAt) e.lastUsedAt = Number(r.ts || 0);
      carMap.set(r.car, e);
    });
    return {
      version: 1, ok: true, nickname: drv.name,
      nationality: drv.nationality || '', countryCode: drv.countryCode || '',
      car: drv.car || '', profileCar: drv.car || '', lastObservedCar: drv.mainCar || drv.car || '',
      recordedRaces: Number(drv.recordedRaces || races.length),
      totalRaces: Number(drv.recordedRaces || races.length),
      wins: Number(drv.stats && drv.stats.wins || 0),
      podiums: Number(drv.podiums || 0),
      bestTime: '', lastPlayedAt: Number(drv.stats && drv.stats.last || 0),
      goldSkulls: Number(drv.goldSkulls || 0), silverSkulls: Number(drv.silverSkulls || 0), bronzeSkulls: Number(drv.bronzeSkulls || 0),
      totalBountyValue: 0, totalPrize: '$0', /* bounty is not collectable / not shown */
      recentRaces, latest: recentRaces.slice(0, 10),
      carStats: Array.from(carMap.values()).map(({ bestSec, ...rest }) => Object.assign({}, rest, { bestTime: '' })),
      updatedAt: Number(drv.stats && drv.stats.last || 0),
      excommunicado: true, banned: true, goldMultiplier: Number(drv.goldMultiplier || 1),
      doombotExcom: true, coverage: drv.coverage || '', coverageNote: drv.note || '',
    };
  }
  function excomReading(drv) {
    const st = drv.stats || {};
    return {
      insufficient: false, score: Number(st.score || 0), band: doombotBand(Number(st.score || 0)),
      plays: Number(st.plays || 0), wins: Number(st.wins || 0), winrate: Number(st.winrate || 0),
      medWin: st.medWin != null ? Number(st.medWin) : null, z: Number(st.z || 0),
      gap: st.gap != null ? Number(st.gap) : null, floor: Number(st.floor || 0),
      mainCar: drv.mainCar ? [drv.mainCar, Number(st.mainCarPlays || 0)] : null,
      carMed: st.carMed != null ? Number(st.carMed) : null,
      otherBest: st.otherBest != null ? Number(st.otherBest) : null,
      carDelta: st.carDelta != null ? Number(st.carDelta) : null,
      best: st.best != null ? Number(st.best) : null,
      sub110: Number(st.sub110 || 0), sub109: Number(st.sub109 || 0), sub108: Number(st.sub108 || 0),
      debut: st.debut || null, excommunicado: true,
    };
  }
  function excomDriverAggregate(drv) {
    const st = drv.stats || {};
    const cars = new Map(); const carTimes = new Map();
    (Array.isArray(drv.races) ? drv.races : []).forEach(r => {
      if (!r.car || r.time == null || !Number.isInteger(r.pos)) return;
      cars.set(r.car, (cars.get(r.car) || 0) + 1);
      if (!carTimes.has(r.car)) carTimes.set(r.car, []);
      carTimes.get(r.car).push(Number(r.time));
    });
    return {
      name: drv.name, plays: Number(st.plays || 0), wins: Number(st.wins || 0),
      best: st.best != null ? Number(st.best) : null,
      sub110: Number(st.sub110 || 0), sub109: Number(st.sub109 || 0), sub108: Number(st.sub108 || 0),
      cars, carTimes,
    };
  }
  function excommCategoryOf(src) {
    return String((src && src.category) || '').trim().toLowerCase() === 'trickster' ? 'trickster' : 'cheater';
  }
  function tricksterAchievementCard(name) {
    return { id: 'trickster', title: 'TRICKSTER', subtitle: 'Yellow card. Big fault.', badgeLabel: 'YELLOW CARD',
      metricLabel: '', metricValue: 'ALL WINS RESET TO 0', image: '', imageKey: '', bgImage: '', bgImageKey: '',
      frameImage: '', frameImageKey: '', icon: 'shield', style: 'trickster', color: '#3a2f00', accent: '#ffd60a',
      frameColor: '#ffd60a', footer: 'ATTENTION', order: 0, displayName: String(name || '') };
  }
  function matchExcommunicado(name, profile) {
    const raw = String(name || '').trim();
    const lower = raw.toLowerCase();
    const flat = lower.replace(/[^a-z0-9]+/g, '');
    if (/\[BANNED\]/i.test(raw) || raw.includes('████')) return { matched: true, label: raw, goldMultiplier: 1, category: 'cheater' };
    if (profile && (profile.banned === true || profile.excommunicado === true)) {
      return { matched: true, label: String(profile.nickname || raw), goldMultiplier: Math.max(1, Number(profile.goldMultiplier) || 1), category: excommCategoryOf(profile) };
    }
    if (social && social.excommunicado === true) {
      return { matched: true, label: raw, goldMultiplier: 1, category: excommCategoryOf(social) };
    }
    if (!excommData) return null;
    for (const nk of (excommData.nicknames || [])) {
      if (String(nk || '').trim().toLowerCase() === lower) return { matched: true, label: raw, goldMultiplier: 1, category: 'cheater' };
    }
    for (const rule of (excommData.rules || [])) {
      if (!rule || typeof rule !== 'object') continue;
      const mult = Math.max(1, Number(rule.goldMultiplier) || 1);
      if (Array.isArray(rule.exact) && rule.exact.some(ex => String(ex || '').trim().toLowerCase() === lower)) {
        return { matched: true, label: String(rule.label || raw), goldMultiplier: mult, category: excommCategoryOf(rule) };
      }
      if (Array.isArray(rule.required_groups) && rule.required_groups.length) {
        const allOk = rule.required_groups.every(grp => Array.isArray(grp) && grp.some(tok => {
          const t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
          return t && flat.includes(t);
        }));
        if (allOk) return { matched: true, label: String(rule.label || raw), goldMultiplier: mult, category: excommCategoryOf(rule) };
      }
      if (Array.isArray(rule.compound_pairs) && rule.compound_pairs.some(pair => Array.isArray(pair) && pair.length >= 2 && pair.every(tok => {
        const t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        return t && flat.includes(t);
      }))) {
        return { matched: true, label: String(rule.label || raw), goldMultiplier: mult, category: excommCategoryOf(rule) };
      }
    }
    return null;
  }
  function loadContinental(forceFresh) {
    if (continentalData && !forceFresh && (Date.now() - (continentalData._loadedAt || 0)) < 120000) {
      return Promise.resolve(continentalData);
    }
    if (continentalPromise && !forceFresh) return continentalPromise;
    const url = new URL('/data/continental.json', window.location.href);
    url.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const req = fetch(url, { cache: forceFresh ? 'no-store' : 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && d.players && typeof d.players === 'object') {
          const now = Date.now();
          continentalData = { players: d.players, _loadedAt: now };
          writeJsonCache(CONT_CACHE_KEY, { at: now, players: d.players });
          return continentalData;
        }
        return continentalData || { players: {}, _loadedAt: Date.now() };
      })
      .catch(() => continentalData || { players: {}, _loadedAt: Date.now() })
      .finally(() => { if (continentalPromise === req) continentalPromise = null; });
    continentalPromise = req;
    return req;
  }
  function hasContinentalTelemetry(name, profile) {
    const key = String(name || '').trim().toLowerCase();
    if (profile && (profile.continental === true || profile.continentalTelemetry === true)) return true;
    if (social && (social.continental === true || social.continentalTelemetry === true)) return true;
    if (profileRecords && (profileRecords.continental === true || profileRecords.continentalTelemetry === true)) return true;
    if (continentalData && continentalData.players && key && Object.prototype.hasOwnProperty.call(continentalData.players, key)) return true;
    return false;
  }
  function loadKhan(forceFresh) {
    if (khanData && !forceFresh && (Date.now() - (khanData._loadedAt || 0)) < 120000) {
      return Promise.resolve(khanData);
    }
    if (khanPromise && !forceFresh) return khanPromise;
    const url = new URL('/data/khan.json', window.location.href);
    url.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const req = fetch(url, { cache: forceFresh ? 'no-store' : 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && d.players && typeof d.players === 'object') {
          const now = Date.now();
          khanData = { players: d.players, _loadedAt: now };
          writeJsonCache(KHAN_CACHE_KEY, { at: now, players: d.players });
          return khanData;
        }
        return khanData || { players: {}, _loadedAt: Date.now() };
      })
      .catch(() => khanData || { players: {}, _loadedAt: Date.now() })
      .finally(() => { if (khanPromise === req) khanPromise = null; });
    khanPromise = req;
    return req;
  }
  function hasKhanStatus(name, profile) {
    const key = String(name || '').trim().toLowerCase();
    if (profile && (profile.khan === true || profile.khanLeague2027 === true)) return true;
    if (social && (social.khan === true || social.khanLeague2027 === true)) return true;
    if (profileRecords && (profileRecords.khan === true || profileRecords.khanLeague2027 === true)) return true;
    if (khanData && khanData.players && key && Object.prototype.hasOwnProperty.call(khanData.players, key)) return true;
    return false;
  }
  function loadDoom(forceFresh) {
    if (doomData && !forceFresh && (Date.now() - (doomData._loadedAt || 0)) < 120000) {
      return Promise.resolve(doomData);
    }
    if (doomPromise && !forceFresh) return doomPromise;
    const url = new URL('/data/doom.json', window.location.href);
    url.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const req = fetch(url, { cache: forceFresh ? 'no-store' : 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
      const now = Date.now();
      const dmPlayers = (d && d.players && typeof d.players === 'object') ? d.players : {};
      const dmInfernals = (d && d.infernals && typeof d.infernals === 'object') ? d.infernals : {};
      const dmValhallas = (d && d.valhallas && typeof d.valhallas === 'object') ? d.valhallas : {};
      const dmHarvests = (d && Array.isArray(d.harvests)) ? d.harvests : [];
      if (d && typeof d === 'object') {
        doomData = { players: dmPlayers, infernals: dmInfernals, valhallas: dmValhallas, harvests: dmHarvests, _loadedAt: now };
        writeJsonCache(DOOM_CACHE_KEY, { at: now, players: dmPlayers, infernals: dmInfernals, valhallas: dmValhallas, harvests: dmHarvests });
        return doomData;
      }
      return doomData || { players: {}, infernals: {}, valhallas: {}, harvests: [], _loadedAt: now };
      })
      .catch(() => doomData || { players: {}, infernals: {}, valhallas: {}, harvests: [], _loadedAt: Date.now() })
      .finally(() => { if (doomPromise === req) doomPromise = null; });
    doomPromise = req;
    return req;
  }
  function hasDoomStatus(name, profile) {
    const key = String(name || '').trim().toLowerCase();
    if (profile && profile.doom === true) return true;
    if (social && social.doom === true) return true;
    if (profileRecords && profileRecords.doom === true) return true;
    if (doomData && doomData.players && key && Object.prototype.hasOwnProperty.call(doomData.players, key)) return true;
    /* Harvest done, cycle not ended: still DOOM, not INFERNAL yet. */
    const cs = collectorSoulState(name);
    if (cs && cs.pending) return true;
    return false;
  }
  function hasInfernalStatus(name, profile) {
    const cs = collectorSoulState(name);
    if (cs) return cs.sealed;
    if (profile && profile.infernal === true) return true;
    if (social && social.infernal === true) return true;
    if (profileRecords && profileRecords.infernal === true) return true;
    return false;
  }
  function hasValhallaStatus(name, profile) {
    const key = String(name || '').trim().toLowerCase();
    if (profile && profile.valhalla === true) return true;
    if (social && social.valhalla === true) return true;
    if (profileRecords && profileRecords.valhalla === true) return true;
    if (doomData && doomData.valhallas && key && Object.prototype.hasOwnProperty.call(doomData.valhallas, key)) return true;
    const isInf = hasInfernalStatus(name, profile);
    if (!isInf) return false;
    const arc = getPlayerDoomArchive(name);
    const totalTrophies = arc.souls.reduce((acc, s) => acc + Math.max(0, Number(s.winsFrozen || 0)), 0);
    return arc.souls.length >= 3 && totalTrophies >= 333;
  }
  function loadClaimedDrivers(forceFresh) {
    if (claimedPromise && !forceFresh) return claimedPromise;
    const staticUrl = new URL('/data/claimed_drivers.json', window.location.href);
    staticUrl.searchParams.set('_', String(Math.floor(Date.now() / 60000)));
    const api = apiUrl();
    const fastStatic = fetch(staticUrl, { cache: forceFresh ? 'no-store' : 'default' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && Array.isArray(d.claimed)) {
          const s = new Set(d.claimed.map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
          if (!claimedSet || !claimedSet.size) claimedSet = s;
          else s.forEach(x => claimedSet.add(x));
          writeJsonCache(CLAIMED_CACHE_KEY, { at: Date.now(), claimed: Array.from(claimedSet) });
          return claimedSet;
        }
        return null;
      }).catch(() => null);
    const liveRefresh = api
      ? fetch(api + '?action=claimedDrivers' + (forceFresh ? '&_=' + Date.now() : ''), { cache: forceFresh ? 'no-store' : 'default' })
          .then(r => (r.ok ? r.json() : null))
          .then(d => {
            if (d && d.ok && Array.isArray(d.claimed)) {
              if (!claimedSet) claimedSet = new Set();
              d.claimed.forEach(x => { const k = String(x || '').trim().toLowerCase(); if (k) claimedSet.add(k); });
              writeJsonCache(CLAIMED_CACHE_KEY, { at: Date.now(), claimed: Array.from(claimedSet) });
              return claimedSet;
            }
            return claimedSet;
          }).catch(() => claimedSet)
      : Promise.resolve(claimedSet);
    const req = Promise.race([
      fastStatic.then(res => res || liveRefresh),
      liveRefresh,
    ]).then(res => res || claimedSet || new Set()).finally(() => {
      if (claimedPromise === req) claimedPromise = null;
    });
    claimedPromise = req;
    return req;
  }
  function syncClaimedEntry(name, isClaimed) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return;
    if (!claimedSet) claimedSet = new Set();
    let changed = false;
    if (isClaimed && !claimedSet.has(key)) { claimedSet.add(key); changed = true; }
    else if (!isClaimed && claimedSet.has(key)) { claimedSet.delete(key); changed = true; }
    if (changed) writeJsonCache(CLAIMED_CACHE_KEY, { at: Date.now(), claimed: Array.from(claimedSet) });
  }
  function getDriverLicense(name, profile) {
    const p = profile && typeof profile === 'object' ? profile : {};
    const excomm = matchExcommunicado(name, p);
    if (excomm && excomm.matched) {
      const isTrick = excomm.category === 'trickster';
      return {
        tier: 'excommunicado',
        category: isTrick ? 'trickster' : 'cheater',
        issued: true,
        statusLabel: isTrick ? 'ATTENTION' : 'EXCOMM',
        goldMultiplier: excomm.goldMultiplier || 1,
        code: isTrick ? 'YELLOW CARD' : 'BOUNTY',
        name: String(p.nickname || name || ''),
        missing: [],
        discordId: '',
        discordHandle: '',
        nationality: String(p.nationality || ''),
        car: String(p.car || ''),
      };
    }
    const discordId = String(p.discordId || '').trim();
    const discordHandle = String(p.discordHandle || '').trim();
    const nationality = String(p.nationality || (social && social.nationality) || '').trim();
    const car = String(p.car || '').trim();
    // Site + Discord cross-checked drivers (2026-12-27): Diamond even while
    // the worker auto-link has not written their discordId yet. Keep in sync
    // with VERIFIED_DRIVERS in page.bayview_live.js.
    const VERIFIED_SITE_DISCORD = VERIFIED_SEED_SET;
    const verifiedSiteDiscord = liveVerifiedSet ? liveVerifiedSet.has(String(p.nickname || name || '').trim().toLowerCase()) : VERIFIED_SITE_DISCORD.has(String(p.nickname || name || '').trim().toLowerCase());
    const hasDiscord = /^\d{17,20}$/.test(discordId) || verifiedSiteDiscord;
    const hasNation = Boolean(nationality);
    const hasCar = Boolean(car);
    const nickKey = String(name || '').trim().toLowerCase();
    const hasKnownClaim = Boolean((socialLoaded && social) || claimedSet);
    const siteClaimed = verifiedSiteDiscord || Boolean(socialLoaded && social && social.claimed === true) || Boolean(claimedSet && nickKey && (claimedSet.has(nickKey) || (window.WotanNickAlias && window.WotanNickAlias.nameSetHas(claimedSet, name))));
    const missing = [];
    if (!hasDiscord) missing.push('DISCORD');
    if (!hasNation) missing.push('NATION');
    if (!hasCar) missing.push('CAR');
    const issued = hasDiscord && hasNation && hasCar;
    const doom = hasDoomStatus(name, p);
    const infernal = hasInfernalStatus(name, p);
    const valhalla = hasValhallaStatus(name, p);
    const collectedHarvest = (!doom && !infernal && !valhalla) ? damnedHarvestFor(name) : null;
    // Never flash VISA when Discord+Nation+Car are present and claimed state is not known yet.
    if (!doom && !infernal && !valhalla && (!excommData || (issued && (!hasKnownClaim || !continentalData || !khanData)))) {
      return { tier: 'loading', issued: false, siteClaimed: false, continental: false, khan: false, doom: false, infernal: false, valhalla: false, statusLabel: collectedHarvest ? 'COLLECTED' : 'SYNC', collectedCollector: collectedHarvest ? collectedHarvest.collector : '', goldMultiplier: 1, hasDiscord, hasNation, hasCar, missing, code: '', discordId, discordHandle, nationality, car, name: String(p.nickname || name || '') };
    }
    const continental = issued && siteClaimed && hasContinentalTelemetry(name, p);
    const khan = continental && hasKhanStatus(name, p);
    const tier = doom ? 'doom' : (valhalla ? 'valhalla' : (infernal ? 'infernal' : (khan ? 'khan' : (continental ? 'continental' : (issued ? (siteClaimed ? 'diamond' : 'racer') : 'pending')))));
    const statusLabel = collectedHarvest ? 'COLLECTED' : (tier === 'doom' ? 'DOOM' : (tier === 'valhalla' ? 'VALHALLA' : (tier === 'infernal' ? 'INFERNAL' : (tier === 'khan' ? 'KHAN' : (tier === 'continental' ? 'CONT.' : (tier === 'diamond' ? 'DIAMOND' : (tier === 'racer' ? 'VISA' : 'NONE')))))));
    const code = tier === 'doom' ? '-7 / WIN' : (tier === 'valhalla' ? 'IMMORTAL' : (tier === 'infernal' ? 'IMMUNE' : (issued ? ('WR-' + (discordId ? discordId.slice(-4) : String(p.nickname || name || '').replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase().padStart(4, '0'))) : '')));
    const cs = collectorSoulState(name);
    return { tier, issued, siteClaimed, continental, khan, doom, infernal, valhalla, statusLabel, collectedCollector: collectedHarvest ? collectedHarvest.collector : '', goldMultiplier: 1, hasDiscord, hasNation, hasCar, missing, code, discordId, discordHandle, nationality, car, name: String(p.nickname || name || ''),
      collectorHarvests: cs ? cs.harvests : [], soulsCaptured: cs ? cs.soulsCaptured : 0,
      collectorPendingInfernal: Boolean(cs && cs.pending && !cs.sealed),
      infernalAtRace: cs ? cs.cycleEnd : 0, totalRaces: cs ? cs.totalRaces : 0 };
  }
  function buildLicenseCardHtml(tier, opts) {
    const o = opts || {};
    const labelName = o.name || 'DRIVER';
    const code = o.code || 'WR-0000';
    const multTxt = o.multTxt || 'CONTINENTAL RULES';
    const missingTxt = o.missingTxt || 'DISCORD + CAR';
    const tip = o.tooltip || '';
    if (tier === 'excommunicado') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="4 3" opacity="0.55"/><path d="M32 4v8M32 52v8M4 32h8M52 32h8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" opacity="0.7"/><path d="M32 14c-9 0-15 6.5-15 14.5 0 5.3 2.7 9.6 6.8 11.7V45c0 1.7 1.3 3 3 3h10.4c1.7 0 3-1.3 3-3v-4.8c4.1-2.1 6.8-6.4 6.8-11.7C47 20.5 41 14 32 14z" fill="currentColor"/><circle cx="26" cy="29" r="3.4" fill="#180609"/><circle cx="38" cy="29" r="3.4" fill="#180609"/><path d="M30 35l2-3 2 3z" fill="#180609"/><path d="M26 42h12v2H26z" fill="#180609"/></svg>';
      return `<article class="bv-license-card is-excommunicado"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">EXCOMMUNICADO</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">BOUNTY HUNT ON</div>
            <div class="bv-lic-code">${esc(multTxt)}</div>
          </div>
          <div class="bv-lic-footer">WANTED // DQ</div>
        </article>`;
    }
    if (tier === 'trickster') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6L58 54H6z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M32 24v16" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="47" r="3" fill="currentColor"/></svg>';
      return `<article class="bv-license-card is-trickster"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">ATTENTION</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">TRICKSTER</div>
            <div class="bv-lic-code">YELLOW CARD</div>
          </div>
          <div class="bv-lic-footer">ONE CHANCE</div>
        </article>`;
    }
    if (tier === 'doom') {
      return `<article class="bv-license-card is-doom"${tip ? ` title="${esc(tip)}"` : ''}>
          <div class="bv-lic-inner">
            <img class="bv-doom-portal-img" src="/assets/licenses/doom_portal_bg.webp?v=20261223doom3" alt="" aria-hidden="true" loading="eager">
            <span class="bv-doom-void" aria-hidden="true">
              <i class="bv-doom-smoke s1"></i>
              <i class="bv-doom-smoke s2"></i>
              <i class="bv-doom-smoke s3"></i>
              <span class="bv-doom-orbit-plane">
                <i class="bv-doom-rock r1"></i>
                <i class="bv-doom-rock r2"></i>
                <i class="bv-doom-rock r3"></i>
                <i class="bv-doom-rock r4"></i>
                <i class="bv-doom-rock r5"></i>
                <i class="bv-doom-rock r6"></i>
              </span>
            </span>
            <div class="bv-lic-title">DOOM</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-code">777</div>
          </div>
          <span class="bv-doom-hands-rig" aria-hidden="true">
            <img class="bv-doom-hands-img h-base" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-tl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-ml" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-bl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-tr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-mr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-br" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-top" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
            <img class="bv-doom-hands-img h-bot" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="" loading="eager">
          </span>
        </article>`;
    }
    if (tier === 'valhalla') {
      return `<article class="bv-license-card is-valhalla"${tip ? ` title="${esc(tip)}"` : ''}>
          <div class="bv-lic-inner">
            <img class="bv-valhalla-portal-img" src="/assets/licenses/valhalla_portal_bg.webp?v=20261224val3" alt="" aria-hidden="true" loading="eager">
            <span class="bv-val-sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
            <div class="bv-lic-title">VALHALLA</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">ASGARD SPEC</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <span class="bv-valhalla-rig" aria-hidden="true">
            <img class="bv-valhalla-frame-img" src="/assets/licenses/valhalla_wings_frame.webp?v=20261224val3" alt="" loading="eager">
          </span>
        </article>`;
    }
    if (tier === 'infernal') {
      return `<article class="bv-license-card is-infernal"${tip ? ` title="${esc(tip)}"` : ''}>
          <div class="bv-lic-inner">
            <img class="bv-infernal-portal-img" src="/assets/licenses/infernal_portal_bg.webp?v=20261223inf1" alt="" aria-hidden="true" loading="eager">
            <span class="bv-inf-embers" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
            <div class="bv-lic-title">INFERNAL</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">${esc(o.pill || 'ETERNAL FLAME')}</div>
            <div class="bv-lic-code">${esc(o.code || 'IMMUNE')}</div>
          </div>
          <span class="bv-infernal-rig" aria-hidden="true">
            <img class="bv-infernal-frame-img f-base" src="/assets/licenses/infernal_skulls_frame.webp?v=20261223inf1" alt="" loading="eager">
            <img class="bv-infernal-frame-img f-top" src="/assets/licenses/infernal_skulls_frame.webp?v=20261223inf1" alt="" loading="eager">
            <img class="bv-infernal-frame-img f-bot" src="/assets/licenses/infernal_skulls_frame.webp?v=20261223inf1" alt="" loading="eager">
            <img class="bv-infernal-frame-img f-left" src="/assets/licenses/infernal_skulls_frame.webp?v=20261223inf1" alt="" loading="eager">
            <img class="bv-infernal-frame-img f-right" src="/assets/licenses/infernal_skulls_frame.webp?v=20261223inf1" alt="" loading="eager">
          </span>
        </article>`;
    }
    if (tier === 'khan') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 38L6 16l15 10L32 8l11 18 15-10-4 22z" fill="currentColor" opacity="0.26"/><path d="M10 38L6 16l15 10L32 8l11 18 15-10-4 22H10z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M12 43h40l-3 7H15l-3-7z" fill="currentColor"/><circle cx="32" cy="8" r="3" fill="#ff2a42" stroke="#ffe7a0" stroke-width="1.4"/><circle cx="6" cy="16" r="2.6" fill="#ff2a42" stroke="#ffe7a0" stroke-width="1.2"/><circle cx="58" cy="16" r="2.6" fill="#ff2a42" stroke="#ffe7a0" stroke-width="1.2"/><path d="M18 32h6l2.5-5 3.5 9 3.5-10 3 6H46" fill="none" stroke="#fff3c4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 55h20" stroke="#ff3b52" stroke-width="2.6" stroke-linecap="round"/></svg>';
      return `<article class="bv-license-card is-khan"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <span class="bv-khan-ember" aria-hidden="true"></span>
            <div class="bv-lic-title">KHAN</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">KHANDESTINE 2027</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <div class="bv-lic-footer">KHAN // 2027</div>
        </article>`;
    }
    if (tier === 'continental') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="2.8"/><circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.7"/><path d="M16 36a16 16 0 1 1 32 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M32 34l9-12" stroke="#fef3c7" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="34" r="3.4" fill="#fef3c7"/><path d="M16 44h6l3-5 4 9 3-7 3 3h13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return `<article class="bv-license-card is-continental"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">CONTINENTAL</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">TELEMETRY</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <div class="bv-lic-footer">CONTINENTAL</div>
        </article>`;
    }
    if (tier === 'twitch') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 6h38v30L40 48h-9l-7 7v-7H14z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M28 18v13M41 18v13" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
      return `<article class="bv-license-card is-twitch"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <span class="bv-twitch-orbs" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">TWITCH</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">STREAMER</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <div class="bv-lic-footer">TWITCH // LIVE</div>
        </article>`;
    }
    if (tier === 'diamond') {
      // Emblem = blue Verified Racer seal (same drawing as widgets/badges.js), not a diamond.
      const svg = (window.WotanBadges && window.WotanBadges.svg) ? window.WotanBadges.svg('verified', 64) : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.00 0.80C12.97 0.80 13.81 2.70 14.90 3.06C16.00 3.42 17.80 2.37 18.58 2.94C19.37 3.51 18.93 5.54 19.60 6.47C20.28 7.41 22.35 7.62 22.65 8.54C22.95 9.46 21.40 10.85 21.40 12.00C21.40 13.15 22.95 14.54 22.65 15.46C22.35 16.38 20.28 16.59 19.60 17.53C18.93 18.46 19.37 20.49 18.58 21.06C17.80 21.63 16.00 20.58 14.90 20.94C13.81 21.30 12.97 23.20 12.00 23.20C11.03 23.20 10.19 21.30 9.10 20.94C8.00 20.58 6.20 21.63 5.42 21.06C4.63 20.49 5.07 18.46 4.40 17.53C3.72 16.59 1.65 16.38 1.35 15.46C1.05 14.54 2.60 13.15 2.60 12.00C2.60 10.85 1.05 9.46 1.35 8.54C1.65 7.62 3.72 7.41 4.40 6.47C5.07 5.54 4.63 3.51 5.42 2.94C6.20 2.37 8.00 3.42 9.10 3.06C10.19 2.70 11.03 0.80 12.00 0.80Z" fill="#2f80ff"/><path d="M10.6 15.6 7.4 12.4l-1.5 1.5 4.7 4.7 8.5-8.5-1.5-1.5Z" fill="#fff"/></svg>';
      return `<article class="bv-license-card is-diamond"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">DIAMOND LICENSE</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">DIAMOND RACER</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <div class="bv-lic-footer">WOTAN DMV</div>
        </article>`;
    }
    if (tier === 'racer') {
      const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="14" width="52" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="23" cy="30" r="6" fill="currentColor" opacity="0.9"/><path d="M13 43c2.2-5 6.3-7.5 10-7.5s7.8 2.5 10 7.5" fill="currentColor" opacity="0.9"/><path d="M38 26h13M38 33h13M38 40h8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="17" r="9" fill="#0b1f18" stroke="currentColor" stroke-width="3"/><path d="M46.5 17l3 3 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return `<article class="bv-license-card is-issued"${tip ? ` title="${esc(tip)}"` : ''}>
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <span class="bv-lic-watermark" aria-hidden="true">${svg}</span>
            <div class="bv-lic-title">RACER VISA</div>
            <div class="bv-lic-emblem">${svg}</div>
            <div class="bv-lic-name">${esc(labelName)}</div>
            <div class="bv-lic-pill">VISA</div>
            <div class="bv-lic-code">${esc(code)}</div>
          </div>
          <div class="bv-lic-footer">WOTAN DMV</div>
        </article>`;
    }
    if (tier === 'collected') {
      /* DAMNED-LICENSE-CAGE (owner order 2026-12-30): the collection
         card and the driver license are THE SAME card. The victim's
         license IS the white cage DAMNED SOUL card, rendered by the
         exact same builder as the achievement (same title, cage art,
         green cage particles, name, SOUL COLLECTED pill, wins taken,
         footer). Generic: collector/cycle/wins from the recorded
         harvest (damnedHarvestFor), never hardcoded. Hover +20% stays.
         DAMNEDFLOW (owner order 2026-12-30 17:38): as a LICENSE this
         card is not a 3D button and never jumps to the collector -
         clicking it (main profile) opens the DMV driver license list
         via the status box data-license-guide, and the DMV preview
         copy is plain. The 3D card + collector profile link belong
         to the DAMNED SOUL achievement only. */
      const harvest = o.harvest || damnedHarvestFor(labelName);
      const card = damnedSoulCard(labelName, harvest) || {
        id: 'damned-soul', title: 'DAMNED SOUL',
        subtitle: 'COLLECTED BY THE INFERNAL ' + (o.collector || ''),
        badgeLabel: 'SOUL COLLECTED', metricLabel: '', metricValue: 'SOUL TAKEN',
        image: '', imageKey: '', bgImage: '', bgImageKey: '', frameImage: '', frameImageKey: '',
        icon: 'damned-soul', style: 'damned-soul',
        color: '#f4f1e6', accent: '#1d7a35', frameColor: '#e9e5d8',
        footer: 'DAMNED SOUL', order: -1,
        logicNote: 'COLLECTED BY THE INFERNAL ' + (o.collector || '') + '. THIS SOUL BELONGS TO A DEMON OF THE ASPHALT.',
        displayName: labelName,
        damnedCollector: o.collector || '', damnedCycle: 0, damnedTargetWins: 0,
      };
      return buildAchCardMarkup(card, labelName)
        .replace('bv-ach-card is-damned-soul', 'bv-ach-card is-damned-soul is-damned-license');
    }
    if (tier === 'loading') {
      return `<article class="bv-license-card is-loading" aria-busy="true" aria-label="Loading license status">
          <span class="bv-ach-slot" aria-hidden="true"></span>
          <div class="bv-lic-inner">
            <div class="bv-lic-title">DRIVER LICENSE</div>
            <div class="bv-lic-skel-box"></div>
            <div class="bv-lic-skel-line"></div>
            <div class="bv-lic-skel-pill"></div>
            <div class="bv-lic-skel-code"></div>
          </div>
          <div class="bv-lic-footer">WOTAN DMV</div>
        </article>`;
    }
    const svg = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="14" width="52" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="5 4" opacity="0.65"/><circle cx="23" cy="30" r="5.5" fill="currentColor" opacity="0.4"/><path d="M14 42c2-4.5 5.6-7 9-7s7 2.5 9 7" fill="currentColor" opacity="0.4"/><path d="M40 28h10M40 35h7" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.4"/></svg>';
    return `<article class="bv-license-card is-pending"${tip ? ` title="${esc(tip)}"` : ''}>
        <span class="bv-ach-slot" aria-hidden="true"></span>
        <div class="bv-lic-inner">
          <div class="bv-lic-title">DRIVER LICENSE</div>
          <div class="bv-lic-emblem">${svg}</div>
          <div class="bv-lic-name">NOT ISSUED</div>
          <div class="bv-lic-pill">UNREGISTERED</div>
          <div class="bv-lic-missing">NEED: ${esc(missingTxt)}</div>
          <a class="bv-lic-cta" href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">DISCORD</a>
        </div>
        <div class="bv-lic-footer">WOTAN DMV</div>
      </article>`;
  }
  function renderStatusLicenseCard(name, profile) {
    const lic = getDriverLicense(name, profile);
    let badgeCls = '';
    let card = '';
    if (lic.collectedCollector) {
      badgeCls = 'is-collected';
      card = buildLicenseCardHtml('collected', {
        name: lic.name || name,
        collector: lic.collectedCollector,
        tooltip: `COLLECTED by ${lic.collectedCollector}.`,
      });
    } else if (lic.tier === 'loading') {
      badgeCls = 'is-loading';
      card = buildLicenseCardHtml('loading', {});
    } else if (lic.tier === 'excommunicado' && lic.category !== 'trickster') {
      badgeCls = 'is-excomm';
      const multTxt = lic.goldMultiplier > 1 ? (lic.goldMultiplier + 'X GOLD SKULLS') : 'CONTINENTAL RULES';
      card = buildLicenseCardHtml('excommunicado', {
        name: lic.name || name,
        multTxt,
        tooltip: `Excommunicado — Under Continental Rules. Bounty Hunt ENABLED (${multTxt}).`,
      });
    } else if (lic.tier === 'excommunicado') {
      badgeCls = 'is-trickster';
      card = buildLicenseCardHtml('trickster', {
        name: lic.name || name,
        tooltip: 'TRICKSTER = yellow card. Big fault. All wins reset to 0. Badges off. License: ATTENTION. One chance: join Discord, accept the rules, say you will not do it again. Do it again = excommunicado forever.',
      });
    } else if (lic.tier === 'doom') {
      badgeCls = 'is-doom';
      card = buildLicenseCardHtml('doom', {
        name: lic.name || name,
        code: lic.code || '-7 / WIN',
        tooltip: lic.collectorPendingInfernal
          ? 'DOOM LICENSE (Tier 6 — The 777 Curse) — Soul sacrifice complete' + (lic.collectorHarvests && lic.collectorHarvests.length ? ' (' + lic.collectorHarvests.map(h => h.target + (h.targetWins > 0 ? ', ' + h.targetWins.toLocaleString() + ' wins taken' : '')).join('; ') + ')' : '') + '. Status stays DOOM until the cycle reaches ' + Number(lic.infernalAtRace || 10000).toLocaleString() + ' races; INFERNAL license switches on by itself at the cycle reset.'
          : (lic.valhalla ? 'VALHALLA + ACTIVE DOOM — Immortal Nordic God wielding 777 DOOM. ' : (lic.infernal ? 'DOOM (Active 777 Curse) + ETERNAL INFERNAL — Former season DOOM re-awakened at 777. ' : '')) + 'DOOM (Tier 6 — The 777 Curse) — First to 777 wins after a 10,000-race reset. 1 lethal harvest/cycle, -7 decay per win until claimed, perpetual rank immunity.',
      });
    } else if (lic.tier === 'valhalla') {
      badgeCls = 'is-valhalla';
      card = buildLicenseCardHtml('valhalla', {
        name: lic.name || name,
        code: 'IMMORTAL',
        tooltip: 'VALHALLA (Tier 8 — Nordic Immortal Gold) — Ascended from INFERNAL after collecting 3 distinct player souls totaling >= 333 absorbed trophies.',
      });
    } else if (lic.tier === 'infernal') {
      badgeCls = 'is-infernal';
      card = buildLicenseCardHtml('infernal', {
        name: lic.name || name,
        code: 'IMMORTAL',
        pill: lic.soulsCaptured > 0 ? (lic.soulsCaptured + (lic.soulsCaptured === 1 ? ' SOUL CAPTURED' : ' SOULS CAPTURED')) : 'ETERNAL FLAME',
        tooltip: 'INFERNAL LICENSE (Tier 7 — Eternal Flame, IMMORTAL) — DOOM champion sealed at the 10,000-race cycle reset after the Top 100 soul sacrifice' + (lic.collectorHarvests && lic.collectorHarvests.length ? ' (' + lic.collectorHarvests.map(h => h.target + (h.targetWins > 0 ? ', ' + h.targetWins.toLocaleString() + ' wins taken' : '')).join('; ') + ')' : '') + '. Never harvestable by any future DOOM, and eligible to hit 777 and awaken DOOM again in new cycles.',
      });
    } else if (lic.tier === 'khan') {
      badgeCls = 'is-khan';
      card = buildLicenseCardHtml('khan', {
        name: lic.name || name,
        code: lic.code,
        tooltip: `KHAN Sovereign License (Tier 5 MAX) — Registered in Khandestine League 2027 + CSV telemetry on all official league races${lic.discordHandle ? ' · @' + lic.discordHandle : ''} · ${lic.nationality} · ${lic.car} · ID ${lic.code}`,
      });
    } else if (lic.tier === 'continental') {
      badgeCls = 'is-continental';
      card = buildLicenseCardHtml('continental', {
        name: lic.name || name,
        code: lic.code,
        tooltip: `Continental License (Tier 3) — Diamond verified + telemetry extension active (throttle, brake, nitrous & angles)${lic.discordHandle ? ' · @' + lic.discordHandle : ''} · ${lic.nationality} · ${lic.car} · ID ${lic.code}`,
      });
    } else if (lic.tier === 'diamond') {
      badgeCls = 'is-diamond';
      card = buildLicenseCardHtml('diamond', {
        name: lic.name || name,
        code: lic.code,
        tooltip: `Diamond License — Verified Discord Racer + site password set & profile active${lic.discordHandle ? ' · @' + lic.discordHandle : ''} · ${lic.nationality} · ${lic.car} · ID ${lic.code}`,
      });
    } else if (lic.tier === 'racer') {
      badgeCls = 'is-ok';
      card = buildLicenseCardHtml('racer', {
        name: lic.name || name,
        code: lic.code,
        tooltip: `Verified Discord Racer Visa${lic.discordHandle ? ' · @' + lic.discordHandle : ''} · ${lic.nationality} · ${lic.car} · ID ${lic.code} (Reset password on site to upgrade to Diamond)`,
      });
    } else {
      card = buildLicenseCardHtml('pending', {
        missingTxt: lic.missing.slice(0, 2).join(' + '),
        tooltip: `Unregistered — join Discord (nationality + car) to unlock your Visa license. Missing: ${lic.missing.join(', ')}`,
      });
    }
    const immortal = Boolean(lic.valhalla || lic.infernal);
    const mortalLabel = lic.collectedCollector ? 'COLLECTED' : (immortal ? 'IMMORTAL' : 'MORTAL');
    if (lic.collectedCollector) {
      /* DAMNEDFLOW: no data-collected-collector here - that attr is
         the chip/pill shortcut to the collector garage and the global
         capture handler hijacked every license click with it. The
         license opens the DMV list (data-license-guide), like every
         other driver license. */
      return `<section class="bv-profile-status-box is-clickable is-collected" data-license-guide="collected" role="button" tabindex="0" title="Collected by ${esc(lic.collectedCollector)}. Click to open the driver license list" aria-label="Driver license: DAMNED SOUL, COLLECTED by ${esc(lic.collectedCollector)}. Click to open the driver license list"><header class="bv-status-head"><div class="bv-status-title-wrap"><h3>DRIVER LICENSE</h3></div></header>${card}</section>`;
    }
    return `<section class="bv-profile-status-box is-clickable" data-license-guide="${esc(lic.category === 'trickster' ? 'trickster' : lic.tier)}" role="button" tabindex="0" title="Click to read license hierarchy details" aria-label="Driver license: ${esc(lic.statusLabel)}, ${mortalLabel}. Click for details"><header class="bv-status-head"><div class="bv-status-title-wrap"><h3>DRIVER LICENSE</h3></div></header>${card}</section>`;
  }
  function openLicenseGuide(currentTier) {
    document.getElementById('bvLicenseGuideModal')?.remove();
    const tiers = [
      { key: 'excommunicado', cls: 'is-excomm', tag: 'OVERRIDE', name: 'EXCOMMUNICADO', sample: 'CHEATER', multTxt: '2X GOLD SKULLS', desc: 'EXCOMMUNICADO has 2 types: CHEATERS and TRICKSTERS. CHEATER = red card. Cheat = excommunicado forever.' },
      { key: 'trickster', cls: 'is-trickster', tag: 'YELLOW CARD', name: 'ATTENTION', sample: 'TRICKSTER', desc: 'TRICKSTER = yellow card. Big fault. Start on the right. Left start = trick. All wins reset to 0. Badges off. One chance: join Discord, accept the rules. Do it again = excommunicado forever.', cta: true },
      { key: 'pending', cls: 'is-pending', tag: 'TIER 0', name: 'UNREGISTERED', sample: '', missingTxt: 'DISCORD + CAR', desc: 'Not verified on Discord yet. Sync nationality + car to unlock Visa.', cta: true },
      { key: 'racer', cls: 'is-visa', tag: 'TIER 1', name: 'VISA', sample: 'RACER', code: 'WR-4076', desc: 'Discord verified with nationality + car synced. Official WR-XXXX ID.' },
      { key: 'diamond', cls: 'is-diamond', tag: 'TIER 2', name: 'DIAMOND', sample: 'CHAMP', code: 'WR-4544', desc: 'Discord verified + password reset & profile managed on WotanRace.org.' },
      { key: 'continental', cls: 'is-continental', tag: 'TIER 3', name: 'CONTINENTAL', sample: 'APEX', code: 'WR-4544', desc: 'Requires Diamond. Runs the telemetry extension (throttle, brake, nitrous & angles) for enhanced track heatmaps.' },
      { key: 'twitch', cls: 'is-twitch', tag: 'TIER 4', name: 'TWITCH', sample: 'STREAMER', code: 'WR-4544', desc: 'Requires Continental. Twitch streamer license: live races broadcast with the Wotan overlay and telemetry on stream.' },
      { key: 'khan', cls: 'is-khan', tag: 'TIER 5', name: 'KHAN', sample: 'KHAN', code: 'WR-2027', desc: 'Requires Continental. Registered in Khandestine League 2027 with CSV telemetry submitted in all official league races.' },
      { key: 'doom', cls: 'is-doom', tag: 'TIER 6', name: 'DOOM', sample: 'REAPER', code: '-7 / WIN', desc: 'The 777 Curse: first to 777 wins per 10k-race cycle. Collect 1 Top 100 soul (Infernals immune), -7 decay per win until sacrificed.' },
      { key: 'infernal', cls: 'is-infernal', tag: 'TIER 7', name: 'INFERNAL', sample: 'LEGEND', code: 'IMMUNE', desc: 'DOOM stays DOOM after the Top 100 sacrifice until the cycle reaches 10,000 races; INFERNAL then switches on by itself: immortal immunity, never collectable, can still claim DOOM again at 777.' },
      { key: 'valhalla', cls: 'is-valhalla', tag: 'TIER 8', name: 'VALHALLA', sample: 'EINHERJAR', code: 'IMMORTAL', desc: 'Supreme Nordic Immortal Gold: requires INFERNAL + 3 distinct collected souls totaling at least 333 absorbed trophies.' },
    ];
    /* DAMNED-WALLET + DAMNED-DMV + DAMNED-TIERC (owner order
       2026-12-30): the white DAMNED SOUL cage card is TIER C
       (COLLECTED) in this hierarchy, AFTER TIER 0 UNREGISTERED and
       before TIER 1 VISA - not an override, not before ATTENTION.
       Order: EXCOMMUNICADO (OVERRIDE) > ATTENTION (YELLOW CARD) >
       TIER 0 UNREGISTERED > TIER C DAMNED SOUL > TIER 1 VISA ..
       TIER 8 VALHALLA. It is ALWAYS listed here, on every profile;
       only the personal data (victim name, collector, cycle, wins
       taken, garage link) is harvest-gated, from the recorded
       harvest, never hardcoded. No harvest = generic sample card,
       no garage link. */
    const damnedHarvest = damnedHarvestFor(currentName);
    const visaIdx = tiers.findIndex(t => t.key === 'racer');
    tiers.splice(visaIdx < 0 ? tiers.length : visaIdx, 0, damnedHarvest ? {
      key: 'collected', cls: 'is-damned', tag: 'TIER C', name: 'DAMNED SOUL',
      sample: currentName, collector: damnedHarvest.collector, harvest: damnedHarvest,
      desc: 'Driver license of a collected soul. The cage card is the license now. Soul collected by ' + damnedHarvest.collector + ' at the altar of sacrifice'
        + (damnedHarvest.cycle ? ' (cycle #' + damnedHarvest.cycle + ')' : '')
        + (damnedHarvest.targetWins > 0 ? '. ' + damnedHarvest.targetWins.toLocaleString() + ' wins taken.' : '.')
        + ' Status: COLLECTED. This soul belongs to a demon of the asphalt.',
      garageHref: damnedCollectorGarageHref(damnedHarvest.collector),
    } : {
      key: 'collected', cls: 'is-damned', tag: 'TIER C', name: 'DAMNED SOUL',
      sample: 'DAMNED', collector: 'DOOM',
      desc: 'Driver license of a collected soul. The DOOM collects 1 Top 100 soul at the altar of sacrifice and takes all the victim wins. Status: COLLECTED. The cage card is the license now.',
    });
    const gridHtml = tiers.map(t => {
      const active = currentTier === t.key;
      const preview = buildLicenseCardHtml(t.key, { name: t.sample, code: t.code, multTxt: t.multTxt, missingTxt: t.missingTxt, collector: t.collector, harvest: t.harvest });
      return `<div class="bv-lic-guide-card ${t.cls}${active ? ' is-current' : ''}">
        <div class="bv-lic-guide-card-top">
          <em>${esc(t.tag)}</em>
          ${active ? '<i class="bv-lic-guide-now">CURRENT</i>' : ''}
        </div>
        <div class="bv-lic-guide-preview">${preview}</div>
        <strong>${esc(t.name)}</strong>
        <p>${esc(t.desc)}</p>
        ${t.garageHref ? `<a class="bv-lic-guide-join is-damned" href="${esc(t.garageHref)}">SEE THE COLLECTOR GARAGE →</a>` : (t.cta ? '<a class="bv-lic-guide-join" href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">JOIN DISCORD ↗</a>' : '')}
      </div>`;
    }).join('');
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const modal = document.createElement('div');
    modal.id = 'bvLicenseGuideModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog bv-lic-guide-dialog" role="dialog" aria-modal="true" aria-label="License hierarchy details"><header><div><span>WOTAN DMV // LICENSE HIERARCHY</span><strong>STATUS &amp; CREDENTIAL TIERS</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body"><div class="bv-lic-guide-grid">${gridHtml}</div><div class="bv-lic-guide-footer"><a class="bv-lic-read-more" href="${esc(rootPrefix)}licenses/">READ MORE →</a></div></div></section>`;
    document.body.appendChild(modal);
    /* DAMNEDFLOW: the DAMNED SOUL preview in this list is a license
       record, not an achievement - no 3D, no collector jump from the
       preview card. SEE THE COLLECTOR GARAGE below it stays: it is a
       deliberate click inside the already-open list. */
    modal.addEventListener('click', ev => {
      if (ev.target === modal || ev.target.closest('[data-profile-data-close]')) modal.remove();
    });
  }
  window.WotanAchievements = {
    reload: () => { achievementsPromise = null; return loadAchievements(true); },
    getFor: getPlayerAchievements,
    getLicense: getDriverLicense,
  };

  function openSpotifyTutorialModal() {
    document.getElementById('bvSpotifyTutorialModal')?.remove();
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const modal = document.createElement('div');
    modal.id = 'bvSpotifyTutorialModal';
    modal.className = 'bv-player-profile-modal bv-spotify-tutorial-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Wotan Race Setup Tutorial');
    modal.innerHTML = `<div class="bv-player-profile-dialog bv-spotify-tutorial-dialog">
      <header>
        <div><span>WOTAN RACE // DIAMOND & SPOTIFY SETUP TUTORIAL</span><button type="button" class="bv-profile-close" data-tut-close aria-label="Close tutorial">×</button></div>
      </header>
      <div class="bv-player-profile-body bv-spotify-tut-body">
        <div class="bv-spotify-tut-intro">
          <div>
            <small>3-STEP ACTIVATION GUIDE</small>
            <h3>HOW TO UNLOCK DIAMOND &amp; SET YOUR SPOTIFY TRACK</h3>
          </div>
          <span>DISCORD → LOGIN RESET → PROFILE SPOTIFY</span>
        </div>
        <div class="bv-spotify-tut-grid">
          <article class="bv-spotify-tut-frame is-step-1">
            <div class="bv-spotify-tut-frame-head">
              <span class="bv-spotify-tut-badge">FRAME 01 // STEP 1</span>
              <strong>LINK PROFILE TO WOTAN RACE DISCORD</strong>
            </div>
            <div class="bv-spotify-tut-visual">
              <div class="bv-tut-mock-card is-discord">
                <span class="bv-tut-mock-tag">DISCORD SERVER</span>
                <b>Wotan Race Official</b>
                <small>Nickname + Nationality + Main Car → VISA (WR-XXXX)</small>
              </div>
            </div>
            <p class="bv-spotify-tut-desc">Join the official <strong>Wotan Race Discord</strong> and link your in-game street tag with your nationality and main car. This verifies your driver identity and issues your <strong>Tier 1 VISA</strong>.</p>
            <ul class="bv-spotify-tut-list">
              <li>Enter the official Wotan Race Discord server.</li>
              <li>Sync your exact in-game nickname, country, and car.</li>
              <li>Confirm your <code>WR-XXXX</code> ID appears on your profile.</li>
            </ul>
            <a class="bv-spotify-tut-cta is-discord" href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">JOIN WOTAN RACE DISCORD ↗</a>
          </article>

          <article class="bv-spotify-tut-frame is-step-2">
            <div class="bv-spotify-tut-frame-head">
              <span class="bv-spotify-tut-badge">FRAME 02 // STEP 2</span>
              <strong>RESET PASSWORD &amp; SIGN IN (DIAMOND)</strong>
            </div>
            <div class="bv-spotify-tut-visual">
              <div class="bv-tut-mock-card is-diamond">
                <span class="bv-tut-mock-tag">LICENSE UPGRADE</span>
                <b>VISA → DIAMOND LICENSE</b>
                <small>Header LOGIN → Reset Password → Sign In</small>
              </div>
            </div>
            <p class="bv-spotify-tut-desc">Click <strong>LOGIN</strong> in the top header, choose <strong>Reset / Forgot Password</strong> for your linked account, set a new password, and sign in. Your card upgrades to <strong>DIAMOND LICENSE</strong>.</p>
            <ul class="bv-spotify-tut-list">
              <li>Click <strong>LOGIN</strong> in the top bar of wotanrace.org.</li>
              <li>Use <strong>Reset Password</strong> to create your site password.</li>
              <li>Sign in to mint your <strong>Tier 2 Diamond License</strong>.</li>
            </ul>
            <button type="button" class="bv-spotify-tut-cta is-diamond" data-tut-open-login>OPEN LOGIN / RESET ↗</button>
          </article>

          <article class="bv-spotify-tut-frame is-step-3">
            <div class="bv-spotify-tut-frame-head">
              <span class="bv-spotify-tut-badge">FRAME 03 // STEP 3</span>
              <strong>OPEN PROFILE TAB &amp; SET SPOTIFY TRACK</strong>
            </div>
            <div class="bv-spotify-tut-visual">
              <div class="bv-tut-mock-card is-spotify">
                <span class="bv-tut-mock-tag">SPOTIFY PICK</span>
                <b>open.spotify.com/track/...</b>
                <small>Paste track URL → Save → Live Player Active</small>
              </div>
            </div>
            <p class="bv-spotify-tut-desc">Once signed in, open your <strong>Profile</strong> page to upload your <strong>MAIN &amp; BACKUP</strong> cars (<code>.nfsbuild.json</code>, 7-day cooldown — or Discord <code>/main_car</code> &amp; <code>/backup_car</code>) and set your <strong>Spotify Track</strong>.</p>
            <ul class="bv-spotify-tut-list">
              <li>Go to the <strong>Profile</strong> page or <strong>GARAGE</strong> tab while logged in.</li>
              <li>Upload standardized <code>.nfsbuild.json</code> (max 64 KB, 7-day lock).</li>
              <li>Paste a Spotify song link (<code>.../track/...</code>) and save.</li>
            </ul>
            <a class="bv-spotify-tut-cta is-spotify" href="${esc(rootPrefix)}profile/">OPEN PROFILE PAGE ↗</a>
          </article>
        </div>
      </div>
    </div>`;
    document.body.appendChild(modal);
    const close = () => {
      modal.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = ev => { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    modal.addEventListener('click', ev => {
      if (ev.target === modal || ev.target.closest('[data-tut-close]')) { close(); return; }
      if (ev.target.closest('[data-tut-open-login]')) {
        close();
        if (window.WotanApp && typeof window.WotanApp.openAuthModal === 'function') {
          window.WotanApp.openAuthModal(null, 'Reset password or sign in to activate your Diamond License.');
        } else {
          window.location.href = rootPrefix + 'profile/';
        }
      }
    });
  }

  function getDoomSkullAssetUrl(sizeKey) {
    const fileTag = sizeKey === 'lg' ? 'lg' : (sizeKey === 'md' ? 'md' : 'sm');
    const prefix = (window.WotanApp && typeof window.WotanApp.getRootPrefix === 'function' && window.WotanApp.getRootPrefix())
      || (typeof rootPrefix === 'string' && rootPrefix)
      || '../';
    return `${prefix}assets/licenses/doom_skull_${fileTag}.webp?v=20261225sk1`;
  }

  function buildDoomSkullStageHtml(sizeKey, extraClass, titleAttr) {
    const sz = sizeKey === 'lg' ? 'lg' : (sizeKey === 'md' ? 'md' : (sizeKey === 'xs' ? 'xs' : 'sm'));
    const plumes = (sz === 'md' || sz === 'lg') ? 3 : 2;
    let plumesHtml = '';
    for (let i = 1; i <= plumes; i++) plumesHtml += `<i class="bv-doom-smoke-plume p${i}"></i>`;
    const cls = extraClass ? ` ${extraClass}` : '';
    const titleStr = titleAttr ? ` title="${esc(titleAttr)}"` : '';
    return `<span class="bv-doom-skull-stage is-${sz}${cls}"${titleStr} aria-hidden="true"><img class="bv-doom-skull-img" src="${esc(getDoomSkullAssetUrl(sz === 'xs' ? 'sm' : sz))}" alt="" decoding="async"><span class="bv-doom-eye-smoke is-left"><i class="bv-doom-eye-ember"></i>${plumesHtml}</span><span class="bv-doom-eye-smoke is-right"><i class="bv-doom-eye-ember"></i>${plumesHtml}</span></span>`;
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

  let doomFrozenOverall = null;
  let doomFrozenOverallPromise = null;
  function doomFrozenEventFor() {
    let data = {};
    try { data = (provider && typeof provider.getData === 'function' ? provider.getData() : null) || {}; } catch (_) {}
    if ((!data.doomCurse || typeof data.doomCurse !== 'object') && doomFrozenOverall) {
      data = Object.assign({}, data, {
        doomCurse: doomFrozenOverall.doomCurse,
        totalRaces: Math.max(Number(data.totalRaces || 0), Number(doomFrozenOverall.totalRaces || 0)),
        doomCycleNumber: Number(data.doomCycleNumber || doomFrozenOverall.doomCycleNumber || 0) || undefined,
        doomCycleSize: Number(data.doomCycleSize || doomFrozenOverall.doomCycleSize || 0) || undefined,
        doomCycleEndRace: Number(data.doomCycleEndRace || doomFrozenOverall.doomCycleEndRace || 0) || undefined,
      });
    }
    return doomFrozenEvent(data, normalizeSoulHarvests(soulHarvestPool()));
  }
  /* Profiles page provider carries no doomCurse: when a current-cycle
     harvest is known but its collect race is not, fetch overall.json
     once (memoized) so the frozen value can be derived, then refresh. */
  function ensureDoomFrozenCollectRace() {
    const event = doomFrozenEventFor();
    if (!event || event.collectRace > 0 || doomFrozenOverall) return Promise.resolve(false);
    if (!doomFrozenOverallPromise) {
      doomFrozenOverallPromise = fetch(TRACKER_RAW_BASE + '/overall.json')
        .then(r => (r.ok ? r.json() : null))
        .then(overall => {
          if (overall && overall.doomCurse && typeof overall.doomCurse === 'object') {
            doomFrozenOverall = overall;
            return true;
          }
          return false;
        })
        .catch(() => false);
    }
    return doomFrozenOverallPromise;
  }
  function doomFrozenRacePool(name, rec) {
    const races = [];
    const pushExpanded = race => {
      if (!race || race.final === false) return;
      races.push({ num: Number(race.raceNumber || race.number) || 0,
                   winner: String(race.winner || '').trim() });
    };
    let data = {};
    try { data = (provider && typeof provider.getData === 'function' ? provider.getData() : null) || {}; } catch (_) {}
    try { ((provider && provider.getArchive && provider.getArchive()) || []).forEach(pushExpanded); } catch (_) {}
    [].concat(data.races || [], data.recentRaces || [], data.lastRace ? [data.lastRace] : [])
      .forEach(pushExpanded);
    if (rec) {
      (Array.isArray(rec.recentRaces) ? rec.recentRaces : []).forEach(r => {
        if (!r) return;
        races.push({ num: Number(r.raceNumber || r.number) || 0,
                     winner: typeof r.winner === 'string' ? r.winner.trim()
                       : (r.winner === true || String(r.position != null ? r.position : r.pos) === '1' ? name : '') });
      });
      (Array.isArray(rec.latest) ? rec.latest : []).forEach(r => {
        if (!r) return;
        races.push({ num: Number(r.number || r.raceNumber) || 0,
                     winner: (r.winner === true || String(r.pos) === '1') ? name : '' });
      });
    }
    return races;
  }

  function resolveDoomSeasonInfo(name, profile, ranking, totalWins) {
    const data = (provider && typeof provider.getData === 'function' ? provider.getData() : null) || {};
    const totalRaces = Math.max(0, Number(data.totalRaces || 0));
    const rec = profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === String(name || '').trim().toLowerCase() ? profileRecords : null;
    const cycleSize = Math.max(100, Number(data.doomCycleSize || 10000));
    const cycleNum = Math.max(1, Number((rec && rec.doomCycleNumber) || data.doomCycleNumber || (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const triggerWins = Math.max(1, Number((rec && rec.doomTriggerWins) || data.doomTriggerWins || 777));
    const cycleStart = Number((rec && rec.doomCycleStartRace) || data.doomCycleStartRace || ((cycleNum - 1) * cycleSize + 1));
    const cycleEnd = Number((rec && rec.doomCycleEndRace) || data.doomCycleEndRace || (cycleNum * cycleSize));
    let seasonWins = 0;
    if (rec && rec.doomSeasonWins != null && Number.isFinite(Number(rec.doomSeasonWins))) {
      seasonWins = Math.max(0, Number(rec.doomSeasonWins));
    } else if (ranking && ranking.doomSeasonWins != null && Number.isFinite(Number(ranking.doomSeasonWins))) {
      seasonWins = Math.max(0, Number(ranking.doomSeasonWins));
    } else if (profile && profile.doomSeasonWins != null && Number.isFinite(Number(profile.doomSeasonWins))) {
      seasonWins = Math.max(0, Number(profile.doomSeasonWins));
    } else if (cycleNum === 1) {
      seasonWins = Math.max(0, Number(totalWins || 0));
    }
    let frozen = null;
    const frozenEvent = doomFrozenEventFor();
    if (frozenEvent && frozenEvent.cycle === cycleNum) {
      const applied = applyDoomFrozen(name, seasonWins, frozenEvent,
        doomFrozenRacePool(name, rec),
        Number((rec && rec.lastRaceNumber) || (ranking && ranking.lastRaceNumber) || 0));
      if (applied) {
        seasonWins = applied.value;
        frozen = { collectRace: frozenEvent.collectRace, cycle: frozenEvent.cycle,
                   exact: applied.exact, pending: applied.pending };
      }
    }
    const ratio = Math.max(0, Math.min(1, seasonWins / triggerWins));
    const pct = ratio * 100;
    const remaining = Math.max(0, triggerWins - seasonWins);
    const tier = ratio >= 0.85 ? 5 : ratio >= 0.65 ? 4 : ratio >= 0.45 ? 3 : ratio >= 0.22 ? 2 : seasonWins > 0 ? 1 : 0;
    return { cycleNum, cycleSize, cycleStart, cycleEnd, triggerWins, seasonWins, ratio, pct, remaining, tier, frozen };
  }

  function buildDoomSliderParticlesHtml(pct, ratio) {
    const count = ratio <= 0 ? 2 : Math.round(4 + Math.pow(ratio, 0.85) * 38);
    const maxX = Math.max(6, Math.min(99.5, pct));
    let out = '';
    for (let i = 0; i < count; i++) {
      const h1 = ((i * 73 + 19) % 97) / 97;
      const h2 = ((i * 41 + 11) % 89) / 89;
      const h3 = ((i * 29 + 7) % 53) / 53;
      const nearTip = i % 3 !== 0;
      const x = nearTip ? Math.max(1, maxX - (h1 * Math.min(22, maxX * 0.65))) : (h1 * maxX);
      const driftY = Math.round(11 + h2 * (14 + ratio * 18));
      const driftX = Math.round((h3 - 0.5) * (10 + ratio * 18));
      const size = (2.0 + h2 * (1.8 + ratio * 2.6)).toFixed(1);
      const dur = (Math.max(0.85, 2.5 - ratio * 1.15 - h1 * 0.55)).toFixed(2);
      const delay = (-((i * 0.37) % 2.4)).toFixed(2);
      const isHot = ratio >= 0.35 && (i % 2 === 0 || x >= maxX - 10);
      out += `<i class="bv-doom-sp${isHot ? ' is-hot' : ''}" style="--px:${x.toFixed(1)}%;--py:-${driftY}px;--dx:${driftX}px;--ps:${size}px;--pd:${dur}s;--dl:${delay}s;"></i>`;
    }
    return out;
  }

  function computePlayerSeasonProbInfo(name, info, isDoom, ranking) {
    const eng = window.WotanDoomEngine;
    const data = (provider && typeof provider.getData === 'function' ? provider.getData() : null) || {};
    const rec = profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === String(name || '').trim().toLowerCase() ? profileRecords : null;
    if (eng && typeof eng.computePlayerDoomProbability === 'function') {
      return eng.computePlayerDoomProbability(name, {
        seasonWins: info.seasonWins,
        totalRaces: Math.max(0, Number(data.totalRaces || 0)),
        cycleSize: info.cycleSize,
        cycleNum: info.cycleNum,
        triggerWins: info.triggerWins,
        isDoom,
        lastRaceNumber: Number((rec && rec.lastRaceNumber) || (ranking && ranking.lastRaceNumber) || 0),
        overallData: data,
      });
    }
    const p = isDoom || info.seasonWins >= info.triggerWins ? 100 : (info.seasonWins / Math.max(1, info.triggerWins)) * 100;
    return { probPct: p, label: p >= 99.95 ? '100%' : `${p.toFixed(1)}%`, need: info.remaining, rem: 0, muRate: 0, reqRate: 0, hasArchive: false };
  }

  function syncDoomSkullCenter(scopeEl) {
    const root = scopeEl || document;
    const frame = root.querySelector('.bv-profile-doom-slider-frame');
    const identity = root.querySelector('.bv-profile-identity');
    const react = identity && identity.querySelector('.bv-profile-reaction-buttons');
    const skull = frame && frame.querySelector('.bv-doom-slider-skull');
    if (!frame || !react || !skull) return;
    const fRect = frame.getBoundingClientRect();
    const rRect = react.getBoundingClientRect();
    const skW = skull.getBoundingClientRect().width || skull.offsetWidth || 64;
    if (!fRect.width || !rRect.width) return;
    const gaps = [];
    ['.bv-profile-vote-row', '.bv-profile-skull-row'].forEach(sel => {
      const row = react.querySelector(sel);
      if (!row || row.children.length < 2) return;
      const b1 = row.children[0].getBoundingClientRect();
      const b2 = row.children[row.children.length - 1].getBoundingClientRect();
      if (b1.width && b2.width) gaps.push((b1.right + b2.left) / 2);
    });
    const centerX = gaps.length
      ? gaps.reduce((a, b) => a + b, 0) / gaps.length
      : (rRect.left + rRect.width / 2);
    const distFromRight = Math.max(skW * 0.52, Math.min(fRect.width * 0.45, fRect.right - centerX));
    frame.style.setProperty('--doom-sk-right', `${Math.round(distFromRight)}px`);
  }

  function renderDoomSeasonSliderFrame(name, profile, ranking, totalWins) {
    const info = resolveDoomSeasonInfo(name, profile, ranking, totalWins);
    const arc = getPlayerDoomArchive(name);
    const isDoom = Boolean(arc && arc.activeInfo);
    const cs = collectorSoulState(name);
    const isInf = Boolean(hasInfernalStatus(name, profile) || (arc && arc.infInfo) || (cs && cs.harvests.length));
    const isVal = Boolean(hasValhallaStatus(name, profile));
    const particlesHtml = buildDoomSliderParticlesHtml(info.pct, info.ratio);
    const prob = (info.frozen && !info.frozen.pending)
      ? { probPct: info.pct, label: 'FROZEN', need: info.remaining, rem: 0, muRate: 0, reqRate: 0, hasArchive: false }
      : computePlayerSeasonProbInfo(name, info, isDoom, ranking);
    const probTierCls = prob.probPct >= 15 ? 'is-prob-high' : (prob.probPct >= 1 ? 'is-prob-mid' : 'is-prob-low');
    const probGlow = Math.max(0.08, Math.min(1, prob.probPct / 35));
    const formNote = prob.muRate > 0 ? ` · pace: ${(prob.muRate * 100).toFixed(1)}%/race vs ${(prob.reqRate * 100).toFixed(1)}% needed` : '';
    const tooltipText = (info.frozen && !info.frozen.pending)
      ? `DOOM Season frozen for ${name}: the event closed at race ${info.frozen.collectRace.toLocaleString()} and this bar no longer advances until the cycle reset (${info.seasonWins.toLocaleString()}/${info.triggerWins} DOOM wins${isInf ? ' · Infernal Re-Claim' : ''})`
      : `DOOM Season Probability for ${name}: ${prob.label} chance to reach ${info.triggerWins} wins first in Cycle #${info.cycleNum} (${info.seasonWins.toLocaleString()}/${info.triggerWins} wins · ${prob.rem ? prob.rem.toLocaleString() + ' races left in cycle' : ''}${formNote}${isInf ? ' · Infernal Re-Claim' : ''})`;
    const fillVisualPct = info.seasonWins > 0 ? Math.max(2.5, info.pct) : 0;
    const soulsCaptured = arc && Array.isArray(arc.souls) ? arc.souls.length : 0;
    const trophiesAbsorbed = arc ? buildDoomArchivesHtml(name, arc).totalAbsorbed : 0;
    return `<section class="bv-profile-doom-slider-frame tier-${info.tier}${isInf && !isVal ? ' is-infernal-driver' : ''}" data-doom-player="${esc(name)}" style="--doom-prox:${info.ratio.toFixed(3)};--doom-pct:${info.pct.toFixed(2)}%;--doom-prob-glow:${probGlow.toFixed(3)}" aria-label="${isInf && !isVal ? 'INFERNAL, souls captured' : 'DOOM Season Wins &amp; Probability'}">
      <div class="bv-doom-slider-track" role="progressbar" aria-valuemin="0" aria-valuemax="${info.triggerWins}" aria-valuenow="${info.seasonWins}" aria-label="${esc(tooltipText)}" title="${esc(tooltipText)}">
        <div class="bv-doom-slider-fill-clip">
          <div class="bv-doom-slider-fill" style="width:${fillVisualPct.toFixed(2)}%">
            <span class="bv-doom-slider-mist" aria-hidden="true"></span>
          </div>
        </div>
        <div class="bv-doom-slider-particles" aria-hidden="true">${particlesHtml}</div>
        ${info.seasonWins > 0 ? `<span class="bv-doom-slider-thumb" style="left:${fillVisualPct.toFixed(2)}%" aria-hidden="true"></span>` : ''}
        <div class="bv-doom-inbar-content" aria-hidden="true">
          <span class="bv-doom-inbar-left"><span class="bv-doom-sf-dot"></span><strong class="bv-doom-inbar-label">DOOM SEASON</strong><strong class="bv-doom-inbar-label is-retired">RETIRED</strong><strong class="bv-doom-inbar-label is-infernal-label">INFERNAL</strong></span><span class="bv-doom-inbar-center is-souls">${soulsCaptured.toLocaleString()} SOULS CAPTURED</span><span class="bv-doom-inbar-center is-trophies">${trophiesAbsorbed.toLocaleString()} / 333 TROPHIES ABSORBED</span>
          <span class="bv-doom-inbar-right"><strong>${info.seasonWins.toLocaleString()}</strong><span>/ ${info.triggerWins}</span><strong class="bv-doom-inbar-prob ${probTierCls}" title="${info.frozen && !info.frozen.pending ? `DOOM bar frozen at race ${info.frozen.collectRace.toLocaleString()} - event closed` : `Estimated Cycle #${info.cycleNum} DOOM win probability`}">${esc(prob.label)}</strong></span>
        </div>
      </div>
      ${buildDoomSkullStageHtml('md', 'bv-doom-slider-skull', tooltipText)}
    </section>`;
  }

  function profileHtml(name) {
    selectedProfileCar = '';
    const exDrv = doombotExcomDriver(name);
    const resetDrv = resetDriverFor(name);
    const profile = Object.assign({}, provider && provider.getProfile(name) || {},
      exDrv ? { nickname: exDrv.name, nationality: exDrv.nationality, countryCode: exDrv.countryCode, car: exDrv.car, excommunicado: true, banned: true, goldMultiplier: exDrv.goldMultiplier, category: excommCategoryOf(exDrv) } : {});
    const rankingList = provider && provider.getData().ranking || [];
    const rankIndex = rankingList.findIndex(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const ranking = rankIndex >= 0 ? rankingList[rankIndex] : null;
    const rank = ranking ? Number(ranking.rank || rankIndex + 1) : 0;
    const races = getRaceList(name);
    const totalWins = Number(profileRecords && profileRecords.wins != null ? profileRecords.wins : (ranking && ranking.wins || races.filter(r => r.winner).length || 0));
    const observedBest = races.filter(r => r.winner && timeMs(r.time)).map(r => r.time).sort((a,b) => timeMs(a)-timeMs(b))[0] || '';
    const overallBestTime = String((profileRecords && profileRecords.bestTime) || (ranking && ranking.bestTime) || observedBest || '—');
    const carSummary = buildDynamicCarBreakdown(races);
    const shownWins = totalWins; /* trickster zeroed below via exMatch */
    const bestTime = overallBestTime;
    const flagCode = profile.countryCode || (window.WotanApp && window.WotanApp.resolveCountryCode ? window.WotanApp.resolveCountryCode(profile.nationality) : '');
    const flagBg = flagCode ? `<img class="bv-profile-flag-bg" src="https://flagcdn.com/w640/${esc(String(flagCode).toLowerCase())}.png" alt="" aria-hidden="true">` : '';
    const profilePhoto = social && social.profilePhotoKey ? `<img class="bv-profile-photo" data-profile-photo-key="${esc(social.profilePhotoKey)}" alt="${esc(name)} profile photo">` : (social && social.avatarUrl ? `<img class="bv-profile-photo" src="${esc(social.avatarUrl)}" alt="${esc(name)} profile photo">` : `<span class="bv-profile-photo bv-profile-photo-placeholder" role="img" aria-label="${esc(name)} profile image not set">${esc(String(name || 'D').trim().slice(0,1).toUpperCase())}</span>`);
    const spotifyMatch = social && String(social.spotifyUrl || '').match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{10,64})(?:\?[^\s]*)?$/i);
    const spotifySection = spotifyMatch
      ? `<section class="bv-profile-spotify is-compact"><div class="bv-profile-spotify-head"><span>SPOTIFY PICK // ONE TRACK</span><a href="#spotify-tutorial" class="bv-spotify-tutorial-link" data-spotify-tutorial>Tutorial ↗</a></div><iframe src="https://open.spotify.com/embed/track/${esc(spotifyMatch[1])}" title="${esc(name)} Spotify track" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" height="80"></iframe></section>`
      : `<section class="bv-profile-spotify is-compact"><div class="bv-profile-spotify-head"><span>SPOTIFY PICK // ONE TRACK</span><a href="#spotify-tutorial" class="bv-spotify-tutorial-link" data-spotify-tutorial>Tutorial ↗</a></div><div class="bv-profile-spotify-empty" role="group" aria-label="Empty Spotify player"><div class="bv-profile-spotify-empty-left"><span class="bv-profile-spotify-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M17.9 10.9C14.7 9 9.35 8.8 6.3 9.75c-.5.15-1-.15-1.15-.6-.15-.5.15-1 .6-1.15 3.55-1.05 9.4-.85 13.1 1.35.45.25.6.85.35 1.3-.25.35-.85.5-1.3.25zm-.1 2.8c-.25.35-.7.5-1.05.25-2.7-1.65-6.8-2.15-9.95-1.15-.4.1-.85-.1-.95-.5-.1-.4.1-.85.5-.95 3.65-1.1 8.15-.55 11.25 1.35.3.15.45.65.2 1zm-1.2 2.75c-.2.3-.55.4-.85.2-2.35-1.45-5.3-1.75-8.8-.95-.35.1-.65-.15-.75-.45-.1-.35.15-.65.45-.75 3.8-.85 7.1-.5 9.7 1.1.35.15.4.55.25.85z"/></svg></span><div class="bv-profile-spotify-empty-copy"><span class="bv-spotify-brand-txt">Spotify</span><strong>No track set yet.</strong><small>Add one Spotify track to this profile.</small></div></div><div class="bv-profile-spotify-empty-right"><small>PLAYER PREVIEW</small><button type="button" aria-label="No track selected" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg></button></div></div></section>`;
    const reportControl = social && !social.isOwner ? `<details class="bv-profile-report"><summary class="bv-profile-report-trigger" aria-label="Report profile" title="Report profile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 22 20H2L12 3Z"/><path d="M9.5 9a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.8-1.1 1.6"/><circle cx="12" cy="16.5" r=".7" fill="currentColor" stroke="none"/></svg></summary><form class="bv-profile-report-form"><select name="reason" required><option value="">Choose a reason</option><option>Inappropriate photo</option><option>Nudity or sexual content</option><option>Harassment or hate</option><option>Spam or impersonation</option><option>Other</option></select><textarea name="details" maxlength="300" placeholder="Optional details"></textarea><button type="submit">SEND REPORT</button></form></details>` : '';
    const avgDay = avgTimePerDay(name, races);
    const activeHeaderCar = carSummary.latestRaceCar || (profileRecords && profileRecords.lastObservedCar) || profile.car || (profileRecords && profileRecords.car) || '';
    const carLabel = activeHeaderCar || 'Car not set';
    const exMatch = matchExcommunicado(name, profile);
    const isTrickster = Boolean(exMatch && exMatch.category === 'trickster');
    const rankBadgeText = exDrv ? 'EXCOMMUNICADO' : (isTrickster ? 'TRICKSTER' : (rank ? '#' + rank : 'UNRANKED'));
    const headerLic = getDriverLicense(name, profile);
    const headerDoom = Boolean(!exDrv && !isTrickster && headerLic.collectorPendingInfernal);
    const headerInfernal = Boolean(!exDrv && !isTrickster && headerLic.infernal && !headerLic.valhalla && !headerDoom);
    return `<div class="bv-profile-content-columns"><section class="bv-profile-left-column"><div class="bv-profile-identity${flagCode ? ' has-flag-bg' : ''}">${flagBg}${profilePhoto}<div class="bv-profile-identity-main"><div class="bv-profile-title-line"><h2${exDrv ? ' class="bv-excom-name"' : (isTrickster ? ' class="bv-trickster-name"' : '')}>${esc(name)}${exDrv ? ' <span class="bv-excom-chip-inline">EXCOMMUNICADO</span>' : (isTrickster ? ' <span class="bv-trickster-chip-inline">TRICKSTER</span>' : (damnedHarvestFor(name) ? ' <span class="bv-damned-chip-inline">DAMNED SOUL</span>' : ''))}${headerDoom ? ' <span class="bv-doom-chip-inline">DOOM</span>' : (headerInfernal ? ' <span class="bv-infernal-chip-inline">INFERNAL</span>' : '')}</h2>${window.WotanBadges ? window.WotanBadges.htmlFor(name, { verified: (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(name)) ? false : (liveVerifiedSet ? liveVerifiedSet.has(String(name).trim().toLowerCase()) : undefined) }) : ''}<i class="bv-profile-status-dot" aria-hidden="true"></i>${(()=>{const _imm=Boolean(headerLic.valhalla||headerLic.infernal);if(!exDrv&&!isTrickster&&headerLic.collectedCollector)return collectedStatusHtml(name);return `<span class="bv-mortal-chip ${_imm?'is-immortal':'is-mortal'}${headerInfernal?' is-infernal-immortal':''}">${_imm?'IMMORTAL':'MORTAL'}</span>`;})()}<strong class="bv-profile-top-wins${exDrv ? ' is-excommunicado' : ''}">${(isTrickster ? 0 : shownWins).toLocaleString()} ${exDrv ? 'HISTORICAL WINS' : 'WINS'}</strong><strong class="bv-profile-rank${exDrv ? ' is-excommunicado' : ''}">${esc(rankBadgeText)}</strong>${exDrv ? `<strong class="bv-profile-best is-excommunicado" title="Last time this driver played — no last wins or times are shown">LAST PLAYED ${esc(exDrv.stats && exDrv.stats.last ? new Date(Number(exDrv.stats.last)).toLocaleDateString('en-GB') + ' ' + new Date(Number(exDrv.stats.last)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—')}</strong>` : (isTrickster ? `<strong class="bv-profile-best is-trickster" title="All wins reset to 0">ALL WINS RESET TO 0</strong>` : `<strong class="bv-profile-best" title="Personal Best">BEST ${esc(bestTime)}</strong><strong class="bv-profile-avg" title="Avg. Race Time / Active Day">AVG ${esc(avgDay)}</strong>`)}${renderFriendActionHtml(name)}</div><div class="bv-profile-car-line"><p><button type="button" class="bv-profile-car-link bv-profile-identity-country" data-profile-country="${esc(profile.nationality || social && social.nationality || '')}" ${profile.nationality || social && social.nationality ? '' : 'disabled'}>${esc(profile.nationality || social && social.nationality || 'Nationality not set')}</button><span>//</span> <button type="button" class="bv-profile-car-link" data-profile-car="${esc(activeHeaderCar)}" ${activeHeaderCar ? '' : 'disabled'}>${esc(carLabel)}</button></p>${reportControl}</div></div>${renderReactionInline(name)}</div>
      ${exDrv ? `<section class="bv-excom-banner" role="note"><strong>💀 EXCOMMUNICADO</strong><span>Banned under Continental Rules. Wins stay redistributed to legitimate drivers — no competitive position, no last wins and no times are shown for this driver.</span></section>` : (isTrickster ? `<section class="bv-excom-banner is-trickster" role="note"><strong>⚠ TRICKSTER</strong><span>Yellow card. Big fault. All wins reset to 0. Badges off. License: ATTENTION. One chance: join the Wotan Race Discord, accept the rules, say you will not do it again. Do it again = excommunicado forever.</span></section>` : renderDoomSeasonSliderFrame(name, profile, ranking, totalWins))}
      <div class="bv-profile-credentials-row">${renderStatusLicenseCard(name, profile)}${renderAchievementsSection(name, totalWins)}</div>
      ${social && social.reflection ? `<section class="bv-profile-reflection"><span>PERSONAL REFLECTION</span><p>${esc(social.reflection)}</p></section>` : ''}
      ${renderFeaturedCars(name, profile, carSummary)}
      </section><section class="bv-profile-right-column">${spotifySection}${profileRaceFrame(name, races, bestTime, null)}</section></div>`;
  }
  function renderAchievementsTabHtml(name) {
    try { if (window.WotanNewYearFx) window.WotanNewYearFx.preload(); } catch (_) {}
    const rankingList = provider && provider.getData().ranking || [];
    const ranking = rankingList.find(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const wins = Number(profileRecords && profileRecords.wins != null ? profileRecords.wins : (ranking && ranking.wins || 0));
    const badges = getPlayerAchievements(name, wins);
    const rootPrefix = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    achTabBadges = badges;
    achTabName = name;
    const earnedHtml = badges.length
      ? `<div class="bv-ach-tab-grid">${badges.map((b, i) => buildAchCardMarkup(b, name).replace('<article ', `<article data-ach-card-index="${i}" tabindex="0" role="button" aria-haspopup="dialog" `)).join('')}</div>`
      : `<div class="bv-ach-empty"><span>${achievementsData ? 'NO ACHIEVEMENTS EARNED YET' : 'LOADING ACHIEVEMENTS…'}</span><small>${achievementsData ? 'Reach 11+ Bayview Live wins or compete in official events to unlock badges. Check the Achievements FAQ for full unlock criteria.' : ''}</small></div>`;
    return `<section class="bv-tab-section bv-ach-tab-wrap" aria-label="${esc(name)} Earned Achievements">
      <header class="bv-tab-hero-bar">
        <div><span>WOTAN RACE // EARNED ACHIEVEMENTS</span><h3>ACHIEVEMENTS — ${esc(name)}</h3><p>${badges.length} ${badges.length === 1 ? 'badge' : 'badges'} earned · ${wins.toLocaleString()} career Bayview wins</p></div>
        <a class="bv-tab-action-link" href="${esc(rootPrefix)}achievements/">ACHIEVEMENTS FAQ →</a>
      </header>
      <div class="bv-tab-subhead"><h4>EARNED BADGES</h4><span>${badges.length} EARNED</span></div>
      ${earnedHtml}
    </section>`;
  }

  // Known car from the profile already loaded on this page. Some drivers
  // have no car in the race records, so DOOMBOT / BY CAR would show
  // "no recorded car" even when the profile knows the car well.
  // strong = safe to count all recorded races for this car: it is the
  // only car on the profile, or almost every recent race names it.
  function knownProfileCar(name) {
    const key = String(name || '').trim().toLowerCase();
    const rec = (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === key) ? profileRecords : null;
    let car = '', strong = false;
    if (rec) {
      const counts = new Map(); let named = 0;
      [].concat(rec.recentRaces || [], rec.latest || []).forEach(r => {
        const c = String(r && r.car || '').trim(); if (!c) return;
        named += 1; counts.set(c, (counts.get(c) || 0) + 1);
      });
      const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0] || null;
      const cars = (Array.isArray(rec.cars) ? rec.cars : []).map(c => String(c || '').trim()).filter(Boolean);
      if (top && named >= 10 && top[1] / named >= 0.8) { car = top[0]; strong = true; }
      else if (cars.length === 1) { car = cars[0]; strong = true; }
      else if (Array.isArray(rec.carStats) && rec.carStats.length) {
        const cs = rec.carStats.slice().sort((a, b) => (Number(b.races) || 0) - (Number(a.races) || 0))[0];
        car = String(cs && cs.car || '').trim(); strong = Boolean(car);
      }
      if (!car) car = String(rec.lastObservedCar || rec.car || '').trim();
    }
    if (!car && provider && provider.getProfile) {
      try { car = String((provider.getProfile(name) || {}).car || '').trim(); } catch (_) {}
    }
    return car ? { car, strong } : null;
  }
  function renderStatisticsTabHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const ranking = (provider && provider.getData().ranking || []).find(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const races = getRaceList(name);
    const breakdown = buildDynamicCarBreakdown(races);
    const fmtMs = (ms) => {
      if (!ms || !Number.isFinite(ms)) return '—';
      const totalCs = Math.round(ms / 10);
      return `${Math.floor(totalCs / 6000)}:${String(Math.floor((totalCs % 6000) / 100)).padStart(2, '0')}.${String(totalCs % 100).padStart(2, '0')}`;
    };
    const pct = (part, whole) => (whole > 0 && part <= whole) ? `${((part / whole) * 100).toFixed(1)}%` : '—';
    const fmtDate = (ts) => {
      if (!ts) return '—';
      const d = new Date(ts);
      return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    };
    const gapSeconds = (race) => {
      if (!race || race.winner) return null;
      const raw = String(race.gap || '').trim();
      const gm = raw.match(/^\+\s*(\d+(?:\.\d+)?)$/);
      if (gm) return Number(gm[1]);
      const own = timeMs(race.time), win = timeMs(race.winnerTime);
      return (own && win && own >= win) ? (own - win) / 1000 : null;
    };
    // Amostra observada (corridas com carro registrado na corrida), por carro e geral.
    const observedByCar = new Map();
    const observedAll = { races: 0, times: [], positions: [], gaps: [] };
    races.forEach(race => {
      const ms = timeMs(race.time);
      const pos = Number(race.pos);
      const gap = gapSeconds(race);
      observedAll.races += 1;
      if (ms) observedAll.times.push(ms);
      if (Number.isFinite(pos) && pos > 0) observedAll.positions.push(pos);
      if (gap != null) observedAll.gaps.push(gap);
      const car = String(race.carSource || '').toLowerCase() === 'race' ? String(race.car || '').trim() : '';
      if (!car) return;
      const key = car.toLowerCase();
      const entry = observedByCar.get(key) || { car, races: 0, wins: 0, times: [], positions: [], gaps: [], lastUsedAt: 0 };
      entry.races += 1;
      if (race.winner) entry.wins += 1;
      if (ms) entry.times.push(ms);
      if (Number.isFinite(pos) && pos > 0) entry.positions.push(pos);
      if (gap != null) entry.gaps.push(gap);
      const at = epoch(race.finishedAt);
      if (at > entry.lastUsedAt) entry.lastUsedAt = at;
      observedByCar.set(key, entry);
    });
    const avg = (list) => list.length ? list.reduce((sum, n) => sum + n, 0) / list.length : 0;
    const podiumsByCar = new Map();
    (profileRecords && Array.isArray(profileRecords.carStats) ? profileRecords.carStats : []).forEach(cs => {
      const car = String(cs && cs.car || '').trim();
      if (car) podiumsByCar.set(car.toLowerCase(), Math.max(0, Number(cs.podiums) || 0));
    });
    const totalWins = Number(profileRecords && profileRecords.wins != null ? profileRecords.wins : (ranking && ranking.wins || races.filter(r => r.winner).length || 0));
    const recordedRaces = Number((profileRecords && (profileRecords.recordedRaces || profileRecords.totalRaces)) || 0) || races.length;
    const totalPodiums = Number(profileRecords && profileRecords.podiums || 0);
    const observedBest = races.filter(r => r.winner && timeMs(r.time)).map(r => r.time).sort((a, b) => timeMs(a) - timeMs(b))[0] || '';
    const overallBestTime = String((profileRecords && profileRecords.bestTime) || (ranking && ranking.bestTime) || observedBest || '—');
    // No car in the race records, but the profile knows one car well:
    // count the recorded races for that car instead of showing 0 cars.
    const knownCar = (!breakdown.list.length && !(profileRecords && profileRecords.doombotExcom)) ? knownProfileCar(name) : null;
    const byCarFromProfile = Boolean(knownCar && knownCar.strong && recordedRaces > 0);
    if (byCarFromProfile) {
      breakdown.list.push({
        car: knownCar.car, shortCar: shortCarLabel(knownCar.car),
        wins: totalWins, races: recordedRaces,
        bestTime: overallBestTime === '—' ? '' : overallBestTime, bestMs: timeMs(overallBestTime),
        lastUsedAt: races.reduce((m, r) => Math.max(m, epoch(r.finishedAt)), 0),
        fromProfile: true,
      });
    }
    const mostWinsCar = breakdown.list.length ? breakdown.list[0] : null;
    const fastestCar = breakdown.list.filter(c => c.bestMs > 0).sort((a, b) => a.bestMs - b.bestMs)[0] || null;
    const currentCar = breakdown.latestRaceCar || (profileRecords && profileRecords.lastObservedCar) || profile.car || (profileRecords && profileRecords.car) || '';
    const skulls = profileRecords ? (Number(profileRecords.goldSkulls || 0) + Number(profileRecords.silverSkulls || 0) + Number(profileRecords.bronzeSkulls || 0)) : 0;
    const isExcomStats = Boolean(profileRecords && profileRecords.doombotExcom);
    const cards = [
      ['RECORDED RACES', recordedRaces.toLocaleString()],
      [isExcomStats ? 'HISTORICAL WINS' : 'WINS', totalWins.toLocaleString()],
      ['WIN %', pct(totalWins, recordedRaces)],
      ['PODIUMS', totalPodiums ? totalPodiums.toLocaleString() : '—'],
      ['PODIUM %', totalPodiums ? pct(totalPodiums, recordedRaces) : '—'],
      ['BEST TIME', isExcomStats ? 'EXCOMMUNICADO' : overallBestTime],
      ['AVG TIME (OBSERVED)', isExcomStats ? 'EXCOMMUNICADO' : (observedAll.times.length ? fmtMs(avg(observedAll.times)) : '—')],
      ['AVG POSITION (OBSERVED)', observedAll.positions.length ? avg(observedAll.positions).toFixed(1) : '—'],
      ['AVG GAP TO WINNER (OBSERVED)', isExcomStats ? 'EXCOMMUNICADO' : (observedAll.gaps.length ? `+${avg(observedAll.gaps).toFixed(2)}s` : '—')],
      ['MOST WINS CAR', mostWinsCar ? `${mostWinsCar.car} · ${mostWinsCar.wins.toLocaleString()}W` : '—'],
      ['FASTEST CAR', isExcomStats ? 'EXCOMMUNICADO' : (fastestCar ? `${fastestCar.car} · ${fastestCar.bestTime}` : '—')],
      ['CURRENT / LAST OBSERVED CAR', currentCar || '—'],
    ];
    const rows = breakdown.list.map(c => {
      const obs = c.fromProfile
        ? { races: observedAll.races, times: observedAll.times, positions: observedAll.positions, gaps: observedAll.gaps, lastUsedAt: c.lastUsedAt }
        : (observedByCar.get(c.car.toLowerCase()) || { races: 0, times: [], positions: [], gaps: [], lastUsedAt: 0 });
      const podiums = podiumsByCar.has(c.car.toLowerCase()) ? podiumsByCar.get(c.car.toLowerCase()) : (c.fromProfile && totalPodiums ? totalPodiums : null);
      const lastUsed = Math.max(Number(c.lastUsedAt) || 0, obs.lastUsedAt || 0);
      return `<tr>
        <td class="bv-stats-car">${esc(c.car)}</td>
        <td>${c.races.toLocaleString()}</td>
        <td>${c.wins.toLocaleString()}</td>
        <td>${pct(c.wins, c.races)}</td>
        <td>${podiums == null ? '—' : podiums.toLocaleString()}</td>
        <td>${podiums == null ? '—' : pct(podiums, c.races)}</td>
        <td>${isExcomStats ? 'EXCOMMUNICADO' : esc(c.bestTime || '—')}</td>
        <td>${isExcomStats ? '—' : (obs.times.length ? fmtMs(avg(obs.times)) : '—')}</td>
        <td>${obs.positions.length ? avg(obs.positions).toFixed(1) : '—'}</td>
        <td>${isExcomStats ? '—' : (obs.gaps.length ? `+${avg(obs.gaps).toFixed(2)}s` : '—')}</td>
        <td>${totalWins > 0 ? `${((c.wins / totalWins) * 100).toFixed(1)}%` : '—'}</td>
        <td>${fmtDate(lastUsed)}</td>
      </tr>`;
    }).join('');
    const playWin = (wins, plays) => {
      if (!(plays > 0) || wins > plays) return '—';
      const ratio = wins > 0 ? ` · 1 win per ${(plays / wins).toFixed(1)} plays` : '';
      return `${wins.toLocaleString()}W / ${plays.toLocaleString()} plays = ${((wins / plays) * 100).toFixed(1)}%${ratio}`;
    };
    const playWinCars = Array.from(observedByCar.values()).sort((a, b) => b.races - a.races || b.wins - a.wins);
    if (!playWinCars.length && byCarFromProfile) playWinCars.push({ car: knownCar.car, races: recordedRaces, wins: totalWins });
    const playWinCarPlays = playWinCars.reduce((sum, c) => sum + c.races, 0);
    const playWinHtml = `<div class="bv-tab-subhead"><h4>PLAY / WIN RATIO</h4><span>REGISTERED RACES ONLY</span></div>
      <div class="bv-playwin-overall"><span>OVERALL — WHOLE ACCOUNT</span><strong>${esc(playWin(totalWins, recordedRaces))}</strong><small>Registered plays = recorded races in the official history · registered wins = recorded victories.</small></div>
      ${playWinCars.length ? `<div class="bv-playwin-cars">${playWinCars.map(c => `<div class="bv-playwin-car"><span>${esc(c.car)}</span><strong>${esc(playWin(c.wins, c.races))}</strong></div>`).join('')}</div>
      <p class="bv-playwin-note">${byCarFromProfile ? 'The race records have no car for this driver, so the car above comes from the profile and counts all recorded races.' : `Per-car ratio counts only registered races with a recorded car (${playWinCarPlays.toLocaleString()} of ${recordedRaces.toLocaleString()} plays), so per-car plays may add up to less than the overall total.`}</p>` : '<p class="bv-playwin-note">No registered races with a recorded car yet, so there is no per-car ratio.</p>'}`;
    return `<section class="bv-tab-section bv-stats-tab-wrap" aria-label="${esc(name)} Statistics">
      <header class="bv-tab-hero-bar">
        <div><span>WOTAN RACE // STATISTICS</span><h3>STATISTICS — ${esc(name)}</h3><p>${recordedRaces.toLocaleString()} recorded races · ${totalWins.toLocaleString()} wins${skulls ? ` · ${skulls.toLocaleString()} skulls` : ''} · ${observedAll.races.toLocaleString()} observed races in sample${profileRecords && profileRecords.doombotExcom ? ` · <strong class="bv-excom-inline">EXCOMMUNICADO — ${esc(profileRecords.coverage || 'RECOVERED RACES')}</strong>` : ''}</p></div>
      </header>
      <div class="bv-stats-cards">${cards.map(([label, value]) => `<div class="bv-stats-card"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>
      ${playWinHtml}
      <div class="bv-tab-subhead"><h4>DOOMBOT — FORENSIC STATISTICAL ANALYSIS</h4><span>AUTHENTIC ↔ CHEATER</span></div>
      <div class="bv-doombot-slot">${renderDoombotTabHtml(name, null)}</div>
      <div class="bv-tab-subhead"><h4>BY CAR</h4><span>${breakdown.list.length} CARS · AVG COLUMNS FROM OBSERVED RACES ONLY${byCarFromProfile ? ' · CAR FROM PROFILE' : ''}</span></div>
      ${rows ? `<div class="bv-stats-table-wrap"><table class="bv-stats-table">
        <thead><tr><th>CAR</th><th>RACES</th><th>WINS</th><th>WIN %</th><th>PODIUMS</th><th>PODIUM %</th><th>BEST TIME</th><th>AVG TIME (OBS)</th><th>AVG POS (OBS)</th><th>AVG GAP (OBS)</th><th>% OF WINS</th><th>LAST USED</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>` : '<div class="bv-ach-empty"><span>NO CAR STATISTICS RECORDED YET</span><small>Car statistics appear after races with a recorded car.</small></div>'}
    </section>`;
  }
  // DOOMBOT — forensic statistical analysis (read-only; never bans anyone).
  let doombotDataPromise = null;
  function loadDoombotData() {
    if (doombotDataPromise) return doombotDataPromise;
    const parseT = (s) => { const m = String(s || '').match(/^(\d+):(\d{2})\.(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) / 100 : null; };
    doombotDataPromise = (async () => {
      const [arch, cur, carRank] = await Promise.all([
        fetch(TRACKER_RAW_BASE + '/archive.json').then(r => { if (!r.ok) throw new Error('archive'); return r.json(); }),
        fetch(TRACKER_RAW_BASE + '/current.json').then(r => r.ok ? r.json() : { d: [], r: [] }).catch(() => ({ d: [], r: [] })),
        fetch(TRACKER_RAW_BASE + '/cars_ranking.json').then(r => r.ok ? r.json() : null).catch(() => null),
      ]);
      const byId = new Map();
      [arch, cur].forEach(src => {
        const names = src.d || [];
        (src.r || []).forEach(r => {
          const players = (r[9] || []).map(p => ({ pos: p[0], name: names[p[1]] || '', time: parseT(p[2]), car: p.length > 7 ? String(p[7] || '') : '' }));
          byId.set(r[1], { num: r[0], ts: r[2], winnerTime: parseT(r[4]), players });
        });
      });
      const races = Array.from(byId.values()).sort((a, b) => a.ts - b.ts);
      const eraWt = races.slice(-3000).map(r => r.winnerTime).filter(Boolean).sort((a, b) => a - b);
      const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const i = Math.floor(s.length / 2); return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
      const eraMedian = median(eraWt);
      const eraMad = median(eraWt.map(x => Math.abs(x - eraMedian))) || 0.75;
      const drivers = new Map(); const carBest = new Map(); const carBestDriver = new Map();
      races.forEach(race => {
        const fin = race.players.filter(p => p.time && Number.isInteger(p.pos)).sort((a, b) => a.pos - b.pos);
        const second = fin.length > 1 ? fin[1].time : null;
        fin.forEach(p => {
          const key = p.name.toLowerCase();
          let d = drivers.get(key);
          if (!d) { d = { name: p.name, plays: 0, wins: 0, winTimes: [], gaps: [], best: null, sub110: 0, sub109: 0, sub108: 0, cars: new Map(), carTimes: new Map(), firstTs: race.ts, debut: null }; drivers.set(key, d); }
          d.plays += 1;
          if (p.time < 70) { d.sub110 += 1; if (!d.debut) d.debut = { race: d.plays, hours: (race.ts - d.firstTs) / 3600000, time: p.time }; }
          if (p.time < 69) d.sub109 += 1;
          if (p.time < 68) d.sub108 += 1;
          if (d.best == null || p.time < d.best) d.best = p.time;
          if (p.pos === 1) { d.wins += 1; d.winTimes.push(p.time); if (second) d.gaps.push(second - p.time); }
          if (p.car) {
            d.cars.set(p.car, (d.cars.get(p.car) || 0) + 1);
            if (!d.carTimes.has(p.car)) d.carTimes.set(p.car, []);
            d.carTimes.get(p.car).push(p.time);
            if (!carBest.has(p.car) || p.time < carBest.get(p.car)) { carBest.set(p.car, p.time); carBestDriver.set(p.car, key); }
          }
        });
      });
      // Best time by OTHER drivers per car needs the runner-up when subject owns the record:
      // recompute per subject on demand is expensive, so keep top-2 distinct drivers per car.
      const carTop = new Map();
      races.forEach(race => {
        race.players.forEach(p => {
          if (!p.time || !p.car || !Number.isInteger(p.pos)) return;
          const key = p.name.toLowerCase();
          let top = carTop.get(p.car);
          if (!top) { top = []; carTop.set(p.car, top); }
          const ex = top.find(t => t.key === key);
          if (ex) { if (p.time < ex.time) ex.time = p.time; }
          else top.push({ key, time: p.time });
          top.sort((a, b) => a.time - b.time);
          if (top.length > 2) top.length = 2;
        });
      });
      // Official car ranking: best time per car and who holds it. This
      // covers fast drivers whose race records have no car at all.
      const carRecords = new Map();
      ((carRank && carRank.ranking) || []).forEach(e => {
        const car = String(e && e.car || '').trim(); if (!car) return;
        const topTimes = (Array.isArray(e.topTimes) ? e.topTimes : [])
          .map(t => ({ key: String(t && t.nickname || '').trim().toLowerCase(), name: String(t && t.nickname || '').trim(), time: parseT(t && t.time) }))
          .filter(t => t.key && t.time).sort((a, b) => a.time - b.time);
        carRecords.set(car.toLowerCase(), {
          car, best: parseT(e.bestTime),
          bestDriver: String(e.recordHolder || e.bestDriver || '').trim(), topTimes,
        });
      });
      return { races: races.length, eraMedian, eraMad, drivers, carTop, carRecords, median };
    })().catch(err => { doombotDataPromise = null; throw err; });
    return doombotDataPromise;
  }
  function doombotScore(m) {
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const parts = {
      median: clamp((-m.z - 0.25) / 2),
      car: m.carDelta == null ? 0 : clamp(m.carDelta / 2),
      winrate: clamp((m.winrate - 0.50) / 0.30),
      gap: m.gap == null ? 0 : clamp((m.gap - 1.5) / 2),
      floor: clamp((m.floor / Math.max(m.wins, 1) - 0.03) / 0.10),
      debut: m.debut ? clamp((80 - m.debut.race) / 75) : 0,
      sub: clamp((m.sub109 / Math.max(m.plays, 1)) / 0.25),
    };
    const weights = { median: 0.25, car: 0.25, winrate: 0.18, gap: 0.10, floor: 0.07, debut: 0.08, sub: 0.07 };
    const score = Math.round(100 * Object.keys(weights).reduce((s, k) => s + parts[k] * weights[k], 0));
    return { score, parts, weights };
  }
  function doombotBand(score) {
    return score >= 60 ? ['STRONGLY SUSPECT', 'is-strong'] : score >= 30 ? ['SUSPECT', 'is-suspect'] : score >= 15 ? ['WATCH', 'is-watch'] : ['AUTHENTIC', 'is-authentic'];
  }
  // Single source of truth for a driver's DOOMBOT reading: the profile
  // STATISTICS section and the Bayview Live DOOMBOT table both use this,
  // so the same driver always shows the same score in both places.
  function doombotDriverReading(name, data) {
    const exDrv = doombotExcomDriver(name);
    if (exDrv) return excomReading(exDrv);
    const d = data && data.drivers ? data.drivers.get(String(name || '').trim().toLowerCase()) : null;
    if (!d || d.plays < 30) return { insufficient: true, plays: d ? d.plays : 0, wins: d ? d.wins : 0 };
    const medWin = data.median(d.winTimes);
    const z = medWin == null ? 0 : (medWin - data.eraMedian) / (1.4826 * data.eraMad);
    const gap = data.median(d.gaps);
    const floor = d.best == null ? 0 : d.winTimes.filter(t => t <= d.best + 0.3).length;
    let mainCar = Array.from(d.cars.entries()).sort((a, b) => b[1] - a[1])[0] || null;
    let carFromProfile = false;
    if (!mainCar) {
      const known = knownProfileCar(name);
      if (known) { mainCar = [known.car, d.plays]; carFromProfile = true; }
    }
    let carMed = null, otherBest = null, otherBestName = '', carDelta = null, carRecord = null;
    if (mainCar) {
      // No car in the race records: the car median is the median winning
      // time, and it is shown that way. Nothing is invented per race.
      carMed = carFromProfile ? medWin : data.median(d.carTimes.get(mainCar[0]) || []);
      const key = String(name).trim().toLowerCase();
      let topList = data.carTop.get(mainCar[0]);
      if (!topList) {
        for (const [carName, list] of data.carTop.entries()) {
          if (carName.toLowerCase() === mainCar[0].toLowerCase()) { topList = list; break; }
        }
      }
      const top = (topList || []).find(t => t.key !== key);
      const rec = data.carRecords ? data.carRecords.get(mainCar[0].toLowerCase()) : null;
      const recOther = rec ? rec.topTimes.find(t => t.key !== key) : null;
      const candidates = [
        top ? { time: top.time, name: '' } : null,
        recOther ? { time: recOther.time, name: recOther.name } : null,
      ].filter(Boolean).sort((a, b) => a.time - b.time);
      if (candidates.length) { otherBest = candidates[0].time; otherBestName = candidates[0].name; }
      if (carMed != null && otherBest != null) carDelta = otherBest - carMed;
      if (rec && rec.best != null && rec.bestDriver.toLowerCase() === key && recOther) {
        carRecord = { car: rec.car, best: rec.best, nextName: recOther.name, nextTime: recOther.time, gap: recOther.time - rec.best };
      }
    }
    const m = { plays: d.plays, wins: d.wins, winrate: d.wins / d.plays, z, gap, floor, debut: d.debut, sub109: d.sub109, carDelta };
    const { score } = doombotScore(m);
    return {
      insufficient: false, score, band: doombotBand(score),
      plays: d.plays, wins: d.wins, winrate: m.winrate,
      medWin, z, gap, floor, mainCar, carFromProfile, carMed, otherBest, otherBestName, carDelta, carRecord,
      best: d.best, sub110: d.sub110, sub109: d.sub109, sub108: d.sub108, debut: d.debut,
    };
  }
  // Shared with the Bayview Live DOOMBOT table (page.bayview_live.js).
  window.WotanDoombot = {
    loadData: loadDoombotData, reading: doombotDriverReading, band: doombotBand,
    loadExcom: loadDoombotExcom, excomDriver: doombotExcomDriver, isExcom: isDoombotExcomName,
  };
  function renderDoombotTabHtml(name, data) {
    const fmt = (t) => t == null ? '—' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
    const warn = `<div class="bv-doombot-warn" role="note"><strong>⚠ ATTENTION — DOOMBOT DOES NOT BAN ANYONE.</strong><p>DOOMBOT is a forensic statistical analysis system created by Wotan. It was deliberately built to <b>never issue an excommunicado order</b>. Its job is to deliver clean, comparable data so it can be analyzed <b>together with the race replays</b> — replays are never discarded and are fundamental to every bounty hunt / excommunicado analysis. Statistics alone never ban a driver.</p></div>`;
    const how = `<div class="bv-tab-subhead"><h4>HOW DOOMBOT COMPARES</h4><span>FORENSIC STATISTICAL ANALYSIS</span></div>
      <div class="bv-doombot-how">
        <p>DOOMBOT is a <b>Forensic Statistical Analysis</b> system based on scientific and mathematical models. Every driver is compared against three references at the same time: <b>(1) the field</b> — the median winner time of the last 3,000 registered races, using median and MAD (robust statistics that resist outliers); <b>(2) the same car</b> — the driver's median in their main car versus the best time any other driver ever set in that car; and <b>(3) the contemporary elite</b> — the most-winning established drivers of the era.</p>
        <p>It also measures the median gap to 2nd place, how often the driver breaks 1:10 / 1:09 / 1:08, the <b>artificial floor</b> (wins repeated within 0.30s of the personal best — humans have an isolated best with a tail, a constant speed multiplier leaves a repeated floor), and the <b>debut curve</b> (how many registered races until the first elite-level time). The thermometer score is a transparent weighted sum of those signals: median deviation 25% · main-car record delta 25% · proportional winrate 18% · gap to 2nd 10% · debut curve 8% · artificial floor 7% · sub-1:09 rate 7%. Bands: under 15 AUTHENTIC · 15–29 WATCH · 30–59 SUSPECT · 60+ STRONGLY SUSPECT.</p>
        <p>Only registered races from the official history are counted. Car data exists only for part of the history, so main-car metrics use races with a recorded car and say so. If the race records have no car for a driver, DOOMBOT uses the known car from the profile and says so; the car median is then the median winning time. A high reading is a reason to open the replays — never a verdict by itself.</p>
      </div>`;
    const exDrv = doombotExcomDriver(name);
    const head = `<header class="bv-tab-hero-bar"><div><span>WOTAN RACE // STATISTICS // DOOMBOT</span><h3>DOOMBOT — ${esc(name)}</h3><p>Forensic statistical analysis · registered races only${exDrv ? ` · <strong class="bv-excom-inline">EXCOMMUNICADO — ${esc(exDrv.coverage || 'RECOVERED RACES')}</strong>` : ''}</p></div></header>`;
    if (!data) return `<section class="bv-tab-section bv-doombot-wrap" aria-label="${esc(name)} DOOMBOT">${head}<div class="bv-ach-empty"><span>DOOMBOT IS READING THE OFFICIAL HISTORY…</span><small>Loading every registered race to build the comparison. This can take a few seconds.</small></div>${warn}</section>`;
    const d = exDrv ? excomDriverAggregate(exDrv) : data.drivers.get(String(name || '').trim().toLowerCase());
    const reading = doombotDriverReading(name, data);
    if (reading.insufficient) {
      return `<section class="bv-tab-section bv-doombot-wrap" aria-label="${esc(name)} DOOMBOT">${head}
        <div class="bv-ach-empty"><span>INSUFFICIENT DATA</span><small>${d ? `${d.plays.toLocaleString()} registered finishes` : 'No registered finishes'} — DOOMBOT needs at least 30 registered plays before it will read a driver. No score is shown rather than a false one.</small></div>
        ${warn}${how}</section>`;
    }
    const { medWin, z, gap, floor, mainCar, carMed, otherBest, carDelta, score, band } = reading;
    const carFromProfile = Boolean(reading.carFromProfile);
    const otherBestName = reading.otherBestName || '';
    const carRecord = reading.carRecord || null;
    const m = { winrate: reading.winrate };
    const pulseDur = score < 15 ? '0s' : `${Math.max(0.45, 2.4 - score / 45).toFixed(2)}s`;
    // Elite reference: 7 most-winning drivers with 300+ plays, excluding the subject.
    const elite = Array.from(data.drivers.values()).filter(x => x.plays >= 300 && x.name.toLowerCase() !== String(name).trim().toLowerCase()).sort((a, b) => b.wins - a.wins).slice(0, 7);
    const range = (vals, f) => { const v = vals.filter(x => x != null).sort((a, b) => a - b); const t = v.length >= 5 ? v.slice(1, -1) : v; return t.length ? `${f(Math.min(...t))}–${f(Math.max(...t))}` : '—'; };
    const eliteMedWin = range(elite.map(x => data.median(x.winTimes)), fmt);
    const eliteGap = range(elite.map(x => data.median(x.gaps)), v => `${v.toFixed(2)}s`);
    const eliteWr = range(elite.map(x => x.wins / x.plays * 100), v => `${v.toFixed(1)}%`);
    const eliteBest = range(elite.map(x => x.best), fmt);
    const playWin = `${d.wins.toLocaleString()}W / ${d.plays.toLocaleString()} plays = ${(m.winrate * 100).toFixed(1)}%${d.wins ? ` · 1 win per ${(d.plays / d.wins).toFixed(1)} plays` : ''}`;
    let perCar = Array.from(d.cars.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([car, plays]) => {
      const times = d.carTimes.get(car) || [];
      return exDrv
        ? `<div class="bv-playwin-car is-excommunicado"><span>${esc(car)}</span><strong>${plays.toLocaleString()} plays · EXCOMMUNICADO</strong></div>`
        : `<div class="bv-playwin-car"><span>${esc(car)}</span><strong>${plays.toLocaleString()} plays · median ${fmt(data.median(times))} · best ${fmt(Math.min(...times))}</strong></div>`;
    }).join('');
    if (!perCar && !exDrv && mainCar && carFromProfile) {
      perCar = `<div class="bv-playwin-car"><span>${esc(mainCar[0])}</span><strong>${mainCar[1].toLocaleString()} plays · median winning ${fmt(carMed)} · best ${fmt(d.best)}${carRecord ? ` · holds the car record, next best ${esc(carRecord.nextName)} ${fmt(carRecord.nextTime)} (+${carRecord.gap.toFixed(2)}s)` : ''}</strong></div>`;
    }
    const exLastTxt = exDrv && exDrv.stats && exDrv.stats.last ? new Date(Number(exDrv.stats.last)).toLocaleDateString('en-GB') + ' ' + new Date(Number(exDrv.stats.last)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';
    const rows = exDrv ? [
      ['Status', '<strong class="bv-excom-inline">EXCOMMUNICADO</strong>', 'banned under Continental Rules'],
      ['Plays / historical wins / proportional winrate', playWin, `elite winrate ${eliteWr}`],
      ['Last played', exLastTxt, 'activity only — no last wins or times are shown'],
      ['Best / median / gap / sub-1:10 counts', 'EXCOMMUNICADO', 'times are not displayed for excommunicado drivers'],
      ['Main car', mainCar ? `${esc(mainCar[0])} · ${mainCar[1].toLocaleString()} plays with recorded car` : 'no recorded car', 'EXCOMMUNICADO'],
      ['DOOMBOT score', `${score}/100 · ${band[0]}`, 'forensic index — replays decide, statistics alone never ban'],
    ] : [
      ['Plays / wins / proportional winrate', playWin, `elite winrate ${eliteWr}`],
      ['Best time', fmt(d.best), `elite best ${eliteBest}`],
      ['Median winning time', `${fmt(medWin)} (robust z ${z.toFixed(2)})`, `field median ${fmt(data.eraMedian)} · elite ${eliteMedWin}`],
      ['Median gap to 2nd place', gap == null ? '—' : `${gap.toFixed(2)}s`, `elite ${eliteGap}`],
      ['Sub-1:10 / sub-1:09 / sub-1:08', `${d.sub110} / ${d.sub109} / ${d.sub108}`, 'of registered finishes'],
      ['Main car vs everyone else\u2019s record', mainCar ? `${esc(mainCar[0])}: median ${carFromProfile ? 'winning ' : ''}${fmt(carMed)} vs best other ${otherBestName ? esc(otherBestName) + ' ' : ''}${fmt(otherBest)}${carDelta != null ? ` (${carDelta >= 0 ? '+' : ''}${carDelta.toFixed(2)}s)` : ''}` : 'no recorded car', mainCar ? (carFromProfile ? 'car from profile · race records have no car' : `${mainCar[1].toLocaleString()} plays with recorded car`) : '—'],
      ['Debut → first elite time (sub-1:10)', d.debut ? `race #${d.debut.race} · ${d.debut.hours < 48 ? `${d.debut.hours.toFixed(1)}h` : `${(d.debut.hours / 24).toFixed(1)} days`} after debut · ${fmt(d.debut.time)}` : 'never recorded', 'humans usually need a learning curve'],
      ['Artificial floor (wins ≤0.30s of best)', `${floor} of ${d.wins.toLocaleString()} wins`, 'elite: isolated best, median well above'],
    ];
    if (!exDrv && carRecord) {
      rows.splice(6, 0, ['Car record', `Holds the ${esc(carRecord.car)} record: ${fmt(carRecord.best)} · next best ${esc(carRecord.nextName)} ${fmt(carRecord.nextTime)} (+${carRecord.gap.toFixed(2)}s)`, 'official car ranking']);
    }
    return `<section class="bv-tab-section bv-doombot-wrap" aria-label="${esc(name)} DOOMBOT">${head}
      <div class="bv-doombot-thermo ${band[1]}" style="--doombot-score:${score};--doombot-pulse:${pulseDur}">
        <div class="bv-doombot-thermo-head"><span>AUTHENTIC ↔ CHEATER THERMOMETER</span><strong>${band[0]} · ${score}/100</strong></div>
        <div class="bv-doombot-bar" role="img" aria-label="DOOMBOT score ${score} of 100, ${band[0]}"><i class="bv-doombot-marker"></i></div>
        <div class="bv-doombot-scale"><span>AUTHENTIC</span><span>WATCH</span><span>SUSPECT</span><span>STRONGLY SUSPECT</span></div>
        <small>Composite of median deviation, main-car record delta, proportional winrate, gap to 2nd, debut curve, artificial floor and sub-1:09 rate — formula below. The higher the reading, the faster DOOMBOT pulses.</small>
      </div>
      <div class="bv-tab-subhead"><h4>FORENSIC STATISTICS</h4><span>DRIVER vs FIELD / ELITE · ${data.races.toLocaleString()} REGISTERED RACES</span></div>
      <div class="bv-stats-table-wrap"><table class="bv-stats-table bv-doombot-table">
        <thead><tr><th>METRIC</th><th>${esc(name)}</th><th>REFERENCE</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td class="bv-stats-car">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody>
      </table></div>
      ${perCar ? `<div class="bv-tab-subhead"><h4>${carFromProfile && !exDrv ? 'BY CAR' : 'BY CAR (RECORDED CAR ONLY)'}</h4><span>${carFromProfile && !exDrv ? 'CAR FROM PROFILE · RACE RECORDS HAVE NO CAR' : 'PLAYS WITH A RECORDED CAR'}</span></div><div class="bv-playwin-cars">${perCar}</div>` : ''}
      ${warn}${how}</section>`;
  }
  function loadPlayerCars(forceFresh) {
    if (!forceFresh && playerCarsData && (Date.now() - Number(playerCarsData._loadedAt || 0)) < 60000) {
      return Promise.resolve(playerCarsData);
    }
    if (!forceFresh && playerCarsPromise) return playerCarsPromise;
    const root = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const mergeCars = (baseObj, liveObj) => {
      const merged = {};
      const src = [baseObj && baseObj.cars, liveObj && liveObj.cars];
      src.forEach(map => {
        if (!map || typeof map !== 'object') return;
        Object.keys(map).forEach(k => {
          const nk = String(k || '').toLowerCase();
          if (!nk || !map[k] || typeof map[k] !== 'object') return;
          merged[nk] = Object.assign({}, merged[nk] || {}, map[k]);
        });
      });
      return {
        cars: merged,
        doomCollection: (() => {
          const byKey = new Map();
          [baseObj && baseObj.doomCollection, liveObj && liveObj.doomCollection].forEach(list => {
            (Array.isArray(list) ? list : []).forEach(dc => {
              if (!dc || typeof dc !== 'object') return;
              const k = String(dc.id || ((dc.collector || 'wotan') + ':' + (dc.nickname || ''))).trim().toLowerCase();
              if (k) byKey.set(k, Object.assign({}, byKey.get(k) || {}, dc));
            });
          });
          return Array.from(byKey.values());
        })(),
        _loadedAt: Date.now(),
      };
    };
    const p = (async () => {
      let staticData = null;
      let liveData = null;
      try {
        const sr = await fetch(root + 'data/player_cars.json?v=20261230collectedcars1', { cache: 'no-cache' });
        if (sr.ok) staticData = await sr.json();
      } catch (_) {}
      const base = apiUrl();
      if (base) {
        try {
          const lr = await fetch(base + '?action=playerCars&_=' + (forceFresh ? Date.now() : Math.floor(Date.now() / 60000)), { cache: forceFresh ? 'no-store' : 'default' });
          if (lr.ok) {
            const j = await lr.json();
            if (j && j.ok && j.cars) liveData = j;
          }
        } catch (_) {}
      }
      playerCarsData = mergeCars(staticData, liveData);
      return playerCarsData;
    })().finally(() => { playerCarsPromise = null; });
    playerCarsPromise = p;
    return p;
  }
  function validateNfsBuildClient_(rawText) {
    if (typeof rawText !== 'string' || !rawText.trim()) return { ok: false, error: 'Empty JSON file.' };
    if (new TextEncoder().encode(rawText).length > 65536) return { ok: false, error: 'File exceeds 64 KB limit.' };
    if (/"(?:__proto__|constructor|prototype)"\s*:/i.test(rawText)) return { ok: false, error: 'Forbidden JSON key detected.' };
    let p;
    try { p = JSON.parse(rawText); } catch (_) { return { ok: false, error: 'Invalid JSON syntax.' }; }
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, error: 'Root JSON must be an object.' };
    if (p.format !== 'nfsu2-car-blueprint' || p.v !== 1 || p.game !== 'ug2') return { ok: false, error: 'Only standardized NFSU2 .nfsbuild.json (v1) files are accepted.' };
    const allowed = new Set(['HUMMER','ESCALADE','NAVIGATOR','240SX','350Z','SKYLINE','SUPRA','COROLLA','RX7','RX8','MIATA','CIVIC','RSX','S2000','G35','IS300','IMPREZAWRX','LANCEREVO8','ECLIPSE','3000GT','MUSTANGGT','GTO','SENTRA','CELICA','GOLF','FOCUS','TT','A3','PEUGOT','PEUGOT106','CORSA','TIBURON']);
    const carId = String((p.carModel && p.carModel.id) || '').trim().toUpperCase();
    if (!allowed.has(carId)) return { ok: false, error: 'Unsupported NFSU2 car model: ' + carId.slice(0, 24) };
    if (/[<>]/.test(rawText) || /(?:javascript:|vbscript:|<script)/i.test(rawText)) return { ok: false, error: 'Unsafe markup detected in JSON.' };
    return { ok: true, carId, blueprint: p };
  }
  function renderGarageTabHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const carLabel = profile.car || 'Car not set';
    const rootPfx = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const nickKey = String(name || '').trim().toLowerCase();
    const record = (playerCarsData && playerCarsData.cars && playerCarsData.cars[nickKey]) || {};
    const st = authState();
    const loggedNick = String((st && st.user && (st.user.displayNick || st.user.nickname)) || '').trim().toLowerCase();
    const isLoggedOwner = Boolean((social && social.isOwner) || (st && st.sessionToken && loggedNick && loggedNick === nickKey));
    const gallery = Array.isArray(social && social.carShowcase) ? social.carShowcase : ['', '', ''];
    const targetCar = (social && social.carShowcaseTargetCar) || carLabel;
    const arc = getPlayerDoomArchive(name);
    const carSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 14l2-5c.4-1 1.4-1.7 2.5-1.7h9c1.1 0 2.1.7 2.5 1.7l2 5v4h-2v-1.5H5V18H3v-4Z"/><circle cx="7" cy="14.5" r="1.4" fill="currentColor"/><circle cx="17" cy="14.5" r="1.4" fill="currentColor"/></svg>`;
    const nowMs = Date.now();
    const renderBlueprintSlot = (slotKey, title) => {
      const entry = record[slotKey] || null;
      const isCustom = Boolean(entry && entry.carId);
      const nextMs = Number((entry && entry.nextChangeAtMs) || 0);
      const locked = isCustom && nextMs > nowMs;
      const lockDate = locked ? String(entry.nextChangeAt || new Date(nextMs).toISOString()).slice(0, 16).replace('T', ' ') + ' UTC' : '';
      const garageHref = isCustom
        ? (entry.presetSlug ? `${rootPfx}garage/?v=20261230lights5&car=${encodeURIComponent(entry.presetSlug)}` : `${rootPfx}garage/?v=20261230lights5&driver=${encodeURIComponent(name)}&slot=${slotKey}`)
        : `${rootPfx}garage/?v=20261230lights5&car=hummer`;
      const srcLabel = isCustom ? String(entry.source || 'SITE').replace(/_/g, ' ') : 'DEFAULT';
      const modelTxt = isCustom ? (entry.carLabel || entry.carId) : 'Wotan Hummer H2';
      const plateTxt = isCustom ? (entry.plate || entry.carId) : 'WOTAN';
      const ratingTxt = isCustom && Number.isFinite(Number(entry.rating)) ? `${Number(entry.rating)}/27` : 'DEFAULT';
      const fb = garageUploadFeedback.slot === slotKey && garageUploadFeedback.text
        ? `<div class="bv-gr-fb ${garageUploadFeedback.type === 'err' ? 'is-err' : 'is-ok'}" role="status">${esc(garageUploadFeedback.text)}</div>`
        : '';
      const uploadCtrl = isLoggedOwner
        ? `<div class="bv-gr-upload-row">
            <label class="bv-gr-upload-btn${locked ? ' is-locked' : ''}" title="${locked ? '7-day cooldown active' : 'Upload standardized .nfsbuild.json (max 64 KB)'}">
              ${locked ? `LOCKED (${esc(lockDate)})` : `UPLOAD .NFSBUILD.JSON`}
              <input type="file" accept=".json,.nfsbuild" data-garage-upload-input="${slotKey}" ${locked ? 'disabled' : ''} hidden>
            </label>
            <small>Discord: <code>/${slotKey === 'backup' ? 'backup_car' : 'main_car'}</code> · 7-day lock</small>
          </div>${fb}`
        : `<small class="bv-gr-slot-hint">${isCustom ? (locked ? `Next update: ${esc(lockDate)}` : `Updated via ${esc(srcLabel)}`) : 'Default Wotan Hummer H2 — owner can upload .nfsbuild.json.'}</small>`;
      return `<article class="bv-gr-slot-card${isCustom ? ' is-custom' : ' is-default'}">
        <div class="bv-gr-slot-media">
          ${slotKey === 'main' && !isCustom
            ? `<img src="${esc(rootPfx)}assets/wotan_hummer.png" alt="Default Wotan Hummer H2" loading="lazy">`
            : `<img src="${esc(rootPfx)}assets/wotan_hummer.png" alt="${esc(modelTxt)}" loading="lazy" class="${isCustom ? 'is-placeholder-thumb' : ''}">`}
          <span class="bv-gr-slot-kicker">${esc(title)}</span>
          <span class="bv-gr-slot-src${isCustom ? ' is-live' : ''}">${esc(srcLabel)}</span>
        </div>
        <div class="bv-gr-slot-body">
          <div class="bv-gr-slot-title">
            <strong>${esc(modelTxt)}</strong>
            <span class="bv-gr-plate">${esc(plateTxt)}</span>
          </div>
          <div class="bv-gr-slot-meta">
            <span>${esc(ratingTxt)}</span>
            ${entry && entry.updatedAt ? `<span>${esc(String(entry.updatedAt).slice(0, 10))}</span>` : '<span>SHOWCASE</span>'}
          </div>
          <a class="bv-tab-action-link bv-gr-view-btn" href="${esc(garageHref)}">VIEW IN 3D GARAGE →</a>
          ${uploadCtrl}
        </div>
      </article>`;
    };
    const showcaseTiles = [0, 1, 2].map(index => {
      const key = gallery[index];
      return `<div class="bv-profile-car-tile bv-garage-photo-tile">${key ? `<img data-profile-car-key="${esc(key)}" alt="${esc(name)} ${esc(targetCar)} photo ${index + 1}">` : '<span>COMING<br>SOON</span>'}<small class="bv-garage-slot-tag">${index === 0 ? 'MAIN SHOWCASE' : `ANGLE #${index + 1}`}</small></div>`;
    }).join('');
    const relicsHtml = arc.relicCars.length
      ? `<div class="bv-doom-list">${arc.relicCars.map(c => `<article class="bv-doom-relic-car"><div class="bv-doom-car-cage">${carSvg}<span class="bv-doom-car-frost" aria-hidden="true"></span></div><div class="bv-doom-relic-info"><strong>${esc(c.model)} · ${esc(c.fromNick)}</strong><span>${c.frozenAt ? `Collected ${esc(c.frozenAt)}` : `Cycle #${esc(c.cycle)}`} · DOOM Soul Vault</span></div>${c.garageSlug ? `<a class="bv-tab-action-link" href="${esc(rootPfx)}garage/?v=20261230lights5&car=${encodeURIComponent(c.garageSlug)}">3D →</a>` : '<span class="bv-doom-relic-badge">DEATH RELIC</span>'}</article>`).join('')}</div>`
      : `<div class="bv-garage-relics-empty"><strong>NO FROZEN DEATH RELICS YET</strong><small>When ${esc(name)} claims a cursed soul under 777 DOOM, that captured victim's active car locks permanently inside this vault.</small></div>`;
    return `<section class="bv-tab-section bv-garage-tab-wrap" aria-label="${esc(name)} Garage">
      <header class="bv-tab-hero-bar">
        <div>
          <span>NFSU2 BAYVIEW GARAGE // MAIN &amp; BACKUP BLUEPRINTS</span>
          <h3>${esc(carLabel)}</h3>
          <p>${social && social.carShowcaseTargetCar ? `Featured showcase model: ${esc(social.carShowcaseTargetCar)}` : 'Standardized .nfsbuild.json blueprints · 7-day cooldown per slot.'}</p>
        </div>
        <div class="bv-garage-actions">
          <a class="bv-tab-action-link" href="${esc(rootPfx)}garage/?v=20261230lights5">OPEN 3D GARAGE →</a>
          <a class="bv-tab-action-link" href="${esc(rootPfx)}cemetery/">CEMETERY 3D →</a>
          ${profile.car ? `<button type="button" class="bv-tab-action-link" data-profile-car="${esc(profile.car)}">CAR RECORDS TOP 10</button>` : ''}
          <button type="button" class="bv-profile-compare-car" data-profile-compare style="margin:0;">COMPARE WITH MY CAR</button>
        </div>
      </header>
      <div class="bv-tab-subhead"><h4>MAIN &amp; BACKUP CARS (3D BLUEPRINTS)</h4><span>MAX 64 KB · 7-DAY LOCK</span></div>
      <div class="bv-gr-slots-grid">
        ${renderBlueprintSlot('main', 'MAIN CAR')}
        ${renderBlueprintSlot('backup', 'BACKUP CAR')}
      </div>
      <aside class="bv-gr-onboard-card" aria-label="Driver License & Profile Setup">
        <div class="bv-gr-onboard-head">
          <div>
            <small>HOW TO UNLOCK YOUR GARAGE &amp; SPOTIFY</small>
            <h4>ISSUE DRIVER LICENSE → LOGIN → MANAGE PROFILE</h4>
          </div>
          <button type="button" class="bv-tab-action-link" data-spotify-tutorial>OPEN SETUP GUIDE ↗</button>
        </div>
        <div class="bv-gr-onboard-steps">
          <div><b>01</b><span>Join <a href="https://discord.gg/exwPFsSKb" target="_blank" rel="noopener">Wotan Race Discord</a> &amp; run <code>/gametag</code>, <code>/nationality</code>, <code>/car</code>.</span></div>
          <div><b>02</b><span>Issue your official <strong>Driver License</strong> (<code>VISA PASS</code> / <code>WR-XXXX</code>).</span></div>
          <div><b>03</b><span>Run <code>/reset_my_password</code> in <code>#reset_password</code> &amp; sign in on <strong>wotanrace.org</strong>.</span></div>
          <div><b>04</b><span>Upload <strong>MAIN / BACKUP</strong> (<code>.nfsbuild.json</code> or Discord <code>/main_car</code> &amp; <code>/backup_car</code>) &amp; set your <strong>Spotify Track</strong>.</span></div>
        </div>
      </aside>
      <div class="bv-tab-subhead"><h4>CAR PHOTO SHOWCASE</h4><span>${gallery.filter(Boolean).length} / 3 PHOTOS</span></div>
      <div class="bv-garage-showcase-grid">${showcaseTiles}</div>
      <section class="bv-garage-relics-box">
        <div class="bv-doom-panel-head">
          <h4>FROZEN DEATH RELICS GARAGE</h4>
          <button type="button" class="bv-tab-action-link is-doom-mini" data-profile-tab="doom">OPEN DOOM CRYPT →</button>
        </div>
        ${relicsHtml}
      </section>
    </section>`;
  }
  function profileRaceFrame(name, overrideRaces, overrideBest, selectedCarEntry) {
    const profile = provider && provider.getProfile(name) || {};
    const ranking = (provider && provider.getData().ranking || []).find(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const races = Array.isArray(overrideRaces) ? overrideRaces : getRaceList(name);
    const fullRaceById = new Map();
    const fullRaceByNum = new Map();
    if (provider) {
      const d = provider.getData() || {};
      const pool = [].concat(d.races || [], d.recentRaces || [], d.lastRace ? [d.lastRace] : [], provider.getArchive() || []);
      pool.forEach(r => {
        if (!r) return;
        const rid = String(r.id || '').trim();
        const rnum = Number(r.raceNumber || r.number || 0);
        if (rid && !fullRaceById.has(rid)) fullRaceById.set(rid, r);
        if (rnum > 0 && !fullRaceByNum.has(rnum)) fullRaceByNum.set(rnum, r);
      });
    }
    const resolveFullRace = (race) => {
      if (!race) return null;
      const rid = String(race.id || '').trim();
      const rnum = Number(race.number || race.raceNumber || 0);
      return (rid && fullRaceById.get(rid)) || (rnum > 0 && fullRaceByNum.get(rnum)) || null;
    };
    const resolveRaceMs = (race) => {
      const direct = timeMs(race && race.time);
      if (direct) return direct;
      const gapRaw = String((race && (race.time || race.gap)) || '').trim();
      const gm = gapRaw.match(/^\+\s*(\d+(?:\.\d+)?)$/);
      if (!gm) return 0;
      const found = resolveFullRace(race);
      const wt = String((race && race.winnerTime) || (found && found.winnerTime) || '').trim();
      const wms = timeMs(wt);
      return wms ? wms + Math.round(Number(gm[1]) * 1000) : 0;
    };
    const resolveRaceGap = (race, ownMs, rawTime) => {
      const full = resolveFullRace(race);
      if (race && race.winner) {
        const players = full && Array.isArray(full.players) ? full.players : [];
        const runnerUp = players
          .filter(p => p && !p.banned && !p.censored && Number(p.pos) > 1)
          .sort((a, b) => Number(a.pos) - Number(b.pos))[0];
        if (runnerUp) {
          const rGap = String(runnerUp.gap || '').trim();
          const rTime = String(runnerUp.time || '').trim();
          const gm = (rGap || (rTime.startsWith('+') ? rTime : '')).match(/^\+\s*(\d+(?:\.\d+)?)$/);
          if (gm) {
            return { text: `−${Number(gm[1]).toFixed(2)}s`, cls: 'is-faster' };
          }
          const rMs = timeMs(rTime);
          if (rMs && ownMs && rMs >= ownMs) {
            return { text: `−${((rMs - ownMs) / 1000).toFixed(2)}s`, cls: 'is-faster' };
          }
        }
        return { text: '—', cls: '' };
      }
      const gapRaw = String((race && race.gap) || (rawTime.startsWith('+') ? rawTime : '')).trim();
      const gm = gapRaw.match(/^[+-]?\s*(\d+(?:\.\d+)?)$/);
      if (gm) {
        return { text: `+${Number(gm[1]).toFixed(2)}s`, cls: 'is-slower' };
      }
      const wt = String((race && race.winnerTime) || (full && full.winnerTime) || '').trim();
      const wtMs = timeMs(wt);
      if (wtMs && ownMs) {
        const delta = ownMs - wtMs;
        return {
          text: `${delta < 0 ? '−' : '+'}${(Math.abs(delta) / 1000).toFixed(2)}s`,
          cls: delta < 0 ? 'is-faster' : 'is-slower',
        };
      }
      return { text: '—', cls: '' };
    };
    const bestTime = String(overrideBest || (profileRecords && profileRecords.bestTime) || (ranking && ranking.bestTime) || races.filter(r => r.winner && resolveRaceMs(r)).map(r => r.time).sort((a,b)=>timeMs(a)-timeMs(b))[0] || '—');
    const bestMs = timeMs(bestTime);
    const bestRaces = (!selectedCarEntry && profileRecords && Array.isArray(profileRecords.best) && profileRecords.best.length >= 10)
      ? profileRecords.best
      : races.filter(r => r.winner && resolveRaceMs(r)).sort((a, b) => resolveRaceMs(a) - resolveRaceMs(b)).slice(0, 10);
    const resetDrv = resetDriverFor(name);
    const markedBestRaces = (resetDrv && !selectedCarEntry && Array.isArray(resetDrv.bestTimes))
      ? resetDrv.bestTimes.map(r => ({
          id: r.id, number: r.number, finishedAt: r.finishedAt, pos: '1', winner: true,
          time: r.time, winnerTime: r.time, gap: '', car: r.car || '',
          carSource: r.car ? 'race' : '', excommunicadoReset: true,
        }))
      : [];
    const mergedBestRaces = markedBestRaces.length
      ? bestRaces.concat(markedBestRaces).sort((a, b) => resolveRaceMs(a) - resolveRaceMs(b)).slice(0, 10)
      : bestRaces;
    const exDrv = doombotExcomDriver(name);
    if (exDrv) {
      const fmtD = (value) => { const ts = epoch(value); if (!ts) return '—'; const dd = new Date(ts); return `${String(dd.getDate()).padStart(2,'0')}/${String(dd.getMonth()+1).padStart(2,'0')}/${dd.getFullYear()}, ${String(dd.getHours()).padStart(2,'0')}:${String(dd.getMinutes()).padStart(2,'0')}`; };
      const lastPlayed = races.length ? fmtD(races[0].finishedAt) : '—';
      const exRows = races.map((race, index) => {
        const raceCar = String(race.carSource || '').toLowerCase() === 'race' ? String(race.car || '').trim() : '';
        return `<div class="bv-profile-race is-excommunicado bv-excom-race-simple"><b>${index+1}</b><span class="bv-profile-race-number">#${esc(race.number)}</span><time>${esc(fmtD(race.finishedAt))}</time><span class="bv-profile-race-car-name">${esc(raceCar || '—')}</span><span class="${race.winner?'is-win':'is-place'}">${race.winner?'WIN':`PLACE <b>${esc(race.pos||'—')}</b>`}</span><span class="bv-excom-race-tag">EXCOMMUNICADO</span></div>`;
      }).join('');
      return `<section class="bv-profile-race-frame is-excommunicado"><div class="bv-profile-race-frame-head"><div><h3>EXCOMMUNICADO</h3><span>// LAST PLAYED ${esc(lastPlayed)} · NO LAST WINS OR TIMES SHOWN</span></div></div><div class="bv-profile-race-column-head bv-excom-simple-head"><span>#</span><span>RACE</span><span>DATE</span><span>CAR</span><span>RESULT</span><span class="bv-excom-col-head">STATUS</span></div><div class="bv-profile-race-list">${exRows}</div>${exDrv.note ? `<p class="bv-excom-race-note">${esc(exDrv.note)}</p>` : ''}</section>`;
    }
    const rows = profileRaceMode === 'best' ? mergedBestRaces : races.slice(0,10);
    const title = profileRaceMode === 'best' ? '10 BEST WINS' : 'LAST 10 RACES';
    const detail = selectedCarEntry
      ? `${selectedCarEntry.shortCar.toUpperCase()} ONLY`
      : (profileRaceMode === 'best' ? (resetDrv ? 'LOWEST WIN TIME · PRE-RESET BANNED · ANNULLED' : 'LOWEST WIN TIME') : (exDrv ? `${races.length.toLocaleString()} RECOVERED · EXCOMMUNICADO` : 'NEWEST FIRST'));
    const formatRaceMs = (ms) => {
      const totalCs = Math.max(0, Math.round(ms / 10));
      const mins = Math.floor(totalCs / 6000);
      const remCs = totalCs % 6000;
      const secs = Math.floor(remCs / 100);
      const cs = remCs % 100;
      return `${mins}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    };
    const formatShortDate = (value) => {
      const ts = epoch(value);
      if (!ts) return '—';
      const d = new Date(ts);
      const day = String(d.getDate()).padStart(2, '0');
      const mon = String(d.getMonth() + 1).padStart(2, '0');
      const hr = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${mon}, ${hr}:${min}`;
    };
    const rowsHtml = Array.from({length:(exDrv && profileRaceMode !== 'best' ? rows.length : 10)},(_,index)=>{
      const race=rows[index];
      if(!race) return `<div class="bv-profile-race is-empty"><b>${index+1}</b><span>—</span><time>—</time><span class="bv-profile-race-car-name">—</span><span>—</span><strong>—</strong><i class="bv-profile-race-gap">—</i><i class="bv-profile-race-diff">—</i><em>—</em></div>`;
      const ms = resolveRaceMs(race);
      const rawTime = String(race.time || '').trim();
      const displayTime = (!rawTime || rawTime.startsWith('+')) && ms ? formatRaceMs(ms) : (rawTime || '—');
      const gapInfo = race.excommunicadoReset ? { text: '—', cls: '' } : resolveRaceGap(race, ms, rawTime);
      const hasDiff = Boolean(ms && bestMs);
      const diff = hasDiff ? ms - bestMs : 0;
      const diffText = hasDiff ? `${diff < 0 ? '−' : '+'}${(Math.abs(diff) / 1000).toFixed(2)}s` : '—';
      const date = formatShortDate(race.finishedAt);
      const skull = (race.silverSkullEarned ? skullIcon('silver', 'Silver skull earned in this race') : '') + (race.goldSkullEarned ? skullIcon('gold', 'Gold skull earned in this race') : '');
      const raceCar = String(race.carSource || '').toLowerCase() === 'race' ? String(race.car || '').trim() : '';
      const carCell = `<span class="bv-profile-race-car-name">${esc(raceCar || '—')}</span>`;
      return `<div class="bv-profile-race${exDrv || race.excommunicadoReset ? ' is-excommunicado' : ''}"><b>${index+1}</b><span class="bv-profile-race-number">#${esc(race.number)}${skull}</span><time>${esc(date)}</time>${carCell}<span class="${race.excommunicadoReset?'is-place':(race.winner?'is-win':'is-place')}">${race.excommunicadoReset?'ANNULLED':(race.winner?'WIN':`PLACE <b>${esc(race.pos||'—')}</b>`)}</span><strong>${esc(displayTime)}</strong><i class="bv-profile-race-gap ${gapInfo.cls}">${esc(gapInfo.text)}</i><i class="bv-profile-race-diff ${diff<0?'is-faster':diff>0?'is-slower':''}">${esc(diffText)}</i><em>${esc(bestTime)}</em>${race.excommunicadoReset ? '<span class="bv-excom-race-tag">BANNED</span>' : (exDrv ? '<span class="bv-excom-race-tag">EXCOMMUNICADO</span>' : '')}</div>`;
    }).join('');
    const resetCarBtn = selectedCarEntry ? `<button type="button" class="bv-profile-race-reset-car" data-profile-car-filter="">ALL CARS</button>` : '';
    return `<section class="bv-profile-race-frame${exDrv ? ' is-excommunicado' : ''}"><div class="bv-profile-race-frame-head"><div><h3>${title}</h3><span>// ${detail}</span></div><div class="bv-profile-race-head-actions">${resetCarBtn}<button type="button" data-profile-race-toggle>${profileRaceMode==='best'?(exDrv?'SHOW ALL RECOVERED':'SHOW LAST 10'):'SHOW BEST 10'}</button></div></div><div class="bv-profile-race-column-head"><span>#</span><span>RACE</span><span>DATE</span><span>CAR</span><span>RESULT</span><span>${profileRaceMode==='best'?'WIN TIME':'TIME'}</span><span>GAP</span><span>DIFF</span><span>BEST</span>${exDrv || (resetDrv && profileRaceMode === 'best') ? '<span class="bv-excom-col-head">STATUS</span>' : ''}</div><div class="bv-profile-race-list">${rowsHtml}</div>${exDrv && exDrv.note ? `<p class="bv-excom-race-note">${esc(exDrv.note)}</p>` : ''}</section>`;
  }
  // CAR RECORDS 3D (owner order 2026-12-30): one 3D car from the garage
  // engine inside the CAR RECORDS // TOP 10 modal. Selection contract:
  // window.WotanCarRecords3D.resolve(modelName) -> null | { src }
  //   null / undefined / throw / missing src = car has no confirmed match
  //   in the garage DEFAULTS (e.g. U1/MW cars, Corsa): no 3D at all, no
  //   placeholder and no wrong car.
  //   { src } = '<root prefix>garage/?embed=1&clean=1&v=20261230lights5&car=<DEFAULTS id>'.
  // WARM ENGINE (owner order 2026-12-30 18:34, swapping cars must open
  // fast): the first matched car boots ONE garage iframe; closing the
  // modal parks it hidden in place instead of destroying it, and the next
  // car (reopen or direct swap) is selected inside the live engine via
  // postMessage {type:'wotan-garage-select',id} — no iframe reload, no
  // core re-parse. Measured constraints behind this shape:
  //   - Moving an iframe (or its modal) in the DOM reloads it, and every
  //     modal shares z-index 2147483647, so the parked modal can neither
  //     be reparented nor z-bumped over a later profile/layered modal.
  //     If such a modal sits after the parked one in DOM order it would
  //     cover it, so that open falls back to a cold fresh modal (correct
  //     stacking beats warmth; the next swaps are warm again).
  //   - display:none does NOT pause rAF inside an iframe, so the garage
  //     embed gates its own rAF loop (IntersectionObserver + park/select
  //     messages in garage/index.html): parked/suspended/no-match means
  //     zero rendered frames, and the shell stays hidden so the previous
  //     car can never flash. The iframe also stays visibility:hidden
  //     here until the garage verdicts ok for the wanted id.
  //   - A parked engine is released after CAR_ENGINE_IDLE_MS so the
  //     WebGL context/GPU memory is not held for the whole session.
  function carRecords3dSrc(model) {
    try {
      const resolver = window.WotanCarRecords3D;
      const hit = resolver && typeof resolver.resolve === 'function' ? resolver.resolve(model) : null;
      const src = hit && typeof hit.src === 'string' ? hit.src.trim() : '';
      if (!src || /^(?:javascript|data|vbscript):/i.test(src)) return '';
      return src;
    } catch (_) { return ''; }
  }
  function carRecords3dId(src) {
    try {
      const id = new URL(src, window.location.href).searchParams.get('car') || '';
      return /^[A-Z0-9]+$/.test(id) ? id : '';
    } catch (_) { return ''; }
  }
  const CAR_ENGINE_IDLE_MS = 15 * 60 * 1000; // frozen ready frame held for instant reopen
  const CAR_ENGINE_SWAP_TIMEOUT_MS = 15000;
  let carEngine = null;
  // POSTER (owner 2026-12-30 20:47 F5 fix): one engine holds one painted
  // frame, so only one table car can be frozen-ready at a time. Every
  // frame-ready verdict carries a real captured frame of that car from
  // the garage canvas; clicking a painted-but-not-frozen car opens the
  // popup instantly with that real frame in the stage while the engine
  // selects it live behind, swapping to the live frame on verdict.
  // Never a drawn/fake image: garage blank-checks the capture and
  // sends nothing when the buffer is empty.
  const carPosters = Object.create(null);
  function storeCarPoster(id, poster) {
    if (!id || typeof poster !== 'string') return;
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(poster)) return;
    if (poster.length > 900000) return;
    carPosters[id] = poster;
  }
  function showCarPoster(modal, id) {
    const stage = modal && modal.querySelector('.bv-car-records-stage');
    if (!stage || !carPosters[id]) return false;
    let img = stage.querySelector('img.bv-car-records-poster');
    if (!img) {
      img = document.createElement('img');
      img.className = 'bv-car-records-poster';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      stage.appendChild(img);
    }
    if (img.getAttribute('src') !== carPosters[id]) img.src = carPosters[id];
    img.style.display = '';
    return true;
  }
  function hideCarPoster(modal) {
    const img = modal && modal.querySelector('img.bv-car-records-poster');
    if (img) img.style.display = 'none';
  }
  function postToGarage(message) {
    const frame = carEngine && carEngine.frame;
    try {
      if (frame && frame.contentWindow) frame.contentWindow.postMessage(message, window.location.origin);
    } catch (_) {}
  }
  // INSTANT (owner 2026-12-30): the engine is pre-booted hidden in idle
  // (prewarmCarEngine, driven by car-records-3d-preload.js) and the ready
  // car frame is frozen there. Clicking that car reveals the already
  // painted frame in the same task: no black stage, no neon-only scene.
  // A car that is not ready yet opens table-only (is-loading-3d: stage
  // rendered hidden at full size so the engine can paint) and the stage
  // only appears once the garage verdicts frame-ready.
  function carModalIsHidden(modal) {
    return modal.classList.contains('bv-car-records-parked')
      || modal.classList.contains('bv-car-records-prewarm');
  }
  function resolveCarPrewarmWaiters(engine, ok) {
    const waiters = engine.prewarmWaiters || [];
    engine.prewarmWaiters = [];
    waiters.forEach(fn => { try { fn(ok); } catch (_) {} });
  }
  // The prewarmed modal sits early in DOM order; a profile opened later
  // would cover it (all modals share the max z-index) and the old code
  // destroyed the warm engine for stacking. Instead demote the covering
  // modals by 1 while the car modal is open (it was opened last, it is
  // the top layer) and restore them on park/destroy.
  function raiseCarModal(engine) {
    restoreDemotedModals(engine);
    engine.demoted = [];
    ['bvDriverProfileModal', 'bvAchCard3dModal', 'bvAchGuideModal',
      'bvLicenseGuideModal', 'bvCountryRankingModal', 'bvFeaturedPickerModal',
      'bvCompareProfileModal'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el !== engine.modal
        && (engine.modal.compareDocumentPosition(el) & 4)) {
        engine.demoted.push({ el, prev: el.style.zIndex || '' });
        el.style.zIndex = '2147483646';
      }
    });
  }
  function restoreDemotedModals(engine) {
    (engine.demoted || []).forEach(d => {
      try { d.el.style.zIndex = d.prev; } catch (_) {}
    });
    engine.demoted = [];
  }
  function clearCarEngineTimers(engine) {
    if (engine.idleTimer) { clearTimeout(engine.idleTimer); engine.idleTimer = 0; }
    if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
  }
  // Real teardown: stacking fallback, idle release, or a modal that never
  // had an engine. Parking (below) is the normal close path.
  function destroyCarRankingModal(modal) {
    document.removeEventListener('keydown', closeCarRankingOnEscape, true);
    if (carEngine && modal === carEngine.modal) {
      clearCarEngineTimers(carEngine);
      restoreDemotedModals(carEngine);
      resolveCarPrewarmWaiters(carEngine, false);
      stopCarRecords3dProfileWatch();
      window.removeEventListener('message', onCarRecords3dMessage);
      carEngine = null;
    }
    if (!modal) return;
    const frame = modal.querySelector('iframe.bv-car-records-3d-frame');
    if (frame) { try { frame.removeAttribute('src'); } catch (_) {} frame.remove(); }
    modal.remove();
  }
  function parkCarRankingModal(modal) {
    if (!carEngine || modal !== carEngine.modal) { destroyCarRankingModal(modal); return; }
    const engine = carEngine;
    engine.suspended = false;
    // Normal close with a painted car: freeze the frame (shell stays
    // visible inside the hidden modal) so reopening the same car is a
    // same-task reveal. Anything else parks hidden as before.
    const keepFrame = engine.verdictOk && engine.readyId
      && engine.readyId === engine.wantedId;
    if (!keepFrame) engine.readyId = '';
    engine.verdictOk = false;
    stopCarRecords3dProfileWatch();
    restoreDemotedModals(engine);
    if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
    document.removeEventListener('keydown', closeCarRankingOnEscape, true);
    hideCarPoster(modal);
    modal.classList.remove('bv-car-records-prewarm');
    modal.classList.add('bv-car-records-parked');
    postToGarage({ type: keepFrame ? 'wotan-garage-freeze' : 'wotan-garage-park' });
    if (engine.idleTimer) clearTimeout(engine.idleTimer);
    engine.idleTimer = setTimeout(() => {
      engine.idleTimer = 0;
      if (carEngine === engine && carModalIsHidden(modal)) {
        destroyCarRankingModal(modal);
      }
    }, CAR_ENGINE_IDLE_MS);
  }
  function closeCarRankingModal(modal) {
    if (carEngine && modal === carEngine.modal) parkCarRankingModal(modal);
    else destroyCarRankingModal(modal);
  }
  // Selection failed (garage verdict ok:false, or a warm swap that never
  // verdicts): morph to the exact no-3D layout, engine parked hidden for
  // the next car instead of destroyed. No retry in this open.
  function collapseCarRecords3d(modal) {
    if (!carEngine || modal !== carEngine.modal) return;
    const engine = carEngine;
    engine.verdictOk = false;
    engine.readyId = '';
    resolveCarPrewarmWaiters(engine, false);
    // suspended is preserved: collapse must not kill a pending resume.
    engine.collapsedForId = engine.wantedId || '';
    if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
    if (!engine.suspended) stopCarRecords3dProfileWatch();
    engine.frame.style.visibility = 'hidden';
    hideCarPoster(modal);
    const dialog = modal.querySelector('.bv-profile-data-dialog');
    const layout = modal.querySelector('.bv-car-records-layout');
    if (dialog) dialog.classList.remove('has-car-3d');
    if (layout) layout.classList.add('is-no-3d');
    postToGarage({ type: 'wotan-garage-park' });
  }
  function armCarSwapWatchdog() {
    const engine = carEngine;
    if (!engine) return;
    if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
    // Cold boot keeps the garage-side 60s verdict; a warm swap on a
    // booted engine verdicts in well under this or the engine is stuck.
    if (!engine.bootedOnce) return;
    engine.watchdog = setTimeout(() => {
      engine.watchdog = 0;
      if (carEngine === engine && engine.wantedId && !engine.verdictOk && !engine.suspended
        && !engine.modal.classList.contains('bv-car-records-parked')) {
        collapseCarRecords3d(engine.modal);
      }
    }, CAR_ENGINE_SWAP_TIMEOUT_MS);
  }
  // Garage selection verdict {type:'wotan-garage-car',ok,id,reason}.
  // Anything cross-origin, malformed, for another id (rapid swaps), or
  // while parked/no-match is ignored; ok:true reveals the iframe, which
  // stayed visibility:hidden so no previous/default car could flash.
  // Registered once per engine, removed only on real teardown.
  function onCarRecords3dMessage(event) {
    if (!event || event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    const engine = carEngine;
    // Only the live engine iframe may verdict/ESC: origin+id alone would
    // let any same-origin window forge ok:false (collapse) or ok:true
    // (reveal the previous car before the real verdict).
    if (!engine || !engine.frame || event.source !== engine.frame.contentWindow) return;
    if (data.type === 'wotan-garage-esc') {
      // ESC with focus inside the iframe never reaches the parent keydown;
      // the garage shell forwards it and the same stack logic decides.
      if (!engine.modal.classList.contains('bv-car-records-parked')) {
        closeCarRankingOnEscape({ key: 'Escape' });
      }
      return;
    }
    if (data.type !== 'wotan-garage-car') return;
    if (!engine.wantedId || data.id !== engine.wantedId) return;
    if (carModalIsHidden(engine.modal)) {
      // Prewarm verdict while hidden: record the painted car, freeze the
      // frame, reveal nothing. The click later is a same-task reveal.
      if (data.ok === true) {
        engine.readyId = data.id;
        engine.bootedOnce = true;
        engine.collapsedForId = '';
        storeCarPoster(data.id, data.poster);
        postToGarage({ type: 'wotan-garage-freeze' });
        resolveCarPrewarmWaiters(engine, true);
      } else if (data.ok === false) {
        engine.readyId = '';
        resolveCarPrewarmWaiters(engine, false);
      }
      return;
    }
    const layout = engine.modal.querySelector('.bv-car-records-layout');
    if (!layout) return;
    if (layout.classList.contains('is-no-3d')
      && !(data.ok === true && engine.collapsedForId === data.id)) return;
    if (data.ok === true) {
      // A late ok:true (slow device, verdict after the swap watchdog
      // collapsed the stage) un-collapses and reveals the wanted car.
      // Verdict now means frame-ready (garage side), so revealing the
      // stage here never shows black/neon before the car.
      engine.verdictOk = true;
      engine.readyId = data.id;
      engine.bootedOnce = true;
      engine.collapsedForId = '';
      storeCarPoster(data.id, data.poster);
      hideCarPoster(engine.modal);
      if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
      const dialog = engine.modal.querySelector('.bv-profile-data-dialog');
      if (dialog) dialog.classList.add('has-car-3d');
      layout.classList.remove('is-no-3d');
      layout.classList.remove('is-loading-3d');
      if (!engine.suspended) engine.frame.style.visibility = '';
      resolveCarPrewarmWaiters(engine, true);
    } else if (data.ok === false) {
      collapseCarRecords3d(engine.modal);
    }
  }
  // Clicking a driver in the TOP 10 table opens the profile popup OVER
  // this modal (same max z-index, later in DOM) and the car modal stays
  // alive behind it, so closing the profile returns to the table. The
  // engine must not render hidden behind the profile: hide the iframe
  // (garage rAF gate pauses on not-intersecting) and resume the SAME
  // live engine when the profile closes — no reload, same car.
  // The profile can also disappear outside its X/backdrop/ESC paths
  // (bv/profiles popstate removes #bvDriverProfileModal directly), so
  // while suspended, watch body's direct children (both modals are
  // appended to body): profile gone with a suspended engine => resume.
  // The callback is async, so a replacement profile appended in the
  // same task is already present and never resumes spuriously.
  let carRecords3dProfileObserver = null;
  function stopCarRecords3dProfileWatch() {
    if (!carRecords3dProfileObserver) return;
    carRecords3dProfileObserver.disconnect();
    carRecords3dProfileObserver = null;
  }
  function watchCarRecords3dProfile() {
    if (carRecords3dProfileObserver || typeof MutationObserver === 'undefined' || !document.body) return;
    try {
      carRecords3dProfileObserver = new MutationObserver(() => {
        if (!carEngine || !carEngine.suspended) { stopCarRecords3dProfileWatch(); return; }
        if (!document.getElementById('bvDriverProfileModal')) resumeCarRecords3d();
      });
      carRecords3dProfileObserver.observe(document.body, { childList: true });
    } catch (_) { carRecords3dProfileObserver = null; }
  }
  function suspendCarRecords3d() {
    const engine = carEngine;
    if (!engine || engine.suspended) return;
    if (engine.modal.classList.contains('bv-car-records-parked')) return;
    const layout = engine.modal.querySelector('.bv-car-records-layout');
    if (!layout || layout.classList.contains('is-no-3d')) return;
    engine.suspended = true;
    if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
    engine.frame.style.display = 'none';
    postToGarage({ type: 'wotan-garage-park' });
    watchCarRecords3dProfile();
  }
  function resumeCarRecords3d() {
    stopCarRecords3dProfileWatch();
    const engine = carEngine;
    if (!engine || !engine.suspended) return;
    engine.suspended = false;
    if (engine.modal.classList.contains('bv-car-records-parked')) return;
    engine.frame.style.display = '';
    if (!engine.wantedId) return;
    const dialog = engine.modal.querySelector('.bv-profile-data-dialog');
    const layout = engine.modal.querySelector('.bv-car-records-layout');
    engine.collapsedForId = '';
    if (engine.readyId && engine.readyId === engine.wantedId) {
      // Painted frame held frozen under the profile: same-task reveal.
      if (dialog) dialog.classList.add('has-car-3d');
      if (layout) { layout.classList.remove('is-no-3d'); layout.classList.remove('is-loading-3d'); }
      engine.verdictOk = true;
      engine.frame.style.visibility = '';
      postToGarage({ type: 'wotan-garage-resume' });
      return;
    }
    if (dialog) dialog.classList.remove('has-car-3d');
    if (layout) { layout.classList.remove('is-no-3d'); layout.classList.add('is-loading-3d'); }
    engine.verdictOk = false;
    engine.frame.style.visibility = 'hidden';
    postToGarage({ type: 'wotan-garage-select', id: engine.wantedId });
    armCarSwapWatchdog();
  }
  // A parked modal cannot move in the DOM (moving reloads the iframe)
  // and cannot out-z a later modal (all share the max z-index), so a
  // profile/layered/sibling modal after it in DOM order would cover it.
  function carModalCovered(modal) {
    return ['bvDriverProfileModal', 'bvAchCard3dModal', 'bvAchGuideModal',
      'bvLicenseGuideModal', 'bvCountryRankingModal', 'bvFeaturedPickerModal',
      'bvCompareProfileModal'].some(id => {
      const el = document.getElementById(id);
      return !!el && !!(modal.compareDocumentPosition(el) & 4);
    });
  }
  // ESC closes the top layer only. Established stack (closeOnEscape in
  // open()): achievement card / guides first, then the profile popup.
  // The car ranking modal sits under both, so it gets its own handler.
  // Capture phase: this runs before the profile's bubble-phase
  // closeOnEscape no matter which modal opened first, so one ESC can
  // never close the profile AND the car modal in the same dispatch
  // (car opened over the profile). It never stops propagation itself.
  // Defer only when a live bubble handler will close the top layer:
  // layered/profile present defers to closeOnEscape, and the Spotify
  // tutorial defers to its own onKey. Two stacks have no live closer
  // and are peeled here instead, one layer per ESC:
  // - layered card/guide left over the car with NO profile (bv/profiles
  //   popstate removes only the profile; the stale closeOnEscape then
  //   returns without closing anything): remove the top layered modal
  //   (last in DOM order, the visual top) instead of a dead ESC.
  // - sibling data modal with no ESC of its own (country / featured /
  //   compare) on top of profile, layered and car in DOM order:
  //   remove it here, or ESC would bury-close the profile/car under
  //   it. A sibling below a reopened profile defers to the profile
  //   first. Removing it in capture alone would still let the bubble
  //   closeOnEscape close the profile/layered underneath in the same
  //   dispatch, so when a profile is present an empty guard element
  //   with the layered id is left as body's first child for that one
  //   dispatch: closeOnEscape's layered branch removes the guard and
  //   consumes the event exactly as it does for a real layered modal.
  //   The guard is invisible, never painted, and self-removes on a
  //   timer if no live closeOnEscape consumed it.
  // A parked (hidden warm) car modal is not a layer: it never consumes
  // ESC and does not count for sibling ordering. Otherwise ESC parks
  // the car modal (engine kept warm, rendering paused).
  function closeCarRankingOnEscape(event) {
    if (event.key !== 'Escape') return;
    const byId = id => document.getElementById(id);
    if (byId('bvSpotifyTutorialModal')) return;
    const profile = byId('bvDriverProfileModal');
    const layered = ['bvAchCard3dModal', 'bvAchGuideModal', 'bvLicenseGuideModal']
      .map(byId).filter(Boolean);
    const siblings = ['bvCountryRankingModal', 'bvFeaturedPickerModal', 'bvCompareProfileModal']
      .map(byId).filter(Boolean);
    const carEl = byId('bvCarRankingModal');
    const car = carEl && !carModalIsHidden(carEl) ? carEl : null;
    // 4 = Node.DOCUMENT_POSITION_FOLLOWING: b comes after a in the DOM
    // (all these modals share the max z-index, so DOM order is visual
    // stacking order).
    const isAfter = (a, b) => !!(a.compareDocumentPosition(b) & 4);
    const topOf = els => els.reduce((top, el) => (!top || isAfter(top, el) ? el : top), null);
    const sibling = topOf(siblings);
    if (sibling
      && (!profile || isAfter(profile, sibling))
      && layered.every(el => isAfter(el, sibling))
      && (!car || isAfter(car, sibling))) {
      sibling.remove();
      if (profile && document.body) {
        const guard = document.createElement('div');
        guard.id = 'bvAchCard3dModal';
        document.body.insertBefore(guard, document.body.firstChild);
        setTimeout(() => guard.remove(), 0);
      }
      return;
    }
    if (layered.length) {
      if (profile) return;
      topOf(layered).remove();
      return;
    }
    if (profile && car && isAfter(car, profile)) {
      // Car modal was opened over the profile (profile demoted by
      // raiseCarModal): ESC closes the car first, not the profile under.
      if (event.stopPropagation) event.stopPropagation();
      closeCarRankingModal(car);
      return;
    }
    if (profile) return;
    if (car) closeCarRankingModal(car);
  }

  // Pre-boot the one garage engine hidden in idle and paint a car there,
  // frozen, so the click reveal is same-task. Driven by
  // car-records-3d-preload.js (connection caps live there; saveData/2g
  // never calls this). Accepts a DEFAULTS id ('COROLLA') or model name.
  // Returns a Promise<boolean> resolving when that car is frame-ready.
  // Never hijacks a visible car modal.
  function prewarmCarEngine(nameOrId) {
    const raw = String(nameOrId || '').trim();
    if (!raw) return Promise.resolve(false);
    let src3d = '';
    let wantedId = '';
    if (/^[A-Z0-9]+$/.test(raw) && raw !== 'CORSA') {
      const prefix = (window.WotanApp && window.WotanApp.getRootPrefix
        && window.WotanApp.getRootPrefix()) || '../';
      src3d = prefix + 'garage/?embed=1&clean=1&v=20261230lights5&car=' + encodeURIComponent(raw);
      wantedId = raw;
    } else {
      src3d = carRecords3dSrc(raw);
      wantedId = src3d ? carRecords3dId(src3d) : '';
    }
    if (!src3d || !wantedId) return Promise.resolve(false);
    const existing = document.getElementById('bvCarRankingModal');
    if (existing && carEngine && existing === carEngine.modal
      && document.body.contains(existing)) {
      const engine = carEngine;
      if (!carModalIsHidden(existing)) return Promise.resolve(false);
      if (engine.readyId === wantedId) return Promise.resolve(true);
      if (engine.idleTimer) { clearTimeout(engine.idleTimer); engine.idleTimer = 0; }
      // Prewarm modal is visibility:hidden at final layout size (not
      // display:none): rAF/WebGL paint normally, frame retained frozen.
      existing.classList.remove('bv-car-records-parked');
      existing.classList.add('bv-car-records-prewarm');
      const dialog = existing.querySelector('.bv-profile-data-dialog');
      const layout = existing.querySelector('.bv-car-records-layout');
      if (dialog) dialog.classList.add('has-car-3d');
      if (layout) { layout.classList.remove('is-no-3d'); layout.classList.remove('is-loading-3d'); }
      engine.frame.style.display = '';
      engine.frame.style.visibility = '';
      hideCarPoster(existing);
      engine.wantedId = wantedId;
      engine.readyId = '';
      engine.verdictOk = false;
      engine.collapsedForId = '';
      const ready = new Promise(resolve => {
        engine.prewarmWaiters = engine.prewarmWaiters || [];
        engine.prewarmWaiters.push(resolve);
        setTimeout(() => resolve(engine.readyId === wantedId), 60000);
      });
      postToGarage({ type: 'wotan-garage-select', id: wantedId });
      return ready;
    }
    if (existing) return Promise.resolve(false);
    const modal = document.createElement('div');
    modal.id = 'bvCarRankingModal';
    modal.className = 'bv-profile-data-modal bv-car-records-prewarm';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `<section class="bv-profile-data-dialog has-car-3d" role="dialog" aria-modal="true" aria-label="Car rankings"><header><div><span>CAR RECORDS // TOP 10</span><strong></strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-car-records-layout"><div class="bv-car-records-stage"><iframe class="bv-car-records-3d-frame" title="Car 3D" src="${esc(src3d)}"></iframe></div><div class="bv-car-records-main"></div></div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) closeCarRankingModal(modal); });
    carEngine = {
      modal,
      frame: modal.querySelector('iframe.bv-car-records-3d-frame'),
      wantedId,
      readyId: '',
      verdictOk: false,
      collapsedForId: '',
      bootedOnce: false,
      suspended: false,
      demoted: [],
      prewarmWaiters: [],
      fillToken: null,
      idleTimer: 0,
      watchdog: 0,
    };
    window.addEventListener('message', onCarRecords3dMessage);
    const engine = carEngine;
    return new Promise(resolve => {
      engine.prewarmWaiters.push(resolve);
      setTimeout(() => resolve(engine.readyId === wantedId), 60000);
    });
  }
  if (typeof window !== 'undefined') {
    window.WotanCarRecords3DPrewarm = {
      prewarm: prewarmCarEngine,
      readyId: () => (carEngine && carEngine.readyId) || '',
      state: () => ({
        booted: Boolean(carEngine && carEngine.bootedOnce),
        wantedId: (carEngine && carEngine.wantedId) || '',
        readyId: (carEngine && carEngine.readyId) || '',
        hidden: Boolean(carEngine && carModalIsHidden(carEngine.modal)),
        posters: Object.keys(carPosters),
      }),
    };
  }
  function openCarRanking(car) {
    const model = String(car || '').trim();
    if (!model || !provider) return;
    let src3d = carRecords3dSrc(model);
    const wantedId = src3d ? carRecords3dId(src3d) : '';
    if (src3d && !wantedId) src3d = '';
    const headerHtml = `<header><div><span>CAR RECORDS // TOP 10</span><strong>${esc(model)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header>`;
    const rankingHtml = `<nav class="bv-profile-ranking-tabs"><button type="button" data-car-ranking="wins" class="active">10 MOST WINS</button><button type="button" data-car-ranking="times">10 BEST TIMES</button></nav><div class="bv-profile-data-body" aria-live="polite">Loading car records…</div>`;
    const existing = document.getElementById('bvCarRankingModal');
    let modal;
    let token;
    if (existing && carEngine && existing === carEngine.modal
      && document.body.contains(existing)) {
      // Warm reuse: same modal, same iframe, swap the car in the engine.
      modal = existing;
      const engine = carEngine;
      token = ++engine.fillToken;
      if (engine.idleTimer) { clearTimeout(engine.idleTimer); engine.idleTimer = 0; }
      stopCarRecords3dProfileWatch();
      engine.suspended = false;
      modal.classList.remove('bv-car-records-parked');
      modal.classList.remove('bv-car-records-prewarm');
      modal.removeAttribute('aria-hidden');
      raiseCarModal(engine);
      document.addEventListener('keydown', closeCarRankingOnEscape, true);
      const dialog = modal.querySelector('.bv-profile-data-dialog');
      const layout = modal.querySelector('.bv-car-records-layout');
      const main = modal.querySelector('.bv-car-records-main');
      const title = modal.querySelector('header strong');
      if (title) title.textContent = model;
      if (dialog) dialog.setAttribute('aria-label', `${model} rankings`);
      engine.frame.title = `${model} 3D`;
      engine.frame.style.display = '';
      if (main) main.innerHTML = rankingHtml;
      if (src3d && engine.readyId === wantedId) {
        // INSTANT: painted frame frozen in the prewarmed engine.
        // Reveal in this same task; no select, no black, no neon.
        if (dialog) dialog.classList.add('has-car-3d');
        if (layout) { layout.classList.remove('is-no-3d'); layout.classList.remove('is-loading-3d'); }
        engine.wantedId = wantedId;
        engine.verdictOk = true;
        engine.collapsedForId = '';
        engine.frame.style.visibility = '';
        hideCarPoster(modal);
        postToGarage({ type: 'wotan-garage-resume' });
      } else if (src3d) {
        // Not frozen-ready. With a real captured poster of this car the
        // stage opens instantly on that frame (engine selects live
        // behind it, poster swaps out on verdict). Without one:
        // table-only until frame-ready verdict, stage rendered hidden
        // (is-loading-3d) so the engine paints at full size; the user
        // never sees black/neon before the car.
        const hasPoster = showCarPoster(modal, wantedId);
        if (dialog) dialog.classList.toggle('has-car-3d', hasPoster);
        if (layout) {
          layout.classList.remove('is-no-3d');
          layout.classList.toggle('is-loading-3d', !hasPoster);
        }
        engine.wantedId = wantedId;
        engine.readyId = '';
        engine.verdictOk = false;
        engine.collapsedForId = '';
        engine.frame.style.visibility = 'hidden';
        postToGarage({ type: 'wotan-garage-select', id: wantedId });
        armCarSwapWatchdog();
      } else {
        // No-match/Corsa: exact no-3D layout, engine hidden + paused,
        // previous car never revealed.
        if (dialog) dialog.classList.remove('has-car-3d');
        if (layout) { layout.classList.add('is-no-3d'); layout.classList.remove('is-loading-3d'); }
        hideCarPoster(modal);
        engine.wantedId = '';
        engine.readyId = '';
        engine.verdictOk = false;
        engine.collapsedForId = '';
        if (engine.watchdog) { clearTimeout(engine.watchdog); engine.watchdog = 0; }
        engine.frame.style.visibility = 'hidden';
        postToGarage({ type: 'wotan-garage-park' });
      }
    } else {
      if (existing) destroyCarRankingModal(existing);
      modal = document.createElement('div');
      modal.id = 'bvCarRankingModal';
      modal.className = 'bv-profile-data-modal';
      modal.innerHTML = src3d
        ? `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(model)} rankings">${headerHtml}<div class="bv-car-records-layout is-loading-3d"><div class="bv-car-records-stage"><iframe class="bv-car-records-3d-frame" title="${esc(model)} 3D" style="visibility:hidden" src="${esc(src3d)}"></iframe></div><div class="bv-car-records-main">${rankingHtml}</div></div></section>`
        : `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(model)} rankings">${headerHtml}${rankingHtml}</section>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) closeCarRankingModal(modal); });
      document.addEventListener('keydown', closeCarRankingOnEscape, true);
      token = 1;
      if (src3d) {
        carEngine = {
          modal,
          frame: modal.querySelector('iframe.bv-car-records-3d-frame'),
          wantedId,
          readyId: '',
          verdictOk: false,
          collapsedForId: '',
          bootedOnce: false,
          suspended: false,
          demoted: [],
          prewarmWaiters: [],
          fillToken: token,
          idleTimer: 0,
          watchdog: 0,
        };
        window.addEventListener('message', onCarRecords3dMessage);
      }
    }
    const alive = () => document.body.contains(modal)
      && (!carEngine || carEngine.modal !== modal || carEngine.fillToken === token);
    const liveCars = provider.getCarRanking ? provider.getCarRanking() : [];
    const liveCar = Array.isArray(liveCars) ? liveCars.find(item => String(item.car || '').toLowerCase() === model.toLowerCase()) : null;
    const carPromise = liveCar
      ? Promise.resolve(liveCar)
      : loadCountryCarRankings().then(data => (data.cars || []).find(item => String(item.car || '').toLowerCase() === model.toLowerCase()));
    loadExcommunicado(false).then(() => {
      if (!alive()) return;
      carPromise.then(car => {
        if (!alive()) return;
        const isNotBannedRow = row => row && !matchExcommunicado(row.nickname || row.winner || '');
        const timeRows = mergeResetTimeRows(
          (car && Array.isArray(car.topTimes) ? car.topTimes : []).filter(isNotBannedRow),
          resetCarMarkedRows(model));
        const winsRows = filterResetWinsRows(
          (car && Array.isArray(car.topWins) ? car.topWins : []).filter(isNotBannedRow));
        const body = modal.querySelector('.bv-profile-data-body');
        const noteBest = (timeRows[0] && timeRows[0].time)
          || ((car && car.bestTime && !matchExcommunicado(car.bestDriver || car.recordHolder || '')) ? car.bestTime : '—');
        const carFlagHtml = row => {
          let prof = {};
          try { prof = (provider && provider.getProfile && provider.getProfile(row.nickname || row.winner || '')) || {}; } catch (_) {}
          const country = row.country || row.nationality || prof.nationality || '';
          let code = String(row.countryCode || prof.countryCode || '').trim().toLowerCase();
          if (!/^[a-z]{2}$/.test(code) && window.WotanApp && window.WotanApp.resolveCountryCode) {
            code = String(window.WotanApp.resolveCountryCode(country) || '').trim().toLowerCase();
          }
          if (!/^[a-z]{2}$/.test(code)) return '';
          const label = country || code.toUpperCase();
          return `<span class="bv-car-ranking-flag" title="${esc(label)}"><img src="https://flagcdn.com/w40/${esc(code)}.png" alt="${esc(label)} flag" loading="lazy" onerror="this.parentElement.remove()"></span>`;
        };
        const renderCarRows = mode => {
          const rows = mode === 'wins' ? winsRows : timeRows;
          body.innerHTML = rows.length ? `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>#</th><th>DRIVER</th><th>${mode === 'wins' ? 'WINS' : 'BEST TIME'}</th><th>${mode === 'wins' ? 'BEST TIME' : 'COUNTRY'}</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td><td>${carFlagHtml(row)}<button type="button" class="bv-profile-ranking-player" data-player-profile="${esc(row.nickname || row.winner || '')}">${esc(row.nickname || row.winner || '')}</button>${row.excommunicadoReset ? ' <span class="bv-excom-race-tag">BANNED · ANNULLED</span>' : ''}</td><td>${mode === 'wins' ? Number(row.wins || 0).toLocaleString() : esc(row.time)}</td><td>${mode === 'wins' ? esc(row.bestTime || row.time || '—') : esc(row.country || '—')}</td></tr>`).join('')}</tbody></table></div><p class="bv-profile-data-note">Car rank #${car.rank || '—'} · ${Number(car.totalWins || 0).toLocaleString()} wins · overall best ${esc(noteBest)}.</p>` : `<p class="bv-profile-data-empty">No ${mode === 'wins' ? 'wins' : 'recorded times'} for this car yet.</p>`;
        };
        renderCarRows('wins');
        modal.querySelectorAll('[data-car-ranking]').forEach(button => button.addEventListener('click', () => { modal.querySelectorAll('[data-car-ranking]').forEach(tab => tab.classList.toggle('active', tab === button)); renderCarRows(button.dataset.carRanking); }));
      }).catch(() => { if (alive()) modal.querySelector('.bv-profile-data-body').innerHTML = '<p class="bv-profile-data-empty">Country and car records are temporarily unavailable.</p>'; });
    });
  }
  function openCountryRanking(country) {
    const wanted = String(country || '').trim().toLocaleLowerCase();
    if (!wanted || !provider) return;
    document.getElementById('bvCountryRankingModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvCountryRankingModal'; modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(country)} ranking"><header><div><span>NATIONALITY RANKING</span><strong>${esc(country)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><nav class="bv-profile-ranking-tabs"><button type="button" data-country-sort="wins" class="active">MOST WINS</button><button type="button" data-country-sort="time">BEST TIMES</button></nav><div class="bv-profile-data-body"></div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    Promise.all([loadExcommunicado(false).catch(() => null), loadCountryCarRankings()]).then(([, data]) => {
      if (!document.body.contains(modal)) return;
      const summary = (data.countries || []).find(item => String(item.country || '').trim().toLocaleLowerCase() === wanted);
      const isNotBannedRow = row => row && !matchExcommunicado(row.nickname || '');
      const winners = filterResetWinsRows(
        (summary && Array.isArray(summary.topWins) ? summary.topWins : []).filter(isNotBannedRow));
      const times = mergeResetTimeRows(
        (summary && Array.isArray(summary.topTimes) ? summary.topTimes : []).filter(isNotBannedRow),
        resetCountryMarkedRows(country));
      const fastestCar = (times[0] && times[0].excommunicadoReset)
        ? (times[0].car || '—')
        : ((summary && !matchExcommunicado(summary.bestDriver || ''))
          ? (summary.fastestCar || summary.bestCar || '—')
          : ((times[0] && times[0].car) || (summary && summary.bestCar) || '—'));
      const bestCountryTime = (times[0] && times[0].excommunicadoReset)
        ? (times[0].time || '—')
        : ((summary && !matchExcommunicado(summary.bestDriver || ''))
          ? (summary.bestTime || '—')
          : ((times[0] && times[0].time) || '—'));
      const render = mode => {
        const rows = mode === 'wins' ? winners : times;
        const header = mode === 'wins' ? 'WINS' : 'BEST TIME';
        const secondary = mode === 'wins' ? 'BEST TIME' : 'BEST CAR';
        const body = modal.querySelector('.bv-profile-data-body');
        body.innerHTML = rows.length ? `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>#</th><th>DRIVER</th><th>${header}</th><th>${secondary}</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td><td><button type="button" class="bv-profile-ranking-player" data-player-profile="${esc(row.nickname || '')}">${esc(row.nickname || '')}</button>${row.excommunicadoReset ? ' <span class="bv-excom-race-tag">BANNED · ANNULLED</span>' : ''}</td><td>${mode === 'wins' ? Number(row.wins||0).toLocaleString() : esc(row.time || '—')}</td><td>${mode === 'wins' ? esc(row.bestTime || '—') : esc(row.car || '—')}</td></tr>`).join('')}</tbody></table></div><p class="bv-profile-data-note">Country rank #${summary.rank || '—'} · ${Number(summary.totalWins || 0).toLocaleString()} wins · fastest car ${esc(fastestCar)} (${esc(bestCountryTime)}).</p>` : '<p class="bv-profile-data-empty">No ranked drivers found for this nationality.</p>';
      };
      render('wins');
      modal.querySelectorAll('[data-country-sort]').forEach(button => button.addEventListener('click', () => { modal.querySelectorAll('[data-country-sort]').forEach(tab => tab.classList.toggle('active', tab === button)); render(button.dataset.countrySort); }));
    }).catch(() => { if (document.body.contains(modal)) modal.querySelector('.bv-profile-data-body').innerHTML = '<p class="bv-profile-data-empty">Country and car rankings are temporarily unavailable.</p>'; });
  }
  async function openCompareWithMe() {
    const state = authState();
    if (!state || !state.sessionToken || !state.user || state.user.needsNickname) {
      window.WotanApp?.openAuthModal(null, 'Sign in to compare driver profiles.');
      return;
    }
    const myName = String(state.user.nickname || '').trim();
    if (!myName) { window.WotanApp?.openAuthModal(null, 'Set your in-game nickname to compare cars.'); return; }
    if (myName.toLowerCase() === currentName.toLowerCase()) return;
    document.getElementById('bvCompareProfileModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvCompareProfileModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="Compare ${esc(currentName)} with ${esc(myName)}"><header><div><span>DRIVER COMPARISON</span><strong>${esc(currentName)} vs ${esc(myName)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body" aria-live="polite">Loading both driver profiles…</div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    const [targetRecords, myRecords] = await Promise.all([loadFastRecords(currentName), loadFastRecords(myName)]);
    if (!document.body.contains(modal)) return;
    const targetProfile = provider?.getProfile?.(currentName) || {};
    const myProfile = provider?.getProfile?.(myName) || {};
    const targetRank = (provider?.getData?.().ranking || []).find(row=>String(row.winner||'').toLowerCase()===currentName.toLowerCase());
    const myRank = (provider?.getData?.().ranking || []).find(row=>String(row.winner||'').toLowerCase()===myName.toLowerCase());
    const timeDelta = timeMs(targetRecords?.bestTime) && timeMs(myRecords?.bestTime) ? `${((timeMs(targetRecords.bestTime)-timeMs(myRecords.bestTime))/1000>0?'+':'')}${((timeMs(targetRecords.bestTime)-timeMs(myRecords.bestTime))/1000).toFixed(2)}s` : '—';
    const numericDelta = (a,b) => Number(a||0)-Number(b||0);
    const rows = [
      ['Country',targetProfile.nationality||'—',myProfile.nationality||'—','—'],
      ['Main car',targetProfile.car||'—',myProfile.car||'—',String(targetProfile.car||'').toLowerCase()===String(myProfile.car||'').toLowerCase()?'SAME':'DIFFERENT'],
      ['Ranking',targetRank?.rank?'#'+targetRank.rank:'—',myRank?.rank?'#'+myRank.rank:'—','—'],
      ['Total races',targetRecords?.totalRaces??'—',myRecords?.totalRaces??'—',targetRecords&&myRecords?numericDelta(targetRecords.totalRaces,myRecords.totalRaces):'—'],
      ['Wins',targetRecords?.wins??targetRank?.wins??'—',myRecords?.wins??myRank?.wins??'—',targetRecords&&myRecords?numericDelta(targetRecords.wins,myRecords.wins):'—'],
      ['Personal best',targetRecords?.bestTime||targetRank?.bestTime||'—',myRecords?.bestTime||myRank?.bestTime||'—',timeDelta],
      ['Silver skulls',targetRecords?.silverSkulls??'—',myRecords?.silverSkulls??'—',targetRecords&&myRecords?numericDelta(targetRecords.silverSkulls,myRecords.silverSkulls):'—'],
      ['Gold skulls',targetRecords?.goldSkulls??'—',myRecords?.goldSkulls??'—',targetRecords&&myRecords?numericDelta(targetRecords.goldSkulls,myRecords.goldSkulls):'—'],
      ['Avg. race time / active day',targetRecords?.avgRaceTimePerActiveDay||'—',myRecords?.avgRaceTimePerActiveDay||'—','—']
    ];
    modal.querySelector('.bv-profile-data-body').innerHTML = `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>STAT</th><th>${esc(currentName)}</th><th>${esc(myName)} (YOU)</th><th>DIFFERENCE</th></tr></thead><tbody>${rows.map(row=>`<tr><th>${esc(row[0])}</th><td>${esc(row[1])}</td><td>${esc(row[2])}</td><td>${esc(row[3])}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function renderComments() {
    const comments = social && Array.isArray(social.comments) ? social.comments : [];
    return `<div class="bv-profile-social-count">${Number(social && social.commentsCount || comments.length)} MURAL MESSAGES</div>
      <form class="bv-profile-comment-form"><textarea maxlength="500" placeholder="Write on this driver's mural…" aria-label="Mural message"></textarea><button type="submit">POST TO MURAL</button><span class="bv-profile-comment-status" role="status" aria-live="polite"></span></form>
      <div class="bv-profile-comment-list">${comments.length ? comments.map(c=>{const avatar=c.profilePhotoKey?`<img data-mural-photo-key="${esc(c.profilePhotoKey)}" class="bv-mural-avatar" alt="">`:c.avatarUrl?`<img src="${esc(c.avatarUrl)}" class="bv-mural-avatar" alt="">`:`<span class="bv-mural-avatar">${esc((c.nickname||'D').slice(0,1).toUpperCase())}</span>`;return `<article class="bv-mural-comment"><header><div class="bv-mural-author">${avatar}<div><strong>${esc(c.nickname || 'Driver')}</strong><span class="bv-profile-status-dot" aria-hidden="true"></span>${c.nationality?`<span class="bv-mural-country">${esc(c.nationality)}</span>`:''}</div></div><time datetime="${esc(c.createdAt || '')}">${esc(c.createdAt ? new Date(c.createdAt).toLocaleString() : '')}</time></header><p>${esc(c.text || '')}</p><button type="button" class="bv-mural-like ${c.userLiked?'is-liked':''}" data-comment-like="${esc(c.id)}" aria-pressed="${c.userLiked?'true':'false'}">♥ <span>${Number(c.likesCount || 0)}</span></button></article>`;}).join('') : '<div class="bv-profile-no-races">No comments yet.</div>'}</div>`;
  }
  function renderCommentsLoading() {
    return `<div class="bv-profile-comment-loading" role="status" aria-live="polite"><i></i><span>Loading mural messages…</span><i></i></div>`;
  }
  function renderReactionInline(name) {
    return `<div class="bv-profile-reaction-buttons" aria-label="Likes, dislikes, and earned skulls"><div class="bv-profile-vote-row"><button type="button" data-profile-reaction="like" aria-label="Like profile" class="is-like ${social && social.userReaction==='like'?'active':''}"><svg class="bv-vote-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg><b>${Number(social && social.likes || 0)}</b></button><button type="button" data-profile-reaction="dislike" aria-label="Dislike profile" class="is-dislike ${social && social.userReaction==='dislike'?'active':''}"><svg class="bv-vote-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg><b>${Number(social && social.dislikes || 0)}</b></button></div><div class="bv-profile-skull-row"><span class="bv-profile-skull-count is-silver" title="Silver skulls earned for racing with an ex-communicado player"><span class="bv-profile-skull-emoji" aria-hidden="true">💀</span><b>${Number(profileRecords && profileRecords.silverSkulls || 0)}</b></span><span class="bv-profile-skull-count is-gold" title="Gold skulls earned for future wins against an ex-communicado player"><span class="bv-profile-skull-emoji" aria-hidden="true">💀</span><b>${Number(profileRecords && profileRecords.goldSkulls || 0)}</b></span></div></div>`;
  }
  function skullIcon(type, label) {
    return `<svg class="bv-skull-icon is-${type}" viewBox="0 0 24 24" role="img" aria-label="${esc(label)}"><path d="M12 2.5a8 8 0 0 0-5 14.25V20a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20v-3.25A8 8 0 0 0 12 2.5Zm-2.6 7.2a1.55 1.55 0 1 1 0 3.1 1.55 1.55 0 0 1 0-3.1Zm5.2 0a1.55 1.55 0 1 1 0 3.1 1.55 1.55 0 0 1 0-3.1ZM10 15.2h4v2h-4zM9.5 19h5v1h-5z"/></svg>`;
  }
  function getPlayerDoomArchive(name) {
    const key = String(name || '').trim().toLowerCase();
    const dmPlayers = (doomData && doomData.players) || {};
    const dmInfernals = (doomData && doomData.infernals) || {};
    const dmHarvests = (doomData && Array.isArray(doomData.harvests)) ? doomData.harvests : [];
    const activeInfo = (key && dmPlayers[key] && typeof dmPlayers[key] === 'object') ? dmPlayers[key] : null;
    const infInfo = (key && dmInfernals[key] && typeof dmInfernals[key] === 'object') ? dmInfernals[key] : null;
    const souls = [];
    const seenSoulKeys = new Set();
    const addSoul = raw => {
      if (!raw || typeof raw !== 'object') return;
      const targetName = String(raw.targetDisplay || raw.target || raw.display || raw.nick || '').trim();
      if (!targetName) return;
      const cyc = raw.cycle != null ? Number(raw.cycle) : 1;
      const uid = targetName.toLowerCase() + '|' + cyc;
      if (seenSoulKeys.has(uid)) return;
      seenSoulKeys.add(uid);
      souls.push({
        target: targetName,
        cycle: cyc,
        winsFrozen: Number(raw.winsFrozen != null ? raw.winsFrozen : (raw.wins != null ? raw.wins : 0)),
        car: String(raw.car || raw.targetCar || raw.harvestedCar || '').trim(),
        collectedAt: String(raw.collectedAt || raw.at || '').trim(),
      });
    };
    dmHarvests.forEach(h => {
      if (h && String(h.collector || h.collectorDisplay || '').trim().toLowerCase() === key) addSoul(h);
    });
    collectorHarvestsFor(name).forEach(h => addSoul({ target: h.target, cycle: h.cycle, winsFrozen: h.targetWins, collectedAt: h.collectedAt }));
    if (activeInfo && Array.isArray(activeInfo.souls)) activeInfo.souls.forEach(addSoul);
    if (activeInfo && activeInfo.target) addSoul(activeInfo);
    if (infInfo && Array.isArray(infInfo.souls)) infInfo.souls.forEach(addSoul);

    const relicCars = [];
    const seenCarKeys = new Set();
    const addRelic = (model, fromNick, cycle, frozenAt, garageSlug) => {
      const m = String(model || '').trim();
      const f = String(fromNick || '').trim();
      if (!m) return;
      const ck = m.toLowerCase() + '|' + f.toLowerCase() + '|' + (cycle || 1);
      if (seenCarKeys.has(ck)) return;
      seenCarKeys.add(ck);
      relicCars.push({ model: m, fromNick: f || 'Unknown Soul', cycle: Number(cycle || 1), frozenAt: String(frozenAt || '').trim(), garageSlug: String(garageSlug || '').trim() });
    };
    if (activeInfo && Array.isArray(activeInfo.relicCars)) activeInfo.relicCars.forEach(c => addRelic(c && (c.model || c.car), c && (c.fromNick || c.from), c && c.cycle, c && (c.frozenAt || c.at), c && c.garageSlug));
    if (infInfo && Array.isArray(infInfo.relicCars)) infInfo.relicCars.forEach(c => addRelic(c && (c.model || c.car), c && (c.fromNick || c.from), c && c.cycle, c && (c.frozenAt || c.at), c && c.garageSlug));
    souls.forEach(s => { if (s.car) addRelic(s.car, s.target, s.cycle, s.collectedAt, s.garageSlug); });
    const vaultCollection = (playerCarsData && Array.isArray(playerCarsData.doomCollection)) ? playerCarsData.doomCollection : [];
    const wotanAliases = new Set(['wotan', 'wotan_race', 'wotan__race', 'wotan_lineup', 'wotan_33', 'wotan_youtube']);
    vaultCollection.forEach(dc => {
      if (!dc || dc.hidden) return;
      const collKey = String(dc.collector || 'wotan').trim().toLowerCase();
      if (collKey !== key && !(wotanAliases.has(collKey) && wotanAliases.has(key))) return;
      const nick = String(dc.nickname || '').trim();
      const model = String(dc.carLabel || dc.carId || '').trim();
      if (!nick || !model) return;
      addRelic(model, nick, 1, dc.collectedAt || '2026-12-25', dc.garageSlug || '');
      if (!seenSoulKeys.has(nick.toLowerCase() + '|1')) {
        seenSoulKeys.add(nick.toLowerCase() + '|1');
        souls.push({ target: nick, cycle: 1, winsFrozen: Number(dc.trophies || 111), car: model, collectedAt: String(dc.collectedAt || '2026-12-25'), garageSlug: String(dc.garageSlug || '') });
      }
    });

    let capturedBy = null;
    const damnedH = damnedHarvestFor(name);
    if (damnedH) capturedBy = { collector: damnedH.collector, collectorDisplay: damnedH.collector, cycle: damnedH.cycle, winsFrozen: damnedH.targetWins, car: '' };
    for (const h of dmHarvests) {
      if (h && String(h.target || h.targetDisplay || '').trim().toLowerCase() === key) { capturedBy = h; break; }
    }
    if (!capturedBy) {
      for (const [ck, info] of Object.entries(dmPlayers)) {
        if (info && String(info.target || '').trim().toLowerCase() === key) {
          capturedBy = { collectorDisplay: info.display || ck, cycle: info.cycle || 1, winsFrozen: info.winsFrozen || 0, car: info.harvestedCar || '' };
          break;
        }
      }
    }
    return { activeInfo, infInfo, souls, relicCars, capturedBy };
  }
  function buildDoomArchivesHtml(name, arc) {
    const carIconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 14l2-5c.4-1 1.4-1.7 2.5-1.7h9c1.1 0 2.1.7 2.5 1.7l2 5v4h-2v-1.5H5V18H3v-4Z"/><circle cx="7" cy="14.5" r="1.4" fill="currentColor"/><circle cx="17" cy="14.5" r="1.4" fill="currentColor"/></svg>`;
    const totalAbsorbed = arc.souls.reduce((acc, s) => acc + Math.max(0, Number(s.winsFrozen || 0)), 0);
    const soulsHtml = arc.souls.length
      ? `<div class="bv-doom-list">${arc.souls.map(s => `<article class="bv-doom-soul-card"><div class="bv-doom-soul-main"><div class="bv-doom-soul-top"><button type="button" class="bv-doom-soul-name" data-player-profile="${esc(s.target)}">${esc(s.target)}</button><span class="bv-doom-soul-tag">CYCLE #${esc(s.cycle)}</span></div><span class="bv-doom-soul-meta">${s.car ? `Seized car: ${esc(s.car)}` : 'Harvested onto Infernal Wall of DOOM'}${s.collectedAt ? ` · ${esc(s.collectedAt.slice(0, 10))}` : ''}</span></div><div class="bv-doom-soul-wins">${Number(s.winsFrozen || 0).toLocaleString()}<small>WINS ABSORBED</small></div></article>`).join('')}</div>`
      : `<div class="bv-doom-empty-crypt"><strong>INFERNAL WALL EMPTY</strong><small>No souls harvested by ${esc(name)} yet. Every soul claimed under the 777 DOOM curse is permanently etched onto the Infernal Wall.</small></div>`;
    const garageHtml = arc.relicCars.length
      ? `<div class="bv-doom-list">${arc.relicCars.map(c => `<article class="bv-doom-relic-car"><div class="bv-doom-car-cage">${carIconSvg}<span class="bv-doom-car-frost" aria-hidden="true"></span></div><div class="bv-doom-relic-info"><strong>${esc(c.model)} · ${esc(c.fromNick)}</strong><span>${c.frozenAt ? `Collected ${esc(c.frozenAt)}` : `Cycle #${esc(c.cycle)}`}</span></div>${c.garageSlug ? `<a class="bv-tab-action-link" href="/garage/?v=20261230lights5&car=${encodeURIComponent(c.garageSlug)}">3D →</a>` : '<span class="bv-doom-relic-badge">FROZEN RELIC</span>'}</article>`).join('')}</div>`
      : `<div class="bv-doom-empty-crypt"><strong>DEATH RELICS GARAGE SEALED</strong><small>No frozen cars possessed yet. When ${esc(name)} harvests a cursed soul, that victim's active car is frozen forever inside this vault.</small></div>`;
    const omenHtml = arc.capturedBy
      ? `<div class="bv-doom-victim-omen"><strong>CAPTURED SOUL OMEN:</strong> Harvested by <strong>${esc(arc.capturedBy.collectorDisplay || arc.capturedBy.collector || 'DOOM')}</strong> in Cycle #${esc(arc.capturedBy.cycle || 1)}${arc.capturedBy.car ? ` — active car <strong>${esc(arc.capturedBy.car)}</strong> frozen in Death Relics` : ''}.</div>`
      : '';
    return { totalAbsorbed, soulsHtml, garageHtml, omenHtml };
  }
  function renderDoomTabHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const lic = getDriverLicense(name, profile);
    const arc = getPlayerDoomArchive(name);
    const isDoom = Boolean(lic.doom || arc.activeInfo);
    const isInf = Boolean(lic.infernal);
    const isVal = Boolean(lic.valhalla);
    const { totalAbsorbed, soulsHtml, garageHtml, omenHtml } = buildDoomArchivesHtml(name, arc);
    const root = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const tierBadge = isVal
      ? `<span class="bv-doom-tier-pill" style="border-color:#ffd700;background:rgba(46,32,4,.94);color:#fff0a8;">TIER 8 // VALHALLA IMMORTAL</span>`
      : (isDoom && isInf
      ? `<span class="bv-doom-tier-pill">DOOM + ETERNAL INFERNAL</span>`
      : (isDoom ? `<span class="bv-doom-tier-pill">TIER 6 // ACTIVE DOOM</span>`
      : (isInf ? `<span class="bv-doom-tier-pill is-infernal-pill">TIER 7 // INFERNAL</span>`
      : ((lic.tier !== 'excommunicado' && collectedStatusFor(name))
        ? `<a class="bv-doom-tier-pill is-collected-pill" data-collected-collector="${esc(collectedStatusFor(name).collector)}" href="${esc(collectedStatusFor(name).href)}" title="Collected by ${esc(collectedStatusFor(name).collector)}. Open ${esc(collectedStatusFor(name).collector)} garage">COLLECTED</a>`
        : `<span class="bv-doom-tier-pill is-unclaimed">UNCURSED VESSEL</span>`))));
    const badgeCard = buildLicenseCardHtml('doom', { name: isDoom || isInf ? name : '777 CURSE', code: isDoom ? '-7 / WIN' : 'VAULT' });

    return `<section class="bv-doom-vault" aria-label="DOOM Souls & Death Relics Garage">
      <span class="bv-doom-vault-fog" aria-hidden="true"></span>
      <span class="bv-doom-vault-ash" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <span class="bv-doom-vault-claws" aria-hidden="true">
        <img class="dc-corner-tl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
        <img class="dc-corner-tr" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
        <img class="dc-corner-bl" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
        <img class="dc-corner-br" src="/assets/licenses/doom_hands_frame.webp?v=20261223doom3" alt="">
      </span>
      <div class="bv-doom-vault-hero has-skull-crest">
        <div class="bv-doom-vault-stage">${badgeCard}</div>
        <div class="bv-doom-vault-copy">
          <div class="bv-doom-vault-kicker"><small>TIER 6 // DOOM CRYPT — ${esc(name)}</small>${tierBadge}</div>
          <h3>THE 777 HARVEST VAULT</h3>
          <p>First to <strong>777 wins</strong> per 10k-race cycle awakens DOOM (-7 decay per unsacrificed win). Collect <strong>1 player in the Top 100 Wotan Rank</strong> (INFERNALS cannot be collected) to freeze their car; DOOM stays DOOM until the cycle reaches <strong>10,000 races</strong>, then INFERNAL switches on by itself.</p>
          <div class="bv-doom-vault-stats">
            <div class="bv-doom-stat-box"><span>SOULS COLLECTED</span><strong>${arc.souls.length}</strong></div>
            <div class="bv-doom-stat-box"><span>DEATH RELIC CARS</span><strong>${arc.relicCars.length}</strong></div>
            <div class="bv-doom-stat-box"><span>ABSORBED TROPHIES</span><strong>${totalAbsorbed.toLocaleString()}</strong></div>
          </div>
          <div class="bv-vault-seq-actions">
            <button type="button" class="bv-tab-action-link is-infernal-mini" data-profile-tab="infernal">NEXT // TIER 7 INFERNAL TAB →</button>
            <a class="bv-tab-action-link is-doom-mini" href="${esc(root)}doom/">OPEN DOOM HUB ↗</a>
            <a class="bv-tab-action-link is-doom-mini" href="${esc(root)}cemetery/">CEMETERY 3D ↗</a>
          </div>
          ${omenHtml}
        </div>
        <div class="bv-doom-vault-crest" aria-hidden="true">
          ${buildDoomSkullStageHtml('lg', 'bv-doom-vault-skull', 'Curse of 777 — Obsidian DOOM Skull')}
          <span>777 CURSE</span>
        </div>
      </div>
      <div class="bv-doom-vault-grid">
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>INFERNAL WALL // SOULS</h4><span>${arc.souls.length} COLLECTED</span></div>
          ${soulsHtml}
        </section>
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>DEATH RELICS GARAGE</h4><span>${arc.relicCars.length} FROZEN CARS</span></div>
          ${garageHtml}
        </section>
      </div>
    </section>`;
  }
  function renderInfernalTabHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const lic = getDriverLicense(name, profile);
    const arc = getPlayerDoomArchive(name);
    const isDoom = Boolean(lic.doom || arc.activeInfo);
    const isInf = Boolean(lic.infernal);
    const { totalAbsorbed, soulsHtml, garageHtml, omenHtml } = buildDoomArchivesHtml(name, arc);
    const root = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const cyclesArr = (arc.infInfo && Array.isArray(arc.infInfo.cycles) && arc.infInfo.cycles.length)
      ? arc.infInfo.cycles
      : (arc.infInfo && arc.infInfo.firstCycle ? [arc.infInfo.firstCycle] : []);
    const cycleText = cyclesArr.length ? cyclesArr.map(c => '#' + c).join(', ') : (isDoom ? 'SACRIFICE PENDING' : 'LOCKED');
    const pill = isInf
      ? `<span class="bv-doom-tier-pill is-infernal-pill">TIER 7 // ETERNAL INFERNAL</span>`
      : (lic.collectorPendingInfernal
        ? `<span class="bv-doom-tier-pill">DOOM — INFERNAL AT RACE ${Number(lic.infernalAtRace || 10000).toLocaleString()}</span>`
        : (isDoom
        ? `<span class="bv-doom-tier-pill">DOOM — COMPLETE SACRIFICE TO ASCEND</span>`
        : `<span class="bv-doom-tier-pill is-unclaimed">NOT INFERNAL YET</span>`));
    const badgeCard = lic.collectorPendingInfernal
      ? buildLicenseCardHtml('doom', { name, code: '-7 / WIN' })
      : buildLicenseCardHtml('infernal', { name: isInf || isDoom ? name : 'LEGEND', code: isInf ? 'IMMORTAL' : 'IMMUNE', pill: isInf && arc.souls.length ? (arc.souls.length + (arc.souls.length === 1 ? ' SOUL CAPTURED' : ' SOULS CAPTURED')) : 'ETERNAL FLAME' });

    return `<section class="bv-doom-vault is-infernal-vault" aria-label="INFERNAL Flame Vault">
      <span class="bv-doom-vault-fog" aria-hidden="true"></span>
      <span class="bv-doom-vault-ash" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <div class="bv-doom-vault-hero">
        <div class="bv-doom-vault-stage">${badgeCard}</div>
        <div class="bv-doom-vault-copy">
          <div class="bv-doom-vault-kicker"><small>TIER 7 // ETERNAL FLAME — ${esc(name)}</small>${pill}</div>
          <h3>INFERNAL SANCTUM</h3>
          <p>${isInf ? `<strong>${esc(name)}</strong> completed a Top 100 DOOM sacrifice and holds <strong>Eternal INFERNAL Immortality</strong> forever — never collectable, while still allowed to claim 777 DOOM again in any future cycle.` : (lic.collectorPendingInfernal ? `<strong>${esc(name)}</strong> completed the Top 100 soul sacrifice and stays <strong>DOOM</strong> until the cycle reaches <strong>${Number(lic.infernalAtRace || 10000).toLocaleString()} races</strong> — INFERNAL switches on by itself at the cycle reset.` : `Awaken <strong>DOOM</strong> at 777 wins and complete your <strong>Top 100 soul sacrifice</strong> (INFERNALS cannot be collected); DOOM stays DOOM until the cycle reaches 10,000 races, then INFERNAL switches on by itself.`)}</p>
          <div class="bv-doom-vault-stats">
            <div class="bv-doom-stat-box"><span>ETERNAL STATUS</span><strong>${isInf ? 'IMMUNE' : (lic.collectorPendingInfernal ? 'DOOM' : (isDoom ? 'SACRIFICE PENDING' : ((lic.tier !== 'excommunicado' && collectedStatusHtml(name)) || 'MORTAL')))}</strong></div>
            <div class="bv-doom-stat-box"><span>SEASON CYCLES</span><strong>${esc(cycleText)}</strong></div>
            <div class="bv-doom-stat-box"><span>ABSORBED TROPHIES</span><strong>${totalAbsorbed.toLocaleString()}</strong></div>
          </div>
          <div class="bv-vault-seq-actions">
            <button type="button" class="bv-tab-action-link is-doom-mini" data-profile-tab="doom">← TIER 6 DOOM</button>
            <button type="button" class="bv-tab-action-link is-valhalla-mini" data-profile-tab="valhalla">NEXT // TIER 8 VALHALLA →</button>
            <a class="bv-tab-action-link is-infernal-mini" href="${esc(root)}infernal/">OPEN INFERNAL HUB ↗</a>
          </div>
          ${omenHtml}
        </div>
      </div>
      <div class="bv-val-perks-strip">
        <article class="bv-val-perk-card" style="border-color:rgba(255,92,24,.38);border-left-color:#ff5a1f;"><small style="color:#ff9e5e;">PROTECTION</small><strong>UNHARVESTABLE SOUL</strong><span>No future DOOM holder can ever target or erase an INFERNAL pilot.</span></article>
        <article class="bv-val-perk-card" style="border-color:rgba(255,92,24,.38);border-left-color:#ff5a1f;"><small style="color:#ff9e5e;">TROPHY WALL</small><strong>PERMANENT EXHIBITION</strong><span>Every fallen victim (${arc.souls.length}) stays etched onto the Infernal Wall of DOOM.</span></article>
        <article class="bv-val-perk-card" style="border-color:rgba(255,92,24,.38);border-left-color:#ff5a1f;"><small style="color:#ff9e5e;">DEATH GARAGE</small><strong>FROZEN STREET RIDES</strong><span>${arc.relicCars.length} captured car(s) locked permanently in bone &amp; flame; 777 re-claim still open.</span></article>
      </div>
      <div class="bv-doom-vault-grid">
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>INFERNAL WALL OF DOOM</h4><span>${arc.souls.length} SOULS</span></div>
          ${soulsHtml}
        </section>
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>DEATH RELICS GARAGE</h4><span>${arc.relicCars.length} RELIC CARS</span></div>
          ${garageHtml}
        </section>
      </div>
    </section>`;
  }
  function renderValhallaTabHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const lic = getDriverLicense(name, profile);
    const arc = getPlayerDoomArchive(name);
    const isInf = Boolean(lic.infernal);
    const isVal = Boolean(lic.valhalla);
    const { totalAbsorbed, soulsHtml, garageHtml } = buildDoomArchivesHtml(name, arc);
    const root = (window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../';
    const pctSouls = Math.min(100, (arc.souls.length / 3) * 100);
    const pctTrophies = Math.min(100, (totalAbsorbed / 333) * 100);
    const pill = isVal
      ? `<span class="bv-doom-tier-pill" style="border-color:#ffd700;background:rgba(46,32,4,.94);color:#fff0a8;">TIER 8 // VALHALLA IMMORTAL</span>`
      : (isInf
        ? `<span class="bv-doom-tier-pill is-infernal-pill">EINHERJAR TRIAL ACTIVE</span>`
        : `<span class="bv-doom-tier-pill is-unclaimed">REQUIRES TIER 7 INFERNAL</span>`);
    const badgeCard = buildLicenseCardHtml('valhalla', {
      name: isVal ? name : 'EINHERJAR',
      code: `${arc.souls.length}/3 · ${totalAbsorbed}`,
    });

    return `<section class="bv-doom-vault is-valhalla-vault" aria-label="VALHALLA Immortal Hall">
      <span class="bv-doom-vault-fog" aria-hidden="true"></span>
      <span class="bv-doom-vault-ash" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <div class="bv-doom-vault-hero">
        <div class="bv-doom-vault-stage">${badgeCard}</div>
        <div class="bv-doom-vault-copy">
          <div class="bv-doom-vault-kicker"><small>TIER 8 // YGGDRASIL IMMORTAL — ${esc(name)}</small>${pill}</div>
          <h3>HALL OF VALHALLA</h3>
          <p>${isVal ? `<strong>${esc(name)}</strong> ascended beneath the golden Yggdrasil — clearing Infernal, ${arc.souls.length} harvested drivers, and ${totalAbsorbed.toLocaleString()} absorbed trophies to claim Nordic Immortal Gold.` : `Supreme NFSU2 &amp; Norse rank: hold permanent <strong>Tier 7 INFERNAL</strong>, harvest <strong>≥ 3 distinct rivals</strong> (freezing their street rides), and absorb <strong>≥ 333 combined trophies</strong>.`}</p>
          <div class="bv-doom-vault-stats">
            <div class="bv-doom-stat-box"><span>INFERNAL PREREQ</span><strong>${isInf ? 'GRANTED' : 'LOCKED'}</strong></div>
            <div class="bv-doom-stat-box"><span>SOULS COLLECTED</span><strong>${arc.souls.length} / 3</strong></div>
            <div class="bv-doom-stat-box"><span>TROPHIES ABSORBED</span><strong>${totalAbsorbed.toLocaleString()} / 333</strong></div>
          </div>
          <div class="bv-vault-bars">
            <div class="bv-vault-bar-box">
              <div class="bv-vault-bar-meta"><span>N₂O STAGE // RIVALS CLAIMED</span><strong>${arc.souls.length} / 3 (${pctSouls.toFixed(0)}%)</strong></div>
              <div class="bv-vault-track"><div class="bv-vault-fill" style="width:${pctSouls.toFixed(1)}%"></div></div>
            </div>
            <div class="bv-vault-bar-box">
              <div class="bv-vault-bar-meta"><span>TURBO BOOST // TROPHIES</span><strong>${totalAbsorbed.toLocaleString()} / 333 (${pctTrophies.toFixed(0)}%)</strong></div>
              <div class="bv-vault-track"><div class="bv-vault-fill" style="width:${pctTrophies.toFixed(1)}%"></div></div>
            </div>
          </div>
          <div class="bv-vault-seq-actions">
            <button type="button" class="bv-tab-action-link is-infernal-mini" data-profile-tab="infernal">← TIER 7 INFERNAL</button>
            <a class="bv-tab-action-link is-valhalla-mini" href="${esc(root)}valhalla/">OPEN VALHALLA HALL ↗</a>
          </div>
        </div>
      </div>
      <div class="bv-val-perks-strip">
        <article class="bv-val-perk-card"><small>SANCTUARY</small><strong>PERPETUAL IMMUNITY</strong><span>Forever protected from any 777 DOOM harvest across all seasons.</span></article>
        <article class="bv-val-perk-card"><small>RELIC RIDES</small><strong>YGGDRASIL GARAGE</strong><span>All ${arc.relicCars.length} frozen rival cars immortalized in Odin's gold frame.</span></article>
        <article class="bv-val-perk-card"><small>777 WARFARE</small><strong>RE-CLAIM ENABLED</strong><span>May hunt 777 DOOM again in future cycles while ruling Valhalla.</span></article>
      </div>
      <div class="bv-doom-vault-grid">
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>VALHALLA WALL // RIVALS &amp; WINS</h4><span>${arc.souls.length} HARVESTED</span></div>
          ${soulsHtml}
        </section>
        <section class="bv-doom-panel">
          <div class="bv-doom-panel-head"><h4>ASGARD RELIC GARAGE</h4><span>${arc.relicCars.length} FROZEN CARS</span></div>
          ${garageHtml}
        </section>
      </div>
    </section>`;
  }
  function renderWallPreview() {
    const comments = social && Array.isArray(social.comments) ? social.comments : [];
    const latest = comments[0];
    return `<section class="bv-profile-wall-preview"><div class="bv-profile-wall-heading"><h3>MURAL</h3><button type="button" data-profile-view-mural>VIEW FULL MURAL</button></div>${latest ? `<article><strong>${esc(latest.nickname || 'Driver')}</strong><time>${esc(latest.createdAt ? new Date(latest.createdAt).toLocaleString() : '')}</time><p>${esc(latest.text || '')}</p></article>` : '<div class="bv-profile-wall-empty">No mural messages yet.</div>'}</section>`;
  }
  function profileSkeletonHtml(name) {
    const labels=['NATIONALITY','MAIN CAR','TOTAL WINS','AVG. RACE TIME / ACTIVE DAY','PERSONAL BEST'];
    return `<div class="bv-profile-content-columns is-loading" aria-busy="true"><section class="bv-profile-left-column"><div class="bv-profile-identity"><i class="bv-profile-skel-flag"></i><div><h2>${esc(name)}</h2><p><span class="bv-profile-skel-inline"></span></p></div></div><div class="bv-profile-stats">${labels.map(label=>`<div><span>${label}</span><strong class="bv-profile-skel-value"></strong></div>`).join('')}</div><div class="bv-profile-cars">${Array.from({length:3},()=>'<div class="bv-profile-car-tile bv-profile-skel-tile"></div>').join('')}</div><div class="bv-profile-social-inline"><i class="bv-profile-skel-action"></i><i class="bv-profile-skel-action"></i></div></section><section class="bv-profile-right-column"><section class="bv-profile-race-frame"><div class="bv-profile-race-frame-head"><div><h3>LAST 10 RACES</h3><span>// NEWEST FIRST</span></div><i class="bv-profile-skel-toggle"></i></div><div class="bv-profile-race-column-head"><span>#</span><span>RACE</span><span>DATE</span><span>RESULT</span><span>BEST</span><span>DIFF</span><span>TIME/GAP</span></div><div class="bv-profile-skel-races">${Array.from({length:10},()=>'<i></i>').join('')}</div></section></section></div>`;
  }
  function invalidateSocial(name) {
    const k = String(name || currentName || '').trim().toLowerCase();
    if (!k) return;
    Array.from(socialCache.keys()).forEach(id => { if (id.startsWith(k + '|')) socialCache.delete(id); });
  }
  async function getProfileSocial(forceFresh) {
    const targetName = currentName;
    const state = authState();
    const session = (state && state.sessionToken) || '';
    const cacheKey = targetName.toLowerCase() + '|' + (session ? 'auth' : 'pub');
    const cached = socialCache.get(cacheKey);
    if (!forceFresh && cached && (Date.now() - cached.at) < SOCIAL_TTL_MS) {
      social = cached.data; socialLoaded = true; return cached.data;
    }
    if (!forceFresh && socialInFlight.has(cacheKey)) {
      const shared = await socialInFlight.get(cacheKey);
      if (targetName.toLowerCase() === currentName.toLowerCase()) { social = shared; socialLoaded = true; }
      return shared;
    }
    const query = new URLSearchParams({ action: 'profileSocial', nickname: targetName, includeMedia: '1' });
    if (session) query.set('session', session);
    if (forceFresh) query.set('_', String(Date.now()));
    const task = (async () => {
      const res = await fetch(apiUrl() + '?' + query.toString(), { cache: forceFresh ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('Profile social data unavailable.');
      let p = await res.json();
      if (!p || !p.ok) throw new Error(cleanFriendError(p && p.error, 'Profile social data unavailable.'));
      /* Declared alias: account may still live under the old nick
         until the backend alias deploy; inherit its claimed/social
         identity so the canonical profile is claimed on day one. */
      if (window.WotanNickAlias && window.WotanNickAlias.isDeclared(targetName) && !p.claimed) {
        for (const aliasName of window.WotanNickAlias.namesFor(targetName).slice(1)) {
          try {
            const aq = new URLSearchParams({ action: 'profileSocial', nickname: aliasName, includeMedia: '1' });
            if (session) aq.set('session', session);
            const ares = await fetch(apiUrl() + '?' + aq.toString(), { cache: 'default' });
            const ap = ares.ok ? await ares.json() : null;
            if (ap && ap.ok && ap.claimed) {
              const seenComment = new Set((p.comments || []).map(c => String(c.id || (c.createdAt + '|' + c.author + '|' + c.text))));
              const extraComments = (ap.comments || []).filter(c => !seenComment.has(String(c.id || (c.createdAt + '|' + c.author + '|' + c.text))));
              p = Object.assign({}, ap, p, {
                claimed: true,
                comments: (p.comments || []).concat(extraComments),
                nationality: p.nationality || ap.nationality || '',
                countryCode: p.countryCode || ap.countryCode || '',
                profilePhotoKey: p.profilePhotoKey || ap.profilePhotoKey || '',
                avatarUrl: p.avatarUrl || ap.avatarUrl || '',
                spotifyUrl: p.spotifyUrl || ap.spotifyUrl || '',
                reflection: p.reflection || ap.reflection || '',
                featuredAchievements: (p.featuredAchievements && p.featuredAchievements.length) ? p.featuredAchievements : (ap.featuredAchievements || []),
                media: Object.assign({}, ap.media || {}, p.media || {})
              });
              break;
            }
          } catch (_) {}
        }
      }
      if (p.media && typeof p.media === 'object') storeMedia(p.media);
      const data = {
        ok: true, claimed: Boolean(p.claimed),
        comments: Array.isArray(p.comments) ? p.comments : [],
        commentsCount: Number(p.commentsCount || (Array.isArray(p.comments) ? p.comments.length : 0)),
        likes: p.likes != null ? Number(p.likes) : Number(p.pageLikes || 0),
        dislikes: p.dislikes != null ? Number(p.dislikes) : Number(p.pageDislikes || 0),
        userReaction: p.userReaction || null,
        carShowcase: Array.isArray(p.carShowcase) ? p.carShowcase : [],
        carShowcaseTargetCar: p.carShowcaseTargetCar || '',
        profilePhotoKey: p.profilePhotoKey || '',
        avatarUrl: p.avatarUrl || '', nationality: p.nationality || '', countryCode: p.countryCode || '',
        reflection: p.reflection || '', spotifyUrl: p.spotifyUrl || '',
        featuredAchievements: Array.isArray(p.featuredAchievements) ? p.featuredAchievements.slice(0,3) : (knownFeaturedIds(targetName) || []),
        featuredCars: Array.isArray(p.featuredCars) ? p.featuredCars.slice(0,3) : [],
        isOwner: Boolean(p.isOwner), reportCount: Number(p.reportCount || 0)
      };
      if (Array.isArray(p.featuredAchievements)) rememberFeaturedIds(targetName, data.featuredAchievements);
      socialCache.set(cacheKey, { at: Date.now(), data });
      syncClaimedEntry(targetName, data.claimed);
      return data;
    })().finally(() => { socialInFlight.delete(cacheKey); });
    if (!forceFresh) socialInFlight.set(cacheKey, task);
    const out = await task;
    if (targetName.toLowerCase() === currentName.toLowerCase()) { social = out; socialLoaded = true; }
    return out;
  }
  function open(name, opts) {
    currentName = (window.WotanNickAlias ? window.WotanNickAlias.canonicalName(name) : String(name || '').trim());
    if (!currentName || !apiUrl()) return;
    const myToken = ++openToken;
    const state = authState();
    const session = (state && state.sessionToken) || '';
    const cachedSoc = socialCache.get(currentName.toLowerCase() + '|' + (session ? 'auth' : 'pub'));
    activeTab = (opts && ['overview', 'statistics', 'doom', 'infernal', 'valhalla', 'achievements', 'mural', 'garage'].includes(opts.tab)) ? opts.tab : 'overview';
    friendState = { forName: currentName.toLowerCase(), relation: session ? 'loading' : 'guest', busy: false, error: '' };
    profileRaceMode = 'latest';
    selectedProfileCar = '';
    garageUploadFeedback = { slot: '', type: '', text: '' };
    profileRecords = peekRecords(currentName);
    social = (cachedSoc && (Date.now() - cachedSoc.at) < SOCIAL_TTL_MS) ? cachedSoc.data : null;
    socialLoaded = Boolean(social);
    document.getElementById('bvDriverProfileModal')?.remove();
    document.getElementById('bvAchCard3dModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvDriverProfileModal';
    modal.className = 'bv-player-profile-modal';
    const tabIcons = {
      overview: '<svg class="bv-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
      doom: '<i class="bv-tab-dot is-doom" aria-hidden="true"></i>',
      infernal: '<svg class="bv-tab-ico is-flame" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.7 2.2c.4 3.1-1.3 5.2-2.7 6.8-.9 1-1.4 2.1-1.2 3.2.2 1.1 1 2 2.1 2.2-.3-.8-.1-1.8.6-2.5.9-.9 1.6-2.1 1.5-3.6 2 1.4 3.7 3.8 3.7 6.5 0 3.7-2.9 6.7-6.7 6.7S3.3 18.5 3.3 14.8c0-2.6 1.5-5.1 3.7-6.9-.1 1.2.4 2.3 1.2 3-.1-2.7 1.7-5.6 4.5-8.7z" transform="translate(2,0)"/></svg>',
      valhalla: '<svg class="bv-tab-ico is-bolt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2 4.5 13.5h6.2L9.5 22l9.8-12h-6.1L13.5 2z"/></svg>',
      achievements: '<svg class="bv-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 13v4M8 20h8"/></svg>',
      mural: '<svg class="bv-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 14a3 3 0 0 1-3 3H8l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8Z"/></svg>',
      garage: '<svg class="bv-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 14 7 8.5A2 2 0 0 1 8.9 7h6.2A2 2 0 0 1 17 8.5L19 14"/><rect x="3" y="13" width="18" height="5" rx="2"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/></svg>',
      doombot: '<svg class="bv-tab-ico is-doombot" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 8V4M8 4h8"/><circle cx="9.5" cy="13" r=".6" fill="currentColor"/><circle cx="14.5" cy="13" r=".6" fill="currentColor"/><path d="M9 16.5h6"/></svg>',
      statistics: '<svg class="bv-tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    };
    modal.innerHTML = `<section class="bv-player-profile-dialog" role="dialog" aria-modal="true" aria-label="${esc(currentName)} profile"><header><div><span>WOTAN RACE // DRIVER PROFILE</span><a class="bv-profile-community-link" href="${esc((window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../')}community/">COMMUNITY CHAT</a><button type="button" class="bv-profile-close" aria-label="Close profile">×</button></div><nav role="tablist"><button type="button" data-profile-tab="overview" class="active">${tabIcons.overview}<span>PROFILE</span></button><button type="button" data-profile-tab="statistics">${tabIcons.statistics}<span>STATS</span></button><button type="button" data-profile-tab="doom" class="bv-profile-doom-tab">${tabIcons.doom}<span>DOOM</span></button><button type="button" data-profile-tab="infernal" class="bv-profile-infernal-tab">${tabIcons.infernal}<span>INFERNAL</span></button><button type="button" data-profile-tab="valhalla" class="bv-profile-valhalla-tab">${tabIcons.valhalla}<span>VALHALLA</span></button><button type="button" data-profile-tab="achievements">${tabIcons.achievements}<span>ACHIEVEMENTS</span></button><button type="button" data-profile-tab="mural">${tabIcons.mural}<span>MURAL</span></button><button type="button" data-profile-tab="garage">${tabIcons.garage}<span>GARAGE</span></button></nav></header><div id="bvProfileBanner" class="bv-profile-persistent-banner"></div><div id="bvProfilePanel" class="bv-player-profile-body">${profileSkeletonHtml(currentName)}</div><div id="bvProfileStatus" class="bv-profile-status" role="status" aria-live="polite"></div></section>`;
    document.body.appendChild(modal);
    // Suspend only once the profile actually exists: a throw above
    // (authState, peekRecords, modal build) must leave the visible
    // car modal's iframe untouched instead of orphaning the stage.
    suspendCarRecords3d();
    applyDamnedTheme(modal, currentName);
    const panel = modal.querySelector('#bvProfilePanel');
    const banner = modal.querySelector('#bvProfileBanner');
    const status = modal.querySelector('#bvProfileStatus');
    const isAlive = () => myToken === openToken && document.body.contains(modal);
    const syncTabButtons = () => modal.querySelectorAll('[data-profile-tab]').forEach(b=>b.classList.toggle('active',b.dataset.profileTab===activeTab));
    async function hydrateAchievementMedia() {
      const achKeys = Array.from(new Set([...panel.querySelectorAll('[data-ach-media-key]')].map(img => img.dataset.achMediaKey).filter(Boolean)));
      if (!achKeys.length) return;
      const batches = [];
      for (let i = 0; i < achKeys.length; i += 12) batches.push(mediaUrl(achKeys.slice(i, i + 12)));
      const media = Object.assign({}, ...(await Promise.all(batches)));
      if (!isAlive() || (activeTab !== 'overview' && activeTab !== 'achievements')) return;
      panel.querySelectorAll('[data-ach-media-key]').forEach(img => {
        const u = media[img.dataset.achMediaKey];
        if (u) {
          if (img.getAttribute('src') !== u) img.src = u;
          img.style.display = '';
        }
      });
    }
    async function hydrateCarAndPhotoMedia() {
      const keys = (social && Array.isArray(social.carShowcase) ? social.carShowcase : []).filter(Boolean);
      if (social && social.profilePhotoKey) keys.push(social.profilePhotoKey);
      if (!keys.length) return;
      const media = await mediaUrl(keys);
      if (!isAlive()) return;
      modal.querySelectorAll('[data-profile-car-key]').forEach(img=>{ const u=media[img.dataset.profileCarKey]; if(u){ if(img.getAttribute('src')!==u) img.src=u; } else img.parentElement.innerHTML='<span>COMING<br>SOON</span>'; });
      modal.querySelectorAll('[data-featured-car-key]').forEach(img=>{ const u=media[img.dataset.featuredCarKey]; if(u){ img.src=u; img.style.display=''; } else img.remove(); });
      modal.querySelectorAll('[data-profile-photo-key]').forEach(img=>{ const u=media[img.dataset.profilePhotoKey]; if(u){ if(img.getAttribute('src')!==u) img.src=u; } else img.remove(); });
    }
    async function hydrateOverviewMedia() {
      await Promise.all([hydrateCarAndPhotoMedia(), hydrateAchievementMedia()]);
    }
    // Persistent driver banner (identity + DOOM SEASON skull bar) on every
    // profile tab, keeping the original 50/50 dynamic: the banner stays in
    // the left column (~50%, same grid as the PROFILE tab) and the tab
    // content renders in the right column. Never stretched full-width.
    // On PROFILE the banner is part of profileHtml's left column, exactly
    // as before; on the other tabs the same banner node is mounted into
    // the left column of the same .bv-profile-content-columns grid.
    function extractBannerNodes(rootEl) {
      if (!rootEl) return [];
      const identity = rootEl.querySelector('.bv-profile-identity');
      const doomBar = rootEl.querySelector('.bv-profile-doom-slider-frame, .bv-excom-banner');
      return [identity, doomBar].filter(Boolean);
    }
    function setPersistentBanner(nodes) {
      if (!banner || !nodes.length) return;
      const oldPhoto = banner.querySelector('[data-profile-photo-key]');
      const oldSrc = oldPhoto && oldPhoto.getAttribute('src');
      banner.replaceChildren(...nodes);
      const newPhoto = banner.querySelector('[data-profile-photo-key]');
      if (newPhoto && oldSrc && !newPhoto.getAttribute('src')) newPhoto.src = oldSrc;
      syncDoomSkullCenter(modal);
      requestAnimationFrame(() => { if (isAlive()) syncDoomSkullCenter(modal); });
    }
    function refreshPersistentBanner() {
      const keepCar = selectedProfileCar;
      const tmp = document.createElement('div');
      tmp.innerHTML = profileHtml(currentName);
      selectedProfileCar = keepCar;
      setPersistentBanner(extractBannerNodes(tmp));
      hydrateCarAndPhotoMedia();
    }
    function parkPersistentBanner() {
      // PROFILE renders its own banner inside the left column; keep the
      // persistent node empty and parked outside the panel so the banner
      // never shows twice and never as a full-width strip.
      if (!banner) return;
      banner.replaceChildren();
      const dlg = modal.querySelector('.bv-player-profile-dialog');
      if (dlg && banner.parentElement !== dlg) dlg.insertBefore(banner, panel);
    }
    function mountDoombotThermoLeft() {
      // STATS cheat bar: same side as the DOOM SEASON bar (left column,
      // stacked under the HUD). Only exists with a real score; loading /
      // insufficient data render no thermo, so nothing moves then. The
      // node is moved, never cloned, and panel rebuilds on tab/player
      // change drop it, so it cannot leak or duplicate.
      const thermo = panel.querySelector('.bv-doombot-slot .bv-doombot-thermo');
      const slot = panel.querySelector('.bv-profile-banner-column');
      if (!thermo || !slot) return;
      thermo.classList.add('bv-doombot-thermo-left');
      slot.appendChild(thermo);
    }
    function setTabPanelHtml(html, mode) {
      // Non-PROFILE tabs: same 50/50 grid as PROFILE. Left column holds
      // the persistent banner, right column holds the tab content (wide
      // tables scroll inside that column via their own overflow wraps).
      // mode 'vault' (DOOM/INFERNAL/VALHALLA): the tab hero subcard goes
      // in the LEFT column under the banner, never on the right, so the
      // banner never sits alone over an empty hole; perks/panels stay in
      // the right column. Both halves keep the same .bv-doom-vault theme
      // classes, so every descendant selector still applies.
      // mode 'achievements': banner left + written hero bar right on the
      // top row; the badges block then spans the full profile width.
      if (banner && !banner.querySelector('.bv-profile-identity')) refreshPersistentBanner();
      const extra = mode === 'vault' ? ' bv-profile-vault-columns' : (mode === 'achievements' ? ' bv-profile-ach-columns' : '');
      panel.innerHTML = `<div class="bv-profile-content-columns bv-profile-tab-columns${extra}"><section class="bv-profile-left-column bv-profile-banner-column"></section><section class="bv-profile-right-column bv-profile-tab-content-column">${html}</section></div>`;
      const slot = panel.querySelector('.bv-profile-banner-column');
      const content = panel.querySelector('.bv-profile-tab-content-column');
      if (slot && banner) slot.appendChild(banner);
      if (mode === 'vault' && slot && content) {
        const vault = content.querySelector(':scope > .bv-doom-vault');
        const hero = vault && vault.querySelector(':scope > .bv-doom-vault-hero');
        if (vault && hero) {
          const leftVault = document.createElement('section');
          leftVault.className = vault.className + ' bv-vault-split-left';
          const label = vault.getAttribute('aria-label');
          if (label) leftVault.setAttribute('aria-label', label);
          vault.classList.add('bv-vault-split-right');
          vault.removeAttribute('aria-label');
          // Decorative fog/ash/claws ride with the hero; clones keep the
          // same theme behind the right-column perks/panels.
          Array.from(vault.children).forEach(node => {
            if (node === hero) return;
            if (node.classList.contains('bv-doom-vault-fog') || node.classList.contains('bv-doom-vault-ash') || node.classList.contains('bv-doom-vault-claws')) {
              vault.insertBefore(node.cloneNode(true), hero);
              leftVault.appendChild(node);
            }
          });
          leftVault.appendChild(hero);
          slot.appendChild(leftVault);
        }
      } else if (mode === 'achievements' && content) {
        const wrap = content.querySelector(':scope > .bv-ach-tab-wrap');
        const heroBar = wrap && wrap.querySelector(':scope > .bv-tab-hero-bar');
        if (wrap && heroBar) {
          const full = document.createElement('section');
          full.className = 'bv-ach-full-width';
          const label = wrap.getAttribute('aria-label');
          if (label) full.setAttribute('aria-label', label);
          Array.from(wrap.children).forEach(node => { if (node !== heroBar) full.appendChild(node); });
          content.replaceChildren(heroBar);
          panel.appendChild(full);
        }
      }
      syncDoomSkullCenter(modal);
      requestAnimationFrame(() => { if (isAlive()) syncDoomSkullCenter(modal); });
    }
    function patchOverviewSocial() {
      const left = panel.querySelector('.bv-profile-left-column');
      const right = panel.querySelector('.bv-profile-right-column');
      if (!left || !right) return renderTab();
      const tmp = document.createElement('div');
      tmp.innerHTML = profileHtml(currentName);
      const nextLeft = tmp.querySelector('.bv-profile-left-column');
      const curFrame = right.querySelector('.bv-profile-spotify iframe');
      const nextRight = tmp.querySelector('.bv-profile-right-column');
      const nextFrame = nextRight && nextRight.querySelector('.bv-profile-spotify iframe');
      const curSpotify = right.querySelector('.bv-profile-spotify');
      const nextSpotify = nextRight && nextRight.querySelector('.bv-profile-spotify');
      if (curSpotify && nextSpotify) { if (curFrame && nextFrame && curFrame.getAttribute('src') === nextFrame.getAttribute('src')) nextFrame.replaceWith(curFrame); curSpotify.replaceWith(nextSpotify); }
      if (nextLeft) {
        if (curFrame && nextFrame && curFrame.getAttribute('src') === nextFrame.getAttribute('src')) nextFrame.replaceWith(curFrame);
        left.replaceChildren(...Array.from(nextLeft.childNodes));
      }
      syncDoomSkullCenter(modal);
      requestAnimationFrame(() => { if (isAlive()) syncDoomSkullCenter(modal); });
      return hydrateOverviewMedia();
    }
    function patchOverviewRaces() {
      const left = panel.querySelector('.bv-profile-left-column');
      const right = panel.querySelector('.bv-profile-right-column');
      if (!left || !right) return renderTab();
      const tmp = document.createElement('div');
      tmp.innerHTML = profileHtml(currentName);
      const nextLeft = tmp.querySelector('.bv-profile-left-column');
      if (nextLeft) {
        left.replaceChildren(...Array.from(nextLeft.childNodes));
      }
      const frame = right.querySelector('.bv-profile-race-frame');
      const nextRaceFrame = tmp.querySelector('.bv-profile-race-frame');
      if (frame && nextRaceFrame) frame.outerHTML = nextRaceFrame.outerHTML;
      syncDoomSkullCenter(modal);
      requestAnimationFrame(() => { if (isAlive()) syncDoomSkullCenter(modal); });
      return hydrateOverviewMedia();
    }
    async function renderTab() {
      renderTabRef = renderTab;
      if (!isAlive()) return;
      syncTabButtons();
      const dlg = modal.querySelector('.bv-player-profile-dialog');
      if (dlg) {
        dlg.classList.toggle('is-doom-tab', activeTab === 'doom');
        dlg.classList.toggle('is-infernal-tab', activeTab === 'infernal');
        dlg.classList.toggle('is-valhalla-tab', activeTab === 'valhalla');
        dlg.classList.toggle('is-damned-soul', Boolean(damnedHarvestFor(currentName)));
      }
      if (activeTab === 'overview') {
        parkPersistentBanner();
        panel.innerHTML = profileHtml(currentName);
        syncDoomSkullCenter(modal);
        requestAnimationFrame(() => { if (isAlive()) syncDoomSkullCenter(modal); });
        await hydrateOverviewMedia();
      } else if (activeTab === 'doom') {
        setTabPanelHtml(renderDoomTabHtml(currentName), 'vault');
      } else if (activeTab === 'infernal') {
        setTabPanelHtml(renderInfernalTabHtml(currentName), 'vault');
      } else if (activeTab === 'valhalla') {
        setTabPanelHtml(renderValhallaTabHtml(currentName), 'vault');
      } else if (activeTab === 'achievements') {
        setTabPanelHtml(renderAchievementsTabHtml(currentName), 'achievements');
        await hydrateAchievementMedia();
      } else if (activeTab === 'statistics') {
        setTabPanelHtml(renderStatisticsTabHtml(currentName));
        const doombotName = currentName;
        loadDoombotData().then(data => {
          if (!isAlive() || activeTab !== 'statistics' || currentName !== doombotName) return;
          const slot = panel.querySelector('.bv-doombot-slot');
          if (slot) { slot.innerHTML = renderDoombotTabHtml(doombotName, data); mountDoombotThermoLeft(); }
        }).catch(() => {
          if (!isAlive() || activeTab !== 'statistics' || currentName !== doombotName) return;
          const slot = panel.querySelector('.bv-doombot-slot');
          if (slot) { slot.innerHTML = renderDoombotTabHtml(doombotName, { drivers: new Map(), races: 0, eraMedian: null, eraMad: 0.75, carTop: new Map(), carRecords: new Map(), median: () => null }); mountDoombotThermoLeft(); }
        });
      } else if (activeTab === 'garage') {
        setTabPanelHtml(renderGarageTabHtml(currentName));
        await hydrateCarAndPhotoMedia();
        loadPlayerCars(false).then(() => { if (isAlive() && activeTab === 'garage') { setTabPanelHtml(renderGarageTabHtml(currentName)); hydrateCarAndPhotoMedia(); } }).catch(() => {});
      } else if (!socialLoaded) {
        setTabPanelHtml(renderCommentsLoading());
      } else {
        setTabPanelHtml(renderComments());
        const keys = [...panel.querySelectorAll('[data-mural-photo-key]')].map(img=>img.dataset.muralPhotoKey).filter(Boolean);
        if (!keys.length) return;
        const batches = [];
        for (let i=0;i<keys.length;i+=12) batches.push(mediaUrl(keys.slice(i,i+12)));
        const media = Object.assign({}, ...(await Promise.all(batches)));
        if (!isAlive() || activeTab !== 'mural') return;
        panel.querySelectorAll('[data-mural-photo-key]').forEach(img=>{ if(media[img.dataset.muralPhotoKey]) img.src=media[img.dataset.muralPhotoKey]; else img.remove(); });
      }
    }
    modal.addEventListener('change', async event => {
      const inp = event.target && event.target.closest ? event.target.closest('[data-garage-upload-input]') : null;
      if (!inp || !inp.files || !inp.files[0]) return;
      const slotKey = inp.dataset.garageUploadInput === 'backup' ? 'backup' : 'main';
      const file = inp.files[0];
      inp.value = '';
      const st = authState();
      if (!st || !st.sessionToken) {
        window.WotanApp?.openAuthModal(null, 'Sign in to upload your car blueprint.');
        return;
      }
      garageUploadFeedback = { slot: slotKey, type: 'ok', text: 'Validating .nfsbuild.json…' };
      setTabPanelHtml(renderGarageTabHtml(currentName));
      try {
        const text = await file.text();
        const checked = validateNfsBuildClient_(text);
        if (!checked.ok) throw new Error(checked.error);
        const res = await window.WotanApp.apiPostAction({
          action: 'savePlayerCarBlueprint',
          sessionToken: st.sessionToken,
          slot: slotKey,
          blueprint: checked.blueprint,
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Upload rejected.');
        garageUploadFeedback = { slot: slotKey, type: 'ok', text: `Saved ${res.entry ? res.entry.carLabel : checked.carId}! ${res.alert || '7-day cooldown active.'}` };
        await loadPlayerCars(true);
      } catch (err) {
        garageUploadFeedback = { slot: slotKey, type: 'err', text: String((err && err.message) || err || 'Upload failed.') };
      }
      if (isAlive() && activeTab === 'garage') {
        setTabPanelHtml(renderGarageTabHtml(currentName));
        hydrateCarAndPhotoMedia();
      }
    });
    modal.addEventListener('keydown', event => {
      const achCard = event.target.closest && event.target.closest('.bv-ach-tab-grid [data-ach-card-index], .bv-ach-deck [data-ach-deck-index]');
      if (achCard && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); const isDeck = achCard.dataset.achDeckIndex != null; openAchCard3d(isDeck ? achDeckBadges[Number(achCard.dataset.achDeckIndex)] : achTabBadges[Number(achCard.dataset.achCardIndex)], (isDeck ? achDeckName : achTabName) || currentName, achCard); return; }
      const lic = event.target.closest && event.target.closest('[data-license-guide]');
      if (lic && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openLicenseGuide(lic.dataset.licenseGuide || ''); return; }
    });
    modal.addEventListener('click', async event => {
      if (event.target === modal || event.target.closest('.bv-profile-close')) { modal.remove(); clearInterval(profileRefreshTimer); resumeCarRecords3d(); return; }
      const achCard = event.target.closest('.bv-ach-tab-grid [data-ach-card-index], .bv-ach-deck [data-ach-deck-index]');
      if (achCard && (achCard.dataset.achDeckIndex != null || activeTab === 'achievements')) { const isDeck = achCard.dataset.achDeckIndex != null; openAchCard3d(isDeck ? achDeckBadges[Number(achCard.dataset.achDeckIndex)] : achTabBadges[Number(achCard.dataset.achCardIndex)], (isDeck ? achDeckName : achTabName) || currentName, achCard); return; }
      const tab = event.target.closest('[data-profile-tab]');
      if (tab) { activeTab = tab.dataset.profileTab; renderTab(); return; }
      if (event.target.closest('[data-featured-cars]')) { openFeaturedPicker('cars'); return; }
      if (event.target.closest('[data-featured-achievements]')) { openFeaturedPicker('achievements'); return; }
      const licGuideBtn = event.target.closest('[data-license-guide]');
      if (licGuideBtn && !event.target.closest('a')) { openLicenseGuide(licGuideBtn.dataset.licenseGuide || ''); return; }
      if (event.target.closest('[data-ach-guide]')) { openAchievementsGuide(currentName); return; }
      if (event.target.closest('[data-spotify-tutorial]')) { event.preventDefault(); openSpotifyTutorialModal(); return; }
      if (event.target.closest('[data-profile-race-toggle]')) { profileRaceMode = profileRaceMode === 'best' ? 'latest' : 'best'; await renderTab(); return; }
      const carFilterBtn = event.target.closest('[data-profile-car-filter]');
      if (carFilterBtn) {
        const nextCar = String(carFilterBtn.dataset.profileCarFilter || '').trim();
        selectedProfileCar = (nextCar && nextCar.toLowerCase() === selectedProfileCar.toLowerCase()) ? '' : nextCar;
        await renderTab();
        return;
      }
      if (event.target.closest('[data-profile-view-mural]')) { activeTab = 'mural'; renderTab(); return; }
      const carButton = event.target.closest('[data-profile-car]');
      if (carButton && !carButton.disabled) { openCarRanking(carButton.dataset.profileCar || ''); return; }
      const countryButton = event.target.closest('[data-profile-country]');
      if (countryButton && !countryButton.disabled) { openCountryRanking(countryButton.dataset.profileCountry || ''); return; }
      const muralLike = event.target.closest('[data-comment-like]');
      if (muralLike) {
        if (muralLike.disabled) return;
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to like mural messages.'); return; }
        muralLike.disabled = true;
        try {
          const result = await window.WotanApp.apiPostAction({action:'toggleCommentLike',targetId:'driver:'+currentName.toLowerCase(),commentId:muralLike.dataset.commentLike,sessionToken:state.sessionToken});
          if (!result || !result.ok) throw new Error((result && result.error) || 'Could not update the like.');
          invalidateSocial(currentName);
          await getProfileSocial(true);
          await renderTab();
        } catch(error) { status.textContent = error.message || 'Could not update the like.'; muralLike.disabled = false; }
        return;
      }
      const rankingButton = event.target.closest('[data-car-ranking],[data-country-sort]');
      if (rankingButton) return;
      if (event.target.closest('[data-profile-compare]')) { openCompareWithMe(); return; }
      const friendBtn = event.target.closest('[data-friend-action]');
      if (friendBtn) {
        const friendAction = friendBtn.dataset.friendAction;
        const state = authState();
        if (friendAction === 'login' || !state || !state.sessionToken) {
          window.WotanApp?.openAuthModal(null, 'Sign in to add friends.');
          return;
        }
        if (friendState.busy) return;
        const actionMap = { send: 'sendFriendRequest', accept: 'acceptFriendRequest', decline: 'declineFriendRequest', cancel: 'cancelFriendRequest', remove: 'removeFriend' };
        const serverAction = actionMap[friendAction];
        if (!serverAction) return;
        friendState = { forName: currentName.toLowerCase(), relation: friendState.relation, busy: true, error: '' };
        updateFriendActionDom(modal);
        try {
          const result = await friendPostWithRetry({ action: serverAction, sessionToken: state.sessionToken, target: currentName });
          if (result && result.relation) {
            friendState = { forName: currentName.toLowerCase(), relation: result.relation, busy: false, error: result.ok ? '' : cleanFriendError(result.error, 'Friends action failed. Try again.') };
          } else if (result && result.authRequired) {
            friendState = { forName: currentName.toLowerCase(), relation: 'guest', busy: false, error: '' };
            window.WotanApp?.openAuthModal(null, 'Sign in to add friends.');
          } else {
            friendState = { forName: currentName.toLowerCase(), relation: friendState.relation, busy: false, error: cleanFriendError(result && result.error, 'Friends action failed. Try again.') };
          }
          if (result && result.ok) {
            status.textContent = friendAction === 'send' ? 'Friend request sent to ' + currentName + '.'
              : friendAction === 'accept' ? 'You and ' + currentName + ' are now friends.'
              : friendAction === 'decline' ? 'Friend request declined.'
              : friendAction === 'cancel' ? 'Friend request cancelled.'
              : currentName + ' removed from your friends.';
          }
        } catch (error) {
          friendState = { forName: currentName.toLowerCase(), relation: friendState.relation, busy: false, error: cleanFriendError(error && error.message, 'Friends action failed. Try again.') };
        }
        if (isAlive()) updateFriendActionDom(modal);
        return;
      }
      const reaction = event.target.closest('[data-profile-reaction]');
      if (reaction) {
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to react to driver profiles.'); return; }
        try { const targetId = (reaction.dataset.profileReaction === 'dislike' ? 'driver-dislike:' : 'driver:') + currentName.toLowerCase(); const result = await window.WotanApp.apiPostAction({action:'toggleLike',targetId:targetId,sessionToken:state.sessionToken}); if (!result || !result.ok) throw new Error((result && result.error) || 'Reaction failed.'); invalidateSocial(currentName); await getProfileSocial(true); if (activeTab === 'overview') await patchOverviewSocial(); else { refreshPersistentBanner(); await renderTab(); } }
        catch(error) { status.textContent = error.message || 'Reaction failed.'; }
        return;
      }
    });
    modal.addEventListener('submit', async event => {
      const form = event.target;
      if (form.matches('.bv-profile-report-form')) {
        event.preventDefault();
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null, 'Sign in to report a profile.'); return; }
        const values = new FormData(form);
        try {
          const result = await window.WotanApp.apiPostAction({ action:'reportPilotProfile', nickname:currentName, reason:String(values.get('reason') || ''), details:String(values.get('details') || ''), sessionToken:state.sessionToken });
          if (!result || !result.ok) throw new Error((result && result.error) || 'Report failed.');
          form.innerHTML = '<strong>Report received.</strong>';
        } catch (error) { status.textContent = error.message || 'Report failed.'; }
        return;
      }
      if (!form.matches('.bv-profile-comment-form')) return;
      event.preventDefault();
      if (form.dataset.sending === '1') return;
      const state = authState();
      if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to join driver profiles.'); return; }
      const textarea = form.querySelector('textarea');
      const text = String(textarea.value || '').trim();
      if (!text) return;
      form.dataset.sending = '1';
      const submit = form.querySelector('button[type="submit"]');
      const feedback = form.querySelector('.bv-profile-comment-status');
      if (submit) { submit.disabled = true; submit.textContent = 'POSTING…'; }
      if (feedback) feedback.textContent = 'Posting message…';
      const action = 'postComment';
      const payload = { action:action, targetId:'driver:'+currentName.toLowerCase(), text:text, sessionToken:state.sessionToken };
      try {
        const result = await window.WotanApp.apiPostAction(payload);
        if (!result || !result.ok) throw new Error((result && result.error) || 'Message could not be sent.');
        invalidateSocial(currentName);
        await getProfileSocial(true);
        textarea.value = '';
        if (feedback) feedback.textContent = result.duplicate ? 'That message was already posted.' : 'Message posted.';
        await renderTab();
      } catch(error) { if (feedback) feedback.textContent = error.message || 'Message could not be sent.'; else status.textContent = error.message || 'Message could not be sent.'; }
      finally { form.dataset.sending = '0'; if (submit && submit.isConnected) { submit.disabled = false; submit.textContent = 'POST TO MURAL'; } }
    });
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      // Listeners from previous opens stay registered with a detached
      // modal: they must not consume the layered close (first stale
      // listener removed the card, the live one then closed the whole
      // profile on the same ESC). Stale listeners remove themselves.
      if (!document.body.contains(modal)) { document.removeEventListener('keydown', closeOnEscape); return; }
      const layered = document.getElementById('bvAchCard3dModal')
        || document.getElementById('bvAchGuideModal')
        || document.getElementById('bvLicenseGuideModal');
      if (layered) { event.preventDefault(); event.stopImmediatePropagation(); layered.remove(); return; }
      modal.remove(); clearInterval(profileRefreshTimer); document.removeEventListener('keydown', closeOnEscape); resumeCarRecords3d();
    };
    const onResizeSync = () => {
      if (!isAlive()) { window.removeEventListener('resize', onResizeSync); return; }
      syncDoomSkullCenter(modal);
    };
    const onArchiveReady = () => {
      if (!isAlive()) { window.removeEventListener('wotan:doom-archive-ready', onArchiveReady); return; }
      if (currentName) {
        const frame = modal.querySelector('.bv-profile-doom-slider-frame');
        const probEl = frame && frame.querySelector('.bv-doom-inbar-prob');
        if (frame && probEl) {
          const rList = (provider && provider.getData().ranking) || [];
          const rk = rList.find(row => String(row.winner || '').trim().toLowerCase() === currentName.trim().toLowerCase());
          const tw = Number(profileRecords && profileRecords.wins != null ? profileRecords.wins : (rk && rk.wins || 0));
          const info = resolveDoomSeasonInfo(currentName, (provider && provider.getProfile(currentName)) || {}, rk, tw);
          const arc = getPlayerDoomArchive(currentName);
          const prob = (info.frozen && !info.frozen.pending)
            ? { probPct: info.pct, label: 'FROZEN' }
            : computePlayerSeasonProbInfo(currentName, info, Boolean(arc && arc.activeInfo), rk);
          probEl.textContent = prob.label;
          probEl.className = `bv-doom-inbar-prob ${prob.probPct >= 15 ? 'is-prob-high' : (prob.probPct >= 1 ? 'is-prob-mid' : 'is-prob-low')}`;
          frame.style.setProperty('--doom-prob-glow', Math.max(0.08, Math.min(1, prob.probPct / 35)).toFixed(3));
        }
      }
    };
    document.addEventListener('keydown',closeOnEscape);
    window.addEventListener('resize', onResizeSync);
    window.addEventListener('wotan:doom-archive-ready', onArchiveReady);
    renderTab();
    if (session && window.WotanApp && window.WotanApp.apiPostAction) {
      const friendName = currentName;
      friendPostWithRetry({ action: 'getFriendsState', sessionToken: session, target: friendName })
        .then(res => {
          if (!isAlive() || currentName !== friendName) return;
          if (res && res.ok && res.relation) {
            friendState = { forName: friendName.toLowerCase(), relation: res.relation, busy: false, error: '' };
          } else if (res && res.authRequired) {
            friendState = { forName: friendName.toLowerCase(), relation: 'guest', busy: false, error: '' };
          } else {
            friendState = { forName: friendName.toLowerCase(), relation: 'none', busy: false, error: cleanFriendError(res && res.error) };
          }
          updateFriendActionDom(modal);
        })
        .catch(() => {
          if (!isAlive() || currentName !== friendName) return;
          friendState = { forName: friendName.toLowerCase(), relation: 'none', busy: false, error: 'Friends unavailable right now.' };
          updateFriendActionDom(modal);
        });
    }
    loadClaimedDrivers(false).then(() => {
      if (!isAlive() || activeTab !== 'overview') return;
      const stEl = modal.querySelector('.bv-profile-status-box');
      if (stEl) stEl.outerHTML = renderStatusLicenseCard(currentName, provider && provider.getProfile(currentName) || {});
    }).catch(() => {});
    loadExcommunicado(false).then(() => {
      if (!isAlive() || activeTab !== 'overview') return;
      const stEl = modal.querySelector('.bv-profile-status-box');
      if (stEl) stEl.outerHTML = renderStatusLicenseCard(currentName, provider && provider.getProfile(currentName) || {});
    }).catch(() => {});
    loadContinental(false).then(() => {
      if (!isAlive() || activeTab !== 'overview') return;
      const stEl = modal.querySelector('.bv-profile-status-box');
      if (stEl) stEl.outerHTML = renderStatusLicenseCard(currentName, provider && provider.getProfile(currentName) || {});
    }).catch(() => {});
    loadKhan(false).then(() => {
      if (!isAlive() || activeTab !== 'overview') return;
      const stEl = modal.querySelector('.bv-profile-status-box');
      if (stEl) stEl.outerHTML = renderStatusLicenseCard(currentName, provider && provider.getProfile(currentName) || {});
    }).catch(() => {});
    const soulStateBeforeLoad = JSON.stringify([damnedHarvestFor(currentName), collectorSoulState(currentName)]);
    loadSoulHarvests().then(() => {
      if (!isAlive()) return;
      applyDamnedTheme(modal, currentName);
      ensureDoomFrozenCollectRace().then(changed => {
        if (!isAlive() || !changed) return;
        if (activeTab === 'overview') patchOverviewRaces();
        else refreshPersistentBanner();
      }).catch(() => {});
      if (JSON.stringify([damnedHarvestFor(currentName), collectorSoulState(currentName)]) === soulStateBeforeLoad) return;
      if (activeTab === 'overview' || activeTab === 'achievements' || activeTab === 'doom' || activeTab === 'infernal' || activeTab === 'valhalla') renderTab();
      else refreshPersistentBanner();
    }).catch(() => {});
    loadPlayerCars(false).then(() => {
      if (!isAlive() || activeTab !== 'overview') return;
      const carsEl = modal.querySelector('.bv-featured-cars');
      if (carsEl) carsEl.outerHTML = renderFeaturedCars(currentName, provider && provider.getProfile(currentName) || {}, null);
    }).catch(() => {});
    loadDoom(false).then(() => {
      if (!isAlive()) return;
      applyDamnedTheme(modal, currentName);
      if (activeTab === 'doom' || activeTab === 'infernal' || activeTab === 'valhalla' || activeTab === 'garage') { renderTab(); return; }
      if (activeTab !== 'overview') return;
      const stEl = modal.querySelector('.bv-profile-status-box');
      if (stEl) stEl.outerHTML = renderStatusLicenseCard(currentName, provider && provider.getProfile(currentName) || {});
    }).catch(() => {});
    loadAchievements(false).then(() => {
      if (!isAlive()) return;
      if (activeTab === 'achievements') { renderTab(); return; }
      if (activeTab !== 'overview') return;
      const achEl = modal.querySelector('.bv-profile-achievements');
      if (achEl) {
        achEl.outerHTML = renderAchievementsSection(currentName);
        hydrateAchievementMedia();
      }
    }).catch(() => {});
    if (!verifiedSettled || !(window.WotanBadges && window.WotanBadges.isLoaded())) {
      const refreshSeals = () => {
        if (!isAlive()) return;
        if (activeTab === 'overview') renderTab();
        else refreshPersistentBanner();
      };
      verifiedReadyPromise.then(refreshSeals).catch(() => {});
      document.addEventListener('wotan-badges-loaded', function onBadgesLoaded() {
        document.removeEventListener('wotan-badges-loaded', onBadgesLoaded);
        refreshSeals();
      });
    }
    loadFastRecords(currentName, false).then(records => {
      if (!isAlive() || !records) return;
      profileRecords = records;
      if (activeTab === 'overview') patchOverviewRaces();
      else { refreshPersistentBanner(); if (activeTab === 'achievements' || activeTab === 'statistics') renderTab(); }
    }).catch(() => {});
    if (isDoombotExcomName(currentName)) {
      loadDoombotExcom().then(() => {
        if (!isAlive()) return;
        if (activeTab === 'overview') patchOverviewRaces();
        else { refreshPersistentBanner(); if (activeTab === 'statistics') renderTab(); }
      }).catch(() => {});
    }
    if (!socialLoaded) {
      getProfileSocial(false).then(() => {
        if (!isAlive()) return;
        if (activeTab === 'overview') return patchOverviewSocial();
        refreshPersistentBanner();
        if (activeTab === 'mural' || activeTab === 'garage') return renderTab();
      }).catch(() => {
        if (!isAlive()) return;
        social = { comments: [], commentsCount: 0, likes: 0, dislikes: 0, userReaction: null };
        socialLoaded = true;
        if (activeTab === 'overview') return patchOverviewSocial();
        refreshPersistentBanner();
        if (activeTab === 'mural' || activeTab === 'garage') return renderTab();
      });
    }
    clearInterval(profileRefreshTimer);
    profileRefreshTimer = window.setInterval(async () => {
      if (!isAlive() || activeTab !== 'overview') return;
      const next = await loadFastRecords(currentName, true);
      if (!isAlive() || !next || Number(next.updatedAt || 0) <= Number(profileRecords && profileRecords.updatedAt || 0)) return;
      profileRecords = next;
      patchOverviewRaces();
    }, 30000);
  }

  // Ranking rows are rebuilt during live refreshes. Capture at document level so
  // profile buttons keep working regardless of which dashboard container owns them.
  document.addEventListener('click', event => {
    const collectedEl = event.target && event.target.closest ? event.target.closest('a[data-collected-collector]') : null; /* DAMNEDFLOW: chip/pill anchors only - the driver license section opens the DMV list, never the collector garage */
    if (collectedEl && window.WotanBayviewProfilePopup) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      window.WotanBayviewProfilePopup.open(collectedEl.getAttribute('data-collected-collector') || '', { tab: 'garage' });
      return;
    }
    const carText = event.target && event.target.closest ? event.target.closest('.bv-table-car-val,.bv-mob-car,.bv-podium-car-text,.bv-lw-info-val') : null;
    if (carText && window.WotanBayviewProfilePopup) {
      const model = carText.getAttribute('title') || carText.textContent || '';
      if (model.trim()) { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); openCarRanking(model); return; }
    }
    const trigger = event.target && event.target.closest ? event.target.closest('[data-player-profile]') : null;
    if (!trigger || !window.WotanBayviewProfilePopup) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    window.WotanBayviewProfilePopup.open(trigger.getAttribute('data-player-profile') || '');
  }, true);

  const prefetchOnIntent = ev => {
    const el = ev && ev.target && ev.target.closest ? ev.target.closest('[data-player-profile]') : null;
    if (!el) return;
    const nick = el.getAttribute('data-player-profile') || '';
    if (nick) loadFastRecords(nick, false).catch(() => {});
  };
  document.addEventListener('pointerover', prefetchOnIntent, { passive: true });
  document.addEventListener('pointerdown', prefetchOnIntent, { passive: true });
  document.addEventListener('focusin', prefetchOnIntent, { passive: true });

  // Preload all registries & achievement PNG layers immediately so first click renders STATUS + ACHIEVEMENTS + PNGs on frame 1 (0ms).
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    window.setTimeout(() => {
      loadExcommunicado(false).catch(() => {});
      loadContinental(false).catch(() => {});
      loadKhan(false).catch(() => {});
      loadDoom(false).catch(() => {});
      loadPlayerCars(false).catch(() => {});
      loadClaimedDrivers(false).catch(() => {});
      loadAchievements(false).then(data => {
        const defs = (data && Array.isArray(data.definitions)) ? data.definitions : [];
        const keys = [];
        defs.forEach(def => {
          if (!def) return;
          if (def.imageKey) keys.push(def.imageKey);
          if (def.bgImageKey) keys.push(def.bgImageKey);
          if (def.frameImageKey) keys.push(def.frameImageKey);
        });
        for (let i = 0; i < keys.length; i += 12) mediaUrl(keys.slice(i, i + 12)).catch(() => {});
      }).catch(() => {});
    }, 0);
  }

  let autoQueryOpened = false;
  window.WotanBayviewProfilePopup = {
    configure: config => {
      provider = config;
      if (!autoQueryOpened && typeof window !== 'undefined') {
        autoQueryOpened = true;
        try {
          const qpParams = new URLSearchParams(window.location.search);
          const qp = (qpParams.get('player') || '').trim();
          const qTab = (qpParams.get('tab') || '').trim();
          if (qp) window.setTimeout(() => open(qp, qTab ? { tab: qTab } : undefined), 80);
        } catch (_) {}
      }
    },
    open: open,
    renderDoomVaultHtml: renderDoomTabHtml,
    loadDoom: loadDoom,
    isBanned: (name, profile) => Boolean(matchExcommunicado(name, profile)),
    damnedHarvestFor: damnedHarvestFor,
    damnedSoulCard: damnedSoulCard,
    normalizeSoulHarvests: normalizeSoulHarvests,
    collectedStatusFor: collectedStatusFor,
    collectedCarsFor: collectedCarsFor,
    renderFeaturedCars: renderFeaturedCars,
    matchExcommunicado: matchExcommunicado,
  };
})();
