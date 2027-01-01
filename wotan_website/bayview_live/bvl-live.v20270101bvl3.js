/* bvl1 (2027-01-01) + bvl2/bvl3 fixes (same day):
   bvl3: each open sends tracked:true + source:'bayview_live' (where the
   popup was opened); the store gives every driver a stable numeric user
   id and counts opens per user and per source. Simple on purpose. Bayview Live popup/achievement
   access counting. Owner order: count driver-profile popup opens (admin
   tab "bvl") and achievement card opens (admin tab "live_ach") with
   visible screen time, WITHOUT contaminating STATUS & ACESSOS. Events go
   to the dedicated counter worker, never to trackPageView/PageAnalytics.
   bvl2: this file used to be bvl-track.*.js posting to
   wotan-bvl-analytics.../track -- "track" in the filename and "analytics"
   in the hostname are classic adblock/tracking-protection filter tokens
   (the owner's admin read died as "Failed to fetch" while the worker was
   healthy), so the script, the host and the path are neutral now
   (bvl-live.*.js -> wotan-bvl-live.../open, service-bound to the same
   store). The legacy endpoint is only a fallback, with the same eventId,
   so a retry can never double-count.
   Loaded only on Bayview Live. player-profile.js calls
   WotanBvlTrack.profileOpen/achOpen when present (no-op elsewhere).
   One send per open->close cycle; time only while the tab is visible;
   admin browser never counts (same exclusion as the page tracker). */
(function () {
  'use strict';
  if (window.WotanBvlTrack) return;
  var ENDPOINTS = [
    'https://wotan-bvl-live.elementalmovlabel.workers.dev/open',
    'https://wotan-bvl-analytics.elementalmovlabel.workers.dev/track'
  ];
  var SESSION_KEY = 'wotan_vault_session_v1';
  var ADMIN_OPTOUT_KEY = 'wotan_admin_browser_optout';
  var OWNER_EMAIL = 'wotanrace@gmail.com';
  var MAX_DELTA_MS = 30 * 60 * 1000;

  function readSession() {
    try {
      var parsed = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) { return null; }
  }

  function isExcludedBrowser() {
    try {
      if (localStorage.getItem(ADMIN_OPTOUT_KEY) === '1') return true;
    } catch (_) {}
    var auth = readSession();
    var email = auth && auth.user && String(auth.user.email || '').trim().toLowerCase();
    if (email === OWNER_EMAIL) {
      try { localStorage.setItem(ADMIN_OPTOUT_KEY, '1'); } catch (_) {}
      return true;
    }
    return false;
  }

  var sessions = { profile: null, ach: null };

  function send(sess, deltaMs) {
    if (isExcludedBrowser()) return;
    var auth = readSession();
    var body = JSON.stringify({
      kind: sess.kind,
      key: sess.key,
      label: sess.label,
      tracked: true,
      source: 'bayview_live',
      deltaMs: Math.max(0, Math.min(MAX_DELTA_MS, Math.round(deltaMs || 0))),
      eventId: sess.eventId,
      sessionToken: (auth && auth.sessionToken) || ''
    });
    // fetch+keepalive (not sendBeacon): a client-side block rejects the
    // promise, which is the signal to try the fallback endpoint; a blocked
    // sendBeacon can report success and lose the open silently. Same
    // eventId on both attempts -- the store dedupes, never double-counts.
    function attempt(i) {
      if (i >= ENDPOINTS.length) return;
      try {
        fetch(ENDPOINTS[i], {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: body,
          keepalive: true,
          cache: 'no-store'
        }).then(function (res) {
          if (!res.ok) attempt(i + 1);
        }).catch(function () { attempt(i + 1); });
      } catch (_) { attempt(i + 1); }
    }
    attempt(0);
  }

  function flush(kind) {
    var sess = sessions[kind];
    if (!sess) return;
    sessions[kind] = null;
    var delta = sess.visibleMs;
    if (sess.visibleSince) delta += Math.max(0, Date.now() - sess.visibleSince);
    send(sess, delta);
  }

  function start(kind, key, label, el) {
    if (!key || isExcludedBrowser()) return;
    flush(kind); // switching driver/achievement closes the previous cycle
    sessions[kind] = {
      kind: kind,
      key: String(key).slice(0, 64),
      label: String(label || key).slice(0, 64),
      el: el || null,
      visibleMs: 0,
      visibleSince: document.visibilityState === 'visible' ? Date.now() : 0,
      eventId: 'b_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12)
    };
  }

  // Close detection by element removal covers every close path (X button,
  // outside click, ESC stack, driver switch, popstate) without touching
  // popup behavior. The tracked element identity matters: the ESC guard
  // element that reuses the ach modal id is a different node.
  var observer = new MutationObserver(function () {
    ['profile', 'ach'].forEach(function (kind) {
      var sess = sessions[kind];
      if (sess && sess.el && !sess.el.isConnected) flush(kind);
    });
  });
  function observe() {
    if (document.body) observer.observe(document.body, { childList: true });
  }
  if (document.body) observe();
  else document.addEventListener('DOMContentLoaded', observe);

  document.addEventListener('visibilitychange', function () {
    var now = Date.now();
    ['profile', 'ach'].forEach(function (kind) {
      var sess = sessions[kind];
      if (!sess) return;
      if (document.visibilityState === 'hidden') {
        if (sess.visibleSince) sess.visibleMs += Math.max(0, now - sess.visibleSince);
        sess.visibleSince = 0;
      } else {
        sess.visibleSince = now;
      }
    });
  });
  window.addEventListener('pagehide', function () { flush('profile'); flush('ach'); });
  window.addEventListener('beforeunload', function () { flush('profile'); flush('ach'); });

  window.WotanBvlTrack = {
    profileOpen: function (nick, el) { start('profile', nick, nick, el); },
    achOpen: function (id, title, el) { start('ach', id, title || id, el); }
  };
})();
