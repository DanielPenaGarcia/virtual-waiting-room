import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

describe('GET /health', () => {
  it('returns 200 when PostgreSQL is up', async () => {
    const app = createApp({ isDatabaseUp: async () => true });

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'waiting-room',
      postgres: 'up',
    });
  });

  it('returns 503 when PostgreSQL is down', async () => {
    const app = createApp({ isDatabaseUp: async () => false });

    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'degraded',
      service: 'waiting-room',
      postgres: 'down',
    });
  });

  it('does not reveal the framework', async () => {
    const app = createApp({ isDatabaseUp: async () => true });

    const response = await request(app).get('/health');

    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('unknown routes', () => {
  it('return 404', async () => {
    const app = createApp({ isDatabaseUp: async () => true });

    const response = await request(app).get('/nope');

    expect(response.status).toBe(404);
  });
});
