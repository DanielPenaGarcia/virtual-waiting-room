// Types for the values global-setup.ts provides to integration tests.
// A test file gets them with: import type {} from '@waiting-room/adapters/testing';
// (inside libs/adapters: import type {} from '<relative path>/testing/provided-context.js';)
declare module 'vitest' {
  export interface ProvidedContext {
    redisUrl: string;
    databaseUrl: string;
  }
}

export type IntegrationContextKey = 'redisUrl' | 'databaseUrl';
