// @ts-nocheck
import type { Role } from '@carbhejo/shared';

import { NotificationModel } from '../../db/models.js';
import { emitScopedEvent } from '../socket/events.js';

export const notificationService = {
  async create(input: {
    companyId?: string | null;
    userId?: string | null;
    roles?: Role[];
    type: string;
    title: string;
    message: string;
    entityType?: string;
    entityId?: string;
    createdBy?: string;
    actionUrl?: string;
  }) {
    const notification = await NotificationModel.create({
      companyId: input.companyId || null,
      userId: input.userId || null,
      roleTargets: input.roles || [],
      type: input.type,
      title: input.title,
      message: input.message,
      entityType: input.entityType,
      entityId: input.entityId || undefined,
      createdBy: input.createdBy || undefined,
      actionUrl: input.actionUrl,
    });

    emitScopedEvent({
      event: 'notification.created',
      companyId: input.companyId,
      userId: input.userId,
      roles: input.roles,
      payload: {
        id: String(notification._id),
        title: notification.title,
        message: notification.message,
        type: notification.type,
        actionUrl: notification.actionUrl,
        createdAt: notification.createdAt,
      },
    });

    return notification;
  },
};

