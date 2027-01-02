/* Wotan Race — New Year 2026/2027 badge FX glue (integrator, agent 2/6).
 *
 * Registers window.WotanNewYearFx.play({badge, year, fallbackName,
 * sourceCard, onClose}) for the [new-year-fx-hook] in player-profile.js
 * openAchCard3d() (~line 1690). Returns true when it takes over the
 * presentation; false = caller falls through to the normal 3D card
 * (unknown badge, visual module missing/failed, open threw). The badge
 * is never trapped waiting for audio or a script.
 *
 *   2026 (last_ride_2026 / final_winner_2026):
 *     WotanBadge2026.open() — that module drives
 *     NewYearAudio.play2026Sequence() itself when present (same zero,
 *     closes ~6.85s, no eye) and runs internal timers without it.
 *   2027 (new_era_racer / battle_world_conqueror):
 *     audio-master: NewYearAudio.play2027Sequence({onOpen, onExplode,
 *     onClose}) — visual opens manual:true inside onOpen (0-6s happy
 *     fireworks + giant 2027), handle.explode() at 7s (number shatters
 *     into the all-seeing eye, sinister music), handle.close('auto') at
 *     11s; badge onClose (~11.42s after fade) -> stopAll() + caller
 *     onClose() once -> ACHIEVEMENTS tab back in view.
 *
 * Audio contract (audio/REVIEW.md, approved + re-measured):
 *   - Heavy scripts load LAZY, never in <head>: configure({assets}) +
 *     preload() when the ACHIEVEMENTS tab renders (or first hover /
 *     pointerdown on a badge card — glue listens for both). Loading is
 *     a cached promise, 1x. iOS needs the script present BEFORE the
 *     click that opens, or the gesture is lost and audio is born mute.
 *   - pointerdown on a badge card: preload() + NewYearAudio.unlock()
 *     synchronously (iOS unlock inside the gesture).
 *   - prefers-reduced-motion gate lives HERE: no audio sequence either
 *     year; visual-only reduced presentation (2026 ~2.5s, 2027 ~4.3s).
 *   - visibilitychange to hidden mid-sequence: stopAll() + close badge
 *     (hooks are setTimeout-throttled in hidden tabs; visual would lag
 *     behind the AudioContext clock).
 *   - Script failed to load: visual-only with the badge module's own
 *     timers; visual module failed: play() returns false, 3D card opens.
 *   - ESC / click / X: the badge modules own their overlay and close
 *     themselves; glue adds an ESC safety net for the pending phase
 *     (audio sequence started, visual not mounted yet) and always
 *     stopAll()s on finish. Caller onClose fires exactly once.
 *   - Watchdog: if the audio zero never arrives (context stuck
 *     suspended), after 1.6s glue stopAll()s and reopens visual-only —
 *     a click never produces nothing.
 *
 * Site wiring (integrator): load THIS small file with the profile page,
 * then either pre-load the three modules, or:
 *   WotanNewYearFx.configure({ assets: {
 *     audio:       '/widgets/new-year-audio.js?v=<bump>',
 *     badge2026Js: '/widgets/badge-2026.js?v=<bump>',
 *     badge2026Css:'/widgets/badge-2026.css?v=<bump>',
 *     badge2027Js: '/widgets/badge-2027.js?v=<bump>',
 *     badge2027Css:'/widgets/badge-2027.css?v=<bump>' }});
 *   // when the ACHIEVEMENTS tab renders:
 *   WotanNewYearFx.preload();
 * Bump only in internal refs; user-facing link stays clean.
 */
