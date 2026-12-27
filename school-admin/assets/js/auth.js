function getLoginUrl() {
  return window.location.pathname.includes('/pages/') ? '../login.html' : 'login.html';
}

function clearSession() {
  localStorage.removeItem('si_admin_token');
  localStorage.removeItem('si_admin_user');
}

async function logoutSystem(redirectUrl = null) {
  const target = redirectUrl || getLoginUrl();
  try {
    if (typeof apiCall === 'function' && localStorage.getItem('si_admin_token')) {
      await apiCall('logout');
    }
  } catch (e) {
    // Tetap bersihkan sesi lokal walau panggilan logout ke server gagal
  } finally {
    clearSession();
    window.location.replace(target);
  }
}
