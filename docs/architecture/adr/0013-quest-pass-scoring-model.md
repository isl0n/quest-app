# ADR 0013 — Quest pass scoring model

**Date:** 2026-03-12  
**Status:** Accepted

## Context
The MVP already exposes a stable quest pass flow:
- `questPass(input)` returns `score` and `total`;
- persisted `QuestResult` / `QuestResultArchive` records keep `score`;
- frontend already renders the pass result as `score / total` and renders persisted results as raw `score`.

However, the documentation still treated the scoring model as open and did not explicitly lock down:
- whether `score` is a raw count or a percent;
- how multi-correct questions are evaluated;
- whether partial credit exists;
- whether per-question correctness details are part of the MVP contract.

At the same time, backend implementation is already deterministic:
- `total = number of questions in the evaluated quest`;
- each question contributes either `1` or `0`;
- a question is counted as correct only when the submitted set of answer ids exactly matches the set of correct answer ids;
- persisted results store only the aggregated `score`.

We need to formalize this as a long-term contract decision so FE, BE and future migrations do not reinterpret the same fields differently.

## Decision
For MVP and the current quest-app contract, the scoring model is defined as follows:

1) **Raw score model**
- `score` means **the number of correctly answered questions**.
- Range: `0..total`.
- `total` means **the number of questions evaluated in the current pass attempt**.
- The API does **not** use percent scoring in MVP.

2) **Question-level evaluation**
- Each question contributes either `1` or `0` to the final score.
- There is **no partial credit**.
- A question is correct only when the submitted answer-id set **exactly matches** the correct answer-id set.

3) **Multi-correct semantics**
- For single-correct questions, the same exact-match rule applies trivially.
- For multi-correct questions, selecting only some correct answers is incorrect.
- Selecting all correct answers plus any extra incorrect answer is incorrect.

4) **Payload / persistence contract**
- `questPass` returns:
  - `score`
  - `total`
  - `persisted`
  - `questResultId`
- Persisted `QuestResult` / `QuestResultArchive` records store the aggregated `score` only.
- MVP does **not** persist per-question correctness details.
- MVP does **not** persist `total` as part of `QuestResult`.

5) **Draft quest preview**
- When ADMIN passes a draft quest, the same scoring rules apply.
- The result is calculated and returned, but **not persisted**.

6) **Frontend rendering expectation**
- Immediate pass feedback may render `score / total`.
- Persisted result lists and cards render the raw stored `score`, unless a future contract revision adds more fields.

## Consequences
### Positive
- FE and BE now share one explicit meaning of `score`.
- Multi-correct behavior is no longer ambiguous.
- Current implementation and documentation are aligned.
- Future migrations (for example richer result analytics) have a clear baseline to extend from.

### Negative / trade-offs
- No partial credit means the model is intentionally strict for multi-correct questions.
- Persisted results do not include enough information for later percentage display without extra fields or recomputation.
- If product requirements later need richer feedback, the contract will need an additive extension.

## Alternatives considered
1) **Percentage score (`0..100`) as the primary contract**  
Rejected for MVP: current code and FE already use raw score semantics.

2) **Partial credit for multi-correct questions**  
Rejected for MVP: adds more product and UX complexity than needed, and is not implemented.

3) **Persist per-question correctness details immediately**  
Rejected for MVP: useful later, but unnecessary for the current result flows.
