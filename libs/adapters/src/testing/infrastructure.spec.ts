import { describe, expect, it } from 'vitest';
import { provideInfrastructure } from './infrastructure.js';

describe('provideInfrastructure', () => {
  it('refuses a half-configured environment', async () => {
    await expect(
      provideInfrastructure({ TEST_REDIS_URL: 'redis://localhost:6379' }),
    ).rejects.toThrow(/Set both TEST_REDIS_URL and TEST_DATABASE_URL/);
  });
});
