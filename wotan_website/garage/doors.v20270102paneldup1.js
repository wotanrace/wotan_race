/* paneldup1 (2027-01-02): panel added even when unmatched now hides
   its merged copy via the same nearest-triangle fallback as door/mirror
   (was: literal panel stacked on the fused panel = duplicated door
   card / black block), and an unmatched prim reuses the material of a
   matched prim with the same literal tex hash before trim fallback.
   ps83 doors EXT: native door opening for ALL 66 garage entries.
   34 cars: literal KIT00_DOOR_LEFT_A/RIGHT_A (+DOOR_PANEL, DOOR_SILL,
   SIDE_MIRROR_A) solids from GEOMETRY.BIN (doors-data.json, ps83-portas).
   23 MW + S2000: DOOR_LEFT/RIGHT recut from the fused BODY by panel line
   (ps83-mw-corte / ps83-s2000-corte GLBs, hinge pivot from node extras).
   CORSA/PEUGOT106: literal KIT00 parts from their complete UG2
   GEOMETRY.BIN. 6 MW entries that duplicate core cars (GTO, IMPREZAWRX,
   IS300, LANCEREVO8, MUSTANGGT, RX7) alias to the core door data.
   Ext data: doors-ext-data.json (build_data.py), same schema.
   Cut conflict: when window.__wotanCut (cut-coordinator) is loaded,
   door triangles are registered there instead of collapsed in place,
   so doors+hood+trunk can be open together; legacy collapse otherwise.
   The core merges the whole car by shader into body_paint/glass/trim
   meshes, so this module: (1) finds the door triangles inside the merged
   meshes by exact vertex match, (2) collapses them there (restorable),
   (3) re-adds the literal parts under a hinge pivot at the door's front
   edge, sharing the merged meshes' materials (paint/glass follow the
   car's current customization), (4) animates rotation.y to ~60deg.
   Cars without a separate door part (MW29 fused BODY, CORSA/PEUGOT106/
   S2000 fused GLB) get no button action: state().pending names them.
   Integration: <script defer src="doors.v20270101ps83.js"></script>
   after acc-interior; doors-data.json sits next to this file. */
