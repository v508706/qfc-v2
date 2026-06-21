/**
 * E2E Suite: Admin Onboarding Flow
 *
 * 1. Login as admin (UI)
 * 2. Add a new merchant with full details
 * 3. Add a new store assigned to that merchant
 * 4. Logout
 * 5. Login as the newly created merchant (UI)
 * 6. Add a product with all details and mark available
 */

import { test, expect } from '@playwright/test';
import { ADMIN, MERCHANT, STORE, PRODUCT, CUSTOMER } from '../fixtures/test-data.js';
import { uiLogin, logout }               from '../helpers/auth.js';
import { LoginPage }                     from '../pages/LoginPage.js';
import { AdminMerchantsPage }            from '../pages/AdminMerchantsPage.js';
import { AdminStoresPage }               from '../pages/AdminStoresPage.js';
import { ProductsPage }                  from '../pages/ProductsPage.js';
import { CustomerLoginPage }             from '../pages/CustomerLoginPage.js';
import { StorefrontPage }                from '../pages/StorefrontPage.js';
import { CheckoutPage }                  from '../pages/CheckoutPage.js';
import { MerchantOrdersPage }            from '../pages/MerchantOrdersPage.js';

test.describe('Admin → Merchant Onboarding Flow', () => {
  test.describe.configure({ mode: 'serial' });

  // Single shared context + page — localStorage persists across all steps
  let context;
  let page;
  let placedOrderId; // captured from checkout response, used in order fulfilment

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  // ─── 1. Admin Login ──────────────────────────────────────────────────────────

  test('1. Admin logs in via UI and lands on /admin', async () => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(ADMIN.phone, ADMIN.password);

    await expect(page).toHaveURL(/\/admin/, { timeout: 10_000 });
  });

  // ─── 2. Add Merchant ─────────────────────────────────────────────────────────

  test('2. Admin adds a new merchant with all details', async () => {
    const merchantsPage = new AdminMerchantsPage(page);
    await merchantsPage.goto();

    await merchantsPage.addMerchant({
      phone:        MERCHANT.phone,
      password:     MERCHANT.password,
      businessName: MERCHANT.businessName,
      email:        MERCHANT.email,
      upiId:        MERCHANT.upiId,
      storeName:    STORE.name,
      subdomain:    STORE.subdomain,
    });

    await merchantsPage.expectMerchantInTable(MERCHANT.businessName);
  });

  // ─── 3. Add Store ────────────────────────────────────────────────────────────

  test('3. Admin adds a new store with full location details', async () => {
    const storesPage = new AdminStoresPage(page);
    await storesPage.goto();

    await storesPage.addStore({
      merchantName: MERCHANT.businessName,
      name:         STORE.name,
      subdomain:    `${STORE.subdomain}2`,
      address:      STORE.address,
      city:         STORE.city,
      pincode:      STORE.pincode,
    });

    await storesPage.expectStoreInTable(STORE.name);
  });

  // ─── 4. Admin Logout ─────────────────────────────────────────────────────────

  test('4. Admin logs out and is redirected to home', async () => {
    await logout(page);
    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin\//, { timeout: 5_000 });
  });

  // ─── 5. Merchant Login ───────────────────────────────────────────────────────

  test('5. New merchant logs in with the credentials set by admin', async () => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(MERCHANT.phone, MERCHANT.password);

    await expect(page).toHaveURL(/\/merchant/, { timeout: 10_000 });
  });

  // ─── 6. Add Product ──────────────────────────────────────────────────────────

  test('6. Merchant adds a product with all details and marks it available', async () => {
    // Seed a category via API using the merchant token already in localStorage
    const token = await page.evaluate(() => localStorage.getItem('merchant_token'));
    const catRes = await page.request.post('http://localhost:5050/api/categories', {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: 'E2E Category', sort_order: 1 },
    });
    expect(catRes.ok()).toBeTruthy();

    const productsPage = new ProductsPage(page);
    await productsPage.goto();

    await productsPage.addProduct({
      name:         PRODUCT.name,
      categoryName: 'E2E Category',
      price:        PRODUCT.price,
      unit:         PRODUCT.unit,
      stock:        PRODUCT.stock,
      lowStock:     PRODUCT.lowStock,
      description:  PRODUCT.description,
    });

    await productsPage.expectProductInTable(PRODUCT.name);

    const row = page.locator('tr', { hasText: PRODUCT.name });
    await expect(row.getByText('Yes')).toBeVisible();
  });

  // ─── 7. Customer Signup ──────────────────────────────────────────────────────

  test('7. Customer signs up and lands on /stores', async () => {
    // Clear merchant session before starting customer flow
    await logout(page);

    const customerLoginPage = new CustomerLoginPage(page);
    await customerLoginPage.goto();

    await customerLoginPage.signup({
      name:     CUSTOMER.name,
      phone:    CUSTOMER.phone,
      password: CUSTOMER.password,
    });

    await expect(page).toHaveURL(/\/stores/, { timeout: 10_000 });
  });

  // ─── 8. Browse store and add product to cart ─────────────────────────────────

  test('8. Customer finds the store and adds the product to cart', async () => {
    const storefrontPage = new StorefrontPage(page);
    await storefrontPage.gotoStoreList();

    // Search and click the store created in test 2
    await page.getByPlaceholder('Search stores or businesses...').fill(STORE.name);
    await storefrontPage.selectStore(STORE.name);

    await expect(page).toHaveURL(new RegExp(`/store/${STORE.subdomain}`), { timeout: 10_000 });

    // Add the product created in test 6
    await storefrontPage.addProductToCart(PRODUCT.name);
  });

  // ─── 9. Open cart and proceed to checkout ────────────────────────────────────

  test('9. Customer opens cart and proceeds to checkout', async () => {
    const storefrontPage = new StorefrontPage(page);
    await storefrontPage.openCart();
    await storefrontPage.proceedToCheckout();

    await expect(page).toHaveURL(
      new RegExp(`/store/${STORE.subdomain}/checkout`),
      { timeout: 10_000 },
    );
  });

  // ─── 10. Fill checkout and place order ───────────────────────────────────────

  test('10. Customer fills checkout details and places order successfully', async () => {
    const checkoutPage = new CheckoutPage(page);

    const res = await checkoutPage.placeOrder({
      notes: 'Playwright E2E test order',
    });
    expect(res.ok()).toBeTruthy();

    // Capture the order ID so test 12 acts on this exact order
    const body = await res.json();
    placedOrderId = body.order?.id ?? body.id ?? body.order_id;

    await checkoutPage.expectOrderPlaced(STORE.subdomain);
  });

  // ─── 11. Merchant re-login ───────────────────────────────────────────────────

  test('11. Merchant logs back in to manage orders', async () => {
    // Clear customer session before switching to merchant
    await logout(page);

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(MERCHANT.phone, MERCHANT.password);

    await expect(page).toHaveURL(/\/merchant/, { timeout: 10_000 });
  });

  // ─── 12. Merchant fulfils the order ─────────────────────────────────────────

  test('12. Merchant accepts, prepares, marks ready and completes the order', async () => {
    const ordersPage = new MerchantOrdersPage(page);
    await ordersPage.goto();

    await ordersPage.fulfilOrder(placedOrderId);
    await ordersPage.expectOrderCompleted(placedOrderId);
  });
});
