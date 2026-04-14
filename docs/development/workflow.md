# Development Workflow — quest-app

**Last updated:** 2026-04-12

This document describes the **day-to-day** workflow for local development and CI-friendly habits.

Related:
- Codegen: `docs/development/codegen-workflow.md`
- Plan: `docs/development/development-plan.md`

---

## 1) Prerequisites (recommended baseline)

- Node.js: `^24.0.0` (фиксируется через `package.json#engines`, дефолт — `.nvmrc` = `24`)
- Docker Desktop (or Docker Engine) for Postgres
- npm (repo uses `package-lock.json`)

---

## 2) Local development

### 2.1 Start infrastructure
```bash
npm run docker:up
```

Полезные docker-команды:
```bash
npm run docker:logs
npm run docker:down
npm run docker:recreate
npm run docker:clean
```

### 2.2 Run Prisma migrations + generate client + seed (first time)
```bash
npm run prisma:migrate
npm run prisma:generate
npm run prisma:db-seed
```

### 2.3 Start API
```bash
npm run api:serve
```

API endpoints (dev):
- GraphQL: `http://localhost:3000/api/graphql`
- Health: `http://localhost:3000/api/health`

### 2.4 Start Web
```bash
npm run web:serve
```

Web uses proxy:
- `/api/*` → `http://localhost:3000`

### 2.5 Start API and Web together
```bash
npm run start
```

---

## 3) Database reset for a clean seed run

Если нужен полностью чистый state локальной БД через существующие команды репозитория:

```bash
npm run docker:clean
npm run docker:up
npm run prisma:migrate
npm run prisma:generate
npm run prisma:db-seed
```

> `docker:clean` удаляет volume Postgres. Используй команду только когда действительно нужен полный сброс локальных данных.

Если нужен именно Prisma reset без пересоздания docker volume, отдельного npm-скрипта в `package.json` сейчас нет. В этом случае запускай Prisma CLI напрямую:

```bash
npx prisma migrate reset --force --skip-generate --skip-seed --config=prisma/prisma.config.ts
npm run prisma:generate
npm run prisma:db-seed
```

---

## 4) Code generation

When you change backend schema/contract, regenerate code.

### 4.1 Backend (Prisma)
```bash
npm run prisma:generate
```

### 4.2 Frontend (GraphQL schema snapshot + codegen)
```bash
npm run gql:schema
npm run gql:generate
```

---

## 5) Quality checks

### 5.1 Lint
```bash
npm run lint
npm run lint:api
npm run lint:web
npm run lint:e2e
```

### 5.2 Tests
```bash
npm run test
npm run test:coverage
npm run test:unit
npm run test:coverage:unit
npm run test:coverage:api
npm run test:coverage:e2e
npm run test:coverage:web
npm run test:unit:api
npm run test:unit:api:app
npm run test:unit:web
npm run test:unit:web:app
npm run test:e2e
npm run test:e2e:api
npm run test:e2e:web
npm run ci:lint
npm run ci:test:unit
npm run ci:test:coverage
npm run ci:test:e2e
npm run ci:test:e2e:api
npm run ci:test:e2e:web
```

