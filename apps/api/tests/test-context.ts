import { randomUUID } from 'node:crypto';

import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

let mongo: MongoMemoryServer;
let app: any;
let db: any;
let models: any;
let authUtils: any;

export const initTestContext = async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-123456';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-123456';
  process.env.AUTH_REQUIRE_OTP = 'true';
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri('carbhejo-tests');

  db = await import('../src/config/db.js');
  await db.connectDatabase();
  ({ createApp: appFactory } = await import('../src/app.js'));
  models = await import('../src/db/models.js');
  authUtils = await import('../src/common/auth.js');
  app = appFactory();
};

let appFactory: any;

export const closeTestContext = async () => {
  if (db) {
    await db.disconnectDatabase();
  }
  if (mongo) {
    await mongo.stop();
  }
};

export const clearDatabase = async () => {
  const mongooseModule = await import('mongoose');
  const collections = Object.values(mongooseModule.default.connection.collections) as Array<any>;
  for (const collection of collections) {
    await collection.deleteMany({});
  }
};

export const getApp = () => app;

export const createCompanyUser = async (options?: {
  role?: 'company_admin' | 'company_employee' | 'admin' | 'super_admin';
  accessScope?: 'company' | 'assigned' | 'own';
  companyName?: string;
  email?: string;
}) => {
  const password = 'Carbhejo!123';
  const company =
    options?.role === 'super_admin' || options?.role === 'admin'
      ? null
      : await models.CompanyModel.create({
          name: options?.companyName || `Test Company ${randomUUID().slice(0, 6)}`,
          slug: `test-${randomUUID().slice(0, 6)}`,
          active: true,
          settings: {},
        });

  const user = await models.UserModel.create({
    companyId: company?._id || null,
    name: 'Test User',
    email: options?.email || `${randomUUID().slice(0, 8)}@carbhejo.test`,
    passwordHash: await authUtils.hashPassword(password),
    role: options?.role || 'company_admin',
    accessScope: options?.accessScope || (options?.role === 'company_employee' ? 'assigned' : 'company'),
    isVerified: true,
    isActive: true,
  });

  return { company, user, password };
};

export const loginAs = async (email: string, password: string) => {
  const agent = request.agent(app);
  const loginResponse = await agent.post('/api/v1/auth/login').send({ email, password });
  if (loginResponse.body.requiresOtp) {
    const verifyResponse = await agent.post('/api/v1/auth/verify-otp').send({
      email,
      code: loginResponse.body.devOtpCode,
    });
    return {
      agent,
      accessToken: verifyResponse.body.accessToken,
      user: verifyResponse.body.user,
    };
  }
  return {
    agent,
    accessToken: loginResponse.body.accessToken,
    user: loginResponse.body.user,
  };
};

export const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

