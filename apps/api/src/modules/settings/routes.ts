// @ts-nocheck
import { Router } from 'express';
import { integrationSettingSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest } from '../../common/auth.js';
import { AppError, asyncHandler, validateBody } from '../../common/http.js';
import { canManagePlatformSettings } from '../../common/policies/access.js';
import { auditService } from '../../common/services/audit.service.js';
import { IntegrationSettingModel } from '../../db/models.js';

export const settingRouter = Router();
settingRouter.use(authenticate);

settingRouter.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const scope = req.query.scope === 'platform' && canManagePlatformSettings(req.user!.role) ? null : req.user!.companyId;
    const settings = await IntegrationSettingModel.find({ companyId: scope });
    res.json({ settings });
  }),
);

settingRouter.put(
  '/',
  validateBody(integrationSettingSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const scope = req.query.scope === 'platform' ? null : req.user!.companyId;
    if (scope === null && !canManagePlatformSettings(req.user!.role)) {
      throw new AppError(403, 'Only super admins can edit platform settings');
    }
    const setting = await IntegrationSettingModel.findOneAndUpdate(
      { companyId: scope, provider: req.body.provider },
      {
        enabled: req.body.enabled,
        config: req.body.config,
        updatedBy: req.user!.id,
      },
      { new: true, upsert: true },
    );
    await auditService.record(req, 'setting.updated', 'integration_setting', String(setting._id), req.body);
    res.json({ setting });
  }),
);

