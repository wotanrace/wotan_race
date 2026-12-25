const COUNTRIES = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola",
  "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados",
  "Belarus", "Belgium", "Belize", "Benin", "Bhutan",
  "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei",
  "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
  "Cameroon", "Canada", "Central African Republic", "Chad", "Chile",
  "China", "Colombia", "Comoros", "Congo", "Congo (DRC)",
  "Costa Rica", "Côte d'Ivoire", "Croatia", "Cuba", "Cyprus",
  "Czechia", "Denmark", "Djibouti", "Dominica", "Dominican Republic",
  "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea",
  "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland",
  "France", "Gabon", "Gambia", "Georgia", "Germany",
  "Ghana", "Greece", "Grenada", "Guatemala", "Guinea",
  "Guinea-Bissau", "Guyana", "Haiti", "Honduras", "Hungary",
  "Iceland", "India", "Indonesia", "Iran", "Iraq",
  "Ireland", "Israel", "Italy", "Jamaica", "Japan",
  "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo",
  "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon",
  "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania",
  "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives",
  "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius",
  "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia",
  "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia",
  "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua",
  "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway",
  "Oman", "Pakistan", "Palau", "Palestine", "Panama",
  "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland",
  "Portugal", "Qatar", "Romania", "Russia", "Rwanda",
  "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines",
  "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia",
  "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore",
  "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa",
  "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan",
  "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan",
  "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo",
  "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan",
  "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom",
  "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City",
  "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"
];

const COUNTRY_SET = new Set(COUNTRIES);
const COUNTRY_CANONICAL_BY_LOWER = new Map(COUNTRIES.map((country) => [country.toLocaleLowerCase("en-US"), country]));
const COUNTRY_NAME_SET = new Set(COUNTRY_CANONICAL_BY_LOWER.keys());

const CAR_KEYWORDS = [
  "acura rsx type-s",
  "audi a3",
  "audi tt",
  "cadillac escalade",
  "ford focus zx3",
  "ford mustang gt",
  "honda civic si",
  "hummer h2",
  "hyundai tiburon gt",
  "infiniti g35",
  "lexus is 300",
  "lincoln navigator",
  "mazda mx-5 miata",
  "mazda rx-7",
  "mazda rx-8",
  "mitsubishi 3000gt vr-4",
  "mitsubishi eclipse gsx",
  "mitsubishi lancer evolution viii",
  "nissan 240sx",
  "nissan 350z",
  "nissan sentra se-r spec-v",
  "nissan skyline gt-r r34",
  "peugeot 106",
  "peugeot 206",
  "pontiac gto",
  "subaru impreza wrx sti",
  "toyota celica gt-s",
  "toyota corolla ae86",
  "toyota supra",
  "vauxhall / opel corsa",
  "volkswagen golf gti"
];

const CAR_MODEL_NAMES = {
  "acura rsx type-s": "RSX Type-S",
  "audi a3": "A3",
  "audi tt": "TT",
  "cadillac escalade": "Escalade",
  "ford focus zx3": "Focus ZX3",
  "ford mustang gt": "Mustang GT",
  "honda civic si": "Civic Si",
  "hummer h2": "H2",
  "hyundai tiburon gt": "Tiburon GT",
  "infiniti g35": "G35",
  "lexus is 300": "IS 300",
  "lincoln navigator": "Navigator",
  "mazda mx-5 miata": "MX-5 Miata",
  "mazda rx-7": "RX-7",
  "mazda rx-8": "RX-8",
  "mitsubishi 3000gt vr-4": "3000GT VR-4",
  "mitsubishi eclipse gsx": "Eclipse GSX",
  "mitsubishi lancer evolution viii": "Lancer Evolution VIII",
  "nissan 240sx": "240SX",
  "nissan 350z": "350Z",
  "nissan sentra se-r spec-v": "Sentra SE-R Spec-V",
  "nissan skyline gt-r r34": "Skyline GT-R R34",
  "peugeot 106": "106",
  "peugeot 206": "206",
  "pontiac gto": "GTO",
  "subaru impreza wrx sti": "Impreza WRX STI",
  "toyota celica gt-s": "Celica GT-S",
  "toyota corolla ae86": "Corolla AE86",
  "toyota supra": "Supra",
  "vauxhall / opel corsa": "Corsa",
  "volkswagen golf gti": "Golf GTI"
};

function carModelName(carKey) { return CAR_MODEL_NAMES[carKey] || carKey; }
function resolveCarKey(value) {
  const normalized = normalizeProfileText(value);
  return CAR_KEYWORDS.find((key) => normalizeProfileText(key) === normalized || normalizeProfileText(carModelName(key)) === normalized)
    || profileCarFromText(value);
}

const RACE_KEYWORDS = [
  "bayview",
  "rockport",
  "2027_league"
];

const CREW_REGEX = /^\[[A-Z0-9]{2,4}\]$/;
function isCrewRoleName(value) { const name = String(value || "").trim(); return CREW_REGEX.test(name) || name.toUpperCase() === "GOAT"; }
const GAMETAG_PREFIX = "GameTag: ";
const VISA_PASS_ROLE_NAME = "VISA PASS";
const RACER_ROLE_NAME = "Racer";
const PRIMARY_CAR_ROLE_COLOR = 0x1E3A8A;
const BACKUP_CAR_ROLE_COLOR = 0x60A5FA;
const NICKNAME_ROSTER_MAX_AGE_SEC = 300;
const CARL_BOT_ID = "235148962103951360";

function normalizedRoleName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFE0E\uFE0F\uFEFF]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
}

function countryNameFromRole(value) {
  let normalized = normalizedRoleName(value);
  normalized = normalized.replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, "").trim();
  const codePref = normalized.match(/^[a-z]{2}\s+(.+)$/);
  if (codePref && COUNTRY_NAME_SET.has(codePref[1].trim())) {
    return codePref[1].trim();
  }
  const name = normalized.match(/[\p{L}\p{M}][\p{L}\p{M}\s'().-]*$/u);
  return name ? name[0].trim() : normalized;
}

function canonicalCountryName(value) {
  const cleanKey = countryNameFromRole(value);
  return COUNTRY_CANONICAL_BY_LOWER.get(cleanKey) || null;
}

function isLegacyPrefixedCountryRole(roleName) {
  const canonical = canonicalCountryName(roleName);
  return Boolean(canonical && String(roleName || "").trim() !== canonical);
}

function gameTagFromRoleName(value) {
  const name = String(value || "")
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFE0E\uFE0F\uFEFF]/g, "");
  const match = name.match(/^\s*gametag\s*[:：]\s*(\S.*?)\s*$/i);
  return match ? match[1].trim() : null;
}

function evaluateMemberRegistration(member, allRoles) {
  const memberRoleIds = new Set((member.roles || []).map(String));
  const userRoles = allRoles.filter((r) => memberRoleIds.has(String(r.id)));

  const crewRole = userRoles.find((r) => isCrewRoleName(r.name));
  const gameTagRole = userRoles.find((r) => gameTagFromRoleName(r.name));
  const registeredGameTag = gameTagRole ? gameTagFromRoleName(gameTagRole.name) : null;
  const nicknameDisplay = registeredGameTag || member.nick || null;

  const nationalityRole = userRoles.find((r) =>
    COUNTRY_SET.has(r.name) || COUNTRY_NAME_SET.has(countryNameFromRole(r.name))
  );

  const carRoles = userRoles.filter((r) =>
    CAR_KEYWORDS.some((car) => gameCarRoleMatches(r.name, car))
  );
  const raceRoles = userRoles.filter((r) =>
    RACE_KEYWORDS.some((kw) => r.name.toLowerCase().includes(kw))
  );
  const utcRoles = userRoles.filter((r) => /utc|gmt/i.test(r.name));

  const missing = [];
  if (!nicknameDisplay) missing.push("Nickname (`/gametag`)");
  if (!nationalityRole) missing.push("Nationality (`/nationality`)");
  if (carRoles.length === 0) missing.push("Car");
  if (raceRoles.length === 0) missing.push("Race");
  if (utcRoles.length === 0) missing.push("UTC");

  const maxAllowedUtcs = Math.max(raceRoles.length, 1);
  const hasDuplicateUtcForRace = utcRoles.length > maxAllowedUtcs;

  const isComplete = missing.length === 0 && !hasDuplicateUtcForRace;

  return {
    isComplete,
    nicknameDisplay,
    crew: crewRole ? crewRole.name : "-",
    nationality: nationalityRole ? nationalityRole.name : null,
    cars: carRoles.map((role) => {
      const carKey = CAR_KEYWORDS.find((car) => gameCarRoleMatches(role.name, car));
      return carKey ? carModelName(carKey) : role.name;
    }),
    races: raceRoles.map((r) => r.name),
    utcs: utcRoles.map((r) => r.name),
    memberRoleCount: memberRoleIds.size,
    matchedRoleNames: userRoles.map((r) => r.name),
    missing,
    hasDuplicateUtcForRace
  };
}

function pad(str, len) {
  const clean = String(str || "-");
  return clean.length > len ? clean.slice(0, len - 1) + "…" : clean.padEnd(len, " ");
}

async function verifyDiscordRequest(request, env) {
  const signature = request.headers.get("x-signature-ed25519");
  const timestamp = request.headers.get("x-signature-timestamp");
  const body = await request.text();

  if (!signature || !timestamp || !body) return { isValid: false };

  const hexToBytes = (hex) =>
    new Uint8Array(hex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));

  const publicKey = await crypto.subtle.importKey(
    "raw",
    hexToBytes(env.DISCORD_PUBLIC_KEY),
    { name: "Ed25519", namedCurve: "Ed25519" },
    false,
    ["verify"]
  );

  const isValid = await crypto.subtle.verify(
    "Ed25519",
    publicKey,
    hexToBytes(signature),
    new TextEncoder().encode(timestamp + body)
  );

  return { isValid, body: isValid ? JSON.parse(body) : null };
}

async function verifyMemberHasRole(guildId, userId, roleId, headers) {
  const response = await fetch(
    `https://discord.com/api/v10/guilds/${guildId}/members/${userId}`,
    { headers, cache: "no-store" }
  );
  if (!response.ok) return false;
  const member = await response.json();
  return (member.roles || []).some((id) => String(id) === String(roleId));
}

async function ensureRoleAssignableByWorker(guildId, targetRole, headers) {
  const [rolesRes, selfRes] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
    fetch("https://discord.com/api/v10/users/@me", { headers, cache: "no-store" })
  ]);
  if (!rolesRes.ok || !selfRes.ok) return { ok: false, reason: "Could not check the bot's role hierarchy." };
  const [roles, self] = await Promise.all([rolesRes.json(), selfRes.json()]);
  const memberRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${self.id}`, { headers, cache: "no-store" });
  if (!memberRes.ok) return { ok: false, reason: "Could not check the bot's highest server role." };
  const member = await memberRes.json();
  const assigned = new Set((member.roles || []).map(String));
  const botRoles = roles.filter((role) => assigned.has(String(role.id)))
    .sort((a, b) => (Number(b.position) || 0) - (Number(a.position) || 0));
  const botTopRole = botRoles[0] || null;
  const topPosition = Number(botTopRole?.position) || 0;
  if (targetRole.managed) {
    return { ok: false, reason: `Discord marks **${targetRole.name}** as an integration-managed role, so the bot cannot assign it directly.` };
  }
  if (Number(targetRole.position) >= topPosition) {
    return {
      ok: false,
      reason: `Discord sees the bot's highest assigned role as **${botTopRole?.name || "@everyone"}** (position ${topPosition}); **${targetRole.name}** is at position ${Number(targetRole.position) || 0}. Move the bot's actual assigned role above **${targetRole.name}**. A role named nationality_check with 0 members does not grant the bot that hierarchy.`
    };
  }
  return { ok: true };
}

async function protectRegistrationRoleFromCarl(guildId, roleId, headers) {
  const [rolesRes, selfRes] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
    fetch("https://discord.com/api/v10/users/@me", { headers, cache: "no-store" })
  ]);
  if (!rolesRes.ok || !selfRes.ok) return { ok: false, reason: "Could not read role hierarchy." };

  const [roles, self] = await Promise.all([rolesRes.json(), selfRes.json()]);
  const rolePickerBotRoles = roles.filter((role) =>
    (String(role.tags?.bot_id || "") === CARL_BOT_ID || normalizedRoleName(role.name) === "sapphire")
    && role.tags?.bot_id
  );
  if (!rolePickerBotRoles.length) return { ok: true };

  const selfMemberRes = await fetch(
    `https://discord.com/api/v10/guilds/${guildId}/members/${self.id}`,
    { headers, cache: "no-store" }
  );
  if (!selfMemberRes.ok) return { ok: false, reason: "Could not read the Worker bot's role." };

  const selfMember = await selfMemberRes.json();
  const selfRoleIds = new Set((selfMember.roles || []).map(String));
  const workerTopPosition = Math.max(0, ...roles.filter((role) => selfRoleIds.has(String(role.id))).map((role) => Number(role.position) || 0));
  const targetRole = roles.find((role) => String(role.id) === String(roleId));
  if (!targetRole) return { ok: false, reason: "Registration role was not found." };
  const highestPickerPosition = Math.max(...rolePickerBotRoles.map((role) => Number(role.position) || 0));
  if (Number(targetRole.position) > highestPickerPosition) return { ok: true };
  if (workerTopPosition <= highestPickerPosition) {
    return { ok: false, reason: "Move the nationality_check bot role above Sapphire and Carl-bot in Server Settings > Roles." };
  }

  const moveRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
    method: "PATCH",
    headers,
    body: JSON.stringify([{ id: String(roleId), position: highestPickerPosition + 1 }])
  });
  if (!moveRes.ok) return { ok: false, reason: "Discord denied the role hierarchy update. Move the nationality_check bot role above Sapphire and Carl-bot." };

  const verifyRolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
  if (!verifyRolesRes.ok) return { ok: false, reason: "Could not verify the protected role position." };
  const verifyRoles = await verifyRolesRes.json();
  const protectedRole = verifyRoles.find((role) => String(role.id) === String(roleId));
  const updatedPickerRoles = verifyRoles.filter((role) =>
    (String(role.tags?.bot_id || "") === CARL_BOT_ID || normalizedRoleName(role.name) === "sapphire")
    && role.tags?.bot_id
  );
  const highestVerifiedPickerPosition = Math.max(0, ...updatedPickerRoles.map((role) => Number(role.position) || 0));
  if (!protectedRole || !updatedPickerRoles.length || Number(protectedRole.position) <= highestVerifiedPickerPosition) {
    return { ok: false, reason: "Discord did not place the registration role above Sapphire and Carl-bot." };
  }
  return { ok: true };
}

const APPS_SCRIPT_SYNC_URL = "https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec";
const playerStatusCommandsRegistration = new Map();

async function signRegistrationPayload(payloadRaw, secret) {
  secret = String(secret || "").trim();
  if (!secret) throw new Error("Missing DISCORD_SYNC_HMAC_SECRET Worker secret for Apps Script sync signing.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadRaw)));
  return Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function pushCompletedRegistration(member, status, env) {
  const payloadRaw = JSON.stringify({
    complete: status.isComplete,
    discordId: member.user?.id || "",
    discord: member.user?.global_name || member.user?.username || "",
    nickname: status.nicknameDisplay || "",
    crew: status.crew || "-",
    nationality: status.nationality || "",
    cars: status.cars || [],
    races: status.races || [],
    utcs: status.utcs || [],
    completedAt: new Date().toISOString()
  });
  const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
  const response = await fetch(APPS_SCRIPT_SYNC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "syncDiscordRegistration", payload: payloadRaw, signature }),
    redirect: "follow"
  });
  const responseText = await response.text();
  let result;
  try { result = JSON.parse(responseText); } catch { result = { ok: false, error: responseText.slice(0, 500) }; }
  if (!response.ok || !result.ok) {
    throw new Error(`Apps Script registration sync failed (${response.status}): ${JSON.stringify(result)}`);
  }
  console.log("Discord registration synced", { discordId: member.user?.id, events: result.synced });
  return result;
}

function evaluateMemberProfile(member, allRoles) {
  const status = evaluateMemberRegistration(member, allRoles);
  const profileMissing = [];
  if (!status.nicknameDisplay) profileMissing.push("Nickname (`/gametag`)");
  if (!status.nationality) profileMissing.push("Nationality (`/nationality`)");
  if (status.cars.length === 0) profileMissing.push("Car");
  return {
    ...status,
    profileComplete: profileMissing.length === 0,
    profileMissing
  };
}

