// @ts-nocheck
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateQuery } from '../../common/http.js';
import { buildTenantFilter } from '../../common/policies/access.js';
import { auditService } from '../../common/services/audit.service.js';
import { CustomerModel } from '../../db/models.js';

export const customerRouter = Router();
customerRouter.use(authenticate);

customerRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize, sortBy, sortOrder } = parsePagination(req.query);
    const filter = buildTenantFilter(req, { assignedField: 'createdBy' });
    const [items, total] = await Promise.all([
      CustomerModel.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      CustomerModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

customerRouter.post(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const companyId = req.body.companyId || req.user!.companyId;
    if (!companyId) throw new AppError(400, 'companyId is required');
    const customer = await CustomerModel.create({
      ...req.body,
      companyId,
      createdBy: req.user!.id,
      tags: req.body.tags || [],
    });
    await auditService.record(req, 'customer.created', 'customer', String(customer._id));
    res.status(201).json({ customer });
  }),
);

customerRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const customer = await CustomerModel.findById(req.params.id);
    if (!customer) throw new AppError(404, 'Customer not found');
    if (req.user!.role !== 'super_admin' && req.user!.role !== 'admin' && String(customer.companyId) !== req.user!.companyId) {
      throw new AppError(403, 'Tenant scope violation');
    }
    Object.assign(customer, req.body);
    await customer.save();
    await auditService.record(req, 'customer.updated', 'customer', String(customer._id), req.body);
    res.json({ customer });
  }),
);

