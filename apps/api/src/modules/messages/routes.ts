// @ts-nocheck
import { Router } from 'express';
import { messageCreateSchema, paginationSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { canViewInternalFields } from '../../common/policies/access.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';
import { MessageModel, OrderModel, QuoteModel } from '../../db/models.js';

export const messageRouter = Router();
messageRouter.use(authenticate);

messageRouter.get(
  '/',
  validateQuery(paginationSchema.extend({ entityType: messageCreateSchema.shape.entityType, entityId: messageCreateSchema.shape.entityId })),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { page, pageSize } = parsePagination(req.query);
    const filter: Record<string, unknown> = {
      entityType: req.query.entityType,
      entityId: req.query.entityId,
    };
    if (!canViewInternalFields(req.user!.role)) {
      filter.visibility = 'client';
    }
    const [items, total] = await Promise.all([
      MessageModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      MessageModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

messageRouter.post(
  '/',
  validateBody(messageCreateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const parent =
      req.body.entityType === 'quote'
        ? await QuoteModel.findById(req.body.entityId)
        : await OrderModel.findById(req.body.entityId);
    if (!parent) throw new AppError(404, 'Parent entity not found');
    if (!canViewInternalFields(req.user!.role) && req.body.visibility === 'internal') {
      throw new AppError(403, 'Company users cannot post internal messages');
    }

    const message = await MessageModel.create({
      companyId: (parent as any).companyId,
      entityType: req.body.entityType,
      entityId: req.body.entityId,
      visibility: req.body.visibility,
      body: req.body.body,
      mentions: req.body.mentions,
      attachments: req.body.attachments || [],
      authorId: req.user!.id,
    });
    await notificationService.create({
      companyId: String((parent as any).companyId),
      roles: req.body.visibility === 'internal' ? ['super_admin', 'admin'] : ['company_admin'],
      type: 'message_created',
      title: 'New message activity',
      message: req.body.body.slice(0, 80),
      entityType: req.body.entityType,
      entityId: req.body.entityId,
      createdBy: req.user!.id,
      actionUrl: `/app/${req.body.entityType}s/${req.body.entityId}`,
    });
    await auditService.record(req, 'message.created', req.body.entityType, req.body.entityId, {
      visibility: req.body.visibility,
    });
    res.status(201).json({ message });
  }),
);

