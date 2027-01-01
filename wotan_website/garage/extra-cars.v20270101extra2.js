/* extra-cars extra2: cars outside core CAR_LABELS, literal BIN via existing upload handlers.
   extra2 fixes (owner proof 2027-01-01): card persists after switching cars
   (MutationObserver re-mounts when core re-renders DEFAULTS) and header
   subtitle/pill updates to the extra car on load. Assets: repo b64 (Gallardo)
   or R2 binary (33 cars, wotan-vinyl-assets worker, extracars/ keys). */
(function () {
  'use strict';
  var scriptUrl = (document.currentScript && document.currentScript.src) || location.href;
  var base = scriptUrl.replace(/[^/]*$/, '');
  var R2 = 'https://wotan-vinyl-assets.samuraioliveira22.workers.dev/extracars/';
  var cars = [];
  var activeExtra = null;
  function b64ToBytes(text) {
    var bin = atob(text.replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function feed(inputId, bytes, name) {
    var input = document.getElementById(inputId);
    if (!input) throw new Error('missing ' + inputId);
    var dt = new DataTransfer();
    dt.items.add(new File([bytes], name, { type: 'application/octet-stream' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fetchAsset(car, kind) {
    if (car.r2) {
      return fetch(R2 + car.id + '.' + kind + '.v20270101extra2.bin').then(function (r) {
        if (!r.ok) throw new Error(kind + ' ' + r.status);
        return r.arrayBuffer();
      }).then(function (buf) { return new Uint8Array(buf); });
    }
    return fetch(base + 'assets/cars_3d/' + car[kind]).then(function (r) {
      if (!r.ok) throw new Error(kind + ' ' + r.status);
      return r.text();
    }).then(b64ToBytes);
  }
  function setHeader(car) {
    var sub = document.getElementById('grCarSubtitle');
    if (sub) sub.textContent = car.label;
    var pill = document.getElementById('grCarPill');
    if (pill) { pill.textContent = car.label; pill.hidden = false; }
  }
  function loadCar(car, card) {
    activeExtra = car;
    document.querySelectorAll('[data-extra-car].is-active').forEach(function (el) { el.classList.remove('is-active'); });
    if (card) card.classList.add('is-active');
    setHeader(car);
    return Promise.all([fetchAsset(car, 'geometry'), fetchAsset(car, 'textures')]).then(function (parts) {
      feed('grGeomFile', parts[0], car.id + '_GEOMETRY.BIN');
      feed('grTexFile', parts[1], car.id + '_TEXTURES.BIN');
      window.__wotanExtraCarLoaded = car.id;
      /* Core may rewrite subtitle while loading the upload; re-assert ours. */
      [600, 1800, 4000].forEach(function (ms) {
        setTimeout(function () { if (activeExtra === car) setHeader(car); }, ms);
      });
    }).catch(function (err) {
      if (card) card.classList.remove('is-active');
      window.__wotanExtraCarError = String(err && err.message || err);
    });
  }
  function mount() {
    var list = document.getElementById('grDefaultsList');
    if (!list || !cars.length) return false;
    var coreCards = list.querySelectorAll('[data-default-car]').length;
    cars.forEach(function (car) {
      if (list.querySelector('[data-extra-car="' + car.id + '"]')) return;
      if (list.querySelector('[data-default-car="' + car.id + '"]')) return;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'gr-default-card gr-extra-card';
      card.dataset.extraCar = car.id;
      card.textContent = car.label;
      if (activeExtra && activeExtra.id === car.id) card.classList.add('is-active');
      card.addEventListener('click', function () { loadCar(car, card); });
      list.appendChild(card);
    });
    /* DEFAULTS badge: core count + extra cards actually mounted. */
    var extraCount = list.querySelectorAll('[data-extra-car]').length;
    if (coreCards > 0) {
      document.querySelectorAll('[data-gr-panel-tab="defaults"] .gr-souls-badge').forEach(function (b) {
        b.textContent = String(coreCards + extraCount);
      });
    }
    window.__wotanExtraCarsMounted = cars.map(function (c) { return c.id; });
    return true;
  }
  /* Switching to a core car clears extra state; core rewrites its own header. */
  document.addEventListener('click', function (ev) {
    var core = ev.target && ev.target.closest ? ev.target.closest('[data-default-car]') : null;
    if (core) {
      activeExtra = null;
      document.querySelectorAll('[data-extra-car].is-active').forEach(function (el) { el.classList.remove('is-active'); });
    }
  }, true);
  fetch(base + 'assets/cars_3d/extra-cars.json')
    .then(function (r) { if (!r.ok) throw new Error('extra-cars ' + r.status); return r.json(); })
    .then(function (data) {
      cars = (data && data.cars) || [];
      var tries = 0;
      var timer = setInterval(function () {
        tries++;
        var list = document.getElementById('grDefaultsList');
        var coreCards = list ? list.querySelectorAll('[data-default-car]').length : 0;
        if (coreCards > 0 || tries > 120) {
          if (mount()) {
            clearInterval(timer);
            /* Persist: core re-renders DEFAULTS on car switch and wipes our
               cards; observe and re-mount whenever they go missing. */
            var obs = new MutationObserver(function () {
              var l = document.getElementById('grDefaultsList');
              if (l && l.querySelectorAll('[data-extra-car]').length < cars.length) mount();
            });
            var watch = function () {
              var l = document.getElementById('grDefaultsList');
              if (l) obs.observe(l, { childList: true });
            };
            watch();
            setInterval(function () { mount(); watch(); }, 3000);
          }
        }
      }, 500);
    })
    .catch(function (err) { window.__wotanExtraCarError = String(err && err.message || err); });
})();
