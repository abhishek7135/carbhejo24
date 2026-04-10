// @ts-nocheck
import { expect, test } from '@playwright/test';

const apiBase = 'http://127.0.0.1:4000/api/v1';

const login = async (page: any, email: string, password: string) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/app/);
};

test('sign up and sign in flow', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Playwright Broker');
  await page.getByLabel('Work email').fill(`pw-${Date.now()}@example.com`);
  await page.getByLabel('Company name').fill('Playwright Movers India');
  await page.getByLabel('Password').fill('Carbhejo!123');
  await page.getByRole('button', { name: 'Create company' }).click();
  const hint = await page.locator('text=Dev code:').textContent();
  const code = hint?.match(/(\d{6})/)?.[1] || '';
  await page.getByLabel('Verification code').fill(code);
  await page.getByRole('button', { name: 'Verify workspace owner' }).click();
  await expect(page).toHaveURL(/\/app/);
});

test('invite acceptance, quote creation, conversion, status update, and documents', async ({ page, request }) => {
  const loginResponse = await request.post(`${apiBase}/auth/login`, {
    data: { email: 'company-admin-1@carbhejo.demo', password: 'Carbhejo!123' },
  });
  const loginData = await loginResponse.json();
  const accessToken = loginData.accessToken;
  const inviteResponse = await request.post(`${apiBase}/users/invitations`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { email: `invite-${Date.now()}@example.com`, role: 'company_employee', accessScope: 'assigned' },
  });
  const inviteData = await inviteResponse.json();

  await page.goto(`/invite/${inviteData.invitation.inviteToken}`);
  await page.getByLabel('Your name').fill('Invited User');
  await page.getByLabel('Password').fill('Carbhejo!123');
  await page.getByRole('button', { name: 'Join workspace' }).click();
  await expect(page).toHaveURL(/\/app/);

  await login(page, 'company-admin-1@carbhejo.demo', 'Carbhejo!123');
  await page.goto('/app/quotes/new');
  await page.getByRole('button', { name: 'Save quote' }).click();
  await expect(page).toHaveURL(/\/app\/quotes\//);
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await page.getByRole('button', { name: 'Approve quote' }).click();
  await page.getByRole('button', { name: 'Convert to order' }).click();
  await expect(page).toHaveURL(/\/app\/orders\//);
  await page.getByRole('button', { name: 'Move to review' }).click();
  await page.getByRole('button', { name: 'Generate invoice' }).click();
  await page.getByRole('button', { name: 'Generate LR' }).click();
});

test('permission boundary blocks cross-tenant quote access', async ({ page, request }) => {
  const adminLogin = await request.post(`${apiBase}/auth/login`, {
    data: { email: 'company-admin-1@carbhejo.demo', password: 'Carbhejo!123' },
  });
  const adminData = await adminLogin.json();
  const quoteResponse = await request.post(`${apiBase}/quotes`, {
    headers: { Authorization: `Bearer ${adminData.accessToken}` },
    data: {
      pickup: { label: 'Bengaluru Dispatch Hub', addressLine1: 'Hub', city: 'Bengaluru', state: 'KA', postalCode: '560022', country: 'India' },
      delivery: { label: 'Hyderabad Delivery Hub', addressLine1: 'Hub', city: 'Hyderabad', state: 'TG', postalCode: '500014', country: 'India' },
      carrierType: 'open',
      deliverySpeed: 'priority',
      vehicles: [{ year: 2024, make: 'BMW', model: 'X5', vehicleType: 'suv', vehicleCondition: 'running' }],
      brokerFee: 200,
      optionalSurcharges: [],
      validUntil: new Date(Date.now() + 86400000).toISOString(),
      customer: { name: 'Cross Tenant Lead', email: 'lead@example.com', phone: '+91 98765 11111' }
    }
  });
  const quoteData = await quoteResponse.json();

  await login(page, 'company-employee-2@carbhejo.demo', 'Carbhejo!123');
  await page.goto(`/app/quotes/${quoteData.quote._id}`);
  await expect(page.getByText('Quote not found')).toBeVisible();
});

