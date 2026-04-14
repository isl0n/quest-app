# ADR-0006: Quest draft flag (isDraft)

**Date:** 2026-02-25  
**Status:** Accepted

## Context
We need a way to create quests that are **not yet available** to regular users while the content is being prepared.
At the same time, ADMIN should be able to run the quest end-to-end to validate questions/answers.

Previously, quest lifecycle assumed a quest becomes available immediately after creation, and “status” was an open question.

## Decision
Introduce a boolean flag on `Quest`:

- `Quest.isDraft: Boolean`
- Default: `true`

Rules:
1) **Create quest** → always creates **draft** (`isDraft = true`).
2) **Publish quest** → ADMIN sets `isDraft = false`.
3) **Pass flow**:
   - USER can pass only quests where `isDraft = false`.
   - ADMIN can pass both `isDraft = false` and `isDraft = true`.
   - When ADMIN passes a **draft** quest, the result is **calculated but not persisted** in `QuestResult`.

Implementation notes:
- For USER, draft quests are treated as **NOT_FOUND** in pass endpoints to avoid leaking draft existence.
- For listing quests for USER, API scopes the list to `isDraft = false`.

## Consequences
### Positive
- Minimal schema change (single boolean) that covers MVP needs.
- Supports safe content iteration and admin validation without polluting results.
- Provides a clear “publish” action without introducing a full workflow engine.

### Negative / trade-offs
- A boolean does not cover more complex lifecycle states (e.g. ARCHIVED, SCHEDULED).
- If we later need multiple states, we may migrate to an enum (`QuestStatus`).

## Alternatives considered
1) `isPublished` (default `false`) — same capability, inverted semantics.
2) Enum `status: DRAFT | PUBLISHED | ARCHIVED` — more expressive but more changes than needed for MVP.
