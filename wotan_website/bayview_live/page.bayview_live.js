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
    return isVerifiedDriver(prof)
      ? '<svg class="bv-verified-seal" viewBox="0 0 24 24" role="img" aria-label="Verified"><title>Verified — registered on the site + Discord member</title><path d="M12.00 0.80C12.97 0.80 13.81 2.70 14.90 3.06C16.00 3.42 17.80 2.37 18.58 2.94C19.37 3.51 18.93 5.54 19.60 6.47C20.28 7.41 22.35 7.62 22.65 8.54C22.95 9.46 21.40 10.85 21.40 12.00C21.40 13.15 22.95 14.54 22.65 15.46C22.35 16.38 20.28 16.59 19.60 17.53C18.93 18.46 19.37 20.49 18.58 21.06C17.80 21.63 16.00 20.58 14.90 20.94C13.81 21.30 12.97 23.20 12.00 23.20C11.03 23.20 10.19 21.30 9.10 20.94C8.00 20.58 6.20 21.63 5.42 21.06C4.63 20.49 5.07 18.46 4.40 17.53C3.72 16.59 1.65 16.38 1.35 15.46C1.05 14.54 2.60 13.15 2.60 12.00C2.60 10.85 1.05 9.46 1.35 8.54C1.65 7.62 3.72 7.41 4.40 6.47C5.07 5.54 4.63 3.51 5.42 2.94C6.20 2.37 8.00 3.42 9.10 3.06C10.19 2.70 11.03 0.80 12.00 0.80Z" fill="#2f80ff"/><path d="M10.6 15.6 7.4 12.4l-1.5 1.5 4.7 4.7 8.5-8.5-1.5-1.5Z" fill="#fff"/></svg>'
      : '';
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
        return `
          <div class="bv-lw-runner-card r${posNum}">
            ${flagBackdropHtml(rProf && rProf.nationality, rProf && rProf.countryCode)}
            <div class="bv-lw-runner-top">
              <span class="bv-rank-badge bv-rank-${posNum}">#${posNum}</span>
              <span class="bv-lw-name-stack">
                <span class="bv-lw-runner-name bv-profile-clickable" data-player-profile="${esc(rName)}" tabindex="0" role="button" aria-label="Open ${esc(rName)} profile" title="${esc(rName)}">${esc(rName)}</span>
                <span class="bv-lw-sub">${esc(rNat)}${rProf && rProf.car ? ' · ' + esc(rCar) : ''}</span>
              </span>
            </div>
            ${'' /* sem frame, nem quando Unknown */}
            <span class="bv-lw-runner-time">${esc(rTime)}</span>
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
                  <span class="bv-lw-rank1-sq" aria-label="#1 Winner">${lwTrophyWatermark}<span class="bv-lw-rank1-num">#1</span></span>
                  <span class="bv-lw-name-stack">
                    <div id="bvLwWinnerName" class="bv-lw-name${(!isBannedDriverName(lastRace.winner) && lastRace.winner) ? ' bv-profile-clickable" data-player-profile="' + esc(lastRace.winner) + '" tabindex="0" role="button" aria-label="Open ' + esc(lastRace.winner) + ' profile' : ''}" title="${esc(isBannedDriverName(lastRace.winner) ? CENSORED_LABEL : (lastRace.winner || '--'))}">${esc(isBannedDriverName(lastRace.winner) ? CENSORED_LABEL : (lastRace.winner || '--'))}</div>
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
                <div class="bv-lw-kpi">
                  <span class="bv-lw-kpi-label">Race Bounty</span>
                  <span class="bv-lw-kpi-val bounty">${esc(lastRace.winnerPrize || '$0')}</span>
                </div>
              </div>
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
