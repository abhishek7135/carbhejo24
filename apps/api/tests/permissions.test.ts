import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { authHeaders, clearDatabase, closeTestContext, createCompanyUser, getApp, initTestContext, loginAs } from './test-context.js';

describe('tenant permission boundaries', () => {
  beforeAll(async () => {
    await initTestContext();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestContext();
  });

  it('prevents a company employee from reading another tenant quote', async () => {
    const app = getApp();
    const adminTenantA = await createCompanyUser({ role: 'company_admin', companyName: 'Tenant A' });
    const employeeTenantB = await createCompanyUser({ role: 'company_employee', companyName: 'Tenant B' });

    const tenantASession = await loginAs(adminTenantA.user.email, adminTenantA.password);
    const tenantBSession = await loginAs(employeeTenantB.user.email, employeeTenantB.password);

    const quote = await request(app)
      .post('/api/v1/quotes')
      .set(authHeaders(tenantASession.accessToken))
      .send({
        pickup: { label: 'Bengaluru Dispatch Hub', addressLine1: 'Hub', city: 'Bengaluru', state: 'KA', postalCode: '560022', country: 'India' },
        delivery: { label: 'Hyderabad Delivery Hub', addressLine1: 'Hub', city: 'Hyderabad', state: 'TG', postalCode: '500014', country: 'India' },
        carrierType: 'open',
        deliverySpeed: 'priority',
        vehicles: [{ year: 2024, make: 'BMW', model: 'X5', vehicleType: 'suv', vehicleCondition: 'running' }],
        brokerFee: 180,
        optionalSurcharges: [],
        validUntil: new Date(Date.now() + 86400000).toISOString(),
        customer: { name: 'Tenant A Client', email: 'client@tenanta.demo', phone: '+91 98765 11111' },
      });

    const forbidden = await request(app)
      .get(`/api/v1/quotes/${quote.body.quote._id}`)
      .set(authHeaders(tenantBSession.accessToken));

    expect(forbidden.status).toBe(403);
  });
});
