import { waitForApiResponse, antInputNumber } from '../helpers/ant-ui.js';

/**
 * Page Object: /merchant/products
 *
 * Uses ARIA roles and keyboard navigation for antd Selects — stable
 * across antd v5/v6 regardless of CSS-in-JS class name changes.
 */
export class ProductsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    // Two buttons match /Add Product/: sidebar nav ("appstore-add Products") and
    // the page-level primary button ("plus Add Product"). .last() picks the page button.
    this.addProductButton = page.getByRole('button', { name: /Add Product/ }).last();
    this.saveButton       = page.getByRole('button', { name: 'Save' });
    // antd Modal renders as role="dialog"
    this.modal            = page.getByRole('dialog');
  }

  async goto() {
    await this.page.goto('/merchant/products');
    await this.page.waitForLoadState('domcontentloaded');
    await this.addProductButton.waitFor({ state: 'visible' });
  }

  /**
   * Select a value from an antd Select inside the modal.
   * Types the value to filter (showSearch), then confirms with keyboard.
   *
   * @param {number} comboboxIndex - 0-based index among comboboxes in the modal
   * @param {string} value         - text to type and select
   */
  async #selectOption(comboboxIndex, value) {
    const combobox = this.modal.getByRole('combobox').nth(comboboxIndex);
    await combobox.locator('..').click();

    const isReadonly = await combobox.evaluate((el) => el.hasAttribute('readonly'));
    if (isReadonly) {
      // Non-searchable Select (readonly input) — pressSequentially fires keydown
      // events that antd intercepts to jump to the matching option, then Enter confirms.
      await combobox.pressSequentially(value, { delay: 30 });
      await combobox.press('Enter');
    } else {
      // Searchable Select — fill filters the list, ArrowDown selects first result.
      await combobox.fill(value);
      await combobox.press('ArrowDown');
      await combobox.press('Enter');
    }
  }

  /**
   * Open "Add Product" modal, fill all fields and submit.
   *
   * @param {{ name, categoryName, price, unit, stock, lowStock, description }} data
   */
  async addProduct({ name, categoryName, price, unit, stock, lowStock, description }) {
    await this.addProductButton.click();
    await this.modal.waitFor({ state: 'visible' });

    // Name
    await this.modal.getByLabel('Name').fill(name);

    // Category — combobox index 0 in modal
    await this.#selectOption(0, categoryName);

    // Price
    await antInputNumber(this.modal, 'Price', price);

    // Unit — combobox index 1 in modal
    await this.#selectOption(1, unit);

    // Stock & low stock threshold
    await antInputNumber(this.modal, 'Stock Quantity', stock);
    await antInputNumber(this.modal, 'Low Stock Threshold', lowStock);

    // Description (optional)
    if (description) {
      await this.modal.getByLabel('Description').fill(description);
    }

    // Available switch — locate by role inside modal, ensure it is ON
    const switchEl = this.modal.getByRole('switch');
    const isChecked = await switchEl.evaluate((el) => el.getAttribute('aria-checked') === 'true');
    if (!isChecked) await switchEl.click();

    await Promise.all([
      waitForApiResponse(this.page, '/products', 'POST'),
      this.saveButton.click(),
    ]);
    await this.modal.waitFor({ state: 'hidden' });
  }

  /**
   * Assert product row appears in the table by product name.
   *
   * @param {string} productName
   */
  async expectProductInTable(productName) {
    await this.page.getByRole('cell', { name: productName }).first().waitFor({ state: 'visible' });
  }
}
