import { existsSync } from 'node:fs';
import { z } from 'zod';

// z.url's `protocol` option rejects other schemes with a single, clear message.
const urlOf = (protocol: RegExp, expected: string) =>
  z.url({
    protocol,
    error: (issue) =>
      issue.input === undefined ? 'is required' : `must be a ${expected} URL`,
  });

const redisUrl = urlOf(/^rediss?$/, 'redis:// or rediss://');
const postgresUrl = urlOf(/^postgres(ql)?$/, 'postgres:// or postgresql://');

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  REDIS_URL: redisUrl,
  DATABASE_URL: postgresUrl,
});

export type Config = {
  nodeEnv: 'development' | 'test' | 'production';
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  apiPort: number;
  redisUrl: string;
  databaseUrl: string;
};

export class ConfigError extends Error {
  constructor(readonly issues: string[]) {
    super(
      `Invalid environment configuration:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`,
    );
    this.name = 'ConfigError';
  }
}

// Pure: takes the environment as input so tests can pass their own.
export function parseConfig(env: Record<string, string | undefined>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new ConfigError(
      result.error.issues.map(
        (issue) => `${issue.path.join('.')}: ${issue.message}`,
      ),
    );
  }
  const values = result.data;
  return {
    nodeEnv: values.NODE_ENV,
    logLevel: values.LOG_LEVEL,
    apiPort: values.API_PORT,
    redisUrl: values.REDIS_URL,
    databaseUrl: values.DATABASE_URL,
  };
}

// Reads .env from the working directory when present (local development).
// In containers and CI the variables come from the real environment.
export function loadConfig(): Config {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  return parseConfig(process.env);
}
