/* wotan-profiles-search
   Server-side nickname search for https://www.wotanrace.org/bv/profiles/
   The 13k-driver index stays on the server: a visitor downloads only the
   matches (<=30, ~2 KB) instead of the whole index (~301 KB before).
   Index refresh is append-style: kept in isolate memory for 5 min, then
   revalidated by ETag (304 = zero body download); the full body is fetched
   only when a source actually changed, once per period/colo, never per
   visitor or per search. Zero KV/DO/D1 writes, zero database scans.
   Anti-abuse (prof3, approved 2026-12-28): per IP, per isolate (soft
   limit, not a global wall) — /search 30/min + 240/hour, /driver
   60/hour; exceeding starts a 15 min cooldown, a repeat offence
   within 24h extends it to 1h. Every valid request counts, including
   edge-cache hits, because the goal is slowing scraping and protecting
   the worker quota, not secrecy. Normal typing (5-15 searches/min,
   300ms debounce, client-side result cache) stays well under it. */
'use strict';

const INDEX_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/drivers/index.json';
const OVERALL_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
const CLAIMED_URL = 'https://www.wotanrace.org/data/driver_profiles.json';
const EXCOMM_URL = 'https://www.wotanrace.org/data/excommunicado.json';
const ALLOWED_ORIGINS = new Set(['https://www.wotanrace.org', 'https://wotanrace.org']);
const MIN_CHARS = 2;
const MAX_RESULTS = 30;
const STATE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_TTL_S = 120;
const SEARCH_PER_MIN = 30;
const SEARCH_PER_HOUR = 240;
const DRIVER_PER_HOUR = 60;
const COOLDOWN_FIRST_MS = 15 * 60 * 1000;
const COOLDOWN_REPEAT_MS = 60 * 60 * 1000;
const STRIKE_MEMORY_MS = 24 * 60 * 60 * 1000;
const MAX_RATE_ENTRIES = 10000;

/* Same second lock as bv/profiles (prof1): banned/excommunicado drivers
   never appear here; the 3 DOOMBOT-table drivers stay exclusive to it. */
const BLOCKED = new Set([
  'krawella', 'mista__nugz', 'dom_tore', 'dom_t0re', 'your_doom_t0re',
  'your_d00m_tore', 'sonofagun', 'zorayz', 'drakkarus', 'mad_killa',
  'madkilla', 'tulipsniper', 'ezragebait'
]);

const norm = v => String(v || '').trim().toLowerCase();

let state = null;      // merged, compact, in-memory
let statePromise = null;
const rateEntries = new Map(); // ip -> {search:[ts], driver:[ts], strikes, lastStrikeAt, cooldownUntil, lastSeen}

function isBlocked(name, excomm) {
  const raw = String(name || '').trim();
  const lower = raw.toLowerCase();
  if (!lower || BLOCKED.has(lower)) return true;
  if (/\[BANNED\]/i.test(raw) || raw.includes('████')) return true;
  if (!excomm) return false;
  for (const nk of (excomm.nicknames || [])) {
    if (String(nk || '').trim().toLowerCase() === lower) return true;
  }
  const flat = lower.replace(/[^a-z0-9]+/g, '');
  for (const rule of (excomm.rules || [])) {
    if (!rule || typeof rule !== 'object') continue;
    if (Array.isArray(rule.exact) && rule.exact.some(ex => String(ex || '').trim().toLowerCase() === lower)) return true;
    if (Array.isArray(rule.required_groups) && rule.required_groups.length) {
      const allOk = rule.required_groups.every(grp => Array.isArray(grp) && grp.some(tok => {
        const t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        return t && flat.includes(t);
      }));
      if (allOk) return true;
    }
    if (Array.isArray(rule.compound_pairs) && rule.compound_pairs.some(pair => Array.isArray(pair) && pair.length >= 2 && pair.every(tok => {
      const t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
      return t && flat.includes(t);
    }))) return true;
  }
  return false;
}

async function fetchConditional(url, etag) {
  const headers = { 'accept': 'application/json' };
  if (etag) headers['if-none-match'] = etag;
  const res = await fetch(url, { headers, cf: { cacheEverything: false, cacheTtl: 0 } });
  if (res.status === 304) return { unchanged: true, etag: etag || res.headers.get('etag') || '' };
  if (!res.ok) throw new Error(url + ' HTTP ' + res.status);
  return { unchanged: false, etag: res.headers.get('etag') || '', data: await res.json() };
}

