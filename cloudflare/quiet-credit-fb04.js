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

const COUNTRY_CODES = {"Afghanistan":"AF","Albania":"AL","Algeria":"DZ","Andorra":"AD","Angola":"AO","Antigua and Barbuda":"AG","Argentina":"AR","Armenia":"AM","Australia":"AU","Austria":"AT","Azerbaijan":"AZ","Bahamas":"BS","Bahrain":"BH","Bangladesh":"BD","Barbados":"BB","Belarus":"BY","Belgium":"BE","Belize":"BZ","Benin":"BJ","Bhutan":"BT","Bolivia":"BO","Bosnia and Herzegovina":"BA","Botswana":"BW","Brazil":"BR","Brunei":"BN","Bulgaria":"BG","Burkina Faso":"BF","Burundi":"BI","Cabo Verde":"CV","Cambodia":"KH","Cameroon":"CM","Canada":"CA","Central African Republic":"CF","Chad":"TD","Chile":"CL","China":"CN","Colombia":"CO","Comoros":"KM","Congo":"CG","Congo (DRC)":"CD","Costa Rica":"CR","Côte d'Ivoire":"CI","Croatia":"HR","Cuba":"CU","Cyprus":"CY","Czechia":"CZ","Denmark":"DK","Djibouti":"DJ","Dominica":"DM","Dominican Republic":"DO","Ecuador":"EC","Egypt":"EG","El Salvador":"SV","Equatorial Guinea":"GQ","Eritrea":"ER","Estonia":"EE","Eswatini":"SZ","Ethiopia":"ET","Fiji":"FJ","Finland":"FI","France":"FR","Gabon":"GA","Gambia":"GM","Georgia":"GE","Germany":"DD","Ghana":"GH","Greece":"GR","Grenada":"GD","Guatemala":"GT","Guinea":"GN","Guinea-Bissau":"GW","Guyana":"GY","Haiti":"HT","Honduras":"HN","Hungary":"HU","Iceland":"IS","India":"IN","Indonesia":"ID","Iran":"IR","Iraq":"IQ","Ireland":"IE","Israel":"IL","Italy":"IT","Jamaica":"JM","Japan":"JP","Jordan":"JO","Kazakhstan":"KZ","Kenya":"KE","Kiribati":"KI","Kosovo":"XK","Kuwait":"KW","Kyrgyzstan":"KG","Laos":"LA","Latvia":"LV","Lebanon":"LB","Lesotho":"LS","Liberia":"LR","Libya":"LY","Liechtenstein":"LI","Lithuania":"LT","Luxembourg":"LU","Madagascar":"MG","Malawi":"MW","Malaysia":"MY","Maldives":"MV","Mali":"ML","Malta":"MT","Marshall Islands":"MH","Mauritania":"MR","Mauritius":"MU","Mexico":"MX","Micronesia":"FM","Moldova":"MD","Monaco":"MC","Mongolia":"MN","Montenegro":"ME","Morocco":"MA","Mozambique":"MZ","Myanmar":"MM","Namibia":"NA","Nauru":"NR","Nepal":"NP","Netherlands":"NL","New Zealand":"NZ","Nicaragua":"NI","Niger":"NE","Nigeria":"NG","North Korea":"KP","North Macedonia":"MK","Norway":"NO","Oman":"OM","Pakistan":"PK","Palau":"PW","Palestine":"PS","Panama":"PA","Papua New Guinea":"PG","Paraguay":"PY","Peru":"PE","Philippines":"PH","Poland":"PL","Portugal":"PT","Qatar":"QA","Romania":"RO","Russia":"RU","Rwanda":"RW","Saint Kitts and Nevis":"KN","Saint Lucia":"LC","Saint Vincent and the Grenadines":"VC","Samoa":"WS","San Marino":"SM","Sao Tome and Principe":"ST","Saudi Arabia":"SA","Senegal":"SN","Serbia":"RS","Seychelles":"SC","Sierra Leone":"SL","Singapore":"SG","Slovakia":"SK","Slovenia":"SI","Solomon Islands":"SB","Somalia":"SO","South Africa":"ZA","South Korea":"KR","South Sudan":"SS","Spain":"ES","Sri Lanka":"LK","Sudan":"SD","Suriname":"SR","Sweden":"SE","Switzerland":"CH","Syria":"SY","Taiwan":"TW","Tajikistan":"TJ","Tanzania":"TZ","Thailand":"TH","Timor-Leste":"TL","Togo":"TG","Tonga":"TO","Trinidad and Tobago":"TT","Tunisia":"TN","Turkey":"TR","Turkmenistan":"TM","Tuvalu":"TV","Uganda":"UG","Ukraine":"UA","United Arab Emirates":"AE","United Kingdom":"GB","United States":"US","Uruguay":"UY","Uzbekistan":"UZ","Vanuatu":"NH","Vatican City":"VA","Venezuela":"VE","Vietnam":"VN","Yemen":"YD","Zambia":"ZM","Zimbabwe":"RH"};
function countryFlag(country){const code=COUNTRY_CODES[country];if(!code)return "";return String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0)));}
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
  "volkswagen golf gti",
  // NFSU1 unique additions
  "acura integra type-r",
  "dodge neon",
  "honda s2000",
  "mitsubishi lancer es",
  "subaru impreza 2.5 rs",
  // NFS Most Wanted 2005 unique additions
  "aston martin db9",
  "audi a4 3.2 fsi quattro",
  "bmw m3 gtr",
  "cadillac cts",
  "chevrolet cobalt ss",
  "chevrolet corvette c6",
  "chevrolet corvette c6.r",
  "dodge viper srt-10",
  "fiat grande punto",
  "ford gt",
  "lamborghini gallardo",
  "lamborghini murcielago",
  "lotus elise",
  "mercedes-benz clk 500",
  "mercedes-benz sl 500",
  "mercedes-benz sl 65 amg",
  "mercedes-benz slr mclaren",
  "mitsubishi eclipse gt",
  "porsche 911 carrera s",
  "porsche 911 gt2",
  "porsche 911 turbo s",
  "porsche carrera gt",
  "porsche cayman s",
  "renault clio v6",
  "vauxhall monaro vxr"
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
  "volkswagen golf gti": "Golf GTI",
  "acura integra type-r": "Integra Type-R",
  "dodge neon": "Neon",
  "honda s2000": "S2000",
  "mitsubishi lancer es": "Lancer ES",
  "subaru impreza 2.5 rs": "Impreza 2.5 RS",
  "aston martin db9": "DB9",
  "audi a4 3.2 fsi quattro": "A4 3.2 FSI Quattro",
  "bmw m3 gtr": "M3 GTR",
  "cadillac cts": "CTS",
  "chevrolet cobalt ss": "Cobalt SS",
  "chevrolet corvette c6": "Corvette C6",
  "chevrolet corvette c6.r": "Corvette C6.R",
  "dodge viper srt-10": "Viper SRT-10",
  "fiat grande punto": "Grande Punto",
  "ford gt": "Ford GT",
  "lamborghini gallardo": "Gallardo",
  "lamborghini murcielago": "Murcielago",
  "lotus elise": "Elise",
  "mercedes-benz clk 500": "CLK 500",
  "mercedes-benz sl 500": "SL 500",
  "mercedes-benz sl 65 amg": "SL 65 AMG",
  "mercedes-benz slr mclaren": "SLR McLaren",
  "mitsubishi eclipse gt": "Eclipse GT",
  "porsche 911 carrera s": "911 Carrera S",
  "porsche 911 gt2": "911 GT2",
  "porsche 911 turbo s": "911 Turbo S",
  "porsche carrera gt": "Carrera GT",
  "porsche cayman s": "Cayman S",
  "renault clio v6": "Clio V6",
  "vauxhall monaro vxr": "Monaro VXR"
};

const SUV_CARS = new Set(["cadillac escalade", "hummer h2", "lincoln navigator", "ford focus zx3", "nissan sentra se-r spec-v", "pontiac gto"]);
const U2_MENU_CARS = CAR_KEYWORDS.slice(0, 31).filter((car) => !SUV_CARS.has(car));
// /car, /backup (and legacy /garage) accept ONLY these 25 NFSU2 docks cars.
// The NFSU (#_docks-nfsu) and MW (#_docks-mw) dropdowns keep their own lists
// via CAR_MENU_GROUPS + applyMemberCarSlot, which still validates all 61.
const U2_COMMAND_CAR_SET = new Set(U2_MENU_CARS);
const CAR_MENU_GROUPS = [
  { id: "u2a", game: "NFSU 2", label: "Choose your car", cars: U2_MENU_CARS.slice(0, 25) },
  { id: "u1", game: "NFSU", label: "Choose your car", cars: ["acura integra type-r", "acura rsx type-s", "dodge neon", "ford focus zx3", "honda civic si", "honda s2000", "hyundai tiburon gt", "mazda mx-5 miata", "mazda rx-7", "mitsubishi eclipse gsx", "mitsubishi lancer es", "nissan 350z", "nissan sentra se-r spec-v", "nissan skyline gt-r r34", "peugeot 206", "subaru impreza 2.5 rs", "toyota celica gt-s", "toyota supra", "volkswagen golf gti"] },
  { id: "mw", game: "MW", label: "Choose your car", cars: CAR_KEYWORDS.slice(36, 61) },
];
function carMenuRow(slot, group) {
  return {
    type: 1,
    components: [{
      type: 3,
      custom_id: `carsel:${slot}:${group.id}`,
      placeholder: group.label,
      min_values: 1,
      max_values: 1,
      options: group.cars.map((car) => ({ label: carModelName(car), value: car })),
    }],
  };
}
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

function reconcileNameKey(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Sporadic auto-link: site-registered drivers (source=WEBSITE) who are in the
// Discord server but have no discordId on their site profile get linked, so
// the verified seal and the Diamond license agree. Matching is by exact
// normalized nickname / discord handle / username / nick / GameTag role.
// A password reset only happens inside the server, so reset users are
// members by construction and get linked on the next sweep too.
async function verifiedDriversStub(env) {
  return env.NICKNAME_CLAIMS.get(env.NICKNAME_CLAIMS.idFromName("wotan-global-nickname-roster"));
}
async function addVerifiedDrivers(env, nicknames) {
  if (!env.NICKNAME_CLAIMS || !nicknames.length) return null;
  const res = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-add", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nicknames })
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ...(data || {}) };
}



// VERIFIED LEAVE/RETURN RULES (francisco, 2026-12-29):
// 1. Leaving the Discord server removes the site VERIFIED seal.
// 2. Returning does NOT restore it (and does not keep restored roles):
//    every assignable role is cut back to Foreigner, and the seal only
//    comes back after a complete registration done after that clean
//    state was observed. Discord sends no HTTP webhook for member
//    leave/join to this Worker; the 1-minute cron sweep is the detector
//    (absence or a changed joined_at), which also catches leave+return
//    between scans and roles re-applied by restore bots afterwards.
function verifiedPresenceKey(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function verifiedPresenceTransition(state, members, verifiedNicknames, excludedIds, now) {
  const excluded = new Set((excludedIds || []).map(String));
  const next = {
    initializedAt: Number(state?.initializedAt || 0),
    lastSyncAt: now,
    presence: { ...(state?.presence || {}) },
    holds: { ...(state?.holds || {}) }
  };
  const out = { departed: [], rejoined: [], pendingResetIds: [], cleared: [], seededDeparted: [], removeVerified: [] };
  const removeKeys = new Set();
  const addRemove = (nickname) => {
    const k = verifiedPresenceKey(nickname);
    if (nickname && k && !removeKeys.has(k)) { removeKeys.add(k); out.removeVerified.push(nickname); }
  };
  const present = new Map();
  for (const m of members || []) {
    const id = String(m?.discordId || "");
    if (/^\d{17,20}$/.test(id)) present.set(id, m);
  }
  const memberKeys = (m) => [m.nickname, m.nick, m.username, m.globalName].map(verifiedPresenceKey).filter(Boolean);
  if (!next.initializedAt) {
    next.initializedAt = now;
    next.presence = {};
    for (const [id, m] of present) {
      next.presence[id] = { joinedAt: m.joinedAt || null, nickname: m.nickname || null, nicknameKey: verifiedPresenceKey(m.nickname) };
    }
    const presentKeys = new Set();
    for (const m of present.values()) for (const k of memberKeys(m)) presentKeys.add(k);
    for (const nick of verifiedNicknames || []) {
      const k = verifiedPresenceKey(nick);
      if (!k || presentKeys.has(k)) continue;
      next.holds["nick:" + k] = { discordId: null, nicknameKey: k, nickname: nick, state: "departed", joinedAt: null, detectedAt: now, cleanedAt: 0, sawPartial: false, seeded: true };
      out.seededDeparted.push(nick);
      addRemove(nick);
    }
    out.state = next;
    return out;
  }
  for (const [id, prev] of Object.entries(next.presence)) {
    if (present.has(id) || excluded.has(id)) continue;
    const existing = next.holds[id];
    next.holds[id] = {
      discordId: id,
      nicknameKey: existing?.nicknameKey || prev.nicknameKey || "",
      nickname: existing?.nickname || prev.nickname || null,
      state: "departed", joinedAt: prev.joinedAt || null, detectedAt: now, cleanedAt: 0, sawPartial: false, seeded: false
    };
    out.departed.push(id);
    addRemove(next.holds[id].nickname);
    delete next.presence[id];
  }
  for (const [id, m] of present) {
    const prev = next.presence[id];
    let hold = next.holds[id] || null;
    let holdKey = id;
    if (!hold) {
      for (const k of memberKeys(m)) {
        if (next.holds["nick:" + k]) { hold = next.holds["nick:" + k]; holdKey = "nick:" + k; break; }
      }
    }
    const rejoinedByJoin = Boolean(prev && prev.joinedAt && m.joinedAt && prev.joinedAt !== m.joinedAt);
    if (!excluded.has(id) && !m.bot) {
      if (hold && hold.state === "departed") {
        const joinedMs = Date.parse(m.joinedAt || "");
        if (hold.seeded && joinedMs && joinedMs < next.initializedAt) {
          delete next.holds[holdKey];
          hold = null;
        } else {
          if (holdKey !== id) delete next.holds[holdKey];
          hold = { ...hold, discordId: id, nickname: m.nickname || hold.nickname, nicknameKey: verifiedPresenceKey(m.nickname || hold.nickname), state: "reset_pending", joinedAt: m.joinedAt || null, detectedAt: now, cleanedAt: 0, sawPartial: false, seeded: false };
          next.holds[id] = hold;
          out.rejoined.push(id);
        }
      } else if (rejoinedByJoin && (!hold || hold.state !== "reset_pending")) {
        hold = { discordId: id, nicknameKey: verifiedPresenceKey(m.nickname || hold?.nickname || prev?.nickname), nickname: m.nickname || hold?.nickname || prev?.nickname || null, state: "reset_pending", joinedAt: m.joinedAt || null, detectedAt: now, cleanedAt: 0, sawPartial: false, seeded: false };
        next.holds[id] = hold;
        out.rejoined.push(id);
      }
      if (hold) {
        if (m.nickname && !hold.nickname) { hold.nickname = m.nickname; hold.nicknameKey = verifiedPresenceKey(m.nickname); }
        if (hold.state === "reset_pending") {
          if (m.clean) { hold.state = "cleaned"; hold.cleanedAt = now; hold.sawPartial = false; }
          else out.pendingResetIds.push(id);
        } else if (hold.state === "cleaned") {
          if (m.isComplete) {
            const claimAfterClean = Number(m.claimedAt || 0) > Number(hold.cleanedAt || 0);
            if (claimAfterClean || hold.sawPartial) {
              delete next.holds[id];
              out.cleared.push(id);
              hold = null;
            } else {
              hold.state = "reset_pending"; hold.detectedAt = now; hold.cleanedAt = 0; hold.sawPartial = false;
              out.pendingResetIds.push(id);
            }
          } else if (m.hasRegistrationRole) {
            hold.sawPartial = true;
          }
        }
        if (hold) addRemove(hold.nickname);
      }
    }
    next.presence[id] = { joinedAt: m.joinedAt || null, nickname: m.nickname || prev?.nickname || null, nicknameKey: verifiedPresenceKey(m.nickname || prev?.nickname) };
  }
  out.state = next;
  return out;
}
async function verifiedHoldCheck(env, discordId, nickname) {
  if (!env.NICKNAME_CLAIMS) return { held: false };
  const res = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-hold-check", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discordId: String(discordId || ""), nickname: String(nickname || "") })
  });
  const data = await res.json().catch(() => null);
  return data && data.ok ? data : { held: false };
}
async function syncVerifiedPresence(env, members, excludedIds) {
  if (!env.NICKNAME_CLAIMS) return null;
  const res = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-presence-sync", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ members, excludedIds })
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Verified presence sync failed (${res.status}).`);
  return data;
}

async function promoteForeigners(env, candidates) {
  const guildId = "1568238397317718148";
  const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
  const roles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
  const ensureRole = async (name, color) => {
    let role = roles.find((r) => r.name === name);
    if (!role) {
      const created = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
        method: "POST", headers,
        body: JSON.stringify({ name, permissions: "0", mentionable: false, ...(color ? { color } : {}) })
      });
      if (!created.ok) throw new Error(`create role ${name} ${created.status}`);
      role = await created.json(); roles.push(role);
    }
    return role;
  };
  const results = [];
  for (const c of candidates.slice(0, 30)) {
    try {
      const country = canonicalCountryName(c.nationality || "") || c.nationality;
      const carKey = resolveCarKey(c.car || "");
      const carName = carKey ? carModelName(carKey) : c.car;
      const wanted = c.foreignerOnly
        ? [await ensureRole("Foreigner")]
        : [
            await ensureRole(`${GAMETAG_PREFIX}${c.nickname}`),
            await ensureRole(country),
            await ensureRole(carName, PRIMARY_CAR_ROLE_COLOR),
            await ensureRole(VISA_PASS_ROLE_NAME),
            await ensureRole(RACER_ROLE_NAME)
          ];
      const member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${c.discordId}`, headers);
      const have = new Set((member.roles || []).map(String));
      const added = [];
      for (const role of wanted) {
        if (have.has(String(role.id))) continue;
        const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${c.discordId}/roles/${role.id}`, { method: "PUT", headers });
        if (!res.ok) throw new Error(`add ${role.name} ${res.status}`);
        added.push(role.name);
      }
      const foreigner = roles.find((r) => r.name === "Foreigner");
      if (!c.foreignerOnly && foreigner && have.has(String(foreigner.id))) {
        await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${c.discordId}/roles/${foreigner.id}`, { method: "DELETE", headers });
      }
      results.push({ nickname: c.nickname, ok: true, added });
    } catch (error) {
      results.push({ nickname: c.nickname, ok: false, error: String(error.message || error) });
    }
  }
  return { results };
}

async function reconcileSiteDiscordLinks(env) {
  if (!env.DISCORD_TOKEN || !env.DISCORD_SYNC_HMAC_SECRET) return { linked: [], skipped: "not configured" };
  const guildId = "1568238397317718148";
  const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
  const [roles, profilesRes] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetch(`${APPS_SCRIPT_SYNC_URL}?action=driverProfiles&_=${Date.now()}`, { redirect: "follow" })
  ]);
  const profilesData = await profilesRes.json().catch(() => ({}));
  const rawProfiles = profilesData.profiles || {};
  const profiles = Array.isArray(rawProfiles) ? rawProfiles : Object.values(rawProfiles);
  const members = [];
  let after = "";
  for (let page = 0; page < 10; page++) {
    const batch = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${after}` : ""}`, headers);
    if (!Array.isArray(batch) || batch.length === 0) break;
    members.push(...batch.filter((m) => !m.user?.bot));
    after = batch[batch.length - 1]?.user?.id || "";
    if (batch.length < 1000) break;
  }
  const roleNameById = new Map((roles || []).map((r) => [String(r.id), r.name]));
  const memberByKey = new Map();
  for (const member of members) {
    const keys = [member.user?.username, member.user?.global_name, member.nick];
    for (const roleId of member.roles || []) {
      const tag = gameTagFromRoleName(roleNameById.get(String(roleId)) || "");
      if (tag) keys.push(tag);
    }
    for (const key of keys) {
      const k = reconcileNameKey(key);
      if (k && !memberByKey.has(k)) memberByKey.set(k, member);
    }
  }
  const linked = [];
  const failed = [];
  const memberIds = new Set(members.map((m) => String(m.user?.id || "")));
  const verified = [];
  for (const profile of profiles) {
    // Verified rule: registered on the site (claimed profile) AND a member
    // of the Discord server. Source does not matter: registering through
    // Discord counts the same as registering through the site form.
    if (!profile.claimed) continue;
    const member = (profile.discordId && memberIds.has(String(profile.discordId)))
      ? true
      : memberByKey.get(reconcileNameKey(profile.nickname))
        || (profile.discordHandle ? memberByKey.get(reconcileNameKey(profile.discordHandle)) : null);
    if (member) verified.push(profile.nickname);
  }
  if (verified.length) await addVerifiedDrivers(env, verified).catch((e) => console.error("Verified list add failed:", e.message || e));
  for (const profile of profiles) {
    if (String(profile.source || "").toUpperCase() !== "WEBSITE") continue;
    if (String(profile.discordId || "").trim()) continue;
    const member = memberByKey.get(reconcileNameKey(profile.nickname))
      || (profile.discordHandle ? memberByKey.get(reconcileNameKey(profile.discordHandle)) : null);
    if (!member) continue;
    try {
      await pushDriverProfileToSite(member, {
        nicknameDisplay: profile.nickname,
        nationality: profile.nationality || "",
        cars: [profile.car, profile.backupCar].filter(Boolean)
      }, env, false);
      linked.push(profile.nickname);
    } catch (error) {
      failed.push({ nickname: profile.nickname, error: String(error.message || error) });
    }
  }
  if (linked.length) await addVerifiedDrivers(env, linked).catch((e) => console.error("Verified list add failed:", e.message || e));
  if (linked.length || failed.length) console.log("Site x Discord reconcile", { linked, failed });
  return { linked, failed, verified: verified.length, members: members.length, profiles: profiles.length };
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

async function registerPlayerStatusCommands(appId, guildId, headers, force = false) {
  const cacheKey = `${appId}:${guildId}`;
  if (!force && playerStatusCommandsRegistration.get(cacheKey) > Date.now()) return null;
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
  const commandSpecMatches = (existing, desired) => {
    if (!existing) return false;
    if (String(existing.description || "") !== String(desired.description || "")) return false;
    const exPerm = existing.default_member_permissions == null ? null : String(existing.default_member_permissions);
    const dsPerm = desired.default_member_permissions == null ? null : String(desired.default_member_permissions);
    if (exPerm !== dsPerm) return false;
    const exOpts = Array.isArray(existing.options) ? existing.options : [];
    const dsOpts = Array.isArray(desired.options) ? desired.options : [];
    if (exOpts.length !== dsOpts.length) return false;
    for (let i = 0; i < dsOpts.length; i++) {
      const a = exOpts[i] || {};
      const b = dsOpts[i] || {};
      if (a.type !== b.type || a.name !== b.name || a.description !== b.description || Boolean(a.required) !== Boolean(b.required) || Boolean(a.autocomplete) !== Boolean(b.autocomplete)) {
        return false;
      }
    }
    return true;
  };
  const upsertCommand = async (baseUrl, availableCommands, spec) => {
    const command = { dm_permission: false, default_member_permissions: null, options: [], ...spec };
    const existing = availableCommands.find((item) => item.name === command.name);
    if (existing && commandSpecMatches(existing, command)) return existing;
    // Discord PATCH ignores options:[] / default_member_permissions:null,
    // so a command that must LOSE its options or admin-only permission
    // (old admin /reset_password nickname) is deleted and recreated clean.
    let recreate = false;
    if (existing && !(command.options?.length) && (existing.options?.length || existing.default_member_permissions != null)) {
      const del = await fetch(`${baseUrl}/${existing.id}`, { method: "DELETE", headers });
      recreate = del.ok;
    }
    const targetUrl = existing && !recreate ? `${baseUrl}/${existing.id}` : baseUrl;
    const method = existing && !recreate ? "PATCH" : "POST";
    let result = await fetch(targetUrl, { method, headers, body: JSON.stringify(command) });
    if (result.status === 429) {
      const retryData = await result.json().catch(() => ({}));
      const waitMs = Math.min(8000, Math.ceil((Number(retryData?.retry_after) || 1.5) * 1000) + 150);
      await new Promise((r) => setTimeout(r, waitMs));
      result = await fetch(targetUrl, { method, headers, body: JSON.stringify(command) });
    }
    if (!result.ok) throw new Error(`/${command.name} registration failed (${result.status}).`);
    return await result.json().catch(() => existing || command);
  };
  const guildFullCheckName = selectFullCheckName(commands);
  const specs = [
    { name: "nickname", description: "Register your exact mapped NFSU2 player nickname", options: [{ type: 3, name: "nickname", description: "Your exact in-game nickname", required: true }] },
    { name: "gametag", description: "Register your exact mapped NFSU2 player nickname", options: [{ type: 3, name: "nickname", description: "Your exact in-game nickname", required: true }] },
    { name: "country", description: "Select your country", options: [{ type: 3, name: "country", description: "Start typing and pick your country from the list", required: true, autocomplete: true }] },
    { name: "check_registration", description: "Show nickname, crew, nationality, and car" },
    { name: guildFullCheckName, description: fullCheckDescription },
    { name: "reset_password", description: "Generate your own password reset token (#_reset_password only, 1 per week)" },
    { name: "spotify", description: "Set your Spotify track on your site profile (#_spotify only, 1 per week)", options: [{ type: 3, name: "link", description: "Paste your Spotify track link (open.spotify.com/track/...)", required: true }] },
    { name: "format", description: "Format copied player profile rows for Discord", options: [{ type: 3, name: "profile_text", description: "Paste the copied player rows", required: true }] },
    { name: "set_profile", description: "Apply formatted GameTag, country, car, and crew to a player", options: [{ type: 3, name: "profile", description: "Output from /format", required: true }] },
    { name: "car", description: "Set your main car model (NFSU 2 only)", options: [{ type: 3, name: "model", description: "Model only, e.g. 350Z or Skyline GT-R R34", required: true, autocomplete: true }] },
    { name: "backup", description: "Set your backup car model (NFSU 2 only)", options: [{ type: 3, name: "model", description: "Model only, e.g. 350Z or Skyline GT-R R34", required: true, autocomplete: true }] },
    { name: "main_car", description: "Upload your MAIN car .nfsbuild.json (7-day cooldown)", options: [{ type: 11, name: "file", description: "Exported .nfsbuild.json file (max 64 KB)", required: true }] },
    { name: "backup_car", description: "Upload your BACKUP car .nfsbuild.json (7-day cooldown)", options: [{ type: 11, name: "file", description: "Exported .nfsbuild.json file (max 64 KB)", required: true }] },
    { name: "garage", description: "Legacy car selector; use /car or /backup", options: [{ type: 3, name: "car", description: "Your main car model in NFS Underground 2", required: true, autocomplete: true }] }
  ];
  const synced = [];
  for (const spec of specs) {
    const res = await upsertCommand(url, commands, spec);
    synced.push({ name: res?.name || spec.name, id: res?.id || "" });
  }
  // Single reset command only: remove the old duplicate everywhere.
  for (const stale of commands.filter((item) => item.name === "reset_my_password")) {
    const del = await fetch(`${url}/${stale.id}`, { method: "DELETE", headers });
    synced.push({ name: `deleted:${stale.name}`, id: stale.id, status: del.status });
  }

  // Keep the two public status commands available globally, matching the legacy
  // worker behavior while keeping this worker as their only implementation.
  const globalUrl = `https://discord.com/api/v10/applications/${appId}/commands`;
  const globalListRes = await fetch(globalUrl, { headers, cache: "no-store" });
  if (!globalListRes.ok) throw new Error(`Global Discord command list failed (${globalListRes.status}).`);
  const globalCommands = await globalListRes.json();
  const globalFullCheckName = selectFullCheckName(globalCommands);
  for (const stale of globalCommands.filter((item) => ["reset_my_password", "reset_password"].includes(item.name))) {
    await fetch(`${globalUrl}/${stale.id}`, { method: "DELETE", headers }).catch(() => {});
  }
  await upsertCommand(globalUrl, globalCommands, {
    name: "check_registration",
    description: "Show nickname, crew, nationality, and car"
  });
  await upsertCommand(globalUrl, globalCommands, {
    name: globalFullCheckName,
    description: fullCheckDescription
  });
  playerStatusCommandsRegistration.set(cacheKey, Date.now() + 6 * 60 * 60 * 1000);
  return synced;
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

function isResetPasswordChannelName(name) {
  return isNamedChannelName(name, "reset_password");
}

function isNamedChannelName(name, target) {
  const clean = String(name || "").trim().toLowerCase();
  if (!clean) return false;
  if (clean === target) return true;
  const stripped = clean.replace(/^[^\p{L}\p{N}]+/gu, "");
  return stripped === target;
}

function isSpotifyChannelName(name) {
  return isNamedChannelName(name, "spotify");
}

function canonicalSpotifyTrackUrl(input) {
  const match = String(input || "").trim().match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{10,64})(?:\?[^\s]*)?$/i);
  return match ? `https://open.spotify.com/track/${match[1]}` : "";
}

