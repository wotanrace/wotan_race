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
   CORSA/PEUGOT106 literal parts from the complete UG2 GEOMETRY.BIN
   (ps83-corsa106-hood-trunk) close 66/66. Cars without the part
   (MW29 fused BODY, S2000 GLB)
   simply get no button state change - nothing invented.
   EXT: cut triangles register with window.__wotanCut (cut-coordinator)
   when loaded, so hood+doors+trunk open together without restoring
   each other's geometry; legacy geometry swap otherwise. */
(function () {
  'use strict';
  var BASE = 'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/hood/';
  var CARS = ('240SX 3000GT 350Z A3 CELICA CIVIC COROLLA CORSA ECLIPSE ESCALADE FOCUS G35 GOLF GTO HUMMER IMPREZAWRX IS300 LANCEREVO8 MIATA MUSTANGGT NAVIGATOR PEUGOT106 PEUGOT RSX RX7 RX8 SENTRA SKYLINE SUPRA TIBURON TT HS2000 INTEGRA IMPREZA25 LANCERES NEON03').split(' ');
  var state = { car: null, open: false, t: 0, target: 0, group: null, pivot: null,
                body: null, origGeo: null, cutGeo: null, split: 0, error: null, loading: false, loadingCar: null, attachPromise: null,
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
  function findBody(scene) {
    var body = null;
    scene.traverse(function (o) { if (!body && o.isMesh && o.name === 'body_paint') body = o; });
    return body;
  }

  /* ps83-hood-doom: cena DOOM/custom nao funde em body_paint — a part
     real KIT00_HOOD_A (+UNDER se houver) ja esta na cena. Pivot na
     borda do para-brisa (max.z do bbox), attach preserva mundo,
     nenhuma geometria nova. Engine/under literais vem do mesmo GLB
     hood-engine (mesmo espaco BIN da cena) e so aparecem abertos;
     falha de load nao bloqueia abrir o capo da cena. */
  function findLiteralHood() {
    var found = [];
    wotanSceneRoots().forEach(function (root) {
      root.traverse(function (o) {
        if (!o.isMesh || !o.name || found.indexOf(o) >= 0) return;
        if (/_KIT00_HOOD_A$|_KIT00_HOOD_UNDER_?[ABC]?$|_STYLE2[1-5]_HOOD_(LEFT|RIGHT)_?A?$/.test(o.name)) found.push(o);
      });
    });
    return found;
  }
  function installLiteralHood(THREE, car) {
    var parts = findLiteralHood();
    var hood = parts.filter(function (o) { return /_KIT00_HOOD_A$|_STYLE2[1-5]_HOOD_(LEFT|RIGHT)_?A?$/.test(o.name); });
    if (!hood.length || !hood[0].parent) return false;
    var box = new THREE.Box3();
    hood.forEach(function (m) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
    var pivot = new THREE.Group(); pivot.name = 'wotanHoodPivot';
    pivot.position.set(0, box.max.y - 0.02, box.max.z - 0.03);
    hood[0].parent.add(pivot);
    state.literalParts = [];
    parts.forEach(function (mesh) {
      state.literalParts.push({ mesh: mesh, parent: mesh.parent });
      pivot.attach(mesh);
    });
    state.group = pivot; state.pivot = pivot; state.body = null;
    state.literalMesh = hood[0]; state.hoodBox = box; state.hoodParts = parts;
    state.source = 'literal-parts'; state.car = car;
    var bay = new THREE.PointLight(0xfff2dd, 0, 3.2, 1.6);
    bay.name = 'wotanEngineBayLight';
    bay.position.set(0, box.max.y + 0.55, (box.min.z + box.max.z) / 2);
    state.bay = bay;
    var extra = new THREE.Group(); extra.name = 'wotanHoodEngineLiteral';
    extra.visible = false;
    if (pivot.parent) pivot.parent.add(extra);
    extra.add(bay); state.extraGroup = extra;
    syncButton();
    loadCar(THREE, car).then(function (src) {
      if (state.source !== 'literal-parts' || state.car !== car || !state.extraGroup) return;
      var built = buildGroup(THREE, src, { material: hood[0].material });
      if (!built) return;
      built.engineParts.forEach(function (m) { state.extraGroup.add(m); });
      state.engineParts = built.engineParts;
      var sceneUnder = parts.some(function (o) { return /HOOD_UNDER/.test(o.name); });
      if (!sceneUnder) built.hoodParts.filter(function (m) { return /HOOD_UNDER/.test(m.name); })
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
    return Promise.all([import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js')]).then(function (m) {
      var loader = new m[0].GLTFLoader(); loader.setMeshoptDecoder(m[1].MeshoptDecoder);
      return loader.loadAsync(BASE + car + (['350Z', 'A3', 'ESCALADE', 'G35', 'GOLF', 'GTO', 'IMPREZA25', 'IMPREZAWRX', 'LANCERES', 'LANCEREVO8', 'MUSTANGGT', 'NAVIGATOR', 'PEUGOT106', 'RSX', 'RX7', 'RX8', 'TT'].indexOf(car)>=0 ? '.hood-engine.v20270101ps83tex1nome27comp1.glb' : '.hood-engine.v20270101ps83tex1comp1.glb')); /* ps83 nome27 */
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
      if (/_KIT00_HOOD_A(_\d+)?$|_KIT00_HOOD_UNDER_?[ABC]?(_\d+)?$/.test(n)) hoodParts.push(mesh); /* nome27: UNDER_/UNDER truncado */
      else if (/_KIT00_ENGINE_[AB](_\d+)?$|_KIT00_ENGINE_UNL(IT|I)?_?[AB]?(_\d+)?$|_STYLE01_ENGINE_A(_\d+)?$/.test(n)) engineParts.push(mesh); /* nome27: UNLI/UNL */
      else {
        var sm = n.match(/_STYLE(2[1-5])_HOOD_(LEFT|RIGHT|LEF|RIGH|RIG)/) ||
                 n.match(/_KIT(2[1-5])_HOOD_UNDER(?:_(LEFT|RIGHT|LEF|RIGH|RIG|LE|RI|L|R))?_?[ABC]?(_\d+)?$/); /* nome27b: LEF/RIGH/RIG prefixo 5-6 */
        if (sm) {
          /* nome27: lado pode ter truncado fora (UNDER_/UNDER, prefixo>=9):
             resolve pelo centroide x da geometria */
          var side = sm[2] ? ((sm[2].indexOf('LE') === 0 || sm[2] === 'L') ? 'L' : 'R')
            : (function(){ var g = mesh.geometry; g.computeBoundingBox();
                var cx = (g.boundingBox.min.x + g.boundingBox.max.x) / 2;
                if (Math.abs(cx) >= 0.05) return cx < 0 ? 'L' : 'R';
                /* nome27c: styles 23/25 sao split frente/tras (peca largura
                   total, cx~0): chave por bucket de cz, senao as 2 pecas
                   colidem em 'R' e o dedupe descarta uma (WRX23/EVO23/25).
                   LOD duplicado tem cz igual, dedupe segue valendo. */
                return 'C' + Math.round(((g.boundingBox.min.z + g.boundingBox.max.z) / 2) * 4); })();
          var kind = n.indexOf('_HOOD_UNDER') >= 0 ? 'U' : 'H'; /* nome27b: UNDER sem _ final (WRX/EVO) */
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
    var prefs = [/_KIT00_ENGINE_[AB](_\d+)?$/, /_KIT00_ENGINE_UNL(IT|I)?_?[AB]?(_\d+)?$/,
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
    if (window.__wotanCut) window.__wotanCut.unregister('hood');
    if (state.literalParts) { /* ps83-hood-doom: devolve parts ao pai, pose fechada */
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
    var body = findBody(scene);
    if (!body) { /* ps83-hood-doom */
      if (state.car === car && state.group && state.source === 'literal-parts') return Promise.resolve(true);
      var wantL = state.target; detach(); state.target = wantL;
      return Promise.resolve(installLiteralHood(THREE, car));
    }
    if (state.car === car && state.group && state.body === body) return Promise.resolve(true);
    var want = state.target; detach(); state.target = want;
    state.car = car; state.loading = true; state.loadingCar = car;
    return state.attachPromise = loadCar(THREE, car).then(function (src) {
      state.loading = false; state.loadingCar = null;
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
      state.cutTris = boxTris(body.geometry, cut);
      if (window.__wotanCut)
        window.__wotanCut.register('hood', body, state.cutTris, false);
      state.hoodBox = built.hoodBox;
      /* sit in the same parent/transform as the fused body */
      body.parent.add(state.group);
      state.group.position.copy(body.position);
      state.group.quaternion.copy(body.quaternion);
      state.group.scale.copy(body.scale);
      state.group.visible = false;
      syncButton();
      return true;
    }).catch(function (e) { state.loading = false; state.loadingCar = null; state.error = String(e && e.message || e); return false; });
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
      if (!state.literalParts) state.group.visible = true;
      if (state.extraGroup) state.extraGroup.visible = true;
      if (window.__wotanCut) window.__wotanCut.setActive('hood', true);
      else if (state.body && state.cutGeo) state.body.geometry = state.cutGeo;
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
  function tick(now) { /* ps83-hood-doom: interval, rAF throttled nao trava abertura */
    var dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0;
    lastTick = now || 0;
    if (state.t === state.target) {
      if (state.t === 0 && state.group && (state.group.visible || (state.extraGroup && state.extraGroup.visible))) {
        if (!state.literalParts) state.group.visible = false;
        if (state.extraGroup) state.extraGroup.visible = false;
        if (window.__wotanCut) window.__wotanCut.setActive('hood', false);
        else if (state.body && state.origGeo) state.body.geometry = state.origGeo;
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
    btn.type = 'button'; btn.className = 'gr-mini-btn'; btn.dataset.fx = 'hood';
    btn.textContent = 'HOOD'; btn.title = 'Open hood / engine';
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
        mountButton(); syncPaint();
        var car = carIdFromDom();
        if (car !== lastCar) { lastCar = car; detach(); state.target = 0; state.car = car; syncButton(); }
        else if (state.group && !state.loading) {
          /* modelo trocou por baixo: fechado so desanexa (zero fetch);
             aberto reanexa e reabre (intencao veio do clique) */
          var sc = bestScene(), bd = sc && findBody(sc);
          if (state.source === 'literal-parts' && (!state.literalMesh || !state.literalMesh.parent ||
              findLiteralHood().indexOf(state.literalMesh) < 0)) {
            if (state.target === 1) { detach(); state.target = 1; state.car = car; ensureOpen(); }
            else { detach(); state.car = car; syncButton(); }
          }
          else if (bd && bd !== state.body) {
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
  window.__wotanHood = {
    state: function () {
      return { car: state.car, open: state.open, t: +state.t.toFixed(3), target: state.target,
               hasGroup: !!state.group, loading: state.loading, error: state.error, source: state.source, extraError: state.extraError,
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
    toggle: toggleOpen,
    open: ensureOpen,
    close: function () { state.target = 0; if (state.group) setOpen(false); else syncButton(); },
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
