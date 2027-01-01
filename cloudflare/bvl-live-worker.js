// wotan-bvl-live (bvl2, 2027-01-01) -- neutral front door for the Bayview
// Live popup/achievement counters.
//
// Why: the data worker is named wotan-bvl-analytics and its write path was
// /track. In the owner's browser the admin read died as "Failed to fetch"
// while the same worker answered fine from outside and other workers.dev
// hosts (quiet-credit-fb04, wotan-ach-assets) work for him -- "analytics"
// in the hostname and "/track" in the path are classic adblock /
// tracking-protection filter tokens, and a client-side block rejects
// fetch() with exactly that TypeError and no HTTP status. The tracker
// script filename (bvl-track.*.js) had the same problem.
//
// This worker has a neutral name and neutral paths (/open, /summary) and
// is service-bound to wotan-bvl-analytics, so the Durable Object store,
// the collected data, the admin gate and the origin allowlist all stay
// exactly where they were. Nothing here writes to PageAnalytics, so
// STATUS & ACESSOS stays uncontaminated.
const ROUTES = { '/open': '/track', '/summary': '/report', '/health': '/health' };
const ALLOWED_ORIGINS = new Set(['https://www.wotanrace.org', 'https://wotanrace.org']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const target = ROUTES[url.pathname];
    if (!target) {
      return new Response(JSON.stringify({ ok: false, error: 'not found' }), {
        status: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://www.wotanrace.org',
          'Cache-Control': 'no-store',
          'Vary': 'Origin'
        }
      });
    }
    try {
      const upstream = new URL(request.url);
      upstream.pathname = target;
      // Preserve method, headers (Origin included: the data worker checks
      // it) and body untouched; CORS is answered by the data worker.
      return await env.BVL.fetch(new Request(upstream.toString(), request));
    } catch (err) {
      console.error('bvl-live proxy error', String(err && err.message || err));
      return new Response(JSON.stringify({ ok: false, error: 'internal' }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://www.wotanrace.org',
          'Cache-Control': 'no-store',
          'Vary': 'Origin'
        }
      });
    }
  }
};
