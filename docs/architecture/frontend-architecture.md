# Frontend Architecture — quest-app (Angular)

**Last updated:** 2026-03-29  
**Stack:** Nx (monorepo) + Angular (standalone) + Angular Material + Tailwind + Apollo Angular + GraphQL Codegen + NgRx Signal Store + Vitest + Playwright  
**API access:** GraphQL via `/api/graphql` (dev proxy; no CORS changes)  
**Primary goal:** enable **parallel development** through clear boundaries, generated API typings, and predictable UX.

Related documents:

- Product flows: `docs/product/user-flows.md`
- Screen spec (FE tasks/acceptance): `docs/product/frontend-screens.md`
- SAD: `docs/architecture/SAD.md`
- API contract: `docs/architecture/api-contract.md`
- Error model: `docs/architecture/error-model.md`
- ACL model: `docs/architecture/acl-model.md`

---

## 1) Principles

1. **Feature boundaries:** each feature owns its routes, pages, and local state.
2. **Generated types only:** GraphQL operations are typed via codegen; avoid manual DTO typing.
3. **Data-access isolation:** Apollo client + generated artifacts live in `web/data-access-gql` only.
4. **UI consistency:** shared loading/error/empty patterns via `web/ui`.
5. **Security boundary is API:** FE route guards are UX only; always handle 401/403 from API.
6. **Minimal coupling:** enforce Nx tags/module boundaries (feature does not import another feature by default).
7. **Incremental delivery:** keep the UI shippable after each milestone (login → list → pass → results).

---

## 2) Repo layout (frontend scope)

### 2.1 Apps

- `apps/web` — Angular application entrypoint and routing composition

### 2.2 Libraries (target)

- `libs/web/data-access-gql`
  - Apollo client configuration (providers)
  - committed schema snapshot
  - committed GraphQL Codegen outputs
  - `.graphql` documents (operations)
  - shared GraphQL error mapping helpers (client-side)
- `libs/web/util-auth` (recommended)
  - token storage, auth helpers, route guards, user session utilities
- `libs/web/feature-auth`
  - login route + (optional) profile/change-password later
- `libs/web/feature-quests`
  - quests list route
  - quest pass route
- `libs/web/feature-admin`
  - admin users route
  - admin quests route
- `libs/web/ui`
  - AppShell
  - shared UI components (page states, dialogs, form helpers)

> Current repo status: libraries exist as stubs/components; the plan is to replace stubs with route-driven standalone pages.

---

## 3) Routing architecture (standalone + lazy routes)

### 3.1 Route map (MVP)

- `/login` (public) → `feature-auth`
- Protected area under `AppShell`:
  - `/profile` → `feature-auth` (profile + my results)
  - `/quests` → `feature-quests`
  - `/quests/:id` → `feature-quests` (quest card)
  - `/quests/:id/play` → `feature-quests` (quest pass)
  - admin-only routes (RoleGuard):
    - `/quests/add`, `/quests/:id/edit` → `feature-quests`
    - `/users`, `/users/*`, `/archive` → `feature-admin`

> Canonical route map is fixed in `docs/product/frontend-screens.md`.

### 3.2 Composition pattern (recommended)

Each feature library exposes its routes via a **single** export:

- `libs/web/feature-auth/src/lib/routes.ts` → `export const authRoutes: Route[] = [...]`
- `libs/web/feature-quests/src/lib/routes.ts` → `export const questsRoutes: Route[] = [...]`
- `libs/web/feature-admin/src/lib/routes.ts` → `export const adminRoutes: Route[] = [...]`

App-level composition (`apps/web/src/app/app.routes.ts`) lazy-loads those routes:

- `loadChildren: () => import('@quest-app/web/feature-auth').then(m => m.authRoutes)`
- `loadChildren: () => import('@quest-app/web/feature-quests').then(m => m.questsRoutes)`
- `loadChildren: () => import('@quest-app/web/feature-admin').then(m => m.adminRoutes)`

**Why this pattern**

- keeps routing owned by feature,
- supports true lazy loading,
- keeps public API of feature clear and stable.

### 3.3 Guards (UX-only)

- `AuthGuard`: requires token (and optionally hydrated session).
- `RoleGuard('ADMIN')`: requires current user role ADMIN.

> Guards are UX only. On 401/403 follow `docs/architecture/error-model.md`.

---

## 4) Data access (Apollo + Codegen)

### 4.1 Endpoint & proxy

- API runs at `http://localhost:3000`
- Web uses relative endpoint `/api/graphql`
- `apps/web/proxy.conf.json` must map `/api/*` → `http://localhost:3000`

### 4.2 Apollo client providers

Apollo configuration must:

