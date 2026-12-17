import { defineProjectConfig } from '../../tools/vitest/project-config.mts';

// The domain is held to a higher bar than the rest (docs/04-testing-strategy.md).
export default defineProjectConfig({
  dirname: import.meta.dirname,
  name: 'core',
  coverageThreshold: 90,
});
