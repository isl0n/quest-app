# Roles & Capabilities — quest-app

**Last updated:** 2026-03-15  
**Purpose:** Product-level matrix of what each role can do and what UI should expose.  
**Security boundary:** API (see `docs/architecture/acl-model.md`). Frontend guards are UX only.

---

## Roles

### USER
Primary app consumer:
- browses quests
- passes quests
- views **only own** results

### ADMIN
System administrator:
- manages users
- manages quest catalogue
- reviews active results and archives them
- views archived results

---

## Capability matrix (product level)

Legend:
- ✅ available in the current product slice
- ❌ not allowed / not visible in UI
- ⚠️ partial / staged capability (route or contract may exist, but the final UX is not finished yet)

| Capability | USER | ADMIN | UI / Notes |
|---|:---:|:---:|---|
| Login | ✅ | ✅ | `/login` |
| Logout | ✅ | ✅ | In AppShell |
| View profile (me) | ✅ | ✅ | Used to show role + navigation |
| Change my password | ✅ | ✅ | Optional UI in MVP |
| Browse quests list | ✅ | ✅ | USER sees only published (`isDraft=false`) |
| View quest for pass | ✅ | ✅ | Draft quests are visible for pass only to ADMIN (USER gets Not Found) |
| Pass quest | ✅ | ✅ | ADMIN can pass drafts, but draft result is not persisted |
| View **my** results | ⚠️ | ✅ | `/profile` uses `myQuestTotalResults` (server-scoped) |
| View **all active** results | ❌ | ✅ | Via admin result lists on `/quests/:id` and `/users/:id` |
| Archive result | ❌ | ✅ | From quest card and user card; archived records are reviewed on `/archive` |
| View archived results | ❌ | ✅ | `/archive` |
| Manage users (list/create/read) | ❌ | ✅ | `/users`, `/users/add`, `/users/:id` |
| Edit user | ❌ | ✅ | `/users/:id/edit` allows updating `userName`, `email`, and `role`; password remains a separate admin action from the user card |
| Reset other user password | ❌ | ✅ | Admin action from `/users/:id` |
| Delete user | ❌ | ⚠️ | API contract exists; FE action is not exposed yet |
| Manage quests list/read/delete | ❌ | ✅ | `/quests`, `/quests/:id`, delete from admin list |
| Create quest | ❌ | ✅ | `/quests/add` — form creates draft quest, blocks duplicate title without case sensitivity, then redirects to the quest card; DB hardening for this rule is planned separately |
| Edit / publish quest | ❌ | ✅ | `/quests/:id/edit` allows editing `title` / `description`, toggling publication via `isDraft`, and now shows publish-readiness warnings before release when content is incomplete |
| Manage questions (CRUD) | ❌ | ✅ | ADMIN manages questions inline on `/quests/:id/edit`, including order changes via numeric position |
| Manage answers (CRUD) | ❌ | ✅ | ADMIN manages answers inline inside the expanded question blocks on `/quests/:id/edit` |

---

## Navigation rules (UX)

### AppShell menu items
- USER: **Профиль**, **Квесты**
- ADMIN: **Профиль**, **Квесты**, **Пользователи**, **Архив**

### Route access rules (UX-only)
- `/login`: public
- `/profile`, `/quests`, `/quests/:id`, `/quests/:id/play`: auth required
- `/users`, `/users/*`, `/archive`, `/quests/add`, `/quests/:id/edit`: ADMIN only (RoleGuard)

> Note: optional legacy aliases may exist (`/results`, `/admin/*`), but canonical routes are defined in `docs/product/frontend-screens.md`.

> Even if UX guards fail, API must still enforce access control.

---

## API enforcement reminders (must remain true)

1) USER results are always server-scoped to `currentUser.id`, regardless of client filters.  
2) ADMIN-only mutations are rejected for USER with FORBIDDEN.  
3) Token issues produce AUTH category behavior.

See:
- `docs/architecture/acl-model.md`
- `docs/architecture/error-model.md`

---

## Definition of Done for role-based UX

- Menu items match the matrix above.
- Direct URL access to admin-only routes by USER is handled (redirect + message).
- All pages handle 401/403 according to error model.