(function () {
  'use strict';
  var scriptUrl = (document.currentScript && document.currentScript.src) || location.href;
  var base = scriptUrl.replace(/[^/]*$/, '');
  var NEW5 = { HS2000: 1, INTEGRA: 1, IMPREZA25: 1, LANCERES: 1, NEON03: 1 };
  var OPEN_ANGLE = 60 * Math.PI / 180; /* per-car angleDeg overrides (cut=55) */
  var CARS = ["240SX", "3000GT", "350Z", "911TURBO", "997S", "A3", "C6R", "CARRERAGT", "CAYMANS", "CELICA", "CIVIC", "CLIO", "CLK500", "COPCROSS", "COPGTO", "COPMIDSIZE", "COPSUV", "COPSUVL", "COROLLA", "CORSA", "CORVETTE", "DB9", "ECLIPSE", "ELISE", "ESCALADE", "FOCUS", "FORDGT", "G35", "GALLARDO", "GOLF", "GTI", "GTO", "HS2000", "HUMMER", "IMPREZA25", "IMPREZAWRX", "INTEGRA", "IS300", "LANCERES", "LANCEREVO8", "M3GTRE46", "MIATA", "MURCIELAGO", "MUSTANGGT", "NAVIGATOR", "NEON03", "PEUGOT", "PEUGOT106", "RSX", "RX7", "RX8", "S2000", "SENTRA", "SKYLINE", "SL500", "SLR", "SUPRA", "TIBURON", "TT", "VIPER"];
  /* perf: per-car split (doors-data/<CAR>.json), fetched on first
     DOORS click only; zero fetch/parse at boot. 60 data cars +
     6 MW aliases (in CARS via core) = 66 entries. */
  var data = window.__wotanDoorsData || {};
  var armed = !!window.__wotanDoorsData, fetching = {}, wantOpen = null;
  var THREE = null;
  var scenes = [];
  var state = {
    car: null, pending: null, open: false, angle: 0, target: 0,
    installed: false, matched: null, error: null, bodyGeo: null,
    pivots: {}, hidden: [], cutTris: {}, group: null, btn: null, source: null,
  };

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
    var extra = document.querySelector('#grDefaultsList .gr-extra-card.is-active');
    if (extra && extra.dataset.extraCar) {
      var eid = extra.dataset.extraCar.toUpperCase();
      if (NEW5[eid]) return eid;
      /* MW cut cars have ext data; MW duplicates of core cars alias to
         the core entry (same model, affine bbox fit absorbs the rig) */
      if (CARS.indexOf(eid) >= 0) return eid;
      return 'MW:' + eid;
    }
    var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
    if (def && def.dataset.defaultCar) return def.dataset.defaultCar.toUpperCase();
    var sub = document.getElementById('grCarSubtitle');
    /* ps83 alias66: label com espaco nao contem o id (911 TURBO) */
    var id = subtitleModel(sub ? sub.textContent : '');
    return id && CARS.indexOf(id) >= 0 ? id : null;
  }

  function captureScenes() {
    if (!THREE || THREE.Object3D.prototype.__wotanDoorsHook) return;
    var origAdd = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function () {
      var r = origAdd.apply(this, arguments);
      try {
        var reg = function (x) {
          var root = x;
          while (root && root.parent) root = root.parent;
          if (root && root.isScene && scenes.indexOf(root) < 0) scenes.push(root);
        };
        reg(this);
        for (var i = 0; i < arguments.length; i++) reg(arguments[i]);
      } catch (e) {}
      return r;
    };
    THREE.Object3D.prototype.__wotanDoorsHook = true;
  }

  function wotanSceneRoots() { /* ps83 cena: __scene do core (hook add perde cena ja montada) */
    var roots = scenes.slice();
    try { if (window.__scene) { var hs = window.__scene(); if (hs && roots.indexOf(hs) < 0) roots.push(hs); } } catch (e) {}
    return roots;
  }
  function findBodyPaint() {
    var best = null;
    wotanSceneRoots().forEach(function (sc) {
      sc.traverse(function (o) {
        if (o.isMesh && o.name === 'body_paint' && o.geometry &&
            o.geometry.attributes && o.geometry.attributes.position) best = o;
      });
    });
    return best;
  }

  function qkey(x, y, z) {
    return Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000);
  }
  function triKey(pts) {
    return pts.map(function (p) { return qkey(p[0], p[1], p[2]); }).sort().join('|');
  }

  /* candidate merged meshes: body_paint, glass, unnamed trim near the car */
  function candidates(body) {
    var out = [];
    var root = body.parent;
    while (root && root.parent && !root.parent.isScene) root = root.parent;
    (root || body).traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      var n = o.name || '';
      if (['', 'body_paint', 'glass', 'tire_trim', 'rim_chrome', 'brakelight', 'headlight', 'exhaust'].indexOf(n) < 0) return;
      var pa = o.geometry.attributes.position;
      if (pa.count > 20000) return;
      o.geometry.computeBoundingBox();
      var bb = o.geometry.boundingBox;
      if (!bb || bb.max.x > 1.7 || bb.min.x < -1.7 || bb.max.y > 2.0 ||
          bb.max.z > 2.9 || bb.min.z < -2.9) return; /* ground / stage */
      out.push(o);
    });
    return out;
  }

  function buildTriMap(meshes) {
    var map = {};
    meshes.forEach(function (mesh) {
      var pa = mesh.geometry.attributes.position;
      var idx = mesh.geometry.index ? mesh.geometry.index.array : null;
      var count = idx ? idx.length : pa.count;
      for (var i = 0; i + 2 < count; i += 3) {
        var pts = [];
        for (var k = 0; k < 3; k++) {
          var vi = idx ? idx[i + k] : i + k;
          pts.push([pa.getX(vi), pa.getY(vi), pa.getZ(vi)]);
        }
        var key = triKey(pts);
        if (!map[key]) map[key] = [];
        map[key].push({ mesh: mesh, tri: i / 3 });
      }
    });
    return map;
  }

  function materialFor(mesh, tri) {
    if (!Array.isArray(mesh.material)) return mesh.material;
    var groups = mesh.geometry.groups || [];
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (tri * 3 >= g.start && tri * 3 < g.start + g.count)
        return mesh.material[g.materialIndex] || mesh.material[0];
    }
    return mesh.material[0];
  }

  function hideTri(hit) {
    if (window.__wotanCut) {
      /* shared cut: coordinator owns geometry swapping; indices refer
         to the mesh's original geometry, unioned with hood/trunk */
      var key = hit.mesh.uuid;
      if (!state.cutTris[key]) state.cutTris[key] = { mesh: hit.mesh, tris: [] };
      state.cutTris[key].tris.push(hit.tri);
      return;
    }
    var mesh = hit.mesh, geo = mesh.geometry;
    if (geo.index) {
      var arr = geo.index.array, i = hit.tri * 3;
      state.hidden.push({ mesh: mesh, tri: hit.tri, orig: [arr[i], arr[i + 1], arr[i + 2]] });
      arr[i + 1] = arr[i]; arr[i + 2] = arr[i];
      geo.index.needsUpdate = true;
    } else {
      var pa = geo.attributes.position, j = hit.tri * 3, orig = [];
      for (var k = 0; k < 3; k++) orig.push([pa.getX(j + k), pa.getY(j + k), pa.getZ(j + k)]);
      state.hidden.push({ mesh: mesh, tri: hit.tri, origPos: orig });
      for (var k2 = 1; k2 < 3; k2++) pa.setXYZ(j + k2, orig[0][0], orig[0][1], orig[0][2]);
      pa.needsUpdate = true;
    }
  }

  function restoreHidden() {
    if (window.__wotanCut) {
      window.__wotanCut.unregister('doors');
      state.cutTris = {};
    }
    state.hidden.forEach(function (h) {
      var geo = h.mesh.geometry;
      if (h.orig && geo.index) {
        var arr = geo.index.array, i = h.tri * 3;
        arr[i] = h.orig[0]; arr[i + 1] = h.orig[1]; arr[i + 2] = h.orig[2];
        geo.index.needsUpdate = true;
      } else if (h.origPos) {
        var pa = geo.attributes.position, j = h.tri * 3;
        for (var k = 0; k < 3; k++) pa.setXYZ(j + k, h.origPos[k][0], h.origPos[k][1], h.origPos[k][2]);
        pa.needsUpdate = true;
      }
    });
    state.hidden = [];
  }

  function partMesh(part, primMats, hinge, xf) {
    var pos = [], nor = [], uv = [];
    part.pos.forEach(function (p, i) {
      var q = xf(p);
      pos.push(q[0] - hinge[0], q[1], q[2] - hinge[1]);
      var n = part.nor[i];
      nor.push(n[0], n[1], n[2]);
      uv.push(part.uv[i][0], part.uv[i][1]);
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (part.col && part.col.length === part.pos.length) {
      var col = [];
      part.col.forEach(function (c) { col.push(c[0], c[1], c[2]); });
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    }
    geo.setIndex(part.idx);
    var mats = [], start = 0;
    part.prims.forEach(function (prim, i) {
      geo.addGroup(start, prim.count, i);
      mats.push(primMats[i]);
      start += prim.count;
    });
    var mesh = new THREE.Mesh(geo, mats.length > 1 ? mats : mats[0]);
    mesh.name = 'wotanDoor_' + part.name;
    return mesh;
  }

  function teardown() {
    restoreHidden();
    if (state.literalParts) { /* ps83 doors literal: devolve parts ao pai original */
      state.literalParts.forEach(function (lp) { if (lp.parent) lp.parent.attach(lp.mesh); });
      state.literalParts = null;
    }
    if (state.group && state.group.parent) state.group.parent.remove(state.group);
    state.group = null; state.pivots = {}; state.installed = false;
    state.matched = null; state.open = false; state.angle = 0; state.target = 0;
    syncBtn();
  }

  /* ps83 doors literal: cena DOOM/custom nao funde em body_paint —
     parts reais DOOR_LEFT/RIGHT_A (+panel/mirror) ja estao na cena.
     Pivot na borda dianteira do bbox da porta, attach preserva mundo,
     nenhuma geometria nova. Sill fica na carroceria. */
  function installLiteral(car) {
    var roots = wotanSceneRoots(), found = { left: [], right: [] };
    roots.forEach(function (root) {
      root.traverse(function (o) {
        if (!o.isMesh || !o.name) return;
        if (/_DOOR_LEFT_A$|_DOOR_PANEL_LE|_LEFT_SIDE_MIR/.test(o.name)) found.left.push(o);
        if (/_DOOR_RIGHT_A$|_DOOR_PANEL_RI|_RIGHT_SIDE_MI/.test(o.name)) found.right.push(o);
      });
    });
    var hasDoor = function (arr) { return arr.some(function (o) { return /_DOOR_(LEFT|RIGHT)_A$/.test(o.name); }); };
    if (!hasDoor(found.left) && !hasDoor(found.right)) return false;
    state.literalParts = [];
    ['left', 'right'].forEach(function (side) {
      var parts = found[side]; if (!parts.length) return;
      var door = parts.filter(function (o) { return /_DOOR_(LEFT|RIGHT)_A$/.test(o.name); })[0] || parts[0];
      door.geometry.computeBoundingBox();
      var bb = door.geometry.boundingBox;
      var pivot = new THREE.Group();
      pivot.name = 'wotanDoorPivot_' + side;
      pivot.position.set(side === 'left' ? bb.min.x : bb.max.x, 0, bb.min.z);
      door.parent.add(pivot);
      parts.forEach(function (mesh) {
        state.literalParts.push({ mesh: mesh, parent: mesh.parent });
        pivot.attach(mesh);
      });
      state.pivots[side] = pivot;
    });
    state.group = state.pivots.left || state.pivots.right;
    state.source = 'literal-parts';
    state.openAngle = 60 * Math.PI / 180;
    state.matched = { left: found.left.length, right: found.right.length };
    state.installed = true;
    state.car = car;
    state.bodyGeo = 'literal:' + car;
    syncBtn();
    return true;
  }

  function install(body, car) {
    var carData = data[car];
    var meshes = candidates(body);
    var triMap = buildTriMap(meshes);
    var paintMat = Array.isArray(body.material) ? body.material[0] : body.material;
    var glassMesh = meshes.filter(function (m) { return m.name === 'glass'; })[0];
    var glassMat = glassMesh ? materialFor(glassMesh, 0) : paintMat;
    var trimMesh = meshes.filter(function (m) { return m.name === 'tire_trim'; })[0] ||
      meshes.filter(function (m) { return m.name === ''; })[0];
    var trimMat = trimMesh ? materialFor(trimMesh, 0)
      : new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 });
    /* BIN -> rig affine: the core normalizes the merged car into a
       standard footprint, so literal BIN coords need a per-axis
       scale/offset derived from whole-car bbox correspondence. */
    var localMn = [1e9, 1e9, 1e9], localMx = [-1e9, -1e9, -1e9];
    meshes.forEach(function (m) {
      if (!m.name) return;
      m.geometry.computeBoundingBox();
      var bb = m.geometry.boundingBox;
      if (!bb) return;
      for (var i = 0; i < 3; i++) {
        localMn[i] = Math.min(localMn[i], bb.min.getComponent(i));
        localMx[i] = Math.max(localMx[i], bb.max.getComponent(i));
      }
    });
    var binMn = carData.carBbox ? carData.carBbox[0] : localMn;
    var binMx = carData.carBbox ? carData.carBbox[1] : localMx;
    var scale = [0, 1, 2].map(function (i) {
      return (localMx[i] - localMn[i]) / Math.max(0.001, binMx[i] - binMn[i]);
    });
    var off = [0, 1, 2].map(function (i) { return localMn[i] - binMn[i] * scale[i]; });
    var xf = function (p) {
      return [p[0] * scale[0] + off[0], p[1] * scale[1] + off[1], p[2] * scale[2] + off[2]];
    };
    state.transform = { scale: scale, off: off, localMn: localMn, localMx: localMx };
    var group = new THREE.Group();
    group.name = 'wotanDoors';
    var matched = {};
    ['left', 'right'].forEach(function (side) {
      var sd = carData[side];
      var hingeRaw = sd.hinge;
      var hingePt = xf([hingeRaw[0], 0, hingeRaw[1]]);
      var hinge = [hingePt[0], hingePt[2]];
      var pivot = new THREE.Group();
      pivot.name = 'wotanDoorPivot_' + side;
      pivot.position.set(hinge[0], 0, hinge[1]);
      matched[side] = {};
      var texMat = {};
      ['door', 'panel', 'sill', 'mirror'].forEach(function (kind) {
        var part = sd[kind];
        if (!part) return;
        /* match this part's triangles in the merged meshes, per prim */
        var primMats = [], hits = [], total = 0, found = 0, start = 0;
        part.prims.forEach(function (prim) {
          var mat = null;
          for (var i = start; i + 2 < start + prim.count; i += 3) {
            total++;
            var pts = [0, 1, 2].map(function (k) { return xf(part.pos[part.idx[i + k]]); });
            var hit = (triMap[triKey(pts)] || [])[0];
            if (hit) {
              found++; hits.push(hit);
              if (!mat) mat = materialFor(hit.mesh, hit.tri);
            }
          }
          if (!mat) {
            /* BIN tex table is sometimes one short (A3/RSX/RX8): the
               largest door prim is the painted outer skin either way.
               Cut prims (MW/S2000) carry prim.mat: rim/interior(f7_9)
               -> trim, glass-ish f7_5 -> glass, largest -> paint. */
            var largest = Math.max.apply(null, part.prims
              .filter(function (p) { return p.mat !== 'rim_cut_edge'; })
              .map(function (p) { return p.count; }));
            mat = texMat[prim.tex] || ((prim.tex === 'e7e4ef49' || prim.tex === '60f8b13c' ||
                   /_f7_5$/.test(prim.mat || '')) ? glassMat
              : (prim.tex === '3c84d757' || (kind === 'door' && prim.count === largest &&
                   prim.mat !== 'rim_cut_edge')) ? paintMat : trimMat);
          }
          if (prim.tex && mat && !texMat[prim.tex]) texMat[prim.tex] = mat;
          primMats.push(mat);
          start += prim.count;
        });
        matched[side][kind] = { found: found, total: total, name: part.name };
        var isMatched = total > 0 && found / total > 0.5;
        /* door+mirror always move; panel moves (added even if the rig
           dropped it, it is the door card); sill only when the rig
           actually rendered it, otherwise it stays with the body. */
        var move = kind === 'door' || kind === 'mirror' || kind === 'panel' || isMatched;
        if (!move) return;
        if (isMatched) {
          hits.forEach(hideTri);
        } else if (kind === 'door' || kind === 'mirror' || kind === 'panel') {
          /* nearest-triangle fallback: rig verts are morphed/remeshed, so
             exact match fails. Hide the merged triangle nearest to each
             literal part triangle (unique, within 0.18), nothing else. */
          var cents = [];
          meshes.forEach(function (mesh) {
            var buckets = kind === 'panel'
              ? ['body_paint', 'glass', 'rim_chrome', 'tire_trim', '']
              : ['body_paint', 'glass', 'rim_chrome'];
            if (buckets.indexOf(mesh.name) < 0) return;
            var pa = mesh.geometry.attributes.position;
            var idx = mesh.geometry.index ? mesh.geometry.index.array : null;
            var count = idx ? idx.length : pa.count;
            for (var t = 0; t + 2 < count; t += 3) {
              var c = [0, 0, 0];
              for (var k3 = 0; k3 < 3; k3++) {
                var vi = idx ? idx[t + k3] : t + k3;
                c[0] += pa.getX(vi) / 3; c[1] += pa.getY(vi) / 3; c[2] += pa.getZ(vi) / 3;
              }
              if (side === 'left' ? c[0] < -0.3 : c[0] > 0.3)
                cents.push({ mesh: mesh, tri: t / 3, c: c, used: false });
            }
          });
          var regionHits = 0;
          for (var i3 = 0; i3 + 2 < part.idx.length; i3 += 3) {
            var pc = [0, 0, 0];
            for (var k4 = 0; k4 < 3; k4++) {
              var q = xf(part.pos[part.idx[i3 + k4]]);
              pc[0] += q[0] / 3; pc[1] += q[1] / 3; pc[2] += q[2] / 3;
            }
            var best = null, bestD = 0.18 * 0.18;
            cents.forEach(function (cand) {
              if (cand.used) return;
              var dx = cand.c[0] - pc[0], dy = cand.c[1] - pc[1], dz = cand.c[2] - pc[2];
              var d2 = dx * dx + dy * dy + dz * dz;
              if (d2 < bestD) { bestD = d2; best = cand; }
            });
            if (best) { best.used = true; hideTri(best); regionHits++; }
          }
          matched[side][kind].regionHidden = regionHits;
        }
        pivot.add(partMesh(part, primMats, hinge, xf));
      });
      group.add(pivot);
      state.pivots[side] = pivot;
    });
    if (window.__wotanCut) {
      /* doors replace the fused skin even closed: active from install */
      Object.keys(state.cutTris).forEach(function (k) {
        var c = state.cutTris[k];
        window.__wotanCut.register('doors', c.mesh, c.tris, true);
      });
    }
    body.parent.add(group);
    state.group = group;
    state.source = carData.source || 'geometry-bin-literal';
    state.openAngle = (carData.angleDeg || 60) * Math.PI / 180;
    state.matched = matched;
    state.installed = true;
    state.car = car;
    state.bodyGeo = body.geometry.uuid;
    syncBtn();
  }

  function syncBtn() {
    if (!state.btn) return;
    state.btn.classList.toggle('is-on', state.open);
    state.btn.setAttribute('aria-pressed', state.open ? 'true' : 'false');
    var has = !!(state.car && CARS.indexOf(state.car) >= 0); /* botoes1 */
    state.btn.hidden = false;
    state.btn.setAttribute('aria-disabled', has ? 'false' : 'true');
    state.btn.style.opacity = has ? '' : '0.45';
  }

  function mountBtn() {
    if (state.btn && document.body.contains(state.btn)) return;
    var row = document.querySelector('.gr-fx-row') || document.querySelector('.gr-cam-row');
    if (!row) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gr-mini-btn';
    btn.dataset.doors = '1';
    btn.textContent = 'DOORS';
    btn.title = 'Open / close doors';
    btn.setAttribute('aria-pressed', 'false');
    btn.hidden = true;
    btn.addEventListener('click', function () { toggle(); });
    row.appendChild(btn);
    state.btn = btn;
    syncBtn();
  }

  function ensureData(car) {
    if (data[car]) return Promise.resolve();
    if (!fetching[car]) fetching[car] = fetch(base + 'doors-data/' + car + '.json')
      .then(function (r) { if (!r.ok) throw new Error('doors-data/' + car + ' ' + r.status); return r.json(); })
      .then(function (j) { data[car] = j; });
    return fetching[car];
  }
  function toggle(force) {
    if (!state.installed) {
      var car = carIdFromDom();
      if (!car || CARS.indexOf(car) < 0) return false;
      armed = true; /* user opted in: later cars install on scan */
      wantOpen = typeof force === 'boolean' ? force : true;
      ensureData(car).then(function () {
        scan(); /* installs if body present; else scan applies wantOpen later */
        if (state.installed && wantOpen !== null) { var w = wantOpen; wantOpen = null; toggle(w); }
      })
        .catch(function (e) { state.error = String(e && e.message || e); });
      return true;
    }
    state.open = typeof force === 'boolean' ? force : !state.open;
    state.target = state.open ? (state.openAngle || OPEN_ANGLE) : 0;
    syncBtn();
    return state.open;
  }

  var lastT = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (!state.installed) return;
    var diff = state.target - state.angle;
    if (Math.abs(diff) > 0.0005) {
      state.angle += diff * Math.min(1, dt * 5.5); /* smooth ease-out */
      if (state.pivots.left) state.pivots.left.rotation.y = -state.angle;
      if (state.pivots.right) state.pivots.right.rotation.y = state.angle;
    }
  }

  function scan() {
    try {
      mountBtn();
      if (!THREE) return;
      captureScenes();
      if (window.__wotanCockpitInner) {
        var root = window.__wotanCockpitInner;
        while (root && root.parent) root = root.parent;
        if (root && root.isScene && scenes.indexOf(root) < 0) scenes.push(root);
      }
      var car = carIdFromDom();
      if (!state.installed && car) { /* btn/state before body loads */
        state.car = car;
        state.pending = CARS.indexOf(car) >= 0 ? null : car;
        syncBtn();
      }
      var body = findBodyPaint();
      if (!body) {
        if (car && armed && data[car] && !state.installed) {
          if (installLiteral(car) && wantOpen !== null) { var w2 = wantOpen; wantOpen = null; toggle(w2); }
        } else if (car && armed && CARS.indexOf(car) >= 0 && !data[car])
          ensureData(car).then(scan).catch(function () {});
        return;
      }
      var geoChanged = state.bodyGeo && String(state.bodyGeo).indexOf('literal:') !== 0 && state.bodyGeo !== body.geometry.uuid &&
        !(window.__wotanCut && window.__wotanCut.isManaged &&
          window.__wotanCut.isManaged(body));
      if (state.installed && (geoChanged || (car && car !== state.car))) teardown();
      if (!state.installed) {
        if (car && armed && data[car]) {
          state.pending = null;
          install(body, car);
          if (wantOpen !== null) { var w = wantOpen; wantOpen = null; toggle(w); }
        } else {
          state.car = car;
          state.pending = (car && CARS.indexOf(car) >= 0) ? null : car;
          syncBtn();
          if (car && armed && CARS.indexOf(car) >= 0 && !data[car])
            ensureData(car).then(scan).catch(function () {});
        }
      }
    } catch (e) {
      state.error = String(e && e.message || e);
    }
  }

  function boot() {
    /* perf: zero fetch no boot; data so no clique DOORS */
    import('three').then(function (m) { THREE = m; }).then(function () {
      captureScenes();
      setInterval(scan, 700);
      scan();
      requestAnimationFrame(tick);
    }).catch(function (e) { state.error = String(e && e.message || e); });
  }

  window.__wotanDoors = {
    toggle: toggle,
    open: function () { return toggle(true); },
    close: function () { return toggle(false); },
    state: function () {
      return {
        car: state.car, pending: state.pending, installed: state.installed,
        open: state.open, angleDeg: Math.round(state.angle * 180 / Math.PI),
        matched: state.matched, transform: state.transform || null, error: state.error,
        source: state.source, cars: 66, loaded: Object.keys(data).length,
        cut: window.__wotanCut ? window.__wotanCut.state() : null,
        btn: !!state.btn && !state.btn.hidden
      };
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
