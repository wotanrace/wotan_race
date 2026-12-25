window.WOTAN_CONFIG = {
  // Paste your deployed Google Apps Script Web App (/exec) URL below:
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec',

  TWITCH_CHANNEL: 'wotan_race',

  AUTH: {
    GITHUB_CLIENT_ID: 'Ov23liyjXPrvlHiBX4vf',
    GOOGLE_CLIENT_ID: '285061551196-2hmbk28iu3g06ma6k8pngiof4lq19bup.apps.googleusercontent.com'
  },

  MYSTERY_SHOP: [],

  SOCIALS: [
    {
      key: 'discord',
      name: 'DISCORD SERVER',
      handle: 'WOTAN RACE COMMUNITY',
      url: 'https://discord.gg/exwPFsSKb',
      cta: 'JOIN SERVER >>>',
      desc: 'Join the Wotan Race Discord for race check-ins, brackets, lobby codes and community updates.'
    },
    {
      key: 'youtube',
      name: 'YOUTUBE',
      handle: '@wotan_race',
      url: 'https://www.youtube.com/@wotan_race',
      cta: 'WATCH CHANNEL >>>',
      desc: 'Full race replays, highway battles, tournament highlights & street edits.'
    },
    {
      key: 'twitch',
      name: 'TWITCH',
      handle: '@wotan_race',
      url: 'https://www.twitch.tv/wotan_race',
      cta: 'WATCH LIVE >>>',
      desc: 'Live BVTV tournament broadcasts, knockout heats & street duels.'
    },
    {
      key: 'tiktok',
      name: 'TIKTOK',
      handle: '@wotan_race',
      url: 'https://www.tiktok.com/@wotan_race',
      cta: 'FOLLOW TIKTOK >>>',
      desc: 'High-speed street clips, overtakes, builds & tournament announcements.'
    },
    {
      key: 'instagram',
      name: 'INSTAGRAM',
      handle: '@wotan_race',
      url: 'https://www.instagram.com/wotan_race/',
      cta: 'FOLLOW IG >>>',
      desc: 'Official DVD & Magazine cover drops, driver cards & championship flyers.'
    },
  ],

  DVDS: [
    {
      id: 'dvd-001',
      edition: '#001',
      title: 'DVD VOLUME #001',
      status: 'WATCH NOW',
      alt: 'DVD Volume #001',
      cover: 'assets/dvd_bayview.jpg',
      youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak'
    },
    {
      id: 'dvd-002',
      edition: '#002',
      title: 'DVD VOLUME #002',
      status: 'WATCH NOW',
      alt: 'DVD Volume #002',
      cover: 'assets/dvd_mw.jpg',
      youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak'
    },
    {
      id: 'dvd-003',
      edition: '#003',
      title: 'DVD VOLUME #003',
      status: 'WATCH NOW',
      alt: 'DVD Volume #003',
      cover: 'assets/dvd_classic.jpg',
      youtubeUrl: 'https://www.youtube.com/watch?v=8sf7xfngxak'
    }
  ],

  MAGAZINES: [
    {
      id: 'mag-001',
      edition: '#001',
      status: 'COMING SOON',
      alt: 'Magazine Issue #001',
      cover: 'assets/mag_bayview.jpg'
    },
    {
      id: 'mag-002',
      edition: '#002',
      status: 'COMING SOON',
      alt: 'Magazine Issue #002',
      cover: 'assets/mag_mw.jpg'
    },
    {
      id: 'mag-003',
      edition: '#003',
      status: 'COMING SOON',
      alt: 'Magazine Issue #003',
      cover: 'assets/mag_classic.jpg'
    }
  ],

  CARS: [
    'Acura RSX Type-S',
    'Audi A3',
    'Audi TT',
    'Cadillac Escalade',
    'Ford Focus ZX3',
    'Ford Mustang GT',
    'Honda Civic Si',
    'Hummer H2',
    'Hyundai Tiburon GT',
    'Infiniti G35',
    'Lexus IS 300',
    'Lincoln Navigator',
    'Mazda MX-5 Miata',
    'Mazda RX-7',
    'Mazda RX-8',
    'Mitsubishi 3000GT VR-4',
    'Mitsubishi Eclipse GSX',
    'Mitsubishi Lancer Evolution VIII',
    'Nissan 240SX',
    'Nissan 350Z',
    'Nissan Sentra SE-R Spec-V',
    'Nissan Skyline GT-R R34',
    'Peugeot 106',
    'Peugeot 206',
    'Pontiac GTO',
    'Subaru Impreza WRX STI',
    'Toyota Celica GT-S',
    'Toyota Corolla AE86',
    'Toyota Supra',
    'Vauxhall / Opel Corsa',
    'Volkswagen Golf GTI'
  ],

  PAST_WINNERS_PAGES: {
    bayview: {
      key: 'bayview',
      navKey: 'past-winners-bayview',
      badge: 'GOAT CUP // BAYVIEW',
      title: 'PAST WINNERS // BAYVIEW',
      titleHtml: 'PAST <span class="accent">WINNERS</span> // BAYVIEW',
      kicker: 'BAYVIEW SEASON CHAMPIONS',
      description: 'Official list of past winners by season in GOAT CUP - Bayview.',
      headerArt: 'assets/header_bayview.jpg',
      logo: 'assets/logo_goat.jpg',
      eventKey: 'bayview',
      eventRoute: 'register/goat/bayview/',
      eventName: 'BAYVIEW',
      prizeSummary: '1,000,000 COIN • 1x DVD • 1x MAG • #GOAT',
      communityTarget: 'infamous-bayview',
      defaultChapters: []
    },
    rockport: {
      key: 'rockport',
      navKey: 'past-winners-rockport',
      badge: 'GOAT CUP // ROCKPORT',
      title: 'PAST WINNERS // ROCKPORT',
      titleHtml: 'PAST <span class="accent">WINNERS</span> // ROCKPORT',
      kicker: 'ROCKPORT SEASON CHAMPIONS',
      description: 'Official list of past winners by season in GOAT CUP - Rockport.',
      headerArt: 'assets/header_mw.jpg',
      logo: 'assets/logo_goat.jpg',
      eventKey: 'mw',
      eventRoute: 'register/goat/rockport/',
      eventName: 'ROCKPORT',
      prizeSummary: '1,000,000 COIN • 1x DVD • 1x MAG • #GOAT',
      communityTarget: 'infamous-rockport',
      defaultChapters: []
    },
    khandestine: {
      key: 'khandestine',
      navKey: 'past-winners-khandestine',
      badge: 'KHANDESTINE LEAGUE',
      title: 'PAST WINNERS // KHANDESTINE',
      titleHtml: 'PAST <span class="accent">WINNERS</span> // KHANDESTINE',
      kicker: 'NO CLAN WITHOUT A KHAN — CLAN-DESTINED FOR ONE CROWN',
      description: 'Official list of past winners by season in Khandestine League.',
      headerArt: 'assets/WOTAN_RACE_KHANDESTINE_2027.jpg',
      logo: 'assets/logo_khan.svg',
      eventKey: 'league2027',
      eventRoute: 'register/league/khandestine/',
      eventName: 'KHANDESTINE',
      prizeSummary: '$50 USD CASH • 10,000,000 COINS • 1x DVD & MAG • KHAN',
      communityTarget: 'past-winners-khandestine',
      defaultChapters: []
    }
  },

  INFAMOUS_BOOKS: null,

  LEAGUE_PRESETS: {
    KHAN_LOCATIONS: [
      'Bayview Heights Khan',
      'Coal Harbor Industrial Khan',
      'Jackson Heights Touge Khan',
      'City Core & Beacon Hill Khan',
      'Rosewood Highway Khan',
      'Camden Beach Port Khan',
      'Rockport Financial District Khan',
      'Highway 99 Expressway Khan',
      'Fortuna Coastal Loop Khan',
      'Silverton Outer Belt Khan'
    ],
    POINTS_SYSTEMS: [
      { id: 'f1-top10', label: 'F1 TOP 10 (25-18-15-12-10-8-6-4-2-1)', table: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] }
    ]
  },

  COUNTRIES: [
    { name: "Afghanistan", code: "af" },
    { name: "Åland Islands", code: "ax" },
    { name: "Albania", code: "al" },
    { name: "Algeria", code: "dz" },
    { name: "American Samoa", code: "as" },
    { name: "Andorra", code: "ad" },
    { name: "Angola", code: "ao" },
    { name: "Anguilla", code: "ai" },
    { name: "Antigua & Barbuda", code: "ag" },
    { name: "Argentina", code: "ar" },
    { name: "Armenia", code: "am" },
    { name: "Aruba", code: "aw" },
    { name: "Australia", code: "au" },
    { name: "Austria", code: "at" },
    { name: "Azerbaijan", code: "az" },
    { name: "Bahamas", code: "bs" },
    { name: "Bahrain", code: "bh" },
    { name: "Bangladesh", code: "bd" },
    { name: "Barbados", code: "bb" },
    { name: "Belarus", code: "by" },
    { name: "Belgium", code: "be" },
    { name: "Belize", code: "bz" },
    { name: "Benin", code: "bj" },
    { name: "Bermuda", code: "bm" },
    { name: "Bhutan", code: "bt" },
    { name: "Bolivia", code: "bo" },
    { name: "Bosnia & Herzegovina", code: "ba" },
    { name: "Botswana", code: "bw" },
    { name: "Brazil", code: "br" },
    { name: "British Virgin Islands", code: "vg" },
    { name: "Brunei", code: "bn" },
    { name: "Bulgaria", code: "bg" },
    { name: "Burkina Faso", code: "bf" },
    { name: "Burundi", code: "bi" },
    { name: "Cambodia", code: "kh" },
    { name: "Cameroon", code: "cm" },
    { name: "Canada", code: "ca" },
    { name: "Cape Verde", code: "cv" },
    { name: "Cayman Islands", code: "ky" },
    { name: "Chad", code: "td" },
    { name: "Chile", code: "cl" },
    { name: "China", code: "cn" },
    { name: "Christmas Island", code: "cx" },
    { name: "Cocos (Keeling) Islands", code: "cc" },
    { name: "Colombia", code: "co" },
    { name: "Comoros", code: "km" },
    { name: "Congo - Brazzaville", code: "cg" },
    { name: "Congo - Kinshasa", code: "cd" },
    { name: "Cook Islands", code: "ck" },
    { name: "Costa Rica", code: "cr" },
    { name: "Côte d’Ivoire", code: "ci" },
    { name: "Croatia", code: "hr" },
    { name: "Cuba", code: "cu" },
    { name: "Curaçao", code: "cw" },
    { name: "Cyprus", code: "cy" },
    { name: "Czechia", code: "cz" },
    { name: "Denmark", code: "dk" },
    { name: "Djibouti", code: "dj" },
    { name: "Dominica", code: "dm" },
    { name: "Dominican Republic", code: "do" },
    { name: "Ecuador", code: "ec" },
    { name: "Egypt", code: "eg" },
    { name: "El Salvador", code: "sv" },
    { name: "Equatorial Guinea", code: "gq" },
    { name: "Eritrea", code: "er" },
    { name: "Estonia", code: "ee" },
    { name: "Eswatini", code: "sz" },
    { name: "Ethiopia", code: "et" },
    { name: "Falkland Islands", code: "fk" },
    { name: "Faroe Islands", code: "fo" },
    { name: "Fiji", code: "fj" },
    { name: "Finland", code: "fi" },
    { name: "France", code: "fr" },
    { name: "French Guiana", code: "gf" },
    { name: "Gabon", code: "ga" },
    { name: "Gambia", code: "gm" },
    { name: "Georgia", code: "ge" },
    { name: "Germany", code: "de" },
    { name: "Ghana", code: "gh" },
    { name: "Gibraltar", code: "gi" },
    { name: "Greece", code: "gr" },
    { name: "Greenland", code: "gl" },
    { name: "Grenada", code: "gd" },
    { name: "Guadeloupe", code: "gp" },
    { name: "Guam", code: "gu" },
    { name: "Guatemala", code: "gt" },
    { name: "Guernsey", code: "gg" },
    { name: "Guinea", code: "gn" },
    { name: "Guinea-Bissau", code: "gw" },
    { name: "Guyana", code: "gy" },
    { name: "Haiti", code: "ht" },
    { name: "Honduras", code: "hn" },
    { name: "Hong Kong SAR China", code: "hk" },
    { name: "Hungary", code: "hu" },
    { name: "Iceland", code: "is" },
    { name: "India", code: "in" },
    { name: "Indonesia", code: "id" },
    { name: "Iran", code: "ir" },
    { name: "Iraq", code: "iq" },
    { name: "Ireland", code: "ie" },
    { name: "Isle of Man", code: "im" },
    { name: "Israel", code: "il" },
    { name: "Italy", code: "it" },
    { name: "Jamaica", code: "jm" },
    { name: "Japan", code: "jp" },
    { name: "Jersey", code: "je" },
    { name: "Jordan", code: "jo" },
    { name: "Kazakhstan", code: "kz" },
    { name: "Kenya", code: "ke" },
    { name: "Kiribati", code: "ki" },
    { name: "Kosovo", code: "xk" },
    { name: "Kuwait", code: "kw" },
    { name: "Kyrgyzstan", code: "kg" },
    { name: "Laos", code: "la" },
    { name: "Latvia", code: "lv" },
    { name: "Lebanon", code: "lb" },
    { name: "Lesotho", code: "ls" },
    { name: "Liberia", code: "lr" },
    { name: "Libya", code: "ly" },
    { name: "Liechtenstein", code: "li" },
    { name: "Lithuania", code: "lt" },
    { name: "Luxembourg", code: "lu" },
    { name: "Macao SAR China", code: "mo" },
    { name: "Madagascar", code: "mg" },
    { name: "Malawi", code: "mw" },
    { name: "Malaysia", code: "my" },
    { name: "Maldives", code: "mv" },
    { name: "Mali", code: "ml" },
    { name: "Malta", code: "mt" },
    { name: "Marshall Islands", code: "mh" },
    { name: "Martinique", code: "mq" },
    { name: "Mauritania", code: "mr" },
    { name: "Mauritius", code: "mu" },
    { name: "Mayotte", code: "yt" },
    { name: "Mexico", code: "mx" },
    { name: "Micronesia", code: "fm" },
    { name: "Moldova", code: "md" },
    { name: "Monaco", code: "mc" },
    { name: "Mongolia", code: "mn" },
    { name: "Montenegro", code: "me" },
    { name: "Montserrat", code: "ms" },
    { name: "Morocco", code: "ma" },
    { name: "Mozambique", code: "mz" },
    { name: "Myanmar (Burma)", code: "mm" },
    { name: "Namibia", code: "na" },
    { name: "Nauru", code: "nr" },
    { name: "Nepal", code: "np" },
    { name: "Netherlands", code: "nl" },
    { name: "New Caledonia", code: "nc" },
    { name: "New Zealand", code: "nz" },
    { name: "Nicaragua", code: "ni" },
    { name: "Niger", code: "ne" },
    { name: "Nigeria", code: "ng" },
    { name: "Niue", code: "nu" },
    { name: "Norfolk Island", code: "nf" },
    { name: "North Korea", code: "kp" },
    { name: "North Macedonia", code: "mk" },
    { name: "Northern Mariana Islands", code: "mp" },
    { name: "Norway", code: "no" },
    { name: "Oman", code: "om" },
    { name: "Pakistan", code: "pk" },
    { name: "Palau", code: "pw" },
    { name: "Palestinian Territories", code: "ps" },
    { name: "Panama", code: "pa" },
    { name: "Papua New Guinea", code: "pg" },
    { name: "Paraguay", code: "py" },
    { name: "Peru", code: "pe" },
    { name: "Philippines", code: "ph" },
    { name: "Pitcairn Islands", code: "pn" },
    { name: "Poland", code: "pl" },
    { name: "Portugal", code: "pt" },
    { name: "Puerto Rico", code: "pr" },
    { name: "Qatar", code: "qa" },
    { name: "Réunion", code: "re" },
    { name: "Romania", code: "ro" },
    { name: "Russia", code: "ru" },
    { name: "Rwanda", code: "rw" },
    { name: "Samoa", code: "ws" },
    { name: "San Marino", code: "sm" },
    { name: "São Tomé & Príncipe", code: "st" },
    { name: "Saudi Arabia", code: "sa" },
    { name: "Senegal", code: "sn" },
    { name: "Serbia", code: "rs" },
    { name: "Seychelles", code: "sc" },
    { name: "Sierra Leone", code: "sl" },
    { name: "Singapore", code: "sg" },
    { name: "Sint Maarten", code: "sx" },
    { name: "Slovakia", code: "sk" },
    { name: "Slovenia", code: "si" },
    { name: "Solomon Islands", code: "sb" },
    { name: "Somalia", code: "so" },
    { name: "South Korea", code: "kr" },
    { name: "South Sudan", code: "ss" },
    { name: "Spain", code: "es" },
    { name: "Sri Lanka", code: "lk" },
    { name: "St. Barthélemy", code: "bl" },
    { name: "St. Helena", code: "sh" },
    { name: "St. Kitts & Nevis", code: "kn" },
    { name: "St. Lucia", code: "lc" },
    { name: "St. Martin", code: "mf" },
    { name: "St. Pierre & Miquelon", code: "pm" },
    { name: "St. Vincent & Grenadines", code: "vc" },
    { name: "Sudan", code: "sd" },
    { name: "Suriname", code: "sr" },
    { name: "Svalbard & Jan Mayen", code: "sj" },
    { name: "Sweden", code: "se" },
    { name: "Switzerland", code: "ch" },
    { name: "Syria", code: "sy" },
    { name: "Taiwan", code: "tw" },
    { name: "Tajikistan", code: "tj" },
    { name: "Tanzania", code: "tz" },
    { name: "Thailand", code: "th" },
    { name: "Timor-Leste", code: "tl" },
    { name: "Togo", code: "tg" },
    { name: "Tokelau", code: "tk" },
    { name: "Tonga", code: "to" },
    { name: "Trinidad & Tobago", code: "tt" },
    { name: "Tunisia", code: "tn" },
    { name: "Turkey", code: "tr" },
    { name: "Turkmenistan", code: "tm" },
    { name: "Turks & Caicos Islands", code: "tc" },
    { name: "Tuvalu", code: "tv" },
    { name: "U.S. Virgin Islands", code: "vi" },
    { name: "Uganda", code: "ug" },
    { name: "Ukraine", code: "ua" },
    { name: "United Arab Emirates", code: "ae" },
    { name: "United Kingdom", code: "gb" },
    { name: "United States", code: "us" },
    { name: "Uruguay", code: "uy" },
    { name: "Uzbekistan", code: "uz" },
    { name: "Vanuatu", code: "vu" },
    { name: "Vatican City", code: "va" },
    { name: "Venezuela", code: "ve" },
    { name: "Vietnam", code: "vn" },
    { name: "Wallis & Futuna", code: "wf" },
    { name: "Western Sahara", code: "eh" },
    { name: "Yemen", code: "ye" },
    { name: "Zambia", code: "zm" },
    { name: "Zimbabwe", code: "zw" }
  ],

  UTC_TIMES: [
    '07:00 - 08:00 UTC',
    '15:00 - 16:00 UTC',
    '23:00 - 00:00 UTC'
  ],

  EVENTS: {
    bayview: {
      key: 'bayview',
      slug: 'bayview',
      route: 'register/goat/bayview/',
      seasonMode: 'monthly',
      name: 'GOAT CUP - BAYVIEW',
      shortName: 'GOAT CUP - BAYVIEW',
      heroTitleHtml: 'GOAT CUP <span class="accent">//</span> BAYVIEW',
      seasonBadge: 'BAYVIEW • MONTHLY',
      subtitle: 'Registration & Historic - Season 1',
      sectionRightTitle: 'WINNER REWARDS',
      trackSectionTitle: 'CIRCUIT & RULES',
      trackArt: 'assets/track_bayview.svg',
      trackSpecs: [
        { title: 'LOCATION', sub: 'BAYVIEW', accent: 'muted' },
        { title: 'DATE', sub: '20 DEC', highlight: true, accent: 'muted' },
        { title: 'FORMAT', sub: 'ELIMINATION', accent: 'muted' },
        { title: 'LENGTH', sub: '3.92 KM', laps: 3, accent: 'muted' }
      ],
      trackNote: 'Outer Ring track in Bayview. Register 2 cars with fixed colors. Cheats and dyno bugs mean instant disqualification.',
      fullRulesHtml: `
        <div class="rules-doc">
          <div class="rules-doc-hero"><h3>GOAT CUP RULES - BAYVIEW</h3><p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p><p class="rules-doc-sub goat-rules-sub">OFFICIAL REGULATIONS • BAYVIEW • NFSU2<br>NFSU2.XYZ WOTAN - CLANDESTINE HOST</p></div>
          <section class="rules-doc-sec">
            <h4>1. COMPETITION OVERVIEW</h4>
            <p>GOAT CUP - BAYVIEW is a monthly elimination race held on Bayview's Outer Ring circuit.</p>
            <ul class="rules-doc-list"><li><strong>Format:</strong> Elimination.</li><li><strong>Track:</strong> Outer Ring, Bayview.</li><li><strong>Distance:</strong> 3 laps • 3.92 km.</li><li><strong>Frequency:</strong> One independent edition each month.</li></ul>
            <p>Each edition is an independent monthly event, with its own winner, prize package, and official recognition.</p>
            <p>One driver is selected from each UTC bracket. A player may be selected in a maximum of one UTC bracket and cannot be counted in more than one bracket.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>2. WINNER'S PRIZE PACKAGE</h4>
            <p>The winner of the edition receives:</p>
            <ul class="rules-doc-list"><li><strong>1,000,000 Coins</strong></li><li><strong>GOAT Crew Tag</strong></li><li><strong>1 DVD</strong> (approximately 30 seconds)</li><li><strong>1 Magazine Edition</strong></li></ul>
            <p>The DVD will serve as an audiovisual record of the victory, while the magazine edition will commemorate the winner and their achievement.</p>
            <p>The GOAT Crew Tag represents official recognition of excellence in the Bayview underground racing scene.</p>
            <p>Each GOAT CUP event is independent of the KHANDESTINE LEAGUE. Winning a GOAT CUP does not directly affect the annual league standings or final results.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>3. VEHICLE REGISTRATION</h4>
            <p>Every participant must register two vehicles: one primary vehicle and one secondary vehicle.</p>
            <p>During the official lineup presentation, the competitor must be driving one of these two registered vehicles, maintaining its registered color and visual identification.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>4. COMPETITIVE INTEGRITY</h4>
            <p>The use of cheats, hacks, external tools providing unfair advantages, or exploitation of Dyno bugs is strictly prohibited.</p>
            <p>If a member holding a GOAT Crew Tag is caught cheating, the entire crew is disqualified from the competition.</p>
            <p>Any proven violation may result in immediate disqualification and forfeiture of the title and associated prizes.</p>
            <p>The community may participate in investigations by submitting recordings, screenshots, and other evidence. The organization may appoint community members as judges to review suspected violations.</p>
            <p>The accused participant must be given an opportunity to present their defense before a disciplinary decision is made.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>5. SAFETY CAR</h4>
            <p>At least one Safety Car must be present to provide operational support, monitor races, and assist with maintaining order.</p>
            <p>The Safety Car must not interfere with race results or provide competitive advantages.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>6. GENERAL PROVISIONS</h4>
            <p>Participation implies full acceptance of these regulations.</p>
            <p>The organization reserves the right to review exceptional situations and enforce disciplinary measures when necessary.</p>
            <p class="rules-doc-motto">GOAT is earned monthly.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>7. RACE EXECUTION, BRACKETS &amp; MONITORING</h4>
            <p>Races take place in Open World, Stage 6. Ghost Mode and Nitro Drift Mode are allowed.</p>
            <ol class="rules-doc-list">
              <li><strong>UTC brackets and finals:</strong> Registrations are divided into three UTC brackets. Elimination rounds run separately in each bracket until one racer remains. The three bracket winners advance to the overall final to compete for 3rd, 2nd, and 1st place.</li>
              <li><strong>Starting line and tie-breaks:</strong> Everyone starts from the same starting line used in the main world, with races run in World 33 for organization. Disputes or tie-breakers may be escalated to a lobby under the rules, where exact times are recorded. Nitro Drift Mode is unavailable in lobby races.</li>
              <li><strong>World monitoring and speed limit:</strong> A custom-built monitoring system stations Hummer H2s around the circuit in the main world to inspect game packets and run a speed radar. Any racer exceeding 400 km/h is disqualified.</li>
            </ol>
          </section>
        </div>
      `,
      briefingBadge: 'REGISTRATION',
      briefingText: 'Fill in all 6 fields to register.',
      rightTag: 'MONTHLY // 1M >>>',
      formatLabel: 'ELIMINATION',
      prizeHeadline: '1,000,000 COIN + STREET REWARDS',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/15eE0P9VyzdWFkNXcLu93N47LodClj5-sKzM55B83-2Y/edit?gid=0#gid=0',
      logo: 'assets/logo_goat.jpg',
      headerArt: 'assets/header_bayview.jpg',
      rewardsArt: 'assets/rewards_bayview.png',
      rewardsList: [
        { kicker: 'WINNER OF', value: '1,000,000 COIN', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'CREW TAG #GOAT', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: '30 SEC DVD', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'MAGAZINE COVER', accent: 'white' }
      ]
    },
    mw: {
      key: 'mw',
      slug: 'mw',
      route: 'register/goat/rockport/',
      seasonMode: 'monthly',
      name: 'GOAT CUP - ROCKPORT',
      shortName: 'GOAT CUP - ROCKPORT',
      heroTitleHtml: 'GOAT CUP <span class="accent">//</span> ROCKPORT',
      seasonBadge: 'ROCKPORT • MONTHLY',
      subtitle: 'Registration & Historic - Season 1',
      sectionRightTitle: 'WINNER REWARDS',
      trackSectionTitle: 'CIRCUIT & RULES',
      trackArt: 'assets/track_mw.svg',
      trackSpecs: [
        { title: 'LOCATION', sub: 'ROCKPORT', accent: 'muted' },
        { title: 'DATE', sub: '20 DEC', highlight: true, accent: 'muted' },
        { title: 'FORMAT', sub: 'ELIMINATION', accent: 'muted' },
        { title: 'LENGTH', sub: '7.00 KM', laps: 2, accent: 'muted' }
      ],
      trackNote: 'Highway 99 loop in Rockport. Register 2 cars with fixed colors. Cheats and dyno bugs mean instant disqualification.',
      fullRulesHtml: `
        <div class="rules-doc">
          <div class="rules-doc-hero">
            <h3>GOAT CUP — ROCKPORT</h3>
            <p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p>
            <p class="rules-doc-sub goat-rules-sub">OFFICIAL REGULATIONS • ROCKPORT MW<br>NFSU2.XYZ WOTAN - CLANDESTINE HOST</p>
          </div>
          <section class="rules-doc-sec">
            <h4>1. COMPETITION OVERVIEW</h4>
            <p>The GOAT CUP — ROCKPORT is a monthly underground racing competition held in the city of Rockport.</p>
            <p>Each edition is an independent seasonal event, with its own winner, prize package, and official recognition.</p>
            <ul class="rules-doc-list">
              <li><strong>Frequency:</strong> Once per month.</li>
              <li><strong>Location:</strong> Rockport.</li>
              <li><strong>Race distance:</strong> 2 laps.</li>
            </ul>
            <p>One driver is selected from each UTC bracket. A player may be selected in a maximum of one UTC bracket and cannot be counted in more than one bracket.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>2. WINNER'S PRIZE PACKAGE</h4>
            <p>The winner of each edition will receive:</p>
            <ul class="rules-doc-list">
              <li><strong>1,000,000 Coins</strong></li>
              <li><strong>1 DVD</strong> (approximately 30 seconds)</li>
              <li><strong>1 Magazine Edition</strong></li>
              <li><strong>GOAT Crew Tag</strong></li>
            </ul>
            <p>The DVD will serve as an audiovisual record of the victory, while the magazine edition will commemorate the winner and their achievement.</p>
            <p>The GOAT Crew Tag represents official recognition of excellence in the Rockport underground racing scene.</p>
            <p>Each GOAT CUP event is independent of the KHANDESTINE LEAGUE. Winning a GOAT CUP does not directly affect the annual league standings or final results.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>3. COMPETITIVE INTEGRITY</h4>
            <p>The use of cheats, hacks, external tools providing unfair advantages, or exploitation of Dyno bugs is strictly prohibited.</p>
            <p>If a member holding a GOAT Crew Tag is caught cheating, the entire crew is disqualified from the competition.</p>
            <p>Any proven violation may result in immediate disqualification and forfeiture of the title and associated prizes.</p>
            <p>The community may participate in investigations by submitting recordings, screenshots, and other evidence. The organization may appoint community members as judges to review suspected violations.</p>
            <p>The accused participant must be given an opportunity to present their defense before a disciplinary decision is made.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>4. SAFETY CAR</h4>
            <p>At least one Safety Car must be present to provide operational support, monitor races, and assist with maintaining order.</p>
            <p>The Safety Car must not interfere with race results or provide competitive advantages.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>5. VEHICLE REGISTRATION</h4>
            <p>Every participant must register two vehicles:</p>
            <ul class="rules-doc-list">
              <li>One primary vehicle.</li>
              <li>One secondary vehicle.</li>
            </ul>
            <p>During the official lineup presentation, the competitor must be driving one of these two registered vehicles, maintaining its registered color and visual identification.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>6. GENERAL PROVISIONS</h4>
            <p>Participation implies full acceptance of these regulations.</p>
            <p>The organization reserves the right to review exceptional situations and enforce disciplinary measures when necessary.</p>
            <p class="rules-doc-motto">GOAT is earned monthly.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>7. RACE EXECUTION, BRACKETS &amp; MONITORING</h4>
            <p>Races take place in Open World, Stage 6. Ghost Mode and Nitro Drift Mode are allowed.</p>
            <ol class="rules-doc-list">
              <li><strong>UTC brackets and finals:</strong> Registrations are divided into three UTC brackets. Elimination rounds run separately in each bracket until one racer remains. The three bracket winners advance to the overall final to compete for 3rd, 2nd, and 1st place.</li>
              <li><strong>Starting line and tie-breaks:</strong> Everyone starts from the same starting line used in the main world, with races run in World 33 for organization. Disputes or tie-breakers may be escalated to a lobby under the rules, where exact times are recorded. Nitro Drift Mode is unavailable in lobby races.</li>
              <li><strong>World monitoring and speed limit:</strong> A custom-built monitoring system stations Hummer H2s around the circuit in the main world to inspect game packets and run a speed radar. Any racer exceeding 400 km/h is disqualified.</li>
            </ol>
          </section>
        </div>
      `,
      briefingBadge: 'REGISTRATION',
      briefingText: 'Fill in all 6 fields to register.',
      rightTag: 'MONTHLY // 1M >>>',
      formatLabel: 'ELIMINATION',
      prizeHeadline: '1,000,000 COIN + STREET REWARDS',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/19Tk78UrrMGRhMlUWMRQLRLuaJ6g5PsJjg52xlvdyjAE/edit?gid=0#gid=0',
      logo: 'assets/logo_goat.jpg',
      headerArt: 'assets/header_mw.jpg',
      rewardsArt: 'assets/rewards_mw.png',
      rewardsList: [
        { kicker: 'WINNER OF', value: '1,000,000 COIN', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'CREW TAG #GOAT', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: '30 SEC DVD', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'MAGAZINE COVER', accent: 'white' }
      ]
    },
    league2027: {
      key: 'league2027',
      slug: 'league2027',
      route: 'register/league/khandestine/',
      seasonMode: 'manual',
      name: 'KHANDESTINE LEAGUE',
      shortName: 'KHANDESTINE LEAGUE',
      heroTitleHtml: 'KHANDESTINE <span class="accent">//</span> LEAGUE',
      heroKicker: 'NO CLAN WITHOUT A KHAN — CLAN-DESTINED FOR ONE CROWN',
      seasonBadge: 'ANNUAL POINTS',
      subtitle: 'Registration & Historic - Season 1',
      sectionRightTitle: 'WINNER REWARDS',
      trackSectionTitle: 'CIRCUIT & RULES',
      trackArt: 'assets/track_league2027.svg',
      trackSpecs: [
        { title: 'POINTS RANKING', sub: 'ANNUAL SEASON', accent: 'cash' },
        { title: 'MULTI-MAP', sub: 'SEASON SCHEDULE', accent: 'red' },
        { title: '2 CARS REQUIRED', sub: 'MAIN & BACKUP', accent: 'white' },
        { title: 'FIXED PAINT', sub: 'NO REPAINTS ALL YEAR', accent: 'white' }
      ],
      trackNote: 'Annual points league. Register 2 cars and keep their exact paint, decals, and look unchanged all season.',
      rulesPreview: '',
      fullRulesHtml: `
        <div class="rules-doc">
          <div class="rules-doc-hero">
            <h3>KHANDESTINE LEAGUE</h3>
            <p class="rules-doc-ban-alert"><strong>ATTENTION:</strong> Toyota Corolla GT-S (AE86) is banned.</p>
            <p class="rules-doc-sub">OFFICIAL REGULATIONS • 2027 SEASON • NEED FOR SPEED UNDERGROUND 2</p>
          </div>
          <section class="rules-doc-sec">
            <h4>1. CHAMPIONSHIP OVERVIEW</h4>
            <p>The KHANDESTINE LEAGUE is an annual underground racing championship running throughout the entire year of 2027.</p>
            <p>Unlike the seasonal GOAT CUP competitions, the KHANDESTINE LEAGUE is determined by cumulative points earned throughout the season.</p>
            <ul class="rules-doc-list">
              <li><strong>Competition Period:</strong> January – December 2027.</li>
              <li><strong>Format:</strong> Annual points-based championship.</li>
              <li><strong>Ranking System:</strong> Official cumulative leaderboard.</li>
            </ul>
            <p>The champion will be determined by the final standings at the end of the season, according to the scoring system established by the organization.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>2. CHAMPION'S PRIZE PACKAGE</h4>
            <p>The winner of the KHANDESTINE LEAGUE will receive:</p>
            <ul class="rules-doc-list">
              <li><strong>US$50 Cash Prize</strong></li>
              <li><strong>10,000,000 Coins</strong></li>
              <li><strong>1 DVD</strong></li>
              <li><strong>1 Magazine Edition</strong></li>
              <li><strong>KHAN Crew Tag</strong></li>
            </ul>
            <p>The KHAN title is the highest annual distinction awarded by the league, recognizing the competitor who demonstrates the greatest consistency and competitive performance throughout the season.</p>
            <p>The KHAN title is independent of all GOAT CUP achievements.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>3. COMPETITIVE INTEGRITY AND PROHIBITIONS</h4>
            <p>The integrity of the championship is essential to ensuring fair competition. The following practices are strictly prohibited:</p>
            <ol class="rules-doc-numlist">
              <li>Using cheats, hacks, or external tools that provide an unfair competitive advantage.</li>
              <li>Exploiting Dyno bugs or configuration flaws to gain an advantage.</li>
              <li>Manipulating race results, rankings, or competitive conditions.</li>
              <li>Using any method that compromises fair competition.</li>
            </ol>
            <h5>3.1. Community Investigation and Jury</h5>
            <p>The community will play an active role in monitoring and overseeing the championship.</p>
            <p>Any participant may submit recordings, screenshots, or other evidence indicating potential violations.</p>
            <p>The organization may appoint community members to serve as judges in cases involving suspected cheats, hacks, or bug exploitation.</p>
            <p>All reports must be reviewed based on evidence, and the accused participant must be given an opportunity to present their defense.</p>
            <h5>3.2. Penalties</h5>
            <ul class="rules-doc-list">
              <li>Immediate disqualification.</li>
              <li>Cancellation of results obtained through prohibited methods.</li>
              <li>Removal from the championship standings.</li>
              <li>Forfeiture of associated prizes.</li>
            </ul>
            <h5>3.3. Title Revocation</h5>
            <p>Any player who has previously won a GOAT or KHAN title and is subsequently proven to have used cheats, hacks, or prohibited methods will automatically lose the respective title.</p>
            <p>This rule also applies to titles won in previous seasons if prohibited conduct during the competition is subsequently proven.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>4. SAFETY CAR AND OPERATIONAL SUPPORT</h4>
            <p>At least one Safety Car must be present during all championship events. Its responsibilities include:</p>
            <ul class="rules-doc-list">
              <li>Monitoring the progress of races.</li>
              <li>Providing assistance in exceptional situations.</li>
              <li>Supporting race organization and track control.</li>
              <li>Helping maintain order during events.</li>
            </ul>
            <p>The Safety Car must not interfere with sporting results or provide competitive advantages to any participant.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>5. VEHICLE REGISTRATION AND IDENTIFICATION</h4>
            <p>All competitors must officially register two vehicles before participating in the championship:</p>
            <ul class="rules-doc-list">
              <li>One primary vehicle.</li>
              <li>One secondary vehicle.</li>
            </ul>
            <p>Both vehicles must have their respective colors and visual configurations properly documented.</p>
            <p>During the official lineup presentation, competitors must be driving one of their two registered vehicles. The vehicle presented must match the visual identification provided during registration, including its registered color. Unregistered vehicles or visual configurations that differ from the official registration are not permitted.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>6. VEHICLE VISUAL IDENTITY AND PRESERVATION</h4>
            <p><strong>Mandatory throughout the entire 2027 season.</strong> The KHANDESTINE LEAGUE requires all registered vehicles to maintain their original visual identity throughout the championship. Since all laps and races will be broadcast and audiovisually recorded, visual consistency is an essential part of the league's identity.</p>
            <ol class="rules-doc-numlist">
              <li>Repainting or changing the paint jobs of registered competition vehicles is strictly prohibited throughout the season.</li>
              <li>Originally registered colors must remain unchanged.</li>
              <li>Vinyls, decals, and sponsors must remain exactly as documented in the official registration.</li>
              <li>Replacing or modifying a vehicle's visual identity between races is not permitted.</li>
              <li>Sponsorship agreements and their respective visual identifications must be respected throughout the entire season.</li>
            </ol>
            <h5>6.1. Visual Identity Commitment</h5>
            <p>By entering the KHANDESTINE LEAGUE, each participant agrees to preserve the appearance of their registered vehicles throughout the entire championship. This requirement ensures:</p>
            <ul class="rules-doc-list">
              <li>Visual consistency across broadcasts.</li>
              <li>Accuracy and continuity in official recordings.</li>
              <li>Immediate recognition of competitors throughout the season.</li>
              <li>Preservation of each driver's established racing identity.</li>
            </ul>
            <p>The organization may use the original registration records as a reference when verifying potential vehicle modifications.</p>
          </section>
          <section class="rules-doc-sec">
            <h4>7. GENERAL PROVISIONS</h4>
            <ul class="rules-doc-list">
              <li>Registration implies full acceptance of these regulations.</li>
              <li>The organization reserves the right to review exceptional situations not explicitly covered by this document.</li>
              <li>All disciplinary decisions must be supported by evidence.</li>
              <li>Participants must respect the rules, fellow competitors, and the organization.</li>
              <li>Official results must be recorded and preserved for community reference.</li>
              <li>The organization may update or supplement these regulations whenever necessary, provided participants are notified in advance.</li>
            </ul>
          </section>
          <section class="rules-doc-sec">
            <h4>8. RECOGNITION AND LEGACY</h4>
            <p>The KHANDESTINE LEAGUE represents the highest annual competitive distinction within the underground racing community.</p>
            <p>While the GOAT CUP recognizes monthly excellence in Bayview and Rockport, the KHANDESTINE LEAGUE rewards the driver who demonstrates consistency and competitive superiority throughout the entire 2027 season.</p>
            <p>The GOAT CUP and KHANDESTINE LEAGUE are independent competitions, each with its own rankings, prizes, and titles.</p>
            <p class="rules-doc-motto">GOAT is earned monthly. KHAN is earned through the season.</p>
          </section>
        </div>
      `,
      briefingBadge: 'REGISTRATION',
      briefingText: 'Fill in all 6 fields to register.',
      rightTag: 'POINTS // KHAN >>>',
      formatLabel: 'POINTS',
      prizeHeadline: '$50 USD CASH + STREET REWARDS',
      prizeCashText: '$50 USD CASH',
      prizeRestText: ' + STREET REWARDS',
      sheetUrl: 'https://docs.google.com/spreadsheets/d/12PCqj2W3snHRvSRpsGZJKQnHLfI5rQ4Q04AmBYdRens/edit?gid=0#gid=0',
      logo: 'assets/logo_khan.svg',
      headerArt: 'assets/WOTAN_RACE_KHANDESTINE_2027.jpg',
      rewardsArt: 'assets/rewards_league2027.png',
      rewardsList: [
        { kicker: 'WINNER OF', value: '$50 USD CASH', accent: 'cash' },
        { kicker: 'WINNER OF', value: '10,000,000 COINS', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'DVD & MAG EDITION', accent: 'white' },
        { kicker: 'WINNER OF 1x', value: 'CREW TAG #KHAN', accent: 'white' }
      ]
    }
  },

  AVATAR_CATALOG: [
    { sex: 'female', ethnicity: 'afro', hair: 'short', file: 'nfsu2_avatar_female_afro_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'afro', hair: 'long', file: 'nfsu2_avatar_female_afro_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'afro', hair: 'bald', file: 'nfsu2_avatar_female_afro_careca_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'caucasian', hair: 'short', file: 'nfsu2_avatar_female_caucasian_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'caucasian', hair: 'long', file: 'nfsu2_avatar_female_caucasian_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'caucasian', hair: 'bald', file: 'nfsu2_avatar_female_caucasian_careca_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'east_asian', hair: 'short', file: 'nfsu2_avatar_female_east_asian_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'east_asian', hair: 'long', file: 'nfsu2_avatar_female_east_asian_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'east_asian', hair: 'bald', file: 'nfsu2_avatar_female_east_asian_careca_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'latino', hair: 'short', file: 'nfsu2_avatar_female_latino_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'latino', hair: 'long', file: 'nfsu2_avatar_female_latino_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'female', ethnicity: 'latino', hair: 'bald', file: 'nfsu2_avatar_female_latino_careca_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'caucasian', hair: 'short', file: 'nfsu2_avatar_male_caucasian_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'caucasian', hair: 'long', file: 'nfsu2_avatar_male_caucasian_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'caucasian', hair: 'bald', file: 'nfsu2_avatar_male_caucasian_careca_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'east_asian', hair: 'short', file: 'nfsu2_avatar_male_east_asian_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'east_asian', hair: 'long', file: 'nfsu2_avatar_male_east_asian_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'east_asian', hair: 'bald', file: 'nfsu2_avatar_male_east_asian_careca_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'latino', hair: 'short', file: 'nfsu2_avatar_male_latino_cabelo_curto_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'latino', hair: 'long', file: 'nfsu2_avatar_male_latino_cabelo_longo_blusa_branca_1280x720.png' },
    { sex: 'male', ethnicity: 'latino', hair: 'bald', file: 'nfsu2_avatar_male_latino_careca_blusa_branca_1280x720.png' }
  ],

  CAR_SPRITES: {
    'Acura RSX Type-S': 'acura_rsx_type_s.png',
    'Audi A3': 'audi_a3.png',
    'Audi TT': 'audi_tt.png',
    'Cadillac Escalade': 'cadillac_escalade.png',
    'Ford Focus ZX3': 'ford_focus_zx3.png',
    'Ford Mustang GT': 'ford_mustang_gt.png',
    'Honda Civic Si': 'honda_civic_si.png',
    'Hummer H2': 'hummer_h2.png',
    'Nissan Skyline GT-R R34': 'nissan_skyline_gtr_r34.png'
  },

  CAR_TINT_PRESETS: [
    { name: 'Pearl White', hex: '#ffffff' },
    { name: 'Midnight Blue', hex: '#1652c8' },
    { name: 'Candy Red', hex: '#e10600' },
    { name: 'Burnt Orange', hex: '#ff6b00' },
    { name: 'Lime Tuner', hex: '#39d314' },
    { name: 'Solar Yellow', hex: '#ffd000' },
    { name: 'Cyan Neon', hex: '#00c8ff' },
    { name: 'Deep Purple', hex: '#7b2cbf' },
    { name: 'Gunmetal', hex: '#7a869a' },
    { name: 'Obsidian Dark', hex: '#232733' }
  ],

  COUNTRY_ALIASES: {
    'brasil': 'br',
    'brazil': 'br',
    'eua': 'us',
    'estados unidos': 'us',
    'usa': 'us',
    'japao': 'jp',
    'japão': 'jp',
    'alemanha': 'de',
    'italia': 'it',
    'itália': 'it',
    'franca': 'fr',
    'frança': 'fr',
    'espanha': 'es',
    'reino unido': 'gb',
    'inglaterra': 'gb',
    'uk': 'gb',
    'coreia do sul': 'kr',
    'coreia': 'kr',
    'canada': 'ca',
    'canadá': 'ca',
    'mexico': 'mx',
    'méxico': 'mx',
    'holanda': 'nl',
    'suecia': 'se',
    'suécia': 'se',
    'suica': 'ch',
    'suíça': 'ch',
    'russia': 'ru',
    'rússia': 'ru',
    'polonia': 'pl',
    'polônia': 'pl',
    'turquia': 'tr',
    'grecia': 'gr',
    'grécia': 'gr',
    'belgica': 'be',
    'bélgica': 'be',
    'austria': 'at',
    'áustria': 'at',
    'noruega': 'no',
    'dinamarca': 'dk',
    'finlandia': 'fi',
    'finlândia': 'fi',
    'irlanda': 'ie',
    'escocia': 'gb',
    'ucrania': 'ua',
    'ucrânia': 'ua',
    'india': 'in',
    'índia': 'in',
    'arabia saudita': 'sa',
    'emirados arabes': 'ae',
    'africa do sul': 'za',
    'marrocos': 'ma',
    'egito': 'eg',
    'nova zelandia': 'nz',
    'nova zelândia': 'nz',
    'tailandia': 'th',
    'tailândia': 'th',
    'indonesia': 'id',
    'indonésia': 'id',
    'filipinas': 'ph',
    'vietna': 'vn',
    'vietnã': 'vn',
    'republica tcheca': 'cz',
    'república tcheca': 'cz',
    'romenia': 'ro',
    'romênia': 'ro',
    'hungria': 'hu',
    'croacia': 'hr',
    'croácia': 'hr',
    'servia': 'rs',
    'sérvia': 'rs',
    'paraguai': 'py',
    'uruguai': 'uy',
    'bolivia': 'bo',
    'bolívia': 'bo',
    'equador': 'ec',
    'colombia': 'co',
    'colômbia': 'co',
    'venezuela': 've',
    'chile': 'cl',
    'argentina': 'ar',
    'peru': 'pe',
    'portugal': 'pt'
  }
};