Testing roles:
- `npm test` is the short workspace alias for `npm run test:unit`, so it runs the combined frontend + backend unit baseline and excludes real e2e execution.
- `npm run test:unit:web:app` is the frontend app-only unit/component entry point for `apps/web` and runs on `Vitest`.
- `npm run test:unit:web` runs all frontend unit/store/component tests across `apps/web` and `libs/web/**`.
- `npm run test:unit:api:app` is the backend app-only unit/integration entry point for `apps/api` and runs on `Jest`.
- `npm run test:unit:api` runs all backend unit/integration test targets across `apps/api`, `libs/api/**`, and `libs/shared/env`.
- `npm run test:coverage:api` runs the same backend/shared unit baseline with coverage reports enabled.
- `npm run test:unit` runs the combined frontend + backend unit baseline and excludes e2e projects.
- `npm run test:coverage:unit` runs the same combined unit baseline with coverage reports enabled.
- `npm run test:coverage:web` runs the same frontend unit baseline through the Nx Angular test executor with coverage enabled, so the report uses the same runner assumptions as the normal green FE test path.
- `npm run test:coverage:e2e` runs the Jest-based API e2e suite (`api-e2e:e2e`) with in-process Nest bootstrap, so the report now measures backend source files instead of only the e2e harness.
- `npm run test:coverage` combines unit coverage and this API e2e coverage into one workspace baseline run.
- `npm run test:e2e` runs the real API + browser end-to-end suite.
- `npm run test:e2e:api` runs backend API e2e.
- `npm run test:e2e:web` runs frontend browser journeys on `Playwright`.
- local `npm run test:e2e:api` and `npm run test:coverage` assume Postgres is already reachable on the configured `DATABASE_URL` and that migrations + seed were applied beforehand; unlike CI, these commands do not bootstrap the database for you, but they no longer require a separate `api:serve` process.
- `npm run ci:lint` is the pipeline alias for the workspace lint baseline.
- `npm run ci:test:unit` is the pipeline alias for the combined frontend + backend unit baseline.
- `npm run ci:test:coverage` is the pipeline alias for the current workspace coverage baseline.
- `npm run ci:test:e2e:api` is the pipeline alias for API end-to-end validation.
- `npm run ci:test:e2e:web` is the pipeline alias for browser end-to-end validation.
- `npm run ci:test:e2e` is the pipeline alias for running both e2e suites in sequence.
- Backend test targets remain `Jest`-based.
- Repeated `lint:*`, `test:unit:*`, and `test:coverage:*` project lists are centralized in `tools/scripts/nx-group-runner.cjs`, so adding a new lib to the API or Web baseline now requires changing one group definition instead of several scripts.
- `npm run lint:api` runs lint across `apps/api`, `libs/api/**`, and `libs/shared/env`.
- `npm run lint:web` runs lint across `apps/web` and `libs/web/**`.
- `npm run lint:e2e` runs lint for `apps/api-e2e` and `apps/web-e2e`.
- VS Code frontend Test Explorer should use the workspace root `vitest.config.ts`; it now includes the Angular JIT transform needed for `input()` / `input.required()` components when tests are launched directly by the Vitest extension instead of through `nx test`.

Optional smoke:
```bash
npx nx run-many --target=build --all
```

### 5.3 Recommended CI matrix

Use separate jobs instead of a single catch-all test step:

- `lint` → `npm run ci:lint`
- `unit` → `npm run ci:test:unit`
- `coverage` → `npm run ci:test:coverage`
- `api-e2e` → `npm run ci:test:e2e:api`
- `web-e2e` → `npm run ci:test:e2e:web`

Repository baseline:

- the initial GitHub Actions workflow now lives in `.github/workflows/ci.yml`
- the shared Postgres-backed reusable workflow for `coverage` and `api-e2e` now lives in `.github/workflows/postgres-ci-job.yml`
- the shared Node.js + `npm ci` bootstrap for workflow jobs now lives in `.github/actions/setup-node-npm/action.yml`
- CI runtime env for Postgres-backed jobs is centralized in `.github/workflows/postgres-ci-job.yml`; the top-level `ci.yml` keeps only orchestration and non-database jobs
- the `unit` job in `.github/workflows/ci.yml` now also exports the minimal API runtime env (`NODE_ENV`, `DATABASE_URL`, JWT and API settings), because the backend unit baseline imports `@quest-app/shared-env` even when it does not need a live Postgres service
- it uses the same `ci:*` entrypoints from `package.json`, so local reproduction and pipeline execution stay aligned
- pull requests run the fast gate (`lint`, `unit`, `api-e2e`)
- `push` to `main`, `workflow_dispatch`, and nightly schedule additionally run `coverage` and `web-e2e`
- expensive jobs (`coverage`, `web-e2e`) now start only after a green fast gate through `needs: [lint, unit, api-e2e]`

Recommended gate policy:

- Pull requests: require `lint`, `unit`, and `api-e2e`
- Protected branch / merge queue / nightly: add `web-e2e`
- Coverage publication: run `coverage` as a dedicated job so the report semantics stay stable and separate from browser validation
- `web-e2e` uploads Playwright artifacts on failure to speed up CI triage

Why this split:

- `lint` and `unit` are the fastest broad-signal checks
- `api-e2e` validates backend contract flows without the full browser cost
- `web-e2e` is the slowest and most environment-sensitive suite, so it is best isolated
- `coverage` should stay a reporting-oriented job, not the only signal for end-to-end confidence

### 5.4 Branch protection checklist

Recommended required checks for `main`:

- `lint`
- `unit`
- `api-e2e`

Recommended non-required but monitored checks:

- `coverage`
- `web-e2e`

Operational note:

- keep `web-e2e` visible in merge queue or nightly runs even if it is not a per-PR required check, so browser regressions still surface early without turning every PR into the slow path

---

## 6) Branching strategy

- `main` → stable
- `feature/*` → features
- `fix/*` → bugfixes
