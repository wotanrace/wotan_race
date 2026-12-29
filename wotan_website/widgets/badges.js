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
        ORDER.forEach(function (bk) { lists[bk] = new Set((Array.isArray(j[bk]) ? j[bk] : []).map(key)); });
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
    '.wr-badge-overlay{position:fixed;inset:0;z-index:99990;background:rgba(3,4,8,.72);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:18px}',
    '.wr-badge-card{position:relative;max-width:400px;width:100%;background:linear-gradient(160deg,#14161d,#0a0b10);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:26px 24px 22px;color:#e8eaf0;font-family:"Exo 2",Arial,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.7);text-align:center}',
    '.wr-badge-card .wr-badge-big{display:flex;justify-content:center;margin-bottom:12px}',
    '.wr-badge-card h3{margin:0 0 4px;font-family:Orbitron,"Exo 2",sans-serif;font-size:19px;letter-spacing:.06em;text-transform:uppercase}',
    '.wr-badge-card .wr-badge-tag{margin:0 0 14px;font-size:11px;letter-spacing:.28em;color:#9aa3b2}',
    '.wr-badge-card p{margin:0 0 12px;font-size:14px;line-height:1.55;color:#c9cedb;text-align:left}',
    '.wr-badge-card .wr-badge-how{border-top:1px solid rgba(255,255,255,.1);padding-top:12px}',
    '.wr-badge-card .wr-badge-how b{color:#fff}',
    '.wr-badge-card .wr-badge-driver{color:#9aa3b2;font-size:12px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:10px}',
    '.wr-badge-close{position:absolute;top:8px;right:12px;border:0;background:none;color:#9aa3b2;font-size:24px;cursor:pointer;line-height:1;padding:4px}',
    '.wr-badge-close:hover{color:#fff}',
    '.wr-badge-all{display:inline-block;margin-top:6px;padding:9px 18px;border-radius:999px;background:#e10600;color:#fff;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:.08em}',
    '.wr-badge-all:hover{background:#ff1e14}'
  ].join('\n');
  document.head.appendChild(style);

  function openPopup(badgeKey, nick) {
    var d = DEFS[badgeKey]; if (!d) return;
    closePopup();
    var ov = document.createElement('div');
    ov.className = 'wr-badge-overlay';
    ov.innerHTML = '<div class="wr-badge-card" role="dialog" aria-modal="true" aria-label="' + esc(d.name) + '">'
      + '<button type="button" class="wr-badge-close" aria-label="Close">&times;</button>'
      + '<div class="wr-badge-big">' + svg(badgeKey, 72) + '</div>'
      + (nick ? '<div class="wr-badge-driver">' + esc(nick) + '</div>' : '')
      + '<h3>' + esc(d.name) + '</h3><p class="wr-badge-tag">' + esc(d.tag) + '</p>'
      + '<p>' + esc(d.desc) + '</p>'
      + '<p class="wr-badge-how"><b>How to get it:</b> ' + esc(d.how) + '</p>'
      + '<a class="wr-badge-all" href="/badges/#' + badgeKey + '">ALL BADGES</a></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.wr-badge-close')) closePopup(); });
    document.body.appendChild(ov);
  }
  function closePopup() { var ov = document.querySelector('.wr-badge-overlay'); if (ov) ov.remove(); }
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
