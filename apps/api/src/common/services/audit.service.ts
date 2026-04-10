// @ts-nocheck
import type { AuthenticatedRequest } from '../auth.js';
import { AuditLogModel } from '../../db/models.js';

export const auditService = {
  async record(req: AuthenticatedRequest, action: string, entityType: string, entityId?: string, metadata?: Record<string, unknown>) {
    await AuditLogModel.create({
      companyId: req.user?.companyId || null,
      actorId: req.user?.id || null,
      action,
      entityType,
      entityId: entityId || null,
      metadata: metadata || {},
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  },
};

