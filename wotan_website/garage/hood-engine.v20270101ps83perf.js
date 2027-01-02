/* WOTAN RACE garage HOOD/ENGINE - owner order 2027-01-01 19:55
   Native function: open hood, original engine visible. Parts are the
   literal KIT00_HOOD_A + KIT00_HOOD_UNDER_A + KIT00_ENGINE_A/B
   (TIBURON: KIT00_ENGINE_UNLIT) extracted from GEOMETRY.BIN with the
   literal engine atlas decoded from TEXTURES.BIN (HUFF/JDLZ,
   ps83-motor-tex), served as GLB from R2
   hood/<CAR>.hood-engine.v20270101ps83tex1.glb.
   Paint is cloned from the live body_paint material ONLY onto the
   prim whose GLB material is PAINT|PAINT_MAT (its index varies per
   car - it is not always prim 0). Underside tex_<hash>|UNDER_MAT,
   carbon tex_a7366ae6|... and every other prim keep their named GLB
   material untouched: those textures exist in no TPK, nothing is
   invented and the underside never gets body paint.
   Split hoods STYLE21-25 HOOD_LEFT/RIGHT ship in the same GLB as
   hidden variants (window.__wotanHood.setSplit(style) to preview);
   per style/side only the largest mesh is kept, so LOD B/C and
   24-char-truncated duplicate names never stack.
   The core fuses the stock hood into body_paint, so opening swaps in
   a body_paint geometry clone with the hood-region triangles removed
   (centroid inside the hood AABB, shrunk) and restores it on close.
   Cars without the part (MW29 fused BODY, S2000/CORSA/PEUGOT106 GLB)
   simply get no button state change - nothing invented. */
