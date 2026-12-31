/* =====================================================================
   NICK ALIAS (declared nickname renames) — Apps Script module.
   Canonical registry source in repo: wotan_website/data/nick_aliases.json
   Front resolver: wotan_website/widgets/nick-alias.js (same registry).
   This embedded copy must stay identical (parity asserted by tests).
   Lowercase nick is the key everywhere. History rows are never
   rewritten; readers merge by nickAliasCanonicalKey_().
   Dedupe: alias stats SUM into canonical, except the part already
   migrated by the tracker (confirmation baseline rule): once the
   canonical row reaches the alias baseline wins, only alias wins
   above the baseline contribute. 8 + 0 = 8; migrated 8 + stale 8 = 8.
   ===================================================================== */

var NICK_ALIAS_REGISTRY_ = {
  version: 1,
  updatedAt: '2026-12-30',
  aliases: [
    {
      canonical: 'ALTIS08_3zz',
      canonicalKey: 'altis08_3zz',
      status: 'confirmed',
      aliases: [
        { nickname: 'GimJeongeun', key: 'gimjeongeun', status: 'confirmed' },
        { nickname: 'ALTIS08', key: 'altis08', status: 'confirmed' }
      ],
      baseline: {
        altis08_3zz: { wins: 0, doomSeasonWins: 0, recordedRaces: 2, totalPrizeValue: 0 },
        gimjeongeun: { wins: 8, doomSeasonWins: 8, recordedRaces: 58, totalPrizeValue: 14000 },
        altis08: { wins: 0, doomSeasonWins: 0, recordedRaces: 10, totalPrizeValue: 0 }
      }
    }
  ]
};

function nickAliasKey_(name) {
  return String(name == null ? '' : name).trim().toLowerCase();
}
function nickAliasNum_(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}
function nickAliasEntryFor_(name) {
  var k = nickAliasKey_(name);
  if (!k) return null;
  var list = NICK_ALIAS_REGISTRY_.aliases || [];
  for (var i = 0; i < list.length; i++) {
    var entry = list[i];
    if (!entry || entry.status !== 'confirmed') continue;
    if (entry.canonicalKey === k) return entry;
    var aliases = entry.aliases || [];
    for (var j = 0; j < aliases.length; j++) {
      if (aliases[j] && aliases[j].status === 'confirmed' && aliases[j].key === k) return entry;
    }
  }
  return null;
}
function nickAliasCanonicalKey_(name) {
  var entry = nickAliasEntryFor_(name);
  return entry ? entry.canonicalKey : nickAliasKey_(name);
}
function nickAliasCanonicalName_(name) {
  var entry = nickAliasEntryFor_(name);
  return entry ? entry.canonical : String(name == null ? '' : name).trim();
}
function nickAliasIsDeclared_(name) {
  return Boolean(nickAliasEntryFor_(name));
}
function nickAliasNamesFor_(name) {
  var entry = nickAliasEntryFor_(name);
  if (!entry) {
    var n = String(name == null ? '' : name).trim();
    return n ? [n] : [];
  }
  var out = [entry.canonical];
  (entry.aliases || []).forEach(function (a) {
    if (a && a.status === 'confirmed') out.push(a.nickname);
  });
  return out;
}
function nickAliasKeysFor_(name) {
  return nickAliasNamesFor_(name).map(function (n) { return nickAliasKey_(n); });
}
function nickAliasSameHuman_(a, b) {
  var ka = nickAliasKey_(a), kb = nickAliasKey_(b);
  return Boolean(ka && kb && nickAliasCanonicalKey_(ka) === nickAliasCanonicalKey_(kb));
}
function nickAliasContribution_(entry, aliasKey, field, aliasValue, canonicalValue) {
  var aliasVal = Math.max(0, nickAliasNum_(aliasValue));
  if (!aliasVal) return 0;
  var base = (entry && entry.baseline) || {};
  var aliasBase = Math.max(0, nickAliasNum_(base[aliasKey] && base[aliasKey][field]));
  if (!aliasBase) return aliasVal;
  if (Math.max(0, nickAliasNum_(canonicalValue)) >= aliasBase) {
    return Math.max(0, aliasVal - aliasBase);
  }
  return aliasVal;
}

/* Merge ranking rows (winner/wins/doomSeasonWins/trophies) by canonical
   identity. Declared alias groups SUM with baseline dedupe; other rows
   pass through. Used by Soul ranking (declared alias sums instead of
   keeping only the strongest row). */
function nickAliasMergeRanking_(rows) {
  if (!Array.isArray(rows)) return rows;
  var groups = {}, order = [];
  rows.forEach(function (row, idx) {
    if (!row || typeof row !== 'object') return;
    var ck = nickAliasCanonicalKey_(row.winner || row.nickname || '');
    if (!ck) return;
    if (!groups[ck]) { groups[ck] = { rows: [], firstIdx: idx }; order.push(ck); }
    groups[ck].rows.push(row);
  });
  var out = [];
  order.forEach(function (ck) {
    var g = groups[ck];
    var entry = nickAliasEntryFor_(ck);
    if (!entry) { g.rows.forEach(function (r) { out.push(r); }); return; }
    var canonicalRow = null;
    g.rows.forEach(function (r) {
      if (nickAliasKey_(r.winner || r.nickname) === ck) canonicalRow = r;
    });
    var merged = {};
    var baseRow = canonicalRow || g.rows[0];
    Object.keys(baseRow).forEach(function (k) { merged[k] = baseRow[k]; });
    merged.winner = entry.canonical;
    if (merged.nickname != null) merged.nickname = entry.canonical;
    var fields = ['wins', 'doomSeasonWins', 'trophies', 'totalPrizeValue'];
    var totals = {};
    fields.forEach(function (f) { totals[f] = canonicalRow ? Math.max(0, nickAliasNum_(canonicalRow[f])) : 0; });
    g.rows.forEach(function (r) {
      if (r === canonicalRow) return;
      var rk = nickAliasKey_(r.winner || r.nickname);
      fields.forEach(function (f) {
        totals[f] += nickAliasContribution_(entry, rk, f, r[f], canonicalRow ? canonicalRow[f] : 0);
      });
    });
    fields.forEach(function (f) {
      if (totals[f] || merged[f] != null) merged[f] = totals[f];
    });
    out.push(merged);
  });
  return out;
}

