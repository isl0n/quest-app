# API Contract — quest-app

**Status:** Source of Truth for public API contract (GraphQL)
**Last updated:** 2026-03-28

**Contract goal:** Enable **parallel development** (FE/BE) with stable operations, inputs/outputs, and error expectations.

> This document is intentionally **implementation-agnostic** where possible, but it reflects the actual resolver operation names
> found in the repository at the time of writing.

---

## 1) Contract source of truth

1. The **GraphQL schema** exposed by API is the source of truth.
2. The repository snapshot flow is now part of the agreed DX contract:
   - `npm run gql:schema` exports the current API schema snapshot;
   - `libs/web/data-access-gql/schema.graphql` is the checked-in FE/codegen snapshot;
   - `docs/api/schema.graphql` mirrors the same snapshot for documentation/readability.
3. Frontend must generate types via **GraphQL Codegen** from:
   - a running API endpoint (introspection) in dev, and/or
   - the checked-in schema snapshot when local API is unavailable.

---

## 2) Authentication & transport

### 2.1 Endpoint
- HTTP (dev): `POST /api/graphql` (proxied from Angular dev-server via `/api/*` → `http://localhost:3000`)

### 2.2 Auth header
- `Authorization: Bearer <accessToken>`

### 2.3 Auth model
- `login` returns `accessToken`
- Client calls `me` to obtain current user profile/role for UI decisions.

---

## 3) Roles & RBAC (contract expectations)

Roles:
- `USER`
- `ADMIN`

Rules:
- **Server is the security boundary.** FE guards are UX-only.
- Any list/filter args from clients are treated as *hints*; server enforces scope (e.g. USER sees only own results).

High-level RBAC:
- USER: read quests, pass quests, read own results, change own password.
- ADMIN: manage users, CRUD quests/questions/answers, view all results, archive results.

Note:
- USER **cannot** change own `userName`. Only ADMIN can change usernames via `adminUpdateUser`.

---

## 4) Naming conventions

### 4.1 CRUD naming (legacy util-crud; migration in progress)
For entity `{entityName}` the default operation names are:
- List: `{entityName}s`
- Get: `{entityName}`
- Create: `create{Pascal(entityName)}`
- Update: `update{Pascal(entityName)}`
- Delete: `delete{Pascal(entityName)}`

Examples:
- Quest (migrated): `questsPage`, `quest`, `questCreate`, `questUpdate`, `questDelete`
- Question (migrated): `questions`, `question`, `questionCreate`, `questionUpdate`, `questionDelete`
- Answer (migrated): `answers`, `answer`, `answerCreate`, `answerUpdate`, `answerDelete`

---

### 4.2 Entity-first naming (current target)
For entity `{entityName}` we use:
- List: `{entityName}s(args?: *ListArgs)` or `{entityName}sPage(args?: *ListArgs)` when FE needs `totalCount`
- Get: `{entityName}(id: ID!)`
- Create: `{entityName}Create(input: *CreateInput!)`
- Update: `{entityName}Update(id: ID!, input: *UpdateInput!)`
- Delete: `{entityName}Delete(id: ID!)`

Example (Quest): `questsPage(args)`, `quest(id)`, `questCreate(input)`, `questUpdate(id,input)`, `questDelete(id)`

---

## 5) Operations (MVP + Admin)

> Sections below list **operation names**, **inputs**, **outputs**, and **RBAC**.
> Prisma-generated input types may exist in schema (because of re-export), but public operations use our own DTO.

### 5.1 Auth

#### 5.1.1 `login`
- **Type:** Mutation
- **RBAC:** Public (rate-limited)
- **Input:** `input: LoginInput!`
  - `email: String!`
  - `password: String!`
- **Output:** `AuthPayload!`
  - `accessToken: String!`

#### 5.1.2 `me`
- **Type:** Query
- **RBAC:** Auth required
- **Input:** none
- **Output:** `User!` (includes at least `id`, `email`, `userName`, `role`)

#### 5.1.3 `changeMyPassword`
- **Type:** Mutation
- **RBAC:** Auth required
- **Input:** `input: ChangeMyPasswordInput!`
  - `currentPassword: String!`
  - `newPassword: String!`
- **Output:** `Boolean!` (success)

---

### 5.2 Quests (USER + ADMIN reads; ADMIN writes)

