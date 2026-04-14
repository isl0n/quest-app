# ADR 0012 — Progressive migration to paged GraphQL queries with totalCount

**Date:** 2026-03-09  
**Status:** Accepted

**Implementation note (2026-03-14):** The first migration wave is complete for all offset-based admin lists. `users`, `quests`, `questResults`, and `questResultArchives` legacy array queries have been removed after their last frontend consumers switched to `*Page(args) -> { items, totalCount }`. `myQuestTotalResults` remains the only feed-style exception by design.

## Context
The current quest-app GraphQL contract exposes list queries that return plain arrays:
- `users(args): [User!]!`
- `quests(args): [Quest!]!`
- `questResults(args): [QuestResult!]!`
- `questResultArchives(args): [QuestResultArchive!]!`

For MVP, frontend pagination is therefore based on:
- `skip/take` where available,
- requesting `pageSize + 1` items to detect `hasNext`,
- a compact custom paginator,
- and `load more` for `myQuestTotalResults`, which does not support `skip`.

This is acceptable for the current main scope, but it limits future UX options:
- `mat-paginator` and similar page-based controls work best when FE knows `totalCount`;
- array-only list queries force FE to infer `hasNext`, but not total pages/items;
- different screens may eventually benefit from a more explicit page contract.

At the same time, we do **not** want to interrupt the main implementation line with a broad contract migration right now.

## Decision
1) During the current main scope, quest-app keeps the existing MVP pagination contract and UX:
   - array-returning list queries stay in place;
   - offset-based screens continue using the current no-`totalCount` pattern;
   - `myQuestTotalResults` remains a feed/load-more query.

2) After the main scope, we may introduce parallel paged queries for offset-based lists:
   - `usersPage(args: UserListArgs): UserPage!`
   - `questsPage(args: QuestListArgs): QuestPage!`
   - `questResultsPage(args: QuestResultListArgs): QuestResultPage!`
   - `questResultArchivesPage(args: QuestResultArchiveListArgs): QuestResultArchivePage!`

3) Each page query returns:
   - `items: [...]`
   - `totalCount: Int!`

4) Existing list queries are treated as **legacy during migration**, not removed immediately.

5) Migration is incremental:
   - add new page query;
   - migrate one FE screen at a time;
   - remove the matching legacy list query only after the last consumer is migrated.

6) `myQuestTotalResults` is explicitly excluded from this first migration wave and keeps its feed semantics until a separate redesign decision.

7) Backend implementation of page queries must use one `findMany(...)` plus one `count(...)` for the same filter scope, preferably in `prisma.$transaction([...])`.
   - This adds a fixed extra count query per page request.
   - It is acceptable.
   - It must **not** introduce N+1 behavior.

8) FE may evaluate `mat-paginator` only on screens that already have a real `totalCount`.
   - Adapting the component to quest-app theme colors is allowed.
   - Adoption remains optional per screen.

## Consequences
### Positive
- We preserve momentum on the current main scope and avoid a premature contract rewrite.
- The future migration path is explicit and does not need to be re-decided later.
- FE gets a clean path to true page-based UX where `totalCount` matters.
- Legacy removal is safer because it happens only after each consumer is migrated.
- Backend complexity stays controlled: page queries cost one extra count query, not N+1.

### Negative
- For some time, the codebase will contain both legacy array queries and newer page queries.
- FE will temporarily support two pagination styles:
  - no-`totalCount` MVP lists,
  - and future `items + totalCount` lists.
- `/profile` remains asymmetric because `myQuestTotalResults` keeps feed semantics.
- Some screens (for example `/quests`) may still decide that the custom compact paginator is preferable even after `totalCount` becomes available.

## Alternatives considered
1) **Migrate all list queries immediately**  
   Rejected: too disruptive for the current implementation phase and unnecessary for finishing the main scope.

2) **Add separate `*_count` queries instead of page queries**  
   Rejected for now: increases FE coordination overhead and produces a weaker contract than a single `{ items, totalCount }` page response.

3) **Replace the custom paginator with `mat-paginator` right now, without `totalCount`**  
   Rejected: technically possible only with compromises and synthetic length handling; not a good fit for the current MVP contract.

4) **Extend `myQuestTotalResults` into a full page query in the same wave**  
   Rejected for now: this query merges active and archived results and deserves a separate design pass.
