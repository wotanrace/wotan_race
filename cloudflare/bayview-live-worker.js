import { DurableObject } from "cloudflare:workers";

const ALLOWED_ORIGINS = new Set([
  "https://www.wotanrace.org",
  "https://wotanrace.org",
]);

const EMPTY_BOARD = {
  updatedAt: null,
  revision: 0,
  totalRaces: 0,
  uniqueWinners: 0,
  lastRace: null,
  ranking: [],
  races: [],
};

const OBS_TICKET_TTL_SEC = 90;
const PUB_TOKEN_TTL_SEC = 120;

function baseCorsHeaders(origin) {
  const headers = {
    "Vary": "Origin",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, X-Wotan-Session";
  }
  return headers;
}

function isAllowedOrigin(request) {
  const origin = (request.headers.get("Origin") || "").trim();
  return ALLOWED_ORIGINS.has(origin) ? origin : null;
}

async function verifyStaticSecret(provided, expectedSecret) {
  if (!expectedSecret || typeof provided !== "string" || !provided.trim()) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(provided.trim())),
    crypto.subtle.digest("SHA-256", enc.encode(expectedSecret)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function verifyBearerToken(headerValue, expectedSecret) {
  if (typeof headerValue !== "string") return false;
  const match = /^Bearer\s+(.+)$/i.exec(headerValue.trim());
  return match ? verifyStaticSecret(match[1], expectedSecret) : false;
}

function toBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str) {
  const b64 = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function importHmacKey(secretMaterial) {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(String(secretMaterial || "")));
  return crypto.subtle.importKey("raw", digest, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function signToken(secretMaterial, scope, ttlSeconds) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const nonceBytes = new Uint8Array(8);
  crypto.getRandomValues(nonceBytes);
  const payload = scope + "." + exp + "." + toBase64Url(nonceBytes);
  const key = await importHmacKey(secretMaterial);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return payload + "." + toBase64Url(new Uint8Array(sig));
}

async function verifySignedToken(token, secretMaterial, expectedScope) {
  if (!secretMaterial || typeof token !== "string") return false;
  const parts = token.trim().split(".");
  if (parts.length !== 4) return false;
  const [scope, expStr, nonce, sigStr] = parts;
  if (scope !== expectedScope) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  let sigBytes;
  try {
    sigBytes = fromBase64Url(sigStr);
  } catch {
    return false;
  }
  const payload = scope + "." + expStr + "." + nonce;
  const key = await importHmacKey(secretMaterial);
  return crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payload));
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
    message: pw
      ? "Banned player disqualified — clean winner promoted cleanly."
      : "Banned player detected in this race — identity censored & disqualified.",
  };
}

function expandRaceV2(rec, drivers) {
  if (!Array.isArray(rec)) return rec;
  const rnum = Number(rec[0]) || 0;
  const rid = String(rec[1] || "");
  const tsMs = Number(rec[2]) || 0;
  const wIdx = rec[3] != null ? Number(rec[3]) : -1;
  const winner = wIdx >= 0 && wIdx < drivers.length ? drivers[wIdx] : "";
  const wt = String(rec[4] || "");
  const wp = Number(rec[5]) || 0;
  const kind = rec[6] || "Highway Race";
  const where = rec[7] || "Bayview Highway";
  const flags = rec.length > 8 ? Number(rec[8]) : 1;
  const stateMap = ["finished", "racing", "dnf", "dq"];
  const rawPlayers = Array.isArray(rec[9]) ? rec[9] : [];
  const players = rawPlayers.map((p) => {
    const dIdx = p[1] != null ? Number(p[1]) : -1;
    const pFlags = p.length > 4 ? Number(p[4]) || 0 : 0;
    const stCode = pFlags & 3;
    const censored = Boolean(pFlags & 4);
    const promoted = Boolean(pFlags & 8);
    const silverSkull = Boolean(pFlags & 16);
    const goldSkull = Boolean(pFlags & 32);
    const payInt = p.length > 3 ? Number(p[3]) || 0 : 0;
    const row = {
      pos: String(p[0] ?? ""),
      name: dIdx >= 0 && dIdx < drivers.length ? drivers[dIdx] : "",
      time: String(p[2] ?? ""),
      pay: payInt > 0 ? "$" + payInt.toLocaleString("en-US") : "",
      state: stateMap[stCode] || "finished",
    };
    if (censored) {
      row.censored = true;
      row.banned = true;
    }
    if (promoted) row.promotedFromBan = true;
    if (silverSkull) row.silverSkullEarned = true;
    if (goldSkull) row.goldSkullEarned = true;
    return row;
  });
  const iso = tsMs > 0 ? new Date(tsMs).toISOString() : "";
  const dateStr = iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  const timeStr = iso ? iso.slice(11, 19) : "";
  const out = {
    id: rid,
    raceNumber: rnum,
    finishedAt: tsMs,
    updatedAt: tsMs,
    date: dateStr,
    time: timeStr,
    kind,
    where,
    winner,
    winnerTime: wt,
    winnerPrize: wp > 0 ? "$" + wp.toLocaleString("en-US") : "",
    final: Boolean(flags & 1),
    totalRows: players.length,
    players,
  };
  if (rec.length > 10 && rec[10]) {
    out.banAlert = expandBanAlertV2(rec[10]);
  }
  return out;
}

function raceTimeMilliseconds(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(\d+):(\d+(?:\.\d+)?)$/);
  if (match) return Number(match[1]) * 60000 + Number(match[2]) * 1000;
  const seconds = text.match(/^(\d+(?:\.\d+)?)$/);
  return seconds ? Number(seconds[1]) * 1000 : 0;
}

function expandBoardV2(board) {
  if (!board || board.v !== 2) return board;
  const drivers = Array.isArray(board.d) ? board.d : [];
  const races = (Array.isArray(board.r) ? board.r : []).map((rec) => expandRaceV2(rec, drivers));
  const lastRace = board.lr ? expandRaceV2(board.lr, drivers) : (races[0] || null);
  const ranking = (Array.isArray(board.rk) ? board.rk : []).map((row, idx) => {
    const dIdx = Number(row[0]);
    const tsMs = Number(row[2]) || 0;
    const iso = tsMs > 0 ? new Date(tsMs).toISOString() : "";
    const prizeVal = Number(row[4]) || 0;
    return {
      rank: idx + 1,
      winner: dIdx >= 0 && dIdx < drivers.length ? drivers[dIdx] : "",
      wins: Number(row[1]) || 0,
      lastDate: iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "",
      lastTime: iso ? iso.slice(11, 19) : "",
      lastAt: tsMs,
      bestTime: String(row[3] || ""),
      totalPrizeValue: prizeVal,
      totalPrize: prizeVal > 0 ? "$" + prizeVal.toLocaleString("en-US") : "",
      lastRaceNumber: Number(row[5]) || 0,
      lastRaceId: String(row[6] || ""),
    };
  });
  const uMs = Number(board.u) || Date.now();
  return {
    updatedAt: new Date(uMs).toISOString(),
    revision: Number(board.revision) || 0,
    totalRaces: Number.isFinite(board.n) ? board.n : races.length,
    uniqueWinners: Number.isFinite(board.uw) ? board.uw : ranking.length,
    uniquePlayers: Number.isFinite(board.up) ? board.up : 0,
    lastRace,
    ranking,
    races,
  };
}

async function readJsonBody(request) {
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b && typeof DecompressionStream === "function") {
    const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(ds).text());
  }
  return JSON.parse(new TextDecoder().decode(buf));
}

function sanitizeBoard(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  if (obj.v === 2 && Array.isArray(obj.d) && Array.isArray(obj.r)) {
    const uMs = Number(obj.u) || Date.now();
    return {
      v: 2,
      u: uMs,
      updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date(uMs).toISOString(),
      n: Number.isFinite(obj.n) ? obj.n : obj.r.length,
      uw: Number.isFinite(obj.uw) ? obj.uw : (Array.isArray(obj.rk) ? obj.rk.length : 0),
      up: Number.isFinite(obj.up) ? obj.up : 0,
      d: obj.d.slice(0, 2000),
      rk: Array.isArray(obj.rk) ? obj.rk.slice(0, 500) : [],
      lr: obj.lr || null,
      r: obj.r.slice(0, 120),
    };
  }
  const ranking = Array.isArray(obj.ranking) ? obj.ranking.slice(0, 500) : [];
  const races = Array.isArray(obj.races) ? obj.races.slice(0, 200) : [];
  return {
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    totalRaces: Number.isFinite(obj.totalRaces) ? obj.totalRaces : races.length,
    uniqueWinners: Number.isFinite(obj.uniqueWinners) ? obj.uniqueWinners : ranking.length,
    uniquePlayers: Number.isFinite(obj.uniquePlayers) ? obj.uniquePlayers : 0,
    lastRace: obj.lastRace && typeof obj.lastRace === "object" ? obj.lastRace : (races[0] || null),
    ranking,
    races,
  };
}

function escHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderObsWidgetHtml({ view, rows, bg, title, initialTicket }) {
  const safeView = ["last", "ranking", "both"].includes(view) ? view : "last";
  const safeRows = Math.max(1, Math.min(20, Number(rows) || 5));
  const isDark = bg === "dark" || bg === "card";
  const defaultTitle = safeView === "last" ? "BAYVIEW // LAST WINNER" : "BAYVIEW // WINNERS LIVE";
  const headTitle = (title || defaultTitle).trim();

  const initConfig = JSON.stringify({
    view: safeView,
    rows: safeRows,
    title: headTitle,
    ticket: initialTicket,
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>${escHtml(headTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Exo+2:wght@500;600;700;800&family=Orbitron:wght@700;800;900&display=swap" rel="stylesheet">
  <style>
    :root {
      --red: #e10600;
      --red-glow: #ff2430;
      --white: #ffffff;
      --silver: #d4d4d8;
      --muted: #8e8ea0;
      --gold: #ffdc78;
      --green: #22c55e;
      --font-display: 'Orbitron', sans-serif;
      --font-body: 'Exo 2', sans-serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      padding: 10px;
      font-family: var(--font-body);
      color: var(--white);
      background: ${isDark ? "radial-gradient(circle at top, #12121a 0%, #050507 100%)" : "transparent"};
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    @keyframes bvPulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.25); opacity: .65; } }
    @keyframes bvFlash { 0% { box-shadow: 0 0 0 2px rgba(34,197,94,.85), 0 0 26px rgba(34,197,94,.4); } 100% { box-shadow: 0 14px 36px rgba(0,0,0,.72); } }
    .bv-shell {
      width: 100%;
      max-width: 490px;
      margin: 0 auto;
      background: rgba(9, 9, 14, 0.92);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-top: 3px solid var(--red);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
    }
    .bv-shell.is-last {
      border-color: rgba(255, 215, 0, 0.56);
      border-top: 3px solid #ffd700;
      background: linear-gradient(145deg, rgba(38, 28, 8, 0.94) 0%, rgba(14, 12, 18, 0.95) 55%, rgba(9, 9, 14, 0.96) 100%);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72), 0 0 24px rgba(255, 215, 0, 0.14);
    }
    .bv-shell.is-fresh { animation: bvFlash 1.1s ease-out; }
    .bv-head {
      padding: 10px 14px;
      background: linear-gradient(90deg, rgba(225, 6, 0, 0.24) 0%, rgba(18, 18, 26, 0.96) 55%);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .bv-shell.is-last .bv-head {
      background: linear-gradient(90deg, rgba(255, 215, 0, 0.24) 0%, rgba(225, 6, 0, 0.18) 55%, rgba(16, 14, 20, 0.96) 100%);
    }
    .bv-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .bv-dot {
      width: 9px; height: 9px; border-radius: 50%; flex: 0 0 9px;
      background: var(--gold); box-shadow: 0 0 10px var(--gold);
      animation: bvPulse 1.4s ease-in-out infinite;
    }
    .bv-title {
      font-family: var(--font-display); font-size: .78rem; font-weight: 900; letter-spacing: .08em;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .bv-races { font-family: var(--font-display); font-size: .68rem; font-weight: 800; color: var(--gold); white-space: nowrap; }
    .bv-last-body { padding: 14px 16px 12px; display: flex; flex-direction: column; gap: 12px; }
    .bv-last-hero { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .bv-last-kicker { font-family: var(--font-display); font-size: .62rem; font-weight: 800; letter-spacing: .08em; color: var(--silver); text-transform: uppercase; margin-bottom: 4px; }
    .bv-last-name {
      font-family: var(--font-display); font-size: 1.55rem; font-weight: 900; line-height: 1.1;
      background: linear-gradient(90deg, #ffffff 0%, #ffe680 60%, #f59e0b 100%);
      -webkit-background-clip: text; background-clip: text; color: transparent;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .bv-badge-1 {
      display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px;
      background: linear-gradient(135deg, #ffe680, #f59e0b); color: #160e00;
      font-family: var(--font-display); font-size: .68rem; font-weight: 900; letter-spacing: .08em; flex: 0 0 auto;
    }
    .bv-last-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .bv-stat { padding: 7px 10px; border-radius: 10px; background: rgba(12, 12, 18, 0.85); border: 1px solid rgba(255, 255, 255, 0.08); }
    .bv-stat span { display: block; font-family: var(--font-display); font-size: .56rem; font-weight: 800; letter-spacing: .08em; color: var(--muted); }
    .bv-stat strong { display: block; margin-top: 2px; font-family: var(--font-display); font-size: .86rem; font-weight: 900; }
    .bv-stat strong.gold { color: #ffe169; }
    .bv-stat strong.bounty { color: #4ade80; }
    .bv-last-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
      padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.1);
      font-family: var(--font-display); font-size: .68rem; font-weight: 800; color: var(--silver);
    }
    .bv-r2 { color: #e2e8f0; }
    .bv-r3 { color: #f6ad7b; }
    .bv-utc { color: var(--gold); white-space: nowrap; }
    .bv-list { display: flex; flex-direction: column; gap: 6px; padding: 10px; }
    .bv-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 11px; border-radius: 10px; background: rgba(20, 20, 28, 0.85); border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .bv-row.r1 { background: linear-gradient(90deg, rgba(255,215,0,.30), rgba(217,119,6,.14) 55%, rgba(16,14,10,.92)); border-color: rgba(255,215,0,.62); }
    .bv-row.r2 { background: linear-gradient(90deg, rgba(226,232,240,.24), rgba(148,163,184,.11) 55%, rgba(15,18,25,.92)); border-color: rgba(203,213,225,.55); }
    .bv-row.r3 { background: linear-gradient(90deg, rgba(245,158,108,.25), rgba(180,83,9,.12) 55%, rgba(20,14,10,.92)); border-color: rgba(205,127,50,.55); }
    .bv-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .bv-rank {
      min-width: 26px; height: 24px; padding: 0 6px; border-radius: 7px; display: inline-flex;
      align-items: center; justify-content: center; font-family: var(--font-display); font-size: .72rem; font-weight: 900;
      background: #1f1f2a; color: var(--silver); flex: 0 0 auto;
    }
    .r1 .bv-rank { background: linear-gradient(135deg, #ffe680, #f59e0b); color: #160e00; }
    .r2 .bv-rank { background: linear-gradient(135deg, #f8fafc, #94a3b8); color: #0b111c; }
    .r3 .bv-rank { background: linear-gradient(135deg, #fdba74, #b45309); color: #160900; }
    .bv-name { font-family: var(--font-display); font-size: .86rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bv-right { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; font-family: var(--font-display); }
    .bv-best { font-size: .72rem; color: var(--silver); }
    .bv-wins { min-width: 54px; text-align: right; font-size: .82rem; font-weight: 900; }
    .r1 .bv-wins { color: #ffe169; }
    .r2 .bv-wins { color: #e2e8f0; }
    .r3 .bv-wins { color: #f6ad7b; }
    .bv-foot {
      padding: 8px 12px; background: rgba(12, 12, 18, 0.94); border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .72rem;
    }
    .bv-foot-lbl { font-family: var(--font-display); font-size: .6rem; font-weight: 800; letter-spacing: .06em; color: var(--red-glow); }
    .bv-foot-win { font-family: var(--font-display); font-weight: 800; color: var(--gold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bv-empty { padding: 20px; text-align: center; color: var(--muted); font-size: .85rem; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script>
    (function () {
      const cfg = ${initConfig};
      let ticket = cfg.ticket;
      let ws = null;
      let pingTimer = null;
      let retryMs = 1200;
      let lastRev = -1;
      const rootEl = document.getElementById('root');

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;')
          .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }

      function fmtUtc1x(msOrIso) {
        if (!msOrIso) return '';
        const d = new Date(msOrIso);
        if (Number.isNaN(d.getTime())) return '';
        const hh = String(d.getUTCHours()).padStart(2, '0');
        const mm = String(d.getUTCMinutes()).padStart(2, '0');
        return hh + ':' + mm + ' UTC';
      }

      function setDot(color) {
        const dot = document.getElementById('bvDot');
        if (!dot) return;
        dot.style.background = color;
        dot.style.boxShadow = '0 0 10px ' + color;
      }

      function render(data, flash) {
        const d = data || { totalRaces: 0, ranking: [], lastRace: null };
        const last = d.lastRace || (d.races && d.races[0]) || null;
        const utcStr = last ? fmtUtc1x(last.finishedAt || last.updatedAt || d.updatedAt) : '';

        if (cfg.view === 'last') {
          const players = last && Array.isArray(last.players) ? last.players : [];
          const top23 = players.slice(1, 3);
          const grid = last ? (last.totalRows || players.length || 0) : 0;
          rootEl.innerHTML =
            '<div class="bv-shell is-last ' + (flash ? 'is-fresh' : '') + '">' +
              '<div class="bv-head">' +
                '<div class="bv-title-wrap"><span id="bvDot" class="bv-dot"></span><span class="bv-title">' + esc(cfg.title) + '</span></div>' +
                '<span class="bv-races">RACE #' + esc(d.totalRaces || 0) + '</span>' +
              '</div>' +
              (last ? (
                '<div class="bv-last-body">' +
                  '<div class="bv-last-hero">' +
                    '<div style="min-width:0;flex:1">' +
                      '<div class="bv-last-kicker">★ CHAMPION · ' + esc(last.where || 'Bayview Highway') + '</div>' +
                      '<div class="bv-last-name">' + esc(last.winner || '--') + '</div>' +
                    '</div>' +
                    '<span class="bv-badge-1">#1 WIN</span>' +
                  '</div>' +
                  '<div class="bv-last-stats">' +
                    '<div class="bv-stat"><span>WIN TIME</span><strong class="gold">' + esc(last.winnerTime || '--') + '</strong></div>' +
                    '<div class="bv-stat"><span>BOUNTY</span><strong class="bounty">' + esc(last.winnerPrize || '$0') + '</strong></div>' +
                    '<div class="bv-stat"><span>GRID</span><strong>' + esc(grid) + ' DRIVERS</strong></div>' +
                  '</div>' +
                  '<div class="bv-last-foot">' +
                    '<span>' + top23.map(function (p, i) { return '<span class="bv-r' + (i + 2) + '">#' + esc(p.pos) + ' ' + esc(p.name) + ' ' + esc(p.time || '') + '</span>'; }).join(' · ') + '</span>' +
                    '<span class="bv-utc">' + esc(utcStr) + '</span>' +
                  '</div>' +
                '</div>'
              ) : '<div class="bv-empty">Waiting for latest race...</div>') +
            '</div>';
          return;
        }

        const list = (d.ranking || []).slice(0, cfg.rows);
        rootEl.innerHTML =
          '<div class="bv-shell ' + (flash ? 'is-fresh' : '') + '">' +
            '<div class="bv-head">' +
              '<div class="bv-title-wrap"><span id="bvDot" class="bv-dot"></span><span class="bv-title">' + esc(cfg.title) + '</span></div>' +
              '<span class="bv-races">' + esc(d.totalRaces || 0) + ' RACES</span>' +
            '</div>' +
            '<div class="bv-list">' +
              (list.length ? list.map(function (p) {
                const r = Number(p.rank || 0);
                const rc = r <= 3 ? ('r' + r) : '';
                return '<div class="bv-row ' + rc + '">' +
                  '<div class="bv-left"><span class="bv-rank">#' + esc(r) + '</span><span class="bv-name">' + esc(p.winner) + '</span></div>' +
                  '<div class="bv-right"><span class="bv-best">' + esc(p.bestTime || '--') + '</span><span class="bv-wins">' + esc(p.wins) + ' W</span></div>' +
                '</div>';
              }).join('') : '<div class="bv-empty">Waiting for standings...</div>') +
            '</div>' +
            (cfg.view === 'ranking' ? '' : (
              '<div class="bv-foot">' +
                '<span class="bv-foot-lbl">LAST WINNER</span>' +
                '<span class="bv-foot-win">' + esc(last ? (last.winner + ' · ' + (last.winnerTime || '--') + ' · ' + (last.winnerPrize || '')) : 'Waiting...') + '</span>' +
                '<span class="bv-utc">' + esc(utcStr) + '</span>' +
              '</div>'
            )) +
          '</div>';
      }

      async function refreshTicketFromKey() {
        try {
          const qs = new URLSearchParams(window.location.search);
          const k = qs.get('k') || '';
          if (!k) return;
          const res = await fetch('/obs-ticket?k=' + encodeURIComponent(k), { cache: 'no-store' });
          if (res.ok) {
            const j = await res.json();
            if (j && j.ticket) ticket = j.ticket;
          }
        } catch (_) {}
      }

      async function connect() {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        try {
          ws = new WebSocket(proto + '//' + location.host + '/obs-ws?ticket=' + encodeURIComponent(ticket));
        } catch (_) {
          scheduleReconnect();
          return;
        }
        ws.addEventListener('open', function () {
          retryMs = 1200;
          setDot('#22c55e');
          pingTimer = setInterval(function () {
            if (ws && ws.readyState === WebSocket.OPEN) {
              try { ws.send('ping'); } catch (_) {}
            }
          }, 25000);
        });
        ws.addEventListener('message', function (ev) {
          try {
            const msg = JSON.parse(String(ev.data || ''));
            if (msg && msg.ticket) ticket = msg.ticket;
            if (msg && msg.type === 'snapshot' && msg.data) {
              const rev = Number(msg.data.revision || 0);
              const flash = lastRev >= 0 && rev > lastRev;
              lastRev = rev;
              render(msg.data, flash);
              setDot('#22c55e');
            }
          } catch (_) {}
        });
        ws.addEventListener('close', function () {
          setDot('#ffdc78');
          scheduleReconnect();
        });
        ws.addEventListener('error', function () {
          setDot('#ff2430');
        });
      }

      function scheduleReconnect() {
        const wait = retryMs;
        retryMs = Math.min(10000, Math.round(retryMs * 1.5));
        setTimeout(async function () {
          await refreshTicketFromKey();
          connect();
        }, wait);
      }

      render(null, false);
      connect();
    })();
  </script>
</body>
</html>`;
}

function renderAdminPanelHtml(widgetKey) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>ADMIN OBS STUDIO // BAYVIEW LIVE</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Exo+2:wght@500;600;700;800&family=Orbitron:wght@700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #050507; color: #fff; font-family: 'Exo 2', sans-serif; padding: 18px; min-height: 100vh; }
    .wrap { max-width: 980px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .card { background: #0d0d12; border: 1px solid #272730; border-radius: 14px; overflow: hidden; }
    .head {
      padding: 13px 18px; background: #14141a; border-bottom: 2px solid #e10600;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      font-family: 'Orbitron', sans-serif; font-size: .85rem; font-weight: 800; letter-spacing: .07em;
    }
    .acc { color: #ff2430; }
    .body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .note { font-size: .82rem; color: #a1a1b5; }
    .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .div { width: 1px; height: 22px; background: #272730; }
    .btn-opt {
      min-height: 36px; padding: 6px 12px; border-radius: 999px; border: 1px solid #272730;
      background: #1c1c24; color: #d4d4d8; font-family: 'Orbitron', sans-serif;
      font-size: .62rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; cursor: pointer;
    }
    .btn-opt.active { background: linear-gradient(135deg, #e10600, #990400); border-color: #ff2430; color: #fff; }
    .url-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .url-inp {
      flex: 1 1 320px; min-height: 42px; padding: 8px 12px; border-radius: 10px;
      background: #08080c; border: 1px solid #272730; color: #e2e8f0;
      font-family: 'Orbitron', sans-serif; font-size: .72rem;
    }
    .btn-pri, .btn-sec {
      min-height: 42px; padding: 9px 16px; border-radius: 10px; text-decoration: none;
      font-family: 'Orbitron', sans-serif; font-size: .7rem; font-weight: 800; letter-spacing: .06em;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer; white-space: nowrap;
    }
    .btn-pri { background: linear-gradient(135deg, #e10600, #990400); border: 1px solid #ff2430; color: #fff; }
    .btn-sec { background: #1c1c24; border: 1px solid #272730; color: #d4d4d8; }
    iframe { width: 100%; height: 370px; border-radius: 12px; border: 1px solid #272730; background: #07070b; }
    iframe.is-last { height: 255px; }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="card">
      <div class="head">
        <span>ADMIN OBS STUDIO <span class="acc">//</span> PRIVATE CONTROL PANEL</span>
        <a id="openTabLink" href="#" target="_blank" rel="noopener noreferrer" style="color:#ffdc78;text-decoration:none;font-size:.72rem;">OPEN WIDGET TAB &gt;&gt;</a>
      </div>
      <div class="body">
        <p class="note">Private admin-only OBS URLs protected by rotating 90s WebSocket tickets + anti-embed CSP. Keep this URL private.</p>
        <div class="row">
          <button type="button" class="btn-opt active" data-view="last">Last Winner Only</button>
          <button type="button" class="btn-opt" data-view="both">Top Ranking + Last</button>
          <button type="button" class="btn-opt" data-view="ranking">Ranking Only</button>
          <span class="div"></span>
          <button type="button" class="btn-opt active" data-bg="transparent">Transparent BG (OBS)</button>
          <button type="button" class="btn-opt" data-bg="dark">Dark BG</button>
          <span class="div"></span>
          <button type="button" class="btn-opt active" data-rows="5">Top 5</button>
          <button type="button" class="btn-opt" data-rows="8">Top 8</button>
          <button type="button" class="btn-opt" data-rows="10">Top 10</button>
        </div>
        <div class="url-row">
          <input id="urlInp" class="url-inp" type="text" readonly>
          <button type="button" id="copyBtn" class="btn-pri">COPY OBS URL</button>
          <a id="jsonLink" class="btn-sec" href="#" target="_blank" rel="noopener noreferrer">ADMIN JSON</a>
        </div>
        <iframe id="prevFrame" class="is-last" title="Private OBS Preview"></iframe>
      </div>
    </section>
  </div>
  <script>
    (function () {
      const KEY = ${JSON.stringify(widgetKey).replace(/</g, "\\u003c")};
      let view = 'last', bg = 'transparent', rows = 5;
      const urlInp = document.getElementById('urlInp');
      const openTab = document.getElementById('openTabLink');
      const jsonLink = document.getElementById('jsonLink');
      const frame = document.getElementById('prevFrame');
      const copyBtn = document.getElementById('copyBtn');

      function buildUrl() {
        const q = new URLSearchParams();
        q.set('k', KEY);
        q.set('view', view);
        if (view !== 'last') q.set('rows', String(rows));
        q.set('bg', bg);
        return location.origin + '/obs?' + q.toString();
      }

      function sync() {
        const u = buildUrl();
        urlInp.value = u;
        openTab.href = u;
        jsonLink.href = location.origin + '/obs-data?k=' + encodeURIComponent(KEY);
        document.querySelectorAll('[data-rows]').forEach(function (b) {
          b.style.display = view === 'last' ? 'none' : '';
        });
        frame.classList.toggle('is-last', view === 'last');
        frame.src = u;
      }

      document.querySelectorAll('[data-view]').forEach(function (b) {
        b.addEventListener('click', function () {
          view = b.getAttribute('data-view');
          document.querySelectorAll('[data-view]').forEach(function (x) { x.classList.toggle('active', x === b); });
          sync();
        });
      });
      document.querySelectorAll('[data-bg]').forEach(function (b) {
        b.addEventListener('click', function () {
          bg = b.getAttribute('data-bg');
          document.querySelectorAll('[data-bg]').forEach(function (x) { x.classList.toggle('active', x === b); });
          sync();
        });
      });
      document.querySelectorAll('[data-rows]').forEach(function (b) {
        b.addEventListener('click', function () {
          rows = Number(b.getAttribute('data-rows') || 5);
          document.querySelectorAll('[data-rows]').forEach(function (x) { x.classList.toggle('active', x === b); });
          sync();
        });
      });
      copyBtn.addEventListener('click', async function () {
        try {
          await navigator.clipboard.writeText(urlInp.value);
          copyBtn.textContent = 'COPIED!';
          setTimeout(function () { copyBtn.textContent = 'COPY OBS URL'; }, 1500);
        } catch (_) { urlInp.select(); }
      });

      sync();
    })();
  </script>
</body>
</html>`;
}

export class BayviewLive extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // The existing primary database is already provisioned. New rotation shards
    // need their own schema, so create it only on those fresh accounts.
    if (String(env.ROTATION_ROLE || "primary").toLowerCase() === "shard") {
      ctx.blockConcurrencyWhile(async () => {
        this.ctx.storage.sql.exec(`
          CREATE TABLE IF NOT EXISTS live_board (
            id TEXT PRIMARY KEY, revision INTEGER NOT NULL, updated_at TEXT NOT NULL, payload TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS archived_races (
            id TEXT PRIMARY KEY, race_number INTEGER NOT NULL, finished_at INTEGER NOT NULL, payload TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS player_race_records (
            player_key TEXT NOT NULL, nickname TEXT NOT NULL, race_id TEXT NOT NULL,
            race_number INTEGER NOT NULL, finished_at INTEGER NOT NULL, is_winner INTEGER NOT NULL DEFAULT 0,
            position TEXT NOT NULL DEFAULT '', race_time TEXT NOT NULL DEFAULT '', winner_time TEXT NOT NULL DEFAULT '',
            silver_skull INTEGER NOT NULL DEFAULT 0, gold_skull INTEGER NOT NULL DEFAULT 0, car_model TEXT NOT NULL DEFAULT '',
            PRIMARY KEY (player_key, race_id)
          );
          CREATE INDEX IF NOT EXISTS player_race_records_latest
            ON player_race_records (player_key, finished_at DESC, race_number DESC);
          CREATE INDEX IF NOT EXISTS player_race_records_best
            ON player_race_records (player_key, is_winner, winner_time);
          CREATE TABLE IF NOT EXISTS player_record_index_state (
            id TEXT PRIMARY KEY, ready INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0
          );
          CREATE TABLE IF NOT EXISTS live_timer (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
        `);
        const columns = this.ctx.storage.sql.exec("PRAGMA table_info('player_race_records')").toArray();
        const names = new Set(columns.map((column) => String(column.name || "")));
        if (!names.has("silver_skull")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN silver_skull INTEGER NOT NULL DEFAULT 0");
        if (!names.has("gold_skull")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN gold_skull INTEGER NOT NULL DEFAULT 0");
        if (!names.has("car_model")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN car_model TEXT NOT NULL DEFAULT ''");
        this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS player_race_records_car_best ON player_race_records (car_model, race_time)");
      });
    } else {
      // Add the medal fields to the existing primary index without replacing records.
      ctx.blockConcurrencyWhile(async () => {
        this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS player_record_index_state (
          id TEXT PRIMARY KEY, ready INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0
        )`);
        this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS player_race_records (
          player_key TEXT NOT NULL, nickname TEXT NOT NULL, race_id TEXT NOT NULL,
          race_number INTEGER NOT NULL, finished_at INTEGER NOT NULL, is_winner INTEGER NOT NULL DEFAULT 0,
          position TEXT NOT NULL DEFAULT '', race_time TEXT NOT NULL DEFAULT '', winner_time TEXT NOT NULL DEFAULT '',
          silver_skull INTEGER NOT NULL DEFAULT 0, gold_skull INTEGER NOT NULL DEFAULT 0, car_model TEXT NOT NULL DEFAULT '',
          PRIMARY KEY (player_key, race_id)
        )`);
        const columns = this.ctx.storage.sql.exec("PRAGMA table_info('player_race_records')").toArray();
        const names = new Set(columns.map((column) => String(column.name || "")));
        if (!names.has("silver_skull")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN silver_skull INTEGER NOT NULL DEFAULT 0");
        if (!names.has("gold_skull")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN gold_skull INTEGER NOT NULL DEFAULT 0");
        if (!names.has("car_model")) this.ctx.storage.sql.exec("ALTER TABLE player_race_records ADD COLUMN car_model TEXT NOT NULL DEFAULT ''");
        this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS player_race_records_car_best ON player_race_records (car_model, race_time)");
      });
    }
  }

  readCurrentTimer() {
    try {
      const rows = this.ctx.storage.sql.exec(
        "SELECT payload FROM live_timer WHERE id = 'current'"
      ).toArray();
      if (!rows.length) {
        return { active: false, endsAt: null, finishEndsAt: null, source: null, text: "", updatedAt: 0 };
      }
      const parsed = JSON.parse(rows[0].payload);
      return {
        active: Boolean(parsed && parsed.active),
        endsAt: Number.isFinite(Number(parsed && parsed.endsAt)) && Number(parsed.endsAt) > 0 ? Number(parsed.endsAt) : null,
        finishEndsAt: Number.isFinite(Number(parsed && parsed.finishEndsAt)) && Number(parsed.finishEndsAt) > 0 ? Number(parsed.finishEndsAt) : null,
        source: parsed && parsed.source ? String(parsed.source).slice(0, 40) : null,
        text: parsed && parsed.text ? String(parsed.text).slice(0, 120) : "",
        updatedAt: Number.isFinite(Number(parsed && parsed.updatedAt)) ? Number(parsed.updatedAt) : 0,
      };
    } catch {
      return { active: false, endsAt: null, finishEndsAt: null, source: null, text: "", updatedAt: 0 };
    }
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

  getSigningSecret() {
    return this.env.WIDGET_KEY || this.env.PUSH_TOKEN || "";
  }

  async getPlayerCarMap() {
    const cacheKey = "player-car-map-v1";
    try {
      const cached = await this.ctx.storage.get(cacheKey);
      if (cached && Date.now() - Number(cached.updatedAt || 0) < 6 * 60 * 60 * 1000 && cached.cars) return cached.cars;
    } catch {}
    try {
      const response = await fetch("https://www.wotanrace.org/data/driver_profiles.json", { cf: { cacheTtl: 300, cacheEverything: true } });
      if (response.ok) {
        const payload = await response.json();
        const cars = {};
        const profiles = payload && payload.profiles && typeof payload.profiles === "object" ? payload.profiles : {};
        for (const profile of Object.values(profiles)) {
          const nickname = String(profile && profile.nickname || "").trim().toLocaleLowerCase("en-US");
          const car = String(profile && profile.car || "").trim();
          if (nickname && car) cars[nickname] = car.slice(0, 80);
        }
        await this.ctx.storage.put(cacheKey, { updatedAt: Date.now(), cars });
        return cars;
      }
    } catch {}
    try { return (await this.ctx.storage.get(cacheKey))?.cars || {}; } catch { return {}; }
  }

  async storePlayerRaceRecords(rec, drivers, fallbackId = "") {
    const race = expandRaceV2(rec, drivers);
    if (!race || !race.id) race.id = String(fallbackId || "");
    if (!race.id) return 0;
    const byPlayer = new Map();
    (Array.isArray(race.players) ? race.players : []).forEach((player) => {
      if (!player || player.censored || player.banned) return;
      const nickname = String(player.name || "").trim();
      const key = nickname.toLocaleLowerCase("en-US");
      if (!key) return;
      byPlayer.set(key, {
        nickname,
        position: String(player.pos || ""),
        time: String(player.time || ""),
        car: String(player.car || ""),
        winner: key === String(race.winner || "").trim().toLocaleLowerCase("en-US"),
        silverSkull: Boolean(player.silverSkullEarned),
        goldSkull: Boolean(player.goldSkullEarned),
      });
    });
    const winner = String(race.winner || "").trim();
    if (winner) {
      const key = winner.toLocaleLowerCase("en-US");
      const existing = byPlayer.get(key) || { nickname: winner, position: "1", time: "", winner: true };
      existing.winner = true;
      if (!existing.position) existing.position = "1";
      byPlayer.set(key, existing);
    }
    const carMap = await this.getPlayerCarMap();
    let stored = 0;
    for (const [playerKey, player] of byPlayer) {
      const carModel = String(player.car || carMap[playerKey] || "").trim().slice(0, 80);
      this.ctx.storage.sql.exec(
        `INSERT INTO player_race_records
          (player_key, nickname, race_id, race_number, finished_at, is_winner, position, race_time, winner_time, silver_skull, gold_skull, car_model)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(player_key, race_id) DO UPDATE SET
          nickname=excluded.nickname, race_number=excluded.race_number, finished_at=excluded.finished_at,
          is_winner=excluded.is_winner, position=excluded.position, race_time=excluded.race_time,
          winner_time=excluded.winner_time, silver_skull=excluded.silver_skull, gold_skull=excluded.gold_skull, car_model=excluded.car_model`,
        playerKey, player.nickname, String(race.id), Number(race.raceNumber) || 0,
        Number(race.finishedAt) || 0, player.winner ? 1 : 0, player.position,
        player.time, player.winner ? String(race.winnerTime || player.time || "") : "",
        player.silverSkull ? 1 : 0, player.goldSkull ? 1 : 0, carModel
      );
      stored++;
    }
    return stored;
  }

  ensurePlayerRecordIndex() {
    const state = this.ctx.storage.sql.exec(
      "SELECT ready FROM player_record_index_state WHERE id = 'v1'"
    ).toArray();
    if (state.length && Number(state[0].ready) === 1) return;
    // Historical backfill wrote one row per driver per race and could exhaust
    // the free Durable Object daily write quota. New races are indexed by the
    // archive ingest path; leave old archive rows in their original table.
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO player_record_index_state (id, ready, updated_at) VALUES ('v1', 1, ?)",
      Date.now()
    );
  }

  async fetch(request) {
    const url = new URL(request.url);
    const origin = isAllowedOrigin(request);
    const cors = baseCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      if (!origin) return new Response("Forbidden", { status: 403, headers: { "X-Robots-Tag": "noindex" } });
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({
        ok: true,
        worker: "wotan-bayview-live",
        clients: this.ctx.getWebSockets().length,
      }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
    }

    if (request.method === "GET" && url.pathname === "/session") {
      if (!origin) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
      }
      const token = await signToken(this.getSigningSecret(), "pub", PUB_TOKEN_TTL_SEC);
      return Response.json(
        { ok: true, token, expiresIn: PUB_TOKEN_TTL_SEC },
        { headers: { ...cors, "Cache-Control": "no-store" } }
      );
    }

    if (request.method === "GET" && url.pathname === "/timer") {
      if (!origin) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
      }
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const valid = await verifySignedToken(sessionToken, this.getSigningSecret(), "pub");
      if (!valid) {
        return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
      }
      return Response.json(
        { ok: true, timer: this.readCurrentTimer(), serverNow: Date.now() },
        { headers: { ...cors, "Cache-Control": "no-store" } }
      );
    }

    if (request.method === "POST" && url.pathname === "/timer") {
      const authorized = await verifyBearerToken(request.headers.get("Authorization"), this.env.PUSH_TOKEN);
      if (!authorized) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      let raw;
      try {
        raw = await readJsonBody(request);
      } catch {
        return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
      }
      const timer = {
        active: Boolean(raw && raw.active),
        endsAt: Number.isFinite(Number(raw && raw.endsAt)) && Number(raw.endsAt) > 0 ? Number(raw.endsAt) : null,
        finishEndsAt: Number.isFinite(Number(raw && raw.finishEndsAt)) && Number(raw.finishEndsAt) > 0 ? Number(raw.finishEndsAt) : null,
        source: raw && raw.source ? String(raw.source).slice(0, 40) : null,
        text: raw && raw.text ? String(raw.text).slice(0, 120) : "",
        updatedAt: Number.isFinite(Number(raw && raw.updatedAt)) ? Number(raw.updatedAt) : Date.now(),
      };
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO live_timer (id, payload) VALUES ('current', ?)",
        JSON.stringify(timer)
      );
      const serverNow = Date.now();
      const timerMsg = JSON.stringify({ type: "timer", timer, serverNow });
      let notified = 0;
      for (const ws of this.ctx.getWebSockets("pub")) {
        try {
          ws.send(timerMsg);
          notified++;
        } catch {
          try { ws.close(1011, "Send failed"); } catch {}
        }
      }
      console.log(JSON.stringify({ event: "bayview_timer_push", active: timer.active, endsAt: timer.endsAt, finishEndsAt: timer.finishEndsAt, notified }));
      return Response.json({ ok: true, timer, serverNow, notified });
    }

    if (request.method === "GET" && url.pathname === "/data") {
      if (!origin) {
        return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
      }
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const valid = await verifySignedToken(sessionToken, this.getSigningSecret(), "pub");
      if (!valid) {
        return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
      }
      const snapshot = this.readCurrentBoard();
      return new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    if (url.pathname === "/ws") {
      if (!origin) {
        return new Response("Forbidden origin", { status: 403, headers: cors });
      }
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426, headers: cors });
      }
      const st = url.searchParams.get("st") || "";
      const valid = await verifySignedToken(st, this.getSigningSecret(), "pub");
      if (!valid) {
        return new Response("Forbidden", { status: 403, headers: cors });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ["pub"]);
      const snapshot = this.readCurrentBoard();
      const timer = this.readCurrentTimer();
      server.send(JSON.stringify({ type: "snapshot", data: snapshot, timer, serverNow: Date.now() }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === "GET" && url.pathname === "/admin") {
      const providedKey = url.searchParams.get("k") || "";
      const validKey = await verifyStaticSecret(providedKey, this.env.WIDGET_KEY);
      if (!validKey) {
        return new Response("403 Forbidden", {
          status: 403,
          headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
        });
      }
      return new Response(renderAdminPanelHtml(providedKey.trim()), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "X-Frame-Options": "DENY",
          "Content-Security-Policy": "default-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self'; frame-ancestors 'none';",
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/obs-data") {
      const providedKey = url.searchParams.get("k") || "";
      const validKey = await verifyStaticSecret(providedKey, this.env.WIDGET_KEY);
      if (!validKey) {
        return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });
      }
      const snapshot = expandBoardV2(this.readCurrentBoard());
      return new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/obs") {
      const providedKey = url.searchParams.get("k") || "";
      const validKey = await verifyStaticSecret(providedKey, this.env.WIDGET_KEY);
      if (!validKey) {
        return new Response("403 Forbidden", {
          status: 403,
          headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
        });
      }
      const initialTicket = await signToken(this.getSigningSecret(), "obs", OBS_TICKET_TTL_SEC);
      const html = renderObsWidgetHtml({
        view: url.searchParams.get("view") || "last",
        rows: url.searchParams.get("rows") || "5",
        bg: url.searchParams.get("bg") || "transparent",
        title: url.searchParams.get("title") || "",
        initialTicket,
      });
      return new Response(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Security-Policy": "default-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com; connect-src 'self' wss://wotan-bayview-live.wotanrace.workers.dev; frame-ancestors 'self';",
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/obs-ticket") {
      const sfs = (request.headers.get("Sec-Fetch-Site") || "").toLowerCase();
      if (sfs === "cross-site") {
        return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
      }
      const providedKey = url.searchParams.get("k") || "";
      const validKey = await verifyStaticSecret(providedKey, this.env.WIDGET_KEY);
      if (!validKey) {
        return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
      }
      const ticket = await signToken(this.getSigningSecret(), "obs", OBS_TICKET_TTL_SEC);
      return Response.json(
        { ok: true, ticket },
        { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } }
      );
    }

    if (url.pathname === "/obs-ws") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426 });
      }
      const ticket = url.searchParams.get("ticket") || "";
      const valid = await verifySignedToken(ticket, this.getSigningSecret(), "obs");
      if (!valid) {
        return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ["obs"]);
      const snapshot = expandBoardV2(this.readCurrentBoard());
      const freshTicket = await signToken(this.getSigningSecret(), "obs", OBS_TICKET_TTL_SEC);
      server.send(JSON.stringify({ type: "snapshot", data: snapshot, ticket: freshTicket }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === "GET" && url.pathname === "/skull-ranking") {
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const valid = origin && sessionToken ? await verifySignedToken(sessionToken, this.getSigningSecret(), "pub") : false;
      if (!valid) return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { ...cors, "Cache-Control": "no-store" } });
      this.ensurePlayerRecordIndex();
      const rows = this.ctx.storage.sql.exec("SELECT player_key, nickname, race_id, silver_skull, gold_skull FROM player_race_records WHERE silver_skull = 1 OR gold_skull = 1").toArray();
      const players = new Map();
      for (const row of rows) {
        const key = String(row.player_key || "");
        if (!key) continue;
        if (!players.has(key)) players.set(key, { playerKey: key, nickname: String(row.nickname || key), silverSkullRaceIds: new Set(), goldSkullRaceIds: new Set() });
        const player = players.get(key);
        if (Number(row.silver_skull) === 1) player.silverSkullRaceIds.add(String(row.race_id));
        if (Number(row.gold_skull) === 1) player.goldSkullRaceIds.add(String(row.race_id));
      }
      const ranking = [...players.values()].map((player) => ({ playerKey: player.playerKey, nickname: player.nickname, silverSkulls: player.silverSkullRaceIds.size, goldSkulls: player.goldSkullRaceIds.size }))
        .sort((a, b) => b.goldSkulls - a.goldSkulls || b.silverSkulls - a.silverSkulls || a.nickname.localeCompare(b.nickname)).slice(0, 500);
      return Response.json({ ok: true, ranking, updatedAt: Date.now() }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (request.method === "GET" && url.pathname === "/car-records") {
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const valid = origin && sessionToken ? await verifySignedToken(sessionToken, this.getSigningSecret(), "pub") : false;
      if (!valid) return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { ...cors, "Cache-Control": "no-store" } });
      const car = String(url.searchParams.get("car") || "").trim().slice(0, 80);
      if (!car) return Response.json({ ok: false, error: "Car is required" }, { status: 400, headers: { ...cors, "Cache-Control": "no-store" } });
      this.ensurePlayerRecordIndex();
      const rows = this.ctx.storage.sql.exec(`SELECT player_key, nickname, race_id, race_number, finished_at, position, race_time, car_model FROM player_race_records WHERE lower(car_model) = lower(?) LIMIT 10000`, car).toArray();
      const bestByRace = new Map();
      for (const row of rows) {
        const ms = raceTimeMilliseconds(row.race_time);
        const key = String(row.player_key || "");
        if (!key || !ms) continue;
        const record = { playerKey: key, nickname: String(row.nickname || key), car: String(row.car_model || car), raceId: String(row.race_id || ""), raceNumber: Number(row.race_number) || 0, finishedAt: Number(row.finished_at) || 0, position: String(row.position || ""), time: String(row.race_time || ""), timeMs: ms };
        bestByRace.set(key + "|" + record.raceId, record);
      }
      const records = [...bestByRace.values()].sort((a, b) => a.timeMs - b.timeMs || b.finishedAt - a.finishedAt).slice(0, 100);
      return Response.json({ ok: true, car, records, updatedAt: Date.now() }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (request.method === "GET" && url.pathname === "/player-records") {
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const valid = origin && sessionToken ? await verifySignedToken(sessionToken, this.getSigningSecret(), "pub") : false;
      if (!valid) {
        return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { ...cors, "Cache-Control": "no-store" } });
      }
      const nickname = String(url.searchParams.get("nickname") || "").trim().slice(0, 80);
      const playerKey = nickname.toLocaleLowerCase("en-US");
      if (!playerKey) {
        return Response.json({ ok: false, error: "Nickname is required" }, { status: 400, headers: { ...cors, "Cache-Control": "no-store" } });
      }
      this.ensurePlayerRecordIndex();
      const aggregate = this.ctx.storage.sql.exec(
        `SELECT COUNT(*) AS total_races,
          SUM(CASE WHEN is_winner = 1 THEN 1 ELSE 0 END) AS wins,
          SUM(silver_skull) AS silver_skulls, SUM(gold_skull) AS gold_skulls,
          MAX(finished_at) AS updated_at
         FROM player_race_records WHERE player_key = ?`, playerKey
      ).toArray()[0] || {};
      const silverSkullRaceIds = this.ctx.storage.sql.exec(
        "SELECT race_id FROM player_race_records WHERE player_key = ? AND silver_skull = 1", playerKey
      ).toArray().map((row) => String(row.race_id));
      const goldSkullRaceIds = this.ctx.storage.sql.exec(
        "SELECT race_id FROM player_race_records WHERE player_key = ? AND gold_skull = 1", playerKey
      ).toArray().map((row) => String(row.race_id));
      const allWins = this.ctx.storage.sql.exec(
        "SELECT race_id, race_number, finished_at, position, winner_time, nickname, silver_skull, gold_skull FROM player_race_records WHERE player_key = ? AND is_winner = 1",
        playerKey
      ).toArray();
      const best = allWins.map((row) => ({
        id: String(row.race_id), number: Number(row.race_number) || 0,
        finishedAt: Number(row.finished_at) || 0, pos: String(row.position || "1"),
        time: String(row.winner_time || ""), winner: true,
        silverSkullEarned: Number(row.silver_skull) === 1,
        goldSkullEarned: Number(row.gold_skull) === 1,
      })).filter((row) => raceTimeMilliseconds(row.time) > 0)
        .sort((a, b) => raceTimeMilliseconds(a.time) - raceTimeMilliseconds(b.time) || b.finishedAt - a.finishedAt)
        .slice(0, 10);
      const latestRows = this.ctx.storage.sql.exec(
        `SELECT race_id, race_number, finished_at, is_winner, position, race_time, winner_time, nickname, silver_skull, gold_skull
         FROM player_race_records WHERE player_key = ?
         ORDER BY finished_at DESC, race_number DESC LIMIT 10`, playerKey
      ).toArray();
      const latest = latestRows.map((row) => ({
        id: String(row.race_id), number: Number(row.race_number) || 0,
        finishedAt: Number(row.finished_at) || 0, pos: String(row.position || ""),
        time: Number(row.is_winner) ? String(row.winner_time || row.race_time || "") : String(row.race_time || ""),
        winner: Number(row.is_winner) === 1,
        silverSkullEarned: Number(row.silver_skull) === 1,
        goldSkullEarned: Number(row.gold_skull) === 1,
      }));
      const activeDays = new Map();
      allWins.forEach((row) => {
        const ms = raceTimeMilliseconds(row.winner_time);
        const at = Number(row.finished_at) || 0;
        if (!ms || !at) return;
        const day = new Date(at).toISOString().slice(0, 10);
        activeDays.set(day, (activeDays.get(day) || 0) + ms);
      });
      const average = activeDays.size
        ? Math.round(Array.from(activeDays.values()).reduce((sum, ms) => sum + ms, 0) / activeDays.size)
        : 0;
      const avgMinutes = Math.floor(average / 60000);
      const avgSeconds = Math.round((average % 60000) / 1000);
      return Response.json({
        ok: true, nickname: latestRows[0]?.nickname || allWins[0]?.nickname || nickname,
        totalRaces: Number(aggregate.total_races) || 0, wins: Number(aggregate.wins) || 0,
        silverSkulls: Number(aggregate.silver_skulls) || 0, goldSkulls: Number(aggregate.gold_skulls) || 0,
        silverSkullRaceIds, goldSkullRaceIds,
        bestTime: best[0]?.time || "", latest, best,
        avgRaceTimePerActiveDay: activeDays.size ? `${avgMinutes}m ${String(avgSeconds).padStart(2, "0")}s` : "—",
        updatedAt: Number(aggregate.updated_at) || Date.now(),
      }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (request.method === "GET" && url.pathname === "/archive") {
      const providedKey = url.searchParams.get("k") || "";
      const sessionToken = request.headers.get("X-Wotan-Session") || "";
      const validSess = origin && sessionToken ? await verifySignedToken(sessionToken, this.getSigningSecret(), "pub") : false;
      const validKey = providedKey ? await verifyStaticSecret(providedKey, this.env.WIDGET_KEY) : false;
      if (!validSess && !validKey) {
        return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { ...cors, "Cache-Control": "no-store" } });
      }
      const limit = Math.max(1, Math.min(500, Number(url.searchParams.get("limit")) || 200));
      const rows = this.ctx.storage.sql.exec(
        "SELECT id, race_number, finished_at, payload FROM archived_races ORDER BY race_number DESC, finished_at DESC LIMIT ?",
        limit
      ).toArray();
      const drvIdx = new Map();
      const drivers = [];
      const did = (name) => {
        const s = String(name || "");
        if (!drvIdx.has(s)) {
          drvIdx.set(s, drivers.length);
          drivers.push(s);
        }
        return drvIdx.get(s);
      };
      const outRaces = [];
      for (const row of rows) {
        try {
          const item = JSON.parse(row.payload);
          if (item && Array.isArray(item.rRec) && Array.isArray(item.rDrv)) {
            const exp = expandRaceV2(item.rRec, item.rDrv);
            const players = (exp.players || []).map((p) => {
              const st = p.state === "racing" ? 1 : p.state === "dnf" ? 2 : p.state === "dq" ? 3 : 0;
              let flags = st;
              if (p.censored) flags |= 4;
              if (p.promotedFromBan) flags |= 8;
              const pay = Number(String(p.pay || "").replace(/[^0-9]/g, "")) || 0;
              const rowT = [Number.isFinite(Number(p.pos)) && String(p.pos).match(/^\d+$/) ? Number(p.pos) : p.pos, did(p.name), p.time || ""];
              if (flags) { rowT.push(pay, flags); }
              else if (pay > 0) { rowT.push(pay); }
              return rowT;
            });
            const wp = Number(String(exp.winnerPrize || "").replace(/[^0-9]/g, "")) || 0;
            const recOut = [
              exp.raceNumber || 0,
              exp.id || row.id,
              exp.finishedAt || 0,
              exp.winner ? did(exp.winner) : -1,
              exp.winnerTime || "",
              wp,
              exp.kind === "Highway Race" ? "" : (exp.kind || ""),
              exp.where === "Bayview Highway" ? "" : (exp.where || ""),
              exp.final ? 1 : 0,
              players,
            ];
            if (exp.banAlert) recOut.push([exp.banAlert.disqualifiedCount || 0, exp.banAlert.disqualifiedPositions || [], exp.banAlert.promotedWinner ? 1 : 0, exp.banAlert.promotedTop3Positions || []]);
            outRaces.push(recOut);
          }
        } catch {}
      }
      return new Response(JSON.stringify({ v: 2, d: drivers, r: outRaces }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    if (request.method === "POST" && url.pathname === "/archive-batch") {
      const authorized = await verifyBearerToken(request.headers.get("Authorization"), this.env.PUSH_TOKEN);
      if (!authorized) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      let raw;
      try {
        raw = await readJsonBody(request);
      } catch {
        return Response.json({ ok: false, error: "Invalid archive JSON body" }, { status: 400 });
      }
      const drivers = Array.isArray(raw && raw.d) ? raw.d : [];
      const races = Array.isArray(raw && raw.r) ? raw.r : [];
      let stored = 0;
      this.ensurePlayerRecordIndex();
      for (const rec of races) {
        if (!Array.isArray(rec) || rec.length < 3) continue;
        const rnum = Number(rec[0]) || 0;
        const rid = String(rec[1] || "").trim();
        const finAt = Number(rec[2]) || 0;
        if (!rid) continue;
        const archivedPayload = JSON.stringify({ rDrv: drivers, rRec: rec });
        // The primary key starts with player_key. A delete by race_id alone
        // scans the entire player index on every archived race.
        const previous = this.ctx.storage.sql.exec(
          "SELECT payload FROM archived_races WHERE id = ?", rid
        ).toArray()[0];
        if (previous) {
          try {
            const old = JSON.parse(previous.payload);
            const race = expandRaceV2(old.rRec, old.rDrv || []);
            const keys = new Set((race.players || [])
              .filter((p) => !p.censored && !p.banned)
              .map((p) => String(p.name || "").trim().toLocaleLowerCase("en-US"))
              .filter(Boolean));
            const winner = String(race.winner || "").trim().toLocaleLowerCase("en-US");
            if (winner) keys.add(winner);
            for (const key of keys) {
              this.ctx.storage.sql.exec(
                "DELETE FROM player_race_records WHERE player_key = ? AND race_id = ?", key, rid
              );
            }
          } catch {
            return Response.json({ ok: false, error: "Invalid previous archive record" }, { status: 500 });
          }
        }
        this.ctx.storage.sql.exec(
          "INSERT OR REPLACE INTO archived_races (id, race_number, finished_at, payload) VALUES (?, ?, ?, ?)",
          rid,
          rnum,
          finAt,
          archivedPayload
        );
        await this.storePlayerRaceRecords(rec, drivers, rid);
        stored++;
      }
      return Response.json({ ok: true, stored });
    }

    if (request.method === "POST" && url.pathname === "/push") {
      const authorized = await verifyBearerToken(request.headers.get("Authorization"), this.env.PUSH_TOKEN);
      if (!authorized) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      }
      let raw;
      try {
        raw = await readJsonBody(request);
      } catch {
        return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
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

      const hasObs = this.ctx.getWebSockets("obs").length > 0;
      const obsTicket = hasObs ? await signToken(this.getSigningSecret(), "obs", OBS_TICKET_TTL_SEC) : null;
      const pubMsg = JSON.stringify({ type: "snapshot", data: saved });
      const obsMsg = hasObs ? JSON.stringify({ type: "snapshot", data: expandBoardV2(saved), ticket: obsTicket }) : null;
      let notified = 0;

      for (const ws of this.ctx.getWebSockets()) {
        try {
          const tags = this.ctx.getTags(ws);
          ws.send(tags.includes("obs") && obsMsg ? obsMsg : pubMsg);
          notified++;
        } catch {
          try { ws.close(1011, "Send failed"); } catch {}
        }
      }
      const countOut = Number.isFinite(saved.n) ? saved.n : (saved.totalRaces || 0);
      console.log(JSON.stringify({ event: "bayview_live_push", revision, totalRaces: countOut, wireBytes: jsonText.length, notified }));
      return Response.json({ ok: true, revision, totalRaces: countOut, wireBytes: jsonText.length, notified });
    }

    return Response.json({ ok: false, error: "Forbidden" }, { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow" } });
  }

  async webSocketMessage(ws, message) {
    if (message === "ping" || message === '{"type":"ping"}') {
      try {
        const tags = this.ctx.getTags(ws);
        if (tags.includes("obs")) {
          const freshTicket = await signToken(this.getSigningSecret(), "obs", OBS_TICKET_TTL_SEC);
          ws.send(JSON.stringify({ type: "pong", ticket: freshTicket }));
        } else {
          ws.send('{"type":"pong"}');
        }
      } catch {}
    }
  }

  webSocketClose(ws, code, reason) {
    try { ws.close(code, reason); } catch {}
  }

  webSocketError(ws) {
    try { ws.close(1011, "WebSocket error"); } catch {}
  }
}

function rotationPeerUrls(env) {
  return String(env.ROTATION_PEERS || "")
    .split(/[\s,;]+/)
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter((value) => /^https:\/\//i.test(value));
}

function rotationReadPeerUrls(env, writePeers = rotationPeerUrls(env)) {
  const configured = String(env.ROTATION_READ_PEERS || "")
    .split(/[\s,;]+/)
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter((value) => /^https:\/\//i.test(value));
  return [...new Set([...writePeers, ...configured])];
}

function stableShardIndex(value, count) {
  let hash = 2166136261;
  for (const char of String(value || "")) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % Math.max(1, count);
}

async function rotationForward(url, request, body) {
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  const init = { method: request.method, headers, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = body;
  return fetch(url, init);
}

async function rotationFetch(request, env, stub) {
  const url = new URL(request.url);
  const origin = isAllowedOrigin(request);
  const cors = baseCorsHeaders(origin);
  const peers = rotationPeerUrls(env);
  const readPeers = rotationReadPeerUrls(env, peers);
  const isCoordinator = String(env.ROTATION_ROLE || "primary").toLowerCase() !== "shard";

  if (request.method === "OPTIONS") {
    if (!origin) return new Response("Forbidden", { status: 403, headers: { "X-Robots-Tag": "noindex" } });
    return new Response(null, { status: 204, headers: cors });
  }

  // These two routes do not need SQLite and remain available while one account
  // is at its daily Durable Object write limit.
  if (request.method === "GET" && url.pathname === "/health") {
    return Response.json({ ok: true, worker: "wotan-bayview-live", rotation: isCoordinator ? "coordinator" : "shard", peers: peers.length, readPeers: readPeers.length, archiveRouting: "stable-id-v1" }, {
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }
  if (request.method === "GET" && url.pathname === "/session") {
    if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
    const secret = env.WIDGET_KEY || env.PUSH_TOKEN || "";
    if (!secret) return Response.json({ ok: false, error: "Session signing secret is not configured" }, { status: 503, headers: cors });
    const token = await signToken(secret, "pub", PUB_TOKEN_TTL_SEC);
    return Response.json({ ok: true, token, expiresIn: PUB_TOKEN_TTL_SEC }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  // Subscribe to the coordinator first: normal pushes are accepted there and
  // its Durable Object broadcasts each new snapshot to connected live pages.
  // If the coordinator cannot accept a socket, try the read shards as fallback.
  if (request.method === "GET" && url.pathname === "/ws" && isCoordinator && readPeers.length) {
    const token = url.searchParams.get("st") || "";
    if (!origin || !(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) {
      return new Response("Forbidden", { status: 403, headers: cors });
    }
    try {
      const response = await stub.fetch(request.clone());
      if (response && response.status === 101) return response;
    } catch {}
    for (const peer of readPeers) {
      try {
        const response = await rotationForward(peer + url.pathname + url.search, request, null);
        if (response && response.status === 101) return response;
      } catch {}
    }
  }

  if (!isCoordinator || !peers.length) return stub.fetch(request);

  if (request.method === "GET" && url.pathname === "/data") {
    if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
    const token = request.headers.get("X-Wotan-Session") || "";
    if (!(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) {
      return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
    }
    const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
    const snapshots = [];
    for (const response of candidates) {
      if (!response || !response.ok) continue;
      try { snapshots.push(await response.json()); } catch {}
    }
    if (!snapshots.length) return Response.json({ ok: false, error: "All rotation stores are unavailable" }, { status: 503, headers: cors });
    const snapshotTimestamp = (snapshot) => {
      const numeric = Number(snapshot && snapshot.u);
      if (Number.isFinite(numeric) && numeric > 0) return numeric;
      const parsed = Date.parse(snapshot && snapshot.updatedAt || "");
      return Number.isFinite(parsed) ? parsed : 0;
    };
    snapshots.sort((a, b) => snapshotTimestamp(b) - snapshotTimestamp(a) || Number(b.revision || 0) - Number(a.revision || 0));
    return Response.json(snapshots[0], { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  if (request.method === "GET" && url.pathname === "/player-records") {
    if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
    const token = request.headers.get("X-Wotan-Session") || "";
    if (!(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
    const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
    const records = [];
    for (const response of candidates) {
      if (!response || !response.ok) continue;
      try { const item = await response.json(); if (item && item.ok) records.push(item); } catch {}
    }
    if (!records.length) return Response.json({ ok: false, error: "No rotation store has player records" }, { status: 503, headers: cors });
    const latestById = new Map();
    const bestById = new Map();
    const silverSkullRaceIds = new Set();
    const goldSkullRaceIds = new Set();
    for (const record of records) {
      for (const race of Array.isArray(record.latest) ? record.latest : []) if (race && race.id) latestById.set(String(race.id), race);
      for (const race of Array.isArray(record.best) ? record.best : []) if (race && race.id) bestById.set(String(race.id), race);
      for (const id of Array.isArray(record.silverSkullRaceIds) ? record.silverSkullRaceIds : []) silverSkullRaceIds.add(String(id));
      for (const id of Array.isArray(record.goldSkullRaceIds) ? record.goldSkullRaceIds : []) goldSkullRaceIds.add(String(id));
    }
    const latest = [...latestById.values()].sort((a, b) => Number(b.finishedAt || 0) - Number(a.finishedAt || 0) || Number(b.number || 0) - Number(a.number || 0)).slice(0, 10);
    const best = [...bestById.values()].sort((a, b) => raceTimeMilliseconds(a.time) - raceTimeMilliseconds(b.time) || Number(b.finishedAt || 0) - Number(a.finishedAt || 0)).slice(0, 10);
    return Response.json({ ...records[0], totalRaces: records.reduce((sum, record) => sum + (Number(record.totalRaces) || 0), 0), wins: records.reduce((sum, record) => sum + (Number(record.wins) || 0), 0), silverSkulls: silverSkullRaceIds.size || records.reduce((sum, record) => sum + (Number(record.silverSkulls) || 0), 0), goldSkulls: goldSkullRaceIds.size || records.reduce((sum, record) => sum + (Number(record.goldSkulls) || 0), 0), bestTime: best[0]?.time || records[0].bestTime || "", latest, best, updatedAt: Math.max(...records.map((record) => Number(record.updatedAt) || 0)) }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  if (request.method === "GET" && url.pathname === "/skull-ranking") {
    if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
    const token = request.headers.get("X-Wotan-Session") || "";
    if (!(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
    const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
    const players = new Map();
    for (const response of candidates) {
      if (!response || !response.ok) continue;
      try {
        const payload = await response.json();
        for (const item of Array.isArray(payload && payload.ranking) ? payload.ranking : []) {
          const key = String(item.playerKey || "").trim().toLowerCase();
          if (!key) continue;
          if (!players.has(key)) players.set(key, { nickname: String(item.nickname || key), silverIds: new Set(), goldIds: new Set() });
          const player = players.get(key);
          for (const id of item.silverSkullRaceIds || []) player.silverIds.add(String(id));
          for (const id of item.goldSkullRaceIds || []) player.goldIds.add(String(id));
        }
      } catch {}
    }
    const ranking = [...players.values()].map((player) => ({ nickname: player.nickname, silverSkulls: player.silverIds.size, goldSkulls: player.goldIds.size }))
      .filter((player) => player.silverSkulls || player.goldSkulls)
      .sort((a, b) => b.goldSkulls - a.goldSkulls || b.silverSkulls - a.silverSkulls || a.nickname.localeCompare(b.nickname)).slice(0, 500);
    return Response.json({ ok: true, ranking, updatedAt: Date.now() }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  if (request.method === "GET" && url.pathname === "/car-records") {
    if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
    const token = request.headers.get("X-Wotan-Session") || "";
    if (!(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
    const car = String(url.searchParams.get("car") || "").trim().slice(0, 80);
    if (!car) return Response.json({ ok: false, error: "Car is required" }, { status: 400, headers: cors });
    const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
    const bestByRace = new Map();
    for (const response of candidates) {
      if (!response || !response.ok) continue;
      try {
        const payload = await response.json();
        for (const row of Array.isArray(payload && payload.records) ? payload.records : []) {
          const key = String(row.playerKey || "").trim().toLowerCase();
          const ms = raceTimeMilliseconds(row.time);
          if (!key || !ms) continue;
          const raceKey = key + "|" + String(row.raceId || "");
          const previous = bestByRace.get(raceKey);
          if (!previous || ms < raceTimeMilliseconds(previous.time)) bestByRace.set(raceKey, { ...row, timeMs: ms });
        }
      } catch {}
    }
    const records = [...bestByRace.values()].sort((a, b) => a.timeMs - b.timeMs || Number(b.finishedAt || 0) - Number(a.finishedAt || 0)).slice(0, 10);
    return Response.json({ ok: true, car, records, updatedAt: Date.now() }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  if (request.method === "GET" && url.pathname === "/archive") {
    const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
    const requireComplete = url.searchParams.get("reconcile") === "1";
    const allDrivers = [];
    const driverIds = new Map();
    const allRaces = new Map();
    for (const response of candidates) {
      if (!response || !response.ok) {
        if (requireComplete) return Response.json({ ok: false, error: "Archive store unavailable" }, { status: 503 });
        continue;
      }
      try {
        const archive = await response.json();
        if (!archive || archive.v !== 2 || !Array.isArray(archive.r)) {
          if (requireComplete) return Response.json({ ok: false, error: "Invalid archive response" }, { status: 503 });
          continue;
        }
        const remap = (index) => {
          const name = Array.isArray(archive.d) ? archive.d[Number(index)] : "";
          if (!name) return -1;
          if (!driverIds.has(name)) { driverIds.set(name, allDrivers.length); allDrivers.push(name); }
          return driverIds.get(name);
        };
        for (const sourceRace of archive.r) {
          if (!Array.isArray(sourceRace)) continue;
          const race = sourceRace.map((value) => Array.isArray(value) ? value.map((item) => Array.isArray(item) ? item.map((cell) => cell) : item) : value);
          race[3] = remap(race[3]);
          if (Array.isArray(race[9])) race[9] = race[9].map((player) => { if (!Array.isArray(player)) return player; const copy = player.slice(); copy[1] = remap(player[1]); return copy; });
          allRaces.set(String(race[1] || race[0]), race);
        }
      } catch {
        if (requireComplete) return Response.json({ ok: false, error: "Invalid archive response" }, { status: 503 });
      }
    }
    const limit = Math.max(1, Math.min(500, Number(url.searchParams.get("limit")) || 200));
    const races = [...allRaces.values()].sort((a, b) => Number(b[0]) - Number(a[0]) || Number(b[2]) - Number(a[2])).slice(0, limit);
    return new Response(JSON.stringify({ v: 2, d: allDrivers, r: races, ...(requireComplete ? { complete: true } : {}) }), { headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  }

  if (request.method === "POST" && url.pathname === "/push") {
    if (!(await verifyBearerToken(request.headers.get("Authorization"), env.PUSH_TOKEN))) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.clone().arrayBuffer();
    const destinations = [
      (currentRequest) => stub.fetch(currentRequest),
      ...peers.map((peer) => (currentRequest) => rotationForward(peer + "/push", request, body)),
    ];
    for (let index = 0; index < destinations.length; index++) {
      try {
        const response = await destinations[index](request.clone());
        if (response && response.ok) return response;
        const detail = response ? (await response.text().catch(() => "")).slice(0, 240) : "No response";
        console.error(JSON.stringify({ event: "rotation_push_rejected", destination: index === 0 ? "primary" : `peer-${index}`, status: response?.status || 0, detail }));
      } catch (error) {
        console.error(JSON.stringify({ event: "rotation_push_failed", destination: index === 0 ? "primary" : `peer-${index}`, error: error instanceof Error ? error.message.slice(0, 240) : String(error).slice(0, 240) }));
      }
    }
    return Response.json({ ok: false, error: "No rotation store accepted the board snapshot" }, { status: 503 });
  }

  if (request.method === "POST" && url.pathname === "/archive-batch") {
    if (!(await verifyBearerToken(request.headers.get("Authorization"), env.PUSH_TOKEN))) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    let payload;
    // The host sends this endpoint as gzip-compressed JSON. Request.json()
    // does not decode Content-Encoding in Workers, so use the same gzip-aware
    // reader as the Durable Object ingestion route.
    try { payload = await readJsonBody(request.clone()); }
    catch { return Response.json({ ok: false, error: "Invalid archive JSON body" }, { status: 400 }); }
    const drivers = Array.isArray(payload && payload.d) ? payload.d : [];
    const races = Array.isArray(payload && payload.r) ? payload.r : [];
    if (!races.length) return Response.json({ ok: true, stored: 0, totalArchived: 0 });
    const groups = Array.from({ length: peers.length + 1 }, () => []);
    for (const race of races) {
      const raceId = String(Array.isArray(race) ? race[1] : "");
      const finishedAt = Number(Array.isArray(race) ? race[2] : 0) || 0;
      // The primary exhausted its daily SQL read allowance. Only races
      // finished after this deployment use the available race shard.
      // Older IDs retain their original destination on every retry.
      const temporaryShardWindow = peers.length > 0
        && finishedAt >= Date.parse("2026-12-19T19:50:00Z")
        && finishedAt < Date.parse("2026-12-20T00:00:00Z");
      const idx = temporaryShardWindow ? 1 : stableShardIndex(raceId || (race && race[0]), groups.length);
      groups[idx].push(race);
    }
    const batches = groups.map((group, shardIndex) => ({ shardIndex, d: drivers, r: group })).filter((group) => group.r.length);
    let stored = 0;
    let failed = 0;
    const failures = [];
    const acceptedIds = [];
    for (const batch of batches) {
      const destinationIndex = batch.shardIndex;
      const payloadText = JSON.stringify({ d: batch.d, r: batch.r });
      // A lost response may follow a successful write. Never retry the same
      // race on another shard, which would create a second copy.
      let response = null;
      let failureReason = "";
      try {
        const localHeaders = new Headers(request.headers);
        localHeaders.delete("content-length");
        localHeaders.delete("host");
        response = destinationIndex === 0
          ? await stub.fetch(new Request(request.url, { method: "POST", headers: localHeaders, body: payloadText }))
          : await rotationForward(peers[destinationIndex - 1] + "/archive-batch", request, payloadText);
      } catch (error) {
        failureReason = String(error).slice(0, 250);
        console.error(JSON.stringify({ event: "archive_shard_failed", shard: destinationIndex, error: String(error).slice(0, 250) }));
        response = null;
      }
      if (response && response.ok) {
        let receipt = null;
        try { receipt = await response.json(); } catch {}
        if (receipt && receipt.ok === true && Number(receipt.stored) === batch.r.length) {
          stored += batch.r.length;
          acceptedIds.push(...batch.r.map((race) => String(race[1])));
          continue;
        }
        failed += batch.r.length;
        failures.push({ shard: destinationIndex, status: 502 });
      } else {
        failed += batch.r.length;
        failures.push({ shard: destinationIndex, status: response?.status || 0, ...(failureReason ? { reason: failureReason } : {}) });
      }
    }
    return Response.json({ ok: failed === 0, stored, failed, failures, acceptedIds, totalRaces: races.length, strategy: "stable-race-shard" }, { status: failed ? 503 : 200 });
  }

  if (url.pathname === "/timer") {
    if (request.method === "GET") {
      if (!origin) return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403, headers: cors });
      const token = request.headers.get("X-Wotan-Session") || "";
      if (!(await verifySignedToken(token, env.WIDGET_KEY || env.PUSH_TOKEN || "", "pub"))) return Response.json({ ok: false, error: "Invalid or expired session" }, { status: 403, headers: cors });
      const candidates = await Promise.all([stub.fetch(request.clone()).catch(() => null), ...readPeers.map((peer) => rotationForward(peer + url.pathname + url.search, request, null).catch(() => null))]);
      for (const response of candidates) if (response && response.ok) return response;
      return Response.json({ ok: false, error: "All rotation stores are unavailable" }, { status: 503, headers: cors });
    }
    if (request.method === "POST" && await verifyBearerToken(request.headers.get("Authorization"), env.PUSH_TOKEN)) {
      const body = await request.clone().arrayBuffer();
      const destinations = [
        (currentRequest) => stub.fetch(currentRequest),
        ...peers.map((peer) => (currentRequest) => rotationForward(peer + "/timer", request, body)),
      ];
      for (const send of destinations) {
        try {
          const response = await send(request.clone());
          if (response && response.ok) return response;
        } catch {}
      }
      return Response.json({ ok: false, error: "No rotation store accepted the timer" }, { status: 503 });
    }
  }

  return stub.fetch(request);
}

export class NicknameClaims {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    const tables = new Set(this.sql.exec("SELECT name FROM sqlite_schema WHERE type = 'table'").toArray().map((row) => String(row.name)));
    const schema = [
      ["mapped_nicknames", "CREATE TABLE mapped_nicknames (nickname_key TEXT PRIMARY KEY, nickname TEXT NOT NULL)"],
      ["roster_state", "CREATE TABLE roster_state (id INTEGER PRIMARY KEY CHECK (id = 1), revision TEXT NOT NULL, updated_at INTEGER NOT NULL)"],
      ["nickname_claims", "CREATE TABLE nickname_claims (nickname_key TEXT PRIMARY KEY, discord_id TEXT NOT NULL UNIQUE, nickname TEXT NOT NULL, claimed_at INTEGER NOT NULL)"],
      ["member_car_slots", "CREATE TABLE member_car_slots (discord_id TEXT PRIMARY KEY, primary_role_id TEXT NOT NULL, backup_role_id TEXT NOT NULL, updated_at INTEGER NOT NULL)"],
      ["member_cleanup_config", "CREATE TABLE member_cleanup_config (id INTEGER PRIMARY KEY CHECK (id = 1), guild_id TEXT NOT NULL, initialized INTEGER NOT NULL DEFAULT 0)"],
      ["guild_member_presence", "CREATE TABLE guild_member_presence (discord_id TEXT PRIMARY KEY, joined_at TEXT NOT NULL)"],
      ["member_cleanup_pending", "CREATE TABLE member_cleanup_pending (discord_id TEXT PRIMARY KEY, clean_scans INTEGER NOT NULL DEFAULT 0, detected_at INTEGER NOT NULL)"],
      ["member_cleanup_departed", "CREATE TABLE member_cleanup_departed (discord_id TEXT PRIMARY KEY, detected_at INTEGER NOT NULL)"],
    ];
    for (const [name, statement] of schema) if (!tables.has(name)) this.sql.exec(statement);
  }

  nicknameKey(value) {
    return String(value || "").normalize("NFKC").toLocaleLowerCase("en-US");
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let body;
    try { body = await request.json(); } catch { return Response.json({ ok: false, error: "Invalid JSON." }, { status: 400 }); }

    if (url.pathname === "/export-all") {
      const tables = ["mapped_nicknames", "roster_state", "nickname_claims", "member_car_slots", "member_cleanup_config", "guild_member_presence", "member_cleanup_pending", "member_cleanup_departed"];
      const snapshot = Object.fromEntries(tables.map((table) => [table, this.sql.exec(`SELECT * FROM ${table}`).toArray()]));
      return Response.json({ ok: true, snapshot });
    }

    if (url.pathname === "/import-all") {
      const snapshot = body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {};
      const schemas = {
        mapped_nicknames: ["nickname_key", "nickname"],
        roster_state: ["id", "revision", "updated_at"],
        nickname_claims: ["nickname_key", "discord_id", "nickname", "claimed_at"],
        member_car_slots: ["discord_id", "primary_role_id", "backup_role_id", "updated_at"],
        member_cleanup_config: ["id", "guild_id", "initialized"],
        guild_member_presence: ["discord_id", "joined_at"],
        member_cleanup_pending: ["discord_id", "clean_scans", "detected_at"],
        member_cleanup_departed: ["discord_id", "detected_at"]
      };
      const imported = this.ctx.storage.transactionSync(() => {
        const totals = {};
        for (const [table, columns] of Object.entries(schemas)) {
          let count = 0;
          const values = columns.map(() => "?").join(", ");
          const names = columns.join(", ");
          for (const row of Array.isArray(snapshot[table]) ? snapshot[table] : []) {
            if (!row || columns.some((column) => row[column] === undefined)) continue;
            const result = this.sql.exec(`INSERT OR IGNORE INTO ${table} (${names}) VALUES (${values})`, ...columns.map((column) => row[column]));
            count += Number(result.rowsWritten || 0);
          }
          totals[table] = count;
        }
        return totals;
      });
      return Response.json({ ok: true, imported });
    }

    if (url.pathname === "/member-cleanup/register-guild") {
      const guildId = String(body.guildId || "").trim();
      if (!/^\d{17,20}$/.test(guildId)) return Response.json({ ok: false, error: "Invalid Discord server." }, { status: 400 });
      const current = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (current && String(current.guild_id) !== guildId) return Response.json({ ok: false, error: "Member cleanup is already linked to another Discord server." }, { status: 409 });
      this.sql.exec("INSERT OR IGNORE INTO member_cleanup_config (id, guild_id, initialized) VALUES (1, ?, 0)", guildId);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/member-cleanup/get-guild") {
      const current = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      return Response.json({ ok: true, guildId: current?.guild_id || "" });
    }

    if (url.pathname === "/member-cleanup/prune") {
      const guildId = String(body.guildId || "").trim();
      const members = Array.isArray(body.members) ? body.members : [];
      if (!/^\d{17,20}$/.test(guildId) || members.length < 1 || members.length > 50000) {
        return Response.json({ ok: false, error: "Invalid Discord member snapshot." }, { status: 400 });
      }
      const currentConfig = this.sql.exec("SELECT guild_id, initialized FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (!currentConfig || String(currentConfig.guild_id) !== guildId) return Response.json({ ok: false, error: "Discord server is not registered for member cleanup." }, { status: 409 });
      const snapshot = new Map();
      for (const member of members) {
        const discordId = String(member?.discordId || "").trim();
        const joinedAt = String(member?.joinedAt || "").trim();
        if (!/^\d{17,20}$/.test(discordId) || !Number.isFinite(Date.parse(joinedAt))) {
          return Response.json({ ok: false, error: "Discord member snapshot contains an invalid entry." }, { status: 400 });
        }
        snapshot.set(discordId, joinedAt);
      }
      if (!snapshot.size) return Response.json({ ok: false, error: "Discord member snapshot is empty." }, { status: 400 });

      const result = this.ctx.storage.transactionSync(() => {
        const initialized = Number(currentConfig.initialized) === 1;
        const previous = new Map(this.sql.exec("SELECT discord_id, joined_at FROM guild_member_presence").toArray().map((row) => [String(row.discord_id), String(row.joined_at)]));
        const registrationWasCompletedAfterJoin = (discordId, joinedAt) => {
          const joinedAtMs = Date.parse(joinedAt);
          if (!Number.isFinite(joinedAtMs)) return false;
          const claim = this.sql.exec("SELECT claimed_at FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
          const slots = this.sql.exec("SELECT updated_at FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
          return Boolean(claim && slots && Number(claim.claimed_at) >= joinedAtMs && Number(slots.updated_at) >= joinedAtMs);
        };
        const rejoinedIds = new Set();
        if (initialized) {
          for (const [discordId, joinedAt] of snapshot) {
            const previousJoinedAt = previous.get(discordId);
            const wasDeparted = Boolean(this.sql.exec("SELECT discord_id FROM member_cleanup_departed WHERE discord_id = ?", discordId).toArray()[0]);
            if ((previousJoinedAt && previousJoinedAt !== joinedAt) || (!previousJoinedAt && wasDeparted)) {
              if (registrationWasCompletedAfterJoin(discordId, joinedAt)) {
                this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
              } else {
                rejoinedIds.add(discordId);
                this.sql.exec("INSERT OR IGNORE INTO member_cleanup_pending (discord_id, clean_scans, detected_at) VALUES (?, 0, ?)", discordId, Date.now());
              }
              this.sql.exec("DELETE FROM member_cleanup_departed WHERE discord_id = ?", discordId);
            }
          }
        }
        for (const [discordId, joinedAt] of snapshot) {
          const isPending = Boolean(this.sql.exec("SELECT discord_id FROM member_cleanup_pending WHERE discord_id = ?", discordId).toArray()[0]);
          if (isPending && registrationWasCompletedAfterJoin(discordId, joinedAt)) {
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
          }
        }
        const affected = new Set([
          ...this.sql.exec("SELECT discord_id FROM nickname_claims").toArray().map((row) => String(row.discord_id)),
          ...this.sql.exec("SELECT discord_id FROM member_car_slots").toArray().map((row) => String(row.discord_id))
        ]);
        const departedOrRejoined = new Set();
        for (const discordId of affected) {
          const currentJoinedAt = snapshot.get(discordId);
          const previousJoinedAt = previous.get(discordId);
          const membershipChanged = initialized && previousJoinedAt && previousJoinedAt !== currentJoinedAt;
          const completedAfterJoin = currentJoinedAt && registrationWasCompletedAfterJoin(discordId, currentJoinedAt);
          if (!currentJoinedAt || (membershipChanged && !completedAfterJoin)) {
            departedOrRejoined.add(discordId);
            this.sql.exec("DELETE FROM nickname_claims WHERE discord_id = ?", discordId);
            this.sql.exec("DELETE FROM member_car_slots WHERE discord_id = ?", discordId);
            if (!currentJoinedAt) this.sql.exec("INSERT OR IGNORE INTO member_cleanup_departed (discord_id, detected_at) VALUES (?, ?)", discordId, Date.now());
          }
        }
        for (const [discordId, joinedAt] of snapshot) {
          const previousJoinedAt = previous.get(discordId);
          if (!previousJoinedAt || previousJoinedAt !== joinedAt) {
            this.sql.exec("INSERT INTO guild_member_presence (discord_id, joined_at) VALUES (?, ?) ON CONFLICT(discord_id) DO UPDATE SET joined_at = excluded.joined_at", discordId, joinedAt);
          }
        }
        for (const discordId of previous.keys()) {
          if (!snapshot.has(discordId)) {
            this.sql.exec("DELETE FROM guild_member_presence WHERE discord_id = ?", discordId);
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
            this.sql.exec("INSERT OR IGNORE INTO member_cleanup_departed (discord_id, detected_at) VALUES (?, ?)", discordId, Date.now());
          }
        }
        if (!initialized) this.sql.exec("UPDATE member_cleanup_config SET initialized = 1 WHERE id = 1");
        const pendingIds = this.sql.exec("SELECT discord_id FROM member_cleanup_pending").toArray().map((row) => String(row.discord_id));
        return { cleared: departedOrRejoined.size, members: snapshot.size, rejoined: rejoinedIds.size, pendingIds };
      });
      return Response.json({ ok: true, ...result });
    }

    if (url.pathname === "/member-cleanup/confirm-clean") {
      const guildId = String(body.guildId || "").trim();
      const discordIds = Array.isArray(body.discordIds) ? body.discordIds : [];
      const currentConfig = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (!/^\d{17,20}$/.test(guildId) || !currentConfig || String(currentConfig.guild_id) !== guildId
          || !discordIds.length || discordIds.length > 10000 || discordIds.some((id) => !/^\d{17,20}$/.test(String(id)))) {
        return Response.json({ ok: false, error: "Invalid returning-member cleanup confirmation." }, { status: 400 });
      }
      const stillPending = this.ctx.storage.transactionSync(() => {
        for (const value of discordIds) {
          const discordId = String(value);
          const pending = this.sql.exec("SELECT clean_scans FROM member_cleanup_pending WHERE discord_id = ?", discordId).toArray()[0];
          if (!pending) continue;
          const nextCleanScans = Number(pending.clean_scans || 0) + 1;
          // Reset a returning member once, then remove them from the pending
          // queue immediately so a later legitimate registration is retained.
          if (nextCleanScans >= 1) {
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
          } else {
            this.sql.exec("UPDATE member_cleanup_pending SET clean_scans = ? WHERE discord_id = ?", nextCleanScans, discordId);
          }
        }
        return Number(this.sql.exec("SELECT COUNT(*) AS total FROM member_cleanup_pending").toArray()[0]?.total || 0);
      });
      return Response.json({ ok: true, stillPending });
    }

    if (url.pathname === "/car-slots/get") {
      const discordId = String(body.discordId || "").trim();
      if (!/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid Discord account." }, { status: 400 });
      const row = this.sql.exec("SELECT primary_role_id, backup_role_id FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
      return Response.json({ ok: true, slots: { primaryRoleId: row?.primary_role_id || "", backupRoleId: row?.backup_role_id || "" } });
    }

    if (url.pathname === "/car-slots/set") {
      const discordId = String(body.discordId || "").trim();
      const primaryRoleId = String(body.primaryRoleId || "").trim();
      const backupRoleId = String(body.backupRoleId || "").trim();
      if (!/^\d{17,20}$/.test(discordId) || !/^\d{17,20}$/.test(primaryRoleId)
          || (backupRoleId && !/^\d{17,20}$/.test(backupRoleId)) || primaryRoleId === backupRoleId) {
        return Response.json({ ok: false, error: "Invalid main or backup car role." }, { status: 400 });
      }
      const existing = this.sql.exec("SELECT primary_role_id, backup_role_id FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
      if (existing && String(existing.primary_role_id) === primaryRoleId && String(existing.backup_role_id) === backupRoleId) {
        return Response.json({ ok: true, slots: { primaryRoleId, backupRoleId }, unchanged: true });
      }
      this.sql.exec(
        "INSERT INTO member_car_slots (discord_id, primary_role_id, backup_role_id, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(discord_id) DO UPDATE SET primary_role_id = excluded.primary_role_id, backup_role_id = excluded.backup_role_id, updated_at = excluded.updated_at",
        discordId, primaryRoleId, backupRoleId, Date.now()
      );
      return Response.json({ ok: true, slots: { primaryRoleId, backupRoleId } });
    }

    if (url.pathname === "/sync-roster") {
      const nicknames = Array.isArray(body.nicknames) ? body.nicknames : [];
      const revision = String(body.revision || "");
      if (!/^[a-f0-9]{64}$/i.test(revision) || nicknames.length === 0 || nicknames.length > 50000) {
        return Response.json({ ok: false, error: "Invalid mapped nickname roster." }, { status: 400 });
      }
      const rows = new Map();
      for (const value of nicknames) {
        const nickname = String(value || "").trim();
        const key = this.nicknameKey(nickname);
        if (nickname.length < 2 || nickname.length > 30 || !key) continue;
        if (!rows.has(key)) rows.set(key, nickname);
      }
      if (!rows.size) return Response.json({ ok: false, error: "No usable mapped player nicknames." }, { status: 400 });
      const changed = this.ctx.storage.transactionSync(() => {
        const current = this.sql.exec("SELECT revision FROM roster_state WHERE id = 1").toArray()[0];
        if (current?.revision === revision) return false;
        for (const [key, nickname] of rows) this.sql.exec("INSERT OR IGNORE INTO mapped_nicknames (nickname_key, nickname) VALUES (?, ?)", key, nickname);
        this.sql.exec("INSERT INTO roster_state (id, revision, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, updated_at = excluded.updated_at", revision, Date.now());
        return true;
      });
      const nicknameCount = this.sql.exec("SELECT COUNT(*) AS total FROM mapped_nicknames").toArray()[0]?.total || 0;
      return Response.json({ ok: true, nicknameCount, changed, mode: "append-only" });
    }

    if (url.pathname === "/claim") {
      const nicknameInput = String(body.nickname || "").trim();
      const discordId = String(body.discordId || "").trim();
      const key = this.nicknameKey(nicknameInput);
      if (!key || !/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid nickname or Discord account." }, { status: 400 });
      try {
        const result = this.ctx.storage.transactionSync(() => {
          const mapped = this.sql.exec("SELECT nickname FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
          if (!mapped) return { ok: false, status: 404, error: "This nickname is not in the mapped NFSU2 player database. Use the exact name shown in the friend list." };
          const byNickname = this.sql.exec("SELECT discord_id FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
          if (byNickname && byNickname.discord_id !== discordId) return { ok: false, status: 409, error: "This mapped player nickname is already linked to another Discord account." };
          const byDiscord = this.sql.exec("SELECT nickname_key FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
          if (byDiscord && byDiscord.nickname_key !== key) this.sql.exec("DELETE FROM nickname_claims WHERE discord_id = ?", discordId);
          if (byNickname && byNickname.discord_id === discordId && byDiscord?.nickname_key === key) {
            return { ok: true, nickname: mapped.nickname, alreadyClaimed: true };
          }
          this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?) ON CONFLICT(nickname_key) DO UPDATE SET discord_id = excluded.discord_id, nickname = excluded.nickname, claimed_at = excluded.claimed_at", key, discordId, mapped.nickname, Date.now());
          return { ok: true, nickname: mapped.nickname, alreadyClaimed: Boolean(byNickname && byNickname.discord_id === discordId) };
        });
        return Response.json(result, { status: result.status || (result.ok ? 200 : 409) });
      } catch (error) {
        console.error("Nickname claim transaction failed:", error.message || error);
        return Response.json({ ok: false, error: "The mapped nickname claim could not be saved." }, { status: 500 });
      }
    }

    if (url.pathname === "/import-claims") {
      const claims = Array.isArray(body.claims) ? body.claims : [];
      if (claims.length > 20000) return Response.json({ ok: false, error: "Claim import batch is too large." }, { status: 413 });
      let imported = 0;
      let conflicts = 0;
      let skipped = 0;
      try {
        this.ctx.storage.transactionSync(() => {
          for (const claim of claims) {
            const nicknameInput = String(claim?.nickname || "").trim();
            const discordId = String(claim?.discordId || "").trim();
            const key = this.nicknameKey(nicknameInput);
            if (!key || !/^\d{17,20}$/.test(discordId)) { skipped++; continue; }
            const mapped = this.sql.exec("SELECT nickname FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
            if (!mapped) { skipped++; continue; }
            const byNickname = this.sql.exec("SELECT discord_id FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
            const byDiscord = this.sql.exec("SELECT nickname_key FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
            if ((byNickname && byNickname.discord_id !== discordId) || (byDiscord && byDiscord.nickname_key !== key)) { conflicts++; continue; }
            if (byNickname?.discord_id === discordId) continue;
            this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?)", key, discordId, mapped.nickname, Date.now());
            imported++;
          }
        });
      } catch (error) {
        console.error("Existing nickname claim import failed:", error.message || error);
        return Response.json({ ok: false, error: "Existing nickname claims could not be imported." }, { status: 500 });
      }
      return Response.json({ ok: true, imported, conflicts, skipped });
    }

    return new Response("Not found", { status: 404 });
  }
}

function discordDbKeyMatches(provided, expected) {
  const left = String(provided || "");
  const right = String(expected || "");
  if (!left || !right || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function forwardDiscordDbRequest(request, env) {
  if (!discordDbKeyMatches(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY)) {
    return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const url = new URL(request.url);
  const path = url.pathname.slice("/_discord-db".length);
  if (!path.startsWith("/")) return new Response("Not found", { status: 404 });
  const namespace = env.NICKNAME_CLAIMS;
  if (!namespace) return Response.json({ ok: false, error: "Discord database binding is unavailable." }, { status: 503 });
  const stub = namespace.get(namespace.idFromName("wotan-global-nickname-roster"));
  const body = await request.text();
  return stub.fetch(`https://nickname-db${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body || "{}"
  });
}

export default {
  async fetch(request, env) {
    try {
      if (new URL(request.url).pathname.startsWith("/_discord-db/")) {
        return await forwardDiscordDbRequest(request, env);
      }
      const stub = env.BAYVIEW_LIVE.getByName("bayview-global");
      return await rotationFetch(request, env, stub);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "worker_error", error: msg }));
      return Response.json({ ok: false, error: "Internal server error" }, { status: 500 });
    }
  },
};
