(function (globalScope) {
  'use strict';

  const WORKER_URL = 'https://wotan-khan-live.wotan-khan-live.workers.dev';
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec';
  const VAULT_SESSION_KEY = 'wotan_vault_session_v1';
  const TICKET_STORAGE_KEY = 'horus_wotan_khan_ticket_v1';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  function injectStyles() {
    if (document.getElementById('wotanHorusApisCss')) return;
    const style = document.createElement('style');
    style.id = 'wotanHorusApisCss';
    style.textContent = `
      .hapi-root { display: grid; gap: 16px; color: #eef2f8; }
      .hapi-root .khp-panel {
        padding: 18px 20px;
        border: 1px solid #262e3e;
        border-radius: 12px;
        background: linear-gradient(155deg, rgba(20, 24, 34, 0.96), rgba(10, 12, 18, 0.98));
      }
      .hapi-root .khp-panel.is-twitch {
        border-color: rgba(145, 70, 255, 0.6);
        background:
          radial-gradient(ellipse 60% 80% at 88% 15%, rgba(145, 70, 255, 0.18), transparent 60%),
          linear-gradient(155deg, #160c28 0%, #0b0914 100%);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48), 0 0 26px rgba(145, 70, 255, 0.14);
      }
      .hapi-root .khp-panel-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 10px; margin-bottom: 10px;
      }
      .hapi-root .khp-panel-head h2 {
        margin: 0; font: 800 14px Orbitron, sans-serif; letter-spacing: .07em; color: #fff;
      }
      .hapi-root .khp-panel-head h2 span { color: #b78aff; }
      .hapi-root .khp-sub { margin: 0 0 12px; color: #cbd5e1; font-size: 13px; line-height: 1.48; }
      .hapi-root .khp-ext-pill {
        display: inline-flex; align-items: center; padding: 5px 11px; border-radius: 999px;
        border: 1px solid rgba(169, 112, 255, 0.55); background: rgba(76, 29, 149, 0.35);
        color: #f3e8ff; font: 800 9.5px Orbitron, sans-serif; letter-spacing: .07em;
      }
      .hapi-root .khp-btn {
        display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px;
        border-radius: 8px; border: 1px solid #354056; background: #151a26; color: #e2e8f0;
        font: 800 10px Orbitron, sans-serif; letter-spacing: .07em; cursor: pointer; text-decoration: none;
      }
      .hapi-root .khp-btn:hover { border-color: #60a5fa; color: #fff; }
      .hapi-root .khp-btn.is-twitch {
        border-color: #a970ff; background: linear-gradient(135deg, #9146ff 0%, #6421d9 100%);
        color: #fff; box-shadow: 0 0 16px rgba(145, 70, 255, 0.4);
      }
      .hapi-root .khp-btn.is-twitch:hover { border-color: #e9d5ff; }
      .hapi-root .khp-btn.is-primary {
        border-color: #38bdf8; background: linear-gradient(135deg, #0b4a67 0%, #0f2c3a 100%); color: #e0f2fe;
      }
      .hapi-root .khp-btn.is-danger {
        border-color: #7f1d1d; background: rgba(127, 29, 29, 0.25); color: #fecaca;
      }
      .hapi-root .khp-btn.is-danger:hover { border-color: #ef4444; background: rgba(185, 28, 28, 0.42); color: #fff; }
      .hapi-root .khp-api-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .hapi-root .khp-api-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .hapi-root .khp-field { display: grid; gap: 5px; font-size: 11px; font-weight: 700; color: #b7c2d6; }
      .hapi-root .khp-input, .hapi-root .khp-select {
        width: 100%; padding: 9px 11px; border-radius: 7px; border: 1px solid #30394d;
        background: #0b0e15; color: #eef2f8; font-size: 13px; font-family: inherit;
      }
      .hapi-root .khp-input:focus, .hapi-root .khp-select:focus { outline: none; border-color: #a855f7; }
      .hapi-root .khp-chk-row { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #dbeafe; cursor: pointer; }
      .hapi-root .khp-chk-row input { width: 16px; height: 16px; accent-color: #9146ff; }
      .hapi-root .khp-status-msg { padding: 10px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 700; margin-top: 8px; }
      .hapi-root .khp-status-msg.is-hidden { display: none; }
      .hapi-root .khp-status-msg.is-ok { border: 1px solid rgba(77, 255, 136, 0.45); background: rgba(16, 60, 36, 0.35); color: #86efac; }
      .hapi-root .khp-status-msg.is-err { border: 1px solid rgba(255, 43, 61, 0.55); background: rgba(127, 29, 29, 0.32); color: #fecaca; }
      .hapi-root .khp-secret-box {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 10px; padding: 14px 16px; border-radius: 10px;
        border: 1px solid rgba(77, 255, 136, 0.55); background: rgba(16, 60, 36, 0.35); margin-top: 10px;
      }
      .hapi-root .khp-secret-box[hidden], .khp-secret-box[hidden] { display: none !important; }
      .hapi-root .khp-secret-box code {
        font-size: 13.5px; color: #fde68a; background: #090b10; padding: 7px 12px;
        border-radius: 7px; border: 1px solid #2b3447; word-break: break-all;
      }
      .hapi-root .khp-table-wrap { overflow-x: auto; }
      .hapi-root .khp-table { width: 100%; border-collapse: collapse; font-size: 12.5px; font-variant-numeric: tabular-nums; }
      .hapi-root .khp-table th, .hapi-root .khp-table td { padding: 8px 10px; border-bottom: 1px solid #222938; text-align: right; white-space: nowrap; }
      .hapi-root .khp-table th:first-child, .hapi-root .khp-table td:first-child { text-align: left; }
      .hapi-root .khp-table thead th { background: #141925; color: #9ba8be; font: 800 9px Orbitron, sans-serif; letter-spacing: .07em; }
      .hapi-root .khp-badge {
        display: inline-block; padding: 2px 8px; border-radius: 999px;
        font: 800 9px Orbitron, sans-serif; letter-spacing: .06em; text-transform: uppercase;
      }
      .hapi-root .khp-badge.is-active { background: rgba(77, 255, 136, 0.16); color: #4dff88; border: 1px solid rgba(77, 255, 136, 0.45); }
      .hapi-root .khp-badge.is-revoked { background: rgba(255, 43, 61, 0.16); color: #fda4af; border: 1px solid rgba(255, 43, 61, 0.45); }
      .hapi-root .khp-badge.is-bound { background: rgba(168, 85, 247, 0.2); color: #e9d5ff; border: 1px solid rgba(168, 85, 247, 0.5); }
      @media (max-width: 900px) {
        .hapi-root .khp-api-grid-2, .hapi-root .khp-api-grid-3 { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildMarkup(opts) {
    const khanHref = (opts && opts.khanUrl) || '../khan/';
    return `
      <div class="hapi-root">
        <section class="khp-panel is-twitch">
          <div class="khp-panel-head">
            <div>
              <h2><span>KHAN //</span> GERENCIADOR DE APIS &amp; SERVIDOR PARALELO HORUS</h2>
              <span id="khpDriveLink" style="font-size:12px;color:#d8b4fe;">Banco Privado Google Drive + Horus Worker (Max 32 Slots)</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span id="khpApiAuthStatus" class="khp-ext-pill">CONNECTING HORUS…</span>
              <a class="khp-btn" href="${esc(khanHref)}">OPEN KHAN ↗</a>
              <a class="khp-btn" href="https://horus-live-tracker.pages.dev/" target="_blank" rel="noopener">OPEN RADAR ↗</a>
            </div>
          </div>
          <p class="khp-sub">Controle Admin de API Keys únicas (1 por navegador: Chrome ≠ Firefox) gravadas com hash <code>SHA-256</code> no <strong>Google Drive Privado</strong> e cofre criptografado <code>AES-GCM-256</code> em <code>wotan-khan-live</code>. No Discord, <code>/reset_password</code> é restrito apenas à sua conta Administrator.</p>
          <div id="khpApiMsg" class="khp-status-msg is-hidden" role="status" aria-live="polite"></div>
          <div id="khpNewSecretWrap" class="khp-secret-box" hidden>
            <div>
              <strong id="khpNewSecretTitle" style="display:block;color:#4dff88;font:800 12px Orbitron,sans-serif;margin-bottom:6px;">NOVA API KEY IMPRESSA (DRIVE PRIVADO + WORKER)</strong>
              <code id="khpNewSecretCode"></code>
            </div>
            <button type="button" id="khpCopySecretBtn" class="khp-btn is-twitch">COPIAR API KEY</button>
          </div>
        </section>

        <div class="khp-api-grid-2">
          <form id="khpMintApiForm" class="khp-panel is-twitch">
            <div class="khp-panel-head">
              <h2><span>01 //</span> IMPRIMIR NOVA API KEY</h2>
            </div>
            <p class="khp-sub">Imprima chaves ilimitadas (uma por navegador). Reutilizar a mesma chave entre navegadores diferentes é bloqueado automaticamente.</p>
            <div style="display:grid;gap:10px;">
              <label class="khp-field">
                <span>Nickname do Piloto</span>
                <input id="khpMintNick" type="text" class="khp-input" placeholder="Ex: WotanChrome" required>
              </label>
              <div class="khp-api-grid-2" style="gap:10px;">
                <label class="khp-field">
                  <span>Rótulo</span>
                  <input id="khpMintLabel" type="text" class="khp-input" placeholder="Chrome Desktop" required>
                </label>
                <label class="khp-field">
                  <span>Navegador</span>
                  <select id="khpMintBrowser" class="khp-select">
                    <option value="chrome">Chrome / Chromium</option>
                    <option value="firefox">Firefox</option>
                    <option value="edge">Edge</option>
                    <option value="opera">Opera</option>
                    <option value="any">Outro</option>
                  </select>
                </label>
              </div>
              <button type="submit" id="khpMintBtn" class="khp-btn is-twitch" style="justify-content:center;padding:11px 16px;">IMPRIMIR API KEY AGORA →</button>
            </div>
          </form>

          <form id="khpLiveCfgForm" class="khp-panel">
            <div class="khp-panel-head">
              <h2><span>02 //</span> LIMITER LIVE (MAX 32 SLOTS) &amp; DISPLAY</h2>
            </div>
            <div style="display:grid;gap:11px;">
              <div class="khp-api-grid-3">
                <label class="khp-field"><span>Max Slots (1..32)</span><input id="khpCfgMaxSlots" type="number" min="1" max="32" value="32" class="khp-input"></label>
                <label class="khp-field"><span>Batch ms</span><input id="khpCfgBatchMs" type="number" min="500" max="10000" step="250" value="2000" class="khp-input"></label>
                <label class="khp-field"><span>Hz</span><input id="khpCfgSampleHz" type="number" min="1" max="20" value="5" class="khp-input"></label>
              </div>
              <label class="khp-chk-row"><input id="khpCfgPublicDisplay" type="checkbox" checked> Display Cruzado Público ativo (/bvtv/, /live/, Horus Radar)</label>
              <label class="khp-chk-row"><input id="khpCfgRequireKey" type="checkbox" checked> Exigir API Key única por navegador</label>
              <label class="khp-chk-row"><input id="khpCfgOnlyInRace" type="checkbox"> Aceitar somente durante corrida (desmarque para Free Roam + Race)</label>
              <button type="submit" class="khp-btn is-primary" style="justify-content:center;padding:11px 16px;">SALVAR CONFIGURAÇÃO HORUS →</button>
            </div>
          </form>
        </div>

        <section class="khp-panel">
          <div class="khp-panel-head">
            <h2><span>03 //</span> SLOTS AO VIVO AGORA NO RADAR (MAX 32)</h2>
            <button type="button" id="khpRefreshAllBtn" class="khp-btn">ATUALIZAR</button>
          </div>
          <div class="khp-table-wrap">
            <table class="khp-table">
              <thead><tr><th>Slot</th><th>Nickname</th><th>Tier</th><th>Key ID</th><th>Modo</th><th>Ação</th></tr></thead>
              <tbody id="khpActiveSlotsBody">
                <tr><td colspan="6" style="text-align:center;color:#9faac0;">Carregando slots ativos…</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="khp-panel">
          <div class="khp-panel-head">
            <h2><span>04 //</span> API KEYS NO WORKER PARALELO (BROWSER LOCK + REVOGAÇÃO)</h2>
          </div>
          <div class="khp-table-wrap">
            <table class="khp-table">
              <thead><tr><th>Key ID</th><th>Chave</th><th>Nick</th><th>Rótulo / Browser</th><th>Browser Lock</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody id="khpWorkerKeysBody">
                <tr><td colspan="7" style="text-align:center;color:#9faac0;">Carregando API Keys do Worker…</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="khp-panel">
          <div class="khp-panel-head">
            <h2><span>05 //</span> BANCO PRIVADO GOOGLE DRIVE (REPOSITÓRIO SECRETO DE APIS)</h2>
          </div>
          <div class="khp-table-wrap">
            <table class="khp-table">
              <thead><tr><th>Key ID</th><th>Chave</th><th>Nick</th><th>Owner Email</th><th>Browser Lock</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody id="khpDriveKeysBody">
                <tr><td colspan="7" style="text-align:center;color:#9faac0;">Carregando planilha privada Drive…</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }

  function readVaultSessionToken() {
    try {
      const raw = localStorage.getItem(VAULT_SESSION_KEY);
      if (!raw) return '';
      const parsed = JSON.parse(raw);
      return String((parsed && parsed.sessionToken) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function readTicket() {
    try {
      const raw = sessionStorage.getItem(TICKET_STORAGE_KEY);
      if (!raw) return '';
      const p = JSON.parse(raw);
      if (p && p.ticket && (!p.expiresAt || p.expiresAt > Date.now() + 20000)) return p.ticket;
    } catch (_) {}
    return '';
  }

  async function callAppsScript(payload) {
    const r = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return r.json().catch(() => ({ ok: false }));
  }

  function mount(containerEl, opts) {
    if (!containerEl) return null;
    injectStyles();
    if (!containerEl.querySelector('#khpMintApiForm')) {
      containerEl.innerHTML = buildMarkup(opts);
    }

    const q = id => containerEl.querySelector('#' + id) || document.getElementById(id);
    const msgEl = q('khpApiMsg');
    const authPill = q('khpApiAuthStatus');
    const driveLinkEl = q('khpDriveLink');
    const secretWrap = q('khpNewSecretWrap');
    const secretTitle = q('khpNewSecretTitle') || (secretWrap && secretWrap.querySelector('strong'));
    const secretCodeEl = q('khpNewSecretCode');
    const slotsBody = q('khpActiveSlotsBody');
    const workerBody = q('khpWorkerKeysBody');
    const driveBody = q('khpDriveKeysBody');

    function showSecretBanner(apiKey, headingText) {
      if (secretTitle && headingText) secretTitle.textContent = headingText;
      if (secretWrap) secretWrap.hidden = false;
      if (secretCodeEl) secretCodeEl.textContent = apiKey;
    }

    async function revealAndCopyKey(keyId, btnEl) {
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'LENDO…'; }
      try {
        const res = await callWorker('/api/broadcast/keys/reveal', 'POST', { keyId });
        if (!res || res.status >= 400 || !res.data || !res.data.ok || !res.data.apiKey) {
          showMsg((res && res.data && res.data.error) || `Não foi possível recuperar a chave ${keyId}.`, true);
          return;
        }
        const rawKey = res.data.apiKey;
        showSecretBanner(rawKey, `API KEY RECUPERADA (${keyId})`);
        let copied = false;
        try {
          await navigator.clipboard.writeText(rawKey);
          copied = true;
        } catch (_) {}
        if (btnEl) {
          btnEl.textContent = copied ? 'COPIADA ✓' : 'EXIBIDA ↑';
          setTimeout(() => { if (btnEl.isConnected) btnEl.textContent = 'COPIAR'; }, 1600);
        }
        showMsg(copied
          ? `API Key ${keyId} copiada! Cole na extensão do navegador.`
          : `API Key ${keyId} exibida no quadro verde acima — clique em COPIAR API KEY.`);
      } finally {
        if (btnEl && btnEl.isConnected) btnEl.disabled = false;
      }
    }

    function showMsg(text, isErr = false) {
      if (!msgEl) return;
      msgEl.className = 'khp-status-msg ' + (isErr ? 'is-err' : 'is-ok');
      msgEl.textContent = text;
    }

    async function ensureTicket(force = false) {
      if (!force) {
        const cached = readTicket();
        if (cached) return cached;
      }
      const sessionToken = readVaultSessionToken();
      if (!sessionToken) return '';
      const r = await fetch(`${WORKER_URL}/api/broadcast/auth?room=main`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionToken }),
      });
      const d = await r.json().catch(() => ({ ok: false }));
      if (r.ok && d.ok && d.ticket) {
        sessionStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify({ ticket: d.ticket, email: d.email, expiresAt: d.expiresAt }));
        if (authPill) authPill.textContent = `ADMIN: ${String(d.email || 'OWNER').toUpperCase()}`;
        return d.ticket;
      }
      return '';
    }

    async function callWorker(path, method = 'GET', body = null) {
      let ticket = await ensureTicket(false);
      if (!ticket) return { status: 401, data: { ok: false, error: 'Sessão Admin Wotan Race necessária.' } };
      const url = `${WORKER_URL}${path}${path.includes('?') ? '&' : '?'}room=main`;
      let r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-Khan-Ticket': ticket },
        body: body ? JSON.stringify(body) : null,
      });
      if (r.status === 401) {
        ticket = await ensureTicket(true);
        if (ticket) {
          r = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json', 'X-Khan-Ticket': ticket },
            body: body ? JSON.stringify(body) : null,
          });
        }
      }
      return { status: r.status, data: await r.json().catch(() => ({ ok: false })) };
    }

    async function loadAll() {
      if (!containerEl.isConnected) return;
      const sess = readVaultSessionToken();
      const [stResp, keysResp, driveResp] = await Promise.all([
        callWorker('/api/status'),
        callWorker('/api/broadcast/keys'),
        sess ? callAppsScript({ action: 'adminListLiveApiKeys', sessionToken: sess }) : Promise.resolve({ ok: false }),
      ]);
      if (!containerEl.isConnected) return;

      if (stResp.status === 401 || keysResp.status === 401) {
        if (authPill) authPill.textContent = 'AUTH HORUS REJECTED';
        showMsg((stResp.data && stResp.data.error) || 'Falha ao autenticar sessão Admin no Worker Horus.', true);
        return;
      }
      if (authPill && authPill.textContent.includes('CONNECTING')) authPill.textContent = 'HORUS ONLINE';

      const snap = stResp.data || {};
      const cfg = snap.config || {};
      if (q('khpCfgMaxSlots')) q('khpCfgMaxSlots').value = cfg.maxSlots || 32;
      if (q('khpCfgBatchMs')) q('khpCfgBatchMs').value = cfg.batchMs || 2000;
      if (q('khpCfgSampleHz')) q('khpCfgSampleHz').value = cfg.sampleHz || 5;
      if (q('khpCfgPublicDisplay')) q('khpCfgPublicDisplay').checked = cfg.publicDisplay !== false;
      if (q('khpCfgRequireKey')) q('khpCfgRequireKey').checked = cfg.requireApiKey !== false;
      if (q('khpCfgOnlyInRace')) q('khpCfgOnlyInRace').checked = Boolean(cfg.onlyInRace);

      const active = snap.active || [];
      if (slotsBody) {
        if (!active.length) {
          slotsBody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#9faac0;">Nenhum carro live conectado no momento.</td></tr>';
        } else {
          slotsBody.innerHTML = '';
          for (const sl of active) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td>#${sl.slotIndex}</td>
              <td><strong>${esc(sl.nick)}</strong></td>
              <td>${esc(sl.tier)}</td>
              <td><code>${esc(sl.keyId || sl.key || '-')}</code></td>
              <td>${sl.inRace ? 'RACE' : 'ROAM'}</td>
              <td><button type="button" class="khp-btn is-danger">KICK</button></td>
            `;
            tr.querySelector('button').addEventListener('click', async () => {
              await callWorker('/api/broadcast/kick', 'POST', { keyId: sl.keyId || '', nick: sl.nick });
              showMsg(`Piloto ${sl.nick} desconectado.`);
              await loadAll();
            });
            slotsBody.appendChild(tr);
          }
        }
      }

      const wKeys = (keysResp.data && keysResp.data.keys) || [];
      const revealableIds = new Set(wKeys.filter(k => Number(k.canReveal) === 1).map(k => k.keyId));
      if (workerBody) {
        if (!wKeys.length) {
          workerBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#9faac0;">Nenhuma chave registrada no Worker paralelo.</td></tr>';
        } else {
          workerBody.innerHTML = '';
          for (const k of wKeys) {
            const act = String(k.status || '').toUpperCase() === 'ACTIVE';
            const canCp = Number(k.canReveal) === 1;
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td><code>${esc(k.keyId)}</code></td>
              <td><code>${esc(k.maskedKey)}</code></td>
              <td>${esc(k.nickname || '-')}</td>
              <td>${esc(k.label || '')} (${esc(k.browserHint || 'any')})</td>
              <td>${k.boundInstallId ? `<span class="khp-badge is-bound">${esc(k.boundInstallId.slice(0, 14))}</span>` : '<span style="color:#9faac0;">Livre</span>'}</td>
              <td><span class="khp-badge ${act ? 'is-active' : 'is-revoked'}">${esc(k.status)}</span></td>
              <td style="display:flex;gap:6px;justify-content:flex-end;align-items:center;">
                ${canCp ? `<button type="button" class="khp-btn is-primary" data-cp="${esc(k.keyId)}">COPIAR</button>` : '<span class="khp-badge" style="border:1px solid #334155;color:#94a3b8;background:#0f172a;" title="Chave gerada só com hash SHA-256 antes do cofre criptografado">SÓ HASH</span>'}
                ${k.boundInstallId ? `<button type="button" class="khp-btn" data-ub="${esc(k.keyId)}">UNBIND</button>` : ''}
                ${act ? `<button type="button" class="khp-btn is-danger" data-rv="${esc(k.keyId)}">REVOGAR</button>` : ''}
              </td>
            `;
            const cp = tr.querySelector('[data-cp]');
            if (cp) cp.addEventListener('click', () => revealAndCopyKey(k.keyId, cp));
            const ub = tr.querySelector('[data-ub]');
            if (ub) ub.addEventListener('click', async () => {
              await callWorker('/api/broadcast/keys/unbind', 'POST', { keyId: k.keyId });
              if (sess) callAppsScript({ action: 'adminUnbindLiveApiKey', sessionToken: sess, keyId: k.keyId }).catch(() => {});
              showMsg(`Lock de navegador resetado para ${k.keyId}.`);
              await loadAll();
            });
            const rv = tr.querySelector('[data-rv]');
            if (rv) rv.addEventListener('click', async () => {
              const res = await callWorker('/api/broadcast/keys/revoke', 'POST', { keyId: k.keyId });
              if (sess) callAppsScript({ action: 'adminRevokeLiveApiKey', sessionToken: sess, keyId: k.keyId }).catch(() => {});
              showMsg(`API Key ${k.keyId} revogada! Sockets derrubados: ${(res.data && res.data.disconnected) || 0}`);
              await loadAll();
            });
            workerBody.appendChild(tr);
          }
        }
      }

      if (driveResp && driveResp.ok && Array.isArray(driveResp.keys)) {
        if (driveLinkEl && driveResp.dbUrl) {
          driveLinkEl.innerHTML = `Banco Privado ativo (${esc(driveResp.owner)}): <a href="${esc(driveResp.dbUrl)}" target="_blank" rel="noopener" style="color:#ffd875;text-decoration:underline;">Abrir Planilha Privada Drive ↗</a>`;
        }
        if (driveBody) {
          if (!driveResp.keys.length) {
            driveBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#9faac0;">Nenhuma chave salva ainda na planilha privada do Drive.</td></tr>';
          } else {
            driveBody.innerHTML = '';
            for (const dk of driveResp.keys) {
              const act = String(dk.status || '').toUpperCase() === 'ACTIVE';
              const canCp = revealableIds.has(dk.keyId);
              const tr = document.createElement('tr');
              tr.innerHTML = `
                <td><code>${esc(dk.keyId)}</code></td>
                <td><code>${esc(dk.maskedKey)}</code></td>
                <td>${esc(dk.nickname)}</td>
                <td>${esc(dk.ownerEmail)}</td>
                <td>${dk.boundInstallId ? `<span class="khp-badge is-bound">${esc(dk.boundInstallId.slice(0, 14))}</span>` : '<span style="color:#9faac0;">Livre</span>'}</td>
                <td><span class="khp-badge ${act ? 'is-active' : 'is-revoked'}">${esc(dk.status)}</span></td>
                <td style="display:flex;gap:6px;justify-content:flex-end;align-items:center;">
                  ${canCp ? `<button type="button" class="khp-btn is-primary" data-dcp="${esc(dk.keyId)}">COPIAR</button>` : '<span class="khp-badge" style="border:1px solid #334155;color:#94a3b8;background:#0f172a;" title="Chave gerada só com hash SHA-256 antes do cofre criptografado">SÓ HASH</span>'}
                  ${dk.boundInstallId ? `<button type="button" class="khp-btn" data-dub="${esc(dk.keyId)}">UNBIND</button>` : ''}
                  ${act ? `<button type="button" class="khp-btn is-danger" data-drv="${esc(dk.keyId)}">REVOGAR</button>` : ''}
                </td>
              `;
              const dcp = tr.querySelector('[data-dcp]');
              if (dcp) dcp.addEventListener('click', () => revealAndCopyKey(dk.keyId, dcp));
              const dub = tr.querySelector('[data-dub]');
              if (dub) dub.addEventListener('click', async () => {
                await callAppsScript({ action: 'adminUnbindLiveApiKey', sessionToken: sess, keyId: dk.keyId });
                await callWorker('/api/broadcast/keys/unbind', 'POST', { keyId: dk.keyId });
                showMsg(`Unbind concluído (Drive + Worker) para ${dk.keyId}.`);
                await loadAll();
              });
              const drv = tr.querySelector('[data-drv]');
              if (drv) drv.addEventListener('click', async () => {
                await callAppsScript({ action: 'adminRevokeLiveApiKey', sessionToken: sess, keyId: dk.keyId });
                await callWorker('/api/broadcast/keys/revoke', 'POST', { keyId: dk.keyId });
                showMsg(`Key ${dk.keyId} revogada no Drive + Worker.`);
                await loadAll();
              });
              driveBody.appendChild(tr);
            }
          }
        }
      }
    }

    const mintForm = q('khpMintApiForm');
    if (mintForm && mintForm.dataset.hapiWired !== '1') {
      mintForm.dataset.hapiWired = '1';
      mintForm.addEventListener('submit', async ev => {
        ev.preventDefault();
        const nickname = q('khpMintNick').value.trim();
        const label = q('khpMintLabel').value.trim() || 'KHAN Key';
        const browserHint = q('khpMintBrowser').value;
        const sess = readVaultSessionToken();

        let mintedKey = '';
        let keyId = '';
        if (sess) {
          const dr = await callAppsScript({
            action: 'adminMintLiveApiKey',
            sessionToken: sess,
            nickname,
            label,
            browserHint,
          });
          if (dr && dr.ok && dr.apiKey) {
            mintedKey = dr.apiKey;
            keyId = (dr.keyRecord && dr.keyRecord.keyId) || '';
          }
        }

        const wr = await callWorker('/api/broadcast/keys/mint', 'POST', {
          nickname,
          label,
          browserHint,
          preMintedKey: mintedKey,
          keyId,
        });
        const finalKey = mintedKey || (wr.data && wr.data.apiKey) || '';
        const finalId = keyId || (wr.data && wr.data.record && wr.data.record.key_id) || '';
        if (finalKey) {
          showSecretBanner(finalKey, 'NOVA API KEY IMPRESSA (DRIVE PRIVADO + WORKER)');
          showMsg(`API Key ${finalId} impressa para ${nickname} (${browserHint}) e salva no Drive Privado + cofre Horus!`);
          await loadAll();
        } else {
          showMsg((wr.data && wr.data.error) || 'Falha ao imprimir API Key.', true);
        }
      });
    }

    const cfgForm = q('khpLiveCfgForm');
    if (cfgForm && cfgForm.dataset.hapiWired !== '1') {
      cfgForm.dataset.hapiWired = '1';
      cfgForm.addEventListener('submit', async ev => {
        ev.preventDefault();
        const payload = {
          maxSlots: Number(q('khpCfgMaxSlots').value || 32),
          batchMs: Number(q('khpCfgBatchMs').value || 2000),
          sampleHz: Number(q('khpCfgSampleHz').value || 5),
          publicDisplay: q('khpCfgPublicDisplay').checked,
          requireApiKey: q('khpCfgRequireKey').checked,
          onlyInRace: q('khpCfgOnlyInRace').checked,
        };
        const r = await callWorker('/api/broadcast/config', 'POST', payload);
        if (r.data && r.data.ok) {
          showMsg(`Config salva! Max Slots: ${r.data.config.maxSlots} · Display Público: ${r.data.config.publicDisplay}`);
          await loadAll();
        } else {
          showMsg((r.data && r.data.error) || 'Falha ao salvar configuração.', true);
        }
      });
    }

    const copyBtn = q('khpCopySecretBtn');
    if (copyBtn && copyBtn.dataset.hapiWired !== '1') {
      copyBtn.dataset.hapiWired = '1';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(secretCodeEl.textContent.trim());
          showMsg('API Key copiada! Cole no popup da extensão do navegador correspondente.');
        } catch (_) {}
      });
    }

    const refBtn = q('khpRefreshAllBtn');
    if (refBtn && refBtn.dataset.hapiWired !== '1') {
      refBtn.dataset.hapiWired = '1';
      refBtn.addEventListener('click', loadAll);
    }

    loadAll();
    return { reload: loadAll };
  }

  globalScope.WotanHorusApis = { mount };
})(window);
