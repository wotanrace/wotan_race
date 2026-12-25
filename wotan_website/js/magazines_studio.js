(function () {
  'use strict';

  /* ==========================================================================
     1. INDEXEDDB MEDIA CACHE & ONLINE MEDIA SYNC
     ========================================================================== */
  const MEDIA_DB_NAME = 'wotan_mags_media_db_v2';
  const MEDIA_STORE = 'images';
  const STORAGE_ISSUES_CACHE_KEY = 'wotan_mags_online_cache_v3';
  const STORAGE_GEMINI_KEY_LOCAL = 'wotan_mags_admin_gemini_key_v1';

  const memoryMediaCache = {};
  const syncedOnlineMediaKeys = new Set();
  const pendingMediaFetchKeys = new Set();

  function openMediaDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      try {
        const req = window.indexedDB.open(MEDIA_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(MEDIA_STORE)) {
            db.createObjectStore(MEDIA_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function saveMediaToDB(key, dataUrl) {
    memoryMediaCache[key] = dataUrl;
    const db = await openMediaDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  async function deleteMediaFromDB(key) {
    delete memoryMediaCache[key];
    syncedOnlineMediaKeys.delete(key);
    const db = await openMediaDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  async function loadAllMediaFromDB() {
    const db = await openMediaDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(MEDIA_STORE, 'readonly');
        const store = tx.objectStore(MEDIA_STORE);
        const req = store.openCursor();
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (cursor) {
            memoryMediaCache[cursor.key] = cursor.value;
            cursor.continue();
          } else {
            resolve();
          }
        };
        req.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  /* ==========================================================================
     2. DEFAULT CRISP SQUARE QR CODE PNG GENERATOR
     ========================================================================== */
  let DEFAULT_QR_PNG_DARK_CACHE = '';
  let DEFAULT_QR_PNG_LIGHT_CACHE = '';

  function getDefaultQrPng(lightModules = false) {
    if (lightModules && DEFAULT_QR_PNG_LIGHT_CACHE) return DEFAULT_QR_PNG_LIGHT_CACHE;
    if (!lightModules && DEFAULT_QR_PNG_DARK_CACHE) return DEFAULT_QR_PNG_DARK_CACHE;
    const size = 256;
    const cells = 25;
    const pad = 2;
    const cellPx = Math.floor(size / (cells + pad * 2));
    const offset = Math.floor((size - cellPx * cells) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = lightModules ? '#f3f4f6' : '#09090d';

    const drawFinder = (gx, gy) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (border || center) {
            ctx.fillRect(offset + (gx + c) * cellPx, offset + (gy + r) * cellPx, cellPx, cellPx);
          }
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTL = r < 8 && c < 8;
        const inTR = r < 8 && c >= cells - 8;
        const inBL = r >= cells - 8 && c < 8;
        if (inTL || inTR || inBL) continue;
        const hash = (r * 37 + c * 17 + (r ^ c) * 13) % 11;
        if (hash < 5 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
          ctx.fillRect(offset + c * cellPx, offset + r * cellPx, cellPx, cellPx);
        }
      }
    }
    const out = canvas.toDataURL('image/png');
    if (lightModules) DEFAULT_QR_PNG_LIGHT_CACHE = out;
    else DEFAULT_QR_PNG_DARK_CACHE = out;
    return out;
  }

  /* ==========================================================================
     3. NANO BANANA PRESETS & 19 CATEGORIZED TEMPLATES
     ========================================================================== */
  const NANO_PRESETS = [
    {
      id: 'r34_rain',
      label: 'Skyline R34 Rain Noir',
      prompt: 'Cinematic high-contrast black and white rainy night urban street photography of a modified widebody Nissan Skyline GT-R R34 rear three-quarter view on wet reflective asphalt in Bayview city, stark monochrome noir shadows and raindrops, ONLY vivid sinister crimson red underglow neon and glowing red circular taillights reflecting intensely on the wet street, Need for Speed Underground 2 magazine cover aesthetic, ultra detailed, 8k, photorealistic, no text'
    },
    {
      id: '350z_alley',
      label: '350Z Bayview Alley',
      prompt: 'Cinematic high-contrast black and white rainy night urban street photography of a modified widebody Nissan 350Z tuned street racer parked in a dark Bayview industrial alley on wet reflective asphalt, dramatic monochrome noir lighting, ONLY vivid sinister crimson red underglow neon and glowing red LED taillights reflecting on the rain-slicked street, Need for Speed Underground 2 aesthetic, photorealistic, 8k, no text'
    },
    {
      id: 'rx7_drift',
      label: 'RX-7 Coal Harbor Drift',
      prompt: 'Cinematic high-contrast black and white night action photography of a widebody Mazda RX-7 FD3S Veilside drifting through rain in Coal Harbor docks, tire smoke and wet asphalt reflections, stark monochrome noir contrast, ONLY vivid sinister crimson red underglow neon and glowing red taillights cutting through the dark, Need for Speed Underground 2 street racing aesthetic, photorealistic, 8k, no text'
    },
    {
      id: 'evo8_tunnel',
      label: 'Evo VIII Underground Tunnel',
      prompt: 'Cinematic high-contrast black and white night photography of a widebody Mitsubishi Lancer Evolution VIII with carbon GT wing inside a dark wet concrete underground highway tunnel, dramatic monochrome noir lighting, ONLY vivid sinister crimson red underglow neon and glowing red brake lights reflecting on the wet road, Need for Speed Underground 2 aesthetic, photorealistic, 8k, no text'
    },
    {
      id: 'cockpit_red',
      label: 'Widebody Cockpit Red Gauge',
      prompt: 'Cinematic high-contrast black and white night interior photography of a JDM street racer cockpit looking through a rain-streaked windshield at neon city lights, stark monochrome noir shadows, ONLY glowing sinister crimson red boost gauges and red dashboard telemetry illumination, Need for Speed Underground 2 aesthetic, photorealistic, 8k, no text'
    }
  ];

  const COVER_TEMPLATES = [
    { id: 'cover-classic',   name: 'Capa Clássica Zine',   slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:8px;background:currentColor;opacity:.7;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.35;border-radius:2px;"></div><div style="height:8px;background:currentColor;opacity:.5;border-radius:2px;"></div></div>' },
    { id: 'cover-fullbleed', name: 'Full-Bleed Cinema',    slots: 1, wire: '<div style="width:100%;height:100%;background:currentColor;opacity:.45;border-radius:2px;position:relative;"><div style="position:absolute;top:3px;left:3px;right:3px;height:6px;background:rgba(255,255,255,.85);border-radius:2px;"></div><div style="position:absolute;bottom:3px;left:3px;right:3px;height:6px;background:rgba(255,255,255,.85);border-radius:2px;"></div></div>' },
    { id: 'cover-split-v',   name: 'Capa Split Vertical',  slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:58%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.2;border-radius:2px;border:1px solid currentColor;"></div></div>' },
    { id: 'cover-split-h',   name: 'Assimétrica 35/65',    slots: 1, wire: '<div style="width:100%;height:100%;display:flex;gap:2px;"><div style="width:36%;background:currentColor;opacity:.25;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.5;border-radius:2px;"></div></div>' },
    { id: 'cover-minimal',   name: 'Minimal Collector',    slots: 1, wire: '<div style="width:100%;height:100%;border:1px solid currentColor;padding:3px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border-radius:2px;"><div style="width:75%;height:5px;background:currentColor;opacity:.7;"></div><div style="width:80%;height:16px;background:currentColor;opacity:.4;"></div><div style="width:50%;height:4px;background:currentColor;opacity:.5;"></div></div>' },
    { id: 'cover-collage',   name: 'Street Collage (3)',   slots: 3, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:54%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2px;"><div style="background:currentColor;opacity:.35;border-radius:2px;"></div><div style="background:currentColor;opacity:.35;border-radius:2px;"></div></div></div>' }
  ];

  const CONTENT_TEMPLATES = [
    { id: 'content-hero-top',       name: 'Hero Topo + Matéria',  slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:58%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.2;border-radius:2px;"></div></div>' },
    { id: 'content-editorial-2col', name: 'Editorial 2 Colunas',  slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:38%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2px;"><div style="background:currentColor;opacity:.2;border-radius:2px;"></div><div style="background:currentColor;opacity:.2;border-radius:2px;"></div></div></div>' },
    { id: 'content-full-poster',    name: 'Poster Full-Bleed',    slots: 1, wire: '<div style="width:100%;height:100%;background:currentColor;opacity:.45;border-radius:2px;position:relative;"><div style="position:absolute;bottom:3px;left:3px;right:3px;height:8px;background:rgba(255,255,255,.8);border-radius:2px;"></div></div>' },
    { id: 'content-split-lr',       name: 'Split Foto / Texto',   slots: 1, wire: '<div style="width:100%;height:100%;display:flex;gap:2px;"><div style="width:58%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.2;border-radius:2px;"></div></div>' },
    { id: 'content-split-rl',       name: 'Split Texto / Foto',   slots: 1, wire: '<div style="width:100%;height:100%;display:flex;gap:2px;"><div style="width:42%;background:currentColor;opacity:.2;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.45;border-radius:2px;"></div></div>' },
    { id: 'content-duo-v',          name: 'Duo Vertical (2)',     slots: 2, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="flex:1;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.35;border-radius:2px;"></div></div>' },
    { id: 'content-bento-3',        name: 'Bento Grid (3)',       slots: 3, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:52%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2px;"><div style="background:currentColor;opacity:.35;border-radius:2px;"></div><div style="background:currentColor;opacity:.35;border-radius:2px;"></div></div></div>' },
    { id: 'content-mosaic-2x2',     name: 'Mosaico 2x2 (4)',      slots: 4, wire: '<div style="width:100%;height:100%;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:2px;"><div style="background:currentColor;opacity:.45;border-radius:2px;"></div><div style="background:currentColor;opacity:.35;border-radius:2px;"></div><div style="background:currentColor;opacity:.35;border-radius:2px;"></div><div style="background:currentColor;opacity:.45;border-radius:2px;"></div></div>' },
    { id: 'content-spec-dyno',      name: 'Ficha + Dyno',         slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:44%;background:currentColor;opacity:.45;border-radius:2px;"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px;height:10px;"><div style="background:currentColor;opacity:.35;border-radius:2px;"></div><div style="background:currentColor;opacity:.35;border-radius:2px;"></div></div><div style="flex:1;background:currentColor;opacity:.2;border-radius:2px;"></div></div>' },
    { id: 'content-quote-feature',  name: 'Entrevista & Citação', slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:10px;background:currentColor;opacity:.7;border-radius:2px;"></div><div style="flex:1;background:currentColor;opacity:.35;border-radius:2px;"></div><div style="height:8px;background:currentColor;opacity:.2;border-radius:2px;"></div></div>' }
  ];

  const BACK_TEMPLATES = [
    { id: 'back-classic', name: 'Contracapa Clássica', slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:2px;"><div style="height:5px;background:currentColor;opacity:.6;border-radius:2px;"></div><div style="height:14px;background:currentColor;opacity:.35;border-radius:2px;"></div><div style="height:6px;background:currentColor;opacity:.5;border-radius:2px;"></div></div>' },
    { id: 'back-poster',  name: 'Poster Full-Bleed',   slots: 1, wire: '<div style="width:100%;height:100%;background:currentColor;opacity:.45;border-radius:2px;position:relative;"><div style="position:absolute;bottom:3px;right:3px;width:14px;height:8px;background:rgba(255,255,255,.85);border-radius:2px;"></div></div>' },
    { id: 'back-credits', name: 'Créditos & Índice',   slots: 1, wire: '<div style="width:100%;height:100%;display:flex;flex-direction:column;gap:2px;"><div style="height:12px;background:currentColor;opacity:.4;border-radius:2px;"></div><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:2px;"><div style="background:currentColor;opacity:.2;border-radius:2px;"></div><div style="background:currentColor;opacity:.2;border-radius:2px;"></div></div></div>' }
  ];

  const ALL_TEMPLATES = [...COVER_TEMPLATES, ...CONTENT_TEMPLATES, ...BACK_TEMPLATES];

  function getTemplatesForRole(pageIndex, totalPages) {
    if (pageIndex === 0) return { role: 'cover', title: 'TEMPLATES DE CAPA (6 OPÇÕES)', badge: 'EXCLUSIVO CAPA', list: COVER_TEMPLATES };
    if (pageIndex === totalPages - 1) return { role: 'back', title: 'TEMPLATES DE CONTRACAPA (3 OPÇÕES)', badge: 'EXCLUSIVO CONTRACAPA', list: BACK_TEMPLATES };
    return { role: 'content', title: 'TEMPLATES DE CONTEÚDO (10 OPÇÕES)', badge: 'PÁGINA INTERNA', list: CONTENT_TEMPLATES };
  }

  function getTemplateMeta(layoutId) {
    return ALL_TEMPLATES.find(t => t.id === layoutId) || CONTENT_TEMPLATES[0];
  }

  function createSlot(presetIdx = 0, caption = '', defaultUrl = '', noirFilter = false) {
    const pr = NANO_PRESETS[presetIdx % NANO_PRESETS.length];
    return {
      prompt: pr.prompt,
      mediaKey: '',
      imageUrl: defaultUrl || '',
      fit: 'cover',
      focal: 'center',
      caption: caption || '',
      noirFilter: Boolean(noirFilter)
    };
  }

  function createPage(overrides) {
    const slots = overrides.slots || [
      createSlot(0, '', 'assets/mag_bayview.jpg', false),
      createSlot(1, '', 'assets/mag_mw.jpg', false),
      createSlot(2, '', 'assets/mag_classic.jpg', false),
      createSlot(3, '', 'assets/header_league2027.jpg', false)
    ];
    while (slots.length < 4) slots.push(createSlot(slots.length, '', '', false));
    return {
      layout: 'content-hero-top',
      ratio: 56,
      gap: 'normal',
      theme: 'dark',
      kicker: 'STREET ZINE',
      title: 'TÍTULO DA PÁGINA',
      subtitle: 'Subtítulo editorial',
      body: 'Conteúdo editorial configurável no Studio CMS.',
      quote: '',
      footer: 'WOTAN STREET ZINE',
      showStats: false,
      stats: [
        { label: 'POTÊNCIA', value: '684 HP' },
        { label: '0-100', value: '2.7s' },
        { label: 'VEL. MÁX', value: '344 KM/H' },
        { label: 'VISUAL', value: '10.0★' }
      ],
      badge: '10.0★',
      headlines: '',
      socials: '@wotan_race • BVTV Live',
      credits: 'Wotan Press HQ • Bayview 2027',
      ...overrides,
      slots
    };
  }

  /* ==========================================================================
     4. DEFAULT ONLINE ISSUES (PRESERVING mag-001..mag-003 IDS + REAL ASSETS)
     ========================================================================== */
  function getDefaultIssues() {
    return [
      {
        id: 'mag-001',
        num: '#01',
        status: 'FEATURED',
        title: 'BAYVIEW MIDNIGHT',
        subtitle: 'Skyline R34 • Street Zine Noir',
        accent: '#e6192e',
        tag: 'NFSU2 NOIR EDITION',
        date: '2027',
        qr: { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG', mediaKey: '', dataUrl: '' },
        numbering: { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false },
        pages: [
          createPage({
            layout: 'cover-fullbleed', kicker: 'WOTAN RACE // STREET ZINE', title: 'BAYVIEW MIDNIGHT',
            subtitle: 'SKYLINE GT-R R34 // RED NEON UNDERGLOW',
            badge: '10.0★',
            headlines: 'RB26DETT 684 HP NOIR TELEMETRY\nCHUVA EM COAL HARBOR\nGOAT CUP BAYVIEW OFFICIAL',
            footer: 'NFSU2 SPECIAL',
            slots: [createSlot(0, '', 'assets/mag_bayview.jpg', false)]
          }),
          createPage({
            layout: 'content-editorial-2col', ratio: 42, kicker: 'EDITORIAL 2 COLUNAS', title: 'SOMBRAS DE BAYVIEW',
            subtitle: '03:14 AM — Asfalto molhado e neon vermelho sangue',
            body: 'Quando a chuva cai sobre Coal Harbor, só o reflexo vermelho sob o chassi revela quem lidera o GOAT Cup.\n\nOs pilotos da Wotan Race ajustam a pressão dos pneus e o balanço de freio para manter o carro estável a mais de 330 km/h nos túneis.',
            quote: 'A noite não perdoa erros de traçado.',
            footer: 'BAYVIEW STORY',
            slots: [createSlot(0, 'R34 Widebody', 'assets/header_bayview.jpg', true)]
          }),
          createPage({
            layout: 'content-spec-dyno', ratio: 46, kicker: 'FICHA TÉCNICA + DYNO', title: 'TELEMETRIA STAGE 3',
            subtitle: 'Curva de potência RB26DETT',
            body: 'Mapa de combustível otimizado acima de 6.000 RPM garante entrega explosiva de turbo na saída dos túneis.',
            quote: 'Sem lag, sem piedade no asfalto molhado.',
            showStats: true,
            stats: [{ label: 'PEAK HP', value: '684 WHP' }, { label: 'TORQUE', value: '740 NM' }, { label: 'NITRO', value: '+150 HP' }, { label: 'FINAL DRIVE', value: '3.85' }],
            footer: 'DYNO LAB',
            slots: [createSlot(4, 'Cockpit Telemetry', 'assets/dvd_bayview.jpg', true)]
          }),
          createPage({
            layout: 'content-bento-3', ratio: 54, kicker: 'BENTO GRID (3 SLOTS)', title: 'GARAGEM CLANDESTINA',
            subtitle: 'Três máquinas preparadas para a eliminatória',
            body: 'Skyline R34, 350Z Widebody e RX-7 FD3S reunidos no subsolo antes da largada.',
            footer: 'BENTO GALLERY',
            slots: [
              createSlot(0, '01. R34 GT-R', 'assets/mag_bayview.jpg', false),
              createSlot(1, '02. 350Z DRIFT', 'assets/mag_mw.jpg', false),
              createSlot(2, '03. RX-7 13B', 'assets/mag_classic.jpg', false)
            ]
          }),
          createPage({
            layout: 'content-split-lr', ratio: 60, kicker: 'SPLIT FOTO / TEXTO', title: 'PRECISÃO AWD',
            subtitle: 'Lancer Evo VIII no Street X',
            body: 'Tração integral calibrada em 45/55 com suspensão rígida para atacar cada grampo de Jackson Heights sem perder tração.',
            showStats: true,
            stats: [{ label: 'BOOST', value: '25.4 PSI' }, { label: '0-100', value: '2.6s' }, { label: 'PESO', value: '1240 KG' }, { label: 'GRIP', value: '99%' }],
            footer: 'STREET X',
            slots: [createSlot(3, 'Evo VIII Noir', 'assets/header_mw.jpg', true)]
          }),
          createPage({
            layout: 'content-quote-feature', ratio: 48, kicker: 'ENTREVISTA & CITAÇÃO', title: 'KAZE_R34',
            subtitle: 'Campeão invicto de Coal Harbor',
            quote: 'Se você tirar o pé na curva do cais, já perdeu a bateria.',
            body: 'Em entrevista exclusiva à Wotan Street Zine, o piloto revela como acertou a relação de marchas para vencer por 0.04s.',
            footer: 'ENTREVISTA',
            slots: [createSlot(1, 'Bayview Alley', 'assets/dvd_classic.jpg', true)]
          }),
          createPage({
            layout: 'content-mosaic-2x2', kicker: 'MOSAICO 2X2 (4 SLOTS)', title: 'QUARTETO DE BAYVIEW',
            subtitle: 'Os 4 carros mais temidos da temporada 2027',
            body: 'Cada slot editável pelo Admin no Studio CMS via Nano Banana IA ou upload direto.',
            footer: 'ENSAIO 2X2',
            slots: [
              createSlot(0, 'R34 GT-R', 'assets/mag_bayview.jpg', false),
              createSlot(1, '350Z SPEC', 'assets/mag_mw.jpg', false),
              createSlot(2, 'RX-7 13B', 'assets/mag_classic.jpg', false),
              createSlot(3, 'EVO VIII', 'assets/header_league2027.jpg', false)
            ]
          }),
          createPage({
            layout: 'back-classic', kicker: 'BACK COVER', title: 'WOTAN RACE // NOIR',
            subtitle: 'Clandestine Street Series 2027',
            body: 'Aponte a câmera para o QR Code e acesse o portal oficial de campeonatos Wotan Race.',
            socials: '@wotan_race • Twitch BVTV • wotanrace.org',
            credits: 'Wotan Press HQ • Issue #01 • 2027',
            footer: 'CONTRACAPA',
            slots: [createSlot(0, '', 'assets/mag_bayview.jpg', true)]
          })
        ]
      },
      {
        id: 'mag-002',
        num: '#02',
        status: 'EDITION #02',
        title: "RACHEL'S LEGACY",
        subtitle: 'Rockport & Widebody • Numeração Superior',
        accent: '#ff2438',
        tag: 'WIDEBODY SPECIAL',
        date: '2027',
        qr: { showOnCover: true, showOnBack: true, style: 'dark', size: 68, label: 'WOTANRACE.ORG/#02', mediaKey: '', dataUrl: '' },
        numbering: { position: 'top', format: 'fraction', align: 'outer', showInternal: true, showCovers: false },
        pages: [
          createPage({
            layout: 'cover-classic', kicker: 'WOTAN RACE // ISSUE #02', title: "RACHEL'S LEGACY",
            subtitle: 'NISSAN 350Z WIDEBODY // NOIR RED NEON',
            badge: 'WIDEBODY',
            headlines: 'CAPA CLÁSSICA COM QR CODE PNG\nNUMERAÇÃO NO TOPO DA PÁGINA',
            footer: '350Z SPECIAL',
            slots: [createSlot(1, '', 'assets/mag_mw.jpg', false)]
          }),
          createPage({
            layout: 'content-full-poster', kicker: 'POSTER FULL-BLEED', title: 'WIDEBODY NOIR',
            subtitle: 'O 350Z mais icônico de Bayview em alto contraste',
            body: 'Kit aerodinâmico alargado, rodas deep-dish e neon vermelho rasgando a madrugada.',
            footer: 'POSTER',
            slots: [createSlot(1, '', 'assets/header_mw.jpg', true)]
          }),
          createPage({
            layout: 'content-duo-v', ratio: 50, kicker: 'DUO VERTICAL (2 SLOTS)', title: 'DUELO DE TRASEIRA',
            subtitle: '350Z vs RX-7 na descida de Jackson Heights',
            body: 'Dois ícones RWD cara a cara no limite do ângulo de esterço.',
            footer: 'DUO VERTICAL',
            slots: [
              createSlot(1, 'NISSAN 350Z — 58° ANGLE', 'assets/dvd_mw.jpg', false),
              createSlot(2, 'MAZDA RX-7 — 13B ROTARY', 'assets/mag_classic.jpg', false)
            ]
          }),
          createPage({
            layout: 'back-poster', kicker: 'BACK POSTER', title: "RACHEL'S LEGACY",
            subtitle: 'Wotan Race // Street Zine #02',
            socials: '@wotan_race',
            credits: 'Wotan Press HQ',
            footer: 'CONTRACAPA',
            slots: [createSlot(1, '', 'assets/mag_mw.jpg', true)]
          })
        ]
      },
      {
        id: 'mag-003',
        num: '#03',
        status: 'COLLECTOR',
        title: 'COAL HARBOR ROTARY',
        subtitle: 'RX-7 FD3S • Capa Collage • Drift',
        accent: '#e6192e',
        tag: 'ROTARY EDITION',
        date: '2027',
        qr: { showOnCover: true, showOnBack: true, style: 'white', size: 66, label: 'SCAN // DRIFT HQ', mediaKey: '', dataUrl: '' },
        numbering: { position: 'bottom', format: 'simple', align: 'outer', showInternal: true, showCovers: false },
        pages: [
          createPage({
            layout: 'cover-collage', kicker: 'WOTAN RACE // DRIFT ZINE', title: 'COAL HARBOR ROTARY',
            subtitle: 'MAZDA RX-7 FD3S // 13B ROTARY ASSAULT',
            badge: 'DRIFT',
            headlines: 'CAPA STREET COLLAGE COM 3 FOTOS\nROTAÇÃO 9.500 RPM EM BAYVIEW',
            footer: 'ISSUE #03',
            slots: [
              createSlot(2, 'RX-7 FD3S', 'assets/mag_classic.jpg', false),
              createSlot(4, 'COCKPIT', 'assets/dvd_classic.jpg', false),
              createSlot(1, 'COAL HARBOR', 'assets/header_bayview.jpg', false)
            ]
          }),
          createPage({
            layout: 'content-hero-top', ratio: 56, kicker: 'ROTARY SPECIAL', title: '13B-REW NO LIMITE',
            subtitle: 'Sinfonia rotativa nos viadutos do porto',
            body: 'Leveza extrema e distribuição de peso 50/50 fazem do RX-7 a arma definitiva para drift técnico.',
            showStats: true,
            stats: [{ label: 'REDLINE', value: '9.500 RPM' }, { label: 'PESO', value: '1180 KG' }],
            footer: 'ROTARY',
            slots: [createSlot(2, 'RX-7 Noir', 'assets/dvd_classic.jpg', true)]
          }),
          createPage({
            layout: 'content-split-rl', ratio: 40, theme: 'paper', kicker: 'PAPEL CLARO // SPLIT', title: 'ESTÉTICA DE REVISTA IMPRESSA',
            subtitle: 'Template Split Texto/Foto no tema Papel Claro',
            body: 'Qualquer página pode alternar entre Dark Zine, Noir Contraste e Papel Claro pelo Studio CMS.',
            showStats: true,
            stats: [{ label: 'ÂNGULO', value: '58° MAX' }, { label: 'DIFF', value: '85%' }],
            footer: 'EDITORIAL',
            slots: [createSlot(2, 'RX-7 Drift', 'assets/mag_classic.jpg', false)]
          }),
          createPage({
            layout: 'back-credits', kicker: 'CRÉDITOS & ÍNDICE', title: 'EXPEDIENTE #03',
            subtitle: 'Wotan Race Street Zine',
            headlines: 'CAPA: RX-7 FD3S NOIR\nPÁG 02: 13B-REW NO LIMITE\nPÁG 03: ESTÉTICA IMPRESSA',
            body: 'Produzido pela comunidade Wotan Race para pilotos da série clandestina.',
            socials: '@wotan_race • wotanrace.org',
            credits: 'Direção: Wotan HQ • Arte: Nano Banana IA',
            footer: 'CRÉDITOS',
            slots: [createSlot(2, '', 'assets/mag_classic.jpg', true)]
          })
        ]
      }
    ];
  }

  function normalizeIssue(iss) {
    if (!iss || typeof iss !== 'object') return null;
    if (!iss.numbering) {
      iss.numbering = { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false };
    }
    if (!iss.qr) {
      iss.qr = { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG', mediaKey: '', dataUrl: '' };
    }
    if (!Array.isArray(iss.pages) || !iss.pages.length) {
      iss.pages = getDefaultIssues()[0].pages;
    }
    return iss;
  }

  /* ==========================================================================
     5. SHARED STUDIO CONTROLLER (GALLERY + 3D READER + OWNER-ONLY ADMIN)
     ========================================================================== */
  function createStudioInstance(ctx, options) {
    const opts = options || {};
    const {
      vaultState, getRootPrefix, getApiUrl, escapeHtml,
      renderNav, renderFooter, renderHeaderAuthSlot, onAuthChange,
      isOwnerAdmin, getDisplayNick, saveStoredSession, requireAuthenticatedUser,
      renderEloBadge, renderItemTags, formatRelativeTime, apiPostAction,
      openAuthModal, openNicknameModal
    } = ctx;

    const root = getRootPrefix();
    const generatingKeys = new Set();

    const state = {
      embeddedAdmin: Boolean(opts.embeddedAdmin),
      viewMode: opts.initialMode || 'gallery', // 'gallery' | 'reader' | 'admin'
      issues: loadLocalIssueCache(),
      issueIndex: 0,
      adminPageIndex: 0,
      adminPreviewMode: 'single',
      isMobile: window.innerWidth <= 960,
      desktopSheet: 0,
      mobilePage: 0,
      isAnimatingMobile: false,
      zoom: 100,
      panX: 0,
      panY: 0,
      handMode: true,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      commentFilter: 'all',
      communityByIssue: {},
      cardStatsById: {},
      syncState: 'PRONTO', // 'PRONTO' | 'SALVANDO...' | 'SALVO ONLINE' | 'PENDENTE'
      onlineLoaded: false,
      hasServerGeminiKey: Boolean(vaultState && vaultState.hasGeminiKey)
    };

    let hostEl = null;
    let toastTimer = null;
    let cloudSyncTimer = null;
    let saveInFlight = Promise.resolve();
    let confirmCallback = null;

    function loadLocalIssueCache() {
      try {
        const raw = localStorage.getItem(STORAGE_ISSUES_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map(normalizeIssue).filter(Boolean);
          }
        }
      } catch (e) {}
      return getDefaultIssues();
    }

    function saveLocalIssueCache() {
      try {
        localStorage.setItem(STORAGE_ISSUES_CACHE_KEY, JSON.stringify(state.issues));
      } catch (e) {}
    }

    function isAdminAllowed() {
      return Boolean(isOwnerAdmin && isOwnerAdmin(vaultState.user));
    }

    function getCurrentIssue() {
      if (!state.issues.length) state.issues = getDefaultIssues();
      if (state.issueIndex >= state.issues.length) state.issueIndex = 0;
      return state.issues[state.issueIndex];
    }

    function resolveImagePath(raw) {
      const s = String(raw || '').trim();
      if (!s) return '';
      if (/^(https?:|data:|blob:|\/|\.\.\/)/i.test(s)) return s;
      return root + s;
    }

    function getSlotImageSrc(slot) {
      if (!slot) return '';
      if (slot.mediaKey && memoryMediaCache[slot.mediaKey]) return memoryMediaCache[slot.mediaKey];
      if (slot.imageUrl && slot.imageUrl.trim()) return resolveImagePath(slot.imageUrl);
      return '';
    }

    function getIssueQrImageSrc(issue) {
      const qr = issue.qr || {};
      if (qr.mediaKey && memoryMediaCache[qr.mediaKey]) return memoryMediaCache[qr.mediaKey];
      if (qr.dataUrl && qr.dataUrl.startsWith('data:image')) return qr.dataUrl;
      const st = qr.style || 'white';
      return getDefaultQrPng(st === 'dark' || st === 'transparent');
    }

    function showToast(msg) {
      let box = document.getElementById('magStudioToast');
      if (!box) {
        document.body.insertAdjacentHTML('beforeend', `<div id="magStudioToast" class="mag-toast"><span style="width:8px;height:8px;border-radius:9999px;background:#ff2438;"></span><span id="magStudioToastMsg"></span></div>`);
        box = document.getElementById('magStudioToast');
      }
      const msgEl = document.getElementById('magStudioToastMsg');
      if (msgEl) msgEl.textContent = String(msg || '');
      box.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => box.classList.remove('show'), 2800);
    }

    function setSyncBadge(statusText, colorHex) {
      state.syncState = statusText;
      const badge = document.getElementById('magSaveStatusBadge');
      if (badge) {
        badge.style.color = colorHex || '#34d399';
        badge.innerHTML = `<span style="width:6px;height:6px;border-radius:9999px;background:${colorHex || '#34d399'};"></span><span>${escapeHtml(statusText)}</span>`;
      }
    }

    /* ----------------------------------------------------------------------
       ONLINE GOOGLE SHEETS SYNC (MAGAZINES + MEDIA + COMMENTS)
       ---------------------------------------------------------------------- */
    function collectMediaKeysFromIssues(issues) {
      const keys = [];
      const seen = new Set();
      (issues || []).forEach(iss => {
        if (iss && iss.qr && iss.qr.mediaKey && !seen.has(iss.qr.mediaKey)) {
          seen.add(iss.qr.mediaKey);
          keys.push(iss.qr.mediaKey);
        }
        (iss && iss.pages || []).forEach(pg => {
          (pg && pg.slots || []).forEach(sl => {
            if (sl && sl.mediaKey && !seen.has(sl.mediaKey)) {
              seen.add(sl.mediaKey);
              keys.push(sl.mediaKey);
            }
          });
        });
      });
      return keys;
    }

    async function hydrateMissingMediaOnline(issues) {
      const apiUrl = getApiUrl();
      if (!apiUrl) return;
      const allKeys = collectMediaKeysFromIssues(issues);
      const missing = allKeys.filter(k => !memoryMediaCache[k] && !pendingMediaFetchKeys.has(k));
      if (!missing.length) return;

      missing.forEach(k => pendingMediaFetchKeys.add(k));
      const BATCH = 4;
      let loadedAny = false;

      for (let i = 0; i < missing.length; i += BATCH) {
        const chunk = missing.slice(i, i + BATCH);
        try {
          const res = await fetch(apiUrl + '?action=magazineMedia&keys=' + encodeURIComponent(chunk.join(',')));
          const data = await res.json();
          if (data && data.ok && data.media) {
            for (const k of Object.keys(data.media)) {
              if (data.media[k]) {
                await saveMediaToDB(k, data.media[k]);
                syncedOnlineMediaKeys.add(k);
                loadedAny = true;
              }
            }
          }
        } catch (e) {}
        chunk.forEach(k => pendingMediaFetchKeys.delete(k));
      }

      if (loadedAny) refreshCurrentView();
    }

    async function fetchMagazinesOnline() {
      const apiUrl = getApiUrl();
      if (!apiUrl) return;
      try {
        const res = await fetch(apiUrl + '?action=magazines');
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.issues) && data.seeded && data.issues.length > 0) {
          const curId = getCurrentIssue()?.id;
          state.issues = data.issues.map(normalizeIssue).filter(Boolean);
          if (curId) {
            const idx = state.issues.findIndex(i => i.id === curId);
            state.issueIndex = idx >= 0 ? idx : 0;
          }
          saveLocalIssueCache();
          state.onlineLoaded = true;
          refreshCurrentView();
          hydrateMissingMediaOnline(state.issues);
        } else {
          state.onlineLoaded = true;
        }
      } catch (e) {}
    }

    async function fetchGalleryCardStats() {
      const apiUrl = getApiUrl();
      const targetList = state.issues.map(i => i.id).filter(Boolean);
      if (!apiUrl || !targetList.length) return;
      try {
        const res = await fetch(apiUrl + '?action=communityStats&targets=' + encodeURIComponent(targetList.join(',')));
        const data = await res.json();
        if (data && data.ok && data.stats) {
          state.cardStatsById = { ...state.cardStatsById, ...data.stats };
          targetList.forEach(id => {
            const el = document.querySelector(`[data-mag-stats-for="${id}"]`);
            const st = state.cardStatsById[id];
            if (el && st) {
              const likes = Number(st.likes || 0);
              const comms = Number(st.comments || 0);
              el.textContent = `♥ ${likes} • ${comms} ${comms === 1 ? 'COMMENT' : 'COMMENTS'}`;
            }
          });
        }
      } catch (e) {}
    }

    async function uploadSingleMediaOnline(mediaKey, dataUrl) {
      if (!isAdminAllowed() || !mediaKey || !dataUrl) return false;
      try {
        setSyncBadge('ENVIANDO IMAGEM...', '#fbbf24');
        const res = await apiPostAction({
          action: 'saveMagazineMedia',
          sessionToken: vaultState.sessionToken,
          mediaKey,
          dataUrl
        });
        if (res && res.ok) {
          syncedOnlineMediaKeys.add(mediaKey);
          setSyncBadge('SALVO ONLINE', '#34d399');
          return true;
        }
      } catch (e) {}
      setSyncBadge('ERRO MÍDIA', '#ff2438');
      return false;
    }

    function queueCloudSync(immediate = false) {
      saveLocalIssueCache();
      if (!isAdminAllowed()) return;
      setSyncBadge('PENDENTE SYNC...', '#fbbf24');
      clearTimeout(cloudSyncTimer);
      const delay = immediate ? 30 : 1400;
      cloudSyncTimer = setTimeout(() => {
        saveInFlight = saveInFlight.then(() => pushMagazinesOnline());
      }, delay);
    }

    async function pushMagazinesOnline(showNotify = false) {
      if (!isAdminAllowed()) return false;
      clearTimeout(cloudSyncTimer);
      setSyncBadge('SALVANDO ONLINE...', '#fbbf24');
      try {
        // Upload any un-synced local media keys one-by-one cleanly first
        const keys = collectMediaKeysFromIssues(state.issues);
        for (const k of keys) {
          if (!syncedOnlineMediaKeys.has(k) && memoryMediaCache[k]) {
            await apiPostAction({
              action: 'saveMagazineMedia',
              sessionToken: vaultState.sessionToken,
              mediaKey: k,
              dataUrl: memoryMediaCache[k]
            });
            syncedOnlineMediaKeys.add(k);
          }
        }

        const res = await apiPostAction({
          action: 'saveMagazines',
          sessionToken: vaultState.sessionToken,
          issues: state.issues
        });
        if (!res || !res.ok) {
          setSyncBadge('ERRO SYNC', '#ff2438');
          if (showNotify) showToast((res && res.error) || 'Falha ao salvar no Google Sheets (atualize Code.gs).');
          return false;
        }
        setSyncBadge('SALVO ONLINE', '#34d399');
        if (showNotify) showToast('Magazines publicadas online no Google Sheets!');
        return true;
      } catch (err) {
        setSyncBadge('ERRO REDE', '#ff2438');
        if (showNotify) showToast('Erro de rede ao salvar magazines online.');
        return false;
      }
    }

    /* ----------------------------------------------------------------------
       NANO BANANA IA GENERATION (VIA ADMIN-GATED APPS SCRIPT PROXY)
       ---------------------------------------------------------------------- */
    function getSlotKey(issueId, pageIndex, slotIndex) {
      return `${issueId}__p${pageIndex}__s${slotIndex}`;
    }

    function compressDataUrlToJpeg(dataUrl, maxDim = 960, quality = 0.82) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
            else { w = Math.round(w * (maxDim / h)); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      });
    }

    async function generateSlotWithNanoBanana(issueIdx, pageIdx, slotIdx, customPrompt = null) {
      if (!isAdminAllowed()) {
        showToast('Apenas o Admin autenticado pode gerar imagens.');
        return;
      }
      const issue = state.issues[issueIdx];
      if (!issue || !issue.pages[pageIdx]) return;
      const slot = issue.pages[pageIdx].slots[slotIdx];
      if (!slot) return;

      const genKey = getSlotKey(issue.id, pageIdx, slotIdx);
      if (generatingKeys.has(genKey)) return;

      const prompt = (customPrompt || slot.prompt || NANO_PRESETS[0].prompt).trim();
      slot.prompt = prompt;
      generatingKeys.add(genKey);
      refreshAdminPanels();

      try {
        const savedKey = localStorage.getItem(STORAGE_GEMINI_KEY_LOCAL) || '';
        const res = await apiPostAction({
          action: 'generateMagazineImage',
          sessionToken: vaultState.sessionToken,
          prompt,
          aspectRatio: '3:4',
          apiKey: savedKey
        });

        if (!res || !res.ok) {
          if (res && res.apiKeyRequired) {
            openGeminiKeyModal(() => generateSlotWithNanoBanana(issueIdx, pageIdx, slotIdx, prompt));
            showToast('Configure sua Gemini API Key para usar o Nano Banana.');
          } else {
            showToast((res && res.error) || 'Nano Banana indisponível no momento.');
          }
          return;
        }

        const compressed = await compressDataUrlToJpeg(res.dataUrl, 960, 0.82);
        const mediaKey = `nano_${issue.id}_p${pageIdx}_s${slotIdx}_${Date.now()}`;
        await saveMediaToDB(mediaKey, compressed);
        slot.mediaKey = mediaKey;
        slot.imageUrl = '';
        saveLocalIssueCache();
        await uploadSingleMediaOnline(mediaKey, compressed);
        queueCloudSync(true);
        showToast(`Imagem gerada via Nano Banana (${res.modelUsed || 'IA'}) e salva online!`);
      } catch (err) {
        showToast('Erro de rede ao chamar Nano Banana.');
      } finally {
        generatingKeys.delete(genKey);
        refreshAdminPanels();
      }
    }

    async function generateAllIssueCovers() {
      if (!isAdminAllowed()) return;
      const btn = document.getElementById('btnGenAllCoversTop');
      if (btn) { btn.disabled = true; btn.textContent = '⚡ Gerando Capas...'; }
      showToast('Gerando capas de todas as edições via Nano Banana...');
      for (let i = 0; i < state.issues.length; i++) {
        await generateSlotWithNanoBanana(i, 0, 0);
      }
      if (btn) { btn.disabled = false; btn.textContent = '⚡ Gerar Capas de Todas as Edições'; }
      showToast('Processamento de capas concluído!');
    }

    /* ----------------------------------------------------------------------
       6. RENDERERS: QR CODE, PAGE NUMBERING, SLOTS & 19 TEMPLATES
       ---------------------------------------------------------------------- */
    function renderQrCodeBlockHTML(issue, role) {
      const qr = issue.qr || { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG' };
      if (role === 'cover' && !qr.showOnCover) return '';
      if (role === 'back' && !qr.showOnBack) return '';

      const src = getIssueQrImageSrc(issue);
      const size = Math.max(48, Math.min(120, Number(qr.size || 68)));
      const accent = issue.accent || '#e6192e';
      const style = qr.style || 'white';

      let boxStyle = 'padding:2px;background:transparent;';
      let lblColor = '#ffffff';
      if (style === 'white') {
        boxStyle = 'padding:5px;border-radius:6px;background:#ffffff;box-shadow:0 8px 20px rgba(0,0,0,0.45);';
        lblColor = '#111116';
      } else if (style === 'dark') {
        boxStyle = `padding:5px;border-radius:6px;background:rgba(9,9,13,0.92);border:1px solid ${accent}aa;box-shadow:0 8px 20px rgba(0,0,0,0.55);`;
        lblColor = '#e5e7eb';
      }

      return `
        <div style="display:inline-flex;flex-direction:column;align-items:center;flex-shrink:0;${boxStyle}">
          <img src="${src}" alt="QR Code" style="width:${size}px;height:${size}px;object-fit:contain;display:block;" />
          ${qr.label ? `<span class="font-orbitron" style="font-weight:700;font-size:6.5px;letter-spacing:0.06em;text-transform:uppercase;margin-top:3px;line-height:1;text-align:center;max-width:112px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${lblColor};">${escapeHtml(qr.label)}</span>` : ''}
        </div>`;
    }

    function renderPageNumberingBar(issue, pageIndex, totalPages, isPaper, isOverlay = false) {
      const cfgNum = issue.numbering || { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false };
      const isCoverOrBack = pageIndex === 0 || pageIndex === totalPages - 1;
      if (isCoverOrBack && !cfgNum.showCovers) return '';
      if (!isCoverOrBack && !cfgNum.showInternal) return '';

      const pStr = String(pageIndex + 1).padStart(2, '0');
      const tStr = String(totalPages).padStart(2, '0');
      const sideLabel = pageIndex === 0 ? 'CAPA' : pageIndex === totalPages - 1 ? 'CONTRACAPA' : (pageIndex % 2 === 1 ? 'LADO A' : 'LADO B');

      let numText = pStr;
      if (cfgNum.format === 'fraction') numText = `${pStr} / ${tStr}`;
      else if (cfgNum.format === 'editorial') numText = `PÁG. ${pStr} / ${tStr} • WOTAN RACE`;

      let justify = 'center';
      if (cfgNum.align !== 'center') {
        if (pageIndex === 0) justify = 'flex-end';
        else if (pageIndex === totalPages - 1) justify = 'flex-start';
        else justify = (pageIndex % 2 === 1) ? 'flex-start' : 'flex-end';
      }

      const borderCol = isPaper ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.16)';
      const posStyle = isOverlay
        ? 'padding:5px 12px;background:rgba(0,0,0,0.58);backdrop-filter:blur(2px);'
        : (cfgNum.position === 'top'
            ? `border-bottom:1px solid ${borderCol};padding-bottom:4px;margin-bottom:4px;`
            : `border-top:1px solid ${borderCol};padding-top:4px;margin-top:4px;`);
      const textCol = isOverlay ? '#ffffff' : (isPaper ? '#1f2937' : '#e5e7eb');
      const accent = issue.accent || '#e6192e';

      return `
        <div style="display:flex;align-items:center;justify-content:${justify};flex-shrink:0;z-index:20;${posStyle}">
          <div class="font-orbitron" style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:8.5px;letter-spacing:0.06em;color:${textCol};">
            <span style="width:6px;height:6px;border-radius:9999px;background:${accent};"></span>
            <span>${numText}</span>
            ${cfgNum.format === 'editorial' ? '' : `<span class="font-rajdhani" style="font-size:8.5px;opacity:0.65;">(${sideLabel})</span>`}
          </div>
        </div>`;
    }

    function renderSlotFigure(issue, pageIndex, slotIndex, slot, boxStyle = '', isBackground = false, allowAdminControls = false) {
      const src = getSlotImageSrc(slot);
      const genKey = getSlotKey(issue.id, pageIndex, slotIndex);
      const isGenerating = generatingKeys.has(genKey);
      const issueIdx = state.issues.findIndex(i => i.id === issue.id);

      const fitClass = slot.fit === 'contain' ? 'mag-slot-img-contain' : 'mag-slot-img-cover';
      const objPos = slot.focal || 'center';
      const noirClass = slot.noirFilter ? 'noir-filter-img' : '';

      if (isGenerating) {
        return `
          <div class="nano-shimmer" style="${isBackground ? 'position:absolute;inset:0;' : 'position:relative;overflow:hidden;border-radius:3px;border:1px solid rgba(230,25,46,0.5);' + boxStyle}display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;text-align:center;">
            <div style="font-family:'Orbitron',sans-serif;font-weight:700;font-size:9px;letter-spacing:0.1em;color:#fff;text-transform:uppercase;">GERANDO VIA NANO BANANA...</div>
            <div style="font-family:'Rajdhani',sans-serif;font-size:9px;color:#ff2438;text-transform:uppercase;margin-top:2px;">NOIR P&amp;B + NEON VERMELHO</div>
          </div>`;
      }

      if (!src) {
        const innerBtn = (allowAdminControls && isAdminAllowed())
          ? `<button type="button" data-nano-quick="${issueIdx}:${pageIndex}:${slotIndex}" style="padding:4px 10px;border-radius:9999px;border:0;background:#e6192e;color:#fff;font-family:'Orbitron',sans-serif;font-weight:700;font-size:8.5px;letter-spacing:0.06em;text-transform:uppercase;cursor:pointer;">⚡ GERAR IMAGEM</button>`
          : `<div style="font-family:'Rajdhani',sans-serif;font-weight:700;font-size:9px;color:#9ca3af;letter-spacing:0.12em;text-transform:uppercase;">WOTAN PRINT ARCHIVE</div>`;
        return `
          <div style="${isBackground ? 'position:absolute;inset:0;' : 'position:relative;overflow:hidden;border-radius:3px;border:1px solid rgba(255,255,255,0.1);' + boxStyle}background:radial-gradient(ellipse at 50% 85%, rgba(230,25,46,0.34) 0%, #101016 55%, #050507 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;text-align:center;">
            <div style="font-family:'Orbitron',sans-serif;font-weight:700;font-size:9px;letter-spacing:0.1em;color:#d1d5db;text-transform:uppercase;margin-bottom:6px;">WOTAN // STREET ZINE</div>
            ${innerBtn}
          </div>`;
      }

      if (isBackground) {
        return `
          <img src="${src}" alt="Background" class="${noirClass}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${objPos};display:block;" />
          ${slot.noirFilter ? '<div class="noir-red-glow-overlay" style="position:absolute;inset:0;pointer-events:none;"></div>' : ''}`;
      }

      return `
        <div style="position:relative;overflow:hidden;border-radius:3px;background:#000;border:1px solid rgba(255,255,255,0.1);${boxStyle}">
          <img src="${src}" alt="Slot" class="${fitClass} ${noirClass}" style="object-position:${objPos};" />
          ${slot.noirFilter ? '<div class="noir-red-glow-overlay" style="position:absolute;inset:0;pointer-events:none;"></div>' : ''}
          ${slot.caption ? `<div style="position:absolute;bottom:4px;left:4px;right:4px;padding:2px 6px;border-radius:2px;background:rgba(0,0,0,0.78);font-family:'Rajdhani',sans-serif;font-weight:700;font-size:8.5px;color:#e5e7eb;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(slot.caption)}</div>` : ''}
        </div>`;
    }

    function renderStatsMini(page, accent, isPaper) {
      if (!page.showStats || !Array.isArray(page.stats)) return '';
      const valid = page.stats.filter(s => s && (s.label || s.value)).slice(0, 4);
      if (!valid.length) return '';
      const cardBg = isPaper ? 'background:rgba(0,0,0,0.05);border:1px solid rgba(0,0,0,0.15);' : 'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);';
      const lblCol = isPaper ? '#52525b' : '#9ca3af';
      return `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;flex-shrink:0;">
          ${valid.map(s => `
            <div style="${cardBg}border-radius:4px;padding:4px 7px;">
              <div class="font-rajdhani" style="font-size:8px;font-weight:700;color:${lblCol};text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.label)}</div>
              <div class="font-orbitron" style="font-size:10px;font-weight:700;color:${accent};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.value)}</div>
            </div>`).join('')}
        </div>`;
    }

    function renderMagazinePageHTML(issue, page, pageIndex, totalPages, allowAdminControls = false) {
      const accent = issue.accent || '#e6192e';
      const numPos = (issue.numbering && issue.numbering.position) || 'bottom';
      const isPaper = page.theme === 'paper';
      const isNoir = page.theme === 'noir';
      const bgStyle = isPaper
        ? 'background:#f4f1ea;color:#111116;'
        : isNoir
          ? 'background:#040406;color:#ffffff;'
          : 'background:#0c0c10;color:#f3f4f6;';
      const borderCol = isPaper ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.1)';
      const bodyCol = isPaper ? '#3f3f46' : '#d1d5db';
      const mutedCol = isPaper ? '#71717a' : '#6b7280';
      const titleCol = isPaper ? '#09090b' : '#ffffff';

      const padCls = page.gap === 'compact' ? 'mag-p-compact' : page.gap === 'editorial' ? 'mag-p-editorial' : 'mag-p-normal';
      const gapPx = page.gap === 'compact' ? '6px' : page.gap === 'editorial' ? '14px' : '10px';
      const ratio = Math.max(35, Math.min(75, Number(page.ratio || 56)));
      const slots = page.slots || [createSlot(0)];

      const topNumBar = numPos === 'top' ? renderPageNumberingBar(issue, pageIndex, totalPages, isPaper, false) : '';
      const botNumBar = numPos === 'bottom' ? renderPageNumberingBar(issue, pageIndex, totalPages, isPaper, false) : '';
      const topOverlayNum = numPos === 'top' ? renderPageNumberingBar(issue, pageIndex, totalPages, false, true) : '';
      const botOverlayNum = numPos === 'bottom' ? renderPageNumberingBar(issue, pageIndex, totalPages, false, true) : '';

      const kickerBar = `
        <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid ${borderCol};padding-bottom:4px;flex-shrink:0;">
          <span class="font-orbitron" style="font-weight:700;font-size:8.5px;letter-spacing:0.08em;text-transform:uppercase;color:${accent};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(page.kicker)}</span>
          <span class="font-rajdhani" style="font-weight:700;font-size:9px;color:${mutedCol};">${escapeHtml(issue.num)}</span>
        </div>`;

      const headlines = (page.headlines || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 4);

      /* ===================== 6 COVER TEMPLATES ===================== */
      if (page.layout === 'cover-classic') {
        return `
          <div class="mag-page-root ${padCls}" style="justify-content:space-between;background:linear-gradient(160deg, ${accent}2c 0%, #09090d 55%, #040406 100%);">
            ${topNumBar}
            <div style="display:flex;align-items:flex-start;justify-content:space-between;border-bottom:1px solid ${accent}88;padding-bottom:8px;flex-shrink:0;">
              <div style="min-width:0;padding-right:8px;">
                <div class="font-rajdhani" style="font-weight:700;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:${accent};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(page.kicker || issue.tag)}</div>
                <div class="font-orbitron" style="font-weight:900;font-size:18px;color:#fff;line-height:1.15;margin-top:2px;word-break:break-word;">${escapeHtml(page.title)}</div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <span class="font-orbitron" style="padding:2px 8px;border-radius:4px;font-weight:900;font-size:10px;color:#fff;background:${accent};">${escapeHtml(issue.num)}</span>
                <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:#fbbf24;margin-top:4px;">${escapeHtml(page.badge || '10.0★')}</div>
              </div>
            </div>
            <div style="flex:1;min-height:0;margin:6px 0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;flex-shrink:0;">
              <div style="flex:1;min-width:0;">
                <div style="background:rgba(0,0,0,0.75);border-left:2px solid ${accent};padding:4px 8px;">
                  <div class="font-orbitron" style="font-weight:700;font-size:9.5px;color:#fff;line-height:1.2;">${escapeHtml(page.subtitle)}</div>
                  ${headlines.length ? `<div style="margin-top:3px;">${headlines.slice(0,3).map(h => `<div class="font-rajdhani" style="font-weight:700;font-size:9px;color:#d1d5db;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">▸ ${escapeHtml(h)}</div>`).join('')}</div>` : ''}
                </div>
                <div class="font-rajdhani" style="font-weight:700;font-size:9px;color:#6b7280;margin-top:4px;">${escapeHtml(issue.date || '2027')} • ${totalPages} PÁGINAS</div>
              </div>
              ${renderQrCodeBlockHTML(issue, 'cover')}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'cover-fullbleed') {
        return `
          <div class="mag-page-root" style="position:relative;background:#000;justify-content:space-between;">
            ${renderSlotFigure(issue, pageIndex, 0, slots[0], '', true, allowAdminControls)}
            <div style="position:absolute;inset:0;background:linear-gradient(to bottom, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.12) 45%, rgba(0,0,0,0.9) 100%);pointer-events:none;"></div>
            ${topOverlayNum}
            <div style="position:relative;z-index:10;padding:16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;">
                <div style="min-width:0;padding-right:8px;">
                  <div class="font-rajdhani" style="font-weight:700;font-size:9.5px;letter-spacing:0.25em;text-transform:uppercase;color:${accent};">${escapeHtml(page.kicker)}</div>
                  <div class="font-orbitron" style="font-weight:900;font-size:21px;color:#fff;line-height:1.05;margin-top:4px;text-shadow:0 3px 12px rgba(0,0,0,0.8);">${escapeHtml(page.title)}</div>
                </div>
                <span class="font-orbitron" style="padding:2px 8px;border-radius:4px;font-weight:900;font-size:10px;color:#fff;background:${accent};flex-shrink:0;">${escapeHtml(issue.num)}</span>
              </div>
              <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;">
                <div style="min-width:0;">
                  <div class="font-orbitron" style="font-weight:700;font-size:10.5px;color:#fff;text-shadow:0 2px 6px #000;">${escapeHtml(page.subtitle)}</div>
                  ${headlines.length ? `<div style="margin-top:4px;">${headlines.slice(0,3).map(h => `<div class="font-rajdhani" style="font-weight:700;font-size:9.5px;color:#e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">▸ ${escapeHtml(h)}</div>`).join('')}</div>` : ''}
                  <span class="font-orbitron" style="display:inline-block;margin-top:4px;padding:2px 8px;border-radius:4px;background:rgba(0,0,0,0.72);border:1px solid rgba(255,255,255,0.2);font-size:9px;color:#fbbf24;">${escapeHtml(page.badge || '10.0★')}</span>
                </div>
                ${renderQrCodeBlockHTML(issue, 'cover')}
              </div>
            </div>
            ${botOverlayNum}
          </div>`;
      }

      if (page.layout === 'cover-split-v') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            <div style="height:${ratio}%;flex-shrink:0;position:relative;">
              ${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}
              <span class="font-orbitron" style="position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:4px;font-weight:900;font-size:10px;color:#fff;background:${accent};">${escapeHtml(issue.num)}</span>
            </div>
            <div style="flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:space-between;gap:8px;border-top:2px solid ${accent};padding-top:8px;">
              <div style="min-width:0;flex:1;align-self:stretch;display:flex;flex-direction:column;justify-content:space-between;">
                <div>
                  <div class="font-rajdhani" style="font-weight:700;font-size:9px;letter-spacing:0.2em;text-transform:uppercase;color:${accent};">${escapeHtml(page.kicker)}</div>
                  <div class="font-orbitron" style="font-weight:900;font-size:15px;color:${titleCol};line-height:1.15;margin-top:2px;">${escapeHtml(page.title)}</div>
                  <div class="font-rajdhani" style="font-weight:700;font-size:11.5px;color:${bodyCol};margin-top:2px;">${escapeHtml(page.subtitle)}</div>
                </div>
                <span class="font-orbitron" style="font-weight:700;font-size:9px;color:#fbbf24;">${escapeHtml(page.badge || '10.0★')}</span>
              </div>
              ${renderQrCodeBlockHTML(issue, 'cover')}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'cover-split-h') {
        const leftW = Math.min(48, Math.max(34, 100 - ratio));
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            <div style="flex:1;min-height:0;display:flex;gap:${gapPx};">
              <div style="width:${leftW}%;flex-shrink:0;display:flex;flex-direction:column;justify-content:space-between;padding-right:6px;border-right:1px solid ${borderCol};">
                <div>
                  <span class="font-orbitron" style="display:inline-block;padding:2px 6px;border-radius:4px;font-weight:900;font-size:9px;color:#fff;background:${accent};margin-bottom:6px;">${escapeHtml(issue.num)}</span>
                  <div class="font-orbitron" style="font-weight:900;font-size:13px;color:${titleCol};line-height:1.15;word-break:break-word;">${escapeHtml(page.title)}</div>
                  <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};margin-top:4px;">${escapeHtml(page.subtitle)}</div>
                </div>
                <div style="padding-top:4px;">${renderQrCodeBlockHTML(issue, 'cover')}</div>
              </div>
              <div style="flex:1;height:100%;min-width:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'cover-minimal') {
        return `
          <div class="mag-page-root" style="padding:16px;justify-content:space-between;${bgStyle}">
            ${topNumBar}
            <div style="flex:1;min-height:0;border:1px solid ${accent}88;padding:12px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;">
              <div>
                <div class="font-rajdhani" style="font-weight:700;font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:${accent};">${escapeHtml(page.kicker)} • ${escapeHtml(issue.num)}</div>
                <div class="font-orbitron" style="font-weight:900;font-size:18px;color:${titleCol};letter-spacing:0.05em;line-height:1.15;margin-top:3px;">${escapeHtml(page.title)}</div>
                <div class="font-rajdhani" style="font-weight:600;font-size:10.5px;color:${mutedCol};margin-top:2px;">${escapeHtml(page.subtitle)}</div>
              </div>
              <div style="width:100%;flex:1;min-height:0;margin:10px 0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
              <div style="width:100%;display:flex;align-items:flex-end;justify-content:space-between;padding-top:6px;border-top:1px solid ${borderCol};">
                <div style="text-align:left;">
                  <div class="font-orbitron" style="font-weight:700;font-size:8.5px;color:${mutedCol};">COLLECTOR ${escapeHtml(issue.date)}</div>
                  <div class="font-orbitron" style="font-weight:700;font-size:9px;color:${accent};">${escapeHtml(page.badge || '10.0★')}</div>
                </div>
                ${renderQrCodeBlockHTML(issue, 'cover')}
              </div>
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'cover-collage') {
        return `
          <div class="mag-page-root ${padCls}" style="background:linear-gradient(160deg, ${accent}24 0%, #08080c 55%, #040406 100%);">
            ${topNumBar}
            <div style="display:flex;align-items:center;justify-content:space-between;flex-shrink:0;">
              <div class="font-orbitron" style="font-weight:900;font-size:15px;color:#fff;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:8px;">${escapeHtml(page.title)}</div>
              <span class="font-orbitron" style="padding:2px 8px;border-radius:4px;font-weight:900;font-size:10px;color:#fff;background:${accent};flex-shrink:0;">${escapeHtml(issue.num)}</span>
            </div>
            <div style="height:${Math.min(50, ratio)}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:${gapPx};">
              ${renderSlotFigure(issue, pageIndex, 1, slots[1], 'width:100%;height:100%;', false, allowAdminControls)}
              ${renderSlotFigure(issue, pageIndex, 2, slots[2], 'width:100%;height:100%;', false, allowAdminControls)}
            </div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;flex-shrink:0;">
              <div style="min-width:0;">
                <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(page.subtitle)}</div>
                <div class="font-rajdhani" style="font-weight:700;font-size:9px;color:${accent};">${escapeHtml(page.badge || 'STREET COLLAGE')}</div>
              </div>
              ${renderQrCodeBlockHTML(issue, 'cover')}
            </div>
            ${botNumBar}
          </div>`;
      }

      /* ===================== 10 CONTENT TEMPLATES ===================== */
      if (page.layout === 'content-hero-top') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="height:${ratio}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
              <div>
                <h3 class="font-orbitron" style="font-weight:900;font-size:13px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
                <div class="font-rajdhani" style="font-weight:700;font-size:11px;color:${accent};margin-top:2px;">${escapeHtml(page.subtitle)}</div>
                <p class="font-inter mag-line-clamp-3" style="font-size:9.5px;color:${bodyCol};line-height:1.45;margin:4px 0 0;">${escapeHtml(page.body)}</p>
              </div>
              ${renderStatsMini(page, accent, isPaper)}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-editorial-2col') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="height:${Math.min(50, ratio)}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;">
              <h3 class="font-orbitron" style="font-weight:900;font-size:13px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
              <div class="font-rajdhani" style="font-weight:700;font-size:10.5px;color:${accent};margin:2px 0 4px;">${escapeHtml(page.subtitle)}</div>
              <p class="font-inter" style="font-size:9.5px;color:${bodyCol};line-height:1.45;columns:2;column-gap:10px;white-space:pre-line;overflow:hidden;margin:0;">${escapeHtml(page.body)}</p>
              ${page.quote ? `<div style="margin-top:auto;padding-top:6px;"><div class="font-inter" style="padding:3px 8px;border-left:2px solid ${accent};font-size:9px;font-style:italic;color:${bodyCol};">"${escapeHtml(page.quote)}"</div></div>` : ''}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-full-poster') {
        return `
          <div class="mag-page-root" style="position:relative;background:#000;justify-content:space-between;">
            ${renderSlotFigure(issue, pageIndex, 0, slots[0], '', true, allowAdminControls)}
            <div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.25) 50%, rgba(0,0,0,0.45) 100%);pointer-events:none;"></div>
            ${topOverlayNum}
            <div style="position:relative;z-index:10;flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:16px;pointer-events:none;">
              <div><span class="font-orbitron" style="padding:2px 8px;border-radius:4px;background:rgba(0,0,0,0.72);border:1px solid rgba(255,255,255,0.15);font-weight:700;font-size:8.5px;text-transform:uppercase;color:${accent};">${escapeHtml(page.kicker)}</span></div>
              <div>
                <h3 class="font-orbitron" style="font-weight:900;font-size:17px;color:#fff;line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
                <div class="font-rajdhani" style="font-weight:700;font-size:12px;color:${accent};margin-top:2px;">${escapeHtml(page.subtitle)}</div>
                <p class="font-inter mag-line-clamp-3" style="font-size:10px;color:#e5e7eb;line-height:1.45;margin:4px 0 0;">${escapeHtml(page.body)}</p>
              </div>
            </div>
            ${botOverlayNum}
          </div>`;
      }

      if (page.layout === 'content-split-lr' || page.layout === 'content-split-rl') {
        const photoLeft = page.layout === 'content-split-lr';
        const photoPct = photoLeft ? ratio : (100 - ratio);
        const textBlock = `
          <div style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
            <div>
              <h3 class="font-orbitron" style="font-weight:900;font-size:12px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
              <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};margin-top:2px;">${escapeHtml(page.subtitle)}</div>
              <p class="font-inter" style="font-size:9px;color:${bodyCol};line-height:1.45;margin:6px 0 0;">${escapeHtml(page.body)}</p>
            </div>
            ${renderStatsMini(page, accent, isPaper)}
          </div>`;
        const photoBlock = `<div style="width:${photoPct}%;height:100%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>`;
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="flex:1;min-height:0;display:flex;gap:${gapPx};">${photoLeft ? photoBlock + textBlock : textBlock + photoBlock}</div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-duo-v') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="flex-shrink:0;">
              <h3 class="font-orbitron" style="font-weight:900;font-size:12px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
              <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};">${escapeHtml(page.subtitle)}</div>
            </div>
            <div style="flex:1;min-height:0;display:flex;flex-direction:column;gap:${gapPx};">
              <div style="height:${ratio}%;min-height:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
              <div style="flex:1;min-height:0;">${renderSlotFigure(issue, pageIndex, 1, slots[1], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-bento-3') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="height:${Math.min(56, ratio)}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:${gapPx};">
              ${renderSlotFigure(issue, pageIndex, 1, slots[1], 'width:100%;height:100%;', false, allowAdminControls)}
              ${renderSlotFigure(issue, pageIndex, 2, slots[2], 'width:100%;height:100%;', false, allowAdminControls)}
            </div>
            <div style="flex-shrink:0;">
              <h3 class="font-orbitron" style="font-weight:900;font-size:11.5px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
              <p class="font-inter mag-line-clamp-2" style="font-size:9px;color:${bodyCol};margin:2px 0 0;">${escapeHtml(page.body)}</p>
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-mosaic-2x2') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="flex-shrink:0;">
              <h3 class="font-orbitron" style="font-weight:900;font-size:12px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
              <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};">${escapeHtml(page.subtitle)}</div>
            </div>
            <div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:${gapPx};">
              ${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}
              ${renderSlotFigure(issue, pageIndex, 1, slots[1], 'width:100%;height:100%;', false, allowAdminControls)}
              ${renderSlotFigure(issue, pageIndex, 2, slots[2], 'width:100%;height:100%;', false, allowAdminControls)}
              ${renderSlotFigure(issue, pageIndex, 3, slots[3], 'width:100%;height:100%;', false, allowAdminControls)}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-spec-dyno') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="height:${Math.min(50, ratio)}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
              <div>
                <h3 class="font-orbitron" style="font-weight:900;font-size:12px;color:${titleCol};line-height:1.2;margin:0;">${escapeHtml(page.title)}</h3>
                <p class="font-inter mag-line-clamp-2" style="font-size:9.5px;color:${bodyCol};line-height:1.4;margin:3px 0 0;">${escapeHtml(page.body)}</p>
              </div>
              ${renderStatsMini({ ...page, showStats: true }, accent, isPaper)}
              ${page.quote ? `<div class="font-inter" style="padding:3px 8px;border-left:2px solid ${accent};font-size:9px;font-style:italic;color:${bodyCol};">"${escapeHtml(page.quote)}"</div>` : ''}
            </div>
            ${botNumBar}
          </div>`;
      }

      if (page.layout === 'content-quote-feature') {
        return `
          <div class="mag-page-root ${padCls}" style="${bgStyle}">
            ${topNumBar}
            ${kickerBar}
            <div style="border-left:4px solid ${accent};padding:4px 0 4px 10px;flex-shrink:0;">
              <div class="font-orbitron" style="font-weight:900;font-size:13px;color:${titleCol};line-height:1.25;">“${escapeHtml(page.quote || page.title)}”</div>
              <div class="font-rajdhani" style="font-weight:700;font-size:10px;text-transform:uppercase;color:${accent};margin-top:3px;">— ${escapeHtml(page.title)} • ${escapeHtml(page.subtitle)}</div>
            </div>
            <div style="height:${Math.min(48, ratio)}%;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <p class="font-inter" style="font-size:9.5px;color:${bodyCol};line-height:1.45;flex:1;overflow:hidden;margin:0;">${escapeHtml(page.body)}</p>
            ${botNumBar}
          </div>`;
      }

      /* ===================== 3 BACK COVER TEMPLATES ===================== */
      if (page.layout === 'back-poster') {
        return `
          <div class="mag-page-root" style="position:relative;background:#000;justify-content:space-between;">
            ${renderSlotFigure(issue, pageIndex, 0, slots[0], '', true, allowAdminControls)}
            <div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0.5) 100%);pointer-events:none;"></div>
            ${topOverlayNum}
            <div style="position:relative;z-index:10;padding:16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;">
              <div class="font-orbitron" style="font-weight:800;font-size:12px;color:#fff;">wotanrace<span style="color:${accent};">.org</span></div>
              <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;">
                <div>
                  <div class="font-orbitron" style="font-weight:900;font-size:14px;color:#fff;">${escapeHtml(page.title)}</div>
                  <div class="font-rajdhani" style="font-weight:700;font-size:10px;color:#d1d5db;">${escapeHtml(page.socials)}</div>
                </div>
                ${renderQrCodeBlockHTML(issue, 'back')}
              </div>
            </div>
            ${botOverlayNum}
          </div>`;
      }

      if (page.layout === 'back-credits') {
        return `
          <div class="mag-page-root ${padCls}" style="justify-content:space-between;${bgStyle}">
            ${topNumBar}
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid ${borderCol};padding-bottom:6px;flex-shrink:0;">
              <span class="font-orbitron" style="font-weight:900;font-size:12px;color:${titleCol};">${escapeHtml(page.title)}</span>
              <span class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};">ISSUE ${escapeHtml(issue.num)}</span>
            </div>
            <div style="height:110px;flex-shrink:0;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:9px;overflow:hidden;">
              <div>
                <div class="font-orbitron" style="font-weight:700;font-size:8.5px;text-transform:uppercase;color:${accent};margin-bottom:3px;">ÍNDICE</div>
                ${headlines.map(h => `<div class="font-rajdhani" style="font-weight:700;color:${bodyCol};line-height:1.25;">▸ ${escapeHtml(h)}</div>`).join('')}
              </div>
              <div>
                <div class="font-orbitron" style="font-weight:700;font-size:8.5px;text-transform:uppercase;color:${accent};margin-bottom:3px;">CRÉDITOS</div>
                <p class="font-inter" style="color:${bodyCol};line-height:1.4;margin:0 0 4px;">${escapeHtml(page.body)}</p>
                <div class="font-rajdhani" style="font-weight:700;color:${mutedCol};">${escapeHtml(page.credits)}</div>
              </div>
            </div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;border-top:1px solid ${borderCol};padding-top:6px;flex-shrink:0;">
              <span class="font-rajdhani" style="font-weight:700;font-size:10px;color:${accent};">${escapeHtml(page.socials)}</span>
              ${renderQrCodeBlockHTML(issue, 'back')}
            </div>
            ${botNumBar}
          </div>`;
      }

      // Default: back-classic
      return `
        <div class="mag-page-root ${padCls}" style="justify-content:space-between;background:linear-gradient(160deg, #09090d 0%, ${accent}25 100%);">
          ${topNumBar}
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid ${accent}66;padding-bottom:6px;flex-shrink:0;">
            <span class="font-orbitron" style="font-weight:800;font-size:12px;color:#fff;">wotanrace<span style="color:${accent};">.org</span></span>
            <span class="font-rajdhani" style="padding:2px 8px;border-radius:4px;background:#16161f;border:1px solid rgba(255,255,255,0.1);font-weight:700;font-size:9px;color:#d1d5db;text-transform:uppercase;">${escapeHtml(page.kicker || 'BACK COVER')}</span>
          </div>
          <div style="margin:auto 0;text-align:center;padding:0 6px;">
            <div style="width:100%;height:110px;margin:0 auto 8px;">${renderSlotFigure(issue, pageIndex, 0, slots[0], 'width:100%;height:100%;', false, allowAdminControls)}</div>
            <div class="font-orbitron" style="font-weight:900;font-size:15px;color:#fff;letter-spacing:0.06em;">${escapeHtml(page.title)}</div>
            <div class="font-rajdhani" style="font-weight:700;font-size:12px;color:#d1d5db;margin-top:2px;">${escapeHtml(page.subtitle)}</div>
            <p class="font-inter" style="font-size:9.5px;color:#9ca3af;line-height:1.45;margin:6px 0;">${escapeHtml(page.body)}</p>
            ${page.socials ? `<div class="font-rajdhani" style="font-weight:700;font-size:10px;letter-spacing:0.06em;color:${accent};">${escapeHtml(page.socials)}</div>` : ''}
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.1);padding-top:8px;flex-shrink:0;">
            <div class="font-rajdhani" style="font-weight:700;font-size:9px;color:#9ca3af;line-height:1.25;">
              <div>EDITION ${escapeHtml(issue.num)} // ${escapeHtml(issue.date || '2027')}</div>
              <div style="color:#6b7280;">${escapeHtml(page.credits || 'Wotan Press HQ')}</div>
            </div>
            ${renderQrCodeBlockHTML(issue, 'back')}
          </div>
          ${botNumBar}
        </div>`;
    }

    /* ----------------------------------------------------------------------
       7. URL EDITION HELPER & VIEW SWITCHING
       ---------------------------------------------------------------------- */
    function setEditionQueryParam(issueIdOrNull) {
      if (state.embeddedAdmin) return;
      try {
        const u = new URL(window.location.href);
        if (issueIdOrNull) u.searchParams.set('edition', issueIdOrNull);
        else u.searchParams.delete('edition');
        window.history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) {}
    }

    function resolveIssueIndexFromUrl() {
      try {
        const raw = new URLSearchParams(window.location.search).get('edition');
        if (!raw) return -1;
        const aliasMap = { 'issue-01': 'mag-001', 'issue-02': 'mag-002', 'issue-03': 'mag-003', 'issue-04': 'mag-004' };
        const norm = aliasMap[raw] || raw;
        return state.issues.findIndex(i => i.id === norm || i.id === raw);
      } catch (e) {
        return -1;
      }
    }

    function openMagazineWithZoom(idx, cardEl) {
      if (idx < 0 || idx >= state.issues.length) return;
      const issue = state.issues[idx];
      state.issueIndex = idx;
      state.desktopSheet = 0;
      state.mobilePage = 0;
      state.zoom = 100;
      state.panX = 0;
      state.panY = 0;
      setEditionQueryParam(issue.id);

      const proceed = () => {
        state.viewMode = 'reader';
        renderShell();
      };

      if (cardEl) {
        cardEl.classList.add('is-zooming-open');
        setTimeout(proceed, 210);
      } else {
        proceed();
      }
    }

    function backToGallery() {
      state.viewMode = 'gallery';
      state.zoom = 100;
      state.panX = 0;
      state.panY = 0;
      setEditionQueryParam(null);
      renderShell();
    }

    function switchReaderAdminTab(mode) {
      if (mode === 'admin' && !isAdminAllowed()) {
        showToast('Acesso restrito ao Owner Admin.');
        return;
      }
      state.viewMode = mode;
      renderShell();
    }

    /* ----------------------------------------------------------------------
       8. GALLERY RENDERER (/magazines/ INITIAL GRID)
       ---------------------------------------------------------------------- */
    function renderGalleryMarkup() {
      const adminVisible = isAdminAllowed();
      const cardsHtml = state.issues.map((iss, idx) => {
        const stats = state.cardStatsById[iss.id] || { likes: 0, comments: 0 };
        const coverPage = (iss.pages && iss.pages[0]) || createPage({});
        return `
          <article class="media-card mag-card-live" tabindex="0" role="button" data-mag-idx="${idx}" data-edition-id="${escapeHtml(iss.id)}" aria-label="Abrir ${escapeHtml(iss.title)}">
            <div class="mag-card-cover-stage">
              <div class="mag-card-cover-scaler">
                ${renderMagazinePageHTML(iss, coverPage, 0, (iss.pages || []).length, false)}
              </div>
              <div class="mag-card-hover-zoom" aria-hidden="true">
                <span class="mag-card-zoom-chip">OPEN EDITION</span>
              </div>
            </div>
            <div class="media-editorial-bar">
              <div class="media-editorial-left">
                <span class="media-editorial-kicker">ISSUE</span>
                <span class="media-editorial-num">${escapeHtml(iss.num || '#' + String(idx + 1).padStart(2, '0'))}</span>
              </div>
              <span class="media-coming-pill">${escapeHtml(iss.title)}</span>
            </div>
            <div class="media-edition-footer">
              <span class="media-edition-stats" data-mag-stats-for="${escapeHtml(iss.id)}">♥ ${Number(stats.likes || 0)} • ${Number(stats.comments || 0)} ${Number(stats.comments || 0) === 1 ? 'COMMENT' : 'COMMENTS'}</span>
              <span class="media-edition-open">OPEN MAGAZINE &gt;&gt;&gt;</span>
            </div>
          </article>
        `;
      }).join('');

      return `
        <div class="page-shell compact-viewport">
          ${renderNav('magazines', root)}
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_mw.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_mw.jpg" alt="Wotan Race Magazines">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>PRINT // STREET ZINE // WOTANRACE.ORG</span></div>
                <h1 class="hero-title">STREET <span class="accent">MAGAZINES</span></h1>
                <div class="hero-kicker">The Infamous Book of the Streets</div>
                <p class="hero-sub">Official street magazine editions awarded to championship winners.</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>

          <div class="media-carousel mag-gallery-carousel">
            <button type="button" class="media-carousel-arrow" data-mag-scroll="prev" aria-label="Edições anteriores">‹</button>
            <section class="media-grid media-carousel-track mag-gallery-track" aria-label="Edições da revista">${cardsHtml}</section>
            <button type="button" class="media-carousel-arrow" data-mag-scroll="next" aria-label="Próximas edições">›</button>
          </div>

          ${adminVisible ? `
            <div class="mag-studio-root" style="margin-top:12px;display:flex;justify-content:flex-end;">
              <button type="button" id="magGalleryOpenAdminBtn" class="mag-tab-btn active" style="border:1px solid #ff2438;">
                <span>⚙ CRIAR / EDITAR MAG (ADMIN)</span>
              </button>
            </div>` : ''}

          ${renderFooter(root)}
        </div>
      `;
    }

    function wireGalleryEvents() {
      if (!hostEl) return;
      const magTrack = hostEl.querySelector('.mag-gallery-track');
      hostEl.querySelectorAll('[data-mag-scroll]').forEach(btn => btn.addEventListener('click', () => {
        if (!magTrack) return;
        const card = magTrack.querySelector('.mag-card-live');
        const step = card ? card.getBoundingClientRect().width + 16 : magTrack.clientWidth * 0.8;
        magTrack.scrollBy({ left: (btn.dataset.magScroll === 'next' ? 1 : -1) * step, behavior: 'smooth' });
      }));
      hostEl.querySelectorAll('.mag-card-live[data-mag-idx]').forEach(cardEl => {
        const trigger = () => {
          const idx = Number(cardEl.dataset.magIdx);
          openMagazineWithZoom(idx, cardEl);
        };
        cardEl.addEventListener('click', trigger);
        cardEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            trigger();
          }
        });
      });

      const admBtn = document.getElementById('magGalleryOpenAdminBtn');
      if (admBtn) {
        admBtn.addEventListener('click', () => switchReaderAdminTab('admin'));
      }
      fetchGalleryCardStats();
    }

    /* ----------------------------------------------------------------------
       9. 3D READER PAGE (ABA FINAL - LEITOR + COMMENTS ONLINE)
       ---------------------------------------------------------------------- */
    function renderTopStudioBar(isReader) {
      const adminVisible = isAdminAllowed();
      return `
        <div class="mag-studio-topbar mag-studio-topbar-clean">
          <div class="mag-studio-topbar-inner">
            <div class="mag-brand-cluster">
              ${!state.embeddedAdmin ? `
                <button type="button" id="magBackToGalleryBtn" class="mag-back-btn">
                  <span>← BACK</span>
                </button>` : ''}
            </div>

            ${adminVisible && !state.embeddedAdmin ? `
              <div class="mag-tab-switcher">
                <button type="button" id="magSwitchReaderBtn" class="mag-tab-btn ${isReader ? 'active' : ''}">
                  <span>READER</span>
                </button>
                <button type="button" id="magSwitchAdminBtn" class="mag-tab-btn ${!isReader ? 'active' : ''}">
                  <span>⚙ STUDIO CMS</span>
                </button>
              </div>` : ''}

            ${!isReader && adminVisible ? `
              <div class="mag-status-badge" id="magSaveStatusBadge">
                <span style="width:6px;height:6px;border-radius:9999px;background:${state.syncState.includes('ERRO') ? '#ff2438' : '#34d399'};"></span>
                <span>${escapeHtml(state.syncState)}</span>
              </div>` : ''}
          </div>
        </div>
      `;
    }

    function renderReaderMarkup() {
      const iss = getCurrentIssue();
      const adminNav = state.embeddedAdmin ? '' : renderNav('magazines', root);
      const footer = state.embeddedAdmin ? '' : renderFooter(root);
      const handSvg = '<svg class="mag-hand-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M6 14v-1a2 2 0 0 0-4 0v3a6 6 0 0 0 6 6h4a6 6 0 0 0 6-6v-5a2 2 0 0 0-4 0"/></svg>';

      return `
        <div class="${state.embeddedAdmin ? '' : 'page-shell'}" style="${state.embeddedAdmin ? '' : 'max-width:1680px;'}">
          ${adminNav}
          <div class="mag-studio-root mag-reader-reveal">
            ${renderTopStudioBar(true)}

            <!-- Main Reader Workspace: 3D Physical Book + Live Comments -->
            <div class="mag-reader-workspace">
              <section id="readerSection" class="mag-reader-section">
                <div class="mag-reader-banner">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <span style="width:8px;height:8px;border-radius:9999px;background:#ff2438;flex-shrink:0;"></span>
                    <span id="readerIssueHeading" class="mag-reader-counter">${escapeHtml(iss.title)} // EDITION ${escapeHtml(iss.num)}</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                    <span id="readerDigitalCounter" class="mag-pill-badge">COVER</span>
                  </div>
                </div>

                <div id="deskViewport" class="desk-viewport is-hand">
                  <div class="desk-spotlight"></div>
                  <div id="zoomPanLayer" class="zoom-pan-layer">
                    <div id="bookMount" class="book-scene"></div>
                  </div>
                </div>

                <div class="mag-desk-controls mag-clean-controls">
                  <button type="button" id="btnZoomOut" class="mag-clean-btn" title="Zoom out" aria-label="Zoom out">−</button>
                  <button type="button" id="btnHandTool" class="mag-clean-btn active" title="Hand drag & flip" aria-label="Hand tool">${handSvg}</button>
                  <button type="button" id="btnZoomIn" class="mag-clean-btn" title="Zoom in" aria-label="Zoom in">+</button>
                </div>
              </section>

              <!-- LIVE ONLINE COMMENTS SIDEBAR -->
              <aside id="commentsSidebar" class="mag-comments-sidebar">
                <div class="mag-comments-head">
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:6px;">
                      <span style="width:8px;height:8px;border-radius:9999px;background:#ff2438;"></span>
                      <h2 class="font-orbitron" style="font-weight:700;font-size:12px;letter-spacing:0.08em;color:#fff;margin:0;text-transform:uppercase;">COMMENTS</h2>
                    </div>
                    <p id="commentsIssueLabel" class="font-rajdhani" style="font-size:11px;font-weight:700;color:#9ca3af;margin:2px 0 0;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(iss.title)} // EDITION ${escapeHtml(iss.num)}</p>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                    <button type="button" id="magIssueLikeBtn" class="like-toggle-btn" style="padding:5px 10px;font-size:11px;">
                      <span>♥</span>
                      <span id="magIssueLikeCount">0</span>
                    </button>
                    <span id="commentsCountBadge" class="mag-pill-badge" style="font-size:11px;">0</span>
                  </div>
                </div>

                <div class="mag-comments-filter-bar">
                  <button type="button" id="tabAllComments" class="mag-filter-btn active">All Edition</button>
                  <button type="button" id="tabPageComments" class="mag-filter-btn">This Page</button>
                </div>

                <div id="commentsFeed" class="mag-comments-feed">
                  <div class="roster-empty">Loading comments...</div>
                </div>

                <form id="magCommentForm" class="mag-comments-composer">
                  <div id="magPilotStatus" class="community-pilot-status" style="font-size:11px;"></div>
                  <textarea id="inputCommentText" rows="2" maxlength="500" placeholder="Write a comment about this issue or page..." class="mag-comment-input"></textarea>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span id="autoPageTagPreview" class="font-orbitron" style="padding:3px 8px;border-radius:4px;background:#15151e;border:1px solid #252530;font-size:9.5px;color:#d1d5db;">COVER</span>
                    <button type="submit" id="magCommentSendBtn" class="mag-adm-btn red" style="border-radius:9999px;padding:6px 14px;font-family:'Orbitron',sans-serif;font-size:10px;">POST &gt;&gt;&gt;</button>
                  </div>
                  <div id="magCommentFeedback" class="comment-feedback" style="min-height:14px;font-size:11px;" aria-live="polite"></div>
                </form>
              </aside>
            </div>
          </div>
          ${footer}
        </div>
      `;
    }

    function renderFinalIssuesBar() {
      const bar = document.getElementById('finalIssuesBar');
      const cnt = document.getElementById('finalIssueCountLabel');
      if (!bar) return;
      if (cnt) cnt.textContent = `${state.issues.length} ${state.issues.length === 1 ? 'EDIÇÃO' : 'EDIÇÕES'}`;
      bar.innerHTML = state.issues.map((iss, idx) => {
        const active = idx === state.issueIndex;
        return `
          <button type="button" data-select-issue="${idx}" class="mag-issue-pill ${active ? 'active' : ''}">
            <span style="width:10px;height:10px;border-radius:9999px;background:${iss.accent};flex-shrink:0;"></span>
            <span class="font-orbitron" style="font-weight:700;font-size:10px;">${escapeHtml(iss.num)}</span>
            <span class="font-rajdhani" style="font-weight:700;font-size:12px;text-transform:uppercase;">${escapeHtml(iss.title)}</span>
          </button>`;
      }).join('');

      bar.querySelectorAll('[data-select-issue]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.selectIssue);
          selectFinalIssue(idx);
        });
      });

      const active = getCurrentIssue();
      const lbl = document.getElementById('commentsIssueLabel');
      if (lbl) lbl.textContent = `ISSUE ${active.num} — ${active.title}`;
    }

    function selectFinalIssue(idx) {
      state.issueIndex = idx;
      state.desktopSheet = 0;
      state.mobilePage = 0;
      resetZoom();
      setEditionQueryParam(getCurrentIssue().id);
      renderFinalIssuesBar();
      mountBook();
      loadIssueCommunity();
    }

    function updateBookDimensions() {
      const viewport = document.getElementById('deskViewport');
      if (!viewport) return;
      const vw = viewport.clientWidth - 36;
      const vh = Math.max(430, viewport.clientHeight - 44);
      const ratio = 0.72;

      let pageW, pageH;
      if (state.isMobile) {
        pageH = Math.min(vh, 540);
        pageW = pageH * ratio;
        if (pageW > vw) { pageW = Math.max(245, vw); pageH = pageW / ratio; }
      } else {
        pageH = Math.min(vh, 555);
        pageW = pageH * ratio;
        if (pageW * 2 > vw - 24) { pageW = Math.max(225, (vw - 24) / 2); pageH = pageW / ratio; }
      }
      document.documentElement.style.setProperty('--page-w', `${Math.round(pageW)}px`);
      document.documentElement.style.setProperty('--page-h', `${Math.round(pageH)}px`);
    }

    function mountBook() {
      updateBookDimensions();
      const mount = document.getElementById('bookMount');
      if (!mount) return;
      const issue = getCurrentIssue();
      const totalPages = issue.pages.length;
      const totalSheets = Math.ceil(totalPages / 2);

      state.desktopSheet = Math.min(state.desktopSheet, totalSheets);
      state.mobilePage = Math.min(state.mobilePage, totalPages - 1);

      if (state.isMobile) {
        mount.innerHTML = `
          <div id="mobileBookStage" class="mobile-book-stage">
            <div id="mobilePageCard" class="mobile-page-card">
              ${renderMagazinePageHTML(issue, issue.pages[state.mobilePage], state.mobilePage, totalPages, false)}
            </div>
          </div>`;
        const stage = document.getElementById('mobileBookStage');
        if (stage) stage.addEventListener('dblclick', toggleDoubleClickZoom);
      } else {
        let sheetsHtml = '';
        for (let i = 0; i < totalSheets; i++) {
          const frontIdx = i * 2;
          const backIdx = i * 2 + 1;
          const frontHtml = issue.pages[frontIdx] ? renderMagazinePageHTML(issue, issue.pages[frontIdx], frontIdx, totalPages, false) : '';
          const backHtml = issue.pages[backIdx] ? renderMagazinePageHTML(issue, issue.pages[backIdx], backIdx, totalPages, false) : '';
          sheetsHtml += `
            <div class="sheet" id="sheet-${i}" data-sheet-idx="${i}">
              <div class="sheet-face sheet-front">
                ${frontHtml}
                <div class="corner-cue corner-cue-right"></div>
              </div>
              <div class="sheet-face sheet-back">
                ${backHtml}
                <div class="corner-cue corner-cue-left"></div>
              </div>
            </div>`;
        }
        mount.innerHTML = `
          <div id="book3D" class="book-3d state-cover">
            <div class="book-desk-shadow"></div>
            <div id="stackLeft" class="paper-stack-edge paper-stack-left" style="width:0px;opacity:0;"></div>
            <div id="stackRight" class="paper-stack-edge paper-stack-right" style="width:10px;opacity:1;"></div>
            <div class="book-spine-crease"></div>
            ${sheetsHtml}
          </div>`;

        mount.querySelectorAll('.sheet[data-sheet-idx]').forEach(el => {
          const sIdx = Number(el.dataset.sheetIdx);
          el.addEventListener('click', () => handleSheetClick(sIdx));
          el.addEventListener('dblclick', toggleDoubleClickZoom);
        });
        syncDesktopBookState(false);
      }
      updateControlsAndProgress();
    }

    function syncDesktopBookState(animateZ = true) {
      const book = document.getElementById('book3D');
      if (!book) return;
      const totalSheets = Math.ceil(getCurrentIssue().pages.length / 2);

      book.classList.remove('state-cover', 'state-open', 'state-back');
      if (state.desktopSheet === 0) book.classList.add('state-cover');
      else if (state.desktopSheet === totalSheets) book.classList.add('state-back');
      else book.classList.add('state-open');

      const leftStack = document.getElementById('stackLeft');
      const rightStack = document.getElementById('stackRight');
      const leftW = state.desktopSheet * 2.5;
      const rightW = (totalSheets - state.desktopSheet) * 2.5;
      if (leftStack) { leftStack.style.width = `${leftW}px`; leftStack.style.opacity = leftW > 0 ? '1' : '0'; }
      if (rightStack) { rightStack.style.width = `${rightW}px`; rightStack.style.opacity = rightW > 0 ? '1' : '0'; }

      for (let i = 0; i < totalSheets; i++) {
        const el = document.getElementById(`sheet-${i}`);
        if (!el) continue;
        const shouldBeFlipped = i < state.desktopSheet;
        const wasFlipped = el.classList.contains('flipped');
        if (shouldBeFlipped !== wasFlipped) {
          if (animateZ) {
            el.style.zIndex = 70;
            setTimeout(() => { el.style.zIndex = shouldBeFlipped ? (10 + i) : (40 - i); }, 390);
          } else {
            el.style.zIndex = shouldBeFlipped ? (10 + i) : (40 - i);
          }
          el.classList.toggle('flipped', shouldBeFlipped);
        } else if (!animateZ) {
          el.style.zIndex = shouldBeFlipped ? (10 + i) : (40 - i);
        }
      }
      updateControlsAndProgress();
      if (state.commentFilter === 'page') renderComments();
    }

    function handleSheetClick(sheetIdx) {
      if (state.zoom > 100 || state.isDragging) return;
      if (sheetIdx >= state.desktopSheet) goToDesktopSheet(sheetIdx + 1);
      else goToDesktopSheet(sheetIdx);
    }

    function goToDesktopSheet(target) {
      const totalSheets = Math.ceil(getCurrentIssue().pages.length / 2);
      const clamped = Math.max(0, Math.min(totalSheets, target));
      if (clamped === state.desktopSheet) return;
      state.desktopSheet = clamped;
      state.mobilePage = clamped === 0 ? 0 : clamped === totalSheets ? getCurrentIssue().pages.length - 1 : clamped * 2 - 1;
      syncDesktopBookState(true);
    }

    function goToMobilePage(target) {
      const issue = getCurrentIssue();
      const totalPages = issue.pages.length;
      const clamped = Math.max(0, Math.min(totalPages - 1, target));
      if (clamped === state.mobilePage || state.isAnimatingMobile) return;

      const direction = clamped > state.mobilePage ? 'next' : 'prev';
      const stage = document.getElementById('mobileBookStage');
      const card = document.getElementById('mobilePageCard');
      if (!stage || !card) return;

      state.isAnimatingMobile = true;
      const overlay = document.createElement('div');
      overlay.className = `mobile-flip-overlay ${direction === 'next' ? 'anim-mobile-next' : 'anim-mobile-prev'}`;
      overlay.innerHTML = direction === 'next'
        ? renderMagazinePageHTML(issue, issue.pages[state.mobilePage], state.mobilePage, totalPages, false)
        : renderMagazinePageHTML(issue, issue.pages[clamped], clamped, totalPages, false);

      if (direction === 'next') {
        card.innerHTML = renderMagazinePageHTML(issue, issue.pages[clamped], clamped, totalPages, false);
      }
      stage.appendChild(overlay);

      setTimeout(() => {
        state.mobilePage = clamped;
        const totalSheets = Math.ceil(totalPages / 2);
        state.desktopSheet = clamped === 0 ? 0 : clamped === totalPages - 1 ? totalSheets : Math.ceil(clamped / 2);
        card.innerHTML = renderMagazinePageHTML(issue, issue.pages[state.mobilePage], state.mobilePage, totalPages, false);
        overlay.remove();
        state.isAnimatingMobile = false;
        updateControlsAndProgress();
        if (state.commentFilter === 'page') renderComments();
      }, 430);
    }

    function nextStep() { if (state.isMobile) goToMobilePage(state.mobilePage + 1); else goToDesktopSheet(state.desktopSheet + 1); }
    function prevStep() { if (state.isMobile) goToMobilePage(state.mobilePage - 1); else goToDesktopSheet(state.desktopSheet - 1); }
    function goToStart() { if (state.isMobile) goToMobilePage(0); else goToDesktopSheet(0); }
    function goToEnd() {
      const issue = getCurrentIssue();
      if (state.isMobile) goToMobilePage(issue.pages.length - 1);
      else goToDesktopSheet(Math.ceil(issue.pages.length / 2));
    }

    function getCurrentPageInfo() {
      const totalPages = getCurrentIssue().pages.length;
      const totalSheets = Math.ceil(totalPages / 2);

      if (state.isMobile) {
        const p = state.mobilePage + 1;
        if (p === 1) return { digital: 'COVER', label: 'COVER', shortTag: 'COVER', nums: [1] };
        if (p === totalPages) return { digital: 'BACK COVER', label: 'BACK COVER', shortTag: 'BACK COVER', nums: [totalPages] };
        const insideNum = p - 1;
        return { digital: `PAGE ${insideNum}`, label: `PAGE ${insideNum}`, shortTag: `PAGE ${insideNum}`, nums: [p] };
      } else {
        const s = state.desktopSheet;
        if (s === 0) return { digital: 'COVER', label: 'COVER', shortTag: 'COVER', nums: [1] };
        if (s === totalSheets) return { digital: 'BACK COVER', label: 'BACK COVER', shortTag: 'BACK COVER', nums: [totalPages] };
        const left = s * 2 - 1, right = s * 2;
        return {
          digital: `PAGE ${left}, ${right}`,
          label: `PAGE ${left}, ${right}`,
          shortTag: `PAGE ${left}-${right}`,
          nums: [left + 1, right + 1]
        };
      }
    }

    function updateControlsAndProgress() {
      const issue = getCurrentIssue();
      const info = getCurrentPageInfo();

      const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setTxt('readerIssueHeading', `${issue.title} // EDITION ${issue.num}`);
      setTxt('readerDigitalCounter', info.digital);
      setTxt('autoPageTagPreview', info.shortTag);
      setTxt('commentsIssueLabel', `${issue.title} // EDITION ${issue.num}`);
    }

    /* ----------------------------------------------------------------------
       10. ZOOM & PAN ENGINE
       ---------------------------------------------------------------------- */
    function applyZoom(instant = false) {
      const layer = document.getElementById('zoomPanLayer');
      const desk = document.getElementById('deskViewport');
      if (!layer || !desk) return;
      if (instant) layer.classList.add('no-transition');
      else layer.classList.remove('no-transition');

      layer.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom / 100})`;
      desk.classList.toggle('is-zoomed', state.zoom > 100);
      desk.classList.toggle('is-hand', Boolean(state.handMode));
      if (state.zoom <= 100 && !state.handMode) {
        desk.classList.remove('is-dragging');
      }
    }

    function adjustZoom(delta) {
      state.zoom = Math.max(75, Math.min(250, state.zoom + delta));
      if (state.zoom <= 100) { state.panX = 0; state.panY = 0; }
      applyZoom();
    }
    function resetZoom() { state.zoom = 100; state.panX = 0; state.panY = 0; applyZoom(); }
    function toggleDoubleClickZoom() { if (state.zoom > 100) resetZoom(); else { state.zoom = 175; applyZoom(); } }

    function bindReaderInteractions() {
      const desk = document.getElementById('deskViewport');
      if (desk) {
        let touchStartX = 0, touchStartY = 0;
        let ptrStartX = 0, ptrStartY = 0, ptrDown = false;
        desk.addEventListener('pointerdown', (e) => {
          if (!state.handMode && state.zoom <= 100) return;
          ptrDown = true;
          ptrStartX = e.clientX;
          ptrStartY = e.clientY;
          state.isDragging = false;
          state.dragStartX = e.clientX - state.panX;
          state.dragStartY = e.clientY - state.panY;
          desk.classList.add('is-dragging');
          try { desk.setPointerCapture(e.pointerId); } catch (err) {}
        });
        desk.addEventListener('pointermove', (e) => {
          if (!ptrDown) return;
          const dxRaw = e.clientX - ptrStartX;
          const dyRaw = e.clientY - ptrStartY;
          if (Math.hypot(dxRaw, dyRaw) > 5) state.isDragging = true;
          if (state.handMode || state.zoom > 100) {
            const limit = Math.max(180, (state.zoom - 100) * 3.4 + 120);
            state.panX = Math.max(-limit, Math.min(limit, e.clientX - state.dragStartX));
            state.panY = Math.max(-limit, Math.min(limit, e.clientY - state.dragStartY));
            applyZoom(true);
          }
        });
        const stopDrag = (e) => {
          if (!ptrDown) return;
          ptrDown = false;
          const dx = e ? (e.clientX - ptrStartX) : 0;
          const dy = e ? (e.clientY - ptrStartY) : 0;
          if (state.handMode && state.zoom <= 100 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) nextStep(); else prevStep();
            state.panX = 0;
            state.panY = 0;
            applyZoom();
          }
          setTimeout(() => { state.isDragging = false; }, 30);
          desk.classList.remove('is-dragging');
        };
        desk.addEventListener('pointerup', stopDrag);
        desk.addEventListener('pointercancel', () => stopDrag(null));
        desk.addEventListener('wheel', (e) => {
          if (e.ctrlKey) { e.preventDefault(); adjustZoom(e.deltaY < 0 ? 25 : -25); }
        }, { passive: false });
        desk.addEventListener('touchstart', (e) => {
          if (state.zoom > 100 || e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        desk.addEventListener('touchend', (e) => {
          if (state.zoom > 100 || e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            if (dx < 0) nextStep(); else prevStep();
          }
        }, { passive: true });
      }

      const handBtn = document.getElementById('btnHandTool');
      if (handBtn) {
        handBtn.addEventListener('click', () => {
          state.handMode = !state.handMode;
          handBtn.classList.toggle('active', state.handMode);
          if (!state.handMode && state.zoom <= 100) {
            state.panX = 0;
            state.panY = 0;
          }
          applyZoom();
        });
      }

      const bindClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bindClick('btnZoomOut', () => adjustZoom(-25));
      bindClick('btnZoomIn', () => adjustZoom(25));
      bindClick('tabAllComments', () => setCommentFilter('all'));
      bindClick('tabPageComments', () => setCommentFilter('page'));

      const cForm = document.getElementById('magCommentForm');
      if (cForm) cForm.addEventListener('submit', submitComment);

      const likeBtn = document.getElementById('magIssueLikeBtn');
      if (likeBtn) likeBtn.addEventListener('click', handleIssueLikeClick);
    }

    /* ----------------------------------------------------------------------
       11. ONLINE COMMENTS & LIKES (SYNCED TO GOOGLE SHEETS VAULT)
       ---------------------------------------------------------------------- */
    function updatePilotHeaderStatus() {
      const el = document.getElementById('magPilotStatus');
      if (!el) return;
      if (!vaultState.user) {
        el.innerHTML = '<span>Guest view • Click POST or ♥ to sign in</span>';
      } else {
        el.innerHTML = `${renderEloBadge(vaultState.user.eloRank, vaultState.user.eloPoints)} <strong>${escapeHtml(getDisplayNick(vaultState.user))}</strong>`;
      }
    }

    function setCommentFilter(mode) {
      state.commentFilter = mode;
      const allBtn = document.getElementById('tabAllComments');
      const pageBtn = document.getElementById('tabPageComments');
      if (allBtn) allBtn.classList.toggle('active', mode === 'all');
      if (pageBtn) pageBtn.classList.toggle('active', mode === 'page');
      renderComments();
    }

    async function loadIssueCommunity() {
      updatePilotHeaderStatus();
      const issueId = getCurrentIssue().id;
      const apiUrl = getApiUrl();
      const feed = document.getElementById('commentsFeed');
      if (!apiUrl) {
        if (feed) feed.innerHTML = '<div class="roster-empty">Comments service not configured.</div>';
        return;
      }
      try {
        const qs = '?action=community&target=' + encodeURIComponent(issueId)
          + (vaultState.sessionToken ? ('&session=' + encodeURIComponent(vaultState.sessionToken)) : '');
        const res = await fetch(apiUrl + qs);
        const data = await res.json();
        if (data && data.ok) {
          state.communityByIssue[issueId] = data;
          state.cardStatsById[issueId] = {
            likes: Number(data.pageLikes || 0),
            comments: Number(data.commentsCount || (data.comments ? data.comments.length : 0))
          };
          renderComments();
        }
      } catch (e) {
        if (feed) feed.innerHTML = '<div class="roster-empty">Unable to load comments right now.</div>';
      }
    }

    function renderComments() {
      updatePilotHeaderStatus();
      const issueId = getCurrentIssue().id;
      const data = state.communityByIssue[issueId] || { pageLikes: 0, userLiked: false, comments: [] };

      const likeBtn = document.getElementById('magIssueLikeBtn');
      const likeCountEl = document.getElementById('magIssueLikeCount');
      if (likeCountEl) likeCountEl.textContent = String(Number(data.pageLikes || 0));
      if (likeBtn) likeBtn.classList.toggle('liked', Boolean(data.userLiked));

      const all = Array.isArray(data.comments) ? data.comments : [];
      const currentNums = getCurrentPageInfo().nums;
      const list = state.commentFilter === 'page'
        ? all.filter(c => Array.isArray(c.pageNums) && c.pageNums.some(n => currentNums.includes(Number(n))))
        : all;

      const countBadge = document.getElementById('commentsCountBadge');
      if (countBadge) countBadge.textContent = String(list.length);

      const feed = document.getElementById('commentsFeed');
      if (!feed) return;
      if (!list.length) {
        feed.innerHTML = `<div class="roster-empty" style="padding:28px 12px;">${state.commentFilter === 'page' ? 'No comments on this page yet.' : 'No comments on this issue yet.'}</div>`;
        return;
      }

      feed.innerHTML = list.map(c => {
        const avatarHtml = c.avatarUrl
          ? `<img class="comment-avatar" src="${escapeHtml(c.avatarUrl)}" alt="${escapeHtml(c.nickname)}">`
          : `<span class="comment-avatar">${escapeHtml((c.nickname || 'W').slice(0, 1).toUpperCase())}</span>`;
        return `
          <article class="comment-card">
            <div class="comment-card-head">
              <div class="comment-author-meta">
                ${avatarHtml}
                <span class="comment-author-name">${escapeHtml(c.nickname)}</span>
                ${renderEloBadge(c.eloRank || 'ROOKIE', c.eloPoints)}
                <span class="comment-provider-tag">${escapeHtml(c.provider || 'VAULT')}</span>
              </div>
              <span class="comment-time">${escapeHtml(formatRelativeTime(c.createdAt))}</span>
            </div>
            <div class="comment-body">${escapeHtml(c.text)}</div>
            <div class="comment-card-foot" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <button type="button" class="comment-like-btn ${c.userLiked ? 'liked' : ''}" data-mag-comment-like="${escapeHtml(c.id)}">
                ♥ <span>${Number(c.likesCount || 0)}</span>
              </button>
              ${c.pageTag ? `<span class="font-orbitron" style="padding:2px 7px;border-radius:4px;background:#181822;border:1px solid #252530;font-size:9px;color:#d1d5db;">${escapeHtml(c.pageTag)}</span>` : ''}
            </div>
          </article>
        `;
      }).join('');

      feed.querySelectorAll('[data-mag-comment-like]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.magCommentLike;
          const performLike = async () => {
            try {
              const res = await apiPostAction({
                action: 'toggleCommentLike',
                targetId: issueId,
                commentId: cid,
                sessionToken: vaultState.sessionToken
              });
              if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
              if (res && res.ok) {
                state.communityByIssue[issueId] = res;
                renderComments();
              }
            } catch (e) {}
          };
          if (!requireAuthenticatedUser(performLike, 'Sign in with Google or GitHub to like this comment.')) return;
          performLike();
        });
      });
    }

    function handleIssueLikeClick() {
      const issueId = getCurrentIssue().id;
      const perform = async () => {
        try {
          const res = await apiPostAction({
            action: 'toggleLike',
            targetId: issueId,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(perform, 'Sign in with Google or GitHub to like.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(perform);
            return;
          }
          if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
          if (res && res.ok) {
            state.communityByIssue[issueId] = res;
            state.cardStatsById[issueId] = { likes: Number(res.pageLikes || 0), comments: Number(res.commentsCount || 0) };
            renderComments();
          }
        } catch (e) {
          showToast('Error updating like.');
        }
      };
      if (!requireAuthenticatedUser(perform, 'Sign in with Google or GitHub to like this magazine.')) return;
      perform();
    }

    function submitComment(e) {
      e.preventDefault();
      const textarea = document.getElementById('inputCommentText');
      const feedbackEl = document.getElementById('magCommentFeedback');
      const sendBtn = document.getElementById('magCommentSendBtn');
      const text = String(textarea ? textarea.value : '').trim();
      const issueId = getCurrentIssue().id;
      const pageInfo = getCurrentPageInfo();

      const performSend = async () => {
        const msgText = String(textarea ? textarea.value : '').trim();
        if (!msgText) {
          if (feedbackEl) { feedbackEl.className = 'comment-feedback'; feedbackEl.textContent = 'Write a comment before posting.'; }
          return;
        }
        if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'POSTING...'; }
        if (feedbackEl) { feedbackEl.className = 'comment-feedback ok'; feedbackEl.textContent = 'Saving comment...'; }
        try {
          const res = await apiPostAction({
            action: 'postComment',
            targetId: issueId,
            text: msgText,
            pageTag: pageInfo.shortTag,
            pageNums: pageInfo.nums,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(performSend, 'Sign in with Google or GitHub to comment.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(performSend);
            return;
          }
          if (!res || !res.ok) {
            if (feedbackEl) { feedbackEl.className = 'comment-feedback'; feedbackEl.textContent = (res && res.error) || 'Failed to post comment.'; }
            return;
          }
          if (textarea) textarea.value = '';
          if (feedbackEl) { feedbackEl.className = 'comment-feedback ok'; feedbackEl.textContent = 'Comment posted!'; }
          if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
          state.communityByIssue[issueId] = res;
          state.cardStatsById[issueId] = { likes: Number(res.pageLikes || 0), comments: Number(res.commentsCount || 0) };
          renderComments();
          showToast('Comment posted!');
        } catch (err) {
          if (feedbackEl) { feedbackEl.className = 'comment-feedback'; feedbackEl.textContent = 'Network error posting comment.'; }
        } finally {
          if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'POST >>>'; }
        }
      };

      if (!text) {
        if (!vaultState.user || !vaultState.sessionToken) {
          openAuthModal(null, 'Sign in with Google or GitHub to comment.');
          return;
        }
        if (feedbackEl) { feedbackEl.className = 'comment-feedback'; feedbackEl.textContent = 'Write a comment before clicking POST.'; }
        return;
      }
      if (!requireAuthenticatedUser(performSend, 'Sign in with Google or GitHub to comment on this magazine.')) return;
      performSend();
    }

    /* ----------------------------------------------------------------------
       12. OWNER-ONLY ADMIN STUDIO CMS (STRICTLY HIDDEN FOR NON-ADMINS)
       ---------------------------------------------------------------------- */
    function renderAdminStudioMarkup() {
      const adminNav = state.embeddedAdmin ? '' : renderNav('magazines', root);
      const footer = state.embeddedAdmin ? '' : renderFooter(root);
      const hasLocalKey = Boolean(localStorage.getItem(STORAGE_GEMINI_KEY_LOCAL));
      const keyConnected = state.hasServerGeminiKey || hasLocalKey;

      return `
        <div class="${state.embeddedAdmin ? '' : 'page-shell'}" style="${state.embeddedAdmin ? '' : 'max-width:1680px;'}">
          ${adminNav}
          <div class="mag-studio-root">
            ${renderTopStudioBar(false)}

            <div class="mag-admin-actionbar">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="mag-pill-badge">STUDIO CMS // OWNER ONLY</span>
                <span class="font-rajdhani" style="font-size:12px;font-weight:600;color:#9ca3af;">Nano Banana IA • QR Code PNG Alterável • 19 Templates • Google Sheets Online</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button type="button" id="btnGenAllCoversTop" class="mag-adm-btn red">⚡ Gerar Capas de Todas as Edições</button>
                <button type="button" id="btnGeminiKeyCfg" class="mag-adm-btn ${keyConnected ? 'green' : ''}">🔑 Gemini Key ${keyConnected ? '(OK)' : ''}</button>
                <button type="button" id="btnPublishOnlineTop" class="mag-adm-btn green">💾 Publicar Online</button>
                <button type="button" id="btnExportJsonTop" class="mag-adm-btn">Exportar JSON</button>
                <label class="mag-adm-btn" style="display:inline-flex;align-items:center;">
                  Importar JSON
                  <input id="inputImportJsonTop" type="file" accept="application/json" style="display:none;" />
                </label>
                <button type="button" id="btnResetDefaultTop" class="mag-adm-btn danger">Restaurar Padrão</button>
                ${!state.embeddedAdmin ? `<button type="button" id="btnSaveAndGoFinal" class="mag-adm-btn red" style="border-radius:9999px;padding:6px 14px;">Ver na Aba Final &gt;&gt;&gt;</button>` : ''}
              </div>
            </div>

            <div class="mag-admin-grid">
              <!-- COL 1: ISSUES + PAGE MAP + QR PNG + ISSUE DATA -->
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div class="mag-admin-panel">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <h3 class="font-orbitron" style="font-size:11.5px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">1. EDIÇÕES (ISSUES)</h3>
                    <button type="button" id="admAddIssueBtn" class="mag-adm-btn red">+ Nova</button>
                  </div>
                  <div id="adminIssuesList" style="display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto;padding-right:4px;"></div>
                  <div style="display:flex;gap:6px;padding-top:6px;border-top:1px solid #252530;">
                    <button type="button" id="admDuplicateIssueBtn" class="mag-adm-btn" style="flex:1;">Duplicar</button>
                    <button type="button" id="admDeleteIssueBtn" class="mag-adm-btn danger" style="flex:1;">Excluir</button>
                  </div>
                </div>

                <div class="mag-admin-panel">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <h3 class="font-orbitron" style="font-size:11.5px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">2. MAPA DE PÁGINAS</h3>
                    <button type="button" id="admAddSpreadBtn" class="mag-adm-btn">+ Spread (+2p)</button>
                  </div>
                  <div id="adminPagesMap" style="display:flex;flex-direction:column;gap:6px;max-height:280px;overflow-y:auto;padding-right:4px;"></div>
                </div>

                <div class="mag-admin-subbox-red">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <h3 class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;margin:0;display:flex;align-items:center;gap:6px;">
                      <span style="width:7px;height:7px;border-radius:9999px;background:#ff2438;"></span>
                      <span>3. QR CODE (PNG ALTERÁVEL)</span>
                    </h3>
                    <span class="mag-pill-badge" style="font-size:8.5px;">ALPHA PNG</span>
                  </div>

                  <div id="qrDropzone" class="slot-dropzone" style="border:1px dashed #57141f;border-radius:10px;padding:10px;background:#0c0c11;display:flex;align-items:center;gap:10px;">
                    <div class="alpha-checker" style="width:62px;height:62px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);display:flex;align-items:center;justify-content:center;padding:4px;flex-shrink:0;overflow:hidden;">
                      <img id="admQrPreviewImg" src="" alt="QR PNG" style="max-width:100%;max-height:100%;object-fit:contain;" />
                    </div>
                    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
                      <div class="font-rajdhani" style="font-size:10.5px;font-weight:700;color:#d1d5db;">Suba seu PNG transparente (ou arraste)</div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <label class="mag-adm-btn red" style="cursor:pointer;">
                          Upload PNG
                          <input id="admQrFileInput" type="file" accept="image/png,image/webp,image/svg+xml,image/*" style="display:none;" />
                        </label>
                        <button type="button" id="admQrResetBtn" class="mag-adm-btn">Padrão</button>
                      </div>
                    </div>
                  </div>

                  <label style="display:flex;align-items:center;justify-content:space-between;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#e5e7eb;cursor:pointer;">
                    <span>Exibir QR Code na CAPA</span>
                    <input id="admQrShowCover" type="checkbox" style="accent-color:#e6192e;" />
                  </label>
                  <label style="display:flex;align-items:center;justify-content:space-between;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#e5e7eb;cursor:pointer;">
                    <span>Exibir QR Code na CONTRACAPA</span>
                    <input id="admQrShowBack" type="checkbox" style="accent-color:#e6192e;" />
                  </label>

                  <div>
                    <span class="mag-adm-label">Estilo do Fundo do QR</span>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">
                      <button type="button" id="qrStyleTransparent" class="mag-adm-btn">Transparente</button>
                      <button type="button" id="qrStyleWhite" class="mag-adm-btn">Box Branco</button>
                      <button type="button" id="qrStyleDark" class="mag-adm-btn">Dark Neon</button>
                    </div>
                  </div>

                  <div>
                    <div style="display:flex;justify-content:space-between;font-family:'Rajdhani',sans-serif;font-size:10.5px;font-weight:700;color:#d1d5db;text-transform:uppercase;margin-bottom:2px;">
                      <span>Tamanho do QR Code</span>
                      <span id="admQrSizeVal" style="color:#ff2438;">68px</span>
                    </div>
                    <input id="admQrSize" type="range" min="48" max="120" value="68" style="width:100%;accent-color:#e6192e;" />
                  </div>

                  <div>
                    <label class="mag-adm-label" for="admQrLabel">Texto abaixo do QR</label>
                    <input id="admQrLabel" type="text" class="mag-adm-input" placeholder="SCAN // WOTANRACE.ORG" />
                  </div>
                </div>

                <div class="mag-admin-panel">
                  <h3 class="font-orbitron" style="font-size:11.5px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">4. DADOS DA EDIÇÃO</h3>
                  <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;">
                    <div>
                      <label class="mag-adm-label" for="admIssNum">Número</label>
                      <input id="admIssNum" type="text" class="mag-adm-input" />
                    </div>
                    <div>
                      <label class="mag-adm-label" for="admIssTag">Tag / Selo</label>
                      <input id="admIssTag" type="text" class="mag-adm-input" />
                    </div>
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admIssTitle">Título da Revista</label>
                    <input id="admIssTitle" type="text" class="mag-adm-input" />
                  </div>
                  <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
                    <div>
                      <label class="mag-adm-label" for="admIssSub">Subtítulo</label>
                      <input id="admIssSub" type="text" class="mag-adm-input" />
                    </div>
                    <div>
                      <label class="mag-adm-label" for="admIssDate">Ano</label>
                      <input id="admIssDate" type="text" class="mag-adm-input" />
                    </div>
                  </div>
                  <div>
                    <span class="mag-adm-label">Cor de Destaque</span>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <input id="admIssColor" type="color" style="width:32px;height:32px;border-radius:6px;background:transparent;border:1px solid #252530;cursor:pointer;" />
                      <div style="display:flex;gap:6px;">
                        <button type="button" data-accent-pick="#e6192e" style="width:22px;height:22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.3);background:#e6192e;cursor:pointer;"></button>
                        <button type="button" data-accent-pick="#ff2438" style="width:22px;height:22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.3);background:#ff2438;cursor:pointer;"></button>
                        <button type="button" data-accent-pick="#00e5ff" style="width:22px;height:22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.3);background:#00e5ff;cursor:pointer;"></button>
                        <button type="button" data-accent-pick="#39ff14" style="width:22px;height:22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.3);background:#39ff14;cursor:pointer;"></button>
                        <button type="button" data-accent-pick="#f59e0b" style="width:22px;height:22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.3);background:#f59e0b;cursor:pointer;"></button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- COL 2: TEMPLATES + NANO BANANA SLOTS + PROPORTION + NUMBERING + TEXTS -->
              <div class="mag-admin-panel">
                <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #252530;padding-bottom:8px;">
                  <div>
                    <h3 class="font-orbitron" style="font-size:13px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">EDITOR DA PÁGINA SELECIONADA</h3>
                    <p id="adminEditingPageLabel" class="font-rajdhani" style="font-size:12px;font-weight:700;color:#ff2438;margin:2px 0 0;text-transform:uppercase;">CAPA</p>
                  </div>
                  <span id="adminSlotCountBadge" class="mag-pill-badge">1 SLOT</span>
                </div>

                <div class="mag-admin-subbox" style="border-color:rgba(87,20,31,0.7);">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span id="adminTemplateSectionTitle" class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">TEMPLATES DE CAPA</span>
                    <span id="adminTemplateTypeBadge" class="mag-pill-badge" style="font-size:9.5px;">EXCLUSIVO CAPA</span>
                  </div>
                  <div id="adminGridPicker" class="mag-tpl-grid"></div>
                </div>

                <div>
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                    <span class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">⚡ NANO BANANA (IA) &amp; UPLOAD DE IMAGENS</span>
                    <span class="font-rajdhani" style="font-size:10.5px;color:#9ca3af;">gemini-3.1-flash-image</span>
                  </div>
                  <div id="adminSlotsContainer" style="display:flex;flex-direction:column;gap:10px;"></div>
                </div>

                <div class="mag-admin-subbox">
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <div>
                      <div style="display:flex;justify-content:space-between;font-family:'Rajdhani',sans-serif;font-size:10.5px;font-weight:700;color:#d1d5db;text-transform:uppercase;">
                        <span>Proporção Principal</span>
                        <span id="admRatioVal" style="color:#ff2438;">56%</span>
                      </div>
                      <input id="admPageRatio" type="range" min="35" max="75" value="56" style="width:100%;accent-color:#e6192e;" />
                    </div>
                    <div>
                      <span class="mag-adm-label">Espaçamento (Gap)</span>
                      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">
                        <button type="button" id="gapBtnCompact" class="mag-adm-btn">Compacto</button>
                        <button type="button" id="gapBtnNormal" class="mag-adm-btn">Normal</button>
                        <button type="button" id="gapBtnEditorial" class="mag-adm-btn">Editorial</button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <span class="mag-adm-label">Tema Visual da Página</span>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
                      <button type="button" id="themeBtnDark" class="mag-adm-btn">Dark Zine</button>
                      <button type="button" id="themeBtnNoir" class="mag-adm-btn">Noir Contraste</button>
                      <button type="button" id="themeBtnPaper" class="mag-adm-btn">Papel Claro</button>
                    </div>
                  </div>
                </div>

                <div class="mag-admin-subbox-red">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">NUMERAÇÃO DE PÁGINAS</span>
                    <span id="admNumPosPill" class="mag-pill-badge" style="font-size:9px;">INFERIOR</span>
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                    <button type="button" id="numPosTopBtn" class="mag-adm-btn">⬆ SUPERIOR</button>
                    <button type="button" id="numPosBottomBtn" class="mag-adm-btn">⬇ INFERIOR</button>
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <select id="admNumFormat" class="mag-adm-select">
                      <option value="simple">Simples (02)</option>
                      <option value="fraction">Fracionado (02 / 08)</option>
                      <option value="editorial">Editorial (PÁG. 02 / 08 • WOTAN)</option>
                    </select>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                      <button type="button" id="numAlignOuterBtn" class="mag-adm-btn">Externos</button>
                      <button type="button" id="numAlignCenterBtn" class="mag-adm-btn">Centro</button>
                    </div>
                  </div>
                  <div style="display:flex;gap:14px;flex-wrap:wrap;padding-top:4px;border-top:1px solid rgba(87,20,31,0.5);">
                    <label style="display:flex;align-items:center;gap:6px;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#e5e7eb;cursor:pointer;">
                      <input id="admNumShowInternal" type="checkbox" style="accent-color:#e6192e;" />
                      <span>Páginas internas</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:6px;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#d1d5db;cursor:pointer;">
                      <input id="admNumShowCovers" type="checkbox" style="accent-color:#e6192e;" />
                      <span>Capa / Contracapa</span>
                    </label>
                  </div>
                </div>

                <div class="mag-admin-subbox">
                  <div class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">TÍTULO &amp; TEXTOS DA PÁGINA</div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div>
                      <label class="mag-adm-label" for="admPageKicker">Kicker / Tag</label>
                      <input id="admPageKicker" type="text" class="mag-adm-input" />
                    </div>
                    <div>
                      <label class="mag-adm-label" for="admPageFooter">Rodapé / Seção</label>
                      <input id="admPageFooter" type="text" class="mag-adm-input" />
                    </div>
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageTitle">Título Principal</label>
                    <input id="admPageTitle" type="text" class="mag-adm-input" />
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageSubtitle">Subtítulo / Chamada</label>
                    <input id="admPageSubtitle" type="text" class="mag-adm-input" />
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageBody">Texto Editorial</label>
                    <textarea id="admPageBody" rows="3" class="mag-adm-textarea"></textarea>
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageQuote">Citação / Pull-Quote</label>
                    <input id="admPageQuote" type="text" class="mag-adm-input" />
                  </div>
                </div>

                <div class="mag-admin-subbox">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <span class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">MÉTRICAS / SPECS (ATÉ 4)</span>
                    <label style="display:flex;align-items:center;gap:6px;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#d1d5db;cursor:pointer;">
                      <input id="admShowStats" type="checkbox" style="accent-color:#e6192e;" />
                      <span>Exibir métricas</span>
                    </label>
                  </div>
                  <div id="admStatsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"></div>
                </div>

                <div class="mag-admin-subbox">
                  <div class="font-orbitron" style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;">EXTRAS DE CAPA &amp; CONTRACAPA</div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div>
                      <label class="mag-adm-label" for="admPageBadge">Selo / Badge</label>
                      <input id="admPageBadge" type="text" class="mag-adm-input" placeholder="10.0★" />
                    </div>
                    <div>
                      <label class="mag-adm-label" for="admPageSocials">Redes Sociais</label>
                      <input id="admPageSocials" type="text" class="mag-adm-input" />
                    </div>
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageHeadlines">Chamadas / Índice (1 por linha)</label>
                    <textarea id="admPageHeadlines" rows="2" class="mag-adm-textarea"></textarea>
                  </div>
                  <div>
                    <label class="mag-adm-label" for="admPageCredits">Créditos / Expediente</label>
                    <input id="admPageCredits" type="text" class="mag-adm-input" />
                  </div>
                </div>
              </div>

              <!-- COL 3: LIVE 1:1 PREVIEW + ONLINE MODERATION -->
              <div style="display:flex;flex-direction:column;gap:14px;position:sticky;top:14px;">
                <div class="mag-admin-panel">
                  <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #252530;padding-bottom:8px;">
                    <div>
                      <h3 class="font-orbitron" style="font-size:11.5px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">LIVE PREVIEW 1:1</h3>
                      <p id="adminPreviewSub" class="font-rajdhani" style="font-size:11px;font-weight:600;color:#9ca3af;margin:2px 0 0;">Tempo real</p>
                    </div>
                    <span id="adminPreviewBadge" class="mag-pill-badge">PÁG 01</span>
                  </div>

                  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;background:#0f0f15;border:1px solid #252530;border-radius:10px;padding:6px 8px;">
                    <div style="display:flex;gap:4px;">
                      <button type="button" id="prevModeSingle" class="mag-adm-btn red">Página Isolada</button>
                      <button type="button" id="prevModeSpread" class="mag-adm-btn">Spread A+B</button>
                    </div>
                    <div style="display:flex;gap:4px;">
                      <button type="button" id="quickNumTop" class="mag-adm-btn">⬆ TOPO</button>
                      <button type="button" id="quickNumBottom" class="mag-adm-btn">⬇ BASE</button>
                    </div>
                  </div>

                  <div id="adminLivePreview" style="width:100%;"></div>
                </div>

                <div class="mag-admin-panel">
                  <div style="display:flex;align-items:center;justify-content:space-between;">
                    <h3 class="font-orbitron" style="font-size:11.5px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">MODERAÇÃO DE CHAT (ONLINE)</h3>
                    <span id="adminModCount" class="mag-pill-badge">0</span>
                  </div>
                  <div id="adminModList" style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;"></div>
                </div>
              </div>
            </div>
          </div>
          ${footer}
        </div>
      `;
    }

    function ensureStudioModals() {
      if (!document.getElementById('magConfirmModal')) {
        document.body.insertAdjacentHTML('beforeend', `
          <div id="magConfirmModal" class="mag-modal-backdrop" role="dialog" aria-modal="true">
            <div style="background:#0e0e14;border:1px solid #57141f;border-radius:16px;max-width:380px;width:100%;padding:18px;box-shadow:0 0 40px rgba(230,25,46,0.3);display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <h3 id="magConfirmTitle" class="font-orbitron" style="font-size:13px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">CONFIRMAR AÇÃO</h3>
                <button type="button" id="magConfirmClose" style="background:none;border:0;color:#9ca3af;font-size:20px;cursor:pointer;">&times;</button>
              </div>
              <p id="magConfirmMessage" style="font-size:12px;color:#d1d5db;line-height:1.5;margin:0;"></p>
              <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button type="button" id="magConfirmCancel" class="mag-adm-btn">Cancelar</button>
                <button type="button" id="magConfirmOk" class="mag-adm-btn red">Confirmar</button>
              </div>
            </div>
          </div>
          <div id="magGeminiKeyModal" class="mag-modal-backdrop" role="dialog" aria-modal="true">
            <div style="background:#0e0e14;border:1px solid #57141f;border-radius:16px;max-width:420px;width:100%;padding:18px;box-shadow:0 0 40px rgba(230,25,46,0.3);display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <h3 class="font-orbitron" style="font-size:13px;font-weight:700;color:#fff;margin:0;text-transform:uppercase;">🔑 NANO BANANA // GEMINI API KEY</h3>
                <button type="button" id="magGeminiClose" style="background:none;border:0;color:#9ca3af;font-size:20px;cursor:pointer;">&times;</button>
              </div>
              <p style="font-size:12px;color:#d1d5db;line-height:1.5;margin:0;">Informe sua chave do Google AI Studio para gerar capas e fotos via Nano Banana. Somente o Owner Admin autenticado pode usar.</p>
              <input id="magGeminiKeyInput" type="password" class="mag-adm-input" placeholder="AIzaSy..." />
              <label style="display:flex;align-items:center;gap:8px;font-family:'Rajdhani',sans-serif;font-size:11.5px;font-weight:700;color:#d1d5db;cursor:pointer;">
                <input id="magGeminiSaveServer" type="checkbox" checked style="accent-color:#e6192e;" />
                <span>Salvar no servidor Google Apps Script (PropertiesService)</span>
              </label>
              <div style="display:flex;justify-content:flex-end;gap:8px;">
                <button type="button" id="magGeminiCancel" class="mag-adm-btn">Cancelar</button>
                <button type="button" id="magGeminiSaveBtn" class="mag-adm-btn red">Salvar Chave</button>
              </div>
            </div>
          </div>
        `);

        document.getElementById('magConfirmClose').addEventListener('click', closeConfirmModal);
        document.getElementById('magConfirmCancel').addEventListener('click', closeConfirmModal);
        document.getElementById('magConfirmOk').addEventListener('click', () => {
          if (confirmCallback) confirmCallback();
          closeConfirmModal();
        });
        document.getElementById('magGeminiClose').addEventListener('click', closeGeminiKeyModal);
        document.getElementById('magGeminiCancel').addEventListener('click', closeGeminiKeyModal);
      }
    }

    function openConfirmModal(title, message, onConfirm) {
      ensureStudioModals();
      document.getElementById('magConfirmTitle').textContent = title;
      document.getElementById('magConfirmMessage').textContent = message;
      confirmCallback = onConfirm;
      document.getElementById('magConfirmModal').classList.add('open');
    }
    function closeConfirmModal() {
      const m = document.getElementById('magConfirmModal');
      if (m) m.classList.remove('open');
      confirmCallback = null;
    }

    let pendingGeminiCallback = null;
    function openGeminiKeyModal(onSaved) {
      ensureStudioModals();
      pendingGeminiCallback = onSaved || null;
      const inp = document.getElementById('magGeminiKeyInput');
      if (inp) inp.value = localStorage.getItem(STORAGE_GEMINI_KEY_LOCAL) || '';
      const saveBtn = document.getElementById('magGeminiSaveBtn');
      saveBtn.onclick = async () => {
        const keyVal = String(inp ? inp.value : '').trim();
        if (!keyVal) { showToast('Cole uma API Key válida.'); return; }
        localStorage.setItem(STORAGE_GEMINI_KEY_LOCAL, keyVal);
        const saveServer = document.getElementById('magGeminiSaveServer')?.checked;
        if (saveServer) {
          try {
            saveBtn.disabled = true;
            await apiPostAction({
              action: 'generateMagazineImage',
              sessionToken: vaultState.sessionToken,
              apiKey: keyVal,
              saveApiKey: true,
              prompt: NANO_PRESETS[0].prompt
            });
            state.hasServerGeminiKey = true;
          } catch (e) {} finally {
            saveBtn.disabled = false;
          }
        }
        closeGeminiKeyModal();
        refreshAdminPanels();
        showToast('Gemini API Key salva!');
        if (pendingGeminiCallback) pendingGeminiCallback();
      };
      document.getElementById('magGeminiKeyModal').classList.add('open');
    }
    function closeGeminiKeyModal() {
      const m = document.getElementById('magGeminiKeyModal');
      if (m) m.classList.remove('open');
      pendingGeminiCallback = null;
    }

    function wireAdminStaticBindings() {
      const bindClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      bindClick('btnGenAllCoversTop', generateAllIssueCovers);
      bindClick('btnGeminiKeyCfg', () => openGeminiKeyModal());
      bindClick('btnPublishOnlineTop', () => pushMagazinesOnline(true));
      bindClick('btnExportJsonTop', exportJSON);
      bindClick('btnResetDefaultTop', requestResetDefault);
      bindClick('btnSaveAndGoFinal', async () => {
        await pushMagazinesOnline(false);
        switchReaderAdminTab('reader');
        showToast('Alterações aplicadas no livro 3D!');
      });

      const impInp = document.getElementById('inputImportJsonTop');
      if (impInp) impInp.addEventListener('change', importJSON);

      bindClick('admAddIssueBtn', adminAddIssue);
      bindClick('admDuplicateIssueBtn', adminDuplicateIssue);
      bindClick('admDeleteIssueBtn', requestDeleteIssue);
      bindClick('admAddSpreadBtn', adminAddSpread);

      const qrInp = document.getElementById('admQrFileInput');
      if (qrInp) qrInp.addEventListener('change', (e) => { processQrPngFile(e.target.files?.[0]); e.target.value = ''; });
      const qrDz = document.getElementById('qrDropzone');
      if (qrDz) {
        qrDz.addEventListener('dragover', (e) => { e.preventDefault(); qrDz.classList.add('drag-over'); });
        qrDz.addEventListener('dragleave', () => qrDz.classList.remove('drag-over'));
        qrDz.addEventListener('drop', (e) => { e.preventDefault(); qrDz.classList.remove('drag-over'); processQrPngFile(e.dataTransfer.files?.[0]); });
      }
      bindClick('admQrResetBtn', resetQrToDefault);
      const qrShowCover = document.getElementById('admQrShowCover');
      if (qrShowCover) qrShowCover.addEventListener('change', (e) => updateQrField('showOnCover', e.target.checked));
      const qrShowBack = document.getElementById('admQrShowBack');
      if (qrShowBack) qrShowBack.addEventListener('change', (e) => updateQrField('showOnBack', e.target.checked));
      bindClick('qrStyleTransparent', () => updateQrField('style', 'transparent'));
      bindClick('qrStyleWhite', () => updateQrField('style', 'white'));
      bindClick('qrStyleDark', () => updateQrField('style', 'dark'));
      const qrSize = document.getElementById('admQrSize');
      if (qrSize) qrSize.addEventListener('input', (e) => updateQrSize(e.target.value));
      const qrLbl = document.getElementById('admQrLabel');
      if (qrLbl) qrLbl.addEventListener('input', (e) => updateQrField('label', e.target.value));

      const bindIssInput = (id, field) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', (e) => updateIssueField(field, e.target.value));
      };
      bindIssInput('admIssNum', 'num');
      bindIssInput('admIssTag', 'tag');
      bindIssInput('admIssTitle', 'title');
      bindIssInput('admIssSub', 'subtitle');
      bindIssInput('admIssDate', 'date');
      bindIssInput('admIssColor', 'accent');
      document.querySelectorAll('[data-accent-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
          const hex = btn.dataset.accentPick;
          const col = document.getElementById('admIssColor');
          if (col) col.value = hex;
          updateIssueField('accent', hex);
        });
      });

      const ratioInp = document.getElementById('admPageRatio');
      if (ratioInp) ratioInp.addEventListener('input', (e) => updatePageRatio(e.target.value));
      bindClick('gapBtnCompact', () => updatePageField('gap', 'compact'));
      bindClick('gapBtnNormal', () => updatePageField('gap', 'normal'));
      bindClick('gapBtnEditorial', () => updatePageField('gap', 'editorial'));
      bindClick('themeBtnDark', () => updatePageField('theme', 'dark'));
      bindClick('themeBtnNoir', () => updatePageField('theme', 'noir'));
      bindClick('themeBtnPaper', () => updatePageField('theme', 'paper'));

      bindClick('numPosTopBtn', () => updateNumberingField('position', 'top'));
      bindClick('numPosBottomBtn', () => updateNumberingField('position', 'bottom'));
      bindClick('quickNumTop', () => updateNumberingField('position', 'top'));
      bindClick('quickNumBottom', () => updateNumberingField('position', 'bottom'));
      const numFmt = document.getElementById('admNumFormat');
      if (numFmt) numFmt.addEventListener('change', (e) => updateNumberingField('format', e.target.value));
      bindClick('numAlignOuterBtn', () => updateNumberingField('align', 'outer'));
      bindClick('numAlignCenterBtn', () => updateNumberingField('align', 'center'));
      const numShowInt = document.getElementById('admNumShowInternal');
      if (numShowInt) numShowInt.addEventListener('change', (e) => updateNumberingField('showInternal', e.target.checked));
      const numShowCov = document.getElementById('admNumShowCovers');
      if (numShowCov) numShowCov.addEventListener('change', (e) => updateNumberingField('showCovers', e.target.checked));

      const bindPageInput = (id, field) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', (e) => updatePageField(field, e.target.value));
      };
      bindPageInput('admPageKicker', 'kicker');
      bindPageInput('admPageFooter', 'footer');
      bindPageInput('admPageTitle', 'title');
      bindPageInput('admPageSubtitle', 'subtitle');
      bindPageInput('admPageBody', 'body');
      bindPageInput('admPageQuote', 'quote');
      bindPageInput('admPageBadge', 'badge');
      bindPageInput('admPageSocials', 'socials');
      bindPageInput('admPageHeadlines', 'headlines');
      bindPageInput('admPageCredits', 'credits');

      const showStats = document.getElementById('admShowStats');
      if (showStats) showStats.addEventListener('change', (e) => updatePageField('showStats', e.target.checked));

      bindClick('prevModeSingle', () => { state.adminPreviewMode = 'single'; renderAdminPreview(); });
      bindClick('prevModeSpread', () => { state.adminPreviewMode = 'spread'; renderAdminPreview(); });
    }

    function refreshAdminPanels() {
      if (state.viewMode !== 'admin' || !isAdminAllowed()) return;
      const issue = getCurrentIssue();
      if (state.adminPageIndex >= issue.pages.length) state.adminPageIndex = 0;
      renderAdminIssuesList();
      renderAdminQrPanel();
      renderAdminNumberingPanel();
      renderAdminGlobalFields();
      renderAdminPagesMap();
      renderAdminPageEditor();
      renderAdminPreview();
      renderAdminModeration();
    }

    function renderAdminIssuesList() {
      const list = document.getElementById('adminIssuesList');
      if (!list) return;
      list.innerHTML = state.issues.map((iss, idx) => `
        <button type="button" data-adm-issue="${idx}" class="mag-adm-btn ${idx === state.issueIndex ? 'red' : ''}" style="display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;">
          <span style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span style="width:10px;height:10px;border-radius:9999px;background:${iss.accent};flex-shrink:0;"></span>
            <span class="font-orbitron" style="font-size:10px;">${escapeHtml(iss.num)}</span>
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(iss.title)}</span>
          </span>
          <span style="font-size:10px;opacity:0.75;">${iss.pages.length}p</span>
        </button>`).join('');
      list.querySelectorAll('[data-adm-issue]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.issueIndex = Number(btn.dataset.admIssue);
          state.adminPageIndex = 0;
          state.desktopSheet = 0;
          state.mobilePage = 0;
          refreshAdminPanels();
          loadAdminIssueComments();
        });
      });
    }

    function renderAdminQrPanel() {
      const iss = getCurrentIssue();
      const qr = iss.qr || { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG' };
      const prev = document.getElementById('admQrPreviewImg');
      if (prev) prev.src = getIssueQrImageSrc(iss);
      const c1 = document.getElementById('admQrShowCover'); if (c1) c1.checked = qr.showOnCover !== false;
      const c2 = document.getElementById('admQrShowBack'); if (c2) c2.checked = qr.showOnBack !== false;
      const sz = document.getElementById('admQrSize'); if (sz) sz.value = qr.size || 68;
      const szv = document.getElementById('admQrSizeVal'); if (szv) szv.textContent = `${qr.size || 68}px`;
      const lbl = document.getElementById('admQrLabel'); if (lbl) lbl.value = qr.label || '';

      const setSty = (id, match) => { const el = document.getElementById(id); if (el) el.className = `mag-adm-btn ${match ? 'red' : ''}`; };
      setSty('qrStyleTransparent', qr.style === 'transparent');
      setSty('qrStyleWhite', (qr.style || 'white') === 'white');
      setSty('qrStyleDark', qr.style === 'dark');
    }

    function updateQrField(field, value) {
      const iss = getCurrentIssue();
      if (!iss.qr) iss.qr = { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG' };
      iss.qr[field] = value;
      queueCloudSync();
      renderAdminQrPanel();
      renderAdminPreview();
    }

    function updateQrSize(val) {
      const szv = document.getElementById('admQrSizeVal');
      if (szv) szv.textContent = `${val}px`;
      updateQrField('size', Number(val));
    }

    function processQrPngFile(file) {
      if (!file || !file.type.startsWith('image/')) {
        showToast('Selecione uma imagem PNG/WebP/SVG válida.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = async () => {
          const maxDim = 512;
          let w = img.width, h = img.height;
          let finalPngUrl = ev.target.result;
          if (w > maxDim || h > maxDim || !finalPngUrl.startsWith('data:image/png')) {
            if (w > maxDim || h > maxDim) {
              if (w > h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
              else { w = Math.round(w * (maxDim / h)); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx2 = canvas.getContext('2d');
            ctx2.clearRect(0, 0, w, h);
            ctx2.drawImage(img, 0, 0, w, h);
            finalPngUrl = canvas.toDataURL('image/png');
          }
          const iss = getCurrentIssue();
          const mediaKey = `qr_${iss.id}_${Date.now()}`;
          await saveMediaToDB(mediaKey, finalPngUrl);
          iss.qr.mediaKey = mediaKey;
          iss.qr.dataUrl = '';
          saveLocalIssueCache();
          await uploadSingleMediaOnline(mediaKey, finalPngUrl);
          queueCloudSync(true);
          renderAdminQrPanel();
          renderAdminPreview();
          showToast('QR Code PNG salvo online!');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    async function resetQrToDefault() {
      const iss = getCurrentIssue();
      if (iss.qr && iss.qr.mediaKey) await deleteMediaFromDB(iss.qr.mediaKey);
      iss.qr.mediaKey = '';
      iss.qr.dataUrl = '';
      queueCloudSync(true);
      renderAdminQrPanel();
      renderAdminPreview();
      showToast('QR Code restaurado.');
    }

    function renderAdminNumberingPanel() {
      const cfgNum = getCurrentIssue().numbering || { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false };
      const isTop = cfgNum.position === 'top';
      const pill = document.getElementById('admNumPosPill');
      if (pill) pill.textContent = isTop ? 'SUPERIOR' : 'INFERIOR';
      const setBtn = (id, active) => { const el = document.getElementById(id); if (el) el.className = `mag-adm-btn ${active ? 'red' : ''}`; };
      setBtn('numPosTopBtn', isTop);
      setBtn('numPosBottomBtn', !isTop);
      setBtn('quickNumTop', isTop);
      setBtn('quickNumBottom', !isTop);
      const fmt = document.getElementById('admNumFormat');
      if (fmt) fmt.value = cfgNum.format || 'editorial';
      const isOuter = cfgNum.align !== 'center';
      setBtn('numAlignOuterBtn', isOuter);
      setBtn('numAlignCenterBtn', !isOuter);
      const c1 = document.getElementById('admNumShowInternal'); if (c1) c1.checked = cfgNum.showInternal !== false;
      const c2 = document.getElementById('admNumShowCovers'); if (c2) c2.checked = Boolean(cfgNum.showCovers);
    }

    function updateNumberingField(field, value) {
      const iss = getCurrentIssue();
      if (!iss.numbering) iss.numbering = { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false };
      iss.numbering[field] = value;
      queueCloudSync();
      renderAdminNumberingPanel();
      renderAdminPreview();
    }

    function renderAdminGlobalFields() {
      const iss = getCurrentIssue();
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setV('admIssNum', iss.num);
      setV('admIssTag', iss.tag);
      setV('admIssTitle', iss.title);
      setV('admIssSub', iss.subtitle);
      setV('admIssDate', iss.date);
      const col = document.getElementById('admIssColor'); if (col) col.value = iss.accent || '#e6192e';
    }

    function updateIssueField(field, value) {
      getCurrentIssue()[field] = value;
      queueCloudSync();
      renderAdminIssuesList();
      renderAdminPreview();
    }

    function adminAddIssue() {
      const nextNum = `#${String(state.issues.length + 1).padStart(2, '0')}`;
      state.issues.push({
        id: 'mag_' + Date.now(),
        num: nextNum,
        status: 'NEW',
        title: `NOVA EDIÇÃO ${nextNum}`,
        subtitle: 'Edição Noir NFSU2',
        accent: '#e6192e',
        tag: 'STREET ZINE',
        date: '2027',
        qr: { showOnCover: true, showOnBack: true, style: 'white', size: 68, label: 'SCAN // WOTANRACE.ORG', mediaKey: '', dataUrl: '' },
        numbering: { position: 'bottom', format: 'editorial', align: 'outer', showInternal: true, showCovers: false },
        pages: [
          createPage({ layout: 'cover-fullbleed', title: `NOVA EDIÇÃO ${nextNum}`, subtitle: 'SUBTÍTULO DA CAPA', slots: [createSlot(0, '', 'assets/mag_bayview.jpg', false)] }),
          createPage({ layout: 'content-bento-3', kicker: 'LADO A', title: 'GALERIA BENTO', slots: [createSlot(1, '', 'assets/mag_mw.jpg'), createSlot(2, '', 'assets/mag_classic.jpg'), createSlot(3, '', 'assets/header_league2027.jpg')] }),
          createPage({ layout: 'content-mosaic-2x2', kicker: 'LADO B', title: 'MOSAICO 2X2', slots: [createSlot(0, '', 'assets/mag_bayview.jpg'), createSlot(1, '', 'assets/mag_mw.jpg'), createSlot(2, '', 'assets/mag_classic.jpg'), createSlot(3, '', 'assets/header_mw.jpg')] }),
          createPage({ layout: 'back-classic', kicker: 'CONTRACAPA', title: 'WOTAN RACE', subtitle: 'Street Zine Official', slots: [createSlot(0, '', 'assets/mag_bayview.jpg', true)] })
        ]
      });
      state.issueIndex = state.issues.length - 1;
      state.adminPageIndex = 0;
      queueCloudSync(true);
      refreshAdminPanels();
      showToast(`Edição ${nextNum} criada!`);
    }

    function adminDuplicateIssue() {
      const orig = getCurrentIssue();
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = 'mag_' + Date.now();
      copy.num = `#${String(state.issues.length + 1).padStart(2, '0')}`;
      copy.title = `${orig.title} (CÓPIA)`;
      state.issues.push(copy);
      state.issueIndex = state.issues.length - 1;
      state.adminPageIndex = 0;
      queueCloudSync(true);
      refreshAdminPanels();
      showToast('Edição duplicada!');
    }

    function requestDeleteIssue() {
      if (state.issues.length <= 1) { showToast('Mantenha pelo menos 1 edição ativa.'); return; }
      const iss = getCurrentIssue();
      openConfirmModal('EXCLUIR EDIÇÃO', `Excluir "${iss.num} — ${iss.title}"?`, () => {
        state.issues.splice(state.issueIndex, 1);
        state.issueIndex = Math.max(0, state.issueIndex - 1);
        state.adminPageIndex = 0;
        queueCloudSync(true);
        refreshAdminPanels();
        showToast('Edição excluída.');
      });
    }

    function renderAdminPagesMap() {
      const iss = getCurrentIssue();
      const map = document.getElementById('adminPagesMap');
      if (!map) return;
      const total = iss.pages.length;

      let html = `
        <button type="button" data-adm-page="0" class="mag-adm-btn ${state.adminPageIndex === 0 ? 'red' : ''}" style="display:flex;align-items:center;justify-content:space-between;width:100%;">
          <span>CAPA (01)</span>
          <span style="font-size:9px;opacity:0.85;">${escapeHtml(getTemplateMeta(iss.pages[0].layout).name)}</span>
        </button>`;

      for (let i = 1; i < total - 1; i += 2) {
        const spreadNum = Math.floor(i / 2) + 1;
        const canRemove = total > 4;
        html += `
          <div style="background:#101016;border:1px solid #252530;border-radius:8px;padding:6px;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px;">
              <span class="font-orbitron" style="font-size:9px;color:#9ca3af;">SPREAD ${spreadNum} (${String(i + 1).padStart(2, '0')}–${String(i + 2).padStart(2, '0')})</span>
              ${canRemove ? `<button type="button" data-del-spread="${i}" style="background:none;border:0;color:#ff2438;font-family:'Rajdhani',sans-serif;font-weight:700;font-size:10px;cursor:pointer;">Remover</button>` : ''}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
              <button type="button" data-adm-page="${i}" class="mag-adm-btn ${state.adminPageIndex === i ? 'red' : ''}" style="text-align:left;">
                <div class="font-orbitron" style="font-size:8.5px;opacity:0.8;">A • PÁG ${String(i + 1).padStart(2, '0')}</div>
                <div style="font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(getTemplateMeta(iss.pages[i].layout).name)}</div>
              </button>
              <button type="button" data-adm-page="${i + 1}" class="mag-adm-btn ${state.adminPageIndex === i + 1 ? 'red' : ''}" style="text-align:left;">
                <div class="font-orbitron" style="font-size:8.5px;opacity:0.8;">B • PÁG ${String(i + 2).padStart(2, '0')}</div>
                <div style="font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(getTemplateMeta(iss.pages[i + 1].layout).name)}</div>
              </button>
            </div>
          </div>`;
      }

      const lastIdx = total - 1;
      html += `
        <button type="button" data-adm-page="${lastIdx}" class="mag-adm-btn ${state.adminPageIndex === lastIdx ? 'red' : ''}" style="display:flex;align-items:center;justify-content:space-between;width:100%;">
          <span>CONTRACAPA (${String(total).padStart(2, '0')})</span>
          <span style="font-size:9px;opacity:0.85;">${escapeHtml(getTemplateMeta(iss.pages[lastIdx].layout).name)}</span>
        </button>`;
      map.innerHTML = html;

      map.querySelectorAll('[data-adm-page]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.adminPageIndex = Number(btn.dataset.admPage);
          renderAdminPagesMap();
          renderAdminPageEditor();
          renderAdminPreview();
        });
      });
      map.querySelectorAll('[data-del-spread]').forEach(btn => {
        btn.addEventListener('click', () => requestRemoveSpread(Number(btn.dataset.delSpread)));
      });
    }

    function adminAddSpread() {
      const iss = getCurrentIssue();
      const insertAt = iss.pages.length - 1;
      iss.pages.splice(
        insertAt, 0,
        createPage({ layout: 'content-split-lr', kicker: 'NOVO SPREAD // LADO A', title: 'PÁGINA LADO A', slots: [createSlot(3, '', 'assets/header_mw.jpg')] }),
        createPage({ layout: 'content-bento-3', kicker: 'NOVO SPREAD // LADO B', title: 'PÁGINA LADO B', slots: [createSlot(0, '', 'assets/mag_bayview.jpg'), createSlot(1, '', 'assets/mag_mw.jpg'), createSlot(2, '', 'assets/mag_classic.jpg')] })
      );
      state.adminPageIndex = insertAt;
      queueCloudSync(true);
      refreshAdminPanels();
      showToast('Novo spread (+2 páginas) adicionado!');
    }

    function requestRemoveSpread(startIdx) {
      const iss = getCurrentIssue();
      if (iss.pages.length <= 4) { showToast('Mantenha pelo menos 1 spread interno.'); return; }
      openConfirmModal('REMOVER SPREAD', 'Remover estas 2 páginas internas?', () => {
        iss.pages.splice(startIdx, 2);
        state.adminPageIndex = Math.min(state.adminPageIndex, iss.pages.length - 1);
        queueCloudSync(true);
        refreshAdminPanels();
        showToast('Spread removido.');
      });
    }

    function renderAdminPageEditor() {
      const iss = getCurrentIssue();
      const p = iss.pages[state.adminPageIndex];
      const total = iss.pages.length;
      const numStr = String(state.adminPageIndex + 1).padStart(2, '0');
      const role = state.adminPageIndex === 0 ? 'CAPA' : state.adminPageIndex === total - 1 ? 'CONTRACAPA' : (state.adminPageIndex % 2 === 1 ? 'LADO A' : 'LADO B');
      const roleGroup = getTemplatesForRole(state.adminPageIndex, total);
      const tpl = getTemplateMeta(p.layout);

      const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
      setTxt('adminEditingPageLabel', `${role} (PÁG. ${numStr}/${String(total).padStart(2, '0')}) • ${tpl.name}`);
      setTxt('adminPreviewBadge', `PÁG. ${numStr} • ${role}`);
      setTxt('adminSlotCountBadge', `${tpl.slots} ${tpl.slots === 1 ? 'SLOT' : 'SLOTS'}`);
      setTxt('adminTemplateSectionTitle', roleGroup.title);
      setTxt('adminTemplateTypeBadge', roleGroup.badge);

      const picker = document.getElementById('adminGridPicker');
      if (picker) {
        picker.innerHTML = roleGroup.list.map(g => {
          const active = g.id === p.layout;
          return `
            <button type="button" data-pick-tpl="${g.id}" class="mag-tpl-btn ${active ? 'active' : ''}">
              <div style="width:100%;height:38px;padding:4px;border-radius:4px;background:rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.06);">${g.wire}</div>
              <div>
                <div class="font-rajdhani" style="font-weight:700;font-size:10.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(g.name)}</div>
                <div class="font-orbitron" style="font-size:8px;opacity:0.75;">${g.slots} ${g.slots === 1 ? 'FOTO' : 'FOTOS'}</div>
              </div>
            </button>`;
        }).join('');
        picker.querySelectorAll('[data-pick-tpl]').forEach(btn => {
          btn.addEventListener('click', () => {
            p.layout = btn.dataset.pickTpl;
            queueCloudSync();
            renderAdminPagesMap();
            renderAdminPageEditor();
            renderAdminPreview();
          });
        });
      }

      const rEl = document.getElementById('admPageRatio'); if (rEl) rEl.value = p.ratio ?? 56;
      setTxt('admRatioVal', `${p.ratio ?? 56}%`);
      const setBtn = (id, active) => { const el = document.getElementById(id); if (el) el.className = `mag-adm-btn ${active ? 'red' : ''}`; };
      ['compact', 'normal', 'editorial'].forEach(g => setBtn('gapBtn' + g.charAt(0).toUpperCase() + g.slice(1), (p.gap || 'normal') === g));
      ['dark', 'noir', 'paper'].forEach(t => setBtn('themeBtn' + t.charAt(0).toUpperCase() + t.slice(1), (p.theme || 'dark') === t));

      if (!Array.isArray(p.slots)) p.slots = [];
      while (p.slots.length < 4) p.slots.push(createSlot(p.slots.length));

      const slotsBox = document.getElementById('adminSlotsContainer');
      if (slotsBox) {
        slotsBox.innerHTML = Array.from({ length: tpl.slots }, (_, sIdx) => {
          const sl = p.slots[sIdx];
          const previewSrc = getSlotImageSrc(sl);
          const genKey = getSlotKey(iss.id, state.adminPageIndex, sIdx);
          const isGen = generatingKeys.has(genKey);

          return `
            <div class="slot-dropzone mag-admin-subbox" data-slot-drop="${sIdx}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:8px;">
                  ${previewSrc
                    ? `<img src="${previewSrc}" class="${sl.noirFilter ? 'noir-filter-img' : ''}" style="width:44px;height:36px;border-radius:6px;object-fit:cover;border:1px solid rgba(255,255,255,0.15);" />`
                    : `<div style="width:44px;height:36px;border-radius:6px;background:#000;border:1px solid #57141f;display:flex;align-items:center;justify-content:center;font-family:'Orbitron',sans-serif;font-size:9px;color:#ff2438;">IA</div>`}
                  <div>
                    <div class="font-orbitron" style="font-size:10.5px;font-weight:700;color:#fff;">SLOT ${sIdx + 1} ${state.adminPageIndex === 0 && sIdx === 0 ? '(CAPA PRINCIPAL)' : ''}</div>
                    <div class="font-rajdhani" style="font-size:9.5px;color:#9ca3af;">${previewSrc ? 'Imagem carregada' : 'Pronto para gerar ou subir foto'}</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;">
                  <label class="mag-adm-btn" style="cursor:pointer;">
                    Upload Foto
                    <input type="file" accept="image/*" data-slot-upload="${sIdx}" style="display:none;" />
                  </label>
                  ${previewSrc ? `<button type="button" data-slot-clear="${sIdx}" class="mag-adm-btn danger">Limpar</button>` : ''}
                </div>
              </div>

              <div style="background:#0b0b10;border:1px solid rgba(87,20,31,0.7);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <span class="font-orbitron" style="font-size:9.5px;font-weight:700;color:#ff2438;text-transform:uppercase;">⚡ NANO BANANA // PROMPT IA</span>
                  <span class="font-rajdhani" style="font-size:9.5px;color:#9ca3af;">Noir P&amp;B + Neon Vermelho</span>
                </div>
                <textarea rows="2" data-slot-field="${sIdx}:prompt" class="mag-adm-textarea" style="resize:none;font-size:11px;">${escapeHtml(sl.prompt || NANO_PRESETS[0].prompt)}</textarea>
                <div style="display:flex;flex-wrap:wrap;gap:4px;">
                  ${NANO_PRESETS.map((pr, pIdx) => `<button type="button" data-nano-preset="${sIdx}:${pIdx}" class="mag-adm-btn" style="font-size:9.5px;padding:3px 7px;">${escapeHtml(pr.label)}</button>`).join('')}
                </div>
                <button type="button" ${isGen ? 'disabled' : ''} data-nano-gen="${sIdx}" class="mag-adm-btn red" style="width:100%;padding:8px;font-family:'Orbitron',sans-serif;font-size:10px;">
                  ${isGen ? 'GERANDO COM NANO BANANA...' : '⚡ GERAR COM NANO BANANA (IA)'}
                </button>
              </div>

              <input type="text" value="${escapeHtml(sl.imageUrl || '')}" data-slot-field="${sIdx}:imageUrl" placeholder="Ou cole URL / path (ex: assets/mag_bayview.jpg)" class="mag-adm-input" style="font-size:11px;" />

              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">
                <select data-slot-field="${sIdx}:fit" class="mag-adm-select" style="font-size:10.5px;">
                  <option value="cover" ${sl.fit === 'cover' ? 'selected' : ''}>Cover</option>
                  <option value="contain" ${sl.fit === 'contain' ? 'selected' : ''}>Contain</option>
                </select>
                <select data-slot-field="${sIdx}:focal" class="mag-adm-select" style="font-size:10.5px;">
                  <option value="center" ${sl.focal === 'center' ? 'selected' : ''}>Foco: Centro</option>
                  <option value="top" ${sl.focal === 'top' ? 'selected' : ''}>Foco: Topo</option>
                  <option value="bottom" ${sl.focal === 'bottom' ? 'selected' : ''}>Foco: Base</option>
                  <option value="left" ${sl.focal === 'left' ? 'selected' : ''}>Foco: Esq</option>
                  <option value="right" ${sl.focal === 'right' ? 'selected' : ''}>Foco: Dir</option>
                </select>
                <input type="text" value="${escapeHtml(sl.caption || '')}" data-slot-field="${sIdx}:caption" placeholder="Legenda slot" class="mag-adm-input" style="font-size:10.5px;" />
              </div>

              <label style="display:flex;align-items:center;gap:6px;font-family:'Rajdhani',sans-serif;font-size:11px;font-weight:700;color:#d1d5db;cursor:pointer;">
                <input type="checkbox" ${sl.noirFilter ? 'checked' : ''} data-slot-noir="${sIdx}" style="accent-color:#e6192e;" />
                <span>Aplicar Filtro Noir P&amp;B + Neon Vermelho nesta foto</span>
              </label>
            </div>`;
        }).join('');

        slotsBox.querySelectorAll('[data-slot-drop]').forEach(dz => {
          const sIdx = Number(dz.dataset.slotDrop);
          dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag-over'); });
          dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
          dz.addEventListener('drop', (e) => {
            e.preventDefault();
            dz.classList.remove('drag-over');
            processImageFileForSlot(e.dataTransfer.files?.[0], sIdx);
          });
        });
        slotsBox.querySelectorAll('[data-slot-upload]').forEach(inp => {
          inp.addEventListener('change', (e) => {
            processImageFileForSlot(e.target.files?.[0], Number(inp.dataset.slotUpload));
            e.target.value = '';
          });
        });
        slotsBox.querySelectorAll('[data-slot-clear]').forEach(btn => {
          btn.addEventListener('click', () => clearSlotImage(Number(btn.dataset.slotClear)));
        });
        slotsBox.querySelectorAll('[data-nano-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [sIdx, pIdx] = btn.dataset.nanoPreset.split(':').map(Number);
            const pr = NANO_PRESETS[pIdx];
            if (pr) {
              p.slots[sIdx].prompt = pr.prompt;
              queueCloudSync();
              generateSlotWithNanoBanana(state.issueIndex, state.adminPageIndex, sIdx, pr.prompt);
            }
          });
        });
        slotsBox.querySelectorAll('[data-nano-gen]').forEach(btn => {
          btn.addEventListener('click', () => {
            generateSlotWithNanoBanana(state.issueIndex, state.adminPageIndex, Number(btn.dataset.nanoGen));
          });
        });
        slotsBox.querySelectorAll('[data-slot-field]').forEach(el => {
          const [sIdxStr, field] = el.dataset.slotField.split(':');
          const sIdx = Number(sIdxStr);
          const evName = el.tagName === 'SELECT' ? 'change' : 'input';
          el.addEventListener(evName, () => {
            p.slots[sIdx][field] = el.value;
            queueCloudSync();
            if (field !== 'prompt') renderAdminPreview();
          });
        });
        slotsBox.querySelectorAll('[data-slot-noir]').forEach(chk => {
          chk.addEventListener('change', () => {
            p.slots[Number(chk.dataset.slotNoir)].noirFilter = chk.checked;
            queueCloudSync();
            renderAdminPageEditor();
            renderAdminPreview();
          });
        });
      }

      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setV('admPageKicker', p.kicker);
      setV('admPageFooter', p.footer);
      setV('admPageTitle', p.title);
      setV('admPageSubtitle', p.subtitle);
      setV('admPageBody', p.body);
      setV('admPageQuote', p.quote);
      setV('admPageBadge', p.badge);
      setV('admPageHeadlines', p.headlines);
      setV('admPageSocials', p.socials);
      setV('admPageCredits', p.credits);
      const ss = document.getElementById('admShowStats'); if (ss) ss.checked = Boolean(p.showStats);

      if (!Array.isArray(p.stats)) p.stats = [];
      while (p.stats.length < 4) p.stats.push({ label: '', value: '' });
      const statsBox = document.getElementById('admStatsGrid');
      if (statsBox) {
        statsBox.innerHTML = p.stats.slice(0, 4).map((st, idx) => `
          <div style="display:flex;gap:4px;">
            <input type="text" data-stat-inp="${idx}:label" value="${escapeHtml(st.label)}" placeholder="Label ${idx + 1}" class="mag-adm-input" style="font-size:11px;" />
            <input type="text" data-stat-inp="${idx}:value" value="${escapeHtml(st.value)}" placeholder="Valor" class="mag-adm-input" style="font-size:11px;font-weight:700;" />
          </div>`).join('');
        statsBox.querySelectorAll('[data-stat-inp]').forEach(inp => {
          inp.addEventListener('input', () => {
            const [idx, key] = inp.dataset.statInp.split(':');
            p.stats[Number(idx)][key] = inp.value;
            queueCloudSync();
            renderAdminPreview();
          });
        });
      }
    }

    function updatePageRatio(val) {
      const lbl = document.getElementById('admRatioVal'); if (lbl) lbl.textContent = `${val}%`;
      getCurrentIssue().pages[state.adminPageIndex].ratio = Number(val);
      queueCloudSync();
      renderAdminPreview();
    }

    function updatePageField(field, value) {
      getCurrentIssue().pages[state.adminPageIndex][field] = value;
      queueCloudSync();
      if (field === 'gap' || field === 'theme') renderAdminPageEditor();
      renderAdminPreview();
    }

    async function clearSlotImage(sIdx) {
      const sl = getCurrentIssue().pages[state.adminPageIndex].slots[sIdx];
      if (sl.mediaKey) await deleteMediaFromDB(sl.mediaKey);
      sl.mediaKey = '';
      sl.imageUrl = '';
      queueCloudSync(true);
      renderAdminPageEditor();
      renderAdminPreview();
    }

    function processImageFileForSlot(file, sIdx) {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const compressed = await compressDataUrlToJpeg(ev.target.result, 960, 0.82);
        const iss = getCurrentIssue();
        const mediaKey = `upload_${iss.id}_p${state.adminPageIndex}_s${sIdx}_${Date.now()}`;
        await saveMediaToDB(mediaKey, compressed);
        const sl = iss.pages[state.adminPageIndex].slots[sIdx];
        sl.mediaKey = mediaKey;
        sl.imageUrl = '';
        saveLocalIssueCache();
        await uploadSingleMediaOnline(mediaKey, compressed);
        queueCloudSync(true);
        renderAdminPageEditor();
        renderAdminPreview();
        showToast(`Foto enviada para Slot ${sIdx + 1} e salva online!`);
      };
      reader.readAsDataURL(file);
    }

    function renderAdminPreview() {
      const iss = getCurrentIssue();
      const total = iss.pages.length;
      const idx = state.adminPageIndex;
      const isInternal = idx > 0 && idx < total - 1;

      const btnSingle = document.getElementById('prevModeSingle');
      const btnSpread = document.getElementById('prevModeSpread');
      const useSpread = state.adminPreviewMode === 'spread' && isInternal;
      if (btnSingle) btnSingle.className = `mag-adm-btn ${!useSpread ? 'red' : ''}`;
      if (btnSpread) {
        btnSpread.className = `mag-adm-btn ${useSpread ? 'red' : ''}`;
        btnSpread.disabled = !isInternal;
        btnSpread.style.opacity = isInternal ? '1' : '0.4';
      }

      const container = document.getElementById('adminLivePreview');
      const sub = document.getElementById('adminPreviewSub');
      if (!container) return;

      if (useSpread) {
        const leftIdx = (idx % 2 === 1) ? idx : idx - 1;
        const rightIdx = leftIdx + 1;
        if (sub) sub.textContent = `Spread A+B (Págs. ${String(leftIdx + 1).padStart(2, '0')}–${String(rightIdx + 1).padStart(2, '0')})`;
        container.innerHTML = `
          <div class="admin-preview-spread">
            <div style="width:100%;height:100%;overflow:hidden;">${renderMagazinePageHTML(iss, iss.pages[leftIdx], leftIdx, total, true)}</div>
            <div style="width:100%;height:100%;overflow:hidden;">${renderMagazinePageHTML(iss, iss.pages[rightIdx], rightIdx, total, true)}</div>
          </div>`;
      } else {
        if (sub) sub.textContent = `Página Isolada (${getTemplateMeta(iss.pages[idx].layout).name})`;
        container.innerHTML = `
          <div class="admin-preview-single">
            ${renderMagazinePageHTML(iss, iss.pages[idx], idx, total, true)}
          </div>`;
      }

      container.querySelectorAll('[data-nano-quick]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const [iIdx, pIdx, sIdx] = btn.dataset.nanoQuick.split(':').map(Number);
          generateSlotWithNanoBanana(iIdx, pIdx, sIdx);
        });
      });
    }

    async function loadAdminIssueComments() {
      const issueId = getCurrentIssue().id;
      const apiUrl = getApiUrl();
      if (!apiUrl) return;
      try {
        const qs = '?action=community&target=' + encodeURIComponent(issueId)
          + (vaultState.sessionToken ? ('&session=' + encodeURIComponent(vaultState.sessionToken)) : '');
        const res = await fetch(apiUrl + qs);
        const data = await res.json();
        if (data && data.ok) {
          state.communityByIssue[issueId] = data;
          renderAdminModeration();
        }
      } catch (e) {}
    }

    function renderAdminModeration() {
      const issueId = getCurrentIssue().id;
      const data = state.communityByIssue[issueId] || { comments: [] };
      const list = Array.isArray(data.comments) ? data.comments : [];
      const cnt = document.getElementById('adminModCount');
      if (cnt) cnt.textContent = String(list.length);
      const box = document.getElementById('adminModList');
      if (!box) return;
      if (!list.length) {
        box.innerHTML = `<div style="font-size:11px;color:#6b7280;text-align:center;padding:14px;">Nenhum comentário nesta edição.</div>`;
        return;
      }
      box.innerHTML = list.map(c => `
        <div style="background:#14141c;border:1px solid #252530;border-radius:8px;padding:8px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
          <div style="min-width:0;">
            <div class="font-orbitron" style="font-size:10px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.nickname)} <span class="font-rajdhani" style="color:#6b7280;">(${escapeHtml(c.pageTag || 'GERAL')})</span></div>
            <div style="font-size:11px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.text)}</div>
          </div>
          <button type="button" data-adm-del-comm="${escapeHtml(c.id)}" class="mag-adm-btn danger" style="flex-shrink:0;font-size:10px;">Excluir</button>
        </div>`).join('');

      box.querySelectorAll('[data-adm-del-comm]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const cid = btn.dataset.admDelComm;
          try {
            const res = await apiPostAction({
              action: 'deleteComment',
              sessionToken: vaultState.sessionToken,
              targetId: issueId,
              commentId: cid
            });
            if (res && res.ok) {
              state.communityByIssue[issueId] = res;
              renderAdminModeration();
              showToast('Comentário removido online.');
            } else {
              showToast((res && res.error) || 'Erro ao excluir comentário.');
            }
          } catch (e) {
            showToast('Erro de rede ao excluir comentário.');
          }
        });
      });
    }

    function exportJSON() {
      const blob = new Blob([JSON.stringify({ issues: state.issues }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wotan_magazines_backup.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON exportado!');
    }

    function importJSON(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          if (Array.isArray(data.issues) && data.issues.length > 0) {
            state.issues = data.issues.map(normalizeIssue).filter(Boolean);
            state.issueIndex = 0;
            state.adminPageIndex = 0;
            queueCloudSync(true);
            refreshAdminPanels();
            showToast('JSON importado e publicado online!');
          } else showToast('Arquivo JSON inválido.');
        } catch (err) { showToast('Erro ao ler JSON.'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    }

    function requestResetDefault() {
      openConfirmModal('RESTAURAR PADRÃO', 'Restaurar as 3 edições padrão NFSU2 e sincronizar online?', () => {
        state.issues = getDefaultIssues();
        state.issueIndex = 0;
        state.adminPageIndex = 0;
        queueCloudSync(true);
        refreshAdminPanels();
        showToast('3 edições padrão restauradas!');
      });
    }

    /* ----------------------------------------------------------------------
       13. SHELL MOUNTING & LIFECYCLE
       ---------------------------------------------------------------------- */
    function refreshCurrentView() {
      if (!hostEl || !document.body.contains(hostEl)) return;
      if (state.viewMode === 'gallery') {
        renderShell();
      } else if (state.viewMode === 'reader') {
        renderFinalIssuesBar();
        mountBook();
      } else if (state.viewMode === 'admin') {
        refreshAdminPanels();
      }
    }

    function renderShell() {
      if (!hostEl || !document.body.contains(hostEl)) return;
      if (state.viewMode === 'admin' && !isAdminAllowed()) {
        state.viewMode = state.embeddedAdmin ? 'reader' : 'gallery';
      }

      if (state.viewMode === 'gallery') {
        hostEl.innerHTML = renderGalleryMarkup();
        if (renderHeaderAuthSlot) renderHeaderAuthSlot();
        wireGalleryEvents();
        return;
      }

      if (state.viewMode === 'admin') {
        hostEl.innerHTML = renderAdminStudioMarkup();
        if (renderHeaderAuthSlot) renderHeaderAuthSlot();
        const backBtn = document.getElementById('magBackToGalleryBtn');
        if (backBtn) backBtn.addEventListener('click', backToGallery);
        const rdrBtn = document.getElementById('magSwitchReaderBtn');
        if (rdrBtn) rdrBtn.addEventListener('click', () => switchReaderAdminTab('reader'));
        wireAdminStaticBindings();
        refreshAdminPanels();
        loadAdminIssueComments();
        return;
      }

      // Reader Mode
      hostEl.innerHTML = renderReaderMarkup();
      if (renderHeaderAuthSlot) renderHeaderAuthSlot();
      const backBtn = document.getElementById('magBackToGalleryBtn');
      if (backBtn) backBtn.addEventListener('click', backToGallery);
      const admBtn = document.getElementById('magSwitchAdminBtn');
      if (admBtn) admBtn.addEventListener('click', () => switchReaderAdminTab('admin'));
      renderFinalIssuesBar();
      mountBook();
      bindReaderInteractions();
      loadIssueCommunity();
    }

    let keyListenerBound = false;
    function bindGlobalListeners() {
      if (keyListenerBound) return;
      keyListenerBound = true;

      document.addEventListener('keydown', (e) => {
        if (!hostEl || !document.body.contains(hostEl) || state.viewMode !== 'reader') return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        if (e.key === 'ArrowRight') nextStep();
        else if (e.key === 'ArrowLeft') prevStep();
        else if (e.key === '+' || e.key === '=') adjustZoom(25);
        else if (e.key === '-') adjustZoom(-25);
        else if (e.key === '0') resetZoom();
        else if (e.key === 'Escape' && !state.embeddedAdmin) backToGallery();
      });

      window.addEventListener('resize', () => {
        if (!hostEl || !document.body.contains(hostEl) || state.viewMode !== 'reader') return;
        const nowMobile = window.innerWidth <= 960;
        if (nowMobile !== state.isMobile) {
          state.isMobile = nowMobile;
          resetZoom();
          mountBook();
        } else {
          updateBookDimensions();
        }
      });

      if (onAuthChange) {
        onAuthChange(() => {
          if (!hostEl || !document.body.contains(hostEl)) return;
          if (vaultState && vaultState.hasGeminiKey !== undefined) {
            state.hasServerGeminiKey = Boolean(vaultState.hasGeminiKey);
          }
          if (state.viewMode === 'gallery') {
            renderShell();
          } else if (state.viewMode === 'reader') {
            // Re-render top bar cleanly so only Owner Admin sees the Studio CMS tab
            const topMount = hostEl.querySelector('.mag-studio-topbar');
            if (topMount) {
              const tmp = document.createElement('div');
              tmp.innerHTML = renderTopStudioBar(true);
              topMount.replaceWith(tmp.firstElementChild);
              const backBtn = document.getElementById('magBackToGalleryBtn');
              if (backBtn) backBtn.addEventListener('click', backToGallery);
              const admBtn = document.getElementById('magSwitchAdminBtn');
              if (admBtn) admBtn.addEventListener('click', () => switchReaderAdminTab('admin'));
            }
            loadIssueCommunity();
          } else if (state.viewMode === 'admin' && !isAdminAllowed()) {
            state.viewMode = state.embeddedAdmin ? 'reader' : 'gallery';
            renderShell();
          }
        });
      }
    }

    async function mount(targetEl) {
      hostEl = targetEl;
      bindGlobalListeners();
      await loadAllMediaFromDB();

      if (!state.embeddedAdmin) {
        const urlIdx = resolveIssueIndexFromUrl();
        if (urlIdx >= 0) {
          state.issueIndex = urlIdx;
          state.viewMode = 'reader';
        }
      }
      renderShell();
      fetchMagazinesOnline();
    }

    return { mount };
  }

  window.WotanMagazinesStudio = {
    mountReaderPage: function (appEl, ctx) {
      const studio = createStudioInstance(ctx, { embeddedAdmin: false, initialMode: 'gallery' });
      return studio.mount(appEl);
    },
    mountAdminStudio: function (containerEl, ctx) {
      const studio = createStudioInstance(ctx, { embeddedAdmin: true, initialMode: 'admin' });
      return studio.mount(containerEl);
    }
  };
})();