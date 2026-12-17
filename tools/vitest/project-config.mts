// Shared Vitest setup for every Nx project. See docs/04-testing-strategy.md.
//
// Each project has two Vitest projects:
//   <name>:unit         *.spec.ts(x)      fast, no Docker
//   <name>:integration  *.int.spec.ts     real Redis 8 and PostgreSQL via Testcontainers
//
// Nx targets (declared in nx.json targetDefaults):
//   test              -> unit only
//   test-integration  -> integration only
//   test-coverage     -> both, with coverage thresholds
import { join } from 'node:path';
import type { PluginOption } from 'vite';
import { defineConfig } from 'vitest/config';

const workspaceRoot = join(import.meta.dirname, '..', '..');

export interface ProjectTestOptions {
  /** The project's directory: pass import.meta.dirname. */
  dirname: string;
  /** The Nx project name. */
  name: string;
  environment?: 'node' | 'jsdom';
  /** Minimum % for lines, functions, branches and statements. */
  coverageThreshold?: number;
  setupFiles?: string[];
  plugins?: PluginOption[];
}

const unitInclude = ['src/**/*.spec.{ts,tsx}'];
const integrationInclude = ['src/**/*.int.spec.{ts,tsx}'];

export function defineProjectConfig({
  dirname,
  name,
  environment = 'node',
  coverageThreshold = 80,
  setupFiles = [],
  plugins = [],
}: ProjectTestOptions) {
  const projectPath = dirname.slice(workspaceRoot.length + 1);

  return defineConfig({
    root: dirname,
    cacheDir: join(workspaceRoot, 'node_modules/.vite', projectPath),
    plugins,
    test: {
      environment,
      setupFiles,
      watch: false,
      passWithNoTests: true,
      // No sleep() in tests: time is controlled with FakeClock. Mocks reset between tests.
      restoreMocks: true,
      unstubEnvs: true,
      coverage: {
        provider: 'v8',
        reportsDirectory: join(workspaceRoot, 'coverage', projectPath),
        reporter: ['text', 'html', 'lcov', 'json-summary'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/**/*.spec.{ts,tsx}',
          'src/**/*.d.ts',
          // Composition roots only wire adapters together; end-to-end tests cover them.
          'src/main.{ts,tsx}',
          // Barrel files and test-only helpers (they are not production code).
          'src/**/index.ts',
          'src/testing/**',
          'src/test-setup.ts',
        ],
        thresholds: {
          lines: coverageThreshold,
          functions: coverageThreshold,
          branches: coverageThreshold,
          statements: coverageThreshold,
        },
      },
      projects: [
        {
          extends: true,
          test: {
            name: `${name}:unit`,
            include: unitInclude,
            exclude: integrationInclude,
          },
        },
        {
          extends: true,
          test: {
            name: `${name}:integration`,
            include: integrationInclude,
            // Starts Redis 8 and PostgreSQL once for the whole run.
            globalSetup: [
              join(workspaceRoot, 'libs/adapters/src/testing/global-setup.ts'),
            ],
            testTimeout: 30_000,
            hookTimeout: 120_000,
          },
        },
      ],
    },
  });
}
