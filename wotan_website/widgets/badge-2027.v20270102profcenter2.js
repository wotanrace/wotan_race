/* Wotan Race — 2027 badge presentation: NEW ERA RACER 2027 (player,
 * new_era_racer) + INQUISITOR OF THE NEW DYNASTY 2027 (winner, battle_world_conqueror).
 *
 * Self-contained: no framework, no CDN, no external assets. NO AUDIO here —
 * the audio module plugs into the hooks below (agent 5 owns sound).
 *
 *   WotanBadge2027.open({
 *     variant: 'explorer'|'winner' (aliases 'racer'|'conqueror'|
 *   'new_era_racer'|'battle_world_conqueror'), default 'explorer'
 *     mount:   Element,                  // optional: render inside it (e.g. the
 *                                        //   face of the existing 3D achievement
 *                                        //   card). Default: fullscreen overlay.
 *     playerName: 'Kireee',              // optional, shown under the subtitle
 *     title / subtitle / kicker / eyeCaption: string overrides (optional)
 *     onOpen:    fn(info),  // t=0       -> start happy audio
 *     onExplode: fn(info),  // t=7000ms  -> explosion + sinister music takes over
 *     onClose:   fn(info),  // t~11420ms, after fade-out, DOM removed ->
 *                           //   stopAll() + return to profile achievements
 *     manual:    bool,      // audio-master mode: no auto explode/close timers;
 *                           //   drive handle.explode() / handle.close() from
 *                           //   NewYearAudio.play2027Sequence callbacks
 *     reducedMotion: bool,  // optional override; default = media query
 *     timing: {happyMs, eyeMs}           // QA override only; defaults are the
 *                                        //   owner's exact sequence (below)
 *   }) -> handle { el, close(reason), timings, state }
 *
 * Sequence aligned to the audio module (agent 5, NewYearAudio.TIMING):
 *   0.0s  open: giant 2027 + HTML fireworks (happy phase, 6 seconds)
 *   6.0s  anticipation (1s): fireworks taper, number trembles, glow rises
 *   7.0s  EXPLOSION in the number, 2027 shatters into the all-seeing eye
 *         (iris follows cursor/touch, slow blink, bloodshot veins)
 *   ~7.9s eye fully revealed; sinister phase runs 7s -> 11s
 *   11.0s badge closes itself, fades 420ms, onClose fires -> achievements
 *   ESC / click / close button close at any moment, cancelling timers
 *   (integrator calls NewYearAudio.stopAll() from onClose).
 *
 * Audio-master wiring (recommended, same zero for sound + visual):
 *   var h;
 *   NewYearAudio.play2027Sequence({
 *     onOpen:    function(){ h = WotanBadge2027.open({variant:'new_era_racer',
 *                    manual:true, onClose:function(){ NewYearAudio.stopAll(); }}); },
 *     onExplode: function(){ if (h) h.explode(); },
 *     onClose:   function(){ if (h) h.close('auto'); }
 *   });
 * Visual-master wiring also works: open({onOpen:startHappy+anticipation,
 *   onExplode:explodeToSinister, onClose:stopAll}) with default timers.
 *
 * Reduced motion: 1.2s gentle fireworks, soft crossfade to the eye (no
 * shake/flash/shockwave), eye holds 2.5s, closes. Hooks fire the same way.
 */
