# Virtual Waiting Room

[![CI](https://github.com/DanielPenaGarcia/virtual-waiting-room/actions/workflows/ci.yml/badge.svg)](https://github.com/DanielPenaGarcia/virtual-waiting-room/actions/workflows/ci.yml)

A reusable virtual waiting room service: an Express API puts users in a fair queue and admits them at a controlled rate, and a React dashboard shows the queue in real time.

> Full README in PER-20. Until then, the documentation lives in [`docs/`](./docs/README.md).

## Requirements

- Node.js 22 (`nvm use`)
- pnpm through Corepack: `corepack enable`
- Docker and Docker Compose

> **Use pnpm, not npm or yarn.** `npm install` fails on purpose. See [Development guidelines](./docs/05-development-guidelines.md).

## Getting started

```sh
corepack enable
pnpm install
cp .env.example .env
docker compose up -d --wait        # Redis 8 and PostgreSQL 18
pnpm nx run adapters:db-migrate    # apply database migrations
pnpm nx serve api         # http://localhost:3333/health
pnpm nx serve dashboard   # http://localhost:4200
pnpm nx serve admitter
```

## Tasks

```sh
pnpm nx run-many -t lint typecheck build
pnpm test                 # unit tests
pnpm test:integration     # needs Docker
pnpm test:coverage        # needs Docker; fails below the thresholds
pnpm nx graph
pnpm nx run adapters:db-generate --name=<change>   # new migration after editing the schema
pnpm nx run adapters:db-studio                     # browse the database
```

## Structure

| Project          | Description                                  |
| ---------------- | -------------------------------------------- |
| `apps/api`       | REST API (Express 5).                        |
| `apps/admitter`  | BullMQ workers: admission, expiry and audit. |
| `apps/dashboard` | Dashboard (React + Vite + Tailwind).         |
| `libs/core`      | Pure domain and ports.                       |
| `libs/adapters`  | Adapters: Redis, BullMQ, PostgreSQL, JWT.    |
