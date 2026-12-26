/* WOTAN RACE // Battle CAR'ds — Blueprint Validator, Balanced 5-Power Engine & Front-View Card Renderer */
(function (global) {
  'use strict';

  var MAX_NFSBUILD_BYTES = 65536;
  var FORBIDDEN_KEYS = { __proto__: 1, constructor: 1, prototype: 1, tostring: 1, valueof: 1, hasownproperty: 1 };

  // 32 NFSU2 Chassis Archetypes — balanced base DNA sums ~335 across [spd, acc, hnd, nos, arm]
  // Heavy SUVs/Muscle dominate ARMOR + straight-line torque; light JDM dominate HANDLING + ACCEL; AWDs excel at GRIP/SPEED.
  var CAR_SPECS = {
    HUMMER:     { label: 'Hummer H2',                cls: 'HEAVY',  suit: 'skull',   stockHp: 316, kg: 2900, spd: 62, acc: 56, hnd: 52, nos: 74, arm: 94, img: 'front_hummer.webp' },
    ESCALADE:   { label: 'Cadillac Escalade',        cls: 'HEAVY',  suit: 'skull',   stockHp: 345, kg: 2630, spd: 66, acc: 59, hnd: 54, nos: 72, arm: 90, img: 'front_reign.webp' },
    NAVIGATOR:  { label: 'Lincoln Navigator',        cls: 'HEAVY',  suit: 'skull',   stockHp: 300, kg: 2680, spd: 63, acc: 57, hnd: 55, nos: 72, arm: 91, img: 'front_hummer.webp' },
    SKYLINE:    { label: 'Nissan Skyline GT-R (R34)',cls: 'AWD',    suit: 'spade',   stockHp: 280, kg: 1560, spd: 77, acc: 72, hnd: 68, nos: 62, arm: 62, img: 'front_cturix.webp' },
    '350Z':     { label: 'Nissan 350Z',              cls: 'DRIFT',  suit: 'diamond', stockHp: 287, kg: 1460, spd: 74, acc: 70, hnd: 69, nos: 67, arm: 60, img: 'front_monroe.webp' },
    G35:        { label: 'Infiniti G35',             cls: 'GT',     suit: 'heart',   stockHp: 280, kg: 1510, spd: 73, acc: 68, hnd: 67, nos: 69, arm: 63, img: 'front_snowysilvia.webp' },
    SUPRA:      { label: 'Toyota Supra',             cls: 'BOOST',  suit: 'spade',   stockHp: 320, kg: 1545, spd: 79, acc: 69, hnd: 64, nos: 70, arm: 59 },
    COROLLA:    { label: 'Toyota Corolla AE86',      cls: 'APEX',   suit: 'club',    stockHp: 130, kg: 940,  spd: 62, acc: 76, hnd: 82, nos: 66, arm: 50 },
    '240SX':    { label: 'Nissan 240SX',             cls: 'APEX',   suit: 'club',    stockHp: 155, kg: 1250, spd: 67, acc: 73, hnd: 77, nos: 67, arm: 54 },
    RX7:        { label: 'Mazda RX-7',               cls: 'APEX',   suit: 'diamond', stockHp: 255, kg: 1280, spd: 72, acc: 74, hnd: 76, nos: 64, arm: 52 },
    RX8:        { label: 'Mazda RX-8',               cls: 'AGILE',  suit: 'club',    stockHp: 238, kg: 1330, spd: 69, acc: 71, hnd: 75, nos: 66, arm: 56 },
    MIATA:      { label: 'Mazda MX-5 Miata',         cls: 'AGILE',  suit: 'club',    stockHp: 142, kg: 1060, spd: 61, acc: 74, hnd: 81, nos: 68, arm: 51 },
    CIVIC:      { label: 'Honda Civic Si',           cls: 'TUNER',  suit: 'club',    stockHp: 160, kg: 1185, spd: 65, acc: 74, hnd: 75, nos: 68, arm: 54 },
    RSX:        { label: 'Acura RSX Type-S',         cls: 'TUNER',  suit: 'diamond', stockHp: 200, kg: 1255, spd: 68, acc: 73, hnd: 74, nos: 66, arm: 56 },
    S2000:      { label: 'Honda S2000',              cls: 'AGILE',  suit: 'diamond', stockHp: 240, kg: 1275, spd: 70, acc: 73, hnd: 77, nos: 64, arm: 53 },
    IS300:      { label: 'Lexus IS 300',             cls: 'GT',     suit: 'heart',   stockHp: 215, kg: 1480, spd: 70, acc: 67, hnd: 68, nos: 68, arm: 64 },
    IMPREZAWRX: { label: 'Subaru Impreza WRX STi',   cls: 'AWD',    suit: 'spade',   stockHp: 300, kg: 1480, spd: 73, acc: 76, hnd: 71, nos: 60, arm: 60 },
    LANCEREVO8: { label: 'Mitsubishi Lancer Evo VIII',cls:'AWD',    suit: 'spade',   stockHp: 271, kg: 1450, spd: 72, acc: 75, hnd: 73, nos: 60, arm: 60 },
    ECLIPSE:    { label: 'Mitsubishi Eclipse GSX',   cls: 'AWD',    suit: 'diamond', stockHp: 210, kg: 1430, spd: 69, acc: 72, hnd: 70, nos: 66, arm: 61 },
    '3000GT':   { label: 'Mitsubishi 3000GT',        cls: 'AWD',    suit: 'spade',   stockHp: 320, kg: 1710, spd: 76, acc: 68, hnd: 63, nos: 64, arm: 67 },
    MUSTANGGT:  { label: 'Ford Mustang GT',          cls: 'MUSCLE', suit: 'skull',   stockHp: 260, kg: 1565, spd: 72, acc: 67, hnd: 58, nos: 71, arm: 73 },
    GTO:        { label: 'Pontiac GTO',              cls: 'MUSCLE', suit: 'skull',   stockHp: 350, kg: 1690, spd: 74, acc: 68, hnd: 57, nos: 69, arm: 73 },
    SENTRA:     { label: 'Nissan Sentra SE-R',       cls: 'TUNER',  suit: 'club',    stockHp: 175, kg: 1260, spd: 65, acc: 70, hnd: 73, nos: 69, arm: 58 },
    CELICA:     { label: 'Toyota Celica GT-S',       cls: 'AGILE',  suit: 'club',    stockHp: 180, kg: 1135, spd: 67, acc: 74, hnd: 76, nos: 65, arm: 54 },
    GOLF:       { label: 'Volkswagen Golf GTI',      cls: 'TUNER',  suit: 'heart',   stockHp: 180, kg: 1320, spd: 66, acc: 69, hnd: 71, nos: 69, arm: 62 },
    FOCUS:      { label: 'Ford Focus',               cls: 'TUNER',  suit: 'club',    stockHp: 170, kg: 1245, spd: 64, acc: 71, hnd: 74, nos: 68, arm: 59 },
    TT:         { label: 'Audi TT',                  cls: 'AWD',    suit: 'diamond', stockHp: 225, kg: 1475, spd: 70, acc: 72, hnd: 70, nos: 64, arm: 62 },
    A3:         { label: 'Audi A3',                  cls: 'AWD',    suit: 'heart',   stockHp: 200, kg: 1380, spd: 68, acc: 70, hnd: 71, nos: 66, arm: 63 },
    PEUGOT:     { label: 'Peugeot 206',              cls: 'AGILE',  suit: 'club',    stockHp: 138, kg: 1050, spd: 62, acc: 73, hnd: 79, nos: 67, arm: 55 },
    PEUGOT106:  { label: 'Peugeot 106',              cls: 'AGILE',  suit: 'club',    stockHp: 120, kg: 950,  spd: 60, acc: 75, hnd: 81, nos: 66, arm: 53 },
    CORSA:      { label: 'Vauxhall / Opel Corsa',    cls: 'AGILE',  suit: 'club',    stockHp: 125, kg: 1020, spd: 60, acc: 73, hnd: 78, nos: 69, arm: 55 },
    TIBURON:    { label: 'Hyundai Tiburon GT',       cls: 'GT',     suit: 'heart',   stockHp: 172, kg: 1370, spd: 67, acc: 68, hnd: 69, nos: 70, arm: 63 }
  };

  var SLUG_PORTRAITS = {
    hummer: 'front_hummer.webp',
    cturix: 'front_cturix.webp',
    nicolas_wushoo: 'front_nicolas_wushoo.webp',
    snowysilvia: 'front_snowysilvia.webp',
    monroe: 'front_monroe.webp',
    monroe_the_cat: 'front_monroe.webp',
    reign: 'front_reign.webp'
  };

  var PERF_KEYS = ['weight', 'transmission', 'nitrous', 'engine', 'turbo', 'suspension', 'brakes', 'ecu', 'tires'];

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clamp(n, lo, hi) {
    var x = Number(n);
    if (!isFinite(x)) return lo;
    return Math.max(lo, Math.min(hi, x));
  }

  function isPlainObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  function scanSafe(val, depth) {
    if (depth > 8) return 'JSON nesting exceeds allowed depth.';
    if (typeof val === 'string') {
      if (val.length > 120) return 'String field too long.';
      if (/[\u0000-\u001f\u007f<>]/.test(val)) return 'Unsafe characters in JSON string.';
      if (/(?:javascript:|vbscript:|data:|on[a-z]+\s*=|<script)/i.test(val)) return 'Script markup rejected.';
      return '';
    }
    if (Array.isArray(val)) {
      if (val.length > 100) return 'Array exceeds limit.';
      for (var i = 0; i < val.length; i++) {
        var e = scanSafe(val[i], depth + 1);
        if (e) return e;
      }
      return '';
    }
    if (val && typeof val === 'object') {
      var ks = Object.keys(val);
      if (ks.length > 80) return 'Object exceeds key limit.';
      for (var j = 0; j < ks.length; j++) {
        var k = ks[j];
        if (FORBIDDEN_KEYS[k.toLowerCase()] || !/^[a-zA-Z0-9_]{1,36}$/.test(k)) {
          return 'Forbidden JSON key: ' + k.slice(0, 24);
        }
        var err = scanSafe(val[k], depth + 1);
        if (err) return err;
      }
    }
    return '';
  }

  function validateNfsBuildClient(rawInput) {
    var parsed = null;
    try {
      if (typeof rawInput === 'string') {
        if (rawInput.length > MAX_NFSBUILD_BYTES) return { ok: false, error: 'File exceeds 64 KB limit.' };
        parsed = JSON.parse(rawInput);
      } else {
        var txt = JSON.stringify(rawInput);
        if (!txt || txt.length > MAX_NFSBUILD_BYTES) return { ok: false, error: 'Blueprint exceeds 64 KB limit.' };
        parsed = JSON.parse(txt);
      }
    } catch (_) {
      return { ok: false, error: 'Invalid JSON syntax.' };
    }
    if (!isPlainObj(parsed)) return { ok: false, error: 'Blueprint must be a JSON object.' };
    var safetyErr = scanSafe(parsed, 0);
    if (safetyErr) return { ok: false, error: safetyErr };
    if (String(parsed.format || '') !== 'nfsu2-car-blueprint') return { ok: false, error: 'Invalid format (expected nfsu2-car-blueprint).' };
    if (Number(parsed.v) !== 1) return { ok: false, error: 'Unsupported blueprint version (v=1 required).' };
    if (String(parsed.game || '') !== 'ug2') return { ok: false, error: 'Unsupported game (ug2 required).' };
    if (!isPlainObj(parsed.carModel)) return { ok: false, error: 'Missing carModel object.' };
    var carId = String(parsed.carModel.id || '').trim().toUpperCase();
    if (!CAR_SPECS[carId]) return { ok: false, error: 'Unsupported NFSU2 carModel.id: ' + carId.slice(0, 24) };
    if (!isPlainObj(parsed.performance)) return { ok: false, error: 'Missing performance section.' };
    var plateRaw = (parsed.visual && typeof parsed.visual.plate === 'string') ? parsed.visual.plate.trim().toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 10) : '';
    return {
      ok: true,
      build: parsed,
      carId: carId,
      carLabel: CAR_SPECS[carId].label,
      plate: plateRaw || 'BAYVIEW'
    };
  }

  function avgArr(arr) {
    if (!Array.isArray(arr) || !arr.length) return 0;
    var s = 0, c = 0;
    for (var i = 0; i < arr.length; i++) {
      var v = Number(arr[i]);
      if (isFinite(v)) { s += v; c++; }
    }
    return c ? (s / c) : 0;
  }

  function pickDynoProfile(dyno) {
    if (!isPlainObj(dyno)) return {};
    var order = ['circuit', 'sprint', 'url', 'streetX', 'drag', 'drift', 'outRun', 'freeroam'];
    for (var i = 0; i < order.length; i++) {
      if (isPlainObj(dyno[order[i]])) return dyno[order[i]];
    }
    return {};
  }

  function extractPaintHex(visual) {
    if (!isPlainObj(visual) || !isPlainObj(visual.paints)) return '#1e2430';
    var bp = visual.paints.basePaint;
    if (isPlainObj(bp) && bp.custom && Array.isArray(bp.custom.rgb) && bp.custom.rgb.length === 3) {
      var r = clamp(Math.round(bp.custom.rgb[0]), 0, 255);
      var g = clamp(Math.round(bp.custom.rgb[1]), 0, 255);
      var b = clamp(Math.round(bp.custom.rgb[2]), 0, 255);
      return '#' + [r, g, b].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    }
    return '#1c2331';
  }

  function extractNeonHex(visual) {
    if (!isPlainObj(visual) || !isPlainObj(visual.neon)) return '#22e66a';
    var ug = visual.neon.underglow;
    if (isPlainObj(ug) && Array.isArray(ug.rgb) && ug.rgb.length === 3) {
      return '#' + ug.rgb.map(function (x) { return clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0'); }).join('');
    }
    return '#22e66a';
  }

  // Computes balanced HP + 5 competitive sub-category stats from raw .nfsbuild.json
  function computeCarCardStats(rawInput, opts) {
    var options = opts || {};
    var v = validateNfsBuildClient(rawInput);
    if (!v.ok) return { ok: false, error: v.error };

    var b = v.build;
    var spec = CAR_SPECS[v.carId];
    var perf = b.performance || {};
    var lvls = isPlainObj(perf.levels) ? perf.levels : {};
    var partsArr = Array.isArray(perf.parts) ? perf.parts : [];
    var uniquesArr = Array.isArray(perf.uniques) ? perf.uniques.map(function (u) { return String(u || '').toLowerCase(); }) : [];
    var uniqMap = {};
    uniquesArr.forEach(function (u) { uniqMap[u] = true; });
    var visual = isPlainObj(b.visual) ? b.visual : {};
    var vParts = isPlainObj(visual.parts) ? visual.parts : {};
    var dyno = pickDynoProfile(perf.dyno);

    var lvl = {};
    PERF_KEYS.forEach(function (k) { lvl[k] = clamp(Number(lvls[k] || 0), 0, 3); });
    var lvlTotal = 0;
    PERF_KEYS.forEach(function (k) { lvlTotal += lvl[k]; }); // max 27

    // Real dyno deltas (usually -10..+10 or -5..+5 sliders)
    var dFinal = clamp(Number(dyno.finalDrive || 0), -10, 10);
    var dFrontDf = clamp(Number(dyno.frontDownforce || 0), -10, 10);
    var dRearDf = clamp(Number(dyno.rearDownforce || 0), -10, 10);
    var dNosPow = clamp(Number(dyno.nitrousPower || 0), -10, 10);
    var dNosDur = clamp(Number(dyno.nitrousDuration || 0), -10, 10);
    var dTireAvg = (clamp(Number(dyno.frontTireGrip || 0), -10, 10) + clamp(Number(dyno.rearTireGrip || 0), -10, 10)) * 0.5;
    var dSteer = clamp(Number(dyno.steeringRatio || 0), -10, 10);
    var dTopEcu = avgArr((Array.isArray(dyno.ecu) ? dyno.ecu : []).slice(5));
    var dTopTurbo = avgArr((Array.isArray(dyno.turbo) ? dyno.turbo : []).slice(5));
    var dLowTurbo = avgArr((Array.isArray(dyno.turbo) ? dyno.turbo : []).slice(0, 4));

    var carbonCount = ['kitCarbon', 'hoodCarbon', 'trunkCarbon'].filter(function (k) { return vParts[k] && vParts[k] !== 'none'; }).length;
    var hasWide = Boolean(vParts.wideBody && String(vParts.wideBody) !== 'none');
    var hasSpoiler = Boolean(vParts.spoiler && String(vParts.spoiler) !== 'none');
    var partRatio = clamp(partsArr.length / 36, 0, 1.15);

    // Authentic Horsepower formula grounded in stockHp + engine/turbo/ecu levels + uniques + dyno peak
    var hpMult = 1.0
      + lvl.engine * 0.175
      + lvl.turbo * 0.245
      + lvl.ecu * 0.105
      + lvl.transmission * 0.03
      + partRatio * 0.12
      + (uniqMap.engine ? 0.11 : 0)
      + (uniqMap.turbo ? 0.13 : 0)
      + (uniqMap.ecu ? 0.06 : 0)
      + clamp((dTopTurbo + dTopEcu) * 0.008, -0.06, 0.08);
    var totalHp = Math.round(spec.stockHp * hpMult);
    var effKg = Math.round(spec.kg * (1 - lvl.weight * 0.055 - carbonCount * 0.015 - (uniqMap.weight ? 0.05 : 0)));
    var pwrRatio = clamp((totalHp / Math.max(850, effKg)) * 100, 12, 65);

    // Trade-off Balance Algorithm across 5 competitive stats (range 42..98)
    // Gain in one domain gently trades off opposing domain so builds have rock/paper/scissors depth!
    var rawSpd = spec.spd
      + (lvl.engine * 2.8 + lvl.turbo * 3.1 + lvl.ecu * 2.1 + lvl.transmission * 1.4 - 16) * 0.55
      + (uniqMap.engine ? 2.5 : 0) + (uniqMap.turbo ? 2.8 : 0) + (uniqMap.ecu ? 1.8 : 0)
      + (-dFinal * 0.35) + (dTopTurbo * 0.25) - ((dFrontDf + dRearDf) * 0.18)
      + partRatio * 3.5;

    var rawAcc = spec.acc
      + (lvl.weight * 2.6 + lvl.transmission * 2.6 + lvl.tires * 2.0 + lvl.turbo * 1.4 - 15) * 0.55
      + (uniqMap.weight ? 3.2 : 0) + (uniqMap.transmission ? 2.8 : 0) + carbonCount * 1.1
      + (dFinal * 0.32) + (dLowTurbo * 0.25) + (pwrRatio - 28) * 0.18
      + partRatio * 3.0;

    var rawHnd = spec.hnd
      + (lvl.suspension * 3.0 + lvl.tires * 3.0 + lvl.brakes * 2.1 + lvl.weight * 1.5 - 16) * 0.55
      + (uniqMap.suspension ? 3.2 : 0) + (uniqMap.tires ? 3.0 : 0) + (uniqMap.brakes ? 2.0 : 0)
      + (hasSpoiler ? 1.8 : 0) + (hasWide ? 2.2 : 0)
      + ((dFrontDf + dRearDf) * 0.24) + (dTireAvg * 0.28) + (dSteer * 0.18)
      + partRatio * 3.0;

    var rawNos = spec.nos
      + (lvl.nitrous * 4.2 + lvl.ecu * 1.6 + lvl.turbo * 1.2 - 12) * 0.58
      + (uniqMap.nitrous ? 4.4 : 0)
      + (dNosPow * 0.38) + (dNosDur * 0.24)
      + (visual.purge && visual.purge !== 'none' ? 1.4 : 0)
      + partRatio * 2.8;

    var rawArm = spec.arm
      + (lvl.brakes * 2.5 + lvl.tires * 2.1 + lvl.suspension * 1.6 - 10) * 0.52
      + (uniqMap.brakes ? 2.6 : 0) + (uniqMap.tires ? 2.2 : 0)
      + (hasWide ? 2.8 : 0) - carbonCount * 0.7 - (lvl.weight * 0.65)
      + clamp((effKg - 1350) / 140, -3, 6)
      + partRatio * 2.5;

    // Anti-inflation competitive budget normalizer: keeps every maxed build tightly balanced (OVR ~74..93)
    var sArr = [rawSpd, rawAcc, rawHnd, rawNos, rawArm];
    var upgradeBonus = (lvlTotal / 27) * 14 + Math.min(3, uniquesArr.length) * 2.3;
    var targetSum = clamp(336 + upgradeBonus * 3.2, 330, 442);
    var curSum = sArr.reduce(function (a, c) { return a + c; }, 0) || 1;
    var scale = targetSum / curSum;

    var stats = {
      speed: clamp(Math.round(rawSpd * scale), 42, 98),
      accel: clamp(Math.round(rawAcc * scale), 42, 98),
      handling: clamp(Math.round(rawHnd * scale), 42, 98),
      nitro: clamp(Math.round(rawNos * scale), 42, 98),
      armor: clamp(Math.round(rawArm * scale), 42, 98)
    };
    var ovr = Math.round((stats.speed + stats.accel + stats.handling + stats.nitro + stats.armor) / 5);

    var rarity = 'STREET';
    if (ovr >= 88 || (uniquesArr.length >= 2 && ovr >= 84)) rarity = 'DOOM-FORGED';
    else if (ovr >= 83 || uniquesArr.length >= 1) rarity = 'APEX ELITE';
    else if (ovr >= 76) rarity = 'PRO TUNER';

    var ownerName = String(options.owner || b.meta && b.meta.owner || 'RACER').trim().slice(0, 32) || 'RACER';
    var ownerSlug = ownerName.toLowerCase().replace(/[^a-z0-9_]/g, '');
    var imgRel = options.imageUrl || (SLUG_PORTRAITS[String(options.slug || ownerSlug || '').toLowerCase()] || spec.img || '');

    return {
      ok: true,
      carId: v.carId,
      carLabel: spec.label,
      cls: spec.cls,
      suit: spec.suit,
      plate: v.plate,
      owner: ownerName,
      rarity: rarity,
      totalHp: totalHp,
      curbKg: effKg,
      ovr: ovr,
      lvlAvg: Math.round((lvlTotal / 9) * 10) / 10,
      partsCount: partsArr.length,
      uniques: uniquesArr,
      paintHex: extractPaintHex(visual),
      neonHex: extractNeonHex(visual),
      stats: stats,
      portraitFile: imgRel
    };
  }

  // Stylized studio FRONT silhouette SVG rendered on exact paint + neon when a custom chassis lacks a pre-captured WebP
  function buildCustomFrontSvg(card) {
    var paint = esc(card.paintHex || '#1e2430');
    var neon = esc(card.neonHex || '#22e66a');
    var isSuv = card.cls === 'HEAVY';
    var roofY = isSuv ? 34 : 52;
    var hoodY = isSuv ? 76 : 86;
    return ''
      + '<svg viewBox="0 0 320 190" class="wcc-front-svg" xmlns="http://www.w3.org/2000/svg">'
      + '  <defs>'
      + '    <radialGradient id="wccUg" cx="50%" cy="80%" r="55%">'
      + '      <stop offset="0%" stop-color="' + neon + '" stop-opacity="0.72"/>'
      + '      <stop offset="65%" stop-color="' + neon + '" stop-opacity="0.16"/>'
      + '      <stop offset="100%" stop-color="#05070b" stop-opacity="0"/>'
      + '    </radialGradient>'
      + '    <linearGradient id="wccBody" x1="0" y1="0" x2="0" y2="1">'
      + '      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>'
      + '      <stop offset="32%" stop-color="' + paint + '" stop-opacity="1"/>'
      + '      <stop offset="100%" stop-color="#07090d" stop-opacity="1"/>'
      + '    </linearGradient>'
      + '  </defs>'
      + '  <rect width="320" height="190" fill="#05070b"/>'
      + '  <ellipse cx="160" cy="149" rx="116" ry="20" fill="url(#wccUg)"/>'
      + '  <rect x="44" y="128" width="32" height="24" rx="5" fill="#0d1118" stroke="#222a38"/>'
      + '  <rect x="244" y="128" width="32" height="24" rx="5" fill="#0d1118" stroke="#222a38"/>'
      + '  <path d="M58 ' + hoodY + ' L78 ' + roofY + ' L242 ' + roofY + ' L262 ' + hoodY + ' L274 110 L268 138 L52 138 L46 110 Z" fill="' + paint + '" stroke="#f5d07a" stroke-opacity="0.32" stroke-width="1.4"/>'
      + '  <path d="M84 ' + (roofY + 7) + ' L236 ' + (roofY + 7) + ' L248 ' + (hoodY - 3) + ' L72 ' + (hoodY - 3) + ' Z" fill="#0b1019" stroke="#5c6c84" stroke-opacity="0.5"/>'
      + '  <path d="M54 ' + (hoodY + 6) + ' L266 ' + (hoodY + 6) + ' L272 132 L48 132 Z" fill="url(#wccBody)"/>'
      + '  <rect x="108" y="96" width="104" height="24" rx="4" fill="#080a0f" stroke="#2e3848"/>'
      + '  <rect x="58" y="90" width="40" height="16" rx="4" fill="#eef6ff" stroke="' + neon + '" stroke-width="1.5"/>'
      + '  <rect x="222" y="90" width="40" height="16" rx="4" fill="#eef6ff" stroke="' + neon + '" stroke-width="1.5"/>'
      + '  <rect x="132" y="126" width="56" height="14" rx="2" fill="#0e131d" stroke="#d4af37" stroke-width="1"/>'
      + '  <text x="160" y="136" text-anchor="middle" fill="#f7e3a1" font-family="Orbitron,monospace" font-size="8.5" font-weight="800">' + esc(card.plate) + '</text>'
      + '</svg>';
  }

  function suitGlyph(suit) {
    if (suit === 'skull') return '&#9760;';
    if (suit === 'spade') return '&#9824;';
    if (suit === 'diamond') return '&#9830;';
    if (suit === 'heart') return '&#9829;';
    return '&#9827;';
  }

  function renderCarCardHtml(card, opts) {
    if (!card || !card.ok) return '';
    var o = opts || {};
    var root = String(o.assetBase || '../assets/car_cards/');
    var selectableClass = o.selectable ? ' is-selectable' : '';
    var selectedClass = o.selected ? ' is-selected' : '';
    var compactClass = o.compact ? ' is-compact' : '';
    var tierClass = 'is-' + String(card.rarity || 'street').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    var mediaHtml = card.portraitFile
      ? '<img class="wcc-front-img" src="' + esc(root + card.portraitFile) + '" alt="' + esc(card.carLabel) + '" loading="lazy">'
      : buildCustomFrontSvg(card);

    var stats = card.stats || {};
    var bars = [
      { k: 'speed',    lbl: 'VELOCIDADE', val: stats.speed || 50 },
      { k: 'accel',    lbl: 'ACELERACAO', val: stats.accel || 50 },
      { k: 'handling', lbl: 'DIRIGIBILIDADE', val: stats.handling || 50 },
      { k: 'nitro',    lbl: 'NITRO',      val: stats.nitro || 50 },
      { k: 'armor',    lbl: 'CHASSIS',    val: stats.armor || 50 }
    ];

    return ''
      + '<article class="wcc-card ' + tierClass + selectableClass + selectedClass + compactClass + '"'
      + (o.cardId ? ' data-card-id="' + esc(o.cardId) + '"' : '') + '>'
      + '  <div class="wcc-card-head">'
      + '    <span class="wcc-ovr-badge"><small>FORCA</small><strong>' + esc(card.ovr) + '</strong></span>'
      + '    <span class="wcc-brand-mid">CAR\'ds</span>'
      + '    <span class="wcc-suit-pill">' + suitGlyph(card.suit) + ' ' + esc(card.cls) + '</span>'
      + '  </div>'
      + '  <div class="wcc-viewport">'
      +      mediaHtml
      + '    <span class="wcc-hp-tag">' + esc(card.totalHp) + ' HP</span>'
      + '    <span class="wcc-plate-tag">' + esc(card.plate) + '</span>'
      + '  </div>'
      + '  <div class="wcc-identity">'
      + '    <div class="wcc-owner">' + esc(card.owner) + '</div>'
      + '    <div class="wcc-model">' + esc(card.carLabel) + ' // ' + esc(card.rarity) + '</div>'
      + '  </div>'
      + '  <div class="wcc-powers">'
      +      bars.map(function (b) {
               return '<div class="wcc-pow-row" data-stat="' + b.k + '">'
                 + '<span class="wcc-pow-lbl">' + b.lbl + '</span>'
                 + '<span class="wcc-pow-track"><i style="width:' + clamp(b.val, 0, 100) + '%"></i></span>'
                 + '<strong class="wcc-pow-val">' + b.val + '</strong>'
                 + '</div>';
             }).join('')
      + '  </div>'
      + '  <div class="wcc-card-foot">'
      + '    <span>' + (card.uniques && card.uniques.length ? ('UNIQUES: ' + esc(card.uniques.join(', ').toUpperCase())) : 'STANDARD FORGE') + '</span>'
      + '    <span>' + esc(card.partsCount) + ' PARTS</span>'
      + '  </div>'
      + '</article>';
  }

  global.WotanCarCardsEngine = {
    CAR_SPECS: CAR_SPECS,
    MAX_NFSBUILD_BYTES: MAX_NFSBUILD_BYTES,
    validateNfsBuildClient: validateNfsBuildClient,
    computeCarCardStats: computeCarCardStats,
    renderCarCardHtml: renderCarCardHtml,
    buildCustomFrontSvg: buildCustomFrontSvg
  };
})(window);
