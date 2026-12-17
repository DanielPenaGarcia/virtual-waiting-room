// Vitest globalSetup for every `<project>:integration` run (see tools/vitest/project-config.mts).
// Provides Redis and PostgreSQL once per run, not once per test file (see infrastructure.ts). Tests read the URLs with:
//   import { inject } from 'vitest';
//   const databaseUrl = inject('databaseUrl');
import type { TestProject } from 'vitest/node';
import { provideInfrastructure } from './infrastructure.js';
import type {} from './provided-context.js';

export default async function setup(project: TestProject) {
  const infrastructure = await provideInfrastructure();
  project.provide('redisUrl', infrastructure.redisUrl);
  project.provide('databaseUrl', infrastructure.databaseUrl);
  return () => infrastructure.stop();
}
