(function () {
  'use strict';

  const cfg = window.WOTAN_CONFIG || {};
  const BASE_PROFILES = {
    web: {
      w: 1280,
      h: 720,
      anchors: {
        car2:   { anchorX: 540, wheelbaseY: 555, targetW: 500, targetH: 250 },
        car1:   { anchorX: 930, wheelbaseY: 660, targetW: 660, targetH: 335 },
        avatar: { anchorX: 250, feetY: 720, targetH: 605 }
      }
    },
    mobile: {
      w: 540,
      h: 960,
      anchors: {
        car2:   { anchorX: 350, wheelbaseY: 635, targetW: 310, targetH: 165 },
        car1:   { anchorX: 315, wheelbaseY: 825, targetW: 410, targetH: 215 },
        avatar: { anchorX: 118, feetY: 955, targetH: 495 }
      }
    }
  };

  function defaultTransformsFor(front) {
    if (front === 'mobile') {
      return {
        skyline: { x: 0, y: -40, z: 1.08, px: 0.14, py: 0.08, visible: true, flipX: false },
        garage:  { x: 0, y: 0,   z: 1.12, px: 0.35, py: 0.22, visible: true, flipX: false },
        car2:    { x: 0, y: 0,   z: 1.00, px: 0.62, py: 0.35, visible: true, flipX: true },
        car1:    { x: 0, y: 0,   z: 1.00, px: 0.88, py: 0.48, visible: true, flipX: false },
        avatar:  { x: 0, y: 0,   z: 1.00, px: 1.18, py: 0.56, visible: true, flipX: false }
      };
    }
    return {
      skyline: { x: 0, y: 0, z: 1.08, px: 0.12, py: 0.08, visible: true, flipX: false },
      garage:  { x: 0, y: 0, z: 1.12, px: 0.35, py: 0.22, visible: true, flipX: false },
      car2:    { x: 0, y: 0, z: 1.00, px: 0.62, py: 0.35, visible: true, flipX: true },
      car1:    { x: 0, y: 0, z: 1.00, px: 0.88, py: 0.48, visible: true, flipX: false },
      avatar:  { x: 0, y: 0, z: 1.00, px: 1.20, py: 0.60, visible: true, flipX: false }
    };
  }

  const ETHNICITIES = {
    caucasian:   { label: 'Caucasiano', prompt: 'Caucasian European street racer' },
    afro:        { label: 'Afrodescendente', prompt: 'Black Afro-descendant street racer' },
    east_asian:  { label: 'Leste Asiático', prompt: 'East Asian street racer' },
    latino:      { label: 'Latino / Indígena', prompt: 'Latino / Indigenous Latin American street racer' },
    south_asian: { label: 'Sul-Asiático / Oriente Médio', prompt: 'South Asian / Middle Eastern street racer' }
  };

  const HAIR_STYLES = {
    short: { label: 'Cabelo Curto', slug: 'cabelo_curto' },
    long:  { label: 'Cabelo Longo', slug: 'cabelo_longo' },
    bald:  { label: 'Careca', slug: 'careca' }
  };

  const NOIR_PRESETS = {
    original: {
      garageEnabled: false, skylineEnabled: false, redEnabled: true, bgYellowEnabled: true,
      redBoost: 1.00, bgYellowAmount: 1.00, skylineOpacity: 0.85,
      curve: { black: 0, shadows: 0, mids: 0, highs: 0, white: 255 }
    },
    noir_soft: {
      garageEnabled: true, skylineEnabled: true, redEnabled: true, bgYellowEnabled: true,
      redBoost: 1.10, bgYellowAmount: 0.90, skylineOpacity: 0.55,
      curve: { black: 6, shadows: 14, mids: 4, highs: 8, white: 248 }
    },
    noir_classic: {
      garageEnabled: true, skylineEnabled: true, redEnabled: true, bgYellowEnabled: true,
      redBoost: 1.25, bgYellowAmount: 0.80, skylineOpacity: 0.48,
      curve: { black: 0, shadows: 4, mids: -6, highs: 14, white: 252 }
    },
    noir_cinema: {
      garageEnabled: true, skylineEnabled: true, redEnabled: true, bgYellowEnabled: true,
      redBoost: 1.35, bgYellowAmount: 0.85, skylineOpacity: 0.42,
      curve: { black: 4, shadows: -8, mids: -14, highs: 22, white: 255 }
    },
    bw_pure: {
      garageEnabled: true, skylineEnabled: true, redEnabled: false, bgYellowEnabled: false,
      redBoost: 0, bgYellowAmount: 0, skylineOpacity: 0.50,
      curve: { black: 4, shadows: 8, mids: 0, highs: 10, white: 250 }
    }
  };

  const SKIN_SWATCHES = [
    { v: 42, col: '#f5d2be' }, { v: 28, col: '#e7b89c' },
    { v: 14, col: '#d49d79' }, { v: 0,  col: '#bd815c' },
    { v: -14, col: '#9e6544' }, { v: -26, col: '#7f4d32' },
    { v: -38, col: '#603823' }, { v: -50, col: '#442617' }
  ];

  function getRootPrefix() {
    if (document.body.dataset.depth === 'root') return '/';
    const depth = Number(document.body.dataset.depth || '0');
    return depth > 0 ? '../'.repeat(depth) : '';
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function normalizeText(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function slugifyCarName(name) {
    return normalizeText(name)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function getDefaultAvatarConfig() {
    return {
      sex: 'male',
      ethnicity: 'caucasian',
      hair: 'short',
      skinShift: 0,
      countryName: 'Brazil',
      countryCode: 'br',
      applyFlag: true,
      car1: 'Nissan Skyline GT-R R34',
      car1Tint: '#1652c8',
      car1TintStrength: 85,
      car2: 'Honda Civic Si',
      car2Tint: '#ff6b00',
      car2TintStrength: 85
    };
  }

  // Shared Studio State
  const studio = {
    avatarCatalog: Array.isArray(cfg.AVATAR_CATALOG) ? cfg.AVATAR_CATALOG.slice() : [],
    carSprites: Object.assign({}, cfg.CAR_SPRITES || {}),
    manifestLoaded: false,

    rigProfiles: {
      web: { globalAmp: 1.0, transforms: defaultTransformsFor('web') },
      mobile: { globalAmp: 1.0, transforms: defaultTransformsFor('mobile') }
    },
    shirtMask: {
      thresh: 170,
      sat: 48,
      shade: 0.90,
      torsoBox: { top: 0.26, bot: 0.74, left: 0.16, right: 0.84 },
      flagWarp: true
    },
    chroma: {
      avatar: { tol: 42, despill: 0.85 },
      car1:   { tol: 42, despill: 0.70 },
      car2:   { tol: 42, despill: 0.70 },
      garage: { tol: 42, despill: 0.65, enabled: true }
    },
    masterBg: { enabled: true, color: '#000000' },
    skylineOpacity: 0.55,
    noir: {
      preset: 'noir_soft',
      garageEnabled: true,
      skylineEnabled: true,
      redEnabled: true,
      redBoost: 1.10,
      bgYellowEnabled: true,
      bgYellowAmount: 0.90,
      curve: { black: 6, shadows: 14, mids: 4, highs: 8, white: 248 }
    },

    userAvatar: getDefaultAvatarConfig(),
    rawLayers: {
      skyline: null,
      garage: null
    },
    processedLayers: {
      skyline: null,
      garage: null
    },
    avatarImgCache: new Map(),
    avatarProcessedCache: new Map(),
    carRawCache: new Map(),
    carTintCache: new Map(),
    flagImgCache: new Map(),
    inflightPromises: new Map(),
    customFlagImg: null,

    pilotRegistry: new Map(),
    miniCanvasRefs: new Map(),
    popup: {
      el: null,
      inst: null,
      pilot: null,
      avatarCfg: null,
      pinned: false,
      hoverTimer: null,
      closeTimer: null,
      pointerOverPopup: false,
      pointerInsideCanvas: false,
      delegatedBound: false
    },

    instances: new Set(),
    rafRunning: false,
    time: 0
  };

  // =========================================================================
  // COUNTRY RESOLUTION (ALL 249 COUNTRIES + PORTUGUESE ALIASES)
  // =========================================================================
  function resolveCountry(query) {
    const raw = String(query || '').trim();
    const norm = normalizeText(raw);
    const list = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
    const aliases = cfg.COUNTRY_ALIASES || {};

    if (!norm) return { name: 'Brazil', code: 'br' };

    if (aliases[norm]) {
      const code = aliases[norm];
      const matched = list.find(c => c.code === code);
      return { name: matched ? matched.name : raw, code };
    }

    const exactCode = list.find(c => c.code === norm);
    if (exactCode) return { name: exactCode.name, code: exactCode.code };

    const exactName = list.find(c => normalizeText(c.name) === norm);
    if (exactName) return { name: exactName.name, code: exactName.code };

    const starts = list.find(c => normalizeText(c.name).startsWith(norm));
    if (starts) return { name: starts.name, code: starts.code };

    const contains = list.find(c => normalizeText(c.name).includes(norm));
    if (contains) return { name: contains.name, code: contains.code };

    return { name: raw, code: '' };
  }

  function filterCountries(query) {
    const norm = normalizeText(query);
    const list = Array.isArray(cfg.COUNTRIES) ? cfg.COUNTRIES : [];
    const aliases = cfg.COUNTRY_ALIASES || {};
    if (!norm) return list.slice(0, 30);

    const aliasCode = aliases[norm];
    const results = [];
    const seen = new Set();

    if (aliasCode) {
      const m = list.find(c => c.code === aliasCode);
      if (m) {
        results.push(m);
        seen.add(m.code);
      }
    }

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (seen.has(c.code)) continue;
      if (normalizeText(c.name).includes(norm) || c.code === norm) {
        results.push(c);
        seen.add(c.code);
        if (results.length >= 40) break;
      }
    }
    return results;
  }

  // =========================================================================
  // PROCEDURAL FLAG CANVAS + FLAGCDN CORS LOADER FOR ALL 249 COUNTRIES
  // =========================================================================
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 512;
  flagCanvas.height = 320;
  const flagCtx = flagCanvas.getContext('2d');
  let activeFlagKey = '';

  function drawStar(c, cx, cy, spikes, outerR, innerR, color) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    c.beginPath();
    c.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      c.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      c.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function drawProceduralFlagFallback(codeUpper, name) {
    const w = flagCanvas.width;
    const h = flagCanvas.height;
    const c = flagCtx;
    c.clearRect(0, 0, w, h);

    switch (codeUpper) {
      case 'BR': {
        c.fillStyle = '#009c3b'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffdf00';
        c.beginPath(); c.moveTo(w * 0.5, h * 0.11); c.lineTo(w * 0.89, h * 0.5);
        c.lineTo(w * 0.5, h * 0.89); c.lineTo(w * 0.11, h * 0.5); c.closePath(); c.fill();
        c.save(); c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.27, 0, Math.PI * 2);
        c.fillStyle = '#002776'; c.fill(); c.clip();
        c.strokeStyle = '#ffffff'; c.lineWidth = h * 0.055;
        c.beginPath(); c.arc(w * 0.44, h * 0.96, h * 0.54, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
        c.restore();
        break;
      }
      case 'US': {
        const sh = h / 13;
        for (let i = 0; i < 13; i++) {
          c.fillStyle = i % 2 === 0 ? '#b22234' : '#ffffff';
          c.fillRect(0, i * sh, w, sh + 1);
        }
        const cw = w * 0.42, ch = sh * 7;
        c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, cw, ch);
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 6; col++) {
            drawStar(c, (col + 0.5) * (cw / 6), (row + 0.5) * (ch / 5), 5, 6, 2.5, '#ffffff');
          }
        }
        break;
      }
      case 'JP': {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#bc002d'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.29, 0, Math.PI * 2); c.fill();
        break;
      }
      case 'DE': {
        c.fillStyle = '#111111'; c.fillRect(0, 0, w, h / 3);
        c.fillStyle = '#dd0000'; c.fillRect(0, h / 3, w, h / 3);
        c.fillStyle = '#ffce00'; c.fillRect(0, (h * 2) / 3, w, h / 3 + 1);
        break;
      }
      case 'IT': {
        c.fillStyle = '#009246'; c.fillRect(0, 0, w / 3, h);
        c.fillStyle = '#ffffff'; c.fillRect(w / 3, 0, w / 3, h);
        c.fillStyle = '#ce2b37'; c.fillRect((w * 2) / 3, 0, w / 3 + 1, h);
        break;
      }
      case 'FR': {
        c.fillStyle = '#002395'; c.fillRect(0, 0, w / 3, h);
        c.fillStyle = '#ffffff'; c.fillRect(w / 3, 0, w / 3, h);
        c.fillStyle = '#ed2939'; c.fillRect((w * 2) / 3, 0, w / 3 + 1, h);
        break;
      }
      case 'GB': {
        c.fillStyle = '#012169'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff'; c.lineWidth = h * 0.19;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
        c.strokeStyle = '#c8102e'; c.lineWidth = h * 0.09;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
        c.fillStyle = '#ffffff'; c.fillRect(w * 0.41, 0, w * 0.18, h); c.fillRect(0, h * 0.38, w, h * 0.24);
        c.fillStyle = '#c8102e'; c.fillRect(w * 0.445, 0, w * 0.11, h); c.fillRect(0, h * 0.43, w, h * 0.14);
        break;
      }
      default: {
        // Deterministic clean emblem fallback while CDN loads or if offline
        let hash = 0;
        const txt = codeUpper || name || 'WR';
        for (let i = 0; i < txt.length; i++) hash = (hash * 31 + txt.charCodeAt(i)) >>> 0;
        const pal = ['#e10600', '#0055cc', '#009c3b', '#ff8c00', '#1d3557', '#c8102e'];
        c.fillStyle = pal[hash % pal.length];
        c.fillRect(0, 0, w, h / 3);
        c.fillStyle = '#ffffff';
        c.fillRect(0, h / 3, w, h / 3);
        c.fillStyle = pal[(hash + 2) % pal.length];
        c.fillRect(0, (h * 2) / 3, w, h / 3 + 1);
        c.fillStyle = '#111111';
        c.font = 'bold 78px Orbitron, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText((codeUpper || txt.slice(0, 3)).toUpperCase(), w / 2, h / 2);
        break;
      }
    }
  }

  function clearProcessedCacheForFlag(flagKey) {
    if (!flagKey) return;
    const token = `|${flagKey}|`;
    for (const k of Array.from(studio.avatarProcessedCache.keys())) {
      if (k.includes(token)) studio.avatarProcessedCache.delete(k);
    }
  }

  function ensureFlagTexture(code, countryName, onReady) {
    const cleanCode = String(code || '').trim().toLowerCase();
    const key = studio.customFlagImg ? 'CUSTOM' : (cleanCode || ('TXT_' + normalizeText(countryName)));
    if (activeFlagKey === key) return;
    activeFlagKey = key;

    if (studio.customFlagImg) {
      flagCtx.clearRect(0, 0, flagCanvas.width, flagCanvas.height);
      flagCtx.drawImage(studio.customFlagImg, 0, 0, flagCanvas.width, flagCanvas.height);
      clearProcessedCacheForFlag('CUSTOM');
      if (onReady) onReady();
      return;
    }

    drawProceduralFlagFallback(cleanCode.toUpperCase(), countryName);

    if (!cleanCode) return;

    if (studio.flagImgCache.has(cleanCode)) {
      const cached = studio.flagImgCache.get(cleanCode);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        try {
          flagCtx.clearRect(0, 0, flagCanvas.width, flagCanvas.height);
          flagCtx.drawImage(cached, 0, 0, flagCanvas.width, flagCanvas.height);
          // Test CORS readability before caching
          flagCtx.getImageData(0, 0, 1, 1);
          if (onReady) onReady();
          return;
        } catch (e) {
          drawProceduralFlagFallback(cleanCode.toUpperCase(), countryName);
        }
      }
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      studio.flagImgCache.set(cleanCode, img);
      clearProcessedCacheForFlag(key);
      if (activeFlagKey === key) {
        try {
          flagCtx.clearRect(0, 0, flagCanvas.width, flagCanvas.height);
          flagCtx.drawImage(img, 0, 0, flagCanvas.width, flagCanvas.height);
          flagCtx.getImageData(0, 0, 1, 1);
        } catch (e) {
          drawProceduralFlagFallback(cleanCode.toUpperCase(), countryName);
        }
      }
      redrawAllMiniAvatarCanvases();
      if (onReady) onReady();
    };
    img.onerror = () => {
      studio.flagImgCache.set(cleanCode, null);
    };
    img.src = `https://flagcdn.com/w320/${cleanCode}.png`;
  }

  // =========================================================================
  // CHROMA-KEY + NOIR CURVES + AVATAR SHIRT FLAG + CAR PAINT TINT ENGINES
  // =========================================================================
  function chromaKeyImage(img, tol = 42, despill = 0.75, isGarage = false, enabled = true, keyColor = 'green') {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const kctx = c.getContext('2d', { willReadFrequently: true });
    kctx.drawImage(img, 0, 0, w, h);

    if (!enabled) {
      return { canvas: c, bounds: { x: 0, y: 0, w, h }, transparencyRatio: 0 };
    }

    const imgData = kctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const total = w * h;

    let preAlphaCount = 0;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] < 240) preAlphaCount++;
    }
    const alreadyTransparent = (preAlphaCount / total) > 0.03;

    const getKeyExcess = (r, g, b) => keyColor === 'magenta' ? (Math.min(r, b) - g) : (g - Math.max(r, b));
    const isKeyPixel = (r, g, b, threshold) => {
      const ex = getKeyExcess(r, g, b);
      return keyColor === 'magenta' ? (ex > threshold && r > 70 && b > 70) : (ex > threshold && g > 70);
    };

    if (!alreadyTransparent) {
      const keyedMask = new Uint8Array(total);
      if (isGarage) {
        for (let idx = 0; idx < total; idx++) {
          const i = idx * 4;
          if (isKeyPixel(d[i], d[i + 1], d[i + 2], tol)) {
            keyedMask[idx] = 1;
            d[i + 3] = 0;
          }
        }
      } else {
        const queue = new Int32Array(total);
        let qHead = 0, qTail = 0;
        const trySeed = idx => {
          if (keyedMask[idx]) return;
          const i = idx * 4;
          if (isKeyPixel(d[i], d[i + 1], d[i + 2], tol * 0.82)) {
            keyedMask[idx] = 1;
            queue[qTail++] = idx;
          }
        };
        for (let x = 0; x < w; x++) { trySeed(x); trySeed((h - 1) * w + x); }
        for (let y = 1; y < h - 1; y++) { trySeed(y * w); trySeed(y * w + (w - 1)); }
        while (qHead < qTail) {
          const idx = queue[qHead++];
          d[idx * 4 + 3] = 0;
          const cx = idx % w, cy = (idx - cx) / w;
          const neighbors = [cx > 0 ? idx - 1 : -1, cx < w - 1 ? idx + 1 : -1, cy > 0 ? idx - w : -1, cy < h - 1 ? idx + w : -1];
          for (let n = 0; n < 4; n++) {
            const nIdx = neighbors[n];
            if (nIdx < 0 || keyedMask[nIdx]) continue;
            const ni = nIdx * 4;
            if (isKeyPixel(d[ni], d[ni + 1], d[ni + 2], tol)) {
              keyedMask[nIdx] = 1;
              queue[qTail++] = nIdx;
            }
          }
        }
      }

      for (let idx = 0; idx < total; idx++) {
        if (keyedMask[idx]) continue;
        const i = idx * 4;
        if (d[i + 3] < 8) continue;
        const cx = idx % w, cy = (idx - cx) / w;
        const nearKey =
          (cx > 0 && keyedMask[idx - 1]) || (cx < w - 1 && keyedMask[idx + 1]) ||
          (cy > 0 && keyedMask[idx - w]) || (cy < h - 1 && keyedMask[idx + w]);
        let r = d[i], g = d[i + 1], b = d[i + 2];
        const ex = getKeyExcess(r, g, b);
        if (nearKey && ex > tol * 0.25) {
          const fade = Math.max(0, Math.min(1, 1 - (ex - tol * 0.25) / (tol * 0.95)));
          d[i + 3] = Math.round(d[i + 3] * fade);
        }
        if (despill > 0 && ex > 4) {
          if (keyColor === 'magenta') {
            const cut = (Math.min(r, b) - g) * despill * (nearKey ? 1.0 : 0.6);
            d[i] = Math.max(0, Math.round(r - cut));
            d[i + 2] = Math.max(0, Math.round(b - cut));
          } else {
            const cut = (g - Math.max(r, b)) * despill * (nearKey ? 1.0 : 0.6);
            d[i + 1] = Math.max(0, Math.round(g - cut));
          }
        }
      }
      kctx.putImageData(imgData, 0, 0);
    }

    let minX = w, minY = h, maxX = 0, maxY = 0, transparentCount = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = d[(y * w + x) * 4 + 3];
        if (a < 25) transparentCount++;
        else {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const bounds = (!isGarage && maxX > minX && maxY > minY)
      ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
      : { x: 0, y: 0, w, h };

    return { canvas: c, bounds, transparencyRatio: transparentCount / total };
  }

  function getCurvePoints(curve) {
    const clamp = v => Math.max(0, Math.min(255, v));
    return [
      { x: 0,   y: clamp(curve.black) },
      { x: 64,  y: clamp(64 + curve.shadows) },
      { x: 128, y: clamp(128 + curve.mids) },
      { x: 192, y: clamp(192 + curve.highs) },
      { x: 255, y: clamp(curve.white) }
    ];
  }

  function buildToneCurveLUT(curve) {
    const pts = getCurvePoints(curve);
    const n = pts.length;
    const dx = [], dy = [], m = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1].x - pts[i].x;
      dy[i] = pts[i + 1].y - pts[i].y;
      m[i] = dy[i] / dx[i];
    }
    const tangents = new Array(n);
    tangents[0] = m[0];
    tangents[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      tangents[i] = (m[i - 1] * m[i] <= 0) ? 0 : (m[i - 1] + m[i]) * 0.5;
    }
    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(m[i]) < 1e-6) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const a = tangents[i] / m[i];
        const b = tangents[i + 1] / m[i];
        const h = Math.hypot(a, b);
        if (h > 3) {
          const t = 3 / h;
          tangents[i] = t * a * m[i];
          tangents[i + 1] = t * b * m[i];
        }
      }
    }
    const lut = new Uint8Array(256);
    for (let x = 0; x < 256; x++) {
      let seg = 0;
      while (seg < n - 2 && x > pts[seg + 1].x) seg++;
      const x0 = pts[seg].x, x1 = pts[seg + 1].x;
      const y0 = pts[seg].y, y1 = pts[seg + 1].y;
      const h = x1 - x0;
      const t = (x - x0) / h;
      const t2 = t * t, t3 = t2 * t;
      const y =
        (2 * t3 - 3 * t2 + 1) * y0 +
        (t3 - 2 * t2 + t) * h * tangents[seg] +
        (-2 * t3 + 3 * t2) * y1 +
        (t3 - t2) * h * tangents[seg + 1];
      lut[x] = Math.max(0, Math.min(255, Math.round(y)));
    }
    return lut;
  }

  function applyNoirFilter(sourceCanvasOrImg, opts = {}) {
    const enabled = opts.enabled !== false;
    const curve = opts.curve || studio.noir.curve;
    const allowRed = Boolean(opts.allowRed);
    const redBoost = opts.redBoost !== undefined ? opts.redBoost : 1.10;
    const allowYellow = Boolean(opts.allowYellow);
    const yellowAmount = opts.yellowAmount !== undefined ? opts.yellowAmount : 0.90;

    const w = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
    const h = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const fctx = c.getContext('2d', { willReadFrequently: true });
    fctx.drawImage(sourceCanvasOrImg, 0, 0, w, h);

    if (!enabled) return c;

    const lut = buildToneCurveLUT(curve);
    const imgData = fctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lumIdx = Math.max(0, Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));
      const noir = lut[lumIdx];
      const maxGB = Math.max(g, b);
      const redDiff = r - maxGB;
      const isCleanRed = allowRed && redBoost > 0 && r > 58 && redDiff > 26 && r > g * 1.38 && r > b * 1.38;
      const warmSpread = Math.min(r, g) - b;
      const isWarmWindowLight = allowYellow && yellowAmount > 0 && r > 88 && g > 68 && warmSpread > 14 && r >= g * 0.85 && r <= g * 1.7;

      if (isCleanRed) {
        const strength = Math.min(1, ((redDiff - 26) / 60) * redBoost);
        const targetR = Math.min(255, Math.round(noir * 0.35 + r * 0.80));
        const targetG = Math.round(noir * 0.25 + g * 0.16);
        const targetB = Math.round(noir * 0.25 + b * 0.16);
        d[i]     = Math.round(noir * (1 - strength) + targetR * strength);
        d[i + 1] = Math.round(noir * (1 - strength) + targetG * strength);
        d[i + 2] = Math.round(noir * (1 - strength) + targetB * strength);
      } else if (isWarmWindowLight) {
        const wStrength = Math.min(1, (warmSpread - 14) / 46) * yellowAmount;
        const targetR = Math.min(255, Math.round(noir * 0.25 + r * 0.86));
        const targetG = Math.min(255, Math.round(noir * 0.25 + g * 0.82));
        const targetB = Math.min(255, Math.round(noir * 0.25 + b * 0.60));
        d[i]     = Math.round(noir * (1 - wStrength) + targetR * wStrength);
        d[i + 1] = Math.round(noir * (1 - wStrength) + targetG * wStrength);
        d[i + 2] = Math.round(noir * (1 - wStrength) + targetB * wStrength);
      } else {
        d[i] = noir;
        d[i + 1] = noir;
        d[i + 2] = noir;
      }
    }
    fctx.putImageData(imgData, 0, 0);
    return c;
  }

  function reprocessEnvironmentLayers() {
    if (studio.rawLayers.skyline) {
      const processed = applyNoirFilter(studio.rawLayers.skyline, {
        enabled: studio.noir.skylineEnabled,
        curve: studio.noir.curve,
        allowRed: false,
        redBoost: 0,
        allowYellow: studio.noir.bgYellowEnabled,
        yellowAmount: studio.noir.bgYellowAmount
      });
      studio.processedLayers.skyline = processed;
    }
    if (studio.rawLayers.garage) {
      const k = chromaKeyImage(
        studio.rawLayers.garage,
        studio.chroma.garage.tol,
        studio.chroma.garage.despill,
        true,
        studio.chroma.garage.enabled,
        'green'
      );
      studio.processedLayers.garage = applyNoirFilter(k.canvas, {
        enabled: studio.noir.garageEnabled,
        curve: studio.noir.curve,
        allowRed: studio.noir.redEnabled,
        redBoost: studio.noir.redBoost,
        allowYellow: false
      });
    }
  }

  function isSkinToneYCbCr(r, g, b) {
    const lum = (r + g + b) / 3;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return cr >= 133 && cr <= 178 && cb >= 76 && cb <= 129 && lum > 30 && (r - b) > 16;
  }

  function buildCharacterVariant(entry, withFlag, skinShiftVal) {
    const src = entry.spriteCanvas;
    const b = entry.bounds;
    const w = b.w, h = b.h;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, b.x, b.y, w, h, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    const tb = studio.shirtMask.torsoBox;
    const sx0 = Math.floor(tb.left * w);
    const sy0 = Math.floor(tb.top * h);
    const sx1 = Math.floor(tb.right * w);
    const sy1 = Math.floor(tb.bot * h);

    const thresh = studio.shirtMask.thresh;
    const maxSat = studio.shirtMask.sat;
    const shadeStr = studio.shirtMask.shade;
    const skinShift = Number(skinShiftVal || 0);

    const shirtMask = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qHead = 0, qTail = 0;

    const seedX0 = Math.floor(sx0 + (sx1 - sx0) * 0.25);
    const seedX1 = Math.floor(sx0 + (sx1 - sx0) * 0.75);
    const seedY0 = Math.floor(sy0 + (sy1 - sy0) * 0.12);
    const seedY1 = Math.floor(sy0 + (sy1 - sy0) * 0.65);

    for (let y = seedY0; y < seedY1; y++) {
      for (let x = seedX0; x < seedX1; x++) {
        const idx = y * w + x;
        const i = idx * 4;
        if (d[i + 3] < 120) continue;
        const r = d[i], g = d[i + 1], bl = d[i + 2];
        const sat = Math.max(r, g, bl) - Math.min(r, g, bl);
        const lum = (r + g + bl) / 3;
        if (lum >= thresh - 25 && sat < maxSat * 0.85 && !isSkinToneYCbCr(r, g, bl)) {
          shirtMask[idx] = 1;
          queue[qTail++] = idx;
        }
      }
    }

    const foldMinLum = Math.max(62, thresh - 82);
    while (qHead < qTail) {
      const idx = queue[qHead++];
      const cx = idx % w, cy = (idx - cx) / w;
      const neighbors = [
        cx > sx0 ? idx - 1 : -1,
        cx < sx1 - 1 ? idx + 1 : -1,
        cy > sy0 ? idx - w : -1,
        cy < sy1 - 1 ? idx + w : -1
      ];
      for (let k = 0; k < 4; k++) {
        const nIdx = neighbors[k];
        if (nIdx < 0 || shirtMask[nIdx]) continue;
        const ni = nIdx * 4;
        if (d[ni + 3] < 40) continue;
        const r = d[ni], g = d[ni + 1], bl = d[ni + 2];
        const sat = Math.max(r, g, bl) - Math.min(r, g, bl);
        const lum = (r + g + bl) / 3;
        if (lum >= foldMinLum && sat <= maxSat && !isSkinToneYCbCr(r, g, bl)) {
          shirtMask[nIdx] = 1;
          queue[qTail++] = nIdx;
        }
      }
    }

    let mMinX = w, mMinY = h, mMaxX = 0, mMaxY = 0;
    for (let y = sy0; y < sy1; y++) {
      for (let x = sx0; x < sx1; x++) {
        if (shirtMask[y * w + x]) {
          if (x < mMinX) mMinX = x;
          if (x > mMaxX) mMaxX = x;
          if (y < mMinY) mMinY = y;
          if (y > mMaxY) mMaxY = y;
        }
      }
    }

    let fData = null;
    if (withFlag && mMaxX > mMinX && mMaxY > mMinY) {
      const mw = mMaxX - mMinX + 1;
      const mh = mMaxY - mMinY + 1;
      // Preserve flag aspect ratio (cover-fit on chest) so emblems like Japan's circle never stretch into ovals
      const fW = flagCanvas.width;
      const fH = flagCanvas.height;
      const fitScale = Math.max(mw / fW, mh / fH);
      const srcW = Math.min(fW, mw / fitScale);
      const srcH = Math.min(fH, mh / fitScale);
      const srcX = (fW - srcW) * 0.5;
      const srcY = (fH - srcH) * 0.5;

      const tmpFlag = document.createElement('canvas');
      tmpFlag.width = w;
      tmpFlag.height = h;
      const tfCtx = tmpFlag.getContext('2d', { willReadFrequently: true });
      if (studio.shirtMask.flagWarp) {
        const slices = 32;
        const sliceH = mh / slices;
        for (let s = 0; s < slices; s++) {
          const t = s / slices;
          const curve = Math.sin(t * Math.PI) * 14;
          tfCtx.drawImage(
            flagCanvas,
            srcX, srcY + (s / slices) * srcH, srcW, srcH / slices,
            mMinX - curve * 0.5, mMinY + s * sliceH, mw + curve, sliceH + 1.5
          );
        }
      } else {
        tfCtx.drawImage(flagCanvas, srcX, srcY, srcW, srcH, mMinX, mMinY, mw, mh);
      }
      fData = tfCtx.getImageData(0, 0, w, h).data;
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const i = idx * 4;
        if (d[i + 3] < 20) continue;
        let r = d[i], g = d[i + 1], bl = d[i + 2];
        const lum = (r + g + bl) / 3;

        if (shirtMask[idx]) {
          if (withFlag && fData) {
            const normLum = Math.max(0.28, Math.min(1.08, lum / 228));
            const shade = (1 - shadeStr) + shadeStr * normLum;
            const fr = Math.min(255, fData[i] * shade);
            const fg = Math.min(255, fData[i + 1] * shade);
            const fb = Math.min(255, fData[i + 2] * shade);
            const isEdge =
              (x > 0 && !shirtMask[idx - 1]) || (x < w - 1 && !shirtMask[idx + 1]) ||
              (y > 0 && !shirtMask[idx - w]) || (y < h - 1 && !shirtMask[idx + w]);
            const blend = isEdge ? 0.72 : 1.0;
            r  = Math.round(r * (1 - blend) + fr * blend);
            g  = Math.round(g * (1 - blend) + fg * blend);
            bl = Math.round(bl * (1 - blend) + fb * blend);
          }
        } else if (skinShift !== 0 && isSkinToneYCbCr(r, g, bl)) {
          const factor = 1 + (skinShift / 100);
          r  = Math.max(0, Math.min(255, Math.round(r * factor)));
          g  = Math.max(0, Math.min(255, Math.round(g * factor)));
          bl = Math.max(0, Math.min(255, Math.round(bl * factor)));
        }

        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = bl;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return out;
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#ffffff').replace('#', '');
    if (clean.length !== 6) return { r: 255, g: 255, b: 255 };
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0
    };
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Real-time Car Paint TINT engine: tints white-painted car sprites while preserving dark tires, glass, lights & gloss!
  function getTintedCarCanvas(carName, hexColor, tintStrength = 85) {
    const rawEntry = studio.carRawCache.get(carName);
    if (!rawEntry || !rawEntry.spriteCanvas) return null;

    const cleanHex = String(hexColor || '#ffffff').toLowerCase();
    const strength = Math.max(0, Math.min(100, Number(tintStrength || 0)));
    if (cleanHex === '#ffffff' || strength <= 1) return rawEntry;

    const cacheKey = `${carName}|${cleanHex}|${Math.round(strength)}|${studio.chroma.car1.tol}`;
    if (studio.carTintCache.has(cacheKey)) return studio.carTintCache.get(cacheKey);

    const src = rawEntry.spriteCanvas;
    const b = rawEntry.bounds;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const tctx = out.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(src, 0, 0);

    const imgData = tctx.getImageData(0, 0, out.width, out.height);
    const d = imgData.data;
    const cw = out.width, ch = out.height;
    const rgb = hexToRgb(cleanHex);
    const sNorm = strength / 100;

    // Precompute dark-tire / wheel-well map on a 4px grid so chrome rims inside black tires stay unpainted
    const gw = Math.ceil(cw / 4), gh = Math.ceil(ch / 4);
    const darkGrid = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) {
      const py = Math.min(ch - 1, gy * 4);
      for (let gx = 0; gx < gw; gx++) {
        const px = Math.min(cw - 1, gx * 4);
        const idx = (py * cw + px) * 4;
        if (d[idx + 3] > 20) {
          const l = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
          if (l < 44) darkGrid[gy * gw + gx] = 1;
        }
      }
    }
    const isRimPixel = (x, y) => {
      if (y < ch * 0.42) return false;
      const gx = x >> 2, gy = y >> 2;
      let dirs = 0;
      const dirsList = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let k = 0; k < 4; k++) {
        const dx = dirsList[k][0], dy = dirsList[k][1];
        for (let step = 1; step <= 8; step++) {
          const nx = gx + dx * step, ny = gy + dy * step;
          if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) break;
          if (darkGrid[ny * gw + nx]) { dirs++; break; }
        }
      }
      return dirs >= 3;
    };

    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4;
        if (d[i + 3] < 20) continue;
        const r = d[i], g = d[i + 1], bl = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
        const sat = Math.max(r, g, bl) - Math.min(r, g, bl);

        if (isRimPixel(x, y)) continue;

        const neutralMask = 1 - smoothstep(18, 42, sat);
        const darkMask = smoothstep(78, 128, lum);
        const specMask = 1 - smoothstep(228, 255, lum) * 0.62;
        const w = neutralMask * darkMask * specMask * sNorm;
        if (w <= 0.01) continue;

        const normL = Math.max(0.18, Math.min(1.08, lum / 215));
        const tr = Math.min(255, rgb.r * normL * 1.06);
        const tg = Math.min(255, rgb.g * normL * 1.06);
        const tb = Math.min(255, rgb.b * normL * 1.06);

        d[i]     = Math.round(r * (1 - w) + tr * w);
        d[i + 1] = Math.round(g * (1 - w) + tg * w);
        d[i + 2] = Math.round(bl * (1 - w) + tb * w);
      }
    }

    tctx.putImageData(imgData, 0, 0);
    const tintedEntry = { spriteCanvas: out, bounds: b };
    studio.carTintCache.set(cacheKey, tintedEntry);
    return tintedEntry;
  }

  // =========================================================================
  // ASSET LOADERS (AVATARES, CARS, GARAGE, SKYLINE)
  // =========================================================================
  function findAvatarCatalogEntry(sex, ethnicity, hair) {
    return studio.avatarCatalog.find(a => a.sex === sex && a.ethnicity === ethnicity && a.hair === hair) || null;
  }

  function pickValidAvatarSelection(desired) {
    const list = studio.avatarCatalog;
    if (!list.length) return desired;
    const exact = findAvatarCatalogEntry(desired.sex, desired.ethnicity, desired.hair);
    if (exact) return desired;
    const sameSexEth = list.find(a => a.sex === desired.sex && a.ethnicity === desired.ethnicity);
    if (sameSexEth) return Object.assign({}, desired, { hair: sameSexEth.hair });
    const sameSex = list.find(a => a.sex === desired.sex);
    if (sameSex) return Object.assign({}, desired, { ethnicity: sameSex.ethnicity, hair: sameSex.hair });
    return Object.assign({}, desired, { sex: list[0].sex, ethnicity: list[0].ethnicity, hair: list[0].hair });
  }

  function loadImageUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = err => reject(err);
      img.src = url;
    });
  }

  async function ensureBaseEnvironmentLoaded() {
    const root = getRootPrefix();
    const promises = [];
    if (!studio.rawLayers.skyline) {
      promises.push(
        loadImageUrl(`${root}assets/parallax/skyline_bayview.png`).then(img => {
          studio.rawLayers.skyline = img;
        }).catch(() => {})
      );
    }
    if (!studio.rawLayers.garage) {
      promises.push(
        loadImageUrl(`${root}assets/parallax/garage_bayview.png`).then(img => {
          studio.rawLayers.garage = img;
        }).catch(() => {})
      );
    }
    if (!studio.manifestLoaded) {
      studio.manifestLoaded = true;
      promises.push(
        fetch(`${root}assets/avatares/manifest.json`).then(r => r.ok ? r.json() : null).then(arr => {
          if (Array.isArray(arr) && arr.length) studio.avatarCatalog = arr;
        }).catch(() => {})
      );
      promises.push(
        fetch(`${root}assets/cars/manifest.json`).then(r => r.ok ? r.json() : null).then(map => {
          if (map && typeof map === 'object') studio.carSprites = Object.assign({}, studio.carSprites, map);
        }).catch(() => {})
      );
    }
    await Promise.all(promises);
    reprocessEnvironmentLayers();
  }

  async function ensureAvatarLoaded(sex, ethnicity, hair) {
    const entryMeta = findAvatarCatalogEntry(sex, ethnicity, hair);
    if (!entryMeta) return null;
    const key = `av:${sex}_${ethnicity}_${hair}`;
    const cacheKey = `${sex}_${ethnicity}_${hair}`;
    if (studio.avatarImgCache.has(cacheKey)) return studio.avatarImgCache.get(cacheKey);
    if (studio.inflightPromises.has(key)) return studio.inflightPromises.get(key);

    const root = getRootPrefix();
    const p = loadImageUrl(`${root}assets/avatares/${entryMeta.file}`)
      .then(img => {
        const keyed = chromaKeyImage(img, studio.chroma.avatar.tol, studio.chroma.avatar.despill, false, true, 'green');
        const entry = { rawImg: img, spriteCanvas: keyed.canvas, bounds: keyed.bounds };
        studio.avatarImgCache.set(cacheKey, entry);
        redrawAllMiniAvatarCanvases();
        return entry;
      })
      .catch(() => null)
      .finally(() => { studio.inflightPromises.delete(key); });
    studio.inflightPromises.set(key, p);
    return p;
  }

  async function ensureCarLoaded(carName) {
    if (!carName) return null;
    if (studio.carRawCache.has(carName)) return studio.carRawCache.get(carName);
    const file = studio.carSprites[carName];
    if (!file) return null;
    const key = `car:${carName}`;
    if (studio.inflightPromises.has(key)) return studio.inflightPromises.get(key);
    const root = getRootPrefix();
    const p = loadImageUrl(`${root}assets/cars/${file}`)
      .then(img => {
        const keyed = chromaKeyImage(img, studio.chroma.car1.tol, studio.chroma.car1.despill, false, true, 'green');
        const entry = { rawImg: img, spriteCanvas: keyed.canvas, bounds: keyed.bounds };
        studio.carRawCache.set(carName, entry);
        return entry;
      })
      .catch(() => null)
      .finally(() => { studio.inflightPromises.delete(key); });
    studio.inflightPromises.set(key, p);
    return p;
  }

  function getProcessedAvatarCanvas(avatarCfg) {
    const valid = pickValidAvatarSelection(avatarCfg);
    const key = `${valid.sex}_${valid.ethnicity}_${valid.hair}`;
    const rawEntry = studio.avatarImgCache.get(key);
    if (!rawEntry) return null;

    ensureFlagTexture(valid.countryCode, valid.countryName);
    const flagKey = valid.applyFlag ? (studio.customFlagImg ? 'CUSTOM' : (valid.countryCode || valid.countryName)) : 'WHITE';
    const procKey = `${key}|${flagKey}|${valid.skinShift}|${studio.shirtMask.thresh}|${studio.shirtMask.sat}|${studio.shirtMask.shade}|${studio.shirtMask.flagWarp}|${studio.shirtMask.torsoBox.top}|${studio.shirtMask.torsoBox.bot}|${studio.shirtMask.torsoBox.left}|${studio.shirtMask.torsoBox.right}`;
    if (studio.avatarProcessedCache.has(procKey)) {
      return studio.avatarProcessedCache.get(procKey);
    }
    const cv = buildCharacterVariant(rawEntry, Boolean(valid.applyFlag), valid.skinShift);
    studio.avatarProcessedCache.set(procKey, cv);
    return cv;
  }

  // =========================================================================
  // 2D PARALLAX COMPOSITION RENDERER (WEB 16:9 & MOBILE 9:16)
  // =========================================================================
  function drawSpriteBox(ctx, imgCanvas, bounds, dx, dy, dw, dh, flipX) {
    ctx.save();
    if (flipX) {
      ctx.translate(dx + dw / 2, dy + dh / 2);
      ctx.scale(-1, 1);
      ctx.drawImage(imgCanvas, bounds.x, bounds.y, bounds.w, bounds.h, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.drawImage(imgCanvas, bounds.x, bounds.y, bounds.w, bounds.h, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  function drawPendingCarBadge(ctx, carName, tintHex, dx, dy, dw, dh) {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 13, 18, 0.78)';
    ctx.strokeStyle = tintHex || '#e10600';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(dx + dw * 0.1, dy + dh * 0.35, dw * 0.8, dh * 0.42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(carName || 'CAR').toUpperCase(), dx + dw / 2, dy + dh * 0.53);
    ctx.fillStyle = '#ffdc78';
    ctx.font = 'bold 10px "Exo 2", sans-serif';
    ctx.fillText('PNG EM GERAÇÃO // RIG READY', dx + dw / 2, dy + dh * 0.67);
    ctx.restore();
  }

  function drawPendingAvatarBadge(ctx, avatarCfg, dx, dy, dw, dh) {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 13, 18, 0.78)';
    ctx.strokeStyle = '#00d0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(dx, dy + dh * 0.15, dw, dh * 0.72, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(avatarCfg.sex || 'male').toUpperCase()} • ${String(avatarCfg.ethnicity || '').toUpperCase()}`, dx + dw / 2, dy + dh * 0.45);
    ctx.fillStyle = '#ffdc78';
    ctx.font = 'bold 11px "Exo 2", sans-serif';
    ctx.fillText(`${String(avatarCfg.hair || 'short').toUpperCase()} • ${String(avatarCfg.countryName || 'Brazil').toUpperCase()}`, dx + dw / 2, dy + dh * 0.56);
    ctx.fillStyle = '#8e8ea0';
    ctx.font = 'bold 10px "Exo 2", sans-serif';
    ctx.fillText('UPLOAD assets/avatares/ PNGs', dx + dw / 2, dy + dh * 0.67);
    ctx.restore();
  }

  function renderCompositionToContext(targetCtx, outW, outH, opts = {}) {
    const front = opts.front === 'mobile' ? 'mobile' : 'web';
    const base = BASE_PROFILES[front];
    const profile = studio.rigProfiles[front] || studio.rigProfiles.web;
    const transforms = profile.transforms;
    const globalAmp = profile.globalAmp !== undefined ? profile.globalAmp : 1.0;

    const scaleX = outW / base.w;
    const scaleY = outH / base.h;

    const include = opts.include || {
      masterBg: studio.masterBg.enabled,
      skyline:  transforms.skyline.visible,
      garage:   transforms.garage.visible,
      car2:     transforms.car2.visible,
      car1:     transforms.car1.visible,
      avatar:   transforms.avatar.visible
    };

    const avatarCfg = opts.avatarConfig || studio.userAvatar;
    const useOffset = opts.useOffset !== undefined ? opts.useOffset : true;
    const curX = opts.curX || 0;
    const curY = opts.curY || 0;
    const drawDebug = Boolean(opts.drawDebug);

    const baseDx = useOffset ? (-curX * (front === 'mobile' ? 28 : 48) * globalAmp) : 0;
    const baseDy = useOffset ? (-curY * (front === 'mobile' ? 14 : 18) * globalAmp) : 0;

    targetCtx.save();
    targetCtx.clearRect(0, 0, outW, outH);
    targetCtx.scale(scaleX, scaleY);

    // 0. Master black backdrop
    if (include.masterBg) {
      targetCtx.fillStyle = studio.masterBg.color || '#000000';
      targetCtx.fillRect(0, 0, base.w, base.h);
    }

    // 1. Skyline (aspect-preserving cover fit for both 16:9 Web & 9:16 Mobile)
    if (include.skyline && studio.processedLayers.skyline) {
      const tr = transforms.skyline;
      const img = studio.processedLayers.skyline;
      const cover = Math.max(base.w / img.width, base.h / img.height) * tr.z;
      const dw = img.width * cover;
      const dh = img.height * cover;
      const dx = (base.w - dw) / 2 + tr.x + baseDx * tr.px;
      const dy = (base.h - dh) / 2 + tr.y + baseDy * tr.py;
      targetCtx.save();
      targetCtx.globalAlpha = studio.skylineOpacity;
      drawSpriteBox(targetCtx, img, { x: 0, y: 0, w: img.width, h: img.height }, dx, dy, dw, dh, tr.flipX);
      targetCtx.restore();
    }

    // 2. Garage
    if (include.garage && studio.processedLayers.garage) {
      const tr = transforms.garage;
      const img = studio.processedLayers.garage;
      const cover = Math.max(base.w / img.width, base.h / img.height) * tr.z;
      const dw = img.width * cover;
      const dh = img.height * cover;
      const dx = (base.w - dw) / 2 + tr.x + baseDx * tr.px;
      const dy = (base.h - dh) / 2 + tr.y + baseDy * tr.py;
      drawSpriteBox(targetCtx, img, { x: 0, y: 0, w: img.width, h: img.height }, dx, dy, dw, dh, tr.flipX);
    }

    // 3. Car 2 (Secondary)
    if (include.car2) {
      const tr = transforms.car2;
      const a = base.anchors.car2;
      const carEntry = getTintedCarCanvas(avatarCfg.car2, avatarCfg.car2Tint, avatarCfg.car2TintStrength);
      if (carEntry) {
        const b = carEntry.bounds;
        const sc = Math.min(a.targetW / b.w, a.targetH / b.h) * tr.z;
        const dw = b.w * sc, dh = b.h * sc;
        const dx = a.anchorX - dw / 2 + tr.x + baseDx * tr.px;
        const dy = a.wheelbaseY - dh + tr.y + baseDy * tr.py;
        drawSpriteBox(targetCtx, carEntry.spriteCanvas, b, dx, dy, dw, dh, tr.flipX);
      } else {
        const dw = a.targetW * tr.z, dh = a.targetH * tr.z;
        drawPendingCarBadge(targetCtx, avatarCfg.car2, avatarCfg.car2Tint, a.anchorX - dw / 2 + tr.x + baseDx * tr.px, a.wheelbaseY - dh + tr.y + baseDy * tr.py, dw, dh);
      }
    }

    // 4. Car 1 (Primary)
    if (include.car1) {
      const tr = transforms.car1;
      const a = base.anchors.car1;
      const carEntry = getTintedCarCanvas(avatarCfg.car1, avatarCfg.car1Tint, avatarCfg.car1TintStrength);
      if (carEntry) {
        const b = carEntry.bounds;
        const sc = Math.min(a.targetW / b.w, a.targetH / b.h) * tr.z;
        const dw = b.w * sc, dh = b.h * sc;
        const dx = a.anchorX - dw / 2 + tr.x + baseDx * tr.px;
        const dy = a.wheelbaseY - dh + tr.y + baseDy * tr.py;
        drawSpriteBox(targetCtx, carEntry.spriteCanvas, b, dx, dy, dw, dh, tr.flipX);
      } else {
        const dw = a.targetW * tr.z, dh = a.targetH * tr.z;
        drawPendingCarBadge(targetCtx, avatarCfg.car1, avatarCfg.car1Tint, a.anchorX - dw / 2 + tr.x + baseDx * tr.px, a.wheelbaseY - dh + tr.y + baseDy * tr.py, dw, dh);
      }
    }

    // 5. Avatar
    const charCanvas = include.avatar ? (opts.forceWhiteShirt ? buildCharacterVariantForExport(avatarCfg, false) : getProcessedAvatarCanvas(avatarCfg)) : null;
    if (include.avatar && charCanvas) {
      const tr = transforms.avatar;
      const a = base.anchors.avatar;
      const sc = (a.targetH / charCanvas.height) * tr.z;
      const dw = charCanvas.width * sc;
      const dh = charCanvas.height * sc;
      const dx = a.anchorX - dw / 2 + tr.x + baseDx * tr.px;
      const dy = a.feetY - dh + tr.y + baseDy * tr.py;
      drawSpriteBox(targetCtx, charCanvas, { x: 0, y: 0, w: charCanvas.width, h: charCanvas.height }, dx, dy, dw, dh, tr.flipX);
    } else if (include.avatar) {
      const tr = transforms.avatar;
      const a = base.anchors.avatar;
      const dw = 250 * tr.z;
      const dh = a.targetH * tr.z;
      drawPendingAvatarBadge(targetCtx, avatarCfg, a.anchorX - dw / 2 + tr.x + baseDx * tr.px, a.feetY - dh + tr.y + baseDy * tr.py, dw, dh);
    }

    if (drawDebug) {
      targetCtx.font = 'bold 11px monospace';
      targetCtx.setLineDash([6, 4]);
      const drawBox = (color, label, x, y, w, h) => {
        targetCtx.strokeStyle = color;
        targetCtx.strokeRect(x, y, w, h);
        targetCtx.fillStyle = color;
        targetCtx.fillText(label, x + 4, Math.max(12, y - 4));
      };
      const t2 = transforms.car2, a2 = base.anchors.car2;
      drawBox('#00d0ff', `CAR2 (${front.toUpperCase()})`, a2.anchorX - (a2.targetW * t2.z) / 2 + t2.x + baseDx * t2.px, a2.wheelbaseY - a2.targetH * t2.z + t2.y + baseDy * t2.py, a2.targetW * t2.z, a2.targetH * t2.z);
      const t1 = transforms.car1, a1 = base.anchors.car1;
      drawBox('#ff8c00', `CAR1 (${front.toUpperCase()})`, a1.anchorX - (a1.targetW * t1.z) / 2 + t1.x + baseDx * t1.px, a1.wheelbaseY - a1.targetH * t1.z + t1.y + baseDy * t1.py, a1.targetW * t1.z, a1.targetH * t1.z);
      const ta = transforms.avatar, aa = base.anchors.avatar;
      drawBox('#39ff14', `AVATAR (${front.toUpperCase()})`, aa.anchorX - 150 * ta.z + ta.x + baseDx * ta.px, aa.feetY - aa.targetH * ta.z + ta.y + baseDy * ta.py, 300 * ta.z, aa.targetH * ta.z);
      targetCtx.setLineDash([]);
    }

    targetCtx.restore();
  }

  function buildCharacterVariantForExport(avatarCfg, withFlag) {
    const valid = pickValidAvatarSelection(avatarCfg);
    const key = `${valid.sex}_${valid.ethnicity}_${valid.hair}`;
    const rawEntry = studio.avatarImgCache.get(key);
    if (!rawEntry) return null;
    ensureFlagTexture(valid.countryCode, valid.countryName);
    return buildCharacterVariant(rawEntry, withFlag, valid.skinShift);
  }

  // =========================================================================
  // ANIMATION LOOP FOR ALL MOUNTED STAGES
  // =========================================================================
  function startLoop() {
    if (studio.rafRunning) return;
    studio.rafRunning = true;
    const tick = () => {
      studio.time += 0.016;
      studio.instances.forEach(inst => {
        if (!document.body.contains(inst.canvas)) {
          studio.instances.delete(inst);
          return;
        }
        if (inst.mode === 'auto') {
          inst.targetX = Math.sin(studio.time * 0.72) * 0.75;
          inst.targetY = Math.cos(studio.time * 0.48) * 0.35;
        } else if (inst.mode === 'hybrid') {
          if (!inst.pointerActive) {
            inst.targetX = Math.sin(studio.time * 0.85) * 0.65;
            inst.targetY = Math.cos(studio.time * 0.55) * 0.30;
          }
        } else if (inst.mode === 'lock') {
          inst.targetX = 0;
          inst.targetY = 0;
        }
        inst.curX += (inst.targetX - inst.curX) * 0.09;
        inst.curY += (inst.targetY - inst.curY) * 0.09;

        const base = BASE_PROFILES[inst.front];
        if (inst.canvas.width !== base.w || inst.canvas.height !== base.h) {
          inst.canvas.width = base.w;
          inst.canvas.height = base.h;
        }
        const ctx = inst.canvas.getContext('2d');
        renderCompositionToContext(ctx, base.w, base.h, {
          front: inst.front,
          avatarConfig: inst.getAvatarConfig ? inst.getAvatarConfig() : studio.userAvatar,
          useOffset: true,
          curX: inst.curX,
          curY: inst.curY,
          drawDebug: Boolean(inst.showDebug)
        });
      });
      if (studio.instances.size > 0) {
        requestAnimationFrame(tick);
      } else {
        studio.rafRunning = false;
      }
    };
    requestAnimationFrame(tick);
  }

  function registerStageInstance(canvas, opts = {}) {
    const defaultFront = opts.front || (window.innerWidth <= 768 ? 'mobile' : 'web');
    const inst = {
      canvas,
      front: defaultFront,
      mode: opts.parallaxMode || 'mouse',
      showDebug: Boolean(opts.showDebug),
      targetX: 0,
      targetY: 0,
      curX: 0,
      curY: 0,
      getAvatarConfig: opts.getAvatarConfig || (() => studio.userAvatar)
    };
    const onPointer = (cx, cy) => {
      if (inst.mode !== 'mouse' && inst.mode !== 'hybrid') return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      inst.pointerActive = true;
      inst.targetX = Math.max(-1, Math.min(1, ((cx - r.left) / r.width) * 2 - 1));
      inst.targetY = Math.max(-1, Math.min(1, ((cy - r.top) / r.height) * 2 - 1));
    };
    canvas.addEventListener('mousemove', e => onPointer(e.clientX, e.clientY));
    canvas.addEventListener('mouseleave', () => {
      inst.pointerActive = false;
    });
    canvas.addEventListener('touchmove', e => {
      if (e.touches[0]) onPointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    studio.instances.add(inst);
    startLoop();
    return inst;
  }

  // =========================================================================
  // EXPORT HELPERS
  // =========================================================================
  function downloadCanvasPNG(c, filename) {
    const a = document.createElement('a');
    a.download = filename;
    a.href = c.toDataURL('image/png');
    a.click();
  }

  function exportAvatarPNG(avatarCfg, withFlag, cropTight = false, front = 'web') {
    const valid = pickValidAvatarSelection(avatarCfg);
    const charCv = buildCharacterVariantForExport(valid, withFlag);
    if (!charCv) return false;
    const hairSlug = (HAIR_STYLES[valid.hair] && HAIR_STYLES[valid.hair].slug) || valid.hair;
    const flagTag = withFlag ? (valid.countryCode || 'custom') : 'blusa_branca';
    if (cropTight) {
      downloadCanvasPNG(charCv, `nfsu2_avatar_${valid.sex}_${valid.ethnicity}_${hairSlug}_${flagTag}_sprite.png`);
      return true;
    }
    const base = BASE_PROFILES[front];
    const out = document.createElement('canvas');
    out.width = base.w;
    out.height = base.h;
    renderCompositionToContext(out.getContext('2d'), base.w, base.h, {
      front,
      avatarConfig: valid,
      include: { masterBg: false, skyline: false, garage: false, car2: false, car1: false, avatar: true },
      useOffset: false,
      forceWhiteShirt: !withFlag
    });
    downloadCanvasPNG(out, `nfsu2_avatar_${valid.sex}_${valid.ethnicity}_${hairSlug}_${flagTag}_${base.w}x${base.h}.png`);
    return true;
  }

  function exportCompositionPNG(avatarCfg, front = 'web', resW, resH, include, shirtMode = 'flag', useOffset = false, curX = 0, curY = 0) {
    const base = BASE_PROFILES[front];
    const w = resW || base.w;
    const h = resH || base.h;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    renderCompositionToContext(out.getContext('2d'), w, h, {
      front,
      avatarConfig: avatarCfg,
      include: include || { masterBg: true, skyline: true, garage: true, car2: true, car1: true, avatar: true },
      useOffset,
      curX,
      curY,
      forceWhiteShirt: shirtMode === 'white'
    });
    downloadCanvasPNG(out, `wotan_garage_${front}_${w}x${h}.png`);
  }

  // =========================================================================
  // REUSABLE UI WIDGETS: AVATAR + TYPED COUNTRY + NFSU2 CAR & TINT CONTROLS
  // =========================================================================
  function getAvailableOptionsFor(sex, ethnicity) {
    const list = studio.avatarCatalog;
    const sexes = [...new Set(list.map(a => a.sex))];
    const ethnicities = [...new Set(list.filter(a => a.sex === sex).map(a => a.ethnicity))];
    const hairs = [...new Set(list.filter(a => a.sex === sex && a.ethnicity === ethnicity).map(a => a.hair))];
    return { sexes, ethnicities, hairs };
  }

  function buildUserCustomizerHtml(avatarCfg, opts = {}) {
    const valid = pickValidAvatarSelection(avatarCfg);
    const avail = getAvailableOptionsFor(valid.sex, valid.ethnicity);
    const carsList = Array.isArray(cfg.CARS) ? cfg.CARS : Object.keys(studio.carSprites);
    const tintPresets = Array.isArray(cfg.CAR_TINT_PRESETS) ? cfg.CAR_TINT_PRESETS : [];

    const renderCarOptions = selected => carsList.map(c => {
      const hasPng = Boolean(studio.carSprites[c]);
      return `<option value="${escapeHtml(c)}" ${c === selected ? 'selected' : ''}>${escapeHtml(c)}${hasPng ? '' : ' (PNG pendente)'}</option>`;
    }).join('');

    const renderTintSwatches = (slot, activeHex) => tintPresets.map(p => `
      <button type="button" class="px-tint-swatch ${String(activeHex || '').toLowerCase() === p.hex.toLowerCase() ? 'active' : ''}"
        data-tint-slot="${slot}" data-tint-hex="${p.hex}" title="${escapeHtml(p.name)}"
        style="background:${p.hex};"></button>
    `).join('');

    return `
      <div class="px-cust-grid">
        <div class="px-cust-card">
          <div class="px-card-head">
            <span>01 // PILOT AVATAR (${studio.avatarCatalog.length} MODELOS EXISTENTES)</span>
          </div>
          <div class="px-btn-group-2">
            <button type="button" class="px-opt-btn ${valid.sex === 'male' ? 'active' : ''}" data-px-sex="male" ${avail.sexes.includes('male') ? '' : 'disabled'}>MASCULINO</button>
            <button type="button" class="px-opt-btn ${valid.sex === 'female' ? 'active' : ''}" data-px-sex="female" ${avail.sexes.includes('female') ? '' : 'disabled'}>FEMININO</button>
          </div>
          <label class="px-field-lbl">ETNIA DISPONÍVEL</label>
          <select class="pill-input px-select" data-px-eth>
            ${Object.keys(ETHNICITIES).map(k => {
              const ok = avail.ethnicities.includes(k);
              return `<option value="${k}" ${valid.ethnicity === k ? 'selected' : ''} ${ok ? '' : 'disabled'}>${escapeHtml(ETHNICITIES[k].label)}${ok ? '' : ' (sem PNG)'}</option>`;
            }).join('')}
          </select>
          <label class="px-field-lbl">CABELO (TRAVA DE CRÂNIO)</label>
          <div class="px-btn-group-3">
            ${['short', 'long', 'bald'].map(hKey => {
              const ok = avail.hairs.includes(hKey);
              return `<button type="button" class="px-opt-btn ${valid.hair === hKey ? 'active' : ''}" data-px-hair="${hKey}" ${ok ? '' : 'disabled'}>${escapeHtml(HAIR_STYLES[hKey].label)}</button>`;
            }).join('')}
          </div>
          <div class="px-range-head">
            <span>TOM DE PELE</span>
            <strong data-px-skin-lbl>${valid.skinShift > 0 ? '+' + valid.skinShift : valid.skinShift}%</strong>
          </div>
          <input type="range" class="px-range" data-px-skin min="-55" max="55" value="${valid.skinShift}">
          <div class="px-swatch-grid">
            ${SKIN_SWATCHES.map(s => `<button type="button" class="px-skin-swatch ${Number(valid.skinShift) === s.v ? 'active' : ''}" data-px-skin-swatch="${s.v}" style="background:${s.col};"></button>`).join('')}
          </div>
        </div>

        <div class="px-cust-card">
          <div class="px-card-head">
            <span>02 // BANDEIRA NA BLUSA (DIGITE QUALQUER PAÍS)</span>
            <label class="px-check-inline">
              <input type="checkbox" data-px-apply-flag ${valid.applyFlag ? 'checked' : ''}>
              <span>ATIVAR</span>
            </label>
          </div>
          <div class="px-country-wrap">
            <div class="px-country-input-row">
              <span class="px-flag-preview" data-px-flag-dot></span>
              <input type="text" class="pill-input px-country-input" data-px-country-input
                value="${escapeHtml(valid.countryName || 'Brazil')}"
                placeholder="Digite o país (ex: Brazil, Japão, Germany, Angola)...">
            </div>
            <div class="px-country-suggestions" data-px-country-list></div>
          </div>
          <div class="px-hint" data-px-country-resolved>País ativo: ${escapeHtml(valid.countryName || 'Brazil')} (${escapeHtml((valid.countryCode || '--').toUpperCase())})</div>

          <div class="px-card-head" style="margin-top:6px;">
            <span>03 // GARAGEM NFSU2 (31 CARROS + PAINT TINT)</span>
          </div>
          <div class="px-car-block">
            <label class="px-field-lbl">CARRO 1 — PRINCIPAL</label>
            <select class="pill-input px-select" data-px-car="car1">${renderCarOptions(valid.car1)}</select>
            <div class="px-tint-row">
              <div class="px-tint-swatches">${renderTintSwatches('car1', valid.car1Tint)}</div>
              <input type="color" class="px-color-picker" data-px-tint-picker="car1" value="${escapeHtml(valid.car1Tint || '#ffffff')}" title="Cor TINT Carro 1">
            </div>
            <div class="px-range-head">
              <span>INTENSIDADE TINT CARRO 1</span>
              <strong data-px-tint-lbl="car1">${Number(valid.car1TintStrength !== undefined ? valid.car1TintStrength : 85)}%</strong>
            </div>
            <input type="range" class="px-range" data-px-tint-str="car1" min="0" max="100" value="${Number(valid.car1TintStrength !== undefined ? valid.car1TintStrength : 85)}">
          </div>

          <div class="px-car-block">
            <label class="px-field-lbl">CARRO 2 — SECUNDÁRIO</label>
            <select class="pill-input px-select" data-px-car="car2">${renderCarOptions(valid.car2)}</select>
            <div class="px-tint-row">
              <div class="px-tint-swatches">${renderTintSwatches('car2', valid.car2Tint)}</div>
              <input type="color" class="px-color-picker" data-px-tint-picker="car2" value="${escapeHtml(valid.car2Tint || '#ffffff')}" title="Cor TINT Carro 2">
            </div>
            <div class="px-range-head">
              <span>INTENSIDADE TINT CARRO 2</span>
              <strong data-px-tint-lbl="car2">${Number(valid.car2TintStrength !== undefined ? valid.car2TintStrength : 85)}%</strong>
            </div>
            <input type="range" class="px-range" data-px-tint-str="car2" min="0" max="100" value="${Number(valid.car2TintStrength !== undefined ? valid.car2TintStrength : 85)}">
          </div>
        </div>
      </div>
      ${opts.showSaveRow ? `
        <div class="px-save-bar">
          <button type="button" class="submit-btn" data-px-save-user>SALVAR MEU AVATAR &amp; GARAGEM NO BANCO &gt;&gt;&gt;</button>
          <button type="button" class="nav-pill px-action-pill" data-px-exp-avatar>BAIXAR AVATAR PNG</button>
          <button type="button" class="nav-pill px-action-pill" data-px-exp-comp>BAIXAR GARAGEM PNG</button>
          <span class="px-save-status" data-px-save-status></span>
        </div>
      ` : ''}
    `;
  }

  function wireUserCustomizerEvents(rootEl, getCfg, setCfg, inst, opts = {}) {
    const flagDot = rootEl.querySelector('[data-px-flag-dot]');
    const updateFlagDot = (code, name) => {
      if (!flagDot) return;
      if (code) {
        flagDot.innerHTML = `<img src="https://flagcdn.com/w40/${escapeHtml(code)}.png" alt="${escapeHtml(name)}" onerror="this.style.display='none'">`;
      } else {
        flagDot.innerHTML = `<span class="flag-dot-fallback">--</span>`;
      }
    };

    const syncDynamicButtons = () => {
      const c = pickValidAvatarSelection(getCfg());
      const avail = getAvailableOptionsFor(c.sex, c.ethnicity);
      rootEl.querySelectorAll('[data-px-sex]').forEach(b => {
        b.classList.toggle('active', b.dataset.pxSex === c.sex);
        b.disabled = !avail.sexes.includes(b.dataset.pxSex);
      });
      const ethSel = rootEl.querySelector('[data-px-eth]');
      if (ethSel) {
        Array.from(ethSel.options).forEach(o => { o.disabled = !avail.ethnicities.includes(o.value); });
        ethSel.value = c.ethnicity;
      }
      rootEl.querySelectorAll('[data-px-hair]').forEach(b => {
        b.classList.toggle('active', b.dataset.pxHair === c.hair);
        b.disabled = !avail.hairs.includes(b.dataset.pxHair);
      });
      updateFlagDot(c.countryCode, c.countryName);
    };

    const reloadAssets = async () => {
      const c = pickValidAvatarSelection(getCfg());
      setCfg(c);
      syncDynamicButtons();
      await Promise.all([
        ensureAvatarLoaded(c.sex, c.ethnicity, c.hair),
        ensureCarLoaded(c.car1),
        ensureCarLoaded(c.car2)
      ]);
      ensureFlagTexture(c.countryCode, c.countryName);
      if (opts.onChange) opts.onChange(c);
    };

    rootEl.querySelectorAll('[data-px-sex]').forEach(b => {
      b.addEventListener('click', () => {
        const next = pickValidAvatarSelection(Object.assign({}, getCfg(), { sex: b.dataset.pxSex }));
        setCfg(next);
        reloadAssets();
      });
    });

    const ethSel = rootEl.querySelector('[data-px-eth]');
    if (ethSel) {
      ethSel.addEventListener('change', () => {
        const next = pickValidAvatarSelection(Object.assign({}, getCfg(), { ethnicity: ethSel.value }));
        setCfg(next);
        reloadAssets();
      });
    }

    rootEl.querySelectorAll('[data-px-hair]').forEach(b => {
      b.addEventListener('click', () => {
        const next = pickValidAvatarSelection(Object.assign({}, getCfg(), { hair: b.dataset.pxHair }));
        setCfg(next);
        reloadAssets();
      });
    });

    const skinRng = rootEl.querySelector('[data-px-skin]');
    const skinLbl = rootEl.querySelector('[data-px-skin-lbl]');
    if (skinRng) {
      skinRng.addEventListener('input', () => {
        const v = Number(skinRng.value);
        if (skinLbl) skinLbl.textContent = (v > 0 ? '+' + v : v) + '%';
        rootEl.querySelectorAll('[data-px-skin-swatch]').forEach(s => s.classList.toggle('active', Number(s.dataset.pxSkinSwatch) === v));
        setCfg(Object.assign({}, getCfg(), { skinShift: v }));
      });
    }
    rootEl.querySelectorAll('[data-px-skin-swatch]').forEach(s => {
      s.addEventListener('click', () => {
        const v = Number(s.dataset.pxSkinSwatch);
        if (skinRng) skinRng.value = v;
        if (skinLbl) skinLbl.textContent = (v > 0 ? '+' + v : v) + '%';
        rootEl.querySelectorAll('[data-px-skin-swatch]').forEach(x => x.classList.toggle('active', x === s));
        setCfg(Object.assign({}, getCfg(), { skinShift: v }));
      });
    });

    const flagChk = rootEl.querySelector('[data-px-apply-flag]');
    if (flagChk) {
      flagChk.addEventListener('change', () => {
        setCfg(Object.assign({}, getCfg(), { applyFlag: flagChk.checked }));
      });
    }

    // Typed country autocomplete across ALL 249 countries
    const cInput = rootEl.querySelector('[data-px-country-input]');
    const cList = rootEl.querySelector('[data-px-country-list]');
    const cResolved = rootEl.querySelector('[data-px-country-resolved]');
    const applyCountryChoice = (name, code) => {
      studio.customFlagImg = null;
      setCfg(Object.assign({}, getCfg(), { countryName: name, countryCode: code }));
      if (cInput) cInput.value = name;
      if (cResolved) cResolved.textContent = `País ativo: ${name} (${(code || '--').toUpperCase()})`;
      updateFlagDot(code, name);
      ensureFlagTexture(code, name);
      if (cList) cList.classList.remove('open');
    };
    const renderSuggestions = q => {
      if (!cList) return;
      const matches = filterCountries(q);
      if (!matches.length) {
        cList.innerHTML = `<div class="px-country-empty">Nenhum país encontrado para "${escapeHtml(q)}"</div>`;
        return;
      }
      cList.innerHTML = matches.map(m => `
        <button type="button" class="px-country-opt" data-pick-name="${escapeHtml(m.name)}" data-pick-code="${escapeHtml(m.code)}">
          <img src="https://flagcdn.com/w40/${escapeHtml(m.code)}.png" alt="" loading="lazy">
          <span>${escapeHtml(m.name)}</span>
          <small>${escapeHtml(m.code.toUpperCase())}</small>
        </button>
      `).join('');
    };
    if (cInput && cList) {
      cInput.addEventListener('focus', () => {
        renderSuggestions(cInput.value);
        cList.classList.add('open');
      });
      cInput.addEventListener('input', () => {
        renderSuggestions(cInput.value);
        cList.classList.add('open');
        const resolved = resolveCountry(cInput.value);
        if (resolved.code) {
          studio.customFlagImg = null;
          setCfg(Object.assign({}, getCfg(), { countryName: resolved.name, countryCode: resolved.code }));
          if (cResolved) cResolved.textContent = `País ativo: ${resolved.name} (${resolved.code.toUpperCase()})`;
          updateFlagDot(resolved.code, resolved.name);
          ensureFlagTexture(resolved.code, resolved.name);
        }
      });
      cList.addEventListener('click', e => {
        const opt = e.target.closest('[data-pick-code]');
        if (!opt) return;
        applyCountryChoice(opt.dataset.pickName, opt.dataset.pickCode);
      });
      document.addEventListener('click', e => {
        if (!rootEl.contains(e.target)) cList.classList.remove('open');
      });
    }

    // Car selection + TINT color
    rootEl.querySelectorAll('[data-px-car]').forEach(sel => {
      sel.addEventListener('change', () => {
        const slot = sel.dataset.pxCar;
        setCfg(Object.assign({}, getCfg(), { [slot]: sel.value }));
        reloadAssets();
      });
    });

    const updateTintUI = (slot, hex) => {
      rootEl.querySelectorAll(`[data-tint-slot="${slot}"]`).forEach(b => {
        b.classList.toggle('active', b.dataset.tintHex.toLowerCase() === hex.toLowerCase());
      });
      const picker = rootEl.querySelector(`[data-px-tint-picker="${slot}"]`);
      if (picker) picker.value = hex;
      setCfg(Object.assign({}, getCfg(), { [slot + 'Tint']: hex }));
    };

    rootEl.querySelectorAll('[data-tint-slot]').forEach(btn => {
      btn.addEventListener('click', () => updateTintUI(btn.dataset.tintSlot, btn.dataset.tintHex));
    });
    rootEl.querySelectorAll('[data-px-tint-picker]').forEach(picker => {
      picker.addEventListener('input', () => updateTintUI(picker.dataset.pxTintPicker, picker.value));
    });
    rootEl.querySelectorAll('[data-px-tint-str]').forEach(rng => {
      rng.addEventListener('input', () => {
        const slot = rng.dataset.pxTintStr;
        const val = Number(rng.value);
        const lbl = rootEl.querySelector(`[data-px-tint-lbl="${slot}"]`);
        if (lbl) lbl.textContent = val + '%';
        setCfg(Object.assign({}, getCfg(), { [slot + 'TintStrength']: val }));
      });
    });

    const expAvBtn = rootEl.querySelector('[data-px-exp-avatar]');
    if (expAvBtn) {
      expAvBtn.addEventListener('click', () => {
        const c = getCfg();
        exportAvatarPNG(c, Boolean(c.applyFlag), false, inst.front);
      });
    }
    const expCompBtn = rootEl.querySelector('[data-px-exp-comp]');
    if (expCompBtn) {
      expCompBtn.addEventListener('click', () => {
        const c = getCfg();
        exportCompositionPNG(c, inst.front);
      });
    }

    const saveBtn = rootEl.querySelector('[data-px-save-user]');
    const saveStatus = rootEl.querySelector('[data-px-save-status]');
    if (saveBtn && opts.onSaveUser) {
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        if (saveStatus) saveStatus.textContent = 'Salvando no banco de dados...';
        try {
          const ok = await opts.onSaveUser(getCfg(), saveStatus);
          if (ok && saveStatus) saveStatus.textContent = 'Avatar e garagem salvos no Pilot Vault!';
        } finally {
          saveBtn.disabled = false;
        }
      });
    }

    syncDynamicButtons();
  }

  // =========================================================================
  // PUBLIC / USER STUDIO MOUNTING (SHOWCASE OR CUSTOMIZER)
  // =========================================================================
  async function mountUserStudio(containerEl, opts = {}) {
    if (!containerEl) return;
    const allowEdit = typeof opts.isEditable === 'function' ? Boolean(opts.isEditable()) : true;
    const isCustomizer = opts.mode === 'customizer' && allowEdit;
    const initialFront = window.innerWidth <= 768 ? 'mobile' : 'web';
    const currentCfg = pickValidAvatarSelection(Object.assign({}, getDefaultAvatarConfig(), opts.avatarConfig || studio.userAvatar));
    studio.userAvatar = currentCfg;

    containerEl.innerHTML = `
      <div class="px-studio-shell">
        <div class="px-stage-hud">
          <div class="px-stage-title">
            <span class="px-dot"></span>
            <span>${isCustomizer ? 'PILOT AVATAR &amp; GARAGE STUDIO' : 'BAYVIEW 2D PARALLAX GARAGE'}</span>
          </div>
          <div class="px-stage-actions">
            <button type="button" class="px-hud-btn ${initialFront === 'web' ? 'active' : ''}" data-px-front="web">WEB (16:9)</button>
            <button type="button" class="px-hud-btn ${initialFront === 'mobile' ? 'active' : ''}" data-px-front="mobile">MOBILE (9:16)</button>
            <button type="button" class="px-hud-btn active" data-px-pmode="mouse">MOUSE</button>
            <button type="button" class="px-hud-btn" data-px-pmode="auto">AUTO-PAN</button>
            <button type="button" class="px-hud-btn" data-px-pmode="lock">TRAVADO</button>
          </div>
        </div>
        <div class="px-canvas-frame px-front-${initialFront}" data-px-frame>
          <canvas data-px-canvas width="1280" height="720"></canvas>
        </div>
        ${isCustomizer ? `<div class="px-customizer-wrap" data-px-cust-wrap>${buildUserCustomizerHtml(currentCfg, { showSaveRow: true })}</div>` : ''}
      </div>
    `;

    const canvas = containerEl.querySelector('[data-px-canvas]');
    const frame = containerEl.querySelector('[data-px-frame]');
    const inst = registerStageInstance(canvas, {
      front: initialFront,
      parallaxMode: 'mouse',
      getAvatarConfig: () => studio.userAvatar
    });

    containerEl.querySelectorAll('[data-px-front]').forEach(btn => {
      btn.addEventListener('click', () => {
        inst.front = btn.dataset.pxFront;
        frame.className = `px-canvas-frame px-front-${inst.front}`;
        containerEl.querySelectorAll('[data-px-front]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    containerEl.querySelectorAll('[data-px-pmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        inst.mode = btn.dataset.pxPmode;
        containerEl.querySelectorAll('[data-px-pmode]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    if (isCustomizer) {
      const custWrap = containerEl.querySelector('[data-px-cust-wrap]');
      wireUserCustomizerEvents(
        custWrap,
        () => studio.userAvatar,
        next => { studio.userAvatar = next; },
        inst,
        { onSaveUser: opts.onSaveUser }
      );
    }

    await ensureBaseEnvironmentLoaded();
    await Promise.all([
      ensureAvatarLoaded(currentCfg.sex, currentCfg.ethnicity, currentCfg.hair),
      ensureCarLoaded(currentCfg.car1),
      ensureCarLoaded(currentCfg.car2)
    ]);
    ensureFlagTexture(currentCfg.countryCode, currentCfg.countryName);
  }

  // =========================================================================
  // ADMIN PARALLAX RIG STUDIO (WEB + MOBILE POSITIONING + NOIR + CURVES + EXPORT)
  // =========================================================================
  async function mountAdminStudio(containerEl, opts = {}) {
    if (!containerEl) return;
    let activeFront = 'web';
    let activeSubTab = 'xyz';
    let previewAvatarCfg = clone(studio.userAvatar);

    containerEl.innerHTML = `
      <div class="px-admin-studio">
        <div class="px-stage-hud">
          <div class="px-stage-title">
            <span class="px-dot"></span>
            <span>ADMIN RIG STUDIO // POSICIONAMENTO WEB &amp; MOBILE + NOIR + EXPORT</span>
          </div>
          <div class="px-stage-actions">
            <button type="button" class="px-hud-btn active" data-adm-front="web">FRENTE WEB (16:9)</button>
            <button type="button" class="px-hud-btn" data-adm-front="mobile">FRENTE MOBILE (9:16)</button>
            <button type="button" class="px-hud-btn active" data-adm-pmode="mouse">MOUSE</button>
            <button type="button" class="px-hud-btn" data-adm-pmode="auto">AUTO-PAN</button>
            <button type="button" class="px-hud-btn" data-adm-pmode="lock">TRAVADO (0,0)</button>
            <button type="button" class="px-hud-btn" data-adm-debug>RIG DEBUG: OFF</button>
          </div>
        </div>

        <div class="px-admin-layout">
          <div class="px-admin-stage-col">
            <div class="px-canvas-frame px-front-web" data-adm-frame>
              <canvas data-adm-canvas width="1280" height="720"></canvas>
            </div>
            <div class="px-admin-save-bar">
              <button type="button" class="submit-btn" data-adm-save-rig>SALVAR RIG WEB &amp; MOBILE NO BANCO &gt;&gt;&gt;</button>
              <button type="button" class="nav-pill px-action-pill" data-adm-save-json>EXPORTAR RIG JSON</button>
              <label class="nav-pill px-action-pill" style="cursor:pointer;">
                IMPORTAR RIG JSON
                <input type="file" accept="application/json" data-adm-load-json hidden>
              </label>
              <span class="px-save-status" data-adm-rig-status></span>
            </div>
          </div>

          <aside class="px-admin-panel-col">
            <div class="px-admin-tabs">
              <button type="button" class="px-adm-tab active" data-adm-subtab="xyz">EIXOS X/Y/Z</button>
              <button type="button" class="px-adm-tab" data-adm-subtab="noir">GARAGEM &amp; NOIR</button>
              <button type="button" class="px-adm-tab" data-adm-subtab="preview">AVATAR &amp; CARROS</button>
              <button type="button" class="px-adm-tab" data-adm-subtab="export">EXPORTAR PNGs</button>
            </div>
            <div class="px-admin-subbody" data-adm-subbody></div>
          </aside>
        </div>
      </div>
    `;

    const canvas = containerEl.querySelector('[data-adm-canvas]');
    const frame = containerEl.querySelector('[data-adm-frame]');
    const subBody = containerEl.querySelector('[data-adm-subbody]');
    const rigStatus = containerEl.querySelector('[data-adm-rig-status]');

    const inst = registerStageInstance(canvas, {
      front: 'web',
      parallaxMode: 'mouse',
      showDebug: false,
      getAvatarConfig: () => previewAvatarCfg
    });

    function renderCurveCanvas() {
      const cv = subBody.querySelector('[data-adm-curve-cv]');
      if (!cv) return;
      const c = cv.getContext('2d');
      const w = cv.width, h = cv.height, pad = 10;
      const iw = w - pad * 2, ih = h - pad * 2;
      const toX = v => pad + (v / 255) * iw;
      const toY = v => pad + (1 - v / 255) * ih;
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#05080f';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.12)';
      c.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        c.beginPath(); c.moveTo(pad + (iw * i) / 4, pad); c.lineTo(pad + (iw * i) / 4, pad + ih); c.stroke();
        c.beginPath(); c.moveTo(pad, pad + (ih * i) / 4); c.lineTo(pad + iw, pad + (ih * i) / 4); c.stroke();
      }
      const lut = buildToneCurveLUT(studio.noir.curve);
      c.strokeStyle = '#00d0ff';
      c.lineWidth = 2;
      c.beginPath();
      for (let x = 0; x < 256; x += 2) {
        if (x === 0) c.moveTo(toX(x), toY(lut[x]));
        else c.lineTo(toX(x), toY(lut[x]));
      }
      c.lineTo(toX(255), toY(lut[255]));
      c.stroke();
      const pts = getCurvePoints(studio.noir.curve);
      pts.forEach(p => {
        c.fillStyle = '#e10600';
        c.beginPath(); c.arc(toX(p.x), toY(p.y), 5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke();
      });
    }

    function renderSubTab() {
      if (activeSubTab === 'xyz') {
        const prof = studio.rigProfiles[activeFront];
        const meta = [
          { id: 'avatar',  name: '5. Personagem' },
          { id: 'car1',    name: '4. Carro 1 (Principal)' },
          { id: 'car2',    name: '3. Carro 2 (Secundário)' },
          { id: 'garage',  name: '2. Garagem' },
          { id: 'skyline', name: '1. Fundo / Skyline' }
        ];
        subBody.innerHTML = `
          <div class="px-cust-card">
            <div class="px-card-head">
              <span>PERFIL ATIVO: ${activeFront === 'mobile' ? 'MOBILE (9:16)' : 'WEB (16:9)'}</span>
              <button type="button" class="nav-pill" data-adm-reset-front>RESETAR ${activeFront.toUpperCase()}</button>
            </div>
            <div class="px-range-head"><span>AMPLITUDE GLOBAL</span><strong data-adm-gamp-lbl>${Math.round(prof.globalAmp * 100)}%</strong></div>
            <input type="range" class="px-range" data-adm-gamp min="0" max="200" value="${Math.round(prof.globalAmp * 100)}">
          </div>
          ${meta.map(m => {
            const tr = prof.transforms[m.id];
            return `
              <div class="px-cust-card">
                <div class="px-card-head">
                  <label class="px-check-inline"><input type="checkbox" data-xyz-vis="${m.id}" ${tr.visible ? 'checked' : ''}><span>${m.name}</span></label>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <label class="px-check-inline"><input type="checkbox" data-xyz-flip="${m.id}" ${tr.flipX ? 'checked' : ''}><span>FLIP X</span></label>
                    <button type="button" class="nav-pill" data-xyz-rst="${m.id}">RESET</button>
                  </div>
                </div>
                <div class="px-num-row"><span>Eixo X</span><input type="range" data-xyz-r="${m.id}:x" min="-600" max="600" step="1" value="${tr.x}"><input type="number" data-xyz-n="${m.id}:x" value="${tr.x}"></div>
                <div class="px-num-row"><span>Eixo Y</span><input type="range" data-xyz-r="${m.id}:y" min="-500" max="500" step="1" value="${tr.y}"><input type="number" data-xyz-n="${m.id}:y" value="${tr.y}"></div>
                <div class="px-num-row"><span>Eixo Z</span><input type="range" data-xyz-r="${m.id}:z" min="0.20" max="2.50" step="0.01" value="${tr.z.toFixed(2)}"><input type="number" step="0.01" data-xyz-n="${m.id}:z" value="${tr.z.toFixed(2)}"></div>
                <div class="px-num-row"><span>Parallax X</span><input type="range" data-xyz-r="${m.id}:px" min="0" max="2.00" step="0.02" value="${tr.px.toFixed(2)}"><input type="number" step="0.02" data-xyz-n="${m.id}:px" value="${tr.px.toFixed(2)}"></div>
                <div class="px-num-row"><span>Parallax Y</span><input type="range" data-xyz-r="${m.id}:py" min="0" max="2.00" step="0.02" value="${tr.py.toFixed(2)}"><input type="number" step="0.02" data-xyz-n="${m.id}:py" value="${tr.py.toFixed(2)}"></div>
              </div>
            `;
          }).join('')}
        `;

        const gAmp = subBody.querySelector('[data-adm-gamp]');
        const gLbl = subBody.querySelector('[data-adm-gamp-lbl]');
        if (gAmp) {
          gAmp.addEventListener('input', () => {
            prof.globalAmp = Number(gAmp.value) / 100;
            if (gLbl) gLbl.textContent = gAmp.value + '%';
          });
        }
        const rstFront = subBody.querySelector('[data-adm-reset-front]');
        if (rstFront) {
          rstFront.addEventListener('click', () => {
            studio.rigProfiles[activeFront] = { globalAmp: 1.0, transforms: defaultTransformsFor(activeFront) };
            renderSubTab();
          });
        }
        subBody.querySelectorAll('[data-xyz-vis]').forEach(el => {
          el.addEventListener('change', () => { prof.transforms[el.dataset.xyzVis].visible = el.checked; });
        });
        subBody.querySelectorAll('[data-xyz-flip]').forEach(el => {
          el.addEventListener('change', () => { prof.transforms[el.dataset.xyzFlip].flipX = el.checked; });
        });
        subBody.querySelectorAll('[data-xyz-rst]').forEach(el => {
          el.addEventListener('click', () => {
            prof.transforms[el.dataset.xyzRst] = defaultTransformsFor(activeFront)[el.dataset.xyzRst];
            renderSubTab();
          });
        });
        subBody.querySelectorAll('[data-xyz-r]').forEach(r => {
          const [id, prop] = r.dataset.xyzR.split(':');
          const n = subBody.querySelector(`[data-xyz-n="${id}:${prop}"]`);
          r.addEventListener('input', () => { const v = parseFloat(r.value); prof.transforms[id][prop] = v; if (n) n.value = r.value; });
          if (n) n.addEventListener('input', () => { const v = parseFloat(n.value) || 0; prof.transforms[id][prop] = v; r.value = v; });
        });
      } else if (activeSubTab === 'noir') {
        const n = studio.noir;
        const cv = n.curve;
        subBody.innerHTML = `
          <div class="px-cust-card">
            <div class="px-card-head">
              <span>SELETOR NOIR &amp; CURVAS P&amp;B</span>
              <button type="button" class="nav-pill" data-adm-rst-curve>RESET CURVA</button>
            </div>
            <select class="pill-input px-select" data-adm-noir-preset>
              <option value="noir_soft" ${n.preset === 'noir_soft' ? 'selected' : ''}>Noir Suave (P&amp;B + Vermelho + Janelas)</option>
              <option value="original" ${n.preset === 'original' ? 'selected' : ''}>Original (Sem Filtro)</option>
              <option value="noir_classic" ${n.preset === 'noir_classic' ? 'selected' : ''}>Noir Clássico</option>
              <option value="noir_cinema" ${n.preset === 'noir_cinema' ? 'selected' : ''}>Noir Cinema</option>
              <option value="bw_pure" ${n.preset === 'bw_pure' ? 'selected' : ''}>Preto e Branco Puro</option>
            </select>
            <canvas data-adm-curve-cv width="320" height="118" style="width:100%;height:118px;border:1px solid #272730;background:#05080f;"></canvas>
            <div class="px-range-head"><span>Ponto Preto</span><strong>${cv.black}</strong></div>
            <input type="range" class="px-range" data-curve-k="black" min="0" max="80" value="${cv.black}">
            <div class="px-range-head"><span>Sombras / Chão</span><strong>${cv.shadows > 0 ? '+' + cv.shadows : cv.shadows}</strong></div>
            <input type="range" class="px-range" data-curve-k="shadows" min="-45" max="75" value="${cv.shadows}">
            <div class="px-range-head"><span>Meios-tons</span><strong>${cv.mids > 0 ? '+' + cv.mids : cv.mids}</strong></div>
            <input type="range" class="px-range" data-curve-k="mids" min="-50" max="50" value="${cv.mids}">
            <div class="px-range-head"><span>Altas-luzes</span><strong>${cv.highs > 0 ? '+' + cv.highs : cv.highs}</strong></div>
            <input type="range" class="px-range" data-curve-k="highs" min="-50" max="50" value="${cv.highs}">
            <div class="px-range-head"><span>Ponto Branco</span><strong>${cv.white}</strong></div>
            <input type="range" class="px-range" data-curve-k="white" min="175" max="255" value="${cv.white}">

            <label class="px-check-inline"><input type="checkbox" data-noir-chk="master" ${studio.masterBg.enabled ? 'checked' : ''}><span>0. Camada Master Preta</span></label>
            <label class="px-check-inline"><input type="checkbox" data-noir-chk="garage" ${n.garageEnabled ? 'checked' : ''}><span>Aplicar Noir na Garagem</span></label>
            <label class="px-check-inline"><input type="checkbox" data-noir-chk="skyline" ${n.skylineEnabled ? 'checked' : ''}><span>Aplicar Noir no Skyline</span></label>
            <label class="px-check-inline"><input type="checkbox" data-noir-chk="red" ${n.redEnabled ? 'checked' : ''}><span>Garagem: Manter Vermelho</span></label>
            <label class="px-check-inline"><input type="checkbox" data-noir-chk="yellow" ${n.bgYellowEnabled ? 'checked' : ''}><span>Fundo: Manter Janelas Quentes</span></label>

            <div class="px-range-head"><span>Opacidade do Skyline</span><strong>${Math.round(studio.skylineOpacity * 100)}%</strong></div>
            <input type="range" class="px-range" data-noir-rng="skyOp" min="10" max="100" value="${Math.round(studio.skylineOpacity * 100)}">
            <div class="px-range-head"><span>Vermelho Garagem</span><strong>${Math.round(n.redBoost * 100)}%</strong></div>
            <input type="range" class="px-range" data-noir-rng="red" min="0" max="160" value="${Math.round(n.redBoost * 100)}">
            <div class="px-range-head"><span>Luz Janelas Fundo</span><strong>${Math.round(n.bgYellowAmount * 100)}%</strong></div>
            <input type="range" class="px-range" data-noir-rng="yellow" min="0" max="100" value="${Math.round(n.bgYellowAmount * 100)}">
          </div>

          <div class="px-cust-card">
            <div class="px-card-head"><span>UPLOAD MANUAL GARAGEM &amp; FUNDO</span></div>
            <div class="px-btn-group-2">
              <label class="nav-pill" style="cursor:pointer;text-align:center;">UPLOAD GARAGEM PNG<input type="file" accept="image/*" data-adm-up="garage" hidden></label>
              <label class="nav-pill" style="cursor:pointer;text-align:center;">UPLOAD SKYLINE PNG<input type="file" accept="image/*" data-adm-up="skyline" hidden></label>
            </div>
          </div>
        `;
        renderCurveCanvas();

        subBody.querySelector('[data-adm-noir-preset]').addEventListener('change', e => {
          const p = NOIR_PRESETS[e.target.value];
          if (!p) return;
          studio.noir = Object.assign({}, studio.noir, {
            preset: e.target.value,
            garageEnabled: p.garageEnabled,
            skylineEnabled: p.skylineEnabled,
            redEnabled: p.redEnabled,
            bgYellowEnabled: p.bgYellowEnabled,
            redBoost: p.redBoost,
            bgYellowAmount: p.bgYellowAmount,
            curve: clone(p.curve)
          });
          studio.skylineOpacity = p.skylineOpacity;
          reprocessEnvironmentLayers();
          renderSubTab();
        });
        subBody.querySelector('[data-adm-rst-curve]').addEventListener('click', () => {
          const p = NOIR_PRESETS[studio.noir.preset] || NOIR_PRESETS.noir_soft;
          studio.noir.curve = clone(p.curve);
          reprocessEnvironmentLayers();
          renderSubTab();
        });
        subBody.querySelectorAll('[data-curve-k]').forEach(rng => {
          rng.addEventListener('input', () => {
            studio.noir.curve[rng.dataset.curveK] = Number(rng.value);
            rng.previousElementSibling.querySelector('strong').textContent = (Number(rng.value) > 0 && rng.dataset.curveK !== 'black' && rng.dataset.curveK !== 'white' ? '+' : '') + rng.value;
            renderCurveCanvas();
            reprocessEnvironmentLayers();
          });
        });
        subBody.querySelectorAll('[data-noir-chk]').forEach(chk => {
          chk.addEventListener('change', () => {
            const k = chk.dataset.noirChk;
            if (k === 'master') studio.masterBg.enabled = chk.checked;
            if (k === 'garage') studio.noir.garageEnabled = chk.checked;
            if (k === 'skyline') studio.noir.skylineEnabled = chk.checked;
            if (k === 'red') studio.noir.redEnabled = chk.checked;
            if (k === 'yellow') studio.noir.bgYellowEnabled = chk.checked;
            reprocessEnvironmentLayers();
          });
        });
        subBody.querySelectorAll('[data-noir-rng]').forEach(rng => {
          rng.addEventListener('input', () => {
            const k = rng.dataset.noirRng;
            rng.previousElementSibling.querySelector('strong').textContent = rng.value + '%';
            if (k === 'skyOp') studio.skylineOpacity = Number(rng.value) / 100;
            if (k === 'red') { studio.noir.redBoost = Number(rng.value) / 100; reprocessEnvironmentLayers(); }
            if (k === 'yellow') { studio.noir.bgYellowAmount = Number(rng.value) / 100; reprocessEnvironmentLayers(); }
          });
        });
        subBody.querySelectorAll('[data-adm-up]').forEach(inp => {
          inp.addEventListener('change', e => {
            const f = e.target.files[0]; if (!f) return;
            const img = new Image();
            img.onload = () => {
              studio.rawLayers[inp.dataset.admUp] = img;
              reprocessEnvironmentLayers();
            };
            img.src = URL.createObjectURL(f);
          });
        });
      } else if (activeSubTab === 'preview') {
        subBody.innerHTML = `
          ${buildUserCustomizerHtml(previewAvatarCfg, { showSaveRow: false })}
          <div class="px-cust-card" style="margin-top:10px;">
            <div class="px-card-head"><span>CALIBRAÇÃO MÁSCARA DA BLUSA &amp; UPLOAD</span></div>
            <div class="px-range-head"><span>Limiar Branco</span><strong>${studio.shirtMask.thresh}</strong></div>
            <input type="range" class="px-range" data-sm-k="thresh" min="100" max="240" value="${studio.shirtMask.thresh}">
            <div class="px-range-head"><span>Corte Saturação</span><strong>${studio.shirtMask.sat}</strong></div>
            <input type="range" class="px-range" data-sm-k="sat" min="15" max="110" value="${studio.shirtMask.sat}">
            <div class="px-range-head"><span>Dobras / Sombra</span><strong>${Math.round(studio.shirtMask.shade * 100)}%</strong></div>
            <input type="range" class="px-range" data-sm-k="shade" min="20" max="120" value="${Math.round(studio.shirtMask.shade * 100)}">
            <label class="px-check-inline"><input type="checkbox" data-sm-warp ${studio.shirtMask.flagWarp ? 'checked' : ''}><span>Curvatura Cilíndrica do Torso</span></label>
          </div>
        `;
        wireUserCustomizerEvents(
          subBody,
          () => previewAvatarCfg,
          next => { previewAvatarCfg = next; },
          inst
        );
        subBody.querySelectorAll('[data-sm-k]').forEach(rng => {
          rng.addEventListener('input', () => {
            const k = rng.dataset.smK;
            if (k === 'shade') {
              studio.shirtMask.shade = Number(rng.value) / 100;
              rng.previousElementSibling.querySelector('strong').textContent = rng.value + '%';
            } else {
              studio.shirtMask[k] = Number(rng.value);
              rng.previousElementSibling.querySelector('strong').textContent = rng.value;
            }
            studio.avatarProcessedCache.clear();
          });
        });
        const warpChk = subBody.querySelector('[data-sm-warp]');
        if (warpChk) {
          warpChk.addEventListener('change', () => {
            studio.shirtMask.flagWarp = warpChk.checked;
            studio.avatarProcessedCache.clear();
          });
        }
      } else if (activeSubTab === 'export') {
        subBody.innerHTML = `
          <div class="px-cust-card">
            <div class="px-card-head"><span>EXPORTAR CAMADAS &amp; COMPOSIÇÃO (${activeFront.toUpperCase()})</span></div>
            <select class="pill-input px-select" data-exp-res>
              <option value="base">Resolução Nativa do Rig (${BASE_PROFILES[activeFront].w}×${BASE_PROFILES[activeFront].h})</option>
              <option value="1920x1080">Full HD Web (1920×1080)</option>
              <option value="1080x1920">Full HD Mobile (1080×1920)</option>
            </select>
            <div class="px-btn-group-2">
              <button type="button" class="px-opt-btn" data-exp-btn="avatar-flag">AVATAR C/ BANDEIRA</button>
              <button type="button" class="px-opt-btn" data-exp-btn="avatar-white">AVATAR BLUSA BRANCA</button>
              <button type="button" class="px-opt-btn" data-exp-btn="comp">COMPOSIÇÃO ATUAL</button>
              <button type="button" class="px-opt-btn" data-exp-btn="pack">PACK COMPLETO</button>
            </div>
          </div>
        `;
        const getRes = () => {
          const val = subBody.querySelector('[data-exp-res]').value;
          if (val === 'base') return [BASE_PROFILES[activeFront].w, BASE_PROFILES[activeFront].h];
          return val.split('x').map(Number);
        };
        subBody.querySelector('[data-exp-btn="avatar-flag"]').addEventListener('click', () => exportAvatarPNG(previewAvatarCfg, true, false, activeFront));
        subBody.querySelector('[data-exp-btn="avatar-white"]').addEventListener('click', () => exportAvatarPNG(previewAvatarCfg, false, false, activeFront));
        subBody.querySelector('[data-exp-btn="comp"]').addEventListener('click', () => {
          const [w, h] = getRes();
          exportCompositionPNG(previewAvatarCfg, activeFront, w, h, null, previewAvatarCfg.applyFlag ? 'flag' : 'white', false);
        });
        subBody.querySelector('[data-exp-btn="pack"]').addEventListener('click', async () => {
          const [w, h] = getRes();
          const layers = ['skyline', 'garage', 'car2', 'car1'];
          for (const lid of layers) {
            const inc = { masterBg: false, skyline: false, garage: false, car2: false, car1: false, avatar: false };
            inc[lid] = true;
            exportCompositionPNG(previewAvatarCfg, activeFront, w, h, inc, 'flag', false);
            await new Promise(r => setTimeout(r, 220));
          }
          exportAvatarPNG(previewAvatarCfg, true, false, activeFront);
          await new Promise(r => setTimeout(r, 220));
          exportAvatarPNG(previewAvatarCfg, false, false, activeFront);
        });
      }
    }

    containerEl.querySelectorAll('[data-adm-front]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFront = btn.dataset.admFront;
        inst.front = activeFront;
        frame.className = `px-canvas-frame px-front-${activeFront}`;
        containerEl.querySelectorAll('[data-adm-front]').forEach(b => b.classList.toggle('active', b === btn));
        renderSubTab();
      });
    });

    containerEl.querySelectorAll('[data-adm-pmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        inst.mode = btn.dataset.admPmode;
        containerEl.querySelectorAll('[data-adm-pmode]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    const dbgBtn = containerEl.querySelector('[data-adm-debug]');
    dbgBtn.addEventListener('click', () => {
      inst.showDebug = !inst.showDebug;
      dbgBtn.textContent = inst.showDebug ? 'RIG DEBUG: ON' : 'RIG DEBUG: OFF';
      dbgBtn.classList.toggle('active', inst.showDebug);
    });

    containerEl.querySelectorAll('[data-adm-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSubTab = btn.dataset.admSubtab;
        containerEl.querySelectorAll('[data-adm-subtab]').forEach(b => b.classList.toggle('active', b === btn));
        renderSubTab();
      });
    });

    const saveRigBtn = containerEl.querySelector('[data-adm-save-rig]');
    if (saveRigBtn && opts.onSaveRig) {
      saveRigBtn.addEventListener('click', async () => {
        saveRigBtn.disabled = true;
        if (rigStatus) rigStatus.textContent = 'Salvando Web & Mobile Rig no Google Sheets...';
        try {
          const payload = {
            rigProfiles: studio.rigProfiles,
            noir: studio.noir,
            masterBg: studio.masterBg,
            skylineOpacity: studio.skylineOpacity,
            shirtMask: studio.shirtMask
          };
          const ok = await opts.onSaveRig(payload, rigStatus);
          if (ok && rigStatus) rigStatus.textContent = 'Rig Web & Mobile + Noir salvo no banco!';
        } finally {
          saveRigBtn.disabled = false;
        }
      });
    }

    containerEl.querySelector('[data-adm-save-json]').addEventListener('click', () => {
      const payload = {
        rigProfiles: studio.rigProfiles,
        noir: studio.noir,
        masterBg: studio.masterBg,
        skylineOpacity: studio.skylineOpacity,
        shirtMask: studio.shirtMask
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.download = 'wotan_parallax_rig_web_mobile.json';
      a.href = URL.createObjectURL(blob);
      a.click();
    });

    containerEl.querySelector('[data-adm-load-json]').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          applyServerRigConfig(JSON.parse(reader.result));
          renderSubTab();
          if (rigStatus) rigStatus.textContent = 'Rig JSON importado!';
        } catch (err) {
          if (rigStatus) rigStatus.textContent = 'JSON inválido.';
        }
      };
      reader.readAsText(f);
    });

    renderSubTab();
    await ensureBaseEnvironmentLoaded();
    await Promise.all([
      ensureAvatarLoaded(previewAvatarCfg.sex, previewAvatarCfg.ethnicity, previewAvatarCfg.hair),
      ensureCarLoaded(previewAvatarCfg.car1),
      ensureCarLoaded(previewAvatarCfg.car2)
    ]);
    ensureFlagTexture(previewAvatarCfg.countryCode, previewAvatarCfg.countryName);
  }

  function applyServerRigConfig(rig) {
    if (!rig || typeof rig !== 'object') return;
    if (rig.rigProfiles) {
      if (rig.rigProfiles.web && rig.rigProfiles.web.transforms) {
        studio.rigProfiles.web = {
          globalAmp: rig.rigProfiles.web.globalAmp !== undefined ? rig.rigProfiles.web.globalAmp : 1.0,
          transforms: Object.assign(defaultTransformsFor('web'), rig.rigProfiles.web.transforms)
        };
      }
      if (rig.rigProfiles.mobile && rig.rigProfiles.mobile.transforms) {
        studio.rigProfiles.mobile = {
          globalAmp: rig.rigProfiles.mobile.globalAmp !== undefined ? rig.rigProfiles.mobile.globalAmp : 1.0,
          transforms: Object.assign(defaultTransformsFor('mobile'), rig.rigProfiles.mobile.transforms)
        };
      }
    }
    if (rig.noir) {
      studio.noir = Object.assign({}, studio.noir, rig.noir, {
        curve: Object.assign({}, studio.noir.curve, rig.noir.curve || {})
      });
    }
    if (rig.masterBg) studio.masterBg = Object.assign({}, studio.masterBg, rig.masterBg);
    if (typeof rig.skylineOpacity === 'number') studio.skylineOpacity = rig.skylineOpacity;
    if (rig.shirtMask) {
      studio.shirtMask = Object.assign({}, studio.shirtMask, rig.shirtMask, {
        torsoBox: Object.assign({}, studio.shirtMask.torsoBox, rig.shirtMask.torsoBox || {})
      });
    }
    studio.avatarProcessedCache.clear();
    reprocessEnvironmentLayers();
  }

  function setUserAvatarConfig(avatarCfg) {
    if (!avatarCfg || typeof avatarCfg !== 'object') return;
    const valid = pickValidAvatarSelection(Object.assign({}, getDefaultAvatarConfig(), avatarCfg));
    studio.userAvatar = valid;
    ensureAvatarLoaded(valid.sex, valid.ethnicity, valid.hair);
    ensureCarLoaded(valid.car1);
    ensureCarLoaded(valid.car2);
    ensureFlagTexture(valid.countryCode, valid.countryName);
  }

  function resolvePilotAvatarConfig(rawCfg, fallbackMeta = {}) {
    const merged = Object.assign({}, getDefaultAvatarConfig(), (rawCfg && typeof rawCfg === 'object') ? rawCfg : {});
    if (fallbackMeta.primaryCar && (!rawCfg || !rawCfg.car1) && (studio.carSprites[fallbackMeta.primaryCar] || (Array.isArray(cfg.CARS) && cfg.CARS.includes(fallbackMeta.primaryCar)))) {
      merged.car1 = fallbackMeta.primaryCar;
    }
    if (fallbackMeta.backupCar && (!rawCfg || !rawCfg.car2) && (studio.carSprites[fallbackMeta.backupCar] || (Array.isArray(cfg.CARS) && cfg.CARS.includes(fallbackMeta.backupCar)))) {
      merged.car2 = fallbackMeta.backupCar;
    }
    const rawCountry = merged.countryName || fallbackMeta.nationality || '';
    if ((!merged.countryCode && rawCountry) || (fallbackMeta.nationality && (!rawCfg || !rawCfg.countryCode))) {
      const rc = resolveCountry(rawCountry || fallbackMeta.nationality);
      merged.countryName = rc.name;
      merged.countryCode = rc.code;
    }
    return pickValidAvatarSelection(merged);
  }

  async function preloadPilotAssets(avatarCfg) {
    const valid = pickValidAvatarSelection(avatarCfg);
    await ensureBaseEnvironmentLoaded();
    const p = await Promise.all([
      ensureAvatarLoaded(valid.sex, valid.ethnicity, valid.hair),
      ensureCarLoaded(valid.car1),
      ensureCarLoaded(valid.car2)
    ]);
    ensureFlagTexture(valid.countryCode, valid.countryName);
    redrawAllMiniAvatarCanvases();
    return p;
  }

  function drawPilotInitialsBadge(ctx, w, h, nick, tintHex) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 2, w * 0.5, h * 0.5, w * 0.6);
    grad.addColorStop(0, '#2a1118');
    grad.addColorStop(1, '#08080e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const parts = String(nick || 'W').trim().split(/\s+/).filter(Boolean);
    const mono = parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : String(nick || 'WR').slice(0, 2).toUpperCase();
    ctx.fillStyle = tintHex || '#ffdc78';
    ctx.font = `900 ${Math.round(w * 0.36)}px Orbitron, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mono, w / 2, h / 2 + 1);
  }

  function drawMiniAvatarToCanvas(canvas, pilot, skipHeadSync = false) {
    if (!canvas || !pilot) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width || 64;
    const h = canvas.height || 64;
    const resolved = pilot._resolvedCfg || resolvePilotAvatarConfig(pilot.avatarConfig, pilot);
    pilot._resolvedCfg = resolved;

    ctx.clearRect(0, 0, w, h);
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.3, 2, w * 0.5, h * 0.5, w * 0.65);
    bgGrad.addColorStop(0, '#24131c');
    bgGrad.addColorStop(0.65, '#10121c');
    bgGrad.addColorStop(1, '#07070c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const avCanvas = getProcessedAvatarCanvas(resolved);
    const triggerBtn = canvas.closest ? canvas.closest('.px-pilot-avatar-btn') : null;
    if (avCanvas) {
      const sx = avCanvas.width * 0.21;
      const sw = avCanvas.width * 0.58;
      const sy = avCanvas.height * 0.015;
      const sh = avCanvas.height * 0.45;
      ctx.drawImage(avCanvas, sx, sy, sw, sh, 0, 0, w, h);
      if (triggerBtn && (!pilot.avatarUrl || pilot.hasCustomAvatar)) {
        triggerBtn.classList.add('has-sprite');
      }
      if (!skipHeadSync && !canvas.hasAttribute('data-px-popup-head-canvas') && pilot === studio.popup.pilot) {
        updatePopupHeadMiniCanvas();
      }
      return;
    }

    if (!pilot.avatarUrl) {
      drawPilotInitialsBadge(ctx, w, h, pilot.nickname || pilot.driverNick, resolved.car1Tint);
    }
  }

  function redrawAllMiniAvatarCanvases() {
    for (const [canvas, pilot] of Array.from(studio.miniCanvasRefs.entries())) {
      if (!document.body.contains(canvas)) {
        studio.miniCanvasRefs.delete(canvas);
        continue;
      }
      drawMiniAvatarToCanvas(canvas, pilot);
    }
    if (studio.popup.pilot && studio.popup.el && studio.popup.el.classList.contains('open')) {
      updatePopupHeadMiniCanvas();
    }
  }

  function buildPilotAvatarBadgeHtml(pilot, pilotKey) {
    if (!pilot || !pilotKey) return '';
    const nick = pilot.nickname || pilot.driverNick || 'Pilot';
    const hasPhoto = Boolean(pilot.avatarUrl);
    const usePhotoPrimary = hasPhoto && !pilot.hasCustomAvatar;
    const tint = (pilot.avatarConfig && pilot.avatarConfig.car1Tint) || '#e10600';
    return `
      <button type="button"
              class="px-pilot-avatar-btn ${usePhotoPrimary ? 'has-photo' : ''}"
              data-px-pilot-key="${escapeHtml(pilotKey)}"
              style="--px-ring-tint:${escapeHtml(tint)}"
              title="${escapeHtml(nick)} — Hover ou clique para abrir Avatar &amp; 2D Parallax"
              aria-label="Avatar 2D Parallax de ${escapeHtml(nick)}">
        <canvas class="px-pilot-avatar-canvas" width="64" height="64"></canvas>
        ${hasPhoto ? `<img class="px-pilot-avatar-photo" src="${escapeHtml(pilot.avatarUrl)}" alt="${escapeHtml(nick)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
      </button>
    `;
  }

  function updatePopupHeadMiniCanvas() {
    const popup = studio.popup;
    if (!popup.el || !popup.pilot) return;
    const headCanvas = popup.el.querySelector('[data-px-popup-head-canvas]');
    if (headCanvas) {
      drawMiniAvatarToCanvas(headCanvas, popup.pilot, true);
    }
  }

  function positionPilotPopup(triggerEl) {
    const popupEl = studio.popup.el;
    if (!popupEl) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw <= 680) {
      popupEl.style.left = '50%';
      popupEl.style.top = '50%';
      popupEl.style.transform = 'translate(-50%, -50%)';
      popupEl.classList.add('is-centered');
      return;
    }
    popupEl.classList.remove('is-centered');
    popupEl.style.transform = 'none';

    const cardW = Math.min(470, vw - 24);
    const cardH = Math.min(popupEl.offsetHeight || 410, vh - 24);
    const rect = triggerEl && triggerEl.getBoundingClientRect ? triggerEl.getBoundingClientRect() : null;
    let left = rect ? (rect.right + 10) : Math.round((vw - cardW) / 2);
    if (left + cardW > vw - 12) {
      left = rect ? (rect.left - cardW - 10) : Math.round((vw - cardW) / 2);
    }
    left = Math.max(12, Math.min(vw - cardW - 12, left));

    let top = rect ? (rect.top - 48) : Math.round((vh - cardH) / 2);
    top = Math.max(12, Math.min(vh - cardH - 12, top));

    popupEl.style.left = `${Math.round(left)}px`;
    popupEl.style.top = `${Math.round(top)}px`;
  }

  function ensurePilotPopup() {
    const popup = studio.popup;
    if (popup.el && document.body.contains(popup.el)) return popup.el;
    const root = getRootPrefix();
    const el = document.createElement('div');
    el.id = 'pxPilotPopup';
    el.className = 'px-pilot-popup';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="px-popup-head">
        <div class="px-popup-identity">
          <div class="px-popup-head-avatar">
            <canvas data-px-popup-head-canvas width="64" height="64"></canvas>
            <img data-px-popup-head-photo class="px-popup-head-photo" alt="" loading="lazy" referrerpolicy="no-referrer" style="display:none;">
          </div>
          <div class="px-popup-title-col">
            <div class="px-popup-nick-row">
              <strong data-px-popup-nick>PILOT</strong>
              <span data-px-popup-elo class="px-popup-elo"></span>
            </div>
          </div>
        </div>
        <div class="px-popup-head-right">
          <button type="button" class="px-popup-close" data-px-popup-close aria-label="Fechar popup">✕</button>
        </div>
      </div>
      <div class="px-popup-stage-wrap">
        <div class="px-canvas-frame px-front-web" data-px-popup-frame>
          <canvas data-px-popup-canvas width="1280" height="720"></canvas>
        </div>
      </div>
      <div class="px-popup-foot">
        <div class="px-popup-specs" data-px-popup-specs></div>
      </div>
    `;
    document.body.appendChild(el);
    popup.el = el;

    el.addEventListener('mouseenter', () => {
      popup.pointerOverPopup = true;
      clearTimeout(popup.closeTimer);
    });
    el.addEventListener('mouseleave', () => {
      popup.pointerOverPopup = false;
      if (!popup.pinned) {
        clearTimeout(popup.closeTimer);
        popup.closeTimer = setTimeout(() => {
          if (!popup.pinned && !popup.pointerOverPopup) closePilotPopup();
        }, 280);
      }
    });
    el.querySelector('[data-px-popup-close]').addEventListener('click', () => {
      closePilotPopup();
    });
    if (!popup.delegatedBound) {
      popup.delegatedBound = true;
      document.addEventListener('click', e => {
        if (!popup.el || !popup.el.classList.contains('open')) return;
        if (popup.el.contains(e.target)) return;
        if (e.target.closest && e.target.closest('[data-px-pilot-key]')) return;
        closePilotPopup();
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && popup.el && popup.el.classList.contains('open')) {
          closePilotPopup();
        }
      });
    }

    return el;
  }

  function closePilotPopup() {
    const popup = studio.popup;
    clearTimeout(popup.hoverTimer);
    clearTimeout(popup.closeTimer);
    popup.pinned = false;
    popup.pointerOverPopup = false;
    popup.pilot = null;
    popup.lastTriggerEl = null;
    if (popup.el) {
      popup.el.classList.remove('open', 'is-pinned');
      popup.el.setAttribute('aria-hidden', 'true');
    }
    if (popup.inst) {
      studio.instances.delete(popup.inst);
      popup.inst = null;
    }
  }

  async function openPilotPopup(triggerEl, pilot, pinned = false) {
    if (!pilot) return;
    const popup = studio.popup;
    clearTimeout(popup.closeTimer);
    const el = ensurePilotPopup();
    const resolved = pilot._resolvedCfg || resolvePilotAvatarConfig(pilot.avatarConfig, pilot);
    pilot._resolvedCfg = resolved;
    popup.pilot = pilot;
    popup.avatarCfg = resolved;
    if (triggerEl) popup.lastTriggerEl = triggerEl;
    popup.pinned = Boolean(pinned || popup.pinned);
    if (pinned) popup.pinned = true;

    const nick = pilot.nickname || pilot.driverNick || 'Pilot';
    const nickEl = el.querySelector('[data-px-popup-nick]');
    const eloEl = el.querySelector('[data-px-popup-elo]');
    const photoEl = el.querySelector('[data-px-popup-head-photo]');
    const specsEl = el.querySelector('[data-px-popup-specs]');

    if (nickEl) {
      nickEl.textContent = nick;
      nickEl.title = nick;
    }
    if (eloEl) {
      const tag = pilot.eloRank || (pilot.teamOrClan ? pilot.teamOrClan : (pilot.hasCustomAvatar ? 'CUSTOM RIG' : 'PILOT'));
      eloEl.textContent = tag;
      eloEl.style.display = tag ? 'inline-flex' : 'none';
    }
    if (photoEl) {
      if (pilot.avatarUrl && !pilot.hasCustomAvatar) {
        photoEl.src = pilot.avatarUrl;
        photoEl.style.display = 'block';
      } else {
        photoEl.style.display = 'none';
      }
    }
    if (specsEl) {
      const cCode = resolved.countryCode ? resolved.countryCode.toUpperCase() : '';
      const flagUrl = resolved.countryCode ? `https://flagcdn.com/24x18/${encodeURIComponent(resolved.countryCode)}.png` : '';
      specsEl.innerHTML = `
        <span class="px-spec-chip"><i class="px-spec-dot" style="background:${escapeHtml(resolved.car1Tint || '#1652c8')}"></i>${escapeHtml(resolved.car1)}</span>
        <span class="px-spec-chip"><i class="px-spec-dot" style="background:${escapeHtml(resolved.car2Tint || '#ff6b00')}"></i>${escapeHtml(resolved.car2)}</span>
        <span class="px-spec-chip">${flagUrl ? `<img class="flag-dot" src="${flagUrl}" alt="${escapeHtml(cCode)}">` : ''}${escapeHtml(resolved.countryName || pilot.nationality || 'Brazil')}</span>
      `;
    }

    el.classList.add('open');
    el.classList.toggle('is-pinned', Boolean(popup.pinned));
    el.setAttribute('aria-hidden', 'false');

    const canvas = el.querySelector('[data-px-popup-canvas]');
    if (!popup.inst || !studio.instances.has(popup.inst)) {
      popup.inst = registerStageInstance(canvas, {
        front: 'web',
        parallaxMode: 'hybrid',
        getAvatarConfig: () => studio.popup.avatarCfg || getDefaultAvatarConfig()
      });
    } else {
      popup.inst.getAvatarConfig = () => studio.popup.avatarCfg || getDefaultAvatarConfig();
    }
    popup.inst.front = 'web';
    const frame = el.querySelector('[data-px-popup-frame]');
    if (frame) frame.className = 'px-canvas-frame px-front-web';

    positionPilotPopup(triggerEl || popup.lastTriggerEl);
    updatePopupHeadMiniCanvas();
    requestAnimationFrame(() => {
      if (studio.popup.pilot === pilot && el.classList.contains('open')) {
        positionPilotPopup(triggerEl || popup.lastTriggerEl);
      }
    });

    await preloadPilotAssets(resolved);
    if (studio.popup.pilot === pilot) {
      updatePopupHeadMiniCanvas();
      positionPilotPopup(triggerEl || popup.lastTriggerEl);
    }
  }

  function hydratePilotAvatars(containerEl, pilotsMap) {
    if (!containerEl) return;
    if (pilotsMap && typeof pilotsMap === 'object') {
      Object.keys(pilotsMap).forEach(k => {
        const p = pilotsMap[k];
        if (p) {
          p._resolvedCfg = resolvePilotAvatarConfig(p.avatarConfig, p);
          studio.pilotRegistry.set(k, p);
        }
      });
    }

    const buttons = containerEl.querySelectorAll('[data-px-pilot-key]');
    const seenCfgKeys = new Set();
    const toPreload = [];

    buttons.forEach(btn => {
      const pKey = btn.dataset.pxPilotKey;
      const pilot = studio.pilotRegistry.get(pKey);
      const canvas = btn.querySelector('.px-pilot-avatar-canvas');
      if (pilot && canvas) {
        studio.miniCanvasRefs.set(canvas, pilot);
        drawMiniAvatarToCanvas(canvas, pilot);
        const cfgObj = pilot._resolvedCfg || resolvePilotAvatarConfig(pilot.avatarConfig, pilot);
        const preloadKey = `${cfgObj.sex}|${cfgObj.ethnicity}|${cfgObj.hair}|${cfgObj.car1}|${cfgObj.car2}|${cfgObj.countryCode}`;
        if (!seenCfgKeys.has(preloadKey)) {
          seenCfgKeys.add(preloadKey);
          toPreload.push(cfgObj);
        }
      }
      if (!btn.dataset.pxBound) {
        btn.dataset.pxBound = '1';
        btn.addEventListener('mouseenter', () => {
          const p = studio.pilotRegistry.get(pKey);
          if (!p) return;
          clearTimeout(studio.popup.closeTimer);
          clearTimeout(studio.popup.hoverTimer);
          const delay = (studio.popup.el && studio.popup.el.classList.contains('open')) ? 20 : 95;
          studio.popup.hoverTimer = setTimeout(() => {
            openPilotPopup(btn, p, false);
          }, delay);
        });
        btn.addEventListener('mouseleave', () => {
          clearTimeout(studio.popup.hoverTimer);
          if (studio.popup.pinned) return;
          clearTimeout(studio.popup.closeTimer);
          studio.popup.closeTimer = setTimeout(() => {
            if (!studio.popup.pinned && !studio.popup.pointerOverPopup) {
              closePilotPopup();
            }
          }, 280);
        });
        btn.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          const p = studio.pilotRegistry.get(pKey);
          if (!p) return;
          clearTimeout(studio.popup.hoverTimer);
          clearTimeout(studio.popup.closeTimer);
          const isSameOpen = studio.popup.pilot === p && studio.popup.el && studio.popup.el.classList.contains('open') && studio.popup.pinned;
          if (isSameOpen) {
            closePilotPopup();
          } else {
            studio.popup.pinned = false;
            openPilotPopup(btn, p, true);
          }
        });
      }
    });

    if (toPreload.length) {
      ensureBaseEnvironmentLoaded().then(() => {
        toPreload.forEach(c => preloadPilotAssets(c));
      });
    }
  }

  window.WotanParallaxStudio = {
    setRigConfig: applyServerRigConfig,
    setUserAvatarConfig,
    getDefaultAvatarConfig,
    resolvePilotAvatarConfig,
    buildPilotAvatarBadgeHtml,
    hydratePilotAvatars,
    openPilotPopup,
    closePilotPopup,
    mountUserStudio,
    mountAdminStudio
  };
})();
