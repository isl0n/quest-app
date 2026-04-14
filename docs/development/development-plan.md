# Development Plan — quest-app (from scratch)

**Status:** Living plan  
**Last updated:** 2026-04-09

**Current repo status (fact):**

- Backend (API + Prisma + GraphQL + RBAC): **implemented**
- Frontend (Angular UI): **partially implemented**
  - already implemented: auth/session shell, `/profile`, `/profile/password`, `/quests`, `/quests/:id`, `/quests/:id/play`, `/quests/add`, `/users`, `/users/:id`, `/users/add`, `/users/:id/edit`, `/archive`

> This plan still describes the full sequence, but WS-BE items are largely done; current focus is WS-FE-1+.

This plan is an execution roadmap for implementing quest-app in an Nx monorepo, with clear sequencing,
parallel workstreams, and explicit dependencies.

**Decisions baked in:**

- GraphQL is the primary contract (ADR-0001)
- RBAC enforced at API boundary (ADR-0002)
- Codegen strategy: dev introspection + CI schema snapshot (ADR-0003)
- Nx module boundaries via scope/type tags (ADR-0004)
- JWT stored in localStorage (ADR-0005)
- Quest import is a separate ADMIN-only workflow with preview + transactional create-only import (ADR-0014)
- Angular uses **standalone components** and lazy routes via `loadChildren`.
- State management: **NgRx Signal Store** (`@ngrx/signals`) for AuthStore + feature stores.
- Testing split: frontend unit/store/component tests use `Vitest`, frontend browser e2e uses `Playwright`, backend tests remain on `Jest`.
- Filtered/sorted lists use a collapsible controls panel pattern (ADR-0011).
- Post-main-scope pagination modernization uses parallel page-query migration with `items + totalCount` (ADR-0012).
- API runs at port 3000, FE uses dev proxy (`proxy.conf.json`), CORS is not modified.

Related docs:

- Product flows: `docs/product/user-flows.md`
- Frontend screen spec: `docs/product/frontend-screens.md`
- Roles & capabilities: `docs/product/roles-capabilities.md`
- SAD: `docs/architecture/SAD.md`
- Domain model: `docs/architecture/domain-model.md`
- API contract: `docs/architecture/api-contract.md`
- ACL model: `docs/architecture/acl-model.md`
- Error model: `docs/architecture/error-model.md`
- Frontend architecture: `docs/architecture/frontend-architecture.md`
- Codegen workflow: `docs/development/codegen-workflow.md`
- Workflow: `docs/development/workflow.md`

---

## 0) Workstreams (parallelization model)

We run these workstreams in parallel where possible:

- WS-BE-1: Backend foundation & security
- WS-BE-2: Backend domain features (quests, passing, results, admin)
- WS-FE-1: Frontend infrastructure (routing, shell, apollo, codegen)
- WS-FE-2: Frontend auth
- WS-FE-3: Frontend quests + passing
- WS-FE-4: Frontend results
- WS-FE-5: Frontend admin (MVP)
- WS-DX: Tooling, lint, module boundaries, CI checks, schema snapshot

Dependencies:

- FE Codegen depends on stable GraphQL schema.
- FE features depend on FE infrastructure + auth.
- Admin features depend on RBAC enforcement and operations existence.
- DX schema snapshot depends on API schema export.

---

## 1) Repository bootstrap (Nx monorepo)

> Largely done in current repo; keep as reference for “from scratch”.

1.1 Create Nx workspace (preset=apps, npm, skip Nx Cloud).  
1.2 Configure workspace basics:
1.2.1 `package.json` scripts aligned with Nx targets  
 1.2.2 `.gitignore` includes `.env` and node artifacts  
 1.2.3 Add `README.md` skeleton (quickstart, docker, codegen, nx commands)

1.3 Generate apps:
1.3.1 `apps/api` (NestJS, Jest) with tags: `scope:api`, `type:app`  
 1.3.2 `apps/web` (Angular, Vitest for FE unit tests) with tags: `scope:web`, `type:app`

1.4 Generate libs (minimum set):
1.4.1 `libs/shared/env` (Zod env parsing), tags `scope:shared`, `type:util`  
 1.4.2 `libs/shared/util-auth` (role enum/types/helpers), tags `scope:shared`, `type:util`  
 1.4.3 `libs/api/feature-config`, tags `scope:api`, `type:feature`  
 1.4.4 `libs/api/data-access-prisma`, tags `scope:api`, `type:data-access`  
 1.4.5 `libs/api/feature-auth`, tags `scope:api`, `type:feature`  
 1.4.6 `libs/api/feature-quests`, tags `scope:api`, `type:feature`  
 1.4.7 `libs/api/feature-results`, tags `scope:api`, `type:feature`  
 1.4.8 `libs/api/feature-users`, tags `scope:api`, `type:feature`  
 1.4.9 `libs/web/data-access-gql`, tags `scope:web`, `type:data-access`  
 1.4.10 `libs/web/feature-auth`, tags `scope:web`, `type:feature`  
 1.4.11 `libs/web/feature-quests`, tags `scope:web`, `type:feature`  
 1.4.12 `libs/web/feature-admin`, tags `scope:web`, `type:feature`  
 1.4.13 `libs/web/ui`, tags `scope:web`, `type:ui`  
 1.4.14 `libs/web/util-auth`, tags `scope:web`, `type:util` (**required for FE MVP**)

---

## 2) Module boundaries (Nx tags → ESLint rule)

> Already present in repo; keep it strict as we add FE code.

2.1 Configure `@nx/enforce-module-boundaries` rules:
2.1.1 Prevent `scope:web` importing `scope:api`  
 2.1.2 Prevent `scope:shared` depending on `scope:web` or `scope:api`  
 2.1.3 `type:feature` can depend on `type:data-access|type:ui|type:util` (and shared util)  
 2.1.4 `type:data-access` can depend on `type:util` (and shared util)  
 2.1.5 Disallow feature→feature imports by default (except explicit allowed pairs if needed later)

2.2 Verify lint targets run for all projects.

---

## 3) Docker + Database foundation

3.1 Add docker compose:
3.1.1 `postgres:17-alpine` with named volume  
 3.1.2 healthcheck  
 3.1.3 ICU locale flags (ru-RU) if required
3.2 Add Prisma Studio service in docker (optional but recommended).
3.3 Document docker workflow in README.

---

## 4) Backend foundation (WS-BE-1)

4.1 Configuration:
4.1.1 Implement shared env parsing (`libs/shared/env`) using Zod  
 4.1.2 Implement `feature-config` to wire ConfigModule for API  
 4.1.3 Ensure `.env` supports API port (3000), DB URL, JWT settings

4.2 Prisma:
4.2.1 Create `prisma/schema.prisma` (see domain model)  
 4.2.2 Configure Prisma generators: - Prisma client - prisma-nestjs-graphql output (GraphQL models/inputs)
4.2.3 Create Nx targets for: - prisma generate - prisma migrate - prisma studio (optional)
4.2.4 Create seed script and Nx target (tools/scripts/seed.ts)

4.3 GraphQL module:
4.3.1 Setup `@nestjs/graphql` code-first schema  
 4.3.2 Setup Apollo Sandbox / landing page policy (dev vs prod)  
 4.3.3 Setup health-check endpoint (REST or GraphQL, whichever exists)

4.4 Auth (ADR-0005 localStorage on FE, but server is JWT bearer):
4.4.1 Implement login mutation (`login`) returning accessToken  
 4.4.2 Implement `me` query  
 4.4.3 Implement change password (`changeMyPassword`)  
 4.4.4 Implement JwtStrategy, GqlAuthGuard  
 4.4.5 Implement RolesGuard + `@Roles` decorator

4.5 Security policies (ADR-0002):
4.5.1 Enforce RBAC at resolver boundary  
 4.5.2 Implement ownership scoping rules (results USER-only own)  
 4.5.3 Add rate limiting on login (throttler)

4.6 Error handling alignment:
4.6.1 Ensure GraphQL errors are mapped cleanly (at least minimal strategy)  
 4.6.2 (preferred) Introduce stable `extensions.code` mapping later as an improvement, without breaking clients

---

## 5) Backend domain features (WS-BE-2)

5.1 CRUD “autogeneration feel”:
5.1.1 Implement base CRUD resolver factory / template  
 5.1.2 Apply per-method roles: read vs write (default read USER+ADMIN, write ADMIN)  
 5.1.3 Ensure resolvers stay thin and consistent

5.2 Quests feature (ADMIN write; USER read):
5.2.1 Quest CRUD (ADMIN only mutations)  
 5.2.1.1 Deferred DB hardening for quest title uniqueness: - keep business invariant: quest title must remain unique without case sensitivity - current slice is considered sufficient with API-level enforcement on create/update - later add DB-level case-insensitive unique index (or equivalent migration) aligned with the API rule - before migration, check and resolve existing duplicates under normalized comparison
5.2.2 Question CRUD (ADMIN only mutations)  
 5.2.3 Answer CRUD (ADMIN only mutations)  
 5.2.4 Read operations available to USER+ADMIN
5.2.5 Quest import (ADMIN only): - `questImportPreview(input)` validates JSON package (`version` + `quests[]`) and returns counts/errors/warnings/normalized preview - `questImport(input)` performs create-only import in a single transaction for the whole file - server forces `authorId = currentUser.id` and `isDraft = true` for every imported quest - external ids/system fields from the file are ignored - backend validation must detect normalized title duplicates/conflicts before create

5.3 Passing flow:
5.3.1 Implement `questForPass(id)` DTO query  
 5.3.2 Implement `questPass(input)` mutation  
 5.3.3 Persist QuestResult (score + total + completedAt)

5.4 Results feature (ACL-critical):
5.4.1 Implement `questResults` and `questResult`

- USER always scoped to current user
- ADMIN can see all
  5.4.2 Implement archiving (ADMIN only mutation): - `questResultArchiveCreate`

  5.4.3 Implement archived results read (USER own / ADMIN all): - `questResultArchives` / `questResultArchive` - USER always scoped to current user - ADMIN can see all
  5.4.3.1 Expand archived results filtering for admin archive UI — implemented: - extend `QuestResultArchiveFilterInput` with: - `userNameContains` - `questTitleContains` - `archivedByUserNameContains` - implement relation-based Prisma filtering for archive list - preserve USER ownership scoping and ADMIN global access
  5.4.4 Implement convenience queries: - `myQuestResults(args?)` - `myQuestResultArchives(args?)` - `myQuestTotalResults(args?)` (merge feed)

  5.5 Users feature (ADMIN only):
  5.5.1 `adminCreateUser` (with password hashing, `userName` required)  
   5.5.2 list/get users (ADMIN)  
   5.5.3 update role/email/userName (ADMIN)  
   5.5.4 reset password (ADMIN)  
   5.5.5 delete user (ADMIN)

  5.6 Backend testing:
  5.6.1 Unit tests for auth guards & roles guard  
   5.6.2 Tests for ownership scoping (USER cannot access чужие results)  
   5.6.3 Smoke test seed + minimal GraphQL call (optional)

---

## 6) Frontend infrastructure (WS-FE-1)

This workstream is intentionally split into **small, mergeable steps** so you can apply them one by one.
Source of truth for FE UX/requirements: `docs/product/frontend-screens.md`.

Goal: produce a running shell with:

- routing skeleton (public + protected),
- UI foundation (Material + Tailwind),
- Apollo client providers,
- GraphQL codegen setup (schema snapshot + typed operations),
- state management baseline (NgRx Signal Store).

### 6.0 Pre-flight (sanity checks)

6.0.1 `nx serve api` works; GraphQL is reachable at `http://localhost:3000/api/graphql`  
6.0.2 `nx serve web` works (even if it still shows Nx welcome)  
6.0.3 Verify dev proxy policy: web calls `/api/*` (relative), no CORS changes

### 6.1 Install FE dependencies (baseline)

Versions are tracked in `docs/development/stack-versions.md`.

6.1.1 Tailwind CSS 4 + PostCSS (`@nx/angular:setup-tailwind` for `web`)  
6.1.2 Angular Material + CDK (matching Angular 21)  
6.1.3 Apollo Client 4 + **apollo-angular** (matching Angular 21)  
6.1.4 GraphQL Codegen toolchain (CLI + preset)  
6.1.5 NgRx 21 baseline (Signal Store + optional devtools) — see `docs/architecture/frontend-architecture.md`

### 6.2 Tailwind baseline (one small slice)

6.2.1 Add PostCSS config (`.postcssrc.json`) for Tailwind v4 plugin (`@tailwindcss/postcss`)  
6.2.2 Add global `styles.css` with:

- `@import "tailwindcss" source("./app");` to restrict scanning to `apps/web/src/app`
- `@source ...` directives for used libs (monorepo)  
  6.2.3 Add one obvious Tailwind class to a template and verify it renders

### 6.3 Material baseline (one small slice)

6.3.1 Generate Material theme (2 palettes: light/dark) and wire it into global styles  
6.3.2 Verify at least one Material component renders (button, toolbar, input)

### 6.4 App routing skeleton (apps/web)

6.4.1 Replace NxWelcome with `RouterOutlet`-only root component  
6.4.2 Implement canonical redirects (from `docs/product/frontend-screens.md`):

- `/` → `/login` or `/profile` depending on token presence
- authenticated user opening `/login` → redirect `/profile`
- preserve `returnUrl` for protected-route redirects  
  6.4.3 Add `title` for routes (document.title policy)  
  6.4.4 Add fallback `**` route to a simple NotFound page

### 6.5 Feature route stubs (libs/web/\*)

6.5.0 Convention: page components use **external** `.html` and `.css` files (no inline templates/styles).
6.5.1 `web/feature-auth` exports `authRoutes` (lazy) with:

- `/login` page stub
- `/profile` page stub (protected, inside AppShell)
  6.5.2 `web/feature-quests` exports `questsRoutes` (lazy) with stubs:
- `/quests`, `/quests/:id`, `/quests/:id/play`
- admin stubs: `/quests/add`, `/quests/import`, `/quests/:id/edit`
  6.5.3 `web/feature-admin` exports `adminRoutes` (lazy) with stubs:
- `/users`, `/users/add`, `/users/:id`, `/users/:id/edit`, `/archive`

### 6.6 Shared UI building blocks (libs/web/ui)

6.6.1 Implement `AppShell` (toolbar + sidenav + outlet)  
6.6.2 Add shared page-state components:

- `LoadingBlock`
- `ErrorBlock` (with Retry callback)
- `EmptyState`
- `NotFoundBlock` (or a NotFound page)
  6.6.3 Add a minimal snackbar/toast helper (Material) for global messages
  6.6.4 Add reusable `ListControlsPanel` shell in `libs/web/ui`:
- collapsed summary slot
- expanded content slot
- icon-only collapsed actions (`refresh`, `restart_alt`)
- text actions for expanded mode
  6.6.5 Add reusable result-archive confirmation dialog — implemented:
- shared dialog in `libs/web/ui`
- collects optional archive reason
- reused from quest card and user card; mutation stays in the calling page/store flow

### 6.7 `web/util-auth` baseline (token + guards + redirects)

6.7.1 Token storage helpers (localStorage key: `qa.token`)  
6.7.2 Guard helpers:

- `AuthGuard` (token present)
- `RoleGuard('ADMIN')` (UX-only)  
  6.7.3 Redirect helpers (`returnUrl`) and a single place to compute “default landing” route  
  6.7.4 Logout helper (clear token + redirect) — Apollo store reset will be added in 6.8

### 6.8 Apollo client (libs/web/data-access-gql)

6.8.1 Provide Apollo client with `/api/graphql`  
6.8.2 Auth link adds `Authorization: Bearer <token>` from `web/util-auth`  
6.8.3 Global error mapping (see `docs/architecture/error-model.md`):

- AUTH → logout + redirect `/login` + snackbar “Session expired”
- FORBIDDEN → snackbar “Not enough permissions”
- RATE_LIMITED/VALIDATION/CONFLICT → surfaced to feature forms/pages  
  6.8.4 Wire Apollo providers into `apps/web` (app.config)  
  6.8.5 Implement Apollo store reset on logout

### 6.9 GraphQL Codegen (schema snapshot + operations)

6.9.1 Export schema from API into `libs/web/data-access-gql/schema.graphql` (snapshot)  
6.9.2 Add `.graphql` documents (minimum set):

- `login`
- `me`  
  6.9.3 Configure `codegen.yml` and generated output folder  
  6.9.4 Add Nx targets:
- `gql:schema` (refresh snapshot)
- `gql:generate` (generate typed artifacts)  
  6.9.5 Smoke: build web with generated artifacts imported by stubs (no “any” in features)

### 6.10 State management baseline (NgRx Signal Store)

6.10.1 Implement `AuthStore`:

- token persistence (`qa.token`)
- session hydration via `me`
- login/logout actions  
  6.10.2 During hydration show stable loading state (avoid route flicker)  
  6.10.3 Update guards / AppShell navigation to rely on `AuthStore.me()`

**Deliverable (end of WS-FE-1):**

- app starts and routes exist (stubs are OK):
  - `/login` public
  - protected shell with children (`/profile`, `/quests`, ...)
- Apollo provider works (network requests pass through proxy)
- codegen runs locally (`nx gql:generate`)
- AuthStore hydrates `me` when token exists

---

## 7) Frontend auth (WS-FE-2)

### 7.1 Login page UI (feature-auth)

7.1.1 Build login form (Material) + client-side validation  
7.1.2 Basic UX: disable submit while pending, show inline errors  
7.1.3 Handle error-model cases (invalid credentials / throttling)

### 7.2 Login flow (AuthStore + data-access-gql)

7.2.1 Call `login` mutation (generated)  
7.2.2 Store token → trigger `me` hydration  
7.2.3 Redirect rules (see `docs/product/frontend-screens.md`): `returnUrl` → otherwise `/profile`  
7.2.4 If token is already present → `/login` redirects to `/profile`

### 7.3 Logout + session expiry UX

7.3.1 Logout action in AppShell (clear token, reset Apollo store, redirect)  
7.3.2 On AUTH errors from Apollo error link: auto-logout + snackbar “Session expired”

