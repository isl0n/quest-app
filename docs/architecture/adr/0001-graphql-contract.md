# ADR 0001 — GraphQL as primary API contract

**Date:** 2026-02-23  
**Status:** Accepted

## Context
We need a strongly typed contract to allow **parallel development** between frontend and backend and to reduce manual DTO / client code.

## Decision
Use **GraphQL** as the primary API contract:
- Backend exposes a code-first GraphQL schema (NestJS GraphQL).
- Frontend consumes the schema via Apollo + GraphQL Codegen.

## Consequences
### Positive
- Strongly typed operations for frontend.
- Flexible queries reduce over/under-fetching.
- Codegen enables fast parallel work and refactors.

### Negative
- Requires schema discipline to avoid breaking FE builds.
- Error handling requires explicit policy (documented separately).

## Alternatives considered
- REST + OpenAPI: good tooling, but more manual DTO wiring in our stack and less flexible reads.
