// =========================================================
// AUTH.JS - GUARD SESI, ROLE CHECK & LOGOUT KLIEN
// =========================================================

const AUTH_KEYS = {
  token: 'nesacis_token',
  user: 'nesacis_user',
  expiresAt: 'nesacis_expires_at'
};

function clearAuthStorage() {
  localStorage.removeItem(AUTH_KEYS.token);
  localStorage.removeItem(AUTH_KEYS.user);
  localStorage.removeItem(AUTH_KEYS.expiresAt);
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem(AUTH_KEYS.token);
  sessionStorage.removeItem(AUTH_KEYS.user);
}

function getAuthToken() {
  return String(
    localStorage.getItem(AUTH_KEYS.token) ||
    localStorage.getItem('token') ||
    ''
  ).trim();
}

function getCurrentUser() {
  const raw =
    localStorage.getItem(AUTH_KEYS.user) ||
    localStorage.getItem('user') ||
    '';
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...parsed,
      role: String(parsed.role || 'guru').trim().toLowerCase()
    };
  } catch (err) {
    return null;
  }
}

function isSessionExpired() {
  const expRaw = localStorage.getItem(AUTH_KEYS.expiresAt);
  if (!expRaw) return false;
  const expMs = Number(new Date(expRaw).getTime() || expRaw);
  if (!expMs || Number.isNaN(expMs)) return false;
  return Date.now() >= expMs;
}

function getLoginUrl() {
  const path = window.location.pathname.replace(/\\/g, '/');
  return path.includes('/pages/') ? '../login.html' : 'login.html';
}

function getRoleDashboardUrl(role) {
  const path = window.location.pathname.replace(/\\/g, '/');
  const prefix = path.includes('/pages/') ? '../' : '';
  return String(role || '').toLowerCase() === 'admin'
    ? `${prefix}dashboard-admin.html`
    : `${prefix}dashboard-guru.html`;
}

function requireAuth(requiredRole = '') {
  const token = getAuthToken();
  const user = getCurrentUser();

  if (!token || !user || isSessionExpired()) {
    clearAuthStorage();
    window.location.replace(getLoginUrl());
    return null;
  }

  // Sinkronkan ke kunci standar agar konsisten lintas halaman
  localStorage.setItem(AUTH_KEYS.token, token);
  localStorage.setItem(AUTH_KEYS.user, JSON.stringify(user));

  const expectedRole = String(requiredRole || '').trim().toLowerCase();
  if (expectedRole && user.role !== expectedRole) {
    window.location.replace(getRoleDashboardUrl(user.role));
    return null;
  }

  return user;
}

async function logoutSystem(redirectTarget = '') {
  const token = getAuthToken();
  const targetUrl = String(redirectTarget || '').trim() || getLoginUrl();

  if (token && typeof window.apiCall === 'function') {
    try {
      await window.apiCall('logout', { token });
    } catch (err) {
      // Tetap lanjutkan pembersihan sesi lokal meski jaringan bermasalah
    }
  }

  clearAuthStorage();
  window.location.replace(targetUrl);
}

window.clearAuthStorage = clearAuthStorage;
window.getAuthToken = getAuthToken;
window.getCurrentUser = getCurrentUser;
window.requireAuth = requireAuth;
window.logoutSystem = logoutSystem;