#### 5.2.1 CRUD — Quest
- **Queries**
  - `questsPage(args?: QuestListArgs): QuestPage!`
    - `QuestPage`: `items: [Quest!]!`, `totalCount: Int!`
  - `quest(id: ID!): Quest!`
- **Mutations (ADMIN)**
  - `questCreate(input: QuestCreateInput!): Quest!`
  - `questUpdate(id: ID!, input: QuestUpdateInput!): Quest!`
  - `questDelete(id: ID!): Quest!`

> Note: `questCreate` always sets `authorId = currentUser.id` server-side (author cannot be injected by client).  
> Note: `createdAt` is generated server-side (`@default(now())`) and is ignored on create/update even if provided by client.  
> Note: quests are created as drafts (`isDraft = true`) and must be published by ADMIN via update.  
> Note: for USER, the quest list is server-scoped to `isDraft = false`.  
> Note: quest title uniqueness is currently enforced **case-insensitively at API level** (`title.trim().toLowerCase()` semantics); DB hardening for the same invariant is deferred to `docs/development/development-plan.md` item `5.2.1.1`.
> Note: publishing via `questUpdate(..., { isDraft: false })` currently has **no hard server-side content-completeness guard**. The current warning layer for empty/incomplete quest content exists in the ADMIN UI on `/quests/:id/edit` and does not change the GraphQL contract.

#### 5.2.2 CRUD — Question
- **RBAC:** ADMIN only (to avoid leaking correct answers via `Answer.isCorrect`)
- **Queries**
  - `questions(args?: QuestionListArgs): [Question!]!`
  - `question(id: ID!): Question`
- **Mutations (ADMIN)**
  - `questionCreate(input: QuestionCreateInput!): Question!`
  - `questionUpdate(id: ID!, input: QuestionUpdateInput!): Question!`
  - `questionDelete(id: ID!): Question!`

> Default order: `questId asc, order asc`. `take` is clamped by `env.OUT_LIMIT`.
> Ordering semantics are now part of the implemented backend contract:
> - `questionCreate(input.order = N)` inserts at position `N`
> - if the requested position is already occupied, following questions shift down by `+1`
> - values below `1` normalize to `1`
> - values above the current last position append to the end
> - `questionUpdate(id, { order: N })` moves the question to position `N` with neighbour shifting inside the affected range
> - `questionDelete(id)` compacts the remaining sequence so there are no gaps in `order`
> - implementation uses transactional conflict-safe shifting because `Question` keeps `@@unique([questId, order])`

#### 5.2.3 CRUD — Answer
- **RBAC:** ADMIN only (answers include `isCorrect`)
- **Queries**
  - `answers(args?: AnswerListArgs): [Answer!]!`
  - `answer(id: ID!): Answer`
- **Mutations (ADMIN)**
  - `answerCreate(input: AnswerCreateInput!): Answer!`
  - `answerUpdate(id: ID!, input: AnswerUpdateInput!): Answer!`
  - `answerDelete(id: ID!): Answer!`

> `AnswerFilterInput` supports both `questionId` and bulk filter `questionIdIn` for admin read-model screens that need answers for multiple questions in a single request.
> Default order: `questionId asc, text asc`. `take` is clamped by `env.OUT_LIMIT`.
> Current domain/UI expectation: multiple answers may be marked as correct for the same question; clients must not assume “exactly one correct answer”.

#### 5.2.4 Quest import (ADMIN only)
- **Mutations**
  - `questImportPreview(input: QuestImportInput!): QuestImportPreviewPayload!`
  - `questImport(input: QuestImportInput!): QuestImportPayload!`
- **RBAC:** ADMIN only
- **Input:** `QuestImportInput!`
  - `content: String!` — raw JSON package content read on the client side

**Quest import JSON v1 contract (logical payload):**
- root object with `version: Int!` and `quests: [QuestImportQuestInput!]!`
- `QuestImportQuestInput` contains:
  - `title: String!`
  - `description: String`
  - `questions: [QuestImportQuestionInput!]!`
- `QuestImportQuestionInput` contains:
  - `text: String!`
  - `answers: [QuestImportAnswerInput!]!`
- `QuestImportAnswerInput` contains:
  - `text: String!`
  - `isCorrect: Boolean!`

**Preview output (`QuestImportPreviewPayload!`) must provide at least:**
- `valid: Boolean!`
- `questsCount: Int!`
- `questionsCount: Int!`
- `answersCount: Int!`
- `errors: [QuestImportIssue!]!`
- `warnings: [QuestImportIssue!]!`
- `preview: [QuestImportPreviewQuest!]!`

