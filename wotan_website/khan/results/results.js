(function () {
  'use strict';

  const Core = window.WotanKhanCore;
  if (!Core) return;
  Core.mountKhanNav('../../');

  const RUN_COLORS = Core.RUN_COLORS;
  const esc = Core.esc;

  let allRuns = [];
  let runs = [];
  let mapMode = 'speed';
  let scrubDist = null;
  let mapTransform = null;

  function recolorActive() {
    runs.forEach((r, idx) => { r.color = RUN_COLORS[idx % RUN_COLORS.length]; });
  }

  function heatColor(mode, s, maxSpd) {
    if (mode === 'brake') {
      const v = Math.min(1, s.brake);
      return v < 0.08 ? 'rgba(90,104,128,.55)' : `rgb(${Math.round(160 + 95 * v)}, ${Math.round(80 * (1 - v))}, ${Math.round(60 * (1 - v))})`;
    }
    if (mode === 'nitro') return s.nitrousOn ? '#38bdf8' : 'rgba(90,104,128,.45)';
    if (mode === 'throttle') {
      const v = Math.min(1, s.throttle);
      return `rgb(${Math.round(230 * (1 - v))}, ${Math.round(70 + 185 * v)}, ${Math.round(60 + 70 * v)})`;
    }
    if (mode === 'slip') {
      const v = Math.min(1, Math.abs(s.slipDeg) / 28);
      return `rgb(${Math.round(60 + 195 * v)}, ${Math.round(180 * (1 - v * 0.72))}, ${Math.round(240 - 150 * v)})`;
    }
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
    if (mapMode === 'brake') { bar.style.background = 'linear-gradient(90deg,#5a6880,#f97316,#ff2b3d)'; lMin.textContent = '0% BRK'; lMax.textContent = '100% BRK'; }
    else if (mapMode === 'nitro') { bar.style.background = 'linear-gradient(90deg,#3b4557,#38bdf8)'; lMin.textContent = 'OFF'; lMax.textContent = 'NOS BURN'; }
    else if (mapMode === 'throttle') { bar.style.background = 'linear-gradient(90deg,#e6463c,#facc15,#4dff88)'; lMin.textContent = '0% THR'; lMax.textContent = '100% THR'; }
    else if (mapMode === 'slip') { bar.style.background = 'linear-gradient(90deg,#3cb4f0,#facc15,#ff325a)'; lMin.textContent = '0° SLIP'; lMax.textContent = '28°+ DRIFT'; }
    else { bar.style.background = 'linear-gradient(90deg,#1e5af5,#00e6f5,#4dff88,#facc15,#ff2b3d)'; lMin.textContent = 'SLOW'; lMax.textContent = 'TOP SPEED'; }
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

  function drawMap() {
    const canvas = document.getElementById('khpMapCanvas');
    if (!canvas || !runs.length) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxSpd = 120;
    runs.forEach(run => {
      if (run.meta.maxSpeedKmh > maxSpd) maxSpd = run.meta.maxSpeedKmh;
      const step = Math.max(1, Math.floor(run.samples.length / 2500));
      for (let i = 0; i < run.samples.length; i += step) {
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

    ctx.strokeStyle = 'rgba(255,255,255,.04)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (let gy = 0; gy < h; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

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
      ctx.beginPath(); ctx.moveTo(tx(a.x), ty(a.y)); ctx.lineTo(tx(b.x), ty(b.y)); ctx.stroke();
    }

    const s0 = primary.samples[0];
    ctx.fillStyle = '#4dff88';
    ctx.beginPath(); ctx.arc(tx(s0.x), ty(s0.y), 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#07120c'; ctx.font = 'bold 10px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('S', tx(s0.x), ty(s0.y) + 3.5);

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
    const empty = document.getElementById('khpEmptyState');
    const expBtn = document.getElementById('khpExportJson');
    const clrBtn = document.getElementById('khpClearRuns');
    const badge = document.getElementById('khpSavedCount');
    if (badge) badge.textContent = allRuns.length > 0 ? ` (${allRuns.length})` : '';

    const has = runs.length > 0;
    body.classList.toggle('is-empty', !has);
    empty.classList.toggle('is-hidden', has);
    expBtn.disabled = !has;
    clrBtn.disabled = allRuns.length === 0;
    if (!has) return;

    recolorActive();
    Core.setActiveRunIds(runs.map(r => r.id));

    const runBar = document.getElementById('khpRunBar');
    runBar.innerHTML = runs.map(r => `<span class="khp-run-chip"><i style="background:${r.color}"></i><b>${esc(r.name)}</b> <small style="color:#94a3b8">${esc(r.meta.carModel)}</small><button type="button" data-rm-run="${esc(r.id)}" title="Hide from comparison">×</button></span>`).join('');
    runBar.querySelectorAll('[data-rm-run]').forEach(btn => {
      btn.addEventListener('click', () => {
        runs = runs.filter(x => x.id !== btn.dataset.rmRun);
        scrubDist = null;
        renderDashboard();
      });
    });

    const otherWrap = document.getElementById('khpOtherVaultWrap');
    const otherChips = document.getElementById('khpOtherVaultChips');
    const activeSet = new Set(runs.map(r => r.id));
    const others = allRuns.filter(r => !activeSet.has(r.id));
    if (others.length > 0) {
      otherWrap.style.display = '';
      otherChips.innerHTML = others.map(r => `<button type="button" class="khp-mini-btn" data-add-run="${esc(r.id)}">+ ${esc(r.name)} (${esc(r.meta.carModel)})</button>`).join('');
      otherChips.querySelectorAll('[data-add-run]').forEach(btn => {
        btn.addEventListener('click', () => {
          const found = allRuns.find(x => x.id === btn.dataset.addRun);
          if (found) { runs.push(found); scrubDist = null; renderDashboard(); }
        });
      });
    } else {
      otherWrap.style.display = 'none';
    }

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

    const maxDist = Math.max(...runs.map(r => r.meta.distanceM));
    const sectors = Math.max(1, Math.min(20, Math.floor(maxDist / 500)));
    const sHead = `<thead><tr><th>SECTOR</th>${runs.map(r => `<th>${esc(r.name)}</th>`).join('')}${runs.length > 1 ? '<th>DELTA</th>' : ''}</tr></thead>`;
    let sBody = '';
    for (let s = 0; s < sectors; s++) {
      const dA = s * 500, dB = (s + 1) * 500;
      const times = runs.map(r => {
        const a = findSampleAtDist(r, dA), b = findSampleAtDist(r, dB);
        if (!a || !b || r.meta.distanceM < dB - 40) return null;
        return Math.max(0, b.t - a.t);
      });
      const valid = times.filter(t => t !== null);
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

  async function init() {
    allRuns = await Core.getAllRuns();
    const wanted = Core.getActiveRunIds();
    if (wanted.length) {
      runs = wanted.map(id => allRuns.find(r => r.id === id)).filter(Boolean);
    }
    if (!runs.length && allRuns.length) {
      runs = allRuns.slice(0, Math.min(2, allRuns.length));
    }
    renderDashboard();
  }

  document.getElementById('khpQuickDemoBtn').addEventListener('click', async () => {
    const r1 = Core.buildDemoRun(1), r2 = Core.buildDemoRun(2);
    if (!r1 || !r2) return;
    await Core.saveRuns([r1, r2]);
    allRuns = await Core.getAllRuns();
    runs = [r1, r2];
    scrubDist = null;
    renderDashboard();
  });

  document.getElementById('khpClearRuns').addEventListener('click', async () => {
    await Core.clearRuns();
    allRuns = [];
    runs = [];
    scrubDist = null;
    Core.setActiveRunIds([]);
    renderDashboard();
  });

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

  init();
})();