(function () {
  'use strict';
  var BASE = 'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/hood/';
  var CARS = ('240SX 3000GT 350Z A3 CELICA CIVIC COROLLA ECLIPSE ESCALADE FOCUS G35 GOLF GTO HUMMER IMPREZAWRX IS300 LANCEREVO8 MIATA MUSTANGGT NAVIGATOR PEUGOT RSX RX7 RX8 SENTRA SKYLINE SUPRA TIBURON TT HS2000 INTEGRA IMPREZA25 LANCERES NEON03').split(' ');
  var state = { car: null, open: false, t: 0, target: 0, group: null, pivot: null,
                body: null, origGeo: null, cutGeo: null, split: 0, error: null, loading: false };
  var cache = {};

  function carIdFromDom() {
    try {
      var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
      if (def && def.dataset && def.dataset.defaultCar) return def.dataset.defaultCar.toUpperCase();
      var sub = document.getElementById('grCarSubtitle');
      var t = sub ? String(sub.textContent || '').toUpperCase() : '';
      for (var i = 0; i < CARS.length; i++) if (t.indexOf(CARS[i]) >= 0) return CARS[i];
      if (/SKYLINE/.test(t)) return 'SKYLINE';
      if (/MUSTANG/.test(t)) return 'MUSTANGGT';
      if (/IMPREZA|WRX/.test(t)) return 'IMPREZAWRX';
      if (/LANCER|EVO/.test(t)) return 'LANCEREVO8';
    } catch (e) { /* identity never breaks the car */ }
    return '';
  }

  /* capture scene like the other garage modules (Object3D.add hook) */
  var scenes = [];
  function hook(THREE) {
    if (THREE.Object3D.prototype.__wotanHoodHook) return;
    THREE.Object3D.prototype.__wotanHoodHook = true;
    var origAdd = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function () {
      var r = origAdd.apply(this, arguments);
      try {
        if (this.isScene && scenes.indexOf(this) < 0) scenes.push(this);
        for (var i = 0; i < arguments.length; i++)
          if (arguments[i] && arguments[i].isScene && scenes.indexOf(arguments[i]) < 0) scenes.push(arguments[i]);
      } catch (e) {}
      return r;
    };
  }
  function bestScene() {
    var best = null, n = -1;
    scenes.forEach(function (sc) {
      var c = 0; sc.traverse(function (o) { if (o.isMesh) c++; });
      if (c > n) { n = c; best = sc; }
    });
    return best;
  }
  function findBody(scene) {
    var body = null;
    scene.traverse(function (o) { if (!body && o.isMesh && o.name === 'body_paint') body = o; });
    return body;
  }

  function cutGeometry(THREE, geo, box) {
    var pos = geo.attributes.position, idx = geo.index;
    if (!pos || !idx) return null;
    var keep = [];
    var a = idx.array;
    for (var i = 0; i + 2 < a.length; i += 3) {
      var cx = 0, cy = 0, cz = 0;
      for (var k = 0; k < 3; k++) {
        cx += pos.getX(a[i + k]); cy += pos.getY(a[i + k]); cz += pos.getZ(a[i + k]);
      }
      cx /= 3; cy /= 3; cz /= 3;
      var inside = cx > box.min.x && cx < box.max.x &&
                   cy > box.min.y && cy < box.max.y &&
                   cz > box.min.z && cz < box.max.z;
      if (!inside) keep.push(a[i], a[i + 1], a[i + 2]);
    }
    var g = geo.clone();
    g.setIndex(keep);
    g.userData.wotanHoodCut = keep.length / 3;
    return g;
  }

  function loadCar(THREE, car) {
    if (cache[car]) return Promise.resolve(cache[car]);
    return import('three/addons/loaders/GLTFLoader.js').then(function (m) {
      return new m.GLTFLoader().loadAsync(BASE + car + '.hood-engine.v20270101ps83tex1.glb');
    }).then(function (gltf) { cache[car] = gltf.scene; return gltf.scene; });
  }

  /* Paint prim = GLB material named exactly PAINT|PAINT_MAT. Engine
     prims named <CAR>_ENGINE|PAINT_MAT carry the atlas and must not
     match. Every other prim (underside tex_<hash>|UNDER_MAT, carbon
     tex_a7366ae6|..., grill, badging) keeps its named GLB material,
     cloned only so the cached GLB is never mutated. */
  function paintPrimOnly(mesh, paint, paintClones) {
    var one = function (mat) {
      if (!mat) return mat;
      if (mat.name === 'PAINT|PAINT_MAT' && paint && paint.clone) {
        var c = paint.clone(); c.name = 'PAINT|PAINT_MAT';
        paintClones.push(c); return c;
      }
      return mat.clone ? mat.clone() : mat;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
  }
  function trisOf(mesh) {
    var g = mesh.geometry;
    if (!g) return 0;
    if (g.index) return g.index.count / 3;
    return g.attributes && g.attributes.position ? g.attributes.position.count / 3 : 0;
  }

  function buildGroup(THREE, src, body) {
    var group = new THREE.Group(); group.name = 'wotanHoodEngine';
    var hoodParts = [], engineParts = [], splitCand = {};
    src.traverse(function (o) {
      if (!o.isMesh) return;
      var n = o.name || '';
      var mesh = o.clone();
      if (/_KIT00_HOOD_A(_\d+)?$|_KIT00_HOOD_UNDER_A(_\d+)?$/.test(n)) hoodParts.push(mesh);
      else if (/_KIT00_ENGINE_[AB](_\d+)?$|_KIT00_ENGINE_UNLIT_?A?(_\d+)?$|_STYLE01_ENGINE_A(_\d+)?$/.test(n)) engineParts.push(mesh);
      else {
        var sm = n.match(/_STYLE(2[1-5])_HOOD_(LEFT|RIGHT)/) ||
                 n.match(/_KIT(2[1-5])_HOOD_UNDER_(LE|RI)/);
        if (sm) {
          var side = sm[2].indexOf('LE') === 0 ? 'L' : 'R';
          var kind = n.indexOf('_HOOD_UNDER_') >= 0 ? 'U' : 'H';
          var key = sm[1] + side + kind;
          /* LOD B/C and truncated duplicates share the name: keep
             only the largest mesh per style/side/kind (the A part) */
          if (!splitCand[key] || trisOf(mesh) > trisOf(splitCand[key]))
            splitCand[key] = mesh;
        }
      }
    });
    var splitParts = {};
    Object.keys(splitCand).forEach(function (key) {
      var style = key.slice(0, 2);
      (splitParts[style] = splitParts[style] || []).push(splitCand[key]);
    });
    /* stock engine first: KIT00 A/B, then KIT00 UNLIT (TIBURON's only
       stock engine, 998 tris), STYLE01 only as last fallback */
    var prefs = [/_KIT00_ENGINE_[AB](_\d+)?$/, /_KIT00_ENGINE_UNLIT_?A?(_\d+)?$/,
                 /_STYLE01_ENGINE_A(_\d+)?$/];
    for (var pi = 0; pi < prefs.length; pi++) {
      if (engineParts.some(function (m) { return prefs[pi].test(m.name); })) {
        engineParts = engineParts.filter(function (m) { return prefs[pi].test(m.name); });
        break;
      }
    }
    if (!hoodParts.length || !engineParts.length) return null;
    /* hood paint = clone of the live body paint, paint prim only */
    var paint = Array.isArray(body.material) ? body.material[0] : body.material;
    var paintClones = [];
    hoodParts.forEach(function (m) {
      paintPrimOnly(m, paint, paintClones);
      m.castShadow = false; m.receiveShadow = false;
    });
    Object.keys(splitParts).forEach(function (k) {
      splitParts[k].forEach(function (m) {
        paintPrimOnly(m, paint, paintClones);
        m.visible = false;
      });
    });
    /* engine legible: keep literal texture, lift with a bay light */
    var bay = new THREE.PointLight(0xfff2dd, 0, 3.2, 1.6);
    bay.name = 'wotanEngineBayLight';
    var hoodBox = new THREE.Box3();
    hoodParts.forEach(function (m) { hoodBox.expandByObject(m); });
    var pivot = new THREE.Group(); pivot.name = 'wotanHoodPivot';
    /* hinge on the windshield edge: rear (+z) top of the hood AABB.
       RX8/TT etc. all hinge at the cowl in UG2; no rear-hinge model
       in the 34 (proved by hood AABB sitting ahead of the cabin). */
    pivot.position.set(0, hoodBox.max.y - 0.02, hoodBox.max.z - 0.03);
    hoodParts.forEach(function (m) { m.position.sub(pivot.position); pivot.add(m); });
    Object.keys(splitParts).forEach(function (k) {
      splitParts[k].forEach(function (m) { m.position.sub(pivot.position); pivot.add(m); });
    });
    engineParts.forEach(function (m) { group.add(m); });
    bay.position.set(0, hoodBox.max.y + 0.55, (hoodBox.min.z + hoodBox.max.z) / 2);
    group.add(bay); group.add(pivot);
    return { group: group, pivot: pivot, hoodBox: hoodBox, bay: bay, splitParts: splitParts,
             hoodParts: hoodParts, engineParts: engineParts, paintClones: paintClones };
  }

  function detach() {
    if (state.group && state.group.parent) state.group.parent.remove(state.group);
    if (state.body && state.origGeo && state.body.geometry === state.cutGeo)
      state.body.geometry = state.origGeo;
    state.group = null; state.pivot = null; state.body = null;
    state.origGeo = null; state.cutGeo = null; state.open = false; state.t = 0; state.target = 0;
    syncButton();
  }

  function attach(THREE) {
    var car = carIdFromDom();
    if (CARS.indexOf(car) < 0) { detach(); state.car = car || null; return Promise.resolve(false); }
    var scene = bestScene(); if (!scene) return Promise.resolve(false);
    var body = findBody(scene); if (!body) return Promise.resolve(false);
    if (state.car === car && state.group && state.body === body) return Promise.resolve(true);
    detach(); state.car = car; state.loading = true;
    return loadCar(THREE, car).then(function (src) {
      state.loading = false;
      if (carIdFromDom() !== car) return false; /* swapped while loading */
      var built = buildGroup(THREE, src, body);
      if (!built) { state.error = 'no hood/engine part'; return false; }
      state.group = built.group; state.pivot = built.pivot; state.bay = built.bay;
      state.splitParts = built.splitParts; state.hoodParts = built.hoodParts;
      state.engineParts = built.engineParts; state.paintClones = built.paintClones;
      state.body = body; state.origGeo = body.geometry;
      var cut = built.hoodBox.clone();
      cut.min.x += 0.015; cut.max.x -= 0.015;      /* keep fender lips */
      cut.min.y += 0.01; cut.max.y += 0.05;
      cut.min.z += 0.01; cut.max.z -= 0.01;
      state.cutGeo = cutGeometry(THREE, body.geometry, cut);
      state.hoodBox = built.hoodBox;
      /* sit in the same parent/transform as the fused body */
      body.parent.add(state.group);
      state.group.position.copy(body.position);
      state.group.quaternion.copy(body.quaternion);
      state.group.scale.copy(body.scale);
      state.group.visible = false;
      syncButton();
      return true;
    }).catch(function (e) { state.loading = false; state.error = String(e && e.message || e); return false; });
  }

  /* if the owner changes paint while attached, the hood paint prim
     follows the live body_paint material (color/metal/rough) */
  function syncPaint() {
    if (!state.body || !state.paintClones || !state.paintClones.length) return;
    var live = Array.isArray(state.body.material) ? state.body.material[0] : state.body.material;
    if (!live || !live.color) return;
    state.paintClones.forEach(function (c) {
      if (c.color && !c.color.equals(live.color)) c.color.copy(live.color);
      if (typeof live.metalness === 'number') c.metalness = live.metalness;
      if (typeof live.roughness === 'number') c.roughness = live.roughness;
    });
  }
  function setOpen(open) {
    state.target = open ? 1 : 0;
    if (open && state.group) {
      state.group.visible = true;
      if (state.body && state.cutGeo) state.body.geometry = state.cutGeo;
    }
    syncButton();
  }
  var lastTick = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0;
    lastTick = now || 0;
    if (state.t === state.target) {
      if (state.t === 0 && state.group && state.group.visible) {
        state.group.visible = false;
        if (state.body && state.origGeo) state.body.geometry = state.origGeo;
        state.open = false; syncButton();
      }
      return;
    }
    var step = dt / 0.9; /* ~0.9s wall clock, frame-rate independent */
    state.t += state.target > state.t ? step : -step;
    state.t = Math.max(0, Math.min(1, state.t));
    var e = state.t * state.t * (3 - 2 * state.t); /* smoothstep */
    if (state.pivot) state.pivot.rotation.x = 0.92 * e; /* ~53deg, front lifts */
    if (state.bay) state.bay.intensity = 8 * e;
    state.open = state.t > 0.5;
  }

  var btn = null;
  function syncButton() {
    if (!btn) return;
    var has = CARS.indexOf(state.car) >= 0 && !!state.group;
    btn.classList.toggle('is-on', state.target === 1);
    btn.setAttribute('aria-pressed', state.target === 1 ? 'true' : 'false');
    btn.style.opacity = has ? '' : '0.45';
  }
  function mountButton() {
    if (btn || typeof document === 'undefined') return;
    var row = document.querySelector('.gr-fx-row');
    if (!row) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'gr-mini-btn'; btn.dataset.fx = 'hood';
    btn.textContent = 'HOOD'; btn.title = 'Open hood / engine';
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function () {
      if (!state.group) { attach(window.__THREE).then(function (ok) { if (ok) setOpen(state.target !== 1); }); return; }
      setOpen(state.target !== 1);
    });
    row.appendChild(btn);
    syncButton();
  }

  function boot() {
    import('three').then(function (THREE) {
      window.__THREE = window.__THREE || THREE;
      hook(THREE); mountButton(); tick();
      var lastCar = '';
      setInterval(function () {
        mountButton(); syncPaint();
        var car = carIdFromDom();
        if (car !== lastCar) { lastCar = car; detach(); state.car = car; } /* perf: GLB so no clique HOOD */
      }, 900);
    }).catch(function (e) { state.error = String(e && e.message || e); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  window.__wotanHood = {
    state: function () {
      return { car: state.car, open: state.open, t: +state.t.toFixed(3), target: state.target,
               hasGroup: !!state.group, loading: state.loading, error: state.error,
               hoodBox: state.hoodBox ? { mn: state.hoodBox.min.toArray(), mx: state.hoodBox.max.toArray() } : null,
               cutTris: state.cutGeo ? state.cutGeo.userData.wotanHoodCut : null,
               origTris: state.origGeo && state.origGeo.index ? state.origGeo.index.count / 3 : null,
               hoodMats: (state.hoodParts || []).map(function (m) {
                 return { mesh: m.name, mats: (Array.isArray(m.material) ? m.material : [m.material])
                   .map(function (x) { return x ? x.name : null; }) }; }),
               engineMats: (state.engineParts || []).map(function (m) {
                 return { mesh: m.name, mats: (Array.isArray(m.material) ? m.material : [m.material])
                   .map(function (x) { return x ? { name: x.name, map: !!x.map } : null; }) }; }),
               splitStyles: state.splitParts ? Object.keys(state.splitParts) : [] };
    },
    toggle: function () { setOpen(state.target !== 1); },
    setSplit: function (style) {
      state.split = style || 0;
      if (state.hoodParts) state.hoodParts.forEach(function (m) { m.visible = !state.split; });
      if (state.splitParts) Object.keys(state.splitParts).forEach(function (k) {
        state.splitParts[k].forEach(function (m) { m.visible = String(state.split) === k; });
      });
      return state.split;
    },
    cars: CARS.slice()
  };
})();
