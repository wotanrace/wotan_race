(function () {
  'use strict';

  const navMount = document.getElementById('khanNavMount');
  if (navMount && window.WotanSiteNav && typeof window.WotanSiteNav.render === 'function') {
    navMount.innerHTML = window.WotanSiteNav.render('khan', '../');
    const toggle = document.getElementById('navMobileToggle');
    const menu = document.getElementById('navMobileMenu');
    const closeBtn = document.getElementById('navMobileClose');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    if (closeBtn && menu && toggle) {
      closeBtn.addEventListener('click', () => {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    }
  }

  const RUN_COLORS = ['#ffd875', '#38bdf8', '#ff4757', '#4dff88', '#c084fc', '#fb923c'];

  const INSTALL_GUIDES = {
    chrome: [
      'Download <code>wotan-khan-chromium.zip</code> and extract it to a permanent folder.',
      'Open <code>chrome://extensions</code> in a new tab.',
      'Enable <strong>Developer mode</strong> (top-right toggle).',
      'Click <strong>Load unpacked</strong> and select the extracted folder.',
      'Reload <code>https://nfsu2.xyz/</code> — the KHAN HUD appears inside the game view.'
    ],
    edge: [
      'Download <code>wotan-khan-chromium.zip</code> and extract it to a permanent folder.',
      'Open <code>edge://extensions</code> in a new tab.',
      'Turn on <strong>Developer mode</strong> in the left sidebar.',
      'Click <strong>Load unpacked</strong> and pick the extracted folder.',
      'Reload <code>https://nfsu2.xyz/</code> and press <strong>REC</strong> when rolling.'
    ],
    opera: [
      'Download <code>wotan-khan-chromium.zip</code> and extract it to a permanent folder.',
      'Open <code>opera://extensions</code> in Opera or Opera GX.',
      'Toggle <strong>Developer mode</strong> (top right).',
      'Click <strong>Load unpacked</strong> and select the extracted folder.',
      'Reload <code>https://nfsu2.xyz/</code> — HUD &amp; CSV recorder activate automatically.'
    ],
    firefox: [
      'Download <code>wotan-khan-firefox.zip</code> (uses Gecko Manifest V3 ID <code>khan-recorder@wotanrace.org</code>).',
      'Open <code>about:debugging#/runtime/this-firefox</code>.',
      'Click <strong>Load Temporary Add-on…</strong> and select the downloaded <code>.zip</code> (or extracted <code>manifest.json</code>).',
      'Grant access to <code>nfsu2.xyz</code> if prompted and reload the game tab.',
      'Press <strong>REC</strong>, download the <code>.csv</code>, and drop it right below on this page.'
    ]
  };

  function renderInstall(browserKey) {
    const box = document.getElementById('khpInstallBox');
    if (!box) return;
    const steps = INSTALL_GUIDES[browserKey] || INSTALL_GUIDES.chrome;
    box.innerHTML = `<ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
    document.querySelectorAll('[data-browser]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.browser === browserKey);
    });
  }
  document.querySelectorAll('[data-browser]').forEach(btn => {
    btn.addEventListener('click', () => renderInstall(btn.dataset.browser));
  });
  renderInstall('chrome');

  // --- CSV Parser & Multi-Run Analyzer ---
  let runs = []; // { id, name, color, samples, meta }
  let mapMode = 'speed';
  let scrubDist = null;

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parseCsvText(text, fileName) {
    const raw = String(text || '').replace(/^\uFEFF/, '');
    const lines = raw.split(/\r?\n/).filter(l => l.length > 0);
    if (lines.length < 2) return null;
    const headers = lines[0].split(',').map(h => h.trim());
    const idx = {};
    headers.forEach((h, i) => { idx[h] = i; });
    const num = (cols, k, fb) => {
      const i = idx[k];
      if (i == null || cols[i] === '' || cols[i] == null) return fb;
      const n = Number(cols[i]);
      return Number.isFinite(n) ? n : fb;
    };
    const str = (cols, k) => (idx[k] == null || cols[idx[k]] == null) ? '' : cols[idx[k]].trim();

    const samples = [];
    let t0 = null, d0 = null, dAcc = 0, prevX = null, prevY = null;
    let carModel = '', trackName = '', maxSpeed = 0, maxAxG = 0, maxBkG = 0, maxLatG = 0;
    let thrSum = 0, brkN = 0, nosN = 0, shifts = 0, impacts = 0, resets = 0;
    let pSU = null, pSD = null, pIM = null, pRS = null;

    for (let r = 1; r < lines.length; r++) {
      const c = lines[r].split(',');
      const t = num(c, 'time', NaN);
      const spdMs = num(c, 'speed', 0);
      const spdKmh = Math.abs(spdMs) * 3.6;
      const x = num(c, 'pos.0', NaN);
      const y = num(c, 'pos.1', NaN);
      const dRaw = num(c, 'distance', NaN);
      if (t0 === null && Number.isFinite(t)) t0 = t;
      if (d0 === null && Number.isFinite(dRaw)) d0 = dRaw;
      let dist = 0;
      if (Number.isFinite(dRaw) && d0 !== null) dist = Math.max(0, dRaw - d0);
      else if (prevX !== null && Number.isFinite(x) && Number.isFinite(y)) { dAcc += Math.hypot(x - prevX, y - prevY); dist = dAcc; }
      if (Number.isFinite(x)) prevX = x;
      if (Number.isFinite(y)) prevY = y;

      const ax = num(c, 'accel.0', 0);
      const ay = num(c, 'accel.1', 0);
      const gX = ax / 9.80665;
      const gY = ay / 9.80665;
      const throttle = Math.max(0, Math.min(1, num(c, 'throttle', 0)));
      const brake = Math.max(0, Math.min(1, num(c, 'brake', 0)));
      const nitrous = Math.max(0, num(c, 'nitrous', 0));
      const nitrousOn = num(c, 'nitrousOn', 0) > 0;
      const gear = num(c, 'gear', 0);
      const rpm = num(c, 'rpm', 0);
      const steerDeg = num(c, 'steerAngle', 0) * (180 / Math.PI);
      const slipDeg = num(c, 'slipAngle', 0) * (180 / Math.PI);

      if (!carModel) carModel = str(c, 'carModel');
      if (!trackName) trackName = str(c, 'race.name') || str(c, 'district') || str(c, 'map');
      if (spdKmh > maxSpeed) maxSpeed = spdKmh;
      if (gX > maxAxG) maxAxG = gX;
      if (-gX > maxBkG) maxBkG = -gX;
      if (Math.abs(gY) > maxLatG) maxLatG = Math.abs(gY);
      thrSum += throttle;
      if (brake > 0.15) brkN++;
      if (nitrousOn) nosN++;

      const su = num(c, 'events.shiftsUp', NaN), sd = num(c, 'events.shiftsDown', NaN);
      const im = num(c, 'events.impacts', NaN), rs = num(c, 'events.resets', NaN);
      if (Number.isFinite(su)) { if (pSU !== null && su > pSU) shifts += su - pSU; pSU = su; }
      if (Number.isFinite(sd)) { if (pSD !== null && sd > pSD) shifts += sd - pSD; pSD = sd; }
      if (Number.isFinite(im)) { if (pIM !== null && im > pIM) impacts += im - pIM; pIM = im; }
      if (Number.isFinite(rs)) { if (pRS !== null && rs > pRS) resets += rs - pRS; pRS = rs; }

      samples.push({
        t: Number.isFinite(t) && t0 !== null ? Math.max(0, t - t0) : (r - 1) / 60,
        dist, speedKmh: spdKmh, x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0,
        gX, gY, throttle, brake, nitrous, nitrousOn, gear, rpm, steerDeg, slipDeg
      });
    }
    if (!samples.length) return null;
    const n = samples.length;
    const dur = Math.max(0, samples[n - 1].t - samples[0].t);
    const distM = samples[n - 1].dist;
    const avgSpd = samples.reduce((s, p) => s + p.speedKmh, 0) / n;
    return {
      id: 'run_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: String(fileName || 'run.csv').replace(/\.csv$/i, ''),
      color: RUN_COLORS[runs.length % RUN_COLORS.length],
      samples,
      meta: {
        carModel: carModel || 'Car',
        trackName: trackName || 'Bayview',
        rows: n,
        durationSec: dur,
        distanceM: distM,
        avgHz: dur > 0.1 ? n / dur : 0,
        avgSpeedKmh: avgSpd,
        maxSpeedKmh: maxSpeed,
        maxAccelG: maxAxG,
        maxBrakeG: maxBkG,
        maxLatG: maxLatG,
        throttlePct: (thrSum / n) * 100,
        brakePct: (brkN / n) * 100,
        nitroPct: (nosN / n) * 100,
        shifts, impacts, resets
      }
    };
  }

  function heatColor(mode, s, maxSpd) {
    if (mode === 'brake') {
      const v = Math.min(1, s.brake);
      return v < 0.08 ? 'rgba(90,104,128,.55)' : `rgb(${Math.round(160 + 95 * v)}, ${Math.round(80 * (1 - v))}, ${Math.round(60 * (1 - v))})`;
    }
    if (mode === 'nitro') {
      return s.nitrousOn ? '#38bdf8' : 'rgba(90,104,128,.45)';
    }
    if (mode === 'throttle') {
      const v = Math.min(1, s.throttle);
      return `rgb(${Math.round(230 * (1 - v))}, ${Math.round(70 + 185 * v)}, ${Math.round(60 + 70 * v)})`;
    }
    if (mode === 'slip') {
      const v = Math.min(1, Math.abs(s.slipDeg) / 28);
      return `rgb(${Math.round(60 + 195 * v)}, ${Math.round(180 * (1 - v * 0.72))}, ${Math.round(240 - 150 * v)})`;
    }
    // Speed gradient: blue -> cyan -> green -> gold -> crimson
    const v = Math.max(0, Math.min(1, s.speedKmh / Math.max(120, maxSpd)));
    if (v < 0.33) { const t = v / 0.33; return `rgb(${Math.round(30 * (1 - t))},${Math.round(90 + 140 * t)},${Math.round(245)})`; }
    if (v < 0.66) { const t = (v - 0.33) / 0.33; return `rgb(${Math.round(255 * t)},${Math.round(230)},${Math.round(245 * (1 - t))})`; }
    const t = (v - 0.66) / 0.34;
    return `rgb(255,${Math.round(230 * (1 - t * 0.85))},${Math.round(45 * (1 - t))})`;
  }

  function updateLegend() {
    const bar = document.getElementById('khpLegBar');
    const lMin = document.getElementById('khpLegMin');
    const lMax = document.getElementById('khpLegMax');
    if (!bar) return;
    if (mapMode === 'brake') {
      bar.style.background = 'linear-gradient(90deg,#5a6880,#f97316,#ff2b3d)';
      lMin.textContent = '0% BRK'; lMax.textContent = '100% BRK';
    } else if (mapMode === 'nitro') {
      bar.style.background = 'linear-gradient(90deg,#3b4557,#38bdf8)';
      lMin.textContent = 'OFF'; lMax.textContent = 'NOS BURN';
    } else if (mapMode === 'throttle') {
      bar.style.background = 'linear-gradient(90deg,#e6463c,#facc15,#4dff88)';
      lMin.textContent = '0% THR'; lMax.textContent = '100% THR';
    } else if (mapMode === 'slip') {
      bar.style.background = 'linear-gradient(90deg,#3cb4f0,#facc15,#ff325a)';
      lMin.textContent = '0° SLIP'; lMax.textContent = '28°+ DRIFT';
    } else {
      bar.style.background = 'linear-gradient(90deg,#1e5af5,#00e6f5,#4dff88,#facc15,#ff2b3d)';
      lMin.textContent = 'SLOW'; lMax.textContent = 'TOP SPEED';
    }
  }

  function findSampleAtDist(run, dist) {
    const arr = run.samples;
    if (!arr.length) return null;
    let lo = 0, hi = arr.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid].dist < dist) lo = mid + 1; else hi = mid;
    }
    return arr[lo];
  }

  let mapTransform = null;

  function drawMap() {
    const canvas = document.getElementById('khpMapCanvas');
    if (!canvas || !runs.length) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let maxSpd = 120;
    runs.forEach(run => {
      if (run.meta.maxSpeedKmh > maxSpd) maxSpd = run.meta.maxSpeedKmh;
      for (let i = 0; i < run.samples.length; i += Math.max(1, Math.floor(run.samples.length / 2500))) {
        const s = run.samples[i];
        if (s.x < minX) minX = s.x; if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y; if (s.y > maxY) maxY = s.y;
      }
    });
    const pad = 44;
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const offX = (w - spanX * scale) / 2;
    const offY = (h - spanY * scale) / 2;
    const tx = x => offX + (x - minX) * scale;
    const ty = y => h - (offY + (y - minY) * scale);
    mapTransform = { tx, ty };

    // Faint grid
    ctx.strokeStyle = 'rgba(255,255,255,.04)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (let gy = 0; gy < h; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    // Draw comparison runs faintly, primary run as full heatmap
    runs.slice(1).forEach(run => {
      ctx.strokeStyle = run.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 4;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(run.samples.length / 1800));
      for (let i = 0; i < run.samples.length; i += step) {
        const p = run.samples[i];
        if (i === 0) ctx.moveTo(tx(p.x), ty(p.y)); else ctx.lineTo(tx(p.x), ty(p.y));
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    const primary = runs[0];
    const step = Math.max(1, Math.floor(primary.samples.length / 2400));
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    for (let i = step; i < primary.samples.length; i += step) {
      const a = primary.samples[i - step];
      const b = primary.samples[i];
      ctx.strokeStyle = heatColor(mapMode, b, maxSpd);
      ctx.beginPath();
      ctx.moveTo(tx(a.x), ty(a.y));
      ctx.lineTo(tx(b.x), ty(b.y));
      ctx.stroke();
    }

    // Start marker
    const s0 = primary.samples[0];
    ctx.fillStyle = '#4dff88';
    ctx.beginPath(); ctx.arc(tx(s0.x), ty(s0.y), 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#07120c'; ctx.font = 'bold 10px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('S', tx(s0.x), ty(s0.y) + 3.5);

    // Scrub marker
    if (scrubDist !== null) {
      runs.forEach(run => {
        const sp = findSampleAtDist(run, scrubDist);
        if (!sp) return;
        ctx.fillStyle = run.color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tx(sp.x), ty(sp.y), 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
    updateLegend();
  }

  function drawLineChart(canvasId, seriesDefs, yMin, yMax, yFmt) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !runs.length) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const padL = 56, padR = 16, padT = 16, padB = 26;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    const maxDist = Math.max(100, ...runs.map(r => r.meta.distanceM));

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.fillStyle = '#7e8ba3';
    ctx.font = 'bold 18px Exo 2, sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const f = i / 4;
      const y = padT + plotH * (1 - f);
      const v = yMin + (yMax - yMin) * f;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(yFmt ? yFmt(v) : v.toFixed(0), padL - 7, y + 6);
    }
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const d = (maxDist * i) / 5;
      const x = padL + (plotW * i) / 5;
      ctx.fillText((d / 1000).toFixed(2) + 'k', x, h - 6);
    }

    seriesDefs.forEach(sd => {
      const run = sd.run;
      const step = Math.max(1, Math.floor(run.samples.length / 900));
      ctx.strokeStyle = sd.color;
      ctx.lineWidth = sd.width || 2.5;
      ctx.beginPath();
      for (let i = 0; i < run.samples.length; i += step) {
        const s = run.samples[i];
        const x = padL + (s.dist / maxDist) * plotW;
        const val = Math.max(yMin, Math.min(yMax, sd.get(s)));
        const y = padT + plotH * (1 - (val - yMin) / Math.max(0.001, yMax - yMin));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    if (scrubDist !== null) {
      const sx = padL + Math.max(0, Math.min(1, scrubDist / maxDist)) * plotW;
      ctx.strokeStyle = 'rgba(255,216,117,.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, padT); ctx.lineTo(sx, h - padB); ctx.stroke();
    }
  }

  function renderAllCharts() {
    if (!runs.length) return;
    drawMap();
    const maxSpd = Math.ceil(Math.max(140, ...runs.map(r => r.meta.maxSpeedKmh)) / 20) * 20;
    drawLineChart('khpChartSpeed', runs.map(r => ({ run: r, color: r.color, width: 3, get: s => s.speedKmh })), 0, maxSpd);
    const p = runs[0];
    drawLineChart('khpChartPedals', [
      { run: p, color: '#4dff88', width: 2.5, get: s => s.throttle * 100 },
      { run: p, color: '#ff4757', width: 2.5, get: s => s.brake * 100 },
      { run: p, color: '#38bdf8', width: 2.5, get: s => s.nitrousOn ? 100 : 0 }
    ], 0, 100, v => v.toFixed(0) + '%');
    drawLineChart('khpChartG', [
      { run: p, color: '#ffd875', width: 2.5, get: s => s.gX },
      { run: p, color: '#38bdf8', width: 2.2, get: s => s.gY }
    ], -2.5, 2.5, v => v.toFixed(1));
    drawLineChart('khpChartAngles', [
      { run: p, color: '#c084fc', width: 2.4, get: s => s.steerDeg },
      { run: p, color: '#fb923c', width: 2.4, get: s => s.slipDeg }
    ], -40, 40, v => v.toFixed(0) + '°');

    const ro = document.getElementById('khpScrubReadout');
    if (ro && scrubDist !== null) {
      const sp = findSampleAtDist(runs[0], scrubDist);
      if (sp) {
        ro.innerHTML = `<span>DIST: <b>${sp.dist.toFixed(0)}m</b></span><span>TIME: <b>${sp.t.toFixed(2)}s</b></span><span>SPD: <b>${sp.speedKmh.toFixed(1)} km/h</b></span><span>GEAR: <b>${sp.gear === -1 ? 'R' : sp.gear === 0 ? 'N' : sp.gear}</b></span><span>THR: <b>${Math.round(sp.throttle * 100)}%</b></span><span>BRK: <b>${Math.round(sp.brake * 100)}%</b></span><span>NOS: <b>${sp.nitrousOn ? 'ON' : 'OFF'}</b></span><span>STR: <b>${sp.steerDeg.toFixed(1)}°</b></span><span>SLP: <b>${sp.slipDeg.toFixed(1)}°</b></span>`;
      }
    }
  }

  function renderDashboard() {
    const body = document.getElementById('khpAnalyzerBody');
    const expBtn = document.getElementById('khpExportJson');
    const clrBtn = document.getElementById('khpClearRuns');
    const has = runs.length > 0;
    body.classList.toggle('is-empty', !has);
    expBtn.disabled = !has;
    clrBtn.disabled = !has;
    if (!has) return;

    const runBar = document.getElementById('khpRunBar');
    runBar.innerHTML = runs.map(r => `<span class="khp-run-chip"><i style="background:${r.color}"></i><b>${esc(r.name)}</b> <small style="color:#94a3b8">${esc(r.meta.carModel)}</small><button type="button" data-rm-run="${esc(r.id)}" title="Remove">×</button></span>`).join('');
    runBar.querySelectorAll('[data-rm-run]').forEach(btn => {
      btn.addEventListener('click', () => {
        runs = runs.filter(x => x.id !== btn.dataset.rmRun);
        scrubDist = null;
        renderDashboard();
      });
    });

    const m = runs[0].meta;
    document.getElementById('khpKpis').innerHTML = [
      ['DURATION', m.durationSec.toFixed(2) + 's'],
      ['DISTANCE', (m.distanceM / 1000).toFixed(2) + ' km'],
      ['TOP SPEED', m.maxSpeedKmh.toFixed(1) + ' km/h'],
      ['AVG SPEED', m.avgSpeedKmh.toFixed(1) + ' km/h'],
      ['PEAK BRAKE', m.maxBrakeG.toFixed(2) + ' G'],
      ['PEAK LAT', m.maxLatG.toFixed(2) + ' G']
    ].map(([k, v]) => `<div class="khp-kpi"><span>${k}</span><strong>${v}</strong></div>`).join('');

    document.getElementById('khpSummaryTable').innerHTML = `
      <thead><tr><th>RUN</th><th>CAR</th><th>SAMPLES</th><th>DURATION</th><th>DIST</th><th>AVG KM/H</th><th>MAX KM/H</th><th>THR %</th><th>BRK %</th><th>NOS %</th><th>SHIFTS</th><th>IMPACTS</th></tr></thead>
      <tbody>${runs.map(r => `<tr>
        <td><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${r.color};margin-right:6px;"></i>${esc(r.name)}</td>
        <td>${esc(r.meta.carModel)}</td>
        <td>${r.meta.rows.toLocaleString()}</td>
        <td>${r.meta.durationSec.toFixed(2)}s</td>
        <td>${r.meta.distanceM.toFixed(0)}m</td>
        <td>${r.meta.avgSpeedKmh.toFixed(1)}</td>
        <td>${r.meta.maxSpeedKmh.toFixed(1)}</td>
        <td>${r.meta.throttlePct.toFixed(0)}%</td>
        <td>${r.meta.brakePct.toFixed(0)}%</td>
        <td>${r.meta.nitroPct.toFixed(0)}%</td>
        <td>${r.meta.shifts}</td>
        <td>${r.meta.impacts}</td>
      </tr>`).join('')}</tbody>`;

    // 500m sector splits
    const maxDist = Math.max(...runs.map(r => r.meta.distanceM));
    const sectors = Math.max(1, Math.min(20, Math.floor(maxDist / 500)));
    const sHead = `<thead><tr><th>SECTOR</th>${runs.map(r => `<th>${esc(r.name)}</th>`).join('')}${runs.length > 1 ? '<th>DELTA</th>' : ''}</tr></thead>`;
    let sBody = '';
    for (let s = 0; s < sectors; s++) {
      const dA = s * 500, dB = (s + 1) * 500;
      const times = runs.map(r => {
        if (r.meta.distanceM < dB) return null;
        const a = findSampleAtDist(r, dA), b = findSampleAtDist(r, dB);
        return (a && b) ? Math.max(0, b.t - a.t) : null;
      });
      const valid = times.filter(x => x !== null);
      const best = valid.length ? Math.min(...valid) : null;
      let deltaCell = '';
      if (runs.length > 1) {
        if (times[0] !== null && times[1] !== null) {
          const diff = times[0] - times[1];
          deltaCell = `<td class="${diff <= 0 ? 'khp-delta-good' : 'khp-delta-bad'}">${diff <= 0 ? '' : '+'}${diff.toFixed(3)}s</td>`;
        } else deltaCell = '<td>—</td>';
      }
      sBody += `<tr><td>${dA}–${dB}m</td>${times.map(t => `<td class="${t !== null && best !== null && runs.length > 1 && Math.abs(t - best) < 0.0005 ? 'khp-delta-good' : ''}">${t !== null ? t.toFixed(3) + 's' : '—'}</td>`).join('')}${deltaCell}</tr>`;
    }
    document.getElementById('khpSectorTable').innerHTML = sHead + `<tbody>${sBody}</tbody>`;
    renderAllCharts();
  }

  function handleFiles(fileList) {
    Array.from(fileList || []).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseCsvText(String(reader.result || ''), file.name);
        if (parsed) {
          runs.push(parsed);
          renderDashboard();
        }
      };
      reader.readAsText(file);
    });
  }

  function loadDemoRun() {
    const rows = ['time,distance,speed,pos.0,pos.1,accel.0,accel.1,throttle,brake,nitrous,nitrousOn,gear,rpm,steerAngle,slipAngle,carModel,map'];
    let x = 0, y = 0, dist = 0, heading = 0;
    for (let i = 0; i <= 1800; i++) {
      const t = i / 60;
      const curve = Math.sin(i / 170) * 0.012 + Math.cos(i / 310) * 0.007;
      const corner = Math.abs(curve) > 0.012;
      const spdMs = corner ? 42 + 12 * Math.cos(i / 60) : 64 + 14 * Math.sin(i / 130);
      const nos = (!corner && i > 300 && i < 520) || (i > 1250 && i < 1460) ? 1 : 0;
      const brk = corner ? Math.min(1, (Math.abs(curve) - 0.01) * 90) : 0;
      const thr = brk > 0.2 ? 0.1 : 1;
      const ax = nos ? 9.2 : (brk > 0.2 ? -13.5 * brk : 4.2);
      const ay = curve * spdMs * spdMs * 0.9;
      heading += curve;
      x += Math.cos(heading) * spdMs / 60;
      y += Math.sin(heading) * spdMs / 60;
      dist += spdMs / 60;
      const slip = curve * 18;
      const gear = Math.max(1, Math.min(6, Math.floor(spdMs / 13)));
      rows.push(`${t.toFixed(3)},${dist.toFixed(2)},${spdMs.toFixed(2)},${x.toFixed(2)},${y.toFixed(2)},${ax.toFixed(2)},${ay.toFixed(2)},${thr.toFixed(2)},${brk.toFixed(2)},${(1.8 - i / 1200).toFixed(2)},${nos},${gear},${(5200 + (i % 150) * 18)},${(curve * 14).toFixed(3)},${slip.toFixed(3)},350Z,bayview`);
    }
    const demo = parseCsvText(rows.join('\n'), 'DEMO_bayview_350z.csv');
    if (demo) { runs = [demo]; scrubDist = null; renderDashboard(); }
  }

  // Events
  const drop = document.getElementById('khpDropzone');
  const fileInp = document.getElementById('khpFileInput');
  drop.addEventListener('dragover', ev => { ev.preventDefault(); drop.classList.add('is-drag'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-drag'));
  drop.addEventListener('drop', ev => { ev.preventDefault(); drop.classList.remove('is-drag'); handleFiles(ev.dataTransfer.files); });
  fileInp.addEventListener('change', () => { handleFiles(fileInp.files); fileInp.value = ''; });
  document.getElementById('khpDemoBtn').addEventListener('click', loadDemoRun);
  document.getElementById('khpClearRuns').addEventListener('click', () => { runs = []; scrubDist = null; renderDashboard(); });
  document.getElementById('khpExportJson').addEventListener('click', () => {
    const summary = runs.map(r => ({ name: r.name, meta: r.meta }));
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), runs: summary }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'khan_telemetry_summary.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });

  document.querySelectorAll('#khpMapModes [data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      mapMode = btn.dataset.mode || 'speed';
      document.querySelectorAll('#khpMapModes [data-mode]').forEach(b => b.classList.toggle('is-active', b === btn));
      drawMap();
    });
  });

  // Synchronized scrubbing across all distance charts
  ['khpChartSpeed', 'khpChartPedals', 'khpChartG', 'khpChartAngles'].forEach(id => {
    const c = document.getElementById(id);
    if (!c) return;
    c.addEventListener('pointermove', ev => {
      if (!runs.length) return;
      const r = c.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * c.width;
      const frac = Math.max(0, Math.min(1, (px - 56) / (c.width - 72)));
      const maxDist = Math.max(100, ...runs.map(x => x.meta.distanceM));
      scrubDist = frac * maxDist;
      renderAllCharts();
    });
  });

  // Scrubbing directly on the track heatmap
  const mapCanvas = document.getElementById('khpMapCanvas');
  if (mapCanvas) {
    mapCanvas.addEventListener('pointermove', ev => {
      if (!runs.length || !mapTransform) return;
      const r = mapCanvas.getBoundingClientRect();
      const mx = ((ev.clientX - r.left) / r.width) * mapCanvas.width;
      const my = ((ev.clientY - r.top) / r.height) * mapCanvas.height;
      const arr = runs[0].samples;
      const step = Math.max(1, Math.floor(arr.length / 800));
      let bestDist = null, bestD2 = Infinity;
      for (let i = 0; i < arr.length; i += step) {
        const dx = mapTransform.tx(arr[i].x) - mx;
        const dy = mapTransform.ty(arr[i].y) - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) { bestD2 = d2; bestDist = arr[i].dist; }
      }
      if (bestDist !== null) { scrubDist = bestDist; renderAllCharts(); }
    });
  }
})();
