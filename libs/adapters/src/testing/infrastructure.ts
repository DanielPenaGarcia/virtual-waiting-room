// Real Redis 8 and PostgreSQL 18 for integration tests.
//
// By default, throwaway containers configured like docker-compose.yaml (requires Docker).
// When TEST_REDIS_URL and TEST_DATABASE_URL are both set, those servers are used instead:
// CI points them at its service containers, and locally they can point at `docker compose up`.
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { GenericContainer, Wait } from 'testcontainers';
import { createDatabase } from '../lib/postgres/client.js';
import { runMigrations } from '../lib/postgres/migrate.js';

export const REDIS_IMAGE = 'redis:8-alpine';
export const POSTGRES_IMAGE = 'postgres:18-alpine';

export interface TestInfrastructure {
  redisUrl: string;
  databaseUrl: string;
  stop(): Promise<void>;
}

export async function startInfrastructure(): Promise<TestInfrastructure> {
  const [redis, postgres] = await Promise.all([
    new GenericContainer(REDIS_IMAGE)
      .withCommand([
        'redis-server',
        '--appendonly',
        'yes',
        '--maxmemory-policy',
        'noeviction',
      ])
      .withExposedPorts(6379)
      .withWaitStrategy(Wait.forLogMessage('Ready to accept connections'))
      .start(),
    new PostgreSqlContainer(POSTGRES_IMAGE).start(),
  ]);

  const redisUrl = `redis://${redis.getHost()}:${redis.getMappedPort(6379)}`;
  const databaseUrl = postgres.getConnectionUri();
  await migrate(databaseUrl);

  return {
    redisUrl,
    databaseUrl,
    async stop() {
      await Promise.all([redis.stop(), postgres.stop()]);
    },
  };
}

/** Uses servers that are already running. stop() leaves them running. */
export async function useExistingInfrastructure(
  redisUrl: string,
  databaseUrl: string,
): Promise<TestInfrastructure> {
  await migrate(databaseUrl);
  return { redisUrl, databaseUrl, stop: async () => undefined };
}

/** Existing servers when TEST_REDIS_URL and TEST_DATABASE_URL are set, containers otherwise. */
export async function provideInfrastructure(
  env: Record<string, string | undefined> = process.env,
): Promise<TestInfrastructure> {
  const redisUrl = env['TEST_REDIS_URL'];
  const databaseUrl = env['TEST_DATABASE_URL'];
  if (redisUrl && databaseUrl) {
    return useExistingInfrastructure(redisUrl, databaseUrl);
  }
  if (redisUrl || databaseUrl) {
    throw new Error(
      'Set both TEST_REDIS_URL and TEST_DATABASE_URL, or neither to use Testcontainers.',
    );
  }
  return startInfrastructure();
}

async function migrate(databaseUrl: string): Promise<void> {
  const database = createDatabase(databaseUrl);
  try {
    await runMigrations(database.db);
  } finally {
    await database.close();
  }
}
