/* AccessBridge shared browser helpers — no external libraries required. */
(function () {
  'use strict';
  const ROLE_LABEL = { admin: 'Administrator', staff: 'Staff', user: 'User' };
  const ROLE_HOME = { admin: '/admin.html', staff: '/staff.html', user: '/user.html' };

  function session() {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      return token && user ? { token, user } : null;
    } catch { return null; }
  }
  function saveSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }
  function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  function requireRole(allowed) {
    const s = session();
    if (!s) { location.replace('/login.html'); return null; }
    if (!allowed.includes(s.user.role)) {
      location.replace(ROLE_HOME[s.user.role] || '/login.html');
      return null;
    }
    return s;
  }
  function logout() { clearSession(); location.replace('/login.html'); }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  }
  function formatTime(value) {
    const d = value ? new Date(value) : new Date();
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function toast(message, type = 'success') {
    let host = document.getElementById('toastHost');
    if (!host) {
      host = document.createElement('div'); host.id = 'toastHost'; document.body.appendChild(host);
    }
    const item = document.createElement('div');
    item.className = `toast-item ${type}`;
    item.innerHTML = `<span class="toast-mark">${type === 'success' ? '✓' : type === 'error' ? '!' : 'i'}</span><span>${escapeHtml(message)}</span>`;
    host.appendChild(item);
    setTimeout(() => { item.classList.add('leaving'); setTimeout(() => item.remove(), 250); }, 3300);
  }
  async function api(path, options = {}) {
    const s = session();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (s?.token) headers.Authorization = `Bearer ${s.token}`;
    const response = await fetch(path, { ...options, headers });
    let data = null;
    const text = await response.text();
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!response.ok) {
      const error = new Error(data?.error || data?.message || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function paintIdentity(s) {
    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = s.user.name; });
    document.querySelectorAll('[data-user-role]').forEach((el) => { el.textContent = ROLE_LABEL[s.user.role] || s.user.role; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = s.user.email; });
    document.querySelectorAll('[data-avatar]').forEach((el) => { el.textContent = initials(s.user.name); });
  }
  function greetingCard(user, role) {
    const extra = role === 'staff'
      ? 'Your staff workspace is ready — open the Staff Access panel to load protected operations data.'
      : role === 'admin'
        ? 'Your administrator workspace is ready — manage users, watch sign-ins and send broadcasts.'
        : 'Your personal workspace is ready. Announcements will appear here in real time.';
    return `<article class="feed-item system-greeting">
      <div class="feed-icon">✦</div><div class="feed-body"><div class="feed-head"><strong>System greeting</strong><span class="feed-time">just now</span></div>
      <p>Welcome, ${escapeHtml(user.name)}! ${escapeHtml(extra)}</p><span class="feed-tag">Generated locally from your session</span></div></article>`;
  }
  function bindLogout() {
    document.querySelectorAll('[data-logout]').forEach((btn) => btn.addEventListener('click', logout));
  }
  function roleClass(role) { return ['admin', 'staff', 'user'].includes(role) ? role : 'user'; }
  window.AccessBridge = {
    ROLE_LABEL, ROLE_HOME, session, saveSession, clearSession, requireRole, logout, initials,
    escapeHtml, formatTime, toast, api, paintIdentity, greetingCard, bindLogout, roleClass
  };
})();
