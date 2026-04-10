// @ts-nocheck
import dayjs from 'dayjs';
import { Router } from 'express';

import {
  acceptInviteSchema,
  createSlug,
  forgotPasswordSchema,
  loginSchema,
  otpVerifySchema,
  registerSchema,
  resetPasswordSchema,
} from '@carbhejo/shared';

import { env } from '../../config/env.js';
import {
  CompanyModel,
  InvitationModel,
  RefreshSessionModel,
  UserModel,
  VerificationTokenModel,
} from '../../db/models.js';
import {
  AuthenticatedRequest,
  authenticate,
  createOpaqueToken,
  createOtpCode,
  hashPassword,
  hashToken,
  serializeUser,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../../common/auth.js';
import { emailService } from '../../common/email/email.service.js';
import { AppError, asyncHandler, validateBody } from '../../common/http.js';
import { auditService } from '../../common/services/audit.service.js';
import { notificationService } from '../../common/services/notification.service.js';

const createUniqueSlug = async (name: string) => {
  const base = createSlug(name);
  let attempt = base;
  let index = 1;
  while (await CompanyModel.exists({ slug: attempt })) {
    attempt = `${base}-${index}`;
    index += 1;
  }
  return attempt;
};

const createSession = async (req: AuthenticatedRequest, user: any, res: any) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(String(user._id));
  await RefreshSessionModel.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
    expiresAt: dayjs().add(14, 'day').toDate(),
  });
  setRefreshCookie(res, refreshToken);
  return { accessToken, user: serializeUser(user) };
};

const issueOtp = async (email: string, userId?: string) => {
  const code = createOtpCode();
  await VerificationTokenModel.deleteMany({ email, type: 'otp' });
  await VerificationTokenModel.create({
    email,
    userId,
    type: 'otp',
    codeHash: hashToken(code),
    expiresAt: dayjs().add(10, 'minute').toDate(),
  });
  await emailService.sendMail({
    to: email,
    subject: 'CarBhejo verification code',
    html: `<p>Your verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`,
  });
  return code;
};

export const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, companyName } = req.body;
    if (await UserModel.exists({ email })) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const company = await CompanyModel.create({
      name: companyName || `${name.split(' ')[0]}'s Logistics`,
      slug: await createUniqueSlug(companyName || `${name.split(' ')[0]} logistics`),
      billingEmail: email,
      primaryContactName: name,
      settings: {
        theme: 'Saffron Route Glass',
      },
    });

    const user = await UserModel.create({
      companyId: company._id,
      name,
      email,
      passwordHash: await hashPassword(password),
      role: 'company_admin',
      accessScope: 'company',
      isVerified: !env.AUTH_REQUIRE_OTP,
      isActive: true,
    });

    await notificationService.create({
      companyId: String(company._id),
      userId: String(user._id),
      roles: ['company_admin'],
      type: 'invite_created',
      title: 'Welcome to CarBhejo',
      message: 'Your CarBhejo company workspace is ready.',
      createdBy: String(user._id),
    });

    if (env.AUTH_REQUIRE_OTP) {
      const devOtpCode = await issueOtp(user.email, String(user._id));
      return res.status(201).json({
        requiresOtp: true,
        email: user.email,
        devOtpCode: env.NODE_ENV !== 'production' ? devOtpCode : undefined,
      });
    }

    const session = await createSession(req, user, res);
    res.status(201).json(session);
  }),
);

authRouter.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await UserModel.findOne({ email });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new AppError(401, 'Invalid email or password');
    }
    if (!user.isActive) {
      throw new AppError(403, 'Account is inactive');
    }

    if (env.AUTH_REQUIRE_OTP && !user.isVerified) {
      const devOtpCode = await issueOtp(user.email, String(user._id));
      return res.json({
        requiresOtp: true,
        email: user.email,
        devOtpCode: env.NODE_ENV !== 'production' ? devOtpCode : undefined,
      });
    }

    user.lastLoginAt = new Date();
    await user.save();
    const session = await createSession(req, user, res);
    res.json(session);
  }),
);