async function pushDriverProfileToSite(member, status, env, forceAdminOverwrite = false) {
  if (!env.DISCORD_SYNC_HMAC_SECRET) {
    throw new Error("Missing DISCORD_SYNC_HMAC_SECRET Worker secret.");
  }
  const discordId = String(member?.user?.id || "").trim();
  const nickname = String(status?.nicknameDisplay || "").trim();
  if (!nickname || !discordId) {
    throw new Error("Missing nickname or Discord user ID.");
  }
  const rawNationality = String(status?.nationality || '').trim();
  const nationality = canonicalCountryName(countryNameFromRole(rawNationality)) || countryNameFromRole(rawNationality);
  const flagChars = Array.from(rawNationality.replace(/[^\u{1F1E6}-\u{1F1FF}]/gu, ''));
  const countryCode = flagChars.length >= 2
    ? String.fromCodePoint(flagChars[0].codePointAt(0) - 127397).toLowerCase() + String.fromCodePoint(flagChars[1].codePointAt(0) - 127397).toLowerCase()
    : '';
  const payloadRaw = JSON.stringify({
    discordId,
    discord: member.nick || member.user?.global_name || member.user?.username || "",
    nickname,
    forceAdminOverwrite: Boolean(forceAdminOverwrite),
    nationality,
    countryCode,
    car1: (status.cars && status.cars[0]) || "",
    car2: (status.cars && status.cars[1]) || ""
  });
  const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
  const response = await fetch(APPS_SCRIPT_SYNC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "syncDriverProfile", payload: payloadRaw, signature }),
    redirect: "follow"
  });
  const responseText = await response.text();
  let result;
  try { result = JSON.parse(responseText); } catch { result = { ok: false, error: responseText.slice(0, 500) }; }
  if (!response.ok || !result.ok) {
    throw new Error(result.error || `Apps Script profile sync failed (${response.status}).`);
  }
  return result;
}

async function syncDiscordDriverProfileToSite(guildId, userId, headers, env, forceAdminOverwrite = false) {
  if (!guildId || !userId || !env.DISCORD_SYNC_HMAC_SECRET) throw new Error("Missing guild, user, or profile-sync secret.");
  const [rolesRes, memberRes] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
    fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" })
  ]);
  if (!rolesRes.ok || !memberRes.ok) throw new Error(`Could not reload Discord profile roles (${rolesRes.status}/${memberRes.status}).`);
  const [allRoles, member] = await Promise.all([rolesRes.json(), memberRes.json()]);
  const status = evaluateMemberRegistration(member, allRoles);
  const slots = await getMemberCarSlots(env, userId);
  const memberRoleIds = new Set((member.roles || []).map(String));
  const carRoleById = new Map(allRoles.map((role) => [String(role.id), role]));
  const orderedCarRoleIds = [slots.primaryRoleId, slots.backupRoleId].map(String).filter((id) => id && memberRoleIds.has(id));
  const orderedCars = orderedCarRoleIds.map((id) => {
    const role = carRoleById.get(id);
    const carKey = role && CAR_KEYWORDS.find((candidate) => gameCarRoleMatches(role.name, candidate));
    return carKey ? carModelName(carKey) : role?.name;
  }).filter(Boolean);
  for (const car of status.cars) if (!orderedCars.includes(car)) orderedCars.push(car);
  status.cars = orderedCars;
  if (!status.nicknameDisplay || !status.nationality || !status.cars?.length) throw new Error("Discord roles did not return a complete country and car profile.");
  return await pushDriverProfileToSite(member, status, env, forceAdminOverwrite);
}

async function syncManualPlayerNationalityToDiscord(payload, env) {
  const guildId = String(payload.guildId || '').trim();
  const nickname = String(payload.nickname || '').trim();
  const country = canonicalCountryName(payload.countryName || '');
  if (!guildId || nickname.length < 2 || !country || !COUNTRY_SET.has(country)) throw new Error('Invalid guild, nickname, or country.');
  if (!env.DISCORD_TOKEN) throw new Error('Discord bot token is not configured.');
  const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' };
  const [roles, members] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/search?query=${encodeURIComponent(nickname)}&limit=100`, headers),
  ]);
  const targetKey = nickname.toLocaleLowerCase('en-US');
  const matches = (Array.isArray(members) ? members : []).filter((member) => {
    const status = evaluateMemberRegistration(member, roles);
    return [status.nicknameDisplay, member.nick, member.user?.username, member.user?.global_name]
      .some((value) => String(value || '').trim().toLocaleLowerCase('en-US') === targetKey);
  });
  if (matches.length !== 1) throw new Error(matches.length ? `More than one Discord member matches ${nickname}.` : `Could not find ${nickname} in Discord.`);
  const member = matches[0];
  let targetRole = roles.find((role) => role.name === country);
  const legacyTargetRole = !targetRole && roles.find((role) => countryNameFromRole(role.name) === country);
  if (legacyTargetRole) {
    const renamed = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyTargetRole.id}`, {
      method: 'PATCH', headers, body: JSON.stringify({ name: country })
    });
    if (renamed.ok) {
      legacyTargetRole.name = country;
      targetRole = legacyTargetRole;
    }
  }
  if (!targetRole) {
    const created = await fetch('https://discord.com/api/v10/guilds/' + guildId + '/roles', {
      method: 'POST', headers, body: JSON.stringify({ name: country, mentionable: false })
    });
    if (!created.ok) throw new Error(`Could not create Discord country role (${created.status}).`);
    targetRole = await created.json();
    roles.push(targetRole);
  }
  const memberRoles = new Set((member.roles || []).map(String));
  for (const role of roles) {
    const roleCountry = countryNameFromRole(role.name);
    if (!memberRoles.has(String(role.id)) || String(role.id) === String(targetRole.id)) continue;
    if (!COUNTRY_SET.has(roleCountry)) continue;
    const removed = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${member.user.id}/roles/${role.id}`, { method: 'DELETE', headers });
    if (!removed.ok && removed.status !== 404) throw new Error(`Could not remove the previous Discord country role (${removed.status}).`);
    memberRoles.delete(String(role.id));
  }
  if (!memberRoles.has(String(targetRole.id))) {
    const added = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${member.user.id}/roles/${targetRole.id}`, { method: 'PUT', headers });
    if (!added.ok) throw new Error(`Could not assign the new Discord country role (${added.status}).`);
  }
  const synced = await syncDiscordDriverProfileToSite(guildId, member.user.id, headers, env, true);
  return { nickname: synced?.profile?.nickname || nickname, nationality: country, source: synced?.profile?.source || 'DISCORD' };
}

async function fetchDiscordJson(url, headers) {
  let response;
  for (let attempt = 0; attempt < 4; attempt++) {
    response = await fetch(url, { headers });
    if (response.status !== 429) break;
    let retrySeconds = Number(response.headers.get("retry-after") || 1);
    try {
      const retryBody = await response.clone().json();
      retrySeconds = Number(retryBody.retry_after || retrySeconds);
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, Math.min(10000, Math.max(250, retrySeconds * 1000))));
  }
  if (!response?.ok) {
    const detail = await response?.text().catch(() => "");
    throw new Error(`Discord API request failed (${response?.status || 0}): ${detail.slice(0, 300)}`);
  }
  return response.json();
}

async function pushCompletedRoster(registrations, env) {
  const payloadRaw = JSON.stringify({ registrations });
  const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
  const response = await fetch(APPS_SCRIPT_SYNC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "syncDiscordRosterBatch", payload: payloadRaw, signature }),
    redirect: "follow"
  });
  const responseText = await response.text();
  let result;
  try { result = JSON.parse(responseText); } catch { result = { ok: false, error: responseText.slice(0, 500) }; }
  if (!response.ok || !result.ok) {
    throw new Error(`Apps Script table sync failed (${response.status}): ${JSON.stringify(result)}`);
  }
  return result;
}

async function synchronizeFullDiscordRoster(guildId, headers, env) {
  const allRoles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
  const registrations = [];
  let membersScanned = 0;
  let after = "";
  const maxPages = 50;

  for (let page = 0; page < maxPages; page++) {
    const url = `https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${encodeURIComponent(after)}` : ""}`;
    const members = await fetchDiscordJson(url, headers);
    if (!Array.isArray(members)) throw new Error("Discord returned an invalid member list.");
    membersScanned += members.length;
    for (const member of members) {
      if (member.user?.bot) continue;
      const status = evaluateMemberRegistration(member, allRoles);
      if (!status.isComplete) continue;
      registrations.push({
        complete: true,
        discordId: member.user?.id || "",
        discord: member.user?.global_name || member.user?.username || "",
        nickname: status.nicknameDisplay || "",
        crew: status.crew || "-",
        nationality: status.nationality || "",
        cars: status.cars || [],
        races: status.races || [],
        utcs: status.utcs || []
      });
    }
    if (members.length < 1000) break;
    after = String(members[members.length - 1]?.user?.id || "");
    if (!after) throw new Error("Discord member pagination returned no cursor.");
    if (page === maxPages - 1) throw new Error(`Member scan limit reached after ${membersScanned} accounts; no partial table sync was applied.`);
  }

  const result = await pushCompletedRoster(registrations, env);
  console.log("Discord registration table synchronized", {
    membersScanned,
    completeMembers: registrations.length,
    events: result.synced
  });
  return { membersScanned, completeMembers: registrations.length, events: result.synced || [] };
}

async function ensureAutoUpdateCommandRegistered(appId, guildId, headers) {
  if (!appId || !guildId) return;
  try {
    await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: "auto_update_roles",
        description: "Admin: flush flag-prefixed country roles & sync Discord roles from website profiles",
        default_member_permissions: "8"
      })
    });
  } catch (_) {}
}

async function registerPlayerStatusCommands(appId, guildId, headers) {
  const cacheKey = `${appId}:${guildId}`;
  if (playerStatusCommandsRegistration.get(cacheKey) > Date.now()) return;
  const url = `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`;
  const listRes = await fetch(url, { headers, cache: "no-store" });
  if (!listRes.ok) throw new Error(`Discord command list failed (${listRes.status}).`);
  const commands = await listRes.json();
  const fullCheckDescription = "Show full GOAT registration status, including race and UTC";
  const selectFullCheckName = (availableCommands) => {
    const goat = availableCommands.find((item) => item.name === "check_goat");
    if (!goat || goat.description === fullCheckDescription) return "check_goat";
    const tableGoat = availableCommands.find((item) => item.name === "check_table_goat");
    if (!tableGoat || tableGoat.description === fullCheckDescription) return "check_table_goat";
    throw new Error("Both /check_goat and /check_table_goat are already used by another command.");
  };
  const upsertCommand = async (baseUrl, availableCommands, spec) => {
    const command = { ...spec, dm_permission: false, default_member_permissions: null };
    const existing = availableCommands.find((item) => item.name === command.name);
    const result = existing
      ? await fetch(`${baseUrl}/${existing.id}`, { method: "PATCH", headers, body: JSON.stringify(command) })
      : await fetch(baseUrl, { method: "POST", headers, body: JSON.stringify(command) });
    if (!result.ok) throw new Error(`/${command.name} registration failed (${result.status}).`);
  };
  const guildFullCheckName = selectFullCheckName(commands);
  const specs = [
    { name: "gametag", description: "Register your exact mapped NFSU2 player nickname", options: [{ type: 3, name: "nickname", description: "Exact nickname from the mapped NFSU2 player list", required: true }] },
    { name: "check_registration", description: "Show nickname, crew, nationality, and car" },
    { name: guildFullCheckName, description: fullCheckDescription },
    { name: "reset_password", description: "Generate a one-time password reset code for a player", options: [{ type: 3, name: "nickname", description: "Exact player nickname", required: true }] },
    { name: "format", description: "Format copied player profile rows for Discord", options: [{ type: 3, name: "profile_text", description: "Paste the copied player rows", required: true }] },
    { name: "set_profile", description: "Apply formatted GameTag, country, car, and crew to a player", options: [{ type: 3, name: "profile", description: "Output from /format", required: true }] },
    { name: "car", description: "Set your main NFSU2 car model", options: [{ type: 3, name: "model", description: "Model only, e.g. 350Z or Skyline GT-R R34", required: true, autocomplete: true }] },
    { name: "backup", description: "Set your backup NFSU2 car model", options: [{ type: 3, name: "model", description: "Model only, e.g. 350Z or Skyline GT-R R34", required: true, autocomplete: true }] },
    { name: "garage", description: "Legacy car selector; use /car or /backup", options: [{ type: 3, name: "car", description: "Your main car model in NFS Underground 2", required: true, autocomplete: true }] }
  ];
  for (const spec of specs) {
    await upsertCommand(url, commands, spec);
  }

  // Keep the two public status commands available globally, matching the legacy
  // worker behavior while keeping this worker as their only implementation.
  const globalUrl = `https://discord.com/api/v10/applications/${appId}/commands`;
  const globalListRes = await fetch(globalUrl, { headers, cache: "no-store" });
  if (!globalListRes.ok) throw new Error(`Global Discord command list failed (${globalListRes.status}).`);
  const globalCommands = await globalListRes.json();
  const globalFullCheckName = selectFullCheckName(globalCommands);
  await upsertCommand(globalUrl, globalCommands, {
    name: "check_registration",
    description: "Show nickname, crew, nationality, and car"
  });
  await upsertCommand(globalUrl, globalCommands, {
    name: globalFullCheckName,
    description: fullCheckDescription
  });
  playerStatusCommandsRegistration.set(cacheKey, Date.now() + 6 * 60 * 60 * 1000);
}

function canRunAdminSync(member) {
  try {
    const permissions = BigInt(member?.permissions || "0");
    return (permissions & 8n) === 8n;
  } catch {
    return false;
  }
}

async function memberHasLineupRole(guildId, memberRoleIds, headers) {
  if (!guildId || !memberRoleIds?.size) return false;
  const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
  if (!response.ok) return false;
  const roles = await response.json();
  return roles.some((role) => memberRoleIds.has(String(role.id)) && String(role.name || "").trim().toLowerCase() === "lineup");
}

async function requestPlayerPasswordResetCode(nickname, discordUserId, env) {
  const payloadRaw = JSON.stringify({ action: "reset_password", nickname, discordUserId, issuedAt: Date.now(), nonce: crypto.randomUUID() });
  const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
  const response = await fetch(APPS_SCRIPT_SYNC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "discordGeneratePlayerClaimCode", payload: payloadRaw, signature }),
    redirect: "follow"
  });
  const text = await response.text();
  let result;
  try { result = JSON.parse(text); } catch { result = { ok: false, error: text.slice(0, 400) }; }
  if (!response.ok || !result.ok || !result.code) throw new Error(result.error || `Apps Script request failed (${response.status}).`);
  return result;
}

function normalizeProfileText(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function profileCarFromText(value) {
  const text = normalizeProfileText(value);
  const aliases = [
    ["skyline gtr", "nissan skyline gt-r r34"], ["gt r skyline", "nissan skyline gt-r r34"], ["gtr", "nissan skyline gt-r r34"], ["skyline", "nissan skyline gt-r r34"],
    ["350z", "nissan 350z"], ["ae86", "toyota corolla ae86"], ["corolla ae 86", "toyota corolla ae86"], ["supra", "toyota supra"],
    ["evo 8", "mitsubishi lancer evolution viii"], ["evo viii", "mitsubishi lancer evolution viii"], ["eclipse gsx", "mitsubishi eclipse gsx"],
    ["rx7", "mazda rx-7"], ["rx 7", "mazda rx-7"], ["rx8", "mazda rx-8"], ["rx 8", "mazda rx-8"], ["miata", "mazda mx-5 miata"],
    ["corsa", "vauxhall / opel corsa"], ["rsx", "acura rsx type-s"], ["civic si", "honda civic si"], ["wrx sti", "subaru impreza wrx sti"]
  ];
  for (const [alias, car] of aliases) if (` ${text} `.includes(` ${alias} `)) return car;
  const exact = CAR_KEYWORDS.find((car) => text.includes(normalizeProfileText(car)));
  if (exact) return exact;
  const tokens = text.split(" ").filter((token) => token.length >= 4);
  let best = null;
  for (const car of CAR_KEYWORDS) {
    const carTokens = normalizeProfileText(car).split(" ").filter((token) => token.length >= 4);
    for (const token of tokens) for (const candidate of carTokens) {
      if (Math.abs(token.length - candidate.length) > 1) continue;
      let previous = Array.from({ length: candidate.length + 1 }, (_, i) => i);
      for (let i = 1; i <= token.length; i++) {
        const current = [i];
        for (let j = 1; j <= candidate.length; j++) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (token[i - 1] === candidate[j - 1] ? 0 : 1));
        previous = current;
      }
      const distance = previous[candidate.length];
      if (distance <= 1 && (!best || distance < best.distance)) best = { car, distance };
    }
  }
  return best?.car || null;
}

