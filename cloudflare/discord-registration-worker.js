const COUNTRIES = [
  "🇦🇫 Afghanistan", "🇦🇱 Albania", "🇩🇿 Algeria", "🇦🇩 Andorra", "🇦🇴 Angola",
  "🇦🇬 Antigua and Barbuda", "🇦🇷 Argentina", "🇦🇲 Armenia", "🇦🇺 Australia", "🇦🇹 Austria",
  "🇦🇿 Azerbaijan", "🇧🇸 Bahamas", "🇧🇭 Bahrain", "🇧🇩 Bangladesh", "🇧🇧 Barbados",
  "🇧🇾 Belarus", "🇧🇪 Belgium", "🇧🇿 Belize", "🇧🇯 Benin", "🇧🇹 Bhutan",
  "🇧🇴 Bolivia", "🇧🇦 Bosnia and Herzegovina", "🇧🇼 Botswana", "🇧🇷 Brazil", "🇧🇳 Brunei",
  "🇧🇬 Bulgaria", "🇧🇫 Burkina Faso", "🇧🇮 Burundi", "🇨🇻 Cabo Verde", "🇰🇭 Cambodia",
  "🇨🇲 Cameroon", "🇨🇦 Canada", "🇨🇫 Central African Republic", "🇹🇩 Chad", "🇨🇱 Chile",
  "🇨🇳 China", "🇨🇴 Colombia", "🇰🇲 Comoros", "🇨🇬 Congo", "🇨🇩 Congo (DRC)",
  "🇨🇷 Costa Rica", "🇨🇮 Côte d'Ivoire", "🇭🇷 Croatia", "🇨🇺 Cuba", "🇨🇾 Cyprus",
  "🇨🇿 Czechia", "🇩🇰 Denmark", "🇩🇯 Djibouti", "🇩🇲 Dominica", "🇩🇴 Dominican Republic",
  "🇪🇨 Ecuador", "🇪🇬 Egypt", "🇸🇻 El Salvador", "🇬🇶 Equatorial Guinea", "🇪🇷 Eritrea",
  "🇪🇪 Estonia", "🇸🇿 Eswatini", "🇪🇹 Ethiopia", "🇫🇯 Fiji", "🇫🇮 Finland",
  "🇫🇷 France", "🇬🇦 Gabon", "🇬🇲 Gambia", "🇬🇪 Georgia", "🇩🇪 Germany",
  "🇬🇭 Ghana", "🇬🇷 Greece", "🇬🇩 Grenada", "🇬🇹 Guatemala", "🇬🇳 Guinea",
  "🇬🇼 Guinea-Bissau", "🇬🇾 Guyana", "🇭🇹 Haiti", "🇭🇳 Honduras", "🇭🇺 Hungary",
  "🇮🇸 Iceland", "🇮🇳 India", "🇮🇩 Indonesia", "🇮🇷 Iran", "🇮🇶 Iraq",
  "🇮🇪 Ireland", "🇮🇱 Israel", "🇮🇹 Italy", "🇯🇲 Jamaica", "🇯🇵 Japan",
  "🇯🇴 Jordan", "🇰🇿 Kazakhstan", "🇰🇪 Kenya", "🇰🇮 Kiribati", "🇽🇰 Kosovo",
  "🇰🇼 Kuwait", "🇰🇬 Kyrgyzstan", "🇱🇦 Laos", "🇱🇻 Latvia", "🇱🇧 Lebanon",
  "🇱🇸 Lesotho", "🇱🇷 Liberia", "🇱🇾 Libya", "🇱🇮 Liechtenstein", "🇱🇹 Lithuania",
  "🇱🇺 Luxembourg", "🇲🇬 Madagascar", "🇲🇼 Malawi", "🇲🇾 Malaysia", "🇲🇻 Maldives",
  "🇲🇱 Mali", "🇲🇹 Malta", "🇲🇭 Marshall Islands", "🇲🇷 Mauritania", "🇲🇺 Mauritius",
  "🇲🇽 Mexico", "🇫🇲 Micronesia", "🇲🇩 Moldova", "🇲🇨 Monaco", "🇲🇳 Mongolia",
  "🇲🇪 Montenegro", "🇲🇦 Morocco", "🇲🇿 Mozambique", "🇲🇲 Myanmar", "🇳🇦 Namibia",
  "🇳🇷 Nauru", "🇳🇵 Nepal", "🇳🇱 Netherlands", "🇳🇿 New Zealand", "🇳🇮 Nicaragua",
  "🇳🇪 Niger", "🇳🇬 Nigeria", "🇰🇵 North Korea", "🇲🇰 North Macedonia", "🇳🇴 Norway",
  "🇴🇲 Oman", "🇵🇰 Pakistan", "🇵🇼 Palau", "🇵🇸 Palestine", "🇵🇦 Panama",
  "🇵🇬 Papua New Guinea", "🇵🇾 Paraguay", "🇵🇪 Peru", "🇵🇭 Philippines", "🇵🇱 Poland",
  "🇵🇹 Portugal", "🇶🇦 Qatar", "🇷🇴 Romania", "🇷🇺 Russia", "🇷🇼 Rwanda",
  "🇰🇳 Saint Kitts and Nevis", "🇱🇨 Saint Lucia", "🇻🇨 Saint Vincent and the Grenadines",
  "🇼🇸 Samoa", "🇸🇲 San Marino", "🇸🇹 Sao Tome and Principe", "🇸🇦 Saudi Arabia",
  "🇸🇳 Senegal", "🇷🇸 Serbia", "🇸🇨 Seychelles", "🇸🇱 Sierra Leone", "🇸🇬 Singapore",
  "🇸🇰 Slovakia", "🇸🇮 Slovenia", "🇸🇧 Solomon Islands", "🇸🇴 Somalia", "🇿🇦 South Africa",
  "🇰🇷 South Korea", "🇸🇸 South Sudan", "🇪🇸 Spain", "🇱🇰 Sri Lanka", "🇸🇩 Sudan",
  "🇸🇷 Suriname", "🇸🇪 Sweden", "🇨🇭 Switzerland", "🇸🇾 Syria", "🇹🇼 Taiwan",
  "🇹🇯 Tajikistan", "🇹🇿 Tanzania", "🇹🇭 Thailand", "🇹🇱 Timor-Leste", "🇹🇬 Togo",
  "🇹🇴 Tonga", "🇹🇹 Trinidad and Tobago", "🇹🇳 Tunisia", "🇹🇷 Turkey", "🇹🇲 Turkmenistan",
  "🇹🇻 Tuvalu", "🇺🇬 Uganda", "🇺🇦 Ukraine", "🇦🇪 United Arab Emirates", "🇬🇧 United Kingdom",
  "🇺🇸 United States", "🇺🇾 Uruguay", "🇺🇿 Uzbekistan", "🇻🇺 Vanuatu", "🇻🇦 Vatican City",
  "🇻🇪 Venezuela", "🇻🇳 Vietnam", "🇾🇪 Yemen", "🇿🇲 Zambia", "🇿🇼 Zimbabwe"
];

