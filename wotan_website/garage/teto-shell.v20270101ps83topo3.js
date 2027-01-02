/* teto-shell ps83 topo3: cutaway do teto SO na vista TOP.
   Causa (QA ps83-qa, 0/31 topo): shell INT_INTERIOR (headliner/pilares,
   tris y>1.15) + teto exterior body_paint + glass ocluem banco/cambio
   na vista de cima. Banco topo ~86% da altura do shell, cambio ~55%.
   Solucao: discard em shader acima de um plano horizontal (world Y =
   minY + 0.90*altura do shell) ligado SO pelo preset TOP; lateral/
   hero/front/rear/interior com plano desligado (uniforme acima do
   carro) = teto/headliner intactos, nenhuma geometria removida.
   Materiais patcheados no lugar (sem clone: pintura/vidro seguem
   sincronizados), onBeforeCompile encadeado com o anterior.
   topo2 (ps83-mw-tub-contraste): MW puro nao tem INT_INTERIOR — a
   cabine e o prim interior f7=9 fundido no bucket tire_trim. Depois
   que o modulo bancos troca banco/dash/console/volante 1:1, o resto
   do tire_trim (tub/floor/headliner/deck traseiro, superficie
   horizontal y~0.63-0.96 sobre os bancos) continua cobrindo banco e
   cambio no TOP mesmo com o teto cortado (QA MW: 997S/C6R/DB9/
   GALLARDO/MURCIELAGO/VIPER). Correcao: no TOP, discard tambem do
   tire_trim acima de trimCutY (minY+0.55*altura do body, ~0.57 MW)
   DENTRO da caixa da cabine (|x|<0.82, z[-1.05,1.15] — pneu fica
   fora da caixa em z). Banco/dash/console sao grupo proprio, nao
   sao cortados. Lateral/hero/interior: uniforme desligado, tub
   intacto — nenhuma geometria/feature removida, so cutaway TOP.
   topo3 (ps83-teto-cuty, QA topo2 16/22): sem shell, cutY pelo bbox
   total do body ficava ACIMA do teto da cabine em CLIO+5 COP
   (lightbar/spoiler/antena infla maxY: CLIO cutY 1.333 teto ~1.17,
   COPMIDSIZE 1.596 teto ~1.39) e o discard nunca abria — banco/
   console 0px no TOP. Correcao por cabine: cutY = min(cutY body,
   topo do banco literal SEAT_LEFT/RIGHT - 0.12, so dentro da caixa
   XZ da cabine derivada do bbox dos bancos — painel do teto COP
   fica abaixo de seatTop+0.16 e seguia cobrindo; caixa protege
   capo/malas do plano baixo) e trimCutY =
   min(trimCutY body, max(0.42, topoBanco - 0.30)). Banco/console
   sao grupo proprio nao patcheado, seguem visiveis; teto/vidro/
   tub acima do plano somem so no TOP. Sem banco instalado ainda,
   vale o plano body e o scan de 700ms recapa quando instala
   (frame() reaplica uniforme com TOP ativo). Shell (core literal)
   intocado. Nenhuma geometria criada/removida, so discard TOP. */