- set GraphQL URL to `/api/graphql` via a dedicated DI token (`GRAPHQL_ENDPOINT`)
- attach `Authorization: Bearer <token>` if token exists
- implement global auth error handling (`UNAUTHENTICATED` / `401` → clear token + redirect to `/login`)
- use `HttpLink` from `apollo-angular/http` and `InMemoryCache` as the baseline cache
- apply auth headers through an Apollo middleware link (plain `ApolloLink`) to avoid deprecated context helpers

Recommended placement:

- `apps/web/src/app/app.config.ts` only wires `provideWebDataAccessGql()`
- Actual Apollo configuration code lives in `libs/web/data-access-gql`
- `provideWebDataAccessGql()` is self-contained and also provides Angular `HttpClient`

### 4.3 GraphQL documents and generated code

Conventions:

- GraphQL operations stored as `.graphql` files in:
  - `libs/web/data-access-gql/src/lib/graphql/**`
- Codegen output stored in:
  - `libs/web/data-access-gql/src/lib/generated/**`
- Generated code must not be edited manually.

### 4.4 Codegen strategy (dev + CI)

- Dev: introspect a running API (fast iteration)
- CI: prefer schema snapshot (committed `libs/web/data-access-gql/schema.graphql`) to avoid dependency on running API during build

Details: `docs/development/codegen-workflow.md`

---

## 5) Auth/session architecture

### 5.1 Token storage (ADR-0005)

- Token is stored in `localStorage`
- Storage key and helpers are centralized (prefer `web/util-auth`)

### 5.2 Session hydration

On app start:

1. if token exists → call `me`
2. store `me` (id, email, role) for UX decisions and navigation

UX rule:

- while hydration is in progress, show a loading shell (avoid route flicker).

### 5.3 Logout

Logout must:

- clear token
- reset Apollo cache/store (so old data is removed)
- redirect to `/login`

Baseline note:

- At step WS-FE-1 / 6.8 the global Apollo auth-error link already clears token and redirects on `UNAUTHENTICATED` / `401`.
- Explicit Apollo store reset remains part of the dedicated logout flow and will be finalized together with auth feature integration.

---

## 6) UI/UX conventions (must be consistent)

### 6.1 Page states

Every routed page implements:

- Loading state
- Error state (using error-model mapping)
- Empty state

Use shared components from `web/ui` to keep UI consistent.

### 6.2 Notifications

- Success and non-field errors via snackbar/toast
- Field validation inline in forms

### 6.3 Navigation & layout

- `AppShell` for authenticated routes
- Navigation includes:
  - Профиль (`/profile`)
  - Квесты (`/quests`)
  - Пользователи (`/users`) — only for ADMIN
  - Архив (`/archive`) — only for ADMIN

### 6.4 Component file structure (convention)

We keep component **template** and **styles** in separate files.

Rules:

- **No inline templates/styles** in `@Component({ ... })`.
- Generator defaults are configured in `nx.json`.
- ESLint enforces this via `@angular-eslint/component-max-inline-declarations`.

### 6.4.1 Styling rules (mandatory)

The approved `/quests/:id/play` screen is the current reference for project styling consistency.

Rules:

1. **Do not encode theme colors in templates.**
   - Avoid `text-slate-*`, `bg-sky-*`, `bg-amber-*`, `border-emerald-*` and similar palette utilities in routed pages and shared UI.
   - Tailwind remains welcome for layout, spacing, sizing, flex/grid, typography scale, and responsive composition.
2. **Use semantic classes for stateful UI.**
   - HTML should declare structure and state flags.
   - Component `.css` files should define the actual palette and state appearance.
3. **Prefer Material system tokens in component CSS.**
   - Start with `--mat-sys-surface*`, `--mat-sys-on-surface*`, `--mat-sys-outline*`, `--mat-sys-primary*`, `--mat-sys-tertiary*`, `--mat-sys-error*`.
   - Use `color-mix(...)` only as a controlled refinement around those tokens.
4. **Use neutral surfaces as the default card/panel baseline.**
   - Reuse the same visual language as `qa-card` and shared page-state blocks.
   - Prefer subtle emphasis through border, badge, outline, or restrained container tint instead of large saturated fills.
5. **Keep styling decisions local and reusable.**
   - Pages and reusable UI blocks should expose semantic CSS hooks instead of repeating visual utility combinations in each template.

See also: `docs/architecture/adr/0008-styling-strategy-css-tailwind-material-scss-only.md`.

### 6.5 Forms strategy

Default/baseline:

- **Reactive Forms** remain the default form approach in the project.

Allowed pilot:

- **Signal Forms** may be used for **simple standalone forms** as a pilot according to `docs/architecture/adr/0010-signal-forms-pilot-simple-forms.md`.

Signal Forms are a good fit when all of the following are true:

- the form is small (roughly 1–5 fields);
- fields are standard native controls or simple `matInput`-based inputs;
- validation is straightforward (`required`, `email`, short schema rules, or reuse of an existing Zod schema);
- the form is local to one feature/page and does not require advanced dynamic form-tree behavior.

Do **not** use Signal Forms for now when any of the following are true:

- multi-step workflows;
- large CRUD editors;
- heavily dynamic forms;
- forms with many custom CVA-based controls;
- areas where we want to minimize exposure to experimental Angular APIs.

Rules when Signal Forms are used:

1. keep the form local to the feature/page;
2. use `signal(...)` + `form(...)` as the source of truth;
3. keep validation in the schema definition, not scattered across helper methods;
4. prefer built-in rules first; reuse Zod only when it meaningfully reduces duplication;
5. do not mix Reactive Forms and Signal Forms in the same component without a concrete compatibility reason;
6. prefer explicit action method names in components (`doLogin`, `saveForm`, `submitProfileChanges`) instead of a generic `submit`, especially when Angular Signal Forms `submit(...)` is used in the same file.

Rules for **all** frontend forms, regardless of implementation style:

1. field errors should be shown inline near the corresponding control;
2. non-field submit errors should be shown in a form-level error block;
3. submit actions must be protected both in template state (`disabled`, pending UI) and in component code via an early-return guard;
4. UI blocking in the template is a UX measure, not a substitute for code-level protection against repeated submit.

---

## 7) State management

### 7.1 Standard approach (mandatory)

We use **NgRx Signal Store** (`@ngrx/signals`) as the default frontend state pattern.

Minimum set:

- `AuthStore`
  - token persistence (localStorage)
  - session hydration via `me`
- `QuestsListStore` (view-state + data)
- `QuestCardStore` (quest + results)
- `QuestPlayStore` (pass flow state)
- `UsersListStore`
- `UserCardStore`
- `ArchiveStore`

Rules:

1. feature-specific stores are owned by their feature and do not import other features.
2. root-level cross-cutting state (for example auth session) lives in an eager `data-access` library, not in a lazy feature and not in `util`.
3. `app.config.ts` and other root bootstrap code must not statically import from lazy-loaded feature libraries.
4. `util` libs keep contracts, guards, redirects, helpers and other leaf-like code; networking and orchestration stay out of `util`.
5. Apollo links must avoid eager DI cycles with auth/session state. For auth, the header link reads the token from storage helpers, and unauthorized handling resolves the logout/session facade lazily.
6. view-state is persisted in localStorage (keys described in `docs/product/frontend-screens.md`).

---

## 8) Error handling policy (frontend)

Use `docs/architecture/error-model.md` as source of truth.

### 8.1 Global behavior

- AUTH(token): clear token → redirect `/login` → show snackbar “Session expired...”
- FORBIDDEN: show snackbar “Not enough permissions”
- NOT_FOUND: show NotFound page/state
- VALIDATION/CONFLICT: map to form errors if possible; else show message
- RATE_LIMITED: show friendly message, stay on current page
- INTERNAL: show generic error + retry option

### 8.2 Where to implement

- Apollo error link: global mapping + auth redirect
- Feature components: per-page UI states

---

## 9) Testing strategy (frontend)

Approved testing split:

- `Vitest` is the standard frontend runner for unit/store/component tests.
- `Playwright` is the standard frontend runner for browser-level e2e journeys.
- Backend `Jest` usage is outside the scope of this document and stays unchanged.

### 9.1 Unit / store / component tests (Vitest baseline)

- token helpers (store/clear/parse)
- error mapping (GraphQL error → AppErrorCategory)
- guards (AuthGuard/RoleGuard)
- “page state” UI components (loading/error/empty)

Notes:

- Prefer native `async/await` patterns in FE tests so the test suite stays compatible with the Vitest-based Angular direction.
- When migrating from legacy FE `Jest` tests, low-value placeholder specs may be deleted and rewritten later instead of being translated mechanically.

### 9.2 E2E with Playwright

- login → quests → pass quest → profile (results)
- admin login → create user → create quest

---

## 10) Definition of Done (FE feature)

- Uses generated GraphQL types
- Respects route boundaries and Nx rules
- Has loading/error/empty states
- Handles 401/403 according to error model
- Minimal tests added or justified

---

## 11) Open questions

1. Do we formalize `web/util-auth` as a separate lib or keep auth helpers in `feature-auth`?
2. Do we need any explicit Apollo cache policies per operation (post-MVP)?
