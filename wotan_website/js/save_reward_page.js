/*
 * Wotan Race save reward page. The NFSU2 save layout, money field and CRC
 * routines are adapted from hackch/NFSU2-Savegame-Editor (MIT License).
 * The save is processed only in this browser and is never sent to the server.
 */
(function () {
  'use strict';

  const GRANT_KEY = 'wotan_save_reward_grant_v1';
  const OUTPUT_KEY_PREFIX = 'wotan_save_reward_output_v1:';
  const REWARD_AMOUNT = 1000000;
  const MAX_MONEY = 0x7fffffff;
  const MONEY_OFF = 0xa16a;
  const HEADER_SIZE = 0x1c;
  const CRC_A_OFF = 0x10;
  const CRC_B_OFF = 0x14;
  const CRC_HEADER_OFF = 0x18;
  const crcTable = new Uint32Array(256);

  for (let i = 0; i < 256; i++) {
    let c = i << 24;
    for (let bit = 0; bit < 8; bit++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
    crcTable[i] = c >>> 0;
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }

  function getApiUrl() {
    const config = window.WOTAN_CONFIG || {};
    const params = new URLSearchParams(window.location.search);
    return String(params.get('api') || config.APPS_SCRIPT_URL || '').trim();
  }

  async function postAction(payload) {
    const apiUrl = getApiUrl();
    if (!apiUrl) throw new Error('Reward service is not configured.');
    const response = await fetch(apiUrl, {
      method:'POST',
      headers:{ 'Content-Type':'text/plain;charset=utf-8' },
      body:JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error((result && result.error) || 'Reward service request failed.');
    return result;
  }

  function nfsu2Crc(bytes, start, end) {
    if (end - start < 4) return 0;
    let register = ~(((bytes[start] << 24) | (bytes[start + 1] << 16) | (bytes[start + 2] << 8) | bytes[start + 3]) >>> 0) >>> 0;
    for (let i = start + 4; i < end; i++) register = (((register << 8) | bytes[i]) ^ crcTable[register >>> 24]) >>> 0;
    return ~register >>> 0;
  }

  function validateSave(bytes) {
    if (!bytes || bytes.length < MONEY_OFF + 4 || bytes.length < HEADER_SIZE) throw new Error('This file is too small to be an NFSU2 career save.');
    if (bytes[0] !== 0x32 || bytes[1] !== 0x30 || bytes[2] !== 0x43 || bytes[3] !== 0x4d) throw new Error('Choose a supported NFSU2 20CM career save file.');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint16(0x04, true) !== (bytes.length & 0xffff)) throw new Error('The save header does not match the file length.');
    const blockAStart = HEADER_SIZE;
    const blockAEnd = blockAStart + view.getUint32(0x08, true);
    const blockBEnd = blockAEnd + view.getUint32(0x0c, true);
    if (blockAEnd < blockAStart || blockBEnd !== bytes.length) throw new Error('The save block lengths are invalid.');
    return view;
  }

  function prepareReward(bytes) {
    const view = validateSave(bytes);
    const currentMoney = view.getInt32(MONEY_OFF, true);
    if (currentMoney < 0) throw new Error('The save contains an invalid money balance.');
    if (currentMoney > MAX_MONEY - REWARD_AMOUNT) throw new Error('There is not enough room in this save to add the full $1,000,000 prize.');
    const output = bytes.slice();
    const outputView = new DataView(output.buffer, output.byteOffset, output.byteLength);
    outputView.setInt32(MONEY_OFF, currentMoney + REWARD_AMOUNT, true);
    const blockAStart = HEADER_SIZE;
    const blockAEnd = blockAStart + outputView.getUint32(0x08, true);
    const blockBEnd = blockAEnd + outputView.getUint32(0x0c, true);
    outputView.setUint32(CRC_A_OFF, nfsu2Crc(output, blockAStart, blockAEnd), true);
    outputView.setUint32(CRC_B_OFF, nfsu2Crc(output, blockAEnd, blockBEnd), true);
    outputView.setUint32(CRC_HEADER_OFF, nfsu2Crc(output, 0, HEADER_SIZE - 4), true);
    return { bytes:output, before:currentMoney, after:currentMoney + REWARD_AMOUNT };
  }

  function encodeBase64(bytes) {
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode.apply(null, bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
    }
    return btoa(binary);
  }

  function decodeBase64(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function formatMoney(value) {
    return '$' + Number(value).toLocaleString('en-US');
  }

  function downloadBytes(bytes, fileName) {
    const url = URL.createObjectURL(new Blob([bytes], { type:'application/octet-stream' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function outputKey(grantToken) {
    return OUTPUT_KEY_PREFIX + String(grantToken || '');
  }

  function readOutput(grantToken) {
    try {
      const value = localStorage.getItem(outputKey(grantToken));
      if (!value) return null;
      const record = JSON.parse(value);
      return record && record.grantToken === grantToken && record.bytes ? record : null;
    } catch (_) { return null; }
  }

  function render(appEl, context) {
    const root = context && context.root || '';
    const renderNav = context && context.renderNav || (() => '');
    const renderFooter = context && context.renderFooter || (() => '');
    const renderHero = window.WotanRenderHomeHeroFrame;
    appEl.innerHTML = `
      <div class="page-shell reward-shell">
        ${renderNav('reward', root)}
        ${typeof renderHero === 'function' ? renderHero(root) : ''}
        <div class="checkered-strip" aria-hidden="true"></div>
        <main class="section-wrap reward-main">
          <div class="section-heading"><span>REWARD</span></div>
          <p class="reward-intro">Redeem a one-time Wotan Race reward code.</p>
          <div id="saveRewardContent" aria-live="polite"></div>
        </main>
        ${renderFooter(root)}
      </div>`;

    const hero = appEl.querySelector('.home-hero-card');
    if (hero) {
      if (typeof window.WotanApplyHomeHeroEffects === 'function') window.WotanApplyHomeHeroEffects(hero, window.WotanHomeHeroConfig);
      if (typeof window.WotanInitHomeHeroParallax === 'function') window.WotanInitHomeHeroParallax(hero);
    }

    const content = document.getElementById('saveRewardContent');
    const grantToken = (() => { try { return localStorage.getItem(GRANT_KEY) || ''; } catch (_) { return ''; } })();

    function setStatus(type, message) {
      const element = document.getElementById('saveRewardStatus');
      if (!element) return;
      element.className = 'status-banner show ' + (type || 'info');
      element.textContent = message || '';
    }

    function renderRedeem(message, type) {
      content.innerHTML = `
        <section class="hud-card reward-card">
          <div class="hud-card-header"><span class="hud-header-accent">REWARD //</span> REDEEM CODE</div>
          <div class="hud-card-body">
            <p class="muted">Enter the one-time code provided by Wotan Race to unlock your reward.</p>
            <form id="saveRewardRedeemForm" class="save-reward-form">
              <label class="admin-label" for="saveRewardCodeInput">RACE REWARD CODE</label>
              <input id="saveRewardCodeInput" class="pill-input" type="text" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="WR-..." required>
              <button id="saveRewardRedeemBtn" type="submit" class="submit-btn">REDEEM CODE &gt;&gt;&gt;</button>
            </form>
            <div id="saveRewardStatus" class="status-banner ${message ? 'show ' + (type || 'info') : ''}" role="status">${escapeHtml(message || '')}</div>
          </div>
        </section>`;
      const form = document.getElementById('saveRewardRedeemForm');
      if (!form) return;
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const input = document.getElementById('saveRewardCodeInput');
        const button = document.getElementById('saveRewardRedeemBtn');
        button.disabled = true;
        button.textContent = 'CHECKING CODE...';
        try {
          const result = await postAction({ action:'redeemSaveRewardCode', code:input.value });
          if (!result || !result.ok || !result.grantToken) throw new Error((result && result.error) || 'Could not redeem this code.');
          try { localStorage.setItem(GRANT_KEY, result.grantToken); } catch (_) {}
          renderEditor(result.grantToken, false);
          setStatus('success', 'Code redeemed. Load your NFSU2 career save to prepare the $1,000,000 prize.');
        } catch (error) {
          button.disabled = false;
          button.textContent = 'REDEEM CODE >>>';
          setStatus('error', error.message || 'Could not redeem this code.');
        }
      });
    }

    function renderEditor(token, alreadyClaimed, existingOutput) {
      const output = existingOutput || null;
      content.innerHTML = `
        <section class="hud-card reward-card">
          <div class="hud-card-header"><span class="hud-header-accent">NFSU2 SAVE REWARD //</span> LOCAL FILE PROCESSING</div>
          <div class="hud-card-body">
            <p class="muted">Your save stays in this browser. It is not uploaded to Wotan Race.</p>
            ${alreadyClaimed ? `
              <div class="status-banner show info">This code has already been used for its $1,000,000 save reward.</div>
              ${output ? '<button type="button" id="saveRewardDownloadSavedBtn" class="submit-btn">DOWNLOAD YOUR REWARDED SAVE &gt;&gt;&gt;</button>' : '<p class="muted">The rewarded save is available only in the browser where it was created.</p>'}
            ` : `
              <label class="admin-label save-reward-file-label" for="saveRewardFile">LOAD CAREER SAVE</label>
              <input id="saveRewardFile" class="save-reward-file" type="file" aria-label="Load NFSU2 career save">
              <div id="saveRewardLoadedInfo" class="save-reward-loaded-info" hidden></div>
              <div id="saveRewardStatus" class="status-banner" role="status"></div>
              <button type="button" id="saveRewardClaimBtn" class="submit-btn" disabled>ADD $1,000,000 &amp; DOWNLOAD &gt;&gt;&gt;</button>
              <button type="button" id="saveRewardDownloadAgainBtn" class="social-btn-secondary" hidden>DOWNLOAD REWARDED SAVE AGAIN</button>
            `}
          </div>
        </section>`;

      if (alreadyClaimed && output) {
        document.getElementById('saveRewardDownloadSavedBtn').addEventListener('click', () => {
          downloadBytes(decodeBase64(output.bytes), output.fileName || 'Wotan_Reward_Save');
        });
        return;
      }
      if (alreadyClaimed) return;

      const fileInput = document.getElementById('saveRewardFile');
      const info = document.getElementById('saveRewardLoadedInfo');
      const claimButton = document.getElementById('saveRewardClaimBtn');
      const downloadAgain = document.getElementById('saveRewardDownloadAgainBtn');
      let prepared = null;
      let outputName = '';

      fileInput.addEventListener('change', async () => {
        prepared = null;
        claimButton.disabled = true;
        downloadAgain.hidden = true;
        info.hidden = true;
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const sourceBytes = new Uint8Array(await file.arrayBuffer());
          const result = prepareReward(sourceBytes);
          prepared = result.bytes;
          const ext = file.name.match(/(\.[^.]+)$/);
          outputName = (ext ? file.name.slice(0, -ext[1].length) : file.name) + '_Wotan_Reward' + (ext ? ext[1] : '');
          info.innerHTML = `<strong>${escapeHtml(file.name)}</strong><br>Current balance: <strong>${formatMoney(result.before)}</strong><br>After prize: <strong class="save-reward-total">${formatMoney(result.after)}</strong><br><small>Save checksums will be recalculated before download.</small>`;
          info.hidden = false;
          claimButton.disabled = false;
          setStatus('info', 'Save loaded locally. Confirm the prize to use this code and create the download.');
        } catch (error) {
          setStatus('error', error.message || 'Could not load this save file.');
        }
      });

      claimButton.addEventListener('click', async () => {
        if (!prepared) return;
        claimButton.disabled = true;
        claimButton.textContent = 'APPLYING PRIZE...';
        const record = { grantToken:token, fileName:outputName, bytes:encodeBase64(prepared) };
        try { localStorage.setItem(outputKey(token), JSON.stringify(record)); } catch (_) {}
        try {
          const result = await postAction({ action:'claimSaveReward', grantToken:token });
          if (!result || !result.ok) {
            if (result && result.rewardClaimed) {
              const existing = readOutput(token);
              if (existing) {
                prepared = decodeBase64(existing.bytes);
                outputName = existing.fileName;
                claimButton.hidden = true;
                downloadAgain.hidden = false;
                downloadAgain.addEventListener('click', () => downloadBytes(prepared, outputName));
                setStatus('success', 'This code has already claimed its prize. Your saved download is ready.');
                return;
              }
            }
            throw new Error((result && result.error) || 'Could not claim the save reward.');
          }
          claimButton.hidden = true;
          downloadAgain.hidden = false;
          downloadAgain.textContent = 'DOWNLOAD REWARDED SAVE AGAIN';
          downloadAgain.addEventListener('click', () => downloadBytes(prepared, outputName));
          setStatus('success', '$1,000,000 added. Save checksums recalculated. Your download is ready.');
          downloadBytes(prepared, outputName);
        } catch (error) {
          claimButton.disabled = false;
          claimButton.textContent = 'ADD $1,000,000 & DOWNLOAD >>>';
          setStatus('error', error.message || 'Could not claim the save reward.');
        }
      });
    }

    async function resumeGrant(token) {
      if (!token) { renderRedeem(); return; }
      content.innerHTML = '<section class="hud-card reward-card"><div class="hud-card-header">REWARD // ACCESS</div><div class="hud-card-body"><div class="roster-empty">Checking your reward code…</div></div></section>';
      try {
        const result = await postAction({ action:'validateSaveRewardGrant', grantToken:token });
        if (!result || !result.ok) {
          try { localStorage.removeItem(GRANT_KEY); } catch (_) {}
          renderRedeem((result && result.error) || 'Enter your reward code to continue.', 'error');
          return;
        }
        const output = result.rewardClaimed ? readOutput(token) : null;
        renderEditor(token, Boolean(result.rewardClaimed), output);
      } catch (error) {
        renderRedeem(error.message || 'Could not verify your reward code.', 'error');
      }
    }

    resumeGrant(grantToken);
  }

  window.WotanRewardPage = { render:render };
  window.WotanSaveRewardPage = window.WotanRewardPage;
})();
