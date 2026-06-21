import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:5050/api';

test.describe('QFC E2E API Flow', () => {
  let adminToken;
  let merchantToken;
  let customerToken;
  let staffToken;
  
  let storeId;
  let categoryId;
  let productId;
  let orderId;

  // Helper function to bypass OTP
  async function devLogin(request, phone, role) {
    const res = await request.post(`${BASE_URL}/auth/dev-login`, {
      data: { phone, role }
    });
    return res.json();
  }

  test('1. Platform admin onboards a new merchant', async ({ request }) => {
    // Admin login
    const adminLogin = await devLogin(request, '9999999999', 'admin');
    adminToken = adminLogin.token;

    // Positive case: Onboard merchant
    const res = await request.post(`${BASE_URL}/admin/merchants`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        phone: '8888888888',
        business_name: 'Test Business',
        email: 'merchant@test.com',
        upi_id: 'merchant@upi',
        store_name: 'Test Store',
        subdomain: 'test_store_1'
      }
    });
    expect(res.ok()).toBeTruthy();
    
    // Negative case: Duplicate subdomain
    const resFail = await request.post(`${BASE_URL}/admin/merchants`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        phone: '8888888889',
        business_name: 'Test Business 2',
        email: 'merchant2@test.com',
        upi_id: 'merchant2@upi',
        store_name: 'Test Store 2',
        subdomain: 'test_store_1'
      }
    });
    expect(resFail.ok()).toBeFalsy();
    const errorBody = await resFail.json();
    expect(errorBody.error).toContain('Subdomain is already taken');

    // Test if merchant is added
    const getRes = await request.get(`${BASE_URL}/admin/merchants`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(getRes.ok()).toBeTruthy();
    const merchants = await getRes.json();
    const addedMerchant = merchants.find(m => m.login_phone === '8888888888');
    expect(addedMerchant).toBeDefined();
    expect(addedMerchant.business_name).toBe('Test Business');

    // Edit merchant details
    const editRes = await request.put(`${BASE_URL}/admin/merchants/${addedMerchant.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        business_name: 'Test Business Edited',
        email: 'edited@test.com',
        password: 'newsecurepassword'
      }
    });
    expect(editRes.ok()).toBeTruthy();

    // Check if edited correctly
    const verifyRes = await request.get(`${BASE_URL}/admin/merchants`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const verifiedMerchants = await verifyRes.json();
    const editedMerchant = verifiedMerchants.find(m => m.id === addedMerchant.id);
    expect(editedMerchant.business_name).toBe('Test Business Edited');
    expect(editedMerchant.email).toBe('edited@test.com');
  });

  test('2. Merchant adding category, products, staff', async ({ request }) => {
    // Merchant Login
    const merchantLogin = await devLogin(request, '8888888888', 'merchant');
    merchantToken = merchantLogin.token;
    storeId = merchantLogin.store_id;
    expect(storeId).toBeDefined();

    // Positive case: Add category
    const catRes = await request.post(`${BASE_URL}/categories`, {
      headers: { Authorization: `Bearer ${merchantToken}` },
      data: { name: 'Test Category', sort_order: 1 }
    });
    expect(catRes.ok()).toBeTruthy();
    categoryId = (await catRes.json()).id;

    // Positive case: Add product
    const prodRes = await request.post(`${BASE_URL}/products`, {
      headers: { Authorization: `Bearer ${merchantToken}` },
      data: {
        category_id: categoryId,
        name: 'Test Product',
        description: 'Test Desc',
        price: 100,
        unit: 'kg',
        stock_quantity: 50,
        low_stock_threshold: 10,
        image_url: '',
        is_available: true
      }
    });
    expect(prodRes.ok()).toBeTruthy();
    productId = (await prodRes.json()).id;

    // Negative case: Missing required product fields
    const prodFail = await request.post(`${BASE_URL}/products`, {
        headers: { Authorization: `Bearer ${merchantToken}` },
        data: {
          category_id: categoryId,
          price: 10
        }
    });
    expect(prodFail.ok()).toBeFalsy();

    // Positive case: Add Staff
    const staffRes = await request.post(`${BASE_URL}/staff`, {
      headers: { Authorization: `Bearer ${merchantToken}` },
      data: { phone: '7777777777', role: 'staff' }
    });
    expect(staffRes.ok()).toBeTruthy();
    
    // Negative case: Add staff with invalid phone
    const staffFail = await request.post(`${BASE_URL}/staff`, {
      headers: { Authorization: `Bearer ${merchantToken}` },
      data: { phone: '', role: 'staff' }
    });
    expect(staffFail.ok()).toBeFalsy();
  });

  test('3. Customer viewing product, checkout, payment', async ({ request }) => {
    // Customer login
    const customerLogin = await devLogin(request, '6666666666', 'customer');
    customerToken = customerLogin.token;

    // Positive case: View products (Public API)
    const viewRes = await request.get(`${BASE_URL}/storefront/products?store_id=${storeId}`);
    expect(viewRes.ok()).toBeTruthy();
    const products = await viewRes.json();
    expect(products.length).toBeGreaterThan(0);

    // Positive case: Checkout
    const orderRes = await request.post(`${BASE_URL}/storefront/orders`, {
      headers: { Authorization: `Bearer ${customerToken}` },
      data: {
        store_id: storeId,
        items: [{ product_id: productId, quantity: 2 }],
        payment_method: 'COD'
      }
    });
    expect(orderRes.ok()).toBeTruthy();
    const orderBody = await orderRes.json();
    orderId = orderBody.id;
    expect(orderId).toBeDefined();

    // Negative case: Order more than available stock
    const orderFail = await request.post(`${BASE_URL}/storefront/orders`, {
      headers: { Authorization: `Bearer ${customerToken}` },
      data: {
        store_id: storeId,
        items: [{ product_id: productId, quantity: 9999 }],
        payment_method: 'COD'
      }
    });
    expect(orderFail.ok()).toBeFalsy();
    const failBody = await orderFail.json();
    expect(failBody.error).toContain('Insufficient stock');
  });

  test('4. Merchant staff accepting order, preparing & making the order ready', async ({ request }) => {
    // Staff login
    const staffLogin = await devLogin(request, '7777777777', 'merchant');
    staffToken = staffLogin.token;
    expect(staffLogin.store_role).toBe('staff');

    // Positive case: View orders
    const ordersRes = await request.get(`${BASE_URL}/orders`, {
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    expect(ordersRes.ok()).toBeTruthy();

    // Positive case: Accept order
    const acceptRes = await request.put(`${BASE_URL}/orders/${orderId}/status`, {
      headers: { Authorization: `Bearer ${staffToken}` },
      data: { status: 'ACCEPTED' }
    });
    expect(acceptRes.ok()).toBeTruthy();

    // Positive case: Make ready
    const readyRes = await request.put(`${BASE_URL}/orders/${orderId}/status`, {
      headers: { Authorization: `Bearer ${staffToken}` },
      data: { status: 'READY' }
    });
    expect(readyRes.ok()).toBeTruthy();

    // Negative case: Invalid status update (empty status)
    const failRes = await request.put(`${BASE_URL}/orders/${orderId}/status`, {
      headers: { Authorization: `Bearer ${staffToken}` },
      data: { status: '' }
    });
    expect(failRes.ok()).toBeFalsy();
  });
});
