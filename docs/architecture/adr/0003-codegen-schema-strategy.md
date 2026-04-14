# ADR 0003 — GraphQL Codegen strategy (dev introspection + CI schema snapshot)

**Date:** 2026-02-23  
**Status:** Accepted

## Context
Frontend type generation must be stable and reproducible. Depending on a running API in CI makes builds flaky and slower.

## Decision
Use a hybrid approach:
- **Development:** introspection from a locally running API for fast iteration.
- **CI:** use a committed **schema snapshot** (e.g., `schema.graphql`) to make codegen deterministic.

## Consequences
### Positive
- Fast local iteration.
- Deterministic CI builds and reduced drift risk.

### Negative
- Requires a discipline step to update the schema snapshot when API schema changes.