/* Merge a driverProfiles map by canonical identity: canonical (current)
   car wins; country/Discord/backup inherit from the alias record. */
function nickAliasMergeProfiles_(profiles) {
  if (!profiles || typeof profiles !== 'object') return profiles;
  var out = {};
  Object.keys(profiles).forEach(function (rawKey) {
    var p = profiles[rawKey];
    if (!p || typeof p !== 'object') return;
    var ck = nickAliasCanonicalKey_(p.nickname || rawKey);
    if (!ck) return;
    var entry = nickAliasEntryFor_(ck);
    if (!entry) { out[rawKey] = p; return; }
    var isCanonical = nickAliasKey_(p.nickname || rawKey) === ck;
    var cur = out[ck];
    if (!cur) {
      cur = {};
      Object.keys(p).forEach(function (k) { cur[k] = p[k]; });
      cur.nickname = entry.canonical;
      cur._aliasCanonicalSeen = isCanonical;
      out[ck] = cur;
      return;
    }
    var canonicalRec = isCanonical ? p : (cur._aliasCanonicalSeen ? cur : null);
    var aliasRec = isCanonical ? cur : p;
    var merged = {};
    Object.keys(aliasRec).forEach(function (k) { merged[k] = aliasRec[k]; });
    if (canonicalRec) Object.keys(canonicalRec).forEach(function (k) { merged[k] = canonicalRec[k]; });
    merged.nickname = entry.canonical;
    if (!(canonicalRec && canonicalRec.car) && aliasRec.car) merged.car = aliasRec.car;
    if (!merged.backupCar && aliasRec.backupCar) merged.backupCar = aliasRec.backupCar;
    if (!merged.nationality && aliasRec.nationality) {
      merged.nationality = aliasRec.nationality;
      merged.countryCode = aliasRec.countryCode || merged.countryCode || '';
    }
    if (!merged.discordId && aliasRec.discordId) {
      merged.discordId = aliasRec.discordId;
      merged.discordHandle = aliasRec.discordHandle || merged.discordHandle || '';
      if (!canonicalRec || !canonicalRec.discordId) merged.source = aliasRec.source || merged.source;
    }
    merged.claimed = Boolean(cur.claimed || p.claimed);
    var curTs = Date.parse(String(cur.updatedAt || '')) || 0;
    var pTs = Date.parse(String(p.updatedAt || '')) || 0;
    merged.updatedAt = pTs > curTs ? p.updatedAt : cur.updatedAt;
    merged._aliasCanonicalSeen = Boolean(cur._aliasCanonicalSeen || isCanonical);
    out[ck] = merged;
  });
  Object.keys(out).forEach(function (k) { delete out[k]._aliasCanonicalSeen; });
  return out;
}

function nickAliasMergeNameList_(list) {
  if (!Array.isArray(list)) return list;
  var seen = {}, out = [];
  list.forEach(function (n) {
    var name = String(n == null ? '' : n).trim();
    if (!name) return;
    var ck = nickAliasCanonicalKey_(name);
    if (seen[ck]) return;
    seen[ck] = true;
    out.push(nickAliasCanonicalName_(name));
  });
  return out;
}

/* Achievements definitions players union by canonical identity. */
function nickAliasMergeAchievements_(definitions) {
  if (!Array.isArray(definitions)) return definitions;
  return definitions.map(function (def) {
    if (!def || !def.players || typeof def.players !== 'object') return def;
    var players = {}, changed = false;
    Object.keys(def.players).forEach(function (rawKey) {
      var rec = def.players[rawKey] || {};
      var ck = nickAliasCanonicalKey_(rec.nickname || rawKey);
      var entry = nickAliasEntryFor_(ck);
      if (!entry) { players[rawKey] = rec; return; }
      changed = true;
      var isCanonical = nickAliasKey_(rec.nickname || rawKey) === ck;
      var cur = players[ck];
      if (!cur) {
        var first = {};
        Object.keys(rec).forEach(function (k) { first[k] = rec[k]; });
        first.nickname = entry.canonical;
        players[ck] = first;
        return;
      }
      var merged = {};
      var firstSrc = isCanonical ? cur : rec;
      var secondSrc = isCanonical ? rec : cur;
      Object.keys(firstSrc).forEach(function (k) { merged[k] = firstSrc[k]; });
      Object.keys(secondSrc).forEach(function (k) { merged[k] = secondSrc[k]; });
      merged.nickname = entry.canonical;
      players[ck] = merged;
    });
    if (!changed) return def;
    var out = {};
    Object.keys(def).forEach(function (k) { out[k] = def[k]; });
    out.players = players;
    return out;
  });
}
