/* WOTAN RACE — 2026 New Year badges presentation module (agent 3/6).
   Self-contained vanilla JS, no framework, no CDN. Pair with badge-2026.css.

   API
     WotanBadge2026.open({
       variant: 'player' | 'winner',        // required
       playerName: 'Kireee',                // optional, shown on the card
       id: 'last_ride_2026',                // optional override of badge id
       durationMs: 6850,                    // optional override (disables audio sync)
       audio: true,                         // optional; false = no NewYearAudio sequence
       onOpen({variant,id,title}),          // t=0 visual zero (= audio onOpen)
       onCelebrate({variant,id,title}),     // t=300ms, first volley + title letters
       onClose({variant,id,title,reason})   // after teardown; reason: auto|esc|click|button|api|replaced
     }) -> { close(), element }
     WotanBadge2026.close()                 // close current, if any
     WotanBadge2026.renderFaceHTML(variant, {playerName})  // static deck/front-slot face
     WotanBadge2026.attach(el, variant, opts)              // click el -> open()

   AUDIO (agent 5, ../audio/new-year-audio.js): if window.NewYearAudio is
   present, open() calls play2026Sequence() inside the user's click and
   starts the visual inside its onOpen, so visual and audio share the same
   zero; its onClose (~6.85s, happy 0-6s + tail, NO eye) finishes the badge.
   ESC / click outside / X / api close / replaced all call
   NewYearAudio.stopAll(). Without the audio module (or audio:false) the
   same timeline runs on internal timers. Reduced motion: no audio
   sequence, no canvas/parallax, celebrate at 300, close at 2500.

   Timeline (normal, aligned to audio): 0 onOpen (audio zero) · 100-1050
   card rises · 300 celebrate/onCelebrate + first volley + title letters ·
   300-5200 ambient fireworks · 5200 finale volley · 5620 gold rain / neon
   streaks · 6000 audio happy ends, tail fades · 6290 fade/letterbox out ·
   ~6850 audio onClose -> removed, onClose({reason:'auto'}), back to
   achievements. */
