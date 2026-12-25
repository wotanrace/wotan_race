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

const RACE_KEYWORDS = [
  "bayview",
  "rockport",
  "2027_league"
];

const CREW_REGEX = /^\[[A-Z0-9]{2,4}\]$/;
const GAMETAG_PREFIX = "GameTag: ";

function isCrewRoleName(value) {
  const name = String(value || "").trim();
  return CREW_REGEX.test(name) || name.toUpperCase() === "GOAT";
}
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
    CAR_KEYWORDS.some((kw) => r.name.toLowerCase().includes(kw))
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
    cars: carRoles.map((r) => r.name),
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

async function protectRegistrationRoleFromCarl(guildId, roleId, headers) {
  const [rolesRes, selfRes] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
    fetch("https://discord.com/api/v10/users/@me", { headers, cache: "no-store" })
  ]);
  if (!rolesRes.ok || !selfRes.ok) return { ok: false, reason: "Could not read role hierarchy." };

  const [roles, self] = await Promise.all([rolesRes.json(), selfRes.json()]);
  const carlRole = roles.find((role) => String(role.tags?.bot_id || "") === CARL_BOT_ID);
  if (!carlRole) return { ok: true };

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
  if (Number(targetRole.position) > Number(carlRole.position)) return { ok: true };
  if (workerTopPosition <= Number(carlRole.position)) {
    return { ok: false, reason: "Move the nationality_check bot role above Carl-bot in Server Settings > Roles." };
  }

  const moveRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
    method: "PATCH",
    headers,
    body: JSON.stringify([{ id: String(roleId), position: Number(carlRole.position) + 1 }])
  });
  if (!moveRes.ok) return { ok: false, reason: "Discord denied the role hierarchy update. Move the nationality_check bot role above Carl-bot." };

  const verifyRolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
  if (!verifyRolesRes.ok) return { ok: false, reason: "Could not verify the protected role position." };
  const verifyRoles = await verifyRolesRes.json();
  const protectedRole = verifyRoles.find((role) => String(role.id) === String(roleId));
  const updatedCarlRole = verifyRoles.find((role) => String(role.tags?.bot_id || "") === CARL_BOT_ID);
  if (!protectedRole || !updatedCarlRole || Number(protectedRole.position) <= Number(updatedCarlRole.position)) {
    return { ok: false, reason: "Discord did not place the registration role above Carl-bot." };
  }
  return { ok: true };
}

const APPS_SCRIPT_SYNC_URL = "https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec";
const resetPasswordCommandRegistration = new Map();
const registrationCheckCommandRegistration = new Map();

function registrationHmacSecret(env) {
  return String(env?.DISCORD_SYNC_HMAC_SECRET || env?.DISCORD_TOKEN || "").trim();
}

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
  const signature = await signRegistrationPayload(payloadRaw, registrationHmacSecret(env));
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

async function pushDriverProfileToSite(member, status, env) {
  if (!registrationHmacSecret(env)) {
    throw new Error("Missing DISCORD_SYNC_HMAC_SECRET Worker secret.");
  }
  const discordId = String(member?.user?.id || "").trim();
  const nickname = String(status?.nicknameDisplay || "").trim();
  if (!nickname || !discordId) {
    throw new Error("Missing nickname or Discord user ID.");
  }
  const payloadRaw = JSON.stringify({
    discordId,
    discord: member.user?.global_name || member.user?.username || "",
    nickname,
    nationality: status.nationality || "",
    car1: (status.cars && status.cars[0]) || "",
    car2: (status.cars && status.cars[1]) || ""
  });
  const signature = await signRegistrationPayload(payloadRaw, registrationHmacSecret(env));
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

async function syncDiscordDriverProfileToSite(guildId, userId, headers, env) {
  if (!guildId || !userId || !registrationHmacSecret(env)) return;
  const [rolesRes, memberRes] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
    fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" })
  ]);
  if (!rolesRes.ok || !memberRes.ok) return;
  const [allRoles, member] = await Promise.all([rolesRes.json(), memberRes.json()]);
  const status = evaluateMemberRegistration(member, allRoles);
  if (!status.nicknameDisplay || (!status.nationality && (!status.cars || status.cars.length === 0))) return;
  await pushDriverProfileToSite(member, status, env);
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
  const signature = await signRegistrationPayload(payloadRaw, registrationHmacSecret(env));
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