// ROLLING COUNTER (owner order 2026-12-30): each command channel keeps ONE
// bot message, edited in place on every successful use, showing the last 5
// racers and the all-time total (never resets). This replaces the old
// new-audit-message-per-use posts in /spotify and /reset_password. State
// lives in the NicknameClaims Durable Object (table rolling_counters), so
// increments are serialized inside the DO. Only successful uses count:
// errors, bots, wrong channel, Spotify cooldown, identical track and
// refused resets never reach recordRollingCounter.
const ROLLING_COUNTERS = {
  spotify: {
    channelId: "1587994997381136457",
    title: "🎧 **SPOTIFY // PROFILE TRACK UPDATES**",
    totalLabel: "successful track changes",
    command: "/spotify",
    emptyLine: "- No successful track changes yet. Be the first!",
    footer: "Only successful track changes count. Cooldown and identical-track submissions do not move this counter.",
  },
  reset_password: {
    channelId: "1585876636346093568",
    title: "🔑 **PASSWORD RESET // TOKENS GENERATED**",
    totalLabel: "reset tokens generated",
    command: "/reset_password",
    emptyLine: "- No reset tokens generated yet.",
    footer: "Only successfully generated tokens count. Your token is only visible to you and is never posted here.",
  },
};

function rollingEscapeNickname(value) {
  return String(value || "").replace(/[<>()`\\*_~|]/g, "").trim().slice(0, 60) || "unknown";
}

function formatRollingCounter(key, state) {
  const cfg = ROLLING_COUNTERS[key];
  const total = Math.max(0, Number(state?.total || 0));
  const recent = Array.isArray(state?.recent) ? state.recent.slice(0, 5) : [];
  const lines = [
    cfg.title,
    `## 🏆 TOTAL: **${total}** ${cfg.totalLabel}`,
    "",
    `**Last 5 racers who used ${cfg.command}:**`,
  ];
  if (!recent.length) lines.push(cfg.emptyLine);
  recent.forEach((entry, index) => {
    const atMs = Number(entry?.atMs || 0);
    const when = atMs > 0 ? ` - <t:${Math.floor(atMs / 1000)}:R>` : "";
    lines.push(`${index + 1}. **${rollingEscapeNickname(entry.nickname)}**${when}`);
  });
  lines.push("", cfg.footer);
  return lines.join("\n");
}

async function rollingCounterDo(env, path, body) {
  const stub = env.NICKNAME_CLAIMS.get(env.NICKNAME_CLAIMS.idFromName("wotan-global-nickname-roster"));
  const res = await stub.fetch(`https://nickname-db${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Rolling counter DO failed (${res.status}).`);
  return data;
}

// Edit the rolling message in place; recreate it (and store the new id)
// only if it is gone. Re-reads state after each edit so a concurrent use
// never leaves an older total on screen.
async function publishRollingCounter(env, headers, key, state) {
  const cfg = ROLLING_COUNTERS[key];
  let current = state;
  let result = { ok: false, status: null, messageId: current?.messageId || null, created: false };
  for (let attempt = 0; attempt < 3; attempt++) {
    const channelId = String(current?.channelId || cfg.channelId);
    const content = formatRollingCounter(key, current);
    if (current?.messageId) {
      const editRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${current.messageId}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ content, allowed_mentions: { parse: [], users: [], roles: [] } }),
      });
      result = { ok: editRes.ok, status: editRes.status, messageId: String(current.messageId), created: false };
      if (!editRes.ok && editRes.status !== 404) return result;
      if (editRes.ok) {
        const fresh = await rollingCounterDo(env, "/rolling-get", { key }).catch(() => null);
        if (fresh?.state && Number(fresh.state.total || 0) > Number(current.total || 0)) {
          current = fresh.state;
          continue;
        }
        return result;
      }
      // 404: rolling message was deleted; fall through and recreate it.
    }
    const postRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ content, allowed_mentions: { parse: [], users: [], roles: [] } }),
    });
    const postData = await postRes.json().catch(() => ({}));
    result = { ok: postRes.ok, status: postRes.status, messageId: postData?.id ? String(postData.id) : null, created: postRes.ok };
    if (!postRes.ok || !result.messageId) return result;
    const saved = await rollingCounterDo(env, "/rolling-set-message", { key, channelId, messageId: result.messageId });
    current = saved.state;
    const fresh = await rollingCounterDo(env, "/rolling-get", { key }).catch(() => null);
    if (fresh?.state && Number(fresh.state.total || 0) > Number(current.total || 0)) {
      current = fresh.state;
      continue;
    }
    return result;
  }
  return result;
}

// Called ONLY after a command fully succeeded. Never throws into the
// handler: the player already got their ephemeral answer.
async function recordRollingCounter(env, headers, key, channelId, userId, nickname) {
  try {
    const cfg = ROLLING_COUNTERS[key];
    if (!cfg || !env.NICKNAME_CLAIMS) return;
    if (String(channelId || "") !== cfg.channelId) {
      console.error(`Rolling counter ${key} skipped: unexpected channel ${channelId}`);
      return;
    }
    const data = await rollingCounterDo(env, "/rolling-record", {
      key, channelId: cfg.channelId, userId: String(userId || ""), nickname: String(nickname || ""),
    });
    const published = await publishRollingCounter(env, headers, key, data.state);
    if (!published.ok) console.error(`Rolling counter ${key} publish HTTP:`, published.status);
  } catch (error) {
    console.error(`Rolling counter ${key} failed:`, error.message || error);
  }
}

async function resolveChannelInfo(channelId, bodyChannel, headers) {
  const fromPayloadName = String(bodyChannel?.name || "").trim();
  const fromPayloadType = bodyChannel?.type !== undefined ? Number(bodyChannel.type) : null;
  if (fromPayloadName && fromPayloadType !== null && Number.isFinite(fromPayloadType)) {
    return { name: fromPayloadName, type: fromPayloadType };
  }
  if (!channelId) return { name: fromPayloadName, type: fromPayloadType };
  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}`, { headers, cache: "no-store" });
  if (!response.ok) return { name: fromPayloadName, type: fromPayloadType };
  const channel = await response.json().catch(() => null);
  return {
    name: String(channel?.name || fromPayloadName || "").trim(),
    type: channel?.type !== undefined ? Number(channel.type) : fromPayloadType
  };
}

async function alertDoombot(guildId, headers, { title, nickname, attemptUserId, primaryUserId, action, result, extraLines = [] }) {
  try {
    const [channels, guild] = await Promise.all([
      fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers),
      fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}`, headers).catch(() => null),
    ]);
    const channel = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot_warns"))
      || (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot"));
    if (!channel) { console.error("DOOMBOT_WARNS channel not found"); return false; }
    const ownerId = String(guild?.owner_id || "").trim();
    const pingIds = [...new Set([ownerId, attemptUserId, primaryUserId].map((id) => String(id || "").trim()).filter((id) => /^\d{17,20}$/.test(id)))];
    const lines = [
      `🚨 **DOOMBOT ALERT — ${title}**`,
      pingIds.map((id) => `<@${id}>`).join(" "),
      `1. **Nickname / GameTag:** **${nickname}**`,
      primaryUserId
        ? `2. **First registered account (only one allowed to reset):** <@${primaryUserId}> (\`${primaryUserId}\`)`
        : `2. **First registered account:** none / reserved`,
      `3. **Account in this case:** <@${attemptUserId}> (\`${attemptUserId}\`)`,
      `4. **Action:** ${action}`,
      `5. **Result:** ${result}`,
      ...extraLines.map((line, i) => `${6 + i}. ${line}`),
      `**Moderation:** identity dispute — possible false identity / hacker attack in progress. Review the reason before releasing anything.`,
      `Time: <t:${Math.floor(Date.now() / 1000)}:F>`,
    ];
    const res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, {
      method: "POST", headers,
      body: JSON.stringify({ content: lines.join("\n").slice(0, 1900), allowed_mentions: { users: pingIds } }),
    });
    if (!res.ok) console.error("DOOMBOT alert post HTTP:", res.status);
    return res.ok;
  } catch (error) {
    console.error("DOOMBOT alert failed:", error.message || error);
    return false;
  }
}

async function alertNicknameConflict(guildId, userId, claim, headers, action, testTag = "") {
  return alertDoombot(guildId, headers, {
    title: `Identity dispute / possible account takeover${testTag ? " " + testTag : ""}`,
    nickname: claim.nickname || "unknown",
    attemptUserId: userId,
    primaryUserId: claim.primaryDiscordId || null,
    action: testTag ? `${testTag} — ${action}` : action,
    result: "BLOCKED — no GameTag assigned by this attempt and no password reset token generated.",
    extraLines: testTag ? [`${testTag} — moderation test requested by Wotan_Race; not a real dispute.`] : [],
  });
}

async function alertNicknameChange(guildId, userId, claim, headers, action) {
  const lockedUntil = Number(claim.resetLockedUntil || claim.resetLock?.lockedUntil || 0);
  const firstClaimSite = claim.resetLock?.reason === "first_claim_existing_site_account";
  return alertDoombot(guildId, headers, {
    title: firstClaimSite
      ? "First Discord registration for a nickname that already has a site account — reset locked 7 days"
      : "Nickname change — password reset locked for 7 days",
    nickname: claim.nickname || "unknown",
    attemptUserId: userId,
    primaryUserId: userId,
    action,
    result: lockedUntil
      ? `Password reset LOCKED until <t:${Math.floor(lockedUntil / 1000)}:F> (<t:${Math.floor(lockedUntil / 1000)}:R>).`
      : "Password reset locked for 7 days after the nickname change.",
    extraLines: firstClaimSite ? [
      `**Site account:** already existed before this Discord registration — dispute opened for moderation review.`,
      `**Registered nickname:** **${claim.nickname || "unknown"}**`,
    ] : [
      `**Previous nickname:** **${claim.previousNickname || claim.resetLock?.previousNickname || "unknown"}**`,
      `**New nickname:** **${claim.nickname || "unknown"}**`,
    ],
  });
}

async function checkNicknameClaimPrimary(env, nickname, discordId) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/claim-check", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname, discordId }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not verify the registered account for this nickname.");
  return result;
}

const FIRST_CLAIM_SITE_LOCK_RULE_START = Date.parse("2026-12-28T19:00:00-03:00");

async function siteAccountExistsForNickname(nickname) {
  const response = await fetch(`${APPS_SCRIPT_SYNC_URL}?action=claimedDrivers&_=${Date.now()}`, { redirect: "follow" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok || !Array.isArray(data.claimed)) throw new Error("Could not verify existing site accounts.");
  const key = reconcileNameKey(nickname);
  return data.claimed.some((nick) => reconcileNameKey(nick) === key);
}

async function setResetLock(env, discordId, nickname, reason, lockedUntil) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/reset-lock/set", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ discordId, nickname, reason, lockedUntil }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not save the password reset lock.");
  return result;
}

// Rule (francisco, 2026-12-29): the identity dispute / reset lock is
// ONLY for a nickname already registered on Discord being claimed by a
// second Discord account (claim.conflict / secondary, handled by
// alertNicknameConflict). A first Discord registration never locks
// just because a site account already exists for that nickname.
async function applyFirstClaimSiteLock(env, guildId, userId, claim, headers, action) {
  return claim;
}


// SITE->DISCORD VERIFIED BYPASS (francisco, 2026-12-28): a player who
// already has a REAL site account (claimedDrivers = login account, not a
// claimed profile) and registers that nickname on Discord for the first
// time receives BOTH roles (VISA PASS + RACER, francisco 2026-12-28
// 22:45: "ele precisa ganhar os 2 cargos de todo jeito"), with the
// VERIFIED seal updated immediately. Only this case. Excommunicado and
// primary-account conflicts never pass.
function siteVerifiedBypassDecision({ claim, userId, siteAccount, alreadyVerified }) {
  if (!claim?.ok || !claim.nickname) return { bypass: false, reason: "claim_not_ok" };
  if (claim.conflict || claim.secondary) return { bypass: false, reason: "primary_conflict" };
  const excomm = excommDecision(userId, claim.nickname);
  if (excomm.quarantine) return { bypass: false, reason: "excommunicado" };
  if (!siteAccount) return { bypass: false, reason: "no_site_account" };
  if (alreadyVerified) return { bypass: false, reason: "already_verified", ensureRacer: true, ensureVisaPass: true, ensureBothRoles: true };
  return { bypass: true, reason: "site_account_first_discord_registration", ensureBothRoles: true };
}

async function isVerifiedDriverNickname(env, nickname) {
  try {
    const res = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-list", { method: "POST", body: "{}" });
    const data = await res.json().catch(() => ({}));
    const key = reconcileNameKey(nickname);
    return (Array.isArray(data.nicknames) ? data.nicknames : []).some((nick) => reconcileNameKey(nick) === key);
  } catch (error) {
    console.error("Verified list check failed:", error.message || error);
    return false;
  }
}

async function checkSiteVerifiedBypass(env, userId, claim) {
  const [siteAccount, alreadyVerified, hold] = await Promise.all([
    siteAccountExistsForNickname(claim.nickname).catch((error) => { console.error("Site account check failed:", error.message || error); return false; }),
    isVerifiedDriverNickname(env, claim.nickname),
    verifiedHoldCheck(env, userId, claim.nickname).catch((error) => { console.error("Verified hold check failed:", error.message || error); return { held: false }; }),
  ]);
  if (hold?.held) {
    console.log("Site verified bypass blocked by leave/return hold", { nickname: claim.nickname, state: hold.state || null });
    return { bypass: false, reason: "verified_hold_registration_incomplete", siteAccount, alreadyVerified: false, held: true };
  }
  const decision = siteVerifiedBypassDecision({ claim, userId, siteAccount, alreadyVerified });
  console.log("Site verified bypass check", { nickname: claim.nickname, siteAccount, alreadyVerified, ...decision });
  return { ...decision, siteAccount, alreadyVerified };
}

async function grantSiteVerifiedRacer(env, guildId, userId, headers, nickname) {
  const [roles, member] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
  ]);
  const racerRole = await ensureCleanGuildRole(guildId, RACER_ROLE_NAME, roles, headers);
  if (!racerRole) throw new Error("Could not find or create the Racer role.");
  const visaRole = await ensureCleanGuildRole(guildId, VISA_PASS_ROLE_NAME, roles, headers);
  if (!visaRole) throw new Error("Could not find or create the VISA PASS role.");
  for (const role of [visaRole, racerRole]) {
    const permission = await ensureRoleAssignableByWorker(guildId, role, headers);
    if (!permission.ok) throw new Error(permission.reason);
  }
  const have = new Set((member.roles || []).map(String));
  // Both roles, always (francisco 2026-12-28): VISA PASS and Racer.
  for (const role of [visaRole, racerRole]) {
    if (have.has(String(role.id))) continue;
    const addRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${role.id}`, { method: "PUT", headers });
    if (!addRes.ok) throw new Error(`Discord refused the ${role.name} role (${addRes.status}).`);
  }
  // Only Foreigner is dropped; VISA PASS is kept/granted alongside Racer.
  for (const role of roles) {
    if (normalizedRoleName(role.name) === "foreigner" && have.has(String(role.id))) {
      await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${role.id}`, { method: "DELETE", headers }).catch(() => {});
    }
  }
  for (const role of [visaRole, racerRole]) {
    if (!(await verifyMemberHasRole(guildId, userId, role.id, headers))) {
      throw new Error(`Discord has not confirmed the ${role.name} role yet.`);
    }
  }
  // Verified seal now, not on the next ~15min reconcile sweep.
  const verifiedAdd = await addVerifiedDrivers(env, [nickname]).catch((error) => { console.error("Immediate verified add failed:", error.message || error); return null; });
  // Link the Discord id onto the existing site profile (country/car already
  // known there), best effort: the seal above does not depend on this.
  try {
    const profilesRes = await fetch(`${APPS_SCRIPT_SYNC_URL}?action=driverProfiles&_=${Date.now()}`, { redirect: "follow" });
    const profilesData = await profilesRes.json().catch(() => ({}));
    const rawProfiles = profilesData.profiles || {};
    const profiles = Array.isArray(rawProfiles) ? rawProfiles : Object.values(rawProfiles);
    const profile = profiles.find((prof) => reconcileNameKey(prof?.nickname) === reconcileNameKey(nickname));
    if (profile) {
      await pushDriverProfileToSite(member, {
        nicknameDisplay: nickname,
        nationality: profile.nationality || "",
        cars: [profile.car, profile.backupCar].filter(Boolean),
      }, env, false);
    }
  } catch (error) {
    console.error("Site profile link after bypass failed:", error.message || error);
  }
  return { racer: true, visaPass: true, verifiedAdd };
}

function siteVerifiedBypassMessage(nickname, country) {
  return `✅ **Your account has been successfully verified!**\n🏅 **VERIFIED — RACER** — **${nickname}**${country ? ` (${country})` : ""} already had a site account, so you received both **VISA PASS** and **Racer**. Welcome to Wotan Race!`;
}

