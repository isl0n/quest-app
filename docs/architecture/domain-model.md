# Domain Model — quest-app

**Last updated:** 2026-03-15

This document defines the **ubiquitous language** (shared terms) and the core **domain invariants** for quest-app.
It is written to support **parallel development** (frontend/backend) by stabilizing meaning and rules,
independent from implementation details.

---

## 1) Ubiquitous language (glossary)

- **Quest** — a linear set of questions that a user can pass.
- **Question** — a single step in a quest; ordered within its quest.
- **Answer option** — a selectable option for a question; in the current model one or more options may be correct.
- **Passing a quest** — the act of submitting answers for the quest and getting a score/result.
- **Result** — a persisted record that a user has passed a quest (score + timestamp + links to quest/user).
- **Archived result** — a result moved out of the primary result storage (e.g., for retention/cleanup/performance), but still available for reading.
- **Role** — authorization level of a user: `USER` or `ADMIN`.

---

## 2) Core entities (conceptual)

> Field lists below are **conceptual**: they capture meaning and contract expectations.
> The actual DB fields may include extra technical columns (timestamps, soft-delete flags, etc.).

### 2.1 User
Represents an application identity.

- **id**: unique identifier (CUID2)
- **email**: unique login identifier
- **userName**: unique public username (**editable by ADMIN only**)
- **role**: `USER | ADMIN`

**Notes**
- User can exist without credentials only in exceptional admin workflows (avoid in practice).
- Email uniqueness is a hard invariant.

### 2.2 UserCredentials
Stores authentication secret material (never exposed to clients).

- **userId**: FK to User (1:1)
- **passwordHash**: hash of the password

**Notes**
- Password is never stored.
- Hashing algorithm must be modern and configurable (bcrypt).

### 2.3 Quest
Authored content that users can pass.

- **id**: unique identifier (CUID2)
- **title**: human-readable, unique for the whole system without case sensitivity (`test` and `TEST` are the same title)
- **description**: optional description
- **authorId**: FK to User (ADMIN)
- **createdAt**: creation timestamp (generated server-side)
- **isDraft**: boolean flag — when `true`, quest is not available for USER pass flow

**Notes**
- Only ADMIN manages quests.
- AuthorId is for audit/ownership and filtering (future).
- Quests are created as drafts by default; publishing is an explicit admin action (see lifecycle).
- In the current slice, case-insensitive title uniqueness is enforced at API level; DB hardening is tracked separately in `docs/development/development-plan.md` (`5.2.1.1`).

### 2.4 Question
A single ordered step of a quest.

- **id**
- **questId**: FK to Quest
- **text**
- **order**: integer position within quest

**Notes**
- Order must be stable and unique within a quest (see invariants).
- Questions are usually edited by ADMIN only.
- The current ordering rule is gap-free per quest:
  - insert into the middle shifts following questions down by `+1`
  - moving a question up/down shifts neighbours inside the affected range
  - deleting a question compacts the remaining sequence
  - values below `1` normalize to `1`, values above the current max place the question at the end

### 2.5 Answer
Selectable option for a question.

- **id**
- **questionId**: FK to Question
- **text**
- **isCorrect**: boolean

**Notes**
- The current model explicitly supports **multiple correct answers** for one question.
- UI and API clients must not assume “exactly one correct answer” unless a future invariant changes the model.

### 2.6 QuestResult (Active)
Record of a user passing a quest.

- **id**
- **userId**: FK to User
- **questId**: FK to Quest
- **score**: numeric score (definition below)
- **completedAt**: timestamp

**Notes**
- Result is immutable after creation.
- Used for “My results” for USER and “All results” for ADMIN.

### 2.7 QuestResultArchive
Archived results with the same domain meaning as QuestResult.

- **id**
- **userId**
- **questId**
- **score**
- **completedAt**
- **archivedAt** (optional technical field)

**Notes**
- Archive exists for retention/performance; reading results must treat Active+Archive as a single logical stream.

---

## 3) Relationships (conceptual ER)

