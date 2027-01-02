/* ps83 corte HOOD/TRUNK: native hood + trunk opening for the 24 cut cars
   (23 MW incl. M3GTRE46 + S2000) whose HOOD/TRUNK nodes were recut from
   the fused BODY by panel line (ps83-mw-corte / ps83-s2000-corte GLBs).
   The literal hood/trunk modules only cover the 34 KIT00 cars; this
   module covers exactly the other 24 and never touches those 34.
   Data: corte-data.json next to this file (build_data.py), or
   window.__wotanCorteData preloaded. Pivot + signed angle come from the
   GLB node translation/extras (hood 50deg, trunk 45deg).
   How: the core merges the car by shader (body_paint/glass/trim), so on
   install this finds the part triangles inside the merged meshes by
   exact vertex match (affine BIN->rig fit from whole-car bbox, same as
   doors-ext) and registers them with window.__wotanCut (cut-coordinator)
   under owners 'corte-hood'/'corte-trunk', inactive while closed: the
   original fused skin shows closed (no duplicate bodywork), the cut
   activates and the recut part rotates on its pivot while opening.
   Without the coordinator it collapses/restores triangles in place
   (legacy solo behaviour, same as doors-ext).
   Buttons: reuses the existing HOOD/TRUNK .gr-mini-btn (capture-phase
   claim only while a cut car is selected; literal cars untouched), or
   creates them with the same class/dataset if absent.
   Honest: behind MW hood/trunk there is no engine/lining in the asset
   (hollow); S2000 likewise. Nothing is invented to fill it.
   API: window.__wotanCorteHT.state()/toggleHood()/toggleTrunk()/cars.
   Integration: load AFTER cut-coordinator + hood/trunk literal modules. */