**Deliverable (end of WS-FE-2):**

- login works end-to-end against API
- AppShell shows role-aware navigation (ADMIN items hidden for USER)

---

## 8) Frontend quests + passing (WS-FE-3)

### 8.1 GraphQL documents (quests)

8.1.1 Add `.graphql` operations for:

- `quests` (list)
- `quest` / `questForPass`
- `questPass`
- `questPassStatus`
- `questResults` (for quest card result blocks)
- `questResultArchiveCreate` (archive action from admin quest card)
- (admin) `questCreate`, `questUpdate`, `questDelete` (MVP can start with create only)  
  8.1.2 Regenerate artifacts (`nx gql:generate`) and ensure no manual DTOs

### 8.2 Quests list page (`/quests`)

8.2.1 `QuestsListStore` (Signal Store):

- applied view-state persistence (`qa.view.quests`)
- separate `draftView` / `appliedView` / `isDirty` model
- pagination policy (no totalCount; see `frontend-screens.md`)  
  8.2.2 Reuse shared `ListControlsPanel` UI for the quests list:
- collapsed-by-default behavior
- collapsed summary of applied filters/sort
- icon-only `refresh` / `restart_alt` actions in collapsed mode
  8.2.3 Expanded quests controls:
- full filter/sort form
- text actions `Apply` / `Refresh` / `Reset`
  8.2.4 Auto-apply current draft view when collapsing the panel
  8.2.5 Page UI:
- cards with title/description
- loading/error/empty states  
  8.2.6 Navigation to `/quests/:id`

### 8.3 Quest card page (`/quests/:id`)

8.3.1 `QuestCardStore` fetches quest by id  
8.3.2 UI shows description + base CTA placeholder  
8.3.3 Handle NOT_FOUND (includes USER trying to open draft quest)
8.3.4 Add `questPassStatus(id)` backend contract and FE document  
8.3.5 Gate CTA by pass status (`AVAILABLE` / `ALREADY_COMPLETED` / `DRAFT_ADMIN_PREVIEW`)
8.3.6 Render role-specific result blocks on the quest card:

- USER sees last own result or empty state
- ADMIN sees paged/sorted quest results list for this quest
  8.3.7 For ADMIN, add archive action for a selected quest result — implemented:
- open reusable archive confirmation dialog
- submit `questResultArchiveCreate`
- refresh quest results block after success
- when the last item on the current page is archived, move back to the previous page to avoid an empty paged state
  8.3.8 Reuse the shared collapsible list-controls panel pattern for the ADMIN results block on the quest card

### 8.4 Quest pass page (`/quests/:id/play`)

8.4.1 `QuestPlayStore` loads `questForPass(id)` and keeps local answers state  
8.4.2 Render ordered questions; enforce single vs multi-choice UX (`multiCorrect`)  
8.4.3 Submit `questPass` and render result summary  
8.4.4 Handle conflicts (“already completed”), token expiry, and NOT_FOUND

**Deliverable (end of WS-FE-3):**

- user flows U2 + U3 work end-to-end (`docs/product/user-flows.md`)
- admin quest card can review and archive active quest results

---

## 9) Frontend results (WS-FE-4)

### 9.1 GraphQL documents (profile/results)

9.1.1 Add `.graphql` operations for:

- `myQuestTotalResults(take, questId?)` (feed)
- (optional) separate `myQuestResults` / `myQuestResultArchives` if needed later  
  9.1.2 Regenerate artifacts

### 9.2 Profile page (`/profile`)

9.2.1 `ProfileResultsStore` with persistence (`qa.view.profileResults`)  
9.2.2 Render cards with default sorting `completedAt desc`  
9.2.3 “Load more” MVP: increase `take` (no offset in this API)  
9.2.4 Render `/profile` controls in the shared collapsible list-controls panel pattern with:

- optional quest filter (`questId`)
- applied sorting by `completedAt` or `quest.title`
- note: sorting is client-side for the loaded set because `myQuestTotalResults` has no `orderBy` in MVP  
  9.2.5 Empty state CTA: «Перейти к квестам» → `/quests`

**Deliverable (end of WS-FE-4):**

- user flow U4 works end-to-end

---

## 10) Frontend admin (MVP) (WS-FE-5)

### 10.1 Admin routing & access (UX)

10.1.1 Admin menu items visible only for ADMIN  
10.1.2 Admin routes guarded via `RoleGuard('ADMIN')` (UX-only)

### 10.2 Users admin (MVP)

10.2.1 GraphQL documents:

- `users`
- `user`
- `questResults` (for user card active results)
- `adminCreateUser`
- `adminResetPassword`
- `questResultArchiveCreate`
- (+ optional update/delete)  
  10.2.2 `UsersListStore` with persistence (`qa.view.users`) + `draftView` / `appliedView` split + pagination policy  
  10.2.3 Users list page (`/users`) reuses the shared collapsible list-controls panel:
- collapsed summary
- icon-only `Refresh` / `Reset` in collapsed mode
- text `Apply` / `Refresh` / `Reset` in expanded mode
- auto-apply on collapse
  10.2.4 Users list actions:
- open user card
- create user
- password reset is available only from the user card (`/users/:id`)  
  10.2.5 User create page (`/users/add`) — form + validation + mutation  
  10.2.6 User card page (`/users/:id`) — implemented:
- show user details
- render active results list for this user
- allow ADMIN to archive a selected result via reusable archive confirmation dialog
- refresh active results after successful archive
- refresh user summary counters after archive success
- when the last item on the current page is archived, move back to the previous page to avoid an empty paged state
  10.2.7 User edit page (`/users/:id/edit`) — implemented: prefilled form + `adminUpdateUser` + conflict handling for `email` / `userName` + redirect back to user card

### 10.3 Archive (results admin) (MVP)

10.3.1 GraphQL documents: `questResultArchives` (and `questResults` if used)  
10.3.2 `ArchiveStore` with persistence (`qa.view.archive`) + `draftView` / `appliedView` split + pagination policy  
10.3.3 Archive page (`/archive`) reuses the shared collapsible list-controls panel:

- collapsed summary
- icon-only `Refresh` / `Reset` in collapsed mode
- text `Apply` / `Refresh` / `Reset` in expanded mode
- auto-apply on collapse
  10.3.4 Archive filtering by related text fields — implemented:
- `/archive` uses text-based filters instead of ID-based archive filters:
  - performer user name
  - quest title
  - archived-by admin user name
  - archive reason
- `ArchiveStore` persists text-based view-state and applied summary
- uses backend support from `5.4.3.1` for relation-based server-side filtering
- keeps the existing pagination and collapsible controls pattern unchanged

### 10.4 Quests admin (MVP)

10.4.1 Admin quests list can reuse `/quests` with admin-only extras (show `isDraft`)  
10.4.2 Quest create (`/quests/add`) — implemented: form + validation + mutation (`questCreate`) + redirect to quest card; `title` uniqueness is enforced without case sensitivity at API level; DB hardening is deferred to `5.2.1.1`  
10.4.3 Quest edit (`/quests/:id/edit`) — implemented: prefilled form + `questUpdate` + `isDraft` publish toggle + redirect back to quest card; full admin questions/answers editing on the same route is tracked as the next priority slice in section 15
10.4.4 Quest import (`/quests/import`) — implemented (current MVP slice):

- ADMIN route with JSON file picker, drag-and-drop zone and separate preview/import actions
- preview via `questImportPreview` with counts/errors/warnings and normalized quest summary
- import via `questImport` only after successful preview for the current file content
- redirect to `/quests/:id/edit` when exactly one quest was imported, otherwise back to `/quests` with snackbar summary
- v1 scope stays unchanged: create-only, no merge/update, no multipart upload, no media import
- page also exposes a downloadable example asset `quest-import-template.v1.json` so ADMIN can start from a valid payload immediately
- server-side hard limits are implemented and documented: up to 1 MiB UTF-8 JSON content and no more than 50 quests per file
- FE coverage is no longer placeholder-only: Playwright e2e now covers the happy path (preview + import + redirect) and the blocking path with preview errors after drag-and-drop

**Note for WS-FE-5:**

- In the main scope, admin lists continue using the current no-`totalCount` pagination policy from `docs/product/frontend-screens.md`.
- Migration to `items + totalCount` page-query contract is intentionally deferred and tracked in section 14 below.

**Deliverable (end of WS-FE-5):**

- admin flows A1–A3 (MVP subset) work end-to-end
- admin user card can review and archive active user results

---

## 11) DX & stability (WS-DX)

### 11.1 Schema snapshot (ADR-0003)

11.1.1 Implement `gql:schema` command to export schema from API  
11.1.2 Commit `schema.graphql` for FE codegen  
11.1.3 Add CI check that generated code matches schema snapshot (optional but recommended)

### 11.2 Lint/test gates

11.2.1 `nx lint` passes across repo  
11.2.2 `nx test` passes for key libs  
11.2.3 Optional: `nx run-many --target=build --all` smoke

### 11.3 Documentation maintenance

11.3.1 Keep `api-contract.md` in sync with schema changes — implemented for the current MVP slice (schema snapshot flow from `11.1`, active/archived result lookup nullability, archive filters, and current quest title uniqueness behavior are documented)  
11.3.2 Add ADRs for major decisions (security/contract/scoring model) — implemented for the current MVP slice (existing ADR set covers security/contract decisions; scoring model is now fixed in ADR-0013)

---

## 12) Milestones

M1 — Backend stable contract:

- Auth + RBAC + quests/pass/results minimal operations exist
- Seed works
- API contract stable for FE

M2 — Frontend infrastructure:

- AppShell + routing + Apollo + codegen + auth base

M3 — USER MVP:

- login → quests → pass quest → results

M4 — ADMIN MVP:

- manage users
- create quests
- archive results from quest card and user card
- review archived results in `/archive`

M5 — Hardening:

- schema snapshot + CI checks
- more tests
- UX polish

---

## 13) Definition of Done (project-level)

- MVP user flows (U1–U4) work end-to-end (see `docs/product/user-flows.md`)
- ADMIN flows (A1–A3 MVP subset) work
- ACL invariants hold (see `docs/architecture/acl-model.md`)
- Error behavior matches `docs/architecture/error-model.md`
- FE uses codegen types only
- Module boundaries enforced and clean

---

## 14) Post-main-scope pagination modernization (deferred)

This block is intentionally deferred until the main MVP work is finished.

### 14.1 Documentation & contract alignment

14.1.1 Keep `docs/api/schema.graphql` unchanged until the new operations are actually implemented  
14.1.2 Record the migration strategy in ADR / API contract / FE screen spec  
14.1.3 Treat current array-returning list queries as legacy only after parallel page-query replacements exist

### 14.2 Backend page queries (`items + totalCount`)

14.2.1 Add `usersPage(args: UserListArgs): UserPage!` — implemented (`findMany + count` in `prisma.$transaction`)  
14.2.2 Add `questsPage(args: QuestListArgs): QuestPage!` — implemented (`findMany + count` in `prisma.$transaction`)  
14.2.3 Add `questResultsPage(args: QuestResultListArgs): QuestResultPage!` — implemented (`findMany + count` in `prisma.$transaction`)  
14.2.4 Add `questResultArchivesPage(args: QuestResultArchiveListArgs): QuestResultArchivePage!` — implemented (`findMany + count` in `prisma.$transaction`)  
14.2.5 Implement each page query as `findMany(...) + count(...)` for the same `where`, preferably inside `prisma.$transaction([...])`, with no N+1 behavior — implemented for `usersPage`, `questsPage`, `questResultsPage`, and `questResultArchivesPage`

### 14.3 Frontend migration (screen-by-screen)

14.3.1 `/users` migrates first to `usersPage` — implemented (screen now uses `usersPage.items + totalCount`, while temporarily keeping the compact paginator)  
14.3.2 `/archive` migrates to `questResultArchivesPage` on the same pattern — implemented (screen now uses `questResultArchivesPage.items + totalCount`, while temporarily keeping the compact paginator)  
14.3.3 `/quests` migrates to `questsPage` — implemented (screen now uses `questsPage.items + totalCount`, while temporarily keeping the compact paginator and confirming participation in later `mat-paginator` standardization)  
14.3.4 After backend step `14.2.3`, the admin results block on `/quests/:id` and the active results list on `/users/:id` migrate to `questResultsPage` — implemented (both screens now consume `questResultsPage.items + totalCount`, use `totalCount`-based pagination, and no longer depend on legacy `questResults(args)`)  
14.3.5 `/profile` keeps `myQuestTotalResults` with load-more/feed behavior until a dedicated redesign

### 14.4 Paginator standardization (`mat-paginator`)

14.4.1 After the corresponding page queries are adopted, all eligible paged lists except `/profile` migrate to Angular Material `mat-paginator` as the default paginator UI  
14.4.2 `/users` replaces the temporary compact paginator with `mat-paginator` based on `usersPage.items + totalCount` — implemented (screen now uses Angular Material `mat-paginator` with the real `totalCount`, while the rest of 14.4 remains queued for the next eligible lists)  
14.4.3 `/archive` replaces the compact paginator with `mat-paginator` based on `questResultArchivesPage.items + totalCount` — implemented (screen now uses Angular Material `mat-paginator` with the real `totalCount`, aligned with the same compact Material styling baseline as `/users`)  
14.4.4 After step `14.3.4`, the admin results block on `/quests/:id` and the active results list on `/users/:id` migrate from local compact pagination controls to `mat-paginator` on the same `items + totalCount` pattern — implemented (both screens now use Angular Material `mat-paginator` with standard page-size options `5, 10, 20, 50` and default page size `5`)  
14.4.5 `/quests` replaces the temporary compact paginator with `mat-paginator` based on `questsPage.items + totalCount` — implemented (screen now uses Angular Material `mat-paginator`; page-size options are `6, 12, 24, 48`, and the default page size is `6`)  
14.4.6 `/profile` is explicitly excluded from this standardization and keeps feed/load-more behavior

### 14.5 Legacy removal policy

14.5.1 Keep legacy list queries during migration (`users`, `quests`, `questResults`, and `questResultArchives` were kept only until the matching page-query consumers were migrated) — implemented  
14.5.2 Remove each legacy query only after the last FE consumer is migrated — implemented for `users`, `quests`, `questResults`, and `questResultArchives`  
14.5.3 Clean up related `.graphql` documents, generated artifacts, resolver/service code, and docs together with each removal — implemented for `users`, `quests`, `questResults`, and `questResultArchives`

---

## 15) Admin quest content editor (implemented slice)

This block is now the implemented admin content-management slice for `/quests/:id/edit`; it remains here as the sequencing and traceability record for the completed questions/answers editor, reorder semantics, and publish-safety warning layer.

Codegen markers:

- `[requires codegen]` — this step adds or changes FE `.graphql` documents and requires `nx gql:generate`
- `[codegen may be needed]` — rerun codegen if GraphQL operation documents or fragments change during the step

### 15.1 Scope & document alignment

15.1.1 Reclassify the questions/answers editor from a staged future slice to the next active priority in product/development docs — implemented  
15.1.2 Keep the existing backend GraphQL CRUD as the contract baseline for the first increment — implemented: the completed editor slice stayed on the existing backend GraphQL CRUD contract for questions and answers without introducing an alternative editor-specific API surface:

- `questions`
- `question`
- `questionCreate`
- `questionUpdate`
- `questionDelete`
- `answers`
- `answer`
- `answerCreate`
- `answerUpdate`
- `answerDelete`
  15.1.3 Keep the editor on the existing ADMIN route `/quests/:id/edit`; basic quest fields and content editing stay on the same screen — implemented: the full admin content editor was delivered on the existing `/quests/:id/edit` route and continues to combine basic quest fields with question/answer management on one screen  
  15.1.4 For the first increment, explicit ordering is managed for questions only; answer ordering is not introduced yet because the current domain model has no `Answer.order` — implemented: the delivered slice keeps explicit ordering for questions only, while answers remain unordered in line with the current domain model

### 15.2 FE data-access baseline for quest content

15.2.1 Add GraphQL documents for `question/answer` admin CRUD and include them in FE codegen — implemented (added FE operation documents and reusable admin fragments for `question`, `questions`, `questionCreate`, `questionUpdate`, `questionDelete`, `answer`, `answers`, `answerCreate`, `answerUpdate`, `answerDelete`; run `nx gql:generate`) `[requires codegen]`  
15.2.2 Add route-scoped FE state for `/quests/:id/edit` content management — implemented via a dedicated route-scoped `QuestContentEditorStore` local to the `quest-edit` feature; it keeps quest-scoped question/answer content state, load flags, and expand/collapse UI state separate from the existing basic quest form flow  
15.2.3 Load the nested admin read model for the screen — implemented: `/quests/:id/edit` now loads `quest(id)` in parallel with the route-scoped content read model; `QuestContentEditorStore` fetches `questions(args: { filter: { questId }, orderBy: [{ field: Order, direction: asc }] })` and then loads answers in one bulk request `answers(args: { filter: { questionIdIn } })`, keeping the result isolated inside the quest editor slice without hand-written FE DTOs and avoiding per-question network fan-out
15.2.4 Map a stable nested view model for the editor — implemented: `QuestContentEditorStore` now exposes a stable `viewModel` based on generated GraphQL fragment types, with ordered question view items, grouped answers by `questionId`, per-question answer/correct-answer counters, and a page-level `contentViewModel` on `/quests/:id/edit` that combines `quest(id)` with the nested content slice without introducing hand-written API DTOs
15.2.5 Keep FE strictly on generated GraphQL types; no hand-written API DTOs on the web side — implemented: the `/quests/:id/edit` content flow stays on generated GraphQL operation/fragment types (`QuestQuery['quest']`, `QuestionAdminFieldsFragment`, `AnswerAdminFieldsFragment`) and only adds local UI/view-model state where needed, without introducing hand-written web-side API DTOs

### 15.3 Read model on `/quests/:id/edit`

