(function () {
  'use strict';

  const REQ_SOULS = 3;
  const REQ_TROPHIES = 333;
  const OVERALL_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const DOOM_URL = '../data/doom.json';

  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('en-US');

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('valhallaNavMount', 'valhalla', '../');
  }

  // NFSU2-inspired Golden RPM Tachometer + Boost HUD Dial
  function buildValhallaTachSvg(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const startDeg = 135;
    const sweepDeg = 270;
    const needleDeg = startDeg + (clamped / 100) * sweepDeg;
    const r = 46;

    const polar = (deg, rad) => {
      const a = (deg * Math.PI) / 180;
      return [64 + Math.cos(a) * rad, 64 + Math.sin(a) * rad];
    };

    const arcPath = (d0, d1, rad) => {
      const [x0, y0] = polar(d0, rad);
      const [x1, y1] = polar(d1, rad);
      const large = (d1 - d0) > 180 ? 1 : 0;
      return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${rad} ${rad} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    };

    const ticks = Array.from({ length: 10 }, (_, i) => {
      const d = startDeg + (i / 9) * sweepDeg;
      const [ox, oy] = polar(d, 51);
      const [ix, iy] = polar(d, 44);
      const [lx, ly] = polar(d, 36.5);
      const isRedline = i >= 7;
      return `
        <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${ix.toFixed(1)}" y2="${iy.toFixed(1)}"
          stroke="${isRedline ? '#fff3a8' : '#d4af37'}" stroke-width="${isRedline ? '2' : '1.4'}"/>
        <text x="${lx.toFixed(1)}" y="${(ly + 2.2).toFixed(1)}" text-anchor="middle"
          fill="${isRedline ? '#fff7c2' : '#c9ae68'}" font-family="Orbitron,sans-serif" font-size="6.4" font-weight="800">${i}</text>
      `;
    }).join('');

    const [nx, ny] = polar(needleDeg, 42);
    const activeEnd = startDeg + Math.max(2, (clamped / 100) * sweepDeg);
    const rpmVal = Math.round(900 + (clamped / 100) * 8100);

    return `<svg class="val-dial-svg" viewBox="0 0 128 128" aria-hidden="true">
      <defs>
        <linearGradient id="valTachGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#b8860b"/>
          <stop offset="65%" stop-color="#ffd700"/>
          <stop offset="100%" stop-color="#fff9cf"/>
        </linearGradient>
      </defs>
      <circle cx="64" cy="64" r="59" fill="#090702" stroke="rgba(255,215,0,.45)" stroke-width="1.5"/>
      <circle cx="64" cy="64" r="54" fill="#0d0a03" stroke="rgba(255,215,0,.18)" stroke-width="1"/>
      <path d="${arcPath(startDeg, startDeg + sweepDeg, r)}" fill="none" stroke="rgba(130,96,16,.28)" stroke-width="6" stroke-linecap="round"/>
      <path d="${arcPath(startDeg + sweepDeg * 0.77, startDeg + sweepDeg, r + 4)}" fill="none" stroke="rgba(255,244,178,.42)" stroke-width="2" stroke-linecap="round"/>
      <path d="${arcPath(startDeg, activeEnd, r)}" fill="none" stroke="url(#valTachGrad)" stroke-width="6" stroke-linecap="round"/>
      ${ticks}
      <line x1="64" y1="64" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#fff4b8" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="64" cy="64" r="19" fill="#050401" stroke="rgba(255,215,0,.48)" stroke-width="1.1"/>
      <text x="64" y="61" text-anchor="middle" fill="#fff2ad" font-family="Orbitron,sans-serif" font-size="7.8" font-weight="900">NOS ${clamped.toFixed(0)}%</text>
      <text x="64" y="71" text-anchor="middle" fill="#ffd700" font-family="Orbitron,sans-serif" font-size="5.8" font-weight="800">${rpmVal} RPM</text>
      <text x="64" y="111" text-anchor="middle" fill="#c2a65a" font-family="Orbitron,sans-serif" font-size="5.6" font-weight="800">DYNO // T7</text>
    </svg>`;
  }

  function aggregateCandidates(doom) {
    const infernals = (doom && doom.infernals && typeof doom.infernals === 'object') ? doom.infernals : {};
    const valhallas = (doom && doom.valhallas && typeof doom.valhallas === 'object') ? doom.valhallas : {};
    const harvests = (doom && Array.isArray(doom.harvests)) ? doom.harvests : [];

    const byKey = {};
    const ensure = (rawKey, info) => {
      const k = String(rawKey || '').trim().toLowerCase();
      if (!k) return null;
      if (!byKey[k]) {
        byKey[k] = {
          key: k,
          display: (info && info.display) || rawKey,
          title: (info && info.title) || '',
          role: (info && info.role) || '',
          isInfernal: false,
          isValhalla: false,
          soulsSet: new Set(),
          seededSouls: 0,
          soulsList: [],
          trophies: 0,
          cars: [],
          cycles: [],
        };
      }
      if (info && info.display) byKey[k].display = info.display;
      if (info && info.title) byKey[k].title = info.title;
      if (info && info.role) byKey[k].role = info.role;
      return byKey[k];
    };

    Object.entries(infernals).forEach(([k, v]) => {
      const row = ensure(k, v);
      if (!row) return;
      row.isInfernal = true;
      if (v && Array.isArray(v.cycles)) row.cycles = v.cycles.slice();
      if (v && Array.isArray(v.relicCars)) {
        v.relicCars.forEach(c => {
          const m = (c && (c.model || c.car)) || '';
          if (m && !row.cars.includes(m)) row.cars.push(m);
        });
      }
    });

    Object.entries(valhallas).forEach(([k, v]) => {
      const row = ensure(k, v);
      if (!row) return;
      row.isValhalla = true;
      row.isInfernal = true;
      if (v && Number(v.souls) > row.seededSouls) row.seededSouls = Number(v.souls);
      if (v && Number(v.trophies) > row.trophies) row.trophies = Number(v.trophies);
      if (v && Array.isArray(v.cars)) {
        v.cars.forEach(c => {
          if (c && !row.cars.includes(c)) row.cars.push(c);
        });
      }
    });

    harvests.forEach(h => {
      const ck = String((h && (h.collector || h.collectorDisplay)) || '').trim().toLowerCase();
      if (!ck) return;
      const row = byKey[ck] || ensure(ck, { display: h.collectorDisplay || h.collector || ck });
      const tgtName = String((h && (h.targetDisplay || h.target)) || '').trim();
      const tgtKey = String((h && (h.target || h.targetDisplay)) || '').trim().toLowerCase();
      const wins = Math.max(0, Number((h && (h.winsFrozen != null ? h.winsFrozen : h.trophies)) || 0));
      const car = String((h && (h.car || h.harvestedCar)) || '').trim();
      if (tgtKey && !row.soulsSet.has(tgtKey)) {
        row.soulsSet.add(tgtKey);
        row.soulsList.push(tgtName ? `${tgtName} (${fmt(wins)}🏆${car ? ' · ' + car : ''})` : tgtKey);
      }
      row.trophies += wins;
      if (car && !row.cars.includes(car)) row.cars.push(car);
    });

    return Object.values(byKey).map(item => {
      const soulsCount = Math.max(item.soulsSet.size, item.seededSouls || 0);
      const unlocked = Boolean(item.isValhalla || (item.isInfernal && soulsCount >= REQ_SOULS && item.trophies >= REQ_TROPHIES));
      const pctSouls = Math.min(100, (soulsCount / REQ_SOULS) * 100);
      const pctTrophies = Math.min(100, (item.trophies / REQ_TROPHIES) * 100);
      const overallPct = item.isInfernal ? ((pctSouls + pctTrophies) / 2) : 0;
      return {
        ...item,
        soulsCount,
        unlocked,
        pctSouls,
        pctTrophies,
        overallPct: unlocked ? 100 : overallPct,
      };
    }).sort((a, b) => (b.unlocked - a.unlocked) || (b.isInfernal - a.isInfernal) || (b.trophies - a.trophies) || (b.soulsCount - a.soulsCount));
  }

  function renderTrialAndHolders(doom, overall) {
    const trialMount = document.getElementById('valTrialMount');
    const cntEl = document.getElementById('valHoldersCount');
    const bodyEl = document.getElementById('valHoldersBody');

    const rows = aggregateCandidates(doom);
    const valhallas = rows.filter(r => r.unlocked);
    const infernals = rows.filter(r => r.isInfernal);
    const lead = infernals[0] || rows[0] || null;
    const totalRaces = Number((overall && overall.totalRaces) || 0);
    const totalRelicCars = rows.reduce((sum, r) => sum + r.cars.length, 0);

    if (trialMount) {
      const leadSouls = lead ? lead.soulsCount : 0;
      const leadTrophies = lead ? lead.trophies : 0;
      const pctSouls = Math.min(100, (leadSouls / REQ_SOULS) * 100);
      const pctTrophies = Math.min(100, (leadTrophies / REQ_TROPHIES) * 100);
      const avgPct = lead ? lead.overallPct : 0;
      const headline = valhallas.length
        ? `${valhallas.length} EINHERJAR CROWNED IN VALHALLA`
        : (lead && lead.isInfernal
          ? `DYNO LEADER: ${esc(lead.display)} (${leadSouls}/3 RIDES · ${fmt(leadTrophies)}/333 🏆)`
          : 'AWAITING FIRST TIER 6 INFERNAL TO ENTER THE DYNO TRIAL');

      const chips = infernals.slice(0, 5).map(r => {
        const tag = r.unlocked ? 'VALHALLA' : 'INFERNAL';
        return `<div class="val-chip ${r.unlocked ? 'is-complete' : ''}"><em>${tag}</em><strong>${esc(r.display)}</strong><span>${r.soulsCount}/3 · ${fmt(r.trophies)}/333 · ${r.cars.length} CARS</span></div>`;
      }).join('');

      trialMount.innerHTML = `<div class="val-trial-wrap">
        <div class="val-dial-stage">
          <span class="val-dial-seal" aria-hidden="true"></span>
          ${buildValhallaTachSvg(avgPct)}
        </div>
        <div class="val-trial-center">
          <div class="val-head-row">
            <span class="val-trial-kicker">YGGDRASIL DYNO TRIAL // GLOBAL RACE #${fmt(totalRaces)} // ${totalRelicCars} FROZEN RIDES</span>
            <a class="val-inline-btn" href="../infernal/">TIER 6 INFERNAL →</a>
          </div>
          <div class="val-headline"><strong>${headline}</strong></div>
          ${chips ? `<div class="val-chips-row">${chips}</div>` : ''}
          <div class="val-bars-grid">
            <div class="val-bar-box">
              <div class="val-bar-meta"><span>N₂O STAGE // RIVALS &amp; CARS CLAIMED (MIN 3)</span><strong>${leadSouls} / ${REQ_SOULS} (${pctSouls.toFixed(0)}%)</strong></div>
              <div class="val-track"><div class="val-fill" style="width:${pctSouls.toFixed(1)}%"></div></div>
            </div>
            <div class="val-bar-box">
              <div class="val-bar-meta"><span>TURBO BOOST // TROPHIES ABSORBED (MIN 333)</span><strong>${fmt(leadTrophies)} / ${REQ_TROPHIES} (${pctTrophies.toFixed(0)}%)</strong></div>
              <div class="val-track"><div class="val-fill" style="width:${pctTrophies.toFixed(1)}%"></div></div>
            </div>
          </div>
        </div>
      </div>`;
    }

    if (cntEl) cntEl.textContent = `${valhallas.length} VALHALLA · ${infernals.length} INFERNAL · ${totalRelicCars} RELIC CARS`;
    if (!bodyEl) return;

    if (!rows.length) {
      bodyEl.className = 'val-holders-empty';
      bodyEl.textContent = 'No INFERNAL street king has cleared 3 rival cars & 333+ trophies yet. The golden Yggdrasil awaits Odin\'s first Immortal Driver.';
      return;
    }

    bodyEl.className = '';
    bodyEl.innerHTML = `<table class="val-holders-table">
      <thead><tr><th>DRIVER</th><th>TIER</th><th>RIVALS (X / 3)</th><th>TROPHIES (Y / 333)</th><th>FROZEN RELIC CARS &amp; HARVESTED SOULS</th></tr></thead>
      <tbody>${rows.map(r => {
        const badge = r.unlocked
          ? '<span style="color:#ffd700;font-weight:900;">VALHALLA (IMMORTAL)</span>'
          : (r.isInfernal ? '<span style="color:#ff9c54;font-weight:800;">INFERNAL TRIAL</span>' : '<span style="color:#54e84c;">DOOM PRE-TRIAL</span>');
        const carsTag = r.cars.length ? ('GARAGE: ' + r.cars.join(', ')) : 'NO FROZEN CAR YET';
        const details = [r.role, carsTag, r.soulsList.join(', ')].filter(Boolean).join(' · ');
        const titleTag = r.title ? `<span class="val-supreme-tag">${esc(r.title)}</span>` : '';
        return `<tr>
          <td><strong style="color:${r.unlocked ? '#fff2ad' : '#eadfbc'};">${esc(r.display)}</strong>${titleTag}</td>
          <td>${badge}</td>
          <td><strong>${r.soulsCount}</strong> / 3</td>
          <td><strong style="color:#ffd700;">${fmt(r.trophies)}</strong> / 333</td>
          <td>${esc(details)}</td>
        </tr>`;
      }).join('')}</tbody>
    </table>`;
  }

  async function refresh() {
    const ts = Math.floor(Date.now() / 30000);
    const [ovR, dmR] = await Promise.allSettled([
      fetch(`${OVERALL_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
      fetch(`${DOOM_URL}?_=${ts}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)),
    ]);
    const ov = ovR.status === 'fulfilled' ? ovR.value : null;
    const dm = dmR.status === 'fulfilled' ? dmR.value : null;
    renderTrialAndHolders(dm, ov);
  }

  refresh();
  setInterval(refresh, 60000);

  // Parallax Yggdrasil Racing Backdrop + Subtle Golden Sparks
  (function initValhallaYggdrasil() {
    const backdrop = document.getElementById('valBackdrop');
    const fgCanvas = document.getElementById('valFgCanvas');
    if (!fgCanvas) return;
    const fgCtx = fgCanvas.getContext('2d');
    const counterEl = document.getElementById('valRuneCounter');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = window.innerWidth || 1280;
    let H = window.innerHeight || 720;
    let dpr = 1;
    let sparkCycles = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    function resize() {
      W = Math.max(320, window.innerWidth || 1280);
      H = Math.max(320, window.innerHeight || 720);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      fgCanvas.width = Math.round(W * dpr);
      fgCanvas.height = Math.round(H * dpr);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => {
      targetMouseX = (e.clientX / Math.max(1, W) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, H) - 0.5) * 2;
    }, { passive: true });

    const goldenEmbers = Array.from({ length: 48 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      vy: 14 + Math.random() * 28,
      vx: (Math.random() - 0.5) * 12,
      r: 0.9 + Math.random() * 1.9,
      alpha: 0.2 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    let lastT = performance.now();

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      mouseX += (targetMouseX - mouseX) * Math.min(1, dt * 4);
      mouseY += (targetMouseY - mouseY) * Math.min(1, dt * 4);

      if (backdrop && !reduced) {
        const px = (-mouseX * 14).toFixed(1);
        const py = (-mouseY * 10).toFixed(1);
        backdrop.style.transform = `translate3d(${px}px, ${py}px, 0) scale(1.045)`;
      }

      fgCtx.clearRect(0, 0, W, H);
      for (const p of goldenEmbers) {
        if (!reduced) {
          p.y -= p.vy * dt;
          p.x += p.vx * dt;
          p.phase += dt * 3;
          if (p.y < -20) {
            p.y = H + 20;
            p.x = Math.random() * W;
            sparkCycles += 1;
          }
          if (p.x < -20) p.x = W + 20;
          if (p.x > W + 20) p.x = -20;
        }
        const a = p.alpha * (0.5 + 0.5 * Math.sin(p.phase));
        fgCtx.fillStyle = `rgba(255, 224, 118, ${a.toFixed(3)})`;
        fgCtx.beginPath();
        fgCtx.arc(p.x % W, p.y, p.r, 0, Math.PI * 2);
        fgCtx.fill();
      }

      if (counterEl && sparkCycles > 0 && sparkCycles % 12 === 0) {
        counterEl.textContent = `ASGARD DYNO // ${fmt(sparkCycles)} NOS IGNITIONS`;
      }
      if (!reduced) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  })();
})();