**Import output (`QuestImportPayload!`) must provide at least:**
- `importedCount: Int!`
- `quests: [Quest!]!`

> `questImportPreview` performs JSON parsing, schema validation and domain validation without creating database records.
> `questImport` is create-only in v1 and must create the whole file in a **single transaction** (all-or-nothing for the entire JSON package).
> Server always forces `authorId = currentUser.id` and `isDraft = true` for every imported quest.
> Any external/system fields (`id`, `authorId`, `createdAt`, explicit order fields, etc.) are ignored even if present in the JSON.
> `version` is mandatory; current contract accepts only `version = 1`.
> V1 hard limits are now fixed in the implemented contract: up to **1 MiB** of UTF-8 JSON content and no more than **50 quests** in a single file.
> Domain validation must detect at least: normalized duplicate quest titles inside the file, conflicts with existing quest titles, empty/blank strings, questions with fewer than 2 answers, questions without any correct answer, normalized duplicate answers inside the same question, payloads that exceed 1 MiB, and files with more than 50 quests.
> Successful import does not publish quests automatically; further review/publish remains part of the normal ADMIN editor flow.

---

### 5.3 Passing flow (USER + ADMIN)

#### 5.3.1 `questPassStatus`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Draft rule:**
  - if quest is draft (`isDraft = true`) and caller is USER → **NOT_FOUND**
  - ADMIN can access draft quests
- **Input:** `id: ID!` (quest id)
- **Output:** `QuestPassStatusDto!`
  - `questId: ID!`
  - `canStart: Boolean!`
  - `status: QuestPassAvailabilityStatus!`
    - `AVAILABLE`
    - `ALREADY_COMPLETED`
    - `DRAFT_ADMIN_PREVIEW`
  - `persistedOnComplete: Boolean!`
  - `existingResultId: ID`

**Server rule:** this query is a UX pre-check only. `questForPass` and `questPass` must still enforce the same access rules server-side.

#### 5.3.2 `questForPass`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Draft rule:**
  - if quest is draft (`isDraft = true`) and caller is USER → **NOT_FOUND**
  - ADMIN can access draft quests
- **Input:** `id: ID!` (quest id)
- **Output:** `QuestForPassDto!`
  - `id: ID!`
  - `title: String!`
  - `description: String!`
  - `questions: [QuestForPassQuestionDto!]!`
    - `id: ID!`
    - `questId: ID!`
    - `text: String!`
    - `order: Int!`
    - `multiCorrect: Boolean!`
    - `answers: [QuestForPassAnswerDto!]!`
      - `id: ID!`
      - `questionId: ID!`
      - `text: String!`

**Client rule:** do not assume single-choice; respect `multiCorrect`.

#### 5.3.3 `questPass`
- **Type:** Mutation
- **RBAC:** USER, ADMIN
- **Draft rule:**
  - if quest is draft (`isDraft = true`) and caller is USER → **NOT_FOUND**
  - ADMIN can pass draft quests, but the result is **not persisted**
- **Input:** `input: PassQuestInput!`
  - `questId: ID!`
  - `answers: [PassQuestAnswerInput!]!`
    - `questionId: ID!`
    - `answerId: ID!`
- **Output:** `PassQuestPayload!`
  - `questResultId: ID` (nullable when not persisted)
  - `persisted: Boolean!`
  - `score: Int!`
  - `total: Int!`
- **Accepted scoring semantics (ADR-0013):**
  - `score = number of correctly answered questions`
  - `total = number of questions evaluated in this pass attempt`
  - each question contributes only `1` or `0`
  - there is **no partial credit** in MVP
  - a question is correct only if the submitted answer-id set exactly matches the correct answer-id set
  - the same rule applies to both single-correct and multi-correct questions
  - `questPass` returns `score` and `total`, but persisted `QuestResult` / `QuestResultArchive` keep only the aggregated `score`

---

### 5.4 Results (USER own / ADMIN all)

#### 5.4.1 Active results (USER + ADMIN)
##### `questResultsPage`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `args?: QuestResultListArgs`
- **Server invariant:** for USER, result set is always scoped to `userId = currentUser.id` regardless of args.
- **Output:** `QuestResultPage!`
  - `items: [QuestResult!]!`
  - `totalCount: Int!`

##### `questResult`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `id: ID!`
- **Server invariant:** USER can only access own.
- **Output:** `QuestResult!`

