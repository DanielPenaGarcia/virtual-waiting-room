# 5. Development guidelines

Rules that all code in this repository must follow. If a rule changes, change it here first.

## Package manager: pnpm

- **Use `pnpm`, never `npm` or `yarn`.** Install: `pnpm install`. Add a dependency: `pnpm add <pkg>` (for one project, `pnpm add <pkg> --filter <project>`). Run binaries with `pnpm exec` or `pnpm dlx`, not `npx`.
- The version is pinned in the `packageManager` field of `package.json` and enabled with `corepack enable`.
- Only `pnpm-lock.yaml` exists. `package-lock.json` and `yarn.lock` are in `.gitignore`.
- `npm install` and `yarn` fail on purpose: the `preinstall` script runs `tools/only-pnpm.mjs`, which stops the install if the package manager is not pnpm.
- Packages with install scripts are approved explicitly under `allowBuilds` in `pnpm-workspace.yaml`.
- CI installs with `pnpm install --frozen-lockfile`.

## Environment

- Node.js 22 LTS (pinned in `.nvmrc` and `engines`).
- `testcontainers` is pinned to 11.x: version 12 needs Node 22.19 or later. After moving everyone to a newer Node 22 (`nvm install 22`), it can be upgraded.
- Docker and Docker Compose for local infrastructure (`docker compose up -d --wait`).

## Configuration

- Every setting comes from environment variables, listed in `.env.example`. Copy it to `.env` for local development; `.env` is never committed.
- Each app validates its variables with Zod when it starts (`apps/api/src/config.ts`) and exits with a list of problems if any are missing or invalid. Code reads the typed config object, never `process.env` directly.
- A new variable goes into the Zod schema and `.env.example` in the same change.

## Database

- Drizzle ORM and `drizzle-kit`. Schema changes: edit `schema.ts`, run `pnpm nx run adapters:db-generate --name=<change>`, review the SQL and commit it.
- Runtime npm dependencies used by an app go in the root `package.json` too (like `express` and `pg`). Nx only keeps packages from the root `node_modules` out of the server bundle.

## Nx

- Every task runs through Nx: `pnpm nx <target> <project>` or `pnpm nx run-many -t <target>`.
- New projects are created with Nx generators, not by hand.
- Each project has `type:*` and `scope:*` tags. The `@nx/enforce-module-boundaries` rule enforces them:

| Tag             | May depend on                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `type:app`      | `type:core`, `type:adapters`                                                                                              |
| `type:adapters` | `type:core`                                                                                                               |
| `type:core`     | Nothing in the monorepo, no frameworks (Express, React) and no infrastructure libraries (Redis, BullMQ, PostgreSQL, JWT). |

The list of imports banned in `libs/core` lives in `eslint.config.mjs` (`bannedExternalImports`). When you add an infrastructure library, add it there too.

## TypeScript

- Strict mode (`strict: true`) plus `noUncheckedIndexedAccess` and `noImplicitOverride`.
- No explicit `any`. If you really need it, use `unknown` and validate with Zod.
- ES modules across the repository.
- External input (HTTP, environment variables, Redis messages, BullMQ job data) is validated with Zod at the boundary.

## Architecture

- Ports & Adapters, see [Architecture](./02-architecture.md).
- `libs/core` is pure TypeScript: no I/O, no `Date.now()` (use the `Clock` port), no direct `Math.random()`.
- Manual dependency injection in each app's `main.ts`. No DI containers.
- Redis access goes through `ioredis` only (the client BullMQ uses). Don't add `redis` (node-redis) or another client.
- Background work goes through BullMQ queues, never `setInterval` or ad-hoc timers.

## Language

- Everything in the repository is in English: code, comments, docs, commit messages, log messages and UI text.
- Linear issues may stay in Spanish.

## Code style

- ESLint and Prettier. CI fails on any lint or formatting error.
- Files in `kebab-case`. Types and classes in `PascalCase`. Functions and variables in `camelCase`.

## Tests

- See [Testing strategy](./04-testing-strategy.md).
- Every new feature ships with its tests in the same pull request.

## Git workflow

- Every change starts from a Linear issue (`PER-<n>`).
- Branch: the one Linear generates for the issue (for example `dapgpena/per-2-configurar-monorepo-nx-con-api-express-y`).
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `ci:`. Include the issue ID: `feat(api): create room (PER-6)`.
- Nothing reaches `main` without a pull request with green CI.
- Never commit secrets. Configuration goes in `.env` (ignored by git) and is documented in `.env.example`.

## Documentation

- Architecture decisions live in `docs/`. If a change contradicts these documents, update the document in the same pull request.
- Documents 1 to 4 mirror the ones in Linear: keep both in sync.
