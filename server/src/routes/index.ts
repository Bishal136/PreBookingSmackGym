import { Router } from 'express';
import { getDbReadyStateLabel } from '../config/database.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    dbState: getDbReadyStateLabel(),
  });
});