#### 5.4.2 Archiving (ADMIN)
##### `questResultArchiveCreate`
- **Type:** Mutation
- **RBAC:** ADMIN
- **Input:** `input: QuestResultArchiveCreateInput!`
  - `questResultId: ID!`
  - `reason?: String`
- **Output:** `QuestResultArchive!` (archived record)

**Usage expectation:** the same mutation is reused by admin flows from both:
- quest card result list (`/quests/:id`)
- user card result list (`/users/:id`)

#### 5.4.3 Archived results (USER own / ADMIN all)
##### `questResultArchivesPage`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `args?: QuestResultArchiveListArgs`
- **Current implemented filter contract (`QuestResultArchiveFilterInput`):**
  - `questId?: ID`
  - `userId?: ID`
  - `userNameContains?: String` *(ADMIN only)*
  - `questTitleContains?: String` *(ADMIN only)*
  - `archivedById?: ID`
  - `archivedByUserNameContains?: String` *(ADMIN only)*
  - `reasonContains?: String`
- **Server invariant:** for USER, result set is always scoped to `userId = currentUser.id` regardless of args.
- **Output:** `QuestResultArchivePage!`
  - `items: [QuestResultArchive!]!`
  - `totalCount: Int!`

##### `questResultArchive`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `id: ID!`
- **Server invariant:** USER can only access own.
- **Output:** `QuestResultArchive!`

#### 5.4.3.1 Implemented extension for admin archive UI
Extended `QuestResultArchiveFilterInput` with relation-based text filters for the admin `/archive` screen:
- `userNameContains?: String`
- `questTitleContains?: String`
- `archivedByUserNameContains?: String`

Contract semantics:
- `/archive` supports **server-side text filters by related entities**:
  - user name who completed the quest
  - quest title
  - admin user name who archived the result
  - archive reason (`reasonContains`)
- USER ownership scoping and ADMIN global access rules stay unchanged
- for USER these ADMIN-oriented relation filters are ignored; for ADMIN they are applied via relation-aware Prisma filtering

Traceability:
- corresponds to `docs/development/development-plan.md` items `5.4.3.1` and `10.3.4`

#### 5.4.4 Convenience queries (USER + ADMIN)
##### `myQuestResults`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `args?: MyQuestResultsArgs`
  - `questId?: ID`
- **Output:** `[QuestResult!]!`
- **Server invariant:** always scoped to current user.

##### `myQuestResultArchives`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `args?: MyQuestResultArchivesArgs`
  - `questId?: ID`
  - `take?: Int`
- **Output:** `[QuestResultArchive!]!`
- **Server invariant:** always scoped to current user.

##### `myQuestTotalResults`
- **Type:** Query
- **RBAC:** USER, ADMIN
- **Input:** `args?: MyQuestTotalResultsArgs`
  - `questId?: ID`
  - `take?: Int`
- **Output:** `[QuestResult!]!`
- **Semantics:** merges active + archived results into a single feed and returns at most `take` items (server-safe limited).
- **Contract limits (MVP):** no `skip`, no `orderBy`, no text `contains` filter.
- **Server invariant:** always scoped to current user.

---

### 5.5 Users (ADMIN)

#### 5.5.1 Queries
- `usersPage(args?: UserListArgs): UserPage!`
  - `UserPage`: `items: [User!]!`, `totalCount: Int!`
  - `UserListArgs`: `skip?: Int`, `take?: Int`, `filter?: UserFilterInput`, `orderBy?: [UserOrderByInput!]`
  - `UserFilterInput`: `emailContains?: String`, `userNameContains?: String`, `role?: Role`
  - `UserOrderByInput`: `field: UserOrderField!`, `direction: SortOrder = asc`
- `user(id: ID!): User!`

#### 5.5.2 Mutations
- `adminCreateUser(input: AdminCreateUserInput!): User!`
  - `email: String!`
  - `userName: String!`
  - `password: String!`
  - `role?: Role`
- `adminUpdateUser(input: AdminUpdateUserInput!): User!`
  - `id: ID!`
  - `email?: String`
  - `userName?: String`
  - `role?: Role`

> Note: There is no "update my profile" mutation in MVP. USER cannot change `userName`.

- `adminResetPassword(input: AdminResetPasswordInput!): Boolean!`
  - `userId: ID!`
  - `newPassword: String!`
- `adminDeleteUser(id: ID!): Boolean!`
---

## 6) Pagination / limits (contract expectations)

