(function () {
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  let provider = null;
  let social = null;
  let currentName = '';
  let activeTab = 'overview';
  let chatTimer = 0;

  function authState() { return window.WotanApp && window.WotanApp.getVaultState ? window.WotanApp.getVaultState() : {}; }
  function getRaceList(name) {
    if (!provider) return [];
    const data = provider.getData() || {};
    const all = [].concat(data.recentRaces || [], data.races || [], provider.getArchive() || [], data.lastRace ? [data.lastRace] : []);
    const key = String(name || '').trim().toLowerCase();
    const unique = new Map();
    all.forEach(race => {
      if (!race || race.final === false) return;
      const players = Array.isArray(race.players) ? race.players : [];
      const player = players.find(p => String((p && (p.name || p.nickname || p.winner)) || '').trim().toLowerCase() === key);
      const isWinner = String(race.winner || '').trim().toLowerCase() === key;
      if (!player && !isWinner) return;
      const id = String(race.id || (race.raceNumber ? 'num:' + race.raceNumber : race.finishedAt || race.updatedAt || ''));
      if (!id) return;
      const pos = player ? String(player.pos || '') : '1';
      const time = player && player.time ? player.time : (isWinner ? race.winnerTime : '');
      const item = { id:id, number:race.raceNumber || race.number || '—', finishedAt:race.finishedAt || race.updatedAt || '', pos:pos, time:time, winner:isWinner };
      if (!unique.has(id)) unique.set(id,item);
    });
    return Array.from(unique.values()).sort((a,b) => epoch(b.finishedAt)-epoch(a.finishedAt) || Number(b.number || 0)-Number(a.number || 0));
  }
  function epoch(value) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 1000000000000) return n;
    const parsed = Date.parse(value || '');
    return Number.isFinite(parsed) ? parsed : 0;
  }
  function timeMs(value) {
    const match = String(value || '').trim().match(/^(\d+):(\d+(?:\.\d+)?)$/);
    if (match) return Number(match[1]) * 60000 + Number(match[2]) * 1000;
    const sec = String(value || '').trim().match(/^(\d+(?:\.\d+)?)$/);
    return sec ? Number(sec[1]) * 1000 : 0;
  }
  function avgTimePerDay(name) {
    const days = new Map();
    getRaceList(name).forEach(race => {
      const ms = timeMs(race.time);
      const at = epoch(race.finishedAt);
      if (!ms || !at) return;
      const day = new Date(at).toISOString().slice(0,10);
      days.set(day,(days.get(day)||0)+ms);
    });
    if (!days.size) return '—';
    const avg = Array.from(days.values()).reduce((sum,n)=>sum+n,0)/days.size;
    const minutes = Math.floor(avg/60000), seconds = Math.round((avg%60000)/1000);
    return `${minutes}m ${String(seconds).padStart(2,'0')}s`;
  }
  function mediaUrl(keys) {
    const wanted = (Array.isArray(keys) ? keys : []).filter(Boolean).slice(0,3);
    if (!wanted.length) return Promise.resolve({});
    return fetch(apiUrl() + '?action=magazineMedia&keys=' + encodeURIComponent(wanted.join(',')) + '&_=' + Date.now(), { cache:'no-store' })
      .then(response => response.json()).then(data => data && data.media || {}).catch(() => ({}));
  }
  function profileHtml(name) {
    const profile = provider && provider.getProfile(name) || {};
    const ranking = (provider && provider.getData().ranking || []).find(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const races = getRaceList(name);
    const wins = Number(ranking && ranking.wins || races.filter(r => r.winner).length || 0);
    const observedBest = races.map(r => r.time).filter(Boolean).sort((a,b) => timeMs(a)-timeMs(b))[0] || '';
    const bestTime = String((ranking && ranking.bestTime) || observedBest || '—');
    const bestMs = timeMs(bestTime);
    const flagCode = profile.countryCode || (window.WotanApp && window.WotanApp.resolveCountryCode ? window.WotanApp.resolveCountryCode(profile.nationality) : '');
    const flag = flagCode ? `<img class="bv-profile-flag" src="https://flagcdn.com/w40/${esc(String(flagCode).toLowerCase())}.png" alt="${esc(profile.nationality || '')}">` : '';
    const gallery = Array.isArray((social && social.carShowcase)) ? social.carShowcase : ['', '', ''];
    return `<div class="bv-profile-content-columns"><section class="bv-profile-left-column"><div class="bv-profile-identity">${flag}<div><h2>${esc(name)}</h2><p>${esc(profile.nationality || 'Nationality not set')} <span>//</span> ${esc(profile.car || 'Car not set')}</p></div></div>
      <div class="bv-profile-stats"><div><span>NATIONALITY</span><strong>${esc(profile.nationality || '—')}</strong></div><div><span>MAIN CAR</span><strong>${esc(profile.car || '—')}</strong></div><div><span>TOTAL WINS</span><strong>${wins.toLocaleString()}</strong></div><div><span>AVG. RACE TIME / ACTIVE DAY</span><strong>${esc(avgTimePerDay(name))}</strong></div><div><span>PERSONAL BEST</span><strong>${esc(bestTime)}</strong></div></div>
      <div class="bv-profile-cars">${[0,1,2].map((index)=>`<div class="bv-profile-car-tile">${gallery[index] ? `<img data-profile-car-key="${esc(gallery[index])}" alt="${esc(name)} car photo ${index+1}">` : '<span>COMING<br>SOON</span>'}</div>`).join('')}</div></section>
      <section class="bv-profile-races"><h3>LAST 10 RACES <span>// NEWEST FIRST</span></h3><div class="bv-profile-race-head"><span>RACE</span><span>DATE</span><span>RESULT</span><span>BEST</span><span>DIFF</span><span>TIME</span></div>${races.length ? `<div class="bv-profile-race-list">${races.slice(0,10).map(race=>{const ms=timeMs(race.time);const diff=ms&&bestMs?ms-bestMs:0;const diffText=ms&&bestMs?(diff===0?'0.00s':`${diff>0?'+':'−'}${(Math.abs(diff)/1000).toFixed(2)}s`):'—';return `<div class="bv-profile-race"><b>#${esc(race.number)}</b><time>${esc(race.finishedAt ? new Date(epoch(race.finishedAt)).toLocaleString() : '—')}</time><span>${race.winner ? 'WIN' : 'PLACE ' + esc(race.pos || '—')}</span><em>${esc(bestTime)}</em><i class="${diff<0?'is-faster':diff>0?'is-slower':''}">${esc(diffText)}</i><strong>${esc(race.time || '—')}</strong></div>`}).join('')}</div>` : '<div class="bv-profile-no-races">No race history recorded.</div>'}</section></div>`;
  }
  function renderComments() {
    const comments = social && Array.isArray(social.comments) ? social.comments : [];
    return `<div class="bv-profile-social-count">${Number(social && social.commentsCount || comments.length)} COMMENTS</div>
      <form class="bv-profile-comment-form"><textarea maxlength="1000" placeholder="Write a comment about this driver…" aria-label="Profile comment"></textarea><button type="submit">POST COMMENT</button></form>
      <div class="bv-profile-comment-list">${comments.length ? comments.map(c=>`<article><strong>${esc(c.nickname || 'Driver')}</strong><time>${esc(c.createdAt ? new Date(c.createdAt).toLocaleString() : '')}</time><p>${esc(c.text || '')}</p></article>`).join('') : '<div class="bv-profile-no-races">No comments yet.</div>'}</div>`;
  }
  async function renderReactions() {
    const state = authState();
    return `<div class="bv-profile-reaction-panel"><p>React to ${esc(currentName)}’s driver profile.</p><div class="bv-profile-reaction-buttons"><button type="button" data-profile-reaction="like" class="${social && social.userReaction==='like'?'active':''}">♥ LIKE <b>${Number(social && social.likes || 0)}</b></button><button type="button" data-profile-reaction="dislike" class="${social && social.userReaction==='dislike'?'active':''}">▼ DISLIKE <b>${Number(social && social.dislikes || 0)}</b></button></div>${state && state.sessionToken ? '' : '<span>Sign in to react.</span>'}</div>`;
  }
  function renderChat(data) {
    if (!data || data.authRequired) return '<div class="bv-profile-no-races">Sign in to read and join this driver’s chat.</div>';
    if (!data.ok) return `<div class="bv-profile-no-races">${esc(data.error || 'Chat unavailable.')}</div>`;
    if (data.isBanned) return '<div class="bv-profile-no-races">Your access to chat is blocked.</div>';
    const items = Array.isArray(data.messages) ? data.messages : [];
    return `<div class="bv-profile-chat-list">${items.map(m=>`<article><strong>${esc(m.nickname)}</strong><time>${esc(m.createdAt ? new Date(m.createdAt).toLocaleString() : '')}</time><p>${esc(m.text)}</p>${data.isAdmin && m.authorEmail ? `<button type="button" data-profile-chat-ban="${esc(m.authorEmail)}" data-chat-author="${esc(m.nickname)}">BAN MEMBER</button>` : ''}</article>`).join('') || '<div class="bv-profile-no-races">No chat messages yet.</div>'}</div><form class="bv-profile-chat-form"><textarea maxlength="500" placeholder="Message this driver…" aria-label="Profile chat message"></textarea><button type="submit">SEND</button></form>`;
  }
  async function getProfileSocial() {
    const state = authState();
    const query = new URLSearchParams({ action:'profileSocial', nickname:currentName, _:String(Date.now()) });
    if (state && state.sessionToken) query.set('session',state.sessionToken);
    const response = await fetch(apiUrl() + '?' + query.toString(), { cache:'no-store' });
    social = await response.json();
  }
  async function getChat() {
    const state = authState();
    if (!state || !state.sessionToken) return { authRequired:true };
    const room = 'profile:' + currentName.toLowerCase();
    const query = new URLSearchParams({ action:'communityChat', room:room, session:state.sessionToken, _:String(Date.now()) });
    const response = await fetch(apiUrl() + '?' + query.toString(), { cache:'no-store' });
    return response.json();
  }
  function open(name) {
    currentName = String(name || '').trim();
    if (!currentName || !apiUrl()) return;
    activeTab = 'overview';
    document.getElementById('bvDriverProfileModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvDriverProfileModal';
    modal.className = 'bv-player-profile-modal';
    modal.innerHTML = `<section class="bv-player-profile-dialog" role="dialog" aria-modal="true" aria-label="${esc(currentName)} profile"><header><div><span>WOTAN RACE // DRIVER PROFILE</span><a class="bv-profile-community-link" href="${esc((window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../')}community/">COMMUNITY CHAT</a><button type="button" class="bv-profile-close" aria-label="Close profile">×</button></div><nav role="tablist"><button type="button" data-profile-tab="overview" class="active">PROFILE</button><button type="button" data-profile-tab="reactions">LIKES / DISLIKES</button><button type="button" data-profile-tab="comments">COMMENTS</button><button type="button" data-profile-tab="chat">DRIVER CHAT</button></nav></header><div id="bvProfilePanel" class="bv-player-profile-body"><div class="bv-profile-no-races">Loading driver profile…</div></div><div id="bvProfileStatus" class="bv-profile-status" role="status" aria-live="polite"></div></section>`;
    document.body.appendChild(modal);
    const panel = modal.querySelector('#bvProfilePanel');
    const status = modal.querySelector('#bvProfileStatus');
    const syncTabButtons = () => modal.querySelectorAll('[data-profile-tab]').forEach(b=>b.classList.toggle('active',b.dataset.profileTab===activeTab));
    async function renderTab() {
      syncTabButtons();
      if (activeTab === 'overview') {
        panel.innerHTML = profileHtml(currentName);
        const keys = (social && Array.isArray(social.carShowcase) ? social.carShowcase : []).filter(Boolean);
        const media = await mediaUrl(keys);
        panel.querySelectorAll('[data-profile-car-key]').forEach(img=>{ if(media[img.dataset.profileCarKey]) img.src=media[img.dataset.profileCarKey]; else img.parentElement.innerHTML='<span>COMING<br>SOON</span>'; });
      } else if (activeTab === 'reactions') panel.innerHTML = await renderReactions();
      else if (activeTab === 'comments') panel.innerHTML = renderComments();
      else panel.innerHTML = renderChat(await getChat());
    }
    modal.addEventListener('click', async event => {
      if (event.target === modal || event.target.closest('.bv-profile-close')) { modal.remove(); clearInterval(chatTimer); return; }
      const tab = event.target.closest('[data-profile-tab]');
      if (tab) { activeTab = tab.dataset.profileTab; renderTab(); return; }
      const reaction = event.target.closest('[data-profile-reaction]');
      if (reaction) {
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to react to driver profiles.'); return; }
        try { social = await window.WotanApp.apiPostAction({action:'toggleProfileReaction',nickname:currentName,reaction:reaction.dataset.profileReaction,sessionToken:state.sessionToken}); if (!social.ok) throw new Error(social.error || 'Reaction failed.'); await renderTab(); }
        catch(error) { status.textContent = error.message || 'Reaction failed.'; }
        return;
      }
      const ban = event.target.closest('[data-profile-chat-ban]');
      if (ban) {
        if (!window.confirm('Block ' + (ban.dataset.chatAuthor || 'this member') + ' from community chat?')) return;
        try { await window.WotanApp.apiPostAction({action:'communityChatBan',room:'profile:'+currentName.toLowerCase(),email:ban.dataset.profileChatBan,banned:true,sessionToken:authState().sessionToken}); await renderTab(); }
        catch(error) { status.textContent = error.message || 'Moderation action failed.'; }
      }
    });
    modal.addEventListener('submit', async event => {
      const form = event.target;
      if (!form.matches('.bv-profile-comment-form,.bv-profile-chat-form')) return;
      event.preventDefault();
      const state = authState();
      if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to join driver profiles.'); return; }
      const textarea = form.querySelector('textarea');
      const text = String(textarea.value || '').trim();
      if (!text) return;
      const action = form.matches('.bv-profile-comment-form') ? 'postComment' : 'communityChatSend';
      const payload = action === 'postComment'
        ? { action:action, targetId:'driver:'+currentName.toLowerCase(), text:text, sessionToken:state.sessionToken }
        : { action:action, room:'profile:'+currentName.toLowerCase(), text:text, sessionToken:state.sessionToken };
      try {
        const result = await window.WotanApp.apiPostAction(payload);
        if (!result || !result.ok) throw new Error((result && result.error) || 'Message could not be sent.');
        if (action === 'postComment') social = result;
        textarea.value = '';
        await renderTab();
      } catch(error) { status.textContent = error.message || 'Message could not be sent.'; }
    });
    const closeOnEscape = event => { if(event.key==='Escape' && document.body.contains(modal)){modal.remove();clearInterval(chatTimer);document.removeEventListener('keydown',closeOnEscape);} };
    document.addEventListener('keydown',closeOnEscape);
    getProfileSocial().then(renderTab).catch(()=>{ panel.innerHTML='<div class="bv-profile-no-races">Profile social data is unavailable.</div>'; });
    chatTimer = window.setInterval(() => { if (activeTab==='chat' && document.body.contains(modal)) renderTab(); },6000);
  }

  // Ranking rows are rebuilt during live refreshes. Capture at document level so
  // profile buttons keep working regardless of which dashboard container owns them.
  document.addEventListener('click', event => {
    const trigger = event.target && event.target.closest ? event.target.closest('[data-player-profile]') : null;
    if (!trigger || !window.WotanBayviewProfilePopup) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    window.WotanBayviewProfilePopup.open(trigger.getAttribute('data-player-profile') || '');
  }, true);

  window.WotanBayviewProfilePopup = { configure:config=>{provider=config;}, open:open };
})();
