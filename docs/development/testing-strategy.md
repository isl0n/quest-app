# Testing Strategy — quest-app

**Status:** Working strategy  
**Last updated:** 2026-04-09

This document defines the incremental testing rollout for quest-app. The goal is to raise confidence around security, ownership scoping, business rules, and critical user journeys without turning testing into a large one-time branch.

Related doc:

- `docs/development/development-plan.md` (section 17)

---

## 1) Tooling baseline

| Area                                    | Tooling                              | Current baseline |
| --------------------------------------- | ------------------------------------ | ---------------- |
| Frontend unit / component / store tests | Vitest via `@nx/angular:unit-test`   | implemented      |
| Angular DOM/component test environment  | `jsdom` via Angular 21 Vitest runner | implemented      |
| Backend unit / integration tests        | Jest + `@nx/jest`                    | already present  |
| API e2e                                 | Jest-based `apps/api-e2e`            | already present  |
| Web e2e                                 | Playwright via `apps/web-e2e`        | already present  |

Decision note:

- Frontend testing is split by responsibility: `Vitest` for unit/store/component tests and `Playwright` for browser-level e2e journeys.
- Backend keeps `Jest` for unit/integration and current API e2e coverage.

### Version matrix

| Package            | Current repo | Target baseline                        |
| ------------------ | ------------ | -------------------------------------- |
| `nx`               | `22.5.2`     | `22.5.2`                               |
| `@nx/angular`      | `22.5.2`     | `22.5.2`                               |
| `@nx/jest`         | `22.5.2`     | `22.5.2` for backend only              |
| `jest`             | `^30.0.2`    | backend only                           |
| `@angular/build`   | `~21.1.5`    | `~21.1.5`                              |
| `vitest`           | `^4.0.8`     | frontend unit/store/component baseline |
| `jsdom`            | `^27.1.0`    | frontend DOM test environment baseline |
| `@playwright/test` | `^1.36.0`    | web e2e baseline                       |
| `@angular/core`    | `~21.1.5`    | `~21.1.5`                              |
| `@nestjs/common`   | `^11.0.0`    | `^11.0.0`                              |
| `prisma`           | `^7.4.0`     | `^7.4.0`                               |

Tooling note:

- VS Code Vitest Test Explorer coverage runs depend on the standalone Vitest coverage provider package. For the current `vitest` 4.x baseline we standardize on `@vitest/coverage-v8` and keep `test.coverage.provider = 'v8'` explicit in the root `vitest.config.ts`, so IDE coverage runs do not fail with `ERR_MODULE_NOT_FOUND`.
- Workspace code-coverage reports are standardized through `npm run test:coverage` for unit targets plus the Jest-based `api-e2e` flow, with `Vitest` and `Jest` both writing `text` + `json-summary` + `html` + `lcov` outputs so we can inspect real branch gaps without introducing thresholds yet.
- `apps/web-e2e` stays a browser-validation suite first. The standard workspace entrypoint for it is `npm run test:e2e` / `nx run web-e2e:e2e`; we do not treat `web-e2e:test` as browser coverage because that target only validates Playwright config wiring.

### Explicit uncertainties

- `apps/api-e2e` currently uses a lightweight Jest setup. This is sufficient for the first rollout, but later we may decide to add a more explicit HTTP-level helper if the scenarios become harder to express.
- The current frontend migration intentionally keeps low-value smoke coverage in a few libraries to preserve stable `test` targets while the higher-signal store/component test slices continue incrementally.
- FE store testing depth should stay pragmatic. We should test route-scoped state, transformations, and branching behavior, but avoid snapshot-heavy tests that duplicate template structure without adding confidence.
- Coverage thresholds are intentionally not introduced in this first rollout. We should add them only after the baseline critical slices are covered and stable.

---

## 2) Principles

2.1 Prefer iterative coverage growth over a single large “test hardening” branch.  
2.2 Unit tests come first; e2e follows the already-stabilized critical flows.  
2.3 Prioritize ACL, ownership scoping, auth/session behavior, import/edit flows, and route-scoped state.  
2.4 Keep tests close to the owning project/lib to preserve Nx boundaries and ownership.  
2.5 When a critical behavior changes, update its nearest tests in the same functional slice.  
2.6 Avoid hand-written FE API DTOs in tests as well; use current generated GraphQL types or narrow local test fixtures where appropriate.

---

## 3) Coverage priorities

### 3.1 Priority A — security and access

- auth resolver/service behavior
- guards and role checks
- USER vs ADMIN ownership scoping
- protected-route and redirect behavior on the web side

### 3.2 Priority B — core business rules

- question ordering
- quest import validation / normalization
- pass/scoring behavior
- archive actions and archive read filtering

### 3.3 Priority C — route-scoped FE state

- auth/session store behavior
- quests/profile/admin list view-state persistence
- quest content editor local state transitions
- mapping from GraphQL responses into stable screen view models

### 3.4 Priority D — full user journeys

- login and session recovery
- quest passing
- admin quest editing basics
- archive flows
- import smoke flow

---

## 4) Incremental rollout

### 4.1 Unit rollout

#### Wave U1 — FE auth utility layer

Реализовано в текущем инкременте.

Scope:

- `libs/web/util-auth/src/lib/token/token-storage.ts`
- `libs/web/util-auth/src/lib/storage/auth-user.storage.ts`
- `libs/web/util-auth/src/lib/token/token-payload.ts`
- `libs/web/util-auth/src/lib/redirects/auth-redirects.ts`

Goal:

- lock down storage keys and fallback behavior
- lock down safe return-url handling
- lock down JWT payload parsing helpers

#### Wave U2 — FE auth session layer

Реализовано в текущем инкременте.

Scope of this micro-step:

- `AuthSessionService`
- `LogoutService`
- route guards in `libs/web/util-auth`

Goal:

- verify hydration gating wrappers
- verify logout redirect and side-effect behavior
- verify redirect behavior for guest/auth/admin routes
- verify `AuthStore` hydration/login state transitions in `libs/web/data-access-auth`

#### Wave U3 — backend security and ownership rules

Реализовано в текущих микро-инкрементах.

Scope:

- resolver ACL metadata for `QuestResolver`, `QuestResultResolver`, and `UserResolver`
- protection of `@UseGuards(GqlAuthGuard, RolesGuard)` and `@Roles(...)` on ACL-critical queries/mutations
- auth edge cases not yet covered well enough
- result ownership scoping
- ADMIN-only mutations with meaningful rule branches

Goal:

- catch security regressions before API/web e2e

#### Wave U4 — FE feature stores and editor state

Реализовано в текущих микро-инкрементах.

Scope:

- quest list/card/play stores
- quest content editor store
- admin stores with persistence and pagination behavior

Goal:

- catch route-scoped state regressions without relying only on browser tests

### 4.2 API e2e rollout

#### Wave A1

- login success / failure
- `me` for authenticated user
- unauthenticated access rejection
- USER own-results scoping
- ADMIN broader access in the same domain area

#### Wave A2

- quest pass mutation flow
- archive create + archive read flow
- admin quest create/update basics
- import happy path + blocking validation path

### 4.3 Web e2e rollout

Baseline note:

- `apps/web-e2e` is intentionally pinned to `workers: 1` for the current rollout baseline, because the shared local web server is not yet stable enough under multi-browser parallel startup.
- We should treat this as a stability-first infrastructure decision, not as a permanent performance target, and revisit broader parallelism only after a dedicated hardening pass.
- planned hardening follow-up:
  - isolate the exact race in the current `webServer` startup model
  - validate a stable serving strategy for Playwright runs
  - restore parallel workers only after repeated full-suite green runs confirm the flake is gone