15.3.1 Extend `/quests/:id/edit` with a new “Questions and answers” section below the current basic quest form — implemented: the quest edit screen now renders a dedicated content section under the basic metadata form, wired to the route-scoped content read model with summary counters and section-level loading/error states, while detailed question rows remain for the next increment; backend hardening is also in place so `Question._count.answers` now resolves through a request-scoped batched loader instead of per-question DB calls, and the same request-scoped batching pattern is now applied to `User._count` to prevent future list-level per-user count fan-out  
15.3.2 Render the ordered question list with compact admin summary — implemented: the “Questions and answers” section on `/quests/:id/edit` now renders the ordered question list from the route-scoped read model; each row shows the question `order`, question text, total answers count, and correct answers count, while expand/collapse and CRUD actions remain explicitly deferred to the next increment

- question order
- question text
- answers count
- correct answers count
  15.3.3 Each question row can be expanded/collapsed to reveal its answers and available admin actions — implemented: every question row on `/quests/:id/edit` now has expand/collapse control backed by the route-scoped editor store; the expanded block shows the loaded answers for that question, marks correct answers inline, renders a visible admin-action scaffold for the upcoming CRUD steps, and preserves expand/collapse state locally until the section is reloaded  
  15.3.4 Add an empty state for quests without questions, with a primary CTA to create the first question — implemented: when `/quests/:id/edit` loads a quest without questions, the content section now renders a dedicated empty state with icon, explanatory copy, and a visible primary `Создать первый вопрос` CTA scaffold inside the section; the CTA placement is aligned with the upcoming question-create step so 15.4.1 can wire behavior without changing the empty-state layout  
  15.3.5 Reuse the current loading / error / retry patterns already used on the quest edit screen — implemented: the “Questions and answers” area on `/quests/:id/edit` now follows the same state-transition pattern as the rest of the screen and other admin lists: section copy stays visible, while loading, error/retry, empty, and ready states render as separate top-level page-state blocks instead of nested card-inside-card states

### 15.4 Question CRUD

15.4.1 Add “Create question” action on `/quests/:id/edit` — implemented: the content section on `/quests/:id/edit` now exposes a working primary create-question entrypoint directly below the questions list or empty state; the action opens an inline draft panel on the same screen, keeps `questId` implicit from route context, pre-fills the next suggested `order`, and prepares the minimal form surface that 15.4.2 will connect to `questionCreate` without reworking the layout  
15.4.2 Implement question creation with minimal required fields — implemented: the inline create-question panel on `/quests/:id/edit` is now wired to `questionCreate`, validates trimmed `text` and positive `order`, takes `questId` from the current route context, opens below the questions list, smoothly scrolls into view when the admin expands it, shows inline field / submit errors, and inserts the newly created question back into the local editor state immediately so the admin can continue editing without leaving the screen

- `text`
- `order`
- `questId` (taken from route context) `[codegen may be needed]`
  15.4.3 Implement question update from the same screen (dialog or inline form) — implemented: each expanded question row on `/quests/:id/edit` now exposes inline editing for `text` and `order`; the editor reuses the current screen context, validates trimmed text and positive order, sends `questionUpdate(id, input)` without navigating away, shows inline submit errors, and writes the updated question back into the local editor state immediately so ordering and expanded context stay intact  
  15.4.4 Implement question delete with confirmation; clearly warn that related answers are deleted together by cascade semantics — implemented: each expanded question row on `/quests/:id/edit` now exposes a working delete action with a confirmation dialog that shows the question text, answer counters, and an explicit cascade warning; after `questionDelete(id)` succeeds, the question and its related answers are removed from the local nested editor state immediately, the inline editor closes for the deleted row if it was open, and the admin stays on the same screen `[codegen not required; existing document reused]`  
  15.4.5 After create/update/delete, refresh the nested editor state without breaking the screen flow; preserve expanded/collapsed context where reasonable — implemented: question create/update/delete on `/quests/:id/edit` now keep the immediate local state update for fast feedback, then run a background re-sync of questions + answers from the server without clearing the section; expanded rows are preserved where still applicable, the affected question stays expanded after create/update, deleted rows drop out cleanly, and the screen keeps its inline create/edit context during refresh `[codegen not required; existing documents reused]`

### 15.5 Quest edit page decomposition

15.5.1 Split `/quests/:id/edit` into a route-level container and focused standalone child components before continuing to grow answer-management logic; the current `quest-edit.ts` has already grown large enough that it should stop being the place where all page concerns accumulate — implemented: the route now uses a dedicated standalone content-editor section component (`quest-content-editor-section`) instead of rendering the entire nested editor UI directly inside `quest-edit`; the first decomposition step moved the full “Questions and answers” block, its template, and its styles out of the page file so the route component stopped accumulating screen-level content-editor markup `[codegen not required]`  
15.5.2 Keep the route container responsible only for:

- route param handling
- page-level load/error/not-found orchestration
- quest metadata form submission
- integration with the route-scoped `QuestContentEditorStore` — implemented: `quest-edit.ts` is now reduced to route param handling, page-level quest loading/not-found orchestration, quest metadata form submission, and wiring of the route-scoped `QuestContentEditorStore`; question create/update/delete form state, local editor UI state, and question CRUD interaction flow were moved out of the route container into the dedicated content-editor section plus the route-scoped store
  15.5.3 Extract the content-editor UI into dedicated standalone components with clear responsibilities, at minimum:
- quest content section shell / summary block
- create-question panel
- question row header / actions
- expanded question details block
- inline question edit form — implemented: the nested UI of `quest-content-editor-section` is now decomposed into focused standalone components for the create-question panel, question row wrapper, row header, expanded details block, and inline edit form; the section component remains the orchestration layer for local UI state, validation helpers, and store-backed question CRUD flow, while the extracted children communicate only through explicit `input()` / `output()` bindings and keep the existing screen behavior intact
  15.5.4 Keep GraphQL operations, generated GraphQL types, and mutation orchestration centralized in the page container / route-scoped store where reasonable; child components should communicate via `input()` / `output()` / explicit UI events and must not introduce hand-written FE API DTOs — implemented: GraphQL documents, generated mutation/result types, and CRUD orchestration remain centralized in the route-scoped store plus `quest-content-editor-section`, while extracted child components no longer consume the question store view model as a whole and instead receive explicit presentational inputs (`questionId`, `questionText`, `order`, counts, `answers`, flags) and emit only explicit UI events; no new hand-written FE API DTO layer was introduced  
  15.5.5 Place the extracted UI pieces under the existing feature library structure (`ui/*`, `feature/*` where justified) and keep Nx module-boundaries clean; avoid creating cross-layer coupling from page components directly into unrelated libs — implemented: the extracted quest content editor pieces remain inside the existing `web-feature-quests` feature library under `ui/quest-content-editor-section/*`, page composition still goes through the local feature page and section components, no new cross-layer imports to unrelated libs were introduced, and the feature lint target continues to pass with Nx module boundaries intact  
  15.5.6 Preserve the current route, UX flow, and visual behavior during the refactor; this step is about maintainability and file-size reduction first, not a redesign of the screen — implemented: the refactor kept `/quests/:id/edit` unchanged as the admin route, preserved the existing inline create/edit/delete flow, maintained the same content-section layout and interaction sequence, and limited the work to decomposition and responsibility cleanup rather than redesigning the screen behavior  
  15.5.7 After the split, `quest-edit.ts` should remain a thin page-composition container that is materially smaller and easier to extend for the remaining editor work — implemented: `quest-edit.ts` now stays focused on route param handling, page-level quest loading and not-found/error states, quest metadata form submission, and top-level composition of the dedicated content editor section; nested question editor markup, local question CRUD UI state, and detailed content-editor interactions remain outside the page container, so the route file is materially smaller than before the split and no longer serves as the accumulation point for remaining answer-management work

### 15.6 Answer CRUD

15.6.1 Inside an expanded question block, render the answers list with:

- answer text
- `isCorrect` — implemented: each expanded question row on `/quests/:id/edit` already renders the current answers list from the route-scoped nested read model; every answer shows its text plus a visible correctness badge/icon (`Правильный` / `Обычный`) based on `isCorrect`, and the empty-answer case is handled inline inside the expanded block
  15.6.2 Implement answer creation for the selected question — implemented: inside each expanded question block on `/quests/:id/edit`, ADMIN can now open an inline create-answer panel without leaving the current screen; the panel keeps `questionId` implicit from the selected question context, validates trimmed `text`, allows setting `isCorrect` at creation time, submits `answerCreate(input: { questionId, text, isCorrect })`, writes the created answer back into the local nested editor state immediately, and then runs the existing background re-sync so question counters and the answers list stay consistent `[codegen not required; existing generated operation reused]`  
  15.6.3 Implement answer update, including `isCorrect` toggle — implemented: each existing answer inside the expanded question block on `/quests/:id/edit` now exposes inline editing for `text` and `isCorrect`; the editor stays on the same screen, validates trimmed text, submits `answerUpdate(id, { text, isCorrect })`, updates the nested route-scoped editor state immediately, and then re-syncs the expanded question in background so answer counters and correctness badges remain consistent without collapsing the current context `[codegen not required; existing generated operation reused]`  
  15.6.4 Implement answer delete with confirmation — implemented: each answer inside the expanded question block on `/quests/:id/edit` now exposes a delete action with a confirmation dialog; after `answerDelete(id)` succeeds, the answer is removed from the local nested editor state immediately, inline answer editing closes automatically if that exact answer was open, the affected question stays expanded, and the section then runs the existing background re-sync so answer counters and correctness badges remain consistent without leaving the route `[codegen not required; existing generated operation reused]`  
  15.6.5 Keep the UI compatible with the current domain model where multiple correct answers are allowed; do not assume “exactly one correct answer” — implemented: the current answer editor and correctness UI continue to allow multiple correct answers for one question and do not impose a single-correct constraint

### 15.7 Question ordering

15.7.1 Show current `order` explicitly in the admin question list — implemented: `/quests/:id/edit` already shows the current question order directly in the admin list via the visible `#<order>` label in each question row header, and the same current order is repeated inside the inline question edit form so the admin can verify the existing position before changing it  
15.7.2 Allow ADMIN to change question order from the editor UI — implemented: ADMIN changes question order directly on `/quests/:id/edit` from the inline question editor inside the expanded question block; the editor exposes the `Порядок` field, validates positive numeric values, submits `questionUpdate(id, { text, order })`, keeps the admin on the same screen without route changes, and now relies on server-side neighbour-shifting semantics when the requested position is already occupied  
15.7.3 In the first increment, order changes may be implemented via explicit numeric inputs/actions instead of drag-and-drop — implemented: the current editor deliberately uses explicit numeric order inputs in the create-question and inline question-edit forms, plus the existing save action, and does not introduce drag-and-drop reordering in this increment  
15.7.4 Keep FE ordering stable after mutations and reloads — implemented: the route-scoped `QuestContentEditorStore` keeps questions normalized by `order` both on initial load and after local upserts/removals; after question mutations the screen keeps immediate local feedback, performs a background refresh from `questions(args.orderBy: order asc)`, preserves expanded rows where possible, and now stays aligned with the full server-side transactional reorder semantics from section 15.8

### 15.8 Transactional insert/reorder semantics

Status note:

- the baseline numeric `order` editing UI remains the visible control surface for this slice
- automatic neighbour shifting is now implemented when inserting a question into an occupied position or moving an existing question up/down in the sequence
- GraphQL contract stayed unchanged for this slice; codegen was not required

#### 15.8.BE Backend semantics and implementation

15.8.BE.1 Formalize canonical order semantics per quest — implemented:

- `questionCreate(input.order = N)` inserts the new question at position `N`
- if questions with `order >= N` already exist, they shift down by `+1`
- `questionUpdate(id, { order: N })` moves the question to `N`
- when moving up, questions in the affected range shift down by `+1`
- when moving down, questions in the affected range shift up by `-1`
- if `N < 1`, normalize to `1`
- if `N` is larger than the current last position, place the question at the end
  15.8.BE.2 Move question ordering logic out of the resolver into a dedicated backend service so `questionCreate` / `questionUpdate` / optional follow-up `questionDelete` compaction no longer rely on direct naive Prisma writes from the resolver — implemented: question ordering mutations now delegate from `QuestionResolver` to a dedicated `QuestionOrderService`, which centralizes create/update/delete ordering rules and keeps resolver mutations thin  
  15.8.BE.3 Implement reorder logic inside Prisma transactions; do not rely on naive sequential `create/update` writes because `Question` has `@@unique([questId, order])` in `prisma/schema.prisma` — implemented: question reorder mutations now run inside Prisma interactive transactions with `Serializable` isolation  
  15.8.BE.4 Prefer a conflict-safe shifting strategy for the affected range — implemented:
- either a single SQL `CASE`-based update
- or another explicit temporary-offset technique that provably avoids transient unique collisions during the same transaction
- current implementation uses the explicit temporary-offset strategy inside the same transaction to avoid transient collisions on `(questId, order)` while shifting affected ranges
  15.8.BE.5 Decide whether question deletion in the same slice should also compact the sequence (`order > deletedOrder` shifts up by `-1`); if not included now, document this as an explicit follow-up decision instead of leaving the post-delete sequence ambiguous — implemented: question deletion in this slice now also compacts the remaining sequence so questions below the deleted item shift up by `-1`  
  15.8.BE.6 Add/extend backend tests for — implemented:
- insert into the middle of an existing sequence
- move a question upward
- move a question downward
- normalize values below `1`
- move to the end when the requested order is above the current max
- append on create when the requested order is above the current max
- update text without shifting neighbours when the requested order stays unchanged
- the current unit coverage validates the temporary-offset shift windows used to avoid transient `(questId, order)` collisions during reorder operations

#### 15.8.FE Frontend UX and state handling

15.8.FE.1 Keep the current explicit numeric order inputs as the first UI for this slice; drag-and-drop remains deferred — implemented  
15.8.FE.2 Update create/edit helper text on `/quests/:id/edit` so ADMIN clearly understands that entering an occupied position inserts/moves the question there and shifts neighbouring questions automatically — implemented: create/edit helper text on the quest content editor now explicitly describes automatic neighbour shifting  
15.8.FE.3 Keep the current mutation shape (`questionCreate(order)` / `questionUpdate(order)`) unless backend contract changes become strictly necessary — implemented: the slice keeps the existing GraphQL mutation shape without contract changes or codegen work  
15.8.FE.4 After successful create/update, continue reloading the ordered question list from the server and preserve expanded question context where possible so the resulting shifted order is visible immediately after mutation — implemented: the editor still performs the existing background refresh, while the route-scoped `QuestContentEditorStore` now also applies the same reorder semantics locally so the visible question order stays coherent before the refresh completes  
15.8.FE.5 If the backend also compacts order after delete in this slice, ensure the editor reflects the compacted order after refresh without additional manual UI actions — implemented: local question removal now compacts subsequent question orders immediately in the store, and the existing background refresh then confirms the server state without extra UI actions  
15.8.FE.6 Optional later enhancement, explicitly deferred from this increment:

- add dedicated `move up` / `move down` actions
- evaluate drag-and-drop only after transactional server reorder semantics are stable

#### 15.8.DOC Documentation and closure

15.8.DOC.1 Update this development plan as the source of sequencing truth once the backend reorder slice starts or completes — implemented for the current development plan status update  
15.8.DOC.2 If deletion compaction is included, document the final canonical post-delete ordering rule explicitly in product/development docs so UI and backend expectations remain aligned — implemented in this development plan: question deletion in the reorder slice now compacts the remaining sequence  
15.8.DOC.3 When this increment is implemented, update the existing 15.7 baseline notes so they no longer describe only the simple numeric-order editor but the full neighbour-shifting reorder behavior — implemented: section 15.7 now describes the current UI together with the completed neighbour-shifting reorder behavior instead of treating it as a separate future layer

### 15.9 Publish-safety and editor UX

15.9.1 On `/quests/:id/edit`, show clear content-completeness warnings before publish when — implemented:

- the publication block on the quest edit form now evaluates the loaded route-scoped question/answer read model and renders a dedicated readiness panel directly next to the `isDraft` toggle
- the panel explicitly warns when the quest has no questions, when a question has no answers, and when a question has zero correct answers
- question-specific warnings identify the affected question by visible order and text so ADMIN can fix the issue on the same screen without leaving `/quests/:id/edit`
- the quest has no questions
- a question has no answers
- a question has zero correct answers
  15.9.2 In the first increment these checks may remain UI warnings; hard server-side publish guards, if needed, are a separate hardening slice — implemented:
- the current slice keeps publish-safety as FE-only guidance
- save/publish flow remains unchanged; warnings inform ADMIN but do not block `questUpdate`
  15.9.3 Keep all question/answer editor operations ADMIN-only and avoid leaking `isCorrect` into USER-facing flows — implemented: question/answer CRUD stays on ADMIN-only routes and mutations, while USER-facing pass and quest-card flows still consume the public pass/read models without exposing `isCorrect`  
  15.9.4 After successful content mutations, quest card and pass-related admin previews should reflect the updated content on reload without manual DB intervention — implemented: the completed editor slice keeps server state authoritative, and updated quest content is reflected by the existing quest card and pass-related reads after reload without any manual DB steps

### 15.10 Documentation sync and closure

15.10.1 Update `docs/product/frontend-screens.md` so `/quests/:id/edit` is documented as a full admin content editor rather than only a basic metadata form — implemented:

- the screen spec now describes the active inline question/answer editor together with the publish-readiness warning layer
  15.10.2 Update `docs/product/roles-capabilities.md` so question/answer management moves from staged future scope to the next active slice, and to implemented once the slice is finished — implemented:
- ADMIN question/answer management is now marked as implemented in the capability matrix
  15.10.3 Keep `docs/development/development-plan.md`, `docs/architecture/api-contract.md`, and schema/codegen artifacts in sync with the implemented FE slice `[codegen may be needed]` — implemented:
- `docs/architecture/api-contract.md` now documents the implemented question reorder semantics and clarifies that publish-safety remains a UI-only warning layer
- `docs/architecture/domain-model.md` now reflects gap-free question ordering, delete compaction, and the current multiple-correct-answer model
- schema/codegen artifacts remained unchanged for this sync because the GraphQL contract did not change in the publish-safety step
  15.10.4 Document any explicitly deferred follow-up separately (for example, answer ordering if we later decide that it is required)

