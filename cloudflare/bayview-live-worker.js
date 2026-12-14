import { DurableObject } from "cloudflare:workers";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const EMPTY_BOARD = {
  updatedAt: null,
  revision: 0,
  totalRaces: 0,
  uniqueWinners: 0,
  lastRace: null,
  ranking: [],
  races: [],
};

async function verifyBearerToken(headerValue, expectedSecret) {
  if (!expectedSecret || typeof headerValue !== "string") return false;
  const match = /^Bearer\s+(.+)$/i.exec(headerValue.trim());
  const provided = match ? match[1].trim() : "";
  if (!provided) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(provided)),
    crypto.subtle.digest("SHA-256", enc.encode(expectedSecret)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

function sanitizeBoard(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const ranking = Array.isArray(obj.ranking) ? obj.ranking.slice(0, 500) : [];
  const races = Array.isArray(obj.races) ? obj.races.slice(0, 200) : [];
  return {
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    totalRaces: Number.isFinite(obj.totalRaces) ? obj.totalRaces : races.length,
    uniqueWinners: Number.isFinite(obj.uniqueWinners) ? obj.uniqueWinners : ranking.length,
    lastRace: obj.lastRace && typeof obj.lastRace === "object" ? obj.lastRace : (races[0] || null),
    ranking,
    races,
  };
}

export class BayviewLive extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS live_board (
          id TEXT PRIMARY KEY,
          revision INTEGER NOT NULL,
          updated_at TEXT NOT NULL,
          payload TEXT NOT NULL
        )
      `);
    });
  }

  readCurrentBoard() {
    const rows = this.ctx.storage.sql.exec(
      "SELECT revision, updated_at, payload FROM live_board WHERE id = 'current'"
    ).toArray();
    if (!rows.length) return { ...EMPTY_BOARD };
    try {
      const parsed = JSON.parse(rows[0].payload);
      return {
        ...EMPTY_BOARD,
        ...parsed,
        revision: Number(rows[0].revision) || 1,
        updatedAt: parsed.updatedAt || rows[0].updated_at || null,
      };
    } catch {
      return { ...EMPTY_BOARD };
    }
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426, headers: CORS_HEADERS });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      const snapshot = this.readCurrentBoard();
      server.send(JSON.stringify({ type: "snapshot", data: snapshot }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/data" || url.pathname === "/winners.json")) {
      const snapshot = this.readCurrentBoard();
      return new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=2",
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      const snapshot = this.readCurrentBoard();
      return Response.json({
        ok: true,
        worker: "wotan-bayview-live",
        revision: snapshot.revision,
        totalRaces: snapshot.totalRaces,
        uniqueWinners: snapshot.uniqueWinners,
        updatedAt: snapshot.updatedAt,
        clients: this.ctx.getWebSockets().length,
      }, { headers: CORS_HEADERS });
    }

    if (request.method === "POST" && url.pathname === "/push") {
      const authorized = await verifyBearerToken(request.headers.get("Authorization"), this.env.PUSH_TOKEN);
      if (!authorized) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });
      }
      let raw;
      try {
        raw = await request.json();
      } catch {
        return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400, headers: CORS_HEADERS });
      }
      const clean = sanitizeBoard(raw);
      const current = this.readCurrentBoard();
      const revision = (Number(current.revision) || 0) + 1;
      const saved = { ...clean, revision };
      const jsonText = JSON.stringify(saved);

      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO live_board (id, revision, updated_at, payload) VALUES ('current', ?, ?, ?)",
        revision,
        saved.updatedAt,
        jsonText
      );

      const message = JSON.stringify({ type: "snapshot", data: saved });
      let notified = 0;
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.send(message);
          notified++;
        } catch {
          try { ws.close(1011, "Send failed"); } catch {}
        }
      }
      console.log(JSON.stringify({ event: "bayview_live_push", revision, totalRaces: saved.totalRaces, notified }));
      return Response.json({ ok: true, revision, totalRaces: saved.totalRaces, notified }, { headers: CORS_HEADERS });
    }

    return Response.json({ ok: false, error: "Not found" }, { status: 404, headers: CORS_HEADERS });
  }

  webSocketMessage(ws, message) {
    if (message === "ping" || message === '{"type":"ping"}') {
      try { ws.send('{"type":"pong"}'); } catch {}
    }
  }

  webSocketClose(ws, code, reason) {
    try { ws.close(code, reason); } catch {}
  }

  webSocketError(ws) {
    try { ws.close(1011, "WebSocket error"); } catch {}
  }
}

export default {
  async fetch(request, env) {
    try {
      const stub = env.BAYVIEW_LIVE.getByName("bayview-global");
      return await stub.fetch(request);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "worker_error", error: msg }));
      return Response.json({ ok: false, error: "Internal server error" }, { status: 500, headers: CORS_HEADERS });
    }
  },
};