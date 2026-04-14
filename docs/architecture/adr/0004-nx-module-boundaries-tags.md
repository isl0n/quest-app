# ADR 0004 — Nx module boundaries via scope/type tags

**Date:** 2026-02-23  
**Status:** Accepted  
**Updated:** 2026-03-07

## Context
In a monorepo, accidental coupling between backend and frontend codebases is a frequent source of tech debt.

## Decision
Use Nx tags on every project and enforce boundaries:
- scope: `scope:api`, `scope:web`, `scope:shared`
- type: `type:app`, `type:feature`, `type:data-access`, `type:ui`, `type:util`

Core rules:
- web must not import api code (only GraphQL calls)
- shared must not depend on api/web
- feature depends on data-access/ui/util only
- feature libraries must stay compatible with lazy routing; root app code must not statically import from lazy-loaded features
- cross-cutting eager state/integration layers belong to `data-access`, not to `feature` and not to `util`
- data-access may depend on other data-access libs, plus util/shared helpers
- util remains leaf-like

## Consequences
### Positive
- Prevents architectural erosion.
- Makes parallel work safer and review easier.
- Allows eager cross-cutting data-access layers (for example auth session orchestration) without pushing networking/state code into `util`.

### Negative
- Requires discipline to tag projects correctly and maintain ESLint rules.
- Data-access-to-data-access imports should still be reviewed carefully to avoid “god library” growth.
