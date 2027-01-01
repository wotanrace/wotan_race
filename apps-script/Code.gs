/**
 * WOTAN STREET SERIES // Google Apps Script Web App Backend v2
 * Connects GitHub Pages forms, Pilot Vault (Users + Inventory + Ghost Shop),
 * Community Reactions (Likes/Elo + Comments), Google OAuth & GitHub OAuth
 * directly to Google Sheets in Google Drive.
 *
 * REQUIRED SCRIPT PROPERTIES (Project Settings -> Script properties):
 *   VAULT_SHEET_ID       (auto-created on first run if omitted)
 *   GITHUB_CLIENT_ID     Ov23liyjXPrvlHiBX4vf
 *   GITHUB_CLIENT_SECRET <your GitHub OAuth App client secret>
 *   GOOGLE_CLIENT_ID     <your Google Cloud OAuth 2.0 Web Client ID>
 *   GOOGLE_CLIENT_SECRET <your Google Cloud OAuth 2.0 Web Client Secret>
 */

function getEventSpreadsheet(eventKey) {
  var cfg = SHEETS_CONFIG[eventKey];
  if (!cfg) return null;
  var props = PropertiesService.getScriptProperties();
  var propKey = 'EVENT_SHEET_ID_' + eventKey.toUpperCase();
  var overrideId = props.getProperty(propKey);
  if (overrideId) {
    try { return SpreadsheetApp.openById(overrideId); } catch (e) {}
  }
  try {
    return SpreadsheetApp.openById(cfg.id);
  } catch (e) {
    var ss = SpreadsheetApp.create('Wotan Race - ' + cfg.name);
    var sh = ss.getSheets()[0];
    sh.setName('Entries');
    sh.getRange(6, 2, 1, 8).setValues([['NICKNAME', 'DISCORD', 'NATIONALITY', 'PRIMARY CAR', 'BACKUP CAR', 'BEST UTC', 'CAR COLOR', 'BACKUP COLOR']]);
    sh.setFrozenRows(6);
    props.setProperty(propKey, ss.getId());
    return ss;
  }
}

function authorizeExternalAccess() {
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { muteHttpExceptions: true });
  var vault = getVaultSpreadsheet();
  var sheetsStatus = {};
  for (var k in SHEETS_CONFIG) {
    var s = getEventSpreadsheet(k);
    sheetsStatus[k] = s ? ('OK:' + s.getId()) : 'ERR';
  }
  return 'AUTHORIZED_OK status=' + res.getResponseCode() + ' vault=' + vault.getId() + ' sheets=' + JSON.stringify(sheetsStatus);
}

var SHEETS_CONFIG = {
  bayview: {
    id: '15eE0P9VyzdWFkNXcLu93N47LodClj5-sKzM55B83-2Y',
    name: 'Bayview GOAT Cup'
  },
  mw: {
    id: '19Tk78UrrMGRhMlUWMRQLRLuaJ6g5PsJjg52xlvdyjAE',
    name: 'Rockport GOAT Cup'
  },
  league2027: {
    id: '12PCqj2W3snHRvSRpsGZJKQnHLfI5rQ4Q04AmBYdRens',
    name: 'Khandestine League'
  }
};

var ALLOWED_CARS = [
  'Acura RSX Type-S', 'Audi A3', 'Audi TT', 'Cadillac Escalade', 'Ford Focus ZX3',
  'Ford Mustang GT', 'Honda Civic Si', 'Hummer H2', 'Hyundai Tiburon GT',
  'Infiniti G35', 'Lexus IS 300', 'Lincoln Navigator', 'Mazda MX-5 Miata',
  'Mazda RX-7', 'Mazda RX-8', 'Mitsubishi 3000GT VR-4', 'Mitsubishi Eclipse GSX',
  'Mitsubishi Lancer Evolution VIII', 'Nissan 240SX', 'Nissan 350Z',
  'Nissan Sentra SE-R Spec-V', 'Nissan Skyline GT-R R34', 'Peugeot 106',
  'Peugeot 206', 'Pontiac GTO', 'Subaru Impreza WRX STI', 'Toyota Celica GT-S',
  'Toyota Corolla AE86', 'Toyota Supra', 'Vauxhall / Opel Corsa', 'Volkswagen Golf GTI'
];

var ALL_NFS_SERIES_CARS = ALLOWED_CARS.concat([
  'Acura Integra Type-R', 'Dodge Neon', 'Honda S2000', 'Mitsubishi Lancer ES', 'Subaru Impreza 2.5 RS',
  'Aston Martin DB9', 'Audi A4 3.2 FSI Quattro', 'BMW M3 GTR', 'Cadillac CTS',
  'Chevrolet Cobalt SS', 'Chevrolet Corvette C6', 'Chevrolet Corvette C6.R',
  'Dodge Viper SRT-10', 'Fiat Grande Punto', 'Ford GT', 'Lamborghini Gallardo',
  'Lamborghini Murcielago', 'Lotus Elise', 'Mercedes-Benz CLK 500',
  'Mercedes-Benz SL 500', 'Mercedes-Benz SL 65 AMG', 'Mercedes-Benz SLR McLaren',
  'Mitsubishi Eclipse GT', 'Porsche 911 Carrera S', 'Porsche 911 GT2',
  'Porsche 911 Turbo S', 'Porsche Carrera GT', 'Porsche Cayman S',
  'Renault Clio V6', 'Vauxhall Monaro VXR'
]);

var ALLOWED_UTC = [
  '07:00 - 08:00 UTC',
  '15:00 - 16:00 UTC',
  '23:00 - 00:00 UTC'
];

var DEFAULT_DVD_VIDEOS = [
  { id: 'dvd-001', edition: '#001', title: 'DVD VOLUME #001', status: 'WATCH NOW', youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak' },
  { id: 'dvd-002', edition: '#002', title: 'DVD VOLUME #002', status: 'WATCH NOW', youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak' },
  { id: 'dvd-003', edition: '#003', title: 'DVD VOLUME #003', status: 'WATCH NOW', youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak' }
];

function getDvdsConfig_(vault) {
  var raw = getSettingValue_(vault, 'DVD_VIDEOS_JSON', '');
  var parsed = null;
  if (raw) {
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  }
  var list;
  if (Array.isArray(parsed)) {
    list = parsed.map(function (item, idx) {
      var saved = item && typeof item === 'object' ? item : {};
      var fallback = DEFAULT_DVD_VIDEOS.filter(function (dvd) { return dvd.id === String(saved.id || ''); })[0] || {};
      return sanitizeDvdConfig_(saved, fallback, idx);
    });
  } else {
    list = DEFAULT_DVD_VIDEOS.map(function (item, idx) { return sanitizeDvdConfig_(item, item, idx); });
  }
  return { ok: true, dvds: list };
}

function sanitizeDvdConfig_(item, fallback, idx) {
  item = item && typeof item === 'object' ? item : {};
  fallback = fallback && typeof fallback === 'object' ? fallback : {};
  var id = String(item.id || fallback.id || ('dvd-' + String(idx + 1).padStart(3, '0'))).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return {
    id: id || ('dvd-' + String(idx + 1).padStart(3, '0')),
    edition: String(item.edition !== undefined ? item.edition : (fallback.edition || '')).trim().slice(0, 40),
    title: String(item.title !== undefined ? item.title : (fallback.title || '')).trim().slice(0, 100),
    status: String(item.status !== undefined ? item.status : (fallback.status || 'COMING SOON')).trim().slice(0, 48),
    comingSoonText: String(item.comingSoonText !== undefined ? item.comingSoonText : (fallback.comingSoonText || item.status || fallback.status || 'COMING SOON')).trim().slice(0, 48),
    ctaText: String(item.ctaText !== undefined ? item.ctaText : (fallback.ctaText || '')).trim().slice(0, 80),
    alt: String(item.alt !== undefined ? item.alt : (fallback.alt || '')).trim().slice(0, 160),
    cover: String(item.cover !== undefined ? item.cover : (fallback.cover || '')).trim().slice(0, 2000),
    coverMediaKey: String(item.coverMediaKey !== undefined ? item.coverMediaKey : (fallback.coverMediaKey || '')).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120),
    youtubeUrl: String(item.youtubeUrl !== undefined ? item.youtubeUrl : (fallback.youtubeUrl || '')).trim().slice(0, 500)
  };
}

function handleSaveDvdsConfig(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var incoming = Array.isArray(data.dvds) ? data.dvds : [];
  if (incoming.length > 60) return jsonResponse({ ok: false, error: 'A maximum of 60 DVD editions can be saved.' });
  var seen = {};
  var sanitized = incoming.map(function (item, idx) {
    var fallback = DEFAULT_DVD_VIDEOS.filter(function (dvd) { return item && dvd.id === String(item.id || ''); })[0] || {};
    var clean = sanitizeDvdConfig_(item, fallback, idx);
    if (seen[clean.id]) clean.id = 'dvd-' + String(idx + 1).padStart(3, '0') + '-' + String(idx + 1);
    seen[clean.id] = true;
    return clean;
  });
  setSettingValue_(vault, 'DVD_VIDEOS_JSON', JSON.stringify(sanitized), guard.user.email);
  try { CacheService.getScriptCache().remove('WOTAN_DVDS_CFG_V1'); } catch (e) {}
  return jsonResponse({
    ok: true,
    dvds: sanitized,
    user: buildUserPayload(vault, guard.user)
  });
}

var MYSTERY_SHOP_ITEMS = [];

var TEST_OWNER_EMAIL = 'wotanrace@gmail.com';
var LIVE_API_OWNER_EMAILS = ['wotanrace@gmail.com', 'horustriunfante@gmail.com'];
var DEFAULT_LIVE_WORKER_URL = 'https://wotan-khan-live.wotan-khan-live.workers.dev';
var DEFAULT_LIVE_MAX_SLOTS = 32;

var ALLOWED_ORIGINS = [
  'https://www.wotanrace.org',
  'https://wotanrace.github.io'
];

var ALLOWED_REDIRECT_URIS = [
  'https://www.wotanrace.org/auth/callback/',
  'https://wotanrace.github.io/auth/callback/'
];

function escapeHtml_(v) {
  return String(v || '').replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function checkRateLimit_(bucket, maxHits, windowSec) {
  var cache = CacheService.getScriptCache();
  var key = 'rl_' + computeSha256Hex(bucket).slice(0, 32);
  var cur = Number(cache.get(key) || '0') || 0;
  if (cur >= maxHits) return false;
  cache.put(key, String(cur + 1), windowSec);
  return true;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeText(v) {
  var s = String(v || '');
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function nowIso() {
  return new Date().toISOString();
}

function getScriptProp(key, fallback) {
  var val = PropertiesService.getScriptProperties().getProperty(key);
  return val ? String(val).trim() : (fallback || '');
}

function ensureSheetHeaders(ss, tabName, headers) {
  var sh = ss.getSheetByName(tabName);
  if (!sh) {
    sh = ss.insertSheet(tabName);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  } else if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function getVaultSpreadsheetFast_() {
  var id = getScriptProp('VAULT_SHEET_ID', '');
  if (!id) return getVaultSpreadsheet();
  try {
    if (CacheService.getScriptCache().get('WOTAN_VAULT_SCHEMA_OK_V1') === '1') {
      var fastSs = SpreadsheetApp.openById(id);
      if (fastSs) return fastSs;
    }
  } catch (e) {}
  return getVaultSpreadsheet();
}

function getVaultSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('VAULT_SHEET_ID');
  var ss = null;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Wotan Race - Vault Auth & Community');
    props.setProperty('VAULT_SHEET_ID', ss.getId());
    var def = ss.getSheets()[0];
    if (def && def.getName() !== 'Users') {
      def.setName('Users');
    }
  }
  ensureSheetHeaders(ss, 'Users', ['Email', 'Provider', 'ExternalId', 'Nickname', 'AvatarUrl', 'CreatedAt', 'UpdatedAt']);
  ensureUserPasswordHashColumn_(ss.getSheetByName('Users'));
  ensureSheetHeaders(ss, 'Inventory', ['Email', 'ItemId', 'ItemName', 'ItemTag', 'AcquiredAt', 'Status']);
  var commSh = ensureSheetHeaders(ss, 'Comments', ['CommentId', 'TargetId', 'Email', 'Nickname', 'Provider', 'AvatarUrl', 'Text', 'LikesCount', 'LikedByJson', 'CreatedAt', 'PageTag', 'PageNumsJson']);
  if (commSh.getLastColumn() < 12) {
    commSh.getRange(1, 11, 1, 2).setValues([['PageTag', 'PageNumsJson']]);
  }
  ensureSheetHeaders(ss, 'PageLikes', ['TargetId', 'Email', 'Nickname', 'CreatedAt']);
  ensureSheetHeaders(ss, 'RaceLinks', ['EventKey', 'DriverNickname', 'AccountEmail', 'LinkedAt']);
  ensureSheetHeaders(ss, 'Crews', ['CrewId', 'Name', 'LogoUrl', 'CreatedAt', 'CreatedBy', 'Status']);
  ensureSheetHeaders(ss, 'CrewMemberships', ['EventKey', 'Season', 'CrewId', 'Nickname', 'Platoon', 'Role', 'JoinedAt']);
  ensureSheetHeaders(ss, 'Sessions', ['SessionToken', 'Email', 'Provider', 'ExpiresAt', 'CreatedAt']);
  ensureSheetHeaders(ss, 'PlayerClaimCodes', ['CodeHash', 'Nickname', 'AdminEmail', 'ExpiresAt', 'Status', 'CreatedAt', 'UsedAt']);
  ensureSheetHeaders(ss, 'LeagueRounds', ['RoundId', 'Season', 'RoundNum', 'Title', 'KhanLocation', 'TotalParticipants', 'RaceDate', 'Status', 'Format', 'Notes', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'LeagueResults', ['ResultId', 'RoundId', 'Position', 'DriverNick', 'TeamOrClan', 'PrimaryCar', 'Points', 'BonusPoints', 'TotalPoints', 'Status', 'Notes', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'InfamousBooks', ['EntryId', 'BookKey', 'ChapterNum', 'Title', 'DriverNick', 'Vehicle', 'RecordStat', 'Story', 'Season', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'UserAvatars', ['Email', 'Sex', 'Ethnicity', 'Hair', 'CountryName', 'CountryCode', 'Car1', 'Car2', 'ConfigJson', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'ParallaxRig', ['ProfileKey', 'ConfigJson', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'Magazines', ['IssueId', 'SortOrder', 'Num', 'Title', 'Status', 'PayloadJson', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'MagazineMedia', ['MediaKey', 'MimeType', 'ChunkIndex', 'TotalChunks', 'ChunkData', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'Settings', ['Key', 'Value', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'ProfileReactions', ['TargetId', 'Email', 'Nickname', 'Reaction', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'ProfileReports', ['ReportId', 'TargetNickname', 'ReporterEmail', 'Reason', 'Details', 'CreatedAt', 'Status']);
  var adminProfilePhotosSh = ensureSheetHeaders(ss, 'AdminProfilePhotos', ['NicknameKey', 'Nickname', 'TargetCar', 'Photo1', 'Photo2', 'Photo3', 'UpdatedAt', 'UpdatedBy']);
  if (adminProfilePhotosSh.getLastColumn() < 9) adminProfilePhotosSh.getRange(1, 9).setValue('ProfilePhotoKey');
  ensureSheetHeaders(ss, 'SiteChat', ['MessageId', 'Room', 'Email', 'Nickname', 'Text', 'CreatedAt', 'DeletedAt']);
  ensureSheetHeaders(ss, 'ChatBans', ['Email', 'Status', 'Reason', 'UpdatedAt', 'UpdatedBy']);
  ensureSheetHeaders(ss, 'Suggestions', ['SuggestionId', 'Nickname', 'Email', 'Suggestion', 'CreatedAt']);
  ensureSheetHeaders(ss, 'DriverProfiles', ['NicknameKey', 'Nickname', 'CountryName', 'CountryCode', 'Car1', 'Car2', 'Source', 'Email', 'DiscordId', 'DiscordHandle', 'ClaimedAt', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'PageAnalytics', ['PagePath', 'Views', 'TotalTimeMs', 'LastViewAt', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'PageHeatmap', ['BucketType', 'BucketKey', 'Hits', 'UpdatedAt']);
  ensureSheetHeaders(ss, 'RecentVisits', ['Timestamp', 'PagePath', 'Country', 'Source', 'Lang', 'Tz', 'HourBRT']);

  seedTestOwnerAccount(ss);
  try {
    CacheService.getScriptCache().put('WOTAN_VAULT_SCHEMA_OK_V1', '1', 21600);
  } catch (e) {}
  return ss;
}

function getCrewList_(vault, eventKey) {
  var sh = vault.getSheetByName('Crews');
  var last = sh ? sh.getLastRow() : 1;
  var crews = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 6).getDisplayValues();
    var members = vault.getSheetByName('CrewMemberships');
    var memberRows = members && members.getLastRow() >= 2 ? members.getRange(2, 1, members.getLastRow() - 1, 7).getDisplayValues() : [];
    var countMap = {};
    for (var i = 0; i < memberRows.length; i++) {
      if (String(memberRows[i][0]) === String(eventKey || 'league2027')) {
        var key = String(memberRows[i][2] || '');
        countMap[key] = (countMap[key] || 0) + 1;
      }
    }
    for (var j = 0; j < rows.length; j++) {
      if (String(rows[j][5] || 'ACTIVE').toUpperCase() === 'ACTIVE' && rows[j][0] && rows[j][1]) {
        crews.push({ crewId: String(rows[j][0]), name: String(rows[j][1]), logoUrl: String(rows[j][2] || ''), memberCount: countMap[String(rows[j][0])] || 0 });
      }
    }
  }
  crews.sort(function(a,b){ return a.name.localeCompare(b.name); });
  return crews;
}

function handleCreateCrew(data) {
  var eventKey = String(data.event || '').trim();
  if (eventKey !== 'league2027') return jsonResponse({ ok:false, error:'Crews are available for the 2027 League.' });
  var name = String(data.name || '').trim().toUpperCase();
  if (!/^[A-Z]{1,4}$/.test(name)) return jsonResponse({ ok:false, error:'Crew names use up to 4 letters.' });
  if (!checkRateLimit_('crew_create_' + name.toLowerCase(), 3, 300)) return jsonResponse({ ok:false, error:'This crew name was created recently. Please choose it from the list.' });
  var vault = getVaultSpreadsheet();
  var sh = vault.getSheetByName('Crews');
  var last = sh.getLastRow();
  if (last >= 2) {
    var existing = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = 0; i < existing.length; i++) {
      if (String(existing[i][1] || '').trim().toLowerCase() === name.toLowerCase()) {
        return jsonResponse({ ok:false, error:'This crew already exists. Select it from the list.' });
      }
    }
  }
  var creator = 'RACER';
  if (data.sessionToken) {
    var user = resolveSession(vault, data.sessionToken);
    if (user) creator = String(user.nickname || user.email || 'RACER');
  }
  var crew = { crewId:'crew_' + Utilities.getUuid().replace(/-/g,''), name:name, logoUrl:'', memberCount:0 };
  sh.appendRow([crew.crewId, safeText(crew.name), '', nowIso(), safeText(creator), 'ACTIVE']);
  try { CacheService.getScriptCache().remove('WOTAN_CREWS_V1_' + eventKey.replace(/[^a-z0-9_]/gi, '').slice(0, 24)); } catch (e) {}
  return jsonResponse({ ok:true, crew:crew, crews:getCrewList_(vault, eventKey) });
}

function handleSaveCrewLogo(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;
  var crewId = String(data.crewId || '').trim();
  var logoUrl = String(data.logoUrl || '').trim();
  if (logoUrl && !/^https:\/\//i.test(logoUrl)) return jsonResponse({ ok:false, error:'Crew logo must use an HTTPS URL.' });
  var sh = vault.getSheetByName('Crews');
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '') === crewId) {
        sh.getRange(i + 2, 3).setValue(logoUrl);
        try { CacheService.getScriptCache().remove('WOTAN_CREWS_V1_league2027'); } catch (e) {}
        return jsonResponse({ ok:true, crewId:crewId, logoUrl:logoUrl });
      }
    }
  }
  return jsonResponse({ ok:false, error:'Crew not found.' });
}

function seedTestOwnerAccount(ss) {
  var usersSh = ss.getSheetByName('Users');
  var invSh = ss.getSheetByName('Inventory');
  var uLast = usersSh.getLastRow();
  var hasOwner = false;
  if (uLast >= 2) {
    var uEmails = usersSh.getRange(2, 1, uLast - 1, 1).getDisplayValues();
    for (var i = 0; i < uEmails.length; i++) {
      if (String(uEmails[i][0] || '').trim().toLowerCase() === TEST_OWNER_EMAIL) {
        hasOwner = true;
        break;
      }
    }
  }
  if (!hasOwner) {
    usersSh.appendRow([TEST_OWNER_EMAIL, 'oauth_reserved', 'owner-wotanrace', '', '', nowIso(), nowIso()]);
  }

  var ownedMap = {};
  var iLast = invSh.getLastRow();
  if (iLast >= 2) {
    var invRows = invSh.getRange(2, 1, iLast - 1, 2).getDisplayValues();
    for (var j = 0; j < invRows.length; j++) {
      if (String(invRows[j][0] || '').trim().toLowerCase() === TEST_OWNER_EMAIL) {
        ownedMap[String(invRows[j][1] || '').trim()] = true;
      }
    }
  }

  for (var k = 0; k < MYSTERY_SHOP_ITEMS.length; k++) {
    var item = MYSTERY_SHOP_ITEMS[k];
    if (!ownedMap[item.id]) {
      invSh.appendRow([TEST_OWNER_EMAIL, item.id, item.name, item.tag, nowIso(), 'EQUIPPED']);
    }
  }
}

function findUserRow(ss, email) {
  var sh = ss.getSheetByName('Users');
  var last = sh.getLastRow();
  var target = String(email || '').trim().toLowerCase();
  if (!target || last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, 8).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      return {
        rowNum: 2 + i,
        email: target,
        provider: String(rows[i][1] || '').trim(),
        externalId: String(rows[i][2] || '').trim(),
        nickname: String(rows[i][3] || '').trim(),
        avatarUrl: String(rows[i][4] || '').trim(),
        createdAt: String(rows[i][5] || '').trim(),
        updatedAt: String(rows[i][6] || '').trim(),
        passwordHash: String(rows[i][7] || '').trim()
      };
    }
  }
  return null;
}

function findUserRowByLogin(ss, identifier) {
  var target = String(identifier || '').trim().toLowerCase();
  if (!target) return null;
  var byEmail = findUserRow(ss, target);
  if (byEmail) return byEmail;
  if (target.indexOf('@') !== -1) return null;
  var sh = ss.getSheetByName('Users');
  var last = sh.getLastRow();
  if (last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, 8).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var rowNick = String(rows[i][3] || '').trim().toLowerCase();
    if (rowNick && rowNick === target) {
      return {
        rowNum: 2 + i,
        email: String(rows[i][0] || '').trim().toLowerCase(),
        provider: String(rows[i][1] || '').trim(),
        externalId: String(rows[i][2] || '').trim(),
        nickname: String(rows[i][3] || '').trim(),
        avatarUrl: String(rows[i][4] || '').trim(),
        createdAt: String(rows[i][5] || '').trim(),
        updatedAt: String(rows[i][6] || '').trim(),
        passwordHash: String(rows[i][7] || '').trim()
      };
    }
  }
  return null;
}

function upsertOAuthUser(ss, email, provider, externalId, avatarUrl) {
  var sh = ss.getSheetByName('Users');
  var cleanEmail = String(email || '').trim().toLowerCase();
  var existing = findUserRow(ss, cleanEmail);
  if (existing) {
    if (avatarUrl && !existing.avatarUrl) {
      sh.getRange(existing.rowNum, 5).setValue(avatarUrl);
      existing.avatarUrl = avatarUrl;
    }
    sh.getRange(existing.rowNum, 2).setValue(provider);
    sh.getRange(existing.rowNum, 7).setValue(nowIso());
    existing.provider = provider;
    return existing;
  }
  var ts = nowIso();
  sh.appendRow([cleanEmail, provider, String(externalId || ''), '', String(avatarUrl || ''), ts, ts]);
  return {
    rowNum: sh.getLastRow(),
    email: cleanEmail,
    provider: provider,
    externalId: String(externalId || ''),
    nickname: '',
    avatarUrl: String(avatarUrl || ''),
    createdAt: ts,
    updatedAt: ts
  };
}

function createSessionToken(ss, email, provider) {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var expiresMs = Date.now() + (14 * 24 * 60 * 60 * 1000);
  var sh = ss.getSheetByName('Sessions');
  sh.appendRow([token, String(email || '').toLowerCase(), provider, String(expiresMs), nowIso()]);
  return token;
}

function resolveSession(ss, token) {
  var clean = String(token || '').trim();
  if (!clean) return null;
  var sh = ss.getSheetByName('Sessions');
  var last = sh.getLastRow();
  if (last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '').trim() === clean) {
      var exp = Number(rows[i][3] || '0');
      if (exp && Date.now() > exp) return null;
      var email = String(rows[i][1] || '').trim().toLowerCase();
      var user = findUserRow(ss, email);
      if (!user) return null;
      return user;
    }
  }
  return null;
}


/* ===== EXCOMMUNICADO GUARD (regra fundamental, 2026-12-28) =====
   Excommunicado sobrepoe TUDO: verificado/Diamond, license tier, selos,
   acesso verified-only, mural, editar perfil, notificacoes e login.
   Checado PRIMEIRO, antes de qualquer concessao. Fonte da verdade:
   https://www.wotanrace.org/data/excommunicado.json (CacheService 5 min);
   se o fetch falhar, fallback embutido completo (fail-closed, nunca
   fail-open). Matcher identico ao do site (player-profile.js).
   Wotan_Race / dono nunca bloqueia. */
var EXCOMM_FALLBACK_RULES_ = [{"id":"madkilla","label":"mad_killa","exact":["madkilla","mad_killa","madkilla_yt","killa_mad","mad_123_kill"],"required_groups":[["\\bmad(?:d)?\\b","^mad","mad$"],["\\bkill(?:a|ah|er|z|s)?\\b","(?<!s)killa?(?:er|z|s)?"]],"compound_pairs":[["mad","kill"]],"goldMultiplier":1},{"id":"tulipsniper","label":"TulipSniper","exact":["tulipsniper","tulipsn1per","tulip_sniper","tulip_sn1per","tulip sniper","tulip sn1per","snipertulip","sn1pertulip","tulipsniper_yt","tulip_sniper_br","tulip1sniper"],"required_groups":[["\\btul[i1l]p(?:s|z)?\\b","tul[i1l]p"],["\\bsn[i1l]p(?:er|3r|ah|a|z|s)?\\b","sn[i1l]p(?:er|3r|a|z|s)?"]],"compound_pairs":[["tulip","snip"],["snip","tulip"]],"goldMultiplier":1},{"id":"ezragebait","label":"ezragebait","exact":["ezragebait","ez_ragebait","ezrage_bait","ez_rage_bait","ezrageba1t","ezrageb8","ragebait","rage_bait","rageba1t","rageb8","ragebait_ez","ezragebait_yt","ezragebait_br","ez_rage","ezrage"],"required_groups":[["\\brage\\b","r[a4@]g[e3]"],["\\bb[a4@][i1l]t\\b","b[a4@][i1l]t","b8"]],"compound_pairs":[["rage","bait"],["bait","rage"],["ez","rage"]],"goldMultiplier":1},{"id":"auto_domtore","label":"DOM_TORE","exact":["DOM_TORE","domtore"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_domt0re","label":"DOM_T0RE","exact":["DOM_T0RE","domt0re"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_yourdoomt0re","label":"Your_DOOM_T0RE","exact":["Your_DOOM_T0RE","yourdoomt0re"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_zorayz","label":"Zorayz","exact":["Zorayz","zorayz"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1},{"id":"auto_mistanugz","label":"Mista__Nugz","exact":["Mista__Nugz","mistanugz"],"required_groups":[],"compound_pairs":[],"goldMultiplier":3},{"id":"auto_drakkarus","label":"Drakkarus","exact":["Drakkarus","drakkarus"],"required_groups":[],"compound_pairs":[],"goldMultiplier":2},{"id":"auto_krawella","label":"krawella","exact":["krawella"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1,"effectiveFromMs":1798476650349},{"id":"auto_sonofagun","label":"Sonofagun","exact":["Sonofagun","sonofagun"],"required_groups":[],"compound_pairs":[],"goldMultiplier":1,"effectiveFromMs":1798492687790}];
var EXCOMM_RULES_URL_ = 'https://www.wotanrace.org/data/excommunicado.json';

function excommRules_() {
  try {
    var cache = CacheService.getScriptCache();
    var raw = cache.get('WOTAN_EXCOMM_RULES_V1');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rules) && parsed.rules.length) return parsed.rules;
    }
    var res = UrlFetchApp.fetch(EXCOMM_RULES_URL_ + '?_=' + Math.floor(Date.now() / 60000), { muteHttpExceptions: true });
    if (res.getResponseCode() === 200) {
      var data = JSON.parse(res.getContentText() || '{}');
      if (data && Array.isArray(data.rules) && data.rules.length) {
        cache.put('WOTAN_EXCOMM_RULES_V1', JSON.stringify({ rules: data.rules }), 300);
        return data.rules;
      }
    }
  } catch (eExcommRules) {}
  return EXCOMM_FALLBACK_RULES_;
}

function matchExcommunicado_(name) {
  var raw = String(name || '').trim();
  if (!raw) return null;
  var lower = raw.toLowerCase();
  var flat = lower.replace(/[^a-z0-9]+/g, '');
  if (flat === 'wotanrace') return null;
  if (/\[BANNED\]/i.test(raw) || raw.indexOf('████') !== -1) {
    return { matched: true, label: raw, nickname: raw };
  }
  var rules = excommRules_();
  for (var i = 0; i < rules.length; i++) {
    var rule = rules[i];
    if (!rule || typeof rule !== 'object') continue;
    var exact = Array.isArray(rule.exact) ? rule.exact : [];
    for (var e = 0; e < exact.length; e++) {
      if (String(exact[e] || '').trim().toLowerCase() === lower) {
        return { matched: true, label: String(rule.label || raw), nickname: raw };
      }
    }
    var groups = Array.isArray(rule.required_groups) ? rule.required_groups : [];
    if (groups.length) {
      var allOk = groups.every(function (grp) {
        return Array.isArray(grp) && grp.some(function (tok) {
          var t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
          return t && flat.indexOf(t) !== -1;
        });
      });
      if (allOk) return { matched: true, label: String(rule.label || raw), nickname: raw };
    }
    var pairs = Array.isArray(rule.compound_pairs) ? rule.compound_pairs : [];
    var pairHit = pairs.some(function (pair) {
      return Array.isArray(pair) && pair.length >= 2 && pair.every(function (tok) {
        var t = String(tok || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        return t && flat.indexOf(t) !== -1;
      });
    });
    if (pairHit) return { matched: true, label: String(rule.label || raw), nickname: raw };
  }
  return null;
}

function excommIsOwnerUser_(user) {
  if (!user) return false;
  var em = String(user.email || '').trim().toLowerCase();
  if (em === 'wotanrace@gmail.com') return true;
  try { return isAdminUser(user); } catch (eOwner) { return false; }
}

function excommBlockResponse_(nick, label) {
  return jsonResponse({
    ok: false,
    excommunicated: true,
    nickname: String(nick || ''),
    label: String(label || nick || ''),
    error: 'EXCOMMUNICADO: ha uma ordem de recompensa ativa sobre voce. Nao ha nenhuma seguranca oferecida pelos hoteis e as regras do Continental estao ativas. Corra.'
  });
}

function excommBlockForNickname_(nick) {
  var hit = matchExcommunicado_(nick);
  return hit ? excommBlockResponse_(String(nick || '').trim(), hit.label) : null;
}

function excommBlockForUser_(user) {
  if (!user || excommIsOwnerUser_(user)) return null;
  var nick = String(user.nickname || '').trim();
  if (!nick || nick.indexOf('@') !== -1) return null;
  return excommBlockForNickname_(nick);
}

/* Resolve sessao com cache curto (token -> nick/email) pra guarda central
   nao reler a planilha Sessions em toda chamada autenticada. */
function excommSessionUser_(token) {
  var clean = String(token || '').trim();
  if (!clean) return null;
  try {
    var cache = CacheService.getScriptCache();
    var key = 'WOTAN_EXCOMM_SESS_' + computeSha256Hex(clean).slice(0, 40);
    var raw = cache.get(key);
    if (raw) {
      var parsed = JSON.parse(raw);
      return parsed && parsed.email ? parsed : null;
    }
    var vault = (typeof getVaultSpreadsheetFast_ === 'function')
      ? getVaultSpreadsheetFast_() : getVaultSpreadsheet();
    var user = resolveSession(vault, clean);
    var slim = user ? { email: String(user.email || ''), nickname: String(user.nickname || ''), provider: String(user.provider || '') } : null;
    cache.put(key, JSON.stringify(slim || { email: '' }), 60);
    return slim;
  } catch (eExcommSess) {
    return null;
  }
}

/* Acoes server-to-server (chatbot/Discord/worker) com autenticacao propria:
   sincronizam dados DE excommunicados legitimamente; o bloqueio e da
   identidade logada no site, nao do sync. Reset/claim sao barrados dentro
   de issuePlayerClaimCode_ / handlers de redeem. */
var EXCOMM_EXEMPT_ACTIONS_ = {
  syncDiscordRegistration: 1, syncDiscordRosterBatch: 1,
  discordGeneratePlayerClaimCode: 1, manualGeneratePlayerClaimCode: 1,
  syncDriverProfile: 1, syncChatDriverProfile: 1,
  syncIngameTournamentRegistration: 1, changeDriverCar: 1,
  discordSavePlayerCarBlueprint: 1, verifyLiveApiKey: 1, liveApiStatus: 1
};
var EXCOMM_AUTH_NICK_ACTIONS_ = {
  emailLogin: 1, emailRegister: 1, setNickname: 1, claimDriverProfile: 1,
  redeemPlayerClaimCode: 1, verifyPlayerClaimCode: 1,
  setPlayerClaimPassword: 1, generatePlayerClaimCode: 1, registerRace: 1
};

function excommGuardPost_(data, action) {
  try {
    if (!data || EXCOMM_EXEMPT_ACTIONS_[action]) return null;
    if (EXCOMM_AUTH_NICK_ACTIONS_[action]) {
      var candidates = [data.nickname, data.identifier, data.nick];
      for (var i = 0; i < candidates.length; i++) {
        var v = String(candidates[i] || '').trim();
        if (!v || v.indexOf('@') !== -1) continue;
        var block = excommBlockForNickname_(v);
        if (block) return block;
      }
      /* login por email de conta excommunicada: resolve o nick da conta */
      if (action === 'emailLogin') {
        var identifier = String(data.identifier || data.email || '').trim().toLowerCase();
        if (identifier && identifier.indexOf('@') !== -1) {
          var vault = getVaultSpreadsheet();
          var user = findUserRowByLogin(vault, identifier);
          var userBlock = excommBlockForUser_(user);
          if (userBlock) return userBlock;
        }
      }
    }
    if (data.sessionToken) {
      var sessionUser = excommSessionUser_(data.sessionToken);
      var sessionBlock = excommBlockForUser_(sessionUser);
      if (sessionBlock) return sessionBlock;
    }
    return null;
  } catch (eExcommGuard) {
    /* fail-closed pros exatos conhecidos mesmo se algo quebrar aqui */
    try {
      var nick = String((data && (data.nickname || data.identifier)) || '').trim();
      if (nick && nick.indexOf('@') === -1) {
        var lower = nick.toLowerCase();
        for (var r = 0; r < EXCOMM_FALLBACK_RULES_.length; r++) {
          var exact = EXCOMM_FALLBACK_RULES_[r].exact || [];
          for (var e = 0; e < exact.length; e++) {
            if (String(exact[e] || '').trim().toLowerCase() === lower) {
              return excommBlockResponse_(nick, EXCOMM_FALLBACK_RULES_[r].label);
            }
          }
        }
      }
    } catch (eExcommFallback) {}
    return null;
  }
}

function excommGuardGet_(params) {
  try {
    if (!params || !params.session) return null;
    var sessionUser = excommSessionUser_(params.session);
    return excommBlockForUser_(sessionUser);
  } catch (eExcommGet) {
    return null;
  }
}
/* ===== fim EXCOMMUNICADO GUARD ===== */

function getUserInventory(ss, email) {
  var target = String(email || '').trim().toLowerCase();
  if (!target) return [];
  var sh = ss.getSheetByName('Inventory');
  var last = sh.getLastRow();
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, 6).getDisplayValues();
  var items = [];
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      var itemId = String(rows[i][1] || '').trim();
      var meta = null;
      for (var k = 0; k < MYSTERY_SHOP_ITEMS.length; k++) {
        if (MYSTERY_SHOP_ITEMS[k].id === itemId) {
          meta = MYSTERY_SHOP_ITEMS[k];
          break;
        }
      }
      items.push({
        itemId: itemId,
        name: String(rows[i][2] || (meta ? meta.name : itemId)).trim(),
        tag: String(rows[i][3] || (meta ? meta.tag : '')).trim(),
        acquiredAt: String(rows[i][4] || '').trim(),
        status: String(rows[i][5] || 'EQUIPPED').trim(),
        meta: meta
      });
    }
  }
  return items;
}

function getAllInventoriesMap(ss) {
  var sh = ss.getSheetByName('Inventory');
  var last = sh.getLastRow();
  var map = {};
  if (last < 2) return map;
  var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    if (!map[em]) map[em] = [];
    map[em].push(String(rows[i][3] || rows[i][1] || '').trim());
  }
  return map;
}

function computeEloFromPoints(points) {
  if (points >= 10) return { rank: '#GOAT', points: points };
  if (points >= 6) return { rank: 'BLACKLIST', points: points };
  if (points >= 3) return { rank: 'OUTLAW', points: points };
  if (points >= 1) return { rank: 'STREET', points: points };
  return { rank: 'ROOKIE', points: points };
}

function getAllUserLikePointsMap(ss) {
  var points = {};
  var plSh = ss.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 2).getDisplayValues();
    for (var i = 0; i < plRows.length; i++) {
      var em = String(plRows[i][1] || '').trim().toLowerCase();
      if (em) points[em] = (points[em] || 0) + 1;
    }
  }
  var cSh = ss.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  if (cLast >= 2) {
    var cRows = cSh.getRange(2, 3, cLast - 1, 7).getDisplayValues();
    for (var j = 0; j < cRows.length; j++) {
      var author = String(cRows[j][0] || '').trim().toLowerCase();
      var likes = Number(cRows[j][5] || '0');
      if (author && likes > 0) points[author] = (points[author] || 0) + likes;
    }
  }
  return points;
}

function isAdminUser(user) {
  if (!user) return false;
  var em = String(user.email || '').trim().toLowerCase();
  var prov = String(user.provider || '').trim().toLowerCase();
  return em === TEST_OWNER_EMAIL && (prov === 'google' || prov === 'github');
}

function getDefaultAvatarConfig() {
  return {
    sex: 'male',
    ethnicity: 'caucasian',
    hair: 'short',
    skinShift: 0,
    countryName: 'Brazil',
    countryCode: 'br',
    applyFlag: true,
    car1: 'Nissan Skyline GT-R R34',
    car1Tint: '#1652c8',
    car1TintStrength: 85,
    car2: 'Honda Civic Si',
    car2Tint: '#ff6b00',
    car2TintStrength: 85,
    discordHandle: ''
  };
}

function parseUserAvatarRow_(row) {
  var def = getDefaultAvatarConfig();
  var rawJson = String(row[8] || '').trim();
  if (rawJson) {
    try {
      var parsed = JSON.parse(rawJson);
      for (var k in parsed) {
        if (Object.prototype.hasOwnProperty.call(parsed, k)) def[k] = parsed[k];
      }
      return def;
    } catch (e) {}
  }
  if (row[1]) def.sex = String(row[1]).trim();
  if (row[2]) def.ethnicity = String(row[2]).trim();
  if (row[3]) def.hair = String(row[3]).trim();
  if (row[4]) def.countryName = String(row[4]).trim();
  if (row[5]) def.countryCode = String(row[5]).trim();
  if (row[6]) def.car1 = String(row[6]).trim();
  if (row[7]) def.car2 = String(row[7]).trim();
  return def;
}

function getUserAvatarConfig(ss, email) {
  var target = String(email || '').trim().toLowerCase();
  var def = getDefaultAvatarConfig();
  if (!target) return def;
  var sh = ss.getSheetByName('UserAvatars');
  if (!sh || sh.getLastRow() < 2) return def;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) {
      return parseUserAvatarRow_(rows[i]);
    }
  }
  return def;
}

function getAllUserAvatarsMap(ss) {
  var map = {};
  var sh = ss.getSheetByName('UserAvatars');
  if (!sh || sh.getLastRow() < 2) return map;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 10).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    map[em] = parseUserAvatarRow_(rows[i]);
  }
  return map;
}

function getAllUsersLookupMaps(ss) {
  var byEmail = {};
  var byNick = {};
  var sh = ss.getSheetByName('Users');
  if (!sh || sh.getLastRow() < 2) return { byEmail: byEmail, byNick: byNick };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var em = String(rows[i][0] || '').trim().toLowerCase();
    if (!em) continue;
    var nick = String(rows[i][3] || '').trim();
    var avatarUrl = String(rows[i][4] || '').trim();
    var u = { email: em, nickname: nick, avatarUrl: avatarUrl };
    byEmail[em] = u;
    if (nick && nick.toLowerCase() !== em) {
      byNick[nick.toLowerCase()] = u;
    }
  }
  return { byEmail: byEmail, byNick: byNick };
}

function getAllRaceLinksMaps(vault) {
  var byEvent = {};
  var anyByNick = {};
  var sh = vault.getSheetByName('RaceLinks');
  var last = sh ? sh.getLastRow() : 1;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 3).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var ev = String(rows[i][0] || '').trim();
      var nickLower = String(rows[i][1] || '').trim().toLowerCase();
      var em = String(rows[i][2] || '').trim().toLowerCase();
      if (!nickLower || !em) continue;
      if (ev) {
        if (!byEvent[ev]) byEvent[ev] = {};
        byEvent[ev][nickLower] = em;
      }
      if (!anyByNick[nickLower]) anyByNick[nickLower] = em;
    }
  }
  return { byEvent: byEvent, anyByNick: anyByNick };
}

function buildPilotVisualMeta_(opts) {
  var nickLower = String(opts.nick || '').trim().toLowerCase();
  var resolvedEmail = String(opts.linkedEmail || '').trim().toLowerCase();
  if (!resolvedEmail && nickLower && opts.usersMaps && opts.usersMaps.byNick[nickLower]) {
    resolvedEmail = opts.usersMaps.byNick[nickLower].email;
  }
  var userObj = (resolvedEmail && opts.usersMaps && opts.usersMaps.byEmail[resolvedEmail]) ? opts.usersMaps.byEmail[resolvedEmail] : null;
  var savedCfg = (resolvedEmail && opts.avatarsMap && opts.avatarsMap[resolvedEmail]) ? opts.avatarsMap[resolvedEmail] : null;
  var avatarCfg;
  if (savedCfg) {
    avatarCfg = JSON.parse(JSON.stringify(savedCfg));
    if (!avatarCfg.car1 && opts.primaryCar && ALLOWED_CARS.indexOf(opts.primaryCar) !== -1) avatarCfg.car1 = opts.primaryCar;
    if (!avatarCfg.car2 && opts.backupCar && ALLOWED_CARS.indexOf(opts.backupCar) !== -1) avatarCfg.car2 = opts.backupCar;
    if (!avatarCfg.countryName && opts.nationality) {
      avatarCfg.countryName = opts.nationality;
      avatarCfg.countryCode = '';
    }
  } else {
    avatarCfg = getDefaultAvatarConfig();
    if (opts.primaryCar && ALLOWED_CARS.indexOf(opts.primaryCar) !== -1) avatarCfg.car1 = opts.primaryCar;
    if (opts.backupCar && ALLOWED_CARS.indexOf(opts.backupCar) !== -1) avatarCfg.car2 = opts.backupCar;
    if (opts.nationality) {
      avatarCfg.countryName = opts.nationality;
      avatarCfg.countryCode = '';
    }
  }
  if (RACE_CAR_TINT_PRESETS_.indexOf(String(opts.primaryCarTint || '').toLowerCase()) !== -1) avatarCfg.car1Tint = String(opts.primaryCarTint).toLowerCase();
  if (RACE_CAR_TINT_PRESETS_.indexOf(String(opts.backupCarTint || '').toLowerCase()) !== -1) avatarCfg.car2Tint = String(opts.backupCarTint).toLowerCase();
  var elo = resolvedEmail && opts.pointsMap ? computeEloFromPoints(opts.pointsMap[resolvedEmail] || 0) : null;
  return {
    linkedAccount: Boolean(resolvedEmail),
    avatarUrl: userObj ? userObj.avatarUrl : '',
    avatarConfig: avatarCfg,
    hasCustomAvatar: Boolean(savedCfg),
    eloRank: elo ? elo.rank : '',
    itemTags: []
  };
}

function getCachedParallaxRigConfig_() {
  try {
    var cache = CacheService.getScriptCache();
    var cachedRig = cache.get('WOTAN_PARALLAX_RIG_CONFIG_V1');
    if (cachedRig) return JSON.parse(cachedRig);
  } catch (e) {}
  return null;
}

function getParallaxRigConfig(ss) {
  var cachedRig = getCachedParallaxRigConfig_();
  if (cachedRig) {
    cachedRig.bayviewLive = cachedRig.bayviewLive && typeof cachedRig.bayviewLive === 'object' ? cachedRig.bayviewLive : {};
    if (typeof cachedRig.bayviewLive.displayLive !== 'boolean') cachedRig.bayviewLive.displayLive = false;
    if (cachedRig.bayviewLive.titleMode !== 'bayview' && cachedRig.bayviewLive.titleMode !== 'goatCup') cachedRig.bayviewLive.titleMode = 'goatCup';
    return cachedRig;
  }
  var rigCache = null;
  try { rigCache = CacheService.getScriptCache(); } catch (e) {}
  var sh = ss.getSheetByName('ParallaxRig');
  if (!sh || sh.getLastRow() < 2) return null;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '').trim() === 'default') {
      try {
        var rigJson = String(rows[i][1] || '{}');
        var rigConfig = JSON.parse(rigJson);
        try { if (rigCache && rigJson.length <= 95000) rigCache.put('WOTAN_PARALLAX_RIG_CONFIG_V1', rigJson, 21600); } catch (_) {}
        rigConfig.bayviewLive = rigConfig.bayviewLive && typeof rigConfig.bayviewLive === 'object' ? rigConfig.bayviewLive : {};
        if (typeof rigConfig.bayviewLive.displayLive !== 'boolean') rigConfig.bayviewLive.displayLive = false;
        if (rigConfig.bayviewLive.titleMode !== 'bayview' && rigConfig.bayviewLive.titleMode !== 'goatCup') rigConfig.bayviewLive.titleMode = 'goatCup';
        return rigConfig;
      } catch (e) {
        return null;
      }
    }
  }
  return null;
}

function buildUserPayload(ss, user) {
  if (!user) return null;
  var pointsMap = getAllUserLikePointsMap(ss);
  var pts = pointsMap[user.email] || 0;
  var elo = computeEloFromPoints(pts);
  var inv = getUserInventory(ss, user.email);
  var isNickReg = String(user.email || '').toLowerCase().slice(-11) === '@wotan.nick';
  return {
    email: user.email,
    provider: user.provider,
    nickname: user.nickname,
    loginType: isNickReg ? 'nickname' : 'anymail',
    loginIdentifier: isNickReg ? (user.nickname || user.email) : user.email,
    needsNickname: !user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase(),
    avatarUrl: user.avatarUrl,
    eloRank: elo.rank,
    eloPoints: elo.points,
    inventory: inv,
    avatarConfig: getUserAvatarConfig(ss, user.email),
    isAdmin: isAdminUser(user)
  };
}

function getCommunityPayload(ss, targetId, currentUser) {
  var target = String(targetId || 'wotan-portal').trim().slice(0, 60);
  var plSh = ss.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  var pageLikes = 0;
  var userLikedPage = false;
  var viewerEmail = currentUser ? currentUser.email : '';

  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 2).getDisplayValues();
    for (var i = 0; i < plRows.length; i++) {
      if (String(plRows[i][0] || '').trim() === target) {
        pageLikes++;
        if (viewerEmail && String(plRows[i][1] || '').trim().toLowerCase() === viewerEmail) {
          userLikedPage = true;
        }
      }
    }
  }

  var cSh = ss.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  var comments = [];
  var pointsMap = getAllUserLikePointsMap(ss);
  var invMap = getAllInventoriesMap(ss);
  var profilePhotoByNick = {};
  var photoSheet = ss.getSheetByName('AdminProfilePhotos');
  if (photoSheet && photoSheet.getLastRow() >= 2) {
    var photoRows = photoSheet.getRange(2, 1, photoSheet.getLastRow() - 1, 4).getDisplayValues();
    for (var ph = 0; ph < photoRows.length; ph++) if (photoRows[ph][0]) profilePhotoByNick[String(photoRows[ph][0]).trim().toLowerCase()] = String(photoRows[ph][3] || '').trim();
  }
  var countryByEmail = {};
  var avatarSheet = ss.getSheetByName('UserAvatars');
  if (avatarSheet && avatarSheet.getLastRow() >= 2) {
    var avatarRows = avatarSheet.getRange(2, 1, avatarSheet.getLastRow() - 1, 6).getDisplayValues();
    for (var av = 0; av < avatarRows.length; av++) if (avatarRows[av][0]) countryByEmail[String(avatarRows[av][0]).trim().toLowerCase()] = String(avatarRows[av][4] || '').trim();
  }
  var seenCommentKeys = {};

  if (cLast >= 2) {
    var cCols = Math.max(10, Math.min(12, cSh.getLastColumn() || 10));
    var cRows = cSh.getRange(2, 1, cLast - 1, cCols).getDisplayValues();
    for (var j = cRows.length - 1; j >= 0; j--) {
      var r = cRows[j];
      if (String(r[1] || '').trim() !== target) continue;
      var authorEmail = String(r[2] || '').trim().toLowerCase();
      var likedBy = [];
      try { likedBy = JSON.parse(String(r[8] || '[]')); } catch (e) { likedBy = []; }
      var pageNums = [];
      try {
        var parsedNums = JSON.parse(String(r[11] || '[]'));
        if (Array.isArray(parsedNums)) pageNums = parsedNums;
      } catch (e2) { pageNums = []; }
      var userLikedComment = viewerEmail ? likedBy.indexOf(viewerEmail) !== -1 : false;
      var authorNickname = String(r[3] || '').trim();
      var commentText = String(r[6] || '').trim();
      var createdAt = String(r[9] || '').trim();
      var duplicateKey = authorEmail + '|' + commentText.replace(/\s+/g, ' ').toLowerCase();
      if (seenCommentKeys[duplicateKey]) continue;
      seenCommentKeys[duplicateKey] = true;
      var elo = computeEloFromPoints(pointsMap[authorEmail] || 0);
      comments.push({
        id: String(r[0] || '').trim(),
        targetId: target,
        nickname: authorNickname,
        provider: String(r[4] || '').trim(),
        avatarUrl: String(r[5] || '').trim(),
        profilePhotoKey: profilePhotoByNick[authorNickname.toLowerCase()] || '',
        nationality: countryByEmail[authorEmail] || '',
        text: commentText,
        likesCount: likedBy.length,
        userLiked: userLikedComment,
        eloRank: elo.rank,
        eloPoints: elo.points,
        itemTags: [],
        createdAt: createdAt,
        pageTag: String(r[10] || '').trim(),
        pageNums: pageNums
      });
    }
  }

  return {
    ok: true,
    targetId: target,
    pageLikes: pageLikes,
    userLiked: userLikedPage,
    commentsCount: comments.length,
    comments: comments
  };
}

function getSettingValue_(vault, key, fallbackVal) {
  var sh = vault.getSheetByName('Settings');
  var last = sh ? sh.getLastRow() : 1;
  var target = String(key || '').trim();
  if (!target || last < 2) return fallbackVal;
  var rows = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === target) {
      var val = String(rows[i][1] || '').trim();
      return val !== '' ? val : fallbackVal;
    }
  }
  return fallbackVal;
}

function setSettingValue_(vault, key, value, updatedBy) {
  var sh = ensureSheetHeaders(vault, 'Settings', ['Key', 'Value', 'UpdatedAt', 'UpdatedBy']);
  var target = String(key || '').trim();
  if (!target) return;
  var last = sh.getLastRow();
  var rowNum = -1;
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim() === target) {
        rowNum = 2 + i;
        break;
      }
    }
  }
  var row = [target, String(value || ''), nowIso(), safeText(updatedBy || 'system')];
  if (rowNum !== -1) sh.getRange(rowNum, 1, 1, 4).setValues([row]);
  else sh.appendRow(row);
}

function getEventCurrentSeason_(vault, eventKey) {
  if (eventKey === 'league2027') {
    var raw = getSettingValue_(vault, 'SEASON_LEAGUE2027', '1');
    var parsed = parseInt(String(raw || '1'), 10);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  }
  var ym = Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM').split('-');
  var yr = parseInt(ym[0], 10) || 2026;
  var mo = parseInt(ym[1], 10) || 12;
  return Math.max(1, (yr - 2026) * 12 + (mo - 11));
}

function getEventSeasonTabName_(seasonNum) {
  var n = Math.max(1, Math.floor(Number(seasonNum) || 1));
  return n <= 1 ? 'Entries' : ('Entries - Season ' + n);
}

function getEventSeasonSheet_(ss, seasonNum, createIfMissing) {
  if (!ss) return null;
  var tabName = getEventSeasonTabName_(seasonNum);
  var sh = ss.getSheetByName(tabName);
  if (!sh && createIfMissing) {
    sh = ss.insertSheet(tabName);
    sh.getRange(6, 2, 1, 8).setValues([['NICKNAME', 'DISCORD', 'NATIONALITY', 'PRIMARY CAR', 'BACKUP CAR', 'BEST UTC', 'CAR COLOR', 'BACKUP COLOR']]);
    sh.setFrozenRows(6);
  }
  if (sh) sh.getRange(6, 2, 1, 8).setValues([['NICKNAME', 'DISCORD', 'NATIONALITY', 'PRIMARY CAR', 'BACKUP CAR', 'BEST UTC', 'CAR COLOR', 'BACKUP COLOR']]);
  return sh;
}

function getEventAvailableSeasons_(ss, currentSeason) {
  var set = {};
  set[1] = true;
  if (currentSeason >= 1) set[Math.floor(currentSeason)] = true;
  if (ss) {
    var sheets = ss.getSheets();
    for (var i = 0; i < sheets.length; i++) {
      var name = String(sheets[i].getName() || '').trim();
      if (name === 'Entries') set[1] = true;
      var m = /^Entries - Season (\d+)$/i.exec(name);
      if (m) {
        var n = parseInt(m[1], 10);
        if (n >= 1) set[n] = true;
      }
    }
  }
  return Object.keys(set).map(function (k) { return Number(k); }).sort(function (a, b) { return a - b; });
}

var RACE_CAR_TINT_PRESETS_ = ['#ffffff', '#1652c8', '#e10600', '#ff6b00', '#39d314', '#ffd000', '#00c8ff', '#7b2cbf', '#7a869a', '#232733'];

function clearEntriesCache_(eventKey) {
  try {
    var c = CacheService.getScriptCache();
    var ev = String(eventKey || '').trim().toLowerCase();
    var keys = ['WOTAN_ENTRIES_V1_' + ev + '_0', 'WOTAN_ENTRIES_V1_' + ev + '_1', 'WOTAN_ENTRIES_V1_' + ev + '_2', 'WOTAN_ENTRIES_V1_' + ev + '_3'];
    c.removeAll(keys);
  } catch (e) {}
}

function getEntriesPayload(eventKey, requestedSeason) {
  var cfg = SHEETS_CONFIG[eventKey];
  if (!cfg) {
    return { ok: false, error: 'Unknown event: ' + eventKey };
  }
  var reqSeasonKey = (requestedSeason && Number(requestedSeason) >= 1) ? Math.floor(Number(requestedSeason)) : 0;
  var eCacheKey = 'WOTAN_ENTRIES_V1_' + String(eventKey).toLowerCase() + '_' + reqSeasonKey;
  try {
    var cachedEntries = CacheService.getScriptCache().get(eCacheKey);
    if (cachedEntries) return JSON.parse(cachedEntries);
  } catch (eEntGet) {}

  var ss = getEventSpreadsheet(eventKey);
  if (!ss) {
    return { ok: false, error: 'Spreadsheet unavailable' };
  }

  var vault = getVaultSpreadsheetFast_();
  var currentSeason = getEventCurrentSeason_(vault, eventKey);
  var selectedSeason = (requestedSeason && Number(requestedSeason) >= 1) ? Math.floor(Number(requestedSeason)) : currentSeason;
  var availableSeasons = getEventAvailableSeasons_(ss, currentSeason);
  var sheet = getEventSeasonSheet_(ss, selectedSeason, false);

  var linksMaps = getAllRaceLinksMaps(vault);
  var seasonLinkKey = eventKey + '_s' + selectedSeason;
  var linkedMap = linksMaps.byEvent[seasonLinkKey] || (selectedSeason === 1 ? (linksMaps.byEvent[eventKey] || {}) : {});
  var usersMaps = getAllUsersLookupMaps(vault);
  var avatarsMap = getAllUserAvatarsMap(vault);
  var pointsMap = getAllUserLikePointsMap(vault);
  var invMap = getAllInventoriesMap(vault);

  var entries = [];
  var nationalities = {};
  var crewLookup = {};
  if (eventKey === 'league2027') {
    var crewDefs = getCrewList_(vault, eventKey);
    for (var cd = 0; cd < crewDefs.length; cd++) crewLookup[crewDefs[cd].crewId] = crewDefs[cd];
  }
  var memberSh = vault.getSheetByName('CrewMemberships');
  var memberLast = memberSh ? memberSh.getLastRow() : 1;
  var memberByNick = {};
  if (eventKey === 'league2027' && memberLast >= 2) {
    var memberData = memberSh.getRange(2, 1, memberLast - 1, 7).getDisplayValues();
    for (var cm = 0; cm < memberData.length; cm++) {
      var member = memberData[cm];
      if (String(member[0]) === eventKey && Number(member[1]) === selectedSeason) memberByNick[String(member[3] || '').trim().toLowerCase()] = member;
    }
  }

  if (sheet) {
    var lastRow = Math.max(sheet.getLastRow(), 7);
    var numRows = Math.max(0, lastRow - 6);
    if (numRows > 0) {
      var values = sheet.getRange(7, 2, numRows, 10).getDisplayValues();
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        var nick = String(r[0] || '').trim();
        if (!nick) continue;
        var nat = String(r[2] || '').trim();
        if (nat) nationalities[nat.toLowerCase()] = true;
        var primaryCar = String(r[3] || '').trim();
        var backupCar = String(r[4] || '').trim();
        var nickLower = nick.toLowerCase();
        var linkedEmail = linkedMap[nickLower] || (selectedSeason === 1 && linksMaps.byEvent[eventKey] && linksMaps.byEvent[eventKey][nickLower]) || linksMaps.anyByNick[nickLower] || '';
        var vis = buildPilotVisualMeta_({
          linkedEmail: linkedEmail,
          nick: nick,
          primaryCar: primaryCar,
          backupCar: backupCar,
          primaryCarTint: String(r[6] || '').trim(),
          backupCarTint: String(r[7] || '').trim(),
          nationality: nat,
          usersMaps: usersMaps,
          avatarsMap: avatarsMap,
          pointsMap: pointsMap,
          invMap: invMap
        });
        var membership = memberByNick[nickLower] || null;
        var crew = membership ? (crewLookup[String(membership[2] || '')] || null) : null;
        entries.push({
          nickname: nick,
          discord: String(r[1] || '').trim(),
          nationality: nat,
          primaryCar: primaryCar,
          backupCar: backupCar,
          primaryCarTint: String(r[6] || '').trim(),
          backupCarTint: String(r[7] || '').trim(),
          bestUtc: String(r[5] || '').trim(),
          typeReg: String(r[8] || '').trim().toUpperCase() === 'INGAME' ? 'INGAME' : (String(r[8] || '').trim().toUpperCase() === 'DISCORD' ? 'DISCORD' : 'WEBSITE'),
          crewId: crew ? crew.crewId : '',
          crewName: crew ? crew.name : '',
          crewLogoUrl: crew ? crew.logoUrl : '',
          platoon: membership ? Number(membership[4] || 1) : 0,
          crewRole: membership ? String(membership[5] || '') : '',
          linkedAccount: vis.linkedAccount,
          eloRank: vis.eloRank,
          avatarUrl: vis.avatarUrl,
          avatarConfig: vis.avatarConfig,
          hasCustomAvatar: vis.hasCustomAvatar,
          itemTags: vis.itemTags
        });
      }
    }
  }

  var resultObj = {
    ok: true,
    event: eventKey,
    eventName: cfg.name,
    seasonMode: eventKey === 'league2027' ? 'manual' : 'monthly',
    currentSeason: currentSeason,
    selectedSeason: selectedSeason,
    availableSeasons: availableSeasons,
    totalDrivers: entries.length,
    uniqueNationalities: Object.keys(nationalities).length,
    parallaxRig: getParallaxRigConfig(vault),
    entries: entries
  };
  try {
    var entStr = JSON.stringify(resultObj);
    if (entStr.length < 95000) CacheService.getScriptCache().put(eCacheKey, entStr, 180);
  } catch (eEntPut) {}
  return resultObj;
}

function cacheOAuthPollResult(pollChallenge, payload) {
  var clean = String(pollChallenge || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(clean)) return;
  var serialized = JSON.stringify(payload);
  var cache = CacheService.getScriptCache();
  cache.put('oauth_auth_' + clean, serialized, 120);
}

function handlePollAuthPost(data) {
  var secret = String(data.pollSecret || '').trim();
  if (!secret || secret.length < 16 || secret.length > 256) {
    return jsonResponse({ ok: false, pending: true });
  }
  var challenge = computeSha256Hex(secret);
  var cache = CacheService.getScriptCache();
  var key = 'oauth_auth_' + challenge;
  var cached = cache.get(key);
  if (!cached) {
    return jsonResponse({ ok: false, pending: true });
  }
  cache.remove(key);
  return jsonResponse(JSON.parse(cached));
}

function issueOAuthSessionPayload(email, provider, externalId, avatarUrl, pollId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(12000);
  var payload;
  try {
    var vault = getVaultSpreadsheet();
    var user = upsertOAuthUser(vault, email, provider, externalId, avatarUrl);
    var excommOAuthBlock = excommBlockForUser_(user);
    if (excommOAuthBlock) {
      payload = { ok: false, excommunicated: true, nickname: String(user.nickname || ''), error: 'EXCOMMUNICADO' };
      cacheOAuthPollResult(pollId, payload);
      return payload;
    }
    var sessionToken = createSessionToken(vault, user.email, provider);
    payload = {
      ok: true,
      sessionToken: sessionToken,
      user: buildUserPayload(vault, user)
    };
  } finally {
    lock.releaseLock();
  }
  cacheOAuthPollResult(pollId, payload);
  return payload;
}

function renderOAuthPopupResponse(origin, pollId, payload) {
  if (ALLOWED_ORIGINS.indexOf(origin) === -1) {
    origin = 'https://www.wotanrace.org';
  }
  cacheOAuthPollResult(pollId, payload);
  var safeOrigin = JSON.stringify(origin);
  var safePayload = JSON.stringify(payload);
  var statusLine = payload.ok
    ? 'Authenticated cleanly. Returning to wotanrace.org...'
    : 'Authentication error: ' + escapeHtml_(payload.error);
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Wotan Race Auth</title></head>'
    + '<body style="background:#050507;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;">'
    + '<div style="border:1.5px solid #e10600;border-radius:14px;padding:24px;background:#121216;max-width:360px;">'
    + '<h2 style="margin:0 0 10px;color:#ff2430;">WOTAN RACE AUTH</h2>'
    + '<p style="margin:0 0 14px;color:#d4d8e2;font-size:14px;">' + statusLine + '</p>'
    + '<button onclick="window.close()" style="padding:10px 18px;border-radius:999px;border:1px solid #ff2430;background:#e10600;color:#fff;font-weight:700;cursor:pointer;">CLOSE WINDOW</button>'
    + '</div>'
    + '<script>try{var op=window.opener||(window.top&&window.top.opener);if(op){op.postMessage({type:"wotan_auth_result",payload:' + safePayload + '},' + safeOrigin + ');setTimeout(function(){try{window.top.close();}catch(e){window.close();}},450);}}catch(e){}</script>'
    + '</body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Wotan Race Auth')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function exchangeGoogleOAuthCode(code, redirectUri, pollId) {
  try {
    var clientId = getScriptProp('GOOGLE_CLIENT_ID', '');
    var clientSecret = getScriptProp('GOOGLE_CLIENT_SECRET', '');
    if (!clientId || !clientSecret) {
      throw new Error('Google OAuth client not configured in ScriptProperties.');
    }
    var redir = String(redirectUri || '').trim();
    if (!redir) {
      try { redir = ScriptApp.getService().getUrl() || ''; } catch (e) {}
    }

    var tokenRes = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
      method: 'post',
      payload: {
        code: code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redir,
        grant_type: 'authorization_code'
      },
      muteHttpExceptions: true
    });
    var tokenJson = JSON.parse(tokenRes.getContentText() || '{}');
    if (!tokenJson.access_token) {
      throw new Error(tokenJson.error_description || tokenJson.error || 'No access token returned by Google.');
    }

    var userRes = UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tokenJson.access_token },
      muteHttpExceptions: true
    });
    var gUser = JSON.parse(userRes.getContentText() || '{}');
    var email = String(gUser.email || '').trim().toLowerCase();
    if (!email || gUser.email_verified === false) {
      throw new Error('Google account email missing or unverified.');
    }

    return issueOAuthSessionPayload(email, 'google', String(gUser.sub || ''), gUser.picture || '', pollId);
  } catch (err) {
    var fail = { ok: false, error: String(err) };
    cacheOAuthPollResult(pollId, fail);
    return fail;
  }
}

function exchangeGitHubOAuthCode(code, redirectUri, pollId) {
  try {
    var clientId = getScriptProp('GITHUB_CLIENT_ID', '');
    var clientSecret = getScriptProp('GITHUB_CLIENT_SECRET', '');
    if (!clientId || !clientSecret) {
      throw new Error('GitHub OAuth not configured in ScriptProperties.');
    }

    var redir = String(redirectUri || '').trim();
    if (!redir) {
      try { redir = ScriptApp.getService().getUrl() || ''; } catch (e) {}
    }
    var tokenPayload = {
      client_id: clientId,
      client_secret: clientSecret,
      code: code
    };
    if (redir) {
      tokenPayload.redirect_uri = redir;
    }
    var tokenRes = UrlFetchApp.fetch('https://github.com/login/oauth/access_token', {
      method: 'post',
      headers: { Accept: 'application/json' },
      payload: tokenPayload,
      muteHttpExceptions: true
    });
    var tokenJson = JSON.parse(tokenRes.getContentText() || '{}');
    if (!tokenJson.access_token) {
      throw new Error(tokenJson.error_description || 'No access token from GitHub.');
    }

    var ghHeaders = {
      Authorization: 'Bearer ' + tokenJson.access_token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'WotanRacePortal'
    };
    var userRes = UrlFetchApp.fetch('https://api.github.com/user', { headers: ghHeaders, muteHttpExceptions: true });
    var ghUser = JSON.parse(userRes.getContentText() || '{}');

    var email = String(ghUser.email || '').trim().toLowerCase();
    if (!email) {
      var emailsRes = UrlFetchApp.fetch('https://api.github.com/user/emails', { headers: ghHeaders, muteHttpExceptions: true });
      var emailList = JSON.parse(emailsRes.getContentText() || '[]');
      if (Array.isArray(emailList)) {
        for (var i = 0; i < emailList.length; i++) {
          if (emailList[i].primary && emailList[i].verified) {
            email = String(emailList[i].email || '').trim().toLowerCase();
            break;
          }
        }
        if (!email) {
          for (var j = 0; j < emailList.length; j++) {
            if (emailList[j].verified) {
              email = String(emailList[j].email || '').trim().toLowerCase();
              break;
            }
          }
        }
      }
    }
    if (!email && ghUser.login) {
      email = String(ghUser.login).toLowerCase() + '@users.noreply.github.com';
    }

    return issueOAuthSessionPayload(email, 'github', String(ghUser.id || ghUser.login || ''), ghUser.avatar_url || '', pollId);
  } catch (err) {
    var fail = { ok: false, error: String(err) };
    cacheOAuthPollResult(pollId, fail);
    return fail;
  }
}

function handleGoogleOAuthCallback(code, rawState) {
  var stateParts = String(rawState || '').split('|');
  var origin = stateParts[0] || 'https://www.wotanrace.org';
  var pollId = stateParts[1] || '';
  if (ALLOWED_ORIGINS.indexOf(origin) === -1) {
    return renderOAuthPopupResponse('https://www.wotanrace.org', '', { ok: false, error: 'Invalid OAuth origin.' });
  }
  var payload = exchangeGoogleOAuthCode(code, '', pollId);
  return renderOAuthPopupResponse(origin, pollId, payload);
}

function handleGitHubOAuthCallback(code, rawState) {
  var stateParts = String(rawState || '').split('|');
  var origin = stateParts[0] || 'https://www.wotanrace.org';
  var pollId = stateParts[1] || '';
  if (ALLOWED_ORIGINS.indexOf(origin) === -1) {
    return renderOAuthPopupResponse('https://www.wotanrace.org', '', { ok: false, error: 'Invalid OAuth origin.' });
  }
  var payload = exchangeGitHubOAuthCode(code, '', pollId);
  return renderOAuthPopupResponse(origin, pollId, payload);
}

function handleOAuthCallbackPost(data) {
  var provider = String(data.provider || '').trim().toLowerCase();
  var code = String(data.code || '').trim();
  var rawState = String(data.state || '');
  var redirectUri = String(data.redirectUri || '').trim();
  if (!code || !rawState) {
    return jsonResponse({ ok: false, error: 'Missing OAuth code or state.' });
  }
  if (redirectUri && ALLOWED_REDIRECT_URIS.indexOf(redirectUri) === -1) {
    return jsonResponse({ ok: false, error: 'Invalid OAuth redirectUri.' });
  }
  var parts = rawState.split('|');
  var isGoogle = provider === 'google' || rawState.indexOf('google|') === 0;
  var stateOrigin = isGoogle ? (parts[1] || '') : (parts[0] || '');
  if (ALLOWED_ORIGINS.indexOf(stateOrigin) === -1) {
    return jsonResponse({ ok: false, error: 'Invalid OAuth state origin.' });
  }
  var pollChallenge = isGoogle ? (parts[2] || '') : (parts[1] || '');
  if (!/^[a-f0-9]{64}$/.test(String(pollChallenge || '').trim().toLowerCase())) {
    return jsonResponse({ ok: false, error: 'Invalid OAuth state challenge.' });
  }
  if (isGoogle) {
    return jsonResponse(exchangeGoogleOAuthCode(code, redirectUri, pollChallenge));
  }
  return jsonResponse(exchangeGitHubOAuthCode(code, redirectUri, pollChallenge));
}

function getCommunityBatchStats(rawTargets) {
  var vault = getVaultSpreadsheet();
  var targets = String(rawTargets || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var stats = {};
  for (var i = 0; i < targets.length; i++) {
    stats[targets[i]] = { likes: 0, comments: 0 };
  }
  var plSh = vault.getSheetByName('PageLikes');
  var plLast = plSh.getLastRow();
  if (plLast >= 2) {
    var plRows = plSh.getRange(2, 1, plLast - 1, 1).getDisplayValues();
    for (var j = 0; j < plRows.length; j++) {
      var tid = String(plRows[j][0] || '').trim();
      if (stats[tid]) stats[tid].likes++;
    }
  }
  var cSh = vault.getSheetByName('Comments');
  var cLast = cSh.getLastRow();
  if (cLast >= 2) {
    var cRows = cSh.getRange(2, 2, cLast - 1, 1).getDisplayValues();
    for (var k = 0; k < cRows.length; k++) {
      var cid = String(cRows[k][0] || '').trim();
      if (stats[cid]) stats[cid].comments++;
    }
  }
  return { ok: true, stats: stats };
}

// Cloudflare Worker pushes a newly completed Discord registration here.
// The original Discord polling implementation was removed because Apps Script
// cannot reliably reach Discord's API from its outbound network.
function constantTimeStringEquals_(left, right) {
  left = String(left || '');
  right = String(right || '');
  var mismatch = left.length ^ right.length;
  var length = Math.max(left.length, right.length);
  for (var i = 0; i < length; i++) mismatch |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  return mismatch === 0;
}

function bytesToHex_(bytes) {
  return bytes.map(function (value) {
    var byte = value < 0 ? value + 256 : value;
    return ('0' + byte.toString(16)).slice(-2);
  }).join('');
}

function normalizeDiscordCar_(value) {
  var raw = String(value || '').trim().toLowerCase();
  var compact = raw.replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  for (var i = 0; i < ALL_NFS_SERIES_CARS.length; i++) {
    var fullName = ALL_NFS_SERIES_CARS[i];
    var fullLower = fullName.toLowerCase();
    var modelOnly = fullLower.replace(/^(acura|audi|bmw|cadillac|chevrolet|chrysler|dodge|ford|honda|hummer|hyundai|infiniti|isuzu|lexus|lincoln|mazda|mercedes(?:-benz)?|mitsubishi|nissan|opel|peugeot|pontiac|porsche|renault|saab|saturn|scion|subaru|toyota|vauxhall\s*\/\s*opel|volkswagen|volvo)\s+/, '');
    var fullCompact = fullLower.replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    var modelCompact = modelOnly.replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    if (raw.indexOf(fullLower) !== -1 || compact === modelCompact || compact === fullCompact) return fullName;
  }
  return '';
}

function normalizeDiscordUtc_(value) {
  var raw = String(value || '').trim();
  var match = raw.match(/(?:UTC|GMT)?\s*[_:+-]?\s*(\d{1,2})(?::(\d{2}))?/i);
  if (!match) return '';
  var hour = Number(match[1]);
  var minute = Number(match[2] || 0);
  if (hour < 0 || hour > 23 || minute !== 0) return '';
  var nextHour = (hour + 1) % 24;
  return ('0' + hour).slice(-2) + ':00 - ' + ('0' + nextHour).slice(-2) + ':00 UTC';
}

function normalizeDiscordEvent_(value) {
  var name = String(value || '').toLowerCase().replace(/[_-]+/g, ' ');
  if (name.indexOf('bayview') !== -1) return 'bayview';
  if (name.indexOf('rockport') !== -1) return 'mw';
  if (name.indexOf('2027 league') !== -1 || name.indexOf('khandestine') !== -1) return 'league2027';
  return '';
}

function upsertDiscordRosterEntry_(eventKey, season, driver, raceIndex) {
  var ss = getEventSpreadsheet(eventKey);
  var sheet = getEventSeasonSheet_(ss, season, true);
  if (!sheet) throw new Error('Entries sheet not found for ' + eventKey + ' season ' + season + '.');
  sheet.getRange(6, 10, 1, 2).setValues([['SYNC SOURCE', 'DISCORD USER ID']]);
  var lastRow = Math.max(sheet.getLastRow(), 6);
  var count = Math.max(0, lastRow - 6);
  var rows = count ? sheet.getRange(7, 2, count, 10).getDisplayValues() : [];
  var targetRow = 0;
  var nick = driver.nickname.toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if ((driver.discordId && String(row[9] || '').trim() === driver.discordId) || String(row[0] || '').trim().toLowerCase() === nick) {
      targetRow = 7 + i;
      break;
    }
  }
  if (!targetRow) {
    targetRow = lastRow + 1;
    if (targetRow > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), targetRow - sheet.getMaxRows());
  }
  var utc = driver.utcs[Math.min(raceIndex, driver.utcs.length - 1)] || driver.utcs[0] || '';
  var primary = driver.cars[0] || '';
  var backup = driver.cars[1] || '';
  sheet.getRange(targetRow, 2, 1, 6).setValues([[
    safeText(driver.nickname), safeText(driver.discord), safeText(driver.nationality), primary, backup, utc
  ]]);
  sheet.getRange(targetRow, 10, 1, 2).setValues([['DISCORD', driver.discordId]]);
  return targetRow;
}

function normalizeDiscordRosterDriver_(payload) {
  payload = payload && typeof payload === 'object' ? payload : {};
  var nickname = String(payload.nickname || '').trim().slice(0, 60);
  var discordId = String(payload.discordId || '').trim();
  var discord = String(payload.discord || '').trim().slice(0, 60);
  var nationality = String(payload.nationality || '').trim().slice(0, 60);
  var cars = Array.isArray(payload.cars) ? payload.cars.map(normalizeDiscordCar_).filter(Boolean) : [];
  var races = Array.isArray(payload.races) ? payload.races.map(normalizeDiscordEvent_).filter(Boolean) : [];
  var utcs = Array.isArray(payload.utcs) ? payload.utcs.map(normalizeDiscordUtc_).filter(Boolean) : [];
  races = races.filter(function (key, index) { return races.indexOf(key) === index; });
  if (payload.complete !== true || !nickname || !/^\d{17,20}$/.test(discordId) || !discord || !nationality || !cars.length || !races.length || !utcs.length || utcs.length > races.length) return null;
  return { nickname: nickname, discordId: discordId, discord: discord, nationality: nationality, cars: cars, races: races, utcs: utcs };
}

function upsertDiscordRosterBatch_(drivers) {
  var vault = getVaultSpreadsheet();
  var grouped = {};
  drivers.forEach(function (driver) {
    driver.races.forEach(function (eventKey, index) {
      if (!grouped[eventKey]) grouped[eventKey] = [];
      grouped[eventKey].push({ driver: driver, raceIndex: index });
    });
  });
  var synced = [];
  Object.keys(grouped).forEach(function (eventKey) {
    var season = getEventCurrentSeason_(vault, eventKey);
    var sheet = getEventSeasonSheet_(getEventSpreadsheet(eventKey), season, true);
    if (!sheet) throw new Error('Entries sheet not found for ' + eventKey + ' season ' + season + '.');
    sheet.getRange(6, 10, 1, 2).setValues([['SYNC SOURCE', 'DISCORD USER ID']]);
    var rowCount = Math.max(0, Math.max(sheet.getLastRow(), 6) - 6);
    var rows = rowCount ? sheet.getRange(7, 2, rowCount, 10).getValues() : [];
    var byDiscordId = {};
    var byNickname = {};
    rows.forEach(function (row, index) {
      var id = String(row[9] || '').trim();
      var nick = String(row[0] || '').trim().toLowerCase();
      if (id) byDiscordId[id] = index;
      if (nick) byNickname[nick] = index;
    });
    var updated = 0;
    grouped[eventKey].forEach(function (entry) {
      var driver = entry.driver;
      var index = byDiscordId[driver.discordId];
      if (index === undefined) index = byNickname[driver.nickname.toLowerCase()];
      if (index === undefined) {
        index = rows.length;
        rows.push(['', '', '', '', '', '', '', '', '', '']);
      }
      var row = rows[index];
      row[0] = safeText(driver.nickname);
      row[1] = safeText(driver.discord);
      row[2] = safeText(driver.nationality);
      row[3] = driver.cars[0] || '';
      row[4] = driver.cars[1] || '';
      row[5] = driver.utcs[Math.min(entry.raceIndex, driver.utcs.length - 1)] || driver.utcs[0] || '';
      row[8] = 'DISCORD';
      row[9] = driver.discordId;
      byDiscordId[driver.discordId] = index;
      byNickname[driver.nickname.toLowerCase()] = index;
      updated++;
    });
    if (rows.length) {
      var requiredRows = rows.length + 6;
      if (requiredRows > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), requiredRows - sheet.getMaxRows());
      sheet.getRange(7, 2, rows.length, 10).setValues(rows);
    }
    synced.push({ event: eventKey, season: season, entries: updated });
  });
  return synced;
}

function handleDiscordRosterSyncPost_(requestData) {
  var props = PropertiesService.getScriptProperties();
  var hmacSecret = String(props.getProperty('DISCORD_BOT_TOKEN') || '').trim();
  var payloadRaw = String(requestData.payload || '');
  var providedSignature = String(requestData.signature || '').toLowerCase();
  if (!hmacSecret || !payloadRaw || !/^[a-f0-9]{64}$/.test(providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid sync request.' });
  }
  // Sign the exact UTF-8 byte sequence sent by the Worker. String overloads
  // can encode emoji/surrogate pairs differently from Web Crypto TextEncoder.
  var payloadBytes = Utilities.newBlob(payloadRaw, 'text/plain').getBytes();
  var secretBytes = Utilities.newBlob(hmacSecret, 'text/plain').getBytes();
  var expectedSignature = bytesToHex_(Utilities.computeHmacSha256Signature(payloadBytes, secretBytes));
  if (!constantTimeStringEquals_(expectedSignature, providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid sync signature.' });
  }

  var payload;
  try { payload = JSON.parse(payloadRaw); } catch (err) { return jsonResponse({ ok: false, error: 'Invalid registration payload.' }); }
  var inputDrivers = requestData.action === 'syncDiscordRosterBatch' ? payload.registrations : [payload];
  if (!Array.isArray(inputDrivers)) return jsonResponse({ ok: false, error: 'Invalid registrations list.' });
  var drivers = inputDrivers.map(normalizeDiscordRosterDriver_).filter(Boolean);
  if (inputDrivers.length && !drivers.length) return jsonResponse({ ok: false, error: 'No complete registrations were accepted.' });
  var synced = upsertDiscordRosterBatch_(drivers);
  return jsonResponse({ ok: true, membersAccepted: drivers.length, synced: synced, syncedAt: new Date().toISOString() });
}

// Remove any old polling trigger left by a previous script version.
function syncDiscordCompleteRegistrations() {
  var triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'syncDiscordCompleteRegistrations') ScriptApp.deleteTrigger(trigger);
  });
  return { ok: true, mode: 'event push via Cloudflare Worker' };
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    if (params.code && params.state) {
      var rawState = String(params.state || '');
      if (rawState.indexOf('google|') === 0) {
        return handleGoogleOAuthCallback(params.code, rawState.slice(7));
      }
      return handleGitHubOAuthCallback(params.code, rawState);
    }

    var action = String(params.action || '').trim();
    var excommGetBlock = excommGuardGet_(params);
    if (excommGetBlock) return excommGetBlock;
    if (action === 'getSoulCollectorState') return handleGetSoulCollectorState_({});


    if (action === 'communityStats') {
      return jsonResponse(getCommunityBatchStats(params.targets || ''));
    }

    if (action === 'community') {
      var vault = getVaultSpreadsheetFast_();
      var user = resolveSession(vault, params.session || '');
      return jsonResponse(getCommunityPayload(vault, params.target || 'wotan-portal', user));
    }

    if (action === 'claimedDrivers') {
      var claimedVault = getVaultSpreadsheetFast_();
      if (!claimedVault.getSheetByName('Users') || claimedVault.getSheetByName('Users').getLastRow() < 2) {
        claimedVault = getVaultSpreadsheet();
      }
      var usersSheet = claimedVault.getSheetByName('Users');
      var claimedList = [];
      if (usersSheet && usersSheet.getLastRow() >= 2) {
        var userRows = usersSheet.getRange(2, 1, usersSheet.getLastRow() - 1, 4).getDisplayValues();
        for (var ui = 0; ui < userRows.length; ui++) {
          var uEmail = String(userRows[ui][0] || '').trim().toLowerCase();
          var uNick = String(userRows[ui][3] || '').trim();
          if (uNick && uNick.toLowerCase() !== uEmail && !matchExcommunicado_(uNick)) claimedList.push(uNick); /* EXCOMMUNICADO fora da intersecao Diamond */
        }
      }
      return jsonResponse({ ok: true, claimed: claimedList });
    }

    if (action === 'profileSocial') {
      var reqNick = String(params.nickname || '').trim().slice(0, 60);
      var includeMedia = String(params.includeMedia || '') === '1' || String(params.includeMedia || '').toLowerCase() === 'true';
      if (!params.session && reqNick) {
        try {
          var cachedProfSoc = CacheService.getScriptCache().get(profileSocialCacheKey_(reqNick));
          if (cachedProfSoc) {
            if (!includeMedia) {
              return ContentService.createTextOutput(cachedProfSoc).setMimeType(ContentService.MimeType.JSON);
            }
            var parsedSoc = JSON.parse(cachedProfSoc);
            var cachedKeys = []
              .concat(Array.isArray(parsedSoc.carShowcase) ? parsedSoc.carShowcase : [])
              .concat(parsedSoc.profilePhotoKey ? [parsedSoc.profilePhotoKey] : [])
              .filter(Boolean);
            if (!cachedKeys.length) {
              parsedSoc.media = {};
              return jsonResponse(parsedSoc);
            }
            parsedSoc.media = getMagazineMediaMapCached_(null, cachedKeys);
            return jsonResponse(parsedSoc);
          }
        } catch (eSocCache) {}
      }
      var profileVault = getVaultSpreadsheetFast_();
      if (!profileVault.getSheetByName('Users') || !profileVault.getSheetByName('Comments') || !profileVault.getSheetByName('PageLikes')) {
        profileVault = getVaultSpreadsheet();
      }
      var profileViewer = params.session ? resolveSession(profileVault, params.session) : null;
      return jsonResponse(getProfileSocialPayload_(profileVault, reqNick, profileViewer, includeMedia));
    }

    if (action === 'communityChat') {
      var chatVault = getVaultSpreadsheet();
      var chatViewer = resolveSession(chatVault, params.session || '');
      var chatRoom = normalizeCommunityRoom_(params.room || 'general-chat');
      if (!chatRoom) return jsonResponse({ ok: false, error: 'Choose a valid chat room.' });
      return jsonResponse(getCommunityChatPayload_(chatVault, chatRoom, chatViewer));
    }

    if (action === 'communityChatArchive') {
      return jsonResponse(getChatArchivePayload_(getVaultSpreadsheet(), params.after || '', params.afterId || '', params.limit || 500));
    }

    if (action === 'vault') {
      var v = getVaultSpreadsheetFast_();
      var u = resolveSession(v, params.session || '');
      return jsonResponse({
        ok: true,
        user: buildUserPayload(v, u),
        parallaxRig: getParallaxRigConfig(v),
        shopItems: MYSTERY_SHOP_ITEMS,
        googleClientId: getScriptProp('GOOGLE_CLIENT_ID', ''),
        githubClientId: getScriptProp('GITHUB_CLIENT_ID', ''),
        hasGeminiKey: Boolean(u && isAdminUser(u) && getScriptProp('GEMINI_API_KEY', ''))
      });
    }

    if (action === 'magazines') {
      return jsonResponse(getMagazinesPayload(getVaultSpreadsheetFast_()));
    }

    if (action === 'magazineMedia') {
      return jsonResponse(getMagazineMediaPayload(null, params.keys || ''));
    }

    if (action === 'parallaxRig') {
      try {
        var cachedRigRaw = CacheService.getScriptCache().get('WOTAN_PARALLAX_RIG_CONFIG_V1');
        if (cachedRigRaw) {
          return ContentService.createTextOutput('{"ok":true,"parallaxRig":' + cachedRigRaw + '}').setMimeType(ContentService.MimeType.JSON);
        }
      } catch (eRig) {}
      return jsonResponse({
        ok: true,
        parallaxRig: getParallaxRigConfig(getVaultSpreadsheetFast_())
      });
    }

    if (action === 'userAvatar') {
      var uv = getVaultSpreadsheet();
      var targetUser = params.session ? resolveSession(uv, params.session) : null;
      if (!targetUser) {
        return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
      }
      return jsonResponse({
        ok: true,
        email: targetUser.email,
        avatarConfig: getUserAvatarConfig(uv, targetUser.email)
      });
    }

    if (action === 'leagueData') {
      try {
        var cachedLeague = CacheService.getScriptCache().get('WOTAN_LEAGUE_DATA_V1');
        if (cachedLeague) return ContentService.createTextOutput(cachedLeague).setMimeType(ContentService.MimeType.JSON);
      } catch (eLg) {}
      var lVault = getVaultSpreadsheetFast_();
      var lPayload = getLeagueDataPayload(lVault);
      lPayload.leagueSeason = getEventCurrentSeason_(lVault, 'league2027');
      try {
        var lStr = JSON.stringify(lPayload);
        if (lStr.length < 95000) CacheService.getScriptCache().put('WOTAN_LEAGUE_DATA_V1', lStr, 180);
      } catch (eLgPut) {}
      return jsonResponse(lPayload);
    }

    if (action === 'crews') {
      var cEvent = String(params.event || 'league2027').trim();
      var cKey = 'WOTAN_CREWS_V1_' + cEvent.replace(/[^a-z0-9_]/gi, '').slice(0, 24);
      try {
        var cachedCrews = CacheService.getScriptCache().get(cKey);
        if (cachedCrews) return ContentService.createTextOutput(cachedCrews).setMimeType(ContentService.MimeType.JSON);
      } catch (eCr) {}
      var cPayload = { ok:true, crews:getCrewList_(getVaultSpreadsheetFast_(), cEvent) };
      try {
        var cStr = JSON.stringify(cPayload);
        if (cStr.length < 95000) CacheService.getScriptCache().put(cKey, cStr, 180);
      } catch (eCrPut) {}
      return jsonResponse(cPayload);
    }

    if (action === 'infamousBook') {
      var bBook = String(params.book || 'all').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'all';
      var bKey = 'WOTAN_INFAMOUS_V1_' + bBook.slice(0, 24);
      try {
        var cachedBook = CacheService.getScriptCache().get(bKey);
        if (cachedBook) return ContentService.createTextOutput(cachedBook).setMimeType(ContentService.MimeType.JSON);
      } catch (eBk) {}
      var bPayload = getInfamousBooksPayload(getVaultSpreadsheetFast_(), bBook);
      try {
        var bStr = JSON.stringify(bPayload);
        if (bStr.length < 95000) CacheService.getScriptCache().put(bKey, bStr, 180);
      } catch (eBkPut) {}
      return jsonResponse(bPayload);
    }

    if (action === 'dvdsConfig') {
      try {
        var cachedDvds = CacheService.getScriptCache().get('WOTAN_DVDS_CFG_V1');
        if (cachedDvds) return ContentService.createTextOutput(cachedDvds).setMimeType(ContentService.MimeType.JSON);
      } catch (eDv) {}
      var dPayload = getDvdsConfig_(getVaultSpreadsheetFast_());
      try {
        var dStr = JSON.stringify(dPayload);
        if (dStr.length < 95000) CacheService.getScriptCache().put('WOTAN_DVDS_CFG_V1', dStr, 300);
      } catch (eDvPut) {}
      return jsonResponse(dPayload);
    }

    if (action === 'adminBootstrap') {
      var cache = CacheService.getScriptCache();
      var bKeys = [
        'WOTAN_LEAGUE_DATA_V1',
        'WOTAN_INFAMOUS_V1_all',
        'WOTAN_CREWS_V1_league2027',
        'WOTAN_DVDS_CFG_V1',
        'WOTAN_PARALLAX_RIG_CONFIG_V1',
        'WOTAN_ENTRIES_V1_bayview_0',
        'WOTAN_ENTRIES_V1_league2027_0'
      ];
      var hits = {};
      try { hits = cache.getAll(bKeys) || {}; } catch (eGet) { hits = {}; }
      var bVault = null;
      var ensureVault = function () { if (!bVault) bVault = getVaultSpreadsheetFast_(); return bVault; };
      var putIfFits = function (k, obj, ttl) {
        try {
          var s = JSON.stringify(obj);
          if (s.length < 95000) cache.put(k, s, ttl);
          return s;
        } catch (eP) { return JSON.stringify(obj); }
      };
      var parseOr = function (raw, buildFn) {
        if (raw) { try { return JSON.parse(raw); } catch (e) {} }
        return buildFn();
      };
      var leagueRaw = hits.WOTAN_LEAGUE_DATA_V1 || putIfFits('WOTAN_LEAGUE_DATA_V1', (function () {
        var v = ensureVault(); var lp = getLeagueDataPayload(v); lp.leagueSeason = getEventCurrentSeason_(v, 'league2027'); return lp;
      })(), 180);
      var bookRaw = hits.WOTAN_INFAMOUS_V1_all || putIfFits('WOTAN_INFAMOUS_V1_all', getInfamousBooksPayload(ensureVault(), 'all'), 180);
      var crewsRaw = hits.WOTAN_CREWS_V1_league2027 || putIfFits('WOTAN_CREWS_V1_league2027', { ok: true, crews: getCrewList_(ensureVault(), 'league2027') }, 180);
      var dvdsRaw = hits.WOTAN_DVDS_CFG_V1 || putIfFits('WOTAN_DVDS_CFG_V1', getDvdsConfig_(ensureVault()), 300);
      var rigRaw = hits.WOTAN_PARALLAX_RIG_CONFIG_V1 || (function () {
        var r = getParallaxRigConfig(ensureVault());
        putIfFits('WOTAN_PARALLAX_RIG_CONFIG_V1', r, 21600);
        return JSON.stringify(r);
      })();
      var bvRaw = hits.WOTAN_ENTRIES_V1_bayview_0 || JSON.stringify(getEntriesPayload('bayview', 0));
      var lgRaw = hits.WOTAN_ENTRIES_V1_league2027_0 || JSON.stringify(getEntriesPayload('league2027', 0));
      var outJson = '{"ok":true'
        + ',"leagueData":' + leagueRaw
        + ',"infamousBook":' + bookRaw
        + ',"crews":' + crewsRaw
        + ',"dvdsConfig":' + dvdsRaw
        + ',"parallaxRig":{"ok":true,"parallaxRig":' + rigRaw + '}'
        + ',"bayview":' + bvRaw
        + ',"league2027":' + lgRaw
        + (function () {
          var st = String(params.session || '').trim();
          if (!st) return '';
          try {
            var sv = ensureVault();
            var su = resolveSession(sv, st);
            if (!su || !isAdminUser(su)) return '';
            var sgRaw = hits.WOTAN_SUGGESTIONS_V1 || cache.get('WOTAN_SUGGESTIONS_V1');
            if (!sgRaw) {
              var sSh = sv.getSheetByName('Suggestions');
              var sRows = (sSh && sSh.getLastRow() >= 2) ? sSh.getRange(2, 1, sSh.getLastRow() - 1, 5).getDisplayValues() : [];
              var sList = sRows.map(function (r) { return { id: String(r[0] || ''), nickname: String(r[1] || ''), email: String(r[2] || ''), text: String(r[3] || ''), createdAt: String(r[4] || '') }; }).reverse();
              sgRaw = putIfFits('WOTAN_SUGGESTIONS_V1', { ok: true, suggestions: sList }, 120);
            }
            return ',"suggestions":' + sgRaw;
          } catch (eSg) { return ''; }
        })()
        + '}';
      return ContentService.createTextOutput(outJson).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'driverProfiles') {
      try {
        var cachedProfs = CacheService.getScriptCache().get('WOTAN_DRIVER_PROFILES_V1');
        if (cachedProfs) return ContentService.createTextOutput(cachedProfs).setMimeType(ContentService.MimeType.JSON);
      } catch (e) {}
      return jsonResponse(getAllDriverProfilesPayload(getVaultSpreadsheet()));
    }

    if (action === 'playerCars') {
      return handleGetPlayerCars_(params);
    }

    if (action === 'battleCardsData') {
      return jsonResponse(handleGetBattleCardsData_(params));
    }

    if (action === 'deadInviteData') {
      return jsonResponse(handleGetDeadInviteData_(params));
    }

    if (action === 'discordRegistrationList') {
      var requestedEvent = String(params.event || '').trim().toLowerCase();
      var listEventKeys;
      if (requestedEvent === 'global') {
        listEventKeys = ['bayview', 'mw', 'league2027'];
      } else if (requestedEvent === 'rockport') {
        listEventKeys = ['mw'];
      } else if (requestedEvent === 'khandestine' || requestedEvent === 'khandestine_league') {
        listEventKeys = ['league2027'];
      } else if (SHEETS_CONFIG[requestedEvent]) {
        listEventKeys = [requestedEvent];
      } else {
        return jsonResponse({ ok: false, error: 'Unknown registration list: ' + (requestedEvent || '(empty)') });
      }

      var registrationLists = [];
      for (var listIndex = 0; listIndex < listEventKeys.length; listIndex++) {
        var listPayload = getEntriesPayload(listEventKeys[listIndex], Number(params.season || 0));
        if (!listPayload || !listPayload.ok) {
          return jsonResponse({ ok: false, error: listPayload && listPayload.error ? listPayload.error : 'Could not load registration list.' });
        }
        registrationLists.push({
          event: listPayload.event,
          eventName: listPayload.eventName,
          season: listPayload.selectedSeason,
          totalDrivers: listPayload.totalDrivers,
          entries: listPayload.entries.map(function (entry) {
            return {
              nickname: entry.nickname,
              nationality: entry.nationality,
              primaryCar: entry.primaryCar,
              backupCar: entry.backupCar,
              discord: entry.discord,
              bestUtc: entry.bestUtc,
              typeReg: entry.typeReg
            };
          })
        });
      }
      return jsonResponse({ ok: true, lists: registrationLists });
    }

    var eventKey = String(params.event || 'bayview').trim();
    var reqSeasonParam = Number(params.season || 0);
    var reqSeasonNorm = (reqSeasonParam && reqSeasonParam >= 1) ? Math.floor(reqSeasonParam) : 0;
    try {
      var cachedEventRaw = CacheService.getScriptCache().get('WOTAN_ENTRIES_V1_' + eventKey.toLowerCase() + '_' + reqSeasonNorm);
      if (cachedEventRaw) return ContentService.createTextOutput(cachedEventRaw).setMimeType(ContentService.MimeType.JSON);
    } catch (eEvRaw) {}
    return jsonResponse(getEntriesPayload(eventKey, reqSeasonParam));
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function handleGoogleLoginPost(data) {
  var idToken = String(data.idToken || '').trim();
  if (!idToken) {
    return jsonResponse({ ok: false, error: 'Missing Google ID token.' });
  }
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  var info = JSON.parse(res.getContentText() || '{}');
  if (!info || !info.email || info.email_verified === 'false') {
    return jsonResponse({ ok: false, error: 'Invalid or unverified Google token.' });
  }
  var expectedAud = getScriptProp('GOOGLE_CLIENT_ID', '');
  if (expectedAud && info.aud !== expectedAud) {
    return jsonResponse({ ok: false, error: 'Google token audience mismatch.' });
  }

  var vault = getVaultSpreadsheet();
  var user = upsertOAuthUser(vault, info.email, 'google', info.sub || '', info.picture || '');
  var excommGoogleBlock = excommBlockForUser_(user);
  if (excommGoogleBlock) return excommGoogleBlock;
  var sessionToken = createSessionToken(vault, user.email, 'google');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function computeSha256Hex(input) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input || ''), Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < raw.length; i++) {
    var b = raw[i];
    if (b < 0) b += 256;
    var h = b.toString(16);
    if (h.length === 1) h = '0' + h;
    hex += h;
  }
  return hex;
}

function hashPassword(password) {
  var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  var acc = salt + ':' + String(password || '');
  for (var i = 0; i < 200; i++) {
    acc = computeSha256Hex(salt + ':' + acc);
  }
  return 'v2:' + salt + ':' + acc;
}

function verifyPassword(stored, password) {
  var raw = String(stored || '');
  if (raw.indexOf('v2:') === 0) {
    var p2 = raw.split(':');
    if (p2.length !== 3) return false;
    var salt = p2[1];
    var acc = salt + ':' + String(password || '');
    for (var i = 0; i < 200; i++) {
      acc = computeSha256Hex(salt + ':' + acc);
    }
    return acc === p2[2];
  }
  var parts = raw.split(':');
  if (parts.length !== 2) return false;
  return computeSha256Hex(parts[0] + ':' + String(password || '')) === parts[1];
}

function ensureUserPasswordHashColumn_(sh) {
  var lastCol = Math.max(1, sh.getLastColumn());
  var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i] || '').trim().toLowerCase() === 'passwordhash') return i + 1;
  }
  sh.getRange(1, lastCol + 1).setValue('PasswordHash');
  return lastCol + 1;
}

function playerExistsInRaceTrackerCache_(targetLower) {
  try {
    var cache = CacheService.getScriptCache();
    var metaRaw = cache.get('rt_driver_names_v1_meta');
    var namesMap = null;
    if (metaRaw) {
      var meta = JSON.parse(metaRaw);
      var chunks = [];
      for (var c = 0; c < Number(meta.chunks || 0); c++) {
        var part = cache.get('rt_driver_names_v1_' + c);
        if (part === null) { chunks = null; break; }
        chunks.push(part);
      }
      if (chunks) {
        namesMap = chunks.join('\n');
      }
    }
    if (namesMap === null) {
      var rtRes = UrlFetchApp.fetch('https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/drivers/index.json', { muteHttpExceptions: true });
      if (rtRes.getResponseCode() >= 200 && rtRes.getResponseCode() < 300) {
        var idx = JSON.parse(rtRes.getContentText());
        var list = Array.isArray(idx.drivers) ? idx.drivers : [];
        var normalized = [];
        for (var d = 0; d < list.length; d++) {
          var nm = String((list[d] && list[d].nickname) || '').trim().toLowerCase();
          if (nm) normalized.push(nm);
        }
        namesMap = '\n' + normalized.join('\n') + '\n';
        var chunkSize = 80000;
        var count = Math.ceil(namesMap.length / chunkSize);
        if (count <= 8) {
          var entries = {};
          for (var k = 0; k < count; k++) {
            entries['rt_driver_names_v1_' + k] = namesMap.slice(k * chunkSize, (k + 1) * chunkSize);
          }
          entries['rt_driver_names_v1_meta'] = JSON.stringify({ chunks: count });
          cache.putAll(entries, 600);
        }
      }
    }
    if (namesMap && namesMap.indexOf('\n' + targetLower + '\n') !== -1) return true;
  } catch (err) {
    console.warn('RACE_TRACKER drivers lookup failed during claim:', err && err.message ? err.message : err);
  }
  return false;
}

function playerExistsInRegistrationRoster_(nickname) {
  var target = String(nickname || '').trim().toLowerCase();
  if (!target) return false;
  var vault = getVaultSpreadsheet();
  var users = vault.getSheetByName('Users');
  if (users && users.getLastRow() >= 2) {
    var accounts = users.getRange(2, 4, users.getLastRow() - 1, 1).getDisplayValues();
    for (var u = 0; u < accounts.length; u++) {
      if (String(accounts[u][0] || '').trim().toLowerCase() === target) return true;
    }
  }
  try {
    var cache = CacheService.getScriptCache();
    var cachedPlayers = cache.get('bayview_archive_player_names_v1');
    var playerNames = cachedPlayers ? JSON.parse(cachedPlayers) : null;
    if (!playerNames) {
      var response = UrlFetchApp.fetch('https://www.wotanrace.org/data/bayview_archive.json', { muteHttpExceptions: true });
      if (response.getResponseCode() >= 200 && response.getResponseCode() < 300) {
        var archive = JSON.parse(response.getContentText());
        playerNames = Array.isArray(archive.d) ? archive.d.map(function (name) { return String(name || '').trim().toLowerCase(); }) : [];
        cache.put('bayview_archive_player_names_v1', JSON.stringify(playerNames), 600);
      }
    }
    if (playerNames && playerNames.indexOf(target) !== -1) return true;
  } catch (err) {
    console.warn('Bayview player archive lookup failed during claim:', err && err.message ? err.message : err);
  }
  if (playerExistsInRaceTrackerCache_(target)) return true;
  var vault = getVaultSpreadsheet();
  for (var eventKey in SHEETS_CONFIG) {
    var eventSs = getEventSpreadsheet(eventKey);
    var current = getEventCurrentSeason_(vault, eventKey);
    var seasons = getEventAvailableSeasons_(eventSs, current);
    for (var s = 0; s < seasons.length; s++) {
      var sh = eventSs.getSheetByName(getEventSeasonTabName_(seasons[s]));
      if (!sh || sh.getLastRow() < 7) continue;
      var names = sh.getRange(7, 2, sh.getLastRow() - 6, 1).getDisplayValues();
      for (var i = 0; i < names.length; i++) {
        if (String(names[i][0] || '').trim().toLowerCase() === target) return true;
      }
    }
  }
  return false;
}

function findUserByNicknameForClaim_(vault, nickname) {
  var target = String(nickname || '').trim().toLowerCase();
  var sh = vault.getSheetByName('Users');
  var last = sh.getLastRow();
  if (last < 2) return { user: null, conflict: false };
  var rows = sh.getRange(2, 1, last - 1, 8).getDisplayValues();
  var found = null;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][3] || '').trim().toLowerCase() !== target) continue;
    if (found) return { user: null, conflict: true };
    found = { rowNum: i + 2, email: String(rows[i][0] || '').trim().toLowerCase(), provider: String(rows[i][1] || '').trim(), externalId: String(rows[i][2] || '').trim(), nickname: String(rows[i][3] || '').trim(), avatarUrl: String(rows[i][4] || '').trim(), createdAt: String(rows[i][5] || '').trim(), updatedAt: String(rows[i][6] || '').trim(), passwordHash: String(rows[i][7] || '').trim() };
  }
  return { user: found, conflict: false };
}

function handleGeneratePlayerClaimCode_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var nickname = String(data.nickname || '').trim().slice(0, 60);
  if (nickname.length < 2) return jsonResponse({ ok: false, error: 'Enter a valid player nickname.' });
  return issuePlayerClaimCode_(vault, nickname, guard.user.email);
}

function issuePlayerClaimCode_(vault, nickname, issuer, options) {
  var excommClaimBlock = excommBlockForNickname_(nickname);
  if (excommClaimBlock) return excommClaimBlock;
  var opts = options && typeof options === 'object' ? options : {};
  var isSelfService = opts.selfService === true;
  if (nickname.length < 2) return jsonResponse({ ok: false, error: 'Enter a valid player nickname.' });
  if (!checkRateLimit_('player_claim_code_' + nickname.toLowerCase(), 3, 600)) return jsonResponse({ ok: false, error: 'Code generation limit reached. Try again later.' });
  if (!playerExistsInRegistrationRoster_(nickname)) return jsonResponse({ ok: false, error: 'This nickname is not present in a player registration roster.' });
  var sh = vault.getSheetByName('PlayerClaimCodes');
  var last = sh.getLastRow();
  var rows = last >= 2 ? sh.getRange(2, 1, last - 1, 7).getDisplayValues() : [];
  if (isSelfService) {
    var weekMs = 7 * 24 * 60 * 60 * 1000;
    var selfIssuer = 'DiscordSelf:' + String(opts.discordUserId || '').trim();
    var nickLower = nickname.toLowerCase();
    var latestSelfMs = 0;
    for (var j = 0; j < rows.length; j++) {
      var rowNick = String(rows[j][1] || '').trim().toLowerCase();
      var rowIssuer = String(rows[j][2] || '').trim();
      if (rowIssuer.indexOf('DiscordSelf:') !== 0) continue;
      if (rowNick !== nickLower && rowIssuer !== selfIssuer) continue;
      var createdMs = Date.parse(String(rows[j][5] || '').trim());
      if (isFinite(createdMs) && createdMs > latestSelfMs) latestSelfMs = createdMs;
    }
    var nowMs = Date.now();
    if (latestSelfMs > 0 && (nowMs - latestSelfMs) < weekMs && !gameTagBugState_(vault, nickname, opts.discordUserId)) {
      var nextMs = latestSelfMs + weekMs;
      var nextIso = new Date(nextMs).toISOString();
      var remainingMs = nextMs - nowMs;
      var remDays = Math.floor(remainingMs / 86400000);
      var remHours = Math.floor((remainingMs % 86400000) / 3600000);
      var remMins = Math.max(1, Math.ceil((remainingMs % 3600000) / 60000));
      var waitLabel = remDays > 0 ? (remDays + 'd ' + remHours + 'h') : (remHours > 0 ? (remHours + 'h ' + remMins + 'm') : (remMins + 'm'));
      return jsonResponse({
        ok: false,
        weeklyLimited: true,
        nextAllowedAt: nextIso,
        retryAfterMs: remainingMs,
        error: 'Weekly limit reached: only 1 self-service token per 7 days. Next reset available in ' + waitLabel + ' (' + nextIso.slice(0, 16).replace('T', ' ') + ' UTC) or ask an Admin.'
      });
    }
  }
  for (var i = 0; i < rows.length; i++) if (String(rows[i][1] || '').trim().toLowerCase() === nickname.toLowerCase() && String(rows[i][4] || '') === 'ACTIVE') sh.getRange(i + 2, 5).setValue('REVOKED');
  var code = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toUpperCase();
  sh.appendRow([computeSha256Hex(code), nickname, String(issuer || 'admin'), '0', 'ACTIVE', nowIso(), '']);
  return jsonResponse({ ok: true, nickname: nickname, code: code, expiresAt: null, oneTime: true, selfService: isSelfService });
}

function handleDiscordGeneratePlayerClaimCode_(requestData) {
  var props = PropertiesService.getScriptProperties();
  var hmacSecret = String(props.getProperty('DISCORD_BOT_TOKEN') || '').trim();
  var payloadRaw = String(requestData.payload || '');
  var providedSignature = String(requestData.signature || '').toLowerCase();
  if (!hmacSecret || !payloadRaw || !/^[a-f0-9]{64}$/.test(providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid Discord reset request.' });
  }
  var payloadBytes = Utilities.newBlob(payloadRaw, 'text/plain').getBytes();
  var secretBytes = Utilities.newBlob(hmacSecret, 'text/plain').getBytes();
  var expectedSignature = bytesToHex_(Utilities.computeHmacSha256Signature(payloadBytes, secretBytes));
  if (!constantTimeStringEquals_(expectedSignature, providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid Discord reset signature.' });
  }
  var payload;
  try { payload = JSON.parse(payloadRaw); } catch (err) { return jsonResponse({ ok: false, error: 'Invalid Discord reset payload.' }); }
  var issuedAt = Number(payload.issuedAt || 0);
  var nonce = String(payload.nonce || '').trim();
  var discordUserId = String(payload.discordUserId || '').trim();
  var nickname = String(payload.nickname || '').trim().slice(0, 60);
  var isSelfService = payload.action === 'reset_my_password';
  if ((payload.action !== 'reset_password' && !isSelfService) || !/^\d{17,20}$/.test(discordUserId) || nickname.length < 2 || !/^\d{13}$/.test(String(payload.issuedAt || '')) || Math.abs(Date.now() - issuedAt) > 120000 || !/^[a-f0-9-]{32,36}$/i.test(nonce)) {
    return jsonResponse({ ok: false, error: 'Expired or invalid Discord reset request.' });
  }
  var cache = CacheService.getScriptCache();
  var nonceKey = 'discord_reset_nonce_' + nonce;
  if (cache.get(nonceKey)) return jsonResponse({ ok: false, error: 'This Discord reset request was already used.' });
  cache.put(nonceKey, '1', 300);
  var vault = getVaultSpreadsheet();
  if (isSelfService) {
    return issuePlayerClaimCode_(vault, nickname, 'DiscordSelf:' + discordUserId, { selfService: true, discordUserId: discordUserId });
  }
  return issuePlayerClaimCode_(vault, nickname, 'Discord:' + discordUserId, { selfService: false });
}

function handleManualGeneratePlayerClaimCode_(requestData) {
  var accessToken = String(requestData.googleAccessToken || '').trim();
  var nickname = String(requestData.nickname || '').trim().slice(0, 60);
  if (!accessToken || nickname.length < 2) {
    return jsonResponse({ ok: false, error: 'Google sign-in and a valid player nickname are required.' });
  }
  var identityResponse;
  try {
    identityResponse = UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      method: 'get',
      headers: { Authorization: 'Bearer ' + accessToken, Accept: 'application/json' },
      muteHttpExceptions: true
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Could not verify the Google account.' });
  }
  if (identityResponse.getResponseCode() !== 200) {
    return jsonResponse({ ok: false, error: 'Google sign-in expired or is invalid. Refresh clasp login.' });
  }
  var identity;
  try { identity = JSON.parse(identityResponse.getContentText()); } catch (err) {
    return jsonResponse({ ok: false, error: 'Google returned an invalid identity response.' });
  }
  var email = String(identity.email || '').trim().toLowerCase();
  if (identity.email_verified !== true || email !== 'wotanrace@gmail.com') {
    return jsonResponse({ ok: false, error: 'This Google account is not authorized to generate player codes.' });
  }
  return issuePlayerClaimCode_(getVaultSpreadsheet(), nickname, 'Google:' + email);
}

function revokeUserSessions_(vault, email) {
  var sh = vault.getSheetByName('Sessions');
  var last = sh.getLastRow();
  var target = String(email || '').trim().toLowerCase();
  if (!target || last < 2) return;
  var rows = sh.getRange(2, 2, last - 1, 1).getDisplayValues();
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0] || '').trim().toLowerCase() === target) sh.getRange(i + 2, 4).setValue(String(Date.now() - 1));
}

/* MIGRATION 2026-12-29 (Kireee): move the password hash the player already
   set on the synthetic bug-duplicate account onto the real account, rename
   the real account to the GameTag nickname, delete the duplicate, and
   REBIND the duplicate account's active sessions to the real account email.
   The sessionToken already cached in the player's browser stays valid and
   now resolves to the correct account: no re-login needed. Old sessions of
   the real account are revoked first so only the rebound ones survive.
   Admin-only, exact bug state only, conflict aborts untouched. */
function rebindUserSessions_(vault, fromEmail, toEmail) {
  var sh = vault.getSheetByName('Sessions');
  var last = sh.getLastRow();
  var from = String(fromEmail || '').trim().toLowerCase();
  var to = String(toEmail || '').trim().toLowerCase();
  if (!from || !to || last < 2) return 0;
  var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
  var rebound = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][1] || '').trim().toLowerCase() !== from) continue;
    var exp = Number(rows[i][3] || '0');
    if (exp && Date.now() > exp) continue;
    sh.getRange(i + 2, 2).setValue(to);
    rebound++;
  }
  return rebound;
}

function handleAdminMigrateBugDuplicatePassword_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var nickname = String(data.nickname || '').trim().slice(0, 60);
  var discordId = String(data.discordId || '').trim();
  if (!nickname || !/^\d{17,20}$/.test(discordId)) return jsonResponse({ ok: false, error: 'nickname and discordId required.' });
  var dupFound = findUserByNicknameForClaim_(vault, nickname);
  if (dupFound.conflict || !dupFound.user) return jsonResponse({ ok: false, error: 'GameTag account not found or conflict.' });
  var dup = dupFound.user;
  var isSynthetic = String(dup.provider || '') === 'player_claim' &&
    /@player\.wotanrace\.org$/.test(String(dup.email || '').toLowerCase());
  if (!isSynthetic || !dup.passwordHash) return jsonResponse({ ok: false, error: 'Not the bug duplicate state. Nothing changed.' });
  var dp = vault.getSheetByName('DriverProfiles');
  var profiles = dp.getRange(2, 1, dp.getLastRow() - 1, 12).getDisplayValues();
  var aliasNicknames = [], aliasProfileRows = [];
  for (var i = 0; i < profiles.length; i++) {
    if (String(profiles[i][8] || '').trim() !== discordId) continue;
    var alias = String(profiles[i][1] || '').trim();
    if (alias && alias.toLowerCase() !== nickname.toLowerCase()) { aliasNicknames.push(alias); aliasProfileRows.push(i + 2); }
  }
  var realAccounts = [];
  for (var a = 0; a < aliasNicknames.length; a++) {
    var f = findUserByNicknameForClaim_(vault, aliasNicknames[a]);
    if (f.conflict) return jsonResponse({ ok: false, error: 'Alias conflict. Nothing changed.' });
    if (f.user && !/@player\.wotanrace\.org$/.test(String(f.user.email || '').toLowerCase())) {
      var seen = false;
      for (var r = 0; r < realAccounts.length; r++) if (realAccounts[r].email === f.user.email) seen = true;
      if (!seen) realAccounts.push(f.user);
    }
  }
  if (realAccounts.length !== 1) return jsonResponse({ ok: false, error: 'Expected exactly 1 real alias account. Nothing changed.' });
  var users = vault.getSheetByName('Users');
  var passwordColumn = ensureUserPasswordHashColumn_(users);
  var real = realAccounts[0];
  var ts = nowIso();
  revokeUserSessions_(vault, real.email);
  var rebound = rebindUserSessions_(vault, dup.email, real.email);
  users.getRange(real.rowNum, passwordColumn).setValue(dup.passwordHash);
  users.getRange(real.rowNum, 4).setValue(nickname);
  users.getRange(real.rowNum, 7).setValue(ts);
  users.deleteRow(dup.rowNum);
  aliasProfileRows.sort(function (x, y) { return y - x; });
  for (var p = 0; p < aliasProfileRows.length; p++) dp.deleteRow(aliasProfileRows[p]);
  return jsonResponse({ ok: true, migrated: true, nickname: nickname, aliasRemoved: aliasNicknames, sessionsRebound: rebound });
}

/* BUGFIX 2026-12-29 (Kire/Kireee): identity is the in-game nickname from the
   Discord GameTag role, NEVER the Discord username. Discord only proves
   possession (the signed token issuer). If the player already has a site
   account under another nickname linked to that same Discord account in
   DriverProfiles, redeeming a GameTag token must recover THAT account and
   rename it to the GameTag nickname -- it must not silently create a new
   synthetic account. A synthetic duplicate created by the old bug is removed
   only when the real account is found this way. */
function claimAccountForGameTag_(vault, nickname, issuer) {
  var found = findUserByNicknameForClaim_(vault, nickname);
  if (found.conflict) return found;
  var user = found.user;
  var isSynthetic = Boolean(user && String(user.provider || '') === 'player_claim' &&
    /@player\.wotanrace\.org$/.test(String(user.email || '').toLowerCase()));
  if (user && !isSynthetic) return { user: user, conflict: false };
  var discordId = String(issuer || '').replace(/^DiscordSelf:/, '').replace(/^Discord:/, '').trim();
  if (!/^\d{17,20}$/.test(discordId)) return { user: user, conflict: false };
  var dp = vault.getSheetByName('DriverProfiles');
  if (!dp || dp.getLastRow() < 2) return { user: user, conflict: false };
  var profiles = dp.getRange(2, 1, dp.getLastRow() - 1, 12).getDisplayValues();
  var aliasNicknames = [];
  for (var i = 0; i < profiles.length; i++) {
    if (String(profiles[i][8] || '').trim() !== discordId) continue;
    var alias = String(profiles[i][1] || '').trim();
    if (alias && alias.toLowerCase() !== nickname.toLowerCase()) aliasNicknames.push(alias);
  }
  var realAccounts = [];
  for (var a = 0; a < aliasNicknames.length; a++) {
    var aliasFound = findUserByNicknameForClaim_(vault, aliasNicknames[a]);
    if (aliasFound.conflict) return { user: null, conflict: true };
    if (aliasFound.user && !/@player\.wotanrace\.org$/.test(String(aliasFound.user.email || '').toLowerCase())) {
      var seen = false;
      for (var r = 0; r < realAccounts.length; r++) if (realAccounts[r].email === aliasFound.user.email) seen = true;
      if (!seen) realAccounts.push(aliasFound.user);
    }
  }
  if (realAccounts.length > 1) return { user: null, conflict: true };
  if (realAccounts.length === 1) {
    var users = vault.getSheetByName('Users');
    var real = realAccounts[0];
    if (user && isSynthetic) {
      revokeUserSessions_(vault, user.email);
      users.deleteRow(user.rowNum);
      if (real.rowNum > user.rowNum) real.rowNum -= 1;
    }
    users.getRange(real.rowNum, 4).setValue(nickname);
    real.nickname = nickname;
    return { user: real, conflict: false, recoveredAlias: true };
  }
  return { user: user, conflict: false };
}

/* True only in the exact bug state above (synthetic GameTag duplicate plus a
   real alias account for the same Discord possession proof). Used to let the
   affected player generate the replacement token without weakening the
   general 1-per-week self-service limit. Read-only. */
function gameTagBugState_(vault, nickname, discordId) {
  var found = findUserByNicknameForClaim_(vault, nickname);
  if (!found.user || String(found.user.provider || '') !== 'player_claim' ||
      !/@player\.wotanrace\.org$/.test(String(found.user.email || '').toLowerCase())) return false;
  var dp = vault.getSheetByName('DriverProfiles');
  if (!dp || dp.getLastRow() < 2) return false;
  var profiles = dp.getRange(2, 1, dp.getLastRow() - 1, 12).getDisplayValues();
  for (var i = 0; i < profiles.length; i++) {
    if (String(profiles[i][8] || '').trim() !== String(discordId || '').trim()) continue;
    var alias = String(profiles[i][1] || '').trim();
    if (!alias || alias.toLowerCase() === nickname.toLowerCase()) continue;
    var aliasFound = findUserByNicknameForClaim_(vault, alias);
    if (aliasFound.user && !/@player\.wotanrace\.org$/.test(String(aliasFound.user.email || '').toLowerCase())) return true;
  }
  return false;
}

function handleRedeemPlayerClaimCode_(data) {
  var nickname = String(data.nickname || '').trim().slice(0, 60);
  var code = String(data.code || '').replace(/\s+/g, '').toUpperCase().slice(0, 80);
  var password = String(data.password || '');
  if (nickname.length < 2 || !code || password.length < 8) return jsonResponse({ ok: false, error: 'Enter nickname, claim code, and a password with at least 8 characters.' });
  if (!checkRateLimit_('player_claim_redeem_' + nickname.toLowerCase(), 6, 600)) return jsonResponse({ ok: false, error: 'Too many claim attempts. Wait 10 minutes and try again.' });
  if (!playerExistsInRegistrationRoster_(nickname)) return jsonResponse({ ok: false, error: 'This nickname is not present in a player registration roster.' });
  var vault = getVaultSpreadsheet();
  var codes = vault.getSheetByName('PlayerClaimCodes');
  var last = codes.getLastRow();
  if (last < 2) return jsonResponse({ ok: false, error: 'Invalid or expired claim code.' });
  var rows = codes.getRange(2, 1, last - 1, 7).getDisplayValues();
  var hash = computeSha256Hex(code);
  var matchedRow = -1;
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '') !== hash || String(rows[i][1] || '').trim().toLowerCase() !== nickname.toLowerCase()) continue;
    var expiresAt = Number(rows[i][3] || 0);
    if (String(rows[i][4] || '') !== 'ACTIVE' || (expiresAt > 0 && expiresAt < Date.now())) break;
    matchedRow = i + 2; break;
  }
  if (matchedRow < 0) return jsonResponse({ ok: false, error: 'Invalid or expired claim code.' });
  var users = vault.getSheetByName('Users');
  var passwordColumn = ensureUserPasswordHashColumn_(users);
  var found = claimAccountForGameTag_(vault, nickname, rows[matchedRow - 2][2]);
  if (found.conflict) return jsonResponse({ ok: false, error: 'This nickname is linked to multiple accounts. Contact the site admin.' });
  var user = found.user;
  var ts = nowIso();
  if (user) {
    revokeUserSessions_(vault, user.email);
    var passwordHash = hashPassword(password);
    users.getRange(user.rowNum, passwordColumn).setValue(passwordHash);
    users.getRange(user.rowNum, 7).setValue(ts);
    user.passwordHash = passwordHash;
  } else {
    var syntheticEmail = 'player-' + computeSha256Hex(nickname.toLowerCase()).slice(0, 32) + '@player.wotanrace.org';
    var passwordHash = hashPassword(password);
    users.appendRow([syntheticEmail, 'player_claim', '', nickname, '', ts, ts, passwordHash]);
    user = findUserRow(vault, syntheticEmail);
  }
  codes.getRange(matchedRow, 5).setValue('USED');
  codes.getRange(matchedRow, 7).setValue(ts);
  var token = createSessionToken(vault, user.email, user.provider || 'player_claim');
  return jsonResponse({ ok: true, sessionToken: token, user: buildUserPayload(vault, user) });
}

function handleVerifyPlayerClaimCodeForLogin_(data) {
  var nickname = String(data.nickname || '').trim().slice(0, 60);
  var code = String(data.code || '').replace(/\s+/g, '').toUpperCase().slice(0, 80);
  if (nickname.length < 2 || !/^[A-F0-9]{12,80}$/.test(code)) {
    return jsonResponse({ ok: false, error: 'Enter the exact nickname and complete code from Discord.' });
  }
  if (!checkRateLimit_('player_claim_verify_' + nickname.toLowerCase(), 8, 600)) {
    return jsonResponse({ ok: false, error: 'Too many code attempts. Wait 10 minutes and try again.' });
  }
  var vault = getVaultSpreadsheet();
  if (!playerExistsInRegistrationRoster_(nickname)) {
    return jsonResponse({ ok: false, error: 'This nickname is not present in a player registration roster.' });
  }
  var codes = vault.getSheetByName('PlayerClaimCodes');
  if (!codes || codes.getLastRow() < 2) return jsonResponse({ ok: false, error: 'Invalid or expired claim code.' });
  var rows = codes.getRange(2, 1, codes.getLastRow() - 1, 7).getDisplayValues();
  var codeHash = computeSha256Hex(code);
  var matchedRow = 0;
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '') !== codeHash || String(rows[i][1] || '').trim().toLowerCase() !== nickname.toLowerCase()) continue;
    var expiresAt = Number(rows[i][3] || 0);
    if (String(rows[i][4] || '') !== 'ACTIVE' || (expiresAt > 0 && expiresAt < Date.now())) break;
    matchedRow = i + 2;
    break;
  }
  if (!matchedRow) return jsonResponse({ ok: false, error: 'Nickname and code do not match, or this code was already used.' });
  var ticket = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('player_claim_login_' + computeSha256Hex(ticket), JSON.stringify({ nickname: String(rows[matchedRow - 2][1] || nickname), row: matchedRow }), 600);
  return jsonResponse({ ok: true, resetTicket: ticket, nickname: String(rows[matchedRow - 2][1] || nickname) });
}

function handleSetPlayerClaimPasswordForLogin_(data) {
  var ticket = String(data.resetTicket || '').trim();
  var password = String(data.password || '');
  if (password.length < 6 || password.length > 64) return jsonResponse({ ok: false, error: 'Password must have 6 to 64 characters.' });
  if (ticket.length < 32 || ticket.length > 128) return jsonResponse({ ok: false, error: 'The verified code expired. Enter the code again.' });
  var cache = CacheService.getScriptCache();
  var ticketKey = 'player_claim_login_' + computeSha256Hex(ticket);
  var rawClaim = cache.get(ticketKey);
  if (!rawClaim) return jsonResponse({ ok: false, error: 'The verified code expired. Enter the code again.' });
  var claim;
  try { claim = JSON.parse(rawClaim); } catch (err) { cache.remove(ticketKey); return jsonResponse({ ok: false, error: 'Invalid code verification.' }); }
  var vault = getVaultSpreadsheet();
  var codes = vault.getSheetByName('PlayerClaimCodes');
  var codeRow = Number(claim.row || 0);
  if (!codes || codeRow < 2 || String(codes.getRange(codeRow, 5).getDisplayValue() || '') !== 'ACTIVE') {
    cache.remove(ticketKey);
    return jsonResponse({ ok: false, error: 'This code was already used or revoked. Request a new code.' });
  }
  var expiresAt = Number(codes.getRange(codeRow, 4).getDisplayValue() || 0);
  if (expiresAt > 0 && expiresAt < Date.now()) {
    cache.remove(ticketKey);
    return jsonResponse({ ok: false, error: 'This code expired. Request a new code.' });
  }
  var nickname = String(claim.nickname || '').trim().slice(0, 60);
  var excommSetPassBlock = excommBlockForNickname_(nickname);
  if (excommSetPassBlock) return excommSetPassBlock;
  var found = claimAccountForGameTag_(vault, nickname, codes.getRange(codeRow, 3).getDisplayValue());
  if (found.conflict) return jsonResponse({ ok: false, error: 'This nickname is linked to multiple accounts. Contact the site admin.' });
  var users = vault.getSheetByName('Users');
  var passwordColumn = ensureUserPasswordHashColumn_(users);
  var timestamp = nowIso();
  var user = found.user;
  var passwordHash = hashPassword(password);
  if (user) {
    revokeUserSessions_(vault, user.email);
    users.getRange(user.rowNum, passwordColumn).setValue(passwordHash);
    users.getRange(user.rowNum, 7).setValue(timestamp);
  } else {
    var email = 'player-' + computeSha256Hex(nickname.toLowerCase()).slice(0, 32) + '@player.wotanrace.org';
    users.appendRow([email, 'player_claim', '', nickname, '', timestamp, timestamp, passwordHash]);
    user = findUserRow(vault, email);
  }
  codes.getRange(codeRow, 5).setValue('USED');
  codes.getRange(codeRow, 7).setValue(timestamp);
  cache.remove(ticketKey);
  var sessionToken = createSessionToken(vault, user.email, user.provider || 'player_claim');
  return jsonResponse({ ok: true, sessionToken: sessionToken, user: buildUserPayload(vault, user) });
}

function validateAndCheckNickname(vault, rawNick, ownerEmail) {
  var nick = String(rawNick || '').trim().slice(0, 30);
  if (matchExcommunicado_(nick)) {
    return { ok: false, excommunicated: true, error: 'EXCOMMUNICADO' };
  }
  if (nick.length < 2) {
    return { ok: false, error: 'Nickname must have at least 2 characters.' };
  }
  if (nick.indexOf('@') !== -1 || nick.toLowerCase() === String(ownerEmail || '').toLowerCase()) {
    return { ok: false, error: 'Nickname must be different from your email (no @ allowed).' };
  }
  var sh = vault.getSheetByName('Users');
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 4).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var em = String(rows[i][0] || '').trim().toLowerCase();
      var existingNick = String(rows[i][3] || '').trim().toLowerCase();
      if (existingNick && existingNick === nick.toLowerCase() && em !== String(ownerEmail || '').toLowerCase()) {
        return { ok: false, error: 'This nickname belongs to an existing Pilot Vault account. Sign in with that account to finish registration.' };
      }
    }
  }
  return { ok: true, nickname: nick };
}

function handleEmailRegisterPost(data) {
  var rawEmail = String(data.email || '').trim().toLowerCase().slice(0, 100);
  var regType = String(data.registrationType || '').trim().toLowerCase();
  if (regType !== 'nickname' && regType !== 'anymail') {
    regType = rawEmail ? 'anymail' : 'nickname';
  }
  var password = String(data.password || '');
  var nickname = String(data.nickname || '').trim().slice(0, 30);
  var countryName = String(data.countryName || data.nationality || '').trim().slice(0, 80);
  var countryCode = normalizeProfileCountryCode_(countryName, data.countryCode);
  var car1 = String(data.car1 || data.car || '').trim();
  var discordHandle = String(data.discordHandle || data.discord || '').trim().slice(0, 60);

  if (nickname.length < 2 || nickname.indexOf('@') !== -1) {
    return jsonResponse({ ok: false, error: 'Enter your valid in-game nickname (at least 2 chars, no @).' });
  }
  var excommRegBlock = excommBlockForNickname_(nickname);
  if (excommRegBlock) return excommRegBlock;
  var email = rawEmail;
  if (regType === 'nickname') {
    var nickSlug = nickname.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 42) || 'driver';
    var nickHash = computeSha256Hex(nickname.toLowerCase()).slice(0, 6);
    email = 'nick.' + nickSlug + '.' + nickHash + '@wotan.nick';
  } else {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ ok: false, error: 'Enter a valid email address.' });
    }
  }

  if (LIVE_API_OWNER_EMAILS.indexOf(email) !== -1) {
    return jsonResponse({ ok: false, error: 'Owner account requires Google or GitHub OAuth sign-in.' });
  }
  if (password.length < 6) {
    return jsonResponse({ ok: false, error: 'Password must have at least 6 characters.' });
  }
  if (!countryName) {
    return jsonResponse({ ok: false, error: 'Select your country / nationality.' });
  }
  if (ALLOWED_CARS.indexOf(car1) === -1) {
    return jsonResponse({ ok: false, error: 'Select a valid NFSU2 primary car.' });
  }
  var vault = getVaultSpreadsheet();
  var existing = findUserRow(vault, email);
  if (!existing && regType === 'nickname') {
    existing = findUserRowByLogin(vault, nickname);
  }
  if (existing) {
    if (existing.provider !== 'email') {
      return jsonResponse({ ok: false, error: 'This account already uses ' + String(existing.provider || 'another').toUpperCase() + ' sign-in.' });
    }
    if (existing.nickname.trim().toLowerCase() !== nickname.toLowerCase()) {
      return jsonResponse({ ok: false, error: 'This email already has an account. Use its saved nickname and password to resume registration.' });
    }
    return handleEmailLoginPost({ identifier: existing.email, email: existing.email, password: password });
  }

  if (!checkRateLimit_('reg_' + email, 5, 600)) {
    return jsonResponse({ ok: false, error: 'Too many registration attempts. Please wait a few minutes.' });
  }

  var nickCheck = validateAndCheckNickname(vault, nickname, email);
  if (!nickCheck.ok) {
    return jsonResponse({ ok: false, error: nickCheck.error });
  }

  var sh = vault.getSheetByName('Users');
  var passHash = hashPassword(password);
  var ts = nowIso();
  sh.appendRow([email, 'email', passHash, safeText(nickCheck.nickname), '', ts, ts]);
  var user = findUserRow(vault, email);

  try {
    var regCfg = getDefaultAvatarConfig();
    regCfg.countryName = countryName;
    regCfg.countryCode = countryCode || regCfg.countryCode || '';
    regCfg.car1 = car1;
    regCfg.discordHandle = discordHandle;
    var avSh = vault.getSheetByName('UserAvatars');
    if (avSh) {
      var avRows = avSh.getLastRow() >= 2 ? avSh.getRange(2, 1, avSh.getLastRow() - 1, 1).getDisplayValues() : [];
      var avTargetRow = -1;
      for (var ai = 0; ai < avRows.length; ai++) {
        if (String(avRows[ai][0] || '').trim().toLowerCase() === email) { avTargetRow = 2 + ai; break; }
      }
      var avVals = [
        email, regCfg.sex || 'male', regCfg.ethnicity || 'caucasian', regCfg.hair || 'short',
        safeText(countryName), countryCode, car1, regCfg.car2 || 'Honda Civic Si', JSON.stringify(regCfg), ts
      ];
      if (avTargetRow !== -1) avSh.getRange(avTargetRow, 1, 1, 10).setValues([avVals]);
      else avSh.appendRow(avVals);
    }
    upsertDriverProfileRow_(vault, {
      nickname: nickCheck.nickname,
      countryName: countryName,
      countryCode: countryCode,
      car1: car1,
      car2: regCfg.car2 || '',
      source: 'WEBSITE',
      email: email,
      discordHandle: discordHandle
    });
  } catch (errRegProf) {}

  var sessionToken = createSessionToken(vault, user.email, 'email');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function handleEmailLoginPost(data) {
  var identifier = String(data.identifier || data.email || data.nickname || '').trim().toLowerCase().slice(0, 100);
  var password = String(data.password || '');
  if (!identifier || !password) {
    return jsonResponse({ ok: false, error: 'Enter both your nickname/email and password.' });
  }
  if (LIVE_API_OWNER_EMAILS.indexOf(identifier) !== -1) {
    return jsonResponse({ ok: false, error: 'Owner account requires Google or GitHub OAuth sign-in.' });
  }
  if (!checkRateLimit_('login_' + identifier, 8, 600)) {
    return jsonResponse({ ok: false, error: 'Too many failed login attempts. Wait 10 minutes or use Google/GitHub OAuth.' });
  }

  var vault = getVaultSpreadsheet();
  var user = findUserRowByLogin(vault, identifier);
  var excommLoginBlock = excommBlockForUser_(user);
  if (excommLoginBlock) return excommLoginBlock;
  if (!user) {
    return jsonResponse({ ok: false, error: 'Account not found. Switch to REGISTER ACCOUNT to create one.' });
  }
  if (user.provider !== 'email' && !user.passwordHash) {
    if (user.provider === 'seed' || user.provider === 'oauth_reserved') {
      return jsonResponse({ ok: false, error: 'This account is reserved for Google/GitHub OAuth sign-in.' });
    }
    return jsonResponse({ ok: false, error: 'This account uses ' + user.provider.toUpperCase() + ' OAuth sign-in.' });
  }
  if (!verifyPassword(user.passwordHash || user.externalId, password)) {
    return jsonResponse({ ok: false, error: 'Incorrect nickname/email or password.' });
  }

  var sessionToken = createSessionToken(vault, user.email, 'email');
  return jsonResponse({
    ok: true,
    sessionToken: sessionToken,
    user: buildUserPayload(vault, user)
  });
}

function handleSetNicknamePost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, error: 'Please sign in first.' });

  var nickCheck = validateAndCheckNickname(vault, data.nickname, user.email);
  if (!nickCheck.ok) {
    return jsonResponse({ ok: false, error: nickCheck.error });
  }

  var hasProfFields = Boolean(data.requireProfileFields || data.countryName !== undefined || data.nationality !== undefined || data.car1 !== undefined || data.car !== undefined);
  var inCountry = String(data.countryName || data.nationality || '').trim().slice(0, 80);
  var inCar1 = String(data.car1 || data.car || '').trim();
  var inDiscord = String(data.discordHandle || data.discord || '').trim().slice(0, 60);

  if (data.requireProfileFields) {
    if (!inCountry) {
      return jsonResponse({ ok: false, error: 'Select your country / nationality.' });
    }
    if (ALLOWED_CARS.indexOf(inCar1) === -1) {
      return jsonResponse({ ok: false, error: 'Select a valid NFSU2 primary car.' });
    }
  }

  var sh = vault.getSheetByName('Users');
  sh.getRange(user.rowNum, 4).setValue(safeText(nickCheck.nickname));
  sh.getRange(user.rowNum, 7).setValue(nowIso());
  user.nickname = nickCheck.nickname;

  try {
    var curAv = getUserAvatarConfig(vault, user.email) || getDefaultAvatarConfig();
    var avSh = vault.getSheetByName('UserAvatars');
    var targetAvRow = -1;
    if (avSh && avSh.getLastRow() >= 2) {
      var avEmails = avSh.getRange(2, 1, avSh.getLastRow() - 1, 1).getDisplayValues();
      for (var ai = 0; ai < avEmails.length; ai++) {
        if (String(avEmails[ai][0] || '').trim().toLowerCase() === user.email) { targetAvRow = 2 + ai; break; }
      }
    }
    if (hasProfFields) {
      var nextCountry = inCountry || curAv.countryName || '';
      var nextCode = normalizeProfileCountryCode_(nextCountry, data.countryCode || curAv.countryCode || '');
      var nextCar = ALLOWED_CARS.indexOf(inCar1) !== -1 ? inCar1 : (curAv.car1 || '');
      curAv.countryName = nextCountry;
      curAv.countryCode = nextCode;
      curAv.car1 = nextCar;
      if (data.discordHandle !== undefined || data.discord !== undefined) {
        curAv.discordHandle = inDiscord;
      }
      if (avSh && nextCountry && nextCar) {
        var avVals = [
          user.email, curAv.sex || 'male', curAv.ethnicity || 'caucasian', curAv.hair || 'short',
          safeText(nextCountry), nextCode, nextCar, curAv.car2 || 'Honda Civic Si', JSON.stringify(curAv), nowIso()
        ];
        if (targetAvRow !== -1) avSh.getRange(targetAvRow, 1, 1, 10).setValues([avVals]);
        else avSh.appendRow(avVals);
      }
      if (nextCountry || nextCar) {
        upsertDriverProfileRow_(vault, {
          nickname: user.nickname,
          countryName: nextCountry,
          countryCode: nextCode,
          car1: nextCar,
          car2: curAv.car2 || '',
          source: 'WEBSITE',
          email: user.email,
          discordHandle: inDiscord || curAv.discordHandle || ''
        });
      }
    } else if (targetAvRow !== -1 && curAv) {
      upsertDriverProfileRow_(vault, {
        nickname: user.nickname,
        countryName: curAv.countryName || '',
        countryCode: curAv.countryCode || '',
        car1: curAv.car1 || '',
        car2: curAv.car2 || '',
        source: 'WEBSITE',
        email: user.email,
        discordHandle: curAv.discordHandle || ''
      });
    }
  } catch (errProf) {}

  return jsonResponse({
    ok: true,
    user: buildUserPayload(vault, user)
  });
}

function normalizeCommunityRoom_(rawRoom) {
  var room = String(rawRoom || 'general-chat').trim().toLowerCase().slice(0, 72);
  if (room === 'general-chat' || room === 'tunings' || room === 'help') return room;
  if (room.indexOf('profile:') === 0 && room.length > 8 && !/[\r\n|]/.test(room)) return room;
  return '';
}

function profileSocialCacheKey_(nickOrTarget) {
  var raw = String(nickOrTarget || '').trim().toLowerCase();
  if (raw.indexOf('driver-dislike:') === 0) raw = raw.slice('driver-dislike:'.length);
  else if (raw.indexOf('driver:') === 0) raw = raw.slice('driver:'.length);
  return 'WOTAN_PROFSOC_PUB_V2_' + computeSha256Hex(raw).slice(0, 24);
}

function clearProfileSocialCache_(nickOrTarget) {
  if (!nickOrTarget) return;
  try {
    CacheService.getScriptCache().remove(profileSocialCacheKey_(nickOrTarget));
  } catch (e) {}
}

function magazineMediaCacheKey_(mediaKey) {
  var clean = String(mediaKey || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  return 'WOTAN_MMEDIA_V1_' + computeSha256Hex(clean).slice(0, 24);
}

function clearMagazineMediaCache_(mediaKey) {
  if (!mediaKey) return;
  try {
    CacheService.getScriptCache().remove(magazineMediaCacheKey_(mediaKey));
  } catch (e) {}
}

function getProfileSocialPayload_(vault, nickname, currentUser, includeMedia) {
  var nick = String(nickname || '').trim().slice(0, 60);
  var nickLower = nick.toLowerCase();
  var target = 'driver:' + nickLower;
  var dislikeTarget = 'driver-dislike:' + nickLower;
  var viewerEmail = currentUser ? String(currentUser.email || '').toLowerCase() : '';

  var reactionLikes = 0, reactionDislikes = 0, userReaction = '';
  var prSh = vault.getSheetByName('ProfileReactions');
  if (prSh && prSh.getLastRow() >= 2) {
    var prRows = prSh.getRange(2, 1, prSh.getLastRow() - 1, 4).getDisplayValues();
    for (var i = 0; i < prRows.length; i++) {
      if (String(prRows[i][0] || '') !== target) continue;
      var reaction = String(prRows[i][3] || '').toLowerCase();
      if (reaction === 'like') reactionLikes++;
      if (reaction === 'dislike') reactionDislikes++;
      if (viewerEmail && String(prRows[i][1] || '').trim().toLowerCase() === viewerEmail) userReaction = reaction;
    }
  }

  var pageLikes = 0, pageDislikes = 0, userPageLike = false, userPageDislike = false;
  var pointsMap = {};
  var plSh = vault.getSheetByName('PageLikes');
  if (plSh && plSh.getLastRow() >= 2) {
    var plRows = plSh.getRange(2, 1, plSh.getLastRow() - 1, 2).getDisplayValues();
    for (var pl = 0; pl < plRows.length; pl++) {
      var plTarget = String(plRows[pl][0] || '').trim();
      var plEmail = String(plRows[pl][1] || '').trim().toLowerCase();
      if (plEmail) pointsMap[plEmail] = (pointsMap[plEmail] || 0) + 1;
      if (plTarget === target) {
        pageLikes++;
        if (viewerEmail && plEmail === viewerEmail) userPageLike = true;
      } else if (plTarget === dislikeTarget) {
        pageDislikes++;
        if (viewerEmail && plEmail === viewerEmail) userPageDislike = true;
      }
    }
  }

  var profilePhotoByNick = {};
  var adminPhotoRow = null;
  var adminPhotos = vault.getSheetByName('AdminProfilePhotos');
  if (adminPhotos && adminPhotos.getLastRow() >= 2) {
    var photoRows = adminPhotos.getRange(2, 1, adminPhotos.getLastRow() - 1, 9).getDisplayValues();
    for (var p = 0; p < photoRows.length; p++) {
      var pKey = String(photoRows[p][0] || '').trim().toLowerCase();
      if (!pKey) continue;
      profilePhotoByNick[pKey] = String(photoRows[p][3] || '').trim();
      if (!adminPhotoRow && pKey === nickLower) adminPhotoRow = photoRows[p];
    }
  }

  var profileUser = null;
  var usersSh = vault.getSheetByName('Users');
  if (nickLower && usersSh && usersSh.getLastRow() >= 2) {
    var uRows = usersSh.getRange(2, 1, usersSh.getLastRow() - 1, 5).getDisplayValues();
    for (var u = 0; u < uRows.length; u++) {
      var rowEmail = String(uRows[u][0] || '').trim().toLowerCase();
      var rowNick = String(uRows[u][3] || '').trim();
      if (rowEmail === nickLower || (rowNick && rowNick.toLowerCase() === nickLower)) {
        profileUser = { email: rowEmail, nickname: rowNick };
        if (rowEmail === nickLower) break;
      }
    }
  }

  var countryByEmail = {};
  var avatarConfig = null;
  var avatarSheet = vault.getSheetByName('UserAvatars');
  var profileEmail = profileUser ? profileUser.email : '';
  if (avatarSheet && avatarSheet.getLastRow() >= 2) {
    var avatarRows = avatarSheet.getRange(2, 1, avatarSheet.getLastRow() - 1, 10).getDisplayValues();
    for (var av = 0; av < avatarRows.length; av++) {
      var avEmail = String(avatarRows[av][0] || '').trim().toLowerCase();
      if (!avEmail) continue;
      countryByEmail[avEmail] = String(avatarRows[av][4] || '').trim();
      if (profileEmail && avEmail === profileEmail) avatarConfig = parseUserAvatarRow_(avatarRows[av]);
    }
  }

  var comments = [];
  var seenCommentKeys = {};
  var cSh = vault.getSheetByName('Comments');
  if (cSh && cSh.getLastRow() >= 2) {
    var cCols = Math.max(10, Math.min(12, cSh.getLastColumn() || 10));
    var cRows = cSh.getRange(2, 1, cSh.getLastRow() - 1, cCols).getDisplayValues();
    for (var cf = 0; cf < cRows.length; cf++) {
      var cfAuthor = String(cRows[cf][2] || '').trim().toLowerCase();
      var cfLikes = Number(cRows[cf][7] || '0');
      if (cfAuthor && cfLikes > 0) pointsMap[cfAuthor] = (pointsMap[cfAuthor] || 0) + cfLikes;
    }
    for (var j = cRows.length - 1; j >= 0; j--) {
      var r = cRows[j];
      if (String(r[1] || '').trim() !== target) continue;
      var authorEmail = String(r[2] || '').trim().toLowerCase();
      var likedBy = [];
      try { likedBy = JSON.parse(String(r[8] || '[]')); } catch (e) { likedBy = []; }
      var pageNums = [];
      try {
        var parsedNums = JSON.parse(String(r[11] || '[]'));
        if (Array.isArray(parsedNums)) pageNums = parsedNums;
      } catch (e2) { pageNums = []; }
      var authorNickname = String(r[3] || '').trim();
      var commentText = String(r[6] || '').trim();
      var duplicateKey = authorEmail + '|' + commentText.replace(/\s+/g, ' ').toLowerCase();
      if (seenCommentKeys[duplicateKey]) continue;
      seenCommentKeys[duplicateKey] = true;
      var elo = computeEloFromPoints(pointsMap[authorEmail] || 0);
      comments.push({
        id: String(r[0] || '').trim(),
        targetId: target,
        nickname: authorNickname,
        provider: String(r[4] || '').trim(),
        avatarUrl: String(r[5] || '').trim(),
        profilePhotoKey: profilePhotoByNick[authorNickname.toLowerCase()] || '',
        nationality: countryByEmail[authorEmail] || '',
        text: commentText,
        likesCount: likedBy.length,
        userLiked: viewerEmail ? likedBy.indexOf(viewerEmail) !== -1 : false,
        eloRank: elo.rank,
        eloPoints: elo.points,
        itemTags: [],
        createdAt: String(r[9] || '').trim(),
        pageTag: String(r[10] || '').trim(),
        pageNums: pageNums
      });
    }
  }

  var reports = vault.getSheetByName('ProfileReports');
  var reportCount = 0;
  if (reports && reports.getLastRow() >= 2) {
    var reportRows = reports.getRange(2, 2, reports.getLastRow() - 1, 6).getDisplayValues();
    for (var rp = 0; rp < reportRows.length; rp++) {
      if (String(reportRows[rp][0] || '').trim().toLowerCase() === nickLower && String(reportRows[rp][5] || 'OPEN') !== 'CLOSED') reportCount++;
    }
  }

  var carShowcase = adminPhotoRow ? adminPhotoRow.slice(3, 6) : (avatarConfig && Array.isArray(avatarConfig.carShowcase) ? avatarConfig.carShowcase : ['', '', '']);
  var profilePhotoKey = adminPhotoRow ? String(adminPhotoRow[8] || '') : '';
  var payload = {
    ok: true,
    nickname: nick,
    likes: pageLikes + reactionLikes,
    dislikes: pageDislikes + reactionDislikes,
    pageLikes: pageLikes,
    pageDislikes: pageDislikes,
    userReaction: userReaction || (userPageLike ? 'like' : (userPageDislike ? 'dislike' : '')),
    commentsCount: comments.length,
    comments: comments,
    carShowcase: carShowcase,
    profilePhotoKey: profilePhotoKey,
    avatarUrl: '',
    nationality: String(avatarConfig && avatarConfig.countryName || ''),
    countryCode: String(avatarConfig && avatarConfig.countryCode || ''),
    carShowcaseTargetCar: adminPhotoRow ? String(adminPhotoRow[2] || '') : String(avatarConfig && avatarConfig.carShowcaseTargetCar || ''),
    reflection: String(avatarConfig && avatarConfig.reflection || '').slice(0, 500),
    spotifyUrl: String(avatarConfig && avatarConfig.spotifyUrl || ''),
    featuredAchievements: sanitizeFeaturedList_(avatarConfig && avatarConfig.featuredAchievements, 80) || [],
    featuredCars: sanitizeFeaturedList_(avatarConfig && avatarConfig.featuredCars, 80) || [],
    claimed: Boolean(profileUser && profileUser.nickname && String(profileUser.nickname).toLowerCase() !== String(profileUser.email).toLowerCase()),
    reportCount: reportCount,
    isOwner: Boolean(currentUser && profileUser && currentUser.email === profileUser.email)
  };
  if (!currentUser && nickLower) {
    try {
      var serialized = JSON.stringify(payload);
      if (serialized.length < 90000) {
        CacheService.getScriptCache().put(profileSocialCacheKey_(nickLower), serialized, 180);
      }
    } catch (ePut) {}
  }
  if (includeMedia) {
    var mediaKeys = [].concat(Array.isArray(carShowcase) ? carShowcase : [], profilePhotoKey ? [profilePhotoKey] : []).filter(Boolean);
    payload.media = mediaKeys.length ? getMagazineMediaMapCached_(vault, mediaKeys) : {};
  }
  return payload;
}

function sanitizeFeaturedList_(value, maxLen) {
  if (!Array.isArray(value)) return null;
  var out = [], seen = {};
  for (var i = 0; i < value.length && out.length < 3; i++) {
    var item = String(value[i] || '').trim().slice(0, maxLen || 80);
    if (!item || seen[item.toLowerCase()]) continue;
    seen[item.toLowerCase()] = true;
    out.push(item);
  }
  return out;
}

function handleSavePilotProfileDetails_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in to edit your profile.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) return jsonResponse({ ok: false, nicknameRequired: true, error: 'Set your pilot nickname first.' });
  var reflection = Object.prototype.hasOwnProperty.call(data, 'reflection') ? String(data.reflection || '').trim().slice(0, 500) : '';
  var spotifyUrl = Object.prototype.hasOwnProperty.call(data, 'spotifyUrl') ? String(data.spotifyUrl || '').trim().slice(0, 300) : '';
  if (Object.prototype.hasOwnProperty.call(data, 'spotifyUrl') && spotifyUrl && !/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[A-Za-z0-9]{10,64}(?:\?[^\s]*)?$/i.test(spotifyUrl)) return jsonResponse({ ok: false, error: 'Paste one Spotify track link from https://open.spotify.com/track/…' });
  var cfg = getUserAvatarConfig(vault, user.email) || getDefaultAvatarConfig();
  if (Object.prototype.hasOwnProperty.call(data, 'reflection')) cfg.reflection = reflection;
  if (Object.prototype.hasOwnProperty.call(data, 'spotifyUrl')) cfg.spotifyUrl = spotifyUrl;
  if (Object.prototype.hasOwnProperty.call(data, 'featuredAchievements')) {
    var featuredAchievements = sanitizeFeaturedList_(data.featuredAchievements, 80);
    if (!featuredAchievements) return jsonResponse({ ok: false, error: 'featuredAchievements must be an array of up to 3 achievement ids.' });
    cfg.featuredAchievements = featuredAchievements;
  }
  if (Object.prototype.hasOwnProperty.call(data, 'featuredCars')) {
    var featuredCars = sanitizeFeaturedList_(data.featuredCars, 80);
    if (!featuredCars) return jsonResponse({ ok: false, error: 'featuredCars must be an array of up to 3 car names.' });
    cfg.featuredCars = featuredCars;
  }
  var sh = vault.getSheetByName('UserAvatars');
  var row = -1;
  if (sh.getLastRow() >= 2) {
    var emails = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues();
    for (var i = 0; i < emails.length; i++) if (String(emails[i][0] || '').trim().toLowerCase() === user.email) { row = i + 2; break; }
  }
  var values = [user.email, cfg.sex || 'male', cfg.ethnicity || 'caucasian', cfg.hair || 'short', safeText(cfg.countryName || ''), cfg.countryCode || '', cfg.car1 || '', cfg.car2 || '', JSON.stringify(cfg), nowIso()];
  if (row > 0) sh.getRange(row, 1, 1, 10).setValues([values]); else sh.appendRow(values);
  clearProfileSocialCache_(user.nickname);
  return jsonResponse({ ok: true, featuredAchievements: cfg.featuredAchievements || [], featuredCars: cfg.featuredCars || [], user: buildUserPayload(vault, user) });
}

function handleReportPilotProfile_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in to report a profile.' });
  var nick = String(data.nickname || '').trim().slice(0, 60);
  var reason = String(data.reason || '').trim().slice(0, 60);
  var allowed = ['Inappropriate photo', 'Nudity or sexual content', 'Harassment or hate', 'Spam or impersonation', 'Other'];
  if (!nick || !allowed.includes(reason)) return jsonResponse({ ok: false, error: 'Choose a profile and report reason.' });
  if (nick.toLowerCase() === String(user.nickname || '').toLowerCase()) return jsonResponse({ ok: false, error: 'You cannot report your own profile.' });
  var sh = vault.getSheetByName('ProfileReports');
  var email = String(user.email || '').toLowerCase();
  if (sh.getLastRow() >= 2) {
    var rows = sh.getRange(2, 2, sh.getLastRow() - 1, 5).getDisplayValues();
    for (var i = 0; i < rows.length; i++) if (String(rows[i][0] || '').toLowerCase() === nick.toLowerCase() && String(rows[i][1] || '').toLowerCase() === email && Date.now() - new Date(rows[i][4]).getTime() < 86400000) return jsonResponse({ ok: false, error: 'You already reported this profile in the last 24 hours.' });
  }
  sh.appendRow([Utilities.getUuid(), nick, email, reason, safeText(String(data.details || '').trim().slice(0, 300)), nowIso(), 'OPEN']);
  clearProfileSocialCache_(nick);
  return jsonResponse({ ok: true });
}

function handleToggleProfileReaction_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  var nick = String(data.nickname || '').trim().slice(0, 60);
  var reaction = String(data.reaction || '').toLowerCase();
  if (!nick || ['like', 'dislike'].indexOf(reaction) === -1) return jsonResponse({ ok: false, error: 'Choose a valid profile reaction.' });
  var target = 'driver:' + nick.toLowerCase();
  var sh = vault.getSheetByName('ProfileReactions');
  var found = -1;
  if (sh.getLastRow() >= 2) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '') === target && String(rows[i][1] || '').trim().toLowerCase() === user.email) { found = i + 2; break; }
    }
  }
  if (found !== -1) {
    var current = String(sh.getRange(found, 4).getDisplayValue() || '').toLowerCase();
    if (current === reaction) sh.deleteRow(found);
    else sh.getRange(found, 4, 1, 2).setValues([[reaction, nowIso()]]);
  } else {
    sh.appendRow([target, user.email, safeText(user.nickname), reaction, nowIso()]);
  }
  clearProfileSocialCache_(nick);
  var payload = getProfileSocialPayload_(vault, nick, user, false);
  payload.user = buildUserPayload(vault, user);
  return jsonResponse(payload);
}

function getCommunityChatPayload_(vault, room, user) {
  if (!user) return { ok: false, authRequired: true, error: 'Sign in to open the community chat.' };
  var sh = vault.getSheetByName('SiteChat');
  var last = sh ? sh.getLastRow() : 1;
  var messages = [];
  var admin = isAdminUser(user);
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 7).getDisplayValues();
    for (var i = rows.length - 1; i >= 0 && messages.length < 100; i--) {
      var r = rows[i];
      if (String(r[1] || '') !== room || String(r[6] || '').trim()) continue;
      var item = { id: String(r[0] || ''), nickname: String(r[3] || 'Driver'), text: String(r[4] || ''), createdAt: String(r[5] || '') };
      if (admin) item.authorEmail = String(r[2] || '').toLowerCase();
      messages.push(item);
    }
    messages.reverse();
  }
  var banStatus = communityChatBanStatus_(vault, user.email);
  return {
    ok: true,
    room: room,
    messages: messages,
    slowModeSeconds: Math.max(0, Math.min(300, Number(getSettingValue_(vault, 'COMMUNITY_CHAT_SLOW_SECONDS', '0')) || 0)),
    isAdmin: admin,
    isBanned: banStatus.active,
    user: buildUserPayload(vault, user)
  };
}

function communityChatBanStatus_(vault, email) {
  var sh = vault.getSheetByName('ChatBans');
  if (!sh || sh.getLastRow() < 2) return { active: false };
  var target = String(email || '').trim().toLowerCase();
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0] || '').trim().toLowerCase() === target) return { active: String(rows[i][1] || '').toUpperCase() === 'ACTIVE' };
  }
  return { active: false };
}

function getChatArchivePayload_(vault, after, afterId, limit) {
  var sh = vault.getSheetByName('SiteChat');
  var last = sh ? sh.getLastRow() : 1;
  if (last < 2) return { ok: true, messages: [], hasMore: false };
  var cutoff = after ? Date.parse(String(after)) : 0;
  if (!isFinite(cutoff)) cutoff = 0;
  var cursorId = String(afterId || '');
  var maxRows = Math.max(1, Math.min(500, Number(limit) || 500));
  var rows = sh.getRange(2, 1, last - 1, 7).getDisplayValues();
  var filtered = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[6] || '').trim()) continue;
    var ts = Date.parse(String(r[5] || '')) || 0;
    var id = String(r[0] || '');
    if (ts < cutoff || (ts === cutoff && cursorId && id <= cursorId)) continue;
    filtered.push({ id: id, room: String(r[1] || ''), nickname: String(r[3] || 'Driver'), text: String(r[4] || ''), createdAt: String(r[5] || '') });
  }
  filtered.sort(function (a, b) { return Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id); });
  var page = filtered.slice(0, maxRows);
  var lastItem = page.length ? page[page.length - 1] : null;
  return { ok: true, messages: page, hasMore: filtered.length > page.length, nextAfter: lastItem ? lastItem.createdAt : '', nextAfterId: lastItem ? lastItem.id : '' };
}

function handleCommunityChatPost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in to send a chat message.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) return jsonResponse({ ok: false, nicknameRequired: true, error: 'Set your pilot nickname before chatting.' });
  var room = normalizeCommunityRoom_(data.room);
  if (!room) return jsonResponse({ ok: false, error: 'Choose a valid chat room.' });
  var text = String(data.text || '').trim().slice(0, 500);
  if (!text) return jsonResponse({ ok: false, error: 'Write a message first.' });
  if (communityChatBanStatus_(vault, user.email).active) return jsonResponse({ ok: false, banned: true, error: 'Your community chat access is blocked.' });
  if (!checkRateLimit_('community_chat_' + user.email, 20, 60)) return jsonResponse({ ok: false, error: 'Message rate limit reached. Try again in a minute.' });
  var slow = Math.max(0, Math.min(300, Number(getSettingValue_(vault, 'COMMUNITY_CHAT_SLOW_SECONDS', '0')) || 0));
  var sh = vault.getSheetByName('SiteChat');
  var last = sh.getLastRow();
  if (slow > 0 && last >= 2) {
    var recentRows = sh.getRange(2, 1, last - 1, 6).getDisplayValues();
    for (var i = recentRows.length - 1; i >= 0; i--) {
      if (String(recentRows[i][1] || '') !== room || String(recentRows[i][2] || '').trim().toLowerCase() !== user.email) continue;
      var elapsed = Date.now() - (Date.parse(String(recentRows[i][5] || '')) || 0);
      if (elapsed < slow * 1000) return jsonResponse({ ok: false, waitSeconds: Math.ceil((slow * 1000 - elapsed) / 1000), error: 'Slow mode is active.' });
      break;
    }
  }
  var id = 'chat_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
  sh.appendRow([id, room, user.email, safeText(user.nickname), safeText(text), nowIso(), '']);
  var payload = getCommunityChatPayload_(vault, room, user);
  payload.user = buildUserPayload(vault, user);
  return jsonResponse(payload);
}

function handleCommunityChatModeration_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var action = String(data.action || '');
  if (action === 'communityChatDelete') {
    var messageId = String(data.messageId || '').trim();
    var sh = vault.getSheetByName('SiteChat');
    var last = sh.getLastRow();
    if (!messageId || last < 2) return jsonResponse({ ok: false, error: 'Message not found.' });
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '') === messageId) { sh.getRange(i + 2, 7).setValue(nowIso()); break; }
    }
    return jsonResponse(getCommunityChatPayload_(vault, normalizeCommunityRoom_(data.room) || 'general-chat', guard.user));
  }
  if (action === 'communityChatBan') {
    var email = String(data.email || '').trim().toLowerCase().slice(0, 100);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email === TEST_OWNER_EMAIL) return jsonResponse({ ok: false, error: 'Choose a valid community account.' });
    var banSh = vault.getSheetByName('ChatBans');
    var rows = banSh.getLastRow() >= 2 ? banSh.getRange(2, 1, banSh.getLastRow() - 1, 1).getDisplayValues() : [];
    var rowNum = -1;
    for (var j = 0; j < rows.length; j++) if (String(rows[j][0] || '').trim().toLowerCase() === email) { rowNum = j + 2; break; }
    var vals = [email, data.banned === false ? 'INACTIVE' : 'ACTIVE', safeText(String(data.reason || '').trim().slice(0, 200)), nowIso(), guard.user.email];
    if (rowNum > 0) banSh.getRange(rowNum, 1, 1, 5).setValues([vals]); else banSh.appendRow(vals);
    return jsonResponse(getCommunityChatPayload_(vault, normalizeCommunityRoom_(data.room) || 'general-chat', guard.user));
  }
  if (action === 'communityChatSlowMode') {
    var seconds = Number(data.seconds);
    if (!isFinite(seconds) || seconds < 0 || seconds > 300) return jsonResponse({ ok: false, error: 'Slow mode must be between 0 and 300 seconds.' });
    setSettingValue_(vault, 'COMMUNITY_CHAT_SLOW_SECONDS', String(Math.round(seconds)), guard.user.email);
    return jsonResponse(getCommunityChatPayload_(vault, normalizeCommunityRoom_(data.room) || 'general-chat', guard.user));
  }
  return jsonResponse({ ok: false, error: 'Unsupported community moderation action.' });
}

function handleSaveProfileCarImages_(data) {
  var vault = getVaultSpreadsheet();
  var admin = resolveSession(vault, data.sessionToken || '');
  if (!admin) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in to manage profile photos.' });
  if (!isAdminUser(admin)) return jsonResponse({ ok: false, error: 'Only an admin can upload profile photos.' });
  var targetNickname = String(data.nickname || '').trim().slice(0, 60);
  if (!targetNickname || !getAllDriverProfilesPayload(vault).profiles[targetNickname.toLowerCase()]) return jsonResponse({ ok: false, error: 'Choose a listed pilot profile.' });
  var targetCar = String(data.car || '').trim().slice(0, 80);
  if (targetCar && ALLOWED_CARS.indexOf(targetCar) === -1) return jsonResponse({ ok: false, error: 'Choose a listed NFSU2 car.' });
  var portraitData = String(data.profilePhotoDataUrl || '').trim();
  if (portraitData && (portraitData.length > 900000 || !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(portraitData))) return jsonResponse({ ok: false, error: 'Profile photo must be PNG, JPEG or WebP under 600 KB.' });
  var images = Array.isArray(data.images) ? data.images.slice(0, 3) : [];
  var preserve = Array.isArray(data.preserve) ? data.preserve.slice(0, 3) : [];
  if (images.length !== 3) return jsonResponse({ ok: false, error: 'Choose three profile image slots.' });
  var mediaSheet = vault.getSheetByName('MagazineMedia');
  var photoSheet = vault.getSheetByName('AdminProfilePhotos');
  var oldKeys = ['', '', ''];
  var oldPortraitKey = '';
  var photoRow = -1;
  if (photoSheet.getLastRow() >= 2) {
    var oldRows = photoSheet.getRange(2, 1, photoSheet.getLastRow() - 1, 9).getDisplayValues();
    for (var old = 0; old < oldRows.length; old++) if (String(oldRows[old][0] || '').toLowerCase() === targetNickname.toLowerCase()) { photoRow = old + 2; oldKeys = oldRows[old].slice(3, 6); oldPortraitKey = String(oldRows[old][8] || ''); break; }
  }
  var keys = oldKeys.slice(0, 3);
  while (keys.length < 3) keys.push('');
  var ownerKey = computeSha256Hex(targetNickname.toLowerCase()).slice(0, 20);
  var portraitKey = oldPortraitKey;
  if (portraitData) {
    portraitKey = 'adminprofile_' + ownerKey + '_portrait';
    if (!upsertMagazineMediaRows_(mediaSheet, portraitKey, portraitData, admin.email)) return jsonResponse({ ok: false, error: 'Could not store the profile photo.' });
  } else if (data.removeProfilePhoto === true && oldPortraitKey) {
    var portraitLast = mediaSheet.getLastRow();
    if (portraitLast >= 2) {
      var portraitMediaKeys = mediaSheet.getRange(2, 1, portraitLast - 1, 1).getDisplayValues();
      for (var pm = portraitMediaKeys.length - 1; pm >= 0; pm--) if (String(portraitMediaKeys[pm][0] || '') === oldPortraitKey) mediaSheet.deleteRow(pm + 2);
    }
    portraitKey = '';
  }
  for (var i = 0; i < 3; i++) {
    if (preserve[i] === true) continue;
    var key = 'adminprofile_' + ownerKey + '_' + (i + 1);
    var val = String(images[i] || '').trim();
    if (!val) {
      var lastMedia = mediaSheet.getLastRow();
      if (lastMedia >= 2) {
        var mediaKeys = mediaSheet.getRange(2, 1, lastMedia - 1, 1).getDisplayValues();
        for (var m = mediaKeys.length - 1; m >= 0; m--) if (String(mediaKeys[m][0] || '') === key) mediaSheet.deleteRow(m + 2);
      }
      keys[i] = '';
      continue;
    }
    if (val.length > 900000 || !/^data:image\/(?:png|jpeg|webp);base64,/i.test(val)) return jsonResponse({ ok: false, error: 'Each car photo must be PNG, JPEG or WebP under 600 KB.' });
    if (!upsertMagazineMediaRows_(mediaSheet, key, val, admin.email)) return jsonResponse({ ok: false, error: 'Could not store one of the profile photos.' });
    keys[i] = key;
  }
  var values = [targetNickname.toLowerCase(), targetNickname, targetCar, keys[0] || '', keys[1] || '', keys[2] || '', nowIso(), admin.email, portraitKey || ''];
  if (photoRow > 0) photoSheet.getRange(photoRow, 1, 1, 9).setValues([values]); else photoSheet.appendRow(values);
  clearProfileSocialCache_(targetNickname);
  clearMagazineMediaCache_(oldPortraitKey);
  clearMagazineMediaCache_(portraitKey);
  for (var ck = 0; ck < 3; ck++) { clearMagazineMediaCache_(oldKeys[ck]); clearMagazineMediaCache_(keys[ck]); }
  return jsonResponse({ ok: true, nickname: targetNickname, car: targetCar, profilePhotoKey: portraitKey || '', carShowcase: keys });
}

function handleToggleLikePost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var target = String(data.targetId || 'wotan-portal').trim().slice(0, 60);
  var sh = vault.getSheetByName('PageLikes');
  var last = sh.getLastRow();
  var foundRow = -1;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === target && String(rows[i][1] || '').trim().toLowerCase() === user.email) {
        foundRow = 2 + i;
        break;
      }
    }
  }
  if (foundRow !== -1) {
    sh.deleteRow(foundRow);
  } else {
    sh.appendRow([target, user.email, safeText(user.nickname), nowIso()]);
  }
  if (target.indexOf('driver:') === 0 || target.indexOf('driver-dislike:') === 0) clearProfileSocialCache_(target);

  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handlePostComment(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var target = String(data.targetId || 'wotan-portal').trim().slice(0, 60);
  var text = String(data.text || '').trim().slice(0, 500);
  if (!text) return jsonResponse({ ok: false, error: 'Write a comment before clicking SEND.' });

  var pageTag = String(data.pageTag || '').trim().slice(0, 32);
  var rawPageNums = Array.isArray(data.pageNums) ? data.pageNums : [];
  var pageNums = [];
  for (var pn = 0; pn < rawPageNums.length && pageNums.length < 10; pn++) {
    var numVal = Number(rawPageNums[pn]);
    if (!isNaN(numVal) && numVal > 0) pageNums.push(numVal);
  }

  var cSh = vault.getSheetByName('Comments');
  if (cSh.getLastColumn() < 12) {
    cSh.getRange(1, 11, 1, 2).setValues([['PageTag', 'PageNumsJson']]);
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if (!checkRateLimit_('profile_comment_' + String(user.email || '').toLowerCase(), 4, 60)) return jsonResponse({ ok: false, error: 'Please wait before posting another mural message.' });
    var duplicateText = text.replace(/\s+/g, ' ').toLowerCase();
    var last = cSh.getLastRow();
    if (last >= 2) {
      var startRow = Math.max(2, last - 499);
      var recentRows = cSh.getRange(startRow, 1, last - startRow + 1, 10).getDisplayValues();
      var nowMs = Date.now();
      for (var d = recentRows.length - 1; d >= 0; d--) {
        var existing = recentRows[d];
        if (String(existing[1] || '').trim() !== target || String(existing[2] || '').trim().toLowerCase() !== String(user.email || '').toLowerCase()) continue;
        if (String(existing[6] || '').replace(/\s+/g, ' ').trim().toLowerCase() !== duplicateText) continue;
        var existingMs = new Date(existing[9] || '').getTime();
        if (existingMs && nowMs - existingMs >= 0 && nowMs - existingMs < 600000) return jsonResponse({ ok: true, duplicate: true, comments: getCommunityPayload(vault, target, user).comments });
      }
    }
    var cid = 'c_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    cSh.appendRow([
      cid,
      target,
      user.email,
      safeText(user.nickname),
      user.provider,
      user.avatarUrl || '',
      safeText(text),
      '0',
      '[]',
      nowIso(),
      safeText(pageTag),
      JSON.stringify(pageNums)
    ]);
  } finally {
    lock.releaseLock();
  }
  if (target.indexOf('driver:') === 0) clearProfileSocialCache_(target);

  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handleToggleCommentLike(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var cid = String(data.commentId || '').trim();
  var target = String(data.targetId || 'wotan-portal').trim();
  var cSh = vault.getSheetByName('Comments');
  var last = cSh.getLastRow();
  if (last >= 2) {
    var rows = cSh.getRange(2, 1, last - 1, 9).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === cid) {
        var likedBy = [];
        try { likedBy = JSON.parse(String(rows[i][8] || '[]')); } catch (e) { likedBy = []; }
        var idx = likedBy.indexOf(user.email);
        if (idx === -1) likedBy.push(user.email);
        else likedBy.splice(idx, 1);
        cSh.getRange(2 + i, 8, 1, 2).setValues([[String(likedBy.length), JSON.stringify(likedBy)]]);
        target = String(rows[i][1] || target).trim();
        break;
      }
    }
  }
  if (target.indexOf('driver:') === 0) clearProfileSocialCache_(target);
  var comm = getCommunityPayload(vault, target, user);
  comm.user = buildUserPayload(vault, user);
  return jsonResponse(comm);
}

function handleDeleteComment(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var cid = String(data.commentId || '').trim();
  var target = String(data.targetId || 'wotan-portal').trim();
  if (!cid) return jsonResponse({ ok: false, error: 'commentId is required.' });

  var cSh = vault.getSheetByName('Comments');
  var last = cSh.getLastRow();
  if (last >= 2) {
    var rows = cSh.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][0] || '').trim() === cid) {
        if (!data.targetId && rows[i][1]) target = String(rows[i][1]).trim();
        cSh.deleteRow(2 + i);
      }
    }
  }
  if (target.indexOf('driver:') === 0) clearProfileSocialCache_(target);
  var comm = getCommunityPayload(vault, target, guard.user);
  comm.user = buildUserPayload(vault, guard.user);
  return jsonResponse(comm);
}

function handleClaimItemPost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken);
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Define your pilot nickname first.' });
  }

  var itemId = String(data.itemId || '').trim();
  var meta = null;
  for (var i = 0; i < MYSTERY_SHOP_ITEMS.length; i++) {
    if (MYSTERY_SHOP_ITEMS[i].id === itemId) {
      meta = MYSTERY_SHOP_ITEMS[i];
      break;
    }
  }
  if (!meta) return jsonResponse({ ok: false, error: 'Mystery item not found in Ghost Shop.' });

  var invSh = vault.getSheetByName('Inventory');
  var last = invSh.getLastRow();
  var existingRow = -1;
  if (last >= 2) {
    var rows = invSh.getRange(2, 1, last - 1, 6).getDisplayValues();
    for (var j = 0; j < rows.length; j++) {
      if (String(rows[j][0] || '').trim().toLowerCase() === user.email && String(rows[j][1] || '').trim() === itemId) {
        existingRow = 2 + j;
        break;
      }
    }
  }

  if (existingRow === -1) {
    invSh.appendRow([user.email, meta.id, meta.name, meta.tag, nowIso(), 'EQUIPPED']);
  } else {
    var cur = String(invSh.getRange(existingRow, 6).getDisplayValue() || 'EQUIPPED');
    invSh.getRange(existingRow, 6).setValue(cur === 'EQUIPPED' ? 'STORED' : 'EQUIPPED');
  }

  return jsonResponse({
    ok: true,
    user: buildUserPayload(vault, user),
    shopItems: MYSTERY_SHOP_ITEMS
  });
}

function requireAdminUser(vault, sessionToken) {
  var user = resolveSession(vault, sessionToken);
  if (!user) {
    return { ok: false, response: jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' }) };
  }
  if (!isAdminUser(user)) {
    return {
      ok: false,
      response: jsonResponse({
        ok: false,
        adminRequired: true,
        error: 'Access denied. Verified owner OAuth session required for race & book administration.'
      })
    };
  }
  return { ok: true, user: user };
}

function saveRewardCodesSheet_(vault) {
  return ensureSheetHeaders(vault, 'SaveRewardCodes', [
    'Code', 'Status', 'CreatedAt', 'RedeemedAt', 'GrantHash', 'RewardClaimedAt'
  ]);
}

function hashSaveRewardToken_(value) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(value || ''),
    Utilities.Charset.UTF_8
  );
  return bytes.map(function (byte) {
    return ('0' + ((byte + 256) % 256).toString(16)).slice(-2);
  }).join('');
}

function getSaveRewardCodeList_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, 6).getDisplayValues().map(function (row) {
    return {
      code: String(row[0] || ''),
      status: String(row[1] || 'AVAILABLE'),
      createdAt: String(row[2] || ''),
      redeemedAt: String(row[3] || ''),
      rewardClaimed: Boolean(String(row[5] || '').trim())
    };
  }).reverse();
}

function handleListSaveRewardCodes(data) {
  var vault = getVaultSpreadsheet();
  var auth = requireAdminUser(vault, data.sessionToken || '');
  if (!auth.ok) return auth.response;
  var sheet = saveRewardCodesSheet_(vault);
  return jsonResponse({ ok: true, codes: getSaveRewardCodeList_(sheet) });
}

function handleCreateSaveRewardCodes(data) {
  var vault = getVaultSpreadsheet();
  var auth = requireAdminUser(vault, data.sessionToken || '');
  if (!auth.ok) return auth.response;
  var requested = Number(data.count || 1);
  if (!Number.isInteger(requested) || requested < 1 || requested > 100) {
    return jsonResponse({ ok: false, error: 'Create between 1 and 100 save reward codes.' });
  }
  var sheet = saveRewardCodesSheet_(vault);
  var createdAt = nowIso();
  var created = [];
  var rows = [];
  for (var i = 0; i < requested; i++) {
    var code = 'WR-' + Utilities.getUuid().replace(/-/g, '').toUpperCase();
    created.push({ code: code, status: 'AVAILABLE', createdAt: createdAt, redeemedAt: '', rewardClaimed: false });
    rows.push([code, 'AVAILABLE', createdAt, '', '', '']);
  }
  if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  return jsonResponse({ ok: true, created: created, codes: getSaveRewardCodeList_(sheet) });
}

function handleRedeemSaveRewardCode(data) {
  var code = String(data.code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^WR-[A-F0-9]{32}$/.test(code)) {
    return jsonResponse({ ok: false, error: 'Invalid save reward code.' });
  }
  var sheet = saveRewardCodesSheet_(getVaultSpreadsheet());
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return jsonResponse({ ok: false, error: 'This save reward code is not valid.' });
  var matches = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  for (var i = 0; i < matches.length; i++) {
    if (String(matches[i][0] || '').trim().toUpperCase() !== code) continue;
    var rowNumber = i + 2;
    var status = String(sheet.getRange(rowNumber, 2).getDisplayValue() || '').trim().toUpperCase();
    if (status !== 'AVAILABLE') return jsonResponse({ ok: false, error: 'This save reward code has already been redeemed.' });
    var grantToken = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    sheet.getRange(rowNumber, 2).setValue('REDEEMED');
    sheet.getRange(rowNumber, 4, 1, 2).setValues([[nowIso(), hashSaveRewardToken_(grantToken)]]);
    return jsonResponse({ ok: true, grantToken: grantToken });
  }
  return jsonResponse({ ok: false, error: 'This save reward code is not valid.' });
}

function findSaveRewardGrantRow_(sheet, grantToken) {
  var token = String(grantToken || '').trim();
  if (!/^[A-Fa-f0-9]{64}$/.test(token)) return 0;
  var targetHash = hashSaveRewardToken_(token);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  var hashes = sheet.getRange(2, 5, lastRow - 1, 1).getDisplayValues();
  for (var i = 0; i < hashes.length; i++) {
    if (String(hashes[i][0] || '').toLowerCase() === targetHash) return i + 2;
  }
  return 0;
}

function handleValidateSaveRewardGrant(data) {
  var sheet = saveRewardCodesSheet_(getVaultSpreadsheet());
  var row = findSaveRewardGrantRow_(sheet, data.grantToken || '');
  if (!row) return jsonResponse({ ok: false, error: 'This save editor access is invalid.' });
  var claimedAt = String(sheet.getRange(row, 6).getDisplayValue() || '').trim();
  return jsonResponse({ ok: true, rewardClaimed: Boolean(claimedAt) });
}

function handleClaimSaveReward(data) {
  var sheet = saveRewardCodesSheet_(getVaultSpreadsheet());
  var row = findSaveRewardGrantRow_(sheet, data.grantToken || '');
  if (!row) return jsonResponse({ ok: false, error: 'This save editor access is invalid.' });
  var claimedAt = String(sheet.getRange(row, 6).getDisplayValue() || '').trim();
  if (claimedAt) return jsonResponse({ ok: false, rewardClaimed: true, error: 'The $1,000,000 save reward has already been used with this code.' });
  var redeemedAt = String(sheet.getRange(row, 4).getDisplayValue() || '').trim();
  if (!redeemedAt) return jsonResponse({ ok: false, error: 'Redeem the save reward code before claiming the prize.' });
  sheet.getRange(row, 6).setValue(nowIso());
  return jsonResponse({ ok: true, rewardClaimed: true });
}

function handleSubmitSuggestion(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in to send a suggestion.' });
  if (user.needsNickname || !String(user.nickname || '').trim()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Set your nickname before sending a suggestion.' });
  }
  var suggestion = String(data.suggestion || '').trim();
  if (suggestion.length < 5 || suggestion.length > 1200) {
    return jsonResponse({ ok: false, error: 'Suggestions must be between 5 and 1,200 characters.' });
  }
  if (!checkRateLimit_('suggestion_' + String(user.email || '').toLowerCase(), 3, 86400)) {
    return jsonResponse({ ok: false, error: 'You can send up to 3 suggestions per day.' });
  }
  var sh = ensureSheetHeaders(vault, 'Suggestions', ['SuggestionId', 'Nickname', 'Email', 'Suggestion', 'CreatedAt']);
  sh.appendRow([Utilities.getUuid(), safeText(user.nickname), String(user.email || '').toLowerCase(), safeText(suggestion), nowIso()]);
  try { CacheService.getScriptCache().remove('WOTAN_SUGGESTIONS_V1'); } catch (e) {}
  return jsonResponse({ ok: true });
}

function handleListSuggestions(data) {
  if (!String(data.sessionToken || '').trim()) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  var vault = getVaultSpreadsheetFast_();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  try {
    var cachedSug = CacheService.getScriptCache().get('WOTAN_SUGGESTIONS_V1');
    if (cachedSug) return ContentService.createTextOutput(cachedSug).setMimeType(ContentService.MimeType.JSON);
  } catch (eSug) {}
  var sh = vault.getSheetByName('Suggestions');
  if (!sh) sh = ensureSheetHeaders(vault, 'Suggestions', ['SuggestionId', 'Nickname', 'Email', 'Suggestion', 'CreatedAt']);
  var last = sh.getLastRow();
  var suggestions = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 5).getDisplayValues();
    suggestions = rows.map(function (r) {
      return { id: String(r[0] || ''), nickname: String(r[1] || ''), email: String(r[2] || ''), text: String(r[3] || ''), createdAt: String(r[4] || '') };
    }).reverse();
  }
  var payloadStr = JSON.stringify({ ok: true, suggestions: suggestions });
  try {
    if (payloadStr.length < 95000) CacheService.getScriptCache().put('WOTAN_SUGGESTIONS_V1', payloadStr, 120);
  } catch (eSugPut) {}
  return ContentService.createTextOutput(payloadStr).setMimeType(ContentService.MimeType.JSON);
}

function getLeagueDataPayload(vault) {
  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh ? rSh.getLastRow() : 1;
  var rounds = [];
  var roundMap = {};

  if (rLast >= 2) {
    var rRows = rSh.getRange(2, 1, rLast - 1, 12).getDisplayValues();
    for (var i = 0; i < rRows.length; i++) {
      var r = rRows[i];
      var rid = String(r[0] || '').trim();
      if (!rid) continue;
      var roundObj = {
        roundId: rid,
        season: String(r[1] || 'SEASON 2027').trim(),
        roundNum: Number(r[2] || (i + 1)) || (i + 1),
        title: String(r[3] || '').trim(),
        khanLocation: String(r[4] || '').trim(),
        totalParticipants: Number(r[5] || 0) || 0,
        raceDate: String(r[6] || '').trim(),
        status: String(r[7] || 'SCHEDULED').trim().toUpperCase(),
        format: String(r[8] || 'POINTS // KHAN').trim(),
        notes: String(r[9] || '').trim(),
        updatedAt: String(r[10] || '').trim(),
        updatedBy: String(r[11] || '').trim()
      };
      rounds.push(roundObj);
      roundMap[rid] = roundObj;
    }
  }

  rounds.sort(function (a, b) {
    if (a.roundNum !== b.roundNum) return a.roundNum - b.roundNum;
    return String(a.roundId).localeCompare(String(b.roundId));
  });

  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh ? resSh.getLastRow() : 1;
  var results = [];
  var driverMap = {};

  var linksMaps = getAllRaceLinksMaps(vault);
  var khanLinks = linksMaps.byEvent.league2027 || {};
  var usersMaps = getAllUsersLookupMaps(vault);
  var avatarsMap = getAllUserAvatarsMap(vault);
  var pointsMap = getAllUserLikePointsMap(vault);
  var invMap = getAllInventoriesMap(vault);
  var khanEntriesByNick = {};
  try {
    var lss = getEventSpreadsheet('league2027');
    var lEntSh = lss ? lss.getSheetByName('Entries') : null;
    if (lEntSh && lEntSh.getLastRow() >= 7) {
      var eVals = lEntSh.getRange(7, 2, lEntSh.getLastRow() - 6, 5).getDisplayValues();
      for (var ei = 0; ei < eVals.length; ei++) {
        var eNick = String(eVals[ei][0] || '').trim();
        if (!eNick) continue;
        khanEntriesByNick[eNick.toLowerCase()] = {
          nationality: String(eVals[ei][2] || '').trim(),
          primaryCar: String(eVals[ei][3] || '').trim(),
          backupCar: String(eVals[ei][4] || '').trim()
        };
      }
    }
  } catch (e) {}

  function attachLeagueVisuals(nick, primaryCar) {
    var nl = String(nick || '').trim().toLowerCase();
    var regMeta = khanEntriesByNick[nl] || {};
    var linkedEmail = khanLinks[nl] || linksMaps.anyByNick[nl] || '';
    return buildPilotVisualMeta_({
      linkedEmail: linkedEmail,
      nick: nick,
      primaryCar: primaryCar || regMeta.primaryCar || '',
      backupCar: regMeta.backupCar || '',
      nationality: regMeta.nationality || '',
      usersMaps: usersMaps,
      avatarsMap: avatarsMap,
      pointsMap: pointsMap,
      invMap: invMap
    });
  }

  if (resLast >= 2) {
    var resRows = resSh.getRange(2, 1, resLast - 1, 12).getDisplayValues();
    for (var j = 0; j < resRows.length; j++) {
      var rr = resRows[j];
      var resultId = String(rr[0] || '').trim();
      var rId = String(rr[1] || '').trim();
      var driverNick = String(rr[3] || '').trim();
      if (!resultId || !rId || !driverNick) continue;
      var pos = Number(rr[2] || 0) || 0;
      var pts = Number(rr[6] || 0) || 0;
      var bonus = Number(rr[7] || 0) || 0;
      var total = Number(rr[8] || (pts + bonus));
      if (isNaN(total)) total = pts + bonus;
      var st = String(rr[9] || 'FINISHED').trim().toUpperCase();
      var pCar = String(rr[5] || '').trim();
      var vis = attachLeagueVisuals(driverNick, pCar);

      var entry = {
        resultId: resultId,
        roundId: rId,
        position: pos,
        driverNick: driverNick,
        teamOrClan: String(rr[4] || '').trim(),
        primaryCar: pCar,
        points: pts,
        bonusPoints: bonus,
        totalPoints: total,
        status: st,
        notes: String(rr[10] || '').trim(),
        updatedAt: String(rr[11] || '').trim(),
        linkedAccount: vis.linkedAccount,
        eloRank: vis.eloRank,
        avatarUrl: vis.avatarUrl,
        avatarConfig: vis.avatarConfig,
        hasCustomAvatar: vis.hasCustomAvatar,
        itemTags: vis.itemTags
      };
      results.push(entry);

      var key = driverNick.toLowerCase();
      if (!driverMap[key]) {
        driverMap[key] = {
          driverNick: driverNick,
          teamOrClan: entry.teamOrClan,
          primaryCar: entry.primaryCar,
          basePoints: 0,
          bonusPoints: 0,
          totalPoints: 0,
          roundsRaced: 0,
          wins: 0,
          podiums: 0,
          bestFinish: null,
          roundBreakdown: {},
          linkedAccount: vis.linkedAccount,
          eloRank: vis.eloRank,
          avatarUrl: vis.avatarUrl,
          avatarConfig: vis.avatarConfig,
          hasCustomAvatar: vis.hasCustomAvatar,
          itemTags: vis.itemTags
        };
      }
      var agg = driverMap[key];
      if (entry.teamOrClan) agg.teamOrClan = entry.teamOrClan;
      if (entry.primaryCar) {
        agg.primaryCar = entry.primaryCar;
        var updatedVis = attachLeagueVisuals(driverNick, entry.primaryCar);
        agg.avatarConfig = updatedVis.avatarConfig;
      }
      agg.basePoints += pts;
      agg.bonusPoints += bonus;
      agg.totalPoints += total;
      if (st !== 'DNS') agg.roundsRaced++;
      if (st !== 'DNF' && st !== 'DQ' && st !== 'DNS' && pos > 0) {
        if (pos === 1) agg.wins++;
        if (pos <= 3) agg.podiums++;
        if (agg.bestFinish === null || pos < agg.bestFinish) agg.bestFinish = pos;
      }
      var rndMeta = roundMap[rId] || {};
      agg.roundBreakdown[rId] = {
        roundNum: rndMeta.roundNum || 0,
        khanLocation: rndMeta.khanLocation || '',
        position: pos,
        points: pts,
        bonusPoints: bonus,
        totalPoints: total,
        status: st
      };
    }
  }

  results.sort(function (a, b) {
    if (a.roundId !== b.roundId) return String(a.roundId).localeCompare(String(b.roundId));
    if (a.position && b.position && a.position !== b.position) return a.position - b.position;
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return String(a.driverNick).localeCompare(String(b.driverNick));
  });

  var standings = [];
  var keys = Object.keys(driverMap);
  for (var k = 0; k < keys.length; k++) {
    standings.push(driverMap[keys[k]]);
  }
  standings.sort(function (a, b) {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    var af = a.bestFinish === null ? 999 : a.bestFinish;
    var bf = b.bestFinish === null ? 999 : b.bestFinish;
    if (af !== bf) return af - bf;
    return String(a.driverNick).localeCompare(String(b.driverNick));
  });
  for (var sIdx = 0; sIdx < standings.length; sIdx++) {
    standings[sIdx].rank = sIdx + 1;
  }

  var completedCount = 0;
  var liveCount = 0;
  var peakParticipants = 0;
  for (var rIdx = 0; rIdx < rounds.length; rIdx++) {
    if (rounds[rIdx].status === 'COMPLETED') completedCount++;
    if (rounds[rIdx].status === 'LIVE') liveCount++;
    if (rounds[rIdx].totalParticipants > peakParticipants) peakParticipants = rounds[rIdx].totalParticipants;
  }

  var peakCrewMap = {};
  var crewSheet = vault.getSheetByName('Crews');
  var crewRows = crewSheet && crewSheet.getLastRow() >= 2 ? crewSheet.getRange(2, 1, crewSheet.getLastRow() - 1, 6).getDisplayValues() : [];
  var crewById = {};
  for (var pc = 0; pc < crewRows.length; pc++) crewById[String(crewRows[pc][0] || '')] = { crewId:String(crewRows[pc][0] || ''), name:String(crewRows[pc][1] || ''), logoUrl:String(crewRows[pc][2] || '') };
  var memberSheet = vault.getSheetByName('CrewMemberships');
  var peakMembers = memberSheet && memberSheet.getLastRow() >= 2 ? memberSheet.getRange(2, 1, memberSheet.getLastRow() - 1, 7).getDisplayValues() : [];
  var crewByDriver = {};
  var crewCountById = {};
  for (var pm = 0; pm < peakMembers.length; pm++) {
    var memberRow = peakMembers[pm];
    if (String(memberRow[0]) !== 'league2027') continue;
    var memberCrewId = String(memberRow[2] || '');
    var memberNick = String(memberRow[3] || '').trim().toLowerCase();
    if (!crewById[memberCrewId] || !memberNick) continue;
    crewByDriver[memberNick] = memberCrewId;
    if (!crewCountById[memberCrewId]) crewCountById[memberCrewId] = { count:0, platoons:0 };
    crewCountById[memberCrewId].count++;
    crewCountById[memberCrewId].platoons = Math.max(crewCountById[memberCrewId].platoons, Number(memberRow[4] || 1));
  }
  var crewRoundResults = {};
  for (var pr = 0; pr < results.length; pr++) {
    var peakResult = results[pr];
    var resultCrewId = crewByDriver[String(peakResult.driverNick || '').trim().toLowerCase()];
    if (!resultCrewId || peakResult.status !== 'FINISHED') continue;
    var roundCrewKey = resultCrewId + '|' + peakResult.roundId;
    if (!crewRoundResults[roundCrewKey]) crewRoundResults[roundCrewKey] = [];
    crewRoundResults[roundCrewKey].push({ driverNick:peakResult.driverNick, points:Number(peakResult.totalPoints || 0), position:Number(peakResult.position || 999) });
  }
  for (var crewRoundKey in crewRoundResults) {
    var splitKey = crewRoundKey.split('|');
    var crewIdForRound = splitKey[0];
    var roundIdForCrew = splitKey.slice(1).join('|');
    var roundDrivers = crewRoundResults[crewRoundKey].sort(function(a,b){ return b.points - a.points || a.position - b.position; }).slice(0,3);
    var roundPoints = roundDrivers.reduce(function(sum,item){ return sum + item.points; },0);
    if (!peakCrewMap[crewIdForRound]) {
      var metaCrew = crewById[crewIdForRound];
      var counts = crewCountById[crewIdForRound] || {count:0,platoons:0};
      peakCrewMap[crewIdForRound] = { crewId:crewIdForRound, crewName:metaCrew.name, logoUrl:metaCrew.logoUrl, memberCount:counts.count, platoons:counts.platoons, totalPoints:0, roundsScored:0, roundBreakdown:{} };
    }
    peakCrewMap[crewIdForRound].totalPoints += roundPoints;
    peakCrewMap[crewIdForRound].roundsScored++;
    peakCrewMap[crewIdForRound].roundBreakdown[roundIdForCrew] = { points:roundPoints, countedDrivers:roundDrivers.map(function(item){return item.driverNick;}) };
  }
  var peakStandings = Object.keys(peakCrewMap).map(function(key){return peakCrewMap[key];}).sort(function(a,b){return b.totalPoints-a.totalPoints || a.crewName.localeCompare(b.crewName);});
  for (var ps = 0; ps < peakStandings.length; ps++) peakStandings[ps].rank = ps + 1;

  return {
    ok: true,
    rounds: rounds,
    results: results,
    standings: standings,
    peakStandings: peakStandings,
    parallaxRig: getParallaxRigConfig(vault),
    summary: {
      totalRounds: rounds.length,
      completedRounds: completedCount,
      liveRounds: liveCount,
      peakParticipants: peakParticipants,
      rankedDrivers: standings.length
    }
  };
}

function handleDeleteRaceEntry(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;
  var eventKey = String(data.event || '').trim();
  if (!SHEETS_CONFIG[eventKey]) return jsonResponse({ ok: false, error: 'Unknown event.' });
  var seasonNum = Math.floor(Number(data.season || 0));
  if (isNaN(seasonNum) || seasonNum < 1 || seasonNum > 999) return jsonResponse({ ok: false, error: 'Choose a valid season.' });
  var nickname = String(data.nickname || '').trim();
  if (!nickname) return jsonResponse({ ok: false, error: 'Nickname is required.' });
  var sheet = getEventSeasonSheet_(getEventSpreadsheet(eventKey), seasonNum, false);
  if (!sheet) return jsonResponse({ ok: false, error: 'Season sheet not found.' });
  var last = sheet.getLastRow();
  if (last < 7) return jsonResponse({ ok: false, error: 'Registration not found.' });
  var names = sheet.getRange(7, 2, last - 6, 1).getDisplayValues();
  var targetRow = -1;
  for (var i = 0; i < names.length; i++) {
    if (String(names[i][0] || '').trim().toLowerCase() === nickname.toLowerCase()) { targetRow = 7 + i; break; }
  }
  if (targetRow === -1) return jsonResponse({ ok: false, error: 'Registration not found.' });
  sheet.deleteRow(targetRow);

  var links = vault.getSheetByName('RaceLinks');
  var linkLast = links ? links.getLastRow() : 1;
  if (linkLast >= 2) {
    var linkRows = links.getRange(2, 1, linkLast - 1, 3).getDisplayValues();
    var seasonLinkKey = eventKey + '_s' + seasonNum;
    for (var j = linkRows.length - 1; j >= 0; j--) {
      var linkEvent = String(linkRows[j][0] || '').trim();
      var linkNick = String(linkRows[j][1] || '').trim();
      var matchesSeason = linkEvent === seasonLinkKey || (seasonNum === 1 && linkEvent === eventKey);
      if (matchesSeason && linkNick.toLowerCase() === nickname.toLowerCase()) links.deleteRow(2 + j);
    }
  }
  var updated = getEntriesPayload(eventKey, seasonNum);
  updated.deletedNickname = nickname;
  return jsonResponse(updated);
}

function handleSaveEventSeason(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return jsonResponse(guard.response);

  var eventKey = String(data.event || 'league2027').trim();
  if (eventKey !== 'league2027') {
    return jsonResponse({ ok: false, error: 'Monthly event seasons advance automatically by calendar month.' });
  }
  var seasonNum = Math.floor(Number(data.season || 1));
  if (isNaN(seasonNum) || seasonNum < 1 || seasonNum > 999) {
    return jsonResponse({ ok: false, error: 'Season must be between 1 and 999.' });
  }

  setSettingValue_(vault, 'SEASON_LEAGUE2027', String(seasonNum), guard.user.email);
  try { CacheService.getScriptCache().remove('WOTAN_LEAGUE_DATA_V1'); } catch (e) {}
  clearEntriesCache_('league2027');
  var ss = getEventSpreadsheet('league2027');
  if (ss) getEventSeasonSheet_(ss, seasonNum, true);

  return jsonResponse({
    ok: true,
    event: 'league2027',
    leagueSeason: seasonNum
  });
}

function handleSaveLeagueRound(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var title = String(data.title || '').trim().slice(0, 120);
  var khanLocation = String(data.khanLocation || '').trim().slice(0, 100);
  var roundNum = Number(data.roundNum || 1);
  var totalParticipants = Number(data.totalParticipants || 0);
  var season = String(data.season || 'SEASON 2027').trim().slice(0, 40) || 'SEASON 2027';
  var raceDate = String(data.raceDate || '').trim().slice(0, 40);
  var status = String(data.status || 'SCHEDULED').trim().toUpperCase();
  var format = String(data.format || 'POINTS // KHAN').trim().slice(0, 60) || 'POINTS // KHAN';
  var notes = String(data.notes || '').trim().slice(0, 500);

  if (!khanLocation) {
    return jsonResponse({ ok: false, error: 'Khan location is required for the race round.' });
  }
  if (isNaN(roundNum) || roundNum < 1) {
    return jsonResponse({ ok: false, error: 'Round number must be >= 1.' });
  }
  if (isNaN(totalParticipants) || totalParticipants < 0) totalParticipants = 0;
  if (['SCHEDULED', 'LIVE', 'COMPLETED'].indexOf(status) === -1) status = 'SCHEDULED';
  if (!title) title = 'ROUND ' + roundNum + ' // ' + khanLocation.toUpperCase();

  var sh = vault.getSheetByName('LeagueRounds');
  var last = sh.getLastRow();
  var incomingId = String(data.roundId || '').trim();
  var foundRow = -1;
  if (incomingId && last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === incomingId) {
        foundRow = 2 + i;
        break;
      }
    }
  }

  var roundId = foundRow !== -1 ? incomingId : ('rnd_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  var rowVals = [
    roundId,
    safeText(season),
    roundNum,
    safeText(title),
    safeText(khanLocation),
    totalParticipants,
    safeText(raceDate),
    status,
    safeText(format),
    safeText(notes),
    nowIso(),
    guard.user.email
  ];

  if (foundRow !== -1) {
    sh.getRange(foundRow, 1, 1, 12).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }

  try { CacheService.getScriptCache().remove('WOTAN_LEAGUE_DATA_V1'); } catch (e) {}
  var payload = getLeagueDataPayload(vault);
  payload.savedRoundId = roundId;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleDeleteLeagueRound(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var roundId = String(data.roundId || '').trim();
  if (!roundId) return jsonResponse({ ok: false, error: 'roundId is required.' });

  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh.getLastRow();
  if (rLast >= 2) {
    var rIds = rSh.getRange(2, 1, rLast - 1, 1).getDisplayValues();
    for (var i = rIds.length - 1; i >= 0; i--) {
      if (String(rIds[i][0] || '').trim() === roundId) {
        rSh.deleteRow(2 + i);
      }
    }
  }

  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh.getLastRow();
  if (resLast >= 2) {
    var resRows = resSh.getRange(2, 1, resLast - 1, 2).getDisplayValues();
    for (var j = resRows.length - 1; j >= 0; j--) {
      if (String(resRows[j][1] || '').trim() === roundId) {
        resSh.deleteRow(2 + j);
      }
    }
  }

  try { CacheService.getScriptCache().remove('WOTAN_LEAGUE_DATA_V1'); } catch (e) {}
  var payload = getLeagueDataPayload(vault);
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleSaveLeagueRoundResults(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var roundId = String(data.roundId || '').trim();
  if (!roundId) return jsonResponse({ ok: false, error: 'Select a race round first.' });

  var rSh = vault.getSheetByName('LeagueRounds');
  var rLast = rSh.getLastRow();
  var roundRow = -1;
  if (rLast >= 2) {
    var rIds = rSh.getRange(2, 1, rLast - 1, 1).getDisplayValues();
    for (var i = 0; i < rIds.length; i++) {
      if (String(rIds[i][0] || '').trim() === roundId) {
        roundRow = 2 + i;
        break;
      }
    }
  }
  if (roundRow === -1) {
    return jsonResponse({ ok: false, error: 'Race round not found: ' + roundId });
  }

  var incoming = Array.isArray(data.results) ? data.results : [];
  var resSh = vault.getSheetByName('LeagueResults');
  var resLast = resSh.getLastRow();
  if (resLast >= 2) {
    var oldRows = resSh.getRange(2, 1, resLast - 1, 2).getDisplayValues();
    for (var j = oldRows.length - 1; j >= 0; j--) {
      if (String(oldRows[j][1] || '').trim() === roundId) {
        resSh.deleteRow(2 + j);
      }
    }
  }

  var ts = nowIso();
  var toInsert = [];
  for (var k = 0; k < incoming.length; k++) {
    var item = incoming[k] || {};
    var nick = String(item.driverNick || '').trim().slice(0, 60);
    if (!nick) continue;
    var pos = Number(item.position || (toInsert.length + 1)) || (toInsert.length + 1);
    var st = String(item.status || 'FINISHED').trim().toUpperCase();
    if (['FINISHED', 'DNF', 'DQ', 'DNS'].indexOf(st) === -1) st = 'FINISHED';
    var f1Points = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
    var pts = st === 'FINISHED' && pos >= 1 && pos <= 10 ? f1Points[pos - 1] : 0;
    var bonus = 0;
    var total = pts;
    toInsert.push([
      'res_' + Date.now() + '_' + k + '_' + Math.floor(Math.random() * 1000),
      roundId,
      pos,
      safeText(nick),
      safeText(String(item.teamOrClan || '').trim().slice(0, 60)),
      safeText(String(item.primaryCar || '').trim().slice(0, 60)),
      pts,
      bonus,
      total,
      st,
      safeText(String(item.notes || '').trim().slice(0, 200)),
      ts
    ]);
  }

  if (toInsert.length > 0) {
    var startRow = resSh.getLastRow() + 1;
    resSh.getRange(startRow, 1, toInsert.length, 12).setValues(toInsert);
  }

  if (data.totalParticipants !== undefined && data.totalParticipants !== null && data.totalParticipants !== '') {
    var tp = Number(data.totalParticipants);
    if (!isNaN(tp) && tp >= 0) {
      rSh.getRange(roundRow, 6).setValue(tp);
      rSh.getRange(roundRow, 11).setValue(ts);
      rSh.getRange(roundRow, 12).setValue(guard.user.email);
    }
  }

  var payload = getLeagueDataPayload(vault);
  payload.savedResultsCount = toInsert.length;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function getInfamousBooksPayload(vault, rawBookKey) {
  var bookFilter = String(rawBookKey || 'all').trim().toLowerCase();
  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh ? sh.getLastRow() : 1;
  var entries = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 11).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var eid = String(r[0] || '').trim();
      var bk = String(r[1] || '').trim().toLowerCase();
      if (!eid || !bk) continue;
      if (bookFilter !== 'all' && bk !== bookFilter) continue;
      entries.push({
        entryId: eid,
        bookKey: bk,
        chapterNum: Number(r[2] || (i + 1)) || (i + 1),
        title: String(r[3] || '').trim(),
        driverNick: String(r[4] || '').trim(),
        vehicle: String(r[5] || '').trim(),
        recordStat: String(r[6] || '').trim(),
        story: String(r[7] || '').trim(),
        season: String(r[8] || 'SEASON 2027').trim(),
        updatedAt: String(r[9] || '').trim(),
        updatedBy: String(r[10] || '').trim()
      });
    }
  }
  entries.sort(function (a, b) {
    if (a.bookKey !== b.bookKey) return String(a.bookKey).localeCompare(String(b.bookKey));
    if (a.chapterNum !== b.chapterNum) return a.chapterNum - b.chapterNum;
    return String(a.entryId).localeCompare(String(b.entryId));
  });
  return {
    ok: true,
    book: bookFilter,
    entries: entries
  };
}

function handleSaveInfamousEntry(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var bookKey = String(data.bookKey || '').trim().toLowerCase();
  if (bookKey !== 'bayview' && bookKey !== 'rockport' && bookKey !== 'khandestine' && bookKey !== 'peak-squad') {
    return jsonResponse({ ok: false, error: 'Select a valid competition.' });
  }
  var title = String(data.title || '').trim().slice(0, 140);
  var driverNick = String(data.driverNick || '').trim().slice(0, 60);
  var vehicle = String(data.vehicle || '').trim().slice(0, 80);
  var recordStat = String(data.recordStat || '').trim().slice(0, 100);
  var story = String(data.story || '').trim().slice(0, 2000);
  var season = String(data.season || 'Season 1').trim().slice(0, 40) || 'Season 1';
  var chapterNum = Number(data.chapterNum || 1) || 1;
  if (!title && !driverNick) {
    return jsonResponse({ ok: false, error: 'Winner nickname or season title is required.' });
  }
  if (!title) title = season + ' Winner';

  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh.getLastRow();
  var incomingId = String(data.entryId || '').trim();
  var foundRow = -1;
  if (incomingId && last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === incomingId) {
        foundRow = 2 + i;
        break;
      }
    }
  }

  var entryId = foundRow !== -1 ? incomingId : ('book_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  var rowVals = [
    entryId,
    bookKey,
    chapterNum,
    safeText(title),
    safeText(driverNick),
    safeText(vehicle),
    safeText(recordStat),
    safeText(story),
    safeText(season),
    nowIso(),
    guard.user.email
  ];
  if (foundRow !== -1) {
    sh.getRange(foundRow, 1, 1, 11).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }

  try { CacheService.getScriptCache().removeAll(['WOTAN_INFAMOUS_V1_all', 'WOTAN_INFAMOUS_V1_' + bookKey]); } catch (e) {}
  var payload = getInfamousBooksPayload(vault, data.returnAll ? 'all' : bookKey);
  payload.savedEntryId = entryId;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleDeleteInfamousEntry(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var entryId = String(data.entryId || '').trim();
  if (!entryId) return jsonResponse({ ok: false, error: 'entryId is required.' });

  var sh = vault.getSheetByName('InfamousBooks');
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '').trim() === entryId) {
        sh.deleteRow(2 + i);
      }
    }
  }

  try { CacheService.getScriptCache().removeAll(['WOTAN_INFAMOUS_V1_all', 'WOTAN_INFAMOUS_V1_bayview', 'WOTAN_INFAMOUS_V1_rockport', 'WOTAN_INFAMOUS_V1_khandestine', 'WOTAN_INFAMOUS_V1_peak-squad']); } catch (e) {}
  var payload = getInfamousBooksPayload(vault, data.returnAll === false ? String(data.bookKey || 'all') : 'all');
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleSaveUserAvatar(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to save your pilot avatar.' });
  }
  var raw = data.avatarConfig || {};
  var sex = String(raw.sex || 'male').trim() === 'female' ? 'female' : 'male';
  var allowedEth = ['caucasian', 'afro', 'east_asian', 'latino', 'south_asian'];
  var ethnicity = allowedEth.indexOf(String(raw.ethnicity || '')) !== -1 ? String(raw.ethnicity) : 'caucasian';
  var allowedHair = ['short', 'long', 'bald'];
  var hair = allowedHair.indexOf(String(raw.hair || '')) !== -1 ? String(raw.hair) : 'short';
  var skinShift = Math.max(-55, Math.min(55, Number(raw.skinShift || 0) || 0));
  var countryName = String(raw.countryName || 'Brazil').trim().slice(0, 80);
  var countryCode = String(raw.countryCode || 'br').trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
  var applyFlag = raw.applyFlag !== false;
  var car1 = ALLOWED_CARS.indexOf(String(raw.car1 || '')) !== -1 ? String(raw.car1) : 'Nissan Skyline GT-R R34';
  var car2 = ALLOWED_CARS.indexOf(String(raw.car2 || '')) !== -1 ? String(raw.car2) : 'Honda Civic Si';
  var hexRe = /^#[0-9a-fA-F]{6}$/;
  var car1Tint = hexRe.test(String(raw.car1Tint || '')) ? String(raw.car1Tint) : '#ffffff';
  var car2Tint = hexRe.test(String(raw.car2Tint || '')) ? String(raw.car2Tint) : '#ffffff';
  var car1TintStrength = Math.max(0, Math.min(100, Number(raw.car1TintStrength !== undefined ? raw.car1TintStrength : 85) || 0));
  var car2TintStrength = Math.max(0, Math.min(100, Number(raw.car2TintStrength !== undefined ? raw.car2TintStrength : 85) || 0));

  var existingProfileConfig = getUserAvatarConfig(vault, user.email) || {};
  var cfgObj = {
    sex: sex,
    ethnicity: ethnicity,
    hair: hair,
    skinShift: skinShift,
    countryName: countryName,
    countryCode: countryCode,
    applyFlag: applyFlag,
    car1: car1,
    car1Tint: car1Tint,
    car1TintStrength: car1TintStrength,
    car2: car2,
    car2Tint: car2Tint,
    car2TintStrength: car2TintStrength,
    carShowcase: Array.isArray(existingProfileConfig.carShowcase) ? existingProfileConfig.carShowcase.slice(0, 3) : ['', '', ''],
    carShowcaseTargetCar: String(existingProfileConfig.carShowcaseTargetCar || ''),
    reflection: String(existingProfileConfig.reflection || '').slice(0, 500),
    spotifyUrl: String(existingProfileConfig.spotifyUrl || '')
  };

  var sh = vault.getSheetByName('UserAvatars');
  var last = sh.getLastRow();
  var targetRow = -1;
  if (last >= 2) {
    var emails = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < emails.length; i++) {
      if (String(emails[i][0] || '').trim().toLowerCase() === user.email) {
        targetRow = 2 + i;
        break;
      }
    }
  }
  var rowVals = [
    user.email, sex, ethnicity, hair, safeText(countryName), countryCode,
    car1, car2, JSON.stringify(cfgObj), nowIso()
  ];
  if (targetRow !== -1) {
    sh.getRange(targetRow, 1, 1, 10).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }
  try {
    if (user.nickname && user.nickname.toLowerCase() !== user.email.toLowerCase()) {
      clearProfileSocialCache_(user.nickname);
      upsertDriverProfileRow_(vault, {
        nickname: user.nickname,
        countryName: countryName,
        countryCode: countryCode,
        car1: car1,
        car2: car2,
        source: 'WEBSITE',
        email: user.email
      });
    }
  } catch (errProf2) {}
  return jsonResponse({ ok: true, user: buildUserPayload(vault, user) });
}

function handleSaveParallaxRig(data) {
  var vault = getVaultSpreadsheet();
  var auth = requireAdminUser(vault, data.sessionToken || '');
  if (!auth.ok) return auth.response;
  var rigConfig = data.parallaxRig;
  if (!rigConfig || typeof rigConfig !== 'object') {
    return jsonResponse({ ok: false, error: 'Missing parallaxRig payload.' });
  }
  var jsonStr = JSON.stringify(rigConfig);
  var sh = vault.getSheetByName('ParallaxRig');
  var last = sh.getLastRow();
  var targetRow = -1;
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim() === 'default') {
        targetRow = 2 + i;
        break;
      }
    }
  }
  var rowVals = ['default', jsonStr, nowIso(), auth.user.email];
  if (targetRow !== -1) {
    sh.getRange(targetRow, 1, 1, 4).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }
  try {
    var rigCache = CacheService.getScriptCache();
    if (jsonStr.length <= 95000) rigCache.put('WOTAN_PARALLAX_RIG_CONFIG_V1', jsonStr, 21600);
    else rigCache.remove('WOTAN_PARALLAX_RIG_CONFIG_V1');
  } catch (_) {}
  return jsonResponse({ ok: true, parallaxRig: rigConfig });
}

function handleSaveBayviewLiveDisplay(data) {
  var vault = getVaultSpreadsheet();
  var auth = requireAdminUser(vault, data.sessionToken || '');
  if (!auth.ok) return auth.response;
  if (String(auth.user.provider || '').trim().toLowerCase() !== 'google') {
    return jsonResponse({ ok: false, adminRequired: true, error: 'Google OAuth owner session required to change Bayview Live display.' });
  }
  if (typeof data.displayLive !== 'boolean') {
    return jsonResponse({ ok: false, error: 'displayLive must be a boolean.' });
  }
  var titleMode = String(data.titleMode || 'goatCup');
  if (titleMode !== 'bayview' && titleMode !== 'goatCup') {
    return jsonResponse({ ok: false, error: 'titleMode must be bayview or goatCup.' });
  }
  var rigConfig = getParallaxRigConfig(vault) || {};
  rigConfig.bayviewLive = Object.assign({}, rigConfig.bayviewLive || {}, { displayLive: data.displayLive, titleMode: titleMode });
  var saved = JSON.parse(handleSaveParallaxRig({ sessionToken: data.sessionToken, parallaxRig: rigConfig }).getContent());
  return jsonResponse(saved);
}

function getMagazinesPayload(vault) {
  var sh = vault.getSheetByName('Magazines');
  var last = sh ? sh.getLastRow() : 1;
  var issues = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 8).getDisplayValues();
    rows.sort(function (a, b) {
      return (Number(a[1] || 0) || 0) - (Number(b[1] || 0) || 0);
    });
    for (var i = 0; i < rows.length; i++) {
      var rawJson = String(rows[i][5] || '').trim();
      if (!rawJson) continue;
      if (rawJson.indexOf('JSON:') === 0) rawJson = rawJson.slice(5);
      try {
        var parsed = JSON.parse(rawJson);
        if (parsed && typeof parsed === 'object' && parsed.id) {
          parsed.updatedAt = String(rows[i][6] || '').trim();
          issues.push(parsed);
        }
      } catch (e) {}
    }
  }
  return {
    ok: true,
    seeded: issues.length > 0,
    issues: issues
  };
}

function getMagazineMediaMapCached_(vault, keys) {
  var requested = (Array.isArray(keys) ? keys : []).map(function (k) { return String(k || '').trim(); }).filter(Boolean).slice(0, 12);
  var media = {};
  if (!requested.length) return media;

  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  var missing = {};
  var missingCount = 0;
  var cacheLookupKeys = [];
  var keyByCacheId = {};
  for (var i = 0; i < requested.length; i++) {
    var rk = requested[i];
    var ck = magazineMediaCacheKey_(rk);
    if (keyByCacheId[ck]) continue;
    cacheLookupKeys.push(ck);
    keyByCacheId[ck] = rk;
  }
  var cachedValues = {};
  if (cache && cacheLookupKeys.length) {
    try { cachedValues = cache.getAll(cacheLookupKeys) || {}; } catch (e2) { cachedValues = {}; }
  }
  for (var ci = 0; ci < cacheLookupKeys.length; ci++) {
    var lKey = cacheLookupKeys[ci];
    var origKey = keyByCacheId[lKey];
    if (Object.prototype.hasOwnProperty.call(cachedValues, lKey) && cachedValues[lKey] !== null) {
      if (cachedValues[lKey] !== '__MISS__') media[origKey] = cachedValues[lKey];
    } else {
      missing[origKey] = true;
      missingCount++;
    }
  }
  if (!missingCount) return media;

  var ss = vault || getVaultSpreadsheetFast_();
  var sh = ss ? ss.getSheetByName('MagazineMedia') : null;
  var last = sh ? sh.getLastRow() : 1;
  var chunksByKey = {};
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 5).getDisplayValues();
    for (var j = 0; j < rows.length; j++) {
      var mk = String(rows[j][0] || '').trim();
      if (!missing[mk]) continue;
      var idx = Number(rows[j][2] || 0) || 0;
      var chunkVal = String(rows[j][4] || '');
      if (chunkVal.indexOf('CHUNK:') === 0) chunkVal = chunkVal.slice(6);
      if (!chunksByKey[mk]) chunksByKey[mk] = [];
      chunksByKey[mk].push({ idx: idx, data: chunkVal });
    }
  }
  for (var key in missing) {
    if (!Object.prototype.hasOwnProperty.call(missing, key)) continue;
    var chunks = chunksByKey[key];
    if (chunks && chunks.length) {
      chunks.sort(function (a, b) { return a.idx - b.idx; });
      var joined = chunks.map(function (c) { return c.data; }).join('');
      media[key] = joined;
      if (cache && joined.length < 90000) {
        try { cache.put(magazineMediaCacheKey_(key), joined, 600); } catch (ePut) {}
      }
    } else if (cache) {
      try { cache.put(magazineMediaCacheKey_(key), '__MISS__', 120); } catch (eMiss) {}
    }
  }
  return media;
}

function getMagazineMediaPayload(vault, rawKeys) {
  var requested = String(rawKeys || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean).slice(0, 12);
  return { ok: true, media: getMagazineMediaMapCached_(vault, requested) };
}

function upsertMagazineMediaRows_(sh, mediaKey, dataUrl, userEmail) {
  var key = String(mediaKey || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  var val = String(dataUrl || '').trim();
  if (!key || val.indexOf('data:image/') !== 0 || val.length > 1500000) return false;

  var mimeMatch = val.match(/^data:([^;]+);/);
  var mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  var last = sh.getLastRow();
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = keys.length - 1; i >= 0; i--) {
      if (String(keys[i][0] || '').trim() === key) {
        sh.deleteRow(2 + i);
      }
    }
  }

  var CHUNK_SIZE = 40000;
  var totalChunks = Math.ceil(val.length / CHUNK_SIZE);
  var ts = nowIso();
  var newRows = [];
  for (var c = 0; c < totalChunks; c++) {
    var slice = val.slice(c * CHUNK_SIZE, (c + 1) * CHUNK_SIZE);
    newRows.push([key, mime, c, totalChunks, 'CHUNK:' + slice, ts, userEmail]);
  }
  if (newRows.length) {
    var startRow = Math.max(2, sh.getLastRow() + 1);
    sh.getRange(startRow, 1, newRows.length, 7).setValues(newRows);
  }
  clearMagazineMediaCache_(key);
  return true;
}

function handleSaveMagazineMedia(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var sh = vault.getSheetByName('MagazineMedia');
  var saved = 0;
  if (data.mediaKey && data.dataUrl) {
    if (upsertMagazineMediaRows_(sh, data.mediaKey, data.dataUrl, guard.user.email)) saved++;
  }
  if (data.media && typeof data.media === 'object') {
    for (var k in data.media) {
      if (Object.prototype.hasOwnProperty.call(data.media, k)) {
        if (upsertMagazineMediaRows_(sh, k, data.media[k], guard.user.email)) saved++;
      }
    }
  }
  return jsonResponse({ ok: true, saved: saved });
}

function sanitizeIssueForSheet_(issue) {
  if (!issue || typeof issue !== 'object' || !issue.id) return null;
  var copy = JSON.parse(JSON.stringify(issue));
  if (copy.qr && copy.qr.dataUrl && String(copy.qr.dataUrl).length > 4000) {
    copy.qr.dataUrl = '';
  }
  if (Array.isArray(copy.pages)) {
    for (var p = 0; p < copy.pages.length; p++) {
      var pg = copy.pages[p];
      if (pg && Array.isArray(pg.slots)) {
        for (var s = 0; s < pg.slots.length; s++) {
          var sl = pg.slots[s];
          if (sl && sl.imageUrl && String(sl.imageUrl).indexOf('data:') === 0 && String(sl.imageUrl).length > 4000) {
            sl.imageUrl = '';
          }
        }
      }
    }
  }
  return copy;
}

function handleSaveMagazines(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var rawIssues = Array.isArray(data.issues) ? data.issues : [];
  if (!rawIssues.length) {
    return jsonResponse({ ok: false, error: 'At least one magazine issue is required.' });
  }

  if (data.media && typeof data.media === 'object') {
    var mSh = vault.getSheetByName('MagazineMedia');
    for (var mk in data.media) {
      if (Object.prototype.hasOwnProperty.call(data.media, mk)) {
        upsertMagazineMediaRows_(mSh, mk, data.media[mk], guard.user.email);
      }
    }
  }

  var sh = vault.getSheetByName('Magazines');
  var last = sh.getLastRow();
  if (last >= 2) {
    sh.deleteRows(2, last - 1);
  }

  var ts = nowIso();
  var rows = [];
  for (var i = 0; i < rawIssues.length; i++) {
    var clean = sanitizeIssueForSheet_(rawIssues[i]);
    if (!clean) continue;
    var jsonStr = JSON.stringify(clean);
    if (jsonStr.length > 48000) {
      return jsonResponse({ ok: false, error: 'Issue "' + String(clean.title || clean.id) + '" exceeded 48KB metadata limit.' });
    }
    rows.push([
      String(clean.id).slice(0, 60),
      i,
      safeText(String(clean.num || '').slice(0, 20)),
      safeText(String(clean.title || '').slice(0, 120)),
      safeText(String(clean.status || 'PUBLISHED').slice(0, 30)),
      'JSON:' + jsonStr,
      ts,
      guard.user.email
    ]);
  }
  if (rows.length) {
    sh.getRange(2, 1, rows.length, 8).setValues(rows);
  }

  var payload = getMagazinesPayload(vault);
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleSaveMagazineIssue(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var clean = sanitizeIssueForSheet_(data.issue);
  if (!clean) return jsonResponse({ ok: false, error: 'Invalid issue payload.' });

  if (data.media && typeof data.media === 'object') {
    var mSh = vault.getSheetByName('MagazineMedia');
    for (var mk in data.media) {
      if (Object.prototype.hasOwnProperty.call(data.media, mk)) {
        upsertMagazineMediaRows_(mSh, mk, data.media[mk], guard.user.email);
      }
    }
  }

  var jsonStr = JSON.stringify(clean);
  if (jsonStr.length > 48000) {
    return jsonResponse({ ok: false, error: 'Issue metadata exceeded 48KB cell limit.' });
  }

  var sh = vault.getSheetByName('Magazines');
  var last = sh.getLastRow();
  var targetRow = -1;
  var sortOrder = Number(data.sortOrder);
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === String(clean.id)) {
        targetRow = 2 + i;
        if (isNaN(sortOrder)) sortOrder = Number(ids[i][1] || i);
        break;
      }
    }
  }
  if (isNaN(sortOrder)) sortOrder = Math.max(0, last - 1);

  var rowVals = [
    String(clean.id).slice(0, 60),
    sortOrder,
    safeText(String(clean.num || '').slice(0, 20)),
    safeText(String(clean.title || '').slice(0, 120)),
    safeText(String(clean.status || 'PUBLISHED').slice(0, 30)),
    'JSON:' + jsonStr,
    nowIso(),
    guard.user.email
  ];
  if (targetRow !== -1) sh.getRange(targetRow, 1, 1, 8).setValues([rowVals]);
  else sh.appendRow(rowVals);

  var payload = getMagazinesPayload(vault);
  payload.savedIssueId = clean.id;
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleDeleteMagazineIssue(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var issueId = String(data.issueId || '').trim();
  if (!issueId) return jsonResponse({ ok: false, error: 'issueId is required.' });

  var sh = vault.getSheetByName('Magazines');
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (String(ids[i][0] || '').trim() === issueId) {
        sh.deleteRow(2 + i);
      }
    }
  }
  var payload = getMagazinesPayload(vault);
  payload.user = buildUserPayload(vault, guard.user);
  return jsonResponse(payload);
}

function handleGenerateMagazineImage(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken);
  if (!guard.ok) return guard.response;

  var promptText = String(data.prompt || '').trim().slice(0, 1800);
  if (!promptText) return jsonResponse({ ok: false, error: 'Prompt is required.' });

  var apiKey = String(data.apiKey || getScriptProp('GEMINI_API_KEY', '')).trim();
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      apiKeyRequired: true,
      error: 'GEMINI_API_KEY não configurada. Informe sua Gemini API Key no painel Nano Banana do Studio CMS.'
    });
  }
  if (data.saveApiKey && data.apiKey) {
    PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', apiKey);
  }

  var aspectRatio = String(data.aspectRatio || '3:4').trim() || '3:4';
  var models = ['gemini-3.1-flash-image', 'gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image'];
  var lastErr = 'Image generation failed.';

  for (var m = 0; m < models.length; m++) {
    var model = models[m];
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
    var reqBody = {
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: aspectRatio }
      }
    };
    try {
      var res = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        headers: { 'x-goog-api-key': apiKey },
        payload: JSON.stringify(reqBody),
        muteHttpExceptions: true
      });
      var code = res.getResponseCode();
      var parsed = JSON.parse(res.getContentText() || '{}');
      if (code >= 200 && code < 300) {
        var parts = (parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts) || [];
        for (var p = 0; p < parts.length; p++) {
          if (parts[p].inlineData && parts[p].inlineData.data) {
            var mime = parts[p].inlineData.mimeType || 'image/png';
            return jsonResponse({
              ok: true,
              modelUsed: model,
              hasGeminiKey: Boolean(getScriptProp('GEMINI_API_KEY', '')),
              dataUrl: 'data:' + mime + ';base64,' + parts[p].inlineData.data
            });
          }
        }
        lastErr = 'Modelo ' + model + ' respondeu sem imagem.';
      } else {
        lastErr = (parsed.error && parsed.error.message) ? parsed.error.message : ('HTTP ' + code);
        if (code === 401 || code === 403) break;
      }
    } catch (err) {
      lastErr = String(err).replace(/key=[^&\s]+/gi, 'key=[REDACTED]');
    }
  }
  return jsonResponse({ ok: false, error: lastErr });
}

function getPageAnalyticsSheet_(vault) {
  var sh = vault.getSheetByName('PageAnalytics');
  if (!sh) sh = ensureSheetHeaders(vault, 'PageAnalytics', ['PagePath', 'Views', 'TotalTimeMs', 'LastViewAt', 'UpdatedAt']);
  return sh;
}

function getPageHeatmapSheet_(vault) {
  var sh = vault.getSheetByName('PageHeatmap');
  if (!sh) sh = ensureSheetHeaders(vault, 'PageHeatmap', ['BucketType', 'BucketKey', 'Hits', 'UpdatedAt']);
  return sh;
}

function getRecentVisitsSheet_(vault) {
  var sh = vault.getSheetByName('RecentVisits');
  if (!sh) sh = ensureSheetHeaders(vault, 'RecentVisits', ['Timestamp', 'PagePath', 'Country', 'Source', 'Lang', 'Tz', 'HourBRT']);
  return sh;
}

function normalizeAnalyticsPath_(rawPath) {
  var p = String(rawPath || '').trim().toLowerCase();
  var qIdx = p.indexOf('?');
  if (qIdx !== -1) p = p.slice(0, qIdx);
  var hIdx = p.indexOf('#');
  if (hIdx !== -1) p = p.slice(0, hIdx);
  p = p.replace(/index\.html$/i, '');
  if (!p) p = '/';
  if (p.charAt(0) !== '/') p = '/' + p;
  if (p.charAt(p.length - 1) !== '/') p += '/';
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 80 || !/^\/[a-z0-9_\-\/]*$/.test(p)) return '';
  if (p === '/status/' || p === '/admin/' || p.indexOf('/status/') === 0 || p.indexOf('/admin/') === 0) return '';
  return p;
}

function normalizeAnalyticsCountry_(rawCode) {
  var cc = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  return cc.length === 2 ? cc : 'UN';
}

function normalizeAnalyticsSource_(rawSource) {
  var s = String(rawSource || '').trim().slice(0, 48).replace(/[\r\n\t]+/g, ' ');
  return s || 'Direct / Bookmark';
}

function bumpHeatmapBuckets_(vault, updates, ts) {
  var sh = getPageHeatmapSheet_(vault);
  var last = sh.getLastRow();
  var rows = last >= 2 ? sh.getRange(2, 1, last - 1, 4).getDisplayValues() : [];
  var idxMap = {};
  for (var i = 0; i < rows.length; i++) {
    var bt = String(rows[i][0] || '').trim();
    var bk = String(rows[i][1] || '').trim();
    if (bt && bk) idxMap[bt + '|' + bk] = i;
  }
  for (var u = 0; u < updates.length; u++) {
    var item = updates[u];
    var mapKey = item.type + '|' + item.key;
    if (Object.prototype.hasOwnProperty.call(idxMap, mapKey)) {
      var rIdx = idxMap[mapKey];
      var curHits = Math.max(0, Number(rows[rIdx][2] || 0) || 0) + 1;
      rows[rIdx] = [item.type, item.key, curHits, ts];
      sh.getRange(2 + rIdx, 1, 1, 4).setValues([[item.type, item.key, curHits, ts]]);
    } else {
      sh.appendRow([item.type, item.key, 1, ts]);
      idxMap[mapKey] = rows.length;
      rows.push([item.type, item.key, 1, ts]);
    }
  }
}

function handleTrackPageView_(data) {
  var pagePath = normalizeAnalyticsPath_(data.pagePath || data.path || '');
  if (!pagePath) return jsonResponse({ ok: true, ignored: true, reason: 'path' });

  var eventType = String(data.eventType || 'join').trim().toLowerCase();
  if (eventType !== 'join' && eventType !== 'heartbeat' && eventType !== 'leave') {
    eventType = 'join';
  }

  var visitId = String(data.visitId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  var deltaMs = Math.round(Number(data.deltaMs || 0) || 0);
  if (deltaMs < 0) deltaMs = 0;
  if (deltaMs > 120000) deltaMs = 120000;

  var vault = getVaultSpreadsheetFast_();
  var sessionToken = String(data.sessionToken || '').trim();
  if (sessionToken) {
    var viewer = resolveSession(vault, sessionToken);
    if (viewer && (isAdminUser(viewer) || String(viewer.email || '').trim().toLowerCase() === TEST_OWNER_EMAIL)) {
      return jsonResponse({ ok: true, ignored: true, reason: 'admin' });
    }
  }

  var isNewJoin = false;
  if (eventType === 'join') {
    if (visitId) {
      try {
        var cache = CacheService.getScriptCache();
        var joinKey = 'WOTAN_PV_JOIN_' + visitId;
        if (cache.get(joinKey) === '1') {
          isNewJoin = false;
        } else {
          cache.put(joinKey, '1', 21600);
          isNewJoin = true;
        }
      } catch (eCache) {
        isNewJoin = true;
      }
    } else {
      isNewJoin = true;
    }
  }

  if (!isNewJoin && deltaMs < 1000) {
    return jsonResponse({ ok: true, skipped: true });
  }

  var sh = getPageAnalyticsSheet_(vault);
  var last = sh.getLastRow();
  var rowNum = -1;
  var curViews = 0;
  var curTimeMs = 0;
  var curLastView = '';
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 5).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === pagePath) {
        rowNum = 2 + i;
        curViews = Math.max(0, Number(rows[i][1] || 0) || 0);
        curTimeMs = Math.max(0, Number(rows[i][2] || 0) || 0);
        curLastView = String(rows[i][3] || '').trim();
        break;
      }
    }
  }

  var now = new Date();
  var ts = now.toISOString();
  var nextViews = curViews + (isNewJoin ? 1 : 0);
  var nextTimeMs = curTimeMs + deltaMs;
  var nextLastView = isNewJoin ? ts : (curLastView || ts);
  if (rowNum > 0) {
    sh.getRange(rowNum, 1, 1, 5).setValues([[pagePath, nextViews, nextTimeMs, nextLastView, ts]]);
  } else {
    sh.appendRow([pagePath, nextViews, nextTimeMs, nextLastView, ts]);
  }

  if (isNewJoin) {
    try {
      var brtDate = new Date(now.getTime() - 3 * 3600000);
      var brtDow = brtDate.getUTCDay(); // 0=Dom, 1=Seg .. 6=Sab
      var brtHour = brtDate.getUTCHours(); // 0..23 BRT
      var hourKey = 'd' + String(brtDow) + '_h' + String(brtHour);
      var countryCode = normalizeAnalyticsCountry_(data.country);
      var sourceLabel = normalizeAnalyticsSource_(data.source || data.referrer);
      var lang = String(data.lang || '').trim().slice(0, 16);
      var tz = String(data.tz || '').trim().slice(0, 48);
      bumpHeatmapBuckets_(vault, [
        { type: 'hour', key: hourKey },
        { type: 'country', key: countryCode },
        { type: 'source', key: sourceLabel }
      ], ts);
      var rvSh = getRecentVisitsSheet_(vault);
      rvSh.appendRow([ts, pagePath, countryCode, sourceLabel, lang, tz, String(brtHour)]);
      var rvLast = rvSh.getLastRow();
      if (rvLast > 55) {
        rvSh.deleteRows(2, rvLast - 51);
      }
    } catch (eHm) {}
  }

  return jsonResponse({ ok: true, pagePath: pagePath, joined: isNewJoin });
}

function handleGetPageAnalytics_(data) {
  var vault = getVaultSpreadsheetFast_();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;

  var sh = getPageAnalyticsSheet_(vault);
  var last = sh.getLastRow();
  var pages = [];
  var totalViews = 0;
  var totalTimeMs = 0;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 5).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var path = String(rows[i][0] || '').trim();
      if (!path) continue;
      var views = Math.max(0, Number(rows[i][1] || 0) || 0);
      var timeMs = Math.max(0, Number(rows[i][2] || 0) || 0);
      totalViews += views;
      totalTimeMs += timeMs;
      pages.push({
        pagePath: path,
        views: views,
        totalTimeMs: timeMs,
        avgTimeMs: views > 0 ? Math.round(timeMs / views) : 0,
        lastViewAt: String(rows[i][3] || '').trim(),
        updatedAt: String(rows[i][4] || '').trim()
      });
    }
  }
  pages.sort(function (a, b) {
    return (b.views - a.views) || (b.totalTimeMs - a.totalTimeMs) || a.pagePath.localeCompare(b.pagePath);
  });

  var matrix = [];
  var byHour = [];
  var byDay = [0, 0, 0, 0, 0, 0, 0];
  for (var d = 0; d < 7; d++) {
    var row = [];
    for (var h = 0; h < 24; h++) row.push(0);
    matrix.push(row);
  }
  for (var hh = 0; hh < 24; hh++) byHour.push(0);
  var maxCell = 0;
  var countryRows = [];
  var sourceRows = [];
  var totalCountryHits = 0;
  var totalSourceHits = 0;

  var hmSh = getPageHeatmapSheet_(vault);
  var hmLast = hmSh.getLastRow();
  if (hmLast >= 2) {
    var hmData = hmSh.getRange(2, 1, hmLast - 1, 4).getDisplayValues();
    for (var m = 0; m < hmData.length; m++) {
      var bType = String(hmData[m][0] || '').trim();
      var bKey = String(hmData[m][1] || '').trim();
      var hits = Math.max(0, Number(hmData[m][2] || 0) || 0);
      if (!bType || !bKey || !hits) continue;
      if (bType === 'hour') {
        var mt = bKey.match(/^d(\d)_h(\d{1,2})$/);
        if (mt) {
          var dow = Number(mt[1]);
          var hr = Number(mt[2]);
          if (dow >= 0 && dow <= 6 && hr >= 0 && hr <= 23) {
            matrix[dow][hr] += hits;
            byHour[hr] += hits;
            byDay[dow] += hits;
            if (matrix[dow][hr] > maxCell) maxCell = matrix[dow][hr];
          }
        }
      } else if (bType === 'country') {
        totalCountryHits += hits;
        countryRows.push({ code: bKey, views: hits });
      } else if (bType === 'source') {
        totalSourceHits += hits;
        sourceRows.push({ source: bKey, views: hits });
      }
    }
  }
  countryRows.sort(function (a, b) { return (b.views - a.views) || a.code.localeCompare(b.code); });
  sourceRows.sort(function (a, b) { return (b.views - a.views) || a.source.localeCompare(b.source); });
  for (var ci = 0; ci < countryRows.length; ci++) {
    countryRows[ci].sharePct = totalCountryHits > 0 ? Math.round((countryRows[ci].views / totalCountryHits) * 1000) / 10 : 0;
  }
  for (var si = 0; si < sourceRows.length; si++) {
    sourceRows[si].sharePct = totalSourceHits > 0 ? Math.round((sourceRows[si].views / totalSourceHits) * 1000) / 10 : 0;
  }

  var recent = [];
  var rvSh = getRecentVisitsSheet_(vault);
  var rvLast = rvSh.getLastRow();
  if (rvLast >= 2) {
    var rvRows = rvSh.getRange(2, 1, rvLast - 1, 7).getDisplayValues();
    for (var r = rvRows.length - 1; r >= 0 && recent.length < 25; r--) {
      var rTs = String(rvRows[r][0] || '').trim();
      if (!rTs) continue;
      recent.push({
        at: rTs,
        pagePath: String(rvRows[r][1] || '').trim(),
        country: String(rvRows[r][2] || 'UN').trim(),
        source: String(rvRows[r][3] || 'Direct / Bookmark').trim(),
        lang: String(rvRows[r][4] || '').trim(),
        tz: String(rvRows[r][5] || '').trim()
      });
    }
  }

  return jsonResponse({
    ok: true,
    pages: pages,
    totals: {
      pagesCount: pages.length,
      views: totalViews,
      totalTimeMs: totalTimeMs,
      avgTimeMs: totalViews > 0 ? Math.round(totalTimeMs / totalViews) : 0
    },
    heatmap: {
      matrix: matrix,
      maxCell: maxCell,
      byHour: byHour,
      byDay: byDay,
      tzLabel: 'BRT (UTC-03:00)'
    },
    countries: countryRows,
    sources: sourceRows,
    recent: recent,
    excludedAdmin: TEST_OWNER_EMAIL,
    generatedAt: nowIso()
  });
}

function handleResetPageAnalytics_(data) {
  var vault = getVaultSpreadsheetFast_();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;

  var sh = getPageAnalyticsSheet_(vault);
  if (sh.getLastRow() >= 2) sh.deleteRows(2, sh.getLastRow() - 1);
  var hmSh = getPageHeatmapSheet_(vault);
  if (hmSh.getLastRow() >= 2) hmSh.deleteRows(2, hmSh.getLastRow() - 1);
  var rvSh = getRecentVisitsSheet_(vault);
  if (rvSh.getLastRow() >= 2) rvSh.deleteRows(2, rvSh.getLastRow() - 1);
  return jsonResponse({ ok: true, resetAt: nowIso() });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var action = String(data.action || 'registerRace').trim();
    var isReadOnlyPost = (action === 'getPageAnalytics' || action === 'listSuggestions' || action === 'listSaveRewardCodes' || action === 'liveApiStatus' || action === 'adminListLiveApiKeys' || action === 'getSoulCollectorState');
    if (!isReadOnlyPost) {
      lock.waitLock(12000);
      lockAcquired = true;
    }


    var excommPostBlock = excommGuardPost_(data, action);
    if (excommPostBlock) return excommPostBlock;
    if (action === 'syncDiscordRegistration' || action === 'syncDiscordRosterBatch') return handleDiscordRosterSyncPost_(data);
    if (action === 'discordGeneratePlayerClaimCode') return handleDiscordGeneratePlayerClaimCode_(data);
    if (action === 'manualGeneratePlayerClaimCode') return handleManualGeneratePlayerClaimCode_(data);
    if (action === 'syncDriverProfile') return handleSyncDriverProfilePost_(data);
    if (action === 'syncChatDriverProfile') return handleSyncChatDriverProfilePost_(data);
    if (action === 'syncIngameTournamentRegistration') return handleSyncIngameTournamentRegistration_(data);
    if (action === 'changeDriverCar') return handleChangeDriverCarPost_(data);
    if (action === 'claimDriverProfile') return handleClaimDriverProfilePost(data);
    if (action === 'listSaveRewardCodes') return handleListSaveRewardCodes(data);
    if (action === 'createSaveRewardCodes') return handleCreateSaveRewardCodes(data);
    if (action === 'redeemSaveRewardCode') return handleRedeemSaveRewardCode(data);
    if (action === 'validateSaveRewardGrant') return handleValidateSaveRewardGrant(data);
    if (action === 'claimSaveReward') return handleClaimSaveReward(data);
    if (action === 'createCrew') return handleCreateCrew(data);
    if (action === 'saveCrewLogo') return handleSaveCrewLogo(data);
    if (action === 'pollAuth') return handlePollAuthPost(data);
    if (action === 'oauthCallback') return handleOAuthCallbackPost(data);
    if (action === 'googleLogin') return handleGoogleLoginPost(data);
    if (action === 'emailRegister') return handleEmailRegisterPost(data);
    if (action === 'emailLogin') return handleEmailLoginPost(data);
    if (action === 'generatePlayerClaimCode') return handleGeneratePlayerClaimCode_(data);
    if (action === 'redeemPlayerClaimCode') return handleRedeemPlayerClaimCode_(data);
    if (action === 'verifyPlayerClaimCode') return handleVerifyPlayerClaimCodeForLogin_(data);
    if (action === 'setPlayerClaimPassword') return handleSetPlayerClaimPasswordForLogin_(data);
    if (action === 'setNickname') return handleSetNicknamePost(data);
    if (action === 'saveUserAvatar') return handleSaveUserAvatar(data);
    if (action === 'saveProfileCarImages') return handleSaveProfileCarImages_(data);
    if (action === 'savePilotProfileDetails' || action === 'saveProfileFeatured') return handleSavePilotProfileDetails_(data);
    if (action === 'reportPilotProfile') return handleReportPilotProfile_(data);
    if (action === 'saveParallaxRig') return handleSaveParallaxRig(data);
    if (action === 'saveBayviewLiveDisplay') return handleSaveBayviewLiveDisplay(data);
    if (action === 'toggleLike') return handleToggleLikePost(data);
    if (action === 'toggleProfileReaction') return handleToggleProfileReaction_(data);
    if (action === 'communityChatSend') return handleCommunityChatPost_(data);
    if (action === 'communityChatDelete' || action === 'communityChatBan' || action === 'communityChatSlowMode') return handleCommunityChatModeration_(data);
    if (action === 'postComment') return handlePostComment(data);
    if (action === 'toggleCommentLike') return handleToggleCommentLike(data);
    if (action === 'deleteComment') return handleDeleteComment(data);
    if (action === 'claimItem') return handleClaimItemPost(data);
    if (action === 'saveLeagueRound') return handleSaveLeagueRound(data);
    if (action === 'deleteLeagueRound') return handleDeleteLeagueRound(data);
    if (action === 'saveLeagueRoundResults') return handleSaveLeagueRoundResults(data);
    if (action === 'saveInfamousEntry') return handleSaveInfamousEntry(data);
    if (action === 'deleteInfamousEntry') return handleDeleteInfamousEntry(data);
    if (action === 'saveMagazines') return handleSaveMagazines(data);
    if (action === 'saveMagazineIssue') return handleSaveMagazineIssue(data);
    if (action === 'deleteMagazineIssue') return handleDeleteMagazineIssue(data);
    if (action === 'saveMagazineMedia') return handleSaveMagazineMedia(data);
    if (action === 'generateMagazineImage') return handleGenerateMagazineImage(data);
    if (action === 'saveEventSeason') return handleSaveEventSeason(data);
    if (action === 'saveDvdsConfig') return handleSaveDvdsConfig(data);
    if (action === 'deleteRaceEntry') return handleDeleteRaceEntry(data);
    if (action === 'submitSuggestion') return handleSubmitSuggestion(data);
    if (action === 'listSuggestions') return handleListSuggestions(data);
    if (action === 'trackPageView') return handleTrackPageView_(data);
    if (action === 'getPageAnalytics') return handleGetPageAnalytics_(data);
    if (action === 'resetPageAnalytics') return handleResetPageAnalytics_(data);
    if (action === 'liveApiStatus') return handleLiveApiStatus_(data);
    if (action === 'mintLiveApiKey') return handleMintLiveApiKey_(data);
    if (action === 'revokeOwnLiveApiKey') return handleRevokeOwnLiveApiKey_(data);
    if (action === 'verifyLiveApiKey') return handleVerifyLiveApiKey_(data);
    if (action === 'adminListLiveApiKeys') return handleAdminListLiveApiKeys_(data);
    if (action === 'adminMintLiveApiKey') return handleAdminMintLiveApiKey_(data);
    if (action === 'adminRevokeLiveApiKey') return handleAdminRevokeLiveApiKey_(data);
    if (action === 'adminUnbindLiveApiKey') return handleAdminUnbindLiveApiKey_(data);
    if (action === 'adminSetLiveSyncSecret') return handleAdminSetLiveSyncSecret_(data);
    if (action === 'savePlayerCarBlueprint') return handleSavePlayerCarBlueprintSite_(data);
    if (action === 'savePlate') return handleSavePlateSite_(data);
    if (action === 'discordSavePlayerCarBlueprint') return handleDiscordSavePlayerCarBlueprint_(data);
    if (action === 'forgeBattleCard') return jsonResponse(handleForgeBattleCardPost_(data));
    if (action === 'getNotifications') return jsonResponse(handleGetNotificationsPost_(data));
    if (action === 'markNotificationsRead') return jsonResponse(handleMarkNotificationsReadPost_(data));
    if (action === 'adminMigrateBugDuplicatePassword') return handleAdminMigrateBugDuplicatePassword_(data);
    if (action === 'adminSendNotification') return jsonResponse(handleAdminSendNotificationPost_(data));
    if (action === 'adminListNotifications') return jsonResponse(handleAdminListNotificationsPost_(data));
    if (action === 'recordBattleCardMatch') return jsonResponse(handleRecordBattleCardMatchPost_(data));
    if (action === 'createDeadInvite') return jsonResponse(handleCreateDeadInvitePost_(data));
    if (action === 'respondDeadInvite') return jsonResponse(handleRespondDeadInvitePost_(data));
    if (action === 'recordDeadInviteRace') return jsonResponse(handleRecordDeadInviteRacePost_(data));
    if (action === 'getSoulCollectorState') return handleGetSoulCollectorState_(data);
    if (action === 'collectSoul') return handleCollectSoul_(data);
    if (action === 'targetHandshake') return handleTargetHandshake_(data);
    if (action === 'markTarget') return handleMarkTarget_(data);

    var eventKey = String(data.event || '').trim();
    var cfg = SHEETS_CONFIG[eventKey];
    if (!cfg) {
      return jsonResponse({ ok: false, error: 'Invalid tournament selected.' });
    }

    var nickname = String(data.nickname || '').trim().slice(0, 60);
    var discord = String(data.discord || '').trim().slice(0, 60);
    var nationality = String(data.nationality || '').trim().slice(0, 60);
    var primaryCar = String(data.primaryCar || '').trim();
    var backupCar = String(data.backupCar || '').trim();
    var primaryCarTint = String(data.primaryCarTint || '').trim().toLowerCase();
    var backupCarTint = String(data.backupCarTint || '').trim().toLowerCase();
    var bestUtc = String(data.bestUtc || '').trim();
    var crewId = String(data.crewId || '').trim();

    if (!nickname || !discord || !nationality || !primaryCar || !backupCar || !primaryCarTint || !backupCarTint || !bestUtc) {
      return jsonResponse({ ok: false, error: 'All registration fields, including both car colors, are required.' });
    }
    var selectedCrew = null;
    if (eventKey === 'league2027' && crewId) {
      var publicCrews = getCrewList_(getVaultSpreadsheet(), eventKey);
      for (var ci = 0; ci < publicCrews.length; ci++) if (publicCrews[ci].crewId === crewId) selectedCrew = publicCrews[ci];
      if (!selectedCrew) return jsonResponse({ ok:false, error:'Select an available crew.' });
    }
    if (ALLOWED_CARS.indexOf(primaryCar) === -1 || ALLOWED_CARS.indexOf(backupCar) === -1) {
      return jsonResponse({ ok: false, error: 'Invalid car selection.' });
    }
    if (RACE_CAR_TINT_PRESETS_.indexOf(primaryCarTint) === -1 || RACE_CAR_TINT_PRESETS_.indexOf(backupCarTint) === -1) {
      return jsonResponse({ ok: false, error: 'Choose a valid preset color for both cars.' });
    }
    if (ALLOWED_UTC.indexOf(bestUtc) === -1) {
      return jsonResponse({ ok: false, error: 'Invalid UTC time window.' });
    }
    if (!checkRateLimit_('race_global_' + eventKey, 30, 60) || !checkRateLimit_('race_' + eventKey + '_' + nickname.toLowerCase(), 4, 300)) {
      return jsonResponse({ ok: false, error: 'Too many registration requests. Please wait a moment and try again.' });
    }

    var ss = getEventSpreadsheet(eventKey);
    var vault = getVaultSpreadsheet();
    var activeSeason = getEventCurrentSeason_(vault, eventKey);
    var sheet = getEventSeasonSheet_(ss, activeSeason, true);
    if (!sheet) {
      return jsonResponse({ ok: false, error: 'Entries tab not found.' });
    }

    var maxCheckRows = Math.max(sheet.getMaxRows() - 6, 50);
    var colB = sheet.getRange(7, 2, maxCheckRows, 1).getDisplayValues();
    var targetRow = -1;
    var nickLower = nickname.toLowerCase();

    for (var i = 0; i < colB.length; i++) {
      var existing = String(colB[i][0] || '').trim();
      if (existing.toLowerCase() === nickLower) {
        var retryUser = (data.sessionToken && data.linkAccount !== false) ? resolveSession(vault, data.sessionToken) : null;
        if (retryUser && String(retryUser.nickname || '').trim().toLowerCase() === nickLower) {
          var retrySeasonLink = eventKey + '_s' + activeSeason;
          var retryLinks = vault.getSheetByName('RaceLinks');
          var retryLinkLast = retryLinks.getLastRow();
          var retryLinkRows = retryLinkLast >= 2 ? retryLinks.getRange(2, 1, retryLinkLast - 1, 3).getDisplayValues() : [];
          var hasRetryLink = retryLinkRows.some(function(row) {
            return String(row[0] || '').trim() === retrySeasonLink &&
              String(row[1] || '').trim().toLowerCase() === nickLower &&
              String(row[2] || '').trim().toLowerCase() === String(retryUser.email || '').trim().toLowerCase();
          });
          if (!hasRetryLink) retryLinks.appendRow([retrySeasonLink, safeText(nickname), retryUser.email, nowIso()]);
          var resumed = getEntriesPayload(eventKey, activeSeason);
          resumed.insertedRow = 7 + i;
          resumed.resumedExistingRegistration = true;
          return jsonResponse(resumed);
        }
        return jsonResponse({
          ok: false,
          error: 'Racer "' + nickname + '" is already registered in Season ' + activeSeason + '.'
        });
      }
      if (!existing && targetRow === -1) {
        targetRow = 7 + i;
      }
    }

    if (targetRow === -1) {
      targetRow = sheet.getMaxRows() + 1;
    }

    sheet.getRange(targetRow, 2, 1, 8).setValues([[
      safeText(nickname),
      safeText(discord),
      safeText(nationality),
      primaryCar,
      backupCar,
      bestUtc,
      primaryCarTint,
      backupCarTint
    ]]);
    sheet.getRange(targetRow, 10, 1, 2).setValues([['WEBSITE', '']]);

    if (selectedCrew) {
      var membersSheet = vault.getSheetByName('CrewMemberships');
      var memberLast = membersSheet.getLastRow();
      var existingMembers = memberLast >= 2 ? membersSheet.getRange(2, 1, memberLast - 1, 7).getDisplayValues() : [];
      var crewSlot = 0;
      for (var mi = 0; mi < existingMembers.length; mi++) {
        if (String(existingMembers[mi][0]) === eventKey && Number(existingMembers[mi][1]) === activeSeason && String(existingMembers[mi][2]) === crewId) crewSlot++;
      }
      var platoon = Math.floor(crewSlot / 10) + 1;
      var role = (crewSlot % 10) < 5 ? 'STARTER' : 'RESERVE';
      membersSheet.appendRow([eventKey, activeSeason, crewId, safeText(nickname), platoon, role, nowIso()]);
    }

    if (data.sessionToken && data.linkAccount !== false) {
      var authUser = resolveSession(vault, data.sessionToken);
      if (authUser) {
        vault.getSheetByName('RaceLinks').appendRow([eventKey + '_s' + activeSeason, safeText(nickname), authUser.email, nowIso()]);
      }
    }

    clearEntriesCache_(eventKey);
    var updated = getEntriesPayload(eventKey, activeSeason);
    updated.insertedRow = targetRow;
    return jsonResponse(updated);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Server error: ' + String(err) });
  } finally {
    if (lockAcquired) {
      try { lock.releaseLock(); } catch (eRel) {}
    }
  }
}


function clearDriverProfilesCache_() {
  try {
    CacheService.getScriptCache().remove('WOTAN_DRIVER_PROFILES_V1');
  } catch (e) {}
}

var PROFILE_COUNTRY_CODES_ = {"afghanistan":"af","åland islands":"ax","albania":"al","algeria":"dz","american samoa":"as","andorra":"ad","angola":"ao","anguilla":"ai","antigua & barbuda":"ag","argentina":"ar","armenia":"am","aruba":"aw","australia":"au","austria":"at","azerbaijan":"az","bahamas":"bs","bahrain":"bh","bangladesh":"bd","barbados":"bb","belarus":"by","belgium":"be","belize":"bz","benin":"bj","bermuda":"bm","bhutan":"bt","bolivia":"bo","bosnia & herzegovina":"ba","botswana":"bw","brazil":"br","british virgin islands":"vg","brunei":"bn","bulgaria":"bg","burkina faso":"bf","burundi":"bi","cambodia":"kh","cameroon":"cm","canada":"ca","cape verde":"cv","cayman islands":"ky","chad":"td","chile":"cl","china":"cn","christmas island":"cx","cocos (keeling) islands":"cc","colombia":"co","comoros":"km","congo - brazzaville":"cg","congo - kinshasa":"cd","cook islands":"ck","costa rica":"cr","côte d’ivoire":"ci","croatia":"hr","cuba":"cu","curaçao":"cw","cyprus":"cy","czechia":"cz","denmark":"dk","djibouti":"dj","dominica":"dm","dominican republic":"do","ecuador":"ec","egypt":"eg","el salvador":"sv","equatorial guinea":"gq","eritrea":"er","estonia":"ee","eswatini":"sz","ethiopia":"et","falkland islands":"fk","faroe islands":"fo","fiji":"fj","finland":"fi","france":"fr","french guiana":"gf","gabon":"ga","gambia":"gm","georgia":"ge","germany":"de","ghana":"gh","gibraltar":"gi","greece":"gr","greenland":"gl","grenada":"gd","guadeloupe":"gp","guam":"gu","guatemala":"gt","guernsey":"gg","guinea":"gn","guinea-bissau":"gw","guyana":"gy","haiti":"ht","honduras":"hn","hong kong sar china":"hk","hungary":"hu","iceland":"is","india":"in","indonesia":"id","iran":"ir","iraq":"iq","ireland":"ie","isle of man":"im","israel":"il","italy":"it","jamaica":"jm","japan":"jp","jersey":"je","jordan":"jo","kazakhstan":"kz","kenya":"ke","kiribati":"ki","kosovo":"xk","kuwait":"kw","kyrgyzstan":"kg","laos":"la","latvia":"lv","lebanon":"lb","lesotho":"ls","liberia":"lr","libya":"ly","liechtenstein":"li","lithuania":"lt","luxembourg":"lu","macao sar china":"mo","madagascar":"mg","malawi":"mw","malaysia":"my","maldives":"mv","mali":"ml","malta":"mt","marshall islands":"mh","martinique":"mq","mauritania":"mr","mauritius":"mu","mayotte":"yt","mexico":"mx","micronesia":"fm","moldova":"md","monaco":"mc","mongolia":"mn","montenegro":"me","montserrat":"ms","morocco":"ma","mozambique":"mz","myanmar (burma)":"mm","namibia":"na","nauru":"nr","nepal":"np","netherlands":"nl","new caledonia":"nc","new zealand":"nz","nicaragua":"ni","niger":"ne","nigeria":"ng","niue":"nu","norfolk island":"nf","north korea":"kp","north macedonia":"mk","northern mariana islands":"mp","norway":"no","oman":"om","pakistan":"pk","palau":"pw","palestinian territories":"ps","panama":"pa","papua new guinea":"pg","paraguay":"py","peru":"pe","philippines":"ph","pitcairn islands":"pn","poland":"pl","portugal":"pt","puerto rico":"pr","qatar":"qa","réunion":"re","romania":"ro","russia":"ru","rwanda":"rw","samoa":"ws","san marino":"sm","são tomé & príncipe":"st","saudi arabia":"sa","senegal":"sn","serbia":"rs","seychelles":"sc","sierra leone":"sl","singapore":"sg","sint maarten":"sx","slovakia":"sk","slovenia":"si","solomon islands":"sb","somalia":"so","south korea":"kr","south sudan":"ss","spain":"es","sri lanka":"lk","st. barthélemy":"bl","st. helena":"sh","st. kitts & nevis":"kn","st. lucia":"lc","st. martin":"mf","st. pierre & miquelon":"pm","st. vincent & grenadines":"vc","sudan":"sd","suriname":"sr","svalbard & jan mayen":"sj","sweden":"se","switzerland":"ch","syria":"sy","taiwan":"tw","tajikistan":"tj","tanzania":"tz","thailand":"th","timor-leste":"tl","togo":"tg","tokelau":"tk","tonga":"to","trinidad & tobago":"tt","tunisia":"tn","turkey":"tr","turkmenistan":"tm","turks & caicos islands":"tc","tuvalu":"tv","u.s. virgin islands":"vi","uganda":"ug","ukraine":"ua","united arab emirates":"ae","united kingdom":"gb","united states":"us","uruguay":"uy","uzbekistan":"uz","vanuatu":"vu","vatican city":"va","venezuela":"ve","vietnam":"vn","wallis & futuna":"wf","western sahara":"eh","yemen":"ye","zambia":"zm","zimbabwe":"zw"};
var PROFILE_COUNTRY_ALIASES_ = {"south african":"za","u.s.a.":"us","czech republic":"cz","palestine":"ps","scotland":"gb-sct","korea":"kr","brasil":"br","south africa":"za","holland":"nl","united states of america":"us","wales":"gb-wls","republic of korea":"kr","bosnia and herzegovina":"ba","cote divoire":"ci","mzansi":"za","uk":"gb","sa":"za","england":"gb-eng","zaf":"za","usa":"us","turkiye":"tr","s a":"za","great britain":"gb"};
function profileCountryCodeFromName_(countryName) {
  var clean = String(countryName || '').trim().replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '').toLowerCase();
  return String(PROFILE_COUNTRY_CODES_[clean] || PROFILE_COUNTRY_ALIASES_[clean] || '').toLowerCase();
}

function normalizeProfileCountryCode_(countryName, explicitCode) {
  var byName = profileCountryCodeFromName_(countryName);
  if (byName) return byName;
  var code = String(explicitCode || '').trim().toLowerCase().replace(/[^a-z-]/g, '').slice(0, 8);
  if (/^[a-z]{2}(?:-[a-z]{3})?$/.test(code)) return code;
  var raw = String(countryName || '').trim();
  if (!raw) return '';
  try {
    var chars = Array.from(raw);
    if (chars.length >= 2) {
      var c0 = chars[0].codePointAt(0);
      var c1 = chars[1].codePointAt(0);
      if (c0 >= 0x1F1E6 && c0 <= 0x1F1FF && c1 >= 0x1F1E6 && c1 <= 0x1F1FF) {
        return String.fromCharCode(c0 - 127397) + String.fromCharCode(c1 - 127397);
      }
    }
  } catch (e) {}
  return '';
}

function upsertDriverProfileRow_(vault, opts) {
  opts = opts && typeof opts === 'object' ? opts : {};
  var nickname = String(opts.nickname || '').trim().slice(0, 60);
  if (!nickname || nickname.indexOf('@') !== -1) return null;
  var nickKey = nickname.toLowerCase();
  var email = String(opts.email || '').trim().toLowerCase();
  var discordId = String(opts.discordId || '').trim();
  var discordHandle = String(opts.discordHandle || '').trim().slice(0, 80);
  var source = String(opts.source || 'WEBSITE').trim().toUpperCase();
  var inCountry = String(opts.countryName || '').trim().slice(0, 80);
  var inCode = normalizeProfileCountryCode_(inCountry, opts.countryCode);
  var inCar1 = ALLOWED_CARS.indexOf(String(opts.car1 || '').trim()) !== -1 ? String(opts.car1).trim() : '';
  var inCar2 = ALLOWED_CARS.indexOf(String(opts.car2 || '').trim()) !== -1 ? String(opts.car2).trim() : '';

  var sh = vault.getSheetByName('DriverProfiles');
  if (!sh) return null;
  var last = sh.getLastRow();
  var targetRow = -1;
  var existingRow = null;
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 12).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var rKey = String(rows[i][0] || '').trim().toLowerCase();
      if (rKey === nickKey) {
        targetRow = 2 + i;
        existingRow = rows[i];
        break;
      }
    }
  }

  if (existingRow) {
    var ownerEmail = String(existingRow[7] || '').trim().toLowerCase();
    var ownerDiscord = String(existingRow[8] || '').trim();
    if (opts.enforceOwnership) {
      if (email && ownerEmail && ownerEmail !== email) {
        return { conflict: true, error: 'This nickname profile is already claimed by another website account.' };
      }
      if (discordId && ownerDiscord && ownerDiscord !== discordId) {
        return { conflict: true, error: 'This nickname profile is already claimed by another Discord user.' };
      }
      if (opts.allowOverwriteOnlySource && (ownerEmail || ownerDiscord)) {
        return { conflict: true, error: 'Profile already claimed on website or Discord.' };
      }
    }
  }

  var previousCountry = existingRow ? String(existingRow[2] || '').trim() : '';
  var finalCountry = inCountry || previousCountry;
  var countryChanged = Boolean(inCountry && previousCountry && inCountry.toLocaleLowerCase() !== previousCountry.toLocaleLowerCase());
  // A country change must never inherit the previous flag code. With no explicit
  // emoji/code, the public renderer resolves the new country name itself.
  var finalCode = inCode || (source === 'DISCORD' && inCountry ? '' : (countryChanged ? '' : normalizeProfileCountryCode_(finalCountry, existingRow ? existingRow[3] : '')));
  var finalCar1 = inCar1 || (existingRow ? String(existingRow[4] || '').trim() : '');
  var finalCar2 = inCar2 || (existingRow ? String(existingRow[5] || '').trim() : '');
  var finalEmail = email || (existingRow ? String(existingRow[7] || '').trim().toLowerCase() : '');
  var finalDiscordId = discordId || (existingRow ? String(existingRow[8] || '').trim() : '');
  var finalDiscordHandle = discordHandle || (existingRow ? String(existingRow[9] || '').trim() : '');
  var claimedAt = existingRow && existingRow[10] ? existingRow[10] : nowIso();
  var nowTs = nowIso();

  var rowVals = [
    nickKey,
    safeText(nickname),
    safeText(finalCountry),
    finalCode,
    finalCar1,
    finalCar2,
    source,
    finalEmail,
    finalDiscordId,
    safeText(finalDiscordHandle),
    claimedAt,
    nowTs
  ];
  if (targetRow !== -1) {
    sh.getRange(targetRow, 1, 1, 12).setValues([rowVals]);
  } else {
    sh.appendRow(rowVals);
  }
  clearDriverProfilesCache_();
  return {
    nickname: nickname,
    nationality: finalCountry,
    countryCode: finalCode,
    car: finalCar1,
    backupCar: finalCar2,
    source: source,
    claimed: Boolean(finalCountry || finalCar1),
    updatedAt: nowTs
  };
}

function getAllDriverProfilesPayload(vault) {
  try {
    var cached = CacheService.getScriptCache().get('WOTAN_DRIVER_PROFILES_V1');
    if (cached) return JSON.parse(cached);
  } catch (e) {}

  var profiles = {};
  function mergeProfile(nick, nat, code, car, backupCar, source, updatedAt, discordId, discordHandle) {
    var cleanNick = String(nick || '').trim();
    if (!cleanNick || cleanNick.indexOf('@') !== -1) return;
    var key = cleanNick.toLowerCase();
    var prev = profiles[key] || {};
    var nextNat = String(nat || '').trim() || prev.nationality || '';
    var prevNat = String(prev.nationality || '').trim();
    var prevNatKey = prevNat.replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '').trim().toLocaleLowerCase();
    var nextNatKey = String(nextNat || '').replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '').trim().toLocaleLowerCase();
    var countryChanged = Boolean(nextNat && prevNat && nextNatKey !== prevNatKey);
    var nextSource = String(source || prev.source || '').toUpperCase();
    var nextCode = normalizeProfileCountryCode_(nextNat, code) || (countryChanged || (nextSource === 'DISCORD' && nextNat) ? '' : prev.countryCode || '');
    var nextCar = String(car || '').trim() || prev.car || '';
    var nextBackup = String(backupCar || '').trim() || prev.backupCar || '';
    var nextDiscordId = String(discordId || '').trim() || prev.discordId || '';
    var nextDiscordHandle = String(discordHandle || '').trim().slice(0, 60) || prev.discordHandle || '';
    if (!nextNat && !nextCar) return;
    profiles[key] = {
      nickname: cleanNick,
      nationality: nextNat,
      countryCode: nextCode.toLowerCase(),
      car: nextCar,
      backupCar: nextBackup,
      discordId: nextDiscordId,
      discordHandle: nextDiscordHandle,
      source: String(source || prev.source || 'WEBSITE'),
      claimed: true,
      updatedAt: String(updatedAt || prev.updatedAt || '')
    };
  }

  // 1) Registered event drivers (Bayview, Most Wanted, League 2027) already provide nationality, primary car, and Discord handle
  ['bayview', 'mw', 'league2027'].forEach(function (evKey) {
    try {
      var evSeason = getEventCurrentSeason_(vault, evKey);
      var evSheet = getEventSeasonSheet_(getEventSpreadsheet(evKey), evSeason, false);
      if (evSheet && evSheet.getLastRow() >= 7) {
        var evRows = evSheet.getRange(7, 2, evSheet.getLastRow() - 6, 10).getDisplayValues();
        for (var i = 0; i < evRows.length; i++) {
          mergeProfile(evRows[i][0], evRows[i][2], '', evRows[i][3], evRows[i][4], String(evRows[i][7] || (evKey.toUpperCase() + '_REG')), '', evRows[i][9], evRows[i][1]);
        }
      }
    } catch (e) {}
  });

  // 2) Website Vault users who explicitly saved UserAvatars
  try {
    var usersMaps = getAllUsersLookupMaps(vault);
    var avSh = vault.getSheetByName('UserAvatars');
    if (avSh && avSh.getLastRow() >= 2) {
      var avRows = avSh.getRange(2, 1, avSh.getLastRow() - 1, 10).getDisplayValues();
      for (var j = 0; j < avRows.length; j++) {
        var em = String(avRows[j][0] || '').trim().toLowerCase();
        var u = usersMaps.byEmail[em];
        if (!u || !u.nickname || u.nickname.toLowerCase() === em) continue;
        var avDisc = '';
        try {
          var parsedAv = JSON.parse(String(avRows[j][8] || '{}'));
          avDisc = String(parsedAv.discordHandle || '').trim();
        } catch (eAv) {}
        mergeProfile(u.nickname, avRows[j][4], avRows[j][5], avRows[j][6], avRows[j][7], 'WEBSITE', avRows[j][9], '', avDisc);
      }
    }
  } catch (e) {}

  // 3) Dedicated DriverProfiles claims (Website quick claim + Discord bot sync)
  try {
    var dpSh = vault.getSheetByName('DriverProfiles');
    if (dpSh && dpSh.getLastRow() >= 2) {
      var dpRows = dpSh.getRange(2, 1, dpSh.getLastRow() - 1, 12).getDisplayValues();
      for (var k = 0; k < dpRows.length; k++) {
        mergeProfile(dpRows[k][1], dpRows[k][2], dpRows[k][3], dpRows[k][4], dpRows[k][5], dpRows[k][6], dpRows[k][11], dpRows[k][8], dpRows[k][9]);
      }
    }
  } catch (e) {}

  var payload = {
    ok: true,
    updatedAt: nowIso(),
    count: Object.keys(profiles).length,
    profiles: profiles
  };
  try {
    var serialized = JSON.stringify(payload);
    if (serialized.length <= 95000) {
      CacheService.getScriptCache().put('WOTAN_DRIVER_PROFILES_V1', serialized, 300);
    }
  } catch (e) {}
  return payload;
}

function handleClaimDriverProfilePost(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to claim your profile.' });
  }

  var nickname = String(data.nickname || '').trim().slice(0, 30);
  if ((!nickname || nickname.indexOf('@') !== -1) && user.nickname && user.nickname.indexOf('@') === -1) {
    nickname = user.nickname;
  }
  if (!nickname || nickname.length < 2 || nickname.indexOf('@') !== -1) {
    return jsonResponse({ ok: false, error: 'Enter your valid in-game nickname (at least 2 characters, no @).' });
  }

  var countryName = String(data.countryName || data.nationality || '').trim().slice(0, 80);
  var countryCode = normalizeProfileCountryCode_(countryName, data.countryCode);
  var car1 = String(data.car1 || data.car || '').trim();
  var discordHandle = String(data.discordHandle || data.discord || '').trim().slice(0, 60);
  if (ALL_NFS_SERIES_CARS.indexOf(car1) === -1) {
    return jsonResponse({ ok: false, error: 'Select a valid NFS car from the list.' });
  }
  if (!countryName) {
    return jsonResponse({ ok: false, error: 'Select your country / nationality.' });
  }

  if (!checkRateLimit_('claim_profile_' + user.email, 10, 60)) {
    return jsonResponse({ ok: false, error: 'Too many profile updates. Wait a few seconds and retry.' });
  }

  var savedProfile = upsertDriverProfileRow_(vault, {
    nickname: nickname,
    countryName: countryName,
    countryCode: countryCode,
    car1: car1,
    car2: '',
    source: 'WEBSITE',
    email: user.email,
    discordHandle: discordHandle,
    enforceOwnership: true
  });
  if (savedProfile && savedProfile.conflict) {
    return jsonResponse({ ok: false, error: savedProfile.error });
  }

  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    var nickCheck = validateAndCheckNickname(vault, nickname, user.email);
    if (nickCheck.ok) {
      var uSh = vault.getSheetByName('Users');
      uSh.getRange(user.rowNum, 4).setValue(safeText(nickCheck.nickname));
      uSh.getRange(user.rowNum, 7).setValue(nowIso());
      user.nickname = nickCheck.nickname;
    }
  }

  try {
    var curCfg = getUserAvatarConfig(vault, user.email) || getDefaultAvatarConfig();
    curCfg.countryName = countryName;
    curCfg.countryCode = countryCode || curCfg.countryCode || '';
    curCfg.car1 = car1;
    if (discordHandle) curCfg.discordHandle = discordHandle;
    var avSh = vault.getSheetByName('UserAvatars');
    var avLast = avSh.getLastRow();
    var targetAvRow = -1;
    if (avLast >= 2) {
      var avEmails = avSh.getRange(2, 1, avLast - 1, 1).getDisplayValues();
      for (var i = 0; i < avEmails.length; i++) {
        if (String(avEmails[i][0] || '').trim().toLowerCase() === user.email) { targetAvRow = 2 + i; break; }
      }
    }
    var avRowVals = [
      user.email, curCfg.sex || 'male', curCfg.ethnicity || 'caucasian', curCfg.hair || 'short',
      safeText(countryName), countryCode, car1, curCfg.car2 || 'Honda Civic Si', JSON.stringify(curCfg), nowIso()
    ];
    if (targetAvRow !== -1) avSh.getRange(targetAvRow, 1, 1, 10).setValues([avRowVals]);
    else avSh.appendRow(avRowVals);
  } catch (e) {}

  return jsonResponse({
    ok: true,
    profile: savedProfile,
    user: buildUserPayload(vault, user)
  });
}

var CHAT_BOT_SYNC_HASH = 'abb3274ee8cecbf4b349f11943828d47595901b01a45bb8875c41eb16e6d89aa';

function handleSyncChatDriverProfilePost_(requestData) {
  var syncKey = String(requestData.syncKey || '').trim();
  if (!syncKey) {
    return jsonResponse({ ok: false, error: 'Unauthorized chat sync.' });
  }
  var digestHex = bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, syncKey, Utilities.Charset.UTF_8));
  if (!constantTimeStringEquals_(digestHex, CHAT_BOT_SYNC_HASH)) {
    return jsonResponse({ ok: false, error: 'Invalid chat sync key.' });
  }
  var nickname = String(requestData.nickname || '').trim().slice(0, 60);
  var countryName = String(requestData.countryName || '').trim().slice(0, 80);
  var countryCode = normalizeProfileCountryCode_(countryName, requestData.countryCode || '');
  var car1 = normalizeDiscordCar_(requestData.car || requestData.car1 || '');
  if (!nickname || (!countryName && !car1)) {
    return jsonResponse({ ok: false, error: 'Missing nickname, countryName or valid NFSU2 car.' });
  }
  var vault = getVaultSpreadsheet();
  var forceAdminOverwrite = Boolean(requestData.forceAdminOverwrite);
  var saved = upsertDriverProfileRow_(vault, {
    nickname: nickname,
    countryName: countryName,
    countryCode: countryCode,
    car1: car1,
    source: forceAdminOverwrite ? 'MANUAL_CHAT' : 'INGAME_CHAT',
    enforceOwnership: !forceAdminOverwrite,
    allowOverwriteOnlySource: !forceAdminOverwrite
  });
  if (saved && saved.conflict) {
    return jsonResponse({ ok: false, alreadyClaimedExternal: true, error: saved.error });
  }
  return jsonResponse({ ok: Boolean(saved), profile: saved });
}

function handleSyncIngameTournamentRegistration_(requestData) {
  var syncKey = String(requestData.syncKey || '').trim();
  if (!syncKey) return jsonResponse({ ok: false, error: 'Unauthorized chat sync.' });
  var digestHex = bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, syncKey, Utilities.Charset.UTF_8));
  if (!constantTimeStringEquals_(digestHex, CHAT_BOT_SYNC_HASH)) return jsonResponse({ ok: false, error: 'Invalid chat sync key.' });

  var eventKey = String(requestData.event || '').trim();
  if (eventKey !== 'bayview' && eventKey !== 'mw') return jsonResponse({ ok: false, error: 'Select Bayview or Rockport.' });
  var nickname = String(requestData.nickname || '').trim().slice(0, 60);
  var nationality = String(requestData.nationality || '').trim().slice(0, 80);
  var car = String(requestData.primaryCar || '').trim();
  var bestUtc = String(requestData.bestUtc || '').trim();
  if (!nickname || !nationality || ALLOWED_CARS.indexOf(car) === -1 || ALLOWED_UTC.indexOf(bestUtc) === -1) {
    return jsonResponse({ ok: false, error: 'Nickname, nationality, a listed car, and a valid UTC slot are required.' });
  }
  if (!checkRateLimit_('ingame_race_global_' + eventKey, 50, 60) || !checkRateLimit_('ingame_race_' + eventKey + '_' + nickname.toLowerCase(), 4, 300)) {
    return jsonResponse({ ok: false, error: 'Too many registration sync requests. Retry later.' });
  }

  var spreadsheet = getEventSpreadsheet(eventKey);
  var vault = getVaultSpreadsheet();
  var season = getEventCurrentSeason_(vault, eventKey);
  var sheet = getEventSeasonSheet_(spreadsheet, season, true);
  if (!sheet) return jsonResponse({ ok: false, error: 'Entries tab not found.' });
  var maxRows = Math.max(sheet.getMaxRows() - 6, 50);
  var rows = sheet.getRange(7, 2, maxRows, 10).getDisplayValues();
  var targetRow = -1;
  var existingRow = null;
  for (var i = 0; i < rows.length; i++) {
    var existingNick = String(rows[i][0] || '').trim();
    if (existingNick.toLowerCase() === nickname.toLowerCase()) {
      targetRow = 7 + i;
      existingRow = rows[i];
      break;
    }
    if (!existingNick && targetRow === -1) targetRow = 7 + i;
  }
  if (targetRow === -1) targetRow = sheet.getMaxRows() + 1;
  var values = existingRow
    ? [safeText(nickname), String(existingRow[1] || ''), String(existingRow[2] || nationality), String(existingRow[3] || car), String(existingRow[4] || car), bestUtc, String(existingRow[6] || '#ffffff'), String(existingRow[7] || '#ffffff')]
    : [safeText(nickname), '', safeText(nationality), car, car, bestUtc, '#ffffff', '#ffffff'];
  sheet.getRange(targetRow, 2, 1, 8).setValues([values]);
  sheet.getRange(targetRow, 10, 1, 2).setValues([['INGAME', String(existingRow && existingRow[9] || '')]]);
  return jsonResponse({ ok: true, event: eventKey, season: season, insertedRow: targetRow, source: 'INGAME' });
}

function handleSyncDriverProfilePost_(requestData) {
  var props = PropertiesService.getScriptProperties();
  var hmacSecret = String(props.getProperty('DISCORD_BOT_TOKEN') || '').trim();
  var payloadRaw = String(requestData.payload || '');
  var providedSignature = String(requestData.signature || '').toLowerCase();
  if (!hmacSecret || !payloadRaw || !/^[a-f0-9]{64}$/.test(providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid sync request.' });
  }
  var payloadBytes = Utilities.newBlob(payloadRaw, 'text/plain').getBytes();
  var secretBytes = Utilities.newBlob(hmacSecret, 'text/plain').getBytes();
  var expectedSignature = bytesToHex_(Utilities.computeHmacSha256Signature(payloadBytes, secretBytes));
  if (!constantTimeStringEquals_(expectedSignature, providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid sync signature.' });
  }

  var payload;
  try { payload = JSON.parse(payloadRaw); } catch (err) { return jsonResponse({ ok: false, error: 'Invalid profile JSON.' }); }
  var nickname = String(payload.nickname || '').trim().slice(0, 30);
  var discordId = String(payload.discordId || '').trim();
  if (!nickname || !/^\d{17,20}$/.test(discordId)) {
    return jsonResponse({ ok: false, error: 'Missing nickname or discordId.' });
  }
  var vault = getVaultSpreadsheet();
  var saved = upsertDriverProfileRow_(vault, {
    nickname: nickname,
    countryName: String(payload.nationality || '').trim(),
    countryCode: normalizeProfileCountryCode_(payload.nationality || '', payload.countryCode || ''),
    car1: normalizeDiscordCar_(payload.car1 || ''),
    car2: normalizeDiscordCar_(payload.car2 || ''),
    source: 'DISCORD',
    discordId: discordId,
    discordHandle: String(payload.discord || '').trim(),
    enforceOwnership: !Boolean(payload.forceAdminOverwrite)
  });
  if (saved && saved.conflict) {
    return jsonResponse({ ok: false, error: saved.error });
  }
  return jsonResponse({ ok: true, profile: saved });
}

function handleChangeDriverCarPost_(requestData) {
  var syncKey = String(requestData.syncKey || '').trim();
  if (!syncKey) return jsonResponse({ ok: false, error: 'Unauthorized chat sync.' });
  var digestHex = bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, syncKey, Utilities.Charset.UTF_8));
  if (!constantTimeStringEquals_(digestHex, CHAT_BOT_SYNC_HASH)) return jsonResponse({ ok: false, error: 'Invalid chat sync key.' });

  var nickname = String(requestData.nickname || '').trim().slice(0, 60);
  var car = normalizeDiscordCar_(requestData.car || '');
  if (!nickname || !car) return jsonResponse({ ok: false, error: 'Enter a valid player nickname and car.' });

  var vault = getVaultSpreadsheet();
  var current = getAllDriverProfilesPayload(vault).profiles[String(nickname).toLowerCase()] || null;
  if (!current || (!current.nationality && !current.car)) return jsonResponse({ ok: false, error: 'Player profile was not found.' });
  var saved = upsertDriverProfileRow_(vault, {
    nickname: nickname,
    countryName: current.nationality || '',
    countryCode: current.countryCode || '',
    car1: car,
    car2: current.backupCar || '',
    source: current.source || 'INGAME_CHAT',
    discordId: current.discordId || '',
    discordHandle: current.discordHandle || current.discord || '',
    enforceOwnership: false
  });
  if (!saved || saved.conflict) return jsonResponse({ ok: false, error: saved && saved.error ? saved.error : 'Could not save the new car.' });
  return jsonResponse({ ok: true, profile: saved });
}

// =====================================================================
// PRIVATE GOOGLE DRIVE LIVE API KEYS DATABASE (OWNER-ONLY STORAGE)
// Stored strictly private in wotanrace@gmail.com Google Drive
// (shared only with horustriunfante@gmail.com). Never exposed publicly.
// =====================================================================

var PRIVATE_LIVE_API_HEADERS_ = [
  'KeyId', 'KeyHash', 'MaskedKey', 'OwnerEmail', 'Nickname',
  'DiscordId', 'DiscordHandle', 'Label', 'BrowserHint', 'BoundInstallId',
  'Status', 'CreatedAt', 'CreatedBy', 'BoundAt', 'LastUsedAt',
  'LastBrowserUa', 'RevokedAt', 'RevokedBy', 'Notes'
];

var PRIVATE_LIVE_AUDIT_HEADERS_ = [
  'Timestamp', 'Event', 'KeyId', 'Actor', 'Nickname', 'Details'
];

function isLiveApiOwnerUser_(user) {
  if (!user) return false;
  var em = String(user.email || '').trim().toLowerCase();
  var prov = String(user.provider || '').trim().toLowerCase();
  return LIVE_API_OWNER_EMAILS.indexOf(em) !== -1 && (prov === 'google' || prov === 'github');
}

function requireLiveApiOwner_(vault, sessionToken) {
  var user = resolveSession(vault, sessionToken);
  if (!user) {
    return { ok: false, response: jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' }) };
  }
  if (!isLiveApiOwnerUser_(user)) {
    return {
      ok: false,
      response: jsonResponse({
        ok: false,
        adminRequired: true,
        error: 'Access denied. Only wotanrace@gmail.com or horustriunfante@gmail.com OAuth can manage the private API DB.'
      })
    };
  }
  return { ok: true, user: user };
}

function getPrivateLiveApiDbSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var dbId = String(props.getProperty('PRIVATE_LIVE_API_DB_ID') || '').trim();
  var ss = null;
  if (dbId) {
    try {
      ss = SpreadsheetApp.openById(dbId);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Wotan Race // PRIVATE KHAN LIVE API DB');
    props.setProperty('PRIVATE_LIVE_API_DB_ID', ss.getId());
    var def = ss.getSheets()[0];
    if (def && def.getName() !== 'Keys') {
      def.setName('Keys');
    }
    try {
      ss.addEditor('horustriunfante@gmail.com');
    } catch (shareErr) {}
    try {
      var file = DriveApp.getFileById(ss.getId());
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    } catch (driveErr) {}
  }
  ensureSheetHeaders(ss, 'Keys', PRIVATE_LIVE_API_HEADERS_);
  ensureSheetHeaders(ss, 'AuditLog', PRIVATE_LIVE_AUDIT_HEADERS_);
  return ss;
}

function appendPrivateLiveAudit_(dbSs, eventName, keyId, actor, nickname, details) {
  try {
    var auditSh = ensureSheetHeaders(dbSs, 'AuditLog', PRIVATE_LIVE_AUDIT_HEADERS_);
    auditSh.appendRow([
      nowIso(),
      safeText(String(eventName || '').slice(0, 40)),
      safeText(String(keyId || '').slice(0, 40)),
      safeText(String(actor || '').slice(0, 80)),
      safeText(String(nickname || '').slice(0, 60)),
      safeText(String(details || '').slice(0, 220))
    ]);
  } catch (e) {}
}

function rowToPrivateKeyRecord_(row, rowNum) {
  return {
    rowNum: rowNum,
    keyId: String(row[0] || '').trim(),
    keyHash: String(row[1] || '').trim().toLowerCase(),
    maskedKey: String(row[2] || '').trim(),
    ownerEmail: String(row[3] || '').trim().toLowerCase(),
    nickname: String(row[4] || '').trim(),
    discordId: String(row[5] || '').trim(),
    discordHandle: String(row[6] || '').trim(),
    label: String(row[7] || '').trim(),
    browserHint: String(row[8] || '').trim(),
    boundInstallId: String(row[9] || '').trim(),
    status: String(row[10] || 'ACTIVE').trim().toUpperCase(),
    createdAt: String(row[11] || '').trim(),
    createdBy: String(row[12] || '').trim(),
    boundAt: String(row[13] || '').trim(),
    lastUsedAt: String(row[14] || '').trim(),
    lastBrowserUa: String(row[15] || '').trim(),
    revokedAt: String(row[16] || '').trim(),
    revokedBy: String(row[17] || '').trim(),
    notes: String(row[18] || '').trim()
  };
}

function publicLiveApiRecord_(rec) {
  return {
    keyId: rec.keyId,
    maskedKey: rec.maskedKey,
    ownerEmail: rec.ownerEmail,
    nickname: rec.nickname,
    discordId: rec.discordId,
    discordHandle: rec.discordHandle,
    label: rec.label,
    browserHint: rec.browserHint,
    boundInstallId: rec.boundInstallId,
    isBound: Boolean(rec.boundInstallId),
    status: rec.status,
    createdAt: rec.createdAt,
    createdBy: rec.createdBy,
    boundAt: rec.boundAt,
    lastUsedAt: rec.lastUsedAt,
    lastBrowserUa: rec.lastBrowserUa,
    revokedAt: rec.revokedAt,
    revokedBy: rec.revokedBy
  };
}

function checkPlayerLiveApiEligibility_(vault, user) {
  if (!user) {
    return {
      signedIn: false,
      eligible: false,
      isOwner: false,
      nickname: '',
      discordRegistered: false,
      passwordResetCompleted: false,
      discordId: '',
      discordHandle: '',
      reasons: ['Sign in to your Wotan Race Pilot Vault account first.']
    };
  }
  var owner = isLiveApiOwnerUser_(user);
  var rawNick = String(user.nickname || '').trim();
  var nickOk = Boolean(rawNick && rawNick.length >= 2 && rawNick.indexOf('@') === -1 && rawNick.toLowerCase() !== String(user.email || '').toLowerCase());
  var nickKey = nickOk ? rawNick.toLowerCase() : '';

  var discordId = '';
  var discordHandle = '';
  var discordRegistered = false;

  if (nickKey) {
    var dpSh = vault.getSheetByName('DriverProfiles');
    if (dpSh && dpSh.getLastRow() >= 2) {
      var dpRows = dpSh.getRange(2, 1, dpSh.getLastRow() - 1, 12).getDisplayValues();
      for (var i = 0; i < dpRows.length; i++) {
        if (String(dpRows[i][0] || '').trim().toLowerCase() !== nickKey) continue;
        var src = String(dpRows[i][6] || '').trim().toUpperCase();
        var dId = String(dpRows[i][8] || '').trim();
        var dHandle = String(dpRows[i][9] || '').trim();
        if (dId) discordId = dId;
        if (dHandle) discordHandle = dHandle;
        if (dId || dHandle || src === 'DISCORD') {
          discordRegistered = true;
        }
        break;
      }
    }
    if (!discordRegistered) {
      for (var evKey in SHEETS_CONFIG) {
        try {
          var evSs = getEventSpreadsheet(evKey);
          var season = getEventCurrentSeason_(vault, evKey);
          var evSh = getEventSeasonSheet_(evSs, season, false);
          if (!evSh || evSh.getLastRow() < 7) continue;
          var evRows = evSh.getRange(7, 2, evSh.getLastRow() - 6, 10).getDisplayValues();
          for (var j = 0; j < evRows.length; j++) {
            var rNick = String(evRows[j][0] || '').trim().toLowerCase();
            if (rNick !== nickKey) continue;
            var rDisc = String(evRows[j][1] || '').trim();
            var rSrc = String(evRows[j][8] || '').trim().toUpperCase();
            var rDiscId = String(evRows[j][9] || '').trim();
            if (rDiscId) discordId = rDiscId;
            if (rDisc) discordHandle = rDisc;
            if (rSrc === 'DISCORD' || rDiscId || rDisc) {
              discordRegistered = true;
              break;
            }
          }
        } catch (eEv) {}
        if (discordRegistered) break;
      }
    }
  }

  var hasUsedClaimCode = false;
  if (nickKey) {
    var claimSh = vault.getSheetByName('PlayerClaimCodes');
    if (claimSh && claimSh.getLastRow() >= 2) {
      var claimRows = claimSh.getRange(2, 1, claimSh.getLastRow() - 1, 7).getDisplayValues();
      for (var c = 0; c < claimRows.length; c++) {
        if (String(claimRows[c][1] || '').trim().toLowerCase() === nickKey && String(claimRows[c][4] || '').trim().toUpperCase() === 'USED') {
          hasUsedClaimCode = true;
          break;
        }
      }
    }
  }

  var hasPasswordHash = Boolean(String(user.passwordHash || '').trim());
  var passwordResetCompleted = Boolean(hasPasswordHash && (hasUsedClaimCode || String(user.provider || '').toLowerCase() === 'player_claim'));

  var reasons = [];
  if (!owner) {
    if (!nickOk) reasons.push('Define your registered driver nickname in your Pilot Profile.');
    if (!discordRegistered) reasons.push('Complete Discord registration (/register on Wotan Race Discord).');
    if (!passwordResetCompleted) reasons.push('Reset your password via Discord claim code (/reset_password + web claim login).');
  }

  return {
    signedIn: true,
    eligible: Boolean(owner || (nickOk && discordRegistered && passwordResetCompleted)),
    isOwner: owner,
    nickname: rawNick || (owner ? 'WOTAN_OWNER' : ''),
    discordRegistered: owner ? true : discordRegistered,
    passwordResetCompleted: owner ? true : passwordResetCompleted,
    discordId: discordId,
    discordHandle: discordHandle,
    reasons: reasons
  };
}

function mintLiveApiKeyRow_(dbSs, opts) {
  var sh = dbSs.getSheetByName('Keys');
  var rawSecret = 'wkl_' + computeSha256Hex(
    Utilities.getUuid() + '|' + Utilities.getUuid() + '|' + Date.now() + '|' + Math.random()
  ).slice(0, 48);
  var keyId = 'k_' + computeSha256Hex(rawSecret + '|id').slice(0, 14);
  var keyHash = computeSha256Hex(rawSecret);
  var masked = rawSecret.slice(0, 9) + '...' + rawSecret.slice(-6);
  var now = nowIso();
  var cleanLabel = String(opts.label || 'Browser Client').trim().slice(0, 50) || 'Browser Client';
  var browserHint = String(opts.browserHint || 'any').trim().toLowerCase().slice(0, 20) || 'any';
  var rowVals = [
    keyId,
    keyHash,
    masked,
    safeText(String(opts.ownerEmail || '').trim().toLowerCase()),
    safeText(String(opts.nickname || '').trim().slice(0, 60)),
    safeText(String(opts.discordId || '').trim().slice(0, 32)),
    safeText(String(opts.discordHandle || '').trim().slice(0, 60)),
    safeText(cleanLabel),
    safeText(browserHint),
    '',
    'ACTIVE',
    now,
    safeText(String(opts.createdBy || 'PLAYER').slice(0, 80)),
    '',
    '',
    '',
    '',
    '',
    safeText(String(opts.notes || '').slice(0, 120))
  ];
  sh.appendRow(rowVals);
  appendPrivateLiveAudit_(dbSs, 'MINT', keyId, opts.createdBy || opts.ownerEmail || 'PLAYER', opts.nickname || '', cleanLabel + ' [' + browserHint + ']');
  var rec = rowToPrivateKeyRecord_(rowVals, sh.getLastRow());
  return {
    apiKey: rawSecret,
    record: publicLiveApiRecord_(rec)
  };
}

function handleLiveApiStatus_(data) {
  var vault = getVaultSpreadsheetFast_();
  var user = resolveSession(vault, data.sessionToken || '');
  var elig = checkPlayerLiveApiEligibility_(vault, user);
  var keys = [];
  if (user) {
    var dbSs = getPrivateLiveApiDbSpreadsheet_();
    var sh = dbSs.getSheetByName('Keys');
    var last = sh.getLastRow();
    if (last >= 2) {
      var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
      var uEmail = String(user.email || '').trim().toLowerCase();
      var uNick = String(user.nickname || '').trim().toLowerCase();
      for (var i = rows.length - 1; i >= 0; i--) {
        var rec = rowToPrivateKeyRecord_(rows[i], 2 + i);
        if (rec.ownerEmail === uEmail || (uNick && rec.nickname.toLowerCase() === uNick)) {
          keys.push(publicLiveApiRecord_(rec));
        }
      }
    }
  }
  return jsonResponse({
    ok: true,
    eligibility: elig,
    keys: keys,
    workerUrl: getSettingValue_(vault, 'khan_live_worker_url', DEFAULT_LIVE_WORKER_URL),
    maxLiveSlots: DEFAULT_LIVE_MAX_SLOTS
  });
}

function handleMintLiveApiKey_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to mint a Live API key.' });
  var elig = checkPlayerLiveApiEligibility_(vault, user);
  if (!elig.eligible) {
    return jsonResponse({
      ok: false,
      ineligible: true,
      eligibility: elig,
      error: elig.reasons[0] || 'Complete Discord registration and password reset before generating an API key.'
    });
  }
  if (!checkRateLimit_('mint_live_api_' + user.email, 25, 300)) {
    return jsonResponse({ ok: false, error: 'Rate limit reached. Wait a moment before minting more API keys.' });
  }
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var minted = mintLiveApiKeyRow_(dbSs, {
    ownerEmail: user.email,
    nickname: elig.nickname || user.nickname || 'DRIVER',
    discordId: elig.discordId || '',
    discordHandle: elig.discordHandle || '',
    label: data.label || (String(data.browserHint || '').toUpperCase() + ' API Key'),
    browserHint: data.browserHint || 'any',
    createdBy: elig.isOwner ? ('OWNER:' + user.email) : 'PLAYER_SELF_SERVICE'
  });
  return jsonResponse({
    ok: true,
    apiKey: minted.apiKey,
    keyRecord: minted.record,
    message: 'API Key generated and saved to private Drive DB. Remember: each key works strictly in 1 browser (mint another key for Chrome vs Firefox).'
  });
}

function handleRevokeOwnLiveApiKey_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required.' });
  var keyId = String(data.keyId || '').trim();
  if (!keyId) return jsonResponse({ ok: false, error: 'Missing keyId.' });
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var sh = dbSs.getSheetByName('Keys');
  var last = sh.getLastRow();
  if (last < 2) return jsonResponse({ ok: false, error: 'API Key not found.' });
  var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
  var uEmail = String(user.email || '').trim().toLowerCase();
  var uNick = String(user.nickname || '').trim().toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    var rec = rowToPrivateKeyRecord_(rows[i], 2 + i);
    if (rec.keyId !== keyId) continue;
    if (rec.ownerEmail !== uEmail && (!uNick || rec.nickname.toLowerCase() !== uNick) && !isLiveApiOwnerUser_(user)) {
      return jsonResponse({ ok: false, error: 'You do not own this API Key.' });
    }
    var ts = nowIso();
    sh.getRange(rec.rowNum, 11).setValue('REVOKED');
    sh.getRange(rec.rowNum, 17).setValue(ts);
    sh.getRange(rec.rowNum, 18).setValue('SELF:' + uEmail);
    appendPrivateLiveAudit_(dbSs, 'REVOKE_OWN', keyId, uEmail, rec.nickname, 'User revoked key');
    return jsonResponse({ ok: true, keyId: keyId, status: 'REVOKED', revokedAt: ts });
  }
  return jsonResponse({ ok: false, error: 'API Key not found.' });
}

function handleVerifyLiveApiKey_(data) {
  var rawKey = String(data.apiKey || '').trim();
  var installId = String(data.installId || '').trim().slice(0, 80);
  var browserUa = String(data.browserHint || data.userAgent || '').trim().slice(0, 120);
  var expectedSecret = String(getScriptProp('LIVE_WORKER_SYNC_SECRET', '') || '').trim();
  var providedSecret = String(data.syncSecret || '').trim();
  if (!expectedSecret || !providedSecret || !constantTimeStringEquals_(expectedSecret, providedSecret)) {
    return jsonResponse({ ok: false, valid: false, reason: 'UNAUTHORIZED_WORKER', error: 'Invalid or missing worker sync secret.' });
  }
  if (!/^wkl_[a-f0-9]{32,64}$/i.test(rawKey)) {
    return jsonResponse({ ok: true, valid: false, reason: 'INVALID_API_KEY', error: 'Malformed or invalid API key format.' });
  }
  if (!installId || installId.length < 6) {
    return jsonResponse({ ok: true, valid: false, reason: 'MISSING_INSTALL_ID', error: 'Browser installId is required.' });
  }
  var keyHash = computeSha256Hex(rawKey.toLowerCase());
  if (!checkRateLimit_('verify_live_api_' + keyHash.slice(0, 16), 30, 60)) {
    return jsonResponse({ ok: false, valid: false, reason: 'RATE_LIMITED', error: 'Too many validation checks.' });
  }
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var sh = dbSs.getSheetByName('Keys');
  var last = sh.getLastRow();
  if (last < 2) {
    return jsonResponse({ ok: true, valid: false, reason: 'INVALID_API_KEY', error: 'API key not registered in private Drive DB.' });
  }
  var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var rec = rowToPrivateKeyRecord_(rows[i], 2 + i);
    if (!constantTimeStringEquals_(rec.keyHash, keyHash)) continue;
    if (rec.status !== 'ACTIVE') {
      return jsonResponse({ ok: true, valid: false, reason: 'API_KEY_REVOKED', keyId: rec.keyId, error: 'This API key has been revoked.' });
    }
    if (rec.boundInstallId && rec.boundInstallId !== installId) {
      appendPrivateLiveAudit_(dbSs, 'REJECT_2ND_BROWSER', rec.keyId, installId, rec.nickname, 'Bound=' + rec.boundInstallId + ' Attempt=' + installId);
      return jsonResponse({
        ok: true,
        valid: false,
        reason: 'API_KEY_BOUND_TO_OTHER_BROWSER',
        keyId: rec.keyId,
        error: 'This API key is locked to another browser (' + rec.boundInstallId.slice(0, 10) + '...). Print a separate API key for this browser.'
      });
    }
    var ts = nowIso();
    if (!rec.boundInstallId) {
      sh.getRange(rec.rowNum, 10).setValue(safeText(installId));
      sh.getRange(rec.rowNum, 14).setValue(ts);
      appendPrivateLiveAudit_(dbSs, 'BIND_BROWSER', rec.keyId, installId, rec.nickname, browserUa || 'extension');
    }
    sh.getRange(rec.rowNum, 15).setValue(ts);
    if (browserUa) sh.getRange(rec.rowNum, 16).setValue(safeText(browserUa));
    return jsonResponse({
      ok: true,
      valid: true,
      keyId: rec.keyId,
      keyHash: rec.keyHash,
      nickname: rec.nickname,
      ownerEmail: rec.ownerEmail,
      discordId: rec.discordId,
      boundInstallId: rec.boundInstallId || installId,
      status: 'ACTIVE'
    });
  }
  return jsonResponse({ ok: true, valid: false, reason: 'INVALID_API_KEY', error: 'API key was not found in private Drive DB.' });
}

function handleAdminListLiveApiKeys_(data) {
  var vault = getVaultSpreadsheetFast_();
  var guard = requireLiveApiOwner_(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var sh = dbSs.getSheetByName('Keys');
  var last = sh.getLastRow();
  var keys = [];
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
    for (var i = rows.length - 1; i >= 0; i--) {
      keys.push(publicLiveApiRecord_(rowToPrivateKeyRecord_(rows[i], 2 + i)));
    }
  }
  var auditSh = dbSs.getSheetByName('AuditLog');
  var audit = [];
  if (auditSh && auditSh.getLastRow() >= 2) {
    var aLast = auditSh.getLastRow();
    var start = Math.max(2, aLast - 39);
    var aRows = auditSh.getRange(start, 1, aLast - start + 1, PRIVATE_LIVE_AUDIT_HEADERS_.length).getDisplayValues();
    for (var j = aRows.length - 1; j >= 0; j--) {
      audit.push({
        timestamp: aRows[j][0],
        event: aRows[j][1],
        keyId: aRows[j][2],
        actor: aRows[j][3],
        nickname: aRows[j][4],
        details: aRows[j][5]
      });
    }
  }
  return jsonResponse({
    ok: true,
    owner: guard.user.email,
    dbSheetId: dbSs.getId(),
    dbUrl: dbSs.getUrl(),
    keys: keys,
    audit: audit
  });
}

function handleAdminMintLiveApiKey_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireLiveApiOwner_(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var nickname = String(data.nickname || '').trim().slice(0, 60) || 'WOTAN_TEST';
  var ownerEmail = String(data.ownerEmail || guard.user.email || '').trim().toLowerCase();
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var minted = mintLiveApiKeyRow_(dbSs, {
    ownerEmail: ownerEmail,
    nickname: nickname,
    discordId: String(data.discordId || '').trim(),
    discordHandle: String(data.discordHandle || '').trim(),
    label: String(data.label || 'Admin Printed Key').trim(),
    browserHint: String(data.browserHint || 'any').trim(),
    createdBy: 'ADMIN:' + guard.user.email,
    notes: String(data.notes || 'Admin Control Mint').trim()
  });
  return jsonResponse({
    ok: true,
    apiKey: minted.apiKey,
    keyRecord: minted.record,
    dbUrl: dbSs.getUrl()
  });
}

function handleAdminRevokeLiveApiKey_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireLiveApiOwner_(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var keyId = String(data.keyId || '').trim();
  if (!keyId) return jsonResponse({ ok: false, error: 'Missing keyId.' });
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var sh = dbSs.getSheetByName('Keys');
  var last = sh.getLastRow();
  if (last < 2) return jsonResponse({ ok: false, error: 'Key not found.' });
  var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var rec = rowToPrivateKeyRecord_(rows[i], 2 + i);
    if (rec.keyId !== keyId) continue;
    var ts = nowIso();
    sh.getRange(rec.rowNum, 11).setValue('REVOKED');
    sh.getRange(rec.rowNum, 17).setValue(ts);
    sh.getRange(rec.rowNum, 18).setValue('ADMIN:' + guard.user.email);
    appendPrivateLiveAudit_(dbSs, 'ADMIN_REVOKE', keyId, guard.user.email, rec.nickname, 'Revoked via Admin Control');
    return jsonResponse({ ok: true, keyId: keyId, status: 'REVOKED', revokedAt: ts });
  }
  return jsonResponse({ ok: false, error: 'Key not found.' });
}

function handleAdminUnbindLiveApiKey_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireLiveApiOwner_(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;
  var keyId = String(data.keyId || '').trim();
  if (!keyId) return jsonResponse({ ok: false, error: 'Missing keyId.' });
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  var sh = dbSs.getSheetByName('Keys');
  var last = sh.getLastRow();
  if (last < 2) return jsonResponse({ ok: false, error: 'Key not found.' });
  var rows = sh.getRange(2, 1, last - 1, PRIVATE_LIVE_API_HEADERS_.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    var rec = rowToPrivateKeyRecord_(rows[i], 2 + i);
    if (rec.keyId !== keyId) continue;
    sh.getRange(rec.rowNum, 10).setValue('');
    sh.getRange(rec.rowNum, 14).setValue('');
    sh.getRange(rec.rowNum, 16).setValue('');
    appendPrivateLiveAudit_(dbSs, 'ADMIN_UNBIND', keyId, guard.user.email, rec.nickname, 'Cleared BoundInstallId');
    return jsonResponse({ ok: true, keyId: keyId, boundInstallId: '' });
  }
  return jsonResponse({ ok: false, error: 'Key not found.' });
}

function handleAdminSetLiveSyncSecret_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireLiveApiOwner_(vault, data.sessionToken || '');
  if (!guard.ok) return guard.response;

  var nextSecret = String(data.syncSecret || '').trim();
  if (nextSecret.length < 32 || nextSecret.length > 256) {
    return jsonResponse({ ok: false, error: 'LIVE_WORKER_SYNC_SECRET must be 32..256 characters.' });
  }
  PropertiesService.getScriptProperties().setProperty('LIVE_WORKER_SYNC_SECRET', nextSecret);
  var dbSs = getPrivateLiveApiDbSpreadsheet_();
  appendPrivateLiveAudit_(dbSs, 'SET_SYNC_SECRET', 'WORKER', guard.user.email, '', 'LIVE_WORKER_SYNC_SECRET rotated');
  return jsonResponse({ ok: true, configured: true, by: guard.user.email });
}

// =====================================================================
// PLAYER CAR BLUEPRINTS (.nfsbuild.json) — STRICT VALIDATION + 7D COOLDOWN
// Public GET ?action=playerCars exposes ONLY sanitized car blueprints
// (zero emails, passwords, tokens, or Discord IDs).
// =====================================================================

var PLAYER_CAR_HEADERS_ = [
  'NickKey', 'Nickname', 'Slot', 'CarId', 'CarLabel', 'Plate', 'Rating',
  'UpdatedAtMs', 'UpdatedAtIso', 'NextChangeAtMs', 'NextChangeAtIso',
  'Source', 'DiscordId', 'BlueprintJson'
];
var PLAYER_CAR_COOLDOWN_MS_ = 7 * 24 * 60 * 60 * 1000;
// PLATE EDITOR (plate1): US state flag whitelist (50 states + DC). Flag image
// is the real state flag served by flagcdn (us-xx), same CDN as country flags.
var PLATE_STATE_CODES_ = ('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY').split(' ');
function normalizePlateState_(v) {
  var s = String(v || '').trim().toUpperCase();
  return PLATE_STATE_CODES_.indexOf(s) !== -1 ? s : '';
}
function normalizePlateText_(v) {
  return String(v || '').trim().toUpperCase();
}
var PLATE_TEXT_RE_ = /^[A-Z0-9 _.'!?#@&+=:;()\/*-]{1,10}$/;
var MAX_PLAYER_CAR_BYTES_ = 65536;
var ALLOWED_NFSU2_CARS_ = {
  HUMMER: 'Hummer H2', ESCALADE: 'Cadillac Escalade', NAVIGATOR: 'Lincoln Navigator',
  '240SX': 'Nissan 240SX', '350Z': 'Nissan 350Z', SKYLINE: 'Nissan Skyline GT-R (R34)',
  SUPRA: 'Toyota Supra', COROLLA: 'Toyota Corolla AE86', RX7: 'Mazda RX-7',
  RX8: 'Mazda RX-8', MIATA: 'Mazda MX-5 Miata', CIVIC: 'Honda Civic Si',
  RSX: 'Acura RSX Type-S', S2000: 'Honda S2000', G35: 'Infiniti G35',
  IS300: 'Lexus IS 300', IMPREZAWRX: 'Subaru Impreza WRX STi',
  LANCEREVO8: 'Mitsubishi Lancer Evo VIII', ECLIPSE: 'Mitsubishi Eclipse GSX',
  '3000GT': 'Mitsubishi 3000GT', MUSTANGGT: 'Ford Mustang GT', GTO: 'Pontiac GTO',
  SENTRA: 'Nissan Sentra SE-R', CELICA: 'Toyota Celica', GOLF: 'Volkswagen Golf GTI',
  FOCUS: 'Ford Focus', TT: 'Audi TT', A3: 'Audi A3', PEUGOT: 'Peugeot 206',
  PEUGOT106: 'Peugeot 106', CORSA: 'Vauxhall Corsa', TIBURON: 'Hyundai Tiburon GT'
};

function ensurePlayerCarBlueprintsSheet_(ss) {
  return ensureSheetHeaders(ss, 'PlayerCarBlueprints', PLAYER_CAR_HEADERS_);
}

function clearPlayerCarsCache_() {
  try { CacheService.getScriptCache().remove('WOTAN_PLAYER_CARS_V1'); } catch (e) {}
}

function isPlainObjEs5_(v) {
  return Boolean(v && typeof v === 'object' && Object.prototype.toString.call(v) === '[object Object]');
}

function scanUnsafeNfsValueEs5_(val, depth) {
  var forbidden = { __proto__: 1, constructor: 1, prototype: 1, tostring: 1, valueof: 1, hasownproperty: 1 };
  if (depth > 8) return 'JSON nesting exceeds maximum allowed depth.';
  if (typeof val === 'string') {
    if (val.length > 120) return 'String field exceeds maximum length.';
    if (/[\u0000-\u001f\u007f<>]/.test(val)) return 'Unsafe characters or markup detected in JSON.';
    if (/(?:javascript:|vbscript:|data:|on[a-z]+\s*=|<script)/i.test(val)) return 'Unsafe markup detected in JSON.';
    return '';
  }
  if (Object.prototype.toString.call(val) === '[object Array]') {
    if (val.length > 100) return 'Array exceeds maximum allowed length.';
    for (var i = 0; i < val.length; i++) {
      var ae = scanUnsafeNfsValueEs5_(val[i], depth + 1);
      if (ae) return ae;
    }
    return '';
  }
  if (isPlainObjEs5_(val)) {
    var keys = Object.keys(val);
    if (keys.length > 80) return 'Object exceeds maximum key count.';
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      if (forbidden[k.toLowerCase()] || !/^[a-zA-Z0-9_]{1,36}$/.test(k)) {
        return 'Forbidden or invalid JSON key: ' + k.slice(0, 24);
      }
      var oe = scanUnsafeNfsValueEs5_(val[k], depth + 1);
      if (oe) return oe;
    }
  }
  return '';
}

function normNfsHexEs5_(v) {
  if (typeof v === 'number' && Math.floor(v) === v && v >= 0 && v <= 4294967295) {
    var hx = (v >>> 0).toString(16);
    while (hx.length < 8) hx = '0' + hx;
    return '0x' + hx;
  }
  if (typeof v === 'string' && /^0x[0-9a-f]{1,8}$/i.test(v.trim())) {
    var body = v.trim().toLowerCase().slice(2);
    while (body.length < 8) body = '0' + body;
    return '0x' + body;
  }
  return '';
}

function normNfsRgbEs5_(arr) {
  if (Object.prototype.toString.call(arr) !== '[object Array]' || arr.length !== 3) return null;
  var out = [];
  for (var i = 0; i < 3; i++) {
    var n = Number(arr[i]);
    if (!isFinite(n) || n < 0 || n > 255) return null;
    out.push(Math.round(n));
  }
  return out;
}

function normNfsNumArrEs5_(arr, minLen, maxLen, minVal, maxVal) {
  if (Object.prototype.toString.call(arr) !== '[object Array]' || arr.length < minLen || arr.length > maxLen) return null;
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    var n = Number(arr[i]);
    if (!isFinite(n) || n < minVal || n > maxVal) return null;
    out.push(Math.round(n * 100) / 100);
  }
  return out;
}

function normNfsPaintSpecEs5_(obj) {
  if (!isPlainObjEs5_(obj)) {
    var sh = normNfsHexEs5_(obj);
    return sh ? { part: sh } : null;
  }
  var out = {};
  if (Object.prototype.hasOwnProperty.call(obj, 'part')) {
    if (obj.part === null) {
      out.part = null;
    } else {
      var h = normNfsHexEs5_(obj.part);
      if (!h) return null;
      out.part = h;
    }
  }
  if (Object.prototype.hasOwnProperty.call(obj, 'custom')) {
    if (!isPlainObjEs5_(obj.custom)) return null;
    var cu = {};
    if (obj.custom.rgb !== undefined) {
      var rgb = normNfsRgbEs5_(obj.custom.rgb);
      if (!rgb) return null;
      cu.rgb = rgb;
    }
    if (obj.custom.finish !== undefined) {
      var fn = String(obj.custom.finish || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{1,20}$/.test(fn)) return null;
      cu.finish = fn;
    }
    if (obj.custom.shine !== undefined) {
      var shine = normNfsNumArrEs5_(obj.custom.shine, 1, 6, -500, 1000);
      if (!shine) return null;
      cu.shine = shine;
    }
    if (Object.keys(cu).length) out.custom = cu;
  }
  return Object.keys(out).length ? out : null;
}

function validateNfsBuildEs5_(rawInput) {
  var rawText = '';
  var parsed = null;
  if (typeof rawInput === 'string') {
    if (Utilities.newBlob(rawInput, 'text/plain').getBytes().length > MAX_PLAYER_CAR_BYTES_) {
      return { ok: false, error: 'File exceeds 64 KB limit.' };
    }
    rawText = rawInput.trim();
    if (!rawText) return { ok: false, error: 'Empty JSON payload.' };
    if (/"(?:__proto__|constructor|prototype)"\s*:/i.test(rawText)) return { ok: false, error: 'Forbidden key detected.' };
    try { parsed = JSON.parse(rawText); } catch (e) { return { ok: false, error: 'Invalid JSON syntax.' }; }
  } else if (isPlainObjEs5_(rawInput)) {
    try { rawText = JSON.stringify(rawInput); } catch (e) { return { ok: false, error: 'Invalid JSON payload.' }; }
    if (Utilities.newBlob(rawText, 'text/plain').getBytes().length > MAX_PLAYER_CAR_BYTES_) {
      return { ok: false, error: 'Payload exceeds 64 KB limit.' };
    }
    if (/"(?:__proto__|constructor|prototype)"\s*:/i.test(rawText)) return { ok: false, error: 'Forbidden key detected.' };
    parsed = rawInput;
  } else {
    return { ok: false, error: 'Expected a .nfsbuild.json object.' };
  }
  if (!isPlainObjEs5_(parsed)) return { ok: false, error: 'Root JSON must be an object.' };
  var deepErr = scanUnsafeNfsValueEs5_(parsed, 0);
  if (deepErr) return { ok: false, error: deepErr };
  var topAllowed = { format: 1, v: 1, game: 1, carModel: 1, meta: 1, visual: 1, performance: 1 };
  var tKeys = Object.keys(parsed);
  for (var ti = 0; ti < tKeys.length; ti++) {
    if (!topAllowed[tKeys[ti]]) return { ok: false, error: 'Unexpected top-level key: ' + tKeys[ti] };
  }
  if (parsed.format !== 'nfsu2-car-blueprint') return { ok: false, error: 'Invalid format (expected nfsu2-car-blueprint).' };
  if (parsed.v !== 1) return { ok: false, error: 'Unsupported version (expected v: 1).' };
  if (parsed.game !== 'ug2') return { ok: false, error: 'Invalid game (expected ug2).' };
  if (!isPlainObjEs5_(parsed.carModel)) return { ok: false, error: 'Missing carModel.' };
  var carId = String(parsed.carModel.id || '').trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_NFSU2_CARS_, carId)) return { ok: false, error: 'Unsupported carModel.id: ' + carId.slice(0, 24) };
  var carHash = normNfsHexEs5_(parsed.carModel.hash);
  if (!carHash) return { ok: false, error: 'Invalid carModel.hash.' };

  var clean = { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: carId, hash: carHash } };
  if (isPlainObjEs5_(parsed.meta)) {
    var mKeys = Object.keys(parsed.meta);
    var cm = {};
    for (var mi = 0; mi < mKeys.length; mi++) {
      if (mKeys[mi] !== 'sourceMode') return { ok: false, error: 'Unexpected meta key.' };
      var sm = String(parsed.meta.sourceMode || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{1,20}$/.test(sm)) return { ok: false, error: 'Invalid meta.sourceMode.' };
      cm.sourceMode = sm;
    }
    if (Object.keys(cm).length) clean.meta = cm;
  }

  if (parsed.visual !== undefined) {
    if (!isPlainObjEs5_(parsed.visual)) return { ok: false, error: 'Invalid visual object.' };
    var vis = parsed.visual;
    var cv = {};
    var partAllow = { base: 1, frontBumper: 1, rearBumper: 1, roof: 1, hood: 1, skirt: 1, spoiler: 1, headlight: 1, brakelight: 1, exhaust: 1, frontWheel: 1, rearWheel: 1, wingMirror: 1, kitCarbon: 1, hoodCarbon: 1, trunkCarbon: 1, windowTint: 1, body: 1, wideBody: 1, roofScoop: 1, sideMirror: 1, mirror: 1, carbon: 1 };
    var paintAllow = { basePaint: 1, paintRim: 1, paintBrake: 1, paintExhaust: 1, paintEngine: 1, paintSpoiler: 1, paintMirror: 1, paintRoof: 1, paintCalipers: 1, paintTrunk: 1, paintSpinner: 1, paintAccent: 1 };
    var neonAllow = { underglow: 1, engine: 1, cabin: 1, trunk: 1 };
    var specAllow = { headlightBulb: 1, hydraulics: 1, doorStyle: 1, customHud: 1, hudBackingColor: 1, hudNeedleColor: 1, hudCharacterColor: 1, nosPurge: 1, spinner: 1, tint: 1, engineNeon: 1, trunkNeon: 1, cabinNeon: 1 };
    if (vis.parts !== undefined) {
      if (!isPlainObjEs5_(vis.parts)) return { ok: false, error: 'Invalid visual.parts.' };
      var cp = {};
      var pk = Object.keys(vis.parts);
      for (var pi = 0; pi < pk.length; pi++) {
        if (!partAllow[pk[pi]]) return { ok: false, error: 'Invalid visual.parts key: ' + pk[pi] };
        var ph = normNfsHexEs5_(vis.parts[pk[pi]]);
        if (!ph) return { ok: false, error: 'Invalid hash in visual.parts.' + pk[pi] };
        cp[pk[pi]] = ph;
      }
      if (Object.keys(cp).length) cv.parts = cp;
    }
    if (vis.paints !== undefined) {
      if (!isPlainObjEs5_(vis.paints)) return { ok: false, error: 'Invalid visual.paints.' };
      var cpa = {};
      var pak = Object.keys(vis.paints);
      for (var pai = 0; pai < pak.length; pai++) {
        if (!paintAllow[pak[pai]]) return { ok: false, error: 'Invalid visual.paints key: ' + pak[pai] };
        var ps = normNfsPaintSpecEs5_(vis.paints[pak[pai]]);
        if (!ps) return { ok: false, error: 'Invalid visual.paints.' + pak[pai] };
        cpa[pak[pai]] = ps;
      }
      if (Object.keys(cpa).length) cv.paints = cpa;
    }
    if (vis.vinyls !== undefined) {
      if (Object.prototype.toString.call(vis.vinyls) !== '[object Array]' || vis.vinyls.length > 10) return { ok: false, error: 'Invalid visual.vinyls (max 10).' };
      var cvy = [];
      for (var vi = 0; vi < vis.vinyls.length; vi++) {
        var vy = vis.vinyls[vi];
        if (!isPlainObjEs5_(vy)) return { ok: false, error: 'Invalid vinyl entry.' };
        var lay = Number(vy.layer);
        if (Math.floor(lay) !== lay || lay < 0 || lay > 9) return { ok: false, error: 'Invalid vinyl layer (0..9).' };
        var vp = vy.part === null ? null : normNfsHexEs5_(vy.part);
        if (vy.part !== null && !vp) return { ok: false, error: 'Invalid vinyl hash.' };
        var ovy = { layer: lay, part: vp };
        if (vy.colors !== undefined) {
          if (Object.prototype.toString.call(vy.colors) !== '[object Array]' || vy.colors.length > 4) return { ok: false, error: 'Invalid vinyl.colors.' };
          var cols = [];
          for (var ci = 0; ci < vy.colors.length; ci++) {
            if (vy.colors[ci] === null) { cols.push(null); continue; }
            var csp = normNfsPaintSpecEs5_(vy.colors[ci]);
            if (!csp) return { ok: false, error: 'Invalid vinyl color at layer ' + lay };
            cols.push(csp);
          }
          ovy.colors = cols;
        }
        if (vy.place !== undefined) {
          if (!isPlainObjEs5_(vy.place)) return { ok: false, error: 'Invalid vinyl.place.' };
          var pl = {};
          var plKeys = ['x', 'y', 'size', 'turn', 'flags'];
          for (var pli = 0; pli < plKeys.length; pli++) {
            var plk = plKeys[pli];
            if (vy.place[plk] === undefined) continue;
            var pn = Number(vy.place[plk]);
            if (!isFinite(pn) || pn < -20000 || pn > 65535) return { ok: false, error: 'Out-of-range vinyl.place.' + plk };
            pl[plk] = Math.round(pn);
          }
          if (Object.keys(pl).length) ovy.place = pl;
        }
        cvy.push(ovy);
      }
      if (cvy.length) cv.vinyls = cvy;
    }
    if (vis.decals !== undefined) {
      if (!isPlainObjEs5_(vis.decals)) return { ok: false, error: 'Invalid visual.decals.' };
      var cd = {};
      if (vis.decals.zones !== undefined) {
        if (!isPlainObjEs5_(vis.decals.zones)) return { ok: false, error: 'Invalid decals.zones.' };
        var cz = {}, dzk = Object.keys(vis.decals.zones);
        for (var dzi = 0; dzi < dzk.length; dzi++) {
          if (!/^[a-zA-Z0-9_]{1,28}$/.test(dzk[dzi])) return { ok: false, error: 'Invalid decals.zones key.' };
          var dzh = normNfsHexEs5_(vis.decals.zones[dzk[dzi]]);
          if (!dzh) return { ok: false, error: 'Invalid decals.zones hash.' };
          cz[dzk[dzi]] = dzh;
        }
        if (Object.keys(cz).length) cd.zones = cz;
      }
      if (vis.decals.textures !== undefined) {
        if (!isPlainObjEs5_(vis.decals.textures)) return { ok: false, error: 'Invalid decals.textures.' };
        var ct = {}, dtk = Object.keys(vis.decals.textures);
        for (var dti = 0; dti < dtk.length; dti++) {
          if (!/^[a-zA-Z0-9_]{1,28}$/.test(dtk[dti])) return { ok: false, error: 'Invalid decals.textures key.' };
          var dts = normNfsPaintSpecEs5_(vis.decals.textures[dtk[dti]]);
          if (!dts) return { ok: false, error: 'Invalid decals.textures spec.' };
          ct[dtk[dti]] = dts;
        }
        if (Object.keys(ct).length) cd.textures = ct;
      }
      if (Object.keys(cd).length) cv.decals = cd;
    }
    if (vis.neon !== undefined) {
      if (!isPlainObjEs5_(vis.neon)) return { ok: false, error: 'Invalid visual.neon.' };
      var cn = {}, nk = Object.keys(vis.neon);
      for (var ni = 0; ni < nk.length; ni++) {
        if (!neonAllow[nk[ni]]) return { ok: false, error: 'Invalid visual.neon key.' };
        var ns = normNfsPaintSpecEs5_(vis.neon[nk[ni]]);
        if (!ns) return { ok: false, error: 'Invalid visual.neon.' + nk[ni] };
        cn[nk[ni]] = ns;
      }
      if (Object.keys(cn).length) cv.neon = cn;
    }
    if (vis.purge !== undefined) {
      var prg = normNfsPaintSpecEs5_(vis.purge);
      if (!prg) return { ok: false, error: 'Invalid visual.purge.' };
      cv.purge = prg;
    }
    if (vis.specialties !== undefined) {
      if (!isPlainObjEs5_(vis.specialties)) return { ok: false, error: 'Invalid visual.specialties.' };
      var cs = {}, sk = Object.keys(vis.specialties);
      for (var si = 0; si < sk.length; si++) {
        if (!specAllow[sk[si]]) return { ok: false, error: 'Invalid visual.specialties key.' };
        var sph = normNfsHexEs5_(vis.specialties[sk[si]]);
        if (!sph) return { ok: false, error: 'Invalid visual.specialties.' + sk[si] };
        cs[sk[si]] = sph;
      }
      if (Object.keys(cs).length) cv.specialties = cs;
    }
    if (vis.trunkAudio !== undefined) {
      if (!isPlainObjEs5_(vis.trunkAudio)) return { ok: false, error: 'Invalid visual.trunkAudio.' };
      var cta = {};
      if (vis.trunkAudio.layout !== undefined) {
        var tlh = normNfsHexEs5_(vis.trunkAudio.layout);
        if (!tlh) return { ok: false, error: 'Invalid trunkAudio.layout.' };
        cta.layout = tlh;
      }
      if (vis.trunkAudio.components !== undefined) {
        if (!isPlainObjEs5_(vis.trunkAudio.components)) return { ok: false, error: 'Invalid trunkAudio.components.' };
        var tcc = {}, tck = Object.keys(vis.trunkAudio.components);
        for (var tci = 0; tci < tck.length; tci++) {
          if (!/^[0-9]{1,2}$/.test(tck[tci])) return { ok: false, error: 'Invalid trunkAudio slot.' };
          var tch = normNfsHexEs5_(vis.trunkAudio.components[tck[tci]]);
          if (!tch) return { ok: false, error: 'Invalid trunkAudio hash.' };
          tcc[tck[tci]] = tch;
        }
        if (Object.keys(tcc).length) cta.components = tcc;
      }
      if (Object.keys(cta).length) cv.trunkAudio = cta;
    }
    if (vis.plate !== undefined) {
      if (!isPlainObjEs5_(vis.plate)) return { ok: false, error: 'Invalid visual.plate.' };
      var cpl = {};
      if (vis.plate.text !== undefined) {
        var pt = String(vis.plate.text || '').trim().toUpperCase();
        if (!PLATE_TEXT_RE_.test(pt)) return { ok: false, error: 'Invalid plate.text (1-10 chars: A-Z, 0-9, space and symbols - _ . \' ! ? # @ & + = : ; ( ) / *).' };
        cpl.text = pt;
      }
      if (vis.plate.stateFlag !== undefined) {
        var psf = String(vis.plate.stateFlag || '').trim().toUpperCase();
        if (psf && !normalizePlateState_(psf)) return { ok: false, error: 'Invalid plate.stateFlag (US state code).' };
        if (psf) cpl.stateFlag = psf;
      }
      if (vis.plate.style !== undefined) {
        var pst = String(vis.plate.style || '').trim().toLowerCase();
        if (!/^[a-z0-9_-]{1,20}$/.test(pst)) return { ok: false, error: 'Invalid plate.style.' };
        cpl.style = pst;
      }
      if (vis.plate.bg !== undefined) {
        var pbg = normNfsRgbEs5_(vis.plate.bg);
        if (!pbg) return { ok: false, error: 'Invalid plate.bg.' };
        cpl.bg = pbg;
      }
      if (vis.plate.fg !== undefined) {
        var pfg = normNfsRgbEs5_(vis.plate.fg);
        if (!pfg) return { ok: false, error: 'Invalid plate.fg.' };
        cpl.fg = pfg;
      }
      if (Object.keys(cpl).length) cv.plate = cpl;
    }
    if (vis.exhaustLayout !== undefined) {
      var ex = String(vis.exhaustLayout || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{1,16}$/.test(ex)) return { ok: false, error: 'Invalid visual.exhaustLayout.' };
      cv.exhaustLayout = ex;
    }
    if (vis.stance !== undefined) {
      if (!isPlainObjEs5_(vis.stance)) return { ok: false, error: 'Invalid visual.stance.' };
      var cst = {}, stNums = ['frontCamber', 'rearCamber', 'frontOffset', 'rearOffset', 'trackWidth', 'frontRideHeight', 'rearRideHeight'];
      for (var sti = 0; sti < stNums.length; sti++) {
        var stk = stNums[sti];
        if (vis.stance[stk] === undefined) continue;
        var stn = Number(vis.stance[stk]);
        if (!isFinite(stn) || stn < -500 || stn > 500) return { ok: false, error: 'Out-of-range stance.' + stk };
        cst[stk] = Math.round(stn * 100) / 100;
      }
      if (vis.stance.noSpoiler !== undefined) cst.noSpoiler = Boolean(vis.stance.noSpoiler);
      if (vis.stance.noHood !== undefined) cst.noHood = Boolean(vis.stance.noHood);
      if (Object.keys(cst).length) cv.stance = cst;
    }
    if (vis.brakeDisc !== undefined) {
      if (!isPlainObjEs5_(vis.brakeDisc)) return { ok: false, error: 'Invalid visual.brakeDisc.' };
      var cbd = {};
      if (vis.brakeDisc.kind !== undefined) {
        var bk = Number(vis.brakeDisc.kind);
        if (Math.floor(bk) !== bk || bk < 0 || bk > 32) return { ok: false, error: 'Invalid brakeDisc.kind.' };
        cbd.kind = bk;
      }
      if (vis.brakeDisc.finish !== undefined) {
        var bf = Number(vis.brakeDisc.finish);
        if (Math.floor(bf) !== bf || bf < 0 || bf > 32) return { ok: false, error: 'Invalid brakeDisc.finish.' };
        cbd.finish = bf;
      }
      if (vis.brakeDisc.rgb !== undefined) {
        var brgb = normNfsRgbEs5_(vis.brakeDisc.rgb);
        if (!brgb) return { ok: false, error: 'Invalid brakeDisc.rgb.' };
        cbd.rgb = brgb;
      }
      if (Object.keys(cbd).length) cv.brakeDisc = cbd;
    }
    if (vis.nosFlame !== undefined) {
      var nfl = String(vis.nosFlame || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{1,16}$/.test(nfl)) return { ok: false, error: 'Invalid visual.nosFlame.' };
      cv.nosFlame = nfl;
    }
    if (vis.visual_look !== undefined) {
      if (!isPlainObjEs5_(vis.visual_look)) return { ok: false, error: 'Invalid visual.visual_look.' };
      var cvl = {}, vlk = Object.keys(vis.visual_look);
      for (var vli = 0; vli < vlk.length; vli++) {
        if (!/^[a-zA-Z0-9_]{1,28}$/.test(vlk[vli])) return { ok: false, error: 'Invalid visual_look key.' };
        var vlh = normNfsHexEs5_(vis.visual_look[vlk[vli]]);
        if (!vlh) return { ok: false, error: 'Invalid visual_look hash.' };
        cvl[vlk[vli]] = vlh;
      }
      if (Object.keys(cvl).length) cv.visual_look = cvl;
    }
    clean.visual = cv;
  }

  if (parsed.performance !== undefined) {
    if (!isPlainObjEs5_(parsed.performance)) return { ok: false, error: 'Invalid performance object.' };
    var pf = parsed.performance;
    var cpf = {};
    var lvlAllow = { weight: 1, transmission: 1, nitrous: 1, engine: 1, turbo: 1, suspension: 1, brakes: 1, ecu: 1, tires: 1, aero: 1 };
    if (pf.levels !== undefined) {
      if (!isPlainObjEs5_(pf.levels)) return { ok: false, error: 'Invalid performance.levels.' };
      var cl = {}, lks = Object.keys(pf.levels);
      for (var li = 0; li < lks.length; li++) {
        if (!lvlAllow[lks[li]]) return { ok: false, error: 'Invalid performance.levels key.' };
        var lv = Number(pf.levels[lks[li]]);
        if (Math.floor(lv) !== lv || lv < 0 || lv > 3) return { ok: false, error: 'Invalid level for ' + lks[li] };
        cl[lks[li]] = lv;
      }
      if (Object.keys(cl).length) cpf.levels = cl;
    }
    if (pf.parts !== undefined) {
      if (Object.prototype.toString.call(pf.parts) !== '[object Array]' || pf.parts.length > 80) return { ok: false, error: 'Invalid performance.parts.' };
      var seen = {}, outP = [];
      for (var ppi = 0; ppi < pf.parts.length; ppi++) {
        var pn2 = Number(pf.parts[ppi]);
        if (Math.floor(pn2) !== pn2 || pn2 < 0 || pn2 > 67) return { ok: false, error: 'Invalid performance part ID (0..67).' };
        if (!seen[pn2]) { seen[pn2] = 1; outP.push(pn2); }
      }
      cpf.parts = outP;
    }
    if (pf.uniques !== undefined) {
      if (Object.prototype.toString.call(pf.uniques) !== '[object Array]' || pf.uniques.length > 16) return { ok: false, error: 'Invalid performance.uniques.' };
      var outU = [];
      for (var ui = 0; ui < pf.uniques.length; ui++) {
        var ut = String(pf.uniques[ui] || '').trim().toLowerCase();
        if (!/^[a-z0-9_]{1,24}$/.test(ut)) return { ok: false, error: 'Invalid performance unique.' };
        outU.push(ut);
      }
      if (outU.length) cpf.uniques = outU;
    }
    if (pf.dyno !== undefined) {
      if (!isPlainObjEs5_(pf.dyno)) return { ok: false, error: 'Invalid performance.dyno.' };
      var cdyn = {}, dModes = { circuit: 1, drift: 1, drag: 1, streetX: 1, url: 1, sprint: 1, outRun: 1, freeroam: 1 };
      var dNums = { nitrousDuration: 1, nitrousPower: 1, frontSprings: 1, frontShocks: 1, frontSwayBar: 1, frontRideHeight: 1, rearSprings: 1, rearShocks: 1, rearSwayBar: 1, rearRideHeight: 1, steeringRatio: 1, brakeBias: 1, frontTireGrip: 1, rearTireGrip: 1, frontDownforce: 1, rearDownforce: 1, finalDrive: 1 };
      var dArrs = { gears: 1, ecu: 1, turbo: 1 };
      var dmk = Object.keys(pf.dyno);
      for (var dmi = 0; dmi < dmk.length; dmi++) {
        var mk = dmk[dmi];
        if (!dModes[mk] || !isPlainObjEs5_(pf.dyno[mk])) return { ok: false, error: 'Invalid dyno mode: ' + mk };
        var cm2 = {}, fks = Object.keys(pf.dyno[mk]);
        for (var fi = 0; fi < fks.length; fi++) {
          var fk = fks[fi];
          if (dNums[fk]) {
            var fn2 = Number(pf.dyno[mk][fk]);
            if (!isFinite(fn2) || fn2 < -500 || fn2 > 500) return { ok: false, error: 'Out-of-range dyno.' + mk + '.' + fk };
            cm2[fk] = Math.round(fn2 * 100) / 100;
          } else if (dArrs[fk]) {
            var farr = normNfsNumArrEs5_(pf.dyno[mk][fk], 1, 16, -500, 500);
            if (!farr) return { ok: false, error: 'Invalid dyno array ' + fk };
            cm2[fk] = farr;
          } else {
            return { ok: false, error: 'Invalid dyno key: ' + fk };
          }
        }
        if (Object.keys(cm2).length) cdyn[mk] = cm2;
      }
      if (Object.keys(cdyn).length) cpf.dyno = cdyn;
    }
    clean.performance = cpf;
  }

  var plate = (clean.visual && clean.visual.plate && clean.visual.plate.text) || carId;
  var plateState = normalizePlateState_(clean.visual && clean.visual.plate && clean.visual.plate.stateFlag);
  var lvls = (clean.performance && clean.performance.levels) || {};
  var rCats = ['weight', 'transmission', 'nitrous', 'engine', 'turbo', 'suspension', 'brakes', 'ecu', 'tires'];
  var rSum = 0;
  for (var ri = 0; ri < rCats.length; ri++) rSum += Number(lvls[rCats[ri]] || 0);
  return { ok: true, carId: carId, carLabel: ALLOWED_NFSU2_CARS_[carId], plate: plate, plateState: plateState, rating: rSum, maxRating: 27, blueprint: clean };
}

function handleGetPlayerCars_(params) {
  var filterNick = String((params && params.nick) || '').trim().toLowerCase();
  if (!filterNick) {
    try {
      var cached = CacheService.getScriptCache().get('WOTAN_PLAYER_CARS_V1');
      if (cached) return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
    } catch (e) {}
  }
  var vault = getVaultSpreadsheet();
  var sh = ensurePlayerCarBlueprintsSheet_(vault);
  var last = sh.getLastRow();
  var cars = {};
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, PLAYER_CAR_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var nk = String(r[0] || '').trim().toLowerCase();
      var slot = String(r[2] || '').trim().toLowerCase() === 'backup' ? 'backup' : 'main';
      if (!nk || (filterNick && nk !== filterNick)) continue;
      var bp = null;
      try { bp = JSON.parse(r[13] || 'null'); } catch (e) { bp = null; }
      if (!cars[nk]) cars[nk] = { nickname: String(r[1] || nk) };
      cars[nk][slot] = {
        carId: String(r[3] || ''),
        carLabel: String(r[4] || ''),
        plate: String(r[5] || ''),
        plateState: normalizePlateState_(bp && bp.visual && bp.visual.plate && bp.visual.plate.stateFlag),
        rating: Number(r[6] || 0),
        updatedAtMs: Number(r[7] || 0),
        updatedAt: String(r[8] || ''),
        nextChangeAtMs: Number(r[9] || 0),
        nextChangeAt: String(r[10] || ''),
        source: String(r[11] || 'SITE'),
        blueprint: bp
      };
    }
  }
  var payload = { ok: true, updatedAt: nowIso(), cooldownDays: 7, cars: cars };
  var serialized = JSON.stringify(payload);
  if (!filterNick && serialized.length < 95000) {
    try { CacheService.getScriptCache().put('WOTAN_PLAYER_CARS_V1', serialized, 60); } catch (e) {}
  }
  return ContentService.createTextOutput(serialized).setMimeType(ContentService.MimeType.JSON);
}

function savePlayerCarBlueprintCore_(vault, nickname, slotRaw, blueprintRaw, source, discordId) {
  var nick = String(nickname || '').trim().slice(0, 36);
  var nickKey = nick.toLowerCase();
  var slot = String(slotRaw || '').trim().toLowerCase() === 'backup' ? 'backup' : 'main';
  if (!nick || nick.indexOf('@') !== -1) return { ok: false, error: 'Invalid pilot nickname.' };

  var check = validateNfsBuildEs5_(blueprintRaw);
  if (!check.ok) return { ok: false, error: check.error };

  var sh = ensurePlayerCarBlueprintsSheet_(vault);
  var last = sh.getLastRow();
  var rowNum = -1;
  var existingNextMs = 0;
  var existingNextIso = '';
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 11).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === nickKey && String(rows[i][2] || '').trim().toLowerCase() === slot) {
        rowNum = 2 + i;
        existingNextMs = Number(rows[i][9] || 0);
        existingNextIso = String(rows[i][10] || '');
        break;
      }
    }
  }

  // PLATE EDITOR (plate1): a blueprint re-upload that carries no plate text
  // (or no stateFlag) must not wipe the plate the player already saved.
  if (rowNum > 0) {
    try {
      var prevVals = sh.getRange(rowNum, 6, 1, 9).getDisplayValues()[0];
      var prevPlate = String(prevVals[0] || '').trim();
      var prevBp = null;
      try { prevBp = JSON.parse(String(prevVals[8] || 'null')); } catch (ePrev) { prevBp = null; }
      var prevState = normalizePlateState_(prevBp && prevBp.visual && prevBp.visual.plate && prevBp.visual.plate.stateFlag);
      if (!check.blueprint.visual) check.blueprint.visual = {};
      if (!check.blueprint.visual.plate) check.blueprint.visual.plate = {};
      if (!check.blueprint.visual.plate.text && prevPlate) {
        check.blueprint.visual.plate.text = prevPlate;
        check.plate = prevPlate;
      }
      if (!check.blueprint.visual.plate.stateFlag && prevState) {
        check.blueprint.visual.plate.stateFlag = prevState;
        check.plateState = prevState;
      }
      if (!Object.keys(check.blueprint.visual.plate).length) delete check.blueprint.visual.plate;
    } catch (eKeep) {}
  }

  var nowMs = Date.now();
  if (rowNum > 0 && existingNextMs > nowMs) {
    var remHours = Math.max(1, Math.ceil((existingNextMs - nowMs) / 3600000));
    var remDays = Math.floor(remHours / 24);
    var remH = remHours % 24;
    var remTxt = remDays > 0 ? (remDays + 'd ' + remH + 'h') : (remHours + 'h');
    var slotLabel = slot === 'backup' ? 'BACKUP CAR' : 'MAIN CAR';
    return {
      ok: false,
      cooldown: true,
      nextChangeAtMs: existingNextMs,
      nextChangeAt: existingNextIso || new Date(existingNextMs).toISOString(),
      remainingText: remTxt,
      error: '7-day cooldown active for ' + slotLabel + '. Next change allowed on ' + (existingNextIso || new Date(existingNextMs).toISOString()).slice(0, 16).replace('T', ' ') + ' UTC (' + remTxt + ' left).'
    };
  }

  var nowIsoStr = new Date(nowMs).toISOString();
  var nextMs = nowMs + PLAYER_CAR_COOLDOWN_MS_;
  var nextIsoStr = new Date(nextMs).toISOString();
  var rowVals = [
    nickKey, nick, slot, check.carId, check.carLabel, check.plate, check.rating,
    nowMs, nowIsoStr, nextMs, nextIsoStr, source, String(discordId || ''), JSON.stringify(check.blueprint)
  ];
  if (rowNum > 0) sh.getRange(rowNum, 1, 1, PLAYER_CAR_HEADERS_.length).setValues([rowVals]);
  else sh.appendRow(rowVals);
  clearPlayerCarsCache_();

  return {
    ok: true,
    nickname: nick,
    slot: slot,
    cooldownDays: 7,
    nextChangeAtMs: nextMs,
    nextChangeAt: nextIsoStr,
    entry: {
      carId: check.carId,
      carLabel: check.carLabel,
      plate: check.plate,
      plateState: check.plateState || '',
      rating: check.rating,
      updatedAtMs: nowMs,
      updatedAt: nowIsoStr,
      nextChangeAtMs: nextMs,
      nextChangeAt: nextIsoStr,
      source: source,
      blueprint: check.blueprint
    },
    alert: '7-day cooldown active: you cannot change your ' + (slot === 'backup' ? 'BACKUP CAR' : 'MAIN CAR') + ' again until ' + nextIsoStr.slice(0, 16).replace('T', ' ') + ' UTC.'
  };
}

function handleSavePlayerCarBlueprintSite_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to upload your car blueprint.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Set your pilot nickname first before uploading a car.' });
  }
  var res = savePlayerCarBlueprintCore_(vault, user.nickname, data.slot || 'main', data.blueprint, 'SITE', '');
  return jsonResponse(res);
}

// PLATE EDITOR (plate1): plate-only edit. Merges into the existing car slot
// row (Plate column + blueprint visual.plate) and touches nothing else:
// car, rating, source and the 7-day cooldown timestamps stay exactly as-is,
// so editing a plate neither needs nor resets the car-change cooldown.
function handleSavePlateSite_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return jsonResponse({ ok: false, authRequired: true, error: 'Sign in required to edit your plate.' });
  if (!user.nickname || user.nickname.toLowerCase() === user.email.toLowerCase()) {
    return jsonResponse({ ok: false, nicknameRequired: true, error: 'Set your pilot nickname first before editing your plate.' });
  }
  var slot = String(data.slot || '').trim().toLowerCase() === 'backup' ? 'backup' : 'main';
  var plateText = normalizePlateText_(data.plateText);
  if (!PLATE_TEXT_RE_.test(plateText)) {
    return jsonResponse({ ok: false, error: 'Plate must be 1-10 chars: A-Z, 0-9, space and symbols - _ . \' ! ? # @ & + = : ; ( ) / *' });
  }
  var plateStateRaw = String(data.plateState || '').trim().toUpperCase();
  var plateState = normalizePlateState_(plateStateRaw);
  if (plateStateRaw && !plateState) return jsonResponse({ ok: false, error: 'Pick a valid US state flag.' });

  var nickKey = String(user.nickname).trim().toLowerCase();
  var sh = ensurePlayerCarBlueprintsSheet_(vault);
  var last = sh.getLastRow();
  var rowNum = -1;
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 3).getDisplayValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim().toLowerCase() === nickKey && String(keys[i][2] || '').trim().toLowerCase() === slot) { rowNum = 2 + i; break; }
    }
  }
  if (rowNum < 0) {
    return jsonResponse({ ok: false, error: 'Upload your ' + (slot === 'backup' ? 'BACKUP' : 'MAIN') + ' car first, then edit its plate.' });
  }
  var bp = null;
  try { bp = JSON.parse(String(sh.getRange(rowNum, 14).getDisplayValue() || 'null')); } catch (eBp) { bp = null; }
  if (!bp || typeof bp !== 'object') bp = {};
  if (!bp.visual || typeof bp.visual !== 'object') bp.visual = {};
  if (!bp.visual.plate || typeof bp.visual.plate !== 'object') bp.visual.plate = {};
  bp.visual.plate.text = plateText;
  if (plateState) bp.visual.plate.stateFlag = plateState; else delete bp.visual.plate.stateFlag;
  sh.getRange(rowNum, 6).setValue(plateText);
  sh.getRange(rowNum, 14).setValue(JSON.stringify(bp));
  clearPlayerCarsCache_();
  return jsonResponse({ ok: true, slot: slot, entry: { plate: plateText, plateState: plateState } });
}

function handleDiscordSavePlayerCarBlueprint_(requestData) {
  var props = PropertiesService.getScriptProperties();
  var hmacSecret = String(props.getProperty('DISCORD_BOT_TOKEN') || '').trim();
  var payloadRaw = String(requestData.payload || '');
  var providedSignature = String(requestData.signature || '').toLowerCase();
  if (!hmacSecret || !payloadRaw || !/^[a-f0-9]{64}$/.test(providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid blueprint sync request.' });
  }
  var payloadBytes = Utilities.newBlob(payloadRaw, 'text/plain').getBytes();
  var secretBytes = Utilities.newBlob(hmacSecret, 'text/plain').getBytes();
  var expectedSignature = bytesToHex_(Utilities.computeHmacSha256Signature(payloadBytes, secretBytes));
  if (!constantTimeStringEquals_(expectedSignature, providedSignature)) {
    return jsonResponse({ ok: false, error: 'Invalid blueprint sync signature.' });
  }
  var payload;
  try { payload = JSON.parse(payloadRaw); } catch (err) { return jsonResponse({ ok: false, error: 'Invalid blueprint payload JSON.' }); }
  if (!payload || payload.action !== 'discordSavePlayerCarBlueprint' || !payload.nonce || Math.abs(Date.now() - Number(payload.issuedAt || 0)) > 5 * 60 * 1000) {
    return jsonResponse({ ok: false, error: 'Expired or invalid blueprint sync payload.' });
  }
  var discordId = String(payload.discordId || '').trim();
  if (!/^\d{17,20}$/.test(discordId)) return jsonResponse({ ok: false, error: 'Invalid Discord user ID.' });
  var vault = getVaultSpreadsheet();
  var res = savePlayerCarBlueprintCore_(vault, payload.nickname, payload.slot || 'main', payload.blueprint, 'DISCORD', discordId);
  return jsonResponse(res);
}


/* =================== BATTLE CAR'ds + DEAD INVITE BACKEND (ES5) =================== */
var BATTLE_CARD_MAX_MONTHLY_ = 5;
var BATTLE_CARD_HEADERS_ = [
  'CardId', 'NickKey', 'Nickname', 'MonthKey', 'CarId', 'CarLabel', 'Plate',
  'TotalHp', 'Ovr', 'StatsJson', 'CreatedAt', 'CreatedAtMs', 'BlueprintJson'
];
var BATTLE_STATS_HEADERS_ = [
  'NickKey', 'Nickname', 'Wins1v1', 'Wins3v3', 'Wins5v5', 'Losses', 'ForgedTotal', 'UpdatedAt'
];
var DEAD_INVITE_HEADERS_ = [
  'InviteId', 'ChallengerKey', 'Challenger', 'TargetKey', 'Target', 'WagerTrophies',
  'RacesTotal', 'ChallengerScore', 'TargetScore', 'RaceLogJson', 'Status', 'Winner', 'CreatedAt', 'UpdatedAt'
];
var DEAD_STATS_HEADERS_ = [
  'NickKey', 'Nickname', 'SurvivorWins', 'SeriesLosses', 'TrophiesNet', 'UpdatedAt'
];

function ensureCustomSheetEs5_(vault, sheetName, headers) {
  var sh = vault.getSheetByName(sheetName);
  if (!sh) {
    sh = vault.insertSheet(sheetName);
    sh.appendRow(headers);
  }
  return sh;
}

function clampCardNumEs5_(n, lo, hi) {
  var x = Number(n);
  if (!isFinite(x)) return lo;
  return Math.max(lo, Math.min(hi, x));
}

function computeServerCardStatsEs5_(check, nick) {
  var bp = check.blueprint || {};
  var carId = String(check.carId || 'HUMMER').toUpperCase();
  var specs = {
    HUMMER: { hp: 316, kg: 2900, spd: 62, acc: 56, hnd: 52, nos: 74, arm: 94 },
    ESCALADE: { hp: 345, kg: 2630, spd: 66, acc: 59, hnd: 54, nos: 72, arm: 90 },
    NAVIGATOR: { hp: 300, kg: 2680, spd: 63, acc: 57, hnd: 55, nos: 72, arm: 91 },
    SKYLINE: { hp: 280, kg: 1560, spd: 77, acc: 72, hnd: 68, nos: 62, arm: 62 },
    '350Z': { hp: 287, kg: 1460, spd: 74, acc: 70, hnd: 69, nos: 67, arm: 60 },
    G35: { hp: 280, kg: 1510, spd: 73, acc: 68, hnd: 67, nos: 69, arm: 63 },
    SUPRA: { hp: 320, kg: 1545, spd: 79, acc: 69, hnd: 64, nos: 70, arm: 59 },
    COROLLA: { hp: 130, kg: 940, spd: 62, acc: 76, hnd: 82, nos: 66, arm: 50 },
    '240SX': { hp: 155, kg: 1250, spd: 67, acc: 73, hnd: 77, nos: 67, arm: 54 },
    RX7: { hp: 255, kg: 1280, spd: 72, acc: 74, hnd: 76, nos: 64, arm: 52 },
    RX8: { hp: 238, kg: 1330, spd: 69, acc: 71, hnd: 75, nos: 66, arm: 56 },
    MIATA: { hp: 142, kg: 1060, spd: 61, acc: 74, hnd: 81, nos: 68, arm: 51 },
    CIVIC: { hp: 160, kg: 1185, spd: 65, acc: 74, hnd: 75, nos: 68, arm: 54 },
    RSX: { hp: 200, kg: 1255, spd: 68, acc: 73, hnd: 74, nos: 66, arm: 56 },
    S2000: { hp: 240, kg: 1275, spd: 70, acc: 73, hnd: 77, nos: 64, arm: 53 },
    IS300: { hp: 215, kg: 1480, spd: 70, acc: 67, hnd: 68, nos: 68, arm: 64 },
    IMPREZAWRX: { hp: 300, kg: 1480, spd: 73, acc: 76, hnd: 71, nos: 60, arm: 60 },
    LANCEREVO8: { hp: 271, kg: 1450, spd: 72, acc: 75, hnd: 73, nos: 60, arm: 60 },
    ECLIPSE: { hp: 210, kg: 1430, spd: 69, acc: 72, hnd: 70, nos: 66, arm: 61 },
    '3000GT': { hp: 320, kg: 1710, spd: 76, acc: 68, hnd: 63, nos: 64, arm: 67 },
    MUSTANGGT: { hp: 260, kg: 1565, spd: 72, acc: 67, hnd: 58, nos: 71, arm: 73 },
    GTO: { hp: 350, kg: 1690, spd: 74, acc: 68, hnd: 57, nos: 69, arm: 73 }
  };
  var sp = specs[carId] || { hp: 185, kg: 1250, spd: 66, acc: 71, hnd: 74, nos: 67, arm: 58 };
  var perf = bp.performance || {};
  var lvls = perf.levels || {};
  var parts = (perf.parts && perf.parts.length) ? perf.parts : [];
  var uniqs = {};
  if (perf.uniques) {
    for (var ui = 0; ui < perf.uniques.length; ui++) uniqs[String(perf.uniques[ui] || '').toLowerCase()] = true;
  }
  var uLen = Object.keys(uniqs).length;
  var lEngine = clampCardNumEs5_(lvls.engine || 0, 0, 3);
  var lTurbo = clampCardNumEs5_(lvls.turbo || 0, 0, 3);
  var lEcu = clampCardNumEs5_(lvls.ecu || 0, 0, 3);
  var lTrans = clampCardNumEs5_(lvls.transmission || 0, 0, 3);
  var lWeight = clampCardNumEs5_(lvls.weight || 0, 0, 3);
  var lNos = clampCardNumEs5_(lvls.nitrous || 0, 0, 3);
  var lSusp = clampCardNumEs5_(lvls.suspension || 0, 0, 3);
  var lBrakes = clampCardNumEs5_(lvls.brakes || 0, 0, 3);
  var lTires = clampCardNumEs5_(lvls.tires || 0, 0, 3);
  var lvlSum = lEngine + lTurbo + lEcu + lTrans + lWeight + lNos + lSusp + lBrakes + lTires;
  var partRatio = clampCardNumEs5_(parts.length / 36, 0, 1.15);

  var hpMult = 1.0 + lEngine * 0.175 + lTurbo * 0.245 + lEcu * 0.105 + lTrans * 0.03 + partRatio * 0.12
    + (uniqs.engine ? 0.11 : 0) + (uniqs.turbo ? 0.13 : 0) + (uniqs.ecu ? 0.06 : 0);
  var totalHp = Math.round(sp.hp * hpMult);

  var rSpd = sp.spd + (lEngine * 2.8 + lTurbo * 3.1 + lEcu * 2.1 + lTrans * 1.4 - 16) * 0.55 + (uniqs.engine ? 2.5 : 0) + (uniqs.turbo ? 2.8 : 0) + partRatio * 3.5;
  var rAcc = sp.acc + (lWeight * 2.6 + lTrans * 2.6 + lTires * 2.0 + lTurbo * 1.4 - 15) * 0.55 + (uniqs.weight ? 3.2 : 0) + (uniqs.transmission ? 2.8 : 0) + partRatio * 3.0;
  var rHnd = sp.hnd + (lSusp * 3.0 + lTires * 3.0 + lBrakes * 2.1 + lWeight * 1.5 - 16) * 0.55 + (uniqs.suspension ? 3.2 : 0) + (uniqs.tires ? 3.0 : 0) + partRatio * 3.0;
  var rNos = sp.nos + (lNos * 4.2 + lEcu * 1.6 + lTurbo * 1.2 - 12) * 0.58 + (uniqs.nitrous ? 4.4 : 0) + partRatio * 2.8;
  var rArm = sp.arm + (lBrakes * 2.5 + lTires * 2.1 + lSusp * 1.6 - 10) * 0.52 + (uniqs.brakes ? 2.6 : 0) - lWeight * 0.65 + partRatio * 2.5;

  var targetSum = clampCardNumEs5_(336 + ((lvlSum / 27) * 14 + Math.min(3, uLen) * 2.3) * 3.2, 330, 442);
  var curSum = (rSpd + rAcc + rHnd + rNos + rArm) || 1;
  var sc = targetSum / curSum;
  var stats = {
    speed: clampCardNumEs5_(Math.round(rSpd * sc), 42, 98),
    accel: clampCardNumEs5_(Math.round(rAcc * sc), 42, 98),
    handling: clampCardNumEs5_(Math.round(rHnd * sc), 42, 98),
    nitro: clampCardNumEs5_(Math.round(rNos * sc), 42, 98),
    armor: clampCardNumEs5_(Math.round(rArm * sc), 42, 98)
  };
  var ovr = Math.round((stats.speed + stats.accel + stats.handling + stats.nitro + stats.armor) / 5);
  return { totalHp: totalHp, ovr: ovr, stats: stats, owner: nick };
}

function handleGetBattleCardsData_(params) {
  var vault = getVaultSpreadsheetFast_();
  var cardSh = ensureCustomSheetEs5_(vault, 'BattleCarCards', BATTLE_CARD_HEADERS_);
  var statsSh = ensureCustomSheetEs5_(vault, 'BattleCardStats', BATTLE_STATS_HEADERS_);
  var nowMonth = nowIso().slice(0, 7);
  var filterNick = String((params && params.nickname) || '').trim().toLowerCase();

  var cards = [];
  var monthCounts = {};
  var lastC = cardSh.getLastRow();
  if (lastC >= 2) {
    var rowsC = cardSh.getRange(2, 1, lastC - 1, BATTLE_CARD_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rowsC.length; i++) {
      var r = rowsC[i];
      var nk = String(r[1] || '').trim().toLowerCase();
      var mk = String(r[3] || '').trim();
      if (!nk) continue;
      if (mk === nowMonth) monthCounts[nk] = (monthCounts[nk] || 0) + 1;
      var st = null, bp = null;
      try { st = JSON.parse(r[9] || '{}'); } catch (e1) { st = {}; }
      try { bp = JSON.parse(r[12] || 'null'); } catch (e2) { bp = null; }
      cards.push({
        cardId: String(r[0] || ''),
        nickKey: nk,
        nickname: String(r[2] || nk),
        monthKey: mk,
        carId: String(r[4] || ''),
        carLabel: String(r[5] || ''),
        plate: String(r[6] || ''),
        totalHp: Number(r[7] || 0),
        ovr: Number(r[8] || 0),
        stats: st,
        createdAt: String(r[10] || ''),
        blueprint: bp
      });
    }
  }

  var statsMap = {};
  var lastS = statsSh.getLastRow();
  if (lastS >= 2) {
    var rowsS = statsSh.getRange(2, 1, lastS - 1, BATTLE_STATS_HEADERS_.length).getDisplayValues();
    for (var j = 0; j < rowsS.length; j++) {
      var rs = rowsS[j];
      var snk = String(rs[0] || '').trim().toLowerCase();
      if (!snk) continue;
      statsMap[snk] = {
        nickname: String(rs[1] || snk),
        wins1v1: Number(rs[2] || 0),
        wins3v3: Number(rs[3] || 0),
        wins5v5: Number(rs[4] || 0),
        losses: Number(rs[5] || 0),
        forgedTotal: Number(rs[6] || 0),
        updatedAt: String(rs[7] || '')
      };
    }
  }

  return {
    ok: true,
    monthKey: nowMonth,
    maxMonthly: BATTLE_CARD_MAX_MONTHLY_,
    cards: cards.reverse(),
    monthCounts: monthCounts,
    usedThisMonth: filterNick ? (monthCounts[filterNick] || 0) : 0,
    stats: statsMap
  };
}

function handleForgeBattleCardPost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required to forge a Battle CAR\'d.' };
  var nick = String(user.nickname || '').trim();
  if (!nick || nick.toLowerCase() === String(user.email || '').toLowerCase()) {
    return { ok: false, error: 'Set your pilot nickname first before forging CAR\'ds.' };
  }
  var nickKey = nick.toLowerCase();
  if (!isVerifiedDriverNick_(nick)) {
    return { ok: false, verifiedOnly: true, error: 'Verified only: Battle CAR\'ds require site registration + Discord server membership.' };
  }
  var check = validateNfsBuildEs5_(data.blueprint);
  if (!check.ok) return { ok: false, error: check.error };

  var cardSh = ensureCustomSheetEs5_(vault, 'BattleCarCards', BATTLE_CARD_HEADERS_);
  var statsSh = ensureCustomSheetEs5_(vault, 'BattleCardStats', BATTLE_STATS_HEADERS_);
  var nowIsoStr = nowIso();
  var monthKey = nowIsoStr.slice(0, 7);
  var usedMonth = 0;
  var totalForged = 0;
  var lastC = cardSh.getLastRow();
  if (lastC >= 2) {
    var rowsC = cardSh.getRange(2, 1, lastC - 1, 4).getDisplayValues();
    for (var i = 0; i < rowsC.length; i++) {
      if (String(rowsC[i][1] || '').trim().toLowerCase() === nickKey) {
        totalForged++;
        if (String(rowsC[i][3] || '').trim() === monthKey) usedMonth++;
      }
    }
  }
  if (usedMonth >= BATTLE_CARD_MAX_MONTHLY_) {
    return {
      ok: false,
      monthlyLimit: true,
      error: 'Monthly cap reached: maximum ' + BATTLE_CARD_MAX_MONTHLY_ + ' CAR\'ds forged in ' + monthKey + '.'
    };
  }

  var calc = computeServerCardStatsEs5_(check, nick);
  var cardId = 'CARD_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase();
  cardSh.appendRow([
    cardId, nickKey, nick, monthKey, check.carId, check.carLabel, check.plate,
    calc.totalHp, calc.ovr, JSON.stringify(calc.stats), nowIsoStr, Date.now(), JSON.stringify(check.blueprint)
  ]);

  totalForged += 1;
  var sRowNum = -1;
  var curS = [nickKey, nick, 0, 0, 0, 0, totalForged, nowIsoStr];
  var lastS = statsSh.getLastRow();
  if (lastS >= 2) {
    var rowsS = statsSh.getRange(2, 1, lastS - 1, BATTLE_STATS_HEADERS_.length).getDisplayValues();
    for (var j = 0; j < rowsS.length; j++) {
      if (String(rowsS[j][0] || '').trim().toLowerCase() === nickKey) {
        sRowNum = 2 + j;
        curS = [
          nickKey, nick,
          Number(rowsS[j][2] || 0), Number(rowsS[j][3] || 0), Number(rowsS[j][4] || 0),
          Number(rowsS[j][5] || 0), Math.max(totalForged, Number(rowsS[j][6] || 0) + 1), nowIsoStr
        ];
        break;
      }
    }
  }
  if (sRowNum > 0) statsSh.getRange(sRowNum, 1, 1, BATTLE_STATS_HEADERS_.length).setValues([curS]);
  else statsSh.appendRow(curS);

  return {
    ok: true,
    card: {
      cardId: cardId,
      nickKey: nickKey,
      nickname: nick,
      monthKey: monthKey,
      carId: check.carId,
      carLabel: check.carLabel,
      plate: check.plate,
      totalHp: calc.totalHp,
      ovr: calc.ovr,
      stats: calc.stats,
      createdAt: nowIsoStr,
      blueprint: check.blueprint
    },
    usedThisMonth: usedMonth + 1,
    maxMonthly: BATTLE_CARD_MAX_MONTHLY_
  };
}

function handleRecordBattleCardMatchPost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required.' };
  var nick = String(user.nickname || '').trim();
  var nickKey = nick.toLowerCase();
  if (!checkRateLimit_('bcard_match_' + nickKey, 6, 60)) {
    return { ok: false, error: 'Match cooldown active. Wait a few seconds.' };
  }
  var mode = String(data.mode || '1v1').toLowerCase();
  if (mode !== '1v1' && mode !== '3v3' && mode !== '5v5') mode = '1v1';
  var won = Boolean(data.won);
  var nowIsoStr = nowIso();

  var statsSh = ensureCustomSheetEs5_(vault, 'BattleCardStats', BATTLE_STATS_HEADERS_);
  var lastS = statsSh.getLastRow();
  var rowNum = -1;
  var cur = [nickKey, nick, 0, 0, 0, 0, 0, nowIsoStr];
  if (lastS >= 2) {
    var rowsS = statsSh.getRange(2, 1, lastS - 1, BATTLE_STATS_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rowsS.length; i++) {
      if (String(rowsS[i][0] || '').trim().toLowerCase() === nickKey) {
        rowNum = 2 + i;
        cur = [
          nickKey, nick,
          Number(rowsS[i][2] || 0), Number(rowsS[i][3] || 0), Number(rowsS[i][4] || 0),
          Number(rowsS[i][5] || 0), Number(rowsS[i][6] || 0), nowIsoStr
        ];
        break;
      }
    }
  }
  if (won) {
    if (mode === '1v1') cur[2] += 1;
    else if (mode === '3v3') cur[3] += 1;
    else if (mode === '5v5') cur[4] += 1;
  } else {
    cur[5] += 1;
  }
  if (rowNum > 0) statsSh.getRange(rowNum, 1, 1, BATTLE_STATS_HEADERS_.length).setValues([cur]);
  else statsSh.appendRow(cur);

  return {
    ok: true,
    stats: { nickname: nick, wins1v1: cur[2], wins3v3: cur[3], wins5v5: cur[4], losses: cur[5], forgedTotal: cur[6] }
  };
}

function fetchOverallWinsMapEs5_() {
  var cache = CacheService.getScriptCache();
  try {
    var c = cache.get('WOTAN_OVERALL_WINS_MAP_V1');
    if (c) return JSON.parse(c);
  } catch (e) {}
  var out = {};
  try {
    var res = UrlFetchApp.fetch('https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json?t=' + Math.floor(Date.now() / 60000), { muteHttpExceptions: true });
    if (res.getResponseCode() === 200) {
      var obj = JSON.parse(res.getContentText() || '{}');
      var list = obj.ranking || [];
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        var nk = String((r && r.winner) || '').trim().toLowerCase();
        if (nk) out[nk] = { name: String(r.winner), wins: Number(r.wins || 0), trophies: Number(r.trophies || 0) };
      }
      var ser = JSON.stringify(out);
      if (ser.length < 95000) cache.put('WOTAN_OVERALL_WINS_MAP_V1', ser, 120);
    }
  } catch (e2) {}
  return out;
}

function handleGetDeadInviteData_(params) {
  var vault = getVaultSpreadsheetFast_();
  var invSh = ensureCustomSheetEs5_(vault, 'DeadInvites', DEAD_INVITE_HEADERS_);
  var stSh = ensureCustomSheetEs5_(vault, 'DeadInviteStats', DEAD_STATS_HEADERS_);

  var invites = [];
  var lastI = invSh.getLastRow();
  if (lastI >= 2) {
    var rowsI = invSh.getRange(2, 1, lastI - 1, DEAD_INVITE_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rowsI.length; i++) {
      var r = rowsI[i];
      var log = [];
      try { log = JSON.parse(r[9] || '[]'); } catch (e) { log = []; }
      invites.push({
        inviteId: String(r[0] || ''),
        challengerKey: String(r[1] || ''),
        challenger: String(r[2] || ''),
        targetKey: String(r[3] || ''),
        target: String(r[4] || ''),
        wagerTrophies: Number(r[5] || 250),
        racesTotal: Number(r[6] || 9),
        challengerScore: Number(r[7] || 0),
        targetScore: Number(r[8] || 0),
        raceLog: log,
        status: String(r[10] || 'PENDING'),
        winner: String(r[11] || ''),
        createdAt: String(r[12] || ''),
        updatedAt: String(r[13] || '')
      });
    }
  }

  var stats = {};
  var lastS = stSh.getLastRow();
  if (lastS >= 2) {
    var rowsS = stSh.getRange(2, 1, lastS - 1, DEAD_STATS_HEADERS_.length).getDisplayValues();
    for (var j = 0; j < rowsS.length; j++) {
      var rs = rowsS[j];
      var nk = String(rs[0] || '').trim().toLowerCase();
      if (!nk) continue;
      stats[nk] = {
        nickname: String(rs[1] || nk),
        survivorWins: Number(rs[2] || 0),
        seriesLosses: Number(rs[3] || 0),
        trophiesNet: Number(rs[4] || 0),
        updatedAt: String(rs[5] || '')
      };
    }
  }

  return { ok: true, minWinsRequired: 250, wagerTrophies: 250, racesTotal: 9, invites: invites.reverse(), stats: stats };
}

function handleCreateDeadInvitePost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required to send a DEAD INVITE.' };
  var challenger = String(user.nickname || '').trim();
  var cKey = challenger.toLowerCase();
  var target = String(data.targetNickname || '').trim().slice(0, 48);
  var tKey = target.toLowerCase();
  if (!tKey || cKey === tKey) return { ok: false, error: 'Select a valid rival pilot.' };

  var winsMap = fetchOverallWinsMapEs5_();
  var cInfo = winsMap[cKey] || { wins: 0 };
  var tInfo = winsMap[tKey] || { wins: 0, name: target };
  if (cInfo.wins < 250) {
    return { ok: false, error: 'Locked: ' + challenger + ' has ' + cInfo.wins + ' wins (250+ total wins required).' };
  }
  if (tInfo.wins < 250) {
    return { ok: false, error: 'Locked: target ' + target + ' has ' + tInfo.wins + ' wins (250+ required).' };
  }

  var invSh = ensureCustomSheetEs5_(vault, 'DeadInvites', DEAD_INVITE_HEADERS_);
  var lastI = invSh.getLastRow();
  if (lastI >= 2) {
    var rows = invSh.getRange(2, 1, lastI - 1, 11).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var st = String(rows[i][10] || '');
      if (st !== 'PENDING' && st !== 'ACCEPTED') continue;
      var pairA = String(rows[i][1] || ''), pairB = String(rows[i][3] || '');
      if ((pairA === cKey && pairB === tKey) || (pairA === tKey && pairB === cKey)) {
        return { ok: false, error: 'An active DEAD INVITE already exists between these two drivers.' };
      }
    }
  }

  var nowIsoStr = nowIso();
  var id = 'DEAD_' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
  invSh.appendRow([id, cKey, challenger, tKey, tInfo.name || target, 250, 9, 0, 0, '[]', 'PENDING', '', nowIsoStr, nowIsoStr]);
  return { ok: true, inviteId: id, status: 'PENDING', wagerTrophies: 250, racesTotal: 9 };
}

function handleRespondDeadInvitePost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required.' };
  var nickKey = String(user.nickname || '').trim().toLowerCase();
  var inviteId = String(data.inviteId || '').trim();
  var accept = Boolean(data.accept);

  var invSh = ensureCustomSheetEs5_(vault, 'DeadInvites', DEAD_INVITE_HEADERS_);
  var lastI = invSh.getLastRow();
  if (lastI < 2) return { ok: false, error: 'Dead Invite not found.' };
  var rows = invSh.getRange(2, 1, lastI - 1, DEAD_INVITE_HEADERS_.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '') !== inviteId) continue;
    if (String(rows[i][10] || '') !== 'PENDING') return { ok: false, error: 'Invite is no longer pending.' };
    if (String(rows[i][3] || '') !== nickKey && !isAdminUser(user)) {
      return { ok: false, error: 'Only the challenged pilot can accept or decline.' };
    }
    var newStatus = accept ? 'ACCEPTED' : 'DECLINED';
    invSh.getRange(2 + i, 11).setValue(newStatus);
    invSh.getRange(2 + i, 14).setValue(nowIso());
    return { ok: true, inviteId: inviteId, status: newStatus };
  }
  return { ok: false, error: 'Dead Invite not found.' };
}

function bumpDeadStatEs5_(stSh, nk, nick, wonSeries, trophyDelta) {
  var nowIsoStr = nowIso();
  var lastS = stSh.getLastRow();
  var rowNum = -1;
  var cur = [nk, nick, 0, 0, 0, nowIsoStr];
  if (lastS >= 2) {
    var rows = stSh.getRange(2, 1, lastS - 1, DEAD_STATS_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === nk) {
        rowNum = 2 + i;
        cur = [nk, nick, Number(rows[i][2] || 0), Number(rows[i][3] || 0), Number(rows[i][4] || 0), nowIsoStr];
        break;
      }
    }
  }
  if (wonSeries) cur[2] += 1;
  else cur[3] += 1;
  cur[4] += trophyDelta;
  if (rowNum > 0) stSh.getRange(rowNum, 1, 1, DEAD_STATS_HEADERS_.length).setValues([cur]);
  else stSh.appendRow(cur);
}

function handleRecordDeadInviteRacePost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required.' };
  var nickKey = String(user.nickname || '').trim().toLowerCase();
  var inviteId = String(data.inviteId || '').trim();
  var winKey = String(data.raceWinnerNick || '').trim().toLowerCase();
  var note = String(data.trackNote || '').trim().slice(0, 60);

  var invSh = ensureCustomSheetEs5_(vault, 'DeadInvites', DEAD_INVITE_HEADERS_);
  var stSh = ensureCustomSheetEs5_(vault, 'DeadInviteStats', DEAD_STATS_HEADERS_);
  var lastI = invSh.getLastRow();
  if (lastI < 2) return { ok: false, error: 'Dead Invite not found.' };
  var rows = invSh.getRange(2, 1, lastI - 1, DEAD_INVITE_HEADERS_.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '') !== inviteId) continue;
    var r = rows[i];
    if (String(r[10] || '') !== 'ACCEPTED') return { ok: false, error: 'Match must be ACCEPTED before logging races.' };
    var cKey = String(r[1] || ''), cName = String(r[2] || '');
    var tKey = String(r[3] || ''), tName = String(r[4] || '');
    if (nickKey !== cKey && nickKey !== tKey && !isAdminUser(user)) {
      return { ok: false, error: 'Only duel participants or admin can record Dead Canyon races.' };
    }
    if (winKey !== cKey && winKey !== tKey) return { ok: false, error: 'Race winner must be challenger or target.' };

    var cScore = Number(r[7] || 0);
    var tScore = Number(r[8] || 0);
    if (winKey === cKey) cScore += 1; else tScore += 1;
    var log = [];
    try { log = JSON.parse(r[9] || '[]'); } catch (e) { log = []; }
    log.push({ race: log.length + 1, winner: winKey === cKey ? cName : tName, note: note, at: nowIso() });

    var racesDone = cScore + tScore;
    var status = 'ACCEPTED';
    var seriesWinner = '';
    if (cScore >= 5 || tScore >= 5 || racesDone >= 9) {
      status = 'COMPLETED';
      var cWon = cScore > tScore;
      seriesWinner = cWon ? cName : tName;
      bumpDeadStatEs5_(stSh, cKey, cName, cWon, cWon ? 250 : -250);
      bumpDeadStatEs5_(stSh, tKey, tName, !cWon, !cWon ? 250 : -250);
    }
    var rowIdx = 2 + i;
    invSh.getRange(rowIdx, 8, 1, 7).setValues([[cScore, tScore, JSON.stringify(log), status, seriesWinner, r[12], nowIso()]]);
    return { ok: true, inviteId: inviteId, challengerScore: cScore, targetScore: tScore, status: status, winner: seriesWinner };
  }
  return { ok: false, error: 'Dead Invite not found.' };
}

// ===== Player notifications (bell) + verified-only CAR'd forge =====
var NOTIFICATION_HEADERS_ = ['id', 'target', 'title', 'body', 'link', 'createdAt', 'createdBy', 'readBy'];
var VERIFIED_DRIVERS_URL_ = 'https://quiet-credit-fb04.wotanrace.workers.dev/verified-drivers';

function isVerifiedDriverNick_(nick) {
  if (matchExcommunicado_(nick)) return false; /* EXCOMMUNICADO sobrepoe verified-only */
  try {
    var cache = CacheService.getScriptCache();
    var raw = cache.get('WOTAN_VERIFIED_DRIVERS_V1');
    if (!raw) {
      var res = UrlFetchApp.fetch(VERIFIED_DRIVERS_URL_, { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) return false;
      raw = res.getContentText();
      cache.put('WOTAN_VERIFIED_DRIVERS_V1', raw, 300);
    }
    var data = JSON.parse(raw);
    var key = String(nick || '').trim().toLowerCase();
    return (data.nicknames || []).some(function (n) { return String(n).trim().toLowerCase() === key; });
  } catch (e) { return false; }
}

function handleGetNotificationsPost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required.' };
  var nickKey = String(user.nickname || '').trim().toLowerCase();
  var sh = ensureCustomSheetEs5_(vault, 'Notifications', NOTIFICATION_HEADERS_);
  var out = [];
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, NOTIFICATION_HEADERS_.length).getDisplayValues();
    for (var i = rows.length - 1; i >= 0 && out.length < 50; i--) {
      var target = String(rows[i][1] || '').trim().toLowerCase();
      if (target !== 'all' && target !== nickKey) continue;
      var readBy = [];
      try { readBy = JSON.parse(rows[i][7] || '[]'); } catch (e) { readBy = []; }
      out.push({
        id: String(rows[i][0] || ''), target: target,
        title: String(rows[i][2] || ''), body: String(rows[i][3] || ''),
        link: String(rows[i][4] || ''), createdAt: String(rows[i][5] || ''),
        createdBy: String(rows[i][6] || ''),
        read: readBy.indexOf(nickKey) >= 0
      });
    }
  }
  var unread = out.filter(function (n) { return !n.read; }).length;
  return { ok: true, notifications: out, unread: unread };
}

function handleMarkNotificationsReadPost_(data) {
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) return { ok: false, authRequired: true, error: 'Sign in required.' };
  var nickKey = String(user.nickname || '').trim().toLowerCase();
  var sh = ensureCustomSheetEs5_(vault, 'Notifications', NOTIFICATION_HEADERS_);
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, NOTIFICATION_HEADERS_.length).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var target = String(rows[i][1] || '').trim().toLowerCase();
      if (target !== 'all' && target !== nickKey) continue;
      var readBy = [];
      try { readBy = JSON.parse(rows[i][7] || '[]'); } catch (e) { readBy = []; }
      if (readBy.indexOf(nickKey) < 0) {
        readBy.push(nickKey);
        sh.getRange(2 + i, 8).setValue(JSON.stringify(readBy.slice(-500)));
      }
    }
  }
  return { ok: true };
}

function handleAdminSendNotificationPost_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return { ok: false, error: 'Admin only.' };
  var target = String(data.target || 'all').trim().toLowerCase().slice(0, 60) || 'all';
  var title = String(data.title || '').trim().slice(0, 120);
  var body = String(data.body || '').trim().slice(0, 600);
  var link = String(data.link || '').trim().slice(0, 300);
  if (!title || !body) return { ok: false, error: 'Title and body are required.' };
  if (link && !/^https:\/\//i.test(link) && link.charAt(0) !== '/') link = '';
  var sh = ensureCustomSheetEs5_(vault, 'Notifications', NOTIFICATION_HEADERS_);
  var id = 'NTF_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase();
  sh.appendRow([id, target, title, body, link, nowIso(), 'ADMIN', '[]']);
  return { ok: true, id: id, target: target };
}

function handleAdminListNotificationsPost_(data) {
  var vault = getVaultSpreadsheet();
  var guard = requireAdminUser(vault, data.sessionToken || '');
  if (!guard.ok) return { ok: false, error: 'Admin only.' };
  var sh = ensureCustomSheetEs5_(vault, 'Notifications', NOTIFICATION_HEADERS_);
  var out = [];
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, NOTIFICATION_HEADERS_.length).getDisplayValues();
    for (var i = rows.length - 1; i >= 0 && out.length < 50; i--) {
      var readBy = [];
      try { readBy = JSON.parse(rows[i][7] || '[]'); } catch (e) { readBy = []; }
      out.push({
        id: String(rows[i][0] || ''), target: String(rows[i][1] || ''),
        title: String(rows[i][2] || ''), body: String(rows[i][3] || ''),
        link: String(rows[i][4] || ''), createdAt: String(rows[i][5] || ''),
        readCount: readBy.length
      });
    }
  }
  return { ok: true, notifications: out };
}

/* ================= SOUL COLLECTOR (2026-12-29) ================= */
/* =====================================================================
   SOUL COLLECTOR — backend (Wotan Race)
   Owner rule (2026-12-29): tab inside every logged-in player's profile.
   Everyone logged in can VIEW; only a player who reached 777 DOOM wins
   (doomSeasonWins >= 777) inside the current 10,000-race cycle can USE
   it. Exactly 1 soul per cycle, victim from the Top 100. INFERNAL and
   VALHALLA players may be listed but are IMMORTAL — CANNOT BE COLLECTED.
   If 2+ players reach 777 almost together, all are temporary DOOM, but
   the first one to collect ascends to INFERNAL and the late one loses.
   The event then stays closed until the cycle resets at 10,000 races.

   Deployment shape: this file is meant to live next to Code.gs in the
   same Apps Script project (clasp pushes every .gs file), or be appended
   verbatim to the end of Code.gs. It reuses existing Code.gs helpers:
   jsonResponse, nowIso, resolveSession, getVaultSpreadsheet,
   getAllDriverProfilesPayload, matchExcommunicado_, checkRateLimit_.
   Routing lines live in routing.patch.txt. collectSoul MUST stay a
   non-read-only doPost action so it runs under the global script lock —
   that lock is what makes "first collector wins" atomic.

   All user-facing strings are English (site rule).
   ===================================================================== */

var SOUL_STATE_PROP_KEY_ = 'SOUL_COLLECTOR_STATE_V1';
var SOUL_OVERALL_URL_ = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
var SOUL_DOOM_URL_ = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/wotan_website/data/doom.json';
var SOUL_DEFAULT_TRIGGER_WINS_ = 777;
var SOUL_DEFAULT_CYCLE_RACES_ = 10000;
var SOUL_TOP_LIMIT_ = 100;

/* ---------------------------------------------------------------------
   PURE CORE — no Apps Script globals below this line until the wrapper
   section. The Node test (test-soul-collector.js) loads this exact file
   and exercises these functions, so what is tested is what ships.
   --------------------------------------------------------------------- */

function soulKey_(name) {
  return String(name || '').trim().toLowerCase();
}

function soulNum_(v, fallback) {
  var n = Number(v);
  return isFinite(n) ? n : (fallback || 0);
}

/* Cycle meta from overall.json, with the owner's constants as fallback.
   Prefers the tracker's own doomCycle* fields; derives them from
   totalRaces only when the tracker does not provide them. */
function soulCycleMeta_(overall, doom) {
  overall = overall || {};
  doom = doom || {};
  var triggerWins = Math.max(1, Math.floor(soulNum_(
    overall.doomTriggerWins != null ? overall.doomTriggerWins : doom.triggerWins,
    SOUL_DEFAULT_TRIGGER_WINS_)));
  var cycleSize = Math.max(100, Math.floor(soulNum_(
    overall.doomCycleSize != null ? overall.doomCycleSize : doom.cycleSizeRaces,
    SOUL_DEFAULT_CYCLE_RACES_)));
  var totalRaces = Math.max(0, Math.floor(soulNum_(overall.totalRaces, 0)));
  var derivedCycle = totalRaces > 0 ? Math.floor((totalRaces - 1) / cycleSize) + 1 : 1;
  var cycleNumber = Math.max(1, Math.floor(soulNum_(overall.doomCycleNumber, derivedCycle)));
  var cycleStartRace = Math.max(1, Math.floor(soulNum_(
    overall.doomCycleStartRace, (cycleNumber - 1) * cycleSize + 1)));
  var cycleEndRace = Math.max(cycleStartRace, Math.floor(soulNum_(
    overall.doomCycleEndRace, cycleNumber * cycleSize)));
  return {
    cycleNumber: cycleNumber,
    totalRaces: totalRaces,
    cycleSizeRaces: cycleSize,
    cycleStartRace: cycleStartRace,
    cycleEndRace: cycleEndRace,
    racesToReset: Math.max(0, cycleEndRace - totalRaces),
    triggerWins: triggerWins
  };
}

function soulSeasonWins_(row, cycleNumber) {
  if (!row) return 0;
  if (row.doomSeasonWins != null && isFinite(Number(row.doomSeasonWins))) {
    return Math.max(0, Number(row.doomSeasonWins));
  }
  /* Same fallback the DOOM page uses: cycle 1 season wins == total wins. */
  return cycleNumber === 1 ? Math.max(0, soulNum_(row.wins, 0)) : 0;
}

/* Alias index from getAllDriverProfilesPayload(vault).profiles:
   { nickKey: { nickname, discordId, discordHandle, ... } }.
   Two nicknames sharing a Discord ID are the same human (Kire/Kireee).
   A profile whose discordHandle equals the account nickname also links
   that profile key in (account "Kire" -> profile "kireee", handle "Kire"). */
function soulAliasIndex_(profiles) {
  profiles = (profiles && typeof profiles === 'object') ? profiles : {};
  var discordIdByKey = {};
  var keysByDiscordId = {};
  var keysByHandle = {};
  Object.keys(profiles).forEach(function (rawKey) {
    var p = profiles[rawKey] || {};
    var key = soulKey_(p.nickname || rawKey);
    if (!key) return;
    var discordId = String(p.discordId || '').trim();
    if (discordId) {
      discordIdByKey[key] = discordId;
      if (!keysByDiscordId[discordId]) keysByDiscordId[discordId] = [];
      if (keysByDiscordId[discordId].indexOf(key) === -1) keysByDiscordId[discordId].push(key);
    }
    var handleKey = soulKey_(p.discordHandle);
    if (handleKey) {
      if (!keysByHandle[handleKey]) keysByHandle[handleKey] = [];
      if (keysByHandle[handleKey].indexOf(key) === -1) keysByHandle[handleKey].push(key);
    }
  });
  return {
    discordIdByKey: discordIdByKey,
    keysByDiscordId: keysByDiscordId,
    keysByHandle: keysByHandle
  };
}

/* Every nickname key that is the same human as `name`. Always includes
   the name itself, so exact-nickname matching works with no profiles. */
function soulIdentityKeys_(name, aliasIndex) {
  var start = soulKey_(name);
  var out = {};
  if (!start) return out;
  out[start] = true;
  if (!aliasIndex) return out;
  var queue = [start];
  var handleHits = aliasIndex.keysByHandle[start] || [];
  handleHits.forEach(function (k) { queue.push(k); });
  while (queue.length) {
    var key = queue.shift();
    if (out[key] && key !== start) continue;
    out[key] = true;
    var discordId = aliasIndex.discordIdByKey[key];
    if (discordId) {
      (aliasIndex.keysByDiscordId[discordId] || []).forEach(function (k) {
        if (!out[k]) queue.push(k);
      });
    }
  }
  return out;
}

function soulKeysOverlap_(a, b) {
  for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k) && b[k]) return true;
  return false;
}

/* Immortal registry: doom.json infernals/valhallas + infernals persisted
   by past harvests, expanded across aliases so an ascended Kireee also
   protects the Kire alias. Returns { key: 'INFERNAL'|'VALHALLA' } plus
   display names. VALHALLA wins over INFERNAL for the label. */
function soulImmortals_(doom, persisted, aliasIndex) {
  doom = doom || {};
  persisted = persisted || {};
  var kindByKey = {};
  var displayByKey = {};
  function add(map, kind) {
    if (!map || typeof map !== 'object') return;
    Object.keys(map).forEach(function (rawKey) {
      var entry = map[rawKey] || {};
      var display = String(entry.display || entry.nickname || rawKey || '').trim();
      var keys = soulIdentityKeys_(display || rawKey, aliasIndex);
      keys[soulKey_(rawKey)] = true;
      Object.keys(keys).forEach(function (k) {
        if (!k) return;
        if (kind === 'VALHALLA' || !kindByKey[k]) kindByKey[k] = kind;
        if (display && !displayByKey[k]) displayByKey[k] = display;
      });
    });
  }
  add(persisted.infernals, 'INFERNAL');
  add(doom.infernals, 'INFERNAL');
  add(doom.valhallas, 'VALHALLA');
  return { kindByKey: kindByKey, displayByKey: displayByKey };
}

/* Clean ranking: excommunicated rows removed (they never appear in
   winner tables and can never be collected), alias duplicates merged
   keeping the strongest row, sorted like the DOOM page
   (doomSeasonWins desc, then total wins desc). Rank = position here. */
function soulRanking_(overall, cycleNumber, aliasIndex, isExcommunicated) {
  var rows = (overall && Array.isArray(overall.ranking)) ? overall.ranking : [];
  var bestByGroup = {};
  rows.forEach(function (r) {
    if (!r) return;
    var nickname = String(r.winner || r.nickname || '').trim();
    if (!nickname) return;
    if (isExcommunicated && isExcommunicated(nickname)) return;
    var key = soulKey_(nickname);
    var discordId = aliasIndex ? aliasIndex.discordIdByKey[key] : '';
    var group = discordId ? ('discord:' + discordId) : ('nick:' + key);
    var row = {
      nickname: nickname,
      key: key,
      wins: Math.max(0, soulNum_(r.wins, 0)),
      doomSeasonWins: soulSeasonWins_(r, cycleNumber),
      trophies: Math.max(0, soulNum_(r.trophies, 0))
    };
    var prev = bestByGroup[group];
    if (!prev ||
        row.doomSeasonWins > prev.doomSeasonWins ||
        (row.doomSeasonWins === prev.doomSeasonWins && row.wins > prev.wins)) {
      bestByGroup[group] = row;
    }
  });
  var list = Object.keys(bestByGroup).map(function (g) { return bestByGroup[g]; });
  list.sort(function (a, b) {
    return (b.doomSeasonWins - a.doomSeasonWins) ||
           (b.wins - a.wins) ||
           (a.nickname < b.nickname ? -1 : (a.nickname > b.nickname ? 1 : 0));
  });
  list.forEach(function (row, i) { row.rank = i + 1; });
  return list;
}

function soulHarvestForCycle_(persisted, cycleNumber) {
  var harvests = (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests : [];
  for (var i = 0; i < harvests.length; i++) {
    if (Number(harvests[i] && harvests[i].cycle) === Number(cycleNumber)) return harvests[i];
  }
  return null;
}

/* Shared context builder for both actions. `input`:
   { overall, doom, persisted, profiles, accountNickname|null,
     isExcommunicated: fn(name)->bool }
   Everything the decision and the state payload need, computed once. */
function soulContext_(input) {
  input = input || {};
  var meta = soulCycleMeta_(input.overall, input.doom);
  var aliasIndex = soulAliasIndex_(input.profiles);
  var immortals = soulImmortals_(input.doom, input.persisted, aliasIndex);
  var ranking = soulRanking_(input.overall, meta.cycleNumber, aliasIndex, input.isExcommunicated);
  var harvestThisCycle = soulHarvestForCycle_(input.persisted, meta.cycleNumber);

  var me = null;
  if (input.accountNickname) {
    var myKeys = soulIdentityKeys_(input.accountNickname, aliasIndex);
    var myRow = null;
    ranking.forEach(function (row) {
      if (myKeys[row.key] && (!myRow || row.doomSeasonWins > myRow.doomSeasonWins)) myRow = row;
    });
    var myKind = null;
    Object.keys(myKeys).forEach(function (k) {
      if (immortals.kindByKey[k] === 'VALHALLA') myKind = 'VALHALLA';
      else if (immortals.kindByKey[k] && !myKind) myKind = immortals.kindByKey[k];
    });
    var mySeasonWins = myRow ? myRow.doomSeasonWins : 0;
    var eligible = mySeasonWins >= meta.triggerWins;
    me = {
      nickname: String(input.accountNickname),
      keys: myKeys,
      row: myRow,
      rankingNickname: myRow ? myRow.nickname : null,
      rank: myRow ? myRow.rank : null,
      doomSeasonWins: mySeasonWins,
      wins: myRow ? myRow.wins : 0,
      winsToTrigger: Math.max(0, meta.triggerWins - mySeasonWins),
      eligible: eligible,
      isInfernal: myKind === 'INFERNAL',
      isValhalla: myKind === 'VALHALLA',
      canCollect: eligible && !harvestThisCycle
    };
  }

  return {
    meta: meta,
    aliasIndex: aliasIndex,
    immortals: immortals,
    ranking: ranking,
    harvestThisCycle: harvestThisCycle,
    eventOpen: !harvestThisCycle,
    me: me,
    isExcommunicated: input.isExcommunicated || null
  };
}

function soulRowStatus_(ctx, row) {
  var kind = ctx.immortals.kindByKey[row.key];
  if (kind) return { status: 'IMMORTAL', immortalKind: kind, immortal: true };
  if (row.doomSeasonWins >= ctx.meta.triggerWins) {
    return { status: 'DOOM', immortalKind: null, immortal: false };
  }
  return { status: 'MORTAL', immortalKind: null, immortal: false };
}

function soulPublicRow_(ctx, row) {
  var st = soulRowStatus_(ctx, row);
  var isSelf = Boolean(ctx.me && ctx.me.keys[row.key]);
  var collectable = Boolean(
    ctx.me && ctx.me.canCollect && !isSelf && st.status === 'MORTAL' &&
    row.rank <= SOUL_TOP_LIMIT_);
  var reason = null;
  if (st.immortal) reason = 'IMMORTAL — CANNOT BE COLLECTED';
  else if (st.status === 'DOOM') reason = 'DOOM — CANNOT BE COLLECTED';
  else if (isSelf) reason = 'YOU CANNOT COLLECT YOUR OWN SOUL';
  else if (!ctx.eventOpen) reason = 'SOUL ALREADY COLLECTED THIS CYCLE';
  else if (!ctx.me) reason = 'SIGN IN TO USE THE SOUL COLLECTOR';
  else if (!ctx.me.eligible) reason = 'LOCKED — REACH ' + ctx.meta.triggerWins + ' DOOM WINS';
  return {
    rank: row.rank,
    nickname: row.nickname,
    wins: row.wins,
    doomSeasonWins: row.doomSeasonWins,
    trophies: row.trophies,
    status: st.status,
    immortalKind: st.immortalKind,
    immortal: st.immortal,
    isSelf: isSelf,
    collectable: collectable,
    reason: reason
  };
}

/* Public state payload for the profile tab. Never includes emails,
   session data or Discord IDs. */
function soulBuildState_(ctx, persisted) {
  var top100 = ctx.ranking.slice(0, SOUL_TOP_LIMIT_).map(function (row) {
    return soulPublicRow_(ctx, row);
  });
  var inTop = {};
  top100.forEach(function (r) { inTop[soulKey_(r.nickname)] = true; });

  /* INFERNAL/VALHALLA outside the Top 100 are still listed (owner rule:
     they may be listed, marked immortal). One entry per human. */
  var rankByKey = {};
  ctx.ranking.forEach(function (row) { rankByKey[row.key] = row; });
  var seenImmortal = {};
  var immortalsOutsideTop100 = [];
  Object.keys(ctx.immortals.kindByKey).sort().forEach(function (key) {
    if (inTop[key] || seenImmortal[key]) return;
    var keys = soulIdentityKeys_(key, ctx.aliasIndex);
    Object.keys(keys).forEach(function (k) { seenImmortal[k] = true; });
    var row = rankByKey[key] || null;
    immortalsOutsideTop100.push({
      rank: row ? row.rank : null,
      nickname: ctx.immortals.displayByKey[key] || (row ? row.nickname : key),
      wins: row ? row.wins : 0,
      doomSeasonWins: row ? row.doomSeasonWins : 0,
      trophies: row ? row.trophies : 0,
      status: 'IMMORTAL',
      immortalKind: ctx.immortals.kindByKey[key],
      immortal: true,
      isSelf: Boolean(ctx.me && ctx.me.keys[key]),
      collectable: false,
      reason: 'IMMORTAL — CANNOT BE COLLECTED'
    });
  });

  var eligible = ctx.ranking
    .filter(function (row) { return row.doomSeasonWins >= ctx.meta.triggerWins; })
    .map(function (row) {
      return { nickname: row.nickname, rank: row.rank, doomSeasonWins: row.doomSeasonWins };
    });

  var me = null;
  if (ctx.me) {
    var reasonCode = null;
    var reason = null;
    if (!ctx.eventOpen) {
      reasonCode = 'ALREADY_COLLECTED_THIS_CYCLE';
      reason = 'SOUL ALREADY COLLECTED THIS CYCLE — NEXT EVENT AT RACE ' +
        (ctx.meta.cycleEndRace + 1).toLocaleString('en-US');
    } else if (!ctx.me.eligible) {
      reasonCode = 'NOT_ELIGIBLE';
      reason = 'LOCKED — REACH ' + ctx.meta.triggerWins + ' DOOM WINS (' +
        ctx.me.doomSeasonWins + '/' + ctx.meta.triggerWins + ')';
    }
    me = {
      loggedIn: true,
      nickname: ctx.me.nickname,
      rankingNickname: ctx.me.rankingNickname,
      rank: ctx.me.rank,
      doomSeasonWins: ctx.me.doomSeasonWins,
      wins: ctx.me.wins,
      winsToTrigger: ctx.me.winsToTrigger,
      eligible: ctx.me.eligible,
      canCollect: ctx.me.canCollect,
      isInfernal: ctx.me.isInfernal,
      isValhalla: ctx.me.isValhalla,
      reasonCode: reasonCode,
      reason: reason
    };
  }

  return {
    ok: true,
    cycle: {
      number: ctx.meta.cycleNumber,
      totalRaces: ctx.meta.totalRaces,
      cycleSizeRaces: ctx.meta.cycleSizeRaces,
      cycleStartRace: ctx.meta.cycleStartRace,
      cycleEndRace: ctx.meta.cycleEndRace,
      racesToReset: ctx.meta.racesToReset,
      triggerWins: ctx.meta.triggerWins,
      topLimit: SOUL_TOP_LIMIT_
    },
    eventOpen: ctx.eventOpen,
    harvestThisCycle: ctx.harvestThisCycle,
    harvests: (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests : [],
    eligible: eligible,
    me: me,
    top100: top100,
    immortalsOutsideTop100: immortalsOutsideTop100
  };
}

/* THE decision. Pure: same input -> same verdict, no writes.
   Returns { ok:true, harvest } or { ok:false, code, error }.
   Check order matters for the race: an already-recorded harvest for
   this cycle beats eligibility, so the late DOOM is told the soul is
   gone (they lose), not that they were never eligible. */
function soulDecideCollect_(ctx, targetName, collectedAtIso) {
  var target = String(targetName || '').trim().slice(0, 60);
  if (!ctx.me) {
    return { ok: false, code: 'AUTH_REQUIRED', error: 'Sign in required to use the SOUL COLLECTOR.' };
  }
  if (!target) {
    return { ok: false, code: 'TARGET_REQUIRED', error: 'Choose a soul from the Top 100.' };
  }
  if (ctx.isExcommunicated && ctx.isExcommunicated(target)) {
    return { ok: false, code: 'TARGET_EXCOMMUNICATED', error: 'EXCOMMUNICADO souls cannot be collected.' };
  }
  if (ctx.harvestThisCycle) {
    return {
      ok: false,
      code: 'ALREADY_COLLECTED_THIS_CYCLE',
      error: 'The soul of this cycle was already collected by ' +
        String(ctx.harvestThisCycle.collector || 'another DOOM') +
        '. The event reopens when the cycle resets at race ' +
        (ctx.meta.cycleEndRace + 1).toLocaleString('en-US') + '.'
    };
  }
  if (!ctx.me.eligible) {
    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      error: 'LOCKED — only a DOOM with ' + ctx.meta.triggerWins +
        ' DOOM wins in this cycle can collect a soul. You have ' +
        ctx.me.doomSeasonWins + '/' + ctx.meta.triggerWins + '.'
    };
  }
  var targetKeys = soulIdentityKeys_(target, ctx.aliasIndex);
  if (soulKeysOverlap_(ctx.me.keys, targetKeys)) {
    return { ok: false, code: 'TARGET_SELF', error: 'You cannot collect your own soul.' };
  }
  var targetRow = null;
  ctx.ranking.forEach(function (row) {
    if (targetKeys[row.key] && (!targetRow || row.doomSeasonWins > targetRow.doomSeasonWins)) {
      targetRow = row;
    }
  });
  if (targetRow && ctx.isExcommunicated && ctx.isExcommunicated(targetRow.nickname)) {
    return { ok: false, code: 'TARGET_EXCOMMUNICATED', error: 'EXCOMMUNICADO souls cannot be collected.' };
  }
  /* Immortal/DOOM protection is checked before the Top 100 cut, so an
     immortal ranked below 100 (or unranked) is still answered with the
     mandatory IMMORTAL label, never a plain "not Top 100". */
  var immortalKind = null;
  Object.keys(targetKeys).forEach(function (k) {
    if (ctx.immortals.kindByKey[k] === 'VALHALLA') immortalKind = 'VALHALLA';
    else if (ctx.immortals.kindByKey[k] && !immortalKind) immortalKind = ctx.immortals.kindByKey[k];
  });
  if (immortalKind) {
    return {
      ok: false,
      code: immortalKind === 'VALHALLA' ? 'TARGET_IMMORTAL_VALHALLA' : 'TARGET_IMMORTAL_INFERNAL',
      error: (targetRow ? targetRow.nickname : target) + ' is ' + immortalKind +
        ' — IMMORTAL, CANNOT BE COLLECTED.'
    };
  }
  if (targetRow && targetRow.doomSeasonWins >= ctx.meta.triggerWins) {
    return {
      ok: false,
      code: 'TARGET_DOOM_ACTIVE',
      error: targetRow.nickname + ' is an active DOOM — DOOM souls cannot be collected.'
    };
  }
  if (!targetRow || targetRow.rank > SOUL_TOP_LIMIT_) {
    return {
      ok: false,
      code: 'TARGET_NOT_TOP100',
      error: target + ' is not in the Top 100. Only a Top 100 soul can be collected.'
    };
  }
  return {
    ok: true,
    harvest: {
      cycle: ctx.meta.cycleNumber,
      collector: ctx.me.rankingNickname || ctx.me.nickname,
      collectorKey: soulKey_(ctx.me.rankingNickname || ctx.me.nickname),
      collectorAccountNickname: ctx.me.nickname,
      collectorDoomSeasonWins: ctx.me.doomSeasonWins,
      target: targetRow.nickname,
      targetKey: targetRow.key,
      targetRank: targetRow.rank,
      targetWins: targetRow.wins,
      targetDoomSeasonWins: targetRow.doomSeasonWins,
      targetTrophies: targetRow.trophies,
      totalRacesAtCollect: ctx.meta.totalRaces,
      collectedAt: collectedAtIso || null
    }
  };
}

/* Apply a harvest to persisted state: record it and ascend the
   collector to INFERNAL immediately. Pure (returns a new object). */
function soulApplyHarvest_(persisted, harvest) {
  var next = {
    version: 1,
    harvests: (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests.slice() : [],
    infernals: {},
    targets: {}
  };
  var prevTargets = (persisted && persisted.targets) || {};
  Object.keys(prevTargets).forEach(function (k) { next.targets[k] = prevTargets[k]; });
  var prevInfernals = (persisted && persisted.infernals) || {};
  Object.keys(prevInfernals).forEach(function (k) { next.infernals[k] = prevInfernals[k]; });
  next.harvests.push(harvest);
  var prev = next.infernals[harvest.collectorKey] || {};
  next.infernals[harvest.collectorKey] = {
    display: harvest.collector,
    sinceCycle: prev.sinceCycle || harvest.cycle,
    collectedAt: harvest.collectedAt,
    souls: (Number(prev.souls) || 0) + 1,
    lastTarget: harvest.target,
    lastTargetRank: harvest.targetRank
  };
  return next;
}

/* ---------------------------------------------------------------------
   APPS SCRIPT WRAPPERS — I/O only. Decision logic stays in the pure
   core above. Fail-closed everywhere: if overall.json, doom.json, the
   identity registry or the persisted state cannot be read, collecting
   is refused rather than guessed.
   --------------------------------------------------------------------- */

function soulFetchJson_(url, fresh) {
  var bust = fresh ? Date.now() : Math.floor(Date.now() / 60000);
  var res = UrlFetchApp.fetch(url + '?t=' + bust, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  try {
    return JSON.parse(res.getContentText() || 'null');
  } catch (e) {
    return null;
  }
}

/* Returns { state, corrupt }. A corrupt property must never be silently
   reset: that would reopen a cycle whose soul was already collected. */
function soulLoadPersisted_() {
  var raw = PropertiesService.getScriptProperties().getProperty(SOUL_STATE_PROP_KEY_);
  if (!raw) return { state: { version: 1, harvests: [], infernals: {}, targets: {} }, corrupt: false };
  try {
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: null, corrupt: true };
    if (!Array.isArray(parsed.harvests)) parsed.harvests = [];
    if (!parsed.infernals || typeof parsed.infernals !== 'object') parsed.infernals = {};
    if (!parsed.targets || typeof parsed.targets !== 'object') parsed.targets = {};
    return { state: parsed, corrupt: false };
  } catch (e) {
    return { state: null, corrupt: true };
  }
}

function soulSavePersisted_(state) {
  PropertiesService.getScriptProperties()
    .setProperty(SOUL_STATE_PROP_KEY_, JSON.stringify(state));
}

function soulIsExcommunicated_(name) {
  try {
    return Boolean(matchExcommunicado_(name));
  } catch (e) {
    return false;
  }
}

/* Build the context from live sources. `fresh` forces cache-busting
   fetches (collect path); state reads may use the minute bucket.
   Returns { ctx, persisted } or { errorResponse } (plain object). */
function soulLiveContext_(vault, accountNickname, fresh) {
  var overall = soulFetchJson_(SOUL_OVERALL_URL_, fresh);
  if (!overall || !Array.isArray(overall.ranking)) {
    return { errorResponse: { ok: false, code: 'OVERALL_UNAVAILABLE', error: 'Scoreboard unavailable. Try again in a moment.' } };
  }
  var doom = soulFetchJson_(SOUL_DOOM_URL_, fresh);
  if (!doom || typeof doom !== 'object') {
    return { errorResponse: { ok: false, code: 'DOOM_DATA_UNAVAILABLE', error: 'DOOM registry unavailable. Try again in a moment.' } };
  }
  var loaded = soulLoadPersisted_();
  if (loaded.corrupt) {
    return { errorResponse: { ok: false, code: 'STATE_CORRUPT', error: 'SOUL COLLECTOR state is unreadable. Collection is locked until the owner fixes it.' } };
  }
  var profiles = null;
  try {
    var payload = getAllDriverProfilesPayload(vault);
    profiles = (payload && payload.profiles) || null;
  } catch (eProfiles) {
    profiles = null;
  }
  var ctx = soulContext_({
    overall: overall,
    doom: doom,
    persisted: loaded.state,
    profiles: profiles || {},
    accountNickname: accountNickname,
    isExcommunicated: soulIsExcommunicated_
  });
  ctx.identityRegistryOk = Boolean(profiles);
  return { ctx: ctx, persisted: loaded.state };
}

function soulAccountNickname_(user) {
  if (!user) return null;
  var nick = String(user.nickname || '').trim();
  if (!nick || nick.indexOf('@') !== -1) return null;
  return nick;
}

/* POST action=getSoulCollectorState, sessionToken optional.
   Read-only: routed without the script lock (see routing.patch.txt). */
function handleGetSoulCollectorState_(data) {
  data = data || {};
  var vault = getVaultSpreadsheet();
  var user = data.sessionToken ? resolveSession(vault, data.sessionToken) : null;
  var live = soulLiveContext_(vault, soulAccountNickname_(user), false);
  if (live.errorResponse) return jsonResponse(live.errorResponse);
  var state = soulBuildState_(live.ctx, live.persisted);
  var targetExtra = soulTargetStateExtra_(live.ctx, live.persisted);
  Object.keys(targetExtra).forEach(function (k) { state[k] = targetExtra[k]; });
  state.identityRegistryOk = live.ctx.identityRegistryOk;
  state.updatedAt = nowIso();
  return jsonResponse(state);
}

/* POST action=collectSoul, sessionToken + target required.
   MUST run under the doPost global lock (it is not in isReadOnlyPost):
   the lock serializes competing DOOMs, the persisted harvest check
   inside the lock makes the first collector win and the late one lose. */
function handleCollectSoul_(data) {
  data = data || {};
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, code: 'AUTH_REQUIRED', error: 'Sign in required to use the SOUL COLLECTOR.' });
  }
  var accountNickname = soulAccountNickname_(user);
  if (!accountNickname) {
    return jsonResponse({ ok: false, code: 'NICKNAME_REQUIRED', error: 'Set your in-game nickname before using the SOUL COLLECTOR.' });
  }
  if (!checkRateLimit_('soul_collect_' + String(user.email || '').toLowerCase(), 10, 60)) {
    return jsonResponse({ ok: false, code: 'RATE_LIMITED', error: 'Too many collection attempts. Wait a moment and try again.' });
  }
  var live = soulLiveContext_(vault, accountNickname, true);
  if (live.errorResponse) return jsonResponse(live.errorResponse);
  if (!live.ctx.identityRegistryOk) {
    /* Without the alias registry we cannot prove collector != target
       across aliases (Kire vs Kireee). Fail closed. */
    return jsonResponse({ ok: false, code: 'IDENTITY_UNAVAILABLE', error: 'Identity registry unavailable. Collection is locked until it recovers.' });
  }
  var verdict = soulDecideCollect_(live.ctx, data.target, nowIso());
  if (!verdict.ok) {
    var refused = { ok: false, code: verdict.code, error: verdict.error };
    refused.state = soulBuildState_(live.ctx, live.persisted);
    return jsonResponse(refused);
  }
  var nextPersisted = soulApplyHarvest_(live.persisted, verdict.harvest);
  soulSavePersisted_(nextPersisted);
  /* Rebuild the returned state from the pre-collect context plus the new
     harvest, without refetching: same ranking, event now closed. */
  live.ctx.harvestThisCycle = verdict.harvest;
  live.ctx.eventOpen = false;
  if (live.ctx.me) {
    live.ctx.me.canCollect = false;
    live.ctx.me.isInfernal = true;
  }
  live.ctx.immortals.kindByKey[verdict.harvest.collectorKey] = 'INFERNAL';
  live.ctx.immortals.displayByKey[verdict.harvest.collectorKey] = verdict.harvest.collector;
  return jsonResponse({
    ok: true,
    collected: true,
    ascendedToInfernal: true,
    harvest: verdict.harvest,
    state: soulBuildState_(live.ctx, nextPersisted)
  });
}

/* =====================================================================
   TARGET RADAR (owner order 2026-12-31 22:07/22:08/22:10)
   A DOOM (awakened at 777) or INFERNAL collector marks up to 2 future
   targets (slot 0 = left, slot 1 = right of COLLECTED CARS). Anyone
   else gets YOU ARE NOT WORTHY and the write is refused server-side.

   Anti-manipulation resolution (not a front flag):
   - Handshake: opening the selector asks the backend; identity comes
     from the session only. Worthiness is checked against server data
     (ranking/doom registry/harvests). Only a worthy player receives a
     short single-use nonce (CacheService, 180s) bound to
     session-hash + gametag + action + slot (+ target when known).
   - Submit consumes the nonce under the global doPost lock and
     REVALIDATES worthiness, target and slot before writing. Replay,
     another session's nonce, a swapped target/slot, or a direct API
     call without a handshake are all refused and write nothing.
   - Every stored target record is HMAC-SHA256 signed with a secret
     generated and kept ONLY in Script Properties (never in the repo,
     front, sheet or chat). Public reads verify the signature: a
     hand-edited/unsigned record is ignored and counted as divergence.
   - Audit log is append-only and hash-chained (each entry carries the
     previous entry's HMAC); editing/deleting an entry breaks the
     chain and verification reports it. Stored capped in Script
     Properties with an anchor hash for trimmed history.
   Limit, declared: whoever owns the Apps Script/Drive account or
   holds a worthy player's live session can act as that account by
   definition. This makes manipulation invalid/detectable on the site,
   it does not make the account owner powerless.
   ===================================================================== */

var SOUL_TARGET_SECRET_PROP_ = 'SOUL_TARGET_HMAC_SECRET_V1';
var SOUL_TARGET_AUDIT_PROP_ = 'SOUL_TARGET_AUDIT_V1';
var SOUL_TARGET_NONCE_PREFIX_ = 'SOUL_TARGET_NONCE_';
var SOUL_TARGET_NONCE_TTL_SEC_ = 180;
var SOUL_NOT_WORTHY_ = 'YOU ARE NOT WORTHY. ONLY DOOM / INFERNAL MAY MARK A TARGET.';

/* Worthy = DOOM awakened (eligible 777 this cycle) OR INFERNAL
   (immortal registry) OR a recorded collector. VALHALLA alone is not
   enough. Pure. */
function soulTargetWorthy_(ctx, persisted) {
  if (!ctx || !ctx.me) return false;
  if (ctx.me.eligible || ctx.me.isInfernal) return true;
  var harvests = (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests : [];
  for (var i = 0; i < harvests.length; i++) {
    var ck = soulKey_(harvests[i] && (harvests[i].collectorKey || harvests[i].collector));
    if (ck && ctx.me.keys[ck]) return true;
    var cKeys = soulIdentityKeys_(harvests[i] && harvests[i].collector, ctx.aliasIndex);
    if (soulKeysOverlap_(ctx.me.keys, cKeys)) return true;
  }
  return false;
}

function soulTargetCollectorKey_(ctx) {
  return soulKey_(ctx.me.rankingNickname || ctx.me.nickname);
}

/* Current stored slots for one collector: [rec|null, rec|null]. Pure. */
function soulTargetSlots_(persisted, collectorKey) {
  var all = (persisted && persisted.targets && typeof persisted.targets === 'object')
    ? persisted.targets : {};
  var entry = all[collectorKey] || {};
  var slots = Array.isArray(entry.slots) ? entry.slots : [];
  return [slots[0] || null, slots[1] || null];
}

/* THE target decision. Pure. slot 0|1; empty targetName = clear slot.
   Returns { ok:true, record|null } or { ok:false, code, error }. */
function soulDecideTarget_(ctx, persisted, slot, targetName, markedAtIso) {
  if (!ctx.me) {
    return { ok: false, code: 'AUTH_REQUIRED', error: SOUL_NOT_WORTHY_ };
  }
  if (!soulTargetWorthy_(ctx, persisted)) {
    return {
      ok: false, code: 'NOT_WORTHY', error: SOUL_NOT_WORTHY_,
      winsToTrigger: ctx.me.winsToTrigger, doomSeasonWins: ctx.me.doomSeasonWins,
      triggerWins: ctx.meta.triggerWins
    };
  }
  var slotNum = Number(slot);
  if (slotNum !== 0 && slotNum !== 1) {
    return { ok: false, code: 'TARGET_SLOT_INVALID', error: 'Invalid target slot.' };
  }
  var target = String(targetName || '').trim().slice(0, 60);
  if (!target) return { ok: true, record: null, slot: slotNum, cleared: true };
  if (ctx.isExcommunicated && ctx.isExcommunicated(target)) {
    return { ok: false, code: 'TARGET_EXCOMMUNICATED', error: 'EXCOMMUNICADO players cannot be marked as a target.' };
  }
  var targetKeys = soulIdentityKeys_(target, ctx.aliasIndex);
  if (soulKeysOverlap_(ctx.me.keys, targetKeys)) {
    return { ok: false, code: 'TARGET_SELF', error: 'You cannot mark yourself as a target.' };
  }
  /* Already collected by me = soul already taken, never a future target. */
  var harvests = (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests : [];
  for (var i = 0; i < harvests.length; i++) {
    var h = harvests[i] || {};
    var hCollectorKeys = soulIdentityKeys_(h.collector, ctx.aliasIndex);
    if (!soulKeysOverlap_(ctx.me.keys, hCollectorKeys)) continue;
    var hTargetKeys = soulIdentityKeys_(h.target, ctx.aliasIndex);
    if (soulKeysOverlap_(targetKeys, hTargetKeys)) {
      return { ok: false, code: 'TARGET_ALREADY_COLLECTED', error: 'That soul was already collected by you.' };
    }
  }
  var targetRow = null;
  ctx.ranking.forEach(function (row) {
    if (targetKeys[row.key] && (!targetRow || row.doomSeasonWins > targetRow.doomSeasonWins)) {
      targetRow = row;
    }
  });
  if (targetRow && ctx.isExcommunicated && ctx.isExcommunicated(targetRow.nickname)) {
    return { ok: false, code: 'TARGET_EXCOMMUNICATED', error: 'EXCOMMUNICADO players cannot be marked as a target.' };
  }
  var immortalKind = null;
  Object.keys(targetKeys).forEach(function (k) {
    if (ctx.immortals.kindByKey[k] === 'VALHALLA') immortalKind = 'VALHALLA';
    else if (ctx.immortals.kindByKey[k] && !immortalKind) immortalKind = ctx.immortals.kindByKey[k];
  });
  if (immortalKind) {
    return {
      ok: false, code: 'TARGET_IMMORTAL',
      error: (targetRow ? targetRow.nickname : target) + ' is ' + immortalKind + ' — IMMORTAL, CANNOT BE A TARGET.'
    };
  }
  if (targetRow && targetRow.doomSeasonWins >= ctx.meta.triggerWins) {
    return { ok: false, code: 'TARGET_DOOM_ACTIVE', error: targetRow.nickname + ' is an active DOOM — DOOM cannot be marked as a target.' };
  }
  if (!targetRow || targetRow.rank > SOUL_TOP_LIMIT_) {
    return { ok: false, code: 'TARGET_NOT_TOP100', error: target + ' is not in the Top 100. Only a Top 100 player can be marked as a target.' };
  }
  /* Duplicate across my two slots is refused (replace the slot instead). */
  var mySlots = soulTargetSlots_(persisted, soulTargetCollectorKey_(ctx));
  for (var s = 0; s < 2; s++) {
    if (s === slotNum || !mySlots[s]) continue;
    var otherKeys = soulIdentityKeys_(mySlots[s].target, ctx.aliasIndex);
    if (soulKeysOverlap_(targetKeys, otherKeys)) {
      return { ok: false, code: 'TARGET_DUPLICATE', error: targetRow.nickname + ' is already marked in your other target slot.' };
    }
  }
  return {
    ok: true, slot: slotNum, cleared: false,
    record: {
      collector: ctx.me.rankingNickname || ctx.me.nickname,
      collectorKey: soulTargetCollectorKey_(ctx),
      slot: slotNum,
      target: targetRow.nickname,
      targetKey: targetRow.key,
      targetRank: targetRow.rank,
      targetWins: targetRow.wins,
      targetTrophies: targetRow.trophies,
      markedAt: markedAtIso || null
    }
  };
}

/* Apply a target record/clear to persisted state. Pure, preserves
   harvests/infernals/other collectors. Signature is added by wrapper. */
function soulApplyTarget_(persisted, collectorKey, collectorDisplay, slot, record) {
  var next = {
    version: 1,
    harvests: (persisted && Array.isArray(persisted.harvests)) ? persisted.harvests.slice() : [],
    infernals: {},
    targets: {}
  };
  var prevInfernals = (persisted && persisted.infernals) || {};
  Object.keys(prevInfernals).forEach(function (k) { next.infernals[k] = prevInfernals[k]; });
  var prevTargets = (persisted && persisted.targets) || {};
  Object.keys(prevTargets).forEach(function (k) { next.targets[k] = prevTargets[k]; });
  var slots = soulTargetSlots_(persisted, collectorKey).slice();
  slots[slot] = record || null;
  if (!slots[0] && !slots[1]) delete next.targets[collectorKey];
  else next.targets[collectorKey] = { collector: collectorDisplay, slots: slots };
  return next;
}

/* Canonical string covered by the record signature. Pure. */
function soulTargetCanon_(rec) {
  return ['target-v1', rec.collectorKey, rec.slot, rec.targetKey,
    rec.targetRank, rec.targetWins, rec.markedAt].join('|');
}

/* Flatten stored targets for public read. Signature check is the
   wrapper's job (needs the secret); this only shapes records. Pure. */
function soulTargetRecords_(persisted) {
  var out = [];
  var all = (persisted && persisted.targets && typeof persisted.targets === 'object')
    ? persisted.targets : {};
  Object.keys(all).sort().forEach(function (collectorKey) {
    var entry = all[collectorKey] || {};
    var slots = Array.isArray(entry.slots) ? entry.slots : [];
    for (var s = 0; s < 2; s++) {
      var rec = slots[s];
      if (!rec || typeof rec !== 'object') continue;
      out.push({
        collector: String(rec.collector || entry.collector || collectorKey),
        collectorKey: String(rec.collectorKey || collectorKey),
        slot: s,
        target: String(rec.target || ''),
        targetKey: String(rec.targetKey || soulKey_(rec.target)),
        targetRank: soulNum_(rec.targetRank, 0),
        targetWins: soulNum_(rec.targetWins, 0),
        targetTrophies: soulNum_(rec.targetTrophies, 0),
        markedAt: String(rec.markedAt || ''),
        sig: String(rec.sig || '')
      });
    }
  });
  return out;
}

/* ---- TARGET wrappers (I/O): secret, signature, audit, nonce ---- */

function soulTargetSecret_(createIfMissing) {
  var props = PropertiesService.getScriptProperties();
  var secret = String(props.getProperty(SOUL_TARGET_SECRET_PROP_) || '').trim();
  if (!secret && createIfMissing) {
    secret = Utilities.getUuid().replace(/-/g, '') +
      Utilities.getUuid().replace(/-/g, '') +
      Utilities.getUuid().replace(/-/g, '');
    props.setProperty(SOUL_TARGET_SECRET_PROP_, secret);
  }
  return secret;
}

function soulTargetHmacHex_(secret, text) {
  var payloadBytes = Utilities.newBlob(String(text || ''), 'text/plain').getBytes();
  var secretBytes = Utilities.newBlob(String(secret || ''), 'text/plain').getBytes();
  return bytesToHex_(Utilities.computeHmacSha256Signature(payloadBytes, secretBytes));
}

/* Verified public targets + divergence count. A record without a
   valid signature never renders. */
function soulVerifiedTargets_(persisted) {
  var records = soulTargetRecords_(persisted);
  var secret = soulTargetSecret_(false);
  var verified = [];
  var divergences = 0;
  records.forEach(function (rec) {
    var ok = Boolean(secret && rec.target && rec.sig &&
      constantTimeStringEquals_(soulTargetHmacHex_(secret, soulTargetCanon_(rec)), rec.sig));
    if (!ok) { divergences++; return; }
    verified.push({
      collector: rec.collector, collectorKey: rec.collectorKey, slot: rec.slot,
      target: rec.target, targetKey: rec.targetKey, targetRank: rec.targetRank,
      targetWins: rec.targetWins, targetTrophies: rec.targetTrophies,
      markedAt: rec.markedAt
    });
  });
  return { targets: verified, divergences: divergences };
}

function soulTargetAuditLoad_() {
  var raw = PropertiesService.getScriptProperties().getProperty(SOUL_TARGET_AUDIT_PROP_);
  if (!raw) return { anchor: '', entries: [] };
  try {
    var parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.entries)) return { anchor: '', entries: [], corrupt: true };
    return { anchor: String(parsed.anchor || ''), entries: parsed.entries };
  } catch (e) {
    return { anchor: '', entries: [], corrupt: true };
  }
}

function soulTargetAuditCanon_(entry) {
  return ['audit-v1', entry.prev, entry.at, entry.actor, entry.action,
    entry.slot, entry.target, entry.code].join('|');
}

/* Append one hash-chained audit entry. Capped by bytes (Script
   Properties value limit); trimmed history keeps its head as anchor
   so the remaining chain still verifies. */
function soulTargetAuditAppend_(secret, fields) {
  try {
    var audit = soulTargetAuditLoad_();
    var prev = audit.entries.length
      ? String(audit.entries[audit.entries.length - 1].hash || '')
      : String(audit.anchor || 'GENESIS');
    var entry = {
      at: nowIso(),
      actor: String(fields.actor || '').slice(0, 60),
      action: String(fields.action || '').slice(0, 24),
      slot: (fields.slot === 0 || fields.slot === 1) ? fields.slot : -1,
      target: String(fields.target || '').slice(0, 60),
      code: String(fields.code || '').slice(0, 40),
      prev: prev
    };
    entry.hash = soulTargetHmacHex_(secret, soulTargetAuditCanon_(entry));
    audit.entries.push(entry);
    while (audit.entries.length > 1 &&
           JSON.stringify(audit).length > 7000) {
      audit.anchor = String(audit.entries[0].hash || audit.anchor || '');
      audit.entries.shift();
    }
    PropertiesService.getScriptProperties()
      .setProperty(SOUL_TARGET_AUDIT_PROP_, JSON.stringify(audit));
    return entry.hash;
  } catch (eAudit) {
    return '';
  }
}

/* Verify the audit chain. Returns { valid, entries, head }. */
function soulTargetAuditVerify_() {
  var audit = soulTargetAuditLoad_();
  var secret = soulTargetSecret_(false);
  if (audit.corrupt) return { valid: false, entries: 0, head: '', corrupt: true };
  if (!audit.entries.length) return { valid: true, entries: 0, head: String(audit.anchor || '') };
  if (!secret) return { valid: false, entries: audit.entries.length, head: '' };
  var prev = String(audit.anchor || 'GENESIS');
  for (var i = 0; i < audit.entries.length; i++) {
    var entry = audit.entries[i];
    if (String(entry.prev || '') !== prev) {
      return { valid: false, entries: audit.entries.length, head: '', brokenAt: i };
    }
    var expected = soulTargetHmacHex_(secret, soulTargetAuditCanon_(entry));
    if (!constantTimeStringEquals_(expected, String(entry.hash || ''))) {
      return { valid: false, entries: audit.entries.length, head: '', brokenAt: i };
    }
    prev = String(entry.hash || '');
  }
  return { valid: true, entries: audit.entries.length, head: prev.slice(0, 16) };
}

/* Extra state block shared by read/handshake/submit responses. */
function soulTargetStateExtra_(ctx, persisted) {
  var verified = soulVerifiedTargets_(persisted);
  var audit = soulTargetAuditVerify_();
  var extra = {
    targets: verified.targets,
    targetDivergences: verified.divergences,
    targetAudit: { valid: audit.valid, entries: audit.entries, head: audit.head }
  };
  if (ctx && ctx.me) {
    extra.targetWorthy = soulTargetWorthy_(ctx, persisted);
    extra.myTargets = verified.targets.filter(function (t) {
      return ctx.me.keys[t.collectorKey];
    });
  }
  return extra;
}

function soulTargetRefusal_(ctx, persisted, code, error, extraFields) {
  var state = soulBuildState_(ctx, persisted);
  var extra = soulTargetStateExtra_(ctx, persisted);
  Object.keys(extra).forEach(function (k) { state[k] = extra[k]; });
  var out = { ok: false, code: code, error: error, state: state };
  if (extraFields) Object.keys(extraFields).forEach(function (k) { out[k] = extraFields[k]; });
  return jsonResponse(out);
}

/* POST action=targetHandshake, sessionToken + slot (+ target optional).
   Runs under the global doPost lock. Non-worthy gets NO nonce. */
function handleTargetHandshake_(data) {
  data = data || {};
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, code: 'NOT_WORTHY', error: SOUL_NOT_WORTHY_ });
  }
  var accountNickname = soulAccountNickname_(user);
  if (!accountNickname) {
    return jsonResponse({ ok: false, code: 'NOT_WORTHY', error: SOUL_NOT_WORTHY_ });
  }
  if (!checkRateLimit_('soul_target_hs_' + String(user.email || '').toLowerCase(), 30, 60)) {
    return jsonResponse({ ok: false, code: 'RATE_LIMITED', error: 'Too many attempts. Wait a moment and try again.' });
  }
  var live = soulLiveContext_(vault, accountNickname, true);
  if (live.errorResponse) return jsonResponse(live.errorResponse);
  var ctx = live.ctx;
  var slotNum = Number(data.slot);
  var secret = soulTargetSecret_(true);
  if (!soulTargetWorthy_(ctx, live.persisted)) {
    soulTargetAuditAppend_(secret, {
      actor: ctx.me.rankingNickname || ctx.me.nickname, action: 'HANDSHAKE_REFUSED',
      slot: (slotNum === 0 || slotNum === 1) ? slotNum : -1,
      target: String(data.target || ''), code: 'NOT_WORTHY'
    });
    return soulTargetRefusal_(ctx, live.persisted, 'NOT_WORTHY', SOUL_NOT_WORTHY_, {
      winsToTrigger: ctx.me.winsToTrigger,
      doomSeasonWins: ctx.me.doomSeasonWins,
      triggerWins: ctx.meta.triggerWins
    });
  }
  if (slotNum !== 0 && slotNum !== 1) {
    return soulTargetRefusal_(ctx, live.persisted, 'TARGET_SLOT_INVALID', 'Invalid target slot.');
  }
  var boundTarget = String(data.target || '').trim().slice(0, 60);
  var nonce = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var binding = {
    collectorKey: soulTargetCollectorKey_(ctx),
    sessionHash: soulTargetHmacHex_(secret, 'session|' + String(data.sessionToken || '')),
    action: 'markTarget',
    slot: slotNum,
    targetKey: boundTarget ? soulKey_(boundTarget) : '',
    bound: Boolean(boundTarget) || data.clear === true,
    exp: Date.now() + SOUL_TARGET_NONCE_TTL_SEC_ * 1000
  };
  CacheService.getScriptCache().put(
    SOUL_TARGET_NONCE_PREFIX_ + nonce, JSON.stringify(binding), SOUL_TARGET_NONCE_TTL_SEC_);
  var state = soulBuildState_(ctx, live.persisted);
  var extra = soulTargetStateExtra_(ctx, live.persisted);
  Object.keys(extra).forEach(function (k) { state[k] = extra[k]; });
  return jsonResponse({
    ok: true, worthy: true, nonce: nonce,
    expiresInSec: SOUL_TARGET_NONCE_TTL_SEC_, slot: slotNum, state: state
  });
}

/* POST action=markTarget, sessionToken + slot + target + nonce.
   Empty target = clear the slot. Global doPost lock serializes the
   nonce consume + write, so a nonce can never be spent twice. */
function handleMarkTarget_(data) {
  data = data || {};
  var vault = getVaultSpreadsheet();
  var user = resolveSession(vault, data.sessionToken || '');
  if (!user) {
    return jsonResponse({ ok: false, authRequired: true, code: 'NOT_WORTHY', error: SOUL_NOT_WORTHY_ });
  }
  var accountNickname = soulAccountNickname_(user);
  if (!accountNickname) {
    return jsonResponse({ ok: false, code: 'NOT_WORTHY', error: SOUL_NOT_WORTHY_ });
  }
  if (!checkRateLimit_('soul_target_mark_' + String(user.email || '').toLowerCase(), 20, 60)) {
    return jsonResponse({ ok: false, code: 'RATE_LIMITED', error: 'Too many attempts. Wait a moment and try again.' });
  }
  var live = soulLiveContext_(vault, accountNickname, true);
  if (live.errorResponse) return jsonResponse(live.errorResponse);
  var ctx = live.ctx;
  var secret = soulTargetSecret_(true);
  var actor = ctx.me.rankingNickname || ctx.me.nickname;
  var slotNum = Number(data.slot);
  var targetName = String(data.target || '').trim().slice(0, 60);

  function refuse(code, error, extraFields) {
    soulTargetAuditAppend_(secret, {
      actor: actor, action: 'MARK_REFUSED',
      slot: (slotNum === 0 || slotNum === 1) ? slotNum : -1,
      target: targetName, code: code
    });
    return soulTargetRefusal_(ctx, live.persisted, code, error, extraFields);
  }

  /* Consume the nonce first: any submit attempt burns it. */
  var nonce = String(data.nonce || '').trim();
  var binding = null;
  if (nonce) {
    var cache = CacheService.getScriptCache();
    var rawBinding = cache.get(SOUL_TARGET_NONCE_PREFIX_ + nonce);
    cache.remove(SOUL_TARGET_NONCE_PREFIX_ + nonce);
    if (rawBinding) {
      try { binding = JSON.parse(rawBinding); } catch (eBinding) { binding = null; }
    }
  }
  if (!binding) {
    return refuse('HANDSHAKE_REQUIRED', 'Target handshake required. Open the target selector and try again.');
  }
  if (!binding.exp || Date.now() > Number(binding.exp)) {
    return refuse('HANDSHAKE_EXPIRED', 'Target handshake expired. Open the target selector and try again.');
  }
  var sessionHash = soulTargetHmacHex_(secret, 'session|' + String(data.sessionToken || ''));
  if (binding.action !== 'markTarget' ||
      binding.collectorKey !== soulTargetCollectorKey_(ctx) ||
      !constantTimeStringEquals_(String(binding.sessionHash || ''), sessionHash) ||
      Number(binding.slot) !== slotNum ||
      (binding.bound && String(binding.targetKey || '') !== soulKey_(targetName))) {
    return refuse('HANDSHAKE_MISMATCH', 'Target handshake does not match this request. Open the target selector and try again.');
  }
  if (!live.ctx.identityRegistryOk) {
    return refuse('IDENTITY_UNAVAILABLE', 'Identity registry unavailable. Target marking is locked until it recovers.');
  }
  /* Full revalidation at write time: worthiness, target, slot. */
  var verdict = soulDecideTarget_(ctx, live.persisted, slotNum, targetName, nowIso());
  if (!verdict.ok) {
    return refuse(verdict.code, verdict.error, {
      winsToTrigger: verdict.winsToTrigger,
      doomSeasonWins: verdict.doomSeasonWins,
      triggerWins: verdict.triggerWins
    });
  }
  var record = verdict.record;
  if (record) record.sig = soulTargetHmacHex_(secret, soulTargetCanon_(record));
  var nextPersisted = soulApplyTarget_(
    live.persisted, soulTargetCollectorKey_(ctx), actor, slotNum, record);
  soulSavePersisted_(nextPersisted);
  soulTargetAuditAppend_(secret, {
    actor: actor, action: record ? 'MARK' : 'CLEAR',
    slot: slotNum, target: record ? record.target : targetName, code: 'OK'
  });
  var state = soulBuildState_(ctx, nextPersisted);
  var extra = soulTargetStateExtra_(ctx, nextPersisted);
  Object.keys(extra).forEach(function (k) { state[k] = extra[k]; });
  return jsonResponse({
    ok: true, marked: Boolean(record), cleared: !record,
    slot: slotNum, target: record ? record.target : null, state: state
  });
}