#### Wave W1

- login redirect behavior
- protected-route behavior
- USER quest list → quest card → play → result visibility
- current micro-increment implemented:
  - `apps/web-e2e` now locks guest redirect from `/profile` to `/login` with a preserved `returnUrl`
  - the same Playwright path covers successful login submission, redirect back to `/profile`, and persisted `qa.token` / `qa.me` session state
  - authenticated users opening `/login` are redirected to `/profile` instead of the guest login screen
  - a seeded `USER` browser flow now covers `/quests` -> quest card -> `/quests/:id/play` with real answer confirmation
  - the same scenario locks the outgoing `questPass` payload and the persisted result summary after completion
  - saved-result visibility is now checked again on the quest card and on `/profile`

#### Wave W2

- ADMIN quest create/edit basics
- archive flow from quest/user detail pages
- keep quest import Playwright smoke coverage green
- current micro-increment implemented:
  - a seeded `ADMIN` browser flow now covers `/quests/add` -> quest card -> `/quests/:id/edit`
  - the same Playwright path locks draft creation, edit navigation from the card, and publish-toggle save behavior
  - browser assertions now also verify trimmed `questCreate` / `questUpdate` payloads and the final published quest card state
  - seeded `ADMIN` archive journeys now cover both `/quests/:id` and `/users/:id`
  - the same browser paths lock archive-dialog confirmation with and without a reason, refreshed active-result sections, and final visibility on `/archive`

---

## 5) Current status

Implemented baseline before this rollout:

- backend unit tests exist for auth, guards, quest/user/result resolvers and selected services
- `apps/api-e2e` exists
- `apps/web-e2e` exists and already covers quest import

Approved direction:

- frontend unit/component/store tests move to `Vitest`
- frontend e2e stays on `Playwright`
- backend stays on `Jest`

Implemented so far:

- frontend `apps/web` and `libs/web/**` test targets now use the Angular 21 Vitest-based runner via `@nx/angular:unit-test`
- legacy frontend `jest.config.cts` and `jest-preset-angular` setup files were removed
- minimal smoke specs were added for frontend libraries that previously had no spec files, so their `test` targets remain valid after the runner switch
- existing `apps/web` component spec was adapted from `jest.fn()` to `vi.fn()`
- Wave U1 is now covered in `libs/web/util-auth` with focused unit tests for token storage, auth-user storage, JWT payload parsing, and login/return-url redirect helpers
- Wave U2 is now covered in `libs/web/util-auth` with focused unit tests for `AuthSessionService`, `LogoutService`, and the route guards
- Wave U2 follow-up is now covered in `libs/web/data-access-auth` with focused unit tests for `AuthStore` hydration, login, concurrent hydrate de-duplication, and session reset behavior
- Wave U2 transport follow-up is now covered in `libs/web/data-access-gql` with focused unit tests for auth header injection and forced logout on GraphQL/HTTP 401 session-expiry signals
- Wave U3 has started with focused backend ACL metadata tests in `libs/api/feature-quests`, `libs/api/feature-results`, and `libs/api/feature-users`, locking guard/role requirements on USER+ADMIN reads and ADMIN-only mutations
- Wave U3 resolver ACL lock-down now also covers `QuestionResolver` and `AnswerResolver`, so ADMIN-only question/answer CRUD keeps explicit guard/role protection around data that exposes `isCorrect`
- Wave U3 follow-up now also covers auth and ownership-sensitive runtime regressions:
  - `libs/api/feature-auth`: guard metadata for `login`/`me`/`changeMyPassword` plus JWT-signing and password-change failure branches in `AuthService`
  - `libs/api/feature-results`: `QuestResultResolver` regression tests that keep USER-scoped reads authoritative even if admin-only filters are passed in args
  - `libs/api/feature-quests`: admin mutation runtime branches beyond metadata lock-down, including stable Prisma unique-title conflict remapping in `QuestResolver` and secure default/partial-update behavior in `AnswerResolver`
- Wave U4 has started with focused route-scoped store tests in `libs/web/feature-quests`:
  - `QuestsListStore` now locks persisted applied-view restoration, legacy `take -> pageSize` migration, USER-safe sanitization of admin-only filters, pagination persistence, and selected-quest reset only when the applied view actually changes
  - `QuestCardStore` now locks route-scoped `load()` success / `NOT_FOUND` branches, CTA state derivation from pass-status reads, and delete pending-state cleanup on both success and failure
  - `QuestCardStore` now also locks delete suppression during active loading, explicit `reset()` cancellation of in-flight detail loads, and stale pass-status `NOT_FOUND` responses so older availability checks cannot overwrite a newer card state
  - `QuestPlayStore` now locks route-scoped load branches for available vs already-completed access, confirmation gating before submit, and mutation payload building for confirmed answers
  - `QuestContentEditorStore` now locks snapshot normalization, local question reorder/compaction semantics, and refresh behavior that preserves expanded editor context while new data is loading
  - `libs/web/feature-admin` has now started the admin-store follow-up:
    - `UsersListStore` locks restored list-view persistence, trimmed filter/query mapping, and synced pagination navigation
    - `UserDetailsStore` locks trimmed route-id loading plus `ready` / `not-found` / `error` detail-page branches
    - `ArchiveStore` locks restored archive-view persistence, trimmed archive filter/query mapping, and synced pagination updates
    - `UserResultsStore` locks trimmed route-id loading, user-scoped query mapping, next-page navigation, and error branches for admin user results
  - `libs/web/feature-auth`: `ProfileResultsStore` now locks restored profile-view persistence, quest-option mapping, local sorting, `showMore`, and error branches
  - `libs/web/feature-quests`: `QuestResultsStore` now locks USER vs ADMIN result-block behavior, admin sorting/pagination, and reset/error branches
- Wave U5 / section `17.2.6` is now covered with focused domain-rule regression tests:
  - `QuestionOrderService` now locks update-order normalization below `1`, so moving a question to the start of the sequence keeps the transactional shifting semantics stable
  - `QuestImportService` now locks remapping of Prisma unique-title collisions to the stable API-level `ConflictException`
  - `QuestService` now locks strict scoring exact-match semantics for pass attempts, including “all correct plus extra incorrect” and foreign answer-id submissions that must still score `0`
  - `QuestResultResolver` now locks ADMIN archive relation-filter normalization, including trimming text filters and ignoring blank-only values
- Wave U5 follow-up now also covers critical quest authoring pages in `libs/web/feature-quests`:
  - `QuestAdd` now locks trimmed `questCreate` payload submission, draft-success toast/navigation, and duplicate-title field mapping
  - `QuestEdit` now locks route-scoped form hydration, publish-readiness warning copy for empty content, trimmed `questUpdate` publish payload submission, and duplicate-title field mapping on save
  - `QuestImport` now locks unsupported-file rejection before transport calls, successful preview-state hydration, and single-quest import navigation into `/quests/:id/edit`
- Wave U5 broader FE page-form bundle now also covers admin/auth pages:
  - `libs/web/feature-admin`: `UserAdd` now locks trimmed `adminCreateUser` payload submission, duplicate-email field mapping, and local password-visibility state
  - `libs/web/feature-admin`: `UserEdit` now locks route-scoped user hydration, trimmed `adminUpdateUser` payload submission, role-label derivation, and duplicate-email field mapping
  - `libs/web/feature-auth`: `Login` now locks successful post-login redirect via safe `returnUrl`, invalid-credentials error mapping, and password-visibility state
