import { waitForApiResponse } from '../helpers/ant-ui.js';

/**
 * Page Object: /admin/merchants
 */
export class AdminMerchantsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.addMerchantButton  = page.getByRole('button', { name: 'Add Merchant' });
    this.submitButton       = page.getByRole('button', { name: 'Onboard Merchant' });
    this.modalTitle         = page.locator('.ant-modal-title');
  }

  async goto() {
    await this.page.goto('/admin/merchants');
    await this.page.waitForLoadState('domcontentloaded');
    await this.addMerchantButton.waitFor({ state: 'visible' });
  }

  /**
   * Open the "Onboard New Merchant" modal and fill all fields.
   *
   * @param {{ phone, password, businessName, email, upiId, storeName, subdomain }} data
   */
  async addMerchant({ phone, password, businessName, email, upiId, storeName, subdomain }) {
    await this.addMerchantButton.click();
    await this.modalTitle.waitFor({ state: 'visible' });

    await this.page.getByLabel('Login Phone Number').fill(phone);
    if (password) await this.page.getByLabel('Password (Optional)').fill(password);
    await this.page.getByLabel('Business Name').fill(businessName);
    if (email)  await this.page.getByLabel('Contact Email').fill(email);
    if (upiId)  await this.page.getByLabel('UPI ID').fill(upiId);
    await this.page.getByLabel('Store Name').fill(storeName);
    await this.page.getByLabel('Store Subdomain').fill(subdomain);

    // Race the API call and the modal closing together
    await Promise.all([
      waitForApiResponse(this.page, '/admin/merchants', 'POST'),
      this.submitButton.click(),
    ]);
    await this.modalTitle.waitFor({ state: 'hidden' });
  }

  /**
   * Assert a merchant row appears in the table by business name.
   *
   * @param {string} businessName
   */
  async expectMerchantInTable(businessName) {
    await this.page.getByRole('cell', { name: businessName }).waitFor({ state: 'visible' });
  }
}