(function () {
  function syncBayviewHeaderNav() {
    const linksWrap = document.querySelector('.top-nav .nav-links');
    if (!linksWrap) return;

    const isHttp = window.location.protocol.startsWith('http');
    const depth = Math.max(0, Number((document.body && document.body.dataset && document.body.dataset.depth) || 0));
    const base = isHttp ? '/' : (depth > 0 ? '../'.repeat(depth) : './');
    const isBayviewRoute = Boolean(
      (document.body && document.body.dataset && document.body.dataset.liveRoute === 'bayview-live') ||
      /\/bayview_live(?:\/|$)/i.test(window.location.pathname || '')
    );

    let bvLink = linksWrap.querySelector('[data-nav-key="bayview-live"], a[href*="bayview_live"]');
    if (!bvLink) {
      bvLink = document.createElement('a');
      bvLink.className = 'nav-pill';
      bvLink.setAttribute('data-nav-key', 'bayview-live');
      bvLink.href = base + 'bayview_live/';
      bvLink.textContent = 'BAYVIEW';
      const goatPill = Array.from(linksWrap.querySelectorAll('.nav-pill')).find(el => {
        const txt = el.textContent.trim().toUpperCase();
        return /goat_cup/i.test(el.getAttribute('href') || '') || txt === 'GOAT' || txt === 'GOAT CUP';
      });
      if (goatPill && goatPill.parentNode === linksWrap) {
        linksWrap.insertBefore(bvLink, goatPill);
      } else {
        linksWrap.appendChild(bvLink);
      }
    }

    if (isBayviewRoute) {
      linksWrap.querySelectorAll('.nav-pill.active').forEach(el => {
        if (el !== bvLink) el.classList.remove('active');
      });
      bvLink.classList.add('active');
    }
  }

  function startBayviewHeaderObserver() {
    syncBayviewHeaderNav();
    const target = document.getElementById('app') || document.body || document.documentElement;
    if (!target || typeof MutationObserver !== 'function') return;
    const obs = new MutationObserver(() => syncBayviewHeaderNav());
    obs.observe(target, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startBayviewHeaderObserver);
  } else {
    startBayviewHeaderObserver();
  }
})();
