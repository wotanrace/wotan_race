/* WOTAN RACE // DEAD INVITE Canyon Duel Controller (250+ Total Wins Gate) */
(function () {
  'use strict';

  if (window.WotanSiteNav && typeof window.WotanSiteNav.mount === 'function') {
    window.WotanSiteNav.mount('diNavMount', 'dead_invite', '../');
  }

  // Standard Wotan Race hero banner: the same parallax Hummer header used on
  // Bayview Live, rendered by the shared home-hero engine from the app bundle.
  // The Dead Invite banner art/copy lives below it in .di-hero (index.html).
  function mountHero() {
    if (window.__diHeroMounted) return;
    const mount = document.getElementById('diHeroMount');
    if (!mount || typeof window.WotanRenderHomeHeroFrame !== 'function') return;
    mount.innerHTML = window.WotanRenderHomeHeroFrame('../');
    window.__diHeroMounted = true;
    const hero = mount.querySelector('.home-hero-card');
    if (!hero) return;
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
        const pageCopy = rig.pageHeaders && rig.pageHeaders.dead_invite;
        if (pageCopy && typeof window.WotanApplyPageHeaderCopy === 'function') {
          window.WotanApplyPageHeaderCopy(hero, pageCopy);
        }
      })
      .catch(() => {});
  }
  mountHero();

  const OVERALL_URL = 'https://raw.githubusercontent.com/wotanrace/wotan_race/main/RACE_TRACKER/overall.json';
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SURVIVOR_TIERS = [
    { tier: 1, need: 1, id: 'survivor_1x', name: 'SURVIVOR I (BASIC)', tag: '1x CANYON WIN', desc: 'Survive your first 9-race Dead Invite series.' },
    { tier: 2, need: 3, id: 'survivor_3x', name: 'SURVIVOR II (STEEL)', tag: '3x CANYON WINS', desc: 'Prevail in 3 mortal 250-trophy canyon duels.' },
    { tier: 3, need: 5, id: 'survivor_5x', name: 'SURVIVOR III (CRIMSON)', tag: '5x CANYON WINS', desc: 'Harvested 5 canyon veterans across 9-race series.' },
    { tier: 4, need: 7, id: 'survivor_7x', name: 'SURVIVOR IV (HELLFIRE)', tag: '7x CANYON WINS', desc: 'Feared canyon phantom with 7 mortal victories.' },
    { tier: 5, need: 9, id: 'survivor_9x', name: 'SURVIVOR V (GOLDEN CROWN)', tag: '9x SUPREME CROWN', desc: 'Pure golden immortal — survived 9 Dead Invites.' },
  ];

  let qualifiedDrivers = [];
  let invites = [];
  let statsMap = {};

  function getSession() {
    if (window.WotanSiteNav && typeof window.WotanSiteNav.getSession === 'function') {
      return window.WotanSiteNav.getSession();
    }
    try { return JSON.parse(localStorage.getItem('wotan_vault_session_v1') || 'null'); } catch (_) { return null; }
  }

  function currentNick() {
    const s = getSession();
    return String((s && s.user && s.user.nickname) || '').trim();
  }

  function currentToken() {
    const s = getSession();
    return String((s && s.sessionToken) || '').trim();
  }

  function setMsg(text, type) {
    const el = document.getElementById('diMsgBox');
    if (!el) return;
    el.className = 'di-msg-box' + (type ? ' is-' + type : '');
    el.textContent = text;
  }

  function renderAll() {
    const myNick = currentNick();
    const myKey = myNick.toLowerCase();
    const myQual = qualifiedDrivers.find(d => d.winner.toLowerCase() === myKey);
    const myWins = myQual ? myQual.wins : 0;
    const isAdmin = Boolean(getSession() && getSession().user && getSession().user.isAdmin);
    const unlocked = Boolean(myQual && myQual.wins >= 250);

    const gatePill = document.getElementById('diYourGatePill');
    if (gatePill) {
      if (!myNick) {
        gatePill.textContent = 'SIGN IN TO CHECK 250+ GATE';
        gatePill.classList.remove('is-unlocked');
      } else if (unlocked) {
        gatePill.textContent = `UNLOCKED // ${myNick} (${myWins} WINS)`;
        gatePill.classList.add('is-unlocked');
      } else {
        gatePill.textContent = `LOCKED // ${myNick}: ${myWins} / 250 WINS`;
        gatePill.classList.remove('is-unlocked');
      }
    }

    const qCount = document.getElementById('diQualCount');
    if (qCount) qCount.textContent = String(qualifiedDrivers.length);

    const sel = document.getElementById('diTargetSelect');
    if (sel) {
      const choices = qualifiedDrivers.filter(d => d.winner.toLowerCase() !== myKey);
      sel.innerHTML = choices.length
        ? choices.map(d => `<option value="${esc(d.winner)}">${esc(d.winner)} (${d.wins} WINS · ${d.trophies || 0} TROPHIES)</option>`).join('')
        : '<option value="">No rival with 250+ wins</option>';
    }

    const sendBtn = document.getElementById('diSendInviteBtn');
    if (sendBtn) sendBtn.disabled = !unlocked || !currentToken();

    const rosterEl = document.getElementById('diQualRoster');
    if (rosterEl) {
      rosterEl.innerHTML = qualifiedDrivers.length
        ? qualifiedDrivers.map((d, idx) => {
            const st = statsMap[d.winner.toLowerCase()] || {};
            return `<article class="di-qual-card">
              <div>
                <strong>#${idx + 1} · ${esc(d.winner)}</strong>
                <small>SURVIVOR WINS: ${st.survivorWins || 0} · NET CANYON TROPHIES: ${(st.trophiesNet || 0) >= 0 ? '+' : ''}${st.trophiesNet || 0}</small>
              </div>
              <span class="di-qual-wins">${d.wins} WINS</span>
            </article>`;
          }).join('')
        : '<div class="di-empty">No drivers have reached 250+ overall wins yet.</div>';
    }

    const invEl = document.getElementById('diInvitesList');
    if (invEl) {
      invEl.innerHTML = invites.length
        ? invites.map(inv => {
            const isTarget = myKey && inv.targetKey === myKey;
            const isParticipant = myKey && (inv.challengerKey === myKey || inv.targetKey === myKey);
            let actHtml = '';
            if (inv.status === 'PENDING' && (isTarget || isAdmin)) {
              actHtml = `<div class="di-invite-actions">
                <button type="button" class="di-btn is-gold" data-di-resp="${esc(inv.inviteId)}" data-accept="1">ACCEPT (-250 TROPHIES)</button>
                <button type="button" class="di-btn is-ghost" data-di-resp="${esc(inv.inviteId)}" data-accept="0">DECLINE</button>
              </div>`;
            } else if (inv.status === 'ACCEPTED' && (isParticipant || isAdmin)) {
              actHtml = `<div class="di-invite-actions">
                <button type="button" class="di-btn is-red" data-di-win="${esc(inv.inviteId)}" data-winner="${esc(inv.challenger)}">+1 RACE: ${esc(inv.challenger)}</button>
                <button type="button" class="di-btn is-red" data-di-win="${esc(inv.inviteId)}" data-winner="${esc(inv.target)}">+1 RACE: ${esc(inv.target)}</button>
              </div>`;
            }
            const stCls = inv.status === 'ACCEPTED' ? 'is-accepted' : (inv.status === 'COMPLETED' ? 'is-completed' : '');
            return `<article class="di-invite-card">
              <div class="di-invite-top">
                <span>${esc(inv.challenger)} <em>(${inv.challengerScore})</em> VS <em>(${inv.targetScore})</em> ${esc(inv.target)}</span>
                <span class="di-st-pill ${stCls}">${esc(inv.status)}</span>
              </div>
              <small style="color:#94a3b8;font-size:11.5px;">WAGER: 250 TROPHIES EACH · SERIES OF 9 CANYON RACES${inv.winner ? ` · CHAMPION: <b style="color:#fde047">${esc(inv.winner)} (+500 POT)</b>` : ''}</small>
              ${actHtml}
            </article>`;
          }).join('')
        : '<div class="di-empty">No Dead Invites issued yet. Reach 250+ total wins to challenge a veteran.</div>';

      invEl.querySelectorAll('[data-di-resp]').forEach(btn => {
        btn.addEventListener('click', () => postDeadAction({
          action: 'respondDeadInvite',
          inviteId: btn.dataset.diResp,
          accept: btn.dataset.accept === '1',
        }));
      });
      invEl.querySelectorAll('[data-di-win]').forEach(btn => {
        btn.addEventListener('click', () => postDeadAction({
          action: 'recordDeadInviteRace',
          inviteId: btn.dataset.diWin,
          raceWinnerNick: btn.dataset.winner,
        }));
      });
    }

    const mySurvWins = Number((statsMap[myKey] && statsMap[myKey].survivorWins) || 0);
    const survEl = document.getElementById('diSurvivorGrid');
    if (survEl) {
      survEl.innerHTML = SURVIVOR_TIERS.map(t => {
        const earned = mySurvWins >= t.need;
        return `<article class="di-surv-card is-tier-${t.tier}${earned ? ' is-earned' : ''}">
          <img src="../assets/licenses/ach_survivor_gold.webp" alt="${esc(t.name)}">
          <span>${esc(t.tag)}</span>
          <strong>${esc(t.name)}</strong>
          <small>${esc(t.desc)}</small>
        </article>`;
      }).join('');
    }
  }

  async function postDeadAction(payload) {
    const url = apiUrl();
    const token = currentToken();
    if (!url || !token) { setMsg('Sign in required to act on Dead Invites.', 'err'); return; }
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ sessionToken: token }, payload)),
      });
      const json = await res.json();
      if (!json || !json.ok) {
        setMsg((json && json.error) || 'Action rejected.', 'err');
      } else {
        setMsg('Dead Invite ledger updated.', 'ok');
        await refresh();
      }
    } catch (_) {
      setMsg('Network error communicating with Wotan Vault.', 'err');
    }
  }

  async function refresh() {
    const url = apiUrl();
    const [ovRes, diRes] = await Promise.allSettled([
      fetch(`${OVERALL_URL}?_=${Math.floor(Date.now() / 60000)}`),
      url ? fetch(`${url}?action=deadInviteData&_=${Date.now()}`) : Promise.resolve(null),
    ]);
    if (ovRes.status === 'fulfilled' && ovRes.value && ovRes.value.ok) {
      const ov = await ovRes.value.json();
      qualifiedDrivers = (Array.isArray(ov.ranking) ? ov.ranking : [])
        .filter(r => Number(r.wins || 0) >= 250)
        .sort((a, b) => Number(b.wins || 0) - Number(a.wins || 0));
    }
    if (diRes.status === 'fulfilled' && diRes.value && diRes.value.ok) {
      const dj = await diRes.value.json();
      if (dj && dj.ok) {
        invites = Array.isArray(dj.invites) ? dj.invites : [];
        statsMap = (dj.stats && typeof dj.stats === 'object') ? dj.stats : {};
      }
    }
    renderAll();
  }

  function wire() {
    document.getElementById('diSendInviteBtn')?.addEventListener('click', () => {
      const target = (document.getElementById('diTargetSelect') || {}).value || '';
      if (!target) { setMsg('Select an eligible 250+ win veteran.', 'err'); return; }
      postDeadAction({ action: 'createDeadInvite', targetNickname: target });
    });
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