function parseDiscordProfileText(raw) {
  const lines = String(raw || "").split(/\r?\n/).map((line) => line.replace(/^\s*(?:[•*\-]|\d+[.)])\s*/, "").trim()).filter(Boolean);
  const joined = lines.join(" | ");
  const fields = {};
  for (const line of lines) {
    const match = line.match(/^\s*(nickname|gametag|player|country|nationality|nation|car|vehicle|crew|your\s+real\s+nationality|discord(?:\s+(?:user(?:name)?|name|id))?|server\s+nickname|username)\s*[:=\-]\s*(.+)$/i);
    if (match) {
      const key = match[1].toLowerCase().replace(/\s+/g, "_");
      fields[/^(?:discord|server_nickname|username)/.test(key) ? "discord_user" : key] = match[2].trim();
    }
  }
  const realNationalityLine = lines.find((line) => /^\s*(?:your\s+)?real\s+nationality\s*[:=\-]/i.test(line));
  const countryLines = lines.map((line) => ({ line, country: canonicalCountryName(line) })).filter((entry) => entry.country);
  const countryInput = fields.your_real_nationality || (realNationalityLine ? realNationalityLine.replace(/^\s*(?:your\s+)?real\s+nationality\s*[:=\-]\s*/i, "") : "") || fields.country || fields.nationality || fields.nation || (countryLines.length > 1 ? countryLines[countryLines.length - 1].country : countryLines[0]?.country) || "";
  const countryCodes = { ph: "Philippines", br: "Brazil", tr: "Turkey", ru: "Russia", us: "United States", gb: "United Kingdom", ca: "Canada", id: "Indonesia", jp: "Japan", au: "Australia", in: "India", pk: "Pakistan", gr: "Greece", za: "South Africa", mx: "Mexico", ar: "Argentina", cl: "Chile", co: "Colombia", pl: "Poland", ua: "Ukraine", fr: "France", de: "Germany", es: "Spain", it: "Italy", nl: "Netherlands", be: "Belgium", pt: "Portugal", ng: "Nigeria", my: "Malaysia", th: "Thailand", vn: "Vietnam", kr: "South Korea", cn: "China", tw: "Taiwan", eg: "Egypt", sa: "Saudi Arabia", ae: "United Arab Emirates", nz: "New Zealand", se: "Sweden", no: "Norway", fi: "Finland", dk: "Denmark", ch: "Switzerland", at: "Austria", cz: "Czechia", sk: "Slovakia", ro: "Romania", hu: "Hungary", bg: "Bulgaria", hr: "Croatia", rs: "Serbia", si: "Slovenia", il: "Israel", ir: "Iran", iq: "Iraq", pk: "Pakistan" };
  const nationality = canonicalCountryName(countryInput) || countryCodes[normalizeProfileText(countryInput)] || null;
  const car = profileCarFromText(fields.car || fields.vehicle || joined);
  const discordUser = String(fields.discord_user || (lines.length >= 5 ? lines[0] : "")).replace(/^\s*(?:discord(?:\s+(?:user(?:name)?|name|id))?|server\s+nickname|username)\s*[:=\-]\s*/i, "").replace(/\\_/g, "_").trim();
  const nickname = String(fields.nickname || fields.gametag || fields.player || (lines.length >= 5 ? lines[1] : lines[0]) || "").replace(/^\s*(?:nickname|gametag|player)\s*[:=\-]\s*/i, "").trim();
  let crewInput = fields.crew || "";
  if (!crewInput) {
    const tags = [...joined.matchAll(/[\[(]([A-Z0-9]{2,4})[\])]/g)].map((match) => match[1].toUpperCase());
    crewInput = tags.length ? tags[tags.length - 1] : "";
  }
  crewInput = crewInput.replace(/^crew\s*[:=\-]\s*/i, "").trim();
  const crewMatch = crewInput.match(/(?:\[|\()\s*([A-Z0-9]{2,4})\s*(?:\]|\))/) || crewInput.match(/^([A-Z0-9]{2,4})$/i);
  const crew = crewMatch ? `[${crewMatch[1].toUpperCase()}]` : "";
  if (!nickname || nickname.length > 25) throw new Error("Nickname/GameTag ausente ou maior que 25 caracteres.");
  if (!nationality) throw new Error("País não identificado; inclua o nome completo do país.");
  if (!car) throw new Error("Carro não reconhecido na lista do jogo.");
  return { discordUser, nickname, nationality, car, crew };
}

function formatDiscordProfile(profile) {
  const car = profile.car.split(" ").map((word) => word.toUpperCase() === "GT-R" ? "GT-R" : word.toUpperCase() === "TYPE-S" ? "Type-S" : word.toUpperCase() === "MX-5" ? "MX-5" : word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  return [profile.discordUser, profile.nickname, profile.nationality, car, profile.crew].filter(Boolean).join(" | ");
}

function parseFormattedDiscordProfile(value) {
  const parts = String(value || "").split("|").map((part) => part.trim());
  if (parts.length < 3 || parts.length > 5) throw new Error("Cole a linha gerada por /format: Discord | GameTag | País | Carro (| [CREW] opcional).");
  let [discordUser = "", nickname = "", countryInput = "", carInput = "", crewInput = ""] = parts;
  if (parts.length === 3 || (parts.length === 4 && /^\[[A-Z0-9]{2,4}\]$/i.test(parts[3]))) {
    [nickname, countryInput, carInput] = parts;
    discordUser = "";
    crewInput = parts[3] || "";
  }
  const nationality = canonicalCountryName(countryInput);
  const car = CAR_KEYWORDS.find((candidate) => normalizeProfileText(candidate) === normalizeProfileText(carInput));
  const crew = crewInput.match(/^\[([A-Z0-9]{2,4})\]$/i)?.[1].toUpperCase();
  if (!nickname || nickname.length > 25 || !nationality || !car || (crewInput && !crew)) throw new Error("Formato inválido. Use novamente /format e cole a linha completa sem editar os separadores.");
  return { discordUser, nickname, nationality, car, crew: crew ? `[${crew}]` : "" };
}

async function applyFormattedProfileToMember(guildId, profile, headers) {
  const roles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
  const tagRoleName = `${GAMETAG_PREFIX}${profile.nickname}`;
  const wantedNames = [tagRoleName, profile.nationality, carModelName(profile.car), profile.crew].filter(Boolean);
  const roleByName = new Map(roles.map((role) => [normalizedRoleName(role.name), role]));
  const targetRoles = [];
  for (const roleName of wantedNames) {
    let role = roleByName.get(normalizedRoleName(roleName));
    if (!role) role = await ensureCleanGuildRole(guildId, roleName, roles, headers);
    if (!role) throw new Error(`Não consegui criar/encontrar o cargo ${roleName}.`);
    const protectedResult = await protectRegistrationRoleFromCarl(guildId, role.id, headers);
    if (!protectedResult.ok) throw new Error(protectedResult.reason);
    targetRoles.push(role);
  }

  const target = String(profile.discordUser || profile.nickname).trim().replace(/^<@!?(\d+)>$/, "$1").replace(/^@/, "");
  const isUserId = /^\d{17,20}$/.test(target);
  const members = isUserId
    ? [await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${target}`, headers)]
    : await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/search?query=${encodeURIComponent(target)}&limit=100`, headers);
  const member = members.find((candidate) => {
    const status = evaluateMemberRegistration(candidate, roles);
    const wanted = target.toLowerCase();
    return String(status.nicknameDisplay || "").trim().toLowerCase() === wanted || String(candidate.nick || "").trim().toLowerCase() === wanted || String(candidate.user?.username || "").trim().toLowerCase() === wanted || String(candidate.user?.global_name || "").trim().toLowerCase() === wanted;
  });
  if (!member?.user?.id) throw new Error(`Não encontrei no Discord o jogador ${profile.nickname}.`);

  const ids = new Set((member.roles || []).map(String));
  for (const role of roles) {
    if (!ids.has(String(role.id))) continue;
    const name = String(role.name || "");
    if (name.startsWith(GAMETAG_PREFIX) || COUNTRY_SET.has(name) || COUNTRY_NAME_SET.has(countryNameFromRole(name)) || CAR_KEYWORDS.some((car) => gameCarRoleMatches(name, car)) || (profile.crew && isCrewRoleName(name))) ids.delete(String(role.id));
  }
  for (const role of targetRoles) ids.add(String(role.id));
  const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${member.user.id}`, {
    method: "PATCH", headers, body: JSON.stringify({ roles: Array.from(ids) })
  });
  if (!response.ok) throw new Error(`Discord recusou a atualização de cargos (${response.status}).`);
  return member;
}

async function editDeferredInteraction(appId, token, headers, content) {
  await fetch(`https://discord.com/api/v10/webhooks/${appId}/${token}/messages/@original`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ content: String(content || "").slice(0, 1900), allowed_mentions: { parse: [] } })
  });
}

function normalizeDiscordHandleKey(value) {
  return String(value || "").trim().replace(/^@+/, "").toLocaleLowerCase("en-US");
}

async function fetchSiteDriverProfilesMap() {
  const url = `${APPS_SCRIPT_SYNC_URL}?action=driverProfiles&_=${Date.now()}`;
  const response = await fetch(url, { cache: "no-store", redirect: "follow" });
  const json = await response.json();
  if (!response.ok || !json?.ok || !json?.profiles || typeof json.profiles !== "object") {
    throw new Error(`Could not load site driverProfiles (${response.status}).`);
  }
  const byDiscordId = new Map();
  const byDiscordHandle = new Map();
  const ambiguousDiscordHandles = new Set();
  for (const prof of Object.values(json.profiles)) {
    if (!prof || typeof prof !== "object") continue;
    const dId = String(prof.discordId || "").trim();
    if (/^\d{17,20}$/.test(dId) && !byDiscordId.has(dId)) byDiscordId.set(dId, prof);
    const dHandle = normalizeDiscordHandleKey(prof.discordHandle || "");
    if (dHandle && !ambiguousDiscordHandles.has(dHandle)) {
      if (byDiscordHandle.has(dHandle)) {
        byDiscordHandle.delete(dHandle);
        ambiguousDiscordHandles.add(dHandle);
      } else {
        byDiscordHandle.set(dHandle, prof);
      }
    }
  }
  return { byDiscordId, byDiscordHandle, ambiguousDiscordHandles, totalProfiles: Object.keys(json.profiles).length };
}

function findMatchingSiteProfile(member, profileIndex) {
  const uId = String(member?.user?.id || "").trim();
  if (uId && profileIndex.byDiscordId.has(uId)) return profileIndex.byDiscordId.get(uId);
  const candidates = [
    member?.user?.username,
    member?.user?.global_name,
    member?.nick,
  ].map(normalizeDiscordHandleKey).filter(Boolean);
  for (const cand of candidates) {
    if (profileIndex.ambiguousDiscordHandles?.has(cand)) continue;
    if (profileIndex.byDiscordHandle.has(cand)) return profileIndex.byDiscordHandle.get(cand);
  }
  return null;
}

async function ensureCleanGuildRole(guildId, roleName, allRoles, headers, budget) {
  let role = allRoles.find((r) => r.name === roleName);
  if (!role) {
    if (budget && budget.left <= 0) return null;
    if (budget) budget.left--;
    const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: roleName, mentionable: false })
    });
    if (!createRes.ok) return null;
    role = await createRes.json();
    allRoles.push(role);
    if (!budget || budget.left > 2) {
      await protectRegistrationRoleFromCarl(guildId, role.id, headers).catch(() => {});
      if (budget) budget.left -= 3;
    }
  }
  return role;
}

async function syncVisaPassRole(guildId, userId, headers, env) {
  const [roles, member] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
  ]);
  const status = evaluateMemberRegistration(member, roles);
  let eligible = Boolean(status.nicknameDisplay && status.nationality);
  if (eligible) {
    const claim = await reserveMappedNickname(env, status.nicknameDisplay, userId);
    if (!claim.ok) throw new Error(claim.error || "The GameTag is not a unique mapped player claim.");
  }
  let visaRole = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(VISA_PASS_ROLE_NAME));
  if (eligible && !visaRole) {
    visaRole = await ensureCleanGuildRole(guildId, VISA_PASS_ROLE_NAME, roles, headers);
    if (!visaRole) throw new Error("Could not create the VISA PASS role. Check the bot role hierarchy.");
  }
  if (!visaRole) return { eligible, assigned: false };

  const hasRole = (member.roles || []).some((roleId) => String(roleId) === String(visaRole.id));
  if (eligible && !hasRole) {
    const protection = await protectRegistrationRoleFromCarl(guildId, visaRole.id, headers);
    if (!protection.ok) throw new Error(protection.reason);
    const addRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${visaRole.id}`, { method: "PUT", headers });
    if (!addRes.ok) throw new Error(`Discord refused VISA PASS (${addRes.status}).`);
  } else if (!eligible && hasRole) {
    const removeRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${visaRole.id}`, { method: "DELETE", headers });
    if (!removeRes.ok) throw new Error(`Discord refused to remove VISA PASS (${removeRes.status}).`);
  }

  const verified = await verifyMemberHasRole(guildId, userId, visaRole.id, headers);
  if (eligible !== verified) throw new Error("Discord has not confirmed the VISA PASS role change yet.");
  return { eligible, assigned: verified, changed: eligible !== hasRole };
}

function gameCarRoleMatches(roleName, carKey) {
  const normalizedRole = normalizedRoleName(roleName);
  const normalizedCar = normalizedRoleName(carKey);
  if (normalizedRole === normalizedCar || normalizedRole.includes(normalizedCar)) return true;
  const model = normalizedCar.replace(/^(acura|audi|cadillac|ford|honda|hummer|hyundai|infiniti|lexus|lincoln|mazda|mitsubishi|nissan|peugeot|pontiac|subaru|toyota|vauxhall\s*\/\s*opel|volkswagen)\s+/, "").trim();
  return Boolean(model && normalizedRole.includes(model));
}

async function ensureCarSlotRole(guildId, carKey, slot, roles, headers) {
  const modelName = carModelName(carKey);
  const color = slot === "backup" ? BACKUP_CAR_ROLE_COLOR : PRIMARY_CAR_ROLE_COLOR;
  let role = roles.find((candidate) => gameCarRoleMatches(candidate.name, carKey) && Number(candidate.color) === color);
  if (!role) {
    const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: modelName, color, permissions: "0", hoist: false, mentionable: false })
    });
    if (!response.ok) throw new Error(`Could not create the ${slot} role for ${modelName} (${response.status}).`);
    role = await response.json();
    roles.push(role);
  }
  if (role.name !== modelName || Number(role.color) !== color) {
    const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${role.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ name: modelName, color })
    });
    if (!response.ok) throw new Error(`Could not set the requested name/color for ${modelName} (${response.status}).`);
    role = { ...role, name: modelName, color };
    const index = roles.findIndex((candidate) => String(candidate.id) === String(role.id));
    if (index >= 0) roles[index] = role;
  }
  return role;
}

