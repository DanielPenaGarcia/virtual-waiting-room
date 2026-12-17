// Test helpers, imported as '@waiting-room/adapters/testing'. Never import this from production code.
export {
  POSTGRES_IMAGE,
  REDIS_IMAGE,
  startInfrastructure,
  type TestInfrastructure,
} from './infrastructure.js';
export type { IntegrationContextKey } from './provided-context.js';
