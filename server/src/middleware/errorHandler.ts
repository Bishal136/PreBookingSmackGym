import type { ErrorRequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

interface MongoLikeError extends Error {
  code?: number;
  statusCode?: number;
  status?: number;
  type?: string;
}

/**
 * Centralized Express error handler enforcing the uniform JSON error contract.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isDev = process.env.NODE_ENV === 'development';
  const typedErr = err as MongoLikeError;

  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal Server Error';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (typedErr.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body';
  } else if (typedErr.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    message = 'Duplicate resource';
  } else if (typedErr.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'Invalid identifier format';
  }

  const body: Record<string, unknown> = {
    success: false,
    code,
    message,
  };

  if (details !== undefined) {
    body.details = details;
  }
  if (isDev && err instanceof Error && err.stack) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};
