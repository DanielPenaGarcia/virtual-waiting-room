// drizzle-kit configuration. Run it through Nx:
//   pnpm nx run adapters:db-generate   (create a migration from schema changes)
//   pnpm nx run adapters:db-migrate    (apply pending migrations)
import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

// Runs with libs/adapters as the working directory; .env lives at the workspace root.
const envFile = '../../.env';
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const url = process.env['DATABASE_URL'];
if (!url) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env.');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/postgres/schema.ts',
  out: './migrations',
  casing: 'snake_case',
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
