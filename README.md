# quest-app

Монорепозиторий на Nx для приложения создания и прохождения линейных квестов.

## Stack

- Nx 22
- Backend: NestJS + GraphQL + Prisma + Postgres
- Frontend: Angular + Angular Material + Tailwind + Apollo Client + GraphQL Codegen + NgRx Signals
- Auth: JWT + Passport, роли `USER` и `ADMIN`
- Local infra: Docker Compose + Postgres 17 + Prisma Studio

## Structure

### Apps

- `apps/api` — NestJS GraphQL API
- `apps/web` — Angular SPA
- `apps/api-e2e` — API end-to-end tests на Jest
- `apps/web-e2e` — browser end-to-end tests на Playwright

### Libraries

- `libs/shared/env` — Zod-валидация env
- `libs/api/feature-config` — конфигурация backend-приложения
- `libs/api/data-access-prisma` — Prisma client, generate, seed, studio
- `libs/api/feature-auth` — login, JWT, guards, throttling
- `libs/api/feature-quests` — квесты, импорт, прохождение
- `libs/api/feature-results` — результаты и архив
- `libs/api/feature-users` — admin-user management
- `libs/api/util-authz` — decorators и guards авторизации
- `libs/web/data-access-auth` — frontend auth state
- `libs/web/data-access-gql` — Apollo и generated GraphQL artifacts
- `libs/web/feature-auth` — login, profile, password change
- `libs/web/feature-quests` — каталог квестов, карточка, прохождение, редактор
- `libs/web/feature-admin` — users, archive, admin flows
- `libs/web/ui` — общие UI-компоненты
- `libs/web/util-auth` — token storage, redirects, guards

## Workspace rules

В репозитории включены Nx module boundaries:

- `scope:web` не импортирует `scope:api`
- `scope:shared` не зависит от `scope:web` и `scope:api`
- `type:feature` по умолчанию не импортирует другие `type:feature`
- `type:data-access` не зависит от `type:feature`

## Main docs

- Development workflow: [docs/development/workflow.md](./docs/development/workflow.md)
- Testing strategy: [docs/development/testing-strategy.md](./docs/development/testing-strategy.md)
- Development plan: [docs/development/development-plan.md](./docs/development/development-plan.md)
- Architecture overview: [docs/architecture/SAD.md](./docs/architecture/SAD.md)
- Product flows: [docs/product/user-flows.md](./docs/product/user-flows.md)

## Quickstart

Примеры ниже ориентированы на `PowerShell`, но сами `npm run ...` команды одинаково подходят для PowerShell, `bash` и `zsh`.

### 1. Prepare env

Скопируй шаблон:

PowerShell:

```powershell
Copy-Item .env.example .env
```

bash / zsh:

```bash
cp .env.example .env
```

Обнови минимум `JWT_SECRET`.

### 2. Install dependencies

```bash
npm install
```

### 3. Start local infrastructure

```bash
npm run docker:up
```

Поднимаются:

- Postgres: `localhost:5432`
- Prisma Studio: `http://localhost:5555`

### 4. Prepare database

```bash
npm run prisma:migrate
npm run prisma:generate
npm run prisma:db-seed
```

### 5. Run applications

API:

```bash
npm run api:serve
```

Web:

```bash
npm run web:serve
```

Оба приложения:

```bash
npm run start
```

Локальные URL:

- API GraphQL: `http://localhost:3000/api/graphql`
- API health: `http://localhost:3000/api/health`
- Web: `http://localhost:4200`

## Docker workflow

Первый запуск или пересборка контейнеров:

```bash
npm run docker:build
npm run docker:up
```

Полезные команды:

- `npm run docker:up` — поднять Postgres и Prisma Studio
- `npm run docker:down` — остановить сервисы
- `npm run docker:logs` — смотреть логи
- `npm run docker:config` — проверить итоговый compose config
- `npm run docker:recreate` — пересоздать сервисы
- `npm run docker:clean` — удалить volume и полностью сбросить локальную БД

Примечание:

- compose запускается через `--env-file ./.env`, потому что файл лежит в `docker/`, а на Windows env из корня подхватывается не всегда одинаково
- Prisma Studio вынесена в контейнер, чтобы избежать конфликтов native modules между Windows и Linux

## Prisma workflow

Prisma config: `prisma/prisma.config.ts`

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:db-seed
npm run prisma:prisma-studio
```

Если нужен полный чистый цикл локально:

```bash
npm run docker:clean
npm run docker:up
npm run prisma:migrate
npm run prisma:generate
npm run prisma:db-seed
```

## Demo accounts

- `ADMIN`: `admin@quest.app` / `admin123`
- `USER`: `user@quest.app` / `user123`

## Quality checks

Часто используемые команды:

```bash
npm run lint
npm test
npm run test:unit
npm run test:coverage
npm run test:e2e
```

Более узкие entrypoint-ы:

- `npm run lint:api`
- `npm run lint:web`
- `npm run lint:e2e`
- `npm run test:unit:api`
- `npm run test:unit:web`
- `npm run test:e2e:api`
- `npm run test:e2e:web`

Семантика тестовых команд:

- `npm test` — короткий alias для `npm run test:unit`
- `npm run test:unit` — общий baseline unit/integration тестов
- `npm run test:coverage` — unit coverage + реальный backend code coverage из `api-e2e`
- `npm run test:e2e` — реальные API + browser e2e

Важно для локального запуска:

- `npm run test:e2e:api` и `npm run test:coverage` ожидают, что локальный Postgres уже поднят, а БД подготовлена через `prisma:migrate` и `prisma:db-seed`
- `npm run test:e2e:api` больше не требует отдельного `api:serve`: suite поднимает Nest API in-process внутри Jest
- в CI этот bootstrap выполняется автоматически через reusable workflow, локально его нужно подготовить заранее

## CI

- Workflow file: [`/.github/workflows/ci.yml`](./.github/workflows/ci.yml)
- Reusable Postgres workflow: [`/.github/workflows/postgres-ci-job.yml`](./.github/workflows/postgres-ci-job.yml)
- Shared setup action: [`/.github/actions/setup-node-npm/action.yml`](./.github/actions/setup-node-npm/action.yml)
- Детали по матрице: [docs/development/workflow.md](./docs/development/workflow.md)

CI baseline:

- pull requests: `lint`, `unit`, `api-e2e`
- `main`, manual run и nightly: дополнительно `coverage` и `web-e2e`
- при падении `web-e2e` workflow загружает Playwright artifacts

Полезные локальные команды перед push:

- `npm run ci:lint`
- `npm run ci:test:unit`
- `npm run ci:test:e2e:api`
- `npm run ci:test:coverage`

## Notes

- JWT хранится во frontend в `localStorage`
- разграничение доступа обеспечивается на API-уровне и дополнительно поддерживается frontend guards