function buildState(parts, etags, prev) {
  const idx = parts.index || (prev && prev.rawIndex);
  const overall = parts.overall || (prev && prev.rawOverall);
  const claimed = parts.claimed || (prev && prev.rawClaimed);
  const excomm = parts.excomm || (prev && prev.rawExcomm) || { rules: [], nicknames: [] };
  const drivers = [];
  const byKey = new Map();
  for (const d of ((idx && idx.drivers) || [])) {
    if (!d || !d.nickname || isBlocked(d.nickname, excomm)) continue;
    const row = { nickname: String(d.nickname), slug: String(d.slug || ''), key: norm(d.nickname) };
    drivers.push(row);
    if (!byKey.has(row.key)) byKey.set(row.key, row);
  }
  const rankingByKey = new Map();
  for (const r of ((overall && overall.ranking) || [])) {
    if (!r || !r.winner || isBlocked(r.winner, excomm)) continue;
    rankingByKey.set(norm(r.winner), r);
  }
  const claimedByKey = new Map();
  const profiles = claimed && claimed.profiles && typeof claimed.profiles === 'object' ? claimed.profiles : {};
  for (const k of Object.keys(profiles)) claimedByKey.set(norm(k), profiles[k]);
  return {
    loadedAt: Date.now(),
    etags,
    rawIndex: idx, rawOverall: overall, rawClaimed: claimed, rawExcomm: excomm,
    drivers, byKey, rankingByKey, claimedByKey, excomm,
    indexed: drivers.length,
    updatedAt: (idx && idx.updatedAt) || null,
    meta: {
      totalRaces: Number((overall && overall.totalRaces) || 0),
      doomCycleSize: Number((overall && overall.doomCycleSize) || 10000),
      doomTriggerWins: Number((overall && overall.doomTriggerWins) || 777),
      doomCycleNumber: Number((overall && overall.doomCycleNumber) || 1),
      doomCycleStartRace: Number((overall && overall.doomCycleStartRace) || 1),
      doomCycleEndRace: Number((overall && overall.doomCycleEndRace) || 10000)
    }
  };
}

async function loadState() {
  if (state && Date.now() - state.loadedAt < STATE_TTL_MS) return { state, source: 'memory' };
  if (statePromise) return statePromise;
  statePromise = (async () => {
    const prev = state;
    const et = (prev && prev.etags) || {};
    try {
      const [a, b, c, d] = await Promise.all([
        fetchConditional(INDEX_URL, et.index),
        fetchConditional(OVERALL_URL, et.overall),
        fetchConditional(CLAIMED_URL, et.claimed),
        fetchConditional(EXCOMM_URL, et.excomm)
      ]);
      const anyDownload = [a, b, c, d].some(x => !x.unchanged);
      state = buildState(
        { index: a.data, overall: b.data, claimed: c.data, excomm: d.data },
        { index: a.etag, overall: b.etag, claimed: c.etag, excomm: d.etag },
        prev
      );
      return { state, source: anyDownload ? 'download' : 'etag-304' };
    } catch (err) {
      if (prev) { // serve stale rather than fail; retry in 60s
        prev.loadedAt = Date.now() - STATE_TTL_MS + 60000;
        return { state: prev, source: 'stale' };
      }
      throw err;
    } finally {
      statePromise = null;
    }
  })();
  return statePromise;
}

function cardProfile(p) {
  if (!p) return null;
  return {
    nationality: p.nationality || '',
    countryCode: p.countryCode || '',
    car: p.car || ''
  };
}

function searchDrivers(st, q) {
  const matches = [];
  for (const d of st.drivers) {
    const at = d.key.indexOf(q);
    if (at === -1) continue;
    const row = st.rankingByKey.get(d.key);
    matches.push({
      nickname: d.nickname,
      slug: d.slug,
      score: d.key === q ? 0 : (at === 0 ? 1 : 2),
      wins: row ? Number(row.wins || 0) : 0,
      rank: row ? Number(row.rank || 0) : 0,
      profile: cardProfile(st.claimedByKey.get(d.key))
    });
  }
  matches.sort((x, y) => x.score - y.score || y.wins - x.wins || x.nickname.localeCompare(y.nickname));
  return {
    ok: true,
    total: matches.length,
    indexed: st.indexed,
    results: matches.slice(0, MAX_RESULTS).map(({ score, ...rest }) => rest)
  };
}

function driverDetail(st, nick) {
  const key = norm(nick);
  if (isBlocked(nick, st.excomm)) return { status: 200, body: { ok: true, found: false, banned: true } };
  const d = st.byKey.get(key);
  if (!d) return { status: 404, body: { ok: false, found: false, banned: false } };
  const ranking = st.rankingByKey.get(key) || null;
  return {
    status: 200,
    body: {
      ok: true,
      found: true,
      banned: false,
      indexed: st.indexed,
      meta: st.meta,
      driver: {
        nickname: d.nickname,
        slug: d.slug,
        rank: ranking ? Number(ranking.rank || 0) : 0,
        wins: ranking ? Number(ranking.wins || 0) : 0,
        ranking,
        profile: st.claimedByKey.get(key) || null
      }
    }
  };
}

function corsHeaders(origin) {
  const h = { 'vary': 'Origin' };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    h['access-control-allow-origin'] = origin;
    h['access-control-allow-methods'] = 'GET, OPTIONS';
    h['access-control-allow-headers'] = 'Content-Type';
    h['access-control-max-age'] = '86400';
  }
  return h;
}

function jsonResponse(body, status, origin, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, corsHeaders(origin), extra || {})
  });
}

function pruneWindow(list, now, spanMs) {
  let i = 0;
  while (i < list.length && now - list[i] >= spanMs) i++;
  if (i) list.splice(0, i);
}

