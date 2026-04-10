// @ts-nocheck
import dayjs from 'dayjs';
import { Router } from 'express';
import { inviteSchema, paginationSchema, profileSchema, userUpdateSchema } from '@carbhejo/shared';

import { authenticate, AuthenticatedRequest, createOpaqueToken, hashToken, requireRoles, serializeUser } from '../../common/auth.js';
import { AppError, asyncHandler, buildListResponse, parsePagination, validateBody, validateQuery } from '../../common/http.js';
import { canManageUsers, buildTenantFilter } from '../../common/policies/access.js';
import { emailService } from '../../common/email/email.service.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';
import { CompanyModel, InvitationModel, UserModel } from '../../db/models.js';

export const userRouter = Router();
userRouter.use(authenticate);

userRouter.get(
  '/',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!canManageUsers(req.user!.role)) {
      throw new AppError(403, 'You cannot view users');
    }
    const { page, pageSize, sortBy, sortOrder } = parsePagination(req.query);
    const filter = buildTenantFilter(req, {
      companyField: 'companyId',
      ownerField: '_id',
      assignedField: '_id',
    });
    const [items, total] = await Promise.all([
      UserModel.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      UserModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items.map(serializeUser), total, page, pageSize));
  }),
);

userRouter.patch(
  '/me/profile',
  validateBody(profileSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await UserModel.findByIdAndUpdate(req.user!.id, req.body, { new: true });
    if (!user) throw new AppError(404, 'User not found');
    await auditService.record(req, 'profile.updated', 'user', String(user._id));
    res.json({ user: serializeUser(user) });
  }),
);

userRouter.patch(
  '/:id',
  validateBody(userUpdateSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!canManageUsers(req.user!.role)) {
      throw new AppError(403, 'You cannot manage users');
    }
    const target = await UserModel.findById(req.params.id);
    if (!target) throw new AppError(404, 'User not found');

    if (req.user!.role === 'company_admin' && String(target.companyId) !== req.user!.companyId) {
      throw new AppError(403, 'Tenant scope violation');
    }
    if (req.user!.role !== 'super_admin' && req.body.role === 'super_admin') {
      throw new AppError(403, 'Only super admins can grant super admin');
    }

    Object.assign(target, req.body);
    await target.save();
    await auditService.record(req, 'user.updated', 'user', String(target._id), req.body);
    res.json({ user: serializeUser(target) });
  }),
);

userRouter.get(
  '/invitations',
  validateQuery(paginationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!canManageUsers(req.user!.role)) {
      throw new AppError(403, 'You cannot view invitations');
    }
    const { page, pageSize } = parsePagination(req.query);
    const filter =
      req.user!.role === 'company_admin'
        ? { companyId: req.user!.companyId }
        : req.query.companyId
          ? { companyId: req.query.companyId }
          : {};
    const [items, total] = await Promise.all([
      InvitationModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      InvitationModel.countDocuments(filter),
    ]);
    res.json(buildListResponse(items, total, page, pageSize));
  }),
);

userRouter.post(
  '/invitations',
  validateBody(inviteSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!canManageUsers(req.user!.role)) {
      throw new AppError(403, 'You cannot invite users');
    }

    const companyId =
      req.user!.role === 'company_admin' ? req.user!.companyId : req.body.companyId || req.user!.companyId || null;
    if (req.user!.role === 'company_admin' && req.body.role !== 'company_employee') {
      throw new AppError(403, 'Company admins can invite only company employees');
    }
    if ((req.body.role === 'admin' || req.body.role === 'super_admin') && req.user!.role !== 'super_admin') {
      throw new AppError(403, 'Only super admins can invite internal admins');
    }

    const company = companyId ? await CompanyModel.findById(companyId) : null;
    const rawToken = createOpaqueToken();
    const invitation = await InvitationModel.create({
      companyId,
      email: req.body.email,
      role: req.body.role,
      accessScope: req.body.accessScope || (req.body.role === 'company_admin' ? 'company' : 'assigned'),
      invitedBy: req.user!.id,
      tokenHash: hashToken(rawToken),
      message: req.body.message,
      expiresAt: dayjs().add(7, 'day').toDate(),
      status: 'pending',
    });

    await emailService.sendMail({
      to: req.body.email,
      subject: 'You have been invited to CarBhejo',
      html: `<p>You were invited to ${company?.name || 'CarBhejo'}.</p><p>Accept token: <strong>${rawToken}</strong></p>`,
    });

    await notificationService.create({
      companyId,
      roles: companyId ? ['company_admin'] : ['super_admin'],
      type: 'invite_created',
      title: 'New invitation sent',
      message: `${req.body.email} was invited as ${req.body.role}.`,
      createdBy: req.user!.id,
      entityType: 'invitation',
      entityId: String(invitation._id),
    });
    await auditService.record(req, 'invitation.created', 'invitation', String(invitation._id), req.body);

    res.status(201).json({
      invitation: {
        id: String(invitation._id),
        email: invitation.email,
        role: invitation.role,
        accessScope: invitation.accessScope,
        companyId,
        expiresAt: invitation.expiresAt,
        inviteToken: rawToken,
      },
    });
  }),
);

