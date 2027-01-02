/* ps83 MODULO BANCOS MW: substitui banco/volante/dash/console fundidos
   dos 22 MW puros pelos GLBs literais (ps83-mw-bancos seats+steering,
   ps83-mw-dash dash+console, atlas interior original), com realismo
   por peca. Regra dura anti-duplicacao (dono ja reprovou duplicado):
   peca montada = peca original escondida, 1:1, nunca empilhar.
   Como: os tris das pecas sao achados nos meshes fundidos
   (body_paint/glass/tire_trim/...) por match exato de vertice +
   fallback nearest-centroid sem reusar tri (mesma rota doors/corte;
   identity medido: centroides <0,1mm, quantizacao meshopt quebra a
   chave exata em ~15%) e registrados no window.__wotanCut como owner
   'mw-bancos' ATIVO desde o install. Dash/console: a selecao e a do
   ps83-mw-dash (dash_tri_indices/console_tri_indices do BODY_A em
   bancos-data.json); o modulo so monta se GLB tris == indices e o
   match no fundido fechar 1:1 (found+fallback == total, sem reuso);
   se nao fechar, NAO monta nada e o interior fundido original fica
   como esta (nunca duplicado, nunca buraco).
   Sem coordenador: collapse/restore legado nos indices.
   GLBs comp1 (meshopt) do R2 bancos/ — loader nasce com decoder.
   Realismo: __wotanCockpitRealismoApply no grupo (SEAT/STEERING/
   INTERIOR por nome da peca), envMap emprestado da cena se houver.
   tub1 (ps83-mw-tub-contraste): contraste adaptativo — atlas MW
   escuro (GTI luma media 29,8; 997S 53,8 com banco preto) ficava
   sem leitura no topo mesmo com realismo SEAT 0,78. Mede a luma
   media da textura literal e sobe SO o emissiveIntensity (mesma
   textura, nenhuma cor inventada) ate alvo 55, fator max 1,9,
   teto 1,6. Atlas claro nao muda. state().contrast registra.
   API: window.__wotanMwBancos.state()/cars().
   Integracao: depois de cut-coordinator + realismo; bancos-data.json
   ao lado do JS (ou window.__wotanBancosData pre-carregado);
   window.__wotanBancosBase sobrescreve a base R2 (harness). */
