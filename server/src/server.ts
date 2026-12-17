import type { Server } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  await connectDatabase(env.mongodbUri);

  const app = createApp(env);
  const server: Server = app.listen(env.port, () => {
    console.log(
      JSON.stringify({
        level: 'info',
        message: 'SMACKGYM waitlist API listening',
        port: env.port,
        env: env.nodeEnv,
      }),
    );
  });

  const shutdown = (signal: string) => {
    console.log(JSON.stringify({ level: 'info', message: `Received ${signal}, shutting down` }));
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err: unknown) => {
  console.error('Failed to start SMACKGYM waitlist server', err);
  process.exit(1);
});