const COUNTRY_SET = new Set(COUNTRIES);
const COUNTRY_NAME_SET = new Set(COUNTRIES.map((country) => Array.from(country).slice(2).join("").trim().toLocaleLowerCase("en-US")));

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
  const normalized = normalizedRoleName(value);
  const name = normalized.match(/[\p{L}\p{M}][\p{L}\p{M}\s'().-]*$/u);
  return name ? name[0].trim() : normalized;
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

  const crewRole = userRoles.find((r) => CREW_REGEX.test(r.name));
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

async function pushDriverProfileToSite(member, status, env) {
  if (!env.DISCORD_SYNC_HMAC_SECRET) {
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

async function syncDiscordDriverProfileToSite(guildId, userId, headers, env) {
  if (!guildId || !userId || !env.DISCORD_SYNC_HMAC_SECRET) return;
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

function registrationListCell(value, width) {
  const clean = Array.from(String(value || "—").replace(/[\r\n|`]/g, " ").replace(/\s+/g, " ").trim());
  const clipped = clean.length > width ? clean.slice(0, Math.max(1, width - 1)).join("") + "…" : clean.join("");
  return clipped.padEnd(width, " ");
}

const REGISTRATION_COUNTRY_NAMES = new Set(
  COUNTRIES.map(country => Array.from(country).slice(2).join("").trim().toLowerCase())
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

      // =========================================================
      // COMMAND: /nacionalidade or /nationality
      // =========================================================
      if (cmd === "nacionalidade" || cmd === "nationality") {
        const chosenCountry = body.data.options?.[0]?.value;

        if (!COUNTRY_SET.has(chosenCountry)) {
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
            COUNTRY_SET.has(existingRole.name) &&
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

        const statusLines = [
          `📋 **Registration Status — <@${userId}>**`,
          `• **Nickname:** ${status.nicknameDisplay ? `\`${status.nicknameDisplay}\`` : "❌ *Missing*"}`,
          `• **Crew:** ${status.crew !== "-" ? `\`${status.crew}\`` : "➖ *None (Optional)*"}`,
          `• **Nationality:** ${status.nationality ? status.nationality : "❌ *Missing*"}`,
          `• **Car:** ${status.cars.length > 0 ? status.cars.join(", ") : "❌ *Missing*"}`,
          `• **Race:** ${status.races.length > 0 ? status.races.join(", ") : "❌ *Missing*"}`,
          `• **UTC:** ${status.utcs.length > 0 ? status.utcs.join(", ") : "❌ *Missing*"}`
        ];

        if (!status.nicknameDisplay || !status.nationality) {
          const relevantRoles = status.matchedRoleNames.filter((name) =>
            /gametag|nationality|country/i.test(name) || COUNTRY_NAME_SET.has(countryNameFromRole(name))
          );
          const roleSnapshot = relevantRoles.length > 0 ? relevantRoles.join(" | ") : "no GameTag/country role attached";
          statusLines.push(`\n🔎 **Role check:** Discord returned ${status.memberRoleCount} member roles. ${roleSnapshot}`);
        }

        const alerts = [];
        if (status.missing.length > 0) {
          alerts.push(
            `⚠️ **ALERT — Incomplete registration!** Missing: **${status.missing.join(", ")}** to complete your registration properly.`
          );
        }
        if (status.hasDuplicateUtcForRace) {
          alerts.push(
            `🚫 **TIME CONFLICT — Multiple UTCs for the same race!** You selected **${status.utcs.length} UTC roles** (${status.utcs.join(", ")}) for **${status.races.length} race(s)**. Please keep only **1 UTC per race**.`
          );
        }

        if (alerts.length > 0) {
          statusLines.push(`\n${alerts.join("\n")}`);
        } else {
          statusLines.push(`\n✅ **Registration complete!** All required fields are filled in.`);
        }

        ctx.waitUntil(syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((err) => console.error("Profile sync err:", err)));
        return Response.json({
          type: 4,
          data: {
            content: statusLines.join("\n"),
            flags: 64
          }
        });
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
            const [allRoles, currentMember] = await Promise.all([rolesRes.json(), memberRes.json()]);
            const status = evaluateMemberProfile(currentMember, allRoles);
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
  }
};
