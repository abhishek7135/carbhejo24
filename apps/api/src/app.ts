// @ts-nocheck
import path from 'node:path';

import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { errorMiddleware } from './common/http.js';
import { openApiSpec } from './common/openapi.js';
import { authRouter } from './modules/auth/routes.js';
import { userRouter } from './modules/users/routes.js';
import { companyRouter } from './modules/companies/routes.js';
import { customerRouter } from './modules/customers/routes.js';
import { carrierRouter } from './modules/carriers/routes.js';
import { quoteRouter } from './modules/quotes/routes.js';
import { orderRouter } from './modules/orders/routes.js';
import { documentRouter } from './modules/documents/routes.js';
import { notificationRouter } from './modules/notifications/routes.js';
import { analyticsRouter } from './modules/analytics/routes.js';
import { messageRouter } from './modules/messages/routes.js';
import { integrationRouter } from './modules/integrations/routes.js';
import { settingRouter } from './modules/settings/routes.js';
import { auditRouter } from './modules/audit/routes.js';
import { publicRouter } from './modules/public/routes.js';

export const createApp = () => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    }),
  );
  app.use(
    cors({
      origin: [env.WEB_URL, 'http://localhost:5173'],
      credentials: true,
    }),
  );
  app.use(rateLimit({ windowMs: 60_000, limit: 120 }));
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, name: env.APP_NAME, now: new Date().toISOString() });
  });

  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use('/api/v1/public', publicRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/companies', companyRouter);
  app.use('/api/v1/customers', customerRouter);
  app.use('/api/v1/carriers', carrierRouter);
  app.use('/api/v1/quotes', quoteRouter);
  app.use('/api/v1/orders', orderRouter);
  app.use('/api/v1/documents', documentRouter);
  app.use('/api/v1/notifications', notificationRouter);
  app.use('/api/v1/analytics', analyticsRouter);
  app.use('/api/v1/messages', messageRouter);
  app.use('/api/v1/integrations', integrationRouter);
  app.use('/api/v1/settings', settingRouter);
  app.use('/api/v1/audit', auditRouter);

  app.use(errorMiddleware);
  return app;
};

