(function () {
  function getHomeHref(root) {
    return window.location.protocol.startsWith('http') ? '/' : (root + 'index.html');
  }
  function render(activeKey, root) {
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const homeHref = getHomeHref(root);
    const effectiveKey = activeKey === 'standings' || activeKey === 'past-winners-khandestine' ? 'league2027' : activeKey;
    const renderItemHtml = i => `
      <a class="nav-pill ${i.live ? 'live-pill' : ''} ${effectiveKey === i.key ? 'active' : ''}" href="${i.href}">
        ${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}
      </a>
    `;
    const goatCupLinkHtml = renderItemHtml({
      key: 'goat-cup',
      label: 'GOAT',
      href: linkBase + 'goat_cup/'
    });
    const itemsAfterCup = [
      { key: 'league2027', label: '2027 LEAGUE', href: linkBase + 'league/' },
      { key: 'dvds', label: 'DVD', href: linkBase + 'dvds/' },
      { key: 'magazines', label: 'MAG', href: linkBase + 'magazines/' },
      { key: 'bvtv', label: 'LIVE', href: linkBase + 'bvtv/', live: true },
      { key: 'community', label: 'COMMUNITY', href: linkBase + 'community/' },
      { key: 'socials', label: 'LINKS', href: linkBase + 'socials/' },
      { key: 'suggestions', label: 'SUGGESTIONS', href: linkBase + 'suggestions/' },
      { key: 'reward', label: 'REWARD', href: linkBase + 'reward/' }
    ];
    return `
      <nav class="top-nav" aria-label="Primary Navigation">
        <span class="nav-language-control" aria-label="Language: English"><span class="nav-language-dot"></span><span role="img" aria-label="English">🇬🇧</span><span>EN</span></span>
        <a class="nav-brand" href="${homeHref}">
          <span style="display:inline-flex;align-items:center;gap:8px;"><span class="nav-dot"></span><span>wotanrace.org</span></span>
        </a>
        <button type="button" id="navMobileToggle" class="nav-mobile-toggle" aria-label="Open menu" aria-expanded="false"><span class="nav-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span></button>
        <div class="nav-links" id="navMobileMenu">
          <button type="button" id="navMobileClose" class="nav-mobile-close" aria-label="Close menu"><span class="nav-close-icon" aria-hidden="true">×</span></button>
          ${renderItemHtml({ key: 'home', label: 'PORTAL', href: homeHref })}
          ${goatCupLinkHtml}
          ${itemsAfterCup.map(renderItemHtml).join('')}
        </div>
        <div id="navAuthSlot" class="nav-auth-slot"></div>
      </nav>
    `;
  }

  window.WotanSiteNav = { render: render };
})();
