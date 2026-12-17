# Virtual Waiting Room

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
pnpm nx serve api         # http://localhost:3333/health
pnpm nx serve dashboard   # http://localhost:4200
pnpm nx serve admitter
```

## Tasks

```sh
pnpm nx run-many -t lint typecheck build
pnpm nx graph
```

## Structure

| Project          | Description                                  |
| ---------------- | -------------------------------------------- |
| `apps/api`       | REST API (Express 5).                        |
| `apps/admitter`  | BullMQ workers: admission, expiry and audit. |
| `apps/dashboard` | Dashboard (React + Vite + Tailwind).         |
| `libs/core`      | Pure domain and ports.                       |
| `libs/adapters`  | Adapters: Redis, BullMQ, PostgreSQL, JWT.    |
