(function (globalScope) {
  'use strict';

  const RUN_COLORS = ['#ffd875', '#38bdf8', '#ff4757', '#4dff88', '#c084fc', '#fb923c'];
  const DB_NAME = 'wotan_khan_portal_v1';
  const DB_VER = 1;
  const STORE = 'runs';
  const MAX_RUNS = 20;
  const SESSION_KEY = 'wotan_khan_active_runs_v1';

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function mountKhanNav(rootPrefix) {
    const mount = document.getElementById('khanNavMount');
    if (!mount || !window.WotanSiteNav || typeof window.WotanSiteNav.render !== 'function') return;
    mount.innerHTML = window.WotanSiteNav.render('khan', rootPrefix || '../');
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

  function parseCsvText(text, fileName, colorIdx) {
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
      else if (prevX !== null && Number.isFinite(x) && Number.isFinite(y)) {
        dAcc += Math.hypot(x - prevX, y - prevY);
        dist = dAcc;
      }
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
        dist,
        speedKmh: spdKmh,
        x: Number.isFinite(x) ? x : 0,
        y: Number.isFinite(y) ? y : 0,
        gX,
        gY,
        throttle,
        brake,
        nitrous,
        nitrousOn,
        gear,
        rpm,
        steerDeg,
        slipDeg
      });
    }
    if (!samples.length) return null;
    const n = samples.length;
    const dur = Math.max(0, samples[n - 1].t - samples[0].t);
    const distM = samples[n - 1].dist;
    const avgSpd = samples.reduce((s, p) => s + p.speedKmh, 0) / n;
    const now = Date.now();
    return {
      id: 'run_' + now + '_' + Math.random().toString(36).slice(2, 7),
      name: String(fileName || 'run.csv').replace(/\.csv$/i, ''),
      color: RUN_COLORS[(colorIdx || 0) % RUN_COLORS.length],
      createdAt: now,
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
        shifts,
        impacts,
        resets
      }
    };
  }

  function buildDemoRun(variant) {
    const isAlt = variant === 2;
    const rows = ['time,distance,speed,pos.0,pos.1,accel.0,accel.1,throttle,brake,nitrous,nitrousOn,gear,rpm,steerAngle,slipAngle,carModel,map'];
    let x = 0, y = 0, dist = 0, heading = 0;
    const speedScale = isAlt ? 0.96 : 1.0;
    for (let i = 0; i <= 1800; i++) {
      const t = i / 60;
      const curve = Math.sin(i / 170) * 0.012 + Math.cos(i / 310) * 0.007;
      const corner = Math.abs(curve) > 0.012;
      const spdMs = (corner ? 42 + 12 * Math.cos(i / 60) : 64 + 14 * Math.sin(i / 130)) * speedScale;
      const nos = (!corner && i > 300 && i < (isAlt ? 470 : 520)) || (i > 1250 && i < (isAlt ? 1420 : 1460)) ? 1 : 0;
      const brk = corner ? Math.min(1, (Math.abs(curve) - 0.01) * (isAlt ? 96 : 90)) : 0;
      const thr = brk > 0.2 ? 0.1 : 1;
      const ax = nos ? 9.2 : (brk > 0.2 ? -13.5 * brk : 4.2);
      const ay = curve * spdMs * spdMs * 0.9;
      heading += curve;
      x += Math.cos(heading) * spdMs / 60;
      y += Math.sin(heading) * spdMs / 60;
      dist += spdMs / 60;
      const slip = curve * (isAlt ? 20 : 18);
      const gear = Math.max(1, Math.min(6, Math.floor(spdMs / 13)));
      rows.push(`${t.toFixed(3)},${dist.toFixed(2)},${spdMs.toFixed(2)},${x.toFixed(2)},${y.toFixed(2)},${ax.toFixed(2)},${ay.toFixed(2)},${thr.toFixed(2)},${brk.toFixed(2)},${(1.8 - i / 1200).toFixed(2)},${nos},${gear},${(5200 + (i % 150) * 18)},${(curve * 14).toFixed(3)},${slip.toFixed(3)},${isAlt ? 'Skyline_R34' : '350Z'},bayview`);
    }
    return parseCsvText(rows.join('\n'), isAlt ? 'DEMO_bayview_r34.csv' : 'DEMO_bayview_350z.csv', isAlt ? 1 : 0);
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!globalScope.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      const req = globalScope.indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const st = db.createObjectStore(STORE, { keyPath: 'id' });
          st.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('DB open failed'));
    });
  }

  async function saveRuns(list) {
    const arr = (list || []).filter(Boolean);
    if (!arr.length) return [];
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      arr.forEach(item => st.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('DB save failed'));
    });
    const meta = await listRunsMeta();
    if (meta.length > MAX_RUNS) {
      const drop = meta.slice(MAX_RUNS);
      await new Promise(resolve => {
        const tx = db.transaction(STORE, 'readwrite');
        const st = tx.objectStore(STORE);
        drop.forEach(d => st.delete(d.id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    return arr.map(r => r.id);
  }

  async function listRunsMeta() {
    try {
      const db = await openDb();
      return await new Promise(resolve => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          const rows = (req.result || []).map(item => ({
            id: item.id,
            name: item.name,
            color: item.color || RUN_COLORS[0],
            createdAt: Number(item.createdAt || 0),
            meta: item.meta || {}
          }));
          rows.sort((a, b) => b.createdAt - a.createdAt);
          resolve(rows);
        };
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function getAllRuns() {
    try {
      const db = await openDb();
      return await new Promise(resolve => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          rows.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
          resolve(rows);
        };
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function deleteRun(id) {
    try {
      const db = await openDb();
      return await new Promise(resolve => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {
      return false;
    }
  }

  async function clearRuns() {
    try {
      const db = await openDb();
      return await new Promise(resolve => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {
      return false;
    }
  }

  function setActiveRunIds(ids) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify((ids || []).filter(Boolean)));
    } catch (_) {}
  }

  function getActiveRunIds() {
    try {
      const raw = new URLSearchParams(window.location.search).get('runs');
      if (raw) {
        const parsed = raw.split(',').map(s => s.trim()).filter(Boolean);
        if (parsed.length) return parsed;
      }
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function resultsHref(base, ids) {
    const clean = (ids || []).filter(Boolean);
    return base + (clean.length ? '?runs=' + encodeURIComponent(clean.join(',')) : '');
  }

  globalScope.WotanKhanCore = {
    RUN_COLORS,
    esc,
    mountKhanNav,
    parseCsvText,
    buildDemoRun,
    saveRuns,
    listRunsMeta,
    getAllRuns,
    deleteRun,
    clearRuns,
    setActiveRunIds,
    getActiveRunIds,
    resultsHref
  };
})(window);
