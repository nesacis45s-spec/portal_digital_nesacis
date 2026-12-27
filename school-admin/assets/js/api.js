async function apiCall(action, payload = {}) {
  const token = localStorage.getItem('si_admin_token');
  try {
    const response = await fetch(APP_CONFIG.API_URL, {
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
    return { success: false, message: 'Gagal terhubung ke server Google Apps Script.' };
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
    window.location.href = user.role === 'admin' ? '../dashboard-admin.html' : '../dashboard-guru.html';
    return null;
  }
  return user;
}


const AdminAPI = {
  async request(params, method = 'GET', body = null) {
    const baseUrl = window.APP_CONFIG.GAS_WEB_APP_URL;
    if (method === 'GET') {
      const qs = new URLSearchParams(params).toString();
      const res = await fetch(`${baseUrl}?${qs}`);
      return res.json();
    }
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari preflight CORS GAS
      body: JSON.stringify(body)
    });
    return res.json();
  },

  getStudents: () => AdminAPI.request({ action: 'getStudents' }),
  importStudents: (students) => AdminAPI.request({}, 'POST', { action: 'importStudents', students }),
  updateStudent: (student) => AdminAPI.request({}, 'POST', { action: 'updateStudent', student }),
  deleteStudent: (id) => AdminAPI.request({}, 'POST', { action: 'deleteStudent', id }),

  uploadAssessmentDoc: (payload) => AdminAPI.request({}, 'POST', { action: 'uploadAssessmentDoc', ...payload }),
  uploadSummativeReport: (payload) => AdminAPI.request({}, 'POST', { action: 'uploadSummativeReport', ...payload })
};
