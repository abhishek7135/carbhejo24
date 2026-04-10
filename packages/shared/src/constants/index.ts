export const roles = [
  'super_admin',
  'admin',
  'company_admin',
  'company_employee',
] as const;

export const accessScopes = ['own', 'assigned', 'company'] as const;

export const quoteStatuses = [
  'draft',
  'pending_review',
  'awaiting_confirmation',
  'approved',
  'expired',
  'rejected',
  'converted_to_order',
] as const;

export const orderStatuses = [
  'pending',
  'under_review',
  'carrier_assignment',
  'assigned',
  'shipping',
  'delivered',
  'completed',
  'cancelled',
] as const;

export const documentKinds = ['invoice', 'bol', 'attachment', 'photo'] as const;
export const messageVisibilities = ['internal', 'client'] as const;
export const carrierTypes = ['open', 'enclosed', 'expedited_enclosed'] as const;
export const vehicleTypes = [
  'sedan',
  'suv',
  'truck',
  'luxury',
  'classic',
  'motorcycle',
] as const;
export const deliverySpeeds = ['standard', 'priority', 'expedited'] as const;
export const vehicleConditions = ['running', 'inoperable'] as const;

export const notificationTypes = [
  'quote_status_changed',
  'order_status_changed',
  'invite_created',
  'assignment_updated',
  'message_created',
  'document_uploaded',
  'document_generated',
] as const;

export const orderStatusTransitions: Record<string, readonly string[]> = {
  pending: ['under_review', 'cancelled'],
  under_review: ['carrier_assignment', 'cancelled'],
  carrier_assignment: ['assigned', 'cancelled'],
  assigned: ['shipping', 'cancelled'],
  shipping: ['delivered', 'cancelled'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
};

export const quoteStatusTransitions: Record<string, readonly string[]> = {
  draft: ['pending_review', 'rejected'],
  pending_review: ['awaiting_confirmation', 'approved', 'rejected'],
  awaiting_confirmation: ['approved', 'expired', 'rejected'],
  approved: ['converted_to_order', 'expired'],
  expired: [],
  rejected: [],
  converted_to_order: [],
};

export const roleLabels: Record<(typeof roles)[number], string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  company_admin: 'Company Admin',
  company_employee: 'Company Employee',
};

export const dashboardDatePresets = ['7d', '30d', '90d', 'ytd'] as const;