**Deliverable (end of section 15):**

- ADMIN can fully manage quest questions and answers from `/quests/:id/edit`
- basic quest fields and content editor coexist on one screen
- question ordering is manageable in the UI
- answer correctness is editable in the UI
- product/docs no longer describe the questions/answers editor as only a staged future slice

## 16) Performance hardening and overfetch cleanup (deferred)

This section is intentionally deferred because the active `n+1` hardening for `Question._count` and `User._count` is already completed, and the remaining work is optimization rather than a functional blocker.

Codegen markers:

- `[requires codegen]` — this step changes FE `.graphql` documents and requires `nx gql:generate`

### 16.1 Audit baseline

16.1.1 Audit GraphQL operations/fragments against the actual fields rendered on current screens — implemented for the current FE overfetch-cleanup slice:

- `/quests/:id` active results block no longer requests redundant `questId` / `userId` fields that are not rendered or used in local state
- `/users/:id` active results list no longer requests redundant nested `quest.id`; the screen links via the already returned top-level `questId`
- generated FE documents were additionally slimmed for `/archive` and `/profile`: archive list no longer requests redundant relation id mirrors (`userId`, `questId`, `archivedById`) or `archivedBy.id`, and profile results no longer request redundant nested `quest.id`
  16.1.2 Audit Prisma `include` / `select` usage against the GraphQL selections they serve — implemented for the current backend audit slice; key findings recorded for the next slimming increments:
- `QuestResolver.questGraphqlInclude` currently overfetches for the current quest screens: the shared quest read model still loads `author` and `_count` more broadly than the current FE selections use (`author.role` plus `_count.results` / `_count.resultArchive` are not consumed on `/quests` or `/quests/:id`)
- `UserService.getUser()` currently overfetches for `user(id)`: it still loads nested active `results -> quest`, while the current `/users/:id` card reads only basic user fields and `_count`, and `_count` is already resolved separately via `UserCountLoader`
- `QuestResultResolver.questResultInclude` currently overfetches because one shared include (`user: true`, `quest: true`) serves multiple screens with narrower needs: `/quests/:id` needs only the user subset, `/users/:id` needs only the quest subset, and `myQuestTotalResults` does not need `user` at all
- `QuestResultResolver.questResultArchiveInclude` currently overfetches for `/archive` and `myQuestTotalResults`: the current FE uses only small relation subsets on `/archive`, while `myQuestTotalResults` does not need `user` or `archivedBy` in the current UI
  16.1.3 Keep this slice explicitly focused on overfetch / unnecessary reads; `n+1` hardening for `Question._count` and `User._count` is already covered in section 15 and should not be re-opened unless a new regression is found — implemented for the current audit slice: the audit stayed on read-model overfetch only and did not re-open the already completed `n+1` hardening

### 16.2 Quest read-model slimming

16.2.1 Revisit quest list/detail read models and remove unused counts/relations where the current screens do not consume them — implemented for the current quest read-model slice: `QuestResolver` no longer forces the full shared `author + _count` relation payload on every `questsPage`, `quest`, `questCreate`, `questUpdate`, and `questDelete` response; relation loading is now aligned with the GraphQL selection set actually requested by the client  
16.2.2 Review shared quest include/select helpers and keep only the fields needed by the current GraphQL contract for each screen-specific path — implemented for the current slice: the quest resolver now builds selection-aware Prisma include config, keeps `author` optional unless requested, and narrows `_count` to only the selected subfields instead of always loading `questions + results + resultArchive` together  
16.2.3 Preserve ADMIN/USER visibility rules and avoid changing the functional GraphQL contract while slimming backend reads — implemented for the current slice: draft visibility rules, ADMIN mutation behavior, and the public `Quest` GraphQL contract stayed unchanged; the work only reduced backend overfetch and is covered by updated `QuestResolver` unit tests

### 16.3 User read-model slimming

16.3.1 Revisit `UserService.getUser()` and related user read paths versus the fields actually requested by current FE operations — implemented for the current user read-model slice: the ADMIN `user(id)` path was re-checked against the current `/users/:id` document and store usage, which request only scalar user fields plus `_count`  
16.3.2 Stop loading nested relations that are not rendered on the current user screens — implemented for the current slice: `UserService.getUser()` no longer preloads nested active `results -> quest` data for the current user card screen, so the backend does not fetch unused result relations when resolving `user(id)`  
16.3.3 Keep `User._count` on the existing batched loader; this slice is about slimming reads, not changing the API surface — implemented for the current slice: `_count` continues to resolve through `UserCountLoader`, and the user GraphQL contract stayed unchanged while only the unnecessary backend read was removed

Status note:

- the next backend overfetch increment from the `16.1.2` audit is also now implemented in `QuestResultResolver`: active result reads are selection-aware for the current `/quests/:id` and `/users/:id` screens, archive reads stay aligned with the current `/archive` selection, `myQuestTotalResults` no longer loads unnecessary `user` / `archivedBy` relations for the current `/profile` feed, and the remaining loaded relations now use narrower nested scalar `select` payloads where the current GraphQL selections only need relation subsets

### 16.4 Frontend GraphQL cleanup

16.4.1 Remove no-longer-used fields from FE `.graphql` operations and fragments where the UI does not consume them `[requires codegen]` — implemented for the current FE overfetch-cleanup slice:

- first no-codegen increment is already applied for the manual active-result page queries on `/quests/:id` and `/users/:id`
- generated GraphQL documents are now also slimmed for `/archive` and `/profile`
  16.4.2 Keep FE strictly on generated GraphQL types after cleanup; no hand-written API DTOs on the web side — implemented for the current slice: cleanup stayed on generated GraphQL artifacts and existing typed stores; no hand-written FE API DTO layer was introduced  
  16.4.3 Re-run `nx gql:generate` after FE GraphQL document changes `[requires codegen]` — implemented: FE generated artifacts were regenerated after slimming the `.graphql` documents for `/archive` and `/profile`

### 16.5 Validation and rollout safety

16.5.1 Validate all optimized reads against the current screens — implemented for the current optimization slice:

- `/quests` — validated against `quests.query.graphql` + `QuestsListStore`: the screen still requests quest `author { id userName }` and `_count { questions }`, which matches the current selection-aware `QuestResolver` quest-list read model
- `/quests/:id` — validated against `quest.query.graphql` + `QuestCardStore` and the manual `QuestCardResultsPage` query in `quest-results.store.ts`: quest detail still needs `author { id userName email }` and `_count { questions }`, while the active results block now needs only the user subset it renders
- `/quests/:id/edit` — validated against `QuestDocument` usage in `quest-edit.ts`: the route still reuses the same quest metadata read path as `/quests/:id`, while question/answer editor reads go through the separate `questions` / `answers` screen-specific documents and were not regressed by the current overfetch cleanup
- `/users` — validated against `users.query.graphql` + `UsersListStore`: the screen reads only scalar user list fields and does not depend on any nested user relations
- `/users/:id` — validated against `user.query.graphql` + `UserDetailsStore` and the manual `UserActiveResultsPage` query in `user-results.store.ts`: the user card still needs only scalar user fields plus `_count`, and the active results block now pulls only the quest subset it renders
- `/archive` — validated against `quest-result-archives.query.graphql` + `ArchiveStore`: the archive screen continues to use only the narrowed `user`, `quest`, and `archivedBy` relation subsets now reflected in the selection-aware archive read model
- `/profile` — validated against `my-quest-total-results.query.graphql` + `ProfileResultsStore`: the profile feed still needs only `questId` plus `quest { title }`, which matches the current `myQuestTotalResults` slimming that drops unused `user` / `archivedBy`
- validation evidence for the current slice includes successful backend feature tests for optimized resolvers/services and successful workspace builds after the slimming changes
  16.5.2 Prefer small, screen-scoped increments over broad refactors — implemented for the current section execution: the optimization work was delivered as narrow, independently verifiable slices (`16.2` quest reads, `16.3` user reads, FE document cleanup, then `QuestResultResolver` slimming and validation) instead of one broad cross-cutting refactor  
  16.5.3 Treat this section as non-blocking technical hardening and do not let it delay active functional slices — implemented for the current section execution: the overfetch cleanup stayed constrained to contract-preserving read-model/doc slimming, was validated without reopening unrelated functionality, and is now complete enough to stop here and move the roadmap back to functional work

**Deliverable (end of section 16):**

- backend read models avoid obvious overfetch on the current screens
- FE GraphQL documents request only fields that the implemented UI actually consumes
- optimization work stays incremental and does not reopen already-closed `n+1` hardening without evidence of a regression

---

## 17) Incremental testing rollout

This block adds a dedicated, iterative testing track. The goal is not blanket coverage in one pass, but a steady increase in confidence around ACL, business rules, and critical user flows.

Approved tooling split for this rollout:

- FE unit/store/component tests: `Vitest`
- Web browser journeys: `Playwright`
- Backend unit/integration/API e2e: `Jest`

Codegen markers:

- no codegen is required for the current testing rollout baseline

### 17.1 Principles

17.1.1 Prefer narrow, high-signal test slices over broad low-value coverage bursts  
17.1.2 Unit tests go first; API e2e and Web e2e follow after the corresponding unit baseline is stable  
17.1.3 Prioritize regressions that can break security, ownership scoping, import/edit flows, and route-scoped state  
17.1.4 Add tests close to the owning lib/app so Nx boundaries remain visible in the test layout  
17.1.5 Treat tests as part of the implementation slice: when behavior changes, update the nearest relevant test set in the same increment  
17.1.6 Keep the testing source of truth synchronized between this plan and `docs/development/testing-strategy.md`

### 17.2 Unit rollout

17.2.1 Start with low-risk, high-value FE auth utility tests — implemented:

- `web-util-auth` token storage
- `web-util-auth` auth-user storage
- `web-util-auth` JWT payload parsing helpers
- `web-util-auth` login/return-url redirect helpers

  17.2.2 Expand FE auth unit coverage — implemented:

- `AuthSessionService`
- `LogoutService`
- route guards in `libs/web/util-auth`

  17.2.3 Continue FE auth unit coverage in the next micro-increment — implemented:

- `AuthStore` in `libs/web/data-access-auth`
- hydration baseline from persisted token + cached user
- hydrate de-duplication for concurrent callers
- login success / missing-token handling
- session reset on hydrate failure

  17.2.4 Continue with backend security and access rules — implemented:

- resolver ACL metadata tests for `QuestResolver`, `QuestResultResolver`, and `UserResolver`
- resolver ACL metadata tests for `QuestionResolver` and `AnswerResolver`, locking ADMIN-only question/answer CRUD that exposes `isCorrect`
- guard coverage for protected backend reads (`USER` + `ADMIN`) versus ADMIN-only mutations
- regression protection against accidental removal of `@UseGuards(GqlAuthGuard, RolesGuard)` or `@Roles(...)` on ACL-critical resolver methods
- auth follow-up coverage for `AuthResolver` / `AuthService` edge cases:
  - guard metadata lock for `login` throttling and authenticated `me` / `changeMyPassword`
  - failure propagation for JWT signing and password-change hash/update branches
- ownership-scoping regression coverage for `QuestResultResolver`:
  - `USER` result/archive reads ignore admin-only filters like `userId`, `archivedById`, relation-name filters, and keep current-user scoping authoritative
- admin mutation runtime regression coverage beyond metadata-only lock-down:
  - `QuestResolver` create/update paths remap late Prisma unique-title conflicts to stable `ConflictException`
  - `AnswerResolver` admin CRUD keeps secure defaults for `isCorrect` and ignores undefined update fields instead of mutating unexpected data

    17.2.5 Add FE feature-store coverage for route-scoped state and view-state persistence — implemented:

- `QuestsListStore`
- `QuestCardStore`
  - route-scoped `load()` state transitions for success and `NOT_FOUND`
  - pass-status CTA state and fallback messaging when availability lookup fails
  - delete pending/error cleanup so detail-page actions do not leave stale busy state behind
- `QuestPlayStore`
  - route-scoped `load()` branch for `AVAILABLE` versus `ALREADY_COMPLETED`
  - per-question confirmation gate before submit
  - submit payload mapping that keeps only valid selected answers and preserves server answer order for the mutation
- `QuestContentEditorStore`
  - snapshot `load()` that normalizes question/answer ordering into a stable view model
  - local question insert/move/delete reorder semantics before background refresh completes
  - `refresh()` branch that keeps current content visible and preserves expanded question context
- admin list/detail stores as they stabilize
  - `UsersListStore` route-scoped persistence and pagination now lock restored admin filters, trimmed query args, and synced page navigation
  - `UserDetailsStore` now locks trimmed route-id loading plus `ready` / `not-found` / `error` branches for admin detail routing
  - `ArchiveStore` now locks restored archive filters, trimmed query mapping, and persisted pagination changes for the archive route
  - `UserResultsStore` now locks trimmed route-id loading, user-scoped result queries, next-page navigation, and error-state mapping on the admin user detail route
  - `ProfileResultsStore` now locks restored profile-view persistence, client-side sorting, quest-option mapping, and `showMore` / error branches on `/profile`
  - `QuestResultsStore` now locks quest-card results branches for USER vs ADMIN, admin sorting/pagination, and reset/error behavior

    17.2.6 Add domain-focused unit tests for business rules that are expensive to validate only through UI flows — implemented:

- question ordering
- import validation / normalization
- scoring and pass-result behavior
- archive filtering / mapping helpers
- current micro-increment implemented:
  - `QuestionOrderService` regression test for update-order normalization below `1` so reordering to the start of the sequence stays locked down
  - `QuestImportService` regression test for Prisma unique-title conflict remapping to stable API `ConflictException`
  - `QuestService` scoring regression tests for strict exact-match pass semantics:
    - selecting only part of the correct answer set stays incorrect
    - selecting all correct answers plus any extra incorrect answer stays incorrect
    - submitting an answer id that does not belong to the evaluated question stays incorrect
  - `QuestResultResolver` regression test for ADMIN archive text-filter normalization (`trim` + ignore blank values) on relation-based filters

    17.2.7 Add FE GraphQL transport auth regression coverage — implemented:

- `libs/web/data-access-gql`
- `createAuthLink` now locks bearer-header injection only when a token exists and keeps existing `HttpHeaders` intact
- `createAuthErrorLink` now locks forced logout only for GraphQL `UNAUTHENTICATED` or HTTP `401` session-expiry signals when a token is present, while ignoring unrelated errors and already-logged-out states

    17.2.8 Add FE page-form regression tests around critical quest authoring flows — implemented:

- `libs/web/feature-quests`
- `QuestAdd` now locks trimmed create payload submission, draft-success navigation, and duplicate-title field mapping
- `QuestEdit` now locks route-scoped load/prefill, publish-readiness warning copy, trimmed publish payload submission, and duplicate-title save mapping

    17.2.9 Add FE import-page regression tests around preview/import behavior — implemented:

- `libs/web/feature-quests`
- `QuestImport` now locks local file validation before network calls, successful preview state hydration, and single-quest import navigation into edit mode

    17.2.10 Add FE admin/auth page-form regression bundle around user management and login — implemented:

- `libs/web/feature-admin`, `libs/web/feature-auth`
- `UserAdd` now locks trimmed create payload submission, duplicate-email field mapping, and password-visibility state toggling
- `UserEdit` now locks route-scoped form hydration, trimmed save payload submission, role-label state, and duplicate-email field mapping
- `Login` now locks successful login redirect via safe `returnUrl`, invalid-credentials error mapping, and password-visibility state toggling

    17.2.11 Add FE route-page shell regression bundle around quest browsing and profile actions — implemented:

- `libs/web/feature-quests`, `libs/web/feature-auth`
- `QuestsList` now locks constructor load, filter/sorting delegation, and dirty-controls auto-apply on panel collapse
- `QuestCard` now locks route-scoped dual-store loading, admin result-sorting delegation, and copy-link success feedback
- `QuestPlay` now locks route-scoped load plus answer-selection / confirm / submit action delegation
- `Profile` now locks constructor load, role-label derivation, filter/sorting/show-more delegation, and dirty-controls auto-apply on panel collapse

    17.2.12 Add FE admin page-shell regression bundle around directory/archive/detail actions — implemented:

- `libs/web/feature-admin`
- `Users` now locks constructor load, filter/sorting delegation, role-label rendering, and dirty-controls auto-apply on panel collapse
- `Archive` now locks constructor load, filter/sorting delegation, empty fallback labels, and dirty-controls auto-apply on panel collapse
- `UserCard` now locks route-scoped dual-store loading, pagination/reload delegation, archive dialog happy-path, and admin password-reset dialog happy-path

    17.2.13 Add FE app-edge and dialog regression bundle around routing fallbacks and destructive-confirm flows — implemented:

- `apps/web`, `libs/web/feature-admin`, `libs/web/feature-quests`
- `appRoutes` now lock root redirect, login-only matcher behavior, authenticated shell shape, and wildcard fallback
- `LandingRedirect` / `NotFound` now lock empty redirect-page rendering and stable 404 block rendering
- `AdminResetPasswordDialog` now locks cancel behavior, trimmed password submission, and whitespace-only validation
- `QuestDeleteDialog`, `QuestionDeleteDialog`, and `AnswerDeleteDialog` now lock rendered confirmation copy plus cancel/confirm close semantics

    17.2.14 Add shared FE UI regression bundle around reusable shell/state/result blocks — implemented:

- `libs/web/ui`
- `AppShell` now locks admin-only navigation visibility, mobile/desktop sidenav behavior, theme-toggle derivation, and manual logout delegation
- `PageHeader` and `EmptyState` now lock projected action slots together with their primary copy inputs
- `ErrorBlock`, `LoadingBlock`, and `NotFoundBlock` now lock retry/loading/404 presentation contracts used across pages
- `ResultCard` now locks result meta rendering, optional action-link presence, and archive-request behavior including the disabled branch

    17.2.15 Add cross-cutting provider/decorator regression bundle around auth wiring and shared GraphQL contracts — implemented:

