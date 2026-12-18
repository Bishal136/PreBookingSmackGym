import { Router } from 'express';
import { getDbReadyStateLabel } from '../config/database.js';
import { adminSubscribersRouter } from './adminSubscribers.routes.js';
import { authRouter } from './auth.routes.js';
import { waitlistRouter } from './waitlist.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    dbState: getDbReadyStateLabel(),
  });
});

apiRouter.use('/waitlist', waitlistRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/admin/subscribers', adminSubscribersRouter);
