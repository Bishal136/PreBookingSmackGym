import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AdminRole } from '../models/AdminUser.model.js';
import { AppError } from '../utils/AppError.js';

/**
 * Restricts route access to authenticated staff possessing one of `roles`.
 */
export function requireRole(...roles: AdminRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
      return;
    }

    if (!roles.includes(req.adminUser.role)) {
      next(new AppError('Insufficient staff permissions', 403, 'FORBIDDEN'));
      return;
    }

    next();
  };
}