async function requestPlayerPasswordResetCode(nickname, discordUserId, env, action = "reset_my_password") {
  // Single self-service command only: nobody generates a reset token for
  // another player's nickname. Internal Apps Script action name is kept
  // as reset_my_password so its 1-per-week self-service limit still applies.
  if (action !== "reset_my_password") throw new Error("Password reset is self-service only, for your own registered nickname.");
  // Regra dura: a conta Wotan_Race autentica via Gmail, nunca por senha.
  // Nenhum reset pode ser gerado para ela, por ninguem, em hipotese alguma.
  if (String(nickname || "").trim().toLowerCase() === "wotan_race") {
    throw new Error("Password reset is permanently disabled for the Wotan_Race account (Gmail authentication only).");
  }
  const safeAction = "reset_my_password";
  const payloadRaw = JSON.stringify({ action: safeAction, nickname, discordUserId, issuedAt: Date.now(), nonce: crypto.randomUUID() });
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

function validateNfsBuildStrict(rawInput) {
  const MAX_BYTES = 65536;
  const CARS = { HUMMER:"Hummer H2",ESCALADE:"Cadillac Escalade",NAVIGATOR:"Lincoln Navigator","240SX":"Nissan 240SX","350Z":"Nissan 350Z",SKYLINE:"Nissan Skyline GT-R (R34)",SUPRA:"Toyota Supra",COROLLA:"Toyota Corolla AE86",RX7:"Mazda RX-7",RX8:"Mazda RX-8",MIATA:"Mazda MX-5 Miata",CIVIC:"Honda Civic Si",RSX:"Acura RSX Type-S",S2000:"Honda S2000",G35:"Infiniti G35",IS300:"Lexus IS 300",IMPREZAWRX:"Subaru Impreza WRX STi",LANCEREVO8:"Mitsubishi Lancer Evo VIII",ECLIPSE:"Mitsubishi Eclipse GSX","3000GT":"Mitsubishi 3000GT",MUSTANGGT:"Ford Mustang GT",GTO:"Pontiac GTO",SENTRA:"Nissan Sentra SE-R",CELICA:"Toyota Celica",GOLF:"Volkswagen Golf GTI",FOCUS:"Ford Focus",TT:"Audi TT",A3:"Audi A3",PEUGOT:"Peugeot 206",PEUGOT106:"Peugeot 106",CORSA:"Vauxhall Corsa",TIBURON:"Hyundai Tiburon GT" };
  const isObj = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));
  const forbidden = new Set(["__proto__","constructor","prototype","tostring","valueof","hasownproperty"]);
  const scan = (val, depth) => {
    if (depth > 8) return "JSON nesting too deep.";
    if (typeof val === "string") {
      if (val.length > 120) return "String field too long.";
      if (/[\u0000-\u001f\u007f<>]/.test(val) || /(?:javascript:|vbscript:|data:|on[a-z]+\s*=|<script)/i.test(val)) return "Unsafe characters or markup detected.";
      return "";
    }
    if (Array.isArray(val)) { if (val.length > 100) return "Array too long."; for (const item of val) { const e = scan(item, depth + 1); if (e) return e; } return ""; }
    if (isObj(val)) { const ks = Object.keys(val); if (ks.length > 80) return "Object has too many keys."; for (const k of ks) { if (forbidden.has(k.toLowerCase()) || !/^[a-zA-Z0-9_]{1,36}$/.test(k)) return "Forbidden or invalid key: " + k.slice(0,24); const e = scan(val[k], depth + 1); if (e) return e; } }
    return "";
  };
  const nHex = (v) => { if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 0xffffffff) return "0x" + (v >>> 0).toString(16).padStart(8,"0"); if (typeof v === "string" && /^0x[0-9a-f]{1,8}$/i.test(v.trim())) return "0x" + v.trim().toLowerCase().slice(2).padStart(8,"0"); return ""; };
  const nRgb = (a) => { if (!Array.isArray(a) || a.length !== 3) return null; const o = []; for (let i=0;i<3;i++) { const n = Number(a[i]); if (!Number.isFinite(n)||n<0||n>255) return null; o.push(Math.round(n)); } return o; };
  const nArr = (a,mn,mx,lo,hi) => { if (!Array.isArray(a)||a.length<mn||a.length>mx) return null; const o=[]; for (let i=0;i<a.length;i++){ const n=Number(a[i]); if (!Number.isFinite(n)||n<lo||n>hi) return null; o.push(Math.round(n*100)/100); } return o; };
  const nPaint = (obj) => {
    if (!isObj(obj)) { const h=nHex(obj); return h?{part:h}:null; }
    const o={};
    if (Object.prototype.hasOwnProperty.call(obj,"part")) { if (obj.part===null) o.part=null; else { const h=nHex(obj.part); if (!h) return null; o.part=h; } }
    if (obj.custom!==undefined) { if (!isObj(obj.custom)) return null; const cu={}; if (obj.custom.rgb!==undefined){ const r=nRgb(obj.custom.rgb); if(!r) return null; cu.rgb=r; } if (obj.custom.finish!==undefined){ const f=String(obj.custom.finish||"").trim().toLowerCase(); if(!/^[a-z0-9_-]{1,20}$/.test(f)) return null; cu.finish=f; } if (obj.custom.shine!==undefined){ const s=nArr(obj.custom.shine,1,6,-500,1000); if(!s) return null; cu.shine=s; } if (Object.keys(cu).length) o.custom=cu; }
    return Object.keys(o).length ? o : null;
  };
  if (typeof rawInput !== "string") return { ok:false, error:"Expected JSON file text." };
  if (new TextEncoder().encode(rawInput).length > MAX_BYTES) return { ok:false, error:"File exceeds 64 KB limit." };
  const raw = rawInput.trim();
  if (!raw) return { ok:false, error:"Empty file." };
  if (/"(?:__proto__|constructor|prototype)"\s*:/i.test(raw)) return { ok:false, error:"Forbidden key detected." };
  let p; try { p = JSON.parse(raw); } catch { return { ok:false, error:"Invalid JSON syntax." }; }
  if (!isObj(p)) return { ok:false, error:"Root JSON must be an object." };
  const se = scan(p,0); if (se) return { ok:false, error:se };
  const topOk = new Set(["format","v","game","carModel","meta","visual","performance"]);
  for (const k of Object.keys(p)) if (!topOk.has(k)) return { ok:false, error:"Unexpected top-level key: " + k };
  if (p.format!=="nfsu2-car-blueprint") return { ok:false, error:"Invalid format (expected nfsu2-car-blueprint)." };
  if (p.v!==1) return { ok:false, error:"Unsupported version (expected v: 1)." };
  if (p.game!=="ug2") return { ok:false, error:"Invalid game (expected ug2)." };
  if (!isObj(p.carModel)) return { ok:false, error:"Missing carModel." };
  const carId = String(p.carModel.id||"").trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(CARS,carId)) return { ok:false, error:"Unsupported carModel.id: " + carId.slice(0,24) };
  const carHash = nHex(p.carModel.hash); if (!carHash) return { ok:false, error:"Invalid carModel.hash." };
  const clean = { format:"nfsu2-car-blueprint", v:1, game:"ug2", carModel:{ id:carId, hash:carHash } };
  if (isObj(p.meta)) { const cm={}; for (const k of Object.keys(p.meta)) { if (k!=="sourceMode") return { ok:false, error:"Unexpected meta key." }; const sm=String(p.meta.sourceMode||"").trim().toLowerCase(); if (!/^[a-z0-9_-]{1,20}$/.test(sm)) return { ok:false, error:"Invalid meta.sourceMode." }; cm.sourceMode=sm; } if (Object.keys(cm).length) clean.meta=cm; }
  if (p.visual!==undefined) {
    if (!isObj(p.visual)) return { ok:false, error:"Invalid visual object." };
    const vis=p.visual, cv={};
    const pSet=new Set(["base","frontBumper","rearBumper","roof","hood","skirt","spoiler","headlight","brakelight","exhaust","frontWheel","rearWheel","wingMirror","kitCarbon","hoodCarbon","trunkCarbon","windowTint","body","wideBody","roofScoop","sideMirror","mirror","carbon"]);
    const paSet=new Set(["basePaint","paintRim","paintBrake","paintExhaust","paintEngine","paintSpoiler","paintMirror","paintRoof","paintCalipers","paintTrunk","paintSpinner","paintAccent"]);
    const nSet=new Set(["underglow","engine","cabin","trunk"]);
    const spSet=new Set(["headlightBulb","hydraulics","doorStyle","customHud","hudBackingColor","hudNeedleColor","hudCharacterColor","nosPurge","spinner","tint","engineNeon","trunkNeon","cabinNeon"]);
    if (vis.parts!==undefined){ if(!isObj(vis.parts)) return {ok:false,error:"Invalid visual.parts."}; const o={}; for(const [k,v] of Object.entries(vis.parts)){ if(!pSet.has(k)) return {ok:false,error:"Invalid visual.parts."+k}; const h=nHex(v); if(!h) return {ok:false,error:"Invalid hash in visual.parts."+k}; o[k]=h; } if(Object.keys(o).length) cv.parts=o; }
    if (vis.paints!==undefined){ if(!isObj(vis.paints)) return {ok:false,error:"Invalid visual.paints."}; const o={}; for(const [k,v] of Object.entries(vis.paints)){ if(!paSet.has(k)) return {ok:false,error:"Invalid visual.paints."+k}; const s=nPaint(v); if(!s) return {ok:false,error:"Invalid visual.paints."+k}; o[k]=s; } if(Object.keys(o).length) cv.paints=o; }
    if (vis.vinyls!==undefined){ if(!Array.isArray(vis.vinyls)||vis.vinyls.length>10) return {ok:false,error:"Invalid visual.vinyls (max 10)."}; const arr=[]; for(const vy of vis.vinyls){ if(!isObj(vy)||!Number.isInteger(Number(vy.layer))||Number(vy.layer)<0||Number(vy.layer)>9) return {ok:false,error:"Invalid vinyl layer."}; const h=vy.part===null?null:nHex(vy.part); if(vy.part!==null&&!h) return {ok:false,error:"Invalid vinyl hash."}; const o={layer:Number(vy.layer),part:h}; if(vy.colors!==undefined){ if(!Array.isArray(vy.colors)||vy.colors.length>4) return {ok:false,error:"Invalid vinyl.colors."}; o.colors=[]; for(const c of vy.colors){ if(c===null){o.colors.push(null);continue;} const s=nPaint(c); if(!s) return {ok:false,error:"Invalid vinyl color."}; o.colors.push(s); } } if(vy.place!==undefined){ if(!isObj(vy.place)) return {ok:false,error:"Invalid vinyl.place."}; const pl={}; for(const pk of ["x","y","size","turn","flags"]){ if(vy.place[pk]===undefined) continue; const n=Number(vy.place[pk]); if(!Number.isFinite(n)||n<-20000||n>65535) return {ok:false,error:"Out-of-range vinyl.place."+pk}; pl[pk]=Math.round(n); } if(Object.keys(pl).length) o.place=pl; } arr.push(o); } if(arr.length) cv.vinyls=arr; }
    if (vis.decals!==undefined){ if(!isObj(vis.decals)) return {ok:false,error:"Invalid visual.decals."}; const cd={}; if(vis.decals.zones!==undefined){ if(!isObj(vis.decals.zones)) return {ok:false,error:"Invalid decals.zones."}; cd.zones={}; for(const [k,v] of Object.entries(vis.decals.zones)){ if(!/^[a-zA-Z0-9_]{1,28}$/.test(k)) return {ok:false,error:"Invalid decals.zones key."}; const h=nHex(v); if(!h) return {ok:false,error:"Invalid decals.zones hash."}; cd.zones[k]=h; } } if(vis.decals.textures!==undefined){ if(!isObj(vis.decals.textures)) return {ok:false,error:"Invalid decals.textures."}; cd.textures={}; for(const [k,v] of Object.entries(vis.decals.textures)){ if(!/^[a-zA-Z0-9_]{1,28}$/.test(k)) return {ok:false,error:"Invalid decals.textures key."}; const s=nPaint(v); if(!s) return {ok:false,error:"Invalid decals.textures spec."}; cd.textures[k]=s; } } if(Object.keys(cd).length) cv.decals=cd; }
    if (vis.neon!==undefined){ if(!isObj(vis.neon)) return {ok:false,error:"Invalid visual.neon."}; const o={}; for(const [k,v] of Object.entries(vis.neon)){ if(!nSet.has(k)) return {ok:false,error:"Invalid visual.neon."+k}; const s=nPaint(v); if(!s) return {ok:false,error:"Invalid visual.neon."+k}; o[k]=s; } if(Object.keys(o).length) cv.neon=o; }
    if (vis.purge!==undefined){ const s=nPaint(vis.purge); if(!s) return {ok:false,error:"Invalid visual.purge."}; cv.purge=s; }
    if (vis.specialties!==undefined){ if(!isObj(vis.specialties)) return {ok:false,error:"Invalid visual.specialties."}; const o={}; for(const [k,v] of Object.entries(vis.specialties)){ if(!spSet.has(k)) return {ok:false,error:"Invalid visual.specialties."+k}; const h=nHex(v); if(!h) return {ok:false,error:"Invalid visual.specialties."+k}; o[k]=h; } if(Object.keys(o).length) cv.specialties=o; }
    if (vis.trunkAudio!==undefined){ if(!isObj(vis.trunkAudio)) return {ok:false,error:"Invalid visual.trunkAudio."}; const ct={}; if(vis.trunkAudio.layout!==undefined){ const h=nHex(vis.trunkAudio.layout); if(!h) return {ok:false,error:"Invalid trunkAudio.layout."}; ct.layout=h; } if(vis.trunkAudio.components!==undefined){ if(!isObj(vis.trunkAudio.components)) return {ok:false,error:"Invalid trunkAudio.components."}; ct.components={}; for(const [k,v] of Object.entries(vis.trunkAudio.components)){ if(!/^[0-9]{1,2}$/.test(k)) return {ok:false,error:"Invalid trunkAudio slot."}; const h=nHex(v); if(!h) return {ok:false,error:"Invalid trunkAudio hash."}; ct.components[k]=h; } } if(Object.keys(ct).length) cv.trunkAudio=ct; }
    if (vis.plate!==undefined){ if(!isObj(vis.plate)) return {ok:false,error:"Invalid visual.plate."}; const cp={}; if(vis.plate.text!==undefined){ const t=String(vis.plate.text||"").trim().toUpperCase(); if(!/^[A-Z0-9 _.'!?#@&+=:;()\/*-]{1,10}$/.test(t)) return {ok:false,error:"Invalid plate.text (1-10 chars)."}; cp.text=t; } if(vis.plate.stateFlag!==undefined){ const sf=String(vis.plate.stateFlag||"").trim().toUpperCase(); if(sf&&('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ').indexOf(sf)===-1)) return {ok:false,error:"Invalid plate.stateFlag."}; if(sf) cp.stateFlag=sf; } if(vis.plate.style!==undefined){ const s=String(vis.plate.style||"").trim().toLowerCase(); if(!/^[a-z0-9_-]{1,20}$/.test(s)) return {ok:false,error:"Invalid plate.style."}; cp.style=s; } if(vis.plate.bg!==undefined){ const r=nRgb(vis.plate.bg); if(!r) return {ok:false,error:"Invalid plate.bg."}; cp.bg=r; } if(vis.plate.fg!==undefined){ const r=nRgb(vis.plate.fg); if(!r) return {ok:false,error:"Invalid plate.fg."}; cp.fg=r; } if(Object.keys(cp).length) cv.plate=cp; }
    if (vis.exhaustLayout!==undefined){ const ex=String(vis.exhaustLayout||"").trim().toLowerCase(); if(!/^[a-z0-9_-]{1,16}$/.test(ex)) return {ok:false,error:"Invalid exhaustLayout."}; cv.exhaustLayout=ex; }
    if (vis.stance!==undefined){ if(!isObj(vis.stance)) return {ok:false,error:"Invalid stance."}; const cs={}; for(const sk of ["frontCamber","rearCamber","frontOffset","rearOffset","trackWidth","frontRideHeight","rearRideHeight"]){ if(vis.stance[sk]===undefined) continue; const n=Number(vis.stance[sk]); if(!Number.isFinite(n)||n<-500||n>500) return {ok:false,error:"Out-of-range stance."+sk}; cs[sk]=Math.round(n*100)/100; } if(vis.stance.noSpoiler!==undefined) cs.noSpoiler=Boolean(vis.stance.noSpoiler); if(vis.stance.noHood!==undefined) cs.noHood=Boolean(vis.stance.noHood); if(Object.keys(cs).length) cv.stance=cs; }
    if (vis.brakeDisc!==undefined){ if(!isObj(vis.brakeDisc)) return {ok:false,error:"Invalid brakeDisc."}; const cb={}; if(vis.brakeDisc.kind!==undefined){ const n=Number(vis.brakeDisc.kind); if(!Number.isInteger(n)||n<0||n>32) return {ok:false,error:"Invalid brakeDisc.kind."}; cb.kind=n; } if(vis.brakeDisc.finish!==undefined){ const n=Number(vis.brakeDisc.finish); if(!Number.isInteger(n)||n<0||n>32) return {ok:false,error:"Invalid brakeDisc.finish."}; cb.finish=n; } if(vis.brakeDisc.rgb!==undefined){ const r=nRgb(vis.brakeDisc.rgb); if(!r) return {ok:false,error:"Invalid brakeDisc.rgb."}; cb.rgb=r; } if(Object.keys(cb).length) cv.brakeDisc=cb; }
    if (vis.nosFlame!==undefined){ const nf=String(vis.nosFlame||"").trim().toLowerCase(); if(!/^[a-z0-9_-]{1,16}$/.test(nf)) return {ok:false,error:"Invalid nosFlame."}; cv.nosFlame=nf; }
    if (vis.visual_look!==undefined){ if(!isObj(vis.visual_look)) return {ok:false,error:"Invalid visual_look."}; const cvl={}; for(const [k,v] of Object.entries(vis.visual_look)){ if(!/^[a-zA-Z0-9_]{1,28}$/.test(k)) return {ok:false,error:"Invalid visual_look key."}; const h=nHex(v); if(!h) return {ok:false,error:"Invalid visual_look hash."}; cvl[k]=h; } if(Object.keys(cvl).length) cv.visual_look=cvl; }
    clean.visual=cv;
  }
  if (p.performance!==undefined) {
    if (!isObj(p.performance)) return {ok:false,error:"Invalid performance object."};
    const pf=p.performance, cpf={};
    const lkSet=new Set(["weight","transmission","nitrous","engine","turbo","suspension","brakes","ecu","tires","aero"]);
    if (pf.levels!==undefined){ if(!isObj(pf.levels)) return {ok:false,error:"Invalid performance.levels."}; const cl={}; for(const [k,v] of Object.entries(pf.levels)){ if(!lkSet.has(k)||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>3) return {ok:false,error:"Invalid level: "+k}; cl[k]=Number(v); } if(Object.keys(cl).length) cpf.levels=cl; }
    if (pf.parts!==undefined){ if(!Array.isArray(pf.parts)||pf.parts.length>80) return {ok:false,error:"Invalid performance.parts."}; const s=new Set(),out=[]; for(const x of pf.parts){ const n=Number(x); if(!Number.isInteger(n)||n<0||n>67) return {ok:false,error:"Invalid part ID (0..67)."}; if(!s.has(n)){s.add(n);out.push(n);} } cpf.parts=out; }
    if (pf.uniques!==undefined){ if(!Array.isArray(pf.uniques)||pf.uniques.length>16) return {ok:false,error:"Invalid performance.uniques."}; const out=[]; for(const x of pf.uniques){ const u=String(x||"").trim().toLowerCase(); if(!/^[a-z0-9_]{1,24}$/.test(u)) return {ok:false,error:"Invalid unique tag."}; out.push(u); } if(out.length) cpf.uniques=out; }
    if (pf.dyno!==undefined){ if(!isObj(pf.dyno)) return {ok:false,error:"Invalid dyno."}; const dm=new Set(["circuit","drift","drag","streetX","url","sprint","outRun","freeroam"]); const dn=new Set(["nitrousDuration","nitrousPower","frontSprings","frontShocks","frontSwayBar","frontRideHeight","rearSprings","rearShocks","rearSwayBar","rearRideHeight","steeringRatio","brakeBias","frontTireGrip","rearTireGrip","frontDownforce","rearDownforce","finalDrive"]); const da=new Set(["gears","ecu","turbo"]); const cd={}; for(const [m,mo] of Object.entries(pf.dyno)){ if(!dm.has(m)||!isObj(mo)) return {ok:false,error:"Invalid dyno mode: "+m}; const cm={}; for(const [fk,fv] of Object.entries(mo)){ if(dn.has(fk)){ const n=Number(fv); if(!Number.isFinite(n)||n<-500||n>500) return {ok:false,error:"Out-of-range dyno."+fk}; cm[fk]=Math.round(n*100)/100; } else if(da.has(fk)){ const a=nArr(fv,1,16,-500,500); if(!a) return {ok:false,error:"Invalid dyno array: "+fk}; cm[fk]=a; } else return {ok:false,error:"Invalid dyno key: "+fk}; } if(Object.keys(cm).length) cd[m]=cm; } if(Object.keys(cd).length) cpf.dyno=cd; }
    clean.performance=cpf;
  }
  const plate=(clean.visual&&clean.visual.plate&&clean.visual.plate.text)||carId;
  const lvls=(clean.performance&&clean.performance.levels)||{};
  let rating=0; for (const c of ["weight","transmission","nitrous","engine","turbo","suspension","brakes","ecu","tires"]) rating+=Number(lvls[c]||0);
  return { ok:true, carId, carLabel:CARS[carId], plate, rating, maxRating:27, blueprint:clean };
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

// NATIONALITY SEED (owner order 2026-12-30): the authoritative database
// (Apps Script driverProfiles, seeded by the database front) already knows
// the country of mapped gametags. Discord registration reads it by exact
// in-game gametag (never by Discord username) so a seeded player is not
// asked for nationality again. A defined country is never overwritten by
// registration: it only changes with the player's own CHANGE COUNTRY
// trigger (or a direct owner order). Partial/shrunk payloads are not
// trusted (Vault incident 2026-12-30): absence in a partial payload never
// invents or erases a country, it just falls back to the normal flow.
const DRIVER_PROFILES_MIN_TRUSTED_COUNT = 400;
let definedCountryProfilesCache = { at: 0, profiles: null, total: 0 };
async function lookupDefinedCountryByGametag(nickname) {
  const key = String(nickname || "").trim().toLocaleLowerCase("en-US");
  if (!key) return { known: false, country: null, reason: "empty" };
  try {
    let profiles = definedCountryProfilesCache.profiles;
    let total = definedCountryProfilesCache.total;
    if (!profiles || Date.now() - definedCountryProfilesCache.at > 5 * 60 * 1000) {
      const url = `${APPS_SCRIPT_SYNC_URL}?action=driverProfiles&_=${Date.now()}`;
      const response = await fetch(url, { cache: "no-store", redirect: "follow" });
      const json = await response.json().catch(() => null);
      profiles = json?.profiles;
      total = profiles && typeof profiles === "object" ? Object.keys(profiles).length : 0;
      if (!response.ok || !json?.ok || !total || total < DRIVER_PROFILES_MIN_TRUSTED_COUNT
          || (Number(json.count) > 0 && Math.abs(Number(json.count) - total) > 5)) {
        return { known: false, country: null, reason: "partial_or_unavailable", total };
      }
      definedCountryProfilesCache = { at: Date.now(), profiles, total };
    }
    const prof = profiles[key];
    if (!prof || String(prof.nickname || "").trim().toLocaleLowerCase("en-US") !== key) {
      return { known: false, country: null, reason: "not_in_database", total };
    }
    const country = canonicalCountryName(prof.nationality || "");
    return { known: true, country: country && COUNTRY_SET.has(country) ? country : null, total };
  } catch (error) {
    return { known: false, country: null, reason: "lookup_failed" };
  }
}
function resolveRegistrationCountry(defined, chosenCountry) {
  const definedCountry = defined?.country || null;
  if (definedCountry) {
    return { country: definedCountry, definedCountry, fromDatabase: true, ignoredChosen: Boolean(chosenCountry && chosenCountry !== definedCountry) };
  }
  return { country: chosenCountry || null, definedCountry: null, fromDatabase: false, ignoredChosen: false };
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
  // Both roles, always: a RACER holder keeps VISA PASS and gets it back
  // if missing; later syncs (e.g. /country) never remove either role.
  const racerRoleExisting = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(RACER_ROLE_NAME));
  if (racerRoleExisting && (member.roles || []).some((roleId) => String(roleId) === String(racerRoleExisting.id))) {
    let visaExisting = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(VISA_PASS_ROLE_NAME));
    if (!visaExisting) visaExisting = await ensureCleanGuildRole(guildId, VISA_PASS_ROLE_NAME, roles, headers);
    if (visaExisting && !(member.roles || []).some((roleId) => String(roleId) === String(visaExisting.id))) {
      const protection = await protectRegistrationRoleFromCarl(guildId, visaExisting.id, headers);
      if (!protection.ok) throw new Error(protection.reason);
      const addRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${visaExisting.id}`, { method: "PUT", headers });
      if (!addRes.ok) throw new Error(`Discord refused VISA PASS (${addRes.status}).`);
    }
    return { eligible: true, assigned: true, bypassRacer: true, bothRoles: true };
  }
  let eligible = Boolean(status.nicknameDisplay && status.nationality);
  if (eligible) {
    const claim = await reserveMappedNickname(env, status.nicknameDisplay, userId);
    if (!claim.ok) throw new Error(claim.error || "The GameTag is not a unique mapped player claim.");
    if (claim.nicknameChanged) await alertNicknameChange(guildId, userId, claim, headers, "Nickname change detected during registration/VISA sync.");
    else await applyFirstClaimSiteLock(env, guildId, userId, claim, headers, "First Discord registration detected during registration/VISA sync.").catch((error) => console.error("First-claim site lock check failed:", error.message || error));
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
  const model = normalizedCar.replace(/^(aston martin|acura|audi|bmw|cadillac|chevrolet|dodge|fiat|ford|honda|hummer|hyundai|infiniti|lamborghini|lexus|lincoln|lotus|mazda|mercedes-benz|mitsubishi|nissan|peugeot|pontiac|porsche|renault|subaru|toyota|vauxhall\s*\/\s*opel|vauxhall|volkswagen)\s+/, "").trim();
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
  if (!CAR_KEYWORDS.includes(carKey)) throw new Error("Choose one of the 61 car models (NFSU 2, NFSU 1 or MW).");

  const [roles, member] = await Promise.all([
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
    fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
  ]);
  const status = evaluateMemberRegistration(member, roles);
  if (!status.nicknameDisplay || !status.nationality) throw new Error("Set `/gametag` and `/nationality` before choosing a car.");
  const visaRole = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(VISA_PASS_ROLE_NAME));
  const racerRoleExisting = roles.find((role) => normalizedRoleName(role.name) === normalizedRoleName(RACER_ROLE_NAME));
  const hasVisa = Boolean(visaRole && (member.roles || []).some((roleId) => String(roleId) === String(visaRole.id)));
  const hasRacer = Boolean(racerRoleExisting && (member.roles || []).some((roleId) => String(roleId) === String(racerRoleExisting.id)));
  if (!hasVisa && !hasRacer) {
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
      || normalizedRoleName(name) === normalizedRoleName(VISA_PASS_ROLE_NAME)
      || normalizedRoleName(name) === normalizedRoleName(RACER_ROLE_NAME);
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
    // Both VISA PASS + Racer = finished registration (site->Discord
    // verified included): never strip either role in this sweep.
    if (visaRole && racerRole && roleIds.has(String(visaRole.id)) && roleIds.has(String(racerRole.id))) return false;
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

// EXCOMM_QUARANTINE_BEGIN
// Quarentena automática de excommunicados (aprovado por francisco em
// 2026-12-28): excommunicado que estiver/ voltar ao servidor fica só com
// EXCOMMUNICADO + BANNED, apelido [EXCOMMUNICADO] nome, canais escondidos
// e timeout renovável. Nenhuma mensagem é enviada. Excommunicado sobrepõe
// verificado/Diamond/tier. As grafias do bypass do 1nfernal ficam fora da
// vigia do Discord (são o próprio 1nfernal, bypass até 2027-01-04 14:51
// -03 nas corridas; sem evidência de outra pessoa, não quarentenar).
const EXCOMM_GUILD_ID = "1568238397317718148";
const EXCOMM_NICKNAMES = ["mad_killa", "TulipSniper", "ezragebait", "DOM_TORE", "DOM_T0RE", "Zorayz", "Mista__Nugz", "Drakkarus", "krawella", "Sonofagun", "treav0r8507"];
// Modo Foreigner (ordem de francisco em 2026-12-29, caso Antao, corrigido
// as 04:24): aparece SOMENTE EXCOMMUNICADO + BANNED (nada de cargo
// Foreigner), limitado as salas basicas de Foreigner/everyone em modo
// leitura, sem poder enviar mensagem em nenhuma sala nunca (timeout
// renovavel + deny de SEND nos overwrites). Entrada parece normal, mas
// nao segue: registro bloqueado pelo excommDecision.
const EXCOMM_FOREIGNER_MODE_NICKNAMES = ["treav0r8507"];
const EXCOMM_BYPASS_NICKNAMES = ["Your_DOOM_T0RE", "Your_D00M_TORE"];
const EXCOMM_BYPASS_UNTIL_MS = Date.parse("2027-01-04T17:51:00Z");
const EXCOMM_KNOWN = [{ discordId: "631896853100625943", nickname: "Drakkarus", displayName: "kenji" }];
const EXCOMM_NEVER_IDS = new Set(["1577543159905525762", "873001376425324544"]);
const EXCOMM_ROLE_NAMES = ["EXCOMMUNICADO", "BANNED"];
const EXCOMM_ROLE_COLOR = 15158332;
const EXCOMM_VIEW_CHANNEL = 1024n;
const EXCOMM_DENY_BITS = 1024n | 2048n | 1048576n;
let excommWatchCache = { at: 0, watch: [], unresolved: [...EXCOMM_NICKNAMES] };
let excommBotIdCache = "";
let excommGuildOwnerCache = "";

function excommNorm(value) {
  return String(value || "").normalize("NFKC").trim().replace(/^\[EXCOMMUNICADO\]\s*/i, "").toLocaleLowerCase("en-US");
}

function excommDecision(discordId, matchedNickname, now = Date.now()) {
  const id = String(discordId || "");
  if (!/^\d{17,20}$/.test(id)) return { quarantine: false, reason: "invalid_id" };
  if (EXCOMM_NEVER_IDS.has(id)) return { quarantine: false, reason: "never_owner_account" };
  const nick = excommNorm(matchedNickname);
  if (EXCOMM_BYPASS_NICKNAMES.some((n) => excommNorm(n) === nick)) {
    return { quarantine: false, reason: now < EXCOMM_BYPASS_UNTIL_MS ? "infernal_bypass_active" : "infernal_bypass_spelling_not_discord_watch" };
  }
  if (!EXCOMM_NICKNAMES.some((n) => excommNorm(n) === nick)) return { quarantine: false, reason: "not_excommunicado" };
  return { quarantine: true, reason: "excommunicado" };
}

function excommTargetNick(displayName, matchedNickname) {
  return `[EXCOMMUNICADO] ${String(displayName || matchedNickname || "").trim()}`.slice(0, 32);
}

function excommTimeoutNeedsRenewal(timeoutUntilIso, now = Date.now()) {
  const until = Date.parse(String(timeoutUntilIso || ""));
  return !Number.isFinite(until) || until - now < 7 * 24 * 60 * 60 * 1000;
}

function excommForeignerMode(matchedNickname) {
  return EXCOMM_FOREIGNER_MODE_NICKNAMES.some((n) => excommNorm(n) === excommNorm(matchedNickname));
}

function excommAlreadyQuarantined(memberRoleIds, excommRoleIds, managedRoleIds, nick, targetNick, timeoutUntilIso, now = Date.now(), opts = {}) {
  const have = new Set((memberRoleIds || []).map(String));
  const allowed = new Set([...excommRoleIds.map(String), ...(managedRoleIds || []).map(String)]);
  return excommRoleIds.every((id) => have.has(String(id)))
    && [...have].every((id) => allowed.has(id))
    && String(nick || "") === targetNick
    && !excommTimeoutNeedsRenewal(timeoutUntilIso, now);
}
// EXCOMM_QUARANTINE_PURE_END

async function resolveExcommWatch(env, force = false) {
  const now = Date.now();
  if (!force && excommWatchCache.at && now - excommWatchCache.at < 5 * 60 * 1000) return excommWatchCache;
  try {
    const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/excomm-watch/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nicknames: EXCOMM_NICKNAMES, known: EXCOMM_KNOWN })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || "excomm watch resolve failed");
    excommWatchCache = { at: now, watch: Array.isArray(result.watch) ? result.watch : [], unresolved: Array.isArray(result.unresolved) ? result.unresolved : [] };
  } catch (error) {
    console.error("Excommunicado watch resolve failed", { error: error.message || String(error) });
    if (!excommWatchCache.at) {
      excommWatchCache = { at: now, watch: EXCOMM_KNOWN.map((k) => ({ ...k, source: "confirmed" })), unresolved: EXCOMM_NICKNAMES.filter((n) => n !== "Drakkarus") };
    }
  }
  return excommWatchCache;
}

async function ensureExcommRoles(guildId, headers, allRoles) {
  const ensured = [];
  let created = false;
  for (const name of EXCOMM_ROLE_NAMES) {
    let role = allRoles.find((r) => normalizedRoleName(r.name) === normalizedRoleName(name));
    if (!role) {
      const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
        method: "POST", headers,
        body: JSON.stringify({ name, color: EXCOMM_ROLE_COLOR, hoist: true, mentionable: false, permissions: "0" })
      });
      if (!res.ok) throw new Error(`Could not create ${name} role (${res.status}): ${(await res.text().catch(() => "")).slice(0, 200)}`);
      role = await res.json();
      allRoles.push(role);
      created = true;
    } else if (Number(role.color) !== EXCOMM_ROLE_COLOR || !role.hoist || role.mentionable || String(role.permissions) !== "0") {
      const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${role.id}`, {
        method: "PATCH", headers,
        body: JSON.stringify({ color: EXCOMM_ROLE_COLOR, hoist: true, mentionable: false, permissions: "0" })
      });
      if (res.ok) {
        const updated = await res.json();
        const idx = allRoles.findIndex((r) => String(r.id) === String(role.id));
        if (idx >= 0) allRoles[idx] = updated;
        role = updated;
      } else {
        console.error("Excommunicado role fix failed", { name, status: res.status });
      }
    }
    ensured.push(role);
  }
  return { roles: ensured, created };
}

async function ensureExcommChannelOverwrites(guildId, headers, roleIds, maxUpdates = 12, allRoles = []) {
  const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
  const relevant = (channels || []).filter((c) => [0, 2, 4, 5, 13, 15, 16].includes(Number(c.type)));
  // Salas basicas: onde Foreigner ou @everyone tem allow explicito de
  // VIEW. Nelas EXCOMMUNICADO/BANNED ganham VIEW (leitura) com deny de
  // SEND/CONNECT -- ve o basico de jogador novo, nao envia nunca. Em
  // todo o resto, deny de VIEW/SEND/CONNECT como antes.
  const foreignerRole = (allRoles || []).find((r) => normalizedRoleName(r.name) === "foreigner");
  const roleAllowsView = (channel, roleId) => {
    if (!roleId) return false;
    const ow = (channel.permission_overwrites || []).find((o) => String(o.id) === String(roleId) && Number(o.type) === 0);
    return Boolean(ow && (BigInt(ow.allow || "0") & EXCOMM_VIEW_CHANNEL) === EXCOMM_VIEW_CHANNEL);
  };
  const isBasicChannel = (channel) => roleAllowsView(channel, foreignerRole?.id) || roleAllowsView(channel, guildId);
  let checked = 0, updated = 0, remaining = 0, basicChannels = 0;
  const exceptions = [];
  for (const channel of relevant) {
    const basic = isBasicChannel(channel);
    if (basic) basicChannels++;
    for (const roleId of roleIds) {
      checked++;
      const existing = (channel.permission_overwrites || []).find((o) => String(o.id) === String(roleId) && Number(o.type) === 0);
      const allow = BigInt(existing?.allow || "0");
      const deny = BigInt(existing?.deny || "0");
      if (basic) {
        const sendConnect = EXCOMM_DENY_BITS & ~EXCOMM_VIEW_CHANNEL;
        if ((allow & EXCOMM_VIEW_CHANNEL) === EXCOMM_VIEW_CHANNEL
          && (deny & EXCOMM_VIEW_CHANNEL) === 0n
          && (deny & sendConnect) === sendConnect) continue;
        if (updated >= maxUpdates) { remaining++; continue; }
        const res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/permissions/${roleId}`, {
          method: "PUT", headers,
          body: JSON.stringify({ type: 0, allow: String(allow | EXCOMM_VIEW_CHANNEL), deny: String((deny & ~EXCOMM_VIEW_CHANNEL) | sendConnect) })
        });
        if (res.ok || res.status === 204) updated++;
        else exceptions.push({ channel: channel.name || channel.id, status: res.status });
        continue;
      }
      if ((deny & EXCOMM_VIEW_CHANNEL) === EXCOMM_VIEW_CHANNEL && (allow & EXCOMM_VIEW_CHANNEL) === 0n) continue;
      if (updated >= maxUpdates) { remaining++; continue; }
      const res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/permissions/${roleId}`, {
        method: "PUT", headers,
        body: JSON.stringify({ type: 0, allow: String(allow & ~EXCOMM_VIEW_CHANNEL), deny: String(deny | EXCOMM_DENY_BITS) })
      });
      if (res.ok || res.status === 204) updated++;
      else exceptions.push({ channel: channel.name || channel.id, status: res.status });
    }
  }
  return { channels: relevant.length, basicChannels, checked, updated, remaining, exceptions };
}

async function quarantineExcommMember(env, guildId, headers, discordId, matchedNickname, displayName, allRoles, excommRoles) {
  const report = { nickname: matchedNickname, displayName: displayName || null, actions: [], verified: false };
  if (!excommBotIdCache) {
    const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
    excommBotIdCache = String(appInfo?.id || "");
  }
  if (!excommGuildOwnerCache) {
    const guild = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}`, headers);
    excommGuildOwnerCache = String(guild?.owner_id || "");
  }
  if (discordId === excommGuildOwnerCache || discordId === excommBotIdCache) {
    report.skipped = "guild_owner_or_bot";
    return report;
  }
  const roleById = new Map(allRoles.map((r) => [String(r.id), r]));
  const botMember = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${excommBotIdCache}`, headers);
  const botTop = Math.max(0, ...(botMember.roles || []).map((id) => Number(roleById.get(String(id))?.position) || 0));
  let member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
  const memberTop = Math.max(0, ...(member.roles || []).map((id) => Number(roleById.get(String(id))?.position) || 0));
  const excommIds = excommRoles.map((r) => String(r.id));
  const managedIds = (member.roles || []).map(String).filter((id) => roleById.get(id)?.managed);
  const targetNick = excommTargetNick(displayName, matchedNickname);
  const foreignerMode = excommForeignerMode(matchedNickname);
  report.foreignerMode = foreignerMode;
  // Sem cargo Foreigner: so EXCOMMUNICADO + BANNED aparecem. O acesso as
  // salas basicas vem dos overwrites dos cargos excomm (VIEW sem SEND).
  const quarantineOpts = { foreignerMode };
  report.hierarchy = { botTop, memberTop, excommPositions: excommRoles.map((r) => Number(r.position) || 0) };
  if (excommAlreadyQuarantined(member.roles, excommIds, managedIds, member.nick, targetNick, member.communication_disabled_until, Date.now(), quarantineOpts)) {
    report.actions.push("already_quarantined_zero_writes");
    report.verified = true;
    report.nick = member.nick;
    report.timeoutUntil = member.communication_disabled_until;
    report.roles = (member.roles || []).map((id) => roleById.get(String(id))?.name || id);
    return report;
  }
  if (botTop <= Math.max(...report.hierarchy.excommPositions)) {
    report.blocked = "bot_role_not_above_excomm_roles";
    return report;
  }
  for (const role of excommRoles) {
    if (!(member.roles || []).map(String).includes(String(role.id))) {
      const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${role.id}`, { method: "PUT", headers });
      if (!res.ok && res.status !== 204) throw new Error(`Add ${role.name} failed (${res.status})`);
      report.actions.push(`added_${role.name}`);
    }
  }
  member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
  for (const roleId of (member.roles || []).map(String)) {
    if (excommIds.includes(roleId) || roleById.get(roleId)?.managed) continue;
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${roleId}`, { method: "DELETE", headers });
    if (res.ok || res.status === 204 || res.status === 404) report.actions.push(`removed_${roleById.get(roleId)?.name || roleId}`);
    else report.actions.push(`remove_failed_${roleById.get(roleId)?.name || roleId}_${res.status}`);
  }
  const patch = {};
  if (String(member.nick || "") !== targetNick) patch.nick = targetNick;
  if (excommTimeoutNeedsRenewal(member.communication_disabled_until)) {
    // Timeout renovavel: nao envia mensagem em nenhuma sala, nunca.
    patch.communication_disabled_until = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (Object.keys(patch).length) {
    if (botTop <= memberTop) {
      report.blocked = "bot_role_not_above_member_for_nick_timeout";
    } else {
      const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, {
        method: "PATCH", headers, body: JSON.stringify(patch)
      });
      if (!res.ok) throw new Error(`Nick/timeout patch failed (${res.status}): ${(await res.text().catch(() => "")).slice(0, 200)}`);
      if (patch.nick) report.actions.push("nick_set");
      if (patch.communication_disabled_until) report.actions.push("timeout_set_28d");

    }
  }
  const verified = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
  const verifiedManaged = (verified.roles || []).map(String).filter((id) => roleById.get(id)?.managed);
  report.verified = excommAlreadyQuarantined(verified.roles, excommIds, verifiedManaged, verified.nick, targetNick, verified.communication_disabled_until, Date.now(), quarantineOpts);
  report.nick = verified.nick || null;
  report.timeoutUntil = verified.communication_disabled_until || null;
  report.roles = (verified.roles || []).map((id) => roleById.get(String(id))?.name || id);
  if (report.verified) {
    await nicknameDatabaseStub(env).fetch("https://nickname-db/excomm-watch/mark", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ discordId })
    }).catch(() => {});
    console.log("Excommunicado quarantined", { nickname: matchedNickname, actions: report.actions });
  }
  return report;
}

