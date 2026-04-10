// @ts-nocheck
import crypto from 'node:crypto';

import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import type { CurrentUser, Role } from '@carbhejo/shared';

import { env } from '../config/env.js';
import { UserModel, type IUser } from '../db/models.js';
import { AppError } from './http.js';

export interface AuthenticatedRequest extends Request {
  user?: CurrentUser;
}

export const hashPassword = (value: string) => bcrypt.hash(value, 10);
export const verifyPassword = (value: string, hash: string) => bcrypt.compare(value, hash);

export const hashToken = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');

export const createOtpCode = () => `${Math.floor(100000 + Math.random() * 900000)}`;
export const createOpaqueToken = () => crypto.randomBytes(24).toString('hex');

export const signAccessToken = (user: Pick<IUser, '_id' | 'companyId' | 'name' | 'email' | 'role' | 'accessScope' | 'isVerified'>) =>
  jwt.sign(
    {
      sub: String(user._id),
      companyId: user.companyId ? String(user.companyId) : null,
      role: user.role,
      accessScope: user.accessScope,
      name: user.name,
      email: user.email,
      isVerified: user.isVerified,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_TTL },
  );

export const signRefreshToken = (userId: string) =>
  jwt.sign({ sub: userId, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_TTL,
  });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.JWT_ACCESS_SECRET) as CurrentUser & { sub: string };

export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as { sub: string; type: 'refresh' };

export const setRefreshCookie = (res: Response, token: string) => {
  res.cookie('carbhejo_refresh', token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    domain: env.COOKIE_DOMAIN,
    path: '/api/v1/auth',
  });
};

const toCurrentUser = (user: IUser): CurrentUser => ({
  id: String(user._id),
  companyId: user.companyId ? String(user.companyId) : null,
  name: user.name,
  email: user.email,
  role: user.role,
  accessScope: user.accessScope,
  isVerified: user.isVerified,
});

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) {
      throw new AppError(401, 'Authentication required');
    }

    const payload = verifyAccessToken(token);
    const user = await UserModel.findById(payload.sub).lean();
    if (!user || !user.isActive) {
      throw new AppError(401, 'Session is invalid');
    }

    req.user = toCurrentUser(user as IUser);
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, 'Invalid access token'));
  }
};

export const requireRoles = (...roles: Role[]) =>
  (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }

    next();
  };

export const serializeUser = (user: IUser) => ({
  id: String(user._id),
  companyId: user.companyId ? String(user.companyId) : null,
  name: user.name,
  email: user.email,
  role: user.role,
  accessScope: user.accessScope,
  phone: user.phone,
  title: user.title,
  isVerified: user.isVerified,
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