(function () {
  'use strict';
  if (window.__wotanMwBancos) return;
  var scriptUrl = (document.currentScript && document.currentScript.src) || location.href;
  var base = scriptUrl.replace(/[^/]*$/, '');
  var R2 = window.__wotanBancosBase ||
    'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/bancos/';
  var data = window.__wotanBancosData || null;
  var THREE = null, scenes = [], loadToken = 0;
  var state = { car: null, installed: false, error: null, group: null,
                matched: null, transform: null, realismo: null, contrast: null, hidden: [] };

  function carIdFromDom() {
    if (!data) return null;
    var extra = document.querySelector('#grDefaultsList .gr-extra-card.is-active');
    if (extra && extra.dataset.extraCar) {
      var eid = extra.dataset.extraCar.toUpperCase();
      return data[eid] ? eid : null;
    }
    var def = document.querySelector('#grDefaultsList .gr-default-card.is-active');
    if (def && def.dataset.defaultCar) return null; /* MW puro e extra-card */
    var sub = document.getElementById('grCarSubtitle');
    var t = sub ? sub.textContent.toUpperCase() : '';
    var keys = Object.keys(data).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < keys.length; i++) if (t.indexOf(keys[i]) >= 0) return keys[i];
    return null;
  }

  function captureScenes() {
    if (!THREE || THREE.Object3D.prototype.__wotanBancosHook) return;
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
    THREE.Object3D.prototype.__wotanBancosHook = true;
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
    return Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
  }
  function triKey(pts) {
    return pts.map(function (p) { return qkey(p[0], p[1], p[2]); }).sort().join('|');
  }
  function origGeo(mesh) {
    return (window.__wotanCut && window.__wotanCut.origGeometry)
      ? window.__wotanCut.origGeometry(mesh) : mesh.geometry;
  }

  function candidates(body) {
    var out = [];
    var root = body.parent;
    while (root && root.parent && !root.parent.isScene) root = root.parent;
    (root || body).traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      var n = o.name || '';
      if (['', 'body_paint', 'glass', 'tire_trim', 'rim_chrome',
           'brakelight', 'headlight', 'exhaust'].indexOf(n) < 0) return;
      if (/^wotan/.test(n)) return;
      if (o.geometry.attributes.position.count > 20000) return;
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
      var geo = origGeo(mesh), pa = geo.attributes.position;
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

  function centroidGrid(meshes) {
    var grid = {};
    meshes.forEach(function (mesh) {
      var geo = origGeo(mesh), pa = geo.attributes.position;
      var idx = geo.index ? geo.index.array : null;
      var count = idx ? idx.length : pa.count;
      for (var i = 0; i + 2 < count; i += 3) {
        var c = [0, 0, 0];
        for (var k = 0; k < 3; k++) {
          var vi = idx ? idx[i + k] : i + k;
          c[0] += pa.getX(vi) / 3; c[1] += pa.getY(vi) / 3; c[2] += pa.getZ(vi) / 3;
        }
        var gk = Math.floor(c[0] / 0.05) + ',' + Math.floor(c[1] / 0.05) +
                 ',' + Math.floor(c[2] / 0.05);
        if (!grid[gk]) grid[gk] = [];
        grid[gk].push({ mesh: mesh, tri: i / 3, c: c });
      }
    });
    return grid;
  }

  /* tris de um grupo GLB em coords locais (nodes sem transform: origem
     do carro, conferido nos 44 GLBs) */
  function groupTris(group) {
    var tris = {}; /* nome da peca -> [[[x,y,z]x3], ...] */
    group.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      var pa = o.geometry.attributes.position;
      var idx = o.geometry.index ? o.geometry.index.array : null;
      var count = idx ? idx.length : pa.count;
      var list = tris[o.name] || (tris[o.name] = []);
      for (var i = 0; i + 2 < count; i += 3) {
        var pts = [];
        for (var k = 0; k < 3; k++) {
          var vi = idx ? idx[i + k] : i + k;
          pts.push([pa.getX(vi), pa.getY(vi), pa.getZ(vi)]);
        }
        list.push(pts);
      }
    });
    return tris;
  }

  function matchAll(parts, meshes, xf) {
    var triMap = buildTriMap(meshes);
    var claimed = {}, hits = [], perPart = {}, unmatched = [];
    Object.keys(parts).forEach(function (name) {
      var found = 0;
      parts[name].forEach(function (pts0) {
        var pts = pts0.map(xf);
        var cands = triMap[triKey(pts)] || [];
        var hit = null;
        for (var i = 0; i < cands.length; i++) {
          if (!claimed[cands[i].mesh.uuid + ':' + cands[i].tri]) { hit = cands[i]; break; }
        }
        if (hit) {
          claimed[hit.mesh.uuid + ':' + hit.tri] = 1;
          hits.push(hit); found++;
        } else {
          unmatched.push({ part: name, c: [
            (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
            (pts[0][1] + pts[1][1] + pts[2][1]) / 3,
            (pts[0][2] + pts[1][2] + pts[2][2]) / 3] });
        }
      });
      perPart[name] = { total: parts[name].length, found: found, fallback: 0 };
    });
    if (unmatched.length) {
      var grid = centroidGrid(meshes);
      unmatched.forEach(function (u) {
        var best = null, bestD = 0.03;
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++)
        for (var dz = -1; dz <= 1; dz++) {
          var gk = (Math.floor(u.c[0] / 0.05) + dx) + ',' +
                   (Math.floor(u.c[1] / 0.05) + dy) + ',' +
                   (Math.floor(u.c[2] / 0.05) + dz);
          (grid[gk] || []).forEach(function (cand) {
            if (claimed[cand.mesh.uuid + ':' + cand.tri]) return;
            var d = Math.hypot(cand.c[0] - u.c[0], cand.c[1] - u.c[1],
                               cand.c[2] - u.c[2]);
            if (d < bestD) { bestD = d; best = cand; }
          });
        }
        if (best) {
          claimed[best.mesh.uuid + ':' + best.tri] = 1;
          hits.push(best);
          perPart[u.part].fallback++;
        }
      });
    }
    var total = 0, got = 0;
    Object.keys(perPart).forEach(function (n) {
      total += perPart[n].total;
      got += perPart[n].found + perPart[n].fallback;
    });
    return { hits: hits, perPart: perPart, total: total, got: got };
  }

  function teardown() {
    loadToken++;
    if (window.__wotanCut) window.__wotanCut.unregister('mw-bancos');
    state.hidden.forEach(function (h) {
      var geo = h.mesh.geometry;
      if (h.orig && geo.index) {
        var arr = geo.index.array, i = h.tri * 3;
        arr[i] = h.orig[0]; arr[i + 1] = h.orig[1]; arr[i + 2] = h.orig[2];
        geo.index.needsUpdate = true;
      }
    });
    state.hidden = [];
    if (state.group && state.group.parent) state.group.parent.remove(state.group);
    state.group = null; state.installed = false; state.matched = null;
    state.transform = null; state.realismo = null; state.contrast = null;
  }

  function borrowEnvMap(body) {
    var env = null, root = body.parent;
    while (root && root.parent && !root.parent.isScene) root = root.parent;
    (root || body).traverse(function (o) {
      if (env || !o.isMesh || !o.material) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) { if (!env && m && m.envMap) env = m.envMap; });
    });
    return env;
  }

  function contrastBoost(group) {
    if (window.__wotanBancosContrastOff) return { off: true };
    var seen = [], info = [];
    group.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (!m || seen.indexOf(m) >= 0) return;
        seen.push(m);
        if (!m.emissiveMap || !m.map || !m.map.image) return;
        var mean = null;
        try {
          var cv = document.createElement('canvas'); cv.width = cv.height = 32;
          var cx = cv.getContext('2d', { willReadFrequently: true });
          cx.drawImage(m.map.image, 0, 0, 32, 32);
          var d = cx.getImageData(0, 0, 32, 32).data, sum = 0, n = 0;
          for (var i = 0; i < d.length; i += 4) {
            sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++;
          }
          mean = sum / n;
        } catch (e) { mean = null; }
        if (!mean || mean <= 0) return;
        var factor = Math.max(1, Math.min(1.9, 55 / mean));
        var before = m.emissiveIntensity;
        if (factor > 1.05)
          m.emissiveIntensity = Math.min(1.6, before * factor);
        info.push({ mesh: o.name, meanLuma: Math.round(mean * 10) / 10,
                    factor: Math.round(factor * 100) / 100,
                    emissive: [Math.round(before * 100) / 100,
                               Math.round(m.emissiveIntensity * 100) / 100] });
      });
    });
    return info;
  }

  function install(body, car) {
    var token = ++loadToken;
    var carData = data[car];
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]).then(function (mods) {
      var loader = new mods[0].GLTFLoader();
      loader.setMeshoptDecoder(mods[1].MeshoptDecoder);
      var load = function (url) {
        return new Promise(function (res, rej) { loader.load(url, res, null, rej); });
      };
      return Promise.all([
        load(R2 + car + '-seats.v20270101ps83comp1.glb'),
        load(R2 + car + '-dash.v20270101ps83comp1.glb'),
      ]);
    }).then(function (gltfs) {
      if (token !== loadToken || state.car !== car) return; /* trocou de carro */
      var group = new THREE.Group();
      group.name = 'wotanMwBancos';
      gltfs.forEach(function (g) { group.add(g.scene); });
      var parts = groupTris(group);
      /* gate 1:1 com a selecao nomeada (dash/console indices + tris) */
      var expect = { SEAT_LEFT: null, SEAT_RIGHT: null, STEERING_WHEEL:
                     carData.tris.steering, DASH: carData.dashTriIndices.length,
                     CONSOLE: carData.consoleTriIndices.length };
      var seatsGot = ((parts.SEAT_LEFT || []).length +
                      (parts.SEAT_RIGHT || []).length);
      if (seatsGot !== carData.tris.seats ||
          (parts.STEERING_WHEEL || []).length !== expect.STEERING_WHEEL ||
          (parts.DASH || []).length !== expect.DASH ||
          (parts.CONSOLE || []).length !== expect.CONSOLE) {
        state.error = 'tris GLB != selecao nomeada ' + car + ' ' +
          JSON.stringify({ seatsGot: seatsGot, expect: carData.tris,
            dash: (parts.DASH || []).length, console: (parts.CONSOLE || []).length });
        return; /* nao monta: fundido original intacto */
      }
      var meshes = candidates(body);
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
      var binMn = carData.carBbox[0], binMx = carData.carBbox[1];
      var scale = [0, 1, 2].map(function (i) {
        return (localMx[i] - localMn[i]) / Math.max(0.001, binMx[i] - binMn[i]);
      });
      var off = [0, 1, 2].map(function (i) { return localMn[i] - binMn[i] * scale[i]; });
      var xfId = function (p) { return p; };
      var xfAffine = function (p) {
        return [p[0] * scale[0] + off[0], p[1] * scale[1] + off[1],
                p[2] * scale[2] + off[2]];
      };
      var mId = matchAll(parts, meshes, xfId);
      var useAffine = mId.got < mId.total;
      var m = mId, xf = xfId;
      if (useAffine) {
        var mAf = matchAll(parts, meshes, xfAffine);
        if (mAf.got > mId.got) { m = mAf; xf = xfAffine; }
      }
      state.transform = { mode: xf === xfId ? 'identity' : 'affine',
                          scale: scale, off: off };
      state.matched = m.perPart;
      if (m.got !== m.total) {
        state.error = 'match nao fechou 1:1 ' + car + ' ' + m.got + '/' + m.total;
        return; /* nao monta: sem duplicado, sem buraco */
      }
      /* esconde o original ANTES de montar (coordenador ou legado) */
      if (window.__wotanCut) {
        var byMesh = {};
        m.hits.forEach(function (h) {
          var key = h.mesh.uuid;
          if (!byMesh[key]) byMesh[key] = { mesh: h.mesh, tris: [] };
          byMesh[key].tris.push(h.tri);
        });
        Object.keys(byMesh).forEach(function (key) {
          window.__wotanCut.register('mw-bancos', byMesh[key].mesh,
                                     byMesh[key].tris, true);
        });
      } else {
        m.hits.forEach(function (h) {
          var geo = h.mesh.geometry;
          if (!geo.index) return;
          var arr = geo.index.array, i = h.tri * 3;
          state.hidden.push({ mesh: h.mesh, tri: h.tri,
                              orig: [arr[i], arr[i + 1], arr[i + 2]] });
          arr[i + 1] = arr[i]; arr[i + 2] = arr[i];
          geo.index.needsUpdate = true;
        });
      }
      if (xf === xfAffine) {
        group.scale.set(scale[0], scale[1], scale[2]);
        group.position.set(off[0], off[1], off[2]);
      }
      if (window.__wotanCockpitRealismoApply) {
        state.realismo = window.__wotanCockpitRealismoApply(
          group, THREE, { envMap: borrowEnvMap(body) });
      }
      state.contrast = contrastBoost(group);
      body.parent.add(group);
      state.group = group;
      state.installed = true;
      state.error = null;
    }).catch(function (e) {
      if (token === loadToken) state.error = String(e && e.message || e);
    });
  }

  function boot() {
    var loadData = data ? Promise.resolve(data)
      : fetch(base + 'bancos-data.json').then(function (r) { return r.json(); });
    Promise.all([import('three'), loadData]).then(function (res) {
      THREE = res[0]; data = res[1];
      window.__THREE = window.__THREE || THREE;
      captureScenes();
      var lastCar = '__init__';
      setInterval(function () {
        var car = carIdFromDom();
        var body = findBodyPaint();
        if (car !== lastCar) {
          lastCar = car;
          teardown();
          state.car = car;
          if (car && body) install(body, car);
        } else if (car && body && !state.installed && !state.error &&
                   (!state.group || state.group.parent !== body.parent)) {
          teardown(); state.car = car; install(body, car);
        }
      }, 900);
    }).catch(function (e) { state.error = String(e && e.message || e); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  window.__wotanMwBancos = {
    state: function () {
      return { car: state.car, installed: state.installed, error: state.error,
               matched: state.matched, transform: state.transform,
               realismo: state.realismo, contrast: state.contrast,
               groupMeshes: state.group ? state.group.children.reduce(
                 function (n, c) { var k = 0; c.traverse(function (o) {
                   if (o.isMesh) k++; }); return n + k; }, 0) : 0 };
    },
    cars: function () { return data ? Object.keys(data) : []; },
  };
})();