async function applyMemberCarSlot(guildId, userId, carInput, headers, env, slot = "primary") {
  const carKey = resolveCarKey(carInput);
  if (!CAR_KEYWORDS.includes(carKey)) throw new Error("Choose one of the 31 NFSU2 car models.");

  const [roles, member] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
  ]);
  const status = evaluateMemberRegistration(member, roles);
  if (!status.nicknameDisplay || !status.nationality) throw new Error("Set `/gametag` and `/nationality` before choosing a car.");
  const visaRole = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(VISA_PASS_ROLE_NAME));
  if (!visaRole || !(member.roles || []).some((roleId) => String(roleId) === String(visaRole.id))) {
    throw new Error("Your VISA PASS is missing. Re-run `/gametag` and `/nationality` first.");
  }
  const claim = await reserveMappedNickname(env, status.nicknameDisplay, userId);
  if (!claim.ok) throw new Error(claim.error || "Could not verify your mapped GameTag.");

  const carRole = await ensureCarSlotRole(guildId, carKey, slot, roles, headers);
  if (!carRole) throw new Error("Could not create or find the selected car role.");
  const racerRole = await ensureCleanGuildRole(guildId, RACER_ROLE_NAME, roles, headers);
  if (!racerRole) throw new Error("Could not find or create the Racer role.");
  for (const role of [carRole, racerRole]) {
    const permission = await ensureRoleAssignableByWorker(guildId, role, headers);
    if (!permission.ok) throw new Error(permission.reason);
  }

  const roleIds = new Set((member.roles || []).map(String));
  const existingCarRoles = roles.filter((role) => roleIds.has(String(role.id))
    && CAR_KEYWORDS.some((candidate) => gameCarRoleMatches(role.name, candidate)));
  const existingCarIds = new Set(existingCarRoles.map((role) => String(role.id)));
  const savedSlots = await getMemberCarSlots(env, userId);
  let primaryRoleId = existingCarIds.has(String(savedSlots.primaryRoleId || "")) ? String(savedSlots.primaryRoleId) : "";
  let backupRoleId = existingCarIds.has(String(savedSlots.backupRoleId || "")) ? String(savedSlots.backupRoleId) : "";
  if (!primaryRoleId && slot === "backup" && existingCarRoles.length === 1) primaryRoleId = String(existingCarRoles[0].id);
  if (slot === "backup" && !primaryRoleId) throw new Error("Set the main car first with `/car`; `/backup` sets the second model.");
  if (slot === "backup") {
    const primaryRole = roles.find((role) => String(role.id) === primaryRoleId);
    const primaryCarKey = primaryRole && CAR_KEYWORDS.find((candidate) => gameCarRoleMatches(primaryRole.name, candidate));
    if (String(carRole.id) === primaryRoleId || primaryCarKey === carKey) throw new Error("That model is already your main car.");
  }

  const nextSlots = slot === "backup"
    ? { primaryRoleId, backupRoleId: String(carRole.id) }
    : { primaryRoleId: String(carRole.id), backupRoleId: String(carRole.id) === backupRoleId ? primaryRoleId : backupRoleId };
  const keepCarIds = new Set([nextSlots.primaryRoleId, nextSlots.backupRoleId].filter(Boolean));
  const removeCarIds = existingCarRoles.map((role) => String(role.id)).filter((roleId) => !keepCarIds.has(roleId));
  const protectedRegistrationRoles = roles.filter((role) => {
    if (!roleIds.has(String(role.id))) return false;
    const name = String(role.name || "");
    return name.startsWith(GAMETAG_PREFIX) || COUNTRY_SET.has(name)
      || COUNTRY_NAME_SET.has(countryNameFromRole(name))
      || normalizedRoleName(name) === normalizedRoleName(VISA_PASS_ROLE_NAME);
  }).map((role) => String(role.id));

  // Add both required roles before replacing old car roles. If an add fails,
  // roll back only roles newly added by this command and leave the old cars intact.
  const originallyHad = new Set((member.roles || []).map(String));
  const addedByCommand = [];
  for (const role of [carRole, racerRole]) {
    if (originallyHad.has(String(role.id))) continue;
    const addRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${role.id}`, { method: "PUT", headers });
    if (!addRes.ok) {
      const detail = await addRes.text().catch(() => "");
      for (const addedRoleId of [...addedByCommand].reverse()) {
        await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${addedRoleId}`, { method: "DELETE", headers }).catch(() => {});
      }
      throw new Error(`Discord refused role **${role.name}** (${addRes.status})${detail ? `: ${detail.slice(0, 180)}` : ""}. Existing car roles were left unchanged.`);
    }
    addedByCommand.push(String(role.id));
  }
  let verified = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers);
  let verifiedRoles = new Set((verified.roles || []).map(String));
  if (!verifiedRoles.has(String(carRole.id)) || !verifiedRoles.has(String(racerRole.id))) {
    for (const addedRoleId of [...addedByCommand].reverse()) {
      await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${addedRoleId}`, { method: "DELETE", headers }).catch(() => {});
    }
    throw new Error("Discord did not confirm both the car model and Racer roles; previous car roles were left unchanged.");
  }
  for (const roleId of removeCarIds) {
    const removeRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${roleId}`, { method: "DELETE", headers });
    if (!removeRes.ok) throw new Error(`Discord assigned the new car and Racer roles, but refused to remove a previous car role (${removeRes.status}).`);
  }
  verified = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers);
  verifiedRoles = new Set((verified.roles || []).map(String));
  for (const roleId of protectedRegistrationRoles) {
    if (verifiedRoles.has(roleId)) continue;
    const restoreRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${roleId}`, { method: "PUT", headers });
    if (!restoreRes.ok) throw new Error("Discord did not preserve a GameTag, nationality, or VISA PASS role; check bot role permissions.");
  }
  verified = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers);
  verifiedRoles = new Set((verified.roles || []).map(String));
  if (protectedRegistrationRoles.some((roleId) => !verifiedRoles.has(roleId))) {
    throw new Error("Discord did not confirm that GameTag, nationality, and VISA PASS were preserved.");
  }
  if (!verifiedRoles.has(String(carRole.id)) || !verifiedRoles.has(String(racerRole.id))) {
    throw new Error("Discord has not confirmed both the car and Racer roles yet.");
  }
  const confirmedCars = roles.filter((role) => verifiedRoles.has(String(role.id))
    && CAR_KEYWORDS.some((candidate) => gameCarRoleMatches(role.name, candidate)));
  if (!confirmedCars.some((role) => String(role.id) === String(nextSlots.primaryRoleId))
      || (nextSlots.backupRoleId && !confirmedCars.some((role) => String(role.id) === String(nextSlots.backupRoleId)))) {
    throw new Error("Discord has not confirmed the saved main and backup car roles.");
  }
  await saveMemberCarSlots(env, userId, nextSlots);
  await syncDiscordDriverProfileToSite(guildId, userId, headers, env);
  return { nickname: status.nicknameDisplay, car: carModelName(carKey), slot };
}

async function flushLegacyPrefixedCountryRoles(guildId, allRoles, allMembers, headers, budget) {
  let renamedCount = 0;
  let mergedDeletedCount = 0;
  let remainingLegacy = 0;
  const legacyRoles = allRoles.filter((r) => isLegacyPrefixedCountryRole(r.name));
  for (const legacyRole of legacyRoles) {
    if (budget.left <= 4) {
      remainingLegacy++;
      continue;
    }
    const cleanName = canonicalCountryName(legacyRole.name);
    if (!cleanName) continue;
    const existingClean = allRoles.find((r) => r.name === cleanName && String(r.id) !== String(legacyRole.id));
    if (!existingClean) {
      budget.left--;
      const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ name: cleanName })
      });
      if (patchRes.ok) {
        legacyRole.name = cleanName;
        renamedCount++;
      }
      continue;
    }
    let blockedByBudget = false;
    if (Array.isArray(allMembers)) {
      for (const m of allMembers) {
        const mRoles = new Set((m.roles || []).map(String));
        if (!mRoles.has(String(legacyRole.id))) continue;
        if (budget.left <= 3) {
          blockedByBudget = true;
          break;
        }
        mRoles.delete(String(legacyRole.id));
        mRoles.add(String(existingClean.id));
        budget.left--;
        const patchMem = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${m.user.id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ roles: Array.from(mRoles) })
        });
        if (patchMem.ok) m.roles = Array.from(mRoles);
      }
    }
    if (blockedByBudget || budget.left <= 2) {
      remainingLegacy++;
      continue;
    }
    budget.left--;
    const delRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, {
      method: "DELETE",
      headers
    });
    if (delRes.ok) {
      const idx = allRoles.indexOf(legacyRole);
      if (idx !== -1) allRoles.splice(idx, 1);
      mergedDeletedCount++;
    }
  }
  return { renamedCount, mergedDeletedCount, remainingLegacy };
}

async function applySiteProfileRolesToMember(guildId, member, siteProfile, allRoles, headers, budget) {
  if (!member?.user?.id || !siteProfile) return { updated: false, applied: [] };
  const userId = String(member.user.id);
  const memberRoleIds = new Set((member.roles || []).map(String));
  let rolesChanged = false;
  const applied = [];

  const targetNick = String(siteProfile.nickname || "").trim();
  if (targetNick.length >= 2 && targetNick.length <= 25) {
    const tagRoleName = `${GAMETAG_PREFIX}${targetNick}`;
    const hasTag = allRoles.some((r) => memberRoleIds.has(String(r.id)) && r.name === tagRoleName);
    if (!hasTag) {
      for (const oldR of allRoles) {
        if (memberRoleIds.has(String(oldR.id)) && oldR.name.startsWith(GAMETAG_PREFIX) && oldR.name !== tagRoleName) {
          memberRoleIds.delete(String(oldR.id));
          rolesChanged = true;
        }
      }
      const tagRole = await ensureCleanGuildRole(guildId, tagRoleName, allRoles, headers, budget);
      if (tagRole) {
        memberRoleIds.add(String(tagRole.id));
        rolesChanged = true;
        applied.push(tagRoleName);
      }
    }
  }

  const cleanCountry = canonicalCountryName(siteProfile.nationality || "");
  if (cleanCountry) {
    const hasCleanCountry = allRoles.some((r) => memberRoleIds.has(String(r.id)) && r.name === cleanCountry);
    if (!hasCleanCountry) {
      for (const oldR of allRoles) {
        if (memberRoleIds.has(String(oldR.id)) && COUNTRY_NAME_SET.has(countryNameFromRole(oldR.name)) && oldR.name !== cleanCountry) {
          memberRoleIds.delete(String(oldR.id));
          rolesChanged = true;
        }
      }
      const cRole = await ensureCleanGuildRole(guildId, cleanCountry, allRoles, headers, budget);
      if (cRole) {
        memberRoleIds.add(String(cRole.id));
        rolesChanged = true;
        applied.push(cleanCountry);
      }
    }
  }

  const targetCar = String(siteProfile.car || "").trim().toLowerCase();
  if (targetCar) {
    const targetCarKey = resolveCarKey(targetCar);
    const matchedCarRole = allRoles.find((r) => targetCarKey && gameCarRoleMatches(r.name, targetCarKey));
    if (matchedCarRole && !memberRoleIds.has(String(matchedCarRole.id))) {
      memberRoleIds.add(String(matchedCarRole.id));
      rolesChanged = true;
      applied.push(matchedCarRole.name);
    }
  }

  if (!rolesChanged || (budget && budget.left <= 0)) {
    return { updated: false, applied: [] };
  }
  if (budget) budget.left--;
  const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ roles: Array.from(memberRoleIds) })
  });
  if (!patchRes.ok) return { updated: false, applied: [] };
  member.roles = Array.from(memberRoleIds);
  return { updated: applied.length > 0, applied };
}

async function autoUpdateAllDiscordRolesFromSite(guildId, headers, env) {
  // Reconcile only GameTag + access roles. Leave complete members' roles untouched.
  const budget = { left: 47 };
  const [allRoles, profileIndex] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchSiteDriverProfilesMap(),
  ]);
  budget.left -= 2;
  const allMembers = [];
  let after = "";
  for (let page = 0; page < 10; page++) {
    const url = `https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${encodeURIComponent(after)}` : ""}`;
    const members = await fetchDiscordJson(url, headers);
    budget.left--;
    if (!Array.isArray(members) || members.length === 0) break;
    allMembers.push(...members);
    if (members.length < 1000) break;
    after = String(members[members.length - 1]?.user?.id || "");
    if (!after) break;
  }

  const visaRole = allRoles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(VISA_PASS_ROLE_NAME));
  const racerRole = allRoles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(RACER_ROLE_NAME));
  let foreignerRole = allRoles.find((role) => normalizedRoleName(role.name) === "foreigner");
  const counters = {
    matchedCount: 0,
    completeUntouched: 0,
    gameTagsAssigned: 0,
    incompleteReset: 0,
    foreignerAssigned: 0,
    visaPassRemoved: 0,
    racerRemoved: 0,
    deferredMembers: 0,
    updatedSample: []
  };

  const roleIdSet = (member) => new Set((member.roles || []).map(String));
  const hasGameTag = (member, roleIds) => allRoles.some((role) => roleIds.has(String(role.id)) && gameTagFromRoleName(role.name));
  const hasNationality = (member, roleIds) => allRoles.some((role) => roleIds.has(String(role.id))
    && (COUNTRY_SET.has(role.name) || COUNTRY_NAME_SET.has(countryNameFromRole(role.name))));
  const hasCar = (roleIds) => allRoles.some((role) => roleIds.has(String(role.id))
    && CAR_KEYWORDS.some((car) => gameCarRoleMatches(role.name, car)));
  const addRole = async (member, role) => {
    if (budget.left <= 0) return false;
    budget.left--;
    const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${member.user.id}/roles/${role.id}`, { method: "PUT", headers });
    if (!response.ok) return false;
    member.roles = [...new Set([...(member.roles || []).map(String), String(role.id)])];
    return true;
  };
  const removeRole = async (member, role) => {
    if (budget.left <= 0) return false;
    budget.left--;
    const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${member.user.id}/roles/${role.id}`, { method: "DELETE", headers });
    if (!response.ok && response.status !== 404) return false;
    member.roles = (member.roles || []).map(String).filter((id) => id !== String(role.id));
    return true;
  };

  // Restore only missing GameTags backed by a live site-to-Discord match first.
  for (const member of allMembers) {
    if (member.user?.bot) continue;
    const siteProf = findMatchingSiteProfile(member, profileIndex);
    if (siteProf) counters.matchedCount++;
    let roleIds = roleIdSet(member);
    let tagPresent = hasGameTag(member, roleIds);
    const siteNickname = String(siteProf?.nickname || "").trim();
    if (!tagPresent && siteProf && siteNickname.length >= 2 && siteNickname.length <= 30) {
      if (budget.left < 7) {
        counters.deferredMembers++;
        continue;
      }
      let tagRole = allRoles.find((role) => role.name === `${GAMETAG_PREFIX}${siteNickname}`);
      if (!tagRole) {
        budget.left--;
        const created = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
          method: "POST",
          headers,
          body: JSON.stringify({ name: `${GAMETAG_PREFIX}${siteNickname}`, permissions: "0", mentionable: false })
        });
        if (!created.ok) {
          counters.deferredMembers++;
          continue;
        }
        tagRole = await created.json();
        allRoles.push(tagRole);
      }
      if (!tagRole || !(await addRole(member, tagRole))) {
        counters.deferredMembers++;
        continue;
      }
      counters.gameTagsAssigned++;
    }
  }

  const incompleteMembers = allMembers.filter((member) => {
    if (member.user?.bot) return false;
    const roleIds = roleIdSet(member);
    return !hasGameTag(member, roleIds) || !hasNationality(member, roleIds) || !hasCar(roleIds);
  });
  counters.completeUntouched = allMembers.filter((member) => !member.user?.bot && !incompleteMembers.includes(member)).length;

  const needsForeigner = incompleteMembers.some((member) => !roleIdSet(member).has(String(foreignerRole?.id || "")));
  if (incompleteMembers.length && !foreignerRole) {
    if (budget.left < 5) throw new Error("Not enough Discord request budget to prepare the Foreigner role safely. Run /auto_update_roles again.");
    const created = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: "Foreigner", permissions: "0", mentionable: false })
    });
    budget.left--;
    if (!created.ok) throw new Error(`Could not create Foreigner role (${created.status}).`);
    foreignerRole = await created.json();
    allRoles.push(foreignerRole);
  }
  if (needsForeigner && foreignerRole) {
    const permission = await ensureRoleAssignableByWorker(guildId, foreignerRole, headers);
    budget.left -= 3;
    if (!permission.ok) throw new Error(permission.reason);
  }
  for (const role of [visaRole, racerRole]) {
    if (!role || !incompleteMembers.some((member) => roleIdSet(member).has(String(role.id)))) continue;
    const permission = await ensureRoleAssignableByWorker(guildId, role, headers);
    budget.left -= 3;
    if (!permission.ok) throw new Error(permission.reason);
  }

  for (const member of incompleteMembers) {
    let roleIds = roleIdSet(member);
    const neededRequests = Number(!roleIds.has(String(foreignerRole?.id || "")))
      + Number(Boolean(visaRole && roleIds.has(String(visaRole.id))))
      + Number(Boolean(racerRole && roleIds.has(String(racerRole.id))));
    if (budget.left < neededRequests + 1) {
      counters.deferredMembers++;
      continue;
    }

    let memberChanged = false;
    if (foreignerRole && !roleIds.has(String(foreignerRole.id))) {
      if (!(await addRole(member, foreignerRole))) {
        counters.deferredMembers++;
        continue;
      }
      counters.foreignerAssigned++;
      memberChanged = true;
    }
    if (visaRole && roleIdSet(member).has(String(visaRole.id))) {
      if (await removeRole(member, visaRole)) {
        counters.visaPassRemoved++;
        memberChanged = true;
      } else {
        counters.deferredMembers++;
      }
    }
    if (racerRole && roleIdSet(member).has(String(racerRole.id))) {
      if (await removeRole(member, racerRole)) {
        counters.racerRemoved++;
        memberChanged = true;
      } else {
        counters.deferredMembers++;
      }
    }

    roleIds = roleIdSet(member);
    const resetComplete = Boolean(foreignerRole && roleIds.has(String(foreignerRole.id)))
      && (!visaRole || !roleIds.has(String(visaRole.id)))
      && (!racerRole || !roleIds.has(String(racerRole.id)));
    if (resetComplete) counters.incompleteReset++;
    if (memberChanged && counters.updatedSample.length < 8) {
      const tagRole = allRoles.find((role) => roleIds.has(String(role.id)) && gameTagFromRoleName(role.name));
      counters.updatedSample.push(`${tagRole ? gameTagFromRoleName(tagRole.name) : member.user.username} → Foreigner`);
    }
  }
  return {
    membersScanned: allMembers.length,
    siteProfilesCount: profileIndex.totalProfiles,
    ...counters,
    remainingWork: counters.deferredMembers,
  };
}

