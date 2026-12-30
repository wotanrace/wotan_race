/* Wotan Race driver badges (selos).
   Verified Racer: computed live by the page (Discord + real site account).
   Unverified: internal-only silhouette + orange "?", computed for every
   non-verified driver; shown only in internal mode (?internal=1, persisted
   in localStorage; ?internal=0 turns it off). Never rendered publicly.
   Continental / Twitch / Liga Clandestina: lists in /data/badges.json —
   add the driver's nickname there and publish to award the badge. */
(function () {
  'use strict';
  var SILHOUETTE = 'M12.00 0.80C12.97 0.80 13.81 2.70 14.90 3.06C16.00 3.42 17.80 2.37 18.58 2.94C19.37 3.51 18.93 5.54 19.60 6.47C20.28 7.41 22.35 7.62 22.65 8.54C22.95 9.46 21.40 10.85 21.40 12.00C21.40 13.15 22.95 14.54 22.65 15.46C22.35 16.38 20.28 16.59 19.60 17.53C18.93 18.46 19.37 20.49 18.58 21.06C17.80 21.63 16.00 20.58 14.90 20.94C13.81 21.30 12.97 23.20 12.00 23.20C11.03 23.20 10.19 21.30 9.10 20.94C8.00 20.58 6.20 21.63 5.42 21.06C4.63 20.49 5.07 18.46 4.40 17.53C3.72 16.59 1.65 16.38 1.35 15.46C1.05 14.54 2.60 13.15 2.60 12.00C2.60 10.85 1.05 9.46 1.35 8.54C1.65 7.62 3.72 7.41 4.40 6.47C5.07 5.54 4.63 3.51 5.42 2.94C6.20 2.37 8.00 3.42 9.10 3.06C10.19 2.70 11.03 0.80 12.00 0.80Z';
  var DEFS = {
    verified: {
      name: 'Verified — Racer',
      tag: 'BLUE SEAL',
      desc: 'This driver is verified: a member of the Wotan_Race Discord AND holder of a real account on this site (login, password and recovery). Both are required — Discord alone or a claimed profile alone does not earn the seal.',
      how: 'Join the Wotan_Race Discord and create your account on wotanrace.org with your exact in-game nickname. The seal appears automatically once both sides match.',
      fill: '#2f80ff', stroke: 'none', mark: '<path d="M10.6 15.6 7.4 12.4l-1.5 1.5 4.7 4.7 8.5-8.5-1.5-1.5Z" fill="#fff"/>'
    },
    unverified: {
      name: 'Not Verified',
      tag: 'INTERNAL ONLY',
      desc: 'Internal marker: this driver is not a Verified Racer yet (missing the Discord membership, the real site account, or both). The empty silhouette with the orange question mark is an attention flag for the team — it is never shown on the public site.',
      how: 'To clear it, the driver joins the Wotan_Race Discord and creates a real account on wotanrace.org. It then becomes the blue Verified seal.',
      fill: 'rgba(130,140,155,0.16)', stroke: '#8a94a6', mark: '<text x="12" y="16.8" text-anchor="middle" font-family="Exo 2,Arial,sans-serif" font-size="13" font-weight="800" fill="#ff8c1a">?</text>'
    },
    continental: {
      name: 'Continental',
      tag: 'BLACK & GOLD SEAL',
      desc: 'This driver runs the Continental extension — the telemetry layer of the Continental project (throttle, brake, nitrous and steering angles synced from the game).',
      how: 'Install and activate the Continental extension and race with it synced. The black & gold seal is awarded to confirmed extension users.',
      fill: '#0a0a0a', stroke: '#d4af37', mark: '<text x="12" y="16.4" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="700" fill="#d4af37">C</text>'
    },
    twitch: {
      name: 'Twitch Project',
      tag: 'PURPLE SEAL',
      desc: 'This driver takes part in the Wotan Race Twitch project — streaming, appearing on stream, or helping run the broadcasts.',
      how: 'Join the Twitch project crew (talk to the team on Discord). Participants are listed by the team and receive the purple seal.',
      fill: '#9146ff', stroke: 'none', mark: '<text x="12" y="16.4" text-anchor="middle" font-family="Exo 2,Arial,sans-serif" font-size="12" font-weight="800" fill="#fff">T</text>'
    },
    liga: {
      name: 'Liga Clandestina',
      tag: 'RED SEAL',
      desc: 'This driver races in the Liga Clandestina — the underground league. Red seal, no questions asked.',
      how: 'Enter the Liga Clandestina and race its rounds. League drivers are listed by the organizers and receive the red seal.',
      fill: '#d90429', stroke: 'none', mark: '<text x="12" y="16.4" text-anchor="middle" font-family="Exo 2,Arial,sans-serif" font-size="12" font-weight="800" fill="#fff">L</text>'
    }
  };
  var ORDER = ['continental', 'twitch', 'liga'];
  var lists = { continental: new Set(), twitch: new Set(), liga: new Set() };
  var loaded = false;
  /* [badgekeep-pure:start]
     Last-good union: a partial/empty badges.json never erases a known
     seal. Lists seed from the local last-good cache so seals paint on
     the first frame, and every fetch only ever adds names. */
  function mergeBadgeLists(current, incoming) {
    var out = {}, total = 0;
    ORDER.forEach(function (bk) {
      out[bk] = new Set(current && current[bk] ? Array.from(current[bk]) : []);
      var add = incoming && Array.isArray(incoming[bk]) ? incoming[bk] : [];
      add.forEach(function (n) { var k = key(n); if (k) out[bk].add(k); });
      total += out[bk].size;
    });
    return { lists: out, total: total };
  }
  /* [badgekeep-pure:end] */
  var BADGE_LISTS_CACHE_KEY = 'wotan_badge_lists_v1';
  try {
    var cachedLists = JSON.parse(localStorage.getItem(BADGE_LISTS_CACHE_KEY) || 'null');
    if (cachedLists && typeof cachedLists === 'object') {
      var seeded = mergeBadgeLists(lists, cachedLists);
      if (seeded.total > 0) { lists = seeded.lists; loaded = true; }
    }
  } catch (e) {}

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function key(nick) { return String(nick || '').trim().toLowerCase(); }

  function internalMode() {
    try {
      var q = new URLSearchParams(window.location.search);
      if (q.get('internal') === '1') localStorage.setItem('wotan_internal', '1');
      if (q.get('internal') === '0') localStorage.removeItem('wotan_internal');
      return localStorage.getItem('wotan_internal') === '1';
    } catch (e) { return false; }
  }

  function svg(badgeKey, size) {
    var d = DEFS[badgeKey]; if (!d) return '';
    var s = size || 16;
    return '<svg class="wr-badge-svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" role="img" aria-label="' + esc(d.name) + '"><path d="' + SILHOUETTE + '" fill="' + d.fill + '"' + (d.stroke !== 'none' ? ' stroke="' + d.stroke + '" stroke-width="1.3"' : '') + '/>' + d.mark + '</svg>';
  }

  function badgeButton(badgeKey, nick) {
    var d = DEFS[badgeKey];
    return '<button type="button" class="wr-badge wr-badge-' + badgeKey + '" data-wotan-badge="' + badgeKey + '" data-driver="' + esc(nick || '') + '" title="' + esc(d.name) + ' — click for details" aria-label="' + esc(d.name) + ' badge">' + svg(badgeKey, 16) + '</button>';
  }

  /* opts: { verified: bool } — verified computed by the caller (Discord + real site account rule). */
  function htmlFor(nick, opts) {
    opts = opts || {};
    /* EXCOMMUNICADO sobrepoe tudo: nenhum selo (verificado/Diamond/grupo). */
    if (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick)) return '';
    var out = '';
    if (opts.verified) out += badgeButton('verified', nick);
    else if (opts.verified === false && internalMode()) out += badgeButton('unverified', nick);
    var k = key(nick);
    ORDER.forEach(function (bk) { if (lists[bk].has(k)) out += badgeButton(bk, nick); });
    return out ? '<span class="wr-badges">' + out + '</span>' : '';
  }

  function has(badgeKey, nick) {
    if (window.WotanExcommGuard && window.WotanExcommGuard.isExcommunicado(nick)) return false;
    return lists[badgeKey] ? lists[badgeKey].has(key(nick)) : false;
  }

  function load() {
    var urls = ['/data/badges.json?v=20261227bdg1', '../data/badges.json?v=20261227bdg1', 'data/badges.json?v=20261227bdg1'];
    var tryNext = function (i) {
      if (i >= urls.length) return Promise.resolve(false);
      return fetch(urls[i]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
        var merged = mergeBadgeLists(lists, j);
        lists = merged.lists;
        if (merged.total > 0) {
          try {
            var save = {};
            ORDER.forEach(function (bk) { save[bk] = Array.from(lists[bk]); });
            localStorage.setItem(BADGE_LISTS_CACHE_KEY, JSON.stringify(save));
          } catch (e) {}
        }
        loaded = true;
        document.dispatchEvent(new CustomEvent('wotan-badges-loaded'));
        return true;
      }).catch(function () { return tryNext(i + 1); });
    };
    return tryNext(0);
  }

  var style = document.createElement('style');
  style.textContent = [
    '.wr-badges{display:inline-flex;align-items:center;gap:3px;flex:0 0 auto;margin-left:4px}',
    '.wr-badge{display:inline-flex;align-items:center;justify-content:center;padding:0;margin:0;border:0;background:none;cursor:pointer;line-height:0;flex:0 0 auto;border-radius:50%}',
    '.wr-badge:hover .wr-badge-svg{transform:scale(1.18)}',
    '.wr-badge-svg{display:block;transition:transform .12s ease;filter:drop-shadow(0 0 4px rgba(0,0,0,.55))}',
    '.wr-badge-verified .wr-badge-svg{filter:drop-shadow(0 0 4px rgba(47,128,255,.55))}',
    '.wr-badge-continental .wr-badge-svg{filter:drop-shadow(0 0 4px rgba(212,175,55,.5))}',
    '.wr-badge-twitch .wr-badge-svg{filter:drop-shadow(0 0 4px rgba(145,70,255,.55))}',
    '.wr-badge-liga .wr-badge-svg{filter:drop-shadow(0 0 4px rgba(217,4,41,.55))}',
    '.wr-badge-unverified .wr-badge-svg{filter:drop-shadow(0 0 4px rgba(255,140,26,.45))}',
    '.wr-badge-overlay{position:fixed;inset:0;z-index:99990;background:rgba(3,4,8,.72);backdrop-filter:blur(3px);display:flex;overflow-y:auto;padding:18px;box-sizing:border-box;-webkit-user-select:none;user-select:none}',
    '.wr-badge-dialog{position:relative;margin:auto;width:min(980px,100%);color:#e8eaf0;font-family:"Exo 2",Arial,sans-serif;text-align:center;outline:none}',
    '.wr-badge-dialog .wr-badge-driver{color:#c9cedb;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-shadow:0 1px 4px rgba(0,0,0,.8)}',
    '.wr-badge-carousel{position:relative;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}',
    '.wr-badge-track{display:flex;gap:18px;width:max-content;padding:26px calc(50% - min(170px,36vw));box-sizing:border-box}',
    '.wr-badge-carousel::-webkit-scrollbar{height:6px}',
    '.wr-badge-carousel::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:999px}',
    '.wr-badge-carousel::-webkit-scrollbar-track{background:transparent}',
    '.wr-badge-card{position:relative;flex:0 0 min(340px,72vw);width:min(340px,72vw);display:flex;flex-direction:column;border-radius:14px;perspective:1200px;--wr-card-w:min(340px,72vw);--wr-card-h:520px;--wr-card-t:14px;box-shadow:0 6px 18px rgba(0,0,0,.55);box-sizing:border-box;-webkit-user-select:none;user-select:none;opacity:.4;transform:scale(.88);z-index:1;scroll-snap-align:center;cursor:pointer;transition:opacity .35s ease,transform .35s ease,box-shadow .35s ease;outline:none}',
    '.wr-badge-card.is-active{opacity:1;transform:scale(1);z-index:5;box-shadow:0 24px 60px rgba(0,0,0,.7);cursor:grab;touch-action:none}',
    '.wr-badge-card:focus-visible{outline:2px solid #fff;outline-offset:3px}',
    '.wr-badge-slot{position:absolute;top:12px;left:50%;transform:translateX(-50%);width:64px;height:10px;border-radius:999px;background:#0d0f14;box-shadow:inset 0 1px 2px #000,0 1px 0 rgba(255,255,255,.25);z-index:3}',
    '.wr-badge-inner{position:relative;z-index:1;flex:1 1 auto;display:flex;flex-direction:column;align-items:center;padding:20px 18px 16px;border-radius:12px;background:radial-gradient(circle at 50% 22%,color-mix(in srgb,var(--wr-accent,#60a5fa) 24%,var(--wr-bg,#142a46) 76%) 0%,var(--wr-bg,#142a46) 62%,color-mix(in srgb,var(--wr-bg,#142a46) 70%,#000 30%) 100%);border:1px solid color-mix(in srgb,var(--wr-accent,#60a5fa) 32%,transparent 68%);overflow:hidden;text-align:center;box-sizing:border-box}',
    '.wr-badge-card .wr-badge-big{display:flex;justify-content:center;margin-bottom:12px}',
    '.wr-badge-card h3{margin:0 0 8px;font-family:Orbitron,"Exo 2",sans-serif;font-size:19px;letter-spacing:.06em;text-transform:uppercase;color:#fff}',
    '.wr-badge-card .wr-badge-tag{margin:0 0 14px;padding:4px 12px;border:1px solid color-mix(in srgb,var(--wr-accent,#60a5fa) 75%,#fff 25%);border-radius:4px;background:color-mix(in srgb,var(--wr-accent,#60a5fa) 22%,rgba(0,0,0,.6) 78%);color:#fff;font:800 10px Orbitron,sans-serif;letter-spacing:.22em;text-align:center}',
    '.wr-badge-card p{margin:0 0 12px;font-size:14px;line-height:1.55;color:#c9cedb;text-align:left}',
    '.wr-badge-card .wr-badge-how{margin-top:auto;width:100%;box-sizing:border-box;border-top:1px solid rgba(255,255,255,.1);padding-top:12px}',
    '.wr-badge-card .wr-badge-how b{color:#fff}',
    '.wr-badge-footer{position:absolute;right:0;bottom:10px;left:0;z-index:2;text-align:center;color:rgba(15,18,24,.78);font:900 10px Orbitron,sans-serif;letter-spacing:.12em;text-shadow:0 1px 0 rgba(255,255,255,.3)}',
    '.wr-badge-card.is-grabbing{cursor:grabbing}',
    '.wr-badge-card *{-webkit-user-select:none;user-select:none;-webkit-user-drag:none}',
    '.wr-badge-3d{position:relative;flex:1 1 auto;display:flex;transform-style:preserve-3d;transition:transform .45s ease;will-change:transform}',
    '.wr-badge-3d.is-dragging{transition:none}',
    '.wr-badge-face{border-radius:14px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;box-sizing:border-box}',
    '.wr-badge-face-front{position:relative;flex:1 1 auto;display:flex;flex-direction:column;padding:30px 14px 38px;background:linear-gradient(160deg,color-mix(in srgb,var(--wr-frame,#95aac0) 92%,#fff 8%) 0%,var(--wr-frame,#95aac0) 42%,color-mix(in srgb,var(--wr-frame,#95aac0) 68%,#1b2029 32%) 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.35);transform:translateZ(calc(var(--wr-card-t) / 2))}',
    '.wr-badge-face-back{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:30px 22px 38px;text-align:center;color:#e8eaf0;background:radial-gradient(circle at 50% 24%,color-mix(in srgb,var(--wr-accent,#60a5fa) 26%,var(--wr-bg,#142a46) 74%) 0%,var(--wr-bg,#142a46) 62%,color-mix(in srgb,var(--wr-bg,#142a46) 70%,#000 30%) 100%);border:2px solid var(--wr-frame,#95aac0);box-shadow:inset 0 0 0 3px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);transform:rotateY(180deg) translateZ(calc(var(--wr-card-t) / 2))}',
    '.wr-badge-back-kicker{margin-bottom:12px;color:var(--wr-accent,#60a5fa);font:800 9px Orbitron,sans-serif;letter-spacing:.22em}',
    '.wr-badge-face-back .wr-badge-big{display:flex;justify-content:center;margin-bottom:12px}',
    '.wr-badge-back-driver{margin-top:auto;color:#fff;font:900 15px Orbitron,sans-serif;letter-spacing:.08em;text-transform:uppercase;overflow-wrap:anywhere}',
    '.wr-badge-gloss{position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(105deg,transparent calc(var(--wr-gloss-x,50%) - 34%),rgba(255,255,255,.20) var(--wr-gloss-x,50%),transparent calc(var(--wr-gloss-x,50%) + 34%))}',
    '.wr-badge-edge{position:absolute;background:linear-gradient(180deg,#3a4152,#141824 55%,#05070c);backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.wr-badge-edge-left,.wr-badge-edge-right{top:6px;bottom:6px;left:50%;width:var(--wr-card-t);margin-left:calc(var(--wr-card-t) / -2)}',
    '.wr-badge-edge-right{transform:rotateY(90deg) translateZ(calc(var(--wr-card-w) / 2))}',
    '.wr-badge-edge-left{transform:rotateY(90deg) translateZ(calc(var(--wr-card-w) / -2))}',
    '.wr-badge-edge-top,.wr-badge-edge-bottom{left:8px;right:8px;top:50%;height:var(--wr-card-t);margin-top:calc(var(--wr-card-t) / -2);background:linear-gradient(90deg,#05070c,#2c3345 50%,#05070c)}',
    '.wr-badge-edge-top{transform:rotateX(90deg) translateZ(calc(var(--wr-card-h) / 2))}',
    '.wr-badge-edge-bottom{transform:rotateX(90deg) translateZ(calc(var(--wr-card-h) / -2))}',
    '.wr-badge-close{position:absolute;top:0;right:0;z-index:10;border:0;background:none;color:#9aa3b2;font-size:28px;cursor:pointer;line-height:1;padding:6px 8px;text-shadow:0 1px 4px rgba(0,0,0,.8)}',
    '.wr-badge-close:hover{color:#fff}',
    '.wr-badge-all{display:inline-block;margin-top:2px;padding:9px 18px;border-radius:999px;background:#e10600;color:#fff;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:.08em}',
    '.wr-badge-all:hover{background:#ff1e14}',
    '@media (prefers-reduced-motion:reduce){.wr-badge-card,.wr-badge-3d{transition:none}}'
  ].join('\n');
  document.head.appendChild(style);

  /* Popup = carousel with every badge in DEFS (same order as /badges/).
     The clicked badge opens centered, in front, full opacity; the rest
     sit smaller behind at low opacity. Hover (fine pointer only), click,
     tap and keyboard focus all bring a card to the front AND center it. */
  var POPUP_ORDER = ['verified', 'continental', 'twitch', 'liga', 'unverified'];
  /* Frame/accent/bg per badge, from the seal colors already in DEFS;
     card language mirrors .bv-ach-card in player-profile.css. */
  var POPUP_THEME = {
    verified: { frame: '#2f80ff', accent: '#2f80ff', bg: '#142a46' },
    continental: { frame: '#d4af37', accent: '#d4af37', bg: '#171106' },
    twitch: { frame: '#9146ff', accent: '#9146ff', bg: '#1e1033' },
    liga: { frame: '#d90429', accent: '#d90429', bg: '#2b060b' },
    unverified: { frame: '#8a94a6', accent: '#ff8c1a', bg: '#1a1e27' }
  };
  var popup = null;

  function hoverCapable() {
    try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return false; }
  }
  function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function cardOf(badgeKey) {
    if (!popup) return null;
    for (var i = 0; i < popup.cards.length; i++) {
      if (popup.cards[i].getAttribute('data-wr-badge-card') === badgeKey) return popup.cards[i];
    }
    return null;
  }
  function centerLeft(card) {
    return card.offsetLeft + card.offsetWidth / 2 - popup.carousel.clientWidth / 2;
  }
  function activate(badgeKey, opts) {
    opts = opts || {};
    if (!popup || !DEFS[badgeKey]) return;
    var card = cardOf(badgeKey); if (!card) return;
    popup.active = badgeKey;
    popup.cards.forEach(function (c) {
      if (!popup.dragging) resetCard3d(c);
      var on = c === card;
      c.classList.toggle('is-active', on);
      if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
    });
    popup.all.href = '/badges/#' + badgeKey;
    popup.dialog.setAttribute('aria-label', DEFS[badgeKey].name);
    if (opts.center !== false) {
      var left = centerLeft(card);
      var smooth = opts.smooth !== false && !reducedMotion();
      /* Guard: while the carousel slides the card to the middle, other
         cards pass under a stationary cursor and fire mouseenter. Ignore
         hover activation until the slide settles (scrollend shortens the
         guard), so the active card stays active instead of cascading. */
      if (smooth && Math.abs(left - popup.carousel.scrollLeft) > 2) {
        popup.activatedAt = Date.now();
        popup.guardUntil = Date.now() + 700;
        popup.guardX = popup.pointerX; popup.guardY = popup.pointerY;
      }
      popup.carousel.scrollTo({ left: left, behavior: smooth ? 'smooth' : 'auto' });
    }
    if (opts.focus) card.focus({ preventScroll: true });
  }
  function measureCards() {
    if (!popup) return;
    popup.cards.forEach(function (c) {
      if (c.offsetWidth) c.style.setProperty('--wr-card-w', c.offsetWidth + 'px');
      if (c.offsetHeight) c.style.setProperty('--wr-card-h', c.offsetHeight + 'px');
    });
  }
  function resetCard3d(card) {
    var el = card.querySelector('.wr-badge-3d');
    if (el) { el.classList.remove('is-dragging'); el.style.transform = 'rotateX(0deg) rotateY(0deg)'; }
    card.classList.remove('is-grabbing');
    card.style.setProperty('--wr-gloss-x', '50%');
  }
  function hoverActivate(card, e) {
    if (!popup || popup.dragging || !hoverCapable()) return;
    var badgeKey = card.getAttribute('data-wr-badge-card');
    if (badgeKey === popup.active) return;
    if (Date.now() < popup.guardUntil) return;
    popup.pointerX = e.clientX; popup.pointerY = e.clientY;
    activate(badgeKey);
  }
  function settleNearest() {
    if (!popup) return;
    /* A stale scrollend from the previous slide can land just after a
       new activation, while the carousel is still at the old card.
       Settling then would revert to that card; ignore it. */
    if (Date.now() - popup.activatedAt < 250) return;
    /* Slide finished: hover may work again (short buffer for the final
       mouseenter fired by the last frame of the slide). */
    popup.guardUntil = Math.min(popup.guardUntil, Date.now() + 60);
    var mid = popup.carousel.scrollLeft + popup.carousel.clientWidth / 2;
    var best = null, bestDist = Infinity;
    popup.cards.forEach(function (c) {
      var dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (dist < bestDist) { bestDist = dist; best = c; }
    });
    /* Manual swipe/scroll: the card that settled in the middle becomes
       the active one. After a programmatic slide this is already active. */
    if (best && best.getAttribute('data-wr-badge-card') !== popup.active) {
      activate(best.getAttribute('data-wr-badge-card'));
    }
  }

  function openPopup(badgeKey, nick) {
    var d = DEFS[badgeKey]; if (!d) return;
    closePopup();
    var ov = document.createElement('div');
    ov.className = 'wr-badge-overlay';
    var cards = POPUP_ORDER.map(function (k) {
      var b = DEFS[k], t = POPUP_THEME[k];
      return '<article class="wr-badge-card' + (k === badgeKey ? ' is-active' : '') + '" data-wr-badge-card="' + k + '" tabindex="0" role="button" aria-label="' + esc(b.name) + '"'
        + ' style="--wr-frame:' + t.frame + ';--wr-accent:' + t.accent + ';--wr-bg:' + t.bg + '">'
        + '<div class="wr-badge-3d"><div class="wr-badge-face wr-badge-face-front">'
        + '<span class="wr-badge-slot" aria-hidden="true"></span>'
        + '<div class="wr-badge-inner">'
        + '<div class="wr-badge-big">' + svg(k, 84) + '</div>'
        + '<h3>' + esc(b.name) + '</h3><p class="wr-badge-tag">' + esc(b.tag) + '</p>'
        + '<p>' + esc(b.desc) + '</p>'
        + '<p class="wr-badge-how"><b>How to get it:</b> ' + esc(b.how) + '</p>'
        + '</div><div class="wr-badge-footer">WOTAN RACE</div><span class="wr-badge-gloss" aria-hidden="true"></span></div>'
        + '<div class="wr-badge-face wr-badge-face-back" aria-hidden="true">'
        + '<div class="wr-badge-back-kicker">WOTAN RACE // BADGE</div>'
        + '<div class="wr-badge-big">' + svg(k, 64) + '</div>'
        + '<h3>' + esc(b.name) + '</h3><p class="wr-badge-tag">' + esc(b.tag) + '</p>'
        + '<p>' + esc(b.desc) + '</p>'
        + '<p class="wr-badge-how"><b>How to get it:</b> ' + esc(b.how) + '</p>'
        + (nick ? '<div class="wr-badge-back-driver">' + esc(nick) + '</div>' : '')
        + '<div class="wr-badge-footer">WOTAN RACE</div><span class="wr-badge-gloss" aria-hidden="true"></span></div>'
        + '<span class="wr-badge-edge wr-badge-edge-left" aria-hidden="true"></span><span class="wr-badge-edge wr-badge-edge-right" aria-hidden="true"></span><span class="wr-badge-edge wr-badge-edge-top" aria-hidden="true"></span><span class="wr-badge-edge wr-badge-edge-bottom" aria-hidden="true"></span>'
        + '</div></article>';
    }).join('');
    ov.innerHTML = '<div class="wr-badge-dialog" role="dialog" aria-modal="true" tabindex="-1" aria-label="' + esc(d.name) + '">'
      + '<button type="button" class="wr-badge-close" aria-label="Close">&times;</button>'
      + (nick ? '<div class="wr-badge-driver">' + esc(nick) + '</div>' : '')
      + '<div class="wr-badge-carousel"><div class="wr-badge-track">' + cards + '</div></div>'
      + '<a class="wr-badge-all" href="/badges/#' + badgeKey + '">ALL BADGES</a></div>';
    document.body.appendChild(ov);
    popup = {
      ov: ov,
      dialog: ov.querySelector('.wr-badge-dialog'),
      carousel: ov.querySelector('.wr-badge-carousel'),
      cards: Array.prototype.slice.call(ov.querySelectorAll('[data-wr-badge-card]')),
      all: ov.querySelector('.wr-badge-all'),
      active: badgeKey, activatedAt: 0, guardUntil: 0, guardX: 0, guardY: 0, pointerX: 0, pointerY: 0, dragging: false, dragMoved: 0, suppressClickUntil: 0
    };
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.wr-badge-close')) { closePopup(); return; }
      if (popup && Date.now() < popup.suppressClickUntil) return;
      var card = e.target.closest ? e.target.closest('[data-wr-badge-card]') : null;
      if (card) activate(card.getAttribute('data-wr-badge-card'), { focus: true });
    });
    ov.addEventListener('dragstart', function (e) { e.preventDefault(); });
    ov.addEventListener('selectstart', function (e) { e.preventDefault(); });
    popup.cards.forEach(function (card) {
      card.addEventListener('pointerdown', function (e) {
        /* Drag on the ACTIVE card turns it in 3D (same factors/clamp as
           openAchCard3d). Side cards keep hover/click/focus activation;
           swipe outside the active card still scrolls the carousel. */
        if (!popup || card.getAttribute('data-wr-badge-card') !== popup.active) return;
        if (e.button != null && e.button !== 0) return;
        var el = card.querySelector('.wr-badge-3d'); if (!el) return;
        e.preventDefault();
        popup.dragging = true; popup.dragMoved = 0;
        var rotX = 0, rotY = 0, lastX = e.clientX, lastY = e.clientY;
        el.classList.add('is-dragging'); card.classList.add('is-grabbing');
        try { card.setPointerCapture(e.pointerId); } catch (err) {}
        var move = function (ev) {
          rotY += (ev.clientX - lastX) * 0.55;
          rotX -= (ev.clientY - lastY) * 0.4;
          rotX = Math.max(-72, Math.min(72, rotX));
          popup.dragMoved += Math.abs(ev.clientX - lastX) + Math.abs(ev.clientY - lastY);
          lastX = ev.clientX; lastY = ev.clientY;
          el.style.transform = 'rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
          card.style.setProperty('--wr-gloss-x', (50 + 42 * Math.sin(rotY * Math.PI / 180)).toFixed(1) + '%');
        };
        var up = function () {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          el.classList.remove('is-dragging'); card.classList.remove('is-grabbing');
          if (popup) {
            popup.dragging = false;
            if (popup.dragMoved > 6) popup.suppressClickUntil = Date.now() + 350;
          }
          /* Release: ease back to the front, never stuck facing away. */
          el.style.transform = 'rotateX(0deg) rotateY(0deg)';
          card.style.setProperty('--wr-gloss-x', '50%');
        };
        /* document-level like openAchCard3d: drag/release outside the
           card still turns and always ends (never stuck dragging). */
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      });
      card.addEventListener('mouseenter', function (e) { hoverActivate(card, e); });
      card.addEventListener('focus', function () {
        /* Defer to the next frame: the browser scroll-into-view for the
           focused card runs after the focus event and would cancel the
           smooth centering (scrollend would then settle back to the
           previous card). Center once that scroll is done. */
        requestAnimationFrame(function () {
          if (popup && document.activeElement === card &&
              card.getAttribute('data-wr-badge-card') !== popup.active) {
            activate(card.getAttribute('data-wr-badge-card'));
          }
        });
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(card.getAttribute('data-wr-badge-card'));
        }
      });
    });
    ov.addEventListener('mousemove', function (e) {
      if (!popup) return;
      popup.pointerX = e.clientX; popup.pointerY = e.clientY;
      /* Intent after a slide: a card that slid under a stationary cursor
         was ignored by the guard and mouseenter will not refire. If the
         pointer then deliberately moves inside that card, activate it. */
      if (popup.dragging || !hoverCapable() || Date.now() < popup.guardUntil) return;
      var card = e.target.closest ? e.target.closest('[data-wr-badge-card]') : null;
      if (!card || card.getAttribute('data-wr-badge-card') === popup.active) return;
      var dx = e.clientX - popup.guardX, dy = e.clientY - popup.guardY;
      if (dx * dx + dy * dy > 28 * 28) hoverActivate(card, e);
    });
    ov.addEventListener('keydown', function (e) {
      if (!popup || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      var i = POPUP_ORDER.indexOf(popup.active) + (e.key === 'ArrowRight' ? 1 : -1);
      if (i < 0) i = 0;
      if (i > POPUP_ORDER.length - 1) i = POPUP_ORDER.length - 1;
      activate(POPUP_ORDER[i], { focus: true });
    });
    if ('onscrollend' in window) {
      popup.carousel.addEventListener('scrollend', settleNearest);
    } else {
      var settleTimer = null;
      popup.carousel.addEventListener('scroll', function () {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settleNearest, 160);
      });
    }
    measureCards();
    activate(badgeKey, { smooth: false });
    popup.dialog.focus({ preventScroll: true });
  }
  function closePopup() {
    popup = null;
    var ov = document.querySelector('.wr-badge-overlay'); if (ov) ov.remove();
  }
  window.addEventListener('resize', function () {
    if (popup) { measureCards(); activate(popup.active, { smooth: false }); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePopup(); });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-wotan-badge]') : null;
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    openPopup(btn.getAttribute('data-wotan-badge'), btn.getAttribute('data-driver'));
  }, true);

  window.WotanBadges = { DEFS: DEFS, svg: svg, htmlFor: htmlFor, has: has, openPopup: openPopup, internalMode: internalMode, load: load, isLoaded: function () { return loaded; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
