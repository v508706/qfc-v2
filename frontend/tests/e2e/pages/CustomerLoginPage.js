/**
 * Page Object: /login (customer auth)
 *
 * Supports both signup (new customer) and login flows.
 */
export class CustomerLoginPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/login');
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Register a new customer account via the signup form.
   *
   * @param {{ name: string, phone: string, password: string }} data
   */
  async signup({ name, phone, password }) {
    // Toggle to signup mode via the "Sign up here" link
    await this.page.getByRole('button', { name: 'Sign up here' }).click();
    await this.page.getByPlaceholder('Full Name').waitFor({ state: 'visible' });

    await this.page.getByPlaceholder('Full Name').fill(name);
    await this.page.getByPlaceholder('Phone Number').fill(phone);
    await this.page.getByPlaceholder('Password').fill(password);

    await this.page.getByRole('button', { name: 'Sign Up' }).click();
    // Wait for redirect — signup success navigates to /stores (or ?redirect param)
    await this.page.waitForURL(/\/(stores|store|merchant|admin)/, { timeout: 15_000 });
  }

  /**
   * Log in as an existing customer.
   *
   * @param {{ phone: string, password: string }} data
   */
  async login({ phone, password }) {
    await this.page.getByPlaceholder('Phone Number').fill(phone);
    await this.page.getByPlaceholder('Password').fill(password);

    await this.page.getByRole('button', { name: 'Login' }).click();
    await this.page.waitForURL(/\/(stores|store|merchant|admin)/, { timeout: 15_000 });
  }
}