function registrationListCell(value, width) {
  const clean = Array.from(String(value || "—").replace(/[\r\n|`]/g, " ").replace(/\s+/g, " ").trim());
  const clipped = clean.length > width ? clean.slice(0, Math.max(1, width - 1)).join("") + "…" : clean.join("");
  return clipped.padEnd(width, " ");
}

const REGISTRATION_COUNTRY_NAMES = new Set(
  COUNTRIES.map(country => country.trim().toLowerCase())
);

function registrationCountryName(value) {
  let country = String(value || "—").trim();
  const chars = Array.from(country);
  if (chars.length >= 2) {
    const points = chars.slice(0, 2).map(char => char.codePointAt(0));
    if (points.every(point => point >= 0x1f1e6 && point <= 0x1f1ff)) {
      country = chars.slice(2).join("").trim();
    }
  }
  const countryCodePrefix = country.match(/^[a-z]{2}\s+(.+)$/i);
  if (countryCodePrefix && REGISTRATION_COUNTRY_NAMES.has(countryCodePrefix[1].trim().toLowerCase())) {
    country = countryCodePrefix[1].trim();
  }
  return country || "—";
}

function buildRegistrationListMessages(lists) {
  const messages = [];
  const widths = [3, 13, 20, 17, 12, 13, 5, 8];
  const headings = ["#", "NICKNAME", "COUNTRY", "CAR 1", "BACKUP", "DISCORD", "UTC", "TYPE_REG"];
  const rowText = values => values.map((value, index) => registrationListCell(value, widths[index])).join(" | ");
  const tableHeader = rowText(headings);
  const separator = widths.map(width => "-".repeat(width)).join("-+-");

  for (const list of lists || []) {
    const title = `🏁 ${list.eventName || list.event} • SEASON ${list.season} • ${list.totalDrivers} REGISTRATIONS`;
    const entries = Array.isArray(list.entries) ? list.entries : [];
    if (!entries.length) {
      messages.push(`${title}\nNo registrations yet.`);
      continue;
    }

    let page = 1;
    let pageRows = [];
    const flush = () => {
      const suffix = page > 1 ? ` • PAGE ${page}` : "";
      messages.push(`${title}${suffix}\n\`\`\`text\n${tableHeader}\n${separator}\n${pageRows.join("\n")}\n\`\`\``);
      page++;
      pageRows = [];
    };

    entries.forEach((entry, index) => {
      const typeReg = String(entry.typeReg || "WEBSITE").toUpperCase() === "DISCORD" ? "DISCORD" : "WEBSITE";
      const row = rowText([
        String(index + 1),
        entry.nickname,
        registrationCountryName(entry.nationality),
        entry.primaryCar,
        entry.backupCar,
        entry.discord,
        String(entry.bestUtc || "").match(/^\s*(\d{1,2})/)?.[1] || entry.bestUtc,
        typeReg
      ]);
      const suffix = page > 1 ? ` • PAGE ${page}` : "";
      const candidate = `${title}${suffix}\n\`\`\`text\n${tableHeader}\n${separator}\n${[...pageRows, row].join("\n")}\n\`\`\``;
      if (candidate.length > 1850 && pageRows.length) flush();
      pageRows.push(row);
    });
    if (pageRows.length) flush();
  }

  return messages;
}

async function publishPublicRegistrationList(appId, token, messages) {
  const webhook = `https://discord.com/api/v10/webhooks/${appId}/${token}`;
  const headers = { "Content-Type": "application/json" };
  const first = messages.shift() || "No registration lists returned.";
  let response = await fetch(`${webhook}/messages/@original`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ content: first, allowed_mentions: { parse: [] } })
  });
  if (!response.ok) throw new Error(`Discord list response failed (${response.status}): ${(await response.text()).slice(0, 300)}`);

  for (const content of messages) {
    response = await fetch(webhook, {
      method: "POST",
      headers,
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } })
    });
    if (!response.ok) throw new Error(`Discord follow-up message failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
  }
}

async function fetchPublicRegistrationLists(event) {
  const url = new URL(APPS_SCRIPT_SYNC_URL);
  url.searchParams.set("action", "discordRegistrationList");
  url.searchParams.set("event", event);
  url.searchParams.set("_", String(Date.now()));
  const response = await fetch(url.toString(), { cache: "no-store", redirect: "follow" });
  const raw = await response.text();
  let result;
  try { result = JSON.parse(raw); } catch { result = { ok: false, error: raw.slice(0, 400) }; }
  if (!response.ok || !result.ok || !Array.isArray(result.lists)) {
    throw new Error(`Google registration list failed (${response.status}): ${JSON.stringify(result)}`);
  }
  return result.lists;
}

async function rosterHmacHex(message, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(secret || "")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeTextEqual(left, right) {
  const a = String(left || "");
  const b = String(right || "");
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index++) mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return mismatch === 0;
}

async function syncMappedNicknameRoster(request, env) {
  const raw = await request.text();
  const secret = String(env.NICKNAME_ROSTER_SYNC_SECRET || "").trim();
  const timestamp = String(request.headers.get("X-Wotan-Roster-Timestamp") || "").trim();
  const signature = String(request.headers.get("X-Wotan-Roster-Signature") || "").trim().toLowerCase();
  const timestampNumber = Number(timestamp);
  if (!secret || !/^\d{10}$/.test(timestamp) || !Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > NICKNAME_ROSTER_MAX_AGE_SEC) {
    return Response.json({ ok: false, error: "Invalid or expired roster sync authorization." }, { status: 401 });
  }
  const expected = await rosterHmacHex(`${timestamp}.${raw}`, secret);
  if (!constantTimeTextEqual(signature, expected)) {
    return Response.json({ ok: false, error: "Invalid roster sync signature." }, { status: 401 });
  }

  let payload;
  try { payload = JSON.parse(raw); } catch {
    return Response.json({ ok: false, error: "Invalid roster JSON." }, { status: 400 });
  }
  if (!Array.isArray(payload?.nicknames) || payload.nicknames.length === 0 || payload.nicknames.length > 50000 || !/^[a-f0-9]{64}$/i.test(String(payload.revision || ""))) {
    return Response.json({ ok: false, error: "The mapped nickname roster is empty or invalid." }, { status: 400 });
  }

  if (!hasNicknameDatabase(env)) return Response.json({ ok: false, error: "Nickname database is not configured." }, { status: 503 });
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/sync-roster", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) {
    return Response.json({ ok: false, error: result.error || "Could not save the mapped nickname roster." }, { status: 502 });
  }
  console.log("Mapped player nickname database synchronized", { nicknameCount: result.nicknameCount, revision: payload.revision });
  return Response.json({ ok: true, nicknameCount: result.nicknameCount, changed: Boolean(result.changed) });
}

function nicknameDatabaseStub(env) {
  const remoteBase = String(env.DISCORD_DB_URL || "").trim().replace(/\/+$/, "");
  const remoteKey = String(env.DISCORD_DB_KEY || "").trim();
  if (remoteBase && remoteKey) {
    return {
      fetch(input, init = {}) {
        const path = new URL(String(input)).pathname;
        const headers = new Headers(init.headers || {});
        headers.set("X-Wotan-Discord-DB-Key", remoteKey);
        return fetch(`${remoteBase}${path}`, { ...init, headers });
      }
    };
  }
  const namespace = env.NICKNAME_CLAIMS;
  if (!namespace) throw new Error("Cloudflare nickname database is not configured.");
  return namespace.get(namespace.idFromName("wotan-global-nickname-roster"));
}

function hasNicknameDatabase(env) {
  return Boolean((env.DISCORD_DB_URL && env.DISCORD_DB_KEY) || env.NICKNAME_CLAIMS);
}

async function migrateNicknameDatabase(env) {
  if (!env.NICKNAME_CLAIMS || !env.DISCORD_DB_URL || !env.DISCORD_DB_KEY) {
    throw new Error("Local database binding or remote Discord store configuration is missing.");
  }
  const legacy = env.NICKNAME_CLAIMS.get(env.NICKNAME_CLAIMS.idFromName("wotan-global-nickname-roster"));
  const exported = await legacy.fetch("https://nickname-db/export-all", { method: "POST", body: "{}" });
  const snapshot = await exported.json().catch(() => ({}));
  if (!exported.ok || !snapshot.ok) throw new Error(snapshot.error || "Could not read the existing Discord database.");
  const imported = await nicknameDatabaseStub(env).fetch("https://nickname-db/import-all", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(snapshot)
  });
  const result = await imported.json().catch(() => ({}));
  if (!imported.ok || !result.ok) throw new Error(result.error || "Could not migrate Discord records to account 3.");
  return result;
}

async function registerMemberCleanupGuild(env, guildId) {
  const cleanGuildId = String(guildId || "").trim();
  if (!/^\d{17,20}$/.test(cleanGuildId)) return;
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/member-cleanup/register-guild", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guildId: cleanGuildId })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not register the Discord server for member cleanup.");
}

async function sweepDepartedDiscordMembers(env) {
  if (!env.DISCORD_TOKEN || !hasNicknameDatabase(env)) return;
  const database = nicknameDatabaseStub(env);
  const guildResponse = await database.fetch("https://nickname-db/member-cleanup/get-guild", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}"
  });
  const guildResult = await guildResponse.json().catch(() => ({}));
  if (!guildResponse.ok || !guildResult.ok) throw new Error(guildResult.error || "Could not read the Discord server cleanup target.");
  const guildId = String(guildResult.guildId || "");
  if (!/^\d{17,20}$/.test(guildId)) return;

  const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
  const membersById = new Map();
  let after = "";
  const maxPages = 50;
  for (let page = 0; page < maxPages; page++) {
    const url = `https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${encodeURIComponent(after)}` : ""}`;
    const members = await fetchDiscordJson(url, headers);
    if (!Array.isArray(members)) throw new Error("Discord returned an invalid membership list; saved roles were not cleared.");
    for (const member of members) {
      const discordId = String(member.user?.id || "");
      const joinedAt = String(member.joined_at || "");
      if (/^\d{17,20}$/.test(discordId) && Number.isFinite(Date.parse(joinedAt))) {
        membersById.set(discordId, { joinedAt, roles: Array.isArray(member.roles) ? member.roles.map(String) : [] });
      }
    }
    if (members.length < 1000) break;
    after = String(members[members.length - 1]?.user?.id || "");
    if (!after || page === maxPages - 1) throw new Error("Discord membership scan did not finish; saved roles were not cleared.");
  }
  if (!membersById.size) throw new Error("Discord returned no usable members; saved roles were not cleared.");

  const response = await database.fetch("https://nickname-db/member-cleanup/prune", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guildId, members: [...membersById].map(([discordId, member]) => ({ discordId, joinedAt: member.joinedAt })) })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not clear data for departed Discord members.");
  if (result.cleared) console.log("Departed Discord members cleared", { cleared: result.cleared, guildId });

  const pendingIds = Array.isArray(result.pendingIds) ? result.pendingIds.map(String) : [];
  if (!pendingIds.length) return;
  const allRoles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
  let foreignerRole = allRoles.find((role) => normalizedRoleName(role.name) === "foreigner");
  if (!foreignerRole) {
    const created = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: "Foreigner", permissions: "0", mentionable: false })
    });
    if (!created.ok) throw new Error(`Could not create the Foreigner role for returning members (${created.status}).`);
    foreignerRole = await created.json();
    allRoles.push(foreignerRole);
  }

  const roleById = new Map(allRoles.map((role) => [String(role.id), role]));
  const confirmedCleanIds = [];
  for (const discordId of pendingIds) {
    const memberSnapshot = membersById.get(discordId);
    if (!memberSnapshot) continue;
    try {
      let current = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
      const foreignerId = String(foreignerRole.id);
      if (!(current.roles || []).map(String).includes(foreignerId)) {
        const addForeign = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${foreignerId}`, { method: "PUT", headers });
        if (!addForeign.ok) throw new Error(`Foreigner role assignment failed (${addForeign.status}).`);
        current = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
      }

      for (const roleId of (current.roles || []).map(String)) {
        if (roleId === foreignerId || roleById.get(roleId)?.managed) continue;
        const removed = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${roleId}`, { method: "DELETE", headers });
        if (!removed.ok && removed.status !== 404) {
          console.error("Returning member role cleanup failed", { discordId, roleId, status: removed.status });
        }
      }

      const verified = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
      const remainingAssignable = (verified.roles || []).map(String)
        .filter((roleId) => roleId !== foreignerId && !roleById.get(roleId)?.managed);
      if (remainingAssignable.length === 0 && (verified.roles || []).map(String).includes(foreignerId)) {
        confirmedCleanIds.push(discordId);
      } else {
        console.error("Returning member still has roles after cleanup", { discordId, remainingRoleCount: remainingAssignable.length });
      }
    } catch (error) {
      console.error("Returning member reset failed", { discordId, error: error.message || String(error) });
    }
  }

  if (confirmedCleanIds.length) {
    const confirmResponse = await database.fetch("https://nickname-db/member-cleanup/confirm-clean", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId, discordIds: confirmedCleanIds })
    });
    const confirmResult = await confirmResponse.json().catch(() => ({}));
    if (!confirmResponse.ok || !confirmResult.ok) throw new Error(confirmResult.error || "Could not confirm returning-member role cleanup.");
    console.log("Returning members reset to Foreigner", { confirmed: confirmedCleanIds.length, stillPending: confirmResult.stillPending });
  }
}

async function reserveMappedNickname(env, nickname, discordId) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/claim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname, discordId }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) return { ok: false, error: result.error || "Could not verify this mapped game nickname." };
  return result;
}

async function getMemberCarSlots(env, discordId) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/car-slots/get", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discordId })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not read saved car slots.");
  return result.slots || { primaryRoleId: "", backupRoleId: "" };
}

async function saveMemberCarSlots(env, discordId, slots) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/car-slots/set", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discordId, ...slots })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not save car slots.");
  return result.slots;
}

async function getDisplayedCarSlots(env, member, roles) {
  const memberRoleIds = new Set((member.roles || []).map(String));
  const activeCarRoles = roles.filter((role) => memberRoleIds.has(String(role.id))
    && CAR_KEYWORDS.some((car) => gameCarRoleMatches(role.name, car)));
  const saved = await getMemberCarSlots(env, member.user.id).catch(() => ({ primaryRoleId: "", backupRoleId: "" }));
  const byId = new Map(activeCarRoles.map((role) => [String(role.id), role]));
  let primary = byId.get(String(saved.primaryRoleId || "")) || null;
  let backup = byId.get(String(saved.backupRoleId || "")) || null;
  if (!primary) primary = activeCarRoles.find((role) => Number(role.color) === PRIMARY_CAR_ROLE_COLOR) || null;
  if (!backup) backup = activeCarRoles.find((role) => Number(role.color) === BACKUP_CAR_ROLE_COLOR && String(role.id) !== String(primary?.id || "")) || null;
  if (!primary) primary = activeCarRoles[0] || null;
  if (!backup) backup = activeCarRoles.find((role) => String(role.id) !== String(primary?.id || "")) || null;
  const display = (role) => {
    if (!role) return null;
    const key = CAR_KEYWORDS.find((car) => gameCarRoleMatches(role.name, car));
    return key ? carModelName(key) : role.name;
  };
  return { primary: display(primary), backup: display(backup) };
}

async function importExistingNicknameClaims(env, claims) {
  if (!Array.isArray(claims) || claims.length === 0) return { imported: 0, conflicts: 0, skipped: 0 };
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/import-claims", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ claims }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not seed existing GameTag claims.");
  return result;
}

