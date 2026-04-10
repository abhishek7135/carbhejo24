import { z } from 'zod';

import {
  accessScopes,
  carrierTypes,
  deliverySpeeds,
  messageVisibilities,
  orderStatuses,
  quoteStatuses,
  roles,
  vehicleConditions,
  vehicleTypes,
} from '../constants/index.js';

export const objectIdSchema = z.string().min(12);
export const emailSchema = z.email().toLowerCase();
export const passwordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[0-9]/, 'Password must include a number');

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: emailSchema,
  password: passwordSchema,
  companyName: z.string().min(2).max(160).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const otpVerifySchema = z.object({
  email: emailSchema,
  code: z.string().length(6),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(12),
  password: passwordSchema,
});

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(roles),
  companyId: objectIdSchema.optional(),
  accessScope: z.enum(accessScopes).optional(),
  message: z.string().max(300).optional(),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(12),
  name: z.string().min(2).max(120),
  password: passwordSchema,
});

export const routePointSchema = z.object({
  label: z.string().min(2).max(180),
  addressLine1: z.string().min(2).max(180),
  city: z.string().min(2).max(120),
  state: z.string().min(2).max(120),
  postalCode: z.string().min(3).max(16),
  country: z.string().default('India'),
  lat: z.number().optional(),
  lng: z.number().optional(),
  contactName: z.string().max(120).optional(),
  contactPhone: z.string().max(40).optional(),
});

export const vehicleSchema = z.object({
  vin: z.string().max(32).optional(),
  year: z.number().min(1900).max(2100),
  make: z.string().min(1).max(120),
  model: z.string().min(1).max(120),
  color: z.string().max(60).optional(),
  lotNumber: z.string().max(60).optional(),
  vehicleType: z.enum(vehicleTypes),
  vehicleCondition: z.enum(vehicleConditions).default('running'),
  notes: z.string().max(240).optional(),
});

export const surchargeSchema = z.object({
  label: z.string().min(2).max(120),
  amount: z.number().nonnegative(),
});

export const quotePricingInputSchema = z.object({
  distanceMiles: z.number().positive(),
  carrierType: z.enum(carrierTypes),
  deliverySpeed: z.enum(deliverySpeeds),
  vehicleCondition: z.enum(vehicleConditions),
  brokerFee: z.number().min(0),
  optionalSurcharges: z.array(surchargeSchema).default([]),
  vehicles: z.array(vehicleSchema).min(1),
});

export const quoteCreateSchema = z.object({
  companyId: objectIdSchema.optional(),
  customerId: objectIdSchema.optional(),
  customer: z
    .object({
      name: z.string().min(2).max(120),
      email: emailSchema.optional(),
      phone: z.string().max(40).optional(),
    })
    .optional(),
  status: z.enum(quoteStatuses).default('draft'),
  pickup: routePointSchema,
  delivery: routePointSchema,
  carrierType: z.enum(carrierTypes),
  deliverySpeed: z.enum(deliverySpeeds),
  vehicles: z.array(vehicleSchema).min(1),
  brokerFee: z.number().min(0).default(0),
  optionalSurcharges: z.array(surchargeSchema).default([]),
  validUntil: z.coerce.date(),
  notes: z.string().max(2000).optional(),
  clientNotes: z.string().max(1200).optional(),
});

export const quoteStatusUpdateSchema = z.object({
  status: z.enum(quoteStatuses),
  note: z.string().max(300).optional(),
});

export const orderCreateSchema = z.object({
  quoteId: objectIdSchema.optional(),
  companyId: objectIdSchema.optional(),
  customerId: objectIdSchema.optional(),
  pickup: routePointSchema,
  delivery: routePointSchema,
  schedule: z.object({
    earliestPickup: z.coerce.date().optional(),
    latestPickup: z.coerce.date().optional(),
    estimatedDelivery: z.coerce.date().optional(),
    notes: z.string().max(600).optional(),
  }),
  vehicles: z.array(vehicleSchema).min(1),
  carrierId: objectIdSchema.optional(),
  driver: z
    .object({
      name: z.string().max(120).optional(),
      phone: z.string().max(40).optional(),
      truckNumber: z.string().max(60).optional(),
    })
    .optional(),
  pricing: z.object({
    carrierPrice: z.number().min(0),
    brokerFee: z.number().min(0),
    clientPrice: z.number().min(0),
  }),
  specialInstructions: z.string().max(1200).optional(),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum(orderStatuses),
  note: z.string().max(300).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  status: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  companyId: objectIdSchema.optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const messageCreateSchema = z.object({
  entityType: z.enum(['quote', 'order']),
  entityId: objectIdSchema,
  visibility: z.enum(messageVisibilities),
  body: z.string().min(1).max(4000),
  mentions: z.array(objectIdSchema).default([]),
});

export const userUpdateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  role: z.enum(roles).optional(),
  accessScope: z.enum(accessScopes).optional(),
  isActive: z.boolean().optional(),
  companyId: objectIdSchema.optional(),
});

export const integrationSettingSchema = z.object({
  provider: z.enum(['maps', 'vin', 'payments', 'email', 'storage']),
  enabled: z.boolean(),
  config: z.record(z.string(), z.any()).default({}),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().max(40).optional(),
  title: z.string().max(120).optional(),
});

export const marketingContactSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(7).max(40),
  email: emailSchema,
  movingFrom: z.string().min(2).max(120),
  movingTo: z.string().min(2).max(120),
  vehicle: z.string().min(2).max(160),
  moveWindow: z.enum(['within_48_hours', 'within_week', 'within_month']),
  message: z.string().max(1200).optional(),
});
