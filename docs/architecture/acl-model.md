# Access Control Model (ACL / RBAC) — quest-app

**Last updated:** 2026-02-25  
**Applies to:** API (NestJS GraphQL) + Web (Angular routing UX)  
**Authoritative enforcement point:** **API** (Guards + resolver/service scoping)  
**Roles:** `USER`, `ADMIN`

> This document defines “who can do what” and *where it is enforced*.
> It is written to support **parallel development** (FE/BE) by making access rules explicit.

Related documents:
- Domain: `docs/architecture/domain-model.md`
- API contract: `docs/architecture/api-contract.md`
- Error model: `docs/architecture/error-model.md`

---

## 1) Principles

1) **Server is the security boundary.** Frontend checks are UX only.  
2) **Least privilege.** USER gets only what is required.  
3) **Deny by default** for write/admin operations.  
4) **Ownership scoping** must be enforced server-side (e.g., USER results).  
5) ACL rules must be reflected in:
   - GraphQL resolver guards (role access),
   - Service layer scoping (ownership),
   - and documented contract.

---

## 2) Roles

### 2.1 USER
- Can log in.
- Can read quests and pass them.
- Can read **only own** results (active + archived).
- Cannot manage users.
- Cannot manage quest content (create/update/delete quests/questions/answers).

### 2.2 ADMIN
- Full access to quest content CRUD.
- Can manage users (create/update/reset/delete).
- Can view all results and manage archiving.
- Can perform any USER operations too.

---

## 3) Capability matrix (high level)

Legend: ✅ allowed, ❌ forbidden, ⚠️ allowed with server-side scoping

| Capability | USER | ADMIN | Notes |
|---|:---:|:---:|---|
| Login | ✅ | ✅ | Rate-limited |
| Read current user (me) | ✅ | ✅ | |
| Change my password | ✅ | ✅ | |
| Read quests list | ✅ | ✅ | USER sees only `isDraft=false` (server-scoped) |
| Read quest details (for pass) | ✅ | ✅ | Draft (`isDraft=true`) is available only for ADMIN; USER gets NOT_FOUND |
| Pass quest | ✅ | ✅ | Draft pass is available only for ADMIN; draft result is NOT persisted |
| Read **my** active results | ⚠️ | ✅ | USER is server-scoped to self |
| Read **my** archived results | ⚠️ | ✅ | USER is server-scoped to self |
| Read **my** combined results feed | ⚠️ | ✅ | USER is server-scoped to self |
| Read **all** results | ❌ | ✅ | |
| Archive a result | ❌ | ✅ | |
| Read archived results (list/detail) | ⚠️ | ✅ | USER is server-scoped to self |
| Manage users (CRUD) | ❌ | ✅ | |
| Manage quests (CRUD) | ❌ | ✅ | |
| Manage questions (CRUD) | ❌ | ✅ | |
| Manage answers (CRUD) | ❌ | ✅ | |

> ⚠️ = the resolver might accept args like `where`, but the server must always add `userId = currentUser.id` for USER.

---

## 4) Enforcement points (where rules live)

### 4.1 API — Authentication
- `JwtAuthGuard` (GraphQL-friendly) enforces presence/validity of JWT.
- Public operations: only `login` (and optional health endpoints).

### 4.2 API — Role authorization
- `RolesGuard` checks `@Roles(...)` metadata.
- Default recommended policy:
  - read operations: USER + ADMIN
  - write/admin operations: ADMIN only

### 4.3 API — Ownership scoping
Ownership must be enforced regardless of client args.

Rules:
- For USER role:
  - Results queries must always include `where.userId = currentUser.id`
  - Single result fetch must validate ownership (or return NOT_FOUND/FORBIDDEN per strategy)

Recommended implementation pattern:
- Put scoping in service layer or shared resolver factory so it cannot be forgotten.

### 4.4 Frontend — UX guards (non-security)
- `AuthGuard` (token present) controls access to protected routes.
- `RoleGuard(ADMIN)` controls access to admin-only routes (e.g. `/users`, `/archive`, `/quests/add`, `/quests/:id/edit`).
- FE must still handle 401/403 from API (token expired, permissions).

---

## 5) Resolver-level policy (recommended)

### 5.1 Default read vs write roles
- `list/get` resolvers: `@Roles(USER, ADMIN)`
- `create/update/delete` resolvers: `@Roles(ADMIN)`

### 5.2 Exceptions
- `questPassStatus`: `@Roles(USER, ADMIN)`
- `questPass`: `@Roles(USER, ADMIN)`
- `myQuestTotalResults` / `myQuestResults` / `myQuestResultArchives`: `@Roles(USER, ADMIN)` but always scoped to current user.
- Admin-only: `questResultArchiveCreate`, user management mutations.

---

## 6) Data scoping rules (exact)

### 6.1 Results (active and archived)
- USER can only see results with `userId == currentUser.id`.
- ADMIN can see all results.
- If API accepts filtering args, USER filter must be overridden/combined.

### 6.2 Quests content
- USER reads quests and pass DTOs.
- Only ADMIN writes (create/update/delete) quests/questions/answers.

Draft semantics:
- USER list of quests is server-scoped to `isDraft = false`.
- `questPassStatus` / `questForPass` / `questPass` for a draft quest (`isDraft = true`) is allowed only for ADMIN.
- ADMIN draft pass does not persist `QuestResult`.

### 6.3 Users
- Only ADMIN can list/read/update/delete users.
- USER can only access `me` and change own password.

---

## 7) Security & abuse considerations

### 7.1 Brute-force login
- Login is rate-limited.
- Error responses must not reveal whether an email exists.

### 7.2 Enumeration protection
- For USER reading non-owned resources, prefer returning NOT_FOUND to avoid leaking IDs (optional policy choice).
- If returning FORBIDDEN, ensure it does not reveal sensitive metadata.

### 7.3 Token storage (FE)
- Token stored in localStorage is convenient but has XSS considerations.
- Mitigate by avoiding unsafe HTML, using CSP (future), and dependency hygiene.

---

## 8) Test matrix (what must be covered)

Minimum tests (API):
1) USER cannot call admin CRUD mutations.
2) USER results queries always return only own results even if `where.userId` is different.
3) ADMIN can read all results and archives.
4) Unauthorized request to protected resolver returns AUTH error.

Frontend checks:
- USER cannot navigate to admin-only routes (guard) and also receives 403 if forced.

---

## 9) Open questions
1) Should non-owned resource access return NOT_FOUND or FORBIDDEN for USER?
2) Do we need per-method ACL overrides for some entities beyond default read/write split?
3) Do we need fine-grained permissions (beyond roles) later?
