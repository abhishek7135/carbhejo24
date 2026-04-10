import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { authHeaders, clearDatabase, closeTestContext, createCompanyUser, getApp, initTestContext, loginAs } from './test-context.js';

const quotePayload = {
  pickup: {
    label: 'Delhi NCR Hub',
    addressLine1: 'Okhla Vehicle Yard',
    city: 'Delhi',
    state: 'DL',
    postalCode: '110020',
    country: 'India',
  },
  delivery: {
    label: 'Mumbai Auto Hub',
    addressLine1: 'Bhiwandi Carrier Yard',
    city: 'Mumbai',
    state: 'MH',
    postalCode: '421302',
    country: 'India',
  },
  carrierType: 'open',
  deliverySpeed: 'standard',
  vehicles: [
    {
      year: 2024,
      make: 'Tesla',
      model: 'Model 3',
      vehicleType: 'sedan',
      vehicleCondition: 'running',
    },
  ],
  brokerFee: 250,
  optionalSurcharges: [{ label: 'Residential pickup', amount: 75 }],
  validUntil: new Date(Date.now() + 86400000).toISOString(),
  customer: {
    name: 'Sharma EV Retail',
    email: 'lumen@example.com',
    phone: '+91 98765 00010',
  },
};

describe('quote workflow', () => {
  beforeAll(async () => {
    await initTestContext();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestContext();
  });

  it('creates a quote, advances status, and converts to an order', async () => {
    const app = getApp();
    const { user, password } = await createCompanyUser({ role: 'company_admin' });
    const session = await loginAs(user.email, password);

    const create = await request(app)
      .post('/api/v1/quotes')
      .set(authHeaders(session.accessToken))
      .send(quotePayload);

    expect(create.status).toBe(201);
    expect(create.body.quote.publicId).toMatch(/^QT-/);

    const review = await request(app)
      .post(`/api/v1/quotes/${create.body.quote._id}/status`)
      .set(authHeaders(session.accessToken))
      .send({ status: 'pending_review' });
    expect(review.status).toBe(200);

    const approved = await request(app)
      .post(`/api/v1/quotes/${create.body.quote._id}/status`)
      .set(authHeaders(session.accessToken))
      .send({ status: 'approved' });
    expect(approved.status).toBe(200);

    const converted = await request(app)
      .post(`/api/v1/quotes/${create.body.quote._id}/convert`)
      .set(authHeaders(session.accessToken))
      .send();

    expect(converted.status).toBe(201);
    expect(converted.body.order.publicId).toMatch(/^OR-/);
  });
});
