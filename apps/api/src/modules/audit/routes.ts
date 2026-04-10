// @ts-nocheck
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest, requireRoles } from '../../common/auth.js';
import { asyncHandler, buildListResponse, parsePagination, validateQuery } from '../../common/http.js';
import { AuditLogModel } from '../../db/models.js';

export const auditRouter = Router();
auditRouter.use(authenticate, requireRoles('super_admin', 'admin', 'company_admin'));

auditRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize } = parsePagination(req.query);
    const filter = req.user!.role === 'company_admin' ? { companyId: req.user!.companyId } : {};
    const [items, total] = await Promise.all([
      AuditLogModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      AuditLogModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

