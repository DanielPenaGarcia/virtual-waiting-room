# 2. Architecture

> Source: the "2. Arquitectura" document in the Linear project. If you change it here, update it there too.

## Overview

```
User ──► API (Express) ─► Redis 8 (queue state + BullMQ queues)
               │              ▲        │
               │   atomic Lua │        │ BullMQ jobs
               ▼              │        ▼
          PostgreSQL ◄── audit ─── Admitter (BullMQ workers)
       (rooms, history)                │
                                       ▼ Pub/Sub
Dashboard (React)   ◄── SSE ◄── Real-time gateway
```

## Components

| Component        | Responsibility                                                                     |
| ---------------- | ---------------------------------------------------------------------------------- |
| `apps/api`       | Public and admin REST API (Express 5 + TypeScript).                                |
| `apps/admitter`  | Node.js process with the BullMQ workers: admission cycle, ticket expiry and audit. |
| `apps/dashboard` | Real-time dashboard (React + Vite + Tailwind).                                     |
| `libs/core`      | Pure domain: Room, Ticket, admission policies and ports.                           |
| `libs/adapters`  | Implementations: Redis, BullMQ, PostgreSQL, JWT signing, Pub/Sub.                  |

In the MVP the real-time gateway lives inside `apps/api`. If it needs to scale, it moves to its own service.

## Ports & Adapters

The domain knows nothing about Redis, Postgres or Express. It depends only on ports:

- `QueueStore`: join the queue, admit, read a position.
- `RoomRepository`: save and load room configuration.
- `TokenSigner`: sign admission tokens.
- `EventPublisher`: publish queue events.
- `JobScheduler`: schedule background work (admission cycles, expiry sweeps, audit writes).
- `Clock`: get the current time (makes time testable).

Each port has a real adapter and an in-memory one for tests.

## Key decisions

**Express and React instead of NestJS and Angular.** The service is small. Lightweight frameworks keep the code simple and show that the architecture comes from the design, not the framework. Zod validates input and generates the OpenAPI schema.

**Manual dependency injection.** Adapters are created in a single composition root (`main.ts`) and passed to the use cases. No DI container.

**Redis 8 for queue state.** It is fast and supports atomic operations through Lua scripts. It is also the backend BullMQ requires. Every Redis connection uses `ioredis`, the client BullMQ is built on. PostgreSQL stores only configuration and history.

**BullMQ for background work, not for the waiting line.** The waiting line itself is a custom Redis structure (a `seq` counter and an `admittedUpTo` pointer per room), because users need their position in O(1) and admission must move one shared pointer atomically. BullMQ jobs cannot do either. BullMQ runs the work around the line (see [Background jobs](#background-jobs-bullmq)).

**O(1) position.** Each ticket gets a sequence number (`seq`). The room stores `admittedUpTo`. The position is `seq - admittedUpTo`. No need to scan or sort the queue.

**Atomic admission.** The admitter runs a Lua script that advances `admittedUpTo` and marks the admitted tickets in a single operation. That way two workers never admit the same user.

**SSE instead of WebSockets.** Data only flows from server to client. SSE is simpler, runs over plain HTTP and reconnects on its own.

**JWT with EdDSA and JWKS.** The client application verifies the token without calling the service on every request.

## Background jobs (BullMQ)

The admitter process runs one BullMQ worker per queue. The API only adds jobs; it never processes them.

| Queue         | Job              | Trigger                                                     | What it does                                                                                          |
| ------------- | ---------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `admission`   | `admit-room`     | Job scheduler, one per `active` room, every 1 s             | Runs the admission Lua script for that room and publishes `ticket.admitted`.                          |
| `maintenance` | `expire-tickets` | Job scheduler, one per `active` or `paused` room, every 5 s | Marks tickets without a heartbeat for `ticketTtlSeconds` as `expired` and publishes `ticket.expired`. |
| `audit`       | `record-event`   | Added on every ticket and room event                        | Writes the event to the PostgreSQL history table, outside the request path.                           |

Rules:

- Opening or resuming a room creates its `admit-room` scheduler (`upsertJobScheduler`); pausing or closing removes it. The `expire-tickets` scheduler lives while the room is `active` or `paused`, and is removed on close. Scheduler ids are derived from the room id, so a room never gets two of the same kind.
- BullMQ hands each job to one worker only. The Lua script is still the real guarantee: even if a job ran twice, `admittedUpTo` cannot move past the allowed amount.
- Jobs are idempotent and carry only ids (`roomId`), never full objects.
- Failed jobs retry with exponential backoff. The `audit` queue keeps failed jobs for inspection.
- The domain never imports BullMQ. It talks to the `JobScheduler` port; `libs/adapters` implements it with BullMQ.

## Persistence

- PostgreSQL is accessed through Drizzle ORM (`drizzle-orm` with the `pg` driver), only from `libs/adapters`.
- The schema lives in `libs/adapters/src/lib/postgres/schema.ts`: `rooms` (configuration) and `room_events` (append-only history written by the `audit` queue). Columns are `snake_case` in the database and `camelCase` in TypeScript.
- Migrations are SQL files generated by `drizzle-kit` into `libs/adapters/migrations/` and committed to git. Never edit an applied migration; generate a new one.

## Local infrastructure

`docker compose up` starts Redis 8, PostgreSQL, the API, the admitter and the dashboard.

Redis must run with `maxmemory-policy noeviction`. BullMQ requires it: with any eviction policy, Redis could silently delete jobs and queue keys under memory pressure.

## Observability (milestone 5)

- OpenTelemetry for traces.
- Prometheus and Grafana for metrics: queue size, admissions per minute and latency.