export default {
  async fetch(request, env, ctx) {
    const requestUrl = new URL(request.url);
    if (request.method === 'POST' && requestUrl.pathname === '/internal/sync-player-nationality') {
      try {
        if (!env.DISCORD_SYNC_HMAC_SECRET) return Response.json({ ok: false, error: 'Profile sync signing secret is not configured.' }, { status: 503 });
        const input = await request.json();
        const payloadRaw = String(input.payload || '');
        const supplied = String(input.signature || '').toLowerCase();
        const expected = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
        if (!payloadRaw || !/^[a-f0-9]{64}$/.test(supplied) || !constantTimeTextEqual(supplied, expected)) {
          return Response.json({ ok: false, error: 'Invalid signed request.' }, { status: 401 });
        }
        const payload = JSON.parse(payloadRaw);
        if (payload.action !== 'nationality_changed' || Math.abs(Date.now() - Number(payload.issuedAt || 0)) > 5 * 60 * 1000 || !payload.nonce) {
          return Response.json({ ok: false, error: 'Request expired or invalid.' }, { status: 400 });
        }
        const result = await syncManualPlayerNationalityToDiscord(payload, env);
        return Response.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (error) {
        console.error('Manual nationality sync failed:', error.message || error);
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && ["/internal/discord-db-health", "/internal/migrate-discord-db"].includes(requestUrl.pathname)) {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      if (requestUrl.pathname === "/internal/discord-db-health") {
        return Response.json({ ok: true, worker: "quiet-credit-fb04", database: env.DISCORD_DB_URL ? "account-3" : "local" });
      }
      try {
        return Response.json({ ok: true, ...(await migrateNicknameDatabase(env)) });
      } catch (error) {
        console.error("Discord database migration failed:", error.message || error);
        return Response.json({ ok: false, error: "Discord database migration failed." }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/mapped-nicknames") {
      try {
        return await syncMappedNicknameRoster(request, env);
      } catch (error) {
        console.error("Mapped nickname roster sync failed:", error.message || error);
        return Response.json({ ok: false, error: "Mapped nickname roster sync failed." }, { status: 500 });
      }
    }
    if (request.method !== "POST") return new Response("OK", { status: 200 });

    const { isValid, body } = await verifyDiscordRequest(request, env);
    if (!isValid) return new Response("Invalid signature", { status: 401 });

    // 1. Discord verification ping
    if (body.type === 1) {
      return Response.json({ type: 1 });
    }

    // 2. Country autocomplete
    if (body.type === 4) {
      if (["car", "backup", "garage"].includes(body.data?.name)) {
        const typed = String(body.data.options?.find((option) => option.focused)?.value || "").trim().toLowerCase();
        const matches = CAR_KEYWORDS
          .filter((car) => !typed || normalizeProfileText(carModelName(car)).includes(normalizeProfileText(typed))
            || normalizeProfileText(car).includes(normalizeProfileText(typed)))
          .slice(0, 25)
          .map((car) => ({ name: carModelName(car), value: car }));
        return Response.json({ type: 8, data: { choices: matches } });
      }
      const typed = (body.data.options?.[0]?.value || "").toLowerCase().trim();
      const matches = COUNTRIES
        .filter((c) => c.toLowerCase().includes(typed))
        .slice(0, 25)
        .map((c) => ({ name: c, value: c }));

      return Response.json({ type: 8, data: { choices: matches } });
    }

    // 3. Slash Commands execution
    if (body.type === 2) {
      const cmd = body.data.name;
      const guildId = body.guild_id;
      const userId = body.member?.user?.id || body.user?.id || "";
      const memberRoleIds = new Set(body.member?.roles || []);
      if (guildId) ctx.waitUntil(registerMemberCleanupGuild(env, guildId).catch((error) => {
        console.error("Discord member cleanup server registration failed:", error.message || error);
      }));
      const headers = {
        Authorization: `Bot ${env.DISCORD_TOKEN}`,
        "Content-Type": "application/json"
      };
      if (body.application_id && guildId) {
        ctx.waitUntil(registerPlayerStatusCommands(body.application_id, guildId, headers).catch((error) => {
          console.error("Player status command registration failed:", error.message || error);
        }));
      }

      if (body.member?.user?.bot && ["gametag", "nationality", "nacionalidade", "garage", "car", "backup"].includes(cmd)) {
        return Response.json({ type: 4, data: { content: "❌ Bot accounts cannot claim player access roles.", flags: 64 } });
      }

      if (cmd === "reset_password") {
        const nickname = String(body.data.options?.find((option) => option.name === "nickname")?.value || "").trim().slice(0, 60);
        const appId = body.application_id;
        const interactionToken = body.token;
        if (!appId || !interactionToken || !userId || !guildId || nickname.length < 2) {
          return Response.json({ type: 4, data: { content: "Enter the player's exact nickname and run this inside the server.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            if (!canRunAdminSync(body.member) && !(await memberHasLineupRole(guildId, memberRoleIds, headers))) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ This command is restricted to server administrators and members with the LineUp role.");
              return;
            }
            const result = await requestPlayerPasswordResetCode(nickname, userId, env);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `🔐 One-time password reset code for **${result.nickname}**:\n\`${result.code}\`\nValid indefinitely until redeemed once or replaced by a newly generated code.`);
          } catch (error) {
            console.error("/reset_password failed:", error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Could not generate the reset code. ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      if (cmd === "format" || cmd === "set_profile") {
        const appId = body.application_id;
        const interactionToken = body.token;
        if (!appId || !interactionToken || !guildId || !userId) {
          return Response.json({ type: 4, data: { content: "Use este comando dentro do servidor.", flags: 64 } });
        }
        const input = String(body.data.options?.find((option) => option.name === (cmd === "format" ? "profile_text" : "profile"))?.value || "");
        ctx.waitUntil((async () => {
          try {
            const permitted = canRunAdminSync(body.member) || await memberHasLineupRole(guildId, memberRoleIds, headers);
            if (!permitted) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ Este comando é restrito a Admin/LineUp.");
              return;
            }
            if (cmd === "format") {
              const formatted = formatDiscordProfile(parseDiscordProfileText(input));
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `Copie esta linha para /set_profile:\n\`\`\`text\n${formatted}\n\`\`\``);
              return;
            }
            const profile = parseFormattedDiscordProfile(input);
            const target = String(profile.discordUser || profile.nickname).trim().replace(/^<@!?(\d+)>$/, "$1").replace(/^@/, "");
            const [targetRoles, targetMembers] = await Promise.all([
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
              /^\d{17,20}$/.test(target)
                ? fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${target}`, headers).then((member) => [member])
                : fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/search?query=${encodeURIComponent(target)}&limit=100`, headers),
            ]);
            const targetKey = target.toLocaleLowerCase("en-US");
            const targetMember = targetMembers.find((candidate) => {
              const currentTag = evaluateMemberRegistration(candidate, targetRoles).nicknameDisplay;
              return String(currentTag || "").trim().toLocaleLowerCase("en-US") === targetKey
                || String(candidate.nick || "").trim().toLocaleLowerCase("en-US") === targetKey
                || String(candidate.user?.username || "").trim().toLocaleLowerCase("en-US") === targetKey
                || String(candidate.user?.global_name || "").trim().toLocaleLowerCase("en-US") === targetKey;
            });
            if (!targetMember?.user?.id) throw new Error(`Não encontrei no Discord o jogador ${profile.nickname}.`);
            const nicknameClaim = await reserveMappedNickname(env, profile.nickname, targetMember.user.id);
            if (!nicknameClaim.ok) throw new Error(nicknameClaim.error || "The GameTag is not in the mapped player database.");
            profile.nickname = nicknameClaim.nickname;
            const member = await applyFormattedProfileToMember(guildId, profile, headers);
            const visa = await syncVisaPassRole(guildId, member.user.id, headers, env);
            await syncDiscordDriverProfileToSite(guildId, member.user.id, headers, env, true);
            const formattedParts = formatDiscordProfile(profile).split(" | ");
            const carDisplay = formattedParts[profile.discordUser ? 3 : 2];
            const accessText = visa.assigned
              ? " Both registration checks are complete: VISA PASS is active. Move to #garage and select your car there."
              : " Profile saved; VISA PASS will activate once the nickname is verified in the mapped player database. Then move to #garage.";
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `✅ Perfil de **${profile.nickname}** aplicado a **${profile.discordUser || profile.nickname}**: GameTag, ${profile.nationality}, ${carDisplay}${profile.crew ? `, ${profile.crew}` : ""}.${accessText}`);
          } catch (error) {
            console.error(`/${cmd} failed:`, error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      if (["garage", "car", "backup"].includes(cmd)) {
        const appId = body.application_id;
        const interactionToken = body.token;
        const carInput = String(body.data.options?.find((option) => option.name === "car" || option.name === "model")?.value || "").trim();
        const carKey = resolveCarKey(carInput);
        if (!guildId || !userId || !appId || !interactionToken) {
          return Response.json({ type: 4, data: { content: "Run this command in the Discord server.", flags: 64 } });
        }
        if (!CAR_KEYWORDS.includes(carKey)) {
          return Response.json({ type: 4, data: { content: "Type or select a model from the NFSU2 list; do not include the brand.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            const slot = cmd === "backup" ? "backup" : "primary";
            const result = await applyMemberCarSlot(guildId, userId, carKey, headers, env, slot);
            const slotLabel = result.slot === "backup" ? "backup car" : "main car";
            const roomAccess = result.slot === "primary"
              ? "The server rooms are now unlocked:\n#chat\n#goat\n#tunning\n#screenshots\n(and the other rooms)."
              : "Racer remains assigned and your server room access stays active.";
            const carMessage = result.slot === "primary"
              ? `✅ **${result.car}** saved as your ${slotLabel}.\n\nGameTag, nationality, VISA PASS, and Racer are preserved.\n\nWelcome!\n\nSet your backup car using /backup.\n\n${roomAccess}`
              : `✅ **${result.car}** saved as your ${slotLabel}.\n\n${roomAccess}`;
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, carMessage);
          } catch (error) {
            console.error(`/${cmd} failed:`, error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMAND: /nacionalidade or /nationality (clean country names, zero flag/code prefix)
      // =========================================================
      if (cmd === "nacionalidade" || cmd === "nationality") {
        const chosenCountry = canonicalCountryName(body.data.options?.[0]?.value);

        if (!chosenCountry || !COUNTRY_SET.has(chosenCountry)) {
          return Response.json({
            type: 4,
            data: { content: "Please select a valid country from the autocomplete list.", flags: 64 }
          });
        }
        if (!guildId || !userId || !body.application_id || !body.token) {
          return Response.json({ type: 4, data: { content: "Run this command inside the server.", flags: 64 } });
        }
        const appId = body.application_id;
        const interactionToken = body.token;
        ctx.waitUntil((async () => {
          try {
            const roles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
            for (const existingRole of roles) {
              if (memberRoleIds.has(existingRole.id) && COUNTRY_NAME_SET.has(countryNameFromRole(existingRole.name)) && existingRole.name !== chosenCountry) {
                const removeRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${existingRole.id}`, { method: "DELETE", headers });
                if (!removeRes.ok) throw new Error(`Could not replace the previous nationality role (${removeRes.status}).`);
              }
            }
            let targetRole = roles.find((role) => role.name === chosenCountry);
            if (!targetRole) {
              const legacyRole = roles.find((role) => canonicalCountryName(role.name) === chosenCountry && isLegacyPrefixedCountryRole(role.name));
              if (legacyRole) {
                const renameRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, { method: "PATCH", headers, body: JSON.stringify({ name: chosenCountry }) });
                if (renameRes.ok) { legacyRole.name = chosenCountry; targetRole = legacyRole; }
              }
            }
            if (!targetRole) {
              const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { method: "POST", headers, body: JSON.stringify({ name: chosenCountry, mentionable: false }) });
              if (!createRes.ok) throw new Error(`Could not create the country role (${createRes.status}). Check the bot role hierarchy.`);
              targetRole = await createRes.json();
            }
            const protection = await protectRegistrationRoleFromCarl(guildId, targetRole.id, headers);
            if (!protection.ok) throw new Error(`Could not protect the nationality role from Sapphire/Carl-bot. ${protection.reason}`);
            const addRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${targetRole.id}`, { method: "PUT", headers });
            if (!addRes.ok) throw new Error(`Could not assign the country role (${addRes.status}).`);
            if (!(await verifyMemberHasRole(guildId, userId, targetRole.id, headers))) throw new Error("Discord has not confirmed the nationality role yet.");

            let visa = { assigned: false };
            try { visa = await syncVisaPassRole(guildId, userId, headers, env); }
            catch (error) { console.error("VISA PASS sync after nationality failed:", error.message || error); }
            await syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((error) => console.error("Profile sync err:", error.message || error));
            const content = visa.assigned
              ? `Nationality role **${chosenCountry}** assigned. Both registration checks are complete; **VISA PASS** is active. Move to **#garage** and select your car there.`
              : `Nationality role **${chosenCountry}** assigned (1/2 complete). Set your exact mapped nickname with `/gametag`; when both checks are complete, move to **#garage**.`;
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, content);
          } catch (error) {
            console.error("/nationality failed:", error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMAND: /crew (2 to 4-character tag)
      // =========================================================
      if (cmd === "crew") {
        const rawTag = (body.data.options?.[0]?.value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

        if (rawTag.length < 2 || rawTag.length > 4) {
          return Response.json({
            type: 4,
            data: { content: "❌ Crew tag must be **2 to 4 letters/numbers** (e.g., `AB`, `ABC`, or `WOTN`).", flags: 64 }
          });
        }

        const formattedTag = `[${rawTag}]`;
        const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers });
        const roles = await rolesRes.json();

        for (const existingRole of roles) {
          if (
            memberRoleIds.has(existingRole.id) &&
            CREW_REGEX.test(existingRole.name) &&
            existingRole.name !== formattedTag
          ) {
            await fetch(
              `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${existingRole.id}`,
              { method: "DELETE", headers }
            );
          }
        }

        let crewRole = roles.find((r) => r.name === formattedTag);
        if (!crewRole) {
          const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
            method: "POST",
            headers,
            body: JSON.stringify({ name: formattedTag, mentionable: false })
          });
          if (!createRes.ok) {
            return Response.json({
              type: 4,
              data: { content: "Could not create crew role. Check bot permissions and role hierarchy.", flags: 64 }
            });
          }
          crewRole = await createRes.json();
        }

        const roleProtection = await protectRegistrationRoleFromCarl(guildId, crewRole.id, headers);
        if (!roleProtection.ok) {
          return Response.json({
            type: 4,
            data: { content: `Could not protect the crew role from the car role picker. ${roleProtection.reason}`, flags: 64 }
          });
        }

        const addRes = await fetch(
          `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${crewRole.id}`,
          { method: "PUT", headers }
        );

        if (!addRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Could not assign the crew role. Check the bot's role hierarchy and permissions.", flags: 64 }
          });
        }

        if (!(await verifyMemberHasRole(guildId, userId, crewRole.id, headers))) {
          return Response.json({
            type: 4,
            data: { content: "Discord accepted the crew role update, but the role is not visible on your member record yet. Run `/check_registration` again in a few seconds; if it persists, contact an admin.", flags: 64 }
          });
        }

        ctx.waitUntil(syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((err) => console.error("Profile sync err:", err)));
        return Response.json({
          type: 4,
          data: { content: `✅ Crew **${formattedTag}** registered and assigned!`, flags: 64 }
        });
      }

      // =========================================================
      // COMMAND: /gametag (In-game nickname saved via role)
      // =========================================================
      if (cmd === "gametag") {
        const gameNick = String(body.data.options?.find((option) => option.name === "nickname")?.value || body.data.options?.[0]?.value || "").trim();
        const appId = body.application_id;
        const interactionToken = body.token;
        if (!gameNick || !guildId || !userId || !appId || !interactionToken) {
          return Response.json({ type: 4, data: { content: "Enter the exact in-game nickname shown in your NFSU2 friend list.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            const claim = await reserveMappedNickname(env, gameNick, userId);
            if (!claim.ok) throw new Error(claim.error || "This nickname is not in the mapped player database.");
            const exactNickname = claim.nickname;
            const tagRoleName = `${GAMETAG_PREFIX}${exactNickname}`;
            const [roles, member] = await Promise.all([
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
            ]);
            let targetRole = roles.find((role) => role.name === tagRoleName);
            if (!targetRole) targetRole = await ensureCleanGuildRole(guildId, tagRoleName, roles, headers);
            if (!targetRole) throw new Error("Could not create the exact GameTag role. Check the bot role hierarchy.");
            const protection = await protectRegistrationRoleFromCarl(guildId, targetRole.id, headers);
            if (!protection.ok) throw new Error(`Could not protect the GameTag role from the car role picker. ${protection.reason}`);
            const roleIds = new Set((member.roles || []).map(String));
            for (const role of roles) {
              if (roleIds.has(String(role.id)) && role.name.startsWith(GAMETAG_PREFIX) && role.name !== tagRoleName) roleIds.delete(String(role.id));
            }
            roleIds.add(String(targetRole.id));
            const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
              method: "PATCH", headers, body: JSON.stringify({ roles: Array.from(roleIds) })
            });
            if (!patchRes.ok) throw new Error(`Could not assign GameTag role (${patchRes.status}). Check the bot role hierarchy.`);
            if (!(await verifyMemberHasRole(guildId, userId, targetRole.id, headers))) throw new Error("Discord has not confirmed the GameTag role yet.");
            const visa = await syncVisaPassRole(guildId, userId, headers, env);
            await syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((error) => console.error("GameTag profile sync failed:", error.message || error));
            const visaText = visa.assigned
              ? " Both registration checks are complete. VISA PASS is active; move to #garage and select your car there."
              : " GameTag is set (1/2 complete). Set `/nationality`; once both checks are complete, move to #garage and select your car there.";
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `✅ In-game nickname registered exactly as **${exactNickname}**.${visaText}`);
          } catch (error) {
            console.error("/gametag failed:", error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMAND: /check_registration (Check individual registration)
      // =========================================================
      if (cmd === "check_registration") {
        const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
        if (!rolesRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Error reading server roles.", flags: 64 }
          });
        }

        const memberRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" });
        if (!memberRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Could not refresh your Discord roles. Please run `/check_registration` again in a moment.", flags: 64 }
          });
        }

        const allRoles = await rolesRes.json();
        const currentMember = await memberRes.json();
        const status = evaluateMemberRegistration(currentMember, allRoles);
        const carSlots = await getDisplayedCarSlots(env, currentMember, allRoles);

        const statusLines = [
          `📋 **Registration Status — <@${userId}>**`,
          `• **Nickname:** ${status.nicknameDisplay ? `\`${status.nicknameDisplay}\`` : "❌ *Missing*"}`,
          `• **Crew:** ${status.crew !== "-" ? `\`${status.crew}\`` : "➖ *None (Optional)*"}`,
          `• **Nationality:** ${status.nationality ? status.nationality : "❌ *Missing*"}`,
          `• Car: ${carSlots.primary || "❌ Missing"}`,
          `• Backup: ${carSlots.backup || "➖ None"}`
        ];
        return Response.json({
          type: 4,
          data: {
            content: statusLines.join("\n"),
            flags: 64
          }
        });
      }

      if (cmd === "check_goat" || cmd === "check_table_goat") {
        const [rolesRes, memberRes] = await Promise.all([
          fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
          fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" })
        ]);
        if (!rolesRes.ok || !memberRes.ok) {
          return Response.json({ type: 4, data: { content: "Could not read your Discord registration.", flags: 64 } });
        }
        const [allRoles, member] = await Promise.all([rolesRes.json(), memberRes.json()]);
        const status = evaluateMemberRegistration(member, allRoles);
        const carSlots = await getDisplayedCarSlots(env, member, allRoles);
        const lines = [
          `📋 **Registration Status — <@${userId}>**`,
          `• Nickname: ${status.nicknameDisplay || "❌ Missing"}`,
          `• Crew: ${status.crew !== "-" ? status.crew : "➖ None (Optional)"}`,
          `• Nationality: ${status.nationality || "❌ Missing"}`,
          `• Car: ${carSlots.primary || "❌ Missing"}`,
          `• Backup: ${carSlots.backup || "➖ None"}`,
          `• Race: ${status.races.length ? status.races.join(", ") : "❌ Missing"}`,
          `• UTC: ${status.utcs.length ? status.utcs.join(", ") : "❌ Missing"}`
        ];
        return Response.json({ type: 4, data: { content: lines.join("\n"), flags: 64 } });
      }

      // =========================================================
      // COMMAND: /profile_check (Verify live profile & sync to DB)
      // =========================================================
      if (cmd === "profile_check") {
        if (!guildId || !body.application_id || !body.token || !userId) {
          return Response.json({
            type: 4,
            data: { content: "❌ Run this command inside the server.", flags: 64 }
          });
        }
        const appId = body.application_id;
        const interactionToken = body.token;
        ctx.waitUntil((async () => {
          try {
            const [rolesRes, memberRes] = await Promise.all([
              fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
              fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" })
            ]);
            if (!rolesRes.ok || !memberRes.ok) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                "❌ Could not read your current Discord roles. Try `/profile_check` again in a few seconds."
              );
              return;
            }
            let [allRoles, currentMember] = await Promise.all([rolesRes.json(), memberRes.json()]);
            let status = evaluateMemberProfile(currentMember, allRoles);
            if (!status.profileComplete) {
              try {
                const pIdx = await fetchSiteDriverProfilesMap();
                const matchedSite = findMatchingSiteProfile(currentMember, pIdx);
                if (matchedSite) {
                  const autoRes = await applySiteProfileRolesToMember(guildId, currentMember, matchedSite, allRoles, headers);
                  if (autoRes.updated) {
                    status = evaluateMemberProfile(currentMember, allRoles);
                  }
                }
              } catch (_) {}
            }
            const lines = [
              `🪪 **Live Profile Check — <@${userId}>**`,
              `• **Nickname:** ${status.nicknameDisplay ? `\`${status.nicknameDisplay}\`` : "❌ *Missing*"}`,
              `• **Crew:** ${status.crew !== "-" ? `\`${status.crew}\`` : "➖ *None (Optional)*"}`,
              `• **Nationality:** ${status.nationality ? status.nationality : "❌ *Missing*"}`,
              `• **Car:** ${status.cars.length > 0 ? status.cars.join(", ") : "❌ *Missing*"}`
            ];
            if (!status.profileComplete) {
              const relevantRoles = status.matchedRoleNames.filter((name) =>
                /gametag|nationality|country/i.test(name) || COUNTRY_NAME_SET.has(countryNameFromRole(name))
              );
              const roleSnapshot = relevantRoles.length > 0 ? relevantRoles.join(" | ") : "no GameTag/country role attached";
              lines.push(`\n🔎 **Role check:** Discord returned ${status.memberRoleCount} member roles. ${roleSnapshot}`);
              lines.push(`\n⚠️ **Profile incomplete!** Missing: **${status.profileMissing.join(", ")}**.`);
              lines.push(`Set them with \`/gametag\`, \`/nationality\`, and the car role picker, then run \`/profile_check\` again.`);
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                lines.join("\n")
              );
              return;
            }
            const syncRes = await pushDriverProfileToSite(currentMember, status, env);
            lines.push(`\n✅ **Profile synced live!** :catjam: :catjam: :catjam:`);
            lines.push(`Database updated (\`${syncRes?.profile?.source || "DISCORD"}\`) — displayed on https://www.wotanrace.org/bayview_live/`);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              lines.join("\n")
            );
          } catch (error) {
            console.error("/profile_check failed:", error);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `❌ **Profile sync failed.** ${error.message || error}`
            );
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMAND: /auto_update_roles (Administrator only: flush flag roles + apply site profiles to Discord members)
      // =========================================================
      if (cmd === "auto_update_roles") {
        if (!canRunAdminSync(body.member)) {
          return Response.json({
            type: 4,
            data: { content: "❌ This command is restricted to Discord administrators.", flags: 64 }
          });
        }
        if (!guildId || !body.application_id || !body.token) {
          return Response.json({
            type: 4,
            data: { content: "❌ Run this command inside the server.", flags: 64 }
          });
        }
        const appId = body.application_id;
        const interactionToken = body.token;
        ctx.waitUntil((async () => {
          try {
            const res = await autoUpdateAllDiscordRolesFromSite(guildId, headers, env);
            const lines = [
              `✅ **Profile reconciliation complete!**`,
              `• **Members scanned:** ${res.membersScanned} · **Live site profiles:** ${res.siteProfilesCount} · **Discord matches:** ${res.matchedCount}`,
              `• **Missing GameTag restored:** ${res.gameTagsAssigned} · **Complete profiles left untouched:** ${res.completeUntouched}`,
              `• **Incomplete profiles returned to Foreigner:** ${res.incompleteReset} · **Foreigner assigned:** ${res.foreignerAssigned} · **VISA PASS removed:** ${res.visaPassRemoved} · **Racer removed:** ${res.racerRemoved}`,
            ];
            if (res.updatedSample.length > 0) {
              lines.push(`• **Reset sample:** ${res.updatedSample.join(" | ")}`);
            }
            if (res.remainingWork > 0) {
              lines.push(`• ⏭️ **${res.remainingWork} member(s) deferred** (Cloudflare request cap or Discord rejection) — run \`/auto_update_roles\` again to continue.`);
            }
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, lines.join("\n"));
          } catch (error) {
            console.error("Admin /auto_update_roles failed:", error);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `❌ **Auto Role Update failed.** ${error.message || error}`
            );
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMAND: /sync_table (Administrator only, force full roster sync)
      // =========================================================
      if (cmd === "sync_table") {
        if (!canRunAdminSync(body.member)) {
          return Response.json({
            type: 4,
            data: { content: "❌ This command is restricted to Discord administrators.", flags: 64 }
          });
        }
        if (!guildId || !body.application_id || !body.token) {
          return Response.json({
            type: 4,
            data: { content: "❌ Run this command inside the server." , flags: 64 }
          });
        }

        const appId = body.application_id;
        const interactionToken = body.token;
        ctx.waitUntil((async () => {
          try {
            await ensureAutoUpdateCommandRegistered(appId, guildId, headers);
            const result = await synchronizeFullDiscordRoster(guildId, headers, env);
            const eventSummary = result.events.length
              ? result.events.map((event) => `${event.event}: ${event.entries}`).join(" · ")
              : "No event rows matched.";
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `✅ **Table sync complete.** Scanned ${result.membersScanned} members; synchronized ${result.completeMembers} complete registrations.\n${eventSummary}`
            );
          } catch (error) {
            console.error("Admin /sync_table failed:", error);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `❌ **Table sync failed.** ${error.message || error}`
            );
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      // =========================================================
      // COMMANDS: public Google-backed registration tables
      // =========================================================
      const registrationListEvents = {
        list_goat_bayview: "bayview",
        list_goat_rockport: "rockport",
        list_global: "global"
      };
      if (Object.prototype.hasOwnProperty.call(registrationListEvents, cmd)) {
        const appId = body.application_id;
        const interactionToken = body.token;
        if (!guildId || !appId || !interactionToken) {
          return Response.json({ type: 4, data: { content: "Run this command inside the Wotan Race server." } });
        }

        console.log("Public registration list requested", { command: cmd, guildId });
        ctx.waitUntil((async () => {
          try {
            const lists = await fetchPublicRegistrationLists(registrationListEvents[cmd]);
            await publishPublicRegistrationList(appId, interactionToken, buildRegistrationListMessages(lists));
          } catch (error) {
            console.error(`/${cmd} failed:`, error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Registration list failed: ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 0 } });
      }

      // =========================================================
      // COMMAND: /registered_list (Deferred response + background fetch)
      // =========================================================
      if (cmd === "registered_list") {
        const appId = body.application_id;
        const interactionToken = body.token;

        ctx.waitUntil(
          (async () => {
            try {
              const [rolesRes, membersRes] = await Promise.all([
                fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers }),
                fetch(`https://discord.com/api/v10/guilds/${guildId}/members?limit=1000`, { headers })
              ]);

              let content;
              if (!rolesRes.ok || !membersRes.ok) {
                const errDetail = !membersRes.ok ? ` (HTTP ${membersRes.status} on members — check Server Members Intent)` : "";
                content = `❌ Error fetching server members${errDetail}. Make sure **Server Members Intent** is enabled in the Discord Developer Portal.`;
              } else {
                const allRoles = await rolesRes.json();
                const allMembers = await membersRes.json();

                const validDrivers = allMembers
                  .filter((m) => !m.user?.bot)
                  .map((m) => evaluateMemberRegistration(m, allRoles))
                  .filter((s) => s.isComplete)
                  .sort((a, b) => a.nicknameDisplay.localeCompare(b.nicknameDisplay));

                if (validDrivers.length === 0) {
                  content = "📋 No drivers with a complete registration found yet.";
                } else {
                  const header = `${pad("#", 2)} | ${pad("CREW", 6)} | ${pad("GAMETAG", 16)} | ${pad("COUNTRY", 14)} | ${pad("CAR", 18)} | ${pad("RACE", 17)} | ${pad("UTC", 11)}`;
                  const divider = `--+--------+------------------+----------------+--------------------+-------------------+------------`;

                  const rows = validDrivers.map((d, idx) => {
                    const num = String(idx + 1).padStart(2, "0");
                    const countryClean = d.nationality.replace(/^[^\w]+/, "").trim();
                    return `${pad(num, 2)} | ${pad(d.crew, 6)} | ${pad(d.nicknameDisplay, 16)} | ${pad(countryClean, 14)} | ${pad(d.cars.join("/"), 18)} | ${pad(d.races.join(","), 17)} | ${pad(d.utcs.join(","), 11)}`;
                  });

                  let tableLines = [header, divider];
                  let truncated = 0;
                  for (const row of rows) {
                    const candidate = `🏁 **REGISTERED DRIVERS (${validDrivers.length} Verified)**\n\`\`\`text\n${[...tableLines, row].join("\n")}\n\`\`\``;
                    if (candidate.length > 1950) {
                      truncated++;
                    } else {
                      tableLines.push(row);
                    }
                  }

                  content = `🏁 **REGISTERED DRIVERS (${validDrivers.length} Verified)**\n\`\`\`text\n${tableLines.join("\n")}\n\`\`\``;
                  if (truncated > 0) {
                    content += `\n*+${truncated} more verified drivers (Discord 2000-character message limit reached).*`;
                  }
                }
              }

              await fetch(`https://discord.com/api/v10/webhooks/${appId}/${interactionToken}/messages/@original`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content })
              });
            } catch (err) {
              await fetch(`https://discord.com/api/v10/webhooks/${appId}/${interactionToken}/messages/@original`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content: `❌ Unexpected error generating list: ${err.message}` })
              });
            }
          })()
        );

        // Responde imediatamente em <50ms para o Discord não dar timeout
        return Response.json({ type: 5 });
      }
    }

    return new Response("Unknown command", { status: 400 });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(sweepDepartedDiscordMembers(env).catch((error) => {
      console.error("Departed Discord member cleanup failed:", error.message || error);
    }));
  }
};

export class NicknameClaims {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    const tables = new Set(this.sql.exec("SELECT name FROM sqlite_schema WHERE type = 'table'").toArray().map((row) => String(row.name)));
    const schema = [
      ["mapped_nicknames", "CREATE TABLE mapped_nicknames (nickname_key TEXT PRIMARY KEY, nickname TEXT NOT NULL)"],
      ["roster_state", "CREATE TABLE roster_state (id INTEGER PRIMARY KEY CHECK (id = 1), revision TEXT NOT NULL, updated_at INTEGER NOT NULL)"],
      ["nickname_claims", "CREATE TABLE nickname_claims (nickname_key TEXT PRIMARY KEY, discord_id TEXT NOT NULL UNIQUE, nickname TEXT NOT NULL, claimed_at INTEGER NOT NULL)"],
      ["member_car_slots", "CREATE TABLE member_car_slots (discord_id TEXT PRIMARY KEY, primary_role_id TEXT NOT NULL, backup_role_id TEXT NOT NULL, updated_at INTEGER NOT NULL)"],
      ["member_cleanup_config", "CREATE TABLE member_cleanup_config (id INTEGER PRIMARY KEY CHECK (id = 1), guild_id TEXT NOT NULL, initialized INTEGER NOT NULL DEFAULT 0)"],
      ["guild_member_presence", "CREATE TABLE guild_member_presence (discord_id TEXT PRIMARY KEY, joined_at TEXT NOT NULL)"],
      ["member_cleanup_pending", "CREATE TABLE member_cleanup_pending (discord_id TEXT PRIMARY KEY, clean_scans INTEGER NOT NULL DEFAULT 0, detected_at INTEGER NOT NULL)"],
      ["member_cleanup_departed", "CREATE TABLE member_cleanup_departed (discord_id TEXT PRIMARY KEY, detected_at INTEGER NOT NULL)"],
    ];
    for (const [name, statement] of schema) if (!tables.has(name)) this.sql.exec(statement);
  }

  nicknameKey(value) {
    return String(value || "").normalize("NFKC").toLocaleLowerCase("en-US");
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let body;
    try { body = await request.json(); } catch { return Response.json({ ok: false, error: "Invalid JSON." }, { status: 400 }); }

    if (url.pathname === "/export-all") {
      const tables = ["mapped_nicknames", "roster_state", "nickname_claims", "member_car_slots", "member_cleanup_config", "guild_member_presence", "member_cleanup_pending", "member_cleanup_departed"];
      const snapshot = {};
      for (const table of tables) {
        snapshot[table] = this.sql.exec(`SELECT * FROM ${table}`).toArray();
      }
      return Response.json({ ok: true, snapshot });
    }

    if (url.pathname === "/import-all") {
      const snapshot = body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {};
      const schemas = {
        mapped_nicknames: ["nickname_key", "nickname"],
        roster_state: ["id", "revision", "updated_at"],
        nickname_claims: ["nickname_key", "discord_id", "nickname", "claimed_at"],
        member_car_slots: ["discord_id", "primary_role_id", "backup_role_id", "updated_at"],
        member_cleanup_config: ["id", "guild_id", "initialized"],
        guild_member_presence: ["discord_id", "joined_at"],
        member_cleanup_pending: ["discord_id", "clean_scans", "detected_at"],
        member_cleanup_departed: ["discord_id", "detected_at"]
      };
      const imported = this.ctx.storage.transactionSync(() => {
        const totals = {};
        for (const [table, columns] of Object.entries(schemas)) {
          let count = 0;
          const values = columns.map(() => "?").join(", ");
          const names = columns.join(", ");
          for (const row of Array.isArray(snapshot[table]) ? snapshot[table] : []) {
            if (!row || columns.some((column) => row[column] === undefined)) continue;
            this.sql.exec(`INSERT OR IGNORE INTO ${table} (${names}) VALUES (${values})`, ...columns.map((column) => row[column]));
            count++;
          }
          totals[table] = count;
        }
        return totals;
      });
      return Response.json({ ok: true, imported });
    }

    if (url.pathname === "/member-cleanup/register-guild") {
      const guildId = String(body.guildId || "").trim();
      if (!/^\d{17,20}$/.test(guildId)) return Response.json({ ok: false, error: "Invalid Discord server." }, { status: 400 });
      const current = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (current && String(current.guild_id) !== guildId) return Response.json({ ok: false, error: "Member cleanup is already linked to another Discord server." }, { status: 409 });
      this.sql.exec("INSERT OR IGNORE INTO member_cleanup_config (id, guild_id, initialized) VALUES (1, ?, 0)", guildId);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/member-cleanup/get-guild") {
      const current = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      return Response.json({ ok: true, guildId: current?.guild_id || "" });
    }

    if (url.pathname === "/member-cleanup/prune") {
      const guildId = String(body.guildId || "").trim();
      const members = Array.isArray(body.members) ? body.members : [];
      if (!/^\d{17,20}$/.test(guildId) || members.length < 1 || members.length > 50000) {
        return Response.json({ ok: false, error: "Invalid Discord member snapshot." }, { status: 400 });
      }
      const currentConfig = this.sql.exec("SELECT guild_id, initialized FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (!currentConfig || String(currentConfig.guild_id) !== guildId) return Response.json({ ok: false, error: "Discord server is not registered for member cleanup." }, { status: 409 });
      const snapshot = new Map();
      for (const member of members) {
        const discordId = String(member?.discordId || "").trim();
        const joinedAt = String(member?.joinedAt || "").trim();
        if (!/^\d{17,20}$/.test(discordId) || !Number.isFinite(Date.parse(joinedAt))) {
          return Response.json({ ok: false, error: "Discord member snapshot contains an invalid entry." }, { status: 400 });
        }
        snapshot.set(discordId, joinedAt);
      }
      if (!snapshot.size) return Response.json({ ok: false, error: "Discord member snapshot is empty." }, { status: 400 });

      const result = this.ctx.storage.transactionSync(() => {
        const initialized = Number(currentConfig.initialized) === 1;
        const previous = new Map(this.sql.exec("SELECT discord_id, joined_at FROM guild_member_presence").toArray().map((row) => [String(row.discord_id), String(row.joined_at)]));
        const registrationWasCompletedAfterJoin = (discordId, joinedAt) => {
          const joinedAtMs = Date.parse(joinedAt);
          if (!Number.isFinite(joinedAtMs)) return false;
          const claim = this.sql.exec("SELECT claimed_at FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
          const slots = this.sql.exec("SELECT updated_at FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
          return Boolean(claim && slots && Number(claim.claimed_at) >= joinedAtMs && Number(slots.updated_at) >= joinedAtMs);
        };
        const rejoinedIds = new Set();
        if (initialized) {
          for (const [discordId, joinedAt] of snapshot) {
            const previousJoinedAt = previous.get(discordId);
            const wasDeparted = Boolean(this.sql.exec("SELECT discord_id FROM member_cleanup_departed WHERE discord_id = ?", discordId).toArray()[0]);
            if ((previousJoinedAt && previousJoinedAt !== joinedAt) || (!previousJoinedAt && wasDeparted)) {
              if (registrationWasCompletedAfterJoin(discordId, joinedAt)) {
                this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
              } else {
                rejoinedIds.add(discordId);
                this.sql.exec("INSERT OR IGNORE INTO member_cleanup_pending (discord_id, clean_scans, detected_at) VALUES (?, 0, ?)", discordId, Date.now());
              }
              this.sql.exec("DELETE FROM member_cleanup_departed WHERE discord_id = ?", discordId);
            }
          }
        }
        for (const [discordId, joinedAt] of snapshot) {
          const isPending = Boolean(this.sql.exec("SELECT discord_id FROM member_cleanup_pending WHERE discord_id = ?", discordId).toArray()[0]);
          if (isPending && registrationWasCompletedAfterJoin(discordId, joinedAt)) {
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
          }
        }
        const affected = new Set([
          ...this.sql.exec("SELECT discord_id FROM nickname_claims").toArray().map((row) => String(row.discord_id)),
          ...this.sql.exec("SELECT discord_id FROM member_car_slots").toArray().map((row) => String(row.discord_id))
        ]);
        const departedOrRejoined = new Set();
        for (const discordId of affected) {
          const currentJoinedAt = snapshot.get(discordId);
          const previousJoinedAt = previous.get(discordId);
          const membershipChanged = initialized && previousJoinedAt && previousJoinedAt !== currentJoinedAt;
          const completedAfterJoin = currentJoinedAt && registrationWasCompletedAfterJoin(discordId, currentJoinedAt);
          if (!currentJoinedAt || (membershipChanged && !completedAfterJoin)) {
            departedOrRejoined.add(discordId);
            this.sql.exec("DELETE FROM nickname_claims WHERE discord_id = ?", discordId);
            this.sql.exec("DELETE FROM member_car_slots WHERE discord_id = ?", discordId);
            if (!currentJoinedAt) this.sql.exec("INSERT OR IGNORE INTO member_cleanup_departed (discord_id, detected_at) VALUES (?, ?)", discordId, Date.now());
          }
        }
        for (const [discordId, joinedAt] of snapshot) {
          const previousJoinedAt = previous.get(discordId);
          if (!previousJoinedAt || previousJoinedAt !== joinedAt) {
            this.sql.exec("INSERT INTO guild_member_presence (discord_id, joined_at) VALUES (?, ?) ON CONFLICT(discord_id) DO UPDATE SET joined_at = excluded.joined_at", discordId, joinedAt);
          }
        }
        for (const discordId of previous.keys()) {
          if (!snapshot.has(discordId)) {
            this.sql.exec("DELETE FROM guild_member_presence WHERE discord_id = ?", discordId);
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
            this.sql.exec("INSERT OR IGNORE INTO member_cleanup_departed (discord_id, detected_at) VALUES (?, ?)", discordId, Date.now());
          }
        }
        if (!initialized) this.sql.exec("UPDATE member_cleanup_config SET initialized = 1 WHERE id = 1");
        const pendingIds = this.sql.exec("SELECT discord_id FROM member_cleanup_pending").toArray().map((row) => String(row.discord_id));
        return { cleared: departedOrRejoined.size, members: snapshot.size, rejoined: rejoinedIds.size, pendingIds };
      });
      return Response.json({ ok: true, ...result });
    }

    if (url.pathname === "/member-cleanup/confirm-clean") {
      const guildId = String(body.guildId || "").trim();
      const discordIds = Array.isArray(body.discordIds) ? body.discordIds : [];
      const currentConfig = this.sql.exec("SELECT guild_id FROM member_cleanup_config WHERE id = 1").toArray()[0];
      if (!/^\d{17,20}$/.test(guildId) || !currentConfig || String(currentConfig.guild_id) !== guildId
          || !discordIds.length || discordIds.length > 10000 || discordIds.some((id) => !/^\d{17,20}$/.test(String(id)))) {
        return Response.json({ ok: false, error: "Invalid returning-member cleanup confirmation." }, { status: 400 });
      }
      const stillPending = this.ctx.storage.transactionSync(() => {
        for (const value of discordIds) {
          const discordId = String(value);
          const pending = this.sql.exec("SELECT clean_scans FROM member_cleanup_pending WHERE discord_id = ?", discordId).toArray()[0];
          if (!pending) continue;
          const nextCleanScans = Number(pending.clean_scans || 0) + 1;
          // Reset a returning member once, then remove them from the pending
          // queue immediately so a later legitimate registration is retained.
          if (nextCleanScans >= 1) {
            this.sql.exec("DELETE FROM member_cleanup_pending WHERE discord_id = ?", discordId);
          } else {
            this.sql.exec("UPDATE member_cleanup_pending SET clean_scans = ? WHERE discord_id = ?", nextCleanScans, discordId);
          }
        }
        return Number(this.sql.exec("SELECT COUNT(*) AS total FROM member_cleanup_pending").toArray()[0]?.total || 0);
      });
      return Response.json({ ok: true, stillPending });
    }

    if (url.pathname === "/car-slots/get") {
      const discordId = String(body.discordId || "").trim();
      if (!/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid Discord account." }, { status: 400 });
      const row = this.sql.exec("SELECT primary_role_id, backup_role_id FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
      return Response.json({ ok: true, slots: { primaryRoleId: row?.primary_role_id || "", backupRoleId: row?.backup_role_id || "" } });
    }

    if (url.pathname === "/car-slots/set") {
      const discordId = String(body.discordId || "").trim();
      const primaryRoleId = String(body.primaryRoleId || "").trim();
      const backupRoleId = String(body.backupRoleId || "").trim();
      if (!/^\d{17,20}$/.test(discordId) || !/^\d{17,20}$/.test(primaryRoleId)
          || (backupRoleId && !/^\d{17,20}$/.test(backupRoleId)) || primaryRoleId === backupRoleId) {
        return Response.json({ ok: false, error: "Invalid main or backup car role." }, { status: 400 });
      }
      const existing = this.sql.exec("SELECT primary_role_id, backup_role_id FROM member_car_slots WHERE discord_id = ?", discordId).toArray()[0];
      if (existing && String(existing.primary_role_id) === primaryRoleId && String(existing.backup_role_id) === backupRoleId) {
        return Response.json({ ok: true, slots: { primaryRoleId, backupRoleId }, unchanged: true });
      }
      this.sql.exec(
        "INSERT INTO member_car_slots (discord_id, primary_role_id, backup_role_id, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(discord_id) DO UPDATE SET primary_role_id = excluded.primary_role_id, backup_role_id = excluded.backup_role_id, updated_at = excluded.updated_at",
        discordId, primaryRoleId, backupRoleId, Date.now()
      );
      return Response.json({ ok: true, slots: { primaryRoleId, backupRoleId } });
    }

    if (url.pathname === "/sync-roster") {
      const nicknames = Array.isArray(body.nicknames) ? body.nicknames : [];
      const revision = String(body.revision || "");
      if (!/^[a-f0-9]{64}$/i.test(revision) || nicknames.length === 0 || nicknames.length > 50000) {
        return Response.json({ ok: false, error: "Invalid mapped nickname roster." }, { status: 400 });
      }
      const rows = new Map();
      for (const value of nicknames) {
        const nickname = String(value || "").trim();
        const key = this.nicknameKey(nickname);
        if (nickname.length < 2 || nickname.length > 30 || !key) continue;
        if (!rows.has(key)) rows.set(key, nickname);
      }
      if (!rows.size) return Response.json({ ok: false, error: "No usable mapped player nicknames." }, { status: 400 });
      const changed = this.ctx.storage.transactionSync(() => {
        const current = this.sql.exec("SELECT revision FROM roster_state WHERE id = 1").toArray()[0];
        if (current?.revision === revision) return false;
        for (const [key, nickname] of rows) this.sql.exec("INSERT OR IGNORE INTO mapped_nicknames (nickname_key, nickname) VALUES (?, ?)", key, nickname);
        this.sql.exec("INSERT INTO roster_state (id, revision, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, updated_at = excluded.updated_at", revision, Date.now());
        return true;
      });
      const nicknameCount = this.sql.exec("SELECT COUNT(*) AS total FROM mapped_nicknames").toArray()[0]?.total || 0;
      return Response.json({ ok: true, nicknameCount, changed, mode: "append-only" });
    }

    if (url.pathname === "/claim") {
      const nicknameInput = String(body.nickname || "").trim();
      const discordId = String(body.discordId || "").trim();
      const key = this.nicknameKey(nicknameInput);
      if (!key || !/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid nickname or Discord account." }, { status: 400 });
      try {
        const result = this.ctx.storage.transactionSync(() => {
          const mapped = this.sql.exec("SELECT nickname FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
          if (!mapped) return { ok: false, status: 404, error: "This nickname is not in the mapped NFSU2 player database. Use the exact name shown in the friend list." };
          const byNickname = this.sql.exec("SELECT discord_id FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
          if (byNickname && byNickname.discord_id !== discordId) return { ok: false, status: 409, error: "This mapped player nickname is already linked to another Discord account." };
          const byDiscord = this.sql.exec("SELECT nickname_key FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
          if (byDiscord && byDiscord.nickname_key !== key) this.sql.exec("DELETE FROM nickname_claims WHERE discord_id = ?", discordId);
          if (byNickname && byNickname.discord_id === discordId && byDiscord?.nickname_key === key) {
            return { ok: true, nickname: mapped.nickname, alreadyClaimed: true };
          }
          this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?) ON CONFLICT(nickname_key) DO UPDATE SET discord_id = excluded.discord_id, nickname = excluded.nickname, claimed_at = excluded.claimed_at", key, discordId, mapped.nickname, Date.now());
          return { ok: true, nickname: mapped.nickname, alreadyClaimed: Boolean(byNickname && byNickname.discord_id === discordId) };
        });
        return Response.json(result, { status: result.status || (result.ok ? 200 : 409) });
      } catch (error) {
        console.error("Nickname claim transaction failed:", error.message || error);
        return Response.json({ ok: false, error: "The mapped nickname claim could not be saved." }, { status: 500 });
      }
    }

    if (url.pathname === "/import-claims") {
      const claims = Array.isArray(body.claims) ? body.claims : [];
      if (claims.length > 20000) return Response.json({ ok: false, error: "Claim import batch is too large." }, { status: 413 });
      let imported = 0;
      let conflicts = 0;
      let skipped = 0;
      try {
        this.ctx.storage.transactionSync(() => {
          for (const claim of claims) {
            const nicknameInput = String(claim?.nickname || "").trim();
            const discordId = String(claim?.discordId || "").trim();
            const key = this.nicknameKey(nicknameInput);
            if (!key || !/^\d{17,20}$/.test(discordId)) { skipped++; continue; }
            const mapped = this.sql.exec("SELECT nickname FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
            if (!mapped) { skipped++; continue; }
            const byNickname = this.sql.exec("SELECT discord_id FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
            const byDiscord = this.sql.exec("SELECT nickname_key FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
            if ((byNickname && byNickname.discord_id !== discordId) || (byDiscord && byDiscord.nickname_key !== key)) { conflicts++; continue; }
            if (byNickname?.discord_id === discordId) continue;
            this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?)", key, discordId, mapped.nickname, Date.now());
            imported++;
          }
        });
      } catch (error) {
        console.error("Existing nickname claim import failed:", error.message || error);
        return Response.json({ ok: false, error: "Existing nickname claims could not be imported." }, { status: 500 });
      }
      return Response.json({ ok: true, imported, conflicts, skipped });
    }

    return new Response("Not found", { status: 404 });
  }
}
