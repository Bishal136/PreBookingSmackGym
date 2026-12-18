import { Router } from 'express';
import { getStats, partnerPilot, subscribe } from '../controllers/waitlist.controller.js';
import { publicIntakeLimiter } from '../middleware/rateLimiters.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { partnerPilotSchema, subscribeSchema } from '../validators/waitlist.schema.js';

export const waitlistRouter = Router();

waitlistRouter.get('/stats', getStats);

waitlistRouter.post(
  '/subscribe',
  publicIntakeLimiter,
  validateRequest({ body: subscribeSchema }),
  subscribe,
);

waitlistRouter.post(
  '/partner-pilot',
  publicIntakeLimiter,
  validateRequest({ body: partnerPilotSchema }),
  partnerPilot,
);