- `libs/web/data-access-auth`, `libs/web/data-access-gql`, `libs/api/util-authz`
- `provideWebDataAccessAuth` now locks `AUTH_SESSION -> AuthStore` aliasing through environment providers
- `GRAPHQL_ENDPOINT` and `QUEST_RESULT_ARCHIVE_CREATE_MUTATION` now lock the default `/api/graphql` endpoint and the stable archive mutation document shape
- `Roles` and `CurrentUser` now lock authz metadata storage and GraphQL `req.user` extraction behavior used by resolver ACL wiring

    17.2.16 Add backend auth/config plumbing regression bundle around modules, decorators, DTO contracts, and public APIs — implemented:

- `libs/api/feature-auth`, `libs/api/feature-config`, `libs/api/util-authz`
- `ThrottleLogin` now locks login-specific throttler metadata, and auth DTO contracts now lock the expected string field metadata for GraphQL payload/input classes
- `FeatureAuthModule` now locks Prisma/Passport/JWT module wiring together with exported auth providers, while `ApiConfigModule` now locks global ConfigModule bootstrap with cached env loading
- backend public API surfaces for `api-feature-auth`, `api-feature-config`, and `api-util-authz` now lock their exported module/decorator/type entrypoints

    17.2.17 Add backend module-wiring regression bundle around Prisma, feature entrypoints, DTO metadata, and root app bootstrapping — implemented:

- `apps/api`, `libs/api/data-access-prisma`, `libs/api/feature-quests`, `libs/api/feature-results`, `libs/api/feature-users`
- `PrismaModule` now locks `PrismaService` plus `PRISMA` alias wiring and exported backend entrypoints
- `FeatureQuestsModule`, `FeatureResultsModule`, and `FeatureUsersModule` now lock Prisma import wiring, resolver/service provider sets, and their library public API surfaces
- representative DTO contract specs now lock GraphQL field metadata across quest/result/user slices, and `AppModule` now locks GraphQL root config, throttling bootstrap, feature imports, and `HealthController` registration

    17.2.18 Add backend generated-export regression sweep around Prisma sub-entrypoints and DTO barrels — implemented:

- `libs/api/data-access-prisma`, `libs/api/feature-users`
- `api-data-access-prisma` now locks generated `gql` and `prisma-client` sub-entrypoints, including stable runtime enums and `PRISMA` token identity
- `feature-users` now locks the DTO barrel export surface so admin/user input and paging contracts stay available through a single import boundary

    17.2.19 Add frontend GraphQL runtime regression bundle around Apollo provider bootstrap, generated document lookup, and fragment-masking helpers — implemented:

- `libs/web/data-access-gql`
- `provideWebDataAccessGql` now locks Apollo bootstrap against the configured GraphQL endpoint, `HttpLink.create(...)`, and `InMemoryCache` wiring in `APOLLO_OPTIONS`
- generated `gql()` lookup now locks stable mapping from known GraphQL operation source strings to typed document nodes while keeping safe `{}` fallback for unknown sources
- generated fragment-masking helpers now lock `makeFragmentData`, `useFragment`, and deferred-fragment readiness checks used by current codegen helpers
- the library public API surface now also locks exported GraphQL runtime helpers/documents such as `gql`, `useFragment`, and `LoginDocument`

    17.2.20 Add quest-editor UI regression bundle around the admin content-editor subtree — implemented:

- `libs/web/feature-quests`
- `QuestContentEditorSection` now locks create-action labeling, next-order derivation, expanded-question cleanup, and trimmed question-create submission with post-refresh expansion
- `QuestionRow`, `QuestionDetailsBlock`, and `QuestionRowHeader` now lock row-level event forwarding plus delegation to nested answer-create focus/scroll helpers
- `CreateQuestionPanel` and `CreateAnswerPanel` now lock cancel/submit events together with imperative focus/scroll/reset helpers used by the editor shell
- `QuestionEditForm` and `AnswerEditForm` now lock edit action outputs, and answer-form matcher behavior stays touch-only for inline validation UX

    17.2.21 Add shared frontend route/provider regression bundle around app config, web-ui providers, and feature route entrypoints — implemented:

- `apps/web`, `libs/web/ui`, `libs/web/feature-auth`, `libs/web/feature-admin`, `libs/web/feature-quests`
- `appConfig` now locks branded title-strategy behavior so route titles resolve to `<route> — Квесты` with stable fallback to the base app title
- `provideWebUi` now locks theme initialization, shared `MatPaginatorIntl` wiring, and stable snackbar defaults used across frontend feature slices
- `QaCardComponent` now locks plain content projection so shared card wrappers keep rendering feature content without extra behavior
- `authRoutes`, `adminRoutes`, and `questsRoutes` now lock route order, component bindings, guards, and titles across the lazy frontend entrypoints

    17.2.22 Add frontend GraphQL document regression bundle around generated auth/profile/quest/user/archive operations — implemented:

- `libs/web/data-access-gql`
- auth/profile typed documents now lock stable printed contracts for `Login`, `Me`, and `MyQuestTotalResults`
- quest typed documents now lock answer/question admin fragments together with quest list/detail, pass-status, pass, and import document shapes
- user/archive typed documents now lock admin user CRUD mutations, user list/detail reads, and archive-list fragment/query structure used by the frontend data layer

    17.2.23 Add shared utility/contract regression bundle around frontend error mappers and auth/prisma token contracts — implemented:

- `libs/web/feature-admin`, `libs/web/feature-quests`, `libs/web/util-auth`, `libs/api/data-access-prisma`, `libs/api/util-authz`
- admin form error helpers now lock duplicate-field resolution, not-found detection, and fallback message extraction across nested GraphQL/network error shapes
- quest Apollo error helpers now lock duplicate-title resolution, auth/not-found/already-completed detection, and fallback message extraction across nested transport error shapes
- auth session/logout contracts now lock stable injection-token names together with `manual` / `expired` logout reasons and runtime-facing signal port shape
- Prisma/auth shared backend tokens and types now lock stable `PRISMA` symbol identity plus aligned `JwtPayload` / `RequestUser` identity contracts used by guards and resolvers

    17.2.24 Expand backend DTO contract regression bundle across auth/users/quests/results GraphQL metadata and defaults — implemented:

- `libs/api/feature-auth`, `libs/api/feature-users`, `libs/api/feature-quests`, `libs/api/feature-results`
- auth DTO contracts now also lock runtime payload/input shapes in addition to existing GraphQL metadata for login and password flows
- users DTO contracts now also lock `userName` / `role` / `newPassword` metadata, filter/page wiring, and stable enum/default behavior for ordering/page payloads
- quests DTO contracts now also lock question/answer CRUD metadata, pass/import preview DTOs, `questForPass` shapes, and stable enum/default behavior for ordering and pass-status availability
- results DTO contracts now also lock score/text archive filters, active/archive page metadata, `myTotalResults` args, and default descending ordering for active/archive result lists

    17.2.25 Add e2e infrastructure regression bundle around support hooks and Playwright baseline config — implemented:

- `apps/api-e2e`, `apps/web-e2e`
- `api-e2e` now has a lightweight unit-style `test` target for support hooks, locking `global-setup` host/port waiting plus `global-teardown` port cleanup and shared teardown message wiring
- `web-e2e` now has a lightweight unit-style `test` target for Playwright config, locking the stability-first `workers: 1` baseline, local web-server wiring, `BASE_URL` override behavior, and the current cross-browser project set
- root workspace `npm test` now includes these e2e support/config regression checks together with the existing app/lib unit suites

    17.2.26 Add workspace coverage-report baseline for real coverage visibility — implemented:

- root workspace scripts now expose `npm run test:coverage`, `test:coverage:unit`, `test:coverage:api`, `test:coverage:web`, and `test:coverage:e2e`
- `Vitest` coverage now includes the real frontend source set instead of reporting only loaded files, while excluding specs and generated GraphQL runtime artifacts from the baseline
- `Jest` coverage now uses a shared `collectCoverageFrom` baseline plus `json-summary` / `html` / `lcov` reporters so backend/shared projects can be compared consistently without thresholds yet
- the coverage-report baseline is intentionally visibility-first: it helps identify real branch/file gaps before we decide whether threshold gates are worth enforcing

    17.2.27 Expand `web-data-access-auth` unit coverage around auth-session edge cases and API boundaries — implemented:

- `AuthStore` now locks token-rotation safety so stale `me` hydration responses cannot overwrite a newer token state
- `AuthStore` now locks explicit `setToken` / `clearToken` session transitions, including cached-user cleanup and immediate UI unblocking on logout/reset
- `AuthStore` now locks the ready-state `ensureHydrated()` fast path so repeated callers do not re-query `me` after a successful hydration
- `AuthStore` now locks `loginState` cleanup when the login mutation fails before hydration begins
- `web-data-access-auth` public API now also locks that `AuthStore` stays internal while `provideWebDataAccessAuth` remains the only exported entrypoint

    17.2.28 Expand `apps/web` + `web-data-access-auth` + `web-data-access-gql` unit coverage around bootstrap, lazy-route loading, and GraphQL transport edges — implemented:

- `apps/web`
- `main` now locks `bootstrapApplication(App, appConfig)` success/error handling without relying on brittle module-instance identity checks
- `appRoutes` now also lock lazy `loadChildren()` bundles for auth, quest, and admin entrypoints in addition to the existing shell/404 route shape checks
- `libs/web/data-access-auth`
- `AuthStore` now also locks the `me: null` hydration branch so invalid persisted sessions are fully cleared, and concurrent `ensureHydrated()` callers share the same in-flight query
- `libs/web/data-access-gql`
- `provideWebDataAccessGql` now also locks `ApolloLink.from(...)` composition plus default `/api/graphql` fallback when `GRAPHQL_ENDPOINT` is not overridden
- `auth-error-link` now also locks `statusCode: 401` session-expiry handling and the guarded malformed-GraphQL-errors branch where the transport payload has no usable `errors[]`

    17.2.29 Expand frontend app-shell and auth-transport unit coverage around blocking-session UI and header-rewrite edges — implemented:

- `apps/web`
- `App` now locks both root-shell branches: routed content when the session is ready and the blocking loading state while `shouldBlockUi()` is true during restore
- `provideAppAuthLogoutHandler` now also locks stable `AUTH_LOGOUT_HANDLER` provider identity alongside the existing expired/manual logout side-effect checks
- `libs/web/data-access-gql`
- `auth-link` now also locks stale `Authorization` header replacement while preserving unrelated `HttpHeaders`
- `auth-link` now also locks the no-token fast path for non-`HttpHeaders` context, proving transport metadata stays untouched when no auth session exists

    17.2.30 Expand `web-feature-auth` + `web-feature-admin` unit coverage around busy/error/cancel branches and route-driven detail resets — implemented:

- `libs/web/feature-auth`
- `Login` now also locks throttling error mapping, the busy-state submit guard, and theme-toggle state/ARIA-label behavior
- `Profile` now also locks admin role labeling, fallback quest-option hydration for a selected quest outside the current option set, and the clean-collapse branch where controls do not auto-apply
- `libs/web/feature-admin`
- `UserCard` now also locks empty-route reset behavior for both stores, archive-dialog cancel handling, archive failure messaging, previous-page fallback after archiving the last item on a page, blank password dialog handling, and password-reset failure messaging

    17.2.31 Expand `web-feature-quests` unit coverage around card/import/authoring edge cases and route-driven resets — implemented:

- `libs/web/feature-quests`
- `QuestCard` now also locks empty-route reset behavior, draft-only copy-link rejection, delete-dialog cancel/success branches, archive-dialog cancel handling, previous-page fallback after archiving the last visible result, and the precise archive failure message when the backend does not confirm transfer
- `QuestPlay` now also locks empty-route reset behavior and the empty-answer helper branch used by radio-question rendering
- `QuestImport` now also locks oversize-file rejection, empty-file warning, preview null-payload failure handling, multi-quest import navigation back to `/quests`, and preview issue/status formatting helpers for warning/error states
- `QuestAdd` now also locks whitespace-only preflight validation and generic non-duplicate create failures at the page-level error message
- `QuestEdit` now also locks load-time not-found handling, generic save-failure messaging, and the explicit content-missing reset path triggered by the embedded editor section

    17.2.32 Expand shared frontend coverage across `web-ui` + `web-util-auth` runtime helpers — implemented:

- `libs/web/ui`
- `QaCompactPaginatorComponent` now also locks custom labels/ARIA/title rendering together with disabled navigation semantics when movement is unavailable
- `QaResultArchiveDialogComponent` now also locks dialog data rendering and the optional-subtitle branch where the secondary line is omitted entirely
- `QaToastService` now also locks explicit custom-action overrides for error toasts without losing the shared error styling/config
- `ThemeService` now also locks the storage-write failure branch, proving theme changes still apply even when persistence throws
- `libs/web/util-auth`
- `LogoutService` now also locks the no-optional-handler branch and propagates the final `navigateByUrl` boolean result after logout
- auth guards now also explicitly lock `ensureHydrated()` execution for `guestOnlyGuard` and `adminOnlyGuard`, not only for the redirect decisions themselves

    17.2.33 Expand frontend root-entrypoint coverage across shared/data-access/feature barrels — implemented:

- `libs/web/data-access-gql`
- root `src/index.ts` now locks re-exported GraphQL bootstrap, generated runtime helpers, and document surface from a single public barrel
- generated `src/lib/generated/index.ts` now also locks the fragment-helper barrel so `useFragment` / `makeFragmentData` / `isFragmentReady` stay aligned with `gql`
- `libs/web/feature-admin`, `libs/web/feature-auth`, and `libs/web/feature-quests`
- each root `src/index.ts` now locks the intended route export together with the current legacy placeholder/component surface
- `libs/web/ui` and `libs/web/util-auth`
- both root `src/index.ts` barrels now lock their shared export surfaces end to end, including cross-feature components, providers, contracts, services, redirects, and guards

    17.2.34 Expand weakest frontend branch coverage across `web-feature-auth` + `web-feature-admin` runtime edges — implemented:

- `libs/web/feature-auth`
- `ProfileResultsStore` now also locks invalid persisted-view normalization, reset-to-default persistence, missing-payload failure handling, selected-quest fallback from result items, and stale-request-token protection
- `Profile` now also locks empty-target filter fallback, additional sorting branches, default summary/highlight copy, and generic selected-quest fallback labeling when the title is unavailable
- `libs/web/feature-admin`
- `UserResultsStore` now also locks previous-page/page-size paging branches, redundant paging no-op paths, explicit reset behavior, and null-page payload error handling
- `Archive` now also locks non-Enter filter behavior, extra sorting branches, paging/refresh delegation, and default summary/highlight labels when archive controls remain untouched
- `Users` now also locks non-Enter filter behavior, extra role/sorting branches, paging/select-user delegation, and default summary/highlight labels for the untouched list view

    17.2.35 Expand `web-feature-quests` + `web-data-access-gql` coverage around list/import UI branches and generated runtime helpers — implemented:

- `libs/web/feature-quests`
- `QuestsList` now also locks admin subtitle/status summaries, default labels for the user baseline, extra sorting/draft-filter branches, paging/select delegation, and the clean expanded-controls branch
- `QuestAdd` now also locks required-field validation copy and clearing of duplicate-title API errors after the user edits the field again
- `QuestImport` now also locks success-status copy, preview collection helpers, tracking helpers, file-picker/drop-zone interaction branches, clear/reset behavior, no-op preview/import guards, and null import-payload failure handling
- `libs/web/data-access-gql`
- generated `gql()` now also locks another known typed document lookup (`QuestsDocument`) beyond auth-only operations
- generated fragment-masking helpers now also lock nullable/readonly `useFragment` branches and the deferred-metadata path where the fragment name is absent from the query metadata map

    17.2.36 Expand weakest `web-feature-quests` editor branches across content-store runtime and editor-section orchestration — implemented:

- `libs/web/feature-quests`
- `QuestContentEditorStore` now also locks refresh rethrow behavior with preserved content, downward reorder branches, blank/same quest-id handling, collapse no-op semantics, stale in-flight load protection, and initial load error-state mapping
- `QuestContentEditorSection` now also locks blocked create-panel toggles, not-found propagation during question creation, refresh-fallback info messaging after successful saves, inline answer-update error mapping, and question-delete cancel behavior

    17.2.37 Expand remaining editor UI helper branches across create panels and nested row/detail delegates — implemented:

- `libs/web/feature-quests`
- `CreateQuestionPanel` now also locks early no-op `scrollIntoView()` / `focusTextInput()` calls before `ViewChild` refs are available
- `CreateAnswerPanel` now also locks missing child-ref no-op behavior plus the touched-only matcher branches for valid and `null` controls
- `QuestionRow` now also locks safe no-op behavior when nested detail refs are not initialized yet
- `QuestionDetailsBlock` now also locks safe no-op behavior when the nested answer-create panel is absent and default false branches for empty editing/deleting ids

    17.2.38 Expand `web-feature-quests` runtime branch coverage across play/results stores and quest-card orchestration — implemented:

- `libs/web/feature-quests`
- `QuestPlayStore` now also locks blank-id local failures, unauthenticated and not-found load mapping, pre-confirm validation, pre-ready submit guard, and submit-time `already completed` / unauthenticated branches
- `QuestResultsStore` now also locks USER no-op behavior for admin-only controls, redundant paging no-op paths, reset-view reload, null-page payload failure handling, and reset/reload idle semantics without a quest id
- `QuestCard` now also locks default summary/highlight copy, explicit reload/apply/reset/pagination delegation, unknown sorting fallback, clipboard fallback branches, delete guard/error branches, and archive reload-vs-previous-page behavior with reason forwarding

    17.2.39 Expand `QuestContentEditorSection` branch coverage across editor-state orchestration and CRUD happy-paths — implemented:

- `libs/web/feature-quests`
- `QuestContentEditorSection` now also locks expanded-question summary helpers, full collapse cleanup across nested editor state, question-edit bootstrapping/toggle-off behavior, answer-create panel orchestration, trimmed question/answer submit happy-paths, answer-create not-found propagation, and successful answer-delete refresh/toast behavior for correct answers

    17.2.40 Expand remaining quest-editor leaf component coverage across template states and nested rendering branches — implemented:

- `libs/web/feature-quests`
- `CreateQuestionPanel` now also locks rendered quest/order meta, inline validation and submit error copy, plus idle-vs-loading submit button states
- `CreateAnswerPanel` now also locks rendered question meta, checkbox state, submit-error rendering, and disabled/loading submit branches triggered by parent work flags
- `QuestionRow` now also locks collapsed-vs-expanded rendering so the nested details block only appears when the row is opened
- `QuestionDetailsBlock` now also locks empty-answer copy, default action labels, active edit/create/delete template branches, and disabled action states during pending work
- `QuestionRowHeader`, `QuestionEditForm`, and `AnswerEditForm` now also lock their visible summary/meta copy together with expanded/loading/default button-state branches

    17.2.41 Expand quest authoring runtime coverage across `QuestEdit` publication states and `QuestContentEditorStore` mutation flows — implemented:

- `libs/web/feature-quests`
- `QuestEdit` now also locks pending/ready/published warning publication-readiness states, duplicate-title API-error cleanup after further edits, blank trimmed-field submit guards, stale route-load protection, and empty-route local not-found handling
- `QuestContentEditorStore` now also locks question create/update mutation flows with local reorder/expansion, answer create/update/delete mutation flows with normalized answer ordering, successful question delete compaction, and stable fallback errors for missing mutation payloads

    17.2.42 Expand `QuestContentEditorSection` runtime coverage across remaining editor orchestration and delete/update branches — implemented:

- `libs/web/feature-quests`
- `QuestContentEditorSection` now also locks explicit reload delegation, create-panel open/close seeding, generic question-create inline error mapping, answer-edit bootstrapping/toggle-off behavior, answer-update success and not-found branches, successful question-delete cleanup across nested editor state, and generic delete-failure toast mapping for both question and answer flows

    17.2.43 Expand remaining weak `web-ui` runtime branches across shell, state blocks, dialogs, cards, paginator, and shared services — implemented:

- `libs/web/ui`
- `AppShell` now also locks regular-user navigation visibility, mobile-shell rendering, support footer wiring, and dark-theme toggle labels/icons
- `QaCompactPaginator`, `QaErrorBlock`, `QaResultArchiveDialog`, and `QaResultCard` now also lock no-op/fallback branches for absent actions or invalid input together with optional subtitle/message/action rendering and custom aria/title metadata
- `ThemeService` and `QaToastService` now also lock non-persisting init behavior, additional action/default combinations, and the remaining shared runtime defaults used across the frontend shell

    17.2.44 Finish the last low-yield `web-ui` runtime gaps before shifting focus to e2e — implemented:

- `libs/web/ui`
- `QaListControlsPanel` now also locks expanded heading/description rendering, custom action labels, active-filter indicator copy, disabled expanded-state actions, and custom collapsed-label wiring
- `QaResultCard` now also locks archive-only and link-only action layouts, default archive/link aria-title metadata, and stable `RouterLink` binding for array commands

### 17.3 API e2e rollout

17.3.1 Keep `apps/api-e2e` focused on contract-critical flows instead of trying to mirror every resolver  
17.3.2 First API e2e wave:

- login success / failure
- `me` with valid auth
- unauthenticated access rejection
- USER ownership scoping for results
- ADMIN global access for the same area
- current micro-increment implemented:
  - `apps/api-e2e` now uses GraphQL contract tests instead of the default `/api` smoke
  - seeded auth flow coverage locks `login` success/failure plus authenticated and unauthenticated `me`
  - `questResultsPage` e2e locks USER ownership scoping by proving admin-only `userId` filters are ignored for USER callers
  - the same `questResultsPage` area now also proves ADMIN global access by returning results from multiple users in one read

    17.3.3 Second API e2e wave:

- quest pass flow
- admin quest create/update basics
- archive creation and archive list read flow
- import happy-path and blocking validation path
- current micro-increment implemented:
  - `apps/api-e2e` now locks the published-user `quest pass flow` end to end against seeded data
  - the flow proves `questPassStatus` transition from `AVAILABLE` to `ALREADY_COMPLETED`
  - `questForPass` and `questPass` are now covered together, including persisted result creation and stable rejection of a repeated second pass
  - admin quest CRUD basics are now covered through an `ADMIN` create → update → publish path
  - the same e2e path proves new quests start as drafts, trim titles on create/update, and stay hidden from `USER` reads until published
  - archive flow is now covered through `USER` result creation → `ADMIN` archive mutation → archive list reads for both `ADMIN` and the owning `USER`
  - the same e2e path proves the archived result disappears from active results after the transaction and keeps archive reason / ownership metadata readable
  - import flow is now covered through `ADMIN` preview → import happy-path with normalized draft creation and `USER` draft invisibility checks
  - blocking validation is now covered through invalid import preview output plus `questImport` rejection when domain validation errors are present

### 17.4 Web e2e rollout

17.4.1 Keep `apps/web-e2e` for a small number of full user journeys only

- infrastructure note:
  - `apps/web-e2e` currently runs with `Playwright workers = 1` to avoid flaky startup races between the shared web server and multi-browser parallel workers
  - revisit broader parallelism only after a dedicated web-e2e infrastructure hardening slice proves stable repeated green runs
    17.4.1.1 Dedicated web-e2e infrastructure hardening follow-up:
  - identify the concrete startup race between the shared web server and parallel browser workers
  - choose a stable serving model for browser e2e (`web:serve` vs prebuilt/static serving) and document the decision
  - return `apps/web-e2e` to parallel workers only after repeated green runs confirm the suite is no longer flaky
  - keep `workers: 1` as the fallback baseline until that hardening slice is complete
    17.4.2 First Web e2e wave:

- login and protected-route redirect behavior
- USER quest list → quest card → pass quest → result visibility
- current micro-increment implemented:
  - `apps/web-e2e` now covers guest redirect from a protected route to `/login` with preserved `returnUrl`
  - the same browser path now locks successful login redirect back to the requested protected route and persisted auth session hydration
  - authenticated users opening `/login` are now redirected back to `/profile` instead of seeing the guest page
  - `apps/web-e2e` now also covers the seeded `USER` browser flow from `/quests` to quest card, then to `/quests/:id/play`
  - the same scenario locks radio-answer confirmation, `questPass` payload shape, and persisted result summary on the pass page
  - after completion, the saved result is now proven visible both on the quest card and on `/profile`

    17.4.3 Second Web e2e wave:

- ADMIN quest create/edit basics
- ADMIN archive flow from quest/user detail pages
- quest import smoke flow (already present and should be kept green during later work)
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow for `/quests/add` -> quest card -> `/quests/:id/edit`
  - the same scenario locks draft-by-default creation, navigation from the quest card into edit mode, and publish toggle submission
  - outgoing `questCreate` / `questUpdate` payloads are now checked in-browser, including trimmed title/description values and `isDraft: false` on publish
  - archive flow from quest and user detail pages is now covered through seeded `ADMIN` browser journeys on `/quests/:id` and `/users/:id`
  - the same scenarios lock archive-dialog submission with and without a reason, active-result disappearance after mutation, and archive-page visibility for the transferred entries

    17.4.4 Admin user-management browser follow-up:

- ADMIN users list -> add user -> user card -> reset password -> edit user -> filtered list verification
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow from `/users` to `/users/add`, then to `/users/:id` and `/users/:id/edit`
  - the same scenario locks trimmed `adminCreateUser`, `adminResetPassword`, and `adminUpdateUser` payloads together with role changes on the user card
  - after editing, the flow now also proves the updated user is discoverable through users-list filters with the expected GraphQL filter payload

    17.4.5 Profile self-service browser follow-up:

- USER profile -> results list -> show more -> sort -> filter by quest -> open quest card
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `USER` browser flow on `/profile` with loaded identity data and paged result cards
  - the same scenario locks `show more`, client-visible sorting changes, quest filtering, and the corresponding `myQuestTotalResults` GraphQL args
  - after filtering, the browser path now also proves navigation from a profile result card to the linked quest page with the persisted latest-result state

    17.4.6 Self-service password-change follow-up:

- USER profile -> change password page -> successful save -> invalid-current-password error
- current micro-increment implemented:
  - `libs/web/feature-auth` now includes a dedicated `/profile/password` page wired into the protected auth routes and linked from `/profile`
  - the new screen now submits the generated `ChangeMyPasswordDocument` with local confirmation/whitespace validation and returns to `/profile` after success
  - the same slice now locks field-level mapping for invalid current password in both unit and browser coverage

    17.4.7 Archive browsing and filtering browser follow-up:

- ADMIN archive list -> pagination -> filters -> sorting -> linked user/quest navigation -> empty-state reset
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow on `/archive` with default archive-page rendering and Material paginator interactions
  - the same scenario locks outgoing `questResultArchivesPage` args for default load, page navigation, page-size change, and filtered/sorted archive queries
  - the archive browser path now also proves navigation from archive entries to the linked `/users/:id` and `/quests/:id` screens with persisted applied filters on return
  - an additional browser branch now locks archive empty-state rendering and reset back to the default list after an impossible filter

    17.4.8 Admin quest-catalog browser follow-up:

- ADMIN quests list -> paginator -> filters -> sorting -> quest card -> author link -> quest delete -> filtered return state
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow on `/quests` with default admin catalogue rendering and Material paginator interactions
  - the same scenario locks outgoing `questsPage` args for default load, page navigation, page-size change, filtered draft-only admin queries, and post-delete catalogue refresh
  - the browser path now also proves navigation from an admin-filtered quest card to the linked `/users/:id` author page and back to the persisted filtered catalogue
  - an additional branch now locks quest-catalog empty-state rendering, admin CTAs (`Импортировать`, `Добавить квест`), and reset back to the default catalogue after an impossible filter

    17.4.9 Admin user-browser follow-up:

- ADMIN users list -> paginator -> filters -> user card -> active-results pagination -> linked quest navigation -> empty-state reset
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow on `/users` with default admin list rendering and Material paginator interactions
  - the same scenario locks outgoing `usersPage` args for default load, page navigation, page-size change, filtered user-only queries, and user-card entry from the filtered list
  - the browser path now also proves active-results pagination on `/users/:id`, outgoing `questResultsPage` args, page-size changes, and navigation from a result card to the linked `/quests/:id`
  - an additional branch now locks users-list empty-state rendering, the `Добавить пользователя` CTA, and reset back to the default list after an impossible filter

    17.4.10 Admin quest content-editor browser follow-up:

- ADMIN quest edit -> inline question create/update/delete -> inline answer create/update/delete -> readiness state transitions
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow on `/quests/:id/edit` through the inline content editor without leaving the page
  - the same browser path locks trimmed `QuestionCreate`, `QuestionUpdate`, `QuestionDelete`, `AnswerCreate`, `AnswerUpdate`, and `AnswerDelete` payloads from the real UI controls
  - the journey now also proves publication-readiness transitions from an empty quest to “question without answers”, then to “ready”, and back again after answer/question deletion
  - confirm dialogs for answer/question deletion are now exercised in-browser together with success toasts and the final empty-editor state

    17.4.11 User quest-catalog browser follow-up:

- USER quests list -> paginator -> filters -> sorting -> quest card -> return to filtered list -> empty-state reset
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `USER` browser flow on `/quests` with default user catalogue rendering and Material paginator interactions
  - the same browser path locks outgoing `questsPage` args for default load, page navigation, page-size change, title filtering, and title-desc sorting without any admin-only filters
  - the journey now also proves navigation from the filtered user catalogue to `/quests/:id` and back again while preserving the applied list state
  - an additional branch now locks user-side catalogue empty-state rendering and reset back to the default list after an impossible filter, while confirming admin-only CTAs stay hidden

    17.4.12 Admin quest-results browser follow-up:

- ADMIN quest card -> results paginator -> page-size change -> sorting -> linked user navigation -> reset -> empty-results branch
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow on `/quests/:id` as a result-browser screen, not only as an archive or delete entry point
  - the same browser path locks outgoing `questResultsPage` args for default load, page navigation, page-size change, score-based sorting, and reset back to the default completedAt ordering
  - the journey now also proves navigation from a quest result card to the linked `/users/:id` page and then back into the quest card workflow
  - an additional branch now locks the admin empty-results state on the quest card when the selected quest has no completed passes

    17.4.13 Admin import-to-publish browser follow-up:

- ADMIN import page -> preview -> import -> edit imported draft -> publish -> quest card
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `ADMIN` browser flow from `/quests/import` through preview/import and into `/quests/:id/edit`
  - the same browser path locks outgoing `QuestImportPreview`, `QuestImport`, and `QuestUpdate` payloads, including trimmed title/description and `isDraft: false` on publish
  - the imported quest is now also proven editable immediately after import with the expected questions/answers loaded into the inline editor section
  - the journey finishes on `/quests/:id`, proving the imported draft becomes a published quest card with a live start CTA after the edit step

    17.4.14 App-shell navigation and logout browser follow-up:

- USER shell navigation -> quests -> profile/password -> logout with session cleanup
- ADMIN shell navigation -> quests -> users -> archive -> brand return to profile
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `USER` browser flow across protected shell routes, including `/profile`, `/quests`, and `/profile/password`
  - the same browser path proves USER-only navigation hides admin menu items and clears `qa.token`, `qa.me`, and persisted view-state keys on logout
  - a companion `ADMIN` browser flow now locks role-based menu visibility for `/users` and `/archive`, plus navigation through these screens and return to `/profile` via the shell brand
  - the shell journey also verifies the expected default GraphQL requests behind profile, quests, users, and archive entry points

    17.4.15 ACL route-handling browser follow-up:

- USER direct access to admin-only routes -> safe redirect to `/profile`
- guest direct access to admin-only routes -> `/login?returnUrl=...`
- 404 page -> recovery via home action for guest and authenticated user
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `USER` browser flow for direct opens of `/users`, `/users/add`, `/users/:id`, `/users/:id/edit`, `/archive`, `/quests/add`, `/quests/import`, and `/quests/:id/edit`
  - the same browser path proves `USER` callers are redirected back to `/profile` before admin data loads, so admin-only page queries stay untouched
  - a guest follow-up now locks `returnUrl` preservation for direct admin-only deep links under `/users/*` and `/quests/import`
  - the browser suite now also covers the shared 404 recovery path, including return from the not-found page to `/login` for guest users and to `/profile` for authenticated users

    17.4.16 Draft quest visibility and preview-pass browser follow-up:

- USER direct access to draft quest card/play -> `not found`
- ADMIN draft quest card -> preview-only CTA state
- ADMIN draft quest play -> non-persisted preview result
- USER already-completed published play route -> completion state
- current micro-increment implemented:
  - `apps/web-e2e` now covers the seeded `USER` browser flow for direct opens of draft `/quests/:id` and `/quests/:id/play`, both ending in the expected not-found state
  - the same slice now proves `ADMIN` can open a draft quest card, sees the draft badge and preview-specific hint, but does not get a copyable public play link
  - a companion `ADMIN` journey now covers direct preview passing of a draft quest through `/quests/:id/play`, including a non-persisted result and return back to the draft quest card
  - the flow also locks the `ALREADY_COMPLETED` state for a published quest opened directly on `/quests/:id/play`

    17.4.17 View-state persistence browser follow-up:

- USER `/quests` reload -> keep applied filter/sort/page-size
- ADMIN `/archive` reload -> keep applied filter/sort/page-size
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `USER` browser flow on `/quests` where the applied title filter, title sorting, and larger page size survive a hard reload
  - the same browser path now locks that the first GraphQL request after reload is driven by the persisted `qa.view.quests` state instead of falling back to defaults
  - a companion `ADMIN` browser flow now covers `/archive` with applied user/archive-reason filters, score sorting, and enlarged page size surviving a hard reload
  - the admin branch also proves the first archive-page query after reload is restored from persisted view-state, not rebuilt from default controls

    17.4.18 Completed-quest re-entry browser follow-up:

- USER `/profile` -> open already completed quest -> quest card latest-result state -> blocked `/play` -> return to `/profile`
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `USER` browser flow from `/profile` into a quest that already has a saved result
  - the same journey now proves the quest card shows the latest own result together with the disabled `Уже пройден` CTA and the completed-state hint
  - the browser path then opens `/quests/:id/play` directly and locks the `ALREADY_COMPLETED` screen with the persisted result id
  - the flow finishes with a return to `/profile`, proving the completed quest remains discoverable through the user results feed

    17.4.19 Retryable error-state browser follow-up:

- USER `/quests` initial load error -> retry -> ready state
- USER `/profile` results load error -> retry -> ready state
- ADMIN `/archive` initial load error -> retry -> ready state
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `USER` browser flow where `/quests` first lands in the shared retryable error state and then recovers into a ready catalogue after clicking `Повторить`
  - the same follow-up now proves `/profile` keeps the profile shell visible while the results block goes through an error -> retry -> ready transition
  - a companion `ADMIN` path now covers `/archive` with an initial archive-page failure followed by successful recovery through the shared retry CTA
  - all three branches now lock user-visible error copy plus the repeated GraphQL call triggered by the retry action

    17.4.20 Theme persistence browser follow-up:

- USER shell theme toggle -> hard reload -> logout -> `/login` with persisted theme
- ADMIN persisted dark theme -> `/archive` -> switch back to light -> hard reload
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `USER` browser flow where the shell theme toggles from the default light mode to dark and survives a hard reload on `/profile`
  - the same journey now proves logout clears the auth session while keeping the persisted `qa.theme` value and dark document classes visible on `/login`
  - a companion `ADMIN` browser path now starts from a persisted dark theme on `/archive`, switches back to light through the real shell toggle, and keeps the light mode after reload
  - both branches now lock the actual document-class contract (`theme-light` / `theme-dark` + Tailwind `dark`) together with `localStorage` persistence

    17.4.21 Auth-expiration handling browser follow-up:

- USER `/quests` with expired session -> `/login?returnUrl=/quests`
- ADMIN `/archive` with expired session -> `/login?returnUrl=/archive`
- protected bootstrap hydration failure on `/profile/password` -> `/login?returnUrl=/profile/password`
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `USER` browser flow where `Quests` returns GraphQL `UNAUTHENTICATED` and the shell redirects to `/login` with the original protected route preserved as `returnUrl`
  - the same slice now proves auth-expiration cleanup clears `qa.token`, `qa.me`, and persisted view-state keys while keeping unrelated persisted theme state intact
  - a companion `ADMIN` browser path now covers the network-level `401` branch on `/archive`, proving the same logout-and-redirect behavior for HTTP unauthorized responses
  - the follow-up also locks bootstrap `me` hydration failure on `/profile/password`, ensuring the protected page never becomes usable before the app redirects to `/login?returnUrl=...`

    17.4.22 Login error-handling browser follow-up:

- guest `/login` invalid credentials -> inline auth error
- guest `/login` rate limit -> retryable stay-on-page error
- guest `/login` generic API failure -> fallback error copy with public theme toggle still usable
- current micro-increment implemented:
  - `apps/web-e2e` now covers invalid-credentials login failure on the real `/login` page, including preserved `returnUrl`, field values, and unchanged anonymous session storage
  - the same browser slice now covers rate-limited login attempts, proving the user stays on `/login`, sees the dedicated throttling copy, and can submit again later from the same screen
  - a companion branch now covers generic API/login transport failure with the public-page fallback error copy instead of auth-specific wording
  - the login error follow-up also proves the guest theme toggle remains usable after a failed submit and still persists the public `qa.theme` state

    17.4.23 Admin form conflict-error browser follow-up:

- ADMIN `/users/add` duplicate email -> inline field error
- ADMIN `/users/:id/edit` duplicate userName -> inline field error
- ADMIN `/quests/add` duplicate title -> inline field error
- ADMIN `/quests/:id/edit` duplicate title -> inline field error
- current micro-increment implemented:
  - `apps/web-e2e` now covers duplicate-email handling on `/users/add`, proving the create form stays on the same route, keeps entered values, and maps the conflict to the email field instead of a generic page error
  - the same browser slice now covers duplicate user-name handling on `/users/:id/edit`, proving the admin remains on the edit route with the field-level validation message and no unintended redirect
  - duplicate quest-title handling is now covered on both `/quests/add` and `/quests/:id/edit`, including preserved description values and route stability after the failed submit
  - all four branches now also lock cleanup of the field-level API error after the operator changes the offending input again

    17.4.24 Protected returnUrl role-aware browser follow-up:

- guest `/quests/import` -> login as ADMIN -> return to import page -> import -> edit
- guest `/users` -> login as USER -> safe redirect to `/profile`
- current micro-increment implemented:
  - `apps/web-e2e` now covers a guest deep-link into `/quests/import` that lands on `/login?returnUrl=...`, then returns the operator back to the import page after successful `ADMIN` login
  - the same browser journey now continues through real import preview/import interactions and proves the flow reaches `/quests/:id/edit` after the protected return chain completes
  - a companion branch now covers a guest deep-link into `/users` followed by `USER` login, proving the app resolves the protected `returnUrl` safely back to `/profile` instead of exposing admin content
  - the role-aware branch also locks that admin-only `Users` queries stay untouched when a non-admin session finishes the login flow from an admin deep link

    17.4.25 Password re-auth browser follow-up:

- guest `/profile/password` -> login as USER -> return to password page -> change password -> logout -> login with new password
- current micro-increment implemented:
  - `apps/web-e2e` now covers a guest deep-link into `/profile/password` that lands on `/login?returnUrl=...` and returns the user back to the protected password page after successful login
  - the same browser journey now continues through the real password-change form, proving successful `changeMyPassword` submission and redirect back to `/profile`
  - after logout, the flow now also proves the old password no longer works on `/login` while the new password immediately becomes valid for the same account
  - the re-auth branch also locks the outgoing `Login` and `ChangeMyPassword` payloads across the whole self-service chain

    17.4.26 Browser form-validation follow-up:

- ADMIN `/users/add` -> required/email validation before submit transport
- ADMIN `/users/:id/edit` -> local invalid form blocks update mutation
- ADMIN `/quests/add` and `/quests/:id/edit` -> required/whitespace validation before mutation
- USER `/profile/password` -> local current-password / confirmation mismatch validation
- current micro-increment implemented:
  - `apps/web-e2e` now covers browser-level local validation on the real admin create/edit forms for users and quests, not just the happy-path or conflict branches
  - the same browser slice now proves invalid user and quest forms stay on the same route, show inline field errors, and do not send the corresponding create/update mutations at all
  - quest-create validation is now also locked for whitespace-only values after trimming, matching the existing unit-level preflight contract
  - a companion `USER` branch now covers local password-change validation for blank current password and mismatched confirmation without triggering `changeMyPassword`

    17.4.27 Landing and login-redirect browser follow-up:

- guest `/` -> `/login` -> successful login without `returnUrl` -> `/profile`
- authenticated `/` -> `/profile`
- authenticated `/login?returnUrl=...` -> role-aware redirect to requested page or safe fallback
- current micro-increment implemented:
  - `apps/web-e2e` now covers the public landing route `/`, proving guest users are redirected to `/login` and successful login without `returnUrl` lands on `/profile`
  - the same browser slice now proves authenticated users opening `/` are redirected straight to `/profile` through the real landing guard
  - a companion `USER` branch now covers opening `/login?returnUrl=%2Farchive`, proving a non-admin session is safely resolved back to `/profile` instead of the requested admin page
  - an `ADMIN` branch now covers the same `/login?returnUrl=%2Farchive` entry and proves the requested admin page is opened with the expected archive query

    17.4.28 Admin reset-password re-auth browser follow-up:

- ADMIN `/users/:id` -> reset password -> logout -> old password rejected -> new password accepted
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` journey on `/users/:id` where the real reset-password dialog trims the new password and sends `adminResetPassword` for the selected managed user
  - the same browser path now continues through shell logout and the public `/login` page, proving the old password is rejected with the standard invalid-credentials copy
  - a successful follow-up login with the freshly reset password is now covered end to end, including redirect to `/profile` and hydrated `USER` session state
  - the new slice also locks that the public login payloads and the final persisted `qa.token` / `qa.me` state reflect the reset-password chain correctly

    17.4.29 Admin conflict-recovery browser follow-up:

- ADMIN create/edit user conflict -> fix input -> successful submit
- ADMIN create/edit quest conflict -> fix input -> successful submit and publish
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` journey where `/users/add` first returns a duplicate-email conflict and then succeeds after correcting the email, followed by `/users/:id/edit` conflict recovery on user-name change
  - the same browser slice now proves admin user conflict recovery finishes on the updated user card instead of stopping at field-level error visibility
  - a companion quest branch now covers `/quests/add` duplicate-title recovery followed by `/quests/:id/edit` duplicate-title recovery and successful publish on the second submit
  - the recovery follow-up also locks both failed and successful create/update payloads for admin user and quest forms across the whole correction chain

    17.4.30 Quest import recovery browser follow-up:

- ADMIN import preview transport failure -> retry -> preview success
- ADMIN import transport failure -> retry -> success redirect to edit
- ADMIN invalid import file -> replace with valid file -> preview/import success
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` journey where `/quests/import` first fails on preview with the generic retryable action error, then succeeds on the next preview attempt using the same file
  - the same browser path now also proves a failed `QuestImport` submission keeps the operator on `/quests/import` with preserved preview state and allows a successful retry into `/quests/:id/edit`
  - a companion branch now covers replacing a preview-invalid file with a valid one, proving the stale error preview is cleared before the next successful preview/import cycle
  - the import recovery follow-up also locks repeated `QuestImportPreview` / `QuestImport` payloads across failed and successful attempts

    17.4.31 Mutation recovery browser follow-up:

- ADMIN quest delete failure -> retry -> successful redirect back to catalogue
- ADMIN result archive failure -> retry -> successful empty active-results state
- USER change-password generic failure -> retry -> successful return to profile
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` browser path on `/quests/:id` where `QuestDelete` fails once, keeps the operator on the quest card, and then succeeds on the second confirmation
  - the same browser slice now covers `questResultArchiveCreate` failure and retry from the real quest-card result block, including preserved active-result visibility before the successful archive clears the list
  - a companion `USER` branch now covers generic `changeMyPassword` failure on `/profile/password`, proving the fallback error copy stays on screen and the same form can be resubmitted successfully
  - the recovery follow-up also locks repeated mutation payloads for delete, archive, and password-change retries across failed and successful attempts

    17.4.32 Controls-panel auto-apply browser follow-up:

- USER `/quests` collapse dirty controls -> auto-apply filter/sort
- USER `/profile` collapse dirty controls -> auto-apply quest filter
- ADMIN `/users` and `/archive` collapse dirty controls -> auto-apply filters without explicit Apply click
- current micro-increment implemented:
  - `apps/web-e2e` now covers the shared `ListControlsPanel` contract on `/quests`, proving dirty title-filter and sorting changes are applied when the operator clicks `Свернуть панель`
  - the same browser slice now covers `/profile`, proving a changed quest filter is applied on panel collapse without pressing the explicit `Применить` action
  - companion admin branches now cover `/users` and `/archive`, locking that collapse triggers the corresponding filtered GraphQL reads and updates the rendered lists immediately
  - the auto-apply follow-up also locks the exact outgoing query args produced by collapse-driven apply behavior across all four screens

    17.4.33 Controls-panel reset and refresh browser follow-up:

- USER `/quests` and `/profile` collapsed panel `Refresh` keeps applied query args, `Reset` returns baseline
- ADMIN `/users` and `/archive` collapsed panel `Refresh` keeps applied query args, `Reset` returns baseline
- current micro-increment implemented:
  - `apps/web-e2e` now covers the shared collapsed-panel `Обновить` action on `/quests`, `/profile`, `/users`, and `/archive`, proving it reissues the current applied GraphQL read instead of silently falling back to defaults
  - the same browser slice now covers the shared collapsed-panel `Сбросить` action on those four screens, proving the rendered lists recover to baseline data after custom filters and sorting were already applied
  - the follow-up also locks the exact outgoing baseline-vs-custom query args across refresh and reset transitions for all four screens
  - companion assertions now verify the underlying controls themselves return to default values after reset instead of only checking the visible list state

    17.4.34 Destructive-action cancel browser follow-up:

- ADMIN quest-card cancel on quest delete and result archive keeps page state and sends no mutation
- ADMIN user-card cancel on reset-password and result archive keeps page state and sends no mutation
- ADMIN inline editor cancel on answer/question delete keeps content and sends no mutation
- current micro-increment implemented:
  - `apps/web-e2e` now covers the quest-card cancel path for `QuestDelete` and `questResultArchiveCreate`, proving both dialogs can be dismissed without navigation or side effects
  - the same browser slice now covers the user-card cancel path for `adminResetPassword` and result archiving, proving the operator stays on the user page with active result state unchanged
  - a companion inline-editor branch now covers cancel for answer and question delete dialogs on `/quests/:id/edit`, proving the visible editor content stays intact after dismissal
  - the cancel follow-up also locks that none of the destructive GraphQL mutations are sent at all while the operator only dismisses the dialogs

    17.4.35 Empty-state CTA browser follow-up:

- ADMIN `/quests` empty state -> `Импортировать` and `Добавить квест`
- ADMIN `/users` empty state -> `Добавить пользователя`
- USER `/profile` empty results -> `Перейти к квестам`
- current micro-increment implemented:
  - `apps/web-e2e` now covers the admin quests empty state with both recovery CTAs, proving `Импортировать` opens `/quests/import` and `Добавить квест` opens `/quests/add`
  - the same browser slice now covers the admin users empty state, proving `Добавить пользователя` opens `/users/add` from the real empty list screen
  - a companion user branch now covers the profile empty state, proving `Перейти к квестам` opens the real catalogue and triggers the default `Quests` read
  - the CTA follow-up also locks the baseline GraphQL reads that precede those empty states instead of checking navigation only

    17.4.36 Return-navigation persistence browser follow-up:

- ADMIN filtered `/quests` -> `/quests/add` -> `К списку` -> filtered catalogue restored
- ADMIN filtered `/quests` -> `/quests/import` -> `К списку` -> filtered catalogue restored
- ADMIN filtered `/users` -> `/users/add` and `/users/:id` -> `К списку` -> filtered catalogue restored
- USER filtered `/quests` -> `/quests/:id` -> explicit back action -> filtered catalogue restored
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` journey where `/quests` keeps the applied title filter after navigating into both `/quests/add` and `/quests/import` and returning with the real `К списку` action
  - the same browser slice now covers `/users`, proving applied user-name and role filters survive navigation into `/users/add` and `/users/:id` before returning through the page-level back action
  - a companion `USER` branch now covers `/quests/:id`, proving the explicit `Вернуться к списку квестов` action restores the filtered catalogue state instead of falling back to the baseline list
  - the return-navigation follow-up also locks the repeated outgoing `Quests` and `Users` GraphQL args after those explicit list-return actions, not only the visible cards

    17.4.37 Entity not-found recovery browser follow-up:

- ADMIN `/users/:id` and `/users/:id/edit` not-found -> CTA back to `/users`
- ADMIN `/quests/:id` and `/quests/:id/edit` not-found -> CTA back to `/quests`
- USER `/quests/:id/play` not-found -> CTA back to `/quests`
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` path where direct deep links to missing `/users/:id` and `/users/:id/edit` render the real not-found state and recover through `К списку пользователей` into a working catalogue
  - the same browser slice now covers missing `/quests/:id` and `/quests/:id/edit`, proving the quest-card and quest-edit not-found blocks recover through `К списку квестов` instead of leaving the operator on a dead-end screen
  - a companion `USER` branch now covers `/quests/:id/play`, proving the play-route not-found block also returns cleanly into the public catalogue
  - the entity not-found follow-up also locks the fallback `Users` and `Quests` reads triggered by those recovery actions, together with the original failing entity queries

    17.4.38 Entity retryable-error browser follow-up:

- ADMIN `/users/:id` load error -> `Повторить` -> recovered user card
- ADMIN `/quests/:id` load error -> `Повторить` -> recovered quest card
- ADMIN `/quests/:id/edit` load error -> `Повторить` -> recovered editor
- USER `/quests/:id/play` load error -> `Повторить` -> recovered pass page
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded `ADMIN` path where `/users/:id` first fails with a retryable page-level error and then recovers through the real `Повторить` action into a hydrated user card
  - the same browser slice now covers `/quests/:id` and `/quests/:id/edit`, proving both the quest card and the editor recover from their page-level load errors without navigation away from the route
  - a companion `USER` branch now covers `/quests/:id/play`, proving the play page recovers through its retry action into a usable question flow after the first failed load
  - the entity retryable-error follow-up also locks the repeated entity GraphQL reads triggered by those retry actions, not only the final visible screen state

    17.4.39 Quest publication visibility browser follow-up:

- ADMIN publishes a draft quest from `/quests/:id/edit` -> USER immediately sees it on `/quests`, `/quests/:id`, and `/quests/:id/play`
- ADMIN returns a published quest to draft from `/quests/:id/edit` -> USER loses access to catalogue/card/play routes again
- current micro-increment implemented:
  - `apps/web-e2e` now covers a seeded dual-session browser path where a `USER` first gets the expected not-found and empty-state behavior for a draft quest while an `ADMIN` can still open `/quests/:id/edit`
  - the same browser slice now proves publish through the real draft toggle and save action, locking the outgoing `QuestUpdate` payload with `isDraft: false`
  - after publish, the `USER` branch now verifies visibility recovery across the catalogue, quest card, and play route, together with the renewed `Quests`, `Quest`, `QuestPassStatus`, and `QuestForPass` reads
  - a companion dual-session branch now covers the reverse transition from published back to draft, proving the same `USER` loses access to `/quests`, `/quests/:id`, and `/quests/:id/play` after the admin save with `isDraft: true`

    17.4.40 Form-cancel navigation browser follow-up:

- ADMIN `/users/add` and `/users/:id/edit` -> `Отмена` returns to safe destination without create/update mutation
- ADMIN `/quests/add` and `/quests/:id/edit` -> `Отмена` returns to catalogue/card without create/update mutation
- USER `/profile/password` -> `Отмена` returns to `/profile` without password-change mutation
- current micro-increment implemented:
  - `apps/web-e2e` now covers a cross-feature browser slice where admin create/edit forms for users and quests can be filled and then safely abandoned through the real `Отмена` action
  - the same browser path now proves those cancel actions return to the expected destination screens (`/users`, `/users/:id`, `/quests`, `/quests/:id`) with the original hydrated data still visible
  - a companion `USER` branch now covers `/profile/password`, proving the filled self-service password form can be abandoned back to `/profile` without side effects
  - the follow-up also locks that `adminCreateUser`, `adminUpdateUser`, `questCreate`, `questUpdate`, and `changeMyPassword` are not sent at all while the operator only cancels the form

    17.4.41 Pending-submit guard browser follow-up:

- GUEST `/login` double-submit sends a single `Login` mutation
- USER `/profile/password` double-submit sends a single `changeMyPassword` mutation
- ADMIN `/users/add`, `/users/:id/edit`, `/quests/add`, `/quests/:id/edit` double-submit sends a single create/update mutation per form
- current micro-increment implemented:
  - `apps/web-e2e` now covers the public login form in a real pending state, proving repeated submit gestures during `Входим…` still produce only one `Login` mutation
  - the same browser slice now covers the self-service password page, proving the disabled `Сохраняем…` state prevents duplicate `changeMyPassword` transport while the first request is unresolved
  - companion admin branches now cover create/edit forms for users and quests, proving their pending submit states (`Создаём…` / `Сохраняем…`) suppress repeated create/update mutations
  - the follow-up also locks the exact outgoing payloads that survive those pending-guard flows so double-click protection is verified together with trim and route-complete success behavior

    17.4.42 Coverage hardening follow-up:

- backend e2e coverage should measure real API source files instead of a Jest harness-only shell
- `web-e2e` should stay a functional cross-browser suite, not be reinterpreted as the default code-coverage baseline
- low-risk frontend unit gaps should continue to be closed through narrow component/store specs
- current micro-increment implemented:
  - `apps/api-e2e` now boots Nest in-process during Jest execution and writes real backend code coverage instead of `Unknown`/empty e2e summaries
  - the API e2e harness no longer depends on a separate `api:serve` process, which makes local coverage and CI coverage consistent with each other
  - workspace docs and command semantics now explicitly separate `api-e2e` code coverage from `web-e2e` functional breadth, so browser Playwright coverage is not treated as a false KPI
  - a focused FE unit follow-up extended `Login` and `Users` specs with unsafe `returnUrl`, generic login-error fallback, theme-label, filter/sorting, paging, and null-target branches instead of broad refactors
  - the same FE follow-up kept product code unchanged and improved the project-scoped totals where the branch ROI was the highest
- current measured outcome:
  - `api-e2e` now provides real backend coverage at about `72.47% lines`, `73.49% statements`, `33.93% branches`, `78.68% functions`
  - `web-feature-auth` improved to about `64.02% lines` and `50.38% branches`, while `login.ts` reached about `88.88% lines` and `68.53% branches`
  - `web-feature-admin` improved to about `66.75% lines` and `56.34% branches`, while `users.ts` reached about `93.87% lines` and `75.49% branches`
  - the next highest-ROI frontend unit targets are now `web-util-auth` service-level gaps (`auth-session.service.ts`, `logout.service.ts`) and `web-ui` theme/toast gaps rather than the already-improved login/users pages

    17.4.43 Admin unit coverage lift follow-up:

- widen the next FE package from a single spec to a coordinated admin slice so totals move noticeably, not just one hotspot file
- validate the package with broad frontend unit and coverage runs before choosing the next bottleneck
- current micro-increment implemented:
  - `libs/web/feature-admin` unit specs were extended for `users-list.store`, `user-add`, and `user-edit` with malformed persisted-state recovery, paging reset, backward navigation, whitespace-only submit blocking, duplicate `userName` mapping, generic submit failures, not-found reload, and guarded submit/reload branches
  - the follow-up intentionally kept product code unchanged and used spec-only coverage hardening to improve the highest-ROI admin files first
  - the package was then validated through `npm run test:unit:web` and `npm run test:coverage:web`, so the recorded numbers below come from the broader frontend baseline rather than a single-project spot check
- current measured outcome:
  - `web-feature-admin` improved to about `72.23% lines`, `72.47% statements`, `61.52% branches`, `73.91% functions`
  - `users-list.store.ts` reached about `89.52% lines` and `85.71% branches`
  - `user-add.ts` reached about `81.92% lines` and `60.71% branches`
  - `user-edit.ts` reached about `85.18% lines` and `67.6% branches`
  - the project-scoped recheck also confirmed that `web-util-auth` is already effectively green at about `99.19% lines` and `93.5% branches`, so it should no longer drive the next package decision
  - the next highest-ROI feature-owned frontend targets are now `web-feature-auth` gaps around `change-password.ts` and `profile-results.store.ts`, while low `web-data-access-auth` / `web-data-access-gql` totals should be interpreted carefully because their project summaries still include imported utility/runtime code outside the immediate feature surface

    17.4.44 Auth unit coverage lift follow-up:

- continue the same package-based FE unit strategy, but move the next slice into feature-owned auth code instead of already-green auth utilities
- validate the package through the broad frontend baseline again before selecting the next bottleneck
- current micro-increment implemented:
  - `libs/web/feature-auth` unit specs were extended for `change-password` and `profile-results.store` with nested `UNAUTHENTICATED` error mapping, whitespace-only new-password blocking, duplicate-submit guarding, generic unsuccessful mutation payloads, malformed local-storage recovery, normalized patched view persistence, merged quest options across reloads, and non-`Error` transport failures
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around the most branch-heavy auth behaviors first
  - the package was validated with focused `npx nx run web-feature-auth:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-auth` improved to about `66.9% lines`, `67.81% statements`, `53.13% branches`, `69.44% functions`
  - `change-password.ts` reached about `89.24% lines`, `89.69% statements`, `71.87% branches`, `96.77% functions`
  - `profile-results.store.ts` reached about `85.34% lines`, `85.59% statements`, `66.66% branches`, `84.44% functions`
  - the next broad package should now move into `web-ui`, where low project-owned points like `theme.service.ts`, `toast.service.ts`, and a few small shared UI components are a cleaner ROI target than `web-data-access-auth` / `web-data-access-gql`, whose totals still pull in imported utility/runtime files from outside the immediate package boundary

    17.4.45 Web UI unit coverage lift follow-up:

- keep the same package strategy, but re-check the project-scoped summary before writing tests so the next slice targets real `web-ui` gaps rather than stale assumptions
- validate the package through both focused and broad frontend test entry points before selecting the next feature-owned bottleneck
- current micro-increment implemented:
  - the `web-ui` package was re-scoped after a summary recheck showed `theme.service.ts` and `toast.service.ts` were already effectively green in the project-owned baseline, so the package moved to lower-covered shared UI surfaces instead
  - `libs/web/ui` unit specs were extended for `list-controls-panel` and `result-card` with empty optional-value rendering, disabled expanded-state guarding, string-based `booleanAttribute` inputs, string `routerLink` handling, and guarded archive-request branches
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around branch-heavy reusable UI behavior first
  - the package was validated with focused `npx nx run web-ui:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-ui` improved to about `73.19% lines`, `75.9% statements`, `70.58% branches`, `72.41% functions`
  - `list-controls-panel.ts` reached about `95.45% lines`, `96.29% statements`, `62.5% branches`, `100% functions`
  - `result-card.ts` reached about `100% lines`, `100% statements`, `67.64% branches`, `100% functions`
  - the project-scoped recheck also confirmed that `theme.service.ts` remains at about `100% lines` / `92% branches` and `toast.service.ts` stays effectively fully covered, so they should no longer drive package selection
  - the next broad package should now move back into feature-owned frontend code, with the cleanest ROI likely in the remaining `web-feature-admin` gaps around `archive.store.ts`, `archive.ts`, and `user-details.store.ts`, while low `web-data-access-auth` / `web-data-access-gql` totals should still be interpreted carefully because they continue to pull imported `web-util-auth` runtime files into their summaries

    17.4.46 Admin archive/details unit coverage lift follow-up:

- keep the same package rhythm, but use a second focused admin slice to finish the most obvious feature-owned gaps before switching libraries again
- validate the package through focused and broad frontend test entry points so the numbers reflect the real baseline, not a single local spot check
- current micro-increment implemented:
  - `libs/web/feature-admin` unit specs were extended for `archive.store`, `archive`, and `user-details.store` with malformed persisted-state recovery, same-page/same-size no-op guards, fallback archive load errors, reset-to-default archive view, custom archive summary labels, remaining sorting branches, null-target input fallbacks, blank `userId` rejection, reload/reset behavior, loading-state exposure, and stale-request race protection
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around branch-heavy admin archive/details behavior first
  - the package was validated with focused `npx nx run web-feature-admin:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-admin` improved to about `76.23% lines`, `76.12% statements`, `65.17% branches`, `76.81% functions`
  - `archive.store.ts` reached about `89.47% lines`, `89.47% statements`, `83.09% branches`, `81.25% functions`
  - `archive.ts` reached about `95.23% lines`, `94.38% statements`, `77.88% branches`, `95.23% functions`
  - `user-details.store.ts` reached about `97.5% lines`, `97.5% statements`, `92.3% branches`, `100% functions`
  - the next broad package should now move into `web-feature-quests`, where project-owned branch ROI looks cleaner around `quests-list.store.ts`, `quest-play.store.ts`, and the quest editor/card surfaces, while `web-data-access-auth` / `web-data-access-gql` totals should still be treated carefully because their summaries continue to absorb imported runtime code outside the immediate package boundary

    17.4.47 Quests list/play unit coverage lift follow-up:

- keep the same package rhythm, but take a broad `web-feature-quests` store slice first so totals move meaningfully before switching to smaller editor surfaces
- validate the package through focused and broad frontend test entry points so the recorded numbers reflect the real baseline instead of a single-file spot check
- current micro-increment implemented:
  - `libs/web/feature-quests` unit specs were extended for `quests-list.store` with malformed persisted-state recovery, explicit fallback load errors, admin sorting/paging/reset branches, loading-state guards, and missing-page handling
  - the same package was extended for `quest-play.store` with draft-admin-preview mode, answer helper selectors, guarded answer updates outside the active question, reload/reset behavior, explicit missing-status/missing-quest load failures, submit not-found and empty-payload branches, plus stale-load race protection
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around branch-heavy feature-owned quest behavior first
  - the package was validated with focused `npx nx run web-feature-quests:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-quests` improved to about `83.85% lines`, `84.11% statements`, `67.72% branches`, `88.19% functions`
  - `quests-list.store.ts` reached about `97.54% lines`, `97.54% statements`, `86.84% branches`, `100% functions`
  - `quest-play.store.ts` reached about `93.58% lines`, `94.08% statements`, `70% branches`, `98.61% functions`
  - the next broad package should stay inside `web-feature-quests`, where the cleanest remaining project-owned ROI now sits around `quest-edit.ts` and the editor UI surfaces such as `question-details-block.ts`, `question-row.ts`, and `quest-content-editor-section.ts`, while low `web-data-access-auth` / `web-data-access-gql` totals should still be interpreted carefully because their summaries continue to absorb imported runtime code outside the immediate package boundary

    17.4.48 Quest editor surface unit coverage lift follow-up:

- keep the same package rhythm, but move from list/play stores into a broader quest-editor surface so the next step improves both the page-level edit flow and the shared editor container together
- validate the package through focused and broad frontend test entry points so the recorded numbers come from the real baseline instead of a single component spot check
- current micro-increment implemented:
  - `libs/web/feature-quests` unit specs were extended for `quest-edit` with missing quest payload recovery, explicit reload recovery, unchanged publication-state save success, published-to-draft save success, explicit empty-update-payload failure, and combined readiness warnings for questions without answers and without correct answers
  - the same package was extended for `quest-content-editor-section` with post-mutation refresh-failure fallback messaging, no-op toggle cleanup for collapsed or unknown questions, and `NOT_FOUND` delete branches for both question and answer removal
  - companion template-level follow-ups also touched `question-details-block` and `question-row` to lock ordinary-answer rendering and expanded-row modifier behavior, while keeping product code unchanged
  - the package was validated with focused `npx nx run web-feature-quests:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-quests` improved to about `84.67% lines`, `84.91% statements`, `68.67% branches`, `88.37% functions`
  - `quest-edit.ts` reached about `90.52% lines`, `90.67% statements`, `70.8% branches`, `100% functions`
  - `quest-content-editor-section.ts` reached about `84.61% lines`, `84.88% statements`, `70.86% branches`, `100% functions`
  - the next broad package should stay in the quest editor surface, with the cleanest remaining ROI now around `quest-content-editor.store.ts` plus the smaller editor form/dialog leaves (`create-question-panel.ts`, `create-answer-panel.ts`, `question-edit-form.ts`, and the delete dialogs), while low workspace-level totals outside `web-feature-quests` should still be interpreted carefully because imported runtime code continues to distort some project summaries

    17.4.49 Quest editor state/forms unit coverage lift follow-up:

- keep the same package rhythm, but widen the next editor slice so one increment improves both the state store and the smaller form/dialog leaves around it
- validate the package through focused and broad frontend test entry points so the recorded numbers again come from the real baseline instead of a single spec snapshot
- current micro-increment implemented:
  - `libs/web/feature-quests` unit specs were extended for `quest-content-editor.store` with explicit loading/error/reset transitions, refresh from a non-ready state into an empty snapshot, and guarded answer mutations that target questions outside the current local snapshot
  - the same package was extended for `create-question-panel`, `create-answer-panel`, and `question-edit-form` with locked-submit branches under page-level pending states plus field-level invalid-state rendering for the editor forms
  - companion dialog follow-ups also covered alternate destructive-confirmation payloads for `question-delete-dialog` and `answer-delete-dialog`, so the ordinary/zero-correct summary branches are now locked without touching product code
  - the follow-up intentionally kept product code unchanged and used spec-only coverage hardening around branch-heavy editor state and leaf-form behavior first
  - the package was validated with focused `npx nx run web-feature-quests:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-quests` improved to about `85.32% lines`, `85.52% statements`, `69.02% branches`, `89.62% functions`
  - `quest-content-editor.store.ts` reached about `91.32% lines`, `91.59% statements`, `80.83% branches`, `95.71% functions`
  - `create-question-panel.ts` stays fully covered on lines/statements/functions and now sits at about `66.66% branches`
  - `create-answer-panel.ts` stays fully covered on lines/statements/functions and now sits at about `67.64% branches`
  - `question-edit-form.ts` stays fully covered on lines/statements/functions and now sits at about `64.7% branches`
  - `question-delete-dialog.ts` and `answer-delete-dialog.ts` are now fully covered across lines, statements, functions, and branches
  - the next broad package should stay inside the remaining quest editor leaves, where the cleanest project-owned ROI now sits around `question-details-block.ts`, `question-row.ts`, `answer-edit-form.ts`, and `question-row-header.ts`, while broader workspace-level totals outside `web-feature-quests` should still be interpreted carefully because imported runtime code continues to distort some project summaries

    17.4.50 Quest editor leaves recheck follow-up:

- keep the same package rhythm, but use one more broad editor-leaf slice to confirm whether the remaining low-looking summary points in the quest editor are still real ROI or already close to diminishing returns
- validate the package through focused and broad frontend test entry points before committing to another editor-only increment
- current micro-increment implemented:
  - `libs/web/feature-quests` unit specs were extended for `question-details-block` with a full pending-guard matrix across question and answer actions plus nested submit-error rendering while all editor surfaces stay open
  - the same package was extended for `answer-edit-form` with lock-state coverage across every non-update pending flag, together with validation-copy and unchecked-answer rendering under real DOM state
  - companion DOM-driven follow-ups also extended `question-row` and `question-row-header`, so toggle propagation is now covered through the rendered header button and the alternate expanded summary payload is locked as an actual template path rather than only through direct method calls
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around the remaining editor leaf surfaces first
  - the package was validated with focused `npx nx run web-feature-quests:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - the package stayed fully green, but the project-scoped `web-feature-quests` summary remained essentially flat at about `85.32% lines`, `85.52% statements`, `69.02% branches`, `89.62% functions`
  - `question-details-block.ts` still reports about `56.94% branches`, `question-row.ts` about `56.41% branches`, `answer-edit-form.ts` about `66.66% branches`, and `question-row-header.ts` about `75% branches` in the source-attributed summary despite the new DOM and guard-path tests
  - this recheck suggests the remaining editor-leaf gaps are now a lower-ROI target than they first appeared, likely because the uncovered summary is dominated by Angular template attribution rather than meaningful untested product behavior
  - the next broad package should therefore pivot away from the smallest editor leaves and move back to larger feature-owned quest surfaces, with the cleanest ROI now around `quest-add.ts`, `quest-import.ts`, and `quest-card.ts`, where broader uncovered user flows can still move the project-scoped totals more noticeably than another leaf-only editor pass

    17.4.51 Quest page surfaces unit coverage lift follow-up:

- keep the same package rhythm, but stay with larger quest page surfaces after the leaf-only recheck confirmed diminishing returns in the smallest editor components
- validate the package through focused and broad frontend test entry points so the recorded numbers again come from the real baseline instead of a single-spec snapshot
- current micro-increment implemented:
  - `libs/web/feature-quests` unit specs were extended for `quest-add` with repeated-submit guarding while the create mutation is still pending and a page-level fallback for successful responses that do not return a created quest payload
  - the same package was extended for `quest-import` with non-file drag/drop guards, space-key activation coverage, file-read failure recovery, repeated preview guarding, stale-preview import blocking after the selected file changes, and explicit import transport failure handling
  - companion page-surface follow-ups also extended `quest-card` with the remaining result-sorting branches, no-op pagination guarding, deletion short-circuiting when no quest is loaded, archive short-circuiting while another archive transfer is already pending, and surfaced archive transport failures
  - the follow-up again kept product code unchanged and used spec-only coverage hardening around broader user-facing quest flows first
  - the package was validated with focused `npx nx run web-feature-quests:test --outputStyle=stream` and then through the broader `npm run test:unit:web` plus `npm run test:coverage:web` baseline
- current measured outcome:
  - `web-feature-quests` improved to about `85.75% lines`, `85.92% statements`, `69.31% branches`, `89.62% functions`
  - `quest-add.ts` reached about `87.5% lines`, `88.23% statements`, `76.08% branches`, `100% functions`
  - `quest-import.ts` reached about `91% lines`, `91.19% statements`, `73.04% branches`, `96.87% functions`
  - `quest-card.ts` reached about `97.87% lines`, `97.93% statements`, `79.79% branches`, `100% functions`
  - this confirms that broader quest page surfaces still provide better ROI than another pass over the smallest editor leaves, because they move both project totals and high-traffic user flows at the same time
  - the next broad package should now pivot out of `web-feature-quests` and into another feature-owned frontend area with clear remaining room, with the cleanest candidate likely being a second `web-feature-auth` wave around `profile.ts` plus any remaining page-level auth surfaces before returning to lower-signal workspace totals

### 17.5 Execution order and gates

17.5.1 Do not block new functional slices on large one-off coverage goals; add tests incrementally  
17.5.2 Minimum expectation for a finished critical slice:

- nearest unit tests added or updated
- existing relevant e2e path kept green

  17.5.3 Preferred command entry points:

- focused unit run per project/lib while developing
- broader `npm test` unit baseline and selected real e2e runs before merging locally
- use `npm run test:e2e` for the real API + browser end-to-end suite
- use `npm run test:coverage` for workspace code coverage; this currently means unit targets plus Jest-based `api-e2e`, while Playwright browser coverage remains outside the default cross-browser baseline

**Deliverable (end of section 17 baseline):**

- testing work is tracked as a first-class roadmap item
- unit-first rollout is explicit
- the frontend runner baseline is migrated to `Vitest`, and the first focused FE auth utility slice is implemented in `web-util-auth`
