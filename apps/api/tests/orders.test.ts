import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { authHeaders, clearDatabase, closeTestContext, createCompanyUser, getApp, initTestContext, loginAs } from './test-context.js';

describe('order workflow validation', () => {
  beforeAll(async () => {
    await initTestContext();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestContext();
  });

  it('blocks invalid status transitions and allows valid ones', async () => {
    const app = getApp();
    const { user, password } = await createCompanyUser({ role: 'company_admin' });
    const session = await loginAs(user.email, password);

    const create = await request(app)
      .post('/api/v1/orders')
      .set(authHeaders(session.accessToken))
      .send({
        pickup: { label: 'Delhi NCR Hub', addressLine1: 'Hub', city: 'Delhi', state: 'DL', postalCode: '110020', country: 'India' },
        delivery: { label: 'Mumbai Auto Hub', addressLine1: 'Hub', city: 'Mumbai', state: 'MH', postalCode: '421302', country: 'India' },
        schedule: {},
        vehicles: [{ year: 2023, make: 'Tata', model: 'Harrier', vehicleType: 'truck', vehicleCondition: 'running' }],
        pricing: { carrierPrice: 1200, brokerFee: 200, clientPrice: 1400 },
      });

    expect(create.status).toBe(201);

    const invalid = await request(app)
      .post(`/api/v1/orders/${create.body.order._id}/status`)
      .set(authHeaders(session.accessToken))
      .send({ status: 'shipping' });

    expect(invalid.status).toBe(400);

    const valid = await request(app)
      .post(`/api/v1/orders/${create.body.order._id}/status`)
      .set(authHeaders(session.accessToken))
      .send({ status: 'under_review' });

    expect(valid.status).toBe(200);
    expect(valid.body.order.status).toBe('under_review');
  });
});