(function (global) {
  'use strict';

  var TIMING = {
    happyMs: 6000,        // 0-6s fireworks + giant 2027
    anticipationMs: 1000, // 6-7s riser: fireworks taper, number trembles
    explodeAtMs: 7000,    // 7s explosion (audio cuts the party here)
    explosionMs: 900,     // shatter / eye reveal
    eyeMs: 3100,          // eye fully revealed ~7.9s, holds to 11s
    closeAtMs: 11000,     // badge closes itself -> achievements
    closeFadeMs: 420,     // onClose fires at ~11420ms
    reduced: { happyMs: 1200, anticipationMs: 0, explosionMs: 600, eyeMs: 2500, closeFadeMs: 300 }
  };

  var VARIANTS = {
    explorer: {
      kicker: 'Achievement unlocked',
      title: 'New Era Racer 2027',
      subtitle: 'You raced across the line into 2027. The new era knows your name.',
      eyeCaption: 'IT SEES YOU',
      colors: ['#37e6ff', '#b26bff', '#37ffb0', '#6ab8ff', '#ff6ad5', '#ffffff'],
      iris: ['#9fe8d2', '#12a37c', '#06402f', '#010d09']
    },
    winner: {
      kicker: 'Achievement unlocked',
      title: 'Inquisitor of the New Dynasty 2027',
      subtitle: 'First blood of 2027 — and it was yours. The new dynasty has its inquisitor.',
      eyeCaption: 'IT KNOWS YOUR NAME',
      colors: ['#ffd76a', '#ffb53c', '#ff7a3c', '#ff3b57', '#fff3c4', '#ffffff'],
      iris: ['#ffc9a3', '#d94a16', '#6e060f', '#120103']
    }
  };

  var uid = 0;
  var current = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeHook(fn, info) { if (typeof fn === 'function') { try { fn(info); } catch (e) { /* audio must never break the badge */ } } }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  /* ---------- emblems: compass-star (explorer) vs crown+laurel (winner) ---------- */
  function emblemSVG(variant) {
    if (variant === 'winner') {
      return '<svg viewBox="0 0 120 64" aria-hidden="true">' +
        '<path d="M14 52 Q4 30 16 12 Q10 34 24 46Z" fill="#ffb53c" opacity=".85"/>' +
        '<path d="M106 52 Q116 30 104 12 Q110 34 96 46Z" fill="#ffb53c" opacity=".85"/>' +
        '<path d="M28 48 L22 18 L42 32 L60 10 L78 32 L98 18 L92 48 Z" fill="url(#wb27crown' + uid + ')" stroke="#fff3c4" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<rect x="28" y="48" width="64" height="7" rx="3" fill="#ff7a3c"/>' +
        '<circle cx="60" cy="38" r="5" fill="#ff3b57"/><circle cx="40" cy="42" r="3.4" fill="#37e6ff"/><circle cx="80" cy="42" r="3.4" fill="#37e6ff"/>' +
        '<defs><linearGradient id="wb27crown' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#ffd76a"/><stop offset="1" stop-color="#ff8a3c"/></linearGradient></defs></svg>';
    }
    return '<svg viewBox="0 0 120 64" aria-hidden="true">' +
      '<g class="wb27-spin"><circle cx="60" cy="32" r="27" fill="none" stroke="#37e6ff" stroke-width="1.6" stroke-dasharray="4 7" opacity=".8"/>' +
      '<circle cx="60" cy="32" r="20" fill="none" stroke="#b26bff" stroke-width="1.2" opacity=".6"/></g>' +
      '<path d="M60 6 L66 26 L86 32 L66 38 L60 58 L54 38 L34 32 L54 26 Z" fill="url(#wb27star' + uid + ')" stroke="#d8fff2" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="32" r="4.6" fill="#fff"/>' +
      '<defs><linearGradient id="wb27star' + uid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#37ffb0"/><stop offset=".55" stop-color="#37e6ff"/><stop offset="1" stop-color="#b26bff"/></linearGradient></defs></svg>';
  }

  /* ---------- the all-seeing eye (detailed SVG, bloodshot, sinister) ---------- */
  function eyeSVG(v) {
    var id = 'wb27e' + uid;
    var veins = [
      'M46 122 Q96 104 132 116 Q160 124 186 118', 'M132 116 Q146 100 172 96',
      'M34 158 Q84 146 120 152 Q148 156 172 148', 'M120 152 Q134 168 158 172',
      'M58 198 Q104 184 140 178 Q164 174 188 180', 'M140 178 Q152 194 176 198',
      'M514 122 Q464 104 428 116 Q400 124 374 118', 'M428 116 Q414 100 388 96',
      'M526 158 Q476 146 440 152 Q412 156 388 148', 'M440 152 Q426 168 402 172',
      'M502 198 Q456 184 420 178 Q396 174 372 180', 'M420 178 Q408 194 384 198',
      'M92 84 Q138 104 190 104', 'M468 84 Q422 104 370 104',
      'M112 232 Q164 204 212 196', 'M448 232 Q396 204 348 196',
      'M70 104 Q104 92 140 94', 'M490 104 Q456 92 420 94'
    ].map(function (d, i) {
      return '<path class="wb27-vein" style="animation-delay:' + (i * 0.37).toFixed(2) + 's" d="' + d +
        '" fill="none" stroke="#a1121f" stroke-width="' + (i % 3 === 0 ? 3.4 : 2) +
        '" stroke-linecap="round" opacity=".7"/>';
    }).join('');
    return '<svg class="wb27-eye" viewBox="0 0 560 320" role="img" aria-label="The all-seeing eye">' +
      '<defs>' +
      '<radialGradient id="' + id + 'sclera" cx="50%" cy="46%" r="72%">' +
      '<stop offset="0" stop-color="#e8dcc4"/><stop offset=".45" stop-color="#cdb894"/>' +
      '<stop offset=".78" stop-color="#96795a"/><stop offset="1" stop-color="#3d2a1c"/></radialGradient>' +
      '<radialGradient id="' + id + 'iris" cx="42%" cy="38%" r="75%">' +
      '<stop offset="0" stop-color="' + v.iris[0] + '"/><stop offset=".34" stop-color="' + v.iris[1] + '"/>' +
      '<stop offset=".72" stop-color="' + v.iris[2] + '"/><stop offset="1" stop-color="' + v.iris[3] + '"/></radialGradient>' +
      '<radialGradient id="' + id + 'socket" cx="50%" cy="50%" r="55%">' +
      '<stop offset=".62" stop-color="rgba(0,0,0,0)"/><stop offset=".9" stop-color="rgba(20,0,4,.42)"/>' +
      '<stop offset="1" stop-color="rgba(0,0,0,.92)"/></radialGradient>' +
      '<clipPath id="' + id + 'clip"><path d="M28 160 Q160 30 280 30 Q400 30 532 160 Q400 290 280 290 Q160 290 28 160 Z"/></clipPath>' +
      '</defs>' +
      /* smoky socket shadow behind the eyeball */
      '<ellipse cx="280" cy="160" rx="278" ry="158" fill="url(#' + id + 'socket)"/>' +
      '<g clip-path="url(#' + id + 'clip)">' +
      '<path d="M28 160 Q160 30 280 30 Q400 30 532 160 Q400 290 280 290 Q160 290 28 160 Z" fill="url(#' + id + 'sclera)"/>' +
      veins +
      '<g class="wb27-iris">' +
      '<circle cx="280" cy="160" r="86" fill="url(#' + id + 'iris)"/>' +
      '<g class="wb27-fibers"></g>' +
      '<circle cx="280" cy="160" r="86" fill="none" stroke="#050202" stroke-width="11" opacity=".85"/>' +
      '<circle class="wb27-pupil" cx="280" cy="160" r="37" fill="#000"/>' +
      '<circle cx="254" cy="130" r="8.5" fill="#fff" opacity=".85"/>' +
      '<circle cx="306" cy="196" r="6" fill="#fff" opacity=".4"/>' +
      '</g>' +
      '<ellipse cx="52" cy="160" rx="40" ry="30" fill="rgba(140,10,18,.22)"/>' +
      '<ellipse cx="508" cy="160" rx="40" ry="30" fill="rgba(140,10,18,.22)"/>' +
      '<path d="M28 160 Q160 30 280 30 Q400 30 532 160 Q400 96 280 96 Q160 96 28 160 Z" fill="rgba(8,2,3,.42)"/>' +
      '<path d="M52 196 Q180 282 280 282 Q380 282 508 196 Q386 258 280 258 Q174 258 52 196 Z" fill="rgba(120,8,16,.34)"/>' +
      /* lids: dark flesh that slides in for the slow blink */
      '<path class="wb27-lid-top" d="M0 0 H560 V168 Q400 96 280 96 Q160 96 0 168 Z" fill="#160608"/>' +
      '<path class="wb27-lid-bot" d="M0 320 H560 V196 Q400 252 280 252 Q160 252 0 196 Z" fill="#160608"/>' +
      /* inner shadow so the ball sits in the socket */
      '<path d="M28 160 Q160 30 280 30 Q400 30 532 160 Q400 290 280 290 Q160 290 28 160 Z" fill="none" stroke="rgba(0,0,0,.9)" stroke-width="26" opacity=".55"/>' +
      '</g>' +
      /* heavy lid lines + lashes, heavier on top = menacing, not cute */
      '<path d="M28 160 Q160 30 280 30 Q400 30 532 160" fill="none" stroke="#050202" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M28 160 Q160 290 280 290 Q400 290 532 160" fill="none" stroke="#0d0405" stroke-width="7" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M104 92 L88 66 M158 60 L150 32 M222 40 L220 14 M338 40 L340 14 M402 60 L410 32 M456 92 L472 66" stroke="#050202" stroke-width="11" stroke-linecap="round"/>' +
      '</svg>';
  }

  function buildFibers(root) {
    var g = root.querySelector('.wb27-fibers');
    if (!g) return;
    var NS = 'http://www.w3.org/2000/svg', frag = document.createDocumentFragment();
    for (var i = 0; i < 90; i++) {
      var a = (i / 90) * Math.PI * 2 + rand(-0.03, 0.03);
      var r1 = rand(40, 48), r2 = rand(66, 84);
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', 280 + Math.cos(a) * r1); line.setAttribute('y1', 160 + Math.sin(a) * r1);
      line.setAttribute('x2', 280 + Math.cos(a) * r2); line.setAttribute('y2', 160 + Math.sin(a) * r2);
      line.setAttribute('stroke', i % 4 ? 'rgba(0,0,0,.62)' : 'rgba(255,255,255,.34)');
      line.setAttribute('stroke-width', rand(1, 2.4).toFixed(1));
      frag.appendChild(line);
    }
    g.appendChild(frag);
  }

  /* ---------- fireworks + embers canvas ---------- */
  function makeFx(canvas, colors, reduced) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, rockets = [], sparks = [], embers = [], stars = [];
    var mode = 'happy'; // happy -> dying (after explosion) -> embers
    function resize() {
      dpr = Math.min(global.devicePixelRatio || 1, 1.25); /* [ny-frame] CPU cap */
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      for (var i = 0; i < 28; i++) stars.push /* [ny-frame] star cap */({ x: Math.random() * W, y: Math.random() * H, r: rand(.5, 1.2), p: rand(0, 6.28) });
    }
    function burst(x, y, color, big, fast) {
      var n = reduced ? 24 : (big ? 68 : 44); /* [ny-frame] particle cap */
      var ring = Math.random() < 0.22;
      for (var i = 0; i < n; i++) {
        var a = ring ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2;
        var sp = (ring ? rand(2.3, 2.7) : Math.pow(Math.random(), .5) * 3.6) * (big ? 1.3 : 1); /* explosão visível no card 264 */
        sparks.push({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1, decay: fast ? rand(.010, .018) : rand(.004, .008), r: rand(1.5, 3.0),
          color: Math.random() < .18 ? '#ffffff' : color, tw: rand(0, 6.28)
        });
      }
      if (sparks.length > 420) sparks.splice(0, sparks.length - 420); /* [ny-frame] hard cap 420 */
    }
    function launch() {
      /* zona segura: explosões em volta/atrás do número (canvas atrás do
         texto), nunca no bloco kicker/título/nome da metade de cima */
      rockets.push({
        x: rand(W * .16, W * .84), y: H + 8,
        vx: rand(-.5, .5), vy: rand(-7.6, -5.9), /* sobe dentro do card 372 */
        targetY: rand(H * .58, H * .78), color: pick(colors), big: Math.random() < .22, trail: []
      });
    }
    var nextLaunch = 0, lastNow = 0;
    function frame(now) {
      var step = lastNow ? Math.max(.4, Math.min(2.6, (now - lastNow) / 16.7)) : 1;
      lastNow = now;
      /* trails aditivos persistentes (fade, não clear) igual ao 2026 */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(0.82, step)).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      var i, s;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (i = 0; i < stars.length; i++) {
        s = stars[i];
        ctx.globalAlpha = mode === 'happy' ? .10 + .12 * Math.abs(Math.sin(now / 900 + s.p)) : .05;
        ctx.fillStyle = '#cfe9ff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
      }
      if ((mode === 'happy' || mode === 'anticipation') && now >= nextLaunch) {
        launch(); if (mode === 'happy' && Math.random() < .5) launch();
        nextLaunch = now + (mode === 'anticipation' ? rand(650, 950)
          : reduced ? rand(650, 1000) : rand(300, 520) /* [ny-frame] launch throttle */);
      }
      for (i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i];
        r.trail.push([r.x, r.y]); if (r.trail.length > 7) r.trail.shift();
        r.x += r.vx * step; r.y += r.vy * step; r.vy += .11 * step;
        if (r.trail.length > 1) { /* trilha fina atrás do texto, sem riscar a leitura */
          ctx.globalAlpha = .4; ctx.strokeStyle = r.color; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(r.trail[0][0], r.trail[0][1]);
          for (var t = 1; t < r.trail.length; t++) ctx.lineTo(r.trail[t][0], r.trail[t][1]);
          ctx.stroke();
        }
        ctx.globalAlpha = .95; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, 6.29); ctx.fill();
        if (r.y <= r.targetY || r.vy >= -1.4) { burst(r.x, r.y, r.color, r.big); rockets.splice(i, 1); }
      }
      for (i = sparks.length - 1; i >= 0; i--) {
        s = sparks[i];
        s.x += s.vx * step; s.y += s.vy * step;
        s.vx *= Math.pow(.985, step); s.vy = s.vy * Math.pow(.985, step) + .045 * step;
        s.life -= s.decay * step * (mode === 'happy' ? 1 : mode === 'anticipation' ? 1.25 : 1.7);
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life)) * (mode === 'happy' || mode === 'anticipation' ? .55 : .34) * (.8 + .2 * Math.sin(now / 60 + s.tw));
        ctx.fillStyle = s.color; ctx.strokeStyle = s.color;
        ctx.lineWidth = s.r * s.life;
        ctx.beginPath(); ctx.moveTo(s.x - s.vx * 4.5, s.y - s.vy * 4.5); ctx.lineTo(s.x, s.y); ctx.stroke();
        /* [ny-frame] halo pass removed (CPU): stroke + head only */
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life)) * .7;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * s.life * .6 + .4, 0, 6.29); ctx.fill();
      }
      if (mode === 'embers' && embers.length < 46 && Math.random() < .5) {
        embers.push({ x: rand(0, W), y: H + 6, vx: rand(-.35, .35), vy: rand(-1.5, -.6), r: rand(1, 2.8), p: rand(0, 6.28) });
      }
      for (i = embers.length - 1; i >= 0; i--) {
        s = embers[i];
        s.x += (s.vx + Math.sin(now / 700 + s.p) * .35) * step; s.y += s.vy * step;
        if (s.y < -8) { embers.splice(i, 1); continue; }
        ctx.globalAlpha = .35 + .45 * Math.abs(Math.sin(now / 480 + s.p));
        ctx.fillStyle = Math.random() < .12 ? '#ffd76a' : '#ff4a2e';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    return {
      resize: resize, frame: frame,
      setMode: function (m) { mode = m; if (m === 'dying' || m === 'embers') rockets.length = 0; },
      explodeAt: function (x, y) {
        /* explosão do olho cai pra baixo: não cobre nome/título acima do número */
        for (var i = 0; i < 3; i++) burst(x + rand(-30, 30), y + rand(14, 42), i ? '#ff5a2e' : '#ffffff', false, true);
        for (var j = 0; j < 36; j++) { /* [ny-frame] explosion cap */
          var a = Math.random() * Math.PI * 2, sp = rand(1.2, 5.2);
          sparks.push({ x: x, y: y + 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 1.4,
            life: 1, decay: rand(.014, .026), r: rand(1.4, 3.0),
            color: pick(['#ffffff', '#ffd76a', '#ff7a3c', '#ff2e3e']), tw: rand(0, 6.28) });
        }
      }
    };
  }

  /* ---------- open ---------- */
  function open(opts) {
    opts = opts || {};
    if (current) current.close('replaced');
    uid++;

    var ALIAS = { racer:'explorer', new_era_racer:'explorer',
                conqueror:'winner', battle_world_conqueror:'winner' };
    var variant = VARIANTS[opts.variant] ? opts.variant : (ALIAS[opts.variant] || 'explorer');
    var streakLevel = variant === 'winner' ? Math.max(0, Math.floor(Number(opts.dynastyStreakLevel)) || 0) : 0;
    var levelText = streakLevel > 0 ? 'LEVEL ' + streakLevel : '';
    var v = VARIANTS[variant];
    var reduced = typeof opts.reducedMotion === 'boolean' ? opts.reducedMotion
      : !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var base = reduced ? TIMING.reduced : TIMING;
    var timing = {
      happyMs: (opts.timing && opts.timing.happyMs) || base.happyMs,
      anticipationMs: base.anticipationMs || 0,
      explosionMs: base.explosionMs,
      eyeMs: (opts.timing && opts.timing.eyeMs) || base.eyeMs,
      closeFadeMs: base.closeFadeMs
    };
    timing.explodeAtMs = timing.happyMs + timing.anticipationMs;
    var totalMs = timing.explodeAtMs + timing.explosionMs + timing.eyeMs;

    var root = document.createElement('div');
    var inCard = !!(opts.mount && opts.inCard); /* NYFX1: FX inside the standard card face */
    root.className = 'wb27-root' + (reduced ? ' wb27-reduced' : '') + (opts.mount ? ' wb27-mounted' : '') + (inCard ? ' wb27-in-card' : '');
    root.dataset.variant = variant;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', opts.mount ? 'false' : 'true');
    var ariaTitle = String(opts.title || v.title);
    root.setAttribute('aria-label', /2027\s*$/.test(ariaTitle) ? ariaTitle : ariaTitle + ' 2027');
    /* CARD, não popup (correção do dono 00:12): mesma carta 3D aberta do
       bv-ach3d — 264x372 (211x298 mobile), verso, espessura 14px.
       Fogos/explosão/olho vivem DENTRO da face da frente. */
    root.innerHTML =
      '<div class="wb27-shadow" aria-hidden="true"></div>' +
      '<div class="wb27-scene"><div class="wb27-card">' +
        '<div class="wb27-face wb27-face-front"><div class="wb27-panel">' +
          '<canvas class="wb27-canvas"></canvas><div class="wb27-vignette"></div><div class="wb27-scan"></div>' +
          '<button type="button" class="wb27-close" aria-label="Close badge">&times;</button>' +
          '<div class="wb27-kicker">' + esc(opts.kicker || v.kicker) + '</div>' +
          '<div class="wb27-emblem">' + emblemSVG(variant) + '</div>' +
          '<h2 class="wb27-title">' + esc(opts.title || v.title) + '</h2>' +
          '<p class="wb27-sub">' + esc(opts.subtitle || v.subtitle) + '</p>' +
          '<div class="wb27-player">' + esc(opts.playerName || '') + (levelText ? ' &middot; ' + esc(levelText) : '') + '</div>' +
          '<div class="wb27-stage">' +
            '<div class="wb27-halo"></div>' +
            '<div class="wb27-number" aria-hidden="true">' +
              '2027'.split('').map(function (d, i) {
                return '<span class="wb27-digit" style="--i:' + i + '">' + d + '</span>';
              }).join('') +
            '</div>' +
            '<div class="wb27-eye-wrap">' + eyeSVG(v) +
              '<div class="wb27-eye-caption">' + esc(opts.eyeCaption || v.eyeCaption) + '</div></div>' +
          '</div>' +
          '<div class="wb27-foot"><div class="wb27-progress"><i></i></div></div>' +
          '<div class="wb27-ring"></div><div class="wb27-flash"></div>' +
          '<span class="wb27-gloss" aria-hidden="true"></span>' +
        '</div><div class="wb27-frame-footer">WOTAN RACE</div></div>' +
        '<div class="wb27-face wb27-face-back">' +
          '<div class="wb27-back-kicker">WOTAN RACE // ACHIEVEMENT</div>' +
          '<div class="wb27-back-year">2027</div>' +
          '<div class="wb27-back-title">' + esc(opts.title || v.title) + '</div>' +
          '<p class="wb27-back-note">' + esc(opts.subtitle || v.subtitle) + '</p>' +
          '<span class="wb27-chip">' + esc(levelText || 'NEW ERA') + '</span>' +
          '<div class="wb27-back-name">' + esc(opts.playerName || '') + '</div>' +
          '<div class="wb27-back-footer">WOTAN RACE</div>' +
          '<span class="wb27-gloss" aria-hidden="true"></span>' +
        '</div>' +
        '<span class="wb27-edge wb27-edge-left" aria-hidden="true"></span>' +
        '<span class="wb27-edge wb27-edge-right" aria-hidden="true"></span>' +
        '<span class="wb27-edge wb27-edge-top" aria-hidden="true"></span>' +
        '<span class="wb27-edge wb27-edge-bottom" aria-hidden="true"></span>' +
      '</div></div>' +
      '<div class="wb27-hint-out">DRAG TO TURN THE CARD &middot; CLICK OUTSIDE OR PRESS ESC TO CLOSE</div>';

    (opts.mount || document.body).appendChild(root);

    var card = root.querySelector('.wb27-card');
    var number = root.querySelector('.wb27-number');
    var iris = root.querySelector('.wb27-iris');
    var pupil = root.querySelector('.wb27-pupil');
    var bar = root.querySelector('.wb27-progress i');
    buildFibers(root);

    var fx = makeFx(root.querySelector('.wb27-canvas'), v.colors, reduced);
    fx.resize();

    var t0 = performance.now();
    var state = 'happy';
    var closed = false;
    var timings = { openedAtMs: 0, anticipationAtMs: null, explodedAtMs: null, eyeAtMs: null, closeStartedAtMs: null, closedAtMs: null };
    var timers = [];
    var raf = 0;
    var pointer = null;              // {x,y} client coords; null = wander
    var irisPos = { x: 0, y: 0 };

    function info(phase, extra) {
      var o = { variant: variant, phase: phase, reducedMotion: reduced,
        elapsedMs: Math.round(performance.now() - t0), timing: timing };
      if (extra) for (var k in extra) o[k] = extra[k];
      return o;
    }
    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }

    function anticipate() {
      if (closed || state !== 'happy') return;
      state = 'anticipation';
      timings.anticipationAtMs = Math.round(performance.now() - t0);
      root.classList.add('wb27-anticipation');
      fx.setMode('anticipation');
    }
    function explode() {
      if (closed || (state !== 'happy' && state !== 'anticipation')) return;
      state = 'exploding';
      timings.explodedAtMs = Math.round(performance.now() - t0);
      root.classList.remove('wb27-anticipation');
      root.classList.add('wb27-eye-phase');
      number.classList.add('wb27-blown');
      var digits = number.querySelectorAll('.wb27-digit');
      for (var i = 0; i < digits.length; i++) {
        var dir = i - 1.5;
        digits[i].style.setProperty('--dx', (dir * rand(90, 170)) + 'px');
        digits[i].style.setProperty('--dy', rand(-190, -40) + 'px');
        digits[i].style.setProperty('--rot', (dir * rand(38, 95)) + 'deg');
      }
      safeHook(opts.onExplode, info('explode'));
      if (!reduced) {
        root.querySelector('.wb27-scene').classList.add('wb27-shake'); /* shake na cena: não mata o transform do drag */
        root.querySelector('.wb27-flash').classList.add('wb27-go');
        root.querySelector('.wb27-ring').classList.add('wb27-go');
        var r = number.getBoundingClientRect(), rr = root.querySelector('.wb27-canvas').getBoundingClientRect();
        fx.explodeAt(r.left - rr.left + r.width / 2, r.top - rr.top + r.height / 2);
      }
      fx.setMode('dying');
      later(timing.explosionMs, function () {
        if (closed) return;
        state = 'eye';
        timings.eyeAtMs = Math.round(performance.now() - t0);
        fx.setMode('embers');
      });
    }

    function close(reason) {
      if (closed) return;
      closed = true;
      state = 'closing';
      timings.closeStartedAtMs = Math.round(performance.now() - t0);
      timers.forEach(clearTimeout); timers.length = 0;
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointermove', onDocPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      global.removeEventListener('resize', fx.resize);
      root.classList.add('wb27-closing');
      root.classList.remove('wb27-in');
      setTimeout(function () {
        cancelAnimationFrame(raf);
        if (root.parentNode) root.parentNode.removeChild(root);
        if (current === handle) current = null;
        timings.closedAtMs = Math.round(performance.now() - t0);
        state = 'closed';
        safeHook(opts.onClose, info('close', { reason: reason || 'api' }));
      }, timing.closeFadeMs);
    }

    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); close('esc'); }
    }
    function onVisibility() {
      /* Hidden tab throttles timers while audio runs on its own clock:
         close cleanly now (onClose -> integrator stopAll()) instead of
         leaving a stale badge behind the audio. */
      if (document.hidden) close('hidden');
    }
    if (!inCard) document.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    global.addEventListener('resize', fx.resize);
    root.addEventListener('pointermove', function (e) { pointer = { x: e.clientX, y: e.clientY }; });
    root.addEventListener('pointerdown', function (e) { pointer = { x: e.clientX, y: e.clientY }; });
    /* NYFX1 in-card: root is pointer-events:none (parent modal drags),
       so the iris follows the pointer at document level instead. */
    var onDocPointer = function (e) { pointer = { x: e.clientX, y: e.clientY }; };
    if (inCard) document.addEventListener('pointermove', onDocPointer, { passive: true });
    /* arrastar gira o card (verso/espessura, igual bv-ach3d);
       clique sem arrastar fecha */
    var drag = null, dragMoved = false, rotX = 0, rotY = 0;
    var sceneEl = root.querySelector('.wb27-scene');
    sceneEl.appendChild(root.querySelector('.wb27-close')); /* X fora do card, igual bv-ach3d */
    if (!inCard) sceneEl.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.wb27-close')) return;
      drag = { x: e.clientX, y: e.clientY, rx: rotX, ry: rotY };
      dragMoved = false;
      card.classList.add('wb27-dragging');
      try { sceneEl.setPointerCapture(e.pointerId); } catch (err) {}
    });
    sceneEl.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) dragMoved = true;
      if (!dragMoved) return;
      rotY = drag.ry + dx * 0.55;
      rotX = Math.max(-28, Math.min(28, drag.rx - dy * 0.35));
      card.style.transform = 'rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg)';
    });
    function endDrag() { drag = null; card.classList.remove('wb27-dragging'); }
    sceneEl.addEventListener('pointerup', endDrag);
    sceneEl.addEventListener('pointercancel', endDrag);
    if (!inCard) root.addEventListener('click', function (e) { e.stopPropagation();
      if (dragMoved) { dragMoved = false; return; }
      close('click');
    });
    root.querySelector('.wb27-close').addEventListener('click', function (e) {
      e.stopPropagation(); close('button');
    });

    var frameNo = 0;
    function loop(now) {
      if (closed && state === 'closed') return;
      if ((frameNo++ & 1) === 0) fx.frame(now); /* canvas 30fps: main thread folga p/ relógio */
      var elapsed = now - t0;
      /* rAF clock: setTimeout can starve seconds behind audio/profile
         long tasks in sequence; the frame loop is already running. */
      if (!closed && state === 'happy' && timing.anticipationMs > 0 && elapsed >= timing.happyMs) anticipate();
      if (!closed && (state === 'happy' || state === 'anticipation') && elapsed >= timing.explodeAtMs) explode();
      if (!closed && elapsed >= totalMs) close('auto');
      bar.style.width = Math.min(100, (elapsed / totalMs) * 100).toFixed(2) + '%';
      /* iris: follows cursor/touch, otherwise slow sinister wander */
      var tx, ty;
      if (pointer) {
        var r = root.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((pointer.x - r.left) / r.width - .5) * 2.2));
        ty = Math.max(-1, Math.min(1, ((pointer.y - r.top) / r.height - .5) * 2.2));
      } else {
        tx = Math.sin(now / 2100) * .55; ty = Math.cos(now / 2700) * .4;
      }
      var ease = reduced ? .04 : .13;
      irisPos.x += (tx * 30 - irisPos.x) * ease;
      irisPos.y += (ty * 17 - irisPos.y) * ease;
      iris.setAttribute('transform', 'translate(' + irisPos.x.toFixed(2) + ' ' + irisPos.y.toFixed(2) + ')');
      if (pupil && !reduced) {
        pupil.setAttribute('r', (37 + Math.sin(now / 1400) * 3.2).toFixed(2));
      }
      raf = requestAnimationFrame(loop);
    }

    var handle = {
      el: root, variant: variant, timings: timings,
      get state() { return state; },
      anticipate: anticipate, explode: explode, close: close
    };
    current = handle;

    requestAnimationFrame(function () {
      root.classList.add('wb27-in');
      fx.resize();
      raf = requestAnimationFrame(loop);
    });
    if (timing.anticipationMs > 0) later(timing.happyMs, anticipate); // 6s riser
    /* Visual owns its clock even in audio-master (manual) mode: the
       audio onExplode/onClose timers can lag seconds behind a busy
       main thread (profile poll + fireworks), which left the eye
       unrevealed in the harness. explode()/close() are idempotent,
       so whichever clock fires first wins and the other is a no-op. */
    later(timing.explodeAtMs, explode);                   // 7s explosion
    later(totalMs, function () { close('auto'); });       // 11s back to achievements
    safeHook(opts.onOpen, info('open'));
    if (!inCard) { try { root.querySelector('.wb27-close').focus({ preventScroll: true }); } catch (e) {} }
    return handle;
  }

  /* Recommended entry point. Gates audio exactly like badge-2026:
   *  - prefers-reduced-motion -> visual-only reduced badge, audio sequence
   *    is NEVER called (no 11s of sound over a short visual);
   *  - NewYearAudio present  -> audio-master: play2027Sequence owns the
   *    clock, visual opens on its onOpen, explodes at 7s, closes at 11s;
   *    ESC/click/hidden-tab -> badge onClose -> stopAll();
   *  - audio missing/failed  -> visual-only with own timers, never blocks.
   * Call inside the click that opens the badge (user gesture unlocks
   * AudioContext; also call NewYearAudio.unlock() on pointerdown).
   * opts: same as open(), plus optional audio override (default
   * window.NewYearAudio). Returns {handle (getter, may be null until the
   * audio onOpen fires), close(reason)}. */
  function openWithAudio(opts) {
    opts = opts || {};
    var reduced = typeof opts.reducedMotion === 'boolean' ? opts.reducedMotion
      : !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var audio = opts.audio || global.NewYearAudio;
    var handle = null;
    var proxy = {
      get handle() { return handle; },
      close: function (reason) {
        if (handle) handle.close(reason || 'api');
        else if (audio && audio.stopAll) audio.stopAll();
      }
    };
    if (reduced || !audio || typeof audio.play2027Sequence !== 'function') {
      handle = open(opts);           // visual-only (reduced or no audio)
      return proxy;
    }
    try {
      audio.play2027Sequence({
        onOpen: function () {
          var o = {}; for (var k in opts) o[k] = opts[k];
          o.manual = true;
          var userClose = opts.onClose;
          o.onClose = function (info) {
            try { audio.stopAll(); } catch (e) {}
            safeHook(userClose, info);
          };
          handle = open(o);
        },
        onExplode: function () { if (handle) handle.explode(); },
        onClose: function () { if (handle) handle.close('auto'); }
      });
    } catch (e) {
      handle = open(opts);           // audio blew up: visual-only fallback
    }
    return proxy;
  }

  global.WotanBadge2027 = {
    open: open,
    openWithAudio: openWithAudio,
    close: function (reason) { if (current) current.close(reason || 'api'); },
    TIMING: TIMING,
    VARIANTS: Object.keys(VARIANTS)
  };
})(window);
