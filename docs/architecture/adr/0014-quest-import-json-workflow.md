# ADR 0014 — Quest import as a separate ADMIN-only JSON workflow

**Date:** 2026-03-28  
**Status:** Accepted

## Context
quest-app already has a stable quest domain model (`Quest -> Question -> Answer`), an ADMIN editor flow and a draft/publish lifecycle.

At the same time, the current CRUD contract is intentionally granular and product-safe:
- quest create/update are separate from question/answer CRUD;
- admin editing happens incrementally on `/quests/add` and `/quests/:id/edit`;
- draft quests are safe to create and review before publishing.

For bulk content loading, that shape is inconvenient:
- importing one quest through the existing flat CRUD would require many network calls;
- partial failure handling and rollback would become hard to reason about;
- mixing import mode into `questCreate` would blur the public contract and complicate both UI and backend logic.

We need a fast first increment that lets ADMIN load quest content in bulk without weakening RBAC, draft safety or the existing editor flow.

## Decision
1) Introduce quest import as a **separate ADMIN-only workflow**, not as a mode of `questCreate`.
2) Use **JSON** as the first import format.
3) Import uses a versioned payload with root shape:
   - `version`
   - `quests[]`
4) V1 is **create-only**:
   - no merge/update of existing quests;
   - no overwrite mode;
   - no automatic publish.
5) The workflow uses two GraphQL mutations:
   - `questImportPreview(input)`
   - `questImport(input)`
6) The frontend reads a local `.json` file in the browser and sends its content as a regular GraphQL string field.
   - No GraphQL multipart upload in v1.
7) Backend parses and validates the payload with **Zod 4** plus domain validation.
8) `questImport(input)` creates all imported entities in **one database transaction for the whole file** (all-or-nothing).
9) Every imported quest is forced server-side to:
   - `authorId = currentUser.id`
   - `isDraft = true`
10) External/system fields from the file are ignored, including at least:
   - `id`
   - `authorId`
   - `createdAt`
   - explicit ordering/system metadata not required by the public format
11) The frontend route is separate: `/quests/import`.
12) After a successful import:
   - if exactly one quest was imported, redirect to `/quests/:id/edit`;
   - if multiple quests were imported, redirect to `/quests`.

## Validation rules locked in for v1
Preview/import must detect at least the following problems before create:
- unsupported `version`;
- malformed JSON;
- empty/blank quest title;
- duplicate quest titles inside the same file after normalization (`trim().toLowerCase()` semantics);
- conflict with an existing quest title under the same normalization rule;
- empty/blank question text;
- fewer than 2 answers in a question;
- no correct answers in a question;
- empty/blank answer text;
- duplicate answers inside one question after normalization.

Warnings may be returned separately from hard errors, but any hard validation error blocks import.

## Consequences
### Positive
- Bulk loading becomes practical without expanding the existing CRUD surface in unsafe ways.
- RBAC stays simple: import is ADMIN only.
- Draft safety is preserved because imported quests are never published automatically.
- Preview provides a clear UX and reduces accidental bad imports.
- The solution fits the current NestJS + Prisma + GraphQL + Angular architecture without extra upload infrastructure.
- The JSON format is versioned from day one and can evolve later.

### Negative
- The first version adds a dedicated import contract and UI instead of reusing existing quest create forms.
- Raw JSON string transport is less ergonomic than full file-upload infrastructure for very large files.
- The backend must maintain explicit validation and mapping code for import payloads.

## Alternatives considered
### 1) Extend `questCreate` with nested import behavior
Rejected. It would blur responsibilities, make the contract harder to reason about and complicate both FE and BE paths.

### 2) CSV import
Rejected for v1. The quest structure is nested (`quest -> questions -> answers -> isCorrect`), which makes CSV brittle and unnatural.

### 3) GraphQL multipart upload
Rejected for v1. It adds extra transport complexity without enough value for the first increment.

### 4) Partial import with per-quest success/failure
Rejected for v1. It complicates UX, rollback expectations and support. Whole-file transactional import is simpler and safer initially.

### 5) Import with overwrite/merge mode
Rejected for v1. It increases business risk and validation complexity; can be added later only if real demand appears.

## Version matrix
- **Nx:** 22.5.2
- **Angular:** 21.1.x
- **NestJS:** 11.x
- **Prisma:** 7.4.x
- **Zod:** 4.3.x
- **GraphQL JS:** 16.12.x
- **Apollo Client:** 4.1.x
- **apollo-angular:** 13.0.x
- **Postgres:** 17-alpine

## Explicit uncertainties
1) Whether the first UI should include only a file picker, or also a raw JSON textarea for debugging/admin convenience.
   - Decision for now: file picker is primary; textarea is optional.
2) Whether the import payload size limit should be enforced by quest count, byte size, or both.
   - Resolved in implementation: v1 enforces both limits — up to 1 MiB of UTF-8 JSON content and no more than 50 quests in a single file.
3) Whether export should later use the exact same JSON shape.
   - Likely yes, but export is a separate future task.
