import { createDatabase } from '@waiting-room/adapters';
import type {} from '@waiting-room/adapters/testing';
import request from 'supertest';
import { afterAll, describe, expect, inject, it } from 'vitest';
import { createApp } from './app';

// The same app as production, wired to a real PostgreSQL from Testcontainers.
describe('GET /health with real PostgreSQL', () => {
  const database = createDatabase(inject('databaseUrl'));
  const app = createApp({ isDatabaseUp: () => database.ping() });

  afterAll(() => database.close());

  it('reports PostgreSQL as up', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.postgres).toBe('up');
  });
});
