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

| When                        | What runs                                                       |
| --------------------------- | --------------------------------------------------------------- |
| Every push and pull request | Lint, typecheck, unit, integration, API, frontend and coverage. |
| Pull request to `main`      | Also end-to-end with Playwright.                                |
| Manual                      | k6 load tests.                                                  |

## Conventions

- Arrange / Act / Assert structure.
- One test, one behavior. The name describes the expected behavior.
- Factories to create test rooms and tickets (`makeRoom`, `makeTicket`).
- No `sleep` in tests: time is controlled with the fake `Clock`.
- Every bug fix adds a test that reproduces it.
