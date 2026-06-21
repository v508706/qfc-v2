const API = 'http://localhost:5050/api';

/**
 * Log in via the backend dev-login endpoint and store the token in
 * localStorage so the React app boots authenticated.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} phone
 * @param {'admin'|'merchant'|'customer'} role
 */
export async function devLogin(page, phone, role) {
  const res = await page.request.post(`${API}/auth/dev-login`, {
    data: { phone, role },
  });
  const data = await res.json();
  if (!data.token) throw new Error(`devLogin failed: ${JSON.stringify(data)}`);

  await page.goto('/');
  await page.evaluate(({ token, role }) => {
    const key = role === 'admin' ? 'admin_token' : role === 'customer' ? 'customer_token' : 'merchant_token';
    localStorage.setItem(key, token);
  }, { token: data.token, role });

  return data;
}

/**
 * Log in through the UI login form (phone + password).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} phone
 * @param {string} password
 */
export async function uiLogin(page, phone, password) {
  await page.goto('/merchant/login');
  await page.getByPlaceholder('Phone Number').fill(phone);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
  // wait for navigation away from login
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 10_000 });
}

/**
 * Clear all auth tokens and navigate to home.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function logout(page) {
  await page.evaluate(() => {
    ['admin_token', 'merchant_token', 'customer_token',
      'merchant_has_store', 'merchant_store_role', 'user_name']
      .forEach((k) => localStorage.removeItem(k));
  });
  await page.goto('/');
}
