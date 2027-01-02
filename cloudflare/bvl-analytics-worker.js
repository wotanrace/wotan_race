// wotan-bvl-analytics (bvl1 2027-01-01; bvl2 fix; bvl3 fix 2027-01-01 20:xx)
// bvl3: owner printed the BVL admin tab at 20:38 with KPIs "—" and
// "Timeout de 20s esperando o servidor de contadores". Root cause, measured:
// admin verification called the heavy Apps Script getPageAnalytics action
// (4-6s even for an invalid token from outside; heavier for a valid admin,
// it reads the analytics sheets) with a 12s timeout PLUS one retry = up to
// 24s, past the front's 20s abort. Worse: a verify timeout was cached as
// "not admin" for 30min (poisoning the owner's token hash), the front
// retried the same read 3x and auto-refresh added more, and every popup
// open by a logged-in player also triggered an Apps Script verify on the
// write path -- a stampede against the slowest leg.
// bvl3 simplifies to the owner's literal model and removes the bottleneck:
//   * each tracked driver/profile (and achievement) gets a stable NUMERIC
//     user id (autoincrement, never reused) + a boolean `tracked` flag +
//     an opens counter; existing rows are migrated in place, counters kept;
//   * every open records its SOURCE (where the popup was opened, e.g.
//     bayview_live) in a per-source counter, shown in the admin table;
//   * admin verification: ONE Apps Script attempt (no retry), single-flight
//     per token hash, definitive verdicts cached (admin 60min, non-admin
//     30min, hash only -- never the raw token), timeouts/errors are
//     "unknown" (503 retryable) and are NEVER cached as non-admin;
//   * the write path never calls Apps Script: admin exclusion on write is
//     the client opt-out plus the server-side cached-admin check;
//   * poisoned non-admin cache rows from bvl2 are cleared once on upgrade.
// Owner order (unchanged): track Bayview Live driver-popup opens +
// achievement opens (count + visible screen time + source), shown in admin
// tabs "bvl" and "live_ach" WITHOUT contaminating STATUS & ACESSOS.
// Separate store on purpose: nothing here writes to PageAnalytics sheets.
//
// Routes:
//   POST /track|/open    anonymous write {kind:'profile'|'ach', key, label,
//                        deltaMs, eventId, source?, tracked?, sessionToken?}
//                        -> 202-style {ok:true}. Deduped by eventId.
//   POST /report|/summary {sessionToken} -> admin only, aggregates.
//   GET  /health -> {ok:true, version:'bvl4'} only, no data.
//
// Storage: one Durable Object (sqlite) so increments are atomic.
const VERSION = 'bvl4';
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec';
const ALLOWED_ORIGINS = new Set(['https://www.wotanrace.org', 'https://wotanrace.org']);
const MAX_DELTA_MS = 30 * 60 * 1000; // per open cycle cap
const ADMIN_CACHE_MS = 6 * 60 * 60 * 1000; // bvl4: 6h, verify fora do caminho critico
const NONADMIN_CACHE_MS = 30 * 60 * 1000;
const SEEN_TTL_MS = 60 * 60 * 1000;
// bvl4: a leitura NUNCA espera a verificacao lenta. O summary responde em
// no maximo VERIFY_DEADLINE_MS (503 retryable classificado) enquanto a
// verificacao Apps Script continua atras (ate VERIFY_TIMEOUT_MS) e grava o
// veredito no cache; a proxima leitura (retry automatico do front) pega o
// cache e responde na hora. Antes: verify 15s no caminho critico + front
// 20s neutro + 20s legacy em serie = timeout mudo na tela do dono.
const VERIFY_DEADLINE_MS = 4000;
const VERIFY_TIMEOUT_MS = 30000;

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) }
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verify a session token is the site admin using the EXISTING admin-only
// Apps Script action. Returns true/false for a definitive verdict, or null
// when the check itself failed (timeout, network, 5xx, non-JSON): unknown
// must never be cached or reported as "not admin" (that was the bvl2 bug
// that poisoned the owner's token for 30min). One attempt only: the bvl2
// retry doubled a 12s hang to 24s, past the front's 20s abort.
async function verifyAdminViaAppsScript(sessionToken) {
  let res;
  try {
    res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'getPageAnalytics', sessionToken }),
      redirect: 'follow',
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS)
    });
  } catch (_) {
    return null;
  }
  if (!res.ok) return null;
  let data;
  try { data = await res.json(); } catch (_) { return null; }
  if (!data || typeof data !== 'object') return null;
  if (data.ok === true && Array.isArray(data.pages)) return true;
  if (data.ok === false) return false; // definitive: authRequired/adminRequired
  return null;
}

