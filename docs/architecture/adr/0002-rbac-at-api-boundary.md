# ADR 0002 — RBAC enforced at API boundary

**Date:** 2026-02-23  
**Status:** Accepted

## Context
Frontend checks cannot be trusted for security. We need consistent enforcement for role-based permissions and ownership scoping.

## Decision
Enforce authorization on the server:
- Authentication with JWT guard.
- Role checks via RolesGuard + @Roles.
- Ownership scoping (e.g., USER results) is enforced server-side regardless of client filters.

## Consequences
### Positive
- Security decisions are centralized and auditable.
- Prevents privilege escalation via crafted client requests.

### Negative
- Requires care in every resolver/service; mitigated by shared CRUD/authz utilities and tests.
