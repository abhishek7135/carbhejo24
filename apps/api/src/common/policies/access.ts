// @ts-nocheck
import type { FilterQuery } from 'mongoose';

import { orderStatusTransitions, quoteStatusTransitions } from '@carbhejo/shared';

import type { AuthenticatedRequest } from '../auth.js';
import { AppError } from '../http.js';

export const isInternalRole = (role: string) => role === 'super_admin' || role === 'admin';
export const isCompanyRole = (role: string) =>
  role === 'company_admin' || role === 'company_employee';

export const ensureTenantAccess = (
  req: AuthenticatedRequest,
  companyId?: string | null,
  { allowInternalOnly = false }: { allowInternalOnly?: boolean } = {},
) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  if (req.user.role === 'super_admin' || req.user.role === 'admin') {
    return;
  }

  if (allowInternalOnly) {
    throw new AppError(403, 'This resource is restricted to internal staff');
  }

  if (!companyId || req.user.companyId !== companyId) {
    throw new AppError(403, 'Tenant scope violation');
  }
};

export const buildTenantFilter = (
  req: AuthenticatedRequest,
  options: {
    companyField?: string;
    ownerField?: string;
    assignedField?: string;
    extra?: FilterQuery<any>;
  } = {},
) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }

  const { companyField = 'companyId', ownerField = 'createdBy', assignedField = 'assignedTo', extra = {} } = options;
  if (req.user.role === 'super_admin' || req.user.role === 'admin') {
    return { ...extra };
  }

  const companyScope = { [companyField]: req.user.companyId };
  if (req.user.role === 'company_admin' || req.user.accessScope === 'company') {
    return { ...extra, ...companyScope };
  }

  if (req.user.accessScope === 'own') {
    return { ...extra, ...companyScope, [ownerField]: req.user.id };
  }

  return {
    ...extra,
    ...companyScope,
    $or: [{ [ownerField]: req.user.id }, { [assignedField]: req.user.id }],
  };
};

export const assertOrderTransition = (currentStatus: string, nextStatus: string) => {
  if (!orderStatusTransitions[currentStatus]?.includes(nextStatus)) {
    throw new AppError(400, `Order transition ${currentStatus} -> ${nextStatus} is not allowed`);
  }
};

export const assertQuoteTransition = (currentStatus: string, nextStatus: string) => {
  if (!quoteStatusTransitions[currentStatus]?.includes(nextStatus)) {
    throw new AppError(400, `Quote transition ${currentStatus} -> ${nextStatus} is not allowed`);
  }
};

export const canManageUsers = (role: string) =>
  role === 'super_admin' || role === 'admin' || role === 'company_admin';

export const canManagePlatformSettings = (role: string) => role === 'super_admin';
export const canViewInternalFields = (role: string) => isInternalRole(role);

