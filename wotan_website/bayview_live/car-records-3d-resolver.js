// CAR RECORDS 3D resolver (owner order 2026-12-30): ranking car name ->
// garage embed src showing exactly that car, for the CAR RECORDS // TOP 10
// modal in player-profile.js. Contract (A1 modal):
//   window.WotanCarRecords3D.resolve(modelName) -> null | { src }
//   null = no confirmed garage match (U1/MW/unknown): no 3D at all, the
//          modal renders exactly as before. Never a wrong/default car:
//          the garage opens on a default Skyline, so a src without a
//          confirmed selection would show the wrong car.
//   { src } = '<root prefix>garage/?embed=1&clean=1&v=20261231lampglass10&car=<DEFAULTS id>' where
//          the root prefix is depth-correct for the page the modal is on:
//          player-profile.js runs on bayview_live/ (depth 1, '../') AND
//          bv/profiles/ (depth 2, its WotanApp stub returns '/'), where a
//          hardcoded '../garage/' would resolve to /bv/garage/ (404).
// Catalog: C1 allowlist (32 garage DEFAULTS, 55 named aliases from the
// rankings/live/profile/tracker sources; evidence in the project notes).
// No fuzzy matching, no substring, no generic trim stripping: a name that
// is not on the allowlist (Integra Type-R, Lancer ES, Neon, any MW car)
// resolves to null.
(function (root) {
  'use strict';

  // 32 garage DEFAULTS: id -> exact label.
  var GARAGE_DEFAULTS = {
    "HUMMER": "Hummer H2",
    "ESCALADE": "Cadillac Escalade",
    "NAVIGATOR": "Lincoln Navigator",
    "240SX": "Nissan 240SX",
    "350Z": "Nissan 350Z",
    "SKYLINE": "Nissan Skyline GT-R (R34)",
    "SUPRA": "Toyota Supra",
    "COROLLA": "Toyota Corolla AE86",
    "RX7": "Mazda RX-7",
    "RX8": "Mazda RX-8",
    "MIATA": "Mazda MX-5 Miata",
    "CIVIC": "Honda Civic Si",
    "RSX": "Acura RSX Type-S",
    "S2000": "Honda S2000",
    "G35": "Infiniti G35",
    "IS300": "Lexus IS 300",
    "IMPREZAWRX": "Subaru Impreza WRX STi",
    "LANCEREVO8": "Mitsubishi Lancer Evo VIII",
    "ECLIPSE": "Mitsubishi Eclipse GSX",
    "3000GT": "Mitsubishi 3000GT",
    "MUSTANGGT": "Ford Mustang GT",
    "GTO": "Pontiac GTO",
    "SENTRA": "Nissan Sentra SE-R",
    "CELICA": "Toyota Celica",
    "GOLF": "Volkswagen Golf GTI",
    "FOCUS": "Ford Focus",
    "TT": "Audi TT",
    "A3": "Audi A3",
    "PEUGOT": "Peugeot 206",
    "PEUGOT106": "Peugeot 106",
    "CORSA": "Vauxhall Corsa",
    "TIBURON": "Hyundai Tiburon GT"
  };

  // Named alias (name as found in the sources) -> DEFAULTS id.
  var CAR_ALIASES = {
    "206": "PEUGOT",
    "3000GT": "3000GT",
    "350z": "350Z",
    "A3": "A3",
    "Acura RSX Type-S": "RSX",
    "Audi A3": "A3",
    "Audi TT": "TT",
    "COROLLA": "COROLLA",
    "Cadillac Escalade": "ESCALADE",
    "Corolla": "COROLLA",
    "Eclipse": "ECLIPSE",
    "Ford Focus": "FOCUS",
    "Ford Focus ZX3": "FOCUS",
    "Ford Mustang GT": "MUSTANGGT",
    "GTO": "GTO",
    "Honda Civic Si": "CIVIC",
    "Honda S2000": "S2000",
    "Hummer H2": "HUMMER",
    "Hyundai Tiburon GT": "TIBURON",
    "IS 300": "IS300",
    "Infiniti G35": "G35",
    "Lexus IS 300": "IS300",
    "Lincoln Navigator": "NAVIGATOR",
    "MX-5": "MIATA",
    "Mazda MX-5 Miata": "MIATA",
    "Mazda RX-7": "RX7",
    "Mazda RX-8": "RX8",
    "Mitsubishi 3000GT": "3000GT",
    "Mitsubishi 3000GT VR-4": "3000GT",
    "Mitsubishi Eclipse GSX": "ECLIPSE",
    "Mitsubishi Lancer Evo VIII": "LANCEREVO8",
    "Mitsubishi Lancer Evolution VIII": "LANCEREVO8",
    "Nissan 240SX": "240SX",
    "Nissan 350-Z": "350Z",
    "Nissan 350Z": "350Z",
    "Nissan Sentra SE-R": "SENTRA",
    "Nissan Sentra SE-R Spec-V": "SENTRA",
    "Nissan Skyline GT-R (R34)": "SKYLINE",
    "Nissan Skyline GT-R R34": "SKYLINE",
    "Peugeot 106": "PEUGOT106",
    "Peugeot 206": "PEUGOT",
    "Pontiac GTO": "GTO",
    "RSX": "RSX",
    "Subaru Impreza WRX STI": "IMPREZAWRX",
    "Subaru Impreza WRX STi": "IMPREZAWRX",
    "TT": "TT",
    "Toyota Celica": "CELICA",
    "Toyota Celica GT-S": "CELICA",
    "Toyota Corolla AE86": "COROLLA",
    "Toyota Supra": "SUPRA",
    "Volkswagen Golf GTI": "GOLF",
    "WRX STi": "IMPREZAWRX",
    "rx-8": "RX8"
  };

  function normalizeCarName(name) {
    return String(name == null ? '' : name)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().trim()
      .replace(/[()/_]/g, ' ')
      .replace(/-/g, '')
      .replace(/\s+/g, ' ');
  }

  var ALIAS_BY_NORMALIZED = (function () {
    // Null-prototype map (K1 blocking defect in the G1 delivery): a plain
    // {} inherits Object.prototype, so matchGarageCar('constructor')
    // returned the Object function as the "id" instead of null, and with
    // the B1 builder plugged in that would open the garage on its
    // default Skyline = wrong car. Object.create(null) has no inherited
    // keys, so every non-allowlist name misses.
    var map = Object.create(null);
    Object.keys(CAR_ALIASES).forEach(function (name) {
      var key = normalizeCarName(name);
      if (map[key] && map[key] !== CAR_ALIASES[name]) throw new Error('alias collision: ' + key);
      map[key] = CAR_ALIASES[name];
    });
    return map;
  })();

  // { id, label } of the garage DEFAULTS car, or null (no 3D).
  function matchGarageCar(name) {
    var id = ALIAS_BY_NORMALIZED[normalizeCarName(name)];
    // Belt and braces: only a string id that is an own DEFAULTS key is a
    // match; anything else is null, never a default car.
    if (typeof id !== 'string' ||
        !Object.prototype.hasOwnProperty.call(GARAGE_DEFAULTS, id)) return null;
    return { id: id, label: GARAGE_DEFAULTS[id] };
  }

  // Garage embed prefix for THIS page's depth, from the same
  // WotanApp.getRootPrefix() the popup already uses for its garage links
  // (bv/profiles stub: '/'; a depth-2 page with the full app bundle:
  // '../../'). NOTE, measured 2026-12-30: bayview_live's page.app defines
  // getRootPrefix internally but does NOT export it on window.WotanApp,
  // so on bayview_live this takes the '../' fallback below (the same
  // fallback player-profile.js uses everywhere) — correct at depth 1.
  // No WotanApp / no getRootPrefix keeps that bayview_live assumption; a
  // present but malformed/throwing prefix fails closed (null) instead of
  // guessing a depth and iframing a 404. Only '/' or one-or-more '../'
  // segments are accepted, nothing else.
  function garageEmbedPrefix() {
    try {
      var app = root.WotanApp;
      if (!app || typeof app.getRootPrefix !== 'function') {
        return '../garage/?embed=1&clean=1&v=20261231lampglass10&';
      }
      var pfx = app.getRootPrefix();
      if (typeof pfx !== 'string' || !/^(?:\/|(?:\.\.\/)+)$/.test(pfx)) return null;
      return pfx + 'garage/?embed=1&clean=1&v=20261231lampglass10&';
    } catch (_) {
      return null;
    }
  }

  // =====================================================================
  // B1 SELECTION (plugged): garage/index.html reads embed+car=<DEFAULTS
  // id> (exact uppercase id, e.g. COROLLA), keeps the shell hidden until
  // that DEFAULTS card is .is-active, and stays hidden on an invalid id
  // (never reveals the default Skyline = wrong car). Standalone ?car=
  // soul links and no-param visits are untouched (embed-only). The
  // builder goes through garageEmbedPrefix() so the src is depth-correct
  // on bayview_live ('../') and bv/profiles ('/') alike.
  // =====================================================================
  var buildGarageSelectionSrc = function (match) {
    var prefix = garageEmbedPrefix();
    return prefix ? prefix + 'car=' + encodeURIComponent(match.id) : null;
  };

  // A src is only accepted in the exact B1 contract shape:
  // garageEmbedPrefix() for the CURRENT page (exact prefix, nothing
  // else) followed by ONE segment, the exact parameter 'car', whose
  // value is exactly match.id (resolve path) or, standalone, an own
  // GARAGE_DEFAULTS id. Any extra/duplicate/override segment, another
  // parameter name, a wrong/lowercase/encoded value, or a malformed
  // segment fails closed to null — never a wrong/default car.
  var SRC_SEGMENT_RE = /^[A-Za-z][A-Za-z0-9_-]*=[^&\s#?=<>"'`\\]+$/;
  function isValidGarageSrc(src, match) {
    var prefix = garageEmbedPrefix();
    if (!prefix || typeof src !== 'string' || src.indexOf(prefix) !== 0) return false;
    var segments = src.slice(prefix.length).split('&');
    if (segments.length !== 1 || !SRC_SEGMENT_RE.test(segments[0])) return false;
    var eq = segments[0].indexOf('=');
    if (segments[0].slice(0, eq) !== 'car') return false;
    var value = segments[0].slice(eq + 1);
    if (match) return value === match.id;
    return Object.prototype.hasOwnProperty.call(GARAGE_DEFAULTS, value);
  }

  function createResolver(buildSrc) {
    return {
      resolve: function (modelName) {
        try {
          var match = matchGarageCar(modelName);
          if (!match || typeof buildSrc !== 'function') return null;
          var src = buildSrc({ id: match.id, label: match.label });
          if (typeof src !== 'string') return null;
          src = src.trim();
          return isValidGarageSrc(src, match) ? { src: src } : null;
        } catch (_) {
          return null;
        }
      }
    };
  }

  root.WotanCarRecords3D = createResolver(buildGarageSelectionSrc);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      GARAGE_DEFAULTS: GARAGE_DEFAULTS,
      CAR_ALIASES: CAR_ALIASES,
      normalizeCarName: normalizeCarName,
      matchGarageCar: matchGarageCar,
      createResolver: createResolver,
      isValidGarageSrc: isValidGarageSrc,
      garageEmbedPrefix: garageEmbedPrefix,
      // True: the B1 ?car=<ID> selection above is plugged in.
      selectionPlugged: typeof buildGarageSelectionSrc === 'function'
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
