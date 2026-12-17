import { describe, expect, inject, it } from 'vitest';
import type {} from './provided-context.js';

// Guards the Testcontainers setup itself: both URLs reach the tests.
describe('test infrastructure', () => {
  it('provides a Redis URL', () => {
    expect(inject('redisUrl')).toMatch(/^redis:\/\/.+:\d+$/);
  });

  it('provides a PostgreSQL URL', () => {
    expect(inject('databaseUrl')).toMatch(/^postgres(ql)?:\/\//);
  });
});
