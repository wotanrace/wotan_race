(function () {
  'use strict';

  const Core = window.WotanKhanCore;
  if (Core) Core.mountKhanNav('../../');

  const btns = [
    document.getElementById('khpCopyReportBtn'),
    document.getElementById('khpCopyReportBtn2')
  ].filter(Boolean);
  const txtEl = document.getElementById('khpBugReportText');
  const statusEl = document.getElementById('khpCopyStatus');

  async function copyReport(clickedBtn) {
    if (!txtEl) return;
    const text = txtEl.textContent || '';
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (_) {}
    }
    if (statusEl) {
      statusEl.textContent = ok
        ? 'Signed technical report copied! Paste it in Discord to help bump the fix.'
        : 'Could not auto-copy — select the box text above and press Ctrl+C.';
      statusEl.className = 'khp-status-msg ' + (ok ? 'is-ok' : 'is-err');
    }
    if (ok && clickedBtn) {
      const orig = clickedBtn.textContent;
      clickedBtn.textContent = '✓ COPIED';
      setTimeout(() => { clickedBtn.textContent = orig; }, 2000);
    }
  }

  btns.forEach(b => b.addEventListener('click', () => copyReport(b)));
})();
