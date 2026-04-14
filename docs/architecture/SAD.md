# Software Architecture Document (SAD) — quest-app

**Last updated:** 2026-02-23  
**Status:** Draft (living document)  
**Template alignment:** arc42 (structure) + ISO/IEC/IEEE 42010 (stakeholders/concerns/views) + C4 Model (diagrams)

> This SAD is the top-level architecture reference.  
> Detailed contracts and rules live in dedicated docs:
> - Domain model: `docs/architecture/domain-model.md`
> - ACL/RBAC: `docs/architecture/acl-model.md`
> - API contract: `docs/architecture/api-contract.md`
> - Error model: `docs/architecture/error-model.md`
> - Frontend architecture: `docs/architecture/frontend-architecture.md`
> - Decisions: `docs/architecture/adr/*`

---

## 1) Introduction & goals (arc42)

### 1.1 System overview
quest-app is a web application for creating and passing **linear quests**.

- **ADMIN**: manages users and quest content (quests → questions → answers), reviews results.
- **USER**: logs in, browses quests, passes quests, views own results.

### 1.2 Primary user journeys
1) Login → quest list → quest pass → my results  
2) Admin: login → manage quests/questions/answers → manage users → view results

### 1.3 Architectural goals
1) **Parallel development**: FE/BE/infra can proceed independently using stable contracts.  
2) **Low manual boilerplate**: generators + reusable CRUD patterns.  
3) **Strict boundaries**: Nx tags + enforce-module-boundaries prevent coupling.  
4) **Security first**: RBAC enforced on API boundary (resolvers/guards).  

### 1.4 Quality attributes (priority)
- Security (RBAC, least privilege, rate limiting)
- Maintainability (thin features, clear boundaries)
- Developer Experience (single commands, codegen workflow)
- Testability (unit tests for critical logic, smoke flows)

---

## 2) Stakeholders & concerns (ISO 42010)

### 2.1 Stakeholders
- End user (USER)
- Administrator (ADMIN)
- Frontend developers
- Backend developers
- DevEx / CI maintainer
- Security reviewer

### 2.2 Key concerns
- Stable API contract for FE codegen
- Clear RBAC and “where it is enforced”
- Predictable error model for UI
- Reproducible local dev environment
- Safe module boundaries in Nx monorepo

---

## 3) Context & scope (C4 — Context)

### 3.1 System context diagram

```mermaid
flowchart LR
  actor[USER / ADMIN] -->|Browser| web[Web App (Angular)]
  web -->|GraphQL over HTTP\nJWT Bearer| api[API (NestJS + GraphQL)]
  api -->|SQL| db[(Postgres)]
```

### 3.2 Scope boundaries
**In scope**
- Web UI (Angular) with auth, role-based routes, quest pass flows.
- API (NestJS GraphQL) with RBAC enforcement and Prisma persistence.
- Postgres database (docker for dev).

**Out of scope (for now)**
- OAuth/social login
- Multi-tenancy
- Payments/notifications

---

## 4) Domain model (summary)

The authoritative domain definition is in: `docs/architecture/domain-model.md`.

### 4.1 Core concepts (summary)
- User / UserCredentials
- Quest / Question / Answer
- QuestResult + QuestResultArchive (combined read semantics)

### 4.2 Domain invariants (summary)
- Email uniqueness
- Question order unique per quest
- USER can only read own results (server-side enforced)
- Archive is logically part of the results feed

---

## 5) Solution strategy

### 5.1 Architectural style
- **Nx monorepo** with apps + libs by scope/layer.
- **API**: NestJS GraphQL (code-first), Prisma ORM, JWT auth.
- **Web**: Angular with lazy routes, Apollo client, GraphQL Codegen.
- **Database**: Postgres.

### 5.2 Key decisions (with references)
- GraphQL is the primary contract (ADR + API contract)  
  → `docs/architecture/api-contract.md`, `docs/architecture/adr/*`
- RBAC enforced on API boundary (ADR + ACL model)  
  → `docs/architecture/acl-model.md`, `docs/architecture/adr/*`
- Error policy as a shared contract FE/BE  
  → `docs/architecture/error-model.md`

---

## 6) Building block view (arc42)

