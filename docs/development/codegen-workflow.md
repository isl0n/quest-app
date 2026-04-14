# Code Generation Workflow — quest-app

**Last updated:** 2026-03-29  
**Scope:** Prisma codegen (backend) + GraphQL codegen (frontend)

---

## 1) Principles

1) **Generated code is read-only.** Never edit generated files manually.  
2) **Schema is the source of truth.**
   - DB schema → `prisma/schema.prisma`
   - GraphQL schema → API runtime schema (code-first)  
3) **Reproducibility:** prefer deterministic generation (pinned versions + schema snapshot in CI).  
4) **Incremental delivery:** codegen should be runnable locally with 1–2 commands.

---

## 2) Prisma codegen (API)

### 2.1 What is generated
From `prisma/schema.prisma` we generate:
- Prisma Client (`libs/api/data-access-prisma/src/generated/prisma`)
- GraphQL models/inputs via `prisma-nestjs-graphql` (`libs/api/data-access-prisma/src/generated/graphql`)

### 2.2 Commands (current repo scripts)
- `npm run prisma:generate`  
  Runs `api-data-access-prisma:prisma-generate` and generates Prisma Client + GraphQL types/inputs.
- `npm run prisma:migrate`  
  Runs migrations (dev).
- `npm run prisma:db-seed`  
  Seeds the DB (demo users/quests).

> Source of truth for these commands is `package.json` and Nx targets in `libs/api/data-access-prisma`.

---

## 3) GraphQL codegen (Web)

### 3.1 Goal
Generate typed Angular-friendly artifacts for GraphQL operations:
- operation result types
- variables types
- (optionally) apollo-angular services or typed document nodes

**Rule:** FE operations must be declared in `.graphql` documents and generated into TS.

### 3.2 Where documents live
Recommended:
- `libs/web/data-access-gql/src/lib/graphql/**/*.graphql`

See also:
- `docs/product/frontend-screens.md` (minimal operation list)

### 3.3 Where generated code lives
Recommended:
- `libs/web/data-access-gql/src/lib/generated/**`

### 3.4 Current codegen configuration
Current config file:
- `libs/web/data-access-gql/codegen.yml`

Current setup:
- schema source: `libs/web/data-access-gql/schema.graphql`
- documents: `libs/web/data-access-gql/src/lib/graphql/**/*.graphql`
- generated output: `libs/web/data-access-gql/src/lib/generated/`
- preset: GraphQL Codegen `client`
- `gqlTagName`: `gql`

The project contract remains: **generated types must be the only source of GraphQL typings**.

---

## 4) Schema strategy (ADR-0003)

### 4.1 Dev: introspection from running API
- Start API: `nx serve api`
- Codegen reads schema from: `http://localhost:3000/api/graphql`  
  (via Angular proxy you may also use `http://localhost:4200/api/graphql`, but direct API endpoint is simpler for codegen.)

Pros:
- fast iteration
- always matches the running server

Cons:
- requires API running

### 4.2 CI: schema snapshot (deterministic)
Commit a schema file, e.g.:
- `libs/web/data-access-gql/schema.graphql` *(current)*

Current command:
- `npm run gql:schema` (introspection from running API → updates `libs/web/data-access-gql/schema.graphql`)

CI runs codegen against the snapshot without starting the API.

How snapshot is produced currently:
1) **Introspection download**:
   - `web-data-access-gql:gql-schema` runs `tsx tools/graphql/snapshot-schema.ts --out libs/web/data-access-gql/schema.graphql`
   - by default the script introspects `http://localhost:3000/api/graphql`
2) **Optional override**:
   - the script also supports `--endpoint <url>` when a different API endpoint is needed

> Current implementation uses HTTP introspection from the running API. If CI later needs a fully offline schema export, that should be introduced as a separate DX change/ADR.

---

## 5) Nx targets (current DX)

The following targets are already attached to `web-data-access-gql`:

- `web-data-access-gql:gql-schema`  
  Generates/updates `libs/web/data-access-gql/schema.graphql`.
- `web-data-access-gql:gql-generate`  
  Runs GraphQL codegen (reads schema, reads `.graphql`, writes generated artifacts).

Convenience scripts:
- `npm run gql:schema`
- `npm run gql:generate`

Optional:
- `gql:check`  
  CI check that generated artifacts are up-to-date (fails if git diff exists).

`gql:check` is still optional and is not configured as a repo script/target at the moment.

---

## 6) When to run what

### 6.1 When Prisma schema changes
1) `npm run prisma:migrate`
2) `npm run prisma:generate`
3) (if GraphQL schema changed) update FE codegen:
   - `npm run gql:schema`
   - `npm run gql:generate`

### 6.2 When API GraphQL resolvers change (contract change)
1) Update `docs/architecture/api-contract.md` if operation names/semantics changed
2) Update schema snapshot (WS-DX):
   - `npm run gql:schema`
3) Regenerate FE types:
   - `npm run gql:generate`

---

## 7) Generated code policy (lint/format)
- Generated folders should be excluded from lint rules that enforce style, if needed.
- Generated folders should still be typechecked (so consumers are safe).
- Never commit build artifacts, but **do commit**:
  - Prisma migration files
  - schema snapshot (for CI determinism)
  - GraphQL operation documents
  - generated FE code (optional; if we decide to not commit generated FE code, CI must run generation before build)

Generated FE artifacts are committed in `libs/web/data-access-gql/src/lib/generated/**`.

Team rule:
- after any GraphQL contract change or `.graphql` operation change, run:
  - `npm run gql:schema`
  - `npm run gql:generate`
- commit together:
  - updated `libs/web/data-access-gql/schema.graphql`
  - updated `libs/web/data-access-gql/src/lib/generated/**`
