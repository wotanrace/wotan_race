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
   without the part (MW29 fused, S2000); CORSA/PEUGOT106 literal
   from the complete UG2 GEOMETRY.BIN (ps83-corsa106-hood-trunk): no
   opening, nothing invented.
   EXT: cut triangles register with window.__wotanCut (cut-coordinator)
   when loaded, so trunk+doors+hood open together without restoring
   each other's geometry; legacy geometry swap otherwise. */
(function () {
  'use strict';
  var BASE = 'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/trunk/';
  var CARS = ('240SX 3000GT 350Z A3 CELICA CIVIC COROLLA CORSA ECLIPSE ESCALADE FOCUS G35 GOLF GTO HUMMER IMPREZAWRX IS300 LANCEREVO8 MIATA MUSTANGGT NAVIGATOR PEUGOT106 PEUGOT RSX RX7 RX8 SENTRA SKYLINE SUPRA TIBURON TT HS2000 INTEGRA IMPREZA25 LANCERES NEON03').split(' ');
  var state = { car: null, open: false, t: 0, target: 0, group: null, pivot: null,
                cuts: [], kind: null, angle: 1.0, error: null, loading: false, loadingCar: null, attachPromise: null,
                source: null, literalParts: null, literalMesh: null, extraGroup: null, extraError: null };
  var cache = {};


  /* ps83-op1 dono unico do botao: carro de corte (24) = botao do modulo
     corte-hood-trunk; literal nao toca opacity/is-on/aria nele. Decidido
     do DOM nos dois modulos, sem depender de ordem de scan. */
  var CORTE_CARS = ('911TURBO 997S C6R CARRERAGT CAYMANS CLIO CLK500 COPCROSS COPGTO COPMIDSIZE COPSUV COPSUVL CORVETTE DB9 ELISE FORDGT GALLARDO GTI M3GTRE46 MURCIELAGO S2000 SL500 SLR VIPER').split(' ');
  function corteCarFromDom() {
    try {
      var extra = document.querySelector('#grDefaultsList .gr-extra-card.is-active');
      if (extra && extra.dataset && extra.dataset.extraCar)
        return CORTE_CARS.indexOf(extra.dataset.extraCar.toUpperCase()) >= 0;
      var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
      if (def && def.dataset && def.dataset.defaultCar)
        return CORTE_CARS.indexOf(def.dataset.defaultCar.toUpperCase()) >= 0;
      var sub = document.getElementById('grCarSubtitle');
      var t = sub ? String(sub.textContent || '').toUpperCase() : '';
      var sorted = CORTE_CARS.slice().sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < sorted.length; i++) if (t.indexOf(sorted[i]) >= 0) return true;
    } catch (e) { /* identity never breaks the car */ }
    return false;
  }

  var SUBTITLE_MODEL = [
    [/HS2000/, 'HS2000'], [/INTEGRA/, 'INTEGRA'], [/NEON/, 'NEON03'],
    [/IMPREZA 2\.5|IMPREZA25/, 'IMPREZA25'], [/LANCER ES\b|LANCERES/, 'LANCERES'],
    [/M3 GTR|M3GTRE46/, 'M3GTRE46'],
    [/COP CROSS|COPCROSS/, 'COPCROSS'], [/COP GTO|COPGTO/, 'COPGTO'],
    [/COP MIDSIZE|COPMIDSIZE/, 'COPMIDSIZE'], [/COP SUV LIGHT|COPSUVL/, 'COPSUVL'],
    [/COP SUV|COPSUV/, 'COPSUV'],
    [/911/, '911TURBO'], [/997/, '997S'], [/C6\.?R/, 'C6R'],
    [/CARRERA GT|CARRERAGT/, 'CARRERAGT'], [/CAYMAN/, 'CAYMANS'],
    [/CLK ?500|CLK500/, 'CLK500'], [/CORVETTE/, 'CORVETTE'],
    [/FORD GT|FORDGT/, 'FORDGT'], [/\bGTI\b/, 'GTI'],
    [/SL ?500|SL500/, 'SL500'], [/\bSLR\b/, 'SLR'], [/DB9/, 'DB9'],
    [/ELISE/, 'ELISE'], [/CLIO/, 'CLIO'], [/GALLARDO/, 'GALLARDO'],
    [/MURCIELAGO/, 'MURCIELAGO'], [/VIPER/, 'VIPER'],
    [/106/, 'PEUGOT106'], [/206/, 'PEUGOT'], [/PEUGEOT|PEUGOT/, 'PEUGOT'],
    [/SKYLINE/, 'SKYLINE'], [/SUPRA/, 'SUPRA'], [/350Z/, '350Z'],
    [/240SX/, '240SX'], [/RX-?7/, 'RX7'], [/RX-?8/, 'RX8'],
    [/S2000/, 'S2000'], [/CIVIC/, 'CIVIC'], [/GOLF/, 'GOLF'],
    [/MIATA|MX-?5/, 'MIATA'], [/\bTT\b/, 'TT'], [/\bA3\b/, 'A3'],
    [/RSX/, 'RSX'], [/G35/, 'G35'], [/ESCALADE/, 'ESCALADE'],
    [/NAVIGATOR/, 'NAVIGATOR'], [/HUMMER/, 'HUMMER'],
    [/MUSTANG/, 'MUSTANGGT'], [/ECLIPSE/, 'ECLIPSE'],
    [/CELICA/, 'CELICA'], [/COROLLA/, 'COROLLA'], [/FOCUS/, 'FOCUS'],
    [/SENTRA/, 'SENTRA'], [/TIBURON/, 'TIBURON'], [/CORSA/, 'CORSA'],
    [/IMPREZA|WRX/, 'IMPREZAWRX'], [/LANCER|EVO/, 'LANCEREVO8'],
    [/IS300/, 'IS300'], [/3000GT/, '3000GT'], [/\bGTO\b/, 'GTO'],
  ];
  function subtitleModel(t) {
    var up = String(t || '').toUpperCase();
    for (var i = 0; i < SUBTITLE_MODEL.length; i++)
      if (SUBTITLE_MODEL[i][0].test(up)) return SUBTITLE_MODEL[i][1];
    return null;
  }
  function carIdFromDom() {
    try {
      /* ps83 alias66: extra-card first (hood/trunk had none: IMPREZA25
         took WRX hood, COPGTO took GTO, CORVETTE took TT substring) */
      var extra = document.querySelector('#grDefaultsList .gr-extra-card.is-active');
      if (extra && extra.dataset && extra.dataset.extraCar) {
        var eid = extra.dataset.extraCar.toUpperCase();
        return CARS.indexOf(eid) >= 0 ? eid : '';
      }
      var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
      if (def && def.dataset && def.dataset.defaultCar) return def.dataset.defaultCar.toUpperCase();
      var sub = document.getElementById('grCarSubtitle');
      var id = subtitleModel(sub ? sub.textContent : '');
      if (id && CARS.indexOf(id) >= 0) return id;
    } catch (e) { /* identity never breaks the car */ }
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
  function wotanSceneRoots() { /* ps83 cena: __scene do core (hook add perde cena ja montada) */
    var roots = scenes.slice();
    try { if (window.__scene) { var hs = window.__scene(); if (hs && roots.indexOf(hs) < 0) roots.push(hs); } } catch (e) {}
    return roots;
  }
  function bestScene() {
    var best = null, n = -1;
    wotanSceneRoots().forEach(function (sc) {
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

  /* ps83-trunk-doom: cena DOOM/custom nao funde em body_paint — a part
     real KIT00_TRUNK_A (+UNDER/BRAKELIGHT_TRUNK se houver) ja esta na
     cena. Pivot na borda dianteira/topo (min.z do bbox), attach
     preserva mundo, nenhuma geometria nova. Audio/under literais vem
     do mesmo GLB trunk (mesmo espaco BIN) e so aparecem abertos;
     falha de load nao bloqueia abrir a tampa da cena. */
  function findLiteralTrunk() {
    var found = [];
    wotanSceneRoots().forEach(function (root) {
      root.traverse(function (o) {
        if (!o.isMesh || !o.name || found.indexOf(o) >= 0) return;
        if (/_KIT00_TRUNK_A$|_KIT00_TRUNK_UNDE(R_?A?)?$|_KIT00_BRAKELIGHT_TRUNK/.test(o.name)) found.push(o);
      });
    });
    return found;
  }
  function installLiteralTrunk(THREE, car) {
    var parts = findLiteralTrunk();
    var lid = parts.filter(function (o) { return /_KIT00_TRUNK_A$/.test(o.name); });
    if (!lid.length || !lid[0].parent) return false;
    var box = new THREE.Box3();
    lid.forEach(function (m) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
    var zlen = box.max.z - box.min.z, h = box.max.y - box.min.y;
    state.kind = zlen > 1.0 ? 'hatch' : (h > 0.9 ? 'tailgate' : 'sedan');
    state.angle = state.kind === 'hatch' ? 0.88 : (state.kind === 'tailgate' ? 1.22 : 1.02);
    var pivot = new THREE.Group(); pivot.name = 'wotanTrunkPivot';
    pivot.position.set(0, box.max.y - 0.02, box.min.z + 0.03);
    lid[0].parent.add(pivot);
    state.literalParts = [];
    parts.forEach(function (mesh) {
      state.literalParts.push({ mesh: mesh, parent: mesh.parent });
      pivot.attach(mesh);
    });
    state.group = pivot; state.pivot = pivot; state.body = null;
    state.literalMesh = lid[0]; state.lidBox = box;
    state.partNames = parts.map(function (m) { return m.name; });
    state.source = 'literal-parts'; state.car = car;
    var lamp = new THREE.PointLight(0xfff2dd, 0, 3.0, 1.6);
    lamp.name = 'wotanTrunkLight';
    lamp.position.set(0, box.max.y + 0.45, (box.min.z + box.max.z) / 2 + 0.25);
    state.lamp = lamp;
    var extra = new THREE.Group(); extra.name = 'wotanTrunkAudioLiteral';
    extra.visible = false;
    if (pivot.parent) pivot.parent.add(extra);
    extra.add(lamp); state.extraGroup = extra;
    syncButton();
    loadCar(car).then(function (src) {
      if (state.source !== 'literal-parts' || state.car !== car || !state.extraGroup) return;
      var built = buildGroup(THREE, src, { material: lid[0].material });
      if (!built) return;
      built.audioParts.filter(function (m) { return !/_TRUNK_AUDIO_U/.test(m.name); }).forEach(function (m) { state.extraGroup.add(m); }); /* AUDIO_U = tampa duplicada */
      state.partNames = state.partNames.concat(built.audioParts.map(function (m) { return m.name; }));
      var sceneUnder = parts.some(function (o) { return /TRUNK_UNDE/.test(o.name); });
      if (!sceneUnder) built.lidParts.filter(function (m) { return /TRUNK_UNDE/.test(m.name); })
        .forEach(function (m) {
          m.position.add(built.pivot.position); /* volta identidade no espaco do pai */
          m.position.sub(pivot.position); pivot.add(m); /* filho do pivot: segue a tampa mesmo se load fechar aberto */
          state.literalParts.push({ mesh: m, parent: null, glb: true });
        });
      if (state.target === 1) state.extraGroup.visible = true;
    }).catch(function (e) { state.extraError = String(e && e.message || e); });
    return true;
  }

  function boxTris(geo, box) {
    var pos = geo.attributes.position, idx = geo.index, out = [];
    if (!pos) return out;
    var total = idx ? idx.count / 3 : pos.count / 3;
    for (var t = 0; t < total; t++) {
      var cx = 0, cy = 0, cz = 0;
      for (var k = 0; k < 3; k++) {
        var vi = idx ? idx.array[t * 3 + k] : t * 3 + k;
        cx += pos.getX(vi); cy += pos.getY(vi); cz += pos.getZ(vi);
      }
      cx /= 3; cy /= 3; cz /= 3;
      if (cx > box.min.x && cx < box.max.x && cy > box.min.y &&
          cy < box.max.y && cz > box.min.z && cz < box.max.z) out.push(t);
    }
    return out;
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
    return Promise.all([import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js')]).then(function (m) {
      var loader = new m[0].GLTFLoader(); loader.setMeshoptDecoder(m[1].MeshoptDecoder);
      return loader.loadAsync(BASE + car + ((car==='CORSA'||car==='PEUGOT106') ? '.trunk.v20270101ps83comp1.glb' : '.trunk.v20270101ps83tex1comp1.glb')); /* ps83 trunk-tex */
    }).then(function (gltf) { cache[car] = gltf.scene; return gltf.scene; });
  }

  function buildGroup(THREE, src, body) {
    var group = new THREE.Group(); group.name = 'wotanTrunk';
    var lidParts = [], audioParts = [];
    src.traverse(function (o) {
      if (!o.isMesh) return;
      var n = o.name || '', mesh = o.clone();
      if (/_KIT00_TRUNK_A(_\d+)?$|_KIT00_TRUNK_UNDE(R_?A?)?(_\d+)?$|_KIT00_BRAKELIGHT_TRUNK/.test(n)) lidParts.push(mesh); /* nome27: UNDE prefixo 10 */
      else if (/_KIT00_TRUNK_AUDI/.test(n)) audioParts.push(mesh); /* nome27: AUDI prefixo 10 */
    });
    if (!lidParts.length) return null;
    var paint = Array.isArray(body.material) ? body.material[0] : body.material;
    lidParts.forEach(function (m) {
      /* ps83 trunk pintura: so prim tex_3c84d757 recebe pintura */
      if (/_TRUNK_A(_\d+)?$/.test(m.name) && paint && paint.clone &&
          m.material && m.material.name === 'tex_3c84d757') {
        m.material = paint.clone();
        if ('vertexColors' in m.material) m.material.vertexColors = false;
      }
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
    if (window.__wotanCut) window.__wotanCut.unregister('trunk');
    if (state.literalParts) { /* ps83-trunk-doom: devolve parts ao pai, pose fechada */
      if (state.pivot) { state.pivot.rotation.x = 0; state.pivot.updateMatrixWorld(true); }
      state.literalParts.forEach(function (lp) {
        if (lp.glb) { if (lp.mesh.parent) lp.mesh.parent.remove(lp.mesh); }
        else if (lp.parent) lp.parent.attach(lp.mesh);
      });
      state.literalParts = null; state.literalMesh = null; state.source = null;
    }
    if (state.extraGroup && state.extraGroup.parent) state.extraGroup.parent.remove(state.extraGroup);
    state.extraGroup = null;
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
    var found = findMeshes(scene);
    if (!found.body) { /* ps83-trunk-doom */
      if (state.car === car && state.group && state.source === 'literal-parts') return Promise.resolve(true);
      var wantL = state.target; detach(); state.target = wantL;
      return Promise.resolve(installLiteralTrunk(THREE, car));
    }
    if (state.car === car && state.group && state.body === found.body) return Promise.resolve(true);
    var want = state.target; detach(); state.target = want;
    state.car = car; state.loading = true; state.loadingCar = car;
    return state.attachPromise = loadCar(car).then(function (src) {
      state.loading = false; state.loadingCar = null;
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
        if (g) {
          state.cuts.push({ mesh: mesh, orig: mesh.geometry, cut: g, name: mesh.name });
          if (window.__wotanCut)
            window.__wotanCut.register('trunk', mesh, boxTris(mesh.geometry, cut), false);
        }
      });
      found.body.parent.add(state.group);
      state.group.position.copy(found.body.position);
      state.group.quaternion.copy(found.body.quaternion);
      state.group.scale.copy(found.body.scale);
      state.group.visible = false;
      syncButton();
      return true;
    }).catch(function (e) { state.loading = false; state.loadingCar = null; state.error = String(e && e.message || e); return false; });
  }

  function setOpen(open) {
    state.target = open ? 1 : 0;
    if (open && state.group) {
      if (!state.literalParts) state.group.visible = true;
      if (state.extraGroup) state.extraGroup.visible = true;
      if (window.__wotanCut) window.__wotanCut.setActive('trunk', true);
      else state.cuts.forEach(function (c) { c.mesh.geometry = c.cut; });
    }
    syncButton();
  }
  /* perf: GLB so no clique. target=1 e a intencao de abrir; attach
     tardio (load/swap) so abre se a intencao continuar de pe. */
  function ensureOpen() {
    if (state.group) { setOpen(true); return Promise.resolve(true); }
    if (CARS.indexOf(carIdFromDom()) < 0) return Promise.resolve(false);
    state.target = 1; syncButton();
    if (state.loading && state.attachPromise)
      return state.attachPromise.then(function () {
        return state.target === 1 && !state.group ? ensureOpen() : !!state.group;
      });
    return attach(window.__THREE).then(function (ok) {
      if (ok && state.target === 1) setOpen(true);
      else if (!ok && state.target === 1 && CARS.indexOf(carIdFromDom()) >= 0 &&
               carIdFromDom() !== state.car) return ensureOpen(); /* trocou no load */
      else if (!ok && state.error) { state.target = 0; syncButton(); } /* sem erro = modelo nao pronto: scan retenta */
      return ok;
    });
  }
  function toggleOpen() {
    if (state.target === 1) {
      state.target = 0;
      if (state.group) setOpen(false); else syncButton();
    } else ensureOpen();
  }
  var lastTick = 0;
  function tick(now) { /* ps83-trunk-doom: interval, rAF throttled nao trava abertura */
    var dt = lastTick ? Math.min(100, now - lastTick) : 16;
    lastTick = now;
    if (state.t === state.target) {
      if (state.t === 0 && state.group && (state.group.visible || (state.extraGroup && state.extraGroup.visible))) {
        if (!state.literalParts) state.group.visible = false;
        if (state.extraGroup) state.extraGroup.visible = false;
        if (window.__wotanCut) window.__wotanCut.setActive('trunk', false);
        else state.cuts.forEach(function (c) { c.mesh.geometry = c.orig; });
        state.open = false; syncButton();
      }
      return;
    }
    var step = dt / 900; /* 0.9s wall-clock */
    state.t += state.target > state.t ? step : -step;
    state.t = Math.max(0, Math.min(1, state.t));
    var e = state.t * state.t * (3 - 2 * state.t);
    if (state.pivot) state.pivot.rotation.x = -state.angle * e;
    if (state.lamp) state.lamp.intensity = 5 * e;
    state.open = state.t > 0.5;
  }

  var btn = null;
  function syncButton() {
    if (!btn) return;
    if (corteCarFromDom()) return; /* ps83-op1: dono e o corte */
    var has = CARS.indexOf(state.car) >= 0; /* perf: sem group ainda e suportado */
    btn.classList.toggle('is-on', state.target === 1);
    btn.setAttribute('aria-pressed', state.target === 1 ? 'true' : 'false');
    btn.setAttribute('aria-disabled', has ? 'false' : 'true'); /* botoes1 */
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
    btn.addEventListener('click', toggleOpen);
    row.appendChild(btn);
    if (!state.car) state.car = carIdFromDom() || null;
    syncButton();
  }

  function boot() {
    import('three').then(function (THREE) {
      window.__THREE = window.__THREE || THREE;
      hook(THREE); mountButton(); setInterval(function () { tick(performance.now()); }, 50);
      var lastCar = '';
      setInterval(function () {
        mountButton();
        var car = carIdFromDom();
        if (car !== lastCar) { lastCar = car; detach(); state.target = 0; state.car = car; syncButton(); }
        else if (state.group && !state.loading) {
          /* modelo trocou por baixo: fechado so desanexa (zero fetch);
             aberto reanexa e reabre (intencao veio do clique) */
          var sc = bestScene(), f = sc && findMeshes(sc);
          if (state.source === 'literal-parts' && (!state.literalMesh || !state.literalMesh.parent ||
              findLiteralTrunk().indexOf(state.literalMesh) < 0)) {
            if (state.target === 1) { detach(); state.target = 1; state.car = car; ensureOpen(); }
            else { detach(); state.car = car; syncButton(); }
          }
          else if (f && f.body && f.body !== state.body) {
            if (state.target === 1) { detach(); state.target = 1; state.car = car; ensureOpen(); }
            else { detach(); state.car = car; syncButton(); }
          }
        }
        else if (state.target === 1 && !state.group && !state.loading &&
                 CARS.indexOf(car) >= 0) ensureOpen(); /* clique antes do modelo/THREE */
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
               kind: state.kind, hasGroup: !!state.group, loading: state.loading, error: state.error, source: state.source, extraError: state.extraError,
               parts: state.partNames || [],
               lidBox: state.lidBox ? { mn: state.lidBox.min.toArray(), mx: state.lidBox.max.toArray() } : null,
               cuts: state.cuts.map(function (c) { return { mesh: c.name, removed: c.cut.userData.wotanTrunkCut }; }) };
    },
    toggle: toggleOpen,
    open: ensureOpen,
    close: function () { state.target = 0; if (state.group) setOpen(false); else syncButton(); },
    cars: CARS.slice()
  };
})();