- Wave U5 route-page shell follow-up now also covers quest/profile pages:
  - `libs/web/feature-quests`: `QuestsList` now locks constructor load, filter/sorting delegation, and dirty-controls auto-apply when the controls panel collapses
  - `libs/web/feature-quests`: `QuestCard` now locks route-scoped loading for both stores, admin result-sorting delegation, and copy-link success feedback
  - `libs/web/feature-quests`: `QuestPlay` now locks route-scoped load plus answer-selection / confirm / submit action delegation
  - `libs/web/feature-auth`: `Profile` now locks constructor load, role-label derivation, filter/sorting/show-more delegation, and dirty-controls auto-apply on panel collapse
- Wave U5 admin page-shell follow-up now also covers directory/archive/detail pages in `libs/web/feature-admin`:
  - `Users` now locks constructor load, filter/sorting delegation, role-label rendering, and dirty-controls auto-apply on panel collapse
  - `Archive` now locks constructor load, filter/sorting delegation, archive/system fallback labels, and dirty-controls auto-apply on panel collapse
  - `UserCard` now locks route-scoped loading for detail + results stores, pagination/reload delegation, archive-dialog happy-path, and admin password-reset happy-path
- Wave U5 app-edge/dialog follow-up now also covers routing fallbacks and confirm flows:
  - `apps/web`: `appRoutes` now lock the root redirect, `/login` matcher, authenticated shell route, and wildcard 404 fallback
  - `apps/web`: `LandingRedirect` and `NotFound` now lock empty redirect-page rendering and stable `qa-not-found-block` rendering
  - `libs/web/feature-admin`: `AdminResetPasswordDialog` now locks cancel behavior, trimmed password submission, and whitespace-only validation
  - `libs/web/feature-quests`: `QuestDeleteDialog`, `QuestionDeleteDialog`, and `AnswerDeleteDialog` now lock rendered confirmation copy plus cancel/confirm close semantics
- Wave U5 shared UI follow-up now also covers reusable shell/state/result blocks in `libs/web/ui`:
  - `AppShell` now locks admin-only navigation visibility, mobile/desktop sidenav behavior, theme-toggle derivation, and manual logout delegation
  - `PageHeader` and `EmptyState` now lock projected action slots together with their primary copy inputs
  - `ErrorBlock`, `LoadingBlock`, and `NotFoundBlock` now lock retry/loading/404 presentation contracts shared across pages
  - `ResultCard` now locks result meta rendering, optional action-link presence, and archive-request behavior including the disabled branch
- Wave U5 cross-cutting provider/decorator follow-up now also covers shared auth wiring and GraphQL contracts:
  - `libs/web/data-access-auth`: `provideWebDataAccessAuth` now locks `AUTH_SESSION` aliasing to the existing `AuthStore` instance
  - `libs/web/data-access-gql`: `GRAPHQL_ENDPOINT` now locks the default `/api/graphql` endpoint and `QUEST_RESULT_ARCHIVE_CREATE_MUTATION` now locks the archive mutation document shape
  - `libs/api/util-authz`: `Roles` now locks metadata storage and `CurrentUser` now locks GraphQL `req.user` extraction used by resolver authz wiring
- Wave U5 `web-data-access-auth` auth-session follow-up now also covers store/API edge cases:
  - `AuthStore` now locks stale-hydration protection when a newer token replaces the in-flight session
  - `AuthStore` now locks explicit `setToken` / `clearToken` transitions, repeated `ensureHydrated()` no-op behavior after readiness, and `loginState` cleanup on transport-level login failure
  - the library public API now also locks that `provideWebDataAccessAuth` stays exported while `AuthStore` remains internal
- Wave U5 frontend bootstrap/transport follow-up now also covers app-level and GraphQL edge contracts:
  - `apps/web`: `main` now locks bootstrap success/error handling for `bootstrapApplication(App, appConfig)` and `appRoutes` now also lock lazy auth/quest/admin route bundle loading
  - `libs/web/data-access-auth`: `AuthStore` now also locks the `me: null` hydration branch together with concurrent `ensureHydrated()` caller de-duplication
  - `libs/web/data-access-gql`: `provideWebDataAccessGql` now also locks `ApolloLink.from(...)` composition and default endpoint fallback, while `auth-error-link` now also locks `statusCode: 401` and malformed GraphQL error payload handling
- Wave U5 app-shell/auth-transport follow-up now also covers session-blocking UI and auth-header rewrite details:
  - `apps/web`: `App` now locks both root-shell render branches, including the blocking `qa-loading-block` state while auth restoration is in progress
  - `apps/web`: `provideAppAuthLogoutHandler` now also locks stable `AUTH_LOGOUT_HANDLER` provider identity in addition to the existing logout side-effect branches
  - `libs/web/data-access-gql`: `auth-link` now also locks stale `Authorization` header replacement and the no-token branch where non-`HttpHeaders` transport metadata must remain untouched
- Wave U5 auth/admin page-branch follow-up now also covers user-facing error and cancel semantics:
  - `libs/web/feature-auth`: `Login` now also locks throttling error mapping, busy-submit suppression, and theme-toggle state/ARIA-label behavior
  - `libs/web/feature-auth`: `Profile` now also locks admin role labeling, missing-selected-quest option fallback, and the clean collapse branch where controls should not auto-apply
  - `libs/web/feature-admin`: `UserCard` now also locks route-empty reset behavior, archive-dialog cancel/failure branches, previous-page fallback after archiving the last visible item, blank password dialog handling, and password-reset failure messaging
- Wave U5 quests page-edge follow-up now also covers card/import/authoring failure semantics:
  - `libs/web/feature-quests`: `QuestCard` now also locks route-empty reset behavior, draft-only copy-link rejection, delete-dialog cancel/success flows, archive-dialog cancel handling, previous-page fallback after archiving the last visible result, and the precise backend-null archive failure message
  - `libs/web/feature-quests`: `QuestPlay` now also locks the empty-route reset branch and the empty selected-answer helper path used by single-choice rendering
  - `libs/web/feature-quests`: `QuestImport` now also locks oversize-file rejection, empty-file warning, preview null-payload failure handling, multi-quest import navigation, and preview issue/status formatting helpers
  - `libs/web/feature-quests`: `QuestAdd` and `QuestEdit` now also lock whitespace/generic-failure form branches together with the explicit editor-driven content-missing reset path
- Wave U5 shared frontend runtime follow-up now also covers cross-feature `web-ui` and `web-util-auth` helpers:
  - `libs/web/ui`: `QaCompactPaginatorComponent` now also locks custom labels/ARIA/title rendering and disabled navigation semantics when movement is unavailable
  - `libs/web/ui`: `QaResultArchiveDialogComponent` now also locks dialog data rendering plus the omitted-subtitle branch when no secondary line is provided
  - `libs/web/ui`: `QaToastService` now also locks custom error-action overrides, and `ThemeService` now also locks the storage-write failure branch while keeping theme application intact
  - `libs/web/util-auth`: `LogoutService` now also locks logout completion without an optional handler and propagates the router navigation result, while auth guards now explicitly lock `ensureHydrated()` execution for guest/admin-only flows
- Wave U5 frontend barrel/export follow-up now also covers root entrypoints across shared/data-access/feature libs:
  - `libs/web/data-access-gql`: root `src/index.ts` now locks the public GraphQL bootstrap/runtime surface, and `src/lib/generated/index.ts` now locks the generated fragment-helper barrel itself
  - `libs/web/feature-admin`, `libs/web/feature-auth`, and `libs/web/feature-quests`: root `src/index.ts` barrels now lock the intended route exports together with the currently kept legacy placeholder/component surface
  - `libs/web/ui` and `libs/web/util-auth`: root `src/index.ts` barrels now lock their shared export surfaces end to end so cross-feature imports stay stable across components, providers, contracts, redirects, services, and guards
