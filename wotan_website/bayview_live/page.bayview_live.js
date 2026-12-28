(function () {
  const TRACKER_RAW_BASE = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER';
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

  function isBannedDriverName(name) {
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
  const apiBase = String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  Promise.all([
    fetch('https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers').then((r) => r.json()).catch(() => null),
    apiBase ? fetch(apiBase + '?action=claimedDrivers').then((r) => r.json()).catch(() => null) : Promise.resolve(null)
  ]).then(([ver, cl]) => {
    if (!ver || !cl || !Array.isArray(cl.claimed)) return;
    const claimed = new Set(cl.claimed.map((n) => String(n).trim().toLowerCase()));
    VERIFIED_DRIVERS.clear();
    (ver.nicknames || []).forEach((n) => {
      const k = String(n).trim().toLowerCase();
      if (claimed.has(k)) VERIFIED_DRIVERS.add(k);
    });
  }).catch(() => {});
  function isVerifiedDriver(prof) {
    if (!prof) return false;
    return VERIFIED_DRIVERS.has(String(prof.nickname || '').trim().toLowerCase());
  }
  function verifiedSealHtml(prof) {
    // All driver badges (Verified/Diamond, internal Not Verified,
    // Continental, Twitch, Liga Clandestina) — see widgets/badges.js.
    if (window.WotanBadges) return window.WotanBadges.htmlFor(prof && prof.nickname, { verified: isVerifiedDriver(prof) });
    return '';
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
      totalRows: players.length,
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
        totalPrize: prizeVal > 0 ? formatMoney(prizeVal) : '$0',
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
    const num = Number(val || 0);
    if (!Number.isFinite(num) || num <= 0) return '$0';
    if (num >= 1000) {
      const k = num / 1000;
      return '$' + (Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')) + 'K';
    }
    return '$' + Math.round(num);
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
    if (!Number.isFinite(num) || num <= 0) return '$0';
    if (num >= 1000000) return '$' + (num / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (num >= 1000) return '$' + (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return '$' + Math.round(num);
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

  function renderUtcTimeNode(value, opts) {
    const ms = toEpochMs(value);
    if (!ms) return `<span class="bv-mono bv-lastwin-empty"><span>--</span>${buildTzFlagDotHtml()}</span>`;
    const includeSeconds = Boolean(opts && opts.seconds);
    const tabularClock = Boolean(opts && opts.tabularClock);
    const utcClock = formatSingleUtc(ms, includeSeconds);
    const clockHtml = renderClockHtml(utcClock, tabularClock);
    return `
      <span class="bv-utc-wrap">
        <span class="bv-utc-time${tabularClock ? ' is-tabular' : ''}" tabindex="0" role="button" aria-label="${esc(utcClock + ' ' + getSelectedTimeZone().city + '; choose timezone')}" data-ts="${esc(ms)}" data-secs="${includeSeconds ? '1' : '0'}" data-tabular="${tabularClock ? '1' : '0'}" title="Choose a timezone">
          ${clockHtml}${buildTzFlagDotHtml()}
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
      return node && node.closest ? node.closest('[data-ts].bv-utc-time, [data-ts].bv-tz-dot') : null;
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
      const ms = Number(target && target.getAttribute('data-ts'));
      if (!Number.isFinite(ms) || ms <= 0) return;
      clearHideTimers();
      if (typeof keepOpen === 'boolean') keepOpenUntilDismissed = keepOpen;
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
      clearHideTimers();
      activeTarget = null;
      pointerInsideTip = false;
      keepOpenUntilDismissed = false;
      tipEl.hidden = true;
    }

    document.addEventListener('pointerdown', ev => {
      lastPointerType = ev.pointerType || 'mouse';
    }, true);

    document.addEventListener('pointerover', ev => {
      if (ev.pointerType === 'touch') return;
      lastPointerType = ev.pointerType || 'mouse';
      const target = getTrigger(ev.target);
      if (target) {
        if (target !== activeTarget || tipEl.hidden) showFor(target, false);
        else clearHideTimers();
      } else if (tipEl.contains(ev.target)) {
        pointerInsideTip = true;
        clearHideTimers();
      }
    });

    document.addEventListener('pointerout', ev => {
      if (!activeTarget) return;
      const rel = ev.relatedTarget;
      if (rel && (activeTarget.contains(rel) || tipEl.contains(rel))) {
        if (tipEl.contains(ev.target) && !tipEl.contains(rel)) pointerInsideTip = false;
        return;
      }
      if (tipEl.contains(ev.target)) pointerInsideTip = false;
      if (getTrigger(ev.target) === activeTarget || tipEl.contains(ev.target)) scheduleHide();
    });

    document.addEventListener('focusin', ev => {
      const target = getTrigger(ev.target);
      if (target) showFor(target, target.matches(':focus-visible'));
      else if (tipEl.contains(ev.target)) clearHideTimers();
    });

    document.addEventListener('focusout', ev => {
      if (!activeTarget) return;
      const next = ev.relatedTarget;
      if (!(next && (tipEl.contains(next) || activeTarget.contains(next)))) scheduleHide();
    });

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
        const touchOrKeyboard = lastPointerType === 'touch' || ev.detail === 0;
        if (target.classList.contains('bv-tz-dot')) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        if (touchOrKeyboard) {
          if (activeTarget === target && !tipEl.hidden) hideTip();
          else showFor(target, true);
        } else if (activeTarget !== target || tipEl.hidden) {
          showFor(target, false);
        }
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
      if (trigger && trigger.classList.contains('bv-utc-time') && (ev.key === 'Enter' || ev.key === ' ')) {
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
      node.setAttribute('aria-label', time + ' ' + zone.city + '; choose timezone');
    });
    document.querySelectorAll('[data-time-zone-heading]').forEach(node => { node.textContent = zone.tag; });
  }

  function renderPlayersGrid(players, limit, profileLookup, bountyHuntActive) {
    const slice = Array.isArray(players) ? (limit ? players.slice(0, limit) : players) : [];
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
            ${!isDq && pl.pay ? `<span class="bv-player-pay">${esc(pl.pay)}</span>` : ''}
          </div>
        </div>
      `;
    }).join('')}</div>`;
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

    // Flush legacy cached snapshots so stale Last Winner cards cannot linger.
    try {
      OLD_SNAPSHOT_CACHE_KEYS.forEach(k => localStorage.removeItem(k));
    } catch (_) {}

    const fetchTracker = async (path) => {
      const bust = `${Date.now()}-${++fetchSeq}`;
      const response = await fetch(`${TRACKER_RAW_BASE}/${path}?_=${bust}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${path} HTTP ${response.status}`);
      return response.json();
    };
    async function fetchSnapshot() {
      if (destroyed || inFlight) return;
      inFlight = true;
      if (!lastRevision && !lastValidLastRace) onStatus('updating', 'UPDATING');
      try {
        const [curRes, ovRes, lwRes, tmRes] = await Promise.allSettled([
          fetchTracker('current.json'),
          fetchTracker('overall.json'),
          fetchTracker('last-winner.json'),
          fetchTracker('timer.json'),
        ]);
        const current = curRes.status === 'fulfilled' ? curRes.value : null;
        const overall = ovRes.status === 'fulfilled' ? ovRes.value : null;
        const last = lwRes.status === 'fulfilled' ? lwRes.value : null;
        const timer = tmRes.status === 'fulfilled' ? tmRes.value : null;

        if (timer && typeof timer === 'object') onData(null, 'timer', timer, Date.now());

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
        const payload = hydrateBoardPayload(lastValidCurrent);
        payload.ranking = lastValidOverall.ranking;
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
        payload.lastRace = newestFinal;
        payload.revision = Math.max(lastCurrentRev, lastOverallRev, lastWinnerRev);

        const displayedKey = `${raceIdentityKey(newestFinal)}|${Number(newestFinal && (newestFinal.updatedAt || newestFinal.finishedAt) || 0)}|${payload.totalRaces}`;
        const changed = acceptedAnyNewer || payload.revision !== lastRevision || displayedKey !== lastDisplayedRaceKey;
        if (changed) {
          onData(payload, 'github', null, Date.now());
          lastRevision = payload.revision;
          lastDisplayedRaceKey = displayedKey;
        }
        if (synced) {
          try { localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(payload)); } catch (_) {}
          onStatus('live', 'LIVE');
        } else {
          onStatus('updating', 'UPDATE - SYNC');
          if (!destroyed) {
            if (retryTimer) clearTimeout(retryTimer);
            retryTimer = setTimeout(fetchSnapshot, 1500);
          }
        }
      } catch (err) {
        onStatus('error', 'Sync error: ' + (err && err.message ? err.message : 'failed'));
        if (!destroyed) {
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = setTimeout(fetchSnapshot, 1500);
        }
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
          };
        }
        onData(cached, 'cache', null, Date.now());
        onStatus('updating', 'UPDATING · SHOWING SAVED SCOREBOARD');
      }
    } catch (_) {}
    fetchSnapshot();
    pollTimer = setInterval(fetchSnapshot, 6000);

    return {
      refresh: fetchSnapshot,
      destroy: function () {
        destroyed = true;
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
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
            <span>WOTAN RACE BAYVIEW SCOREBOARD</span>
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
            <div class="bv-ranking-title-row">
              <span>TOTAL RANKING <span class="hud-header-accent">//</span> BAYVIEW WINNERS</span>
              <button type="button" id="bvRankingCollapseToggle" class="roster-collapse-toggle bv-header-pin-right" aria-expanded="true" aria-controls="bvRankingBody" aria-label="Collapse Total Ranking">
                <span class="roster-collapse-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 13V3m0 0L3.5 7.5M8 3l4.5 4.5"/></svg></span>
              </button>
            </div>
            <div class="bv-header-controls">
              <div class="bv-stats-pills-group">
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
                  <button type="button" class="bv-filter-opt active" role="option" data-sort="wins">WINS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="doom">DOOM 10K</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="recent">RECENT</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="bestTime">BEST TIME</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="skulls">SKULLS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="streaks">STREAKS</button>
                  <button type="button" class="bv-filter-opt" role="option" data-sort="cars">CARS</button>
                </div>
              </div>
            </div>
          </div>
          <div id="bvRankingBody" class="bv-ranking-body">
            <div class="bv-table-wrap">
              <table class="bv-table">
                <thead>
                  <tr>
                    <th class="bv-th-pos">POS</th>
                    <th class="bv-th-flag">FLAG</th>
                    <th class="bv-th-driver">DRIVER</th>
                    <th class="bv-th-car">CAR</th>
                    <th title="General Lifetime Wins">WIN (ALL)</th>
                    <th class="bv-th-doom" title="DOOM Season Wins in active 10,000-race cycle (target: 777)">DOOM (10K)</th>
                    <th class="bv-th-winpct">WIN %</th>
                    <th class="bv-th-besttime">BEST TIME</th>
                    <th class="bv-th-lastwin">LAST WIN</th>
                    <th class="bv-th-bounty">BOUNTY</th>
                    <th class="bv-report-th">REPORT</th>
                  </tr>
                </thead>
                <tbody id="bvRankingTbody"></tbody>
              </table>
            </div>
            <div id="bvMobileCards" class="bv-mobile-cards"></div>
            <div id="bvRankingPagination" class="bv-pagination"></div>
          </div>
        </section>

        <section id="bvTop3Card" class="hud-card bv-top3-card" aria-label="Top 3 Overall">
          <div class="hud-card-header roster-card-header bv-centered-header">
            <span>TOP 3 <span class="hud-header-accent">//</span> OVERALL</span>
          </div>
          <div id="bvPodiumMount" class="bv-top3-body"></div>
        </section>

        <section id="bvLastRaceCard" class="hud-card" aria-label="Latest Race Grid">
          <div class="hud-card-header roster-card-header bv-collapsible-header bv-centered-header">
            <span id="bvLastRaceTitle">LATEST RACE GRID <span class="hud-header-accent">//</span> BAYVIEW HIGHWAY</span>
            <button type="button" id="bvLastRaceCollapseToggle" class="roster-collapse-toggle bv-header-pin-right" aria-expanded="true" aria-controls="bvLastRaceBody" aria-label="Collapse Latest Race Grid">
              <span class="roster-collapse-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 13V3m0 0L3.5 7.5M8 3l4.5 4.5"/></svg></span>
            </button>
          </div>
          <div id="bvLastRaceBody" class="bv-collapsible-body"></div>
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
        if (profiles && typeof profiles === 'object' && Object.keys(profiles).length) {
          localStorage.setItem(PROFILES_CACHE_KEY, JSON.stringify(profiles));
        }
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
      lastRaceCollapsed: false,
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
    const lastRaceCard = document.getElementById('bvLastRaceCard');
    const lastRaceTitle = document.getElementById('bvLastRaceTitle');
    const lastRaceStamp = document.getElementById('bvLastRaceStamp');
    const lastRaceBody = document.getElementById('bvLastRaceBody');
    const lastRaceCollapseToggle = document.getElementById('bvLastRaceCollapseToggle');
    const historyCard = document.getElementById('bvHistoryCard');
    const historyCountEl = document.getElementById('bvHistoryCount');
    const historyListEl = document.getElementById('bvHistoryList');
    const historyCollapseToggle = document.getElementById('bvHistoryCollapseToggle');
    const raceLookup = new Map();

    function getDriverProfile(name) {
      const k = String(name || '').trim().toLowerCase();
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
      return state.skullRanking[String(nickname || '').trim().toLowerCase()] || { silverSkulls: 0, goldSkulls: 0, bronzeSkulls: 0, totalBountyValue: 0, totalBounty: '$0' };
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

    function mergeProfiles(incoming, saveToDisk) {
      if (!incoming || typeof incoming !== 'object' || !Object.keys(incoming).length) return;
      const merged = Object.assign({}, state.profiles || {});
      Object.keys(incoming).forEach(key => {
        const current = merged[key];
        const next = incoming[key];
        if (!current) {
          merged[key] = next;
          return;
        }
        const curTs = Date.parse(String(current.updatedAt || '')) || 0;
        const nextTs = Date.parse(String(next.updatedAt || '')) || 0;
        if (nextTs > curTs) {
          merged[key] = next;
        } else if (nextTs === curTs && (isDiscordRegistrationProfile(next) || !isDiscordRegistrationProfile(current))) {
          merged[key] = next;
        }
      });
      Object.keys(localClaimOverrides).forEach(key => {
        if (!isDiscordRegistrationProfile(merged[key])) merged[key] = localClaimOverrides[key];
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
      const liveTask = (async () => {
        if (!apiUrl) return;
        try {
          const url = apiUrl + '?action=driverProfiles' + (forceFresh ? ('&_=' + Date.now()) : '');
          const res = await fetch(url, { cache: 'no-store' });
          const json = await res.json();
          if (json && json.ok && json.profiles && typeof json.profiles === 'object') {
            mergeProfiles(json.profiles, true);
          }
        } catch (_) {}
      })();

      await Promise.all([staticTask, liveTask]);
    }

    async function fetchArchiveFallback() {
      const depthPrefix = document.body.dataset.depth === '1' ? '../' : (document.body.dataset.depth === '2' ? '../../' : './');
      try {
        const res = await fetch(TRACKER_RAW_BASE + '/archive.json?_=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.v === 2 && Array.isArray(json.r)) {
          const drivers = Array.isArray(json.d) ? json.d : [];
          const expanded = json.r.map(rec => expandRaceV2(rec, drivers));
          state.archiveRaces = expanded;
          expanded.forEach(r => {
            if (r && r.id) state.archiveById.set(String(r.id), r);
            if (r && r.raceNumber) state.archiveById.set('num-' + r.raceNumber, r);
          });
          renderTelemetry();
          renderLastWinnerSpotlight();
          renderRankingViews();
          renderLastRaceAndHistory();
        }
        trackerDriverIndexPromise = fetchTrackerFile('drivers/index.json');
        trackerCarIndexPromise = fetchTrackerFile('cars/index.json');
      } catch (_) {}
    }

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
          (cfg.COUNTRIES || []).map(c => {
            const name = typeof c === 'string' ? c : c.name;
            const code = typeof c === 'object' && c.code ? c.code : resolveFlagCode(name);
            return `<option value="${esc(name)}" data-code="${esc(code)}">${esc(name)}</option>`;
          })
        ).join('');
        const carOpts = ['<option value="">Select NFSU2 primary car *</option>'].concat(
          (cfg.CARS || []).map(car => `<option value="${esc(car)}">${esc(car)}</option>`)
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
            const k = String(nick).trim().toLowerCase();
            if (!isDiscordRegistrationProfile(state.profiles[k])) {
              localClaimOverrides[k] = profObj;
              state.profiles[k] = profObj;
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
          statusEl.textContent = 'Registering account and linking scoreboard profile...';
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

    function updateRaceTimers() {
      if (!nextRacePill || !nextRaceVal || !raceRunningPill || !raceRunningVal) return;
      const nowMs = Date.now() + (state.serverClockOffsetMs || 0);
      const tm = state.timer;
      const d = state.data || {};
      const lastRace = d.lastRace || (d.races && d.races[0]) || null;
      const lastFinMs = toEpochMs(lastRace && (lastRace.finishedAt || lastRace.updatedAt)) || 0;

      const hasStartEnds = Boolean(tm && tm.active && Number.isFinite(Number(tm.endsAt)) && Number(tm.endsAt) > 0);
      const startEndsAt = hasStartEnds ? Number(tm.endsAt) : 0;
      const raceSettledAfterStart = startEndsAt > 0 && lastRace && lastRace.final !== false && lastFinMs >= (startEndsAt - 2000);
      const tmFinishAt = tm && Number.isFinite(Number(tm.finishEndsAt)) && Number(tm.finishEndsAt) > 0 ? Number(tm.finishEndsAt) : 0;
      const partialFinAt = (lastRace && lastRace.final === false && Number(lastRace.stillRacing || 0) > 0 && lastFinMs > 0 && (!hasStartEnds || lastFinMs >= (startEndsAt - 3000)))
        ? (lastFinMs + 60000)
        : 0;
      const finTarget = tmFinishAt > nowMs ? tmFinishAt : (partialFinAt > nowMs ? partialFinAt : 0);

      if (hasStartEnds && startEndsAt > nowMs) {
        nextRacePill.className = 'bv-hero-timer-slot is-countdown';
        nextRaceVal.textContent = formatTimerMmSs(startEndsAt - nowMs);
      } else if (hasStartEnds && !raceSettledAfterStart && (nowMs - startEndsAt) < 180000) {
        nextRacePill.className = 'bv-hero-timer-slot is-racing';
        nextRaceVal.textContent = 'RACING';
      } else {
        nextRacePill.className = 'bv-hero-timer-slot is-idle';
        nextRaceVal.textContent = 'STANDBY';
      }

      if (finTarget > nowMs) {
        raceRunningPill.className = 'bv-hero-timer-slot is-finishing';
        if (raceRunningLabel) raceRunningLabel.textContent = 'THE RACE HAS A WINNER';
        raceRunningVal.textContent = 'CONFIRMING IN ' + formatTimerMmSs(finTarget - nowMs);
      } else if (hasStartEnds && nowMs >= startEndsAt && !raceSettledAfterStart && (nowMs - startEndsAt) < 180000) {
        raceRunningPill.className = 'bv-hero-timer-slot is-running';
        if (raceRunningLabel) raceRunningLabel.textContent = 'RACE RUNNING';
        raceRunningVal.textContent = '+' + formatTimerMmSsFloor(nowMs - startEndsAt);
      } else if (lastFinMs > 0 && (nowMs - lastFinMs) < 35000) {
        raceRunningPill.className = 'bv-hero-timer-slot is-done';
        if (raceRunningLabel) raceRunningLabel.textContent = 'RACE RUNNING';
        raceRunningVal.textContent = 'SETTLED';
      } else {
        raceRunningPill.className = 'bv-hero-timer-slot is-idle';
        if (raceRunningLabel) raceRunningLabel.textContent = 'RACE RUNNING';
        raceRunningVal.textContent = 'READY';
      }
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
      (state.archiveRaces || []).forEach(collectFromRace);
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
      const ph = pop.offsetHeight || 150;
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
      gold: 'data:image/png;base64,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',
      silver: 'data:image/png;base64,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',
      bronze: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJ4AAADACAMAAADC3yrOAAADAFBMVEXi3NirpJ/XtqZuW1TVr5Ohb1PwkymumI2UbWTZo2TpyKvt2Kq20OPGkGvPqpbTsZmSbVqtpXrJaSbhx7FVNy5tTDxyXVmvORaUb2C6m4j+y2vg0chzV0qYWDi1kX26j3KtmJGmscXvew7FekrOjl9dRzymXCikXzs/Mih/HwB0NilvH2RrSjmaX5rlXV3MmWbx3s703MU/NTAAVaoAqv8A/wAA//9/bGBVVaqGSDO+hj2ehHbAusD6174AAABMGAP9/PxWJApzNRJpKQkzFQYrCgEVBwKQRRiTVi+JOQ6yZjKpWSeKSiXPdjarSA+ydk1ONypzRSrRhk3xl043IxhoGwH+/v7IaitJDAGvVRr5t27miUaIKgP5plbOlm7KekSUZ0v95rP3yIyoakXxqWjrhTZvOiN/f3/46M342Kz+9M381pLpuZBsRjWzhmhXQjYdEQnPp4zp2c3WlFRzWEjpyKunOwP9xHh7QRxXMhrXo3KZYjqqVVW4czrFWBLSuKnneS3HimTYtZA6KyK3g1mqqlXPZBb/AABVAAD/f3/XhDry6uV5Uzl9AAB/Pz+JW0RCLiKSaE+EWUWQZlKxhm7axLP5lDZVVVWuh3CZUR2vmJCqqqrXtpj7s1d5Y1Svh3COZ1SQZ0+/f3+nfGWJVjmrdlOwhGmxhmi4knK4l4XPpo3Mp46oiHi/fz/UuquadFbBSgLnnWPjrYd/PwBkTUKFWkjby8La187/qqru2M7x2sr//38/Pz91SjZ/fz+VeXGTd2ilfGe6mobBnYXTqo/TtqTX/P//4prx6e75+vM9AABFMylVVQBqVUp/fwCFUziVdGWXdmaqAACqVQC5Yxasd1S5mYfYtJfUxbXrdhnhvJbqxa/oxqv//wA/PwBDNS5kDAByRDFzV02HUzmLXEaQaVeZd2eahXeiTiOpZjm6kXW0t7fClHjGkW7HmnrOmHPIpIzWq4zSx8Xoawv/qlVaSkB5ZFqFGwKCPiKXWTeUdWakbU6sdli1dk6kd2CjjIOrPG74AAABAHRSTlMcJSNXpaP/TyrtpPMOVV3gYhP3WJihMQjgmP//rs9Pov8YD9SndiC83wjRDdUNBAVTmpgDAwEC/wNG+/8lMwD+/v7+/v7+/v7+/v7+/v7+/f7+/v7+/gX+/v7+/v7+/f78/v79/v79Av7+/v79if7+//3+/vz+/v7+/v7+A/7+//79/fz9A/4BAwL//v8CBP3+jqmta///A5D+MAWM/v1RcdYE/M7QrtH+/VFrLQQp/v/+/wT7j/8XAxssAgTTBCr9dXD/h0kN/xMnBdEDqQKQT3UDA/6oSXIv/6cwUgEErP6wb7DTVI1H/9DPDmyTsNI41hj/A/94//9uqMl4itY3khn75AAAKcpJREFUeNrNnQdcHMe9+LHcexKn9+SlvF7+ve6wM7vsbLu93eP2euHuOEDwkGgCgZAEwuqypEiWJTluce9xi0ucOHZc8156/6e89N57z//3m7mDA04GSTj2SB8k4Lj73q/PzG+GFmW5I+zacMn2PQ1fePpnd6xa9YWLvvjFz372nWKcdtpp55zz/3DgZ5+99dbzzz//zW972yv2fGjuhz5yzz3v7wqX/aIty3sYoNX+d9Ypj5z1sY8fPnzDDTfeeKPneeVicYLjcGDAP7Y1WQiCWCVd6unp6O7uHuw599wL3/LDP/72t//z5X9Xf7rtG5aJuAy8rhrZg2d980X3veO6YtHzJi3bMShjhJDk7BD/JSQeZyxrmkbETiBlb0f36tXdHT0jfQP5mesP7L/6m2cdlWh7NoQnjRduQH2Gdxzc//X3+T63gqGhIXfrxsi6LIvHSbPBGDNhGEYktTGxuTN2RTqdi2UyIFIcBQskfN19V0vEL3edFF7XdlTnx/Zf51OmqiqjIBQx1plL4OHjUqnE5kwuDSPWmdgYMU0mB4VR9d/x8dsQccOJ412mKD+7+utFh6qkrjlmSrws4jXji0s8fBBKT+BdAXh2KmJKcxAPMoHQ+cZ9tynKv58o3nZl1X7uDXjiOQUdQbOKvPvdNTzSHC9bx3tJYnMM8XKxzYlUxGjEgx9nzPD41wEwPCG8jyhXfYPn+/2kXuOTz2tGNgrpxZfCS83DAzpU7pyI8V8+3e/sD5VtJ4DXpVzFrZmqroPM5uGti9TxjqFcs0G5iHdF7tDmjY3CQ+8WP5tkN3n89O93HT9el/JgmZcJMhGTNcoG8NYtKT3JB56by12RA9NLCc+Iz+HBU8Jz6zov8o8plxw33gPKF6YtR9eZSpgBz0ziNb8UeOazSW8Wb+PWGp7QbV14oAYpPXzrepXzw8r2ZeGFOy6GIUX9YuWC1sEpR0+a1PyU0WjU5rM5Lr5ytkG7nbFcTnjGnOVJI8EfTuq66hQHf6S8d+7ld4SL8bo2hOGOuQh0DxC+Szm/u69/YMYxUpGdiUhkDm+dwMseG2/OdSVerHPzVhn14o3Sg1ig+uWbd/UcVi4GtjkFb9gBNDuaSO+CHxw8eP5DIVqeEv7NORWicssayqVjboQ1Ue4CsuQiPFCuxNvYYHoy88Hjqj6M4b7xP0NsRtm0fObgwYOfeShcJL3bbgvDO269ocgnikXuXPfoKqALlfvP9hxCrVjH6o6KZUhbjs+6xmLtSt9GPOBb14j3EsCrCU+Ed8wdkIU0TdcM7wIQ3nbl6YMHOC/C2HvgsaP3h7cdreN1KUevt35/TZGbR4LxvpFzL+3n3zgoguU5pUTC2lla3drakQ4shzKJh2EZxMfmB2aZVubhbZR4hzYnBN7so1WmRndPcJWotMrzR7ft2KNcdT2HDDA9PT0ww/cWr79monwVSrQFk8N9+fykZwV9pVIsYfPiTTdx59MhFHjnTGcziY2dHa0dOdfmtiiaILpGmvM1ZDXUruBD24sdAtNbZ5qQZ6vVqs+L19483dM7GjNUyL2MDhyFuPIDTh2Pi8S+ntJieWYm2I85FfA+Ef7Wmyl1r27tqRQsyzYoUVXDPBBepvxLIVJZF9mZK6UPWYYT3FVJ95Xg/eXzUHq4IouadYXNFlbSd7NofOAZbiaWuysfFDxQGhaFVpArdaxevboU2CZkckYMMvW0ohysmgPTZUztMDQCpRG39od7BN49yuud/9Xd2hOzDKwlDM4pMSLmH0C5dsTNJqzUUKfrGobBLTcG9VsHKBsHlJojI319fQA8np/qF+Na+c/MzAxUqt6ddxaLw74fja4XT2zYltsZiw1N2iZULQQMj0G+/FOo3FKNW9P4BV2DIbR/xPoWRsMWJfyvLT+1ulvTrqGqFCFsDiXKxnXmqm3nOKChlGFOpoyUIeogioxDJUkIUujoKfX13T0+BGK3oGgGTwT9rRdWD3bfVhs6lGLUOGJbVsowTINPBpmAAw1hIOxvhOHrksxnwIYPAwMHQNWybm5RdgDeA8q/BAOtaZupDIo4qMaMhOvAf399unJrNQv6M6kFIR8kW4DhlQHEcndmYkNDMRidLniPDe/IQdGrKoqgNmqCUGWBJ4dhowJ607GCA/iqqpPka5WriE5pm0ZlPQivRzSNusXTIHi0hMpDA0FrycKnYfzmTZtu3msGgUEjX/nb8PFqlhKwL0wazDCsQpCB8jxd6ujA4jwNQkMDhAFCB5eh+DDK5gZIURqTKGVRu7bbmUuXSumMawAefkt/R/hSnQCdkfX7L9w0UGbENED43L3zIeVdgHeON9jtgmLjdEAa1SajUFB5Nvl2mwAeA0KG7IgXxHCSg8aNmu3orcQKrph3UPQ6RNFq4mubGzoRWoP63rETmdwo4iWowFOZTv4WiiKtzaD9u8SrX1pNsiMg1sA6rOwB2+vPt1aoBuXhe1pb63wxh66LryuYcU7iQKji+6cC7y7Ek9Objt5SJVNwQbm8plpV8NUR63SIxwQet13Awx+TeHq1mjSMZFJro7S//uqDvs4MTaf54jNgexd5Pd020MU3tc4OL+Vm3cjWIGGWKaGi3hN4hZr0OqTwenoBrzAfjzwbnj2LZ0k8x2EOI0wjhj/36q9hcYPqJH/TQcB7lddaAX3HPzD3/dZNxItc4W09Y2jrX1UBjzTgofR66nilSlCTntMETwLqjXiWm6kgXoB4msBjrA0CNGt8+ZtJ3CC61ffKsCX8U361hV7zmobvD7KhT7mTuZHxnTurSVqz7jnpzeHlAM9qIr0G8dXxzDm80VxgMcRLcodRSzVUg72x4eV3gcqpTkvX3tHyTHG6x9TM+N6Gb7fmg/GUG1RGJnOugdLDp1KZ5RWCIXTd3lm82DHwZqML0ukiuACdxCsJPFXiQQ1oQXLj1rW7Gl7/Wp1xnaT7v9lyJu+pqCSbvLnhu/2RUil19s6dZ9OdO3mSilcE8dm15QmJ1y2Um1kCTwz0+zpeDONKrCDxCBiePqY5qj9pVgfnAAZ0YhF9KH91y6t4d0DUOLm0QbX2UKXzjLRhuWoqYSXZLJ4MfGJhAkbdc5viaQvwhOlF5vBsleiIB7MNCMpcdag50OAcRC+r+uT4/pbDvLugQXJuYN/kpSNbX+0ZRgpiMoewUscro/RyiNfRDI812F4zvEhqFs/lAk8FDyDw9Dupru7+33ME3VQvV9us8QMtN/BuS2Ok2t1gmdanzPQ0s0xLNeMQkVVd4nGrkIkF+VJJ4HUgXi7jQljm0nNZE89txEul7ATgjY5C0kA8giFfNyFB0yHw3YbA1urrZb+NA97pvAMcN15ttMy8URqBGTyzoaxFz9dm8WIWz3tBbw/GZTC9UhqqpcCzIScvkF4jniY9I5WwLYkHb8ohAs9hOpR8VLOGmNM6H4+38fyBlm81wWvNT75kyEpmTT1pgG8xUecIvMAY7Isz9A2EG+mb7oGSpZIPoExkGBsXx706nhFJQPVQw4PSGwsWwjjEj2wckiwtDs7H8wBv6EDLYafX0+DH5323Nb/VjPv9KcLsIuRLTYrPsQqe2ZFnqvdU79l9ffmpwLVLUH1kXAsKLcdEH2oWlkWhZGyNjcZcgYeOSyWexUmkPAwz6fK8l0c8v80q3Ndypl8KCMvOJVw5RgbAlfvM/rs5lApzeIGfMog2NOSVLrWDXDqXmZZ4YEUi7RN9QdirSY+aKbe3Nd0J5SjiuQJPJZTnzQCqgJsH5r86uEY/4E1e3XJmNZ0nanaeYc6OD+bv5pDVJB4xLCvw/LJKnJlS77Q3OjpayYz3AqMLkdXAYs8ywOKx0psX9kTSSFnjvYeEctM1PIgXtJy/ttnrDqrJfFR3+aktd1SH0oxk2UCzh7Vu6iv7RMqEwJzSClw+xKoeBJeSB2KoZPISD+0bpgoe5ChGGsjq0jNSJhvaCba3E/ByGctmAq/q5QebveylJJ7XNJc/0hK+zxuFcor1HwMPp7pzeIWCPe4UMhmIfV5lNJ3rDHpHKygMdQwcF/EwgamaTGayZobpIpilCgFIzDUAL7AgrsDXSbWQ726qNf03eV11r3uwRTnAR7GeKu5q+jYQrxb4BF5g530H8EafmomNVnKQQoYCKKkoxC3Am+D4UShTQ7cQ5TzaosrdlGNH7ATigWfIuEL8oLnSinr52jaaeFnYohz00wVCsk5TKb+nL3DUBjw3sAKuYdly7gCEv+7uEnUMzBiWjdLjXFSkaPY+RTOUjku5jTOgIwZK74ocSNsQeKoz1RSv20+CZ9jW16Dee6g6dJeqZWnTBw72TWHg01BHEGWsBExZPR0y2+jZXg8WLWkKaQPm0EMW5DXCJ4jAU4XFiQmG7wAbVNuGyVNzeFgFQSbl+elmrzoSZ+NEs/iZOJF8n5U2wPi8pu9jJM+hzJd4uB5UCKw8Kcdik9+xS+dizQIvaXPTCGD6jv7BangaSo4J5RKY2YBzUG4IvFwuk7AlHsSVpgGjP8n7ddW6DmZqH1I+7qctTc06r2nywF0jfRD4ZFaTeBkrz5yYYccy0zgXGnVs17YNowB44BbanPRAfnulZ6RAeMxUOU4jA8SrOy6dyL+nmcr8pLe7zbDuU7a3dCmrqkGAoeWDTeVcKtfiMpqKxKtSh7qxzLjA4wbgOaaHSwxyLoSVfx0Pf44ZYtHHsJjtovRi0nHRmMtN48oAYXmi2fxU5ZIWRQm/yiuOxrLFZj5+6UiZMhOtHcsf8I2MC9EDZ1yZPNQsT73aMiHhOtSbxNVZwMOJuCoWJNq03UJ6zEFgoxNKDFssCbm2o9bC3kCzeOGhbqn996ECnrtBOZMOueC7tJkdjIzM+PD2ZVZDPPCNMkHMzsLqjmnI7dOlu4KCXQbLqpcsEEawOtA1X8eSkzkQ+FKJzjEGygU8MD0DhcxUv6njjtB4vqobzq8ADZcfw/fxGIWqpZn4BkfyDgPbFpM1EVkCb4ZwKNw6h/ptHCJH2RjZcV1Ak3jSlahQNBHTICtGAc+aHIp1WsIzoFhr7hnXJp2bdJJy3qSEcn3vURqzSPPEtmvkbs5MVsODsB9kyuAboKb0uWZnLJZJ5AHP5jhXB9FR1JrAE7lWpg2I0uaRRAaMhKPxYSBCx0W8S5sIjyX7h9uovV+uUCldGFtAfGZT6wPXZSaVeBD40DdmGMTZymjJyuUEHuRcbhJcUtG4Q4RWxWyD0DaxEAQJxYy4O+HdJWwX6xuBB5mlqWd4SfODmmbwo7XlR1Dxo2NDlkrWZZuI71JwXSbx6pEFfKOMWbccQ7wA8SDySjxfPJBDwpjFI1Wsp2yfQDUPrpEBz4AUDNC0mWeA8Kb21oUn8LaB+AwUn7l3sInrBmA0NTwwnkKmUObEcnNQFLi4YzE5GhPGriKe74jIwjDT1vHaAc8wIOiYBnouPhgd3GDNPKO7mHTyOrH55bg7IFfmtyufoW5BJXaTukX6BpnFA98oe4TjMt3MS2BWWRn3bBvclmFBpflc1AA4PURblZNwsa6mUsCDrNEJojbxmyZp5hl5KKV8mFlerfzd7MbBtg3hASfGCY0srkqlb8hVX+EbqF3iwGy/d3yqp6MDam2sCUDvDgWNcbGgJ8MyeguubKHLmKpw3ATgQZQkuCjPrMU5Y4Qmy5DPDMhnXXP7GjuUZ7gVwITJ3Nu9uKYqs9qeH+IlEI9RK5MLeAmyRjpDbUxo3MaES30mIq7Eo1KGyGLCd2DiDNJL2FgUEhDp4lq0eyKZzRPd4N+u7WPVdoUuUR5zAktlbrZ/sW94ddeFmgUn0pbnM8sFQxp/qhem1NThiGeJqCwrPImnVgWeKURFhfTcnehGWBQ29Yy8+hWYAtX9Yg4v7Ao/bcccYtiLgh/UVLRmfCrIyCrkvCL4BrUz7lBvCeaskOklnsi5utgA1tDqVH8WDzyBgujB9kC3pgrKoMSZWmhJm2jSvrNNta87b0/X/B3J9yrhNVbAdNt0RhYY33TFgbwk1/hAAEHF42XCwczdAISXixkU9ygcKT0ipkG4vK63kSrmNPABKEhTCRV0m3BdND3Ag798oekN8qR5E4a8U2YbIGa3/C5WLuIw4yJWlncvnG9YUK3VliAdDmmWQ9LGvFboxbUwx8sX8GtiYV5kZ90XlZVaFRKnOAdPJRim3NjORF23pLxgnrGrSOL9UagFrp7bfp7bkbxcuYBnbMLchYXppX0BM4T4AI/ajt1pe8TnESuRSGMV6lSChM0dsbRf29CoqqLQE8UV5AeYhIP05L6LhXvX8ESMeAvMqJ8ki7vbWORAeE+z7ebtymE742hGIn7TAuPLQ7ZU5fK3A0qd5AEEEpBF3sGVCRuyqCPFiwUA5DR9/XpMZippq6VcgcdMxz6iohsxEClhC0xvQE06YHiR655saM1owIPy6vd2QHU7FZ//vqb7TGZTgWeamHZdj6vc9CppvjkDeEMZxFMFGsWYBpFYSE/FgkouYaRsYoKGI6pjyE4bSA6DCyIe9XSChtfVfLO+S2m5ziqoumXMj86XgvFZ6Jb4QlCrBJZVJhNeJpbG6jRhBxlIG3W8MSHDKpF4msQzDbFEZSeIM4tXnBdWoIBnngYR72Pz+oLm7YZvUD7H3UlCEiYdmR9a4uhvyGc4IL4EGB/fCXheYqdrG5MZ3McUNaGuOkTW8xglVVSujvuiFFKLsD8Opge+4tCk1yiCbg507brR6BaLOzEuVs4Ez4QZvWk2Sr5vPG7wmvgMEJ/LA5VC5ZebibhBfvwuDLWyG0LigfhwN0NsOaj4ZUi5BuiWqPA43I2kUHdNNYaVYjJejraZQPflZ2sU6VI+A3ya6mZ/090YWsDmwNdUVbpfAFFEdd1MbnyqNA7lVS1mY1WgcvmJSBuyLQwyDuIZBswNKb4N3NdMOo26LepIh9niy8/ex3K7cpUd2Bpkt4Zlg8G+ctbCRF7TbsKxHKipMrlYmSVFuFHFXiTuLlSZOoenibiHDRK4ikwTtC48J1neNE92HOhS+xf1Uy1qs9mAfBz55lbyd03n45bQLsRWbHSED4gHkoK6mdeXbtH2sE5hDXgoU1EXEC2VAAVLPCiX+wcbZcerusi04ZJdQK8APncB36V9LIW+K7Z7cV+Re8xKMAIT14RlWcUJjGa1rXaxnidmkjqVKscPmpqyDTMVEbp1OGuYVQOd7eumvb9JL1qTJqVLlG8LvkR2djdhsM8xLV9sm+KWsWWB8cHkCSa7Q0OBhz0atQ1cIpMuTsPgE1/0GiK4SgGMpmyxXAR4xN/USBfVzdT+cHu4rB6q9yt/tlxIb5/Kzu5SXlhmWG5KPChbbM9UtUQmg9MMRzS2GvWV+fqWbi26ELnAB0UDlAUpiQcTJq/mebs4aBbowGeX3eJ1iXLK9cBHUrN8g/1ofCIbCfHZntNmIB1Oyy2xqVGTXcPCaFubnO7iFjlMBFKyxRCEB8XNB2f3buOOCvHum8onwmV3oP1CafmrzbZKUuvq+W2ARaxqjQ+MD/Sr0wxMc1F82Bsh9+ZZjbO2Sy+qCBH4NAZ0KDxT6ra2ETBCdTbWrhn2x5Q9x9Mg90klfMtmS9WMyFdk+TziZD0JIcXHIbm4gIe9tLbxG4eXy+UJ0LFf31qbG9hxYUJKcxMRodsxzpNFGU/VJM5RI989Cg55XP17UJ7+0LWYbkSScu3ck9qtOwd3oXQF8cHUwfKmptA/xqic+szSSSPEoEypCbUNCA/xnLKfvFDuKieFS7/9FOVdx91euE35gZugGo3E92J83xSPeLPaNWw+aehGpjORCPKVoGAbtdjHGtsdaoYnuj+M1GY3Ih41xsusKjdtkwzmdvbp54Gyjrt3NNym3FJIGISl4iIAOqzgSDzQFBgf15ltTVUqGQx9tox7tSaeRZ3MIDy3E6IyRj2nzJO49b0XdE6A7g+K0nVCjcGvAAdBB478Ggusm+NWGburcXPRROclflDJxWK4KiFjsvCMeniZQxUbfls7O1PYscMo90zymtbBquhiMeyrlDfvOMG26tvBQdyUSiJZcnPrLmYEfFZ8KccqA1ouF7NMudeNwW+ut3aurEL1mpHNhzZHTBlVyslXtm7ChXkwu9cdPYbLLqsp/XIlPB8MkBhZcJD+Xxdq4gMlGUZiZ2csN3SEQoluo66F5tXFqhXCS3UeShgSr+yQXW/Uk3FNY/bpb1LuOZmW/vATyusLLnYqJV95afw7ID4qXBfLPjfmGqYNE+tE7fyBjH2L6cAx3EOdNeFxLz78xjYSR7N7FCvMkzsQcQkaoEHouq+A3wYgPirbFhzLNVgKaios52uee0w8FJ5wbXQMorXhfMm0X6TsObkTB7KCfvLTwMfWEZa1pnhV4I1BIcWYJYwveDY82YSRQMuTxUCZ6XoSneJ1f1ZesW0FjpNcrPy3P7op4ItwM5Cpg44ZAIwdR7hAKmr5WgNaU+FFNoPbUuTjnqMLrzG+23LsXu/jO4wT7lH+gHwRM/6dKe6j+BygE10ps3jGs+ClNqNqTXRbi+hxpHv7eUuZ3fLPCoX/qLwBAiDNkmxNfI5KsOdIiG8Wjy3GkwXs1kQE6ZgPMQ+74UCzTy5xjuS4jjJt2xOC/almPBnJF4X46h1bMSG9VOQY0hOWF9maEpYJfmFDvNOgQnmTsmMlT1pdrLR4LmVZPZnyUL0icwjxxYRyI8L4GGsMy7NRJZUyxW65Y3GGXTUG+OztK3oQDEqKg66F0614xJ4NLkYE5kNQ8iVSx8AT1UBETjCozw3wWlVT7dOVS8KVxQu3/R8ocsfAdOIw66C1pihULwxsqG2GV2/tEnQ4PUu24Y4Bv2rbBmWF8T4S8klA0rVq0uBi67bWkYdrVKlZz2ULhUdNqVmskcmWNlzC5E8oD6ww3irln2eGjhg0+dJnHMJrfNi2BXzYfluPe2yB8Jg4CCFUy8jHT9UZtgGepmz70orihcoX88G0cYSRrypf3MtFbqO1pjeorQSeuTCwyIld7WAan/B/p3wNClDVC7zHla6VxAuVZ/KRnrw5xtjBPcoFA1PSe6X9pWAIPHO+9NRGPIdPvSpULsD9l7FJc+9FUAytHN7Fyi3F0tkTYOPW08o/Ko/3zThV2caN9od8i/BUPGTUQNf/vZ8p28Lfm0dUQscmHl1mZFmu7T19/RmfmjCM79yqdIUX/4939nmz8sO2QZAe9tY3Ck+VVXzd8LzvfU65fIfyOXvjGDjHd//h2avQ4z4Aq3zh7J2piH1Q5KJtyuN3e1i71Pkg7CU6N5oNlsfqnluju/EUzBMblG9bJk295Ccra3tiYffgW/54VB7I6/rFf37n3WVea9M3MeaZGxMRPLyRFLtViCfWqmp0AdBdLk9d3n/16eeft0zZLR+vtnhUO28JkO8cKIN+a/YHfzd+fvNWPI6VlNtCiIc7p2LaPfW9U+r1SVfDx5XEU8JP7vnEbLDveq9y67hX54PotvVQ7ozPr2OCLklwj1Bu+mFIyb/h+3NAXduVTy6b7jjwFtQwv1BuHZiRfAxwNn7+jFcfikg8Et+6USxFajAr8Sfyp72ptr94/ONE8ZRwh/LEdF7woamZGztffcXWrJQZO2MdFE66DtWK4+Vf9V+2Xaz8pfGwiPnchfmJWb6tV7z65yYRuo1sjOPxTChE+cyFZypvDpXnAU95sXIKOEiNLxvpvGKricpNsnfjbjzBAi9/2inKhhOnOyk8jGQX/XRKLj6akc8f+nwkDngwKRZ0Y6DYW5VjLj4993hK+Avl/tPyuHbA1v38jJ9HpL/iIUNCnYkpEN2eUHn+8HCZQ/nnH0Mll92aO1THQ00Twr/3xEmKbgXwAOCsH8+An7q9vYcicXFCI8kiKaZ7N74YrPN5xtug3JKvcF01rHw6AMcVC94sERi6M1n+yfLTw3ODF4Z/c+Euj2nEDHq6KwbFblbIFW5g6qTc86PLPxI+r3hdym19XMdjpZHOnIjKKL0kww15cu1PzzpZ8Z2s9JTwx6pO+Hhfd2tHDEsC4RumO9JjEfX6UHl+pQeFyGc9VXUqHa2tHRXPwQPLept6xC2lDbX82DJL9ufQc8MnHy+PUbtztDdnOYY4oKRSI7XVoMVXhV3Pt+cqUFleNANhGcplN1VbB8KWK+rdqnxCef7xwj3hjRQ7G4OdIu5hxWJyRm847yQzxsrgQWD+Qt4wJiultCUObYBuLdvwWpa5CPVc44Xhkz/lKqS1MzaKei+JB9qdG5az+PkXwVOe/PGYari5WIrJ3XpjK/UPb7v9hYIXnj3G7FzHqOuIXT/qHqLOD18o0nuv8lBeJUasY9Sm4qIG6nZSekO4LXxB4N2+7YtlnVjp1b3WGNYEmrEzTYl3xwvENbqU03ydBT2tPS5XsZPfCJ6y9IlblNtfCHjhtvvzqm7Eult7ghqe2xHo/EfKl14IeA8oj+ehKEi3tvZkuIpdIoDXR6L5zyj/8PzjPaA80lfU1ckS4AUO4hEj0dFDtYE3hBvC5x3v9vC0EVWjMShZegp4TEQnY3bPakv3pl908tZ3snj/pBzs8XTVSa9ubR1xa3ipvtaAqCPeKc9zQbXjbcpVAz24VQG6bS1ZDjYEa9TIrx5X9f6Ra0LlxV3PF154+b8ryplT3SA8VuhBPDykiy2tRtDTRzW1O3/9M4pyycXPB17Xm+HDHY95PSWmqXQI8UYsiUdUK502SPKm1uBPTzyI07nwL40HOnvw1hv6CyOrLTzjVEDldhQcWjvhZQWUaLR70PJuPPxEqJzwlOME8T6i/OyHnlf2+lorMIukPJC2h6uOteZ/7Kmeau2zikXvxlvCE52xnRjexcpPri/DC4+39nBsbXSsSk9PxU2YtfU9cSpC0+j46gC754o3PH2ClfOJ4IX/pLR4Fi97+Z4RCzsxqWEXgs7Ozo31NRY8eIf/qkElX+bcmThd+eTlfwm8rsuwjFv1Iw9bzrwpSzR0qdjClem9QuIlWTYulvdwcZ4jHne8C+Cntj/cFT6XeJfVpHdLOT+Y94qoNzxnoqrMtGJPnZuTxTzJRkTHnkN0sEpx62d+oHjD/fKHH972HErv/qMveu2HXznFvfwwl6/si60zIxjP5To3ZhneRxU3hfjwPAmXoz/wizd++MNf+/YqeI4vPSd4O7Ypp37479esWRPtd50ZS9W19b6PN6GK3ofsuztzZ2wUK/NJEs/i7VkA5/j4fU03PN/xdu+LRte89lffVzY8N9J7zI/i8Pu6+z1PhTkj5Z53Z9G2DTOb3XjF6Bnr4nJ1NB6JxAmt+k6xf3zcNYnq5PnMeHFLdMu+6JrD4XMgvS8pq35XjEq8nsGBIDCEx1qxUk93T8/I3VNBfjzmRsSRLAaOK6KNO5SLJQym6TzwBrsBD8aW4oGjK78r9C7lcHEYn35N1K/QpKr6kBbwnofYKF4tkq4EnlXmY1TcWocttwhvbI3FrKpoWifVAd4eje6LbvGHv7Xi0vuSEp4+fK+U3nCFip5Q3H6EfJHu6OjBG0xMhKg3ZorLp/DiKpvJ/TWdeF57dAvod83wNSt+Y/DlyheKV66p4Y2Lg3sqxOWyZacSQS6dHipYkxafu9Ch3jUaB/PM5yehfGFef3t03z78+eHlT+KWjXfL8LCki67x8LSNqvKgD1u3dw32jJT6goQbi7m2KW9NUOsNBEOl7u6eGMx/Vb1YBDw0vuHhjyvvX2nPPXzlcLQmvqq8hwNsP+ir3XbX3dMXeF5/3rMdeVEbVH14iR4enOtMGHgLxfroFoHXPjx8QLlspdtsrgHPWCP4fC6XyRxuuTm8eKcnHbiFAMnkKbXaLTGi49ZwD8VcA73F3y08F41v+MGV3Q3fofzf4WJNdoAnfJNQ283glVm96Ri29WPDd/2mndotMeC8kc25mMXwC9zfUnuCYf/1yw3Ny8PrUh4rfgDAMC77iIdnv6FILudBux29OdeyOHZ9k0Y6cQzGhLSsiq84PmScNb9cg3jfevZrjI8Tb9tlyu+KH/B3793rR4GQy5ufmDgYUvS8GU9c9e2LUlmTYaV2SRFOPAwTHt+mAx64FSbF4eHXhivpGl1KyzXD+1S/6Pm7fdSuKo+MGFamMpoeCsQ9RXWra7h3Dx5iphIJA+MN3Qtga9B8t2z55b0PKuHK4V0MYSXartFCMFPc7ftrQMlqO97BWeUTd4LwLDwhqdZufJw3UL9UfBnMYt8WGO1r29ra11y1TONbpuf+ql1rV41KR8H31faGl58TFX62Vn5xrfjb1nS0a/DIdu2lysMriffS9vb2KC91DxVRfMLIQVG+GCAWdb26fv16EJDaPjuQQpv7RMNPQHjtf70FPvtPKxuWXwYvsd6qTFr+eik9ve0Exlr4o4kf/4+VxfsPeOtVcAl5Xdtwke/GwSegYJ6Ql/TDp74PIkQTXL9gCLtstALEC1cWD17B18TFJwMl13ULeHUcDNuybZtzW3w8YswftGHUjFHa57+taFIL/xp8sF2NiiMY46WU0/jChgMxz681BFF5y6Y47jnvZA6p89XxVlB65/0b2rwaxTh7UynFb+IomzHxQQyJpjYb9QNXhKoN0lu1cngh4qHjRds0Xa2knJsahDd7Qyu2qosTfUSdf9ZKq9+z6ws84RpbHlleUbA8vO9HMTZsAby2dtf0HDp/yNNKeM0dDKOmXTKfEDOwVC7ytZ+1cnhdyilb8C3v24d4kwY3m9DR6QBqUYotwkV10VE1cZC9AW/Ly+tz+pXAe7nQSLQd8NSCMWEu5lP5uLjGhMKs0qNkMd4C6Z26cniXKafuwxxQx+ML8ITpOQlTOAAePmBkkW5r0ls7h/fwCuJFMTEJvHbP4E10Wz/gpxYcQ1hfEzwms67Id19TPrSCeCJvRjWUnmc2wZuNInzcNAyyyPaIKF5qeEJ64YrhPay8VeR1iTdJj4kHsXe6bBiENHWNOp6oDt66YlkjfDj8MDxndD3grW1rtxbgzemWWnbgGUzcHUeaeC6bcw3tZeGyJmvLwHu/8rlhfMNRH9PSQrwGzdLAThnckPe0HdP2JN6aM5e1Hd2yjKD84hvXaCKnrRV4zF+QMdTZJAv1PUwtuL+IjzTEPQl7zeuVbSuAB/OMVxajgAfiW4DHFuAJnaYAb2I+njY/LEu84eIdy0gcyzjld8udAq+9fQ1W74DnNLLNo4PZhoHHlrT5etUW4+0b3vvoMpYyWpaOKm8oXhkVpXhU4PEFeLOCkx8d2zTn8BpnRURtwGv39x449i8lWTbeNiW8vji8Tzx/tE14LvNnr5NvEBu3MaepxLJMw9QW02kM8daulXhr28U62o6TxQuVh4rF4XYxrYnis6toe000m7eojhcmTRumwbTFdHOeW8fbe3Tpg35L4T2g3FK88kpwW8DbhylTnWB4NSudLz4yNmRCLiPOuZ5p0GbCW6jce+/lB5deylgKb4NyuHzllfDk7dq+doFnUYeyBbkMBp7KidiBNSe7BXh4Y/tcuazdu4afftKBpQtND/GE64qcNHmEmQsDsggpklnVmmkWvgjhaD7e7muWnnC0LLV8saqMeHIy3SaSbspUzdrBqob5hDrvGE79cPicav36VFLirV3zy+G9TyzpG0vg3aP8oFj87/eC3UFcaZfLFipUxAn5eyvs2i9UMcz5gbqm+AbzrM5OdNfKZ1kzPLz74JJt10vGvRu8D0guLPfkZc90p9uZvqIzgSeY6mRswZgXq/E6c3XtLJ5AXLvlyt1LR76WJcJKeM0H1sj1EU2s3oiy3KepoaEUlXcUHv9SxpYt+FRro8WlI1/LEou2q7w1WjQqAOsr81Xf5xOWuA3weOi0+oJQFOHao9H2fcWfnNzJ+ncpt3LIo6ofVQFP2rhcs6NswXJefR2qvXF9rb6kpq1d27iGFh0e9tfDV/d+9uTw3q/sV8VNne3R3f1XqjXx4W9MmOC4BqnOh1kwBNPatWJhaq2EXQuWpxWLa8TStMr2L2V8LUuUKx91xlBSuq7uRiNvbxeXPe1Mu+JaMe3419IAEOInqfIiVLUfPTm8LysfxUujHNuaKHtWbXhBrnd1KdeJK1Qytoht59lFoIWePH/JZX3Vx0XqMl6vcbJ425UDeA7O4VasY9wTvzoIxoQV4G3ihjFG61a4nDE7QVIDS9xyp9L7lJMMLLd93R9DPDdtm/ULf/CwvEkXyWXZg6Xk7cLrv3rbUgXz0nONR66+DvEqtmnOKm1Rxl3uECmPiV/Z8NJTX37ycw3M2eFt+7/rVlLmwuSgnqj0bOerb32k/uwnKT3xi0Jbrjr86QMH3jF//OvL/nVuNP5/ifHRF70cuT60jCW0/w+UlMFpLQTcFgAAAABJRU5ErkJggg=='
    };
    function lwTrophyHtml(posNum) {
      const kind = posNum === 1 ? 'gold' : posNum === 2 ? 'silver' : 'bronze';
      const label = posNum === 1 ? 'Gold trophy, 1st place' : posNum === 2 ? 'Silver trophy, 2nd place' : 'Bronze trophy, 3rd place';
      return `<img class="bv-lw-trophy bv-lw-trophy-${posNum}" src="${LW_TROPHY_PNG[kind]}" alt="${label}" title="#${posNum}" loading="eager" decoding="async">`;
    }
    function lwRankWinsHtml(name, extraCls) {
      const info = lwRankingInfo(name);
      const rank = info && info.rank ? '#' + info.rank : '--';
      const wins = info ? Number(info.wins || 0).toLocaleString('en-US') : '--';
      return `<span class="bv-lw-rankwins ${extraCls || ''}"><span class="bv-lw-rw-item"><span class="bv-lw-rw-lbl">RANKING =</span> <strong>${esc(rank)}</strong></span><span class="bv-lw-rw-sep">·</span><span class="bv-lw-rw-item"><span class="bv-lw-rw-lbl">WINS =</span> <strong>${esc(wins)}</strong></span></span>`;
    }

    function renderLastWinnerSpotlight() {
      if (!lastWinnerMount) return;
      const d = state.data || { totalRaces: 0, lastRace: null, races: [] };
      const lastRace = resolveCanonicalLatestRace(d);
      lastWinnerMount.classList.toggle('bv-is-fresh', Boolean(state.freshFlash));

      if (!lastRace) {
        lastWinnerMount.innerHTML = '<div class="bv-empty">Waiting for latest race result...</div>';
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

      const winnerSubHtml = `<span class="bv-lw-sub">${esc(hasNat ? prof.nationality : 'Unknown')}${hasCar ? ' · ' + esc(minifyCarName(prof.car) || prof.car) : ''}</span>`;
      const claimStackHtml = ''; // sem frame, nem quando Unknown

      const banAlertHtml = lastRace.banAlert && lastRace.banAlert.active
        ? `<div class="bv-ban-banner">⚠ ${esc(formatBanAlertMessage(lastRace.banAlert))}</div>`
        : '';

      const renderSpotlightRunner = (placeObj, posNum) => {
        const runnerBanned = Boolean(placeObj && (placeObj.banned || placeObj.censored || isBannedDriverName(placeObj.name)));
        const rName = runnerBanned ? '--' : ((placeObj && placeObj.name) || '--');
        const rTime = runnerBanned ? '--' : ((placeObj && placeObj.time) || '--');
        const rProf = (!runnerBanned && placeObj && placeObj.name) ? getDriverProfile(placeObj.name) : null;
        const rFlag = rProf && (rProf.nationality || rProf.countryCode)
          ? renderFlagBadgeHtml(rProf.nationality, rProf.countryCode)
          : '?';
        const rNat = rProf && rProf.nationality ? rProf.nationality : 'Unknown';
        const rCar = rProf && rProf.car ? minifyCarName(rProf.car) : 'Unknown';
        const hasRunnerProf = Boolean(rProf && (rProf.nationality || rProf.car));
        const makeSquareBox = (lbl, val, fullTitle, extraCls) => hasRunnerProf
          ? `<div class="bv-runner-sq is-claimed ${extraCls || ''}" title="${esc(fullTitle)}"><span class="bv-runner-sq-lbl">${lbl}</span><span class="bv-runner-sq-val">${esc(val)}</span></div>`
          : (placeObj && placeObj.name
              ? `<button type="button" class="bv-runner-sq is-unclaimed ${extraCls || ''}" data-claim-hover="${esc(placeObj.name)}" title="Claim profile"><span class="bv-runner-sq-lbl">${lbl}</span><span class="bv-runner-sq-val is-unk">${esc(val)}</span></button>`
              : `<div class="bv-runner-sq ${extraCls || ''}"><span class="bv-runner-sq-lbl">${lbl}</span><span class="bv-runner-sq-val">--</span></div>`);
        const winnerSec = lwParseTimeSec(lastRace.winnerTime);
        const runnerSec = lwParseTimeSec(rTime);
        const gapSec = (!runnerBanned && winnerSec != null && runnerSec != null) ? (runnerSec - winnerSec) : null;
        const gapHtml = gapSec != null && gapSec > 0 ? `<span class="bv-lw-gap" title="Gap to #1">+${gapSec.toFixed(2)}s</span>` : '';
        return `
          <div class="bv-lw-runner-card r${posNum}">
            ${flagBackdropHtml(rProf && rProf.nationality, rProf && rProf.countryCode)}
            <div class="bv-lw-runner-top">
              ${lwTrophyHtml(posNum)}
              <span class="bv-lw-name-stack">
                <span class="bv-lw-runner-name-row"><span class="bv-lw-runner-name bv-profile-clickable" data-player-profile="${esc(rName)}" tabindex="0" role="button" aria-label="Open ${esc(rName)} profile" title="${esc(rName)}">${esc(rName)}</span>${runnerBanned ? '' : verifiedSealHtml(rProf)}</span>
                <span class="bv-lw-sub">${esc(rNat)}${rProf && rProf.car ? ' · ' + esc(rCar) : ''}</span>
              </span>
            </div>
            ${runnerBanned ? '' : lwRankWinsHtml(rName, 'is-runner')}
            <span class="bv-lw-runner-time-stack"><span class="bv-lw-runner-time">${esc(rTime)}</span>${gapHtml}</span>
          </div>
        `;
      };

      const lwTrophyWatermark = '<svg class="bv-lw-rank1-trophy" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="rgba(255,215,0,0.22)" stroke="rgba(255,215,0,0.48)" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 5.5H4.5A1.5 1.5 0 0 0 3 7v1.2A3.8 3.8 0 0 0 6.8 12H7M17 5.5h2.5A1.5 1.5 0 0 1 21 7v1.2A3.8 3.8 0 0 1 17.2 12H17" fill="none" stroke="rgba(255,215,0,0.42)" stroke-width="1.5" stroke-linecap="round"/><path d="M12 14v4M8.5 20h7M10 18h4" fill="none" stroke="rgba(255,215,0,0.42)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

      lastWinnerMount.innerHTML = `
        <div class="bv-lw-inner">
          <div class="bv-lw-top-row">
            <div class="bv-lw-top-left-pair">
              <span class="bv-lw-live-badge">★ LAST WINNER</span>
              <div class="bv-sync-meta bv-lw-meta-card bv-lw-finished-card"><span class="bv-lw-meta-lbl">Finished:</span>${renderUtcTimeNode(raceMs, { seconds: true })}</div>
            </div>
            <div class="bv-lw-top-right">
              <span class="bv-lw-races-pill bv-lw-meta-card" title="Counted Race ID (#${esc(raceNum)})"><span class="bv-lw-meta-lbl">RACE NUMBER</span><strong>#${esc(raceNum)}</strong></span>
              <div class="bv-lw-top-actions">
                <button type="button" class="bv-replay-btn is-compact" data-replay-key="${esc(raceLookupKey)}">▶ VIEW REPLAY</button>
                <button type="button" class="bv-lw-full-btn" data-bv-scroll-grid="true">VIEW FULL RACE TABLE ↓</button>
              </div>
            </div>
          </div>
          ${banAlertHtml}
          <div class="bv-lw-main">
            <div class="bv-lw-left-col">
              ${flagBackdropHtml(prof && prof.nationality, prof && prof.countryCode)}
              <div class="bv-lw-header-split">
                <div class="bv-lw-winner-row">
                  <span class="bv-lw-rank1-trophy-wrap" aria-label="#1 Winner">${lwTrophyHtml(1)}</span>
                  <span class="bv-lw-name-stack">
                    <div id="bvLwWinnerName" class="bv-lw-name${(!isBannedDriverName(lastRace.winner) && lastRace.winner) ? ' bv-profile-clickable" data-player-profile="' + esc(lastRace.winner) + '" tabindex="0" role="button" aria-label="Open ' + esc(lastRace.winner) + ' profile' : ''}" title="${esc(isBannedDriverName(lastRace.winner) ? CENSORED_LABEL : (lastRace.winner || '--'))}"><span class="bv-lw-winner-name-text">${esc(isBannedDriverName(lastRace.winner) ? CENSORED_LABEL : (lastRace.winner || '--'))}</span>${isBannedDriverName(lastRace.winner) ? '' : verifiedSealHtml(prof)}</div>
                    ${winnerSubHtml}
                  </span>
                </div>
                ${claimStackHtml}
              </div>
              <div class="bv-lw-kpis">
                <div class="bv-lw-kpi">
                  <span class="bv-lw-kpi-label">Win Time</span>
                  <span class="bv-lw-kpi-val">${esc(lastRace.winnerTime || '--')}</span>
                </div>
                <div class="bv-lw-kpi is-rank">
                  <span class="bv-lw-kpi-label">Ranking =</span>
                  <span class="bv-lw-kpi-val">${esc((lwRankingInfo(lastRace.winner) || {}).rank ? '#' + lwRankingInfo(lastRace.winner).rank : '--')}</span>
                </div>
                <div class="bv-lw-kpi is-wins">
                  <span class="bv-lw-kpi-label">Wins =</span>
                  <span class="bv-lw-kpi-val">${esc(lwRankingInfo(lastRace.winner) ? Number(lwRankingInfo(lastRace.winner).wins || 0).toLocaleString('en-US') : '--')}</span>
                </div>
              </div>
              <div class="bv-lw-bounty-small">Race Bounty <strong>${esc(lastRace.winnerPrize || '$0')}</strong></div>
            </div>

            <div class="bv-lw-right-col">
              <div class="bv-lw-runners-stack">
                ${renderSpotlightRunner(secondPlace, 2)}
                ${renderSpotlightRunner(thirdPlace, 3)}
              </div>
              <div class="bv-lw-actions bv-lw-mobile-actions">
                <button type="button" class="bv-replay-btn is-compact" data-replay-key="${esc(raceLookupKey)}">▶ VIEW REPLAY</button>
                <button type="button" class="bv-lw-full-btn" data-bv-scroll-grid="true">VIEW FULL RACE TABLE ↓</button>
              </div>
            </div>
          </div>
        </div>
      `;

      wireClaimPopovers(lastWinnerMount);
      requestAnimationFrame(fitSpotlightDriverName);

      lastWinnerMount.querySelectorAll('[data-bv-scroll-grid]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!lastRaceCard) return;
          lastRaceCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          lastRaceCard.classList.remove('bv-is-fresh');
          void lastRaceCard.offsetWidth;
          lastRaceCard.classList.add('bv-is-fresh');
          setTimeout(() => lastRaceCard.classList.remove('bv-is-fresh'), 1200);
        });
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
      const top3 = (d.ranking || []).filter(p => p && p.winner && !isBannedDriverName(p.winner)).slice(0, 3);
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));

      const discordUrl = getDiscordServerUrl();
      podiumMount.innerHTML = top3.length
        ? `<div class="bv-podium-grid ${MOBILE_PODIUM_VERTICAL ? 'is-mob-vertical' : 'is-mob-horizontal'}">${top3.map(p => {
            const rCls = rankClass(p.rank);
            const pct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(0) : '0';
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
                    <span class="bv-wins-chip">${esc(p.wins)} WINS · ${esc(pct)}%</span>
                  </div>
                  <div class="bv-podium-driver-row">
                    <span class="bv-trophy-box" aria-hidden="true">${trophySvg(p.rank)}</span>
                    <div class="bv-podium-name-row">
                      <div class="bv-podium-name bv-profile-clickable" data-player-profile="${esc(p.winner)}" tabindex="0" role="button" aria-label="Open ${esc(p.winner)} profile" title="${esc(p.winner)}">${esc(p.winner)}</div>
                      <span class="bv-flag-slot bv-podium-flag" title="${esc((prof && prof.nationality) || 'Unknown nationality')}">${flagHtml}</span>
                    </div>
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
          byName.set(key, { rank: 0, winner: nickname, wins: 0, bestTime: '', lastAt: 0, totalPrize: '$0', totalPrizeValue: 0 });
        });
        const q = String(state.filter || '').trim().toLowerCase();
        const skullRows = Array.from(byName.values()).filter(p => !q || String(p.winner).toLowerCase().includes(q));
        skullRows.sort((a, b) => {
          const aSkulls = getSkullCounts(a.winner), bSkulls = getSkullCounts(b.winner);
          return (bSkulls.goldSkulls - aSkulls.goldSkulls) || (bSkulls.silverSkulls - aSkulls.silverSkulls) || (bSkulls.bronzeSkulls - aSkulls.bronzeSkulls) ||
            (Number(b.wins || 0) - Number(a.wins || 0)) || String(a.winner).localeCompare(String(b.winner));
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
          byName.set(key, { rank: 0, winner: nickname, wins: 0, bestTime: '', lastAt: 0, totalPrize: '$0', totalPrizeValue: 0 });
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
      const base = source.filter(p => {
        if (!q) return true;
        return String(p.winner).toLowerCase().includes(q);
      });
      const out = base.slice();
      if (state.sortBy === 'doom') {
        out.sort((a, b) => (getDoomSeasonWins(b) - getDoomSeasonWins(a)) || (Number(b.wins || 0) - Number(a.wins || 0)) || (Number(a.rank || 9999) - Number(b.rank || 9999)));
      } else if (state.sortBy === 'recent') {
        out.sort((a, b) => (Number(b.lastAt || 0) - Number(a.lastAt || 0)) || (Number(b.wins || 0) - Number(a.wins || 0)));
      } else if (state.sortBy === 'bestTime') {
        out.sort((a, b) => (parseRaceMs(a.bestTime) - parseRaceMs(b.bestTime)) || (Number(b.wins || 0) - Number(a.wins || 0)));
      } else {
        out.sort((a, b) => (Number(b.wins || 0) - Number(a.wins || 0)) || (Number(a.rank || 9999) - Number(b.rank || 9999)));
      }
      return out;
    }

    function getCanonicalRecentRaces(dataObj) {
      const d = dataObj || state.data || {};
      return mergeCanonicalFinalRaces([d.recentRaces, d.races, state.archiveRaces, d.lastRace ? [d.lastRace] : []]);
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
      const t = String(text || '');
      if (!t.startsWith('$')) return esc(t);
      return '<span class="bv-bounty-sign" style="' + bountyGradientStyle(ratio) + '">$</span>' + esc(t.slice(1));
    }
    function bountyValueOf(p) {
      if (!p) return 0;
      if (state.sortBy === 'skulls') return Number(getSkullCounts(p.winner).totalBountyValue || 0);
      return Number(p.totalPrizeValue || String(p.totalPrize || '').replace(/[^0-9.-]/g, '') || 0);
    }

    function buildRankTrophyHtml(rank, compact) {
      const r = Number(rank || 0);
      const cls = r === 1 ? 'is-gold-diamond' : (r === 2 ? 'is-silver' : (r === 3 ? 'is-bronze' : 'is-silhouette'));
      const szCls = compact ? ' is-compact' : '';
      const label = r === 1 ? '#1 Gold Diamond Trophy' : (r === 2 ? '#2 Silver Trophy' : (r === 3 ? '#3 Bronze Trophy' : 'Driver Trophy Silhouette'));
      if (r >= 4) {
        return `<span class="bv-win-trophy ${cls}${szCls}" title="${esc(label)}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4h10v2.5h2.5v2.2c0 2-1.4 3.6-3.4 3.9A4.8 4.8 0 0 1 13 15.8V18h3v2H8v-2h3v-2.2a4.8 4.8 0 0 1-3.1-3.2C5.9 12.3 4.5 10.7 4.5 8.7V6.5H7V4Zm0 4H6v.7c0 1.1.7 2 1.7 2.3A7 7 0 0 1 7 8Zm10 0a7 7 0 0 1-.7 3c1-.3 1.7-1.2 1.7-2.3V8h-1Z" fill="currentColor" stroke="#535c73" stroke-width="0.9"/></svg></span>`;
      }
      const gradId = (r === 1 ? 'bvTrGold' : (r === 2 ? 'bvTrSilv' : 'bvTrBrnz')) + (compact ? 'M' : 'D');
      const stops = r === 1
        ? '<stop offset="0%" stop-color="#fff4b0"/><stop offset="48%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>'
        : (r === 2
          ? '<stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#64748b"/>'
          : '<stop offset="0%" stop-color="#fed7aa"/><stop offset="50%" stop-color="#d97706"/><stop offset="100%" stop-color="#7c2d12"/>');
      const diamondSvg = r === 1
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

    function getDoomSeasonWins(p) {
      if (!p) return 0;
      if (p.doomSeasonWins != null && Number.isFinite(Number(p.doomSeasonWins))) {
        return Math.max(0, Number(p.doomSeasonWins));
      }
      const meta = getDoomCycleMeta();
      return meta.cycleNum === 1 ? Math.max(0, Number(p.wins || 0)) : 0;
    }

    function renderDoomTableSparks(doomPct, ratio) {
      const count = ratio <= 0 ? 0 : Math.min(14, Math.round(2 + Math.pow(ratio, 0.9) * 12));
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
      const d = state.data || { totalRaces: 0, ranking: [] };
      const allRanking = d.ranking || [];
      const doomSortMode = state.sortBy === 'doom';
      const recentMode = state.sortBy === 'recent';
      const skullsMode = state.sortBy === 'skulls';
      const streaksMode = state.sortBy === 'streaks';
      const carsMode = state.sortBy === 'cars';
      const totalRacesCount = Math.max(0, Number(d.totalRaces || 0));
      const doomCycleMeta = getDoomCycleMeta(d);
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
          : 'TOTAL RANKING <span class="hud-header-accent">//</span> BAYVIEW WINNERS';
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
          <th class="bv-th-car-holder">RECORD HOLDER</th>`;
      } else if (rankingHeadRow && recentMode) {
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">RACE #</th><th class="bv-th-flag">FLAG</th><th>WINNER</th>
          <th class="bv-th-car">CAR</th><th class="bv-th-recent-time">BEST TIME</th>
          <th class="bv-th-recent-time">DIFF</th><th class="bv-th-recent-time">WIN TIME</th><th class="bv-th-lastwin">FINISHED (<span data-time-zone-heading>${esc(getSelectedTimeZone().tag)}</span>)</th>
          <th class="bv-th-bounty">BOUNTY</th><th class="bv-report-th">REPORT</th>`;
      } else if (rankingHeadRow) {
        rankingHeadRow.innerHTML = `
          <th class="bv-th-pos">POS</th><th class="bv-th-flag">FLAG</th><th class="bv-th-driver">DRIVER</th>
          <th class="bv-th-car">CAR</th>
${streaksMode
            ? '<th class="bv-th-streak">CURRENT STREAK</th><th class="bv-th-streak">BEST STREAK</th><th class="bv-th-lastwin">LAST WIN</th>'
            : skullsMode
            ? '<th class="bv-th-skull is-gold">GOLD <span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span></th><th class="bv-th-skull is-silver">SILVER <span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span></th><th class="bv-th-skull is-bronze">BRONZE <span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span></th><th class="bv-th-besttime">BEST TIME</th><th class="bv-th-bounty">BOUNTY</th>'
            : '<th class="bv-th-wins" title="General Lifetime Wins">WINS</th><th class="bv-th-doom" title="DOOM Season Wins in 10,000-race cycle (target: 777)">DOOM</th><th class="bv-th-winpct">WIN %</th><th class="bv-th-besttime">BEST TIME</th><th class="bv-th-lastwin">LAST WIN</th><th class="bv-th-bounty">BOUNTY</th>'}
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
      const top3DoomProbSet = (!skullsMode && !streaksMode && !carsMode && !recentMode) ? getTop3DoomProbSet(d) : new Set();
      if (rankingTbody) {
        rankingTbody.innerHTML = pageRows.length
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
                  ? `<div class="bv-car-holder-cell">${holderFlag ? `<span class="bv-flag-sq" title="${esc(holderNat)}">${holderFlag}</span>` : ''}<button type="button" class="bv-driver-name-only" data-player-profile="${esc(holder)}" title="Open ${esc(holder)} profile">${esc(holder)}</button></div>`
                  : '--';
                return `<tr class="${rCls}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${badgeCls}">${esc('#' + r)}</span></td>
                  <td class="bv-table-prof-td bv-td-car"><span class="bv-table-car-val bv-cars-tab-name" title="${esc(c.car)}">${esc(minifyCarName(c.car) || c.car)}</span></td>
                  <td>
                    <div class="bv-win-bar-wrap">
                      <span class="bv-mono">${esc(c.wins)}</span>
                      <span class="bv-win-bar-track"><span class="bv-win-bar-fill" style="width:${widthPct}%"></span></span>
                    </div>
                  </td>
                  <td class="bv-mono bv-td-winpct">${esc(Number(c.winSharePct || 0).toFixed(1) + '%')}</td>
                  <td class="bv-mono">${esc(Number(c.driverCount || 0))}</td>
                  <td class="bv-mono">${esc(Number(c.winsPerDriver || 0).toFixed(2))}</td>
                  <td class="bv-mono bv-time-cell bv-td-besttime">${formatRaceTimeHtml(c.bestTime)}</td>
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
                  ? `<span class="bv-flag-sq" title="${esc(prof.nationality || 'Driver Flag')}">${flagBadge}</span>`
                  : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(winner)}" title="Claim nationality &amp; car">?</button>`;
                const natTdHtml = prof && prof.nationality
                  ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>`
                  : buildTableUnknownClaimHtml(winner);
                const carTdHtml = prof && prof.car
                  ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>`
                  : buildTableUnknownClaimHtml(winner);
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
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(winner)}" title="Open ${esc(winner)} profile">${esc(winner)}</button>${verifiedSealHtml(prof)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car">${carTdHtml}</td>
                  <td class="bv-mono bv-td-recent-time bv-time-cell">${formatRaceTimeHtml(bestTime)}</td>
                  <td class="bv-mono bv-recent-diff bv-td-recent-time bv-time-cell ${diffClass}">${esc(diffText)}</td>
                  <td class="bv-mono bv-td-recent-time bv-time-cell">${esc(formatRaceTime(race.winnerTime))}</td>
                  <td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false, tabularClock: true })}</td>
                  <td class="bv-prize">${esc(formatMoney(race.winnerPrize || '$0'))}</td>
                  <td class="bv-report-td"><button type="button" class="bv-report-btn" data-report-driver="${esc(winner)}" data-report-race-id="${esc(raceId)}" data-report-race-num="${esc(reportRaceNum)}" title="Report ${esc(winner)}" aria-label="Report ${esc(winner)}">${reportIconSvg}</button></td>
                </tr>`;
              }
              if (streaksMode) {
                const streak = getStreakCounts(p.winner);
                const rank = Number(p.rank || 0);
                const prof = getDriverProfile(p.winner);
                const flagBadge = prof && (prof.nationality || prof.countryCode) ? renderFlagBadgeHtml(prof.nationality, prof.countryCode) : '';
                const flagCellHtml = flagBadge ? `<span class="bv-flag-sq" title="${esc(prof.nationality || 'Driver Flag')}">${flagBadge}</span>` : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
                const natTdHtml = prof && prof.nationality ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>` : buildTableUnknownClaimHtml(p.winner);
                const carTdHtml = prof && prof.car ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>` : buildTableUnknownClaimHtml(p.winner);
                const raceId = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
                const raceNum = streak.lastWinRaceNumber || p.lastRaceNumber || totalRacesCount || 1;
                const currentLabel = `${streak.currentStreak} ${streak.currentStreak === 1 ? 'WIN' : 'WINS'}`;
                const bestLabel = `${streak.bestStreak} ${streak.bestStreak === 1 ? 'WIN' : 'WINS'}`;
                const natSub = (prof && prof.nationality) ? esc(prof.nationality) : 'Unknown';
                return `<tr class="${rank <= 3 ? 'bv-row-' + rank : ''}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${rankClass(rank)}">${esc('#' + rank)}</span></td>
                  <td class="bv-td-flag">${flagCellHtml}</td>
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>${verifiedSealHtml(prof)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car">${carTdHtml}</td>
                  <td class="bv-mono bv-streak-current ${streak.currentStreak ? 'is-active' : ''}">${esc(currentLabel)}</td>
                  <td class="bv-mono bv-streak-best">${esc(bestLabel)}<small>#${esc(streak.recordStartRaceNumber || '—')}–#${esc(streak.recordEndRaceNumber || '—')}</small></td>
                  <td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(streak.lastWinAt, { seconds: false, tabularClock: true })}</td>
                  <td class="bv-report-td"><button type="button" class="bv-report-btn" data-report-driver="${esc(p.winner)}" data-report-race-id="${esc(raceId)}" data-report-race-num="${esc(raceNum)}" title="Report ${esc(p.winner)}" aria-label="Report ${esc(p.winner)}">${reportIconSvg}</button></td>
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
              const doomSparksHtml = renderDoomTableSparks(doomFillW, doomRatio);
              const showDoomSkull = top3DoomProbSet.has(String(p.winner || '').trim().toLowerCase());
              const sharePct = totalRacesCount > 0 ? ((Number(p.wins || 0) / totalRacesCount) * 100).toFixed(1) + '%' : '--';
              const skullCounts = getSkullCounts(p.winner);
              const prof = getDriverProfile(p.winner);
              const flagBadge = prof && (prof.nationality || prof.countryCode)
                ? renderFlagBadgeHtml(prof.nationality, prof.countryCode)
                : '';
              const flagCellHtml = flagBadge
                ? `<span class="bv-flag-sq" title="${esc(prof.nationality || 'Driver Flag')}">${flagBadge}</span>`
                : `<button type="button" class="bv-flag-sq is-unk" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
              const natTdHtml = (prof && prof.nationality)
                ? `<span class="bv-table-nat-val" title="${esc(prof.nationality)}">${esc(minifyCountryName(prof.nationality, prof.countryCode))}</span>`
                : buildTableUnknownClaimHtml(p.winner);
              const carTdHtml = (prof && prof.car)
                ? `<span class="bv-table-car-val" title="${esc(prof.car)}">${esc(minifyCarName(prof.car) || prof.car)}</span>`
                : buildTableUnknownClaimHtml(p.winner);
              const rIdStr = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
              const rNum = p.lastRaceNumber || totalRacesCount || 1;
              const natSub = (prof && prof.nationality) ? esc(prof.nationality) : 'Unknown';
              return `
                <tr class="${rCls}">
                  <td class="bv-td-pos"><span class="bv-rank-badge ${badgeCls}">${esc('#' + r)}</span></td>
                  <td class="bv-td-flag">${flagCellHtml}</td>
                  <td class="bv-driver-cell"><div class="bv-driver-stack"><span class="bv-driver-name-row"><button type="button" class="bv-driver-name-only" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>${verifiedSealHtml(prof)}</span><span class="bv-driver-nat-sub">${natSub}</span></div></td>
                  <td class="bv-table-prof-td bv-td-car">${carTdHtml}</td>
                  ${!skullsMode && !streaksMode ? `<td class="bv-td-wins">
                    <div class="bv-win-trophy-wrap">
                      <span class="bv-mono">${esc(p.wins)}</span>
                      ${buildRankTrophyHtml(r, false)}
                    </div>
                  </td>
                  <td class="bv-td-doom">
                    <div class="bv-doom-cell tier-${doomTier}${showDoomSkull ? ' has-doom-skull' : ''}" style="--doom-prox:${doomRatio.toFixed(3)}" title="${esc(doomWins)} / ${doomCycleMeta.triggerWins} DOOM Season wins (Cycle #${doomCycleMeta.cycleNum}: 10,000 races)">
                      <div class="bv-doom-top-row">
                        <span class="bv-mono bv-doom-val">${esc(doomWins)}</span>
                        <span class="bv-doom-icon-slot">${showDoomSkull ? buildTableDoomSkullHtml('sm') : buildDoomTrophyHtml(doomRatio)}</span>
                      </div>
                      <span class="bv-doom-cell-track">
                        <span class="bv-doom-cell-sparks" aria-hidden="true">${doomSparksHtml}</span>
                        <span class="bv-doom-cell-fill" style="width:${doomFillW.toFixed(1)}%"></span>
                      </span>
                    </div>
                  </td>` : ''}
                  ${skullsMode ? `<td class="bv-skull-cell is-gold"><span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.goldSkulls))}</td><td class="bv-skull-cell is-silver"><span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.silverSkulls))}</td><td class="bv-skull-cell is-bronze"><span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.bronzeSkulls))}</td>` : ''}
                  ${!skullsMode && !streaksMode ? `<td class="bv-mono bv-td-winpct">${esc(sharePct)}</td>` : ''}
${!streaksMode ? `                  <td class="bv-mono bv-time-cell bv-td-besttime">${formatRaceTimeHtml(p.bestTime)}</td>` : ''}
                  ${!skullsMode && !streaksMode ? `<td class="bv-mono bv-td-lastwin">${renderUtcTimeNode(p.lastAt, { seconds: false, tabularClock: true })}</td>` : ''}
                  <td class="bv-prize bv-bounty-val">${bountyHtml(skullsMode ? formatMoney(skullCounts.totalBountyValue || skullCounts.totalBounty) : formatMoney(p.totalPrizeValue || p.totalPrize), bountyValueOf(p) / maxBountyValue)}</td>
                  <td class="bv-report-td">
                    <button type="button" class="bv-report-btn" data-report-driver="${esc(p.winner)}" data-report-race-id="${esc(rIdStr)}" data-report-race-num="${esc(rNum)}" title="Report ${esc(p.winner)}" aria-label="Report ${esc(p.winner)}">${reportIconSvg}</button>
                  </td>
                </tr>
              `;
            }).join('')
          : `<tr><td colspan="${carsMode ? 8 : 11}" class="bv-empty">${carsMode ? 'No cars match this filter.' : 'No drivers match this filter.'}</td></tr>`;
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
            recentMode ? '<span>BEST</span><span>DIFF</span><span>WIN</span>' : skullsMode ? '<span class="is-gold">GOLD <span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span></span><span class="is-silver">SILVER <span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span></span><span class="is-bronze">BRONZE <span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span></span>' : '<span>ALL</span><span>DOOM</span>',
            recentMode ? '<span>FIN.</span><span>PRIZE</span>' : '<span>BEST</span><span>BOUNTY</span><span></span>'].join('');
        mobileCardsEl.innerHTML = pageRows.length
          ? `<div class="bv-mob-rank-table${carsMode ? ' is-cars' : (recentMode ? ' is-recent' : (streaksMode ? ' is-streaks' : (skullsMode ? ' is-skulls' : ' is-overall-dual')))}">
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
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc('#' + r)}</span></span>
                    <span class="bv-mob-car-col"><span class="bv-mob-car" title="${esc(c.car)}">${esc(minifyCarName(c.car) || c.car)}</span></span>
                    <span class="bv-mob-wins bv-mono">${esc(c.wins)}</span>
                    <span class="bv-mono">${esc(Number(c.winSharePct || 0).toFixed(1) + '%')}</span>
                    <span class="bv-mono">${esc(Number(c.driverCount || 0))}</span>
                    <span class="bv-mono">${esc(Number(c.winsPerDriver || 0).toFixed(2))}</span>
                    <span class="bv-mob-time bv-mono">${esc(c.bestTime || '--')}</span>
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
                    ? renderFlagBadgeHtml(prof.nationality, prof.countryCode)
                    : `<button type="button" class="bv-mob-unk-dot" data-claim-hover="${esc(winner)}" title="Claim nationality &amp; car">?</button>`;
                  const shortCar = prof && prof.car ? minifyCarName(prof.car) : '';
                  const carCellHtml = shortCar
                    ? `<span class="bv-mob-car" title="${esc(prof.car)}">${esc(shortCar)}</span>`
                    : `<button type="button" class="bv-mob-unk-car" data-claim-hover="${esc(winner)}">?</button>`;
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
                    <span class="bv-mob-time bv-mono">${esc(bestTime)}</span>
                    <span class="bv-mono bv-recent-diff ${diffClass}">${esc(diffText)}</span>
                    <span class="bv-mob-wins bv-mono">${esc(race.winnerTime || '--')}</span><span class="bv-mob-time bv-mono">${timeText}</span>
                    <span class="bv-mob-prize bv-prize">${esc(formatCompactMoney(String(race.winnerPrize || '').replace(/[^0-9.-]/g, '')))}</span>
                    <span class="bv-mob-rep"><button type="button" class="bv-report-btn is-mini" data-report-driver="${esc(winner)}" data-report-race-id="${esc(raceId)}" data-report-race-num="${esc(reportRaceNum)}" aria-label="Report ${esc(winner)}">${reportIconSvg}</button></span>
                  </div>`;
                }
                if (streaksMode) {
                  const streak = getStreakCounts(p.winner);
                  const rCls = rankClass(Number(p.rank || 0));
                  return `<div class="bv-mob-rank-row ${rCls}">
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc('#' + Number(p.rank || 0))}</span></span>
                    <button type="button" class="bv-mob-driver bv-player-profile-trigger" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>
                    <span class="bv-mono bv-streak-current ${streak.currentStreak ? 'is-active' : ''}">${esc(streak.currentStreak)}</span>
                    <span class="bv-mono bv-streak-best">${esc(streak.bestStreak)}</span>
                    <span class="bv-mono bv-mob-streak-last">${renderUtcTimeNode(streak.lastWinAt, { seconds: false })}</span>
                  </div>`;
                }
                const r = Number(p.rank || 0);
                const rCls = rankClass(r);
                const prof = getDriverProfile(p.winner);
                const flagDotHtml = prof && (prof.nationality || prof.countryCode)
                  ? renderFlagBadgeHtml(prof.nationality, prof.countryCode)
                  : `<button type="button" class="bv-mob-unk-dot" data-claim-hover="${esc(p.winner || '')}" title="Claim nationality &amp; car">?</button>`;
                const shortCar = (prof && prof.car) ? minifyCarName(prof.car) : '';
                const carCellHtml = shortCar
                  ? `<span class="bv-mob-car" title="${esc(prof.car)}">${esc(shortCar)}</span>`
                  : `<button type="button" class="bv-mob-unk-car" data-claim-hover="${esc(p.winner || '')}">?</button>`;
                const compactPrize = formatCompactMoney(p.totalPrizeValue);
                const skullCounts = getSkullCounts(p.winner);
                const mDoomWins = getDoomSeasonWins(p);
                const mDoomRatio = Math.max(0, Math.min(1, mDoomWins / doomCycleMeta.triggerWins));
                const showMobDoomSkull = top3DoomProbSet.has(String(p.winner || '').trim().toLowerCase());
                const rIdStr = p.lastRaceId || (d.lastRace && d.lastRace.id) || '';
                const rNum = p.lastRaceNumber || totalRacesCount || 1;
                return `
                  <div class="bv-mob-rank-row ${rCls}">
                    <span class="bv-mob-pos"><span class="bv-rank-badge ${rCls}">${esc('#' + r)}</span></span>
                    <span class="bv-mob-nat">${flagDotHtml}</span>
                    <button type="button" class="bv-mob-driver bv-player-profile-trigger" data-player-profile="${esc(p.winner)}" title="Open ${esc(p.winner)} profile">${esc(p.winner)}</button>
                    <span class="bv-mob-car-col">${carCellHtml}</span>
                    ${skullsMode ? `<span class="bv-mob-skull is-gold"><span class="bv-skull-emoji is-gold" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.goldSkulls))}</span><span class="bv-mob-skull is-silver"><span class="bv-skull-emoji is-silver" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.silverSkulls))}</span><span class="bv-mob-skull is-bronze"><span class="bv-skull-emoji is-bronze" aria-hidden="true">💀</span> ${esc(displaySkullCount(skullCounts.bronzeSkulls))}</span>` : `<span class="bv-mob-wins bv-mono">${esc(p.wins)}${buildRankTrophyHtml(r, true)}</span><span class="bv-mob-doom bv-mono" style="--doom-prox:${mDoomRatio.toFixed(3)}"><em>${esc(mDoomWins)}</em>${showMobDoomSkull ? buildTableDoomSkullHtml('xs') : ''}</span>`}
                    <span class="bv-mob-time bv-mono">${formatRaceTimeHtml(p.bestTime)}</span>
                    <span class="bv-mob-prize bv-prize bv-bounty-val" title="${esc(skullsMode ? skullCounts.totalBounty : (p.totalPrize || compactPrize))}">${bountyHtml(skullsMode ? formatCompactMoney(skullCounts.totalBountyValue) : compactPrize, bountyValueOf(p) / maxBountyValue)}</span>
                    <span class="bv-mob-rep"><button type="button" class="bv-report-btn is-mini" data-report-driver="${esc(p.winner)}" data-report-race-id="${esc(rIdStr)}" data-report-race-num="${esc(rNum)}" aria-label="Report ${esc(p.winner)}">${reportIconSvg}</button></span>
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
        const lastNum = (lastRace && lastRace.raceNumber) || totalRacesCount || 1;
        const lastKey = registerRaceLookup(lastRace, lastNum);
        const lastBanHtml = (lastRace && lastRace.banAlert && lastRace.banAlert.active)
          ? `<div class="bv-ban-banner" style="margin:10px 14px 0;">⚠ ${esc(formatBanAlertMessage(lastRace.banAlert))}</div>`
          : '';
        lastRaceBody.innerHTML = lastRace
          ? `
            ${lastBanHtml}
            <div class="bv-last-meta">
              <div class="bv-last-winner-call">
                <span class="bv-last-race-id">RACE #${esc(lastNum)}</span>
                <button type="button" class="bv-replay-btn is-sm" data-replay-key="${esc(lastKey)}">▶ VIEW REPLAY</button>
                <span class="bv-rank-badge bv-rank-1">WINNER</span>
                <span class="bv-race-winner">${esc(lastRace.winner || '--')}</span>
                <span class="bv-mono">${esc(lastRace.winnerTime || '--')}</span>
                <span class="bv-prize bv-last-meta-prize">${esc(lastRace.winnerPrize || '$0')}</span>
              </div>
              <div class="bv-race-head-actions">
                <span class="bv-sync-meta">${esc(lastRace.totalRows || (lastRace.players ? lastRace.players.length : 0))} drivers</span>
              </div>
            </div>
            ${renderPlayersGrid(lastRace.players, 0, getDriverProfile)}
          `
          : '<div class="bv-empty">No race grid data yet.</div>';
      }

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
                  <td class="bv-race-num"><span>#${esc(num)}</span>${banBadge}</td>
                  <td class="bv-race-clock">${renderUtcTimeNode(race.finishedAt || race.updatedAt, { seconds: false })}</td>
                  <td class="bv-race-drv-count">${esc(race.totalRows || rPlayers.length)}</td>
                  <td><span class="bv-race-winner">${winFlag}<span class="bv-race-win-name bv-profile-clickable" data-player-profile="${esc(race.winner || '')}" tabindex="0" role="button" aria-label="Open ${esc(race.winner || 'winner')} profile">${esc(race.winner || '--')}</span>${winMedals}</span></td>
                  <td class="bv-race-win-time">${esc(race.winnerTime || '--')}</td>
                  <td class="bv-prize bv-race-bounty">${esc(race.winnerPrize || '$0')}</td>
                  <td class="bv-race-col-p2">${renderMiniRunner(p2, 2) || '<span class="bv-race-place-empty">—</span>'}</td>
                  <td class="bv-race-col-p3">${renderMiniRunner(p3, 3) || '<span class="bv-race-place-empty">—</span>'}</td>
                  <td class="bv-race-head-actions">
                    <button type="button" class="bv-replay-btn is-sm" data-replay-key="${esc(lookupKey)}">▶ REPLAY</button>
                    <button type="button" class="bv-race-expand-btn" data-race-toggle="${esc(rId)}" aria-expanded="${isOpen ? 'true' : 'false'}">${isOpen ? '▲ LESS' : 'MORE'}</button>
                  </td>
                </tr>
                ${isOpen ? `<tr class="bv-race-detail-row"><td colspan="9">${raceBanBox}${renderPlayersGrid(race.players, 20, getDriverProfile, Boolean(race.banAlert && race.banAlert.active))}</td></tr>` : ''}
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
      window.WotanBayviewProfilePopup.open(profileTarget.getAttribute('data-player-profile') || '');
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
        window.WotanBayviewProfilePopup.open(profileBtn.getAttribute('data-player-profile') || '');
        return;
      }
      const claimBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-open]') : null;
      if (claimBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        openClaimProfileModal(claimBtn.getAttribute('data-claim-open') || '');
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
      const unkBtn = ev.target && ev.target.closest ? ev.target.closest('[data-claim-hover]') : null;
      if (unkBtn) {
        showFloatClaimPopover(unkBtn, unkBtn.getAttribute('data-claim-hover') || '');
      }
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
    bindCollapse(rankingCollapseToggle, rankingBody, rankingCard, 'rankingCollapsed', 'Total Ranking');
    bindCollapse(lastRaceCollapseToggle, lastRaceBody, lastRaceCard, 'lastRaceCollapsed', 'Latest Race Grid');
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
      refreshSkullRanking();
      window.setInterval(refreshSkullRanking, 5 * 60 * 1000);
      refreshStreakRanking();
      window.setInterval(refreshStreakRanking, 30 * 1000);
      refreshCarRanking();
      window.setInterval(refreshCarRanking, 30 * 1000);
      createLiveFeedClient(
        (rawPayload, source, timerPayload, serverNowMs) => {
          if (Number.isFinite(Number(serverNowMs)) && Number(serverNowMs) > 0) {
            state.serverClockOffsetMs = Number(serverNowMs) - Date.now();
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
  
      setInterval(updateRaceTimers, 250);
      renderAllDataViews();
      fetchClaimedProfiles();
      fetchArchiveFallback();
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

      const badgeEl = hero.querySelector('.hero-badge');
      if (badgeEl) {
        badgeEl.classList.add('bv-live-badge');
        badgeEl.removeAttribute('hidden');
        badgeEl.innerHTML = '<span class="dot"></span><span>BAYVIEW // LIVE SCOREBOARD</span>';
      }
      const subEl = hero.querySelector('.hero-sub');
      if (subEl) {
        subEl.removeAttribute('hidden');
        subEl.classList.add('bv-hero-timer-sub');
        subEl.innerHTML = `
          <div id="bvHeroTimerFrame" class="bv-hero-timer-frame" aria-live="polite">
            <span id="bvNextRacePill" class="bv-hero-timer-slot is-idle" title="Time until next Bayview Highway race starts (live)">
              <span class="bv-hero-timer-lbl">STATUS :</span>
              <strong id="bvNextRaceVal" class="bv-hero-timer-val">STANDBY</strong>
            </span>
            <span class="bv-hero-timer-sep" aria-hidden="true">|</span>
            <span id="bvRaceRunningPill" class="bv-hero-timer-slot is-idle" title="Positive elapsed timer after start; negative closing countdown once 1st place finishes">
              <span id="bvRaceRunningLabel" class="bv-hero-timer-lbl">RACE RUNNING</span>
              <strong id="bvRaceRunningVal" class="bv-hero-timer-val">READY</strong>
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
              <div class="hero-badge bv-live-badge"><span class="dot"></span><span>BAYVIEW // LIVE SCOREBOARD</span></div>
              <div class="hero-sub portal-page-tagline bv-hero-timer-sub">
                <div id="bvHeroTimerFrame" class="bv-hero-timer-frame" aria-live="polite">
                  <span id="bvNextRacePill" class="bv-hero-timer-slot is-idle">
                    <span class="bv-hero-timer-lbl">STATUS :</span>
                    <strong id="bvNextRaceVal" class="bv-hero-timer-val">STANDBY</strong>
                  </span>
                  <span class="bv-hero-timer-sep" aria-hidden="true">|</span>
                  <span id="bvRaceRunningPill" class="bv-hero-timer-slot is-idle">
                    <span id="bvRaceRunningLabel" class="bv-hero-timer-lbl">RACE RUNNING</span>
                    <strong id="bvRaceRunningVal" class="bv-hero-timer-val">READY</strong>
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

  function initFloatingTableHeader() {
    let floatBox = document.getElementById('bvFloatingThead');
    if (!floatBox) {
      floatBox = document.createElement('div');
      floatBox.id = 'bvFloatingThead';
      floatBox.innerHTML = '<table class="bv-table"><thead></thead></table>';
      document.body.appendChild(floatBox);
    }
    let lastHeadHtml = '';
    const sync = () => {
      const wrap = document.querySelector('.bv-table-wrap');
      const table = wrap && wrap.querySelector('.bv-table');
      const thead = table && table.querySelector('thead');
      if (!wrap || !table || !thead) { floatBox.style.display = 'none'; return; }
      const navEl = document.querySelector('.top-nav');
      const navBottom = navEl ? Math.max(0, Math.round(navEl.getBoundingClientRect().bottom)) : 0;
      const wrapRect = wrap.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      const headRect = thead.getBoundingClientRect();
      const show = wrapRect.width > 0 && headRect.height > 0 && headRect.top < navBottom && tableRect.bottom > (navBottom + headRect.height + 20);
      if (!show) { floatBox.style.display = 'none'; return; }
      const floatTable = floatBox.querySelector('table');
      const floatHead = floatBox.querySelector('thead');
      if (lastHeadHtml !== thead.innerHTML) {
        lastHeadHtml = thead.innerHTML;
        floatHead.innerHTML = lastHeadHtml;
      }
      const origThs = Array.from(thead.querySelectorAll('th'));
      const cloneThs = Array.from(floatHead.querySelectorAll('th'));
      origThs.forEach((th, idx) => {
        if (cloneThs[idx]) {
          const w = th.getBoundingClientRect().width;
          cloneThs[idx].style.width = w + 'px';
          cloneThs[idx].style.minWidth = w + 'px';
          cloneThs[idx].style.maxWidth = w + 'px';
          cloneThs[idx].onclick = () => th.click();
        }
      });
      floatTable.style.width = tableRect.width + 'px';
      floatTable.style.transform = `translateX(-${wrap.scrollLeft}px)`;
      floatBox.style.top = navBottom + 'px';
      floatBox.style.left = wrapRect.left + 'px';
      floatBox.style.width = wrapRect.width + 'px';
      floatBox.style.display = 'block';
    };
    window.__bvSyncFloatingThead = sync;
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    document.addEventListener('scroll', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('bv-table-wrap')) sync();
    }, true);
  }

  if (document.body && (document.body.dataset.liveRoute === 'bayview-live' || document.body.dataset.page === 'bayview-live')) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { enhancePortalPage(); initFloatingTableHeader(); });
    } else {
      enhancePortalPage();
      initFloatingTableHeader();
    }
  }
})();
