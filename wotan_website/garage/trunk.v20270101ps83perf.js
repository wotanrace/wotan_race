/* WOTAN RACE garage TRUNK - owner order 2027-01-01 19:55
   Native function: open trunk/hatch, original trunk audio visible.
   Parts are the literal KIT00_TRUNK_A + KIT00_TRUNK_UNDER_A +
   KIT00_TRUNK_AUDIO_A/UNLIT (+ KIT00_BRAKELIGHT_TRUNK on the lid,
   e.g. GOLF) extracted from GEOMETRY.BIN (ps83-malas/extract.py),
   served as GLB from R2 trunk/<CAR>.trunk.v20270101ps83.glb.
   TRUNK_B/C are LODs and stay out. Hatch cars (lid AABB z-length
   > 1.0) hinge at the roof edge and rear-glass triangles inside
   the lid AABB are cut from the glass mesh so glass rises with
   the hatch; sedans/SUV tailgates hinge at front/top lid edge.
   Core fuses stock lid into body_paint: opening swaps in geometry
   clones with lid triangles removed, restores on close. Cars
   without the part (MW29 fused, S2000/CORSA/PEUGOT106): no
   opening, nothing invented. */
(function () {
  'use strict';
  var BASE = 'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/trunk/';
  var CARS = ('240SX 3000GT 350Z A3 CELICA CIVIC COROLLA ECLIPSE ESCALADE FOCUS G35 GOLF GTO HUMMER IMPREZAWRX IS300 LANCEREVO8 MIATA MUSTANGGT NAVIGATOR PEUGOT RSX RX7 RX8 SENTRA SKYLINE SUPRA TIBURON TT HS2000 INTEGRA IMPREZA25 LANCERES NEON03').split(' ');
  var state = { car: null, open: false, t: 0, target: 0, group: null, pivot: null,
                cuts: [], kind: null, angle: 1.0, error: null, loading: false };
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
    } catch (e) {}
    return '';
  }

  var scenes = [];
  function hook(THREE) {
    if (THREE.Object3D.prototype.__wotanTrunkHook) return;
    THREE.Object3D.prototype.__wotanTrunkHook = true;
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
  function findMeshes(scene) {
    var body = null, glass = [];
    scene.traverse(function (o) {
      if (!o.isMesh) return;
      if (!body && o.name === 'body_paint') body = o;
      else if (/glass|window/i.test(o.name || '')) glass.push(o);
    });
    return { body: body, glass: glass };
  }

  function cutGeometry(geo, box) {
    var pos = geo.attributes.position, idx = geo.index;
    if (!pos || !idx) return null;
    var keep = [], removed = 0, a = idx.array;
    for (var i = 0; i + 2 < a.length; i += 3) {
      var cx = 0, cy = 0, cz = 0;
      for (var k = 0; k < 3; k++) {
        cx += pos.getX(a[i + k]); cy += pos.getY(a[i + k]); cz += pos.getZ(a[i + k]);
      }
      cx /= 3; cy /= 3; cz /= 3;
      var inside = cx > box.min.x && cx < box.max.x &&
                   cy > box.min.y && cy < box.max.y &&
                   cz > box.min.z && cz < box.max.z;
      if (!inside) keep.push(a[i], a[i + 1], a[i + 2]); else removed++;
    }
    if (!removed) return null;
    var g = geo.clone();
    g.setIndex(keep);
    g.userData.wotanTrunkCut = removed;
    return g;
  }

  function loadCar(car) {
    if (cache[car]) return Promise.resolve(cache[car]);
    return import('three/addons/loaders/GLTFLoader.js').then(function (m) {
      return new m.GLTFLoader().loadAsync(BASE + car + '.trunk.v20270101ps83.glb');
    }).then(function (gltf) { cache[car] = gltf.scene; return gltf.scene; });
  }

  function buildGroup(THREE, src, body) {
    var group = new THREE.Group(); group.name = 'wotanTrunk';
    var lidParts = [], audioParts = [];
    src.traverse(function (o) {
      if (!o.isMesh) return;
      var n = o.name || '', mesh = o.clone();
      if (/_KIT00_TRUNK_A(_\d+)?$|_KIT00_TRUNK_UNDER_?A?(_\d+)?$|_KIT00_BRAKELIGHT_TRUNK/.test(n)) lidParts.push(mesh);
      else if (/_KIT00_TRUNK_AUDIO/.test(n)) audioParts.push(mesh);
    });
    if (!lidParts.length) return null;
    var paint = Array.isArray(body.material) ? body.material[0] : body.material;
    lidParts.forEach(function (m) {
      if (/_TRUNK_A(_\d+)?$/.test(m.name) && paint && paint.clone) m.material = paint.clone();
      m.castShadow = false; m.receiveShadow = false;
    });
    var lidBox = new THREE.Box3();
    lidParts.forEach(function (m) { if (/_TRUNK_A(_\d+)?$/.test(m.name)) lidBox.expandByObject(m); });
    if (lidBox.isEmpty()) lidParts.forEach(function (m) { lidBox.expandByObject(m); });
    var zlen = lidBox.max.z - lidBox.min.z, h = lidBox.max.y - lidBox.min.y;
    var kind = zlen > 1.0 ? 'hatch' : (h > 0.9 ? 'tailgate' : 'sedan');
    var angle = kind === 'hatch' ? 0.88 : (kind === 'tailgate' ? 1.22 : 1.02);
    var pivot = new THREE.Group(); pivot.name = 'wotanTrunkPivot';
    pivot.position.set(0, lidBox.max.y - 0.02, lidBox.min.z + 0.03);
    lidParts.forEach(function (m) { m.position.sub(pivot.position); pivot.add(m); });
    audioParts.forEach(function (m) { m.castShadow = false; group.add(m); });
    var lamp = new THREE.PointLight(0xfff2dd, 0, 3.0, 1.6);
    lamp.name = 'wotanTrunkLight';
    lamp.position.set(0, lidBox.max.y + 0.45, (lidBox.min.z + lidBox.max.z) / 2 + 0.25);
    group.add(lamp); group.add(pivot);
    return { group: group, pivot: pivot, lidBox: lidBox, lamp: lamp,
             lidParts: lidParts, audioParts: audioParts, kind: kind, angle: angle };
  }

  function detach() {
    if (state.group && state.group.parent) state.group.parent.remove(state.group);
    state.cuts.forEach(function (c) { if (c.mesh.geometry === c.cut) c.mesh.geometry = c.orig; });
    state.cuts = []; state.group = null; state.pivot = null; state.body = null;
    state.open = false; state.t = 0; state.target = 0; state.kind = null;
    syncButton();
  }

  function attach(THREE) {
    var car = carIdFromDom();
    if (CARS.indexOf(car) < 0) { detach(); state.car = car || null; return Promise.resolve(false); }
    var scene = bestScene(); if (!scene) return Promise.resolve(false);
    var found = findMeshes(scene); if (!found.body) return Promise.resolve(false);
    if (state.car === car && state.group && state.body === found.body) return Promise.resolve(true);
    detach(); state.car = car; state.loading = true;
    return loadCar(car).then(function (src) {
      state.loading = false;
      if (carIdFromDom() !== car) return false;
      var built = buildGroup(THREE, src, found.body);
      if (!built) { state.error = 'no trunk part'; return false; }
      state.group = built.group; state.pivot = built.pivot; state.lamp = built.lamp; state.body = found.body;
      state.kind = built.kind; state.angle = built.angle; state.lidBox = built.lidBox;
      state.partNames = built.lidParts.concat(built.audioParts).map(function (m) { return m.name; });
      var cut = built.lidBox.clone();
      cut.min.x += 0.015; cut.max.x -= 0.015;
      cut.min.y += 0.01; cut.max.y += 0.03;
      cut.min.z += 0.01; cut.max.z -= 0.01;
      state.cuts = [];
      [found.body].concat(found.glass).forEach(function (mesh) {
        var g = cutGeometry(mesh.geometry, cut);
        if (g) state.cuts.push({ mesh: mesh, orig: mesh.geometry, cut: g, name: mesh.name });
      });
      found.body.parent.add(state.group);
      state.group.position.copy(found.body.position);
      state.group.quaternion.copy(found.body.quaternion);
      state.group.scale.copy(found.body.scale);
      state.group.visible = false;
      syncButton();
      return true;
    }).catch(function (e) { state.loading = false; state.error = String(e && e.message || e); return false; });
  }

  function setOpen(open) {
    state.target = open ? 1 : 0;
    if (open && state.group) {
      state.group.visible = true;
      state.cuts.forEach(function (c) { c.mesh.geometry = c.cut; });
    }
    syncButton();
  }
  var lastTick = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = lastTick ? Math.min(100, now - lastTick) : 16;
    lastTick = now;
    if (state.t === state.target) {
      if (state.t === 0 && state.group && state.group.visible) {
        state.group.visible = false;
        state.cuts.forEach(function (c) { c.mesh.geometry = c.orig; });
        state.open = false; syncButton();
      }
      return;
    }
    var step = dt / 900; /* 0.9s wall-clock */
    state.t += state.target > state.t ? step : -step;
    state.t = Math.max(0, Math.min(1, state.t));
    var e = state.t * state.t * (3 - 2 * state.t);
    if (state.pivot) state.pivot.rotation.x = -state.angle * e;
    if (state.lamp) state.lamp.intensity = 12 * e;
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
    btn.type = 'button'; btn.className = 'gr-mini-btn'; btn.dataset.fx = 'trunk';
    btn.textContent = 'TRUNK'; btn.title = 'Open trunk';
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
        mountButton();
        var car = carIdFromDom();
        if (car !== lastCar) { lastCar = car; detach(); state.car = car; } /* perf: GLB so no clique TRUNK */
      }, 900);
    }).catch(function (e) { state.error = String(e && e.message || e); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  window.__wotanTrunk = {
    state: function () {
      return { car: state.car, open: state.open, t: +state.t.toFixed(3), target: state.target,
               kind: state.kind, hasGroup: !!state.group, loading: state.loading, error: state.error,
               parts: state.partNames || [],
               lidBox: state.lidBox ? { mn: state.lidBox.min.toArray(), mx: state.lidBox.max.toArray() } : null,
               cuts: state.cuts.map(function (c) { return { mesh: c.name, removed: c.cut.userData.wotanTrunkCut }; }) };
    },
    toggle: function () { setOpen(state.target !== 1); },
    cars: CARS.slice()
  };
})();
