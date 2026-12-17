# Virtual Waiting Room: instructions for agents

Read `docs/` before changing code. The repository rules are in `docs/05-development-guidelines.md` and are mandatory. The most important ones:

- **Use `pnpm`, never `npm`, `yarn` or `npx`** (`pnpm exec` / `pnpm dlx`). Run tasks with `pnpm nx ...`.
- Everything in the repository is in English: code, comments, docs, commits and UI text.
- `libs/core` is a pure domain: no Express, React, Redis, BullMQ, PostgreSQL or I/O. Time comes from the `Clock` port.
- Redis 8 through `ioredis`; background work through BullMQ (see `docs/02-architecture.md`).
- Strict TypeScript, no `any`. External input is validated with Zod.
- Conventional Commits with the Linear issue ID: `feat(api): create room (PER-6)`.
- If a change contradicts `docs/`, update the document in the same change.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (`pnpm nx build`, `pnpm nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
