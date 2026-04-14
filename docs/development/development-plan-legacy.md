# Legacy Plan (Reconstructed) — quest-app

**Reconstructed on:** 2026-02-23  
**Original style:** Stack/bootstrap checklist + repo scaffolding plan (infrastructure-first)  
**Purpose (then):** Start fast, maximize generators, keep manual code minimal.

---

## 0) Target repository structure (minimum viable)

0.1 Create monorepo with 2 apps:
- `apps/api` — NestJS GraphQL API
- `apps/web` — Angular web app

0.2 Create libs by layers:

```
quest-app/
├─ apps/
│  ├─ api/
│  └─ web/
├─ libs/
│  ├─ shared/
│  │  ├─ env/
│  │  └─ util-auth/
│  ├─ api/
│  │  ├─ feature-config/
│  │  ├─ data-access-prisma/
│  │  ├─ feature-auth/
│  │  ├─ feature-users/
│  │  ├─ feature-quests/
│  │  └─ feature-results/
│  └─ web/
│     ├─ data-access-gql/
│     ├─ feature-auth/
│     ├─ feature-quests/
│     ├─ feature-admin/
│     └─ ui/
├─ prisma/
│  └─ schema.prisma
├─ tools/scripts/
│  └─ seed.ts
├─ docker/
│  └─ docker-compose.yml
└─ README.md
```

---

## 1) Nx tags and module boundaries

1.1 Tags axes:
- scope: `scope:api`, `scope:web`, `scope:shared`
- type: `type:app`, `type:feature`, `type:data-access`, `type:ui`, `type:util`

1.2 Tag examples:
- `apps/api`: `scope:api,type:app`
- `apps/web`: `scope:web,type:app`
- `libs/shared/env`: `scope:shared,type:util`
- `libs/api/data-access-prisma`: `scope:api,type:data-access`
- `libs/web/data-access-gql`: `scope:web,type:data-access`

1.3 Module boundaries rule goals:
- `scope:web` must not import `scope:api`
- `scope:shared` depends on nothing outside shared
- `type:feature` depends on `data-access|ui|util` only

---

## 2) Versions (baseline)

2.1 Pin “stable current” versions (Nx, Angular, NestJS, Prisma, Zod, Apollo, Tailwind, Postgres).

---

## 3) Create Nx workspace (no Nx Cloud)

3.1 `npx create-nx-workspace@22.x quest-app --preset=apps --nxCloud=skip`  
3.2 Use npm as package manager.  
3.3 Use Jest where available.

---

## 4) Generate apps (generators)

4.1 `nx g @nx/nest:app api --unitTestRunner=jest` + tags  
4.2 `nx g @nx/angular:app web --unitTestRunner=jest` + tags

---

## 5) Generate libraries (generators)

5.1 Shared:
- `shared/env` (Zod env validation)
- `shared/util-auth` (roles, jwt helpers)

5.2 API:
- `api/feature-config`
- `api/data-access-prisma`
- `api/feature-auth`
- `api/feature-users`
- `api/feature-quests`
- `api/feature-results`

5.3 Web:
- `web/data-access-gql`
- `web/feature-auth`
- `web/feature-quests`
- `web/feature-admin`
- `web/ui`

---

## 6) Docker dev environment

6.1 Add `docker-compose.yml`:
- `postgres:17-alpine`
  - volume
  - healthcheck
  - ICU locale flags
- (optional) `prisma-studio` container to run `npx prisma studio`

6.2 Add `.dockerignore` and ensure `.env` is not committed.

---

## 7) Prisma v7 setup

7.1 Create `prisma/schema.prisma` with entities:
- User / UserCredentials (1:1)
- Quest / Question / Answer
- QuestResult (+ indexes)

7.2 Add Nx targets for:
- prisma generate
- migrate
- studio
- seed

7.3 Implement seed script with:
- 2 users (admin/user)
- 3 quests with questions/answers
- optional sample results

---

## 8) GraphQL: “autogeneration feel”

8.1 Add NestJS GraphQL module.  
8.2 Add `prisma-nestjs-graphql` generator for GraphQL models from Prisma.  
8.3 Implement a base CRUD resolver template and thin resolvers per entity.

---

## 9) Auth & roles

9.1 JWT + Passport:
- JwtStrategy, GqlAuthGuard
- `@Roles(...)` + RolesGuard

9.2 Implement:
- login flow
- admin create user with password hashing

---

## 10) Frontend (high-level checklist)

10.1 Setup Angular Material + Tailwind.  
10.2 Add routing:
- `/login`
- `/quests` (USER+ADMIN)
- `/results` (USER own)
- `/admin` (ADMIN only, lazy)

10.3 Token in localStorage; add route guards.  
10.4 Apollo Angular + GraphQL Codegen in `web/data-access-gql`.  
10.5 Minimal NgRx Signals for auth + passing state (optional).

---

## 11) Tests (minimal)

11.1 Unit tests (env parsing, auth guards).  
11.2 README with Nx targets and quickstart.

---

## Notes (what was not explicit back then)
- Detailed product flows (user journeys) were not a first-class artifact.
- Error model and API contract were implicit (schema-only).
- Parallel workstreams and dependencies were not fully formalized.
