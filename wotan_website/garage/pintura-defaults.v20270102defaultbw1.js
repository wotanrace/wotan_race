/* defaultbw1 — DEFAULT BLACK / DEFAULT WHITE (ordem dono 2027-01-02).
   SÓ carros da aba DEFAULTS (#grDefaultsList, core + extra-cards).
   DOOM COLLECTION/custom: pintura original restaurada byte a byte
   (color/map/vertexColors guardados antes do override).
   Fundo preto fora nos DEFAULTS: scene.background claro #dfe3e8
   (mesma cor do #grViewport/flicker) + loadgate claro.
   Pintura é a do material body_paint (MeshPhysicalMaterial do core):
   color branco/preto, map guardado e desligado (map escuro multiplicava
   e escondia a cor), vertexColors desligado no override. Sem filtro,
   sem hue, sem geometria nova, nada mais do carro tocado.
   Graft: <script src="pintura-defaults.v20270102defaultbw1.js"></script>
   depois do core e dos módulos (fim da lista), garage+climate. */
(function () {
  'use strict';
  if (window.__wotanDefaultPaint) return;

  var LS_KEY = 'wotanDefaultPaintV1';
  var mode = 'white'; /* dono pediu branco agora; BLACK continua existindo */
  try {
    var saved = localStorage.getItem(LS_KEY);
    if (saved === 'black' || saved === 'white') mode = saved;
  } catch (e) {}
  var COLORS = { white: 0xffffff, black: 0x050506 };
  var BG = 0xdfe3e8;
  var touched = new Map(); /* material -> original {color,map,vertexColors} */
  var bgTouched = new Map(); /* scene -> original background */

  function defaultsActive() {
    var tab = document.querySelector('[data-gr-panel-tab="defaults"]');
    if (tab && tab.getAttribute('aria-selected') !== 'true') return false;
    return !!document.querySelector(
      '#grDefaultsList .gr-default-card.is-active, #grDefaultsList .gr-extra-card.is-active');
  }
  function scene() {
    try { return window.__scene ? window.__scene() : null; } catch (e) { return null; }
  }
  function paintMaterials(sc) {
    var mats = new Set();
    sc.traverse(function (o) {
      if (!o.isMesh || o.name !== 'body_paint') return;
      var list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) { if (m && m.color) mats.add(m); });
    });
    /* prims de porta/capô que reusam o MESMO material da pintura */
    if (mats.size) sc.traverse(function (o) {
      if (!o.isMesh) return;
      var list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) { if (m && mats.has(m)) mats.add(m); });
    });
    return mats;
  }
  function applyPaint(sc) {
    paintMaterials(sc).forEach(function (m) {
      if (!touched.has(m)) touched.set(m, {
        color: m.color.getHex(), map: m.map || null,
        vertexColors: !!m.vertexColors
      });
      var hex = COLORS[mode];
      if (m.color.getHex() !== hex || m.map || m.vertexColors) {
        m.color.setHex(hex);
        m.map = null;
        m.vertexColors = false;
        m.needsUpdate = true;
      }
    });
  }
  function applyBg(sc) {
    var THREE = window.__THREE;
    if (!THREE || !THREE.Color) return;
    if (!bgTouched.has(sc)) bgTouched.set(sc, sc.background || null);
    if (!sc.background || !sc.background.isColor || sc.background.getHex() !== BG)
      sc.background = new THREE.Color(BG);
  }
  function restoreAll() {
    touched.forEach(function (orig, m) {
      try {
        m.color.setHex(orig.color);
        m.map = orig.map;
        m.vertexColors = orig.vertexColors;
        m.needsUpdate = true;
      } catch (e) {}
    });
    touched.clear();
    bgTouched.forEach(function (orig, sc) { try { sc.background = orig; } catch (e) {} });
    bgTouched.clear();
  }

  /* botões DEFAULT BLACK / DEFAULT WHITE acima da lista DEFAULTS */
  function mountButtons() {
    var list = document.getElementById('grDefaultsList');
    if (!list || document.getElementById('grDefaultPaintRow')) return;
    var row = document.createElement('div');
    row.id = 'grDefaultPaintRow';
    row.style.cssText = 'display:flex;gap:6px;padding:6px 0';
    ['black', 'white'].forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gr-mini-btn';
      b.dataset.defaultPaint = m;
      b.textContent = 'DEFAULT ' + m.toUpperCase();
      b.addEventListener('click', function () { setMode(m); });
      row.appendChild(b);
    });
    list.parentNode.insertBefore(row, list);
    syncButtons();
  }
  function syncButtons() {
    document.querySelectorAll('[data-default-paint]').forEach(function (b) {
      var on = b.dataset.defaultPaint === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setMode(m) {
    if (m !== 'black' && m !== 'white') return;
    mode = m;
    try { localStorage.setItem(LS_KEY, m); } catch (e) {}
    syncButtons();
    tick();
  }

  /* loadgate escuro fora (fundo preto da garagem) */
  function lightGate() {
    if (document.getElementById('grDefaultPaintStyle')) return;
    var st = document.createElement('style');
    st.id = 'grDefaultPaintStyle';
    st.textContent = '#grLoadGate{background:#dfe3e8!important}' +
      '#grViewport{background:#dfe3e8}#grViewport canvas{background:#dfe3e8}';
    document.head.appendChild(st);
  }

  function tick() {
    try {
      mountButtons();
      if (!defaultsActive()) { if (touched.size || bgTouched.size) restoreAll(); return; }
      lightGate();
      var sc = scene();
      if (!sc) return;
      applyBg(sc);
      applyPaint(sc);
    } catch (e) { /* pintura nunca quebra a garagem */ }
  }
  setInterval(tick, 700); /* core troca carro/material: mesmo ritmo do glass */
  document.addEventListener('click', function () { setTimeout(tick, 50); }, true);
  tick();

  window.__wotanDefaultPaint = {
    mode: function () { return mode; },
    set: setMode,
    state: function () {
      return { mode: mode, defaults: defaultsActive(),
               materials: touched.size, scenes: bgTouched.size };
    }
  };
})();