authRouter.post(
  '/verify-otp',
  validateBody(otpVerifySchema),
  asyncHandler(async (req, res) => {
    const { email, code } = req.body;
    const token = await VerificationTokenModel.findOne({
      email,
      type: 'otp',
      consumedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!token || token.codeHash !== hashToken(code)) {
      throw new AppError(400, 'Invalid verification code');
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    user.isVerified = true;
    user.lastLoginAt = new Date();
    await user.save();
    token.consumedAt = new Date();
    await token.save();

    const session = await createSession(req, user, res);
    res.json(session);
  }),
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const cookieToken = req.cookies?.carbhejo_refresh;
    if (!cookieToken) {
      throw new AppError(401, 'Refresh token is missing');
    }

    const payload = verifyRefreshToken(cookieToken);
    const session = await RefreshSessionModel.findOne({
      userId: payload.sub,
      tokenHash: hashToken(cookieToken),
      expiresAt: { $gt: new Date() },
    });
    if (!session) {
      throw new AppError(401, 'Refresh session is invalid');
    }

    const user = await UserModel.findById(payload.sub);
    if (!user) {
      throw new AppError(401, 'User not found');
    }

    const accessToken = signAccessToken(user);
    res.json({ accessToken, user: serializeUser(user) });
  }),
);

authRouter.post(
  '/logout',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const cookieToken = req.cookies?.carbhejo_refresh;
    if (cookieToken) {
      await RefreshSessionModel.deleteOne({ tokenHash: hashToken(cookieToken) });
    }
    res.clearCookie('carbhejo_refresh', { path: '/api/v1/auth' });
    res.status(204).send();
  }),
);

authRouter.post(
  '/forgot-password',
  validateBody(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    let devResetToken: string | undefined;
    const user = await UserModel.findOne({ email: req.body.email });
    if (user) {
      const token = createOpaqueToken();
      devResetToken = token;
      await VerificationTokenModel.create({
        userId: user._id,
        email: user.email,
        type: 'reset_password',
        tokenHash: hashToken(token),
        expiresAt: dayjs().add(30, 'minute').toDate(),
      });
      await emailService.sendMail({
        to: user.email,
        subject: 'Reset your CarBhejo password',
        html: `<p>Use this token to reset your password: <strong>${token}</strong></p>`,
      });
    }

    res.json({ ok: true, devResetToken: env.NODE_ENV !== 'production' ? devResetToken : undefined });
  }),
);

authRouter.post(
  '/reset-password',
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const tokenRecord = await VerificationTokenModel.findOne({
      type: 'reset_password',
      tokenHash: hashToken(req.body.token),
      consumedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    });

    if (!tokenRecord?.userId) {
      throw new AppError(400, 'Reset token is invalid or expired');
    }

    const user = await UserModel.findById(tokenRecord.userId);
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    user.passwordHash = await hashPassword(req.body.password);
    await user.save();
    tokenRecord.consumedAt = new Date();
    await tokenRecord.save();

    res.json({ ok: true });
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await UserModel.findById(req.user?.id);
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    res.json({ user: serializeUser(user) });
  }),
);

authRouter.get(
  '/invitation/:token',
  asyncHandler(async (req, res) => {
    const invitation = await InvitationModel.findOne({
      tokenHash: hashToken(req.params.token),
      status: 'pending',
      expiresAt: { $gt: new Date() },
    }).populate('companyId', 'name');

    if (!invitation) {
      throw new AppError(404, 'Invitation not found');
    }

    res.json({
      invitation: {
        email: invitation.email,
        role: invitation.role,
        accessScope: invitation.accessScope,
        companyName: (invitation.companyId as any)?.name || null,
        expiresAt: invitation.expiresAt,
      },
    });
  }),
);

authRouter.post(
  '/accept-invitation',
  validateBody(acceptInviteSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const invitation = await InvitationModel.findOne({
      tokenHash: hashToken(req.body.token),
      status: 'pending',
      expiresAt: { $gt: new Date() },
    });
    if (!invitation) {
      throw new AppError(404, 'Invitation not found or expired');
    }
    if (await UserModel.exists({ email: invitation.email })) {
      throw new AppError(409, 'This invitation email is already registered');
    }

    const user = await UserModel.create({
      companyId: invitation.companyId || null,
      name: req.body.name,
      email: invitation.email,
      passwordHash: await hashPassword(req.body.password),
      role: invitation.role,
      accessScope: invitation.accessScope,
      isVerified: true,
      isActive: true,
    });

    invitation.status = 'accepted';
    await invitation.save();
    await auditService.record(req, 'invitation.accepted', 'invitation', String(invitation._id), {
      invitedEmail: invitation.email,
    });

    const session = await createSession(req, user, res);
    res.status(201).json(session);
  }),
);




