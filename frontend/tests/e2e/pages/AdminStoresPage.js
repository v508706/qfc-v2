import { waitForApiResponse } from '../helpers/ant-ui.js';

/**
 * Page Object: /admin/stores
 *
 * Uses ARIA role selectors throughout — stable across antd versions
 * regardless of CSS-in-JS class name changes.
 */
export class AdminStoresPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    // antd Modal renders as role="dialog"
    this.modal = page.getByRole('dialog');
  }

  async goto() {
    // Register listeners BEFORE navigating so fast responses aren't missed
    const merchantsReady = this.page.waitForResponse(
      (res) => res.url().includes('/admin/merchants') && res.request().method() === 'GET',
      { timeout: 10_000 },
    );
    const storesReady = this.page.waitForResponse(
      (res) => res.url().includes('/admin/stores') && res.request().method() === 'GET',
      { timeout: 10_000 },
    );

    await this.page.goto('/admin/stores');
    await this.page.waitForLoadState('domcontentloaded');

    // Both data fetches must complete before the merchant select is populated
    await Promise.all([merchantsReady, storesReady]);
    await this.page.getByRole('button', { name: 'Create Store' }).first().waitFor({ state: 'visible' });
  }

  /**
   * Open the "Create New Store" modal and fill all fields.
   *
   * @param {{ merchantName, name, subdomain, address, city, pincode }} data
   */
  async addStore({ merchantName, name, subdomain, address, city, pincode }) {
    await this.page.getByRole('button', { name: 'Create Store' }).first().click();
    await this.modal.waitFor({ state: 'visible' });

    // Open the select and type the full merchant name to narrow to 1 result.
    const comboboxInput = this.modal.getByRole('combobox').first();
    await comboboxInput.locator('..').click();
    await comboboxInput.fill(merchantName);

    // antd v6 option ARIA names include the phone suffix "(91234…)" which breaks
    // getByRole('option', { name }) matching. Use keyboard navigation instead —
    // ArrowDown selects the first (only) filtered result, Enter confirms it.
    await comboboxInput.press('ArrowDown');
    await comboboxInput.press('Enter');

    await this.modal.getByLabel('Store Name').fill(name);
    await this.modal.getByLabel('Store Subdomain').fill(subdomain);
    if (address) await this.modal.getByLabel('Street Address').fill(address);
    if (city)    await this.modal.getByLabel('City').fill(city);
    if (pincode) await this.modal.getByLabel('Pincode').fill(pincode);

    await Promise.all([
      waitForApiResponse(this.page, '/admin/stores', 'POST'),
      this.page.getByRole('button', { name: 'Create Store' }).last().click(),
    ]);
    await this.modal.waitFor({ state: 'hidden' });
  }

  /**
   * Assert a store row appears in the table by store name.
   *
   * @param {string} storeName
   */
  async expectStoreInTable(storeName) {
    await this.page.getByRole('cell', { name: storeName }).first().waitFor({ state: 'visible' });
  }
}
