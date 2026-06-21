import { waitForApiResponse } from '../helpers/ant-ui.js';

/**
 * Page Object: /stores  and  /store/:subdomain
 *
 * Covers store listing, product browsing, and cart interactions.
 */
export class StorefrontPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Navigate to the store listing page and wait for stores to load.
   */
  async gotoStoreList() {
    // Register listener BEFORE navigating so fast responses aren't missed
    const storesReady = this.page.waitForResponse(
      (r) => r.url().includes('/storefront/stores') && r.request().method() === 'GET',
      { timeout: 10_000 },
    );
    await this.page.goto('/stores');
    await this.page.waitForLoadState('domcontentloaded');
    await storesReady;
  }

  /**
   * Type in the search box to filter stores, then click the matching card.
   *
   * @param {string} storeName  - exact store name to search and select
   */
  async selectStore(storeName) {
    // Type full name so only one card matches
    await this.page.getByPlaceholder('Search stores or businesses...').fill(storeName);

    // Register products listener before clicking the card
    const productsReady = this.page.waitForResponse(
      (r) => r.url().includes('/storefront/products') && r.request().method() === 'GET',
      { timeout: 10_000 },
    );
    // Click the store card — the store name appears as a heading inside the card
    await this.page.getByText(storeName, { exact: true }).first().click();
    await this.page.waitForLoadState('domcontentloaded');
    await productsReady;
  }

  /**
   * Navigate directly to a store by subdomain.
   *
   * @param {string} subdomain
   */
  async gotoStore(subdomain) {
    const productsReady = this.page.waitForResponse(
      (r) => r.url().includes('/storefront/products') && r.request().method() === 'GET',
      { timeout: 10_000 },
    );
    await this.page.goto(`/store/${subdomain}`);
    await this.page.waitForLoadState('domcontentloaded');
    await productsReady;
  }

  /**
   * Click the ADD button on the product card with the given name.
   *
   * @param {string} productName
   */
  async addProductToCart(productName) {
    // Locate the product card containing the name, then click its ADD button
    const card = this.page.locator('[class*="card"], .ant-card, div').filter({ hasText: productName }).first();
    await card.getByRole('button', { name: 'ADD' }).click();
  }

  /**
   * Click the floating cart button to open the CartDrawer.
   * The button only appears when the cart has items.
   */
  async openCart() {
    // The floating cart bar is a <div onClick=...>, not a <button>.
    // Locate it by the unique "View Cart" text it contains.
    const cartBar = this.page.getByText('View Cart', { exact: true });
    await cartBar.waitFor({ state: 'visible', timeout: 8_000 });
    await cartBar.click();
    // Wait for CartDrawer's checkout button to appear
    await this.page.locator('button').filter({ hasText: /Process to Checkout/ }).waitFor({ state: 'visible' });
  }

  /**
   * Click "Process to Checkout" inside the open CartDrawer.
   */
  async proceedToCheckout() {
    await this.page.locator('button').filter({ hasText: /Process to Checkout/ }).click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Click "Process to Checkout" inside the open CartDrawer.
   * Navigates to /store/:subdomain/checkout.
   */
  async proceedToCheckout() {
    await this.page.getByRole('button', { name: /Process to Checkout/ }).click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}