(function (global) {
  'use strict';

  /* ================= ADAPTER (only place that knows module APIs) ======
   * If badge-2026 / badge-2027 / audio change their API, this block is
   * the single place to re-match. Assumed APIs (read from the modules
   * and their READMEs on 2026-12-31):
   *   WotanBadge2026.open({variant:'player'|'winner', playerName, id,
   *     audio:bool, onOpen, onCelebrate, onClose({reason})})
   *     -> {close(), element}   // element null until audio zero
   *     Self-drives NewYearAudio.play2026Sequence + stopAll on close.
   *   WotanBadge2027.open({variant:'explorer'|'winner'|badgeId,
   *     playerName, manual:bool, reducedMotion:bool,
   *     onOpen, onExplode, onClose({reason})})
   *     -> handle {el, explode(), close(reason), timings, state}
   *     No audio inside; manual = caller drives explode/close.
   *   NewYearAudio.play2026Sequence({onOpen,onClose})  // ~6.85s
   *   NewYearAudio.play2027Sequence({onOpen,onExplode,onClose})
   *     // onOpen t0, onExplode 7s, onClose 11s; stopAll() cancels all
   *   NewYearAudio.stopAll() / .unlock() / .getState()
   */
  var ADAPTER = {
    badge2026: function () { return global.WotanBadge2026 || null; },
    badge2027: function () { return global.WotanBadge2027 || null; },
    audio: function () { return global.NewYearAudio || null; },
    variant2026: function (id) {
      return id === 'final_winner_2026' ? 'winner'
        : id === 'xmas_winner' ? 'xmasWinner'
        : id === 'xmas_2026' ? 'xmas' : 'player';
    },
    variant2027: function (id) { return id; }, // real API: variant = badge id (new_era_racer|battle_world_conqueror)
    open2026: function (opts) { return ADAPTER.badge2026().open(opts); },
    open2027: function (opts) { var b=ADAPTER.badge2027(); return typeof b.openWithAudio==='function' ? b.openWithAudio(opts) : b.open(opts); },
    playAudio2027: function (hooks) { return ADAPTER.audio().play2027Sequence(hooks); },
    stopAudio: function () {
      var a = ADAPTER.audio();
      if (a && typeof a.stopAll === 'function') { try { a.stopAll(); } catch (e) {} }
    },
    unlockAudio: function () {
      var a = ADAPTER.audio();
      if (a && typeof a.unlock === 'function') { try { a.unlock(); } catch (e) {} }
    },
    preloadSamples: function () {
      var a = ADAPTER.audio();
      if (!a) return;
      try {
        if (typeof a.preloadSamples === 'function') a.preloadSamples();
        else if (typeof a.unlock === 'function') a.unlock();
      } catch (e) {}
    }
  };
  /* ================= /ADAPTER ======================================== */

  var YEAR_BY_ID = {
    last_ride_2026: 2026, final_winner_2026: 2026,
    xmas_2026: 2026, xmas_winner: 2026,
    new_era_racer: 2027, battle_world_conqueror: 2027
  };
  var WATCHDOG_MS = 1600; // audio zero must arrive by then, else visual-only

  var assets = null;        // configured lazy URLs, or null = pre-loaded
  var preloadPromise = null;
  var session = null;       // active presentation, or null

  function reducedMotion() {
    return !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- lazy loading (contract: never in <head>) ---------- */
  function loadScript(src, retried) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { // profcenter2: retry once, edge 404 is intermittent
        if (!retried) { loadScript(src, true).then(resolve); return; }
        resolve(false); // fail = visual-only
      };
      document.head.appendChild(s);
    });
  }
  function loadCss(href, retried) {
    return new Promise(function (resolve) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = href;
      l.onload = function () { resolve(true); };
      l.onerror = function () {
        if (!retried) { loadCss(href, true).then(resolve); return; }
        resolve(false);
      };
      document.head.appendChild(l);
    });
  }
  function configure(opts) {
    if (opts && opts.assets) assets = opts.assets;
    return api;
  }
  function preload() {
    if (preloadPromise) return preloadPromise;
    if (!assets) { preloadPromise = Promise.resolve(true); return preloadPromise; } /* [ny-frame] preload loads code only; decode waits for a new-year card gesture */
    var jobs = [];
    if (assets.badge2026Css && !ADAPTER.badge2026()) jobs.push(loadCss(assets.badge2026Css));
    if (assets.badge2027Css && !ADAPTER.badge2027()) jobs.push(loadCss(assets.badge2027Css));
    // Audio first so badge-2026 sees window.NewYearAudio when it opens.
    preloadPromise = (assets.audio && !ADAPTER.audio()
        ? loadScript(assets.audio) : Promise.resolve(true))
      .then(function () {
        /* [ny-frame] no sample decode / AudioContext on tab render or
           generic hover: unlock() on a new-year card does it. */
        if (assets.badge2026Js && !ADAPTER.badge2026()) jobs.push(loadScript(assets.badge2026Js));
        if (assets.badge2027Js && !ADAPTER.badge2027()) jobs.push(loadScript(assets.badge2027Js));
        return Promise.all(jobs);
      })
      .then(function () {
        /* profcenter2: a failed lazy load (edge 404 node) must not
           cache forever - clear so the next click retries. */
        if ((assets.badge2026Js && !ADAPTER.badge2026()) ||
            (assets.badge2027Js && !ADAPTER.badge2027())) preloadPromise = null;
        return true;
      })
      .catch(function () { preloadPromise = null; return false; }); // never reject into the page
    return preloadPromise;
  }

  /* Hover / pointerdown on a badge card: preload before the click,
   * unlock audio inside the pointerdown gesture (iOS). Heuristic only —
   * extra preloads are harmless, and play() re-checks everything. */
  function onCardGesture(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('.bv-ach-card, [data-new-year-fx]');
    if (!card) return;
    /* [ny-frame] only the 4 new-year cards warm audio (2026 face class,
       2027 titles, or explicit marker); other achievements cost zero. */
    var isNewYear = card.hasAttribute('data-new-year-fx') ||
      card.classList.contains('is-ny26') ||
      /NEW ERA RACER 2027|INQUISITOR OF THE NEW DYNASTY 2027|CHRISTMAS 2026|XMAS WINNER/.test(
        card.getAttribute('title') || card.textContent || '');
    if (!isNewYear) return;
    var p = preload();
    if (e.type === 'pointerdown') {
      ADAPTER.unlockAudio(); // synchronous, inside the gesture (iOS)
      // If the audio module was still loading, unlock+decode on arrival.
      if (p && typeof p.then === 'function') p.then(function () { ADAPTER.unlockAudio(); });
    }
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerover', onCardGesture, true);
    document.addEventListener('pointerdown', onCardGesture, true);
  }

  /* ---------- session lifecycle ---------- */
  function finish(sess, reason) {
    if (!sess || sess.finished) return;
    sess.finished = true;
    if (sess.watchdog) { clearTimeout(sess.watchdog); sess.watchdog = null; }
    document.removeEventListener('keydown', sess.onKey, true);
    document.removeEventListener('visibilitychange', sess.onVis, true);
    ADAPTER.stopAudio();
    if (session === sess) session = null;
    if (typeof sess.onClose === 'function') {
      try { sess.onClose({ badgeId: sess.id, year: sess.year, reason: reason || 'auto' }); }
      catch (e) { /* caller hook must not break teardown */ }
    }
  }

  function closeSession(sess, reason) {
    if (!sess || sess.finished) return;
    // Visual mounted: let the module close itself (its onClose finishes
    // the session). Pending (audio zero not arrived): finish directly,
    // stopAll() inside finish() cancels the pending sequence.
    if (sess.handle && typeof sess.handle.close === 'function') {
      try { sess.handle.close(reason); return; } catch (e) { /* fall through */ }
    }
    finish(sess, reason);
  }

  function newSession(id, year, onClose) {
    var sess = {
      id: id, year: year, onClose: onClose, handle: null,
      finished: false, visualOpen: false, watchdog: null,
      onKey: null, onVis: null
    };
    sess.onKey = function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        // Module overlay handles its own ESC (registered first); this
        // net only matters while pending. closeSession is idempotent.
        if (!sess.visualOpen) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); closeSession(sess, 'esc'); }
      }
    };
    sess.onVis = function () {
      if (document.hidden) closeSession(sess, 'hidden'); // contract
    };
    document.addEventListener('keydown', sess.onKey, true);
    document.addEventListener('visibilitychange', sess.onVis, true);
    return sess;
  }

  /* ---------- 2026: badge module drives audio + timers ---------- */
  function play2026(sess, playerName, allowAudio) {
    var retried = false;
    function open(audio) {
      sess.handle = ADAPTER.open2026({
        variant: ADAPTER.variant2026(sess.id),
        id: sess.id,
        playerName: playerName,
        mount: sess.mount, inCard: sess.inCard,
        audio: audio,
        onOpen: function () { sess.visualOpen = true; },
        onClose: function (info) {
          if (sess.suppressFinish) return; // watchdog retry, see below
          finish(sess, (info && info.reason) || 'auto');
        }
      });
    }
    open(allowAudio);
    if (allowAudio && ADAPTER.audio()) {
      // Watchdog: element stays null until the audio zero mounts the
      // visual. Stuck context -> reopen visual-only, never nothing.
      sess.watchdog = setTimeout(function () {
        sess.watchdog = null;
        if (sess.finished || sess.visualOpen || retried) return;
        retried = true;
        sess.suppressFinish = true;
        try { if (sess.handle) sess.handle.close(); } catch (e) {}
        sess.suppressFinish = false;
        ADAPTER.stopAudio();
        try { open(false); } catch (e) { finish(sess, 'error'); }
      }, WATCHDOG_MS);
    }
  }

  /* ---------- 2027: badge-2027 openWithAudio owns audio-master ----
   * Real API (badge-2027/README.md): openWithAudio({variant: badgeId,
   * playerName, reducedMotion, onOpen, onExplode, onClose}) gates
   * reduced-motion/audio itself, explodes at 7s, closes ~11.4s and
   * stopAll()s on close. Glue keeps session/watchdog/onClose-once. */
  function play2027(sess, playerName, allowAudio) {
    function openVisualOnly() {
      sess.visualOpen = true;
      sess.handle = ADAPTER.badge2027().open({
        variant: sess.id, playerName: playerName, dynastyStreakLevel: sess.dynastyStreakLevel,
        mount: sess.mount, inCard: sess.inCard,
        onOpen: function () { sess.visualOpen = true; },
        onClose: function (info) { finish(sess, (info && info.reason) || 'auto'); }
      });
    }
    sess.handle = ADAPTER.open2027({
      variant: sess.id,
      playerName: playerName,
      mount: sess.mount, inCard: sess.inCard,
      dynastyStreakLevel: sess.dynastyStreakLevel,
      reducedMotion: !allowAudio,
      onOpen: function () {
        sess.visualOpen = true;
        if (sess.watchdog) { clearTimeout(sess.watchdog); sess.watchdog = null; }
      },
      onClose: function (info) {
        if (sess.suppressFinish) return;
        finish(sess, (info && info.reason) || 'auto');
      }
    });
    if (allowAudio && ADAPTER.audio()) {
      sess.watchdog = setTimeout(function () {
        sess.watchdog = null;
        if (sess.finished || sess.visualOpen) return;
        sess.suppressFinish = true;
        try { if (sess.handle) sess.handle.close('watchdog'); } catch (e) {}
        sess.suppressFinish = false;
        ADAPTER.stopAudio();
        try { openVisualOnly(); } catch (e) { finish(sess, 'error'); }
      }, WATCHDOG_MS);
    }
  }

  /* ---------- public API ---------- */
  function play(opts) {
    opts = opts || {};
    var badge = opts.badge || {};
    var id = String(badge.id || '').toLowerCase();
    var year = YEAR_BY_ID[id] || opts.year;
    if (!YEAR_BY_ID[id] || (year !== 2026 && year !== 2027)) return false;

    var visual = year === 2026 ? ADAPTER.badge2026() : ADAPTER.badge2027();
    if (!visual || (typeof visual.open !== 'function' && typeof visual.openWithAudio !== 'function')) {
      preload();        // first click may beat the lazy load: 3D card
      return false;     // now, FX ready next click. Never trap.
    }
    if (session && !session.finished) closeSession(session, 'replaced');

    var sess = newSession(id, year, opts.onClose);
    sess.mount = opts.mount || null;          /* NYFX1: render inside the standard card face */
    sess.inCard = !!(opts.mount && opts.inCard);
    sess.dynastyStreakLevel = Math.max(0, Math.floor(Number(opts.dynastyStreakLevel || badge.dynastyStreakLevel)) || 0);
    session = sess;
    /* NYFX1: in-card presentation carries NO nickname on the face
       (standard UNIQUE card rule); standalone keeps the original. */
    var playerName = sess.inCard ? '' : (badge.displayName || opts.fallbackName || '');
    var allowAudio = !reducedMotion(); // reduced-motion gate (contract)
    try {
      if (year === 2026) play2026(sess, playerName, allowAudio);
      else play2027(sess, playerName, allowAudio);
    } catch (e) {
      // Open threw: clean up silently, caller falls through to 3D card.
      sess.finished = true;
      document.removeEventListener('keydown', sess.onKey, true);
      document.removeEventListener('visibilitychange', sess.onVis, true);
      ADAPTER.stopAudio();
      if (session === sess) session = null;
      return false;
    }
    return true;
  }

  var api = {
    play: play,
    configure: configure,
    preload: preload,
    close: function (reason) { if (session) closeSession(session, reason || 'api'); },
    _adapter: ADAPTER, // exposed for QA / future API re-matching
    _state: function () {
      return session
        ? { id: session.id, year: session.year, visualOpen: session.visualOpen, finished: session.finished }
        : null;
    }
  };
  global.WotanNewYearFx = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