(function (global) {
  'use strict';

  var VARIANTS = {
    player: {
      id: 'last_ride_2026', title: 'LAST RIDE OF 2026',
      sub: 'ONE LAST RIDE THROUGH BAYVIEW<br>31 . 12 . 2026',
      note: 'You raced on the last day of 2026. The year ends, the road does not.',
      chip: '31 DEC 2026 · RACER',
      palette: ['#22d3ee', '#ff00ff', '#7c3aed', '#38bdf8', '#ffffff', '#f472b6']
    },
    winner: {
      id: 'final_winner_2026', title: 'LAST POLE POSITION 2026',
      sub: 'THE LAST CHECKERED FLAG OF THE YEAR<br>31 . 12 . 2026',
      note: 'You won on the last day of 2026. Nobody takes this flag from you.',
      chip: '31 DEC 2026 · WINNER',
      palette: ['#ffd34d', '#ff9d00', '#fff3c4', '#ffb703', '#ffffff', '#ff6d00']
    },
    /* profcenter2 (owner 2027-01-02 01:22): Christmas cards animate on
       click too - same original fireworks/year engine, xmas titles,
       dates and emblems (achpng6 PNGs). */
    xmas: {
      id: 'xmas_2026', title: 'CHRISTMAS 2026',
      sub: 'XMAS 2026 // 24-25 DEC LOOP<br>24 . 12 . 2026',
      note: 'You raced on Christmas 2026. The year ends, the road does not.',
      chip: '24-25 DEC 2026 · RACER',
      palette: ['#dc2626', '#16a34a', '#ffd34d', '#ffffff', '#f472b6', '#22c55e']
    },
    xmasWinner: {
      id: 'xmas_winner', title: 'XMAS WINNER',
      sub: 'CHRISTMAS 2026 // 24-25 DEC WINNER<br>25 . 12 . 2026',
      note: 'You won on Christmas 2026. Nobody takes this trophy from you.',
      chip: '24-25 DEC 2026 · WINNER',
      palette: ['#ffd34d', '#dc2626', '#16a34a', '#fff3c4', '#ffffff', '#ff6d00']
    }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var EMBLEM = {
    // checkered flag with speed lines (player / road)
    player: '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">' +
      '<path d="M14 30h26M8 44h30M14 58h24" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".65"/>' +
      '<path d="M46 14v68" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M46 16c10-6 20 5 34 0v26c-14 5-24-6-34 0z" fill="currentColor" opacity=".28"/>' +
      '<path d="M46 16c10-6 20 5 34 0v26c-14 5-24-6-34 0z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M57 13.5v25M69 15v25M46 29c10-6 20 5 34 0" stroke="currentColor" stroke-width="3" opacity=".8"/></svg>',
    // badge icon (winner / gold)
    winner: '<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">' +
      '<path d="M28 12h40v22c0 13-9 22-20 22S28 47 28 34z" fill="currentColor" opacity=".30"/>' +
      '<path d="M28 12h40v22c0 13-9 22-20 22S28 47 28 34z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M28 18H14c0 14 6 20 16 21M68 18h14c0 14-6 20-16 21" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M48 56v12M34 82h28M40 68h16l3 14H37z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M48 22l3.2 6.5 7.1 1-5.1 5 1.2 7-6.4-3.3-6.4 3.3 1.2-7-5.1-5 7.1-1z" fill="currentColor"/></svg>'
  };

  EMBLEM.xmas = '<img src="https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/xmas_2026.v20270101achpng6.png" alt="" style="width:100%;height:100%;object-fit:contain;display:block">';
  EMBLEM.xmasWinner = '<img src="https://wotan-ach-assets.samuraioliveira22.workers.dev/achievements/xmas_winner.v20270101achpng6.png" alt="" style="width:100%;height:100%;object-fit:contain;display:block">';

  function laurelSVG() {
    var leaves = '';
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 9; i++) {
        var t = i / 8, ang = (205 - t * 130) * Math.PI / 180;
        var x = 200 + side * Math.cos(ang) * 168, y = 118 - Math.sin(ang) * 96;
        var rot = side * (38 - t * 66);
        leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) +
          '" rx="17" ry="6.5" fill="currentColor" opacity="' + (0.55 + t * 0.45).toFixed(2) +
          '" transform="rotate(' + rot.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
      }
    }
    return '<svg viewBox="0 0 400 236" aria-hidden="true">' + leaves + '</svg>';
  }

  function titleHTML(title) {
    var i = 0;
    return title.split(' ').map(function (word) {
      var letters = word.split('').map(function (ch) {
        return '<span class="wb26-ch" style="--i:' + (i++) + '">' + esc(ch) + '</span>';
      }).join('');
      i++; // space counts as a beat in the stagger
      return '<span class="wb26-word">' + letters + '</span>';
    }).join(' ');
  }

  function faceInnerHTML(variant, playerName) {
    var v = VARIANTS[variant];
    var deco = (variant === 'winner' || variant === 'xmas' || variant === 'xmasWinner')
      ? '<div class="wb26-rays" aria-hidden="true"></div><div class="wb26-laurel" aria-hidden="true">' + laurelSVG() + '</div>'
      : '<div class="wb26-road" aria-hidden="true"></div><div class="wb26-checker" aria-hidden="true"></div>';
    return '<div class="wb26-panel">' + deco +
      '<div class="wb26-inner">' +
        '<div class="wb26-kicker">WOTAN RACE <b>//</b> ACHIEVEMENT</div>' +
        '<div class="wb26-emblem">' + EMBLEM[variant] + '</div>' +
        '<div class="wb26-year" data-year="2026">2026</div>' +
        '<div class="wb26-title">' + titleHTML(v.title) + '</div>' +
        '<div class="wb26-rule"></div>' +
        '<div class="wb26-sub">' + v.sub + '</div>' +
        '<div class="wb26-name">' + esc(playerName || '') + '</div>' +
      '</div></div><div class="wb26-frame-footer">WOTAN RACE</div>' +
      '<span class="wb26-gloss" aria-hidden="true"></span>';
  }

  function renderFaceHTML(variant, opts) {
    opts = opts || {};
    if (!VARIANTS[variant]) variant = 'player';
    return '<div class="wb26-face-static is-' + variant + '" data-wb26-variant="' + variant + '">' +
      faceInnerHTML(variant, opts.playerName) + '</div>';
  }

  /* ---------------- fireworks engine (canvas, additive, trails) ---------------- */
  function Fireworks(canvas, palette, variant) {
    this.ctx = canvas.getContext('2d');
    this.canvas = canvas; this.palette = palette; this.variant = variant;
    this.rockets = []; this.parts = []; this.raf = 0; this.last = 0; this.dead = false;
    this.resize();
  }
  Fireworks.prototype.resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 1.25); /* [ny-frame] CPU cap */
    this.w = this.canvas.clientWidth || 264; this.h = this.canvas.clientHeight || 372; /* fogos dentro do card */
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  Fireworks.prototype.launch = function (x, targetY, big) {
    var w = this.w, h = this.h;
    this.rockets.push({
      x: x != null ? x : w * (Math.random() < 0.5 ? 0.08 + Math.random() * 0.2 : 0.72 + Math.random() * 0.2),
      y: h + 10,
      /* zona segura: explosão atrás do ano/título (canvas atrás do texto) */
      tx: 0, ty: targetY != null ? targetY : h * (0.12 + Math.random() * 0.2),
      vy: -(h * 0.016 + Math.random() * h * 0.004),
      vx: (Math.random() - 0.5) * 1.6,
      hue: this.palette[(Math.random() * this.palette.length) | 0],
      big: !!big, trail: []
    });
    var r = this.rockets[this.rockets.length - 1]; r.tx = r.x + r.vx * 34;
  };
  Fireworks.prototype.explode = function (r) {
    var types = (this.variant === 'winner' || this.variant === 'xmasWinner')
      ? ['peony', 'willow', 'ring', 'peony', 'strobe', 'willow']
      : ['peony', 'ring', 'strobe', 'peony', 'palm', 'ring'];
    var type = types[(Math.random() * types.length) | 0];
    var n = r.big ? 76 : 44 + (Math.random() * 16 | 0); /* [ny-frame] particle cap */
    var base = this.palette[(Math.random() * this.palette.length) | 0];
    var alt = this.palette[(Math.random() * this.palette.length) | 0];
    var power = (r.big ? 9.4 : 7.2) * (0.8 + Math.random() * 0.45) * Math.min(1, this.w / 360); /* escala do card 264 */
    for (var i = 0; i < n; i++) {
      var a, sp;
      if (type === 'ring') { a = (i / n) * Math.PI * 2; sp = power * (0.92 + Math.random() * 0.1); }
      else if (type === 'palm') { a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5; sp = power * (0.55 + Math.random() * 0.6); }
      else { a = Math.random() * Math.PI * 2; sp = power * Math.pow(Math.random(), 0.42); }
      this.parts.push({
        x: r.tx, y: r.ty, px: r.tx, py: r.ty,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: type === 'willow' ? 0.0045 + Math.random() * 0.004
               : 0.008 + Math.random() * 0.009,
        grav: type === 'willow' ? 0.028 : 0.052,
        drag: type === 'willow' ? 0.985 : 0.972,
        size: type === 'willow' ? 1.7 : 1.8 + Math.random() * 1.4,
        color: Math.random() < 0.72 ? base : alt,
        strobe: type === 'strobe', seed: Math.random() * 20
      });
    }
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420); /* [ny-frame] hard cap 420 */
  };
  Fireworks.prototype.rain = function () { // finale: gold rain / neon streaks
    for (var i = 0; i < 48; i++) { /* [ny-frame] rain cap */
      var gold = (this.variant === 'winner' || this.variant === 'xmasWinner');
      this.parts.push({
        x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.35,
        px: 0, py: 0,
        vx: gold ? (Math.random() - 0.5) * 0.7 : 5 + Math.random() * 7,
        vy: gold ? 1.6 + Math.random() * 2.2 : 0.4 + Math.random() * 0.8,
        life: 1, decay: 0.0035 + Math.random() * 0.003,
        grav: gold ? 0.012 : 0, drag: 0.995,
        size: 1.4 + Math.random() * 1.6,
        color: this.palette[(Math.random() * this.palette.length) | 0],
        strobe: Math.random() < 0.3, seed: Math.random() * 20
      });
      var p = this.parts[this.parts.length - 1]; p.px = p.x; p.py = p.y;
    }
  };
  Fireworks.prototype.frame = function (now) {
    if (this.dead) return;
    var dt = Math.min(6, (now - (this.last || now)) / 16.667 || 1); // real-time even at low fps
    this.last = now;
    var ctx = this.ctx, i, p, r;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(0.84, dt)).toFixed(3) + ')'; // trail fade, dt-scaled
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';       // additive glow
    ctx.lineCap = 'round';
    for (i = this.rockets.length - 1; i >= 0; i--) {
      r = this.rockets[i];
      r.trail.push([r.x, r.y]); if (r.trail.length > 6) r.trail.shift();
      r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 0.11 * dt;
      if (r.trail.length > 1) { /* trilha curta/fina: não vira risco vertical no texto */
        ctx.globalAlpha = 0.45; ctx.strokeStyle = r.hue; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(r.trail[0][0], r.trail[0][1]);
        for (var t = 1; t < r.trail.length; t++) ctx.lineTo(r.trail[t][0], r.trail[t][1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 6.2832); ctx.fill();
      if (r.y <= r.ty || r.vy > -1.2) { this.rockets.splice(i, 1); this.explode(r); }
    }
    for (i = this.parts.length - 1; i >= 0; i--) {
      p = this.parts[i];
      p.px = p.x; p.py = p.y;
      p.vx *= Math.pow(p.drag, dt); p.vy = p.vy * Math.pow(p.drag, dt) + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > this.h + 30) { this.parts.splice(i, 1); continue; }
      var tw = p.strobe ? (Math.sin(now * 0.03 + p.seed) > 0 ? 1 : 0.08)
                        : 0.75 + 0.25 * Math.sin(now * 0.012 + p.seed);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life)) * tw * 0.55;
      ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 1.4;
      ctx.beginPath(); ctx.moveTo(p.px - p.vx * 1.6, p.py - p.vy * 1.6);
      ctx.lineTo(p.x, p.y); ctx.stroke(); /* [ny-frame] single pass, no halo stroke */
    }
    ctx.globalAlpha = 1;
    /* [ny-frame] no own rAF: driven by the card render loop (30fps) */
  };
  Fireworks.prototype.start = function () { /* driven by render loop */ };
  Fireworks.prototype.stop = function () {
    this.dead = true;
    if (this.raf) global.cancelAnimationFrame(this.raf);
  };

  /* ---------------- presentation ---------------- */
  var current = null;

  function open(opts) {
    opts = opts || {};
    var variant = VARIANTS[opts.variant] ? opts.variant : 'player';
    var v = VARIANTS[variant];
    var id = opts.id || v.id;
    if (current) current._finish('replaced');

    var inCard = !!(opts.mount && opts.inCard); /* NYFX1: FX inside the standard card face */
    var reduced = !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var duration = opts.durationMs || (reduced ? 2500 : 6850);
    var celebrateAt = 300;
    var finaleAt = Math.max(celebrateAt + 400, duration - 1650);   // 5200
    var closingAt = reduced ? duration - 300 : duration - 560;     // 6290

    function payload(reason) {
      var p = { variant: variant, id: id, title: v.title };
      if (reason) p.reason = reason;
      return p;
    }
    function call(fn, arg) { if (typeof fn === 'function') { try { fn(arg); } catch (e) { /* hook must not break close */ } } }
    var audioStopSent = false;
    function stopAudio() {
      if (audioStopSent) return;
      audioStopSent = true;
      if (global.NewYearAudio && typeof global.NewYearAudio.stopAll === 'function') {
        try { global.NewYearAudio.stopAll(); } catch (e) { /* audio must not break close */ }
      }
    }

    /* Audio sync (agent 5): visual starts inside play2026Sequence's onOpen
       so both share the same zero; its onClose (~6.85s) finishes the badge.
       Closing early (ESC/click/X/api/replaced) calls stopAll(), which also
       cancels a sequence that has not started yet. */
    var useAudio = !reduced && !opts.durationMs && opts.audio !== false &&
      global.NewYearAudio && typeof global.NewYearAudio.play2026Sequence === 'function';
    var cancelled = false, visualHandle = null;
    var pendingHandle = {
      element: null,
      close: function () { cancelPending('api'); },
      _finish: function (reason) { cancelPending(reason); }
    };
    function pendingKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); cancelPending('esc'); }
    }
    function cancelPending(reason) {
      if (visualHandle) { visualHandle._finish(reason); return; }
      if (cancelled) return;
      cancelled = true;
      document.removeEventListener('keydown', pendingKey, true);
      stopAudio();
      if (current === pendingHandle) current = null;
      call(opts.onClose, payload(reason));
    }
    current = pendingHandle;
    if (useAudio) {
      document.addEventListener('keydown', pendingKey, true);
      global.NewYearAudio.play2026Sequence({
        onOpen: function () {
          if (cancelled || visualHandle) return;
          document.removeEventListener('keydown', pendingKey, true);
          visualHandle = startVisual();
        },
        onClose: function () { if (visualHandle) visualHandle._audioClose(); }
      });
    } else {
      visualHandle = startVisual();
    }
    return pendingHandle;

    function startVisual() {

    var overlay = document.createElement('div');
    overlay.className = 'wb26-overlay is-' + variant + (reduced ? ' is-reduced' : '') + (inCard ? ' is-in-card' : '');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', v.title + ' achievement');
    overlay.innerHTML =
      '<canvas class="wb26-canvas" aria-hidden="true"></canvas>' +
      '<div class="wb26-glow" aria-hidden="true"></div>' +
      '<div class="wb26-vignette" aria-hidden="true"></div>' +
      '<div class="wb26-bar wb26-bar-top" aria-hidden="true"></div>' +
      '<div class="wb26-bar wb26-bar-bottom" aria-hidden="true"></div>' +
      '<button type="button" class="wb26-close" aria-label="Close achievement">&times;</button>' +
      '<div class="wb26-stage">' +
        '<div class="wb26-shadow" aria-hidden="true"></div>' +
        '<div class="wb26-card">' +
          '<div class="wb26-face wb26-face-front">' + faceInnerHTML(variant, opts.playerName) + '</div>' +
          '<div class="wb26-face wb26-face-back">' +
            '<div class="wb26-kicker">WOTAN RACE <b>//</b> ACHIEVEMENT</div>' +
            '<div class="wb26-back-year">2026</div>' +
            '<div class="wb26-back-title">' + esc(v.title) + '</div>' +
            '<p class="wb26-back-note">' + esc(v.note) + '</p>' +
            '<span class="wb26-chip">' + esc(v.chip) + '</span>' +
            '<div class="wb26-name">' + esc(opts.playerName || '') + '</div>' +
            '<div class="wb26-footer">WOTAN RACE</div>' +
            '<span class="wb26-gloss" aria-hidden="true"></span>' +
          '</div>' +
          '<span class="wb26-edge wb26-edge-left" aria-hidden="true"></span>' +
          '<span class="wb26-edge wb26-edge-right" aria-hidden="true"></span>' +
          '<span class="wb26-edge wb26-edge-top" aria-hidden="true"></span>' +
          '<span class="wb26-edge wb26-edge-bottom" aria-hidden="true"></span>' +
        '</div>' +
      '</div>' +
      '<div class="wb26-hint">DRAG TO TURN THE CARD &middot; CLICK OUTSIDE OR PRESS ESC TO CLOSE</div>';

    var prevFocus = document.activeElement;
    (inCard ? opts.mount : document.body).appendChild(overlay);

    var card = overlay.querySelector('.wb26-card');
    var shadow = overlay.querySelector('.wb26-shadow');
    var canvas = overlay.querySelector('.wb26-canvas');
    /* fogos DENTRO da face do card (correção do dono: nada fullscreen) */
    var frontFace = overlay.querySelector('.wb26-face-front');
    var panel = frontFace.querySelector('.wb26-panel') || frontFace;
    panel.insertBefore(canvas, panel.firstChild); /* [ny-frame] fireworks inside panel, not over frame */
    var fw = reduced ? null : new Fireworks(canvas, v.palette, variant);
    if (fw) fw.start();

    var timers = [], finished = false, celebrated = false, finaleDone = false;
    var t0 = performance.now();
    var rotX = -8, rotY = -18, dragging = false, lastX = 0, lastY = 0;
    var parX = 0, parY = 0, rafId = 0, frameNo = 0;

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function render(now) {
      if (finished) return;
      var el = now - t0;
      var intro = reduced ? 1 : easeOut(Math.min(1, Math.max(0, (el - 100) / 950)));
      var sway = (!dragging && !reduced && el > 1200)
        ? Math.sin(el * 0.0009) * 5 : 0;
      var y = (1 - intro) * 130 + (reduced ? 0 : Math.sin(el * 0.0016) * 5 * intro);
      var scale = 0.8 + 0.2 * intro;
      var rx = rotX + (1 - intro) * 16;
      var ry = rotY + (1 - intro) * -46 + sway;
      if (inCard) { card.style.transform = 'none'; card.style.opacity = '1'; }
      else {
        card.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + scale.toFixed(3) +
          ') rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
        card.style.opacity = String(Math.min(1, intro * 1.6));
      }
      overlay.style.setProperty('--wb26-gloss-x',
        (50 + 42 * Math.sin(ry * Math.PI / 180)).toFixed(1) + '%');
      var flat = Math.abs(Math.cos(ry * Math.PI / 180));
      shadow.style.transform = 'translateX(-50%) scaleX(' + (0.35 + 0.65 * flat).toFixed(3) + ')';
      if (fw && (frameNo++ & 1) === 0) fw.frame(now); /* [ny-frame] canvas 30fps, single rAF */
      if (el >= duration) { finish('auto'); return; }
      if (el >= closingAt) beginClose('auto');
      else if (!reduced && el >= finaleAt) finale();
      else if (el >= celebrateAt) celebrate();
      rafId = global.requestAnimationFrame(render);
    }
    rafId = global.requestAnimationFrame(render);

    function later(fn, ms) { timers.push(global.setTimeout(fn, ms)); }
    function finish(reason) {
      if (finished) return;
      finished = true;
      if (reason !== 'auto') stopAudio();   // ESC/click/X/api/replaced: kill audio now
      timers.forEach(global.clearTimeout);
      if (dragging) endDrag();   // release document drag listeners if closed mid-drag
      global.cancelAnimationFrame(rafId);
      if (fw) fw.stop();
      document.removeEventListener('keydown', onKey, true);
      global.removeEventListener('resize', onResize);
      overlay.remove();
      if (current && current.element === overlay) current = null;
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) {} }
      call(opts.onClose, payload(reason));
    }
    function beginClose(reason) {
      if (finished || overlay.classList.contains('is-closing')) return;
      if (reason !== 'auto') stopAudio();
      overlay.classList.add('is-closing');
      overlay.classList.remove('is-open');
      later(function () { finish(reason); }, reduced ? 260 : 560);
    }

    var handle = {
      element: overlay,
      close: function () { beginClose('api'); },
      _finish: finish,
      _audioClose: function () { finish('auto'); }  // audio onClose ~6.85s
    };
    pendingHandle.element = overlay;
    current = pendingHandle;

    /* interaction: drag turns the card (same mechanism as bv-ach3d) */
    function onMove(e) {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.55;
      rotX -= (e.clientY - lastY) * 0.4;
      rotX = Math.max(-72, Math.min(72, rotX));
      lastX = e.clientX; lastY = e.clientY;
    }
    function endDrag() {
      dragging = false; card.classList.remove('is-dragging');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', endDrag);
      document.removeEventListener('pointercancel', endDrag);
    }
    if (!inCard) card.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      downOnOverlay = false;   // a drag released outside must never read as click-outside
      card.classList.add('is-dragging');
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);
      e.preventDefault(); e.stopPropagation();
    });

    var downX = 0, downY = 0, downOnOverlay = false;
    if (!inCard) overlay.addEventListener('pointerdown', function (e) {
      downX = e.clientX; downY = e.clientY; downOnOverlay = e.target === overlay;
    });
    if (!inCard) overlay.addEventListener('click', function (e) { e.stopPropagation();
      if (e.target.closest && e.target.closest('.wb26-close')) { beginClose('button'); return; }
      var dragged = Math.hypot(e.clientX - downX, e.clientY - downY) > 6;
      if (e.target === overlay && downOnOverlay && !dragged) beginClose('click');
    });
    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); beginClose('esc'); }
    }
    if (!inCard) document.addEventListener('keydown', onKey, true);
    function onResize() { if (fw) fw.resize(); }
    global.addEventListener('resize', onResize);

    /* light parallax: canvas + glow drift opposite the pointer */
    if (!reduced && !inCard) {
      overlay.addEventListener('pointermove', function (e) {
        if (dragging) return;
        parX = (e.clientX / global.innerWidth - 0.5) * -7;
        parY = (e.clientY / global.innerHeight - 0.5) * -5;
        canvas.style.transform = 'translate(' + parX.toFixed(1) + 'px,' + parY.toFixed(1) + 'px)';
      });
    }

    /* sequence */
    global.requestAnimationFrame(function () { overlay.classList.add('is-open'); });
    call(opts.onOpen, payload());

    function celebrate() {
      if (celebrated || finished) return;
      celebrated = true;
      overlay.classList.add('is-celebrating');
      call(opts.onCelebrate, payload());
      if (fw) {
        fw.launch(fw.w * 0.18, fw.h * 0.16, true);
        later(function () { if (fw && !finished) fw.launch(fw.w * 0.82, fw.h * 0.14, true); }, 160);
        later(function () { if (fw && !finished) fw.launch(fw.w * 0.5, fw.h * 0.1, false); }, 340);
        (function ambient() {
          if (finished || overlay.classList.contains('is-closing')) return;
          if (performance.now() - t0 > finaleAt) return;  // finale owns the sky after 5.2s
          fw.launch();
          if (Math.random() < 0.35) later(function () { if (fw && !finished) fw.launch(); }, 220);
          later(ambient, 500 + Math.random() * 450);
        })();
      }
    }
    later(celebrate, celebrateAt);

    function finale() {                          // finale volley
      if (finaleDone || reduced || !fw || finished) return;
      finaleDone = true;
      for (var i = 0; i < 7; i++) {
        (function (k) {
          later(function () {
            if (fw && !finished) fw.launch(
              fw.w * (0.1 + k * 0.133),
              fw.h * (0.12 + (k % 3) * 0.07), true);
          }, k * 95);
        })(i);
      }
      later(function () { if (fw && !finished) fw.rain(); }, 420);
    }
    if (!reduced) later(finale, finaleAt);

    later(function () { beginClose('auto'); }, closingAt);
    /* hard stop at durationMs even if closing fade was interrupted */
    later(function () { finish('auto'); }, duration);

    var closeBtn = overlay.querySelector('.wb26-close');
    if (closeBtn && !inCard) closeBtn.focus();
    return handle;
    } /* end startVisual */
  }

  function attach(el, variant, opts) {
    if (!el) return;
    el.addEventListener('click', function () {
      open(Object.assign({}, opts || {}, { variant: variant }));
    });
  }

  global.WotanBadge2026 = {
    open: open,
    close: function () { if (current) current.close(); },
    renderFaceHTML: renderFaceHTML,
    attach: attach,
    variants: VARIANTS
  };
})(window);
