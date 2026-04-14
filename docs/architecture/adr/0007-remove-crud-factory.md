# 0007 — Remove Prisma CRUD resolver factory

**Date:** 2026-03-02  
**Status:** Accepted

## Context
We originally introduced a CRUD resolver factory (`createPrismaCrud`, `@PrismaCrudResolver`) to reduce boilerplate for Prisma-backed entities and make GraphQL CRUD feel “auto-generated”.

As the API started to include use-case operations (e.g. quest passing) and stricter contract requirements, the factory became a net cost:

- **Low flexibility:** adding custom `@Query/@Mutation` alongside CRUD was awkward due to GraphQL metadata not transferring cleanly in mixed classes.
- **Hidden complexity:** behavior moved into config/DSL + reflection, making debugging and onboarding harder.
- **Contract leakage:** factory encouraged using Prisma-generated inputs (`*CreateInput`, `*WhereInput`, …) directly in the public contract, which increases security risk and couples the API to database details.

At this stage the repository has no frontend consumers yet, so we can safely evolve the contract to a cleaner shape.

## Decision
1) **Remove** the CRUD factory library `libs/api/util-crud` entirely.
2) Replace factory-generated resolvers with **explicit NestJS GraphQL resolvers** per entity.
3) Keep `prisma-nestjs-graphql` generation, but use it **only** for:
   - `@ObjectType()` models and enums as **return types**
4) Introduce **public DTOs** (`@InputType`, `@ArgsType`) for inputs/list args:
   - narrow, product-oriented, safe
   - no nested Prisma writes
   - sensitive/server-owned fields are not present in inputs
5) Adopt **entity-first naming** for CRUD operations:
   - `questCreate/questUpdate/questDelete`, `quests(args)`
   - similarly for `question*`, `answer*`

## Consequences
### Positive
- Resolvers become straightforward and easy to extend.
- Public GraphQL contract is decoupled from Prisma/DB details.
- Reduced need for “sanitizing” incoming data.
- Easier unit testing: logic is explicit, fewer reflective/meta behaviors.

### Negative
- More handwritten code than factory-generated CRUD.
- Requires maintaining mapping from public DTOs to Prisma args.

## Alternatives considered
1) **Keep factory + add escape hatches:** still keeps reflective complexity; solves only part of the problem.
2) **Fully abandon prisma-nestjs-graphql:** highest control but significantly more boilerplate (models, filters, orderBy, etc.).

We chose the current approach as the best balance of speed and contract hygiene.
