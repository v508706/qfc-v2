import { waitForApiResponse } from '../helpers/ant-ui.js';

/**
 * Page Object: /merchant/orders
 *
 * Covers the full order lifecycle:
 *   PLACED → ACCEPTED → PREPARING → READY_FOR_PICKUP → COMPLETED
 */
export class MerchantOrdersPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Navigate to /merchant/orders and wait for the order list to load.
   */
  async goto() {
    const ordersReady = this.page.waitForResponse(
      (r) => r.url().includes('/orders') && r.request().method() === 'GET',
      { timeout: 10_000 },
    );
    await this.page.goto('/merchant/orders');
    await this.page.waitForLoadState('domcontentloaded');
    await ordersReady;
  }

  /**
   * Find the order card for the specific order ID.
   * Cards are labelled "Order #QFC-{id}".
   *
   * @param {number|string} orderId
   * @returns {import('@playwright/test').Locator}
   */
  orderCard(orderId) {
    return this.page.locator('[class*="ant-card"], .ant-card').filter({
      hasText: `QFC-${orderId}`,
    }).first();
  }

  /**
   * Click a filter tab by its label text (e.g. "PLACED", "ACCEPTED").
   * Filter buttons are client-side — no network wait needed.
   *
   * @param {string} label
   */
  async filterBy(label) {
    // Filter pills are styled divs, not buttons — use getByText to find them.
    await this.page.getByText(new RegExp(`^${label}`, 'i')).first().click();
    await this.page.waitForTimeout(300);
  }

  /**
   * Click a status-change button on a specific order card and wait for
   * the PUT /orders/{id}/status API call to complete.
   *
   * @param {import('@playwright/test').Locator} card
   * @param {string} buttonLabel
   */
  async clickAction(card, buttonLabel) {
    await Promise.all([
      waitForApiResponse(this.page, '/orders/', 'PUT'),
      card.getByRole('button', { name: buttonLabel }).click(),
    ]);
    await this.page.waitForTimeout(400); // allow UI to re-render
  }

  /**
   * Run the full lifecycle for the order with the given ID:
   *   PLACED → Accept → ACCEPTED → Mark Preparing → PREPARING
   *   → Mark Ready → READY_FOR_PICKUP → Handover & Complete → COMPLETED
   *
   * @param {number|string} orderId
   */
  async fulfilOrder(orderId) {
    // Step 1: Accept
    await this.filterBy('PLACED');
    const card1 = this.orderCard(orderId);
    await card1.waitFor({ state: 'visible', timeout: 10_000 });
    await this.clickAction(card1, 'Accept Order');

    // Step 2: Mark Preparing
    await this.filterBy('ACCEPTED');
    const card2 = this.orderCard(orderId);
    await card2.waitFor({ state: 'visible', timeout: 10_000 });
    await this.clickAction(card2, 'Mark Preparing');

    // Step 3: Mark Ready
    await this.filterBy('PREPARING');
    const card3 = this.orderCard(orderId);
    await card3.waitFor({ state: 'visible', timeout: 10_000 });
    await this.clickAction(card3, 'Mark Ready');

    // Step 4: Handover & Complete
    await this.filterBy('READY');
    const card4 = this.orderCard(orderId);
    await card4.waitFor({ state: 'visible', timeout: 10_000 });
    await this.clickAction(card4, 'Handover & Complete');
  }

  /**
   * Assert the specific order appears under the COMPLETED filter.
   *
   * @param {number|string} orderId
   */
  async expectOrderCompleted(orderId) {
    await this.filterBy('COMPLETED');
    await this.orderCard(orderId).waitFor({ state: 'visible', timeout: 10_000 });
  }
}