(function () {
  'use strict';
  var scriptUrl = (document.currentScript && document.currentScript.src) || location.href;
  var base = scriptUrl.replace(/[^/]*$/, '');
  var CARS = ["911TURBO", "997S", "C6R", "CARRERAGT", "CAYMANS", "CLIO", "CLK500", "COPCROSS", "COPGTO", "COPMIDSIZE", "COPSUV", "COPSUVL", "CORVETTE", "DB9", "ELISE", "FORDGT", "GALLARDO", "GTI", "M3GTRE46", "MURCIELAGO", "S2000", "SL500", "SLR", "VIPER"];
  var data = window.__wotanCorteData || {};
  var fetching = {}; /* lazy split ps83 */
  var armed = false, wantOpen = {}; /* ps83-lazy1: data so no clique */
  var THREE = null;
  var scenes = [];
  var KINDS = ['hood', 'trunk'];
  var state = {
    car: null, installed: false, error: null, group: null, source: null,
    matched: null, transform: null,
    hood: { open: false, t: 0, target: 0, pivot: null, mesh: null, cutTris: {}, hidden: [] },
    trunk: { open: false, t: 0, target: 0, pivot: null, mesh: null, cutTris: {}, hidden: [] },
  };

  var SUBTITLE_MODEL = [
    [/HS2000/, 'HS2000'], [/INTEGRA/, 'INTEGRA'], [/NEON/, 'NEON03'],
    [/IMPREZA 2\\.5|IMPREZA25/, 'IMPREZA25'], [/LANCER ES\\b|LANCERES/, 'LANCERES'],
    [/M3 GTR|M3GTRE46/, 'M3GTRE46'],
    [/COP CROSS|COPCROSS/, 'COPCROSS'], [/COP GTO|COPGTO/, 'COPGTO'],
    [/COP MIDSIZE|COPMIDSIZE/, 'COPMIDSIZE'], [/COP SUV LIGHT|COPSUVL/, 'COPSUVL'],
    [/COP SUV|COPSUV/, 'COPSUV'],
    [/911/, '911TURBO'], [/997/, '997S'], [/C6\\.?R/, 'C6R'],
    [/CARRERA GT|CARRERAGT/, 'CARRERAGT'], [/CAYMAN/, 'CAYMANS'],
    [/CLK ?500|CLK500/, 'CLK500'], [/CORVETTE/, 'CORVETTE'],
    [/FORD GT|FORDGT/, 'FORDGT'], [/\\bGTI\\b/, 'GTI'],
    [/SL ?500|SL500/, 'SL500'], [/\\bSLR\\b/, 'SLR'], [/DB9/, 'DB9'],
    [/ELISE/, 'ELISE'], [/CLIO/, 'CLIO'], [/GALLARDO/, 'GALLARDO'],
    [/MURCIELAGO/, 'MURCIELAGO'], [/VIPER/, 'VIPER'],
    [/106/, 'PEUGOT106'], [/206/, 'PEUGOT'], [/PEUGEOT|PEUGOT/, 'PEUGOT'],
    [/SKYLINE/, 'SKYLINE'], [/SUPRA/, 'SUPRA'], [/350Z/, '350Z'],
    [/240SX/, '240SX'], [/RX-?7/, 'RX7'], [/RX-?8/, 'RX8'],
    [/S2000/, 'S2000'], [/CIVIC/, 'CIVIC'], [/GOLF/, 'GOLF'],
    [/MIATA|MX-?5/, 'MIATA'], [/\\bTT\\b/, 'TT'], [/\\bA3\\b/, 'A3'],
    [/RSX/, 'RSX'], [/G35/, 'G35'], [/ESCALADE/, 'ESCALADE'],
    [/NAVIGATOR/, 'NAVIGATOR'], [/HUMMER/, 'HUMMER'],
    [/MUSTANG/, 'MUSTANGGT'], [/ECLIPSE/, 'ECLIPSE'],
    [/CELICA/, 'CELICA'], [/COROLLA/, 'COROLLA'], [/FOCUS/, 'FOCUS'],
    [/SENTRA/, 'SENTRA'], [/TIBURON/, 'TIBURON'], [/CORSA/, 'CORSA'],
    [/IMPREZA|WRX/, 'IMPREZAWRX'], [/LANCER|EVO/, 'LANCEREVO8'],
    [/IS300/, 'IS300'], [/3000GT/, '3000GT'], [/\\bGTO\\b/, 'GTO'],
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
      return CARS.indexOf(eid) >= 0 ? eid : null; /* literal/MW-dup cars: not ours */
    }
    var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
    if (def && def.dataset.defaultCar) {
      var did = def.dataset.defaultCar.toUpperCase();
      return CARS.indexOf(did) >= 0 ? did : null;
    }
    var sub = document.getElementById('grCarSubtitle');
    var id = subtitleModel(sub ? sub.textContent : '');
    return id && CARS.indexOf(id) >= 0 ? id : null;
  }

  function captureScenes() {
    if (!THREE || THREE.Object3D.prototype.__wotanCorteHTHook) return;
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
    THREE.Object3D.prototype.__wotanCorteHTHook = true;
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
    /* 2mm quantization: merged-mesh verts are Float32, part data is
       rounded to 0.1mm; 1mm keys flip on rounding boundaries
       (measured identity match 63% at 1mm vs 100% offline). */
    return Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
  }
  function triKey(pts) {
    return pts.map(function (p) { return qkey(p[0], p[1], p[2]); }).sort().join('|');
  }

  function candidates(body) {
    var out = [];
    var root = body.parent;
    while (root && root.parent && !root.parent.isScene) root = root.parent;
    (root || body).traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      var n = o.name || '';
      if (['', 'body_paint', 'glass', 'tire_trim', 'rim_chrome', 'brakelight', 'headlight', 'exhaust'].indexOf(n) < 0) return;
      if (/^wotan/.test(n)) return;
      var pa = o.geometry.attributes.position;
      if (pa.count > 20000) return;
      o.geometry.computeBoundingBox();
      var bb = o.geometry.boundingBox;
      if (!bb || bb.max.x > 1.7 || bb.min.x < -1.7 || bb.max.y > 2.0 ||
          bb.max.z > 2.9 || bb.min.z < -2.9) return;
      out.push(o);
    });
    return out;
  }

  function buildTriMap(meshes) {
    var map = {};
    meshes.forEach(function (mesh) {
      /* indices must refer to the ORIGINAL geometry: another owner
         (doors) may already have swapped in the cut clone */
      var geo = (window.__wotanCut && window.__wotanCut.origGeometry)
        ? window.__wotanCut.origGeometry(mesh) : mesh.geometry;
      var pa = geo.attributes.position;
      var idx = geo.index ? geo.index.array : null;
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
    var geo = (window.__wotanCut && window.__wotanCut.origGeometry)
      ? window.__wotanCut.origGeometry(mesh) : mesh.geometry;
    var groups = geo.groups || [];
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (tri * 3 >= g.start && tri * 3 < g.start + g.count)
        return mesh.material[g.materialIndex] || mesh.material[0];
    }
    return mesh.material[0];
  }

  function partMesh(part, primMats, pivotPt, xf, kind) {
    var pos = [], nor = [], uv = [];
    part.pos.forEach(function (p, i) {
      var q = xf(p);
      pos.push(q[0] - pivotPt[0], q[1] - pivotPt[1], q[2] - pivotPt[2]);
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
    mesh.name = 'wotanCorte_' + part.name;
    mesh.visible = false; /* closed: original fused skin shows */
    return mesh;
  }

  function restoreKind(kind) {
    var st = state[kind];
    if (window.__wotanCut) window.__wotanCut.unregister('corte-' + kind);
    st.cutTris = {};
    st.hidden.forEach(function (h) {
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
    st.hidden = [];
  }

  function teardown() {
    KINDS.forEach(function (kind) {
      restoreKind(kind);
      var st = state[kind];
      st.open = false; st.t = 0; st.target = 0; st.pivot = null; st.mesh = null;
    });
    if (state.group && state.group.parent) state.group.parent.remove(state.group);
    state.group = null; state.installed = false; state.matched = null;
    syncBtns();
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
    var xfAffine = function (p) {
      return [p[0] * scale[0] + off[0], p[1] * scale[1] + off[1], p[2] * scale[2] + off[2]];
    };
    var xfId = function (p) { return p; };
    /* Cut GLBs are the same asset the garage renders, so identity is the
       expected fit; the bbox affine is only a fallback. Measured: affine
       shifts ~0.6mm and breaks the 1mm exact-match (Gallardo hood
       42/242 affine vs 242/242 identity offline). Pick by match ratio. */
    function matchRatio(xf) {
      var found = 0, total = 0;
      KINDS.forEach(function (kind) {
        var part = carData[kind].part, start = 0;
        part.prims.forEach(function (prim) {
          if (prim.mat !== 'rim_cut_edge') {
            for (var i = start; i + 2 < start + prim.count; i += 3) {
              total++;
              var pts = [0, 1, 2].map(function (k) { return xf(part.pos[part.idx[i + k]]); });
              if ((triMap[triKey(pts)] || [])[0]) found++;
            }
          }
          start += prim.count;
        });
      });
      return total ? found / total : 0;
    }
    var ratioId = matchRatio(xfId);
    var ratioAffine = ratioId >= 0.9 ? 0 : matchRatio(xfAffine);
    var xf = ratioId >= ratioAffine ? xfId : xfAffine;
    state.transform = { mode: xf === xfId ? 'identity' : 'affine',
                        ratioId: +ratioId.toFixed(3),
                        ratioAffine: +ratioAffine.toFixed(3),
                        scale: scale, off: off };
    var group = new THREE.Group();
    group.name = 'wotanCorteHT';
    var matched = {};
    KINDS.forEach(function (kind) {
      var kd = carData[kind];
      var part = kd.part;
      var pivotPt = xf(kd.pivot);
      var primMats = [], hits = [], total = 0, found = 0, start = 0;
      var unmatched = [];
      var largest = Math.max.apply(null, part.prims
        .filter(function (p) { return p.mat !== 'rim_cut_edge'; })
        .map(function (p) { return p.count; }));
      part.prims.forEach(function (prim) {
        var mat = null;
        if (prim.mat !== 'rim_cut_edge') {
          for (var i = start; i + 2 < start + prim.count; i += 3) {
            total++;
            var pts = [0, 1, 2].map(function (k) { return xf(part.pos[part.idx[i + k]]); });
            var hit = (triMap[triKey(pts)] || [])[0];
            if (hit) {
              found++; hits.push(hit);
              if (!mat) mat = materialFor(hit.mesh, hit.tri);
            } else {
              unmatched.push([(pts[0][0] + pts[1][0] + pts[2][0]) / 3,
                              (pts[0][1] + pts[1][1] + pts[2][1]) / 3,
                              (pts[0][2] + pts[1][2] + pts[2][2]) / 3]);
            }
          }
        }
        if (!mat) {
          mat = /_f7_5$/.test(prim.mat || '') ? glassMat
            : (prim.mat === 'body_paint' ||
               (prim.count === largest && prim.mat !== 'rim_cut_edge')) ? paintMat
            : trimMat;
        }
        primMats.push(mat);
        start += prim.count;
      });
      /* nearest-triangle fallback for the rest (Float32/rounding flips):
         claim the closest unclaimed merged tri within 0.03 of each
         unmatched part centroid, so no fused fragment duplicates the
         open part. Indices are original-geometry indices. */
      var fallback = 0;
      if (unmatched.length) {
        var claimed = {};
        hits.forEach(function (h) { claimed[h.mesh.uuid + ':' + h.tri] = 1; });
        var grid = {};
        meshes.forEach(function (mesh) {
          var geo = (window.__wotanCut && window.__wotanCut.origGeometry)
            ? window.__wotanCut.origGeometry(mesh) : mesh.geometry;
          var pa = geo.attributes.position;
          var idx = geo.index ? geo.index.array : null;
          var count = idx ? idx.length : pa.count;
          for (var i = 0; i + 2 < count; i += 3) {
            var c = [0, 0, 0];
            for (var k = 0; k < 3; k++) {
              var vi = idx ? idx[i + k] : i + k;
              c[0] += pa.getX(vi) / 3; c[1] += pa.getY(vi) / 3; c[2] += pa.getZ(vi) / 3;
            }
            var gk = Math.floor(c[0] / 0.05) + ',' + Math.floor(c[1] / 0.05) + ',' + Math.floor(c[2] / 0.05);
            if (!grid[gk]) grid[gk] = [];
            grid[gk].push({ mesh: mesh, tri: i / 3, c: c });
          }
        });
        unmatched.forEach(function (pc) {
          var best = null, bestD = 0.03;
          for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
            var gk = (Math.floor(pc[0] / 0.05) + dx) + ',' + (Math.floor(pc[1] / 0.05) + dy) + ',' + (Math.floor(pc[2] / 0.05) + dz);
            (grid[gk] || []).forEach(function (cand) {
              if (claimed[cand.mesh.uuid + ':' + cand.tri]) return;
              var d = Math.hypot(cand.c[0] - pc[0], cand.c[1] - pc[1], cand.c[2] - pc[2]);
              if (d < bestD) { bestD = d; best = cand; }
            });
          }
          if (best) {
            claimed[best.mesh.uuid + ':' + best.tri] = 1;
            hits.push({ mesh: best.mesh, tri: best.tri });
            fallback++;
          }
        });
      }
      matched[kind] = { found: found, fallback: fallback, total: total, name: part.name };
      var st = state[kind];
      /* register the cut (inactive while closed) or remember legacy hits */
      if (window.__wotanCut) {
        var byMesh = {};
        hits.forEach(function (h) {
          var key = h.mesh.uuid;
          if (!byMesh[key]) byMesh[key] = { mesh: h.mesh, tris: [] };
          byMesh[key].tris.push(h.tri);
        });
        Object.keys(byMesh).forEach(function (key) {
          window.__wotanCut.register('corte-' + kind, byMesh[key].mesh, byMesh[key].tris, false);
        });
        st.cutTris = byMesh;
      } else {
        st.pendingHits = hits;
      }
      var pivot = new THREE.Group();
      pivot.name = 'wotanCortePivot_' + kind;
      pivot.position.set(pivotPt[0], pivotPt[1], pivotPt[2]);
      var mesh = partMesh(part, primMats, pivotPt, xf, kind);
      pivot.add(mesh);
      group.add(pivot);
      st.pivot = pivot; st.mesh = mesh;
      st.angleRad = kd.angleDeg * Math.PI / 180;
    });
    body.parent.add(group);
    state.group = group;
    state.matched = matched;
    state.source = carData.source;
    state.installed = true;
    syncBtns();
  }

  function setCutActive(kind, active) {
    var st = state[kind];
    if (window.__wotanCut) {
      window.__wotanCut.setActive('corte-' + kind, active);
      return;
    }
    if (active && st.pendingHits && !st.hidden.length) {
      st.pendingHits.forEach(function (hit) {
        var mesh = hit.mesh, geo = mesh.geometry;
        if (geo.index) {
          var arr = geo.index.array, i = hit.tri * 3;
          st.hidden.push({ mesh: mesh, tri: hit.tri, orig: [arr[i], arr[i + 1], arr[i + 2]] });
          arr[i + 1] = arr[i]; arr[i + 2] = arr[i];
          geo.index.needsUpdate = true;
        }
      });
    } else if (!active && st.hidden.length) {
      var keep = st.pendingHits;
      restoreKind(kind);
      st.pendingHits = keep;
    }
  }

  function setOpen(kind, open) {
    var st = state[kind];
    if (!state.installed) {
      /* ps83-lazy1: 1o clique arma e busca o data do carro */
      var car = carIdFromDom();
      if (car && open) { armed = true; wantOpen[kind] = true; }
      return;
    }
    st.target = open ? 1 : 0;
    if (open) {
      setCutActive(kind, true);
      if (st.mesh) st.mesh.visible = true;
    }
    syncBtns();
  }

  var lastTick = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    KINDS.forEach(function (kind) {
      var st = state[kind];
      if (st.t === st.target) {
        /* safety: closed must never leave the part mesh visible over
           the fused skin (observed once on Viper reclose) */
        if (st.t === 0 && st.mesh && st.mesh.visible) {
          st.mesh.visible = false;
          setCutActive(kind, false);
        }
        return;
      }
      var step = dt / 0.9; /* clock-based, 0.9s like hood v2 */
      st.t = st.target > st.t ? Math.min(st.target, st.t + step)
                               : Math.max(st.target, st.t - step);
      var e = 1 - Math.pow(1 - st.t, 3);
      if (st.pivot) st.pivot.rotation.x = st.angleRad * e;
      st.open = st.t > 0.5;
      if (st.t === 0) {
        if (st.mesh) st.mesh.visible = false;
        setCutActive(kind, false); /* fused skin back, no duplicate */
      }
    });
  }

  var btns = {};
  function syncBtns() {
    KINDS.forEach(function (kind) {
      var btn = btns[kind];
      if (!btn) return;
      var ours = carIdFromDom() !== null; /* ps83-op1: dono pelo DOM, teardown nao escreve 0.45 no carro literal */
      /* ps83-stress: carro literal = botao do modulo literal; nao tocar
         is-on/aria aqui (sync a cada scan apagava o is-on do hood/trunk
         literal aberto). Na transicao o modulo literal sincroniza. */
      if (!ours) return;
      btn.classList.toggle('is-on', state[kind].target === 1);
      if (ours) {
        btn.setAttribute('aria-pressed', state[kind].target === 1 ? 'true' : 'false');
        btn.style.opacity = ''; /* ps83-op1: suportado nao nasce esmaecido; dono unico */
      }
    });
  }
  function mountBtns() {
    var row = document.querySelector('.gr-fx-row');
    if (!row) return;
    KINDS.forEach(function (kind) {
      if (btns[kind] && document.contains(btns[kind])) return;
      var btn = row.querySelector('[data-fx="' + kind + '"]');
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'gr-mini-btn'; btn.dataset.fx = kind;
        btn.textContent = kind.toUpperCase();
        btn.title = kind === 'hood' ? 'Open hood / engine' : 'Open trunk';
        btn.setAttribute('aria-pressed', 'false');
        row.appendChild(btn);
      }
      if (!btn.__wotanCorteClaim) {
        btn.__wotanCorteClaim = true;
        btn.addEventListener('click', function (ev) {
          if (!state.car) return; /* literal car: literal module owns it */
          ev.stopPropagation(); ev.preventDefault();
          setOpen(kind, state[kind].target !== 1);
        }, true); /* capture: claim before the literal module's handler */
      }
      btns[kind] = btn;
    });
    syncBtns();
  }

  function boot() {
    Promise.all([import('three')]).then(function (res) {
      THREE = res[0]; /* lazy: corte-data/<CAR>.json so quando carro de corte */
      window.__THREE = window.__THREE || THREE;
      captureScenes();
      mountBtns();
      requestAnimationFrame(tick);
      var lastCar = '__init__';
      setInterval(function () {
        mountBtns();
        var car = carIdFromDom();
        var body = findBodyPaint();
        if (car && !data[car]) {
          if (!armed) { state.car = car; syncBtns(); return; } /* ps83-lazy1 zero fetch sem clique */
          if (!fetching[car]) fetching[car] = fetch(base + 'corte-data/' + car + '.json')
            .then(function (r) { if (!r.ok) throw new Error('corte-data ' + r.status); return r.json(); })
            .then(function (j) { data[car] = j; lastCar = '__refetch__'; })
            .catch(function (e) { state.error = String(e && e.message || e); });
          state.car = car; syncBtns(); return;
        }
        if (car !== lastCar) {
          lastCar = car;
          teardown();
          state.car = car;
          if (car && body) install(body, car);
        } else if (car && body && (!state.installed ||
                   (state.group && state.group.parent !== body.parent))) {
          teardown(); state.car = car; install(body, car);
        }
        if (state.installed && (wantOpen.hood || wantOpen.trunk)) {
          var w = wantOpen; wantOpen = {};
          KINDS.forEach(function (k) { if (w[k]) setOpen(k, true); });
        }
        syncBtns();
      }, 900);
    }).catch(function (e) { state.error = String(e && e.message || e); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  window.__wotanCorteHT = {
    state: function () {
      var out = { car: state.car, installed: state.installed, error: state.error,
                  source: state.source, matched: state.matched,
                  transform: state.transform };
      KINDS.forEach(function (kind) {
        var st = state[kind];
        out[kind] = { open: st.open, t: +st.t.toFixed(3), target: st.target,
                      angleDeg: st.pivot ? +(st.pivot.rotation.x * 180 / Math.PI).toFixed(1) : null,
                      meshVisible: st.mesh ? st.mesh.visible : null };
      });
      return out;
    },
    toggleHood: function () { setOpen('hood', state.hood.target !== 1); },
    toggleTrunk: function () { setOpen('trunk', state.trunk.target !== 1); },
    cars: function () { return data ? Object.keys(data) : []; },
  };
})();
