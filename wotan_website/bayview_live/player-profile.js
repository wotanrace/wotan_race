(function () {
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  let provider = null;
  let social = null;
  let currentName = '';
  let activeTab = 'overview';
  let profileRefreshTimer = 0;
  let profileRecords = null;
  let profileRaceMode = 'latest';

  function authState() { return window.WotanApp && window.WotanApp.getVaultState ? window.WotanApp.getVaultState() : {}; }
  function getRaceList(name) {
    if (!provider) return [];
    if (profileRecords && String(profileRecords.nickname || '').trim().toLowerCase() === String(name || '').trim().toLowerCase() && Array.isArray(profileRecords.latest)) return profileRecords.latest;
    const data = provider.getData() || {};
    const all = [].concat(data.recentRaces || [], data.races || [], provider.getArchive() || [], data.lastRace ? [data.lastRace] : []);
    const key = String(name || '').trim().toLowerCase();
    const unique = new Map();
    all.forEach(race => {
      if (!race || race.final === false) return;
      const players = Array.isArray(race.players) ? race.players : [];
      const player = players.find(p => String((p && (p.name || p.nickname || p.winner || p.driver)) || '').trim().toLowerCase() === key);
      const isWinner = String(race.winner || '').trim().toLowerCase() === key;
      if (!player && !isWinner) return;
      const id = String(race.id || (race.raceNumber ? 'num:' + race.raceNumber : race.finishedAt || race.updatedAt || ''));
      if (!id) return;
      const pos = player ? String(player.pos || '') : '1';
      const time = player && player.time ? player.time : (isWinner ? race.winnerTime : '');
      const item = { id:id, number:race.raceNumber || race.number || '—', finishedAt:race.finishedAt || race.updatedAt || '', pos:pos, time:time, winner:isWinner, silverSkullEarned:Boolean(player && player.silverSkullEarned), goldSkullEarned:Boolean(player && player.goldSkullEarned) };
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
    const rankingList = provider && provider.getData().ranking || [];
    const rankIndex = rankingList.findIndex(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const ranking = rankIndex >= 0 ? rankingList[rankIndex] : null;
    const rank = ranking ? Number(ranking.rank || rankIndex + 1) : 0;
    const races = getRaceList(name);
    const wins = Number(profileRecords && profileRecords.wins != null ? profileRecords.wins : (ranking && ranking.wins || races.filter(r => r.winner).length || 0));
    const observedBest = races.filter(r => r.winner && timeMs(r.time)).map(r => r.time).sort((a,b) => timeMs(a)-timeMs(b))[0] || '';
    const bestTime = String((profileRecords && profileRecords.bestTime) || (ranking && ranking.bestTime) || observedBest || '—');
    const flagCode = profile.countryCode || (window.WotanApp && window.WotanApp.resolveCountryCode ? window.WotanApp.resolveCountryCode(profile.nationality) : '');
    const flag = flagCode ? `<img class="bv-profile-flag" src="https://flagcdn.com/w40/${esc(String(flagCode).toLowerCase())}.png" alt="${esc(profile.nationality || '')}">` : '';
    const gallery = Array.isArray((social && social.carShowcase)) ? social.carShowcase : ['', '', ''];
    return `<div class="bv-profile-content-columns"><section class="bv-profile-left-column"><div class="bv-profile-identity">${flag}<div class="bv-profile-identity-main"><div class="bv-profile-title-line"><h2>${esc(name)}</h2><strong class="bv-profile-top-wins">${wins.toLocaleString()} WINS</strong><strong class="bv-profile-rank">${rank ? '#' + rank : 'UNRANKED'}</strong></div><p>${esc(profile.nationality || 'Nationality not set')} <span>//</span> ${esc(profile.car || 'Car not set')}</p></div>${renderReactionInline(name)}</div>
      <div class="bv-profile-stats"><div><span>NATIONALITY</span><strong>${esc(profile.nationality || '—')}</strong></div><div><span>MAIN CAR</span><strong><button type="button" class="bv-profile-car-link" data-profile-car="${esc(profile.car || '')}" ${profile.car ? '' : 'disabled'}>${esc(profile.car || '—')}</button></strong></div><div><span>AVG. RACE TIME / ACTIVE DAY</span><strong>${esc(profileRecords && profileRecords.avgRaceTimePerActiveDay || avgTimePerDay(name))}</strong></div><div><span>PERSONAL BEST</span><strong>${esc(bestTime)}</strong></div></div>
      <button type="button" class="bv-profile-compare-car" data-profile-compare>COMPARE WITH MY CAR</button>
      <div class="bv-profile-cars">${[0,1,2].map((index)=>`<div class="bv-profile-car-tile">${gallery[index] ? `<img data-profile-car-key="${esc(gallery[index])}" alt="${esc(name)} car photo ${index+1}">` : '<span>COMING<br>SOON</span>'}</div>`).join('')}</div>
      </section><section class="bv-profile-right-column">${profileRaceFrame(name)}${renderWallPreview()}</section></div>`;
  }
  function profileRaceFrame(name) {
    const profile = provider && provider.getProfile(name) || {};
    const ranking = (provider && provider.getData().ranking || []).find(row => String(row.winner || '').trim().toLowerCase() === name.trim().toLowerCase());
    const races = getRaceList(name);
    const bestTime = String((profileRecords && profileRecords.bestTime) || (ranking && ranking.bestTime) || races.filter(r => r.winner && timeMs(r.time)).map(r => r.time).sort((a,b)=>timeMs(a)-timeMs(b))[0] || '—');
    const bestMs = timeMs(bestTime);
    const bestRaces = profileRecords && Array.isArray(profileRecords.best) ? profileRecords.best : races.filter(r=>r.winner && timeMs(r.time)).sort((a,b)=>timeMs(a.time)-timeMs(b.time)).slice(0,10);
    const rows = profileRaceMode === 'best' ? bestRaces : races.slice(0,10);
    const title = profileRaceMode === 'best' ? '10 BEST WINS' : 'LAST 10 RACES';
    const detail = profileRaceMode === 'best' ? 'LOWEST WIN TIME' : 'NEWEST FIRST';
    const rowsHtml = Array.from({length:10},(_,index)=>{
      const race=rows[index];
      if(!race) return `<div class="bv-profile-race is-empty"><b>${index+1}</b><span>—</span><time>—</time><span>—</span><em>—</em><i>—</i><strong>—</strong></div>`;
      const ms = race.winner ? timeMs(race.time) : 0;
      const diff = ms && bestMs ? ms-bestMs : 0;
      const diffText = ms && bestMs ? (diff===0?'0.00s':`${diff>0?'+':'−'}${(Math.abs(diff)/1000).toFixed(2)}s`) : '—';
      const date = race.finishedAt ? new Date(epoch(race.finishedAt)).toLocaleString() : '—';
      const skull = (race.silverSkullEarned ? skullIcon('silver', 'Silver skull earned in this race') : '') + (race.goldSkullEarned ? skullIcon('gold', 'Gold skull earned in this race') : '');
      return `<div class="bv-profile-race"><b>${index+1}</b><span class="bv-profile-race-number">#${esc(race.number)}${skull}</span><time>${esc(date)}</time><span>${race.winner?'WIN':'PLACE '+esc(race.pos||'—')}</span><em>${esc(bestTime)}</em><i class="${diff<0?'is-faster':diff>0?'is-slower':''}">${esc(diffText)}</i><strong>${esc(race.time||'—')}${race.gap?`<small>${esc(race.gap)}</small>`:''}</strong></div>`;
    }).join('');
    return `<section class="bv-profile-race-frame"><div class="bv-profile-race-frame-head"><div><h3>${title}</h3><span>// ${detail}</span></div><button type="button" data-profile-race-toggle>${profileRaceMode==='best'?'SHOW LAST 10':'SHOW BEST 10'}</button></div><div class="bv-profile-race-column-head"><span>#</span><span>RACE</span><span>DATE</span><span>RESULT</span><span>BEST</span><span>DIFF</span><span>${profileRaceMode==='best'?'WIN TIME':'TIME/GAP'}</span></div><div class="bv-profile-race-list">${rowsHtml}</div></section>`;
  }
  function openCarRanking(car) {
    const model = String(car || '').trim();
    if (!model || !provider) return;
    document.getElementById('bvCarRankingModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvCarRankingModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(model)} top times"><header><div><span>CAR RECORDS // TOP 10</span><strong>${esc(model)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body" aria-live="polite">Loading car records…</div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    Promise.all([provider.loadCarSeed ? provider.loadCarSeed() : null, provider.loadCarRecords ? provider.loadCarRecords(model) : null]).then(([seed, live]) => {
      if (!document.body.contains(modal)) return;
      const seedRows = ((seed && seed.cars) || []).find(item => String(item.car || '').toLowerCase() === model.toLowerCase())?.records || [];
      const liveRows = live && Array.isArray(live.records) ? live.records : [];
      const bestByPlayer = new Map();
      [...seedRows, ...liveRows].forEach(row => {
        const nickname = String(row.nickname || '').trim();
        const ms = timeMs(row.time);
        if (!nickname || !ms) return;
        const rowKey = nickname.toLowerCase() + '|' + String(row.raceId || row.raceNumber || row.finishedAt || row.time);
        const previous = bestByPlayer.get(rowKey);
        if (!previous || ms < timeMs(previous.time)) bestByPlayer.set(rowKey, { ...row, nickname, timeMs: ms });
      });
      const rows = [...bestByPlayer.values()].sort((a,b)=>a.timeMs-b.timeMs || Number(b.finishedAt||0)-Number(a.finishedAt||0)).slice(0,10);
      const body = modal.querySelector('.bv-profile-data-body');
      body.innerHTML = rows.length ? `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>#</th><th>DRIVER</th><th>BEST TIME</th><th>RACE</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td><td>${esc(row.nickname)}</td><td>${esc(row.time)}</td><td>#${esc(row.raceNumber || '—')}</td></tr>`).join('')}</tbody></table></div><p class="bv-profile-data-note">Top 10 unique drivers. New race results are added as they are recorded.</p>` : '<p class="bv-profile-data-empty">No recorded times for this car yet.</p>';
    }).catch(() => { if (document.body.contains(modal)) modal.querySelector('.bv-profile-data-body').innerHTML = '<p class="bv-profile-data-empty">Car records are temporarily unavailable.</p>'; });
  }
  async function openCompareWithMe() {
    const state = authState();
    if (!state || !state.sessionToken || !state.user || state.user.needsNickname) {
      window.WotanApp?.openAuthModal(null, 'Sign in to compare driver profiles.');
      return;
    }
    const myName = String(state.user.nickname || '').trim();
    if (!myName) { window.WotanApp?.openAuthModal(null, 'Set your in-game nickname to compare cars.'); return; }
    if (myName.toLowerCase() === currentName.toLowerCase()) return;
    document.getElementById('bvCompareProfileModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvCompareProfileModal';
    modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="Compare ${esc(currentName)} with ${esc(myName)}"><header><div><span>DRIVER COMPARISON</span><strong>${esc(currentName)} vs ${esc(myName)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><div class="bv-profile-data-body" aria-live="polite">Loading both driver profiles…</div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    const [targetRecords, myRecords] = await Promise.all([provider?.loadPlayerRecords?.(currentName), provider?.loadPlayerRecords?.(myName)]);
    if (!document.body.contains(modal)) return;
    const targetProfile = provider?.getProfile?.(currentName) || {};
    const myProfile = provider?.getProfile?.(myName) || {};
    const targetRank = (provider?.getData?.().ranking || []).find(row=>String(row.winner||'').toLowerCase()===currentName.toLowerCase());
    const myRank = (provider?.getData?.().ranking || []).find(row=>String(row.winner||'').toLowerCase()===myName.toLowerCase());
    const timeDelta = timeMs(targetRecords?.bestTime) && timeMs(myRecords?.bestTime) ? `${((timeMs(targetRecords.bestTime)-timeMs(myRecords.bestTime))/1000>0?'+':'')}${((timeMs(targetRecords.bestTime)-timeMs(myRecords.bestTime))/1000).toFixed(2)}s` : '—';
    const numericDelta = (a,b) => Number(a||0)-Number(b||0);
    const rows = [
      ['Country',targetProfile.nationality||'—',myProfile.nationality||'—','—'],
      ['Main car',targetProfile.car||'—',myProfile.car||'—',String(targetProfile.car||'').toLowerCase()===String(myProfile.car||'').toLowerCase()?'SAME':'DIFFERENT'],
      ['Ranking',targetRank?.rank?'#'+targetRank.rank:'—',myRank?.rank?'#'+myRank.rank:'—','—'],
      ['Total races',targetRecords?.totalRaces??'—',myRecords?.totalRaces??'—',targetRecords&&myRecords?numericDelta(targetRecords.totalRaces,myRecords.totalRaces):'—'],
      ['Wins',targetRecords?.wins??targetRank?.wins??'—',myRecords?.wins??myRank?.wins??'—',targetRecords&&myRecords?numericDelta(targetRecords.wins,myRecords.wins):'—'],
      ['Personal best',targetRecords?.bestTime||targetRank?.bestTime||'—',myRecords?.bestTime||myRank?.bestTime||'—',timeDelta],
      ['Silver skulls',targetRecords?.silverSkulls??'—',myRecords?.silverSkulls??'—',targetRecords&&myRecords?numericDelta(targetRecords.silverSkulls,myRecords.silverSkulls):'—'],
      ['Gold skulls',targetRecords?.goldSkulls??'—',myRecords?.goldSkulls??'—',targetRecords&&myRecords?numericDelta(targetRecords.goldSkulls,myRecords.goldSkulls):'—'],
      ['Avg. race time / active day',targetRecords?.avgRaceTimePerActiveDay||'—',myRecords?.avgRaceTimePerActiveDay||'—','—']
    ];
    modal.querySelector('.bv-profile-data-body').innerHTML = `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>STAT</th><th>${esc(currentName)}</th><th>${esc(myName)} (YOU)</th><th>DIFFERENCE</th></tr></thead><tbody>${rows.map(row=>`<tr><th>${esc(row[0])}</th><td>${esc(row[1])}</td><td>${esc(row[2])}</td><td>${esc(row[3])}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function renderComments() {
    const comments = social && Array.isArray(social.comments) ? social.comments : [];
    return `<div class="bv-profile-social-count">${Number(social && social.commentsCount || comments.length)} MURAL MESSAGES</div>
      <form class="bv-profile-comment-form"><textarea maxlength="1000" placeholder="Write on this driver's mural…" aria-label="Mural message"></textarea><button type="submit">POST TO MURAL</button></form>
      <div class="bv-profile-comment-list">${comments.length ? comments.map(c=>`<article><strong>${esc(c.nickname || 'Driver')}</strong><time>${esc(c.createdAt ? new Date(c.createdAt).toLocaleString() : '')}</time><p>${esc(c.text || '')}</p></article>`).join('') : '<div class="bv-profile-no-races">No comments yet.</div>'}</div>`;
  }
  function renderReactionInline(name) {
    return `<div class="bv-profile-reaction-buttons" aria-label="Likes, dislikes, and earned skulls"><button type="button" data-profile-reaction="like" class="${social && social.userReaction==='like'?'active':''}">♥ <b>${Number(social && social.likes || 0)}</b></button><button type="button" data-profile-reaction="dislike" class="${social && social.userReaction==='dislike'?'active':''}">▼ <b>${Number(social && social.dislikes || 0)}</b></button><span class="bv-profile-skull-count is-silver" title="Silver skulls earned for racing with an ex-communicado player">${skullIcon('silver', 'Silver skull')}<b>${Number(profileRecords && profileRecords.silverSkulls || 0)}</b></span><span class="bv-profile-skull-count is-gold" title="Gold skulls earned by beating an ex-communicado time">${skullIcon('gold', 'Gold skull')}<b>${Number(profileRecords && profileRecords.goldSkulls || 0)}</b></span></div>`;
  }
  function skullIcon(type, label) {
    return `<svg class="bv-skull-icon is-${type}" viewBox="0 0 24 24" role="img" aria-label="${esc(label)}"><path d="M12 2.5a8 8 0 0 0-5 14.25V20a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20v-3.25A8 8 0 0 0 12 2.5Zm-2.6 7.2a1.55 1.55 0 1 1 0 3.1 1.55 1.55 0 0 1 0-3.1Zm5.2 0a1.55 1.55 0 1 1 0 3.1 1.55 1.55 0 0 1 0-3.1ZM10 15.2h4v2h-4zM9.5 19h5v1h-5z"/></svg>`;
  }
  function renderWallPreview() {
    const comments = social && Array.isArray(social.comments) ? social.comments : [];
    const latest = comments[0];
    return `<section class="bv-profile-wall-preview"><div class="bv-profile-wall-heading"><h3>MURAL</h3><button type="button" data-profile-view-mural>VIEW FULL MURAL</button></div>${latest ? `<article><strong>${esc(latest.nickname || 'Driver')}</strong><time>${esc(latest.createdAt ? new Date(latest.createdAt).toLocaleString() : '')}</time><p>${esc(latest.text || '')}</p></article>` : '<div class="bv-profile-wall-empty">No mural messages yet.</div>'}</section>`;
  }
  function profileSkeletonHtml(name) {
    const labels=['NATIONALITY','MAIN CAR','TOTAL WINS','AVG. RACE TIME / ACTIVE DAY','PERSONAL BEST'];
    return `<div class="bv-profile-content-columns is-loading" aria-busy="true"><section class="bv-profile-left-column"><div class="bv-profile-identity"><i class="bv-profile-skel-flag"></i><div><h2>${esc(name)}</h2><p><span class="bv-profile-skel-inline"></span></p></div></div><div class="bv-profile-stats">${labels.map(label=>`<div><span>${label}</span><strong class="bv-profile-skel-value"></strong></div>`).join('')}</div><div class="bv-profile-cars">${Array.from({length:3},()=>'<div class="bv-profile-car-tile bv-profile-skel-tile"></div>').join('')}</div><div class="bv-profile-social-inline"><i class="bv-profile-skel-action"></i><i class="bv-profile-skel-action"></i></div></section><section class="bv-profile-right-column"><section class="bv-profile-race-frame"><div class="bv-profile-race-frame-head"><div><h3>LAST 10 RACES</h3><span>// NEWEST FIRST</span></div><i class="bv-profile-skel-toggle"></i></div><div class="bv-profile-race-column-head"><span>#</span><span>RACE</span><span>DATE</span><span>RESULT</span><span>BEST</span><span>DIFF</span><span>TIME/GAP</span></div><div class="bv-profile-skel-races">${Array.from({length:10},()=>'<i></i>').join('')}</div></section><section class="bv-profile-wall-preview"><div class="bv-profile-wall-heading"><h3>MURAL</h3><i class="bv-profile-skel-toggle"></i></div><div class="bv-profile-wall-empty bv-profile-skel-message"></div></section></section></div>`;
  }
  async function getProfileSocial() {
    const state = authState();
    const target = 'driver:' + currentName.toLowerCase();
    const getCommunity = async targetId => {
      const query = new URLSearchParams({ action:'community', target:targetId, _:String(Date.now()) });
      if (state && state.sessionToken) query.set('session',state.sessionToken);
      const response = await fetch(apiUrl() + '?' + query.toString(), { cache:'no-store' });
      if (!response.ok) throw new Error('Mural data unavailable.');
      return response.json();
    };
    const [likes, dislikes] = await Promise.all([getCommunity(target), getCommunity('driver-dislike:' + currentName.toLowerCase())]);
    social = { ok:true, comments:likes.comments || [], commentsCount:likes.commentsCount || 0, likes:Number(likes.pageLikes || 0), dislikes:Number(dislikes.pageLikes || 0), userReaction:likes.userLiked ? 'like' : (dislikes.userLiked ? 'dislike' : null), carShowcase:social && social.carShowcase || [] };
  }
  function open(name) {
    currentName = String(name || '').trim();
    if (!currentName || !apiUrl()) return;
    activeTab = 'overview';
    profileRaceMode = 'latest';
    profileRecords = null;
    document.getElementById('bvDriverProfileModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvDriverProfileModal';
    modal.className = 'bv-player-profile-modal';
    modal.innerHTML = `<section class="bv-player-profile-dialog" role="dialog" aria-modal="true" aria-label="${esc(currentName)} profile"><header><div><span>WOTAN RACE // DRIVER PROFILE</span><a class="bv-profile-community-link" href="${esc((window.WotanApp && window.WotanApp.getRootPrefix && window.WotanApp.getRootPrefix()) || '../')}community/">COMMUNITY CHAT</a><button type="button" class="bv-profile-close" aria-label="Close profile">×</button></div><nav role="tablist"><button type="button" data-profile-tab="overview" class="active">PROFILE</button><button type="button" data-profile-tab="mural">MURAL</button></nav></header><div id="bvProfilePanel" class="bv-player-profile-body">${profileSkeletonHtml(currentName)}</div><div id="bvProfileStatus" class="bv-profile-status" role="status" aria-live="polite"></div></section>`;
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
      } else panel.innerHTML = renderComments();
    }
    modal.addEventListener('click', async event => {
      if (event.target === modal || event.target.closest('.bv-profile-close')) { modal.remove(); clearInterval(profileRefreshTimer); return; }
      const tab = event.target.closest('[data-profile-tab]');
      if (tab) { activeTab = tab.dataset.profileTab; renderTab(); return; }
      if (event.target.closest('[data-profile-race-toggle]')) { profileRaceMode = profileRaceMode === 'best' ? 'latest' : 'best'; await renderTab(); return; }
      if (event.target.closest('[data-profile-view-mural]')) { activeTab = 'mural'; renderTab(); return; }
      const carButton = event.target.closest('[data-profile-car]');
      if (carButton && !carButton.disabled) { openCarRanking(carButton.dataset.profileCar || ''); return; }
      if (event.target.closest('[data-profile-compare]')) { openCompareWithMe(); return; }
      const reaction = event.target.closest('[data-profile-reaction]');
      if (reaction) {
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to react to driver profiles.'); return; }
        try { const targetId = (reaction.dataset.profileReaction === 'dislike' ? 'driver-dislike:' : 'driver:') + currentName.toLowerCase(); const result = await window.WotanApp.apiPostAction({action:'toggleLike',targetId:targetId,sessionToken:state.sessionToken}); if (!result || !result.ok) throw new Error((result && result.error) || 'Reaction failed.'); await getProfileSocial(); await renderTab(); }
        catch(error) { status.textContent = error.message || 'Reaction failed.'; }
        return;
      }
    });
    modal.addEventListener('submit', async event => {
      const form = event.target;
      if (!form.matches('.bv-profile-comment-form')) return;
      event.preventDefault();
      const state = authState();
      if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to join driver profiles.'); return; }
      const textarea = form.querySelector('textarea');
      const text = String(textarea.value || '').trim();
      if (!text) return;
      const action = 'postComment';
      const payload = { action:action, targetId:'driver:'+currentName.toLowerCase(), text:text, sessionToken:state.sessionToken };
      try {
        const result = await window.WotanApp.apiPostAction(payload);
        if (!result || !result.ok) throw new Error((result && result.error) || 'Message could not be sent.');
        await getProfileSocial();
        textarea.value = '';
        await renderTab();
      } catch(error) { status.textContent = error.message || 'Message could not be sent.'; }
    });
    const closeOnEscape = event => { if(event.key==='Escape' && document.body.contains(modal)){modal.remove();clearInterval(profileRefreshTimer);document.removeEventListener('keydown',closeOnEscape);} };
    document.addEventListener('keydown',closeOnEscape);
    renderTab();
    getProfileSocial().then(renderTab).catch(()=>{social={comments:[],commentsCount:0,likes:0,dislikes:0,userReaction:null};renderTab();});
    if (provider.loadPlayerRecords) provider.loadPlayerRecords(currentName).then(records=>{if(!records)return;profileRecords=records;return renderTab();}).catch(()=>{});
    clearInterval(profileRefreshTimer);
    profileRefreshTimer = window.setInterval(async () => {
      if (!document.body.contains(modal) || activeTab !== 'overview' || !provider.loadPlayerRecords) return;
      const next = await provider.loadPlayerRecords(currentName);
      if (!next || Number(next.updatedAt || 0) <= Number(profileRecords && profileRecords.updatedAt || 0)) return;
      profileRecords = next;
      await renderTab();
    },30000);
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

