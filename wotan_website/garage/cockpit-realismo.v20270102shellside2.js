/* ps83mat1+shellside2 REALISMO (ps83c + classe SHELL) INTERIOR (ps83 + classes ACC; ver CLASSES) — material/luz do cockpit literal (MODPACKS/COCKPIT)
   Integração (serializada, garage+climate): carregar este arquivo antes do
   loader e, no traverse do literal, trocar o hack atual
     m.side=DoubleSide; if(m.map&&!m.emissiveMap){m.emissiveMap=m.map;m.emissive=0x555555}
   por
     window.__wotanCockpitRealismoApply(inner, THREE, { envMap: ensureEnv() });
   (ensureEnv = o cube-env de studio que o módulo de vidro/farol já cria;
    opcional — sem ele o patch funciona, só sem reflexo de ambiente.)
   Também aplicar no grupo de acessórios ACC quando montado (mesma chamada).

   Auditoria que motivou (ps83-realismo/AUDITORIA.md):
   - Textura real do mod ESTÁ no GLB (baseColorTexture INT_INTERIOR/SEATS/
     PLASTIC/DIALS/MIRROR...), mas roughness 0.85 uniforme, metallic 0,
     sem normal/roughnessMap, sem envMap.
   - Loader atual: emissiveMap=map com emissive 0x555555 (0.33) — pouco.
   - COLOR_0 (vertex color assado do jogo, escuro) multiplica o diffuse;
     emissive NÃO é multiplicado por vertex color no three — é a alavanca
     pra levantar a cabine sem lavar e sem luz nova por frame.
   - Vidro/insulfilm: alpha head-on 0.06–0.19 (glassangle3) — não é o
     culpado do preto; não mexer. cockpitlightfix1 (neutralizeCabin)
     preservado: ele pula meshes dentro de wotanGlassCabin e continua
     segurando o neon no interior fundido original.
   Custo: zero luz nova, zero passe novo; só propriedades de material
   (mesmos programas, emissiveMap já existia no loader atual). */
