(function () {
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const apiUrl = () => String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
  let provider = null;
  let social = null;
  let socialLoaded = false;
  let currentName = '';
  let activeTab = 'overview';
  let profileRefreshTimer = 0;
  let profileRecords = null;
  let profileRaceMode = 'latest';
  let countryCarRankingsPromise = null;

  function loadCountryCarRankings() {
    if (!countryCarRankingsPromise) {
      const url = new URL('../data/country_car_rankings.json', window.location.href);
      url.searchParams.set('_', String(Date.now()));
      countryCarRankingsPromise = fetch(url, { cache:'no-store' }).then(response => {
        if (!response.ok) throw new Error('Country and car rankings unavailable.');
        return response.json();
      }).catch(error => { countryCarRankingsPromise = null; throw error; });
    }
    return countryCarRankingsPromise;
  }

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
    const wanted = (Array.isArray(keys) ? keys : []).filter(Boolean).slice(0,12);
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
    const profilePhoto = social && social.profilePhotoKey ? `<img class="bv-profile-photo" data-profile-photo-key="${esc(social.profilePhotoKey)}" alt="${esc(name)} profile photo">` : (social && social.avatarUrl ? `<img class="bv-profile-photo" src="${esc(social.avatarUrl)}" alt="${esc(name)} profile photo">` : `<span class="bv-profile-photo bv-profile-photo-placeholder" role="img" aria-label="${esc(name)} profile image not set">${esc(String(name || 'D').trim().slice(0,1).toUpperCase())}</span>`);
    return `<div class="bv-profile-content-columns"><section class="bv-profile-left-column"><div class="bv-profile-identity">${profilePhoto}${flag}<div class="bv-profile-identity-main"><div class="bv-profile-title-line"><h2>${esc(name)}</h2><i class="bv-profile-status-dot" aria-hidden="true"></i><strong class="bv-profile-top-wins">${wins.toLocaleString()} WINS</strong><strong class="bv-profile-rank">${rank ? '#' + rank : 'UNRANKED'}</strong></div><p><button type="button" class="bv-profile-car-link bv-profile-identity-country" data-profile-country="${esc(profile.nationality || social && social.nationality || '')}" ${profile.nationality || social && social.nationality ? '' : 'disabled'}>${esc(profile.nationality || social && social.nationality || 'Nationality not set')}</button><span>//</span> ${esc(profile.car || 'Car not set')}</p></div>${renderReactionInline(name)}</div>
      <div class="bv-profile-stats"><div><span>NATIONALITY</span><strong><button type="button" class="bv-profile-car-link" data-profile-country="${esc(profile.nationality || social && social.nationality || '')}" ${profile.nationality || social && social.nationality ? '' : 'disabled'}>${esc(profile.nationality || social && social.nationality || '—')}</button></strong></div><div><span>MAIN CAR</span><strong><button type="button" class="bv-profile-car-link" data-profile-car="${esc(profile.car || '')}" ${profile.car ? '' : 'disabled'}>${esc(profile.car || '—')}</button></strong></div><div><span>AVG. RACE TIME / ACTIVE DAY</span><strong>${esc(profileRecords && profileRecords.avgRaceTimePerActiveDay || avgTimePerDay(name))}</strong></div><div><span>PERSONAL BEST</span><strong>${esc(bestTime)}</strong></div></div>
      ${social && social.reflection ? `<section class="bv-profile-reflection"><span>PERSONAL REFLECTION</span><p>${esc(social.reflection)}</p></section>` : ''}
      ${social && social.spotifyUrl ? `<section class="bv-profile-spotify"><span>SPOTIFY PICK</span><iframe src="https://open.spotify.com/embed/track/${esc((social.spotifyUrl.match(/track\/([A-Za-z0-9]+)/i) || [,''])[1])}" title="${esc(name)} Spotify track" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" height="152"></iframe></section>` : ''}
      ${social && !social.isOwner ? `<details class="bv-profile-report"><summary>REPORT PROFILE</summary><form class="bv-profile-report-form"><select name="reason" required><option value="">Choose a reason</option><option>Inappropriate photo</option><option>Nudity or sexual content</option><option>Harassment or hate</option><option>Spam or impersonation</option><option>Other</option></select><textarea name="details" maxlength="300" placeholder="Optional details"></textarea><button type="submit">SEND REPORT</button></form></details>` : ''}
      <button type="button" class="bv-profile-compare-car" data-profile-compare>COMPARE WITH MY CAR</button>
      <div class="bv-profile-cars">${[0,1,2].map((index)=>`<div class="bv-profile-car-tile">${gallery[index] ? `<img data-profile-car-key="${esc(gallery[index])}" alt="${esc(name)} ${esc(social.carShowcaseTargetCar || profile.car || 'car')} photo ${index+1}">` : '<span>COMING<br>SOON</span>'}</div>`).join('')}</div>${social && social.carShowcaseTargetCar ? `<small class="bv-profile-data-note">PHOTO CAR: ${esc(social.carShowcaseTargetCar)}</small>` : ''}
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
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(model)} rankings"><header><div><span>CAR RECORDS // TOP 10</span><strong>${esc(model)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><nav class="bv-profile-ranking-tabs"><button type="button" data-car-ranking="wins" class="active">10 MOST WINS</button><button type="button" data-car-ranking="times">10 BEST TIMES</button></nav><div class="bv-profile-data-body" aria-live="polite">Loading car records…</div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    loadCountryCarRankings().then(data => {
      if (!document.body.contains(modal)) return;
      const car = (data.cars || []).find(item => String(item.car || '').toLowerCase() === model.toLowerCase());
      const timeRows = car && Array.isArray(car.topTimes) ? car.topTimes : [];
      const winsRows = car && Array.isArray(car.topWins) ? car.topWins : [];
      const body = modal.querySelector('.bv-profile-data-body');
      const renderCarRows = mode => {
        const rows = mode === 'wins' ? winsRows : timeRows;
        body.innerHTML = rows.length ? `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>#</th><th>DRIVER</th><th>${mode === 'wins' ? 'WINS' : 'BEST TIME'}</th><th>${mode === 'wins' ? 'BEST TIME' : 'COUNTRY'}</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td><td><button type="button" class="bv-profile-ranking-player" data-player-profile="${esc(row.nickname || row.winner || '')}">${esc(row.nickname || row.winner || '')}</button></td><td>${mode === 'wins' ? Number(row.wins || 0).toLocaleString() : esc(row.time)}</td><td>${mode === 'wins' ? esc(row.bestTime || row.time || '—') : esc(row.country || '—')}</td></tr>`).join('')}</tbody></table></div><p class="bv-profile-data-note">Car rank #${car.rank || '—'} · ${Number(car.totalWins || 0).toLocaleString()} wins · overall best ${esc(car.bestTime || '—')}.</p>` : `<p class="bv-profile-data-empty">No ${mode === 'wins' ? 'wins' : 'recorded times'} for this car yet.</p>`;
      };
      renderCarRows('wins');
      modal.querySelectorAll('[data-car-ranking]').forEach(button => button.addEventListener('click', () => { modal.querySelectorAll('[data-car-ranking]').forEach(tab => tab.classList.toggle('active', tab === button)); renderCarRows(button.dataset.carRanking); }));
    }).catch(() => { if (document.body.contains(modal)) modal.querySelector('.bv-profile-data-body').innerHTML = '<p class="bv-profile-data-empty">Country and car records are temporarily unavailable.</p>'; });
  }
  function openCountryRanking(country) {
    const wanted = String(country || '').trim().toLocaleLowerCase();
    if (!wanted || !provider) return;
    document.getElementById('bvCountryRankingModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'bvCountryRankingModal'; modal.className = 'bv-profile-data-modal';
    modal.innerHTML = `<section class="bv-profile-data-dialog" role="dialog" aria-modal="true" aria-label="${esc(country)} ranking"><header><div><span>NATIONALITY RANKING</span><strong>${esc(country)}</strong></div><button type="button" data-profile-data-close aria-label="Close">×</button></header><nav class="bv-profile-ranking-tabs"><button type="button" data-country-sort="wins" class="active">MOST WINS</button><button type="button" data-country-sort="time">BEST TIMES</button></nav><div class="bv-profile-data-body"></div></section>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('[data-profile-data-close]')) modal.remove(); });
    loadCountryCarRankings().then(data => {
      if (!document.body.contains(modal)) return;
      const summary = (data.countries || []).find(item => String(item.country || '').trim().toLocaleLowerCase() === wanted);
      const winners = summary && Array.isArray(summary.topWins) ? summary.topWins : [];
      const times = summary && Array.isArray(summary.topTimes) ? summary.topTimes : [];
      const render = mode => {
        const rows = mode === 'wins' ? winners : times;
        const header = mode === 'wins' ? 'WINS' : 'BEST TIME';
        const secondary = mode === 'wins' ? 'BEST TIME' : 'BEST CAR';
        const body = modal.querySelector('.bv-profile-data-body');
        body.innerHTML = rows.length ? `<div class="bv-profile-data-table-wrap"><table><thead><tr><th>#</th><th>DRIVER</th><th>${header}</th><th>${secondary}</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td><td><button type="button" class="bv-profile-ranking-player" data-player-profile="${esc(row.nickname || '')}">${esc(row.nickname || '')}</button></td><td>${mode === 'wins' ? Number(row.wins||0).toLocaleString() : esc(row.time || '—')}</td><td>${mode === 'wins' ? esc(row.bestTime || '—') : esc(row.car || '—')}</td></tr>`).join('')}</tbody></table></div><p class="bv-profile-data-note">Country rank #${summary.rank || '—'} · ${Number(summary.totalWins || 0).toLocaleString()} wins · fastest car ${esc(summary.fastestCar || summary.bestCar || '—')} (${esc(summary.bestTime || '—')}).</p>` : '<p class="bv-profile-data-empty">No ranked drivers found for this nationality.</p>';
      };
      render('wins');
      modal.querySelectorAll('[data-country-sort]').forEach(button => button.addEventListener('click', () => { modal.querySelectorAll('[data-country-sort]').forEach(tab => tab.classList.toggle('active', tab === button)); render(button.dataset.countrySort); }));
    }).catch(() => { if (document.body.contains(modal)) modal.querySelector('.bv-profile-data-body').innerHTML = '<p class="bv-profile-data-empty">Country and car rankings are temporarily unavailable.</p>'; });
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
    return `<div class="bv-profile-social-count">${Number(social && social.commentsCount || comments.length)} MURAL MESSAGES</div><div class="bv-mural-profile-reactions">${renderReactionInline(currentName)}</div>
      <form class="bv-profile-comment-form"><textarea maxlength="500" placeholder="Write on this driver's mural…" aria-label="Mural message"></textarea><button type="submit">POST TO MURAL</button><span class="bv-profile-comment-status" role="status" aria-live="polite"></span></form>
      <div class="bv-profile-comment-list">${comments.length ? comments.map(c=>{const avatar=c.profilePhotoKey?`<img data-mural-photo-key="${esc(c.profilePhotoKey)}" class="bv-mural-avatar" alt="">`:c.avatarUrl?`<img src="${esc(c.avatarUrl)}" class="bv-mural-avatar" alt="">`:`<span class="bv-mural-avatar">${esc((c.nickname||'D').slice(0,1).toUpperCase())}</span>`;return `<article class="bv-mural-comment"><header><div class="bv-mural-author">${avatar}<div><strong>${esc(c.nickname || 'Driver')}</strong><span class="bv-profile-status-dot" aria-hidden="true"></span>${c.nationality?`<span class="bv-mural-country">${esc(c.nationality)}</span>`:''}</div></div><time datetime="${esc(c.createdAt || '')}">${esc(c.createdAt ? new Date(c.createdAt).toLocaleString() : '')}</time></header><p>${esc(c.text || '')}</p><button type="button" class="bv-mural-like ${c.userLiked?'is-liked':''}" data-comment-like="${esc(c.id)}" aria-pressed="${c.userLiked?'true':'false'}">♥ <span>${Number(c.likesCount || 0)}</span></button></article>`;}).join('') : '<div class="bv-profile-no-races">No comments yet.</div>'}</div>`;
  }
  function renderCommentsLoading() {
    return `<div class="bv-profile-comment-loading" role="status" aria-live="polite"><i></i><span>Loading mural messages…</span><i></i></div>`;
  }
  function renderReactionInline(name) {
    return `<div class="bv-profile-reaction-buttons" aria-label="Profile reactions and earned skulls"><div class="bv-profile-skull-row"><span class="bv-profile-skull-count is-silver" title="Silver skulls earned for racing with an ex-communicado player">${skullIcon('silver', 'Silver skull')}<b>${Number(profileRecords && profileRecords.silverSkulls || 0)}</b></span><span class="bv-profile-skull-count is-gold" title="Gold skulls earned by beating an ex-communicado time">${skullIcon('gold', 'Gold skull')}<b>${Number(profileRecords && profileRecords.goldSkulls || 0)}</b></span></div><div class="bv-profile-vote-row"><button type="button" data-profile-reaction="like" aria-label="Like profile" class="is-like ${social && social.userReaction==='like'?'active':''}">▲ <b>${Number(social && social.likes || 0)}</b></button><button type="button" data-profile-reaction="dislike" aria-label="Dislike profile" class="is-dislike ${social && social.userReaction==='dislike'?'active':''}">▼ <b>${Number(social && social.dislikes || 0)}</b></button></div></div>`;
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
    const [community, profile] = await Promise.all([getCommunity(target), fetch(apiUrl() + '?action=profileSocial&nickname=' + encodeURIComponent(currentName) + (state && state.sessionToken ? '&session=' + encodeURIComponent(state.sessionToken) : '') + '&_=' + Date.now(), { cache:'no-store' }).then(r => r.json())]);
    if (!profile || !profile.ok) throw new Error((profile && profile.error) || 'Profile reactions unavailable.');
    social = { ok:true, comments:community.comments || [], commentsCount:community.commentsCount || 0, likes:Number(profile.likes || 0), dislikes:Number(profile.dislikes || 0), userReaction:profile.userReaction || null, carShowcase:profile.carShowcase || [], carShowcaseTargetCar:profile.carShowcaseTargetCar || '', profilePhotoKey:profile.profilePhotoKey || '', avatarUrl:profile.avatarUrl || '', nationality:profile.nationality || '', countryCode:profile.countryCode || '', reflection:profile.reflection || '', spotifyUrl:profile.spotifyUrl || '', isOwner:Boolean(profile.isOwner), reportCount:Number(profile.reportCount || 0) };
    socialLoaded = true;
  }
  function open(name) {
    currentName = String(name || '').trim();
    if (!currentName || !apiUrl()) return;
    activeTab = 'overview';
    profileRaceMode = 'latest';
    profileRecords = null;
    socialLoaded = false;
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
        if (social && social.profilePhotoKey) keys.push(social.profilePhotoKey);
        const media = await mediaUrl(keys);
        panel.querySelectorAll('[data-profile-car-key]').forEach(img=>{ if(media[img.dataset.profileCarKey]) img.src=media[img.dataset.profileCarKey]; else img.parentElement.innerHTML='<span>COMING<br>SOON</span>'; });
        panel.querySelectorAll('[data-profile-photo-key]').forEach(img=>{ if(media[img.dataset.profilePhotoKey]) img.src=media[img.dataset.profilePhotoKey]; else img.remove(); });
      } else if (!socialLoaded) {
        panel.innerHTML = renderCommentsLoading();
      } else {
        panel.innerHTML = renderComments();
        const keys = [...panel.querySelectorAll('[data-mural-photo-key]')].map(img=>img.dataset.muralPhotoKey).filter(Boolean);
        const batches = [];
        for (let i=0;i<keys.length;i+=12) batches.push(mediaUrl(keys.slice(i,i+12)));
        const media = Object.assign({}, ...(await Promise.all(batches)));
        if (!document.body.contains(modal) || activeTab !== 'mural') return;
        panel.querySelectorAll('[data-mural-photo-key]').forEach(img=>{ if(media[img.dataset.muralPhotoKey]) img.src=media[img.dataset.muralPhotoKey]; else img.remove(); });
      }
    }
    modal.addEventListener('click', async event => {
      if (event.target === modal || event.target.closest('.bv-profile-close')) { modal.remove(); clearInterval(profileRefreshTimer); return; }
      const tab = event.target.closest('[data-profile-tab]');
      if (tab) { activeTab = tab.dataset.profileTab; renderTab(); return; }
      if (event.target.closest('[data-profile-race-toggle]')) { profileRaceMode = profileRaceMode === 'best' ? 'latest' : 'best'; await renderTab(); return; }
      if (event.target.closest('[data-profile-view-mural]')) { activeTab = 'mural'; renderTab(); return; }
      const carButton = event.target.closest('[data-profile-car]');
      if (carButton && !carButton.disabled) { openCarRanking(carButton.dataset.profileCar || ''); return; }
      const countryButton = event.target.closest('[data-profile-country]');
      if (countryButton && !countryButton.disabled) { openCountryRanking(countryButton.dataset.profileCountry || ''); return; }
      const muralLike = event.target.closest('[data-comment-like]');
      if (muralLike) {
        if (muralLike.disabled) return;
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to like mural messages.'); return; }
        muralLike.disabled = true;
        try {
          const result = await window.WotanApp.apiPostAction({action:'toggleCommentLike',targetId:'driver:'+currentName.toLowerCase(),commentId:muralLike.dataset.commentLike,sessionToken:state.sessionToken});
          if (!result || !result.ok) throw new Error((result && result.error) || 'Could not update the like.');
          await getProfileSocial();
          await renderTab();
        } catch(error) { status.textContent = error.message || 'Could not update the like.'; muralLike.disabled = false; }
        return;
      }
      const rankingButton = event.target.closest('[data-car-ranking],[data-country-sort]');
      if (rankingButton) return;
      if (event.target.closest('[data-profile-compare]')) { openCompareWithMe(); return; }
      const reaction = event.target.closest('[data-profile-reaction]');
      if (reaction) {
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to react to driver profiles.'); return; }
        try { reaction.disabled = true; const result = await window.WotanApp.apiPostAction({action:'toggleProfileReaction',nickname:currentName,reaction:reaction.dataset.profileReaction,sessionToken:state.sessionToken}); if (!result || !result.ok) throw new Error((result && result.error) || 'Reaction failed.'); await getProfileSocial(); await renderTab(); }
        catch(error) { status.textContent = error.message || 'Reaction failed.'; reaction.disabled = false; }
        return;
      }
    });
    modal.addEventListener('submit', async event => {
      const form = event.target;
      if (form.matches('.bv-profile-report-form')) {
        event.preventDefault();
        const state = authState();
        if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null, 'Sign in to report a profile.'); return; }
        const values = new FormData(form);
        try {
          const result = await window.WotanApp.apiPostAction({ action:'reportPilotProfile', nickname:currentName, reason:String(values.get('reason') || ''), details:String(values.get('details') || ''), sessionToken:state.sessionToken });
          if (!result || !result.ok) throw new Error((result && result.error) || 'Report failed.');
          form.innerHTML = '<strong>Report received.</strong>';
        } catch (error) { status.textContent = error.message || 'Report failed.'; }
        return;
      }
      if (!form.matches('.bv-profile-comment-form')) return;
      event.preventDefault();
      if (form.dataset.sending === '1') return;
      const state = authState();
      if (!state || !state.sessionToken) { window.WotanApp?.openAuthModal(null,'Sign in to join driver profiles.'); return; }
      const textarea = form.querySelector('textarea');
      const text = String(textarea.value || '').trim();
      if (!text) return;
      form.dataset.sending = '1';
      const submit = form.querySelector('button[type="submit"]');
      const feedback = form.querySelector('.bv-profile-comment-status');
      if (submit) { submit.disabled = true; submit.textContent = 'POSTING…'; }
      if (feedback) feedback.textContent = 'Posting message…';
      const action = 'postComment';
      const payload = { action:action, targetId:'driver:'+currentName.toLowerCase(), text:text, sessionToken:state.sessionToken };
      try {
        const result = await window.WotanApp.apiPostAction(payload);
        if (!result || !result.ok) throw new Error((result && result.error) || 'Message could not be sent.');
        await getProfileSocial();
        textarea.value = '';
        if (feedback) feedback.textContent = result.duplicate ? 'That message was already posted.' : 'Message posted.';
        await renderTab();
      } catch(error) { if (feedback) feedback.textContent = error.message || 'Message could not be sent.'; else status.textContent = error.message || 'Message could not be sent.'; }
      finally { form.dataset.sending = '0'; if (submit && submit.isConnected) { submit.disabled = false; submit.textContent = 'POST TO MURAL'; } }
    });
    const closeOnEscape = event => { if(event.key==='Escape' && document.body.contains(modal)){modal.remove();clearInterval(profileRefreshTimer);document.removeEventListener('keydown',closeOnEscape);} };
    document.addEventListener('keydown',closeOnEscape);
    renderTab();
    getProfileSocial().then(renderTab).catch(()=>{social={comments:[],commentsCount:0,likes:0,dislikes:0,userReaction:null};socialLoaded=true;renderTab();});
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
    const carText = event.target && event.target.closest ? event.target.closest('.bv-table-car-val,.bv-mob-car,.bv-podium-car-text,.bv-lw-info-val') : null;
    if (carText && window.WotanBayviewProfilePopup) {
      const model = carText.getAttribute('title') || carText.textContent || '';
      if (model.trim()) { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); openCarRanking(model); return; }
    }
    const trigger = event.target && event.target.closest ? event.target.closest('[data-player-profile]') : null;
    if (!trigger || !window.WotanBayviewProfilePopup) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    window.WotanBayviewProfilePopup.open(trigger.getAttribute('data-player-profile') || '');
  }, true);

  window.WotanBayviewProfilePopup = { configure:config=>{provider=config;}, open:open };
})();

