(function () {
  const TRACKER_RAW_BASE = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER';
  // Declared nick aliases (nickalias1): readers merge by canonicalKey;
  // raw tracker/history is never rewritten. Resolver: widgets/nick-alias.js
  const nickAlias = () => (typeof window !== 'undefined' ? window.WotanNickAlias : null);
  const aliasMergeRanking = rows => { const a = nickAlias(); return a ? a.mergeRanking(rows) : rows; };
  const aliasCanonicalName = name => { const a = nickAlias(); return a ? a.canonicalName(name) : String(name || '').trim(); };
  const aliasCanonicalKey = name => { const a = nickAlias(); return a ? a.canonicalKey(name) : String(name || '').trim().toLowerCase(); };
  // Dedicated live-quick worker (own Cloudflare account): race values only.
  // Empty string disables the channel and returns 100% to the GitHub path.
  const LIVE_QUICK_BASE = 'https://wotan-live-quick.cavalariakadosh.workers.dev';
  const DISCORD_REPORT_URL = 'https://discord.com/channels/1568238397317718148/1582110813949264043';
  const PAGE_SIZE = 50;
  const SNAPSHOT_CACHE_KEY = 'bayview-live-last-good-snapshot-v3';
  const OLD_SNAPSHOT_CACHE_KEYS = [
    'bayview-live-last-good-snapshot-v2',
    'bayview-live-last-good-snapshot-v1',
    'bayview-live-last-good-snapshot',
  ];
  const MOBILE_PODIUM_VERTICAL = false; // Toggle mobile Top 3 layout: false = horizontal stacked cards, true = F1 3-column vertical backup
  const CENSORED_LABEL = '\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588 [BANNED]';
  let __bvExcomRules = [];
  let __bvExcomNames = [];

  // RESET AFTER EXCOMMUNICADO (Wotan order, 2026-12-29): Antao returns
  // with 0 wins; his pre-reset best time stays in the country BEST TIMES,
  // marked EXCOMMUNICADO, until new times replace it. Seed mirrors
  // `resets` in /data/excommunicado.json.
  let __bvExcomResets = [];
  const RESET_DRIVERS_SEED = [{
    label: 'Antao', exact: ['Antao', 'antao'], resetAtMs: 1798535982000,
    nationality: 'Ukraine', countryCode: 'ua',
    countryBestTime: { time: '1:07.70', car: 'Toyota Corolla AE86' },
  }];
  function resetDriverForPage(name) {
    const lower = String(name || '').trim().toLowerCase();
    if (!lower) return null;
    for (const r of __bvExcomResets.concat(RESET_DRIVERS_SEED)) {
      if (!r) continue;
      const names = [r.label].concat(Array.isArray(r.exact) ? r.exact : []);
      if (names.some(n => String(n || '').trim().toLowerCase() === lower)) return r;
    }
    return null;
  }

  // bvsmooth2: memoized - render paths call this per archive player
  // (~160k calls per full rerender). Cleared when excom rules refresh.
  const __bvBannedNameCache = new Map();
  function isBannedDriverName(name) {
    const cacheKey = String(name || '').trim().toLowerCase();
    if (__bvBannedNameCache.has(cacheKey)) return __bvBannedNameCache.get(cacheKey);
    const result = isBannedDriverNameUncached(name);
    if (__bvBannedNameCache.size > 40000) __bvBannedNameCache.clear();
    __bvBannedNameCache.set(cacheKey, result);
    return result;
  }
  function isBannedDriverNameUncached(name) {
    const raw = String(name || '').trim();
    if (!raw) return false;
    const lower = raw.toLowerCase();
    if (lower === 'censored' || /\[banned\]/i.test(raw) || raw.includes('\u2588\u2588\u2588\u2588')) return true;
    const popup = typeof window !== 'undefined' ? window.WotanBayviewProfilePopup : null;
    if (popup && typeof popup.isBanned === 'function' && popup.isBanned(raw)) return true;
    for (const nk of __bvExcomNames) {
      if (String(nk || '').trim().toLowerCase() === lower) return true;
    }
    const flat = lower.replace(/[^a-z0-9]+/g, '');
    for (const rule of __bvExcomRules) {
      if (!rule || typeof rule !== 'object') continue;
      if (Array.isArray(rule.exact) && rule.exact.some(ex => String(ex || '').trim().toLowerCase() === lower)) return true;
      const lbl = String(rule.label || '').trim().toLowerCase();
      if (lbl && lbl === lower) return true;
      if (Array.isArray(rule.compound_pairs) && rule.compound_pairs.some(pair => Array.isArray(pair) && pair.length >= 2 && pair.every(tok => {
        const t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        return t && flat.includes(t);
      }))) return true;
    }
    return false;
  }

  // [live-quick-pure:start]
  // Pure helpers for the wotan-live-quick worker state (no DOM, unit-tested
  // by extracting this block in node).
  // Owner phase codes (2026-12-29, literal numbering): 1=WAITING (lineup,
  // no countdown) -> 3=ABOUT TO START (start countdown running) ->
  // 2=RACING (game popup, nobody finished) -> 4=FINISHED/winner loading
  // (>=1 finished, 60s countdown) -> back to 1. Cooldown is 1, no new
  // code. The emitter POSTs only on change (no keepalive); clocks and
  // countdowns are extrapolated here from startsAt/startedAt/finishEndsAt.
  // Worker contract: {type:"state", seq, receivedAt, phase:1|3|2|4,
  //   track, finishedCount, secondsLeft, finishEndsAt, winner, totalRacers,
  //   startsAt, startedAt, cooldownEndsAt, raceId, raceNumber, ...}.
  // Legacy phase strings and status:"standby"|"running" are still accepted
  // during the transition (old emitter until the owner restarts the chat).
  const RACE_PHASES = ['waiting', 'about', 'racing', 'finished', 'cooldown'];
  const PHASE_CODE_LABELS = { 1: 'WAIT', 3: 'WAIT', 2: 'RACE', 4: 'FNSH' };
  function decodePhaseCode(phase) {
    if (phase === 1) return 'waiting';
    if (phase === 3) return 'about';
    if (phase === 2) return 'racing';
    if (phase === 4) return 'finished';
    if (typeof phase === 'string' && RACE_PHASES.includes(phase)) return phase;
    return null;
  }
  function raceNum(v) {
    return Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null;
  }
  function raceCount(v) {
    return Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : null;
  }
  function deriveRacePhase(input, nowMs) {
    const t = input || {};
    const startsAt = raceNum(t.startsAt) || (t.active ? raceNum(t.endsAt) : null);
    const startedAt = raceNum(t.startedAt) || (startsAt && startsAt <= nowMs ? startsAt : null);
    let finishEndsAt = raceNum(t.finishEndsAt);
    const secondsLeft = raceCount(t.secondsLeft);
    if (!finishEndsAt && secondsLeft !== null && raceNum(t.receivedAt || t.updatedAt)) {
      finishEndsAt = Number(t.receivedAt || t.updatedAt) + secondsLeft * 1000;
    }
    const cooldownEndsAt = raceNum(t.cooldownEndsAt);
    const finishedCount = raceCount(t.finishedCount);
    let phase = decodePhaseCode(t.phase);
    if (finishedCount !== null && finishedCount >= 1) phase = 'finished';
    if (!phase) {
      if (finishEndsAt && finishEndsAt > nowMs) phase = 'finished';
      else if (startsAt && startsAt > nowMs) phase = 'about';
      else if (t.status === 'running' || t.active || startedAt) phase = 'racing';
      else if (cooldownEndsAt && cooldownEndsAt > nowMs) phase = 'cooldown';
      else phase = 'waiting';
    }
    // 1 with a future startsAt is really 3 (legacy string / stale code).
    if (phase === 'waiting' && startsAt && startsAt > nowMs) phase = 'about';
    // Local clock transitions between worker messages (250ms hero tick);
    // no POST is needed for these, the anchors carry the time.
    if ((phase === 'waiting' || phase === 'about') && startsAt && startsAt <= nowMs) phase = 'racing';
    if (phase === 'finished' && finishEndsAt && finishEndsAt <= nowMs) phase = 'cooldown';
    if (phase === 'cooldown' && cooldownEndsAt && cooldownEndsAt <= nowMs) phase = 'waiting';
    if (phase === 'cooldown' && startsAt && startsAt > nowMs && (!cooldownEndsAt || startsAt <= cooldownEndsAt)) phase = 'about';
    return { phase, startsAt, startedAt, finishEndsAt, cooldownEndsAt, finishedCount, secondsLeft };
  }
  function mapLiveQuickState(s, nowMs) {
    if (!s || typeof s !== 'object') return null;
    const hasPhase = decodePhaseCode(s.phase) !== null;
    if (!hasPhase && s.status !== 'standby' && s.status !== 'running') return null;
    const receivedAt = raceNum(s.receivedAt) || nowMs;
    const derived = deriveRacePhase(Object.assign({}, s, { receivedAt }), nowMs);
    const winner = (typeof s.winner === 'string' && s.winner.trim()) ? s.winner.trim() : null;
    return {
      // Compatibility fields for existing consumers; display uses phase.
      active: derived.phase === 'racing' || derived.phase === 'finished' ||
        (derived.startsAt !== null && derived.startsAt > nowMs),
      endsAt: derived.startsAt || derived.startedAt || null,
      finishEndsAt: derived.finishEndsAt,
      source: 'live-quick',
      updatedAt: receivedAt,
      receivedAt: receivedAt,
      status: s.status || null,
      phase: derived.phase,
      phaseCode: [1, 3, 2, 4].includes(s.phase) ? s.phase : null,
      track: typeof s.track === 'string' && s.track.trim() ? s.track.trim() : null,
      finishedCount: derived.finishedCount,
      secondsLeft: derived.secondsLeft,
      totalRacers: raceCount(s.totalRacers),
      moreCount: raceCount(s.moreCount),
      cooldownEndsAt: derived.cooldownEndsAt,
      startsAt: derived.startsAt,
      startedAt: derived.startedAt,
      raceEndsAt: raceNum(s.endsAt),
      winner: winner,
      raceId: (typeof s.raceId === 'string' && s.raceId) ? s.raceId : null,
      raceNumber: Number(s.raceNumber) > 0 ? Math.floor(Number(s.raceNumber)) : 0,
      near: Boolean(s.near),
      text: typeof s.text === 'string' ? s.text : '',
      seq: Number.isFinite(Number(s.seq)) ? Number(s.seq) : null,
      heartbeat: Boolean(s.heartbeat),
    };
  }
  function formatRaceClock(ms, floor) {
    const totalSec = Math.max(0, floor ? Math.floor(ms / 1000) : Math.ceil(ms / 1000));
    return String(Math.floor(totalSec / 60)).padStart(2, '0') + ':' + String(totalSec % 60).padStart(2, '0');
  }
  // Hero slots for a phase. ctx: {winnerDeclared, lastFinMs, partialFinishEndsAt}.
  // Owner spec 2026-12-31: right slot is TIME ONLY (never a player nick,
  // track name or racer count). Owner spec 2027-01-01 18:47: status label
  // is ALWAYS max 4 letters -- WAIT (waiting/about), RACE (racing),
  // FNSH (finished/winner declared/cooldown). Internal phases unchanged.
  function raceHeroState(timer, nowMs, ctx) {
    const c = ctx || {};
    const t = Object.assign({}, timer || {});
    if (!raceNum(t.finishEndsAt) && raceNum(c.partialFinishEndsAt) && Number(c.partialFinishEndsAt) > nowMs) {
      t.finishEndsAt = Number(c.partialFinishEndsAt);
      if (raceCount(t.finishedCount) === null) t.finishedCount = 1;
    }
    let d = deriveRacePhase(t, nowMs);
    // GitHub fallback without popup data: a just-finished board race is the
    // cooldown window, then plain WAITING. Never READY/STANDBY.
    if (!timer && raceNum(c.lastFinMs) && nowMs - Number(c.lastFinMs) < 60000) {
      d = Object.assign({}, d, { phase: 'cooldown', cooldownEndsAt: Number(c.lastFinMs) + 60000 });
    }
    const total = raceCount(t.totalRacers);
    if (d.phase === 'waiting' || d.phase === 'about') {
      return { phase: d.phase, leftClass: 'is-countdown',
        leftValue: d.phase === 'about' ? PHASE_CODE_LABELS[3] : PHASE_CODE_LABELS[1],
        rightClass: 'is-idle', rightLabel: '',
        rightValue: d.startsAt && d.startsAt > nowMs ? formatRaceClock(d.startsAt - nowMs) : '--:--',
        finishedCount: d.finishedCount, totalRacers: total };
    }
    if (d.phase === 'racing') {
      const base = d.startedAt || d.startsAt;
      return { phase: d.phase, leftClass: 'is-racing', leftValue: 'RACE',
        rightClass: 'is-running', rightLabel: '',
        rightValue: base ? '+' + formatRaceClock(nowMs - base, true) : '+00:00',
        finishedCount: d.finishedCount, totalRacers: total };
    }
    if (d.phase === 'finished') {
      const leftMs = d.finishEndsAt ? d.finishEndsAt - nowMs
        : (d.secondsLeft !== null ? d.secondsLeft * 1000 : 60000);
      // WINNER DECLARED only on a real trigger: caller confirms the board
      // already holds this race final with a winner. Countdown is a pure
      // function of finishEndsAt; no nick ever enters this pill.
      return { phase: d.phase, leftClass: 'is-finishing',
        leftValue: 'FNSH',
        rightClass: 'is-finishing', rightLabel: '',
        rightValue: formatRaceClock(leftMs) + ' LEFT',
        finishedCount: d.finishedCount, totalRacers: total };
    }
    const cdTarget = d.cooldownEndsAt || d.startsAt;
    // Cooldown is the post-countdown slot (finished -> finishEndsAt passed):
    // that transition is the WINNER DECLARED trigger, right slot stays time.
    return { phase: 'cooldown', leftClass: 'is-done', leftValue: 'FNSH',
      rightClass: 'is-idle', rightLabel: '',
      rightValue: cdTarget && cdTarget > nowMs ? formatRaceClock(cdTarget - nowMs) : '--:--',
      finishedCount: d.finishedCount, totalRacers: total };
  }
  // Grid totals: players received may be capped upstream (25 today) while the
  // game table says e.g. 24 shown + "14 more" = 38, up to ~100 racers.
  function raceGridSummary(race) {
    const players = race && Array.isArray(race.players) ? race.players : [];
    const shown = players.length;
    const total = Math.max(shown,
      raceCount(race && race.totalRacers) || 0,
      raceCount(race && race.totalRows) || 0,
      shown + (raceCount(race && race.moreCount) || 0));
    return { shown, total, more: Math.max(0, total - shown) };
  }

  // Winner is only NEW when the board has not counted that race yet
  // (raceNumber > board totalRaces) or, without a usable raceNumber/board,
  // when raceId changed since page load. A race the board already counted
  // is never new, even if raceId changed after load.
  function isLiveQuickWinnerNew(mapped, boardTotalRaces, raceIdChanged) {
    if (!mapped || !mapped.winner) return false;
    const raceNum2 = Number(mapped.raceNumber || 0);
    const board = Number(boardTotalRaces || 0);
    if (raceNum2 > 0 && board > 0) return raceNum2 > board;
    return Boolean(raceIdChanged);
  }

  // Seq guard: accept newer seq; accept lower seq only with a newer
  // receivedAt (worker redeploy resets seq).
  function acceptLiveQuickSeq(s, lastSeq, lastReceivedAt) {
    if (!s || !Number.isFinite(Number(s.seq)) || !Number.isFinite(Number(s.receivedAt))) return false;
    if (Number(s.seq) > Number(lastSeq)) return true;
    return Number(s.receivedAt) > Number(lastReceivedAt);
  }
  // [live-quick-pure:end]

  function getDiscordServerUrl() {
    const cfg = window.WOTAN_CONFIG || {};
    const soc = Array.isArray(cfg.SOCIALS) ? cfg.SOCIALS.find(s => s && s.key === 'discord') : null;
    return (soc && soc.url) || 'https://discord.gg/exwPFsSKb';
  }

  function getAppsScriptUrl() {
    const cfg = window.WOTAN_CONFIG || {};
    return String(cfg.APPS_SCRIPT_URL || '').trim();
  }

  function resolveFlagCode(countryName, explicitCode) {
    if (explicitCode && /^[a-z]{2}$/i.test(String(explicitCode).trim())) {
      return String(explicitCode).trim().toLowerCase();
    }
    if (window.WotanApp && typeof window.WotanApp.resolveCountryCode === 'function') {
      return window.WotanApp.resolveCountryCode(countryName);
    }
    const cfg = window.WOTAN_CONFIG || {};
    const needle = String(countryName || '').trim().toLowerCase();
    const list = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
    const hit = list.find(c => c && String(c.name || '').trim().toLowerCase() === needle);
    return hit && hit.code ? String(hit.code).toLowerCase() : '';
  }

  function renderFlagBadgeHtml(countryName, explicitCode) {
    const code = resolveFlagCode(countryName, explicitCode);
    const label = esc(countryName || code.toUpperCase() || '?');
    if (code) {
      return `<span class="flag-dot-wrap" title="${label}"><img class="flag-dot-img" src="https://flagcdn.com/w40/${esc(code)}.png" alt="${label}" loading="lazy" onerror="var fb=this.nextElementSibling;if(fb)fb.style.display='inline-flex';this.remove();"><span class="flag-dot-fallback" style="display:none">${esc(code.toUpperCase())}</span></span>`;
    }
    return '';
  }

  // Animated flag backdrop for the LAST WINNER podium cards: the flag
  // fills the card behind a dark gradient fade, drifting like cloth.
  // Verified seal: site-registered profile WITH Discord link
  // (linked discordId, or registered via Discord).
  // Verified seal: ONLY drivers registered on the site AND present in the
  // Wotan_Race Discord server (cross-checked 2026-12-27, 23 drivers).
  // Seed list; the worker auto-link sweep (every 15 min) adds new
  // site+Discord drivers and this page merges the live list on load.
  // DIAMOND RULE: seal ONLY for Discord member + real site account
  // (login/password). Verified list (Discord) intersected with claimed
  // site accounts. Kireee-type (Discord only, no site account) = VISA, no seal.
  const VERIFIED_DRIVERS = new Set(['1nfernal','_mono','_toxicvenom_','ali_reigns','amroo_9','anxietyandyou','driffer','el_yahir','firebitek','flyzzz','fsavage972','gimjeongeun','hisokarb','hitoribocchi','itzlordbull','j0gr','jayctrs','kailee','kaishir0u','kh0nshu','kicr3b0s','kire','kix_34','metelow','mrrebel','nastyanismo','negggyyy','nocci_magadavo','noi','santana','scandalouz','scharnhorst','sealicuh','shakespear','skadi','suzuna tsuzuri','toninot','u2br-jackson','wangan_emperor','wotan_race','zinci']);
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
  const VERIFIED_CACHE_KEY = 'wotan_bv_verified_drivers_v1';
  try {
    const cachedVerified = JSON.parse(localStorage.getItem(VERIFIED_CACHE_KEY) || 'null');
    if (Array.isArray(cachedVerified)) cachedVerified.forEach(n => { const k = badgeKeepKey(n); if (k) VERIFIED_DRIVERS.add(k); });
  } catch (_) {}
  function saveVerifiedCache() {
    try { if (VERIFIED_DRIVERS.size) localStorage.setItem(VERIFIED_CACHE_KEY, JSON.stringify(Array.from(VERIFIED_DRIVERS))); } catch (_) {}
  }
  const apiBase = String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();

  /* MAIN-WINS-TRANSFER:BEGIN
     Soul harvest trophy transfer on the MAIN WINS column (owner order
     2026-12-30): the collector gains the victim frozen trophies, the
     victim loses them (Kireee 777+427=1204, Animosity- max(0,427-427)=0).
     Display-only overlay: ranking rows / overall.json / snapshot cache are
     never mutated, so re-rendering or re-reading can never double-count.
     Authoritative amount comes from the recorded harvest (backend
     getSoulCollectorState harvests[]), but that call measured ~21s and a
     first visit (no localStorage cache) rendered raw wins until it landed
     (owner print 2026-12-30 04:07: Kireee 777 / Animosity- 427).
     Fix (mainwins2): seed synchronously from the overall.json already
     fetched in fetchSnapshot, before render. overall doomCurse.harvest
     {cycle, collector, target} carries no amount; the frozen amount is
     the victim row wins - doomSeasonWins (427-0=427; post-collect wins
     raise both, so 430-3 stays 427), seeded only when harvest exists and
     amount > 0. Backend refresh stays authoritative: base harvests are
     applied first and deduped by cycle+collector+target, so the backend
     entry overwrites the seed for the same harvest and never sums with
     it; the seed only fills a harvest the backend has not delivered yet.
     Victim wins after the collect count again: 430 raw wins -> 3
     displayed. DOOM column untouched. WIN % is a statistic and never
     uses the overlay (owner rule 2026-12-30): Kireee shows 1204 WINS
     with WIN % from his 777 real wins, Animosity- shows 0 with WIN %
     from her 427 real wins. */
  let soulMainWinsAdjust = {};
  let soulHarvestBase = [];    // localStorage cache, then backend harvests
  let soulSeedHarvest = null;  // synchronous seed from overall doomCurse
  let soulCollectedBy = {};
  function soulHarvestAmount(h) {
    if (!h) return 0;
    const fields = ['trophiesAbsorbed', 'absorbedTrophies', 'targetTrophies',
                    'targetWins', 'targetDoomSeasonWins'];
    for (const f of fields) {
      const n = Number(h[f]);
      if (Number.isFinite(n) && n > 0) return Math.floor(n);
    }
    return 0;
  }
  function soulHarvestKey(h) {
    if (!h) return '';
    const ck = String(h.collectorKey || h.collector || '').trim().toLowerCase();
    const tk = String(h.targetKey || h.target || '').trim().toLowerCase();
    if (!ck || !tk || ck === tk) return '';
    return String(h.cycle) + '|' + ck + '|' + tk;
  }
  function soulMainWinsAdjustFrom(harvests) {
    const out = {};
    const seen = {};
    (Array.isArray(harvests) ? harvests : []).forEach(h => {
      if (!h) return;
      const ck = String(h.collectorKey || h.collector || '').trim().toLowerCase();
      const tk = String(h.targetKey || h.target || '').trim().toLowerCase();
      const dedupe = soulHarvestKey(h);
      if (!dedupe || seen[dedupe]) return;
      seen[dedupe] = true;
      const amount = soulHarvestAmount(h);
      if (!amount) return;
      out[ck] = (out[ck] || 0) + amount;
      out[tk] = (out[tk] || 0) - amount;
    });
    return out;
  }
  function displayMainWins(player, adjust) {
    if (!player) return 0;
    const raw = Math.max(0, Number(player.wins || 0));
    if (player.winsEffective === true) return Math.floor(raw);
    const key = String(player.winner || player.nickname || '').trim().toLowerCase();
    const delta = Number(((adjust || soulMainWinsAdjust) || {})[key] || 0);
    return Math.max(0, Math.floor(raw + delta));
  }
  /* DOOM-COLUMN-KIREE-FX (owner order 2026-12-30): the DOOM event is
     closed once a soul harvest exists for the CURRENT 10,000-race cycle
     (backend getSoulCollectorState harvests[] and/or overall.json
     doomCurse {eventOpen:false, harvest:{collector}}). While closed and
     totalRaces < cycle end (10,000 in cycle 1) the TOTAL RANKING has no
     DOOM column and the collector name carries green particles + skull.
     At the cycle reset (>= cycle end / next cycle) both switch off by
     themselves and the DOOM column returns for the new season.
     WIN % is real wins only: the harvest transfer never inflates it
     (Kireee WINS 1204 displayed, WIN % on his real 777; the victim keeps
     her real 427 in WIN % while WINS shows 0). */
  let soulHarvestRecords = [];
  function soulHarvestRecordsFrom(harvests) {
    const out = [];
    const seen = {};
    (Array.isArray(harvests) ? harvests : []).forEach(h => {
      if (!h) return;
      const collector = String(h.collector || '').trim();
      const ck = String(h.collectorKey || collector).trim().toLowerCase();
      const tk = String(h.targetKey || h.target || '').trim().toLowerCase();
      if (!ck) return;
      const dedupe = String(h.cycle) + '|' + ck + '|' + tk;
      if (seen[dedupe]) return;
      seen[dedupe] = true;
      out.push({ collector: collector || ck, collectorKey: ck,
                 targetKey: tk, cycle: Number(h.cycle) || 0,
                 totalRacesAtCollect: Math.max(0, Number(h.totalRacesAtCollect || h.collectRace || 0)) });
    });
    return out;
  }
  function realMainWins(player, adjust) {
    if (!player) return 0;
    const raw = Math.max(0, Number(player.wins || 0));
    if (player.winsEffective !== true) return Math.floor(raw);
    const key = String(player.winner || player.nickname || '').trim().toLowerCase();
    const delta = Number(((adjust || soulMainWinsAdjust) || {})[key] || 0);
    return Math.max(0, Math.floor(raw - delta));
  }
  function soulEventState(dataObj, records) {
    const d = dataObj || {};
    const totalRaces = Math.max(0, Number(d.totalRaces || 0));
    const cycleSize = Math.max(100, Number(d.doomCycleSize || 10000));
    const cycleNum = Math.max(1, Number(d.doomCycleNumber ||
      (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const cycleEnd = Math.max(cycleSize,
      Number(d.doomCycleEndRace || 0) || cycleNum * cycleSize);
    const candidates = [];
    const curse = d.doomCurse;
    if (curse && typeof curse === 'object') {
      const h = curse.harvest;
      if (h && (h.collector || h.collectorKey)) {
        candidates.push({ collector: String(h.collector || '').trim(),
          collectorKey: String(h.collectorKey || h.collector || '').trim().toLowerCase(),
          cycle: Number(h.cycle || curse.cycle) || 0 });
      } else if (curse.eventOpen === false && Array.isArray(curse.awakened)) {
        const sac = curse.awakened.find(a => a && a.sacrificed && a.nickname);
        if (sac) candidates.push({ collector: String(sac.nickname).trim(),
          collectorKey: String(sac.nickname).trim().toLowerCase(),
          cycle: Number(curse.cycle) || 0 });
      }
    }
    (Array.isArray(records) ? records : soulHarvestRecords)
      .forEach(r => { if (r && r.collectorKey) candidates.push(r); });
    const current = candidates.find(c => !c.cycle || c.cycle === cycleNum) || null;
    const closed = Boolean(current) && (totalRaces === 0 || totalRaces < cycleEnd);
    return { closed: closed,
             collector: closed ? (current.collector || current.collectorKey) : '',
             collectorKey: closed ? current.collectorKey : '',
             cycle: cycleNum, cycleEnd: cycleEnd, totalRaces: totalRaces };
  }
  function isSoulCollectorName(name, soulState) {
    return Boolean(soulState && soulState.closed && soulState.collectorKey &&
      String(name || '').trim().toLowerCase() === soulState.collectorKey);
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
  function applyDoomFrozen(name, liveWins, event, races, lastRaceNumber, precomputed) {
    if (!event) return null;
    const key = String(name || '').trim().toLowerCase();
    const store = doomFrozenStoreRead();
    let result;
    if (precomputed && precomputed.postWinsByName && event.closed && event.collectRace > 0) {
      // Same math as doomFrozenWins with the ctx-precomputed counts.
      const live = Math.max(0, Math.floor(Number(liveWins) || 0));
      const stored = store[key];
      const storedOk = Boolean(stored && Number(stored.cycle) === event.cycle &&
        Number(stored.collectRace) === event.collectRace &&
        Number.isFinite(Number(stored.value)));
      const postWins = precomputed.postWinsByName.get(key) || 0;
      const last = Math.floor(Number(lastRaceNumber) || 0);
      const exact = precomputed.minRaceNum <= event.collectRace || (last > 0 && last <= event.collectRace);
      result = (!exact && storedOk)
        ? { value: Math.min(live, Math.max(0, Math.floor(Number(stored.value)))),
            exact: false, stored: true, pending: false, postWins }
        : { value: Math.max(0, Math.min(live, live - postWins)),
            exact, stored: false, pending: false, postWins };
    } else {
      result = doomFrozenWins(name, liveWins, event, races, lastRaceNumber, store[key]);
    }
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
  function rankByDisplayMainWins(list, adjust) {
    return (Array.isArray(list) ? list.slice() : [])
      .sort((a, b) => (displayMainWins(b, adjust) - displayMainWins(a, adjust)) ||
        (Number(a.rank || 9999) - Number(b.rank || 9999)))
      .map((player, index) => ({ ...player, rank: index + 1 }));
  }
  function applySoulHarvests() {
    // Base first: the cache/backend entry wins the cycle+collector+target
    // dedupe, the overall seed only fills a harvest not delivered yet.
    // One pool feeds wins adjust, collector records and COLLECTED chip,
    // so a first visit (seed only) already shows all three.
    const pool = [].concat(soulHarvestBase,
      soulSeedHarvest ? [soulSeedHarvest] : []);
    const next = soulMainWinsAdjustFrom(pool);
    const nextRecords = soulHarvestRecordsFrom(pool);
    const nextCollected = soulCollectedFrom(pool);
    const changed = JSON.stringify(next) !== JSON.stringify(soulMainWinsAdjust) ||
      JSON.stringify(nextRecords) !== JSON.stringify(soulHarvestRecords) ||
      JSON.stringify(nextCollected) !== JSON.stringify(soulCollectedBy);
    soulMainWinsAdjust = next;
    soulHarvestRecords = nextRecords;
    soulCollectedBy = nextCollected;
    return changed;
  }
  /* COLLECTED status on the TOTAL RANKING (owner order 2026-12-30): the
     table has no status column, so the harvested victim carries a
     COLLECTED chip in her driver cell; clicking it opens the collector
     profile on the GARAGE tab (player-profile.js handles the click,
     href is the fallback). Latest cycle wins; excommunicado overrides. */
  function soulCollectedFrom(harvests) {
    const out = {};
    (Array.isArray(harvests) ? harvests : []).forEach(h => {
      if (!h) return;
      const collector = String(h.collectorDisplay || h.collector || '').trim();
      const target = String(h.targetDisplay || h.target || '').trim();
      if (!collector || !target || collector.toLowerCase() === target.toLowerCase()) return;
      const cycle = Number(h.cycle) > 0 ? Math.floor(Number(h.cycle)) : 1;
      const key = target.toLowerCase();
      if (!out[key] || cycle >= out[key].cycle) out[key] = { collector, cycle };
    });
    return out;
  }
  function collectedCollectorFor(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return '';
    if (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(name)) return '';
    const hit = soulCollectedBy[key];
    return hit ? hit.collector : '';
  }
  function collectedChipHtml(name) {
    const collector = collectedCollectorFor(name);
    if (!collector) return '';
    const prefix = (window.WotanApp && typeof window.WotanApp.getRootPrefix === 'function' && window.WotanApp.getRootPrefix()) || '../';
    const href = prefix + 'bv/profiles/?player=' + encodeURIComponent(collector) + '&tab=garage';
    return `<a class="bv-collected-chip" data-collected-collector="${esc(collector)}" href="${esc(href)}" title="Collected by ${esc(collector)}. Open ${esc(collector)} garage">COLLECTED</a>`;
  }
  function setSoulHarvests(harvests) {
    soulHarvestBase = Array.isArray(harvests) ? harvests.slice() : [];
    return applySoulHarvests();
  }
  function seedSoulHarvestFromOverall(overall) {
    if (!overall || !overall.doomCurse || typeof overall.doomCurse !== 'object') return false;
    const harvest = overall.doomCurse.harvest;
    if (!harvest || typeof harvest !== 'object') {
      if (!soulSeedHarvest) return false;
      soulSeedHarvest = null;
      return applySoulHarvests();
    }
    const collector = String(harvest.collector || '').trim();
    const target = String(harvest.target || '').trim();
    if (!collector || !target || collector.toLowerCase() === target.toLowerCase()) return false;
    const cycle = harvest.cycle != null ? harvest.cycle
      : (overall.doomCurse.cycle != null ? overall.doomCurse.cycle : overall.doomCycleNumber);
    const ranking = Array.isArray(overall.ranking) ? overall.ranking : [];
    const row = ranking.find(player => player &&
      String(player.winner || player.nickname || '').trim().toLowerCase() === target.toLowerCase());
    if (!row || row.doomSeasonWins == null || !Number.isFinite(Number(row.doomSeasonWins))) return false;
    const amount = Math.floor(Number(row.wins || 0) - Number(row.doomSeasonWins || 0));
    if (!(amount > 0)) {
      if (soulSeedHarvest &&
          soulHarvestKey(soulSeedHarvest) === soulHarvestKey({ cycle, collector, target })) {
        soulSeedHarvest = null;
        return applySoulHarvests();
      }
      return false;
    }
    const seed = { cycle, collector, target, targetWins: amount, seededFromOverall: true,
                   totalRacesAtCollect: Math.max(0, Number(harvest.totalRacesAtCollect || 0)) };
    if (soulSeedHarvest && soulHarvestKey(soulSeedHarvest) === soulHarvestKey(seed) &&
        soulHarvestAmount(soulSeedHarvest) === amount) return false;
    soulSeedHarvest = seed;
    return applySoulHarvests();
  }
  /* MAIN-WINS-TRANSFER:END */
  const SOUL_HARVESTS_CACHE_KEY = 'bv-soul-harvests-v1';
  try {
    const cachedHarvests = JSON.parse(localStorage.getItem(SOUL_HARVESTS_CACHE_KEY) || 'null');
    if (Array.isArray(cachedHarvests)) setSoulHarvests(cachedHarvests);
  } catch (_) {}
  function refreshSoulMainWins(onChange) {
    const post = window.WotanApp && window.WotanApp.apiPostAction;
    if (typeof post !== 'function') return;
    post({ action: 'getSoulCollectorState' }).then(state => {
      if (!state || state.ok === false) return;
      const harvests = [].concat(
        Array.isArray(state.harvests) ? state.harvests : [],
        state.harvestThisCycle ? [state.harvestThisCycle] : [],
        (!Array.isArray(state.harvests) && state.harvest) ? [state.harvest] : []);
      try { localStorage.setItem(SOUL_HARVESTS_CACHE_KEY, JSON.stringify(harvests)); } catch (_) {}
      if (setSoulHarvests(harvests) && typeof onChange === 'function') onChange();
    }).catch(() => {});
  }
  // vital1: claimedDrivers (Apps Script, ~8.7s) was fired twice at load
  // (here + player-profile) and gated the fast verified merge behind
  // it. Now: ONE shared call for the whole page, localStorage TTL
  // 5min (fresh cache = zero calls), union-only merge, and the
  // verified list merges as soon as it lands. Seed+cache paint seals
  // on frame one; a fresh claim appears on the next TTL refresh.
  const CLAIMED_CACHE_KEY = 'bv-claimed-drivers-v1';
  const CLAIMED_TTL_MS = 5 * 60 * 1000;
  let claimedSharedPromise = null;
  function loadClaimedShared(forceFresh) {
    if (claimedSharedPromise && !forceFresh) return claimedSharedPromise;
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CLAIMED_CACHE_KEY) || 'null'); } catch (_) {}
    const cachedList = cached && Array.isArray(cached.claimed) ? cached.claimed : null;
    if (!forceFresh && cachedList && Date.now() - Number(cached.at || 0) < CLAIMED_TTL_MS) {
      return Promise.resolve(cachedList);
    }
    if (!apiBase) return Promise.resolve(cachedList || []);
    claimedSharedPromise = fetch(apiBase + '?action=claimedDrivers' + (forceFresh ? '&_=' + Date.now() : ''))
      .then(r => (r.ok ? r.json() : null))
      .then(cl => {
        claimedSharedPromise = null;
        if (cl && Array.isArray(cl.claimed)) {
          // Cache/return the fresh list verbatim (never cached union
          // fresh): an unclaim/removal must propagate once the TTL
          // expires. Partial protection lives in the union-only
          // VERIFIED_DRIVERS merge for this session; a failed/empty
          // answer still falls back to the cached last-good below.
          try { localStorage.setItem(CLAIMED_CACHE_KEY, JSON.stringify({ at: Date.now(), claimed: cl.claimed })); } catch (_) {}
          return cl.claimed;
        }
        return cachedList || [];
      })
      .catch(() => { claimedSharedPromise = null; return cachedList || []; });
    return claimedSharedPromise;
  }
  window.WotanClaimedShared = { load: loadClaimedShared };
  let verifiedNamesCache = null;
  function applyVerifiedMerge() {
    if (!verifiedNamesCache) return;
    loadClaimedShared(false).then(claimed => {
      if (!Array.isArray(claimed) || !claimed.length) return;
      mergeVerifiedNames(VERIFIED_DRIVERS,
        nickAlias() ? nickAlias().mergeNameList(verifiedNamesCache) : verifiedNamesCache,
        nickAlias() ? nickAlias().mergeNameList(claimed) : claimed)
        .forEach(k => VERIFIED_DRIVERS.add(k));
      saveVerifiedCache();
      document.dispatchEvent(new CustomEvent('wotan-verified-loaded'));
    }).catch(() => {});
  }
  fetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers')
    .then(r => (r.ok ? r.json() : null)).catch(() => null)
    .then(ver => {
      if (!ver || !Array.isArray(ver.nicknames)) return;
      verifiedNamesCache = ver.nicknames;
      applyVerifiedMerge();
    }).catch(() => {});
  function isVerifiedDriver(prof, name) {
    const nick = String((prof && prof.nickname) || name || '').trim();
    if (!nick) return false;
    if (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick)) return false;
    return VERIFIED_DRIVERS.has(nick.toLowerCase());
  }
  function verifiedSealHtml(prof, name) {
    // All driver badges (Verified/Diamond, internal Not Verified,
    // Continental, Twitch, Liga Clandestina) — see widgets/badges.js.
    // The seal keys off the nickname, never off the profile record
    // existing: a partial profiles source (prof === null) must not
    // make a known seal disappear (badgekeep1).
    const nick = String((prof && prof.nickname) || name || '').trim();
    if (!nick || !window.WotanBadges) return '';
    return window.WotanBadges.htmlFor(nick, { verified: isVerifiedDriver(prof, nick) });
  }


  function flagBackdropHtml(countryName, explicitCode) {
    const code = resolveFlagCode(countryName, explicitCode);
    if (!code) return '';
    return `<span class="bv-flag-wave" aria-hidden="true" style="--bv-flag:url('https://flagcdn.com/w640/${esc(code)}.png')"><span class="bv-flag-wave-img"></span><span class="bv-flag-wave-shade"></span></span>`;
  }

  function normalizeCountryName(countryName, explicitCode) {
    const raw = String(countryName || '').trim();
    if (!raw) return '';
    const cfg = window.WOTAN_CONFIG || {};
    const countries = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
    let code = String(explicitCode || '').trim().toLowerCase();
    if (!code) {
      const aliases = cfg.COUNTRY_ALIASES || {};
      code = String(aliases[raw.toLowerCase()] || '').trim().toLowerCase();
    }
    if (!code && ['turquia', 'turquía', 'türkiye', 'turkiye'].includes(raw.toLowerCase())) code = 'tr';
    const canonical = countries.find(country => country && String(country.code || '').trim().toLowerCase() === code);
    return canonical && canonical.name ? String(canonical.name) : raw;
  }

  function formatBanAlertMessage(alert) {
    if (!alert || !alert.active) return '';
    const raw = String(alert.message || '').trim();
    const mult = Math.max(0, Number(alert.goldSkullMultiplier) || 0);
    const promoted = Boolean(alert.promotedWinner) || /Clean winner promoted/i.test(raw);
    const suffix = promoted ? ' Clean winner promoted.' : '';
    if (!raw || /Cheater detected|under Continental Rules/i.test(raw)) {
      if (/retroactive/i.test(raw) && mult <= 0) {
        return 'An Excommunicado cheater has been banned by Wotan Race — retroactive silver and bronze skulls were awarded to clean finishers.' + suffix;
      }
      const mText = mult || Number((raw.match(/(\d+)\s+gold/i) || [])[1]) || 1;
      const goal = mText > 1 ? 'to earn ' + mText + 'x golden skulls' : 'and earn golden skulls';
      return 'ALERT: An Excommunicado cheater is playing on the highway right now! Beat the Excommunicado ' + goal + ' — claim it on WotanRace.org. Continental Rules apply.' + suffix;
    }
    return raw;
  }

  function expandBanAlertV2(compact) {
    if (!compact) return null;
    if (!Array.isArray(compact)) return compact;
    const pw = Boolean(compact[2]);
    return {
      active: true,
      disqualifiedCount: Number(compact[0]) || 0,
      disqualifiedPositions: Array.isArray(compact[1]) ? compact[1] : [],
      promotedWinner: pw,
      promotedTop3Positions: Array.isArray(compact[3]) ? compact[3] : [],
      message: 'ALERT: An Excommunicado cheater is playing on the highway right now! Beat the Excommunicado and earn golden skulls — claim it on WotanRace.org. Continental Rules apply.'
    };
  }

  function expandRaceV2(rec, drivers) {
    if (!Array.isArray(rec)) return rec;
    const rnum = Number(rec[0]) || 0;
    const rid = String(rec[1] || '');
    const tsMs = Number(rec[2]) || 0;
    const wIdx = rec[3] != null ? Number(rec[3]) : -1;
    let winner = wIdx >= 0 && wIdx < drivers.length ? drivers[wIdx] : '';
    let wt = String(rec[4] || '');
    let wp = Number(rec[5]) || 0;
    const kind = rec[6] || 'Highway Race';
    const where = rec[7] || 'Bayview Highway';
    const flags = rec.length > 8 ? Number(rec[8]) : 1;
    const stateMap = ['finished', 'racing', 'dnf', 'dq'];
    const rawPlayers = Array.isArray(rec[9]) ? rec[9] : [];
    let players = rawPlayers.map(p => {
      const dIdx = p[1] != null ? Number(p[1]) : -1;
      const pFlags = p.length > 4 ? (Number(p[4]) || 0) : 0;
      const stCode = pFlags & 3;
      const censored = Boolean(pFlags & 4);
      const promoted = Boolean(pFlags & 8);
      const silverSkull = Boolean(pFlags & 16);
      const goldSkull = Boolean(pFlags & 32);
      const bronzeSkull = Boolean(pFlags & 64);
      const payInt = p.length > 3 ? (Number(p[3]) || 0) : 0;
      const row = {
        pos: String(p[0] != null ? p[0] : ''),
        name: dIdx >= 0 && dIdx < drivers.length ? drivers[dIdx] : '',
        time: String(p[2] != null ? p[2] : ''),
        pay: payInt > 0 ? ('$' + payInt.toLocaleString('en-US')) : '',
        state: stateMap[stCode] || 'finished'
      };
      if (censored) {
        row.censored = true;
        row.banned = true;
      }
      if (promoted) row.promotedFromBan = true;
      if (silverSkull) row.silverSkullEarned = true;
      if (goldSkull) row.goldSkullEarned = true;
      if (bronzeSkull) row.bronzeSkullEarned = true;
      if (p.length > 5 && p[5]) row.gap = String(p[5]);
      if (p.length > 7 && p[7]) row.car = String(p[7]);
      return row;
    });
    const bannedRows = players.filter(player => player.banned || player.censored);
    const winnerWasBanned = /\\[BANNED\\]/i.test(String(winner || '')) || bannedRows.some(player => player.name === winner || Number(player.pos) === 1);
    if (winnerWasBanned) {
      const cleanFinishers = players
        .filter(player => !player.banned && !player.censored && player.state === 'finished' && /^\\d+$/.test(String(player.pos)))
        .sort((a, b) => Number(a.pos) - Number(b.pos));
      const promoted = cleanFinishers[0];
      if (promoted) {
        cleanFinishers.forEach((player, index) => { player.pos = String(index + 1); });
        promoted.promotedFromBan = true;
        winner = promoted.name;
        wt = String(promoted.time || wt);
        wp = Number(String(promoted.pay || '').replace(/[^0-9.-]/g, '')) || wp;
        players = players.filter(player => !bannedRows.includes(player));
      }
    }
    const out = {
      id: rid,
      raceNumber: rnum,
      finishedAt: tsMs,
      updatedAt: tsMs,
      kind: kind,
      where: where,
      winner: winner,
      winnerTime: wt,
      winnerPrize: wp > 0 ? ('$' + wp.toLocaleString('en-US')) : '',
      final: Boolean(flags & 1),
      // Full grid size from the game table ("N more" included); players[]
      // may still be capped upstream, so total can exceed players.length.
      totalRacers: Math.max(players.length, Number(rec[11]) || 0,
        players.length + (Number(rec[12]) || 0)),
      moreCount: Math.max(0, Number(rec[12]) || 0),
      totalRows: Math.max(players.length, Number(rec[11]) || 0,
        players.length + (Number(rec[12]) || 0)),
      players: players
    };
    if (rec.length > 10 && rec[10]) {
      out.banAlert = expandBanAlertV2(rec[10]);
    }
    return out;
  }

  function hydrateBoardPayload(raw) {
    if (!raw || typeof raw !== 'object') return raw;
    if (raw.v !== 2) return raw;
    const drivers = Array.isArray(raw.d) ? raw.d : [];
    const races = (Array.isArray(raw.r) ? raw.r : []).map(rec => expandRaceV2(rec, drivers));
    const lastRace = raw.lr ? expandRaceV2(raw.lr, drivers) : (races[0] || null);
    const ranking = (Array.isArray(raw.rk) ? raw.rk : []).map((row, idx) => {
      const dIdx = Number(row[0]);
      const tsMs = Number(row[2]) || 0;
      const prizeVal = Number(row[4]) || 0;
      const hasDoomVal = row.length > 7 && row[7] !== null && row[7] !== undefined && Number.isFinite(Number(row[7]));
      return {
        rank: idx + 1,
        winner: dIdx >= 0 && dIdx < drivers.length ? drivers[dIdx] : '',
        wins: Number(row[1]) || 0,
        doomSeasonWins: hasDoomVal ? Math.max(0, Number(row[7])) : null,
        lastAt: tsMs,
        bestTime: String(row[3] || ''),
        totalPrizeValue: prizeVal,
        totalPrize: prizeVal > 0 ? formatMoney(prizeVal) : '0$',
        lastRaceNumber: Number(row[5]) || 0,
        lastRaceId: String(row[6] || '')
      };
    });
    const uMs = Number(raw.u) || Date.now();
    return {
      updatedAt: raw.updatedAt || new Date(uMs).toISOString(),
      revision: Number(raw.revision) || 0,
      totalRaces: Number.isFinite(raw.n) ? raw.n : races.length,
      uniqueWinners: Number.isFinite(raw.uw) ? raw.uw : ranking.length,
      uniquePlayers: Number.isFinite(raw.up) ? raw.up : 0,
      doomCycleNumber: raw.dc != null ? Number(raw.dc) : undefined,
      doomCycleSize: raw.dcs != null ? Number(raw.dcs) : undefined,
      doomCycleStartRace: raw.dcst != null ? Number(raw.dcst) : undefined,
      doomCycleEndRace: raw.dcen != null ? Number(raw.dcen) : undefined,
      doomTriggerWins: raw.dtw != null ? Number(raw.dtw) : undefined,
      doomCurse: (raw.doomCurse && typeof raw.doomCurse === 'object') ? raw.doomCurse : undefined,
      lastRace: lastRace,
      ranking: ranking,
      races: races
    };
  }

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

  const CAR_SHORT_MAP = {
    'acura integra type r': 'Integra R',
    'acura integra type-r': 'Integra R',
    'acura rsx': 'RSX-S',
    'acura rsx type s': 'RSX-S',
    'acura rsx type-s': 'RSX-S',
    'audi a3': 'Audi A3',
    'audi a3 3.2 quattro': 'Audi A3',
    'audi tt': 'Audi TT',
    'audi tt 3.2 quattro': 'Audi TT',
    'cadillac escalade': 'Escalade',
    'dodge neon': 'Neon',
    'ford focus': 'Focus ZX3',
    'ford focus zx3': 'Focus ZX3',
    'ford mustang gt': 'Mustang GT',
    'honda civic': 'Civic Si',
    'honda civic si': 'Civic Si',
    'honda s2000': 'S2000',
    'hummer h2': 'Hummer H2',
    'hyundai tiburon': 'Tiburon GT',
    'hyundai tiburon gt': 'Tiburon GT',
    'infiniti g35': 'G35',
    'lexus is 300': 'IS300',
    'lexus is300': 'IS300',
    'lincoln navigator': 'Navigator',
    'mazda mx-5': 'Miata',
    'mazda mx-5 miata': 'Miata',
    'mazda rx-7': 'RX-7',
    'mazda rx-8': 'RX-8',
    'mitsubishi 3000gt': '3000GT',
    'mitsubishi 3000gt vr-4': '3000GT',
    'mitsubishi eclipse': 'Eclipse GSX',
    'mitsubishi eclipse gsx': 'Eclipse GSX',
    'mitsubishi lancer es': 'Lancer ES',
    'mitsubishi lancer evolution viii': 'Evo VIII',
    'nissan 240sx': '240SX',
    'nissan 350z': '350Z',
    'nissan sentra': 'Sentra SE-R',
    'nissan sentra se-r spec v': 'Sentra SE-R',
    'nissan sentra se-r spec-v': 'Sentra SE-R',
    'nissan skyline': 'Skyline R34',
    'nissan skyline gt-r': 'Skyline R34',
    'nissan skyline gt-r r34': 'Skyline R34',
    'peugeot 106': '106',
    'peugeot 206': '206',
    'pontiac gto': 'GTO',
    'subaru impreza 2.5 rs': 'Impreza 2.5 RS',
    'subaru impreza wrx sti': 'WRX STi',
    'toyota celica': 'Celica GT-S',
    'toyota celica gt-s': 'Celica GT-S',
    'toyota corolla': 'Corolla AE86',
    'toyota corolla ae86': 'Corolla AE86',
    'toyota corolla gts': 'Corolla AE86',
    'toyota supra': 'Supra',
    'vauxhall / opel corsa': 'Opel Corsa',
    'vauxhall corsa': 'Opel Corsa',
    'vauxhall corsa 1.8 sri': 'Corsa',
    'volkswagen golf': 'Golf GTI',
    'volkswagen golf gti': 'Golf GTI'
  };

  function minifyCarName(car) {
    const raw = String(car || '').trim();
    if (!raw) return '';
    const mapped = CAR_SHORT_MAP[raw.toLowerCase()];
    if (mapped) return mapped;
    return raw.replace(/^(Acura|Audi|Cadillac|Ford|Honda|Hummer|Hyundai|Infiniti|Lexus|Lincoln|Mazda|Mitsubishi|Nissan|Peugeot|Pontiac|Subaru|Toyota|Vauxhall|Volkswagen)\s+/i, '').slice(0, 12);
  }

  const COUNTRY_SHORT_MAP = {
    'united states': 'USA',
    'united states of america': 'USA',
    'united kingdom': 'UK',
    'great britain': 'UK',
    'united arab emirates': 'UAE',
    'dominican republic': 'Dominican Rep.',
    'bosnia and herzegovina': 'Bosnia',
    'czech republic': 'Czechia',
    'south korea': 'S. Korea',
    'north korea': 'N. Korea',
    'south africa': 'S. Africa',
    'new zealand': 'N. Zealand',
    'north macedonia': 'N. Macedonia',
    'trinidad and tobago': 'Trinidad',
    'central african republic': 'C.A.R.',
    'antigua and barbuda': 'Antigua',
    'saint vincent and the grenadines': 'St. Vincent',
    'saint kitts and nevis': 'St. Kitts',
    'papua new guinea': 'Papua N.G.',
    'equatorial guinea': 'Eq. Guinea',
    'sao tome and principe': 'Sao Tome'
  };

  function minifyCountryName(country, countryCode) {
    const raw = normalizeCountryName(country, countryCode);
    if (!raw) return '';
    const mapped = COUNTRY_SHORT_MAP[raw.toLowerCase()];
    if (mapped) return mapped;
    return raw.length > 13 ? raw.slice(0, 12).trim() + '.' : raw;
  }

  function formatCompactMoney(val) {
    const num = Number(String(val == null ? '' : val).replace(/[^0-9.-]/g, '')) || 0;
    if (!Number.isFinite(num) || num <= 0) return '0$';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M$$';
    if (num >= 1000) {
      const k = num / 1000;
      return (Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')) + 'K$';
    }
    return Math.round(num) + '$';
  }

  function parseRaceMs(timeStr) {
    const s = String(timeStr || '').trim();
    const m = s.match(/^(\d+):(\d+(?:\.\d+)?)$/);
    if (m) return Number(m[1]) * 60000 + Number(m[2]) * 1000;
    const sec = s.match(/^(\d+(?:\.\d+)?)$/);
    return sec ? Number(sec[1]) * 1000 : Number.POSITIVE_INFINITY;
  }

  function formatMoney(val) {
    const num = typeof val === 'number' ? val : Number(String(val || '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(num) || num <= 0) return '0$';
    if (num >= 1000000) return (num / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M$$';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K$';
    return Math.round(num) + '$';
  }

  function formatRaceTime(val) {
    const raw = String(val || '').trim();
    if (!raw || raw === '--' || raw === '—') return '--';
    const ms = parseRaceMs(raw);
    if (Number.isFinite(ms) && ms > 0 && ms < 3600000) {
      const totalCs = Math.round(ms / 10);
      const cs = totalCs % 100;
      const totalSec = Math.floor(totalCs / 100);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return `${mins}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    }
    return raw.replace(/(\.\d{2})\d+/, '$1');
  }

  // Race time with the last two digits (centiseconds) 20% bigger.
  function formatRaceTimeHtml(val) {
    const t = formatRaceTime(val);
    const m = t.match(/^(\d+:\d{2}\.)(\d{2})$/);
    if (!m) return esc(t);
    return esc(m[1]) + '<span class="bv-time-cs">' + esc(m[2]) + '</span>';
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

  const WORLD_TIME_ZONES = [
    { flag: '🌐', code: '', city: 'UTC', tz: 'UTC', tag: 'UTC', h12: false },
    { flag: '🇧🇷', code: 'br', city: 'São Paulo', tz: 'America/Sao_Paulo', tag: 'BRT', h12: false },
    { flag: '🇺🇸', code: 'us', city: 'New York', tz: 'America/New_York', tag: 'ET', h12: true },
    { flag: '🇺🇸', code: 'us', city: 'Los Angeles', tz: 'America/Los_Angeles', tag: 'PT', h12: true },
    { flag: '🇬🇧', code: 'gb', city: 'London', tz: 'Europe/London', tag: 'UK', h12: false },
    { flag: '🇫🇷', code: 'fr', city: 'Paris', tz: 'Europe/Paris', tag: 'CET', h12: false },
    { flag: '🇷🇺', code: 'ru', city: 'Moscow', tz: 'Europe/Moscow', tag: 'MSK', h12: false },
    { flag: '🇯🇵', code: 'jp', city: 'Tokyo', tz: 'Asia/Tokyo', tag: 'JST', h12: false },
    { flag: '🇦🇺', code: 'au', city: 'Sydney', tz: 'Australia/Sydney', tag: 'AET', h12: false },
    { flag: '🇮🇳', code: 'in', city: 'Delhi', tz: 'Asia/Kolkata', tag: 'IST', h12: false },
    { flag: '🇦🇪', code: 'ae', city: 'Dubai', tz: 'Asia/Dubai', tag: 'GST', h12: false }
  ];
  const TIME_ZONE_STORAGE_KEY = 'bvPreferredTimezone';
  let selectedTimeZone = 'UTC';
  try {
    const savedTimeZone = localStorage.getItem(TIME_ZONE_STORAGE_KEY);
    if (WORLD_TIME_ZONES.some(zone => zone.tz === savedTimeZone)) selectedTimeZone = savedTimeZone;
  } catch (_) {}

  function getSelectedTimeZone() {
    return WORLD_TIME_ZONES.find(zone => zone.tz === selectedTimeZone) || WORLD_TIME_ZONES[0];
  }

  function formatSingleUtc(ms, includeSeconds) {
    if (!ms) return '--';
    return formatInZone(ms, getSelectedTimeZone().tz, Object.assign({
      hour: getSelectedTimeZone().h12 ? 'numeric' : '2-digit',
      minute: '2-digit',
      second: includeSeconds ? '2-digit' : undefined
    }, getSelectedTimeZone().h12 ? { hour12: true } : { hourCycle: 'h23' }));
  }

  function renderClockHtml(time, tabularClock) {
    return tabularClock
      ? `<span class="bv-utc-clock bv-utc-clock-grid">${Array.from(time).map(ch => `<span class="bv-clock-ch${ch === ':' ? ' is-sep' : ''}">${esc(ch)}</span>`).join('')}</span>`
      : `<span class="bv-utc-clock">${esc(time)}</span>`;
  }

  // Timezone marker: a round dot with the country's flag; UTC gets the
  // globe emoji. The tag/city stay in the title for clarity.
  function buildTzFlagDotHtml(zone) {
    const z = zone || getSelectedTimeZone();
    const inner = z.code
      ? `<img class="bv-tz-flag-img" src="https://flagcdn.com/w40/${esc(z.code)}.png" alt="" loading="lazy" onerror="this.remove();">`
      : '<span class="bv-tz-globe" aria-hidden="true">🌐</span>';
    return `<span class="bv-utc-tag" title="${esc(z.tag + ' · ' + z.city)}">${inner}</span>`;
  }

  // LAST WIN column header: the timezone flag dot lives here once (smaller,
  // see .bv-th-tz-flag in CSS) instead of repeating on every row.
  function renderLastWinHeaderHtml() {
    return `LAST WIN <span class="bv-th-tz-flag" data-time-zone-flag data-tz-globe-trigger tabindex="0" role="button" aria-label="Choose timezone" title="Choose a timezone">${buildTzFlagDotHtml()}</span>`;
  }

  function renderUtcTimeNode(value, opts) {
    const ms = toEpochMs(value);
    const hideTzFlag = Boolean(opts && opts.hideTzFlag);
    if (!ms) return `<span class="bv-mono bv-lastwin-empty"><span>--</span>${hideTzFlag ? '' : buildTzFlagDotHtml()}</span>`;
    const includeSeconds = Boolean(opts && opts.seconds);
    const tabularClock = Boolean(opts && opts.tabularClock);
    const utcClock = formatSingleUtc(ms, includeSeconds);
    const clockHtml = renderClockHtml(utcClock, tabularClock);
    return `
      <span class="bv-utc-wrap">
        <span class="bv-utc-time${tabularClock ? ' is-tabular' : ''}" aria-label="${esc(utcClock + ' ' + getSelectedTimeZone().city)}" data-ts="${esc(ms)}" data-secs="${includeSeconds ? '1' : '0'}" data-tabular="${tabularClock ? '1' : '0'}">
          ${clockHtml}${hideTzFlag ? '' : buildTzFlagDotHtml()}
        </span>
      </span>
    `;
  }

  function formatWorldClockDetails(ms, includeSeconds) {
    return WORLD_TIME_ZONES.map(z => {
      const dateStr = formatInZone(ms, z.tz, { month: 'short', day: '2-digit' });
      const timeStr = formatInZone(ms, z.tz, z.h12
        ? { hour: 'numeric', minute: '2-digit', second: includeSeconds ? '2-digit' : undefined, hour12: true }
        : { hour: '2-digit', minute: '2-digit', second: includeSeconds ? '2-digit' : undefined, hourCycle: 'h23' });
      const selected = z.tz === selectedTimeZone;
      return `
        <button type="button" class="bv-tz-row${selected ? ' is-selected' : ''}" data-timezone="${esc(z.tz)}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="Use ${esc(z.city)} time">
          <span class="bv-tz-flag" aria-hidden="true">${z.flag}</span>
          <span class="bv-tz-city">${esc(z.city)}</span>
          <span class="bv-tz-date">${esc(dateStr)}</span>
          <span class="bv-tz-val">${esc(timeStr)}</span>
        </button>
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
      tipEl.setAttribute('role', 'dialog');
      tipEl.setAttribute('aria-label', 'World clocks and timezone selector');
      tipEl.hidden = true;
      document.body.appendChild(tipEl);
    }

    let activeTarget = null;
    let hideTimer = null;
    let fadeTimer = null;
    let pointerInsideTip = false;
    let keepOpenUntilDismissed = false;
    let lastPointerType = 'mouse';

    function getTrigger(node) {
      return node && node.closest ? node.closest('[data-tz-globe-trigger]') : null;
    }

    function clearHideTimers() {
      if (hideTimer) clearTimeout(hideTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      hideTimer = null;
      fadeTimer = null;
      tipEl.classList.remove('is-fading');
    }

    function scheduleHide() {
      clearHideTimers();
      if (!activeTarget || keepOpenUntilDismissed) return;
      hideTimer = setTimeout(() => {
        hideTimer = null;
        if (pointerInsideTip || (activeTarget && activeTarget.matches(':hover')) || tipEl.contains(document.activeElement)) return;
        tipEl.classList.add('is-fading');
        fadeTimer = setTimeout(hideTip, 220);
      }, 2000);
    }

    function showFor(target, keepOpen) {
      if (!target) return;
      // lasttime1: a trigger carrying data-ts (spotlight race time)
      // lists THAT instant in every zone; the LAST WIN header dot
      // carries none and keeps listing the current world clocks.
      const tsAttr = target.getAttribute ? target.getAttribute('data-ts') : null;
      const ms = tsAttr && Number(tsAttr) ? Number(tsAttr) : Date.now();
      clearHideTimers();
      if (typeof keepOpen === 'boolean') keepOpenUntilDismissed = keepOpen;
      const includeSeconds = Boolean(target.getAttribute && target.getAttribute('data-secs') === '1');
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
      clearHideTimers();
      activeTarget = null;
      pointerInsideTip = false;
      keepOpenUntilDismissed = false;
      tipEl.hidden = true;
    }

    document.addEventListener('pointerdown', ev => {
      lastPointerType = ev.pointerType || 'mouse';
    }, true);

    // inert1 (owner 2027-01-01 08:11): a LAST WIN / FINISHED time cell is
    // data only. The click dies in the cell (capture phase, before any
    // row/profile/country handler) so it can never inherit the row's
    // click. Only the header globe dot [data-tz-globe-trigger] is live.
    document.addEventListener('click', ev => {
      const t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-tz-globe-trigger]')) return;
      if (t.closest('.bv-td-lastwin, .bv-mob-streak-last, .bv-utc-time, .bv-lastwin-empty')) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }, true);

    document.addEventListener('click', ev => {
      const zoneButton = ev.target && ev.target.closest ? ev.target.closest('[data-timezone]') : null;
      if (zoneButton && tipEl.contains(zoneButton)) {
        const nextZone = WORLD_TIME_ZONES.find(zone => zone.tz === zoneButton.getAttribute('data-timezone'));
        if (!nextZone) return;
        selectedTimeZone = nextZone.tz;
        try { localStorage.setItem(TIME_ZONE_STORAGE_KEY, selectedTimeZone); } catch (_) {}
        applySelectedTimeZone();
        if (activeTarget) showFor(activeTarget);
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      const target = getTrigger(ev.target);
      if (target) {
        ev.preventDefault();
        ev.stopPropagation();
        if (activeTarget === target && !tipEl.hidden) hideTip();
        else showFor(target, true);
      } else if (!tipEl.hidden && !tipEl.contains(ev.target)) {
        hideTip();
      }
    });

    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && !tipEl.hidden) {
        const target = activeTarget;
        hideTip();
        if (target && target.focus) target.focus();
        return;
      }
      const trigger = getTrigger(ev.target);
      if (trigger && trigger.tagName === 'BUTTON') return; // native click toggles
      if (trigger && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        if (activeTarget === trigger && !tipEl.hidden) hideTip();
        else showFor(trigger, true);
      }
    });

    window.addEventListener('scroll', hideTip, { passive: true });
  }

  function applySelectedTimeZone() {
    const zone = getSelectedTimeZone();
    document.querySelectorAll('.bv-utc-time[data-ts]').forEach(node => {
      const ms = Number(node.getAttribute('data-ts'));
      const includeSeconds = node.getAttribute('data-secs') === '1';
      const tabularClock = node.getAttribute('data-tabular') === '1';
      const time = formatSingleUtc(ms, includeSeconds);
      const oldClock = node.querySelector('.bv-utc-clock');
      if (oldClock) oldClock.outerHTML = renderClockHtml(time, tabularClock);
      const tag = node.querySelector('.bv-utc-tag');
      if (tag) tag.outerHTML = buildTzFlagDotHtml(zone);
      node.setAttribute('aria-label', time + ' ' + zone.city);
    });
    document.querySelectorAll('[data-time-zone-heading]').forEach(node => { node.textContent = zone.tag; });
    document.querySelectorAll('[data-time-zone-flag]').forEach(node => { node.innerHTML = buildTzFlagDotHtml(zone); });
  }

  function renderPlayersGrid(players, limit, profileLookup, bountyHuntActive, raceTotals) {
    const allPlayers = Array.isArray(players) ? players : [];
    const slice = limit ? allPlayers.slice(0, limit) : allPlayers;
    const summary = raceGridSummary(Object.assign({}, raceTotals || {}, { players: allPlayers }));
    const moreHtml = summary.more > 0
      ? `<div class="bv-players-more">+${summary.more} MORE · ${summary.total} RACERS</div>` : '';
    if (!slice.length) return '<div class="bv-empty">No race grid data yet.</div>';
    return `<div class="bv-players-grid">${slice.map(pl => {
      const isDq = Boolean(pl.censored || pl.banned || isBannedDriverName(pl.name) || String(pl.pos || '').toUpperCase() === 'DQ' || pl.state === 'dq');
      const posNum = Number(pl.pos);
      const pCls = (!isDq && posNum >= 1 && posNum <= 3) ? ('bv-rank-' + posNum) : '';
      const goneCls = pl.state === 'gone' ? 'is-gone' : '';
      const dqCls = isDq ? 'is-dq-censored' : '';
      const dispName = isDq ? CENSORED_LABEL : (pl.name || '--');
      const dispPos = isDq ? 'DQ' : (pl.pos || '–');
      const promoHtml = pl.promotedFromBan ? '<span class="bv-promoted-tag">PROMOTED</span>' : '';
      const skullsHtml = [
        pl.silverSkullEarned ? '<span class="bv-skull-medal is-silver" title="Silver skull: slower than the cheater in a Bounty Hunt race" aria-label="Silver skull earned">💀</span>' : '',
        pl.goldSkullEarned ? '<span class="bv-skull-medal is-gold" title="Gold skull: beat the cheater&#39;s time in a Bounty Hunt race" aria-label="Gold skull earned">💀</span>' : '',
        pl.bronzeSkullEarned ? '<span class="bv-skull-medal is-bronze" title="Bronze skull: retroactive anti-cheat award" aria-label="Bronze skull earned">💀</span>' : ''
      ].join('');
      const pProf = (!isDq && pl.name && typeof profileLookup === 'function') ? profileLookup(pl.name) : null;
      const pFlagHtml = pProf && (pProf.nationality || pProf.countryCode)
        ? `<span class="bv-player-flag" title="${esc(pProf.nationality || '')}">${renderFlagBadgeHtml(pProf.nationality, pProf.countryCode)}</span>`
        : '';
      const raceCarRaw = (!isDq && pl && pl.car) ? String(pl.car).trim() : '';
      const effectiveCar = raceCarRaw || ((!isDq && pProf && pProf.car) ? String(pProf.car).trim() : '');
      const pCarMini = effectiveCar ? minifyCarName(effectiveCar) : '';
      const pCarHtml = pCarMini ? `<span class="bv-player-car" title="${esc(effectiveCar)}">${esc(pCarMini)}</span>` : '';
      return `
        <div class="bv-player-row ${pCls} ${goneCls} ${dqCls}">
          <div class="bv-player-left">
            <span class="bv-pos-pill">${esc(dispPos)}</span>
            <div class="bv-player-ident">
              <div class="bv-player-name-line">
                <span class="bv-player-name bv-profile-clickable" title="${esc(dispName)}"${!isDq && pl.name ? ` data-player-profile="${esc(pl.name)}" tabindex="0" role="button" aria-label="Open ${esc(pl.name)} profile"` : ''}>${esc(dispName)}${pl.mine ? ' (BOT)' : ''}${promoHtml}</span>${skullsHtml}
                ${pFlagHtml}
              </div>
              ${pCarHtml}
            </div>
          </div>
          <div class="bv-player-right">
            <span class="bv-player-time">${esc(isDq ? 'DQ' : (pl.time || ''))}</span>
            ${!isDq && pl.gap ? `<span class="bv-player-gap">${esc(pl.gap)}</span>` : ''}
            ${!isDq && pl.pay ? `<span class="bv-player-pay">${esc(formatMoney(pl.pay))}</span>` : ''}
          </div>
        </div>
      `;
    }).join('')}${moreHtml}</div>`;
  }

  function raceIdentityKey(race) {
    if (!race || typeof race !== 'object') return '';
    return String(race.id || (race.raceNumber ? 'num-' + race.raceNumber : 'time-' + (race.finishedAt || race.updatedAt || '')));
  }

  function compareRacesNewestFirst(a, b) {
    const numDiff = Number(b && b.raceNumber || 0) - Number(a && a.raceNumber || 0);
    const tsDiff = Number(b && (b.finishedAt || b.updatedAt) || 0) - Number(a && (a.finishedAt || a.updatedAt) || 0);
    return tsDiff || numDiff;
  }

  function pickPreferredRaceCopy(prev, next) {
    if (!prev) return next;
    const prevTs = Number(prev.updatedAt || prev.finishedAt || 0);
    const nextTs = Number(next.updatedAt || next.finishedAt || 0);
    if (nextTs > prevTs) return next;
    if (nextTs < prevTs) return prev;
    const prevLen = Array.isArray(prev.players) ? prev.players.length : 0;
    const nextLen = Array.isArray(next.players) ? next.players.length : 0;
    return nextLen >= prevLen ? next : prev;
  }

  function mergeCanonicalFinalRaces(sources) {
    const merged = new Map();
    for (const source of sources) {
      if (!Array.isArray(source)) continue;
      for (const race of source) {
        if (!race || !race.winner || race.final === false || isBannedDriverName(race.winner)) continue;
        const id = raceIdentityKey(race);
        if (!id || id === 'time-') continue;
        merged.set(id, pickPreferredRaceCopy(merged.get(id), race));
      }
    }
    return Array.from(merged.values()).sort(compareRacesNewestFirst);
  }

  function createLiveFeedClient(onData, onStatus) {
    let pollTimer = null;
    let inFlight = false;
    let destroyed = false;
    let lastRevision = 0;
    let lastCurrentRev = 0;
    let lastOverallRev = 0;
    let lastWinnerRev = 0;
    let lastDisplayedRaceKey = '';
    let lastValidCurrent = null;
    let lastValidOverall = null;
    let lastValidLastRace = null;
    let fetchSeq = 0;
    let retryTimer = null;
    // bvsmooth1: desync/error retry backs off 1.5s -> 3s -> 6s (the
    // poll interval is the ceiling) instead of hammering every 1.5s
    // forever; reset as soon as revisions sync again.
    let retryDelayMs = 1500;
    let lastSnapshotSig = '';
    function scheduleRetry() {
      if (destroyed) return;
      if (retryTimer) clearTimeout(retryTimer);
      const delay = retryDelayMs;
      retryDelayMs = Math.min(6000, retryDelayMs * 2);
      retryTimer = setTimeout(() => {
        retryTimer = null;
        // Paused while hidden; returning to the tab fetches at once.
        if (!destroyed && !document.hidden) fetchSnapshot();
      }, delay);
    }

    // Flush legacy cached snapshots so stale Last Winner cards cannot linger.
    try {
      OLD_SNAPSHOT_CACHE_KEYS.forEach(k => localStorage.removeItem(k));
    } catch (_) {}

    const fetchTracker = async (path) => {
      const bust = `${Date.now()}-${++fetchSeq}`;
      const fetchOne = async (base) => {
        const response = await fetch(`${base}/${path}?_=${bust}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`${path} HTTP ${response.status}`);
        return response.json();
      };
      if (path !== 'overall.json') return fetchOne(TRACKER_RAW_BASE);
      // vital1 (owner: one overall path only): single fetch per cycle.
      // The old parallel main+refs/heads pair doubled every poll. The
      // stale-edge protection is kept as a monotonic last-good guard:
      // the alternate path is tried ONLY when the single copy is
      // invalid or older than the last accepted overall, so old
      // WINS/DOOM numbers can never resurrect.
      let first = null;
      try { first = await fetchOne(TRACKER_RAW_BASE); } catch (_) {}
      const firstRev = first && Array.isArray(first.ranking) ? Number(first.updatedAt || 0) : 0;
      if (firstRev > 0 && firstRev >= lastOverallRev) return first;
      try {
        const alt = await fetchOne('https://raw.githubusercontent.com/wotanrace/wotan_race/refs/heads/main/RACE_TRACKER');
        const altRev = alt && Array.isArray(alt.ranking) ? Number(alt.updatedAt || 0) : 0;
        if (altRev > firstRev) return alt;
      } catch (_) {}
      if (firstRev > 0) return first;
      throw new Error(`${path} HTTP unavailable`);
    };
    // ---- live-quick channel (wotan-live-quick worker) ----
    // Race values (standby/running/countdown/winner) arrive by WebSocket
    // straight from the PC detector, out of the GitHub commit/cache path.
    // GitHub polling stays for the scoreboard and as full fallback.
    let lqWs = null;
    let lqWsOpen = false;
    let lqLastSeq = -1;
    let lqLastReceivedAt = 0;
    let lqLastMsgLocalAt = 0;
    let lqAttempt = 0;
    let lqPingTimer = null;
    let lqWatchdogTimer = null;
    let lqReconnectTimer = null;
    let lqStatePollTimer = null;
    let lqWinnerTimer = null;
    let lqBaselineRaceId = null;
    let lqBoardTotalRaces = 0;
    let lqLastWinnerEventKey = '';
    const LQ_BACKOFF_MS = [1000, 2000, 4000, 8000, 15000, 30000];
    const lqBackoffDelay = () => {
      const base = LQ_BACKOFF_MS[Math.min(lqAttempt, LQ_BACKOFF_MS.length - 1)];
      return base + Math.floor(Math.random() * base * 0.25);
    };
    // Freshness = WebSocket connected + a state received. The emitter
    // POSTs only on change (no keepalive), so message age must NOT drop
    // the LIVE pill; a dead socket is caught by the ping/pong watchdog.
    const lqFresh = () => Boolean(LIVE_QUICK_BASE) && lqWsOpen && lqLastMsgLocalAt > 0;
    // Pill: LIVE while the WS channel is fresh, even if GitHub revisions
    // have not matched yet (that mismatch was the visible UPDATE - SYNC lag).
    const reportStatus = (kind, msg) => {
      if (lqFresh()) onStatus('live', 'LIVE');
      else onStatus(kind, msg);
    };

    function handleLiveQuickState(s) {
      if (destroyed || !s || s.type !== 'state') return;
      if (!acceptLiveQuickSeq(s, lqLastSeq, lqLastReceivedAt)) return;
      const mapped = mapLiveQuickState(s, Date.now());
      if (!mapped) return;
      lqLastSeq = Number(s.seq);
      lqLastReceivedAt = Number(s.receivedAt);
      lqLastMsgLocalAt = Date.now();
      if (mapped.raceId && lqBaselineRaceId === null) lqBaselineRaceId = mapped.raceId;
      const raceIdChanged = Boolean(mapped.raceId && lqBaselineRaceId && mapped.raceId !== lqBaselineRaceId);
      mapped.winnerRaceIdChanged = raceIdChanged;
      mapped.winnerIsNew = isLiveQuickWinnerNew(mapped, lqBoardTotalRaces, raceIdChanged);
      onData(null, 'timer', mapped, Number(s.receivedAt));
      if (lqFresh()) onStatus('live', 'LIVE');
      if (mapped.winnerIsNew) {
        const key = `${mapped.raceId || ''}|${mapped.raceNumber}|${mapped.winner}`;
        if (key !== lqLastWinnerEventKey) {
          lqLastWinnerEventKey = key;
          // Scoreboard/doomsday reconcile now instead of on the 6s/60s poll.
          if (lqWinnerTimer) clearTimeout(lqWinnerTimer);
          let retries = 0;
          const fireSnapshot = () => {
            if (destroyed) return;
            if (inFlight && retries < 4) { retries += 1; lqWinnerTimer = setTimeout(fireSnapshot, 1500); return; }
            fetchSnapshot();
          };
          lqWinnerTimer = setTimeout(fireSnapshot, 1500);
          try {
            window.dispatchEvent(new CustomEvent('wotan:live-quick-state', {
              detail: Object.assign({}, s, { winnerIsNew: true }),
            }));
          } catch (_) {}
        }
      }
    }

    function lqArmWatchdog() {
      if (lqWatchdogTimer) clearTimeout(lqWatchdogTimer);
      lqWatchdogTimer = setTimeout(() => {
        if (lqWs) { try { lqWs.close(); } catch (_) {} }
      }, 45000);
    }

    async function lqFetchStateFallback() {
      if (destroyed || !LIVE_QUICK_BASE || lqWsOpen) return;
      try {
        const response = await fetch(`${LIVE_QUICK_BASE}/state`, { cache: 'no-store' });
        if (response.ok) handleLiveQuickState(await response.json());
      } catch (_) {}
      if (!destroyed && !lqWsOpen) {
        if (lqStatePollTimer) clearTimeout(lqStatePollTimer);
        lqStatePollTimer = setTimeout(lqFetchStateFallback, lqBackoffDelay());
      }
    }

    function startLiveQuick() {
      if (!LIVE_QUICK_BASE || destroyed || typeof WebSocket === 'undefined') return;
      let ws;
      try {
        ws = new WebSocket(LIVE_QUICK_BASE.replace(/^http/, 'ws') + '/ws');
      } catch (_) {
        lqScheduleReconnect();
        return;
      }
      lqWs = ws;
      ws.onopen = () => {
        if (destroyed) { try { ws.close(); } catch (_) {} return; }
        lqWsOpen = true;
        lqAttempt = 0;
        if (lqStatePollTimer) { clearTimeout(lqStatePollTimer); lqStatePollTimer = null; }
        lqArmWatchdog();
        if (lqPingTimer) clearInterval(lqPingTimer);
        // Auto-response ping/pong on the worker: does not wake the DO.
        lqPingTimer = setInterval(() => {
          if (lqWsOpen) { try { ws.send('ping'); } catch (_) {} }
        }, 25000);
      };
      ws.onmessage = ev => {
        lqArmWatchdog();
        if (ev.data === 'pong') return;
        let parsed = null;
        try { parsed = JSON.parse(ev.data); } catch (_) { return; }
        handleLiveQuickState(parsed);
      };
      ws.onclose = () => {
        if (lqWs === ws) lqWs = null;
        const wasOpen = lqWsOpen;
        lqWsOpen = false;
        if (lqPingTimer) { clearInterval(lqPingTimer); lqPingTimer = null; }
        if (lqWatchdogTimer) { clearTimeout(lqWatchdogTimer); lqWatchdogTimer = null; }
        if (destroyed) return;
        if (!wasOpen) lqAttempt += 1;
        lqFetchStateFallback();
        lqScheduleReconnect();
      };
      ws.onerror = () => { try { ws.close(); } catch (_) {} };
    }

    function lqScheduleReconnect() {
      if (destroyed || !LIVE_QUICK_BASE) return;
      if (lqReconnectTimer) clearTimeout(lqReconnectTimer);
      lqReconnectTimer = setTimeout(startLiveQuick, lqBackoffDelay());
      if (lqAttempt < LQ_BACKOFF_MS.length - 1) lqAttempt += 1;
    }

    async function fetchSnapshot() {
      if (destroyed || inFlight) return;
      inFlight = true;
      if (!lastRevision && !lastValidLastRace) reportStatus('updating', 'UPDATING');
      try {
        const [curRes, ovRes, lwRes, tmRes] = await Promise.allSettled([
          fetchTracker('current.json'),
          fetchTracker('overall.json'),
          fetchTracker('last-winner.json'),
          // WS fresh: race values come from the worker, timer.json is skipped.
          lqFresh() ? Promise.resolve(null) : fetchTracker('timer.json'),
        ]);
        const current = curRes.status === 'fulfilled' ? curRes.value : null;
        const overall = ovRes.status === 'fulfilled' ? ovRes.value : null;
        const last = lwRes.status === 'fulfilled' ? lwRes.value : null;
        const timer = tmRes.status === 'fulfilled' ? tmRes.value : null;

        // GitHub timer is the final fallback: never overwrite a fresh
        // live-quick state (WS or /state fallback) with it.
        if (timer && typeof timer === 'object' && !lqFresh()) {
          onData(null, 'timer', timer, Date.now());
        }

        const curRev = (current && current.v === 2) ? Number(current.revision || current.u || 0) : 0;
        const ovRev = (overall && Array.isArray(overall.ranking)) ? Number(overall.updatedAt || 0) : 0;
        const lwRev = (last && last.race && typeof last.race === 'object') ? Number(last.updatedAt || last.race.updatedAt || last.race.finishedAt || 0) : 0;

        let acceptedAnyNewer = false;
        if (curRev > 0 && curRev >= lastCurrentRev) {
          if (curRev > lastCurrentRev) acceptedAnyNewer = true;
          lastCurrentRev = curRev;
          lastValidCurrent = current;
        }
        const prevRankingLen = (lastValidOverall && Array.isArray(lastValidOverall.ranking)) ? lastValidOverall.ranking.length : 0;
        const nextRankingLen = (overall && Array.isArray(overall.ranking)) ? overall.ranking.length : 0;
        const overallNotTruncated = nextRankingLen >= 50 || prevRankingLen < 50 || nextRankingLen >= prevRankingLen;
        if (ovRev > 0 && ovRev >= lastOverallRev && overallNotTruncated) {
          if (ovRev > lastOverallRev) acceptedAnyNewer = true;
          lastOverallRev = ovRev;
          lastValidOverall = overall;
        }
        if (lwRev > 0 && lwRev >= lastWinnerRev) {
          if (lwRev > lastWinnerRev) acceptedAnyNewer = true;
          lastWinnerRev = lwRev;
          lastValidLastRace = last.race;
        }

        if (!lastValidCurrent || !lastValidOverall || !lastValidLastRace) {
          throw new Error('RACE_TRACKER incompleto');
        }

        const synced = lastCurrentRev > 0 && lastCurrentRev === lastOverallRev && lastCurrentRev === lastWinnerRev;
        // MAIN-WINS seed: synchronous, before this snapshot renders, so a
        // first visit (no cache, backend pending) already shows the
        // transferred wins instead of raw collector/victim values.
        const seedChanged = seedSoulHarvestFromOverall(lastValidOverall);
        // bvsmooth1: identical revisions (and sync state) as the last
        // hydrated snapshot skip hydrate/merge/render entirely. The
        // last-good payload stays on screen; a partial answer never
        // reaches this point because only accepted revisions count.
        const snapshotSig = lastCurrentRev + '|' + lastOverallRev + '|' + lastWinnerRev + '|' + (synced ? 1 : 0);
        if (!seedChanged && lastRevision > 0 && snapshotSig === lastSnapshotSig) {
          if (synced) {
            retryDelayMs = 1500;
            reportStatus('live', 'LIVE');
          } else {
            reportStatus('updating', 'UPDATE - SYNC');
            scheduleRetry();
          }
          return;
        }
        lastSnapshotSig = snapshotSig;
        const payload = hydrateBoardPayload(lastValidCurrent);
        payload.ranking = aliasMergeRanking(lastValidOverall.ranking);
        const newestFinal = mergeCanonicalFinalRaces([
          [lastValidLastRace],
          payload.races,
        ])[0] || lastValidLastRace;
        const newestNum = Number(newestFinal && newestFinal.raceNumber || 0);
        payload.totalRaces = Math.max(
          Number(lastValidOverall.totalRaces) || 0,
          Number(payload.totalRaces) || 0,
          newestNum
        );
        payload.uniqueWinners = Number(lastValidOverall.uniqueWinners) || payload.uniqueWinners;
        payload.uniquePlayers = Number(lastValidOverall.uniquePlayers) || payload.uniquePlayers;
        payload.doomCycleSize = Number(lastValidOverall.doomCycleSize) || payload.doomCycleSize || 10000;
        payload.doomTriggerWins = Number(lastValidOverall.doomTriggerWins) || payload.doomTriggerWins || 777;
        payload.doomCycleNumber = Number(lastValidOverall.doomCycleNumber) || payload.doomCycleNumber || (payload.totalRaces > 0 ? Math.floor((payload.totalRaces - 1) / payload.doomCycleSize) + 1 : 1);
        payload.doomCycleStartRace = Number(lastValidOverall.doomCycleStartRace) || payload.doomCycleStartRace || ((payload.doomCycleNumber - 1) * payload.doomCycleSize + 1);
        payload.doomCycleEndRace = Number(lastValidOverall.doomCycleEndRace) || payload.doomCycleEndRace || (payload.doomCycleNumber * payload.doomCycleSize);
        payload.doomCurse = (lastValidOverall.doomCurse && typeof lastValidOverall.doomCurse === 'object')
          ? lastValidOverall.doomCurse : payload.doomCurse;
        payload.lastRace = newestFinal;
        if (payload.totalRaces > lqBoardTotalRaces) lqBoardTotalRaces = payload.totalRaces;
        payload.revision = Math.max(lastCurrentRev, lastOverallRev, lastWinnerRev);

        const displayedKey = `${raceIdentityKey(newestFinal)}|${Number(newestFinal && (newestFinal.updatedAt || newestFinal.finishedAt) || 0)}|${payload.totalRaces}`;
        const changed = seedChanged || acceptedAnyNewer || payload.revision !== lastRevision || displayedKey !== lastDisplayedRaceKey;
        if (changed) {
          onData(payload, 'github', null, Date.now());
          lastRevision = payload.revision;
          lastDisplayedRaceKey = displayedKey;
        }
        if (synced) {
          retryDelayMs = 1500;
          try { localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(payload)); } catch (_) {}
          reportStatus('live', 'LIVE');
        } else {
          reportStatus('updating', 'UPDATE - SYNC');
          scheduleRetry();
        }
      } catch (err) {
        reportStatus('error', 'Sync error: ' + (err && err.message ? err.message : 'failed'));
        scheduleRetry();
      } finally {
        inFlight = false;
      }
    }
    try {
      const cached = JSON.parse(localStorage.getItem(SNAPSHOT_CACHE_KEY) || 'null');
      if (cached && Array.isArray(cached.ranking) && cached.lastRace &&
          Number(cached.revision) > 0 && Number(cached.totalRaces) > 0) {
        const canonicalCached = mergeCanonicalFinalRaces([[cached.lastRace], cached.races])[0] || cached.lastRace;
        cached.lastRace = canonicalCached;
        cached.totalRaces = Math.max(Number(cached.totalRaces) || 0, Number(canonicalCached && canonicalCached.raceNumber || 0));
        lastRevision = Number(cached.revision);
        lastDisplayedRaceKey = `${raceIdentityKey(canonicalCached)}|${Number(canonicalCached && (canonicalCached.updatedAt || canonicalCached.finishedAt) || 0)}|${cached.totalRaces}`;
        if (cached.ranking.length >= 50) {
          cached.ranking = aliasMergeRanking(cached.ranking);
          lastValidOverall = {
            ranking: cached.ranking,
            totalRaces: cached.totalRaces,
            uniqueWinners: cached.uniqueWinners,
            uniquePlayers: cached.uniquePlayers,
            doomCycleSize: cached.doomCycleSize,
            doomTriggerWins: cached.doomTriggerWins,
            doomCycleNumber: cached.doomCycleNumber,
            doomCycleStartRace: cached.doomCycleStartRace,
            doomCycleEndRace: cached.doomCycleEndRace,
            doomCurse: cached.doomCurse,
          };
        }
        if (Number(cached.totalRaces) > lqBoardTotalRaces) lqBoardTotalRaces = Number(cached.totalRaces);
        seedSoulHarvestFromOverall(cached);
        onData(cached, 'cache', null, Date.now());
        onStatus('updating', 'UPDATING · SHOWING SAVED DATA');
      }
    } catch (_) {}
    fetchSnapshot();
    // bvsmooth1: poll pauses while the tab is hidden and fetches
    // immediately on return instead of waiting for the next tick.
    pollTimer = setInterval(() => { if (!document.hidden) fetchSnapshot(); }, 6000);
    const onVisibilityReturn = () => { if (!destroyed && !document.hidden) fetchSnapshot(); };
    document.addEventListener('visibilitychange', onVisibilityReturn);
    startLiveQuick();

    return {
      refresh: fetchSnapshot,
      destroy: function () {
        destroyed = true;
        document.removeEventListener('visibilitychange', onVisibilityReturn);
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
        if (lqPingTimer) { clearInterval(lqPingTimer); lqPingTimer = null; }
        if (lqWatchdogTimer) { clearTimeout(lqWatchdogTimer); lqWatchdogTimer = null; }
        if (lqReconnectTimer) { clearTimeout(lqReconnectTimer); lqReconnectTimer = null; }
        if (lqStatePollTimer) { clearTimeout(lqStatePollTimer); lqStatePollTimer = null; }
        if (lqWinnerTimer) { clearTimeout(lqWinnerTimer); lqWinnerTimer = null; }
        lqWsOpen = false;
        if (lqWs) { try { lqWs.close(); } catch (_) {} lqWs = null; }
      }
    };
  }

  function buildDashboardSectionsMarkup() {
    return `
      <div class="bv-top-bar">
        <h1 class="upcoming-events-heading bv-top-heading bv-event-heading">
          <span id="bvGoatCupTitle" class="bv-event-title" hidden>
          <span>GOAT CUP 2026</span>
          <span class="upcoming-events-slash" aria-hidden="true">//</span>
          <span class="bv-goat-live-tag"><span class="bv-conn-dot"></span>LIVE</span>
          <span>SEASON 1</span>
          </span>
          <span id="bvBayviewTitle" class="bv-event-title">
            <span id="bvTopStatusPill" class="bv-conn-pill bv-inline-live-pill is-connecting">
              <span class="bv-conn-dot"></span>
              <span id="bvTopStatusText">SYNCING</span>
            </span>
          </span>
        </h1>
      </div>

      <section id="bvGoatLiveBroadcast" class="hud-card bv-goat-live-broadcast" hidden aria-label="GOAT CUP 2026 live Twitch broadcast">
        <div class="hud-card-header bvtv-feed-header">
          <span>BVTV BROADCAST FEED <span class="hud-header-accent">//</span> TWITCH.TV/WOTAN_RACE</span>
        </div>
        <div class="hud-card-body">
          <div id="bvGoatLiveGrid" class="bvtv-grid">
            <div class="bvtv-player-column">
              <div class="bvtv-player-frame">
                <iframe id="bvGoatLivePlayer" allowfullscreen scrolling="no" title="GOAT CUP 2026 Twitch live broadcast"></iframe>
              </div>
              <div class="bvtv-feed-actions">
                <button id="bvGoatLiveToggleChat" type="button" class="social-btn-secondary" aria-expanded="true">TOGGLE CHAT</button>
                <a class="submit-btn" href="https://www.twitch.tv/wotan_race" target="_blank" rel="noopener noreferrer">OPEN TWITCH &gt;&gt;&gt;</a>
              </div>
            </div>
            <div id="bvGoatLiveChatWrap" class="bvtv-chat-frame">
              <iframe id="bvGoatLiveChat" scrolling="no" title="GOAT CUP 2026 Twitch chat"></iframe>
            </div>
          </div>
        </div>
      </section>

      <section id="bvLastWinnerSpotlight" class="bv-last-winner-hero" aria-label="Last Race Winner"></section>

      <div class="bv-sections">
        <section id="bvRankingCard" class="hud-card" aria-label="Full Leaderboard">
          <div class="hud-card-header roster-card-header bv-ranking-header">
            <svg class="bv-overall-trace" aria-hidden="true" focusable="false"></svg>
            <div class="bv-ranking-title-row">
              <span>OVERALL</span>
            </div>
            <div class="bv-header-controls">
              <div class="bv-stats-pills-group">
                <button type="button" id="bvCountryMapBtn" class="bv-claimed-q-btn bv-country-globe-btn" aria-pressed="false" aria-label="World map — trophies by country" title="World map — trophies by country">🌍</button>
                <span id="bvTotalWinnersBadge" class="bv-winners-pill bv-stat-pill" tabindex="0" data-stat-tip="winners">🏆 <strong>0</strong></span>
                <span id="bvTotalRacesBadge" class="bv-winners-pill bv-stat-pill" tabindex="0" data-stat-tip="races">🏁 <strong>0</strong></span>
                <span id="bvTotalPlayersBadge" class="bv-winners-pill bv-stat-pill" tabindex="0" data-stat-tip="players">🏎️ <strong>0</strong></span>
                <button type="button" id="bvTotalClaimedBadge" class="bv-claimed-q-btn bv-stat-pill" data-stat-tip="claimed" aria-label="Claimed Profiles Info">?</button>
              </div>
              <div class="bv-header-search-wrap">
                <input id="bvSearchInput" class="bv-search-input bv-header-search" type="search" placeholder="Search driver..." autocomplete="off">
              </div>
              <div class="bv-filter-dropdown" id="bvFilterDropdown">
                <span class="bv-filter-prefix"><span class="bv-filter-slash">//</span> FILTER BY</span>
                <button type="button" id="bvFilterTrigger" class="bv-filter-trigger" aria-haspopup="listbox" aria-expanded="false">
                  <span id="bvFilterActiveLabel">WINS</span>
                  <span class="bv-filter-caret" aria-hidden="true">▾</span>
                </button>
                <div id="bvFilterMenu" class="bv-filter-menu" role="listbox" aria-label="Filter by" hidden>
                  <!-- WINS always first (owner 2027-01-01 23:11, overrides alphabetical for WINS only); rest alphabetical -->
                  <button type="button" class="bv-filter-opt active" role="option" data-sort="wins">WINS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="bestTime">BEST TIME</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="cars">CARS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="doombot">CHEAT-PROBABILITY</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="country">COUNTRY</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="doom">DOOM 10K</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="recent">RECENT</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="skulls">SKULLS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="streaks">STREAKS</button>
                </div>
                <button type="button" id="bvRankingCollapseToggle" class="bv-claimed-q-btn bv-minimize-btn" aria-expanded="true" aria-controls="bvRankingBody" aria-label="Collapse Overall" title="Collapse Overall"><span class="bv-min-arrow" aria-hidden="true">&#8593;</span></button>
              </div>
            </div>
          </div>
          <div id="bvRankingBody" class="bv-ranking-body">
            <div id="bvDoombotControls" class="bv-doombot-controls-row" hidden>
              
              <div class="bv-doombot-controls-bar">
                <label class="bv-doombot-band-wrap"><span class="bv-filter-prefix"><span class="bv-filter-slash">//</span> BAND</span>
                  <select id="bvDoombotBand" class="bv-doombot-band-select" aria-label="Filter DOOMBOT table by band">
                    <option value="">ALL BANDS</option>
                    <option value="AUTHENTIC">AUTHENTIC</option>
                    <option value="STRONGLY SUSPECT">STRONGLY SUSPECT</option>
                    <option value="SUSPECT">SUSPECT</option>
                    <option value="WATCH">WATCH</option>
                  </select>
                </label>
                <div class="bv-doombot-sort" role="group" aria-label="DOOMBOT sort order">
                  <button type="button" class="bv-doombot-sort-btn" data-doombot-sort="clean" aria-pressed="false">CLEANEST FIRST</button>
                  <button type="button" class="bv-doombot-sort-btn is-active" data-doombot-sort="suspect" aria-pressed="true">MOST SUSPECT FIRST</button>
                </div>
                <span id="bvDoombotCount" class="bv-doombot-count" aria-live="polite">—</span>
              </div>
            </div>
            <div class="bv-table-wrap">
              <table class="bv-table">
                <thead>
                  <tr>
                    <th class="bv-th-pos">POS</th>
                    <th class="bv-th-flag">FLAG</th>
                    <th class="bv-th-driver">DRIVER</th>
                    <th class="bv-th-car">CAR</th>
                    <th title="General Lifetime Wins">WIN (ALL)</th>
                    <th class="bv-th-winpct">WIN %</th>
                    <th class="bv-th-besttime">BEST TIME</th>
                    <th class="bv-th-lastwin">${renderLastWinHeaderHtml()}</th>
                    <th class="bv-th-bounty">BOUNTY</th>
                    <th class="bv-report-th">REPORT</th>
                  </tr>
                </thead>
                <tbody id="bvRankingTbody"></tbody>
              </table>
            </div>
            <div id="bvMobileCards" class="bv-mobile-cards"></div>
            <div id="bvCountryMapWrap" class="bv-country-map-wrap" hidden></div>
            <div id="bvRankingPagination" class="bv-pagination"></div>
          </div>
        </section>

        <section id="bvTop3Card" class="hud-card bv-top3-card" aria-label="Top 3 Overall">
          <div class="hud-card-header roster-card-header bv-centered-header">
            <span>TOP 3 <span class="hud-header-accent">//</span> OVERALL</span>
          </div>
          <div id="bvPodiumMount" class="bv-top3-body"></div>
        </section>


        <section id="bvHistoryCard" class="hud-card" aria-label="Race History">
          <div class="hud-card-header roster-card-header bv-collapsible-header bv-centered-header bv-history-header">
            <span>RECENT RACES <span class="hud-header-accent">//</span> FINISHED EVENTS</span>
            <span id="bvHistoryCount" class="bv-sync-meta bv-history-sub">--</span>
            <button type="button" id="bvHistoryCollapseToggle" class="roster-collapse-toggle bv-header-pin-right" aria-expanded="true" aria-controls="bvHistoryList" aria-label="Collapse Recent Races">
              <span class="roster-collapse-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 13V3m0 0L3.5 7.5M8 3l4.5 4.5"/></svg></span>
            </button>
          </div>
          <div id="bvHistoryList" class="bv-history-list bv-collapsible-body"></div>
        </section>
      </div>
    `;
  }

  // Local preview switch: file:// uses mock rows; add #sample_off to disable it.
  // Published pages always use the live Worker branch below.
  function isLocalSamplePreviewMode() {
    const protocol = window.location.protocol;
    const host = String(window.location.hostname || '').toLowerCase();
    const params = new URLSearchParams(window.location.search || '');
    const hashParts = String(window.location.hash || '').toLowerCase().replace(/^#/, '').split(/[&=]/);
    const sampleOff = hashParts.includes('sample_off');
    const localFile = protocol === 'file:';
    const localServer = (host === 'localhost' || host === '127.0.0.1') && params.get('sample') === 'on';
    return !sampleOff && (localFile || localServer);
  }

  function buildLocalBayviewSampleData() {
    const profiles = [
      { winner: 'Animosity-', nationality: 'Brazil', countryCode: 'br', car: 'Corolla AE86', wins: 106, bestTime: '1:08.33', totalPrizeValue: 212000 },
      { winner: 'Kix_34', nationality: 'Turkey', countryCode: 'tr', car: 'Skyline GT-R', wins: 95, bestTime: '1:09.73', totalPrizeValue: 190000 },
      { winner: 'Viltrumite', nationality: 'Brazil', countryCode: 'br', car: 'Skyline GT-R', wins: 57, bestTime: '1:08.80', totalPrizeValue: 114000 },
      { winner: 'Nyvi', nationality: 'Brazil', countryCode: 'br', car: 'Corolla AE86', wins: 48, bestTime: '1:09.12', totalPrizeValue: 96000 },
      { winner: 'Zorayz', nationality: 'Pakistan', countryCode: 'pk', car: '350Z', wins: 42, bestTime: '1:09.04', totalPrizeValue: 84000 },
      { winner: 'slwbro', nationality: 'Philippines', countryCode: 'ph', car: 'Corolla AE86', wins: 38, bestTime: '1:09.18', totalPrizeValue: 76000 },
      { winner: 'J0gr', nationality: 'Ukraine', countryCode: 'ua', car: 'Corolla AE86', wins: 31, bestTime: '1:09.26', totalPrizeValue: 62000 },
      { winner: 'Breezzy_', nationality: 'Canada', countryCode: 'ca', car: 'Supra', wins: 27, bestTime: '1:09.41', totalPrizeValue: 54000 },
      { winner: 'HeyMao', nationality: 'Japan', countryCode: 'jp', car: 'Civic Si', wins: 21, bestTime: '1:09.55', totalPrizeValue: 42000 },
      { winner: 'treav0r8507', nationality: 'Poland', countryCode: 'pl', car: '350Z', wins: 18, bestTime: '1:09.68', totalPrizeValue: 36000 }
    ];
    const now = Date.now();
    const totalRaces = 1128;
    const races = Array.from({ length: 10 }, (_, idx) => {
      const raceNumber = totalRaces - 9 + idx;
      const winnerProfile = profiles[idx % profiles.length];
      const finishedAt = now - ((9 - idx) * 6 * 60 * 1000);
      const winnerTime = '1:08.' + String(33 + idx * 4).padStart(2, '0');
      const players = Array.from({ length: 6 }, (_, placeIdx) => {
        const profile = profiles[(idx + placeIdx) % profiles.length];
        const time = placeIdx === 0 ? winnerTime : '1:0' + (9 + Math.floor(placeIdx / 3)) + '.' + String(12 + idx + placeIdx * 7).padStart(2, '0');
        return {
          pos: String(placeIdx + 1),
          name: profile.winner,
          time: time,
          pay: placeIdx === 0 ? '$2,000' : '',
          state: 'finished'
        };
      });
      return {
        id: 'sample-race-' + raceNumber,
        raceNumber: raceNumber,
        finishedAt: finishedAt,
        updatedAt: finishedAt,
        kind: 'Highway Race',
        where: 'Bayview Highway',
        winner: winnerProfile.winner,
        winnerTime: winnerTime,
        winnerPrize: '$2,000',
        final: true,
        totalRows: players.length,
        players: players
      };
    }).reverse();
    return {
      profiles: Object.fromEntries(profiles.map(p => [p.winner.toLowerCase(), {
        nationality: p.nationality,
        countryCode: p.countryCode,
        car: p.car,
        source: 'LOCAL_SAMPLE'
      }])),
      data: {
        updatedAt: new Date(now).toISOString(),
        revision: 1,
        totalRaces: totalRaces,
        uniqueWinners: profiles.length,
        uniquePlayers: profiles.length,
        lastRace: races[0],
        ranking: profiles.map((p, idx) => ({
          rank: idx + 1,
          winner: p.winner,
          wins: p.wins,
          lastAt: races.find(r => r.winner === p.winner)?.finishedAt || now,
          bestTime: p.bestTime,
          totalPrizeValue: p.totalPrizeValue,
          totalPrize: formatMoney(p.totalPrizeValue),
          lastRaceNumber: races.find(r => r.winner === p.winner)?.raceNumber || totalRaces,
          lastRaceId: races.find(r => r.winner === p.winner)?.id || races[0].id
        })),
        races: races
      }
    };
  }
  function wireDashboardLogic(appEl) {
    wireGoatCupLiveBroadcast();
    ensureTzTooltipDelegation();

    const PROFILES_CACHE_KEY = 'wotan_bv_driver_profiles_v3';
    const localClaimOverrides = {};
    function loadProfilesCache() {
      try {
        const raw = localStorage.getItem(PROFILES_CACHE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (_) {
        return {};
      }
    }
    function saveProfilesCache(profiles) {
      try {
        if (!profiles || typeof profiles !== 'object' || !Object.keys(profiles).length) return;
        // Last-good union (badgekeep1): the cache only ever grows.
        // A partial state can never overwrite a fuller cache, and a
        // poisoned cache record heals field-by-field (country lock
        // included) instead of shrinking the known profiles.
        const existing = loadProfilesCache();
        const merged = Object.assign({}, existing);
        Object.keys(profiles).forEach(k => { merged[k] = mergeProfileRecord(merged[k], profiles[k]); });
        if (Object.keys(merged).length < Object.keys(existing).length) return;
        localStorage.setItem(PROFILES_CACHE_KEY, JSON.stringify(merged));
      } catch (_) {}
    }

    const initialCachedProfiles = loadProfilesCache();
    const state = {
      data: null,
      revSeen: -1,
      connKind: 'connecting',
      connText: 'SYNCING',
      filter: '',
      sortBy: 'wins',
      skullRanking: Object.create(null),
      skullRankingLoaded: false,
      streakRanking: Object.create(null),
      streakRankingLoaded: false,
      carRanking: [],
      carRankingMeta: null,
      carRankingLoaded: false,
      carSortBy: 'wins',
      carSortDir: 'desc',
      page: 1,
      rankingCollapsed: false,
      historyCollapsed: false,
      expandedRaces: new Set(),
      freshFlash: false,
      timer: null,
      serverClockOffsetMs: 0,
      profiles: initialCachedProfiles,
      profilesLoaded: Object.keys(initialCachedProfiles).length > 0,
      archiveRaces: [],
      archiveById: new Map()
    };

    const topStatusPill = document.getElementById('bvTopStatusPill');
    const topStatusText = document.getElementById('bvTopStatusText');
    const heroTimerFrame = document.getElementById('bvHeroTimerFrame');
    const nextRacePill = document.getElementById('bvNextRacePill');
    const nextRaceVal = document.getElementById('bvNextRaceVal');
    const raceRunningPill = document.getElementById('bvRaceRunningPill');
    const raceRunningLabel = document.getElementById('bvRaceRunningLabel');
    const raceRunningVal = document.getElementById('bvRaceRunningVal');
    const lastWinnerMount = document.getElementById('bvLastWinnerSpotlight');
    const podiumMount = document.getElementById('bvPodiumMount');
    const totalWinnersBadge = document.getElementById('bvTotalWinnersBadge');
    const totalRacesBadge = document.getElementById('bvTotalRacesBadge');
    const totalPlayersBadge = document.getElementById('bvTotalPlayersBadge');
    const totalClaimedBadge = document.getElementById('bvTotalClaimedBadge');
    const rankingCard = document.getElementById('bvRankingCard');
    const rankingBody = document.getElementById('bvRankingBody');
    const rankingCollapseToggle = document.getElementById('bvRankingCollapseToggle');
    const rankingTbody = document.getElementById('bvRankingTbody');
    const rankingTitleEl = rankingCard && rankingCard.querySelector('.bv-ranking-title-row > span');
    const rankingHeadRow = rankingCard && rankingCard.querySelector('.bv-table thead tr');
    const mobileCardsEl = document.getElementById('bvMobileCards');
    const paginationEl = document.getElementById('bvRankingPagination');
    const historyCard = document.getElementById('bvHistoryCard');
    const historyCountEl = document.getElementById('bvHistoryCount');
    const historyListEl = document.getElementById('bvHistoryList');
    const historyCollapseToggle = document.getElementById('bvHistoryCollapseToggle');
    const doombotControlsEl = document.getElementById('bvDoombotControls');
    const doombotCountEl = document.getElementById('bvDoombotCount');
    const doombotBandSelect = document.getElementById('bvDoombotBand');
    const rankingTableEl = rankingCard ? rankingCard.querySelector('.bv-table') : null;
    const raceLookup = new Map();
    // DOOMBOT table state: archive loads lazily, only when the section is
    // about to be seen; readings are cached per driver for the session.
    let doombotActivated = false;
    let doombotLoadStarted = false;
    let doombotData = null;
    let doombotLoadedAt = 0;
    let doombotExcomRows = null; // 3 excommunicado drivers — DOOMBOT table ONLY, never in the winners/TOTAL RANKING table
    let doombotLoadError = false;
    let doombotSortMode = 'suspect';
    let doombotBandFilter = '';
    let doombotRenderSig = '';
    const doombotReadingCache = new Map();
    let doombotFlagged = new Map();
    function isWarnedDriver(name) {
      return doombotFlagged.has(String(name || '').trim().toLowerCase());
    }
    function warnedBestHtml(name, html) {
      return isWarnedDriver(name) ? '—' : html;
    }
    function anticheatFlagHtml(name) {
      const score = doombotFlagged.get(String(name || '').trim().toLowerCase());
      if (score == null) return '';
      if (!document.getElementById('bv-anticheat-flag-style')) {
        const st = document.createElement('style');
        st.id = 'bv-anticheat-flag-style';
        st.textContent = '.bv-anticheat-flag{display:inline-flex;align-items:center;justify-content:center;width:auto;height:auto;margin-left:6px;padding:0;border:0;border-radius:0;background:none;color:#ffd23d;font-size:22px;line-height:1;cursor:pointer;vertical-align:middle;flex:0 0 auto;animation:bv-anticheat-pulse 1.1s ease-in-out infinite;text-shadow:0 0 8px rgba(255,210,61,.75)}@keyframes bv-anticheat-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.28);opacity:.72}}';
        document.head.appendChild(st);
      }
      const label = `DOOMBOT ${score}/100. Open statistics`;
      return `<button type="button" class="bv-anticheat-flag" data-player-profile="${esc(name)}" data-profile-tab-target="statistics" title="${esc(label)}" aria-label="${esc(label)}">⚠</button>`;
    }
    let anticheatLoadStarted = false;
    function loadAnticheatFlags() {
      if (anticheatLoadStarted) return;
      anticheatLoadStarted = true;
      const start = () => {
        const ready = window.WotanDoombot ? Promise.resolve(true)
          : (window.__bvVital ? window.__bvVital.load('profile').catch(() => false) : Promise.resolve(false));
        ready.then(() => {
          const api = window.WotanDoombot;
          if (!api || typeof api.loadData !== 'function' || typeof api.flagged !== 'function') return; return api.loadData().then(data => {
            doombotData = data; doombotLoadedAt = Date.now();
            doombotFlagged = new Map(api.flagged(data).map(f => [String(f.name).trim().toLowerCase(), f.score]));
            doombotReadingCache.clear();
            doombotRenderSig = '';
            if (doombotFlagged.size) renderRankingViews(); if (state.sortBy === 'doombot') renderDoombotTable(true);
          });
        }).catch(e => { });
      };
      // Plain timer, not requestIdleCallback: the live page is never
      // idle enough for it to fire reliably.
      setTimeout(start, 500);
    }
    // Kick once on a timer too: the first ranking render can happen
    // before this definition executes, and live updates may not
    // re-render the ranking for a long while.
    setTimeout(loadAnticheatFlags, 6000);
    // Triangle click always lands on STATISTICS (capture, before any
    // generic profile opener that would default to PROFILE).
    document.addEventListener('click', ev => {
      const flag = ev.target && ev.target.closest ? ev.target.closest('.bv-anticheat-flag') : null;
      if (!flag || !window.WotanBayviewProfilePopup) return;
      ev.preventDefault(); ev.stopPropagation();
      window.WotanBayviewProfilePopup.open(flag.getAttribute('data-player-profile') || '', { tab: 'statistics' });
    }, true);
    // ===== COUNTRY feature: flag popup, COUNTRY filter, world heat map =====
    // Aggregates derive ONLY from the sanitized ranking the table already
    // shows (state.data.ranking minus banned/excommunicado names) joined
    // with driver profiles. Excommunicado wins/times never enter here.
    const COUNTRY_NAME_CODE = {
      turkey: 'tr', turquia: 'tr', 'türkiye': 'tr', turkiye: 'tr',
      philippines: 'ph', hungary: 'hu', egypt: 'eg', polony: 'pl', poland: 'pl',
      'reunion iceland': 're', reunion: 're', 'réunion': 're',
      'north korea': 'kp', 'south korea': 'kr', korea: 'kr',
      'united states': 'us', 'united kingdom': 'gb', brazil: 'br', brasil: 'br',
      ukraine: 'ua', malaysia: 'my', martinique: 'mq', germany: 'de', france: 'fr'
    };
    function countryKeyOf(nat, code) {
      const n = String(nat || '').trim();
      let c = String(code || '').trim().toLowerCase();
      if (!/^[a-z]{2}$/.test(c)) c = COUNTRY_NAME_CODE[n.toLowerCase()] || resolveFlagCode(n, '') || '';
      if (!/^[a-z]{2}$/.test(c)) c = '';
      const name = (n ? normalizeCountryName(n, c) : '') || n || c.toUpperCase();
      return { code: c, key: c || n.toLowerCase(), name };
    }
    // countrytrophies1 (owner 2026-12-31): GOLD/SILVER/BRONZE/TOTAL from
    // podium finishes (pos 1/2/3) in the official history archive, 100%
    // of players: every profile with a country, every ranked driver and
    // every podium finisher is listed; finishers with no known country go
    // to an explicit UNKNOWN row so country sums == archive podium total.
    // Banned/censored/DQ entries and banned/excommunicado names never
    // enter (standing rule). Until the archive lands, gold falls back to
    // ranking wins and silver/bronze show 0; the urgent archive load is
    // kicked by the country view and re-renders when it arrives.
    let countryAggCache = { sig: '', list: null };
    function buildCountryAggregates() {
      const races = state.archiveRaces || [];
      const sig = races.length + '|' + Object.keys(state.profiles || {}).length + '|' + ((state.data && state.data.ranking) || []).length;
      if (countryAggCache.sig === sig && countryAggCache.list) return countryAggCache.list;
      const players = new Map();
      const pkey = name => {
        const raw = String(name || '').trim();
        if (!raw) return '';
        try { return (typeof aliasCanonicalKey === 'function' && aliasCanonicalKey(raw)) || raw.toLowerCase(); }
        catch (_) { return raw.toLowerCase(); }
      };
      const ensure = name => {
        const k = pkey(name);
        if (!k) return null;
        let p = players.get(k);
        if (!p) { p = { name: String(name), wins: 0, gold: 0, silver: 0, bronze: 0, total: 0, bestTime: '', car: '', prof: null }; players.set(k, p); }
        return p;
      };
      Object.values(state.profiles || {}).forEach(prof => {
        if (!prof || !(prof.nationality || prof.countryCode)) return;
        const name = prof.nickname || prof.name || '';
        if (!name || isBannedDriverName(name)) return;
        const p = ensure(name);
        if (p && !p.prof) { p.prof = { ...prof, nickname: p.name }; if (prof.car) p.car = String(prof.car); }
      });
      ((state.data && state.data.ranking) || []).forEach(r => {
        if (!r || !r.winner || isBannedDriverName(r.winner)) return;
        const p = ensure(r.winner);
        if (!p) return;
        p.wins = Math.max(0, Number(r.wins || 0));
        if (r.bestTime) p.bestTime = String(r.bestTime);
        const prof = getDriverProfile(r.winner);
        if (prof && !p.prof) p.prof = { ...prof, nickname: p.name };
        if (prof && prof.car && !p.car) p.car = String(prof.car);
      });
      let podium = { gold: 0, silver: 0, bronze: 0 };
      races.forEach(race => {
        (race.players || []).forEach(pl => {
          if (!pl || !pl.name || pl.censored || pl.banned || isBannedDriverName(pl.name)) return;
          // country2: 100% literal - every archive player is counted and
          // listable (known country or UNKNOWN), zero trophies included.
          const p = ensure(pl.name);
          if (!p || pl.state === 'dq') return;
          const pos = Number(pl.pos);
          if (pos !== 1 && pos !== 2 && pos !== 3) return;
          if (pos === 1) { p.gold += 1; podium.gold += 1; }
          else if (pos === 2) { p.silver += 1; podium.silver += 1; }
          else { p.bronze += 1; podium.bronze += 1; }
        });
      });
      const archiveReady = races.length > 0;
      const byKey = new Map();
      players.forEach(p => {
        if (!archiveReady) p.gold = p.wins;
        p.total = p.gold + p.silver + p.bronze;
        const prof = p.prof || getDriverProfile(p.name);
        const ck = (prof && (prof.nationality || prof.countryCode))
          ? countryKeyOf(prof.nationality, prof.countryCode)
          : { key: '__unknown', code: '', name: 'UNKNOWN' };
        if (!ck.key) return;
        let agg = byKey.get(ck.key);
        if (!agg) { agg = { key: ck.key, code: ck.code, name: ck.name, gold: 0, silver: 0, bronze: 0, total: 0, players: [] }; byKey.set(ck.key, agg); }
        if (!agg.code && ck.code) agg.code = ck.code;
        agg.gold += p.gold; agg.silver += p.silver; agg.bronze += p.bronze; agg.total += p.total;
        agg.players.push(p);
      });
      const list = Array.from(byKey.values()).sort((a, b) =>
        (b.total - a.total) || (b.gold - a.gold) || (b.silver - a.silver) || a.name.localeCompare(b.name));
      list.forEach((agg, idx) => {
        agg.rank = idx + 1;
        agg.podium = podium;
        agg.archiveReady = archiveReady;
        agg.players.sort((a, b) => (b.total - a.total) || (b.gold - a.gold) || (b.silver - a.silver) || a.name.localeCompare(b.name));
      });
      countryAggCache = { sig, list };
      return list;
    }
    function countryFlagBtnHtml(nat, code, innerHtml, cls) {
      const ck = countryKeyOf(nat, code);
      if (!ck.key || !innerHtml) return innerHtml || '';
      return `<button type="button" class="${cls} bv-country-flag-btn" data-country-open="${esc(ck.key)}" data-country-name="${esc(ck.name)}" data-country-code="${esc(ck.code)}" title="${esc(ck.name)} — trophies by country" aria-label="Open ${esc(ck.name)} country ranking">${innerHtml}</button>`;
    }
    function flagSqHtml(nat, code) {
      const badge = (nat || code) ? renderFlagBadgeHtml(nat, code) : '';
      return badge ? countryFlagBtnHtml(nat, code, badge, 'bv-flag-sq') : '';
    }
    let countryBestTimesCache = { sig: '', byKey: new Map() };
    async function loadCountryBestTimes(agg) {
      const names = new Map(agg.players.map(p => [p.name.toLowerCase(), p]));
      if (!(state.archiveRaces && state.archiveRaces.length) && !isLocalSamplePreviewMode()) {
        try { await fetchArchiveFallback(true); } catch (_) {} // user demand: urgent, never idle-queued
      }
      const sig = agg.key + '|' + ((state.archiveRaces || []).length) + '|' + agg.players.length;
      if (countryBestTimesCache.sig === sig && countryBestTimesCache.byKey.has(agg.key)) {
        return countryBestTimesCache.byKey.get(agg.key);
      }
      const best = new Map();
      const consider = (name, timeStr, car, raceNumber) => {
        const player = names.get(String(name || '').trim().toLowerCase());
        if (!player || isBannedDriverName(name)) return;
        const ms = parseRaceMs(timeStr);
        if (!Number.isFinite(ms) || ms <= 0) return;
        const cur = best.get(player.name.toLowerCase());
        if (!cur || ms < cur.ms) best.set(player.name.toLowerCase(), { name: player.name, wins: player.wins, ms, time: formatRaceTime(timeStr), car: String(car || player.car || ''), raceNumber: raceNumber || 0 });
      };
      (state.archiveRaces || []).forEach(race => {
        (race.players || []).forEach(pl => {
          if (!pl || pl.censored || pl.banned || pl.state === 'dq') return;
          consider(pl.name, pl.time, pl.car, race.raceNumber);
        });
      });
      agg.players.forEach(p => consider(p.name, p.bestTime, p.car, 0));
      let rows = Array.from(best.values()).sort((a, b) => a.ms - b.ms);
      // Marked pre-reset best time (EXCOMMUNICADO) stays listed until a
      // faster new time replaces it or pushes it out of the top 10.
      const seenReset = new Set();
      __bvExcomResets.concat(RESET_DRIVERS_SEED).forEach(r => {
        if (!r || !r.countryBestTime) return;
        const key = String(r.label || '').trim().toLowerCase();
        if (!key || seenReset.has(key)) return;
        seenReset.add(key);
        const sameCountry = String(r.countryCode || '').toLowerCase() === String(agg.code || '').toLowerCase()
          || String(r.nationality || '').trim().toLowerCase() === String(agg.name || '').trim().toLowerCase();
        if (!sameCountry) return;
        const markedMs = parseRaceMs(r.countryBestTime.time);
        if (!Number.isFinite(markedMs) || markedMs <= 0) return;
        const existing = rows.find(row => row.name.toLowerCase() === key);
        if (existing && existing.ms <= markedMs) return;
        const player = agg.players.find(p => p.name.toLowerCase() === key);
        rows = rows.filter(row => row.name.toLowerCase() !== key);
        rows.push({
          name: r.label, wins: player ? player.wins : 0, ms: markedMs,
          time: formatRaceTime(r.countryBestTime.time), car: r.countryBestTime.car || '',
          raceNumber: 0, excommunicadoReset: true,
        });
        rows.sort((a, b) => a.ms - b.ms);
      });
      rows = rows.slice(0, 10);
      if (countryBestTimesCache.sig !== sig) countryBestTimesCache = { sig, byKey: new Map() };
      countryBestTimesCache.byKey.set(agg.key, rows);
      return rows;
    }
    function closeCountryPopup() {
      const modal = document.getElementById('bvCountryModal');
      if (modal) modal.remove();
    }
    function openCountryPopup(key, fallbackName, fallbackCode) {
      const aggs = buildCountryAggregates();
      let agg = aggs.find(a => a.key === key || a.name.toLowerCase() === String(key || '').toLowerCase());
      if (!agg) {
        const ck = countryKeyOf(fallbackName || key, fallbackCode || '');
        agg = { key: ck.key || String(key || ''), code: ck.code, name: ck.name || String(fallbackName || key || ''), total: 0, players: [], rank: 0 };
      }
      closeCountryPopup();
      const modal = document.createElement('div');
      modal.id = 'bvCountryModal';
      modal.className = 'bv-country-modal';
      // Flag hero fills the whole left column; the country code sits BEHIND
      // the image as an always-visible fallback, so the panel is never bare
      // while the flag loads or if it fails (country1 bug: lone <img> with
      // fallback only on error = empty panel until load/error).
      const flagHero = `<div class="bv-country-flag-hero" aria-hidden="true"><span class="bv-country-flag-fallback">${esc((agg.code || agg.name.slice(0, 2)).toUpperCase())}</span>${agg.code ? `<img class="bv-country-flag-hero-img" src="https://flagcdn.com/w1280/${esc(agg.code)}.png" alt="" onerror="this.remove()">` : ''}</div>`;
      const COUNTRY_PLAYERS_CHUNK = 200;
      const countryPlayerRowHtml = (p, idx) => `
        <div class="bv-country-player-row">
          <span class="bv-rank-badge ${rankClass(idx + 1)}">${idx + 1}</span>
          <span class="bv-country-player-name"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(p.name)}" title="Open ${esc(p.name)} profile">${esc(p.name)}</button>${verifiedSealHtml(p.prof, p.name)}<small>${esc(minifyCarName(p.car) || p.car || '—')}${p.bestTime && !isWarnedDriver(p.name) ? ' · BEST ' + esc(formatRaceTime(p.bestTime)) : ''}</small></span>
          <span class="bv-country-player-wins" title="Gold / Silver / Bronze / Total podium trophies">🥇 ${esc((p.gold||0).toLocaleString('en-US'))} · 🥈 ${esc((p.silver||0).toLocaleString('en-US'))} · 🥉 ${esc((p.bronze||0).toLocaleString('en-US'))} · 🏆 ${esc((p.total||0).toLocaleString('en-US'))}</span>
        </div>`;
      const countryMoreHtml = shown => shown < agg.players.length
        ? `<button type="button" class="bv-country-more" data-country-more>SHOW MORE — ${shown.toLocaleString('en-US')} OF ${agg.players.length.toLocaleString('en-US')} PLAYERS</button>`
        : (agg.players.length > COUNTRY_PLAYERS_CHUNK ? `<p class="bv-country-note">ALL ${agg.players.length.toLocaleString('en-US')} PLAYERS LISTED</p>` : '');
      const topRows = agg.players.length
        ? agg.players.slice(0, COUNTRY_PLAYERS_CHUNK).map(countryPlayerRowHtml).join('') + countryMoreHtml(Math.min(COUNTRY_PLAYERS_CHUNK, agg.players.length))
        : '<div class="bv-empty">No drivers for this country yet.</div>';
      modal.innerHTML = `
        <section class="bv-country-dialog" role="dialog" aria-modal="true" aria-label="${esc(agg.name)} country ranking">
          <button type="button" class="bv-country-close" data-country-close aria-label="Close">×</button>
          <div class="bv-country-left">
            ${flagHero}
            <div class="bv-country-left-shade" aria-hidden="true"></div>
            <div class="bv-country-left-content">
              <div class="bv-country-eyebrow">COUNTRY${agg.code ? ' // ' + esc(agg.code.toUpperCase()) : ''}</div>
              <h3 class="bv-country-name">${esc(agg.name)}</h3>
              <div class="bv-country-total-label">TOTAL PODIUM TROPHIES</div>
              <div class="bv-country-total"><span class="bv-country-total-ico">🏆</span>${esc(agg.total.toLocaleString('en-US'))}</div>
              <div class="bv-country-meta">${agg.rank ? `<span class="bv-country-chip">COUNTRY RANK <strong>#${agg.rank}</strong> OF ${aggs.length}</span>` : ''}<span class="bv-country-chip"><strong>${agg.players.length}</strong> ${agg.players.length === 1 ? 'PLAYER' : 'PLAYERS'}</span><span class="bv-country-chip">🥇 <strong>${(agg.gold||0).toLocaleString('en-US')}</strong></span><span class="bv-country-chip">🥈 <strong>${(agg.silver||0).toLocaleString('en-US')}</strong></span><span class="bv-country-chip">🥉 <strong>${(agg.bronze||0).toLocaleString('en-US')}</strong></span></div>
            </div>
          </div>
          <div class="bv-country-right">
            <nav class="bv-country-tabs" role="tablist">
              <button type="button" role="tab" data-country-tab="players" class="active">ALL PLAYERS</button>
              <button type="button" role="tab" data-country-tab="times">BEST TIMES</button>
            </nav>
            <div class="bv-country-tab-body" data-country-body="players">${topRows}</div>
            <div class="bv-country-tab-body" data-country-body="times" hidden><div class="bv-empty">READING THE OFFICIAL HISTORY…</div></div>
          </div>
        </section>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', ev => {
        if (ev.target === modal || ev.target.closest('[data-country-close]')) { closeCountryPopup(); return; }
        const moreBtn = ev.target.closest('[data-country-more]');
        if (moreBtn) {
          const shown = Number(modal.dataset.countryPlayersShown || COUNTRY_PLAYERS_CHUNK);
          const next = Math.min(shown + COUNTRY_PLAYERS_CHUNK, agg.players.length);
          modal.dataset.countryPlayersShown = String(next);
          moreBtn.insertAdjacentHTML('beforebegin', agg.players.slice(shown, next).map((p, i) => countryPlayerRowHtml(p, shown + i)).join(''));
          if (next < agg.players.length) moreBtn.textContent = `SHOW MORE — ${next.toLocaleString('en-US')} OF ${agg.players.length.toLocaleString('en-US')} PLAYERS`;
          else moreBtn.outerHTML = `<p class="bv-country-note">ALL ${agg.players.length.toLocaleString('en-US')} PLAYERS LISTED</p>`;
          return;
        }
        const tab = ev.target.closest('[data-country-tab]');
        if (!tab) return;
        modal.querySelectorAll('[data-country-tab]').forEach(b => b.classList.toggle('active', b === tab));
        modal.querySelectorAll('[data-country-body]').forEach(body => { body.hidden = body.getAttribute('data-country-body') !== tab.getAttribute('data-country-tab'); });
        if (tab.getAttribute('data-country-tab') === 'times' && !modal.dataset.timesLoaded) {
          modal.dataset.timesLoaded = '1';
          loadCountryBestTimes(agg).then(rows => {
            const body = modal.querySelector('[data-country-body="times"]');
            if (!body || !document.body.contains(modal)) return;
            body.innerHTML = rows.length ? `
              <div class="bv-country-times-head"><span>#</span><span>DRIVER</span><span>BEST TIME</span><span>CAR</span><span>🏆</span></div>
              ${rows.map((r, idx) => `
              <div class="bv-country-time-row">
                <span class="bv-rank-badge ${rankClass(idx + 1)}">${idx + 1}</span>
                <span class="bv-country-player-name"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(r.name)}" title="Open ${esc(r.name)} profile">${esc(r.name)}</button>${r.excommunicadoReset ? ' <span class="bv-excom-race-tag">BANNED · ANNULLED</span>' : ''}${r.raceNumber ? `<small>RACE #${esc(r.raceNumber)}</small>` : ''}</span>
                <span class="bv-mono bv-country-time-val">${warnedBestHtml(r.name, esc(r.time))}</span>
                <span class="bv-country-time-car" title="${esc(r.car)}">${esc(minifyCarName(r.car) || r.car || '—')}</span>
                <span class="bv-mono">${esc(r.wins.toLocaleString('en-US'))}</span>
              </div>`).join('')}
              <p class="bv-country-note">Best recorded time per ${esc(agg.name)} driver · official history archive.</p>`
              : '<div class="bv-empty">No recorded times for this country yet.</div>';
          }).catch(() => {
            const body = modal.querySelector('[data-country-body="times"]');
            if (body) body.innerHTML = '<div class="bv-empty">Best times are temporarily unavailable.</div>';
          });
        }
      });
      const closeBtn = modal.querySelector('[data-country-close]');
      if (closeBtn) closeBtn.focus();
    }
    // Country clicks (flag buttons, country rows, map shapes, chips).
    // Capture phase + stopPropagation: flag opens the country, never the
    // driver profile. Player-profile buttons are left to the profile popup.
    document.addEventListener('click', ev => {
      const el = ev.target && ev.target.closest ? ev.target.closest('[data-country-open]') : null;
      if (!el) return;
      if (ev.target.closest('[data-player-profile]')) return;
      ev.preventDefault();
      ev.stopPropagation();
      openCountryPopup(el.getAttribute('data-country-open') || '', el.getAttribute('data-country-name') || '', el.getAttribute('data-country-code') || '');
    }, true);
    document.addEventListener('keydown', ev => {
      if (ev.key !== 'Escape') return;
      if (document.getElementById('bvCountryModal')) { closeCountryPopup(); return; }
      if (countryMapOpen) { countryMapOpen = false; renderRankingViews(); }
    });
    function renderCountryRankingView() {
      if (!(state.archiveRaces && state.archiveRaces.length) && !isLocalSamplePreviewMode()) {
        try { fetchArchiveFallback(true); } catch (_) {}
      }
      const aggs = buildCountryAggregates();
      const q = String(state.filter || '').trim().toLowerCase();
      const visible = aggs.filter(a => !q || a.name.toLowerCase().includes(q) || (a.players[0] && a.players[0].name.toLowerCase().includes(q)));
      if (searchInput) searchInput.placeholder = 'Search country or top player...';
      if (rankingTitleEl) rankingTitleEl.innerHTML = 'COUNTRY RANKING <span class="hud-header-accent">//</span> TROPHIES BY NATION';
      if (rankingHeadRow) {
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">POS</th><th class="bv-th-flag">FLAG</th><th class="bv-th-country">COUNTRY</th>
          <th class="bv-th-medal" title="Gold trophies: 1st-place finishes in the official history">🥇 GOLD</th>
          <th class="bv-th-medal" title="Silver trophies: 2nd-place finishes in the official history">🥈 SILVER</th>
          <th class="bv-th-medal" title="Bronze trophies: 3rd-place finishes in the official history">🥉 BRONZE</th>
          <th class="bv-th-wins" title="Total podium trophies: gold + silver + bronze, 100% of players (UNKNOWN = no known country)">TOTAL</th>
          <th class="bv-th-players">PLAYERS</th><th class="bv-th-nick bv-th-top1">TOP 1 PLAYER</th><th class="bv-th-top1-trophies">TOTAL TROPHIES (TOP 1)</th>`;
      }
      const maxTotal = Math.max(1, ...aggs.map(a => a.total));
      if (rankingTbody) {
        rankingTbody.innerHTML = visible.length ? visible.map(a => {
          const top = a.players[0];
          return `<tr class="bv-country-row${a.rank <= 3 ? ' bv-row-' + a.rank : ''}" data-country-open="${esc(a.key)}" data-country-name="${esc(a.name)}" data-country-code="${esc(a.code)}" title="Open ${esc(a.name)}">
            <td class="bv-td-pos"><span class="bv-rank-badge ${rankClass(a.rank)}">${esc(a.rank)}</span></td>
            <td class="bv-td-flag">${flagSqHtml(a.name, a.code)}</td>
            <td class="bv-driver-cell bv-country-cell"><span class="bv-country-row-name">${esc(a.name)}</span></td>
            <td class="bv-mono bv-td-medal bv-medal-gold"><div class="bv-win-trophy-wrap"><span class="bv-mono bv-num bv-num-medal">${esc((a.gold||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(1, false, false)}</div></td>
            <td class="bv-mono bv-td-medal bv-medal-silver"><div class="bv-win-trophy-wrap"><span class="bv-mono bv-num bv-num-medal">${esc((a.silver||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(2, false, false)}</div></td>
            <td class="bv-mono bv-td-medal bv-medal-bronze"><div class="bv-win-trophy-wrap"><span class="bv-mono bv-num bv-num-medal">${esc((a.bronze||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(3, false, false)}</div></td>
            <td class="bv-td-wins bv-td-total"><div class="bv-win-trophy-wrap"><span class="bv-mono bv-num bv-num-total">${esc(a.total.toLocaleString('en-US'))}</span>${buildRankTrophyHtml(1, false, false)}</div></td>
            <td class="bv-mono bv-td-players"><span class="bv-num bv-num-players">${esc(a.players.length)}</span></td>
            <td class="bv-driver-cell bv-td-top1">${top ? `<button type="button" class="bv-driver-name-only" data-player-profile="${esc(top.name)}" title="Open ${esc(top.name)} profile">${esc(top.name)}</button>${verifiedSealHtml(top.prof, top.name)}` : '—'}</td>
            <td class="bv-mono bv-td-top1-trophies">${top ? `<div class="bv-win-trophy-wrap"><span class="bv-mono bv-num bv-num-top1">${esc((top.total||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(1, false, false)}</div>` : '—'}</td>
          </tr>`;
        }).join('') : '<tr><td colspan="10" class="bv-empty">No country matches this filter.</td></tr>';
      }
      if (mobileCardsEl) {
        mobileCardsEl.innerHTML = visible.length ? `<div class="bv-mob-rank-table is-country">
          <div class="bv-mob-rank-thead"><span>#</span><span>FLG</span><span>COUNTRY</span><span>🥇</span><span>🥈</span><span>🥉</span><span>🏆 TOTAL</span><span>PLAYERS</span><span>TOP 1 PLAYER</span><span>🏆 (TOP 1)</span></div>
          ${visible.map(a => { const top = a.players[0]; return `<div class="bv-mob-rank-row bv-mob-country-row ${rankClass(a.rank)}" data-country-open="${esc(a.key)}" data-country-name="${esc(a.name)}" data-country-code="${esc(a.code)}">
            <span class="bv-mob-pos"><span class="bv-rank-badge ${rankClass(a.rank)}">${esc(a.rank)}</span></span>
            <span class="bv-mob-nat">${countryFlagBtnHtml(a.name, a.code, renderFlagBadgeHtml(a.name, a.code), 'bv-mob-flag-btn')}</span>
            <span class="bv-mob-country-name">${esc(a.name)}</span>
            <span class="bv-mono bv-medal-gold"><span class="bv-num bv-num-medal">${esc((a.gold||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(1, true, false)}</span>
            <span class="bv-mono bv-medal-silver"><span class="bv-num bv-num-medal">${esc((a.silver||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(2, true, false)}</span>
            <span class="bv-mono bv-medal-bronze"><span class="bv-num bv-num-medal">${esc((a.bronze||0).toLocaleString('en-US'))}</span>${buildRankTrophyHtml(3, true, false)}</span>
            <span class="bv-mob-wins bv-mono"><span class="bv-num bv-num-total">${esc(a.total.toLocaleString('en-US'))}</span>${buildRankTrophyHtml(1, true, false)}</span>
            <span class="bv-mono"><span class="bv-num bv-num-players">${esc(a.players.length)}</span></span>
            <span class="bv-mob-country-top">${top ? esc(top.name) : '—'}</span>
            <span class="bv-mob-wins bv-mono"><span class="bv-num bv-num-top1">${top ? esc((top.total||0).toLocaleString('en-US')) : '—'}</span>${top ? buildRankTrophyHtml(1, true, false) : ''}</span>
          </div>`; }).join('')}
        </div>` : '<div class="bv-empty">No country matches this filter.</div>';
      }
      if (paginationEl) paginationEl.innerHTML = '';
      if (typeof window.__bvSyncFloatingThead === 'function') requestAnimationFrame(window.__bvSyncFloatingThead);
    }
    // ===== World heat map (lazy geometry asset, only on globe click) =====
    let countryMapOpen = false;
    let countryMapLoadPromise = null;
    const countryMapWrapEl = document.getElementById('bvCountryMapWrap');
    const rankingTableWrapEl = rankingCard ? rankingCard.querySelector('.bv-table-wrap') : null;
    const countryGlobeBtn = document.getElementById('bvCountryMapBtn');
    function syncCountryMapVisibility() {
      if (countryMapWrapEl) countryMapWrapEl.hidden = !countryMapOpen;
      if (rankingTableWrapEl) rankingTableWrapEl.style.display = countryMapOpen ? 'none' : '';
      if (mobileCardsEl) mobileCardsEl.style.display = countryMapOpen ? 'none' : '';
      if (paginationEl) paginationEl.style.display = countryMapOpen ? 'none' : '';
      if (countryGlobeBtn) {
        countryGlobeBtn.setAttribute('aria-pressed', String(countryMapOpen));
        countryGlobeBtn.classList.toggle('is-active', countryMapOpen);
      }
    }
    function loadCountryMapAsset() {
      if (window.WOTAN_COUNTRY_MAP) return Promise.resolve(window.WOTAN_COUNTRY_MAP);
      if (!countryMapLoadPromise) {
        countryMapLoadPromise = new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'country-map.js?v=20261228country1';
          script.onload = () => resolve(window.WOTAN_COUNTRY_MAP);
          script.onerror = () => { countryMapLoadPromise = null; reject(new Error('country-map')); };
          document.head.appendChild(script);
        });
      }
      return countryMapLoadPromise;
    }
    function countryHeatFill(total, maxTotal) {
      if (!total) return '#10121c';
      const t = Math.sqrt(total / Math.max(1, maxTotal));
      const hue = Math.round(6 + t * 36);
      const light = Math.round(17 + t * 36);
      return `hsl(${hue} 88% ${light}%)`;
    }
    function renderCountryMapView() {
      syncCountryMapVisibility();
      if (doombotControlsEl) doombotControlsEl.hidden = true;
      if (rankingBody) rankingBody.classList.remove('is-doombot-mode');
      if (rankingTableEl) rankingTableEl.classList.remove('bv-doombot-rank-table');
      if (rankingTitleEl) rankingTitleEl.innerHTML = 'WORLD MAP <span class="hud-header-accent">//</span> TROPHIES BY COUNTRY';
      if (!countryMapWrapEl) return;
      const aggs = buildCountryAggregates();
      const byCode = new Map(aggs.filter(a => a.code).map(a => [a.code, a]));
      const sig = aggs.map(a => a.key + ':' + a.total).join('|');
      if (countryMapWrapEl.dataset.sig === sig && countryMapWrapEl.querySelector('svg')) return;
      countryMapWrapEl.dataset.sig = sig;
      const map = window.WOTAN_COUNTRY_MAP || { viewBox: '0 0 1000 500', paths: {}, names: {} };
      const maxTotal = Math.max(1, ...aggs.map(a => a.total));
      const totalTrophies = aggs.reduce((s, a) => s + a.total, 0);
      const pathsHtml = Object.keys(map.paths).map(code => {
        const agg = byCode.get(code);
        const label = agg ? agg.name : (map.names[code] || code.toUpperCase());
        return `<path class="bv-map-country${agg ? ' has-data' : ''}" d="${map.paths[code]}" fill="${countryHeatFill(agg ? agg.total : 0, maxTotal)}"${agg ? ` data-country-open="${esc(agg.key)}" data-country-name="${esc(agg.name)}" data-country-code="${esc(agg.code)}" tabindex="0" role="button" aria-label="${esc(agg.name)}: ${agg.total} trophies"` : ''}><title>${esc(label)}${agg ? ' — 🏆 ' + agg.total.toLocaleString('en-US') : ''}</title></path>`;
      }).join('');
      const noShape = aggs.filter(a => !a.code || !map.paths[a.code]);
      countryMapWrapEl.innerHTML = `
        <div class="bv-map-head">
          <span class="bv-map-head-title">🌍 WORLD HEAT MAP <span class="hud-header-accent">//</span> HOVER A COUNTRY · CLICK TO OPEN</span>
          <span class="bv-map-head-meta">🏆 ${esc(totalTrophies.toLocaleString('en-US'))} TROPHIES · ${aggs.length} COUNTRIES</span>
          <button type="button" class="bv-map-close" data-country-map-close aria-label="Close world map, back to table">× CLOSE MAP</button>
        </div>
        <div class="bv-map-stage">
          <svg class="bv-map-svg" viewBox="${esc(map.viewBox)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="World map heat by country trophies">
            <defs><pattern id="bvMapGrid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="rgba(255,60,40,.07)" stroke-width="1"/></pattern></defs>
            <rect x="0" y="0" width="1000" height="500" fill="url(#bvMapGrid)"></rect>
            ${pathsHtml}
          </svg>
          <div class="bv-map-scanlines" aria-hidden="true"></div>
          <div class="bv-map-tooltip" hidden></div>
        </div>
        <div class="bv-map-legend"><span>FEWER 🏆</span><span class="bv-map-legend-bar"></span><span>MORE 🏆</span><span class="bv-map-legend-max">TOP: ${esc((aggs[0] && aggs[0].name) || '—')} 🏆 ${esc(((aggs[0] && aggs[0].total) || 0).toLocaleString('en-US'))}</span></div>
        ${noShape.length ? `<div class="bv-map-noshape"><span>NO MAP SHAPE:</span>${noShape.map(a => `<button type="button" class="bv-map-chip" data-country-open="${esc(a.key)}" data-country-name="${esc(a.name)}" data-country-code="${esc(a.code)}">${renderFlagBadgeHtml(a.name, a.code)} ${esc(a.name)} 🏆 ${esc(a.total.toLocaleString('en-US'))}</button>`).join('')}</div>` : ''}`;
      const tooltip = countryMapWrapEl.querySelector('.bv-map-tooltip');
      const stage = countryMapWrapEl.querySelector('.bv-map-stage');
      const closeBtn = countryMapWrapEl.querySelector('[data-country-map-close]');
      if (closeBtn) closeBtn.addEventListener('click', () => { countryMapOpen = false; renderRankingViews(); });
      if (stage && tooltip) {
        stage.addEventListener('pointermove', ev => {
          const path = ev.target && ev.target.closest ? ev.target.closest('path.bv-map-country.has-data') : null;
          if (!path || ev.pointerType === 'touch') { tooltip.hidden = true; return; }
          const agg = byCode.get(path.getAttribute('data-country-code'));
          if (!agg) { tooltip.hidden = true; return; }
          tooltip.innerHTML = `
            <div class="bv-map-tip-head">${renderFlagBadgeHtml(agg.name, agg.code)}<strong>${esc(agg.name)}</strong><span>🏆 ${esc(agg.total.toLocaleString('en-US'))}</span></div>
            <div class="bv-map-tip-sub">COUNTRY RANK #${agg.rank} · ${agg.players.length} ${agg.players.length === 1 ? 'PLAYER' : 'PLAYERS'} · TOP 5</div>
            ${agg.players.slice(0, 5).map((p, idx) => `<div class="bv-map-tip-row"><span>${idx + 1}. ${esc(p.name)}</span><strong>🏆 ${esc(p.wins.toLocaleString('en-US'))}</strong></div>`).join('')}`;
          const rect = stage.getBoundingClientRect();
          const x = Math.min(Math.max(8, ev.clientX - rect.left + 14), Math.max(8, rect.width - 248));
          const y = Math.min(Math.max(8, ev.clientY - rect.top + 14), Math.max(8, rect.height - 190));
          tooltip.style.left = x + 'px';
          tooltip.style.top = y + 'px';
          tooltip.hidden = false;
        });
        stage.addEventListener('pointerleave', () => { tooltip.hidden = true; });
      }
    }
    if (countryGlobeBtn) {
      countryGlobeBtn.addEventListener('click', () => {
        if (countryMapOpen) { countryMapOpen = false; renderRankingViews(); return; }
        countryGlobeBtn.classList.add('is-loading');
        loadCountryMapAsset().then(() => {
          countryGlobeBtn.classList.remove('is-loading');
          countryMapOpen = true;
          renderRankingViews();
          if (countryMapWrapEl) countryMapWrapEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }).catch(() => { countryGlobeBtn.classList.remove('is-loading'); });
      });
    }

    function getDriverProfile(name) {
      const k = aliasCanonicalKey(name);
      const profile = k && state.profiles ? (state.profiles[k] || null) : null;
      if (!profile || !profile.nationality) return profile;
      const nationality = normalizeCountryName(profile.nationality, profile.countryCode);
      return nationality === profile.nationality ? profile : { ...profile, nationality };
    }

    let trackerDriverIndexPromise = null;
    let trackerCarIndexPromise = null;
    async function fetchTrackerFile(path) {
      const response = await fetch(`${TRACKER_RAW_BASE}/${path}?_=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) return null;
      return response.json();
    }
    async function getTrackerDriverSlug(name) {
      if (!trackerDriverIndexPromise) trackerDriverIndexPromise = fetchTrackerFile('drivers/index.json');
      const index = await trackerDriverIndexPromise;
      const key = String(name || '').trim().toLowerCase();
      const row = (index && Array.isArray(index.drivers) ? index.drivers : []).find((item) => String(item.nickname || '').trim().toLowerCase() === key);
      return row ? String(row.slug || '') : '';
    }
    async function getTrackerCarPath(car) {
      if (!trackerCarIndexPromise) trackerCarIndexPromise = fetchTrackerFile('cars/index.json');
      const index = await trackerCarIndexPromise;
      const key = String(car || '').trim().toLowerCase();
      const row = (index && Array.isArray(index.cars) ? index.cars : []).find((item) => String(item.car || '').trim().toLowerCase() === key);
      return row ? String(row.records || '') : '';
    }
    async function loadPlayerRecords(name) {
      try {
        const slug = await getTrackerDriverSlug(name);
        return slug ? await fetchTrackerFile(`drivers/${slug}/profile.json`) : null;
      } catch (_) { return null; }
    }

    async function loadSkullRanking() {
      try {
        const payload = await fetchTrackerFile('skulls.json');
        return payload && Array.isArray(payload.ranking) ? payload : null;
      } catch (_) { return null; }
    }
    async function loadStreakRanking() {
      try {
        const payload = await fetchTrackerFile('streaks.json');
        return payload && Array.isArray(payload.ranking) ? payload : null;
      } catch (_) { return null; }
    }
    async function loadCarRanking() {
      try {
        const payload = await fetchTrackerFile('cars_ranking.json');
        return payload && Array.isArray(payload.ranking) ? payload : null;
      } catch (_) { return null; }
    }
    async function refreshCarRanking() {
      const payload = await loadCarRanking();
      if (!payload || !Array.isArray(payload.ranking)) return;
      state.carRanking = payload.ranking;
      state.carRankingMeta = payload;
      state.carRankingLoaded = true;
      if (state.sortBy === 'cars') renderRankingViews();
    }
    function buildFallbackCarRanking() {
      const d = state.data || {};
      const byCar = new Map();
      const totalRacesCount = Math.max(1, Number(d.totalRaces || 0));
      (d.ranking || []).forEach(p => {
        if (!p || !p.winner || isBannedDriverName(p.winner)) return;
        const prof = getDriverProfile(p.winner);
        const rawCar = prof && prof.car ? String(prof.car).trim() : '';
        if (!rawCar) return;
        const canon = minifyCarName(rawCar) || rawCar;
        const key = canon.toLowerCase();
        const entry = byCar.get(key) || {
          car: rawCar, wins: 0, totalWins: 0, driverCount: 0,
          bestTime: '', bestTimeMs: 0, recordHolder: '', recordHolderCountry: '', recordHolderCountryCode: '',
          topWins: [], topTimes: []
        };
        const wins = Math.max(0, Number(p.wins || 0));
        entry.wins += wins;
        entry.totalWins += wins;
        entry.driverCount += 1;
        const ms = parseRaceMs(p.bestTime);
        if (Number.isFinite(ms) && ms > 0 && (!entry.bestTimeMs || ms < entry.bestTimeMs)) {
          entry.bestTimeMs = ms;
          entry.bestTime = String(p.bestTime || '');
          entry.recordHolder = String(p.winner || '');
          entry.recordHolderCountry = String((prof && prof.nationality) || '');
          entry.recordHolderCountryCode = String((prof && prof.countryCode) || '');
        }
        byCar.set(key, entry);
      });
      return Array.from(byCar.values()).map(e => ({
        ...e,
        winSharePct: Number(((e.wins / totalRacesCount) * 100).toFixed(1)),
        winsPerDriver: e.driverCount > 0 ? Number((e.wins / e.driverCount).toFixed(2)) : 0
      }));
    }
    function sanitizeCarRankingRow(row) {
      if (!row || typeof row !== 'object') return row;
      const rawWins = Array.isArray(row.topWins) ? row.topWins : [];
      const rawTimes = Array.isArray(row.topTimes) ? row.topTimes : [];
      const topWins = rawWins.filter(w => w && !isBannedDriverName(w.nickname || w.winner));
      const topTimes = rawTimes.filter(t => t && !isBannedDriverName(t.nickname || t.winner));
      const holderBanned = isBannedDriverName(row.recordHolder) || isBannedDriverName(row.bestDriver);
      if (!holderBanned && topWins.length === rawWins.length && topTimes.length === rawTimes.length) return row;
      const nextHolderRow = topTimes[0] || topWins[0] || null;
      const copy = { ...row, topWins, topTimes };
      if (holderBanned) {
        copy.recordHolder = nextHolderRow ? String(nextHolderRow.nickname || nextHolderRow.winner || '') : '';
        copy.bestDriver = copy.recordHolder;
        copy.recordHolderCountry = nextHolderRow ? String(nextHolderRow.country || '') : '';
        copy.recordHolderCountryCode = nextHolderRow ? String(nextHolderRow.countryCode || '') : '';
        copy.bestTime = nextHolderRow && nextHolderRow.time ? String(nextHolderRow.time) : '';
        copy.bestTimeMs = copy.bestTime ? (parseRaceMs(copy.bestTime) || 0) : 0;
      }
      return copy;
    }
    function sortedCarRankingRows() {
      const rawBase = (state.carRanking && state.carRanking.length) ? state.carRanking.slice() : buildFallbackCarRanking();
      const base = rawBase.map(sanitizeCarRankingRow);
      const q = String(state.filter || '').trim().toLowerCase();
      const filtered = base.filter(row => {
        if (!q) return true;
        return String(row.car || '').toLowerCase().includes(q) || String(row.recordHolder || '').toLowerCase().includes(q);
      });
      const sortKey = state.carSortBy || 'wins';
      const dir = state.carSortDir === 'asc' ? 1 : -1;
      filtered.sort((a, b) => {
        if (sortKey === 'car') return dir * String(a.car || '').localeCompare(String(b.car || ''));
        if (sortKey === 'bestTime') {
          const am = Number(a.bestTimeMs || 0) || parseRaceMs(a.bestTime) || 1e12;
          const bm = Number(b.bestTimeMs || 0) || parseRaceMs(b.bestTime) || 1e12;
          return (dir * (am - bm)) || (Number(b.wins || 0) - Number(a.wins || 0));
        }
        const av = Number(a[sortKey] || 0);
        const bv = Number(b[sortKey] || 0);
        return (dir * (av - bv)) || (Number(b.wins || 0) - Number(a.wins || 0));
      });
      return filtered.map((row, idx) => ({ ...row, rank: idx + 1 }));
    }
    async function loadCarRecords(car) {
      try {
        const path = await getTrackerCarPath(car);
        return path ? await fetchTrackerFile(path.replace(/^RACE_TRACKER\//, '')) : null;
      } catch (_) { return null; }
    }
    let carSeedPromise = null;
    async function loadCarSeed() {
      if (!carSeedPromise) {
        const prefix = document.body.dataset.depth === '1' ? '../' : (document.body.dataset.depth === '2' ? '../../' : './');
        carSeedPromise = fetch(prefix + 'data/car_best_times_seed.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
      }
      return carSeedPromise;
    }

    async function refreshSkullRanking() {
      const payload = await loadSkullRanking();
      if (!payload || !Array.isArray(payload.ranking)) return;
      const ranking = Object.create(null);
      payload.ranking.forEach(row => {
        const key = String(row && row.nickname || '').trim().toLowerCase();
        if (!key) return;
        ranking[key] = {
          nickname: String(row.nickname || '').trim(),
          silverSkulls: Math.max(0, Number(row.silverSkulls) || 0),
          goldSkulls: Math.max(0, Number(row.goldSkulls) || 0),
          bronzeSkulls: Math.max(0, Number(row.bronzeSkulls) || 0),
          totalBountyValue: Math.max(0, Number(row.totalBountyValue) || 0),
          totalBounty: String(row.totalBounty || '')
        };
      });
      state.skullRanking = ranking;
      state.skullRankingLoaded = true;
      renderRankingViews();
    }

    function getSkullCounts(nickname) {
      return state.skullRanking[String(nickname || '').trim().toLowerCase()] || { silverSkulls: 0, goldSkulls: 0, bronzeSkulls: 0, totalBountyValue: 0, totalBounty: '0$' };
    }

    async function refreshStreakRanking() {
      const payload = await loadStreakRanking();
      if (!payload || !Array.isArray(payload.ranking)) return;
      const ranking = Object.create(null);
      payload.ranking.forEach(row => {
        const key = String(row && row.nickname || '').trim().toLowerCase();
        if (!key) return;
        ranking[key] = {
          nickname: String(row.nickname || '').trim(),
          currentStreak: Math.max(0, Number(row.currentStreak) || 0),
          bestStreak: Math.max(0, Number(row.bestStreak) || 0),
          lastWinRaceNumber: Math.max(0, Number(row.lastWinRaceNumber) || 0),
          lastWinAt: Math.max(0, Number(row.lastWinAt) || 0),
          recordStartRaceNumber: Math.max(0, Number(row.recordStartRaceNumber) || 0),
          recordEndRaceNumber: Math.max(0, Number(row.recordEndRaceNumber) || 0)
        };
      });
      state.streakRanking = ranking;
      state.streakRankingLoaded = true;
      if (state.sortBy === 'streaks') renderRankingViews();
    }

    function getStreakCounts(nickname) {
      return state.streakRanking[String(nickname || '').trim().toLowerCase()] || { currentStreak: 0, bestStreak: 0, lastWinRaceNumber: 0, lastWinAt: 0, recordStartRaceNumber: 0, recordEndRaceNumber: 0 };
    }

    function displaySkullCount(count) {
      return state.skullRankingLoaded ? String(count) : '…';
    }

    if (window.WotanBayviewProfilePopup) {
      window.WotanBayviewProfilePopup.configure({
        getProfile: getDriverProfile,
        getData: () => state.data || {},
        getArchive: () => state.archiveRaces || [],
        loadPlayerRecords,
        loadCarRecords,
        getCarRanking: () => state.carRanking || [],
        loadCarSeed
      });
    }

    function isDiscordRegistrationProfile(profile) {
      const source = String((profile && profile.source) || '').trim().toUpperCase();
      return source === 'DISCORD' || source.startsWith('DISCORD_REG_');
    }

    function rerenderProfileViews() {
      renderTelemetry();
      renderLastWinnerSpotlight();
      renderPodium();
      renderRankingViews();
      if (state.data) renderLastRaceAndHistory();
    }
    // badgekeep1: seals paint as soon as their data lands, and coming
    // back to the tab/window repaints from the same last-good state
    // (no refetch, so the seal count is identical before/after).
    // bvsmooth2: back-navigation (bfcache) fires visibilitychange AND
    // pageshow back to back; running the full rerender synchronously in
    // both blocked first paint for ~3s (black screen on return). Coalesce
    // into one rerender after the restored page has painted.
    let restoreRerenderQueued = false;
    const scheduleRestoreRerender = () => {
      if (restoreRerenderQueued || document.hidden) return;
      restoreRerenderQueued = true;
      requestAnimationFrame(() => setTimeout(() => {
        restoreRerenderQueued = false;
        if (!document.hidden) rerenderProfileViews();
      }, 0));
    };
    document.addEventListener('wotan-badges-loaded', scheduleRestoreRerender);
    document.addEventListener('wotan-verified-loaded', scheduleRestoreRerender);
    document.addEventListener('visibilitychange', scheduleRestoreRerender);
    window.addEventListener('pageshow', scheduleRestoreRerender);

    function mergeProfiles(incoming, saveToDisk) {
      if (!incoming || typeof incoming !== 'object' || !Object.keys(incoming).length) return;
      const alias = nickAlias();
      const incomingCanon = alias ? alias.mergeProfiles(incoming) : incoming;
      const merged = alias ? alias.mergeProfiles(state.profiles || {}) : Object.assign({}, state.profiles || {});
      Object.keys(incomingCanon).forEach(key => {
        // Field-by-field last-good merge: partial/newer records never
        // blank known fields, downgrade a DISCORD identity or change
        // a locked country (badgekeep1).
        merged[key] = mergeProfileRecord(merged[key], incomingCanon[key]);
      });
      Object.keys(localClaimOverrides).forEach(key => {
        merged[key] = mergeProfileRecord(merged[key], localClaimOverrides[key]);
      });
      state.profiles = merged;
      state.profilesLoaded = true;
      if (saveToDisk) saveProfilesCache(state.profiles);
      rerenderProfileViews();
    }

    async function fetchClaimedProfiles(forceFresh) {
      const depthPrefix = document.body.dataset.depth === '1' ? '../' : (document.body.dataset.depth === '2' ? '../../' : './');
      const staticTask = (async () => {
        try {
          const url = depthPrefix + 'data/driver_profiles.json' + (forceFresh ? ('?_=' + Date.now()) : ('?_=' + Math.floor(Date.now() / 60000)));
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) return;
          const json = await res.json();
          if (json && json.profiles && typeof json.profiles === 'object') {
            mergeProfiles(json.profiles, true);
          }
        } catch (_) {}
      })();

      const apiUrl = getAppsScriptUrl();
      // A function, NOT an IIFE: creating it must not fire the fetch.
      const runLiveProfiles = async () => {
        if (!apiUrl) return;
        try {
          const url = apiUrl + '?action=driverProfiles' + (forceFresh ? ('&_=' + Date.now()) : '');
          const res = await fetch(url, { cache: 'no-store' });
          const json = await res.json();
          if (json && json.ok && json.profiles && typeof json.profiles === 'object') {
            mergeProfiles(json.profiles, true);
          }
        } catch (_) {}
      };

      // vital1: static driver_profiles paints flags/cars; the live
      // Apps Script copy is a refresh, idle-scheduled (forceFresh from
      // a claim action still runs both immediately).
      if (forceFresh) { await Promise.all([staticTask, runLiveProfiles()]); return; }
      await staticTask;
      if (window.__bvVital && window.__bvVital.idle) window.__bvVital.idle(() => { runLiveProfiles().catch(() => {}); }, 8000);
      else runLiveProfiles().catch(() => {});
    }

    // bvsmooth1: archive.json (~7.6 MB) is fetched + parsed once and
    // shared with the doomsday clock through the engine loader, and
    // expanded once per parsed copy. Concurrent callers join the same
    // in-flight load; a partial/shrunk copy never overwrites the
    // expanded last-good archive.
    let archiveLoadPromise = null;
    let archiveExpandedFrom = null;
    let archiveUrgent = false; // butter2: urgent demand bypasses slicing/scroll pause
    function fetchArchiveFallback(urgent) {
      if (urgent) archiveUrgent = true;
      if (archiveLoadPromise) {
        // Urgent demand must not wait behind a non-urgent idle wait
        // already in flight: poke the shared loader with urgent:true
        // (releases its idle gate). If the doom bundle is still
        // loading, the poke lands right after the in-flight call
        // registers its idle wait (same load promise, FIFO).
        if (urgent) {
          const kick = () => {
            const eng = window.WotanDoomEngine;
            if (eng && typeof eng.loadSharedArchive === 'function') {
              try { eng.loadSharedArchive({ urgent: true }).catch(() => {}); } catch (_) {}
            }
          };
          if (window.WotanDoomEngine) kick();
          else if (window.__bvVital && window.__bvVital.load) window.__bvVital.load('doom').then(kick).catch(() => {});
        }
        return archiveLoadPromise;
      }
      archiveUrgent = !!urgent;
      archiveLoadPromise = (async () => {
        try {
          // vital1: doom bundle (archive loader) is lazy; demand loads
          // it first. Idle path arrives here only after idle stage.
          if (window.__bvVital && typeof window.__bvVital.load === 'function') {
            try { await window.__bvVital.load('doom'); } catch (_) {}
          }
          const eng = typeof window !== 'undefined' ? window.WotanDoomEngine : null;
          let json = null;
          if (eng && typeof eng.loadSharedArchive === 'function') {
            json = await eng.loadSharedArchive({ urgent: !!urgent });
          } else {
            const res = await fetch(TRACKER_RAW_BASE + '/archive.json?_=' + Math.floor(Date.now() / 300000), { cache: 'default' });
            if (!res.ok) return;
            json = await res.json();
          }
          if (json && json.v === 2 && Array.isArray(json.r) && json.r.length &&
              json !== archiveExpandedFrom &&
              json.r.length >= (state.archiveRaces ? state.archiveRaces.length : 0)) {
            const drivers = Array.isArray(json.d) ? json.d : [];
            // bvscroll1: expansion is sliced (600 races/slice) and pauses
            // while the owner is scrolling, instead of one multi-second
            // main-thread block competing with scroll/hover. Last-good
            // stays live until the full expansion is ready; the result
            // is identical, only the scheduling changes.
            const expanded = new Array(json.r.length);
            const yieldSlice = () => new Promise(resolve => {
              if (archiveUrgent) { resolve(); return; } // urgent fura pausa/idle
              const go = () => {
                if (archiveUrgent) { resolve(); return; }
                if (window.__bvScrollActive) { setTimeout(go, 120); return; }
                resolve();
              };
              if (typeof requestIdleCallback === 'function') {
                requestIdleCallback(go, { timeout: 500 });
              } else {
                setTimeout(go, 0);
              }
            });
            for (let i = 0; i < json.r.length; i += 600) {
              // butter2: urgent (cold popup click) expands the rest at
              // once instead of waiting out slices/scroll pause.
              const end = archiveUrgent ? json.r.length : Math.min(json.r.length, i + 600);
              for (let j = i; j < end; j++) expanded[j] = expandRaceV2(json.r[j], drivers);
              if (end >= json.r.length) break;
              await yieldSlice();
            }
            archiveExpandedFrom = json;
            state.archiveRaces = expanded;
            expanded.forEach(r => {
              if (r && r.id) state.archiveById.set(String(r.id), r);
              if (r && r.raceNumber) state.archiveById.set('num-' + r.raceNumber, r);
            });
            // One view per frame: no single long task repainting all.
            const views = [renderTelemetry, renderLastWinnerSpotlight,
              renderRankingViews, renderLastRaceAndHistory];
            for (const view of views) {
              view();
              if (!archiveUrgent) await new Promise(resolve => requestAnimationFrame(resolve));
            }
          }
          // vital1: drivers/index.json (286KB) + cars/index.json serve
          // the popup only; they load on popup demand
          // (loadPlayerRecords/loadCarRecords), never prefetched here.
        } catch (_) {
        } finally {
          archiveLoadPromise = null;
        }
      })();
      return archiveLoadPromise;
    }
    window.__bvFetchArchive = fetchArchiveFallback;

    function registerRaceLookup(race, num) {
      if (!race) return '';
      const key = String(race.id || ('race-' + num));
      raceLookup.set(key, { race: race, raceNumber: num });
      return key;
    }

    function openRaceReplay(raceKey) {
      const k = String(raceKey || '');
      const entry = raceLookup.get(k) || (state.archiveById.has(k) ? { race: state.archiveById.get(k), raceNumber: state.archiveById.get(k).raceNumber } : null);
      if (entry && entry.race) {
        BayviewReplayController.open(entry.race, entry.raceNumber);
      }
    }

    function getRecentDriverRacesForReport(driverName, fallbackId, fallbackNum) {
      const d = state.data || {};
      const key = String(driverName || '').trim().toLowerCase();
      const pool = [];
      const seen = new Set();
      const sources = [];
      if (Array.isArray(d.recentRaces)) sources.push(...d.recentRaces);
      if (Array.isArray(d.races)) sources.push(...d.races);
      if (d.lastRace && typeof d.lastRace === 'object') sources.push(d.lastRace);
      for (const race of sources) {
        if (!race || typeof race !== 'object') continue;
        const rid = String(race.id || '').trim();
        const rnum = Number(race.raceNumber || race.number || 0);
        const uniq = rid || ('num:' + rnum);
        if (!uniq || seen.has(uniq)) continue;
        const players = Array.isArray(race.players) ? race.players : [];
        let matched = null;
        if (key) {
          matched = players.find(pl => String((pl && (pl.nickname || pl.name || pl.winner)) || '').trim().toLowerCase() === key);
          if (!matched && String(race.winner || '').trim().toLowerCase() === key) {
            matched = { pos: 1, nickname: race.winner };
          }
        }
        if (matched) {
          seen.add(uniq);
          pool.push({
            id: rid || ('race-#' + (rnum || 1)),
            num: rnum || '?',
            pos: matched.pos ? `#${matched.pos}` : '',
            at: race.finishedAt || race.updatedAt || ''
          });
        }
      }
      if (!pool.length) {
        const fbNum = fallbackNum || d.totalRaces || 1;
        const fbId = fallbackId || (d.lastRace && d.lastRace.id) || ('race-#' + fbNum);
        pool.push({ id: fbId, num: fbNum, pos: '', at: '' });
      }
      return pool.slice(0, 5);
    }

    function openReportModal(driverName, raceIdStr, raceNum) {
      let modal = document.getElementById('bvReportModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'bvReportModal';
        modal.className = 'bv-action-modal-backdrop';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
          <div class="bv-action-modal">
            <div class="bv-action-modal-head">
              <span>// REPORT DRIVER VIOLATION</span>
              <button type="button" id="bvReportCloseBtn" class="wotan-modal-close" aria-label="Close">✕</button>
            </div>
            <div class="bv-action-modal-body">
              <div>Reporting driver: <strong id="bvReportDriverName" style="color:var(--white)">--</strong></div>
              <div class="auth-field-wrap">
                <label class="auth-field-label" for="bvReportReasonSelect"><span>VIOLATION TYPE</span></label>
                <select id="bvReportReasonSelect" class="pill-input">
                  <option value="cheat_hack">Cheat &amp; Hack</option>
                  <option value="improper_nickname">Improper Nickname</option>
                </select>
              </div>
              <div id="bvReportDescText">Copy one of the recent <strong>Race IDs</strong> below and submit it inside the Discord server report ticket along with your <strong>video evidence</strong>:</div>
              <div id="bvReportCheatFrame" class="bv-report-recent-frame">
                <div class="bv-report-recent-title">RECENT RACES FOR THIS PLAYER</div>
                <div id="bvReportRaceList" class="bv-report-race-list"></div>
              </div>
              <a href="${esc(DISCORD_REPORT_URL)}" target="_blank" rel="noopener noreferrer" class="bv-discord-ticket-btn">DISCORD BOT</a>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
        const closeFn = () => { modal.hidden = true; };
        document.getElementById('bvReportCloseBtn').addEventListener('click', closeFn);
        modal.addEventListener('click', ev => { if (ev.target === modal) closeFn(); });
        const reasonSel = document.getElementById('bvReportReasonSelect');
        const syncReasonUi = () => {
          const isCheat = reasonSel.value === 'cheat_hack';
          document.getElementById('bvReportCheatFrame').hidden = !isCheat;
          document.getElementById('bvReportDescText').innerHTML = isCheat
            ? 'Copy one of the recent <strong>Race IDs</strong> below and submit it inside the <strong>Discord server</strong> report ticket along with your <strong>video evidence</strong>:'
            : 'Report this improper nickname inside our <strong>Discord server</strong> using the button below:';
        };
        reasonSel.addEventListener('change', syncReasonUi);
        document.getElementById('bvReportRaceList').addEventListener('click', async ev => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-copy-race-id]') : null;
          if (!btn) return;
          const val = btn.getAttribute('data-copy-race-id') || '';
          try { await navigator.clipboard.writeText(val); } catch (_) {}
          btn.textContent = 'COPIED!';
          setTimeout(() => { btn.textContent = 'COPY ID'; }, 1600);
        });
      }
      document.getElementById('bvReportDriverName').textContent = driverName || '--';
      const reasonSel = document.getElementById('bvReportReasonSelect');
      reasonSel.value = 'cheat_hack';
      document.getElementById('bvReportCheatFrame').hidden = false;
      document.getElementById('bvReportDescText').innerHTML = 'Copy one of the recent <strong>Race IDs</strong> below and submit it inside the <strong>Discord server</strong> report ticket along with your <strong>video evidence</strong>:';
      const recentList = getRecentDriverRacesForReport(driverName, raceIdStr, raceNum);
      document.getElementById('bvReportRaceList').innerHTML = recentList.map(item => {
        const copyVal = `Race #${item.num} | ${item.id}`;
        const meta = [item.pos, item.at ? formatSingleUtc(Date.parse(item.at), false) + ' ' + getSelectedTimeZone().tag : ''].filter(Boolean).join(' · ');
        return `
          <div class="bv-race-id-box">
            <div class="bv-report-race-info">
              <span class="bv-race-id-code">${esc(copyVal)}</span>
              ${meta ? `<span class="bv-report-race-meta">${esc(meta)}</span>` : ''}
            </div>
            <button type="button" class="bv-copy-id-btn" data-copy-race-id="${esc(copyVal)}">COPY ID</button>
          </div>
        `;
      }).join('');
      modal.hidden = false;
    }

    function openClaimProfileModal(prefillNick) {
      let modal = document.getElementById('bvClaimModal');
      if (!modal) {
        const cfg = window.WOTAN_CONFIG || {};
        const cOpts = ['<option value="">Select nationality / country *</option>'].concat(
          (cfg.COUNTRIES || []).slice().sort((a, b) => String(typeof a === 'string' ? a : (a && a.name) || '').localeCompare(String(typeof b === 'string' ? b : (b && b.name) || ''))).map(c => {
            const name = typeof c === 'string' ? c : c.name;
            const code = typeof c === 'object' && c.code ? c.code : resolveFlagCode(name);
            return `<option value="${esc(name)}" data-code="${esc(code)}">${esc(name)}</option>`;
          })
        ).join('');
        const carOpts = ['<option value="">Select NFSU2 primary car *</option>'].concat(
          (cfg.CARS || []).slice().sort((a, b) => String(a).localeCompare(String(b))).map(car => `<option value="${esc(car)}">${esc(car)}</option>`)
        ).join('');
        modal = document.createElement('div');
        modal.id = 'bvClaimModal';
        modal.className = 'bv-action-modal-backdrop';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
          <div class="bv-action-modal">
            <div class="bv-action-modal-head">
              <span>// CLAIM DRIVER PROFILE</span>
              <button type="button" id="bvClaimCloseBtn" class="wotan-modal-close" aria-label="Close">✕</button>
            </div>
            <div class="bv-action-modal-body">
              <div id="bvClaimStepper" class="bv-claim-stepper" hidden>
                <div class="bv-claim-steps-pills">
                  <span id="bvStepPill1" class="bv-step-pill is-active">STEP 1/2 · PROFILE</span>
                  <span id="bvStepPill2" class="bv-step-pill">STEP 2/2 · ACCOUNT</span>
                </div>
                <button type="button" id="bvClaimToggleLoginBtn" class="bv-claim-mode-link">Already registered? Sign In</button>
              </div>
              <div class="reg-slider-viewport">
                <form id="bvClaimForm" class="auth-email-form" novalidate>
                  <div id="bvClaimStep1" class="reg-slide bv-claim-step-pane active">
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimNick"><span>IN-GAME NICKNAME</span><span class="auth-req-tag">* REQUIRED</span></label>
                      <input id="bvClaimNick" class="pill-input" type="text" maxlength="30" placeholder="Exact NFSU2 nickname..." required>
                    </div>
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimCountry"><span>NATIONALITY / COUNTRY</span><span class="auth-req-tag">* REQUIRED</span></label>
                      <select id="bvClaimCountry" class="pill-input pill-select is-placeholder" required>${cOpts}</select>
                    </div>
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimCar"><span>PRIMARY CAR (NFSU2)</span><span class="auth-req-tag">* REQUIRED</span></label>
                      <select id="bvClaimCar" class="pill-input pill-select is-placeholder" required>${carOpts}</select>
                    </div>
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimDiscord"><span>DISCORD HANDLE</span><span class="auth-opt-tag">OPTIONAL</span></label>
                      <input id="bvClaimDiscord" class="pill-input" type="text" maxlength="60" placeholder="Discord username (optional)">
                    </div>
                    <div id="bvClaimStatus" class="modal-status-msg"></div>
                    <button type="submit" id="bvClaimSubmitBtn" class="submit-btn">NEXT: STEP 2/2 (ACCOUNT PASSWORD) &gt;&gt;&gt;</button>
                  </div>

                  <div id="bvClaimStep2" class="reg-slide bv-claim-step-pane">
                    <p class="bv-claim-auth-note">
                      Basic website account required to lock your driver profile. Your login is created using your <strong>in-game nickname</strong>, or switch to <strong>Anymail</strong> below to register with any email address and manage your data later.
                    </p>
                    <label class="bv-reg-type-box" for="bvClaimUseAnymail">
                      <input id="bvClaimUseAnymail" class="bv-reg-type-checkbox" type="checkbox">
                      <span class="bv-reg-type-meta">
                        <span class="bv-reg-type-title">Type of Registration:</span>
                        <span class="bv-reg-type-choices">
                          <span id="bvRegOptNick" class="is-selected">Nickname</span>
                          <span class="bv-reg-type-slash">/</span>
                          <span id="bvRegOptEmail">Anymail</span>
                        </span>
                      </span>
                    </label>
                    <div id="bvClaimNickPreviewWrap" class="bv-claim-login-preview">
                      <span>WEBSITE LOGIN:</span>
                      <strong id="bvClaimNickPreview">--</strong>
                    </div>
                    <div id="bvClaimEmailWrap" class="auth-field-wrap" hidden>
                      <label class="auth-field-label" for="bvClaimEmail"><span>ANY EMAIL ADDRESS</span><span class="auth-req-tag">* REQUIRED</span></label>
                      <input id="bvClaimEmail" class="pill-input" type="email" maxlength="100" placeholder="Any email address (Gmail, Outlook, Yahoo...)">
                    </div>
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimPass"><span>CREATE PASSWORD</span><span class="auth-req-tag">* MIN 6 CHARS</span></label>
                      <input id="bvClaimPass" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Create password...">
                    </div>
                    <div class="auth-field-wrap">
                      <label class="auth-field-label" for="bvClaimPassConfirm"><span>CONFIRM PASSWORD</span><span class="auth-req-tag">* REQUIRED</span></label>
                      <input id="bvClaimPassConfirm" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Repeat password...">
                    </div>
                    <div id="bvClaimStep2Status" class="modal-status-msg"></div>
                    <div class="bv-claim-step2-actions">
                      <button type="button" id="bvClaimBackBtn" class="bv-claim-back-btn">← BACK</button>
                      <button type="button" id="bvClaimRegisterBtn" class="submit-btn">COMPLETE CLAIM &amp; REGISTER &gt;&gt;&gt;</button>
                    </div>
                  </div>
                </form>

                <form id="bvClaimSignInPane" class="reg-slide auth-email-form" novalidate>
                  <p class="bv-claim-auth-note">Sign in with your <strong>in-game nickname</strong> or <strong>email</strong> to update your claimed driver profile.</p>
                  <div class="auth-field-wrap">
                    <label class="auth-field-label" for="bvClaimLoginId"><span>NICKNAME OR ANY EMAIL</span><span class="auth-req-tag">* REQUIRED</span></label>
                    <input id="bvClaimLoginId" class="pill-input" type="text" maxlength="100" placeholder="In-game nickname or email..." required>
                  </div>
                  <div class="auth-field-wrap">
                    <label class="auth-field-label" for="bvClaimLoginPass"><span>PASSWORD</span><span class="auth-req-tag">* REQUIRED</span></label>
                    <input id="bvClaimLoginPass" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Password..." required>
                  </div>
                  <div id="bvClaimLoginStatus" class="modal-status-msg"></div>
                  <div class="bv-claim-step2-actions">
                    <button type="button" id="bvClaimToStep1Btn" class="bv-claim-back-btn">← STEP 1/2</button>
                    <button type="submit" id="bvClaimSignInSubmitBtn" class="submit-btn">SIGN IN &amp; APPLY &gt;&gt;&gt;</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
        const closeFn = () => { modal.hidden = true; };
        document.getElementById('bvClaimCloseBtn').addEventListener('click', closeFn);
        modal.addEventListener('click', ev => { if (ev.target === modal) closeFn(); });

        const step1Pane = document.getElementById('bvClaimStep1');
        const step2Pane = document.getElementById('bvClaimStep2');
        const signInPane = document.getElementById('bvClaimSignInPane');
        const formEl = document.getElementById('bvClaimForm');
        const stepperEl = document.getElementById('bvClaimStepper');
        const pill1 = document.getElementById('bvStepPill1');
        const pill2 = document.getElementById('bvStepPill2');
        const toggleLoginBtn = document.getElementById('bvClaimToggleLoginBtn');
        const useAnymailCb = document.getElementById('bvClaimUseAnymail');
        const optNickLbl = document.getElementById('bvRegOptNick');
        const optEmailLbl = document.getElementById('bvRegOptEmail');
        const nickPreviewWrap = document.getElementById('bvClaimNickPreviewWrap');
        const nickPreviewVal = document.getElementById('bvClaimNickPreview');
        const emailWrap = document.getElementById('bvClaimEmailWrap');
        const countrySelectEl = document.getElementById('bvClaimCountry');
        const carSelectEl = document.getElementById('bvClaimCar');

        const syncSelectPlaceholders = () => {
          if (countrySelectEl) countrySelectEl.classList.toggle('is-placeholder', !countrySelectEl.value);
          if (carSelectEl) carSelectEl.classList.toggle('is-placeholder', !carSelectEl.value);
        };
        if (countrySelectEl) countrySelectEl.addEventListener('change', syncSelectPlaceholders);
        if (carSelectEl) carSelectEl.addEventListener('change', syncSelectPlaceholders);
        modal._syncSelectPlaceholders = syncSelectPlaceholders;

        const syncRegTypeUi = () => {
          const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
          if (optNickLbl) optNickLbl.classList.toggle('is-selected', !isAnymail);
          if (optEmailLbl) optEmailLbl.classList.toggle('is-selected', isAnymail);
          if (emailWrap) emailWrap.hidden = !isAnymail;
          if (nickPreviewWrap) nickPreviewWrap.hidden = isAnymail;
          const nickVal = String((document.getElementById('bvClaimNick') || {}).value || '').trim();
          if (nickPreviewVal) nickPreviewVal.textContent = nickVal || '--';
        };
        if (useAnymailCb) useAnymailCb.addEventListener('change', syncRegTypeUi);

        const activateSlide = (targetEl, dirClass) => {
          [step1Pane, step2Pane, signInPane].forEach(el => {
            if (!el) return;
            el.classList.remove('active', 'anim-next', 'anim-prev');
          });
          if (targetEl) {
            void targetEl.offsetWidth;
            targetEl.classList.add('active');
            if (dirClass) targetEl.classList.add(dirClass);
          }
        };

        const setClaimView = (viewName, dir) => {
          const vsNow = (window.WotanApp && window.WotanApp.getVaultState && window.WotanApp.getVaultState()) || {};
          const authedNow = Boolean(vsNow && vsNow.sessionToken && vsNow.user);
          const prevView = modal.dataset.viewMode || 'step1';
          const slideDir = dir || ((viewName === 'step2' || (prevView === 'step1' && viewName === 'signin')) ? 'anim-next' : (viewName === 'step1' && prevView !== 'step1' ? 'anim-prev' : ''));
          if (stepperEl) stepperEl.hidden = authedNow;
          if (viewName === 'signin' && !authedNow) {
            formEl.hidden = true;
            activateSlide(signInPane, slideDir);
            if (pill1) pill1.classList.remove('is-active');
            if (pill2) pill2.classList.remove('is-active');
            if (toggleLoginBtn) toggleLoginBtn.textContent = '← New Claim (Step 1/2)';
          } else if (viewName === 'step2' && !authedNow) {
            formEl.hidden = false;
            activateSlide(step2Pane, slideDir);
            if (pill1) pill1.classList.remove('is-active');
            if (pill2) pill2.classList.add('is-active');
            if (toggleLoginBtn) toggleLoginBtn.textContent = 'Already registered? Sign In';
            syncRegTypeUi();
          } else {
            formEl.hidden = false;
            activateSlide(step1Pane, slideDir);
            if (pill1) pill1.classList.add('is-active');
            if (pill2) pill2.classList.remove('is-active');
            if (toggleLoginBtn) toggleLoginBtn.textContent = 'Already registered? Sign In';
            const subBtn = document.getElementById('bvClaimSubmitBtn');
            if (subBtn) {
              subBtn.textContent = authedNow
                ? 'SAVE & CLAIM PROFILE >>>'
                : 'NEXT: STEP 2/2 (ACCOUNT PASSWORD) >>>';
            }
          }
          modal.dataset.viewMode = viewName;
        };
        modal._setClaimView = setClaimView;
        modal._syncRegTypeUi = syncRegTypeUi;

        if (toggleLoginBtn) {
          toggleLoginBtn.addEventListener('click', () => {
            setClaimView(modal.dataset.viewMode === 'signin' ? 'step1' : 'signin');
          });
        }
        document.getElementById('bvClaimBackBtn').addEventListener('click', () => setClaimView('step1', 'anim-prev'));
        document.getElementById('bvClaimToStep1Btn').addEventListener('click', () => setClaimView('step1', 'anim-prev'));

        const readStep1Values = () => {
          const nick = String(document.getElementById('bvClaimNick').value || '').trim();
          const countryEl = document.getElementById('bvClaimCountry');
          const carEl = document.getElementById('bvClaimCar');
          const discEl = document.getElementById('bvClaimDiscord');
          const countryName = String(countryEl.value || '').trim();
          const cOpt = countryEl.selectedOptions && countryEl.selectedOptions[0];
          const countryCode = (cOpt && cOpt.getAttribute('data-code')) || resolveFlagCode(countryName);
          const car1 = String(carEl.value || '').trim();
          const discordHandle = String(discEl.value || '').trim();
          return { nick, countryName, countryCode, car1, discordHandle };
        };

        const validateStep1 = (vals, statusEl) => {
          if (vals.nick.length < 2 || vals.nick.indexOf('@') !== -1) {
            statusEl.textContent = 'Enter a valid in-game nickname (at least 2 chars, no @).';
            return false;
          }
          if (!vals.countryName) {
            statusEl.textContent = 'Select your Nationality / Country.';
            return false;
          }
          if (!vals.car1) {
            statusEl.textContent = 'Select your NFSU2 Primary Car.';
            return false;
          }
          return true;
        };

        const applyClaimedLocal = (nick, profObj) => {
          if (profObj && nick) {
            const k = aliasCanonicalKey(nick);
            if (!isDiscordRegistrationProfile(state.profiles[k])) {
              state.profiles[k] = mergeProfileRecord(state.profiles[k], profObj);
              localClaimOverrides[k] = state.profiles[k];
              state.profilesLoaded = true;
              saveProfilesCache(state.profiles);
              rerenderProfileViews();
            }
          }
          modal.hidden = true;
          fetchClaimedProfiles(true);
        };

        formEl.addEventListener('submit', async ev => {
          ev.preventDefault();
          const st = (window.WotanApp && window.WotanApp.getVaultState && window.WotanApp.getVaultState()) || {};
          const authedNow = Boolean(st && st.sessionToken && st.user);
          const vals = readStep1Values();
          const statusEl = document.getElementById('bvClaimStatus');
          statusEl.className = 'modal-status-msg';
          statusEl.textContent = '';

          if (!validateStep1(vals, statusEl)) return;
          if (!authedNow) {
            const loginIdEl = document.getElementById('bvClaimLoginId');
            if (loginIdEl && !loginIdEl.value) loginIdEl.value = vals.nick;
            setClaimView('step2');
            return;
          }

          const btn = document.getElementById('bvClaimSubmitBtn');
          btn.disabled = true;
          btn.textContent = 'SAVING...';
          try {
            const res = await window.WotanApp.apiPostAction({
              action: 'claimDriverProfile',
              sessionToken: st.sessionToken,
              nickname: vals.nick,
              countryName: vals.countryName,
              countryCode: vals.countryCode,
              car1: vals.car1,
              discordHandle: vals.discordHandle
            });
            if (!res || !res.ok) {
              statusEl.textContent = (res && res.error) || 'Failed to save driver profile.';
              return;
            }
            applyClaimedLocal(vals.nick, res.profile);
          } catch (_) {
            statusEl.textContent = 'Network error saving driver profile.';
          } finally {
            btn.disabled = false;
            btn.textContent = 'SAVE & CLAIM PROFILE >>>';
          }
        });

        document.getElementById('bvClaimRegisterBtn').addEventListener('click', async () => {
          const vals = readStep1Values();
          const isAnymail = Boolean(useAnymailCb && useAnymailCb.checked);
          const email = isAnymail ? String(document.getElementById('bvClaimEmail').value || '').trim().toLowerCase() : '';
          const password = String(document.getElementById('bvClaimPass').value || '');
          const passwordConfirm = String(document.getElementById('bvClaimPassConfirm').value || '');
          const statusEl = document.getElementById('bvClaimStep2Status');
          const btn = document.getElementById('bvClaimRegisterBtn');
          statusEl.className = 'modal-status-msg';
          statusEl.textContent = '';

          if (!validateStep1(vals, statusEl)) { setClaimView('step1'); return; }
          if (isAnymail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            statusEl.textContent = 'Enter a valid email address or uncheck Anymail to use Nickname login.';
            return;
          }
          if (password.length < 6) {
            statusEl.textContent = 'Password must have at least 6 characters.';
            return;
          }
          if (password !== passwordConfirm) {
            statusEl.textContent = 'Passwords do not match.';
            return;
          }

          btn.disabled = true;
          btn.textContent = 'CREATING ACCOUNT & CLAIMING...';
          statusEl.className = 'modal-status-msg info';
          statusEl.textContent = 'Registering account and linking driver profile...';
          try {
            const res = await window.WotanApp.apiPostAction({
              action: 'emailRegister',
              registrationType: isAnymail ? 'anymail' : 'nickname',
              email: email,
              nickname: vals.nick,
              password: password,
              countryName: vals.countryName,
              countryCode: vals.countryCode,
              car1: vals.car1,
              discordHandle: vals.discordHandle
            });
            if (!res || !res.ok || !res.sessionToken || !res.user) {
              statusEl.className = 'modal-status-msg';
              statusEl.textContent = (res && res.error) || 'Failed to register & claim profile.';
              return;
            }
            if (window.WotanApp && window.WotanApp.saveStoredSession) {
              window.WotanApp.saveStoredSession(res.sessionToken, res.user);
            }
            applyClaimedLocal(vals.nick, {
              nickname: vals.nick,
              nationality: vals.countryName,
              countryCode: (vals.countryCode || '').toLowerCase(),
              car: vals.car1,
              claimed: true
            });
          } catch (_) {
            statusEl.className = 'modal-status-msg';
            statusEl.textContent = 'Network error communicating with Pilot Vault.';
          } finally {
            btn.disabled = false;
            btn.textContent = 'COMPLETE CLAIM & REGISTER >>>';
          }
        });

        signInPane.addEventListener('submit', async ev => {
          ev.preventDefault();
          const identifier = String(document.getElementById('bvClaimLoginId').value || '').trim().toLowerCase();
          const password = String(document.getElementById('bvClaimLoginPass').value || '');
          const statusEl = document.getElementById('bvClaimLoginStatus');
          const btn = document.getElementById('bvClaimSignInSubmitBtn');
          statusEl.className = 'modal-status-msg';
          statusEl.textContent = '';

          if (!identifier || !password) {
            statusEl.textContent = 'Enter both your nickname/email and password.';
            return;
          }
          btn.disabled = true;
          btn.textContent = 'SIGNING IN...';
          try {
            const loginRes = await window.WotanApp.apiPostAction({
              action: 'emailLogin',
              identifier: identifier,
              email: identifier,
              password: password
            });
            if (!loginRes || !loginRes.ok || !loginRes.sessionToken || !loginRes.user) {
              statusEl.textContent = (loginRes && loginRes.error) || 'Sign in failed.';
              return;
            }
            if (window.WotanApp && window.WotanApp.saveStoredSession) {
              window.WotanApp.saveStoredSession(loginRes.sessionToken, loginRes.user);
            }
            const vals = readStep1Values();
            if (vals.nick && vals.countryName && vals.car1) {
              const claimRes = await window.WotanApp.apiPostAction({
                action: 'claimDriverProfile',
                sessionToken: loginRes.sessionToken,
                nickname: vals.nick,
                countryName: vals.countryName,
                countryCode: vals.countryCode,
                car1: vals.car1,
                discordHandle: vals.discordHandle
              });
              if (claimRes && claimRes.ok && claimRes.profile) {
                applyClaimedLocal(vals.nick, claimRes.profile);
                return;
              }
            }
            setClaimView('step1');
          } catch (_) {
            statusEl.textContent = 'Network error signing in.';
          } finally {
            btn.disabled = false;
            btn.textContent = 'SIGN IN & APPLY >>>';
          }
        });
      }

      const vs = (window.WotanApp && window.WotanApp.getVaultState && window.WotanApp.getVaultState()) || {};
      const authed = Boolean(vs && vs.sessionToken && vs.user);
      const nickVal = authed && vs.user.nickname && vs.user.nickname.indexOf('@') === -1
        ? vs.user.nickname
        : (prefillNick || '');
      const existing = getDriverProfile(nickVal) || {};
      document.getElementById('bvClaimNick').value = nickVal;
      document.getElementById('bvClaimCountry').value = existing.nationality || (authed && vs.user.avatarConfig && vs.user.avatarConfig.countryName) || '';
      document.getElementById('bvClaimCar').value = existing.car || (authed && vs.user.avatarConfig && vs.user.avatarConfig.car1) || '';
      document.getElementById('bvClaimDiscord').value = (authed && vs.user.avatarConfig && vs.user.avatarConfig.discordHandle) || '';
      document.getElementById('bvClaimStatus').textContent = '';
      if (document.getElementById('bvClaimStep2Status')) document.getElementById('bvClaimStep2Status').textContent = '';
      if (document.getElementById('bvClaimLoginStatus')) document.getElementById('bvClaimLoginStatus').textContent = '';
      if (modal._setClaimView) modal._setClaimView('step1');
      if (modal._syncRegTypeUi) modal._syncRegTypeUi();
      if (modal._syncSelectPlaceholders) modal._syncSelectPlaceholders();
      modal.hidden = false;
    }

    function updateStatusPillOnly() {
      if (topStatusPill) {
        topStatusPill.className = 'bv-conn-pill bv-inline-live-pill ' + (state.connKind === 'live' ? '' : (state.connKind === 'sample' ? 'is-sample' : (state.connKind === 'error' ? 'is-error' : 'is-updating')));
      }
      if (topStatusText) {
        topStatusText.textContent = state.connText === 'LIVE · WebSocket' ? 'LIVE' : state.connText;
      }
    }

    function formatTimerMmSs(ms) {
      const totalSec = Math.max(0, Math.ceil(ms / 1000));
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }

    function formatTimerMmSsFloor(ms) {
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }

    // sepfix1 (owner 2027-01-01 18:47/18:49): the '|' separator is FIXED
    // at the exact center of the pill, under the skull teeth, whatever
    // the status/timer text is. The pill itself grows/shrinks smoothly
    // with the variable text, symmetrically to both sides around that
    // center anchor (CSS transition on width; frame stays centered by
    // the hero copy, separator is absolute left:50%). Target width is
    // symmetric: twice the wider side + separator gap, so neither side
    // can push the separator or overflow its half.
    function heroTimerSlotContentWidth(slot) {
      let w = 0, n = 0;
      for (const child of slot.children) {
        if (!child.textContent) continue;
        w += child.getBoundingClientRect().width;
        n += 1;
      }
      if (n > 1) w += (parseFloat(getComputedStyle(slot).columnGap) || 6) * (n - 1);
      return w;
    }
    function sizeHeroTimerFrame() {
      if (!heroTimerFrame || !nextRacePill || !raceRunningPill) return;
      const cs = getComputedStyle(heroTimerFrame);
      const chrome = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) +
        (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
      const sepGap = Math.max(
        parseFloat(getComputedStyle(nextRacePill).paddingRight) || 14,
        parseFloat(getComputedStyle(raceRunningPill).paddingLeft) || 14);
      const side = Math.max(heroTimerSlotContentWidth(nextRacePill),
                            heroTimerSlotContentWidth(raceRunningPill));
      const target = Math.min(Math.ceil(chrome + 2 * (side + sepGap)),
                              Math.max(0, window.innerWidth - 24));
      const current = parseFloat(heroTimerFrame.style.width) || 0;
      if (Math.abs(target - current) >= 1) heroTimerFrame.style.width = target + 'px';
    }
    if (heroTimerFrame) heroTimerFrame.__bvSizeToContent = sizeHeroTimerFrame;

    function updateRaceTimers() {
      if (!nextRacePill || !nextRaceVal || !raceRunningPill || !raceRunningVal) return;
      // Perf: hero timer only paints while the hero is on screen.
      if (document.hidden || nextRacePill.closest('.bv-gated-off')) return;
      const nowMs = Date.now() + (state.serverClockOffsetMs || 0);
      const tm = state.timer;
      const d = state.data || {};
      const lastRace = d.lastRace || (d.races && d.races[0]) || null;
      const lastFinMs = toEpochMs(lastRace && (lastRace.finishedAt || lastRace.updatedAt)) || 0;
      // WINNER DECLARED trigger: board already holds THIS race (same
      // raceNumber or raceId as the live timer) final with a winner.
      // The worker winner field is last-known/stale-prone and a nick never
      // enters the pill, so it is not used here at all.
      const winnerDeclared = Boolean(tm && lastRace && lastRace.winner &&
        lastRace.final !== false &&
        ((Number(tm.raceNumber) > 0 && Number(lastRace.raceNumber) === Number(tm.raceNumber)) ||
         (tm.raceId && lastRace.id && String(lastRace.id) === String(tm.raceId))));
      // GitHub fallback: partial board race (winner in, others still racing)
      // is the FINISHED 60s window even without popup data.
      const startAt = tm ? (Number(tm.startsAt) || Number(tm.endsAt) || 0) : 0;
      const partialFinishEndsAt = (lastRace && lastRace.final === false &&
        Number(lastRace.stillRacing || 0) > 0 && lastFinMs > 0 &&
        (!startAt || lastFinMs >= (startAt - 3000)))
        ? (lastFinMs + 60000) : 0;
      const hero = raceHeroState(tm, nowMs, {
        winnerDeclared,
        lastFinMs: tm ? 0 : lastFinMs,
        partialFinishEndsAt,
      });
      nextRacePill.className = 'bv-hero-timer-slot ' + hero.leftClass;
      nextRaceVal.textContent = hero.leftValue;
      raceRunningPill.className = 'bv-hero-timer-slot ' + hero.rightClass;
      if (raceRunningLabel) raceRunningLabel.textContent = hero.rightLabel;
      raceRunningVal.textContent = hero.rightValue;
      raceRunningPill.title = '';
      sizeHeroTimerFrame();
    }
    function ensureStatTooltip() {
      let el = document.getElementById('bvStatTooltip');
      if (!el) {
        el = document.createElement('div');
        el.id = 'bvStatTooltip';
        el.className = 'bv-tz-tooltip bv-stat-tooltip';
        el.setAttribute('role', 'tooltip');
        el.hidden = true;
        document.body.appendChild(el);
      }
      return el;
    }

    function bindStatPillHover() {
      const tip = ensureStatTooltip();
      const pills = [totalWinnersBadge, totalRacesBadge, totalPlayersBadge, totalClaimedBadge].filter(Boolean);
      let activePill = null;
      const show = target => {
        const title = target && target.getAttribute('data-stat-title');
        const detail = target && target.getAttribute('data-stat-detail');
        if (!title || !detail) return;
        tip.innerHTML = `<div class="bv-tz-title">${esc(title)}</div><div class="bv-stat-tip-body">${esc(detail)}</div>`;
        tip.hidden = false;
        const rect = target.getBoundingClientRect();
        const tRect = tip.getBoundingClientRect();
        const left = Math.max(10, Math.min(window.innerWidth - tRect.width - 10, rect.left + (rect.width / 2) - (tRect.width / 2)));
        let top = rect.bottom + 8;
        if (top + tRect.height > window.innerHeight - 10) top = Math.max(10, rect.top - tRect.height - 8);
        tip.style.left = Math.round(left) + 'px';
        tip.style.top = Math.round(top) + 'px';
        activePill = target;
        pills.forEach(p => p.setAttribute('aria-expanded', String(p === target)));
      };
      const hide = () => {
        tip.hidden = true;
        activePill = null;
        pills.forEach(p => p.setAttribute('aria-expanded', 'false'));
      };
      const toggle = pill => {
        if (activePill === pill && !tip.hidden) hide();
        else show(pill);
      };
      pills.forEach(pill => {
        if (pill.dataset.statBound) return;
        pill.dataset.statBound = '1';
        pill.setAttribute('aria-expanded', 'false');
        // Hover only highlights the pill (neon red, in CSS) to show it is
        // clickable; the info itself opens only on click/tap or Enter/Space.
        pill.addEventListener('click', ev => {
          ev.stopPropagation();
          toggle(pill);
        });
        pill.addEventListener('keydown', ev => {
          if (pill.tagName === 'BUTTON') return; // native click handles it
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            toggle(pill);
          }
        });
      });
      document.addEventListener('click', ev => {
        if (!ev.target || !ev.target.closest || !ev.target.closest('[data-stat-tip]')) hide();
      });
      document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape' && !tip.hidden) hide();
      });
      const reposition = () => { if (activePill && !tip.hidden) show(activePill); };
      window.addEventListener('resize', reposition, { passive: true });
      window.addEventListener('scroll', reposition, { passive: true });
    }
    bindStatPillHover();

    let archivePlayerSetCache = { src: null, set: new Set() };
    function renderTelemetry() {
      updateStatusPillOnly();
      updateRaceTimers();
      const d = state.data || { totalRaces: 0, uniqueWinners: 0, ranking: [], races: [] };
      const rankingList = (Array.isArray(d.ranking) ? d.ranking : []).filter(p => p && p.winner && !isBannedDriverName(p.winner));
      const hasFiltered = Array.isArray(d.ranking) && rankingList.length < d.ranking.length;
      const winnersCount = hasFiltered ? rankingList.length : Number(d.uniqueWinners || rankingList.length || 0);
      const canonicalLatest = resolveCanonicalLatestRace(d);
      const totalRacesCount = Math.max(Number(d.totalRaces || 0), Number(canonicalLatest && canonicalLatest.raceNumber || 0));
      const playerSet = new Set();
      rankingList.forEach(p => {
        const n = String(p && p.winner || '').trim();
        if (n && n !== CENSORED_LABEL && !isBannedDriverName(n)) playerSet.add(n.toLowerCase());
      });
      const collectFromRace = r => {
        if (!r) return;
        const w = String(r.winner || '').trim();
        if (w && w !== CENSORED_LABEL && !r.censored && !isBannedDriverName(w)) playerSet.add(w.toLowerCase());
        (Array.isArray(r.players) ? r.players : []).forEach(pl => {
          if (!pl || pl.banned || pl.censored) return;
          const n = String(pl.name || '').trim();
          if (n && n !== CENSORED_LABEL && !isBannedDriverName(n)) playerSet.add(n.toLowerCase());
        });
      };
      (d.races || []).forEach(collectFromRace);
      // bvsmooth2: archive player set cached by archive identity; the
      // 7979-race x players scan ran on every telemetry render.
      if (archivePlayerSetCache.src !== state.archiveRaces) {
        const set = new Set();
        const collectArchive = r => {
          if (!r) return;
          const w = String(r.winner || '').trim();
          if (w && w !== CENSORED_LABEL && !r.censored && !isBannedDriverName(w)) set.add(w.toLowerCase());
          (Array.isArray(r.players) ? r.players : []).forEach(pl => {
            if (!pl || pl.banned || pl.censored) return;
            const n = String(pl.name || '').trim();
            if (n && n !== CENSORED_LABEL && !isBannedDriverName(n)) set.add(n.toLowerCase());
          });
        };
        (state.archiveRaces || []).forEach(collectArchive);
        archivePlayerSetCache = { src: state.archiveRaces, set };
      }
      archivePlayerSetCache.set.forEach(n => playerSet.add(n));
      if (d.lastRace) collectFromRace(d.lastRace);
      const uniquePlayersCount = Math.max(winnersCount, playerSet.size, hasFiltered ? 0 : Number(d.uniquePlayers || 0));
      const claimedCount = Object.entries(state.profiles || {}).filter(([k, p]) => p && !isBannedDriverName(p.nickname || k) && (p.nationality || p.countryCode || p.car)).length;
      const claimedPctShare = uniquePlayersCount > 0 ? Math.min(100, Math.round((claimedCount / uniquePlayersCount) * 100)) : 0;
      const totalPoolVal = rankingList.reduce((acc, p) => acc + (Number(p && p.totalPrizeValue) || 0), 0);
      const topDriver = rankingList[0];
      const winPctShare = uniquePlayersCount > 0 ? Math.round((winnersCount / uniquePlayersCount) * 100) : 0;

      if (totalWinnersBadge) {
        totalWinnersBadge.innerHTML = `🏆 <strong>${esc(winnersCount)}</strong>`;
        totalWinnersBadge.setAttribute('data-stat-title', 'UNIQUE RACE WINNERS');
        totalWinnersBadge.setAttribute('data-stat-detail', topDriver
          ? `${winnersCount} distinct drivers have won a Bayview race (${winPctShare}% of tracked drivers). Leader: ${topDriver.winner} (${topDriver.wins} wins).`
          : `${winnersCount} distinct drivers have won a Bayview Highway race.`);
      }
      if (totalRacesBadge) {
        totalRacesBadge.innerHTML = `🏁 <strong>${esc(totalRacesCount)}</strong>`;
        totalRacesBadge.setAttribute('data-stat-title', 'SETTLED BAYVIEW RACES');
        totalRacesBadge.setAttribute('data-stat-detail', `${totalRacesCount} completed Bayview Highway events counted. Total winner bounty distributed: ${formatMoney(totalPoolVal)}.`);
      }
      if (totalPlayersBadge) {
        totalPlayersBadge.innerHTML = `🏎️ <strong>${esc(uniquePlayersCount)}</strong>`;
        totalPlayersBadge.setAttribute('data-stat-title', 'DISTINCT PARTICIPANTS');
        totalPlayersBadge.setAttribute('data-stat-detail', `${uniquePlayersCount} unique driver names found across all Bayview race records, including archived races (${winnersCount} winners + ${Math.max(0, uniquePlayersCount - winnersCount)} challengers).`);
      }
      if (totalClaimedBadge) {
        totalClaimedBadge.textContent = '?';
        totalClaimedBadge.setAttribute('data-stat-title', `CLAIMED PROFILES (${claimedCount})`);
        totalClaimedBadge.setAttribute('data-stat-detail', `${claimedCount} claimed driver profiles synced (${claimedPctShare}% of ${uniquePlayersCount} total racers) with nationality & car via website, Discord or in-game chat. Click any driver to view their profile.`);
      }
    }

    function buildClaimPopoverHtml(driverName, discordUrl, labelHtml, extraBoxCls) {
      return `
        <div class="bv-claim-profile-box ${extraBoxCls || ''}">
          <button type="button" class="bv-claim-trigger" aria-expanded="false">
            ${labelHtml}
            <span class="bv-claim-info-dot" aria-hidden="true">i</span>
          </button>
          <div class="bv-claim-popover" role="tooltip">
            <p>Claim your profile in order to edit your infos (this data is not broadcasted by the game realtime — create a simple profile here in the website or by using the Discord bot of wotan_race server).</p>
            <div class="bv-claim-pop-actions">
              <button type="button" class="bv-claim-open-btn" data-claim-open="${esc(driverName || '')}">CLAIM ON WEBSITE</button>
              <a href="${esc(discordUrl)}" target="_blank" rel="noopener noreferrer" class="bv-claim-discord-btn">DISCORD BOT</a>
            </div>
          </div>
        </div>
      `;
    }

    function buildTableUnknownClaimHtml(driverName) {
      return `<button type="button" class="bv-table-unknown-btn" data-claim-hover="${esc(driverName || '')}"><span>Unknown</span><span class="bv-claim-info-dot" aria-hidden="true">i</span></button>`;
    }

    let floatClaimHideTimer = 0;
    function getOrCreateFloatClaimPopover() {
      let pop = document.getElementById('bvClaimFloatPop');
      if (!pop) {
        pop = document.createElement('div');
        pop.id = 'bvClaimFloatPop';
        pop.className = 'bv-claim-float-pop';
        pop.hidden = true;
        pop.innerHTML = `
          <p>Claim your profile in order to edit your infos (this data is not broadcasted by the game realtime — create a simple profile here in the website or by using the Discord bot of wotan_race server).</p>
          <div class="bv-claim-pop-actions">
            <button type="button" class="bv-claim-open-btn" id="bvFloatClaimOpenBtn" data-claim-open="">CLAIM ON WEBSITE</button>
            <a href="${esc(getDiscordServerUrl())}" target="_blank" rel="noopener noreferrer" class="bv-claim-discord-btn">DISCORD BOT</a>
          </div>
        `;
        document.body.appendChild(pop);
        pop.addEventListener('mouseenter', () => { clearTimeout(floatClaimHideTimer); });
        window.addEventListener('resize', () => { pop.__bvClaimH = 0; });
        pop.addEventListener('mouseleave', () => {
          floatClaimHideTimer = setTimeout(() => { pop.hidden = true; }, 160);
        });
        pop.addEventListener('click', ev => {
          const btn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-open]') : null;
          if (btn) {
            pop.hidden = true;
            openClaimProfileModal(btn.getAttribute('data-claim-open') || '');
          }
        });
      }
      return pop;
    }

    function showFloatClaimPopover(triggerEl, driverName) {
      const pop = getOrCreateFloatClaimPopover();
      clearTimeout(floatClaimHideTimer);
      const openBtn = document.getElementById('bvFloatClaimOpenBtn');
      if (openBtn) openBtn.setAttribute('data-claim-open', driverName || '');
      pop.hidden = false;
      const rect = triggerEl.getBoundingClientRect();
      const pw = Math.min(350, window.innerWidth - 20);
      const ph = pop.__bvClaimH || (pop.__bvClaimH = pop.offsetHeight || 150); // hoverfix1: static content, measure once
      const left = Math.max(10, Math.min(window.innerWidth - pw - 10, rect.left));
      const top = rect.top > ph + 16 ? (rect.top - ph - 8) : (rect.bottom + 8);
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }

    function fitSpotlightDriverName() {
      const nameEl = document.getElementById('bvLwWinnerName');
      const isMobile = window.innerWidth <= 720 || document.documentElement.dataset.samsungMobile === 'true';
      if (nameEl) {
        nameEl.style.fontSize = '';
        let sizePx = isMobile ? 26 : 32;
        const minPx = isMobile ? 13 : 14;
        nameEl.style.fontSize = sizePx + 'px';
        while (sizePx > minPx && nameEl.scrollWidth > nameEl.clientWidth + 1) {
          sizePx -= 1;
          nameEl.style.fontSize = sizePx + 'px';
        }
      }
      if (lastWinnerMount) {
        lastWinnerMount.querySelectorAll('.bv-lw-info-val, .bv-runner-sq-val, .bv-lw-runner-name').forEach(el => {
          el.style.fontSize = '';
          const defaultSize = parseFloat(window.getComputedStyle(el).fontSize) || 11;
          let cur = defaultSize;
          const minSize = el.classList.contains('bv-lw-runner-name') ? 9 : 8.5;
          while (cur > minSize && el.scrollWidth > el.clientWidth + 1) {
            cur -= 0.5;
            el.style.fontSize = cur + 'px';
          }
        });
      }
    }

    function wireClaimPopovers(container) {
      if (!container) return;
      container.querySelectorAll('.bv-claim-profile-box').forEach(box => {
        const trigger = box.querySelector('.bv-claim-trigger');
        if (!trigger) return;
        trigger.addEventListener('click', ev => {
          ev.stopPropagation();
          const willOpen = !box.classList.contains('is-open');
          document.querySelectorAll('.bv-claim-profile-box.is-open').forEach(other => {
            if (other !== box) {
              other.classList.remove('is-open');
              const otr = other.querySelector('.bv-claim-trigger');
              if (otr) otr.setAttribute('aria-expanded', 'false');
            }
          });
          box.classList.toggle('is-open', willOpen);
          trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
      });
    }


    function lwRankingInfo(name) {
      const key = String(name || '').trim().toLowerCase();
      if (!key) return null;
      const rows = (state.data && Array.isArray(state.data.ranking)) ? state.data.ranking : [];
      return rows.find(r => String(r.winner || '').trim().toLowerCase() === key) || null;
    }
    function lwParseTimeSec(t) {
      const m = String(t || '').trim().match(/^(?:(\d+):)?(\d{1,2}(?:\.\d+)?)$/);
      if (!m) return null;
      return (Number(m[1] || 0) * 60) + Number(m[2]);
    }
    const LW_TROPHY_PNG = {
      gold: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJ8AAADACAMAAAAtHUHwAAADAFBMVEUAAACOVwzTlyx2RQXtuEtqOQKpaBD4xlP812+0dhblqDP9549PKQHHiibKhxeaYxKJSgb99a/xyGv9+cz9/frvtDncojX8/fyueCj22IxaMwO5hCv66aupWAbIeA3Up08vFwLWkxvjq0UVBwD84XbLmUrpyYz801nlumuTZyfatW7+8pe8gRxpKwPPqWvnlw3u2KxIGQLvpg2GOwPFagP//3///6qxh0fWt4ipZyTt2Kf16Mzas1b/f3/inCn//wDt1665k0//qlWOZTXqyJM6IwmHWySbczGqqlUhDgGkSwX/AAD/qqrj3NTjigb5xTb81izs2Kx/f3/izKfWomN4Vya/v3/aq2Dv2a/aw47qxouqqarZqF7Qpmr/fwD1txXjuHf7xhTuw3F8UhXbwXPlxpDnyJa2jVPJqXPTt4jRuJPYxq/S1Pnmy6Xs1rHt5dNoSiWjfUOxjmHNr47MyM3hvYfz05jp5+1/fwC1lGbDeCzHikf/v7/65bFtSy7WtpjX/f/7vn795U745bLr5NHv5M1VAABnXGiCWS6Xc0+qVQCldknQqHLSt5HVt4fnymrnxZb8+dT9+M4AAP9/AAB/PwB/fz+FXC+XZUeXdkiqVVWlaxC/fz+thl2viEq6mWq6szLGnGrJqHfatnnLuKXqqxbtxXbozanx1bTy2Kb257X66LIkJVllSTOLWB2PZjePaES7kUq3mXS3t+y72vnYlDLKmlHZsnLcwpvcx6XW183/VQDky6Xv1Zj004zm1sb46ckA//84Hg5MOjdVVVVrSC97Vi9iUkuMXSSZaCqJaEGccTmbdmm+saO25e7vfzn8/PEAJJwKav9/Pz9gTRh///+qAACqqv/Ejznpwnr87Mr8+dT999L/+M0bEAoA/wA/P/8zRHczZrJfZ49VqlVFov9uVkOMPiqqAP+zgjaymYOwmpC4pIbDjD7/AP//VVX/f///qv/s28MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHEa7gAAABAHRSTlMA///////////////+/////////////wH////+///+///////+///////////////9/////wID//v6lf//Av8BT/8DpbD///8D//8BAxD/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',
      silver: 'data:image/png;base64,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',
      bronze: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJ4AAADACAMAAADC3yrOAAADAFBMVEUAAABMGANWJApzNRJpKQkzFQYrCgEVBwKQRRiTVi+JOQ6yZjKpWSeKSiXPdjarSA+ydk1ONypzRSrRhk3xl043IxhoGwH9/f3IaSpJDAGvVRr5t27miUaIKgP5plbOlm7KekSUZ0v95rP3yIyoakXxqWjrhTZvOiP22Kt/f3/9/Pz+9M381pLpuZBsRjWzhmhXQjYdEQnPp4zWlFRzWEj9xHbXo2/46M2nOwN7QRxXMhqZYjrXtJGqVVW4czrFWBLneS3HimQ6KyK3g1mqqlXPZBb/AAD1kzFVAAD/f3/XhDp5Uzl9AAB/Pz+JW0TVt6jl2tRCLiKSaE/pyKuEWUWPaVaQZlKxhm7Pp5BVVVWNVjiuh3CyhmuZUR2vmJCxmIqqqqrXtpj7s1d5Y1Svh3CrpJ+QZ0+/f3+nfGW3l4ZuW1SrdlOxhmi4knLMp47Vr5Pkxq7p2c2hb1OoiHhvSDduVUq/fz/x2spySjaUbWSadFbBSgLnnWPjrYfpyKt/PwBkTUKFWki20OPGkGva187/qqr//38/Pz9/fz+VeXGTd2ilfGe6moatpXrBnYXTqo/TtqTX/P//4prx6e49AABVNy5FMylVVQByXVl/fwCFUziUb2CVdGWXdmaqAACvORaqVQC5Yxasd1S6m4jYtJfUxbXrdhnhvJbqxa///wA/PwBDNS5kDABzV02HUzmLXEaQaVeZd2eahXeiTiOpZjm1kX26kXW0t7emscXFekrOjl/ClHjGkW7HmnrOmHPIpIzWq4zSx8Xoawvvew7/qlVdRzxaSkB5ZFqFGwKCPiKXWTeUdWamXCikXzukbU6sdli1dk6kd2CjjIPaxLPy6uU/Mih/HwBvH2R0NimaX5rMmWblXV303MUAVaoAqv8A/wAA//8/NTBVVap/bGCGSDOehHa+hj3AusD61775+vMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADXiZEMAAABAHRSTlMA/////////////////////////////wH+/////////////////////QL/////if/////////7///////7A////////wP/Af8DAv//AgT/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'
    };
    function lwTrophyHtml(posNum) {
      const kind = posNum === 1 ? 'gold' : posNum === 2 ? 'silver' : 'bronze';
      const label = posNum === 1 ? 'Gold trophy, 1st place' : posNum === 2 ? 'Silver trophy, 2nd place' : 'Bronze trophy, 3rd place';
      return `<img class="bv-lw-trophy bv-lw-trophy-${posNum}" src="${LW_TROPHY_PNG[kind]}" alt="${label}" title="#${posNum}" loading="eager" decoding="async">`;
    }
    // wintime1 (owner 2027-01-01 20:20): winner TIME frame is
    // BIGGER, right corner of the winner card, spanning the 2 rows
    // (name+car rows) -- CSS grid in wintime1 css, markup same.
    // framefix1 (owner correction 2027-01-01 19:52): rankrows1's
    // 3 stacked rows were WRONG and are reverted -- the spotlight is
    // back to the previous layout (winner big left, P2/P3 right).
    // Inside THAT layout only: 3 standardized frames (NAME, CAR,
    // TIME), info order name -> car -> nationality -> RANK, and
    // "RANK = #n" plain below with NO frame, winner included.
    function lwRankWinsHtml(name, extraCls, extraHtml) {
      const info = lwRankingInfo(name);
      const rank = info && info.rank ? '#' + info.rank : '--';
      const wins = info ? Number(info.wins || 0).toLocaleString('en-US') : '--';
      return `<span class="bv-lw-rankwins ${extraCls || ''}"><span class="bv-lw-rw-item"><span class="bv-lw-rw-lbl">RANK =</span> <strong>${esc(rank)}</strong></span><span class="bv-lw-rw-sep">·</span><span class="bv-lw-rw-item"><span class="bv-lw-rw-lbl">WINS =</span> <strong>${esc(wins)}</strong></span>${extraHtml || ''}</span>`;
    }

    // lasttime1 (owner 2027-01-01 17:16): TABLE opens a popup with
    // the spotlight race table — the exact expanded RECENT RACES
    // detail (ban box + renderPlayersGrid), never scroll/expand.
    function raceTablePopupEsc(ev) {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      closeRaceTablePopup();
    }
    function closeRaceTablePopup() {
      const modal = document.getElementById('bvRaceTableModal');
      if (modal) modal.remove();
      document.removeEventListener('keydown', raceTablePopupEsc, true);
    }
    function openRaceTablePopup(race, raceNum) {
      if (!race) return;
      closeRaceTablePopup();
      const modal = document.createElement('div');
      modal.id = 'bvRaceTableModal';
      modal.className = 'bv-country-modal bv-race-table-modal';
      const banBox = race.banAlert && race.banAlert.active
        ? `<div class="bv-ban-banner" style="margin:0 0 8px;">⚠ ${esc(formatBanAlertMessage(race.banAlert))}</div>`
        : '';
      modal.innerHTML = `
        <section class="bv-country-dialog bv-race-table-dialog" role="dialog" aria-modal="true" aria-label="Race #${esc(raceNum)} table">
          <button type="button" class="bv-country-close" data-race-table-close aria-label="Close">×</button>
          <div class="bv-race-table-head">
            <span class="bv-race-table-title">RACE #${esc(raceNum)} · TABLE</span>
            ${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: true })}
          </div>
          <div class="bv-race-table-body">${banBox}${renderPlayersGrid(race.players, 0, getDriverProfile, Boolean(race.banAlert && race.banAlert.active), race)}</div>
        </section>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', ev => {
        if (ev.target === modal || (ev.target.closest && ev.target.closest('[data-race-table-close]'))) { closeRaceTablePopup(); return; }
        const profileBtn = ev.target.closest ? ev.target.closest('[data-player-profile]') : null;
        if (profileBtn && window.WotanBayviewProfilePopup) {
          ev.preventDefault();
          ev.stopPropagation();
          if (!(state.archiveRaces && state.archiveRaces.length)) fetchArchiveFallback(true);
          window.WotanBayviewProfilePopup.open(profileBtn.getAttribute('data-player-profile') || '',
            profileBtn.getAttribute('data-profile-tab-target') ? { tab: profileBtn.getAttribute('data-profile-tab-target') } : undefined);
        }
      });
      document.addEventListener('keydown', raceTablePopupEsc, true);
      const closeBtn = modal.querySelector('[data-race-table-close]');
      if (closeBtn) closeBtn.focus();
    }

    let __bvLastSpotlightHtml = null; // hoverfix1
    function renderLastWinnerSpotlight() {
      if (!lastWinnerMount) return;
      const d = state.data || { totalRaces: 0, lastRace: null, races: [] };
      const lastRace = resolveCanonicalLatestRace(d);
      lastWinnerMount.classList.toggle('bv-is-fresh', Boolean(state.freshFlash));

      if (!lastRace) {
        const __emptyHtml = '<div class="bv-empty">Waiting for latest race result...</div>';
        if (__bvLastSpotlightHtml !== __emptyHtml) { __bvLastSpotlightHtml = __emptyHtml; lastWinnerMount.innerHTML = __emptyHtml; }
        return;
      }

      const players = Array.isArray(lastRace.players) ? lastRace.players : [];
      const secondPlace = players.find(p => String(p.pos) === '2') || null;
      const thirdPlace = players.find(p => String(p.pos) === '3') || null;
      const raceMs = toEpochMs(lastRace.finishedAt || lastRace.updatedAt || d.updatedAt);
      const raceNum = lastRace.raceNumber || d.totalRaces || 1;
      const raceLookupKey = registerRaceLookup(lastRace, raceNum);
      const prof = getDriverProfile(lastRace.winner);
      const flagHtml = prof ? renderFlagBadgeHtml(prof.nationality, prof.countryCode) : '?';
      const discordUrl = getDiscordServerUrl();

      const hasNat = Boolean(prof && prof.nationality);
      const hasCar = Boolean(prof && prof.car);
      const natBoxHtml = hasNat
        ? `
          <div class="bv-lw-info-box is-claimed">
            <span class="bv-lw-info-lbl">NATIONALITY</span>
            <span class="bv-lw-info-val-row">
              <span class="bv-lw-info-val">${esc(prof.nationality)}</span>
            </span>
          </div>
        `
        : buildClaimPopoverHtml(
            lastRace.winner || '',
            discordUrl,
            '<span class="bv-lw-info-lbl">NATIONALITY</span><span class="bv-lw-info-val is-unknown">Unknown</span>',
            'is-lw-row'
          );
      const carBoxHtml = hasCar
        ? `
          <div class="bv-lw-info-box is-claimed">
            <span class="bv-lw-info-lbl">CAR</span>
            <span class="bv-lw-info-val-row">
              <span class="bv-lw-info-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>
            </span>
          </div>
        `
        : buildClaimPopoverHtml(
            lastRace.winner || '',
            discordUrl,
            '<span class="bv-lw-info-lbl">CAR</span><span class="bv-lw-info-val is-unknown">Unknown</span>',
            'is-lw-row'
          );

      const winnerPlace = players.find(p => String(p.pos) === '1') || null;
      const winnerBanned = isBannedDriverName(lastRace.winner);
      const frameCarHtml = (rawName, placeObj, profObj, banned) => {
        const raceCar = (!banned && placeObj && placeObj.car) ? String(placeObj.car).trim() : '';
        const carRaw = raceCar || ((!banned && profObj && profObj.car) ? String(profObj.car).trim() : '');
        const collected = (!banned && rawName) ? collectedCollectorFor(rawName) : '';
        return {
          title: collected ? 'COLLECTED' : (carRaw || 'Unknown'),
          html: collected
            ? collectedChipHtml(rawName)
            : `<span class="bv-lw-frame-val">${esc(carRaw ? (minifyCarName(carRaw) || carRaw) : 'Unknown')}</span>`
        };
      };
      const winnerCar = frameCarHtml(lastRace.winner, winnerPlace, prof, winnerBanned);
      // lastwin1 (owner 2027-01-02 05:01): nationality is NEVER
      // written in the spotlight -- the existing table square
      // (bv-flag-sq via flagSqHtml, is-unk "?" claim square when
      // unknown, same as the standings) sits before the nickname.
      const lwFlagSqHtml = (profObj, rawName, banned) => {
        if (!banned && profObj && (profObj.nationality || profObj.countryCode)) {
          const sq = flagSqHtml(profObj.nationality, profObj.countryCode);
          if (sq) return sq.replace('class="bv-flag-sq', 'class="bv-flag-sq bv-lw-flag-sq');
        }
        if (!banned && rawName) return `<button type="button" class="bv-flag-sq is-unk bv-lw-flag-sq" data-claim-hover="${esc(rawName)}" title="Claim nationality &amp; car">?</button>`;
        return '<span class="bv-flag-sq is-unk bv-lw-flag-sq" aria-hidden="true">?</span>';
      };
      const winnerBountyHtml = `<span class="bv-lw-rw-sep">·</span><span class="bv-lw-rw-item"><span class="bv-lw-rw-lbl">BOUNTY =</span> <strong class="bv-lw-bounty-val">${esc(formatMoney(lastRace.winnerPrize || 0))}</strong></span>`;

      const banAlertHtml = lastRace.banAlert && lastRace.banAlert.active
        ? `<div class="bv-ban-banner">⚠ ${esc(formatBanAlertMessage(lastRace.banAlert))}</div>`
        : '';

      const renderSpotlightRunner = (placeObj, posNum) => {
        const runnerBanned = Boolean(placeObj && (placeObj.banned || placeObj.censored || isBannedDriverName(placeObj.name)));
        const rName = runnerBanned ? '--' : ((placeObj && placeObj.name) || '--');
        const rTime = runnerBanned ? '--' : ((placeObj && placeObj.time) || '--');
        const rProf = (!runnerBanned && placeObj && placeObj.name) ? getDriverProfile(placeObj.name) : null;
        const rCar = frameCarHtml(placeObj && placeObj.name, placeObj, rProf, runnerBanned);
        const winnerSec = lwParseTimeSec(lastRace.winnerTime);
        const runnerSec = lwParseTimeSec(rTime);
        const gapSec = (!runnerBanned && winnerSec != null && runnerSec != null) ? (runnerSec - winnerSec) : null;
        const gapHtml = gapSec != null && gapSec > 0 ? `<span class="bv-lw-gap" title="Gap to #1">+${gapSec.toFixed(2)}s</span>` : '';
        return `
          <div class="bv-lw-runner-card r${posNum}">
            ${flagBackdropHtml(rProf && rProf.nationality, rProf && rProf.countryCode)}
            ${lwTrophyHtml(posNum)}
            <span class="bv-lw-runner-info">
              <span class="bv-lw-frames">
                <span class="bv-lw-frame bv-lw-frame-name">${lwFlagSqHtml(rProf, placeObj && placeObj.name, runnerBanned)}<span class="bv-lw-runner-name bv-profile-clickable" data-player-profile="${esc(rName)}" tabindex="0" role="button" aria-label="Open ${esc(rName)} profile" title="${esc(rName)}">${esc(rName)}</span>${runnerBanned ? '' : verifiedSealHtml(rProf, rName)}</span>
                <span class="bv-lw-frame bv-lw-frame-car" title="${esc(rCar.title)}"><span class="bv-lw-frame-lbl">CAR:</span>${rCar.html}</span>
              </span>
              ${runnerBanned ? '' : lwRankWinsHtml(rName, 'is-runner')}
            </span>
            <span class="bv-lw-frame bv-lw-frame-time"><span class="bv-lw-frame-lbl">TIME</span><span class="bv-lw-frame-val">${esc(rTime)}</span>${gapHtml}</span>
          </div>
        `;
      };

      const lwTrophyWatermark = '<svg class="bv-lw-rank1-trophy" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="rgba(255,215,0,0.22)" stroke="rgba(255,215,0,0.48)" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 5.5H4.5A1.5 1.5 0 0 0 3 7v1.2A3.8 3.8 0 0 0 6.8 12H7M17 5.5h2.5A1.5 1.5 0 0 1 21 7v1.2A3.8 3.8 0 0 1 17.2 12H17" fill="none" stroke="rgba(255,215,0,0.42)" stroke-width="1.5" stroke-linecap="round"/><path d="M12 14v4M8.5 20h7M10 18h4" fill="none" stroke="rgba(255,215,0,0.42)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

      const __spotlightHtml = `
        <div class="bv-lw-inner">
          <div class="bv-lw-top-row">
            <div class="bv-lw-top-right">
              <button type="button" class="bv-lw-live-badge bv-lw-time-btn" data-tz-globe-trigger data-ts="${esc(raceMs || '')}" data-secs="1" title="Race finish time - choose timezone" aria-label="Race finish time, choose timezone">${renderUtcTimeNode(raceMs, { seconds: true })}</button>
              <span class="bv-lw-races-pill bv-lw-meta-card" title="Counted Race ID (#${esc(raceNum)})"><span class="bv-lw-meta-lbl">ID</span><strong>#${esc(raceNum)}</strong></span>
              <div class="bv-lw-top-actions">
                <button type="button" class="bv-replay-btn is-compact" data-replay-key="${esc(raceLookupKey)}" title="View replay">▶ REPLAY</button>
                <button type="button" class="bv-lw-full-btn" data-bv-race-table="true" title="View full race table">TABLE</button>
              </div>
            </div>
          </div>
          ${banAlertHtml}
          <div class="bv-lw-main">
            <div class="bv-lw-left-col">
              ${flagBackdropHtml(prof && prof.nationality, prof && prof.countryCode)}
              <span class="bv-lw-rank1-trophy-wrap" aria-label="#1 Winner">${lwTrophyHtml(1)}</span>
              <div class="bv-lw-winner-info">
                <span class="bv-lw-frame bv-lw-frame-name">${lwFlagSqHtml(prof, lastRace.winner, winnerBanned)}<span id="bvLwWinnerName" class="bv-lw-name${(!winnerBanned && lastRace.winner) ? ' bv-profile-clickable" data-player-profile="' + esc(lastRace.winner) + '" tabindex="0" role="button" aria-label="Open ' + esc(lastRace.winner) + ' profile' : ''}" title="${esc(winnerBanned ? CENSORED_LABEL : (lastRace.winner || '--'))}"><span class="bv-lw-winner-name-text">${esc(winnerBanned ? CENSORED_LABEL : (lastRace.winner || '--'))}</span>${winnerBanned ? '' : verifiedSealHtml(prof, lastRace.winner)}</span></span>
                <span class="bv-lw-frame bv-lw-frame-car" title="${esc(winnerCar.title)}"><span class="bv-lw-frame-lbl">CAR:</span>${winnerCar.html}</span>
                <span class="bv-lw-frame bv-lw-frame-time"><span class="bv-lw-frame-lbl">TIME</span><span class="bv-lw-frame-val">${esc(winnerBanned ? '--' : (lastRace.winnerTime || '--'))}</span></span>
                ${winnerBanned ? '' : lwRankWinsHtml(lastRace.winner, 'is-winner', winnerBountyHtml)}
              </div>
            </div>

            <div class="bv-lw-right-col">
              <div class="bv-lw-runners-stack">
                ${renderSpotlightRunner(secondPlace, 2)}
                ${renderSpotlightRunner(thirdPlace, 3)}
              </div>
              <div class="bv-lw-actions bv-lw-mobile-actions">
                <button type="button" class="bv-replay-btn is-compact" data-replay-key="${esc(raceLookupKey)}" title="View replay">▶ REPLAY</button>
                <button type="button" class="bv-lw-full-btn" data-bv-race-table="true" title="View full race table">TABLE</button>
              </div>
            </div>
          </div>
        </div>
      `;
      // hoverfix1: identical spotlight markup must not replace the DOM.
      // Badges/verified/archive/excomm/visibility rerenders were killing
      // :hover, focus and the claim popover under a stationary mouse.
      if (__spotlightHtml === __bvLastSpotlightHtml) return;
      __bvLastSpotlightHtml = __spotlightHtml;
      lastWinnerMount.innerHTML = __spotlightHtml;

      wireClaimPopovers(lastWinnerMount);
      requestAnimationFrame(fitSpotlightDriverName);

      lastWinnerMount.querySelectorAll('[data-bv-race-table]').forEach(btn => {
        btn.addEventListener('click', () => openRaceTablePopup(lastRace, raceNum));
      });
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
      const top3 = rankByDisplayMainWins((d.ranking || []).filter(p => p && p.winner && !isBannedDriverName(p.winner))).slice(0, 3);
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const soulState = soulEventState(d);

      const discordUrl = getDiscordServerUrl();
      podiumMount.innerHTML = top3.length
        ? `<div class="bv-podium-grid ${MOBILE_PODIUM_VERTICAL ? 'is-mob-vertical' : 'is-mob-horizontal'}">${top3.map(p => {
            const rCls = rankClass(p.rank);
            const pct = totalRacesCount > 0 ? ((realMainWins(p) / totalRacesCount) * 100).toFixed(0) : '0'; // WIN % = real wins, never the harvest overlay
            const prof = getDriverProfile(p.winner);
            const flagHtml = prof && (prof.nationality || prof.countryCode) ? renderFlagBadgeHtml(prof.nationality, prof.countryCode) : '?';
            const natCell = (prof && prof.nationality)
              ? `<div class="bv-podium-field is-claimed"><span class="bv-podium-field-lbl">NATIONALITY</span><span class="bv-podium-field-val">${esc(prof.nationality)}</span></div>`
              : buildClaimPopoverHtml(
                  p.winner || '',
                  discordUrl,
                  '<span class="bv-podium-field-lbl">NATIONALITY</span><span class="bv-podium-field-val is-unknown">Unknown</span>',
                  'is-podium'
                );
            const carCell = (prof && prof.car)
              ? `<div class="bv-podium-field is-claimed"><span class="bv-podium-field-lbl">CAR</span><span class="bv-podium-field-val-row"><span class="bv-podium-car-text" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span></span></div>`
              : buildClaimPopoverHtml(
                  p.winner || '',
                  discordUrl,
                  '<span class="bv-podium-field-lbl">CAR</span><span class="bv-podium-field-val is-unknown">Unknown</span>',
                  'is-podium'
                );
            return `
              <article class="bv-podium-card ${rCls} ${state.freshFlash ? 'bv-is-fresh' : ''}">
                <div class="bv-podium-inner">
                  <div class="bv-podium-top">
                    <span class="bv-rank-badge ${rCls}">${esc(rankLabel(p.rank))}<span class="bv-rank-flag-dot" title="${esc((prof && prof.nationality) || 'Unknown nationality')}">${flagHtml}</span></span>
                    <span class="bv-wins-chip">${esc(displayMainWins(p))} WINS · ${esc(pct)}%</span>
                  </div>
                  <div class="bv-podium-driver-row">
                    <span class="bv-trophy-box" aria-hidden="true">${trophySvg(p.rank)}</span>
                    <div class="bv-podium-name-row">
                      <div class="bv-podium-name bv-profile-clickable${isSoulCollectorName(p.winner, soulState) ? ' is-soul-collector' : ''}" data-player-profile="${esc(p.winner)}" tabindex="0" role="button" aria-label="Open ${esc(p.winner)} profile" title="${esc(p.winner)}">${buildSoulCollectorNameHtml(p.winner, soulState, 'sm')}</div>
                      <span class="bv-flag-slot bv-podium-flag" title="${esc((prof && prof.nationality) || 'Unknown nationality')}">${flagHtml}</span>
                    </div>
                  </div>
                  <div class="bv-podium-metrics">
                    <div class="bv-metric">
                      <span class="bv-metric-label">Best Time</span>
                      <span class="bv-metric-val">${warnedBestHtml(p.winner, esc(p.bestTime || '--'))}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Last Win</span>
                      <span class="bv-metric-val">${renderUtcTimeNode(p.lastAt, { seconds: false })}</span>
                    </div>
                    <div class="bv-metric">
                      <span class="bv-metric-label">Total Bounty</span>
                      <span class="bv-metric-val bv-prize">${esc(formatMoney(p.totalPrizeValue || p.totalPrize))}</span>
                    </div>
                  </div>
                  <div class="bv-podium-profile-grid">
                    ${natCell}
                    ${carCell}
                  </div>
                </div>
              </article>
            `;
          }).join('')}</div>`
        : '<div class="hud-card"><div class="bv-empty">Waiting for leaderboard results...</div></div>';
      wireClaimPopovers(podiumMount);
    }

    function sortedRanking(list) {
      const source = Array.isArray(list) ? list.filter(p => p && p.winner && !isBannedDriverName(p.winner)) : [];
      if (state.sortBy === 'skulls') {
        const byName = new Map();
        source.forEach(player => byName.set(String(player.winner).trim().toLowerCase(), player));
        Object.values(state.skullRanking || {}).forEach(player => {
          const nickname = String(player && player.nickname || '').trim();
          const key = nickname.toLowerCase();
          if (!key || isBannedDriverName(nickname) || byName.has(key)) return;
          byName.set(key, { rank: 0, winner: nickname, wins: 0, bestTime: '', lastAt: 0, totalPrize: '0$', totalPrizeValue: 0 });
        });
        const q = String(state.filter || '').trim().toLowerCase();
        const skullRows = Array.from(byName.values()).filter(p => !q || String(p.winner).toLowerCase().includes(q));
        skullRows.sort((a, b) => {
          const aSkulls = getSkullCounts(a.winner), bSkulls = getSkullCounts(b.winner);
          return (bSkulls.goldSkulls - aSkulls.goldSkulls) || (bSkulls.silverSkulls - aSkulls.silverSkulls) || (bSkulls.bronzeSkulls - aSkulls.bronzeSkulls) ||
            (displayMainWins(b) - displayMainWins(a)) || String(a.winner).localeCompare(String(b.winner));
        });
        return skullRows.map((player, index) => ({ ...player, rank: index + 1 }));
      }
      if (state.sortBy === 'streaks') {
        const byName = new Map();
        source.forEach(player => byName.set(String(player.winner).trim().toLowerCase(), player));
        Object.values(state.streakRanking || {}).forEach(player => {
          const nickname = String(player && player.nickname || '').trim();
          const key = nickname.toLowerCase();
          if (!key || isBannedDriverName(nickname) || byName.has(key)) return;
          byName.set(key, { rank: 0, winner: nickname, wins: 0, bestTime: '', lastAt: 0, totalPrize: '0$', totalPrizeValue: 0 });
        });
        const q = String(state.filter || '').trim().toLowerCase();
        const streakRows = Array.from(byName.values()).filter(p => !q || String(p.winner).toLowerCase().includes(q));
        streakRows.sort((a, b) => {
          const aStreak = getStreakCounts(a.winner), bStreak = getStreakCounts(b.winner);
          return (bStreak.bestStreak - aStreak.bestStreak) || (bStreak.currentStreak - aStreak.currentStreak) ||
            (bStreak.lastWinRaceNumber - aStreak.lastWinRaceNumber) || String(a.winner).localeCompare(String(b.winner));
        });
        return streakRows.map((player, index) => ({ ...player, rank: index + 1 }));
      }
      const q = String(state.filter || '').trim().toLowerCase();
      if (state.sortBy !== 'doom' && state.sortBy !== 'recent' && state.sortBy !== 'bestTime') {
        // TOTAL RANKING default: order + POS by displayed main wins (harvest
        // overlay included), ranked before the search filter so a filtered
        // row keeps its real position.
        const ranked = rankByDisplayMainWins(source);
        return q ? ranked.filter(p => String(p.winner).toLowerCase().includes(q)) : ranked;
      }
      /* DOOM 10K FILTER = COLLECTOR ONLY (owner order 2026-12-30):
         once the DOOM event is closed for the current 10,000-race
         cycle (a soul harvest exists), the DOOM 10K filter shows
         only the collector; every other driver is out of THIS
         filter only. The collector is derived from the harvest
         (soulEventState: overall doomCurse.harvest and/or backend
         getSoulCollectorState harvests), never hardcoded, so the
         next cycle's collector is picked up by himself. While the
         event is still open, and again at the cycle reset
         (totalRaces >= cycle end / next cycle), the DOOM ranking
         lists everyone as before. Other filters never reach this
         gate with sortBy 'doom', so they stay untouched. The
         search box still intersects: searching another name in
         the closed DOOM filter yields no rows. */
      const doomSoulState = state.sortBy === 'doom'
        ? soulEventState(state.data || {}) : null;
      const doomCollectorOnly = Boolean(doomSoulState &&
        doomSoulState.closed && doomSoulState.collectorKey);
      const base = source.filter(p => {
        if (doomCollectorOnly && !isSoulCollectorName(p.winner, doomSoulState)) return false;
        if (!q) return true;
        return String(p.winner).toLowerCase().includes(q);
      });
      const out = base.slice();
      if (state.sortBy === 'doom') {
        out.sort((a, b) => (getDoomSeasonWins(b) - getDoomSeasonWins(a)) || (displayMainWins(b) - displayMainWins(a)) || (Number(a.rank || 9999) - Number(b.rank || 9999)));
      } else if (state.sortBy === 'recent') {
        out.sort((a, b) => (Number(b.lastAt || 0) - Number(a.lastAt || 0)) || (displayMainWins(b) - displayMainWins(a)));
      } else if (state.sortBy === 'bestTime') {
        out.sort((a, b) => (parseRaceMs(a.bestTime) - parseRaceMs(b.bestTime)) || (displayMainWins(b) - displayMainWins(a)));
      }
      return out;
    }

    let canonicalRecentCache = { sig: '', races: null };
    function getCanonicalRecentRaces(dataObj) {
      const d = dataObj || state.data || {};
      const sig = [Number(d.revision || 0), (d.races || []).length,
        (d.recentRaces || []).length, (state.archiveRaces || []).length,
        d.lastRace ? raceIdentityKey(d.lastRace) : ''].join('|');
      if (canonicalRecentCache.sig === sig && canonicalRecentCache.races) {
        return canonicalRecentCache.races;
      }
      const races = mergeCanonicalFinalRaces([d.recentRaces, d.races, state.archiveRaces, d.lastRace ? [d.lastRace] : []]);
      canonicalRecentCache = { sig, races };
      return races;
    }

    function resolveCanonicalLatestRace(dataObj) {
      const d = dataObj || state.data || {};
      const canonical = getCanonicalRecentRaces(d);
      if (canonical.length) return canonical[0];
      return d.lastRace || (d.races && d.races[0]) || null;
    }

    function sortedRecentRaceRows() {
      const q = String(state.filter || '').trim().toLowerCase();
      return getCanonicalRecentRaces(state.data)
        .filter(race => !q || String(race.winner || '').toLowerCase().includes(q));
    }

    function rankingPageItems(total, current, recent) {
      if (recent) {
        const start = Math.max(1, Math.min(current - 2, total - 4));
        return Array.from({ length: Math.min(5, total) }, (_, i) => start + i);
      }
      if (total <= 9) return Array.from({ length: total }, (_, i) => i + 1);
      const pages = new Set([1, total]);
      const start = current <= 4 ? 1 : current >= total - 3 ? total - 4 : current - 2;
      const end = current <= 4 ? 5 : current >= total - 3 ? total : current + 2;
      for (let page = start; page <= end; page++) pages.add(page);
      const sorted = [...pages].sort((a, b) => a - b);
      const items = [];
      for (const page of sorted) {
        const previous = items[items.length - 1];
        if (typeof previous === 'number' && page - previous === 2) items.push(previous + 1);
        else if (typeof previous === 'number' && page - previous > 2) items.push(null);
        items.push(page);
      }
      return items;
    }

    function buildTableDoomSkullHtml(sizeKey) {
      const sz = sizeKey === 'xs' ? 'xs' : 'sm';
      const prefix = (window.WotanApp && typeof window.WotanApp.getRootPrefix === 'function' && window.WotanApp.getRootPrefix()) || '../';
      const src = `${prefix}assets/licenses/doom_skull_sm.webp?v=20261225sk1`;
      const cls = sz === 'xs' ? 'bv-doom-mob-skull' : 'bv-doom-cell-skull';
      return `<span class="bv-doom-skull-stage is-${sz} ${cls}" aria-hidden="true"><img class="bv-doom-skull-img" src="${esc(src)}" alt="" decoding="async"><span class="bv-doom-eye-smoke is-left"><i class="bv-doom-eye-ember"></i><i class="bv-doom-smoke-plume p1"></i><i class="bv-doom-smoke-plume p2"></i></span><span class="bv-doom-eye-smoke is-right"><i class="bv-doom-eye-ember"></i><i class="bv-doom-smoke-plume p1"></i><i class="bv-doom-smoke-plume p2"></i></span></span>`;
    }

    function buildSoulCollectorNameHtml(name, soulState, sizeKey) {
      if (!isSoulCollectorName(name, soulState)) return esc(name);
      const spots = [4, 16, 29, 42, 55, 68, 81, 93];
      const particles = spots.map((x, i) =>
        `<i class="bv-soul-particle" style="--sx:${x}%;--sd:${(-i * 0.37).toFixed(2)}s;--sdx:${(i % 2 ? 5 : -5)}px"></i>`).join('');
      const until = Number(soulState.cycleEnd || 10000).toLocaleString('en-US');
      return `<span class="bv-soul-collector-name" title="SOUL COLLECTOR - INFERNAL until race ${esc(until)}"><span class="bv-soul-collector-text">${esc(name)}</span><span class="bv-soul-particles" aria-hidden="true">${particles}</span>${buildTableDoomSkullHtml(sizeKey)}</span>`;
    }


    /* REPORT-SKULL (owner order 2026-12-30 20:10): the soul collector /
       immortal (Kireee today, derived from the harvest via
       isSoulCollectorName -- same source that paints the green row and
       the black skull beside his name, no hardcode, fail-closed) has no
       REPORT button: the same black skull (buildTableDoomSkullHtml,
       doom_skull_sm.webp + eye smoke) sits in the REPORT column instead.
       Clicking it plays a fast fullscreen jumpscare of the altar green
       skull (AFX-SKULL copied verbatim from cemetery/index.html,
       doom_skull_lg.webp + particles) and then the exact phrase
       "HELL BELONGS TO ME / - this player is immortal -". Closes on its
       own, on ESC, or on click; focus returns to the skull button.
       The large skull asset loads only on hover/focus/click. No sound:
       the altar FX has none to reuse. Every other player keeps the
       byte-identical REPORT button. */
    function buildReportOrImmortalHtml(name, raceId, raceNum, soulState, mini, reportIconSvg) {
      if (isSoulCollectorName(name, soulState)) {
        const label = esc(name) + ' is immortal. Hell belongs to me.';
        return `<button type="button" class="bv-report-btn bv-immortal-skull-btn${mini ? ' is-mini' : ''}" data-immortal-skull="${esc(name)}" title="HELL BELONGS TO ME" aria-label="${label}" aria-haspopup="dialog">${buildTableDoomSkullHtml(mini ? 'xs' : 'sm')}</button>`;
      }
      return mini
        ? `<button type="button" class="bv-report-btn is-mini" data-report-driver="${esc(name)}" data-report-race-id="${esc(raceId)}" data-report-race-num="${esc(raceNum)}" aria-label="Report ${esc(name)}">${reportIconSvg}</button>`
        : `<button type="button" class="bv-report-btn" data-report-driver="${esc(name)}" data-report-race-id="${esc(raceId)}" data-report-race-num="${esc(raceNum)}" title="Report ${esc(name)}" aria-label="Report ${esc(name)}">${reportIconSvg}</button>`;
    }

    function immortalSkullLgSrc() {
      const prefix = (window.WotanApp && typeof window.WotanApp.getRootPrefix === 'function' && window.WotanApp.getRootPrefix()) || '../';
      return prefix + 'assets/licenses/doom_skull_lg.webp';
    }
    let immortalSkullPreloaded = false;
    function preloadImmortalSkull() {
      if (immortalSkullPreloaded) return;
      immortalSkullPreloaded = true;
      const img = new Image();
      img.src = immortalSkullLgSrc();
    }

    let immortalJumpscare = null; // { overlay, btn, name, timers[], onKey }
    function closeImmortalJumpscare() {
      if (!immortalJumpscare) return;
      const cur = immortalJumpscare;
      immortalJumpscare = null;
      cur.timers.forEach(t => clearTimeout(t));
      document.removeEventListener('keydown', cur.onKey, true);
      if (typeof bvPlayGreenSkull.cancel === 'function') bvPlayGreenSkull.cancel();
      if (cur.overlay.parentNode) cur.overlay.parentNode.removeChild(cur.overlay);
      // Focus back to the skull button; a rerender may have replaced it.
      let target = (cur.btn && cur.btn.isConnected) ? cur.btn : null;
      if (!target && cur.name) {
        document.querySelectorAll('[data-immortal-skull]').forEach(el => {
          if (!target && el.getAttribute('data-immortal-skull') === cur.name) target = el;
        });
      }
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }
    function openImmortalJumpscare(btn) {
      if (immortalJumpscare) return;
      preloadImmortalSkull();
      const reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const overlay = document.createElement('div');
      overlay.className = 'bv-immortal-jumpscare' + (reduced ? ' is-reduced' : '');
      overlay.setAttribute('role', 'alertdialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'HELL BELONGS TO ME - this player is immortal -');
      overlay.tabIndex = -1;
      overlay.innerHTML =
        (reduced ? '<img class="bv-immortal-static-skull" alt="" src="' + esc(immortalSkullLgSrc()) + '">' : '') +
        '<div class="bv-immortal-phrase" aria-hidden="true">' +
          '<div class="bv-immortal-phrase-main">HELL BELONGS TO ME</div>' +
          '<div class="bv-immortal-phrase-sub">- this player is immortal -</div>' +
        '</div>';
      document.body.appendChild(overlay);
      const cur = { overlay, btn, name: btn ? (btn.getAttribute('data-immortal-skull') || '') : '', timers: [], onKey: null };
      immortalJumpscare = cur;
      cur.onKey = ev => {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeImmortalJumpscare(); }
      };
      document.addEventListener('keydown', cur.onKey, true);
      overlay.addEventListener('click', () => closeImmortalJumpscare());
      overlay.addEventListener('wheel', ev => ev.preventDefault(), { passive: false });
      overlay.addEventListener('touchmove', ev => ev.preventDefault(), { passive: false });
      overlay.focus({ preventScroll: true });
      const showPhrase = () => {
        if (immortalJumpscare !== cur) return;
        overlay.classList.add('is-phrase');
        cur.timers.push(setTimeout(closeImmortalJumpscare, 2400));
      };
      if (reduced) {
        // No violent jumpscare: static skull + phrase, no shake/flash.
        showPhrase();
      } else {
        bvPlayGreenSkull({ container: overlay, duration: 1600, skullSrc: immortalSkullLgSrc(), particles: 120 })
          .then(showPhrase);
        // Safety net: never trap the page if the FX promise stalls.
        cur.timers.push(setTimeout(() => { if (immortalJumpscare === cur && !overlay.classList.contains('is-phrase')) showPhrase(); }, 2600));
      }
    }

    /* AFX-SKULL copied verbatim from cemetery/index.html (altar sacrifice
       green skull + particles); only renamed, see work/patch.py. */
    var playing = null; // in-flight promise (re-entry guard)

    function easeOutCubic(t){return 1-Math.pow(1-t,3);}
    function easeInCubic(t){return t*t*t;}
    function clamp01(t){return t<0?0:t>1?1:t;}

    /**
     * bvPlayGreenSkull(opts) -> Promise<void>
     * Stage t~=4.2-6.5s of the sacrifice sequence. Resolves AFTER the skull
     * recedes and all DOM/canvas is removed, so the caller can fire the Xbox
     * toast right after:  await bvPlayGreenSkull(); showInfernalToast();
     * opts: { container= document.body, duration=2300 (ms),
     *         skullSrc (required), particles=120 (hard cap 120) }
     */
    function bvPlayGreenSkull(opts){
      if(playing) return playing;
      opts = opts || {};
      var container = opts.container || document.body;
      var duration  = Math.max(900, opts.duration || 2300);
      var maxParts  = Math.min(120, Math.max(0, opts.particles == null ? 120 : opts.particles));
      var reduced   = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if(reduced){ duration = Math.min(duration, 1400); maxParts = Math.min(maxParts, 40); }

      playing = new Promise(function(resolve){
        var stage = document.createElement("div");
        stage.className = "afx-skull-stage";
        stage.setAttribute("aria-hidden","true");
        stage.innerHTML =
          '<div class="afx-skull-shake">' +
            '<div class="afx-skull-halo"></div>' +
            '<div class="afx-skull-wrap">' +
              '<img class="afx-skull-img" alt="" src="' + opts.skullSrc + '">' +
              '<div class="afx-skull-eye afx-skull-eye-l"></div>' +
              '<div class="afx-skull-eye afx-skull-eye-r"></div>' +
            '</div>' +
          '</div>' +
          '<canvas class="afx-skull-canvas"></canvas>'; // particles fly IN FRONT of the skull
        container.appendChild(stage);

        var canvas = stage.querySelector(".afx-skull-canvas");
        var shake  = stage.querySelector(".afx-skull-shake");
        var halo   = stage.querySelector(".afx-skull-halo");
        var wrap   = stage.querySelector(".afx-skull-wrap");
        var eyes   = stage.querySelectorAll(".afx-skull-eye");
        var ctx    = canvas.getContext("2d");
        var W=0,H=0,dpr=1;
        function sizeCanvas(){
          dpr = Math.min(window.innerWidth <= 900 ? 1.25 : 1.5, window.devicePixelRatio || 1);
          W = stage.clientWidth; H = stage.clientHeight;
          canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr);
          ctx.setTransform(dpr,0,0,dpr,0,0);
        }
        sizeCanvas();
        window.addEventListener("resize", sizeCanvas);

        // ---- particles: one radial burst + rising embers, additive green ----
        var COLORS = ["#39ff6a","#5cff8f","#7dff9a","#b6ffd0","#18c84e"];
        var parts = [], spawned = 0;
        function spawnBurst(n, cx, cy, born){
          for(var i=0;i<n && spawned<maxParts;i++,spawned++){
            var a = Math.random()*Math.PI*2, sp = 90 + Math.random()*380, off = 12+Math.random()*80;
            parts.push({x:cx+Math.cos(a)*off,y:cy+Math.sin(a)*off,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp - 60,
              born:born,ttl:1.2+Math.random()*1.2,r:1.4+Math.random()*3.0,
              c:COLORS[(Math.random()*COLORS.length)|0],ember:false,ph:Math.random()*6.28});
          }
        }
        function spawnEmber(cx, cy, spread, born){
          if(spawned>=maxParts) return; spawned++;
          parts.push({x:cx+(Math.random()-.5)*spread,y:cy+(Math.random()-.5)*spread*.5,
            vx:(Math.random()-.5)*36,vy:-(50+Math.random()*110),
            born:born,ttl:1.3+Math.random()*1.3,r:1.1+Math.random()*2.4,
            c:COLORS[(Math.random()*COLORS.length)|0],ember:true,ph:Math.random()*6.28});
        }

        var start = performance.now(), last = start, raf = 0, burstDone=false, shakeDone=false, emberAcc=0;
        // phase boundaries as fractions of duration (2300ms default):
        // rise 0-.20 | settle+shake .20-.39 | eyes ignite .22-.40 | hold -.74 | recede .74-1
        function frame(now){
          var t = (now-start)/duration, dt = Math.min(.033,(now-last)/1000); last = now;
          if(t>=1){ cleanup(); resolve(); return; }
          var cx=W/2, cy=H/2;

          // skull transform
          var scale, ty, op;
          if(t<.20){ var k=easeOutCubic(t/.20); scale=.5+.58*k; ty=(1-k)*13; op=k; }              // rise from altar, overshoot
          else if(t<.30){ var k2=easeOutCubic((t-.20)/.10); scale=1.08-.08*k2; ty=0; op=1; }        // settle to 1.0
          else if(t<.74){ scale=1+Math.sin(now/280)*.012; ty=Math.sin(now/620)*.6; op=1; }           // breathing hold
          else { var k3=easeInCubic((t-.74)/.26); scale=1-.18*k3; ty=-4.5*k3; op=1-k3; }            // recede up, fade
          wrap.style.opacity = op.toFixed(3);
          wrap.style.transform = "translateY("+ty.toFixed(2)+"vh) scale("+scale.toFixed(3)+")";
          wrap.style.filter = "brightness("+(t<.2 ? .55+.75*easeOutCubic(t/.2) : 1.3-.3*clamp01((t-.2)/.25)).toFixed(3)+")";

          // halo glow pulse
          var pulse = .72 + Math.sin(now/240)*.28;
          halo.style.opacity = (op*pulse).toFixed(3);
          halo.style.transform = "scale("+(scale*(0.92+pulse*.14)).toFixed(3)+")";

          // eyes ignite with flicker, stay lit until recede
          var eyeK = clamp01((t-.22)/.18);
          var flick = eyeK<1 ? (Math.random()<.35 ? .25 : 1) : .88+Math.sin(now/170)*.12;
          for(var e=0;e<eyes.length;e++){
            eyes[e].style.opacity = (eyeK*flick*op).toFixed(3);
            eyes[e].style.transform = "scale("+(0.6+0.55*easeOutCubic(eyeK)).toFixed(3)+")";
          }

          if(!burstDone && t>=.06){ burstDone=true; spawnBurst(Math.round(maxParts*.62), cx, cy, now-start); }
          if(!shakeDone && t>=.20){ shakeDone=true; if(!reduced) shake.classList.add("afx-shaking"); }
          if(t>.10 && t<.80){ emberAcc += dt*46; while(emberAcc>=1){ emberAcc--; spawnEmber(cx, cy+H*.16, Math.min(W,H)*.42, now-start); } }

          // draw particles
          ctx.clearRect(0,0,W,H);
          ctx.globalCompositeOperation = "lighter";
          for(var i=parts.length-1;i>=0;i--){
            var p=parts[i]; p.life=((now-start)-p.born)/1000;
            if(p.life>=p.ttl){ parts.splice(i,1); continue; }
            if(!p.ember){ p.vx*=(1-1.9*dt); p.vy=p.vy*(1-1.9*dt)-46*dt; } // burst brakes, drifts up
            p.x += p.vx*dt + Math.sin(now/300+p.ph)*14*dt;
            p.y += p.vy*dt;
            var fade = 1-p.life/p.ttl, tw = .65+.35*Math.sin(now/90+p.ph*3);
            ctx.fillStyle = p.c;
            ctx.globalAlpha = Math.max(0, fade*tw*op*.28);
            ctx.beginPath(); ctx.arc(p.x,p.y,p.r*2.7*(0.6+fade*.7),0,6.2832); ctx.fill();
            ctx.globalAlpha = Math.max(0, Math.min(1,fade*1.5)*tw*op);
            ctx.beginPath(); ctx.arc(p.x,p.y,p.r*(0.6+fade*.7),0,6.2832); ctx.fill();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
          raf = requestAnimationFrame(frame);
        }
        function cleanup(){
          cancelAnimationFrame(raf);
          window.removeEventListener("resize", sizeCanvas);
          ctx.clearRect(0,0,W,H);
          if(stage.parentNode) stage.parentNode.removeChild(stage);
          playing = null;
        }
        bvPlayGreenSkull.cancel = function(){ if(playing){ cleanup(); resolve(); } };
        raf = requestAnimationFrame(frame);
      });
      return playing;
    }
    bvPlayGreenSkull.cancel = function(){};

    function buildDoomTrophyHtml(ratio) {
      const t = Math.max(0, Math.min(1, Number(ratio) || 0));
      const r = Math.round(24 + t * (57 - 24));
      const g = Math.round(28 + t * (255 - 28));
      const b = Math.round(32 + t * (20 - 32));
      const fill = `rgb(${r}, ${g}, ${b})`;
      const stroke = t > 0.12 ? `rgba(57, 255, 20, ${(0.35 + t * 0.65).toFixed(2)})` : '#3f4756';
      const glow = t > 0.08 ? `drop-shadow(0 0 ${(2 + t * 6).toFixed(1)}px rgba(57, 255, 20, ${(0.18 + t * 0.68).toFixed(2)}))` : 'none';
      return `<span class="bv-doom-trophy" style="color:${fill};filter:${glow}" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19"><path d="M7 4h10v2.5h2.5v2.2c0 2-1.4 3.6-3.4 3.9A4.8 4.8 0 0 1 13 15.8V18h3v2H8v-2h3v-2.2a4.8 4.8 0 0 1-3.1-3.2C5.9 12.3 4.5 10.7 4.5 8.7V6.5H7V4Zm0 4H6v.7c0 1.1.7 2 1.7 2.3A7 7 0 0 1 7 8Zm10 0a7 7 0 0 1-.7 3c1-.3 1.7-1.2 1.7-2.3V8h-1Z" fill="currentColor" stroke="${stroke}" stroke-width="0.9"/></svg></span>`;
    }

    // BOUNTY $ uses the DOOM gradient scheme: near-black at the bottom,
    // neon green with glow at the top, scaled by value vs the biggest bounty.
    function bountyGradientStyle(ratio) {
      const t = Math.max(0, Math.min(1, Number(ratio) || 0));
      const r = Math.round(24 + t * (57 - 24));
      const g = Math.round(28 + t * (255 - 28));
      const b = Math.round(32 + t * (20 - 32));
      const glow = t > 0.08 ? `0 0 ${(2 + t * 8).toFixed(1)}px rgba(57, 255, 20, ${(0.18 + t * 0.68).toFixed(2)})` : 'none';
      return `color:rgb(${r}, ${g}, ${b});text-shadow:${glow}`;
    }
    function bountyHtml(text, ratio) {
      // Sign goes AFTER the value: 854K$, million 1.2M$$ (gradient on $).
      let t = String(text || '');
      if (t.startsWith('$')) t = formatMoney(t);
      const m = t.match(/^(.*?)(\$+)$/);
      if (!m) return esc(t);
      return esc(m[1]) + '<span class="bv-bounty-sign" style="' + bountyGradientStyle(ratio) + '">' + esc(m[2]) + '</span>';
    }
    function bountyValueOf(p) {
      if (!p) return 0;
      if (state.sortBy === 'skulls') return Number(getSkullCounts(p.winner).totalBountyValue || 0);
      return Number(p.totalPrizeValue || String(p.totalPrize || '').replace(/[^0-9.-]/g, '') || 0);
    }

    function buildRankTrophyHtml(rank, compact, doomTheme) {
      const r = Number(rank || 0);
      const cls = doomTheme ? 'is-doom-diamond' : (r === 1 ? 'is-gold-diamond' : (r === 2 ? 'is-silver' : (r === 3 ? 'is-bronze' : 'is-silhouette')));
      const szCls = compact ? ' is-compact' : '';
      const label = doomTheme ? '#' + r + ' DOOM Trophy' : (r === 1 ? '#1 Gold Diamond Trophy' : (r === 2 ? '#2 Silver Trophy' : (r === 3 ? '#3 Bronze Trophy' : 'Driver Trophy Silhouette')));
      if (r >= 4) {
        return `<span class="bv-win-trophy ${cls}${szCls}" title="${esc(label)}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4h10v2.5h2.5v2.2c0 2-1.4 3.6-3.4 3.9A4.8 4.8 0 0 1 13 15.8V18h3v2H8v-2h3v-2.2a4.8 4.8 0 0 1-3.1-3.2C5.9 12.3 4.5 10.7 4.5 8.7V6.5H7V4Zm0 4H6v.7c0 1.1.7 2 1.7 2.3A7 7 0 0 1 7 8Zm10 0a7 7 0 0 1-.7 3c1-.3 1.7-1.2 1.7-2.3V8h-1Z" fill="currentColor" stroke="#535c73" stroke-width="0.9"/></svg></span>`;
      }
      const gradId = (doomTheme ? 'bvTrDoom' : (r === 1 ? 'bvTrGold' : (r === 2 ? 'bvTrSilv' : 'bvTrBrnz'))) + (compact ? 'M' : 'D');
      const stops = doomTheme
        ? '<stop offset="0%" stop-color="#eaffdf"/><stop offset="48%" stop-color="#39ff14"/><stop offset="100%" stop-color="#14532d"/>'
        : r === 1
        ? '<stop offset="0%" stop-color="#fff4b0"/><stop offset="48%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>'
        : (r === 2
          ? '<stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#64748b"/>'
          : '<stop offset="0%" stop-color="#fed7aa"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#7c2d12"/>');
      const diamondSvg = (r === 1 || doomTheme)
        ? '<polygon points="12,5.6 15.1,8.3 12,11.6 8.9,8.3" fill="#38bdf8" stroke="#e0f9ff" stroke-width="0.7"/><polygon points="12,5.6 13.7,8.3 12,11.6" fill="#7dd3fc" opacity="0.85"/><line x1="9.2" y1="8.3" x2="14.8" y2="8.3" stroke="#e0f9ff" stroke-width="0.6"/>'
        : '';
      return `<span class="bv-win-trophy ${cls}${szCls}" title="${esc(label)}" aria-hidden="true"><svg viewBox="0 0 24 24"><defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs><path d="M6.8 3.5h10.4v2.6h2.7v2.4c0 2.1-1.5 3.8-3.6 4.1a5 5 0 0 1-3.3 3.4v2.3h3.2v2.2H7.8v-2.2H11V16a5 5 0 0 1-3.3-3.4C5.6 12.3 4.1 10.6 4.1 8.5V6.1h2.7V3.5Zm0 3.8H5.5v1.2c0 1.2.8 2.2 1.9 2.5a7.8 7.8 0 0 1-.6-3.7Zm10.4 0a7.8 7.8 0 0 1-.6 3.7c1.1-.3 1.9-1.3 1.9-2.5V7.3h-1.3Z" fill="url(#${gradId})"/>${diamondSvg}</svg></span>`;
    }

    function getTop3DoomProbSet(dataObj) {
      const d = dataObj || state.data || {};
      const list = Array.isArray(d.ranking) ? d.ranking : [];
      const meta = getDoomCycleMeta(d);
      const eng = typeof window !== 'undefined' ? window.WotanDoomEngine : null;
      if (eng && typeof eng.setSharedSnapshot === 'function') {
        eng.setSharedSnapshot(d, null, null);
      }
      const scored = list
        .filter(p => p && p.winner && !isBannedDriverName(p.winner))
        .slice()
        .sort((a, b) => (getDoomSeasonWins(b) - getDoomSeasonWins(a)) || (Number(b.wins || 0) - Number(a.wins || 0)))
        .slice(0, 15)
        .map(p => {
          const w = getDoomSeasonWins(p);
          let prob = 0;
          if (eng && typeof eng.computePlayerDoomProbability === 'function') {
            const res = eng.computePlayerDoomProbability(p.winner, {
              seasonWins: w,
              totalRaces: Number(d.totalRaces || 0),
              cycleSize: meta.cycleSize,
              cycleNum: meta.cycleNum,
              triggerWins: meta.triggerWins,
              lastRaceNumber: Number(p.lastRaceNumber || 0),
              overallData: d,
            });
            prob = Number(res && res.probPct || 0);
          }
          return { key: String(p.winner).trim().toLowerCase(), prob, w };
        })
        .sort((a, b) => (b.prob - a.prob) || (b.w - a.w));
      return new Set(scored.slice(0, 3).map(x => x.key));
    }

    function getDoomCycleMeta(dataObj) {
      const d = dataObj || state.data || {};
      const totalRaces = Math.max(0, Number(d.totalRaces || 0));
      const cycleSize = Math.max(100, Number(d.doomCycleSize || 10000));
      const cycleNum = Math.max(1, Number(d.doomCycleNumber || (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
      const triggerWins = Math.max(1, Number(d.doomTriggerWins || 777));
      return { cycleNum, cycleSize, triggerWins };
    }

    let doomFrozenCtxCache = { sig: '', event: null, races: [] };
    function doomFrozenContext() {
      const d = state.data || {};
      const event = doomFrozenEvent(d, soulHarvestRecords.concat(
        soulSeedHarvest ? [soulSeedHarvest] : []));
      if (!event) { doomFrozenCtxCache = { sig: '', event: null, races: [] }; return null; }
      const sig = [event.cycle, event.collectRace, Number(d.totalRaces || 0),
        (state.archiveRaces || []).length, (d.races || []).length,
        (d.recentRaces || []).length].join('|');
      if (doomFrozenCtxCache.sig === sig) return doomFrozenCtxCache;
      const races = [];
      const pushExpanded = race => {
        if (!race || race.final === false) return;
        races.push({ num: Number(race.raceNumber || race.number) || 0,
                     winner: String(race.winner || '').trim() });
      };
      (state.archiveRaces || []).forEach(pushExpanded);
      [].concat(d.races || [], d.recentRaces || [], d.lastRace ? [d.lastRace] : [])
        .forEach(pushExpanded);
      // bvsmooth2: post-collect wins per winner computed once here;
      // doomFrozenWins rescanned all races for every player rendered.
      const postWinsByName = new Map();
      const seenNums = new Set();
      let minRaceNum = Infinity;
      races.forEach(r => {
        if (!(r.num > 0) || seenNums.has(r.num)) return;
        seenNums.add(r.num);
        if (r.num < minRaceNum) minRaceNum = r.num;
        if (event.collectRace > 0 && r.num > event.collectRace) {
          const k = String(r.winner || '').trim().toLowerCase();
          if (k) postWinsByName.set(k, (postWinsByName.get(k) || 0) + 1);
        }
      });
      doomFrozenCtxCache = { sig, event, races, postWinsByName, minRaceNum };
      return doomFrozenCtxCache;
    }

    function getDoomSeasonWins(p) {
      if (!p) return 0;
      let live = null;
      if (p.doomSeasonWins != null && Number.isFinite(Number(p.doomSeasonWins))) {
        live = Math.max(0, Number(p.doomSeasonWins));
      } else {
        const meta = getDoomCycleMeta();
        live = meta.cycleNum === 1 ? Math.max(0, Number(p.wins || 0)) : 0;
      }
      const ctx = doomFrozenContext();
      if (!ctx) return live;
      const applied = applyDoomFrozen(p.winner || p.nickname || '', live,
        ctx.event, ctx.races, Number(p.lastRaceNumber || 0), ctx);
      return applied ? applied.value : live;
    }

    function renderDoomTableSparks(doomPct, ratio) {
      const count = ratio <= 0 ? 0 : Math.min(7, Math.round(1 + Math.pow(ratio, 0.9) * 6));
      if (!count) return '';
      const tipX = Math.max(6, Math.min(98, doomPct));
      let html = '';
      for (let i = 0; i < count; i++) {
        const x = Math.max(2, tipX - (((i * 37) % 100) / 100) * Math.min(28, tipX));
        const dur = (Math.max(0.85, 2.2 - ratio * 0.95 - (i % 3) * 0.25)).toFixed(2);
        const del = (-((i * 0.43) % 1.9)).toFixed(2);
        const dy = Math.round(7 + ratio * 9 + (i % 3) * 2);
        html += `<i class="bv-doom-cs" style="--cx:${x.toFixed(1)}%;--cd:${dur}s;--cdl:${del}s;--cy:-${dy}px;"></i>`;
      }
      return html;
    }

    function renderRankingViews() {
      loadAnticheatFlags();
      const d = state.data || { totalRaces: 0, ranking: [] };
      const allRanking = d.ranking || [];
      const doomSortMode = state.sortBy === 'doom';
      const recentMode = state.sortBy === 'recent';
      const skullsMode = state.sortBy === 'skulls';
      const streaksMode = state.sortBy === 'streaks';
      const carsMode = state.sortBy === 'cars';
      const doombotMode = state.sortBy === 'doombot';
      const countryMode = state.sortBy === 'country';
      if (countryMapOpen) { renderCountryMapView(); return; }
      syncCountryMapVisibility();
      if (doombotControlsEl) doombotControlsEl.hidden = !doombotMode;
      if (rankingBody) rankingBody.classList.toggle('is-doombot-mode', doombotMode);
      if (rankingTableEl) rankingTableEl.classList.toggle('bv-doombot-rank-table', doombotMode);
      if (rankingTableEl && (doombotMode || countryMode)) rankingTableEl.classList.remove('bv-no-doom-col');
      if (doombotMode) {
        if (searchInput) searchInput.placeholder = 'Search driver...';
        if (rankingTitleEl) rankingTitleEl.innerHTML = 'DOOMBOT <span class="hud-header-accent">//</span> FORENSIC TABLE · BY SCORE + EXCOMMUNICADO';
        if (rankingHeadRow) {
          rankingHeadRow.innerHTML = `
            <th class="bv-th-pos">#</th><th class="bv-th-flag">FLAG</th><th class="bv-th-driver">DRIVER</th>
            <th class="bv-th-car">CAR</th><th class="bv-th-status">STATUS</th>
            <th class="bv-th-cheatbar">CHEAT BAR</th>
            <th class="bv-th-score" title="DOOMBOT score, 0 to 100">SCORE</th>
            <th class="bv-th-prob" title="The 0-100 index expressed as a percentage">PROBABILITY</th>
            <th class="bv-th-band">BAND</th>`;
        }
        if (mobileCardsEl) mobileCardsEl.innerHTML = '';
        activateDoombotTable();
        renderDoombotTable();
        if (typeof window.__bvSyncFloatingThead === 'function') {
          requestAnimationFrame(window.__bvSyncFloatingThead);
        }
        return;
      }
      if (countryMode) {
        if (rankingBody) rankingBody.classList.remove('is-doombot-mode');
        if (rankingTableEl) rankingTableEl.classList.remove('bv-doombot-rank-table');
        renderCountryRankingView();
        return;
      }
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const doomCycleMeta = getDoomCycleMeta(d);
      const soulState = soulEventState(d);
      const hideDoomColumn = soulState.closed;
      if (rankingTableEl) {
        rankingTableEl.classList.toggle('bv-no-doom-col',
          hideDoomColumn && !carsMode && !recentMode && !streaksMode && !skullsMode);
      }
      const totalWinsMax = Math.max(1, Number((allRanking[0] && allRanking[0].wins) || 1));
      const rows = carsMode ? sortedCarRankingRows() : (recentMode ? sortedRecentRaceRows() : sortedRanking(allRanking));
      if (searchInput) {
        searchInput.placeholder = carsMode ? 'Search car or record holder...' : 'Search driver...';
      }
      if (rankingTitleEl) {
        rankingTitleEl.innerHTML = carsMode
          ? 'CAR RANKING <span class="hud-header-accent">//</span> BAYVIEW MODELS'
          : recentMode
          ? 'RACE RESULTS <span class="hud-header-accent">//</span> MOST RECENT WINNERS'
          : streaksMode
          ? 'STREAK RANKING <span class="hud-header-accent">//</span> CONSECUTIVE BAYVIEW WINS'
          : doomSortMode
          ? `DOOM SEASON RANKING <span class="hud-header-accent">//</span> 10K CYCLE #${doomCycleMeta.cycleNum}`
          : 'OVERALL';
      }
      if (rankingHeadRow && carsMode) {
        const arrowFor = (key) => state.carSortBy === key ? (state.carSortDir === 'asc' ? ' ▲' : ' ▼') : '';
        const clsFor = (key) => `bv-car-sort-th${state.carSortBy === key ? ' is-active' : ''}`;
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">#</th>
          <th class="${clsFor('car')}" data-car-sort="car">CAR${arrowFor('car')}</th>
          <th class="${clsFor('wins')}" data-car-sort="wins">WINS${arrowFor('wins')}</th>
          <th class="${clsFor('winSharePct')}" data-car-sort="winSharePct">WIN %${arrowFor('winSharePct')}</th>
          <th class="${clsFor('driverCount')}" data-car-sort="driverCount">DRIVERS${arrowFor('driverCount')}</th>
          <th class="${clsFor('winsPerDriver')}" data-car-sort="winsPerDriver">WINS / DRIVER${arrowFor('winsPerDriver')}</th>
          <th class="${clsFor('bestTime')}" data-car-sort="bestTime">BEST TIME${arrowFor('bestTime')}</th>
          <th class="bv-th-car-holder bv-th-nick">RECORD HOLDER</th>`;
      } else if (rankingHeadRow && recentMode) {
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">RACE #</th><th class="bv-th-flag">FLAG</th><th class="bv-th-nick">WINNER</th>
          <th class="bv-th-car">CAR</th><th class="bv-th-recent-time">BEST TIME</th>
          <th class="bv-th-recent-time">DIFF</th><th class="bv-th-recent-time">WIN TIME</th><th class="bv-th-lastwin">FINISHED (<span data-time-zone-heading>${esc(getSelectedTimeZone().tag)}</span>)</th>
          <th class="bv-th-bounty">BOUNTY</th><th class="bv-report-th">REPORT</th>`;
      } else if (rankingHeadRow) {
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">POS</th><th class="bv-th-flag">FLAG</th><th class="bv-th-driver">DRIVER</th>
          <th class="bv-th-car">CAR</th>
${streaksMode
            ? '<th class="bv-th-streak">CURRENT STREAK</th><th class="bv-th-streak">BEST STREAK</th><th class="bv-th-lastwin">' + renderLastWinHeaderHtml() + '</th>'
            : skullsMode
            ? '<th class="bv-th-skull is-gold">GOLD <span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span></th><th class="bv-th-skull is-silver">SILVER <span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span></th><th class="bv-th-skull is-bronze">BRONZE <span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span></th><th class="bv-th-besttime">BEST TIME</th><th class="bv-th-bounty">BOUNTY</th>'
            : '<th class="bv-th-wins" title="General Lifetime Wins">WINS</th>' + (hideDoomColumn ? '' : '<th class="bv-th-doom" title="DOOM Season Wins in 10,000-race cycle (target: 777)">DOOM</th>') + '<th class="bv-th-winpct">WIN %</th><th class="bv-th-besttime">BEST TIME</th><th class="bv-th-lastwin">' + renderLastWinHeaderHtml() + '</th><th class="bv-th-bounty">BOUNTY</th>'}
          <th class="bv-report-th">REPORT</th>`;
      }
      const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;
      const startIdx = (state.page - 1) * PAGE_SIZE;
      const pageRows = rows.slice(startIdx, startIdx + PAGE_SIZE);

      const reportIconSvg = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

      const maxCarWins = carsMode ? Math.max(1, ...rows.map(c => Number(c.wins || 0))) : 1;
      const maxBountyValue = Math.max(1, ...rows.map(p => bountyValueOf(p)));
      const top3DoomProbSet = (!hideDoomColumn && !skullsMode && !streaksMode && !carsMode && !recentMode) ? getTop3DoomProbSet(d) : new Set();
      if (rankingTbody) {
        rankingTbody.innerHTML = (pageRows.length
          ? pageRows.map(p => {
              if (carsMode) {
                const c = p;
                const r = Number(c.rank || 0);
                const rCls = r <= 3 ? ('bv-row-' + r) : '';
                const badgeCls = rankClass(r);
                const widthPct = Math.max(6, Math.round((Number(c.wins || 0) / maxCarWins) * 100));
                const holder = String(c.recordHolder || '').trim();
                const holderProf = holder ? getDriverProfile(holder) : null;
                const holderNat = String(c.recordHolderCountry || (holderProf && holderProf.nationality) || '');
                const holderCode = String(c.recordHolderCountryCode || (holderProf && holderProf.countryCode) || '');
                const holderFlag = (holderNat || holderCode) ? renderFlagBadgeHtml(holderNat, holderCode) : '';
                const holderHtml = holder
                  ? `<div class="bv-car-holder-cell">${flagSqHtml(holderNat, holderCode)}<button type="button" class="bv-driver-name-only" data-player-profile="${esc(holder)}" title="Open ${esc(holder)} profile">${esc(holder)}</button></div>`
                  : '--';
                return `<tr class="${rCls}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${badgeCls}">${esc(r)}</span></td>
                  <td class="bv-table-prof-td bv-td-car"><span class="bv-table-car-val bv-cars-tab-name" title="${esc(c.car)}">${esc(minifyCarName(c.car) || c.car)}</span></td>
                  <td class="bv-td-carwins">
                    <div class="bv-win-bar-wrap">
                      <span class="bv-mono bv-num bv-num-wins">${esc(c.wins)}</span>
                      <span class="bv-win-bar-track"><span class="bv-win-bar-fill" style="width:${widthPct}%"></span></span>
                    </div>
                  </td>
                  <td class="bv-mono bv-td-winpct"><span class="bv-num bv-num-winpct"><span class="bv-winpct-num">${esc(Number(c.winSharePct || 0).toFixed(1))}</span><span class="bv-winpct-sign">%</span></span></td>
                  <td class="bv-mono bv-td-drivers"><span class="bv-num bv-num-drivers">${esc(Number(c.driverCount || 0))}</span></td>
                  <td class="bv-mono bv-td-winsper"><span class="bv-num bv-num-winsper">${esc(Number(c.winsPerDriver || 0).toFixed(2))}</span></td>
                  <td class="bv-mono bv-time-cell bv-td-besttime"><span class="bv-num bv-num-time">${warnedBestHtml(holder, formatRaceTimeHtml(c.bestTime))}</span></td>
                  <td class="bv-driver-cell">${holderHtml}</td>
                </tr>`;
              }
              if (recentMode) {
                const race = p;
                const winner = String(race.winner || '');
                const raceNum = Number(race.raceNumber || 0);
                const raceId = String(race.id || (raceNum ? 'num-' + raceNum : ''));
                const prof = getDriverProfile(winner);
                const flagBadge = prof && (prof.nationality || prof.countryCode) ? renderFlagBadgeHtml(prof.nationality, prof.countryCode) : '';
                const flagCellHtml = flagBadge
                  ? flagSqHtml(prof.nationality, prof.countryCode)
                  : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(winner)}" title="Claim nationality &amp; car">?</button>`;
                const natTdHtml = prof && prof.nationality
                  ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>`
                  : buildTableUnknownClaimHtml(winner);
                const carTdHtml = collectedCollectorFor(winner)
                  ? collectedChipHtml(winner)
                  : (prof && prof.car
                  ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>`
                  : buildTableUnknownClaimHtml(winner));
                const playerBest = allRanking.find(entry => String(entry.winner || '').trim().toLowerCase() === winner.trim().toLowerCase());
                const bestTime = playerBest && playerBest.bestTime ? playerBest.bestTime : '--';
                const winMs = parseRaceMs(race.winnerTime);
                const bestMs = parseRaceMs(bestTime);
                const diffMs = Number.isFinite(winMs) && Number.isFinite(bestMs) ? winMs - bestMs : null;
                const diffText = diffMs === null ? '--' : `${diffMs > 0 ? '+' : ''}${(diffMs / 1000).toFixed(2)}s`;
                const diffClass = diffMs === null ? '' : (diffMs > 0 ? 'is-worse' : 'is-better');
                const reportRaceNum = raceNum || totalRacesCount || 1;
                const natSub = (prof && prof.nationality) ? esc(prof.nationality) : 'Unknown';
                return `<tr class="bv-recent-race-row">
                  <td class="bv-td-pos"><span class="bv-rank-badge">#${esc(raceNum || '--')}</span></td>
                  <td class="bv-td-flag">${flagCellHtml}</td>
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(winner)}" title="Open ${esc(winner)} profile">${esc(winner)}</button>${anticheatFlagHtml(winner)}${verifiedSealHtml(prof, winner)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car">${carTdHtml}</td>
                  <td class="bv-mono bv-td-recent-time bv-time-cell"><span class="bv-num bv-num-time">${warnedBestHtml(winner, formatRaceTimeHtml(bestTime))}</span></td>
                  <td class="bv-mono bv-recent-diff bv-td-recent-time bv-time-cell ${diffClass}"><span class="bv-num bv-num-diff">${warnedBestHtml(winner, esc(diffText))}</span></td>
                  <td class="bv-mono bv-td-recent-time bv-time-cell"><span class="bv-num bv-num-time">${esc(formatRaceTime(race.winnerTime))}</span></td>
                  <td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false, tabularClock: true })}</td>
                  <td class="bv-prize"><span class="bv-num bv-num-bounty">${esc(formatMoney(race.winnerPrize || 0))}</span></td>
                  <td class="bv-report-td">${buildReportOrImmortalHtml(winner, raceId, reportRaceNum, soulState, false, reportIconSvg)}</td>
                </tr>`;
              }
              if (streaksMode) {
                const streak = getStreakCounts(p.winner);
                const rank = Number(p.rank || 0);
                const prof = getDriverProfile(p.winner);
                const flagBadge = prof && (prof.nationality || prof.countryCode) ? renderFlagBadgeHtml(prof.nationality, prof.countryCode) : '';
                const flagCellHtml = flagBadge ? flagSqHtml(prof.nationality, prof.countryCode) : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
                const natTdHtml = prof && prof.nationality ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>` : buildTableUnknownClaimHtml(p.winner);
                const carTdHtml = collectedCollectorFor(p.winner) ? collectedChipHtml(p.winner) : (prof && prof.car ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>` : buildTableUnknownClaimHtml(p.winner));
                const raceId = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
                const raceNum = streak.lastWinRaceNumber || p.lastRaceNumber || totalRacesCount || 1;
                const currentLabel = `${streak.currentStreak} ${streak.currentStreak === 1 ? 'WIN' : 'WINS'}`;
                const bestLabel = `${streak.bestStreak} ${streak.bestStreak === 1 ? 'WIN' : 'WINS'}`;
                const natSub = (prof && prof.nationality) ? esc(prof.nationality) : 'Unknown';
                return `<tr class="${rank <= 3 ? 'bv-row-' + rank : ''}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${rankClass(rank)}">${esc(rank)}</span></td>
                  <td class="bv-td-flag">${flagCellHtml}</td>
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>${anticheatFlagHtml(p.winner)}${verifiedSealHtml(prof, p.winner)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car">${carTdHtml}</td>
                  <td class="bv-mono bv-streak-current ${streak.currentStreak ? 'is-active' : ''}"><span class="bv-num bv-num-streak">${esc(currentLabel)}</span></td>
                  <td class="bv-mono bv-streak-best"><span class="bv-num bv-num-streak">${esc(bestLabel)}</span><small>#${esc(streak.recordStartRaceNumber || '—')}–#${esc(streak.recordEndRaceNumber || '—')}</small></td>
                  <td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(streak.lastWinAt, { seconds: false, tabularClock: true, hideTzFlag: true })}</td>
                  <td class="bv-report-td">${buildReportOrImmortalHtml(p.winner, raceId, raceNum, soulState, false, reportIconSvg)}</td>
                </tr>`;
              }
              const r = Number(p.rank || 0);
              const rCls = r <= 3 ? ('bv-row-' + r) : '';
              const badgeCls = rankClass(r);
              const doomWins = getDoomSeasonWins(p);
              const doomRatio = Math.max(0, Math.min(1, doomWins / doomCycleMeta.triggerWins));
              const doomPct = Math.min(100, doomRatio * 100);
              const doomFillW = doomWins > 0 ? Math.max(5, doomPct) : 0;
              const doomTier = doomRatio >= 0.85 ? 5 : doomRatio >= 0.65 ? 4 : doomRatio >= 0.45 ? 3 : doomRatio >= 0.22 ? 2 : doomWins > 0 ? 1 : 0;
              const doomSparksHtml = r <= 10 ? renderDoomTableSparks(doomFillW, doomRatio) : '';
              const showDoomSkull = top3DoomProbSet.has(String(p.winner || '').trim().toLowerCase());
              const sharePct = totalRacesCount > 0 ? ((realMainWins(p) / totalRacesCount) * 100).toFixed(1) + '%' : '--'; // WIN % = real wins, never the harvest overlay
              const sharePctHtml = sharePct.endsWith('%')
                ? `<span class="bv-winpct-num">${esc(sharePct.slice(0, -1))}</span><span class="bv-winpct-sign">%</span>`
                : esc(sharePct);
              const skullCounts = getSkullCounts(p.winner);
              const prof = getDriverProfile(p.winner);
              const flagBadge = prof && (prof.nationality || prof.countryCode)
                ? renderFlagBadgeHtml(prof.nationality, prof.countryCode)
                : '';
              const flagCellHtml = flagBadge
                ? flagSqHtml(prof.nationality, prof.countryCode)
                : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
              const natTdHtml = (prof && prof.nationality)
                ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>`
                : buildTableUnknownClaimHtml(p.winner);
              const carTdHtml = collectedCollectorFor(p.winner)
                ? collectedChipHtml(p.winner)
                : ((prof && prof.car)
                ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>`
                : buildTableUnknownClaimHtml(p.winner));
              const rIdStr = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
              const rNum = p.lastRaceNumber || totalRacesCount || 1;
              const natSub = (prof && prof.nationality) ? esc(prof.nationality) : 'Unknown';
              return `
                <tr class="${rCls}${!skullsMode && isSoulCollectorName(p.winner, soulState) ? ' is-soul-collector-row' : ''}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${badgeCls}">${esc(r)}</span></td>
                  <td class="bv-td-flag">${flagCellHtml}</td>
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only${!skullsMode && isSoulCollectorName(p.winner, soulState) ? ' is-soul-collector' : ''}" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${skullsMode ? esc(p.winner) : buildSoulCollectorNameHtml(p.winner, soulState, 'sm')}</button>${anticheatFlagHtml(p.winner)}${verifiedSealHtml(prof, p.winner)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car"><div style="display:flex;flex-direction:column;align-items:center;gap:3px">${carTdHtml}</div></td>
                  ${!skullsMode && !streaksMode ? `<td class="bv-td-wins">
                    <div class="bv-win-trophy-wrap">
                      <span class="bv-mono bv-num bv-num-wins">${esc(displayMainWins(p))}</span>
                      ${buildRankTrophyHtml(r, false, !skullsMode && isSoulCollectorName(p.winner, soulState))}
                    </div>
                  </td>${hideDoomColumn ? '' : `
                  <td class="bv-td-doom">
                    <div class="bv-doom-cell tier-${doomTier}${showDoomSkull ? ' has-doom-skull' : ''}" style="--doom-prox:${doomRatio.toFixed(3)}" title="${esc(doomWins)} / ${doomCycleMeta.triggerWins} DOOM Season wins (Cycle #${doomCycleMeta.cycleNum}: 10,000 races)">
                      <div class="bv-doom-top-row">
                        <span class="bv-mono bv-doom-val bv-num bv-num-doom">${esc(doomWins)}</span>
                        <span class="bv-doom-icon-slot">${showDoomSkull ? buildTableDoomSkullHtml('sm') : buildDoomTrophyHtml(doomRatio)}</span>
                      </div>
                      <span class="bv-doom-cell-track">
                        <span class="bv-doom-cell-sparks" aria-hidden="true">${doomSparksHtml}</span>
                        <span class="bv-doom-cell-fill" style="width:${doomFillW.toFixed(1)}%"></span>
                      </span>
                    </div>
                  </td>`}` : ''}
                  ${skullsMode ? `<td class="bv-skull-cell is-gold"><span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.goldSkulls))}</span></td><td class="bv-skull-cell is-silver"><span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.silverSkulls))}</span></td><td class="bv-skull-cell is-bronze"><span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.bronzeSkulls))}</span></td>` : ''}
                  ${!skullsMode && !streaksMode ? `<td class="bv-mono bv-td-winpct"><span class="bv-num bv-num-winpct">${sharePctHtml}</span></td>` : ''}
${!streaksMode ? `                  <td class="bv-mono bv-time-cell bv-td-besttime"><span class="bv-num bv-num-time">${warnedBestHtml(p.winner, formatRaceTimeHtml(p.bestTime))}</span></td>` : ''}
                  ${!skullsMode && !streaksMode ? `<td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(p.lastAt, { seconds: false, tabularClock: true, hideTzFlag: true })}</td>` : ''}
                  <td class="bv-prize bv-bounty-val"><span class="bv-num bv-num-bounty">${bountyHtml(skullsMode ? formatMoney(skullCounts.totalBountyValue || skullCounts.totalBounty) : formatMoney(p.totalPrizeValue || p.totalPrize), bountyValueOf(p) / maxBountyValue)}</span></td>
                  <td class="bv-report-td">
                    ${buildReportOrImmortalHtml(p.winner, rIdStr, rNum, soulState, false, reportIconSvg)}
                  </td>
                </tr>
              `;
            }).join('')
          : `<tr><td colspan="${carsMode ? 8 : (hideDoomColumn && !skullsMode && !streaksMode && !recentMode ? 10 : 11)}" class="bv-empty">${carsMode ? 'No cars match this filter.' : 'No drivers match this filter.'}</td></tr>`);
        if (typeof window.__bvSyncFloatingThead === 'function') {
          requestAnimationFrame(window.__bvSyncFloatingThead);
        }
      }

      if (mobileCardsEl) {
        const mobileHeaderCells = carsMode
          ? '<span>#</span><span>CAR</span><span>WINS</span><span>WIN%</span><span>DRV</span><span>W/D</span><span>BEST</span><span>HOLDER</span>'
          : streaksMode
          ? '<span>#</span><span>DRIVER</span><span>CURRENT</span><span>BEST</span><span>LAST WIN</span>'
          : ['<span>' + (recentMode ? 'RACE' : '#') + '</span><span>FLG</span><span>' + (recentMode ? 'WINNER' : 'DRIVER') + '</span><span>CAR</span>',
            recentMode ? '<span>BEST</span><span>DIFF</span><span>WIN</span>' : skullsMode ? '<span class="is-gold">GOLD <span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span></span><span class="is-silver">SILVER <span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span></span><span class="is-bronze">BRONZE <span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span></span>' : (hideDoomColumn ? '<span>ALL</span>' : '<span>ALL</span><span>DOOM</span>'),
            recentMode ? '<span>FIN.</span><span>PRIZE</span>' : '<span>BEST</span><span>BOUNTY</span><span></span>'].join('');
        mobileCardsEl.innerHTML = pageRows.length
          ? `<div class="bv-mob-rank-table${carsMode ? ' is-cars' : (recentMode ? ' is-recent' : (streaksMode ? ' is-streaks' : (skullsMode ? ' is-skulls' : (hideDoomColumn ? ' is-overall-nodoom' : ' is-overall-dual'))))}">
              <div class="bv-mob-rank-thead">${mobileHeaderCells}</div>
              ${pageRows.map(p => {
                if (carsMode) {
                  const c = p;
                  const r = Number(c.rank || 0);
                  const rCls = rankClass(r);
                  const holder = String(c.recordHolder || '').trim();
                  const holderHtml = holder
                    ? `<button type="button" class="bv-mob-driver bv-player-profile-trigger" data-player-profile="${esc(holder)}" title="Open ${esc(holder)} profile">${esc(holder)}</button>`
                    : '<span>--</span>';
                  return `<div class="bv-mob-rank-row ${rCls}">
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc(r)}</span></span>
                    <span class="bv-mob-car-col"><span class="bv-mob-car" title="${esc(c.car)}">${esc(minifyCarName(c.car) || c.car)}</span></span>
                    <span class="bv-mob-wins bv-mono"><span class="bv-num bv-num-wins">${esc(c.wins)}</span></span>
                    <span class="bv-mono"><span class="bv-num bv-num-winpct"><span class="bv-winpct-num">${esc(Number(c.winSharePct || 0).toFixed(1))}</span><span class="bv-winpct-sign">%</span></span></span>
                    <span class="bv-mono"><span class="bv-num bv-num-drivers">${esc(Number(c.driverCount || 0))}</span></span>
                    <span class="bv-mono"><span class="bv-num bv-num-winsper">${esc(Number(c.winsPerDriver || 0).toFixed(2))}</span></span>
                    <span class="bv-mob-time bv-mono"><span class="bv-num bv-num-time">${warnedBestHtml(holder, esc(c.bestTime || '--'))}</span></span>
                    ${holderHtml}
                  </div>`;
                }
                if (recentMode) {
                  const race = p;
                  const winner = String(race.winner || '');
                  const raceNum = Number(race.raceNumber || 0);
                  const raceId = String(race.id || (raceNum ? 'num-' + raceNum : ''));
                  const prof = getDriverProfile(winner);
                  const flagDotHtml = prof && (prof.nationality || prof.countryCode)
                    ? countryFlagBtnHtml(prof.nationality, prof.countryCode, renderFlagBadgeHtml(prof.nationality, prof.countryCode), 'bv-mob-flag-btn')
                    : `<button type="button" class="bv-mob-unk-dot" data-claim-hover="${esc(winner)}" title="Claim nationality &amp; car">?</button>`;
                  const shortCar = prof && prof.car ? minifyCarName(prof.car) : '';
                  const carCellHtml = collectedCollectorFor(winner)
                    ? collectedChipHtml(winner)
                    : (shortCar
                    ? `<span class="bv-mob-car" title="${esc(prof.car)}">${esc(shortCar)}</span>`
                    : `<button type="button" class="bv-mob-unk-car" data-claim-hover="${esc(winner)}">?</button>`);
                  const finishedAt = race.finishedAt || race.updatedAt;
                  const timeText = finishedAt ? renderUtcTimeNode(finishedAt, { seconds: false }) : '--';
                  const playerBest = allRanking.find(entry => String(entry.winner || '').trim().toLowerCase() === winner.trim().toLowerCase());
                  const bestTime = playerBest && playerBest.bestTime ? playerBest.bestTime : '--';
                  const winMs = parseRaceMs(race.winnerTime), bestMs = parseRaceMs(bestTime);
                  const diffMs = Number.isFinite(winMs) && Number.isFinite(bestMs) ? winMs - bestMs : null;
                  const diffText = diffMs === null ? '--' : `${diffMs > 0 ? '+' : ''}${(diffMs / 1000).toFixed(2)}s`;
                  const diffClass = diffMs === null ? '' : (diffMs > 0 ? 'is-worse' : 'is-better');
                  const reportRaceNum = raceNum || totalRacesCount || 1;
                  return `<div class="bv-mob-rank-row bv-mob-recent-race-row">
                    <span class="bv-mob-pos">#${esc(raceNum || '--')}</span><span class="bv-mob-nat">${flagDotHtml}</span>
                    <button type="button" class="bv-mob-driver bv-player-profile-trigger" data-player-profile="${esc(winner)}" title="Open ${esc(winner)} profile">${esc(winner)}</button><span class="bv-mob-car-col">${carCellHtml}</span>
                    <span class="bv-mob-time bv-mono"><span class="bv-num bv-num-time">${warnedBestHtml(winner, esc(bestTime))}</span></span>
                    <span class="bv-mono bv-recent-diff ${diffClass}">${warnedBestHtml(winner, esc(diffText))}</span>
                    <span class="bv-mob-wins bv-mono"><span class="bv-num bv-num-time">${esc(race.winnerTime || '--')}</span></span><span class="bv-mob-time bv-mono">${timeText}</span>
                    <span class="bv-mob-prize bv-prize"><span class="bv-num bv-num-bounty">${esc(formatCompactMoney(race.winnerPrize))}</span></span>
                    <span class="bv-mob-rep">${buildReportOrImmortalHtml(winner, raceId, reportRaceNum, soulState, true, reportIconSvg)}</span>
                  </div>`;
                }
                if (streaksMode) {
                  const streak = getStreakCounts(p.winner);
                  const rCls = rankClass(Number(p.rank || 0));
                  return `<div class="bv-mob-rank-row ${rCls}">
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc(Number(p.rank || 0))}</span></span>
                    <button type="button" class="bv-mob-driver bv-player-profile-trigger" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>${anticheatFlagHtml(p.winner)}
                    <span class="bv-mono bv-streak-current ${streak.currentStreak ? 'is-active' : ''}"><span class="bv-num bv-num-streak">${esc(streak.currentStreak)}</span></span>
                    <span class="bv-mono bv-streak-best"><span class="bv-num bv-num-streak">${esc(streak.bestStreak)}</span></span>
                    <span class="bv-mono bv-mob-streak-last">${renderUtcTimeNode(streak.lastWinAt, { seconds: false })}</span>
                  </div>`;
                }
                const r = Number(p.rank || 0);
                const rCls = rankClass(r);
                const prof = getDriverProfile(p.winner);
                const flagDotHtml = prof && (prof.nationality || prof.countryCode)
                  ? countryFlagBtnHtml(prof.nationality, prof.countryCode, renderFlagBadgeHtml(prof.nationality, prof.countryCode), 'bv-mob-flag-btn')
                  : `<button type="button" class="bv-mob-unk-dot" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
                const shortCar = (prof && prof.car) ? minifyCarName(prof.car) : '';
                const carCellHtml = collectedCollectorFor(p.winner)
                  ? collectedChipHtml(p.winner)
                  : (shortCar
                  ? `<span class="bv-mob-car" title="${esc(prof.car)}">${esc(shortCar)}</span>`
                  : `<button type="button" class="bv-mob-unk-car" data-claim-hover="${esc(p.winner || '')}">?</button>`);
                const compactPrize = formatCompactMoney(p.totalPrizeValue);
                const skullCounts = getSkullCounts(p.winner);
                const mDoomWins = getDoomSeasonWins(p);
                const mDoomRatio = Math.max(0, Math.min(1, mDoomWins / doomCycleMeta.triggerWins));
                const showMobDoomSkull = top3DoomProbSet.has(String(p.winner || '').trim().toLowerCase());
                const rIdStr = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
                const rNum = p.lastRaceNumber || totalRacesCount || 1;
                return `
                  <div class="bv-mob-rank-row ${rCls}${!skullsMode && isSoulCollectorName(p.winner, soulState) ? ' is-soul-collector-row' : ''}">
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc(r)}</span></span>
                    <span class="bv-mob-nat">${flagDotHtml}</span>
                    <span class="bv-mob-driver-wrap"><button type="button" class="bv-mob-driver bv-player-profile-trigger${!skullsMode && isSoulCollectorName(p.winner, soulState) ? ' is-soul-collector' : ''}" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${skullsMode ? esc(p.winner) : buildSoulCollectorNameHtml(p.winner, soulState, 'xs')}</button>${anticheatFlagHtml(p.winner)}</span>
                    <span class="bv-mob-car-col">${carCellHtml}</span>
                    ${skullsMode ? `<span class="bv-mob-skull is-gold"><span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.goldSkulls))}</span></span><span class="bv-mob-skull is-silver"><span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.silverSkulls))}</span></span><span class="bv-mob-skull is-bronze"><span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span><span class="bv-num bv-num-skull">${esc(displaySkullCount(skullCounts.bronzeSkulls))}</span></span>` : `<span class="bv-mob-wins bv-mono"><span class="bv-num bv-num-wins">${esc(displayMainWins(p))}</span>${buildRankTrophyHtml(r, true, !skullsMode && isSoulCollectorName(p.winner, soulState))}</span>${hideDoomColumn ? '' : `<span class="bv-mob-doom bv-mono" style="--doom-prox:${mDoomRatio.toFixed(3)}"><em>${esc(mDoomWins)}</em>${showMobDoomSkull ? buildTableDoomSkullHtml('xs') : ''}</span>`}`}
                    <span class="bv-mob-time bv-mono"><span class="bv-num bv-num-time">${warnedBestHtml(p.winner, formatRaceTimeHtml(p.bestTime))}</span></span>
                    <span class="bv-mob-prize bv-prize bv-bounty-val" title="${esc(skullsMode ? formatMoney(skullCounts.totalBountyValue || skullCounts.totalBounty) : formatMoney(p.totalPrizeValue || p.totalPrize))}">${bountyHtml(skullsMode ? formatCompactMoney(skullCounts.totalBountyValue) : compactPrize, bountyValueOf(p) / maxBountyValue)}</span>
                    <span class="bv-mob-rep">${buildReportOrImmortalHtml(p.winner, rIdStr, rNum, soulState, true, reportIconSvg)}</span>
                  </div>
                `;
              }).join('')}
            </div>`
          : '<div class="bv-empty">No drivers match this filter.</div>';
      }

      if (paginationEl) {
        if (!rows.length) {
          paginationEl.innerHTML = '';
        } else {
          const compact = !recentMode && totalPages > 9;
          const pageButtons = rankingPageItems(totalPages, state.page, recentMode).map(pg => pg === null
            ? '<span class="bv-page-meta" aria-hidden="true">…</span>'
            : `<button type="button" class="bv-page-btn ${pg === state.page ? 'active' : ''}" data-bv-page="${pg}" aria-label="Page ${pg}" ${pg === state.page ? 'aria-current="page"' : ''}>${pg}</button>`
          );
          paginationEl.innerHTML = `
            <div class="bv-page-btns" role="navigation" aria-label="Pagination, page ${state.page} of ${totalPages}">
              <button type="button" class="bv-page-btn" data-bv-page="${Math.max(1, state.page - 1)}" aria-label="Previous page" ${state.page <= 1 ? 'disabled' : ''}>${compact ? '&lt;' : '◀ PREV'}</button>
              ${pageButtons.join('')}
              <button type="button" class="bv-page-btn" data-bv-page="${Math.min(totalPages, state.page + 1)}" aria-label="Next page" ${state.page >= totalPages ? 'disabled' : ''}>${compact ? '&gt;' : 'NEXT ▶'}</button>
            </div>
          `;
        }
      }
    }

    function renderLastRaceAndHistory() {
      const d = state.data || { totalRaces: 0, races: [], lastRace: null };
      const canonicalList = getCanonicalRecentRaces(d);
      const lastRace = canonicalList[0] || d.lastRace || (d.races && d.races[0]) || null;
      const racesList = canonicalList.slice(0, 40);
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0), Number(lastRace && lastRace.raceNumber || 0));

      if (historyCountEl) {
        historyCountEl.textContent = 'Showing last ' + racesList.length + ' of ' + totalRacesCount;
      }

      if (historyListEl) {
        historyListEl.innerHTML = racesList.length
          ? `<table class="bv-history-table">
              <thead><tr>
                <th>RACE</th><th>TIME</th><th>DRIVERS</th><th>WINNER</th><th>WIN TIME</th><th>BOUNTY</th>
                <th class="bv-race-col-p2">2ND</th><th class="bv-race-col-p3">3RD</th><th>ACTIONS</th>
              </tr></thead>
              <tbody>${racesList.map((race, idx) => {
              const rId = race.id || String(idx);
              const isOpen = state.expandedRaces.has(rId);
              const num = race.raceNumber || Math.max(1, totalRacesCount - idx);
              const lookupKey = registerRaceLookup(race, num);
              const rPlayers = Array.isArray(race.players) ? race.players : [];
              const p2 = rPlayers.find(pl => String(pl.pos) === '2') || null;
              const p3 = rPlayers.find(pl => String(pl.pos) === '3') || null;
              const winnerRow = rPlayers.find(pl => String(pl.pos) === '1' && String(pl.name || '').trim().toLowerCase() === String(race.winner || '').trim().toLowerCase()) || null;
              const winMedals = winnerRow ? [
                winnerRow.silverSkullEarned ? '<span class="bv-skull-medal is-silver" title="Silver skull: promoted after a banned winner" aria-label="Silver skull earned">💀</span>' : '',
                winnerRow.goldSkullEarned ? '<span class="bv-skull-medal is-gold" title="Gold skull earned" aria-label="Gold skull earned">💀</span>' : '',
                winnerRow.bronzeSkullEarned ? '<span class="bv-skull-medal is-bronze" title="Bronze skull earned" aria-label="Bronze skull earned">💀</span>' : ''
              ].join('') : '';
              const winProf = getDriverProfile(race.winner);
              const winFlag = winProf && (winProf.nationality || winProf.countryCode)
                ? renderFlagBadgeHtml(winProf.nationality, winProf.countryCode)
                : '';
              const banBadge = (race.banAlert && race.banAlert.active)
                ? '<span class="bv-skull-medal is-silver" title="Bounty Hunt race: ex-communicado player present" aria-label="Ex-communicado race">💀</span>'
                : '';
              const raceBanBox = (isOpen && race.banAlert && race.banAlert.active)
                ? `<div class="bv-ban-banner" style="margin:0 12px 8px;">⚠ ${esc(formatBanAlertMessage(race.banAlert))}</div>`
                : '';
              const renderMiniRunner = (pl, posNum) => {
                if (!pl || !pl.name) return '';
                const pf = getDriverProfile(pl.name);
                const fl = pf && (pf.nationality || pf.countryCode) ? renderFlagBadgeHtml(pf.nationality, pf.countryCode) : '';
                return `<span class="bv-race-podium-chip is-p${posNum}"><b>#${posNum}</b><span class="bv-race-podium-name bv-profile-clickable" data-player-profile="${esc(pl.name)}" tabindex="0" role="button" aria-label="Open ${esc(pl.name)} profile">${esc(pl.name)}</span>${fl}${pl.time ? `<em>${esc(pl.time)}</em>` : ''}</span>`;
              };
              const podiumHtml = [renderMiniRunner(p2, 2), renderMiniRunner(p3, 3)].filter(Boolean).join('');
              return `
                <tr class="bv-race-item ${isOpen ? 'is-open' : ''}">
                  <td class="bv-race-num"><span class="bv-num bv-num-racenum">#${esc(num)}</span>${banBadge}</td>
                  <td class="bv-race-clock">${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false })}</td>
                  <td class="bv-race-drv-count"><span class="bv-num bv-num-drvcount">${esc(raceGridSummary(race).total)}</span></td>
                  <td><span class="bv-race-winner">${winFlag}<span class="bv-race-win-name bv-profile-clickable" data-player-profile="${esc(race.winner || '')}" tabindex="0" role="button" aria-label="Open ${esc(race.winner || 'winner')} profile">${esc(race.winner || '--')}</span>${winMedals}</span></td>
                  <td class="bv-race-win-time"><span class="bv-num bv-num-time">${esc(race.winnerTime || '--')}</span></td>
                  <td class="bv-prize bv-race-bounty"><span class="bv-num bv-num-bounty">${esc(formatMoney(race.winnerPrize || 0))}</span></td>
                  <td class="bv-race-col-p2">${renderMiniRunner(p2, 2) || '<span class="bv-race-place-empty">—</span>'}</td>
                  <td class="bv-race-col-p3">${renderMiniRunner(p3, 3) || '<span class="bv-race-place-empty">—</span>'}</td>
                  <td class="bv-race-head-actions">
                    <button type="button" class="bv-replay-btn is-sm" data-replay-key="${esc(lookupKey)}">▶ REPLAY</button>
                    <button type="button" class="bv-race-expand-btn" data-race-toggle="${esc(rId)}" aria-expanded="${isOpen ? 'true' : 'false'}">${isOpen ? '▲ LESS' : 'MORE'}</button>
                  </td>
                </tr>
                ${isOpen ? `<tr class="bv-race-detail-row"><td colspan="9">${raceBanBox}${renderPlayersGrid(race.players, 0, getDriverProfile, Boolean(race.banAlert && race.banAlert.active), race)}</td></tr>` : ''}
              `;
              }).join('')}</tbody>
            </table>`
          : '<div class="bv-empty">No races recorded yet.</div>';

        historyListEl.querySelectorAll('[data-race-toggle]').forEach(btn => {
          btn.addEventListener('click', ev => {
            ev.stopPropagation();
            const id = btn.getAttribute('data-race-toggle');
            if (!id) return;
            if (state.expandedRaces.has(id)) state.expandedRaces.delete(id);
            else state.expandedRaces.add(id);
            renderTelemetry();
          renderLastRaceAndHistory();
          });
        });
      }
    }

    appEl.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const profileTarget = ev.target && ev.target.closest ? ev.target.closest('[data-player-profile]') : null;
      if (!profileTarget || !window.WotanBayviewProfilePopup) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (!(state.archiveRaces && state.archiveRaces.length)) fetchArchiveFallback(true);
      window.WotanBayviewProfilePopup.open(profileTarget.getAttribute('data-player-profile') || '',
        profileTarget.getAttribute('data-profile-tab-target') ? { tab: profileTarget.getAttribute('data-profile-tab-target') } : undefined);
    });

    appEl.addEventListener('click', ev => {
      const carSortTh = ev.target && ev.target.closest ? ev.target.closest('[data-car-sort]') : null;
      if (carSortTh && state.sortBy === 'cars') {
        const key = carSortTh.getAttribute('data-car-sort') || 'wins';
        if (state.carSortBy === key) {
          state.carSortDir = state.carSortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.carSortBy = key;
          state.carSortDir = (key === 'bestTime' || key === 'car') ? 'asc' : 'desc';
        }
        state.page = 1;
        renderRankingViews();
        return;
      }
      const profileBtn = ev.target && ev.target.closest ? ev.target.closest('[data-player-profile]') : null;
      if (profileBtn && window.WotanBayviewProfilePopup) {
        ev.preventDefault();
        ev.stopPropagation();
        // Popup demand: archive urgent (non-blocking, popup opens now).
        if (!(state.archiveRaces && state.archiveRaces.length)) fetchArchiveFallback(true);
        window.WotanBayviewProfilePopup.open(profileBtn.getAttribute('data-player-profile') || '',
          profileBtn.getAttribute('data-profile-tab-target') ? { tab: profileBtn.getAttribute('data-profile-tab-target') } : undefined);
        return;
      }
      const claimBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-open]') : null;
      if (claimBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openClaimProfileModal(claimBtn.getAttribute('data-claim-open') || '');
        return;
      }
      const immortalBtn = ev.target && ev.target.closest ? ev.target.closest('[data-immortal-skull]') : null;
      if (immortalBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openImmortalJumpscare(immortalBtn);
        return;
      }
      const reportBtn = ev.target && ev.target.closest ? ev.target.closest('[data-report-driver]') : null;
      if (reportBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openReportModal(
          reportBtn.getAttribute('data-report-driver') || '',
          reportBtn.getAttribute('data-report-race-id') || '',
          reportBtn.getAttribute('data-report-race-num') || ''
        );
        return;
      }
      const pageBtn = ev.target && ev.target.closest ? ev.target.closest('[data-bv-page]') : null;
      if (pageBtn && !pageBtn.disabled) {
        ev.preventDefault();
        state.page = Math.max(1, Number(pageBtn.getAttribute('data-bv-page')) || 1);
        renderRankingViews();
        return;
      }
      const replayBtn = ev.target && ev.target.closest ? ev.target.closest('[data-replay-key]') : null;
      if (!replayBtn) return;
      ev.preventDefault();
      ev.stopPropagation();
      openRaceReplay(replayBtn.getAttribute('data-replay-key'));
    });

    document.addEventListener('click', ev => {
      const unkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-hover]') : null;
      if (unkBtn) {
        ev.stopPropagation();
        showFloatClaimPopover(unkBtn, unkBtn.getAttribute('data-claim-hover') || '');
        return;
      }
      const fPop = document.getElementById('bvClaimFloatPop');
      if (fPop && !fPop.hidden && (!ev.target || !fPop.contains(ev.target))) {
        fPop.hidden = true;
      }
      document.querySelectorAll('.bv-claim-profile-box.is-open').forEach(claimBox => {
        if (!ev.target || !claimBox.contains(ev.target)) {
          claimBox.classList.remove('is-open');
          const tr = claimBox.querySelector('.bv-claim-trigger');
          if (tr) tr.setAttribute('aria-expanded', 'false');
        }
      });
    });

    appEl.addEventListener('mouseover', ev => {
      if (ev.target && ev.target.closest && ev.target.closest('[data-immortal-skull]')) preloadImmortalSkull();
      const unkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-hover]') : null;
      if (unkBtn) {
        showFloatClaimPopover(unkBtn, unkBtn.getAttribute('data-claim-hover') || '');
      }
    });
    appEl.addEventListener('focusin', ev => {
      if (ev.target && ev.target.closest && ev.target.closest('[data-immortal-skull]')) preloadImmortalSkull();
    });
    appEl.addEventListener('mouseout', ev => {
      const unkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-hover]') : null;
      if (unkBtn) {
        clearTimeout(floatClaimHideTimer);
        floatClaimHideTimer = setTimeout(() => {
          const pop = document.getElementById('bvClaimFloatPop');
          if (pop && !pop.matches(':hover')) pop.hidden = true;
        }, 180);
      }
    });
    window.addEventListener('resize', () => { requestAnimationFrame(fitSpotlightDriverName); }, { passive: true });

    function doombotTop100() {
      const ranking = (state.data && Array.isArray(state.data.ranking)) ? state.data.ranking : [];
      return ranking.slice()
        .sort((a, b) => (Number(b.wins || 0) - Number(a.wins || 0)) || (Number(a.rank || 0) - Number(b.rank || 0)))
        .slice(0, 100);
    }
    function doombotReadingFor(name) {
      const key = String(name || '').trim().toLowerCase();
      if (!doombotReadingCache.has(key)) {
        doombotReadingCache.set(key, window.WotanDoombot.reading(name, doombotData));
      }
      return doombotReadingCache.get(key);
    }
    function renderDoombotTable(force) {
      if (!rankingTbody || state.sortBy !== 'doombot') return;
      const doombotTbody = rankingTbody;
      if (doombotLoadError) {
        doombotTbody.innerHTML = '<tr><td colspan="9" class="bv-empty">DOOMBOT could not read the official history right now. Reload the page to try again.</td></tr>';
        if (doombotCountEl) doombotCountEl.textContent = '—';
        return;
      }
      if (!doombotData || doombotExcomRows === null || !window.WotanDoombot) {
        doombotTbody.innerHTML = '<tr><td colspan="9" class="bv-empty">DOOMBOT IS READING THE OFFICIAL HISTORY… loading the official history. This can take a few seconds.</td></tr>';
        return;
      }
      // Ranked by score; flagged drivers always included.
      const rankingByName = new Map(((state.data && state.data.ranking) || []).map(e => [String(e.winner || '').trim().toLowerCase(), e]));
      const scored = [];
      doombotData.drivers.forEach(drv => {
        const reading = doombotReadingFor(drv.name);
        if (!reading || reading.insufficient) return;
        scored.push({ drv, reading });
      });
      scored.sort((a, b) => (b.reading.score - a.reading.score) || (b.drv.wins - a.drv.wins));
      const cut = scored.slice(0, 100);
      scored.forEach(x => { if (x.reading.flagged && !cut.includes(x)) cut.push(x); });
      if (!cut.length) {
        doombotTbody.innerHTML = '<tr><td colspan="9" class="bv-empty">Waiting for the official history…</td></tr>';
        return;
      }
      const rows = cut.map(({ drv, reading }) => {
        const name = drv.name;
        const prof = getDriverProfile(name);
        const entry = rankingByName.get(name.trim().toLowerCase());
        const car = (prof && prof.car) || (reading.mainCar ? reading.mainCar[0] : '');
        return {
          name,
          wins: entry ? Number(entry.wins || 0) : drv.wins,
          nationality: (prof && prof.nationality) || drv.nationality || '',
          countryCode: (prof && prof.countryCode) || drv.countryCode || '',
          car: car || drv.car || '',
          reading,
          excommunicado: drv.status === 'EXCOMMUNICATED',
          category: drv.category === 'trickster' ? 'trickster' : 'cheater',
          coverage: drv.coverage || '',
        };
      });
      doombotFlagged.forEach((score, key) => {
        if (rows.some(r => r.name.trim().toLowerCase() === key)) return;
        const drv = doombotData.drivers.get(key);
        if (!drv) return;
        const prof = getDriverProfile(drv.name);
        rows.push({
          name: drv.name, wins: drv.wins,
          nationality: (prof && prof.nationality) || '', countryCode: (prof && prof.countryCode) || '',
          car: (prof && prof.car) || '', reading: doombotReadingFor(drv.name),
        });
      });
      // Drivers without a reading never render a row.
      for (let i = rows.length - 1; i >= 0; i--) if (!rows[i].reading || rows[i].reading.insufficient) rows.splice(i, 1);
      const sig = [doombotSortMode, state.filter, doombotBandFilter, state.page, rows.length,
        rows.map(r => [r.name, r.wins, r.nationality, r.countryCode, r.car].join('|')).join(';')].join('#');
      if (!force && sig === doombotRenderSig) return;
      doombotRenderSig = sig;
      const needle = String(state.filter || '').trim().toLowerCase();
      const visible = rows.filter(r => {
        if (needle && !r.name.toLowerCase().includes(needle)) return false;
        if (doombotBandFilter) {
          const band = r.reading.band[0];
          if (band !== doombotBandFilter) return false;
        }
        return true;
      }).sort((a, b) => {
        return doombotSortMode === 'clean'
          ? (a.reading.score - b.reading.score) || (b.wins - a.wins)
          : (b.reading.score - a.reading.score) || (b.wins - a.wins);
      });
      if (doombotCountEl) doombotCountEl.textContent = `${visible.length} / ${rows.length}`;
      const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;
      const startIdx = (state.page - 1) * PAGE_SIZE;
      const pageRows = visible.slice(startIdx, startIdx + PAGE_SIZE);
      if (paginationEl) {
        if (!visible.length) { paginationEl.innerHTML = ''; }
        else {
          const compact = totalPages > 9;
          const pageButtons = rankingPageItems(totalPages, state.page, false).map(pg => pg === null
            ? '<span class="bv-page-meta" aria-hidden="true">…</span>'
            : `<button type="button" class="bv-page-btn ${pg === state.page ? 'active' : ''}" data-bv-page="${pg}" aria-label="Page ${pg}" ${pg === state.page ? 'aria-current="page"' : ''}>${pg}</button>`);
          paginationEl.innerHTML = `
            <div class="bv-page-btns" role="navigation" aria-label="Pagination, page ${state.page} of ${totalPages}">
              <button type="button" class="bv-page-btn" data-bv-page="${Math.max(1, state.page - 1)}" aria-label="Previous page" ${state.page <= 1 ? 'disabled' : ''}>${compact ? '&lt;' : '◀ PREV'}</button>
              ${pageButtons.join('')}
              <button type="button" class="bv-page-btn" data-bv-page="${Math.min(totalPages, state.page + 1)}" aria-label="Next page" ${state.page >= totalPages ? 'disabled' : ''}>${compact ? '&gt;' : 'NEXT ▶'}</button>
            </div>`;
        }
      }
      doombotTbody.innerHTML = pageRows.length ? pageRows.map((r, idx) => {
        const flagBadge = (r.nationality || r.countryCode) ? renderFlagBadgeHtml(r.nationality, r.countryCode) : '';
        const flagCellHtml = flagBadge
          ? flagSqHtml(r.nationality, r.countryCode)
          : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(r.name)}" title="Claim nationality &amp; car">?</button>`;
        const natSub = r.nationality ? esc(r.nationality) : 'Unknown';
        // STATUS priority: EXCOMMUNICATED > VIOLATED (soul collected) > RACER.
        // No SUSPENDED source exists yet, so it is never rendered.
        const status = r.excommunicado ? 'EXCOMMUNICATED' : (collectedCollectorFor(r.name) ? 'VIOLATED' : 'RACER');
        const statusLabel = status === 'EXCOMMUNICATED' ? 'EXCOMMUNICADO' : status;
        const statusHtml = `<span class="bv-doombot-status is-${status.toLowerCase()}">${statusLabel}</span>`;
        const carHtml = collectedCollectorFor(r.name) ? collectedChipHtml(r.name) : (r.car ? `<span class="bv-table-car-val" title="${esc(r.car)}">${esc(minifyCarName(r.car) || r.car)}</span>` : '—');
        const isTrick = r.excommunicado && r.category === 'trickster';
        const nameHtml = `<span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only${r.excommunicado ? (isTrick ? ' is-trickster' : ' is-excommunicado') : ''}" data-player-profile="${esc(r.name)}" title="Open ${esc(r.name)} profile">${esc(r.name)}</button>${anticheatFlagHtml(r.name)}</span><span class="bv-driver-nat-sub">${natSub}</span>`;
        const score = r.reading.score;
        const bandLabel = r.reading.band[0];
        const bandCls = r.reading.band[1];
        const bgSize = score > 0 ? `${(10000 / score).toFixed(1)}% 100%` : '100% 100%';
        return `<tr class="bv-doombot-row ${bandCls}${r.excommunicado ? (isTrick ? ' is-trickster' : ' is-excommunicado') : ''}">
          <td class="bv-td-pos"><span class="bv-rank-badge${r.excommunicado ? (isTrick ? ' is-trickster' : ' is-excommunicado') : ''}">${startIdx + idx + 1}</span></td>
          <td class="bv-td-flag">${flagCellHtml}</td>
          <td class="bv-driver-cell"><div class="bv-driver-stack">${nameHtml}</div></td>
          <td class="bv-table-prof-td bv-td-car">${carHtml}</td>
          <td class="bv-td-status">${statusHtml}</td>
          <td class="bv-td-cheatbar"><span class="bv-doombot-cheat-track" role="img" aria-label="DOOMBOT cheat bar ${score} of 100, ${esc(bandLabel)}"><span class="bv-doombot-cheat-fill${score >= 60 ? ' is-pulse' : ''}" style="width:${score}%;background-size:${bgSize}"></span></span></td>
          <td class="bv-mono bv-doombot-score"><span class="bv-num bv-num-score">${score}/100</span></td>
          <td class="bv-mono bv-doombot-prob" title="The 0-100 DOOMBOT index expressed as a percentage"><span class="bv-num bv-num-prob">${score}%</span></td>
          <td class="bv-td-band"><span class="bv-doombot-band-chip ${bandCls}">${esc(bandLabel)}</span></td>
        </tr>`;
      }).join('') : '<tr><td colspan="9" class="bv-empty">No DOOMBOT driver matches this filter.</td></tr>';
    }
    function activateDoombotTable() {
      // BUGFIX: WotanDoombot lives in the lazy profile bundle. Activating
      // before it arrived used to set doombotLoadError forever (one-shot
      // doombotActivated), so the table never updated. Load the bundle
      // first and allow retry after a real failure.
      const stale = !doombotData || (Date.now() - doombotLoadedAt) >= 5 * 60 * 1000;
      if (doombotData && doombotExcomRows !== null && !stale) { renderDoombotTable(true); return; }
      if (doombotLoadStarted && !doombotLoadError) { renderDoombotTable(true); return; }
      doombotLoadStarted = true;
      doombotLoadError = false;
      renderDoombotTable(true);
      const ready = window.WotanDoombot ? Promise.resolve(true)
        : (window.__bvVital ? window.__bvVital.load('profile').catch(() => false) : Promise.resolve(false));
      ready.then(() => {
      const api = window.WotanDoombot;
      if (!api || typeof api.loadData !== 'function') { doombotLoadError = true; doombotLoadStarted = false; renderDoombotTable(true); return; }
      api.loadData(stale).then(data => { doombotLoadedAt = Date.now();
        doombotData = data;
        if (typeof api.flagged === 'function') {
          doombotFlagged = new Map(api.flagged(data).map(f => [String(f.name).trim().toLowerCase(), f.score]));
        }
        doombotReadingCache.clear();
        doombotRenderSig = '';
        renderDoombotTable(true);
      }).catch(() => {
        doombotLoadError = true;
        doombotLoadStarted = false;
        renderDoombotTable(true);
      });
      if (typeof api.loadExcom === 'function') {
        api.loadExcom().then(map => {
          doombotExcomRows = Array.from(map.values());
          doombotRenderSig = '';
          renderDoombotTable(true);
        }).catch(() => {
          doombotExcomRows = [];
          doombotRenderSig = '';
          renderDoombotTable(true);
        });
      } else {
        doombotExcomRows = [];
      }
      });
    }
    if (doombotControlsEl) {
      if (doombotBandSelect) {
        doombotBandSelect.addEventListener('change', ev => {
          doombotBandFilter = ev.target.value || '';
          state.page = 1;
          renderRankingViews();
        });
      }
      doombotControlsEl.querySelectorAll('[data-doombot-sort]').forEach(btn => {
        btn.addEventListener('click', () => {
          doombotSortMode = btn.getAttribute('data-doombot-sort') === 'clean' ? 'clean' : 'suspect';
          state.page = 1;
          doombotControlsEl.querySelectorAll('[data-doombot-sort]').forEach(b => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          renderRankingViews();
        });
      });
    }

    function renderAllDataViews() {
      raceLookup.clear();
      renderTelemetry();
      renderLastWinnerSpotlight();
      renderPodium();
      renderRankingViews();
      renderLastRaceAndHistory();
    }

    function bindCollapse(toggleBtn, bodyEl, cardEl, stateKey, labelName) {
      if (!toggleBtn || !bodyEl || !cardEl) return;
      toggleBtn.addEventListener('click', () => {
        state[stateKey] = !state[stateKey];
        const collapsed = state[stateKey];
        bodyEl.classList.toggle('is-collapsed', collapsed);
        cardEl.classList.toggle('is-collapsed', collapsed);
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        toggleBtn.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Collapse ') + labelName);
      });
    }
    bindCollapse(rankingCollapseToggle, rankingBody, rankingCard, 'rankingCollapsed', 'Overall');

    // overall3 (owner 2027-01-02 00:04): technological trace into OVERALL.
    // Hollow dots symmetric on both sides of the title are DECORATIVE.
    // Left trace bends 90deg soft corner down to the world button; right
    // trace mirrors it, bending 90deg down to the minimize arrow button
    // in the pill row. The line circles a function, it is not the function.
    (function setupOverallTrace() {
      const header = rankingCard && rankingCard.querySelector('.bv-ranking-header');
      const svg = header && header.querySelector('.bv-overall-trace');
      const globeBtn = document.getElementById('bvCountryMapBtn');
      if (!header || !svg || !rankingTitleEl || !globeBtn || !rankingCollapseToggle) return;
      const draw = () => {
        const hr = svg.getBoundingClientRect();
        if (!hr.width || !hr.height) return;
        const tr = rankingTitleEl.getBoundingClientRect();
        const gr = globeBtn.getBoundingClientRect();
        const mr = rankingCollapseToggle.getBoundingClientRect();
        const f = n => Math.round(n * 10) / 10;
        const titleCy = tr.top + tr.height / 2 - hr.top;
        const dotGap = 30; // dot center distance from each title edge (symmetric)
        const leftDotX = tr.left - hr.left - dotGap;
        const rightDotX = tr.right - hr.left + dotGap;
        const globeCx = gr.left + gr.width / 2 - hr.left;
        const globeTop = gr.top - hr.top;
        const minCx = mr.left + mr.width / 2 - hr.left;
        const minTop = mr.top - hr.top;
        const bend = 12; // soft 90deg corner radius
        svg.setAttribute('viewBox', `0 0 ${f(hr.width)} ${f(hr.height)}`);
        svg.innerHTML =
          `<path fill="none" stroke="rgba(160,160,180,0.65)" stroke-width="1.6" d="M ${f(globeCx)} ${f(globeTop)} L ${f(globeCx)} ${f(titleCy + bend)} Q ${f(globeCx)} ${f(titleCy)} ${f(globeCx + bend)} ${f(titleCy)} L ${f(leftDotX - 6)} ${f(titleCy)}"/>` +
          `<path fill="none" stroke="rgba(160,160,180,0.65)" stroke-width="1.6" d="M ${f(minCx)} ${f(minTop)} L ${f(minCx)} ${f(titleCy + bend)} Q ${f(minCx)} ${f(titleCy)} ${f(minCx - bend)} ${f(titleCy)} L ${f(rightDotX + 6)} ${f(titleCy)}"/>` +
          `<circle class="bv-trace-dot" cx="${f(leftDotX)}" cy="${f(titleCy)}" r="6" fill="none" stroke="rgba(195,195,215,0.95)" stroke-width="1.6"/>` +
          `<circle class="bv-trace-dot" cx="${f(rightDotX)}" cy="${f(titleCy)}" r="6" fill="none" stroke="rgba(195,195,215,0.95)" stroke-width="1.6"/>`;
      };
      draw();
      if (window.ResizeObserver) new ResizeObserver(draw).observe(header);
      window.addEventListener('resize', draw);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw).catch(() => {});
      setTimeout(draw, 600);
      setTimeout(draw, 2500);
      setTimeout(draw, 5000);
      setTimeout(draw, 9000);
      rankingCollapseToggle.addEventListener('click', () => setTimeout(draw, 60));
      if (window.MutationObserver) new MutationObserver(() => draw()).observe(header, { childList: true, subtree: false });
    })();
    bindCollapse(historyCollapseToggle, historyListEl, historyCard, 'historyCollapsed', 'Recent Races');

    const searchInput = document.getElementById('bvSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', ev => {
        state.filter = ev.target.value || '';
        state.page = 1;
        renderRankingViews();
      });
    }

    const filterDrop = document.getElementById('bvFilterDropdown');
    const filterTrigger = document.getElementById('bvFilterTrigger');
    const filterMenu = document.getElementById('bvFilterMenu');
    const filterActiveLbl = document.getElementById('bvFilterActiveLabel');
    if (filterTrigger && filterMenu) {
      const setMenuOpen = open => {
        filterMenu.hidden = !open;
        filterTrigger.setAttribute('aria-expanded', String(open));
      };
      // Open on pointerdown instead of waiting for the full click
      // (press + release), so the menu appears the instant it is pressed.
      let suppressClickUntil = 0;
      filterTrigger.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        suppressClickUntil = Date.now() + 600;
        setMenuOpen(filterMenu.hidden);
      });
      filterTrigger.addEventListener('click', e => {
        e.stopPropagation();
        if (Date.now() < suppressClickUntil) return; // already toggled on pointerdown
        setMenuOpen(filterMenu.hidden); // keyboard activation
      });
      document.addEventListener('pointerdown', e => {
        if (!filterMenu.hidden && filterDrop && !filterDrop.contains(e.target)) setMenuOpen(false);
      });
      document.addEventListener('click', e => {
        if (filterDrop && !filterDrop.contains(e.target)) setMenuOpen(false);
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !filterMenu.hidden) {
          setMenuOpen(false);
          filterTrigger.focus();
        }
      });
      filterMenu.querySelectorAll('[data-sort]').forEach(opt => {
        opt.addEventListener('click', () => {
          const selectedSort = opt.getAttribute('data-sort') || 'wins';
          countryMapOpen = false;
          state.sortBy = selectedSort;
          state.page = 1;
          if (filterActiveLbl) filterActiveLbl.textContent = opt.textContent.trim();
          filterMenu.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b === opt));
          setMenuOpen(false);
          renderRankingViews();
        });
      });
    }

    async function refreshExcommunicadoRules() {
      try {
        const depthPrefix = document.body.dataset.depth === '1' ? '../' : (document.body.dataset.depth === '2' ? '../../' : './');
        const res = await fetch(depthPrefix + 'data/excommunicado.json?_=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) return;
        const d = await res.json();
        if (d && typeof d === 'object') {
          __bvExcomRules = Array.isArray(d.rules) ? d.rules : [];
          __bvExcomNames = Array.isArray(d.nicknames) ? d.nicknames : [];
          __bvExcomResets = Array.isArray(d.resets) ? d.resets : [];
          __bvBannedNameCache.clear();
          countryBestTimesCache = { sig: '', byKey: new Map() };
          rerenderProfileViews();
        }
      } catch (_) {}
    }

    if (isLocalSamplePreviewMode()) {
      // LOCAL SAMPLE DATA ONLY: ten overall entries and ten sample race cards.
      // To inspect real Worker data instead, open this local page with #sample_off.
      const sample = buildLocalBayviewSampleData();
      state.profiles = sample.profiles;
      state.profilesLoaded = true;
      state.data = sample.data;
      state.revSeen = sample.data.revision;
      state.connKind = 'sample';
      state.connText = 'LOCAL SAMPLE';
      state.archiveRaces = [];
      state.archiveById.clear();
      const previewBanner = document.createElement('div');
      previewBanner.className = 'bv-local-sample-notice';
      previewBanner.textContent = 'LOCAL PREVIEW · SAMPLE DATA · 10 OVERALL ENTRIES · 10 SAMPLE RACES · #sample_off DISABLES THIS PREVIEW';
      const topBar = appEl.querySelector('.bv-top-bar');
      if (topBar) topBar.after(previewBanner);
      renderAllDataViews();
    } else {
      refreshExcommunicadoRules();
      window.setInterval(refreshExcommunicadoRules, 120 * 1000);
      // vital1: skulls.json (113KB wire / 1.97MB decoded), streaks and
      // cars ranking fill table columns/sort modes after first paint;
      // first load keeps overall/current/last-winner only. Sort-mode
      // demand still renders from state once these land (same async
      // fill as today, just idle-scheduled).
      const idleStage = (fn, timeout) => {
        if (window.__bvVital && window.__bvVital.idle) window.__bvVital.idle(fn, timeout);
        else setTimeout(fn, 1200);
      };
      idleStage(refreshSkullRanking, 4000);
      window.setInterval(refreshSkullRanking, 5 * 60 * 1000);
      idleStage(refreshStreakRanking, 6000);
      window.setInterval(refreshStreakRanking, 30 * 1000);
      idleStage(refreshCarRanking, 6000);
      window.setInterval(refreshCarRanking, 30 * 1000);
      const rerenderMainWins = () => { if (state.data) { renderPodium(); renderRankingViews(); } };
      refreshSoulMainWins(rerenderMainWins);
      window.setInterval(() => refreshSoulMainWins(rerenderMainWins), 5 * 60 * 1000);
      const liveFeedClient = createLiveFeedClient(
        (rawPayload, source, timerPayload, serverNowMs) => {
          if (timerPayload && timerPayload.source === 'live-quick' &&
              Number.isFinite(Number(serverNowMs)) && Number(serverNowMs) > 0) {
            // Worker receivedAt calibrates the hero clock (visitor clock may
            // be wrong); clamp to +/-10 min. GitHub/cache passes local time
            // and must not wipe the calibration.
            const offset = Number(serverNowMs) - Date.now();
            state.serverClockOffsetMs = Math.max(-600000, Math.min(600000, offset));
          }
          if (timerPayload && typeof timerPayload === 'object') {
            state.timer = timerPayload;
            updateRaceTimers();
          }
          if (!rawPayload) return;
          const payload = source === 'cache' ? rawPayload : hydrateBoardPayload(rawPayload);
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
  
      // F5 REFRESH LIVE: real refresher, no page reload.
      window.__wotanRefreshLive = () => {
        if (liveFeedClient && typeof liveFeedClient.refresh === 'function') liveFeedClient.refresh();
        refreshExcommunicadoRules();
        refreshSkullRanking();
        refreshStreakRanking();
        refreshCarRanking();
        refreshSoulMainWins(rerenderMainWins);
      };
      setInterval(updateRaceTimers, 250);
      renderAllDataViews();
      fetchClaimedProfiles();
      // vital1: archive out of the critical path. Table/last winner/
      // DOOM banner already render from overall/current/last-winner;
      // archive loads at idle (or instantly on popup/history demand
      // via __bvFetchArchive(true)) and re-renders when it lands.
      if (window.__bvVital && window.__bvVital.idle) {
        window.__bvVital.idle(() => fetchArchiveFallback(false), 12000);
      } else {
        setTimeout(() => fetchArchiveFallback(false), 3000);
      }
    }
  }

  function wireGoatCupLiveBroadcast() {
    const section = document.getElementById('bvGoatLiveBroadcast');
    const grid = document.getElementById('bvGoatLiveGrid');
    const chatWrap = document.getElementById('bvGoatLiveChatWrap');
    const toggle = document.getElementById('bvGoatLiveToggleChat');
    if (!section || !grid || !chatWrap) return;

    const applyConfig = rig => {
      const bayviewConfig = rig && rig.bayviewLive || {};
      const goatCupTitle = bayviewConfig.titleMode !== 'bayview';
      const goatTitle = document.getElementById('bvGoatCupTitle');
      const bayviewTitle = document.getElementById('bvBayviewTitle');
      if (goatTitle) goatTitle.hidden = !goatCupTitle;
      if (bayviewTitle) bayviewTitle.hidden = goatCupTitle;
      const enabled = bayviewConfig.displayLive === true;
      section.hidden = !enabled;
      if (!enabled) return;
      const host = window.location.hostname || '';
      const parents = Array.from(new Set([host,'www.wotanrace.org','wotanrace.github.io','127.0.0.1','localhost'].filter(Boolean)));
      const parentQuery = parents.map(parent => 'parent=' + encodeURIComponent(parent)).join('&');
      const player = document.getElementById('bvGoatLivePlayer');
      const chat = document.getElementById('bvGoatLiveChat');
      if (player && !player.src) player.src = 'https://player.twitch.tv/?channel=wotan_race&' + parentQuery + '&muted=false';
      if (chat && !chat.src) chat.src = 'https://www.twitch.tv/embed/wotan_race/chat?darkpopout&' + parentQuery;
    };
    const refresh = async () => {
      const apiUrl = getAppsScriptUrl();
      if (!apiUrl) return applyConfig(null);
      try {
        const response = await fetch(apiUrl + '?action=parallaxRig&_=' + Date.now(), { cache:'no-store' });
        const result = await response.json();
        if (response.ok && result && result.ok) applyConfig(result.parallaxRig || {});
      } catch (_) {}
    };
    if (toggle) toggle.addEventListener('click', () => {
      const hidden = chatWrap.style.display === 'none';
      chatWrap.style.display = hidden ? '' : 'none';
      toggle.setAttribute('aria-expanded', String(hidden));
      grid.classList.toggle('chat-hidden', !hidden);
    });
    refresh();
    window.setInterval(refresh, 60000);
    window.addEventListener('wotan:doom-archive-ready', () => {
      try { renderRankingViews(); } catch (_) {}
    });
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

      // herorace2 (owner 2026-12-31): skull layer in FRONT of the status
      // frame. The skull lives inside .hero-logo-wrap (z5 stacking
      // context) while the frame sits in .hero-copy, whose z-index is
      // 2147483000 !important in page.style textconfig1 (hero-inner is
      // z-auto !important, so that giant z competes directly and any
      // sane z on a hero-level skull loses). Move the same node INTO
      // .hero-copy, after the frame: same stacking context, skull z
      // above the frame/sub, badge z above the skull (see herorace2
      // CSS). Vars are set on hero and inherit through hero-copy;
      // parallax writes vars on the node itself. Size synced to the
      // logo wrap it came from.
      const skullEl = hero.querySelector('.home-hero-logo-skull');
      const logoWrapEl = hero.querySelector('.hero-logo-wrap');
      if (skullEl && logoWrapEl && !skullEl.classList.contains('bv-hero-skull-front')) {
        const syncSkullSize = () => {
          const side = logoWrapEl.clientWidth || 200;
          skullEl.style.width = side + 'px';
          skullEl.style.height = side + 'px';
        };
        skullEl.classList.add('bv-hero-skull-front');
        (hero.querySelector('.hero-copy') || hero).appendChild(skullEl);
        syncSkullSize();
        if (typeof ResizeObserver === 'function') new ResizeObserver(syncSkullSize).observe(logoWrapEl);
      }

      const badgeEl = hero.querySelector('.hero-badge');
      if (badgeEl) {
        badgeEl.classList.add('bv-live-badge');
        badgeEl.removeAttribute('hidden');
        badgeEl.innerHTML = '<span class="dot"></span><span>BAYVIEW // LIVE</span>';
      }
      const subEl = hero.querySelector('.hero-sub');
      if (subEl) {
        subEl.removeAttribute('hidden');
        subEl.classList.add('bv-hero-timer-sub');
        subEl.innerHTML = `
          <div id="bvHeroTimerFrame" class="bv-hero-timer-frame" aria-live="polite">
            <span id="bvNextRacePill" class="bv-hero-timer-slot is-idle" title="Time until next Bayview Highway race starts (live)">
              <span class="bv-hero-timer-lbl">STATUS :</span>
              <strong id="bvNextRaceVal" class="bv-hero-timer-val">WAIT</strong>
            </span>
            <span class="bv-hero-timer-sep" aria-hidden="true">|</span>
            <span id="bvRaceRunningPill" class="bv-hero-timer-slot is-idle" title="WAIT, RACE elapsed, FNSH countdown">
              <span id="bvRaceRunningLabel" class="bv-hero-timer-lbl"></span>
              <strong id="bvRaceRunningVal" class="bv-hero-timer-val">--:--</strong>
            </span>
          </div>
        `;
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
              <div class="hero-badge bv-live-badge"><span class="dot"></span><span>BAYVIEW // LIVE</span></div>
              <div class="hero-sub portal-page-tagline bv-hero-timer-sub">
                <div id="bvHeroTimerFrame" class="bv-hero-timer-frame" aria-live="polite">
                  <span id="bvNextRacePill" class="bv-hero-timer-slot is-idle">
                    <span class="bv-hero-timer-lbl">STATUS :</span>
                    <strong id="bvNextRaceVal" class="bv-hero-timer-val">WAIT</strong>
                  </span>
                  <span class="bv-hero-timer-sep" aria-hidden="true">|</span>
                  <span id="bvRaceRunningPill" class="bv-hero-timer-slot is-idle">
                    <span id="bvRaceRunningLabel" class="bv-hero-timer-lbl"></span>
                    <strong id="bvRaceRunningVal" class="bv-hero-timer-val">--:--</strong>
                  </span>
                </div>
              </div>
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

    // Bayview Highway nominal loop distance (~6.2 km -> ~319 km/h avg on 1:10 run, max legit peak <= 408 km/h)
    const BAYVIEW_TRACK_KM = 6.2;
    const LEGIT_PEAK_CEILING_KMH = 408;
    const PROFILE_STEPS = 256;
    const CRASH_HOTSPOTS = [
      { id: 'right_s', label: 'RIGHT S-BEND', u: 0.565, width: 0.055 },
      { id: 'top_s', label: 'TOP S-CHICANE', u: 0.785, width: 0.055 },
      { id: 'final_bend', label: 'FINAL SWEEP', u: 0.925, width: 0.050 },
    ];
    // 20 distinct driving profiles calibrated so non-cheat runs never spike above 410 km/h
    const RACE_PROFILES = [
      { id: 0, launch: 0.84, mid: 1.01, top: 1.03, nosU: 0.80, nosGain: 0.07 },
      { id: 1, launch: 1.10, mid: 0.99, top: 0.98, nosU: 0.28, nosGain: 0.06 },
      { id: 2, launch: 0.88, mid: 1.03, top: 1.01, nosU: 0.50, nosGain: 0.07 },
      { id: 3, launch: 1.02, mid: 1.00, top: 1.01, nosU: 0.68, nosGain: 0.05 },
      { id: 4, launch: 0.92, mid: 0.98, top: 1.04, nosU: 0.86, nosGain: 0.08 },
      { id: 5, launch: 1.08, mid: 1.01, top: 0.97, nosU: 0.36, nosGain: 0.06 },
      { id: 6, launch: 0.86, mid: 1.02, top: 1.02, nosU: 0.62, nosGain: 0.06 },
      { id: 7, launch: 1.05, mid: 0.98, top: 1.02, nosU: 0.74, nosGain: 0.06 },
      { id: 8, launch: 0.96, mid: 1.03, top: 0.99, nosU: 0.44, nosGain: 0.07 },
      { id: 9, launch: 0.82, mid: 1.00, top: 1.05, nosU: 0.88, nosGain: 0.08 },
      { id: 10, launch: 1.09, mid: 0.99, top: 0.99, nosU: 0.22, nosGain: 0.06 },
      { id: 11, launch: 0.90, mid: 1.01, top: 1.02, nosU: 0.58, nosGain: 0.06 },
      { id: 12, launch: 1.00, mid: 1.02, top: 0.98, nosU: 0.40, nosGain: 0.06 },
      { id: 13, launch: 0.85, mid: 0.99, top: 1.03, nosU: 0.79, nosGain: 0.07 },
      { id: 14, launch: 1.06, mid: 1.01, top: 0.97, nosU: 0.32, nosGain: 0.06 },
      { id: 15, launch: 0.94, mid: 1.02, top: 1.01, nosU: 0.66, nosGain: 0.06 },
      { id: 16, launch: 0.87, mid: 0.99, top: 1.04, nosU: 0.84, nosGain: 0.08 },
      { id: 17, launch: 1.04, mid: 1.01, top: 0.99, nosU: 0.48, nosGain: 0.05 },
      { id: 18, launch: 0.88, mid: 1.04, top: 0.99, nosU: 0.54, nosGain: 0.07 },
      { id: 19, launch: 0.98, mid: 0.99, top: 1.03, nosU: 0.72, nosGain: 0.06 },
    ];

    const TRACK_CURVE_FACTOR = (function buildTrackCurveProfile() {
      const n = LOOP.length;
      const raw = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const pPrev = LOOP[(i - 4 + n) % n];
        const pCur = LOOP[i];
        const pNext = LOOP[(i + 4) % n];
        const ax = pCur[0] - pPrev[0], ay = pCur[1] - pPrev[1];
        const bx = pNext[0] - pCur[0], by = pNext[1] - pCur[1];
        const la = Math.hypot(ax, ay) || 1e-6;
        const lb = Math.hypot(bx, by) || 1e-6;
        const dot = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)));
        const turnAngle = Math.acos(dot); // 0 on straight, higher on tight corners
        raw[i] = Math.max(0.84, 1.02 - Math.min(0.18, turnAngle * 0.28));
      }
      return raw;
    })();

    function curveFactorAt(u) {
      const n = TRACK_CURVE_FACTOR.length;
      const idx = Math.floor((((u % 1) + 1) % 1) * n) % n;
      return TRACK_CURVE_FACTOR[idx] || 1.0;
    }

    function buildMotionTimeline(finishMs, profile, incidents, winMs) {
      const N = PROFILE_STEPS;
      const invSpeeds = new Float64Array(N);
      const rawTimes = new Float64Array(N + 1);
      const uGrid = new Float64Array(N + 1);
      const avgKmh = BAYVIEW_TRACK_KM / (Math.max(1000, finishMs) / 3600000);
      const baseSpeed = new Float64Array(N);

      for (let i = 0; i < N; i++) {
        const uMid = (i + 0.5) / N;
        // Smooth launch ramp (0 -> 0.08) + track curvature + 20-profile pace + NOS window
        const launchMul = uMid < 0.08
          ? (0.42 + 0.58 * Math.pow(uMid / 0.08, 0.72)) * (0.85 + 0.15 * profile.launch)
          : 1.0;
        const sectorMul = uMid < 0.30
          ? (0.94 + 0.06 * profile.launch)
          : (uMid < 0.72 ? profile.mid : profile.top);
        const nosDelta = (uMid - profile.nosU) / 0.07;
        const nosMul = 1.0 + profile.nosGain * Math.exp(-nosDelta * nosDelta);
        const curvMul = curveFactorAt(uMid);

        let incMul = 1.0;
        for (let k = 0; k < incidents.length; k++) {
          const inc = incidents[k];
          const d = (uMid - inc.u) / inc.width;
          if (Math.abs(d) < 2.4) {
            // Sharp drop on wall/traffic collision followed by re-acceleration
            const shape = Math.exp(-d * d);
            incMul *= Math.max(0.22, 1.0 - inc.severity * shape);
          }
        }

        const relPace = Math.max(0.20, launchMul * sectorMul * nosMul * curvMul * incMul);
        baseSpeed[i] = relPace;
        invSpeeds[i] = 1.0 / relPace;
      }

      let totalWeight = 0;
      for (let i = 0; i < N; i++) totalWeight += invSpeeds[i];
      let normFactor = finishMs / Math.max(1e-6, totalWeight);

      // Keep normal runs physically <= 408 km/h; only allow >410 if average pace itself is cheat-level (>410 km/h)
      const isAnomalousPace = avgKmh > 410;
      if (!isAnomalousPace) {
        const segDistKm = BAYVIEW_TRACK_KM / N;
        for (let pass = 0; pass < 3; pass++) {
          let changed = false;
          for (let i = 0; i < N; i++) {
            const dtSeg = invSpeeds[i] * normFactor;
            const segKmh = segDistKm / (dtSeg / 3600000);
            if (segKmh > LEGIT_PEAK_CEILING_KMH) {
              invSpeeds[i] = (segDistKm / (LEGIT_PEAK_CEILING_KMH / 3600000)) / normFactor;
              changed = true;
            }
          }
          if (!changed) break;
          totalWeight = 0;
          for (let i = 0; i < N; i++) totalWeight += invSpeeds[i];
          normFactor = finishMs / Math.max(1e-6, totalWeight);
        }
      }

      rawTimes[0] = 0;
      uGrid[0] = 0;
      const stepKmh = new Float64Array(N);
      let peakKmh = avgKmh;
      for (let i = 0; i < N; i++) {
        const dtSeg = invSpeeds[i] * normFactor;
        rawTimes[i + 1] = rawTimes[i] + dtSeg;
        uGrid[i + 1] = (i + 1) / N;
        const segKmh = (BAYVIEW_TRACK_KM / N) / (dtSeg / 3600000);
        const cappedKmh = isAnomalousPace ? segKmh : Math.min(LEGIT_PEAK_CEILING_KMH, segKmh);
        stepKmh[i] = cappedKmh;
        if (cappedKmh > peakKmh) peakKmh = cappedKmh;
      }
      rawTimes[N] = finishMs;

      // Map incident spatial hotspots to exact timestamps for roster/canvas markers
      const timedIncidents = incidents.map(inc => {
        const sIdx = Math.max(1, Math.min(N - 1, Math.round((inc.u - inc.width * 1.1) * N)));
        const eIdx = Math.max(sIdx + 1, Math.min(N, Math.round((inc.u + inc.width * 1.2) * N)));
        return {
          id: inc.id,
          label: inc.label,
          u: inc.u,
          startMs: rawTimes[sIdx],
          endMs: rawTimes[eIdx],
        };
      });

      return {
        rawTimes: rawTimes,
        uGrid: uGrid,
        stepKmh: stepKmh,
        avgKmh: Math.round(avgKmh),
        estPeakKmh: isAnomalousPace ? Math.round(peakKmh) : Math.min(LEGIT_PEAK_CEILING_KMH, Math.round(peakKmh)),
        isAnomalousPace: isAnomalousPace,
        timedIncidents: timedIncidents,
      };
    }

    function sampleTimeline(tl, elapsedMs) {
      if (!tl) return { u: 0, kmh: 0, incident: null };
      const times = tl.rawTimes;
      const N = PROFILE_STEPS;
      if (elapsedMs <= 0) return { u: 0, kmh: 0, incident: null };
      if (elapsedMs >= times[N]) return { u: 1, kmh: tl.stepKmh[N - 1] || tl.avgKmh, incident: null };
      let lo = 0, hi = N;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (times[mid] <= elapsedMs) lo = mid;
        else hi = mid;
      }
      const t0 = times[lo], t1 = times[lo + 1];
      const frac = (elapsedMs - t0) / Math.max(1, t1 - t0);
      const u = (lo + frac) / N;
      let activeInc = null;
      for (let k = 0; k < tl.timedIncidents.length; k++) {
        const inc = tl.timedIncidents[k];
        if (elapsedMs >= inc.startMs && elapsedMs <= inc.endMs) {
          activeInc = inc;
          break;
        }
      }
      return { u: u, kmh: Math.round(tl.stepKmh[lo] || tl.avgKmh), incident: activeInc };
    }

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

      // Compute field median/average pace first so incidents ONLY trigger for true time discrepancies vs the field
      const prelim = list.map((pl, idx) => {
        const isDq = Boolean(pl.censored || pl.banned || String(pl.pos || '').toUpperCase() === 'DQ' || pl.state === 'dq');
        const rawPos = String(pl.pos || '').trim();
        const numPos = Number(rawPos);
        const rankNum = isDq ? (idx + 900) : (Number.isFinite(numPos) && numPos > 0 ? numPos : (idx + 1));
        const timeStr = String(pl.time || '').trim();
        let finishMs = Infinity;
        if (!isDq && pl.state !== 'gone' && !/didn'?t start|dnf|out/i.test(timeStr)) {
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
        return { pl: pl, idx: idx, isDq: isDq, rankNum: rankNum, numPos: numPos, timeStr: timeStr, finishMs: finishMs };
      });

      const validFinishes = prelim.filter(x => Number.isFinite(x.finishMs)).map(x => x.finishMs).sort((a, b) => a - b);
      const packRefMs = validFinishes.length >= 3
        ? validFinishes[Math.min(validFinishes.length - 1, Math.floor(validFinishes.length * 0.5))]
        : (validFinishes[0] || winMs);
      const fieldAvgMs = validFinishes.length
        ? (validFinishes.reduce((a, b) => a + b, 0) / validFinishes.length)
        : winMs;
      const discrepancyFloorMs = Math.max(4800, winMs * 0.068);

      const racers = prelim.map(item => {
        const { pl, idx, isDq, rankNum, numPos, timeStr, finishMs } = item;
        const cleanName = isDq ? CENSORED_LABEL : (pl.name || '--');
        const nameHash = String(cleanName + '|' + Math.round(winMs / 100)).split('').reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) | 0), 7);
        const hAbs = Math.abs(nameHash);
        const profile = RACE_PROFILES[hAbs % RACE_PROFILES.length];
        const lanePattern = [-5.5, -2.5, 0, 2.5, 5.5];

        let timeline = null;
        let incidentCount = 0;
        if (Number.isFinite(finishMs)) {
          const gapVsWin = finishMs - winMs;
          const gapVsPack = finishMs - Math.min(packRefMs, fieldAvgMs);
          const incidents = [];
          // Only drivers clearly slower than the balanced pack receive crash/incident slowdowns at the 3 map hotspots
          if (rankNum > 1 && gapVsWin >= discrepancyFloorMs && gapVsPack >= 3200) {
            const spotA = CRASH_HOTSPOTS[hAbs % CRASH_HOTSPOTS.length];
            const severity = Math.min(0.74, 0.36 + (gapVsWin / Math.max(20000, winMs * 0.45)) * 0.38);
            incidents.push({ id: spotA.id, label: spotA.label, u: spotA.u, width: spotA.width, severity: severity });
            if (gapVsWin >= Math.max(13500, winMs * 0.19)) {
              const spotB = CRASH_HOTSPOTS[(hAbs + 1 + (idx % 2)) % CRASH_HOTSPOTS.length];
              incidents.push({ id: spotB.id, label: spotB.label, u: spotB.u, width: spotB.width * 0.9, severity: Math.min(0.68, severity * 0.85) });
            }
          }
          incidentCount = incidents.length;
          timeline = buildMotionTimeline(finishMs, profile, incidents, winMs);
        }

        return {
          idx: idx,
          badgeText: isDq ? 'DQ' : (Number.isFinite(numPos) && numPos > 0 ? String(numPos) : '–'),
          rankNum: rankNum,
          name: cleanName,
          rawTime: isDq ? 'DQ · BANNED' : (timeStr || '--'),
          pay: isDq ? '' : (pl.pay || ''),
          color: isDq ? '#64748b' : PALETTE[idx % PALETTE.length],
          finishMs: finishMs,
          dns: !Number.isFinite(finishMs),
          lanePx: lanePattern[idx % lanePattern.length],
          profileId: profile.id,
          incidentCount: incidentCount,
          timeline: timeline,
          avgKmh: timeline ? timeline.avgKmh : 0,
          estPeakKmh: timeline ? timeline.estPeakKmh : 0,
          gridSlotOffset: -0.004 - (idx * 0.0014)
        };
      });

      const fieldAvgKmh = Math.round(BAYVIEW_TRACK_KM / (Math.max(1000, fieldAvgMs) / 3600000));
      return { racers: racers, winMs: winMs, fieldAvgKmh: fieldAvgKmh, durationMs: Math.round(maxMs + 2500) };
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
            statusEl.classList.remove('is-finished', 'is-incident');
          } else if (state.elapsedMs >= r.finishMs) {
            statusEl.textContent = r.avgKmh + ' avg · ' + r.rawTime;
            statusEl.classList.add('is-finished');
            statusEl.classList.remove('is-incident');
          } else {
            const snap = sampleTimeline(r.timeline, state.elapsedMs);
            if (snap.incident) {
              statusEl.textContent = '⚠ ' + snap.kmh + ' km/h';
              statusEl.classList.add('is-incident');
              statusEl.classList.remove('is-finished');
            } else {
              const pct = Math.min(99, Math.max(0, Math.round(snap.u * 100)));
              statusEl.textContent = snap.kmh + ' km/h · ' + pct + '%';
              statusEl.classList.remove('is-finished', 'is-incident');
            }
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
        return { u: ((racer.gridSlotOffset % 1) + 1) % 1, kmh: 0, incident: null };
      }
      if (elapsedMs >= racer.finishMs) {
        const settle = Math.min(0.025, ((elapsedMs - racer.finishMs) / 5000) * 0.025);
        return { u: (1 + settle) % 1, kmh: racer.avgKmh, incident: null };
      }
      const snap = sampleTimeline(racer.timeline, elapsedMs);
      return { u: ((snap.u % 1) + 1) % 1, kmh: snap.kmh, incident: snap.incident };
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
        const sim = computeProgress(r, state.elapsedMs);
        const prog = sim.u;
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

        const showTag = isSel || state.allLabels || r.rankNum <= 3 || Boolean(sim.incident);
        if (showTag && !r.dns) {
          const label = sim.incident
            ? ('⚠ #' + r.badgeText + ' ' + r.name + ' (' + sim.kmh + ')')
            : ('#' + r.badgeText + ' ' + r.name + (isSel && state.elapsedMs < r.finishMs ? (' · ' + sim.kmh + 'km/h') : ''));
          ctx.save();
          ctx.font = '700 10px Orbitron, sans-serif';
          const tw = Math.min(148, ctx.measureText(label).width);
          const lx = Math.max(4, Math.min(w - tw - 14, px - (tw + 10) / 2));
          const ly = py - radius - 20 < 4 ? py + radius + 6 : py - radius - 20;
          ctx.fillStyle = sim.incident ? 'rgba(65, 16, 12, 0.94)' : 'rgba(9, 10, 15, 0.9)';
          ctx.strokeStyle = sim.incident ? '#fb923c' : r.color;
          ctx.lineWidth = sim.incident ? 1.5 : 1;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(lx, ly, tw + 10, 15, 5);
          } else {
            ctx.rect(lx, ly, tw + 10, 15);
          }
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = sim.incident ? '#fed7aa' : '#ffffff';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, lx + 5, ly + 8, 144);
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
      const w0 = state.racers.find(r => !r.dns) || state.racers[0];
      const spdSummary = w0 && w0.avgKmh
        ? (' · AVG ' + w0.avgKmh + ' / PEAK ~' + w0.estPeakKmh + ' km/h · FIELD ' + (built.fieldAvgKmh || w0.avgKmh) + ' km/h')
        : '';
      if (subEl) subEl.textContent = (race.winner || '--') + ' · ' + (race.winnerTime || '--') + ' · ' + state.racers.length + ' DRIVERS' + spdSummary;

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

  // bvscroll1: one passive scroll-activity signal for the whole page.
  // Heavy background work (archive expansion below, car prewarm in
  // car-records-3d-preload.js) yields while the owner is scrolling and
  // resumes on idle; nothing visual changes.
  let bvScrollIdleTimer = 0;
  window.__bvScrollActive = false;
  window.addEventListener('scroll', () => {
    window.__bvScrollActive = true;
    // flicker1: freeze ambient animation + backdrop blur during the
    // gesture; compositor only moves cached layers. Resumes on idle,
    // look while stopped is unchanged.
    document.documentElement.classList.add('bv-scrolling');
    if (!window.__bvAnimsFrozen) {
      window.__bvAnimsFrozen = true;
      // WAAPI pause, not a universal CSS rule (that forced full-tree
      // style recalc and made scroll worse in probe).
      document.getAnimations().forEach(a => { if (a.playState === 'running') { a.__bvFrozen = true; a.pause(); } });
    }
    clearTimeout(bvScrollIdleTimer);
    bvScrollIdleTimer = setTimeout(() => {
      window.__bvScrollActive = false;
      document.documentElement.classList.remove('bv-scrolling');
      window.__bvAnimsFrozen = false;
      document.getAnimations().forEach(a => { if (a.__bvFrozen) { a.__bvFrozen = false; a.play(); } });
      window.dispatchEvent(new CustomEvent('bv:scroll-idle'));
    }, 180);
  }, { passive: true });

  function initFloatingTableHeader() {
    let floatBox = document.getElementById('bvFloatingThead');
    if (!floatBox) {
      floatBox = document.createElement('div');
      floatBox.id = 'bvFloatingThead';
      floatBox.innerHTML = '<table class="bv-table"><thead></thead></table>';
      document.body.appendChild(floatBox);
    }
    let lastHeadHtml = '';
    // bvscroll1: geometry (nav height, column widths, table width) is
    // cached and only re-measured when invalidated (resize, head markup
    // change, fonts ready). A scroll frame then does 3 rect reads and
    // writes only values that actually changed, instead of reading and
    // writing every th width interleaved (forced layout per frame).
    let geo = null;
    let geoDirty = true;
    const measureGeo = (wrap, table, thead) => {
      const navEl = document.querySelector('.top-nav');
      const origThs = Array.from(thead.querySelectorAll('th'));
      geo = {
        navBottom: navEl ? Math.max(0, Math.round(navEl.getBoundingClientRect().bottom)) : 0,
        thWidths: origThs.map(th => th.getBoundingClientRect().width),
        tableWidth: table.getBoundingClientRect().width,
        headHeight: thead.getBoundingClientRect().height,
      };
      geoDirty = false;
      return geo;
    };
    let lastShown = false;
    let lastLeft = -1;
    let lastWrapWidth = -1;
    let lastScrollLeft = -1;
    const sync = () => {
      const wrap = document.querySelector('.bv-table-wrap');
      const table = wrap && wrap.querySelector('.bv-table');
      const thead = table && table.querySelector('thead');
      if (!wrap || !table || !thead) {
        if (lastShown) { floatBox.style.display = 'none'; lastShown = false; }
        return;
      }
      const geoWasDirty = geoDirty || !geo;
      if (geoWasDirty) measureGeo(wrap, table, thead);
      const wrapRect = wrap.getBoundingClientRect();
      const headRect = thead.getBoundingClientRect();
      const tableBottom = headRect.bottom + (table.offsetHeight - headRect.height);
      // flicker1: hysteresis so the clone does not blink at the boundary
      const show = wrapRect.width > 0 && geo.headHeight > 0 &&
        headRect.top < geo.navBottom - (lastShown ? -10 : 0) &&
        tableBottom > (geo.navBottom + geo.headHeight + (lastShown ? 10 : 20));
      if (!show) {
        if (lastShown) { floatBox.style.display = 'none'; lastShown = false; }
        return;
      }
      const floatTable = floatBox.querySelector('table');
      const floatHead = floatBox.querySelector('thead');
      // butter2: resize/fonts (geoDirty) must reapply clone widths,
      // table width and onclick even when head HTML is unchanged
      // (orig th may have been replaced by an identical node).
      if (lastHeadHtml !== thead.innerHTML || geoWasDirty) {
        if (lastHeadHtml !== thead.innerHTML) {
          lastHeadHtml = thead.innerHTML;
          floatHead.innerHTML = lastHeadHtml;
          geoDirty = true;
          measureGeo(wrap, table, thead);
        }
        const origThs = Array.from(thead.querySelectorAll('th'));
        const cloneThs = Array.from(floatHead.querySelectorAll('th'));
        cloneThs.forEach((clone, idx) => {
          const w = geo.thWidths[idx];
          if (w != null) {
            clone.style.width = w + 'px';
            clone.style.minWidth = w + 'px';
            clone.style.maxWidth = w + 'px';
          }
          if (origThs[idx]) clone.onclick = () => origThs[idx].click();
        });
        floatTable.style.width = geo.tableWidth + 'px';
        lastScrollLeft = -1;
      }
      if (wrap.scrollLeft !== lastScrollLeft) {
        lastScrollLeft = wrap.scrollLeft;
        floatTable.style.transform = `translateX(-${lastScrollLeft}px)`;
      }
      if (geoWasDirty && lastShown) floatBox.style.top = geo.navBottom + 'px';
      if (!lastShown) {
        floatBox.style.top = geo.navBottom + 'px';
        floatBox.style.display = 'block';
        lastShown = true;
        lastLeft = -1;
        lastWrapWidth = -1;
      }
      const left = Math.round(wrapRect.left);
      if (left !== lastLeft) { lastLeft = left; floatBox.style.left = left + 'px'; }
      const wrapWidth = Math.round(wrapRect.width);
      if (wrapWidth !== lastWrapWidth) { lastWrapWidth = wrapWidth; floatBox.style.width = wrapWidth + 'px'; }
    };
    window.addEventListener('resize', () => { geoDirty = true; }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { geoDirty = true; }).catch(() => {});
    }
    window.__bvSyncFloatingThead = sync;
    // bvsmooth1: scroll/resize bursts coalesce into one rAF sync
    // instead of getBoundingClientRect + style writes per event.
    let syncQueued = false;
    const scheduleSync = () => {
      if (syncQueued) return;
      syncQueued = true;
      requestAnimationFrame(() => { syncQueued = false; sync(); });
    };
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    document.addEventListener('scroll', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('bv-table-wrap')) scheduleSync();
    }, true);
  }

  // Ambient animations (287 running at once: DOOM sparks, flag waves,
  // doomsday clock...) are the page's main CPU cost and make every click
  // wait for a frame. Anything not on screen does not process: blocks
  // and rows outside the viewport get
  // .bv-gated-off, which pauses every CSS animation inside them, and
  // visual timers check the same class / document.hidden before
  // painting. Layout and look are unchanged; effects resume on return.
  function initAnimationVisibilityGate() {
    const root = document.documentElement;
    const syncHidden = () => root.classList.toggle('bv-page-hidden', document.hidden);
    document.addEventListener('visibilitychange', syncHidden);
    syncHidden();
    // Shared check for visual timers in other bundles (doomsday clock).
    window.__bvBlockAwake = el => !document.hidden && !(el && el.closest && el.closest('.bv-gated-off'));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const off = !e.isIntersecting;
        if (e.target.classList.contains('bv-gated-off') !== off) {
          e.target.classList.toggle('bv-gated-off', off);
          e.target.dispatchEvent(new CustomEvent(off ? 'bv:gate-off' : 'bv:gate-on'));
        }
      });
    }, { rootMargin: '240px 0px' }); // flicker1: resume before entering, no repaint burst at edge
    const SELECTOR = 'header.hero-card, .racing-strip, #bvDoomsdayClock, .bv-last-winner-hero, .hud-card, .bv-table tbody tr, .bv-mobile-cards > *';
    const bind = scope => {
      (scope || document).querySelectorAll(SELECTOR).forEach(el => {
        if (!el.__bvGated) { el.__bvGated = true; io.observe(el); }
      });
    };
    bind();
    const app = document.getElementById('app');
    if (app && 'MutationObserver' in window) {
      let queued = false;
      new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; bind(app); });
      }).observe(app, { childList: true, subtree: true });
    }
  }

  if (document.body && (document.body.dataset.liveRoute === 'bayview-live' || document.body.dataset.page === 'bayview-live')) {
    // vital1: with defer, readyState is already 'interactive' while
    // DOMContentLoaded (app render) has not fired yet; enhancing now
    // would find no shell and never retry. Wait for DCL unless the
    // shell is already rendered.
    if (document.readyState === 'loading' || !document.querySelector('.page-shell')) {
      document.addEventListener('DOMContentLoaded', () => { enhancePortalPage(); initFloatingTableHeader(); initAnimationVisibilityGate(); });
    } else {
      enhancePortalPage();
      initFloatingTableHeader();
      initAnimationVisibilityGate();
    }
  }
})();