- Wave U5 weakest-branch frontend follow-up now also covers `web-feature-auth` + `web-feature-admin` runtime edges:
  - `libs/web/feature-auth`: `ProfileResultsStore` now also locks invalid persisted-view normalization, reset-to-default persistence, missing-payload failure handling, selected-quest fallback from result items, and stale-request-token protection against older responses overwriting newer loads
  - `libs/web/feature-auth`: `Profile` now also locks empty-target filter fallback, extra sorting branches, default summary/highlight copy, and the generic selected-quest label used when a filtered quest title is unavailable
  - `libs/web/feature-admin`: `UserResultsStore` now also locks previous-page/page-size paging branches, redundant paging no-op paths, explicit reset behavior, and the null-page payload error branch
  - `libs/web/feature-admin`: `Archive` now also locks non-Enter filter behavior, extra sorting branches, paging/refresh delegation, and default summary/highlight labels for the untouched archive view
  - `libs/web/feature-admin`: `Users` now also locks non-Enter filter behavior, extra role/sorting branches, paging/select-user delegation, and default summary/highlight labels for the untouched users list view
- Wave U5 quests/runtime follow-up now also covers additional `web-feature-quests` + `web-data-access-gql` helper branches:
  - `libs/web/feature-quests`: `QuestsList` now also locks admin subtitle/status summaries, default user-view labels, extra sorting/draft-filter branches, paging/select delegation, and the clean expanded-controls path
  - `libs/web/feature-quests`: `QuestAdd` now also locks required-field validation copy and duplicate-title API-error cleanup after the title changes again
  - `libs/web/feature-quests`: `QuestImport` now also locks success-status copy, preview collection helpers, tracking helpers, file-picker/drop-zone branches, explicit clear/reset behavior, no-op preview/import guards, and the null import-payload error branch
  - `libs/web/data-access-gql`: generated `gql()` now also locks additional known document lookup (`QuestsDocument`), while fragment-masking helpers now also lock nullable/readonly `useFragment` branches and the deferred-metadata path where the fragment name is missing
- Wave U5 weakest quest-editor follow-up now also covers the remaining high-value `web-feature-quests` editor branches:
  - `libs/web/feature-quests`: `QuestContentEditorStore` now also locks refresh rethrow behavior with preserved content, downward local reorder, blank/same quest-id handling, collapse no-op semantics, stale request-token protection, and initial load error-state mapping
  - `libs/web/feature-quests`: `QuestContentEditorSection` now also locks blocked create-panel toggles, not-found propagation during question creation, refresh-fallback info messaging after successful saves, inline answer-update error mapping, and question-delete cancel behavior
- Wave U5 editor-helper follow-up now also covers the last low-level `web-feature-quests` helper branches in the nested editor UI:
  - `libs/web/feature-quests`: `CreateQuestionPanel` now also locks early no-op scroll/focus calls before `ViewChild` refs are available
  - `libs/web/feature-quests`: `CreateAnswerPanel` now also locks missing child-ref no-op behavior and touched-only matcher branches for valid and `null` controls
  - `libs/web/feature-quests`: `QuestionRow` and `QuestionDetailsBlock` now also lock safe no-op delegation when nested child refs are still absent, plus the default false branches for empty answer edit/delete ids
- Wave U5 runtime quest follow-up now also covers high-value branch gaps in `libs/web/feature-quests`:
  - `QuestPlayStore` now also locks blank-id local failures, unauthenticated and not-found load mapping, current-question pre-confirm validation, pre-ready submit guard, and submit-time `already completed` / unauthenticated branches
  - `QuestResultsStore` now also locks USER no-op semantics for admin-only controls, redundant paging no-op paths, reset-view reload behavior, null-page payload failure handling, and reset/reload idle semantics without a quest id
  - `QuestCard` now also locks default summary/highlight copy, explicit reload/apply/reset/pagination delegation, unknown sorting fallback, clipboard fallback branches, delete guard/error branches, and archive reload-vs-previous-page behavior with explicit reason forwarding
- Wave U5 `QuestContentEditorSection` follow-up now also covers the broadest remaining component-level editor branches:
  - `QuestContentEditorSection` now also locks expanded-question summary helpers, collapse-all cleanup across nested editor state, question-edit bootstrapping/toggle-off behavior, answer-create panel orchestration, trimmed question/answer create-update happy-paths, answer-create not-found propagation, and successful correct-answer delete refresh/toast behavior
- Wave U5 quest-editor leaf follow-up now also covers the remaining low-level template/runtime branches inside nested editor components:
  - `CreateQuestionPanel` now also locks rendered quest/order meta, inline validation and submit error copy, and idle-vs-loading submit button states
  - `CreateAnswerPanel` now also locks rendered question meta, checkbox state, submit-error copy, and disabled/loading submit branches driven by parent work flags
  - `QuestionRow` now also locks collapsed-vs-expanded rendering so the nested details block only appears when the row is open
  - `QuestionDetailsBlock` now also locks empty-answer copy, default action labels, active edit/create/delete branches, and disabled action states while parent work is pending
  - `QuestionRowHeader`, `QuestionEditForm`, and `AnswerEditForm` now also lock their visible summary/meta copy and expanded/loading/default button-state branches
- Wave U5 quest-authoring runtime follow-up now also covers the next high-value `web-feature-quests` authoring gaps:
  - `QuestEdit` now also locks pending/ready/published-warning publication readiness states, duplicate-title API-error cleanup, blank trimmed-field submit guards, stale route-load protection, and empty-route local not-found handling
  - `QuestContentEditorStore` now also locks question create/update mutation flows with local reorder and expansion, answer create/update/delete mutation flows with normalized answer ordering, successful question-delete compaction, and stable fallback errors when mutation payloads are missing
- Wave U5 `QuestContentEditorSection` orchestration follow-up now also covers the remaining editor-shell runtime gaps:
  - `QuestContentEditorSection` now also locks explicit reload delegation, create-panel open/close seeding, generic question-create inline error mapping, answer-edit bootstrapping/toggle-off behavior, answer-update success and not-found branches, successful question-delete cleanup across nested editor state, and generic delete-failure toast mapping for both question and answer flows
- Wave U5 `web-ui` runtime follow-up now also covers the remaining weakest shared shell/service branches:
  - `AppShell` now also locks regular-user navigation visibility, mobile-shell rendering, support footer wiring, and dark-theme toggle labels/icons
  - `QaCompactPaginator`, `QaErrorBlock`, `QaResultArchiveDialog`, and `QaResultCard` now also lock no-op/fallback paths for absent actions or invalid input together with optional subtitle/message/action rendering and custom aria/title metadata
  - `ThemeService` and `QaToastService` now also lock non-persisting init behavior plus the remaining default/custom action combinations used by shared frontend notifications
- Wave U5 final `web-ui` low-yield follow-up now also closes the last shared runtime gaps before the next e2e slice:
  - `QaListControlsPanel` now also locks expanded heading/description rendering, custom action labels, active-filter indicator copy, disabled expanded actions, and custom collapsed-label wiring
  - `QaResultCard` now also locks archive-only and link-only action layouts, default aria/title metadata, and stable array-command `RouterLink` binding
- Wave U5 backend auth/config plumbing follow-up now also covers module/decorator/DTO contracts across API shared slices:
  - `libs/api/feature-auth`: `ThrottleLogin` now locks login-specific throttler metadata, auth DTO contracts now lock string field metadata, and `FeatureAuthModule` now locks Prisma/Passport/JWT wiring plus exported auth providers
  - `libs/api/feature-config`: `ApiConfigModule` now locks global `ConfigModule.forRoot` bootstrap with cached env loading, and the library public API now locks the exported module surface
  - `libs/api/util-authz`: the public API surface now also locks exported guards, decorators, and shared auth types in addition to the lower-level guard/decorator specs
