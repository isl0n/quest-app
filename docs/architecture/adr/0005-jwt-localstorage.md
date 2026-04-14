# ADR 0005 — JWT stored in localStorage (with mitigations)

**Date:** 2026-02-23  
**Status:** Accepted

## Context
We need a straightforward auth approach for an MVP with minimal infrastructure. Using cookies properly would require CORS/cookie settings and additional CSRF concerns.

## Decision
Store JWT access token in **localStorage** and send it in the `Authorization: Bearer <token>` header.

Mitigations:
- Avoid unsafe HTML rendering.
- Consider CSP headers for production.
- Keep dependencies audited and up to date.
- Centralize token handling and logout on 401.

## Consequences
### Positive
- Simple implementation and good DX.
- Works well with dev proxy and no CORS changes.

### Negative
- XSS risk is higher than HttpOnly cookies.
- Requires careful frontend hygiene and potential future hardening.
