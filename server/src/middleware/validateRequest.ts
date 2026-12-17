import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/AppError.js';

export interface RequestValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

interface ValidationIssueDetail {
  source: 'body' | 'query' | 'params';
  path: string;
  message: string;
}

/**
 * Validates `body`, `query`, and `params` with Zod before controller execution.
 */
export function validateRequest(schemas: RequestValidationSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validated: ValidatedRequestData = {};
    const issues: ValidationIssueDetail[] = [];

    const targets: Array<{
      source: 'body' | 'query' | 'params';
      schema: ZodType | undefined;
      raw: unknown;
    }> = [
      { source: 'params', schema: schemas.params, raw: req.params },
      { source: 'query', schema: schemas.query, raw: req.query },
      { source: 'body', schema: schemas.body, raw: req.body },
    ];

    for (const target of targets) {
      if (!target.schema) continue;
      const result = target.schema.safeParse(target.raw);
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            source: target.source,
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        validated[target.source] = result.data;
        if (target.source === 'body') {
          req.body = result.data;
        }
      }
    }

    if (issues.length > 0) {
      next(new AppError('Validation failed', 422, 'VALIDATION_ERROR', issues));
      return;
    }

    res.locals.validated = validated;
    next();
  };
}
