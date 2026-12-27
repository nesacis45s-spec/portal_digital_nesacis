// =========================================================
// API.JS - CLIENT REST API UNTUK GOOGLE APPS SCRIPT
// =========================================================

const API_STORAGE_KEYS = {
  token: 'nesacis_token',
  user: 'nesacis_user'
};

function getStoredToken() {
  return (
    localStorage.getItem(API_STORAGE_KEYS.token) ||
    localStorage.getItem('token') ||
    ''
  ).trim();
}

function getApiEndpoint() {
  const cfg = window.APP_CONFIG || {};
  const candidate =
    cfg.API_URL ||
    cfg.APPS_SCRIPT_URL ||
    cfg.SCRIPT_URL ||
    cfg.ENDPOINT ||
    (typeof API_URL === 'string' ? API_URL : '') ||
    '';
  return String(candidate).trim();
}

function normalizeApiPayload(options) {
  if (!options || typeof options !== 'object') {
    return {};
  }

  // Jika dipanggil sebagai apiCall('action', { payload: { ... } })
  if (Object.prototype.hasOwnProperty.call(options, 'payload') && options.payload && typeof options.payload === 'object') {
    return options.payload;
  }

  // Jika dipanggil sebagai apiCall('login', { username, password })
  return options;
}

async function apiCall(action, options = {}) {
  const cleanAction = String(action || '').trim();
  if (!cleanAction) {
    return { success: false, code: 400, message: 'Aksi (action) tidak valid.' };
  }

  const endpoint = getApiEndpoint();
  if (!endpoint) {
    return {
      success: false,
      code: 500,
      message: 'URL API Google Apps Script belum dikonfigurasi di assets/js/config.js.'
    };
  }

  const payload = normalizeApiPayload(options);
  const token = cleanAction === 'login' ? '' : getStoredToken();

  const requestBody = {
    action: cleanAction,
    token: token,
    payload: payload
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(requestBody)
    });

    const rawText = await response.text();
    let parsed;

    try {
      parsed = JSON.parse(rawText);
    } catch (parseErr) {
      return {
        success: false,
        code: response.status || 502,
        message: 'Respons server bukan JSON valid. Periksa izin akses Web App (Anyone) atau versi deploy.'
      };
    }

    if (!response.ok && parsed.success === undefined) {
      return {
        success: false,
        code: response.status,
        message: parsed.message || `HTTP Error ${response.status}`
      };
    }

    return parsed;
  } catch (err) {
    return {
      success: false,
      code: 0,
      message: `Gagal terhubung ke server: ${err && err.message ? err.message : 'network error'}`
    };
  }
}

window.apiCall = apiCall;
