# 2. Architecture

> Source: the "2. Arquitectura" document in the Linear project. If you change it here, update it there too.

## Overview

```
User ──► API (Express) ─► Valkey (queue state)
               │                 ▲
               │                 │ atomic Lua scripts
               ▼                 │
          PostgreSQL        Admitter (worker)
       (rooms, audit)            │
                                 ▼ Pub/Sub
Dashboard (React)   ◄── SSE ◄── Real-time gateway
```

## Components

| Component        | Responsibility                                                             |
| ---------------- | -------------------------------------------------------------------------- |
| `apps/api`       | Public and admin REST API (Express 5 + TypeScript).                        |
| `apps/admitter`  | Node.js worker running the admission loop: decides who gets in each cycle. |
| `apps/dashboard` | Real-time dashboard (React + Vite + Tailwind).                             |
| `libs/core`      | Pure domain: Room, Ticket, admission policies and ports.                   |
| `libs/adapters`  | Implementations: Valkey, PostgreSQL, JWT signing, Pub/Sub.                 |

In the MVP the real-time gateway lives inside `apps/api`. If it needs to scale, it moves to its own service.

## Ports & Adapters

The domain knows nothing about Redis, Postgres or Express. It depends only on ports:

- `QueueStore`: join the queue, admit, read a position.
- `RoomRepository`: save and load room configuration.
- `TokenSigner`: sign admission tokens.
- `EventPublisher`: publish queue events.
- `Clock`: get the current time (makes time testable).

Each port has a real adapter and an in-memory one for tests.

## Key decisions

**Express and React instead of NestJS and Angular.** The service is small. Lightweight frameworks keep the code simple and show that the architecture comes from the design, not the framework. Zod validates input and generates the OpenAPI schema.

**Manual dependency injection.** Adapters are created in a single composition root (`main.ts`) and passed to the use cases. No DI container.

**Valkey for queue state.** It is fast and supports atomic operations through Lua scripts. Valkey is the open-source fork of Redis and speaks the same protocol, so Redis clients work with it. PostgreSQL stores only configuration and history.

**O(1) position.** Each ticket gets a sequence number (`seq`). The room stores `admittedUpTo`. The position is `seq - admittedUpTo`. No need to scan or sort the queue.

**Atomic admission.** The admitter runs a Lua script that advances `admittedUpTo` and marks the admitted tickets in a single operation. That way two workers never admit the same user.

**SSE instead of WebSockets.** Data only flows from server to client. SSE is simpler, runs over plain HTTP and reconnects on its own.

**JWT with EdDSA and JWKS.** The client application verifies the token without calling the service on every request.

## Local infrastructure

`docker compose up` starts Valkey, PostgreSQL, the API, the admitter and the dashboard.

## Observability (milestone 5)

- OpenTelemetry for traces.
- Prometheus and Grafana for metrics: queue size, admissions per minute and latency.
