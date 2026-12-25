(function () {
  'use strict';

  const Core = window.WotanKhanCore;
  if (Core) Core.mountKhanNav('../');

  const INSTALL_GUIDES = {
    chrome: [
      'Download the desired package: <code>wotan-khan-chromium-v1.1.1.zip</code> (<strong>CONTINENTAL COLLABORATOR</strong>) or <code>wotan-khan-live-chromium-v1.1.0.zip</code> (<strong>KHAN LIVE · Twitch</strong>) and extract to a permanent folder.',
      'Open <code>chrome://extensions</code> in a new tab.',
      'Enable <strong>Developer mode</strong> (top-right toggle).',
      'Click <strong>Load unpacked</strong> and select the extracted folder (you can install both extensions side by side).',
      'For <strong>KHAN LIVE</strong>, print a unique API Key (1 key per browser) via Discord + password reset and paste it inside the popup.'
    ],
    edge: [
      'Download <code>wotan-khan-chromium-v1.1.1.zip</code> (CONTINENTAL COLLABORATOR) and/or <code>wotan-khan-live-chromium-v1.1.0.zip</code> (LIVE) and extract to a permanent folder.',
      'Open <code>edge://extensions</code> in a new tab.',
      'Turn on <strong>Developer mode</strong> in the left sidebar.',
      'Click <strong>Load unpacked</strong> and select the extracted folder(s).',
      'For <strong>KHAN LIVE</strong>, paste a unique per-browser API Key in the popup, then reload <code>https://nfsu2.xyz/</code>.'
    ],
    opera: [
      'Download <code>wotan-khan-chromium-v1.1.1.zip</code> (CONTINENTAL COLLABORATOR) and/or <code>wotan-khan-live-chromium-v1.1.0.zip</code> (LIVE) and extract to a permanent folder.',
      'Open <code>opera://extensions</code> in Opera or Opera GX.',
      'Toggle <strong>Developer mode</strong> (top right).',
      'Click <strong>Load unpacked</strong> and pick the extracted folder(s).',
      'Reload <code>https://nfsu2.xyz/</code> — paste your unique Opera API Key into KHAN LIVE to broadcast 2D+3D telemetry cleanly.'
    ],
    firefox: [
      'Download <code>wotan-khan-firefox-v1.1.1.zip</code> (CONTINENTAL COLLABORATOR) and/or <code>wotan-khan-live-firefox-v1.1.0.zip</code> (LIVE).',
      'Open <code>about:debugging#/runtime/this-firefox</code>.',
      'Click <strong>Load Temporary Add-on…</strong> and select the downloaded <code>.zip</code> (or extracted <code>manifest.json</code>).',
      'Grant access to <code>nfsu2.xyz</code> and paste a dedicated Firefox API Key inside the KHAN LIVE popup.',
      'Race or cruise Bayview / Outer Ring — live coordinates appear on the Horus 2D/3D radar display.'
    ]
  };

  function renderInstall(key) {
    const box = document.getElementById('khpInstallBox');
    if (!box) return;
    const steps = INSTALL_GUIDES[key] || INSTALL_GUIDES.chrome;
    box.innerHTML = `<ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
    document.querySelectorAll('[data-browser]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.browser === key);
    });
  }

  document.querySelectorAll('[data-browser]').forEach(btn => {
    btn.addEventListener('click', () => renderInstall(btn.dataset.browser));
  });
  renderInstall('chrome');

  if (Core) {
    Core.listRunsMeta().then(list => {
      const badge = document.getElementById('khpSavedCount');
      if (badge && list.length > 0) badge.textContent = ` (${list.length})`;
    }).catch(() => {});
  }
})();
