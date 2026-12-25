(function () {
  'use strict';

  const Core = window.WotanKhanCore;
  if (Core) {
    Core.mountKhanNav('../../');
    Core.listRunsMeta().then(list => {
      const badge = document.getElementById('khpSavedCount');
      if (badge && list.length > 0) badge.textContent = ` (${list.length})`;
    }).catch(() => {});
  }

  function startManager() {
    const mainShell = document.querySelector('main.khp-shell');
    if (mainShell && window.WotanHorusApis && typeof window.WotanHorusApis.mount === 'function') {
      window.WotanHorusApis.mount(mainShell, { khanUrl: '../' });
    }
  }

  if (document.body.classList.contains('is-admin-ok')) {
    startManager();
  } else {
    const obs = new MutationObserver(() => {
      if (document.body.classList.contains('is-admin-ok')) {
        obs.disconnect();
        startManager();
      }
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
})();
