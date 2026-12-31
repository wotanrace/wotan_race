/* WOTAN NICK ALIAS // declared nickname aliases (owner-confirmed renames)
   Single registry: /data/nick_aliases.json is the canonical source; the
   REGISTRY copy below is generated from it (parity asserted by tests) so
   readers can resolve synchronously on first paint, and the Apps Script
   backend embeds the same copy. Lowercase nick is the key everywhere.
   History (recentRaces, archive, sheets) is never rewritten: every reader
   merges by canonicalKey() at read time.
   Dedupe rule (anti-inflation): alias stats SUM into the canonical row,
   except the part already migrated into the canonical row by the tracker.
   Migration is detected by race identity when available (shared win race
   ids / explicit mergedFrom), otherwise by the confirmation baseline:
   once the canonical row reaches the alias baseline wins, only alias
   wins ABOVE the baseline still contribute. 8 (alias) + 0 (canonical)
   = 8 today; 8 migrated + 8 stale alias row = 8, never 16. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.WotanNickAlias = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var REGISTRY = {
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

  function key(name) { return String(name == null ? '' : name).trim().toLowerCase(); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }

  var byKey = {};      // any key -> entry
  var displayByKey = {}; // any key -> display nickname for that key
  REGISTRY.aliases.forEach(function (entry) {
    if (!entry || entry.status !== 'confirmed') return;
    byKey[entry.canonicalKey] = entry;
    displayByKey[entry.canonicalKey] = entry.canonical;
    (entry.aliases || []).forEach(function (a) {
      if (!a || a.status !== 'confirmed') return;
      byKey[a.key] = entry;
      displayByKey[a.key] = a.nickname;
    });
  });

  function entryFor(name) { return byKey[key(name)] || null; }
  function canonicalKey(name) {
    var e = entryFor(name);
    return e ? e.canonicalKey : key(name);
  }
  function canonicalName(name) {
    var e = entryFor(name);
    return e ? e.canonical : String(name == null ? '' : name).trim();
  }
  function isAlias(name) {
    var e = entryFor(name);
    return Boolean(e && key(name) !== e.canonicalKey);
  }
  function isDeclared(name) { return Boolean(entryFor(name)); }
  /* All display nicknames of the same human, canonical first. */
  function namesFor(name) {
    var e = entryFor(name);
    if (!e) { var n = String(name == null ? '' : name).trim(); return n ? [n] : []; }
    return [e.canonical].concat((e.aliases || [])
      .filter(function (a) { return a && a.status === 'confirmed'; })
      .map(function (a) { return a.nickname; }));
  }
  function keysFor(name) { return namesFor(name).map(key); }
  function sameHuman(a, b) {
    var ka = key(a), kb = key(b);
    return Boolean(ka && kb && canonicalKey(ka) === canonicalKey(kb));
  }

  /* How much of an alias row's `field` still contributes on top of the
     canonical row. See header for the rule. */
  function aliasContribution(entry, aliasKey, field, aliasValue, canonicalValue, identityOverlap) {
    var aliasVal = Math.max(0, num(aliasValue));
    if (!aliasVal) return 0;
    if (identityOverlap) {
      /* Shared race identity proves those wins are already inside the
         canonical row; only the non-overlapping remainder counts. */
      return Math.max(0, aliasVal - Math.max(0, num(identityOverlap)));
    }
    var base = (entry && entry.baseline) || {};
    var aliasBase = Math.max(0, num(base[aliasKey] && base[aliasKey][field]));
    if (!aliasBase) return aliasVal;
    /* Canonical row has reached the alias baseline: the tracker migrated
       the alias stats in. Only post-confirmation alias growth counts. */
    if (Math.max(0, num(canonicalValue)) >= aliasBase) {
      return Math.max(0, aliasVal - aliasBase);
    }
    return aliasVal;
  }

  function raceIdsOf(row) {
    var ids = {};
    if (!row || typeof row !== 'object') return ids;
    ['winRaceIds', 'raceIds'].forEach(function (f) {
      if (Array.isArray(row[f])) row[f].forEach(function (id) { if (id) ids[String(id)] = true; });
    });
    if (Array.isArray(row.recentRaces)) {
      row.recentRaces.forEach(function (r) {
        if (r && r.id && String(r.position) === '1') ids[String(r.id)] = true;
      });
    }
    return ids;
  }
  function identityOverlapWins(canonicalRow, aliasRow) {
    if (!canonicalRow || !aliasRow) return 0;
    var declared = canonicalRow.mergedFrom || canonicalRow.aliases || canonicalRow.sourceNicknames;
    if (Array.isArray(declared)) {
      var aliasK = key(aliasRow.winner || aliasRow.nickname);
      for (var i = 0; i < declared.length; i++) {
        if (key(declared[i]) === aliasK) return Math.max(0, num(aliasRow.wins));
      }
    }
    var a = raceIdsOf(canonicalRow), b = raceIdsOf(aliasRow), n = 0;
    Object.keys(b).forEach(function (id) { if (a[id]) n++; });
    return n;
  }

  function timeMs(t) {
    var m = String(t || '').trim().match(/^(?:(\d+):)?(\d{1,2})\.(\d{1,3})$/);
    if (!m) return 0;
    return (num(m[1]) * 60 + num(m[2])) * 1000 + num(String(m[3]).padEnd(3, '0'));
  }
  function betterTime(a, b) {
    var ma = timeMs(a), mb = timeMs(b);
    if (ma && mb) return ma <= mb ? a : b;
    return ma ? a : (mb ? b : (a || b || ''));
  }
  function money(v) { return '$' + Math.max(0, Math.round(num(v))).toLocaleString('en-US'); }

  /* Merge ranking rows (overall.ranking shape) by canonical identity.
     Non-alias rows pass through untouched (same object). Alias groups
     collapse to ONE canonical row; total wins never inflates. */
  function mergeRanking(rows) {
    if (!Array.isArray(rows)) return rows;
    var groups = {}, order = [];
    rows.forEach(function (row, idx) {
      if (!row || typeof row !== 'object') return;
      var name = row.winner || row.nickname || '';
      var ck = canonicalKey(name);
      if (!ck) return;
      if (!groups[ck]) { groups[ck] = { rows: [], firstIdx: idx }; order.push(ck); }
      groups[ck].rows.push(row);
    });
    var out = [];
    order.forEach(function (ck) {
      var g = groups[ck];
      var entry = byKey[ck];
      if (!entry || g.rows.length === 1 && key(g.rows[0].winner || g.rows[0].nickname) === ck) {
        g.rows.forEach(function (r) { r._firstIdx = g.firstIdx; out.push(r); });
        return;
      }
      var canonicalRow = null;
      g.rows.forEach(function (r) {
        if (key(r.winner || r.nickname) === ck) canonicalRow = r;
      });
      var merged = Object.assign({}, canonicalRow || g.rows[0]);
      merged.winner = entry.canonical;
      if (merged.nickname != null) merged.nickname = entry.canonical;
      var fields = ['wins', 'doomSeasonWins', 'trophies', 'totalPrizeValue', 'recordedRaces', 'podiums'];
      var totals = {};
      fields.forEach(function (f) { totals[f] = canonicalRow ? Math.max(0, num(canonicalRow[f])) : 0; });
      var best = canonicalRow ? canonicalRow.bestTime : '';
      var latest = canonicalRow || null;
      g.rows.forEach(function (r) {
        if (r === canonicalRow) return;
        var rk = key(r.winner || r.nickname);
        var overlap = identityOverlapWins(canonicalRow, r);
        fields.forEach(function (f) {
          if (r[f] == null && !canonicalRow) return;
          var canonVal = canonicalRow ? canonicalRow[f] : 0;
          /* doom/prize follow the wins migration state when they have no
             baseline of their own in the row. */
          totals[f] += aliasContribution(entry, rk, f, r[f], canonVal,
            f === 'wins' || f === 'doomSeasonWins' ? overlap : 0);
        });
        best = betterTime(best, r.bestTime);
        if (!latest || num(r.lastAt) > num(latest.lastAt)) latest = r;
      });
      fields.forEach(function (f) {
        if (totals[f] || merged[f] != null) merged[f] = totals[f];
      });
      if (best) merged.bestTime = best;
      if (latest && latest !== canonicalRow) {
        ['lastDate', 'lastTime', 'lastAt', 'lastRaceNumber', 'lastRaceId'].forEach(function (f) {
          if (latest[f] != null && latest[f] !== '') merged[f] = latest[f];
        });
      }
      if (merged.totalPrizeValue != null) merged.totalPrize = money(merged.totalPrizeValue);
      merged.aliases = namesFor(entry.canonical).slice(1);
      merged._aliasMerged = true;
      merged._firstIdx = g.firstIdx;
      out.push(merged);
    });
    /* Rank like the tracker: wins desc, stable by first appearance. Only
       re-rank when a merge actually collapsed rows, so untouched tables
       keep their exact order/ranks. */
    var collapsed = out.length !== rows.filter(Boolean).length ||
      out.some(function (r) { return r && r._aliasMerged; });
    if (collapsed) {
      out = out.slice().sort(function (a, b) {
        return (num(b.wins) - num(a.wins)) ||
          (num(b.doomSeasonWins) - num(a.doomSeasonWins)) ||
          (num(a._firstIdx) - num(b._firstIdx));
      });
      out.forEach(function (r, i) {
        if (r && typeof r === 'object' && ('rank' in r || r._aliasMerged)) r.rank = i + 1;
      });
    }
    out.forEach(function (r) { if (r) delete r._firstIdx; });
    return out;
  }

  /* Merge a driverProfiles map {key: profile} by canonical identity.
     Canonical (current) car wins; country/Discord/backup inherit from
     the alias record when the canonical one lacks them. */
  function mergeProfiles(profiles) {
    if (!profiles || typeof profiles !== 'object') return profiles;
    var out = {};
    Object.keys(profiles).forEach(function (rawKey) {
      var p = profiles[rawKey];
      if (!p || typeof p !== 'object') return;
      var ck = canonicalKey(p.nickname || rawKey);
      if (!ck) return;
      var entry = byKey[ck];
      if (!entry) { out[rawKey] = p; return; }
      var isCanonical = key(p.nickname || rawKey) === ck;
      var cur = out[ck];
      if (!cur) {
        cur = Object.assign({}, p, { nickname: entry.canonical });
        out[ck] = cur;
        cur._aliasCanonicalSeen = isCanonical;
        return;
      }
      var canonicalRec = isCanonical ? p : (cur._aliasCanonicalSeen ? cur : null);
      var aliasRec = isCanonical ? cur : p;
      var merged = Object.assign({}, aliasRec, canonicalRec || {});
      merged.nickname = entry.canonical;
      /* Current car = canonical record's car; never resurrect the old
         alias car over it. Fill only when canonical has none. */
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

  /* Claimed/verified nickname lists: alias entries become the canonical
     name, duplicates collapse. Other entries pass through verbatim. */
  function mergeNameList(list) {
    if (!Array.isArray(list)) return list;
    var seen = {}, out = [];
    list.forEach(function (n) {
      var name = String(n == null ? '' : n).trim();
      if (!name) return;
      var ck = canonicalKey(name);
      if (seen[ck]) return;
      seen[ck] = true;
      out.push(byKey[ck] ? byKey[ck].canonical : name);
    });
    return out;
  }
  function nameSetHas(set, name) {
    if (!set) return false;
    return keysFor(name).some(function (k) { return set.has(k); });
  }

  /* Achievements definitions: players maps union by canonical identity.
     Canonical entry fields win; alias entry fills gaps (metricValue). */
  function mergeAchievements(definitions) {
    if (!Array.isArray(definitions)) return definitions;
    return definitions.map(function (def) {
      if (!def || !def.players || typeof def.players !== 'object') return def;
      var players = {}, changed = false;
      Object.keys(def.players).forEach(function (rawKey) {
        var rec = def.players[rawKey] || {};
        var ck = canonicalKey(rec.nickname || rawKey);
        var entry = byKey[ck];
        if (!entry) { players[rawKey] = rec; return; }
        changed = true;
        var isCanonical = key(rec.nickname || rawKey) === ck;
        var cur = players[ck];
        if (!cur) {
          players[ck] = Object.assign({}, rec, { nickname: entry.canonical });
          return;
        }
        var merged = isCanonical
          ? Object.assign({}, cur, rec, { nickname: entry.canonical })
          : Object.assign({}, rec, cur, { nickname: entry.canonical });
        players[ck] = merged;
      });
      if (!changed) return def;
      return Object.assign({}, def, { players: players });
    });
  }

  /* Merge per-driver tracker records (drivers/<slug>/profile.json) for
     one human. recentRaces/latest union deduped by race id; the raw
     race entries are kept verbatim (winner field untouched). */
  function mergeDriverRecords(records, name) {
    var list = (Array.isArray(records) ? records : []).filter(function (r) {
      return r && typeof r === 'object';
    });
    if (!list.length) return null;
    var ck = canonicalKey(name || list[0].nickname);
    var entry = byKey[ck];
    if (!entry || list.length === 1) return list[0];
    var canonicalRec = null;
    list.forEach(function (r) { if (key(r.nickname) === ck) canonicalRec = r; });
    var merged = Object.assign({}, canonicalRec || list[0]);
    merged.nickname = entry.canonical;
    var sumFields = ['wins', 'doomSeasonWins', 'recordedRaces', 'podiums',
      'goldSkulls', 'silverSkulls', 'bronzeSkulls', 'totalBountyValue'];
    var totals = {};
    sumFields.forEach(function (f) { totals[f] = canonicalRec ? Math.max(0, num(canonicalRec[f])) : 0; });
    var prize = canonicalRec ? prizeValue(canonicalRec) : 0;
    var best = canonicalRec ? canonicalRec.bestTime : '';
    var cars = [], carSeen = {};
    var racesById = {}, races = [];
    var latestById = {}, latest = [];
    list.forEach(function (r) {
      (Array.isArray(r.cars) ? r.cars : []).forEach(function (c) {
        var ck2 = key(c);
        if (c && !carSeen[ck2]) { carSeen[ck2] = true; cars.push(c); }
      });
      (Array.isArray(r.recentRaces) ? r.recentRaces : []).forEach(function (race) {
        var id = race && race.id ? String(race.id) : '';
        if (id && racesById[id]) return;
        if (id) racesById[id] = true;
        races.push(race);
      });
      (Array.isArray(r.latest) ? r.latest : []).forEach(function (race) {
        var id = race && race.id ? String(race.id) : '';
        if (id && latestById[id]) return;
        if (id) latestById[id] = true;
        latest.push(race);
      });
      best = betterTime(best, r.bestTime);
      if (r === canonicalRec) return;
      var rk = key(r.nickname);
      var overlap = identityOverlapWins(canonicalRec, r);
      sumFields.forEach(function (f) {
        totals[f] += aliasContribution(entry, rk, f, r[f],
          canonicalRec ? canonicalRec[f] : 0,
          f === 'wins' || f === 'doomSeasonWins' ? overlap : 0);
      });
      prize += aliasContribution(entry, rk, 'totalPrizeValue', prizeValue(r),
        canonicalRec ? prizeValue(canonicalRec) : 0, 0);
    });
    sumFields.forEach(function (f) { merged[f] = totals[f]; });
    merged.totalPrize = money(prize);
    if (best) merged.bestTime = best;
    merged.cars = cars;
    races.sort(function (a, b) { return num(b.finishedAt) - num(a.finishedAt); });
    latest.sort(function (a, b) { return num(b.finishedAt) - num(a.finishedAt); });
    merged.recentRaces = races.slice(0, 50);
    merged.latest = latest.slice(0, 10);
    /* Identity fields: canonical current values win, alias fills gaps. */
    list.forEach(function (r) {
      if (r === canonicalRec) return;
      if (!merged.nationality && r.nationality) {
        merged.nationality = r.nationality;
        merged.countryCode = r.countryCode || merged.countryCode || '';
      }
      if (!merged.car && r.car) merged.car = r.car;
      if (!merged.backupCar && r.backupCar) merged.backupCar = r.backupCar;
    });
    merged.aliases = namesFor(entry.canonical).slice(1);
    return merged;
  }
  function prizeValue(rec) {
    if (!rec) return 0;
    if (rec.totalPrizeValue != null) return Math.max(0, num(rec.totalPrizeValue));
    return Math.max(0, num(String(rec.totalPrize || '').replace(/[^0-9.]/g, '')));
  }

  /* Friends pairs: canonicalize both sides, drop self-pairs created by
     the rename, dedupe the same pair keeping the strongest status. */
  var FRIEND_RANK = { accepted: 4, pending: 3, declined: 2, cancelled: 1, removed: 0 };
  function canonicalFriendPair(requester, target) {
    return { requester: canonicalName(requester), target: canonicalName(target) };
  }
  function mergeFriendRows(rows) {
    if (!Array.isArray(rows)) return rows;
    var byPair = {}, order = [];
    rows.forEach(function (row) {
      if (!row || typeof row !== 'object') return;
      var pair = canonicalFriendPair(row.requester, row.target);
      var rk = key(pair.requester), tk = key(pair.target);
      if (!rk || !tk || rk === tk) return;
      var pairKey = [rk, tk].sort().join('|');
      var next = Object.assign({}, row, pair);
      var cur = byPair[pairKey];
      if (!cur) { byPair[pairKey] = next; order.push(pairKey); return; }
      var curRank = FRIEND_RANK[String(cur.status || '').toLowerCase()] || 0;
      var nextRank = FRIEND_RANK[String(next.status || '').toLowerCase()] || 0;
      if (nextRank > curRank ||
          (nextRank === curRank && String(next.updatedAt || '') > String(cur.updatedAt || ''))) {
        byPair[pairKey] = next;
      }
    });
    return order.map(function (k) { return byPair[k]; });
  }

  return {
    REGISTRY: REGISTRY,
    key: key,
    canonicalKey: canonicalKey,
    canonicalName: canonicalName,
    isAlias: isAlias,
    isDeclared: isDeclared,
    namesFor: namesFor,
    keysFor: keysFor,
    sameHuman: sameHuman,
    aliasContribution: aliasContribution,
    mergeRanking: mergeRanking,
    mergeProfiles: mergeProfiles,
    mergeNameList: mergeNameList,
    nameSetHas: nameSetHas,
    mergeAchievements: mergeAchievements,
    mergeDriverRecords: mergeDriverRecords,
    canonicalFriendPair: canonicalFriendPair,
    mergeFriendRows: mergeFriendRows
  };
});
