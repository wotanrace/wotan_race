(function () {
  const rooms = [
    { id: 'general-chat', label: 'general-chat', group: 'CHAT' },
    { id: 'tunings', label: 'tunings', group: 'RACING' },
    { id: 'help', label: 'help', group: 'HELP' }
  ];
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  function render(appEl, ctx) {
    const root = ctx.root || '../';
    const apiUrl = String((window.WOTAN_CONFIG || {}).APPS_SCRIPT_URL || '').trim();
    let activeRoom = 'general-chat';
    let pollId = 0;
    let requestPending = false;
    let roomData = null;

    appEl.innerHTML = `
      <div class="page-shell">
        ${ctx.renderNav('community', root)}
        <main class="community-shell">
          <header class="community-head">
            <div><div class="community-kicker">WOTAN RACE // MEMBER NETWORK</div><h1 class="community-title">RACE <span>COMMUNITY</span></h1></div>
            <div id="communityLoginState" class="community-login-state">Live rooms for signed-in drivers</div>
          </header>
          <section class="community-frame" aria-label="Wotan Race live chat">
            <aside class="community-sidebar"><div class="community-sidebar-title">NFSU2 System PRO Fórum</div>
              ${['CHAT','RACING','HELP'].map(group => `<div class="community-room-group"><div class="community-room-group-title">⌄ [ ${group} ]</div>${rooms.filter(room => room.group === group).map(room => `<button type="button" class="community-room ${room.id === activeRoom ? 'active' : ''}" data-room="${room.id}"><span class="community-room-mark">#</span>${room.label}</button>`).join('')}</div>`).join('')}
            </aside>
            <section class="community-main">
              <header class="community-room-head"><span id="communityRoomName" class="community-room-name"># general-chat</span><div class="community-live-indicator">● LIVE</div><label id="communitySlowModeWrap" class="community-moderation" hidden>SLOW MODE<select id="communitySlowMode" aria-label="Chat slow mode"><option value="0">OFF</option><option value="5">5 SEC</option><option value="10">10 SEC</option><option value="15">15 SEC</option><option value="30">30 SEC</option><option value="60">60 SEC</option></select></label></header>
              <div id="communityMessages" class="community-messages" role="log" aria-live="polite"><div class="community-empty">Sign in to open the live chat.</div></div>
              <form id="communityCompose" class="community-compose">
                <div id="communityAuthNotice" class="community-auth-notice"><span>Sign in with your Wotan Race account to chat.</span><button id="communitySignIn" type="button">SIGN IN</button></div>
                <div id="communityComposeRow" class="community-compose-row" hidden><textarea id="communityMessageInput" maxlength="500" placeholder="Message #general-chat" aria-label="Chat message"></textarea><button id="communitySend" class="community-send" type="submit">SEND</button></div>
                <div id="communityChatStatus" class="community-chat-status" role="status" aria-live="polite"></div>
              </form>
            </section>
          </section>
          <footer class="community-footer">WOTANRACE.ORG // COMMUNITY</footer>
        </main>
        ${ctx.renderFooter(root)}
      </div>`;

    const messagesEl = document.getElementById('communityMessages');
    const form = document.getElementById('communityCompose');
    const input = document.getElementById('communityMessageInput');
    const sendBtn = document.getElementById('communitySend');
    const statusEl = document.getElementById('communityChatStatus');
    const signIn = document.getElementById('communitySignIn');
    const slowWrap = document.getElementById('communitySlowModeWrap');
    const slowSelect = document.getElementById('communitySlowMode');
    const authNotice = document.getElementById('communityAuthNotice');
    const composeRow = document.getElementById('communityComposeRow');
    const currentAuth = () => (window.WotanApp && window.WotanApp.getVaultState ? window.WotanApp.getVaultState() : {});
    const canChat = () => { const auth = currentAuth(); return Boolean(auth && auth.sessionToken && auth.user && !auth.user.needsNickname); };
    const showAuth = () => {
      const auth = currentAuth();
      const signed = Boolean(auth && auth.sessionToken && auth.user);
      document.getElementById('communityLoginState').textContent = signed ? 'SIGNED IN // ' + (auth.user.nickname || 'PILOT') : 'Live rooms for signed-in drivers';
      authNotice.hidden = canChat();
      composeRow.hidden = !canChat();
      if (auth && auth.user && auth.user.needsNickname) authNotice.querySelector('span').textContent = 'Set your pilot nickname before chatting.';
      else authNotice.querySelector('span').textContent = 'Sign in with your Wotan Race account to chat.';
    };
    const fmtTime = value => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    };
    function renderMessages(data) {
      if (!data || !data.ok) {
        messagesEl.innerHTML = `<div class="community-empty">${esc((data && data.error) || 'Unable to load this room.')}</div>`;
        return;
      }
      roomData = data;
      showAuth();
      slowWrap.hidden = !data.isAdmin;
      if (data.isAdmin) slowSelect.value = String(Number(data.slowModeSeconds || 0));
      if (!canChat()) {
        messagesEl.innerHTML = '<div class="community-empty">Sign in to read and join the live chat.</div>';
        return;
      }
      if (data.isBanned) {
        messagesEl.innerHTML = '<div class="community-empty">Your chat access is blocked by an administrator.</div>';
        sendBtn.disabled = true;
        input.disabled = true;
        return;
      }
      sendBtn.disabled = false;
      input.disabled = false;
      const atBottom = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 50;
      const list = Array.isArray(data.messages) ? data.messages : [];
      if (!list.length) messagesEl.innerHTML = '<div class="community-empty">No messages yet. Start the conversation.</div>';
      else messagesEl.innerHTML = list.map(message => {
        const nick = String(message.nickname || 'Driver');
        const initial = esc(nick.trim().slice(0, 1).toUpperCase() || 'W');
        const controls = data.isAdmin ? `<div class="community-message-tools"><button type="button" class="community-mod-btn" data-chat-delete="${esc(message.id)}">DELETE</button>${message.authorEmail ? `<button type="button" class="community-mod-btn" data-chat-ban="${esc(message.authorEmail)}" data-chat-author="${esc(nick)}">BAN MEMBER</button>` : ''}</div>` : '';
        return `<article class="community-message"><span class="community-avatar">${initial}</span><div class="community-message-content"><div class="community-message-head"><span class="community-message-author">${esc(nick)}</span><time class="community-message-time">${esc(fmtTime(message.createdAt))}</time></div><div class="community-message-text">${esc(message.text)}</div>${controls}</div></article>`;
      }).join('');
      if (atBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    async function loadRoom() {
      if (!document.body.contains(appEl) || requestPending || document.visibilityState === 'hidden') return;
      if (!apiUrl) { messagesEl.innerHTML = '<div class="community-empty">Chat service is not configured.</div>'; return; }
      const auth = currentAuth();
      if (!auth || !auth.sessionToken) { showAuth(); messagesEl.innerHTML = '<div class="community-empty">Sign in to read and join the live chat.</div>'; return; }
      requestPending = true;
      try {
        const query = new URLSearchParams({ action:'communityChat', room:activeRoom, session:auth.sessionToken, _:String(Date.now()) });
        const response = await fetch(apiUrl + '?' + query.toString(), { cache:'no-store' });
        const data = await response.json();
        renderMessages(data);
      } catch (_) {
        if (!roomData) messagesEl.innerHTML = '<div class="community-empty">Chat connection is unavailable. Retrying…</div>';
      } finally { requestPending = false; }
    }
    async function postAction(action, values) {
      const auth = currentAuth();
      if (!auth || !auth.sessionToken || !window.WotanApp) throw new Error('Sign in to continue.');
      const result = await window.WotanApp.apiPostAction(Object.assign({ action:action, sessionToken:auth.sessionToken, room:activeRoom }, values || {}));
      if (!result || !result.ok) throw new Error((result && result.error) || 'Chat request failed.');
      renderMessages(result);
      return result;
    }
    signIn.addEventListener('click', () => {
      if (window.WotanApp && window.WotanApp.openAuthModal) window.WotanApp.openAuthModal(null, 'Sign in to join the Wotan Race live community chat.');
    });
    appEl.querySelectorAll('[data-room]').forEach(button => button.addEventListener('click', () => {
      activeRoom = button.dataset.room;
      roomData = null;
      appEl.querySelectorAll('[data-room]').forEach(item => item.classList.toggle('active', item === button));
      document.getElementById('communityRoomName').textContent = '# ' + activeRoom;
      input.placeholder = 'Message #' + activeRoom;
      statusEl.textContent = '';
      loadRoom();
    }));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const text = String(input.value || '').trim();
      if (!text) return;
      sendBtn.disabled = true;
      statusEl.textContent = '';
      try { await postAction('communityChatSend', { text:text }); input.value = ''; messagesEl.scrollTop = messagesEl.scrollHeight; }
      catch (error) { statusEl.textContent = error.message || 'Unable to send message.'; }
      finally { sendBtn.disabled = false; }
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
    });
    slowSelect.addEventListener('change', async () => {
      try { await postAction('communityChatSlowMode', { seconds:Number(slowSelect.value) || 0 }); statusEl.textContent = 'Slow mode updated.'; }
      catch (error) { statusEl.textContent = error.message || 'Unable to update slow mode.'; }
    });
    messagesEl.addEventListener('click', async event => {
      const del = event.target.closest('[data-chat-delete]');
      const ban = event.target.closest('[data-chat-ban]');
      try {
        if (del) {
          if (!window.confirm('Delete this community message?')) return;
          await postAction('communityChatDelete', { messageId:del.dataset.chatDelete });
        } else if (ban) {
          if (!window.confirm('Block ' + (ban.dataset.chatAuthor || 'this member') + ' from community chat?')) return;
          await postAction('communityChatBan', { email:ban.dataset.chatBan, banned:true });
        }
      } catch (error) { statusEl.textContent = error.message || 'Moderation action failed.'; }
    });
    showAuth();
    loadRoom();
    pollId = window.setInterval(loadRoom, 6000);
    window.addEventListener('beforeunload', () => window.clearInterval(pollId), { once:true });
  }

  window.WotanCommunityPage = { render:render };
})();
