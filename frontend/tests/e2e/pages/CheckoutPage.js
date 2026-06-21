/**
 * Page Object: /store/:subdomain/checkout
 *
 * Uses the simplest valid checkout path:
 *   - Fulfillment: PICKUP (avoids delivery address fields)
 *   - Timing:      ASAP   (avoids date/time pickers)
 *   - Payment:     COD    (avoids UPI screenshot upload)
 */
export class CheckoutPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Navigate directly to the checkout page for a store.
   * Requires customer_token to already be in localStorage.
   *
   * @param {string} subdomain
   */
  async goto(subdomain) {
    await this.page.goto(`/store/${subdomain}/checkout`);
    await this.page.waitForLoadState('domcontentloaded');
    // Wait for the Place Order button to confirm page is ready
    await this.page.getByRole('button', { name: /Place Order/ }).waitFor({ state: 'visible', timeout: 10_000 });
  }

  /**
   * Fill in checkout form and place order.
   * Defaults: PICKUP + ASAP + COD — no extra fields required.
   *
   * @param {{ notes?: string }} [options]
   */
  async placeOrder({ notes } = {}) {
    // PICKUP is the default delivery_type — no action needed unless it has changed.
    // ASAP is the default pickup_type — no action needed.

    // Payment method: "Cash / Pay at Store" (COD) is the default — no interaction needed.

    if (notes) {
      await this.page.getByPlaceholder('Any special instructions?').fill(notes);
    }

    const [res] = await Promise.all([
      this.page.waitForResponse(
        (r) => r.url().includes('/storefront/orders') && r.request().method() === 'POST',
        { timeout: 15_000 },
      ),
      this.page.getByRole('button', { name: /Place Order/ }).click(),
    ]);

    return res;
  }

  /**
   * Assert successful order placement by checking we've left the checkout page.
   *
   * @param {string} subdomain
   */
  async expectOrderPlaced(subdomain) {
    // After success the app redirects back to /store/:subdomain
    await this.page.waitForURL(`**/store/${subdomain}`, { timeout: 10_000 });
  }
}