### 6.1 Monorepo structure (conceptual)
- `apps/api` — NestJS GraphQL API
- `apps/web` — Angular Web App
- `libs/shared/*` — shared utilities (no deps on api/web)
- `libs/api/*` — API features/data-access/utils
- `libs/web/*` — web features/data-access/ui/utils

### 6.2 Tags & boundaries (Nx)
**Tags**
- scope: `scope:api`, `scope:web`, `scope:shared`
- type: `type:app`, `type:feature`, `type:data-access`, `type:ui`, `type:util`

**Rules (intended)**
- web must not import api code (only HTTP/GraphQL)
- shared must not depend on api/web
- feature → data-access/ui/util only
- data-access → util only (plus shared/util)

> The exact ESLint rule config lives in repo config (module boundaries).

---

## 7) Runtime view (arc42) — key scenarios

### 7.1 Login

```mermaid
sequenceDiagram
  actor U as User
  participant W as Web (Angular)
  participant A as API (GraphQL)
  participant DB as Postgres

  U->>W: Enter email/password
  W->>A: mutation login(email,password)
  A->>DB: Verify credentials (hash)
  DB-->>A: user record
  A-->>W: accessToken
  W->>W: Store token in localStorage
  W-->>U: Redirect to /quests
```

Error behavior: see `docs/architecture/error-model.md`.

### 7.2 Pass quest
1) Web loads `questForPass(id)` (questions + answers).  
2) Web submits `questPass(input)` with selected answers.  
3) API computes score, persists result, returns payload.

### 7.3 Results visibility (RBAC)
- USER: `myQuestTotalResults` (and/or `questResultsPage`) always scoped to current user server-side.
- ADMIN: can access all results and archives.

---

## 8) Data view (arc42)

### 8.1 Persistence strategy
- Postgres schema managed via Prisma migrations.
- Seed script provides demo users and quests.

### 8.2 Results archiving
- Active results and archived results are two storages.
- A combined read endpoint provides a unified feed for “My results”.

---

## 9) Cross-cutting concerns

### 9.1 Security
- JWT bearer auth
- RBAC roles: USER / ADMIN
- Rate limiting on login
- Server-side scoping for user-owned data

Detailed: `docs/architecture/acl-model.md` + `docs/architecture/error-model.md`.

### 9.2 Error handling
- Categorized error model and FE reactions
- Prefer stable `extensions.code` mapping if implemented

Detailed: `docs/architecture/error-model.md`.

### 9.3 Observability (dev-level)
- Health endpoint
- Structured logging (recommended)
- Future: request IDs, metrics, tracing

---

## 10) Deployment view (arc42)

### 10.1 Development deployment
- Postgres in Docker
- API on `localhost:3000` (configured via `.env`)
- Web dev-server with proxy `/api/*` → API

### 10.2 Production (future outline)
- Separate services (api/web/db)
- Secrets via environment/config management
- TLS termination at gateway/proxy

---

## 11) Frontend architecture (summary)

The authoritative frontend architecture doc is: `docs/architecture/frontend-architecture.md`.

Summary:
- Standalone Angular + lazy routing
- Feature libs own pages and state
- `web/data-access-gql` owns Apollo client + codegen outputs
- Route guards (auth/role) are UX-only; API is security boundary

---

## 12) Workstreams for parallel development

### 12.1 FE workstreams
1) **FE Infra**: Apollo + codegen + app shell + routing
2) **FE Auth**: login + token management + guards
3) **FE Quests**: quests list + quest pass flow
4) **FE Results**: my results feed
5) **FE Admin**: users CRUD + quests CRUD (MVP)

### 12.2 BE stabilization (parallel)
- Ensure operations used by FE exist and are stable (API contract)
- Ensure RBAC and scoping invariants
- Provide schema snapshot for CI codegen (recommended)

---

## 13) Risks & mitigations

- **Schema drift** (BE changes break FE codegen)  
  Mitigation: schema snapshot + CI validation, contract discipline.

- **Nested admin editing complexity** (quests/questions/answers)  
  Mitigation: MVP first; advanced editor later; keep operations stable.

- **JWT in localStorage** (XSS risk)  
  Mitigation: CSP, no unsafe HTML, dependency hygiene.

---

## 14) Open questions
Track open questions and resolve via ADR when needed:
- Quest lifecycle status (draft/published)
- Multiple attempts per quest and attempt numbering