(function () {
  'use strict';
  if (window.__wotanRoofCut) return;
  var uniform = { value: 1e9 };      /* plano de corte world Y */
  var trimUniform = { value: 1e9 };  /* plano do tub tire_trim (TOP) */
  var boxX = { value: 1e9 }, boxZMin = { value: -1e9 }, boxZMax = { value: 1e9 };
  var trimCutY = null, trimPatched = 0, seatTop = null;
  var on = false, t = 0;             /* t: 0 desligado -> 1 cortado */
  var cutY = null, topY = null, patched = 0, scans = 0, lastInner = null;
  var THREE = null, scenes = [], shellFound = false, bodyFound = false;

  /* topo1: __wotanCockpitInner so nasce no caminho DR89 — no literal
     (CturiX) e no MW ele nunca existe, scan antigo retornava sempre.
     Captura a cena igual aos outros modulos ps83 (hook no add). */
  function captureScenes() {
    if (!THREE || THREE.Object3D.prototype.__wotanRoofCutHook) return;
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
    THREE.Object3D.prototype.__wotanRoofCutHook = true;
  }

  function patchMaterial(mat) {
    if (!mat || mat.__wotanRoofCut) return;
    mat.__wotanRoofCut = true; patched++;
    var prev = mat.onBeforeCompile;
    mat.onBeforeCompile = function (shader, renderer) {
      if (prev) prev.call(this, shader, renderer);
      shader.uniforms.uRoofCutY = uniform;
      shader.uniforms.uRoofBoxX = boxX;
      shader.uniforms.uRoofBoxZMin = boxZMin;
      shader.uniforms.uRoofBoxZMax = boxZMax;
      shader.vertexShader = 'varying vec3 vRoofWorld;\n' + shader.vertexShader;
      if (shader.vertexShader.indexOf('#include <project_vertex>') >= 0) {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vRoofWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      } else {
        shader.vertexShader = shader.vertexShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() { vRoofWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
      }
      shader.fragmentShader =
        'varying vec3 vRoofWorld;\nuniform float uRoofCutY;\n' +
        'uniform float uRoofBoxX;\nuniform float uRoofBoxZMin;\nuniform float uRoofBoxZMax;\n' +
        shader.fragmentShader;
      if (shader.fragmentShader.indexOf('#include <clipping_planes_fragment>') >= 0) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n if (vRoofWorld.y > uRoofCutY && abs(vRoofWorld.x) < uRoofBoxX && vRoofWorld.z > uRoofBoxZMin && vRoofWorld.z < uRoofBoxZMax) discard;');
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() { if (vRoofWorld.y > uRoofCutY && abs(vRoofWorld.x) < uRoofBoxX && vRoofWorld.z > uRoofBoxZMin && vRoofWorld.z < uRoofBoxZMax) discard;');
      }
    };
    var prevKey = mat.customProgramCacheKey;
    mat.customProgramCacheKey = function () {
      return (prevKey ? prevKey.call(this) : '') + '|roofcut3';
    };
    mat.needsUpdate = true;
  }

  function patchTrimMaterial(mat) {
    if (!mat || mat.__wotanTrimCut) return;
    mat.__wotanTrimCut = true; trimPatched++;
    var prev = mat.onBeforeCompile;
    mat.onBeforeCompile = function (shader, renderer) {
      if (prev) prev.call(this, shader, renderer);
      shader.uniforms.uTrimCutY = trimUniform;
      shader.vertexShader = 'varying vec3 vTrimWorld;\n' + shader.vertexShader;
      if (shader.vertexShader.indexOf('#include <project_vertex>') >= 0) {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vTrimWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      } else {
        shader.vertexShader = shader.vertexShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() { vTrimWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
      }
      shader.fragmentShader =
        'varying vec3 vTrimWorld;\nuniform float uTrimCutY;\n' + shader.fragmentShader;
      var cond = ' if (vTrimWorld.y > uTrimCutY && abs(vTrimWorld.x) < 0.82' +
                 ' && vTrimWorld.z > -1.05 && vTrimWorld.z < 1.15) discard;';
      if (shader.fragmentShader.indexOf('#include <clipping_planes_fragment>') >= 0) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' + cond);
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() {' + cond);
      }
    };
    var prevKey = mat.customProgramCacheKey;
    mat.customProgramCacheKey = function () {
      return (prevKey ? prevKey.call(this) : '') + '|trimcut1';
    };
    mat.needsUpdate = true;
  }

  function matsOf(o) {
    if (!o || !o.material) return [];
    return Array.isArray(o.material) ? o.material : [o.material];
  }

  function scan() {
    scans++;
    var roots = scenes.slice();
    var inner = window.__wotanCockpitInner;
    if (inner && inner.traverse) {
      var r0 = inner; while (r0.parent) r0 = r0.parent;
      if (roots.indexOf(r0) < 0) roots.push(r0);
    }
    if (window.__scene) { try { var hs = window.__scene();
      if (hs && roots.indexOf(hs) < 0) roots.push(hs); } catch (e) {} }
    if (!roots.length) return;
    /* carro atual = cena com body_paint de mais tris (troca de carro
       deixa cena/mesh velho pra tras; nao patchar plano pelo velho) */
    var shell = [], body = null, curRoot = null, seats = [];
    roots.forEach(function (root) {
      var hasCar = false;
      root.traverse(function (o) {
        if (o.isMesh && (o.name === 'body_paint' || /_ROOF_A$|_FULLROOF/.test(o.name || ''))) hasCar = true;
      });
      if (hasCar) curRoot = root; /* ultima cena com carro = atual */
    });
    if (curRoot) curRoot.traverse(function (o) {
      /* cena real: SKYLIN_INT_INTERIOR_1..5 (nao INT_INTERIOR puro) */
      if (/INT_INTERIOR(_\d+)?$/.test(o.name || '')) shell.push(o);
      if (o.isMesh && o.name === 'body_paint') body = o;
      if (o.isMesh && /^SEAT_(LEFT|RIGHT)$/.test(o.name || '')) seats.push(o);
    });
    /* multi-prim vira Group INT_INTERIOR + meshes _1.._N no GLTFLoader */
    shell.forEach(function (sh) {
      sh.traverse(function (o) { if (o.isMesh) matsOf(o).forEach(patchMaterial); });
    });
    roots.forEach(function (root) {
      root.traverse(function (o) {
        if (o.isMesh && (o.name === 'body_paint' || o.name === 'glass' ||
            /_ROOF_A$|_FULLROOF/.test(o.name || '')))
          matsOf(o).forEach(patchMaterial);
        if (o.isMesh && o.name === 'tire_trim')
          matsOf(o).forEach(patchTrimMaterial);
      });
    });
    shellFound = shell.length > 0; bodyFound = !!body;
    /* plano a partir do bbox world do shell (identity: y .2..1.31);
       sem shell (MW/S2000): bbox do body_paint, fracao 0.89 */
    var ref = shell.length ? shell : (body ? [body] : []);
    if (THREE && THREE.Box3 && ref.length) {
      var box = new THREE.Box3();
      ref.forEach(function (o) { box.expandByObject(o); });
      if (isFinite(box.min.y) && isFinite(box.max.y) && box.max.y > box.min.y) {
        topY = box.max.y;
        cutY = box.min.y + (shell.length ? 0.90 : 0.89) * (box.max.y - box.min.y);
      }
    }
    if (THREE && THREE.Box3 && body) {
      var bbox = new THREE.Box3().setFromObject(body);
      if (isFinite(bbox.min.y) && isFinite(bbox.max.y) && bbox.max.y > bbox.min.y)
        trimCutY = bbox.min.y + 0.55 * (bbox.max.y - bbox.min.y);
    }
    /* topo3: capa por cabine (banco literal) so sem shell */
    seatTop = null;
    boxX.value = 1e9; boxZMin.value = -1e9; boxZMax.value = 1e9;
    if (!shell.length && seats.length && THREE && THREE.Box3) {
      var sbox = new THREE.Box3();
      seats.forEach(function (o) { sbox.expandByObject(o); });
      if (isFinite(sbox.max.y) && sbox.max.y > 0.3) {
        seatTop = sbox.max.y;
        if (cutY !== null) cutY = Math.min(cutY, seatTop - 0.12);
        if (trimCutY !== null)
          trimCutY = Math.min(trimCutY, Math.max(0.42, seatTop - 0.30));
        boxX.value = Math.max(Math.abs(sbox.min.x), Math.abs(sbox.max.x)) + 0.15;
        boxZMin.value = sbox.min.z - 0.60;
        boxZMax.value = sbox.max.z + 0.40;
      }
    }
    lastInner = inner || null;
  }

  var lastFrame = 0;
  function frame(now) {
    var dt = lastFrame ? Math.min(now - lastFrame, 250) : 16;
    lastFrame = now;
    var target = on ? 1 : 0;
    if (t !== target) {
      /* relogio, nao frame: swiftshader/PC lento nao trava o corte */
      t += Math.sign(target - t) * Math.min(Math.abs(target - t), dt / 600);
      if (cutY !== null && topY !== null)
        uniform.value = (topY + 0.35) + (cutY - (topY + 0.35)) * t;
      if (trimCutY !== null && topY !== null)
        trimUniform.value = (topY + 0.35) + (trimCutY - (topY + 0.35)) * t;
      if (t === 0) { uniform.value = 1e9; trimUniform.value = 1e9; }
    } else if (on && t === 1 && cutY !== null) {
      uniform.value = cutY; /* troca de carro com TOP ativo: plano novo */
      if (trimCutY !== null) trimUniform.value = trimCutY;
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-cam]');
    if (!b) return;
    on = b.getAttribute('data-cam') === 'top';
    if (on) scan();
  }, true);

  setInterval(scan, 700);
  scan();
  /* interval, nao rAF: render pesado faminta o rAF e o corte nao anda */
  setInterval(function () { frame(performance.now()); }, 100);
  if (typeof document !== 'undefined' && document.querySelector('script[type="importmap"]')) {
    import('three').then(function (m) {
      THREE = m; window.__THREE = window.__THREE || m;
      captureScenes(); scan();
    }).catch(function () {});
  } else if (window.__THREE) { THREE = window.__THREE; captureScenes(); }

  window.__wotanRoofCut = {
    state: function () {
      return { on: on, t: t, cutY: cutY, topY: topY,
               uniform: uniform.value, patched: patched, scans: scans,
               trimCutY: trimCutY, trimUniform: trimUniform.value, seatTop: seatTop, box: [boxX.value, boxZMin.value, boxZMax.value],
               trimPatched: trimPatched,
               shell: shellFound, body: bodyFound, scenes: scenes.length };
    },
    set: function (v) { on = !!v; if (on) scan(); },
    scan: scan
  };
})();
