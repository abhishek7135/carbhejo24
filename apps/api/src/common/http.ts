// @ts-nocheck
import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';

export class AppError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const asyncHandler =
  <T extends Request>(
    handler: (req: T, res: Response, next: NextFunction) => Promise<unknown>,
  ) =>
  (req: T, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };

export const validateBody = (schema: ZodTypeAny) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(400, 'Validation failed', result.error.flatten()));
    }

    req.body = result.data;
    next();
  };

export const validateQuery = (schema: ZodTypeAny) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new AppError(400, 'Validation failed', result.error.flatten()));
    }

    req.query = result.data as Request['query'];
    next();
  };

export const parsePagination = (query: Record<string, unknown>) => {
  const page = Number(query.page || 1);
  const pageSize = Math.min(Number(query.pageSize || 20), 100);
  const sortBy = String(query.sortBy || 'createdAt');
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  return { page, pageSize, sortBy, sortOrder };
};

export const buildListResponse = <T>(items: T[], total: number, page: number, pageSize: number) => ({
  items,
  page,
  pageSize,
  total,
  totalPages: Math.max(1, Math.ceil(total / pageSize)),
});

export const errorMiddleware = (
  error: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  const payload = {
    error: {
      message: error.message || 'Internal server error',
      details: error instanceof AppError ? error.details : undefined,
    },
  };
  res.status(statusCode).json(payload);
};

