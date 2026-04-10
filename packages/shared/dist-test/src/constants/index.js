export const roles = [
    'super_admin',
    'admin',
    'company_admin',
    'company_employee',
];
export const accessScopes = ['own', 'assigned', 'company'];
export const quoteStatuses = [
    'draft',
    'pending_review',
    'awaiting_confirmation',
    'approved',
    'expired',
    'rejected',
    'converted_to_order',
];
export const orderStatuses = [
    'pending',
    'under_review',
    'carrier_assignment',
    'assigned',
    'shipping',
    'delivered',
    'completed',
    'cancelled',
];
export const documentKinds = ['invoice', 'bol', 'attachment', 'photo'];
export const messageVisibilities = ['internal', 'client'];
export const carrierTypes = ['open', 'enclosed', 'expedited_enclosed'];
export const vehicleTypes = [
    'sedan',
    'suv',
    'truck',
    'luxury',
    'classic',
    'motorcycle',
];
export const deliverySpeeds = ['standard', 'priority', 'expedited'];
export const vehicleConditions = ['running', 'inoperable'];
export const notificationTypes = [
    'quote_status_changed',
    'order_status_changed',
    'invite_created',
    'assignment_updated',
    'message_created',
    'document_uploaded',
    'document_generated',
];
export const orderStatusTransitions = {
    pending: ['under_review', 'cancelled'],
    under_review: ['carrier_assignment', 'cancelled'],
    carrier_assignment: ['assigned', 'cancelled'],
    assigned: ['shipping', 'cancelled'],
    shipping: ['delivered', 'cancelled'],
    delivered: ['completed'],
    completed: [],
    cancelled: [],
};
export const quoteStatusTransitions = {
    draft: ['pending_review', 'rejected'],
    pending_review: ['awaiting_confirmation', 'approved', 'rejected'],
    awaiting_confirmation: ['approved', 'expired', 'rejected'],
    approved: ['converted_to_order', 'expired'],
    expired: [],
    rejected: [],
    converted_to_order: [],
};
export const roleLabels = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    company_admin: 'Company Admin',
    company_employee: 'Company Employee',
};
export const dashboardDatePresets = ['7d', '30d', '90d', 'ytd'];
