// wotan-bvl-analytics (bvl1 2027-01-01; bvl2 fix 2027-01-01 18:xx)
// bvl2: owner browser showed "Erro: Failed to fetch" with zeroed KPIs.
// Server was healthy from outside (health 200, /report invalid token =
// readable 403 with CORS for www/apex origins), so the rejection happened
// before/without a readable HTTP response in his browser: the only
// URL-shaped difference vs workers that work for him (quiet-credit-fb04,
// wotan-ach-assets) is the word "analytics" in this hostname plus "/track"
// -- classic adblock/tracking-protection filter tokens. Fix: neutral
// front worker wotan-bvl-live (paths /open, /summary) service-bound to
// THIS worker, so the Durable Object store and collected data are kept.
// This worker also accepts /open and /summary as aliases, never throws
// without CORS (an uncaught 500 has no ACAO and also reads as
// "Failed to fetch"), and time-boxes + retries the Apps Script admin
// verification instead of hanging on a slow getPageAnalytics.
// Owner order: track Bayview Live driver-profile popup opens + achievement
// card opens (count + visible screen time), shown in admin tabs "bvl" and
// "live_ach" WITHOUT contaminating the STATUS & ACESSOS page analytics.
// Separate store on purpose: nothing here writes to the Apps Script
// PageAnalytics/PageHeatmap/RecentVisits sheets, so STATUS and /status/
// totals, share, heatmap, countries, sources and recent visits are untouched.
//
// Routes:
//   POST /track  anonymous write (same trust level as trackPageView):
//                {kind:'profile'|'ach', key, label, deltaMs, eventId,
//                 sessionToken?} -> 202. Validated + capped server-side,
//                deduped by eventId. If a sessionToken is present it is
//                resolved against the existing admin-only Apps Script action
//                and admin opens are dropped (verdict cached by token hash).
//   POST /report {sessionToken} -> admin only. The token is verified via the
//                existing getPageAnalytics action (requireAdminUser in Apps
//                Script); only then are aggregates returned. No public read.
//   GET  /health -> {ok:true} only, no data.
//
// Storage: one Durable Object (sqlite) so increments are atomic.
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec';
const ALLOWED_ORIGINS = new Set(['https://www.wotanrace.org', 'https://wotanrace.org']);
const MAX_DELTA_MS = 30 * 60 * 1000; // per open cycle cap
const ADMIN_CACHE_MS = 10 * 60 * 1000;
const NONADMIN_CACHE_MS = 30 * 60 * 1000;
const SEEN_TTL_MS = 60 * 60 * 1000;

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
// Apps Script action. Read-only; no Apps Script deploy involved.
async function verifyAdminViaAppsScript(sessionToken) {
  // Time-boxed with one retry: a slow/hung getPageAnalytics must not hang
  // /report until the browser gives up (that also surfaces as a network
  // failure, not a readable HTTP error). Verdicts are cached in the DO,
  // so this cost is paid at most once per token per cache window.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'getPageAnalytics', sessionToken }),
        redirect: 'follow',
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(data && data.ok === true && Array.isArray(data.pages));
    } catch (_) {
      if (attempt === 1) return false;
    }
  }
  return false;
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
  return { kind, key, label, deltaMs, eventId, sessionToken };
}

export class BvlAnalytics {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS stats (
      kind TEXT NOT NULL, key TEXT NOT NULL, label TEXT NOT NULL,
      opens INTEGER NOT NULL DEFAULT 0, total_ms INTEGER NOT NULL DEFAULT 0,
      last_open_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (kind, key))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS seen (
      event_id TEXT PRIMARY KEY, at INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS authcache (
      token_hash TEXT PRIMARY KEY, is_admin INTEGER NOT NULL, expires_at INTEGER NOT NULL)`);
  }

  async isAdmin(sessionToken) {
    if (!sessionToken) return false;
    const hash = await sha256Hex(sessionToken);
    const now = Date.now();
    const rows = this.sql.exec(
      'SELECT is_admin, expires_at FROM authcache WHERE token_hash = ?', hash).toArray();
    if (rows.length && Number(rows[0].expires_at) > now) return Number(rows[0].is_admin) === 1;
    const admin = await verifyAdminViaAppsScript(sessionToken);
    this.sql.exec(
      'INSERT INTO authcache (token_hash, is_admin, expires_at) VALUES (?, ?, ?) ' +
      'ON CONFLICT(token_hash) DO UPDATE SET is_admin = excluded.is_admin, expires_at = excluded.expires_at',
      hash, admin ? 1 : 0, now + (admin ? ADMIN_CACHE_MS : NONADMIN_CACHE_MS));
    this.sql.exec('DELETE FROM authcache WHERE expires_at <= ?', now);
    return admin;
  }

  async track(ev) {
    if (ev.sessionToken && await this.isAdmin(ev.sessionToken)) {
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
      'INSERT INTO stats (kind, key, label, opens, total_ms, last_open_at) VALUES (?, ?, ?, 1, ?, ?) ' +
      'ON CONFLICT(kind, key) DO UPDATE SET label = excluded.label, opens = opens + 1, ' +
      'total_ms = total_ms + excluded.total_ms, last_open_at = excluded.last_open_at',
      ev.kind, ev.key, ev.label, ev.deltaMs, now);
    return { ok: true };
  }

  reportKind(kind) {
    const rows = this.sql.exec(
      'SELECT key, label, opens, total_ms, last_open_at FROM stats WHERE kind = ? ' +
      'ORDER BY opens DESC, total_ms DESC, key ASC', kind).toArray();
    let totalOpens = 0;
    let totalMs = 0;
    const out = rows.map(r => {
      const opens = Number(r.opens) || 0;
      const ms = Number(r.total_ms) || 0;
      totalOpens += opens;
      totalMs += ms;
      return {
        key: String(r.key),
        label: String(r.label),
        opens,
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
      if (!sessionToken || !(await this.isAdmin(sessionToken))) {
        return json({ ok: false, error: 'admin required' }, 403, '');
      }
      return json({
        ok: true,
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
      return json({ ok: true }, 200, ALLOWED_ORIGINS.has(origin) ? origin : 'https://www.wotanrace.org');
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
