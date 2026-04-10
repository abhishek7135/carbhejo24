// @ts-nocheck
import { Router } from 'express';
import { paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { asyncHandler, buildListResponse, parsePagination, validateQuery } from '../../common/http.js';
import { NotificationModel } from '../../db/models.js';

export const notificationRouter = Router();
notificationRouter.use(authenticate);

notificationRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize } = parsePagination(req.query);
    const filter = {
      $or: [
        { userId: req.user!.id },
        { companyId: req.user!.companyId || null },
        { roleTargets: req.user!.role },
      ],
    };
    const [items, total] = await Promise.all([
      NotificationModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      NotificationModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

notificationRouter.post(
  '/:id/read',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const notification = await NotificationModel.findByIdAndUpdate(
      req.params.id,
      { readAt: new Date() },
      { new: true },
    );
    res.json({ notification });
  }),
);

notificationRouter.post(
  '/read-all',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    await NotificationModel.updateMany(
      { $or: [{ userId: req.user!.id }, { companyId: req.user!.companyId || null }, { roleTargets: req.user!.role }] },
      { readAt: new Date() },
    );
    res.json({ ok: true });
  }),
);

