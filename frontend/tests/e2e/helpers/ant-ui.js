/**
 * Helpers for interacting with Ant Design components.
 */

/**
 * Wait for a specific API call to complete and return the response.
 * Register this BEFORE the action that triggers the request (use Promise.all).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} urlSubstring  - partial URL to match (e.g. '/admin/merchants')
 * @param {string} [method]      - HTTP method to match (default: 'POST')
 */
export async function waitForApiResponse(page, urlSubstring, method = 'POST') {
  return page.waitForResponse(
    (res) => res.url().includes(urlSubstring) && res.request().method() === method,
    { timeout: 10_000 },
  );
}

/**
 * Fill an Ant Design InputNumber by its label text.
 * Uses getByLabel() which follows the htmlFor/id link regardless of DOM nesting.
 *
 * @param {import('@playwright/test').Locator} locator - scoped locator (e.g. modal)
 * @param {string} label
 * @param {string|number} value
 */
export async function antInputNumber(locator, label, value) {
  const input = locator.getByLabel(label, { exact: true });
  await input.clear();
  await input.fill(String(value));
}
