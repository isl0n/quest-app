# Architecture Decision Records (ADR)

**Last updated:** 2026-03-28

This folder contains Architecture Decision Records — short documents that capture **important, irreversible (or costly-to-reverse) decisions**.

## When to add an ADR
Create an ADR when you decide:
- a core technology choice (GraphQL vs REST, Prisma, Angular, etc.)
- a security policy (RBAC enforcement, token storage)
- a contract strategy (schema snapshot, codegen workflow)
- a major architectural boundary (Nx tags/layers, module boundaries rules)
- any decision that multiple people will ask “why?” in 1–3 months

## Naming & numbering
Use monotonic numbering:
- `0001-title.md`
- `0002-title.md`
- ...

Document title format inside each ADR:
- `# ADR 0001 — Title`
- `# ADR 0002 — Title`

Use one style consistently:
- prefix `ADR`
- space before the number
- em dash `—` before the title
- no `ADR-0001:` / `ADR0001` variants

## ADR format (minimal)
Each ADR should include:
- Date, Status
- Context
- Decision
- Consequences (positive + negative)
- Alternatives considered (optional, but recommended for big decisions)

## Status values
- Proposed
- Accepted
- Deprecated
- Superseded (with a link to the new ADR)

---

## Index
- 0001 — GraphQL as primary API contract
- 0002 — RBAC enforced at API boundary (resolvers/guards)
- 0003 — FE GraphQL codegen strategy (introspection in dev + schema snapshot in CI)
- 0004 — Nx module boundaries via scope/type tags
- 0005 — JWT stored in localStorage (with mitigations)
- 0006 — Quest draft flag (isDraft)
- 0007 — Remove Prisma CRUD resolver factory
- 0008 — Styling strategy (CSS/Tailwind for app, SCSS only for Material theme)
- 0009 — Frontend auth session via NgRx Signal Store in eager data-access layer
- 0010 — Signal Forms allowed as a pilot for simple frontend forms
- 0011 — Collapsible list controls panel for filtered/sorted frontend lists
- 0012 — Progressive migration to paged GraphQL queries with totalCount
- 0013 — Quest pass scoring model
