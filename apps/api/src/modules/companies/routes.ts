// @ts-nocheck
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest, requireRoles } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { ensureTenantAccess } from '../../common/policies/access.js';
import { auditService } from '../../common/services/audit.service.js';
import { CompanyModel } from '../../db/models.js';

export const companyRouter = Router();
companyRouter.use(authenticate);

companyRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize } = parsePagination(req.query);
    const filter =
      req.user!.role === 'super_admin' || req.user!.role === 'admin'
        ? {}
        : { _id: req.user!.companyId };
    const [items, total] = await Promise.all([
      CompanyModel.find(filter).skip((page - 1) * pageSize).limit(pageSize).sort({ createdAt: -1 }),
      CompanyModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

companyRouter.post(
  '/',
  requireRoles('super_admin', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const company = await CompanyModel.create(req.body);
    await auditService.record(req, 'company.created', 'company', String(company._id), req.body);
    res.status(201).json({ company });
  }),
);

companyRouter.patch(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    ensureTenantAccess(req, req.params.id);
    const company = await CompanyModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!company) throw new AppError(404, 'Company not found');
    await auditService.record(req, 'company.updated', 'company', String(company._id), req.body);
    res.json({ company });
  }),
);