function sweepRateEntries(now) {
  for (const [ip, e] of rateEntries) {
    if (e.cooldownUntil <= now && now - e.lastSeen >= 60 * 60 * 1000) rateEntries.delete(ip);
  }
  // Hard cap so a flood of distinct IPs cannot grow isolate memory
  // without bound: evict least-recently-seen entries (Map order).
  while (rateEntries.size >= MAX_RATE_ENTRIES) {
    const oldest = rateEntries.keys().next().value;
    if (oldest === undefined) break;
    rateEntries.delete(oldest);
  }
}

/* Returns null when the request may proceed, or {retryAfterSec} when it
   must be answered 429. Requests during cooldown neither count nor
   extend it, and do not add a new strike. */
function checkRateLimit(request, isSearch, now) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  let e = rateEntries.get(ip);
  if (!e) {
    if (rateEntries.size >= MAX_RATE_ENTRIES) sweepRateEntries(now);
    e = { search: [], driver: [], strikes: 0, lastStrikeAt: 0, cooldownUntil: 0, lastSeen: now };
    rateEntries.set(ip, e);
  } else {
    rateEntries.delete(ip); // refresh LRU position
    rateEntries.set(ip, e);
  }
  e.lastSeen = now;
  if (e.cooldownUntil > now) {
    return { retryAfterSec: Math.max(1, Math.ceil((e.cooldownUntil - now) / 1000)) };
  }
  pruneWindow(e.search, now, 60 * 60 * 1000);
  pruneWindow(e.driver, now, 60 * 60 * 1000);
  let over = false;
  if (isSearch) {
    const lastMinute = e.search.filter(ts => now - ts < 60 * 1000).length;
    over = lastMinute >= SEARCH_PER_MIN || e.search.length >= SEARCH_PER_HOUR;
    if (!over) e.search.push(now);
  } else {
    over = e.driver.length >= DRIVER_PER_HOUR;
    if (!over) e.driver.push(now);
  }
  if (!over) return null;
  if (now - e.lastStrikeAt >= STRIKE_MEMORY_MS) e.strikes = 0;
  e.strikes += 1;
  e.lastStrikeAt = now;
  const cooldownMs = e.strikes >= 2 ? COOLDOWN_REPEAT_MS : COOLDOWN_FIRST_MS;
  e.cooldownUntil = now + cooldownMs;
  return { retryAfterSec: Math.ceil(cooldownMs / 1000) };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'GET') return jsonResponse({ ok: false, error: 'method not allowed' }, 405, origin);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return jsonResponse({ ok: false, error: 'origin not allowed' }, 403, origin);
    if (url.pathname === '/' || url.pathname === '/health') {
      try {
        const { state: st, source } = await loadState();
        return jsonResponse({ ok: true, service: 'wotan-profiles-search', indexed: st.indexed, updatedAt: st.updatedAt }, 200, origin, { 'x-index-source': source, 'cache-control': 'no-store' });
      } catch (_) {
        return jsonResponse({ ok: false, error: 'index unavailable' }, 502, origin);
      }
    }
    if (url.pathname !== '/search' && url.pathname !== '/driver') {
      return jsonResponse({ ok: false, error: 'not found' }, 404, origin);
    }
    const isSearch = url.pathname === '/search';
    const term = String(url.searchParams.get(isSearch ? 'q' : 'nick') || '').trim();
    if (isSearch && term.length < MIN_CHARS) {
      return jsonResponse({ ok: false, error: 'q must have at least ' + MIN_CHARS + ' characters' }, 400, origin);
    }
    if (!term || term.length > 64) return jsonResponse({ ok: false, error: 'invalid term' }, 400, origin);

    const limited = checkRateLimit(request, isSearch, Date.now());
    if (limited) {
      return jsonResponse(
        { ok: false, error: 'rate_limited', retryAfterSec: limited.retryAfterSec },
        429, origin,
        { 'retry-after': String(limited.retryAfterSec), 'cache-control': 'no-store' }
      );
    }

    // Edge cache per normalized term (+origin, since CORS headers vary).
    const cache = caches.default;
    const cacheKey = new Request(url.origin + url.pathname + '?t=' + encodeURIComponent(norm(term)) + '&o=' + encodeURIComponent(origin));
    const hit = await cache.match(cacheKey);
    if (hit) {
      const res = new Response(hit.body, hit);
      res.headers.set('x-cache', 'HIT');
      return res;
    }

    let out;
    try {
      const { state: st, source } = await loadState();
      if (isSearch) {
        out = { status: 200, body: searchDrivers(st, norm(term)), source };
      } else {
        const detail = driverDetail(st, term);
        out = { status: detail.status, body: detail.body, source };
      }
    } catch (_) {
      return jsonResponse({ ok: false, error: 'index unavailable' }, 502, origin, { 'cache-control': 'no-store' });
    }
    const res = jsonResponse(out.body, out.status, origin, {
      'cache-control': 'public, max-age=' + SEARCH_CACHE_TTL_S,
      'x-cache': 'MISS',
      'x-index-source': out.source
    });
    if (out.status === 200) ctx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }
};