- `User 1 — 1 UserCredentials`
- `User 1 — N Quest` (as author; ADMIN only)
- `Quest 1 — N Question`
- `Question 1 — N Answer`
- `User 1 — N QuestResult`
- `Quest 1 — N QuestResult`
- `QuestResultArchive` mirrors `QuestResult` semantics

---

## 4) Scoring model (MVP)

### 4.1 Accepted definition
- A quest pass produces a **raw score**.
- `score = number of correctly answered questions`.
- Range: `0..total`.
- `total = number of questions evaluated in the current pass attempt`.
- `questPass` returns both `score` and `total`.
- Persisted `QuestResult` / `QuestResultArchive` records keep the aggregated `score` only.

### 4.2 Question evaluation semantics
- Each question contributes either `1` or `0`.
- There is **no partial credit** in MVP.
- A question counts as correct only when the submitted set of answer ids **exactly matches** the set of correct answer ids.
- This rule applies to both single-correct and multi-correct questions.
- ADMIN preview of a draft quest uses the same scoring rules, but does not persist the result.

### 4.3 Representation expectations
- MVP uses raw score, not percentage score.
- Immediate pass feedback may show `score / total`.
- Persisted result lists/cards show the raw stored `score` unless a future contract extension adds more fields.
- See ADR-0013 for the committed long-term decision.

---

## 5) Domain invariants (must hold)

### 5.1 Identity & auth
1. `User.email` is **globally unique**.
2. `User.userName` is **globally unique** and is required at user creation.
3. `User.userName` can be changed **only by ADMIN** (USER cannot change own username).
4. `UserCredentials` is **1:1** with User (no multiple credentials per user).
5. Password secrets are never returned by API.

### 5.2 Quests content
6. `Question.order` is **unique within a quest** and forms a strict sequence for the pass flow.
7. `Question.order` sequence is kept **gap-free** per quest after create/update/delete operations.
8. A `Question` belongs to exactly one `Quest`.
9. An `Answer` belongs to exactly one `Question`.
10. A question may have **one or more** correct answers; current scoring relies on exact-match comparison of the submitted answer-id set.

### 5.3 Results
11. A Result always belongs to exactly one `(userId, questId)` pair.
12. A Result is **append-only**: once created it is not edited (recommended).
13. A USER can only view results where `result.userId == currentUser.id` (enforced server-side).

### 5.4 Archiving
14. Archived results must remain logically readable together with active results (“combined feed” semantics).
15. Archiving must not change the domain meaning of a result (same score and completedAt).

---

## 6) Lifecycle rules (business)

### 6.1 User lifecycle
- Users are created by ADMIN (with `email`, `userName`, role and password).
- ADMIN can change `email`, `userName`, `role`.
- USER can login and use the system; cannot manage other users and cannot change own `userName`.

### 6.2 Quest lifecycle
- ADMIN creates a quest as **draft** (`isDraft = true`), adds questions and answers.
- ADMIN publishes quest by setting `isDraft = false`.
- Only published quests are available for USER pass flow.
- In the current implemented slice, publish-safety checks for empty/incomplete content are enforced as ADMIN UI warnings on `/quests/:id/edit`; hard server-side publish guards are still a separate hardening decision.

### 6.3 Pass quest lifecycle
- USER selects answers for each question in order.
- USER submits answers; API persists Result and returns it.

**Draft rule**
- USER can pass only quests where `isDraft = false`.
- ADMIN can pass draft quests too, but draft passes are **not persisted** as `QuestResult` (score is calculated and returned only).

### 6.4 Result lifecycle
- Result is created at completion time.
- Later, it may be archived (technical) but remains readable (domain).

---

## 7) Open questions (explicit)
1. If we need more lifecycle states later, should we migrate from `isDraft` to an enum status (`DRAFT|PUBLISHED|ARCHIVED`)?

If any of these are answered, update:
- `docs/architecture/api-contract.md` (contract)
- `docs/architecture/domain-model.md` (meaning)
- and add an ADR if it’s a long-term decision.
