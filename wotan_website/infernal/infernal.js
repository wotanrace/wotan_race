(function () {
  'use strict';

  const CYCLE_RACES = 10000;
  const OVERALL_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const DOOM_URL = '../data/doom.json';

  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('en-US');

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('infernalNavMount', 'infernal', '../');
  }

  function buildSealSvg(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const r = 42;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - clamped / 100);
    return `<svg class="inf-dial-svg" viewBox="0 0 112 112" aria-hidden="true">
      <circle cx="56" cy="56" r="49" fill="#070100" stroke="rgba(255,92,24,.45)" stroke-width="1.4"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(120,34,10,.26)" stroke-width="5"/>
      <circle cx="56" cy="56" r="${r}" fill="none" stroke="#ff5a1f" stroke-width="5"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
        stroke-linecap="round" transform="rotate(-90 56 56)"/>
      <circle cx="56" cy="56" r="24" fill="#020000" stroke="rgba(255,140,66,.35)" stroke-width="1"/>
      <text x="56" y="54" text-anchor="middle" fill="#ffd08a" font-family="Orbitron,sans-serif" font-size="9" font-weight="900">TIER 6</text>
      <text x="56" y="66" text-anchor="middle" fill="#ff7a2b" font-family="Orbitron,sans-serif" font-size="7.2" font-weight="800">${clamped.toFixed(0)}%</text>
    </svg>`;
  }

  function renderSeason(overall, doom) {
    const mount = document.getElementById('infSeasonMount');
    if (!mount) return;

    const totalRaces = Number((overall && overall.totalRaces) || 0);
    const cycleNum = Math.floor(Math.max(0, totalRaces) / CYCLE_RACES) + 1;
    const racesInCycle = totalRaces % CYCLE_RACES;
    const racesLeft = Math.max(0, CYCLE_RACES - racesInCycle);
    const pct = Math.min(100, (racesInCycle / CYCLE_RACES) * 100);

    const doomEntries = (doom && doom.players && typeof doom.players === 'object') ? Object.entries(doom.players) : [];
    const infEntries = (doom && doom.infernals && typeof doom.infernals === 'object') ? Object.entries(doom.infernals) : [];

    const chips = [
      ...doomEntries.map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        return `<div class="inf-chip"><em>ASCENDING DOOM</em><strong>${esc(info.display || k)}</strong><span>CYCLE #${esc(info.cycle || cycleNum)}</span></div>`;
      }),
      ...infEntries.slice(0, 4).map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        return `<div class="inf-chip"><em>INFERNAL</em><strong>${esc(info.display || k)}</strong><span>IMMUNE</span></div>`;
      }),
    ].join('');

    mount.innerHTML = `<div class="inf-furnace-wrap">
      <span class="inf-furnace-ash" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <div class="inf-dial-stage">
        <span class="inf-dial-seal" aria-hidden="true"></span>
        ${buildSealSvg(pct)}
        <span class="inf-orbit-ring" aria-hidden="true">
          <i class="inf-cinder c1"></i><i class="inf-cinder c2"></i><i class="inf-cinder c3"></i><i class="inf-cinder c4"></i>
        </span>
      </div>
      <div class="inf-furnace-center">
        <div class="inf-head-row">
          <span class="inf-furnace-kicker">SEASON ASCENSION SEAL // CYCLE #${cycleNum}</span>
          <a class="inf-inline-btn" href="../bayview_live/">SCOREBOARD →</a>
        </div>
        <div class="inf-headline">
          <strong>${fmt(racesLeft)} RACES TO CYCLE RESET</strong>
        </div>
        ${chips ? `<div class="inf-chips-row">${chips}</div>` : ''}
        <div class="inf-bar-box">
          <div class="inf-bar-meta"><span>10K CYCLE RESET</span><strong>${fmt(racesInCycle)} / 10,000 (${pct.toFixed(1)}%)</strong></div>
          <div class="inf-track"><div class="inf-fill" style="width:${pct.toFixed(2)}%"></div></div>
        </div>
      </div>
    </div>`;
  }

  function renderHolders(doom) {
    const cntEl = document.getElementById('infHoldersCount');
    const bodyEl = document.getElementById('infHoldersBody');
    const infEntries = (doom && doom.infernals && typeof doom.infernals === 'object') ? Object.entries(doom.infernals) : [];
    const doomEntries = (doom && doom.players && typeof doom.players === 'object') ? Object.entries(doom.players) : [];
    const harvests = (doom && Array.isArray(doom.harvests)) ? doom.harvests : [];
    if (cntEl) cntEl.textContent = `${infEntries.length} INFERNAL · ${doomEntries.length} ACTIVE DOOM · ${harvests.length} RELICS`;
    if (!bodyEl) return;

    if (!infEntries.length && !doomEntries.length && !harvests.length) {
      bodyEl.className = 'inf-holders-empty';
      bodyEl.textContent = 'No DOOM champion has completed a Top 100 soul sacrifice yet. Collected souls appear on the Infernal Wall of DOOM and their cars freeze inside each driver\'s DOOM profile tab.';
      return;
    }

    const statsByKey = {};
    harvests.forEach(h => {
      const ck = String((h && (h.collector || h.collectorDisplay)) || '').trim().toLowerCase();
      if (!ck) return;
      if (!statsByKey[ck]) statsByKey[ck] = { souls: [], cars: [] };
      const tgt = String((h && (h.targetDisplay || h.target)) || '').trim();
      const car = String((h && (h.car || h.harvestedCar)) || '').trim();
      if (tgt) statsByKey[ck].souls.push(tgt);
      if (car) statsByKey[ck].cars.push(car);
    });

    bodyEl.className = '';
    const rowsHtml = [
      ...infEntries.map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        const cycTxt = Array.isArray(info.cycles) && info.cycles.length ? info.cycles.map(c => '#' + c).join(', ') : ('#' + (info.firstCycle || 1));
        const alsoDoom = Boolean(doom && doom.players && doom.players[k]);
        const st = statsByKey[k.toLowerCase()] || { souls: [], cars: [] };
        const extraCars = Array.isArray(info.relicCars) ? info.relicCars.map(c => c.model || c.car).filter(Boolean) : [];
        const allCars = Array.from(new Set([...st.cars, ...extraCars]));
        return `<tr><td><strong style="color:#ffd099;">${esc(info.display || k)}</strong></td><td><span style="color:#ff7a2b;font-weight:800;">INFERNAL</span>${alsoDoom ? ' + <span style="color:#54e84c;">ACTIVE DOOM</span>' : ''}</td><td>${esc(cycTxt)}</td><td>${st.souls.length ? esc(st.souls.join(', ')) : '—'}</td><td>${allCars.length ? esc(allCars.join(', ')) : 'ETERNAL IMMUNITY'}</td></tr>`;
      }),
      ...doomEntries.filter(([k]) => !(doom && doom.infernals && doom.infernals[k])).map(([k, v]) => {
        const info = (v && typeof v === 'object') ? v : {};
        const st = statsByKey[k.toLowerCase()] || { souls: [], cars: [] };
        return `<tr><td><strong>${esc(info.display || k)}</strong></td><td><span style="color:#ffb46e;">DOOM (UNSACRIFICED)</span></td><td>#${esc(info.cycle || 1)}</td><td>${st.souls.length ? esc(st.souls.join(', ')) : esc(info.target || '—')}</td><td>${st.cars.length ? esc(st.cars.join(', ')) : 'COMPLETE SACRIFICE TO ASCEND'}</td></tr>`;
      }),
    ].join('');
    bodyEl.innerHTML = `<table class="inf-holders-table"><thead><tr><th>DRIVER</th><th>STATUS</th><th>SEASON(S)</th><th>INFERNAL WALL SOULS</th><th>DEATH RELICS GARAGE</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
  }

  async function refresh() {
    const ts = Math.floor(Date.now() / 30000);
    const [ovR, dmR] = await Promise.allSettled([
      fetch(`${OVERALL_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      fetch(`${DOOM_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
    ]);
    const ov = ovR.status === 'fulfilled' ? ovR.value : null;
    const dm = dmR.status === 'fulfilled' ? dmR.value : null;
    renderSeason(ov, dm);
    renderHolders(dm);
  }

  refresh();
  setInterval(refresh, 60000);

  // Dual-Layer Hellfire Crucible Canvas (bg: obsidian magma pit + swirling ash; fg: rising glowing cinders & basalt shards)
  (function initHellfireAbyss() {
    const bgCanvas = document.getElementById('infBgCanvas');
    const fgCanvas = document.getElementById('infFgCanvas');
    if (!bgCanvas || !fgCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');
    const fgCtx = fgCanvas.getContext('2d');
    const counterEl = document.getElementById('infFlameCounter');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = window.innerWidth || 1280;
    let H = window.innerHeight || 720;
    let dpr = 1;
    let embersForged = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    function resize() {
      W = Math.max(320, window.innerWidth || 1280);
      H = Math.max(320, window.innerHeight || 720);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const cv of [bgCanvas, fgCanvas]) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => {
      targetMouseX = (e.clientX / Math.max(1, W) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, H) - 0.5) * 2;
    }, { passive: true });

    const smoke = Array.from({ length: 40 }, (_, i) => ({
      angle: (i / 40) * Math.PI * 2 + Math.random() * 0.25,
      radius: 0.16 + Math.random() * 0.55,
      speed: 0.05 + Math.random() * 0.12,
      size: 120 + Math.random() * 180,
      lit: Math.random() > 0.72,
      alpha: 0.14 + Math.random() * 0.18,
    }));

    const cinderRings = Array.from({ length: 140 }, () => ({
      angle: Math.random() * Math.PI * 2,
      band: 1.15 + Math.random() * 2.1,
      speed: 0.16 + Math.random() * 0.36,
      len: 0.07 + Math.random() * 0.28,
      w: 0.7 + Math.random() * 2.1,
      tone: Math.random() > 0.76 ? 'lava' : (Math.random() > 0.45 ? 'ash' : 'void'),
      alpha: 0.10 + Math.random() * 0.28,
    }));

    function makeShardPoly(verts) {
      const pts = [];
      for (let i = 0; i < verts; i++) {
        const a = (i / verts) * Math.PI * 2;
        const rad = 0.55 + Math.random() * 0.55;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      return pts;
    }

    const fgEmbers = [];
    function spawnEmber(randomStart) {
      const roll = Math.random();
      const kind = roll < 0.62 ? 'spark' : (roll < 0.85 ? 'shard' : 'wisp');
      fgEmbers.push({
        kind,
        x: Math.random() * W,
        y: randomStart ? Math.random() * H : (H + 20 + Math.random() * 90),
        vx: (Math.random() - 0.5) * (kind === 'spark' ? 32 : 18),
        vy: -(kind === 'spark' ? (58 + Math.random() * 95) : (kind === 'shard' ? (32 + Math.random() * 44) : (26 + Math.random() * 34))),
        swayPh: Math.random() * Math.PI * 2,
        swayAmp: 14 + Math.random() * 28,
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 1.6,
        sz: kind === 'shard' ? (3.5 + Math.random() * 5.8) : (kind === 'spark' ? (0.9 + Math.random() * 1.8) : (16 + Math.random() * 22)),
        poly: kind === 'shard' ? makeShardPoly(5 + Math.floor(Math.random() * 3)) : null,
        hot: kind === 'spark' && Math.random() > 0.42,
        trail: [],
      });
    }

    const totalFg = W < 640 ? 24 : 38;
    for (let i = 0; i < totalFg; i++) spawnEmber(true);

    let lastT = performance.now();
    let tAccum = 0;

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastT) / 1000));
      lastT = now;
      tAccum += dt;

      mouseX += (targetMouseX - mouseX) * Math.min(1, dt * 2.5);
      mouseY += (targetMouseY - mouseY) * Math.min(1, dt * 2.5);

      const scrollShift = Math.min(H * 0.14, (window.scrollY || 0) * 0.08);
      const cx = W * 0.5 + mouseX * 16;
      const cy = H * 0.42 - scrollShift * 0.35 + mouseY * 12;
      const coreR = Math.max(66, Math.min(W, H) * 0.155);
      const maxDim = Math.max(W, H);

      // 1. Background volcanic crucible
      const bg = bgCtx.createRadialGradient(cx, cy, coreR * 0.25, cx, cy, maxDim * 0.84);
      bg.addColorStop(0, '#090100');
      bg.addColorStop(0.24, '#110300');
      bg.addColorStop(0.56, '#050100');
      bg.addColorStop(1, '#000000');
      bgCtx.fillStyle = bg;
      bgCtx.fillRect(0, 0, W, H);

      for (const sm of smoke) {
        sm.angle += dt * sm.speed * 0.65;
        const sx = cx + Math.cos(sm.angle) * sm.radius * W * 0.86;
        const sy = cy + Math.sin(sm.angle) * sm.radius * H * 0.68;
        const g = bgCtx.createRadialGradient(sx, sy, 8, sx, sy, sm.size);
        g.addColorStop(0, 'rgba(0,0,0,0.95)');
        g.addColorStop(0.45, sm.lit ? `rgba(82,20,3,${(sm.alpha * 0.92).toFixed(2)})` : `rgba(18,8,5,${(sm.alpha * 0.82).toFixed(2)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bgCtx.fillStyle = g;
        bgCtx.beginPath();
        bgCtx.arc(sx, sy, sm.size, 0, Math.PI * 2);
        bgCtx.fill();
      }

      const furnace = bgCtx.createRadialGradient(cx, cy, coreR * 0.72, cx, cy, coreR * 2.3);
      furnace.addColorStop(0, 'rgba(18,3,0,0.98)');
      furnace.addColorStop(0.38, 'rgba(255,82,16,0.26)');
      furnace.addColorStop(0.58, 'rgba(92,20,4,0.16)');
      furnace.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = furnace;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, coreR * 2.3, 0, Math.PI * 2);
      bgCtx.fill();

      bgCtx.save();
      bgCtx.translate(cx, cy);
      bgCtx.rotate(0.12);
      bgCtx.scale(1, 0.25);
      for (const c of cinderRings) {
        c.angle += dt * c.speed * 0.55;
        bgCtx.strokeStyle = c.tone === 'lava'
          ? `rgba(255,96,24,${(c.alpha * 0.72).toFixed(2)})`
          : (c.tone === 'ash' ? `rgba(128,82,66,${(c.alpha * 0.52).toFixed(2)})` : `rgba(0,0,0,${(c.alpha * 1.4).toFixed(2)})`);
        bgCtx.lineWidth = c.w;
        bgCtx.beginPath();
        bgCtx.arc(0, 0, coreR * c.band, c.angle, c.angle + c.len);
        bgCtx.stroke();
      }
      bgCtx.restore();

      bgCtx.fillStyle = '#030000';
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, coreR * 0.9, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.strokeStyle = 'rgba(255,96,24,0.52)';
      bgCtx.lineWidth = 1.6;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, coreR * 0.92, 0, Math.PI * 2);
      bgCtx.stroke();

      // 2. Foreground rising hellfire embers & basalt shards (z-index: 25)
      fgCtx.clearRect(0, 0, W, H);
      for (let i = fgEmbers.length - 1; i >= 0; i--) {
        const m = fgEmbers[i];
        m.y += dt * m.vy;
        m.x += dt * (m.vx + Math.sin(tAccum * 1.8 + m.swayPh) * m.swayAmp);
        m.spin += dt * m.vSpin;

        if (m.y < -40 || m.x < -60 || m.x > W + 60) {
          if (m.kind === 'spark') {
            embersForged++;
            if (counterEl) counterEl.textContent = `ETERNAL FLAME // ${embersForged.toLocaleString('en-US')} CINDERS`;
          }
          fgEmbers.splice(i, 1);
          spawnEmber(false);
          continue;
        }

        const fadeY = Math.min(1, Math.max(0.08, (m.y + 10) / (H * 0.25)));
        if (m.kind === 'spark') {
          m.trail.push([m.x, m.y]);
          if (m.trail.length > 7) m.trail.shift();
          if (m.trail.length > 1) {
            fgCtx.beginPath();
            fgCtx.moveTo(m.trail[0][0], m.trail[0][1]);
            for (let k = 1; k < m.trail.length; k++) fgCtx.lineTo(m.trail[k][0], m.trail[k][1]);
            fgCtx.strokeStyle = m.hot
              ? `rgba(255,152,48,${(0.32 * fadeY).toFixed(2)})`
              : `rgba(255,68,14,${(0.22 * fadeY).toFixed(2)})`;
            fgCtx.lineWidth = m.sz * 0.72;
            fgCtx.lineCap = 'round';
            fgCtx.stroke();
          }
          fgCtx.fillStyle = m.hot
            ? `rgba(255,208,108,${(0.75 * fadeY).toFixed(2)})`
            : `rgba(255,92,24,${(0.55 * fadeY).toFixed(2)})`;
          fgCtx.beginPath();
          fgCtx.arc(m.x, m.y, m.sz, 0, Math.PI * 2);
          fgCtx.fill();
        } else if (m.kind === 'shard') {
          fgCtx.save();
          fgCtx.translate(m.x, m.y);
          fgCtx.rotate(m.spin);
          fgCtx.globalAlpha = 0.76 * fadeY;
          fgCtx.fillStyle = '#070201';
          fgCtx.strokeStyle = 'rgba(255, 102, 28, 0.58)';
          fgCtx.lineWidth = 0.9;
          fgCtx.beginPath();
          const pts = m.poly;
          fgCtx.moveTo(pts[0][0] * m.sz, pts[0][1] * m.sz);
          for (let k = 1; k < pts.length; k++) fgCtx.lineTo(pts[k][0] * m.sz, pts[k][1] * m.sz);
          fgCtx.closePath();
          fgCtx.fill();
          fgCtx.stroke();
          fgCtx.restore();
        } else {
          fgCtx.save();
          fgCtx.translate(m.x, m.y);
          const g = fgCtx.createRadialGradient(0, 0, 1, 0, 0, m.sz);
          g.addColorStop(0, `rgba(14,4,2,${(0.45 * fadeY).toFixed(2)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          fgCtx.fillStyle = g;
          fgCtx.beginPath();
          fgCtx.arc(0, 0, m.sz, 0, Math.PI * 2);
          fgCtx.fill();
          fgCtx.restore();
        }
      }

      if (!reduced) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  })();
})();