(function () {
  'use strict';
  if (window.__wotanCockpitRealismoApply) return;

  /* classe por nome do material/peça do mod -> tratamento.
     emissive = quanto da textura real aparece sem depender da luz da cena
     (legibilidade); diffuse = multiplicador da cor (vertex color escuro);
     rough/metal/env = resposta à luz do showroom (realismo, sem neon:
     diffuse moderado + roughness alto = point light verde não pinta). */
  /* ps83c: classes ACC — FACE/MARKS/DISPLAY/CLUSTER (gauge/stereo face),
     BRUSHED (metal escovado), LENS, LEATHER/SUEDE/CLOTH (volante; banco
     cai em SEAT pelo nome da peca). Nomes conferidos nos GLBs acc ps82 e
     ausentes dos 31 literais: comportamento do literal inalterado. */
  var CLASSES = [
    /* ps83mat1 SHELL: tris do shell/headliner splitados no GLB (material
       *_SHELL, mesma textura literal). Swatch literal claro/colorido
       (branco RX8, ciano PEUGOT, cinza LANCEREVO8, bege IS300) estourava
       com emissive 0.74 do INTERIOR; aqui cor literal sem amplificar. */
    { re: /_SHELL/i,                      emissive: 0.10, diffuse: 0.25, rough: 0.85, metal: 0.0, env: 0.15 },
    { re: /DIALS|POINTER|TEXT_MPH|TEXT_KMH|FACE|MARKS|DISPLAY|CLUSTER/i, emissive: 1.00, diffuse: 0.60, rough: 0.42, metal: 0.0, env: 0.35 },
    { re: /GPS|FILL_AUDIO|STEREO|AUDIO/i,    emissive: 0.85, diffuse: 0.60, rough: 0.38, metal: 0.1, env: 0.50 },
    { re: /MIRROR/i,                        emissive: 0.18, diffuse: 0.70, rough: 0.10, metal: 0.92, env: 1.60 },
    { re: /LENS/i,                          emissive: 0.35, diffuse: 0.60, rough: 0.15, metal: 0.0, env: 1.20 },
    { re: /ALUMINIUM|ALUMINUM|CHROME|BRUSHED/i, emissive: 0.35, diffuse: 0.65, rough: 0.34, metal: 0.85, env: 1.10 },
    { re: /SEAT/i,                          emissive: 0.78, diffuse: 0.62, rough: 0.78, metal: 0.0, env: 0.30 },
    { re: /STEERING|KNOB|BOOT|PEDAL|LEATHER|SUEDE|CLOTH/i, emissive: 0.75, diffuse: 0.62, rough: 0.62, metal: 0.05, env: 0.45 },
    { re: /MATS|CARPET/i,                   emissive: 0.58, diffuse: 0.60, rough: 0.96, metal: 0.0, env: 0.15 },
    { re: /BLACK_CAR/i,                     emissive: 0.50, diffuse: 0.35, rough: 0.80, metal: 0.0, env: 0.20 },
    { re: /PLASTIC|BLACK/i,                 emissive: 0.70, diffuse: 0.62, rough: 0.66, metal: 0.0, env: 0.40 },
    { re: /INTERIOR/i,                      emissive: 0.74, diffuse: 0.62, rough: 0.72, metal: 0.0, env: 0.35 },
  ];
  var FALLBACK = { emissive: 0.74, diffuse: 0.62, rough: 0.72, metal: 0.0, env: 0.35 };
  /* peça sem textura (tex_* do conversor): só vertex color. Emissive sem
     mapa = cor chapada; usa emissive cinza neutro baixo pra não virar
     bloco branco nem sumir no preto — a forma vem do diffuse/vertex. */
  var NO_MAP = { emissive: 0.22, diffuse: 0.80, rough: 0.70, metal: 0.0, env: 0.35 };

  function classify(name) {
    for (var i = 0; i < CLASSES.length; i++)
      if (CLASSES[i].re.test(name || '')) return CLASSES[i];
    return FALLBACK;
  }

  function applyToMaterial(m, meshName, THREE, envMap) {
    if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return false;
    if (m.userData && m.userData.wotanRealismo83) return false;
    var hasMap = !!m.map;
    var c = hasMap ? classify((m.name || '') + ' ' + (meshName || '')) : NO_MAP;
    /* shellside2: shell/headliner/pilar literal tem tris que passam da
       carroceria no para-brisas/coluna A; DoubleSide revelava o verso
       fora do carro (~100% carros, prints dono 2027-01-02). Shell e
       INT_INTERIOR voltam FrontSide (winding literal = vista de dentro;
       de fora o culling esconde). Demais pecas seguem DoubleSide. */
    var shellLike = /_SHELL|INT_INTERIOR|BLACK_FALLBACK/i.test((m.name || '') + ' ' + (meshName || ''));
    m.side = shellLike ? THREE.FrontSide : THREE.DoubleSide;
    if (hasMap) {
      if (m.map.colorSpace !== undefined && THREE.SRGBColorSpace)
        m.map.colorSpace = THREE.SRGBColorSpace;
      m.map.anisotropy = Math.max(m.map.anisotropy || 1, 8);
      m.emissiveMap = m.map;               /* textura real do mod, sem inventar */
      m.emissive = new THREE.Color(1, 1, 1);
      m.emissiveIntensity = c.emissive;
    } else {
      m.emissive = new THREE.Color(0.55, 0.57, 0.60);
      m.emissiveIntensity = c.emissive;
    }
    /* diffuse REDUZIDO: cockpitlightfix1 pula o literal (dentro de
       wotanGlassCabin), entao o point light neon do underglow pinta
       banco/dash de verde (provado no harness antes). A cor real da
       textura vai no emissive (unlit, imune ao neon e ao COLOR_0);
       diffuse baixo mantem so o sombreamento da luz do showroom. */
    if (m.color) m.color.setRGB(c.diffuse, c.diffuse, c.diffuse);
    m.roughness = c.rough;
    m.metalness = c.metal;
    if (envMap && !m.envMap) m.envMap = envMap;
    m.envMapIntensity = c.env;
    m.userData = m.userData || {};
    m.userData.wotanRealismo83 = true;
    m.needsUpdate = true;
    return true;
  }

  /* root = grupo do cockpit literal (wotanCockpitLiteral) ou dos ACC.
     Materiais compartilhados entre peças: clone por mesh quando o mesmo
     material aparece com classes diferentes (nome da peça decide). */
  window.__wotanCockpitRealismoApply = function (root, THREE, opts) {
    if (!root || !THREE) return { meshes: 0, materials: 0 };
    var envMap = opts && opts.envMap ? opts.envMap : null;
    var seen = new Map(); /* material -> classe aplicada */
    var meshes = 0, materials = 0;
    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      meshes++;
      var isArr = Array.isArray(o.material);
      var mats = (isArr ? o.material : [o.material]).slice();
      var changed = false;
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        if (!m) continue;
        var key = m.map ? classify((m.name || '') + ' ' + (o.name || '')) : NO_MAP;
        if (seen.has(m) && seen.get(m) !== key) {
          m = m.clone(); delete m.userData.wotanRealismo83;
          mats[i] = m; changed = true;
        }
        if (applyToMaterial(m, o.name, THREE, envMap)) materials++;
        seen.set(m, key);
      }
      if (changed) o.material = isArr ? mats : mats[0];
    });
    return { meshes: meshes, materials: materials };
  };
})();
