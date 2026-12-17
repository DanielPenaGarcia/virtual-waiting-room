import express from 'express';
import { DOMAIN_NAME } from '@waiting-room/core';

const app = express();

app.get('/health', (_req, res) => {
  res.send({ status: 'ok', service: DOMAIN_NAME });
});

const port = process.env.PORT || 3333;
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