- Wave U5 backend module-wiring follow-up now also covers Prisma entrypoints, feature modules, DTO metadata, and root app bootstrap:
  - `libs/api/data-access-prisma`: `PrismaModule` now locks `PrismaService` + `PRISMA` alias wiring and the library public API now locks exported backend entrypoints
  - `libs/api/feature-quests`, `libs/api/feature-results`, and `libs/api/feature-users`: feature modules now lock Prisma import wiring, resolver/service provider sets, representative DTO field metadata, and exported module entrypoints
  - `apps/api`: `AppModule` now locks GraphQL root config, throttler bootstrap, feature imports, and `HealthController` registration
- Wave U5 backend generated-export follow-up now also covers sub-entrypoints and DTO barrels:
  - `libs/api/data-access-prisma`: generated `gql` and `prisma-client` sub-entrypoints now lock stable runtime enums and `PRISMA` token identity used across backend imports
  - `libs/api/feature-users`: the DTO barrel now locks exported admin/user input and paging contracts behind a single import surface
- Wave U5 frontend GraphQL runtime follow-up now also covers Apollo bootstrap and generated helper contracts in `libs/web/data-access-gql`:
  - `provideWebDataAccessGql` now locks `APOLLO_OPTIONS` bootstrap against the configured endpoint, `HttpLink.create(...)`, and `InMemoryCache`
  - generated `gql()` now locks stable lookup from known operation source strings to typed document nodes while keeping safe unknown-source fallback
  - generated fragment-masking helpers now lock `makeFragmentData`, `useFragment`, and deferred-fragment readiness checks used by the current codegen runtime
  - the library public API now also locks exported runtime helpers/documents such as `gql`, `useFragment`, and `LoginDocument`
- Wave U5 quest-editor UI follow-up now also covers the admin content-editor subtree in `libs/web/feature-quests`:
  - `QuestContentEditorSection` now locks create-action labeling, next-order derivation, expanded-question cleanup, and trimmed question-create submission with post-refresh expansion
  - `QuestionRow`, `QuestionDetailsBlock`, and `QuestionRowHeader` now lock editor row event forwarding and nested answer-create focus/scroll delegation
  - `CreateQuestionPanel` and `CreateAnswerPanel` now lock cancel/submit outputs together with imperative focus/scroll/reset helpers used by the editor shell
  - `QuestionEditForm` and `AnswerEditForm` now lock edit action outputs, and answer-form error-state matching stays touch-only for inline validation UX
- Wave U5 shared app/provider/route follow-up now also covers frontend entrypoint wiring:
  - `apps/web`: `appConfig` now locks branded `TitleStrategy` behavior so route titles resolve to `<route> — Квесты` with fallback to the base app title
  - `libs/web/ui`: `provideWebUi` now locks theme initialization, shared `MatPaginatorIntl` wiring, stable snackbar defaults, and `QaCardComponent` content projection
  - `libs/web/feature-auth`, `libs/web/feature-admin`, and `libs/web/feature-quests`: lazy route entrypoints now lock route order, component bindings, guards, and titles
- Wave U5 GraphQL document follow-up now also covers generated frontend operation contracts in `libs/web/data-access-gql`:
  - auth/profile documents now lock stable printed contracts for `Login`, `Me`, and `MyQuestTotalResults`
  - quest documents now lock answer/question admin fragments together with quest list/detail, quest pass-status, quest pass, and import operation shapes
  - user/archive documents now lock admin user CRUD mutations, user list/detail reads, and archive-list fragment/query structure used by the frontend data layer
- Wave U5 shared utility/contract follow-up now also covers cross-slice frontend/backend helpers:
  - `libs/web/feature-admin`: admin form error helpers now lock duplicate-field resolution, not-found detection, and fallback message extraction across nested error payloads
  - `libs/web/feature-quests`: Apollo error helpers now lock duplicate-title resolution plus auth/not-found/already-completed detection across GraphQL and network error shapes
  - `libs/web/util-auth`: auth session/logout contracts now lock stable injection-token names, logout reasons, and the runtime-facing signal port shape used by auth services
  - `libs/api/data-access-prisma` and `libs/api/util-authz`: shared backend token/type contracts now lock `PRISMA` symbol identity and aligned `JwtPayload` / `RequestUser` identity fields
- Wave U5 backend DTO follow-up now also expands GraphQL contract locking across API feature slices:
  - `libs/api/feature-auth`: auth DTO contracts now also lock runtime payload/input shapes in addition to login/password GraphQL metadata
  - `libs/api/feature-users`: DTO contracts now also lock `userName` / `role` / `newPassword` metadata, list filter/page wiring, and stable ordering defaults
  - `libs/api/feature-quests`: DTO contracts now also lock question/answer CRUD metadata, pass/import preview DTOs, `questForPass` shapes, and stable ordering/pass-status enum defaults
  - `libs/api/feature-results`: DTO contracts now also lock richer archive filter metadata, active/archive page fields, `myTotalResults` args, and default descending ordering for result lists
- Wave U5 e2e infrastructure follow-up now also covers support/config baselines:
  - `apps/api-e2e`: support-hook tests now lock `global-setup` wait-for-port behavior and `global-teardown` port cleanup/message wiring without requiring the full contract suite
  - `apps/web-e2e`: Playwright config tests now lock the current `workers: 1` stability baseline, local web-server command/url wiring, `BASE_URL` overrides, and the three-browser project set
  - both e2e apps now expose lightweight `test` targets so these infrastructure checks participate in the normal workspace unit baseline
- Wave A1 has now started in `apps/api-e2e`:
  - GraphQL auth contract coverage replaces the default `/api` smoke with seeded `login` success/failure and authenticated/unauthenticated `me`
  - `questResultsPage` now locks USER ownership scoping against admin-only filters and confirms ADMIN global access in the same results area
- Wave A2 has now started in `apps/api-e2e`:
  - seeded `quest pass flow` coverage now locks `questPassStatus` before and after passing an available published quest
  - `questForPass` and `questPass` are covered together, including persisted result creation and rejection of a repeated second pass
  - admin quest create/update basics are now covered through an `ADMIN` create → update → publish flow with `USER` visibility checked before and after publication
  - archive creation + archive read flow is now covered through a fresh `USER` result archived by `ADMIN`, with assertions for both admin archive-page visibility and the owning user’s `myQuestResultArchives`
  - import happy-path is now covered through `questImportPreview` + `questImport`, including normalization of imported content, forced draft creation, and hidden draft visibility for `USER`
  - import blocking validation is now covered through previewed domain errors and `questImport` rejection for invalid packages
- Wave W1 has now started in `apps/web-e2e`:
  - guest redirect from `/profile` to `/login` is covered with preserved `returnUrl`
  - login submission now proves redirect back to the requested protected route and persisted auth session state in localStorage
  - authenticated users opening `/login` are redirected to `/profile`
  - a seeded `USER` journey now proves `/quests` -> quest card -> play -> saved-result visibility with mocked GraphQL contract responses
  - the same path verifies confirmed answers are sent through `questPass` in the expected payload shape
- Wave W2 has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves draft quest creation, quest-card edit navigation, and publishing through `/quests/:id/edit`
  - the same path verifies the outgoing `questCreate` and `questUpdate` payloads after UI-level trimming and publication toggle changes
  - seeded `ADMIN` archive journeys now prove result transfer to archive from both quest and user detail pages
  - the same paths verify trimmed optional archive reason handling, refreshed result sections, and archive-page visibility for moved entries
