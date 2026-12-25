(function () {
  'use strict';

  const VIEW_KEY = 'wotan_licenses_view_mode_v1';
  const sectionsEl = document.getElementById('licSections');
  const cards = sectionsEl ? Array.from(sectionsEl.querySelectorAll('.lic-tier-section')) : [];
  const btnV = document.getElementById('btnLicVertical');
  const btnH = document.getElementById('btnLicHorizontal');
  const hControls = document.getElementById('licHorizControls');
  const btnPrev = document.getElementById('btnLicPrev');
  const btnNext = document.getElementById('btnLicNext');
  const counterEl = document.getElementById('licSlideCounter');

  let mode = 'vertical';
  let activeIdx = 0;

  // Mount shared Wotan Race header menu (single source: widgets/site-nav.js)
  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('licNavMount', 'licenses', '../');
  }

  function updateCounter() {
    if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${cards.length}`;
    if (btnPrev) btnPrev.disabled = activeIdx <= 0;
    if (btnNext) btnNext.disabled = activeIdx >= cards.length - 1;
  }

  function scrollToIndex(idx, smooth = true) {
    if (!sectionsEl || !cards.length) return;
    activeIdx = Math.max(0, Math.min(cards.length - 1, idx));
    const card = cards[activeIdx];
    if (mode === 'horizontal') {
      sectionsEl.scrollTo({ left: card.offsetLeft - sectionsEl.offsetLeft, behavior: smooth ? 'smooth' : 'auto' });
    } else {
      card.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }
    updateCounter();
  }

  function applyMode(next) {
    mode = next === 'horizontal' ? 'horizontal' : 'vertical';
    document.body.classList.toggle('is-lic-horizontal', mode === 'horizontal');
    if (btnV) btnV.classList.toggle('is-active', mode === 'vertical');
    if (btnH) btnH.classList.toggle('is-active', mode === 'horizontal');
    if (hControls) hControls.hidden = mode !== 'horizontal';
    try { localStorage.setItem(VIEW_KEY, mode); } catch (_) {}
    if (mode === 'horizontal') {
      setTimeout(() => scrollToIndex(activeIdx, false), 40);
    }
    updateCounter();
  }

  if (btnV) btnV.addEventListener('click', () => applyMode('vertical'));
  if (btnH) btnH.addEventListener('click', () => applyMode('horizontal'));
  if (btnPrev) btnPrev.addEventListener('click', () => scrollToIndex(activeIdx - 1));
  if (btnNext) btnNext.addEventListener('click', () => scrollToIndex(activeIdx + 1));

  document.querySelectorAll('.lic-jump-chip[href^="#"]').forEach(link => {
    link.addEventListener('click', ev => {
      if (mode !== 'horizontal') return;
      const targetId = (link.getAttribute('href') || '').slice(1);
      const idx = cards.findIndex(c => c.id === targetId);
      if (idx >= 0) {
        ev.preventDefault();
        scrollToIndex(idx, true);
      }
    });
  });

  if (sectionsEl) {
    let scrollTimer = null;
    sectionsEl.addEventListener('scroll', () => {
      if (mode !== 'horizontal') return;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const w = Math.max(1, sectionsEl.clientWidth);
        activeIdx = Math.max(0, Math.min(cards.length - 1, Math.round(sectionsEl.scrollLeft / w)));
        updateCounter();
      }, 60);
    }, { passive: true });
  }

  document.addEventListener('keydown', ev => {
    if (mode !== 'horizontal') return;
    if (ev.key === 'ArrowRight') scrollToIndex(activeIdx + 1);
    else if (ev.key === 'ArrowLeft') scrollToIndex(activeIdx - 1);
  });

  // Honor hash jump on load
  const initHash = (location.hash || '').slice(1);
  if (initHash) {
    const idx = cards.findIndex(c => c.id === initHash);
    if (idx >= 0) activeIdx = idx;
  }

  let savedMode = 'vertical';
  try { savedMode = localStorage.getItem(VIEW_KEY) || 'vertical'; } catch (_) {}
  applyMode(savedMode);
})();