### 6.1 Current contract (implemented)
- List queries accept a single `args` object with `skip`/`take` and optional `filter`/`orderBy`.
- Server enforces maximum `take` (e.g., `env.OUT_LIMIT`).
- FE should be resilient:
  - treat missing pagination as “small dataset”
  - implement “load more” with `take` increments for results.

### 6.2 Planned contract evolution after the main scope (accepted; implemented for offset-based admin lists)
> `usersPage(args: UserListArgs): UserPage!`, `questsPage(args: QuestListArgs): QuestPage!`, `questResultsPage(args: QuestResultListArgs): QuestResultPage!`, and `questResultArchivesPage(args: QuestResultArchiveListArgs): QuestResultArchivePage!` are now implemented. `/users` already consumes `usersPage` and has switched to Angular Material `mat-paginator`; `/archive` now consumes `questResultArchivesPage` and also uses Angular Material `mat-paginator`; `/quests` now consumes `questsPage`; `/quests/:id` (admin results block) and the active results list on `/users/:id` also consume `questResultsPage` and are now standardized on Angular Material `mat-paginator` with page-size options `5, 10, 20, 50` and default page size `5`.

For offset-based lists where FE benefits from `totalCount`, we use parallel **paged queries** that return:
- `items: [...]`
- `totalCount: Int!`

Migration rules:
1) Offset-based legacy list queries (`users`, `quests`, `questResults`, `questResultArchives`) have been removed after their last FE consumers switched to page queries.
2) FE consumers migrate screen-by-screen.
3) Legacy list queries are removed only after all consumers are migrated.
4) `myQuestTotalResults` remains a feed-style query without `totalCount` until a separate redesign.

Implementation expectation:
- page queries should be implemented as one `findMany(...)` plus one `count(...)` for the same `where` clause, preferably inside `prisma.$transaction([...])`;
- this is expected to add a fixed extra count query per page request, but **must not** introduce N+1 behavior.

---

## 7) Error model (client expectations)

### 7.1 Categories (recommended)
- **Auth errors:** invalid credentials, token missing/expired.
- **Forbidden:** role missing / data not owned by user.
- **NotFound:** id does not exist.
- **Validation:** malformed inputs.

### 7.2 GraphQL error surface
GraphQL can return:
- HTTP 200 with `errors[]`
- partial `data` + `errors[]`

**FE rules**
1) If `errors[]` exists → show a user-friendly message.
2) If error is clearly auth-related → redirect to `/login` (after clearing token).
3) For `Forbidden` → show “Not enough permissions”.

> If you want strict standardization (error codes), create/update `docs/architecture/error-model.md` and align resolvers.

---

## 8) Contract stability rules (parallel development)

1) **Do not rename operations** without:
   - updating this document,
   - updating FE `.graphql` documents,
   - regenerating codegen,
   - adding a migration note (or ADR if big).

2) Adding new nullable fields is safe for FE.

3) Changing semantics of existing fields/operations requires:
   - version note in `Change log` (below),
   - and ideally an ADR if it affects flows (e.g., scoring model).

---

## 9) Change log
- 2026-02-23: initial contract documentation based on current resolvers (auth, quests CRUD, pass flow, results, users).
- 2026-02-25: added `User.userName` (unique, required at create) and `Quest.createdAt` (server-generated, read-only).
- 2026-03-09: documented accepted post-main-scope migration path to parallel paged queries with `items + totalCount`, while keeping current schema as the source of truth until implementation.
- 2026-03-11: synchronized archived results contract with development plan and frontend screen spec; documented the implemented `QuestResultArchiveFilterInput` extension with `userNameContains`, `questTitleContains`, and `archivedByUserNameContains`, aligned with the current schema, resolver behavior, and admin `/archive` screen.
- 2026-03-12: synchronized the contract with the current schema snapshot flow from `11.1`; fixed non-null result lookups (`questResult`, `questResultArchive`) and documented the current API-level case-insensitive quest title uniqueness rule.
- 2026-03-12: locked the scoring contract via ADR-0013: raw question-count score, exact-match evaluation for multi-correct questions, no partial credit in MVP, and `score + total` only at pass time.
- 2026-03-15: synchronized the contract with the implemented admin quest content editor slice: documented transactional question reorder semantics, delete compaction, the current multiple-correct-answer expectation, and clarified that publish-safety checks on `/quests/:id/edit` remain UI-only warnings without new GraphQL schema changes.
