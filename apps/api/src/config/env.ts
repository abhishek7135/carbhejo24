import { config } from 'dotenv';
import { z } from 'zod';

config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().default('CarBhejo'),
  API_PORT: z.coerce.number().default(4000),
  WEB_URL: z.string().default('http://localhost:5173'),
  MONGO_URI: z.string().default('mongodb://localhost:27017/carbhejo'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_ACCESS_SECRET: z.string().min(16).default('carbhejo-access-secret-change-me'),
  JWT_REFRESH_SECRET: z.string().min(16).default('carbhejo-refresh-secret-change-me'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('14d'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  COOKIE_SECURE: z.coerce.boolean().default(false),
  AUTH_REQUIRE_OTP: z.coerce.boolean().default(true),
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('apps/api/uploads'),
  EMAIL_PROVIDER: z.enum(['mock', 'smtp']).default('mock'),
  EMAIL_FROM: z.string().default('hello@carbhejo.demo'),
  MARKETING_CONTACT_EMAIL: z.string().default('info@carbhejo.com'),
  MAPS_PROVIDER: z.enum(['mock', 'google']).default('mock'),
  GOOGLE_MAPS_API_KEY: z.string().optional().default(''),
  VIN_PROVIDER: z.enum(['mock', 'nhtsa']).default('mock'),
  PAYMENTS_PROVIDER: z.enum(['mock', 'stripe']).default('mock'),
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  PUBLIC_DEMO_MODE: z.coerce.boolean().default(true),
  QUEUE_MODE: z.enum(['memory', 'redis']).default('memory'),
  SEED_SUPER_ADMIN_EMAIL: z.string().default('superadmin@carbhejo.demo'),
  SEED_SUPER_ADMIN_PASSWORD: z.string().default('Carbhejo!123'),
});

export const env = envSchema.parse(process.env);
