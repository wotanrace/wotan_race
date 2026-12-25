(function () {
  'use strict';

  const Core = window.WotanKhanCore;
  if (!Core) return;
  Core.mountKhanNav('../../');

  const drop = document.getElementById('khpDropzone');
  const fileInp = document.getElementById('khpFileInput');
  const statusEl = document.getElementById('khpUploadStatus');
  const vaultBody = document.getElementById('khpVaultBody');
  const checkAll = document.getElementById('khpCheckAll');
  const analyzeBtn = document.getElementById('khpAnalyzeSelectedBtn');
  const clearBtn = document.getElementById('khpClearVaultBtn');
  const savedBadge = document.getElementById('khpSavedCount');

  let vaultMeta = [];
  const selectedIds = new Set();

  function setStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = 'khp-status-msg' + (kind === 'ok' ? ' is-ok' : kind === 'err' ? ' is-err' : '');
  }

  function syncActionButtons() {
    analyzeBtn.disabled = selectedIds.size === 0;
    analyzeBtn.textContent = selectedIds.size > 0
      ? `ANALYZE SELECTED (${selectedIds.size}) →`
      : 'ANALYZE SELECTED →';
    clearBtn.disabled = vaultMeta.length === 0;
    if (savedBadge) savedBadge.textContent = vaultMeta.length > 0 ? ` (${vaultMeta.length})` : '';
    if (checkAll) {
      checkAll.checked = vaultMeta.length > 0 && selectedIds.size === vaultMeta.length;
    }
  }

  async function renderVault() {
    vaultMeta = await Core.listRunsMeta();
    Array.from(selectedIds).forEach(id => {
      if (!vaultMeta.some(v => v.id === id)) selectedIds.delete(id);
    });
    if (!vaultMeta.length) {
      vaultBody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#8e9ab2;padding:22px;">No CSV runs uploaded yet. Drop a file above or load a demo run.</td></tr>';
      syncActionButtons();
      return;
    }
    vaultBody.innerHTML = vaultMeta.map(item => {
      const m = item.meta || {};
      const checked = selectedIds.has(item.id) ? 'checked' : '';
      return `<tr>
        <td><input type="checkbox" class="khp-chk" data-sel-id="${Core.esc(item.id)}" ${checked}></td>
        <td style="text-align:left;"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${Core.esc(item.color)};margin-right:6px;"></i>${Core.esc(item.name)}</td>
        <td>${Core.esc(m.carModel || '—')}</td>
        <td>${Core.esc(m.trackName || '—')}</td>
        <td>${Number(m.rows || 0).toLocaleString()}</td>
        <td>${Number(m.durationSec || 0).toFixed(2)}s</td>
        <td>${Number(m.distanceM || 0).toFixed(0)}m</td>
        <td>${Number(m.maxSpeedKmh || 0).toFixed(1)}</td>
        <td style="display:flex;gap:6px;justify-content:flex-end;">
          <a class="khp-mini-btn" href="${Core.esc(Core.resultsHref('../results/', [item.id]))}" data-open-id="${Core.esc(item.id)}">OPEN</a>
          <button type="button" class="khp-mini-btn is-del" data-del-id="${Core.esc(item.id)}">DEL</button>
        </td>
      </tr>`;
    }).join('');

    vaultBody.querySelectorAll('[data-sel-id]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) selectedIds.add(cb.dataset.selId);
        else selectedIds.delete(cb.dataset.selId);
        syncActionButtons();
      });
    });
    vaultBody.querySelectorAll('[data-open-id]').forEach(a => {
      a.addEventListener('click', () => Core.setActiveRunIds([a.dataset.openId]));
    });
    vaultBody.querySelectorAll('[data-del-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await Core.deleteRun(btn.dataset.delId);
        selectedIds.delete(btn.dataset.delId);
        renderVault();
      });
    });
    syncActionButtons();
  }

  function goToResults(ids) {
    Core.setActiveRunIds(ids);
    window.location.href = Core.resultsHref('../results/', ids);
  }

  async function ingestFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setStatus(`Parsing ${files.length} CSV file(s)…`, 'info');
    const parsedRuns = [];
    const existingCount = vaultMeta.length;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const text = await file.text();
        const run = Core.parseCsvText(text, file.name, existingCount + i);
        if (run) parsedRuns.push(run);
      } catch (_) {}
    }
    if (!parsedRuns.length) {
      setStatus('No valid telemetry rows found. Make sure the file is a KHAN Recorder CSV.', 'err');
      return;
    }
    try {
      const ids = await Core.saveRuns(parsedRuns);
      setStatus(`Saved ${parsedRuns.length} run(s) (${parsedRuns.reduce((s, r) => s + r.meta.rows, 0).toLocaleString()} samples). Opening Results…`, 'ok');
      setTimeout(() => goToResults(ids), 280);
    } catch (err) {
      setStatus('Failed to save run in browser storage: ' + (err && err.message ? err.message : 'unknown error'), 'err');
    }
  }

  drop.addEventListener('dragover', ev => { ev.preventDefault(); drop.classList.add('is-drag'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-drag'));
  drop.addEventListener('drop', ev => {
    ev.preventDefault();
    drop.classList.remove('is-drag');
    ingestFiles(ev.dataTransfer.files);
  });
  fileInp.addEventListener('change', () => {
    ingestFiles(fileInp.files);
    fileInp.value = '';
  });

  document.getElementById('khpDemoBtn').addEventListener('click', async () => {
    const demo = Core.buildDemoRun(1);
    if (!demo) return;
    const ids = await Core.saveRuns([demo]);
    setStatus('Demo run loaded. Opening Results…', 'ok');
    setTimeout(() => goToResults(ids), 220);
  });

  document.getElementById('khpDemoPairBtn').addEventListener('click', async () => {
    const r1 = Core.buildDemoRun(1);
    const r2 = Core.buildDemoRun(2);
    if (!r1 || !r2) return;
    const ids = await Core.saveRuns([r1, r2]);
    setStatus('2-run comparison demo loaded (350Z vs Skyline R34). Opening Results…', 'ok');
    setTimeout(() => goToResults(ids), 220);
  });

  checkAll.addEventListener('change', () => {
    selectedIds.clear();
    if (checkAll.checked) vaultMeta.forEach(v => selectedIds.add(v.id));
    renderVault();
  });

  analyzeBtn.addEventListener('click', () => {
    if (!selectedIds.size) return;
    goToResults(Array.from(selectedIds));
  });

  clearBtn.addEventListener('click', async () => {
    await Core.clearRuns();
    selectedIds.clear();
    Core.setActiveRunIds([]);
    setStatus('Telemetry vault cleared.', 'info');
    renderVault();
  });

  renderVault();
})();
