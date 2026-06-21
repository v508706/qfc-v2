import { randomInt } from 'crypto';

const suffix = randomInt(10000, 99999);

export const ADMIN = {
  phone: 'admin_phone',
  password: 'password123',
};

export const MERCHANT = {
  phone: `9${suffix}00001`,
  password: 'Merchant@123',
  businessName: `E2E Biz ${suffix}`,
  email: `e2e${suffix}@test.com`,
  upiId: `e2e${suffix}@upi`,
};

export const STORE = {
  name: `E2E Store ${suffix}`,
  subdomain: `e2estore${suffix}`,
  address: '42 Test Street',
  city: 'Chennai',
  pincode: '600001',
};

export const PRODUCT = {
  name: `E2E Product ${suffix}`,
  price: '199',
  unit: 'Piece',
  stock: '50',
  lowStock: '5',
  description: 'Created by Playwright E2E test',
};

export const CUSTOMER = {
  name: `E2E Customer ${suffix}`,
  // Exactly 10 digits required by signup validation (^\d{10}$)
  // suffix is always 5 digits (10000–99999), so 6 + suffix + 0001 = 10 digits
  phone: `6${suffix}0001`,
  password: 'Customer@123',
};