- Wave W3 admin-management follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/users` -> `/users/add` -> `/users/:id` -> `/users/:id/edit` as one browser flow
  - the same path verifies trimmed `adminCreateUser`, `adminResetPassword`, and `adminUpdateUser` payloads together with role changes rendered on the user card
  - after editing, the journey now also proves the updated user stays discoverable through users-list filters with the expected GraphQL filter payload
- Wave W4 profile self-service follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves `/profile` result rendering together with `show more`, sorting, and quest-filter interactions in one browser flow
  - the same path verifies the corresponding `myQuestTotalResults` GraphQL args after pagination/filter changes
  - after filtering, the journey now also proves navigation from a profile result card back to the linked quest page with the persisted latest-result state
- Wave W5 self-service password-change follow-up has now started in `libs/web/feature-auth` and `apps/web-e2e`:
  - frontend auth routes now include a protected `/profile/password` screen linked from `/profile`
  - the new page now uses the generated `ChangeMyPasswordDocument` and is covered by unit tests for local validation, invalid-current-password mapping, generic submit failure, and success navigation
  - a seeded `USER` Playwright journey now proves opening the page from `/profile`, submitting `changeMyPassword`, returning to `/profile`, and handling invalid current-password errors in place
- Wave W6 archive browser follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/archive` default rendering together with paginator navigation and page-size changes
  - the same browser path verifies `questResultArchivesPage` args for default load, paging, filter application, and score-based sorting
  - archive entries are now also covered as navigation sources to linked `/users/:id` and `/quests/:id` screens, while a companion branch locks archive empty-state and reset behavior
- Wave W7 admin quest-catalog browser follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/quests` default admin rendering together with paginator navigation and page-size changes
  - the same browser path verifies `questsPage` args for default load, paging, title filtering, draft-only filtering, title sorting, and post-delete catalogue refresh
  - quest cards are now also covered as navigation sources to the linked author `/users/:id` page, while the main branch locks delete confirmation and return to the persisted filtered catalogue
  - a companion branch now locks quests-list empty-state rendering, admin CTAs, and reset behavior after an impossible filter
- Wave W8 admin user-browser follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/users` default list rendering together with paginator navigation and page-size changes
  - the same browser path verifies `usersPage` args for default load, paging, user-name filtering, role filtering, and entry into `/users/:id` from the filtered list
  - `/users/:id` is now also covered for active-results pagination and page-size changes, including the outgoing `questResultsPage` args and navigation from a result card to the linked `/quests/:id`
  - a companion branch now locks users-list empty-state rendering, the add-user CTA, and reset behavior after an impossible filter
- Wave W9 admin quest content-editor follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/quests/:id/edit` inline content-editor work without leaving the quest edit screen
  - the same browser path verifies trimmed `QuestionCreate`, `QuestionUpdate`, `QuestionDelete`, `AnswerCreate`, `AnswerUpdate`, and `AnswerDelete` payloads from the real editor controls
  - publication-readiness feedback is now covered across empty quest, question-without-answers, ready, and post-delete states
  - confirm dialogs for answer/question deletion are now also exercised together with success toasts and the final empty-editor view
- Wave W10 user quest-catalog browser follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves `/quests` default catalogue rendering together with paginator navigation and page-size changes
  - the same browser path verifies `questsPage` args for default load, paging, title filtering, and title-desc sorting without exposing admin-only draft filters
  - navigation from the filtered catalogue into `/quests/:id` and back is now covered while preserving the applied list state
  - a companion branch now locks user-side empty-state rendering, reset behavior after an impossible filter, and absence of admin-only catalogue CTAs
- Wave W11 admin quest-results browser follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/quests/:id` result-block rendering together with paginator navigation and page-size changes
  - the same browser path verifies `questResultsPage` args for default load, paging, score-based sorting, and reset back to default completedAt ordering
  - navigation from a quest result card to the linked `/users/:id` page is now covered as part of the quest-card browsing flow
  - a companion branch now locks the admin empty-results state on the quest card when no completed passes exist for the current quest
