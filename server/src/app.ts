import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { getEnv, type EnvConfig } from './config/env.js';
import type { EmailAdapter } from './integrations/email.adapter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiRouter } from './routes/index.js';
import { AppError } from './utils/AppError.js';

export interface AppDependencies {
  emailAdapter?: EmailAdapter;
}

/**
 * Builds and configures the Express application instance without binding a port.
 */
export function createApp(
  envConfig?: EnvConfig,
  deps?: AppDependencies,
): Express {
  const cfg = envConfig ?? getEnv();
  const app = express();
  const allowedOrigins = new Set(cfg.clientOriginList);

  app.locals.envConfig = cfg;
  if (deps?.emailAdapter) {
    app.locals.emailAdapter = deps.emailAdapter;
  }
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use(requestLogger);

  app.use('/api/v1', apiRouter);

  app.use((req, _res, next) => {
    next(
      new AppError(
        `Route not found: ${req.method} ${req.originalUrl}`,
        404,
        'NOT_FOUND',
      ),
    );
  });

  app.use(errorHandler);

  return app;
}
