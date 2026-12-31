// CAR RECORDS 3D preload with session cap (owner orders 2026-12-30 18:34
// preload, 19:07 cap: ~264 MB/visitor background is absurd on mobile/data).
// Warms the garage engine + top cars in the background of the main page so
// opening / swapping the CAR RECORDS // TOP 10 modal is fast, under a hard
// per-session background byte cap chosen from the MEASURED connection.
// Measured facts (2026-12-30, f2-preload): opening a car boots
// garage/?embed=1&clean=1&v=20261230lights5&car=<ID>: garage HTML + core.min.js (938 KB) +
// three@0.170.0 (15 modules, 1.53 MB) + garage CSS/JS/images, then the
// vault (ticket POST /__t + X-Wotan-Ticket): manifest, shared packs, per
// car GEOMETRY.BIN (~7.5 MB) + TEXTURES.BIN (~0.8 MB). S2000 / Peugeot 106
// are local GLB text. Corsa has NO 3D (owner order) and is never preloaded.
// Vault files are immutable 1y with Vary: Origin, Referer; cross-origin
// fetch sends Referer as origin only, so warming here is a cache hit in
// the garage iframe. Full catalog is ~264 MB: NEVER downloaded in one
// session (see caps). Warmed vault keys persist in localStorage, so later
// sessions skip them and progress to the next cars under the same cap.
//
// Session background caps (estimated bytes reserved before each item;
// estimates are measured sizes rounded up, see EST_* below):
//   saveData / slow-2g / 2g ............ 0 (hover too: pointerover is not
//                                          intent; the modal click itself
//                                          downloads what it needs)
//   weak: 3g, downlink <5 Mbps, rtt>400 . 16 MB (engine + core shared)
//   mobile/cellular, not fast wifi ..... 24 MB (engine+core+top1 AE86)
//   mobile on fast wifi (4g, >=10 Mbps) . 48 MB (engine+core+top3)
//   desktop, connection unknown/normal . 64 MB (engine+core+top5)
//   desktop fast (4g, >=10 Mbps) ....... 128 MB (engine+core+top8+packs
//                                          + next cars; only tier allowed
//                                          past the top 8: "rest" is
//                                          progressive on fast links only)
// Order: engine -> vault core shared (GlobalB + shared/wheels textures,
// needed by every car) -> top 8 cars by ranking popularity (AE86,
// Skyline, 240SX, ...) -> shared bodykit packs -> remaining catalog
// (fast tier only). Packs sit after the top 8 on purpose: they are
// ~17 MB of parts a stock car may not need, and putting them first would
// eat the whole mobile cap before any car is warm.
// F5 FIX (owner 2026-12-30 20:47, carpreloadf51): the carinstant1 chain
// window-load -> requestIdleCallback(4s) -> idle cycle -> 6s interaction
// pause meant the first click after F5 usually landed before ANY car was
// painted (busy live page starves idle; scrolling to the table re-armed
// the 6s pause; the HTTP queue duplicated the engine downloads; hover
// traversal cancelled the cycle for the whole session; a weak tier
// sampled once at start meant no engine boot ever). Now the engine boot
// + visible-table cars start embedded in page load (as soon as the
// player-profile prewarm API exists, before window load), visible cars
// first, no idle/interaction gates on the paint cycle, HTTP queue yields
// while the engine paints, hover dwell + cycle resumes after hover.
// Guards: one fetch at a time,
// priority:'low' ALWAYS (hover included), one background item per idle
// slice, body discarded in chunks. Pauses while tab hidden, car modal
// open, or user interacted in the last 6 s (click/key/wheel: navigation
// wins); urgent hover respects hidden/modal/saveData too and never
// starts before load. Hover/touch/focus on a car jumps THAT car to the
// front (aborting in-flight background, requeued) except on
// saveData/2g where it downloads nothing. Hover bytes are user intent
// (same bytes the modal open would fetch) and do not count toward the
// background cap; the cap binds everything the page does on its own.
(function (root) {
  'use strict';

  var VAULT_BASE = 'https://wotanlivecars.samuraioliveira22.workers.dev';
  // Test/measurement hook only; production uses the defaults above/below.
  var CONFIG = root.WotanCarRecords3DPreloadConfig || {};
  if (typeof CONFIG.vaultBase === 'string' && CONFIG.vaultBase) VAULT_BASE = CONFIG.vaultBase.replace(/\/$/, '');

  var MB = 1000000;
  // vital1 (owner 02:21): popup instant-click stays (hover intent
  // bypasses cap as before), background budget shrinks hard.
  var CAPS = { zero: 0, weak: 8 * MB, mobile: 16 * MB, mobileWifi: 24 * MB, desktop: 32 * MB, fast: 48 * MB };
  var TOP_N = 8; // cars past this index are phase 2 (fast tier only)
  var INTERACTION_PAUSE_MS = 6000;

  // Cars with confirmed 3D, popularity order (see f2-preload README).
  var CAR_ORDER = [
    'COROLLA', 'SKYLINE', '240SX', '350Z', 'RX8', 'TT', 'CELICA', 'RX7',
    'MIATA', 'RSX', 'LANCEREVO8', 'MUSTANGGT', 'SUPRA', 'PEUGOT', 'ECLIPSE',
    'CIVIC', 'GOLF', 'A3', 'IS300', 'IMPREZAWRX', '3000GT',
    'HUMMER', 'ESCALADE', 'NAVIGATOR', 'S2000', 'G35', 'SENTRA', 'FOCUS',
    'PEUGOT106', 'TIBURON', 'GTO'
  ];
  var GLB_CARS = { S2000: 'S2000.glb.b64.txt', PEUGOT106: 'PEUGOT106.glb.b64.txt' };
  // Estimated wire bytes per car (geom+tex), measured 2026-12-30 via vault
  // Range requests; unmeasured cars use a conservative 8.8 MB (measured
  // mean 8.0, max 9.26). GLB sizes measured. Cap reserves these upfront.
  var EST_CAR = {
    COROLLA: 8450560, SKYLINE: 8885456, '240SX': 8616080, '350Z': 8548144,
    RX8: 8800000, TT: 8177632, CELICA: 8171472, RX7: 8800000,
    MIATA: 8454784, RSX: 8800000, LANCEREVO8: 8004400, MUSTANGGT: 9060256,
    SUPRA: 8502736, PEUGOT: 8800000, ECLIPSE: 8397136, CIVIC: 9263904,
    GOLF: 8800000, A3: 8622848, IS300: 7288960, IMPREZAWRX: 8588864,
    '3000GT': 7905696, HUMMER: 8800000, ESCALADE: 4078032, NAVIGATOR: 4590464,
    S2000: 311243, G35: 8800000, SENTRA: 8800000, FOCUS: 8268864,
    PEUGOT106: 251260, TIBURON: 8495664, GTO: 8800000
  };
    // Vault shared estimates by manifest key (measured; unmeasured packs
  // roof/plates/mirrors sum ~6.1 MB over 6 files, estimated 1.5 MB each).
  var EST_SHARED = {
    globalb: 5145778, sharedTextures: 1895360, wheelsTextures: 3791808,
    spoiler: 3717440, spoilerHatch: 3610752, spoilerSuv: 3818432,
    exhaust: 55488, brakes: 43776
  };
  var EST_PACK_UNKNOWN = 1500000;
  var THREE_FALLBACK_BASE = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
  var THREE_MODULES = [
    'build/three.module.js',
    'examples/jsm/controls/OrbitControls.js',
    'examples/jsm/loaders/GLTFLoader.js',
    'examples/jsm/loaders/DRACOLoader.js',
    'examples/jsm/utils/BufferGeometryUtils.js',
    'examples/jsm/postprocessing/EffectComposer.js',
    'examples/jsm/postprocessing/RenderPass.js',
    'examples/jsm/postprocessing/UnrealBloomPass.js',
    'examples/jsm/postprocessing/OutputPass.js',
    'examples/jsm/postprocessing/ShaderPass.js',
    'examples/jsm/postprocessing/MaskPass.js',
    'examples/jsm/postprocessing/Pass.js',
    'examples/jsm/shaders/CopyShader.js',
    'examples/jsm/shaders/LuminosityHighPassShader.js',
    'examples/jsm/shaders/OutputShader.js'
  ];
  var CORE_ASSETS = [
    'assets/licenses/doom_skull_sm.webp',
    'assets/licenses/doom_portal_bg.webp?v=20261223doom3',
    'assets/licenses/hell_arm_cluster.webp?v=20261225gr14',
    'assets/licenses/hell_arm_open.webp?v=20261225gr14',
    'assets/cars_3d/manifest.json?v=20261228gr36',
    'assets/cars/manifest.json',
    'data/doom.json?v=20261225gr10'
  ];

  function siteRootPrefix() {
    try {
      var app = root.WotanApp;
      if (!app || typeof app.getRootPrefix !== 'function') return '../';
      var pfx = app.getRootPrefix();
      return (typeof pfx === 'string' && /^(?:\/|(?:\.\.\/)+)$/.test(pfx)) ? pfx : null;
    } catch (_) { return null; }
  }

  function conn() {
    try { return (root.navigator && root.navigator.connection) || null; } catch (_) { return null; }
  }
  function isMobile(c) {
    try {
      var nav = root.navigator || {};
      if (nav.userAgentData && nav.userAgentData.mobile) return true;
      if (c && c.type === 'cellular') return true;
      return /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || '');
    } catch (_) { return false; }
  }
  // Measured-connection tier. Chrome caps downlink at 10 Mbps, so
  // downlink>=10 means "at least 10, possibly much faster".
  function connectionTier() {
    var c = conn();
    if (c && (c.saveData || c.effectiveType === 'slow-2g' || c.effectiveType === '2g')) {
      return { name: 'zero', cap: CAPS.zero, phase2: false };
    }
    var down = c && typeof c.downlink === 'number' ? c.downlink : null;
    var rtt = c && typeof c.rtt === 'number' ? c.rtt : null;
    var type = c ? c.effectiveType : null;
    if (type === '3g' || (down !== null && down > 0 && down < 5) || (rtt !== null && rtt > 400)) {
      return { name: 'weak', cap: CAPS.weak, phase2: false };
    }
    var fastMeasured = type === '4g' && down !== null && down >= 10 && (rtt === null || rtt <= 200);
    var tier;
    if (isMobile(c)) {
      var wifi = c && (c.type === 'wifi' || c.type === 'ethernet');
      tier = (fastMeasured && wifi)
        ? { name: 'mobile-wifi', cap: CAPS.mobileWifi, phase2: false }
        : { name: 'mobile', cap: CAPS.mobile, phase2: false };
    } else if (fastMeasured) {
      tier = { name: 'fast', cap: CAPS.fast, phase2: true };
    } else {
      tier = { name: 'desktop', cap: CAPS.desktop, phase2: false };
    }
    if (typeof CONFIG.capBytes === 'number') tier.cap = CONFIG.capBytes; // test hook
    return tier;
  }
  function connectionAllowsBackground() { return connectionTier().cap > 0; }

  // ---- persisted warmed vault keys (immutable 1y: skip + progress) -----
  var WARMED_KEY = 'wcr3d-preload-warmed-v1';
  var warmed = Object.create(null);
  (function loadWarmed() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(WARMED_KEY);
      if (raw) JSON.parse(raw).forEach(function (k) { warmed[k] = true; });
    } catch (_) {}
  })();
  function markWarmed(key) {
    if (key.indexOf('vault:') !== 0 || key === 'vault:manifest' || warmed[key]) return; // manifest re-read every session
    warmed[key] = true;
    try {
      if (root.localStorage) root.localStorage.setItem(WARMED_KEY, JSON.stringify(Object.keys(warmed)));
    } catch (_) {}
  }

  // ---- queue -------------------------------------------------------------
  // Item: { key, kind, url, carId, est, urgent, phase2 }
  var queue = [];
  var queuedKeys = Object.create(null);
  var doneKeys = Object.create(null);
  var failedKeys = Object.create(null);
  var stats = { started: false, fetched: 0, bytes: 0, failed: 0, carsDone: 0, blockedReason: '' };
  var bgBytes = 0; // estimated background bytes reserved this session
  var inFlight = null;
  var pumping = false;
  var vaultTicket = null;
  var vaultManifest = null;
  var engineQueued = false;
  var packsQueued = false;
  var loaded = false; // window load seen; nothing fetches before it
  var prewarmToken = 0;
  var prewarmState = { cycling: false, readyId: '', cycleDone: false,
    ids: [], idx: 0, painted: {}, startedAt: 0, firstReadyMs: 0 };
  var lastInteraction = 0;

  function enqueue(item, front) {
    if (!item || doneKeys[item.key] || queuedKeys[item.key] || warmed[item.key]) return false;
    queuedKeys[item.key] = true;
    if (front) queue.unshift(item); else queue.push(item);
    return true;
  }
  function garageEmbedUrl(prefix, carId) {
    return prefix + 'garage/?embed=1&clean=1&v=20261230lights5&car=' + encodeURIComponent(carId);
  }
  function queueEngine(prefix) {
    if (engineQueued) return;
    engineQueued = true;
    enqueue({ key: 'garage-html', kind: 'garage-html', url: garageEmbedUrl(prefix, CAR_ORDER[0]), est: 10000 });
    CORE_ASSETS.forEach(function (p) {
      enqueue({ key: 'static:' + p, kind: 'static', url: prefix + p, est: 150000 });
    });
    enqueue({ key: 'vault:manifest', kind: 'vault-manifest', url: VAULT_BASE + '/manifest.json', est: 10000 });
  }
  function vaultCarPaths(carId) {
    var entry = vaultManifest && vaultManifest.cars && vaultManifest.cars[carId];
    if (entry && entry.geom && entry.tex) return [entry.geom, entry.tex];
    return ['CARS/' + carId + '/GEOMETRY.BIN', 'CARS/' + carId + '/TEXTURES.BIN'];
  }
  function queueCar(prefix, carId) {
    var idx = CAR_ORDER.indexOf(carId);
    if (idx === -1) return false; // Corsa/unknown: never
    var phase2 = idx >= TOP_N;
    var added = false;
    added = enqueue({ key: 'html:' + carId, kind: 'static', url: garageEmbedUrl(prefix, carId), carId: carId, est: 10000, phase2: phase2 }) || added;
    if (GLB_CARS[carId]) {
      added = enqueue({ key: 'glb:' + carId, kind: 'static', url: prefix + 'assets/cars_3d/' + GLB_CARS[carId], carId: carId, est: EST_CAR[carId], phase2: phase2 }) || added;
    } else {
      var paths = vaultCarPaths(carId); // whole car reserved on geometry: cap never splits geom/tex
      added = enqueue({ key: 'vault:' + paths[0], kind: 'vault', url: VAULT_BASE + '/' + paths[0], carId: carId, est: EST_CAR[carId], phase2: phase2 }) || added;
      added = enqueue({ key: 'vault:' + paths[1], kind: 'vault', url: VAULT_BASE + '/' + paths[1], carId: carId, est: 0, phase2: phase2 }) || added;
    }
    return added;
  }
  function queueVaultShared() {
    if (!vaultManifest) return;
    // Core shared (every car needs it) jumps ahead of cars.
    var core = [];
    ['globalb', 'sharedTextures', 'wheelsTextures'].forEach(function (k) {
      if (typeof vaultManifest[k] === 'string') {
        core.push({ key: 'vault:' + vaultManifest[k], kind: 'vault', url: VAULT_BASE + '/' + vaultManifest[k], est: EST_SHARED[k] });
      }
    });
    core.reverse().forEach(function (it) { enqueue(it, true); });
    // Bodykit packs go after the top-8 cars, before phase-2 cars.
    if (packsQueued) return;
    packsQueued = true;
    var packs = vaultManifest.sharedPacks || {};
    var packItems = Object.keys(packs).filter(function (k) { return typeof packs[k] === 'string'; })
      .map(function (k) {
        return { key: 'vault:' + packs[k], kind: 'vault', url: VAULT_BASE + '/' + packs[k], est: EST_SHARED[k] || EST_PACK_UNKNOWN };
      }).filter(function (it) { return !doneKeys[it.key] && !queuedKeys[it.key] && !warmed[it.key]; });
    var at = queue.findIndex(function (it) { return it.phase2; });
    packItems.forEach(function (it) { queuedKeys[it.key] = true; });
    if (at === -1) queue = queue.concat(packItems);
    else queue = queue.slice(0, at).concat(packItems, queue.slice(at));
  }

  // ---- fetching ----------------------------------------------------------
  function discardBody(response) {
    if (!response.body || typeof response.body.getReader !== 'function') {
      return response.arrayBuffer().then(function (b) { return b.byteLength; });
    }
    var reader = response.body.getReader();
    var total = 0;
    function step() {
      return reader.read().then(function (r) {
        if (r.done) return total;
        total += r.value ? r.value.byteLength : 0;
        return step();
      });
    }
    return step();
  }
  function fetchTicket() {
    return root.fetch(VAULT_BASE + '/__t', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      credentials: 'omit', priority: 'low'
    }).then(function (r) {
      if (!r.ok) throw new Error('ticket ' + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || typeof j.ticket !== 'string' || !j.ticket) throw new Error('ticket shape');
      vaultTicket = j.ticket;
      return vaultTicket;
    });
  }
  function fetchVault(item, signal, retried) {
    var go = function () {
      return root.fetch(item.url, {
        headers: { 'X-Wotan-Ticket': vaultTicket }, credentials: 'omit',
        cache: 'default', priority: 'low', signal: signal
      });
    };
    var first = vaultTicket ? go() : fetchTicket().then(go);
    return first.then(function (r) {
      if (r.status === 403 && !retried) {
        vaultTicket = null;
        return fetchTicket().then(function () { return fetchVault(item, signal, true); });
      }
      return r;
    });
  }
  function parseGarageHtml(html, prefix) {
    var urls = [];
    var re = /(?:src|href)="([^"]+)"/g;
    var m;
    while ((m = re.exec(html)) !== null) {
      var u = m[1];
      if (/^(?:https?:)?\/\//.test(u) || u.indexOf('data:') === 0) continue;
      if (!/\.(?:js|css)(?:\?|$)/.test(u)) continue;
      if (u.charAt(0) === '/') urls.push(u);
      else if (u.indexOf('../') === 0) urls.push(prefix + u.slice(3));
      else urls.push(prefix + 'garage/' + u.replace(/^\.\//, ''));
    }
    var threeBase = THREE_FALLBACK_BASE;
    var im = html.match(/"three"\s*:\s*"([^"]+)"/);
    if (im) threeBase = im[1].replace(/build\/three\.module\.js$/, '');
    return { assets: urls, threeBase: threeBase };
  }
  function carComplete(carId) {
    if (GLB_CARS[carId]) return !!doneKeys['glb:' + carId];
    return vaultCarPaths(carId).every(function (p) { return doneKeys['vault:' + p] || warmed['vault:' + p]; });
  }
  function runItem(item) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    inFlight = { item: item, controller: controller };
    var signal = controller ? controller.signal : undefined;
    var responsePromise;
    if (item.kind === 'vault' || item.kind === 'vault-manifest') {
      responsePromise = fetchVault(item, signal, false);
    } else {
      responsePromise = root.fetch(item.url, {
        credentials: 'same-origin', cache: 'default', priority: 'low', signal: signal
      });
    }
    return responsePromise.then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      if (item.kind === 'vault-manifest') {
        return r.json().then(function (j) {
          vaultManifest = j;
          stats.fetched++;
          queueVaultShared();
        });
      }
      if (item.kind === 'garage-html') {
        return r.text().then(function (html) {
          stats.fetched++; stats.bytes += html.length;
          var prefix = siteRootPrefix() || '../';
          var parsed = parseGarageHtml(html, prefix);
          var engineItems = parsed.assets.map(function (u) {
            return { key: 'static:' + u, kind: 'static', url: u, est: /core\.min\.js/.test(u) ? 940000 : 120000 };
          }).concat(THREE_MODULES.map(function (p) {
            return { key: 'three:' + p, kind: 'static', url: parsed.threeBase + p, est: 105000 };
          }));
          engineItems.reverse().forEach(function (it) { enqueue(it, true); });
        });
      }
      return discardBody(r).then(function (bytes) {
        stats.fetched++; stats.bytes += bytes;
      });
    }).then(function () {
      doneKeys[item.key] = true;
      delete queuedKeys[item.key];
      markWarmed(item.key);
      if (item.carId && carComplete(item.carId)) stats.carsDone++;
    }).catch(function (err) {
      delete queuedKeys[item.key];
      if (err && err.name === 'AbortError') {
        item.urgent = false; // preempted: back of the queue, no longer urgent
        enqueue(item, false);
        return;
      }
      failedKeys[item.key] = String(err && err.message || err);
      stats.failed++;
    }).then(function () {
      if (inFlight && inFlight.item === item) inFlight = null;
    });
  }

  // ---- scheduler ---------------------------------------------------------
  function idle(callback) {
    if (typeof root.requestIdleCallback === 'function') root.requestIdleCallback(callback, { timeout: 4000 });
    else root.setTimeout(callback, 250);
  }
  function hardPausedReason() {
    // Applies to urgent hover too (P2 defects 2+3): no download at all on
    // saveData/2g, while hidden, while the car modal is open, before load.
    if (!loaded) return 'not-loaded';
    if (connectionTier().cap === 0) return 'connection';
    try {
      if (root.document && root.document.hidden) return 'hidden';
      var cm = root.document && root.document.getElementById('bvCarRankingModal');
      if (cm && !cm.classList.contains('bv-car-records-parked')
        && !cm.classList.contains('bv-car-records-prewarm')) return 'modal-open';
    } catch (_) {}
    return '';
  }
  var pumpToken = 0;
  function pump() {
    if (pumping || inFlight) return;
    pumping = true;
    var token = ++pumpToken;
    var step = function () {
      if (token !== pumpToken) return;
      var item = queue[0];
      if (!item) { pumping = false; stats.blockedReason = ''; return; }
      var urgentChain = !!item.urgent ||
        (!item.carId && queue.some(function (it) { return it.urgent; }));
      var hard = hardPausedReason();
      if (hard) {
        stats.blockedReason = hard;
        // Cap/connection stops wait for a connection/visibility/hover
        // event; modal/interaction re-check on idle slices.
        if (hard === 'connection' || hard === 'not-loaded') { pumping = false; return; }
        idle(step);
        return;
      }
      if (!urgentChain && prewarmState.cycling) {
        // Engine is downloading+painting the same bytes at normal
        // priority; the duplicate low-priority HTTP queue only steals
        // bandwidth/CPU from the first painted car. Resume after cycle.
        stats.blockedReason = 'prewarm-cycle';
        root.setTimeout(step, 750);
        return;
      }
      if (!urgentChain) {
        var tier = connectionTier();
        if (item.phase2 && !tier.phase2) {
          stats.blockedReason = 'phase2-connection';
          pumping = false;
          return;
        }
        if (bgBytes + (item.est || 0) > tier.cap) {
          stats.blockedReason = 'cap';
          pumping = false;
          return;
        }
        if (Date.now() - lastInteraction < INTERACTION_PAUSE_MS) {
          stats.blockedReason = 'interacting';
          idle(step);
          return;
        }
        bgBytes += item.est || 0; // reserve before fetching: cap is hard
      }
      stats.blockedReason = '';
      queue.shift();
      runItem(item).then(function () {
        var next = queue[0];
        var nextUrgent = next && (next.urgent ||
          (!next.carId && queue.some(function (it) { return it.urgent; })));
        if (nextUrgent) step(); else idle(step);
      });
    };
    var first = queue[0];
    if (first && (first.urgent || (!first.carId && queue.some(function (it) { return it.urgent; })))) step();
    else idle(step);
  }
  function kick() { pumpToken++; pumping = false; pump(); }

  // INSTANT engine prewarm (owner 2026-12-30): HTTP cache alone left the
  // first click booting the whole engine behind a black stage, then the
  // neon scene, then the car. Now the one garage engine is also booted
  // hidden in idle (player-profile prewarmCarEngine) and the top cars
  // are painted there sequentially under the same connection caps, each
  // frozen frame-ready. Hover/focus/touch selects that car in the hidden
  // engine immediately, so the click reveal is same-task (~1ms).
  function prewarmTopCount(tier) {
    if (tier.name === 'mobile') return 1;
    if (tier.name === 'mobile-wifi') return 2;
    if (tier.name === 'desktop') return 3;
    if (tier.name === 'fast') return 5;
    // Weak tier sampled once used to mean NO engine boot for the whole
    // session (transient downlink/rtt at load). Desktop weak still gets
    // engine + first visible car; mobile weak / saveData / 2g keep the
    // owner's data caps (HTTP warm only / nothing).
    if (tier.name === 'weak' && !isMobile(conn())) return 1;
    return 0;
  }
  function prewarmApi() {
    var api = root.WotanCarRecords3DPrewarm;
    return (api && typeof api.prewarm === 'function') ? api : null;
  }
  function prewarmCarNow(carId) {
    var api = prewarmApi();
    if (!api || CAR_ORDER.indexOf(carId) === -1) return Promise.resolve(false);
    if (connectionTier().cap === 0) return Promise.resolve(false);
    return api.prewarm(carId).then(function (ok) {
      if (ok) {
        prewarmState.readyId = carId;
        prewarmState.painted[carId] = true;
        if (!prewarmState.firstReadyMs && prewarmState.startedAt) {
          prewarmState.firstReadyMs = Date.now() - prewarmState.startedAt;
        }
      }
      return ok;
    }).catch(function () { return false; });
  }
  // Cars actually in the table right now, document order (visible rows
  // first), resolved to DEFAULTS ids. The table renders async, so this
  // is re-scanned before every cycle step and remaining ids re-ordered.
  function visibleCarIds() {
    var out = [];
    try {
      var els = root.document.querySelectorAll(
        '.bv-table-car-val,.bv-mob-car,.bv-podium-car-text,.bv-lw-info-val,[data-profile-car]');
      for (var i = 0; i < els.length && out.length < 16; i++) {
        var el = els[i];
        var name = el.getAttribute('data-profile-car') || el.getAttribute('title')
          || el.textContent || '';
        var id = carIdFromName(String(name).trim());
        if (id && CAR_ORDER.indexOf(id) !== -1 && out.indexOf(id) === -1) out.push(id);
      }
    } catch (_) {}
    return out;
  }
  function cycleIds(count) {
    var ids = visibleCarIds();
    CAR_ORDER.forEach(function (id) { if (ids.indexOf(id) === -1) ids.push(id); });
    return ids.slice(0, count);
  }
  // Paint cycle: starts embedded in page load, NO idle gate, NO 6s
  // interaction pause (scrolling to the table must not starve it).
  // Yields 0ms between cars so scroll/hover stay smooth (bvsmooth2);
  // pauses only while hidden / car modal open, retrying on a timer.
  // Resumable: hover paints its car, then the cycle continues where it
  // left off instead of dying for the session.
  function startPrewarmCycle() {
    var api = prewarmApi();
    var tier = connectionTier();
    var count = prewarmTopCount(tier);
    if (!api || !count || prewarmState.cycling) return;
    if (!prewarmState.startedAt) prewarmState.startedAt = Date.now();
    if (!prewarmState.ids.length) {
      prewarmState.ids = cycleIds(count);
      prewarmState.idx = 0;
    } else if (prewarmState.ids.length < count) {
      cycleIds(count).forEach(function (id) {
        if (prewarmState.ids.indexOf(id) === -1) prewarmState.ids.push(id);
      });
    }
    var token = ++prewarmToken;
    prewarmState.cycling = true;
    var step = function () {
      if (token !== prewarmToken) return; // superseded (hover); resumable
      // Re-prioritize remaining ids by the table as it renders now.
      var rest = prewarmState.ids.slice(prewarmState.idx)
        .filter(function (id) { return !prewarmState.painted[id]; });
      if (!rest.length) {
        // Leave the first table/top car frozen ready for the first click
        // (its poster covers the others; see player-profile posters).
        var first = prewarmState.ids[0];
        var finish = function () {
          if (token !== prewarmToken) return;
          prewarmState.cycling = false;
          prewarmState.cycleDone = true;
          kick(); // HTTP queue resumes for the remaining catalog
        };
        if (first && prewarmState.readyId !== first && !hardPausedReason()) {
          prewarmCarNow(first).then(finish, finish);
        } else finish();
        return;
      }
      var vis = visibleCarIds();
      rest.sort(function (a, b) {
        var ia = vis.indexOf(a), ib = vis.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
      prewarmState.ids = prewarmState.ids.slice(0, prewarmState.idx).concat(rest);
      if (hardPausedReason()) { root.setTimeout(step, 500); return; }
      // butter2: vital interaction pause (6s) + bvscroll1 scroll gate.
      // Neither starts prewarm: startup stays vital-only (square loading).
      if (scrollActive()) { stats.blockedReason = 'scrolling'; root.setTimeout(step, 300); return; }
      if (Date.now() - lastInteraction < INTERACTION_PAUSE_MS) { root.setTimeout(step, 500); return; }
      var id = rest[0];
      prewarmState.idx++;
      prewarmCarNow(id).then(function () {
        if (token === prewarmToken) root.setTimeout(step, 0);
      });
    };
    step();
  }

  function startBackground() {
    if (stats.started) return;
    var prefix = siteRootPrefix();
    if (!prefix) { stats.blockedReason = 'prefix'; return; }
    if (connectionTier().cap === 0) { stats.blockedReason = 'connection'; return; }
    stats.started = true;
    // Engine boot + first visible car FIRST (embedded in load); the
    // low-priority HTTP queue is queued behind it and yields while the
    // paint cycle runs (pump 'prewarm-cycle').
    startPrewarmCycle();
    // vital1 single-download: when the garage iframe prewarm exists it
    // is the ONE downloader of engine/shared packs (GlobalB.lzc was
    // fetched twice: iframe + HTTP queue, Vary: Origin/Referer made
    // the second a miss). The HTTP queue then only warms cars the
    // cycle has not painted.
    if (!prewarmApi()) queueEngine(prefix);
    CAR_ORDER.forEach(function (carId) { queueCar(prefix, carId); });
    pump();
  }

  // Hover/touch/focus intent: that car next. Never sets stats.started
  // (P2 defect 1: hover before load must not kill the general preload),
  // never downloads on saveData/2g (defect 2), respects hidden/modal/
  // not-loaded via hardPausedReason in pump (defect 3), priority low.
  function preloadCarById(carId) {
    var prefix = siteRootPrefix();
    if (!prefix || CAR_ORDER.indexOf(carId) === -1) return false;
    if (connectionTier().cap === 0) { stats.blockedReason = 'connection'; return false; }
    // vital1 single-download: garage iframe is the one downloader;
    // HTTP queue only when there is no prewarm engine to paint with.
    if (!prewarmApi()) { queueEngine(prefix); queueCar(prefix, carId); }
    var mine = [];
    queue = queue.filter(function (it) {
      if (it.carId === carId) { it.urgent = true; it.phase2 = false; mine.push(it); return false; }
      return true;
    });
    var engine = queue.filter(function (it) { return !it.carId; });
    var rest = queue.filter(function (it) { return !!it.carId; });
    queue = engine.concat(mine, rest);
    if (inFlight && inFlight.item.carId && inFlight.item.carId !== carId && inFlight.controller) {
      inFlight.controller.abort(); // requeued by runItem's catch
    }
    kick();
    // Intent beats the cycle: paint THIS car in the hidden engine now,
    // so the click that follows reveals a frozen ready frame/poster.
    // The cycle is paused, not killed: it resumes after the hover car
    // (mouse traversal across rows used to cancel it for the session).
    if (loaded && !hardPausedReason() && prewarmState.readyId !== carId) {
      prewarmToken++;
      prewarmState.cycling = false;
      prewarmCarNow(carId).then(function () {
        if (!prewarmState.cycleDone) startPrewarmCycle();
      });
    }
    return mine.length > 0 || !!prewarmApi();
  }

  function carIdFromName(name) {
    try {
      var resolver = root.WotanCarRecords3D;
      var hit = resolver && typeof resolver.resolve === 'function' ? resolver.resolve(name) : null;
      if (!hit || typeof hit.src !== 'string') return null;
      var m = hit.src.match(/[?&]car=([A-Z0-9]+)/);
      return m ? m[1] : null;
    } catch (_) { return null; }
  }
  var hoverCandidate = '', hoverTimer = 0;
  function onIntent(event) {
    try {
      var t = event && event.target;
      if (!t || typeof t.closest !== 'function') return;
      var el = t.closest('[data-profile-car]');
      var name = el ? el.getAttribute('data-profile-car') : null;
      if (!name) {
        el = t.closest('.bv-table-car-val,.bv-mob-car,.bv-podium-car-text,.bv-lw-info-val');
        name = el ? (el.getAttribute('title') || el.textContent || '') : null;
      }
      if (!name || !String(name).trim()) return;
      var carId = carIdFromName(String(name).trim());
      if (!carId) return;
      // Mouse traversal across table rows fired a select per row, each
      // superseding the last paint; the click then landed mid-paint.
      // Pointer hover must dwell 140ms on the same car; touch/focus
      // (real intent, no traversal) stays immediate.
      if (event.type === 'pointerover') {
        if (carId === hoverCandidate) return;
        hoverCandidate = carId;
        if (hoverTimer) root.clearTimeout(hoverTimer);
        hoverTimer = root.setTimeout(function () {
          hoverTimer = 0;
          if (hoverCandidate === carId) preloadCarById(carId);
        }, 140);
        return;
      }
      preloadCarById(carId);
    } catch (_) {}
  }
  function noteInteraction() { lastInteraction = Date.now(); }
  // bvscroll1: background paint cycle yields while the owner is actively
  // scrolling (wheel, scrollbar, keys, touch) and resumes ~300ms after
  // scroll idle. Hover/focus intent (preloadCarById) and the click path
  // are NOT gated: popup click stays ~1ms on a painted car.
  var lastScrollAt = 0;
  function noteScroll() { lastScrollAt = Date.now(); noteInteraction(); }
  function scrollActive() {
    return (typeof root.__bvScrollActive === 'boolean' && root.__bvScrollActive)
      || (Date.now() - lastScrollAt < 300);
  }

  function arm() {
    if (!root.document || typeof root.document.addEventListener !== 'function') return;
    root.document.addEventListener('pointerover', onIntent, { passive: true });
    root.document.addEventListener('touchstart', onIntent, { passive: true });
    root.document.addEventListener('focusin', onIntent, { passive: true });
    // Navigation/click wins: background pauses 6 s after any interaction.
    root.document.addEventListener('pointerdown', noteInteraction, { passive: true });
    root.document.addEventListener('keydown', noteInteraction, { passive: true });
    root.document.addEventListener('wheel', noteInteraction, { passive: true });
    root.addEventListener('scroll', noteScroll, { passive: true }); // butter2: noteScroll also notes interaction
    root.document.addEventListener('visibilitychange', function () {
      if (!root.document.hidden) kick();
    });
    try {
      var c = conn();
      if (c && typeof c.addEventListener === 'function') {
        c.addEventListener('change', function () {
          if (connectionTier().cap > 0 && !stats.started) startBackground();
          else { kick(); if (!prewarmState.cycleDone) startPrewarmCycle(); }
        });
      }
    } catch (_) {}
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('pagehide', function () {
        if (inFlight && inFlight.controller) inFlight.controller.abort();
      });
    }
    // vital1 (owner 02:21): prewarm is popup insurance, not landing
    // content: zero bytes before window load + idle. Hover/focus/
    // touch intent on a car still starts that car immediately
    // (preloadCarById), so the click stays ~instant. Background
    // cycle/queue begin only at idle after load.
    var begun = false;
    var begin = function () {
      if (begun) return;
      begun = true;
      loaded = true;
      startBackground();
      kick();
    };
    var armIdle = function () {
      loaded = true; // intent path may run; background waits for idle
      idle(begin);
    };
    if (root.document.readyState === 'complete') armIdle();
    else root.addEventListener('load', armIdle, { once: true });
  }

  root.WotanCarRecords3DPreload = {
    preloadCar: function (nameOrId) {
      var carId = CAR_ORDER.indexOf(nameOrId) !== -1 ? nameOrId : carIdFromName(nameOrId);
      return carId ? preloadCarById(carId) : false;
    },
    state: function () {
      var tier = connectionTier();
      return {
        started: stats.started,
        queued: queue.length,
        inFlight: inFlight ? inFlight.item.key : null,
        fetched: stats.fetched,
        bytes: stats.bytes,
        failed: stats.failed,
        carsDone: stats.carsDone,
        carsTotal: CAR_ORDER.length,
        blockedReason: stats.blockedReason,
        done: Object.keys(doneKeys).length,
        tier: tier.name,
        capBytes: tier.cap,
        bgBytes: bgBytes,
        phase2Allowed: tier.phase2,
        warmed: Object.keys(warmed).length,
        prewarmReadyId: prewarmState.readyId,
        prewarmCycling: prewarmState.cycling,
        prewarmCycleDone: prewarmState.cycleDone,
        prewarmPainted: Object.keys(prewarmState.painted),
        prewarmFirstReadyMs: prewarmState.firstReadyMs,
        prewarmIds: prewarmState.ids.slice()
      };
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    loaded = true; // unit tests drive load explicitly via _setLoaded
    module.exports = {
      CAR_ORDER: CAR_ORDER,
      GLB_CARS: GLB_CARS,
      THREE_MODULES: THREE_MODULES,
      CORE_ASSETS: CORE_ASSETS,
      CAPS: CAPS,
      TOP_N: TOP_N,
      EST_CAR: EST_CAR,
      connectionAllowsBackground: connectionAllowsBackground,
      connectionTier: connectionTier,
      parseGarageHtml: parseGarageHtml,
      _queue: function () { return queue.slice(); },
      _startBackground: startBackground,
      _preloadCarById: preloadCarById,
      _setLoaded: function (v) { loaded = !!v; if (loaded) kick(); },
      _noteInteraction: function (msAgo) { lastInteraction = Date.now() - (msAgo || 0); },
      _state: root.WotanCarRecords3DPreload.state
    };
  } else {
    arm();
  }
})(typeof window !== 'undefined' ? window : globalThis);
