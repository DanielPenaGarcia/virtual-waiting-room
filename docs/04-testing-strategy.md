# 4. Testing strategy

> Source: the "4. Estrategia de pruebas" document in the Linear project. If you change it here, update it there too.

## Goal

Prove the service is correct under load and concurrency, not just that it "works on my machine". The tests are part of the project's value as a portfolio piece.

## Tools

| Type                         | Tool                                    |
| ---------------------------- | --------------------------------------- |
| Unit and integration         | Vitest                                  |
| HTTP tests                   | Supertest                               |
| Real infrastructure in tests | Testcontainers (Redis 8 and PostgreSQL) |
| Frontend                     | Vitest + React Testing Library + MSW    |
| End-to-end                   | Playwright                              |
| Load                         | k6                                      |

## Running the tests

| Command                 | What it runs                                                          | Needs Docker |
| ----------------------- | --------------------------------------------------------------------- | ------------ |
| `pnpm test`             | Unit tests of every project (`nx run-many -t test`).                  | No           |
| `pnpm test:integration` | Integration tests against real Redis 8 and PostgreSQL 18.             | Yes          |
| `pnpm test:coverage`    | Unit and integration tests with coverage; fails below the thresholds. | Yes          |

For one project: `pnpm nx test api`, `pnpm nx test-integration adapters` or `pnpm nx test-coverage core`. Coverage reports (HTML and lcov) go to `coverage/<project path>/`.

## Writing tests

- **File names decide the level:** `*.spec.ts(x)` is a unit test, `*.int.spec.ts` is an integration test. Both live next to the code they test.
- **Shared configuration:** every project's `vitest.config.mts` calls `defineProjectConfig()` from `tools/vitest/project-config.mts`, which defines the `<project>:unit` and `<project>:integration` Vitest projects and the coverage thresholds.
- **Imports are explicit:** `import { describe, expect, it } from 'vitest'`. There are no globals.
- **Domain helpers** come from `@waiting-room/core/testing`: `FakeClock`, `makeRoom()`, `makeTicket()` and `resetFactories()`.
- **Real infrastructure:** integration runs start Redis 8 and PostgreSQL 18 once per run with Testcontainers (`@waiting-room/adapters/testing`) and apply the Drizzle migrations. Read the connection URLs with `inject('redisUrl')` and `inject('databaseUrl')`, after `import type {} from '@waiting-room/adapters/testing'` for the types. Projects without integration tests never start containers.
- **HTTP tests:** build the app with `createApp(dependencies)` from `apps/api/src/app.ts` and drive it with Supertest. No port is opened.
- **Dashboard tests** run in jsdom with React Testing Library and the jest-dom matchers (`toBeInTheDocument()`).
- **Coverage leaves out** composition roots (`src/main.ts`), barrel files (`index.ts`) and test helpers (`src/testing/`).

## Levels

### 1. Unit (domain)

- Live next to the code in `libs/core` (`*.spec.ts`).
- Use the in-memory adapters and a fake `Clock` to control time.
- Cover: room state transitions, position calculation, estimated wait time, ticket expiry and the rate-based admission policy.

### 2. Integration (adapters)

- Run against real Redis 8 and PostgreSQL with Testcontainers.
- Cover the Lua scripts, Pub/Sub, the BullMQ job schedulers and workers, and the repositories.
- The same test suite runs against the in-memory adapter and the real one, to guarantee both honor the same port.

### 3. API (HTTP)

- Supertest over the Express app with real adapters.
- Each endpoint tests the happy path, validation (`400`), not found (`404`) and invalid transition (`409`).
- Responses are validated against the OpenAPI schema (contract tests).

### 4. Concurrency

- Two admitter instances on the same room.
- Thousands of parallel `join` calls.
- Verifies that no ticket is admitted twice and no `seq` is lost.

### 5. Frontend

- React Testing Library for components and hooks.
- MSW mocks the REST API and a fake `EventSource` mocks the SSE stream.
- Tests loading, empty, error and reconnect states.

### 6. End-to-end

- Playwright with `docker compose` running.
- Main flow: create a room, open it, join the queue through the API, and watch the ticket appear and get admitted in the dashboard.

### 7. Load

- k6 with 10,000 users (see PER-18).
- Run manually; results are published in the README.

## Minimum coverage

- `libs/core`: 90%.
- Rest of the project: 80%.
- CI fails if coverage drops below these values.

## In CI

The workflow is `.github/workflows/ci.yml`. It runs on every pull request and on every push to `main`, and only for the projects a change affects (`nx affected`).

| Job                                           | What runs                                                                                                                                                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format, lint, typecheck, build and unit tests | `nx format:check`, then `nx affected -t lint typecheck build test`.                                                                                                                                                          |
| Integration tests and coverage                | `nx affected -t test-coverage` against Redis 8 and PostgreSQL 18 service containers. Fails below the coverage thresholds. Posts a coverage table to the job summary and uploads the HTML reports as the `coverage` artifact. |
| Pull request to `main` (PER-27)               | End-to-end tests with Playwright, once they exist.                                                                                                                                                                           |
| Manual (PER-18)                               | k6 load tests.                                                                                                                                                                                                               |

In CI, integration tests use the workflow's service containers instead of Testcontainers: the job sets `TEST_REDIS_URL` and `TEST_DATABASE_URL`, and the test setup uses existing servers whenever both are set. The same works locally against Docker Compose:

```sh
docker compose up -d --wait
TEST_REDIS_URL=redis://localhost:6379 \
TEST_DATABASE_URL=postgres://waiting_room:waiting_room@localhost:5432/waiting_room \
pnpm test:integration
```

## Conventions

- Arrange / Act / Assert structure.
- One test, one behavior. The name describes the expected behavior.
- Factories to create test rooms and tickets (`makeRoom`, `makeTicket`).
- No `sleep` in tests: time is controlled with the fake `Clock`.
- Every bug fix adds a test that reproduces it.
