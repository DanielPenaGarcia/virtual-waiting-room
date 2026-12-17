import nx from '@nx/eslint-plugin';

const eslintConfig = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      '**/out-tsc',
      '**/vite.config.*.timestamp*',
      '**/vitest.config.*.timestamp*',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          // Dependency rules: see docs/05-development-guidelines.md
          depConstraints: [
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: ['type:core', 'type:adapters'],
            },
            {
              sourceTag: 'type:adapters',
              onlyDependOnLibsWithTags: ['type:core'],
            },
            {
              // The domain is pure TypeScript: no frameworks, no infrastructure.
              sourceTag: 'type:core',
              onlyDependOnLibsWithTags: [],
              bannedExternalImports: [
                'express',
                'react',
                'react-dom',
                'ioredis',
                'redis',
                'bullmq',
                'pg',
                'postgres',
                '@prisma/*',
                'drizzle-orm',
                'typeorm',
                'jose',
                'jsonwebtoken',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    // Override or add rules here
    rules: {},
  },
];

export default eslintConfig;
