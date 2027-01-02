/* teto-shell ps83: cutaway do teto SO na vista TOP.
   Causa (QA ps83-qa, 0/31 topo): shell INT_INTERIOR (headliner/pilares,
   tris y>1.15) + teto exterior body_paint + glass ocluem banco/cambio
   na vista de cima. Banco topo ~86% da altura do shell, cambio ~55%.
   Solucao: discard em shader acima de um plano horizontal (world Y =
   minY + 0.90*altura do shell) ligado SO pelo preset TOP; lateral/
   hero/front/rear/interior com plano desligado (uniforme acima do
   carro) = teto/headliner intactos, nenhuma geometria removida.
   Materiais patcheados no lugar (sem clone: pintura/vidro seguem
   sincronizados), onBeforeCompile encadeado com o anterior. */
(function () {
  'use strict';
  if (window.__wotanRoofCut) return;
  var uniform = { value: 1e9 };      /* plano de corte world Y */
  var on = false, t = 0;             /* t: 0 desligado -> 1 cortado */
  var cutY = null, topY = null, patched = 0, scans = 0, lastInner = null;

  function patchMaterial(mat) {
    if (!mat || mat.__wotanRoofCut) return;
    mat.__wotanRoofCut = true; patched++;
    var prev = mat.onBeforeCompile;
    mat.onBeforeCompile = function (shader, renderer) {
      if (prev) prev.call(this, shader, renderer);
      shader.uniforms.uRoofCutY = uniform;
      shader.vertexShader = 'varying float vRoofWorldY;\n' + shader.vertexShader;
      if (shader.vertexShader.indexOf('#include <project_vertex>') >= 0) {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vRoofWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
      } else {
        shader.vertexShader = shader.vertexShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() { vRoofWorldY = (modelMatrix * vec4(position, 1.0)).y;');
      }
      shader.fragmentShader =
        'varying float vRoofWorldY;\nuniform float uRoofCutY;\n' + shader.fragmentShader;
      if (shader.fragmentShader.indexOf('#include <clipping_planes_fragment>') >= 0) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n if (vRoofWorldY > uRoofCutY) discard;');
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          /void main\s*\(\s*\)\s*\{/,
          'void main() { if (vRoofWorldY > uRoofCutY) discard;');
      }
    };
    var prevKey = mat.customProgramCacheKey;
    mat.customProgramCacheKey = function () {
      return (prevKey ? prevKey.call(this) : '') + '|roofcut1';
    };
    mat.needsUpdate = true;
  }

  function matsOf(o) {
    if (!o || !o.material) return [];
    return Array.isArray(o.material) ? o.material : [o.material];
  }

  function scan() {
    scans++;
    var inner = window.__wotanCockpitInner;
    if (!inner || !inner.traverse) return;
    var shell = null;
    inner.traverse(function (o) {
      if (/INT_INTERIOR$/.test(o.name || '')) shell = o;
    });
    /* multi-prim vira Group INT_INTERIOR + meshes _1.._N no GLTFLoader */
    if (shell) shell.traverse(function (o) { if (o.isMesh) matsOf(o).forEach(patchMaterial); });
    /* teto exterior + vidro: sobe ate a raiz da cena */
    var root = inner, body = null;
    while (root.parent) root = root.parent;
    root.traverse(function (o) {
      if (o.isMesh && o.name === 'body_paint') body = o;
      if (o.isMesh && (o.name === 'body_paint' || o.name === 'glass'))
        matsOf(o).forEach(patchMaterial);
    });
    /* plano a partir do bbox world do shell (identity: y .2..1.31);
       sem shell (MW/S2000): bbox do body_paint, fracao 0.89 */
    var THREE = window.__THREE, ref = shell || body;
    if (THREE && THREE.Box3 && ref) {
      var box = new THREE.Box3().setFromObject(ref);
      if (isFinite(box.min.y) && isFinite(box.max.y) && box.max.y > box.min.y) {
        topY = box.max.y;
        cutY = box.min.y + (shell ? 0.90 : 0.89) * (box.max.y - box.min.y);
      }
    }
    lastInner = inner;
  }

  function frame() {
    var target = on ? 1 : 0;
    if (t !== target) {
      t += Math.sign(target - t) * Math.min(Math.abs(target - t), 0.06);
      if (cutY !== null && topY !== null)
        uniform.value = (topY + 0.35) + (cutY - (topY + 0.35)) * t;
      if (t === 0) uniform.value = 1e9;
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-cam]');
    if (!b) return;
    on = b.getAttribute('data-cam') === 'top';
    if (on) scan();
  }, true);

  setInterval(scan, 700);
  scan();
  requestAnimationFrame(frame);

  window.__wotanRoofCut = {
    state: function () {
      return { on: on, t: t, cutY: cutY, topY: topY,
               uniform: uniform.value, patched: patched, scans: scans };
    },
    set: function (v) { on = !!v; if (on) scan(); },
    scan: scan
  };
})();
