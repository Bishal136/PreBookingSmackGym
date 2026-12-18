import { Router } from 'express';
import {
  copyEmails,
  exportCsv,
  getSubscribers,
  inviteSubscriber,
  resendSubscriberInvite,
} from '../controllers/adminSubscribers.controller.js';
import { resendLimiter } from '../middleware/rateLimiters.js';
import { requireAdminAuth } from '../middleware/requireAdminAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  bulkSelectionQuerySchema,
  listSubscribersQuerySchema,
  subscriberIdParamSchema,
} from '../validators/adminSubscribers.schema.js';

export const adminSubscribersRouter = Router();

adminSubscribersRouter.use(
  requireAdminAuth,
  requireRole('super_admin', 'ops_admin'),
);

adminSubscribersRouter.get(
  '/',
  validateRequest({ query: listSubscribersQuerySchema }),
  getSubscribers,
);

adminSubscribersRouter.get(
  '/emails',
  validateRequest({ query: bulkSelectionQuerySchema }),
  copyEmails,
);

adminSubscribersRouter.get(
  '/export',
  validateRequest({ query: bulkSelectionQuerySchema }),
  exportCsv,
);

adminSubscribersRouter.post(
  '/:id/invite',
  validateRequest({ params: subscriberIdParamSchema }),
  inviteSubscriber,
);

adminSubscribersRouter.post(
  '/:id/resend',
  resendLimiter,
  validateRequest({ params: subscriberIdParamSchema }),
  resendSubscriberInvite,
);
