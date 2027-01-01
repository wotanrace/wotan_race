/* BAYVIEW PROFILES // bv/profiles
   Search every driver who ever raced on Bayview (including 0 wins) and open
   the SAME profile popup used by Bayview Live (player-profile.js).
   Light by design (prof3): nothing is fetched on page open and the 13k
   driver index NEVER downloads to the browser in the normal path — search
   runs server-side in the wotan-profiles-search worker, which returns only
   the matches (<=30, ~2 KB). The old full-index download remains ONLY as
   an error fallback if the worker is unreachable. */
(function () {
  'use strict';
  var SEARCH_API = 'https://wotan-profiles-search.wotan-khan-live.workers.dev';
  var TRACKER_RAW_BASE = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER';
  var POPUP_SRC = '/bayview_live/player-profile.v20270101winstrophy1.js?v=20270101winstrophy1';
  var FX_SRC = '/widgets/new-year-fx.js?v=20261231frameaudio1';
  var RESOLVER_SRC = '/bayview_live/car-records-3d-resolver.js?v=20261231exhaust1';
  var deepTab = ''; /* ?tab=garage deep link (COLLECTED -> collector garage) */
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
  var alias = function () { return window.WotanNickAlias || null; };
  var canonName = function (n) { var a = alias(); return a ? a.canonicalName(n) : String(n || '').trim(); };
  var canonKey = function (n) { var a = alias(); return a ? a.canonicalKey(n) : norm(n); };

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

  var drivers = null;          // fallback only: [{nickname, slug}]
  var rankingRows = [];        // popup context: current driver ranking row
  var rankingByNick = new Map();
  var claimedByNick = new Map();
  var slugByNick = new Map();
  var doomMeta = {};
  var indexedCount = 0;
  var dataPromise = null;
  var popupPromise = null;
  var searchCache = new Map();
  var driverCache = new Map();
  var debounceTimer = 0;
  var searchSeq = 0;

  function isBlocked(name) {
    var k = norm(name);
    if (!k || BLOCKED.has(k)) return true;
    var popup = window.WotanBayviewProfilePopup;
    if (popup && typeof popup.isBanned === 'function' && popup.isBanned(name)) return true;
    return false;
  }

  /* FALLBACK ONLY (worker unreachable): the prof1 full-index download.
     Never runs in the normal path. No cache-buster: HTTP cache applies. */
  function ensureData() {
    if (dataPromise) return dataPromise;
    dataPromise = Promise.all([
      fetch(TRACKER_RAW_BASE + '/drivers/index.json').then(function (r) {
        if (!r.ok) throw new Error('drivers index HTTP ' + r.status);
        return r.json();
      }),
      fetch(TRACKER_RAW_BASE + '/overall.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/data/driver_profiles.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (parts) {
      var idx = parts[0], overall = parts[1], claimed = parts[2];
      drivers = (idx && Array.isArray(idx.drivers) ? idx.drivers : [])
        .filter(function (d) { return d && d.nickname && !isBlocked(d.nickname); });
      indexedCount = drivers.length;
      drivers.forEach(function (d) { slugByNick.set(norm(d.nickname), String(d.slug || '')); });
      rankingRows = (alias() ? alias().mergeRanking(overall && Array.isArray(overall.ranking) ? overall.ranking : []) : (overall && Array.isArray(overall.ranking) ? overall.ranking : []))
        .filter(function (row) { return row && row.winner && !isBlocked(row.winner); });
      rankingByNick = new Map(rankingRows.map(function (row) { return [norm(row.winner), row]; }));
      var profiles = claimed && claimed.profiles && typeof claimed.profiles === 'object' ? claimed.profiles : {};
      var canonProfiles = alias() ? alias().mergeProfiles(profiles) : profiles;
      Object.keys(canonProfiles).forEach(function (k) { claimedByNick.set(norm(k), canonProfiles[k]); });
      if (overall) {
        doomMeta = {
          totalRaces: Number(overall.totalRaces || 0),
          doomCycleSize: Number(overall.doomCycleSize || 10000),
          doomTriggerWins: Number(overall.doomTriggerWins || 777),
          doomCycleNumber: Number(overall.doomCycleNumber || 1),
          doomCycleStartRace: Number(overall.doomCycleStartRace || 1),
          doomCycleEndRace: Number(overall.doomCycleEndRace || 10000),
          doomCurse: (overall.doomCurse && typeof overall.doomCurse === 'object')
            ? overall.doomCurse : undefined
        };
      }
      return drivers;
    }).catch(function (err) {
      dataPromise = null;
      throw err;
    });
    return dataPromise;
  }

  function rateLimitMessage(err) {
    var sec = Number(err && err.retryAfterSec || 0);
    if (sec >= 120) return 'Too many searches right now. Please wait about ' + Math.ceil(sec / 60) + ' minutes and try again.';
    if (sec > 0) return 'Too many searches right now. Please wait about ' + sec + ' seconds and try again.';
    return 'Too many searches right now. Please wait a bit and try again.';
  }

  function apiGet(path) {
    return fetch(SEARCH_API + path).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (body) {
        if (r.status === 429) {
          /* Rate limited: friendly message, NEVER the heavy fallback. */
          var err = new Error('rate_limited');
          err.rateLimited = true;
          err.retryAfterSec = Number((body && body.retryAfterSec) || r.headers.get('retry-after') || 0);
          throw err;
        }
        if (!r.ok && !(body && body.found === false)) throw new Error('search API HTTP ' + r.status);
        return body;
      });
    });
  }

  /* Normal path: server-side search, only the matches come down. */
  function searchRemote(term) {
    var q = norm(term);
    if (searchCache.has(q)) return Promise.resolve(searchCache.get(q));
    return apiGet('/search?q=' + encodeURIComponent(term.trim())).then(function (body) {
      if (!body || !body.ok || !Array.isArray(body.results)) throw new Error('search API bad response');
      indexedCount = Number(body.indexed || indexedCount);
      var out = {
        total: Number(body.total || 0),
        rows: body.results.filter(function (row) { return row && row.nickname && !isBlocked(row.nickname); })
      };
      if (alias()) {
        var byCanon = new Map();
        out.rows.forEach(function (row) {
          var ck = canonKey(row.nickname);
          var cur = byCanon.get(ck);
          var next = Object.assign({}, row, { nickname: canonName(row.nickname) });
          if (!cur) { byCanon.set(ck, next); return; }
          var mergedRows = alias().mergeRanking([
            { winner: cur.nickname, wins: cur.wins || 0, rank: cur.rank || 0 },
            { winner: row.nickname, wins: row.wins || 0, rank: row.rank || 0 }
          ]);
          cur.wins = mergedRows[0] ? mergedRows[0].wins : cur.wins;
          if (!cur.profile && next.profile) cur.profile = next.profile;
          if (!cur.slug && next.slug) cur.slug = next.slug;
        });
        out.rows = Array.from(byCanon.values());
        out.total = out.rows.length;
      }
      out.rows.forEach(function (row) { if (row.slug) slugByNick.set(norm(row.nickname), String(row.slug)); });
      searchCache.set(q, out);
      return out;
    });
  }

  function driverRemote(nick) {
    var k = norm(nick);
    if (driverCache.has(k)) return Promise.resolve(driverCache.get(k));
    return apiGet('/driver?nick=' + encodeURIComponent(nick)).then(function (body) {
      if (!body) throw new Error('search API bad response');
      driverCache.set(k, body);
      return body;
    });
  }

  /* CAR RECORDS 3D resolver, loaded lazily in parallel with the popup
     (nothing extra on page open, same moment the 397 KB popup is fetched).
     The profile popup's car click opens the CAR RECORDS modal here too,
     so without this the modal would never show the 3D car on this page.
     Failure is ignored on purpose: the modal then renders without 3D
     (fail-closed) and the profile still opens. */
  function ensureCarRecordsResolver() {
    if (window.WotanCarRecords3D) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      var s = document.createElement('script');
      s.src = RESOLVER_SRC;
      s.onload = finish;
      s.onerror = finish;
      /* A hung request fires neither load nor error: never let it block
         the profile from opening (fail-open, modal just has no 3D). */
      setTimeout(finish, 3000);
      document.head.appendChild(s);
    });
  }


  /* New Year FX glue, lazy with the popup (fail-open: 3D card). */
  function ensureNewYearFx() {
    if (window.WotanNewYearFx) return Promise.resolve();
    return new Promise(function (resolve) {
      var done=false; var finish=function(){if(!done){done=true;resolve();}};
      var s=document.createElement('script'); s.src=FX_SRC;
      s.onload=function(){ try{ if(window.WotanNewYearFx) WotanNewYearFx.configure({assets:{audio:'/widgets/new-year-audio.js?v=20261231frameaudio1',badge2026Js:'/widgets/badge-2026.js?v=20261231frameaudio1',badge2026Css:'/widgets/badge-2026.css?v=20261231frameaudio1',badge2027Js:'/widgets/badge-2027.js?v=20261231frameaudio1',badge2027Css:'/widgets/badge-2027.css?v=20261231frameaudio1'}}); }catch(_ ){} finish(); };
      s.onerror=finish; setTimeout(finish,3000); document.head.appendChild(s);
    });
  }

  function ensurePopup() {
    if (window.WotanBayviewProfilePopup) return Promise.resolve(window.WotanBayviewProfilePopup);
    if (popupPromise) return popupPromise;
    var resolverReady = ensureCarRecordsResolver();
    ensureNewYearFx();
    popupPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = POPUP_SRC;
      s.onload = function () {
        if (!window.WotanBayviewProfilePopup) { reject(new Error('Profile popup failed to load.')); return; }
        window.WotanBayviewProfilePopup.configure({
          getProfile: function (name) { return claimedByNick.get(norm(name)) || null; },
          getData: function () {
            return Object.assign({ ranking: rankingRows, races: [], recentRaces: [] }, doomMeta);
          },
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
        /* Open only after the resolver settled, so a car click inside the
           popup can never race ahead of it and miss the 3D. */
        resolverReady.then(function () { resolve(window.WotanBayviewProfilePopup); });
      };
      s.onerror = function () { popupPromise = null; reject(new Error('Profile popup failed to load.')); };
      document.head.appendChild(s);
    });
    return popupPromise;
  }

  function searchLocal(term) {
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
    searchRemote(term).catch(function (err) {
      if (err && err.rateLimited) throw err; // 429: no heavy fallback
      /* Worker unreachable: error fallback only (full index, prof1 path). */
      return ensureData().then(function () { return searchLocal(term); });
    }).then(function (out) {
      if (seq !== searchSeq || norm(input.value) !== q) return;
      resultsEl.innerHTML = out.rows.map(cardHtml).join('');
      if (!out.total) {
        setStatus('No driver found for “' + term.trim() + '”. Check the spelling or try a shorter search.');
      } else if (out.total > out.rows.length) {
        setStatus(out.total.toLocaleString() + ' drivers match — showing the first ' + out.rows.length + '. Keep typing to narrow it down.');
      } else {
        setStatus(out.total.toLocaleString() + (out.total === 1 ? ' driver' : ' drivers') + ' found · ' + indexedCount.toLocaleString() + ' drivers indexed, winners and winless alike.');
      }
    }).catch(function (err) {
      if (seq !== searchSeq) return;
      resultsEl.innerHTML = '';
      setStatus(err && err.rateLimited
        ? rateLimitMessage(err)
        : 'Driver index unavailable right now. Try again in a few seconds.');
    });
  }

  function openProfile(name, push) {
    var nick = canonName(name);
    if (!nick) return;
    if (isBlocked(nick)) {
      setStatus('That driver is banned / excommunicado and has no public profile.');
      return;
    }
    /* Normal path: one small /driver lookup feeds the popup context
       (slug, ranking row, claimed profile, doom meta). Fallback only on
       worker error: full index (prof1 path). */
    driverRemote(nick).then(function (body) {
      if (body && body.banned) return 'banned';
      if (!body || !body.found || !body.driver) return 'notfound';
      var d = body.driver;
      if (isBlocked(d.nickname)) return 'banned';
      if (d.slug) slugByNick.set(norm(d.nickname), String(d.slug));
      if (d.profile) claimedByNick.set(canonKey(d.nickname), d.profile);
      rankingRows = d.ranking ? (alias() ? alias().mergeRanking([d.ranking]) : [d.ranking]) : [];
      if (body.meta) doomMeta = body.meta;
      indexedCount = Number(body.indexed || indexedCount);
      /* Alias deep link: worker row may be the alias row; the popup
         opens canonical and merges alias records/achievements. */
      return canonName(d.nickname);
    }).catch(function (err) {
      if (err && err.rateLimited) throw err; // 429: no heavy fallback
      return ensureData().then(function () {
        if (!slugByNick.has(norm(nick))) return 'notfound';
        if (rankingByNick.size) rankingRows = Array.from(rankingByNick.values());
        return nick;
      });
    }).then(function (resolved) {
      if (resolved === 'banned') {
        setStatus('That driver is banned / excommunicado and has no public profile.');
        return null;
      }
      if (resolved === 'notfound') {
        setStatus('No driver found for “' + nick + '”. Check the spelling or try a search.');
        return null;
      }
      var aliasCtx = Promise.resolve();
      if (alias() && alias().isDeclared(resolved)) {
        aliasCtx = Promise.all(alias().namesFor(resolved).map(function (n) {
          return driverRemote(n).catch(function () { return null; });
        })).then(function (bodies) {
          var rows = [], profs = {};
          bodies.forEach(function (b) {
            if (!b || !b.found || !b.driver) return;
            if (b.driver.ranking) rows.push(b.driver.ranking);
            if (b.driver.profile) profs[norm(b.driver.nickname)] = b.driver.profile;
            if (b.driver.slug) slugByNick.set(canonKey(b.driver.nickname), String(b.driver.slug));
          });
          if (rows.length) rankingRows = alias().mergeRanking(rows);
          var mergedProfs = alias().mergeProfiles(profs);
          Object.keys(mergedProfs).forEach(function (k) { claimedByNick.set(k, mergedProfs[k]); });
        });
      }
      return aliasCtx.then(function () { return ensurePopup(); }).then(function (popup) {
        if (isBlocked(resolved)) {
          setStatus('That driver is banned / excommunicado and has no public profile.');
          return;
        }
        var url0 = new URL(window.location.href);
        if (!push && (url0.searchParams.get('nick') || url0.searchParams.get('player')) &&
            canonName(url0.searchParams.get('nick') || url0.searchParams.get('player')) === resolved &&
            (url0.searchParams.get('nick') || '') !== resolved) {
          url0.searchParams.set('nick', resolved);
          url0.searchParams.delete('player');
          window.history.replaceState({ nick: resolved }, '', url0);
        }
        if (push) {
          var url = new URL(window.location.href);
          url.searchParams.set('nick', resolved);
          url.searchParams.delete('player');
          window.history.pushState({ nick: resolved }, '', url);
        }
        popup.open(resolved, deepTab ? { tab: deepTab } : undefined);
        deepTab = '';
      });
    }).catch(function (err) {
      setStatus(err && err.rateLimited
        ? rateLimitMessage(err)
        : 'Profile unavailable right now. Try again in a few seconds.');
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
  deepTab = (params.get('tab') || '').trim();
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
