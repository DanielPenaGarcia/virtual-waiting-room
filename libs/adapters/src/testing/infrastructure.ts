// Real Redis 8 and PostgreSQL 18 in throwaway containers, configured like
// docker-compose.yaml. Requires Docker.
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

  const database = createDatabase(databaseUrl);
  try {
    await runMigrations(database.db);
  } finally {
    await database.close();
  }

  return {
    redisUrl,
    databaseUrl,
    async stop() {
      await Promise.all([redis.stop(), postgres.stop()]);
    },
  };
}