- Wave W12 admin import-to-publish browser follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` journey now proves `/quests/import` preview/import flow end to end and then continues into `/quests/:id/edit`
  - the same browser path verifies `QuestImportPreview`, `QuestImport`, and `QuestUpdate` payloads, including trimmed publish edits and `isDraft: false`
  - imported questions and answers are now also covered as immediately visible editor content after redirect to the edit page
  - the journey finishes on `/quests/:id`, proving the imported draft becomes a published quest card with an active start CTA after the edit step
- Wave W13 app-shell navigation and logout follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves protected shell navigation across `/profile`, `/quests`, and `/profile/password`
  - the same browser path verifies USER-only menu visibility, logout redirect to `/login`, and cleanup of `qa.token`, `qa.me`, and persisted view-state keys
  - a companion `ADMIN` journey now proves role-based shell navigation to `/users` and `/archive` together with return to `/profile` via the shell brand
  - the shell follow-up also locks the default GraphQL requests behind profile, quests, users, and archive entry points reached from the protected menu
- Wave W14 ACL route-handling follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves direct opens of admin-only routes redirect safely back to `/profile`
  - the same browser path verifies admin-only page queries do not load before the redirect finishes
  - a guest follow-up now locks `returnUrl` preservation for direct admin-only deep links under `/users/*` and `/quests/import`
  - the browser suite now also covers the shared 404 recovery path for both guests and authenticated users via the not-found home action
- Wave W15 draft-visibility and preview-pass follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves direct draft `/quests/:id` and `/quests/:id/play` links end in the expected not-found state
  - the same slice now verifies `ADMIN` sees draft-specific quest-card behavior, including the preview-only hint and отсутствие copy-link CTA
  - a companion `ADMIN` browser path now covers draft preview passing through `/quests/:id/play`, including the non-persisted result branch and return to the draft card
  - the flow also locks the `ALREADY_COMPLETED` screen for a published quest opened directly on `/quests/:id/play`
- Wave W16 view-state persistence follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves `/quests` keeps applied title filtering, title sorting, and enlarged page size after a hard reload
  - the same browser path verifies the first `Quests` query after reload is restored from persisted `qa.view.quests` state rather than default args
  - a companion `ADMIN` browser path now proves `/archive` keeps applied user/archive-reason filters, score sorting, and enlarged page size after a hard reload
  - the admin branch also verifies the first `questResultArchivesPage` query after reload is driven by persisted `qa.view.archive` state instead of default controls
- Wave W17 completed-quest re-entry follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves navigation from `/profile` into an already completed quest through the real result-card link
  - the same browser path verifies the quest card shows the latest own result and keeps the play CTA disabled with the completed-state hint
  - direct open of `/quests/:id/play` is now also locked for the same completed quest, including the persisted result id on the `ALREADY_COMPLETED` screen
  - the journey finishes by returning to `/profile`, proving the completed quest remains reachable through the user results feed
- Wave W18 retryable error-state follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves `/quests` can recover from an initial GraphQL failure through the shared `Повторить` action
  - the same follow-up now verifies `/profile` keeps its shell context while the results block transitions from error to ready after retry
  - a companion `ADMIN` journey now proves `/archive` recovers from an initial load failure through the same retryable error-block contract
  - the browser suite now also locks that each retry path issues the expected second GraphQL request before the ready state appears
- Wave W19 theme persistence follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves the shell theme toggle switches `/profile` from the default light mode to dark and keeps that theme after a hard reload
  - the same browser path verifies logout clears `qa.token` / `qa.me` but leaves the persisted `qa.theme` value and dark document classes intact on `/login`
  - a companion `ADMIN` journey now starts from a persisted dark theme on `/archive`, switches back to light through the real shell toggle, and keeps the light theme after reload
  - both branches now lock the real document-class contract (`theme-light` / `theme-dark` plus Tailwind `dark`) together with `localStorage` theme persistence
- Wave W20 auth-expiration handling follow-up has now started in `apps/web-e2e`:
  - a seeded `USER` journey now proves GraphQL `UNAUTHENTICATED` on `/quests` triggers logout, clears session/view-state, and redirects to `/login` with `returnUrl=/quests`
  - a companion `ADMIN` journey now covers the network `401` branch on `/archive`, proving the same logout-and-redirect behavior for HTTP unauthorized responses
  - the same follow-up now also locks bootstrap `me` hydration failure on `/profile/password`, ensuring protected content never becomes usable before the redirect to `/login?returnUrl=...`
  - all branches now verify auth-expiration cleanup preserves unrelated theme persistence while dropping `qa.token`, `qa.me`, and the stored list/result view-state
- Wave W21 login error-handling follow-up has now started in `apps/web-e2e`:
  - the guest login page now has browser coverage for invalid credentials, including stable inline auth error copy, preserved `returnUrl`, and unchanged anonymous storage state
  - a companion branch now covers rate-limited login attempts and proves the user stays on `/login`, sees the throttling copy, and can retry from the same screen
  - the same slice now also covers the generic API/login failure branch with fallback error wording on the public login page
  - the follow-up additionally locks that the public login theme toggle remains usable and persists `qa.theme` even after a failed submit
- Wave W22 admin form conflict-error follow-up has now started in `apps/web-e2e`:
  - duplicate-email handling on `/users/add` is now covered in-browser with route stability, preserved entered values, and field-level error mapping instead of a generic page failure
  - duplicate user-name handling on `/users/:id/edit` is now covered through the real edit screen, proving the admin remains on the same route and sees the inline conflict message on the offending field
  - duplicate quest-title handling is now covered on both `/quests/add` and `/quests/:id/edit`, including preserved description values after the failed submit
  - all four conflict branches now also lock that changing the offending field clears the API-level validation message from the form
- Wave W23 protected returnUrl role-aware follow-up has now started in `apps/web-e2e`:
  - a guest deep-link into `/quests/import` is now covered through the full `/login?returnUrl=...` chain, successful `ADMIN` login, return to the protected import page, and continuation into `/quests/:id/edit` after import
  - the same browser path verifies the outgoing `Login`, `QuestImportPreview`, and `QuestImport` payloads after the protected return chain completes
  - a companion branch now covers a guest deep-link into `/users` followed by `USER` login, proving the app resolves the protected return safely to `/profile` instead of exposing admin content
  - the role-aware branch also locks that admin-only users-list queries stay untouched when a non-admin session finishes the login flow from an admin deep link
- Wave W24 password re-auth follow-up has now started in `apps/web-e2e`:
  - a guest deep-link into `/profile/password` is now covered through the full `/login?returnUrl=...` chain and successful `USER` login back to the protected password page
  - the same browser path verifies the real `changeMyPassword` form submission and redirect back to `/profile` after success
  - after logout, the follow-up now also proves the old password is rejected on `/login` while the new password becomes valid immediately for the same account
  - the full self-service chain now locks the outgoing `Login` and `ChangeMyPassword` payloads across initial login, failed old-password re-auth, and successful new-password login
- Wave W25 browser form-validation follow-up has now started in `apps/web-e2e`:
  - admin create/edit forms for users and quests now have browser-level coverage for local required/format validation before any mutation transport starts
  - the same browser slice proves invalid `/users/add`, `/users/:id/edit`, `/quests/add`, and `/quests/:id/edit` submissions stay on the same route and show inline field-level errors without firing their create/update mutations
  - quest-create validation is now also locked for whitespace-only values after trim-based preflight, matching the current unit contract
  - a companion `USER` branch now covers local `/profile/password` validation for blank current password and mismatched confirmation without triggering `changeMyPassword`
- Wave W26 landing and login-redirect follow-up has now started in `apps/web-e2e`:
  - the public landing route `/` is now covered in-browser for guest users, including redirect to `/login` and successful login without `returnUrl` ending on `/profile`
  - the same browser slice now proves authenticated users opening `/` are redirected straight to `/profile` through the real landing guard
  - a companion `USER` branch now covers `/login?returnUrl=%2Farchive`, proving a non-admin session is resolved safely back to `/profile` and does not trigger archive-page data loading
  - an `ADMIN` branch now covers the same `/login?returnUrl=%2Farchive` entry and proves the requested admin page opens with the expected archive query
- Wave W27 admin reset-password re-auth follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` browser journey on `/users/:id` now covers the real reset-password dialog, including trimmed `adminResetPassword` payload for the selected managed user
  - the same browser path now continues through shell logout and the public `/login` page, proving the old password is rejected with the standard invalid-credentials copy
  - a successful follow-up login with the freshly reset password is now covered end to end, including redirect to `/profile` and hydrated `USER` session state
  - the slice also locks the final persisted `qa.token` / `qa.me` values together with the pair of outgoing `Login` payloads across failed old-password and successful new-password attempts
- Wave W28 admin conflict-recovery follow-up has now started in `apps/web-e2e`:
  - `/users/add` now has browser coverage not only for duplicate-email error visibility but also for the full recovery path where correcting the email leads to successful create and redirect to `/users/:id`
  - the same admin user slice now continues into `/users/:id/edit`, proving a duplicate user-name conflict can be corrected and then completed successfully on the second submit
  - a companion quest branch now covers `/quests/add` duplicate-title recovery through successful create and then `/quests/:id/edit` duplicate-title recovery through successful publish
  - the recovery follow-up also locks both failed and successful payloads for admin user and quest create/update mutations across the whole correction chain
- Wave W29 quest import recovery follow-up has now started in `apps/web-e2e`:
  - `/quests/import` now has browser coverage for preview transport failure with the generic retryable action error and successful recovery on the next preview attempt
  - the same import slice now covers failed `QuestImport` submission that keeps the operator on `/quests/import` with preserved preview state before a successful retry to `/quests/:id/edit`
  - a companion branch now covers replacing a preview-invalid file with a valid one, proving stale invalid-preview state is cleared before the next successful preview/import cycle
  - the follow-up also locks repeated `QuestImportPreview` and `QuestImport` payloads across failed and successful attempts in the same browser journey
- Wave W30 mutation recovery follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` browser journey on `/quests/:id` now covers `QuestDelete` failure and retry, proving the operator stays on the quest card after the first failed confirmation and reaches the catalogue after the successful retry
  - the same browser slice now covers `questResultArchiveCreate` failure and retry from the real quest-card result block, including preserved active-result visibility before the successful archive clears the section
  - a companion `USER` path now covers generic `changeMyPassword` failure on `/profile/password`, proving fallback submit-error copy stays visible and the unchanged form can be resubmitted successfully
  - the recovery follow-up also locks repeated delete/archive/password-change payloads across failed and successful attempts in the same browser journeys
- Wave W31 controls-panel auto-apply follow-up has now started in `apps/web-e2e`:
  - the shared `ListControlsPanel` collapse contract is now covered on `/quests`, proving dirty title-filter and sorting changes are applied when the operator clicks `Свернуть панель` instead of `Применить`
  - a companion `USER` branch now covers `/profile`, proving a changed quest filter is applied on collapse and refreshes the result feed without an explicit apply click
  - admin follow-ups now cover `/users` and `/archive`, proving dirty filters on those screens also trigger the corresponding filtered GraphQL reads on panel collapse
  - the browser suite now additionally locks the exact outgoing query args for all four collapse-driven auto-apply branches
- Wave W32 controls-panel reset and refresh follow-up has now started in `apps/web-e2e`:
  - the shared collapsed-panel `Обновить` action is now covered on `/quests`, `/profile`, `/users`, and `/archive`, proving it reissues the current applied GraphQL read instead of falling back to defaults
  - the same browser slice now covers the shared collapsed-panel `Сбросить` action on those four screens, proving the rendered lists recover to baseline data after custom filters and sorting were already applied
  - the follow-up also locks the exact outgoing baseline-vs-custom query args across refresh and reset transitions for all four screens
  - companion assertions now verify the underlying controls themselves return to default values after reset rather than only checking the visible list state
- Wave W33 destructive-action cancel follow-up has now started in `apps/web-e2e`:
  - the quest-card cancel path is now covered for both `QuestDelete` and `questResultArchiveCreate`, proving those dialogs can be dismissed without navigation or side effects
  - the same browser slice now covers the user-card cancel path for `adminResetPassword` and result archiving, proving the operator stays on the same user page with active result state unchanged
  - a companion inline-editor branch now covers cancel for answer and question delete dialogs on `/quests/:id/edit`, proving the visible editor content stays intact after dismissal
  - the follow-up additionally locks that none of the underlying destructive GraphQL mutations are sent at all while the operator only closes the dialogs
- Wave W34 empty-state CTA follow-up has now started in `apps/web-e2e`:
  - the admin quests empty state is now covered with both recovery actions, proving `Импортировать` opens `/quests/import` and `Добавить квест` opens `/quests/add`
  - the same browser slice now covers the admin users empty state, proving `Добавить пользователя` opens `/users/add` from the real empty list screen
  - a companion user branch now covers the profile empty state, proving `Перейти к квестам` opens the real catalogue and triggers the default `Quests` read
  - the follow-up also locks the baseline GraphQL reads that precede those empty states instead of validating navigation only
- Wave W35 return-navigation persistence follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` browser journey now covers filtered `/quests` returning from both `/quests/add` and `/quests/import`, proving the real `К списку` action restores the previously applied catalogue state
  - the same browser slice now covers filtered `/users`, proving applied user-name and role filters survive navigation into `/users/add` and `/users/:id` before returning through the page-level back action
  - a companion `USER` branch now covers `/quests/:id`, proving the explicit `Вернуться к списку квестов` action restores the filtered catalogue instead of reloading the default list
  - the follow-up also locks the repeated outgoing `Quests` and `Users` GraphQL args after those explicit return-to-list actions rather than checking visible cards only
- Wave W36 entity not-found recovery follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` browser journey now covers deep links to missing `/users/:id` and `/users/:id/edit`, proving the real not-found blocks recover through `К списку пользователей` into a working catalogue
  - the same browser slice now covers missing `/quests/:id` and `/quests/:id/edit`, proving both quest-card and quest-edit not-found states recover through `К списку квестов`
  - a companion `USER` branch now covers `/quests/:id/play`, proving the play-route not-found block also returns cleanly into the catalogue
  - the follow-up additionally locks the fallback `Users` and `Quests` reads triggered by those recovery actions together with the original failing entity queries
- Wave W37 entity retryable-error follow-up has now started in `apps/web-e2e`:
  - a seeded `ADMIN` browser journey now covers `/users/:id` recovery through the real `Повторить` action after an initial page-level load failure
  - the same browser slice now covers `/quests/:id` and `/quests/:id/edit`, proving both the quest card and the editor recover from retryable load errors without route changes
  - a companion `USER` branch now covers `/quests/:id/play`, proving the play page can recover through the retry action into a usable passing flow after the first failed load
  - the follow-up also locks the repeated entity GraphQL reads triggered by those retry actions in addition to the final visible screen state
- Wave W38 quest publication visibility follow-up has now started in `apps/web-e2e`:
  - a seeded dual-session browser journey now covers a draft quest that stays hidden for `USER` on `/quests`, `/quests/:id`, and `/quests/:id/play` while the `ADMIN` can still open `/quests/:id/edit`
  - the same browser slice now proves the real publish action through the draft toggle and save button, locking the outgoing `QuestUpdate` payload with `isDraft: false`
  - after publish, the `USER` branch now verifies recovered visibility across the catalogue, quest card, and play route together with the expected `Quests`, `Quest`, `QuestPassStatus`, and `QuestForPass` reads
  - a companion branch now covers the reverse transition from published back to draft, proving the `USER` loses access to catalogue/card/play again after the admin save with `isDraft: true`
- Wave W39 form-cancel navigation follow-up has now started in `apps/web-e2e`:
  - a cross-feature admin browser journey now covers `/users/add`, `/users/:id/edit`, `/quests/add`, and `/quests/:id/edit`, proving filled forms can be abandoned through the real `Отмена` action without sending create/update mutations
  - the same browser slice now verifies each cancel path returns to the correct destination screen with the original hydrated list/card data still visible after navigation
  - a companion `USER` branch now covers `/profile/password`, proving the self-service password form can be abandoned back to `/profile` without triggering `changeMyPassword`
  - the follow-up additionally locks that `adminCreateUser`, `adminUpdateUser`, `questCreate`, `questUpdate`, and `changeMyPassword` are not sent at all while the operator only cancels the form
- Wave W40 pending-submit guard follow-up has now started in `apps/web-e2e`:
  - the public `/login` form is now covered in a true pending state, proving repeated submit gestures while `Входим…` is visible still produce only one `Login` mutation
  - the same browser slice now covers `/profile/password`, proving the disabled `Сохраняем…` state blocks duplicate `changeMyPassword` transport until the first request resolves
  - admin create/edit forms for users and quests are now covered in the same way, proving `Создаём…` and `Сохраняем…` pending states suppress repeated create/update mutations across both domains
  - the follow-up also locks the exact surviving mutation payloads for those pending-guard journeys instead of checking disabled buttons only

Not yet introduced on purpose:

- mandatory coverage thresholds
- broad snapshot testing for Angular pages
- “test every resolver/page” policy
- full runtime-branch coverage for backend security/ownership Wave U3 and the later feature-store slices

---

## 6) Recommended local commands

Focused unit slice:

- `nx test web-feature-quests`
- `nx test web-util-auth`
- `nx test web-data-access-auth`
- `nx test api-feature-auth`

Broader validation:

- `nx test api`
- `nx test web`
- `nx run api-e2e:e2e`
- `nx run web-e2e:e2e`

Workspace-level aggregation:

- `npm test`
- `npm run test:coverage`
- `npm run test:e2e`

Coverage note:

- `npm test` = the workspace unit baseline only; it intentionally excludes real API/browser e2e execution
- `npm run test:coverage` = unit coverage + API Jest e2e coverage against real backend source files
- `npm run test:e2e` = real API + browser e2e execution
- `web-e2e` browser coverage is intentionally not part of the default workspace coverage baseline, because the current cross-browser Playwright suite is used for functional confidence rather than a single-engine coverage KPI
- local `api-e2e` / workspace coverage runs assume a prepared local Postgres (`docker:up` + `prisma:migrate` + `prisma:db-seed`); CI performs this bootstrap explicitly, but local Nx targets currently do not
- `api-e2e` now boots Nest in-process during Jest execution, so `test:coverage:e2e:api` produces actual backend code coverage instead of an empty harness-only summary

Note: use focused project/lib runs while implementing, then broader workspace runs locally before merging.

---

## 7) Done criteria for the rollout

A testing increment is considered complete when:

- the target slice is documented in the plan/strategy,
- the nearest relevant tests were added or updated,
- the slice stays narrow enough to reason about failures quickly,
- existing critical flows remain covered by the current e2e baseline.
