/* BAYVIEW PROFILES // bv/profiles
   Search every driver who ever raced on Bayview (including 0 wins) and open
   the SAME profile popup used by Bayview Live (player-profile.js).
   Light by design: nothing is fetched on page open. The driver index
   (nickname + slug only), the winners ranking and the claimed-profiles map
   load once, lazily, on the first search; after that searching is local. */
(function () {
  'use strict';
  var TRACKER_RAW_BASE = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER';
  var POPUP_SRC = '/bayview_live/player-profile.js?v=20261228prof1';
  var MIN_CHARS = 2;
  var MAX_RESULTS = 30;
  var DEBOUNCE_MS = 300;
  /* Banned / excommunicado drivers never appear here. The tracker index
     already excludes them; this list + the popup's own isBanned() rules are
     the second lock, including for deep links. The 3 DOOMBOT-table drivers
     stay exclusive to that table. */
  var BLOCKED = new Set([
    'krawella', 'mista__nugz', 'dom_tore', 'dom_t0re', 'your_doom_t0re',
    'your_d00m_tore', 'sonofagun', 'zorayz', 'drakkarus', 'mad_killa',
    'madkilla', 'tulipsniper', 'ezragebait'
  ]);

  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var norm = function (v) { return String(v || '').trim().toLowerCase(); };

  /* Minimal WotanApp surface the shared popup expects. The full app bundle
     renders whole pages, so this page provides only what the popup calls:
     root prefix, stored session, country lookup, auth redirect and the
     Apps Script POST used by mural/garage actions. */
  if (!window.WotanApp) {
    window.WotanApp = {
      getRootPrefix: function () { return '/'; },
      getVaultState: function () {
        try {
          var s = JSON.parse(localStorage.getItem('wotan_vault_session_v1') || '{}');
          return { sessionToken: String(s.sessionToken || ''), user: s.user || null };
        } catch (_) { return { sessionToken: '', user: null }; }
      },
      resolveCountryCode: function (countryName) {
        var cfg = window.WOTAN_CONFIG || {};
        var needle = norm(countryName);
        if (!needle) return '';
        var aliases = cfg.COUNTRY_ALIASES || {};
        if (aliases[needle]) return String(aliases[needle]).toLowerCase();
        var list = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
        for (var i = 0; i < list.length; i++) {
          if (list[i] && norm(list[i].name) === needle) return String(list[i].code || '').toLowerCase();
        }
        return '';
      },
      openAuthModal: function () { window.location.href = '/bayview_live/'; },
      apiPostAction: function (payload) {
        var api = String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
        if (!api) return Promise.resolve({ ok: false, error: 'APPS_SCRIPT_URL not configured.' });
        return fetch(api, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); });
      }
    };
  }

  if (window.WotanSiteNav) window.WotanSiteNav.mount('app', 'bv-profiles', '../../');

  var input = document.getElementById('bvprofInput');
  var clearBtn = document.getElementById('bvprofClear');
  var statusEl = document.getElementById('bvprofStatus');
  var resultsEl = document.getElementById('bvprofResults');

  var drivers = null;          // [{nickname, slug}]
  var rankingRows = [];        // overall.json ranking (winners only)
  var rankingByNick = new Map();
  var claimedByNick = new Map();
  var slugByNick = new Map();
  var dataPromise = null;
  var popupPromise = null;
  var searchCache = new Map();
  var debounceTimer = 0;
  var searchSeq = 0;

  function isBlocked(name) {
    var k = norm(name);
    if (!k || BLOCKED.has(k)) return true;
    var popup = window.WotanBayviewProfilePopup;
    if (popup && typeof popup.isBanned === 'function' && popup.isBanned(name)) return true;
    return false;
  }

  function ensureData() {
    if (dataPromise) return dataPromise;
    var minute = Math.floor(Date.now() / 60000);
    dataPromise = Promise.all([
      fetch(TRACKER_RAW_BASE + '/drivers/index.json').then(function (r) {
        if (!r.ok) throw new Error('drivers index HTTP ' + r.status);
        return r.json();
      }),
      fetch(TRACKER_RAW_BASE + '/overall.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/data/driver_profiles.json?_=' + minute).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (parts) {
      var idx = parts[0], overall = parts[1], claimed = parts[2];
      drivers = (idx && Array.isArray(idx.drivers) ? idx.drivers : [])
        .filter(function (d) { return d && d.nickname && !isBlocked(d.nickname); });
      slugByNick = new Map(drivers.map(function (d) { return [norm(d.nickname), String(d.slug || '')]; }));
      rankingRows = (overall && Array.isArray(overall.ranking) ? overall.ranking : [])
        .filter(function (row) { return row && row.winner && !isBlocked(row.winner); });
      rankingByNick = new Map(rankingRows.map(function (row) { return [norm(row.winner), row]; }));
      var profiles = claimed && claimed.profiles && typeof claimed.profiles === 'object' ? claimed.profiles : {};
      claimedByNick = new Map(Object.keys(profiles).map(function (k) { return [norm(k), profiles[k]]; }));
      return drivers;
    }).catch(function (err) {
      dataPromise = null;
      throw err;
    });
    return dataPromise;
  }

  function ensurePopup() {
    if (window.WotanBayviewProfilePopup) return Promise.resolve(window.WotanBayviewProfilePopup);
    if (popupPromise) return popupPromise;
    popupPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = POPUP_SRC;
      s.onload = function () {
        if (!window.WotanBayviewProfilePopup) { reject(new Error('Profile popup failed to load.')); return; }
        window.WotanBayviewProfilePopup.configure({
          getProfile: function (name) { return claimedByNick.get(norm(name)) || null; },
          getData: function () { return { ranking: rankingRows, races: [], recentRaces: [] }; },
          getArchive: function () { return []; },
          loadPlayerRecords: function (name) {
            var slug = slugByNick.get(norm(name));
            if (!slug) return Promise.resolve(null);
            return fetch(TRACKER_RAW_BASE + '/drivers/' + encodeURIComponent(slug) + '/profile.json')
              .then(function (r) { return r.ok ? r.json() : null; })
              .catch(function () { return null; });
          },
          getCarRanking: function () { return []; }
        });
        resolve(window.WotanBayviewProfilePopup);
      };
      s.onerror = function () { popupPromise = null; reject(new Error('Profile popup failed to load.')); };
      document.head.appendChild(s);
    });
    return popupPromise;
  }

  function search(term) {
    var q = norm(term);
    if (searchCache.has(q)) return searchCache.get(q);
    var matches = [];
    for (var i = 0; i < drivers.length; i++) {
      var nick = String(drivers[i].nickname || '');
      var k = norm(nick);
      var at = k.indexOf(q);
      if (at === -1) continue;
      var row = rankingByNick.get(k);
      matches.push({
        nickname: nick,
        score: k === q ? 0 : (at === 0 ? 1 : 2),
        wins: row ? Number(row.wins || 0) : 0,
        rank: row ? Number(row.rank || 0) : 0,
        profile: claimedByNick.get(k) || null
      });
    }
    matches.sort(function (a, b) {
      return a.score - b.score || b.wins - a.wins || a.nickname.localeCompare(b.nickname);
    });
    var out = { total: matches.length, rows: matches.slice(0, MAX_RESULTS) };
    searchCache.set(q, out);
    return out;
  }

  function cardHtml(row) {
    var prof = row.profile || {};
    var code = String(prof.countryCode || '').trim().toLowerCase();
    var flag = /^[a-z]{2}$/.test(code)
      ? '<img class="bvprof-flag" src="https://flagcdn.com/w40/' + esc(code) + '.png" alt="" loading="lazy">'
      : '';
    var meta = [prof.nationality, prof.car].filter(Boolean).join(' · ') || 'Bayview driver';
    var initial = esc(String(row.nickname || 'D').trim().slice(0, 1).toUpperCase() || 'D');
    return '<button type="button" class="bvprof-card" data-bvprof-open="' + esc(row.nickname) + '">'
      + '<span class="bvprof-avatar" aria-hidden="true">' + initial + '</span>'
      + '<span class="bvprof-card-main">'
      + '<span class="bvprof-nick">' + flag + esc(row.nickname) + '</span>'
      + '<span class="bvprof-meta">' + esc(meta) + '</span>'
      + (row.rank
        ? '<span class="bvprof-rank">RANK #' + row.rank.toLocaleString() + '</span>'
        : '<span class="bvprof-rank is-unranked">UNRANKED</span>')
      + '</span>'
      + '<span class="bvprof-wins' + (row.wins ? '' : ' is-zero') + '"><b>' + row.wins.toLocaleString() + '</b><span>WINS</span></span>'
      + '</button>';
  }

  function setStatus(text) { statusEl.textContent = text; }

  function render(term) {
    var q = norm(term);
    if (q.length < MIN_CHARS) {
      resultsEl.innerHTML = '';
      setStatus('Type at least ' + MIN_CHARS + ' characters to search.');
      return;
    }
    var seq = ++searchSeq;
    setStatus('Searching drivers…');
    Promise.all([ensureData(), ensurePopup().catch(function () { return null; })]).then(function () {
      if (seq !== searchSeq || norm(input.value) !== q) return;
      /* Re-filter now that the popup ban rules are live. */
      drivers = drivers.filter(function (d) { return !isBlocked(d.nickname); });
      searchCache.clear();
      var out = search(q);
      resultsEl.innerHTML = out.rows.map(cardHtml).join('');
      if (!out.total) {
        setStatus('No driver found for “' + term.trim() + '”. Check the spelling or try a shorter search.');
      } else if (out.total > out.rows.length) {
        setStatus(out.total.toLocaleString() + ' drivers match — showing the first ' + out.rows.length + '. Keep typing to narrow it down.');
      } else {
        setStatus(out.total.toLocaleString() + (out.total === 1 ? ' driver' : ' drivers') + ' found · ' + drivers.length.toLocaleString() + ' drivers indexed, winners and winless alike.');
      }
    }).catch(function () {
      if (seq !== searchSeq) return;
      resultsEl.innerHTML = '';
      setStatus('Driver index unavailable right now. Try again in a few seconds.');
    });
  }

  function openProfile(name, push) {
    var nick = String(name || '').trim();
    if (!nick) return;
    if (isBlocked(nick)) {
      setStatus('That driver is banned / excommunicado and has no public profile.');
      return;
    }
    Promise.all([ensureData(), ensurePopup()]).then(function (parts) {
      if (isBlocked(nick)) {
        setStatus('That driver is banned / excommunicado and has no public profile.');
        return;
      }
      if (push) {
        var url = new URL(window.location.href);
        url.searchParams.set('nick', nick);
        url.searchParams.delete('player');
        window.history.pushState({ nick: nick }, '', url);
      }
      parts[1].open(nick);
    }).catch(function () {
      setStatus('Profile unavailable right now. Try again in a few seconds.');
    });
  }

  input.addEventListener('input', function () {
    clearBtn.hidden = !input.value;
    window.clearTimeout(debounceTimer);
    var value = input.value;
    debounceTimer = window.setTimeout(function () { render(value); }, DEBOUNCE_MS);
  });
  input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      var first = resultsEl.querySelector('[data-bvprof-open]');
      if (first) openProfile(first.getAttribute('data-bvprof-open'), true);
    } else if (event.key === 'Escape') {
      input.value = '';
      clearBtn.hidden = true;
      render('');
    }
  });
  clearBtn.addEventListener('click', function () {
    input.value = '';
    clearBtn.hidden = true;
    render('');
    input.focus();
  });
  resultsEl.addEventListener('click', function (event) {
    var card = event.target.closest ? event.target.closest('[data-bvprof-open]') : null;
    if (card) openProfile(card.getAttribute('data-bvprof-open'), true);
  });

  /* Deep link: /bv/profiles/?nick=<nick> (legacy ?player= also accepted). */
  var params = new URLSearchParams(window.location.search);
  var deepNick = (params.get('nick') || params.get('player') || '').trim();
  if (deepNick) {
    input.value = deepNick;
    clearBtn.hidden = false;
    if (isBlocked(deepNick)) {
      setStatus('That driver is banned / excommunicado and has no public profile.');
    } else {
      render(deepNick);
      openProfile(deepNick, false);
    }
  }
  window.addEventListener('popstate', function () {
    var nick = (new URLSearchParams(window.location.search).get('nick') || '').trim();
    if (nick) openProfile(nick, false);
    else {
      var modal = document.getElementById('bvDriverProfileModal');
      if (modal) modal.remove();
    }
  });
  /* Closing the popup clears ?nick= without reloading. */
  var modalSeen = false;
  new MutationObserver(function () {
    if (document.getElementById('bvDriverProfileModal')) { modalSeen = true; return; }
    if (!modalSeen) return;
    modalSeen = false;
    var url = new URL(window.location.href);
    if (url.searchParams.has('nick')) {
      url.searchParams.delete('nick');
      window.history.replaceState({}, '', url);
    }
  }).observe(document.body, { childList: true });
})();