async function sweepExcommQuarantine(env, guildId, headers, membersById, opts = {}) {
  const { watch, unresolved } = await resolveExcommWatch(env, Boolean(opts.forceResolve));
  const watchById = new Map(watch.map((w) => [String(w.discordId), w]));
  const activeByNorm = new Map(EXCOMM_NICKNAMES.map((n) => [excommNorm(n), n]));
  const targets = [];
  for (const [discordId, snapshot] of membersById) {
    let matched = watchById.get(discordId)?.nickname || null;
    let displayName = watchById.get(discordId)?.displayName
      || EXCOMM_KNOWN.find((k) => k.discordId === discordId)?.displayName
      || snapshot.globalName || snapshot.username || null;
    if (!matched) {
      const candidates = [snapshot.username, snapshot.globalName, snapshot.nick, ...(snapshot.roleNames || [])]
        .map((v) => String(v || "").replace(/^GameTag:\s*/i, ""))
        .map((v) => activeByNorm.get(excommNorm(v)))
        .filter(Boolean);
      matched = candidates[0] || null;
    }
    if (!matched) continue;
    const decision = excommDecision(discordId, matched);
    if (!decision.quarantine) continue;
    targets.push({ discordId, nickname: matched, displayName });
  }
  const report = {
    watched: watch.map((w) => ({ nickname: w.nickname, source: w.source || null })),
    watchedCount: watch.length,
    unresolved,
    present: targets.map((t) => t.nickname),
    quarantined: [],
    channels: null
  };
  const hourlyAudit = new Date().getUTCMinutes() === 0;
  if (!targets.length && !opts.ensureSetup && !hourlyAudit) return report;
  const allRoles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
  const { roles: excommRoles, created } = await ensureExcommRoles(guildId, headers, allRoles);
  report.excommRoles = excommRoles.map((r) => ({ name: r.name, color: r.color, hoist: r.hoist, permissions: r.permissions, position: r.position }));
  for (const target of targets) {
    try {
      report.quarantined.push(await quarantineExcommMember(env, guildId, headers, target.discordId, target.nickname, target.displayName, allRoles, excommRoles));
    } catch (error) {
      console.error("Excommunicado quarantine failed", { nickname: target.nickname, error: error.message || String(error) });
      report.quarantined.push({ nickname: target.nickname, error: String(error.message || error), verified: false });
    }
  }
  if (created || opts.ensureSetup || hourlyAudit || targets.length) {
    // Budgeted: free-plan subrequest limit. Cron continues next minutes
    // until remaining reaches 0; already-covered channels cost zero writes.
    report.channels = await ensureExcommChannelOverwrites(guildId, headers, excommRoles.map((r) => String(r.id)), opts.overwriteBudget || 12, allRoles)
      .catch((error) => ({ error: String(error.message || error) }));
  }
  return report;
}
// EXCOMM_QUARANTINE_END

// RESET AFTER EXCOMMUNICADO (Wotan order, 2026-12-29): Antao's ban was
// lifted after reanalysis; he returns with 0 wins. This time-boxed,
// idempotent release undoes the quarantine already applied to him:
// EXCOMMUNICADO+BANNED roles removed, nick restored, quarantine timeout
// cleared, Foreigner granted like a new player so he can register again.
// It only acts while he still carries an excomm role or the
// [EXCOMMUNICADO] nick prefix, so it never clears a future moderation
// timeout, and it stops entirely after the window closes.
const EXCOMM_RELEASES = [{ username: "antao1337", nickname: "Antao", untilMs: 1799140782000 }];
async function releaseExcommMembers(env, guildId, headers, membersById) {
  const now = Date.now();
  const active = EXCOMM_RELEASES.filter((r) => now < r.untilMs);
  if (!active.length) return { released: [] };
  const report = { released: [] };
  let allRoles = null;
  for (const rel of active) {
    let discordId = null;
    for (const [id, snapshot] of membersById) {
      const username = String(snapshot.username || "").toLocaleLowerCase("en-US");
      const prefixed = /^\[EXCOMMUNICADO\]/i.test(String(snapshot.nick || ""))
        && excommNorm(snapshot.nick) === excommNorm(rel.nickname);
      if (username === rel.username || prefixed) { discordId = id; break; }
    }
    if (!discordId) { report.released.push({ nickname: rel.nickname, present: false }); continue; }
    try {
      if (!allRoles) allRoles = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
      const roleById = new Map(allRoles.map((r) => [String(r.id), r]));
      const excommIds = allRoles
        .filter((r) => EXCOMM_ROLE_NAMES.some((n) => normalizedRoleName(n) === normalizedRoleName(r.name)))
        .map((r) => String(r.id));
      const foreignerRole = allRoles.find((r) => normalizedRoleName(r.name) === "foreigner");
      let member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
      const memberRoles = (member.roles || []).map(String);
      const hasExcommRole = memberRoles.some((id) => excommIds.includes(id));
      const prefixedNick = /^\[EXCOMMUNICADO\]/i.test(String(member.nick || ""));
      if (!hasExcommRole && !prefixedNick) {
        report.released.push({ nickname: rel.nickname, present: true, alreadyReleased: true });
        continue;
      }
      const actions = [];
      for (const roleId of memberRoles) {
        if (!excommIds.includes(roleId)) continue;
        const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${roleId}`, { method: "DELETE", headers });
        if (res.ok || res.status === 204 || res.status === 404) actions.push(`removed_${roleById.get(roleId)?.name || roleId}`);
        else actions.push(`remove_failed_${roleById.get(roleId)?.name || roleId}_${res.status}`);
      }
      if (foreignerRole && !memberRoles.includes(String(foreignerRole.id))) {
        const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${foreignerRole.id}`, { method: "PUT", headers });
        if (res.ok || res.status === 204) actions.push("added_Foreigner");
        else actions.push(`add_foreigner_failed_${res.status}`);
      }
      const patch = { communication_disabled_until: null };
      if (prefixedNick) patch.nick = rel.nickname;
      const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, {
        method: "PATCH", headers, body: JSON.stringify(patch)
      });
      if (!patchRes.ok) throw new Error(`Release nick/timeout patch failed (${patchRes.status}): ${(await patchRes.text().catch(() => "")).slice(0, 200)}`);
      actions.push("timeout_cleared");
      if (patch.nick) actions.push("nick_restored");
      member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, headers);
      const verifiedRoles = (member.roles || []).map((id) => roleById.get(String(id))?.name || id);
      const verified = !(member.roles || []).map(String).some((id) => excommIds.includes(id))
        && !/^\[EXCOMMUNICADO\]/i.test(String(member.nick || ""))
        && !member.communication_disabled_until;
      report.released.push({ nickname: rel.nickname, present: true, actions, verified, nick: member.nick || null, roles: verifiedRoles, timeoutUntil: member.communication_disabled_until || null });
      console.log("Excommunicado released after reset", { nickname: rel.nickname, actions, verified, roles: verifiedRoles });
    } catch (error) {
      console.error("Excommunicado release failed", { nickname: rel.nickname, error: error.message || String(error) });
      report.released.push({ nickname: rel.nickname, present: true, error: String(error.message || error), verified: false });
    }
  }
  return report;
}

async function sweepDepartedDiscordMembers(env, opts = {}) {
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
        membersById.set(discordId, { joinedAt, roles: Array.isArray(member.roles) ? member.roles.map(String) : [], username: member.user?.username || null, globalName: member.user?.global_name || null, nick: member.nick || null, bot: Boolean(member.user?.bot), communication_disabled_until: member.communication_disabled_until || null });
      }
    }
    if (members.length < 1000) break;
    after = String(members[members.length - 1]?.user?.id || "");
    if (!after || page === maxPages - 1) throw new Error("Discord membership scan did not finish; saved roles were not cleared.");
  }
  if (!membersById.size) throw new Error("Discord returned no usable members; saved roles were not cleared.");

  const excommWatch = await resolveExcommWatch(env, Boolean(opts.forceResolve)).catch(() => ({ watch: [], unresolved: [] }));
  const excommWatchIds = new Set((excommWatch.watch || []).map((entry) => String(entry.discordId)));
  let rolesForNames = [];
  try {
    rolesForNames = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers);
    const nameById = new Map((rolesForNames || []).map((r) => [String(r.id), r.name]));
    for (const snapshot of membersById.values()) snapshot.roleNames = snapshot.roles.map((id) => nameById.get(id) || id);
  } catch {}
  let verifiedSync = null;
  try {
    const roleObjById = new Map((rolesForNames || []).map((r) => [String(r.id), r]));
    const foreignerRoleObj = (rolesForNames || []).find((r) => normalizedRoleName(r.name) === "foreigner");
    const holdsRes = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-holds", { method: "POST", body: "{}" });
    const holdsData = await holdsRes.json().catch(() => ({}));
    const holdById = new Map((Array.isArray(holdsData.holds) ? holdsData.holds : []).filter((h) => h.discordId).map((h) => [String(h.discordId), h]));
    const syncMembers = [...membersById].map(([discordId, snap]) => {
      const status = evaluateMemberRegistration({ roles: snap.roles, nick: snap.nick, user: { id: discordId, username: snap.username, global_name: snap.globalName, bot: snap.bot } }, rolesForNames || []);
      const gameTag = (snap.roleNames || []).map((name) => gameTagFromRoleName(name)).find(Boolean) || null;
      const assignable = (snap.roles || []).filter((roleId) => { const role = roleObjById.get(String(roleId)); return role && !role.managed; });
      const clean = assignable.every((roleId) => foreignerRoleObj && String(roleId) === String(foreignerRoleObj.id));
      const hasRegistrationRole = Boolean(gameTag || status.nationality || status.cars.length || status.races.length || status.utcs.length
        || (snap.roleNames || []).some((name) => normalizedRoleName(name) === normalizedRoleName(VISA_PASS_ROLE_NAME) || normalizedRoleName(name) === normalizedRoleName(RACER_ROLE_NAME)));
      return { discordId, joinedAt: snap.joinedAt, nickname: gameTag, nick: snap.nick, username: snap.username, globalName: snap.globalName, bot: Boolean(snap.bot), isComplete: Boolean(status.isComplete), clean, hasRegistrationRole, claimedAt: 0 };
    });
    for (const m of syncMembers) {
      const hold = holdById.get(m.discordId);
      if (hold && hold.state === "cleaned" && m.isComplete && (hold.nickname || m.nickname)) {
        try {
          const claimCheck = await checkNicknameClaimPrimary(env, hold.nickname || m.nickname, m.discordId);
          m.claimedAt = Number(claimCheck.claimedAt || 0);
        } catch {}
      }
    }
    verifiedSync = await syncVerifiedPresence(env, syncMembers, [...excommWatchIds, ...EXCOMM_NEVER_IDS]);
    if (verifiedSync && (verifiedSync.departed?.length || verifiedSync.rejoined?.length || verifiedSync.cleared?.length || verifiedSync.seededDeparted?.length || verifiedSync.pendingResetIds?.length)) {
      console.log("Verified presence sync", {
        departed: verifiedSync.departed?.length || 0,
        rejoined: verifiedSync.rejoined?.length || 0,
        pendingReset: verifiedSync.pendingResetIds?.length || 0,
        cleared: verifiedSync.cleared?.length || 0,
        seededDeparted: verifiedSync.seededDeparted?.length || 0,
        verifiedRemoved: verifiedSync.verifiedRemoved || 0
      });
    }
    if (verifiedSync?.cleared?.length) {
      await reconcileSiteDiscordLinks(env).catch((error) => console.error("Post-registration verified reconcile failed:", error.message || error));
    }
  } catch (error) {
    console.error("Verified presence sync failed:", error.message || error);
  }
  const response = await database.fetch("https://nickname-db/member-cleanup/prune", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ guildId, members: [...membersById].map(([discordId, member]) => ({ discordId, joinedAt: member.joinedAt })) })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || "Could not clear data for departed Discord members.");
  if (result.cleared) console.log("Departed Discord members cleared", { cleared: result.cleared, guildId });

  const pendingIds = [...new Set([
    ...(Array.isArray(result.pendingIds) ? result.pendingIds.map(String) : []),
    ...((verifiedSync?.pendingResetIds || []).map(String))
  ])].filter((discordId) => !excommWatchIds.has(discordId) && !EXCOMM_NEVER_IDS.has(discordId));
  if (pendingIds.length) {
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
  const quarantineReport = await sweepExcommQuarantine(env, guildId, headers, membersById, opts).catch((error) => {
    console.error("Excommunicado quarantine sweep failed", { error: error.message || String(error) });
    return { error: String(error.message || error) };
  });
  const releaseReport = await releaseExcommMembers(env, guildId, headers, membersById)
    .catch((error) => ({ error: String(error.message || error) }));
  return { ...quarantineReport, release: releaseReport };
}

async function reserveMappedNickname(env, nickname, discordId) {
  const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/claim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nickname, discordId }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) return { ...result, ok: false, error: result.error || "Could not verify this mapped game nickname." };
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

