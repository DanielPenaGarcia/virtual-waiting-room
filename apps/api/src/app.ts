import express, { type Express } from 'express';
import { DOMAIN_NAME } from '@waiting-room/core';

// Everything the HTTP layer needs, passed in by main.ts (the composition root).
// Tests pass fakes or real adapters and drive the app with Supertest, without opening a port.
export interface AppDependencies {
  /** Resolves to true when PostgreSQL answers. */
  isDatabaseUp(): Promise<boolean>;
}

export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', async (_req, res) => {
    const postgresUp = await dependencies.isDatabaseUp();
    res.status(postgresUp ? 200 : 503).send({
      status: postgresUp ? 'ok' : 'degraded',
      service: DOMAIN_NAME,
      postgres: postgresUp ? 'up' : 'down',
    });
  });

  return app;
}
