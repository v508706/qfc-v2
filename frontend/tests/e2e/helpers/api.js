/**
 * Direct API helpers used by tests that need to read or assert state
 * without going through the UI.
 */

const API = 'http://localhost:5050/api';

/**
 * Fetch admin token via dev-login.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @returns {Promise<string>} JWT token
 */
export async function getAdminToken(request) {
  const res = await request.post(`${API}/auth/dev-login`, {
    data: { phone: 'admin_phone', role: 'admin' },
  });
  const data = await res.json();
  return data.token;
}

/**
 * Fetch merchant token via dev-login.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} phone
 * @returns {Promise<object>} full login response (token, store_id, …)
 */
export async function getMerchantToken(request, phone) {
  const res = await request.post(`${API}/auth/dev-login`, {
    data: { phone, role: 'merchant' },
  });
  return res.json();
}

/**
 * Fetch all merchants as admin.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} adminToken
 */
export async function fetchMerchants(request, adminToken) {
  const res = await request.get(`${API}/admin/merchants`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return res.json();
}
