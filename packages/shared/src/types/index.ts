import type { z } from 'zod';

import type {
  accessScopes,
  carrierTypes,
  deliverySpeeds,
  documentKinds,
  messageVisibilities,
  notificationTypes,
  orderStatuses,
  quoteStatuses,
  roles,
  vehicleConditions,
  vehicleTypes,
} from '../constants/index.js';
import type {
  acceptInviteSchema,
  integrationSettingSchema,
  inviteSchema,
  loginSchema,
  messageCreateSchema,
  orderCreateSchema,
  orderStatusUpdateSchema,
  otpVerifySchema,
  paginationSchema,
  profileSchema,
  quoteCreateSchema,
  quotePricingInputSchema,
  quoteStatusUpdateSchema,
  registerSchema,
  resetPasswordSchema,
  routePointSchema,
  userUpdateSchema,
  vehicleSchema,
} from '../schemas/index.js';

export type Role = (typeof roles)[number];
export type AccessScope = (typeof accessScopes)[number];
export type QuoteStatus = (typeof quoteStatuses)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export type DocumentKind = (typeof documentKinds)[number];
export type MessageVisibility = (typeof messageVisibilities)[number];
export type NotificationType = (typeof notificationTypes)[number];
export type CarrierType = (typeof carrierTypes)[number];
export type VehicleType = (typeof vehicleTypes)[number];
export type VehicleCondition = (typeof vehicleConditions)[number];
export type DeliverySpeed = (typeof deliverySpeeds)[number];

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof otpVerifySchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type InviteInput = z.infer<typeof inviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type RoutePointInput = z.infer<typeof routePointSchema>;
export type VehicleInput = z.infer<typeof vehicleSchema>;
export type QuoteCreateInput = z.infer<typeof quoteCreateSchema>;
export type QuotePricingInput = z.infer<typeof quotePricingInputSchema>;
export type QuoteStatusUpdateInput = z.infer<typeof quoteStatusUpdateSchema>;
export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type MessageCreateInput = z.infer<typeof messageCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
export type IntegrationSettingInput = z.infer<typeof integrationSettingSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;

export interface CurrentUser {
  id: string;
  companyId?: string | null;
  name: string;
  email: string;
  role: Role;
  accessScope: AccessScope;
  isVerified: boolean;
}

export interface ApiPagination<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface QuotePricingBreakdown {
  baseTransportCost: number;
  distanceCost: number;
  vehicleTypePremium: number;
  deliverySpeedPremium: number;
  carrierTypePremium: number;
  conditionSurcharge: number;
  optionalSurchargesTotal: number;
  brokerFee: number;
  totalCarrierPrice: number;
  totalClientPrice: number;
  vehicleCount: number;
}

export interface DashboardMetric {
  label: string;
  value: number;
  suffix?: string;
  change: number;
}