function sanitizeTrack(body) {
  const kind = String((body && body.kind) || '');
  if (kind !== 'profile' && kind !== 'ach') return null;
  let key = String((body && body.key) || '').trim().toLowerCase();
  let label = String((body && body.label) || '').trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 64);
  if (kind === 'ach') {
    if (!/^[a-z0-9][a-z0-9_\-]{0,63}$/.test(key)) return null;
  } else {
    key = key.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 64);
    if (!key) return null;
  }
  if (!label) label = key;
  let deltaMs = Math.round(Number(body && body.deltaMs) || 0);
  if (!Number.isFinite(deltaMs) || deltaMs < 0) deltaMs = 0;
  if (deltaMs > MAX_DELTA_MS) deltaMs = MAX_DELTA_MS;
  const eventId = String((body && body.eventId) || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  const sessionToken = String((body && body.sessionToken) || '').slice(0, 512);
  // Where the popup was opened. Simple slug; anything odd falls back to
  // the only surface that exists today instead of rejecting the open.
  let source = String((body && body.source) || '').trim().toLowerCase();
  if (!/^[a-z0-9_]{1,32}$/.test(source)) source = 'bayview_live';
  return { kind, key, label, deltaMs, eventId, sessionToken, source, tracked: true };
}

export class BvlAnalytics {
  constructor(state) {
    this.sql = state.storage.sql;
    this.verifyInFlight = new Map(); // tokenHash -> Promise<true|false|null>
    this.sql.exec(`CREATE TABLE IF NOT EXISTS stats (
      kind TEXT NOT NULL, key TEXT NOT NULL, label TEXT NOT NULL,
      opens INTEGER NOT NULL DEFAULT 0, total_ms INTEGER NOT NULL DEFAULT 0,
      last_open_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (kind, key))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS seen (
      event_id TEXT PRIMARY KEY, at INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS authcache (
      token_hash TEXT PRIMARY KEY, is_admin INTEGER NOT NULL, expires_at INTEGER NOT NULL)`);
    // bvl3: numeric user id + tracked boolean, one row per tracked
    // driver/profile (kind='profile') or achievement (kind='ach').
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL, key TEXT NOT NULL, label TEXT NOT NULL,
      tracked INTEGER NOT NULL DEFAULT 1, UNIQUE (kind, key))`);
    // bvl3: opens broken down by where the popup was opened.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sources (
      kind TEXT NOT NULL, key TEXT NOT NULL, source TEXT NOT NULL,
      opens INTEGER NOT NULL DEFAULT 0, last_open_at INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (kind, key, source))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (
      name TEXT PRIMARY KEY, value TEXT NOT NULL)`);
    this.migrateBvl3();
  }

  migrateBvl3() {
    // bvl4: migracao roda UMA vez. Antes o construtor do DO varria todas as
    // linhas (com writes) a cada wake, atrasando a primeira resposta.
    const migrated = this.sql.exec(
      "SELECT value FROM meta WHERE name = 'bvl3_migrated'").toArray();
    if (migrated.length) return;
    // Give every pre-existing counter row its numeric id, counters intact.
    const rows = this.sql.exec(
      'SELECT kind, key, label, opens, last_open_at FROM stats ' +
      'ORDER BY kind ASC, opens DESC, key ASC').toArray();
    for (const r of rows) {
      this.sql.exec(
        'INSERT INTO users (kind, key, label, tracked) VALUES (?, ?, ?, 1) ' +
        'ON CONFLICT(kind, key) DO NOTHING', r.kind, r.key, r.label);
      // All pre-bvl3 opens came from the Bayview Live popup by construction.
      const has = this.sql.exec(
        'SELECT source FROM sources WHERE kind = ? AND key = ?', r.kind, r.key).toArray();
      if (!has.length && Number(r.opens) > 0) {
        this.sql.exec(
          'INSERT INTO sources (kind, key, source, opens, last_open_at) VALUES (?, ?, ?, ?, ?)',
          r.kind, r.key, 'bayview_live', Number(r.opens) || 0, Number(r.last_open_at) || 0);
      }
    }
    // One-time: bvl2 cached verify timeouts as "not admin" for 30min,
    // poisoning real admin tokens. Clear non-admin verdicts once; they
    // re-verify on the next read. Definitive admin rows are kept.
    const done = this.sql.exec(
      "SELECT value FROM meta WHERE name = 'bvl3_authcache_reset'").toArray();
    if (!done.length) {
      this.sql.exec('DELETE FROM authcache WHERE is_admin = 0');
      this.sql.exec(
        "INSERT INTO meta (name, value) VALUES ('bvl3_authcache_reset', '1')");
    }
    this.sql.exec(
      "INSERT INTO meta (name, value) VALUES ('bvl3_migrated', '1') " +
      'ON CONFLICT(name) DO NOTHING');
  }

  // Returns true/false, or null when verification is unavailable.
  // allowVerify=false (write path) never calls Apps Script: it only
  // consults the cache, so popup opens can't stampede the slow leg.
  async isAdmin(sessionToken, allowVerify) {
    if (!sessionToken) return false;
    const hash = await sha256Hex(sessionToken);
    const now = Date.now();
    const rows = this.sql.exec(
      'SELECT is_admin, expires_at FROM authcache WHERE token_hash = ?', hash).toArray();
    if (rows.length && Number(rows[0].expires_at) > now) return Number(rows[0].is_admin) === 1;
    if (!allowVerify) return false;
    let pending = this.verifyInFlight.get(hash);
    if (!pending) {
      pending = (async () => {
        const admin = await verifyAdminViaAppsScript(sessionToken);
        if (admin !== null) {
          const at = Date.now();
          this.sql.exec(
            'INSERT INTO authcache (token_hash, is_admin, expires_at) VALUES (?, ?, ?) ' +
            'ON CONFLICT(token_hash) DO UPDATE SET is_admin = excluded.is_admin, expires_at = excluded.expires_at',
            hash, admin ? 1 : 0, at + (admin ? ADMIN_CACHE_MS : NONADMIN_CACHE_MS));
          this.sql.exec('DELETE FROM authcache WHERE expires_at <= ?', at);
        }
        return admin;
      })();
      this.verifyInFlight.set(hash, pending);
      pending.finally(() => {
        if (this.verifyInFlight.get(hash) === pending) this.verifyInFlight.delete(hash);
      });
    }
    // bvl4 deadline: quem le nao fica refem do Apps Script. Estourou o
    // deadline -> null (503 retryable, nunca cacheado como nao-admin) e a
    // verificacao segue atras gravando o veredito pra proxima leitura.
    return Promise.race([
      pending,
      new Promise(resolve => setTimeout(() => resolve(null), VERIFY_DEADLINE_MS))
    ]);
  }

  async track(ev) {
    // Admin exclusion, server side: cached-admin tokens are dropped.
    // The client already never sends from the admin browser (email +
    // opt-out); verifying every player's token against Apps Script here
    // was the stampede that starved the admin read.
    if (ev.sessionToken && await this.isAdmin(ev.sessionToken, false)) {
      return { ok: true, ignored: 'admin' };
    }
    const now = Date.now();
    if (ev.eventId) {
      const seen = this.sql.exec('SELECT event_id FROM seen WHERE event_id = ?', ev.eventId).toArray();
      if (seen.length) return { ok: true, deduped: true };
      this.sql.exec('INSERT INTO seen (event_id, at) VALUES (?, ?)', ev.eventId, now);
      this.sql.exec('DELETE FROM seen WHERE at <= ?', now - SEEN_TTL_MS);
    }
    this.sql.exec(
      'INSERT INTO users (kind, key, label, tracked) VALUES (?, ?, ?, 1) ' +
      'ON CONFLICT(kind, key) DO UPDATE SET label = excluded.label, tracked = 1',
      ev.kind, ev.key, ev.label);
    this.sql.exec(
      'INSERT INTO stats (kind, key, label, opens, total_ms, last_open_at) VALUES (?, ?, ?, 1, ?, ?) ' +
      'ON CONFLICT(kind, key) DO UPDATE SET label = excluded.label, opens = opens + 1, ' +
      'total_ms = total_ms + excluded.total_ms, last_open_at = excluded.last_open_at',
      ev.kind, ev.key, ev.label, ev.deltaMs, now);
    this.sql.exec(
      'INSERT INTO sources (kind, key, source, opens, last_open_at) VALUES (?, ?, ?, 1, ?) ' +
      'ON CONFLICT(kind, key, source) DO UPDATE SET opens = opens + 1, ' +
      'last_open_at = excluded.last_open_at',
      ev.kind, ev.key, ev.source, now);
    const user = this.sql.exec(
      'SELECT id FROM users WHERE kind = ? AND key = ?', ev.kind, ev.key).toArray();
    return { ok: true, id: user.length ? Number(user[0].id) : null, source: ev.source };
  }

  reportKind(kind) {
    const rows = this.sql.exec(
      'SELECT s.key, s.label, s.opens, s.total_ms, s.last_open_at, u.id, u.tracked ' +
      'FROM stats s LEFT JOIN users u ON u.kind = s.kind AND u.key = s.key ' +
      'WHERE s.kind = ? ORDER BY s.opens DESC, s.total_ms DESC, s.key ASC', kind).toArray();
    const srcRows = this.sql.exec(
      'SELECT key, source, opens FROM sources WHERE kind = ? ORDER BY opens DESC', kind).toArray();
    const byKey = new Map();
    for (const r of srcRows) {
      if (!byKey.has(String(r.key))) byKey.set(String(r.key), []);
      byKey.get(String(r.key)).push({ source: String(r.source), opens: Number(r.opens) || 0 });
    }
    let totalOpens = 0;
    let totalMs = 0;
    const out = rows.map(r => {
      const opens = Number(r.opens) || 0;
      const ms = Number(r.total_ms) || 0;
      totalOpens += opens;
      totalMs += ms;
      const sources = byKey.get(String(r.key)) || [];
      return {
        id: r.id == null ? null : Number(r.id),
        tracked: Number(r.tracked == null ? 1 : r.tracked) === 1,
        key: String(r.key),
        label: String(r.label),
        opens,
        source: sources.length ? sources[0].source : 'bayview_live',
        sources,
        totalTimeMs: ms,
        avgTimeMs: opens > 0 ? Math.round(ms / opens) : 0,
        lastOpenAt: Number(r.last_open_at) ? new Date(Number(r.last_open_at)).toISOString() : ''
      };
    });
    return {
      rows: out,
      totals: {
        tracked: out.length,
        opens: totalOpens,
        totalTimeMs: totalMs,
        avgTimeMs: totalOpens > 0 ? Math.round(totalMs / totalOpens) : 0
      }
    };
  }

  async fetch(request) {
    const url = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    if (url.pathname === '/track' || url.pathname === '/open') {
      const ev = sanitizeTrack(body);
      if (!ev) return json({ ok: false, error: 'invalid' }, 400, '');
      return json(await this.track(ev), 200, '');
    }
    if (url.pathname === '/report' || url.pathname === '/summary') {
      const sessionToken = String((body && body.sessionToken) || '').slice(0, 512);
      const admin = sessionToken ? await this.isAdmin(sessionToken, true) : false;
      if (admin === null) {
        return json({ ok: false, error: 'admin check unavailable', retryable: true }, 503, '');
      }
      if (!admin) return json({ ok: false, error: 'admin required' }, 403, '');
      return json({
        ok: true,
        version: VERSION,
        generatedAt: new Date().toISOString(),
        bvl: this.reportKind('profile'),
        liveAch: this.reportKind('ach')
      }, 200, '');
    }
    return json({ ok: false, error: 'not found' }, 404, '');
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    try {
      return await handle(request, env, url, origin);
    } catch (err) {
      // Never leak an uncaught exception: Cloudflare's 500 page has no
      // CORS headers, so the browser reports it as "Failed to fetch"
      // and the real cause is invisible. Always answer JSON + CORS.
      console.error('bvl worker error', String(err && err.message || err));
      return json({ ok: false, error: 'internal' }, 500,
        ALLOWED_ORIGINS.has(origin) ? origin : 'https://www.wotanrace.org');
    }
  }
};

async function handle(request, env, url, origin) {
    if (request.method === 'OPTIONS') {
      if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, version: VERSION }, 200, ALLOWED_ORIGINS.has(origin) ? origin : 'https://www.wotanrace.org');
    }
    if ((url.pathname === '/track' || url.pathname === '/report' ||
         url.pathname === '/open' || url.pathname === '/summary') && request.method === 'POST') {
      if (!ALLOWED_ORIGINS.has(origin)) return json({ ok: false, error: 'origin' }, 403, 'https://www.wotanrace.org');
      const stub = env.BVL_ANALYTICS.get(env.BVL_ANALYTICS.idFromName('global'));
      const res = await stub.fetch(request);
      const data = await res.json().catch(() => ({ ok: false }));
      return json(data, res.status, origin);
    }
    return json({ ok: false, error: 'not found' }, 404, 'https://www.wotanrace.org');
}
