import { test as setup, expect } from '@playwright/test';

const API = 'http://localhost:5050/api';

setup('verify backend is reachable', async ({ request }) => {
  const res = await request.get(`${API}/health`);
  expect(res.ok(), 'Backend must be running at http://localhost:5050').toBeTruthy();
});
