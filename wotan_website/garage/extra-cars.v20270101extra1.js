/* extra-cars extra1: cars outside core CAR_LABELS, literal BIN via existing upload handlers. */
(function () {
  'use strict';
  var scriptUrl = (document.currentScript && document.currentScript.src) || location.href;
  var base = scriptUrl.replace(/[^/]*$/, '');
  function b64ToFile(text, name) {
    var bin = atob(text.replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], name, { type: 'application/octet-stream' });
  }
  function feed(inputId, file) {
    var input = document.getElementById(inputId);
    if (!input) throw new Error('missing ' + inputId);
    var dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function loadCar(car, card) {
    card.classList.add('is-active');
    return Promise.all([
      fetch(base + 'assets/cars_3d/' + car.geometry).then(function (r) { if (!r.ok) throw new Error('geometry ' + r.status); return r.text(); }),
      fetch(base + 'assets/cars_3d/' + car.textures).then(function (r) { if (!r.ok) throw new Error('textures ' + r.status); return r.text(); })
    ]).then(function (parts) {
      feed('grGeomFile', b64ToFile(parts[0], car.id + '_GEOMETRY.BIN'));
      feed('grTexFile', b64ToFile(parts[1], car.id + '_TEXTURES.BIN'));
      window.__wotanExtraCarLoaded = car.id;
    }).catch(function (err) {
      card.classList.remove('is-active');
      window.__wotanExtraCarError = String(err && err.message || err);
    });
  }
  function mount(cars) {
    var list = document.getElementById('grDefaultsList');
    if (!list) return false;
    if (list.querySelector('[data-extra-car]')) return true;
    cars.forEach(function (car) {
      if (list.querySelector('[data-default-car="' + car.id + '"]')) return;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'gr-default-card gr-extra-card';
      card.dataset.extraCar = car.id;
      card.textContent = car.label;
      card.addEventListener('click', function () { loadCar(car, card); });
      list.appendChild(card);
    });
    window.__wotanExtraCarsMounted = cars.map(function (c) { return c.id; });
    return true;
  }
  fetch(base + 'assets/cars_3d/extra-cars.json')
    .then(function (r) { if (!r.ok) throw new Error('extra-cars ' + r.status); return r.json(); })
    .then(function (data) {
      var cars = (data && data.cars) || [];
      var tries = 0;
      var timer = setInterval(function () {
        tries++;
        var list = document.getElementById('grDefaultsList');
        var coreCards = list ? list.querySelectorAll('[data-default-car]').length : 0;
        /* Mount after core DEFAULTS; fallback after 60s so card never silently vanishes. */
        if (coreCards > 0 || tries > 120) {
          if (mount(cars)) clearInterval(timer);
        }
      }, 500);
    })
    .catch(function (err) { window.__wotanExtraCarError = String(err && err.message || err); });
})();
