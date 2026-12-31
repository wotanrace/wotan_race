/* WOTAN RACE // Shared DOOM 777 Probability & ETA Simulation Engine */
(function () {
  'use strict';

  const TRIGGER_WINS = 777;
  const CYCLE_RACES = 10000;
  const OVERALL_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const CURRENT_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/current.json';
  const ARCHIVE_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/archive.json';

  // Shared archive loader (bvsmooth1): archive.json is ~7.6 MB and was
  // fetched + parsed once by Bayview Live and again by the doomsday
  // clock on the same page load. One in-flight promise and one parsed
  // copy now serve every caller. A settled copy younger than 120s is
  // reused (the clock's old cache bucket); after that the next caller
  // refetches, so a long-lived tab still picks up new history. A
  // partial/invalid payload never replaces the last good copy, and a
  // failed load clears the promise so the next caller can retry.
  // vital1: archive is NOT first-load vital (overall/current/last-winner
  // paint table, last winner and the DOOM banner). Non-urgent callers
  // wait for idle; popup/history/doom demand passes {urgent:true}.
  // Fetch+JSON.parse run in a Worker and races return in 400-race
  // chunks, so the 7.9 MB parse never becomes one main-thread long
  // task. Reuse/bucket 300s = raw.githubusercontent max-age. A partial
  // or shrunk copy never replaces the last good one.
  const ARCHIVE_REUSE_MS = 300000;
  let _archivePromise = null;
  let _archiveValue = null;
  let _archiveFetchedAt = 0;
  let _archiveIdleRelease = null;
  function archiveIdleWait() {
    return new Promise(resolve => {
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        if (_archiveIdleRelease === go) _archiveIdleRelease = null;
        resolve();
      };
      // Shared release: an urgent caller resolves this wait at once
      // instead of inheriting the idle queue (popup/DOOM demand).
      _archiveIdleRelease = go;
      if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 10000 });
      else setTimeout(go, 1500);
    });
  }
  function releaseArchiveIdle() {
    if (_archiveIdleRelease) _archiveIdleRelease();
  }
  function fetchArchiveInWorker(url) {
    return new Promise((resolve, reject) => {
      let worker;
      try {
        const code = 'onmessage=async e=>{try{const r=await fetch(e.data,{cache:"default"});' +
          'if(!r.ok)throw new Error(r.status);const j=await r.json();' +
          'if(!j||j.v!==2||!Array.isArray(j.r)||!j.r.length)throw new Error("shape");' +
          'postMessage({t:"meta",v:j.v,d:j.d,updatedAt:j.updatedAt,total:j.r.length});' +
          'for(let i=0;i<j.r.length;i+=400)postMessage({t:"chunk",r:j.r.slice(i,i+400)});' +
          'postMessage({t:"done"});}catch(err){postMessage({t:"err",m:String(err&&err.message||err)});}};';
        worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      } catch (e) { reject(e); return; }
      let meta = null; const races = [];
      const fail = e => { try { worker.terminate(); } catch (_) {} reject(e); };
      worker.onerror = e => fail(e);
      worker.onmessage = e => {
        const m = e.data || {};
        if (m.t === 'meta') meta = m;
        else if (m.t === 'chunk' && Array.isArray(m.r)) { for (const r of m.r) races.push(r); }
        else if (m.t === 'done') {
          try { worker.terminate(); } catch (_) {}
          if (!meta || races.length !== meta.total) { reject(new Error('partial')); return; }
          resolve({ v: meta.v, d: meta.d, r: races, updatedAt: meta.updatedAt });
        } else if (m.t === 'err') fail(new Error(m.m || 'worker'));
      };
      worker.postMessage(url);
    });
  }
  function loadSharedArchive(opts) {
    const urgent = !!(opts && opts.urgent);
    if (_archivePromise) {
      if (urgent) releaseArchiveIdle();
      return _archivePromise;
    }
    if (_archiveValue && Date.now() - _archiveFetchedAt < ARCHIVE_REUSE_MS) {
      return Promise.resolve(_archiveValue);
    }
    _archivePromise = (async () => {
      if (!urgent && !_archiveValue) await archiveIdleWait();
      const url = ARCHIVE_URL + '?_=' + Math.floor(Date.now() / 300000);
      let json = null;
      try { json = await fetchArchiveInWorker(url); }
      catch (_) {
        try { const r = await fetch(url, { cache: 'default' }); json = r.ok ? await r.json() : null; }
        catch (__) { json = null; }
      }
      _archivePromise = null;
      if (json && json.v === 2 && Array.isArray(json.r) && json.r.length &&
          (!_archiveValue || json.r.length >= _archiveValue.r.length)) {
        _archiveValue = json;
        _archiveFetchedAt = Date.now();
      }
      return _archiveValue;
    })();
    return _archivePromise;
  }
  function peekSharedArchive() {
    return _archiveValue;
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function logGamma(z) {
    const p = [
      676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    const x = z - 1;
    let a = 0.99999999999980993;
    const t = x + 7.5;
    for (let i = 0; i < p.length; i++) a += p[i] / (x + i + 1);
    return 0.9189385332046727 + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  function exactBinomialTail(n, k, p) {
    if (k <= 0) return 1;
    if (k > n || p <= 0) return 0;
    if (p >= 1) return 1;
    const lp = Math.log(p);
    const lq = Math.log(1 - p);
    const ln = logGamma(n + 1);
    let maxLog = -Infinity;
    const logs = new Float64Array(n - k + 1);
    for (let j = k; j <= n; j++) {
      const lv = ln - logGamma(j + 1) - logGamma(n - j + 1) + j * lp + (n - j) * lq;
      logs[j - k] = lv;
      if (lv > maxLog) maxLog = lv;
    }
    let sum = 0;
    for (let i = 0; i < logs.length; i++) sum += Math.exp(logs[i] - maxLog);
    return Math.min(1, Math.max(0, Math.exp(maxLog) * sum));
  }

  function sampleBinomial(n, pr, rng) {
    if (n <= 0 || pr <= 0) return 0;
    if (pr >= 1) return n;
    if (n <= 36) {
      let c = 0;
      for (let i = 0; i < n; i++) if (rng() < pr) c++;
      return c;
    }
    const mu = n * pr;
    if (mu < 10) {
      const L = Math.exp(-mu);
      let k = 0;
      let prod = 1;
      while (prod > L && k < n) {
        k++;
        prod *= rng();
      }
      return prod <= L ? Math.min(n, k - 1) : k;
    }
    const sd = Math.sqrt(mu * (1 - pr));
    const u1 = Math.max(1e-12, rng());
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rng());
    return Math.max(0, Math.min(n, Math.round(mu + sd * z)));
  }

  function normCdf(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989422804014327 * Math.exp(-0.5 * x * x);
    const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }

  function buildWinnersAndBlocks(ar, cu, ovTotal) {
    const winners = {};
    const allTs = [];
    if (ar && Array.isArray(ar.r) && Array.isArray(ar.d)) {
      for (let i = 0; i < ar.r.length; i++) {
        const rec = ar.r[i];
        if (!Array.isArray(rec)) continue;
        const rNum = Number(rec[0] || 0);
        const ts = Number(rec[2] || 0);
        const wIdx = rec[3];
        if (wIdx !== null && wIdx !== undefined && wIdx < ar.d.length) winners[rNum] = ar.d[wIdx];
        if (ts > 1e12) allTs.push(ts);
      }
    }
    let last20Pace = 0;
    if (cu && Array.isArray(cu.r) && Array.isArray(cu.d)) {
      const cuTs = [];
      for (let i = 0; i < cu.r.length; i++) {
        const rec = cu.r[i];
        if (!Array.isArray(rec)) continue;
        const rNum = Number(rec[0] || 0);
        const ts = Number(rec[2] || 0);
        const wIdx = rec[3];
        if (wIdx !== null && wIdx !== undefined && wIdx < cu.d.length) winners[rNum] = cu.d[wIdx];
        if (ts > 1e12) {
          allTs.push(ts);
          cuTs.push(ts);
        }
      }
      if (cuTs.length >= 2) {
        const maxT = Math.max(...cuTs);
        const minT = Math.min(...cuTs);
        const hrs = (maxT - minT) / 3600000;
        if (hrs > 0.05) last20Pace = (cuTs.length - 1) / hrs;
      }
    }
    const hasArchive = !!(ar && Array.isArray(ar.r) && ar.r.length > 50);
    const blkRanges = [];
    if (hasArchive && ovTotal > 0) {
      for (let b = 1; b <= ovTotal; b += 250) {
        const end = Math.min(b + 249, ovTotal);
        if (end - b + 1 >= 150) blkRanges.push([b, end]);
      }
    }
    return { winners, allTs, last20Pace, hasArchive, blkRanges };
  }

  function computeContenderStats(name, w, lastRace, totalRaces, cycElapsed, winners, blkRanges, hasArchive) {
    const baseElapsed = cycElapsed > 0 ? cycElapsed : Math.max(1, totalRaces);
    const cycRate = baseElapsed > 0 ? w / baseElapsed : 0;
    const gap = Math.max(0, totalRaces - (lastRace || totalRaces));
    let r1500 = cycRate;
    let r500 = cycRate;
    let sd = Math.max(0.015, Math.sqrt(Math.max(1e-5, cycRate * (1 - cycRate) * 0.065)));

    if (hasArchive && totalRaces > 0) {
      let c1500 = 0;
      let c500 = 0;
      const n1500 = Math.min(1500, totalRaces);
      const n500 = Math.min(500, totalRaces);
      for (let rN = Math.max(1, totalRaces - n1500 + 1); rN <= totalRaces; rN++) {
        if (winners[rN] === name) {
          c1500++;
          if (rN > totalRaces - n500) c500++;
        }
      }
      r1500 = c1500 / n1500;
      r500 = c500 / n500;
      if (blkRanges.length >= 2) {
        const rates = blkRanges.map(([s, e]) => {
          let cnt = 0;
          for (let k = s; k <= e; k++) if (winners[k] === name) cnt++;
          return cnt / (e - s + 1);
        });
        const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
        const v = rates.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, rates.length - 1);
        sd = Math.sqrt(v);
      }
    } else {
      const recBoost = gap > 300 ? Math.max(0.28, Math.exp(-(gap - 300) / 850)) : 0.96;
      r1500 = cycRate * recBoost;
      r500 = cycRate * (gap > 200 ? Math.max(0.18, Math.exp(-(gap - 200) / 550)) : 0.96);
    }

    const muBayes = 0.40 * cycRate + 0.40 * r1500 + 0.20 * r500;
    const muHot = 0.15 * cycRate + 0.45 * r1500 + 0.40 * r500;
    return { gap, cycRate, r1500, r500, muBayes, muHot, sd };
  }

  function soloClosedForm(muBayes, sd, w, rem, target) {
    const need = Math.max(0, target - w);
    if (need === 0) return { p: 1, muT: 0, sdT: 1 };
    if (rem < need || muBayes <= 0 || w <= 0) return { p: 0, muT: 1e9, sdT: 1 };
    const sdSess = 0.72 * sd;
    const fullB = Math.floor(rem / 500);
    const tailB = rem % 500;
    const sumB2 = fullB * 250000 + tailB * tailB;
    const muWins = rem * muBayes;
    const varWins = sumB2 * sdSess * sdSess + rem * muBayes * (1 - muBayes);
    const sdWins = Math.sqrt(Math.max(1e-9, varWins));
    const p = normCdf((muWins - (need - 0.5)) / Math.max(1e-6, sdWins));
    return { p: Math.min(1, Math.max(0, p)), muT: need / muBayes, sdT: sdWins / muBayes };
  }

  const _sharedCtx = {
    ov: null,
    cu: null,
    ar: null,
    winners: {},
    blkRanges: [],
    hasArchive: false,
    totalRaces: 0,
    cycleSize: CYCLE_RACES,
    cycleNum: 1,
    seasonWinsFn: null,
    rivals: [],
    rivalsKey: '',
    probCache: new Map(),
  };

  function setSharedSnapshot(ov, cu, ar) {
    if (ov && Array.isArray(ov.ranking)) _sharedCtx.ov = ov;
    if (cu && Array.isArray(cu.r)) _sharedCtx.cu = cu;
    if (ar && Array.isArray(ar.r)) _sharedCtx.ar = ar;
    const useOv = _sharedCtx.ov;
    const totalRaces = Number((useOv && useOv.totalRaces) || 0);
    const cycleSize = Math.max(100, Number((useOv && useOv.doomCycleSize) || (_sharedCtx.cu && _sharedCtx.cu.dcs) || CYCLE_RACES));
    const cycleNum = Math.max(1, Number((useOv && useOv.doomCycleNumber) || (_sharedCtx.cu && _sharedCtx.cu.dc) || (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const { winners, hasArchive, blkRanges } = buildWinnersAndBlocks(_sharedCtx.ar, _sharedCtx.cu, totalRaces);
    _sharedCtx.winners = winners;
    _sharedCtx.hasArchive = hasArchive;
    _sharedCtx.blkRanges = blkRanges;
    _sharedCtx.totalRaces = totalRaces;
    _sharedCtx.cycleSize = cycleSize;
    _sharedCtx.cycleNum = cycleNum;
    const rkKey = `${totalRaces}|${cycleNum}|${hasArchive ? 1 : 0}|${useOv && Array.isArray(useOv.ranking) ? useOv.ranking.length : 0}`;
    if (_sharedCtx.rivalsKey !== rkKey) {
      _sharedCtx.rivalsKey = rkKey;
      _sharedCtx.probCache.clear();
      _sharedCtx.rivals = null;
    }
  }

  function formatPlayerProbLabel(probPct, isDoom) {
    if (isDoom || probPct >= 99.95) return '100%';
    if (probPct >= 10) return `${probPct.toFixed(1)}%`;
    if (probPct >= 0.05) return `${probPct.toFixed(1)}%`;
    if (probPct >= 0.005) return '<0.1%';
    return '0.0%';
  }

  function computePlayerDoomProbability(playerName, opts) {
    const o = opts || {};
    const ov = (o.overallData && Array.isArray(o.overallData.ranking)) ? o.overallData : _sharedCtx.ov;
    const cu = _sharedCtx.cu;
    const ar = _sharedCtx.ar;
    if (o.overallData && o.overallData !== _sharedCtx.ov) setSharedSnapshot(o.overallData, cu, ar);

    const totalRaces = Math.max(0, Number(o.totalRaces != null ? o.totalRaces : ((ov && ov.totalRaces) || _sharedCtx.totalRaces || 0)));
    const cycleSize = Math.max(100, Number(o.cycleSize || (ov && ov.doomCycleSize) || _sharedCtx.cycleSize || CYCLE_RACES));
    const cycleNum = Math.max(1, Number(o.cycleNum || (ov && ov.doomCycleNumber) || (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const triggerWins = Math.max(1, Number(o.triggerWins || (ov && ov.doomTriggerWins) || TRIGGER_WINS));
    const elapsed = totalRaces > 0 ? ((totalRaces - 1) % cycleSize + 1) : 0;
    const rem = Math.max(0, cycleSize - elapsed);
    const cleanName = String(playerName || '').trim();
    const key = cleanName.toLowerCase();

    const seasonWinsOf = (row) => {
      if (!row) return 0;
      if (row.doomSeasonWins != null && Number.isFinite(Number(row.doomSeasonWins))) return Math.max(0, Number(row.doomSeasonWins));
      return cycleNum === 1 ? Math.max(0, Number(row.wins || 0)) : 0;
    };
    const ranking = Array.isArray(o.ranking) ? o.ranking : (ov && Array.isArray(ov.ranking) ? ov.ranking : []);
    const rowMatch = key ? ranking.find(r => String((r && (r.winner || r.nickname)) || '').trim().toLowerCase() === key) : null;
    const w = Math.max(0, Number(o.seasonWins != null ? o.seasonWins : (rowMatch ? seasonWinsOf(rowMatch) : 0)));
    const isDoom = Boolean(o.isDoom || w >= triggerWins);
    const need = Math.max(0, triggerWins - w);
    const reqRate = rem > 0 ? need / rem : Infinity;

    if (isDoom) {
      return { probPct: 100, soloPct: 100, label: '100%', need: 0, rem, muRate: 1, reqRate: 0, sdRate: 0, hasArchive: _sharedCtx.hasArchive };
    }
    if (w <= 0 || need > rem) {
      return { probPct: 0, soloPct: 0, label: '0.0%', need, rem, muRate: 0, reqRate, sdRate: 0, hasArchive: _sharedCtx.hasArchive };
    }

    const hasArc = _sharedCtx.hasArchive;
    const cacheKey = `${key}|${totalRaces}|${cycleNum}|${w}|${hasArc ? 1 : 0}`;
    const hit = _sharedCtx.probCache.get(cacheKey);
    if (hit) return hit;

    const lastRace = Number(o.lastRaceNumber || (rowMatch && rowMatch.lastRaceNumber) || totalRaces);
    const displayName = (rowMatch && (rowMatch.winner || rowMatch.nickname)) || cleanName;
    const meStats = computeContenderStats(displayName, w, lastRace, totalRaces, elapsed, _sharedCtx.winners, _sharedCtx.blkRanges, hasArc);
    const meSolo = soloClosedForm(meStats.muBayes, meStats.sd, w, rem, triggerWins);

    if (!_sharedCtx.rivals && ranking.length) {
      const top6 = ranking.slice().sort((a, b) => seasonWinsOf(b) - seasonWinsOf(a) || Number(b.wins || 0) - Number(a.wins || 0)).slice(0, 6);
      _sharedCtx.rivals = top6.map(r => {
        const rn = String(r.winner || r.nickname || '');
        const rw = seasonWinsOf(r);
        const rs = computeContenderStats(rn, rw, Number(r.lastRaceNumber || totalRaces), totalRaces, elapsed, _sharedCtx.winners, _sharedCtx.blkRanges, hasArc);
        const rSolo = soloClosedForm(rs.muBayes, rs.sd, rw, rem, triggerWins);
        return { key: rn.trim().toLowerCase(), p: rSolo.p, muT: rSolo.muT, sdT: rSolo.sdT };
      });
    }

    let surv = 1;
    const rivals = _sharedCtx.rivals || [];
    for (let i = 0; i < rivals.length; i++) {
      const rv = rivals[i];
      if (rv.key === key || rv.p < 0.0005) continue;
      const pFirst = normCdf((meSolo.muT - rv.muT) / Math.max(1, Math.hypot(meSolo.sdT, rv.sdT)));
      surv *= (1 - Math.min(0.95, rv.p * pFirst));
    }

    const finalProb = Math.min(1, Math.max(0, meSolo.p * surv));
    const probPct = finalProb * 100;
    const res = {
      probPct,
      soloPct: meSolo.p * 100,
      label: formatPlayerProbLabel(probPct, false),
      need,
      rem,
      muRate: meStats.muBayes,
      reqRate,
      sdRate: meStats.sd,
      hasArchive: hasArc,
    };
    _sharedCtx.probCache.set(cacheKey, res);
    return res;
  }

  function computeTelemetry(ov, cu, ar) {
    setSharedSnapshot(ov, cu, ar);
    const totalRaces = Number((ov && ov.totalRaces) || 0);
    const cycleSize = Math.max(100, Number((ov && ov.doomCycleSize) || (cu && cu.dcs) || CYCLE_RACES));
    const cycleNum = Math.max(1, Number((ov && ov.doomCycleNumber) || (cu && cu.dc) || (totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1)));
    const seasonWinsOf = (row) => {
      if (!row) return 0;
      if (row.doomSeasonWins != null && Number.isFinite(Number(row.doomSeasonWins))) return Math.max(0, Number(row.doomSeasonWins));
      return cycleNum === 1 ? Math.max(0, Number(row.wins || 0)) : 0;
    };
    const ranking = (ov && Array.isArray(ov.ranking))
      ? ov.ranking.slice().sort((a, b) => seasonWinsOf(b) - seasonWinsOf(a) || Number(b.wins || 0) - Number(a.wins || 0))
      : [];
    const { winners, allTs, last20Pace, hasArchive, blkRanges } = buildWinnersAndBlocks(ar, cu, totalRaces);

    const latestTs = allTs.length ? Math.max(...allTs) : Number((ov && ov.updatedAt) || Date.now());
    const firstTs = allTs.length ? Math.min(...allTs) : latestTs;
    const spanHrs = (latestTs - firstTs) / 3600000;

    let pace24 = 0;
    let pace72 = 0;
    let paceFull = 0;
    if (hasArchive && spanHrs > 1) {
      paceFull = totalRaces / spanHrs;
      let c24 = 0;
      let c72 = 0;
      const cut24 = latestTs - 24 * 3600000;
      const cut72 = latestTs - 72 * 3600000;
      for (let i = 0; i < allTs.length; i++) {
        if (allTs[i] >= cut24) c24++;
        if (allTs[i] >= cut72) c72++;
      }
      pace24 = c24 / 24;
      pace72 = c72 / Math.min(72, spanHrs);
    }

    let weightedPace = 21.5;
    if (hasArchive && paceFull > 0.5) {
      const p24 = pace24 > 0.2 ? pace24 : paceFull;
      const p72 = pace72 > 0.2 ? pace72 : paceFull;
      const p20 = last20Pace > 0.2 ? last20Pace : p24;
      weightedPace = 0.35 * p24 + 0.30 * p72 + 0.20 * paceFull + 0.15 * p20;
    } else if (last20Pace > 0.2) {
      weightedPace = last20Pace;
    }
    weightedPace = Math.max(0.5, Math.min(180, weightedPace));

    const cycElapsed = totalRaces > 0 ? ((totalRaces - 1) % cycleSize + 1) : 0;
    const top12 = ranking.slice(0, 12);
    const contenders = top12.map((row, idx) => {
      const name = String(row.winner || row.nickname || '');
      const w = seasonWinsOf(row);
      const lastRace = Number(row.lastRaceNumber || totalRaces);
      const st = computeContenderStats(name, w, lastRace, totalRaces, cycElapsed, winners, blkRanges, hasArchive);
      return {
        rank: idx + 1,
        name,
        w,
        ...st,
        lastDate: row.lastDate || '',
        lastTime: row.lastTime || '',
      };
    });

    return {
      totalRaces,
      hasArchive,
      latestTs,
      pace24,
      pace72,
      paceFull,
      last20Pace,
      weightedPace,
      contenders,
    };
  }

  function fmtDateShort(ms, tz) {
    if (!Number.isFinite(ms)) return '—';
    try {
      const opts = {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
      };
      if (tz) opts.timeZone = tz;
      return new Intl.DateTimeFormat('en-GB', opts).format(new Date(ms)).replace(',', ' ·');
    } catch (_) {
      return new Date(ms).toLocaleString();
    }
  }

  function fmtDurationFromHours(hrs) {
    if (!Number.isFinite(hrs) || hrs <= 0) return '0m';
    const totalMin = Math.round(hrs * 60);
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (d > 0) return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${m}m`;
  }

  function runSimulation(stats, opts) {
    const o = opts || {};
    const cycleLen = Math.max(100, Math.round(Number(o.cycleLen) || CYCLE_RACES));
    const defaultElapsed = stats
      ? (stats.totalRaces > 0 && stats.totalRaces % cycleLen === 0 ? cycleLen : stats.totalRaces % cycleLen)
      : 0;
    const elapsed = Math.max(0, Math.min(cycleLen, o.elapsed !== undefined ? Math.round(Number(o.elapsed) || 0) : defaultElapsed));
    const rem = Math.max(0, cycleLen - elapsed);
    const target = Math.max(1, Math.round(Number(o.targetWins) || TRIGGER_WINS));
    const pace = Math.max(0.1, Number(o.pace) || (stats && stats.weightedPace) || 21.5);
    const model = o.model || 'BAYES';
    const scope = o.scope || 'ALL';
    const winsEdited = !!o.winsEdited;
    const winsOverride = o.winsOverride !== undefined ? Number(o.winsOverride) : ((stats && stats.contenders[0] && stats.contenders[0].w) || 0);

    let pool = (stats && stats.contenders ? stats.contenders : []).map(c => ({ ...c }));
    if (!pool.length) {
      pool = [{ rank: 1, name: 'LEADER', w: 0, gap: 0, cycRate: 0, r1500: 0, r500: 0, muBayes: 0, muHot: 0, sd: 0.03 }];
    }
    if (scope === 'CUSTOM') {
      pool = [{
        rank: 0,
        name: 'CUSTOM DRIVER',
        w: Math.max(0, Math.round(winsOverride || 0)),
        gap: 0,
        cycRate: elapsed > 0 ? (winsOverride || 0) / elapsed : 0.08,
        r1500: elapsed > 0 ? (winsOverride || 0) / elapsed : 0.08,
        r500: elapsed > 0 ? (winsOverride || 0) / elapsed : 0.08,
        muBayes: elapsed > 0 ? (winsOverride || 0) / elapsed : 0.08,
        muHot: elapsed > 0 ? (winsOverride || 0) / elapsed : 0.08,
        sd: 0.045,
      }];
    } else if (scope !== 'ALL') {
      const chosen = pool.find(c => c.name === scope);
      if (chosen && winsEdited) {
        const ow = Math.max(0, Math.round(winsOverride || 0));
        const baseScale = chosen.w > 0 ? Math.max(0.25, ow / chosen.w) : 1;
        chosen.w = ow;
        chosen.cycRate = elapsed > 0 ? ow / elapsed : chosen.cycRate;
        chosen.muBayes = Math.min(0.45, chosen.muBayes * baseScale);
        chosen.muHot = Math.min(0.45, chosen.muHot * baseScale);
      }
    } else if (winsEdited && pool[0]) {
      const ow = Math.max(0, Math.round(winsOverride || 0));
      const baseScale = pool[0].w > 0 ? Math.max(0.25, ow / pool[0].w) : 1;
      pool[0].w = ow;
      pool[0].cycRate = elapsed > 0 ? ow / elapsed : pool[0].cycRate;
      pool[0].muBayes = Math.min(0.45, pool[0].muBayes * baseScale);
      pool[0].muHot = Math.min(0.45, pool[0].muHot * baseScale);
    }

    const activeList = (scope !== 'ALL' && scope !== 'CUSTOM')
      ? pool.filter(c => c.name === scope)
      : pool;

    const alreadyHit = activeList.find(c => c.w >= target);
    const baseWinsSum = winsEdited ? Math.round(winsOverride || 0) : (activeList[0] ? activeList[0].w : 0);
    const seed = (cycleLen * 131 + elapsed * 37 + target * 17 + Math.round(pace * 10) + activeList.length * 19 + baseWinsSum * 7 + (model === 'BAYES' ? 1 : model === 'HOT' ? 2 : 3)) >>> 0;
    const rng = mulberry32(seed || 1337);

    const N_SIM = model === 'BINOMIAL' && activeList.length === 1 ? 0 : 3200;
    let hits = 0;
    const hitTurns = [];
    const firstWho = {};

    const getMu = c => (model === 'BINOMIAL' ? c.cycRate : (model === 'HOT' ? c.muHot : c.muBayes));
    const getSd = c => (model === 'BINOMIAL' ? 0 : (model === 'HOT' ? c.sd * 0.86 : c.sd * 0.72));

    if (alreadyHit) {
      hits = N_SIM || 1;
      firstWho[alreadyHit.name] = hits;
      hitTurns.push(elapsed);
    } else if (N_SIM > 0 && rem > 0) {
      for (let sim = 0; sim < N_SIM; sim++) {
        const winsCur = activeList.map(c => c.w);
        let sessP = null;
        for (let start = elapsed + 1; start <= cycleLen; start += 250) {
          const stepN = Math.min(250, cycleLen - start + 1);
          if ((start - (elapsed + 1)) % 500 === 0 || !sessP) {
            sessP = activeList.map(c => {
              const mu = getMu(c);
              const sd = getSd(c);
              if (sd <= 0) return Math.max(0, Math.min(0.95, mu));
              const u1 = Math.max(1e-12, rng());
              const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rng());
              return Math.max(0.0005, Math.min(0.32, mu + z * sd));
            });
            const sumP = sessP.reduce((a, b) => a + b, 0);
            if (sumP > 0.88) {
              const scale = 0.88 / sumP;
              for (let j = 0; j < sessP.length; j++) sessP[j] *= scale;
            }
          }
          let remMass = 1;
          let remRaces = stepN;
          const crossed = [];
          for (let i = 0; i < activeList.length; i++) {
            const pI = sessP[i];
            const pCond = Math.min(1, pI / Math.max(1e-9, remMass));
            const wI = sampleBinomial(remRaces, pCond, rng);
            if (winsCur[i] + wI >= target) {
              const frac = (target - winsCur[i]) / Math.max(1, wI);
              crossed.push([start + frac * stepN - 1, i]);
            }
            winsCur[i] += wI;
            remRaces -= wI;
            remMass -= pI;
            if (remRaces <= 0) break;
          }
          if (crossed.length) {
            crossed.sort((a, b) => a[0] - b[0]);
            hits++;
            hitTurns.push(crossed[0][0]);
            const nm = activeList[crossed[0][1]].name;
            firstWho[nm] = (firstWho[nm] || 0) + 1;
            break;
          }
        }
      }
    }

    let overallProb = 0;
    if (alreadyHit) {
      overallProb = 1;
    } else if (model === 'BINOMIAL' && activeList.length === 1) {
      const c = activeList[0];
      const need = Math.max(0, target - c.w);
      overallProb = rem >= need ? exactBinomialTail(rem, need, Math.max(0, Math.min(1, c.cycRate))) : 0;
      firstWho[c.name] = overallProb * 100;
    } else if (N_SIM > 0) {
      overallProb = hits / N_SIM;
    }

    hitTurns.sort((a, b) => a - b);
    const q = pct => (hitTurns.length ? hitTurns[Math.min(hitTurns.length - 1, Math.floor(pct * hitTurns.length))] : null);
    const p10Turn = q(0.10);
    const p50Turn = q(0.50);
    const p90Turn = q(0.90);

    const bestProj = activeList.slice().sort((a, b) => {
      const rA = getMu(a) > 1e-6 ? (target - a.w) / getMu(a) : 1e9;
      const rB = getMu(b) > 1e-6 ? (target - b.w) / getMu(b) : 1e9;
      return rA - rB;
    })[0];
    const linearTurnsNeeded = bestProj && getMu(bestProj) > 1e-6 ? Math.max(0, (target - bestProj.w) / getMu(bestProj)) : null;

    const perRow = pool.map(c => {
      const need = Math.max(0, target - c.w);
      const reqShare = rem > 0 ? need / rem : Infinity;
      const pUse = getMu(c);
      const analyticalP = need === 0 ? 1 : (rem >= need ? exactBinomialTail(rem, need, Math.max(0, Math.min(0.99, pUse))) : 0);
      const simP = alreadyHit && alreadyHit.name === c.name
        ? 100
        : (N_SIM > 0 ? ((firstWho[c.name] || 0) / N_SIM) * 100 : analyticalP * 100);
      const indEtaTurns = pUse > 1e-5 ? need / pUse : null;
      return { ...c, need, reqShare, pUse, analyticalP: analyticalP * 100, simP, indEtaTurns };
    });

    const refTs = (stats && stats.latestTs) || Date.now();
    const overallProbPct = overallProb * 100;
    const riskLabel = alreadyHit
      ? 'DOOM AWAKENED'
      : overallProbPct >= 85 ? 'CRITICAL IMMINENT'
        : overallProbPct >= 60 ? 'HIGH PROBABILITY'
          : overallProbPct >= 35 ? 'CONTESTED SEASON'
            : overallProbPct > 1 ? 'LOW PROBABILITY'
              : 'MATHEMATICALLY UNREACHABLE';

    let etaMs = null;
    let hrsLeft = null;
    let turnsFromNow = null;
    if (alreadyHit) {
      etaMs = refTs;
      hrsLeft = 0;
      turnsFromNow = 0;
    } else if (p50Turn !== null) {
      turnsFromNow = Math.max(0, p50Turn - elapsed);
      hrsLeft = turnsFromNow / pace;
      etaMs = refTs + hrsLeft * 3600000;
    }

    return {
      cycleLen,
      elapsed,
      rem,
      target,
      pace,
      model,
      scope,
      overallProb: overallProbPct,
      riskLabel,
      p10Turn,
      p50Turn,
      p90Turn,
      etaMs,
      hrsLeft,
      turnsFromNow,
      linearTurnsNeeded,
      linearDriver: bestProj ? bestProj.name : '—',
      alreadyHit,
      perRow,
      refTs,
    };
  }

  const SIM_CACHE_KEY = 'wotan_doom_sim_cache_v1';

  function readSimCache(totalRaces, cycleLen, targetWins, model, scope) {
    try {
      const raw = localStorage.getItem(SIM_CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      if (obj.cycleLen !== cycleLen || obj.target !== targetWins || obj.model !== model || obj.scope !== scope) return null;
      if (Math.abs((Number(obj.totalRaces) || 0) - (Number(totalRaces) || 0)) > 40) return null;
      if (Date.now() - (Number(obj.savedAt) || 0) > 6 * 3600000) return null;
      return obj;
    } catch (_) {
      return null;
    }
  }

  function writeSimCache(sim, totalRaces) {
    try {
      if (!sim || !Number.isFinite(sim.overallProb)) return;
      const payload = {
        savedAt: Date.now(),
        totalRaces: Number(totalRaces) || 0,
        cycleLen: sim.cycleLen,
        target: sim.target,
        model: sim.model,
        scope: sim.scope,
        overallProb: sim.overallProb,
        riskLabel: sim.riskLabel,
        etaMs: sim.etaMs,
        hrsLeft: sim.hrsLeft,
        p10Turn: sim.p10Turn,
        p50Turn: sim.p50Turn,
        p90Turn: sim.p90Turn,
        elapsed: sim.elapsed,
        rem: sim.rem,
        pace: sim.pace,
        refTs: sim.refTs,
        linearTurnsNeeded: sim.linearTurnsNeeded,
        linearDriver: sim.linearDriver,
        alreadyHit: sim.alreadyHit ? { name: sim.alreadyHit.name, w: sim.alreadyHit.w } : null,
      };
      localStorage.setItem(SIM_CACHE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  window.WotanDoomEngine = {
    TRIGGER_WINS,
    CYCLE_RACES,
    OVERALL_URL,
    CURRENT_URL,
    ARCHIVE_URL,
    esc,
    fmtNum,
    computeTelemetry,
    setSharedSnapshot,
    computePlayerDoomProbability,
    runSimulation,
    fmtDateShort,
    fmtDurationFromHours,
    readSimCache,
    writeSimCache,
    loadSharedArchive,
    peekSharedArchive,
  };
})();