if (request.method === "GET" && requestUrl.pathname === "/verified-drivers") {
      try {
        const res = await (await verifiedDriversStub(env)).fetch("https://nickname-db/verified-list", { method: "POST", body: "{}" });
        const data = await res.json().catch(() => ({}));
        return Response.json({ ok: true, nicknames: data.nicknames || [], sync: data.sync || null }, { headers: { "Cache-Control": "public, max-age=60", "Access-Control-Allow-Origin": "*" } });
      } catch (error) {
        return Response.json({ ok: false, nicknames: [] }, { status: 502, headers: { "Access-Control-Allow-Origin": "*" } });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/verified-seed") {
      if (!env.MUSE_MEMBERS_KEY || !constantTimeTextEqual(request.headers.get("X-Wotan-Members-Key"), env.MUSE_MEMBERS_KEY)) {
        return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      const body = await request.json().catch(() => ({}));
      const result = await addVerifiedDrivers(env, Array.isArray(body.nicknames) ? body.nicknames : []);
      return Response.json({ ok: true, ...(result || {}) }, { headers: { "Cache-Control": "no-store" } });
    }
if (request.method === "POST" && requestUrl.pathname === "/internal/reconcile-site-discord") {
      if (!env.MUSE_MEMBERS_KEY || !constantTimeTextEqual(request.headers.get("X-Wotan-Members-Key"), env.MUSE_MEMBERS_KEY)) {
        return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      try {
        return Response.json({ ok: true, ...(await reconcileSiteDiscordLinks(env)) }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502, headers: { "Cache-Control": "no-store" } });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/promote-foreigners") {
      if (!env.MUSE_MEMBERS_KEY || !constantTimeTextEqual(request.headers.get("X-Wotan-Members-Key"), env.MUSE_MEMBERS_KEY)) {
        return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      try {
        const body = await request.json().catch(() => ({}));
        return Response.json({ ok: true, ...(await promoteForeigners(env, Array.isArray(body.candidates) ? body.candidates : [])) }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502, headers: { "Cache-Control": "no-store" } });
      }
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/guild-members") {
      if (!env.MUSE_MEMBERS_KEY || !constantTimeTextEqual(request.headers.get("X-Wotan-Members-Key"), env.MUSE_MEMBERS_KEY)) {
        return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const [guild, roles] = await Promise.all([
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}?with_counts=true`, headers),
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers)
        ]);
        const roleNames = Object.fromEntries((roles || []).map((r) => [r.id, r.name]));
        const members = [];
        let after = "";
        for (let page = 0; page < 10; page++) {
          const batch = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members?limit=1000${after ? `&after=${after}` : ""}`, headers);
          if (!Array.isArray(batch) || batch.length === 0) break;
          for (const m of batch) {
            members.push({
              id: m.user?.id, username: m.user?.username, globalName: m.user?.global_name || null,
              nick: m.nick || null, bot: Boolean(m.user?.bot), joinedAt: m.joined_at || null,
              roles: (m.roles || []).map((id) => roleNames[id] || id)
            });
          }
          after = batch[batch.length - 1]?.user?.id || "";
          if (batch.length < 1000) break;
        }
        return Response.json({ ok: true, guild: { id: guild?.id, name: guild?.name, memberCount: guild?.approximate_member_count ?? null }, count: members.length, members }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502, headers: { "Cache-Control": "no-store" } });
      }
    }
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
    if (request.method === "POST" && requestUrl.pathname === "/internal/excomm-quarantine/run") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const report = await sweepDepartedDiscordMembers(env, { forceResolve: true, ensureSetup: true });
        return Response.json({ ok: true, report }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/excomm-quarantine/status") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = EXCOMM_GUILD_ID;
        const [roles, channels, watchResult] = await Promise.all([
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers),
          resolveExcommWatch(env, true)
        ]);
        const excommRoles = (roles || []).filter((r) => EXCOMM_ROLE_NAMES.some((n) => normalizedRoleName(r.name) === normalizedRoleName(n)));
        const relevant = (channels || []).filter((c) => [0, 2, 4, 5, 13, 15, 16].includes(Number(c.type)));
        const covered = relevant.filter((c) => excommRoles.length === 2 && excommRoles.every((role) => {
          const ow = (c.permission_overwrites || []).find((o) => String(o.id) === String(role.id) && Number(o.type) === 0);
          return ow && (BigInt(ow.deny || "0") & EXCOMM_VIEW_CHANNEL) === EXCOMM_VIEW_CHANNEL && (BigInt(ow.allow || "0") & EXCOMM_VIEW_CHANNEL) === 0n;
        })).length;
        const roleName = (id) => (roles || []).find((r) => String(r.id) === String(id))?.name || id;
        const watchedMembers = [];
        for (const entry of watchResult.watch || []) {
          const member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${entry.discordId}`, headers).catch(() => null);
          watchedMembers.push({ nickname: entry.nickname, source: entry.source || null, present: Boolean(member), username: member?.user?.username || null, nick: member?.nick || null, roles: member ? (member.roles || []).map(roleName) : [], timeoutUntil: member?.communication_disabled_until || null });
        }
        return Response.json({ ok: true, excommRoles: excommRoles.map((r) => ({ name: r.name, color: r.color, hoist: r.hoist, permissions: r.permissions, position: r.position })), channels: { relevant: relevant.length, covered }, unresolved: watchResult.unresolved, watchedMembers }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/register-commands") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const body = await request.json().catch(() => ({}));
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
        const appId = String(body.applicationId || appInfo?.id || "1581246039518744639");
        const guildId = String(body.guildId || "1568238397317718148");
        const synced = await registerPlayerStatusCommands(appId, guildId, headers, true);
        return Response.json({ ok: true, appId, guildId, commands: synced });
      } catch (error) {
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
    if (request.method === "GET" && requestUrl.pathname === "/internal/channel-messages") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const channelId = requestUrl.searchParams.get("channelId") || "";
      const msgs = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages?limit=10`, headers);
      return Response.json({ ok: true, messages: (msgs || []).map((m) => ({ id: m.id, author: m.author?.username, bot: Boolean(m.author?.bot), content: String(m.content || "").slice(0, 200), components: (m.components || []).length })) }, { headers: { "Cache-Control": "no-store" } });
    }

    if (request.method === "POST" && requestUrl.pathname === "/internal/spotify-setup") {
      const setupKey = String(env.SPOTIFY_SETUP_KEY || "");
      if (!setupKey || !constantTimeTextEqual(request.headers.get("X-Spotify-Setup-Key"), setupKey)) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const payload = await request.json().catch(() => ({}));
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const action = String(payload.action || "inspect");
        const slimChannel = (c) => c ? ({ id: c.id, name: c.name, type: c.type, parent_id: c.parent_id || null, position: c.position, topic: c.topic || null, nsfw: Boolean(c.nsfw), rate_limit_per_user: c.rate_limit_per_user || 0, permission_overwrites: c.permission_overwrites || [] }) : null;
        if (action === "inspect" || action === "setup") {
          const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
          const reset = (channels || []).find((c) => c.type === 0 && isResetPasswordChannelName(c.name)) || null;
          if (!reset) return Response.json({ ok: false, error: "reset_password channel not found" }, { status: 404 });
          const category = (channels || []).find((c) => c.type === 4 && String(c.id) === String(reset.parent_id)) || null;
          const siblings = (channels || []).filter((c) => String(c.parent_id || "") === String(reset.parent_id))
            .map((c) => ({ id: c.id, name: c.name, type: c.type, position: c.position }))
            .sort((a, b) => a.position - b.position);
          if (action === "inspect") {
            return Response.json({ ok: true, category: category ? { id: category.id, name: category.name, position: category.position } : null, reset: slimChannel(reset), siblings });
          }
          // setup: create (or reuse) the spotify channel mirroring reset_password
          const desiredName = String(reset.name).replace(/reset_password/i, "spotify");
          let channel = (channels || []).find((c) => c.type === 0 && String(c.parent_id || "") === String(reset.parent_id) && isSpotifyChannelName(c.name)) || null;
          let created = false, createStatus = null, createError = null;
          if (!channel) {
            const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
              method: "POST", headers,
              body: JSON.stringify({
                name: desiredName,
                type: 0,
                parent_id: reset.parent_id,
                position: Number(reset.position || 0) + 1,
                topic: "Set your Spotify track on your site profile with /spotify - paste the track link (1 change per week).",
                nsfw: Boolean(reset.nsfw),
                rate_limit_per_user: Number(reset.rate_limit_per_user || 0),
                permission_overwrites: reset.permission_overwrites || [],
              }),
            });
            createStatus = createRes.status;
            const createdData = await createRes.json().catch(() => ({}));
            if (!createRes.ok) {
              createError = JSON.stringify(createdData).slice(0, 500);
              return Response.json({ ok: false, step: "create-channel", status: createStatus, error: createError, desiredName, category: category ? { id: category.id, name: category.name } : null, reset: slimChannel(reset) }, { status: 502 });
            }
            channel = createdData;
            created = true;
          }
          // explanation message (idempotent: reuse pinned/recent bot explanation)
          const marker = "SPOTIFY // YOUR ONE PROFILE TRACK";
          let explanation = null;
          const pinsRes = await fetch(`https://discord.com/api/v10/channels/${channel.id}/pins`, { headers, cache: "no-store" });
          const pinsData = await pinsRes.json().catch(() => []);
          if (Array.isArray(pinsData)) explanation = pinsData.find((m) => String(m.content || "").includes(marker)) || null;
          if (!explanation) {
            const recent = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channel.id}/messages?limit=20`, headers).catch(() => []);
            explanation = (recent || []).find((m) => m.author?.bot && String(m.content || "").includes(marker)) || null;
          }
          let posted = false;
          if (!explanation) {
            const content = [
              "🎧 **SPOTIFY // YOUR ONE PROFILE TRACK**",
              "Set the Spotify track shown on your **wotanrace.org** driver profile, right here on Discord.",
              "",
              "**How to set your track:**",
              "1. Copy a track link from Spotify: `https://open.spotify.com/track/...`",
              `2. Run **/spotify** in this channel (<#${channel.id}>) and paste the link in the **link** option.`,
              "3. Done - the track is saved straight to your site profile.",
              "",
              "⚠️ **Limit: 1 track change per week (7 days).** `/spotify` works **exclusively** in this channel. You need your GameTag registered (`/nickname`) and a site account. Albums, playlists and other services are not accepted - track links only."
            ].join("\n");
            const postRes = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, {
              method: "POST", headers,
              body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
            });
            const postData = await postRes.json().catch(() => ({}));
            if (!postRes.ok) return Response.json({ ok: false, step: "post-explanation", status: postRes.status, error: JSON.stringify(postData).slice(0, 500), channel: slimChannel(channel), created }, { status: 502 });
            explanation = postData;
            posted = true;
          }
          let pinStatus = null;
          if (!explanation.pinned) {
            const pinRes = await fetch(`https://discord.com/api/v10/channels/${channel.id}/pins/${explanation.id}`, { method: "PUT", headers });
            pinStatus = pinRes.status;
          } else {
            pinStatus = "already-pinned";
          }
          // register slash commands (force) and verify spotify is listed
          const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
          const appId = String(appInfo?.id || "1581246039518744639");
          const synced = await registerPlayerStatusCommands(appId, guildId, headers, true);
          const guildCmds = await fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers);
          const spotifyCmd = (guildCmds || []).find((c) => c.name === "spotify") || null;
          const after = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
          const finalChannel = (after || []).find((c) => String(c.id) === String(channel.id)) || channel;
          const finalSiblings = (after || []).filter((c) => String(c.parent_id || "") === String(reset.parent_id))
            .map((c) => ({ id: c.id, name: c.name, type: c.type, position: c.position }))
            .sort((a, b) => a.position - b.position);
          return Response.json({
            ok: true, created, createStatus,
            category: category ? { id: category.id, name: category.name, position: category.position } : null,
            reset: slimChannel(reset),
            channel: slimChannel(finalChannel),
            siblingsBefore: siblings, siblingsAfter: finalSiblings,
            explanation: { id: explanation.id, posted, pinStatus, pinned: pinStatus === 204 || pinStatus === "already-pinned" },
            spotifyCommand: spotifyCmd ? { id: spotifyCmd.id, name: spotifyCmd.name, description: spotifyCmd.description, options: (spotifyCmd.options || []).map((o) => ({ name: o.name, type: o.type, required: Boolean(o.required), description: o.description })) } : null,
            synced,
          });
        }
        if (action === "commands") {
          const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
          const appId = String(appInfo?.id || "1581246039518744639");
          const guildCmds = await fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers);
          return Response.json({ ok: true, appId, commands: (guildCmds || []).map((c) => ({ id: c.id, name: c.name, description: c.description, options: (c.options || []).map((o) => o.name) })) });
        }
        if (action === "register-commands") {
          const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
          const appId = String(appInfo?.id || "1581246039518744639");
          const slimCmd = (c) => ({ id: c.id, name: c.name, description: c.description, options: (c.options || []).map((o) => ({ name: o.name, type: o.type, required: Boolean(o.required), description: o.description })) });
          const beforeCmds = await fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers);
          const synced = await registerPlayerStatusCommands(appId, guildId, headers, true);
          const afterCmds = await fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers);
          let otherAppCheck = { status: null, gametag: [] };
          try {
            const idxRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/application-command-index`, { headers, cache: "no-store" });
            otherAppCheck.status = idxRes.status;
            if (idxRes.ok) {
              const idx = await idxRes.json().catch(() => null);
              const all = idx?.application_commands || idx?.commands || [];
              otherAppCheck.gametag = (Array.isArray(all) ? all : []).filter((c) => c.name === "gametag" || c.name === "nickname")
                .map((c) => ({ id: c.id, application_id: c.application_id || null, name: c.name }));
            }
          } catch (e) { otherAppCheck.error = String(e.message || e); }
          return Response.json({ ok: true, appId, before: (beforeCmds || []).map(slimCmd), synced, after: (afterCmds || []).map(slimCmd), otherAppCheck });
        }
        if (action === "backend-test") {
          const payloadRaw = JSON.stringify({
            action: "discordSaveSpotifyTrack",
            nickname: "ZZ_SPOTIFY_TEST_NONEXISTENT",
            discordId: "000000000000000000",
            spotifyUrl: "https://open.spotify.com/track/1234567890abcdefghij",
            issuedAt: Date.now(),
            nonce: crypto.randomUUID(),
          });
          const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
          const res = await fetch(APPS_SCRIPT_SYNC_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "discordSaveSpotifyTrack", payload: payloadRaw, signature }),
            redirect: "follow",
          });
          const text = await res.text();
          let data; try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 500) }; }
          return Response.json({ ok: true, backendStatus: res.status, backend: data });
        }
        if (action === "lock-messages") {
          const LOCKABLE = {
            "1587994997381136457": "spotify",
            "1585876636346093568": "reset_password",
            "1583199126856929470": "1-registration",
          };
          const channelId = String(payload.channelId || "1587994997381136457");
          const expectedNamePart = LOCKABLE[channelId];
          if (!expectedNamePart) {
            return Response.json({ ok: false, step: "lock-messages", error: "channelId not in lock allowlist" }, { status: 400 });
          }
          const dryRun = payload.dryRun === true;
          const SEND_MESSAGES = 2048n;
          const THREAD_DENY = SEND_MESSAGES | (1n << 35n) | (1n << 36n) | (1n << 38n);
          const [channelBefore, guildRoles] = await Promise.all([
            fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}`, headers),
            fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
          ]);
          if (!channelBefore || String(channelBefore.id) !== channelId) {
            return Response.json({ ok: false, step: "read-channel", error: "channel not found", channelId }, { status: 404 });
          }
          const cleanName = String(channelBefore.name || "").trim().toLowerCase();
          const strippedName = cleanName.replace(/^[^\p{L}\p{N}]+/gu, "");
          if (Number(channelBefore.type) !== 0 || String(channelBefore.guild_id || guildId) !== guildId || !(cleanName.includes(expectedNamePart) || strippedName === expectedNamePart)) {
            return Response.json({ ok: false, step: "verify-channel", error: "channel name/type/guild diverged from expected", channelId, expectedNamePart, channel: slimChannel(channelBefore) }, { status: 409 });
          }
          const roleById = new Map((guildRoles || []).map((r) => [String(r.id), r]));
          const isAdminRole = (id) => {
            const role = roleById.get(String(id));
            if (!role) return false;
            try { return (BigInt(role.permissions || "0") & 8n) === 8n; } catch { return false; }
          };
          const decorate = async (overwrites) => {
            const out = [];
            for (const ow of overwrites || []) {
              let name = null;
              if (Number(ow.type) === 0) {
                name = String(ow.id) === guildId ? "@everyone" : (roleById.get(String(ow.id))?.name || null);
              } else if (Number(ow.type) === 1) {
                const member = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${ow.id}`, headers).catch(() => null);
                name = member?.user?.username ? `${member.user.username} (member)` : "member";
              }
              out.push({
                id: String(ow.id), type: Number(ow.type), name,
                allow: String(ow.allow || "0"), deny: String(ow.deny || "0"),
                administrator: Number(ow.type) === 0 ? isAdminRole(ow.id) : false,
              });
            }
            return out;
          };
          const before = await decorate(channelBefore.permission_overwrites || []);
          const newOverwrites = (channelBefore.permission_overwrites || []).map((ow) => {
            if (Number(ow.type) !== 0 || isAdminRole(ow.id)) {
              return { id: String(ow.id), type: Number(ow.type), allow: String(ow.allow || "0"), deny: String(ow.deny || "0") };
            }
            const allow = BigInt(ow.allow || "0") & ~SEND_MESSAGES;
            const deny = BigInt(ow.deny || "0") | THREAD_DENY;
            return { id: String(ow.id), type: 0, allow: allow.toString(), deny: deny.toString() };
          });
          if (dryRun) {
            return Response.json({
              ok: true, step: "lock-messages", dryRun: true, patchStatus: null,
              channel: slimChannel(channelBefore), before, after: null,
              plannedOverwrites: newOverwrites,
            });
          }
          const patchRes = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
            method: "PATCH", headers,
            body: JSON.stringify({ permission_overwrites: newOverwrites }),
          });
          const patchData = await patchRes.json().catch(() => ({}));
          const channelAfter = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}`, headers).catch(() => null);
          const after = channelAfter ? await decorate(channelAfter.permission_overwrites || []) : null;
          return Response.json({
            ok: patchRes.ok, step: "lock-messages", dryRun: false, patchStatus: patchRes.status,
            error: patchRes.ok ? null : JSON.stringify(patchData).slice(0, 500),
            channelBefore: slimChannel(channelBefore),
            channel: channelAfter ? slimChannel(channelAfter) : slimChannel(channelBefore),
            before, after,
          }, { status: patchRes.ok ? 200 : 502 });
        }
        if (action === "rolling-inspect" || action === "rolling-setup" || action === "rolling-read" || action === "rolling-edit-proof" || action === "rolling-delete-current") {
          const slimMsg = (m) => m ? ({
            id: String(m.id),
            authorId: m.author?.id ? String(m.author.id) : null,
            authorUsername: m.author?.username || null,
            authorBot: Boolean(m.author?.bot),
            timestamp: m.timestamp || null,
            editedTimestamp: m.edited_timestamp || null,
            pinned: Boolean(m.pinned),
            type: m.type,
            content: String(m.content || "").slice(0, 400),
          }) : null;
          const out = {};
          for (const key of Object.keys(ROLLING_COUNTERS)) {
            const channelId = ROLLING_COUNTERS[key].channelId;
            if (action === "rolling-inspect") {
              const channel = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}`, headers).catch(() => null);
              const pinsData = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/pins`, headers).catch(() => []);
              const messages = [];
              let before = "";
              for (let page = 0; page < 10; page++) {
                const batch = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages?limit=100${before ? `&before=${before}` : ""}`, headers).catch(() => []);
                if (!Array.isArray(batch) || !batch.length) break;
                messages.push(...batch.map(slimMsg));
                before = String(batch[batch.length - 1].id);
                if (batch.length < 100) break;
              }
              out[key] = {
                channel: slimChannel(channel),
                pins: (Array.isArray(pinsData) ? pinsData : []).map(slimMsg),
                messageCount: messages.length,
                messages,
              };
            } else if (action === "rolling-delete-current") {
              // Owner correction 2026-12-30: seeded rolling messages mentioned
              // old players; delete exactly those two, keep total/recent,
              // clear messageId so the next successful command creates ONE
              // fresh plain-text message. No new post here.
              const expected = {
                spotify: "1588008137280069675",
                reset_password: "1588008139158986765",
              }[key];
              const beforeState = (await rollingCounterDo(env, "/rolling-get", { key })).state;
              const delRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${expected}`, {
                method: "DELETE", headers,
              });
              const cleared = await rollingCounterDo(env, "/rolling-set-message", { key, channelId, messageId: null });
              const latest = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages?limit=10`, headers).catch(() => []);
              const pinsData = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/pins`, headers).catch(() => []);
              const goneCheck = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${expected}`, { headers, cache: "no-store" });
              out[key] = {
                deletedMessageId: expected,
                deleteStatus: delRes.status,
                goneStatus: goneCheck.status,
                beforeState,
                state: cleared.state,
                latestMessageIds: (Array.isArray(latest) ? latest : []).map((m) => String(m.id)),
                pins: (Array.isArray(pinsData) ? pinsData : []).map((m) => String(m.id)),
              };
            } else if (action === "rolling-setup") {
              const seed = payload.seeds?.[key] || {};
              const seeded = await rollingCounterDo(env, "/rolling-seed", {
                key, channelId, total: Number(seed.total || 0), recent: Array.isArray(seed.recent) ? seed.recent : [],
              });
              const published = await publishRollingCounter(env, headers, key, seeded.state);
              const after = await rollingCounterDo(env, "/rolling-get", { key });
              out[key] = { seedApplied: seeded.applied, published, state: after.state };
            } else {
              const current = await rollingCounterDo(env, "/rolling-get", { key });
              const state = current.state;
              let message = null;
              let editProof = null;
              if (state?.messageId) {
                message = slimMsg(await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages/${state.messageId}`, headers).catch(() => null));
                if (action === "rolling-edit-proof" && message) {
                  const beforeEdited = message.editedTimestamp;
                  const published = await publishRollingCounter(env, headers, key, state);
                  const afterMsg = slimMsg(await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages/${state.messageId}`, headers).catch(() => null));
                  editProof = { published, beforeEditedTimestamp: beforeEdited, afterEditedTimestamp: afterMsg?.editedTimestamp || null, messageIdStable: Boolean(afterMsg && afterMsg.id === String(state.messageId)) };
                  message = afterMsg;
                }
              }
              const pinsData = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/pins`, headers).catch(() => []);
              const recentMsgs = await fetchDiscordJson(`https://discord.com/api/v10/channels/${channelId}/messages?limit=10`, headers).catch(() => []);
              out[key] = {
                state, message, editProof,
                pins: (Array.isArray(pinsData) ? pinsData : []).map((m) => String(m.id)),
                latestMessageIds: (Array.isArray(recentMsgs) ? recentMsgs : []).map((m) => String(m.id)),
              };
            }
          }
          return Response.json({ ok: true, action, rolling: out });
        }
        return Response.json({ ok: false, error: "unknown action" }, { status: 400 });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/post-doombot-warn") {
      const warnKey = String(env.DOOMBOT_WARN_KEY || "");
      if (!warnKey || !constantTimeTextEqual(request.headers.get("X-Doombot-Warn-Key"), warnKey)) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const payload = await request.json().catch(() => ({}));
        const botHeaders = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        if (payload.listRecent || payload.deleteMessageId) {
          const guildId2 = "1568238397317718148";
          const chans = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId2}/channels`, botHeaders);
          const warnChan = (chans || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot_warns"));
          if (!warnChan) return Response.json({ ok: false, error: "warns channel not found" }, { status: 404 });
          if (payload.deleteMessageId) {
            const del = await fetch(`https://discord.com/api/v10/channels/${warnChan.id}/messages/${payload.deleteMessageId}`, { method: "DELETE", headers: botHeaders });
            return Response.json({ ok: del.ok, status: del.status, deletedId: String(payload.deleteMessageId), channelId: warnChan.id }, { status: del.ok ? 200 : 502 });
          }
          const msgs = await fetchDiscordJson(`https://discord.com/api/v10/channels/${warnChan.id}/messages?limit=10`, botHeaders);
          return Response.json({ ok: true, channelId: warnChan.id, messages: (msgs || []).map((m) => ({ id: m.id, author: m.author ? m.author.username : null, bot: m.author ? Boolean(m.author.bot) : false, content: String(m.content || "").slice(0, 80), timestamp: m.timestamp })) });
        }
        let content = String(payload.content || "").slice(0, 1900);
        if (!content.trim()) return Response.json({ ok: false, error: "content required" }, { status: 400 });
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
        const channel = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot_warns"));
        if (!channel) return Response.json({ ok: false, error: "doombot_warns not found" }, { status: 404 });
        if (content.includes("<#_reset_password_channel_id>")) {
          const resetChannel = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("reset_password"));
          content = resetChannel
            ? content.replace("<#_reset_password_channel_id>", `<#${resetChannel.id}>`)
            : content.replace(" in <#_reset_password_channel_id>", "");
        }
        const mentionIds = [...content.matchAll(/<@(\d{17,20})>/g)].map((m) => m[1]);
        let res;
        if (payload.fileBase64) {
          const bin = atob(String(payload.fileBase64));
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const fd = new FormData();
          fd.append("payload_json", JSON.stringify({ content, allowed_mentions: { users: [...new Set(mentionIds)] }, attachments: [{ id: 0, filename: String(payload.fileName || "achievement.gif") }] }));
          fd.append("files[0]", new Blob([bytes], { type: "image/gif" }), String(payload.fileName || "achievement.gif"));
          res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, { method: "POST", headers: { Authorization: headers.Authorization }, body: fd });
        } else {
          res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, { method: "POST", headers, body: JSON.stringify({ content, allowed_mentions: { users: [...new Set(mentionIds)] } }) });
        }
        const msg = await res.json().catch(() => ({}));
        return Response.json({
          ok: res.ok, status: res.status, channelId: channel.id, channel: channel.name,
          messageId: msg.id || null,
          author: msg.author ? { id: msg.author.id, username: msg.author.username, bot: Boolean(msg.author.bot) } : null,
          content: msg.content || null,
          error: res.ok ? null : JSON.stringify(msg).slice(0, 400),
        }, { status: res.ok ? 200 : 502 });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/ensure-warns-channel") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
        const existing = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot_warns"));
        if (existing) return Response.json({ ok: true, existed: true, channel: existing.name, channelId: existing.id });
        const everyone = guildId;
        const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
          method: "POST", headers,
          body: JSON.stringify({
            name: "doombot_warns", type: 0,
            topic: "Bot alerts: secondary nickname links and registration warnings.",
            permission_overwrites: [{ id: everyone, type: 0, allow: "0", deny: "1024" }],
          }),
        });
        const created = await res.json().catch(() => ({}));
        return Response.json({ ok: res.ok, existed: false, channel: created.name || null, channelId: created.id || null, status: res.status, error: res.ok ? null : JSON.stringify(created).slice(0, 400) });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/warns-channel-permissions") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const [channels, roles] = await Promise.all([
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers),
          fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
        ]);
        const channel = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("doombot_warns"));
        if (!channel) return Response.json({ ok: false, error: "doombot_warns not found" }, { status: 404 });
        const racer = (roles || []).find((r) => r.name === RACER_ROLE_NAME);
        if (!racer) return Response.json({ ok: false, error: `role ${RACER_ROLE_NAME} not found`, roles: (roles || []).map((r) => r.name).slice(0, 60) }, { status: 404 });
        // VIEW_CHANNEL 1024 + SEND_MESSAGES 2048 + READ_MESSAGE_HISTORY 65536
        const allow = String(1024 + 2048 + 65536);
        const overwrites = [
          { id: guildId, type: 0, allow: "0", deny: "1024" },
          { id: racer.id, type: 0, allow, deny: "0" },
        ];
        const res = await fetch(`https://discord.com/api/v10/channels/${channel.id}`, {
          method: "PATCH", headers, body: JSON.stringify({ permission_overwrites: overwrites }),
        });
        const data = await res.json().catch(() => ({}));
        return Response.json({ ok: res.ok, channel: channel.name, racerRole: racer.name, status: res.status, error: res.ok ? null : JSON.stringify(data).slice(0, 400) });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/list-commands") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const appId = "1581246039518744639";
      const [guildCmds, globalCmds] = await Promise.all([
        fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers).catch((e) => ({ error: String(e.message || e) })),
        fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/commands`, headers).catch((e) => ({ error: String(e.message || e) })),
      ]);
      const slim = (list) => Array.isArray(list) ? list.map((c) => ({ name: c.name, description: c.description, options: (c.options || []).map((o) => o.name) })) : list;
      return Response.json({ ok: true, guild: slim(guildCmds), global: slim(globalCmds) });
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/fix-commands") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const appId = "1581246039518744639";
        const guildUrl = `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`;
        const guildCmds = await fetchDiscordJson(guildUrl, headers);
        const specs = [
          { name: "country", description: "Select your country", options: [{ type: 3, name: "country", description: "Start typing and pick your country from the list", required: true, autocomplete: true }] },
          { name: "crew", description: "Register your 2 to 4-letter crew tag", options: [{ type: 3, name: "tag", description: "Crew tag (2 to 4 letters)", required: true }] },
          { name: "registered_list", description: "Show a table of all drivers with a complete and valid registration" },
        ];
        const registered = [];
        for (const spec of specs) {
          const existing = (guildCmds || []).find((c) => c.name === spec.name);
          const res = await fetch(existing ? `${guildUrl}/${existing.id}` : guildUrl, {
            method: existing ? "PATCH" : "POST", headers,
            body: JSON.stringify({ dm_permission: false, default_member_permissions: null, ...spec }),
          });
          registered.push({ name: spec.name, status: res.status });
        }
        const globalUrl = `https://discord.com/api/v10/applications/${appId}/commands`;
        const globalCmds = await fetchDiscordJson(globalUrl, headers);
        const deleted = [];
        for (const cmd of globalCmds || []) {
          const res = await fetch(`${globalUrl}/${cmd.id}`, { method: "DELETE", headers });
          deleted.push({ name: cmd.name, status: res.status });
        }
        return Response.json({ ok: true, registered, deleted });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/command-permissions-test") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const appId = "1581246039518744639";
      const res = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands/permissions`, { headers });
      const data = await res.json().catch(() => ({}));
      return Response.json({ status: res.status, data: JSON.stringify(data).slice(0, 600) });
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/command-permissions-apply") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const appId = "1581246039518744639";
        const registrationId = "1583199126856929470";
        const cmds = await fetchDiscordJson(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, headers);
        const batch = (cmds || []).map((cmd) => {
          const isRegistrationCmd = ["gametag", "nationality", "nacionalidade"].includes(cmd.name);
          return {
            id: cmd.id,
            permissions: isRegistrationCmd
              ? [
                  { id: guildId, type: 3, permission: false },
                  { id: registrationId, type: 3, permission: true },
                ]
              : [{ id: registrationId, type: 3, permission: false }],
          };
        });
        const results = [];
        for (const item of batch) {
          const res = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands/${item.id}/permissions`, {
            method: "PUT", headers, body: JSON.stringify({ permissions: item.permissions }),
          });
          const data = await res.json().catch(() => ({}));
          results.push({ id: item.id, status: res.status, error: res.ok ? null : JSON.stringify(data).slice(0, 200) });
          if (!res.ok) break;
        }
        return Response.json({ ok: results.every((r) => r.status < 300), results });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/registration-no-commands") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const registrationId = "1583199126856929470";
        const channel = await fetchDiscordJson(`https://discord.com/api/v10/channels/${registrationId}`, headers);
        const overwrites = (channel.permission_overwrites || []).map((o) => ({ id: o.id, type: o.type, allow: String(o.allow), deny: String(o.deny) }));
        const USE_APPLICATION_COMMANDS = 1125899906842624n; // USE_EXTERNAL_APPS (Wordle etc.)
        let everyone = overwrites.find((o) => o.id === guildId && o.type === 0);
        if (!everyone) { everyone = { id: guildId, type: 0, allow: "0", deny: "0" }; overwrites.push(everyone); }
        everyone.allow = String(BigInt(everyone.allow) & ~USE_APPLICATION_COMMANDS);
        everyone.deny = String(BigInt(everyone.deny) | USE_APPLICATION_COMMANDS);
        const res = await fetch(`https://discord.com/api/v10/channels/${registrationId}`, {
          method: "PATCH", headers, body: JSON.stringify({ permission_overwrites: overwrites }),
        });
        const data = await res.json().catch(() => ({}));
        return Response.json({ ok: res.ok, status: res.status, error: res.ok ? null : JSON.stringify(data).slice(0, 400) });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/registration-overwrites") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const [channel, roles] = await Promise.all([
        fetchDiscordJson("https://discord.com/api/v10/channels/1583199126856929470", headers),
        fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
      ]);
      const roleName = (id) => id === guildId ? "@everyone" : ((roles || []).find((r) => r.id === id)?.name || id);
      return Response.json({ ok: true, overwrites: (channel.permission_overwrites || []).map((o) => ({ who: roleName(o.id), type: o.type, allow: o.allow, deny: o.deny })) });
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/admin-roles") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const roles = await fetchDiscordJson("https://discord.com/api/v10/guilds/1568238397317718148/roles", headers);
      const admin = (roles || []).filter((r) => (BigInt(r.permissions) & 8n) === 8n).map((r) => r.name);
      return Response.json({ ok: true, adminRoles: admin });
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/member-roles") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const query = requestUrl.searchParams.get("q") || "Wotan_Race";
      const [members, roles] = await Promise.all([
        fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/search?query=${encodeURIComponent(query)}&limit=10`, headers),
        fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
      ]);
      const roleName = (id) => (roles || []).find((r) => r.id === id)?.name || id;
      return Response.json({ ok: true, members: (members || []).map((m) => ({ username: m.user?.username, id: m.user?.id, nick: m.nick, roles: (m.roles || []).map(roleName) })) });
    }
    if (request.method === "GET" && requestUrl.pathname === "/internal/guild-integrations") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const integrations = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/integrations`, headers).catch((e) => ({ error: String(e.message || e) }));
      const slim = Array.isArray(integrations) ? integrations.map((i) => ({ name: i.name, type: i.type, applicationId: i.application?.id || null })) : integrations;
      return Response.json({ ok: true, integrations: slim });
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/delete-old-commands") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const guildId = "1568238397317718148";
      const appId = "1581246039518744639";
      const url = `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`;
      const cmds = await fetchDiscordJson(url, headers);
      const deleted = [];
      for (const cmd of cmds || []) {
        if (!["gametag", "nationality", "nacionalidade"].includes(cmd.name)) continue;
        const res = await fetch(`${url}/${cmd.id}`, { method: "DELETE", headers });
        deleted.push({ name: cmd.name, status: res.status });
      }
      return Response.json({ ok: true, deleted });
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/post-registration-card") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
        const channel = (channels || []).find((c) => c.type === 0 && String(c.name || "").toLowerCase().includes("registration") && !String(c.name || "").toLowerCase().includes("goat"));
        if (!channel) return Response.json({ ok: false, error: "registration channel not found" }, { status: 404 });
        const body = await request.json().catch(() => ({}));
        for (const old of (Array.isArray(body.delete) ? body.delete : [])) {
          if (old.messageId) await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages/${old.messageId}`, { method: "DELETE", headers }).catch(() => {});
        }
        const content = [
          "✈️ **Wotan' Registration — start here** ✈️",
          "",
          "Click the green button below and enter your exact in-game nickname.",
        ].join("\n");
        const res = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, {
          method: "POST", headers,
          body: JSON.stringify({ flags: 32768, components: [{ type: 17, accent_color: 0xFFFFFF, components: [
            { type: 10, content },
            { type: 1, components: [{ type: 2, style: 3, label: "✍️ Enter your nickname", custom_id: "register:entry" }] },
          ] }], allowed_mentions: { parse: [] } }),
        });
        const msg = await res.json().catch(() => ({}));
        return Response.json({ ok: res.ok, channel: channel.name, channelId: channel.id, messageId: msg.id || null, status: res.status, error: res.ok ? null : JSON.stringify(msg).slice(0, 500) }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
      }
    }
    if (request.method === "POST" && requestUrl.pathname === "/internal/post-car-menus") {
      if (!constantTimeTextEqual(request.headers.get("X-Wotan-Discord-DB-Key"), env.DISCORD_DB_KEY || "")) {
        return new Response("Unauthorized", { status: 401 });
      }
      try {
        const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
        const guildId = "1568238397317718148";
        const channels = await fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/channels`, headers);
        const textChannels = (channels || []).filter((c) => c.type === 0);
        const findChannel = (names) => textChannels.find((c) => names.some((n) => String(c.name || "").toLowerCase().includes(n)));
        const body = await request.json().catch(() => ({}));
        for (const old of (Array.isArray(body.delete) ? body.delete : [])) {
          if (old.channelId && old.messageId) {
            await fetch(`https://discord.com/api/v10/channels/${old.channelId}/messages/${old.messageId}`, { method: "DELETE", headers }).catch(() => {});
          }
        }
        const findExact = (needle, exclude) => textChannels.find((c) => { const n = String(c.name || "").toLowerCase(); return n.includes(needle) && (!exclude || !n.includes(exclude)); });
        const targets = [
          { slot: "primary", game: "NFSU 2", channel: findExact("docks-nfsu2") || findChannel(["garage", "garagem", "docks"]), title: "🚗 **Wotan' Docks Importation — choose your MAIN car** 🚗\nSelect your main car from NFSU 2. Your car role updates instantly." },
          { slot: "backup", game: "NFSU 2", channel: findChannel(["backup"]), title: "🚗 **Wotan' Docks Importation — choose your BACKUP car** 🚗\nSelect your backup car from NFSU 2. Set your main car in the docks channel first." },
          { slot: "primary", game: "NFSU", channel: findExact("docks-nfsu", "nfsu2"), title: "🚗 **Wotan' Docks Importation — choose your MAIN car** 🚗\nSelect your main car from NFSU. Your car role updates instantly." },
          { slot: "primary", game: "MW", channel: findExact("docks-mw"), title: "🚗 **Wotan' Docks Importation — choose your MAIN car** 🚗\nSelect your main car from MW. Your car role updates instantly." },
        ];
        const posted = [];
        for (const target of targets) {
          if (!target.channel) { posted.push({ slot: target.slot, error: "channel not found" }); continue; }
          const games = [
            { game: target.game, groups: CAR_MENU_GROUPS.filter((g) => g.game === target.game) },
          ];
          const containerComponents = [{ type: 10, content: target.title }];
          for (const entry of games) {
            containerComponents.push({ type: 10, content: `**${entry.game}**` });
            for (const group of entry.groups) containerComponents.push(carMenuRow(target.slot, group));
          }
          const res = await fetch(`https://discord.com/api/v10/channels/${target.channel.id}/messages`, {
            method: "POST", headers,
            body: JSON.stringify({
              flags: 32768,
              components: [{ type: 17, accent_color: target.slot === "backup" ? 0x60A5FA : 0x1E3A8A, components: containerComponents }],
              allowed_mentions: { parse: [] },
            }),
          });
          const msg = await res.json().catch(() => ({}));
          posted.push({ slot: target.slot, channel: target.channel.name, channelId: target.channel.id, messageId: msg.id || null, status: res.status, error: res.ok ? null : JSON.stringify(msg).slice(0, 500) });
        }
        return Response.json({ ok: true, posted, channels: textChannels.map((c) => c.name) }, { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        return Response.json({ ok: false, error: String(error.message || error) }, { status: 502 });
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
      if (["nickname", "country"].includes(body.data?.name)
          && String(body.channel_id || "") !== "1583199126856929470"
          && !String(body.channel?.name || "").toLowerCase().includes("_1_registration")) {
        return Response.json({ type: 8, data: { choices: [] } });
      }
      if (body.data?.name === "country") {
        const typed = String(body.data.options?.find((option) => option.focused)?.value || "").toLowerCase().trim();
        const matches = COUNTRIES.filter((c) => c.toLowerCase().includes(typed)).slice(0, 25).map((c) => ({ name: c, value: c }));
        return Response.json({ type: 8, data: { choices: matches } });
      }
      if (body.data?.name === "nickname") {
        const typed = String(body.data.options?.find((option) => option.focused)?.value || "").trim();
        try {
          const response = await nicknameDatabaseStub(env).fetch("https://nickname-db/search-nicknames", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: typed }),
          });
          const result = await response.json().catch(() => ({}));
          const choices = (Array.isArray(result.nicknames) ? result.nicknames : [])
            .slice(0, 25).map((nickname) => ({ name: String(nickname).slice(0, 100), value: String(nickname).slice(0, 100) }));
          return Response.json({ type: 8, data: { choices } });
        } catch {
          return Response.json({ type: 8, data: { choices: [] } });
        }
      }
      if (["car", "backup", "garage"].includes(body.data?.name)) {
        const typed = String(body.data.options?.find((option) => option.focused)?.value || "").trim().toLowerCase();
        const matches = U2_MENU_CARS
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

    // 2a. Registration entry: button opens the nickname+country form
    if (body.type === 3 && body.data?.custom_id === "register:entry") {
      return Response.json({
        type: 9,
        data: {
          custom_id: "register:submit",
          title: "Wotan' Registration",
          components: [
            { type: 1, components: [{ type: 4, custom_id: "nickname", label: "Your in-game nickname (exact)", style: 1, required: true, min_length: 2, max_length: 60, placeholder: "writenickname_here" }] },
            { type: 1, components: [{ type: 4, custom_id: "country", label: "Your country (blank if already known)", style: 1, required: false, max_length: 60, placeholder: "Brazil - leave blank if we already know it" }] },
          ],
        },
      });
    }
    if (body.type === 5 && body.data?.custom_id === "register:submit") {
      const guildId = body.guild_id;
      const userId = body.member?.user?.id || body.user?.id || "";
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      const fields = {};
      for (const row of body.data.components || []) {
        for (const comp of row.components || []) fields[comp.custom_id] = String(comp.value || "").trim();
      }
      ctx.waitUntil((async () => {
        try {
          const gameNick = fields.nickname || "";
          let chosenCountry = canonicalCountryName(fields.country || "");
          if (!gameNick) throw new Error("Enter your exact in-game nickname.");
          if (fields.country && (!chosenCountry || !COUNTRY_SET.has(chosenCountry))) throw new Error(`Country "${fields.country}" not recognized. Write it in English, e.g. Brazil, Philippines, Russia.`);
          if (excommDecision(userId, gameNick).quarantine) throw new Error("This nickname is EXCOMMUNICADO. Registration is blocked.");
          const definedCountryPromise = lookupDefinedCountryByGametag(gameNick);
          const claim = await reserveMappedNickname(env, gameNick, userId);
          if (claim.conflict || claim.secondary) {
            const alerted = await alertNicknameConflict(guildId, userId, claim, headers, "Tried to define this nickname in the registration form.");
            throw new Error(`This nickname is already registered by another player. Only the first registered account can use it.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
          }
          if (!claim.ok) throw new Error(claim.error || "This nickname is not in the mapped player database. Check the exact spelling from your NFSU2 friend list.");
          const exactNickname = claim.nickname;
          const definedCountry = exactNickname.toLocaleLowerCase("en-US") === gameNick.toLocaleLowerCase("en-US")
            ? await definedCountryPromise
            : await lookupDefinedCountryByGametag(exactNickname);
          const resolvedCountry = resolveRegistrationCountry(definedCountry, chosenCountry);
          if (!resolvedCountry.country) throw new Error("Country is required for this nickname: write it in English, e.g. Brazil, Philippines, Russia.");
          chosenCountry = resolvedCountry.country;
          const countryNote = resolvedCountry.fromDatabase ? ` Country already on file: ${chosenCountry} - no need to set it again.` : "";
          if (claim.nicknameChanged) await alertNicknameChange(guildId, userId, claim, headers, "Changed nickname in the registration form.");
          const firstClaimLock = claim.nicknameChanged ? null : await applyFirstClaimSiteLock(env, guildId, userId, claim, headers, "First Discord registration in the registration form.").catch((error) => { console.error("First-claim site lock check failed:", error.message || error); return null; });
          const [roles, member] = await Promise.all([
            fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
            fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
          ]);
          const tagRoleName = `${GAMETAG_PREFIX}${exactNickname}`;
          let tagRole = roles.find((role) => role.name === tagRoleName) || await ensureCleanGuildRole(guildId, tagRoleName, roles, headers);
          if (!tagRole) throw new Error("Could not create the GameTag role. Check the bot role hierarchy.");
          let countryRole = roles.find((role) => role.name === chosenCountry);
          if (!countryRole) {
            const legacyRole = roles.find((role) => canonicalCountryName(role.name) === chosenCountry && isLegacyPrefixedCountryRole(role.name));
            if (legacyRole) {
              const renameRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, { method: "PATCH", headers, body: JSON.stringify({ name: chosenCountry }) });
              if (renameRes.ok) { legacyRole.name = chosenCountry; countryRole = legacyRole; }
            }
          }
          if (!countryRole) {
            const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { method: "POST", headers, body: JSON.stringify({ name: chosenCountry, mentionable: false }) });
            if (!createRes.ok) throw new Error(`Could not create the country role (${createRes.status}).`);
            countryRole = await createRes.json();
            roles.push(countryRole);
          }
          for (const role of [tagRole, countryRole]) {
            const protection = await protectRegistrationRoleFromCarl(guildId, role.id, headers);
            if (!protection.ok) throw new Error(`Could not protect the registration roles. ${protection.reason}`);
          }
          const roleIds = new Set((member.roles || []).map(String));
          for (const role of roles) {
            if (!roleIds.has(String(role.id))) continue;
            if (role.name.startsWith(GAMETAG_PREFIX) && role.name !== tagRoleName) roleIds.delete(String(role.id));
            if (COUNTRY_NAME_SET.has(countryNameFromRole(role.name)) && role.name !== chosenCountry) roleIds.delete(String(role.id));
          }
          roleIds.add(String(tagRole.id));
          roleIds.add(String(countryRole.id));
          const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
            method: "PATCH", headers, body: JSON.stringify({ roles: Array.from(roleIds) }),
          });
          if (!patchRes.ok) throw new Error(`Could not assign registration roles (${patchRes.status}). Check the bot role hierarchy.`);
          await editDeferredInteraction(body.application_id, body.token, { "Content-Type": "application/json" },
            `✅ **${exactNickname}** (${chosenCountry}) registered. Finishing checks…`);
          const bypass = await checkSiteVerifiedBypass(env, userId, claim).catch((error) => { console.error("Site verified bypass check failed:", error.message || error); return { bypass: false, reason: "check_failed" }; });
          let bypassGranted = false;
          if (bypass.bypass || bypass.ensureRacer) {
            bypassGranted = await grantSiteVerifiedRacer(env, guildId, userId, headers, exactNickname)
              .then(() => true)
              .catch((error) => { console.error("Site verified bypass grant failed:", error.message || error); return false; });
          }
          const visa = bypassGranted ? { assigned: false, bypassRacer: true }
            : await syncVisaPassRole(guildId, userId, headers, env).catch((error) => { console.error("Entry VISA sync failed:", error.message || error); return { assigned: false }; });
          await syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((error) => console.error("Entry profile sync failed:", error.message || error));
          await editDeferredInteraction(body.application_id, body.token, { "Content-Type": "application/json" },
            (bypassGranted
              ? siteVerifiedBypassMessage(exactNickname, chosenCountry)
              : visa.assigned
                ? `✅ **${exactNickname}** (${chosenCountry}) registered. **VISA PASS** is active — ROOM 2 is open, move to the docks and select your car.`
                : `✅ **${exactNickname}** (${chosenCountry}) registered. If ROOM 2 does not open in a minute, run /check_registration.`)
            + countryNote
            + (firstClaimLock?.resetLockedUntil ? `\n🔒 This nickname already had a site account, so **/reset_password is locked for 7 days** (until <t:${Math.floor(firstClaimLock.resetLockedUntil / 1000)}:F>) while moderation reviews the dispute alert.` : ""));
        } catch (error) {
          console.error("Registration entry failed:", error.message || error);
          await editDeferredInteraction(body.application_id, body.token, { "Content-Type": "application/json" },
            `❌ ${String(error.message || error).slice(0, 500)}`);
        }
      })());
      return Response.json({ type: 5, data: { flags: 64 } });
    }

    // 2b. Car dropdown selection (garage/backup menus)
    if (body.type === 3 && String(body.data?.custom_id || "").startsWith("carsel:")) {
      const [, slotRaw] = String(body.data.custom_id).split(":");
      const slot = slotRaw === "backup" ? "backup" : "primary";
      const carInput = String(body.data.values?.[0] || "");
      const guildId = body.guild_id;
      const userId = body.member?.user?.id || body.user?.id || "";
      const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
      if (body.member?.user?.bot) {
        return Response.json({ type: 4, data: { content: "❌ Bot accounts cannot claim car roles.", flags: 64 } });
      }
      ctx.waitUntil((async () => {
        try {
          const result = await applyMemberCarSlot(guildId, userId, carInput, headers, env, slot);
          await editDeferredInteraction(body.application_id, body.token, { "Content-Type": "application/json" },
            slot === "backup"
              ? `✅ **${result.nickname}**, your BACKUP car is now **${result.car}**.`
              : `✅ **${result.nickname}**, your MAIN car is now **${result.car}**. Set your second model in the backup channel.`);
        } catch (error) {
          await editDeferredInteraction(body.application_id, body.token, { "Content-Type": "application/json" },
            `❌ ${String(error.message || error).slice(0, 500)}`);
        }
      })());
      return Response.json({ type: 5, data: { flags: 64 } });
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

      if (body.member?.user?.bot && ["nickname", "gametag", "country", "garage", "car", "backup", "main_car", "backup_car", "reset_password", "reset_my_password", "spotify"].includes(cmd)) {
        return Response.json({ type: 4, data: { content: "❌ Bot accounts cannot claim player access roles or password reset tokens.", flags: 64 } });
      }

      // Registration room lock: /gametag and /nationality work ONLY in the
      // registration channel, and NO other bot command works in that channel.
      {
        const channelId = String(body.channel_id || "");
        const channelName = String(body.channel?.name || "").toLowerCase();
        const isRegistration = channelId === "1583199126856929470" || channelName.includes("_1_registration");
        const isRegistrationCmd = ["nickname", "gametag", "country"].includes(cmd);
        if (isRegistrationCmd && !isRegistration) {
          return Response.json({ type: 4, data: { content: "❌ Use this command exclusively in the **_1_registration** channel.", flags: 64 } });
        }
        if (isRegistration && !isRegistrationCmd) {
          return Response.json({ type: 4, data: { content: "❌ Only `/nickname`, `/gametag` and `/country` work in this channel.", flags: 64 } });
        }
      }

      if (cmd === "main_car" || cmd === "backup_car") {
        const appId = body.application_id;
        const interactionToken = body.token;
        const channelId = String(body.channel_id || "").trim();
        const slot = cmd === "backup_car" ? "backup" : "main";
        const slotLabel = slot === "backup" ? "BACKUP CAR" : "MAIN CAR";
        const attId = String(body.data.options?.find((o) => o.name === "file")?.value || "").trim();
        const attachment = body.data.resolved?.attachments?.[attId] || null;
        if (!guildId || !userId || !appId || !interactionToken) {
          return Response.json({ type: 4, data: { content: "❌ Run this command inside the Wotan Race Discord server.", flags: 64 } });
        }
        if (!attachment || !attachment.url) {
          return Response.json({ type: 4, data: { content: "❌ Attach your `.nfsbuild.json` file (max 64 KB).", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            const fname = String(attachment.filename || "").trim();
            if (!/\.(json|nfsbuild)$/i.test(fname)) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ Only `.nfsbuild.json` / `.json` blueprint files are accepted.");
              return;
            }
            if (Number(attachment.size || 0) <= 0 || Number(attachment.size || 0) > 65536) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ File size invalid (${attachment.size || 0} bytes). Maximum allowed: **64 KB**.`);
              return;
            }
            const attUrl = new URL(String(attachment.url));
            if (attUrl.protocol !== "https:" || !["cdn.discordapp.com", "media.discordapp.net"].includes(attUrl.hostname.toLowerCase())) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ Blocked untrusted attachment URL.");
              return;
            }
            const [roles, member] = await Promise.all([
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
            ]);
            const memberRoles = new Set((member.roles || []).map(String));
            const gameTagRole = roles.find((r) => memberRoles.has(String(r.id)) && gameTagFromRoleName(r.name));
            const registeredGameTag = gameTagRole ? gameTagFromRoleName(gameTagRole.name) : "";
            if (!registeredGameTag) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, "❌ Register your in-game nickname first with `/gametag` (and issue your Driver License) before uploading a car blueprint.");
              return;
            }
            const claim = await reserveMappedNickname(env, registeredGameTag, userId);
            if (!claim.ok || !claim.nickname) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Could not verify ownership of GameTag **${registeredGameTag}**: ${claim.error || "claim mismatch."}`);
              return;
            }
            const dlRes = await fetch(attUrl.toString(), { redirect: "manual" });
            if (!dlRes.ok) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Could not download attachment from Discord CDN (HTTP ${dlRes.status}).`);
              return;
            }
            const rawText = await dlRes.text();
            const checked = validateNfsBuildStrict(rawText);
            if (!checked.ok) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ **Invalid .nfsbuild.json:** ${checked.error}`);
              return;
            }
            const payloadRaw = JSON.stringify({
              action: "discordSavePlayerCarBlueprint",
              nickname: claim.nickname,
              discordId: userId,
              slot,
              blueprint: checked.blueprint,
              issuedAt: Date.now(),
              nonce: crypto.randomUUID(),
            });
            const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
            const saveRes = await fetch(APPS_SCRIPT_SYNC_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "discordSavePlayerCarBlueprint", payload: payloadRaw, signature }),
              redirect: "follow",
            });
            const saveText = await saveRes.text();
            let saved;
            try { saved = JSON.parse(saveText); } catch { saved = { ok: false, error: saveText.slice(0, 300) }; }
            if (!saveRes.ok || !saved.ok) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ **Not updated:** ${saved.error || ("HTTP " + saveRes.status)}`);
              return;
            }
            const nextDateStr = String(saved.nextChangeAt || "").slice(0, 16).replace("T", " ") + " UTC";
            const msg = [
              `✅ **${slotLabel} updated on wotanrace.org for \`${saved.nickname}\`!**`,
              `• **Car:** ${saved.entry?.carLabel || checked.carLabel} (\`${checked.carId}\`)`,
              `• **Plate:** \`${saved.entry?.plate || checked.plate}\` · **Rating:** ${saved.entry?.rating ?? checked.rating}/27`,
              `• **3D Preview:** https://www.wotanrace.org/garage/?driver=${encodeURIComponent(saved.nickname)}&slot=${slot}`,
              "",
              `⚠️ **7-DAY LOCK ALERT:** You cannot change your **${slotLabel}** again until **${nextDateStr}** (7 days cooldown).`,
            ].join("\n");
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, msg);
            if (channelId) {
              await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
                method: "POST",
                headers,
                body: JSON.stringify({
                  content: `🚗 <@${userId}> (**${saved.nickname}**) updated **${slotLabel}** → **${saved.entry?.carLabel || checked.carLabel}** (\`${checked.plate}\`) on wotanrace.org! Next change allowed after 7 days.`,
                  allowed_mentions: { parse: [] },
                }),
              }).catch(() => {});
            }
          } catch (err) {
            console.error(`/${cmd} failed:`, err.message || err);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ Blueprint upload failed: ${err.message || err}`);
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      if (cmd === "reset_my_password") {
        return Response.json({ type: 4, data: { content: "❌ This command was removed. Use the single command **/reset_password** inside the **#_reset_password** channel.", flags: 64 } });
      }

      if (cmd === "reset_password") {
        const appId = body.application_id;
        const interactionToken = body.token;
        const channelId = String(body.channel_id || "").trim();
        if (!appId || !interactionToken || !userId || !guildId || !channelId) {
          return Response.json({ type: 4, data: { content: "❌ Run this command inside the **#_reset_password** channel on the server.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            const channelInfo = await resolveChannelInfo(channelId, body.channel, headers);
            const isTextChannel = channelInfo.type === 0;
            if (!isTextChannel || !isResetPasswordChannelName(channelInfo.name)) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                "❌ `/reset_password` works **exclusively** inside the **#_reset_password** channel."
              );
              return;
            }
            const [roles, member] = await Promise.all([
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
            ]);
            const memberRoleIds = new Set((member.roles || []).map(String));
            const gameTags = [...new Set(roles.filter((r) => memberRoleIds.has(String(r.id)) && gameTagFromRoleName(r.name)).map((r) => gameTagFromRoleName(r.name)))];
            if (!gameTags.length) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                "❌ Register your exact in-game nickname first with `/nickname` in the registration channel before requesting a password reset token."
              );
              return;
            }
            if (gameTags.length > 1) {
              const alerted = await alertDoombot(guildId, headers, {
                title: "Multiple GameTags on one account — reset blocked",
                nickname: gameTags.join(" / "),
                attemptUserId: userId,
                primaryUserId: null,
                action: "Tried /reset_password while holding more than one GameTag role.",
                result: "BLOCKED — no password reset token generated.",
              });
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ Your account holds more than one GameTag (${gameTags.map((t) => `**${t}**`).join(", ")}). Password reset is blocked until moderation fixes this.${alerted ? " A DOOMBOT alert was sent to moderation." : ""}`);
              return;
            }
            const registeredGameTag = gameTags[0];
            if (registeredGameTag.trim().toLowerCase() === "wotan_race") {
              await alertDoombot(guildId, headers, {
                title: "Reset attempt on the reserved Wotan_Race account",
                nickname: registeredGameTag,
                attemptUserId: userId,
                primaryUserId: null,
                action: "Tried /reset_password with the Wotan_Race GameTag.",
                result: "BLOCKED — Wotan_Race authenticates via Gmail only; no token generated.",
              });
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                "❌ Password reset is permanently disabled for the Wotan_Race account (Gmail authentication only).");
              return;
            }
            const claim = await reserveMappedNickname(env, registeredGameTag, userId);
            if (claim.conflict || claim.secondary) {
              const alerted = await alertNicknameConflict(guildId, userId, claim, headers, "Tried /reset_password for a nickname first registered by another account.");
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ This nickname is already registered by another player. Password reset is only available to the first registered account.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
              return;
            }
            if (!claim.ok || !claim.nickname) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                `❌ Could not verify ownership of GameTag **${registeredGameTag}**: ${claim.error || "claim mismatch."}`
              );
              return;
            }
            const primaryCheck = await checkNicknameClaimPrimary(env, claim.nickname, userId);
            if (!primaryCheck.isPrimary) {
              const alerted = await alertNicknameConflict(guildId, userId, { nickname: claim.nickname, primaryDiscordId: primaryCheck.primaryDiscordId || null }, headers, "Tried /reset_password without being the first registered account.");
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ This nickname was first registered by another Discord account. Password reset is only available to that first registered account.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
              return;
            }
            let effectiveClaim = claim;
            if (!claim.resetLockedUntil && !primaryCheck.resetLockedUntil) {
              try {
                effectiveClaim = await applyFirstClaimSiteLock(env, guildId, userId, { ...claim, claimedAt: claim.claimedAt || primaryCheck.claimedAt }, headers, "First Discord registration tried /reset_password.");
              } catch (error) {
                const claimedAt = Number(claim.claimedAt || primaryCheck.claimedAt || 0);
                if (claimedAt >= FIRST_CLAIM_SITE_LOCK_RULE_START && Date.now() - claimedAt < 7 * 24 * 60 * 60 * 1000) {
                  await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                    "❌ Could not verify whether this nickname already has a site account, so no reset token was generated. Try again in a few minutes.");
                  return;
                }
                console.error("First-claim site lock check failed (legacy claim):", error.message || error);
              }
            }
            const lockedUntil = Number(effectiveClaim.resetLockedUntil || primaryCheck.resetLockedUntil || 0);
            if (lockedUntil > Date.now()) {
              const lockClaim = { ...effectiveClaim, resetLockedUntil: lockedUntil, previousNickname: effectiveClaim.previousNickname || primaryCheck.resetLock?.previousNickname || null, resetLock: effectiveClaim.resetLock || primaryCheck.resetLock || null };
              const alerted = await alertNicknameChange(guildId, userId, lockClaim, headers, claim.nicknameChanged
                ? "Changed nickname and immediately tried /reset_password for the new nickname."
                : lockClaim.resetLock?.reason === "first_claim_existing_site_account"
                  ? "Tried /reset_password during the 7-day first-registration dispute lock (site account already existed)."
                  : "Tried /reset_password during the 7-day nickname-change lock.");
              const lockReasonText = lockClaim.resetLock?.reason === "first_claim_existing_site_account"
                ? "This nickname already had a site account before this Discord registration, so password reset is locked for **7 days from registration** while moderation reviews the dispute."
                : "You changed your nickname, so password reset is locked. This resource is only available **7 days after the nickname change** on Discord.";
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ ${lockReasonText}\nAvailable again: <t:${Math.floor(lockedUntil / 1000)}:F> (<t:${Math.floor(lockedUntil / 1000)}:R>).${alerted ? "\nA DOOMBOT alert was also sent to moderation to review the reason." : ""}`);
              return;
            }
            const result = await requestPlayerPasswordResetCode(claim.nickname, userId, env, "reset_my_password");
            ctx.waitUntil(reconcileSiteDiscordLinks(env).catch((error) => console.error("Post-reset reconcile failed:", error.message || error)));
            const msg = [
              `🔐 **Your one-time password reset token for \`${result.nickname}\`:**`,
              `\`\`\`\n${result.code}\n\`\`\``,
              "**How to set your password / first login:**",
              "1. Go to https://www.wotanrace.org/ → click **LOGIN** → open the **CODE** tab.",
              `2. Enter your exact nickname **${result.nickname}** and paste the code above.`,
              "3. Click **VERIFY CODE >>>** → create your new password (**CREATE PASSWORD >>>**).",
              "",
              "⚠️ Only visible to you. Limit: **1 self-service token per week (7 days)**. Valid once until redeemed or replaced by a new token."
            ].join("\n");
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, msg);
            await recordRollingCounter(env, headers, "reset_password", channelId, userId, result.nickname);
          } catch (error) {
            console.error("/reset_password failed:", error.message || error);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `❌ Could not generate your reset token. ${error.message || error}`
            );
          }
        })());
        return Response.json({ type: 5, data: { flags: 64 } });
      }

      if (cmd === "spotify") {
        const appId = body.application_id;
        const interactionToken = body.token;
        const channelId = String(body.channel_id || "").trim();
        if (!appId || !interactionToken || !userId || !guildId || !channelId) {
          return Response.json({ type: 4, data: { content: "❌ Run this command inside the **#_spotify** channel on the server.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            const channelInfo = await resolveChannelInfo(channelId, body.channel, headers);
            const isTextChannel = channelInfo.type === 0;
            if (!isTextChannel || !isSpotifyChannelName(channelInfo.name)) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                "❌ `/spotify` works **exclusively** inside the **#_spotify** channel."
              );
              return;
            }
            const [roles, member] = await Promise.all([
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/roles`, headers),
              fetchDiscordJson(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, headers),
            ]);
            const memberRoleIds = new Set((member.roles || []).map(String));
            const gameTags = [...new Set(roles.filter((r) => memberRoleIds.has(String(r.id)) && gameTagFromRoleName(r.name)).map((r) => gameTagFromRoleName(r.name)))];
            if (!gameTags.length) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                "❌ Register your exact in-game nickname first with `/nickname` in the registration channel before setting your Spotify track."
              );
              return;
            }
            if (gameTags.length > 1) {
              const alerted = await alertDoombot(guildId, headers, {
                title: "Multiple GameTags on one account — Spotify track blocked",
                nickname: gameTags.join(" / "),
                attemptUserId: userId,
                primaryUserId: null,
                action: "Tried /spotify while holding more than one GameTag role.",
                result: "BLOCKED — no Spotify track saved.",
              });
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ Your account holds more than one GameTag (${gameTags.map((t) => `**${t}**`).join(", ")}). Setting your Spotify track is blocked until moderation fixes this.${alerted ? " A DOOMBOT alert was sent to moderation." : ""}`);
              return;
            }
            const registeredGameTag = gameTags[0];
            const claim = await reserveMappedNickname(env, registeredGameTag, userId);
            if (claim.conflict || claim.secondary) {
              const alerted = await alertNicknameConflict(guildId, userId, claim, headers, "Tried /spotify for a nickname first registered by another account.");
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ This nickname is already registered by another player. Setting the Spotify track is only available to the first registered account.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
              return;
            }
            if (!claim.ok || !claim.nickname) {
              await editDeferredInteraction(
                appId,
                interactionToken,
                { "Content-Type": "application/json" },
                `❌ Could not verify ownership of GameTag **${registeredGameTag}**: ${claim.error || "claim mismatch."}`
              );
              return;
            }
            const primaryCheck = await checkNicknameClaimPrimary(env, claim.nickname, userId);
            if (!primaryCheck.isPrimary) {
              const alerted = await alertNicknameConflict(guildId, userId, { nickname: claim.nickname, primaryDiscordId: primaryCheck.primaryDiscordId || null }, headers, "Tried /spotify without being the first registered account.");
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                `❌ This nickname was first registered by another Discord account. Setting the Spotify track is only available to that first registered account.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
              return;
            }
            const linkInput = String(body.data.options?.find((option) => option.name === "link")?.value || "");
            const spotifyUrl = canonicalSpotifyTrackUrl(linkInput);
            if (!spotifyUrl) {
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
                "❌ Paste one Spotify **track** link: `https://open.spotify.com/track/...` — albums, playlists and other services are not accepted.");
              return;
            }
            const payloadRaw = JSON.stringify({
              action: "discordSaveSpotifyTrack",
              nickname: claim.nickname,
              discordId: userId,
              spotifyUrl,
              issuedAt: Date.now(),
              nonce: crypto.randomUUID(),
            });
            const signature = await signRegistrationPayload(payloadRaw, env.DISCORD_SYNC_HMAC_SECRET);
            const saveRes = await fetch(APPS_SCRIPT_SYNC_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "discordSaveSpotifyTrack", payload: payloadRaw, signature }),
              redirect: "follow",
            });
            const saveText = await saveRes.text();
            let saved;
            try { saved = JSON.parse(saveText); } catch { saved = { ok: false, error: saveText.slice(0, 300) }; }
            const nextMs = Number(saved.nextChangeAtMs || 0) || (saved.nextChangeAt ? Date.parse(saved.nextChangeAt) : 0);
            const nextText = nextMs > 0 ? `<t:${Math.floor(nextMs / 1000)}:F> (<t:${Math.floor(nextMs / 1000)}:R>)` : "";
            if (!saveRes.ok || !saved.ok) {
              const cooldownText = (saved.cooldown || nextText)
                ? `❌ **Spotify track not changed:** you already changed your track this week. Limit: **1 change per week (7 days)**.${nextText ? `\nNext change available: ${nextText}.` : ""}`
                : `❌ **Spotify track not saved:** ${saved.error || ("HTTP " + saveRes.status)}`;
              await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, cooldownText);
              return;
            }
            const savedUrl = canonicalSpotifyTrackUrl(saved.spotifyUrl || spotifyUrl) || spotifyUrl;
            const msg = [
              `🎧 **Spotify track saved for \`${saved.nickname || claim.nickname}\`!**`,
              `• **Track:** ${savedUrl}`,
              "• **Profile:** https://www.wotanrace.org/profile/",
              "",
              `⚠️ Limit: **1 track change per week (7 days)**.${nextText ? ` Next change available: ${nextText}.` : ""}`
            ].join("\n");
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, msg);
            // Identical track: backend ok:true + unchanged:true, no real
            // change and no cooldown consumed, so it must not count.
            if (saved.unchanged !== true) {
              await recordRollingCounter(env, headers, "spotify", channelId, userId, saved.nickname || claim.nickname);
            }
          } catch (error) {
            console.error("/spotify failed:", error.message || error);
            await editDeferredInteraction(
              appId,
              interactionToken,
              { "Content-Type": "application/json" },
              `❌ Could not save your Spotify track. ${error.message || error}`
            );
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
            if (nicknameClaim.conflict || nicknameClaim.secondary) {
              const alerted = await alertNicknameConflict(guildId, targetMember.user.id, nicknameClaim, headers, `Admin/LineUp tried to apply this nickname with /set_profile (requested by <@${userId}>).`);
              throw new Error(`This nickname is already registered by another player. Only the first registered account can use it.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
            }
            if (!nicknameClaim.ok) throw new Error(nicknameClaim.error || "The GameTag is not in the mapped player database.");
            if (nicknameClaim.nicknameChanged) await alertNicknameChange(guildId, targetMember.user.id, nicknameClaim, headers, `Nickname changed via /set_profile (requested by <@${userId}>).`);
            else await applyFirstClaimSiteLock(env, guildId, targetMember.user.id, nicknameClaim, headers, `First Discord registration via /set_profile (requested by <@${userId}>).`).catch((error) => console.error("First-claim site lock check failed:", error.message || error));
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
        if (!U2_COMMAND_CAR_SET.has(carKey)) {
          const known = CAR_KEYWORDS.includes(carKey);
          return Response.json({ type: 4, data: { content: known
            ? `❌ **${carModelName(carKey)}** is not on the NFSU 2 docks list. /car and /backup only accept the 25 NFSU 2 models — pick one from the autocomplete. Your current car role was not changed.`
            : "Type or select a model from the NFSU 2 list (25 models); do not include the brand.", flags: 64 } });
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
      if (cmd === "country") {
        const chosenCountry = canonicalCountryName(body.data.options?.[0]?.value);

        if (!chosenCountry || !COUNTRY_SET.has(chosenCountry)) {
          return Response.json({
            type: 4,
            data: { content: "❌ - country is missing in the database", flags: 64 }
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
            const gameTagRole = roles.find((role) => memberRoleIds.has(String(role.id)) && gameTagFromRoleName(role.name));
            const registeredGameTag = gameTagRole ? gameTagFromRoleName(gameTagRole.name) : null;
            if (registeredGameTag) {
              const definedCountry = await lookupDefinedCountryByGametag(registeredGameTag);
              if (definedCountry.country && definedCountry.country !== chosenCountry) {
                throw new Error(`Country already on file for ${registeredGameTag}: ${definedCountry.country}. Registration cannot overwrite it; say CHANGE COUNTRY in the game chat first if it must change.`);
              }
            }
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
              ? `✅ - Country defined: ${chosenCountry} - ${countryFlag(chosenCountry)} - VISA PASS\n✅ - Move to <#1582156353084850236> to import your CAR !`
              : `✅ - Country defined: ${chosenCountry} - ${countryFlag(chosenCountry)}`;
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, content);
          } catch (error) {
            console.error("/country failed:", error.message || error);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ - ${String(error.message || error).slice(0, 120)}`);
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
      if (cmd === "nickname" || cmd === "gametag") {
        const gameNick = String(body.data.options?.find((option) => option.name === "nickname")?.value || body.data.options?.[0]?.value || "").trim();
        const countryInput = String(body.data.options?.find((option) => option.name === "country")?.value || "").trim();
        let chosenCountry = canonicalCountryName(countryInput);
        const appId = body.application_id;
        const interactionToken = body.token;
        if (!gameNick || !guildId || !userId || !appId || !interactionToken) {
          return Response.json({ type: 4, data: { content: "Enter the exact in-game nickname shown in your NFSU2 friend list.", flags: 64 } });
        }
        ctx.waitUntil((async () => {
          try {
            if (countryInput && (!chosenCountry || !COUNTRY_SET.has(chosenCountry))) throw new Error(`Country "${countryInput}" not recognized. Pick your country from the autocomplete list.`);
            if (excommDecision(userId, gameNick).quarantine) throw new Error("This nickname is EXCOMMUNICADO. Registration is blocked.");
            const definedCountryPromise = lookupDefinedCountryByGametag(gameNick);
            const claim = await reserveMappedNickname(env, gameNick, userId);
            if (claim.conflict || claim.secondary) {
              const alerted = await alertNicknameConflict(guildId, userId, claim, headers, "Tried to define this nickname with /nickname.");
              throw new Error(`This nickname is already registered by another player. Only the first registered account can use it.${alerted ? " A DOOMBOT alert was sent to moderation (identity dispute review)." : ""}`);
            }
            if (!claim.ok) throw new Error(claim.error || "This nickname is not in the mapped player database.");
            const exactNickname = claim.nickname;
            const definedCountry = exactNickname.toLocaleLowerCase("en-US") === gameNick.toLocaleLowerCase("en-US")
              ? await definedCountryPromise
              : await lookupDefinedCountryByGametag(exactNickname);
            const resolvedCountry = resolveRegistrationCountry(definedCountry, chosenCountry);
            chosenCountry = resolvedCountry.country;
            const countryNote = resolvedCountry.fromDatabase ? `\n✅ - Country already on file: ${chosenCountry} - no need to set /country.` : "";
            if (claim.nicknameChanged) await alertNicknameChange(guildId, userId, claim, headers, "Changed nickname with /nickname.");
            const firstClaimLock = claim.nicknameChanged ? null : await applyFirstClaimSiteLock(env, guildId, userId, claim, headers, "First Discord registration with /nickname.").catch((error) => { console.error("First-claim site lock check failed:", error.message || error); return null; });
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
            let countryRole = chosenCountry ? roles.find((role) => role.name === chosenCountry) : null;
            if (chosenCountry && !countryRole) {
              const legacyRole = roles.find((role) => canonicalCountryName(role.name) === chosenCountry && isLegacyPrefixedCountryRole(role.name));
              if (legacyRole) {
                const renameRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles/${legacyRole.id}`, { method: "PATCH", headers, body: JSON.stringify({ name: chosenCountry }) });
                if (renameRes.ok) { legacyRole.name = chosenCountry; countryRole = legacyRole; }
              }
            }
            if (chosenCountry && !countryRole) {
              const createRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { method: "POST", headers, body: JSON.stringify({ name: chosenCountry, mentionable: false }) });
              if (!createRes.ok) throw new Error(`Could not create the country role (${createRes.status}).`);
              countryRole = await createRes.json();
              roles.push(countryRole);
            }
            if (countryRole) {
              const countryProtection = await protectRegistrationRoleFromCarl(guildId, countryRole.id, headers);
              if (!countryProtection.ok) throw new Error(`Could not protect the country role. ${countryProtection.reason}`);
            }
            const roleIds = new Set((member.roles || []).map(String));
            for (const role of roles) {
              if (!roleIds.has(String(role.id))) continue;
              if (role.name.startsWith(GAMETAG_PREFIX) && role.name !== tagRoleName) roleIds.delete(String(role.id));
              if (chosenCountry && COUNTRY_NAME_SET.has(countryNameFromRole(role.name)) && role.name !== chosenCountry) roleIds.delete(String(role.id));
            }
            roleIds.add(String(targetRole.id));
            if (countryRole) roleIds.add(String(countryRole.id));
            const patchRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
              method: "PATCH", headers, body: JSON.stringify({ roles: Array.from(roleIds) })
            });
            if (!patchRes.ok) throw new Error(`Could not assign GameTag role (${patchRes.status}). Check the bot role hierarchy.`);
            if (!(await verifyMemberHasRole(guildId, userId, targetRole.id, headers))) throw new Error("Discord has not confirmed the GameTag role yet.");
            // Responde já: VISA/profile sync podem demorar (Apps Script) e
            // estourar a janela do waitUntil, virando "Internal server error".
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `✅ - **${exactNickname}** - nickname match with database`);
            const bypass = await checkSiteVerifiedBypass(env, userId, claim).catch((error) => { console.error("Site verified bypass check failed:", error.message || error); return { bypass: false, reason: "check_failed" }; });
            let bypassGranted = false;
            if (bypass.bypass || bypass.ensureRacer) {
              bypassGranted = await grantSiteVerifiedRacer(env, guildId, userId, headers, exactNickname)
                .then(() => true)
                .catch((error) => { console.error("Site verified bypass grant failed:", error.message || error); return false; });
            }
            const visa = bypassGranted ? { assigned: false, bypassRacer: true }
              : await syncVisaPassRole(guildId, userId, headers, env).catch((error) => { console.error("GameTag VISA sync failed:", error.message || error); return { assigned: false }; });
            await syncDiscordDriverProfileToSite(guildId, userId, headers, env).catch((error) => console.error("GameTag profile sync failed:", error.message || error));
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" },
              (bypassGranted
                ? siteVerifiedBypassMessage(exactNickname, chosenCountry || "")
                : visa.assigned ? `✅ - **${exactNickname}** - nickname match with database - VISA PASS\n✅ - Move to <#1582156353084850236> to import your CAR !` : `✅ - **${exactNickname}** - nickname match with database`)
              + countryNote
              + (firstClaimLock?.resetLockedUntil ? `\n🔒 - site account already existed: /reset_password locked 7 days (until <t:${Math.floor(firstClaimLock.resetLockedUntil / 1000)}:F>), dispute alert sent` : ""));
          } catch (error) {
            console.error("/nickname failed:", error.message || error);
            const rawError = String(error.message || error);
            const shortError = /not in the mapped|not in the mapped NFSU2/i.test(rawError)
              ? "nickname is missing in the database (add Wotan_Race on NFSU2)"
              : rawError.slice(0, /already registered by another player/i.test(rawError) ? 500 : 120);
            await editDeferredInteraction(appId, interactionToken, { "Content-Type": "application/json" }, `❌ - ${shortError}`);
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
    ctx.waitUntil((async () => {
      if (env.DISCORD_TOKEN) {
        try {
          const headers = { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json" };
          const appInfo = await fetchDiscordJson("https://discord.com/api/v10/oauth2/applications/@me", headers);
          const appId = String(appInfo?.id || "1581246039518744639");
          const synced = await registerPlayerStatusCommands(appId, "1568238397317718148", headers, false);
          if (synced) console.log("Cron synced Discord slash commands:", synced.map((c) => c.name).join(", "));
        } catch (error) {
          console.error("Discord slash command sync failed:", error.message || error);
        }
      }
      if (new Date().getUTCMinutes() % 15 === 0) {
        await reconcileSiteDiscordLinks(env).catch((error) => {
          console.error("Site x Discord reconcile failed:", error.message || error);
        });
      }
      await sweepDepartedDiscordMembers(env).catch((error) => {
        console.error("Departed Discord member cleanup failed:", error.message || error);
      });
    })());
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
      ["nickname_links", "CREATE TABLE nickname_links (nickname_key TEXT NOT NULL, discord_id TEXT NOT NULL, nickname TEXT NOT NULL, claimed_at INTEGER NOT NULL, is_primary INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (nickname_key, discord_id))"],
      ["nickname_reset_locks", "CREATE TABLE nickname_reset_locks (discord_id TEXT PRIMARY KEY, nickname_key TEXT NOT NULL, previous_nickname TEXT, nickname TEXT NOT NULL, reason TEXT NOT NULL, changed_at INTEGER NOT NULL, locked_until INTEGER NOT NULL)"],
      ["nickname_change_history", "CREATE TABLE nickname_change_history (id INTEGER PRIMARY KEY AUTOINCREMENT, discord_id TEXT NOT NULL, previous_nickname TEXT, nickname TEXT NOT NULL, reason TEXT NOT NULL, changed_at INTEGER NOT NULL, locked_until INTEGER NOT NULL)"],
      ["verified_drivers", "CREATE TABLE verified_drivers (nickname_key TEXT PRIMARY KEY, nickname TEXT NOT NULL, added_at INTEGER NOT NULL)"],
      ["verified_state", "CREATE TABLE verified_state (id INTEGER PRIMARY KEY CHECK (id = 1), state_json TEXT NOT NULL)"],
      ["excomm_watch", "CREATE TABLE excomm_watch (discord_id TEXT PRIMARY KEY, nickname_key TEXT NOT NULL, nickname TEXT NOT NULL, source TEXT NOT NULL, added_at INTEGER NOT NULL, quarantined_at INTEGER)"],
      ["rolling_counters", "CREATE TABLE rolling_counters (counter_key TEXT PRIMARY KEY, total INTEGER NOT NULL DEFAULT 0, recent_json TEXT NOT NULL DEFAULT '[]', channel_id TEXT, message_id TEXT, seeded_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)"],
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

    const loadVerifiedState = () => {
      try {
        const row = this.sql.exec("SELECT state_json FROM verified_state WHERE id = 1").toArray()[0];
        return row ? JSON.parse(row.state_json) : null;
      } catch { return null; }
    };
    const verifiedSyncSummary = (state) => {
      if (!state) return null;
      const holds = Object.values(state.holds || {});
      return {
        initializedAt: Number(state.initializedAt || 0) || null,
        lastSyncAt: Number(state.lastSyncAt || 0) || null,
        holds: holds.length,
        departed: holds.filter((h) => h.state === "departed").length,
        pendingReset: holds.filter((h) => h.state === "reset_pending").length,
        cleaned: holds.filter((h) => h.state === "cleaned").length
      };
    };
    if (url.pathname === "/verified-list") {
      const rows = this.sql.exec("SELECT nickname FROM verified_drivers ORDER BY nickname_key").toArray();
      return Response.json({ ok: true, nicknames: rows.map((r) => r.nickname), sync: verifiedSyncSummary(loadVerifiedState()) });
    }
    if (url.pathname === "/verified-add") {
      const names = Array.isArray(body.nicknames) ? body.nicknames : [];
      const heldKeys = new Set(Object.values(loadVerifiedState()?.holds || {}).map((h) => h.nicknameKey).filter(Boolean));
      let added = 0;
      let skippedHeld = 0;
      for (const value of names) {
        const nickname = String(value || "").trim();
        if (!nickname || nickname.length > 40) continue;
        if (heldKeys.has(verifiedPresenceKey(nickname))) { skippedHeld++; continue; }
        const before = this.sql.exec("SELECT COUNT(*) AS c FROM verified_drivers WHERE nickname_key = ?", this.nicknameKey(nickname)).one().c;
        this.sql.exec("INSERT OR IGNORE INTO verified_drivers (nickname_key, nickname, added_at) VALUES (?, ?, ?)", this.nicknameKey(nickname), nickname, Date.now());
        if (!before) added++;
      }
      const rows = this.sql.exec("SELECT nickname FROM verified_drivers ORDER BY nickname_key").toArray();
      return Response.json({ ok: true, added, skippedHeld, nicknames: rows.map((r) => r.nickname) });
    }
    if (url.pathname === "/verified-remove") {
      const names = Array.isArray(body.nicknames) ? body.nicknames : [];
      let removed = 0;
      for (const value of names) {
        const nickname = String(value || "").trim();
        if (!nickname) continue;
        const before = this.sql.exec("SELECT COUNT(*) AS c FROM verified_drivers WHERE nickname_key = ?", this.nicknameKey(nickname)).one().c;
        this.sql.exec("DELETE FROM verified_drivers WHERE nickname_key = ?", this.nicknameKey(nickname));
        if (before) removed++;
      }
      const rows = this.sql.exec("SELECT nickname FROM verified_drivers ORDER BY nickname_key").toArray();
      return Response.json({ ok: true, removed, nicknames: rows.map((r) => r.nickname) });
    }
    if (url.pathname === "/verified-holds") {
      const state = loadVerifiedState();
      return Response.json({ ok: true, holds: Object.values(state?.holds || {}), sync: verifiedSyncSummary(state) });
    }
    if (url.pathname === "/verified-hold-check") {
      const discordId = String(body.discordId || "").trim();
      const nickKey = verifiedPresenceKey(body.nickname || "");
      const holds = Object.values(loadVerifiedState()?.holds || {});
      const hold = holds.find((h) => (discordId && String(h.discordId || "") === discordId) || (nickKey && h.nicknameKey === nickKey)) || null;
      return Response.json({ ok: true, held: Boolean(hold), state: hold?.state || null });
    }
    if (url.pathname === "/verified-presence-sync") {
      const members = Array.isArray(body.members) ? body.members : [];
      if (!members.length || members.length > 50000) return Response.json({ ok: false, error: "Invalid member snapshot." }, { status: 400 });
      const result = this.ctx.storage.transactionSync(() => {
        const state = loadVerifiedState();
        const verifiedNicknames = this.sql.exec("SELECT nickname FROM verified_drivers").toArray().map((r) => r.nickname);
        const transition = verifiedPresenceTransition(state, members, verifiedNicknames, Array.isArray(body.excludedIds) ? body.excludedIds : [], Date.now());
        let verifiedRemoved = 0;
        for (const nickname of transition.removeVerified) {
          const before = this.sql.exec("SELECT COUNT(*) AS c FROM verified_drivers WHERE nickname_key = ?", this.nicknameKey(nickname)).one().c;
          this.sql.exec("DELETE FROM verified_drivers WHERE nickname_key = ?", this.nicknameKey(nickname));
          if (before) verifiedRemoved++;
        }
        this.sql.exec("INSERT INTO verified_state (id, state_json) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json", JSON.stringify(transition.state));
        return { transition, verifiedRemoved };
      });
      const t = result.transition;
      return Response.json({
        ok: true,
        departed: t.departed, rejoined: t.rejoined, pendingResetIds: t.pendingResetIds,
        cleared: t.cleared, seededDeparted: t.seededDeparted,
        verifiedRemoved: result.verifiedRemoved,
        sync: verifiedSyncSummary(t.state)
      });
    }
    if (url.pathname.startsWith("/rolling-")) {
      const key = String(body.key || "");
      if (!Object.prototype.hasOwnProperty.call(ROLLING_COUNTERS, key)) {
        return Response.json({ ok: false, error: "Unknown rolling counter." }, { status: 400 });
      }
      const cleanRecent = (list) => (Array.isArray(list) ? list : [])
        .filter((entry) => /^\d{17,20}$/.test(String(entry?.userId || "")))
        .map((entry) => ({
          userId: String(entry.userId),
          nickname: String(entry.nickname || "").slice(0, 60),
          atMs: Math.max(0, Number(entry.atMs || 0)),
        }))
        .sort((a, b) => b.atMs - a.atMs)
        .slice(0, 5);
      const readState = () => {
        const row = this.sql.exec("SELECT total, recent_json, channel_id, message_id, seeded_at FROM rolling_counters WHERE counter_key = ?", key).toArray()[0];
        if (!row) return null;
        let recent = [];
        try { recent = JSON.parse(row.recent_json || "[]"); } catch { recent = []; }
        return {
          key,
          total: Number(row.total || 0),
          recent: cleanRecent(recent),
          channelId: row.channel_id ? String(row.channel_id) : ROLLING_COUNTERS[key].channelId,
          messageId: row.message_id ? String(row.message_id) : null,
          seededAt: Number(row.seeded_at || 0),
        };
      };
      const writeState = (state) => {
        this.sql.exec(
          "INSERT INTO rolling_counters (counter_key, total, recent_json, channel_id, message_id, seeded_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(counter_key) DO UPDATE SET total = excluded.total, recent_json = excluded.recent_json, channel_id = excluded.channel_id, message_id = excluded.message_id, seeded_at = excluded.seeded_at, updated_at = excluded.updated_at",
          key, state.total, JSON.stringify(state.recent), state.channelId, state.messageId, state.seededAt, Date.now()
        );
      };
      if (url.pathname === "/rolling-get") {
        return Response.json({ ok: true, state: readState() });
      }
      if (url.pathname === "/rolling-seed") {
        // Idempotent: seeding an already-seeded counter changes nothing, so
        // redeploys/re-runs never reset or double the total. If a real use
        // landed before the seed, the seed base is added on top of it.
        const result = this.ctx.storage.transactionSync(() => {
          const current = readState();
          if (current && current.seededAt > 0) return { applied: false, state: current };
          const seedTotal = Math.max(0, Math.floor(Number(body.total || 0)));
          const seedRecent = cleanRecent(body.recent);
          const state = current
            ? { ...current, total: current.total + seedTotal, recent: cleanRecent([...current.recent, ...seedRecent]), seededAt: Date.now() }
            : { key, total: seedTotal, recent: seedRecent, channelId: ROLLING_COUNTERS[key].channelId, messageId: null, seededAt: Date.now() };
          writeState(state);
          return { applied: true, state: readState() };
        });
        return Response.json({ ok: true, ...result });
      }
      if (url.pathname === "/rolling-record") {
        const userId = String(body.userId || "").trim();
        if (!/^\d{17,20}$/.test(userId)) return Response.json({ ok: false, error: "Invalid Discord user ID." }, { status: 400 });
        const nickname = String(body.nickname || "").slice(0, 60);
        // Single DO transaction: concurrent uses serialize here, so no
        // increment is lost and the recent list always rolls correctly.
        const state = this.ctx.storage.transactionSync(() => {
          const current = readState() || { key, total: 0, recent: [], channelId: ROLLING_COUNTERS[key].channelId, messageId: null, seededAt: 0 };
          const next = {
            ...current,
            total: current.total + 1,
            recent: [{ userId, nickname, atMs: Date.now() }, ...current.recent].slice(0, 5),
          };
          writeState(next);
          return readState();
        });
        return Response.json({ ok: true, state });
      }
      if (url.pathname === "/rolling-set-message") {
        const messageId = body.messageId === null ? null : String(body.messageId || "").trim();
        if (messageId !== null && !/^\d{17,20}$/.test(messageId)) return Response.json({ ok: false, error: "Invalid message ID." }, { status: 400 });
        const state = this.ctx.storage.transactionSync(() => {
          const current = readState() || { key, total: 0, recent: [], channelId: ROLLING_COUNTERS[key].channelId, messageId: null, seededAt: 0 };
          writeState({ ...current, messageId });
          return readState();
        });
        return Response.json({ ok: true, state });
      }
      return Response.json({ ok: false, error: "Unknown rolling counter route." }, { status: 404 });
    }

    if (url.pathname === "/export-all") {
      const tables = ["mapped_nicknames", "roster_state", "nickname_claims", "member_car_slots", "member_cleanup_config", "guild_member_presence", "member_cleanup_pending", "member_cleanup_departed", "nickname_links", "nickname_reset_locks", "nickname_change_history", "excomm_watch"];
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
        member_cleanup_departed: ["discord_id", "detected_at"],
        nickname_links: ["nickname_key", "discord_id", "nickname", "claimed_at", "is_primary"],
        nickname_reset_locks: ["discord_id", "nickname_key", "previous_nickname", "nickname", "reason", "changed_at", "locked_until"],
        nickname_change_history: ["id", "discord_id", "previous_nickname", "nickname", "reason", "changed_at", "locked_until"],
        excomm_watch: ["discord_id", "nickname_key", "nickname", "source", "added_at", "quarantined_at"]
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
      // APPEND-ONLY de verdade: revisao igual = nada a fazer (1 linha lida).
      // Revisao nova = insere SOMENTE os nicknames que ainda nao existem.
      // Sem COUNT(*) de varredura e sem reinsert da lista inteira.
      // Throttle de 5 min entre appends pra o loop de 30s do cliente
      // nunca mais estourar a cota diaria de linhas do Durable Object.
      const result = this.ctx.storage.transactionSync(() => {
        const current = this.sql.exec("SELECT revision, updated_at FROM roster_state WHERE id = 1").toArray()[0];
        if (current?.revision === revision) return { changed: false, appended: 0 };
        if (current && Date.now() - Number(current.updated_at || 0) < 300000 && !body.force) {
          return { changed: false, appended: 0, throttled: true };
        }
        let appended = 0;
        for (const [key, nickname] of rows) {
          const exists = this.sql.exec("SELECT 1 AS x FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
          if (!exists) {
            this.sql.exec("INSERT INTO mapped_nicknames (nickname_key, nickname) VALUES (?, ?)", key, nickname);
            appended++;
          }
        }
        this.sql.exec("INSERT INTO roster_state (id, revision, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, updated_at = excluded.updated_at", revision, Date.now());
        return { changed: appended > 0, appended };
      });
      return Response.json({ ok: true, nicknameCount: rows.size, changed: result.changed, appended: result.appended, throttled: Boolean(result.throttled), mode: "append-only" });
    }

    if (url.pathname === "/claim") {
      const nicknameInput = String(body.nickname || "").trim();
      const discordId = String(body.discordId || "").trim();
      const key = this.nicknameKey(nicknameInput);
      if (!key || !/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid nickname or Discord account." }, { status: 400 });
      try {
        const result = this.ctx.storage.transactionSync(() => {
          const now = Date.now();
          const RESET_LOCK_MS = 7 * 24 * 60 * 60 * 1000;
          const mapped = this.sql.exec("SELECT nickname FROM mapped_nicknames WHERE nickname_key = ?", key).toArray()[0];
          if (!mapped) return { ok: false, status: 404, error: "This nickname is not in the mapped NFSU2 player database. Use the exact name shown in the friend list." };
          const primary = this.sql.exec("SELECT discord_id, nickname, claimed_at FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
          // Wotan_Race is reserved forever: nobody may claim/define it and no
          // password reset may ever be generated for it (Gmail auth only).
          if (key === "wotan_race" && primary?.discord_id !== discordId) {
            return { ok: false, status: 403, reserved: true, conflict: true, nickname: mapped.nickname, primaryDiscordId: primary?.discord_id || null, error: "This nickname is reserved and cannot be registered by another player." };
          }
          const existingLink = this.sql.exec("SELECT nickname_key, nickname, claimed_at, is_primary FROM nickname_links WHERE nickname_key = ? AND discord_id = ?", key, discordId).toArray()[0];
          // Conflict FIRST, before any mutation: a second account trying to
          // define a nickname that already has a first registered owner is
          // blocked, creates no secondary link and keeps its own old link.
          // Grandfathered secondary links (created before this rule) stay
          // readable for registration checks, but can never reset.
          if (primary && primary.discord_id !== discordId) {
            if (existingLink) {
              return { ok: true, status: 200, nickname: mapped.nickname, isPrimary: false, secondary: true, alreadyLinked: true, primaryDiscordId: primary.discord_id };
            }
            return { ok: false, status: 409, conflict: true, secondary: true, alreadyLinked: false, nickname: mapped.nickname, primaryDiscordId: primary.discord_id, error: "This nickname is already registered by another player. Only the first registered account can use it for password reset." };
          }
          const ownLinks = this.sql.exec("SELECT nickname_key, nickname, claimed_at, is_primary FROM nickname_links WHERE discord_id = ?", discordId).toArray();
          const ownPrimary = this.sql.exec("SELECT nickname_key, nickname, claimed_at FROM nickname_claims WHERE discord_id = ?", discordId).toArray()[0];
          const previous = (ownPrimary && ownPrimary.nickname_key !== key)
            ? ownPrimary
            : ownLinks.find((link) => link.nickname_key !== key) || null;
          const recordResetLock = (lockDiscordId, previousNickname, nickname, reason) => {
            const lockedUntil = now + RESET_LOCK_MS;
            this.sql.exec("INSERT INTO nickname_change_history (discord_id, previous_nickname, nickname, reason, changed_at, locked_until) VALUES (?, ?, ?, ?, ?, ?)", lockDiscordId, previousNickname || null, nickname, reason, now, lockedUntil);
            this.sql.exec("INSERT INTO nickname_reset_locks (discord_id, nickname_key, previous_nickname, nickname, reason, changed_at, locked_until) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(discord_id) DO UPDATE SET nickname_key = excluded.nickname_key, previous_nickname = excluded.previous_nickname, nickname = excluded.nickname, reason = excluded.reason, changed_at = excluded.changed_at, locked_until = excluded.locked_until", lockDiscordId, this.nicknameKey(nickname), previousNickname || null, nickname, reason, now, lockedUntil);
            return { previousNickname: previousNickname || null, nickname, reason, changedAt: now, lockedUntil };
          };
          let resetLock = null;
          const existingLock = this.sql.exec("SELECT previous_nickname, nickname, reason, changed_at, locked_until FROM nickname_reset_locks WHERE discord_id = ?", discordId).toArray()[0];
          if (existingLock?.reason === "first_claim_existing_site_account") this.sql.exec("DELETE FROM nickname_reset_locks WHERE discord_id = ? AND reason = ?", discordId, existingLock.reason);
          if (existingLock && existingLock.reason !== "first_claim_existing_site_account" && Number(existingLock.locked_until) > now) {
            resetLock = { previousNickname: existingLock.previous_nickname || null, nickname: existingLock.nickname, reason: existingLock.reason, changedAt: Number(existingLock.changed_at), lockedUntil: Number(existingLock.locked_until) };
          }
          const nicknameChanged = Boolean(previous);
          if (nicknameChanged) {
            // Nickname change: drop old links; if this account was primary
            // of the old nickname, promote the oldest remaining link and
            // lock the promoted account's reset for 7 days too.
            for (const old of ownLinks.filter((link) => link.nickname_key !== key)) {
              this.sql.exec("DELETE FROM nickname_links WHERE discord_id = ? AND nickname_key = ?", discordId, old.nickname_key);
              if (Number(old.is_primary) === 1) {
                const next = this.sql.exec("SELECT discord_id, nickname, claimed_at FROM nickname_links WHERE nickname_key = ? ORDER BY claimed_at ASC LIMIT 1", old.nickname_key).toArray()[0];
                if (next) {
                  this.sql.exec("UPDATE nickname_links SET is_primary = 1 WHERE nickname_key = ? AND discord_id = ?", old.nickname_key, next.discord_id);
                  this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?) ON CONFLICT(nickname_key) DO UPDATE SET discord_id = excluded.discord_id, nickname = excluded.nickname, claimed_at = excluded.claimed_at", old.nickname_key, next.discord_id, next.nickname, next.claimed_at);
                  recordResetLock(next.discord_id, old.nickname, next.nickname, "promoted_after_primary_left");
                }
              }
            }
            if (ownPrimary && ownPrimary.nickname_key !== key) {
              const stillMine = this.sql.exec("SELECT discord_id FROM nickname_claims WHERE nickname_key = ? AND discord_id = ?", ownPrimary.nickname_key, discordId).toArray()[0];
              if (stillMine) this.sql.exec("DELETE FROM nickname_claims WHERE nickname_key = ? AND discord_id = ?", ownPrimary.nickname_key, discordId);
            }
            resetLock = recordResetLock(discordId, previous.nickname, mapped.nickname, "nickname_change");
          }
          if (!primary) {
            this.sql.exec("INSERT INTO nickname_claims (nickname_key, discord_id, nickname, claimed_at) VALUES (?, ?, ?, ?)", key, discordId, mapped.nickname, now);
            if (existingLink) {
              this.sql.exec("UPDATE nickname_links SET is_primary = 1 WHERE nickname_key = ? AND discord_id = ?", key, discordId);
              if (!nicknameChanged) resetLock = recordResetLock(discordId, mapped.nickname, mapped.nickname, "promoted_after_primary_left");
            } else {
              this.sql.exec("INSERT INTO nickname_links (nickname_key, discord_id, nickname, claimed_at, is_primary) VALUES (?, ?, ?, ?, 1)", key, discordId, mapped.nickname, now);
            }
            return { ok: true, nickname: mapped.nickname, isPrimary: true, secondary: false, alreadyClaimed: false, claimedAt: now, nicknameChanged, previousNickname: previous?.nickname || null, resetLockedUntil: resetLock?.lockedUntil || null, resetLock };
          }
          if (!existingLink) this.sql.exec("INSERT INTO nickname_links (nickname_key, discord_id, nickname, claimed_at, is_primary) VALUES (?, ?, ?, ?, 1)", key, discordId, mapped.nickname, now);
          return { ok: true, nickname: mapped.nickname, isPrimary: true, secondary: false, alreadyClaimed: true, claimedAt: Number(primary.claimed_at), nicknameChanged, previousNickname: previous?.nickname || null, resetLockedUntil: resetLock?.lockedUntil || null, resetLock };
        });
        return Response.json(result, { status: result.status || (result.ok ? 200 : 409) });
      } catch (error) {
        console.error("Nickname claim transaction failed:", error.message || error);
        return Response.json({ ok: false, error: "The mapped nickname claim could not be saved." }, { status: 500 });
      }
    }

    if (url.pathname === "/claim-check") {
      const key = this.nicknameKey(String(body.nickname || "").trim());
      const discordId = String(body.discordId || "").trim();
      if (!key || !/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid nickname or Discord account." }, { status: 400 });
      const primary = this.sql.exec("SELECT discord_id, nickname, claimed_at FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
      const link = this.sql.exec("SELECT nickname, claimed_at, is_primary FROM nickname_links WHERE nickname_key = ? AND discord_id = ?", key, discordId).toArray()[0];
      const lockRow = this.sql.exec("SELECT previous_nickname, nickname, reason, changed_at, locked_until FROM nickname_reset_locks WHERE discord_id = ?", discordId).toArray()[0];
      if (lockRow?.reason === "first_claim_existing_site_account") this.sql.exec("DELETE FROM nickname_reset_locks WHERE discord_id = ? AND reason = ?", discordId, lockRow.reason);
      const resetLock = lockRow && lockRow.reason !== "first_claim_existing_site_account" && Number(lockRow.locked_until) > Date.now()
        ? { previousNickname: lockRow.previous_nickname || null, nickname: lockRow.nickname, reason: lockRow.reason, changedAt: Number(lockRow.changed_at), lockedUntil: Number(lockRow.locked_until) }
        : null;
      const isPrimary = Boolean(primary && primary.discord_id === discordId);
      return Response.json({ ok: true, linked: Boolean(link) || isPrimary, isPrimary, hasPrimary: Boolean(primary), primaryDiscordId: primary?.discord_id || null, nickname: primary?.nickname || link?.nickname || null, claimedAt: primary ? Number(primary.claimed_at) : null, resetLockedUntil: resetLock?.lockedUntil || null, resetLock });
    }

    if (url.pathname === "/reset-lock/set") {
      const discordId = String(body.discordId || "").trim();
      const nickname = String(body.nickname || "").trim().slice(0, 60);
      const previousNickname = String(body.previousNickname || "").trim().slice(0, 60) || null;
      const reason = String(body.reason || "").trim();
      const now = Date.now();
      const lockedUntil = Number(body.lockedUntil || 0) > now ? Math.min(Number(body.lockedUntil), now + 7 * 24 * 60 * 60 * 1000) : now + 7 * 24 * 60 * 60 * 1000;
      if (!/^\d{17,20}$/.test(discordId) || nickname.length < 2 || !["first_claim_existing_site_account", "nickname_change", "promoted_after_primary_left"].includes(reason)) {
        return Response.json({ ok: false, error: "Invalid reset lock request." }, { status: 400 });
      }
      const result = this.ctx.storage.transactionSync(() => {
        const existing = this.sql.exec("SELECT previous_nickname, nickname, reason, changed_at, locked_until FROM nickname_reset_locks WHERE discord_id = ?", discordId).toArray()[0];
        if (existing && Number(existing.locked_until) > now && (Number(existing.locked_until) >= lockedUntil || (existing.reason === reason && this.nicknameKey(existing.nickname) === this.nicknameKey(nickname)))) {
          return { ok: true, created: false, resetLock: { previousNickname: existing.previous_nickname || null, nickname: existing.nickname, reason: existing.reason, changedAt: Number(existing.changed_at), lockedUntil: Number(existing.locked_until) } };
        }
        this.sql.exec("INSERT INTO nickname_change_history (discord_id, previous_nickname, nickname, reason, changed_at, locked_until) VALUES (?, ?, ?, ?, ?, ?)", discordId, previousNickname, nickname, reason, now, lockedUntil);
        this.sql.exec("INSERT INTO nickname_reset_locks (discord_id, nickname_key, previous_nickname, nickname, reason, changed_at, locked_until) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(discord_id) DO UPDATE SET nickname_key = excluded.nickname_key, previous_nickname = excluded.previous_nickname, nickname = excluded.nickname, reason = excluded.reason, changed_at = excluded.changed_at, locked_until = excluded.locked_until", discordId, this.nicknameKey(nickname), previousNickname, nickname, reason, now, lockedUntil);
        return { ok: true, created: true, resetLock: { previousNickname, nickname, reason, changedAt: now, lockedUntil } };
      });
      return Response.json(result);
    }

    if (url.pathname === "/excomm-watch/resolve") {
      const nicknames = Array.isArray(body.nicknames) ? body.nicknames.slice(0, 50) : [];
      const known = Array.isArray(body.known) ? body.known.slice(0, 50) : [];
      const now = Date.now();
      const result = this.ctx.storage.transactionSync(() => {
        let added = 0;
        const upsert = (discordId, nickname, source) => {
          const id = String(discordId || "").trim();
          const nick = String(nickname || "").trim().slice(0, 60);
          if (!/^\d{17,20}$/.test(id) || nick.length < 2) return;
          const before = this.sql.exec("SELECT discord_id FROM excomm_watch WHERE discord_id = ?", id).toArray()[0];
          this.sql.exec("INSERT OR IGNORE INTO excomm_watch (discord_id, nickname_key, nickname, source, added_at, quarantined_at) VALUES (?, ?, ?, ?, ?, NULL)", id, this.nicknameKey(nick), nick, source, now);
          if (!before) added++;
        };
        for (const entry of known) upsert(entry?.discordId, entry?.nickname, "confirmed");
        for (const nickname of nicknames) {
          const key = this.nicknameKey(String(nickname || "").trim());
          if (!key) continue;
          const claim = this.sql.exec("SELECT discord_id, nickname FROM nickname_claims WHERE nickname_key = ?", key).toArray()[0];
          if (claim) upsert(claim.discord_id, claim.nickname, "claim");
          for (const link of this.sql.exec("SELECT discord_id, nickname FROM nickname_links WHERE nickname_key = ?", key).toArray()) {
            upsert(link.discord_id, link.nickname, "link");
          }
        }
        const watch = this.sql.exec("SELECT discord_id, nickname, source, quarantined_at FROM excomm_watch ORDER BY nickname").toArray()
          .map((row) => ({ discordId: String(row.discord_id), nickname: row.nickname, source: row.source, quarantinedAt: row.quarantined_at ? Number(row.quarantined_at) : null }));
        const resolvedKeys = new Set(watch.map((entry) => this.nicknameKey(entry.nickname)));
        const unresolved = nicknames.filter((nickname) => !resolvedKeys.has(this.nicknameKey(String(nickname || "").trim())));
        return { added, watch, unresolved };
      });
      return Response.json({ ok: true, ...result });
    }

    if (url.pathname === "/excomm-watch/mark") {
      const discordId = String(body.discordId || "").trim();
      if (!/^\d{17,20}$/.test(discordId)) return Response.json({ ok: false, error: "Invalid Discord account." }, { status: 400 });
      const existing = this.sql.exec("SELECT quarantined_at FROM excomm_watch WHERE discord_id = ?", discordId).toArray()[0];
      if (!existing) return Response.json({ ok: true, marked: false });
      if (!existing.quarantined_at) {
        this.sql.exec("UPDATE excomm_watch SET quarantined_at = ? WHERE discord_id = ? AND quarantined_at IS NULL", Date.now(), discordId);
        return Response.json({ ok: true, marked: true });
      }
      return Response.json({ ok: true, marked: false, unchanged: true });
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