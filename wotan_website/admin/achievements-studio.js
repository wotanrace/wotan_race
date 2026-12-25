(function () {
  'use strict';

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STYLE_PRESETS = {
    'gold-metallic': { label: 'Gold Metallic', color: '#4f3909', accent: '#facc15', frameColor: '#d4b66a' },
    'steel-blue':    { label: 'Steel Blue',    color: '#142a46', accent: '#60a5fa', frameColor: '#95aac0' },
    'crimson':       { label: 'Crimson',       color: '#46121a', accent: '#ff4b5c', frameColor: '#a8646c' },
    'emerald':       { label: 'Emerald',       color: '#0e3324', accent: '#34d399', frameColor: '#6ca892' },
    'obsidian':      { label: 'Obsidian',      color: '#14171f', accent: '#94a3b8', frameColor: '#4b5563' },
    'violet':        { label: 'Violet',        color: '#2b1647', accent: '#c084fc', frameColor: '#937bb0' },
    'bronze':        { label: 'Bronze',        color: '#3f2713', accent: '#f59e0b', frameColor: '#b38152' },
    'carbon-1':      { label: 'Carbon Glow I',   color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28' },
    'carbon-2':      { label: 'Carbon Glow II',  color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28' },
    'carbon-3':      { label: 'Carbon Glow III', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28' },
    'carbon-4':      { label: 'Carbon Glow IV',  color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28' },
    'carbon-5':      { label: 'Carbon Glow MAX', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28' },
    'custom':        { label: 'Custom',        color: '#142a46', accent: '#60a5fa', frameColor: '#95aac0' }
  };

  const ICONS = ['trophy', 'shield', 'crown', 'star', 'flame', 'bolt', 'medal'];

  const LAYERS = [
    { keyField: 'bgImageKey', urlField: 'bgImage', slot: 'bg', label: 'CAMADA 1 // FUNDO (BG)', hint: 'PNG/WebP/JPG · ideal 264×372px (cobre card inteiro)', maxW: 480, maxH: 640 },
    { keyField: 'imageKey', urlField: 'image', slot: 'emblem', label: 'CAMADA 2 // EMBLEMA PNG', hint: 'PNG transparente · ideal 256×256px (centro)', maxW: 360, maxH: 360 },
    { keyField: 'frameImageKey', urlField: 'frameImage', slot: 'frame', label: 'CAMADA 3 // MOLDURA PNG', hint: 'PNG transparente · ideal 264×372px (borda)', maxW: 480, maxH: 640 }
  ];

  const state = {
    mountedEl: null,
    loaded: false,
    loading: false,
    saving: false,
    dirty: false,
    seeded: false,
    updatedAt: '',
    updatedBy: '',
    definitions: [],
    selectedId: '',
    listFilter: '',
    playerFilter: '',
    previewName: 'J0gr',
    statusMsg: '',
    statusKind: '',
    mediaCache: {},      // mediaKey -> dataUrl
    pendingMedia: {},    // mediaKey -> dataUrl (awaiting upload)
    mediaLoading: new Set()
  };

  function getApi() {
    try {
      const p = new URLSearchParams(window.location.search).get('api');
      if (p) return p.trim();
    } catch (_) {}
    return String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  }

  function getSessionToken() {
    if (window.WotanApp && typeof window.WotanApp.getVaultState === 'function') {
      const s = window.WotanApp.getVaultState();
      if (s && s.sessionToken) return String(s.sessionToken);
    }
    try {
      const parsed = JSON.parse(localStorage.getItem('wotan_vault_session_v1') || '{}');
      return String(parsed.sessionToken || '');
    } catch (_) {
      return '';
    }
  }

  function rawFetch(url, init) {
    if (window.WotanAdminFast && typeof window.WotanAdminFast.origFetch === 'function') {
      return window.WotanAdminFast.origFetch(url, init);
    }
    return window.fetch(url, init);
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_\-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);
  }

  function normalizeDef(raw, idx) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const style = STYLE_PRESETS[src.style] ? src.style : 'steel-blue';
    const preset = STYLE_PRESETS[style];
    const playersIn = (src.players && typeof src.players === 'object') ? src.players : {};
    const players = {};
    Object.keys(playersIn).forEach(k => {
      const nk = String(k || '').trim().toLowerCase();
      if (!nk) return;
      const ov = playersIn[k] && typeof playersIn[k] === 'object' ? playersIn[k] : {};
      players[nk] = Object.assign({ nickname: String(ov.nickname || k).trim() || k }, ov);
      if (!players[nk].nickname) players[nk].nickname = k;
    });
    return {
      id: slugify(src.id || src.title || ('ach_' + (idx + 1))) || ('ach_' + (idx + 1)),
      title: String(src.title || 'NEW ACHIEVEMENT'),
      subtitle: String(src.subtitle || ''),
      badgeLabel: String(src.badgeLabel || ''),
      metricLabel: String(src.metricLabel || ''),
      metricValue: String(src.metricValue || ''),
      footer: String(src.footer || 'WOTAN RACE'),
      order: Number.isFinite(Number(src.order)) ? Number(src.order) : (idx + 1),
      style: style,
      color: String(src.color || preset.color),
      accent: String(src.accent || preset.accent),
      frameColor: String(src.frameColor || preset.frameColor),
      icon: ICONS.includes(String(src.icon || '').toLowerCase()) ? String(src.icon).toLowerCase() : 'shield',
      enabled: src.enabled !== false,
      logicNote: String(src.logicNote || ''),
      image: String(src.image || ''),
      imageKey: String(src.imageKey || ''),
      bgImage: String(src.bgImage || ''),
      bgImageKey: String(src.bgImageKey || ''),
      frameImage: String(src.frameImage || ''),
      frameImageKey: String(src.frameImageKey || ''),
      players: players
    };
  }

  function iconSvg(iconName) {
    const k = String(iconName || 'shield').toLowerCase();
    if (k === 'trophy') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 10h28v14c0 9-6 16-14 16s-14-7-14-16V10z" fill="currentColor" opacity="0.92"/><path d="M18 14h-8v6c0 6 4 10 9 10M46 14h8v6c0 6-4 10-9 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="28" y="38" width="8" height="10" fill="currentColor"/><path d="M20 50h24l2 6H18l2-6z" fill="currentColor"/></svg>';
    if (k === 'crown') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 46L14 18l18 14 18-14 6 28H8z" fill="currentColor"/><rect x="8" y="48" width="48" height="6" rx="2" fill="currentColor"/></svg>';
    if (k === 'star') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7.6 15.8L57 24.2 44.3 36.4 47.4 54 32 45.6 16.6 54l3.1-17.6L7 24.2l17.4-2.4z" fill="currentColor"/></svg>';
    if (k === 'flame') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M34 6c2 10-4 16-4 16s8-2 10-9c8 8 12 17 12 25 0 11-9 20-20 20S12 49 12 38c0-9 6-18 12-23 0 6 3 9 3 9s-1-10 7-18z" fill="currentColor"/></svg>';
    if (k === 'bolt') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M36 4L14 36h15l-4 24 25-34H34l2-22z" fill="currentColor"/></svg>';
    if (k === 'medal') return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6h10l6 18h-8L20 6zm14 0h10l-8 18h-8l6-18z" fill="currentColor" opacity="0.8"/><circle cx="32" cy="40" r="16" fill="currentColor"/><path d="M32 29l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4L32 46l-6.7 3.5 1.3-7.4-5.4-5.2 7.5-1.1L32 29z" fill="#0b0d12" opacity="0.55"/></svg>';
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l20 8v16c0 14-8.6 23.8-20 28C20.6 53.8 12 44 12 30V14l20-8z" fill="currentColor" opacity="0.92"/><path d="M32 16l5 10 11 1.6-8 7.8 1.9 11L32 41.2 22.1 46.4 24 35.4l-8-7.8L27 26l5-10z" fill="#0b0d12" opacity="0.55"/></svg>';
  }

  function resolveLayerSrc(def, layer) {
    if (!def) return '';
    const key = def[layer.keyField];
    if (key && state.pendingMedia[key]) return state.pendingMedia[key];
    if (key && state.mediaCache[key]) return state.mediaCache[key];
    return def[layer.urlField] || '';
  }

  function setStatus(msg, kind) {
    state.statusMsg = String(msg || '');
    state.statusKind = kind || '';
    const el = state.mountedEl && state.mountedEl.querySelector('#achStatusBar');
    if (el) {
      el.className = 'ach-status-bar' + (state.statusKind ? ' is-' + state.statusKind : '');
      const span = el.querySelector('.ach-status-msg');
      if (span) span.textContent = state.statusMsg;
    }
  }

  function markDirty() {
    state.dirty = true;
    const pill = state.mountedEl && state.mountedEl.querySelector('#achDirtyPill');
    if (pill) pill.style.display = 'inline-flex';
  }

  function getSelected() {
    return state.definitions.find(d => d.id === state.selectedId) || null;
  }

  function collectAllMediaKeys() {
    const keys = [];
    const seen = new Set();
    state.definitions.forEach(d => {
      LAYERS.forEach(l => {
        const k = d[l.keyField];
        if (k && !seen.has(k) && !state.mediaCache[k] && !state.pendingMedia[k] && !state.mediaLoading.has(k)) {
          seen.add(k);
          keys.push(k);
        }
      });
    });
    return keys;
  }

  async function hydrateMediaKeys() {
    const missing = collectAllMediaKeys();
    const api = getApi();
    if (!missing.length || !api) return;
    missing.forEach(k => state.mediaLoading.add(k));
    try {
      const chunks = [];
      for (let i = 0; i < missing.length; i += 12) chunks.push(missing.slice(i, i + 12));
      for (const ch of chunks) {
        const res = await rawFetch(api + '?action=magazineMedia&keys=' + encodeURIComponent(ch.join(',')), { cache: 'default' });
        if (!res.ok) continue;
        const json = await res.json();
        if (json && json.media) {
          Object.assign(state.mediaCache, json.media);
        }
      }
      renderPreviewAndLayers();
    } catch (_) {
    } finally {
      missing.forEach(k => state.mediaLoading.delete(k));
    }
  }

  async function loadAll(forceConfirm) {
    if (forceConfirm && state.dirty) {
      if (!window.confirm('Descartar alterações não salvas e recarregar do servidor?')) return;
    }
    state.loading = true;
    setStatus('Carregando achievements…', 'busy');
    render();
    try {
      const api = getApi();
      let loadedFromServer = false;
      if (api) {
        try {
          const res = await rawFetch(api + '?action=achievements&_=' + Date.now(), { cache: 'no-store' });
          if (res.ok) {
            const json = await res.json();
            if (json && json.ok && json.seeded && Array.isArray(json.definitions)) {
              state.definitions = json.definitions.map((d, i) => normalizeDef(d, i));
              state.seeded = true;
              state.updatedAt = json.updatedAt || '';
              state.updatedBy = json.updatedBy || '';
              loadedFromServer = true;
            }
          }
        } catch (_) {}
      }
      if (!loadedFromServer) {
        const fallback = await rawFetch('../data/achievements.json?_=' + Date.now(), { cache: 'no-store' });
        if (fallback.ok) {
          const fj = await fallback.json();
          if (fj && Array.isArray(fj.definitions)) {
            state.definitions = fj.definitions.map((d, i) => normalizeDef(d, i));
            state.seeded = false;
            state.updatedAt = fj.updatedAt || '';
          }
        }
      }
      // Ensure built-in cumulative win milestones exist so admin can customize their PNGs/colors right away.
      const builtinMilestones = [
        { id: 'wins_11',  title: '11 WINS',  subtitle: 'CRIMSON CARBON I // 11+ BAYVIEW WINS',   badgeLabel: '11+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO I / VI',   footer: 'WOTAN RACE', order: 9,  style: 'carbon-0', color: '#1a060a', accent: '#e04856', frameColor: '#1b1f28', icon: 'shield', enabled: true, logicNote: 'Auto-unlocked at 11+ official Bayview Live wins.',  players: {} },
        { id: 'wins_33',  title: '33 WINS',  subtitle: 'CRIMSON CARBON II // 33+ BAYVIEW WINS',  badgeLabel: '33+ WINS',  metricLabel: 'EVOLUTION', metricValue: 'EVO II / VI',  footer: 'WOTAN RACE', order: 10, style: 'carbon-1', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'star',   enabled: true, logicNote: 'Evolves at 33+ official Bayview Live wins.',  players: {} },
        { id: 'wins_111', title: '111 WINS', subtitle: 'CRIMSON CARBON III // 111+ BAYVIEW WINS',badgeLabel: '111+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO III / VI', footer: 'WOTAN RACE', order: 11, style: 'carbon-2', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'bolt',   enabled: true, logicNote: 'Evolves at 111+ official Bayview Live wins.', players: {} },
        { id: 'wins_333', title: '333 WINS', subtitle: 'CRIMSON CARBON IV // 333+ BAYVIEW WINS', badgeLabel: '333+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO IV / VI',  footer: 'WOTAN RACE', order: 12, style: 'carbon-3', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'flame',  enabled: true, logicNote: 'Evolves at 333+ official Bayview Live wins.', players: {} },
        { id: 'wins_666', title: '666 WINS', subtitle: 'CRIMSON CARBON V // 666+ BAYVIEW WINS',  badgeLabel: '666+ WINS', metricLabel: 'EVOLUTION', metricValue: 'EVO V / VI',   footer: 'WOTAN RACE', order: 13, style: 'carbon-4', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'trophy', enabled: true, logicNote: 'Evolves at 666+ official Bayview Live wins.', players: {} },
        { id: 'wins_999', title: '999 WINS', subtitle: 'CRIMSON CARBON MAX // 999+ BAYVIEW WINS',badgeLabel: '999+ WINS', metricLabel: 'EVOLUTION', metricValue: 'MAX // VI',    footer: 'WOTAN RACE', order: 14, style: 'carbon-5', color: '#2b070c', accent: '#ff2b3d', frameColor: '#1b1f28', icon: 'crown',  enabled: true, logicNote: 'Final evolution at 999+ official Bayview Live wins.', players: {} }
      ];
      const existingAchIds = new Set(state.definitions.map(d => d.id));
      builtinMilestones.forEach(m => {
        if (!existingAchIds.has(m.id)) state.definitions.push(normalizeDef(m, state.definitions.length));
      });
      state.definitions.sort((a, b) => (Number(a.order || 0) - Number(b.order || 0)) || a.title.localeCompare(b.title));
      if (!state.selectedId || !state.definitions.some(d => d.id === state.selectedId)) {
        state.selectedId = state.definitions[0] ? state.definitions[0].id : '';
      }
      const sel = getSelected();
      if (sel) {
        const firstP = Object.values(sel.players)[0];
        if (firstP && firstP.nickname) state.previewName = firstP.nickname;
      }
      state.dirty = false;
      state.pendingMedia = {};
      state.loaded = true;
      state.loading = false;
      setStatus(
        loadedFromServer
          ? `Carregado AO VIVO do servidor (${state.definitions.length} achievements${state.updatedAt ? ' · ' + new Date(state.updatedAt).toLocaleString() : ''}).`
          : `Seed inicial carregado de achievements.json (${state.definitions.length} achievements). Clique em SALVAR TUDO para ativar edição AO VIVO.`,
        loadedFromServer ? 'ok' : ''
      );
      render();
      hydrateMediaKeys();
    } catch (err) {
      state.loading = false;
      setStatus('Erro ao carregar: ' + (err.message || err), 'error');
      render();
    }
  }

  function fileToOptimizedDataUrl(file, maxW, maxH) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('Imagem inválida.'));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) return resolve(rawUrl);
          // Keep original data URL if already compact PNG/WebP and within target dims
          if (w <= maxW && h <= maxH && rawUrl.length <= 85000) {
            return resolve(rawUrl);
          }
          const scale = Math.min(1, maxW / w, maxH / h);
          const cw = Math.max(1, Math.round(w * scale));
          const ch = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          // Preserve alpha with PNG; if still huge (>88KB), try WebP lossy-90 (keeps alpha!)
          let out = canvas.toDataURL('image/png');
          if (out.length > 88000) {
            const webp = canvas.toDataURL('image/webp', 0.88);
            if (webp.startsWith('data:image/webp') && webp.length < out.length) out = webp;
          }
          if (out.length > 1400000) {
            const webpSmall = canvas.toDataURL('image/webp', 0.72);
            if (webpSmall.length < out.length) out = webpSmall;
          }
          resolve(out);
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleLayerFile(layer, file) {
    const def = getSelected();
    if (!def || !file) return;
    if (!/^image\/(png|webp|jpeg|jpg|gif)$/i.test(file.type || '') && !/\.(png|webp|jpe?g|gif)$/i.test(file.name || '')) {
      setStatus('Formato inválido. Envie PNG, WebP ou JPG.', 'error');
      return;
    }
    try {
      setStatus(`Otimizando ${layer.label}…`, 'busy');
      const dataUrl = await fileToOptimizedDataUrl(file, layer.maxW, layer.maxH);
      if (dataUrl.length > 1450000) {
        setStatus('Imagem muito grande mesmo após otimizar (>1MB). Reduza a resolução.', 'error');
        return;
      }
      const key = `ach_${slugify(def.id).slice(0, 32) || 'item'}_${layer.slot}_${Date.now()}`;
      def[layer.keyField] = key;
      def[layer.urlField] = '';
      state.pendingMedia[key] = dataUrl;
      markDirty();
      const kb = Math.round((dataUrl.length * 0.75) / 1024);
      setStatus(`Camada "${layer.slot}" pronta (${kb} KB). Clique em SALVAR TUDO para publicar.`, 'ok');
      renderPreviewAndLayers();
    } catch (err) {
      setStatus('Erro ao processar imagem: ' + (err.message || err), 'error');
    }
  }

  async function saveAll() {
    if (state.saving) return;
    const token = getSessionToken();
    const api = getApi();
    if (!token) {
      setStatus('Faça login com a conta admin (wotanrace@gmail.com) para salvar.', 'error');
      return;
    }
    if (!api) {
      setStatus('APPS_SCRIPT_URL não configurada.', 'error');
      return;
    }
    // Check unique non-empty IDs
    const idsSeen = new Set();
    state.definitions.forEach((d, i) => {
      d.id = slugify(d.id || d.title || ('ach_' + (i + 1))) || ('ach_' + (i + 1));
      const base = d.id;
      let n = 2;
      while (idsSeen.has(d.id)) {
        d.id = base.slice(0, 56) + '_' + n;
        n++;
      }
      idsSeen.add(d.id);
    });

    // Determine which pending media keys are actually referenced
    const referencedKeys = new Set();
    state.definitions.forEach(d => {
      LAYERS.forEach(l => {
        if (d[l.keyField]) referencedKeys.add(d[l.keyField]);
      });
    });
    const keysToUpload = Object.keys(state.pendingMedia).filter(k => referencedKeys.has(k));

    state.saving = true;
    renderToolbar();
    try {
      for (let i = 0; i < keysToUpload.length; i++) {
        const mk = keysToUpload[i];
        setStatus(`Enviando camada ${i + 1}/${keysToUpload.length} (${mk})…`, 'busy');
        const mRes = await rawFetch(api, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'saveMagazineMedia',
            sessionToken: token,
            mediaKey: mk,
            dataUrl: state.pendingMedia[mk]
          }),
          cache: 'no-store'
        });
        const mJson = await mRes.json();
        if (!mJson || !mJson.ok) {
          throw new Error((mJson && mJson.error) || `Falha no upload da camada ${mk}.`);
        }
        state.mediaCache[mk] = state.pendingMedia[mk];
        delete state.pendingMedia[mk];
      }

      setStatus('Publicando achievements AO VIVO…', 'busy');
      const res = await rawFetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveAchievements',
          sessionToken: token,
          definitions: state.definitions
        }),
        cache: 'no-store'
      });
      const json = await res.json();
      if (!json || !json.ok) {
        throw new Error((json && json.error) || 'Falha ao salvar achievements.');
      }
      state.definitions = (json.definitions || []).map((d, i) => normalizeDef(d, i));
      state.seeded = true;
      state.updatedAt = json.updatedAt || new Date().toISOString();
      state.updatedBy = json.updatedBy || '';
      state.dirty = false;
      state.saving = false;
      if (!state.definitions.some(d => d.id === state.selectedId)) {
        state.selectedId = state.definitions[0] ? state.definitions[0].id : '';
      }
      setStatus(`Salvo AO VIVO! ${state.definitions.length} achievements publicados (${new Date(state.updatedAt).toLocaleTimeString()}).`, 'ok');
      render();
    } catch (err) {
      state.saving = false;
      setStatus('Erro ao salvar: ' + (err.message || err), 'error');
      renderToolbar();
    }
  }

  function createNew() {
    let idx = state.definitions.length + 1;
    let id = 'custom_badge_' + idx;
    while (state.definitions.some(d => d.id === id)) {
      idx++;
      id = 'custom_badge_' + idx;
    }
    const def = normalizeDef({
      id: id,
      title: 'NEW BADGE',
      subtitle: 'CUSTOM ACHIEVEMENT',
      badgeLabel: 'SPECIAL',
      metricLabel: 'EDITION',
      metricValue: 'SEASON 1',
      footer: 'WOTAN RACE',
      order: idx,
      style: 'crimson',
      color: '#46121a',
      accent: '#ff4b5c',
      frameColor: '#a8646c',
      icon: 'star',
      enabled: true,
      logicNote: '',
      players: {}
    }, idx - 1);
    state.definitions.push(def);
    state.selectedId = def.id;
    markDirty();
    setStatus(`Novo achievement "${def.title}" criado. Edite campos/camadas e clique em SALVAR TUDO.`, 'ok');
    render();
  }

  function duplicateSelected() {
    const sel = getSelected();
    if (!sel) return;
    const copy = JSON.parse(JSON.stringify(sel));
    let n = 2;
    let newId = (slugify(sel.id).slice(0, 54) || 'badge') + '_copy';
    while (state.definitions.some(d => d.id === newId)) {
      newId = (slugify(sel.id).slice(0, 50) || 'badge') + '_copy' + n;
      n++;
    }
    copy.id = newId;
    copy.title = sel.title + ' COPY';
    copy.order = state.definitions.length + 1;
    state.definitions.push(normalizeDef(copy, state.definitions.length));
    state.selectedId = newId;
    markDirty();
    setStatus(`Duplicado como "${copy.title}".`, 'ok');
    render();
  }

  function deleteSelected() {
    const sel = getSelected();
    if (!sel) return;
    if (!window.confirm(`Excluir "${sel.title}" (${Object.keys(sel.players).length} pilotos)?\nA exclusão só vira definitiva após clicar em SALVAR TUDO.`)) return;
    state.definitions = state.definitions.filter(d => d.id !== sel.id);
    state.selectedId = state.definitions[0] ? state.definitions[0].id : '';
    markDirty();
    setStatus(`"${sel.title}" removido da lista. Clique em SALVAR TUDO para confirmar AO VIVO.`, 'ok');
    render();
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), definitions: state.definitions }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'achievements.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    setStatus('Backup achievements.json baixado.', 'ok');
  }

  function buildCardPreviewHtml(def) {
    if (!def) return '<div class="ach-empty-editor">Selecione ou crie um achievement.</div>';
    const pKey = String(state.previewName || '').trim().toLowerCase();
    const ov = (pKey && def.players[pKey]) || {};
    const title = ov.title || def.title || 'ACHIEVEMENT';
    const subtitle = ov.subtitle || def.subtitle || '';
    const badgeLabel = ov.badgeLabel || def.badgeLabel || '';
    const metricValue = ov.metricValue || def.metricValue || ov.metricLabel || def.metricLabel || '';
    const footer = def.footer || 'WOTAN RACE';
    const displayName = ov.nickname || state.previewName || 'Driver';
    const bgSrc = resolveLayerSrc(def, LAYERS[0]);
    const emblemSrc = resolveLayerSrc(def, LAYERS[1]);
    const frameSrc = resolveLayerSrc(def, LAYERS[2]);
    const bgHtml = bgSrc ? `<img class="bv-ach-bg-img" src="${esc(bgSrc)}" alt="">` : '';
    const frameHtml = frameSrc ? `<img class="bv-ach-frame-img" src="${esc(frameSrc)}" alt="">` : '';
    const watermarkHtml = (bgSrc || emblemSrc) ? '' : `<span class="bv-ach-watermark" aria-hidden="true">${iconSvg(def.icon)}</span>`;
    const emblemHtml = emblemSrc
      ? `<img class="bv-ach-png" src="${esc(emblemSrc)}" alt="${esc(title)}">`
      : `<span class="bv-ach-svg">${iconSvg(def.icon)}</span>`;
    const pillHtml = badgeLabel ? `<div class="bv-ach-pill">${esc(badgeLabel)}</div>` : '';
    const metricHtml = metricValue ? `<div class="bv-ach-metric">${esc(metricValue)}</div>` : '';
    const vars = `--ach-bg:${esc(def.color)};--ach-accent:${esc(def.accent)};--ach-frame:${esc(def.frameColor)};`;
    return `<article class="bv-ach-card is-${esc(def.style)}" style="${vars}" title="${esc(title)}${subtitle ? ' — ' + esc(subtitle) : ''}">
      <span class="bv-ach-slot" aria-hidden="true"></span>
      <div class="bv-ach-inner">
        ${bgHtml}
        ${watermarkHtml}
        <div class="bv-ach-title">${esc(title)}</div>
        <div class="bv-ach-emblem">${emblemHtml}</div>
        <div class="bv-ach-name">${esc(displayName)}</div>
        ${pillHtml}
        ${metricHtml}
      </div>
      <div class="bv-ach-footer">${esc(footer)}</div>
      ${frameHtml}
    </article>`;
  }

  function renderToolbar() {
    const tb = state.mountedEl && state.mountedEl.querySelector('#achToolbar');
    if (!tb) return;
    const hasSel = Boolean(getSelected());
    tb.innerHTML = `
      <span id="achDirtyPill" class="ach-dirty-pill" style="display:${state.dirty ? 'inline-flex' : 'none'}">● NÃO SALVO</span>
      <button type="button" class="ach-btn is-primary" id="achBtnNew" ${state.saving ? 'disabled' : ''}>+ NOVA</button>
      <button type="button" class="ach-btn" id="achBtnDup" ${(!hasSel || state.saving) ? 'disabled' : ''}>DUPLICAR</button>
      <button type="button" class="ach-btn is-danger" id="achBtnDel" ${(!hasSel || state.saving) ? 'disabled' : ''}>EXCLUIR</button>
      <button type="button" class="ach-btn" id="achBtnExport" ${state.saving ? 'disabled' : ''}>JSON</button>
      <button type="button" class="ach-btn" id="achBtnReload" ${(state.saving || state.loading) ? 'disabled' : ''}>RECARREGAR</button>
      <button type="button" class="ach-btn is-save" id="achBtnSave" ${state.saving ? 'disabled' : ''}>${state.saving ? 'SALVANDO…' : 'SALVAR TUDO'}</button>
    `;
    tb.querySelector('#achBtnNew')?.addEventListener('click', createNew);
    tb.querySelector('#achBtnDup')?.addEventListener('click', duplicateSelected);
    tb.querySelector('#achBtnDel')?.addEventListener('click', deleteSelected);
    tb.querySelector('#achBtnExport')?.addEventListener('click', exportJson);
    tb.querySelector('#achBtnReload')?.addEventListener('click', () => loadAll(true));
    tb.querySelector('#achBtnSave')?.addEventListener('click', saveAll);
  }

  function renderList() {
    const listEl = state.mountedEl && state.mountedEl.querySelector('#achList');
    const cntEl = state.mountedEl && state.mountedEl.querySelector('#achListCnt');
    if (!listEl) return;
    if (cntEl) cntEl.textContent = String(state.definitions.length);
    const q = state.listFilter.trim().toLowerCase();
    const filtered = state.definitions.filter(d => !q || d.title.toLowerCase().includes(q) || d.id.toLowerCase().includes(q));
    listEl.innerHTML = filtered.length ? filtered.map(d => {
      const count = Object.keys(d.players || {}).length;
      const on = d.enabled !== false;
      return `<button type="button" class="ach-list-item ${d.id === state.selectedId ? 'is-selected' : ''}" data-ach-pick="${esc(d.id)}">
        <span class="ach-list-swatch" style="--sw-bg:${esc(d.color)};--sw-accent:${esc(d.accent)};--sw-frame:${esc(d.frameColor)};"></span>
        <span class="ach-list-meta">
          <strong>${esc(d.title)}</strong>
          <small>${esc(d.id)} · ${count} ${count === 1 ? 'piloto' : 'pilotos'}</small>
        </span>
        <span class="ach-state-dot ${on ? '' : 'is-off'}">${on ? 'ON' : 'OFF'}</span>
      </button>`;
    }).join('') : '<div class="ach-preview-note">Nenhum achievement encontrado.</div>';

    listEl.querySelectorAll('[data-ach-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedId = btn.dataset.achPick || '';
        const sel = getSelected();
        if (sel) {
          const firstP = Object.values(sel.players)[0];
          if (firstP && firstP.nickname) state.previewName = firstP.nickname;
        }
        render();
      });
    });
  }

  function renderPreviewAndLayers() {
    const sel = getSelected();
    const stage = state.mountedEl && state.mountedEl.querySelector('#achPreviewStage');
    if (stage) {
      stage.innerHTML = sel
        ? `<div class="ach-preview-scale">${buildCardPreviewHtml(sel)}</div>`
        : '<div class="ach-empty-editor">Nenhum selecionado.</div>';
    }
    const layersWrap = state.mountedEl && state.mountedEl.querySelector('#achLayersGrid');
    if (layersWrap && sel) {
      layersWrap.innerHTML = LAYERS.map(layer => {
        const key = sel[layer.keyField] || '';
        const url = sel[layer.urlField] || '';
        const src = resolveLayerSrc(sel, layer);
        const isPending = Boolean(key && state.pendingMedia[key]);
        const isOnline = Boolean(key && !isPending && state.mediaCache[key]);
        let statusTxt = 'Sem imagem (usa CSS/SVG padrão)';
        let statusCls = '';
        if (isPending) {
          statusTxt = `Pendente envio (${Math.round((state.pendingMedia[key].length * 0.75) / 1024)} KB)`;
          statusCls = 'is-pending';
        } else if (isOnline) {
          statusTxt = `Salva online (${Math.round((state.mediaCache[key].length * 0.75) / 1024)} KB)`;
          statusCls = 'is-online';
        } else if (key) {
          statusTxt = 'Carregando camada online…';
        } else if (url) {
          statusTxt = 'URL externa configurada';
          statusCls = 'is-online';
        }
        return `<div class="ach-layer-card" data-ach-drop="${layer.slot}">
          <strong>${esc(layer.label)}</strong>
          <div class="ach-layer-preview">${src ? `<img src="${esc(src)}" alt="${esc(layer.slot)}">` : '<span>SEM PNG<br>(DROP OU UPLOAD)</span>'}</div>
          <div class="ach-layer-hint">${esc(layer.hint)}</div>
          <div class="ach-layer-actions">
            <label class="ach-layer-file-label">UPLOAD PNG<input type="file" accept="image/png,image/webp,image/jpeg,image/gif" data-ach-file="${layer.slot}"></label>
            <button type="button" class="ach-btn is-danger is-sm" data-ach-clear-layer="${layer.slot}" ${src || key || url ? '' : 'disabled'}>LIMPAR</button>
          </div>
          <div class="ach-field">
            <input type="url" placeholder="ou URL https://..." value="${esc(url)}" data-ach-layer-url="${layer.slot}">
          </div>
          <div class="ach-layer-status ${statusCls}">${esc(statusTxt)}</div>
        </div>`;
      }).join('');

      layersWrap.querySelectorAll('[data-ach-file]').forEach(inp => {
        inp.addEventListener('change', () => {
          const layer = LAYERS.find(l => l.slot === inp.dataset.achFile);
          if (layer && inp.files && inp.files[0]) handleLayerFile(layer, inp.files[0]);
          inp.value = '';
        });
      });
      layersWrap.querySelectorAll('[data-ach-clear-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
          const layer = LAYERS.find(l => l.slot === btn.dataset.achClearLayer);
          if (!layer) return;
          sel[layer.keyField] = '';
          sel[layer.urlField] = '';
          markDirty();
          renderPreviewAndLayers();
        });
      });
      layersWrap.querySelectorAll('[data-ach-layer-url]').forEach(inp => {
        inp.addEventListener('input', () => {
          const layer = LAYERS.find(l => l.slot === inp.dataset.achLayerUrl);
          if (!layer) return;
          sel[layer.urlField] = inp.value.trim();
          if (sel[layer.urlField]) sel[layer.keyField] = '';
          markDirty();
          const st = state.mountedEl && state.mountedEl.querySelector('#achPreviewStage');
          if (st) st.innerHTML = `<div class="ach-preview-scale">${buildCardPreviewHtml(sel)}</div>`;
        });
      });
      layersWrap.querySelectorAll('[data-ach-drop]').forEach(card => {
        const layer = LAYERS.find(l => l.slot === card.dataset.achDrop);
        if (!layer) return;
        card.addEventListener('dragover', ev => { ev.preventDefault(); card.classList.add('is-drag'); });
        card.addEventListener('dragleave', () => card.classList.remove('is-drag'));
        card.addEventListener('drop', ev => {
          ev.preventDefault();
          card.classList.remove('is-drag');
          const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
          if (f) handleLayerFile(layer, f);
        });
      });
    }
  }

  function renderPlayersList() {
    const sel = getSelected();
    const wrap = state.mountedEl && state.mountedEl.querySelector('#achPlayersList');
    const cnt = state.mountedEl && state.mountedEl.querySelector('#achPlayersCnt');
    if (!sel || !wrap) return;
    const allKeys = Object.keys(sel.players || {}).sort((a, b) => a.localeCompare(b));
    if (cnt) cnt.textContent = String(allKeys.length);
    const q = state.playerFilter.trim().toLowerCase();
    const keys = allKeys.filter(k => {
      if (!q) return true;
      const ov = sel.players[k] || {};
      return k.includes(q) || String(ov.nickname || '').toLowerCase().includes(q);
    });
    wrap.innerHTML = keys.length ? keys.map(k => {
      const ov = sel.players[k] || {};
      return `<div class="ach-player-row" data-p-key="${esc(k)}">
        <input type="text" value="${esc(ov.nickname || k)}" placeholder="Nickname" data-p-field="nickname" title="Nickname exibido">
        <input type="text" value="${esc(ov.badgeLabel || '')}" placeholder="Pill (${esc(sel.badgeLabel || 'padrão')})" data-p-field="badgeLabel" title="Override de pill (opcional)">
        <input type="text" value="${esc(ov.metricValue || '')}" placeholder="Metric (${esc(sel.metricValue || 'padrão')})" data-p-field="metricValue" title="Override de metric (opcional)">
        <button type="button" class="ach-btn is-sm" data-p-preview="${esc(k)}" title="Ver preview deste piloto">👁</button>
        <button type="button" class="ach-btn is-danger is-sm" data-p-remove="${esc(k)}" title="Remover piloto">×</button>
      </div>`;
    }).join('') : '<div class="ach-preview-note">Nenhum piloto vinculado.</div>';

    wrap.querySelectorAll('[data-p-field]').forEach(inp => {
      inp.addEventListener('input', () => {
        const row = inp.closest('[data-p-key]');
        const pk = row && row.dataset.pKey;
        const field = inp.dataset.pField;
        if (!pk || !sel.players[pk]) return;
        const v = inp.value;
        if (field === 'nickname') sel.players[pk].nickname = v;
        else if (v.trim()) sel.players[pk][field] = v.trim();
        else delete sel.players[pk][field];
        markDirty();
        if (state.previewName.trim().toLowerCase() === pk) renderPreviewOnly();
      });
    });
    wrap.querySelectorAll('[data-p-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pk = btn.dataset.pPreview;
        const ov = sel.players[pk] || {};
        state.previewName = ov.nickname || pk;
        const pInp = state.mountedEl && state.mountedEl.querySelector('#achPreviewName');
        if (pInp) pInp.value = state.previewName;
        renderPreviewOnly();
      });
    });
    wrap.querySelectorAll('[data-p-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pk = btn.dataset.pRemove;
        delete sel.players[pk];
        markDirty();
        renderPlayersList();
        renderList();
      });
    });
  }

  function renderPreviewOnly() {
    const sel = getSelected();
    const stage = state.mountedEl && state.mountedEl.querySelector('#achPreviewStage');
    if (stage) {
      stage.innerHTML = sel
        ? `<div class="ach-preview-scale">${buildCardPreviewHtml(sel)}</div>`
        : '<div class="ach-empty-editor">Nenhum selecionado.</div>';
    }
  }

  function renderEditor() {
    const host = state.mountedEl && state.mountedEl.querySelector('#achEditorBody');
    const headTitle = state.mountedEl && state.mountedEl.querySelector('#achEditorHead');
    if (!host) return;
    const sel = getSelected();
    if (!sel) {
      if (headTitle) headTitle.textContent = 'EDITOR // NENHUM SELECIONADO';
      host.innerHTML = '<div class="ach-empty-editor"><div>Selecione um achievement na lista à esquerda ou clique em <strong>+ NOVA</strong>.</div></div>';
      return;
    }
    if (headTitle) headTitle.textContent = `EDITOR // ${sel.title.toUpperCase()}`;

    const presetsHtml = Object.keys(STYLE_PRESETS).filter(k => k !== 'custom').map(k => {
      const p = STYLE_PRESETS[k];
      return `<button type="button" class="ach-preset-btn" data-ach-preset="${k}"><i style="background:linear-gradient(135deg,${p.frameColor},${p.accent})"></i>${esc(p.label)}</button>`;
    }).join('');

    host.innerHTML = `
      <div class="ach-section">
        <div class="ach-section-title">
          <span>1. IDENTIDADE &amp; TEXTOS</span>
          <label class="ach-check-line"><input type="checkbox" id="achEnabled" ${sel.enabled !== false ? 'checked' : ''}> Visível nos perfis</label>
        </div>
        <div class="ach-form-grid cols-3">
          <div class="ach-field">
            <label for="achId">ID (slug único)</label>
            <input type="text" id="achId" value="${esc(sel.id)}" data-ach-field="id">
          </div>
          <div class="ach-field">
            <label for="achOrder">Ordem</label>
            <input type="number" id="achOrder" value="${esc(sel.order)}" data-ach-field="order">
          </div>
          <div class="ach-field">
            <label for="achStyle">Estilo Base</label>
            <select id="achStyle" data-ach-field="style">
              ${Object.keys(STYLE_PRESETS).map(k => `<option value="${k}" ${sel.style === k ? 'selected' : ''}>${esc(STYLE_PRESETS[k].label)}</option>`).join('')}
            </select>
          </div>
          <div class="ach-field span-2">
            <label for="achTitle">Título do Card</label>
            <input type="text" id="achTitle" value="${esc(sel.title)}" data-ach-field="title">
          </div>
          <div class="ach-field">
            <label for="achIcon">Ícone SVG Fallback</label>
            <select id="achIcon" data-ach-field="icon">
              ${ICONS.map(ic => `<option value="${ic}" ${sel.icon === ic ? 'selected' : ''}>${ic.toUpperCase()}</option>`).join('')}
            </select>
          </div>
          <div class="ach-field span-2">
            <label for="achSubtitle">Subtítulo / Tooltip</label>
            <input type="text" id="achSubtitle" value="${esc(sel.subtitle)}" data-ach-field="subtitle">
          </div>
          <div class="ach-field">
            <label for="achFooter">Rodapé</label>
            <input type="text" id="achFooter" value="${esc(sel.footer)}" data-ach-field="footer">
          </div>
          <div class="ach-field">
            <label for="achBadgeLabel">Pill / Etiqueta</label>
            <input type="text" id="achBadgeLabel" value="${esc(sel.badgeLabel)}" data-ach-field="badgeLabel">
          </div>
          <div class="ach-field">
            <label for="achMetricLabel">Metric Label</label>
            <input type="text" id="achMetricLabel" value="${esc(sel.metricLabel)}" data-ach-field="metricLabel">
          </div>
          <div class="ach-field">
            <label for="achMetricValue">Metric Value</label>
            <input type="text" id="achMetricValue" value="${esc(sel.metricValue)}" data-ach-field="metricValue">
          </div>
        </div>
      </div>

      <div class="ach-section">
        <div class="ach-section-title"><span>2. CORES &amp; TEMA</span></div>
        <div class="ach-form-grid cols-3">
          <div class="ach-field">
            <label>Fundo (BG)</label>
            <div class="ach-color-row">
              <input type="color" value="${esc(sel.color)}" data-ach-color="color">
              <input type="text" value="${esc(sel.color)}" data-ach-field="color">
            </div>
          </div>
          <div class="ach-field">
            <label>Destaque (Accent)</label>
            <div class="ach-color-row">
              <input type="color" value="${esc(sel.accent)}" data-ach-color="accent">
              <input type="text" value="${esc(sel.accent)}" data-ach-field="accent">
            </div>
          </div>
          <div class="ach-field">
            <label>Moldura (Frame)</label>
            <div class="ach-color-row">
              <input type="color" value="${esc(sel.frameColor)}" data-ach-color="frameColor">
              <input type="text" value="${esc(sel.frameColor)}" data-ach-field="frameColor">
            </div>
          </div>
        </div>
        <div class="ach-preset-row">${presetsHtml}</div>
      </div>

      <div class="ach-section">
        <div class="ach-section-title"><span>3. CAMADAS PNG / UPLOAD (FUNDO + EMBLEMA + MOLDURA)</span></div>
        <div id="achLayersGrid" class="ach-layers-grid"></div>
      </div>

      <div class="ach-section">
        <div class="ach-section-title"><span>4. NOTA DE LÓGICA (OPCIONAL · PARA IMPLEMENTAR DEPOIS NO CHAT)</span></div>
        <div class="ach-field">
          <textarea id="achLogicNote" placeholder="Ex: Desbloquear automaticamente para quem atingir 10 vitórias seguidas ou bater 1:08.50…" data-ach-field="logicNote">${esc(sel.logicNote)}</textarea>
        </div>
      </div>

      <div class="ach-section">
        <div class="ach-section-title">
          <span>5. PILOTOS VINCULADOS (<span id="achPlayersCnt">${Object.keys(sel.players || {}).length}</span>)</span>
          <button type="button" class="ach-btn is-danger is-sm" id="achClearPlayers">LIMPAR TODOS</button>
        </div>
        <div class="ach-players-add">
          <input type="text" class="ach-search" style="margin:0" id="achPlayerFilter" placeholder="Filtrar piloto..." value="${esc(state.playerFilter)}">
          <input type="text" class="ach-search" style="margin:0" id="achAddNick" placeholder="Adicionar nick (ex: J0gr)">
          <button type="button" class="ach-btn is-primary is-sm" id="achAddNickBtn">+ ADD</button>
        </div>
        <div class="ach-players-bulk">
          <textarea id="achBulkNicks" class="ach-search" style="margin:0;min-height:46px" placeholder="Adicionar em lote (um por linha ou separados por vírgula)..."></textarea>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="ach-btn is-sm" id="achBulkAddBtn">+ ADICIONAR EM LOTE</button>
          </div>
        </div>
        <div id="achPlayersList" class="ach-players-list"></div>
      </div>
    `;

    host.querySelector('#achEnabled')?.addEventListener('change', ev => {
      sel.enabled = Boolean(ev.target.checked);
      markDirty();
      renderList();
    });
    host.querySelectorAll('[data-ach-field]').forEach(el => {
      el.addEventListener('input', () => {
        const f = el.dataset.achField;
        if (f === 'id') {
          const prevId = sel.id;
          const next = el.value;
          sel.id = next;
          if (state.selectedId === prevId) state.selectedId = next;
        } else if (f === 'order') {
          sel.order = Number(el.value || 0) || 0;
        } else {
          sel[f] = el.value;
        }
        markDirty();
        if (headTitle && f === 'title') headTitle.textContent = `EDITOR // ${sel.title.toUpperCase()}`;
        renderList();
        renderPreviewOnly();
        if (f === 'color' || f === 'accent' || f === 'frameColor') {
          const cp = host.querySelector(`[data-ach-color="${f}"]`);
          if (cp && /^#[0-9a-fA-F]{6}$/.test(el.value.trim())) cp.value = el.value.trim();
        }
      });
    });
    host.querySelectorAll('[data-ach-color]').forEach(cp => {
      cp.addEventListener('input', () => {
        const f = cp.dataset.achColor;
        sel[f] = cp.value;
        sel.style = 'custom';
        const txt = host.querySelector(`[data-ach-field="${f}"]`);
        if (txt) txt.value = cp.value;
        const stSel = host.querySelector('#achStyle');
        if (stSel) stSel.value = 'custom';
        markDirty();
        renderList();
        renderPreviewOnly();
      });
    });
    host.querySelectorAll('[data-ach-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pk = btn.dataset.achPreset;
        const p = STYLE_PRESETS[pk];
        if (!p) return;
        sel.style = pk;
        sel.color = p.color;
        sel.accent = p.accent;
        sel.frameColor = p.frameColor;
        markDirty();
        render();
      });
    });
    host.querySelector('#achPlayerFilter')?.addEventListener('input', ev => {
      state.playerFilter = ev.target.value;
      renderPlayersList();
    });
    const addOne = () => {
      const inp = host.querySelector('#achAddNick');
      const nick = String((inp && inp.value) || '').trim();
      if (!nick) return;
      const key = nick.toLowerCase();
      sel.players[key] = Object.assign({ nickname: nick }, sel.players[key] || {});
      sel.players[key].nickname = nick;
      if (inp) inp.value = '';
      state.previewName = nick;
      const pInp = state.mountedEl && state.mountedEl.querySelector('#achPreviewName');
      if (pInp) pInp.value = nick;
      markDirty();
      renderPlayersList();
      renderList();
      renderPreviewOnly();
    };
    host.querySelector('#achAddNickBtn')?.addEventListener('click', addOne);
    host.querySelector('#achAddNick')?.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') { ev.preventDefault(); addOne(); }
    });
    host.querySelector('#achBulkAddBtn')?.addEventListener('click', () => {
      const ta = host.querySelector('#achBulkNicks');
      const raw = String((ta && ta.value) || '');
      const parts = raw.split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean);
      if (!parts.length) return;
      let added = 0;
      parts.forEach(nick => {
        const k = nick.toLowerCase();
        if (!sel.players[k]) {
          sel.players[k] = { nickname: nick };
          added++;
        }
      });
      if (ta) ta.value = '';
      markDirty();
      setStatus(`${added} novo(s) piloto(s) adicionado(s) em "${sel.title}". Clique em SALVAR TUDO para publicar.`, 'ok');
      renderPlayersList();
      renderList();
    });
    host.querySelector('#achClearPlayers')?.addEventListener('click', () => {
      const n = Object.keys(sel.players || {}).length;
      if (!n) return;
      if (!window.confirm(`Remover todos os ${n} pilotos de "${sel.title}"?`)) return;
      sel.players = {};
      markDirty();
      renderPlayersList();
      renderList();
    });

    renderPreviewAndLayers();
    renderPlayersList();
  }

  function render() {
    if (!state.mountedEl) return;
    state.mountedEl.innerHTML = `
      <div class="hud-card-header" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <span><span class="hud-header-accent">STUDIO //</span> ACHIEVEMENTS CREATOR &amp; EDITOR</span>
        <div id="achToolbar" class="ach-studio-toolbar"></div>
      </div>
      <div class="hud-card-body ach-studio-wrap">
        <div id="achStatusBar" class="ach-status-bar ${state.statusKind ? 'is-' + state.statusKind : ''}">
          <span class="ach-status-msg">${esc(state.statusMsg)}</span>
          <span style="font-size:10px;color:#8290a6;">${state.seeded ? 'FONTE: LIVE (Apps Script)' : 'FONTE: SEED (achievements.json)'}</span>
        </div>
        <div class="ach-studio-grid">
          <aside class="ach-pane">
            <div class="ach-pane-head"><span>BADGES</span><span id="achListCnt" class="ach-badge-cnt">0</span></div>
            <div class="ach-pane-body">
              <input type="text" id="achListFilter" class="ach-search" placeholder="Buscar badge..." value="${esc(state.listFilter)}">
              <div id="achList" class="ach-list"></div>
            </div>
          </aside>

          <section class="ach-pane">
            <div class="ach-pane-head"><span id="achEditorHead">EDITOR</span></div>
            <div id="achEditorBody" class="ach-pane-body"></div>
          </section>

          <aside class="ach-pane ach-preview-pane">
            <div class="ach-pane-head"><span>PREVIEW AO VIVO (1:1)</span></div>
            <div class="ach-pane-body">
              <div id="achPreviewStage" class="ach-preview-stage"></div>
              <div class="ach-preview-controls">
                <div class="ach-field">
                  <label for="achPreviewName">Nickname no preview</label>
                  <input type="text" id="achPreviewName" value="${esc(state.previewName)}" placeholder="J0gr">
                </div>
                <p class="ach-preview-note">
                  Camadas PNG empilhadas na ordem: <b>Fundo (BG)</b> → <b>Emblema</b> → <b>Textos</b> → <b>Moldura (Frame)</b>.<br>
                  Salvar publica direto nos perfis de <code>/bayview_live/</code> sem rebuild do GitHub Pages.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    state.mountedEl.querySelector('#achListFilter')?.addEventListener('input', ev => {
      state.listFilter = ev.target.value;
      renderList();
    });
    state.mountedEl.querySelector('#achPreviewName')?.addEventListener('input', ev => {
      state.previewName = ev.target.value;
      renderPreviewOnly();
    });

    renderToolbar();
    renderList();
    renderEditor();
  }

  window.WotanAchievementsStudio = {
    mount(el, forceReload) {
      state.mountedEl = el;
      render();
      if (!state.loaded || forceReload) {
        loadAll(false);
      } else {
        hydrateMediaKeys();
      }
    },
    reload() {
      return loadAll(true);
    }
  };
})();