async function ensureResetPasswordCommandRegistered(appId, guildId, headers) {
  if (!appId || !guildId) return;
  const cacheKey = `${appId}:${guildId}`;
  if (resetPasswordCommandRegistration.get(cacheKey) > Date.now()) return;
  try {
    const url = `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`;
    const listRes = await fetch(url, { headers, cache: "no-store" });
    if (!listRes.ok) throw new Error(`Discord command list failed (${listRes.status}).`);
    const commands = await listRes.json();
    const command = {
      name: "reset_password",
      description: "Generate a one-time password reset code for a player",
      dm_permission: false,
      options: [{ type: 3, name: "nickname", description: "Exact player nickname", required: true }]
    };
    const existing = commands.find((item) => item.name === command.name);
    const saveRes = existing
      ? await fetch(`${url}/${existing.id}`, { method: "PATCH", headers, body: JSON.stringify(command) })
      : await fetch(url, { method: "POST", headers, body: JSON.stringify(command) });
    if (!saveRes.ok) throw new Error(`Discord command registration failed (${saveRes.status}).`);
    resetPasswordCommandRegistration.set(cacheKey, Date.now() + 6 * 60 * 60 * 1000);
  } catch (error) {
    console.error("/reset_password command registration failed:", error.message || error);
  }
}

async function ensureRegistrationCheckCommandsRegistered(appId, guildId, headers) {
  if (!appId || !guildId) return;
  const cacheKey = `${appId}:${guildId}`;
  if (registrationCheckCommandRegistration.get(cacheKey) > Date.now()) return;

  try {
    const guildUrl = `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`;
    const listRes = await fetch(guildUrl, { headers, cache: "no-store" });
    if (!listRes.ok) throw new Error(`Discord command list failed (${listRes.status}).`);
    const guildCommands = await listRes.json();
    const publicCommand = {
      name: "check_registration",
      description: "Show nickname, crew, nationality, and car",
      dm_permission: false,
      default_member_permissions: null
    };
    const existingPublic = guildCommands.find((item) => item.name === publicCommand.name);
    const publicRes = existingPublic
      ? await fetch(`${guildUrl}/${existingPublic.id}`, { method: "PATCH", headers, body: JSON.stringify(publicCommand) })
      : await fetch(guildUrl, { method: "POST", headers, body: JSON.stringify(publicCommand) });
    if (!publicRes.ok) throw new Error(`/${publicCommand.name} registration failed (${publicRes.status}).`);

    const fullDescription = "Show full GOAT registration status, including race and UTC";
    let fullCommandName = "check_goat";
    let fullCommandRes = null;
    for (const candidate of ["check_goat", "check_table_goat"]) {
      const existing = guildCommands.find((item) => item.name === candidate);
      if (existing && existing.description !== fullDescription) continue;
      fullCommandName = candidate;
      const command = {
        name: candidate,
        description: fullDescription,
        dm_permission: false,
        default_member_permissions: null
      };
      fullCommandRes = existing
        ? await fetch(`${guildUrl}/${existing.id}`, { method: "PATCH", headers, body: JSON.stringify(command) })
        : await fetch(guildUrl, { method: "POST", headers, body: JSON.stringify(command) });
      if (fullCommandRes.ok) break;
      if (candidate === "check_goat") continue;
      throw new Error(`/${candidate} registration failed (${fullCommandRes.status}).`);
    }
    if (!fullCommandRes?.ok) {
      throw new Error(`Could not register /${fullCommandName}; both command names are already in use.`);
    }

    const globalUrl = `https://discord.com/api/v10/applications/${appId}/commands`;
    const globalListRes = await fetch(globalUrl, { headers, cache: "no-store" });
    if (!globalListRes.ok) throw new Error(`Global Discord command list failed (${globalListRes.status}).`);
    const globalCommands = await globalListRes.json();
    const globalPublic = globalCommands.find((item) => item.name === publicCommand.name);
    const globalPublicRes = globalPublic
      ? await fetch(`${globalUrl}/${globalPublic.id}`, { method: "PATCH", headers, body: JSON.stringify(publicCommand) })
      : await fetch(globalUrl, { method: "POST", headers, body: JSON.stringify(publicCommand) });
    if (!globalPublicRes.ok) throw new Error(`Global /${publicCommand.name} update failed (${globalPublicRes.status}).`);
    const selectedGlobal = globalCommands.find((item) => item.name === fullCommandName);
    const globalFullCommand = {
      name: fullCommandName,
      description: fullDescription,
      dm_permission: false,
      default_member_permissions: null
    };
    const globalFullRes = selectedGlobal
      ? await fetch(`${globalUrl}/${selectedGlobal.id}`, { method: "PATCH", headers, body: JSON.stringify(globalFullCommand) })
      : await fetch(globalUrl, { method: "POST", headers, body: JSON.stringify(globalFullCommand) });
    if (!globalFullRes.ok) throw new Error(`Global /${fullCommandName} update failed (${globalFullRes.status}).`);
    registrationCheckCommandRegistration.set(cacheKey, Date.now() + 6 * 60 * 60 * 1000);
  } catch (error) {
    console.error("Registration check command registration failed:", error.message || error);
  }
}

