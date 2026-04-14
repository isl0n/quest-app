# Error Handling Model — quest-app

**Last updated:** 2026-02-25  
**Applies to:** API (NestJS GraphQL) + Web (Angular)  
**Goal:** predictable, user-friendly errors that enable **parallel development** and reduce ad-hoc handling.

> This document describes the **contract** for error meaning and frontend reactions.
> It does not require a single implementation strategy, but it defines what the client can rely on.

---

## 1) Principles

1) **Server is the source of truth** for security and validation.  
2) Errors must be **stable and categorised** (Auth vs Forbidden vs NotFound vs Validation vs Technical).  
3) Frontend must implement a **consistent UI policy** for each category.  
4) Do not leak secrets (password hashes, internal SQL details) in client-visible messages.

---

## 2) Error categories (canonical)

### 2.1 Authentication (AUTH)
Meaning: the user is not authenticated or token is invalid/expired.

Typical causes:
- missing token
- invalid/expired token
- invalid credentials (login)

Frontend reaction:
- If token-related: **clear token** and **redirect to /login**.
- If invalid credentials: stay on login and show “Invalid email or password”.

### 2.2 Authorization (FORBIDDEN)
Meaning: authenticated user lacks permission / role for the operation, or tries to access non-owned resource.

Typical causes:
- USER calls admin-only resolver
- USER queries results not belonging to them

Frontend reaction:
- Show a **permission** message (“Not enough permissions”).
- Do not redirect to login (unless also AUTH).

### 2.3 Not Found (NOT_FOUND)
Meaning: requested resource id does not exist, or is not visible in current scope.

Frontend reaction:
- Show a “Not found” state/page.
- For list pages: show empty state if appropriate.

### 2.4 Validation (VALIDATION)
Meaning: input fails schema constraints or domain rules.

Typical causes:
- required field missing
- wrong format
- business invariant violation (e.g., duplicate email/title)

Frontend reaction:
- Show field-level validation if possible.
- Otherwise show message summarizing the issue.

### 2.5 Conflict (CONFLICT) — optional
Meaning: cannot perform operation because of state conflict (e.g., concurrent update, uniqueness).

Frontend reaction:
- Show non-blocking message and suggest retry or adjust input.

### 2.6 Rate limited (RATE_LIMITED)
Meaning: request was throttled (e.g., login brute-force prevention).

Frontend reaction:
- Show message like “Too many attempts. Try again later.”
- Optionally show countdown if TTL is known.

### 2.7 Technical / Unexpected (INTERNAL)
Meaning: unhandled errors, dependency failures, DB issues.

Frontend reaction:
- Show generic error (“Something went wrong. Please try again.”)
- Offer retry; log details to console in dev.

---

## 3) GraphQL error surface (what FE sees)

GraphQL responses may include:
- HTTP 200 with `data` and/or `errors[]`
- Partial success: both `data` and `errors[]`

Frontend rules:
1) If `errors[]` exists → treat the operation as failed for UX unless you explicitly support partial data.  
2) Extract a user-facing message from error(s) using the mapping rules in section 4.  
3) If an error indicates `AUTH` → clear token, redirect to `/login`.  
4) Do not show raw stack traces or SQL errors to users.

---

## 4) Error mapping strategy (recommended)

This section defines *how to detect categories* from GraphQL errors.

### 4.1 Minimal strategy (works with default GraphQL errors)
Use `error.message` and known patterns:

- AUTH:
  - message contains “Unauthorized” / “UNAUTHENTICATED”
  - or HTTP status 401 if available in extensions
- FORBIDDEN:
  - message contains “Forbidden”
  - or HTTP status 403 if available
- NOT_FOUND:
  - message contains “NotFound” / “not found”
- RATE_LIMITED:
  - message contains “Too Many Requests”
  - or HTTP status 429
- VALIDATION / CONFLICT:
  - message contains “Unique constraint” / “already exists” / “validation”
- INTERNAL:
  - fallback

**Pros:** no backend changes required.  
**Cons:** brittle string matching.

### 4.2 Preferred strategy (stable codes via `extensions.code`)
Backend ensures GraphQL errors include:
- `extensions.code` in:
  - `UNAUTHENTICATED`
  - `FORBIDDEN`
  - `NOT_FOUND`
  - `BAD_USER_INPUT` (validation)
  - `CONFLICT`
  - `RATE_LIMITED`
  - `INTERNAL_SERVER_ERROR`

Frontend uses code to map category → UI action.

> Recommendation: implement a small backend helper to throw GraphQL-friendly exceptions with codes.

---

## 5) User-facing messages (UX policy)

Default messages (can be localized later):

| Category | Message |
|---|---|
| AUTH (token) | “Session expired. Please log in again.” |
| AUTH (login) | “Invalid email or password.” |
| FORBIDDEN | “Not enough permissions.” |
| NOT_FOUND | “Not found.” |
| VALIDATION | “Please check the form fields.” |
| RATE_LIMITED | “Too many requests. Try again later.” |
| INTERNAL | “Something went wrong. Please try again.” |

Rules:
- Prefer actionable messages.
- Validation should show field-level errors when possible.
- Avoid revealing internal details.

---

## 6) Frontend implementation guide (Angular + Apollo)

### 6.1 Where to handle errors
1) **Apollo error link** (global):
   - detect AUTH (token invalid) and trigger logout/redirect
   - normalise errors to a shared format
2) **Feature layer**:
   - show snackbars / inline errors per page
   - map validation to form errors when available

### 6.2 Suggested shared error type (client-side)
Create a small client model (not generated) like:
- `AppErrorCategory`
- `AppError` { category, message, rawErrors }

### 6.3 Definition of Done (FE)
- Every page has:
  - loading state
  - empty state
  - error state following this policy

---

## 7) Backend implementation guide (NestJS GraphQL)

### 7.1 Where errors are produced
- Guards:
  - AUTH (JwtAuthGuard) → UNAUTHENTICATED
  - RolesGuard / authz checks → FORBIDDEN
- Services:
  - Validation / conflict checks → BAD_USER_INPUT / CONFLICT
- Global filter (optional):
  - map unknown errors → INTERNAL_SERVER_ERROR
  - sanitize messages

### 7.2 Throttling / rate limit
- When request is throttled, expose a stable marker:
  - code = `RATE_LIMITED`
  - message = generic
  - (optional) include `retryAfterMs` in extensions for UX countdown

---

## 8) Examples (illustrative)

### 8.1 Invalid credentials (login)
- Category: AUTH
- UI: stay on login, show “Invalid email or password.”

### 8.2 USER opens an admin-only route
- Category: FORBIDDEN
- UI: show “Not enough permissions.” + link back to `/quests`

### 8.3 Token expired
- Category: AUTH (token)
- UI: clear token, redirect to /login, show snackbar “Session expired…”

### 8.4 Duplicate email / username on adminCreateUser
- Category: VALIDATION or CONFLICT
- UI: highlight the conflicting field (email or userName) if possible; else show message.

---

## 9) Open questions / decisions to lock in (for ADR if needed)
1) Do we implement `extensions.code` now (preferred) or rely on message patterns (minimal)?
2) Do we include `retryAfterMs` for rate limit UX?
3) Do we expose detailed validation errors (field map) from API?

When decided, update this document and add ADR(s) if the decision affects long-term contract.
