/* WOTAN RACE // Battle CAR'ds Commercial Showcase + Interactive 3D Foil & Back-Flip Controller */
(function () {
  'use strict';

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('bcNavMount', 'battle_cards', '../');
  }

  // Standard Wotan Race hero banner: the same parallax Hummer header used on
  // Bayview Live, rendered by the shared home-hero engine from the app bundle.
  // The golden CAR'ds copy lives below it in .bc-intro (index.html).
  function mountHero() {
    const mount = document.getElementById('bcHeroMount');
    if (!mount || typeof window.WotanRenderHomeHeroFrame !== 'function') return;
    mount.innerHTML = window.WotanRenderHomeHeroFrame('../');
    // Battle CAR'ds hero art: left Hummer reads CARD, right reads GAME
    // (pre-mirrored, the hero CSS flips the right Hummer), center cards
    // read CARDS with the R joker raised.
    const hummerLeft = mount.querySelector('.home-hero-hummer-left');
    const hummerRight = mount.querySelector('.home-hero-hummer-right');
    const logoCards = mount.querySelector('.home-hero-logo-cards-image');
    if (hummerLeft) hummerLeft.src = '../assets/battle_cards/hummer_card.webp?v=20261227bcart3';
    if (hummerRight) hummerRight.src = '../assets/battle_cards/hummer_game.webp?v=20261227bcart3';
    if (logoCards) logoCards.src = '../assets/battle_cards/cards_logo.webp?v=20261227bcart3';
    const hero = mount.querySelector('.home-hero-card');
    if (!hero) return;
    // Owner tagline for this page only (2026-12-29): replaces the shared
    // hero default "Racing hearts. Roaring engines." — CAR highlighted.
    // Re-applied if the async page-header copy config overwrites it.
    const applyBattleTagline = () => {
      const tagline = hero.querySelector('.hero-sub');
      if (!tagline) return;
      if (tagline.querySelector('.bc-hero-car')) { tagline.hidden = false; return; }
      tagline.innerHTML = 'Multiversal NFSU2 Battle <span class="bc-hero-car">CAR</span>\'ds game';
      tagline.hidden = false;
    };
    applyBattleTagline();
    if (typeof MutationObserver === 'function') {
      new MutationObserver(applyBattleTagline).observe(hero, { childList: true, subtree: true, characterData: true });
    }
    if (typeof window.WotanApplyHomeHeroEffects === 'function') {
      window.WotanApplyHomeHeroEffects(hero, window.WotanHomeHeroConfig);
    }
    if (typeof window.WotanInitHomeHeroParallax === 'function') {
      window.WotanInitHomeHeroParallax(hero);
    }
    // Pick up the saved parallax rig (same config Bayview Live uses), so admin
    // hero tweaks apply here too instead of freezing the defaults.
    const url = String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
    if (!url) return;
    fetch(`${url}?action=parallaxRig&_=${Date.now()}`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        const rig = data && data.ok && data.parallaxRig;
        if (!rig) return;
        if (typeof window.WotanCacheParallaxRigConfig === 'function') {
          window.WotanCacheParallaxRigConfig(rig);
        }
        if (rig.homepageHero) {
          window.WotanHomeHeroConfig = rig.homepageHero;
          if (typeof window.WotanCacheHomeHeroConfig === 'function') {
            window.WotanCacheHomeHeroConfig(rig.homepageHero);
          }
          if (typeof window.WotanApplyHomeHeroEffects === 'function') {
            window.WotanApplyHomeHeroEffects(hero, rig.homepageHero);
          }
        }
        const pageCopy = rig.pageHeaders && rig.pageHeaders.battle_cards;
        if (pageCopy && typeof window.WotanApplyPageHeaderCopy === 'function') {
          window.WotanApplyPageHeaderCopy(hero, pageCopy);
        }
      })
      .catch(() => {});
  }
  mountHero();

  const E = window.WotanCarCardsEngine;
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SAMPLES = {
    hummer: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'HUMMER', hash: '0x6126dd4d' }, visual: { plate: { text: 'WOTAN' }, neon: { underglow: { rgb: [57, 255, 20] } } }, performance: { levels: { weight: 0, transmission: 2, nitrous: 3, engine: 3, turbo: 3, suspension: 0, brakes: 2, ecu: 3, tires: 3 }, parts: new Array(24).fill(0).map((_, i) => i + 6), uniques: [] } },
    cturix: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'SKYLINE', hash: '0x11111111' }, visual: { plate: { text: 'CTX008' }, neon: { underglow: { rgb: [57, 255, 20] } }, parts: { kitCarbon: 'l3', spoiler: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(36).fill(0).map((_, i) => i), uniques: [] } },
    snowysilvia: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: 'G35', hash: '0x22222222' }, visual: { plate: { text: 'SNWCOAT' }, neon: { underglow: { rgb: [57, 255, 20] } }, parts: { spoiler: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(36).fill(0).map((_, i) => i), uniques: [] } },
    monroe: { format: 'nfsu2-car-blueprint', v: 1, game: 'ug2', carModel: { id: '350Z', hash: '0x33333333' }, visual: { plate: { text: 'HWKWND75' }, neon: { underglow: { rgb: [255, 65, 210] } }, parts: { hoodCarbon: 'l2', wideBody: 'l1' } }, performance: { levels: { weight: 3, transmission: 3, nitrous: 3, engine: 3, turbo: 3, suspension: 3, brakes: 3, ecu: 3, tires: 3 }, parts: new Array(35).fill(0).map((_, i) => i), uniques: ['engine', 'turbo'] } },
  };

  const EXAMPLE_DECK = [
    { cardId: 'EX_WOTAN_H2', slug: 'hummer', owner: 'Wotan', portraitFile: 'hero_hummer.webp', raw: SAMPLES.hummer },
    { cardId: 'EX_CTURIX_R34', slug: 'cturix', owner: 'CturiX', portraitFile: 'hero_cturix.webp', raw: SAMPLES.cturix },
    { cardId: 'EX_SNOWY_G35', slug: 'snowysilvia', owner: 'SnowySilvia', portraitFile: 'hero_snowysilvia.webp', raw: SAMPLES.snowysilvia },
    { cardId: 'EX_MONROE_350Z', slug: 'monroe', owner: 'Monroe_the_Cat', portraitFile: 'hero_monroe.webp', raw: SAMPLES.monroe },
    { cardId: 'EX_WUSHOO_R34', slug: 'nicolas_wushoo', owner: 'nicolas_wushoo', portraitFile: 'hero_nicolas_wushoo.webp', raw: Object.assign({}, SAMPLES.cturix, { visual: { plate: { text: 'WUSHOO' }, neon: { underglow: { rgb: [57, 255, 20] } } }, performance: { levels: SAMPLES.cturix.performance.levels, parts: new Array(35).fill(0), uniques: ['weight', 'engine', 'turbo'] } }) },
  ].map(h => Object.assign(E.computeCarCardStats(h.raw, { owner: h.owner, slug: h.slug, imageUrl: h.portraitFile }), { cardId: h.cardId }));

  const ACH_LIST = [
    { id: 'cards_forge_1', title: "FORGED 1 CAR'd", desc: 'Generate 1 car card via your Profile', field: 'forgedTotal', min: 1 },
    { id: 'cards_forge_3', title: "FORGED 3 CAR'ds", desc: 'Generate 3 car cards via your Profile', field: 'forgedTotal', min: 3 },
    { id: 'cards_forge_5', title: 'FULL DECK (5/5)', desc: 'Generate 5 cards for a complete deck', field: 'forgedTotal', min: 5 },
    { id: 'cards_1v1_1', title: '1x1 DUELIST I', desc: 'Win 1x1 matchmaking 1 time', field: 'wins1v1', min: 1 },
    { id: 'cards_1v1_5', title: '1x1 DUELIST V', desc: 'Win 1x1 matchmaking 5 times', field: 'wins1v1', min: 5 },
    { id: 'cards_1v1_10', title: '1x1 OVERLORD X', desc: 'Win 1x1 matchmaking 10 times', field: 'wins1v1', min: 10 },
    { id: 'cards_3v3_1', title: '3x3 SQUAD I', desc: 'Win 3x3 matchmaking 1 time', field: 'wins3v3', min: 1 },
    { id: 'cards_3v3_5', title: '3x3 SQUAD V', desc: 'Win 3x3 matchmaking 5 times', field: 'wins3v3', min: 5 },
    { id: 'cards_3v3_10', title: '3x3 WARLORD X', desc: 'Win 3x3 matchmaking 10 times', field: 'wins3v3', min: 10 },
    { id: 'cards_5v5_1', title: '5x5 DECKMASTER I', desc: 'Win 5x5 matchmaking 1 time', field: 'wins5v5', min: 1 },
    { id: 'cards_5v5_5', title: '5x5 DECKMASTER V', desc: 'Win 5x5 matchmaking 5 times', field: 'wins5v5', min: 5 },
    { id: 'cards_5v5_10', title: '5x5 EMPEROR X', desc: 'Win 5x5 matchmaking 10 times', field: 'wins5v5', min: 10 },
  ];

  function currentNickKey() {
    const s = (window.WotanSiteNav && window.WotanSiteNav.getSession && window.WotanSiteNav.getSession()) || null;
    return String((s && s.user && s.user.nickname) || '').trim().toLowerCase();
  }

  function renderExamples() {
    const deckEl = document.getElementById('bcExampleDeck');
    if (!deckEl) return;
    deckEl.innerHTML = EXAMPLE_DECK.map(c => E.renderCarCardHtml(c, {
      assetBase: '../assets/car_cards/',
      licenseBase: '../assets/licenses/',
      example: false,
      cardId: c.cardId,
    })).join('');

    // Wire 3D Interactive Tilt Foil + Flip-to-Back (click or flip button)
    deckEl.querySelectorAll('.wcc-card-scene').forEach(sceneEl => {
      const card3d = sceneEl.querySelector('.wcc-card-3d');
      sceneEl.addEventListener('click', () => {
        sceneEl.classList.toggle('is-flipped');
      });
      sceneEl.addEventListener('pointermove', e => {
        if (sceneEl.classList.contains('is-flipped') || !card3d) return;
        const r = sceneEl.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        card3d.style.setProperty('--ry', (nx * 14).toFixed(2) + 'deg');
        card3d.style.setProperty('--rx', (-ny * 12).toFixed(2) + 'deg');
      });
      sceneEl.addEventListener('pointerleave', () => {
        if (!card3d) return;
        card3d.style.setProperty('--ry', '0deg');
        card3d.style.setProperty('--rx', '0deg');
      });
    });
  }

  function renderAchievements(statsMap) {
    const myRow = (statsMap && currentNickKey() && statsMap[currentNickKey()]) || {};
    const grid = document.getElementById('bcAchGrid');
    if (!grid) return;
    grid.innerHTML = ACH_LIST.map(a => {
      const earned = Number(myRow[a.field] || 0) >= a.min;
      return `<article class="bc-ach-tile${earned ? ' is-earned' : ''}">
        <img src="../assets/licenses/ach_battle_cards.webp" alt="">
        <div><strong>${esc(a.title)}</strong><small>${esc(a.desc)}${earned ? ' · UNLOCKED' : ''}</small></div>
      </article>`;
    }).join('');
  }

  async function init() {
    renderExamples();
    renderAchievements({});
    const url = apiUrl();
    if (!url) return;
    try {
      const res = await fetch(`${url}?action=battleCardsData&_=${Date.now()}`);
      const json = await res.json();
      if (json && json.ok && json.stats) renderAchievements(json.stats);
    } catch (_) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
