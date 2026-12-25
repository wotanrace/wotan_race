(function (globalScope) {
  'use strict';

  const SESSION_KEY = 'wotan_vault_session_v1';
  const VERIFY_CACHE_KEY = 'wotan_khan_admin_ok_v1';
  const VERIFY_TTL_MS = 60 * 1000;
  const API_URL = 'https://script.google.com/macros/s/AKfycbz_0RRAwsRq3jG3UlBWY3poXK7LUMGs9nHGmEaozK_zJtQ6xe5ByP2-VlBMI7mhOho7Yw/exec';

  function getDepthPrefix() {
    const depth = Number((document.body && document.body.dataset && document.body.dataset.depth) || 1);
    return depth >= 2 ? '../../' : '../';
  }

  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.sessionToken) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function readVerifyCache(token) {
    try {
      const raw = sessionStorage.getItem(VERIFY_CACHE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.token === token && (Date.now() - Number(parsed.at || 0)) < VERIFY_TTL_MS);
    } catch (_) {
      return false;
    }
  }

  function writeVerifyCache(token) {
    try {
      if (!token) sessionStorage.removeItem(VERIFY_CACHE_KEY);
      else sessionStorage.setItem(VERIFY_CACHE_KEY, JSON.stringify({ token, at: Date.now() }));
    } catch (_) {}
  }

  function ensureGateNode() {
    let el = document.getElementById('khpAdminGate');
    if (el) return el;
    el = document.createElement('section');
    el.id = 'khpAdminGate';
    el.className = 'khp-gate-wrap';
    document.body.appendChild(el);
    return el;
  }

  function showChecking() {
    document.body.classList.add('is-admin-checking');
    document.body.classList.remove('is-admin-ok', 'is-admin-denied');
    const gate = ensureGateNode();
    gate.innerHTML = `
      <div class="khp-gate-card">
        <small class="khp-gate-kicker">WOTAN RACE // ADMIN GATE</small>
        <h1>VERIFYING ACCESS…</h1>
        <p>Checking administrator session for KHAN preview.</p>
      </div>`;
  }

  function showDenied(reason) {
    writeVerifyCache('');
    document.body.classList.remove('is-admin-checking', 'is-admin-ok');
    document.body.classList.add('is-admin-denied');
    const root = getDepthPrefix();
    const gate = ensureGateNode();
    const msg = reason || 'This KHAN telemetry section is temporarily restricted to the site administrator (wotanrace@gmail.com) while under editing.';
    gate.innerHTML = `
      <div class="khp-gate-card">
        <small class="khp-gate-kicker">WOTAN RACE // RESTRICTED</small>
        <h1>ADMIN ACCESS ONLY</h1>
        <p>${msg}</p>
        <div class="khp-gate-actions">
          <a class="khp-btn is-chromium" href="${root}admin/">SIGN IN AS ADMIN →</a>
          <a class="khp-btn" href="${root}bayview_live/">← BAYVIEW LIVE</a>
        </div>
      </div>`;
  }

  function unlockPage() {
    document.body.classList.remove('is-admin-checking', 'is-admin-denied');
    document.body.classList.add('is-admin-ok');
    const gate = document.getElementById('khpAdminGate');
    if (gate) gate.remove();
    const subnav = document.querySelector('.khp-subnav-links');
    if (subnav && !document.getElementById('khpAdminPreviewTag')) {
      const tag = document.createElement('span');
      tag.id = 'khpAdminPreviewTag';
      tag.className = 'khp-admin-pill';
      tag.textContent = 'ADMIN ONLY';
      subnav.appendChild(tag);
    }
  }

  async function verifyServer(token) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : 0;
    try {
      const res = await fetch(`${API_URL}?action=vault&session=${encodeURIComponent(token)}`, {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) return { ok: false, netErr: true };
      const data = await res.json();
      const user = data && data.user;
      return {
        ok: Boolean(data && data.ok && user && user.isAdmin),
        signedIn: Boolean(user && user.email),
        netErr: false
      };
    } catch (_) {
      return { ok: false, netErr: true };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function runGate() {
    const sess = readSession();
    if (!sess) {
      showDenied();
      return;
    }
    const token = String(sess.sessionToken || '');
    const locallyAdmin = Boolean(sess.user && sess.user.isAdmin);
    if (!locallyAdmin) {
      showDenied('Your current account does not have administrator access.');
      return;
    }
    if (readVerifyCache(token)) {
      unlockPage();
    } else {
      showChecking();
    }
    verifyServer(token).then(res => {
      if (res.ok) {
        writeVerifyCache(token);
        unlockPage();
      } else if (res.signedIn) {
        showDenied('Your current account does not have administrator access.');
      } else {
        showDenied('Could not verify an active administrator session. Sign in again with wotanrace@gmail.com.');
      }
    });
  }

  globalScope.WotanKhanGate = { runGate };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runGate);
  } else {
    runGate();
  }
})(window);
