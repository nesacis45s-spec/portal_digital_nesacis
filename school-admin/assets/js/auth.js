function saveSession(token, user) {
  localStorage.setItem('si_admin_token', token);
  localStorage.setItem('si_admin_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('si_admin_token');
  localStorage.removeItem('si_admin_user');
}

async function logoutSystem(redirectPath = 'login.html') {
  try {
    if (typeof apiCall === 'function') {
      await apiCall('logout');
    }
  } finally {
    clearSession();
    window.location.href = redirectPath;
  }
}
