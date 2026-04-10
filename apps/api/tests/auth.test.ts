import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

import { clearDatabase, closeTestContext, getApp, initTestContext } from './test-context.js';

describe('auth flows', () => {
  beforeAll(async () => {
    await initTestContext();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestContext();
  });

  it('registers, verifies OTP, and returns the current user', async () => {
    const app = getApp();
    const register = await request(app).post('/api/v1/auth/register').send({
      name: 'Aditi Verma',
      email: 'aditi@example.com',
      password: 'Carbhejo!123',
      companyName: 'Aditi Auto Group',
    });

    expect(register.status).toBe(201);
    expect(register.body.requiresOtp).toBe(true);
    expect(register.body.devOtpCode).toBeTruthy();

    const verify = await request(app).post('/api/v1/auth/verify-otp').send({
      email: 'aditi@example.com',
      code: register.body.devOtpCode,
    });

    expect(verify.status).toBe(200);
    expect(verify.body.accessToken).toBeTruthy();

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${verify.body.accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('aditi@example.com');
  });

  it('supports forgot-password and reset-password in dev mode', async () => {
    const app = getApp();
    await request(app).post('/api/v1/auth/register').send({
      name: 'Reset User',
      email: 'reset@example.com',
      password: 'Carbhejo!123',
      companyName: 'Reset Logistics',
    });

    const forgot = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'reset@example.com',
    });

    expect(forgot.status).toBe(200);
    expect(forgot.body.devResetToken).toBeTruthy();

    const reset = await request(app).post('/api/v1/auth/reset-password').send({
      token: forgot.body.devResetToken,
      password: 'Shipcar24!456',
    });

    expect(reset.status).toBe(200);
  });
});
