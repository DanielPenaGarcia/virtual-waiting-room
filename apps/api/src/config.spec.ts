import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigError, loadConfig, parseConfig } from './config';

const validEnv = {
  REDIS_URL: 'redis://localhost:6379',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/db',
};

function issuesOf(env: Record<string, string | undefined>): string[] {
  try {
    parseConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error.issues;
    throw error;
  }
  throw new Error('expected parseConfig to throw');
}

describe('parseConfig', () => {
  it('applies defaults for optional variables', () => {
    const config = parseConfig(validEnv);

    expect(config).toEqual({
      nodeEnv: 'development',
      logLevel: 'info',
      apiPort: 3333,
      redisUrl: 'redis://localhost:6379',
      databaseUrl: 'postgres://user:pass@localhost:5432/db',
    });
  });

  it('reads every variable', () => {
    const config = parseConfig({
      ...validEnv,
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
      API_PORT: '8080',
      REDIS_URL: 'rediss://cache.example.com:6380',
      DATABASE_URL: 'postgresql://user:pass@db.example.com/prod',
    });

    expect(config).toMatchObject({
      nodeEnv: 'production',
      logLevel: 'warn',
      apiPort: 8080,
      redisUrl: 'rediss://cache.example.com:6380',
      databaseUrl: 'postgresql://user:pass@db.example.com/prod',
    });
  });

  it('reports missing URLs as required', () => {
    expect(issuesOf({})).toEqual([
      'REDIS_URL: is required',
      'DATABASE_URL: is required',
    ]);
  });

  it('rejects URLs with the wrong protocol', () => {
    const issues = issuesOf({
      REDIS_URL: 'http://localhost',
      DATABASE_URL: 'mysql://localhost/db',
    });

    expect(issues).toEqual([
      'REDIS_URL: must be a redis:// or rediss:// URL',
      'DATABASE_URL: must be a postgres:// or postgresql:// URL',
    ]);
  });

  it.each(['0', '65536', '3.5', 'abc'])('rejects API_PORT=%s', (port) => {
    const issues = issuesOf({ ...validEnv, API_PORT: port });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/^API_PORT: /);
  });

  it('rejects an unknown NODE_ENV', () => {
    const issues = issuesOf({ ...validEnv, NODE_ENV: 'staging' });

    expect(issues[0]).toMatch(/^NODE_ENV: /);
  });

  it('lists every problem in the error message', () => {
    expect(() => parseConfig({ API_PORT: '0' })).toThrow(
      /Invalid environment configuration:\n {2}- API_PORT: .+\n {2}- REDIS_URL: is required\n {2}- DATABASE_URL: is required/,
    );
  });
});

describe('loadConfig', () => {
  const originalCwd = process.cwd();

  beforeEach(() => {
    vi.stubEnv('REDIS_URL', undefined);
    vi.stubEnv('DATABASE_URL', undefined);
    vi.stubEnv('API_PORT', undefined);
  });

  afterEach(() => process.chdir(originalCwd));

  it('reads the real environment', () => {
    vi.stubEnv('REDIS_URL', validEnv.REDIS_URL);
    vi.stubEnv('DATABASE_URL', validEnv.DATABASE_URL);
    process.chdir(mkdtempSync(join(tmpdir(), 'config-no-env-')));

    expect(loadConfig().redisUrl).toBe(validEnv.REDIS_URL);
  });

  it('loads .env from the working directory when present', () => {
    const dir = mkdtempSync(join(tmpdir(), 'config-env-'));
    writeFileSync(
      join(dir, '.env'),
      'REDIS_URL=redis://from-file:6379\nDATABASE_URL=postgres://u:p@from-file/db\nAPI_PORT=4000\n',
    );
    process.chdir(dir);

    const config = loadConfig();

    expect(config).toMatchObject({
      redisUrl: 'redis://from-file:6379',
      apiPort: 4000,
    });
  });
});
