async function apiCall(action, payload = {}) {
  const token = localStorage.getItem('si_admin_token');
  let response;
  try {
    response = await fetch(APP_CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, ...payload })
    });
    const result = await response.json();
    if (result.code === 401) {
      localStorage.removeItem('si_admin_token');
      localStorage.removeItem('si_admin_user');
      window.location.href = window.location.pathname.includes('/pages/') ? '../login.html' : 'login.html';
    }
    return result;
  } catch (err) {
    console.error(`Aksi "${action}" gagal:`, err);
    // Bedakan permintaan yang diblokir dari balasan yang bukan JSON (halaman error Google)
    const detail = response
      ? `balasan server bukan data (HTTP ${response.status}). Periksa kode dan Deploy Apps Script.`
      : 'permintaan diblokir atau tidak ada koneksi. Periksa akses Deploy (Anyone) dan API_URL.';
    return { success: false, message: `Gagal terhubung ke server Google Apps Script: ${detail} [${action}]` };
  }
}

function getCurrentUser() {
  const raw = localStorage.getItem('si_admin_user');
  return raw ? JSON.parse(raw) : null;
}

function requireAuth(allowedRole = null) {
  const user = getCurrentUser();
  const token = localStorage.getItem('si_admin_token');
  if (!user || !token) {
    window.location.href = window.location.pathname.includes('/pages/') ? '../login.html' : 'login.html';
    return null;
  }
  if (allowedRole && user.role !== allowedRole) {
    const base = window.location.pathname.includes('/pages/') ? '../' : '';
    window.location.href = base + (user.role === 'admin' ? 'dashboard-admin.html' : 'dashboard-guru.html');
    return null;
  }
  return user;
}