async function memberHasLineupRole(guildId, memberRoleIds, headers) {
  if (!guildId || !memberRoleIds?.size) return false;
  const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
  if (!rolesRes.ok) return false;
  const roles = await rolesRes.json();
  return roles.some((role) => memberRoleIds.has(String(role.id)) && String(role.name || "").trim().toLowerCase() === "lineup");
}

async function requestPlayerPasswordResetCode(nickname, discordUserId, env) {
  const payloadRaw = JSON.stringify({
    action: "reset_password",
    nickname,
    discordUserId,
    issuedAt: Date.now(),
    nonce: crypto.randomUUID()
  });
  const signature = await signRegistrationPayload(payloadRaw, registrationHmacSecret(env));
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

function canRunAdminSync(member) {
  try {
    const permissions = BigInt(member?.permissions || "0");
    return (permissions & 8n) === 8n;
  } catch {
    return false;
  }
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
  for (const prof of Object.values(json.profiles)) {
    if (!prof || typeof prof !== "object") continue;
    const dId = String(prof.discordId || "").trim();
    if (/^\d{17,20}$/.test(dId) && !byDiscordId.has(dId)) byDiscordId.set(dId, prof);
    const dHandle = normalizeDiscordHandleKey(prof.discordHandle || "");
    if (dHandle && !byDiscordHandle.has(dHandle)) byDiscordHandle.set(dHandle, prof);
  }
  return { byDiscordId, byDiscordHandle, totalProfiles: Object.keys(json.profiles).length };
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
    const matchedCarRole = allRoles.find((r) => r.name.toLowerCase().includes(targetCar) || (CAR_KEYWORDS.some((kw) => targetCar.includes(kw) && r.name.toLowerCase().includes(kw))));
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

async function autoUpdateAllDiscordRolesFromSite(guildId, headers) {
  // Reserve headroom below Cloudflare Workers' 50-subrequest limit (4 fixed reads + 1 final webhook = 5)
  const budget = { left: 36 };
  const [allRoles, profileIndex] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchSiteDriverProfilesMap(),
  ]);
  const allMembers = [];
  let after = "";
  for (let page = 0; page < 10; page++) {
    const url = `https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${encodeURIComponent(after)}` : ""}`;
    const members = await fetchDiscordJson(url, headers);
    if (!Array.isArray(members) || members.length === 0) break;
    allMembers.push(...members);
    if (members.length < 1000) break;
    after = String(members[members.length - 1]?.user?.id || "");
    if (!after) break;
  }

  const flushRes = await flushLegacyPrefixedCountryRoles(guildId, allRoles, allMembers, headers, budget);
  let matchedCount = 0;
  let updatedCount = 0;
  let deferredMembers = 0;
  const updatedSample = [];
  for (const member of allMembers) {
    if (member.user?.bot) continue;
    const siteProf = findMatchingSiteProfile(member, profileIndex);
    if (!siteProf) continue;
    matchedCount++;
    if (budget.left <= 2) {
      deferredMembers++;
      continue;
    }
    const res = await applySiteProfileRolesToMember(guildId, member, siteProf, allRoles, headers, budget);
    if (res.updated) {
      updatedCount++;
      if (updatedSample.length < 10) updatedSample.push(`${siteProf.nickname} (${res.applied.join(", ")})`);
    }
  }
  return {
    membersScanned: allMembers.length,
    siteProfilesCount: profileIndex.totalProfiles,
    matchedCount,
    updatedCount,
    updatedSample,
    renamedCountryRoles: flushRes.renamedCount,
    deletedDuplicateCountryRoles: flushRes.mergedDeletedCount,
    remainingWork: flushRes.remainingLegacy + deferredMembers,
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

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "POST") return new Response("OK", { status: 200 });

    const { isValid, body } = await verifyDiscordRequest(request, env);
    if (!isValid) return new Response("Invalid signature", { status: 401 });

    // 1. Discord verification ping
    if (body.type === 1) {
      return Response.json({ type: 1 });
    }

    // 2. Country autocomplete
    if (body.type === 4) {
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
      const headers = {
        Authorization: `Bot ${env.DISCORD_TOKEN}`,
        "Content-Type": "application/json"
      };
      if (body.application_id && guildId && canRunAdminSync(body.member)) {
        ctx.waitUntil(Promise.all([
          ensureResetPasswordCommandRegistered(body.application_id, guildId, headers),
          ensureRegistrationCheckCommandsRegistered(body.application_id, guildId, headers)
        ]));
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
            const authorized = canRunAdminSync(body.member) || await memberHasLineupRole(guildId, memberRoleIds, headers);
            if (!authorized) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ This command is restricted to server administrators and members with the LineUp role.");
              return;
            }
            const result = await requestPlayerPasswordResetCode(nickname, userId, env);
            const expiry = new Date(result.expiresAt).toLocaleString("en-GB", { timeZone: "America/Sao_Paulo" });
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `🔐 One-time password reset code for **${result.nickname}**:\n\`${result.code}\`\nUse this exact code on the website within one hour (expires ${expiry} BRT).`
            );
          } catch (error) {
            console.error("/reset_password failed:", error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Could not generate the reset code. ${error.message || error}`);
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

        const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" });
        if (!rolesRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Error fetching server roles. Check bot permissions.", flags: 64 }
          });
        }
        const roles = await rolesRes.json();

        for (const existingRole of roles) {
          if (
            memberRoleIds.has(existingRole.id) &&
            COUNTRY_NAME_SET.has(countryNameFromRole(existingRole.name)) &&
            existingRole.name !== chosenCountry
          ) {
            await fetch(
              `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${existingRole.id}`,
              { method: "DELETE", headers }
            );
          }
        }

        let targetRole = roles.find((r) => r.name === chosenCountry);
        if (!targetRole) {
          const legacyRole = roles.find((r) => canonicalCountryName(r.name) === chosenCountry && isLegacyPrefixedCountryRole(r.name));
          if (legacyRole) {
            const renameRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, {
              method: "PATCH",
              headers,
              body: JSON.stringify({ name: chosenCountry })
            });
            if (renameRes.ok) {
              legacyRole.name = chosenCountry;
              targetRole = legacyRole;
            }
          }
        }
        if (!targetRole) {
          const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
            method: "POST",
            headers,
            body: JSON.stringify({ name: chosenCountry, mentionable: false })
          });
          if (!createRes.ok) {
            return Response.json({
              type: 4,
              data: { content: "Could not create role. Make sure the bot role is above member roles.", flags: 64 }
            });
          }
          targetRole = await createRes.json();
        }

        const roleProtection = await protectRegistrationRoleFromCarl(guildId, targetRole.id, headers);
        if (!roleProtection.ok) {
          return Response.json({
            type: 4,
            data: { content: `Could not protect the nationality role from the car role picker. ${roleProtection.reason}`, flags: 64 }
          });
        }

        const addRes = await fetch(
          `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${targetRole.id}`,
          { method: "PUT", headers }
        );

        if (!addRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Could not assign role. Check the bot's role hierarchy.", flags: 64 }
          });
        }

        if (!(await verifyMemberHasRole(guildId, userId, targetRole.id, headers))) {
          return Response.json({
            type: 4,
            data: { content: "Discord accepted the nationality role update, but the role is not visible on your member record yet. Run `/check_registration` again in a few seconds; if it persists, contact an admin.", flags: 64 }
          });
        }

        ctx.waitUntil(syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((err) => console.error("Profile sync err:", err)));
        return Response.json({
          type: 4,
          data: { content: `Nationality role **${chosenCountry}** assigned!`, flags: 64 }
        });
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
            isCrewRoleName(existingRole.name) &&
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
        const gameNick = (body.data.options?.[0]?.value || "").trim();

        if (gameNick.length < 2 || gameNick.length > 25) {
          return Response.json({
            type: 4,
            data: { content: "❌ GameTag must be between 2 and 25 characters.", flags: 64 }
          });
        }

        const tagRoleName = `${GAMETAG_PREFIX}${gameNick}`;
        const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers });
        if (!rolesRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Error reading server roles.", flags: 64 }
          });
        }
        const roles = await rolesRes.json();

        for (const existingRole of roles) {
          if (
            memberRoleIds.has(existingRole.id) &&
            existingRole.name.startsWith(GAMETAG_PREFIX) &&
            existingRole.name !== tagRoleName
          ) {
            await fetch(
              `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${existingRole.id}`,
              { method: "DELETE", headers }
            );
          }
        }

        let targetRole = roles.find((r) => r.name === tagRoleName);
        if (!targetRole) {
          const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
            method: "POST",
            headers,
            body: JSON.stringify({ name: tagRoleName, mentionable: false })
          });
          if (!createRes.ok) {
            return Response.json({
              type: 4,
              data: { content: "Could not create GameTag role. Check bot role hierarchy.", flags: 64 }
            });
          }
          targetRole = await createRes.json();
        }

        const roleProtection = await protectRegistrationRoleFromCarl(guildId, targetRole.id, headers);
        if (!roleProtection.ok) {
          return Response.json({
            type: 4,
            data: { content: `Could not protect the GameTag role from the car role picker. ${roleProtection.reason}`, flags: 64 }
          });
        }

        const addRes = await fetch(
          `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${targetRole.id}`,
          { method: "PUT", headers }
        );

        if (!addRes.ok) {
          return Response.json({
            type: 4,
            data: { content: "Could not assign GameTag role. Check bot role hierarchy.", flags: 64 }
          });
        }

        if (!(await verifyMemberHasRole(guildId, userId, targetRole.id, headers))) {
          return Response.json({
            type: 4,
            data: { content: "Discord accepted the GameTag role update, but the role is not visible on your member record yet. Run `/check_registration` again in a few seconds; if it persists, contact an admin.", flags: 64 }
          });
        }

        ctx.waitUntil(syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((err) => console.error("Profile sync err:", err)));
        return Response.json({
          type: 4,
          data: { content: `✅ In-game nickname registered: **${gameNick}**!`, flags: 64 }
        });
      }

      // =========================================================
      // COMMAND: /check_registration (Check individual registration)
      // =========================================================
      if (cmd === "check_registration" || cmd === "check_goat" || cmd === "check_table_goat") {
        if (!guildId || !body.application_id || !body.token || !userId) {
          return Response.json({ type: 4, data: { content: "Run this command inside the server.", flags: 64 } });
        }
        const includeRaceAndUtc = cmd !== "check_registration";
        const appId = body.application_id;
        const interactionToken = body.token;
        ctx.waitUntil((async () => {
          try {
            const [rolesRes, memberRes] = await Promise.all([
              fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" }),
              fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, { headers, cache: "no-store" })
            ]);
            if (!rolesRes.ok || !memberRes.ok) {
              throw new Error(!rolesRes.ok ? "Error reading server roles." : "Could not refresh your Discord roles.");
            }

            const allRoles = await rolesRes.json();
            const currentMember = await memberRes.json();
            const status = evaluateMemberRegistration(currentMember, allRoles);
            const statusLines = [
              `📋 **Registration Status — <@${userId}>**`,
              `• Nickname: ${status.nicknameDisplay || "❌ Missing"}`,
              `• Crew: ${status.crew !== "-" ? status.crew : "➖ None (Optional)"}`,
              `• Nationality: ${status.nationality || "❌ Missing"}`,
              `• Car: ${status.cars.length > 0 ? status.cars.join(", ") : "❌ Missing"}`
            ];
            if (includeRaceAndUtc) {
              statusLines.push(
                `• Race: ${status.races.length > 0 ? status.races.join(", ") : "❌ Missing"}`,
                `• UTC: ${status.utcs.length > 0 ? status.utcs.join(", ") : "❌ Missing"}`
              );
            }
            console.info("Registration status command completed", { command: cmd });
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, statusLines.join("\n"));
          } catch (error) {
            console.error(`/${cmd} failed:`, error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Registration check failed: ${error.message || error}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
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
            const res = await autoUpdateAllDiscordRolesFromSite(guildId, headers);
            const lines = [
              `✅ **Auto Role Update complete!**`,
              `• **Country role flush:** ${res.renamedCountryRoles} legacy role(s) renamed, ${res.deletedDuplicateCountryRoles} duplicate flag role(s) removed.`,
              `• **Members scanned:** ${res.membersScanned} · **Site profiles:** ${res.siteProfilesCount} · **Matched Discord users:** ${res.matchedCount} · **Updated:** ${res.updatedCount}`,
            ];
            if (res.updatedSample.length > 0) {
              lines.push(`• **Updated sample:** ${res.updatedSample.join(" | ")}`);
            }
            if (res.remainingWork > 0) {
              lines.push(`• ⏭️ **${res.remainingWork} item(s) remaining** (Cloudflare subrequest cap) — run \`/auto_update_roles\` once more to finish!`);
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
            const res = await autoUpdateAllDiscordRolesFromSite(guildId, headers);
            const lines = [
              `✅ **Auto Role Update complete!**`,
              `• **Country role flush:** ${res.renamedCountryRoles} legacy role(s) renamed, ${res.deletedDuplicateCountryRoles} duplicate flag role(s) removed.`,
              `• **Members scanned:** ${res.membersScanned} · **Site profiles:** ${res.siteProfilesCount} · **Matched Discord users:** ${res.matchedCount} · **Updated:** ${res.updatedCount}`,
            ];
            if (res.updatedSample.length > 0) {
              lines.push(`• **Updated sample:** ${res.updatedSample.join(" | ")}`);
            }
            if (res.remainingWork > 0) {
              lines.push(`• ⏭️ **${res.remainingWork} item(s) remaining** (Cloudflare subrequest cap) — run \`/auto_update_roles\` once more to finish!`);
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
  }
};

