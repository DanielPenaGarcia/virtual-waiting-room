// Composition root: reads the config, creates the adapters and starts the HTTP server.
import express from 'express';
import { DOMAIN_NAME } from '@waiting-room/core';
import { createDatabase } from '@waiting-room/adapters';
import { ConfigError, loadConfig, type Config } from './config';

function readConfig(): Config {
  try {
    return loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

const config = readConfig();
const database = createDatabase(config.databaseUrl);

const app = express();

app.get('/health', async (_req, res) => {
  const postgresUp = await database.ping();
  res.status(postgresUp ? 200 : 503).send({
    status: postgresUp ? 'ok' : 'degraded',
    service: DOMAIN_NAME,
    postgres: postgresUp ? 'up' : 'down',
  });
});

const port = config.apiPort;
const server = app.listen(port, async (error?: Error) => {
  // A failed listen also reaches the 'error' listener below
  if (error) {
    return;
  }
  console.log(`API listening on http://localhost:${port}`);
  // Set when Nx waits for this server to be ready
  if (process.env.NX_READY_SIGNAL_SOCKET) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(server);
    } catch {
      // @nx/js isn't installed
    }
  }
});
server.on('error', (error) => {
  console.error(error);
  // Errors after listen, such as a failed accept, leave the server running
  if (!server.listening) {
    process.exit(1);
  }
});

async function shutdown() {
  server.close();
  await database.close();
}
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
