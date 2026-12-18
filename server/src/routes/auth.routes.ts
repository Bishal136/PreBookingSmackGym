import { Router } from 'express';
import {
  forgotPassword,
  handleGoogleCallback,
  login,
  logout,
  me,
  startGoogleAuth,
} from '../controllers/auth.controller.js';
import { authStrictLimiter } from '../middleware/rateLimiters.js';
import { requireAdminAuth } from '../middleware/requireAdminAuth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { forgotPasswordSchema, loginSchema } from '../validators/auth.schema.js';

export const authRouter = Router();

authRouter.post(
  '/login',
  authStrictLimiter,
  validateRequest({ body: loginSchema }),
  login,
);

authRouter.post('/logout', logout);

authRouter.post(
  '/forgot-password',
  authStrictLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword,
);

authRouter.get('/me', requireAdminAuth, me);

authRouter.get('/google', startGoogleAuth);
authRouter.get('/google/callback', handleGoogleCallback);
